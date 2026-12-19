"""r77.024: "แนะนำ" in the LINE chat — learning paths, which tests there are, and the recommended articles.

A customer taps 🧭 แนะนำ (a chat-menu button, a quick reply or a menu tile) and gets a card with:
  - learning paths: ม.ต้น · ม.ปลาย · สายหมอ · สายวิศวะ — each opens its own card: the plan year by year, the tests,
    our courses and the articles that fit;
  - มีสอบอะไรบ้าง — the tests by group (M.1 / M.4 entrance, TCAS, medicine, CU-AAT, SAT, IELTS), each with its own card;
  - บทความแนะนำ — the blog posts staff keep (keep = never removed automatically), grouped; a group opens the articles.
  - r77.025 แนะนำโรงเรียน — six popular schools (Suankularb, Triam Udom, Satit Pathumwan, Satit Prasarnmit, MWIT, KVIS):
    one swipe card each — overview · study programmes · the entrance test · applicants and seats · how to prepare;
    the full guide is a kept article on the website (data in school_guides.py).
Reads published blog posts only; no record is read or changed. Everything a customer taps is a word in the chat,
so the same words typed by hand work too (Thai or English).
"""
import json
import re

import linekit
import notify
import school_guides
from blog import REPLACED

tr, wd = notify.tr, notify.wd

HUB_TH, HUB_EN = "แนะนำ", "paths"
HUB_WORDS = ("แนะนำ", "🧭 แนะนำ", "เส้นทางการเรียน", "แนะนำเส้นทาง", "learning path", "learning paths", "paths", "🧭 paths")

# ------------------------------------------------------------------ the four learning paths
# id: (emoji, colour, Thai name, English name, Thai word, English word, years [(th, en)], tests, courses, article tags)
PATHS = {
    "lower": ("📗", "#059669", "ม.ต้น · ม.1–ม.3", "Lower secondary · M.1–M.3", "แนะนำ ม.ต้น", "path lower", [
        ("ม.1 ปูพื้นคณิต วิทย์ อังกฤษให้แน่น เรียนให้เข้าใจ ไม่ใช่จำ", "M.1: solid maths, science and English — understand, don't memorise"),
        ("ม.2 ต่อยอดโจทย์ยากขึ้น ลองโครงงาน STEM หรือค่ายโอลิมปิก (สอวน.)", "M.2: harder problems; try a STEM project or an olympiad camp (POSN)"),
        ("ม.3 เตรียมสอบเข้า ม.4 ห้องเรียนพิเศษ เตรียมอุดม สวนกุหลาบ", "M.3: get ready for M.4 entrance — special programmes, Triam Udom, Suankularb")],
        [("สอบเข้า ม.4", "M.4 entrance"), ("สอวน.", "POSN olympiad"), "TOEFL Junior"],
        ["MTH130", "SCI130", "ENG130", "MTH145", "SKT140", "STM120"],
        ("M.4 entrance", "Triam Udom", "M.1–M.3", "Suankularb", "POSN")),
    "upper": ("📘", "#1C3FAE", "ม.ปลาย · ม.4–ม.6", "Upper secondary · M.4–M.6", "แนะนำ ม.ปลาย", "path upper", [
        ("ม.4 เลือกสายที่ใช่ เก็บเกรดให้ดี วางแผนว่าจะยื่นรอบไหน", "M.4: choose a direction, keep grades up, plan which TCAS round"),
        ("ม.5 ทำพอร์ต โครงงาน ฝึกข้อสอบ TGAT/TPAT หรือ SAT/IELTS", "M.5: portfolio and projects; practise TGAT/TPAT or SAT/IELTS"),
        ("ม.6 ยื่นรอบ Portfolio → สอบ TGAT/TPAT → A-Level → ยื่นรอบ 3", "M.6: Portfolio round → TGAT/TPAT → A-Level → Round 3")],
        ["TGAT", "TPAT", "A-Level", "SAT", "IELTS", "CU-AAT"],
        ["MTH230", "PHY230", "ENG230", "TGT220", "ALV240", "MEN200"],
        ("Business", "Law", "Architecture", "International school", "Research", "TCAS70", "A-Level")),
    "med": ("🩺", "#0F766E", "สายหมอ · แพทย์ ทันตะ เภสัช", "Medicine · health", "แนะนำ สายหมอ", "path medicine", [
        ("ม.4 ชีวะ เคมี ฟิสิกส์ คณิตให้แน่น เริ่มอ่านอังกฤษวิชาการ", "M.4: strong biology, chemistry, physics and maths; start academic English"),
        ("ม.5 ฝึก TPAT1 และ A-Level 7 วิชา เก็บกิจกรรมจิตอาสา ค่ายแพทย์", "M.5: practise TPAT1 and the 7 A-Level subjects; volunteering, medical camps"),
        ("ม.6 รอบ Portfolio (TBAT · CU-AAT · UCAT) หรือรอบ กสพท. (TPAT1 + A-Level) แล้วสัมภาษณ์ MMI", "M.6: Portfolio (TBAT · CU-AAT · UCAT) or the COTMES round (TPAT1 + A-Level), then MMI interviews")],
        [("TPAT1 (กสพท.)", "TPAT1 (COTMES)"), "A-Level ×7", "TBAT", "UCAT", "MMI"],
        ["TPT310", "ALV240", "BIO230", "CHM230", "TBT300", "MMI310", "UCT300", "MEN210"],
        ("Medicine", "Dentistry", "Pharmacy", "Nursing", "TPAT1", "กสพท", "MMI")),
    "eng": ("⚙️", "#EA580C", "สายวิศวะ · วิศวะ คอม AI", "Engineering · computing & AI", "แนะนำ สายวิศวะ", "path engineering", [
        ("ม.4 คณิต ฟิสิกส์ให้แน่น ลองเขียนโค้ดหรือหุ่นยนต์", "M.4: strong maths and physics; try coding or robotics"),
        ("ม.5 ฝึก TPAT3 และ A-Level คณิต 1 ฟิสิกส์ เคมี ทำโครงงานจริง", "M.5: practise TPAT3 and A-Level Maths 1, Physics, Chemistry; build a real project"),
        ("ม.6 นานาชาติ: SAT · CU-AAT · CU-ATS หรือภาคไทย: TGAT · TPAT3 · A-Level", "M.6: international (SAT · CU-AAT · CU-ATS) or Thai track (TGAT · TPAT3 · A-Level)")],
        ["TGAT", "TPAT3", "A-Level", "CU-AAT", "CU-ATS", "SAT"],
        ["TGT220", "MTH230", "PHY230", "ATS300", "AAT210", "SAT210", "MEN220"],
        ("Engineering", "Computer engineering", "Computer science", "Robotics", "AI", "TPAT3")),
}

