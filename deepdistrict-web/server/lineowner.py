"""r77.046: Super User LINE — run the centre from LINE.

A back-office admin makes a one-time code (Settings → Owner LINE); typing "เจ้าของ 123456" / "owner 123456" in LINE gives
that LINE account its level. Levels: Super User (everything, and adds / removes other LINE users from LINE),
Manager (see everything incl. contact details, change lessons, close waiting items) and View only.
These LINEs get their own menu at the bottom of the chat: today / tomorrow / this week / calendar, all students and one
student (with contacts), courses that need attention, what is waiting for a reply, LINE access.

Changes from LINE are made by a person, one at a time, after a confirm step, through the same checks and history as the
back office (WRITE = app.apply_sync, saved as the admin who made the code). Only these: a lesson marked done / no-show,
a lesson cancelled with a reason (its hours wait to be booked again), a waiting message marked as replied. Nothing is
deleted from LINE; moving lessons, payments and people's records stay in the back office (buttons open the page).
Stored in kv "lineOwners": {"owners": [{lineId, name, level, perms, uid, at, by}], "code": {code, exp, level, by, byUid, tries}}.
"""
import json
import os
import re
import secrets
import time
from datetime import datetime, timedelta, date

import notify
from notify import tr, _lab, TZ

KEY = "lineOwners"
MENU_KEY = "lineOwnerMenu"
# what a LINE may do: see lessons / students / waiting messages, see contact details, change lessons & mark replies,
# and (Super User only) add or remove other LINE users
PERMS = ("lessons", "students", "contact", "inbox", "manage", "access")
LEVELS = {"super": PERMS,
          "manager": ("lessons", "students", "contact", "inbox", "manage"),
          "viewer": ("lessons", "students", "inbox")}
LEVEL_NAME = {"super": ("👑 Super User", "👑 Super User"), "manager": ("🛠 ผู้จัดการ", "🛠 Manager"), "viewer": ("👀 ดูอย่างเดียว", "👀 View only")}
WRITE = None      # set by app.py: WRITE(con, me, body) saves through the same checks as the back office (apply_sync)
AUDIT = None      # set by app.py: AUDIT(con, me, text) — the back-office activity log
changed = [False]  # a lesson was changed from LINE: the caller wakes the notifications and Google Calendar
CODE_SECS = 10 * 60
CODE_TRIES = 5
MAX_OWNERS = 10
NAVY, GOLD = "#0F1B4C", "#B7791F"
IMG_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "images", "line")
IMG = {"th": os.path.join(IMG_DIR, "richmenu-owner.jpg"), "en": os.path.join(IMG_DIR, "richmenu-owner-en.jpg")}
MENU_NAME = {"th": "DeepDistrict owner", "en": "DeepDistrict owner EN"}

_jobs = []        # (LINE user, "link" | "unlink"): their menu changes after the reply is sent (outside the lock)


# ---------------------------------------------------------------- the owner list
def load(con):
    d = notify._kv(con, KEY, {}) or {}
    owners = [o for o in (d.get("owners") or []) if isinstance(o, dict) and o.get("lineId")]
    for o in owners:
        o["level"] = o.get("level") if o.get("level") in LEVELS else "super"
        o["perms"] = [p for p in (o.get("perms") if isinstance(o.get("perms"), list) else LEVELS[o["level"]]) if p in PERMS]
        if o["level"] != "super":
            o["perms"] = [p for p in o["perms"] if p != "access"]      # adding / removing people is for Super Users only
    d["owners"] = owners
    notify.OWNER_LINES.clear()
    notify.OWNER_LINES.update(o["lineId"] for o in owners)
    return d


def _save(con, d):
    notify._set_kv(con, KEY, d)
    notify.OWNER_LINES.clear()
    notify.OWNER_LINES.update(o["lineId"] for o in d.get("owners") or [])


def owner(con, src):
    return next((o for o in load(con)["owners"] if o["lineId"] == src), None) if src else None


def _sfx(line_id):
    """A short handle for a LINE user in buttons (never the whole LINE id)."""
    return str(line_id)[-6:]


def public(con):
    """For the back office: the list (with LINE names, levels) and the waiting code, if any."""
    d = load(con)
    c = d.get("code") or {}
    live = bool(c.get("code")) and float(c.get("exp") or 0) > time.time()
    return {"owners": [{"lineId": o["lineId"], "name": o.get("name") or "", "level": o["level"], "perms": o["perms"], "at": o.get("at") or "",
                        "by": o.get("by") or ""} for o in d["owners"]],
            "code": {"code": c["code"], "exp": c["exp"], "level": c.get("level") or "super"} if live else None,
            "supers": sum(1 for o in d["owners"] if o["level"] == "super"), "perms": list(PERMS), "levels": list(LEVELS), "max": MAX_OWNERS,
            "menu": notify._kv(con, "lineOwnerMenuLast", None)}


def new_code(con, by, by_uid, level="super"):
    """A one-time code (10 minutes) that adds the LINE that types it, at this level."""
    if level not in LEVELS:
        raise ValueError("unknown level")
    d = load(con)
    if len(d["owners"]) >= MAX_OWNERS:
        raise ValueError(f"up to {MAX_OWNERS} LINE users")
    d["code"] = {"code": f"{secrets.randbelow(900000) + 100000}", "exp": time.time() + CODE_SECS, "by": by, "byUid": by_uid, "level": level, "tries": 0}
    _save(con, d)
    return d["code"]


def cancel_code(con):
    d = load(con)
    d.pop("code", None)
    _save(con, d)


def remove(con, line_id):
    d = load(con)
    gone = next((o for o in d["owners"] if o["lineId"] == line_id), None)
    if not gone:
        return None
    d["owners"] = [o for o in d["owners"] if o["lineId"] != line_id]
    _save(con, d)
    _jobs.append((line_id, "unlink"))
    return gone


def set_level(con, line_id, level, perms=None):
    """Change a LINE user's level (and, from the back office, single permissions). The last Super User stays Super User."""
    d = load(con)
    o = next((x for x in d["owners"] if x["lineId"] == line_id), None)
    if not o or level not in LEVELS:
        return None
    if o["level"] == "super" and level != "super" and sum(1 for x in d["owners"] if x["level"] == "super") <= 1:
        raise ValueError("keep at least one Super User")
    o["level"] = level
    o["perms"] = [p for p in PERMS if p in (perms if isinstance(perms, list) else LEVELS[level]) and (p != "access" or level == "super")]
    _save(con, d)
    return o


def take_jobs():
    out = list(_jobs)
    _jobs.clear()
    return out


# ---------------------------------------------------------------- the owner's rich menu
def menu_def(lang):
    words = {"th": ["วันนี้", "ปฏิทิน", "นักเรียนทั้งหมด", "ต้องดูแล", "รอตอบ"],
             "en": ["today", "calendar", "all students", "needs attention", "waiting"]}[lang]
    labels = {"th": ["วันนี้", "ปฏิทิน", "นักเรียน", "ต้องดูแล", "รอตอบ", "หลังบ้าน"],
              "en": ["Today", "Calendar", "Students", "Attention", "Waiting", "Back office"]}[lang]
    areas = []
    xs = [0, 833, 1666, 2500]
    for i in range(6):
        x0, x1 = xs[i % 3], xs[i % 3 + 1]
        y0 = 0 if i < 3 else 843
        act = ({"type": "message", "label": labels[i], "text": words[i]} if i < 5
               else {"type": "uri", "label": labels[i], "uri": notify.public_site() + "/admin/"})
        areas.append({"bounds": {"x": x0, "y": y0, "width": x1 - x0, "height": 843}, "action": act})
    return {"size": {"width": notify.RICH_W, "height": notify.RICH_H}, "selected": True, "name": MENU_NAME[lang],
            "chatBarText": "เมนูเจ้าของ" if lang == "th" else "Owner menu", "areas": areas}


def menu_plan(con, jobs):
    """Read what apply_menus needs (inside the site lock); apply_menus itself calls LINE without the lock."""
    owners = {o["lineId"] for o in load(con)["owners"]}
    return {"jobs": dict(jobs), "owners": owners, "lang": {src: notify.lang_of(con, src) for src, _ in jobs},
            "ids": notify._kv(con, MENU_KEY, {}) or {}, "season": notify._kv(con, "lineSeason", None)}


def apply_menus(token, site, plan):
    """Give owner LINEs their menu; a LINE taken off the list gets the normal menu back.
    Returns (menu ids to keep in kv lineOwnerMenu, or None when unchanged; report {ok, info, at})."""
    if not token or not plan or not plan["jobs"]:
        return None, None
    ids, made, problems, linked = dict(plan["ids"]), False, [], 0
    names = None
    for src, what in plan["jobs"].items():
        lang = plan["lang"].get(src) or "th"
        if what == "link" and src in plan["owners"]:
            if names is None:
                names = notify._menu_names(token)
                if names is None:
                    problems.append("LINE did not answer (menu list)")
                    names = {}
            rid = ids.get(lang) if ids.get(lang) in names else None
            if not rid:
                try:
                    with open(IMG[lang], "rb") as f:
                        rid, steps = notify._make_menu(token, menu_def(lang), f.read())
                except OSError:
                    rid, steps = None, [{"step": "image", "ok": False, "info": "owner menu picture missing"}]
                if rid:
                    ids[lang], names[rid], made = rid, MENU_NAME[lang], True
                else:
                    problems.append("make menu: " + "; ".join(f"{x['step']} {x.get('info') or ''}" for x in steps if not x["ok"])[:200])
            if rid:
                code, d = notify.line_call(token, "POST", f"/v2/bot/user/{src}/richmenu/{rid}")
                if code == 200:
                    linked += 1
                else:
                    problems.append("link: " + notify.line_err(code, d)[:160])
        elif src not in plan["owners"]:
            notify.line_call(token, "DELETE", f"/v2/bot/user/{src}/richmenu")
            notify.OWNER_LINES.discard(src)
            notify.relink_menus(token, site, plan["season"], [(src, lang)])
    report = {"ok": not problems, "linked": linked, "info": " · ".join(problems)[:400], "at": time.time()}
    return (ids if made else None), report


# ---------------------------------------------------------------- reading the records (once per reply)
class _Data:
    def __init__(self, con):
        self.con = con
        self.users = {u["id"]: u for u in notify._col(con, "users") if u.get("id")}
        self.enrs = [e for e in notify._col(con, "enrolments") if e.get("id")]
        self.enr = {e["id"]: e for e in self.enrs}
        self.sess = [s for s in notify._col(con, "sessions") if s.get("enrolmentId") in self.enr]
        org = notify._kv(con, "org", {}) or {}
        noshow = org.get("noShowCounts", True)
        self.st = {}
        for e in self.enrs:
            self.st[e["id"]] = {"used": 0.0, "planned": 0.0, "live": 0, "next": None, "last": None}
        today = self.today()
        for s in self.sess:
            x = self.st[s["enrolmentId"]]
            h = float(s.get("hours") or 0)
            if s.get("status") == "done" or (s.get("status") == "noshow" and noshow):
                x["used"] += h
                if not x["last"] or (s.get("date", ""), s.get("start", "")) > (x["last"].get("date", ""), x["last"].get("start", "")):
                    x["last"] = s
            elif s.get("status") == "scheduled":
                x["planned"] += h
                x["live"] += 1
                if s.get("date", "") >= today and (not x["next"] or (s.get("date", ""), s.get("start", "")) < (x["next"].get("date", ""), x["next"].get("start", ""))):
                    x["next"] = s
        for e in self.enrs:
            x = self.st[e["id"]]
            x["total"] = float(e.get("hours") or 0)
            x["left"] = max(0.0, x["total"] - x["used"])

    @staticmethod
    def today():
        return datetime.now(TZ).date().isoformat()

    def name(self, uid, nick=True):
        u = self.users.get(uid) or {}
        n = u.get("name") or "–"
        return (u.get("nick") + " · " + n) if nick and u.get("nick") and u.get("nick") != n else n

    def twin(self, uid):
        """Other student records with the same nickname or name (often the same child entered twice)."""
        u = self.users.get(uid) or {}
        keys = {str(u.get(f) or "").strip().lower() for f in ("nick", "name")} - {""}
        return [o for o in self.users.values() if o.get("id") != uid and o.get("role") == "student"
                and keys & ({str(o.get(f) or "").strip().lower() for f in ("nick", "name")} - {""})]

    def short(self, uid):
        u = self.users.get(uid) or {}
        return u.get("nick") or u.get("name") or "–"

    def finished(self, e):
        if e.get("status") == "completed":
            return True
        if e.get("status") not in ("active", "paused"):
            return False
        x = self.st[e["id"]]
        has = any(s for s in self.sess if s.get("enrolmentId") == e["id"] and s.get("status") not in ("cancelled", "rescheduled"))
        return has and not x["live"] and x["total"] > 0 and x["used"] + 0.001 >= x["total"]

    def current(self):
        """Courses in progress — the same rule as the back-office students page: every course not finished
        (r77.048: before, only "active" / "paused" were counted, so some courses were missing)."""
        return [e for e in self.enrs if not self.finished(e)]

    def running(self):
        """Courses that are actually running (for "needs attention")."""
        return [e for e in self.current() if e.get("status", "active") in ("active", "", None)]

    def lessons_on(self, day):
        return sorted((s for s in self.sess if s.get("date") == day and s.get("status") not in ("cancelled", "rescheduled")),
                      key=lambda s: s.get("start", ""))


