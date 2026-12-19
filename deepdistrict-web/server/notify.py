"""DeepDistrict notifications: in-app inbox, email and LINE Official Account.

* Events are created from changes saved through /api/sync (enrolment, receipt, change requests,
  moved/cancelled/learned lessons, low hours) and by the reminder job (lesson tomorrow).
* Each person chooses events and channels; the admin switches events on/off globally.
* LINE: pushes are grouped per person (one message per run) and counted against a monthly
  quota (LINE OA free plan) — when the quota is used up, LINE is skipped (email still goes).
  Replies to messages the person sends (link code, "schedule", "hours") are free.
"""

import base64
import sys
import contextvars
import hashlib
import hmac
import json
import os
import re
import secrets
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import date, datetime, timedelta, timezone

import linekit  # noqa: E402  (course cards and quick replies in the chat)

LINE_API = os.environ.get("DD_LINE_API", "https://api.line.me")
LINE_DATA_API = os.environ.get("DD_LINE_DATA_API", os.environ.get("DD_LINE_API", "https://api-data.line.me"))
TZ = timezone(timedelta(hours=7))  # Bangkok
DATA_DIR = os.environ.get("DD_DATA_DIR") or os.path.join(os.path.dirname(os.path.abspath(__file__)), "data")
FILES_DIR = os.path.join(DATA_DIR, "line_files")     # pictures / PDFs sent to parents (never committed, never in a zip)
FILE_DAYS = 90                                         # the private link works this long, then the file is removed
IMAGE_MAX, PREVIEW_MAX, PDF_MAX = 5 * 1024 * 1024, 1024 * 1024, 10 * 1024 * 1024
# r77.014 (owner's rule): messages to learners and parents about payments and renewing a course never go out by
# themselves — they wait in "Waiting for an admin" until an admin presses Send (or Don't send).
HOLD = ("receipt", "low_hours")
EVENTS = ["enrolment", "receipt", "request_new", "request_decided", "lesson_changed", "lesson_done", "lesson_summary", "reminder", "low_hours"]
# lesson summary: sent `delayMin` minutes after the teacher logs a lesson (time to fix a typo); built from the lesson as
# it is THEN, so a later edit inside the wait is what goes out. to: parent (or the learner when there is no parent) / student / both
SUMMARY_DEFAULT = {"on": True, "delayMin": 1, "to": "parent", "noshow": True, "auto": True, "image": True}
# r77.029: the wait can also be given in seconds (delaySec, optional; when it is there it wins over delayMin).
# The wait starts when the lesson has ended AND the teacher has logged it, whichever is later.
BETA_NOTE = ("🤖 ข้อความนี้ส่งอัตโนมัติจากระบบหลังจบคาบเรียน", "🤖 Sent automatically by our system after the lesson")


def summary_wait(sm):
    """Seconds to wait before a summary goes (0 … 4 hours)."""
    try:
        if sm.get("delaySec") is not None:
            return max(0, min(14400, int(sm.get("delaySec"))))
        return max(0, min(240, int(sm.get("delayMin") if sm.get("delayMin") is not None else 1))) * 60
    except (TypeError, ValueError):
        return 60


def lesson_end(s):
    """When the lesson ends (epoch seconds, Bangkok time), or 0 when the time is not known."""
    try:
        d = datetime.strptime(str(s.get("date"))[:10] + " " + (str(s.get("start") or "") or "23:59")[:5], "%Y-%m-%d %H:%M").replace(tzinfo=TZ)
        return (d + timedelta(hours=float(s.get("hours") or 0))).timestamp()
    except (TypeError, ValueError):
        return 0
DEFAULT_SETTINGS = {"events": {e: True for e in EVENTS}, "quota": 300, "reminderHour": 17, "summary": dict(SUMMARY_DEFAULT)}
AUTO_TOPIC = "เรียนตามปกติ (บันทึกอัตโนมัติ) · Regular lesson (recorded automatically)"
ACTIVITIES = {"review": ("ทบทวนบทเรียนเดิม", "Review last lesson"), "new": ("เรียนเนื้อหาใหม่", "New content"), "vocab": ("คำศัพท์", "Vocabulary"),
              "grammar": ("ไวยากรณ์", "Grammar"), "reading": ("การอ่าน", "Reading"), "listening": ("การฟัง", "Listening"),
              "speaking": ("การพูด", "Speaking"), "writing": ("การเขียน", "Writing"), "exercises": ("ทำแบบฝึกหัด", "Exercises"),
              "test": ("ทำข้อสอบฝึก", "Practice test"), "answers": ("เฉลยและอธิบาย", "Went through answers"), "hwcheck": ("ตรวจการบ้าน", "Checked homework"),
              "hw": ("ให้การบ้าน", "Homework given"), "qa": ("ถาม-ตอบข้อสงสัย", "Questions & answers"), "coding": ("เขียนโค้ด / ทำโปรเจกต์", "Coding / project"),
              "lab": ("ทดลอง / ลงมือทำ", "Experiment / hands-on")}
STAFF = ("admin", "teacher")


# ---------------------------------------------------------------- storage


def line_err(code, d):
    """LINE's own words about what is wrong, with the details (which property), so staff and support can fix it."""
    d = d if isinstance(d, dict) else {}
    msg = str(d.get("message") or "").strip()
    det = "; ".join(f"{x.get('property', '')}: {x.get('message', '')}".strip(": ") for x in (d.get("details") or [])[:4] if isinstance(x, dict))
    return (f"LINE {code}" + (": " + msg if msg else "") + (" — " + det if det else ""))[:400] if code else (msg or "no answer from LINE")[:400]


def _lab(s, n=20):
    """A button label LINE accepts: at most n characters, counted as LINE does (an emoji can count as two)."""
    s = re.sub(r"\s+", " ", str(s or "")).strip()
    while len(s.encode("utf-16-le")) // 2 > n:
        s = s[:-1]
    return s

SITE = "https://deepdistrict.si"          # the only address customers are ever sent to


def ours(u):
    """True for https://deepdistrict.si and its sub-addresses only."""
    return bool(re.fullmatch(r"https://([a-z0-9-]+\.)*deepdistrict\.si", (u or "").strip().rstrip("/").lower()))


def public_site(s=None):
    """Every link sent to customers (LINE messages, menus, cards, files) starts with https://deepdistrict.si — never
    the hosting company's address (…pythonanywhere.com) and never the address the page happened to be opened with.
    DD_PUBLIC_ORIGIN may only name an address under deepdistrict.si."""
    fixed = os.environ.get("DD_PUBLIC_ORIGIN", "").strip().rstrip("/")
    return fixed if ours(fixed) else SITE


_HOSTING = re.compile(r"https?://(?:[a-z0-9-]+\.)*(?:pythonanywhere\.com|localhost|127\.0\.0\.1)(?::\d+)?", re.I)


def own_text(t):
    """The same safety net for e-mails and other text: the hosting company's address becomes https://deepdistrict.si."""
    return re.sub(r"https?://(?:[a-z0-9-]+\.)*pythonanywhere\.com(?::\d+)?", public_site(), t or "", flags=re.I)


def own_links(payload):
    """Last safety net before anything goes to LINE: a hosting-company (or this-computer) address anywhere in a
    message — even one typed by staff — is replaced with https://deepdistrict.si."""
    if payload is None:
        return None
    raw = json.dumps(payload, ensure_ascii=False)
    if not _HOSTING.search(raw):
        return payload
    return json.loads(_HOSTING.sub(public_site(), raw))

def init(con):
    con.executescript("""
    CREATE TABLE IF NOT EXISTS notifications (id TEXT PRIMARY KEY, key TEXT UNIQUE, at TEXT NOT NULL, user_id TEXT NOT NULL,
        event TEXT NOT NULL, text_th TEXT NOT NULL, text_en TEXT NOT NULL, read INTEGER DEFAULT 0,
        email TEXT DEFAULT 'off', line TEXT DEFAULT 'off', error TEXT);
    CREATE INDEX IF NOT EXISTS notif_user ON notifications(user_id, at);
    CREATE TABLE IF NOT EXISTS user_prefs (user_id TEXT PRIMARY KEY, data TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS line_users (user_id TEXT PRIMARY KEY, line_user_id TEXT NOT NULL, linked_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS line_codes (code TEXT PRIMARY KEY, user_id TEXT NOT NULL, expires REAL NOT NULL);
    CREATE TABLE IF NOT EXISTS line_pending (line_user_id TEXT PRIMARY KEY, user_id TEXT NOT NULL, at REAL NOT NULL);
    CREATE TABLE IF NOT EXISTS line_consents (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT NOT NULL, line_user_id TEXT,
        at TEXT NOT NULL, action TEXT NOT NULL, version TEXT NOT NULL, via TEXT);
    CREATE TABLE IF NOT EXISTS line_contacts (line_user_id TEXT PRIMARY KEY, display_name TEXT, picture TEXT, profile_at REAL,
        first_at TEXT NOT NULL, last_at TEXT NOT NULL, last_text TEXT, followed INTEGER NOT NULL DEFAULT 1, hidden INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS line_files (token TEXT PRIMARY KEY, name TEXT NOT NULL, kind TEXT NOT NULL, size INTEGER NOT NULL,
        at REAL NOT NULL, by TEXT, expires REAL NOT NULL);
    CREATE TABLE IF NOT EXISTS notif_files (nid TEXT NOT NULL, token TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS notif_files_n ON notif_files(nid);
    CREATE TABLE IF NOT EXISTS lesson_summaries (session_id TEXT PRIMARY KEY, due REAL NOT NULL, state TEXT NOT NULL DEFAULT 'waiting',
        sent_at TEXT, n INTEGER NOT NULL DEFAULT 0, info TEXT);
    """)


def _kv(con, key, default):
    r = con.execute("SELECT value FROM kv WHERE key=?", (key,)).fetchone()
    return json.loads(r["value"]) if r else default


def _set_kv(con, key, value):
    con.execute("INSERT INTO kv (key, value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value", (key, json.dumps(value, ensure_ascii=False)))


def _rec(con, col, rid):
    r = con.execute("SELECT data FROM records WHERE col=? AND id=? AND archived=0", (col, rid)).fetchone() if rid else None
    return json.loads(r["data"]) if r else None


def _col(con, col):
    return [json.loads(r["data"]) for r in con.execute("SELECT data FROM records WHERE col=? AND archived=0", (col,))]


def settings(con):
    s = _kv(con, "notify", {})
    out = json.loads(json.dumps(DEFAULT_SETTINGS))
    out.update({k: v for k, v in s.items() if k not in ("events", "summary")})
    out["events"].update(s.get("events", {}))
    out["summary"].update(s.get("summary") or {})
    return out


# ---------------------------------------------------------------- Thai or English, chosen by each LINE customer
# The choice lives in its own small table (line_lang), never in the centre's records. Order: what the person chose in
# the chat > a linked family's language setting (if English) > the language of their LINE app > Thai.
_LANG = contextvars.ContextVar("dd_line_lang", default="th")
LANG_EN_WORDS = ("🌐 english", "english please", "in english", "switch to english", "language english", "lang en", "en")
LANG_TH_WORDS = ("🌐 ภาษาไทย", "ภาษาไทย", "ไทย", "thai", "th", "เป็นภาษาไทย", "lang th")
LANG_TOGGLE = ("language", "lang", "🌐", "เปลี่ยนภาษา", "ภาษา", "change language")


def wd(text):
    """The words a button sends, in the reply's language (both languages are understood)."""
    return en_text(text) if _LANG.get() == "en" else text


def tr(th, en):
    """The text in the language of the reply being built."""
    return en if _LANG.get() == "en" else th


def cur_lang():
    return _LANG.get()


def use_lang(lang):
    """Build what follows in this language; returns a token for reset_lang."""
    return _LANG.set("en" if lang == "en" else "th")


def reset_lang(tok):
    try:
        _LANG.reset(tok)
    except (ValueError, LookupError):
        _LANG.set("th")


def _lang_table(con):
    con.execute("CREATE TABLE IF NOT EXISTS line_lang (line_user_id TEXT PRIMARY KEY, lang TEXT NOT NULL, chosen INTEGER NOT NULL DEFAULT 0, at REAL)")


def lang_of(con, src):
    """'th' or 'en' for a LINE user."""
    if not src:
        return "th"
    _lang_table(con)
    r = con.execute("SELECT lang, chosen FROM line_lang WHERE line_user_id=?", (src,)).fetchone()
    if r and r["chosen"]:
        return "en" if r["lang"] == "en" else "th"
    for u in con.execute("SELECT user_id FROM line_users WHERE line_user_id=?", (src,)).fetchall():
        if prefs(con, u["user_id"]).get("lang") == "en":
            return "en"
    return "en" if r and r["lang"] == "en" else "th"


def set_lang(con, src, lang, chosen=True):
    _lang_table(con)
    lang = "en" if lang == "en" else "th"
    if not chosen and con.execute("SELECT 1 FROM line_lang WHERE line_user_id=? AND chosen=1", (src,)).fetchone():
        return                                    # the person's own choice always wins over their phone's language
    con.execute("INSERT INTO line_lang (line_user_id, lang, chosen, at) VALUES (?,?,?,?) ON CONFLICT(line_user_id) DO UPDATE SET lang=excluded.lang, chosen=excluded.chosen, at=excluded.at",
                (src, lang, 1 if chosen else 0, time.time()))


def english_users(con):
    """LINE users whose replies (and menu) are in English."""
    _lang_table(con)
    ids = [r["line_user_id"] for r in con.execute("SELECT line_user_id FROM line_lang WHERE lang='en'")]
    ids += [r["line_user_id"] for r in con.execute("SELECT user_id, line_user_id FROM line_users") if prefs(con, r["user_id"]).get("lang") == "en"]
    return [x for x in dict.fromkeys(ids) if lang_of(con, x) == "en"]


def everyone(con):
    """r77.006: every LINE friend we know, with their language — so a new default menu really reaches them
    (a menu tied to one person, e.g. after tapping a tab of an old 2-tab menu, would otherwise hide it)."""
    ids = [r["line_user_id"] for r in con.execute("SELECT line_user_id FROM line_contacts WHERE followed=1 AND hidden=0")]
    ids += [r["line_user_id"] for r in con.execute("SELECT line_user_id FROM line_users")]
    return [(x, lang_of(con, x)) for x in dict.fromkeys(ids) if re.fullmatch(r"U[0-9a-f]{32}", x or "")]


OWNER_LINES = set()      # r77.046: LINE users with the owner menu (kept by lineowner); language / season menus leave them alone
_menu_jobs = []          # (LINE user, language): their menu at the bottom of the chat follows the language (done outside the lock)


def take_menu_jobs():
    out = list(_menu_jobs)
    del _menu_jobs[:]
    return out


def line_config(con):
    return _kv(con, "line", {})


def prefs(con, uid):
    r = con.execute("SELECT data FROM user_prefs WHERE user_id=?", (uid,)).fetchone()
    p = json.loads(r["data"]) if r else {}
    p.setdefault("lang", "th")
    p.setdefault("channels", {"email": True, "line": True})
    p.setdefault("events", {})
    for e in EVENTS:
        p["events"].setdefault(e, True)
    return p


def set_prefs(con, uid, p):
    clean = {"lang": "en" if p.get("lang") == "en" else "th",
             "channels": {k: bool((p.get("channels") or {}).get(k, True)) for k in ("email", "line")},
             "events": {e: bool((p.get("events") or {}).get(e, True)) for e in EVENTS}}
    con.execute("INSERT INTO user_prefs (user_id, data) VALUES (?,?) ON CONFLICT(user_id) DO UPDATE SET data=excluded.data", (uid, json.dumps(clean)))
    return clean


def line_user(con, uid):
    r = con.execute("SELECT line_user_id FROM line_users WHERE user_id=?", (uid,)).fetchone()
    return r["line_user_id"] if r else None


# ---------------------------------------------------------------- PDPA: consent for LINE messages
# The person agrees in the LINE chat with one tap after a short notice; the record keeps who, when, which notice and how.
# They stop any time: type "หยุด"/"stop", disconnect in the portal, or block the account. Under-10s are linked by a parent.
CONSENT_VERSION = "line-1 (2026-12)"
YES = ("ยินยอม", "ยอมรับ", "ตกลง", "agree", "yes", "ok")
NO = ("ไม่ยินยอม", "ไม่ใช่", "ไม่ตกลง", "disagree", "no", "not me")
PENDING_SECS = 7 * 86400          # a code or a staff match waits up to 7 days for the person's "ยินยอม"
STOP = ("หยุด", "หยุดส่ง", "ยกเลิก", "stop", "unsubscribe")


def consent_log(con, uid, action, via, line_id=None):
    con.execute("INSERT INTO line_consents (user_id, line_user_id, at, action, version, via) VALUES (?,?,?,?,?,?)",
                (uid, line_id, datetime.now(timezone.utc).isoformat(timespec="seconds"), action, CONSENT_VERSION, via))


def consent(con, uid):
    """When the person last agreed (ISO time) — None if never, or if they stopped afterwards."""
    r = con.execute("SELECT action, at FROM line_consents WHERE user_id=? ORDER BY id DESC LIMIT 1", (uid,)).fetchone()
    return r["at"] if r and r["action"] == "given" else None


def line_ok(con, uid):
    """Linked AND agreed: only then do messages go to this person's LINE."""
    return bool(line_user(con, uid)) and bool(consent(con, uid))


def disconnect(con, uid, via):
    lid = line_user(con, uid)
    con.execute("DELETE FROM line_users WHERE user_id=?", (uid,))
    con.execute("DELETE FROM line_pending WHERE user_id=?", (uid,))
    if lid or consent(con, uid):
        consent_log(con, uid, "withdrawn", via, lid)


def _age(u):
    try:
        b, t = date.fromisoformat(str(u.get("dob"))[:10]), datetime.now(TZ).date()
        return t.year - b.year - ((t.month, t.day) < (b.month, b.day))
    except ValueError:
        return None


def notice(con, uid, site=""):
    u = _rec(con, "users", uid) or {}
    kids = [x for x in _col(con, "users") if x.get("guardianId") == uid] if u.get("role") == "parent" else [u]
    names = ", ".join(x.get("nick") or x.get("name") or "" for x in kids) or (u.get("nick") or u.get("name") or "")
    link = public_site() + "/pages/legal.html#line"
    return (f"📲 รับข่าวการเรียนของ {names} ทาง LINE\n"
            "DeepDistrict จะส่ง: สรุปการเรียนแต่ละครั้ง การเตือนก่อนเรียน การเลื่อน/ยกเลิกคาบ และชั่วโมงคงเหลือ\n"
            "ข้อมูลที่ใช้: ชื่อเล่น คอร์ส วันเวลาเรียน และบันทึกจากครู — ใช้เพื่อการเรียนเท่านั้น ไม่ขายหรือส่งต่อ\n"
            "หยุดได้ทุกเมื่อ แค่พิมพ์ \"หยุด\"" + (f"\nอ่านเพิ่มเติม: {link}" if link else "") +
            "\n\nกด \"ยินยอม\" เพื่อเริ่มรับข้อความ\n\n"
            f"Lesson news for {names} on LINE: summaries, reminders, changes and hours left. Used only for lessons; "
            "never sold or shared. Type \"stop\" any time. Tap \"ยินยอม\" (agree) to start.")


# ---------------------------------------------------------------- LINE contacts (people who added or wrote to the account)
def touch_contact(con, src, ev):
    """Remember who is in touch: LINE name (fetched later), when, and their last message (short). Returns the row."""
    now = datetime.now(timezone.utc).isoformat(timespec="seconds")
    text = ((ev.get("message") or {}).get("text") or "").strip()[:200] if ev.get("type") == "message" else ""
    label = {"follow": "(added as friend)", "unfollow": "(blocked the account)", "postback": "(tapped a button)"}.get(ev.get("type"), "")
    if (ev.get("message") or {}).get("type") not in (None, "text"):
        label = "(" + ev["message"]["type"] + ")"            # a sticker or photo: we keep only what it was
    con.execute("""INSERT INTO line_contacts (line_user_id, first_at, last_at, last_text, followed) VALUES (?,?,?,?,?)
                   ON CONFLICT(line_user_id) DO UPDATE SET last_at=excluded.last_at, last_text=excluded.last_text,
                   followed=CASE WHEN ? = 'unfollow' THEN 0 WHEN ? IN ('follow', 'message') THEN 1 ELSE followed END""",
                (src, now, now, text or label, 0 if ev.get("type") == "unfollow" else 1, ev.get("type"), ev.get("type")))
    return con.execute("SELECT * FROM line_contacts WHERE line_user_id=?", (src,)).fetchone()


def needs_profile(con, src):
    r = con.execute("SELECT profile_at, followed FROM line_contacts WHERE line_user_id=?", (src,)).fetchone()
    return bool(r and r["followed"] and (not r["profile_at"] or time.time() - r["profile_at"] > 7 * 86400))


