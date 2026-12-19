"""r77.036: the lesson summary as a picture for LINE — the course timeline from the first lesson to the last,
in the same colours as the schedule report, made on the server right when the summary goes out.

render(info, lang) -> JPEG bytes (or None when Pillow is not installed). `info` is plain data (see notify.summary_image),
so this file never reads or writes the database. Fonts: IBM Plex Sans Thai (SIL Open Font License, server/fonts/OFL.txt).
"""
import io
import os
from datetime import date

try:
    from PIL import Image, ImageDraw, ImageFont, features
except Exception:  # noqa: BLE001  (no Pillow on this host: the LINE card still goes, without the picture)
    Image = None

HERE = os.path.dirname(os.path.abspath(__file__))
FONT_DIR = os.path.join(HERE, "fonts")
LOGO = os.path.join(os.path.dirname(HERE), "assets", "images", "brand", "logo-horizontal.png")
W = 1080
PAD = 56
NAVY, INK, DIM, LINE_C, SOFT = "#0B1F4F", "#0F172A", "#64748B", "#E2E8F0", "#F8FAFC"
GREEN, BLUE, ORANGE, RED, GREY = "#16A34A", "#2563EB", "#EA580C", "#DC2626", "#94A3B8"
TH_M = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."]
EN_M = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
TH_D = ["จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์", "อาทิตย์"]
EN_D = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
_fonts = {}


def available():
    return Image is not None and os.path.exists(os.path.join(FONT_DIR, "IBMPlexSansThai-Regular.ttf"))


def _font(size, weight="Regular"):
    k = (size, weight)
    if k not in _fonts:
        eng = ImageFont.Layout.RAQM if features.check("raqm") and not os.environ.get("DD_IMG_BASIC") else ImageFont.Layout.BASIC
        _fonts[k] = ImageFont.truetype(os.path.join(FONT_DIR, f"IBMPlexSansThai-{weight}.ttf"), size, layout_engine=eng)
    return _fonts[k]


def _hours(x):
    x = round(float(x or 0), 2)
    return str(int(x)) if x == int(x) else str(x)


def _d(iso):
    try:
        return date.fromisoformat(str(iso)[:10])
    except (TypeError, ValueError):
        return None


def _long_date(d, th):
    if not d:
        return ""
    return f"{TH_D[d.weekday()]} {d.day} {TH_M[d.month - 1]} {d.year + 543}" if th else f"{EN_D[d.weekday()]} {d.day} {EN_M[d.month - 1]} {d.year}"


def _wrap(draw, text, font, width, max_lines=4):
    """Break text into lines that fit `width` (Thai has no spaces: break anywhere, prefer a space)."""
    out = []
    for para in str(text or "").split("\n"):
        line = ""
        for ch in para:
            if draw.textlength(line + ch, font=font) <= width:
                line += ch
                continue
            cut = line.rfind(" ")
            if cut > len(line) * 0.5:
                out.append(line[:cut])
                line = line[cut + 1:] + ch
            else:
                out.append(line)
                line = ch
        out.append(line)
    if len(out) > max_lines:
        out = out[:max_lines]
        out[-1] = out[-1][:-1] + "…"
    return out


def _dashed_rect(draw, box, color, width=3, dash=10, radius=14):
    x0, y0, x1, y1 = box
    draw.rounded_rectangle(box, radius=radius, fill="#FFFFFF")
    for x in range(int(x0 + radius), int(x1 - radius), dash * 2):
        draw.line([(x, y0), (min(x + dash, x1 - radius), y0)], fill=color, width=width)
        draw.line([(x, y1), (min(x + dash, x1 - radius), y1)], fill=color, width=width)
    for y in range(int(y0 + radius), int(y1 - radius), dash * 2):
        draw.line([(x0, y), (x0, min(y + dash, y1 - radius))], fill=color, width=width)
        draw.line([(x1, y), (x1, min(y + dash, y1 - radius))], fill=color, width=width)