# ---------------------------------------------------------------- cards
def T(t, **k):
    return {"type": "text", "text": str(t if t not in (None, "") else "–")[:400], "wrap": True, **k}


def _admin(path=""):
    return notify.public_site() + "/admin/" + ("#/" + path if path else "")


def _btn(label, text=None, uri=None, primary=False):
    act = {"type": "uri", "label": _lab(label), "uri": uri} if uri else {"type": "message", "label": _lab(label), "text": text}
    return {"type": "button", "height": "sm", "style": "primary" if primary else "secondary", **({"color": NAVY} if primary else {}), "action": act}


def _pick_btn(label, data, initial, minimum):
    """A LINE date-and-time picker button; the choice comes back as a postback (see notify._event)."""
    return {"type": "button", "height": "sm", "style": "secondary",
            "action": {"type": "datetimepicker", "label": _lab(label), "data": data, "mode": "datetime", "initial": max(initial, minimum), "min": minimum}}


def _bubble(title, sub, rows, foot=None, color=NAVY):
    b = {"type": "bubble", "size": "mega",
         "header": {"type": "box", "layout": "vertical", "paddingAll": "16px", "spacing": "xs",
                    "background": {"type": "linearGradient", "angle": "135deg", "startColor": color, "endColor": "#3B2A8A"},
                    "contents": [T("👑 DeepDistrict · " + tr("เจ้าของ", "Owner"), size="xxs", color="#FDE68A", weight="bold"),
                                 T(title, size="lg", weight="bold", color="#FFFFFF")] + ([T(sub, size="xs", color="#E0E7FF")] if sub else [])},
         "body": {"type": "box", "layout": "vertical", "spacing": "sm", "paddingAll": "12px", "contents": rows or [T(tr("ไม่มีรายการ", "Nothing here"), size="sm", color="#94A3B8")]}}
    if foot:
        b["footer"] = {"type": "box", "layout": "vertical", "spacing": "sm", "paddingAll": "10px", "contents": foot}
    return b


def _quick(perms):
    items = []
    if "lessons" in perms:
        items += [("📅 " + tr("วันนี้", "Today"), tr("วันนี้", "today")), ("➡️ " + tr("พรุ่งนี้", "Tomorrow"), tr("พรุ่งนี้", "tomorrow")),
                  ("🗓 " + tr("ปฏิทิน", "Calendar"), tr("ปฏิทิน", "calendar"))]
    if "students" in perms:
        items += [("👥 " + tr("นักเรียน", "Students"), tr("นักเรียนทั้งหมด", "all students")), ("⚠️ " + tr("ต้องดูแล", "Attention"), tr("ต้องดูแล", "needs attention"))]
    if "inbox" in perms:
        items += [("💬 " + tr("รอตอบ", "Waiting"), tr("รอตอบ", "waiting"))]
    if "access" in perms:
        items += [("🔐 " + tr("สิทธิ์ผู้ใช้", "Access"), tr("สิทธิ์ผู้ใช้", "access"))]
    items += [("👑 " + tr("เมนูเจ้าของ", "Owner menu"), tr("เจ้าของ", "owner")), ("☰ " + tr("เมนูลูกค้า", "Customer menu"), tr("เมนู", "menu"))]
    return {"items": [{"type": "action", "action": {"type": "message", "label": _lab(a), "text": b}} for a, b in items[:13]]}


def _msg(alt, bubbles, perms):
    bubbles = [b for b in bubbles if b][:10]
    contents = bubbles[0] if len(bubbles) == 1 else {"type": "carousel", "contents": bubbles}
    m = {"type": "flex", "altText": str(alt)[:390], "contents": contents}
    if perms is not None:
        m["quickReply"] = _quick(perms)
    while len(json.dumps(m, ensure_ascii=False).encode()) > 45000 and isinstance(m["contents"], dict) and m["contents"].get("type") == "carousel" and len(m["contents"]["contents"]) > 1:
        m["contents"]["contents"].pop()
    return m


def _note(text, perms, icon="ℹ️"):
    return _msg(text, [_bubble(icon + " " + tr("เจ้าของ", "Owner"), "", [T(text, size="sm", color="#334155")])], perms)


def _day_label(day):
    d = date.fromisoformat(day)
    th_days = ["จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์", "อาทิตย์"]
    th_m = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."]
    return tr(f"{th_days[d.weekday()]} {d.day} {th_m[d.month - 1]} {d.year + 543}", d.strftime("%a %d %b %Y"))


STATUS = {"done": ("✓", "#059669"), "noshow": ("✗", "#DC2626"), "scheduled": ("•", "#2563EB")}


def _lesson_row(D, s):
    e = D.enr.get(s.get("enrolmentId")) or {}
    mark, col = STATUS.get(s.get("status"), ("•", "#64748B"))
    teacher = D.short(s.get("teacherId") or e.get("teacherId")) if (s.get("teacherId") or e.get("teacherId")) else ""
    where = tr("ออนไลน์", "online") if (s.get("mode") or e.get("mode")) == "online" else ""
    sub = " · ".join(x for x in (e.get("courseCode") or "", (tr("ครู ", "T. ") + teacher) if teacher else "", where) if x)
    return {"type": "box", "layout": "horizontal", "spacing": "md", "paddingAll": "8px", "cornerRadius": "10px", "backgroundColor": "#F8FAFC",
            "action": {"type": "message", "label": "lesson", "text": tr("คาบ #", "lesson #") + str(s.get("id") or "")},
            "contents": [{"type": "box", "layout": "vertical", "flex": 0, "width": "64px", "contents": [
                             T(s.get("start") or "–", size="sm", weight="bold", color=NAVY), T(notify._end(s) if s.get("start") else "", size="xxs", color="#64748B")]},
                         {"type": "box", "layout": "vertical", "flex": 1, "contents": [
                             T(D.short(e.get("studentId")), size="sm", weight="bold", color="#0F172A"), T(sub or "–", size="xxs", color="#64748B")]},
                         T(mark, size="md", weight="bold", color=col, flex=0, gravity="center")]}


def day_card(D, day, perms, title=None):
    ls = D.lessons_on(day)
    hours = sum(float(s.get("hours") or 0) for s in ls)
    rows = [_lesson_row(D, s) for s in ls[:20]]
    if len(ls) > 20:
        rows.append(T(tr(f"+ อีก {len(ls) - 20} คาบ ดูในหลังบ้าน", f"+ {len(ls) - 20} more — see the back office"), size="xs", color="#64748B"))
    if not ls:
        rows = [T(tr("ไม่มีคาบเรียนวันนี้", "No lessons on this day"), size="sm", color="#94A3B8")]
    sub = tr(f"{len(ls)} คาบ · {notify._hours(hours)} ชม.", f"{len(ls)} lessons · {notify._hours(hours)} h") + " · " + _day_label(day)
    foot = [_btn("🗓 " + tr("ปฏิทินหลังบ้าน", "Open calendar"), uri=_admin("calendar"), primary=True)]
    return _bubble(title or ("📅 " + _day_label(day)), sub, rows, foot)


def calendar_card(D, start, days, perms):
    rows = []
    total = 0
    for i in range(days):
        d = (date.fromisoformat(start) + timedelta(days=i)).isoformat()
        ls = D.lessons_on(d)
        total += len(ls)
        who = ", ".join(dict.fromkeys(D.short((D.enr.get(s.get("enrolmentId")) or {}).get("studentId")) for s in ls))
        rows.append({"type": "box", "layout": "horizontal", "spacing": "md", "paddingAll": "8px", "cornerRadius": "10px",
                     "backgroundColor": "#EEF2FF" if d == D.today() else "#F8FAFC",
                     "action": {"type": "message", "label": "day", "text": tr("วันที่ ", "day ") + d},
                     "contents": [T(_day_label(d).rsplit(" ", 1)[0], size="xs", weight="bold", color="#0F172A", flex=4),
                                  T((who[:60] + ("…" if len(who) > 60 else "")) if ls else tr("ว่าง", "free"), size="xxs", color="#64748B", flex=6),
                                  T(str(len(ls)) if ls else "–", size="sm", weight="bold", color=NAVY if ls else "#CBD5E1", align="end", flex=1)]})
    end = (date.fromisoformat(start) + timedelta(days=days - 1)).isoformat()
    sub = tr(f"{total} คาบ · แตะวันเพื่อดูรายละเอียด", f"{total} lessons · tap a day for details")
    nxt = (date.fromisoformat(start) + timedelta(days=days)).isoformat()
    foot = [_btn("⏭ " + tr("ช่วงถัดไป", "Next days"), text=tr("14 วัน ", "14 days ") + nxt),
            _btn("🗓 " + tr("ปฏิทินหลังบ้าน", "Open calendar"), uri=_admin("calendar"), primary=True)]
    return _bubble("🗓 " + _day_label(start).rsplit(" ", 1)[0] + " – " + _day_label(end), sub, rows, foot)


TH_MONTHS = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"]


def month_card(D, ym, perms):
    """r77.047: the month like the back-office calendar — 7 columns, today marked, lessons per day; tap a day for its lessons."""
    y, m = (int(x) for x in ym.split("-"))
    first = date(y, m, 1)
    nxt = date(y + (m == 12), m % 12 + 1, 1)
    prev = date(y - (m == 1), (m - 2) % 12 + 1, 1)
    count, hours = {}, {}
    for s in D.sess:
        dd = s.get("date") or ""
        if dd[:7] == ym and s.get("status") not in ("cancelled", "rescheduled"):
            count[dd] = count.get(dd, 0) + 1
            hours[dd] = hours.get(dd, 0) + float(s.get("hours") or 0)
    today = D.today()
    heads = ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"] if notify.cur_lang() != "en" else ["S", "M", "T", "W", "T", "F", "S"]   # r77.048: weeks start on Sunday
    rows = [{"type": "box", "layout": "horizontal", "spacing": "xs", "contents": [
        T(h, size="xxs", weight="bold", color="#DC2626" if i in (0, 6) else "#64748B", align="center", flex=1) for i, h in enumerate(heads)]}]
    day = first - timedelta(days=(first.weekday() + 1) % 7)
    while True:
        cells = []
        for _ in range(7):
            iso = day.isoformat()
            if day.month != m:
                cells.append({"type": "box", "layout": "vertical", "flex": 1, "height": "46px", "contents": [{"type": "filler"}]})
            else:
                n = count.get(iso, 0)
                bg = "#F8FAFC" if not n else "#DBEAFE" if n <= 2 else "#BFDBFE" if n <= 4 else "#93C5FD"
                cell = {"type": "box", "layout": "vertical", "flex": 1, "height": "46px", "cornerRadius": "8px", "backgroundColor": bg, "paddingTop": "4px",
                        "action": {"type": "message", "label": str(day.day), "text": tr("วันที่ ", "day ") + iso},
                        "contents": [T(str(day.day), size="xs", weight="bold", align="center", color="#FFFFFF" if iso == today else ("#DC2626" if day.weekday() >= 5 else "#0F172A")),
                                     T(("● " + str(n)) if n else "·", size="xxs", align="center", color=NAVY if n else "#F8FAFC")]}
                if iso == today:
                    cell["backgroundColor"] = NAVY
                    cell["contents"][1]["color"] = "#FDE68A" if n else NAVY
                cells.append(cell)
            day += timedelta(days=1)
        rows.append({"type": "box", "layout": "horizontal", "spacing": "xs", "contents": cells})
        if day >= nxt:
            break
    total = sum(count.values())
    rows.append(T(tr(f"เดือนนี้ {total} คาบ · {notify._hours(sum(hours.values()))} ชม. · แตะวันที่เพื่อดูคาบ", f"{total} lessons · {notify._hours(sum(hours.values()))} h this month · tap a day"),
                  size="xxs", color="#64748B", margin="md"))
    title = (TH_MONTHS[m - 1] + " " + str(y + 543)) if notify.cur_lang() != "en" else first.strftime("%B %Y")
    foot = [{"type": "box", "layout": "horizontal", "spacing": "sm", "contents": [
                _btn("◀ " + tr("เดือนก่อน", "Previous"), text=tr("เดือน ", "month ") + prev.isoformat()[:7]),
                _btn(tr("เดือนถัดไป", "Next") + " ▶", text=tr("เดือน ", "month ") + nxt.isoformat()[:7])]},
            {"type": "box", "layout": "horizontal", "spacing": "sm", "contents": [
                _btn("📋 " + tr("รายการ 14 วัน", "14-day list"), text=tr("14 วัน", "14 days")),
                _btn("📅 " + tr("วันนี้", "Today"), text=tr("วันนี้", "today"))]},
            _btn("🗓 " + tr("ปฏิทินเต็มหลังบ้าน", "Full calendar"), uri=_admin("calendar"), primary=True)]
    b = _bubble("🗓 " + title, tr("ปฏิทินคาบเรียน", "Lesson calendar"), rows, foot)
    b["body"]["spacing"] = "xs"
    b["body"]["paddingAll"] = "10px"
    return b