# ------------------------------------------------------------------ which tests there are
# id: (emoji, Thai name, English name, Thai line, English line, courses, free test, article tags)
EXAMS = [
    ("m1", "🎒", "สอบเข้า ม.1", "M.1 entrance", "ห้องเรียนพิเศษ EP · Gifted · สวนกุหลาบ · สาธิต — คณิต วิทย์ อังกฤษ",
     "Special programmes (EP, gifted), Suankularb, Satit — maths, science, English", ["SKB110", "MTH115", "ENG140", "SKM110"], "sk1", ("M.1", "Suankularb")),
    ("m4", "🏫", "สอบเข้า ม.4", "M.4 entrance", "เตรียมอุดม · สวนกุหลาบ · ห้องวิทย์-คณิต — คณิต วิทย์ อังกฤษ",
     "Triam Udom, Suankularb, science-maths programmes — maths, science, English", ["SKT140", "MTH145", "SKM140"], "tu4", ("M.4 entrance", "Triam Udom")),
    ("tcas", "🎯", "TGAT · TPAT · A-Level", "TGAT · TPAT · A-Level", "สอบเข้ามหาวิทยาลัยไทย (TCAS): ความถนัดทั่วไป ความถนัดเฉพาะสาย และวิชาเนื้อหา",
     "Thai university admission (TCAS): general aptitude, field aptitude and subject tests", ["TGT220", "ALV240", "ENG230"], "alevel", ("TCAS70", "TCAS", "A-Level", "Portfolio")),
    ("med", "🩺", "TPAT1 · TBAT · UCAT", "TPAT1 · TBAT · UCAT", "สายแพทย์: ความถนัดแพทย์ กสพท. ข้อสอบวิทย์ภาษาอังกฤษ และ UCAT + สัมภาษณ์ MMI",
     "Medicine: COTMES aptitude (TPAT1), science in English and UCAT, plus MMI interviews", ["TPT310", "TBT300", "UCT300", "MMI310"], "", ("Medicine", "TPAT1", "TBAT", "UCAT", "MMI")),
    ("cu", "🏛️", "CU-AAT · CU-ATS", "CU-AAT · CU-ATS", "ข้อสอบของจุฬาฯ สำหรับหลักสูตรนานาชาติ วิศวะ วิทย์ และแพทย์บางโครงการ",
     "Chula's tests for international programmes, engineering, science and some medicine routes", ["AAT210", "AAT220", "ATS300"], "", ("CU-AAT", "CU-ATS")),
    ("sat", "✍️", "SAT", "SAT", "Digital SAT: Reading & Writing และ Math คะแนนเต็ม 1600 ใช้ยื่นนานาชาติในไทยและต่างประเทศ",
     "Digital SAT: Reading & Writing and Math, out of 1600 — for international programmes and abroad", ["SAT210", "SAT220"], "sat", ("SAT",)),
    ("ielts", "🌏", "IELTS · TOEFL", "IELTS · TOEFL", "วัดภาษาอังกฤษ 4 ทักษะ ใช้ยื่นหลักสูตรนานาชาติและเรียนต่อต่างประเทศ",
     "English in four skills — for international programmes and study abroad", ["IEL200", "TOF200"], "ielts", ("IELTS", "TOEFL")),
]

# ------------------------------------------------------------------ recommended articles: groups of the kept posts
# (id, emoji, colour, Thai, English, tags) — a post goes to the first group whose tags it has
GROUPS = [
    ("schools", "🏫", "#BE185D", "แนะนำโรงเรียน", "School guides", ("School guide",)),     # r77.025
    ("med", "🩺", "#0F766E", "แพทย์และสายสุขภาพ", "Medicine & health", ("Medicine", "Dentistry", "Pharmacy", "Nursing", "กสพท")),
    ("eng", "⚙️", "#EA580C", "วิศวะ คอมพิวเตอร์ และ AI", "Engineering, computing & AI", ("Engineering", "Computer engineering", "Computer science", "Robotics")),
    ("fac", "🏛️", "#7C3AED", "คณะอื่น ๆ: บริหาร นิติ สถาปัตย์", "Other faculties: business, law, architecture", ("Business", "Law", "Architecture")),
    ("school", "🏫", "#059669", "สอบเข้า ม.4 และโรงเรียนนานาชาติ", "M.4 entrance & international schools", ("Triam Udom", "M.4 entrance", "International school", "M.1")),
    ("research", "🔬", "#0891B2", "งานวิจัยและการตีพิมพ์", "Research & publication", ("Research", "Publication")),
    ("tips", "📝", "#1C3FAE", "เทคนิคทำข้อสอบ", "Test techniques", ("Test techniques", "CU-AAT", "CU-ATS", "SAT", "IELTS")),
]
OTHER = ("other", "📖", "#475569", "บทความอื่น ๆ", "More articles", ())

# short course names for the cards (the full details are on the website)
COURSES = {
    "MTH130": ("คณิตเข้มข้น ม.1–ม.3", "Intensive maths M.1–M.3"), "SCI130": ("วิทยาศาสตร์ ม.1–ม.3", "Science M.1–M.3"),
    "ENG130": ("อังกฤษพื้นฐาน ม.1–ม.3", "English M.1–M.3"), "MTH145": ("ติวคณิตสอบเข้า ม.4", "Maths for M.4 entrance"),
    "SKT140": ("อังกฤษสอบเข้า ม.4", "English for M.4 entrance"), "STM120": ("STEM & AI Explorer", "STEM & AI Explorer"),
    "MTH230": ("คณิตเข้มข้น ม.4–ม.6", "Intensive maths M.4–M.6"), "PHY230": ("ฟิสิกส์เข้มข้น ม.4–ม.6", "Intensive physics M.4–M.6"),
    "ENG230": ("อังกฤษวิชาการ ม.4–ม.6", "Academic English M.4–M.6"), "TGT220": ("TGAT และ TPAT3", "TGAT & TPAT3"),
    "ALV240": ("A-Level เข้มข้น", "Intensive A-Level"), "MEN200": ("Coaching เข้ามหาวิทยาลัย", "University coaching"),
    "TPT310": ("เส้นทางแพทย์: TPAT1", "Medicine: TPAT1"), "BIO230": ("ชีววิทยาเข้มข้น", "Intensive biology"),
    "CHM230": ("เคมีเข้มข้น", "Intensive chemistry"), "TBT300": ("TBAT วิทย์ภาษาอังกฤษ", "TBAT science in English"),
    "MMI310": ("MMI เข้มข้น", "Intensive MMI"), "UCT300": ("UCAT", "UCAT"), "MEN210": ("Mentoring สายแพทย์", "Medicine mentoring"),
    "ATS300": ("CU-ATS ฟิสิกส์ เคมี", "CU-ATS physics & chemistry"), "AAT210": ("CU-AAT Math", "CU-AAT Math"),
    "AAT220": ("CU-AAT Verbal", "CU-AAT Verbal"), "SAT210": ("Digital SAT Math", "Digital SAT Math"),
    "SAT220": ("Digital SAT Reading & Writing", "Digital SAT Reading & Writing"), "MEN220": ("Mentoring สายวิศวะ", "Engineering mentoring"),
    "SKB110": ("BOOTCAMP สอบเข้า ม.1", "M.1 entrance bootcamp"), "MTH115": ("ติวคณิตสอบเข้า ม.1", "Maths for M.1 entrance"),
    "ENG140": ("ติวอังกฤษสอบเข้า ม.1", "English for M.1 entrance"), "SKM110": ("คณิต-วิทย์ สอบเข้า ม.1", "Maths & science for M.1 entrance"),
    "SKM140": ("คณิต-วิทย์ สอบเข้า ม.4", "Maths & science for M.4 entrance"), "IEL200": ("IELTS Academic", "IELTS Academic"),
    "TOF200": ("ติว TOEFL iBT", "TOEFL iBT"),
}


