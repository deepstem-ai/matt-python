"""LINE course cards, quick replies in the chat, and the enrolment form (since 6.5 r72).

- Course cards: the admin chooses up to 10 courses and edits each card (emoji, colour, title, a short line, a
  description, hours, price, an optional https picture). The server builds the LINE Flex message from these checked
  fields only — no JSON from the browser goes to LINE as it is. Cards can be sent to everyone (broadcast) or to
  chosen people (multicast), and they are also the answers of the quick replies below.
- Quick reply: when someone types one of the chosen words (e.g. "คอร์ส", "สมัคร", "ราคา"), the chat answers with a
  question and one-tap buttons under it (one per course, "all courses", "enrol", "talk to staff"). Tapping a course
  answers with its card. Replies in the chat are free on LINE.
- Enrolment form: /pages/enrol.html?c=CODE (opened from a card or from the website) stores a request in the
  `enquiries` table. Staff see it in the back office (LINE → Course cards & form) and mark it contacted / done.
  Nothing else is added or changed: an enquiry is not a learner record until staff add one themselves.
"""
import json
import urllib.parse
import re
import secrets
import time
from datetime import datetime, timezone

MAX_CARDS = 10                      # a carousel holds 12 bubbles; quick replies 13 buttons (10 courses + 3)
MAX_OPEN = 500                      # enquiries kept at most (oldest done ones go first)
WORDS = ["คอร์ส", "สมัคร", "ราคา", "สนใจเรียน", "เรียนอะไรดี", "course", "courses", "price", "enrol", "enroll"]
QUESTION = "สนใจคอร์สไหนคะ? แตะเลือกด้านล่างได้เลย 👇\nWhich course are you interested in? Tap below."
ALL_TEXT = "ดูคอร์สทั้งหมด"
GRADES = ["ป.1", "ป.2", "ป.3", "ป.4", "ป.5", "ป.6", "ม.1", "ม.2", "ม.3", "ม.4", "ม.5", "ม.6", "มหาวิทยาลัย", "ทำงานแล้ว", "อื่น ๆ"]
INTEREST = ("ขอบคุณที่สนใจค่ะ 🙏 เจ้าหน้าที่ DeepDistrict จะตอบกลับในแชทนี้โดยเร็วที่สุด\n"
            "ถ้าสะดวก กรอกใบสมัครสั้น ๆ (1 นาที) ได้จากปุ่มด้านล่าง หรือพิมพ์ชั้นเรียนและวัน/เวลาที่สะดวกไว้ได้เลยค่ะ",
            "Thank you! 🙏 Our staff will reply here soon. You can also fill in the short form below (1 minute), or type the learner's grade and the days that suit you.")


def tr(th, en):
    import notify                      # late: notify imports this file
    return notify.tr(th, en)


def is_en():
    import notify
    return notify.cur_lang() == "en"


def en_card(c):
    """The card in English when the reply is English and the card has English words."""
    e = c.get("en") if isinstance(c.get("en"), dict) else None
    return dict(c, **{k: v for k, v in e.items() if v}) if e and is_en() else c


def notify_lab(s, n=20):
    s = " ".join(str(s or "").split())
    while len(s.encode("utf-16-le")) // 2 > n:
        s = s[:-1]
    return s


def init(con):
    con.executescript("""
    CREATE TABLE IF NOT EXISTS enquiries (id TEXT PRIMARY KEY, at TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'new', data TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS enrol_links (tok TEXT PRIMARY KEY, uid TEXT NOT NULL, at REAL NOT NULL);
    """)


def _now():
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def _kv(con, key, default):
    r = con.execute("SELECT value FROM kv WHERE key=?", (key,)).fetchone()
    return json.loads(r["value"]) if r else default


def _set_kv(con, key, value):
    con.execute("INSERT INTO kv (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value", (key, json.dumps(value, ensure_ascii=False)))


def _https(site=None):
    """The address for links in cards: always the centre's own (https://deepdistrict.si)."""
    import notify
    return notify.public_site()


def _txt(v, n):
    return re.sub(r"\s+", " ", str(v or "")).strip()[:n]


# ---------------------------------------------------------------- settings
TEMPLATES = ("gradient", "clean", "soft", "dark", "bold")
SIZES = {"md": "md", "lg": "lg", "xl": "xl"}


def default_config():
    return {"cards": [], "qr": {"on": False, "question": QUESTION, "words": list(WORDS)}, "form": {"on": True}, "intro": "",
            "look": {"tpl": "gradient", "size": "lg", "btn": "fill"}}