def _course_line(D, e):
    x = D.st[e["id"]]
    nx = x["next"]
    when = notify._when(nx)[1 if notify.cur_lang() == "en" else 0] if nx else tr("ยังไม่มีนัด", "no lesson booked")
    left_col = "#DC2626" if x["left"] <= 2 else "#0F172A"
    return {"type": "box", "layout": "vertical", "paddingAll": "8px", "cornerRadius": "10px", "backgroundColor": "#F8FAFC",
            "action": {"type": "message", "label": "course", "text": tr("คอร์ส #", "course #") + e["id"]}, "contents": [
        {"type": "box", "layout": "horizontal", "contents": [
            T("📅 " + (e.get("courseCode") or "–"), size="sm", weight="bold", color="#0F172A", flex=3),
            T(tr(f"เหลือ {notify._hours(x['left'])}/{notify._hours(x['total'])} ชม.", f"{notify._hours(x['left'])}/{notify._hours(x['total'])} h left"), size="xs", color=left_col, align="end", flex=3)]},
        T(({"paused": "⏸ " + tr("พักเรียน · ", "paused · "), "cancelled": "✕ " + tr("ยกเลิก · ", "cancelled · ")}.get(e.get("status"), "")) + tr("ถัดไป: ", "Next: ") + when + tr(" · แตะดูตาราง", " · tap for timetable"), size="xxs", color="#64748B")]}


def students_cards(D, perms):
    cur = D.current()
    by = {}
    for e in cur:
        by.setdefault(e.get("studentId"), []).append(e)
    people = sorted(by.items(), key=lambda kv: D.short(kv[0]).lower())
    per, cap = 15, 150
    bubbles = []
    for i in range(0, min(len(people), cap), per):
        rows = []
        for sid, es in people[i:i + per]:
            left = sum(D.st[e["id"]]["left"] for e in es)
            low = any(D.st[e["id"]]["left"] <= 2 and e.get("status", "active") in ("active", "", None) for e in es)
            rows.append({"type": "box", "layout": "horizontal", "spacing": "md", "paddingAll": "8px", "cornerRadius": "10px", "backgroundColor": "#F8FAFC",
                         "action": {"type": "message", "label": "student", "text": tr("นักเรียน #", "student #") + str(sid)},
                         "contents": [{"type": "box", "layout": "vertical", "flex": 1, "contents": [
                                          T(D.name(sid) if D.twin(sid) else D.short(sid), size="sm", weight="bold", color="#0F172A"),
                                          T(f"{len(es)} " + tr("คอร์ส: ", "course(s): ") + " · ".join(e.get("courseCode") or "–" for e in es)[:80], size="xxs", color="#64748B")]},
                                      T(tr(f"{notify._hours(left)} ชม.", f"{notify._hours(left)} h"), size="xs", weight="bold", color="#DC2626" if low else NAVY, align="end", flex=0, gravity="center")]})
        bubbles.append(_bubble("👥 " + tr("นักเรียนที่กำลังเรียน", "Students in a course"),
                               tr(f"{len(people)} คน · {len(cur)} คอร์ส · แตะชื่อเพื่อดูรายละเอียด", f"{len(people)} students · {len(cur)} courses · tap a name") + (f" · {i // per + 1}/{(min(len(people), cap) + per - 1) // per}" if len(people) > per else ""),
                               rows, [_btn("🔎 " + tr("เปิดในหลังบ้าน", "Open the list"), uri=_admin("people?role=student"), primary=True)]))
    if not bubbles:
        bubbles = [_bubble("👥 " + tr("นักเรียน", "Students"), "", [T(tr("ยังไม่มีนักเรียนที่กำลังเรียน", "No student in a course right now"), size="sm", color="#94A3B8")])]
    return bubbles


def student_card(D, sid, perms):
    u = D.users.get(sid) or {}
    es = [e for e in D.enrs if e.get("studentId") == sid]
    cur = [e for e in es if not D.finished(e)]
    done = [e for e in es if e not in cur]
    info = [x for x in ((tr("ชั้น ", "Grade ") + str(u["grade"])) if u.get("grade") else "", (tr("ผู้ปกครอง: ", "Parent: ") + D.name(u["guardianId"], False)) if u.get("guardianId") else "",
                        tr("เชื่อม LINE แล้ว", "LINE connected") if D.con.execute("SELECT 1 FROM line_users WHERE user_id IN (?,?) LIMIT 1", (sid, u.get("guardianId") or "")).fetchone() else tr("ยังไม่เชื่อม LINE", "LINE not connected")) if x]
    rows = [T(" · ".join(info), size="xs", color="#64748B")]
    rows += [_course_line(D, e) for e in cur[:8]] or [T(tr("ไม่มีคอร์สที่กำลังเรียน", "No course in progress"), size="sm", color="#94A3B8")]
    last = max((D.st[e["id"]]["last"] for e in es if D.st[e["id"]]["last"]), key=lambda s: (s.get("date", ""), s.get("start", "")), default=None)
    if last:
        rows.append(T(tr("เรียนล่าสุด: ", "Last lesson: ") + notify._when(last)[1 if notify.cur_lang() == "en" else 0] + ((" · " + last["topic"][:60]) if last.get("topic") else ""), size="xxs", color="#64748B", margin="md"))
    nxt = sorted((x for x in D.sess if (D.enr.get(x.get("enrolmentId")) or {}).get("studentId") == sid and x.get("status") == "scheduled" and x.get("date", "") >= D.today()),
                 key=lambda x: (x.get("date", ""), x.get("start", "")))[:4]
    if nxt and "lessons" in perms:
        rows.append(T(tr("คาบถัดไป (แตะเพื่อจัดการ)", "Next lessons (tap to manage)"), size="xxs", weight="bold", color="#334155", margin="md"))
        rows += [_lesson_row(D, x) for x in nxt]
    foot_extra = []
    if "contact" in perms:
        g = D.users.get(u.get("guardianId")) or {}
        for who, p in (((u.get("nick") or u.get("name") or ""), u), ((tr("ผู้ปกครอง ", "Parent ") + (g.get("nick") or g.get("name") or "")), g)):
            bits = [x for x in (p.get("phone"), p.get("email")) if x]
            if bits:
                rows.append(T("📇 " + who + ": " + " · ".join(str(b) for b in bits), size="xs", color="#334155"))
            ph = re.sub(r"[^\d+]", "", str(p.get("phone") or ""))
            if len(ph) >= 9 and len(foot_extra) < 2:
                foot_extra.append(_btn("📞 " + tr("โทร ", "Call ") + who[:12], uri="tel:" + ph))
    for o in D.twin(sid)[:3]:
        oc = [e.get("courseCode") or "–" for e in D.enrs if e.get("studentId") == o["id"] and not D.finished(e)]
        rows.append({"type": "box", "layout": "vertical", "paddingAll": "8px", "cornerRadius": "10px", "backgroundColor": "#FEF3C7", "margin": "md",
                     "action": {"type": "message", "label": "student", "text": tr("นักเรียน #", "student #") + o["id"]},
                     "contents": [T("⚠️ " + tr("มีอีกระเบียนชื่อเดียวกัน: ", "Another record, same name: ") + D.name(o["id"]), size="xs", weight="bold", color="#92400E"),
                                  T((" · ".join(oc) if oc else tr("ไม่มีคอร์สที่กำลังเรียน", "no course in progress")) + tr(" · แตะดู", " · tap to open"), size="xxs", color="#92400E")]})
    if done:
        rows.append(T(tr(f"จบแล้ว {len(done)} คอร์ส (แตะดูตาราง)", f"{len(done)} finished (tap for timetable)"), size="xxs", color="#64748B", margin="md"))
        rows += [{"type": "box", "layout": "horizontal", "paddingAll": "6px", "cornerRadius": "8px", "backgroundColor": "#F1F5F9",
                  "action": {"type": "message", "label": "course", "text": tr("คอร์ส #", "course #") + e["id"]},
                  "contents": [T("🎓 " + (e.get("courseCode") or "–"), size="xs", color="#334155", flex=3),
                               T(_short_date((D.st[e["id"]]["last"] or {}).get("date", "")) if D.st[e["id"]]["last"] else "–", size="xxs", color="#94A3B8", align="end", flex=2)]}
                 for e in done[:6]]
    return _bubble("👤 " + D.name(sid), tr(f"{len(cur)} คอร์สที่กำลังเรียน", f"{len(cur)} course(s) in progress"), rows,
                   foot_extra + [_btn("✏️ " + tr("แก้ / จองในหลังบ้าน", "Edit / book"), uri=_admin("student/" + sid), primary=True)])


def attention_cards(D, perms, which=("low", "nobook", "ended")):
    cur = D.running()
    out = []
    if "low" in which:
        low = sorted((e for e in cur if D.st[e["id"]]["left"] <= 2), key=lambda e: D.st[e["id"]]["left"])
        rows = [{"type": "box", "layout": "horizontal", "paddingAll": "8px", "cornerRadius": "10px", "backgroundColor": "#FEF2F2",
                 "action": {"type": "message", "label": "student", "text": tr("นักเรียน #", "student #") + str(e.get("studentId"))},
                 "contents": [T(D.short(e.get("studentId")) + " · " + (e.get("courseCode") or "–"), size="sm", color="#0F172A", flex=4),
                              T(tr(f"เหลือ {notify._hours(D.st[e['id']]['left'])} ชม.", f"{notify._hours(D.st[e['id']]['left'])} h left"), size="xs", weight="bold", color="#DC2626", align="end", flex=2)]}
                for e in low[:20]]
        out.append(_bubble("⏳ " + tr("ชั่วโมงใกล้หมด (≤ 2 ชม.)", "Hours almost used (≤ 2 h)"), tr(f"{len(low)} คอร์ส · ควรคุยเรื่องต่อคอร์ส", f"{len(low)} courses · time to talk about renewing"),
                           rows or [T(tr("ไม่มี 👍", "None 👍"), size="sm", color="#059669")], [_btn("👥 " + tr("เปิดในหลังบ้าน", "Open in back office"), uri=_admin("people?role=student"), primary=True)], color="#9A3412"))
    if "nobook" in which:
        nob = [e for e in cur if not D.st[e["id"]]["next"] and D.st[e["id"]]["left"] > 0]
        rows = [{"type": "box", "layout": "horizontal", "paddingAll": "8px", "cornerRadius": "10px", "backgroundColor": "#FFFBEB",
                 "action": {"type": "message", "label": "student", "text": tr("นักเรียน #", "student #") + str(e.get("studentId"))},
                 "contents": [T(D.short(e.get("studentId")) + " · " + (e.get("courseCode") or "–"), size="sm", color="#0F172A", flex=4),
                              T(tr(f"เหลือ {notify._hours(D.st[e['id']]['left'])} ชม.", f"{notify._hours(D.st[e['id']]['left'])} h left"), size="xs", color="#92400E", align="end", flex=2)]}
                for e in nob[:20]]
        out.append(_bubble("📭 " + tr("ยังไม่มีนัดเรียน", "No lesson booked"), tr(f"{len(nob)} คอร์ส · ยังมีชั่วโมงแต่ไม่มีคาบถัดไป", f"{len(nob)} courses · hours left but nothing booked"),
                           rows or [T(tr("ไม่มี 👍", "None 👍"), size="sm", color="#059669")], [_btn("🗓 " + tr("จองคาบในหลังบ้าน", "Book in back office"), uri=_admin("calendar"), primary=True)], color="#92400E"))
    if "ended" in which:      # r77.048: courses that ended in the last 30 days — check / send the timetable
        since = (date.fromisoformat(D.today()) - timedelta(days=30)).isoformat()
        ended = sorted((e for e in D.enrs if D.finished(e) and D.st[e["id"]]["last"] and D.st[e["id"]]["last"].get("date", "") >= since),
                       key=lambda e: D.st[e["id"]]["last"].get("date", ""), reverse=True)
        rows = [{"type": "box", "layout": "horizontal", "paddingAll": "8px", "cornerRadius": "10px", "backgroundColor": "#ECFDF5",
                 "action": {"type": "message", "label": "course", "text": tr("คอร์ส #", "course #") + e["id"]},
                 "contents": [T(D.short(e.get("studentId")) + " · " + (e.get("courseCode") or "–"), size="sm", color="#0F172A", flex=4),
                              T(tr("จบ ", "ended ") + _short_date(D.st[e["id"]]["last"].get("date", "")), size="xs", color="#047857", align="end", flex=2)]}
                for e in ended[:20]]
        out.append(_bubble("🎓 " + tr("เพิ่งเรียนจบ (30 วัน)", "Just finished (30 days)"), tr(f"{len(ended)} คอร์ส · แตะเพื่อดู / ส่งตารางเรียน", f"{len(ended)} courses · tap to check / send the timetable"),
                           rows or [T(tr("ไม่มี", "None"), size="sm", color="#94A3B8")], None, color="#065F46"))
    return out


