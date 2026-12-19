"""LINE chat inbox: every message in and out of the LINE account, per LINE contact, so staff can read the
history and answer from the back office.

- In: what people type (text), and what else they send (a sticker / photo: only what it was).
- Auto: what DeepDistrict answered by itself (cards are kept as their short text), and notifications it pushed.
- Out: what staff sent from the back office (a LINE push: counts toward the monthly LINE quota).

The history is new data kept in its own table. Nothing here changes learners, parents, lessons or any other record.
Staff can delete one person's chat history; nothing is deleted by itself.
"""
import time

KEEP_TEXT = 2000          # characters kept per message


def ensure(con):
    con.execute("""CREATE TABLE IF NOT EXISTS line_chat (id INTEGER PRIMARY KEY AUTOINCREMENT, line_user_id TEXT NOT NULL,
                   dir TEXT NOT NULL, kind TEXT NOT NULL, text TEXT NOT NULL, at REAL NOT NULL, by TEXT)""")
    con.execute("CREATE INDEX IF NOT EXISTS line_chat_u ON line_chat(line_user_id, id)")
    con.execute("CREATE TABLE IF NOT EXISTS line_chat_seen (line_user_id TEXT PRIMARY KEY, last_id INTEGER NOT NULL, at REAL NOT NULL)")


def log(con, src, direction, kind, text, by=None, at=None):
    if not src:
        return
    ensure(con)
    con.execute("INSERT INTO line_chat (line_user_id, dir, kind, text, at, by) VALUES (?,?,?,?,?,?)",
                (src, direction, kind, str(text or "")[:KEEP_TEXT], at or time.time(), by))


def describe(msg):
    """(kind, text) of a message we send: a card is kept as its short text."""
    if isinstance(msg, str):
        return "text", msg
    if not isinstance(msg, dict):
        return "other", ""
    t = msg.get("type")
    if t == "text":
        return "text", msg.get("text", "")
    if t in ("flex", "imagemap", "template"):
        # r77.007: keep what the card actually said (hours left, schedule...) so staff can see it in the chat
        body = card_text(msg.get("contents") or msg.get("template") or {})
        alt = msg.get("altText", "")
        return "card", alt + ("\n" + body if body and body != alt else "")
    if t == "image":
        return "image", "[รูปภาพ]"
    return "other", "[" + str(t) + "]"


def card_text(node, out=None):
    """The visible words of a flex card, one per line (buttons shown as [label])."""
    top = out is None
    out = [] if top else out
    if isinstance(node, list):
        for x in node:
            card_text(x, out)
    elif isinstance(node, dict):
        t = node.get("type")
        if t in ("text", "span") and node.get("text"):
            out.append(str(node["text"]))
        elif t == "button" and isinstance(node.get("action"), dict) and node["action"].get("label"):
            out.append("[" + str(node["action"]["label"]) + "]")
        if node.get("contents") and t != "text" or t in ("bubble", "carousel"):
            for k in ("header", "hero", "body", "footer", "contents"):
                if k in node and k != "contents" or (k == "contents" and t != "text"):
                    card_text(node.get(k), out)
        elif t == "text" and node.get("contents") and not node.get("text"):
            out.append("".join(str(x.get("text", "")) for x in node["contents"] if isinstance(x, dict)))
    return "\n".join(x for x in out if x.strip())[:1800] if top else out


def log_out(con, src, msg, direction="auto", by=None):
    for m in (msg if isinstance(msg, list) else [msg]):
        kind, text = describe(m)
        if text:
            log(con, src, direction, kind, text, by)


def log_events(con, events):
    """What people sent, from the webhook."""
    for ev in events:
        src = (ev.get("source") or {}).get("userId")
        if not src or (ev.get("source") or {}).get("type", "user") != "user":
            continue
        t, m = ev.get("type"), ev.get("message") or {}
        at = (ev.get("timestamp") or 0) / 1000 or None
        if t == "message":
            mt = m.get("type")
            if mt == "text":
                log(con, src, "in", "text", m.get("text", ""), at=at)
            else:
                log(con, src, "in", mt or "other", {"sticker": "[สติกเกอร์]", "image": "[รูปภาพ]", "video": "[วิดีโอ]", "audio": "[ข้อความเสียง]",
                                                     "file": "[ไฟล์]", "location": "[ตำแหน่ง]"}.get(mt, "[" + str(mt) + "]"), at=at)
        elif t == "follow":
            log(con, src, "note", "note", "เพิ่มเพื่อน LINE", at=at)
        elif t == "unfollow":
            log(con, src, "note", "note", "บล็อก / เลิกเป็นเพื่อน", at=at)
        elif t == "postback":
            log(con, src, "in", "tap", "[แตะปุ่ม]", at=at)


def unread_total(con):
    ensure(con)
    return con.execute("""SELECT COUNT(*) FROM line_chat c LEFT JOIN line_chat_seen s ON s.line_user_id=c.line_user_id
                          JOIN line_contacts k ON k.line_user_id=c.line_user_id
                          WHERE c.dir='in' AND c.id > COALESCE(s.last_id, 0) AND k.hidden=0""").fetchone()[0]


def conversations(con, names):
    """Everyone with chat history, newest first. names = {line_user_id: [linked person names]}."""
    ensure(con)
    rows = con.execute("""SELECT c.line_user_id AS u, MAX(c.id) AS last_id, MAX(c.at) AS at,
                                 SUM(CASE WHEN c.dir='in' AND c.id > COALESCE(s.last_id, 0) THEN 1 ELSE 0 END) AS unread
                          FROM line_chat c LEFT JOIN line_chat_seen s ON s.line_user_id=c.line_user_id
                          GROUP BY c.line_user_id ORDER BY at DESC LIMIT 500""").fetchall()
    out = []
    for r in rows:
        k = con.execute("SELECT display_name, picture, followed, hidden FROM line_contacts WHERE line_user_id=?", (r["u"],)).fetchone()
        if k and k["hidden"]:
            continue
        last = con.execute("SELECT dir, kind, text FROM line_chat WHERE id=?", (r["last_id"],)).fetchone()
        out.append({"id": r["u"], "name": (k["display_name"] if k else "") or "", "picture": (k["picture"] if k else "") or "",
                    "followed": bool(k["followed"]) if k else True, "people": names.get(r["u"], []),
                    "at": r["at"], "unread": r["unread"] or 0, "last": {"dir": last["dir"], "kind": last["kind"], "text": last["text"][:120]} if last else None})
    return out


def thread(con, src, limit=200):
    ensure(con)
    rows = con.execute("SELECT id, dir, kind, text, at, by FROM line_chat WHERE line_user_id=? ORDER BY id DESC LIMIT ?", (src, limit)).fetchall()
    return [dict(r) for r in reversed(rows)]


def mark_seen(con, src):
    ensure(con)
    last = con.execute("SELECT MAX(id) FROM line_chat WHERE line_user_id=?", (src,)).fetchone()[0] or 0
    con.execute("INSERT INTO line_chat_seen (line_user_id, last_id, at) VALUES (?,?,?) ON CONFLICT(line_user_id) DO UPDATE SET last_id=excluded.last_id, at=excluded.at",
                (src, last, time.time()))


def delete(con, src):
    ensure(con)
    n = con.execute("DELETE FROM line_chat WHERE line_user_id=?", (src,)).rowcount
    con.execute("DELETE FROM line_chat_seen WHERE line_user_id=?", (src,))
    return n
