"""r77.025: write server/blog_posts/schools-2027.json — one kept article per school — from server/school_guides.py.

The LINE cards (แนะนำโรงเรียน) and the website articles come from the same facts, so they never disagree.
Run after changing school_guides.py:   python3 tools/build_school_posts.py
New slugs are added to the site on the next start (blog_seed only adds; an article already on the site is never changed —
to publish a correction, staff edit the article in News blog).
"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
SERVER = os.path.join(HERE, "..", "server")
sys.path.insert(0, SERVER)
import school_guides  # noqa: E402

H = {  # section headings (English, Thai)
    "glance": ("At a glance", "สรุปสั้น ๆ"), "where": ("Where it is", "อยู่ที่ไหน"), "history": ("History", "ประวัติโดยย่อ"),
    "why": ("Why it is popular", "ทำไมถึงนิยม"), "prog": ("Study programmes", "สายการเรียนและโครงการ"),
    "rounds": ("Admission rounds", "รอบการรับสมัคร"), "test": ("The entrance test", "ลักษณะข้อสอบ"),
    "stats": ("Applicants, seats and competition", "สถิติการสมัครและอัตราการแข่งขัน"), "prep": ("How to prepare", "เส้นทางการเตรียมตัว"),
    "help": ("How DeepDistrict can help", "DeepDistrict ช่วยอะไรได้บ้าง"),
}


def L(pair, i):
    """An (English, Thai) pair: i = 0 English, 1 Thai."""
    return pair[i] if isinstance(pair, (list, tuple)) else str(pair)


def B(pair, i):
    """A (Thai, English) pair from school_guides (the LINE order): i = 0 English, 1 Thai."""
    return pair[1 - i] if isinstance(pair, (list, tuple)) else str(pair)


def body(x, i):
    th = i == 1
    out = [L(x["intro"], i), "", "**" + B(school_guides.CHECK, i) + "**", ""]
    out += ["## " + H["glance"][i], ""]
    out += ["- **" + ("ระดับที่รับ" if th else "Entry") + ":** " + " · ".join(B(v, i) for v in x["entry"]),
            "- **" + ("ที่ตั้ง" if th else "Location") + ":** " + B(x["where"], i),
            "- **" + ("ก่อตั้ง" if th else "Founded") + ":** " + B(x["founded"], i).replace("ก่อตั้ง ", "", 1).replace("Founded in ", "", 1)]
    if x.get("ratio"):
        out.append("- **" + ("อัตราการแข่งขัน" if th else "Competition") + ":** " + B(x["ratio"], i))
    out += ["", "## " + H["where"][i], "", B(x["whereLong"], i), ""]
    out += ["## " + H["history"][i], ""] + ["- " + B(h, i) for h in x["history"]] + [""]
    out += ["## " + H["why"][i], ""] + ["- " + B(w, i) for w in x["why"]] + [""]
    out += ["## " + H["prog"][i], ""] + ["- **" + B(n, i) + "** — " + B(d, i) for n, d in x["programmes"]] + [""]
    out += ["## " + H["rounds"][i], ""] + ["- " + ("ขั้นที่ " if th else "Step ") + str(k + 1) + ": " + B(r, i) for k, r in enumerate(x["rounds"])] + [""]
    out += ["## " + H["test"][i], "",
            "- **" + ("วิชาที่สอบ" if th else "Subjects") + ":** " + " · ".join(B(v, i) for v in x["subjects"])]
    out += ["- " + B(f, i) for f in x["format"]] + [""]
    out += ["## " + H["stats"][i], "", "**" + B(x["statsTitle"], i) + "**", ""]
    out += ["- " + B(a, i) + ": **" + B(b, i) + "**" for a, b in x["stats"]]
    if x.get("ratio"):
        out.append("- " + ("อัตราการแข่งขัน" if th else "Competition") + ": **" + B(x["ratio"], i) + "**")
    out += ["", B(x["statsNote"], i), ""]
    out += ["## " + H["prep"][i], ""] + ["- **" + (("ขั้นที่ " if th else "Step ") + str(k + 1)) + ".** " + B(p, i) for k, p in enumerate(x["prep"])] + [""]
    out += ["## " + H["help"][i], ""]
    for c in x["courses"]:
        out.append("- [" + c + " · " + L(school_guides.COURSE_NAMES.get(c, (c, c)), i) + "](/pages/programs.html#course-" + c + ")")
    if x.get("test"):
        out.append("- [" + ("ลองทำข้อสอบฟรี" if th else "Try a free practice test") + "](/pages/tests.html?exam=" + x["test"] + ")")
    out += ["", "**" + B(school_guides.CHECK, i) + "**",
            ("รายละเอียดการรับสมัครเปลี่ยนได้ทุกปี โปรดตรวจสอบประกาศรับสมัครล่าสุดจากเว็บไซต์ของโรงเรียน (ดูแหล่งอ้างอิงด้านล่าง) ก่อนสมัครทุกครั้ง") if th else
            ("Admission details can change every year — always check the latest announcement on the school's website (see the sources below) before applying.")]
    return "\n".join(out)


def main():
    posts = []
    for n, x in enumerate(school_guides.SCHOOLS):
        posts.append({
            "slug": x["slug"], "category": x.get("category", "tcas"), "days": n, "keep": True, "photoQuery": x.get("photoQuery", ""),
            "cover": [x["colour"], "#1e3a8a", L(x["coverLabel"], 0), x["coverShort"]],
            "title": {"en": L(x["title"], 0), "th": L(x["title"], 1)},
            "summary": {"en": L(x["summary"], 0), "th": L(x["summary"], 1)},
            "body": {"en": body(x, 0), "th": body(x, 1)},
            "tags": ["School guide"] + list(x["tags"]),
            "sources": [{"title": t, "url": u} for t, u in x["sources"]],
        })
    out = os.path.join(SERVER, "blog_posts", "schools-2027.json")
    with open(out, "w", encoding="utf-8") as fh:
        json.dump(posts, fh, ensure_ascii=False, indent=1)
        fh.write("\n")
    print("wrote", len(posts), "articles to", os.path.relpath(out))


if __name__ == "__main__":
    main()