def _short_date(iso):
    try:
        d = date.fromisoformat(iso)
    except ValueError:
        return iso or "–"
    th_m = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."]
    return tr(f"{d.day} {th_m[d.month - 1]}", d.strftime("%d %b"))


# ---------------------------------------------------------------- r77.048: one course's timetable — check it, send it to the family
MARK = {"done": "✓", "noshow": "✗", "scheduled": "•", "cancelled": "✕", "rescheduled": "↪"}


def _course_lessons(D, e):
    return sorted((s for s in D.sess if s.get("enrolmentId") == e["id"]), key=lambda s: (s.get("date", ""), s.get("start", "")))


def course_cards(D, e, perms):
    ls = _course_lessons(D, e)
    x = D.st[e["id"]]
    live = [s for s in ls if s.get("status") not in ("cancelled", "rescheduled")]
    head = tr(f"เรียนแล้ว {notify._hours(x['used'])}/{notify._hours(x['total'])} ชม. · เหลือ {notify._hours(x['left'])} ชม. · {len(live)} คาบ",
              f"{notify._hours(x['used'])}/{notify._hours(x['total'])} h done · {notify._hours(x['left'])} h left · {len(live)} lessons")
    status = {"active": tr("กำลังเรียน", "Active"), "paused": tr("พักการเรียน", "Paused"), "completed": tr("จบแล้ว", "Completed"),
              "cancelled": tr("ยกเลิก", "Cancelled")}.get(e.get("status"), e.get("status") or "")
    if D.finished(e):
        status = tr("เรียนจบแล้ว", "Finished")
    rows_all, n = [], 0
    for s in ls:
        off = s.get("status") in ("cancelled", "rescheduled")
        if not off:
            n += 1
        w = notify._when(s)[1 if notify.cur_lang() == "en" else 0]
        rows_all.append({"type": "box", "layout": "horizontal", "spacing": "sm", "paddingAll": "6px", "cornerRadius": "8px",
                         "backgroundColor": "#F8FAFC" if not off else "#FEF2F2",
                         "action": {"type": "message", "label": "lesson", "text": tr("คาบ #", "lesson #") + s["id"]},
                         "contents": [T("–" if off else str(n), size="xxs", color="#94A3B8", flex=0, gravity="center"),
                                      T(w, size="xs", color="#94A3B8" if off else "#0F172A", flex=1, decoration="line-through" if off else "none"),
                                      T(MARK.get(s.get("status"), "•"), size="sm", weight="bold", flex=0, gravity="center",
                                        color={"done": "#059669", "noshow": "#DC2626", "cancelled": "#DC2626"}.get(s.get("status"), "#2563EB"))]})
    foot = []
    if "manage" in perms:
        foot.append(_btn("📤 " + tr("ส่งตารางให้ครอบครัว", "Send to family"), text=tr("ส่งตาราง #", "send timetable #") + e["id"], primary=True))
    foot.append(_btn("✏️ " + tr("เปิดในหลังบ้าน", "Open in back office"), uri=_admin("enrolment/" + e["id"])))
    if e.get("studentId"):
        foot.append(_btn("👤 " + tr("ดูนักเรียน", "Student"), text=tr("นักเรียน #", "student #") + e["studentId"]))
    title = "📅 " + (e.get("courseCode") or "–") + " · " + D.short(e.get("studentId"))
    chunks = [rows_all[i:i + 16] for i in range(0, len(rows_all), 16)][:6] or [[T(tr("ยังไม่มีคาบเรียน", "No lessons yet"), size="sm", color="#94A3B8")]]
    out = []
    for k, rows in enumerate(chunks):
        sub = (status + " · " + head) if k == 0 else tr(f"หน้า {k + 1}/{len(chunks)}", f"page {k + 1}/{len(chunks)}")
        if k == 0:
            rows = [T(tr("✓ เรียนแล้ว · ✗ ไม่มา · • นัดไว้ · ✕ ยกเลิก · แตะคาบเพื่อจัดการ", "✓ done · ✗ no-show · • booked · ✕ cancelled · tap a lesson"), size="xxs", color="#64748B")] + rows
        out.append(_bubble(title, sub, rows, foot if k == len(chunks) - 1 else None))
    return out


def timetable_text(D, e, lang):
    """The timetable as a chat message for the family (the same words in Thai or English)."""
    th = lang != "en"
    x = D.st[e["id"]]
    who = D.short(e.get("studentId"))
    lines = [("📅 ตารางเรียน " if th else "📅 Timetable ") + (e.get("courseCode") or "") + " · " + who,
             (f"เรียนแล้ว {notify._hours(x['used'])} จาก {notify._hours(x['total'])} ชม. · คงเหลือ {notify._hours(x['left'])} ชม." if th
              else f"{notify._hours(x['used'])} of {notify._hours(x['total'])} h done · {notify._hours(x['left'])} h left"), ""]
    n = 0
    for s in _course_lessons(D, e):
        if s.get("status") == "rescheduled":
            continue
        w = notify._when(s)[0 if th else 1]
        if s.get("status") == "cancelled":
            lines.append(f"–  {w}  ✕ " + ("งดเรียน" if th else "no class") + ((" (" + s["reason"] + ")") if s.get("reason") and th else ""))
            continue
        n += 1
        tag = {"done": "✓", "noshow": "✗ " + ("ขาด" if th else "absent"), "scheduled": ""}.get(s.get("status"), "")
        lines.append(f"{n}. {w}  {tag}".rstrip())
    lines += ["", "✓ = เรียนแล้ว · ✗ = ขาดเรียน · ✕ = งดเรียน" if th else "✓ = done · ✗ = absent · ✕ = no class",
              "สอบถาม/ขอเปลี่ยนเวลา ตอบในแชทนี้ได้เลยค่ะ — DeepDistrict" if th else "Questions or changes? Just reply in this chat — DeepDistrict"]
    return "\n".join(lines)[:4800]


def _recipients(D, e):
    out = []
    stu = D.users.get(e.get("studentId")) or {}
    for uid in [stu.get("guardianId"), stu.get("id")]:
        u = D.users.get(uid) if uid else None
        if u and u.get("active") is not False and uid not in [x["id"] for x in out]:
            out.append({"id": uid, "name": u.get("nick") or u.get("name") or "–", "role": u.get("role"),
                        "line": notify.line_ok(D.con, uid), "email": bool(u.get("email"))})
    return out


def send_confirm_card(D, e, perms):
    rc = _recipients(D, e)
    used = notify.line_used(D.con)
    quota = int((notify.settings(D.con) or {}).get("quota") or 300)
    rows = [T((e.get("courseCode") or "") + " · " + D.name(e.get("studentId")), size="sm", weight="bold", color="#0F172A"),
            T(tr("จะส่งให้:", "Goes to:"), size="xs", color="#64748B", margin="md")]
    for r in rc:
        how = "LINE ✓" if r["line"] else (tr("อีเมล / กล่องข้อความ", "email / inbox") if r["email"] else tr("กล่องข้อความในระบบ", "inbox only"))
        rows.append(T(("👪 " if r["role"] == "parent" else "🎓 ") + r["name"] + " — " + how, size="sm", color="#334155"))
    if not rc:
        rows.append(T(tr("ไม่มีผู้รับ (ยังไม่มีข้อมูลนักเรียน/ผู้ปกครอง)", "Nobody to send to"), size="sm", color="#DC2626"))
    rows.append(T(tr(f"ใช้ข้อความ LINE เดือนนี้ {used}/{quota} · ส่ง {sum(1 for r in rc if r['line'])} ข้อความ",
                     f"LINE messages this month {used}/{quota} · this sends {sum(1 for r in rc if r['line'])}"), size="xxs", color="#64748B", margin="md"))
    foot = [_btn("📤 " + tr("ยืนยันส่ง", "Send now"), text=tr("ยืนยันส่งตาราง #", "confirm send timetable #") + e["id"], primary=True),
            _btn(tr("ไม่ใช่ · กลับ", "No · back"), text=tr("คอร์ส #", "course #") + e["id"])] if rc else None
    return _bubble("❓ " + tr("ส่งตารางเรียน?", "Send the timetable?"), tr("ข้อความตารางเรียนทั้งคอร์ส ภาษาตามที่ครอบครัวเลือก", "The whole course timetable, in the family's language"), rows, foot, color="#7C2D12")


def send_timetable(con, o, D, e):
    """Queue the timetable for the learner and the parent through the normal notification pipeline. Returns (sent, text)."""
    rc = _recipients(D, e)
    smtp = bool((notify._kv(con, "smtp", {}) or {}).get("host"))
    th, en = timetable_text(D, e, "th"), timetable_text(D, e, "en")
    for r in rc:
        notify.queue(con, r["id"], "message", th, en, None, smtp)
    if rc:
        changed[0] = True
        _log(con, o, f"LINE ({o.get('name') or 'no name'}): timetable {e.get('courseCode') or ''} of {D.short(e.get('studentId'))} sent to {len(rc)} people")
    return len(rc), th