def T(t, **k):
    return {"type": "text", "text": str(t), "wrap": True, **k}


def _msg(label, text):
    return {"type": "message", "label": notify._lab(label), "text": text}


def _w(th, en):
    """The word a button sends, in the language of this reply."""
    return tr(th, en)


def _web(site):
    return linekit._https(site)


# ------------------------------------------------------------------ articles
def _posts(con, limit=60):
    """Published posts, the kept ones first (newest first within each)."""
    out = []
    try:
        rows = con.execute("SELECT slug, data FROM blog_posts WHERE status='published' ORDER BY published_at DESC LIMIT 400").fetchall()
    except Exception:            # no blog table yet
        return out
    for r in rows:
        try:
            p = json.loads(r["data"])
        except (ValueError, TypeError):
            continue
        p["slug"] = r["slug"]
        if p["slug"] in REPLACED:            # r77.026: an old version of a corrected article
            continue
        out.append(p)
    out.sort(key=lambda p: 0 if p.get("keep") else 1)
    return out[:limit]


def _tags(p):
    return {str(t).strip().lower() for t in (p.get("tags") or [])}


def _has(p, tags):
    want = {t.lower() for t in tags}
    return bool(_tags(p) & want)


def _en(x):
    """English replies carry no Thai words: the consortium of Thai medical schools is COTMES."""
    return re.sub(r"\s*กสพท\.?", " COTMES", x).replace("  ", " ") if notify.cur_lang() == "en" else x


def _title(p):
    t = p.get("title") or {}
    return _en((tr(t.get("th") or t.get("en") or "", t.get("en") or t.get("th") or "") if isinstance(t, dict) else str(t)).strip())


def _summary(p):
    s = p.get("summary") or {}
    return _en((tr(s.get("th") or s.get("en") or "", s.get("en") or s.get("th") or "") if isinstance(s, dict) else str(s)).strip())


def _colour(p, default):
    c = p.get("cover")
    if isinstance(c, list) and c and isinstance(c[0], str) and re.fullmatch(r"#[0-9A-Fa-f]{6}", c[0]):
        return c[0]
    return default


def kept_groups(con):
    """[(group, [posts])] of the kept posts, only groups that have posts."""
    kept = [p for p in _posts(con) if p.get("keep")]
    buckets = {g[0]: [] for g in GROUPS + [OTHER]}
    for p in kept:
        g = next((g for g in GROUPS if _has(p, g[5])), OTHER)
        buckets[g[0]].append(p)
    return [(g, buckets[g[0]]) for g in GROUPS + [OTHER] if buckets[g[0]]]


def _related(con, tags, n=3):
    """Up to n published posts with any of these tags, kept posts first."""
    return [p for p in _posts(con) if _has(p, tags)][:n]


def article_bubble(site, p, colour="#1C3FAE"):
    web = _web(site)
    col = _colour(p, colour)
    bub = {"type": "bubble", "size": "kilo",
           "header": {"type": "box", "layout": "vertical", "paddingAll": "14px", "spacing": "xs",
                      "background": {"type": "linearGradient", "angle": "135deg", "startColor": col, "endColor": "#0F172A"},
                      "contents": [T(tr("📖 บทความแนะนำ", "📖 Recommended article"), size="xxs", color="#FFFFFFCC", weight="bold"),
                                   T(_title(p) or "DeepDistrict", size="md", weight="bold", color="#FFFFFF", maxLines=4)]},
           "body": {"type": "box", "layout": "vertical", "paddingAll": "14px",
                    "contents": [T(_summary(p) or " ", size="sm", color="#334155", maxLines=6)]}}
    if web:
        bub["footer"] = {"type": "box", "layout": "vertical", "paddingAll": "10px", "contents": [
            {"type": "button", "style": "primary", "color": col, "height": "sm",
             "action": {"type": "uri", "label": notify._lab(tr("อ่านบทความ", "Read the article")), "uri": web + "/pages/blog.html?p=" + p["slug"]}}]}
    return bub


# ------------------------------------------------------------------ cards
def _quick(con, site):
    q = [{"type": "action", "action": _msg(tr("🧭 แนะนำ", "🧭 Guide"), _w(HUB_TH, HUB_EN))}]
    for pid in ("lower", "upper", "med", "eng"):
        e, _, th, en, wth, wen = PATHS[pid][:6]
        q.append({"type": "action", "action": _msg(e + " " + tr(th.split(" · ")[0], en.split(" · ")[0]), _w(wth, wen))})
    q.append({"type": "action", "action": _msg(tr("📝 มีสอบอะไรบ้าง", "📝 Which tests"), _w("แนะนำ สอบ", "path tests"))})
    q.append({"type": "action", "action": _msg(tr("🏫 แนะนำโรงเรียน", "🏫 Schools"), _w(SCHOOLS_TH, SCHOOLS_EN))})
    if kept_groups(con):
        q.append({"type": "action", "action": _msg(tr("📖 บทความแนะนำ", "📖 Articles"), _w("แนะนำ บทความ", "path articles"))})
    q.append({"type": "action", "action": _msg(tr("💬 คุยกับเจ้าหน้าที่", "💬 Talk to staff"), wd("ติดต่อเจ้าหน้าที่"))})
    q.append(notify.lang_button())
    return q


def _done(con, site, msg, alt):
    m = msg if msg.get("type") == "flex" and "altText" in msg else {"type": "flex", "altText": alt[:390], "contents": msg}
    m["quickReply"] = {"items": _quick(con, site)}
    return m