def save_profile(con, src, prof):
    name = str(prof.get("displayName") or "")[:80]
    pic = str(prof.get("pictureUrl") or "")
    pic = pic if pic.startswith("https://") and len(pic) < 400 else ""
    con.execute("UPDATE line_contacts SET display_name=COALESCE(NULLIF(?, ''), display_name), picture=?, profile_at=? WHERE line_user_id=?",
                (name, pic, time.time(), src))
    lg = str(prof.get("language") or "").lower()
    if lg:
        set_lang(con, src, "th" if lg.startswith("th") else "en", chosen=False)


# ---------------------------------------------------------------- who is this LINE contact? (a suggestion for staff)
# Parents write the learner's name or their phone number in the chat; we suggest the matching parent / learner.
# Staff still confirm with one click and the person still taps "ยินยอม" — nothing is linked automatically.
def _digits(x):
    return re.sub(r"\D", "", str(x or ""))


def suggest_for(con, text, display=""):
    text = (text or "").strip()
    if len(text) < 3 and not display:
        return []
    blob = (text + " " + (display or "")).lower()
    phones = {d[-9:] for d in re.findall(r"0\d{8,9}", _digits(text.replace("+66", "0"))) if len(d) >= 9}
    users = [u for u in _col(con, "users") if u.get("role") in ("student", "parent") and u.get("active", True) is not False and not u.get("example")]
    by_id = {u["id"]: u for u in users}
    found = {}

    def add(u, why, score):
        if u.get("role") == "student" and u.get("guardianId") in by_id:
            u, why = by_id[u["guardianId"]], why + " → parent"
        if score > found.get(u["id"], ("", 0))[1]:
            found[u["id"]] = (why, score)

    for u in users:
        for ph in (u.get("phone"), u.get("parentPhone")):
            d = _digits(ph)
            if len(d) >= 9 and d[-9:] in phones:
                add(by_id.get(u.get("guardianId")) or u if ph == u.get("parentPhone") else u, "phone", 3)
        name = (u.get("name") or "").lower().strip()
        parts = [p for p in re.split(r"\s+", name) if len(p) >= 3]
        if name and len(name) >= 5 and name in blob:
            add(u, "name", 2)
        elif parts and parts[0] in blob and (len(parts) < 2 or parts[1] in blob):
            add(u, "name", 2)
        elif parts and parts[0] in blob:
            add(u, "first name", 1)
        nick = (u.get("nick") or "").lower().strip()
        if len(nick) >= 3 and re.search(r"(น้อง\s*)" + re.escape(nick), blob):
            add(u, "nickname", 1)
    best = sorted(found.items(), key=lambda kv: -kv[1][1])
    if best and best[0][1][1] >= 2:
        best = [b for b in best if b[1][1] >= 2]
    return [{"userId": k, "why": v[0]} for k, v in best[:3]]


def remember_suggestion(con, src, text, display=""):
    con.execute("CREATE TABLE IF NOT EXISTS line_suggest (line_user_id TEXT PRIMARY KEY, data TEXT NOT NULL, at REAL NOT NULL)")
    sug = suggest_for(con, text, display)
    if sug:
        con.execute("INSERT INTO line_suggest (line_user_id, data, at) VALUES (?,?,?) ON CONFLICT(line_user_id) DO UPDATE SET data=excluded.data, at=excluded.at",
                    (src, json.dumps(sug), time.time()))


def to_match_count(con):
    """New people in the LINE contacts waiting for staff (shown as a badge in the menu)."""
    return con.execute("""SELECT COUNT(*) FROM line_contacts c WHERE c.hidden=0 AND c.followed=1
                          AND c.line_user_id NOT IN (SELECT line_user_id FROM line_users)
                          AND c.line_user_id NOT IN (SELECT line_user_id FROM line_pending)
                          AND c.last_at > ?""", ((datetime.now(timezone.utc) - timedelta(days=30)).isoformat(timespec="seconds"),)).fetchone()[0]


def contacts(con):
    linked = {}
    for r in con.execute("SELECT user_id, line_user_id FROM line_users"):
        linked.setdefault(r["line_user_id"], []).append({"userId": r["user_id"], "agreed": consent(con, r["user_id"])})
    pend = {r["line_user_id"]: {"userId": r["user_id"], "at": r["at"]} for r in con.execute("SELECT * FROM line_pending WHERE at > ?", (time.time() - PENDING_SECS,))}
    try:   # r77.011: the others this LINE also waits for
        for r in con.execute("SELECT * FROM line_pending_more WHERE at > ?", (time.time() - PENDING_SECS,)):
            if r["line_user_id"] in pend:
                pend[r["line_user_id"]].setdefault("more", []).append(r["user_id"])
    except Exception:
        pass
    con.execute("CREATE TABLE IF NOT EXISTS line_suggest (line_user_id TEXT PRIMARY KEY, data TEXT NOT NULL, at REAL NOT NULL)")
    sug = {r["line_user_id"]: json.loads(r["data"]) for r in con.execute("SELECT * FROM line_suggest")}
    stopped = {}
    for r in con.execute("SELECT line_user_id, user_id, action, at, via FROM line_consents WHERE line_user_id IS NOT NULL ORDER BY id"):
        stopped[r["line_user_id"]] = {"userId": r["user_id"], "at": r["at"], "via": r["via"]} if r["action"] == "withdrawn" else None
    out = []
    for r in con.execute("SELECT * FROM line_contacts ORDER BY last_at DESC LIMIT 2000"):
        out.append({"id": r["line_user_id"], "name": r["display_name"] or "", "picture": r["picture"] or "", "first": r["first_at"], "last": r["last_at"],
                    "text": r["last_text"] or "", "followed": bool(r["followed"]), "hidden": bool(r["hidden"]),
                    "linked": linked.get(r["line_user_id"], []), "waiting": pend.get(r["line_user_id"]),
                    "stopped": stopped.get(r["line_user_id"]) if not linked.get(r["line_user_id"]) else None,
                    "suggest": [x for x in sug.get(r["line_user_id"], []) if _rec(con, "users", x["userId"])]})
    return out


def match_text(con, uid):
    """The one message a staff match sends. It names only the parent/learner's short name (not the child's
    details): if staff picked the wrong LINE account, a stranger learns nothing about the learner."""
    u = _rec(con, "users", uid) or {}
    who = u.get("nick") or (u.get("name") or "").split(" ")[0]
    return (f"สวัสดีค่ะ จาก DeepDistrict 👋\nบัญชี LINE นี้เป็นของ {who} ใช่ไหมคะ?\n"
            "ถ้าใช่ แตะ \"ยินยอม\" เพื่อรับข่าวการเรียน (สรุปการเรียน การเตือน ชั่วโมงคงเหลือ) — หยุดได้ทุกเมื่อโดยพิมพ์ \"หยุด\"\n"
            "ถ้าไม่ใช่ แตะ \"ไม่ใช่\" ได้เลยค่ะ ขออภัยที่รบกวน\n\n"
            f"Hello from DeepDistrict. Is this LINE account {who}'s? Tap \"ยินยอม\" (agree) to get lesson news, or \"ไม่ใช่\" (not me).")


def _https(site=None):
    """The address for links sent to customers: always the centre's own (https://deepdistrict.si)."""
    return public_site()


def consent_card(con, uid, site="", match=False):
    """The consent invitation as a LINE card (Flex Message): what is sent, what is used, how to stop, two buttons.
    The buttons send the same words as before ("ยินยอม" / "ไม่ใช่"), so the answer is handled exactly as typed text.
    `match=True` is the staff-match question ("is this LINE account X's?"), which names only a short name."""
    u = _rec(con, "users", uid) or {}
    if match:
        who = u.get("nick") or (u.get("name") or "").split(" ")[0]
        title, sub, no = "บัญชี LINE นี้เป็นของ " + who + " ใช่ไหมคะ?", "Is this LINE account " + who + "'s?", "ไม่ใช่"
        alt = f"DeepDistrict: บัญชี LINE นี้เป็นของ {who} ใช่ไหมคะ? แตะ ยินยอม หรือ ไม่ใช่"
    else:
        kids = [x for x in _col(con, "users") if x.get("guardianId") == uid] if u.get("role") == "parent" else [u]
        names = ", ".join(x.get("nick") or x.get("name") or "" for x in kids) or (u.get("nick") or u.get("name") or "")
        title, sub, no = "รับข่าวการเรียนทาง LINE", "สำหรับ " + names + " · Lesson news on LINE", "ไม่ยินยอม"
        alt = f"DeepDistrict: ขอความยินยอมรับข่าวการเรียนของ {names} ทาง LINE — แตะ ยินยอม"
    web = _https(site)
    T = lambda text, **k: {"type": "text", "text": text, "wrap": True, **k}
    row = lambda icon, th, en: {"type": "box", "layout": "horizontal", "spacing": "md", "contents": [
        T(icon, flex=0, size="lg"), {"type": "box", "layout": "vertical", "contents": [T(th, size="sm", color="#14213d", weight="bold"), T(en, size="xxs", color="#6b7a99")]}]}
    body = [T(title, weight="bold", size="lg", color="#0d2463"), T(sub[:110], size="xs", color="#4a5a7a", margin="xs"),
            {"type": "separator", "margin": "lg", "color": "#e3e8f2"},
            {"type": "box", "layout": "vertical", "spacing": "md", "margin": "lg", "contents": [
                row("📘", "สรุปการเรียนทุกครั้ง", "A summary after each lesson"),
                row("⏰", "เตือนก่อนเรียน · เลื่อน / ยกเลิกคาบ", "Reminders and lesson changes"),
                row("⏳", "ชั่วโมงเรียนคงเหลือ", "Hours left in the course")]},
            {"type": "box", "layout": "vertical", "margin": "lg", "paddingAll": "10px", "backgroundColor": "#f3f6fc", "cornerRadius": "8px", "contents": [
                T("🔒 ใช้ชื่อเล่น คอร์ส วันเวลาเรียน และบันทึกจากครู เพื่อการเรียนเท่านั้น ไม่ขายหรือส่งต่อ · หยุดได้ทุกเมื่อ พิมพ์ \"หยุด\"", size="xxs", color="#3b4a66"),
                T("Used only for lessons, never sold or shared. Type \"stop\" any time.", size="xxs", color="#6b7a99", margin="xs")]}]
    foot = [{"type": "button", "style": "primary", "color": "#1d4ed8", "height": "sm", "action": {"type": "message", "label": "✅ ยินยอม (Agree)", "text": "ยินยอม"}},
            {"type": "button", "style": "secondary", "height": "sm", "action": {"type": "message", "label": no + (" (Not me)" if no == "ไม่ใช่" else " (No)"), "text": no}}]
    if web:
        foot.append({"type": "button", "style": "link", "height": "sm", "action": {"type": "uri", "label": "อ่านนโยบายความเป็นส่วนตัว", "uri": web + "/pages/legal.html#line"}})
    bubble = {"type": "bubble", "size": "mega", "body": {"type": "box", "layout": "vertical", "paddingAll": "18px", "contents": body},
              "footer": {"type": "box", "layout": "vertical", "spacing": "sm", "paddingAll": "14px", "contents": foot}}
    if web:
        bubble["hero"] = {"type": "image", "url": web + "/assets/images/line/consent-hero.jpg", "size": "full", "aspectRatio": "20:7", "aspectMode": "cover", "backgroundColor": "#0d1f4f"}
    btn = lambda label: {"type": "action", "action": {"type": "message", "label": label, "text": label}}
    return {"type": "flex", "altText": alt[:390], "contents": bubble, "quickReply": {"items": [btn("ยินยอม"), btn(no)]}}


# ---------------------------------------------------------------- LINE default menu (rich menu)
RICH_NAME = "DeepDistrict menu"
RICH_IMG = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "images", "line", "richmenu.jpg")
RICH_W, RICH_H = 2500, 1686


def richmenu_def(site):
    """Six buttons, 3 x 2, the same layout as assets/images/line/richmenu.jpg."""
    web = _https(site)
    cells = [("message", "ตาราง"), ("message", "ชั่วโมง"), ("message", "สรุป"),
             ("uri", web + "/pages/tests.html"), ("message", "เมนู"), ("message", "ติดต่อเจ้าหน้าที่")]
    labels = ["ตารางเรียน", "ชั่วโมงคงเหลือ", "สรุปการเรียน", "แบบทดสอบฟรี", "เมนูทั้งหมด", "ติดต่อเจ้าหน้าที่"]
    areas = []
    for i, (kind, val) in enumerate(cells):
        x0, x1 = [0, 833, 1666, 2500][i % 3], [0, 833, 1666, 2500][i % 3 + 1]
        y0 = 0 if i < 3 else 843
        act = {"type": "message", "label": labels[i], "text": val} if kind == "message" else {"type": "uri", "label": labels[i], "uri": val}
        areas.append({"bounds": {"x": x0, "y": y0, "width": x1 - x0, "height": 843}, "action": act})
    return {"size": {"width": RICH_W, "height": RICH_H}, "selected": True, "name": RICH_NAME, "chatBarText": "เมนู · Menu", "areas": areas}


RICH_NAME_EN = "DeepDistrict menu EN"
SEASON_NAME_EN = "DeepDistrict season EN"
RICH_IMG_EN = os.path.join(os.path.dirname(RICH_IMG), "richmenu-en.jpg")
EN_TEXT = {"ค้นหา": "search", "ตาราง": "schedule", "ชั่วโมง": "hours", "สรุป": "summary", "ติดต่อเจ้าหน้าที่": "contact staff", "ช่วยเลือกคอร์ส": "guide",
           "เลือกคอร์ส": "categories", "สมัครเรียน": "enrol", "เมนู": "menu", "ตั้งค่า": "settings", "เชื่อมต่อ": "connect", "ดูคอร์สทั้งหมด": "all courses",
           "แนะนำ": "paths", "แนะนำ ม.ต้น": "path lower", "แนะนำ ม.ปลาย": "path upper", "แนะนำ สายหมอ": "path medicine",
           "แนะนำ สายวิศวะ": "path engineering", "แนะนำ สอบ": "path tests", "แนะนำ บทความ": "path articles",
           "แนะนำ โรงเรียน": "path schools"}
EN_LABEL = {"ตารางเรียน": "Schedule", "ชั่วโมงคงเหลือ": "Hours left", "สรุปการเรียน": "Summary", "แบบทดสอบฟรี": "Free tests",
            "เว็บไซต์": "Website", "เมนูทั้งหมด": "All menus", "ติดต่อเจ้าหน้าที่": "Talk to staff"}


def en_text(t):
    """The English words that do the same as a Thai button text (the reply follows the person's language anyway)."""
    return EN_TEXT.get(t, t)


def en_menu(d, name, bar="Menu"):
    """An English twin of a menu definition: same areas, English labels and words."""
    d = json.loads(json.dumps(d))
    d["name"], d["chatBarText"] = name, bar[:14]
    for a in d["areas"]:
        act = a["action"]
        if act.get("label") in EN_LABEL:
            act["label"] = EN_LABEL[act["label"]]
        if act.get("type") == "message":
            act["text"] = en_text(act["text"])
            if act.get("label") in EN_TEXT.values() or not act.get("label"):
                act["label"] = act["text"][:20]
    return d


def _menu_names(token):
    code, lst = line_call(token, "GET", "/v2/bot/richmenu/list")
    return {m["richMenuId"]: m.get("name", "") for m in (lst.get("richmenus") or [])} if code == 200 else None


def _ensure_en_normal(token, site, names):
    for rid, n in names.items():
        if n == RICH_NAME_EN:
            return rid
    try:
        with open(RICH_IMG_EN, "rb") as f:
            data = f.read()
    except OSError:
        return None
    rid, _ = _make_menu(token, en_menu(richmenu_def(site), RICH_NAME_EN), data)
    if rid:
        names[rid] = RICH_NAME_EN
    return rid


def relink_menus(token, site, season, people):
    """people = [(LINE user, 'th' | 'en')]: give each the menu of their language.
    English: the English twin of what they would see (festival menu or the normal menu) — only for DeepDistrict's own
    menus; Thai: what the centre set (chosen people keep the festival menu, others the default)."""
    people = [p for p in (people or []) if p[0] not in OWNER_LINES]      # r77.046: owner LINEs keep the owner menu
    if not people or not token:
        return 0
    names = _menu_names(token)
    if names is None:
        return 0
    code, d = line_call(token, "GET", "/v2/bot/user/all/richmenu")
    default_name = names.get(d.get("richMenuId")) if code == 200 else None
    season = season or {}
    groups = {}
    for src, lang in people:
        in_season = bool(season.get("id")) and (season.get("mode") == "all" or src in (season.get("lineIds") or []))
        rid = None
        if lang == "en":
            if in_season:
                rid = season.get("enId") if season.get("enId") in names else (season.get("id") if season.get("mode") == "some" else None)
            elif default_name == RICH_NAME:
                rid = _ensure_en_normal(token, site, names)
        elif in_season and season.get("mode") == "some":
            rid = season.get("id")
        groups.setdefault(rid, []).append(src)
    done = 0
    for rid, ids in groups.items():
        done += _bulk(token, "link", ids, rid) if rid else _bulk(token, "unlink", ids)
    return done


def image_size(data):
    """(kind, width, height) of a PNG or JPEG, or None."""
    if data[:8] == b"\x89PNG\r\n\x1a\n" and len(data) > 24:
        return "image/png", int.from_bytes(data[16:20], "big"), int.from_bytes(data[20:24], "big")
    if data[:2] == b"\xff\xd8":
        i = 2
        while i + 9 < len(data):
            if data[i] != 0xFF:
                return None
            m, n = data[i + 1], int.from_bytes(data[i + 2:i + 4], "big")
            if m in (0xC0, 0xC1, 0xC2):
                return "image/jpeg", int.from_bytes(data[i + 7:i + 9], "big"), int.from_bytes(data[i + 5:i + 7], "big")
            i += 2 + n
    return None


def richmenu_status(token):
    """(our default menu is set, its id). Read-only."""
    code, d = line_call(token, "GET", "/v2/bot/user/all/richmenu")
    rid = d.get("richMenuId") if code == 200 else None
    if not rid:
        return False, None
    code, m = line_call(token, "GET", "/v2/bot/richmenu/" + rid)
    return code == 200, rid


def setup_richmenu(token, site, image=None):
    """Create the DeepDistrict menu, upload its picture, make it the default for everyone. Earlier menus that
    DeepDistrict made are removed (menus made by hand in LINE OA Manager are left alone). Returns steps."""
    steps = []
    if not _https(site):
        return [{"step": "site", "ok": False, "info": "needs the https web address (Settings → Website address)"}]
    data = image
    if data is None:
        try:
            with open(RICH_IMG, "rb") as f:
                data = f.read()
        except OSError:
            return [{"step": "image", "ok": False, "info": "menu picture missing"}]
    kind = image_size(data)
    if not kind or (kind[1], kind[2]) != (RICH_W, RICH_H) or len(data) > 1024 * 1024:
        return [{"step": "image", "ok": False, "info": f"picture must be PNG or JPEG, {RICH_W}×{RICH_H} px, up to 1 MB"}]
    code, lst = line_call(token, "GET", "/v2/bot/richmenu/list")
    # r77.005: the English twin is remade too (new buttons / picture); English users are given it again by the caller
    old = [m["richMenuId"] for m in (lst.get("richmenus") or []) if m.get("name") in (RICH_NAME, RICH_NAME_EN)] if code == 200 else []
    code, d = line_call(token, "POST", "/v2/bot/richmenu", richmenu_def(site))
    rid = d.get("richMenuId")
    steps.append({"step": "create", "ok": code == 200 and bool(rid), "info": "" if rid else line_err(code, d)})
    if not rid:
        return steps
    req = urllib.request.Request(LINE_DATA_API + "/v2/bot/richmenu/" + rid + "/content", data=data, method="POST",
                                 headers={"Authorization": "Bearer " + token, "Content-Type": kind[0]})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            ok, info = r.status == 200, ""
    except urllib.error.HTTPError as e:
        ok, info = False, f"LINE {e.code}"
    except (urllib.error.URLError, OSError) as e:
        ok, info = False, str(e)[:120]
    steps.append({"step": "picture", "ok": ok, "info": info})
    if not ok:
        line_call(token, "DELETE", "/v2/bot/richmenu/" + rid)
        return steps
    code, d = line_call(token, "POST", "/v2/bot/user/all/richmenu/" + rid)
    steps.append({"step": "default", "ok": code == 200, "info": "" if code == 200 else line_err(code, d)})
    if code == 200:
        for o in old:
            line_call(token, "DELETE", "/v2/bot/richmenu/" + o)
    return steps


# ---------------------------------------------------------------- menus for a festival or a special occasion
# A second menu, made in the back office with its own picture: a headline band at the top (taps open the promotion
# link, or the website) above the same six buttons. It goes to everyone (it becomes the default for a while) or to
# chosen people only (linked to them; everyone else keeps the normal menu). "Back to the normal menu" undoes it.
SEASON_NAME = "DeepDistrict season"
SEASON_TOP = 330                     # height of the headline band in the 2500 x 1686 picture


