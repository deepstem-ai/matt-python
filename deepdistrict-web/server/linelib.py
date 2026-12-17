"""My LINE library (since 6.5 r74): saved menus and course-card sets that staff keep, copy, change and send again,
and the word customers type in the chat to get each one.

- An item is {id, kind: "menu" | "cards", name, keyword, updated, data, ...}. It lives in kv "lineLib" (a new
  setting of this feature; no learner, lesson or payment record is read or changed here).
- Card sets: data = {cards, look, intro}, checked with linekit.clean_card. One set is the main set: it is the one the
  auto reply ("คอร์ส …") and the enrolment form use (copied into kv "lineKit").
- Menus: data = the back-office wizard's choices (only read back by the back office). When saved, the picture
  (2500 x 1686) and a small 1040 px copy are kept in data/linelib/, with the button actions checked by the server
  (notify.season_tiles). The 1040 px copy lets the same menu be sent as a picture in the chat that people tap
  (a LINE "imagemap" message) when a customer types the menu's word.
"""
import json
import os
import re
import secrets
import time

import linekit
import notify

DIR = os.path.join(notify.DATA_DIR, "linelib")
MAX_ITEMS = 40
KINDS = ("menu", "cards")
RESERVED = {"หยุด", "stop", "ตาราง", "ชั่วโมง", "สรุป", "ยินยอม", "ไม่ยินยอม", "ไม่ใช่", "schedule", "hours", "summary",
            "ติดต่อเจ้าหน้าที่", "contact", "help", "?", linekit.ALL_TEXT}
LIST_WORDS = ("เมนู", "menu", "เมนูทั้งหมด", "ดูเมนู")       # shows a button for every item that has a word
PICK_TEXT = "เลือกคอร์ส"                                     # the tile menu of every card set that has a word
PICK_WORDS = (PICK_TEXT, "หมวดคอร์ส", "หมวด", "หมวดหมู่", "เลือกหมวด", "หมวดวิชา", "categories", "category")
PICK_ALSO = ("คอร์ส", "course", "courses", "class")      # these show the tile menu too once there are 2+ sets with a word
IM_W, IM_H = 1040, 701                                     # 2500 x 1686 scaled to LINE's imagemap width


def tr(th, en):
    return notify.tr(th, en)


def nm(it):
    """An item's name, in English when the reply is English and staff gave one."""
    e = (it.get("data") or {}).get("en") or {}
    return (e.get("name") if notify.cur_lang() == "en" and e.get("name") else it["name"])


def _now():
    return int(time.time())


def load(con):
    lib = linekit._kv(con, "lineLib", None) or {}
    items = [x for x in lib.get("items") or [] if isinstance(x, dict) and x.get("id") and x.get("kind") in KINDS]
    trash = [x for x in lib.get("trash") or [] if isinstance(x, dict) and x.get("id") and x.get("kind") in KINDS]
    return {"items": items, "main": lib.get("main") or "", "trash": trash}


TRASH_MAX = 20


def _store(con, lib):
    linekit._set_kv(con, "lineLib", {"items": lib["items"][:MAX_ITEMS], "main": lib.get("main") or "", "trash": (lib.get("trash") or [])[:TRASH_MAX]})


def _drop_files(iid):
    for p in ("", "-1040", "-t"):
        try:
            os.remove(_img_path(iid, p))
        except OSError:
            pass


def with_current_cards(con):
    """The library; on first use the course cards made in r72-r73 become the first card set (a new setting only)."""
    lib = load(con)
    if not lib["items"] and linekit._kv(con, "lineLib", None) is None:
        cfg = linekit.config(con)
        if cfg["cards"]:
            it = {"id": "L" + secrets.token_hex(5), "kind": "cards", "name": "การ์ดคอร์สชุดแรก", "keyword": "คอร์สแนะนำ",
                  "updated": _now(), "data": {"cards": cfg["cards"], "look": cfg["look"], "intro": cfg["intro"]}}
            lib = {"items": [it], "main": it["id"]}
        _store(con, lib)
    return lib


def norm_word(w):
    return re.sub(r"\s+", " ", str(w or "")).strip().lower()[:30]


def find(lib, iid):
    return next((x for x in lib["items"] if x["id"] == iid), None)


def _img_path(iid, part):
    return os.path.join(DIR, f"{iid}{part}.jpg")