def config(con):
    c = _kv(con, "lineKit", None) or {}
    d = default_config()
    d["cards"] = [x for x in c.get("cards") or [] if isinstance(x, dict) and x.get("code")]
    d["qr"].update({k: v for k, v in (c.get("qr") or {}).items() if k in ("on", "question", "words")})
    d["form"].update({k: v for k, v in (c.get("form") or {}).items() if k in ("on",)})
    d["intro"] = c.get("intro") or ""
    d["look"].update({k: v for k, v in (c.get("look") or {}).items() if k in ("tpl", "size", "btn")})
    return d


def clean_card(c):
    c = c if isinstance(c, dict) else {}
    code = _txt(c.get("code"), 16).upper()
    if not re.fullmatch(r"[A-Z0-9][A-Z0-9_-]{1,15}", code):
        return None, "a card has a wrong course code"
    color = str(c.get("color") or "").strip()
    color = color if re.fullmatch(r"#[0-9A-Fa-f]{6}", color) else "#1C3FAE"
    img = str(c.get("img") or "").strip()[:900]
    if img and not re.fullmatch(r"https://[^\s\"'<>]+", img):
        return None, "a card picture must be an https:// link"
    out = {"code": code, "emoji": _txt(c.get("emoji"), 8) or "📘", "color": color, "title": _txt(c.get("title"), 60) or code,
           "line": _txt(c.get("line"), 80), "desc": _txt(c.get("desc"), 220), "hours": _txt(c.get("hours"), 24),
           "price": _txt(c.get("price"), 30), "tag": _txt(c.get("tag"), 16), "img": img}
    e = c.get("en") if isinstance(c.get("en"), dict) else {}
    en = {"title": _txt(e.get("title"), 60), "line": _txt(e.get("line"), 80), "desc": _txt(e.get("desc"), 220), "tag": _txt(e.get("tag"), 16)}
    if any(en.values()):
        out["en"] = {k: v for k, v in en.items() if v}       # optional English words (shown to people who chose English)
    return out, ""


def save(con, body):
    """Checks and stores the admin's settings. Returns (config, error)."""
    raw = body.get("cards") if isinstance(body.get("cards"), list) else []
    if len(raw) > MAX_CARDS:
        return None, f"at most {MAX_CARDS} course cards"
    cards, seen = [], set()
    for c in raw:
        card, err = clean_card(c)
        if err:
            return None, err
        if card["code"] in seen:
            continue
        seen.add(card["code"])
        cards.append(card)
    qr = body.get("qr") if isinstance(body.get("qr"), dict) else {}
    words = [w for w in (_txt(w, 24).lower() for w in (qr.get("words") or [])[:20]) if w]
    cfg = {"cards": cards,
           "qr": {"on": bool(qr.get("on")), "question": str(qr.get("question") or "").strip()[:300] or QUESTION, "words": words},
           "form": {"on": bool((body.get("form") or {}).get("on", True))},
           "intro": str(body.get("intro") or "").strip()[:300]}
    look = body.get("look") if isinstance(body.get("look"), dict) else {}
    cfg["look"] = {"tpl": look.get("tpl") if look.get("tpl") in TEMPLATES else "gradient", "size": look.get("size") if look.get("size") in SIZES else "lg",
                   "btn": "soft" if look.get("btn") == "soft" else "fill"}
    _set_kv(con, "lineKit", cfg)
    return cfg, ""


# ---------------------------------------------------------------- Flex messages
def _darker(hex_color, f=0.55):
    r, g, b = (int(hex_color[i:i + 2], 16) for i in (1, 3, 5))
    return "#%02X%02X%02X" % (int(r * f), int(g * f), int(b * f))


def _tint(hex_color, w):
    r, g, b = (int(hex_color[i:i + 2], 16) for i in (1, 3, 5))
    return "#%02X%02X%02X" % (round(r + (255 - r) * w), round(g + (255 - g) * w), round(b + (255 - b) * w))


def _short(title, n=20):
    t = re.split(r" · |: ", title)[0].strip()
    return t if len(t) <= n else t[:n - 1] + "…"


def enrol_url(site, code=""):
    web = _https(site)
    return web + "/pages/enrol.html" + ("?c=" + code + "&src=line" if code else "?src=line") if web else ""


