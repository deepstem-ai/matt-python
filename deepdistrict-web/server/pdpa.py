"""DeepDistrict — a person's own data, for a PDPA access request (since 6.5 r77.042).

export(con, uid) gathers everything the centre keeps about one person (and, for a parent, their children;
for a learner, their parent's contact) from every place it is stored, read-only. It never changes a record.
Passwords, sign-in tokens, reset links and LINE link codes are never included.
"""
import json
import time

# where personal data is kept (shown to staff and inside every export)
WHERE = [
    ("records: users", "Name, nickname, contact, school, grade, birthday, consent dates", "ชื่อ ชื่อเล่น ช่องทางติดต่อ โรงเรียน ชั้น วันเกิด วันที่ให้ความยินยอม"),
    ("records: enrolments", "Courses, goals, fees, regular days and times", "คอร์ส เป้าหมาย ค่าเรียน วันเวลาเรียน"),
    ("records: sessions", "Every lesson: date, time, attendance, topic, teacher's notes", "ทุกคาบ: วันเวลา การเข้าเรียน หัวข้อ บันทึกของครู"),
    ("records: payments", "Payments and receipt numbers", "การชำระเงินและเลขใบเสร็จ"),
    ("records: requests", "Requests to move or cancel lessons and the replies", "คำขอย้าย/ยกเลิกคาบ และคำตอบ"),
    ("line_users / line_consents / line_contacts / line_chat", "LINE link, consent history, LINE display name, chat messages", "การเชื่อม LINE ประวัติความยินยอม ชื่อ LINE ข้อความแชต"),
    ("notifications / lesson_summaries", "Messages the system sent (email/LINE) and lesson summaries", "ข้อความที่ระบบส่ง (อีเมล/LINE) และสรุปการเรียน"),
    ("exam_attempts", "Practice tests taken and scores", "แบบทดสอบที่ทำและคะแนน"),
    ("enquiries / signups", "Enrolment forms and sign-up forms sent from the website or LINE", "แบบฟอร์มสมัครเรียน/ลงทะเบียนจากเว็บไซต์หรือ LINE"),
    ("backups", "Copies of all of the above (server/data/backups, emailed backups) — the same data, kept for recovery", "สำเนาข้อมูลข้างต้น (สำรองในเซิร์ฟเวอร์และทางอีเมล) เพื่อกู้คืนเท่านั้น"),
]

SECRET_KEYS = {"pass", "password", "hash", "salt", "token", "hasLogin"}


def _rows(con, sql, args=()):
    try:
        return [dict(r) for r in con.execute(sql, args).fetchall()]
    except Exception:            # a table that does not exist on this server yet
        return []


def _col(con, col):
    return [json.loads(r["data"]) for r in con.execute("SELECT data FROM records WHERE col=?", (col,)).fetchall()]


def _clean(d):
    return {k: v for k, v in (d or {}).items() if k not in SECRET_KEYS}


def export(con, uid):
    users = {u["id"]: u for u in _col(con, "users")}
    me = users.get(uid)
    if not me:
        raise ValueError("person not found")
    people = {uid}
    if me.get("role") == "parent":
        people |= {u["id"] for u in users.values() if u.get("guardianId") == uid}
    enrs = [e for e in _col(con, "enrolments") if e.get("studentId") in people]
    eids = {e["id"] for e in enrs}
    sessions = [s for s in _col(con, "sessions") if s.get("enrolmentId") in eids]
    sids = {s["id"] for s in sessions}
    ids = list(people)
    q = ",".join("?" * len(ids))
    line = _rows(con, f"SELECT user_id, line_user_id, linked_at FROM line_users WHERE user_id IN ({q})", ids)
    lids = sorted({r["line_user_id"] for r in line if r.get("line_user_id")})
    lq = ",".join("?" * len(lids))
    out = {
        "about": {
            "made": time.strftime("%Y-%m-%d %H:%M", time.localtime()),
            "for": {"id": uid, "name": me.get("name") or "", "role": me.get("role") or ""},
            "note_en": "Everything DeepDistrict keeps about this person (and their children, for a parent). Passwords and sign-in links are never included.",
            "note_th": "ข้อมูลทั้งหมดที่ DeepDistrict เก็บเกี่ยวกับบุคคลนี้ (รวมบุตรหลาน กรณีผู้ปกครอง) ไม่รวมรหัสผ่านและลิงก์เข้าสู่ระบบ",
            "where": [{"place": w[0], "en": w[1], "th": w[2]} for w in WHERE],
        },
        "person": _clean(me),
        "children": [_clean(users[i]) for i in people if i != uid],
        "parent": ({k: users[me["guardianId"]].get(k) for k in ("id", "name", "phone", "email")}
                   if me.get("guardianId") in users else None),
        "signsIn": bool(con.execute("SELECT 1 FROM credentials WHERE user_id=?", (uid,)).fetchone()),
        "enrolments": enrs,
        "lessons": sessions,
        "payments": [p for p in _col(con, "payments") if p.get("enrolmentId") in eids],
        "requests": [r for r in _col(con, "requests") if r.get("enrolmentId") in eids or r.get("userId") in people or r.get("by") in people],
        "lineLink": line,
        "lineConsents": _rows(con, f"SELECT user_id, at, action, version, via FROM line_consents WHERE user_id IN ({q}) ORDER BY id", ids),
        "lineProfile": _rows(con, f"SELECT display_name, first_at, last_at, followed FROM line_contacts WHERE line_user_id IN ({lq})", lids) if lids else [],
        "lineChat": _rows(con, f"SELECT dir, kind, text, at FROM line_chat WHERE line_user_id IN ({lq}) ORDER BY id", lids) if lids else [],
        "messagesSent": _rows(con, f"SELECT at, user_id, event, text_th, text_en, email, line FROM notifications WHERE user_id IN ({q}) ORDER BY at", ids),
        "lessonSummaries": [dict(r, info=None) for r in _rows(con, "SELECT session_id, state, sent_at FROM lesson_summaries") if r.get("session_id") in sids],
        "practiceTests": [dict(r, data=json.loads(r["data"]) if r.get("data") else None)
                          for r in _rows(con, f"SELECT id, user_id, kind, mode, status, started_at, finished_at, data FROM exam_attempts WHERE user_id IN ({q})", ids)],
        "preferences": _rows(con, f"SELECT user_id, data FROM user_prefs WHERE user_id IN ({q})", ids),
    }
    # forms sent from the website / LINE that name this person's email, phone or LINE account
    keys = {str(x).strip().lower() for x in (me.get("email"), me.get("phone")) if x} | set(lids)
    def mine(d):
        return any(str(v).strip().lower() in keys for v in d.values() if isinstance(v, (str, int)) and str(v).strip())
    forms = []
    for t in ("enquiries", "signups"):
        for r in _rows(con, f"SELECT id, at, data FROM {t}"):
            try:
                d = json.loads(r["data"])
            except ValueError:
                continue
            if isinstance(d, dict) and keys and mine(d):
                forms.append({"from": t, "id": r["id"], "at": r["at"], "data": d})
    out["forms"] = forms
    # where each record came from and when it last changed (the law also asks where data not given by the person came from)
    wanted = {("users", i) for i in people} | {("enrolments", i) for i in eids} | {("sessions", i) for i in sids} | \
             {("payments", p["id"]) for p in out["payments"]} | {("requests", r["id"]) for r in out["requests"]}
    src = []
    for r in _rows(con, "SELECT col, id, updated_at, updated_by, archived FROM records WHERE col IN ('users','enrolments','sessions','payments','requests')"):
        if (r["col"], r["id"]) in wanted:
            by = r.get("updated_by") or ""
            r["source"] = ("imported from the centre's own records" if by == "import" else "recorded by the system" if by in ("auto", "system")
                           else "website / LINE form" if by in ("signup", "enrol", "line") else "entered by DeepDistrict staff")
            src.append(r)
    out["sources"] = src
    out["counts"] = {k: len(v) for k, v in out.items() if isinstance(v, list)}
    return out


