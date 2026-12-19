#!/usr/bin/env python3
"""DeepDistrict back-office server.

One small WSGI application, Python standard library only:
  * serves the public website and the back office (static files)
  * JSON API under /api/ with sign-in for admins, teachers, students and parents
  * stores data in SQLite (server/data/deepdistrict.db) and keeps daily backups

Run locally:   python3 server/app.py            -> http://localhost:8000
On your LAN:   python3 server/app.py --lan      -> other devices use http://<this-pc-ip>:8000
Hosting:       any WSGI host (e.g. PythonAnywhere) -> see server/wsgi.py and server/DEPLOY.md
"""

import hashlib
import hmac
import json
import re
import mimetypes
import webbrowser
import os
import secrets
import base64
import binascii
import shutil
import smtplib
import ssl
from email.message import EmailMessage
import sqlite3
import sys
import threading
import time
from datetime import datetime, timedelta, timezone
from http.cookies import SimpleCookie
from pathlib import Path
from socketserver import ThreadingMixIn
from urllib.parse import parse_qs
from wsgiref.simple_server import WSGIRequestHandler, WSGIServer, make_server

sys.path.insert(0, str(Path(__file__).resolve().parent))
import notify  # noqa: E402
import linelib  # noqa: E402  (saved LINE menus and card sets, since 6.5 r74)
import linechat  # noqa: E402  (LINE chat history + staff replies, since 6.5 r78)
import staffalert  # noqa: E402  (r77.017: tell staff when someone on LINE needs a person)
import popups  # noqa: E402
import learning  # noqa: E402  (AI news blog + SAT / IELTS exams)
import gcal  # noqa: E402  (direct Google Calendar update)
import xlsx  # noqa: E402  (Excel files, standard library only)
import access  # noqa: E402  (menu & permissions by role)
import history  # noqa: E402  (every version and every removed row is kept)
import signup  # noqa: E402  (self sign-up, approved by an admin)
import linekit  # noqa: E402  (LINE course cards, quick replies, enrolment form)
import example_data  # noqa: E402  (5 example learners, tagged)
import pdpa  # noqa: E402  (r77.042: a person's own data, for a PDPA access request)
import lineowner  # noqa: E402  (r77.046: Super User / owner LINE)

VERSION = (Path(__file__).resolve().parent.parent / "VERSION").read_text(encoding="utf-8").strip() if (Path(__file__).resolve().parent.parent / "VERSION").exists() else "dev"

ROOT = Path(__file__).resolve().parent.parent          # deepdistrict-web/
DATA_DIR = Path(os.environ.get("DD_DATA_DIR", Path(__file__).resolve().parent / "data"))
DB_PATH = Path(os.environ.get("DD_DB", DATA_DIR / "deepdistrict.db"))
BACKUP_DIR = DATA_DIR / "backups"
# a second copy outside the website folder, so replacing the folder with a new version can never lose data
SAFE_DIR = Path(os.environ.get("DD_SAFE_DIR", Path.home() / "DeepDistrict Backups"))   # outside the program folder
OLD_SAFE_DIR = Path.home() / "deepdistrict-safe-copies"                                     # used before 6.5 r32 (still listed)
_last_copy = {"at": 0.0, "src": 0.0, "where": ""}
SESSION_HOURS = 12        # learners and parents
STAFF_IDLE_HOURS = 3      # admins and teachers: signed out after 3 hours without using the back office (6.5 r45)
RUN_SINCE = 0.0           # when this version first started: staff sign in again after every website update
BOOT = 0.0   # set by main() (start.bat on this computer): staff then sign in again after every start; on a host it stays 0
PBKDF2_ROUNDS = 600_000          # OWASP 2023 level for PBKDF2-HMAC-SHA256; older hashes are upgraded at sign-in
COLLECTIONS = ("users", "enrolments", "sessions", "payments", "requests")
KV_KEYS = ("org", "courseOverrides", "customCourses", "prepCatalog", "pathways")   # prepCatalog/pathways: None = website defaults
STATIC_DIRS = ("assets", "pages", "admin")
STAFF = ("admin", "teacher")
MAX_BODY = 15 * 1024 * 1024
RESTORE_MAX = 120 * 1024 * 1024        # a whole backup file (admin only)
OPEN_POSTS = ("login", "forgot", "reset", "setup", "logout", "consent", "signup", "enrol")

DEFAULT_ORG = {"name": "DeepDistrict.si", "address": "Bangkok, Thailand", "email": "info@deepdistrict.si", "phone": "",
               "taxId": "", "currency": "THB", "rate": 800, "lowHours": 2, "noShowCounts": True, "teachersApprove": False}

class ServerBusy(Exception):
    """the site lock stayed taken too long: answer "busy, try again" instead of hanging (Cloudflare 524)"""


class TimedLock:
    """r77.023: the one lock around the database work. Waits at most WAIT seconds, never for ever; re-entrant;
    work that keeps it longer than SLOW seconds is written to the error log (PythonAnywhere: Web tab → Error log)."""
    WAIT, SLOW = 20, 4

    def __init__(self):
        self._l = threading.RLock()
        self._t = threading.local()
        self.since, self.who = 0.0, ""

    def acquire(self, blocking=True, timeout=-1):
        ok = self._l.acquire(blocking, timeout)
        if ok:
            d = getattr(self._t, "d", 0)
            if d == 0:
                self.since, self.who = time.time(), getattr(_req, "path", "") or threading.current_thread().name
            self._t.d = d + 1
        return ok

    def release(self):
        d = self._t.d = getattr(self._t, "d", 1) - 1
        if d == 0:
            held = time.time() - self.since
            if held > self.SLOW:
                print(f"SLOW LOCK {held:.1f}s by {self.who}", file=sys.stderr)
        self._l.release()

    def __enter__(self):
        if not self.acquire(True, self.WAIT):
            print(f"LOCK BUSY: waited {self.WAIT}s; held {time.time() - self.since:.0f}s by {self.who} "
                  f"(waiting: {getattr(_req, 'path', '') or threading.current_thread().name})", file=sys.stderr)
            raise ServerBusy()
        return self

    def __exit__(self, *exc):
        self.release()
        return False


_req = threading.local()        # per request: which API path (for the slow-lock log)
_lock = TimedLock()
_hash_slots = threading.BoundedSemaphore(4)   # password checks run OUTSIDE _lock, at most 4 at once: many sign-ins never slow the site
_login_fail = {}   # key -> [count, first_ts]


# ---------------------------------------------------------------- database
def db():
    con = sqlite3.connect(DB_PATH, timeout=10)
    con.row_factory = sqlite3.Row
    con.execute("PRAGMA journal_mode=WAL")
    con.execute("PRAGMA foreign_keys=ON")
    return con


def recover_if_missing():
    """A new install of the code with no database yet: bring back the newest safe copy, if there is one."""
    if DB_PATH.exists() or os.environ.get("DD_NO_RECOVER") == "1":
        return
    copies = sorted(SAFE_DIR.glob("deepdistrict-*.db")) if SAFE_DIR.is_dir() and "DD_DATA_DIR" not in os.environ else []
    if copies:
        DATA_DIR.mkdir(parents=True, exist_ok=True)
        shutil.copy2(copies[-1], DB_PATH)
        print(f"No database in {DATA_DIR} — restored the newest safe copy {copies[-1]}")


def init_db():
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    recover_if_missing()
    with db() as con:
        con.executescript("""
        CREATE TABLE IF NOT EXISTS records (col TEXT NOT NULL, id TEXT NOT NULL, data TEXT NOT NULL,
                                            updated_at TEXT NOT NULL, updated_by TEXT, PRIMARY KEY (col, id));
        CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY, value TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS credentials (user_id TEXT PRIMARY KEY, salt TEXT NOT NULL, hash TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS auth_sessions (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, expires REAL NOT NULL);
        CREATE TABLE IF NOT EXISTS pw_resets (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, expires REAL NOT NULL);
        CREATE TABLE IF NOT EXISTS audit (at TEXT NOT NULL, user_id TEXT, user_name TEXT, text TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS consent_log (ref TEXT NOT NULL, at TEXT NOT NULL, received TEXT NOT NULL, version INTEGER, choices TEXT NOT NULL, page TEXT);
        """)
        history.prepare(con)
        if "rounds" not in [c[1] for c in con.execute("PRAGMA table_info(credentials)")]:
            con.execute("ALTER TABLE credentials ADD COLUMN rounds INTEGER")     # NULL = the old 200,000
        if "created" not in [c[1] for c in con.execute("PRAGMA table_info(auth_sessions)")]:
            con.execute("ALTER TABLE auth_sessions ADD COLUMN created REAL")     # sign-in time (NULL = before r45: sign in again)
        global RUN_SINCE
        run = get_kv(con, "runVersion", {}) or {}
        if run.get("version") != VERSION:                 # a new version was installed: staff sign in again
            run = {"version": VERSION, "since": time.time()}
            set_kv(con, "runVersion", run)
        RUN_SINCE = float(run.get("since") or 0)
        notify.init(con)
        signup.init(con)
        pdpa.init(con)
        linekit.init(con)
        staffalert.init(con)
        lineowner.load(con)                               # r77.046: which LINEs keep the owner menu
        lineowner.WRITE, lineowner.AUDIT = apply_sync, audit
        learning.init(con)
        history.init(con)          # last, so every table gets its keep-forever triggers
        if os.environ.get("DD_SEED", "1") != "0":
            example_data.seed(con, put_rec, get_kv, set_kv, now_iso)
            import_on_start(con)


def now_iso():
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def load_col(con, col):
    return [json.loads(r["data"]) for r in con.execute("SELECT data FROM records WHERE col=? AND archived=0", (col,))]


def get_rec(con, col, rid):
    r = con.execute("SELECT data FROM records WHERE col=? AND id=? AND archived=0", (col, rid)).fetchone()
    return json.loads(r["data"]) if r else None


def put_rec(con, col, rec, by):
    con.execute("INSERT INTO records (col, id, data, updated_at, updated_by, archived) VALUES (?,?,?,?,?,0) "
                "ON CONFLICT(col, id) DO UPDATE SET data=excluded.data, updated_at=excluded.updated_at, updated_by=excluded.updated_by, archived=0",
                (col, rec["id"], json.dumps(rec, ensure_ascii=False), now_iso(), by))


def del_rec(con, col, rid, by=None):
    """Never removes anything: the record is archived (hidden) and can be restored by an admin."""
    con.execute("UPDATE records SET archived=1, updated_at=?, updated_by=? WHERE col=? AND id=?", (now_iso(), by, col, rid))


def get_kv(con, key, default):
    r = con.execute("SELECT value FROM kv WHERE key=?", (key,)).fetchone()
    return json.loads(r["value"]) if r else default


def set_kv(con, key, value):
    con.execute("INSERT INTO kv (key, value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
                (key, json.dumps(value, ensure_ascii=False)))


def audit(con, user, text):
    con.execute("INSERT INTO audit (at, user_id, user_name, text) VALUES (?,?,?,?)",
                (now_iso(), user and user["id"], user and user.get("name"), str(text)[:500]))


CLOUD_NAMES = ("My Drive", "ไดรฟ์ของฉัน", "Mi unidad")   # the Google Drive for Desktop folder in English / Thai Windows


def cloud_candidates():
    """Google Drive / OneDrive folders on this computer: the desktop apps upload whatever is put in them.
    Only these folders can be chosen for the automatic copy (never any other path)."""
    out, home = [], Path.home()
    drives = [Path(f"{c}:/") for c in "DEFGHIJKLMNOPQRSTUVWXYZ"] if os.name == "nt" else []
    for base in drives + [home, home / "Google Drive", home / "GoogleDrive"]:
        for n in CLOUD_NAMES:
            try:
                if (base / n).is_dir():
                    out.append({"kind": "Google Drive", "path": str(base / n)})
            except OSError:
                pass
    for od in [os.environ.get("OneDrive"), os.environ.get("OneDriveConsumer"), str(home / "OneDrive")]:
        try:
            if od and Path(od).is_dir() and not any(x["path"] == od for x in out):
                out.append({"kind": "OneDrive", "path": od})
        except OSError:
            pass
    return out


def cloud_dir(con=None):
    """the chosen cloud folder's  DeepDistrict Backups  sub-folder, or None"""
    try:
        if con is None:
            with closing_db() as c:
                cfg = get_kv(c, "backupCloud", {})
        else:
            cfg = get_kv(con, "backupCloud", {})
    except sqlite3.Error:
        return None
    p = cfg.get("path") if cfg.get("enabled") else None
    if not p or not any(x["path"] == p for x in cloud_candidates()):
        return None
    return Path(p) / "DeepDistrict Backups"


class closing_db:
    def __enter__(self):
        self.c = sqlite3.connect(DB_PATH, timeout=10); self.c.row_factory = sqlite3.Row
        return self.c

    def __exit__(self, *a):
        self.c.close()


def readable_data(con):
    """the centre's data as plain JSON: people, courses, lessons, payments, requests and course settings.
    Password hashes and API keys are left out, so this copy is safe to keep in a cloud folder."""
    org = dict(get_kv(con, "org", DEFAULT_ORG))
    for k in list(org):
        if any(w in k.lower() for w in ("pass", "secret", "token", "key")):
            org.pop(k)
    data = {"v": 1, "exportedAt": now_iso(), "org": org,
            "courseOverrides": get_kv(con, "courseOverrides", {}), "customCourses": get_kv(con, "customCourses", [])}
    for col in COLLECTIONS:
        data[col] = load_col(con, col)
    return data


SHEETS = (("users", "Students & parents", ("id", "role", "name", "nick")), ("enrolments", "Courses", ("id", "studentId", "courseCode")),
          ("sessions", "Lessons", ("id", "enrolmentId", "date", "start", "hours", "status")), ("payments", "Payments", ("id", "enrolmentId", "date", "amount")),
          ("requests", "Requests", ("id",)))


def write_xlsx(con, target):
    """one Excel file, one tab per kind of record (in use only), names added next to the ids so it reads on its own"""
    data = readable_data(con)
    users = {u["id"]: u for u in data["users"]}
    enrs = {e["id"]: e for e in data["enrolments"]}
    def nm(uid):
        u = users.get(uid) or {}
        return u.get("name", "")
    for e in data["enrolments"]:
        e.setdefault("studentName", nm(e.get("studentId"))); e.setdefault("teacherName", nm(e.get("teacherId")))
    for r in data["sessions"] + data["payments"]:
        e = enrs.get(r.get("enrolmentId")) or {}
        r.setdefault("studentName", nm(e.get("studentId"))); r.setdefault("courseCode", e.get("courseCode", ""))
    data["sessions"].sort(key=lambda r: (r.get("date") or "", r.get("start") or ""))
    data["payments"].sort(key=lambda r: r.get("date") or "")
    sheets = []
    for col, title, first in SHEETS:
        rows = data[col]
        if col == "users":
            for u in rows:
                u.pop("password", None)
        sheets.append((title, xlsx.table(rows, first + ("studentName", "courseCode", "teacherName"))))
    tmp = target.with_name("." + target.name + ".tmp")
    xlsx.write(str(tmp), sheets)
    os.replace(tmp, target)
    return target


def daily_readable(folder):
    """today's  deepdistrict-YYYY-MM-DD.xlsx  and  .json  (readable copies) — once a day, 30 days + the 1st of each month"""
    day = f"{datetime.now():%Y-%m-%d}"
    x, j = folder / f"deepdistrict-{day}.xlsx", folder / f"deepdistrict-{day}.json"
    if x.exists() and j.exists():
        return
    folder.mkdir(parents=True, exist_ok=True)
    with closing_db() as con:
        if not x.exists():
            write_xlsx(con, x)
        if not j.exists():
            tmp = j.with_name("." + j.name + ".tmp")
            tmp.write_text(json.dumps(readable_data(con), ensure_ascii=False, indent=1), encoding="utf-8")
            os.replace(tmp, j)
    for ext in ("xlsx", "json"):
        prune(folder, ext)


def to_cloud(files):
    """put copies in the chosen Google Drive / OneDrive folder; its desktop app uploads them"""
    cd = cloud_dir()
    if not cd:
        return 0
    cd.mkdir(parents=True, exist_ok=True)
    n = 0
    for f in files:
        if f.exists():
            tmp = cd / ("." + f.name + ".tmp")
            shutil.copy2(f, tmp); os.replace(tmp, cd / f.name); n += 1
    for ext in ("db", "xlsx", "json"):
        for old in sorted(cd.glob(f"deepdistrict-????-??-??.{ext}"))[:-30]:
            if not old.stem.endswith("-01"):
                old.unlink()
    _last_copy["cloud"] = time.time()
    return n


def copy_db(target):
    """A checked copy of the database: written to a temporary file with SQLite's online backup (safe while the
    program runs, takes well under a second), checked (integrity + the same number of records), then renamed into
    place, so a half-written copy never replaces a good one. Reads the database only."""
    target.parent.mkdir(parents=True, exist_ok=True)
    tmp = target.with_name(f".{target.name}.{secrets.token_hex(3)}.tmp")
    try:
        src = sqlite3.connect(DB_PATH); dst = sqlite3.connect(tmp)
        with dst:
            src.backup(dst)
        dst.execute("PRAGMA journal_mode=DELETE")     # one self-contained file (no -wal / -shm next to the copy)
        n_src = src.execute("SELECT COUNT(*) FROM records").fetchone()[0]
        ok = dst.execute("PRAGMA quick_check").fetchone()[0] == "ok"
        n_dst = dst.execute("SELECT COUNT(*) FROM records").fetchone()[0]
        src.close(); dst.close()
        if not ok or n_src != n_dst:
            raise OSError("the copy did not check out")
        os.replace(tmp, target)
    finally:
        if tmp.exists():
            tmp.unlink()
    return target


def backup_folders():
    if not BOOT and "DD_DATA_DIR" not in os.environ:   # on a host (PythonAnywhere free: 512 MB disk): one folder only
        return [SAFE_DIR]
    return [BACKUP_DIR] + ([SAFE_DIR] if "DD_DATA_DIR" not in os.environ or "DD_SAFE_DIR" in os.environ else [])


def prune(folder, ext):
    """old daily copies: on this computer keep 30 days + the 1st of every month for good; on a host (small disk)
    keep 7 days + the last 3 firsts of the month"""
    days = sorted(folder.glob(f"deepdistrict-????-??-??.{ext}"))
    keep_days, keep_months = (30, None) if BOOT or "DD_DATA_DIR" in os.environ else (7, 3)
    firsts = [f for f in days if f.stem.endswith("-01")]
    for old in days[:-keep_days]:
        if not old.stem.endswith("-01") or (keep_months and old in firsts[:-keep_months]):
            old.unlink()


def db_changed_at():
    return max((q.stat().st_mtime for q in (DB_PATH, Path(str(DB_PATH) + "-wal")) if q.exists()), default=0.0)


def daily_backup():
    """Copy the database once per day, in server/data/backups and in DeepDistrict Backups outside the program
    folder (DD_SAFE_DIR). Keep the last 30 days and the 1st of every month."""
    if not DB_PATH.exists():
        return
    for folder in backup_folders():
        try:
            target = folder / f"deepdistrict-{datetime.now():%Y-%m-%d}.db"
            if target.exists():
                continue
            copy_db(target)
            prune(folder, "db")
        except (OSError, sqlite3.Error) as e:         # a read-only home folder must not stop the site
            print("backup copy skipped:", folder, e, file=sys.stderr)
    safe = backup_folders()[-1]
    try:
        daily_readable(safe)
        day = f"{datetime.now():%Y-%m-%d}"
        cd = cloud_dir()
        if cd and not (cd / f"deepdistrict-{day}.xlsx").exists():
            to_cloud([safe / f"deepdistrict-{day}.{x}" for x in ("db", "xlsx", "json")])
    except (OSError, sqlite3.Error, ValueError) as e:
        print("readable copy skipped:", e, file=sys.stderr)


def latest_backup(force=False):
    """Every few minutes while the program runs: if anything changed since the last copy, refresh
    deepdistrict-latest.db in each backup folder, so at most a few minutes of work could ever be lost."""
    if not DB_PATH.exists():
        return
    changed = db_changed_at()
    if not force and changed <= _last_copy["src"]:
        return
    done = []
    for folder in backup_folders():
        try:
            copy_db(folder / "deepdistrict-latest.db")
            done.append(str(folder))
        except (OSError, sqlite3.Error) as e:
            print("latest copy skipped:", folder, e, file=sys.stderr)
    if done:
        _last_copy.update(at=time.time(), src=changed, where=done[-1])
        try:
            to_cloud([Path(done[-1]) / "deepdistrict-latest.db"])
        except OSError as e:
            print("cloud copy skipped:", e, file=sys.stderr)


def backup_info():
    """when the newest copy outside the program folder was made (for the Home page)"""
    cd = cloud_dir()
    best = 0.0
    for folder in backup_folders():
        for f in (folder.glob("*.db") if folder.is_dir() else []):
            try:
                best = max(best, f.stat().st_mtime)
            except OSError:
                pass
    cloud = None
    if cd:
        kind = next((x["kind"] for x in cloud_candidates() if str(cd).startswith(x["path"])), "cloud")
        cloud = {"kind": kind, "folder": str(cd)}
    return {"at": datetime.fromtimestamp(best).isoformat(timespec="minutes") if best else "", "folder": str(backup_folders()[-1]), "cloud": cloud}


# ---------------------------------------------------------------- passwords & sessions
# Passwords of every role (admin, teacher, student, parent) are never stored: only a salted
# PBKDF2-HMAC-SHA256 hash (random 128-bit salt per password). Nobody, not even an admin, can read them back.
def hash_pw(password, salt=None, rounds=PBKDF2_ROUNDS):
    salt = salt or secrets.token_hex(16)
    h = hashlib.pbkdf2_hmac("sha256", password.encode(), salt.encode(), rounds).hex()
    return salt, h


def set_password(con, uid, password, sign_out=True):
    salt, h = hash_pw(password)
    con.execute("INSERT INTO credentials (user_id, salt, hash, rounds) VALUES (?,?,?,?) "
                "ON CONFLICT(user_id) DO UPDATE SET salt=excluded.salt, hash=excluded.hash, rounds=excluded.rounds", (uid, salt, h, PBKDF2_ROUNDS))
    if sign_out:
        con.execute("DELETE FROM auth_sessions WHERE user_id=?", (uid,))   # sign out everywhere


RESET_FILE = DATA_DIR / "password-reset.json"


def apply_password_reset():
    """The owner's "forgot the website admin password" (DeepDistrict.bat menu 10): their PythonAnywhere token wrote
    server/data/password-reset.json with a salted hash only (never the password). Used once, only within 15 minutes,
    only for a staff account, then deleted; the account is signed out everywhere and the audit log notes it."""
    if not RESET_FILE.exists():
        return
    try:
        req = json.loads(RESET_FILE.read_text(encoding="utf-8"))
        fresh = time.time() - RESET_FILE.stat().st_mtime < 900
    except (OSError, ValueError):
        req, fresh = {}, False
    try:
        RESET_FILE.unlink()
    except OSError:
        return
    if not fresh or not isinstance(req, dict) or not all(isinstance(req.get(k), str) and req.get(k) for k in ("email", "salt", "hash")):
        print("password reset request ignored (old or incomplete)", file=sys.stderr)
        return
    email = req["email"].strip().lower()
    rounds = req.get("rounds") if isinstance(req.get("rounds"), int) and req.get("rounds") >= 200_000 else PBKDF2_ROUNDS
    with _lock, db() as con:
        u = next((x for x in load_col(con, "users") if (x.get("email") or "").lower() == email
                  and x.get("role") in ("admin", "teacher") and x.get("active", True) is not False), None)
        if not u:
            print("password reset request ignored (no such staff account)", file=sys.stderr)
            return
        con.execute("INSERT INTO credentials (user_id, salt, hash, rounds) VALUES (?,?,?,?) "
                    "ON CONFLICT(user_id) DO UPDATE SET salt=excluded.salt, hash=excluded.hash, rounds=excluded.rounds",
                    (u["id"], req["salt"][:64], req["hash"][:128], rounds))
        con.execute("DELETE FROM auth_sessions WHERE user_id=?", (u["id"],))
        audit(con, None, f"Password set again for {email} by the owner (DeepDistrict.bat, website)")


def check_password(con, uid, password):
    r = con.execute("SELECT salt, hash, rounds FROM credentials WHERE user_id=?", (uid,)).fetchone()
    if not r or not hmac.compare_digest(hash_pw(password, r["salt"], r["rounds"] or 200_000)[1], r["hash"]):
        return False
    if (r["rounds"] or 0) < PBKDF2_ROUNDS:                 # stored with fewer rounds: upgrade silently
        set_password(con, uid, password, sign_out=False)
    return True


def login_request(environ, start, body):
    """Sign in without holding the site lock during the slow password check (PBKDF2, ~0.1 s).
    1) look the account up (short lock)  2) check the password (no lock, max 4 at once)  3) open the session (short lock)."""
    email = str(body.get("email") or "").strip().lower()[:254]
    pw = str(body.get("password") or "")[:200]
    ip = client_ip(environ)
    # r77.015: 8 tries per account from one address, 40 per address, 200 per account in all, so a stranger
    # cannot lock the real owner out by guessing wrong on purpose
    key, ipkey, allkey = ("login", email, ip), ("login-ip", ip), ("login-all", email)
    if too_many_attempts(key) or too_many_attempts(ipkey, 40) or too_many_attempts(allkey, 200):
        return respond(start, "429 Too Many Requests", {"error": "too many attempts, try again in 15 minutes"})
    with _lock, db() as con:
        u = next((x for x in load_col(con, "users") if (x.get("email") or "").lower() == email and x.get("active", True) is not False), None)
        cred = con.execute("SELECT salt, hash, rounds FROM credentials WHERE user_id=?", (u["id"],)).fetchone() if u else None
        cred = dict(cred) if cred else None
    with _hash_slots:
        if cred:
            ok = hmac.compare_digest(hash_pw(pw, cred["salt"], cred["rounds"] or 200_000)[1], cred["hash"])
        else:
            hash_pw(pw, _DUMMY_SALT)          # same time as a real check: does not tell who has an account
            ok = False
    if not ok:
        note_failure(key); note_failure(ipkey); note_failure(allkey)
        return respond(start, "401 Unauthorized", {"error": "wrong email or password"})
    _login_fail.pop(key, None)
    upgrade = (cred["rounds"] or 0) < PBKDF2_ROUNDS
    if upgrade:                               # stored with fewer rounds: re-hash now, outside the lock
        with _hash_slots:
            salt, h = hash_pw(pw)
    with _lock, db() as con:
        if upgrade:
            con.execute("UPDATE credentials SET salt=?, hash=?, rounds=? WHERE user_id=? AND hash=?", (salt, h, PBKDF2_ROUNDS, u["id"], cred["hash"]))
        audit(con, u, "Signed in")
        tok = new_session(con, u["id"])
    return respond(start, "200 OK", {"ok": True}, extra=[cookie(environ, tok, staff=u.get("role") in ("admin", "teacher"))])


def token_hash(t):
    return hashlib.sha256(t.encode()).hexdigest()


def _is_staff(u):
    return bool(u) and u.get("role") in ("admin", "teacher")


def new_session(con, uid):
    t, now = secrets.token_urlsafe(32), time.time()
    hours = STAFF_IDLE_HOURS if _is_staff(get_rec(con, "users", uid)) else SESSION_HOURS
    con.execute("DELETE FROM auth_sessions WHERE expires < ?", (now,))
    con.execute("INSERT INTO auth_sessions (token_hash, user_id, expires, created) VALUES (?,?,?,?)",
                (token_hash(t), uid, now + hours * 3600, now))
    return t