def _jpeg(raw, max_bytes):
    import binascii
    try:
        b = binascii.a2b_base64(str(raw).split(",")[-1])
    except (binascii.Error, ValueError):
        return None
    k = notify.image_size(b)
    return b if k and k[0] == "image/jpeg" and len(b) <= max_bytes else None


def public(it):
    """What the back office gets for one item (pictures as links, not data)."""
    o = {k: it.get(k) for k in ("id", "kind", "name", "keyword", "updated", "data", "sent", "ver")}
    o["thumb"] = f"/f/lm/{it['id']}v{it.get('ver', 0)}/thumb" if it.get("hasThumb") else ""
    o["hasImage"] = bool(it.get("hasImg"))
    o["full"] = f"/f/lm/{it['id']}v{it.get('ver', 0)}/full" if it.get("hasImg") else ""
    return o


def save(con, body, site):
    """New or changed item. Returns (item, error)."""
    lib = with_current_cards(con)
    iid = str(body.get("id") or "")
    it = find(lib, iid) if iid else None
    if iid and not it:
        return None, "not found"
    kind = it["kind"] if it else body.get("kind")
    if kind not in KINDS:
        return None, "kind"
    if not it and len(lib["items"]) >= MAX_ITEMS:
        return None, f"the library holds {MAX_ITEMS} items — delete one first"
    name = re.sub(r"\s+", " ", str(body.get("name") or "")).strip()[:60] or ("เมนูใหม่" if kind == "menu" else "การ์ดคอร์สชุดใหม่")
    word = norm_word(body.get("keyword"))
    if word:
        if word in RESERVED or word in LIST_WORDS or word.replace(" ", "") in PICK_WORDS + GUIDE_WORDS or re.fullmatch(r"\d{6}", word):
            return None, "word reserved"
        if any(x["id"] != iid and norm_word(x.get("keyword")) == word for x in lib["items"]):
            return None, "word used"
    data = body.get("data") if isinstance(body.get("data"), dict) else {}
    if kind == "cards":
        raw = data.get("cards") if isinstance(data.get("cards"), list) else []
        if len(raw) > linekit.MAX_CARDS:
            return None, f"at most {linekit.MAX_CARDS} course cards"
        cards, seen = [], set()
        for c in raw:
            card, err = linekit.clean_card(c)
            if err:
                return None, err
            if card["code"] not in seen:
                seen.add(card["code"]); cards.append(card)
        look = data.get("look") if isinstance(data.get("look"), dict) else {}
        en = data.get("en") if isinstance(data.get("en"), dict) else {}
        en = {"name": re.sub(r"\s+", " ", str(en.get("name") or "")).strip()[:60], "intro": str(en.get("intro") or "").strip()[:300]}
        data = {"cards": cards, "intro": str(data.get("intro") or "").strip()[:300], **({"en": {k: v for k, v in en.items() if v}} if any(en.values()) else {}),
                "look": {"tpl": look.get("tpl") if look.get("tpl") in linekit.TEMPLATES else "gradient",
                         "size": look.get("size") if look.get("size") in linekit.SIZES else "lg", "btn": "soft" if look.get("btn") == "soft" else "fill"}}
    else:
        if len(json.dumps(data)) > 40000:
            return None, "menu too big (use a smaller own picture)"
    new = dict(it or {"id": "L" + secrets.token_hex(5), "kind": kind}, name=name, keyword=word, data=data, updated=_now())
    if kind == "menu":
        acts, err = menu_actions(body.get("menu"), site)
        if err:
            return None, err
        if acts is not None:
            new["actions"] = acts
        pics = {"": (body.get("image"), 1024 * 1024), "-1040": (body.get("im1040"), 400 * 1024), "-t": (body.get("thumb"), 120 * 1024)}
        got = {p: _jpeg(v, n) for p, (v, n) in pics.items() if v}
        if any(v is None for v in got.values()):
            return None, "picture not readable (JPEG, up to 1 MB)"
        if got:
            os.makedirs(DIR, exist_ok=True)
            for p, b in got.items():
                with open(_img_path(new["id"], p), "wb") as fh:
                    fh.write(b)
            new["ver"] = int(new.get("ver", 0)) + 1
            new["hasImg"] = new.get("hasImg") or "" in got
            new["hasThumb"] = new.get("hasThumb") or "-t" in got
            new["hasIm"] = new.get("hasIm") or "-1040" in got
    else:
        new["hasThumb"] = False
    lib["items"] = [new] + [x for x in lib["items"] if x["id"] != new["id"]] if not it else [new if x["id"] == new["id"] else x for x in lib["items"]]
    if kind == "cards" and (body.get("main") or lib.get("main") == new["id"] or not any(x["kind"] == "cards" and x["id"] != new["id"] for x in lib["items"])):
        lib["main"] = new["id"]
    _store(con, lib)
    if lib.get("main") == new["id"]:
        _make_main(con, new)
    return new, ""