def hub(con, site):
    """🧭 แนะนำ: paths (4 tiles), which tests, recommended articles."""
    def tile(pid):
        e, col, th, en, wth, wen = PATHS[pid][:6]
        name, _, sub = tr(th, en).partition(" · ")
        return {"type": "box", "layout": "vertical", "flex": 1, "cornerRadius": "14px", "paddingAll": "12px", "spacing": "xs",
                "background": {"type": "linearGradient", "angle": "135deg", "startColor": col, "endColor": linekit_dark(col)},
                "action": _msg(name, _w(wth, wen)),
                "contents": [T(e, size="xl"), T(name, size="md", weight="bold", color="#FFFFFF"), T((sub or tr("ดูแผน", "See the plan")) + " ›", size="xxs", color="#FFFFFFDD", maxLines=2)]}

    def row(icon, title, sub, text, bg, fg):
        return {"type": "box", "layout": "horizontal", "spacing": "md", "cornerRadius": "14px", "paddingAll": "12px", "backgroundColor": bg,
                "action": _msg(title, text),
                "contents": [T(icon, size="xl", flex=0, gravity="center"),
                             {"type": "box", "layout": "vertical", "contents": [T(title, size="md", weight="bold", color=fg), T(sub, size="xxs", color="#475569")]},
                             T("›", size="xl", color=fg, flex=0, gravity="center")]}
    groups = kept_groups(con)
    n_art = sum(len(x[1]) for x in groups)
    body = [T(tr("🧭 เส้นทางการเรียน", "🧭 Learning paths"), size="xs", weight="bold", color="#64748B"),
            {"type": "box", "layout": "horizontal", "spacing": "sm", "contents": [tile("lower"), tile("upper")]},
            {"type": "box", "layout": "horizontal", "spacing": "sm", "contents": [tile("med"), tile("eng")]},
            {"type": "separator", "margin": "md"},
            row("📝", tr("มีสอบอะไรบ้าง", "Which tests are there"), tr("สอบเข้า ม.1 ม.4 · TCAS · แพทย์ · SAT · IELTS", "M.1/M.4 entrance · TCAS · medicine · SAT · IELTS"),
                _w("แนะนำ สอบ", "path tests"), "#FEF3C7", "#92400E"),
            row("🏫", tr("แนะนำโรงเรียน", "School guides"), tr("สวนกุหลาบ · เตรียมอุดม · สาธิต · MWIT · KVIS", "Suankularb · Triam Udom · Satit · MWIT · KVIS"),
                _w(SCHOOLS_TH, SCHOOLS_EN), "#FCE7F3", "#9D174D")]
    if n_art:
        body.append(row("📖", tr("บทความแนะนำ", "Recommended articles"), tr(f"{n_art} บทความ แบ่งเป็น {len(groups)} หมวด", f"{n_art} articles in {len(groups)} groups"),
                        _w("แนะนำ บทความ", "path articles"), "#E0E7FF", "#1E3A8A"))
    bub = {"type": "bubble", "size": "mega",
           "header": {"type": "box", "layout": "vertical", "paddingAll": "18px", "spacing": "xs",
                      "background": {"type": "linearGradient", "angle": "135deg", "startColor": "#1C3FAE", "endColor": "#0F766E"},
                      "contents": [T("DeepDistrict", size="xs", weight="bold", color="#FFFFFFCC"),
                                   T(tr("แนะนำเส้นทางการเรียน", "Learning paths & tests"), size="xl", weight="bold", color="#FFFFFF"),
                                   T(tr("เลือกเรื่องที่อยากรู้ แตะได้เลยค่ะ", "Pick what you'd like to know — just tap"), size="xs", color="#FFFFFFDD")]},
           "body": {"type": "box", "layout": "vertical", "spacing": "sm", "paddingAll": "12px", "contents": body},
           "footer": {"type": "box", "layout": "horizontal", "spacing": "sm", "paddingAll": "10px", "contents": [
               {"type": "button", "style": "secondary", "height": "sm", "action": _msg(tr("💬 ปรึกษาเจ้าหน้าที่", "💬 Talk to staff"), wd("ติดต่อเจ้าหน้าที่"))}]}}
    return _done(con, site, bub, tr("🧭 แนะนำ: ม.ต้น · ม.ปลาย · สายหมอ · สายวิศวะ · มีสอบอะไรบ้าง · แนะนำโรงเรียน · บทความแนะนำ",
                                    "🧭 Guide: lower secondary · upper secondary · medicine · engineering · tests · schools · articles"))


def linekit_dark(h, f=.6):
    h = h.lstrip("#")
    return "#" + "".join(f"{int(int(h[i:i + 2], 16) * f):02X}" for i in (0, 2, 4))


def _course_rows(site, codes, colour):
    web, rows = _web(site), []
    for c in codes[:6]:
        th, en = COURSES.get(c, (c, c))
        act = ({"type": "uri", "label": notify._lab(tr(th, en)), "uri": web + "/pages/programs.html#course-" + c} if web
               else _msg(tr(th, en), tr("สนใจคอร์ส ", "interested in ") + c))
        rows.append({"type": "box", "layout": "horizontal", "spacing": "sm", "paddingTop": "4px", "paddingBottom": "4px", "action": act, "contents": [
            T("•", size="sm", color=colour, flex=0), T(tr(th, en), size="sm", color="#0F172A", flex=1), T(c, size="xxs", color="#94A3B8", flex=0, gravity="center")]})
    return rows


def _chips(words, colour):
    boxes = [{"type": "box", "layout": "vertical", "flex": 0, "cornerRadius": "999px", "paddingStart": "8px", "paddingEnd": "8px", "paddingTop": "3px", "paddingBottom": "3px",
              "backgroundColor": colour + "1A", "contents": [T(tr(*w) if isinstance(w, tuple) else w, size="xxs", color=colour, weight="bold", wrap=False)]} for w in words]
    return [{"type": "box", "layout": "horizontal", "spacing": "xs", "contents": boxes[i:i + 3]} for i in range(0, len(boxes), 3)]