def bubble(site, c, form_on=True, look=None):
    """One course card. Only checked fields (see clean_card) go in. look = {"tpl", "size", "btn"} (see TEMPLATES)."""
    web = _https(site)
    c = en_card(c)
    look = look or {}
    tpl, size = look.get("tpl") if look.get("tpl") in TEMPLATES else "gradient", SIZES.get(look.get("size"), "lg")
    col = c["color"]
    if tpl == "gradient":
        head_bg = {"background": {"type": "linearGradient", "angle": "135deg", "startColor": col, "endColor": _darker(col)}}
        ttl, sub, chip_bg, chip_fg, body_bg, txt, dim = "#FFFFFF", "#FFFFFFCC", "#FFFFFF33", "#FFFFFF", "#FFFFFF", "#334155", "#94A3B8"
    elif tpl == "clean":
        head_bg = {"backgroundColor": "#FFFFFF"}
        ttl, sub, chip_bg, chip_fg, body_bg, txt, dim = _darker(col, .8), "#64748B", col, "#FFFFFF", "#FFFFFF", "#334155", "#94A3B8"
    elif tpl == "soft":
        head_bg = {"backgroundColor": _tint(col, .82)}
        ttl, sub, chip_bg, chip_fg, body_bg, txt, dim = _darker(col, .6), _darker(col, .8), "#FFFFFFB3", _darker(col, .7), "#FFFFFF", "#334155", "#94A3B8"
    elif tpl == "dark":
        head_bg = {"background": {"type": "linearGradient", "angle": "160deg", "startColor": "#0F172A", "endColor": "#1E293B"}}
        ttl, sub, chip_bg, chip_fg, body_bg, txt, dim = "#FFFFFF", _tint(col, .45), col, "#FFFFFF", "#0F172A", "#CBD5E1", "#64748B"
    else:                                                     # bold: one strong colour
        head_bg = {"backgroundColor": col}
        ttl, sub, chip_bg, chip_fg, body_bg, txt, dim = "#FFFFFF", "#FFFFFFD9", "#00000033", "#FFFFFF", _tint(col, .9), "#1E293B", "#64748B"
    tsize = {"gradient": size, "clean": size, "soft": size, "dark": size, "bold": {"md": "lg", "lg": "xl", "xl": "xxl"}[size]}[tpl]
    top = [{"type": "box", "layout": "vertical", "height": "5px", "backgroundColor": col, "contents": []}] if tpl == "clean" else []
    head = dict({"type": "box", "layout": "vertical", "paddingAll": "18px", "spacing": "sm",
                 "contents": top + [
                     {"type": "box", "layout": "horizontal", "contents": [
                         {"type": "text", "text": c["emoji"], "size": "3xl", "flex": 0},
                         {"type": "box", "layout": "vertical", "flex": 1, "contents": []},
                         {"type": "box", "layout": "vertical", "flex": 0, "cornerRadius": "12px", "paddingAll": "4px", "paddingStart": "10px", "paddingEnd": "10px",
                          "backgroundColor": chip_bg, "contents": [{"type": "text", "text": ("🔥 " + c["tag"]) if c.get("tag") else c["code"], "size": "xs", "color": chip_fg, "weight": "bold"}]}]},
                     {"type": "text", "text": c["title"], "weight": "bold", "size": tsize, "color": ttl, "wrap": True, "maxLines": 3}]
                 + ([{"type": "text", "text": c["line"], "size": "sm", "color": sub, "wrap": True, "maxLines": 2}] if c.get("line") else [])}, **head_bg)
    facts = []
    if c.get("hours"):
        facts.append({"type": "box", "layout": "baseline", "spacing": "sm", "contents": [
            {"type": "text", "text": "⏱", "size": "sm", "flex": 0}, {"type": "text", "text": c["hours"], "size": "sm", "color": txt, "wrap": True}]})
    if c.get("price"):
        facts.append({"type": "box", "layout": "baseline", "spacing": "sm", "contents": [
            {"type": "text", "text": "💰", "size": "sm", "flex": 0}, {"type": "text", "text": c["price"], "size": "md" if tpl == "bold" else "sm", "color": txt, "weight": "bold", "wrap": True}]})
    body = {"type": "box", "layout": "vertical", "spacing": "md", "paddingAll": "16px", "backgroundColor": body_bg,
            "contents": ([{"type": "text", "text": c["desc"], "size": "sm", "color": txt, "wrap": True, "maxLines": 5}] if c.get("desc") else
                         [{"type": "text", "text": tr("แตะ “รายละเอียดคอร์ส” เพื่อดูเนื้อหา ผลลัพธ์ และวิธีเรียน", "Tap “Course details” for the outline, outcomes and how you learn"), "size": "sm", "color": txt, "wrap": True}] if web else [])
            + facts + [{"type": "text", "text": c["code"] + " · DeepDistrict", "size": "xxs", "color": dim}]}
    buttons = []
    fill = look.get("btn") != "soft"
    if form_on and web:
        buttons.append(dict({"type": "button", "style": "primary" if fill else "secondary", "height": "sm",
                             "action": {"type": "message", "label": tr("📝 สมัครเรียน", "📝 Enrol"), "text": tr("สมัครเรียน ", "enrol ") + c["code"]}}, **({"color": col} if fill else {"color": _tint(col, .75)})))
    if web:
        buttons.append({"type": "button", "style": "secondary" if tpl != "dark" else "primary", "height": "sm", **({"color": "#334155"} if tpl == "dark" else {}),
                        "action": {"type": "uri", "label": tr("รายละเอียดคอร์ส", "Course details"), "uri": web + "/pages/programs.html?lang=" + ("en" if is_en() else "th") + "&t=" + urllib.parse.quote(_short(c["title"], 70)) + "#course-" + urllib.parse.quote(c["code"])}})
    buttons.append({"type": "button", "style": "link", "height": "sm", **({"color": _tint(col, .5)} if tpl == "dark" else {"color": _darker(col, .85)}),
                    "action": {"type": "message", "label": tr("💬 สอบถาม", "💬 Ask"), "text": (tr("สนใจคอร์ส ", "Interested in ") + _short(c["title"], 60) + " (" + c["code"] + ")")[:300]}})
    b = {"type": "bubble", "size": "kilo", "header": head, "body": body,
         "footer": {"type": "box", "layout": "vertical", "spacing": "sm", "paddingAll": "12px", "backgroundColor": body_bg, "contents": buttons}}
    if c.get("img"):
        b["hero"] = {"type": "image", "url": c["img"], "size": "full", "aspectRatio": "20:13", "aspectMode": "cover"}
    return b