# button layouts of a special menu: cells as fractions of the area under the headline (x, y, w, h); the back office
# draws the picture with the same table (admin/js/lineseason.js LAYOUTS)
SEASON_LAYOUTS = {
    "g6": [(0, 0, 1 / 3, .5), (1 / 3, 0, 1 / 3, .5), (2 / 3, 0, 1 / 3, .5), (0, .5, 1 / 3, .5), (1 / 3, .5, 1 / 3, .5), (2 / 3, .5, 1 / 3, .5)],
    "w1g3": [(0, 0, 1, .5), (0, .5, 1 / 3, .5), (1 / 3, .5, 1 / 3, .5), (2 / 3, .5, 1 / 3, .5)],
    "w2g3": [(0, 0, .5, .5), (.5, 0, .5, .5), (0, .5, 1 / 3, .5), (1 / 3, .5, 1 / 3, .5), (2 / 3, .5, 1 / 3, .5)],
    "g4": [(0, 0, .5, .5), (.5, 0, .5, .5), (0, .5, .5, .5), (.5, .5, .5, .5)],
    "g3": [(0, 0, 1 / 3, 1), (1 / 3, 0, 1 / 3, 1), (2 / 3, 0, 1 / 3, 1)],
    "g2": [(0, 0, .5, 1), (.5, 0, .5, 1)],
}


def season_tiles(site, raw, count=6):
    """The six buttons of a festival menu chosen in the back office (e.g. recommended courses).
    Each item: {"std": 0-5} = a normal button, or {"label", "path"} = a page of our website, {"label", "url"} = an https link,
    {"label", "text"} = a message sent in the chat. Returns (actions or None, error)."""
    if raw in (None, "", []):
        return None, ""
    if not isinstance(raw, list) or len(raw) != count:
        return None, f"{count} buttons are needed"
    web, std, out = _https(site), richmenu_def(site)["areas"], []
    for t in raw:
        t = t if isinstance(t, dict) else {}
        label = _lab(t.get("label")) or "DeepDistrict"
        if isinstance(t.get("std"), int) and 0 <= t["std"] < 6:
            out.append(std[t["std"]]["action"])
        elif t.get("path"):
            path = str(t["path"]).strip()
            if not re.fullmatch(r"/[A-Za-z0-9/._~\-]*(\?[A-Za-z0-9=&._~\-]*)?(#[A-Za-z0-9._~\-]*)?", path) or len(path) > 300:
                return None, "a button has a wrong page address"
            out.append({"type": "uri", "label": label, "uri": web + path})
        elif t.get("url"):
            url = str(t["url"]).strip()
            if not re.fullmatch(r"https://[^\s\"'<>]+", url) or len(url) > 900:
                return None, "a button link must start with https://"
            out.append({"type": "uri", "label": label, "uri": url})
        elif str(t.get("text") or "").strip():
            out.append({"type": "message", "label": label, "text": str(t["text"]).strip()[:300]})
        else:
            return None, "a button has nothing to do"
    return out, ""


SEASON_TABH = 150                    # with two tabs: the tab bar under the headline band
SEASON_ALIAS = ("dd-season-a", "dd-season-b")