def path_card(con, site, pid):
    e, col, th, en, _, _, years, tests, courses, tags = PATHS[pid]
    steps = []
    for i, (yth, yen) in enumerate(years):
        steps.append({"type": "box", "layout": "horizontal", "spacing": "md", "contents": [
            {"type": "box", "layout": "vertical", "flex": 0, "width": "26px", "height": "26px", "cornerRadius": "999px", "backgroundColor": col, "justifyContent": "center",
             "contents": [T(str(i + 1), size="xs", color="#FFFFFF", weight="bold", align="center")]},
            T(tr(yth, yen), size="sm", color="#1E293B", flex=1)]})
    body = ([T(tr("แผนทีละปี", "Year by year"), size="xs", weight="bold", color="#64748B")] + steps +
            [{"type": "separator", "margin": "md"}, T(tr("สอบที่เกี่ยวข้อง", "Tests"), size="xs", weight="bold", color="#64748B", margin="md")] + _chips(tests, col) +
            [{"type": "separator", "margin": "md"}, T(tr("คอร์สที่เหมาะ · แตะดูรายละเอียด", "Courses that fit · tap for details"), size="xs", weight="bold", color="#64748B", margin="md")] +
            _course_rows(site, courses, col))
    foot = []
    if pid == "upper":            # upper secondary: jump to the two popular directions
        foot.append({"type": "box", "layout": "horizontal", "spacing": "sm", "contents": [
            {"type": "button", "style": "secondary", "height": "sm", "action": _msg(tr("🩺 สายหมอ", "🩺 Medicine"), _w(PATHS["med"][4], PATHS["med"][5]))},
            {"type": "button", "style": "secondary", "height": "sm", "action": _msg(tr("⚙️ สายวิศวะ", "⚙️ Engineering"), _w(PATHS["eng"][4], PATHS["eng"][5]))}]})
    foot.append({"type": "box", "layout": "horizontal", "spacing": "sm", "contents": [
        {"type": "button", "style": "primary", "color": col, "height": "sm", "action": _msg(tr("💬 ปรึกษาแผนนี้", "💬 Plan with us"), wd("ติดต่อเจ้าหน้าที่"))},
        {"type": "button", "style": "link", "height": "sm", "action": _msg(tr("🧭 เส้นทางอื่น", "🧭 Other paths"), _w(HUB_TH, HUB_EN))}]})
    main = {"type": "bubble", "size": "mega",
            "header": {"type": "box", "layout": "vertical", "paddingAll": "18px", "spacing": "xs",
                       "background": {"type": "linearGradient", "angle": "135deg", "startColor": col, "endColor": linekit_dark(col)},
                       "contents": [T(tr("🧭 เส้นทางการเรียน", "🧭 Learning path"), size="xs", weight="bold", color="#FFFFFFCC"),
                                    T(e + " " + tr(th, en), size="lg", weight="bold", color="#FFFFFF")]},
            "body": {"type": "box", "layout": "vertical", "spacing": "sm", "paddingAll": "14px", "contents": body},
            "footer": {"type": "box", "layout": "vertical", "spacing": "xs", "paddingAll": "10px", "contents": foot}}
    bubbles = [main] + [article_bubble(site, p, col) for p in _related(con, tags, 3)]
    alt = tr(f"🧭 เส้นทาง {th}: ", f"🧭 Path {en}: ") + " · ".join(tr(y[0], y[1]) for y in years)
    return _done(con, site, {"type": "flex", "altText": alt[:390], "contents": {"type": "carousel", "contents": bubbles} if len(bubbles) > 1 else main}, alt)


def exams_card(con, site):
    rows = []
    for x in EXAMS:
        eid, e, th, en, lth, len_ = x[:6]
        rows.append({"type": "box", "layout": "horizontal", "spacing": "md", "cornerRadius": "12px", "paddingAll": "10px", "backgroundColor": "#F1F5F9",
                     "action": _msg(tr(th, en), _w("แนะนำ สอบ " + eid, "path test " + eid)),
                     "contents": [T(e, size="lg", flex=0, gravity="center"),
                                  {"type": "box", "layout": "vertical", "contents": [T(tr(th, en), size="sm", weight="bold", color="#0F172A"), T(tr(lth, len_), size="xxs", color="#64748B", maxLines=2)]},
                                  T("›", size="lg", color="#94A3B8", flex=0, gravity="center")]})
    web = _web(site)
    foot = [{"type": "button", "style": "link", "height": "sm", "action": _msg(tr("🧭 กลับหน้าแนะนำ", "🧭 Back to the guide"), _w(HUB_TH, HUB_EN))}]
    if web:
        foot.insert(0, {"type": "button", "style": "primary", "color": "#B45309", "height": "sm",
                        "action": {"type": "uri", "label": notify._lab(tr("📝 ลองข้อสอบฟรี", "📝 Free practice tests")), "uri": web + "/pages/tests.html"}})
    bub = {"type": "bubble", "size": "mega",
           "header": {"type": "box", "layout": "vertical", "paddingAll": "18px", "spacing": "xs",
                      "background": {"type": "linearGradient", "angle": "135deg", "startColor": "#F59E0B", "endColor": "#B45309"},
                      "contents": [T(tr("📝 มีสอบอะไรบ้าง", "📝 Which tests are there"), size="xl", weight="bold", color="#FFFFFF"),
                                   T(tr("แตะสนามสอบเพื่อดูว่าสอบอะไร เหมาะกับใคร และคอร์สที่ช่วยได้", "Tap a test: what it is, who it's for and the courses that help"), size="xs", color="#FFFFFFDD")]},
           "body": {"type": "box", "layout": "vertical", "spacing": "sm", "paddingAll": "12px", "contents": rows},
           "footer": {"type": "box", "layout": "vertical", "spacing": "xs", "paddingAll": "10px", "contents": foot}}
    return _done(con, site, bub, tr("📝 มีสอบอะไรบ้าง: ", "📝 Tests: ") + " · ".join(tr(x[2], x[3]) for x in EXAMS))


def exam_card(con, site, eid):
    x = next((x for x in EXAMS if x[0] == eid), None)
    if not x:
        return exams_card(con, site)
    _, e, th, en, lth, len_, courses, test, tags = x
    col, web = "#B45309", _web(site)
    body = [T(tr(lth, len_), size="sm", color="#334155"), {"type": "separator", "margin": "md"},
            T(tr("คอร์สที่ช่วยได้ · แตะดูรายละเอียด", "Courses that help · tap for details"), size="xs", weight="bold", color="#64748B", margin="md")] + _course_rows(site, courses, col)
    foot = []
    if web and test:
        foot.append({"type": "button", "style": "primary", "color": col, "height": "sm",
                     "action": {"type": "uri", "label": notify._lab(tr("📝 ลองข้อสอบฟรี", "📝 Free practice test")), "uri": web + "/pages/tests.html?exam=" + test}})
    foot.append({"type": "box", "layout": "horizontal", "spacing": "sm", "contents": [
        {"type": "button", "style": "secondary", "height": "sm", "action": _msg(tr("💬 ปรึกษา", "💬 Ask us"), wd("ติดต่อเจ้าหน้าที่"))},
        {"type": "button", "style": "link", "height": "sm", "action": _msg(tr("📝 สนามอื่น", "📝 Other tests"), _w("แนะนำ สอบ", "path tests"))}]})
    main = {"type": "bubble", "size": "mega",
            "header": {"type": "box", "layout": "vertical", "paddingAll": "18px", "spacing": "xs",
                       "background": {"type": "linearGradient", "angle": "135deg", "startColor": "#F59E0B", "endColor": col},
                       "contents": [T(tr("📝 สนามสอบ", "📝 Test"), size="xs", weight="bold", color="#FFFFFFCC"), T(e + " " + tr(th, en), size="lg", weight="bold", color="#FFFFFF")]},
            "body": {"type": "box", "layout": "vertical", "spacing": "sm", "paddingAll": "14px", "contents": body},
            "footer": {"type": "box", "layout": "vertical", "spacing": "xs", "paddingAll": "10px", "contents": foot}}
    bubbles = [main] + [article_bubble(site, p, col) for p in _related(con, tags, 3)]
    alt = e + " " + tr(th, en) + ": " + tr(lth, len_)
    return _done(con, site, {"type": "flex", "altText": alt[:390], "contents": {"type": "carousel", "contents": bubbles} if len(bubbles) > 1 else main}, alt)