def waiting_cards(D, perms):
    con = D.con
    try:
        import staffalert
        staffalert.init(con)
        alerts = staffalert.listing(con, True, 15)
        n_alerts = staffalert.count_open(con)
    except Exception:
        alerts, n_alerts = [], 0
    reqs = [r for r in notify._col(con, "requests") if r.get("status") == "pending"]
    rows = []
    for a in alerts[:10]:
        links = [T(tr("เปิดแชท", "Open chat"), size="xs", color="#1C3FAE", flex=0,
                   action={"type": "uri", "label": "open", "uri": _admin((a.get("link") or "#/dashboard").lstrip("#/"))})]
        if "manage" in perms:
            links.append(T(tr("✓ ตอบแล้ว", "✓ Replied"), size="xs", color="#047857", flex=0,
                           action={"type": "message", "label": "replied", "text": tr("ตอบแล้ว #", "replied #") + str(a.get("id"))}))
        rows.append({"type": "box", "layout": "vertical", "paddingAll": "8px", "cornerRadius": "10px", "backgroundColor": "#F5F3FF", "spacing": "xs", "contents": [
            T((a.get("name") or "–") + " · " + (a.get("at") or "")[:16].replace("T", " "), size="xs", weight="bold", color="#0F172A"),
            T((a.get("text") or "")[:120] or tr("ขอคุยกับเจ้าหน้าที่", "Asked for staff"), size="xxs", color="#475569"),
            {"type": "box", "layout": "horizontal", "spacing": "lg", "contents": links}]})
    kinds = {"reschedule": tr("ขอเลื่อนคาบ", "Reschedule"), "cancel": tr("ขอยกเลิกคาบ", "Cancel"), "pause": tr("ขอพักเรียน", "Pause")}
    for r in reqs[:10]:
        e = D.enr.get(r.get("enrolmentId")) or {}
        rows.append({"type": "box", "layout": "vertical", "paddingAll": "8px", "cornerRadius": "10px", "backgroundColor": "#FFF7ED", "contents": [
            T("📨 " + kinds.get(r.get("type"), r.get("type") or tr("คำขอ", "Request")) + " · " + D.short(e.get("studentId")) + " · " + (e.get("courseCode") or ""), size="xs", weight="bold", color="#0F172A"),
            T((r.get("note") or "")[:120] or "–", size="xxs", color="#475569")]})
    foot = [_btn("💬 " + tr("ตอบในหลังบ้าน", "Reply in back office"), uri=_admin("dashboard"), primary=True)]
    if reqs:
        foot.append(_btn("📨 " + tr("ดูคำขอทั้งหมด", "All requests"), uri=_admin("requests")))
    return [_bubble("💬 " + tr("รอตอบ", "Waiting for a reply"), tr(f"ข้อความรอตอบ {n_alerts} · คำขอรออนุมัติ {len(reqs)}", f"{n_alerts} messages · {len(reqs)} requests"),
                    rows or [T(tr("ไม่มีอะไรค้าง 👍", "Nothing waiting 👍"), size="sm", color="#059669")], foot, color="#5B21B6")]


def home_card(D, o, perms):
    today = D.today()
    tl = D.lessons_on(today)
    cur = D.current()
    run = D.running()
    low = sum(1 for e in run if D.st[e["id"]]["left"] <= 2)
    nob = sum(1 for e in run if not D.st[e["id"]]["next"] and D.st[e["id"]]["left"] > 0)
    try:
        import staffalert
        staffalert.init(D.con)
        waiting = staffalert.count_open(D.con) + sum(1 for r in notify._col(D.con, "requests") if r.get("status") == "pending")
    except Exception:
        waiting = 0

    def tile(icon, num, label, text, bg):
        return {"type": "box", "layout": "vertical", "flex": 1, "cornerRadius": "14px", "paddingAll": "12px", "backgroundColor": bg, "spacing": "xs",
                "action": {"type": "message", "label": _lab(label), "text": text},
                "contents": [{"type": "box", "layout": "horizontal", "contents": [T(icon, size="lg", flex=0), T(str(num), size="xl", weight="bold", color="#0F172A", align="end")]},
                             T(label, size="xs", weight="bold", color="#334155")]}
    rows = []
    if "lessons" in perms:
        rows.append({"type": "box", "layout": "horizontal", "spacing": "sm", "contents": [
            tile("📅", len(tl), tr("คาบวันนี้", "Today"), tr("วันนี้", "today"), "#DBEAFE"),
            tile("🗓", len(D.lessons_on((date.fromisoformat(today) + timedelta(days=1)).isoformat())), tr("พรุ่งนี้", "Tomorrow"), tr("พรุ่งนี้", "tomorrow"), "#E0E7FF")]})
    if "students" in perms:
        rows.append({"type": "box", "layout": "horizontal", "spacing": "sm", "contents": [
            tile("👥", len({e.get("studentId") for e in cur}), tr("กำลังเรียน", "Students"), tr("นักเรียนทั้งหมด", "all students"), "#DCFCE7"),
            tile("⚠️", low + nob, tr("ต้องดูแล", "Attention"), tr("ต้องดูแล", "needs attention"), "#FEF3C7")]})
    if "inbox" in perms:
        rows.append({"type": "box", "layout": "horizontal", "spacing": "sm", "contents": [
            tile("💬", waiting, tr("รอตอบ", "Waiting"), tr("รอตอบ", "waiting"), "#F3E8FF"),
            tile("🗓", sum(1 for x in D.sess if (x.get("date") or "")[:7] == today[:7] and x.get("status") not in ("cancelled", "rescheduled")), tr("ปฏิทินเดือนนี้", "This month"), tr("ปฏิทิน", "calendar"), "#E0F2FE") if "lessons" in perms else
            {"type": "box", "layout": "vertical", "flex": 1, "contents": []}]})
    elif "lessons" in perms:
        rows.append({"type": "box", "layout": "horizontal", "spacing": "sm", "contents": [tile("🗓", sum(1 for x in D.sess if (x.get("date") or "")[:7] == today[:7] and x.get("status") not in ("cancelled", "rescheduled")), tr("ปฏิทินเดือนนี้", "This month"), tr("ปฏิทิน", "calendar"), "#E0F2FE")]})
    if "access" in perms:
        n = len(load(D.con)["owners"])
        rows.append({"type": "box", "layout": "horizontal", "spacing": "sm", "contents": [
            tile("🔐", n, tr("สิทธิ์ผู้ใช้ LINE", "LINE access"), tr("สิทธิ์ผู้ใช้", "access"), "#E2E8F0")]})
    rows.append(T(tr("ค้นหานักเรียน: พิมพ์ \"นักเรียน\" ตามด้วยชื่อ · แตะคาบเพื่อบันทึกหรือยกเลิก",
                     "Find a student: type \"student\" + a name · tap a lesson to mark or cancel it"), size="xxs", color="#94A3B8", margin="md"))
    return _bubble(tr("สวัสดีค่ะ ", "Hello ") + (o.get("name") or "") + " 👋", tr(*LEVEL_NAME[o["level"]]) + " · " + _day_label(today), rows,
                   [_btn("🏠 " + tr("เปิดหลังบ้าน", "Open back office"), uri=_admin(), primary=True)])


# ---------------------------------------------------------------- one lesson, and changing it from LINE
REASONS = [("teacher_sick", "🤒", "ครูลาป่วย", "Teacher is sick"), ("teacher", "🧑‍🏫", "ครูลากิจ / ติดภารกิจ", "Teacher on leave / other duty"),
           ("sick", "🤧", "ผู้เรียนลาป่วย", "Learner is sick"), ("personal", "📝", "ผู้เรียนลากิจ", "Learner on personal leave"),
           ("school", "🏫", "ติดสอบ / กิจกรรมโรงเรียน", "School exam or activity"), ("family", "👨‍👩‍👧", "ติดธุระครอบครัว", "Family matter"),
           ("parent_cancel", "🙅", "ผู้ปกครองแจ้งงดเรียน", "Parent cancelled this lesson"), ("online", "📶", "Zoom / อินเทอร์เน็ตมีปัญหา", "Zoom / internet problem"),
           ("holiday", "🎌", "วันหยุดนักขัตฤกษ์", "Public holiday"), ("centre", "🏢", "ศูนย์ปิด / ห้องเรียนไม่ว่าง", "Centre closed / room not free")]
ACT = {"done": ("✓ เรียนแล้ว", "✓ Done"), "noshow": ("🚫 ไม่มาเรียน", "🚫 No-show"), "cancel": ("✕ ยกเลิกคาบ", "✕ Cancel lesson")}
ACT_WORDS = {"เรียนแล้ว": "done", "done": "done", "ไม่มาเรียน": "noshow", "no-show": "noshow", "noshow": "noshow", "ยกเลิกคาบ": "cancel", "cancel": "cancel"}


def _act_text(act, sid, reason="", confirm=False):
    word = {"done": tr("เรียนแล้ว", "done"), "noshow": tr("ไม่มาเรียน", "no-show"), "cancel": tr("ยกเลิกคาบ", "cancel")}[act]
    return (tr("ยืนยัน ", "confirm ") if confirm else "") + word + " #" + sid + ((" " + reason) if reason else "")


def lesson_card(D, s, perms):
    e = D.enr.get(s.get("enrolmentId")) or {}
    st = {"scheduled": tr("นัดไว้", "Booked"), "done": tr("เรียนแล้ว", "Done"), "noshow": tr("ไม่มาเรียน", "No-show"),
          "cancelled": tr("ยกเลิก", "Cancelled"), "rescheduled": tr("ย้ายแล้ว", "Moved")}.get(s.get("status"), s.get("status") or "–")
    tid = s.get("teacherId") or e.get("teacherId")
    rows = [T(notify._when(s)[1 if notify.cur_lang() == "en" else 0], size="md", weight="bold", color=NAVY),
            T(" · ".join(x for x in (e.get("courseCode") or "", (tr("ครู ", "Teacher ") + D.short(tid)) if tid else "",
                                     tr("ออนไลน์", "Online") if (s.get("mode") or e.get("mode")) == "online" else (s.get("location") or e.get("location") or "")) if x), size="xs", color="#64748B"),
            T(tr("สถานะ: ", "Status: ") + st + ((" · " + s["reason"]) if s.get("reason") else ""), size="xs", color="#334155")]
    if s.get("topic") and s.get("topic") != notify.AUTO_TOPIC:
        rows.append(T(tr("เรียน: ", "Learned: ") + s["topic"][:200], size="xs", color="#475569"))
    x = D.st.get(e.get("id")) or {}
    if x:
        rows.append(T(tr(f"คอร์สนี้เหลือ {notify._hours(x['left'])} จาก {notify._hours(x['total'])} ชม.", f"Course: {notify._hours(x['left'])} of {notify._hours(x['total'])} h left"), size="xxs", color="#64748B"))
    foot = []
    if "manage" in perms and s.get("status") == "scheduled":
        if s.get("date", "") <= D.today():
            foot.append({"type": "box", "layout": "horizontal", "spacing": "sm", "contents": [
                _btn(tr(*ACT["done"]), text=_act_text("done", s["id"])), _btn(tr(*ACT["noshow"]), text=_act_text("noshow", s["id"]))]})
        foot.append({"type": "box", "layout": "horizontal", "spacing": "sm", "contents": [
            _pick_btn("🕒 " + tr("เลื่อนวัน/เวลา", "Move"), "own move #" + s["id"], (s.get("date") or D.today()) + "T" + (s.get("start") or "09:00")[:5], D.today() + "T00:00"),
            _btn(tr(*ACT["cancel"]), text=_act_text("cancel", s["id"]))]})
    if "students" in perms and e.get("studentId"):
        foot.append(_btn("👤 " + tr("ดูนักเรียน", "Student"), text=tr("นักเรียน #", "student #") + e["studentId"]))
    foot.append(_btn("✏️ " + tr("แก้ในหลังบ้าน", "Back office"), uri=_admin("calendar"), primary=True))
    return _bubble("📘 " + D.short(e.get("studentId")), tr("คาบเรียน", "Lesson"), rows, foot)


MOVE_REASONS = [("parent_ask", "🙋", "ผู้ปกครองขอเลื่อน", "Family asked to move")] + [r for r in REASONS if r[0] != "parent_cancel"]


def _mins(hhmm):
    try:
        h, m = str(hhmm or "")[:5].split(":")
        return int(h) * 60 + int(m)
    except ValueError:
        return None


def _clashes(D, s, day, start):
    """Lessons of the same learner or the same teacher that overlap the new time."""
    e = D.enr.get(s.get("enrolmentId")) or {}
    a = _mins(start)
    if a is None:
        return []
    b = a + int(round(float(s.get("hours") or 1) * 60))
    tid = s.get("teacherId") or e.get("teacherId")
    out = []
    for x in D.sess:
        if x["id"] == s["id"] or x.get("date") != day or x.get("status") not in ("scheduled", "done", "noshow"):
            continue
        xe = D.enr.get(x.get("enrolmentId")) or {}
        same = xe.get("studentId") == e.get("studentId") or (tid and (x.get("teacherId") or xe.get("teacherId")) == tid)
        xa = _mins(x.get("start"))
        if not same or xa is None:
            continue
        xb = xa + int(round(float(x.get("hours") or 1) * 60))
        if a < xb and xa < b:
            out.append(x)
    return out


def _move_text(sid, day, start, reason="", confirm=False):
    return (tr("ยืนยันเลื่อนคาบ #", "confirm move #") if confirm else tr("เลื่อนคาบ #", "move #")) + sid + " " + day + " " + start + ((" " + reason) if reason else "")


