"""Self sign-up: a learner or parent asks for an account from the sign-in screen, an admin approves it.

- Off by default. The admin switches "Create a new account" on the sign-in screen on or off (kv signupOpen).
- The form asks for NO password. When an admin approves, ONE new person record is added (a new id — existing
  records are never changed) and a one-time "create your password" link goes to that email inbox (or, without
  email set up, to the admin to send privately). So only the owner of the email can ever sign in: typing someone
  else's email on the form gets the typist nothing.
- A second request for an email that is already waiting is ignored (the first one stays). Rejecting removes the
  request; requests are not kept in the permanent archive (history.SKIP).
- The answer to the applicant is always the same ("received"), so the form never tells whether an email
  already has an account. The admin sees that instead.
"""
import json
import re
import secrets
from datetime import datetime, timezone

ROLES = ("student", "parent")
MAX_PENDING = 300
FIELDS = {"name": 120, "nick": 40, "email": 254, "phone": 60, "school": 120, "grade": 60, "child": 300, "note": 600}


def init(con):
    con.executescript("""
    CREATE TABLE IF NOT EXISTS signups (id TEXT PRIMARY KEY, at TEXT NOT NULL, data TEXT NOT NULL);
    """)


def _now():
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def _kv(con, key, default):
    r = con.execute("SELECT value FROM kv WHERE key=?", (key,)).fetchone()
    return json.loads(r["value"]) if r else default


def is_open(con):
    return bool(_kv(con, "signupOpen", False))


def set_open(con, on):
    con.execute("INSERT INTO kv (key, value) VALUES ('signupOpen', ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value", (json.dumps(bool(on)),))


def clean(body):
    """Checks the form. Returns (data, error_code)."""
    d = {k: re.sub(r"\s+", " ", str(body.get(k) or "")).strip()[:n] for k, n in FIELDS.items()}
    d["email"] = d["email"].lower()
    d["role"] = body.get("role") if body.get("role") in ROLES else ""
    if not d["role"]:
        return None, "role"
    if len(d["name"]) < 2:
        return None, "name"
    if not re.fullmatch(r"[^@\s]{1,64}@[^@\s]{1,190}\.[a-z]{2,24}", d["email"]):
        return None, "email"
    if len(d["phone"]) < 6:
        return None, "phone"
    if d["role"] == "parent" and len(d["child"]) < 2:
        return None, "child"
    if not body.get("agree"):
        return None, "agree"
    return d, None


def apply(con, d, users):
    """Stores one request. Returns "new", "same" (that email is already waiting: the first request stays) or "full"."""
    for r in con.execute("SELECT data FROM signups").fetchall():
        if json.loads(r["data"]).get("email") == d["email"]:
            return "same"
    if con.execute("SELECT COUNT(*) FROM signups").fetchone()[0] >= MAX_PENDING:
        return "full"
    d = dict(d, exists=any((u.get("email") or "").strip().lower() == d["email"] for u in users))
    con.execute("INSERT INTO signups (id, at, data) VALUES (?,?,?)", ("s" + secrets.token_hex(8), _now(), json.dumps(d, ensure_ascii=False)))
    return "new"


def pending(con, users):
    emails = {(u.get("email") or "").strip().lower() for u in users}
    out = []
    for r in con.execute("SELECT id, at, data FROM signups ORDER BY at DESC").fetchall():
        d = json.loads(r["data"])
        d.update(id=r["id"], at=r["at"], exists=d.get("email") in emails)
        out.append(d)
    return out


def count(con):
    return con.execute("SELECT COUNT(*) FROM signups").fetchone()[0]


def take(con, sid):
    r = con.execute("SELECT data FROM signups WHERE id=?", (sid,)).fetchone()
    return json.loads(r["data"]) if r else None


def remove(con, sid):
    con.execute("DELETE FROM signups WHERE id=?", (sid,))


def new_user(d, role, now):
    """The ONE new person record an approval adds (a new id; nothing else is touched)."""
    u = {"id": "u" + secrets.token_hex(6), "role": role, "name": d["name"], "email": d["email"], "phone": d.get("phone", ""),
         "active": True, "createdAt": now, "signedUp": True}
    for k in ("nick", "school", "grade"):
        if d.get(k) and role == "student":
            u[k] = d[k]
    notes = []
    if d.get("child"):
        notes.append(("Child / children: " if role == "parent" else "Parent: ") + d["child"])
    if d.get("note"):
        notes.append(d["note"])
    if notes:
        u["notes"] = "\n".join(notes)
    return u