def session_user(con, environ):
    c = SimpleCookie(environ.get("HTTP_COOKIE", ""))
    if "dd_session" not in c:
        return None
    th = token_hash(c["dd_session"].value)
    r = con.execute("SELECT user_id, expires, created FROM auth_sessions WHERE token_hash=?", (th,)).fetchone()
    now = time.time()
    if not r or r["expires"] < now:
        return None
    u = get_rec(con, "users", r["user_id"])
    if _is_staff(u):
        made = r["created"] or 0
        if made < RUN_SINCE - 1 or (BOOT and made < BOOT - 1):
            return None   # signed in before this version / this start: ask for the e-mail and password again
        if r["expires"] - now < STAFF_IDLE_HOURS * 3600 - 300:      # still working: keep the sign-in 3 more hours
            con.execute("UPDATE auth_sessions SET expires=? WHERE token_hash=?", (now + STAFF_IDLE_HOURS * 3600, th))
    return u if u and u.get("active", True) is not False else None


# ---------------------------------------------------------------- "Forgot password?" by email (since r40)
# The link carries a random one-time token (only its SHA-256 is stored), works for 30 minutes, and is always built on
# a known address of this website, so a forged Host header cannot send people to another site.
RESET_MINUTES = 30


def public_origin(environ):
    """The address put in emailed links. Online: always the centre's own address (or DD_PUBLIC_ORIGIN), never taken
    from request headers, so nobody can make a real email point to another site. On this computer: localhost."""
    if notify.ours(os.environ.get("DD_PUBLIC_ORIGIN", "")):
        return notify.public_site()
    h = environ.get("HTTP_HOST", "").lower()
    if BOOT and re.fullmatch(r"(localhost|127\.0\.0\.1|192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3})(:\d{2,5})?", h):
        return "http://" + h                       # the back office running on this computer / office network
    return "https://deepdistrict.si"


def send_reset_link(con, environ, email):
    """Returns True when email is set up (whether or not the address has an account: the answer never tells)."""
    cfg = get_kv(con, "smtp", {})
    if not cfg.get("host"):
        return False
    u = next((x for x in load_col(con, "users") if (x.get("email") or "").strip().lower() == email
              and x.get("active", True) is not False and not x.get("example")), None)
    if not u:
        return True
    t = secrets.token_urlsafe(32)
    con.execute("DELETE FROM pw_resets WHERE user_id=? OR expires < ?", (u["id"], time.time()))
    con.execute("INSERT INTO pw_resets (token_hash, user_id, expires) VALUES (?,?,?)", (token_hash(t), u["id"], time.time() + RESET_MINUTES * 60))
    link = public_origin(environ) + "/admin/#/reset?t=" + t
    name = u.get("nick") or u.get("name") or ""
    audit(con, u, "Asked for a password reset link")
    threading.Thread(target=_send_reset, daemon=True, args=(dict(cfg), u["email"], name, link)).start()
    return True


def _send_reset(cfg, to, name, link):
    err = text_mail(cfg, to, "DeepDistrict: set a new password / ตั้งรหัสผ่านใหม่",
                    f"สวัสดี {name}\n\nกดลิงก์นี้เพื่อตั้งรหัสผ่านใหม่ (ใช้ได้ครั้งเดียว ภายใน {RESET_MINUTES} นาที):\n{link}\n\n"
                    f"Hello {name},\n\nOpen this link to set a new password (works once, within {RESET_MINUTES} minutes):\n{link}\n\n"
                    "ถ้าคุณไม่ได้ขอ ไม่ต้องทำอะไร รหัสผ่านเดิมยังใช้ได้ / If you did not ask for this, do nothing: your password stays the same.")
    if err:
        print("reset email not sent:", err, file=sys.stderr)


INVITE_DAYS = 7


def make_invite(con, environ, me, uid):
    """A one-time sign-up link: the person sets their OWN password (staff never know it). Emailed when email is set up;
    otherwise the link is given to the staff member to send by LINE. Any older link for that person stops working."""
    u = get_rec(con, "users", uid)
    if not u or u.get("active", True) is False:      # example (test) people may sign in too, to try the portal
        raise ValueError("person not found")
    if u.get("role") == "admin":
        raise ValueError("admins set their own password with Forgot password")
    if me["role"] != "admin" and not (u.get("role") in ("student", "parent") and teacher_owns(con, me, uid)):
        raise Denied("only your own learners and their parents")
    if me["role"] != "admin":
        # r77.042: a teacher never holds a sign-in link and never resets an account that already signs in,
        # so no one but the person (or an admin) can take an account over. Parents' links come from an admin.
        if u.get("role") != "student":
            raise Denied("ask an admin to send the parent's sign-up link")
        if con.execute("SELECT 1 FROM credentials WHERE user_id=?", (u["id"],)).fetchone():
            raise Denied("this person already signs in: they can use Forgot password, or ask an admin")
        if not get_kv(con, "smtp", {}).get("host"):
            raise Denied("email is not set up: ask an admin to send the sign-up link")
    email = (u.get("email") or "").strip()
    if "@" not in email:
        raise ValueError("add the person's email first (Edit details)")
    t = secrets.token_urlsafe(32)
    con.execute("DELETE FROM pw_resets WHERE user_id=? OR expires < ?", (u["id"], time.time()))
    con.execute("INSERT INTO pw_resets (token_hash, user_id, expires) VALUES (?,?,?)", (token_hash(t), u["id"], time.time() + INVITE_DAYS * 86400))
    link = public_origin(environ) + "/admin/#/reset?t=" + t + "&new=1"
    cfg = get_kv(con, "smtp", {})
    audit(con, me, "Made a sign-up link for " + (u.get("name") or u["id"]) + (" (emailed)" if cfg.get("host") else " (to send by hand)"))
    if cfg.get("host"):
        name = u.get("nick") or u.get("name") or ""
        threading.Thread(target=_send_invite, daemon=True, args=(dict(cfg), email, name, link)).start()
        return {"mailed": True, "email": email, "days": INVITE_DAYS}           # the link goes only to the person's own inbox
    return {"mailed": False, "email": email, "days": INVITE_DAYS, "link": link}


def _send_invite(cfg, to, name, link):
    err = text_mail(cfg, to, "DeepDistrict: create your password / ตั้งรหัสผ่านของคุณ",
                    f"สวัสดี {name}\n\nศูนย์ DeepDistrict เปิดบัญชีให้คุณแล้ว กดลิงก์นี้เพื่อตั้งรหัสผ่านของคุณเอง (ใช้ได้ครั้งเดียว ภายใน {INVITE_DAYS} วัน):\n{link}\n"
                    f"จากนั้นเข้าสู่ระบบด้วยอีเมลนี้ ({to}) ที่ https://deepdistrict.si/admin\n\n"
                    f"Hello {name},\n\nDeepDistrict has opened an account for you. Open this link to create your own password (works once, within {INVITE_DAYS} days):\n{link}\n"
                    f"Then sign in with this email ({to}) at https://deepdistrict.si/admin\n\n"
                    "ถ้าคุณไม่รู้จักศูนย์นี้ ไม่ต้องทำอะไร / If you don't know us, just ignore this email.")
    if err:
        print("invite email not sent:", err, file=sys.stderr)


def use_reset_link(con, token, password):
    r = con.execute("SELECT user_id, expires FROM pw_resets WHERE token_hash=?", (token_hash(token or ""),)).fetchone()
    if not r or r["expires"] < time.time():
        return None
    u = get_rec(con, "users", r["user_id"])
    if not u or u.get("active", True) is False:
        return None
    set_password(con, u["id"], password)          # also signs that account out everywhere
    con.execute("DELETE FROM pw_resets WHERE user_id=?", (u["id"],))
    audit(con, u, "Set a new password with an email link")
    return u


CLOUDFLARE_NETS = ("173.245.48.0/20", "103.21.244.0/22", "103.22.200.0/22", "103.31.4.0/22", "141.101.64.0/18", "108.162.192.0/18",
                   "190.93.240.0/20", "188.114.96.0/20", "197.234.240.0/22", "198.41.128.0/17", "162.158.0.0/15", "104.16.0.0/13",
                   "104.24.0.0/14", "172.64.0.0/13", "131.0.72.0/22", "2400:cb00::/32", "2606:4700::/32", "2803:f800::/32",
                   "2405:b500::/32", "2405:8100::/32", "2a06:98c0::/29", "2c0f:f248::/32")


def _ip_in(ip, nets):
    import ipaddress
    try:
        a = ipaddress.ip_address(ip)
        return any(a in ipaddress.ip_network(n) for n in nets)
    except ValueError:
        return False


def client_ip(environ):
    """The visitor's address, for rate limits only. r77.015: headers are trusted only from who may set them:
    X-Real-IP from the host's own proxy (PythonAnywhere), and CF-Connecting-IP only when that proxy says the
    request came from Cloudflare (a visitor going straight to the origin cannot fake their address)."""
    peer = (environ.get("REMOTE_ADDR") or "")[:64]
    real = (environ.get("HTTP_X_REAL_IP") or "").strip()[:64]
    import ipaddress
    try:
        local = ipaddress.ip_address(peer).is_private or ipaddress.ip_address(peer).is_loopback
    except ValueError:
        local = not peer
    if real and local:
        peer = real
    cf = (environ.get("HTTP_CF_CONNECTING_IP") or "").strip()[:64]
    if cf and _ip_in(peer, CLOUDFLARE_NETS):
        # r77.042: through the deepdistrict.si worker, CF-Connecting-IP is the worker's own address (the same for
        # every visitor), so the worker passes the visitor's address in X-DD-Visitor. With DD_EDGE_KEY set on both
        # sides only a request carrying that key is believed; without it, only requests that came through Cloudflare.
        vis = (environ.get("HTTP_X_DD_VISITOR") or "").strip()[:64]
        key = os.environ.get("DD_EDGE_KEY", "")
        if vis and (not key or hmac.compare_digest(key.encode(), (environ.get("HTTP_X_DD_EDGE") or "").encode())):
            return vis
        return cf
    return peer


def too_many_attempts(key, limit=8):
    n, first = _login_fail.get(key, (0, time.time()))
    if time.time() - first > 900:
        _login_fail.pop(key, None)
        return False
    return n >= limit


def note_failure(key):
    now = time.time()
    if len(_login_fail) > 5000:                    # never grows without end: drop counters older than 15 minutes
        for k in [k for k, v in _login_fail.items() if now - v[1] > 900]:
            _login_fail.pop(k, None)
        if len(_login_fail) > 5000:
            _login_fail.clear()
    n, first = _login_fail.get(key, (0, now))
    _login_fail[key] = (n + 1, first)


_DUMMY_SALT = secrets.token_hex(16)


# ---------------------------------------------------------------- what each person may see
def public_user(u, full=True):
    if full:
        return dict(u)
    return {k: u.get(k) for k in ("id", "name", "nick", "role")}


def scope(con, me):
    """Return the data this person is allowed to see."""
    users = {u["id"]: u for u in load_col(con, "users")}
    enrs = load_col(con, "enrolments")
    has_login = {r["user_id"] for r in con.execute("SELECT user_id FROM credentials")}
    role = me["role"]
    if role == "admin":
        my_enrs = enrs
    elif role == "teacher":
        my_enrs = [e for e in enrs if e.get("teacherId") == me["id"]]
    elif role == "parent":
        kids = {u["id"] for u in users.values() if u.get("guardianId") == me["id"]}
        my_enrs = [e for e in enrs if e.get("studentId") in kids]
    else:
        my_enrs = [e for e in enrs if e.get("studentId") == me["id"]]
    eids = {e["id"] for e in my_enrs}
    out = {
        "enrolments": my_enrs,
        "sessions": [s for s in load_col(con, "sessions") if s.get("enrolmentId") in eids],
        "payments": [p for p in load_col(con, "payments") if p.get("enrolmentId") in eids] if role != "teacher" else [],
        "requests": [r for r in load_col(con, "requests") if r.get("enrolmentId") in eids],
    }
    if role == "admin":
        visible = list(users.values())
        full_ids = set(users)
    else:
        full_ids = {me["id"]} | {e.get("studentId") for e in my_enrs}
        if role == "parent":
            full_ids |= {u["id"] for u in users.values() if u.get("guardianId") == me["id"]}
        if role == "teacher":
            full_ids |= {users[s].get("guardianId") for s in list(full_ids) if s in users and users[s].get("guardianId")}
            full_ids |= {u["id"] for u in users.values() if u.get("role") in ("student", "parent") and u.get("createdBy") == me["id"]}
        name_ids = {e.get("teacherId") for e in my_enrs} | {users[s].get("guardianId") for s in full_ids if s in users}
        if role == "teacher":
            name_ids |= {u["id"] for u in users.values() if u.get("role") in STAFF}
        visible = [u for uid, u in users.items() if uid in full_ids or uid in name_ids]
    out["users"] = [dict(public_user(u, u["id"] in full_ids), hasLogin=u["id"] in has_login) for u in visible]
    if role == "teacher":
        # other teachers' timetable without learner details, to spot clashes
        own = {s["id"] for s in out["sessions"]}
        by_enr = {e["id"]: e for e in enrs}
        out["busy"] = [{"id": s["id"], "date": s.get("date"), "start": s.get("start"), "hours": s.get("hours"), "status": s.get("status"),
                        "teacherId": s.get("teacherId") or by_enr.get(s.get("enrolmentId"), {}).get("teacherId"),
                        "courseCode": by_enr.get(s.get("enrolmentId"), {}).get("courseCode"), "mode": s.get("mode"), "location": s.get("location")}
                       for s in load_col(con, "sessions") if s["id"] not in own and s.get("status") == "scheduled"]
    return out


# ---------------------------------------------------------------- write permissions
class Denied(Exception):
    pass


def teacher_owns(con, me, uid):
    """A learner or parent is a teacher's own when the teacher added them, teaches them, or is the parent of one."""
    if not uid:
        return False
    u = get_rec(con, "users", uid)
    if not u:
        return False
    if u.get("createdBy") == me["id"]:
        return True
    mine = {e.get("studentId") for e in load_col(con, "enrolments") if e.get("teacherId") == me["id"]}
    if u.get("role") == "student":
        return uid in mine
    if u.get("role") == "parent":
        return any((get_rec(con, "users", sid) or {}).get("guardianId") == uid for sid in mine)
    return False


def can_write(con, me, col, new, old):
    role = me["role"]
    if role == "admin":
        if col == "users" and old and old.get("role") == "admin" and (new is None or new.get("role") != "admin" or new.get("active", True) is False):
            admins = [u for u in load_col(con, "users") if u.get("role") == "admin" and u.get("active", True) is not False]
            if len(admins) < 2:
                raise Denied("keep at least one admin")
        return True
    if new is None:
        raise Denied("only an admin removes records (Settings → Data)")
    rec = new or old
    if col == "users":
        if role != "teacher":
            raise Denied("read only")
        if old and old.get("role") in STAFF or new and new.get("role") in STAFF:
            raise Denied("staff accounts are managed by an admin")
        if new is None:
            raise Denied("only admins delete people")
        if old:
            if not teacher_owns(con, me, old["id"]):
                raise Denied("not your learner")
            if (new.get("email") or "").strip().lower() != (old.get("email") or "").strip().lower():
                raise Denied("the sign-in email is changed by an admin")   # r77.015: never by a teacher (sign-up links go to it)
            new["createdBy"] = old.get("createdBy")          # never taken from the browser
            if old.get("active", True) is not False and new.get("active") is False:
                raise Denied("an admin closes accounts")
        g = new.get("guardianId")
        if g and g != (old or {}).get("guardianId") and get_rec(con, "users", g) and not teacher_owns(con, me, g):
            raise Denied("not your learner's parent")
        return True
    if col == "enrolments":
        # teachers enrol their own students (they are the teacher on it); fees and payments stay with admins
        if role != "teacher":
            raise Denied("read only")
        if new is None:
            raise Denied("only admins archive enrolments")
        if new.get("teacherId") != me["id"] or (old and old.get("teacherId") != me["id"]):
            raise Denied("you can only enrol your own students")
        if (not old or old.get("studentId") != new.get("studentId")) and not teacher_owns(con, me, new.get("studentId")):
            raise Denied("you can only enrol your own students")
        if old and any(old.get(k) != new.get(k) for k in ("fee", "rate", "discount")):
            raise Denied("fees are changed by an admin")
        return True
    if col == "sessions":
        if role != "teacher":
            raise Denied("read only")
        for s in (old, new):
            if s:
                e = get_rec(con, "enrolments", s.get("enrolmentId"))
                if not e or e.get("teacherId") != me["id"]:
                    raise Denied("not your student")
        return True
    if col == "requests":
        e = get_rec(con, "enrolments", rec.get("enrolmentId"))
        if not e:
            raise Denied("unknown enrolment")
        if role == "teacher":
            if e.get("teacherId") != me["id"]:
                raise Denied("not your student")
            oe = get_rec(con, "enrolments", old.get("enrolmentId")) if old else e    # r77.015: the stored request too
            if not oe or oe.get("teacherId") != me["id"]:
                raise Denied("not your student")
            org = get_kv(con, "org", DEFAULT_ORG)
            if old and new and old.get("status") != new.get("status") and not org.get("teachersApprove"):
                raise Denied("requests are approved by the admin")
            return True
        mine = e.get("studentId") == me["id"] or (role == "parent" and (get_rec(con, "users", e.get("studentId")) or {}).get("guardianId") == me["id"])
        if not mine:
            raise Denied("not your enrolment")
        if old and old.get("createdBy") != me["id"]:
            raise Denied("not your request")
        if new and (new.get("status", "pending") not in ("pending", "withdrawn") or (old and old.get("status") != "pending")):
            raise Denied("only staff decide requests")
        if new is None:
            raise Denied("withdraw instead of deleting")
        return True
    raise Denied("read only")


def apply_sync(con, me, body):
    """Apply a batch of changes from the browser after checking every one of them."""
    changed = 0
    changes = []
    for col in COLLECTIONS:
        for rec in (body.get("upserts", {}).get(col) or []):
            if not isinstance(rec, dict) or not rec.get("id"):
                raise Denied("bad record")
            rec = dict(rec)
            pw = rec.pop("password", None)
            for k in ("pass", "hasLogin"):
                rec.pop(k, None)
            old = get_rec(con, col, rec["id"])
            if not old and not re.fullmatch(r"[A-Za-z0-9_.:-]{1,64}", str(rec["id"])):
                raise Denied("bad record id")
            if not old and me["role"] != "admin" and con.execute("SELECT 1 FROM records WHERE col=? AND id=?", (col, rec["id"])).fetchone():
                raise Denied("this record was archived — an admin restores it")
            if col == "requests" and not old:
                rec["createdBy"] = me["id"]
            if col == "sessions" and old and old.get("autoDone") and rec.get("status") != "done":
                rec["autoOff"], rec["autoDone"] = True, False
                if rec.get("topic") == AUTO_TOPIC:          # it was not a regular lesson after all (moved / cancelled / no-show)
                    rec["topic"] = ""
            if col == "sessions" and "activities" in rec:     # quick lesson log: a short list of short labels
                acts = rec.get("activities")
                if not isinstance(acts, list) or len(acts) > 30 or any(not isinstance(a, str) or len(a) > 80 for a in acts):
                    raise Denied("the lesson log has too many or too long items")
            if col == "users" and rec.get("photo") and rec.get("photo") != (old or {}).get("photo"):
                ph = str(rec["photo"])
                if len(ph) > 160_000 or not re.fullmatch(r"data:image/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+", ph):
                    raise Denied("the photo must be a small picture (JPEG, PNG or WebP)")
            if col == "users" and not old and me["role"] == "teacher":
                rec["createdBy"] = me["id"]
            can_write(con, me, col, rec, old)
            if col == "users" and pw:
                if me["role"] != "admin":
                    raise Denied("only admins set passwords")
                if (rec.get("role") or (old or {}).get("role")) in ("student", "parent"):
                    raise Denied("students and parents create their own password — send them a sign-up link from their page")
                if len(pw) < 8:
                    raise Denied("password too short")
                if not rec.get("email"):
                    raise Denied("an email is needed to sign in")
                set_password(con, rec["id"], pw)
            if col == "users" and rec.get("email"):
                dup = [u for u in load_col(con, "users") if u["id"] != rec["id"] and (u.get("email") or "").lower() == rec["email"].lower()]
                if dup:
                    raise Denied("email already used")
            if col == "users" and rec.get("active") is False:
                con.execute("DELETE FROM auth_sessions WHERE user_id=?", (rec["id"],))
            put_rec(con, col, rec, me["id"])
            changes.append((col, old, rec))
            changed += 1
        for rid in (body.get("deletes", {}).get(col) or []):
            old = get_rec(con, col, rid)
            if not old:
                continue
            can_write(con, me, col, None, old)
            del_rec(con, col, rid, me["id"])                   # archived, never removed
            if col == "users":
                con.execute("DELETE FROM auth_sessions WHERE user_id=?", (rid,))   # signed out; the account is kept
            changed += 1
    for key in KV_KEYS:
        if key in body:
            if me["role"] != "admin":
                raise Denied("settings are admin only")
            set_kv(con, key, body[key])
            changed += 1
    if me["role"] in STAFF:                                  # r77.015: only staff write the activity log
        for text in (body.get("log") or [])[:20]:
            audit(con, me, str(text)[:300])
    notify.on_changes(con, changes, bool(get_kv(con, "smtp", {}).get("host")))
    return changed


STATUSES = ("open", "closed", "cancelled")


def _bi(v, n=600):
    v = v if isinstance(v, dict) else {}
    return {"en": str(v.get("en") or "")[:n], "th": str(v.get("th") or "")[:n]}


def _url(v):
    v = str(v or "")
    return v[:300] if re.match(r"^https?://[^\s\"'<>]+$", v) else ""


def public_catalog(con):
    """Only the fields the website displays; hidden courses, categories, items and pathways are left out."""
    courses = {}
    for code, o in (get_kv(con, "courseOverrides", {}) or {}).items():
        st = o.get("status") if o.get("status") in STATUSES else ("open" if o.get("active", True) else "closed")
        vis = o.get("visible", True) is not False
        if st != "open" or not vis:
            courses[str(code)[:12]] = {"status": st, "visible": vis}
    soc = (get_kv(con, "org", DEFAULT_ORG) or {}).get("social") or {}           # r77.015: Facebook / Instagram / TikTok links
    out = {"courses": courses, "prepCatalog": None, "pathways": None,
           "social": {k: v for k in ("facebook", "instagram", "tiktok") if (v := _url(soc.get(k) if isinstance(soc, dict) else "")).startswith("https://")}}
    pc = get_kv(con, "prepCatalog", None)
    if isinstance(pc, list):
        out["prepCatalog"] = [{"id": str(c.get("id"))[:24], "icon": str(c.get("icon") or "spark")[:20], "name": _bi(c.get("name"), 120), "text": _bi(c.get("text"), 300),
                               "items": [{"id": str(i.get("id"))[:24], "name": str(i.get("name") or "")[:80], "course": str(i.get("course") or "")[:12], "note": _bi(i.get("note")),
                                          "status": i.get("status") if i.get("status") in STATUSES else "open"}
                                         for i in (c.get("items") or []) if isinstance(i, dict) and i.get("visible", True) is not False]}
                              for c in pc[:20] if isinstance(c, dict) and c.get("visible", True) is not False]
    pw = get_kv(con, "pathways", None)
    if isinstance(pw, list):
        out["pathways"] = [{"id": str(p.get("id"))[:24], "field": str(p.get("field") or "")[:20], "type": p.get("type") if p.get("type") in ("thai", "intl", "abroad") else "thai",
                            "uni": _bi(p.get("uni"), 160), "prog": _bi(p.get("prog"), 200), "route": _bi(p.get("route"), 160), "req": _bi(p.get("req"), 700),
                            "tests": [str(x)[:30] for x in (p.get("tests") or [])][:10], "courses": [str(x)[:12] for x in (p.get("courses") or [])][:10], "url": _url(p.get("url"))}
                           for p in pw[:300] if isinstance(p, dict) and p.get("visible", True) is not False]
    return out


REAL_DIR = ROOT / "server" / "real_data"


def import_batch(con, f, me=None):
    """Add the records of one prepared file (server/real_data/*.json). Records that exist already — archived ones
    included — are never added again, so importing twice changes nothing."""
    raw = f.read_bytes()
    b = json.loads(raw.decode("utf-8"))
    bid = b.get("id") or f.stem
    have = {(r["col"], r["id"]): r for r in con.execute("SELECT col, id, data, updated_by, archived FROM records")}
    added = {}
    for col in COLLECTIONS:
        for rec in b.get(col) or []:
            if not isinstance(rec, dict) or not rec.get("id"):
                continue
            old = have.get((col, rec["id"]))
            if old is None and col == "payments":
                # a payment is never counted twice: skip it when the enrolment already has a payment recorded by hand,
                # and give it the next free receipt number of its year
                paid = [json.loads(r["data"]) for (c, _), r in have.items() if c == "payments" and not r["archived"]]
                if any(x.get("enrolmentId") == rec.get("enrolmentId") for x in paid):
                    added["payments skipped (already recorded)"] = added.get("payments skipped (already recorded)", 0) + 1
                    continue
                pre = (rec.get("ref") or "")[:7]
                if re.fullmatch(r"RC\d{4}-", pre) and any(x.get("ref") == rec["ref"] for x in paid):
                    n = max([int(x["ref"][7:]) for x in paid if str(x.get("ref", "")).startswith(pre) and x["ref"][7:].isdigit()] or [0])
                    rec = dict(rec, ref=f"{pre}{n + 1:04d}")
                have[(col, rec["id"])] = {"data": json.dumps(rec), "archived": 0, "updated_by": "import"}
            if old is None:
                put_rec(con, col, rec, me["id"] if me else "import"); added[col] = added.get(col, 0) + 1
            elif old["updated_by"] in ("import", "auto") and not old["archived"]:
                # imported by itself and nobody has touched it since: take the corrected version from the file,
                # keeping what the system added on its own (e.g. lessons recorded as done); the old one stays in the archive
                cur = json.loads(old["data"])
                new = dict(rec, **{k: cur[k] for k in ("status", "autoDone", "autoDoneAt", "topic") if k in cur and col == "sessions"})
                if new != cur:
                    put_rec(con, col, new, "import"); added[col + " updated"] = added.get(col + " updated", 0) + 1
    # lessons the corrected file no longer has (e.g. a shorter course): take out of use the ones it once added that
    # nobody has touched and that have not happened — archived, so an admin can still restore them; never removed
    keep = {r["id"] for r in b.get("sessions") or [] if isinstance(r, dict)}
    for e in b.get("enrolments") or []:
        eid = e.get("id") if isinstance(e, dict) else None
        if not eid:
            continue
        for (c, rid), old in have.items():
            if c != "sessions" or rid in keep or not rid.startswith(eid + "-s") or old["archived"] or old["updated_by"] not in ("import", "auto"):
                continue
            if json.loads(old["data"]).get("status") == "scheduled":
                del_rec(con, "sessions", rid, "import"); added["lessons taken out (archived)"] = added.get("lessons taken out (archived)", 0) + 1
    cc = get_kv(con, "customCourses", []) or []
    codes = {c.get("code") for c in cc}
    for c in b.get("customCourses") or []:
        if c.get("code") and c["code"] not in codes:
            cc.append(c); added["customCourses"] = added.get("customCourses", 0) + 1
        elif c.get("code"):   # a corrected length for a course the file added and nobody has edited otherwise
            for i, x in enumerate(cc):
                if x.get("code") == c["code"] and x.get("hours") != c.get("hours") and {k: v for k, v in x.items() if k != "hours"} == {k: v for k, v in c.items() if k != "hours"}:
                    cc[i] = dict(x, hours=c.get("hours")); added["customCourses updated"] = added.get("customCourses updated", 0) + 1
    set_kv(con, "customCourses", cc)
    done = get_kv(con, "importDone", {}); done[bid] = {"at": now_iso(), "rev": hashlib.sha1(raw).hexdigest()[:12], "final": bool(b.get("final"))}; set_kv(con, "importDone", done)
    audit(con, me, f"Imported {bid}: " + (", ".join(f"{v} {k}" for k, v in added.items()) or "nothing new"))
    return added