def season_def(site, title="", promo=None, tiles=None, tab=None, layout="g6"):
    """tab = None, or {"on": 0 | 1, "labels": [a, b]}: a tab bar under the headline switches between two menus.
    layout = a key of SEASON_LAYOUTS; tiles then has one action per cell (None = the normal six buttons)."""
    web = _https(site)
    cells = richmenu_def(site)["areas"]
    top = SEASON_TOP + (SEASON_TABH if tab else 0)
    areas = []
    url = (promo or {}).get("url") or web + "/"
    if url.startswith("/"):
        url = web + url
    head = {"type": "uri", "label": (promo or {}).get("label") or "DeepDistrict", "uri": url}
    areas.append({"bounds": {"x": 0, "y": 0, "width": RICH_W, "height": SEASON_TOP}, "action": head})
    if tab:
        for k in (0, 1):
            areas.append({"bounds": {"x": k * RICH_W // 2, "y": SEASON_TOP, "width": RICH_W // 2, "height": SEASON_TABH},
                          "action": {"type": "richmenuswitch", "label": _lab(tab["labels"][k]) or "Tab", "richMenuAliasId": SEASON_ALIAS[k], "data": "tab=" + "ab"[k]}})
    cellsx = SEASON_LAYOUTS.get(layout) or SEASON_LAYOUTS["g6"]
    ah = RICH_H - top
    for i, (fx, fy, fw, fh) in enumerate(cellsx):
        x0, x1 = round(fx * RICH_W), round((fx + fw) * RICH_W)
        y0, y1 = top + round(fy * ah), top + round((fy + fh) * ah)
        act = tiles[i] if tiles and i < len(tiles) else cells[i]["action"]
        areas.append({"bounds": {"x": x0, "y": y0, "width": x1 - x0, "height": y1 - y0}, "action": act})
    return {"size": {"width": RICH_W, "height": RICH_H}, "selected": True, "name": SEASON_NAME,
            "chatBarText": (title or "เมนูพิเศษ")[:14], "areas": areas}


def _make_menu(token, definition, data):
    """Create a menu and upload its picture. Returns (rich menu id or None, steps)."""
    steps = []
    kind = image_size(data or b"")
    if not kind or (kind[1], kind[2]) != (RICH_W, RICH_H) or len(data) > 1024 * 1024:
        return None, [{"step": "image", "ok": False, "info": f"picture must be PNG or JPEG, {RICH_W}×{RICH_H} px, up to 1 MB"}]
    code, d = line_call(token, "POST", "/v2/bot/richmenu", definition)
    rid = d.get("richMenuId")
    steps.append({"step": "create", "ok": code == 200 and bool(rid), "info": "" if rid else line_err(code, d)})
    if not rid:
        return None, steps
    req = urllib.request.Request(LINE_DATA_API + "/v2/bot/richmenu/" + rid + "/content", data=data, method="POST",
                                 headers={"Authorization": "Bearer " + token, "Content-Type": kind[0]})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            ok, info = r.status == 200, ""
    except urllib.error.HTTPError as e:
        ok, info = False, f"LINE {e.code}"
    except (urllib.error.URLError, OSError) as e:
        ok, info = False, str(e)[:120]
    steps.append({"step": "picture", "ok": ok, "info": info})
    if not ok:
        line_call(token, "DELETE", "/v2/bot/richmenu/" + rid)
        return None, steps
    return rid, steps


def _bulk(token, what, ids, rid=None):
    """Link / unlink a menu for many people, 500 at a time. Returns how many LINE accepted."""
    done = 0
    for i in range(0, len(ids), 500):
        part = ids[i:i + 500]
        body = {"userIds": part, **({"richMenuId": rid} if rid else {})}
        code, _ = line_call(token, "POST", "/v2/bot/richmenu/bulk/" + what, body)
        if code in (200, 202):
            done += len(part)
    return done


def season_end(token, season):
    """Back to the normal menu: unlink the chosen people (or put the normal menu back as the default),
    then delete DeepDistrict's festival menus (and the tab aliases). Safe to run twice."""
    season = season or {}
    for a in SEASON_ALIAS:
        line_call(token, "DELETE", "/v2/bot/richmenu/alias/" + a)
    if season.get("mode") == "some" and season.get("lineIds"):
        _bulk(token, "unlink", list(season["lineIds"]))
    code, lst = line_call(token, "GET", "/v2/bot/richmenu/list")
    menus = (lst.get("richmenus") or []) if code == 200 else []
    if season.get("mode") == "all":
        normal = [m["richMenuId"] for m in menus if m.get("name") == RICH_NAME]
        if normal:
            line_call(token, "POST", "/v2/bot/user/all/richmenu/" + normal[0])
        else:
            line_call(token, "DELETE", "/v2/bot/user/all/richmenu")
    for m in menus:
        if m.get("name") in (SEASON_NAME, SEASON_NAME_EN):
            line_call(token, "DELETE", "/v2/bot/richmenu/" + m["richMenuId"])
    return True


def season_check(token, season, people):
    """Ask LINE what is really set: the menu everyone gets, and which menu each given person gets
    (people = [(name, LINE user id)], at most 40). Read-only."""
    code, lst = line_call(token, "GET", "/v2/bot/richmenu/list")
    names = {m["richMenuId"]: m.get("name", "") for m in (lst.get("richmenus") or [])} if code == 200 else {}
    if code != 200:
        return {"ok": False, "info": line_err(code, lst)}
    code, d = line_call(token, "GET", "/v2/bot/user/all/richmenu")
    default = d.get("richMenuId") if code == 200 else None
    kind = lambda rid: "festival" if names.get(rid) == SEASON_NAME else "normal" if names.get(rid) == RICH_NAME else ("other" if rid else "none")
    out = []
    for name, uid in people[:40]:
        c, r = line_call(token, "GET", "/v2/bot/user/" + uid + "/richmenu")
        rid = r.get("richMenuId") if c == 200 else None            # 404 = no menu of their own: they see the default
        out.append({"name": name, "own": kind(rid) if rid else "", "sees": kind(rid or default)})
    return {"ok": True, "default": kind(default), "menus": [names[k] for k in names], "season": bool(season) and season.get("id") in names, "people": out}


def _alias(token, alias, rid):
    code, d = line_call(token, "POST", "/v2/bot/richmenu/alias", {"richMenuAliasId": alias, "richMenuId": rid})
    if code != 200:                                  # already there (e.g. left by an earlier run): point it at the new menu
        code, d = line_call(token, "POST", "/v2/bot/richmenu/alias/" + alias, {"richMenuId": rid})
    return {"step": "alias", "ok": code == 200, "info": "" if code == 200 else line_err(code, d)}


def season_start(token, site, data, title, promo, line_ids, old=None, tiles=None, tabs=None, layout="g6", image_en=None, bar_en=""):
    """Make the festival menu and give it to everyone (line_ids None) or to the given LINE users.
    tabs = None, or {"labels": [a, b], "image": bytes, "tiles": actions or None}: a second menu behind tab B.
    An earlier festival menu is ended first. Returns (ok, steps, rich menu id)."""
    if not _https(site):
        return False, [{"step": "site", "ok": False, "info": "needs the https web address (Settings → Website address)"}], None
    if promo and not (str(promo.get("url", "")).startswith("https://") or re.fullmatch(r"/[^\s\"'<>]*", str(promo.get("url", "")))):
        return False, [{"step": "promo", "ok": False, "info": "the promotion link must start with https://"}], None
    kind = image_size(data or b"")
    if not kind or (kind[1], kind[2]) != (RICH_W, RICH_H) or len(data) > 1024 * 1024:   # check before the old one goes
        return False, [{"step": "image", "ok": False, "info": f"picture must be PNG or JPEG, {RICH_W}×{RICH_H} px, up to 1 MB"}], None
    if tabs:
        k2 = image_size(tabs.get("image") or b"")
        if not k2 or (k2[1], k2[2]) != (RICH_W, RICH_H) or len(tabs["image"]) > 1024 * 1024:
            return False, [{"step": "image", "ok": False, "info": f"tab B picture must be PNG or JPEG, {RICH_W}×{RICH_H} px, up to 1 MB"}], None
    if old:
        season_end(token, old)
    if not tabs:
        rid, steps = _make_menu(token, season_def(site, title, promo, tiles, None, layout), data)
        if not rid:
            return False, steps, None
    else:
        rid, steps = _make_menu(token, season_def(site, title, promo, tiles, {"on": 0, "labels": tabs["labels"]}, layout), data)
        if not rid:
            return False, steps, None
        rid2, st2 = _make_menu(token, season_def(site, title, promo, tabs.get("tiles"), {"on": 1, "labels": tabs["labels"]}), tabs["image"])
        steps += [dict(x, step=x["step"] + " B") for x in st2]
        if not rid2:
            line_call(token, "DELETE", "/v2/bot/richmenu/" + rid)
            return False, steps, None
        steps += [_alias(token, SEASON_ALIAS[0], rid), _alias(token, SEASON_ALIAS[1], rid2)]
        if not all(x["ok"] for x in steps):
            for a in SEASON_ALIAS:
                line_call(token, "DELETE", "/v2/bot/richmenu/alias/" + a)
            line_call(token, "DELETE", "/v2/bot/richmenu/" + rid)
            line_call(token, "DELETE", "/v2/bot/richmenu/" + rid2)
            return False, steps, None
    if line_ids is None:
        code, d = line_call(token, "POST", "/v2/bot/user/all/richmenu/" + rid)
        steps.append({"step": "default", "ok": code == 200, "info": "" if code == 200 else line_err(code, d)})
    else:
        n = _bulk(token, "link", line_ids, rid)
        steps.append({"step": "link", "ok": n == len(line_ids) and n > 0, "info": f"{n}/{len(line_ids)}"})
    ok = all(x["ok"] for x in steps)
    if not ok:
        season_end(token, {"mode": "none"})          # removes this menu (and tab B, and the aliases)
        return ok, steps, rid, None
    rid_en = None
    if image_en and not tabs:                          # the English twin, for people who chose English (never stops the send)
        rid_en, st3 = _make_menu(token, en_menu(season_def(site, title, promo, tiles, None, layout), SEASON_NAME_EN, bar_en or "Menu"), image_en)
        steps.append({"step": "english", "ok": bool(rid_en), "info": "" if rid_en else "; ".join(x.get("info", "") for x in st3 if not x["ok"])[:120]})
    return ok, steps, rid, rid_en


def remove_richmenu(token):
    line_call(token, "DELETE", "/v2/bot/user/all/richmenu")
    code, lst = line_call(token, "GET", "/v2/bot/richmenu/list")
    for m in (lst.get("richmenus") or []) if code == 200 else []:
        if m.get("name") in (RICH_NAME, RICH_NAME_EN):
            line_call(token, "DELETE", "/v2/bot/richmenu/" + m["richMenuId"])
    return True


def _ask(text, no="ไม่ยินยอม"):
    """A reply with two one-tap answers (quick replies are free)."""
    btn = lambda label: {"type": "action", "action": {"type": "message", "label": label, "text": label}}
    return {"type": "text", "text": text[:4900], "quickReply": {"items": [btn("ยินยอม"), btn(no)]}}


def month_key():
    return datetime.now(TZ).strftime("%Y-%m")


def line_used(con):
    return _kv(con, "line_usage", {}).get(month_key(), 0)


# ---------------------------------------------------------------- pictures and PDFs for LINE
# Stored under a long random token in <data>/line_files and served at /f/<token>.<ext> without signing in (LINE's servers
# and the parent's phone must open it). Only someone given the link can open it; it stops working after FILE_DAYS.
def _sniff(b):
    if b[:3] == b"\xff\xd8\xff":
        return "image", "jpg"
    if b[:8] == b"\x89PNG\r\n\x1a\n":
        return "image", "png"
    if b[:5] == b"%PDF-":
        return "pdf", "pdf"
    return None, None


def save_file(con, name, data, preview=None, by=None):
    """Check and store one upload. Returns the file record or raises ValueError (message for staff)."""
    kind, ext = _sniff(data)
    if not kind:
        raise ValueError("only JPG, PNG pictures or PDF files")
    if (kind == "image" and len(data) > IMAGE_MAX) or (kind == "pdf" and len(data) > PDF_MAX):
        raise ValueError("file too large (pictures 5 MB, PDF 10 MB)")
    if kind == "image":
        pk = _sniff(preview or b"")[0]
        if pk != "image" or len(preview) > PREVIEW_MAX:
            preview = data if len(data) <= PREVIEW_MAX else None
        if not preview:
            raise ValueError("picture preview missing")
    name = re.sub(r"[\x00-\x1f/\\<>:\"|?*]+", " ", str(name or "file")).strip()[:80] or "file"
    token = secrets.token_urlsafe(24)
    os.makedirs(FILES_DIR, exist_ok=True)
    with open(os.path.join(FILES_DIR, f"{token}.{ext}"), "wb") as fh:
        fh.write(data)
    if kind == "image":
        with open(os.path.join(FILES_DIR, f"{token}.p.{_sniff(preview)[1]}"), "wb") as fh:
            fh.write(preview)
    now = time.time()
    con.execute("INSERT INTO line_files (token, name, kind, size, at, by, expires) VALUES (?,?,?,?,?,?,?)",
                (token, name, kind + ":" + ext, len(data), now, by, now + FILE_DAYS * 86400))
    return {"token": token, "name": name, "kind": kind, "ext": ext, "size": len(data)}


def file_list(con, tokens):
    out = []
    toks = [(x.get("token") if isinstance(x, dict) else x) for x in (tokens if isinstance(tokens, list) else [])]
    for t in list(dict.fromkeys(str(x) for x in toks if x))[:4]:
        r = con.execute("SELECT * FROM line_files WHERE token=? AND expires > ?", (t, time.time())).fetchone()
        if r:
            kind, ext = r["kind"].split(":")
            out.append({"token": t, "name": r["name"], "kind": kind, "ext": ext})
    return out


def file_url(site, f, preview=False):
    return f"{public_site()}/f/{f['token']}{'.p' if preview else ''}.{f['ext']}"


def file_path(con, name):
    """The stored file for /f/<name>, or None (unknown, expired or a bad name)."""
    m = re.fullmatch(r"([A-Za-z0-9_-]{32})(\.p)?\.(jpg|png|pdf)", name or "")
    if not m:
        return None
    r = con.execute("SELECT kind, expires FROM line_files WHERE token=?", (m.group(1),)).fetchone()
    if not r or r["expires"] < time.time() or r["kind"].split(":")[1] != m.group(3):
        return None
    p = os.path.join(FILES_DIR, name if not m.group(2) else f"{m.group(1)}.p.{m.group(3)}")
    if m.group(2) and not os.path.exists(p):
        p = os.path.join(FILES_DIR, f"{m.group(1)}.{m.group(3)}")
    return p if os.path.exists(p) else None


def prune_files(con):
    """Remove files whose link has expired (the file only; the message text stays)."""
    for r in con.execute("SELECT token, kind FROM line_files WHERE expires < ?", (time.time(),)).fetchall():
        ext = r["kind"].split(":")[1]
        for fn in (f"{r['token']}.{ext}", f"{r['token']}.p.{ext}"):
            try:
                os.remove(os.path.join(FILES_DIR, fn))
            except OSError:
                pass
        con.execute("DELETE FROM line_files WHERE token=?", (r["token"],))


def _line_messages(text, files, site):
    """A push: the text (without the links of pictures shown below it) + up to 4 pictures. PDFs stay as links."""
    imgs = [f for f in files if f["kind"] == "image" and site.startswith("https://")][:4]
    for f in imgs:
        text = "\n".join(x for x in text.split("\n") if file_url(site, f) not in x)
    msgs = [{"type": "text", "text": text[:4900]}]
    msgs += [{"type": "image", "originalContentUrl": file_url(site, f), "previewImageUrl": file_url(site, f, True)} for f in imgs]
    return msgs


# ---------------------------------------------------------------- creating notifications
def queue(con, uid, event, th, en, key=None, smtp_ready=False, files=None):
    """Store one notification for a person and decide which channels will carry it.
    files: tokens of pictures / PDFs (save_file) — LINE shows pictures in the chat; everyone also gets the private links."""
    user = _rec(con, "users", uid)
    if not user or user.get("active") is False:
        return
    st, pr = settings(con), prefs(con, uid)
    if not st["events"].get(event, True):
        return
    key = key and f"{key}@{uid}"                     # one per event *and* person (student and parent both get it)
    if key and con.execute("SELECT 1 FROM notifications WHERE key=?", (key,)).fetchone():
        return
    wants = pr["events"].get(event, True)
    email = "queued" if wants and pr["channels"]["email"] and user.get("email") and smtp_ready else "off"
    line = "queued" if wants and pr["channels"]["line"] and line_ok(con, uid) and line_config(con).get("token") else "off"
    if event in HOLD and user.get("role") in ("student", "parent"):   # r77.014: payment / renewal news waits for an admin to check it
        email, line = "held:" + email, "held:" + line
    fl = file_list(con, files)
    if fl:
        site = public_site(_kv(con, "siteUrl", ""))
        th = th + "\n" + "\n".join(f"📎 {f['name']}: {file_url(site, f)}" for f in fl)
        en = en + "\n" + "\n".join(f"📎 {f['name']}: {file_url(site, f)}" for f in fl)
    nid = "n" + secrets.token_hex(8)
    con.execute("INSERT INTO notifications (id, key, at, user_id, event, text_th, text_en, email, line) VALUES (?,?,?,?,?,?,?,?,?)",
                (nid, key, datetime.now(timezone.utc).isoformat(timespec="seconds"), uid, event, th, en, email, line))
    for f in fl:
        con.execute("INSERT INTO notif_files (nid, token) VALUES (?,?)", (nid, f["token"]))
    return nid


def _learners(con, enr):
    stu = _rec(con, "users", enr.get("studentId")) or {}
    return [x for x in (stu.get("id"), stu.get("guardianId")) if x]


def _name(con, uid):
    u = _rec(con, "users", uid) or {}
    return u.get("nick") or u.get("name") or ""


def _when(s):
    try:
        d = date.fromisoformat(s["date"])
        th_days = ["จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์", "อาทิตย์"]
        th_m = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."]
        end = _end(s)
        return (f"{th_days[d.weekday()]} {d.day} {th_m[d.month - 1]} {s.get('start', '')}–{end}",
                f"{d.strftime('%a %d %b')} {s.get('start', '')}–{end}")
    except (KeyError, ValueError):
        return (s.get("date", ""), s.get("date", ""))


def _end(s):
    h, m = (int(x) for x in (s.get("start") or "0:0").split(":"))
    t = h * 60 + m + round(float(s.get("hours") or 0) * 60)
    return f"{t // 60 % 24:02d}:{t % 60:02d}"


def _hours(x):
    x = round(float(x or 0), 2)
    return str(int(x)) if x == int(x) else str(x)


def stats(con, enr):
    org = _kv(con, "org", {})
    used = planned = 0.0
    for s in _col(con, "sessions"):
        if s.get("enrolmentId") != enr["id"]:
            continue
        if s.get("status") == "done" or (s.get("status") == "noshow" and org.get("noShowCounts", True)):
            used += float(s.get("hours") or 0)
        elif s.get("status") == "scheduled":
            planned += float(s.get("hours") or 0)
    total = float(enr.get("hours") or 0)
    return {"total": total, "used": used, "remaining": max(0.0, total - used), "planned": planned}


def on_changes(con, changes, smtp_ready):
    """changes: list of (collection, old, new) saved in one sync."""
    decided_enrs = {n.get("enrolmentId") for c, o, n in changes if c == "requests" and o and n and o.get("status") != n.get("status")}
    org = _kv(con, "org", {})
    q = lambda uid, ev, th, en, key=None: queue(con, uid, ev, th, en, key, smtp_ready)
    for col, old, new in changes:
        if new is None:
            continue
        if col == "enrolments" and not old:
            sess = sorted((s for s in _col(con, "sessions") if s.get("enrolmentId") == new["id"] and s.get("status") == "scheduled"), key=lambda s: s["date"] + s.get("start", ""))
            first = _when(sess[0]) if sess else ("–", "–")
            for uid in _learners(con, new):
                q(uid, "enrolment", f"ลงทะเบียนเรียน {new.get('courseCode')} เรียบร้อยแล้ว ทั้งหมด {_hours(new.get('hours'))} ชม. คาบแรก {first[0]} ดูตารางเรียนได้ในระบบ DeepDistrict",
                  f"Enrolled in {new.get('courseCode')}: {_hours(new.get('hours'))} h. First lesson {first[1]}. See the schedule in DeepDistrict.", "enr:" + new["id"])
        elif col == "payments" and not old:
            enr = _rec(con, "enrolments", new.get("enrolmentId")) or {}
            amt = f"{float(new.get('amount') or 0):,.2f}"
            for uid in _learners(con, enr):
                q(uid, "receipt", f"ได้รับชำระเงิน {amt} บาท ({enr.get('courseCode', '')}) ใบเสร็จเลขที่ {new.get('ref', '')} ขอบคุณค่ะ",
                  f"Payment received: {amt} THB ({enr.get('courseCode', '')}), receipt {new.get('ref', '')}. Thank you.", "pay:" + new["id"])
        elif col == "requests" and not old:
            enr = _rec(con, "enrolments", new.get("enrolmentId")) or {}
            kind = {"reschedule": ("ขอย้ายคาบ", "move a lesson"), "cancel": ("ขอยกเลิกคาบ", "cancel a lesson"), "pause": ("ขอหยุดเรียน", "time off")}.get(new.get("type"), ("คำขอ", "request"))
            who = _name(con, enr.get("studentId"))
            approvers = [u["id"] for u in _col(con, "users") if u.get("role") == "admin" and u.get("active", True)]
            if org.get("teachersApprove") and enr.get("teacherId"):
                approvers.append(enr["teacherId"])
            for uid in set(approvers):
                q(uid, "request_new", f"คำขอใหม่: {kind[0]} — {who} ({enr.get('courseCode', '')}) {new.get('note') or ''}".strip(),
                  f"New request: {kind[1]} — {who} ({enr.get('courseCode', '')}) {new.get('note') or ''}".strip(), "req:" + new["id"])
        elif col == "requests" and old and old.get("status") == "pending" and new.get("status") in ("approved", "declined"):
            enr = _rec(con, "enrolments", new.get("enrolmentId")) or {}
            ok = new.get("status") == "approved"
            res = new.get("resultText") or new.get("reply") or ""
            for uid in set(_learners(con, enr) + [new.get("createdBy")]):
                if uid:
                    q(uid, "request_decided", ("✅ คำขอได้รับการอนุมัติ" if ok else "คำขอไม่ได้รับการอนุมัติ") + f" ({enr.get('courseCode', '')}) {res}".rstrip(),
                      ("✅ Request approved" if ok else "Request declined") + f" ({enr.get('courseCode', '')}) {res}".rstrip(), f"dec:{new['id']}:{new['status']}")
        elif col == "sessions" and old:
            enr = _rec(con, "enrolments", new.get("enrolmentId")) or {}
            if old.get("status") == "scheduled" and new.get("status") in ("rescheduled", "cancelled") and new.get("enrolmentId") not in decided_enrs:
                if new.get("status") == "rescheduled":
                    to = _rec(con, "sessions", new.get("movedTo")) or {}
                    a, b = _when(old), _when(to) if to else ("–", "–")
                    th, en = f"เลื่อนคาบ {enr.get('courseCode', '')}: {a[0]} → {b[0]}", f"Lesson moved ({enr.get('courseCode', '')}): {a[1]} → {b[1]}"
                else:
                    a = _when(old)
                    th, en = f"ยกเลิกคาบ {enr.get('courseCode', '')} {a[0]} {new.get('reason') or ''}".rstrip(), f"Lesson cancelled ({enr.get('courseCode', '')}) {a[1]} {new.get('reason') or ''}".rstrip()
                for uid in _learners(con, enr):
                    q(uid, "lesson_changed", th, en, f"chg:{new['id']}:{new['status']}")
            summarised = summary_wanted(con, old, new)
            if summarised:
                plan_summary(con, new["id"])
            if old.get("status") != "done" and new.get("status") == "done":
                st = stats(con, enr)
                topic = "" if new.get("topic") == AUTO_TOPIC else (new.get("topic") or "")
                for uid in ([] if summarised or new.get("loggedAt") else _learners(con, enr)):
                    q(uid, "lesson_done", f"เรียนแล้ว {enr.get('courseCode', '')} {_when(new)[0]}" + (f": {topic}" if topic else "") + f" — คงเหลือ {_hours(st['remaining'])} จาก {_hours(st['total'])} ชม.",
                      f"Lesson done ({enr.get('courseCode', '')}) {_when(new)[1]}" + (f": {topic}" if topic else "") + f" — {_hours(st['remaining'])} of {_hours(st['total'])} h left.", f"done:{new['id']}")
                if 0 < st["remaining"] <= float(org.get("lowHours", 2)):
                    for uid in _learners(con, enr) + [u["id"] for u in _col(con, "users") if u.get("role") == "admin"]:
                        q(uid, "low_hours", f"⏳ {_name(con, enr.get('studentId'))} ({enr.get('courseCode', '')}) เหลือ {_hours(st['remaining'])} ชม.",
                          f"⏳ {_name(con, enr.get('studentId'))} ({enr.get('courseCode', '')}) has {_hours(st['remaining'])} h left.", f"low:{enr['id']}")


# ---------------------------------------------------------------- lesson summaries
def summary_wanted(con, old, new):
    """A teacher saved the lesson log (new or changed) for a lesson that took place."""
    sm = settings(con)["summary"]
    if not sm.get("on") or not new.get("loggedAt") or new.get("loggedAt") == (old or {}).get("loggedAt"):
        return False
    return new.get("status") == "done" or (new.get("status") == "noshow" and sm.get("noshow", True))


def plan_summary(con, sid, now=None):
    """Wait `delayMin` minutes; an edit inside the wait restarts it. Once sent, it is not sent again by itself."""
    delay = summary_wait(settings(con)["summary"])
    s = _rec(con, "sessions", sid) or {}
    due = max(now or time.time(), lesson_end(s) if s.get("status") == "done" else 0) + delay
    row = con.execute("SELECT state FROM lesson_summaries WHERE session_id=?", (sid,)).fetchone()
    if not row:
        con.execute("INSERT INTO lesson_summaries (session_id, due) VALUES (?,?)", (sid, due))
    elif row["state"] == "waiting":
        con.execute("UPDATE lesson_summaries SET due=? WHERE session_id=?", (due, sid))


def resend_summary(con, sid):
    con.execute("INSERT INTO lesson_summaries (session_id, due) VALUES (?,?) ON CONFLICT(session_id) DO UPDATE SET due=excluded.due, state='waiting'",
                (sid, time.time()))


def summary_to(con, enr):
    stu = _rec(con, "users", enr.get("studentId")) or {}
    to = settings(con)["summary"].get("to", "parent")
    par = stu.get("guardianId") if _rec(con, "users", stu.get("guardianId")) else None
    ids = {"student": [stu.get("id")], "both": [stu.get("id"), par]}.get(to, [par or stu.get("id")])
    ids = [x for x in dict.fromkeys(ids) if x]
    # r77.013: the family's LINE may be connected to the learner's record rather than the parent's (or the other way):
    # when nobody chosen has LINE, the one of the two who has LINE gets it as well, so the summary still reaches LINE
    if not any(line_ok(con, x) for x in ids):
        ids += [x for x in (stu.get("id"), par) if x and x not in ids and line_ok(con, x)]
    return ids


def _act(x, lang):
    a = ACTIVITIES.get(x[2:]) if str(x).startswith("a:") else None
    return (a[0] if lang == "th" else a[1]) if a else str(x)


def summary_text(con, s, site=""):
    """(th, en) text of one lesson's summary, from the lesson as it is now."""
    enr = _rec(con, "enrolments", s.get("enrolmentId")) or {}
    st = stats(con, enr)
    who, code = _name(con, enr.get("studentId")), enr.get("courseCode", "")
    w = _when(s)
    acts = [a for a in (s.get("activities") or []) if isinstance(a, str)]
    note = "" if s.get("topic") == AUTO_TOPIC else (s.get("topic") or "").strip()
    teacher = _name(con, enr.get("teacherId")) or _name(con, s.get("loggedBy"))
    today = datetime.now(TZ).date().isoformat()
    nxt = sorted((x for x in _col(con, "sessions") if x.get("enrolmentId") == enr.get("id") and x.get("status") == "scheduled" and x.get("date", "") >= today
                  and x.get("id") != s.get("id")), key=lambda x: x["date"] + x.get("start", ""))
    came = s.get("status") == "done"
    out = []
    for lang in ("th", "en"):
        T = lambda th, en: th if lang == "th" else en
        lines = [T("📘 สรุปการเรียน", "📘 Lesson summary") + f" — {who} · {code}",
                 (w[0] if lang == "th" else w[1]) + " · " + (T("✓ มาเรียน", "✓ Attended") if came else T("🚫 ไม่มาเรียน", "🚫 Did not come"))]
        if acts:
            lines.append(T("ทำ: ", "Did: ") + " · ".join(_act(a, lang) for a in acts))
        if note:
            lines.append(T("บันทึก / การบ้าน: ", "Note / homework: ") + note)
        if teacher:
            lines.append(T("ครู: ", "Teacher: ") + teacher)
        lines.append(T(f"ชั่วโมง: เรียนแล้ว {_hours(st['used'])} จาก {_hours(st['total'])} · คงเหลือ {_hours(st['remaining'])} ชม.",
                       f"Hours: {_hours(st['used'])} of {_hours(st['total'])} used · {_hours(st['remaining'])} h left"))
        if nxt:
            lines.append(T("คาบถัดไป: ", "Next lesson: ") + (_when(nxt[0])[0] if lang == "th" else _when(nxt[0])[1]))
        if site:
            lines.append(T("ดูรายละเอียด: ", "Details: ") + public_site() + "/admin/")
        lines.append(T(*BETA_NOTE))
        out.append("\n".join(lines)[:1900])
    return out[0], out[1]


def summary_card(con, s, site="", lang="th"):
    """One lesson's summary as a LINE card (the same facts as summary_text, laid out as a picture-like card)."""
    T = lambda t, **k: {"type": "text", "text": str(t), "wrap": True, **k}
    th = lang != "en"
    L = lambda a, b: a if th else b
    enr = _rec(con, "enrolments", s.get("enrolmentId")) or {}
    st = stats(con, enr)
    who, code = _name(con, enr.get("studentId")) or "–", enr.get("courseCode", "")
    w = _when(s)
    acts = [a for a in (s.get("activities") or []) if isinstance(a, str)]
    note = "" if s.get("topic") == AUTO_TOPIC else (s.get("topic") or "").strip()
    teacher = _name(con, enr.get("teacherId")) or _name(con, s.get("loggedBy"))
    today = datetime.now(TZ).date().isoformat()
    nxt = sorted((x for x in _col(con, "sessions") if x.get("enrolmentId") == enr.get("id") and x.get("status") == "scheduled" and x.get("date", "") >= today
                  and x.get("id") != s.get("id")), key=lambda x: x["date"] + x.get("start", ""))
    came = s.get("status") == "done"
    tot, used, left = float(st["total"] or 0), float(st["used"] or 0), float(st["remaining"] or 0)
    pct = max(2, min(100, round(used * 100 / tot))) if tot > 0 else 2

    def section(icon, title, body, bg):
        return {"type": "box", "layout": "vertical", "spacing": "xs", "paddingAll": "12px", "cornerRadius": "12px", "backgroundColor": bg,
                "contents": [T(icon + " " + title, size="xs", weight="bold", color="#475569"), body if isinstance(body, dict) else T(body, size="sm", color="#0F172A")]}
    parts = []
    if acts:
        chips = [{"type": "box", "layout": "vertical", "paddingStart": "10px", "paddingEnd": "10px", "paddingTop": "4px", "paddingBottom": "4px",
                  "cornerRadius": "999px", "backgroundColor": "#FFFFFF", "contents": [T(_act(a, lang), size="xs", color="#1D4ED8")]} for a in acts[:8]]
        rows = [chips[i:i + 2] for i in range(0, len(chips), 2)]
        parts.append(section("✏️", L("เรียนอะไรวันนี้", "What we did"),
                             {"type": "box", "layout": "vertical", "spacing": "xs", "contents": [{"type": "box", "layout": "horizontal", "spacing": "xs", "contents": r + ([{"type": "box", "layout": "vertical", "contents": []}] if len(r) == 1 else [])} for r in rows]},
                             "#EFF6FF"))
    if note:
        parts.append(section("📌", L("บันทึก / การบ้าน", "Note / homework"), note[:900], "#FEF9C3"))
    parts.append(section("⏳", L("ชั่วโมงเรียน", "Hours"), {"type": "box", "layout": "vertical", "spacing": "sm", "contents": [
        {"type": "box", "layout": "horizontal", "contents": [
            {"type": "box", "layout": "vertical", "flex": 1, "contents": [T(_hours(left), size="xxl", weight="bold", color="#D97706"), T(L("ชม. คงเหลือ", "h left"), size="xxs", color="#64748B")]},
            {"type": "box", "layout": "vertical", "flex": 1, "contents": [T(_hours(used), size="lg", weight="bold", color="#334155"), T(L("เรียนแล้ว", "used"), size="xxs", color="#64748B")]},
            {"type": "box", "layout": "vertical", "flex": 1, "contents": [T(_hours(tot), size="lg", weight="bold", color="#334155"), T(L("ทั้งหมด", "total"), size="xxs", color="#64748B")]}]},
        {"type": "box", "layout": "vertical", "height": "8px", "cornerRadius": "4px", "backgroundColor": "#E2E8F0",
         "contents": [{"type": "box", "layout": "vertical", "height": "8px", "cornerRadius": "4px", "backgroundColor": "#D97706", "width": f"{pct}%", "contents": []}]}]},
        "#FFF7ED"))
    if nxt:
        parts.append(section("📅", L("คาบถัดไป", "Next lesson"), (_when(nxt[0])[0] if th else _when(nxt[0])[1]) or "–", "#ECFDF5"))
    head_col = ("#059669", "#0EA5E9") if came else ("#DC2626", "#F59E0B")
    header = [T("DeepDistrict · " + L("สรุปการเรียน", "Lesson summary"), size="xs", weight="bold", color="#FFFFFFCC"),
              T(who, size="xl", weight="bold", color="#FFFFFF")]
    if code:
        header.append(T(code, size="xs", color="#FFFFFFCC"))
    header.append({"type": "box", "layout": "horizontal", "spacing": "sm", "margin": "md", "contents": [
        {"type": "box", "layout": "vertical", "flex": 0, "paddingStart": "10px", "paddingEnd": "10px", "paddingTop": "3px", "paddingBottom": "3px", "cornerRadius": "999px",
         "backgroundColor": "#FFFFFF33", "contents": [T(L("✓ มาเรียน", "✓ Attended") if came else L("🚫 ไม่มาเรียน", "🚫 Did not come"), size="xs", weight="bold", color="#FFFFFF")]},
        T((w[0] if th else w[1]) or "–", size="xs", color="#FFFFFF", gravity="center")]})
    bub = {"type": "bubble", "size": "mega",
           "header": {"type": "box", "layout": "vertical", "paddingAll": "18px", "spacing": "xs",
                      "background": {"type": "linearGradient", "angle": "135deg", "startColor": head_col[0], "endColor": head_col[1]}, "contents": header},
           "body": {"type": "box", "layout": "vertical", "spacing": "sm", "paddingAll": "12px", "contents": parts}}
    foot = []
    if teacher:
        foot.append(T(L("ครู ", "Teacher ") + teacher, size="xxs", color="#94A3B8", align="center"))
    foot.append({"type": "box", "layout": "horizontal", "spacing": "sm", "contents": [
        {"type": "button", "style": "secondary", "height": "sm", "action": {"type": "message", "label": L("📅 ตารางเรียน", "📅 Schedule"), "text": "ตาราง"}},
        {"type": "button", "style": "secondary", "height": "sm", "action": {"type": "message", "label": L("⏳ ชั่วโมง", "⏳ Hours"), "text": "ชั่วโมง"}}]})
    if site.startswith("https://"):
        foot.append({"type": "button", "style": "link", "height": "sm", "action": {"type": "uri", "label": L("ดูรายละเอียดในระบบ", "Open DeepDistrict"), "uri": public_site() + "/admin/"}})
    foot.append(T(L(*BETA_NOTE), size="xxs", color="#94A3B8", align="center"))
    bub["footer"] = {"type": "box", "layout": "vertical", "spacing": "sm", "paddingAll": "10px", "contents": foot}
    alt = (L("📘 สรุปการเรียน ", "📘 Lesson summary ") + who + " · " + (w[0] if th else w[1]))[:390]
    return {"type": "flex", "altText": alt, "contents": bub}


def reminder_card(con, s, site="", lang="th"):
    """Tomorrow's lesson as a LINE card: who, which course, a big date and time, where, the teacher, and tap-buttons."""
    T = lambda t, **k: {"type": "text", "text": str(t), "wrap": True, **k}
    th = lang != "en"
    L = lambda a, b: a if th else b
    enr = _rec(con, "enrolments", s.get("enrolmentId")) or {}
    who, code = _name(con, enr.get("studentId")) or "–", str(enr.get("courseCode") or "")
    teacher = _name(con, s.get("teacherId")) or _name(con, enr.get("teacherId"))
    online = s.get("mode") == "online"
    place = str(s.get("location") or ("Zoom" if online else "")).strip()
    try:
        d = date.fromisoformat(s["date"])
    except (KeyError, ValueError):
        d = None
    th_days = ["วันจันทร์", "วันอังคาร", "วันพุธ", "วันพฤหัสบดี", "วันศุกร์", "วันเสาร์", "วันอาทิตย์"]
    th_m = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."]
    start = str(s.get("start") or "")
    try:
        span = f"{start}–{_end(s)}" if start else ""
    except (ValueError, TypeError):
        span = start
    hrs = float(s.get("hours") or 0)
    st = stats(con, enr) if enr else {"remaining": 0, "total": 0}
    mine = sorted((x for x in _col(con, "sessions") if x.get("enrolmentId") == enr.get("id") and x.get("status") in ("scheduled", "done", "noshow")),
                  key=lambda x: x.get("date", "") + x.get("start", "")) if enr.get("id") else []
    nth = next((i + 1 for i, x in enumerate(mine) if x.get("id") == s.get("id")), 0)
    # the date tile and the time
    tile = {"type": "box", "layout": "vertical", "flex": 0, "width": "78px", "cornerRadius": "14px", "backgroundColor": "#FFFFFF",
            "borderWidth": "1px", "borderColor": "#E0E7FF", "contents": [
                {"type": "box", "layout": "vertical", "paddingAll": "4px", "backgroundColor": "#4F46E5",
                 "contents": [T((th_m[d.month - 1] if th else d.strftime("%b").upper()) if d else "–", size="xs", weight="bold", color="#FFFFFF", align="center")]},
                {"type": "box", "layout": "vertical", "paddingTop": "2px", "paddingBottom": "6px",
                 "contents": [T(str(d.day) if d else "–", size="3xl", weight="bold", color="#1E1B4B", align="center")]}]}
    right = [T((th_days[d.weekday()] if th else d.strftime("%A")) if d else L("พรุ่งนี้", "Tomorrow"), size="sm", weight="bold", color="#4338CA")]
    if span:
        right.append(T(span, size="xxl", weight="bold", color="#0F172A"))
    if hrs > 0:
        right.append(T(L(f"เรียน {_hours(hrs)} ชั่วโมง", f"{_hours(hrs)} h lesson") + (L(f" · คาบที่ {nth}", f" · lesson {nth}") if nth else ""), size="xs", color="#64748B"))
    when = {"type": "box", "layout": "horizontal", "spacing": "lg", "paddingAll": "14px", "cornerRadius": "16px", "backgroundColor": "#EEF2FF",
            "contents": [tile, {"type": "box", "layout": "vertical", "justifyContent": "center", "spacing": "xs", "contents": right}]}

    def row(icon, label, value, bg, fg):
        return {"type": "box", "layout": "horizontal", "spacing": "md", "paddingAll": "10px", "cornerRadius": "12px", "backgroundColor": bg, "contents": [
            {"type": "box", "layout": "vertical", "flex": 0, "width": "34px", "height": "34px", "cornerRadius": "10px", "backgroundColor": "#FFFFFF",
             "justifyContent": "center", "contents": [T(icon, size="md", align="center")]},
            {"type": "box", "layout": "vertical", "justifyContent": "center", "contents": [T(label, size="xxs", color="#64748B"), T(value, size="sm", weight="bold", color=fg)]}]}
    parts = [when]
    if place:
        parts.append(row("💻" if online else "📍", L("เรียนออนไลน์" if online else "สถานที่", "Online" if online else "Place"), place[:120], "#ECFEFF", "#0E7490"))
    if teacher:
        parts.append(row("👩‍🏫", L("ครูผู้สอน", "Teacher"), teacher, "#F5F3FF", "#6D28D9"))
    left = float(st.get("remaining") or 0)
    if float(st.get("total") or 0) > 0:
        parts.append(row("⏳", L("ชั่วโมงคงเหลือ (ก่อนคาบนี้)", "Hours left (before this lesson)"), L(f"{_hours(left)} ชม.", f"{_hours(left)} h"), "#FFF7ED", "#C2410C"))
    parts.append(T(L("เตรียมตัวให้พร้อม แล้วเจอกันพรุ่งนี้นะคะ 😊", "Get ready — see you tomorrow! 😊"), size="xs", color="#64748B", align="center", margin="md"))
    header = [T("DeepDistrict · " + L("แจ้งเตือนคาบเรียน", "Lesson reminder"), size="xs", weight="bold", color="#FFFFFFCC"),
              T(L("⏰ พรุ่งนี้มีเรียน", "⏰ Lesson tomorrow"), size="xl", weight="bold", color="#FFFFFF"),
              {"type": "box", "layout": "horizontal", "spacing": "sm", "margin": "sm", "contents": [
                  {"type": "box", "layout": "vertical", "flex": 0, "paddingStart": "10px", "paddingEnd": "10px", "paddingTop": "3px", "paddingBottom": "3px",
                   "cornerRadius": "999px", "backgroundColor": "#FFFFFF33", "contents": [T("👤 " + who, size="xs", weight="bold", color="#FFFFFF")]}] +
                  ([{"type": "box", "layout": "vertical", "flex": 0, "paddingStart": "10px", "paddingEnd": "10px", "paddingTop": "3px", "paddingBottom": "3px",
                     "cornerRadius": "999px", "backgroundColor": "#FFFFFF33", "contents": [T("📘 " + code, size="xs", weight="bold", color="#FFFFFF")]}] if code else [])}]
    foot = [{"type": "box", "layout": "horizontal", "spacing": "sm", "contents": [
        {"type": "button", "style": "primary", "color": "#4F46E5", "height": "sm", "action": {"type": "message", "label": L("📅 ตารางเรียน", "📅 Schedule"), "text": "ตาราง"}},
        {"type": "button", "style": "secondary", "height": "sm", "action": {"type": "message", "label": L("⏳ ชั่วโมง", "⏳ Hours"), "text": "ชั่วโมง"}}]},
        {"type": "button", "style": "link", "height": "sm", "action": {"type": "message", "label": L("💬 แจ้งลา / ติดต่อเจ้าหน้าที่", "💬 Can't come? Contact us"), "text": "ติดต่อเจ้าหน้าที่"}}]
    bub = {"type": "bubble", "size": "mega",
           "header": {"type": "box", "layout": "vertical", "paddingAll": "18px", "spacing": "xs",
                      "background": {"type": "linearGradient", "angle": "135deg", "startColor": "#7C3AED", "endColor": "#2563EB"}, "contents": header},
           "body": {"type": "box", "layout": "vertical", "spacing": "sm", "paddingAll": "12px", "contents": parts},
           "footer": {"type": "box", "layout": "vertical", "spacing": "xs", "paddingAll": "10px", "contents": foot}}
    w = _when(s)
    alt = (L("⏰ พรุ่งนี้มีเรียน ", "⏰ Tomorrow: ") + who + " · " + code + " " + (w[0] if th else w[1]))[:390]
    return {"type": "flex", "altText": alt, "contents": bub}


def _summary_session(key):
    """The lesson a queued lesson-summary notification is about (its key is sum:<session>:<n>@<person>)."""
    m = re.match(r"sum:([^:@]+):", key or "")
    return m.group(1) if m else None


def _card_session(x):
    """(card maker, session id) for a queued LINE row that goes out as a card: summaries (sum:<session>:…) and reminders (rem:<session>:…)."""
    m = re.match(r"(sum|rem):([^:@]+):", x.get("key") or "")
    if not m or (m.group(1), x.get("event")) not in (("sum", "lesson_summary"), ("rem", "reminder")):
        return None, None
    return (summary_card if m.group(1) == "sum" else reminder_card), m.group(2)


def summary_info(con, s, lang="th"):
    """Plain facts for lesson_image.render (the picture of the whole course timeline)."""
    enr = _rec(con, "enrolments", s.get("enrolmentId")) or {}
    st = stats(con, enr) if enr.get("id") else {"total": 0, "used": 0, "remaining": 0, "planned": 0}
    today = datetime.now(TZ).date().isoformat()
    mine = sorted((x for x in _col(con, "sessions") if x.get("enrolmentId") == enr.get("id") and x.get("status") != "rescheduled"),
                  key=lambda x: str(x.get("date", "")) + str(x.get("start", "")))
    pts, n, here_n = [], 0, 0
    for x in mine:
        stt = x.get("status")
        if stt != "cancelled":
            n += 1
        if stt == "scheduled" and str(x.get("date", "")) < today:
            stt = "overdue"
        if x.get("id") == s.get("id"):
            here_n = n
        pts.append({"date": x.get("date"), "status": stt, "n": n if x.get("status") != "cancelled" else "×",
                    "moved": bool(x.get("movedFrom") or x.get("makeUpFor") or x.get("changedFrom")), "here": x.get("id") == s.get("id")})
    nxt = next((x for x in mine if x.get("status") == "scheduled" and str(x.get("date", "")) >= today and x.get("id") != s.get("id")), None)
    course = next((c.get("titleTh" if lang == "th" else "title") or c.get("title") or "" for c in (_kv(con, "customCourses", []) or [])
                   if isinstance(c, dict) and c.get("code") == enr.get("courseCode")), "")
    acts = [_act(a, lang) for a in (s.get("activities") or []) if isinstance(a, str)]
    note = "" if s.get("topic") == AUTO_TOPIC else (s.get("topic") or "").strip()
    span = lambda x: {"date": x.get("date"), "start": x.get("start") or "", "end": _end(x) if x.get("start") else ""}
    return {"name": _name(con, enr.get("studentId")) or "–", "code": enr.get("courseCode", ""), "title": enr.get("courseTitle") or course or "",
            "teacher": _name(con, enr.get("teacherId")) or _name(con, s.get("loggedBy")),
            "lesson": dict(span(s), status=s.get("status"), n=here_n),
            "points": pts, "used": st["used"], "planned": st.get("planned", 0), "total": st["total"], "left": st["remaining"],
            "done_n": sum(1 for x in mine if x.get("status") == "done"), "plan_n": sum(1 for x in mine if x.get("status") == "scheduled" and str(x.get("date", "")) >= today),
            "activities": acts, "note": note, "next": span(nxt) if nxt else None,
            "sent_at": datetime.now(TZ).strftime("%d/%m/%Y %H:%M")}


def summary_picture(con, s, lang="th"):
    """The timeline picture saved as a private LINE file; returns its token or None (never stops the summary)."""
    try:
        import lesson_image
        if not lesson_image.available():
            return None
        data = lesson_image.render(summary_info(con, s, lang), lang)
        if not data:
            return None
        f = save_file(con, f"summary-{s.get('date', '')}-{lang}.jpg", data, lesson_image.preview(data), by="system")
        return f["token"]
    except Exception as e:  # noqa: BLE001
        import sys
        print("summary picture error", repr(e), file=sys.stderr)
        return None


def picture_ready():
    try:
        import lesson_image
        return lesson_image.available()
    except Exception:  # noqa: BLE001
        return False


def sample_picture(con, s, lang="th"):
    import lesson_image
    return lesson_image.render(summary_info(con, s, lang), lang) if lesson_image.available() else None


def recipient_lang(con, uid):
    lid = line_user(con, uid)
    try:
        return lang_of(con, lid) if lid else prefs(con, uid)["lang"]
    except Exception:  # noqa: BLE001
        return "th"


def auto_summary(con, s):
    """r77.036: a lesson the system recorded by itself (its time passed) gets the same summary, if that is switched on.
    Only lessons that ended in the last 12 hours, so a server that was off for days does not send old lessons."""
    sm = settings(con)["summary"]
    if not sm.get("on") or sm.get("auto", True) is False or s.get("status") != "done":
        return False
    end = lesson_end(s)
    if not end or time.time() - end > 12 * 3600:
        return False
    plan_summary(con, s["id"])
    return True


def due_summaries(con, smtp_ready, now=None):
    """Queue the summaries whose wait is over (inside the DB lock). Returns how many went out."""
    now = now or time.time()
    site = public_site(_kv(con, "siteUrl", ""))
    n = 0
    for r in con.execute("SELECT session_id, n FROM lesson_summaries WHERE state='waiting' AND due <= ?", (now,)).fetchall():
        s = _rec(con, "sessions", r["session_id"])
        sm = settings(con)["summary"]
        ok = s and sm.get("on") and (s.get("status") == "done" or (s.get("status") == "noshow" and sm.get("noshow", True)))
        if not ok:
            con.execute("UPDATE lesson_summaries SET state='skipped', info=? WHERE session_id=?", ("lesson no longer done" if s else "lesson removed", r["session_id"]))
            continue
        enr = _rec(con, "enrolments", s.get("enrolmentId")) or {}
        th, en = summary_text(con, s, site)
        to = summary_to(con, enr)
        pics = {}
        for uid in to:
            files = list(s.get("summaryFiles") or [])
            if sm.get("image", True) and line_ok(con, uid):        # the course timeline as a picture, in the person's language
                lg = recipient_lang(con, uid)
                if lg not in pics:
                    pics[lg] = summary_picture(con, s, lg)
                if pics[lg]:
                    files = [pics[lg]] + files
            queue(con, uid, "lesson_summary", th, en, f"sum:{s['id']}:{r['n']}", smtp_ready, files)
        con.execute("UPDATE lesson_summaries SET state='sent', sent_at=?, n=n+1, info=? WHERE session_id=?",
                    (datetime.now(timezone.utc).isoformat(timespec="seconds"), ",".join(to), r["session_id"]))
        n += 1
    return n


def summaries_log(con, limit=60):
    return [dict(r) for r in con.execute("SELECT session_id, due, state, sent_at, n, info FROM lesson_summaries ORDER BY due DESC LIMIT ?", (limit,))]


def reminders(con, smtp_ready, force=False):
    """Lesson-tomorrow reminders; run from the worker or /api/cron (idempotent)."""
    now = datetime.now(TZ)
    if not force and now.hour < int(settings(con).get("reminderHour", 17)):
        return 0
    tomorrow = (now.date() + timedelta(days=1)).isoformat()
    n = 0
    for s in _col(con, "sessions"):
        if s.get("date") != tomorrow or s.get("status") != "scheduled":
            continue
        enr = _rec(con, "enrolments", s.get("enrolmentId")) or {}
        w = _when(s)
        place = s.get("location") or {"online": "Zoom"}.get(s.get("mode"), "")
        for uid in _learners(con, enr):
            queue(con, uid, "reminder", f"⏰ พรุ่งนี้มีเรียน {enr.get('courseCode', '')} {w[0]}" + (f" ที่ {place}" if place else ""),
                  f"⏰ Tomorrow: {enr.get('courseCode', '')} {w[1]}" + (f" at {place}" if place else ""), f"rem:{s['id']}:{tomorrow}", smtp_ready)
            n += 1
    return n


# ---------------------------------------------------------------- sending
def even_carousels(node):
    """LINE refuses a carousel whose bubbles have different sizes (HTTP 400 "not allowed to mix different bubble
    size in a carousel"): every bubble takes the first bubble's size (LINE's default is "mega")."""
    if isinstance(node, list):
        for x in node:
            even_carousels(x)
    elif isinstance(node, dict):
        if node.get("type") == "carousel" and isinstance(node.get("contents"), list):
            bubbles = [b for b in node["contents"] if isinstance(b, dict)]
            if bubbles:
                size = bubbles[0].get("size") or "mega"
                if any((b.get("size") or "mega") != size for b in bubbles):
                    for b in bubbles:
                        b["size"] = size
        for v in node.values():
            if isinstance(v, (dict, list)):
                even_carousels(v)
    return node


def line_request(token, path, payload):
    payload = even_carousels(own_links(payload))
    req = urllib.request.Request(LINE_API + path, data=json.dumps(payload).encode(), method="POST",
                                 headers={"Content-Type": "application/json", "Authorization": "Bearer " + token})
    try:
        with urllib.request.urlopen(req, timeout=8) as r:
            return r.status, r.read().decode()
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode()[:300]
    except (urllib.error.URLError, OSError) as e:
        return 0, str(e)[:300]


def line_get(token, path):
    req = urllib.request.Request(LINE_API + path, headers={"Authorization": "Bearer " + token})
    try:
        with urllib.request.urlopen(req, timeout=6) as r:
            return r.status, json.loads(r.read().decode() or "{}")
    except urllib.error.HTTPError as e:
        return e.code, {}
    except (urllib.error.URLError, OSError, ValueError):
        return 0, {}


def line_call(token, method, path, payload=None):
    """Any LINE API call (GET / PUT / POST). Returns (status, parsed JSON or {})."""
    payload = own_links(payload) if "/webhook" not in path else payload    # the webhook address is not a customer link
    data = json.dumps(payload).encode() if payload is not None else None
    req = urllib.request.Request(LINE_API + path, data=data, method=method,
                                 headers={"Authorization": "Bearer " + token, **({"Content-Type": "application/json"} if data else {})})
    try:
        with urllib.request.urlopen(req, timeout=8) as r:
            body = r.read().decode() or "{}"
            return r.status, json.loads(body)
    except urllib.error.HTTPError as e:
        try:
            return e.code, json.loads(e.read().decode() or "{}")
        except ValueError:
            return e.code, {}
    except (urllib.error.URLError, OSError, ValueError) as e:
        return 0, {"message": str(e)[:200]}


def setup_line(token, webhook):
    """One-click set-up (outside the DB lock): read the account, set and test the webhook. Returns a checklist."""
    steps, info = [], {}
    code, bot = line_call(token, "GET", "/v2/bot/info")
    steps.append({"step": "token", "ok": code == 200, "detail": bot.get("displayName", "") if code == 200 else f"{code} {bot.get('message', '')}"})
    if code != 200:
        return steps, info
    info = {"basicId": bot.get("basicId", ""), "name": bot.get("displayName", ""), "picture": bot.get("pictureUrl", "")}
    if not webhook.startswith("https://"):
        steps.append({"step": "webhook", "ok": False, "detail": "needs the live website (https), not localhost"})
        return steps, info
    code, r = line_call(token, "PUT", "/v2/bot/channel/webhook/endpoint", {"endpoint": webhook})
    steps.append({"step": "webhook", "ok": code == 200, "detail": webhook if code == 200 else f"{code} {r.get('message', '')}"})
    code, r = line_call(token, "GET", "/v2/bot/channel/webhook/endpoint")
    steps.append({"step": "active", "ok": code == 200 and bool(r.get("active")), "detail": ""})
    return steps, info


def follower_ids(token, limit=3000):
    """Everyone who is a friend of the account now. LINE allows this only for verified / premium accounts:
    returns (ids, None) or ([], reason)."""
    ids, start = [], None
    while len(ids) < limit:
        code, r = line_call(token, "GET", "/v2/bot/followers/ids?limit=1000" + (f"&start={urllib.parse.quote(start)}" if start else ""))
        if code != 200:
            return ids, ("not_allowed" if code == 403 else f"{code} {r.get('message', '')}") if not ids else None
        ids += [x for x in r.get("userIds", []) if re.fullmatch(r"U[0-9a-f]{32}", x or "")]
        start = r.get("next")
        if not start:
            break
    return ids[:limit], None


def add_friends(con, profiles):
    """New contact rows for friends loaded from LINE (existing contacts are left as they are). Returns how many were added."""
    now, n = datetime.now(timezone.utc).isoformat(timespec="seconds"), 0
    for src, prof in profiles.items():
        cur = con.execute("INSERT OR IGNORE INTO line_contacts (line_user_id, first_at, last_at, last_text, followed) VALUES (?,?,?,?,1)",
                          (src, now, now, "(friend — loaded from LINE)"))
        n += cur.rowcount
        if prof:
            save_profile(con, src, prof)
    return n


def fetch_profiles(token, srcs, limit=20):
    """LINE name and picture of people in touch (outside the DB lock). Returns {src: profile}."""
    out, t_end = {}, time.time() + 20
    for src in list(srcs)[:limit]:
        if time.time() > t_end:                    # never keep a web worker busy for long
            break
        if not re.fullmatch(r"U[0-9a-f]{32}", src or ""):
            continue
        code, prof = line_get(token, "/v2/bot/profile/" + src)
        if code == 200:
            out[src] = prof
    return out


def collect(con):
    """Pick queued work (inside the DB lock)."""
    rows = [dict(r) for r in con.execute("SELECT * FROM notifications WHERE email='queued' OR line='queued' ORDER BY at")]
    jobs = {}
    for r in rows:
        j = jobs.setdefault(r["user_id"], {"user": _rec(con, "users", r["user_id"]) or {}, "prefs": prefs(con, r["user_id"]),
                                           "line_id": line_user(con, r["user_id"]), "email": [], "line": []})
        if r["email"] == "queued":
            j["email"].append(r)
        if r["line"] == "queued":
            j["line"].append(r)
    for j in jobs.values():
        toks = [r["token"] for x in j["line"] for r in con.execute("SELECT token FROM notif_files WHERE nid=?", (x["id"],))]
        j["files"] = file_list(con, toks) if toks else []
        j["site"] = public_site(_kv(con, "siteUrl", ""))
        for x in j["line"]:                       # lesson summaries and tomorrow reminders go out as a card (the text stays for e-mail and as a fallback)
            make, sid = _card_session(x)
            s = _rec(con, "sessions", sid) if sid else None
            if s:
                try:
                    lg = lang_of(con, j["line_id"]) if j.get("line_id") else j["prefs"]["lang"]
                    tok = use_lang(lg)
                    try:
                        x["card"] = with_buttons(con, make(con, s, j["site"], lg), True, j["site"])
                    finally:
                        reset_lang(tok)
                except Exception:                 # never lose a summary because of the card: the text still goes
                    x.pop("card", None)
    return jobs, line_config(con), settings(con), line_used(con)


def deliver(jobs, cfg, st, used, send_email):
    """Send outside the lock. Returns status updates and how many LINE pushes were used."""
    updates, pushes = [], 0
    for uid, j in jobs.items():
        lang = j["prefs"]["lang"]
        txt = lambda r: r["text_en"] if lang == "en" else r["text_th"]
        if j["email"]:
            body = "\n\n".join("• " + txt(r) for r in j["email"])
            subj = ("DeepDistrict: " + txt(j["email"][0])[:80]) if len(j["email"]) == 1 else ("DeepDistrict: %d updates" % len(j["email"]) if lang == "en" else "DeepDistrict: แจ้งเตือน %d รายการ" % len(j["email"]))
            err = send_email(j["user"].get("email"), subj, body)
            updates += [(r["id"], "email", "failed" if err else "sent", err) for r in j["email"]]
        if j["line"]:
            if not cfg.get("token") or not j["line_id"]:
                updates += [(r["id"], "line", "failed", "LINE not linked") for r in j["line"]]
            elif used + pushes >= int(st.get("quota") or 300):
                updates += [(r["id"], "line", "quota", "monthly LINE quota used up") for r in j["line"]]
            else:
                cards = [r["card"] for r in j["line"] if r.get("card")][:3]
                rest = [r for r in j["line"] if not r.get("card")] + [r for r in j["line"] if r.get("card")][3:]
                clips = [ln for r in j["line"] if r.get("card") and r not in rest for ln in txt(r).split("\n") if ln.startswith("📎")]   # PDF / file links of a summary
                text = "\n\n".join([txt(r) for r in rest] + (["\n".join(clips)] if clips else []))[:4900]   # one push per person per run saves quota
                msgs = cards + (_line_messages(text, j.get("files") or [], j.get("site") or "") if text else
                                _line_messages("", j.get("files") or [], j.get("site") or "")[1:])
                code, resp = line_request(cfg["token"], "/v2/bot/message/push", {"to": j["line_id"], "messages": msgs[:5]})
                ok = code == 200
                pushes += 1 if ok else 0
                updates += [(r["id"], "line", "sent" if ok else "failed", None if ok else f"{code} {resp}") for r in j["line"]]
    return updates, pushes


def apply_updates(con, updates, pushes):
    for nid, ch, status, err in updates:
        con.execute(f"UPDATE notifications SET {ch}=?, error=COALESCE(?, error) WHERE id=?", (status, err, nid))
        if ch == "line" and status == "sent":         # keep it in the LINE chat history too (the back-office inbox)
            try:
                import linechat
                r = con.execute("SELECT user_id, text_th FROM notifications WHERE id=?", (nid,)).fetchone()
                lu = r and con.execute("SELECT line_user_id FROM line_users WHERE user_id=?", (r["user_id"],)).fetchone()
                if lu:
                    linechat.log(con, lu["line_user_id"], "auto", "notice", (r["text_th"] or "")[:1800])   # r77.013: the whole message, so staff see what was sent
            except Exception:                         # the history is a convenience: never stop a notification for it
                pass
    if pushes:
        usage = _kv(con, "line_usage", {})
        usage[month_key()] = usage.get(month_key(), 0) + pushes
        _set_kv(con, "line_usage", usage)


def invite_card():
    """Sent by staff to people on LINE who are not connected yet: please type the learner's name — staff connect it."""
    T = lambda t, **k: {"type": "text", "text": t, "wrap": True, **k}
    bub = {"type": "bubble", "size": "kilo",
           "header": {"type": "box", "layout": "vertical", "paddingAll": "16px", "background": {"type": "linearGradient", "angle": "135deg", "startColor": "#1C3FAE", "endColor": "#7C3AED"},
                      "contents": [T("DeepDistrict", size="xs", color="#C7D2FE", weight="bold"), T(tr("🔗 รับข่าวการเรียนทาง LINE", "🔗 Lesson news on LINE"), size="lg", weight="bold", color="#FFFFFF")]},
           "body": {"type": "box", "layout": "vertical", "spacing": "sm", "paddingAll": "16px", "contents": [
               T(tr("ให้ LINE นี้รับสรุปการเรียน ตารางเรียน และการแจ้งเตือนของน้องไหมคะ?", "Would you like this LINE to get the learner's lesson summaries, schedule and reminders?"), size="sm", color="#0F172A"),
               T(tr("พิมพ์ ชื่อ-นามสกุล หรือชื่อเล่นของนักเรียน ตอบกลับมาได้เลย เจ้าหน้าที่จะเชื่อมให้ค่ะ", "Just reply with the learner's full name or nickname — our staff will connect it."), size="sm", color="#475569"),
               T(tr("ใช้เพื่อการเรียนเท่านั้น หยุดรับได้ทุกเมื่อที่ ⚙️ ตั้งค่า", "Used only for lessons. Stop any time in ⚙️ Settings."), size="xxs", color="#94A3B8", margin="md")]},
           "footer": {"type": "box", "layout": "vertical", "paddingAll": "12px", "contents": [
               {"type": "button", "style": "primary", "color": "#1C3FAE", "height": "sm", "action": {"type": "message", "label": tr("🔗 วิธีเชื่อม", "🔗 How to connect"), "text": wd("เชื่อมต่อ")}}]}}
    return {"type": "flex", "altText": tr("DeepDistrict: พิมพ์ชื่อนักเรียนตอบกลับ เพื่อรับสรุปการเรียนทาง LINE", "DeepDistrict: reply with the learner's name to get lesson news on LINE"), "contents": bub}


def hello_card():
    """r77.006: one broadcast to EVERY friend of the account (LINE does not give unverified accounts the friends list).
    Whoever taps a button writes to us, so they appear in the back office (Everyone on LINE) and staff can connect them."""
    T = lambda t, **k: {"type": "text", "text": t, "wrap": True, **k}
    btn = lambda label, text, style, color: {"type": "button", "style": style, "color": color, "height": "sm", "action": {"type": "message", "label": label, "text": text}}
    bub = {"type": "bubble", "size": "kilo",
           "header": {"type": "box", "layout": "vertical", "paddingAll": "16px", "background": {"type": "linearGradient", "angle": "135deg", "startColor": "#1C3FAE", "endColor": "#7C3AED"},
                      "contents": [T("DeepDistrict", size="xs", color="#C7D2FE", weight="bold"), T("👋 รับข่าวการเรียนทาง LINE", size="lg", weight="bold", color="#FFFFFF"),
                                   T("Lesson news on LINE", size="xs", color="#E0E7FF")]},
           "body": {"type": "box", "layout": "vertical", "spacing": "sm", "paddingAll": "16px", "contents": [
               T("เป็นผู้ปกครองหรือนักเรียนของ DeepDistrict ไหมคะ? แตะปุ่มด้านล่าง แล้วพิมพ์ชื่อนักเรียน เจ้าหน้าที่จะเชื่อมให้ รับตารางเรียน ชั่วโมงคงเหลือ และสรุปการเรียนได้ในแชทนี้", size="sm", color="#0F172A"),
               T("Are you a DeepDistrict parent or learner? Tap below and type the learner's name — we'll connect you for schedules, hours left and lesson summaries.", size="xs", color="#475569"),
               T("ใช้เพื่อการเรียนเท่านั้น · Used only for lessons", size="xxs", color="#94A3B8", margin="md")]},
           "footer": {"type": "box", "layout": "vertical", "spacing": "sm", "paddingAll": "12px", "contents": [
               btn("🔗 ใช่ เชื่อมข้อมูล", "เชื่อมต่อ", "primary", "#1C3FAE"), btn("🔗 Yes, connect (English)", "connect", "secondary", "#E0E7FF")]}}
    return {"type": "flex", "altText": "DeepDistrict: แตะเพื่อรับข่าวการเรียนทาง LINE · Tap to get lesson news on LINE", "contents": bub}


def friend_reach(token):
    """(number of friends who can get a broadcast, messages left this month from LINE itself) — either may be None."""
    friends = left = None
    for back in (1, 2, 3):                 # LINE counts friends a day late (Japan time)
        day = (datetime.now(timezone(timedelta(hours=9))) - timedelta(days=back)).strftime("%Y%m%d")
        code, r = line_call(token, "GET", "/v2/bot/insight/followers?date=" + day)
        if code == 200 and r.get("status") == "ready":
            friends = r.get("targetedReaches") if isinstance(r.get("targetedReaches"), int) else r.get("followers")
            break
    code, q = line_call(token, "GET", "/v2/bot/message/quota")
    code2, u = line_call(token, "GET", "/v2/bot/message/quota/consumption")
    if code == 200 and code2 == 200 and q.get("type") == "limited" and isinstance(q.get("value"), int):
        left = max(0, q["value"] - int(u.get("totalUsage") or 0))
    elif code == 200 and q.get("type") == "none":
        left = -1                          # no limit
    return friends, left


# ---------------------------------------------------------------- LINE webhook (replies are free)
def verify_signature(secret, body, signature):
    mac = hmac.new(secret.encode(), body, hashlib.sha256).digest()
    return hmac.compare_digest(base64.b64encode(mac).decode(), signature or "")


def add_pending(con, src, uid, at=None):
    """r77.011: one LINE can wait for "ยินยอม" for several people (a parent with two children sends two codes):
    the newest stays in line_pending, earlier ones move to line_pending_more, and one "ยินยอม" connects them all."""
    at = at or time.time()
    con.execute("CREATE TABLE IF NOT EXISTS line_pending_more (line_user_id TEXT NOT NULL, user_id TEXT NOT NULL, at REAL NOT NULL, PRIMARY KEY (line_user_id, user_id))")
    old = con.execute("SELECT user_id, at FROM line_pending WHERE line_user_id=?", (src,)).fetchone()
    if old and old["user_id"] != uid and at - old["at"] < PENDING_SECS:
        con.execute("INSERT OR REPLACE INTO line_pending_more (line_user_id, user_id, at) VALUES (?,?,?)", (src, old["user_id"], old["at"]))
    con.execute("DELETE FROM line_pending_more WHERE line_user_id=? AND user_id=?", (src, uid))
    con.execute("INSERT INTO line_pending (line_user_id, user_id, at) VALUES (?,?,?) ON CONFLICT(line_user_id) DO UPDATE SET user_id=excluded.user_id, at=excluded.at",
                (src, uid, at))


def pending_all(con, src):
    """Everyone this LINE is waiting to connect (newest first)."""
    con.execute("CREATE TABLE IF NOT EXISTS line_pending_more (line_user_id TEXT NOT NULL, user_id TEXT NOT NULL, at REAL NOT NULL, PRIMARY KEY (line_user_id, user_id))")
    lim = time.time() - PENDING_SECS
    ids = [r["user_id"] for r in con.execute("SELECT user_id FROM line_pending WHERE line_user_id=? AND at > ?", (src, lim))]
    ids += [r["user_id"] for r in con.execute("SELECT user_id FROM line_pending_more WHERE line_user_id=? AND at > ? ORDER BY at DESC", (src, lim))]
    return list(dict.fromkeys(ids))


def clear_pending(con, src):
    con.execute("DELETE FROM line_pending WHERE line_user_id=?", (src,))
    con.execute("CREATE TABLE IF NOT EXISTS line_pending_more (line_user_id TEXT NOT NULL, user_id TEXT NOT NULL, at REAL NOT NULL, PRIMARY KEY (line_user_id, user_id))")
    con.execute("DELETE FROM line_pending_more WHERE line_user_id=?", (src,))


def new_code(con, uid, ttl=1800):
    con.execute("DELETE FROM line_codes WHERE expires < ? OR user_id = ?", (time.time(), uid))
    while True:
        code = "%06d" % secrets.randbelow(1000000)
        if not con.execute("SELECT 1 FROM line_codes WHERE code=?", (code,)).fetchone():
            break
    con.execute("INSERT INTO line_codes (code, user_id, expires) VALUES (?,?,?)", (code, uid, time.time() + ttl))
    return code


def _finished(con, e):
    """Same rule as the back office (A.isFinished): every hour used and nothing booked any more."""
    if e.get("status") == "completed":
        return True
    ls = [x for x in _col(con, "sessions") if x.get("enrolmentId") == e.get("id") and x.get("status") not in ("cancelled", "rescheduled")]
    if not ls or any(x.get("status") == "scheduled" for x in ls):
        return False
    st = stats(con, e)
    return float(st["total"] or 0) > 0 and float(st["used"] or 0) + 0.001 >= float(st["total"] or 0)


def _kids(con, uids):
    """The learners whose courses a LINE chat may see: a parent's children, or the learner; several people can share one LINE (r77.008)."""
    out = []
    for uid in ([uids] if isinstance(uids, str) else list(uids or [])):
        u = _rec(con, "users", uid) or {}
        out += [x["id"] for x in _col(con, "users") if x.get("guardianId") == uid] if u.get("role") == "parent" else [uid]
    return list(dict.fromkeys(out))


def _summary(con, uid, what):
    kids = _kids(con, uid)
    enrs = [e for e in _col(con, "enrolments") if e.get("studentId") in kids and e.get("status") in ("active", "paused") and not _finished(con, e)]
    if not enrs:
        return "ยังไม่มีหลักสูตรที่กำลังเรียน / No active course."
    lines = []
    today = datetime.now(TZ).date().isoformat()
    for e in enrs:
        st = stats(con, e)
        head = f"{_name(con, e.get('studentId'))} · {e.get('courseCode')}"
        if what == "hours":
            lines.append(f"{head}\nทั้งหมด {_hours(st['total'])} · เรียนแล้ว {_hours(st['used'])} · คงเหลือ {_hours(st['remaining'])} ชม.")
        else:
            nxt = sorted((s for s in _col(con, "sessions") if s.get("enrolmentId") == e["id"] and s.get("status") == "scheduled" and s.get("date", "") >= today), key=lambda s: s["date"] + s.get("start", ""))[:3]
            lines.append(head + "\n" + ("\n".join("• " + _when(s)[0] for s in nxt) if nxt else "• ยังไม่มีการนัด"))
    return "\n\n".join(lines)


def info_card(con, uid, what, site=""):
    """ตาราง / ชั่วโมง as a picture-like card: one block per course, with buttons for the other things."""
    T = lambda t, **k: {"type": "text", "text": t, "wrap": True, **k}
    kids = _kids(con, uid)
    enrs = [e for e in _col(con, "enrolments") if e.get("studentId") in kids and e.get("status") in ("active", "paused") and not _finished(con, e)][:6]
    hours = what == "hours"
    col, light = ("#D97706", "#FEF3C7") if hours else ("#2563EB", "#DBEAFE")
    today = datetime.now(TZ).date().isoformat()
    blocks = []
    for e in enrs:
        st = stats(con, e)
        head = [T(_name(con, e.get("studentId")) or "–", weight="bold", size="md", color="#0F172A")]
        if e.get("courseCode"):
            head.append(T(str(e["courseCode"]), size="xs", color="#64748B"))
        if hours:
            tot, used, left = float(st["total"] or 0), float(st["used"] or 0), float(st["remaining"] or 0)
            pct = max(0, min(100, round(used * 100 / tot))) if tot > 0 else 0
            bar = {"type": "box", "layout": "vertical", "height": "8px", "cornerRadius": "4px", "backgroundColor": "#E2E8F0", "margin": "sm",
                   "contents": [{"type": "box", "layout": "vertical", "height": "8px", "cornerRadius": "4px", "backgroundColor": col, "width": f"{max(pct, 2)}%", "contents": []}]}
            nums = {"type": "box", "layout": "horizontal", "margin": "md", "contents": [
                {"type": "box", "layout": "vertical", "flex": 1, "contents": [T(_hours(left), size="xxl", weight="bold", color=col), T(tr("ชม. คงเหลือ", "hours left"), size="xxs", color="#64748B")]},
                {"type": "box", "layout": "vertical", "flex": 1, "contents": [T(_hours(used), size="lg", weight="bold", color="#334155"), T(tr("เรียนแล้ว", "done"), size="xxs", color="#64748B")]},
                {"type": "box", "layout": "vertical", "flex": 1, "contents": [T(_hours(tot), size="lg", weight="bold", color="#334155"), T(tr("ทั้งหมด", "total"), size="xxs", color="#64748B")]}]}
            inner = head + [nums, bar]
        else:
            nxt = sorted((x for x in _col(con, "sessions") if x.get("enrolmentId") == e["id"] and x.get("status") == "scheduled" and x.get("date", "") >= today),
                         key=lambda x: x["date"] + x.get("start", ""))[:3]
            rows = []
            for k, x in enumerate(nxt):
                w = _when(x)[1 if cur_lang() == "en" else 0] or x.get("date") or "–"
                day, _, tm = w.rpartition(" ")
                day, tm = (day or w), (tm if day else "")
                rows.append({"type": "box", "layout": "horizontal", "spacing": "sm", "margin": "sm", "paddingAll": "8px", "cornerRadius": "10px",
                             "backgroundColor": light if k == 0 else "#F8FAFC", "contents": [
                                 T(tr("ถัดไป", "Next") if k == 0 else "•", size="xxs", weight="bold", color=col, flex=0, gravity="center"),
                                 T(day, size="sm", weight="bold" if k == 0 else "regular", color="#0F172A", flex=5)] +
                                 ([T(tm, size="sm", color="#475569", align="end", flex=3)] if tm else [])})
            inner = head + (rows or [T(tr("ยังไม่มีการนัดเรียน", "No lesson booked yet"), size="sm", color="#94A3B8", margin="sm")])
        blocks.append({"type": "box", "layout": "vertical", "paddingAll": "12px", "cornerRadius": "14px", "backgroundColor": "#FFFFFF",
                       "borderWidth": "1px", "borderColor": "#E2E8F0", "contents": inner})
    if not blocks:
        who = ", ".join(n for n in (_name(con, x) for x in ([uid] if isinstance(uid, str) else uid)) if n) or "–"
        blocks = [T(tr("ยังไม่มีคอร์สที่กำลังเรียนค่ะ", "No active course yet."), size="sm", weight="bold", color="#475569"),
                  T(tr(f"LINE นี้เชื่อมกับ: {who}\nถ้าไม่ใช่คนที่ต้องการ แจ้งเจ้าหน้าที่ให้เชื่อมชื่อนักเรียนเพิ่มได้ค่ะ",
                       f"This LINE is connected to: {who}\nIf that is not the right learner, ask our staff to connect them."), size="xs", color="#64748B")]
    other = [(tr("⏳ ชั่วโมงคงเหลือ", "⏳ Hours left"), wd("ชั่วโมง")), (tr("📝 สรุปการเรียน", "📝 Lesson summary"), wd("สรุป"))] if not hours else [(tr("📅 ตารางเรียน", "📅 Schedule"), wd("ตาราง")), (tr("📝 สรุปการเรียน", "📝 Lesson summary"), wd("สรุป"))]
    bub = {"type": "bubble", "size": "mega",
           "header": {"type": "box", "layout": "vertical", "paddingAll": "18px", "spacing": "xs",
                      "background": {"type": "linearGradient", "angle": "135deg", "startColor": col, "endColor": "#7C3AED"},
                      "contents": [T("DeepDistrict", size="xs", color="#FFFFFFCC", weight="bold"),
                                   T((tr("⏳ ชั่วโมงเรียนคงเหลือ", "⏳ Hours left") if hours else tr("📅 คาบเรียนถัดไป", "📅 Next lessons")), size="xl", weight="bold", color="#FFFFFF")]},
           "body": {"type": "box", "layout": "vertical", "spacing": "md", "paddingAll": "12px", "backgroundColor": "#F1F5F9", "contents": blocks},
           "footer": {"type": "box", "layout": "horizontal", "spacing": "sm", "paddingAll": "10px", "contents": [
               {"type": "button", "style": "secondary", "height": "sm", "action": {"type": "message", "label": _lab(a), "text": b}} for a, b in other]}}
    alt = (tr("ชั่วโมงคงเหลือ: ", "Hours left: ") if hours else tr("คาบเรียนถัดไป: ", "Next lessons: ")) + _summary(con, uid, what).replace("\n", " ")
    return with_buttons(con, {"type": "flex", "altText": alt[:390], "contents": bub}, True, site)


def last_summary(con, uid, site=""):
    """The latest lesson summary for each course the person follows (asked for with "สรุป")."""
    kids = _kids(con, uid)
    enrs = [e for e in _col(con, "enrolments") if e.get("studentId") in kids and e.get("status") in ("active", "paused") and not _finished(con, e)]   # r77.014: finished courses are not sent
    today = datetime.now(TZ).date().isoformat()
    out = []
    for e in enrs:
        past = sorted((s for s in _col(con, "sessions") if s.get("enrolmentId") == e["id"] and s.get("status") in ("done", "noshow") and s.get("date", "") <= today),
                      key=lambda s: s["date"] + s.get("start", ""))
        if past:
            out.append(past[-1])
    if not out:
        return tr("ยังไม่มีสรุปการเรียนค่ะ", "No lesson summary yet.")
    cards = [summary_card(con, x, site, cur_lang()) for x in out[:10]]
    if len(cards) == 1:
        return cards[0]
    return {"type": "flex", "altText": cards[0]["altText"], "contents": {"type": "carousel", "contents": [c["contents"] for c in cards]}}


_tries = {}      # LINE user -> [wrong codes, since] (in memory: a restart only forgets the count)


# Automatic replies: only exact command words get an answer; any other message is left for staff to answer in the
# LINE OA chat. People not yet connected get the welcome at most once a week.
SCHED_WORDS = ("ตาราง", "ตารางเรียน", "คาบถัดไป", "คาบเรียน", "schedule", "next lesson")
HOURS_WORDS = ("ชั่วโมง", "ชั่วโมงคงเหลือ", "ชม", "hours", "hours left")
HELP_WORDS = ("เมนู", "วิธีใช้", "ช่วยเหลือ", "help", "menu", "?", "เมนูหลัก", "main menu", "☰ เมนู", "☰ menu")

# r77.026: the menu without typing "เมนู" — a greeting or a sticker opens it, and a message nothing else answers gets the
# menu once in a while (the message still goes to staff). In memory: a restart only forgets when it was last shown.
GREET_WORDS = {"สวัสดี", "หวัดดี", "ดีจ้า", "สวัสดีตอนเช้า", "สวัสดีตอนบ่าย", "สวัสดีตอนเย็น", "hello", "hi", "hey", "hii", "good morning",
               "good afternoon", "start", "เริ่ม", "เริ่มต้น", "เริ่มใช้งาน", "ขอเมนู", "เปิดเมนู", "ดูเมนู"}
AUTO_MENU_EVERY = 12 * 3600       # a message we can't answer: the menu at most every 12 hours
STICKER_MENU_EVERY = 3 * 3600     # a sticker: the menu at most every 3 hours
_auto_menu = {}                   # LINE user -> when the menu was last shown by itself


def is_greeting(low):
    t = re.sub(r"[^\w\u0E00-\u0E7F ]", " ", str(low or "")).strip().lower()
    t = re.sub(r"\s+", " ", t)
    t = re.sub(r"\s*(ค่ะ|คะ|ค้า|ครับ|คับ|ฮะ|จ้า|จ้ะ|จ้|นะคะ|นะครับ|นะ|หน่อย|ด้วย|ka|kha|krub|khrap|na|please)+$", "", t).strip()
    return t in GREET_WORDS
SUM_WORDS = ("สรุป", "สรุปการเรียน", "summary", "last lesson")
COMMAND_WORDS = set(SCHED_WORDS + HOURS_WORDS + SUM_WORDS)


def no_answer_reason(con, src):
    """Why a schedule / hours / summary word got no automatic answer (shown to staff in the chat)."""
    c = con.execute("SELECT hidden FROM line_contacts WHERE line_user_id=?", (src,)).fetchone()
    if c and c["hidden"]:
        return "รายชื่อนี้ถูกซ่อนในหลังบ้าน (ซ่อน = ไม่ตอบอัตโนมัติ) — เลิกซ่อนที่ ทุกคนใน LINE"
    rows = con.execute("SELECT user_id FROM line_users WHERE line_user_id=?", (src,)).fetchall()
    if not rows:
        return "LINE นี้ยังไม่ได้เชื่อมกับนักเรียน — กด 🔗 เชื่อม ที่ ทุกคนใน LINE"
    if not any(consent(con, r["user_id"]) for r in rows):
        return "เชื่อมแล้ว แต่ยังไม่ได้กด \"ยินยอม\" ในแชท — ให้ลูกค้าแตะ ยินยอม บนการ์ด"
    return "ไม่ทราบสาเหตุ"
STAFF_WORDS = ("ติดต่อเจ้าหน้าที่", "ติดต่อ", "เจ้าหน้าที่", "contact", "contact staff")
STAFF_TEXT = ("พิมพ์คำถามหรือเรื่องที่ต้องการได้เลย เจ้าหน้าที่ DeepDistrict จะตอบกลับในแชทนี้โดยเร็วที่สุดค่ะ",
              "Please type your question — our staff will reply in this chat as soon as possible.")
COURSE = ("เจ้าหน้าที่ DeepDistrict จะตอบกลับในแชทนี้โดยเร็วที่สุด\n"
          "ถ้าสะดวก พิมพ์ชั้นเรียนของนักเรียน วัน/เวลาที่สะดวก และสิ่งที่อยากเน้นไว้ได้เลยค่ะ",
          "Thank you for your interest! Our staff will reply here soon — feel free to add the learner's grade and the days that suit you.")
NOT_LINKED = ("กรุณาพิมพ์ชื่อ-นามสกุล หรือชื่อเล่นของนักเรียน ตอบกลับมาในแชทนี้ เจ้าหน้าที่จะเชื่อมข้อมูลให้ แล้วดูตารางเรียน ชั่วโมงคงเหลือ และสรุปการเรียน (ของลูกหรือของตัวเอง) ได้ที่นี่",
              "This LINE account is not connected yet. Please reply with the learner's full name or nickname — our staff will connect it, then you can check the schedule, hours left and lesson summaries here.")
RECONNECT_WORDS = ("เชื่อมอีกครั้ง", "เชื่อมใหม่", "เชื่อมต่อใหม่", "reconnect")
LINK_HOW_WORDS = ("เชื่อมต่อ", "เชื่อมข้อมูล", "เชื่อม line", "connect")
LINK_HOW = ("พิมพ์ชื่อ-นามสกุล หรือชื่อเล่นของนักเรียนในแชทนี้ได้เลยค่ะ เจ้าหน้าที่จะเชื่อมข้อมูลให้ แล้วสรุปการเรียน ตาราง และการแจ้งเตือนจะเริ่มส่งมาที่นี่\n"
            "(หรือพิมพ์รหัส 6 หลักที่ได้จากเจ้าหน้าที่)",
            "Type the learner's full name or nickname in this chat — our staff will connect it, then lesson summaries, schedule and reminders come here. (Or type the 6-digit code from our staff.)")


def _q(label, text):
    return {"type": "action", "action": {"type": "message", "label": _lab(label), "text": text}}


def lang_button():
    """Always under the replies: switch the chat (and the menu at the bottom) to the other language."""
    return _q("🌐 English", "🌐 English") if cur_lang() != "en" else _q("🌐 ภาษาไทย", "🌐 ภาษาไทย")


def lang_switch():
    """🌐 ไทย | English — the language in use is filled in, the other one is tapped to switch."""
    def seg(label, text, on):
        b = {"type": "box", "layout": "vertical", "cornerRadius": "999px", "paddingTop": "5px", "paddingBottom": "5px", "paddingStart": "12px", "paddingEnd": "12px",
             "backgroundColor": "#1C3FAE" if on else "#FFFFFF", "borderWidth": "1px", "borderColor": "#1C3FAE", "flex": 0,
             "contents": [{"type": "text", "text": ("✓ " if on else "") + label, "size": "xs", "weight": "bold", "color": "#FFFFFF" if on else "#1C3FAE", "align": "center"}]}
        if not on:
            b["action"] = {"type": "message", "label": label, "text": text}
        return b
    en = cur_lang() == "en"
    return {"type": "box", "layout": "horizontal", "spacing": "xs", "flex": 0, "alignItems": "center", "contents": [
        {"type": "text", "text": "🌐", "size": "sm", "flex": 0, "gravity": "center"},
        seg("ไทย", "🌐 ภาษาไทย", not en), seg("English", "🌐 English", en)]}


SETTINGS_WORDS = ("ตั้งค่า", "⚙️ ตั้งค่า", "settings", "⚙️ settings", "setting")
STOP_SURE = ("ยืนยันหยุดรับข่าว", "confirm stop")


def settings_card(con, linked, site):
    """⚙️ Settings: language, and (for connected families) lesson news — where stopping is, behind a confirm."""
    T = lambda t, **k: {"type": "text", "text": t, "wrap": True, **k}
    rows = [T(tr("ภาษา", "Language"), size="xs", color="#64748B", weight="bold"), lang_switch()]
    if linked:
        rows += [{"type": "separator", "margin": "lg"},
                 T(tr("ข่าวการเรียน", "Lesson news"), size="xs", color="#64748B", weight="bold", margin="lg"),
                 T(tr("✅ เปิดรับอยู่ — ", "✅ On — ") + _name(con, linked["user_id"]), size="sm", color="#0F172A"),
                 T(tr("สรุปการเรียน ตาราง และการแจ้งเตือนส่งมาที่แชทนี้", "Lesson summaries, schedule and reminders come to this chat"), size="xxs", color="#94A3B8")]
    bub = {"type": "bubble", "size": "kilo",
           "header": {"type": "box", "layout": "vertical", "paddingAll": "14px", "backgroundColor": "#F1F5F9",
                      "contents": [T(tr("⚙️ ตั้งค่า LINE", "⚙️ LINE settings"), weight="bold", size="md", color="#0F172A")]},
           "body": {"type": "box", "layout": "vertical", "spacing": "sm", "paddingAll": "16px", "contents": rows},
           "footer": {"type": "box", "layout": "vertical", "spacing": "sm", "paddingAll": "12px", "contents":
                      [{"type": "button", "style": "primary", "color": "#1C3FAE", "height": "sm", "action": {"type": "message", "label": tr("☰ กลับเมนู", "☰ Back to menu"), "text": wd("เมนู")}}] +
                      ([{"type": "text", "text": tr("หยุดรับข่าวการเรียน…", "Stop lesson news…"), "size": "xxs", "color": "#94A3B8", "align": "center", "margin": "lg",
                         "action": {"type": "message", "label": tr("หยุดรับข่าว", "Stop news"), "text": tr("หยุด", "stop")}}] if linked else [])}}
    return with_buttons(con, {"type": "flex", "altText": tr("ตั้งค่า LINE: ภาษา · ข่าวการเรียน", "LINE settings: language · lesson news"), "contents": bub}, bool(linked), site)


def stop_confirm(con, linked, site):
    """Asked before stopping — a slip of the finger must never stop a family's lesson news."""
    T = lambda t, **k: {"type": "text", "text": t, "wrap": True, **k}
    bub = {"type": "bubble", "size": "kilo",
           "body": {"type": "box", "layout": "vertical", "spacing": "sm", "paddingAll": "18px", "contents": [
               T("⏸", size="xxl"), T(tr("หยุดรับข่าวการเรียน?", "Stop lesson news?"), weight="bold", size="md", color="#0F172A"),
               T(tr(f"จะไม่ได้รับสรุปการเรียน ตาราง และการแจ้งเตือนของ {_name(con, linked['user_id'])} ที่แชทนี้อีก (เปิดรับใหม่ได้ทุกเมื่อ)",
                    f"No more lesson summaries, schedule or reminders for {_name(con, linked['user_id'])} in this chat (you can turn them on again any time)."), size="sm", color="#475569")]},
           "footer": {"type": "box", "layout": "vertical", "spacing": "md", "paddingAll": "12px", "contents": [
               {"type": "button", "style": "primary", "color": "#1C3FAE", "height": "sm", "action": {"type": "message", "label": tr("ไม่ใช่ · รับข่าวต่อ", "No · keep the news"), "text": wd("เมนู")}},
               {"type": "button", "style": "secondary", "height": "sm", "action": {"type": "message", "label": tr("ใช่ หยุดรับ", "Yes, stop"), "text": tr(STOP_SURE[0], STOP_SURE[1])}}]}}
    return with_buttons(con, {"type": "flex", "altText": tr("หยุดรับข่าวการเรียน? แตะ ใช่ หรือ ไม่ใช่", "Stop lesson news? Tap Yes or No"), "contents": bub}, True, site)


def chat_quick(con, linked, site):
    """Buttons under every automatic reply, so people tap instead of typing."""
    items = ([_q(tr("📅 ตารางเรียน", "📅 Schedule"), wd("ตาราง")), _q(tr("⏳ ชั่วโมงคงเหลือ", "⏳ Hours left"), wd("ชั่วโมง")), _q(tr("📝 สรุปการเรียน", "📝 Summary"), wd("สรุป"))] if linked
             else [_q(tr("🔗 เชื่อมข้อมูลนักเรียน", "🔗 Connect learner"), wd("เชื่อมต่อ"))])
    try:
        import linelib
        items += [x for x in linelib.list_quick(con, site) if x["action"]["text"] not in ("สมัครเรียน", "enrol", "ติดต่อเจ้าหน้าที่", "contact staff", "🌐 English", "🌐 ภาษาไทย")][:5]
    except Exception:            # the library is optional: the chat still works without it
        pass
    if linekit.config(con)["cards"] and not any(x["action"]["text"] == linekit.ALL_TEXT for x in items):
        items.append(_q(tr("📚 คอร์สแนะนำ", "📚 Courses"), wd(linekit.ALL_TEXT)))
    items.append(_q(tr("🧭 แนะนำ", "🧭 Guide"), wd("แนะนำ")))                  # r77.024
    if linekit.config(con)["form"]["on"] and _https(site):
        items.append(_q(tr("📝 สมัครเรียน", "📝 Enrol"), wd("สมัครเรียน")))
    items.append(_q(tr("💬 คุยกับเจ้าหน้าที่", "💬 Talk to staff"), wd("ติดต่อเจ้าหน้าที่")))
    items.append(_q(tr("☰ เมนู", "☰ Menu"), wd("เมนู")))
    items.append(lang_button())
    seen, out = set(), []
    for x in items:
        if x["action"]["text"] not in seen:
            seen.add(x["action"]["text"]); out.append(x)
    return out[:12] + [out[-1]] if len(out) > 13 else out


def with_buttons(con, msg, linked, site):
    """A reply (text or message) with the tap buttons under it."""
    m = dict(msg) if isinstance(msg, dict) else {"type": "text", "text": str(msg)[:4900]}
    if "quickReply" not in m:
        m["quickReply"] = {"items": chat_quick(con, linked, site)}
    return m


def ver_label():
    """The program version with "beta", e.g. "v6.5 r77.001 beta" — shown small on the ☰ menu card."""
    try:
        v = (os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "VERSION"))
        return "v" + open(v, encoding="utf-8").read().strip() + " beta"
    except OSError:
        return ""


