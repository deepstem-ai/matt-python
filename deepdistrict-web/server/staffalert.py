"""Staff alerts: tell the team at once when someone on LINE needs a person.

- Kinds: "staff" (the customer tapped "Talk to staff"), "enquiry" (an enrolment form arrived), "message" (the customer
  typed something the automatic replies did not answer).
- Each alert is one row in `staff_alerts` (shown on the back-office dashboard under "Waiting for a reply" until a
  staff member marks it done). Nothing else is added or changed: learners, parents and other records are untouched.
- Delivery (in the background, never while the database lock is held):
  * LINE push to the staff members chosen in Settings → Staff alerts (only staff whose own LINE is connected);
  * email to the addresses listed there (needs Email (SMTP) set up);
  * the back office itself: a badge, a sound and a browser notification while it is open.
- The same LINE contact sends at most one alert of a kind every 15 minutes, so a long chat does not flood the team.
"""
import json
import secrets
import time
from datetime import datetime, timezone

KINDS = ("staff", "enquiry", "message")
DEFAULT = {"line": [], "email": [], "staff": True, "enquiry": True, "message": True}
QUIET = 15 * 60
KEEP = 400


def init(con):
    con.executescript("""
    CREATE TABLE IF NOT EXISTS staff_alerts (id TEXT PRIMARY KEY, at TEXT NOT NULL, ts REAL NOT NULL, kind TEXT NOT NULL,
        src TEXT, name TEXT, text TEXT, link TEXT, done INTEGER NOT NULL DEFAULT 0, done_by TEXT, done_at TEXT);
    CREATE INDEX IF NOT EXISTS staff_alerts_open ON staff_alerts (done, ts);
    """)


def settings(con):
    r = con.execute("SELECT value FROM kv WHERE key='staffAlerts'").fetchone()
    try:
        s = json.loads(r["value"]) if r else {}
    except (ValueError, TypeError):
        s = {}
    out = dict(DEFAULT)
    if isinstance(s, dict):
        out.update({k: s[k] for k in DEFAULT if k in s})
    out["line"] = [str(x) for x in (out.get("line") or []) if isinstance(x, str)][:20]
    out["email"] = [str(x).strip() for x in (out.get("email") or []) if isinstance(x, str) and "@" in x][:10]
    for k in KINDS:
        out[k] = out.get(k) is not False
    return out


def clean_settings(body):
    s = dict(DEFAULT)
    s["line"] = [str(x)[:80] for x in (body.get("line") or []) if isinstance(x, str)][:20]
    em = body.get("email") or []
    if isinstance(em, str):
        em = em.replace(";", ",").split(",")
    s["email"] = [x.strip()[:254] for x in em if isinstance(x, str) and "@" in x and " " not in x.strip()][:10]
    for k in KINDS:
        s[k] = bool(body.get(k, True))
    return s


def _now():
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def fire(con, kind, src=None, name="", text="", link=""):
    """Stores one alert and returns what to deliver (or None when this kind is off or the contact was alerted recently)."""
    cfg = settings(con)
    if kind not in KINDS or not cfg[kind]:
        return None
    now = time.time()
    if src:
        r = con.execute("SELECT ts FROM staff_alerts WHERE src=? AND kind=? AND done=0 ORDER BY ts DESC LIMIT 1", (src, kind)).fetchone()
        if r and now - r["ts"] < QUIET:
            return None
        if kind == "message":            # already flagged as "asked for staff" a moment ago: one alert is enough
            r = con.execute("SELECT ts FROM staff_alerts WHERE src=? AND kind='staff' AND done=0 ORDER BY ts DESC LIMIT 1", (src,)).fetchone()
            if r and now - r["ts"] < QUIET:
                return None
    aid = "al" + secrets.token_hex(6)
    con.execute("INSERT INTO staff_alerts (id, at, ts, kind, src, name, text, link) VALUES (?,?,?,?,?,?,?,?)",
                (aid, _now(), now, kind, src, (name or "")[:80], (text or "")[:500], (link or "")[:300]))
    n = con.execute("SELECT COUNT(*) FROM staff_alerts").fetchone()[0]
    if n > KEEP:
        con.execute("DELETE FROM staff_alerts WHERE id IN (SELECT id FROM staff_alerts WHERE done=1 ORDER BY ts LIMIT ?)", (n - KEEP,))
    lids = []
    for uid in cfg["line"]:
        r = con.execute("SELECT line_user_id FROM line_users WHERE user_id=?", (uid,)).fetchone()
        if r and r["line_user_id"] and r["line_user_id"] != src:
            lids.append(r["line_user_id"])
    return {"id": aid, "kind": kind, "name": name or "", "text": text or "", "link": link or "", "line": lids, "email": cfg["email"]}


TITLE = {"staff": ("🙋 มีลูกค้าขอคุยกับเจ้าหน้าที่", "🙋 A customer asked for staff"),
         "enquiry": ("📝 ใบสมัครเรียนใหม่", "📝 New enrolment form"),
         "message": ("💬 ข้อความใหม่รอเจ้าหน้าที่ตอบ", "💬 New message waiting for a reply")}


def message_text(job, site=""):
    th, en = TITLE[job["kind"]]
    who = job["name"] or "ลูกค้า LINE"
    body = f"{th}\nจาก: {who}"
    if job["text"]:
        body += f"\n“{job['text'][:300]}”"
    if site:
        body += f"\n\nตอบได้ที่: {site.rstrip('/')}/admin/{job['link'] or '#/dashboard'}"
    return body, th + " / " + en


def deliver(job, line_token, line_request, smtp_cfg, text_mail, site=""):
    """Runs in a background thread. Returns a list of problems (empty when everything went)."""
    errs = []
    body, subject = message_text(job, site)
    if job["line"] and line_token:
        for lid in job["line"]:
            code, resp = line_request(line_token, "/v2/bot/message/push", {"to": lid, "messages": [{"type": "text", "text": body[:4900]}]})
            if code != 200:
                errs.append(f"LINE {code}")
    if job["email"] and smtp_cfg.get("host"):
        e = text_mail(smtp_cfg, ", ".join(job["email"]), "DeepDistrict · " + subject, body)
        if e:
            errs.append("email: " + str(e)[:120])
    return errs


def listing(con, open_only=True, limit=60):
    q = "SELECT * FROM staff_alerts " + ("WHERE done=0 " if open_only else "") + "ORDER BY ts DESC LIMIT ?"
    return [dict(r) for r in con.execute(q, (limit,))]


def count_open(con):
    return con.execute("SELECT COUNT(*) FROM staff_alerts WHERE done=0").fetchone()[0]


def latest_ts(con):
    r = con.execute("SELECT MAX(ts) FROM staff_alerts WHERE done=0").fetchone()
    return r[0] or 0


def mark_done(con, aid, by):
    if aid == "*":
        con.execute("UPDATE staff_alerts SET done=1, done_by=?, done_at=? WHERE done=0", (by, _now()))
    else:
        con.execute("UPDATE staff_alerts SET done=1, done_by=?, done_at=? WHERE id=?", (by, _now(), aid))


def done_for_src(con, src, by):
    """Staff replied in this person's LINE chat from the back office: their open alerts are answered."""
    con.execute("UPDATE staff_alerts SET done=1, done_by=?, done_at=? WHERE src=? AND done=0", (by, _now(), src))