def carousel(site, cards, form_on=True, alt="", look=None):
    cards = cards[:12]
    return {"type": "flex", "altText": (alt or tr("คอร์สแนะนำจาก DeepDistrict: ", "Courses from DeepDistrict: ") + ", ".join(_short(en_card(c)["title"]) for c in cards))[:400],
            "contents": {"type": "carousel", "contents": [bubble(site, c, form_on, look) for c in cards]}}


def single(site, c, form_on=True, look=None):
    return {"type": "flex", "altText": (tr("คอร์ส ", "Course ") + en_card(c)["title"])[:400], "contents": bubble(site, c, form_on, look)}


def quick_items(site, cfg):
    """Buttons under a chat message (at most 13): each course, all courses, the form, talk to staff."""
    items = [{"type": "action", "action": {"type": "message", "label": notify_lab(c["emoji"] + " " + _short(en_card(c)["title"], 15)), "text": tr("คอร์ส ", "course ") + c["code"]}}
             for c in cfg["cards"][:MAX_CARDS - 1]]
    if len(cfg["cards"]) > 1:
        items.append({"type": "action", "action": {"type": "message", "label": tr("📚 ดูทั้งหมด", "📚 See all"), "text": tr(ALL_TEXT, "all courses")}})
    if cfg["form"]["on"] and _https(site) and len(items) < 11:
        items.append({"type": "action", "action": {"type": "uri", "label": tr("📝 กรอกใบสมัคร", "📝 Enrol form"), "uri": enrol_url(site)}})
    items = items[:11]
    items.append({"type": "action", "action": {"type": "message", "label": tr("💬 คุยกับเจ้าหน้าที่", "💬 Talk to staff"), "text": tr("ติดต่อเจ้าหน้าที่", "contact staff")}})
    import notify
    items.append(notify.lang_button())
    return items[:13]


def with_quick(msg, site, cfg):
    msg = dict(msg)
    msg["quickReply"] = {"items": quick_items(site, cfg)}
    return msg


def chat_reply(con, text, site):
    """The answer to a chat message, or None when the course cards have nothing to say."""
    cfg = config(con)
    if not cfg["cards"]:
        return None
    low = text.strip().lower()
    m = re.fullmatch(r"(?:📚\s*)?(?:คอร์ส|course)\s*([A-Za-z0-9_-]{2,16})", text.strip())
    if m:
        code = m.group(1).upper()
        card = next((c for c in cfg["cards"] if c["code"] == code), None)
        if card:
            return with_quick(single(site, card, cfg["form"]["on"], cfg["look"]), site, cfg)
    if low in (ALL_TEXT, "คอร์สทั้งหมด", "all courses"):
        return with_quick(carousel(site, cfg["cards"], cfg["form"]["on"], look=cfg["look"]), site, cfg)
    qr = cfg["qr"]
    if qr["on"] and len(low) <= 40 and any(w and (low == w or w in low) for w in qr["words"]):
        return {"type": "text", "text": qr["question"][:4900], "quickReply": {"items": quick_items(site, cfg)}}
    return None