def articles_card(con, site):
    groups = kept_groups(con)
    if not groups:
        return None
    rows = [{"type": "box", "layout": "horizontal", "spacing": "md", "cornerRadius": "12px", "paddingAll": "10px", "backgroundColor": g[2] + "14",
             "action": _msg(tr(g[3], g[4]), _w("แนะนำ บทความ " + g[0], "path articles " + g[0])),
             "contents": [T(g[1], size="lg", flex=0, gravity="center"), T(tr(g[3], g[4]), size="sm", weight="bold", color=g[2], flex=1, gravity="center"),
                          T(str(len(ps)), size="xs", color="#64748B", flex=0, gravity="center"), T("›", size="lg", color=g[2], flex=0, gravity="center")]}
            for g, ps in groups]
    bub = {"type": "bubble", "size": "mega",
           "header": {"type": "box", "layout": "vertical", "paddingAll": "18px", "spacing": "xs",
                      "background": {"type": "linearGradient", "angle": "135deg", "startColor": "#4F46E5", "endColor": "#1E3A8A"},
                      "contents": [T(tr("📖 บทความแนะนำ", "📖 Recommended articles"), size="xl", weight="bold", color="#FFFFFF"),
                                   T(tr("คู่มือที่ทีมเราคัดไว้ แตะหมวดเพื่ออ่าน", "Guides our team picked — tap a group to read"), size="xs", color="#FFFFFFDD")]},
           "body": {"type": "box", "layout": "vertical", "spacing": "sm", "paddingAll": "12px", "contents": rows},
           "footer": {"type": "box", "layout": "vertical", "paddingAll": "8px", "contents": [
               {"type": "button", "style": "link", "height": "sm", "action": _msg(tr("🧭 กลับหน้าแนะนำ", "🧭 Back to the guide"), _w(HUB_TH, HUB_EN))}]}}
    return _done(con, site, bub, tr("📖 บทความแนะนำ: ", "📖 Articles: ") + " · ".join(tr(g[3], g[4]) for g, _ in groups))


def group_card(con, site, gid):
    hit = next(((g, ps) for g, ps in kept_groups(con) if g[0] == gid), None)
    if not hit:
        return articles_card(con, site)
    g, ps = hit
    bubbles = [article_bubble(site, p, g[2]) for p in ps[:9]]
    bubbles.append({"type": "bubble", "size": "kilo",
                    "body": {"type": "box", "layout": "vertical", "spacing": "md", "paddingAll": "16px", "justifyContent": "center", "contents": [
                        T("📖", size="xxl", align="center"), T(tr("อยากอ่านหมวดอื่น?", "Another group?"), size="md", weight="bold", align="center", color="#0F172A"),
                        {"type": "button", "style": "primary", "color": "#4F46E5", "height": "sm", "action": _msg(tr("📖 หมวดบทความ", "📖 Article groups"), _w("แนะนำ บทความ", "path articles"))},
                        {"type": "button", "style": "secondary", "height": "sm", "action": _msg(tr("🧭 หน้าแนะนำ", "🧭 Guide"), _w(HUB_TH, HUB_EN))}]}})
    alt = g[1] + " " + tr(g[3], g[4]) + ": " + " · ".join(_title(p) for p in ps[:5])
    return _done(con, site, {"type": "flex", "altText": alt[:390], "contents": {"type": "carousel", "contents": bubbles}}, alt)


# ------------------------------------------------------------------ r77.025: แนะนำโรงเรียน
SCHOOLS_TH, SCHOOLS_EN = "แนะนำ โรงเรียน", "path schools"


def _t2(x):
    """A (Thai, English) pair in the language of this reply."""
    return tr(x[0], x[1]) if isinstance(x, (list, tuple)) else str(x)


def _school(sid):
    return next((x for x in school_guides.SCHOOLS if x["id"] == sid), None)


def schools_card(con, site):
    """The six schools: one row each — name, which grade you enter, one line on what it is."""
    rows = []
    for x in school_guides.SCHOOLS:
        rows.append({"type": "box", "layout": "horizontal", "spacing": "md", "cornerRadius": "12px", "paddingAll": "10px", "backgroundColor": x["colour"] + "12",
                     "action": _msg(_t2(x["short"]), _w("แนะนำ โรงเรียน " + x["id"], "path school " + x["id"])),
                     "contents": [T(x["emoji"], size="xl", flex=0, gravity="center"),
                                  {"type": "box", "layout": "vertical", "contents": [
                                      {"type": "box", "layout": "horizontal", "spacing": "sm", "contents": [
                                          T(_t2(x["short"]), size="sm", weight="bold", color=x["colour"], flex=0),
                                          {"type": "box", "layout": "vertical", "flex": 0, "cornerRadius": "999px", "paddingStart": "6px", "paddingEnd": "6px",
                                           "paddingTop": "1px", "paddingBottom": "1px", "backgroundColor": x["colour"], "justifyContent": "center",
                                           "contents": [T(_t2(x["level"]), size="xxs", color="#FFFFFF", weight="bold", wrap=False)]}]},
                                      T(_t2(x["line"]), size="xxs", color="#64748B", maxLines=2)]},
                                  T("›", size="lg", color=x["colour"], flex=0, gravity="center")]})
    bub = {"type": "bubble", "size": "mega",
           "header": {"type": "box", "layout": "vertical", "paddingAll": "18px", "spacing": "xs",
                      "background": {"type": "linearGradient", "angle": "135deg", "startColor": "#BE185D", "endColor": "#1E3A8A"},
                      "contents": [T(tr("🏫 แนะนำโรงเรียน", "🏫 School guides"), size="xl", weight="bold", color="#FFFFFF"),
                                   T(tr("แตะโรงเรียน แล้วเลื่อนการ์ดดู: ภาพรวม → สายการเรียน → การสอบ → สถิติ → เตรียมตัว",
                                        "Tap a school, then swipe: overview → programmes → the test → numbers → how to prepare"), size="xs", color="#FFFFFFDD")]},
           "body": {"type": "box", "layout": "vertical", "spacing": "sm", "paddingAll": "12px", "contents": rows},
           "footer": {"type": "box", "layout": "vertical", "paddingAll": "8px", "contents": [
               {"type": "button", "style": "link", "height": "sm", "action": _msg(tr("🧭 กลับหน้าแนะนำ", "🧭 Back to the guide"), _w(HUB_TH, HUB_EN))}]}}
    return _done(con, site, bub, tr("🏫 แนะนำโรงเรียน: ", "🏫 Schools: ") + " · ".join(_t2(x["short"]) for x in school_guides.SCHOOLS))