def _make_main(con, it):
    cfg = linekit.config(con)
    cfg.update(cards=it["data"]["cards"], look=it["data"]["look"], intro=it["data"].get("intro", ""))
    linekit.save(con, cfg)


def set_main(con, iid):
    lib = load(con)
    it = find(lib, iid)
    if not it or it["kind"] != "cards":
        return False
    lib["main"] = iid
    _store(con, lib)
    _make_main(con, it)
    return True


def copy(con, iid):
    lib = load(con)
    it = find(lib, iid)
    if not it:
        return None, "not found"
    if len(lib["items"]) >= MAX_ITEMS:
        return None, f"the library holds {MAX_ITEMS} items — delete one first"
    new = json.loads(json.dumps(it))
    new.update(id="L" + secrets.token_hex(5), name=(it["name"] + " (สำเนา)")[:60], keyword="", updated=_now(), sent=None)
    for p in ("", "-1040", "-t"):
        src = _img_path(it["id"], p)
        if os.path.exists(src):
            with open(src, "rb") as a, open(_img_path(new["id"], p), "wb") as b:
                b.write(a.read())
    lib["items"].insert(0, new)
    _store(con, lib)
    return new, ""


def remove(con, iid):
    """Delete = move to the trash (kept with its pictures; it can be put back). The oldest beyond 20 is gone for good."""
    lib = load(con)
    it = find(lib, iid)
    if not it:
        return False
    lib["items"] = [x for x in lib["items"] if x["id"] != iid]
    if lib.get("main") == iid:
        lib["main"] = ""
    gone = dict(it, deletedAt=_now())
    lib["trash"] = [gone] + [x for x in lib["trash"] if x["id"] != iid]
    for old in lib["trash"][TRASH_MAX:]:
        _drop_files(old["id"])
    _store(con, lib)
    return True


def restore(con, iid):
    """Put an item from the trash back in the library. If its word is now used by another item, the word is left empty."""
    lib = load(con)
    it = next((x for x in lib["trash"] if x["id"] == iid), None)
    if not it:
        return None, "not found"
    if len(lib["items"]) >= MAX_ITEMS:
        return None, f"the library holds {MAX_ITEMS} items — delete one first"
    back = {k: v for k, v in it.items() if k != "deletedAt"}
    word = norm_word(back.get("keyword"))
    if word and any(norm_word(x.get("keyword")) == word for x in lib["items"]):
        back["keyword"] = ""
    lib["trash"] = [x for x in lib["trash"] if x["id"] != iid]
    lib["items"].insert(0, back)
    _store(con, lib)
    return back, ""


def purge(con, iid):
    """Delete for good (only from the trash)."""
    lib = load(con)
    if not any(x["id"] == iid for x in lib["trash"]):
        return False
    lib["trash"] = [x for x in lib["trash"] if x["id"] != iid]
    _store(con, lib)
    _drop_files(iid)
    return True


def mark_sent(con, iid, who):
    lib = load(con)
    it = find(lib, iid)
    if it:
        it["sent"] = {"at": _now(), "to": who}
        _store(con, lib)


def image_file(name):
    """/f/lm/<id>v<ver>/<part>: the menu picture people tap in the chat (LINE asks for widths 240…1040)."""
    m = re.fullmatch(r"(L[0-9a-f]{10})v\d{1,6}/(240|300|460|700|1040|thumb|full)", name or "")
    if not m:
        return None
    p = _img_path(m.group(1), {"thumb": "-t", "full": ""}.get(m.group(2), "-1040"))
    return p if os.path.exists(p) else None