def chat_menu(con, linked, site, name="", sub=""):
    """"เมนู" in the chat: a card with big buttons instead of a list of words to type."""
    T = lambda t, **k: {"type": "text", "text": t, "wrap": True, **k}

    def tile(icon, th, en, text, bg):
        return {"type": "box", "layout": "vertical", "flex": 1, "cornerRadius": "14px", "paddingAll": "12px", "backgroundColor": bg, "spacing": "xs",
                "action": {"type": "message", "label": _lab(tr(th, en)), "text": wd(text)},
                "contents": [T(icon, size="xl"), T(tr(th, en), size="sm", weight="bold", color="#0F172A")] + ([T(en, size="xxs", color="#475569")] if cur_lang() != "en" else [])}
    try:
        import linelib
        pick = linelib.PICK_TEXT if linelib.has_picker(con) else ""
        guide = linelib.GUIDE_TEXT if len(linelib.pick_sets(linelib.load(con))) >= 3 else ""
    except Exception:            # the library is optional
        pick = guide = ""
    # r77.006: checking the timetable (a child's or one's own) is on every version of the menu
    sched = [tile("📅", "ตารางเรียน · ของลูก / ของฉัน", "Schedule · my child's / mine", "ตาราง", "#E0F2FE")]
    if linked:
        rows = [[tile("📅", "ตารางเรียน", "Next lessons", "ตาราง", "#DBEAFE"), tile("⏳", "ชั่วโมงคงเหลือ", "Hours left", "ชั่วโมง", "#FEF3C7")],
                [tile("📝", "สรุปการเรียน", "Last summary", "สรุป", "#DCFCE7"), tile("💬", "คุยกับเจ้าหน้าที่", "Talk to staff", "ติดต่อเจ้าหน้าที่", "#F3E8FF")]]
        if pick:
            rows.append([tile("📚", "เลือกคอร์สเรียนเพิ่ม", "More courses", pick, "#FCE7F3")])
    elif guide:                  # new friends / not registered yet: find a course first; families of the centre connect below
        rows = [[tile("🧭", "ช่วยเลือกคอร์ส", "Help me choose", guide, "#FEF3C7"), tile("📚", "ดูหมวดคอร์ส", "Browse courses", pick, "#DBEAFE")],
                [tile("📝", "สมัครเรียน", "Enrol", "สมัครเรียน", "#DCFCE7"), tile("💬", "คุยกับเจ้าหน้าที่", "Talk to staff", "ติดต่อเจ้าหน้าที่", "#F3E8FF")], sched]
    else:
        rows = [[tile("📚", "เลือกคอร์ส" if pick else "คอร์สแนะนำ", "Courses", pick or linekit.ALL_TEXT, "#DBEAFE"), tile("📝", "สมัครเรียน", "Enrol", "สมัครเรียน", "#DCFCE7")],
                [tile("🔗", "เชื่อมข้อมูลนักเรียน", "Connect learner", "เชื่อมต่อ", "#FEF3C7"), tile("💬", "คุยกับเจ้าหน้าที่", "Talk to staff", "ติดต่อเจ้าหน้าที่", "#F3E8FF")], sched]
    rows.append([tile("🧭", "แนะนำ · เส้นทางเรียน สอบอะไร โรงเรียนดัง", "Guide · paths, tests, schools", "แนะนำ", "#CCFBF1")])   # r77.024
    rows.append([tile("🔎", "ค้นหาคอร์ส · พิมพ์ \"ค้นหา\" ตามด้วยคำ", "Search courses · type \"search\" + a word", "ค้นหา", "#E0F2FE")])   # r77.014
    hello = (tr("สวัสดีค่ะ ", "Hello ") + name + " 👋") if name else tr("สวัสดีค่ะ 👋", "Hello 👋")
    body = [T(hello, weight="bold", size="lg", color="#FFFFFF"),
            T(sub or (tr("แตะปุ่มด้านล่างได้เลย ไม่ต้องพิมพ์", "Tap a button below — no need to type") if linked else tr("เลือกสิ่งที่ต้องการ แตะได้เลยค่ะ", "Choose what you need — just tap")), size="sm", color="#E0E7FF")]
    bub = {"type": "bubble", "size": "mega",
           "header": {"type": "box", "layout": "vertical", "paddingAll": "18px", "spacing": "xs",
                      "background": {"type": "linearGradient", "angle": "135deg", "startColor": "#1C3FAE", "endColor": "#7C3AED"},
                      "contents": [{"type": "box", "layout": "horizontal", "contents": [T("DeepDistrict", size="xs", color="#C7D2FE", weight="bold", flex=1)] +
                                    ([T(ver_label(), size="xxs", color="#A5B4FC", align="end", gravity="center", flex=0)] if ver_label() else [])}] + body},
           "body": {"type": "box", "layout": "vertical", "spacing": "sm", "paddingAll": "12px",
                    "contents": [{"type": "box", "layout": "horizontal", "spacing": "sm", "contents": r} for r in rows]}}
    langrow = lang_switch()
    if linked:                   # stopping lesson news lives in ⚙️ Settings (with a confirm), never next to other buttons
        bub["footer"] = {"type": "box", "layout": "horizontal", "paddingAll": "10px", "alignItems": "center", "contents": [
            langrow, {"type": "box", "layout": "vertical", "flex": 1, "contents": []},
            {"type": "text", "text": tr("⚙️ ตั้งค่า", "⚙️ Settings"), "size": "xs", "color": "#64748B", "flex": 0, "gravity": "center",
             "action": {"type": "message", "label": tr("ตั้งค่า", "Settings"), "text": wd("ตั้งค่า")}}]}
    elif guide:
        bub["footer"] = {"type": "box", "layout": "vertical", "paddingAll": "10px", "spacing": "sm", "contents": [
            {"type": "box", "layout": "horizontal", "alignItems": "center", "contents": [
                {"type": "text", "text": tr("เป็นครอบครัว DeepDistrict อยู่แล้ว?", "Already a DeepDistrict family?"), "size": "xxs", "color": "#94A3B8", "flex": 1, "gravity": "center"},
                {"type": "text", "text": tr("🔗 เชื่อมข้อมูล", "🔗 Connect"), "size": "xs", "color": "#1C3FAE", "weight": "bold", "flex": 0, "gravity": "center",
                 "action": {"type": "message", "label": tr("เชื่อมข้อมูล", "Connect"), "text": wd("เชื่อมต่อ")}}]},
            langrow]}
    else:
        bub["footer"] = {"type": "box", "layout": "vertical", "paddingAll": "10px", "contents": [langrow]}
    alt = (tr("เมนู DeepDistrict: ตารางเรียน ชั่วโมงคงเหลือ สรุปการเรียน", "DeepDistrict menu: schedule, hours left, lesson summary") if linked
           else tr("ยินดีต้อนรับสู่ DeepDistrict 🎉 ช่วยเลือกคอร์ส · ดูหมวดคอร์ส · สมัครเรียน · คุยกับเจ้าหน้าที่", "Welcome to DeepDistrict 🎉 Help me choose · Browse courses · Enrol · Talk to staff") if guide
           else tr("DeepDistrict: คอร์สแนะนำ · สมัครเรียน · คุยกับเจ้าหน้าที่", "DeepDistrict: courses · enrol · talk to staff"))
    return with_buttons(con, {"type": "flex", "altText": alt, "contents": bub}, linked, site)


