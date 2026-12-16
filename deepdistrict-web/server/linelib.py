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
IM_W, IM_H = 1040, 701                                     # 2500 x 1686 scaled to LINE's imagemap width


def _now():
    return int(time.time())


def load(con):
    lib = linekit._kv(con, "lineLib", None) or {}
    items = [x for x in lib.get("items") or [] if isinstance(x, dict) and x.get("id") and x.get("kind") in KINDS]
    return {"items": items, "main": lib.get("main") or ""}


def _store(con, lib):
    linekit._set_kv(con, "lineLib", {"items": lib["items"][:MAX_ITEMS], "main": lib.get("main") or ""})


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
        if word in RESERVED or word in LIST_WORDS or re.fullmatch(r"\d{6}", word):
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
        data = {"cards": cards, "intro": str(data.get("intro") or "").strip()[:300],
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
    lib = load(con)
    if not find(lib, iid):
        return False
    lib["items"] = [x for x in lib["items"] if x["id"] != iid]
    if lib.get("main") == iid:
        lib["main"] = ""
    _store(con, lib)
    for p in ("", "-1040", "-t"):
        try:
            os.remove(_img_path(iid, p))
        except OSError:
            pass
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
    for it in lib["items"]:
        if it.get("keyword") and len(items) < 12:
            e = "📲" if it["kind"] == "menu" else "🃏"
            items.append({"type": "action", "action": {"type": "message", "label": notify._lab(e + " " + it["name"]), "text": it["keyword"]}})
    if form_on and linekit._https(site) and len(items) < 13:
        items.append({"type": "action", "action": {"type": "message", "label": "📝 สมัครเรียน", "text": "สมัครเรียน"}})
    return items


def reply(con, text, site, uid=""):
    """The answer when a customer types an item's word, or "เมนู" (the list). None otherwise."""
    lib = load(con)
    if not lib["items"]:
        return None
    w = norm_word(text)
    it = next((x for x in lib["items"] if x.get("keyword") and norm_word(x["keyword"]) == w), None)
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
            return [msg, {"type": "text", "text": "แตะที่รูปเมนูด้านบนได้เลยค่ะ 👆 Tap the menu above.", **({"quickReply": {"items": q}} if q else {})}]
    return None


def list_quick(con, site):
    """Buttons for "เมนู": every saved item that has a word (empty when there is none)."""
    lib = load(con)
    return quick(lib, site, linekit.config(con)["form"]["on"]) if any(x.get("keyword") for x in lib["items"]) else []