# ---------------------------------------------------------------- the chat
def menu_actions(raw, site):
    """The checked actions of a saved menu: {"layout", "tiles", "promo"} → a list of (x, y, w, h, action) in 2500 x 1686."""
    if not raw:
        return None, ""
    if not isinstance(raw, dict):
        return None, "menu"
    layout = raw.get("layout") if raw.get("layout") in notify.SEASON_LAYOUTS else "g6"
    n = len(notify.SEASON_LAYOUTS[layout])
    tiles, err = notify.season_tiles(site, raw.get("tiles"), n)
    if err:
        return None, err
    promo = raw.get("promo") if isinstance(raw.get("promo"), dict) else None
    d = notify.season_def(site or "https://deepdistrict.si", "x", promo, tiles, None, layout)
    return [[a["bounds"]["x"], a["bounds"]["y"], a["bounds"]["width"], a["bounds"]["height"], a["action"]] for a in d["areas"]], ""


def imagemap(site, it):
    web = linekit._https(site)
    if not web or not it.get("hasIm") or not it.get("actions"):
        return None
    f = IM_W / notify.RICH_W
    acts = []
    for x, y, w, h, a in it["actions"]:
        area = {"x": round(x * f), "y": round(y * f), "width": max(1, round(w * f)), "height": max(1, round(h * f))}
        if a.get("type") == "uri":
            acts.append({"type": "uri", "linkUri": a["uri"], "area": area})
        elif a.get("type") == "message":
            acts.append({"type": "message", "text": a["text"], "area": area})
    if not acts:
        return None
    return {"type": "imagemap", "baseUrl": f"{web}/f/lm/{it['id']}v{it.get('ver', 0)}", "altText": ("เมนู " + it["name"])[:400],
            "baseSize": {"width": IM_W, "height": IM_H}, "actions": acts[:50]}


def quick(lib, site, form_on=True):
    """One button per item that has a word (at most 13), for the list after "เมนู"."""
    items = []
    if len(pick_sets(lib)) >= 2:
        items.append({"type": "action", "action": {"type": "message", "label": tr("📚 เลือกหมวดคอร์ส", "📚 Categories"), "text": notify.wd(PICK_TEXT)}})
    for it in lib["items"]:
        if it.get("keyword") and len(items) < 12:
            e = "📲" if it["kind"] == "menu" else "🃏"
            items.append({"type": "action", "action": {"type": "message", "label": notify._lab(e + " " + nm(it)), "text": it["keyword"]}})
    items = items[:10]
    if form_on and linekit._https(site):
        items.append({"type": "action", "action": {"type": "message", "label": tr("📝 สมัครเรียน", "📝 Enrol"), "text": notify.wd("สมัครเรียน")}})
    items.append({"type": "action", "action": {"type": "message", "label": tr("💬 คุยกับเจ้าหน้าที่", "💬 Talk to staff"), "text": notify.wd("ติดต่อเจ้าหน้าที่")}})   # always a way to a person
    items.append(notify.lang_button())
    return items


# ---- forgiving words: customers type short English words; capitals, spaces, dots, small typos and a Thai keyboard all still work
_TH_KEYS = {}
for _th, _en in (("ๆไำพะัีรนยบล", "qwertyuiop[]"), ("ฟหกดเ้่าสวง", "asdfghjkl;'"), ("ผปแอิืทมใฝ", "zxcvbnm,./"), ("ๅ/-ภถุึคตจขช", "1234567890-=")):
    _TH_KEYS.update(zip(_th, _en))

# Thai (and other) words that also open a ready-made set, by the set's English word. The set's own word always wins.
ALIASES = {
    "top": ("ยอดนิยม", "ฮิต", "popular", "hot"),
    "m1": ("ม1", "ม.1", "สอบเข้าม1", "สอบเข้าม.1", "เข้าม1", "ติวม1"),
    "m4": ("ม4", "ม.4", "สอบเข้าม4", "สอบเข้าม.4", "เข้าม4", "ติวม4"),
    "junior": ("ม.ต้น", "มต้น", "มัธยมต้น"),
    "senior": ("ม.ปลาย", "มปลาย", "มัธยมปลาย"),
    "eng": ("อังกฤษ", "ภาษาอังกฤษ", "อิ้ง", "อิ้งค์", "english"),
    "math": ("คณิต", "คณิตศาสตร์", "maths"),
    "sci": ("วิทย์", "วิทยาศาสตร์", "ฟิสิกส์", "เคมี", "ชีวะ", "ชีววิทยา", "physics", "chem", "bio"),
    "test": ("สอบอินเตอร์", "อินเตอร์", "ielts", "toefl", "toefljunior", "toeic", "sat", "ไอเอล", "ไอเอลส์", "โทเฟล", "โทเฟิล", "แซท"),
    "tcas": ("ทีแคส", "แพทย์", "alevel", "เอเลเวล", "tgat", "tpat", "กสพท"),
    "ai": ("เอไอ", "stem", "สเต็ม", "coding", "โค้ด", "เขียนโค้ด", "หุ่นยนต์", "robot", "python"),
    "research": ("วิจัย", "นวัตกรรม", "innovation", "โครงงาน"),
    "coach": ("แนะแนว", "โค้ช", "mentor", "coaching", "เมนเทอร์", "เข้ามหาลัย", "เข้ามหาวิทยาลัย", "มหาลัย", "เรียนต่อ", "ต่อนอก", "เรียนต่อต่างประเทศ", "วางแผนเรียนต่อ"),
}


