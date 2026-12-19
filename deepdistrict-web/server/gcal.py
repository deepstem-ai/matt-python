"""Direct update of a Google Calendar (the "Update Google Calendar now" button).

How it works
  * The centre makes a Google "service account" (a robot Google account) and shares ONE calendar with it
    ("Make changes to events"). Its key file (.json) is uploaded once in the back office; it is kept in
    <data>/secrets/google-calendar.json (never in the database, never in a backup or a release zip).
  * Each lesson has a fixed Google event id made from the lesson's id ("dd" + 40 hex), so an update can only ever
    change that one event: it is never added twice. Every event we write carries a private tag (ddApp=deepdistrict)
    and a fingerprint of its content (ddHash).
  * One run: read every DeepDistrict event in that calendar -> add the lessons that are missing, update the ones whose
    content changed (title, time, colour, teacher, lesson number, reason ...), leave the same ones alone, and remove
    DeepDistrict events whose lesson was cancelled, moved away or deleted. Events made by people in that calendar
    (without our tag) are never touched.
  * Read-only towards DeepDistrict's own data: it only reads lessons and writes to Google.

Standard library only: the service-account sign-in (RS256) is done with Python's own big-number maths.
"""

import base64
import hashlib
import json
import os
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

TOKEN_URL = os.environ.get("DD_GCAL_TOKEN_URL", "https://oauth2.googleapis.com/token")
API = os.environ.get("DD_GCAL_API", "https://www.googleapis.com/calendar/v3")
SCOPE = "https://www.googleapis.com/auth/calendar.events"
TAG = "deepdistrict"
KEEP_DAYS = 400          # lessons older than this are left as they are in Google (not re-checked, not removed)


# ------------------------------------------------------------------ key file
def key_path(data_dir):
    return Path(data_dir) / "secrets" / "google-calendar.json"


def check_key(text):
    """-> (key dict, None) or (None, problem). Accepts the .json file Google gives for a service account key."""
    try:
        k = json.loads(text)
    except (ValueError, TypeError):
        return None, "not a .json key file"
    if not isinstance(k, dict) or k.get("type") != "service_account":
        return None, "this is not a service account key (type must be service_account)"
    for f in ("client_email", "private_key"):
        if not isinstance(k.get(f), str) or not k[f].strip():
            return None, "the key file has no " + f
    try:
        _rsa_key(k["private_key"])
    except Exception:
        return None, "the private key in the file cannot be read"
    return {"type": "service_account", "client_email": k["client_email"], "private_key": k["private_key"],
            "private_key_id": k.get("private_key_id", ""), "project_id": k.get("project_id", "")}, None


def save_key(data_dir, key):
    p = key_path(data_dir)
    p.parent.mkdir(parents=True, exist_ok=True)
    tmp = p.with_suffix(".tmp")
    tmp.write_text(json.dumps(key), encoding="utf-8")
    try:
        os.chmod(tmp, 0o600)
    except OSError:
        pass
    os.replace(tmp, p)