def _move_card(D, s, day, start, perms):
    e = D.enr.get(s.get("enrolmentId")) or {}
    new = dict(s, date=day, start=start)
    rows = [T(D.name(e.get("studentId")) + " · " + (e.get("courseCode") or ""), size="sm", weight="bold", color="#0F172A"),
            T(tr("เดิม: ", "From: ") + notify._when(s)[1 if notify.cur_lang() == "en" else 0], size="xs", color="#64748B"),
            T(tr("ใหม่: ", "To: ") + notify._when(new)[1 if notify.cur_lang() == "en" else 0], size="sm", weight="bold", color=NAVY)]
    cl = _clashes(D, s, day, start)
    if cl:
        rows.append(T("⚠️ " + tr("ชนกับคาบอื่น: ", "Clashes with: ") + ", ".join(
            (x.get("start") or "")[:5] + " " + D.short((D.enr.get(x.get("enrolmentId")) or {}).get("studentId")) + " · " + ((D.enr.get(x.get("enrolmentId")) or {}).get("courseCode") or "")
            for x in cl[:3]) + tr(" — เลือกเวลาอื่น", " — pick another time"), size="xs", color="#DC2626", margin="md"))
        foot = [_pick_btn("🕒 " + tr("เลือกเวลาใหม่", "Pick another time"), "own move #" + s["id"], day + "T" + start, D.today() + "T00:00"),
                _btn(tr("กลับ", "Back"), text=tr("คาบ #", "lesson #") + s["id"])]
        return _bubble("🕒 " + tr("เลื่อนคาบ", "Move lesson"), tr("ยังเลื่อนไม่ได้", "Can't move yet"), rows, foot, color="#991B1B")
    rows.append(T(tr("เลือกเหตุผลเพื่อบันทึก (แสดงบนคาบ และแจ้งครอบครัวตามที่ตั้งไว้)", "Pick a reason to save (shown on the lesson; the family is told as set up)"), size="xs", color="#64748B", margin="md"))
    for k, ic, th, en in MOVE_REASONS:
        rows.append({"type": "box", "layout": "horizontal", "paddingAll": "8px", "cornerRadius": "10px", "backgroundColor": "#F8FAFC",
                     "action": {"type": "message", "label": "reason", "text": _move_text(s["id"], day, start, k, True)},
                     "contents": [T(ic + " " + tr(th, en), size="sm", color="#0F172A")]})
    foot = [_pick_btn("🕒 " + tr("เลือกเวลาใหม่", "Pick another time"), "own move #" + s["id"], day + "T" + start, D.today() + "T00:00"),
            _btn(tr("กลับ", "Back"), text=tr("คาบ #", "lesson #") + s["id"])]
    return _bubble("🕒 " + tr("เลื่อนคาบ", "Move lesson"), tr("แตะเหตุผลเพื่อยืนยัน", "Tap a reason to confirm"), rows, foot)


def do_move(con, o, D, s, day, start, reason):
    """Move one booked lesson to a new date / time — the same fields the back office writes. Returns an error text or ''."""
    me = _me(con, o)
    if not me or not WRITE:
        return tr("LINE นี้ยังไม่ได้ผูกกับบัญชีแอดมินในหลังบ้าน จึงแก้ไขไม่ได้", "This LINE is not tied to an active back-office admin, so it can only view.")
    if s.get("status") != "scheduled":
        return tr("คาบนี้ถูกเปลี่ยนไปแล้ว ดูสถานะล่าสุดด้านล่าง", "This lesson was already changed — see its latest state below.")
    if day < D.today():
        return tr("เลื่อนไปวันที่ผ่านมาแล้วไม่ได้", "Can't move a lesson into the past.")
    r = next((x for x in MOVE_REASONS if x[0] == reason), None)
    if not r:
        return tr("เลือกเหตุผลก่อน", "Pick a reason first.")
    if _clashes(D, s, day, start):
        return tr("เวลานี้ชนกับคาบอื่น เลือกเวลาใหม่", "That time clashes with another lesson — pick another.")
    if day == s.get("date") and start == (s.get("start") or "")[:5]:
        return tr("วันและเวลาเหมือนเดิม", "Same date and time as now.")
    rec = dict(s)
    if not rec.get("changedFrom"):
        rec["changedFrom"] = {"date": s.get("date"), "start": s.get("start") or "", "hours": s.get("hours")}
    rec.update({"date": day, "start": start, "changeReason": r[2] if notify.cur_lang() != "en" else r[3],
                "updatedAt": datetime.now(TZ).isoformat(timespec="seconds")})
    rec.pop("timeTBC", None)
    e = D.enr.get(s.get("enrolmentId")) or {}
    try:
        WRITE(con, me, {"upserts": {"sessions": [rec]},
                        "log": [f"LINE ({o.get('name') or 'no name'}): moved lesson {s.get('date')} {s.get('start') or ''} → {day} {start} · {e.get('courseCode') or ''} · {r[3]}"]})
    except Exception as ex:          # the same checks as the back office said no
        return tr("บันทึกไม่ได้: ", "Not saved: ") + str(ex)[:120]
    changed[0] = True
    return ""


def _reason_card(D, s, perms):
    rows = [T(tr("เลือกเหตุผล (จะแสดงบนคาบนี้ และชั่วโมงจะรอนัดใหม่)", "Pick a reason (shown on the lesson; the hours wait to be booked again)"), size="xs", color="#64748B")]
    for k, ic, th, en in REASONS:
        rows.append({"type": "box", "layout": "horizontal", "paddingAll": "8px", "cornerRadius": "10px", "backgroundColor": "#F8FAFC",
                     "action": {"type": "message", "label": "reason", "text": _act_text("cancel", s["id"], k)},
                     "contents": [T(ic + " " + tr(th, en), size="sm", color="#0F172A")]})
    return _bubble("✕ " + tr("ยกเลิกคาบ: ", "Cancel: ") + D.short((D.enr.get(s.get("enrolmentId")) or {}).get("studentId")),
                   notify._when(s)[1 if notify.cur_lang() == "en" else 0], rows, [_btn(tr("กลับ", "Back"), text=tr("คาบ #", "lesson #") + s["id"])], color="#991B1B")


def _confirm_card(D, s, act, reason, perms):
    r = next((x for x in REASONS if x[0] == reason), None)
    what = tr(*ACT[act]) + ((" · " + tr(r[2], r[3])) if r else "")
    e = D.enr.get(s.get("enrolmentId")) or {}
    rows = [T(D.name(e.get("studentId")) + " · " + (e.get("courseCode") or ""), size="sm", weight="bold", color="#0F172A"),
            T(notify._when(s)[1 if notify.cur_lang() == "en" else 0], size="sm", color="#334155"),
            T(tr("เปลี่ยนเป็น: ", "Change to: ") + what, size="sm", weight="bold", color="#991B1B" if act != "done" else "#047857"),
            T(tr("บันทึกในประวัติว่าแก้จาก LINE · ผู้ปกครองได้รับแจ้งตามที่ตั้งค่าไว้", "Saved in the history as changed from LINE · families are told as set in Settings"), size="xxs", color="#64748B")]
    return _bubble("❓ " + tr("ยืนยันการเปลี่ยนแปลง", "Confirm the change"), "", rows,
                   [_btn("✅ " + tr("ยืนยัน", "Confirm"), text=_act_text(act, s["id"], reason, True), primary=True),
                    _btn(tr("ไม่ใช่ · กลับ", "No · back"), text=tr("คาบ #", "lesson #") + s["id"])], color="#7C2D12")


def _me(con, o):
    """Who a change from LINE is saved as: the back-office admin who invited this LINE (still an active admin)."""
    u = notify._rec(con, "users", o.get("uid")) if o.get("uid") else None
    if not u or u.get("role") != "admin" or u.get("active") is False:
        return None
    return {"id": u["id"], "role": "admin", "name": (u.get("nick") or u.get("name") or "") + " · LINE " + (o.get("name") or "")}


def do_lesson(con, o, s, act, reason):
    """Change one lesson. Returns an error text or ''."""
    me = _me(con, o)
    if not me or not WRITE:
        return tr("LINE นี้ยังไม่ได้ผูกกับบัญชีแอดมินในหลังบ้าน จึงแก้ไขไม่ได้ (ดูได้อย่างเดียว) ขอรหัสใหม่จากแอดมินอีกครั้ง",
                  "This LINE is not tied to an active back-office admin, so it can only view. Ask an admin for a new code.")
    if s.get("status") != "scheduled":
        return tr("คาบนี้ถูกเปลี่ยนไปแล้ว ดูสถานะล่าสุดด้านล่าง", "This lesson was already changed — see its latest state below.")
    rec = dict(s)
    now = datetime.now(TZ).isoformat(timespec="seconds")
    if act in ("done", "noshow"):
        if s.get("date", "") > datetime.now(TZ).date().isoformat():
            return tr("คาบในอนาคตยังบันทึกว่าเรียนแล้วไม่ได้", "A future lesson can't be marked yet.")
        rec.update({"status": act, "autoDone": False, "markedAt": now, "markedBy": me["id"]})
        label = "done" if act == "done" else "no-show"
    else:
        r = next((x for x in REASONS if x[0] == reason), None)
        if not r:
            return tr("เลือกเหตุผลก่อน", "Pick a reason first.")
        rec.update({"status": "cancelled", "reason": r[2] if notify.cur_lang() != "en" else r[3], "cancelWhy": r[0], "cancelledAt": now,
                    "cancelledBy": me["id"], "autoDone": False})
        if rec.get("topic") == notify.AUTO_TOPIC:
            rec["topic"] = ""
        label = "cancelled (" + r[3] + ")"
    e = notify._rec(con, "enrolments", s.get("enrolmentId")) or {}
    try:
        WRITE(con, me, {"upserts": {"sessions": [rec]},
                        "log": [f"LINE ({o.get('name') or 'no name'}): lesson {s.get('date')} {s.get('start') or ''} · {e.get('courseCode') or ''} → {label}"]})
    except Exception as ex:          # the same checks as the back office said no
        return tr("บันทึกไม่ได้: ", "Not saved: ") + str(ex)[:120]
    changed[0] = True
    return ""


# ---------------------------------------------------------------- people who may use the owner menu (Super User)
def access_card(con, o, perms):
    d = load(con)
    rows = []
    for x in d["owners"]:
        me_ = x["lineId"] == o["lineId"]
        rows.append({"type": "box", "layout": "vertical", "paddingAll": "8px", "cornerRadius": "10px", "backgroundColor": "#F8FAFC", "spacing": "xs", "contents": [
            {"type": "box", "layout": "horizontal", "contents": [T((x.get("name") or "LINE") + (tr(" (คุณ)", " (you)") if me_ else ""), size="sm", weight="bold", color="#0F172A", flex=3),
                                                                 T(tr(*LEVEL_NAME[x["level"]]), size="xs", color=NAVY, align="end", flex=2)]},
            {"type": "box", "layout": "horizontal", "spacing": "md", "contents": [
                T(tr("เปลี่ยนระดับ", "Change level"), size="xs", color="#1C3FAE", flex=0, action={"type": "message", "label": "level", "text": tr("ระดับ #", "level #") + _sfx(x["lineId"])}),
                T(tr("นำออก", "Remove"), size="xs", color="#DC2626", flex=0, action={"type": "message", "label": "remove", "text": tr("นำออก #", "remove #") + _sfx(x["lineId"])})]}
             if not me_ else T(tr("เปลี่ยนของตัวเองไม่ได้ · ให้ Super User อีกคนหรือแอดมินทำ", "You can't change yourself"), size="xxs", color="#94A3B8")]})
    c = d.get("code") or {}
    if c.get("code") and float(c.get("exp") or 0) > time.time():
        rows.append(T(tr(f"รหัสเชิญที่ยังใช้ได้: {c['code']} ({tr(*LEVEL_NAME[c.get('level') or 'super'])}) หมดอายุ {datetime.fromtimestamp(c['exp'], TZ).strftime('%H:%M')}",
                         f"Invite code waiting: {c['code']} ({tr(*LEVEL_NAME[c.get('level') or 'super'])}) until {datetime.fromtimestamp(c['exp'], TZ).strftime('%H:%M')}"), size="xs", color="#92400E", margin="md"))
    rows.append(T(tr("👑 Super User: ทุกอย่าง + เพิ่ม/ลบผู้ใช้ · 🛠 ผู้จัดการ: ดู + แก้/เลื่อนคาบ + ข้อมูลติดต่อ · 👀 ดูอย่างเดียว: ตาราง นักเรียน รอตอบ",
                     "👑 Super User: everything + add/remove people · 🛠 Manager: view + change lessons + contacts · 👀 View only: lessons, students, waiting"), size="xxs", color="#64748B", margin="md"))
    foot = [_btn("➕ " + tr("เพิ่มผู้ใช้", "Add a person"), text=tr("เพิ่มผู้ใช้", "add user"), primary=True)]
    return _bubble("🔐 " + tr("สิทธิ์ผู้ใช้ LINE", "LINE access"), tr(f"{len(d['owners'])} คน", f"{len(d['owners'])} people"), rows, foot, color="#1E1B4B")


