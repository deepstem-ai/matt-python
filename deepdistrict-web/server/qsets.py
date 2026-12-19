"""Question sets: a named, saved list of approved items that a teacher reuses everywhere.

One set → the student PDF (with a notes column), the teacher PDF (answer key), the live class
(teacher-paced or self-paced) — always the same questions in the same order, because the set
records each item's version. Editing an item in the bank later does not change a saved set.
"""

import json
import random
import re
import secrets
from datetime import datetime

import exams

KINDS = ("sat", "ielts-r", "ielts-w", "m1", "sat-m", "toefl-r")


def init(con):
    con.execute("CREATE TABLE IF NOT EXISTS question_sets (id TEXT PRIMARY KEY, owner TEXT NOT NULL, updated_at TEXT NOT NULL, data TEXT NOT NULL)")


def get(con, sid):
    r = con.execute("SELECT data FROM question_sets WHERE id=?", (str(sid or "")[:40],)).fetchone()
    return json.loads(r["data"]) if r else None


def put(con, s):
    s["updatedAt"] = exams.iso()
    con.execute("INSERT INTO question_sets (id, owner, updated_at, data) VALUES (?,?,?,?) ON CONFLICT(id) DO UPDATE SET updated_at=excluded.updated_at, data=excluded.data",
                (s["id"], s["owner"], s["updatedAt"], json.dumps(s, ensure_ascii=False)))


def published(con):
    """Sets learners may start themselves (Online tests → Admission & practice sets)."""
    out = [json.loads(r["data"]) for r in con.execute("SELECT data FROM question_sets ORDER BY updated_at DESC")]
    return [x for x in out if x.get("published")]


def listing(con, me):
    q, a = "SELECT data FROM question_sets", []
    if me["role"] != "admin":
        q += " WHERE owner=? OR data LIKE '%\"source\": \"ready-made\"%'"; a.append(me["id"])
    return [x for x in (json.loads(r["data"]) for r in con.execute(q + " ORDER BY updated_at DESC", a)) if not x.get("archived")]


def version(con, iid, ver):
    r = con.execute("SELECT data FROM exam_item_versions WHERE id=? AND version=?", (iid, ver)).fetchone()
    return json.loads(r["data"]) if r else exams.get_item(con, iid)


def items_of(con, s):
    """The set's items exactly as recorded (item id + version)."""
    return [x for x in (version(con, iid, ver) for iid, ver in s["items"]) if x]


def create(con, me, body, old=None):
    kind = body.get("kind") if body.get("kind") in KINDS else (old or {}).get("kind", "sat")
    title = str(body.get("title") or "").strip()[:120]
    if not title:
        raise ValueError("give the set a name")
    approved = exams.items(con, kind, "approved")
    ids = [i for i in (body.get("itemIds") or []) if isinstance(i, str)]
    if kind == "ielts-r" and not ids and body.get("setId"):
        ids = [body["setId"]]
    if kind == "ielts-r" and ids:
        by = {i["id"]: i for i in approved}
        chosen = [by[i] for i in ids if i in by][:3]                # 1 passage (practice) … 3 passages (full Reading test)
    elif kind == "ielts-w" and ids:
        by = {i["id"]: i for i in approved}
        chosen = sorted([by[i] for i in ids if i in by][:2], key=lambda t: t["task"])
    elif ids:
        by = {i["id"]: i for i in approved}
        chosen = [by[i] for i in ids if i in by]
    elif old and not body.get("reshuffle"):
        chosen = None
    elif kind in ("ielts-r", "ielts-w"):
        raise ValueError("choose the passages / tasks for this set")
    elif kind == "m1":
        prog = body.get("program") if body.get("program") in exams.M1_PROGRAMS else "gate"
        subs = [x for x in (body.get("subjects") or exams.M1_PROGRAMS[prog]["subjects"]) if x in exams.M1_PROGRAMS[prog]["subjects"]] or exams.M1_PROGRAMS[prog]["subjects"]
        cand = [i for i in approved if i["program"] == prog and i["subject"] in subs]
        n = max(1, min(60, int(body.get("count") or 20)))
        if len(cand) < n:
            raise ValueError(f"only {len(cand)} approved M.1 questions match")
        chosen = sorted(random.Random(secrets.randbits(32)).sample(cand, n), key=lambda i: (exams.M1_PROGRAMS[prog]["subjects"].index(i["subject"]), exams.DIFF.index(i["difficulty"])))
    else:
        doms = [d for d in (body.get("domains") or exams.SAT_ORDER) if d in exams.SAT_DOMAINS] or exams.SAT_ORDER
        want = body.get("difficulty") if body.get("difficulty") in exams.DIFF else None
        cand = [i for i in approved if i["domain"] in doms and not i.get("pretest") and (not want or i["difficulty"] == want)]
        n = max(1, min(54, int(body.get("count") or 10)))
        if len(cand) < n:
            raise ValueError(f"only {len(cand)} approved SAT questions match")
        chosen = exams._sat_order(random.Random(secrets.randbits(32)).sample(cand, n))
    s = old or {"id": "q" + secrets.token_hex(6), "owner": me["id"], "ownerName": me.get("name", ""), "createdAt": exams.iso(),
                "seed": secrets.randbits(48), "variant": 1}
    if old and body.get("newOrder"):                  # same questions, answer options in a new order
        s["seed"], s["variant"] = secrets.randbits(48), int(s.get("variant") or 1) + 1
    s.update({"title": title, "kind": kind})
    if "published" in body or not old:
        s["published"] = bool(body.get("published"))          # learners can start it themselves from Online tests
    if "minutes" in body or not old:
        s["minutes"] = max(0, min(240, int(body.get("minutes") or 0))) or None
    for k in ("exam", "source", "titleTh"):
        if k in body:
            s[k] = str(body.get(k) or "")[:120]
    if "note" in body or not old:
        s["note"] = str(body.get("note") or "").strip()[:200]
    if chosen is not None:
        if not chosen:
            raise ValueError("choose at least one approved item")
        s["items"] = [[i["id"], i["version"]] for i in chosen]
        s.pop("sections", None)                       # hand-picked questions: one timed part again
    put(con, s)
    return s