# ---------------------------------------------------------------- r77.014: "ค้นหา …" / "search …" in the chat
SEARCH_RE = re.compile(r"(?:🔎\s*)?(?:ค้นหาคอร์ส|ค้นหา|หาคอร์ส|search|find)\s*(.{0,40})", re.I | re.S)
SEARCH_SYN = [(r"หมอ|แพทย์|medic|doctor", "แพทย์ medicine mmi tbat ucat tpat1"), (r"ทันต|dentist", "ทันต dentistry tbat"), (r"วิศว|engineer", "วิศว engineering tpat3 ats"),
              (r"คณิต|เลข|math", "คณิต math"), (r"อังกฤษ|english", "อังกฤษ english ielts toefl"), (r"ฟิสิก|physic", "ฟิสิกส์ physics"), (r"เคมี|chem", "เคมี chemistry"),
              (r"ชีว|bio", "ชีว biology"), (r"โค้ด|โค๊ด|โปรแกรม|cod", "โค้ด python programming coding"), (r"หุ่น|robot", "หุ่นยนต์ robot"), (r"เตรียมอุดม|triam", "เตรียมอุดม triam"),
              (r"นิติ|กฎหมาย|law", "นิติ law"), (r"สถาปัต|architect", "สถาปัต architecture"), (r"บริหาร|บัญชี|business|bba", "บริหาร business bba"),
              (r"จุฬา|chula", "จุฬา chula cu-aat cu-ats"), (r"สอบเข้า|entrance", "สอบเข้า entrance")]


def _all_cards(con, cfg):
    """Every course card staff have made: the main set plus each card set in the library (one per course code)."""
    seen, out = set(), []
    pools = [cfg["cards"]]
    try:
        import linelib
        pools += [it["data"].get("cards") or [] for it in linelib.load(con)["items"] if it.get("kind") == "cards"]
    except Exception:            # the library is optional
        pass
    for pool in pools:
        for c in pool:
            if isinstance(c, dict) and c.get("code") and c["code"] not in seen:
                seen.add(c["code"]); out.append(c)
    return out