def fold(w):
    """lower case, no spaces or marks: "Math." → "math", "M 1" → "m1"."""
    return re.sub(r"[\s.\-_'\"!?,/:;()]+", "", str(w or "").lower())


def _thai_keyboard(w):
    """English typed while the keyboard is on Thai: "ทฟะ้" → "math" (None when it is real Thai)."""
    w = str(w or "").strip()
    if not w or any(ch not in _TH_KEYS and not ch.isspace() for ch in w):
        return None
    return fold("".join(_TH_KEYS.get(ch, "") for ch in w))


def _dist(a, b):
    """Edit distance where swapping two letters counts as one ("mtah" → "math")."""
    d = [[i + j if not i * j else 0 for j in range(len(b) + 1)] for i in range(len(a) + 1)]
    for i in range(1, len(a) + 1):
        for j in range(1, len(b) + 1):
            d[i][j] = min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] != b[j - 1]))
            if i > 1 and j > 1 and a[i - 1] == b[j - 2] and a[i - 2] == b[j - 1]:
                d[i][j] = min(d[i][j], d[i - 2][j - 2] + 1)
    return d[-1][-1]


def resolve(text, words):
    """Which word a customer meant. words = {word: target}. Exact first, then forgiving; None when unsure."""
    raw = str(text or "")
    if not raw.strip() or len(raw) > 40:
        return None
    by = {}
    for k, v in words.items():
        by.setdefault(fold(k), v)
    for t in [fold(raw), _thai_keyboard(raw)]:
        if t and t in by:
            return by[t]
    for t in [x for x in (fold(raw), _thai_keyboard(raw)) if x and len(x) >= 3]:
        found = {}                                       # distance → the targets that close
        for k, v in by.items():
            if k.isascii() != t.isascii() or len(k) < 3:
                continue                                 # "m1" / "ai" must be typed as they are; Thai is compared with Thai
            n = _dist(t, k)
            if n <= (0 if len(k) <= 3 else 1 if len(k) <= 6 else 2) or (t.startswith(k) and len(t) <= 15) or (len(t) >= 4 and k.startswith(t)):
                found.setdefault(n, []).append(v)
        if found:
            best = found[min(found)]
            if all(x is best[0] for x in best):          # one clear answer only
                return best[0]
    return None


def _dark(h, f=.6):
    n = int(h[1:], 16)
    return "#" + "".join(f"{round(((n >> k) & 255) * f):02X}" for k in (16, 8, 0))


def pick_sets(lib):
    return [x for x in lib["items"] if x["kind"] == "cards" and x.get("keyword") and x["data"].get("cards")][:13]