def _level_pick(target, verb):
    """Three level buttons; verb = "invite" (new code) or the suffix of a LINE user (change level)."""
    rows = []
    for lv in LEVELS:
        txt = (tr("เชิญ ", "invite ") + lv) if verb == "invite" else (tr("ระดับ ", "level ") + lv + " #" + verb)
        rows.append({"type": "box", "layout": "vertical", "paddingAll": "10px", "cornerRadius": "10px", "backgroundColor": "#F8FAFC",
                     "action": {"type": "message", "label": lv, "text": txt},
                     "contents": [T(tr(*LEVEL_NAME[lv]), size="sm", weight="bold", color="#0F172A"),
                                  T({"super": tr("ทุกอย่าง รวมถึงเพิ่ม/ลบผู้ใช้", "everything, incl. adding/removing people"),
                                     "manager": tr("ดูทั้งหมด แก้คาบ (เรียนแล้ว/ไม่มา/ยกเลิก) ปิดงานรอตอบ เห็นเบอร์โทร", "see all, change lessons, close waiting items, see phone numbers"),
                                     "viewer": tr("ดูตาราง ปฏิทิน นักเรียน งานรอตอบ (ไม่เห็นเบอร์โทร แก้ไม่ได้)", "see lessons, calendar, students, waiting (no contacts, no changes)")}[lv], size="xxs", color="#64748B")]})
    return _bubble("➕ " + tr("เลือกระดับ", "Pick a level") if verb == "invite" else "🔁 " + tr("เปลี่ยนระดับ: ", "Level for: ") + target, "", rows,
                   [_btn(tr("กลับ", "Back"), text=tr("สิทธิ์ผู้ใช้", "access"))], color="#1E1B4B")


def _by_sfx(con, sfx):
    return next((x for x in load(con)["owners"] if _sfx(x["lineId"]) == sfx), None)


# ---------------------------------------------------------------- words
W = {
    "home": {"เจ้าของ", "owner", "👑", "เมนูเจ้าของ", "owner menu", "👑 เมนูเจ้าของ", "👑 owner menu", "แดชบอร์ด", "dashboard", "super user", "ซุปเปอร์ยูสเซอร์"},
    "today": {"วันนี้", "today", "คาบวันนี้", "lessons today"},
    "tomorrow": {"พรุ่งนี้", "tomorrow"},
    "week": {"สัปดาห์นี้", "this week", "week", "7 วัน"},
    "calendar": {"ปฏิทิน", "calendar", "เดือนนี้", "this month"},
    "list14": {"14 วัน", "14 days", "รายการ 14 วัน", "14-day list"},
    "students": {"นักเรียนทั้งหมด", "all students", "นักเรียน", "students"},
    "attention": {"ต้องดูแล", "needs attention", "attention"},
    "low": {"ใกล้หมด", "ชั่วโมงใกล้หมด", "low hours"},
    "nobook": {"ยังไม่มีนัด", "ไม่มีนัด", "no lesson booked", "no booking"},
    "waiting": {"รอตอบ", "waiting", "ข้อความรอตอบ"},
    "access": {"สิทธิ์ผู้ใช้", "access", "จัดการสิทธิ์", "สิทธิ์"},
    "invite": {"เพิ่มผู้ใช้", "add user", "เชิญผู้ใช้"},
    "ended": {"เพิ่งจบ", "เรียนจบ", "just finished", "finished"},
}
NEED = {"month": "lessons", "list14": "lessons", "today": "lessons", "tomorrow": "lessons", "week": "lessons", "calendar": "lessons", "day": "lessons", "lesson": "lessons",
        "students": "students", "student": "students", "attention": "students", "low": "students", "nobook": "students", "waiting": "inbox",
        "act": "manage", "move": "manage", "replied": "manage", "access": "access", "invite": "access", "invitelv": "access", "level": "access", "setlevel": "access",
        "remove": "access", "removeok": "access", "course": "lessons", "send": "manage", "sendok": "manage", "ended": "students"}
GRANT = re.compile(r"^(?:👑\s*)?(?:เจ้าของ|owner)\s*[:#]?\s*(\d{6})$", re.I)


def _what(low):
    for k, words in W.items():
        if low in words:
            return k, ""
    pats = [(r"^(?:วันที่|day)\s+(\d{4}-\d{2}-\d{2})$", "day"), (r"^(?:ปฏิทิน|calendar|14 วัน|14 days)\s+(\d{4}-\d{2}-\d{2})$", "list14"), (r"^(?:เดือน|month)\s+(\d{4}-\d{2})$", "month"),
            (r"^(?:คาบ|lesson)\s*#\s*(\S+)$", "lesson"), (r"^(?:ตอบแล้ว|replied)\s*#\s*(\S+)$", "replied"),
            (r"^(?:เชิญ|invite)\s+(super|manager|viewer)$", "invitelv"), (r"^(?:ระดับ|level)\s*#\s*(\w{6})$", "level"),
            (r"^(?:ระดับ|level)\s+(super|manager|viewer)\s*#\s*(\w{6})$", "setlevel"),
            (r"^(?:นำออก|remove)\s*#\s*(\w{6})$", "remove"), (r"^(?:ยืนยันนำออก|confirm remove)\s*#\s*(\w{6})$", "removeok"),
            (r"^(?:นักเรียน|student)\s*#\s*(\S+)$", "student#"), (r"^(?:คอร์ส|course)\s*#\s*(\S+)$", "course"),
            (r"^(?:ส่งตาราง|send timetable)\s*#\s*(\S+)$", "send"), (r"^(?:ยืนยันส่งตาราง|confirm send timetable)\s*#\s*(\S+)$", "sendok")]
    for pat, k in pats:
        m = re.match(pat, low)
        if m:
            return (k, m.groups()) if k in ("setlevel",) else ("student", "#" + m.group(1)) if k == "student#" else (k, m.group(1))
    m = re.match(r"^(ยืนยัน\s*|confirm\s+)?(?:เลื่อนคาบ|move)\s*#\s*(\S+)\s+(\d{4}-\d{2}-\d{2})[ t](\d{1,2}:\d{2})(?:\s+(\w+))?$", low)
    if m:
        return "move", (bool(m.group(1)), m.group(2), m.group(3), m.group(4).zfill(5), m.group(5) or "")
    m = re.match(r"^(ยืนยัน\s*|confirm\s+)?(เรียนแล้ว|done|ไม่มาเรียน|no-show|noshow|ยกเลิกคาบ|cancel)\s*#\s*(\S+)(?:\s+(\w+))?$", low)
    if m:
        return "act", (bool(m.group(1)), ACT_WORDS[m.group(2)], m.group(3), m.group(4) or "")
    m = re.match(r"^(?:นักเรียน|student|หา|find)\s+(.{1,60})$", low)
    if m:
        return "student", m.group(1).strip()
    return None, ""


def grant(con, src, code, display):
    """Typing "เจ้าของ 123456": adds this LINE when the code is right. Returns (ok, message text)."""
    d = load(con)
    c = d.get("code") or {}
    if any(o["lineId"] == src for o in d["owners"]):
        return True, tr("LINE นี้มีสิทธิ์อยู่แล้วค่ะ", "This LINE already has access.")
    if not c.get("code") or float(c.get("exp") or 0) < time.time():
        return False, tr("รหัสหมดอายุหรือยังไม่ได้สร้าง ขอรหัสใหม่ (หลังบ้าน: ตั้งค่า → LINE ของเจ้าของ หรือ Super User กด ➕ เพิ่มผู้ใช้ ใน LINE)",
                         "No valid code. Ask for a new one (back office: Settings → Owner LINE, or a Super User taps ➕ Add a person in LINE).")
    if not secrets.compare_digest(str(c["code"]), code):
        c["tries"] = int(c.get("tries") or 0) + 1
        if c["tries"] >= CODE_TRIES:
            d.pop("code", None)
            _save(con, d)
            return False, tr("ผิดหลายครั้ง รหัสนี้ถูกยกเลิกแล้ว กรุณาขอรหัสใหม่", "Too many wrong tries — the code was cancelled. Ask for a new one.")
        d["code"] = c
        _save(con, d)
        return False, tr("รหัสไม่ถูกต้อง ลองใหม่อีกครั้งค่ะ", "Wrong code — try again.")
    d.pop("code", None)
    lv = c.get("level") if c.get("level") in LEVELS else "super"
    d["owners"].append({"lineId": src, "name": (display or "")[:60], "level": lv, "perms": list(LEVELS[lv]), "uid": c.get("byUid") or "",
                        "at": datetime.now(TZ).isoformat(timespec="minutes"), "by": c.get("by") or ""})
    _save(con, d)
    _jobs.append((src, "link"))
    return True, ""


def _log(con, o, text):
    if AUDIT:
        try:
            AUDIT(con, _me(con, o) or {"id": None, "name": "LINE " + (o.get("name") or "")}, text)
        except Exception:
            pass


