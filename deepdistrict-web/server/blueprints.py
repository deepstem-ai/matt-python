"""Exam blueprints that staff save by name in the Import from AI window (kv key "examBlueprints").

A blueprint is the builder's settings (exam type, school, track, level, parts, CEFR mix, topics …) kept as plain JSON so
the browser can load it back into the builder. Each person sees and changes only their own (admins see everyone's).
Starter blueprints ship as a file (admin/data/starter-blueprints.json) and are never stored here.
"""

import json
import re
import secrets

KEY = "examBlueprints"
MAX_EACH = 60            # per person
MAX_BYTES = 60_000       # one blueprint


def _all(con):
    r = con.execute("SELECT value FROM kv WHERE key=?", (KEY,)).fetchone()
    try:
        v = json.loads(r["value"]) if r else []
    except (ValueError, TypeError):
        v = []
    return v if isinstance(v, list) else []


def _put(con, items):
    con.execute("INSERT INTO kv (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value", (KEY, json.dumps(items, ensure_ascii=False)))


def listing(con, me):
    admin = me.get("role") == "admin"
    return [x for x in _all(con) if admin or x.get("owner") == me["id"]]


def save(con, me, body, now):
    name = re.sub(r"\s+", " ", str(body.get("name") or "")).strip()[:80]
    data = body.get("data")
    if not name:
        raise ValueError("give the blueprint a name")
    if not isinstance(data, dict):
        raise ValueError("blueprint data missing")
    if len(json.dumps(data, ensure_ascii=False)) > MAX_BYTES:
        raise ValueError("this blueprint is too large to save")
    items = _all(con)
    mine = [x for x in items if x.get("owner") == me["id"]]
    old = next((x for x in mine if x.get("name", "").lower() == name.lower()), None)
    if old:                                   # same name → replaced (the builder asks first)
        old.update(data=data, updatedAt=now)
        rec = old
    else:
        if len(mine) >= MAX_EACH:
            raise ValueError(f"at most {MAX_EACH} saved blueprints each — delete one first")
        rec = {"id": "bp" + secrets.token_hex(5), "name": name, "owner": me["id"], "ownerName": me.get("name", ""), "createdAt": now, "updatedAt": now, "data": data}
        items.append(rec)
    _put(con, items)
    return rec


def delete(con, me, bid):
    items = _all(con)
    keep = [x for x in items if not (x.get("id") == bid and (x.get("owner") == me["id"] or me.get("role") == "admin"))]
    if len(keep) == len(items):
        raise LookupError("blueprint not found")
    _put(con, keep)
    return True