def note_card(con, linked, site, icon, title, text, color="#1C3FAE", button=None):
    """A short message as a small card (connected, stopped …) with the tap buttons."""
    T = lambda t, **k: {"type": "text", "text": t, "wrap": True, **k}
    bub = {"type": "bubble", "size": "kilo",
           "body": {"type": "box", "layout": "vertical", "spacing": "sm", "paddingAll": "18px", "contents": [
               {"type": "box", "layout": "horizontal", "spacing": "md", "contents": [T(icon, size="xxl", flex=0), T(title, weight="bold", size="md", color=color, gravity="center")]},
               T(text, size="sm", color="#334155")]}}
    if button:
        bub["footer"] = {"type": "box", "layout": "vertical", "paddingAll": "10px", "contents": [
            {"type": "button", "style": "primary", "color": color, "height": "sm", "action": {"type": "message", "label": _lab(button[0]), "text": button[1]}}]}
    return with_buttons(con, {"type": "flex", "altText": (title + " — " + text)[:390], "contents": bub}, linked, site)


def last_stopped(con, src):
    """The learner/parent this LINE account was connected to before they typed "หยุด" (None if not)."""
    r = con.execute("SELECT user_id, action FROM line_consents WHERE line_user_id=? ORDER BY id DESC LIMIT 1", (src,)).fetchone()
    return r["user_id"] if r and r["action"] == "withdrawn" and _rec(con, "users", r["user_id"]) else None