def search_reply(con, text, site):
    """A search typed in the chat: the matching course cards, and a button to the same search on the website."""
    m = SEARCH_RE.fullmatch(text.strip())
    if not m:
        return None
    from urllib.parse import quote
    cfg, web, term = config(con), _https(site), re.sub(r"\s+", " ", m.group(1)).strip()
    staff = {"type": "action", "action": {"type": "message", "label": tr("💬 คุยกับเจ้าหน้าที่", "💬 Talk to staff"), "text": tr("ติดต่อเจ้าหน้าที่", "contact staff")}}
    def uri(label, path):
        return {"type": "action", "action": {"type": "uri", "label": notify_lab(label), "uri": web + path}}
    if term and len(term) > 10 and not re.search(r"[A-Za-z]{2,}\d", term):   # a whole sentence ("หาคอร์สให้ลูกหน่อยค่ะ"): offer the buttons, not "nothing found"
        hits0 = None
    else:
        hits0 = term
    if not hits0:
        items = [{"type": "action", "action": {"type": "message", "label": notify_lab(lab), "text": tr("ค้นหา ", "search ") + w}}
                 for lab, w in ((tr("🔤 อังกฤษ", "🔤 English"), "IELTS"), (tr("➗ คณิต", "➗ Maths"), tr("คณิต", "maths")), (tr("🩺 สายแพทย์", "🩺 Medicine"), tr("หมอ", "medicine")),
                                (tr("⚙️ วิศวะ", "⚙️ Engineering"), tr("วิศวะ", "engineering")), (tr("💻 เขียนโค้ด", "💻 Coding"), "Python"), (tr("🤖 หุ่นยนต์", "🤖 Robots"), tr("หุ่นยนต์", "robot")))]
        if web:
            items += [uri(tr("🧒 ม.ต้น", "🧒 M.1–M.3"), "/pages/programs.html?grade=lo#catalog"), uri(tr("🎓 ม.ปลาย", "🎓 M.4–M.6"), "/pages/programs.html?grade=hi#catalog"),
                      uri(tr("🔎 ค้นหาบนเว็บ", "🔎 Search the website"), "/pages/programs.html?find=")]
        items.append(staff)
        return {"type": "text", "text": tr("พิมพ์ \"ค้นหา\" ตามด้วยสิ่งที่อยากเรียนได้เลยค่ะ เช่น\n• ค้นหา IELTS\n• ค้นหา ม.4 คณิต\n• ค้นหา หมอ\nหรือแตะปุ่มด้านล่าง 👇",
                                           "Type \"search\" and what you'd like to learn, e.g.\n• search IELTS\n• search M.4 maths\n• search medicine\nor tap a button below 👇"),
                "quickReply": {"items": items[:13]}}
    words = [w for w in re.split(r"\s+", term.lower()) if w]
    def score(c):
        e = c.get("en") or {}
        hay = " ".join(str(x or "") for x in (c.get("code"), c.get("title"), c.get("line"), c.get("desc"), c.get("tag"), e.get("title"), e.get("line"), e.get("desc"))).lower()
        hay = re.sub(r"([มป])\.\s?([1-6])", r"\1\2", hay)
        total = 0
        for w in words:
            w = re.sub(r"([มป])\.?\s?([1-6])", r"\1\2", w)
            alts = [w] + [a for pat, syn in SEARCH_SYN if re.search(pat, w) for a in syn.split()]
            if str(c.get("code", "")).lower() == w:
                total += 50; continue
            found = [a for a in alts if (re.search(r"(?:^|[^a-z0-9])" + re.escape(a), hay) if re.fullmatch(r"[a-z0-9.+#-]+", a) else a in hay)]   # "mmi" must not hit "programming"
            hit = max(3 if a == w else 2 for a in found) if found else 0
            if not hit:
                return 0
            total += hit
        return total
    hits = sorted(((score(c), i, c) for i, c in enumerate(_all_cards(con, cfg))), key=lambda x: (-x[0], x[1]))
    hits = [c for sc, _, c in hits if sc][:MAX_CARDS]
    q = []
    if web:
        q.append(uri(tr("🔎 ดูผลทั้งหมดบนเว็บ", "🔎 All results on the website"), "/pages/programs.html?q=" + quote(term) + "#catalog"))
    if hits:
        msg = carousel(site, hits, cfg["form"]["on"], alt=tr("ผลการค้นหา: ", "Results: ") + term, look=cfg["look"])
        q += [{"type": "action", "action": {"type": "message", "label": tr("📚 ดูคอร์สทั้งหมด", "📚 All courses"), "text": tr(ALL_TEXT, "all courses")}}, staff]
        msg["quickReply"] = {"items": q}
        return msg
    q.append(staff)
    return {"type": "text", "text": tr(f"ยังไม่มีการ์ดคอร์สที่ตรงกับ \"{term}\" ในแชทนี้ค่ะ แตะ 🔎 เพื่อค้นหาบนเว็บไซต์ (มีครบทุกคอร์ส) หรือคุยกับเจ้าหน้าที่ได้เลย",
                                       f"No course card here matches \"{term}\" yet. Tap 🔎 to search the website (every course is there), or talk to our staff."),
            "quickReply": {"items": q}}


def interest_reply(con, text, site):
    """'สนใจ…' from a card or a menu button: thanks, plus one-tap buttons to the form (when it is on)."""
    cfg = config(con)
    web = _https(site)
    if not web or not cfg["form"]["on"]:
        return None
    m = re.search(r"\(([A-Z0-9][A-Z0-9_-]{1,15})\)\s*$", text)
    code = m.group(1) if m else ""
    items = [{"type": "action", "action": {"type": "uri", "label": tr("📝 กรอกใบสมัคร", "📝 Enrol form"), "uri": enrol_url(site, code)}}]
    if len(cfg["cards"]) > 1:
        items.append({"type": "action", "action": {"type": "message", "label": tr("📚 ดูคอร์สอื่น", "📚 Other courses"), "text": tr(ALL_TEXT, "all courses")}})
    items.append({"type": "action", "action": {"type": "message", "label": tr("💬 คุยกับเจ้าหน้าที่", "💬 Talk to staff"), "text": tr("ติดต่อเจ้าหน้าที่", "contact staff")}})
    return {"type": "text", "text": tr(*INTEREST), "quickReply": {"items": items}}


# ---------------------------------------------------------------- the enrolment form
# A link sent in a chat reply carries a token (u=…) that stands for that person's LINE account, so the form knows
# who sent it: no LINE ID to type (or to get wrong), staff answer in the same chat, and a "received" note goes back.
LINK_DAYS = 30
ENROL_RE = re.compile(r"(?:📝\s*)?(?:สมัครเรียน|สมัคร|กรอกใบสมัคร|enrol|enroll)(?:\s+([A-Za-z0-9_-]{2,16}))?", re.I)


