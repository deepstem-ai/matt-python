"""Draw the owner LINE menu pictures (2500 x 1686): assets/images/line/richmenu-owner.jpg and -en.jpg.
Run: python3 tools/make_owner_menu.py   (needs Pillow; uses the IBM Plex Sans Thai fonts in server/fonts)."""
import os
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "server"))
import lesson_image  # noqa: E402

W, H = 2500, 1686
NAVY, NAVY2, GOLD, CREAM = (15, 27, 76), (30, 27, 75), (234, 179, 8), (254, 243, 199)
TILES = [  # icon, Thai, English small, English big, accent
    ("today", "วันนี้", "Today's lessons", "Today", (96, 165, 250)),
    ("calendar", "ปฏิทิน", "14-day calendar", "Calendar", (129, 140, 248)),
    ("people", "นักเรียน", "All students", "Students", (52, 211, 153)),
    ("alert", "ต้องดูแล", "Hours low · no booking", "Attention", (251, 146, 60)),
    ("chat", "รอตอบ", "Messages · requests", "Waiting", (192, 132, 252)),
    ("home", "หลังบ้าน", "Open back office", "Back office", (234, 179, 8)),
]


def font(weight, size):
    return ImageFont.truetype(os.path.join(lesson_image.FONT_DIR, f"IBMPlexSansThai-{weight}.ttf"), size, layout_engine=ImageFont.Layout.RAQM)


def icon(d, kind, cx, cy, col, s=1.0):
    w = int(16 * s)
    r = int(90 * s)
    if kind in ("today", "calendar"):
        d.rounded_rectangle([cx - r, cy - r + 15, cx + r, cy + r], 28, outline=col, width=w)
        d.line([cx - r, cy - r + 70, cx + r, cy - r + 70], fill=col, width=w)
        for x in (cx - 45, cx + 45):
            d.line([x, cy - r - 10, x, cy - r + 40], fill=col, width=w)
        if kind == "today":
            d.ellipse([cx - 28, cy + 5, cx + 28, cy + 61], fill=col)
        else:
            for i in range(3):
                for j in range(2):
                    x, y = cx - 50 + i * 50, cy + 12 + j * 45
                    d.rounded_rectangle([x - 14, y - 12, x + 14, y + 12], 5, fill=col)
    elif kind == "people":
        d.ellipse([cx - 75, cy - 85, cx - 5, cy - 15], outline=col, width=w)
        d.arc([cx - 115, cy - 5, cx + 35, cy + 145], 200, 340, fill=col, width=w)
        d.ellipse([cx + 15, cy - 65, cx + 75, cy - 5], outline=col, width=w)
        d.arc([cx + 5, cy + 5, cx + 125, cy + 125], 210, 330, fill=col, width=w)
    elif kind == "alert":
        d.line([cx, cy - 95, cx - 100, cy + 80, cx + 100, cy + 80, cx, cy - 95], fill=col, width=w, joint="curve")
        d.line([cx, cy - 30, cx, cy + 20], fill=col, width=w)
        d.ellipse([cx - 11, cy + 40, cx + 11, cy + 62], fill=col)
    elif kind == "chat":
        d.rounded_rectangle([cx - 100, cy - 80, cx + 100, cy + 50], 30, outline=col, width=w)
        d.line([cx - 40, cy + 48, cx - 70, cy + 100, cx + 5, cy + 50], fill=col, width=w, joint="curve")
        for i in range(3):
            d.ellipse([cx - 55 + i * 45 - 11, cy - 26, cx - 55 + i * 45 + 11, cy - 4], fill=col)
    elif kind == "home":
        d.line([cx - 105, cy - 5, cx, cy - 95, cx + 105, cy - 5], fill=col, width=w, joint="curve")
        d.rounded_rectangle([cx - 75, cy - 20, cx + 75, cy + 95], 14, outline=col, width=w)
        d.rounded_rectangle([cx - 22, cy + 30, cx + 22, cy + 95], 8, fill=col)


def draw(lang, out):
    img = Image.new("RGB", (W, H), NAVY)
    bg = ImageDraw.Draw(img)
    for y in range(H):      # soft vertical gradient
        t = y / H
        bg.line([0, y, W, y], fill=tuple(int(NAVY[i] * (1 - t) + NAVY2[i] * t) for i in range(3)))
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    xs = [0, 833, 1666, 2500]
    for k, (kind, th, en_small, en_big, acc) in enumerate(TILES):
        x0, y0 = xs[k % 3] + 26, (0 if k < 3 else 843) + 26
        x1, y1 = xs[k % 3 + 1] - 26, (843 if k < 3 else 1686) - 26
        gd.rounded_rectangle([x0, y0, x1, y1], 60, fill=(255, 255, 255, 22 if k != 5 else 34), outline=acc + (150,), width=4)
        cx = (x0 + x1) // 2
        gd.ellipse([cx - 150, y0 + 95, cx + 150, y0 + 395], fill=acc + (46,))
    img = Image.alpha_composite(img.convert("RGBA"), glow)
    d = ImageDraw.Draw(img)
    big, small = font("Bold", 150 if lang == "th" else 128), font("SemiBold", 62)
    crown = font("Bold", 46)
    for k, (kind, th, en_small, en_big, acc) in enumerate(TILES):
        x0, y0 = xs[k % 3] + 26, (0 if k < 3 else 843) + 26
        x1 = xs[k % 3 + 1] - 26
        cx = (x0 + x1) // 2
        icon(d, kind, cx, y0 + 245, acc)
        title = th if lang == "th" else en_big
        d.text((cx, y0 + 520), title, font=big, fill=(255, 255, 255), anchor="mm")
        sub = en_small if lang == "th" else {"today": "Lessons, mark done", "calendar": "Next 14 days", "people": "Details · contacts",
                                            "alert": "Hours low · no booking", "chat": "Messages · requests", "home": "Edit everything"}[kind]
        tw = d.textlength(sub, font=small)
        pill = tuple(int(acc[i] * 0.28 + NAVY[i] * 0.72) for i in range(3))
        d.rounded_rectangle([cx - tw / 2 - 34, y0 + 668, cx + tw / 2 + 34, y0 + 760], 46, fill=pill, outline=acc, width=3)
        d.text((cx, y0 + 712), sub, font=small, fill=tuple(min(255, int(c * 0.55 + 255 * 0.45)) for c in acc), anchor="mm")
    img.convert("RGB").save(out, "JPEG", quality=88, optimize=True)
    print(out, os.path.getsize(out))


if __name__ == "__main__":
    base = os.path.join(ROOT, "assets", "images", "line")
    draw("th", os.path.join(base, "richmenu-owner.jpg"))
    draw("en", os.path.join(base, "richmenu-owner-en.jpg"))