HELP_EVERY = 7 * 86400
WELCOME = ("สวัสดีค่ะ ขอบคุณที่ติดต่อ DeepDistrict\n"
           "เราได้รับข้อความของท่านแล้ว เจ้าหน้าที่จะติดต่อกลับโดยเร็วที่สุดค่ะ\n\n"
           "ผู้ปกครองหรือนักเรียนของศูนย์ที่ต้องการรับสรุปผลการเรียนทาง LINE กรุณาพิมพ์ชื่อ-นามสกุลของนักเรียน "
           "เจ้าหน้าที่จะส่งข้อความให้ท่านกด \"ยินยอม\" เพียงครั้งเดียวค่ะ\n\n"
           "Thank you for contacting DeepDistrict. We have received your message and will reply shortly.\n"
           "To receive lesson summaries on LINE, please type the learner's full name; we will send you one message to confirm.")

def _guide_reply(con, text, site):
    try:
        import lineguide
        return lineguide.reply(con, text, site)
    except ImportError:
        return None


def _guide_fallback(con, text, site):
    try:
        import lineguide
        return lineguide.fallback(con, text, site)
    except ImportError:
        return None


def _lib_reply(con, text, site):
    try:
        import linelib
        return linelib.reply(con, text, site)
    except ImportError:
        return None