def add_records(con, b, me, preview=False):
    """ADD ONLY: add the records of a prepared file whose ids are not in the database yet. A record that already
    exists — even archived — is left exactly as it is; nothing is updated, archived or removed. Used by
    Data → Add records from a file and by tools/add_records.py."""
    have = {(r["col"], r["id"]) for r in con.execute("SELECT col, id FROM records")}
    new = {c: [r for r in (b.get(c) or []) if isinstance(r, dict) and r.get("id") and (c, r["id"]) not in have] for c in COLLECTIONS}
    skipped = sum(len([r for r in (b.get(c) or []) if isinstance(r, dict) and (c, r.get("id")) in have]) for c in COLLECTIONS)
    ids = lambda c: {i for (cc, i) in have if cc == c} | {r["id"] for r in new.get(c, [])}
    users, enrs = ids("users"), ids("enrolments")
    missing = [e["id"] for e in new["enrolments"] if e.get("studentId") not in users] + \
              [x["id"] for x in new["sessions"] if x.get("enrolmentId") not in enrs] + \
              [x["id"] for x in new["payments"] if x.get("enrolmentId") not in enrs]
    if missing:
        raise ValueError("the file refers to a learner or enrolment that is not in this system: " + ", ".join(missing[:5]))
    cc = get_kv(con, "customCourses", []) or []
    codes = {c.get("code") for c in cc}
    new_cc = [c for c in (b.get("customCourses") or []) if isinstance(c, dict) and c.get("code") and c["code"] not in codes]
    names = {u["id"]: u.get("name") for u in load_col(con, "users")}
    names.update({u["id"]: u.get("name") for u in new["users"]})
    summary = {"added": {c: len(v) for c, v in new.items() if v}, "courses": [c["code"] for c in new_cc], "skipped": skipped,
               "students": sorted({names.get(e.get("studentId"), "") for e in new["enrolments"]})}
    if preview:
        return summary
    by = (me or {}).get("id") or "add-file"
    before = {(r["col"], r["id"]): (r["data"], r["archived"]) for r in con.execute("SELECT col, id, data, archived FROM records")}
    for c, recs in new.items():
        for r in recs:
            put_rec(con, c, r, by)
    after = {(r["col"], r["id"]): (r["data"], r["archived"]) for r in con.execute("SELECT col, id, data, archived FROM records")}
    if any(after.get(k) != v for k, v in before.items()):      # belt and braces: an existing record must never change
        con.rollback()
        raise ValueError("an existing record would have changed — nothing was added")
    if new_cc:
        set_kv(con, "customCourses", cc + new_cc)
    done = get_kv(con, "importDone", {}) or {}
    done[str(b.get("id") or "file")] = {"at": now_iso(), "by": by, "addOnly": True, "final": True}
    set_kv(con, "importDone", done)
    audit(con, me, "Added records from a file: " + ", ".join(f"{v} {k}" for k, v in summary["added"].items()) + (f" ({skipped} already there, left as they are)" if skipped else ""))
    return dict(summary, ok=True)


def import_on_start(con):
    """Real records prepared for this centre are added by themselves on the first start after an update (once per
    file). Nothing that is already there is changed or removed."""
    if os.environ.get("DD_NO_IMPORT") == "1":
        return 0
    # Data freeze (13 Nov 2026): once the centre's real records are in, nothing an update ships ever changes them.
    # After a final import the server never imports, updates or archives records by itself again — the back office
    # (people's own edits) is the only source from then on.
    done0 = get_kv(con, "importDone", {}) or {}
    if get_kv(con, "dataFrozen", None) or any(isinstance(v, dict) and v.get("final") for v in done0.values()):
        if not get_kv(con, "dataFrozen", None):
            set_kv(con, "dataFrozen", {"at": now_iso(), "why": "real data in use — updates never change it"})
        return 0
    seed = get_kv(con, "exampleSeed", {}) or {}
    if seed.get("archivedForRealData") and not seed.get("restored"):     # 6.4 r2 archived them by itself: nothing is removed without an admin
        for r in con.execute("SELECT col, id, data FROM records WHERE archived=1 AND updated_by='import'").fetchall():
            if r["col"] in COLLECTIONS and json.loads(r["data"]).get("example"):
                con.execute("UPDATE records SET archived=0 WHERE col=? AND id=?", (r["col"], r["id"]))
        set_kv(con, "exampleSeed", dict(seed, restored=now_iso()))
    done = get_kv(con, "importDone", {})
    files = [f for f in sorted(REAL_DIR.glob("*.json"))] if REAL_DIR.is_dir() else []
    new = []
    for f in files:
        try:
            raw = f.read_bytes()
            bid = json.loads(raw.decode("utf-8")).get("id") or f.stem
        except ValueError:
            continue
        prev = done.get(bid)
        if isinstance(prev, dict) and prev.get("final"):
            continue                           # final: from now on the back office is the only source for these records
        if not isinstance(prev, dict) or prev.get("rev") != hashlib.sha1(raw).hexdigest()[:12]:
            new.append(f)                      # new, or changed since: add what is missing (nothing is overwritten)
    if not new:
        return 0
    for f in new:
        import_batch(con, f)
    if any(isinstance(v, dict) and v.get("final") for v in (get_kv(con, "importDone", {}) or {}).values()):
        set_kv(con, "dataFrozen", {"at": now_iso(), "why": "real data in use — updates never change it"})
    return len(new)


BKK = timezone(timedelta(hours=7))
AUTO_TOPIC = "เรียนตามปกติ (บันทึกอัตโนมัติ) · Regular lesson (recorded automatically)"


def auto_complete(con):
    """A scheduled lesson whose time has passed and that nobody updated is recorded as a regular lesson
    (done), so hours, reports and the parents' schedule are always up to date. Teachers can still change it
    (e.g. to no-show) afterwards. Skipped for paused / finished enrolments and dates with a time-off request."""
    org = get_kv(con, "org", DEFAULT_ORG)
    if org.get("autoComplete", True) is False:
        return 0
    now = datetime.now(BKK)
    enrs = {e["id"]: e for e in load_col(con, "enrolments")}
    off = [r for r in load_col(con, "requests") if r.get("type") == "pause" and r.get("status") in ("pending", "approved")]
    changes = []
    for s in load_col(con, "sessions"):
        if s.get("status") != "scheduled" or not s.get("date") or s.get("autoOff"):   # autoOff: staff said it did not happen
            continue
        e = enrs.get(s.get("enrolmentId"))
        if not e or e.get("status", "active") != "active":
            continue
        try:
            end = datetime.fromisoformat(f"{s['date']}T{s.get('start') or '00:00'}").replace(tzinfo=BKK) + timedelta(hours=float(s.get("hours") or 0))
        except (ValueError, TypeError):
            continue
        if end > now or any(r.get("enrolmentId") == s["enrolmentId"] and (r.get("from") or "") <= s["date"] <= (r.get("to") or r.get("from") or "") for r in off):
            continue
        new = dict(s, status="done", autoDone=True, autoDoneAt=now_iso())
        if not new.get("topic"):
            new["topic"] = AUTO_TOPIC
        put_rec(con, "sessions", new, "auto")
        changes.append(("sessions", s, new))
        try:              # r77.036: the parents' lesson summary goes out for these too (a few minutes after the lesson)
            notify.auto_summary(con, new)
        except Exception as e:  # noqa: BLE001
            print("auto summary error", repr(e), file=sys.stderr)
    if changes:      # the portal, hours and schedule PDF stay up to date; the summary follows the lesson-summary settings
        audit(con, None, f"{len(changes)} past lesson(s) recorded as regular lessons automatically")
    return len(changes)


def changelog():
    """CHANGELOG.md as a list: [{version, when, note, items: [text]}] (newest first). Each heading is
    "## <version> — <date, time> (Bangkok)[ · note]"; each top-level "- " line is one item."""
    p = ROOT / "CHANGELOG.md"
    if not p.exists():
        return []
    out, cur = [], None
    for line in p.read_text(encoding="utf-8").splitlines():
        m = re.match(r"^## (.+?)(?:\s+—\s+(.*))?$", line)
        if m:
            when, _, note = (m.group(2) or "").partition(" · ")
            cur = {"version": m.group(1).strip(), "when": when.strip(), "note": note.strip(), "items": []}
            out.append(cur)
        elif cur is not None and line.startswith("- "):
            cur["items"].append(line[2:].strip())
        elif cur is not None and cur["items"] and line.startswith("  ") and line.strip():
            cur["items"][-1] += " " + line.strip()
    return out


def bootstrap(con, me):
    auto_complete(con)
    data = scope(con, me)
    data["org"] = get_kv(con, "org", DEFAULT_ORG)
    data["courseOverrides"] = get_kv(con, "courseOverrides", {})
    data["customCourses"] = get_kv(con, "customCourses", [])
    data["prepCatalog"] = get_kv(con, "prepCatalog", None)
    data["pathways"] = get_kv(con, "pathways", None)
    data["log"] = [dict(r) for r in con.execute("SELECT at, user_name AS by, text FROM audit ORDER BY rowid DESC LIMIT 200")] if me["role"] == "admin" else []
    data["me"] = dict(public_user(me), hasLogin=True, prefs=notify.prefs(con, me["id"]), lineLinked=notify.line_ok(con, me["id"]),
                      lineNeedsConsent=bool(notify.line_user(con, me["id"])) and not notify.consent(con, me["id"]))
    lc, ns = notify.line_config(con), notify.settings(con)
    data["notify"] = {"events": ns["events"], "line": {"configured": bool(lc.get("token")), "basicId": lc.get("basicId", ""), "liffId": lc.get("liffId", "")},
                      "smtp": bool(get_kv(con, "smtp", {}).get("host")),
                      "summary": ns["summary"] if me["role"] in STAFF else None}
    if me["role"] in STAFF:       # who has connected LINE — only people this staff member already sees
        seen = {u.get("id") for u in data.get("users", [])}
        ids = [r["user_id"] for r in con.execute("SELECT user_id FROM line_users") if r["user_id"] in seen]
        data["lineLinked"] = [x for x in ids if notify.consent(con, x)]
        data["lineWaiting"] = [x for x in ids if not notify.consent(con, x)]     # linked before consent existed: one tap in LINE
    data["access"] = access.matrix(access.settings(con))
    data["signupsPending"] = signup.count(con) if me["role"] == "admin" else 0
    data["lineToMatch"] = notify.to_match_count(con) if me["role"] == "admin" else 0
    data["enquiriesNew"] = linekit.count_new(con) if me["role"] == "admin" else 0
    data["lineChatUnread"] = linechat.unread_total(con) if me["role"] == "admin" else 0
    data["alertsOpen"] = staffalert.count_open(con) if me["role"] == "admin" else 0      # r77.017: waiting for a reply
    data["alertsTs"] = staffalert.latest_ts(con) if me["role"] == "admin" else 0
    data["signature"] = get_kv(con, "signature", None)       # the signature printed on documents (optional; set by an admin)
    data["held"] = notify.held_list(con) if me["role"] == "admin" else []     # r77.014: payment / renewal messages waiting for an admin
    data["inboxUnread"] = con.execute("SELECT COUNT(*) FROM notifications WHERE user_id=? AND read=0 AND email NOT LIKE 'held:%' AND line NOT LIKE 'held:%' AND email<>'skipped'", (me["id"],)).fetchone()[0]
    data["v"] = 1
    data["serverTime"] = now_iso()
    return data


# ---------------------------------------------------------------- email (SMTP configured by the admin)
class MailError(Exception):
    pass


def send_mail(con, me, body):
    cfg = get_kv(con, "smtp", {})
    if not cfg.get("host"):
        raise MailError("email is not set up — Settings → Email")
    to = [t.strip() for t in (body.get("to") or []) if isinstance(t, str) and "@" in t][:10]
    if not to:
        raise MailError("no valid recipient")
    if me["role"] != "admin":                       # teachers: only the people they work with (no mail to outside addresses)
        known = {(u.get("email") or "").strip().lower() for u in load_col(con, "users") if u.get("email") and (u["id"] == me["id"] or teacher_owns(con, me, u["id"]))}
        if any(t.lower() not in known for t in to):
            raise MailError("teachers can email only their own learners and parents")
    msg = EmailMessage()
    msg["From"] = cfg.get("sender") or cfg.get("user")
    msg["To"] = ", ".join(to)
    msg["Subject"] = re.sub(r"[\r\n]+", " ", str(body.get("subject") or "DeepDistrict"))[:200]   # r77.042: no header breaks
    org = get_kv(con, "org", DEFAULT_ORG)
    if org.get("email"):
        msg["Reply-To"] = org["email"]
    msg.set_content(notify.own_text((body.get("text") or "")[:20000]))
    atts = body.get("attachments") if isinstance(body.get("attachments"), list) else []
    for a in atts[:5]:
        if not isinstance(a, dict):
            raise MailError("bad attachment")
        try:
            data = base64.b64decode(str(a.get("data") or ""), validate=True)
        except (binascii.Error, ValueError):
            raise MailError("bad attachment")
        maintype, _, subtype = str(a.get("mime") or "application/octet-stream").partition("/")
        if not re.fullmatch(r"[a-z]+", maintype) or not re.fullmatch(r"[a-z0-9.+-]*", subtype):
            maintype, subtype = "application", "octet-stream"
        fname = re.sub(r"[\r\n\"]+", " ", str(a.get("filename") or "document"))[:120]
        msg.add_attachment(data, maintype=maintype, subtype=subtype or "octet-stream", filename=fname)
    smtp_send(cfg, msg)
    audit(con, me, "Emailed '" + msg["Subject"] + "' to " + ", ".join(to))


def smtp_send(cfg, msg):
    port, sec = int(cfg.get("port") or 587), cfg.get("security") or "starttls"
    try:
        if sec == "ssl":
            server = smtplib.SMTP_SSL(cfg["host"], port, timeout=20, context=ssl.create_default_context())
        else:
            server = smtplib.SMTP(cfg["host"], port, timeout=20)
            if sec == "starttls":
                server.starttls(context=ssl.create_default_context())
        if cfg.get("user") and cfg.get("password"):
            server.login(cfg["user"], cfg["password"])
        server.send_message(msg)
        server.quit()
    except (OSError, smtplib.SMTPException) as e:
        raise MailError("could not send: " + str(e)[:200])


def text_mail(cfg, to, subject, text):
    """Plain notification email; returns an error string or None."""
    if not cfg.get("host") or not to:
        return "email not set up"
    msg = EmailMessage()
    msg["From"], msg["To"], msg["Subject"] = cfg.get("sender") or cfg.get("user"), to, subject[:200]
    msg.set_content(notify.own_text(text) + "\n\n— DeepDistrict")
    try:
        smtp_send(cfg, msg)
    except MailError as e:
        return str(e)
    return None


ASK_WORDS = ("?", "？", "ไหม", "มั้ย", "หรือเปล่า", "เท่าไหร่", "เท่าไร", "ยังไง", "อย่างไร", "สอบถาม", "ขอทราบ", "ขอข้อมูล", "รบกวน", "ช่วย", "ราคา", "ค่าเรียน",
             "how ", "what ", "when ", "where ", "price", "cost", "can i", "could you", "please")


def _alert_send(job, token, smtp_cfg, site):
    """r77.017: sends one staff alert (LINE push to staff + email) in the background; problems are noted on the alert."""
    try:
        errs = staffalert.deliver(job, token, notify.line_request, smtp_cfg or {}, text_mail, site)
        if errs:
            print("staff alert delivery:", errs, file=sys.stderr)
            with _lock, db() as con:
                set_kv(con, "staffAlertErr", {"at": now_iso(), "errors": errs[:5]})
                con.commit()
    except Exception as e:  # noqa: BLE001
        print("staff alert send error", repr(e), file=sys.stderr)


def _alert_now(con, kind, src=None, name="", text="", link=""):
    job = staffalert.fire(con, kind, src, name, text, link)
    if job:
        threading.Thread(target=_alert_send, args=(job, notify.line_config(con).get("token"), get_kv(con, "smtp", {}),
                                                   notify.public_site(get_kv(con, "siteUrl", ""))), daemon=True).start()


# ---------------------------------------------------------------- notification worker
_work_lock = threading.Lock()


def run_notifications(with_reminders=False, force=False):
    """Send queued notifications: collect under the DB lock, send without it, then record results."""
    if not _work_lock.acquire(blocking=False):
        return
    try:
        with _lock, db() as con:
            smtp = get_kv(con, "smtp", {})
            if with_reminders:
                notify.reminders(con, bool(smtp.get("host")), force)
            notify.due_summaries(con, bool(smtp.get("host")))
            notify.prune_files(con)
            jobs, cfg, st, used = notify.collect(con)
        if not jobs:
            return
        updates, pushes = notify.deliver(jobs, cfg, st, used, lambda to, subj, text: text_mail(smtp, to, subj, text))
        with _lock, db() as con:
            notify.apply_updates(con, updates, pushes)
    except Exception as e:  # keep the server alive whatever happens
        print("notify error", repr(e), file=sys.stderr)
    finally:
        _work_lock.release()


def kick():
    global _last_kick
    _last_kick = time.time()
    threading.Thread(target=run_notifications, daemon=True).start()


_last_kick = 0.0
_sum_timer = [None]


def summary_timer(con):
    """A lesson summary is waiting: wake up just after its wait ends and send it (the cron link and any
    request still send it too, if this process stops first). Called inside a request (holds _lock)."""
    try:
        r = con.execute("SELECT MIN(due) AS d FROM lesson_summaries WHERE state='waiting'").fetchone()
    except sqlite3.Error:
        return
    d = r["d"] if r else None
    if not d:
        return
    wait = max(1.0, float(d) - time.time() + 1.5)
    if wait > 6 * 3600:
        return
    if _sum_timer[0]:
        _sum_timer[0].cancel()
    t = threading.Timer(wait, kick)
    t.daemon = True
    _sum_timer[0] = t
    t.start()


def kick_if_due():
    """Lesson summaries wait a few minutes before they go: on hosting with no background loop (PythonAnywhere),
    any request after the wait sends them — at most one check a minute, in the background.
    r77.050: the whole timer job (past lessons recorded, summaries, reminders) — not only sending."""
    global _last_kick
    if time.time() - _last_kick > 60:
        _last_kick = time.time()
        run_timer_now()


def run_timer_now():
    """Start the timer's work in the background unless it is already running."""
    if _cron_run.acquire(blocking=False):
        threading.Thread(target=_cron_work, daemon=True).start()


_wake = [None, 0.0]


def wake_at_next_lesson_end():
    """r77.050: the server sets its own alarm for the moment the next lesson ends (+ the summary wait), so the
    summary goes out by itself even when nobody opens anything. The every-minute timer (/api/tick) is the backup."""
    try:
        with _lock, db() as con:
            now = time.time()
            wait = notify.summary_wait(notify.settings(con)["summary"])
            ends = [notify.lesson_end(s) for s in load_col(con, "sessions") if s.get("status") == "scheduled" and s.get("start")]
            due = [e + 5 for e in ends if e and now < e + 5 < now + 6 * 3600]
            r = con.execute("SELECT MIN(due) AS d FROM lesson_summaries WHERE state='waiting'").fetchone()
            if r and r["d"]:
                due.append(float(r["d"]) + 2)
            if wait:
                due += [e + wait + 5 for e in ends if e and now < e + wait + 5 < now + 6 * 3600]
    except Exception as e:  # noqa: BLE001
        print("wake error", repr(e), file=sys.stderr)
        return
    nxt = min((d for d in due if d > time.time()), default=None)
    if not nxt or (_wake[0] and abs(_wake[1] - nxt) < 1):
        return
    if _wake[0]:
        _wake[0].cancel()
    t = threading.Timer(max(1.0, nxt - time.time()), run_timer_now)
    t.daemon = True
    _wake[0], _wake[1] = t, nxt
    t.start()


_last_tick = [0.0]


def tick(environ, start):
    """r77.050: the every-minute timer without a key (Cloudflare's timer calls it). It only starts the same work any
    visit already starts, at most once every 50 seconds, so calling it more often does nothing."""
    now = time.time()
    if now - _last_tick[0] < 50:
        return respond(start, "200 OK", {"ok": True, "skipped": True}, extra=[("Cache-Control", "no-store")])
    _last_tick[0] = now
    try:
        with _lock, db() as con:
            set_kv(con, "cron_last", {"at": now, "by": "tick"})
    except Exception:  # noqa: BLE001
        pass
    run_timer_now()
    return respond(start, "200 OK", {"ok": True, "started": True}, extra=[("Cache-Control", "no-store")])


def site_url(environ):
    fwd = environ.get("HTTP_X_FORWARDED_HOST", "")   # the centre's own domain when served through Cloudflare
    return (environ.get("HTTP_X_FORWARDED_PROTO") or environ.get("wsgi.url_scheme", "http")) + "://" + (
        fwd if re.fullmatch(r"[a-z0-9.-]{3,100}", fwd) else environ.get("HTTP_HOST", "localhost"))


# ---------------------------------------------------------------- HTTP
SECURITY_HEADERS = [
    ("X-Content-Type-Options", "nosniff"),
    ("Referrer-Policy", "strict-origin-when-cross-origin"),
    ("X-Frame-Options", "SAMEORIGIN"),
    # only our own scripts run (no inline or third-party scripts), the site cannot be framed by others,
    # and plugins are off; photos may come from free-licence libraries over https
    ("Content-Security-Policy", "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; "
                                "font-src 'self' data:; connect-src 'self' https:; frame-src 'self' blob:; worker-src 'self' blob:; object-src 'none'; "
                                "base-uri 'self'; form-action 'self'; frame-ancestors 'self'"),
    ("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=(), usb=(), display-capture=()"),
    ("Cross-Origin-Opener-Policy", "same-origin"),
]


_https = threading.local()      # per request: was it served over https?


def respond(start, status, body=b"", ctype="application/json; charset=utf-8", extra=None):
    if isinstance(body, (dict, list)):
        body = json.dumps(body, ensure_ascii=False).encode()
    elif isinstance(body, str):
        body = body.encode()
    headers = [("Content-Type", ctype), ("Content-Length", str(len(body)))] + SECURITY_HEADERS + (extra or [])
    if getattr(_https, "on", False):
        headers.append(("Strict-Transport-Security", "max-age=31536000"))     # browsers keep using https
    start(status, headers)
    return [body]


def cookie(environ, token, clear=False, staff=False):
    secure = environ.get("wsgi.url_scheme") == "https" or environ.get("HTTP_X_FORWARDED_PROTO") == "https"
    v = f"dd_session={'' if clear else token}; Path=/; HttpOnly; SameSite=Strict" + ("; Secure" if secure else "")
    v += "; Max-Age=0" if clear else ("" if staff else f"; Max-Age={SESSION_HOURS * 3600}")   # staff: until the browser closes
    return ("Set-Cookie", v)


def read_json(environ, limit=MAX_BODY):
    try:
        n = int(environ.get("CONTENT_LENGTH") or 0)
    except ValueError:
        n = 0
    if n > limit or n < 0:
        raise ValueError("too large")
    raw = environ["wsgi.input"].read(n) if n else b"{}"
    return json.loads(raw or b"{}")


def _chat_card(con, what, text, site, src, linked):
    """What staff send from the chat page, built in the customer's language (set by the caller). A list of messages or None."""
    if what == "picker":
        msg = linelib.picker(con, site)
    elif what == "guide":
        msg = linelib.guide_card(con, site)
    elif what == "form":
        msg = linekit.enrol_reply(con, "สมัครเรียน", site, src)
    elif what == "menu":
        msg = notify.chat_menu(con, linked, site)
    else:
        msg = {"type": "text", "text": text} if text else None
    if not msg:
        return None
    if isinstance(msg, str):
        msg = {"type": "text", "text": msg[:4900]}
    msgs = msg if isinstance(msg, list) else [msg]
    if what != "menu":                            # buttons under it, so they can answer with a tap
        msgs[-1] = notify.with_buttons(con, msgs[-1], linked, site)
    return [linekit.personalize(con, m, src) for m in msgs][:5]


def line_webhook(environ, start):
    try:
        n = min(int(environ.get("CONTENT_LENGTH") or 0), MAX_BODY)
    except ValueError:
        n = 0
    raw = environ["wsgi.input"].read(n) if n else b""
    with _lock, db() as con:
        cfg = notify.line_config(con)
        if not cfg.get("secret") or not notify.verify_signature(cfg["secret"], raw, environ.get("HTTP_X_LINE_SIGNATURE")):
            # r77.006: remember that LINE knocked but the saved channel secret did not match (shown on the LINE page)
            if environ.get("HTTP_X_LINE_SIGNATURE") and time.time() - float(get_kv(con, "line_bad_sig", 0) or 0) > 60:
                set_kv(con, "line_bad_sig", time.time())
            return respond(start, "401 Unauthorized", {"error": "bad signature"})
        try:
            events = json.loads(raw or b"{}").get("events", [])
        except json.JSONDecodeError:
            return respond(start, "400 Bad Request", {"error": "bad json"})
        set_kv(con, "line_last_webhook", time.time())
        try:
            linechat.log_events(con, events)            # the chat history staff read in the back office
        except Exception:
            pass
        replies = notify.webhook(con, events, cfg, notify.public_site(get_kv(con, "siteUrl", "")))
        who = {e.get("replyToken"): (e.get("source") or {}).get("userId") for e in events}
        try:
            for token, msg in replies:
                linechat.log_out(con, who.get(token), msg)
        except Exception:
            pass
        try:   # r77.009: a command word that got no automatic answer says why, in that person's chat (back office only)
            answered = {t for t, _ in replies}
            for e in events:
                src, m = (e.get("source") or {}).get("userId"), (e.get("message") or {})
                low = (m.get("text") or "").strip().lower()
                if e.get("type") != "message" or not src or e.get("replyToken") in answered or low not in notify.COMMAND_WORDS:
                    continue
                why = notify.no_answer_reason(con, src)
                linechat.log(con, src, "note", "note", "⚠️ ไม่ได้ตอบอัตโนมัติ: " + why)
        except Exception:
            pass
        alert_jobs = []
        try:   # r77.017: someone asked for a person, or typed something the automatic replies did not answer
            answered = {t for t, _ in replies} - notify.UNANSWERED
            for e in events:
                src, m = (e.get("source") or {}).get("userId"), (e.get("message") or {})
                if e.get("type") != "message" or not src or (e.get("source") or {}).get("type", "user") != "user":
                    continue
                c = con.execute("SELECT display_name, hidden FROM line_contacts WHERE line_user_id=?", (src,)).fetchone()
                if c and c["hidden"]:
                    continue
                text = (m.get("text") or "").strip()
                low = text.lower()
                asks = len(text) > 6 and any(w in low for w in ASK_WORDS)     # a real question, even if a card answered it
                kind = "staff" if low in notify.STAFF_WORDS else "message" if ((e.get("replyToken") not in answered or asks) and low not in notify.COMMAND_WORDS) else None
                if kind == "message" and not text:
                    text = {"image": "📷 (รูปภาพ)", "sticker": "(สติกเกอร์)", "file": "📎 (ไฟล์)", "audio": "🎤 (เสียง)", "video": "🎬 (วิดีโอ)", "location": "📍 (ตำแหน่ง)"}.get(m.get("type"), "")
                    if m.get("type") == "sticker":
                        kind = None                    # a sticker alone is not worth an alert
                if kind:
                    job = staffalert.fire(con, kind, src, (c["display_name"] if c else "") or "", "" if kind == "staff" else text, "#/linechat?u=" + src)
                    if job:
                        alert_jobs.append(job)
            if alert_jobs:
                alert_site, alert_smtp = notify.public_site(get_kv(con, "siteUrl", "")), get_kv(con, "smtp", {})
        except Exception as ex:  # noqa: BLE001
            print("staff alert error", repr(ex), file=sys.stderr)
            alert_jobs = []
        srcs = {(e.get("source") or {}).get("userId") for e in events}
        want = [x for x in srcs if x and notify.needs_profile(con, x)]
        menu_jobs = notify.take_menu_jobs()
        owner_jobs = lineowner.take_jobs() + [(src, "link") for src, _ in menu_jobs if src in notify.OWNER_LINES]
        owner_plan = lineowner.menu_plan(con, owner_jobs) if owner_jobs else None
        owner_changed, lineowner.changed[0] = lineowner.changed[0], False
        if owner_changed:                       # r77.046: a lesson was changed from an owner's LINE — same follow-up as the back office
            summary_timer(con)
            try:
                gcal_soon(get_kv(con, "gcal", {}) or {}, con)
            except Exception:
                pass
        season = get_kv(con, "lineSeason", None) if menu_jobs or owner_plan else None
        msite = notify.public_site(get_kv(con, "siteUrl", "")) if menu_jobs or owner_plan else ""
    for job in alert_jobs:
        threading.Thread(target=_alert_send, args=(job, cfg.get("token"), alert_smtp, alert_site), daemon=True).start()
    failed = []
    for token, msg in replies:   # reply messages are free on LINE OA
        code, body = notify.line_request(cfg["token"], "/v2/bot/message/reply", {"replyToken": token, "messages": (msg[:5] if isinstance(msg, list) else [msg if isinstance(msg, dict) else {"type": "text", "text": msg[:4900]}])})
        if code != 200:
            failed.append((who.get(token), code, body))
    if replies and len(failed) < len(replies):   # r77.045: an answer got through — an old refusal no longer shows on the LINE check
        try:
            with _lock, db() as con:
                set_kv(con, "line_reply_ok", time.time())
        except Exception:
            pass
    if failed:   # r77.009: LINE refused the answer, so the person saw nothing; say so in their chat and on the LINE check
        try:
            with _lock, db() as con:
                for src, code, body in failed:
                    linechat.log(con, src, "note", "note", f"⚠️ LINE ไม่รับคำตอบ (HTTP {code}) — ลูกค้าไม่เห็นข้อความนี้: {str(body)[:200]}")
                set_kv(con, "line_reply_err", {"at": time.time(), "code": code, "body": str(body)[:300]})
        except Exception:
            pass
    if menu_jobs and cfg.get("token"):   # Thai / English chosen in the chat: the menu at the bottom follows (free)
        try:
            notify.relink_menus(cfg["token"], msite, season, menu_jobs)
        except Exception:
            pass
    if owner_changed:
        kick()
    if owner_plan and cfg.get("token"):   # r77.046: the owner menu for owner LINEs (or the normal menu back)
        _owner_menus(cfg["token"], msite, owner_plan)
    if want and cfg.get("token"):   # the person's LINE name and picture, so staff can recognise them (free)
        profs = notify.fetch_profiles(cfg["token"], want)
        with _lock, db() as con:
            first = {x for x in want if notify.lang_of(con, x) == "th"}
            for x in want:
                notify.save_profile(con, x, profs.get(x, {}))
            newly = [(x, "en") for x in first if notify.lang_of(con, x) == "en"]       # their LINE app is in English
            season = get_kv(con, "lineSeason", None) if newly else None
            msite = notify.public_site(get_kv(con, "siteUrl", "")) if newly else ""
        if newly:
            try:
                notify.relink_menus(cfg["token"], msite, season, newly)
            except Exception:
                pass
    return respond(start, "200 OK", {"ok": True})