def questions(its, kind):
    if kind == "ielts-r":
        return sum(exams.total_marks(it) for it in its)
    if kind == "toefl-r":
        return sum(len(exams.toefl_rows(it, {})) for it in its)
    return len(its)


def summary(con, s, staff=True):
    its = items_of(con, s)
    if s.get("sections"):                             # adaptive modules: count what one learner answers (one version of module 2)
        seen, cnt = set(), []
        for x in s["sections"]:
            if x.get("route") == "easier" and any(y.get("route") == "harder" for y in s["sections"]):
                continue
            seen |= set(x.get("ids") or [])
        n = questions([i for i in its if i["id"] in seen], s["kind"])
    else:
        n = questions(its, s["kind"])
    out = {k: s.get(k) for k in ("id", "title", "titleTh", "kind", "note", "ownerName", "createdAt", "updatedAt", "variant", "published", "minutes", "exam", "source",
                                 "opensAt", "closesAt", "maxAttempts", "forward")}
    out["enabled"] = s.get("enabled", True) is not False
    out["liveOnly"] = bool(s.get("liveOnly"))
    out["hasNotes"] = bool(s.get("notes"))
    if s.get("sections"):
        out["sections"] = [{"title": x.get("title"), "titleTh": x.get("titleTh"), "minutes": x.get("minutes"), "route": x.get("route"), "count": len(x.get("ids") or [])} for x in s["sections"]]
        if not s.get("minutes"):
            out["minutes"] = sum(int(x.get("minutes") or 0) for x in s["sections"] if x.get("route") != "easier") or None
    out["unapproved"] = sum(1 for i in its if i.get("status") != "approved")
    if staff:
        out["share"] = (s.get("share") or {}).get("token")
    out.update({"questions": n, "items": [{"id": i["id"], "version": i["version"], "label": (i.get("stem") or i.get("title") or i.get("prompt") or "")[:90],
                                          "domain": i.get("domain") or i.get("subject"), "difficulty": i.get("difficulty")} for i in its]})
    return out


# ---------------------------------------------------------------- on/off, dates, attempt limit and share links
def by_token(con, token):
    """The set a share link points to (None when the link was replaced or turned off)."""
    token = str(token or "").strip()
    if not re.fullmatch(r"[A-Za-z0-9_-]{16,64}", token):
        return None
    for r in con.execute("SELECT data FROM question_sets WHERE data LIKE ?", ("%" + token + "%",)):
        x = json.loads(r["data"])
        if (x.get("share") or {}).get("token") == token and not x.get("archived"):
            return x
    return None


def attempts_used(con, s, uid):
    n, active = 0, None
    for r in con.execute("SELECT id, status, data FROM exam_attempts WHERE user_id=? AND mode='set' ORDER BY started_at DESC", (uid,)):
        a = json.loads(r["data"])
        if a.get("setId") == s["id"] and not a.get("preview"):
            n += 1
            if r["status"] == "active" and not active:
                active = r["id"]
    return n, active