def personal_token(con, uid):
    now = time.time()
    r = con.execute("SELECT tok FROM enrol_links WHERE uid=? AND at > ? ORDER BY at DESC LIMIT 1", (uid, now - LINK_DAYS * 86400 + 86400)).fetchone()
    if r:
        return r["tok"]
    con.execute("DELETE FROM enrol_links WHERE at < ?", (now - LINK_DAYS * 86400,))
    tok = secrets.token_urlsafe(12)
    con.execute("INSERT INTO enrol_links (tok, uid, at) VALUES (?,?,?)", (tok, uid, now))
    return tok


def uid_of(con, tok):
    if not re.fullmatch(r"[A-Za-z0-9_-]{8,40}", tok or ""):
        return ""
    r = con.execute("SELECT uid FROM enrol_links WHERE tok=? AND at > ?", (tok, time.time() - LINK_DAYS * 86400)).fetchone()
    return r["uid"] if r else ""


def personalize(con, msg, uid):
    """Adds the person's token to every enrolment-form link in a reply."""
    if not uid or not msg:
        return msg
    tok = []

    def walk(o):
        if isinstance(o, dict):
            return {k: (add(v) if k in ("uri", "linkUri") and isinstance(v, str) else walk(v)) for k, v in o.items()}
        if isinstance(o, list):
            return [walk(x) for x in o]
        return o

    def add(u):
        if "/pages/enrol.html" not in u:
            return u
        if not tok:
            tok.append(personal_token(con, uid))
        return u + ("&" if "?" in u else "?") + "u=" + tok[0]
    return walk(msg)


def enrol_reply(con, text, site, uid):
    """"สมัครเรียน [CODE]" in the chat (the card's button, or typed): a personal link to the form."""
    m = ENROL_RE.fullmatch(text.strip())
    if not m:
        return None
    cfg = config(con)
    web = _https(site)
    if not web:
        return None
    if not cfg["form"]["on"]:
        return tr(INTEREST[0].split("\n")[0] + "\nพิมพ์ชื่อผู้เรียน ชั้นเรียน และวัน/เวลาที่สะดวกไว้ในแชทนี้ได้เลยค่ะ", "Thank you! 🙏 Please type the learner's name, grade and the days that suit you — our staff will reply here.")
    code = (m.group(1) or "").upper()
    card = next((c for c in cfg["cards"] if c["code"] == code), None)
    title = en_card(card)["title"] if card else ""
    T = lambda t, **k: {"type": "text", "text": t, "wrap": True, **k}
    bub = {"type": "bubble", "size": "kilo",
           "body": {"type": "box", "layout": "vertical", "spacing": "sm", "paddingAll": "18px", "contents": [
               T(tr("📝 ใบสมัครเรียน", "📝 Enrolment form"), weight="bold", size="lg", color="#0F172A"),
               *([T(tr("คอร์ส ", "Course: ") + title, size="sm", color="#1C3FAE", weight="bold")] if title else []),
               T(tr("กรอกสั้น ๆ 1 นาที ใบสมัครจะผูกกับ LINE นี้ เจ้าหน้าที่ตอบกลับในแชทนี้ ไม่ต้องพิมพ์ LINE ID", "A 1-minute form, linked to this LINE chat — our staff reply here. No LINE ID to type."), size="sm", color="#475569")]},
           "footer": {"type": "box", "layout": "vertical", "paddingAll": "12px", "contents": [
               {"type": "button", "style": "primary", "color": "#1C3FAE", "height": "sm",
                "action": {"type": "uri", "label": tr("เปิดใบสมัคร", "Open the form"), "uri": enrol_url(site, code)}}]}}
    return personalize(con, {"type": "flex", "altText": tr("ใบสมัครเรียน DeepDistrict", "DeepDistrict enrolment form"), "contents": bub}, uid)


FIELDS = {"course": 120, "courseCode": 16, "learner": 120, "nick": 40, "grade": 40, "school": 120, "parent": 120,
          "phone": 40, "line": 60, "email": 254, "mode": 20, "days": 200, "note": 600, "src": 20}


def public_info(con):
    cfg = config(con)
    return {"open": cfg["form"]["on"], "cards": [{"code": c["code"], "title": c["title"], "emoji": c["emoji"]} for c in cfg["cards"]], "grades": GRADES}