def reply(con, src, text, site="", display=""):
    """The answer for an owner word, or None (then the normal LINE replies go on)."""
    text = (text or "").strip()
    low = text.lower()
    m = GRANT.match(text)
    if m:
        ok, msg = grant(con, src, m.group(1), display)
        o = owner(con, src)
        if ok and o and not msg:
            _log(con, o, f"LINE access given: {o.get('name') or 'LINE'} as {o['level']} (code made by {o.get('by') or '?'})")
            D = _Data(con)
            return _msg(tr("เปิดสิทธิ์แล้ว", "Access on"), [
                _bubble("✅ " + tr("เปิดสิทธิ์แล้ว: ", "Access on: ") + tr(*LEVEL_NAME[o["level"]]), tr("เมนูด้านล่างเปลี่ยนเป็นเมนูเจ้าของ", "The menu below is now the owner menu"),
                        [T(tr("ทำงานผ่าน LINE ได้เลย: ตารางวันนี้ ปฏิทิน นักเรียนทั้งหมด ข้อมูลติดต่อ งานรอตอบ"
                              + (" · แก้คาบ (เรียนแล้ว / ไม่มา / เลื่อน / ยกเลิก) ต้องยืนยันทุกครั้ง และบันทึกในประวัติ" if "manage" in o["perms"] else "")
                              + (" · เพิ่ม/ลบผู้ใช้อื่นที่ 🔐 สิทธิ์ผู้ใช้" if "access" in o["perms"] else ""),
                              "Work from LINE: today's lessons, calendar, all students, contacts, waiting items"
                              + (" · change lessons (done / no-show / move / cancel), always confirmed and kept in the history" if "manage" in o["perms"] else "")
                              + (" · add/remove people in 🔐 LINE access" if "access" in o["perms"] else "")), size="sm", color="#334155")]),
                home_card(D, o, o["perms"])], o["perms"])
        return _note(msg, o["perms"] if o else None, "✅" if ok else "⚠️")
    o = owner(con, src)
    if not o:
        return None
    what, arg = _what(low)
    if not what:
        return None
    perms = o["perms"]
    if what != "home" and NEED.get(what) not in perms:
        return _note(tr("LINE นี้ยังไม่ได้รับสิทธิ์ส่วนนี้ ขอให้ Super User เปลี่ยนระดับให้", "This LINE may not do this. A Super User can change its level."), perms, "🔒")
    D = _Data(con)
    today = D.today()
    if what == "home":
        _jobs.append((src, "link"))               # the owner menu comes back if anything replaced it
        return _msg(tr("เมนูเจ้าของ", "Owner menu"), [home_card(D, o, perms)], perms)
    if what in ("today", "tomorrow", "day"):
        day = today if what == "today" else (date.fromisoformat(today) + timedelta(days=1)).isoformat() if what == "tomorrow" else arg
        try:
            date.fromisoformat(day)
        except ValueError:
            return None
        title = {"today": "📅 " + tr("คาบเรียนวันนี้", "Lessons today"), "tomorrow": "➡️ " + tr("คาบเรียนพรุ่งนี้", "Lessons tomorrow")}.get(what)
        return _msg(tr("คาบเรียน ", "Lessons ") + _day_label(day), [day_card(D, day, perms, title)], perms)
    if what == "week":
        return _msg(tr("สัปดาห์นี้", "This week"), [calendar_card(D, today, 7, perms)], perms)
    if what in ("calendar", "month"):
        ym = arg if what == "month" else today[:7]
        try:
            date.fromisoformat(ym + "-01")
        except ValueError:
            ym = today[:7]
        return _msg(tr("ปฏิทิน ", "Calendar ") + ym, [month_card(D, ym, perms)], perms)
    if what == "list14":
        start = arg or today
        try:
            date.fromisoformat(start)
        except ValueError:
            start = today
        return _msg(tr("ปฏิทิน 14 วัน", "14-day calendar"), [calendar_card(D, start, 14, perms)], perms)
    if what == "students":
        if not arg or not isinstance(arg, str):
            return _msg(tr("นักเรียนที่กำลังเรียน", "Students in a course"), students_cards(D, perms), perms)
        if arg.startswith("#"):
            sid = next((k for k in D.users if k.lower() == arg[1:].lower()), None)
            return _msg(D.name(sid), [student_card(D, sid, perms)], perms) if sid else _note(tr("ไม่พบนักเรียนนี้", "Student not found"), perms, "🔎")
    if what in ("course", "send", "sendok"):
        e = next((x for x in D.enrs if x["id"].lower() == arg.lower()), None)
        if not e:
            return _note(tr("ไม่พบคอร์สนี้", "Course not found"), perms, "🔎")
        if what == "course":
            return _msg(tr("ตารางเรียน ", "Timetable ") + (e.get("courseCode") or ""), course_cards(D, e, perms), perms)
        if what == "send":
            return _msg(tr("ส่งตารางเรียน?", "Send the timetable?"), [send_confirm_card(D, e, perms)], perms)
        n, _ = send_timetable(con, o, D, e)
        return _msg(tr("ส่งตารางแล้ว", "Timetable sent"), [_bubble("✅ " + tr("ส่งตารางเรียนแล้ว", "Timetable sent"), "",
                    [T(tr(f"ส่งถึง {n} คน (LINE / อีเมล / กล่องข้อความ ตามที่แต่ละคนตั้งไว้) ภายใน 1 นาที",
                          f"Sent to {n} people (LINE / email / inbox, as each person chose) within a minute"), size="sm", color="#334155")],
                    [_btn(tr("ดูตาราง", "Timetable"), text=tr("คอร์ส #", "course #") + e["id"])], color="#047857")], perms)
    if what in ("attention", "low", "nobook", "ended"):
        which = ("low", "nobook", "ended") if what == "attention" else (what,)
        return _msg(tr("ต้องดูแล", "Needs attention"), attention_cards(D, perms, which), perms)
    if what == "waiting":
        return _msg(tr("รอตอบ", "Waiting"), waiting_cards(D, perms), perms)
    if what == "replied":
        try:
            import staffalert
            row = con.execute("SELECT id FROM staff_alerts WHERE lower(id)=? AND done=0", (arg.lower(),)).fetchone()
            if row:
                staffalert.mark_done(con, row["id"], "LINE " + (o.get("name") or ""))
        except Exception:
            row = None
        return _msg(tr("รอตอบ", "Waiting"), [_bubble("✓ " + tr("ปิดรายการแล้ว", "Marked as replied"), "", [T(tr("รายการนี้ออกจาก 'รอตอบ' แล้ว", "Removed from 'waiting'") if row else tr("รายการนี้ปิดไปแล้ว", "Already closed"), size="sm", color="#334155")])]
                    + waiting_cards(D, perms), perms)
    if what in ("lesson", "act"):
        sid = arg if what == "lesson" else arg[2]
        s = next((x for x in D.sess if x["id"].lower() == sid.lower()), None)
        if not s:
            return _note(tr("ไม่พบคาบนี้", "Lesson not found"), perms, "🔎")
        if what == "lesson":
            return _msg(tr("คาบเรียน", "Lesson"), [lesson_card(D, s, perms)], perms)
        sure, act, _, reason = arg
        if act == "cancel" and not reason:
            return _msg(tr("ยกเลิกคาบ", "Cancel lesson"), [_reason_card(D, s, perms)], perms)
        if not sure:
            return _msg(tr("ยืนยันการเปลี่ยนแปลง", "Confirm"), [_confirm_card(D, s, act, reason, perms)], perms)
        err = do_lesson(con, o, s, act, reason)
        D = _Data(con)
        s2 = next((x for x in D.sess if x["id"] == s["id"]), s)
        head = _bubble(("⚠️ " + tr("ยังไม่ได้บันทึก", "Not saved")) if err else ("✅ " + tr("บันทึกแล้ว", "Saved")), "",
                       [T(err or tr("เปลี่ยนแล้ว และบันทึกในประวัติ แก้กลับได้ในหลังบ้าน", "Changed and kept in the history — undo in the back office if needed."), size="sm", color="#334155")],
                       color="#991B1B" if err else "#047857")
        return _msg(tr("บันทึกแล้ว", "Saved") if not err else tr("ยังไม่ได้บันทึก", "Not saved"), [head, lesson_card(D, s2, perms)], perms)
    if what == "move":
        sure, sid, day, start, reason = arg
        s = next((x for x in D.sess if x["id"].lower() == sid.lower()), None)
        if not s:
            return _note(tr("ไม่พบคาบนี้", "Lesson not found"), perms, "🔎")
        try:
            date.fromisoformat(day)
        except ValueError:
            return _note(tr("วันที่ไม่ถูกต้อง", "Not a valid date"), perms, "⚠️")
        if not sure or not reason:
            return _msg(tr("เลื่อนคาบ", "Move lesson"), [_move_card(D, s, day, start, perms)], perms)
        err = do_move(con, o, D, s, day, start, reason)
        D = _Data(con)
        s2 = next((x for x in D.sess if x["id"] == s["id"]), s)
        head = _bubble(("⚠️ " + tr("ยังไม่ได้บันทึก", "Not saved")) if err else ("✅ " + tr("เลื่อนแล้ว", "Moved")), "",
                       [T(err or tr("บันทึกวันเวลาใหม่แล้ว เก็บเวลาเดิมและเหตุผลไว้ในประวัติ", "New time saved; the old time and the reason are kept in the history."), size="sm", color="#334155")],
                       color="#991B1B" if err else "#047857")
        return _msg(tr("เลื่อนแล้ว", "Moved") if not err else tr("ยังไม่ได้บันทึก", "Not saved"), [head, lesson_card(D, s2, perms)], perms)
    if what == "access":
        return _msg(tr("สิทธิ์ผู้ใช้ LINE", "LINE access"), [access_card(con, o, perms)], perms)
    if what == "invite":
        return _msg(tr("เลือกระดับ", "Pick a level"), [_level_pick("", "invite")], perms)
    if what == "invitelv":
        me = _me(con, o)
        try:
            c = new_code(con, "LINE " + (o.get("name") or ""), (me or {}).get("id") or o.get("uid") or "", arg)
        except ValueError as ex:
            return _note(str(ex), perms, "⚠️")
        _log(con, o, f"LINE invite code made for level {arg}")
        word = "เจ้าของ " + c["code"]
        return _msg(tr("รหัสเชิญ ", "Invite code ") + c["code"], [_bubble("➕ " + tr("รหัสเชิญ", "Invite code"), tr(*LEVEL_NAME[arg]) + tr(" · ใช้ได้ 10 นาที ครั้งเดียว", " · one use, 10 minutes"), [
            T(c["code"], size="3xl", weight="bold", color=NAVY, align="center"),
            T(tr(f"ส่งให้คนที่ต้องการ แล้วให้เขาพิมพ์ในแชท DeepDistrict ของเขาว่า\n\"{word}\"\nอย่าส่งในกลุ่มแชท",
                 f"Send it to the person; they type in their DeepDistrict chat:\n\"owner {c['code']}\"\nDon't post it in a group."), size="sm", color="#334155", align="center")])], perms)
    if what in ("level", "setlevel", "remove", "removeok"):
        x = _by_sfx(con, arg[1] if what == "setlevel" else arg)
        if not x:
            return _note(tr("ไม่พบผู้ใช้นี้", "Person not found"), perms, "🔎")
        if x["lineId"] == src:
            return _note(tr("เปลี่ยนสิทธิ์ของตัวเองไม่ได้", "You can't change your own access"), perms, "🔒")
        if what == "level":
            return _msg(tr("เปลี่ยนระดับ", "Change level"), [_level_pick(x.get("name") or "LINE", _sfx(x["lineId"]))], perms)
        if what == "setlevel":
            try:
                set_level(con, x["lineId"], arg[0])
            except ValueError as ex:
                return _note(str(ex), perms, "⚠️")
            _log(con, o, f"LINE access of {x.get('name') or 'LINE'} changed to {arg[0]}")
            return _msg(tr("สิทธิ์ผู้ใช้ LINE", "LINE access"), [access_card(con, o, perms)], perms)
        if what == "remove":
            return _msg(tr("ยืนยันนำออก", "Confirm remove"), [_bubble("❓ " + tr("นำออกจากเมนูเจ้าของ?", "Remove from the owner menu?"), "",
                        [T((x.get("name") or "LINE") + " · " + tr(*LEVEL_NAME[x["level"]]), size="sm", weight="bold", color="#0F172A"),
                         T(tr("เขาจะกลับไปเห็นเมนูลูกค้าตามปกติ", "They go back to the normal customer menu."), size="xs", color="#64748B")],
                        [_btn("🗑 " + tr("ยืนยันนำออก", "Remove"), text=tr("ยืนยันนำออก #", "confirm remove #") + _sfx(x["lineId"]), primary=True),
                         _btn(tr("กลับ", "Back"), text=tr("สิทธิ์ผู้ใช้", "access"))], color="#991B1B")], perms)
        if x["level"] == "super" and sum(1 for y in load(con)["owners"] if y["level"] == "super") <= 1:
            return _note(tr("ต้องมี Super User อย่างน้อย 1 คน", "Keep at least one Super User"), perms, "⚠️")
        remove(con, x["lineId"])
        _log(con, o, f"LINE access removed: {x.get('name') or 'LINE'}")
        return _msg(tr("สิทธิ์ผู้ใช้ LINE", "LINE access"), [access_card(con, o, perms)], perms)
    if what == "student":
        if arg.startswith("#"):
            sid = next((k for k in D.users if k.lower() == arg[1:].lower()), None)
            return _msg(D.name(sid), [student_card(D, sid, perms)], perms) if sid else _note(tr("ไม่พบนักเรียนนี้", "Student not found"), perms, "🔎")
        q = arg.lower()
        fields = ("name", "nick", "nameEn", "phone", "email") if "contact" in perms else ("name", "nick", "nameEn")
        hits = [u for u in D.users.values() if u.get("role") == "student" and any(q in str(u.get(f) or "").lower() for f in fields)]
        if not hits:
            return _note(tr(f"ไม่พบนักเรียนชื่อ \"{arg}\"", f"No student called \"{arg}\""), perms, "🔎")
        if len(hits) == 1:
            return _msg(D.name(hits[0]["id"]), [student_card(D, hits[0]["id"], perms)], perms)
        rows = [{"type": "box", "layout": "horizontal", "paddingAll": "8px", "cornerRadius": "10px", "backgroundColor": "#F8FAFC",
                 "action": {"type": "message", "label": "student", "text": tr("นักเรียน #", "student #") + u["id"]},
                 "contents": [{"type": "box", "layout": "vertical", "contents": [
                     T(D.name(u["id"]), size="sm", weight="bold", color="#0F172A"),
                     T(" · ".join(e.get("courseCode") or "–" for e in D.enrs if e.get("studentId") == u["id"] and not D.finished(e)) or tr("ไม่มีคอร์สที่กำลังเรียน", "no course in progress"), size="xxs", color="#64748B")]}]}
                for u in sorted(hits, key=lambda u: D.short(u["id"]))[:15]]
        return _msg(tr("เลือกนักเรียน", "Pick a student"), [_bubble("🔎 " + tr(f"พบ {len(hits)} คน", f"{len(hits)} found"), tr("แตะชื่อที่ต้องการ", "Tap a name"), rows)], perms)
    return None