MSG = {
    "off": ("This test is switched off at the moment. Ask your teacher.", "ขณะนี้ปิดข้อสอบชุดนี้อยู่ สอบถามครูผู้สอน"),
    "early": ("This test opens on {at}.", "ข้อสอบชุดนี้เปิดให้ทำวันที่ {at}"),
    "closed": ("This test closed on {at}.", "ข้อสอบชุดนี้ปิดไปแล้วเมื่อ {at}"),
    "limit": ("You have used all {n} attempt(s) for this test.", "คุณทำข้อสอบชุดนี้ครบ {n} ครั้งแล้ว"),
    "review": ("Your teacher has not finished checking these questions yet.", "ครูยังตรวจข้อสอบชุดนี้ไม่เสร็จ"),
    "live": ("This test runs only in a live class with your teacher — join with the code your teacher shows.", "ข้อสอบชุดนี้ทำได้เฉพาะในห้องเรียนสดกับครู — เข้าด้วยรหัสที่ครูแสดงบนจอ"),
    "parent": ("Tests are taken from the student's own account.", "ข้อสอบต้องทำจากบัญชีของนักเรียนเอง"),
    "ok": ("", ""),
}


def _when(iso):
    from datetime import timedelta, timezone
    try:
        return datetime.fromisoformat(iso).astimezone(timezone(timedelta(hours=7))).strftime("%Y-%m-%d %H:%M") + " (UTC+7)"
    except (TypeError, ValueError):
        return str(iso)


def availability(con, s, me):
    """May this learner start the set now? {ok, code, message{en,th}, used, max, active}."""
    used, active = attempts_used(con, s, me["id"])
    mx = int(s.get("maxAttempts") or 0)
    code, at = "ok", ""
    t = exams.now().timestamp()
    if me["role"] == "parent":
        code = "parent"
    elif s.get("enabled", True) is False:
        code = "off"
    elif s.get("liveOnly"):                            # only through a live class the teacher runs (live/join with a code)
        code = "live"
    elif s.get("opensAt") and t < exams.ts(s["opensAt"]):
        code, at = "early", _when(s["opensAt"])
    elif s.get("closesAt") and t > exams.ts(s["closesAt"]):
        code, at = "closed", _when(s["closesAt"])
    elif s.get("source") == "import" and any(i.get("status") != "approved" for i in items_of(con, s)):
        code = "review"
    elif mx and used >= mx:
        code = "limit"
    en, th = MSG[code]
    return {"ok": code == "ok", "code": code, "message": {"en": en.format(at=at, n=mx), "th": th.format(at=at, n=mx)}, "used": used, "max": mx or None, "active": active}


def _iso_in(v):
    v = str(v or "").strip()
    if not v:
        return None
    try:
        d = datetime.fromisoformat(v.replace("Z", "+00:00"))
    except ValueError:
        raise ValueError("dates must look like 2026-12-31T18:00")
    if d.tzinfo is None:                               # a time typed in the back office is Bangkok time
        from datetime import timedelta, timezone
        d = d.replace(tzinfo=timezone(timedelta(hours=7)))
    return exams.iso(d)


def set_access(con, s, body):
    """Staff: switch a set on/off, set its window and attempt limit, make a new share link or turn the link off."""
    if "enabled" in body:
        s["enabled"] = bool(body["enabled"])
    if "opensAt" in body:
        s["opensAt"] = _iso_in(body["opensAt"])
    if "closesAt" in body:
        s["closesAt"] = _iso_in(body["closesAt"])
    if s.get("opensAt") and s.get("closesAt") and exams.ts(s["closesAt"]) <= exams.ts(s["opensAt"]):
        raise ValueError("the closing time must be after the opening time")
    if "liveOnly" in body:
        if body["liveOnly"] and s.get("kind") in ("ielts-w", "toefl-r"):
            raise ValueError("Writing and TOEFL Reading sets cannot run as a live class, so they cannot be live-only")
        s["liveOnly"] = bool(body["liveOnly"])
    if "maxAttempts" in body:
        s["maxAttempts"] = max(0, min(50, int(body.get("maxAttempts") or 0))) or None
    if body.get("newLink"):
        s["share"] = {"token": secrets.token_urlsafe(18), "createdAt": exams.iso()}      # the old link stops working
    if body.get("linkOff"):
        s.pop("share", None)
    put(con, s)
    return s