def clean(body):
    d = {k: _txt(body.get(k), n) for k, n in FIELDS.items()}
    d["courseCode"] = d["courseCode"].upper() if re.fullmatch(r"[A-Za-z0-9_-]{2,16}", d["courseCode"]) else ""
    d["email"] = d["email"].lower()
    d["src"] = d["src"] if d["src"] in ("line", "web") else "web"
    d["mode"] = d["mode"] if d["mode"] in ("online", "onsite", "either") else ""
    if not d["course"] and not d["courseCode"]:
        return None, "course"
    if len(d["learner"]) < 2:
        return None, "learner"
    if len(re.sub(r"\D", "", d["phone"])) < 9 and len(d["line"]) < 3 and not body.get("u"):
        return None, "phone"
    if d["email"] and not re.fullmatch(r"[^@\s]{1,64}@[^@\s]{1,190}\.[a-z]{2,24}", d["email"]):
        return None, "email"
    if not body.get("agree"):
        return None, "agree"
    return d, None


def add(con, d):
    """Stores one enquiry (a new row; nothing else changes). A copy sent twice within a day is kept once; the same
    LINE account sending the form again within a week (e.g. to correct a phone number) updates its own enquiry."""
    for r in con.execute("SELECT id, data FROM enquiries WHERE at > ?", (datetime.fromtimestamp(time.time() - 7 * 86400, timezone.utc).isoformat(timespec="seconds"),)).fetchall():
        o = json.loads(r["data"])
        if d.get("lineUser") and o.get("lineUser") == d["lineUser"] and o.get("courseCode") == d["courseCode"]:
            d = dict(d, staffNote=o.get("staffNote", ""), edited=_now())
            con.execute("UPDATE enquiries SET data=? WHERE id=?", (json.dumps(d, ensure_ascii=False), r["id"]))
            return "updated"
        if o.get("learner") == d["learner"] and o.get("phone") == d["phone"] and o.get("courseCode") == d["courseCode"] and o.get("course") == d["course"]:
            return "same"
    n = con.execute("SELECT COUNT(*) FROM enquiries").fetchone()[0]
    if n >= MAX_OPEN:
        old = con.execute("SELECT id FROM enquiries WHERE status='done' ORDER BY at LIMIT 1").fetchone()
        if not old:
            return "full"
        con.execute("DELETE FROM enquiries WHERE id=?", (old["id"],))
    con.execute("INSERT INTO enquiries (id, at, status, data) VALUES (?,?,?,?)", ("q" + secrets.token_hex(8), _now(), "new", json.dumps(d, ensure_ascii=False)))
    return "new"


def listing(con):
    out = []
    for r in con.execute("SELECT id, at, status, data FROM enquiries ORDER BY at DESC").fetchall():
        d = json.loads(r["data"])
        d["lineLinked"] = bool(d.pop("lineUser", ""))
        d.update(id=r["id"], at=r["at"], status=r["status"])
        out.append(d)
    return out


def count_new(con):
    return con.execute("SELECT COUNT(*) FROM enquiries WHERE status='new'").fetchone()[0]


def mark(con, qid, status, note=None):
    if status not in ("new", "contacted", "done"):
        return False
    r = con.execute("SELECT data FROM enquiries WHERE id=?", (qid,)).fetchone()
    if not r:
        return False
    if note is not None:
        d = json.loads(r["data"])
        d["staffNote"] = _txt(note, 300)
        con.execute("UPDATE enquiries SET data=? WHERE id=?", (json.dumps(d, ensure_ascii=False), qid))
    con.execute("UPDATE enquiries SET status=? WHERE id=?", (status, qid))
    return True


EDITABLE = ("learner", "nick", "grade", "school", "parent", "phone", "line", "email")


def edit(con, qid, body):
    """Staff correct the contact details of an enquiry (e.g. a wrong LINE ID or phone)."""
    r = con.execute("SELECT data FROM enquiries WHERE id=?", (qid,)).fetchone()
    if not r:
        return False
    d = json.loads(r["data"])
    for k in EDITABLE:
        if k in body:
            d[k] = _txt(body.get(k), FIELDS[k])
    d["email"] = (d.get("email") or "").lower()
    d["edited"] = _now()
    con.execute("UPDATE enquiries SET data=? WHERE id=?", (json.dumps(d, ensure_ascii=False), qid))
    return True


def line_user_of(con, qid):
    r = con.execute("SELECT data FROM enquiries WHERE id=?", (qid,)).fetchone()
    return (json.loads(r["data"]).get("lineUser") or "") if r else ""


def remove(con, qid):
    return con.execute("DELETE FROM enquiries WHERE id=?", (qid,)).rowcount > 0