def _sbub(x, step, title, body, foot=None):
    """One page of a school card: a coloured top with the school name and 'page n/5', then the body."""
    col = x["colour"]
    bub = {"type": "bubble", "size": "mega",
           "header": {"type": "box", "layout": "vertical", "paddingAll": "16px", "spacing": "xs",
                      "background": {"type": "linearGradient", "angle": "135deg", "startColor": col, "endColor": linekit_dark(col)},
                      "contents": [{"type": "box", "layout": "horizontal", "contents": [
                                       T(x["emoji"] + " " + _t2(x["short"]), size="xs", weight="bold", color="#FFFFFFCC", flex=1),
                                       T(f"{step}/5" + (" ›" if step < 5 else ""), size="xs", color="#FFFFFFCC", flex=0, align="end")]},
                                   T(title, size="lg", weight="bold", color="#FFFFFF")]},
           "body": {"type": "box", "layout": "vertical", "spacing": "sm", "paddingAll": "14px", "contents": body}}
    if step in (1, 4, 5):            # r77.026: always say where the facts come from and to check with the school
        body.append({"type": "box", "layout": "vertical", "cornerRadius": "10px", "paddingAll": "8px", "backgroundColor": "#FEF3C7", "margin": "md",
                     "contents": [T(_t2(school_guides.CHECK), size="xxs", color="#92400E")]})
    if foot:
        bub["footer"] = {"type": "box", "layout": "vertical", "spacing": "xs", "paddingAll": "10px", "contents": foot}
    return bub


def _lab_txt(t, top=False):
    return T(t, size="xs", weight="bold", color="#64748B", **({"margin": "md"} if top else {}))


def _bullets(items, col, size="sm"):
    return [{"type": "box", "layout": "horizontal", "spacing": "sm", "contents": [
        T("•", size=size, color=col, flex=0), T(_t2(i), size=size, color="#1E293B", flex=1)]} for i in items]


def _numbered(items, col):
    out = []
    for i, it in enumerate(items):
        out.append({"type": "box", "layout": "horizontal", "spacing": "md", "contents": [
            {"type": "box", "layout": "vertical", "flex": 0, "width": "22px", "height": "22px", "cornerRadius": "999px", "backgroundColor": col, "justifyContent": "center",
             "contents": [T(str(i + 1), size="xxs", color="#FFFFFF", weight="bold", align="center")]},
            T(_t2(it), size="sm", color="#1E293B", flex=1)]})
    return out


def school_card(con, site, sid):
    x = _school(sid)
    if not x:
        return schools_card(con, site)
    col, web = x["colour"], _web(site)
    # 1 overview: where, history, why people choose it
    b1 = [{"type": "box", "layout": "horizontal", "spacing": "sm", "contents": [T("📍", size="sm", flex=0), T(_t2(x["where"]), size="sm", color="#1E293B", flex=1)]},
          {"type": "box", "layout": "horizontal", "spacing": "sm", "contents": [T("🏛️", size="sm", flex=0), T(_t2(x["founded"]), size="sm", color="#1E293B", flex=1)]},
          {"type": "separator", "margin": "md"}, _lab_txt(tr("⭐ ทำไมนิยม", "⭐ Why families choose it"), True)] + _bullets(x["why"][:4], col)
    # 2 programmes
    b2 = [_lab_txt(tr("รับเข้า", "Entry"))] + _chips([_t2(v) for v in x["entry"]], col) + [{"type": "separator", "margin": "md"}, _lab_txt(tr("สายการเรียน / โครงการ", "Programmes"), True)]
    for name, sub in x["programmes"][:6]:
        b2.append({"type": "box", "layout": "vertical", "cornerRadius": "10px", "paddingAll": "8px", "backgroundColor": "#F8FAFC", "contents": [
            T(_t2(name), size="sm", weight="bold", color=col), T(_t2(sub), size="xxs", color="#475569")]})
    # 3 the entrance test
    b3 = [_lab_txt(tr("ขั้นตอน", "Steps"))] + _numbered(x["rounds"][:5], col) + [{"type": "separator", "margin": "md"}, _lab_txt(tr("วิชาที่สอบ", "Subjects"), True)] + \
        _chips([_t2(v) for v in x["subjects"]], col) + [_lab_txt(tr("ลักษณะข้อสอบ", "What the papers look like"), True)] + _bullets(x["format"][:4], col, "xs")
    # 4 numbers
    b4 = [_lab_txt(_t2(x["statsTitle"]))]
    for lab, val in x["stats"][:6]:
        b4.append({"type": "box", "layout": "horizontal", "spacing": "sm", "paddingTop": "4px", "paddingBottom": "4px", "contents": [
            T(_t2(lab), size="sm", color="#475569", flex=5), T(_t2(val), size="sm", weight="bold", color="#0F172A", flex=4, align="end")]})
    if x.get("ratio"):
        b4.append({"type": "box", "layout": "vertical", "cornerRadius": "12px", "paddingAll": "10px", "backgroundColor": col + "14", "margin": "md", "contents": [
            T(tr("อัตราการแข่งขัน", "Competition"), size="xxs", color=col, weight="bold"), T(_t2(x["ratio"]), size="md", weight="bold", color=col)]})
    b4.append(T(_t2(x["statsNote"]), size="xxs", color="#94A3B8", margin="md"))
    # 5 how to prepare
    b5 = [_lab_txt(tr("เส้นทางการเตรียมตัว", "How to prepare"))] + _numbered(x["prep"][:4], col) + \
        [{"type": "separator", "margin": "md"}, _lab_txt(tr("คอร์สที่ช่วยได้ · แตะดูรายละเอียด", "Courses that help · tap for details"), True)] + _course_rows(site, x["courses"][:3], col)
    f5 = []
    if web:
        f5.append({"type": "button", "style": "primary", "color": col, "height": "sm",
                   "action": {"type": "uri", "label": notify._lab(tr("📖 อ่านฉบับเต็ม", "📖 Read the full guide")), "uri": web + "/pages/blog.html?p=" + x["slug"]}})
        if x.get("test"):
            f5.append({"type": "button", "style": "secondary", "height": "sm",
                       "action": {"type": "uri", "label": notify._lab(tr("📝 ลองข้อสอบฟรี", "📝 Free practice test")), "uri": web + "/pages/tests.html?exam=" + x["test"]}})
    f5.append({"type": "box", "layout": "horizontal", "spacing": "sm", "contents": [
        {"type": "button", "style": "secondary", "height": "sm", "action": _msg(tr("💬 ปรึกษา", "💬 Ask us"), wd("ติดต่อเจ้าหน้าที่"))},
        {"type": "button", "style": "link", "height": "sm", "action": _msg(tr("🏫 ที่อื่น", "🏫 Other schools"), _w(SCHOOLS_TH, SCHOOLS_EN))}]})
    bubbles = [_sbub(x, 1, _t2(x["name"]), b1),
               _sbub(x, 2, tr("📚 สายการเรียน", "📚 Programmes"), b2),
               _sbub(x, 3, tr("📝 การสอบเข้า", "📝 The entrance test"), b3),
               _sbub(x, 4, tr("📊 สถิติการสมัคร", "📊 Applicants & seats"), b4),
               _sbub(x, 5, tr("🎯 เตรียมตัวยังไง", "🎯 How to prepare"), b5, f5)]
    alt = x["emoji"] + " " + _t2(x["name"]) + " — " + _t2(x["line"]) + tr(" (เลื่อนดู 5 หน้า)", " (swipe 5 pages)")
    return _done(con, site, {"type": "flex", "altText": alt[:390], "contents": {"type": "carousel", "contents": bubbles}}, alt)