def _owner_menus(token, site, plan):
    """r77.046: link the owner menu (outside the lock); what LINE said is kept for the back office (r77.047)."""
    try:
        ids, report = lineowner.apply_menus(token, site, plan)
    except Exception as ex:  # noqa: BLE001
        print("owner menu error", repr(ex), file=sys.stderr)
        ids, report = None, {"ok": False, "linked": 0, "info": repr(ex)[:300], "at": time.time()}
    if ids or report:
        with _lock, db() as con:
            if ids:
                set_kv(con, lineowner.MENU_KEY, ids)
            if report:
                set_kv(con, "lineOwnerMenuLast", report)
    return report


def L_(lang, en, th):
    return en if lang == "en" else th


def season_public(season):
    """The festival menu as the back office shows it (without LINE user ids)."""
    return {k: v for k, v in season.items() if k != "lineIds"} if season else None


def season_people(con):
    """Everyone who can get a festival menu: people linked to LINE (with their names and roles), then LINE
    friends who have not linked yet. Keys only — no LINE ids leave the server."""
    out, seen, users = [], set(), load_col(con, "users")
    for r in con.execute("SELECT user_id, line_user_id FROM line_users"):
        u = get_rec(con, "users", r["user_id"]) or {}
        if u.get("active") is False:
            continue
        seen.add(r["line_user_id"])
        kids = [x.get("nick") or x.get("name") for x in users if x.get("guardianId") == r["user_id"]] if u.get("role") == "parent" else []
        out.append({"key": "u:" + r["user_id"], "name": u.get("name") or "?", "role": u.get("role") or "", "kids": [k for k in kids if k][:4]})
    for r in con.execute("SELECT line_user_id, display_name FROM line_contacts WHERE hidden=0 AND followed=1 ORDER BY last_at DESC"):
        if r["line_user_id"] not in seen:
            out.append({"key": "c:" + r["line_user_id"], "name": r["display_name"] or "LINE", "role": "friend", "kids": []})
    return out


def season_line_ids(con, keys):
    ids = []
    for k in [str(x) for x in keys][:5000]:
        if k.startswith("u:"):
            r = con.execute("SELECT line_user_id FROM line_users WHERE user_id=?", (k[2:],)).fetchone()
            if r:
                ids.append(r["line_user_id"])
        elif k.startswith("c:") and con.execute("SELECT 1 FROM line_contacts WHERE line_user_id=?", (k[2:],)).fetchone():
            ids.append(k[2:])
    return list(dict.fromkeys(ids))


def season_tick():
    """After its last day, a festival menu goes away by itself and everyone has the normal menu again."""
    with _lock, db() as con:
        season = get_kv(con, "lineSeason", None)
        if not season or not season.get("until") or season["until"] >= datetime.now(BKK).strftime("%Y-%m-%d"):
            return
        token = notify.line_config(con).get("token")
    if token:
        notify.season_end(token, season)
    with _lock, db() as con:
        en = notify.everyone(con)
        site = notify.public_site(get_kv(con, "siteUrl", ""))
    if token and en:
        notify.relink_menus(token, site, None, en)
    with _lock, db() as con:
        if (get_kv(con, "lineSeason", None) or {}).get("id") == season.get("id"):
            set_kv(con, "lineSeason", None)
            audit(con, {"id": "system", "name": "System", "role": "admin"}, f"LINE festival menu \"{season.get('title')}\" ended after its last day ({season['until']})")


def _line_why(code, raw):
    try:
        return notify.line_err(code, json.loads(raw))
    except (ValueError, TypeError):
        return f"LINE {code}: {str(raw)[:200]}"


def line_admin_request(environ, start, path, body=None):
    """LINE set-up and loading friends' names: the calls to LINE run without holding the site lock."""
    with _lock, db() as con:
        me = session_user(con, environ)
        if not me or me.get("role") != "admin":
            return respond(start, "403 Forbidden", {"error": "admin only"})
        lc = notify.line_config(con)
        known = {r[0] for r in con.execute("SELECT line_user_id FROM line_contacts")}
    if not lc.get("token"):
        if path == "line/check":
            return respond(start, "200 OK", {"configured": False})
        return respond(start, "400 Bad Request", {"error": "Save the Channel access token first"})
    if path == "line/ownermenu":       # r77.047: give every owner LINE the owner menu again (the menu is remade if LINE lost it)
        with _lock, db() as con:
            jobs = [(o["lineId"], "link") for o in lineowner.load(con)["owners"]]
            if body and body.get("remake"):
                set_kv(con, lineowner.MENU_KEY, {})
            plan = lineowner.menu_plan(con, jobs) if jobs else None
            site = notify.public_site(get_kv(con, "siteUrl", ""))
        if not plan:
            return respond(start, "400 Bad Request", {"error": "no owner LINE yet"})
        rep = _owner_menus(lc["token"], site, plan) or {}
        with _lock, db() as con:
            audit(con, me, "Owner LINE menu sent again: " + ("ok" if rep.get("ok") else "failed " + str(rep.get("info") or "")[:120]))
        return respond(start, "200 OK", rep)
    if path == "line/check":           # opened the LINE page: is everything connected? (read-only)
        code, bot = notify.line_call(lc["token"], "GET", "/v2/bot/info")
        wcode, wh = notify.line_call(lc["token"], "GET", "/v2/bot/channel/webhook/endpoint") if code == 200 else (0, {})
        with _lock, db() as con:
            st = notify.settings(con)
            out = {"configured": True, "tokenOk": code == 200, "tokenCode": code, "account": {"name": bot.get("displayName", ""), "basicId": bot.get("basicId", "")} if code == 200 else {},
                   "webhookUrl": wh.get("endpoint", ""), "webhookActive": bool(wh.get("active")),
                   "webhookOk": str(wh.get("endpoint", "")).startswith("https://") and str(wh.get("endpoint", "")).endswith("/api/line/webhook"),
                   "hasSecret": bool(lc.get("secret")), "lastWebhook": get_kv(con, "line_last_webhook", 0), "badSecretAt": get_kv(con, "line_bad_sig", 0), "replyErr": get_kv(con, "line_reply_err", None), "replyOk": get_kv(con, "line_reply_ok", 0),
                   "used": notify.line_used(con), "quota": st.get("quota", 300), "toMatch": notify.to_match_count(con)}
        out["richMenu"] = notify.richmenu_status(lc["token"])[0] if code == 200 else False
        return respond(start, "200 OK", out)
    if path == "line/richmenu":        # the default menu at the bottom of the chat: make it, or take it away
        body = body or {}
        site = notify.public_site(site_url(environ))
        if body.get("remove"):
            notify.remove_richmenu(lc["token"])
            with _lock, db() as con:
                audit(con, me, "LINE menu removed")
            return respond(start, "200 OK", {"ok": True, "removed": True})
        img = None
        if body.get("image"):
            try:
                img = binascii.a2b_base64(str(body["image"]).split(",")[-1])
            except (binascii.Error, ValueError):
                return respond(start, "400 Bad Request", {"error": "picture not readable"})
        if not site.startswith("https://"):
            with _lock, db() as con:
                site = notify.public_site(get_kv(con, "siteUrl", "")) or site
        with _lock, db() as con:
            season = get_kv(con, "lineSeason", None)
        if season and season.get("mode") == "all":   # the standard menu takes the place of the special menu for everyone:
            notify.season_end(lc["token"], season)    # end it properly, so the back office never says it is still on
            with _lock, db() as con:
                set_kv(con, "lineSeason", None)
                audit(con, me, f"LINE festival menu \"{season.get('title')}\" replaced by the standard menu")
        steps = notify.setup_richmenu(lc["token"], site, img)
        if all(x["ok"] for x in steps):     # people who chose English get the new English menu at once
            with _lock, db() as con:
                en, season = notify.everyone(con), get_kv(con, "lineSeason", None)
            try:
                notify.relink_menus(lc["token"], site, season, en)
            except Exception:
                pass
        with _lock, db() as con:
            audit(con, me, "LINE menu: " + ", ".join(f"{x['step']} {'ok' if x['ok'] else 'failed'}" for x in steps))
        return respond(start, "200 OK", {"steps": steps, "ok": all(x["ok"] for x in steps)})
    if path == "line/season":          # a menu for a festival or occasion: to everyone or to chosen people
        body = body or {}
        if environ.get("REQUEST_METHOD") == "GET":
            with _lock, db() as con:
                season = get_kv(con, "lineSeason", None)
                if "check=1" not in environ.get("QUERY_STRING", ""):
                    return respond(start, "200 OK", {"season": season_public(season), "people": season_people(con)})
                ppl = []
                for r in ([] if "quick=1" in environ.get("QUERY_STRING", "") else con.execute("SELECT user_id, line_user_id FROM line_users")):
                    u = get_rec(con, "users", r["user_id"]) or {}
                    if u.get("active") is not False:
                        ppl.append((u.get("nick") or u.get("name") or "?", r["line_user_id"]))
            return respond(start, "200 OK", notify.season_check(lc["token"], season, ppl))
        with _lock, db() as con:
            old = get_kv(con, "lineSeason", None)
            site = notify.public_site(site_url(environ))
            if not site.startswith("https://"):
                site = notify.public_site(get_kv(con, "siteUrl", "")) or site
            to = body.get("to")
            ids = None if to == "all" else season_line_ids(con, to if isinstance(to, list) else [])
        if body.get("action") == "end":
            if old:
                notify.season_end(lc["token"], old)
            with _lock, db() as con:
                en = notify.everyone(con)
            notify.relink_menus(lc["token"], site, None, en)
            with _lock, db() as con:
                set_kv(con, "lineSeason", None)
                audit(con, me, "LINE festival menu ended" + (f": {old.get('title')}" if old else ""))
            return respond(start, "200 OK", {"ok": True})
        if ids is not None and not ids:
            return respond(start, "400 Bad Request", {"error": "choose at least one person who is on LINE"})
        title = str(body.get("title") or "").strip()[:60] or "เมนูพิเศษ"
        promo = body.get("promo") if isinstance(body.get("promo"), dict) else None
        promo = {"label": str(promo.get("label") or "")[:20], "url": str(promo.get("url") or "").strip()[:900]} if promo and promo.get("url") else None
        until = str(body.get("until") or "")
        until = until if re.fullmatch(r"\d{4}-\d{2}-\d{2}", until) else ""
        try:
            img = binascii.a2b_base64(str(body.get("image") or "").split(",")[-1])
        except (binascii.Error, ValueError):
            return respond(start, "400 Bad Request", {"error": "picture not readable"})
        layout = body.get("layout") if body.get("layout") in notify.SEASON_LAYOUTS else "g6"
        tiles, why = notify.season_tiles(site, body.get("tiles"), len(notify.SEASON_LAYOUTS[layout]))
        if why:
            return respond(start, "400 Bad Request", {"error": why})
        if layout != "g6" and not tiles:
            return respond(start, "400 Bad Request", {"error": "buttons are needed for this layout"})
        tabs = None
        if isinstance(body.get("tabs"), dict):          # two tabs: tab A = this menu, tab B = a second menu
            tb = body["tabs"]
            labels = [re.sub(r"\s+", " ", str(x or "")).strip()[:20] for x in (tb.get("labels") or [])[:2]]
            if len(labels) != 2 or not all(labels):
                return respond(start, "400 Bad Request", {"error": "give both tabs a name"})
            try:
                img2 = binascii.a2b_base64(str(tb.get("image") or "").split(",")[-1])
            except (binascii.Error, ValueError):
                return respond(start, "400 Bad Request", {"error": "tab B picture not readable"})
            tiles2, why = notify.season_tiles(site, tb.get("tiles"))
            if why:
                return respond(start, "400 Bad Request", {"error": "tab B: " + why})
            tabs = {"labels": labels, "image": img2, "tiles": tiles2}
        img_en = None
        if body.get("imageEn") and not tabs:
            try:
                img_en = binascii.a2b_base64(str(body.get("imageEn") or "").split(",")[-1])
            except (binascii.Error, ValueError):
                img_en = None
        ok, steps, rid, rid_en = notify.season_start(lc["token"], site, img, str(body.get("bar") or title)[:14], promo, ids, old, tiles, tabs, layout,
                                                     image_en=img_en, bar_en=str(body.get("barEn") or "Menu")[:14])
        if ok:
            new_season = {"id": rid, "enId": rid_en, "mode": "all" if ids is None else "some", "lineIds": ids or []}
            with _lock, db() as con:
                en = notify.everyone(con)
            if en:
                notify.relink_menus(lc["token"], site, new_season, en)
        with _lock, db() as con:
            if ok:
                set_kv(con, "lineSeason", {"id": rid, "enId": rid_en, "title": title, "theme": str(body.get("theme") or "")[:20], "promo": promo, "libId": re.sub(r"[^A-Za-z0-9]", "", str(body.get("libId") or ""))[:20],
                                           "mode": "all" if ids is None else "some", "lineIds": ids or [], "count": len(ids or []),
                                           "until": until, "at": time.time(), "by": me.get("name", ""),
                                           "buttons": [str((x or {}).get("label") or "")[:20] for x in tiles] if tiles else [],
                                           "tabs": tabs["labels"] if tabs else []})
            elif old:
                set_kv(con, "lineSeason", None)        # the old one was ended before the new one failed
            audit(con, me, f"LINE festival menu \"{title}\" to " + ("everyone" if ids is None else f"{len(ids)} people") + ": " +
                  ", ".join(f"{x['step']} {'ok' if x['ok'] else 'failed'}" for x in steps))
        note = str(body.get("announce") or "").strip()[:500]
        if ok and note:                     # optional: a chat message so people open the chat and see the new menu
            msg = {"messages": [{"type": "text", "text": note}]}
            if ids is None:
                code, _ = notify.line_request(lc["token"], "/v2/bot/message/broadcast", msg)
                steps.append({"step": "announce", "ok": code == 200, "info": "" if code == 200 else f"LINE {code}"})
            else:
                okn = 0
                for i in range(0, len(ids), 500):
                    code, _ = notify.line_request(lc["token"], "/v2/bot/message/multicast", dict(msg, to=ids[i:i + 500]))
                    okn += len(ids[i:i + 500]) if code == 200 else 0
                steps.append({"step": "announce", "ok": okn == len(ids), "info": f"{okn}/{len(ids)}"})
            with _lock, db() as con:
                audit(con, me, "LINE festival menu announced in chat: " + ("ok" if steps[-1]["ok"] else "failed " + steps[-1]["info"]))
        return respond(start, "200 OK", {"ok": ok, "steps": steps})
    if path == "line/kit/send":        # course cards as one swipeable message: to everyone or to chosen people
        body = body or {}
        with _lock, db() as con:
            cfg = linekit.config(con)
            site = notify.public_site(site_url(environ))
            if not site.startswith("https://"):
                site = notify.public_site(get_kv(con, "siteUrl", "")) or site
            to = body.get("to")
            ids = None if to == "all" else season_line_ids(con, to if isinstance(to, list) else [])
            item = linelib.find(linelib.load(con), str(body.get("id") or "")) if body.get("id") else None
        if item and item["kind"] == "cards":
            cfg = dict(cfg, cards=item["data"]["cards"], look=item["data"]["look"])
        codes = body.get("codes") if isinstance(body.get("codes"), list) else None
        cards = [c for c in cfg["cards"] if codes is None or c["code"] in codes]
        if not cards:
            return respond(start, "400 Bad Request", {"error": "choose at least one course card"})
        if not site.startswith("https://"):
            return respond(start, "400 Bad Request", {"error": "needs the https web address (Settings → Website address)"})
        if ids is not None and not ids:
            return respond(start, "400 Bad Request", {"error": "choose at least one person who is on LINE"})
        msgs = []
        intro = str(body.get("intro") or "").strip()[:500]
        if intro:
            msgs.append({"type": "text", "text": intro})
        car = linekit.carousel(site, cards, cfg["form"]["on"], look=cfg["look"])
        msgs.append(linekit.with_quick(car, site, cfg) if cfg["qr"]["on"] else car)
        if ids is None:
            code, info = notify.line_request(lc["token"], "/v2/bot/message/broadcast", {"messages": msgs})
            ok, sent = code == 200, "everyone"
            info = "" if ok else _line_why(code, info)
        else:
            okn, info = 0, ""
            for i in range(0, len(ids), 500):
                code, t = notify.line_request(lc["token"], "/v2/bot/message/multicast", {"to": ids[i:i + 500], "messages": msgs})
                okn += len(ids[i:i + 500]) if code == 200 else 0
                info = info or ("" if code == 200 else _line_why(code, t))
            ok, sent = okn == len(ids), f"{okn}/{len(ids)} people"
        with _lock, db() as con:
            if ok and item:
                linelib.mark_sent(con, item["id"], "all" if ids is None else f"{len(ids)}")
            audit(con, me, f"LINE course cards sent ({len(cards)} cards) to {sent}: " + ("ok" if ok else "failed " + info))
        return respond(start, "200 OK", {"ok": ok, "info": info, "sent": sent})
    if path == "enquiries/line":       # staff answer an applicant in their LINE chat (the form came from LINE)
        body = body or {}
        text = str(body.get("text") or "").strip()[:2000]
        with _lock, db() as con:
            uid = linekit.line_user_of(con, str(body.get("id") or "")[:40])
        if not uid or not text:
            return respond(start, "400 Bad Request", {"error": "this form is not linked to LINE" if not uid else "write a message"})
        code, info = notify.line_request(lc["token"], "/v2/bot/message/push", {"to": uid, "messages": [{"type": "text", "text": text}]})
        with _lock, db() as con:
            audit(con, me, "LINE message to an applicant: " + ("ok" if code == 200 else f"failed {code}"))
            if code == 200:
                linekit.mark(con, str(body.get("id") or "")[:40], "contacted")
        return respond(start, "200 OK", {"ok": code == 200, "info": "" if code == 200 else _line_why(code, info)})
    if path == "line/setup":
        site = site_url(environ)
        local = site.startswith("http://localhost") or site.startswith("http://127.")
        steps, info = notify.setup_line(lc["token"], ("" if local else site) + "/api/line/webhook")
        with _lock, db() as con:
            lc = notify.line_config(con)
            if info.get("basicId") and not lc.get("basicId"):
                lc["basicId"] = info["basicId"]; set_kv(con, "line", lc)
            if not local and site.startswith("https://"):
                set_kv(con, "siteUrl", site)
            audit(con, me, "LINE set-up: " + ", ".join(f"{x['step']} {'ok' if x['ok'] else 'failed'}" for x in steps))
            last = get_kv(con, "line_last_webhook", 0)
        return respond(start, "200 OK", {"steps": steps, "account": info, "hasSecret": bool(lc.get("secret")), "lastWebhook": last})
    ids, why = notify.follower_ids(lc["token"])
    if why:
        return respond(start, "200 OK", {"added": 0, "total": 0, "reason": why})
    new = [x for x in ids if x not in known][:150]          # at most 150 names per press (LINE calls take time)
    profs = notify.fetch_profiles(lc["token"], new, limit=150)
    with _lock, db() as con:
        n = notify.add_friends(con, {x: profs.get(x, {}) for x in new})
        audit(con, me, f"Loaded {n} LINE friends' names")
    return respond(start, "200 OK", {"added": n, "total": len(ids), "more": len([x for x in ids if x not in known]) - len(new)})


def cron(environ, start):
    q = parse_qs(environ.get("QUERY_STRING", ""))
    with _lock, db() as con:
        key = get_kv(con, "cron_key", None)
    if not key or not hmac.compare_digest((q.get("key") or [""])[0].encode(), key.encode()):
        return respond(start, "403 Forbidden", {"error": "bad key"})
    try:                 # r77.036: shown on the lesson-summary page, so staff can see the timer is running
        with _lock, db() as con:
            set_kv(con, "cron_last", {"at": time.time(), "by": str(environ.get("HTTP_USER_AGENT") or "")[:40]})
    except Exception:  # noqa: BLE001
        pass
    if not _cron_run.acquire(blocking=False):
        return respond(start, "200 OK", {"ok": True, "running": True})
    threading.Thread(target=_cron_work, daemon=True).start()
    return respond(start, "200 OK", {"ok": True, "started": True})


_cron_run = threading.Lock()


def _cron_work():
    """r77.023: the timer's work, in the background (the timer link never keeps a web worker busy)"""
    try:
        try:
            with _lock, db() as con:
                auto_complete(con)
        except Exception as e:  # noqa: BLE001
            print("auto-complete error", repr(e), file=sys.stderr)
        run_notifications(with_reminders=True)
        learning.tick()
        gcal_catch_up()
        try:                      # on a host the timer link is the only clock: checked copies of the data as well
            daily_backup()
            latest_backup()
        except Exception as e:  # noqa: BLE001
            print("backup error", repr(e), file=sys.stderr)
    except Exception as e:  # noqa: BLE001
        print("cron error", repr(e), file=sys.stderr)
    finally:
        _cron_run.release()
    wake_at_next_lesson_end()

# ---------------------------------------------------------------- calendar feeds (Google / Apple / Outlook subscribe)
# A secret link per feed: everything, one teacher or one learner. Calendar apps fetch it on their own and keep
# the lessons up to date; an admin can make a new link (the old one stops) at any time. Example records are left out.
FEED_TZ = timedelta(hours=7)          # Asia/Bangkok, no daylight saving
# One colour per learner's course (student + course; see class_marks): a coloured mark at the start of each lesson title, the event colour in Google Calendar (direct
# update, colorId 1-11) and COLOR for Apple/Outlook/Thunderbird. Courses get colours in the order they first started,
# so a new course never changes the colour of an existing one. (mark, css colour, Google colorId)
FEED_MARKS = [("🔵", "royalblue", "9"), ("🟢", "seagreen", "10"), ("🟠", "darkorange", "6"), ("🟣", "mediumpurple", "3"),
              ("🔴", "crimson", "11"), ("🟡", "goldenrod", "5"), ("🟦", "darkturquoise", "7"), ("🟩", "darkseagreen", "2"),
              ("🌸", "lightcoral", "4"), ("🟪", "plum", "1"), ("⚫", "dimgray", "8")]


def class_marks(enrolments):
    """"<studentId>|<courseCode>" -> (mark, css colour, Google colorId): every learner's course has its own colour,
    in the order they first started (a renewal of the same course keeps its colour; a new one never changes others).
    The back office calendar uses the same order and the same Google colours (calendar.js A.classMark)."""
    first = {}
    for e in enrolments:
        code = e.get("courseCode") or ""
        if not code or e.get("example"):
            continue
        key = f"{e.get('studentId') or ''}|{code}"
        k = str(e.get("startDate") or e.get("start") or e.get("createdAt") or "9999")
        if key not in first or k < first[key]:
            first[key] = k
    order = sorted(first, key=lambda c: (first[c], c))
    return {c: FEED_MARKS[i % len(FEED_MARKS)] for i, c in enumerate(order)}


def course_marks(enrolments):
    """Course code -> (mark, css colour, Google colorId), in the order courses first started."""
    first = {}
    for e in enrolments:
        code = e.get("courseCode") or ""
        k = str(e.get("startDate") or e.get("start") or e.get("createdAt") or "9999")
        if code and (code not in first or k < first[code]):
            first[code] = k
    order = sorted(first, key=lambda c: (first[c], c))
    return {c: FEED_MARKS[i % len(FEED_MARKS)] for i, c in enumerate(order)}


def _ics(s):
    return str(s or "").replace("\r", "").replace("\\", "\\\\").replace(";", "\\;").replace(",", "\\,").replace("\n", "\\n")


def _fold(line):
    b = line.encode("utf-8")
    if len(b) <= 74:
        return line
    out, cur = [], b""
    for ch in line:
        e = ch.encode("utf-8")
        if len(cur) + len(e) > 73:
            out.append(cur.decode("utf-8")); cur = b""
        cur += e
    out.append(cur.decode("utf-8"))
    return "\r\n ".join(out)


TH_DAY = ["จ.", "อ.", "พ.", "พฤ.", "ศ.", "ส.", "อา."]