def _layout_steps(points, width, box, gap, row_gap):
    """Positions of the timeline boxes: month labels above, a new row when the line is full."""
    pos, x, y, last_m = [], 0, 0, None
    for i, p in enumerate(points):
        d = _d(p.get("date"))
        m = (d.year, d.month) if d else None
        label = m != last_m
        need = max(box, 170 if label else 0) + (gap * 2 if label and i else 0)     # room for the month name too
        if x and x + need > width:
            x, y = 0, y + box + row_gap
            label = True
        if label and x:
            x += gap * 2
        pos.append((x, y, label and m is not None, d))
        last_m = m
        x += box + gap
    return pos, y + box


def render(info, lang="th"):
    """info: {name, code, title, teacher, lesson: {date, start, end, hours, status, n}, points: [{date, status, moved, here}],
    used, planned, total, left, done_n, plan_n, activities: [..], note, next: {date, start, end} or None, sent_at: 'HH:MM DD Mon'}"""
    if not available():
        return None
    th = lang != "en"
    L = lambda a, b: a if th else b
    f_s, f_b = _font(26), _font(30)
    f_bold, f_h = _font(30, "SemiBold"), _font(46, "Bold")
    f_big, f_num, f_day = _font(44, "Bold"), _font(30, "Bold"), _font(19)
    tmp = ImageDraw.Draw(Image.new("RGB", (10, 10)))
    inner = W - PAD * 2

    # --- measure the timeline and the notes first, so the picture is exactly as tall as it needs
    pts = info.get("points") or []
    box, gap, row_gap = 76, 10, 50
    pos, tl_h = _layout_steps(pts, inner, box, gap, row_gap) if pts else ([], 0)
    acts = [a for a in (info.get("activities") or []) if a][:8]
    note_lines = _wrap(tmp, info.get("note") or "", f_b, inner - 48, 5) if (info.get("note") or "").strip() else []
    did_lines = _wrap(tmp, " · ".join(acts), f_b, inner - 48, 3) if acts else []

    H = 190 + 200 + 190 + 86 + (tl_h + 60 + 70 if pts else 0)
    if did_lines or note_lines:
        H += 70 + 44 * (len(did_lines) + len(note_lines)) + (20 if did_lines and note_lines else 0) + 30
    if info.get("next"):
        H += 130
    H += 170
    img = Image.new("RGB", (W, H), "#FFFFFF")
    dr = ImageDraw.Draw(img)

    # --- header: logo, what this is, the lesson date
    y = 44
    if os.path.exists(LOGO):
        try:
            lg = Image.open(LOGO).convert("RGBA")
            lh = 58
            lg = lg.resize((round(lg.width * lh / lg.height), lh), Image.LANCZOS)
            img.paste(lg, (PAD, y + 4), lg)
        except Exception:  # noqa: BLE001
            dr.text((PAD, y), "DEEPDISTRICT", font=f_h, fill=NAVY)
    else:
        dr.text((PAD, y), "DEEPDISTRICT", font=f_h, fill=NAVY)
    t1 = L("สรุปการเรียน", "Lesson summary")
    dr.text((W - PAD - dr.textlength(t1, font=f_bold), y), t1, font=f_bold, fill=NAVY)
    sub = "deepdistrict.si"
    dr.text((W - PAD - dr.textlength(sub, font=f_s), y + 44), sub, font=f_s, fill=DIM)
    y = 150
    dr.rectangle([PAD, y, W - PAD, y + 4], fill=NAVY)

    # --- who, which course, this lesson and attended / did not come
    y += 30
    dr.text((PAD, y), str(info.get("name") or "–"), font=f_h, fill=INK)
    code = str(info.get("code") or "")
    title = str(info.get("title") or "")
    cl = (code + (" · " + title if title else ""))[:60]
    dr.text((PAD, y + 64), cl, font=f_b, fill="#334155")
    les = info.get("lesson") or {}
    ld = _d(les.get("date"))
    came = les.get("status") == "done"
    line3 = (L(f"คาบที่ {les['n']} · ", f"Lesson {les['n']} · ") if les.get("n") else "") + _long_date(ld, th) + \
        (f" · {les.get('start')}–{les.get('end')}" if les.get("start") else "")
    dr.text((PAD, y + 112), line3, font=f_b, fill=INK)
    badge = L("มาเรียน", "Attended") if came else L("ไม่มาเรียน", "Did not come")
    bw = dr.textlength(badge, font=f_bold) + 64
    bx = W - PAD - bw
    dr.rounded_rectangle([bx, y + 4, W - PAD, y + 60], radius=28, fill="#DCFCE7" if came else "#FEE2E2")
    dr.ellipse([bx + 20, y + 24, bx + 36, y + 40], fill=GREEN if came else RED)
    dr.text((bx + 46, y + 10), badge, font=f_bold, fill="#166534" if came else "#991B1B")
    y += 190

    # --- four tiles (the report's progress row) and the bar
    total = float(info.get("total") or 0)
    used = float(info.get("used") or 0)
    tiles = [(L("เรียนแล้ว", "Done"), _hours(used) + L(" ชม.", " h"), L(f"{info.get('done_n', 0)} ครั้ง", f"{info.get('done_n', 0)} lessons"), GREEN),
             (L("นัดไว้แล้ว", "Booked"), _hours(info.get("planned")) + L(" ชม.", " h"), L(f"{info.get('plan_n', 0)} ครั้ง", f"{info.get('plan_n', 0)} lessons"), BLUE),
             (L("คงเหลือ", "Left"), _hours(info.get("left")) + L(" ชม.", " h"), L("ในแพ็กเกจ", "in the package"), ORANGE),
             (L("ทั้งหมด", "Total"), _hours(total) + L(" ชม.", " h"), L("แพ็กเกจ", "package"), GREY)]
    tw = (inner - 3 * 16) / 4
    for i, (lab, val, small, col) in enumerate(tiles):
        x0 = PAD + i * (tw + 16)
        dr.rounded_rectangle([x0, y, x0 + tw, y + 150], radius=16, fill="#FFFFFF", outline=LINE_C, width=2)
        dr.rounded_rectangle([x0, y, x0 + tw, y + 8], radius=4, fill=col)
        dr.text((x0 + 18, y + 22), lab, font=f_s, fill=DIM)
        dr.text((x0 + 18, y + 54), val, font=f_big, fill=INK)
        dr.text((x0 + 18, y + 108), small, font=_font(22), fill=DIM)
    y += 150 + 26
    pct = max(0.0, min(1.0, used / total)) if total > 0 else 0
    dr.rounded_rectangle([PAD, y, W - PAD, y + 14], radius=7, fill=LINE_C)
    if pct > 0:
        dr.rounded_rectangle([PAD, y, PAD + max(14, inner * pct), y + 14], radius=7, fill=NAVY)
    ptxt = L(f"ความคืบหน้า {round(pct * 100)}% ของแพ็กเกจ", f"Progress {round(pct * 100)}% of the package")
    dr.text((PAD, y + 22), ptxt, font=f_s, fill=NAVY)
    y += 96

    # --- the timeline, first lesson to last
    if pts:
        dr.text((PAD, y), L("ตารางเรียนทั้งคอร์ส", "The whole course"), font=f_bold, fill=INK)
        y += 60
        for (x, yy, label, d), p in zip(pos, pts):
            X, Y = PAD + x, y + yy + 34
            if label and d:
                dr.text((X, Y - 36), (f"{TH_M[d.month - 1]} {d.year + 543}" if th else f"{EN_M[d.month - 1]} {d.year}"), font=_font(22, "SemiBold"), fill=GREY)
            st = p.get("status")
            b = [X, Y, X + box, Y + box]
            if p.get("here"):
                dr.rounded_rectangle([X - 7, Y - 7, X + box + 7, Y + box + 7], radius=20, outline=ORANGE, width=5)
            if st == "done":
                dr.rounded_rectangle(b, radius=14, fill=GREEN)
                fg, fg2 = "#FFFFFF", "#DCFCE7"
            elif st == "noshow":
                _dashed_rect(dr, b, ORANGE)
                fg, fg2 = "#9A3412", "#C2410C"
            elif st == "cancelled":
                dr.rounded_rectangle(b, radius=14, fill="#F1F5F9", outline="#CBD5E1", width=2)
                fg, fg2 = GREY, GREY
            elif st == "overdue":
                _dashed_rect(dr, b, GREY)
                fg, fg2 = "#475569", GREY
            else:
                dr.rounded_rectangle(b, radius=14, fill="#FFFFFF", outline="#60A5FA", width=3)
                fg, fg2 = "#1D4ED8", "#3B82F6"
            n = str(p.get("n") or "")
            dr.text((X + (box - dr.textlength(n, font=f_num)) / 2, Y + 6), n, font=f_num, fill=fg)
            dd = str(d.day) if d else ""
            dr.text((X + (box - dr.textlength(dd, font=f_day)) / 2, Y + 46), dd, font=f_day, fill=fg2)
            if p.get("moved"):
                dr.ellipse([X + box - 20, Y + 6, X + box - 6, Y + 20], fill="#7C3AED")
        y += tl_h + 50
        keys = [(GREEN, L("เรียนแล้ว", "Done"), "fill"), (BLUE, L("นัดไว้แล้ว", "Booked"), "line"), (ORANGE, L("ขาดเรียน", "Absent"), "line"),
                ("#7C3AED", L("ย้ายวัน", "Moved"), "dot"), (ORANGE, L("คาบนี้", "This lesson"), "ring")]
        x = PAD
        for col, lab, kind in keys:
            if kind == "fill":
                dr.rounded_rectangle([x, y + 8, x + 26, y + 34], radius=6, fill=col)
            elif kind == "dot":
                dr.ellipse([x + 6, y + 14, x + 20, y + 28], fill=col)
            elif kind == "ring":
                dr.rounded_rectangle([x - 3, y + 5, x + 29, y + 37], radius=8, outline=col, width=4)
                dr.rounded_rectangle([x + 3, y + 11, x + 23, y + 31], radius=5, fill=GREEN)
            else:
                dr.rounded_rectangle([x, y + 8, x + 26, y + 34], radius=6, outline=col, width=3)
            dr.text((x + 36, y + 2), lab, font=f_s, fill=DIM)
            x += 36 + dr.textlength(lab, font=f_s) + 34
        y += 70

    # --- what we did today / note
    if did_lines or note_lines:
        hh = 70 + 44 * (len(did_lines) + len(note_lines)) + (20 if did_lines and note_lines else 0)
        dr.rounded_rectangle([PAD, y, W - PAD, y + hh], radius=18, fill="#EFF6FF")
        dr.text((PAD + 24, y + 16), L("วันนี้เรียนอะไร", "Today's lesson"), font=f_bold, fill="#1E3A8A")
        yy = y + 66
        for ln in did_lines:
            dr.text((PAD + 24, yy), ln, font=f_b, fill=INK)
            yy += 44
        if did_lines and note_lines:
            yy += 20
        for ln in note_lines:
            dr.text((PAD + 24, yy), ln, font=f_b, fill="#334155")
            yy += 44
        y += hh + 30

    # --- next lesson
    nx = info.get("next")
    if nx:
        dr.rounded_rectangle([PAD, y, W - PAD, y + 104], radius=18, fill="#ECFDF5")
        dr.text((PAD + 24, y + 14), L("คาบถัดไป", "Next lesson"), font=f_s, fill="#047857")
        t = _long_date(_d(nx.get("date")), th) + (f" · {nx.get('start')}–{nx.get('end')}" if nx.get("start") else "")
        dr.text((PAD + 24, y + 50), t, font=f_bold, fill="#064E3B")
        y += 130

    # --- footer: sent automatically
    dr.rectangle([0, y + 10, W, H], fill=SOFT)
    dr.line([(0, y + 10), (W, y + 10)], fill=LINE_C, width=2)
    a1 = L("ส่งอัตโนมัติจากระบบ DeepDistrict หลังจบคาบเรียน", "Sent automatically by DeepDistrict after the lesson")
    a2 = (L("ข้อมูล ณ ", "As of ") + str(info.get("sent_at") or "")) + (L(" · ครู ", " · Teacher ") + info["teacher"] if info.get("teacher") else "")
    dr.text((PAD, y + 40), a1, font=f_bold, fill=NAVY)
    dr.text((PAD, y + 86), a2[:80], font=_font(24), fill=DIM)

    out = io.BytesIO()
    img.save(out, "JPEG", quality=88, optimize=True)
    return out.getvalue()


def preview(data, width=540):
    """A smaller copy for LINE's preview (up to 1 MB)."""
    im = Image.open(io.BytesIO(data))
    im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    out = io.BytesIO()
    im.save(out, "JPEG", quality=82, optimize=True)
    return out.getvalue()