def load_key(data_dir):
    try:
        return json.loads(key_path(data_dir).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None


def remove_key(data_dir):
    try:
        key_path(data_dir).unlink()
    except OSError:
        pass


# ------------------------------------------------------------------ RS256 with the standard library
def _der(b, i):
    tag = b[i]; i += 1
    ln = b[i]; i += 1
    if ln & 0x80:
        n = ln & 0x7F
        ln = int.from_bytes(b[i:i + n], "big"); i += n
    return tag, b[i:i + ln], i + ln


def _ints(seq):
    out, i = [], 0
    while i < len(seq):
        tag, v, i = _der(seq, i)
        out.append((tag, v))
    return out


def _rsa_key(pem):
    body = "".join(l for l in pem.strip().splitlines() if "-----" not in l)
    der = base64.b64decode(body)
    tag, seq, _ = _der(der, 0)
    parts = _ints(seq)
    if pem.lstrip().startswith("-----BEGIN PRIVATE KEY"):        # PKCS#8: version, algorithm, OCTET STRING(RSAPrivateKey)
        inner = next(v for t, v in parts if t == 0x04)
        tag, seq, _ = _der(inner, 0)
        parts = _ints(seq)
    nums = [int.from_bytes(v, "big") for t, v in parts if t == 0x02]
    n, e, d = nums[1], nums[2], nums[3]
    if n.bit_length() < 2048 - 8:
        raise ValueError("key too short")
    return n, e, d


_SHA256_PREFIX = bytes.fromhex("3031300d060960864801650304020105000420")


def rs256(pem, data):
    n, _, d = _rsa_key(pem)
    k = (n.bit_length() + 7) // 8
    t = _SHA256_PREFIX + hashlib.sha256(data).digest()
    em = b"\x00\x01" + b"\xff" * (k - len(t) - 3) + b"\x00" + t
    return pow(int.from_bytes(em, "big"), d, n).to_bytes(k, "big")


def _b64(b):
    return base64.urlsafe_b64encode(b).rstrip(b"=")


# ------------------------------------------------------------------ Google calls
class GoogleError(Exception):
    def __init__(self, status, text):
        super().__init__(f"{status}: {text[:300]}")
        self.status = status


def _http(method, url, token=None, body=None, form=None):
    headers = {"Accept": "application/json"}
    data = None
    if form is not None:
        data = urllib.parse.urlencode(form).encode(); headers["Content-Type"] = "application/x-www-form-urlencoded"
    elif body is not None:
        data = json.dumps(body).encode(); headers["Content-Type"] = "application/json"
    if token:
        headers["Authorization"] = "Bearer " + token
    req = urllib.request.Request(url, data=data, method=method, headers=headers)
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                raw = r.read()
                return json.loads(raw) if raw else {}
        except urllib.error.HTTPError as e:
            text = e.read().decode("utf-8", "replace")
            if e.code in (429, 500, 502, 503) or (e.code == 403 and "rateLimit" in text):
                time.sleep(1.5 * (attempt + 1)); continue
            raise GoogleError(e.code, text)
        except urllib.error.URLError as e:
            if attempt == 3:
                raise GoogleError(0, str(e.reason))
            time.sleep(1.5 * (attempt + 1))
    raise GoogleError(429, "Google is busy, try again in a minute")


def access_token(key):
    now = int(time.time())
    head = {"alg": "RS256", "typ": "JWT"}
    if key.get("private_key_id"):
        head["kid"] = key["private_key_id"]
    claim = {"iss": key["client_email"], "scope": SCOPE, "aud": TOKEN_URL, "iat": now, "exp": now + 3600}
    signing = _b64(json.dumps(head, separators=(",", ":")).encode()) + b"." + _b64(json.dumps(claim, separators=(",", ":")).encode())
    jwt = signing + b"." + _b64(rs256(key["private_key"], signing))
    r = _http("POST", TOKEN_URL, form={"grant_type": "urn:ietf:params:oauth:grant-type:jwt-bearer", "assertion": jwt.decode()})
    return r["access_token"]


def event_id(lesson_id):
    return "dd" + hashlib.sha1(str(lesson_id).encode()).hexdigest()       # 0-9a-f only: valid Google event id


def event_body(x):
    tz = "Asia/Bangkok"
    if x["start"]:
        start = {"dateTime": x["start"].strftime("%Y-%m-%dT%H:%M:00"), "timeZone": tz}
        end = {"dateTime": x["end"].strftime("%Y-%m-%dT%H:%M:00"), "timeZone": tz}
    else:
        start = {"date": x["date"].strftime("%Y-%m-%d")}
        end = {"date": (x["date"] + timedelta(days=1)).strftime("%Y-%m-%d")}
    b = {"summary": x["summary"], "description": x["description"], "location": x["location"], "start": start, "end": end,
         "colorId": x["gcolor"], "status": "confirmed", "transparency": "opaque", "reminders": {"useDefault": True}}
    fp = hashlib.sha1(json.dumps(b, sort_keys=True, ensure_ascii=False).encode()).hexdigest()[:16]
    b["extendedProperties"] = {"private": {"ddApp": TAG, "ddLesson": str(x["id"]), "ddHash": fp}}
    return b, fp


def _events_url(cal, eid=None):
    u = API + "/calendars/" + urllib.parse.quote(cal, safe="") + "/events"
    return u + ("/" + eid if eid else "")


def list_ours(token, cal):
    out, page = {}, None
    while True:
        q = {"privateExtendedProperty": "ddApp=" + TAG, "maxResults": "2500", "showDeleted": "false", "singleEvents": "true"}
        if page:
            q["pageToken"] = page
        r = _http("GET", _events_url(cal) + "?" + urllib.parse.urlencode(q), token)
        for ev in r.get("items", []):
            out[ev["id"]] = ev
        page = r.get("nextPageToken")
        if not page:
            return out


def list_imported(token, cal, time_min):
    """r77.034: old copies of our lessons that were IMPORTED into this calendar from a downloaded .ics file
    (their iCalUID is '<lesson id>@deepdistrict', they have no ddApp tag). They never update by themselves,
    so they show old, wrong times. Only events whose iCalUID is ours are returned; people's own events never."""
    out, page = {}, None
    while True:
        q = {"maxResults": "2500", "showDeleted": "false", "singleEvents": "true", "timeMin": time_min}
        if page:
            q["pageToken"] = page
        r = _http("GET", _events_url(cal) + "?" + urllib.parse.urlencode(q), token)
        for ev in r.get("items", []):
            tagged = (ev.get("extendedProperties") or {}).get("private", {}).get("ddApp") == TAG
            if not tagged and str(ev.get("iCalUID") or "").endswith("@deepdistrict"):
                out[ev["id"]] = ev
        page = r.get("nextPageToken")
        if not page:
            return out


def _differs(cur, body):
    """strict check: the event in Google is not exactly what the back office says (also catches edits made by hand
    in Google, which keep our old fingerprint)."""
    def t(x):
        x = x or {}
        return (x.get("dateTime") or "")[:16] or x.get("date") or ""
    return (cur.get("status") == "cancelled" or (cur.get("summary") or "") != body["summary"] or t(cur.get("start")) != t(body["start"])
            or t(cur.get("end")) != t(body["end"]) or (cur.get("location") or "") != (body["location"] or ""))


def check_calendar(key, cal):
    """Sign in and read the calendar once: -> calendar name. Raises GoogleError with a clear cause."""
    tok = access_token(key)
    r = _http("GET", _events_url(cal) + "?maxResults=1", tok)
    return r.get("summary") or cal


def sync(key, cal, lessons, progress=None, today=None, scope=None):
    """Make the calendar match `lessons` (from app.lesson_events). -> counts.
    scope (r77.038, one course): {"ids": lesson ids of that course, "all": every lesson id in the back office} — only that
    course's events are touched (plus events of lessons that no longer exist anywhere); other courses stay as they are."""
    tok = access_token(key)
    today = today or datetime.now(timezone.utc) + timedelta(hours=7)
    cutoff = (today - timedelta(days=KEEP_DAYS)).date()
    want = {}
    for x in lessons:
        if x["date"].date() >= cutoff:
            want[event_id(x["id"])] = x
    have = list_ours(tok, cal)
    if scope:
        lid = lambda ev: (ev.get("extendedProperties") or {}).get("private", {}).get("ddLesson") or ""
        have = {k: v for k, v in have.items() if lid(v) in scope["ids"] or lid(v) not in scope["all"]}
    res = {"added": 0, "updated": 0, "same": 0, "removed": 0, "errors": [], "lessons": len(want), "kept": 0, "cleaned": 0}
    total = len(want) + len(have)
    done = 0

    def step():
        nonlocal done
        done += 1
        if progress and done % 10 == 0:
            progress(done, total)

    for eid, x in want.items():
        body, fp = event_body(x)
        cur = have.get(eid)
        try:
            if cur and (cur.get("extendedProperties", {}).get("private", {}).get("ddHash") == fp) and not _differs(cur, body):
                res["same"] += 1
            elif cur:
                _http("PUT", _events_url(cal, eid), tok, body); res["updated"] += 1
            else:
                try:
                    _http("POST", _events_url(cal), tok, dict(body, id=eid)); res["added"] += 1
                except GoogleError as e:
                    if e.status != 409:            # 409: the id exists (e.g. removed earlier and still in Google's bin) -> bring it back
                        raise
                    _http("PUT", _events_url(cal, eid), tok, body); res["updated"] += 1
        except GoogleError as e:
            res["errors"].append(f"{x['id']}: {e}")
        step()
    for eid, ev in have.items():
        if eid in want:
            continue
        try:
            start = (ev.get("start") or {}).get("dateTime") or (ev.get("start") or {}).get("date") or ""
            if start[:10] and start[:10] < cutoff.isoformat():
                res["kept"] += 1; continue        # very old: leave as history
            _http("DELETE", _events_url(cal, eid), tok); res["removed"] += 1
        except GoogleError as e:
            if e.status not in (404, 410):
                res["errors"].append(f"{eid}: {e}")
            else:
                res["removed"] += 1
        step()
    # r77.034: remove old imported copies of our lessons (from a downloaded .ics file) so only the live, correct
    # events remain. People's own events are never touched.
    try:
        old = list_imported(tok, cal, cutoff.isoformat() + "T00:00:00Z")
    except GoogleError as e:
        old = {}
        res["errors"].append(f"imported copies: {e}")
    if scope:
        old = {k: v for k, v in old.items() if str(v.get("iCalUID") or "").rsplit("@", 1)[0] in scope["ids"]}
    for eid in old:
        try:
            _http("DELETE", _events_url(cal, eid), tok); res["cleaned"] += 1
        except GoogleError as e:
            if e.status in (404, 410):
                res["cleaned"] += 1
            else:
                res["errors"].append(f"{eid}: {e}")
    return res


# ------------------------------------------------------------------ background run (one at a time)
_run_lock = threading.Lock()
STATE = {"running": False, "done": 0, "total": 0, "again": False}


def start(job):
    """job() does the work. When a run is already going, the change is not lost: that run goes round once more
    when it ends (so lessons saved during an update always reach Google). -> False when it was folded in like that."""
    STATE["again"] = True
    if not _run_lock.acquire(blocking=False):
        return False

    def go():
        while True:
            try:
                STATE.update(running=True, done=0, total=0, again=False)
                job()
            finally:
                STATE["running"] = False
                _run_lock.release()
            if not STATE.get("again") or not _run_lock.acquire(blocking=False):
                return
    threading.Thread(target=go, daemon=True).start()
    return True