def lesson_events(con, kind="all", who=""):
    """The lessons a calendar shows (shared by the .ics links and the direct Google Calendar update): one entry per
    lesson that will take place or took place. Cancelled and moved-away lessons are left out (the new lesson carries the
    change mark and reason). Read-only: nothing is written."""
    users = {u["id"]: u for u in load_col(con, "users")}
    all_e = load_col(con, "enrolments")
    enrs = {e["id"]: e for e in all_e if not e.get("example")}
    names = {c.get("code"): (c.get("title") or {}).get("th") or (c.get("title") or {}).get("en") or "" for c in get_kv(con, "customCourses", []) or []}
    org = get_kv(con, "org", DEFAULT_ORG)
    marks_of = class_marks(all_e)
    changed_at = {r["id"]: r["updated_at"] for r in con.execute("SELECT id, updated_at FROM records WHERE col='sessions' AND archived=0")}
    all_s = load_col(con, "sessions")
    by_id = {x.get("id"): x for x in all_s}
    gone = ("cancelled", "rescheduled")

    # lesson number within its course: lessons that count, in date order ("ครั้งที่ 3/12")
    nums, per = {}, {}
    for x in all_s:
        if x.get("enrolmentId") in enrs and not x.get("example") and x.get("date") and (x.get("status") or "") not in gone:
            per.setdefault(x["enrolmentId"], []).append(x)
    for lst in per.values():
        lst.sort(key=lambda x: (x.get("date") or "", x.get("start") or "", x.get("id") or ""))
        for i, x in enumerate(lst):
            nums[x["id"]] = (i + 1, len(lst))

    def when(x):
        if not x or not x.get("date"):
            return "–"
        try:
            dd = datetime.strptime(x["date"], "%Y-%m-%d")
        except ValueError:
            return x["date"]
        return f"{TH_DAY[dd.weekday()]} {dd.day}/{dd.month}/{dd.year + 543 - 2500}" + (f" {x.get('start')}" if x.get("start") else "")

    def why(x):
        return f" · เหตุผล: {x['reason']}" if x and x.get("reason") else ""

    def marks(x):
        """the same change marks as the back office: symbol, label and what it replaces / why"""
        out = []
        if x.get("movedFrom"):
            fr = by_id.get(x["movedFrom"])
            out.append(("↩", "คาบที่ย้ายมา", f"แทนคาบ {when(fr)}" + why(fr)))
        if x.get("makeUpFor"):
            mk = by_id.get(x["makeUpFor"])
            out.append(("↺", "คาบชดเชย", f"แทนคาบ {when(mk)}" + why(mk)))
        if x.get("changedFrom"):
            out.append(("✎", "เปลี่ยนเวลา", f"เดิม {when(x['changedFrom'])}" + (f" · เหตุผล: {x['changeReason']}" if x.get("changeReason") else "")))
        if x.get("extraHours"):
            out.append(("+", "ชั่วโมงชดเชย", f"+{float(x['extraHours']):g} ชม."))
        return out

    out = []
    for s in all_s:
        e = enrs.get(s.get("enrolmentId"))
        if s.get("example") or not e or not s.get("date") or (s.get("status") or "") in gone:
            continue
        tid = s.get("teacherId") or e.get("teacherId") or ""
        if kind == "student" and e.get("studentId") != who or kind == "teacher" and tid != who or kind == "course" and e.get("courseCode") != who \
                or kind == "enrolment" and e.get("id") != who:          # r77.039: one learner's course
            continue
        try:
            day = datetime.strptime(s["date"], "%Y-%m-%d")
        except ValueError:
            continue
        stu = users.get(e.get("studentId")) or {}
        nick = stu.get("nick") or stu.get("name") or ""
        code = e.get("courseCode") or ""
        teacher = users.get(tid) or {}
        tname = teacher.get("nick") or teacher.get("name") or ""
        dot, colour, gcol = marks_of.get(f"{e.get('studentId') or ''}|{code}", ("⚪", "gray", "8"))
        n, total = nums.get(s["id"], (0, 0))
        parts = [f"{dot} {code}", nick if kind != "student" else (names.get(code) or "DeepDistrict")]
        if n:
            parts.append(f"ครั้งที่ {n}/{total}")
        if tname:
            parts.append(f"ครู{tname}")
        summary = " · ".join(p for p in parts if p)
        mk = marks(s)
        if mk:
            summary = "".join(m[0] for m in mk) + " " + mk[0][1] + " · " + summary
        status = s.get("status") or "scheduled"
        desc = [names.get(code) or code, f"{float(s.get('hours') or 0):g} ชม.",
                {"done": "เรียนแล้ว", "scheduled": "นัดเรียน", "noshow": "ขาดเรียน"}.get(status, status)]
        if n:
            desc.append(f"ครั้งที่ {n} จาก {total}")
        if nick and kind == "student":
            desc.append("นักเรียน " + nick)
        if tname:
            desc.append("ครู " + tname)
        else:
            desc.append("ครู: ยังไม่ได้ระบุ")
        desc += [f"{m[0]} {m[1]}: {m[2]}" for m in mk]
        try:
            ch = datetime.fromisoformat(changed_at.get(s["id"]) or "").astimezone(timezone.utc)
        except ValueError:
            ch = None
        start = end = None
        if s.get("start"):
            try:
                h, m = (s["start"].split(":") + ["0"])[:2]
                start = day.replace(hour=int(h), minute=int(m))
                end = start + timedelta(hours=float(s.get("hours") or 1))
            except ValueError:
                start = None
        if not start:
            summary += " (รอระบุเวลา)"
        out.append({"id": s["id"], "summary": summary, "description": " · ".join(desc), "date": day, "start": start, "end": end,
                    "location": "ออนไลน์" if s.get("mode") == "online" else (s.get("location") or org.get("name") or "DeepDistrict"),
                    "colour": colour, "gcolor": gcol, "code": code, "changed": ch})
    return out


def calendar_feed(con, feed):
    users = {u["id"]: u for u in load_col(con, "users")}
    names = {c.get("code"): (c.get("title") or {}).get("th") or (c.get("title") or {}).get("en") or "" for c in get_kv(con, "customCourses", []) or []}
    kind, _, who = (feed.get("scope") or "all").partition(":")
    stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    title = {"all": "DeepDistrict · ตารางเรียนทั้งหมด", "teacher": "DeepDistrict · ตารางสอน ", "student": "DeepDistrict · ตารางเรียน ",
             "course": "DeepDistrict · "}.get(kind, "DeepDistrict")
    if kind in ("teacher", "student"):
        u = users.get(who) or {}
        title += u.get("nick") or u.get("name") or ""
    if kind == "course":
        title += who + (" " + names[who] if names.get(who) else "")
    if kind == "enrolment":
        e = next((x for x in load_col(con, "enrolments") if x.get("id") == who), {})
        u = users.get(e.get("studentId")) or {}
        title = "DeepDistrict · " + (u.get("nick") or u.get("name") or "") + " · " + str(e.get("courseCode") or "")
    lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//DeepDistrict//Back office//TH", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
             "X-WR-CALNAME:" + _ics(title), "X-WR-TIMEZONE:Asia/Bangkok", "REFRESH-INTERVAL;VALUE=DURATION:PT1H", "X-PUBLISHED-TTL:PT1H"]
    fmt = lambda d: d.strftime("%Y%m%dT%H%M%SZ")
    for x in lesson_events(con, kind, who):
        ch = x["changed"]
        # UID = the lesson's id; SEQUENCE / LAST-MODIFIED rise with every change, so calendar apps replace the same event
        ev = ["BEGIN:VEVENT", "UID:" + x["id"] + "@deepdistrict", "DTSTAMP:" + (fmt(ch) if ch else stamp)]
        if ch:
            ev += ["LAST-MODIFIED:" + fmt(ch), "SEQUENCE:" + str(max(0, int(ch.timestamp()) - 1_700_000_000))]
        if x["start"]:
            ev += ["DTSTART:" + fmt(x["start"] - FEED_TZ), "DTEND:" + fmt(x["end"] - FEED_TZ)]
        else:
            ev += ["DTSTART;VALUE=DATE:" + x["date"].strftime("%Y%m%d"), "DTEND;VALUE=DATE:" + (x["date"] + timedelta(days=1)).strftime("%Y%m%d")]
        ev += ["SUMMARY:" + _ics(x["summary"]), "DESCRIPTION:" + _ics(x["description"]), "LOCATION:" + _ics(x["location"]),
               "COLOR:" + x["colour"], "CATEGORIES:" + _ics(x["code"]), "STATUS:CONFIRMED", "END:VEVENT"]
        lines += ev
    lines.append("END:VCALENDAR")
    return "\r\n".join(_fold(l) for l in lines) + "\r\n"


# ---------------------------------------------------------------- direct Google Calendar update
_gcal_timer = [None]


def gcal_run(by="system", enrolment=None):
    """Make the connected Google Calendar match the lessons now (in the background). -> False if a run is going.
    enrolment (r77.038): only that course — its events get the latest times and details, wrong / old ones are removed."""
    def job():
        res, err, course = None, None, None
        try:
            with _lock, db() as con:
                cfg = get_kv(con, "gcal", {}) or {}
                lessons = lesson_events(con, "all", "")
                scope = None
                if enrolment:
                    all_s = load_col(con, "sessions")
                    ids = {x.get("id") for x in all_s if x.get("enrolmentId") == enrolment}
                    scope = {"ids": ids, "all": {x.get("id") for x in all_s}}
                    lessons = [x for x in lessons if x["id"] in ids]
                    e = get_rec(con, "enrolments", enrolment) or {}
                    stu = get_rec(con, "users", e.get("studentId")) or {}
                    course = {"id": enrolment, "label": ((stu.get("nick") or stu.get("name") or "") + " · " + str(e.get("courseCode") or "")).strip(" ·")}
                else:
                    set_kv(con, "gcalDirty", 0)             # this run carries every change saved before now
            key = gcal.load_key(DATA_DIR)
            if not key or not cfg.get("calendarId"):
                raise gcal.GoogleError(0, "not connected")
            res = gcal.sync(key, cfg["calendarId"], lessons, progress=lambda d, t: gcal.STATE.update(done=d, total=t), scope=scope)
            if course:
                res["course"] = course
        except gcal.GoogleError as e:
            err = str(e)
        except Exception as e:  # noqa: BLE001  (shown to the admin, never crashes the site)
            err = type(e).__name__ + ": " + str(e)[:300]
        with _lock, db() as con:
            cfg = get_kv(con, "gcal", {}) or {}
            cfg["last"] = {"at": now_iso(), "by": by, "result": res, "error": err}
            set_kv(con, "gcal", cfg)
            if err or (res and (res["added"] or res["updated"] or res["removed"] or res.get("cleaned"))):
                audit(con, {"id": "system", "name": by}, "Google Calendar update" + (" (" + course["label"] + ")" if course else "") + ": " + (err or
                      f"+{res['added']} added, {res['updated']} updated, {res['removed']} removed, {res.get('cleaned', 0)} old imported copies removed"))
    return gcal.start(job)


def gcal_catch_up():
    """The timer's safety net: lessons changed but Google not updated yet (e.g. the host stopped the worker
    before the few-second wait ended) -> update now."""
    try:
        with _lock, db() as con:
            dirty, cfg = get_kv(con, "gcalDirty", 0) or 0, get_kv(con, "gcal", {}) or {}
        if dirty and time.time() - float(dirty) > 30 and cfg.get("auto") and cfg.get("calendarId") and not gcal.STATE["running"]:
            gcal_run("auto")
    except Exception as e:  # noqa: BLE001
        print("gcal catch-up error", repr(e), file=sys.stderr)


GCAL_DELAY = 4  # seconds: changes saved together (one dialog = several saves) go to Google in one run


def gcal_soon(cfg, con=None):
    """After lessons change: update Google Calendar a few seconds later (changes made together go in one run).
    Called inside a request (which already holds _lock), so it gets the settings from the caller.
    -> "soon" when an update is on its way, "ask" when connected but automatic updates are off, "" otherwise."""
    if not (cfg.get("calendarId") and gcal.key_path(DATA_DIR).exists()):
        return ""
    if not cfg.get("auto"):
        return "ask"
    if con is not None:                            # a note for the timer (cron) in case this process stops first
        set_kv(con, "gcalDirty", time.time())
    if _gcal_timer[0]:
        _gcal_timer[0].cancel()
    t = threading.Timer(GCAL_DELAY, lambda: gcal_run("auto"))
    t.daemon = True
    _gcal_timer[0] = t
    t.start()
    return "soon"


EMPTY_FEED = ("BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//DeepDistrict//Lessons//EN\r\nCALSCALE:GREGORIAN\r\n"
              "X-WR-CALNAME:DeepDistrict (old link - remove this calendar)\r\nEND:VCALENDAR\r\n")


def feed_request(environ, start, token):
    with _lock, db() as con:
        feeds = get_kv(con, "calFeeds", []) or []
        f = next((x for x in feeds if hmac.compare_digest(str(x.get("token", "")).encode(), token.encode())), None)
        if not f:
            # A link that was stopped or replaced answers with an EMPTY calendar (not "not found"), so Google
            # clears the lessons it copied from it instead of keeping an old second copy of every lesson.
            stopped = get_kv(con, "calFeedsStopped", []) or []
            if any(hmac.compare_digest(str(t).encode(), token.encode()) for t in stopped):
                return respond(start, "200 OK", EMPTY_FEED, "text/calendar; charset=utf-8", extra=[("Cache-Control", "no-cache")])
            return respond(start, "404 Not Found", "not found", "text/plain")
        body = calendar_feed(con, f)
    return respond(start, "200 OK", body, "text/calendar; charset=utf-8",
                   extra=[("Cache-Control", "no-cache"), ("Content-Disposition", 'inline; filename="deepdistrict.ics"')])