def picker(con, site, lib=None, only=None, title=None, sub=None):
    """A tile menu: one colourful tile per card set that has a word — customers tap a tile (or type its word) to get those cards.
    only = the English words of the sets to show (the step-by-step guide); None = every set, with the guide tile first."""
    lib = lib or load(con)
    title = title or tr("📚 เลือกคอร์สที่สนใจ", "📚 Choose a course")
    sub = sub or tr("แตะหมวดที่ต้องการ", "Tap a category")
    sets = pick_sets(lib)
    if only is not None:
        sets = sorted([x for x in sets if fold(x["keyword"]) in only], key=lambda x: only.index(fold(x["keyword"])))
    if not sets:
        return None
    T = lambda t, **k: {"type": "text", "text": str(t), "wrap": True, **k}

    def emoji(it):
        first = (it["data"].get("intro") or "").split(" ")[0]
        return first if first and len(first) <= 4 and not first.isalnum() else (it["data"]["cards"][0].get("emoji") or "📘")

    def tile(it):
        col = it["data"]["cards"][0].get("color") or "#1C3FAE"
        col = col if re.fullmatch(r"#[0-9A-Fa-f]{6}", col) else "#1C3FAE"
        n = len(it["data"]["cards"])
        return {"type": "box", "layout": "vertical", "flex": 1, "cornerRadius": "16px", "paddingAll": "12px", "spacing": "xs",
                "background": {"type": "linearGradient", "angle": "135deg", "startColor": col, "endColor": _dark(col)},
                "action": {"type": "message", "label": notify._lab(nm(it)), "text": it["keyword"]},
                "contents": [T(emoji(it), size="xxl"), T(nm(it), size="sm", weight="bold", color="#FFFFFF", maxLines=2),
                             T(tr(f"{n} คอร์ส · แตะดู ›", f"{n} courses · tap ›"), size="xxs", color="#FFFFFFCC")]}
    tiles = [tile(it) for it in sets]
    cfg = linekit.config(con)
    if cfg.get("cards") and only is None:
        tiles.append({"type": "box", "layout": "vertical", "flex": 1, "cornerRadius": "16px", "paddingAll": "12px", "spacing": "xs", "backgroundColor": "#F1F5F9",
                      "action": {"type": "message", "label": tr("⭐ คอร์สแนะนำ", "⭐ Recommended"), "text": notify.wd(linekit.ALL_TEXT)},
                      "contents": [T("⭐", size="xxl"), T(tr("คอร์สแนะนำ", "Recommended"), size="sm", weight="bold", color="#0F172A"), T(tr("Recommended", "Our picks"), size="xxs", color="#64748B")]})
    if len(tiles) % 2:
        tiles.append({"type": "box", "layout": "vertical", "flex": 1, "contents": []})
    rows = [{"type": "box", "layout": "horizontal", "spacing": "sm", "contents": tiles[i:i + 2]} for i in range(0, len(tiles), 2)]
    top = []
    if only is None and len(sets) >= 3:      # not sure? one question, then only what fits
        top.append({"type": "box", "layout": "horizontal", "spacing": "md", "cornerRadius": "16px", "paddingAll": "12px", "backgroundColor": "#FEF3C7",
                    "borderWidth": "2px", "borderColor": "#F59E0B", "action": {"type": "message", "label": tr("🧭 ช่วยเลือกให้", "🧭 Help me choose"), "text": notify.wd(GUIDE_TEXT)},
                    "contents": [T("🧭", size="xxl", flex=0, gravity="center"),
                                 {"type": "box", "layout": "vertical", "contents": [T(tr("ไม่แน่ใจ? ให้เราช่วยเลือก", "Not sure? We'll help you choose"), size="md", weight="bold", color="#92400E"),
                                                                                    T(tr("ตอบ 1 คำถาม เห็นเฉพาะคอร์สที่เหมาะ ›", "Answer 1 question, see only what fits ›"), size="xs", color="#B45309")]}]})
    foot = []
    if cfg["form"]["on"] and linekit._https(site):
        foot.append({"type": "button", "style": "primary", "color": "#059669", "height": "sm", "action": {"type": "message", "label": tr("📝 สมัครเรียน", "📝 Enrol"), "text": notify.wd("สมัครเรียน")}})
    foot.append({"type": "button", "style": "secondary", "height": "sm", "action": {"type": "message", "label": tr("💬 ปรึกษาเจ้าหน้าที่", "💬 Talk to staff"), "text": notify.wd("ติดต่อเจ้าหน้าที่")}})
    fbox = [{"type": "box", "layout": "horizontal", "spacing": "sm", "contents": foot}]
    web = linekit._https(site)
    if only is not None:
        fbox.append({"type": "button", "style": "link", "height": "sm", "action": {"type": "message", "label": tr("📚 ดูหมวดอื่น", "📚 Other categories"), "text": notify.wd(PICK_TEXT)}})
    elif web:
        fbox.append({"type": "button", "style": "link", "height": "sm", "action": {"type": "uri", "label": tr("🌐 ดูคอร์สทั้งหมดบนเว็บไซต์", "🌐 All courses on our website"), "uri": web + "/pages/programs.html#catalog"}})
    hint = (tr("⌨️ หรือพิมพ์สั้น ๆ ไทย/อังกฤษก็ได้ เช่น ", "⌨️ Or type a short word, e.g. ") + " · ".join(it["keyword"] + (f" / {ALIASES[fold(it['keyword'])][0]}" if fold(it["keyword"]) in ALIASES and notify.cur_lang() != "en" else "") for it in sets[:3]))
    bub = {"type": "bubble", "size": "giga",
           "header": {"type": "box", "layout": "vertical", "paddingAll": "18px", "spacing": "xs",
                      "background": {"type": "linearGradient", "angle": "135deg", "startColor": "#1C3FAE", "endColor": "#DB2777"},
                      "contents": [T("DeepDistrict", size="xs", weight="bold", color="#FFFFFFCC"), T(title, size="xl", weight="bold", color="#FFFFFF"),
                                   T(sub, size="xs", color="#FFFFFFDD")]},
           "body": {"type": "box", "layout": "vertical", "spacing": "sm", "paddingAll": "12px", "contents": top + rows + [T(hint, size="xxs", color="#64748B", margin="md")]},
           "footer": {"type": "box", "layout": "vertical", "spacing": "xs", "paddingAll": "10px", "contents": fbox}}
    msg = {"type": "flex", "altText": (title + ": " + " · ".join(nm(it) for it in sets))[:390], "contents": bub}
    q = quick(lib, site, cfg["form"]["on"])
    if q:
        msg["quickReply"] = {"items": q}
    return msg