def _school_by_name(low):
    for x in school_guides.SCHOOLS:
        if low in {_norm(a) for a in x.get("aliases", ())}:
            return x["id"]
    return None


# ------------------------------------------------------------------ the words
def _norm(text):
    t = re.sub(r"[\U0001F300-\U0001FAFF\u2600-\u27BF\uFE0F]", "", str(text or "")).strip().lower()
    return re.sub(r"\s+", " ", t)


def reply(con, text, site):
    """The guide card for a word, or None when the word is not one of ours."""
    low = _norm(text)
    if not low or len(low) > 60:
        return None
    if low in {_norm(w) for w in HUB_WORDS}:
        return hub(con, site)
    for pid, p in PATHS.items():
        words = {_norm(p[4]), _norm(p[5])}
        words |= {"สายหมอ", "สายแพทย์", "path medicine", "medicine path"} if pid == "med" else set()
        words |= {"สายวิศวะ", "สายวิศวกรรม", "path engineering", "engineering path"} if pid == "eng" else set()
        if low in words:
            return path_card(con, site, pid)
    if low in ("แนะนำ สอบ", "path tests", "มีสอบอะไรบ้าง", "สอบอะไรบ้าง", "which tests"):
        return exams_card(con, site)
    m = re.fullmatch(r"(?:แนะนำ สอบ|path test) ([a-z0-9]+)", low)
    if m:
        return exam_card(con, site, m.group(1))
    if low in ("แนะนำ บทความ", "path articles", "บทความแนะนำ", "recommended articles"):
        return articles_card(con, site) or hub(con, site)
    m = re.fullmatch(r"(?:แนะนำ บทความ|path articles) ([a-z]+)", low)
    if m:
        return group_card(con, site, m.group(1))
    if low in ("แนะนำ โรงเรียน", "แนะนำโรงเรียน", "โรงเรียนแนะนำ", "path schools", "school guides", "schools"):
        return schools_card(con, site)
    m = re.fullmatch(r"(?:แนะนำ ?โรงเรียน|path school) ([a-z0-9]+)", low)
    if m:
        return school_card(con, site, m.group(1))
    sid = _school_by_name(low)
    if sid:
        return school_card(con, site, sid)
    return None


# ------------------------------------------------------------------ r77.044: words of the ready-made special menus
# The "📚 หมวดคอร์ส" special menu sends "top", "test", "coach" and "course". When no course set in the LINE library
# uses that word, these cards answer, so a button never leads to nothing.
SHORTLISTS = {
    "top": ("🔥", "#DC2626", "#F97316", ("คอร์สยอดนิยม", "Popular courses"), ("คอร์สที่ผู้ปกครองถามบ่อย แตะดูรายละเอียด", "The courses parents ask about most · tap for details"),
            ["SKT140", "SKB110", "IEL200", "SAT210", "TGT220", "AAT210"]),
    "coach": ("🎓", "#1C3FAE", "#7C3AED", ("Coaching เข้ามหาลัย", "University coaching"), ("วางแผน พอร์ต สัมภาษณ์ ไทยและต่างประเทศ", "Planning, portfolio and interviews · Thailand and abroad"),
              ["MEN200", "MEN210", "MEN220", "MMI310", "TGT220", "ALV240"]),
    "course": ("📚", "#0F766E", "#1C3FAE", ("คอร์สของเรา", "Our courses"), ("ตัวอย่างคอร์สยอดนิยม · ดูทุกคอร์สบนเว็บไซต์", "A few popular courses · see them all on our website"),
               ["MTH130", "ENG130", "SKT140", "MTH230", "IEL200", "STM120"]),
}
FALLBACK_WORDS = {
    "top": ("top", "popular", "คอร์สยอดนิยม", "ยอดนิยม", "คอร์สฮิต"),
    "coach": ("coach", "coaching", "mentoring", "โค้ช", "coaching เข้ามหาลัย"),
    "course": ("course", "courses", "class", "คอร์ส", "คอร์สทั้งหมด", "ดูทุกหมวด", "เลือกคอร์ส", "หมวดคอร์ส", "categories", "category", "all courses", "ดูคอร์สทั้งหมด"),
    "test": ("test", "tests", "สอบ", "สอบอินเตอร์", "ielts toefl sat", "สนามสอบ"),
    "hub": ("ช่วยเลือกคอร์ส", "ช่วยเลือก", "guide", "suggest", "เรียนอะไรดี", "ไม่แน่ใจ"),
}


def shortlist_card(con, site, key):
    e, c1, c2, title, sub, codes = SHORTLISTS[key]
    web = _web(site)
    foot = []
    if web:
        foot.append({"type": "button", "style": "primary", "color": c1, "height": "sm",
                     "action": {"type": "uri", "label": notify._lab(tr("🌐 ดูทุกคอร์ส", "🌐 All courses")), "uri": web + "/pages/programs.html#catalog"}})
    foot.append({"type": "button", "style": "link", "height": "sm", "action": _msg(tr("🧭 ช่วยเลือกเส้นทาง", "🧭 Help me choose"), _w(HUB_TH, HUB_EN))})
    bub = {"type": "bubble", "size": "mega",
           "header": {"type": "box", "layout": "vertical", "paddingAll": "18px", "spacing": "xs",
                      "background": {"type": "linearGradient", "angle": "135deg", "startColor": c1, "endColor": c2},
                      "contents": [T(e + " " + tr(*title), size="xl", weight="bold", color="#FFFFFF"), T(tr(*sub), size="xs", color="#FFFFFFDD")]},
           "body": {"type": "box", "layout": "vertical", "spacing": "xs", "paddingAll": "14px", "contents": _course_rows(site, codes, c1)},
           "footer": {"type": "box", "layout": "vertical", "spacing": "xs", "paddingAll": "10px", "contents": foot}}
    return _done(con, site, bub, e + " " + tr(*title) + ": " + " · ".join(tr(*COURSES.get(c, (c, c))) for c in codes))


def fallback(con, text, site):
    """A built-in card for a menu word no course set answered (see FALLBACK_WORDS); None otherwise."""
    low = _norm(text)
    for key, words in FALLBACK_WORDS.items():
        if low in {_norm(w) for w in words}:
            if key == "test":
                return exams_card(con, site)
            if key == "hub":
                return hub(con, site)
            return shortlist_card(con, site, key)
    return None