def api(environ, start, path):
    method = environ["REQUEST_METHOD"]
    if path == "line/webhook" and method == "POST":
        return line_webhook(environ, start)
    if path == "cron":
        return cron(environ, start)
    if path == "tick" and environ["REQUEST_METHOD"] in ("GET", "POST", "HEAD"):
        return tick(environ, start)
    if path.startswith("cal/") and path.endswith(".ics") and environ["REQUEST_METHOD"] in ("GET", "HEAD"):
        return feed_request(environ, start, path[4:-4])
    if method == "POST" and environ.get("HTTP_X_DD") != "1":       # blocks cross-site form posts (CSRF)
        return respond(start, "403 Forbidden", {"error": "missing header"})
    limit = MAX_BODY
    if path in OPEN_POSTS:
        limit = 64 * 1024                    # sign-in pages: small bodies only (nobody signed in yet)
    elif path == "restore":                  # a whole backup file: larger, and only read for a signed-in admin
        with _lock, db() as con:
            who = session_user(con, environ)
        if not who or who.get("role") != "admin":
            return respond(start, "403 Forbidden", {"error": "admin only"})
        limit = RESTORE_MAX
    try:
        body = read_json(environ, limit) if method == "POST" else {}
    except (ValueError, json.JSONDecodeError):
        return respond(start, "400 Bad Request", {"error": "file too large or not readable" if path == "restore" else "bad json"})
    if path == "login" and method == "POST":
        return login_request(environ, start, body)
    if (path in ("line/setup", "line/friends/load", "line/richmenu", "line/season", "line/kit/send", "enquiries/line", "line/ownermenu") and method == "POST") or (path in ("line/check", "line/season") and method == "GET"):
        return line_admin_request(environ, start, path, body)
    with _lock, db() as con:
        me = session_user(con, environ)
        has_admin = any(u.get("role") == "admin" for u in load_col(con, "users"))

        if path == "status":
            return respond(start, "200 OK", {"ok": True, "setup": not has_admin, "signedIn": bool(me), "version": VERSION, "signup": signup.is_open(con)})

        if path == "popups" and method == "GET":
            # public: the pop-up promotions live right now for this page (no personal data involved)
            page = (parse_qs(environ.get("QUERY_STRING", "")).get("page") or ["home"])[0][:20]
            return respond(start, "200 OK", {"items": popups.active(get_kv(con, "popups", popups.default()), page)}, extra=[("Cache-Control", "no-store")])

        if path == "catalog" and method == "GET":
            # public: what the website should show — course status/visibility and the edited
            # test-prep catalogue and university finder (hidden entries are never sent)
            return respond(start, "200 OK", public_catalog(con), extra=[("Cache-Control", "no-store")])

        pub = learning.public_routes(con, path, method, environ)
        if pub:
            return respond(start, pub[0], pub[1], extra=[("Cache-Control", "no-store")])

        if path == "consent" and method == "POST":
            # proof of cookie consent (PDPA): random reference, time, policy version and choices only —
            # no name, email, IP address or other personal data. Kept permanently.
            ref = str(body.get("id") or "")
            choices = body.get("choices") if isinstance(body.get("choices"), dict) else None
            if not re.fullmatch(r"[a-z0-9]{6,32}", ref) or choices is None:
                return respond(start, "400 Bad Request", {"error": "bad consent record"})
            clean = {k: bool(choices.get(k)) for k in ("necessary", "preferences", "analytics", "marketing")}
            ck = ("consent-ip", client_ip(environ))                     # r77.042: one visitor cannot flood the log
            if too_many_attempts(ck, 20):
                return respond(start, "200 OK", {"ok": True})
            note_failure(ck)
            if con.execute("SELECT COUNT(*) FROM consent_log").fetchone()[0] >= 500000:   # simple flood guard
                return respond(start, "200 OK", {"ok": True})
            con.execute("INSERT INTO consent_log (ref, at, received, version, choices, page) VALUES (?,?,?,?,?,?)",
                        (ref, str(body.get("at") or "")[:30], now_iso(), int(body.get("v") or 0), json.dumps(clean), str(body.get("page") or "")[:60]))
            return respond(start, "200 OK", {"ok": True})

        if path == "setup" and method == "POST":
            if has_admin:
                return respond(start, "409 Conflict", {"error": "already set up"})
            name, email, pw = (body.get("name") or "").strip(), (body.get("email") or "").strip(), body.get("password") or ""
            if not name or "@" not in email or len(pw) < 8:
                return respond(start, "400 Bad Request", {"error": "name, email and an 8+ character password are required"})
            u = {"id": "u" + secrets.token_hex(6), "role": "admin", "name": name, "email": email, "active": True, "createdAt": now_iso()}
            put_rec(con, "users", u, u["id"]); set_password(con, u["id"], pw)
            set_kv(con, "org", DEFAULT_ORG)
            audit(con, u, "Back office set up")
            return respond(start, "200 OK", {"ok": True}, extra=[cookie(environ, new_session(con, u["id"]), staff=True)])

        if path == "forgot" and method == "POST":
            email = str(body.get("email") or "").strip().lower()[:254]
            key, everyone = ("forgot", email), ("forgot", "*")
            if too_many_attempts(key, 3) or too_many_attempts(everyone, 300):   # 3 links per address, 300 for the whole site, per 15 minutes
                return respond(start, "429 Too Many Requests", {"error": "too many attempts, try again in 15 minutes"})
            note_failure(key); note_failure(everyone)
            mail = send_reset_link(con, environ, email) if "@" in email else bool(get_kv(con, "smtp", {}).get("host"))
            return respond(start, "200 OK", {"ok": True, "mail": mail, "minutes": RESET_MINUTES})

        if path == "enrol" and method == "GET":
            # public: what the enrolment form needs (is it open, the courses on the LINE cards) — no personal data
            info = dict(linekit.public_info(con))
            tok = (parse_qs(environ.get("QUERY_STRING", "")).get("u") or [""])[0]
            if tok:
                info["linked"] = bool(linekit.uid_of(con, tok))             # only yes/no: never who
            return respond(start, "200 OK", info, extra=[("Cache-Control", "no-store")])
        if path == "enrol" and method == "POST":
            # the enrolment form opened from LINE or the website: stores ONE enquiry for staff; no record is added or changed
            if not linekit.config(con)["form"]["on"]:
                return respond(start, "403 Forbidden", {"error": "closed"})
            if body.get("website"):                                     # hidden field: only robots fill it in
                return respond(start, "200 OK", {"ok": True})
            uid = linekit.uid_of(con, str(body.get("u") or ""))       # opened from a LINE chat reply: who sent it
            if not uid:
                body.pop("u", None)
            d, bad = linekit.clean(body)
            if bad:
                return respond(start, "400 Bad Request", {"error": "check", "field": bad})
            if uid:
                c = con.execute("SELECT display_name FROM line_contacts WHERE line_user_id=?", (uid,)).fetchone()
                d.update(lineUser=uid, lineName=(c["display_name"] if c else "") or "", src="line")
            ipkey, everyone = ("enrol-ip", client_ip(environ)), ("enrol", "*")
            if too_many_attempts(ipkey, 6) or too_many_attempts(everyone, 300):   # per 15 minutes
                return respond(start, "429 Too Many Requests", {"error": "too many attempts, try again in 15 minutes"})
            note_failure(ipkey); note_failure(everyone)
            got = linekit.add(con, d)
            if got == "full":
                return respond(start, "503 Service Unavailable", {"error": "full"})
            if got == "new":
                audit(con, None, "Enrolment form received (" + (d.get("courseCode") or "course") + ", from " + d["src"] + ")")
                hour = datetime.now(timezone.utc).strftime("%Y%m%d%H")
                for a in load_col(con, "users"):
                    if a.get("role") == "admin" and a.get("active", True) is not False and not a.get("example"):
                        notify.queue(con, a["id"], "signup", "📝 มีใบสมัครเรียนใหม่ — ดูที่ LINE → คอร์สในแชทและใบสมัคร",
                                     "📝 New enrolment form — see LINE → Course cards & form",
                                     key="enrol-" + hour, smtp_ready=bool(get_kv(con, "smtp", {}).get("host")))
                kick()
                _alert_now(con, "enquiry", uid or None, d.get("lineName") or d.get("learner") or "",
                           " · ".join(x for x in (d.get("learner"), d.get("course") or d.get("courseCode"), d.get("phone")) if x), "#/linekit")
            if uid and got in ("new", "updated"):
                lc = notify.line_config(con)
                if lc.get("token"):
                    note = {"type": "text", "text": ("✅ ได้รับใบสมัครเรียนแล้วค่ะ" if got == "new" else "✅ แก้ไขใบสมัครเรียนแล้วค่ะ") +
                            (f"\nคอร์ส: {d.get('course') or d.get('courseCode')}" if (d.get("course") or d.get("courseCode")) else "") +
                            f"\nผู้เรียน: {d['learner']}\nเจ้าหน้าที่จะติดต่อกลับในแชทนี้ ถ้าข้อมูลผิด แตะ “📝 สมัครเรียน” แล้วกรอกใหม่ได้เลย (จะแก้ใบเดิม)\n\n"
                            "Received — we will reply in this chat. To correct it, fill in the form again."}
                    threading.Thread(target=notify.line_request, args=(lc["token"], "/v2/bot/message/push", {"to": uid, "messages": [note]}), daemon=True).start()
            return respond(start, "200 OK", {"ok": True, "linked": bool(uid), "updated": got == "updated"})

        if path == "signup" and method == "POST":
            # a learner or parent asks for an account; nothing is added until an admin approves
            if not signup.is_open(con):
                return respond(start, "403 Forbidden", {"error": "closed"})
            if body.get("website"):                                     # hidden field: only robots fill it in
                return respond(start, "200 OK", {"ok": True})
            d, bad = signup.clean(body)
            if bad:
                return respond(start, "400 Bad Request", {"error": "check", "field": bad})
            key, ipkey, everyone = ("signup", d["email"]), ("signup-ip", client_ip(environ)), ("signup", "*")
            if too_many_attempts(key, 3) or too_many_attempts(ipkey, 5) or too_many_attempts(everyone, 60):   # per 15 minutes
                return respond(start, "429 Too Many Requests", {"error": "too many attempts, try again in 15 minutes"})
            note_failure(key); note_failure(ipkey); note_failure(everyone)
            got = signup.apply(con, d, load_col(con, "users"))
            if got == "full":
                return respond(start, "503 Service Unavailable", {"error": "full"})
            if got == "new":
                audit(con, None, "Sign-up request received (" + d["role"] + ")")
                hour = datetime.now(timezone.utc).strftime("%Y%m%d%H")    # at most one alert per hour, whatever the number of requests
                for a in load_col(con, "users"):
                    if a.get("role") == "admin" and a.get("active", True) is not False and not a.get("example"):
                        notify.queue(con, a["id"], "signup", "มีคำขอสมัครใช้งานใหม่ — ตรวจและอนุมัติที่ เมนูเพิ่มเติม → คำขอสมัครใช้งาน",
                                     "New sign-up request — check and approve it in More menus → Sign-up requests",
                                     key="signup-" + hour, smtp_ready=bool(get_kv(con, "smtp", {}).get("host")))
                kick()
            return respond(start, "200 OK", {"ok": True})               # the same answer whether or not the email has an account

        if path == "reset" and method == "POST":
            key = ("reset", "*")
            if too_many_attempts(key, 300):
                return respond(start, "429 Too Many Requests", {"error": "too many attempts, try again in 15 minutes"})
            pw = body.get("password") or ""
            if len(pw) < 8:
                return respond(start, "400 Bad Request", {"error": "password too short"})
            u = use_reset_link(con, str(body.get("token") or "")[:200], pw)
            if not u:
                note_failure(key)
                return respond(start, "400 Bad Request", {"error": "link expired"})
            return respond(start, "200 OK", {"ok": True, "email": u.get("email", "")})

        if path == "logout" and method == "POST":
            c = SimpleCookie(environ.get("HTTP_COOKIE", ""))
            if "dd_session" in c:
                con.execute("DELETE FROM auth_sessions WHERE token_hash=?", (token_hash(c["dd_session"].value),))
            return respond(start, "200 OK", {"ok": True}, extra=[cookie(environ, "", clear=True)])

        if not me:
            return respond(start, "401 Unauthorized", {"error": "sign in required"})

        out = learning.routes(con, me, path, method, body, environ)
        if out:
            if out[0] != "200 OK":
                con.rollback()
            return respond(start, out[0], out[1], extra=[("Cache-Control", "no-store")])

        if path == "bootstrap" and method == "GET":
            out = bootstrap(con, me)
            if me and me.get("role") == "admin":
                out["backup"] = backup_info()
            return respond(start, "200 OK", out)

        if path == "sync" and method == "POST":
            try:
                n = apply_sync(con, me, body)
            except Denied as e:
                con.rollback()
                return respond(start, "403 Forbidden", {"error": str(e)})
            kick()
            summary_timer(con)
            g = ""
            if n and any(body.get("upserts", {}).get(c) or body.get("deletes", {}).get(c) for c in ("sessions", "enrolments", "users", "customCourses")):
                g = gcal_soon(get_kv(con, "gcal", {}) or {}, con)
            return respond(start, "200 OK", {"ok": True, "changed": n, "gcal": g if me["role"] == "admin" else "", "held": notify.held_list(con) if me["role"] == "admin" else None})

        if path == "invite" and method == "POST":
            if me["role"] not in STAFF:
                return respond(start, "403 Forbidden", {"error": "staff only"})
            try:
                return respond(start, "200 OK", make_invite(con, environ, me, str(body.get("id") or "")[:40]))
            except ValueError as e:
                return respond(start, "400 Bad Request", {"error": str(e)})
            except Denied as e:
                return respond(start, "403 Forbidden", {"error": str(e)})

        if (path.startswith("line/kit") or path.startswith("enquiries")) and me["role"] != "admin":
            return respond(start, "403 Forbidden", {"error": "admin only"})
        if path.startswith("alerts"):             # r77.017: staff alerts — who asked for a person on LINE, new forms
            if me["role"] != "admin":
                return respond(start, "403 Forbidden", {"error": "admin only"})
            if path == "alerts" and method == "GET":
                staff = []
                for u in load_col(con, "users"):
                    if u.get("role") in STAFF and u.get("active", True) is not False and not u.get("example"):
                        staff.append({"id": u["id"], "name": u.get("nick") or u.get("name") or "", "role": u["role"], "line": notify.line_ok(con, u["id"])})
                return respond(start, "200 OK", {"open": staffalert.listing(con), "recent": staffalert.listing(con, False, 20), "count": staffalert.count_open(con),
                                                 "settings": staffalert.settings(con), "staff": staff, "smtp": bool(get_kv(con, "smtp", {}).get("host")),
                                                 "lineOk": bool(notify.line_config(con).get("token")), "lastError": get_kv(con, "staffAlertErr", None)},
                               extra=[("Cache-Control", "no-store")])
            if path == "alerts/count" and method == "GET":
                return respond(start, "200 OK", {"count": staffalert.count_open(con), "ts": staffalert.latest_ts(con),
                                                 "latest": (staffalert.listing(con, True, 1) or [None])[0]}, extra=[("Cache-Control", "no-store")])
            if path == "alerts/done" and method == "POST":
                staffalert.mark_done(con, str(body.get("id") or "")[:40], me.get("nick") or me.get("name") or "staff")
                return respond(start, "200 OK", {"ok": True, "count": staffalert.count_open(con)})
            if path == "alerts/settings" and method == "POST":
                cfg = staffalert.clean_settings(body)
                set_kv(con, "staffAlerts", cfg)
                audit(con, me, "Staff alerts saved (LINE to " + str(len(cfg["line"])) + " staff, email to " + str(len(cfg["email"])) + ")")
                return respond(start, "200 OK", {"settings": staffalert.settings(con)})
            if path == "alerts/test" and method == "POST":
                job = staffalert.fire(con, "message", None, me.get("nick") or me.get("name") or "", "ทดสอบการแจ้งเตือนเจ้าหน้าที่ · Staff alert test", "#/dashboard")
                if not job:
                    return respond(start, "400 Bad Request", {"error": "turn on 'new messages' first"})
                errs = []
                set_kv(con, "staffAlertErr", None)
                threading.Thread(target=_alert_send, args=(job, notify.line_config(con).get("token"), get_kv(con, "smtp", {}),
                                                           notify.public_site(get_kv(con, "siteUrl", ""))), daemon=True).start()
                return respond(start, "200 OK", {"ok": True, "line": len(job["line"]), "email": len(job["email"]), "errors": errs})
            return respond(start, "404 Not Found", {"error": "not found"})
        if path == "line/kit" and method == "GET":
            return respond(start, "200 OK", {"config": linekit.config(con), "enquiries": linekit.listing(con), "people": season_people(con),
                                             "site": notify.public_site(site_url(environ)) if site_url(environ).startswith("https://") else notify.public_site(get_kv(con, "siteUrl", ""))},
                           extra=[("Cache-Control", "no-store")])
        if path == "line/kit" and method == "POST":
            cfg, why = linekit.save(con, body)
            if why:
                return respond(start, "400 Bad Request", {"error": why})
            audit(con, me, f"LINE course cards saved ({len(cfg['cards'])} cards, quick reply {'on' if cfg['qr']['on'] else 'off'}, form {'on' if cfg['form']['on'] else 'off'})")
            return respond(start, "200 OK", {"config": cfg})
        if path == "enquiries/mark" and method == "POST":
            note = body.get("note") if isinstance(body.get("note"), str) else None
            if not linekit.mark(con, str(body.get("id") or "")[:40], str(body.get("status") or ""), note):
                return respond(start, "404 Not Found", {"error": "not found"})
            audit(con, me, "Enrolment form marked " + str(body.get("status")))
            return respond(start, "200 OK", {"ok": True, "new": linekit.count_new(con)})
        if path == "enquiries/edit" and method == "POST":
            if not linekit.edit(con, str(body.get("id") or "")[:40], body.get("data") if isinstance(body.get("data"), dict) else {}):
                return respond(start, "404 Not Found", {"error": "not found"})
            audit(con, me, "Enrolment form contact details corrected")
            return respond(start, "200 OK", {"ok": True})
        if path.startswith("line/lib") and me["role"] != "admin":
            return respond(start, "403 Forbidden", {"error": "admin only"})
        if path == "line/lib" and method == "GET":
            lib = linelib.with_current_cards(con)
            se = get_kv(con, "lineSeason", None)
            return respond(start, "200 OK", {"items": [linelib.public(x) for x in lib["items"]], "main": lib["main"],
                                             "trash": [dict(linelib.public(x), deletedAt=x.get("deletedAt")) for x in lib.get("trash") or []], "people": season_people(con), "autoPacks": get_kv(con, "lineLibAuto", []) or [],
                                             "season": season_public(se), "config": linekit.config(con), "newEnquiries": linekit.count_new(con),
                                             "site": notify.public_site(site_url(environ)) if site_url(environ).startswith("https://") else notify.public_site(get_kv(con, "siteUrl", ""))},
                           extra=[("Cache-Control", "no-store")])
        if path == "line/lib/save" and method == "POST":
            site = notify.public_site(site_url(environ))
            if not site.startswith("https://"):
                site = notify.public_site(get_kv(con, "siteUrl", "")) or "https://deepdistrict.si"
            it, why = linelib.save(con, body, site)
            if why:
                return respond(start, "400 Bad Request", {"error": why})
            audit(con, me, f"LINE library: saved {it['kind']} “{it['name']}”")
            return respond(start, "200 OK", {"item": linelib.public(it), "main": linelib.load(con)["main"]})
        if path == "line/lib/autopack" and method == "POST":     # a new ready-made set goes in by itself — once; deleted stays deleted
            pid = re.sub(r"[^a-z0-9]", "", str(body.get("pack") or ""))[:20]
            done = get_kv(con, "lineLibAuto", []) or []
            if not pid or pid in done:
                return respond(start, "200 OK", {"item": None, "autoPacks": done})
            site = notify.public_site(get_kv(con, "siteUrl", "")) or "https://deepdistrict.si"
            item = body.get("item") if isinstance(body.get("item"), dict) else {}
            it = None
            if not any(x["kind"] == "cards" and x["name"] == str(item.get("name") or "") for x in linelib.load(con)["items"]):
                req = {"id": "", "kind": "cards", "name": item.get("name"), "keyword": item.get("keyword"), "data": item.get("data")}
                it, why = linelib.save(con, req, site)
                if why and "word" in why:
                    it, why = linelib.save(con, dict(req, keyword=""), site)
                if why:
                    return respond(start, "400 Bad Request", {"error": why})
                audit(con, me, f"LINE library: ready-made set “{it['name']}” added by itself (new set)")
            set_kv(con, "lineLibAuto", done + [pid])
            return respond(start, "200 OK", {"item": linelib.public(it) if it else None, "autoPacks": done + [pid]})
        if path == "line/lib/copy" and method == "POST":
            it, why = linelib.copy(con, str(body.get("id") or "")[:20])
            if why:
                return respond(start, "400 Bad Request", {"error": why})
            audit(con, me, f"LINE library: copied “{it['name']}”")
            return respond(start, "200 OK", {"item": linelib.public(it)})
        if path == "line/lib/delete" and method == "POST":
            if not linelib.remove(con, str(body.get("id") or "")[:20]):
                return respond(start, "404 Not Found", {"error": "not found"})
            audit(con, me, "LINE library: moved an item to the trash")
            return respond(start, "200 OK", {"ok": True})
        if path == "line/lib/restore" and method == "POST":
            it, why = linelib.restore(con, str(body.get("id") or "")[:20])
            if why:
                return respond(start, "400 Bad Request", {"error": why})
            audit(con, me, f"LINE library: put back “{it['name']}” from the trash")
            return respond(start, "200 OK", {"item": linelib.public(it)})
        if path == "line/lib/purge" and method == "POST":
            if not linelib.purge(con, str(body.get("id") or "")[:20]):
                return respond(start, "404 Not Found", {"error": "not found"})
            audit(con, me, "LINE library: deleted an item for good")
            return respond(start, "200 OK", {"ok": True})
        if path == "line/lib/main" and method == "POST":
            if not linelib.set_main(con, str(body.get("id") or "")[:20]):
                return respond(start, "404 Not Found", {"error": "not found"})
            audit(con, me, "LINE library: main card set changed")
            return respond(start, "200 OK", {"ok": True})
        if path == "line/lib/sent" and method == "POST":
            linelib.mark_sent(con, str(body.get("id") or "")[:20], str(body.get("to") or "")[:40])
            return respond(start, "200 OK", {"ok": True})
        if path == "enquiries/delete" and method == "POST":
            if not linekit.remove(con, str(body.get("id") or "")[:40]):
                return respond(start, "404 Not Found", {"error": "not found"})
            audit(con, me, "Enrolment form deleted")
            return respond(start, "200 OK", {"ok": True, "new": linekit.count_new(con)})

        if path.startswith("signups") and me["role"] != "admin":
            return respond(start, "403 Forbidden", {"error": "admin only"})
        if path == "signups" and method == "GET":
            return respond(start, "200 OK", {"open": signup.is_open(con), "items": signup.pending(con, load_col(con, "users"))}, extra=[("Cache-Control", "no-store")])
        if path == "signups/open" and method == "POST":
            signup.set_open(con, bool(body.get("open")))
            audit(con, me, "Self sign-up on the sign-in screen: " + ("on" if body.get("open") else "off"))
            return respond(start, "200 OK", {"open": signup.is_open(con)})
        if path == "signups/decide" and method == "POST":
            sid, act = str(body.get("id") or "")[:40], body.get("action")
            d = signup.take(con, sid)
            if not d:
                return respond(start, "404 Not Found", {"error": "this request was already handled"})
            if act == "reject":
                signup.remove(con, sid)
                audit(con, me, "Turned down a sign-up request (" + d.get("role", "") + ")")
                return respond(start, "200 OK", {"ok": True})
            if act != "approve":
                return respond(start, "400 Bad Request", {"error": "bad request"})
            role = body.get("role") if body.get("role") in signup.ROLES else d["role"]
            if any((u.get("email") or "").strip().lower() == d["email"] for u in load_col(con, "users")):
                return respond(start, "409 Conflict", {"error": "this email already has an account — turn the request down, or ask the person to use Forgot password"})
            u = signup.new_user(d, role, now_iso())
            put_rec(con, "users", u, me["id"])                            # ONE new record; nothing existing is touched
            signup.remove(con, sid)
            audit(con, me, "Approved a sign-up: added " + u["name"] + " (" + role + ")")
            inv = make_invite(con, environ, me, u["id"])                  # the password is set only through the email owner's link
            return respond(start, "200 OK", dict(inv, ok=True, id=u["id"], name=u["name"]))

        if path == "password" and method == "POST":
            if not check_password(con, me["id"], body.get("old") or ""):
                return respond(start, "400 Bad Request", {"error": "current password is wrong"})
            if len(body.get("new") or "") < 8:
                return respond(start, "400 Bad Request", {"error": "password too short"})
            set_password(con, me["id"], body["new"]); audit(con, me, "Changed own password")
            return respond(start, "200 OK", {"ok": True}, extra=[cookie(environ, new_session(con, me["id"]), staff=me.get("role") in ("admin", "teacher"))])

        if path == "inbox" and method == "GET":
            rows = con.execute("SELECT id, at, event, text_th, text_en, read FROM notifications WHERE user_id=? AND email NOT LIKE 'held:%' AND line NOT LIKE 'held:%' AND email<>'skipped' ORDER BY at DESC LIMIT 60", (me["id"],)).fetchall()
            return respond(start, "200 OK", {"items": [dict(r) for r in rows]})
        if path == "inbox/read" and method == "POST":
            con.execute("UPDATE notifications SET read=1 WHERE user_id=?", (me["id"],))
            return respond(start, "200 OK", {"ok": True})
        if path == "pdpa/mine" and method == "GET":
            # r77.042 (PDPA): anyone signed in downloads their own data (a parent: with their children's), over their own
            # signed-in connection, so it never travels by chat or email. Read-only; noted in the log.
            audit(con, me, "Downloaded own data (PDPA)")
            return respond(start, "200 OK", pdpa.export(con, me["id"]), extra=[("Cache-Control", "no-store")])
        if path == "pdpa/requests" and method in ("GET", "POST"):
            # r77.042: the register of PDPA access requests (admins). Kept for good; never deleted.
            if me["role"] != "admin":
                return respond(start, "403 Forbidden", {"error": "admins only"})
            if method == "POST":
                try:
                    r = pdpa.save_request(con, body, me.get("name") or me["id"])
                except ValueError as e:
                    return respond(start, "400 Bad Request", {"error": str(e)})
                audit(con, me, "PDPA request " + r["id"] + " — " + r["state"] + " (" + (r.get("personName") or r.get("requester") or "") + ")")
            return respond(start, "200 OK", {"requests": pdpa.list_requests(con)}, extra=[("Cache-Control", "no-store")])
        if path == "line/owners" and method in ("GET", "POST"):
            # r77.046: Super User / owner LINE. Admins make the first Super User's code; after that Super Users add and
            # change people from LINE, and admins here can only see the list and remove a LINE (e.g. a lost phone).
            if me["role"] != "admin":
                return respond(start, "403 Forbidden", {"error": "admins only"})
            if method == "POST":
                act = str(body.get("action") or "")
                cur = lineowner.public(con)
                try:
                    if act == "code":
                        lv = str(body.get("level") or "super")
                        if cur["supers"]:
                            return respond(start, "403 Forbidden", {"error": "A Super User adds people from LINE (🔐 LINE access)"})
                        c = lineowner.new_code(con, me.get("nick") or me.get("name") or "admin", me["id"], lv)
                        audit(con, me, "Owner LINE: one-time code made (" + lv + ")")
                    elif act == "cancel":
                        lineowner.cancel_code(con)
                    elif act == "remove":
                        lid = str(body.get("lineId") or "")
                        o = next((x for x in cur["owners"] if x["lineId"] == lid), None)
                        if not o:
                            return respond(start, "404 Not Found", {"error": "not found"})
                        lineowner.remove(con, lid)
                        audit(con, me, "Owner LINE removed: " + (o.get("name") or "LINE") + " (" + o["level"] + ")")
                        jobs = lineowner.take_jobs()
                        lc = notify.line_config(con)
                        if jobs and lc.get("token"):
                            threading.Thread(target=_owner_menus, args=(lc["token"], notify.public_site(get_kv(con, "siteUrl", "")), lineowner.menu_plan(con, jobs)), daemon=True).start()
                    else:
                        return respond(start, "400 Bad Request", {"error": "unknown action"})
                except ValueError as e:
                    return respond(start, "400 Bad Request", {"error": str(e)})
            return respond(start, "200 OK", lineowner.public(con), extra=[("Cache-Control", "no-store")])
        if path == "pdpa/export" and method == "POST":
            # r77.042 (PDPA): admin only — a person asked for their data. Read-only; who/why is noted in the log.
            if me["role"] != "admin":
                return respond(start, "403 Forbidden", {"error": "admins only"})
            uid = str(body.get("id") or "")
            why = re.sub(r"\s+", " ", str(body.get("why") or "")).strip()[:200]
            if not why:
                return respond(start, "400 Bad Request", {"error": "write why (e.g. the person asked on 1 Dec by email)"})
            try:
                data = pdpa.export(con, uid)
            except ValueError as e:
                return respond(start, "404 Not Found", {"error": str(e)})
            audit(con, me, "Exported personal data (PDPA) of " + (data["person"].get("name") or uid) + " — " + why)
            return respond(start, "200 OK", data, extra=[("Cache-Control", "no-store")])
        if path == "prefs" and method == "POST":
            return respond(start, "200 OK", {"prefs": notify.set_prefs(con, me["id"], body)})
        if path == "line/code" and method == "POST":
            if not notify.line_config(con).get("token"):
                return respond(start, "400 Bad Request", {"error": "LINE is not set up yet"})
            return respond(start, "200 OK", {"code": notify.new_code(con, me["id"]), "basicId": notify.line_config(con).get("basicId", "")})
        if path == "line/unlink" and method == "POST":
            notify.disconnect(con, me["id"], "portal")
            return respond(start, "200 OK", {"ok": True})

        if path == "email" and method == "POST":
            if me["role"] not in STAFF:
                return respond(start, "403 Forbidden", {"error": "staff only"})
            try:
                send_mail(con, me, body)
            except MailError as e:
                return respond(start, "400 Bad Request", {"error": str(e)})
            return respond(start, "200 OK", {"ok": True})

        if path == "changelog" and method == "GET":
            if me["role"] not in STAFF:
                return respond(start, "403 Forbidden", {"error": "staff only"})
            return respond(start, "200 OK", {"version": VERSION, "releases": changelog()}, extra=[("Cache-Control", "no-store")])

        if path == "smtp" and method == "GET":
            if me["role"] not in STAFF:
                return respond(start, "403 Forbidden", {"error": "staff only"})
            cfg = get_kv(con, "smtp", {})
            return respond(start, "200 OK", {"configured": bool(cfg.get("host")), **{k: cfg.get(k) for k in ("host", "port", "user", "sender", "security")}})

        if path == "line/code-for" and method == "POST":       # staff make a link code for a learner or parent (valid 7 days)
            if me["role"] not in STAFF:
                return respond(start, "403 Forbidden", {"error": "staff only"})
            uid = str(body.get("userId") or "")
            u = get_rec(con, "users", uid)
            if not u or u.get("role") not in ("student", "parent") or (me["role"] == "teacher" and not teacher_owns(con, me, uid)):
                return respond(start, "403 Forbidden", {"error": "not your student"})
            if not notify.line_config(con).get("token"):
                return respond(start, "400 Bad Request", {"error": "LINE is not set up yet"})
            audit(con, me, f"Made a LINE link code for {u.get('name', uid)}")
            return respond(start, "200 OK", {"code": notify.new_code(con, uid, 7 * 86400), "basicId": notify.line_config(con).get("basicId", ""), "days": 7})
        if path == "line/simulate" and method == "GET":    # r77.013: 🧪 Test LINE — what LINE would answer this person (read-only)
            if me["role"] != "admin":
                return respond(start, "403 Forbidden", {"error": "admin only"})
            qs = parse_qs(environ.get("QUERY_STRING", ""))
            uid, word, lang = qs.get("uid", [""])[0], qs.get("word", ["hours"])[0], qs.get("lang", ["th"])[0]
            u = get_rec(con, "users", uid)
            if not u or u.get("role") not in ("student", "parent"):
                return respond(start, "400 Bad Request", {"error": "choose a learner or parent"})
            site = notify.public_site(get_kv(con, "siteUrl", ""))
            lu = notify.line_user(con, uid)
            fam = [r["user_id"] for r in con.execute("SELECT user_id FROM line_users WHERE line_user_id=?", (lu,))] if lu else []
            fam = [x for x in fam if notify.consent(con, x)] or [uid]   # the same people a real chat answer covers
            tok = notify.use_lang(lang)
            note = ""
            try:
                if word == "schedule":
                    m = notify.info_card(con, fam, "schedule", site)
                elif word == "summary":
                    m = notify.with_buttons(con, notify.last_summary(con, fam, site), True, site)
                elif word == "menu":
                    m = notify.chat_menu(con, True, site, notify._name(con, uid))
                elif word == "lesson":
                    kids = notify._kids(con, [uid])
                    enrs = {e["id"] for e in notify._col(con, "enrolments") if e.get("studentId") in kids}
                    done = sorted((x for x in notify._col(con, "sessions") if x.get("enrolmentId") in enrs and x.get("status") in ("done", "noshow")),
                                  key=lambda x: x.get("date", "") + x.get("start", ""))
                    if done:
                        th, en = notify.summary_text(con, done[-1], site)
                        m = en if lang == "en" else th
                        note = L_(lang, "Sent automatically only when the teacher saves the lesson log (📝).", "ส่งอัตโนมัติเฉพาะเมื่อครูบันทึกการสอน (📝) ของคาบนั้น")
                    else:
                        m = L_(lang, "No finished lesson yet.", "ยังไม่มีคาบที่เรียนแล้ว")
                else:
                    m = notify.info_card(con, fam, "hours", site)
            finally:
                notify.reset_lang(tok)
            msgs = [x for x in (m if isinstance(m, list) else [m]) if x]
            out = []
            for x in msgs:
                kind, text = linechat.describe(x)
                out.append({"kind": kind, "text": text})
            sm = notify.settings(con)["summary"]
            kids = notify._kids(con, [uid])
            to = []
            for e in notify._col(con, "enrolments"):
                if e.get("studentId") in kids and e.get("status") in ("active", "paused"):
                    to += [x for x in notify.summary_to(con, e) if x not in to]
            return respond(start, "200 OK", {"messages": out, "lineOk": notify.line_ok(con, uid), "family": [notify._name(con, x) for x in fam],
                                             "summaryOn": bool(sm.get("on")), "summaryTo": [{"name": notify._name(con, x), "line": notify.line_ok(con, x)} for x in to], "note": note})
        if path in ("line/summary/preview", "line/summary/resend"):
            if me["role"] not in STAFF:
                return respond(start, "403 Forbidden", {"error": "staff only"})
            sid = str(body.get("sessionId") or parse_qs(environ.get("QUERY_STRING", "")).get("sid", [""])[0])
            s = get_rec(con, "sessions", sid)
            e = get_rec(con, "enrolments", (s or {}).get("enrolmentId"))
            if not s or not e or (me["role"] == "teacher" and e.get("teacherId") != me["id"]):
                return respond(start, "403 Forbidden", {"error": "not your student"})
            if path.endswith("preview"):
                th, en = notify.summary_text(con, s, notify.public_site(get_kv(con, "siteUrl", "")))
                to = notify.summary_to(con, e)
                return respond(start, "200 OK", {"th": th, "en": en, "to": [{"id": x, "linked": notify.line_ok(con, x)} for x in to]})
            if method != "POST" or s.get("status") not in ("done", "noshow"):
                return respond(start, "400 Bad Request", {"error": "log the lesson first"})
            notify.resend_summary(con, sid)
            audit(con, me, f"Sent the lesson summary again ({s.get('date')})")
            con.commit(); kick()
            return respond(start, "200 OK", {"ok": True})
        # ---------- a picture or PDF to send on LINE (admin messages; teachers: with a lesson summary)
        if path == "line/files" and method == "POST":
            if me["role"] not in ("admin", "teacher"):
                return respond(start, "403 Forbidden", {"error": "staff only"})
            host = site_url(environ)
            if host.startswith("https://") and notify.public_site(get_kv(con, "siteUrl", "")) != host:
                set_kv(con, "siteUrl", host)
            try:
                data = base64.b64decode(str(body.get("data") or ""), validate=True)
                prev = base64.b64decode(str(body.get("preview") or ""), validate=True) if body.get("preview") else None
                f = notify.save_file(con, body.get("name"), data, prev, me["id"])
            except (ValueError, binascii.Error) as e:
                return respond(start, "400 Bad Request", {"error": str(e) if isinstance(e, ValueError) and not isinstance(e, binascii.Error) else "bad file"})
            site = notify.public_site(get_kv(con, "siteUrl", ""))
            audit(con, me, f"Uploaded a {f['kind']} for LINE: {f['name']}")
            return respond(start, "200 OK", dict(f, url=notify.file_url(site, f) if site else "", https=site.startswith("https://")))
        if me["role"] != "admin":
            return respond(start, "403 Forbidden", {"error": "admin only"})

        if path == "signature" and method == "POST":      # the signature printed on documents (a setting, made by an admin)
            if body.get("remove"):
                set_kv(con, "signature", None)
                audit(con, me, "Removed the document signature")
                return respond(start, "200 OK", {"ok": True, "signature": None})
            img = str(body.get("img") or "")
            head = "data:image/png;base64,"
            try:
                raw = binascii.a2b_base64(img[len(head):]) if img.startswith(head) else b""
            except (binascii.Error, ValueError):
                raw = b""
            if not raw.startswith(b"\x89PNG\r\n\x1a\n") or len(raw) > 400 * 1024:
                return respond(start, "400 Bad Request", {"error": "signature must be a PNG picture up to 400 KB"})
            sig = {"img": img, "name": str(body.get("name") or "").strip()[:80], "title": str(body.get("title") or "").strip()[:80],
                   "how": str(body.get("how") or "")[:10], "at": now_iso(), "by": me.get("name", "")}
            set_kv(con, "signature", sig)
            audit(con, me, "Set the document signature" + (f" ({sig['name']})" if sig["name"] else ""))
            return respond(start, "200 OK", {"ok": True, "signature": sig})

        if path == "gcal" and method == "GET":
            cfg = get_kv(con, "gcal", {}) or {}
            key = gcal.load_key(DATA_DIR)
            return respond(start, "200 OK", {"connected": bool(key and cfg.get("calendarId")), "email": key and key.get("client_email"),
                                             "calendarId": cfg.get("calendarId", ""), "calendarName": cfg.get("calendarName", ""),
                                             "auto": bool(cfg.get("auto")), "last": cfg.get("last"), "running": gcal.STATE["running"],
                                             "done": gcal.STATE["done"], "total": gcal.STATE["total"]}, extra=[("Cache-Control", "no-store")])
        if path == "gcal" and method == "POST":
            cfg = get_kv(con, "gcal", {}) or {}
            if body.get("disconnect"):
                gcal.remove_key(DATA_DIR); set_kv(con, "gcal", {}); audit(con, me, "Google Calendar disconnected")
                return respond(start, "200 OK", {"ok": True})
            if "auto" in body and len(body) == 1:
                cfg["auto"] = bool(body["auto"]); set_kv(con, "gcal", cfg)
                return respond(start, "200 OK", {"ok": True})
            if body.get("run"):
                if not (cfg.get("calendarId") and gcal.load_key(DATA_DIR)):
                    return respond(start, "400 Bad Request", {"error": "connect a calendar first"})
                enr = str(body.get("enrolment") or "")
                if enr and not get_rec(con, "enrolments", enr):
                    return respond(start, "404 Not Found", {"error": "course not found"})
                return respond(start, "200 OK", {"ok": True, "started": gcal_run(me.get("name") or "admin", enr or None)})
            # connect: {key: "<service account .json text>" (optional when one is saved), calendarId}
            cal = str(body.get("calendarId") or "").strip()
            if not re.fullmatch(r"[A-Za-z0-9._@+-]{3,200}", cal):
                return respond(start, "400 Bad Request", {"error": "calendar id looks wrong (Google Calendar → Settings → Integrate calendar → Calendar ID)"})
            key = None
            if body.get("key"):
                key, problem = gcal.check_key(str(body["key"])[:20000])
                if problem:
                    return respond(start, "400 Bad Request", {"error": problem})
            key = key or gcal.load_key(DATA_DIR)
            if not key:
                return respond(start, "400 Bad Request", {"error": "add the key file (.json)"})
            try:
                name = gcal.check_calendar(key, cal)
            except gcal.GoogleError as e:
                hint = {404: "calendar not found — check the Calendar ID, and share the calendar with " + key["client_email"] + " (Make changes to events)",
                        403: "no permission — share the calendar with " + key["client_email"] + " and choose 'Make changes to events'",
                        400: "Google refused the key — make a new key file for the service account",
                        401: "Google refused the key — make a new key file for the service account"}.get(e.status, str(e))
                return respond(start, "400 Bad Request", {"error": hint})
            gcal.save_key(DATA_DIR, key)
            cfg.update(calendarId=cal, calendarName=name, connectedAt=now_iso(), auto=cfg.get("auto", True))
            set_kv(con, "gcal", cfg); audit(con, me, "Google Calendar connected: " + cal)
            return respond(start, "200 OK", {"ok": True, "calendarName": name, "email": key["client_email"]})

        if path == "calfeeds" and method == "GET":
            return respond(start, "200 OK", {"feeds": get_kv(con, "calFeeds", []) or []}, extra=[("Cache-Control", "no-store")])
        if path == "calfeeds" and method == "POST":
            # {scope: "all" | "student:<id>" | "teacher:<id>", new: true} -> that feed (a new link when asked);
            # {token, revoke: true} -> the link stops working
            feeds = get_kv(con, "calFeeds", []) or []

            def stop(tok):  # remember stopped links so they answer with an empty calendar (Google then clears them)
                st = [t for t in (get_kv(con, "calFeedsStopped", []) or []) if t != tok]
                set_kv(con, "calFeedsStopped", (st + [tok])[-300:])
            if body.get("revoke"):
                if any(f.get("token") == body.get("token") for f in feeds):
                    stop(body.get("token"))
                feeds = [f for f in feeds if f.get("token") != body.get("token")]
                set_kv(con, "calFeeds", feeds); audit(con, me, "Stopped a calendar link")
                return respond(start, "200 OK", {"feeds": feeds})
            scope = str(body.get("scope") or "all")
            if not re.fullmatch(r"all|(student|teacher|enrolment):[A-Za-z0-9_-]{1,64}|course:[A-Za-z0-9_.-]{1,40}", scope):
                return respond(start, "400 Bad Request", {"error": "bad scope"})
            f = next((x for x in feeds if x.get("scope") == scope), None)
            if f and body.get("new"):
                feeds.remove(f); stop(f.get("token")); f = None
            if not f:
                f = {"token": secrets.token_urlsafe(24), "scope": scope, "createdAt": now_iso()}
                feeds.append(f); set_kv(con, "calFeeds", feeds); audit(con, me, "Made a calendar link for " + scope)
            return respond(start, "200 OK", {"feed": f, "feeds": feeds})

        if path == "popups-admin" and method == "GET":
            store = get_kv(con, "popups", popups.default())
            items = [dict(p, status=popups.status(p)) for p in store.get("items", [])]
            return respond(start, "200 OK", {"enabled": bool(store.get("enabled")), "items": items, "pages": popups.PAGES,
                                             "now": datetime.now(popups.TZ).strftime("%Y-%m-%dT%H:%M")})
        if path == "popups-admin" and method == "POST":
            store = get_kv(con, "popups", popups.default())
            items = store.get("items", [])
            try:
                if "enabled" in body:
                    store["enabled"] = bool(body["enabled"]); audit(con, me, "Pop-ups " + ("switched on" if store["enabled"] else "switched off"))
                if isinstance(body.get("save"), dict):
                    p = popups.clean(body["save"], now_iso())
                    i = next((k for k, x in enumerate(items) if x["id"] == p["id"]), None)
                    if i is None:
                        items.append(p)
                    else:
                        items[i] = p
                    audit(con, me, f"Saved pop-up '{p['name'] or p['title']['en'] or p['title']['th']}'")
                if body.get("delete"):
                    items = [x for x in items if x["id"] != body["delete"]]; audit(con, me, "Deleted a pop-up")
                if isinstance(body.get("toggle"), dict):
                    for x in items:
                        if x["id"] == body["toggle"].get("id"):
                            x["enabled"] = bool(body["toggle"].get("enabled")); x["updatedAt"] = now_iso()
            except ValueError as e:
                return respond(start, "400 Bad Request", {"error": str(e)})
            if len(items) > 50:
                return respond(start, "400 Bad Request", {"error": "at most 50 pop-ups"})
            store["items"] = items
            set_kv(con, "popups", store)
            return respond(start, "200 OK", {"ok": True, "id": (body.get("save") and p["id"]) or None})
        if path == "consent-log" and method == "GET":
            rows = [dict(r) for r in con.execute("SELECT ref, at, received, version, choices, page FROM consent_log ORDER BY received DESC LIMIT 20000")]
            return respond(start, "200 OK", {"items": rows, "count": con.execute("SELECT COUNT(*) FROM consent_log").fetchone()[0]})
        if path == "notify/held" and method == "POST":     # r77.014: an admin sends (optionally edited) or drops a waiting message
            ok = notify.held_decide(con, str(body.get("id") or ""), bool(body.get("send")),
                                    body.get("text_th") if isinstance(body.get("text_th"), str) else None,
                                    body.get("text_en") if isinstance(body.get("text_en"), str) else None)
            if not ok:
                return respond(start, "404 Not Found", {"error": "not waiting any more"})
            audit(con, me, ("Sent" if body.get("send") else "Did not send") + " a waiting payment / renewal message")
            if body.get("send"):
                kick()
            return respond(start, "200 OK", {"ok": True, "held": notify.held_list(con)})
        if path == "notify" and method == "GET":
            key = get_kv(con, "cron_key", None)
            if not key:
                key = secrets.token_urlsafe(18); set_kv(con, "cron_key", key)
            host = site_url(environ)
            if not host.startswith("http://localhost") and not host.startswith("http://127.") and notify.public_site(get_kv(con, "siteUrl", "")) != host:
                set_kv(con, "siteUrl", host)      # links in LINE messages point here
            lc = notify.line_config(con)
            log = [dict(r) for r in con.execute("SELECT n.id, n.at, n.user_id, n.event, n.text_th, n.text_en, n.email, n.line, n.error FROM notifications n ORDER BY at DESC LIMIT 300")]
            linked = [r["user_id"] for r in con.execute("SELECT user_id FROM line_users")]
            consents = {x: notify.consent(con, x) for x in linked}
            return respond(start, "200 OK", {"settings": notify.settings(con), "line": {"configured": bool(lc.get("token")), "hasSecret": bool(lc.get("secret")), "basicId": lc.get("basicId", ""), "liffId": lc.get("liffId", "")},
                                             "used": notify.line_used(con), "month": notify.month_key(), "webhook": host + "/api/line/webhook", "lastWebhook": get_kv(con, "line_last_webhook", 0), "cron": host + "/api/cron?key=" + key, "cronLast": get_kv(con, "cron_last", {}), "picture": notify.picture_ready(), "log": log, "linked": linked,
                                             "consents": consents, "summaries": notify.summaries_log(con)})
        if path == "notify/sample" and method == "GET":       # r77.036: what the parents' timeline picture looks like (latest finished lesson)
            today = datetime.now(BKK).date().isoformat()
            done = sorted((x for x in load_col(con, "sessions") if x.get("status") == "done" and str(x.get("date", "")) <= today),
                          key=lambda x: str(x.get("date", "")) + str(x.get("start", "")))
            if not done:
                return respond(start, "404 Not Found", {"error": "no finished lesson yet"})
            lang = "en" if parse_qs(environ.get("QUERY_STRING", "")).get("lang") == ["en"] else "th"
            data = notify.sample_picture(con, done[-1], lang)
            if not data:
                return respond(start, "200 OK", {"img": None})
            return respond(start, "200 OK", {"img": "data:image/jpeg;base64," + base64.b64encode(data).decode()})
        if path == "notify" and method == "POST":
            st = notify.settings(con)
            st["events"].update({k: bool(v) for k, v in (body.get("events") or {}).items() if k in notify.EVENTS})
            for k in ("quota", "reminderHour"):
                if k in body:
                    st[k] = max(0, int(body[k]))
            if isinstance(body.get("summary"), dict):
                b = body["summary"]
                try:
                    sec = max(0, min(14400, int(b.get("delaySec")))) if b.get("delaySec") is not None else None
                except (TypeError, ValueError):
                    sec = None
                st["summary"] = {"on": bool(b.get("on", True)), "noshow": bool(b.get("noshow", True)),
                                 "delayMin": max(0, min(240, int(b.get("delayMin") or 0))) if sec is None else max(0, min(240, sec // 60)),
                                 "to": b.get("to") if b.get("to") in ("parent", "student", "both") else "parent",
                                 "auto": bool(b.get("auto", True)), "image": bool(b.get("image", True))}
                if sec is not None:
                    st["summary"]["delaySec"] = sec
            set_kv(con, "notify", st); audit(con, me, "Updated notification settings")
            return respond(start, "200 OK", {"ok": True})
        if path == "line/config" and method == "POST":
            lc = notify.line_config(con)
            tok, sec = str(body.get("token") or "").strip(), str(body.get("secret") or "").strip()
            if sec and not re.fullmatch(r"[0-9a-f]{32}", sec):
                return respond(start, "400 Bad Request", {"error": "Channel secret ไม่ถูกต้อง — ต้องเป็นตัวอักษร 32 ตัว (a-f, 0-9) จากแท็บ Basic settings / The channel secret is 32 characters (Basic settings tab)"})
            if tok:
                if len(tok) < 100 or not re.fullmatch(r"[A-Za-z0-9+/=._-]+", tok):
                    return respond(start, "400 Bad Request", {"error": "Channel access token ไม่ถูกต้อง — token จริงยาวมาก (ประมาณ 170 ตัว) จากแท็บ Messaging API ด้านล่างสุด อย่าให้เบราว์เซอร์ใส่รหัสผ่านให้ / Not a channel access token (it is ~170 characters, Messaging API tab)"})
                code, bot = notify.line_call(tok, "GET", "/v2/bot/info")     # check with LINE before saving
                if code in (401, 403):
                    return respond(start, "400 Bad Request", {"error": "LINE ไม่รับ token นี้ — กด Issue ที่ Channel access token (long-lived) แล้วคัดลอกใหม่ทั้งหมด / LINE rejected this token: issue a new one and copy all of it"})
                if code == 200 and bot.get("basicId") and not (body.get("basicId") or lc.get("basicId")):
                    body["basicId"] = bot["basicId"]
            for k, v in (("token", tok), ("secret", sec)):
                if v:
                    lc[k] = v
            for k in ("basicId", "liffId"):
                if k in body:
                    lc[k] = (body[k] or "").strip()
            if body.get("clear"):
                lc = {}
            set_kv(con, "line", lc); audit(con, me, "Updated LINE settings")
            return respond(start, "200 OK", {"ok": True})
        if path == "line/unlink-for" and method == "POST":
            if me["role"] != "admin":
                return respond(start, "403 Forbidden", {"error": "admin only"})
            uid = str(body.get("userId") or "")
            notify.disconnect(con, uid, "back office")
            audit(con, me, f"Disconnected LINE for {(get_rec(con, 'users', uid) or {}).get('name', uid)}")
            return respond(start, "200 OK", {"ok": True})
        # ---------- LINE chat inbox: the history with each LINE contact, and staff replies (a push: counts toward the quota)
        if path.startswith("line/chat") and me["role"] != "admin":
            return respond(start, "403 Forbidden", {"error": "admin only"})
        if path == "line/chat" and method == "GET":
            names = {}
            for r in con.execute("SELECT user_id, line_user_id FROM line_users"):
                u = get_rec(con, "users", r["user_id"])
                if u:
                    names.setdefault(r["line_user_id"], []).append({"id": u["id"], "name": u.get("nick") or u.get("name") or "", "role": u.get("role", "")})
            st = notify.settings(con)
            return respond(start, "200 OK", {"chats": linechat.conversations(con, names), "unread": linechat.unread_total(con),
                                             "used": notify.line_used(con), "quota": st["quota"], "configured": bool(notify.line_config(con).get("token"))})
        if path == "line/chat/thread" and method == "GET":
            src = str((parse_qs(environ.get("QUERY_STRING", "")).get("u") or [""])[0])
            k = con.execute("SELECT display_name, picture, followed FROM line_contacts WHERE line_user_id=?", (src,)).fetchone()
            if not k:
                return respond(start, "404 Not Found", {"error": "contact not found"})
            msgs = linechat.thread(con, src)
            linechat.mark_seen(con, src)
            people = []
            for r in con.execute("SELECT user_id FROM line_users WHERE line_user_id=?", (src,)):
                u = get_rec(con, "users", r["user_id"])
                if u:
                    people.append({"id": u["id"], "name": u.get("name") or "", "nick": u.get("nick") or "", "role": u.get("role", "")})
            return respond(start, "200 OK", {"messages": msgs, "name": k["display_name"] or "", "picture": k["picture"] or "", "followed": bool(k["followed"]), "lang": notify.lang_of(con, src),
                                             "people": people, "used": notify.line_used(con), "quota": notify.settings(con)["quota"]})
        if path == "line/chat/send" and method == "POST":
            src = str(body.get("lineUserId") or "")
            k = con.execute("SELECT followed, hidden FROM line_contacts WHERE line_user_id=?", (src,)).fetchone()
            lc = notify.line_config(con)
            if not k:
                return respond(start, "404 Not Found", {"error": "contact not found"})
            if not k["followed"]:
                return respond(start, "400 Bad Request", {"error": "this person blocked the LINE account — LINE does not deliver to them"})
            if not lc.get("token"):
                return respond(start, "400 Bad Request", {"error": "LINE is not connected"})
            quota = int(notify.settings(con)["quota"] or 0)
            if quota and notify.line_used(con) >= quota:
                return respond(start, "400 Bad Request", {"error": "this month's LINE messages are used up"})
            site = notify.public_site(site_url(environ)) if site_url(environ).startswith("https://") else notify.public_site(get_kv(con, "siteUrl", ""))
            what, text = str(body.get("card") or ""), str(body.get("text") or "").strip()[:4900]
            linked = bool(con.execute("SELECT 1 FROM line_users WHERE line_user_id=?", (src,)).fetchone())
            ltok = notify.use_lang(notify.lang_of(con, src))
            try:
                msgs = _chat_card(con, what, text, site, src, linked)
            finally:
                notify.reset_lang(ltok)
            if not msgs:
                return respond(start, "400 Bad Request", {"error": "nothing to send" if not what else "not available — add the ready-made card sets first"})
            code, resp = notify.line_request(lc["token"], "/v2/bot/message/push", {"to": src, "messages": msgs})
            if code != 200:
                return respond(start, "502 Bad Gateway", {"error": f"LINE did not accept it ({code})"})
            notify.apply_updates(con, [], 1)
            linechat.log_out(con, src, msgs, "out", me.get("nick") or me.get("name") or "staff")
            linechat.mark_seen(con, src)
            staffalert.done_for_src(con, src, me.get("nick") or me.get("name") or "staff")
            return respond(start, "200 OK", {"ok": True, "messages": linechat.thread(con, src), "used": notify.line_used(con)})
        if path == "line/chat/lang" and method == "POST":         # staff switch a customer's language (replies + menu)
            src = str(body.get("lineUserId") or "")
            if not con.execute("SELECT 1 FROM line_contacts WHERE line_user_id=?", (src,)).fetchone():
                return respond(start, "404 Not Found", {"error": "contact not found"})
            lg = "en" if body.get("lang") == "en" else "th"
            notify.set_lang(con, src, lg)
            lc = notify.line_config(con)
            if lc.get("token"):
                try:
                    notify.relink_menus(lc["token"], notify.public_site(get_kv(con, "siteUrl", "")), get_kv(con, "lineSeason", None), [(src, lg)])
                except Exception:
                    pass
            audit(con, me, "LINE chat: language set to " + ("English" if lg == "en" else "Thai"))
            return respond(start, "200 OK", {"ok": True, "lang": lg})
        if path == "line/chat/delete" and method == "POST":
            src = str(body.get("lineUserId") or "")
            n = linechat.delete(con, src)
            audit(con, me, f"Deleted the LINE chat history of one contact ({n} messages)")
            return respond(start, "200 OK", {"ok": True, "deleted": n})
        # ---------- LINE contacts: who added or wrote to the account; match to a parent (they confirm), hide, delete
        if (path == "line/contacts" or path.startswith("line/contacts/")) and me["role"] != "admin":
            return respond(start, "403 Forbidden", {"error": "admin only"})
        if path == "line/contacts" and method == "GET":
            return respond(start, "200 OK", {"contacts": notify.contacts(con), "configured": bool(notify.line_config(con).get("token")),
                                             "used": notify.line_used(con), "quota": notify.settings(con)["quota"]})
        if path == "line/contacts/hello":   # r77.006: one message to EVERY friend so they tap and show up here
            lc = notify.line_config(con)
            if not lc.get("token"):
                return respond(start, "400 Bad Request", {"error": "LINE is not set up yet"})
            friends, left = notify.friend_reach(lc["token"])
            if method == "GET":
                return respond(start, "200 OK", {"friends": friends, "left": left, "lastSent": get_kv(con, "lineHelloAt", None)})
            if method != "POST":
                return respond(start, "405 Method Not Allowed", {"error": "method"})
            if friends is not None and left is not None and left >= 0 and left < friends:
                return respond(start, "400 Bad Request", {"error": f"not enough LINE messages left this month ({left} left, about {friends} needed)"})
            code, r = notify.line_request(lc["token"], "/v2/bot/message/broadcast", {"messages": [notify.hello_card()]})
            if code != 200:
                return respond(start, "502 Bad Gateway", {"error": "LINE: " + notify.line_err(code, r)})
            notify.apply_updates(con, [], int(friends or 0))
            set_kv(con, "lineHelloAt", datetime.now(timezone.utc).isoformat(timespec="seconds"))
            audit(con, me, f"Sent the 'tap to connect' message to every LINE friend (about {friends if friends is not None else '?'})")
            return respond(start, "200 OK", {"ok": True, "friends": friends})
        if path == "line/contacts/invite" and method == "POST":   # ask everyone not connected yet to reply with the learner's name
            lc = notify.line_config(con)
            if not lc.get("token"):
                return respond(start, "400 Bad Request", {"error": "LINE is not set up yet"})
            linked = {r["line_user_id"] for r in con.execute("SELECT line_user_id FROM line_users")}
            # people who stopped the news themselves, or already have a request waiting, are not asked again
            linked |= {c["id"] for c in notify.contacts(con) if c["stopped"] or c["waiting"]}
            want = {str(x) for x in (body.get("ids") or []) if isinstance(x, str)}
            ids = [r["line_user_id"] for r in con.execute("SELECT line_user_id FROM line_contacts WHERE followed=1 AND hidden=0 ORDER BY last_at DESC")
                   if r["line_user_id"] not in linked and (not want or r["line_user_id"] in want)]
            left = int(notify.settings(con).get("quota") or 300) - notify.line_used(con)
            if not ids:
                return respond(start, "200 OK", {"ok": True, "sent": 0})
            if left < len(ids):
                return respond(start, "400 Bad Request", {"error": f"not enough LINE messages left this month ({max(left, 0)} left, {len(ids)} needed)"})
            groups = {}
            for x in ids:
                groups.setdefault(notify.lang_of(con, x), []).append(x)
            sent = 0
            for lg, xs in groups.items():
                tok = notify.use_lang(lg)
                try:
                    card = notify.invite_card()
                finally:
                    notify.reset_lang(tok)
                for i in range(0, len(xs), 500):
                    code, _r = notify.line_request(lc["token"], "/v2/bot/message/multicast", {"to": xs[i:i + 500], "messages": [card]})
                    if code == 200:
                        sent += len(xs[i:i + 500])
            notify.apply_updates(con, [], sent)
            audit(con, me, f"Asked {sent} LINE contact(s) to connect (reply with the learner's name)")
            return respond(start, "200 OK", {"ok": sent == len(ids), "sent": sent, "asked": len(ids)})
        if path.startswith("line/contacts/") and method == "POST":
            src = str(body.get("lineUserId") or "")
            c = con.execute("SELECT * FROM line_contacts WHERE line_user_id=?", (src,)).fetchone()
            if not c:
                return respond(start, "404 Not Found", {"error": "contact not found"})
            label = c["display_name"] or "LINE contact"
            act = path.split("/")[-1]
            if act == "match":
                uid = str(body.get("userId") or "")
                u = get_rec(con, "users", uid)
                lc = notify.line_config(con)
                if not u or u.get("role") not in ("student", "parent") or u.get("active", True) is False:
                    return respond(start, "400 Bad Request", {"error": "choose a learner or parent"})
                if c["hidden"] or not c["followed"]:
                    return respond(start, "400 Bad Request", {"error": "this LINE account has blocked us or is hidden"})
                if u.get("role") == "student" and notify._age(u) is not None and notify._age(u) < 10:
                    return respond(start, "400 Bad Request", {"error": "under 10: match the parent instead"})
                if not lc.get("token"):
                    return respond(start, "400 Bad Request", {"error": "LINE is not set up yet"})
                st = notify.settings(con)
                if notify.line_used(con) >= int(st.get("quota") or 300):
                    return respond(start, "400 Bad Request", {"error": "monthly LINE limit reached"})
                notify.add_pending(con, src, uid)
                con.commit()
                code, resp = notify.line_request(lc["token"], "/v2/bot/message/push", {"to": src, "messages": [notify.consent_card(con, uid, notify.public_site(site_url(environ)) if site_url(environ).startswith("https://") else notify.public_site(get_kv(con, "siteUrl", "")), match=True)]})
                if code != 200:
                    con.execute("DELETE FROM line_pending WHERE line_user_id=? AND user_id=?", (src, uid))
                    return respond(start, "502 Bad Gateway", {"error": f"LINE did not accept the message ({code})"})
                notify.apply_updates(con, [], 1)
                audit(con, me, f"Asked LINE contact \"{label}\" to confirm they are {u.get('name', uid)}")
                return respond(start, "200 OK", {"ok": True})
            if act == "link":           # staff know who this is: connect now — no code, no message, nothing to tap
                uid = str(body.get("userId") or "")
                u = get_rec(con, "users", uid)
                if not u or u.get("role") not in ("student", "parent") or u.get("active", True) is False:
                    return respond(start, "400 Bad Request", {"error": "choose a learner or parent"})
                if c["hidden"] or not c["followed"]:
                    return respond(start, "400 Bad Request", {"error": "this LINE account has blocked us or is hidden"})
                as_parent = body.get("as") == "parent"
                if as_parent and u.get("role") == "student":
                    g = get_rec(con, "users", u.get("guardianId") or "")
                    if g and g.get("role") == "parent" and g.get("active", True) is not False:
                        u = g                     # the parent's own record: one LINE then covers all their children
                elif u.get("role") == "student" and notify._age(u) is not None and notify._age(u) < 10:
                    return respond(start, "400 Bad Request", {"error": "under 10: choose “parent of …” instead"})
                con.execute("INSERT INTO line_users (user_id, line_user_id, linked_at) VALUES (?,?,?) ON CONFLICT(user_id) DO UPDATE SET line_user_id=excluded.line_user_id, linked_at=excluded.linked_at",
                            (u["id"], src, datetime.now(timezone.utc).isoformat(timespec="seconds")))
                con.execute("DELETE FROM line_pending WHERE line_user_id=? AND user_id=?", (src, u["id"]))
                notify.consent_log(con, u["id"], "given", "back office: staff confirmed" + (" (parent's LINE)" if as_parent else ""), src)
                audit(con, me, f"Connected LINE contact \"{label}\" to {u.get('name', u['id'])}" + (" (parent)" if as_parent else ""))
                return respond(start, "200 OK", {"ok": True, "userId": u["id"]})
            if act == "cancel":
                con.execute("DELETE FROM line_pending WHERE line_user_id=?", (src,))
                audit(con, me, f"Cancelled the LINE confirmation request to \"{label}\"")
                return respond(start, "200 OK", {"ok": True})
            if act in ("hide", "unhide", "delete"):
                for r in con.execute("SELECT user_id FROM line_users WHERE line_user_id=?", (src,)).fetchall():
                    if act != "unhide":
                        notify.disconnect(con, r["user_id"], "back office: " + act)
                con.execute("DELETE FROM line_pending WHERE line_user_id=?", (src,)) if act != "unhide" else None
                if act == "delete":       # name, picture and last message go; consent records stay as proof
                    con.execute("DELETE FROM line_contacts WHERE line_user_id=?", (src,))
                    con.execute("DELETE FROM line_suggest WHERE line_user_id=?", (src,)) if con.execute("SELECT 1 FROM sqlite_master WHERE name='line_suggest'").fetchone() else None
                else:
                    con.execute("UPDATE line_contacts SET hidden=? WHERE line_user_id=?", (1 if act == "hide" else 0, src))
                audit(con, me, {"hide": "Hid", "unhide": "Showed again", "delete": "Deleted"}[act] + f" LINE contact \"{label}\"")
                return respond(start, "200 OK", {"ok": True})
            return respond(start, "404 Not Found", {"error": "unknown action"})
        if path == "line/send" and method == "POST":           # a message from the centre: chosen people, or every LINE friend
            if me["role"] != "admin":
                return respond(start, "403 Forbidden", {"error": "admin only"})
            text = str(body.get("text") or "").strip()[:1500]
            files = notify.file_list(con, body.get("files"))
            if not text and files:
                text = "📎 DeepDistrict"
            if not text:
                return respond(start, "400 Bad Request", {"error": "write a message"})
            lc = notify.line_config(con)
            if body.get("broadcast"):
                if not lc.get("token"):
                    return respond(start, "400 Bad Request", {"error": "LINE is not set up yet"})
                audit(con, me, "LINE message to every friend of the account: " + text[:80])
                con.commit()
                code, resp = notify.line_request(lc["token"], "/v2/bot/message/broadcast", {"messages": notify._line_messages(
                    text + "".join(f"\n📎 {f['name']}: {notify.file_url(notify.public_site(get_kv(con, 'siteUrl', '')), f)}" for f in files), files, notify.public_site(get_kv(con, "siteUrl", "")))})
                if code != 200:
                    return respond(start, "502 Bad Gateway", {"error": f"LINE: {code} {resp[:200]}"})
                return respond(start, "200 OK", {"broadcast": True})
            ids = [str(x) for x in (body.get("ids") or [])][:500]
            sent, nolink = 0, []
            for uid in dict.fromkeys(ids):
                u = get_rec(con, "users", uid)
                if not u or u.get("role") not in ("student", "parent", "teacher", "admin"):
                    continue
                if not notify.line_ok(con, uid):
                    nolink.append(uid)
                notify.queue(con, uid, "message", text, text, None, bool(get_kv(con, "smtp", {}).get("host")), [f["token"] for f in files])
                sent += 1
            audit(con, me, f"Message to {sent} people: " + text[:80])
            con.commit(); kick()
            return respond(start, "200 OK", {"queued": sent, "notLinked": nolink})
        if path == "line/test" and method == "POST":
            if not notify.line_ok(con, me["id"]):
                return respond(start, "400 Bad Request", {"error": "เชื่อม LINE ของคุณเองก่อน: การแจ้งเตือน → ตั้งค่าของฉันและ LINE → เชื่อมต่อ LINE / Connect your own LINE first: Notifications → My settings & LINE → Connect LINE"})
            notify.queue(con, me["id"], "test", "ทดสอบการแจ้งเตือนจาก DeepDistrict ✅", "DeepDistrict test notification ✅", None, False)
            con.commit(); kick()
            return respond(start, "200 OK", {"ok": True})
        if path == "notify/run" and method == "POST":
            con.commit()
            threading.Thread(target=run_notifications, kwargs={"with_reminders": True, "force": bool(body.get("force"))}, daemon=True).start()
            return respond(start, "200 OK", {"ok": True})

        if path == "smtp" and method == "POST":
            cfg = get_kv(con, "smtp", {})
            for k in ("host", "port", "user", "sender", "security"):
                if k in body:
                    cfg[k] = body[k]
            if body.get("password"):
                cfg["password"] = body["password"]
            if body.get("clear"):
                cfg = {}
            set_kv(con, "smtp", cfg); audit(con, me, "Updated email settings")
            return respond(start, "200 OK", {"ok": True})

        if path == "backup/mail" and method == "GET":         # r77.015: backup by email (settings + last result)
            return respond(start, "200 OK", {**mail_backup_cfg(con), "state": get_kv(con, "backupMailState", {}),
                                             "smtp": bool(get_kv(con, "smtp", {}).get("host")), "next": mail_backup_next(con)}, extra=[("Cache-Control", "no-store")])
        if path == "backup/mail" and method == "POST":
            if body.get("send"):
                who = dict(me)                                  # sent in the background: this request holds the lock
                threading.Thread(target=_mail_job, args=(who, "sent by " + (me.get("name") or "admin")), daemon=True).start()
                return respond(start, "200 OK", {"ok": True, "sending": True})
            cfg = mail_backup_cfg(con)
            to = [t.strip() for t in (body.get("to") or []) if isinstance(t, str) and re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", t.strip())][:5]
            if body.get("enabled") and not to:
                return respond(start, "400 Bad Request", {"error": "add at least one email address"})
            hrs = body.get("every", cfg["every"])
            at = str(body.get("at", cfg["at"]))
            if hrs not in (1, 2, 3, 4, 6, 8, 12, 24, 48, 168) or not re.fullmatch(r"([01]\d|2[0-3]):[0-5]\d", at):
                return respond(start, "400 Bad Request", {"error": "check the time and the interval"})
            if sorted(x.lower() for x in to) != sorted(x.lower() for x in cfg["to"]):   # r77.015: new recipients → password again
                row = con.execute("SELECT salt, hash, rounds FROM credentials WHERE user_id=?", (me["id"],)).fetchone()
                if not row or not hmac.compare_digest(hash_pw(str(body.get("password") or "")[:200], row["salt"], row["rounds"] or 200_000)[1], row["hash"]):
                    return respond(start, "403 Forbidden", {"error": "type your password to change where backups go", "needPassword": True})
            cfg.update(enabled=bool(body.get("enabled")), to=to, every=hrs, at=at)
            set_kv(con, "backupMail", cfg)
            audit(con, me, "Backup by email: " + (f"every {hrs} h from {at} to " + ", ".join(to) if cfg["enabled"] else "turned off"))
            return respond(start, "200 OK", {**cfg, "next": mail_backup_next(con)})

        if path == "backup" and method == "GET":
            data = build_backup(con)
            audit(con, me, "Exported backup")
            return respond(start, "200 OK", data, extra=[("Content-Disposition", f'attachment; filename="deepdistrict-backup-{datetime.now():%Y-%m-%d}.json"')])

        if path == "rawdata/xlsx" and method == "GET":
            name = f"deepdistrict-{datetime.now():%Y-%m-%d-%H%M}.xlsx"
            BACKUP_DIR.mkdir(parents=True, exist_ok=True)
            tmpx = BACKUP_DIR / f".download-{secrets.token_hex(4)}.xlsx"
            try:
                write_xlsx(con, tmpx)
                data = tmpx.read_bytes()
            finally:
                if tmpx.exists():
                    tmpx.unlink()
            audit(con, me, "Exported Excel file")
            return respond(start, "200 OK", data, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                           extra=[("Content-Disposition", f'attachment; filename="{name}"'), ("Cache-Control", "no-store")])
        if path == "rawdata/cloud" and method == "GET":
            cfg = get_kv(con, "backupCloud", {})
            return respond(start, "200 OK", {"candidates": cloud_candidates(), "enabled": bool(cfg.get("enabled")), "path": cfg.get("path", ""),
                                             "active": str(cloud_dir(con) or ""), "last": _last_copy.get("cloud", 0)}, extra=[("Cache-Control", "no-store")])
        if path == "rawdata/cloud" and method == "POST":
            p = (body.get("path") or "").strip()
            if p and not any(x["path"] == p for x in cloud_candidates()):
                return respond(start, "400 Bad Request", {"error": "choose one of the folders found on this computer"})
            set_kv(con, "backupCloud", {"enabled": bool(p), "path": p})
            audit(con, me, ("Automatic copies to " + p) if p else "Automatic cloud copies turned off")
            con.commit()
            n = 0
            if p:
                latest_backup(force=True)
                safe = backup_folders()[-1]
                daily_readable(safe)
                day = f"{datetime.now():%Y-%m-%d}"
                n = to_cloud([safe / f"deepdistrict-{day}.{x}" for x in ("db", "xlsx", "json")] + [safe / "deepdistrict-latest.db"])
            return respond(start, "200 OK", {"ok": True, "copied": n, "folder": str(cloud_dir(con) or "")})

        # ---- raw data & backups (read-only: nothing here changes a record)
        if path == "rawdata/backups" and method == "GET":
            items = []
            for folder, where in ((BACKUP_DIR, "server/data/backups"), (SAFE_DIR, str(SAFE_DIR)), (OLD_SAFE_DIR, str(OLD_SAFE_DIR))):
                try:
                    for f in sorted(folder.glob("*.db"), reverse=True):
                        st = f.stat()
                        items.append({"name": f.name, "where": where, "size": st.st_size,
                                      "at": datetime.fromtimestamp(st.st_mtime).isoformat(timespec="minutes")})
                except OSError:
                    pass
            info = {"db": str(DB_PATH), "dbSize": DB_PATH.stat().st_size if DB_PATH.exists() else 0,
                    "backupDir": str(BACKUP_DIR), "safeDir": str(SAFE_DIR),
                    "counts": {c: con.execute("SELECT COUNT(*) FROM records WHERE col=? AND archived=0", (c,)).fetchone()[0] for c in COLLECTIONS},
                    "archived": {c: con.execute("SELECT COUNT(*) FROM records WHERE col=? AND archived=1", (c,)).fetchone()[0] for c in COLLECTIONS},
                    "lastChange": (con.execute("SELECT MAX(updated_at) FROM records").fetchone()[0] or "")}
            return respond(start, "200 OK", {"items": items[:200], "info": info}, extra=[("Cache-Control", "no-store")])
        if path in ("rawdata/db", "rawdata/backup-file") and method == "GET":
            # a consistent copy of the live database (sqlite online backup), or one of the daily copies
            if path == "rawdata/db":
                tmp = BACKUP_DIR / f".download-{secrets.token_hex(4)}.db"
                BACKUP_DIR.mkdir(parents=True, exist_ok=True)
                src = sqlite3.connect(DB_PATH); dst = sqlite3.connect(tmp)
                with dst:
                    src.backup(dst)
                src.close(); dst.close()
                data = tmp.read_bytes(); tmp.unlink()
                name = f"deepdistrict-{datetime.now():%Y-%m-%d-%H%M}.db"
            else:
                q = parse_qs(environ.get("QUERY_STRING", ""))
                name = (q.get("name") or [""])[0]
                if not re.fullmatch(r"(manual-)?deepdistrict-[0-9-]+\.db", name):
                    return respond(start, "400 Bad Request", {"error": "bad name"})
                f = next((d / name for d in (BACKUP_DIR, SAFE_DIR, OLD_SAFE_DIR) if (d / name).is_file()), None)
                if not f:
                    return respond(start, "404 Not Found", {"error": "no such copy"})
                data = f.read_bytes()
            audit(con, me, "Downloaded database copy " + name)
            return respond(start, "200 OK", data, "application/octet-stream",
                           extra=[("Content-Disposition", f'attachment; filename="{name}"'), ("Cache-Control", "no-store")])
        if path == "rawdata/backup-now" and method == "POST":
            # an extra copy right now (a new file; nothing existing is changed)
            name = f"manual-deepdistrict-{datetime.now():%Y-%m-%d-%H%M%S}.db"   # own name: never counted by the daily clean-up
            con.commit()
            where = []
            for folder in backup_folders():
                try:
                    copy_db(folder / name); where.append(str(folder))
                except (OSError, sqlite3.Error) as e:
                    print("backup copy skipped:", folder, e, file=sys.stderr)
            if not where:
                return respond(start, "500 Internal Server Error", {"error": "the copy could not be made"})
            audit(con, me, "Made a backup copy " + name)
            return respond(start, "200 OK", {"ok": True, "name": name, "where": where[-1], "folders": where})

        if path == "restore" and method == "POST":
            if body.get("v") != 1 or not isinstance(body.get("users"), list):
                return respond(start, "400 Bad Request", {"error": "not a backup file"})
            if not any(u.get("role") == "admin" for u in body["users"]):
                return respond(start, "400 Bad Request", {"error": "backup has no admin"})
            for col in COLLECTIONS:
                if not isinstance(body.get(col) or [], list) or any(not isinstance(r, dict) or not isinstance(r.get("id"), str) or not r["id"] for r in body.get(col) or []):
                    return respond(start, "400 Bad Request", {"error": "not a backup file"})
            daily_backup()
            safety = None
            for folder in backup_folders():          # a copy of the data exactly as it was just before this restore
                try:
                    safety = folder / f"before-restore-{datetime.now():%Y-%m-%d-%H%M%S}.db"
                    con.commit()
                    copy_db(safety)
                    break
                except (OSError, sqlite3.Error) as e:
                    print("safety copy skipped:", folder, e, file=sys.stderr)
                    safety = None
            if not safety:
                return respond(start, "500 Internal Server Error", {"error": "could not make a safety copy first — nothing was changed"})
            con.execute("UPDATE records SET archived=1 WHERE archived=0")   # kept; records in the file come back live
            if "credentials" in body:   # a copy sent by email has no passwords: everyone keeps the password they have now
                con.execute("DELETE FROM credentials")                        # (earlier copies stay in the archive)
            for col in COLLECTIONS:
                for rec in body.get(col) or []:
                    rec.pop("pass", None); rec.pop("hasLogin", None)
                    put_rec(con, col, rec, me["id"])
            for c in body.get("credentials") or []:
                con.execute("INSERT INTO credentials (user_id, salt, hash, rounds) VALUES (?,?,?,?)", (c["user_id"], c["salt"], c["hash"], c.get("rounds")))
            for key in KV_KEYS:
                if key in body:
                    set_kv(con, key, body[key])
            if isinstance(body.get("popups"), dict):   # re-check every pop-up from the file
                kept = []
                for item in body["popups"].get("items") or []:
                    try:
                        kept.append(popups.clean(item, now_iso()))
                    except (ValueError, TypeError):
                        pass
                set_kv(con, "popups", {"enabled": bool(body["popups"].get("enabled")), "items": kept[:50]})
            learning.restore(con, body)
            con.execute("DELETE FROM auth_sessions WHERE user_id != ?", (me["id"],))
            audit(con, me, f"Restored backup from {str(body.get('exportedAt') or '?')[:25]} (safety copy: {safety.name})")
            return respond(start, "200 OK", {"ok": True, "safety": safety.name})

        if path == "erase" and method == "POST":
            return respond(start, "410 Gone", {"error": "nothing is ever deleted — records can only be archived"})

        if path == "example/seed" and method == "POST":
            n = example_data.seed(con, put_rec, get_kv, set_kv, now_iso, force=True)
            audit(con, me, f"Added example data ({n} records)")
            return respond(start, "200 OK", {"ok": True, "added": n})
        if path == "import/batches" and method == "GET":
            done = get_kv(con, "importDone", {})
            out = []
            for f in sorted((ROOT / "server" / "real_data").glob("*.json")):
                try:
                    b = json.loads(f.read_text(encoding="utf-8"))
                except ValueError:
                    continue
                out.append({"id": b.get("id") or f.stem, "title": b.get("title"), "done": done.get(b.get("id") or f.stem),
                            "students": [u.get("name") for u in b.get("users", []) if u.get("role") == "student"],
                            "counts": {k: len(b.get(k) or []) for k in COLLECTIONS + ("customCourses",)}})
            return respond(start, "200 OK", {"items": out})
        if path == "import/add" and method == "POST":
            b = body.get("file") if isinstance(body.get("file"), dict) else None
            if not b:
                return respond(start, "400 Bad Request", {"error": "not a DeepDistrict records file"})
            try:
                summary = add_records(con, b, me, preview=bool(body.get("preview")))
            except ValueError as e:
                return respond(start, "400 Bad Request", {"error": str(e)})
            return respond(start, "200 OK", summary)
        if path == "import/batch" and method == "POST":
            if get_kv(con, "dataFrozen", None):   # r77.042: real data in use: an old batch file must never rewrite records
                return respond(start, "409 Conflict", {"error": "data is frozen: records are changed only in the back office"})
            bid = str(body.get("id") or "")
            f = ROOT / "server" / "real_data" / (bid + ".json")
            if not re.fullmatch(r"[a-z0-9-]{3,40}", bid) or not f.is_file():
                return respond(start, "404 Not Found", {"error": "no such batch"})
            added = import_batch(con, f, me)
            return respond(start, "200 OK", {"ok": True, "added": added})
        if path == "example/remove" and method == "POST":
            n = 0
            for r in con.execute("SELECT col, id, data FROM records WHERE archived=0").fetchall():
                if r["col"] in COLLECTIONS and json.loads(r["data"]).get("example"):
                    del_rec(con, r["col"], r["id"], me["id"]); n += 1
            set_kv(con, "exampleSeed", {"at": now_iso(), "removed": n})       # never added again by itself
            audit(con, me, f"Removed the example data ({n} records)")
            return respond(start, "200 OK", {"ok": True, "removed": n})
        if path == "archive/purge" and method == "POST" and body.get("examples"):
            gone = [(r["col"], r["id"]) for r in con.execute("SELECT col, id, data FROM records WHERE archived=1").fetchall()
                    if r["col"] in COLLECTIONS and json.loads(r["data"]).get("example")]
            for col, rid in gone:     # a sealed copy of each stays in the archive table
                con.execute("DELETE FROM records WHERE col=? AND id=? AND archived=1", (col, rid))
            audit(con, me, f"Removed {len(gone)} archived example records for good")
            return respond(start, "200 OK", {"ok": True, "removed": len(gone)})
        if path == "archive/purge" and method == "POST":
            col, rid = body.get("col"), str(body.get("id") or "")
            if col not in COLLECTIONS or not con.execute("SELECT 1 FROM records WHERE col=? AND id=? AND archived=1", (col, rid)).fetchone():
                return respond(start, "404 Not Found", {"error": "only archived records can be removed for good"})
            con.execute("DELETE FROM records WHERE col=? AND id=? AND archived=1", (col, rid))   # a sealed copy stays in the archive table
            if col == "users":
                con.execute("DELETE FROM credentials WHERE user_id=?", (rid,))
            audit(con, me, f"Removed {col} {rid} for good (archived copy kept)")
            return respond(start, "200 OK", {"ok": True})
        if path == "archive" and method == "GET":
            return respond(start, "200 OK", {"items": history.archived(con, COLLECTIONS), "stats": history.stats(con)})
        if path == "archive/restore" and method == "POST":
            col, rid = body.get("col"), str(body.get("id") or "")
            r = con.execute("SELECT data FROM records WHERE col=? AND id=? AND archived=1", (col, rid)).fetchone() if col in COLLECTIONS else None
            if not r:
                return respond(start, "404 Not Found", {"error": "not in the archive"})
            put_rec(con, col, json.loads(r["data"]), me["id"])
            audit(con, me, f"Restored {col} {rid} from the archive")
            return respond(start, "200 OK", {"ok": True})
        if path == "history" and method == "GET":
            q = parse_qs(environ.get("QUERY_STRING", ""))
            col, rid = (q.get("col") or [""])[0], (q.get("id") or [""])[0]
            if col not in COLLECTIONS:
                return respond(start, "400 Bad Request", {"error": "unknown collection"})
            return respond(start, "200 OK", {"versions": history.versions(con, col, rid)})

    return respond(start, "404 Not Found", {"error": "unknown endpoint"})


def static(environ, start, path):
    rel = path.lstrip("/") or "index.html"
    if rel.endswith("/"):
        rel += "index.html"
    parts = Path(rel).parts
    allowed = (len(parts) == 1 and rel.endswith(".html")) or (parts and parts[0] in STATIC_DIRS)
    target = (ROOT / rel).resolve()
    if not allowed or ROOT not in target.parents or any(p.startswith(".") for p in parts):
        return respond(start, "404 Not Found", "Not found", "text/plain; charset=utf-8")
    if target.is_dir():
        target = target / "index.html"
    if not target.is_file():
        return respond(start, "404 Not Found", "Not found", "text/plain; charset=utf-8")
    ctype = mimetypes.guess_type(target.name)[0] or "application/octet-stream"
    if ctype.startswith("text/") or ctype in ("application/javascript", "image/svg+xml", "application/json", "application/manifest+json"):
        ctype += "; charset=utf-8"
    cache = [("Cache-Control", "no-cache")] if target.suffix in (".html", ".js", ".css", ".webmanifest") else [("Cache-Control", "public, max-age=86400")]
    return respond(start, "200 OK", target.read_bytes(), ctype, cache)


def build_backup(con, logins=True):
    """Everything in one JSON-ready dict (the same file as Settings → Download backup). The email password is never
    in it; with logins=False the password hashes are left out too (used for backups sent by email)."""
    data = {"v": 1, "exportedAt": now_iso(), "org": get_kv(con, "org", DEFAULT_ORG),
            "courseOverrides": get_kv(con, "courseOverrides", {}), "customCourses": get_kv(con, "customCourses", []),
            "popups": get_kv(con, "popups", popups.default()),
            "prepCatalog": get_kv(con, "prepCatalog", None), "pathways": get_kv(con, "pathways", None)}
    for col in COLLECTIONS:
        data[col] = load_col(con, col)
    data.update(learning.backup(con))
    if logins:
        data["credentials"] = [dict(r) for r in con.execute("SELECT user_id, salt, hash, rounds FROM credentials")]
    return data


# ---------------------------------------------------------------- r77.015: backup by email (e.g. to a Gmail inbox)
MAIL_BACKUP_DEFAULT = {"enabled": True, "to": ["imthhq@gmail.com"], "every": 6, "at": "00:00"}   # the owner's choice: every 6 hours
MAIL_MAX = 18 * 1024 * 1024        # Gmail takes 25 MB per message; attachments grow by a third when sent


def mail_backup_cfg(con):
    cfg = dict(MAIL_BACKUP_DEFAULT)
    saved = get_kv(con, "backupMail", None)
    if isinstance(saved, dict):
        cfg.update({k: saved[k] for k in MAIL_BACKUP_DEFAULT if k in saved})
    return cfg


def _mail_slot(cfg, now):
    """the latest planned send time at or before now (Thailand time): from `at`, every `every` hours"""
    h, m = (int(x) for x in cfg["at"].split(":"))
    step = timedelta(hours=int(cfg["every"]))
    base = now.replace(hour=h, minute=m, second=0, microsecond=0) - timedelta(days=8)
    n = int((now - base) / step)
    return base + n * step


def mail_backup_next(con):
    cfg = mail_backup_cfg(con)
    if not cfg["enabled"]:
        return ""
    return (_mail_slot(cfg, datetime.now(BKK)) + timedelta(hours=int(cfg["every"]))).isoformat(timespec="minutes")


def send_mail_backup(con, me=None, why="automatic"):
    """Zip the backup and email it to the addresses in the settings. -> error text or None"""
    cfg, smtp = mail_backup_cfg(con), get_kv(con, "smtp", {})
    state = dict(get_kv(con, "backupMailState", {}) or {})
    state["tried"] = datetime.now(BKK).isoformat(timespec="minutes")
    err = None
    if not smtp.get("host"):
        err = "email is not set up — Settings → Email (SMTP)"
    elif not cfg["to"]:
        err = "no address to send to"
    if not err:
        import io
        import zipfile
        stamp = datetime.now(BKK)
        data, note = build_backup(con, logins=False), ""

        def zipped(d):
            buf = io.BytesIO()
            with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
                z.writestr(f"deepdistrict-backup-{stamp:%Y-%m-%d-%H%M}.json", json.dumps(d, ensure_ascii=False))
            return buf.getvalue()
        blob = zipped(data)
        if len(blob) > MAIL_MAX:          # too big for Gmail: send the centre's records; the rest stays in the daily copies
            for k in ("blog", "examMedia", "examItems", "liveSessions", "docExports", "docExportLog"):
                data.pop(k, None)
            note = "\nThis copy leaves out the blog and the exam bank (too large for email); they are in the server's daily copies."
            blob = zipped(data)
        if len(blob) > MAIL_MAX:
            err = f"backup is {len(blob) // 1048576} MB — too large to email"
        else:
            counts = ", ".join(f"{k} {len(data.get(k) or [])}" for k in ("users", "enrolments", "sessions", "payments"))
            msg = EmailMessage()
            msg["From"] = smtp.get("sender") or smtp.get("user")
            msg["To"] = ", ".join(cfg["to"])
            msg["Subject"] = f"DeepDistrict backup {stamp:%Y-%m-%d %H:%M}"
            msg.set_content(f"DeepDistrict backup, {stamp:%d %b %Y %H:%M} (Thailand time), {why}.\n{counts}.\n\n"
                            "To restore: unzip, then Back office → Settings → Backup & restore → Restore from file. "
                            "Passwords are not in this copy (after a restore, people use 'Forgot password').\n"
                            "It holds learners' personal data (PDPA): keep this mailbox private, with 2-step verification." + note)
            msg.add_attachment(blob, maintype="application", subtype="zip", filename=f"deepdistrict-backup-{stamp:%Y-%m-%d-%H%M}.zip")
            try:
                smtp_send(smtp, msg)
            except MailError as e:
                err = str(e)
            if not err:
                state.update(sent=datetime.now(BKK).isoformat(timespec="minutes"), size=len(blob), to=cfg["to"])
    state["error"] = err or ""
    with _lock, db() as c2:
        set_kv(c2, "backupMailState", state)
        audit(c2, me, "Backup by email: " + ("sent to " + ", ".join(cfg["to"]) if not err else "not sent — " + err))
    return err


_mail_check = [0.0]


def mail_backup_if_due():
    """Checked at most once a minute (on hosting: by any visit; on this computer: by the background loop)."""
    if time.time() - _mail_check[0] < 60:
        return
    _mail_check[0] = time.time()
    try:
        with db() as con:
            cfg = mail_backup_cfg(con)
            if not cfg["enabled"] or not get_kv(con, "smtp", {}).get("host"):
                return
            slot = _mail_slot(cfg, datetime.now(BKK)).isoformat()
            st = get_kv(con, "backupMailState", {}) or {}
            if st.get("slot") == slot:
                return
            st = dict(st, slot=slot)                      # one try per planned time, even if it fails
            if not _lock.acquire(True, 2):               # busy: check again on a later visit
                _mail_check[0] = 0.0
                return
            try:
                set_kv(con, "backupMailState", st)
                con.commit()
            finally:
                _lock.release()
        threading.Thread(target=_mail_job, daemon=True).start()
    except Exception as e:  # noqa: BLE001
        print("backup mail check error", repr(e), file=sys.stderr)


def _mail_job(me=None, why="automatic"):
    try:
        with db() as con:
            send_mail_backup(con, me, why)
    except Exception as e:  # noqa: BLE001
        print("backup mail error", repr(e), file=sys.stderr)


_backup_day = [""]


def backup_once_a_day():
    """Hosted under WSGI there is no main loop, so the first request of each day makes the safety copies."""
    day = datetime.now().strftime("%Y-%m-%d")
    if _backup_day[0] != day:
        _backup_day[0] = day
        threading.Thread(target=lambda: _quiet(daily_backup), daemon=True).start()


def _locked(fn):
    try:
        with _lock:
            fn()
    except Exception as e:  # noqa: BLE001
        print("backup error", repr(e), file=sys.stderr)


def _quiet(fn):
    try:
        fn()
    except Exception as e:  # noqa: BLE001
        print("backup error", repr(e), file=sys.stderr)


def application(environ, start):
    path = environ.get("PATH_INFO", "/")
    _https.on = environ.get("wsgi.url_scheme") == "https" or environ.get("HTTP_X_FORWARDED_PROTO") == "https"
    try:
        if path.startswith("/api/"):
            _req.path = path[5:]
            t0 = time.time()
            try:
                backup_once_a_day()
                mail_backup_if_due()
                apply_password_reset()
                if path != "/api/line/webhook":
                    kick_if_due()
                return api(environ, start, path[5:].strip("/"))
            except ServerBusy:
                return respond(start, "503 Service Unavailable", {"error": "The server is busy for a moment — please try again in a few seconds.", "busy": True},
                               extra=[("Retry-After", "5")])
            finally:
                if time.time() - t0 > 8:
                    print(f"SLOW REQUEST {time.time() - t0:.1f}s {environ.get('REQUEST_METHOD')} {path}", file=sys.stderr)
                _req.path = ""
        if environ["REQUEST_METHOD"] not in ("GET", "HEAD"):
            return respond(start, "405 Method Not Allowed", "", "text/plain")
        if path.startswith("/f/lm/"):                    # a saved LINE menu as a picture in the chat (imagemap)
            fp = linelib.image_file(path[6:])
            if not fp:
                return respond(start, "404 Not Found", "Not found.", "text/plain; charset=utf-8")
            with open(fp, "rb") as fh:
                data = fh.read()
            return respond(start, "200 OK", data, "image/jpeg", [("Cache-Control", "public, max-age=604800"), ("X-Robots-Tag", "noindex")])
        if path.startswith("/f/"):                       # a picture / PDF sent on LINE (private link, expires)
            with _lock, db() as con:
                fp = notify.file_path(con, path[3:])
            if not fp:
                return respond(start, "404 Not Found", "This link has expired or does not exist.", "text/plain; charset=utf-8")
            ext = fp.rsplit(".", 1)[-1]
            ctype = {"jpg": "image/jpeg", "png": "image/png", "pdf": "application/pdf"}[ext]
            with open(fp, "rb") as fh:
                data = fh.read()
            return respond(start, "200 OK", data, ctype, [("Cache-Control", "private, max-age=86400"), ("X-Robots-Tag", "noindex"),
                                                          ("Content-Security-Policy", "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox"),
                                                          ("Content-Disposition", "inline")])
        if path.rstrip("/") in ("/live", "/join"):      # short link for a live class: deepdistrict.si/live?code=ABC123
            code = re.sub(r"[^A-Za-z0-9]", "", parse_qs(environ.get("QUERY_STRING", "")).get("code", [""])[0])[:8].upper()
            start("302 Found", [("Location", "/admin/live.html" + ("?code=" + code if code else "")), ("Cache-Control", "no-cache"), ("Content-Length", "0")])
            return [b""]
        return static(environ, start, path)
    except Exception as e:  # never leak a stack trace to the browser
        print("ERROR", path, repr(e), file=sys.stderr)
        return respond(start, "500 Internal Server Error", {"error": "server error"})


mimetypes.add_type("application/javascript", ".js")
mimetypes.add_type("font/woff2", ".woff2")
mimetypes.add_type("application/manifest+json", ".webmanifest")
learning.setup(db=db, lock=_lock, audit=audit, load_col=load_col, get_rec=get_rec, now_iso=now_iso)
init_db()


class ThreadingServer(ThreadingMixIn, WSGIServer):
    daemon_threads = True
    # Never share a port with another server. (On Windows "reuse address" lets two servers
    # bind the same port, so an old DeepDistrict could keep answering the browser.)
    allow_reuse_address = os.name != "nt"


class QuietHandler(WSGIRequestHandler):
    def log_request(self, code="-", size="-"):
        if str(code)[0] in "45" and "/api/" in self.path:
            super().log_request(code, size)


def main():
    global BOOT
    BOOT = time.time()
    lan = "--lan" in sys.argv
    port = int(next((a for a in sys.argv[1:] if a.isdigit()), os.environ.get("PORT", 8000)))
    host = "0.0.0.0" if lan else "127.0.0.1"
    daily_backup()

    def loop():
        while True:
            time.sleep(20)
            try:
                with _lock, db() as con:
                    auto_complete(con)
            except Exception as e:  # noqa: BLE001
                print("auto-complete error", repr(e), file=sys.stderr)
            run_notifications(with_reminders=True)
            mail_backup_if_due()
            learning.tick()
            gcal_catch_up()
            try:
                season_tick()
            except Exception as e:  # noqa: BLE001
                print("festival menu error", repr(e), file=sys.stderr)

    def copies():   # checked copies outside the program folder: at start, then every 10 minutes if anything changed
        while True:
            try:
                daily_backup()
                latest_backup()
            except Exception as e:  # noqa: BLE001
                print("backup error", repr(e), file=sys.stderr)
            time.sleep(600)
    threading.Thread(target=loop, daemon=True).start()
    threading.Thread(target=copies, daemon=True).start()
    # if the port is taken (often an older DeepDistrict still running), use the next free one
    httpd = None
    for p in range(port, port + 20):
        try:
            httpd = make_server(host, p, application, server_class=ThreadingServer, handler_class=QuietHandler)
            break
        except OSError:
            if p == port:
                print(f"Port {port} is already in use — probably an older DeepDistrict window is still open. Close it to free the port. Using the next free port instead.")
    if not httpd:
        sys.exit(f"No free port between {port} and {port + 19}. Close other DeepDistrict windows and try again.")
    port = httpd.server_port
    print(f"DeepDistrict {VERSION} running:  website  http://localhost:{port}/   back office  http://localhost:{port}/admin/")
    if "--open" in sys.argv:   # open the browser only once this server is really listening
        webbrowser.open(f"http://localhost:{port}/admin/")   # straight to the back-office sign-in
    print(f"Data: {DB_PATH}")
    if lan:
        print("LAN mode: other devices on this network can open http://<this computer's IP>:%d/ — traffic is not encrypted." % port)
    print("Press Ctrl+C to stop.")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