# the step-by-step guide: one question (the learner's level), then only the sets that fit
GUIDE_TEXT = "ช่วยเลือกคอร์ส"
GUIDE_WORDS = (GUIDE_TEXT, "ช่วยเลือก", "เลือกให้หน่อย", "แนะนำหน่อย", "ไม่แน่ใจ", "เรียนอะไรดี", "guide", "suggest")
STAGES = [   # (button, its text, colour, the sets that fit, in order)
    ("🧒", "ประถม ป.4–ป.6", "ระดับ ป.4–ป.6", "#0891B2", ["m1", "math", "eng", "ai"]),
    ("📗", "ม.ต้น ม.1–ม.3", "ระดับ ม.1–ม.3", "#059669", ["junior", "m4", "coach", "ai", "eng", "math"]),
    ("📘", "ม.ปลาย ม.4–ม.6", "ระดับ ม.4–ม.6", "#1C3FAE", ["coach", "senior", "tcas", "test", "research", "ai"]),
    ("🎓", "เตรียมเข้ามหาวิทยาลัย / เรียนต่อต่างประเทศ", "ระดับ มหาวิทยาลัย", "#7C3AED", ["coach", "test", "tcas", "research", "eng"]),
]
STAGES_EN = [("Primary (Grades 4–6)", "level primary"), ("Lower secondary (M.1–M.3)", "level lower secondary"),
             ("Upper secondary (M.4–M.6)", "level upper secondary"), ("University entry / study abroad", "level university")]