UNANSWERED = set()   # reply tokens of messages that got no real answer (only the welcome, or nothing)


def webhook(con, events, cfg, site=""):
    """Handle LINE events; returns replies to send: (token, text or a message dict)."""
    replies = []
    UNANSWERED.clear()                                 # r77.017: messages only the welcome answered — staff should reply
    now = time.time()
    con.execute("CREATE TABLE IF NOT EXISTS line_help (line_user_id TEXT PRIMARY KEY, at REAL NOT NULL)")

    def welcome_once(src):
        """The welcome for people not yet connected: at most once a week, so normal chats with staff stay quiet."""
        r = con.execute("SELECT at FROM line_help WHERE line_user_id=?", (src,)).fetchone()
        if r and now - r["at"] < HELP_EVERY:
            return None
        con.execute("INSERT INTO line_help (line_user_id, at) VALUES (?,?) ON CONFLICT(line_user_id) DO UPDATE SET at=excluded.at", (src, now))
        return chat_menu(con, False, site, sub=tr("ยินดีต้อนรับสู่ DeepDistrict 🎉 ยังไม่รู้จะเริ่มตรงไหน แตะ 🧭 ช่วยเลือกคอร์ส ได้เลย หรือพิมพ์คุยกับเจ้าหน้าที่ได้ทุกเมื่อ",
                                                    "Welcome to DeepDistrict 🎉 Not sure where to start? Tap 🧭 Help me choose, or type to chat with our staff any time."))
    def menu_once(src, every, sub):
        """The main menu, shown by itself at most once per `every` seconds for this person."""
        t = _auto_menu.get(src)
        if t and now - t < every:
            return None
        _auto_menu[src] = now
        ok = next((r["user_id"] for r in con.execute("SELECT user_id FROM line_users WHERE line_user_id=? ORDER BY linked_at", (src,)).fetchall()
                   if consent(con, r["user_id"])), None)
        return chat_menu(con, bool(ok), site, _name(con, ok) if ok else "", sub=sub)

    def _event(ev):
        token, src = ev.get("replyToken"), (ev.get("source") or {}).get("userId")
        if not src or (ev.get("source") or {}).get("type", "user") != "user":
            return                                     # groups and rooms are not people we link
        c = touch_contact(con, src, ev)
        if c["hidden"]:
            return                                     # hidden by the centre: no automatic replies at all
        if ev.get("type") == "unfollow" and src:          # blocked the account: stop, and record it
            for r in con.execute("SELECT user_id FROM line_users WHERE line_user_id=?", (src,)).fetchall():
                disconnect(con, r["user_id"], "blocked in LINE")
            con.execute("DELETE FROM line_pending WHERE line_user_id=?", (src,))
            return
        if ev.get("type") == "follow" and token:
            w = welcome_once(src)
            if w:
                replies.append((token, w))
        if ev.get("type") == "message" and (ev.get("message") or {}).get("type") == "sticker" and token and src:
            m = menu_once(src, STICKER_MENU_EVERY, tr("แตะปุ่มด้านล่างได้เลย ไม่ต้องพิมพ์ค่ะ 😊", "Just tap a button below — no typing needed 😊"))
            if m:                                      # r77.026: a sticker opens the menu (staff still see the chat)
                UNANSWERED.add(token)
                replies.append((token, m))
            return
        pb = ev.get("postback") or {}
        if ev.get("type") == "postback" and token and str(pb.get("data") or "").startswith("own "):
            pp = pb.get("params") or {}               # r77.049: the owner's date-and-time picker (move a lesson)
            when = str(pp.get("datetime") or "").replace("T", " ")
            try:
                import lineowner
                own = lineowner.reply(con, src, str(pb["data"])[4:] + " " + when, site, (c["display_name"] if c else "") or "") if when else None
            except Exception as ex:  # noqa: BLE001
                print("owner LINE error", repr(ex), file=sys.stderr)
                own = None
            if own:
                replies.append((token, own))
            return
        if ev.get("type") != "message" or (ev.get("message") or {}).get("type") != "text" or not token or not src:
            return
        text = (ev["message"].get("text") or "").strip()
        low = text.lower()
        try:                                         # r77.046: Super User / owner LINE — its own words first
            import lineowner
            own = lineowner.reply(con, src, text, site, (c["display_name"] if c else "") or "")
        except Exception as ex:  # noqa: BLE001
            print("owner LINE error", repr(ex), file=sys.stderr)
            own = None
        if own:
            replies.append((token, own))
            return
        rows = con.execute("SELECT user_id FROM line_users WHERE line_user_id=? ORDER BY linked_at", (src,)).fetchall()
        mine = [r["user_id"] for r in rows if consent(con, r["user_id"])]      # everyone this LINE follows (agreed)
        linked = next((r for r in rows if r["user_id"] in mine), rows[0] if rows else None)
        to = "en" if low in LANG_EN_WORDS else "th" if low in LANG_TH_WORDS else ("th" if cur_lang() == "en" else "en") if low in LANG_TOGGLE else ""
        if to:                                       # Thai or English, any time: the replies and the menu follow
            set_lang(con, src, to)
            use_lang(to)
            _menu_jobs.append((src, to))
            ok = bool(linked and consent(con, linked["user_id"]))
            replies.append((token, chat_menu(con, ok, site, _name(con, linked["user_id"]) if ok else "",
                                             sub=tr("เปลี่ยนเป็นภาษาไทยแล้วค่ะ ✓ เมนูด้านล่างก็เปลี่ยนตาม · แตะ 🌐 เพื่อเปลี่ยนได้ทุกเมื่อ",
                                                    "Now in English ✓ The menu below changes too · tap 🌐 to switch any time"))))
            return
        if not linked and not (text.isdigit() and len(text) == 6):
            remember_suggestion(con, src, text, c["display_name"] or "")
        pend = con.execute("SELECT user_id FROM line_pending WHERE line_user_id=? AND at > ?", (src, now - PENDING_SECS)).fetchone()
        if text.isdigit() and len(text) == 6:
            t = _tries.get(src)
            hr = time.strftime("%Y%m%d%H", time.gmtime(now))
            miss = _kv(con, "lineCodeMisses", {}) or {}
            site_busy = int(miss.get(hr) or 0) >= 30         # r77.042: 30 wrong codes an hour for the whole site, kept across restarts
            if (t and now - t[1] < 3600 and t[0] >= 5) or site_busy:      # no guessing other people's codes
                replies.append((token, note_card(con, False, site, "⏳", tr("ลองหลายครั้งเกินไป", "Too many tries"), tr("กรุณารอ 1 ชั่วโมง แล้วขอรหัสใหม่จากเจ้าหน้าที่ค่ะ", "Too many wrong codes — please wait an hour, then ask our staff for a new one."), "#DC2626", (tr("💬 คุยกับเจ้าหน้าที่", "💬 Talk to staff"), wd("ติดต่อเจ้าหน้าที่")))))
                return
            r = con.execute("SELECT user_id FROM line_codes WHERE code=? AND expires > ?", (text, now)).fetchone()
            u = _rec(con, "users", r["user_id"]) if r else None
            if not u:
                _tries[src] = [(t[0] + 1) if t and now - t[1] < 3600 else 1, t[1] if t and now - t[1] < 3600 else now]
                _set_kv(con, "lineCodeMisses", {hr: int(miss.get(hr) or 0) + 1})
                replies.append((token, note_card(con, False, site, "⚠️", tr("รหัสไม่ถูกต้อง", "Code not valid"), tr("รหัสผิดหรือหมดอายุแล้ว ลองพิมพ์ใหม่ หรือขอรหัสใหม่จากเจ้าหน้าที่ค่ะ", "The code is wrong or has expired. Type it again, or ask our staff for a new one."), "#DC2626", (tr("💬 ขอรหัสใหม่", "💬 Ask for a new code"), wd("ติดต่อเจ้าหน้าที่")))))
            elif u.get("role") == "student" and (_age(u) is not None and _age(u) < 10):
                replies.append((token, note_card(con, False, site, "👨‍👩‍👧", tr("ให้ผู้ปกครองเชื่อมแทน", "A parent connects instead"), tr("นักเรียนอายุต่ำกว่า 10 ปี ขอให้ผู้ปกครองเป็นผู้เชื่อม LINE นะคะ 🙏", "For learners under 10, a parent connects LINE instead 🙏"), "#7C3AED", (tr("🔗 วิธีเชื่อม", "🔗 How to connect"), wd("เชื่อมต่อ")))))
            else:
                add_pending(con, src, u["id"], now)
                con.execute("DELETE FROM line_codes WHERE code=?", (text,))
                replies.append((token, consent_card(con, u["id"], site)))
        elif low in YES and (pend or (linked and not consent(con, linked["user_id"]))):
            uids = (pending_all(con, src) if pend else []) or [linked["user_id"]]
            for uid in uids:
                con.execute("INSERT INTO line_users (user_id, line_user_id, linked_at) VALUES (?,?,?) ON CONFLICT(user_id) DO UPDATE SET line_user_id=excluded.line_user_id, linked_at=excluded.linked_at",
                            (uid, src, datetime.now(timezone.utc).isoformat(timespec="seconds")))
                consent_log(con, uid, "given", "LINE chat", src)
            clear_pending(con, src)
            names = ", ".join(_name(con, x) for x in uids)
            replies.append((token, [note_card(con, True, site, "✅", tr("เชื่อมต่อเรียบร้อยแล้ว", "Connected"), tr(f"เชื่อมกับ {names} แล้ว ขอบคุณค่ะ สรุปผลการเรียนและการแจ้งเตือนจะส่งมาที่แชทนี้", f"Connected to {names} — thank you. Lesson summaries and reminders will arrive in this chat."), "#059669"),
                                   chat_menu(con, True, site)]))
        elif low in NO and pend:
            clear_pending(con, src)
            replies.append((token, note_card(con, False, site, "👌", tr("ไม่เป็นไรค่ะ", "No problem"), tr("ยังไม่ได้เชื่อม และจะไม่ส่งข่าวการเรียนมาที่นี่ เปลี่ยนใจเมื่อไรแตะปุ่มด้านล่างได้เลย", "Not connected — no lesson news will be sent here. Tap below if you change your mind."), "#64748B", (tr("🔗 เชื่อมภายหลัง", "🔗 Connect later"), wd("เชื่อมต่อ")))))
        elif low in SETTINGS_WORDS:
            ok = linked if linked and consent(con, linked["user_id"]) else None
            replies.append((token, settings_card(con, ok, site)))
        elif low in STOP and linked:
            replies.append((token, stop_confirm(con, linked, site)))
        elif low in STOP_SURE and linked:
            for r in con.execute("SELECT user_id FROM line_users WHERE line_user_id=?", (src,)).fetchall():   # everyone on this LINE stops
                disconnect(con, r["user_id"], "LINE chat")
            replies.append((token, note_card(con, False, site, "⏸", tr("หยุดส่งข้อความแล้ว", "Messages stopped"), tr("ยกเลิกการเชื่อมเรียบร้อย จะไม่มีข่าวการเรียนส่งมาอีก ถ้าต้องการรับอีก แตะปุ่มด้านล่างได้ทุกเมื่อ", "Disconnected — no more lesson news. Tap below to connect again any time."), "#64748B", (tr("🔄 เชื่อมอีกครั้ง", "🔄 Connect again"), tr("เชื่อมอีกครั้ง", "reconnect")))))
        elif low in RECONNECT_WORDS and not linked and last_stopped(con, src):
            uid = last_stopped(con, src)
            add_pending(con, src, uid, now)
            replies.append((token, consent_card(con, uid, site)))
        elif low in LINK_HOW_WORDS and not linked:
            replies.append((token, note_card(con, False, site, "🔗", tr("เชื่อมข้อมูลนักเรียน", "Connect the learner"), tr(*LINK_HOW))))
        elif linked and consent(con, linked["user_id"]) and low in SCHED_WORDS:
            replies.append((token, info_card(con, mine, "schedule", site)))
        elif linked and consent(con, linked["user_id"]) and low in HOURS_WORDS:
            replies.append((token, info_card(con, mine, "hours", site)))
        elif linked and consent(con, linked["user_id"]) and low in SUM_WORDS:
            replies.append((token, with_buttons(con, last_summary(con, mine, site), True, site)))
        elif is_greeting(low):                                                  # r77.026: สวัสดี / hi → the menu at once
            _auto_menu[src] = now
            ok = bool(linked and consent(con, linked["user_id"]))
            replies.append((token, chat_menu(con, ok, site, _name(con, linked["user_id"]) if ok else "",
                                             sub=tr("สวัสดีค่ะ 😊 แตะเลือกได้เลย ไม่ต้องพิมพ์ หรือพิมพ์คุยกับเจ้าหน้าที่ได้ทุกเมื่อ",
                                                    "Hello 😊 Just tap — no typing needed. Or type to chat with our staff any time."))))
        elif low in STAFF_WORDS:
            replies.append((token, note_card(con, bool(linked and consent(con, linked["user_id"])), site, "💬", tr("เจ้าหน้าที่พร้อมตอบค่ะ", "Our staff will answer"), tr(*STAFF_TEXT), "#7C3AED")))
        elif (en := linekit.enrol_reply(con, text, site, src)):                # "สมัครเรียน [CODE]": a personal form link
            replies.append((token, with_buttons(con, en, bool(linked), site) if isinstance(en, dict) else en))
        elif (found := linekit.search_reply(con, text, site)):              # r77.014: "ค้นหา IELTS" — matching course cards + the same search on the web
            replies.append((token, linekit.personalize(con, found, src)))
        elif (gd := _guide_reply(con, text, site)):                           # r77.024: 🧭 แนะนำ — paths, tests, recommended articles
            replies.append((token, gd))
        elif (lib := _lib_reply(con, text, site)):                            # a saved menu or card set by its word
            replies.append((token, linekit.personalize(con, lib, src)))
        elif (text.startswith("สนใจ") or low.startswith("interested in")) and len(text) < 200:      # a course button of a special menu or a course card
            replies.append((token, linekit.personalize(con, linekit.interest_reply(con, text, site) or note_card(con, bool(linked), site, "🙏", tr("ขอบคุณที่สนใจค่ะ", "Thank you for your interest"), tr(*COURSE), "#059669", (tr("📝 สมัครเรียน", "📝 Enrol"), wd("สมัครเรียน"))), src)))
        elif (kit := linekit.chat_reply(con, text, site)):   # course cards and quick replies (free replies)
            replies.append((token, linekit.personalize(con, kit, src)))
        elif (fb := _guide_fallback(con, text, site)):                        # r77.044: a special-menu word no course set answers
            replies.append((token, linekit.personalize(con, fb, src)))
        elif not linked and (low in SCHED_WORDS or low in HOURS_WORDS or low in SUM_WORDS):
            replies.append((token, note_card(con, False, site, "🔗", tr("ยังไม่ได้เชื่อมข้อมูลนักเรียน", "Not connected yet"), tr(*NOT_LINKED), "#D97706", (tr("🔗 วิธีเชื่อม", "🔗 How to connect"), wd("เชื่อมต่อ")))))
        elif linked and not consent(con, linked["user_id"]):
            replies.append((token, consent_card(con, linked["user_id"], site)))
        elif low in HELP_WORDS:
            ok = bool(linked and consent(con, linked["user_id"]))
            replies.append((token, chat_menu(con, ok, site, _name(con, linked["user_id"]) if ok else "")))
        else:
            if token:
                UNANSWERED.add(token)           # staff still get it and answer in the LINE OA chat
            w = welcome_once(src) if not linked else None
            if w:
                _auto_menu[src] = now
            else:                                # r77.026: now and then, the menu by itself, so nobody has to type "เมนู"
                w = menu_once(src, AUTO_MENU_EVERY, tr("ส่งข้อความถึงเจ้าหน้าที่แล้วค่ะ จะตอบกลับเร็ว ๆ นี้ · ระหว่างนี้แตะเมนูด้านล่างได้เลย ไม่ต้องพิมพ์",
                                                       "Your message is with our staff — they'll reply soon · Meanwhile, just tap the menu below"))
            if w:
                replies.append((token, w))

    for ev in events:
        tok = use_lang(lang_of(con, (ev.get("source") or {}).get("userId")))
        try:
            _event(ev)
        finally:
            reset_lang(tok)
    return replies



# ---------------------------------------------------------------- r77.014: messages waiting for an admin
def held_list(con):
    out = []
    for r in con.execute("SELECT id, at, user_id, event, text_th, text_en, email, line FROM notifications WHERE email LIKE 'held:%' OR line LIKE 'held:%' ORDER BY at DESC LIMIT 200"):
        u = _rec(con, "users", r["user_id"]) or {}
        out.append({"id": r["id"], "at": r["at"], "userId": r["user_id"], "name": u.get("name") or "", "nick": u.get("nick") or "", "role": u.get("role") or "",
                    "event": r["event"], "text_th": r["text_th"], "text_en": r["text_en"],
                    "email": r["email"][5:] if r["email"].startswith("held:") else r["email"], "line": r["line"][5:] if r["line"].startswith("held:") else r["line"]})
    return out


def held_decide(con, nid, send, text_th=None, text_en=None):
    """send=True: the message goes out on the channels it was meant for (and shows in the person's inbox);
    send=False: it is kept as a record but never sent or shown. Returns True when something changed."""
    r = con.execute("SELECT email, line FROM notifications WHERE id=?", (nid,)).fetchone()
    if not r or not (r["email"].startswith("held:") or r["line"].startswith("held:")):
        return False
    if send:
        em, ln = (x[5:] if x.startswith("held:") else x for x in (r["email"], r["line"]))
        if text_th is not None:
            con.execute("UPDATE notifications SET text_th=? WHERE id=?", (str(text_th)[:4000], nid))
        if text_en is not None:
            con.execute("UPDATE notifications SET text_en=? WHERE id=?", (str(text_en)[:4000], nid))
    else:
        em = ln = "skipped"
    con.execute("UPDATE notifications SET email=?, line=? WHERE id=?", (em, ln, nid))
    return True