# ---------------------------------------------------------------- the access-request register
# PDPC notification on access & copies (B.E. 2569, in force 14 Sep 2026): check the request and the requester's identity
# within 15 days, answer within 30 days (one extension of up to 30 more days, with the reason told to the person),
# keep a record of every request, including refusals and why. Rows here are never deleted.
STATES = ("received", "verified", "extended", "done", "refused")


def init(con):
    con.execute("CREATE TABLE IF NOT EXISTS pdpa_requests (id TEXT PRIMARY KEY, at TEXT NOT NULL, data TEXT NOT NULL)")


def list_requests(con):
    init(con)
    return [dict(json.loads(r["data"]), id=r["id"], at=r["at"]) for r in con.execute("SELECT id, at, data FROM pdpa_requests ORDER BY at DESC").fetchall()]


TEXT = {"person": 40, "personName": 120, "requester": 120, "relation": 20, "channel": 60, "received": 10, "verified": 10,
        "verifiedHow": 200, "kind": 30, "state": 12, "extendReason": 300, "refuseReason": 300, "done": 10, "note": 600, "file": 160}


def save_request(con, body, by):
    import re
    import secrets
    init(con)
    rid = str(body.get("id") or "")
    old = None
    if rid:
        row = con.execute("SELECT at, data FROM pdpa_requests WHERE id=?", (rid,)).fetchone()
        if not row:
            raise ValueError("request not found")
        old = json.loads(row["data"])
    d = dict(old or {})
    for k, n in TEXT.items():
        if k in body:
            d[k] = re.sub(r"[\x00-\x1f]+", " ", str(body.get(k) or "")).strip()[:n]
    for k in ("received", "verified", "done"):
        if d.get(k) and not re.fullmatch(r"\d{4}-\d{2}-\d{2}", d[k]):
            raise ValueError("dates are YYYY-MM-DD")
    if not d.get("received"):
        raise ValueError("when was the request received?")
    if d.get("state") not in STATES:
        d["state"] = "received"
    if d["state"] == "refused" and not d.get("refuseReason"):
        raise ValueError("write why the request is refused (the person must be told the reason)")
    if d["state"] == "extended" and not d.get("extendReason"):
        raise ValueError("write why more time is needed (the person must be told)")
    hist = list(d.get("log") or [])
    hist.append({"at": time.strftime("%Y-%m-%d %H:%M"), "by": by, "state": d["state"]})
    d["log"] = hist[-50:]
    if old is None:
        rid = "q" + secrets.token_hex(6)
        con.execute("INSERT INTO pdpa_requests (id, at, data) VALUES (?,?,?)", (rid, time.strftime("%Y-%m-%dT%H:%M:%S"), json.dumps(d, ensure_ascii=False)))
    else:
        con.execute("UPDATE pdpa_requests SET data=? WHERE id=?", (json.dumps(d, ensure_ascii=False), rid))
    return dict(d, id=rid)