def guide_card(con, site, lib=None):
    """"Not sure?": one big question with four big buttons."""
    lib = lib or load(con)
    T = lambda t, **k: {"type": "text", "text": str(t), "wrap": True, **k}
    btns = [{"type": "box", "layout": "horizontal", "spacing": "md", "cornerRadius": "14px", "paddingAll": "14px", "backgroundColor": col + "1A",
             "borderWidth": "1px", "borderColor": col + "55", "action": {"type": "message", "label": notify._lab(tr(name, STAGES_EN[i][0])), "text": tr(text, STAGES_EN[i][1])},
             "contents": [T(e, size="xl", flex=0, gravity="center"), T(tr(name, STAGES_EN[i][0]), size="md", weight="bold", color=col, gravity="center"), T("›", size="xl", color=col, flex=0, gravity="center")]}
            for i, (e, name, text, col, _) in enumerate(STAGES)]
    bub = {"type": "bubble", "size": "mega",
           "header": {"type": "box", "layout": "vertical", "paddingAll": "18px", "spacing": "xs",
                      "background": {"type": "linearGradient", "angle": "135deg", "startColor": "#F59E0B", "endColor": "#DB2777"},
                      "contents": [T(tr("🧭 ช่วยเลือกคอร์ส", "🧭 Help me choose"), size="xs", weight="bold", color="#FFFFFFDD"),
                                   T(tr("ผู้เรียนอยู่ระดับไหนคะ?", "What level is the learner?"), size="xl", weight="bold", color="#FFFFFF"),
                                   T(tr("แตะ 1 ข้อ แล้วเราจะแสดงเฉพาะคอร์สที่เหมาะ", "Tap one — we'll show only the courses that fit"), size="xs", color="#FFFFFFDD")]},
           "body": {"type": "box", "layout": "vertical", "spacing": "sm", "paddingAll": "12px", "contents": btns},
           "footer": {"type": "box", "layout": "vertical", "paddingAll": "8px", "contents": [
               {"type": "box", "layout": "horizontal", "spacing": "sm", "contents": [
                   {"type": "button", "style": "secondary", "height": "sm", "action": {"type": "message", "label": tr("📚 ดูทุกหมวดเอง", "📚 All categories"), "text": notify.wd(PICK_TEXT)}},
                   {"type": "button", "style": "secondary", "height": "sm", "action": {"type": "message", "label": tr("💬 คุยกับเจ้าหน้าที่", "💬 Talk to staff"), "text": notify.wd("ติดต่อเจ้าหน้าที่")}}]}]}}
    msg = {"type": "flex", "altText": tr("🧭 ผู้เรียนอยู่ระดับไหนคะ? ป.4–ป.6 / ม.1–ม.3 / ม.4–ม.6 / มหาวิทยาลัย", "🧭 What level is the learner? Primary / lower secondary / upper secondary / university"), "contents": bub}
    q = quick(lib, site, linekit.config(con)["form"]["on"])
    if q:
        msg["quickReply"] = {"items": q}
    return msg


def stage_card(con, site, lib, k):
    e, name, _, _, only = STAGES[k]
    return picker(con, site, lib, only=only, title=tr(f"{e} เหมาะกับ {name}", f"{e} For {STAGES_EN[k][0]}"), sub=tr("เลือกได้เลย · แตะเพื่อดูคอร์ส", "Tap a category to see its courses")) or picker(con, site, lib)

def reply(con, text, site, uid=""):
    """The answer when a customer types an item's word, or "เมนู" (the list). None otherwise."""
    lib = load(con)
    if not lib["items"]:
        return None
    words = {x["keyword"]: x for x in lib["items"] if x.get("keyword")}
    for x in list(words.values()):
        for al in ALIASES.get(fold(x["keyword"]), ()):
            words.setdefault(al, x)
    pick = "PICK"
    for k in PICK_WORDS + (PICK_ALSO if len(pick_sets(lib)) >= 2 else ()):
        words.setdefault(k, pick)                          # a set that already uses "คอร์ส" keeps it
    if len(pick_sets(lib)) >= 3:
        for k in GUIDE_WORDS:
            words.setdefault(k, "GUIDE")
        for i, st in enumerate(STAGES):
            words.setdefault(st[2], ("STAGE", i))
            words.setdefault(STAGES_EN[i][1], ("STAGE", i))
    hit = resolve(text, words)
    if hit == pick:
        return picker(con, site, lib)
    if hit == "GUIDE":
        return guide_card(con, site, lib)
    if isinstance(hit, tuple):
        return stage_card(con, site, lib, hit[1])
    it = hit if isinstance(hit, dict) else None
    q = quick(lib, site, linekit.config(con)["form"]["on"])
    if it and it["kind"] == "cards" and it["data"].get("cards"):
        cfg = linekit.config(con)
        msg = linekit.carousel(site, it["data"]["cards"], cfg["form"]["on"], look=it["data"]["look"])
        if q:
            msg["quickReply"] = {"items": q}
        return msg
    if it and it["kind"] == "menu":
        msg = imagemap(site, it)
        if msg:
            return [msg, {"type": "text", "text": tr("แตะที่รูปเมนูด้านบนได้เลยค่ะ 👆", "Tap the menu picture above 👆"), **({"quickReply": {"items": q}} if q else {})}]
    return None


def has_picker(con):
    return len(pick_sets(load(con))) >= 2


def list_quick(con, site):
    """Buttons for "เมนู": every saved item that has a word (empty when there is none)."""
    lib = load(con)
    return quick(lib, site, linekit.config(con)["form"]["on"]) if any(x.get("keyword") for x in lib["items"]) else []
