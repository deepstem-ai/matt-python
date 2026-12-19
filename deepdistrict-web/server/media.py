"""Pictures, tables, charts and diagrams inside exam items (AI packs and the item bank).

An item (or a shared passage in a pack) may carry "media": a list of up to 4 entries:
  {"type": "table", "caption", "header": [...], "rows": [[...], ...]}            plain text cells
  {"type": "chart", "chart": "bar" | "line" | "pie" | "scatter", "title", "labels": [...],
   "series": [{"name", "values": [...]}], "xAxis", "yAxis"}                    drawn by our own SVG code in the browser
  {"type": "diagram", "svg": "<svg ...>", "alt"}                                 sanitised here, shown only as <img src="data:...">
  {"type": "image", "alt", "imagePrompt", "file": "fig1.png", "src": "<hash>.png"}  a file staff attach (png / jpg / webp)

Rules kept here:
  * SVG: strict allow-list of elements and presentation attributes; no script, style, foreignObject, event
    handlers, links or url() other than a local #id. At most 150 KB.
  * images: checked by their first bytes (not the file name), at most 2 MB each, stored once under their content hash in
    <data dir>/exam_media (never committed, never in a release zip), served only to signed-in users.
  * zip packs (pack.json + images/...): at most 25 MB, entries with unsafe paths refuse the whole zip; nothing is ever
    extracted to disk by its own name.
  * nothing here changes or removes an existing file or record.
"""

import base64
import hashlib
import io
import os
import re
import secrets
import time
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

DATA_DIR = Path(os.environ.get("DD_DATA_DIR", Path(__file__).resolve().parent / "data"))
MEDIA_DIR = DATA_DIR / "exam_media"
TMP_DIR = MEDIA_DIR / "uploads"

MAX_MEDIA = 4
SVG_MAX = 150 * 1024
IMAGE_MAX = 2 * 1024 * 1024
ZIP_MAX = 25 * 1024 * 1024
ZIP_ENTRIES = 200
BACKUP_MAX = 40 * 1024 * 1024          # files larger in total are listed in a backup, not copied into it
NAME_RE = re.compile(r"^[0-9a-f]{24}\.(png|jpg|webp)$")
TYPES = ("table", "chart", "diagram", "image")
CHARTS = ("bar", "line", "pie", "scatter")
CEFR = ("Pre-A1", "A1", "A2", "A2+", "B1", "B1+", "B2", "C1", "C2")
_CEFR_KEY = {c.lower().replace("-", ""): c for c in CEFR}


class MediaError(ValueError):
    pass


def _s(v, n):
    return str(v if v is not None else "").strip()[:n]


def cefr(v):
    """'b1', 'B1', 'pre-a1' → the canonical label; anything else → ''."""
    return _CEFR_KEY.get(str(v or "").strip().lower().replace("-", "").replace(" ", ""), "")


def slug(v, n=48):
    return re.sub(r"[^a-z0-9\-]+", "-", str(v or "").strip().lower()).strip("-")[:n]


# ---------------------------------------------------------------- SVG
SVG_NS = "http://www.w3.org/2000/svg"
SVG_TAGS = {"svg", "g", "path", "rect", "circle", "ellipse", "line", "polyline", "polygon", "text", "tspan", "defs", "marker", "title", "desc"}
SVG_ATTRS = {"viewBox", "width", "height", "x", "y", "x1", "y1", "x2", "y2", "cx", "cy", "r", "rx", "ry", "d", "points", "fill", "stroke",
             "stroke-width", "stroke-dasharray", "stroke-linecap", "stroke-linejoin", "stroke-miterlimit", "opacity", "fill-opacity", "stroke-opacity",
             "fill-rule", "transform", "font-size", "font-family", "font-weight", "font-style", "text-anchor", "dominant-baseline", "id",
             "marker-start", "marker-mid", "marker-end", "markerWidth", "markerHeight", "refX", "refY", "orient", "markerUnits", "dx", "dy",
             "preserveAspectRatio", "role", "aria-label", "letter-spacing", "text-decoration", "vector-effect"}
_URL_OK = re.compile(r"^url\(\s*#[A-Za-z_][\w\-.]*\s*\)$")
_BAD_VALUE = re.compile(r"javascript:|data:|expression\(|@import|<|&#|\\", re.I)


def _local(tag):
    if not isinstance(tag, str):
        return None, None                       # comments / processing instructions
    if tag.startswith("{"):
        ns, _, name = tag[1:].partition("}")
        return ns, name
    return "", tag


def sanitize_svg(text):
    """Return (clean svg text, removed: list of what was taken out). Raises MediaError when it cannot be used at all."""
    text = str(text or "").strip()
    if not text:
        raise MediaError("the drawing is empty")
    if len(text.encode("utf-8")) > SVG_MAX:
        raise MediaError(f"the drawing is larger than {SVG_MAX // 1024} KB")
    if re.search(r"<!DOCTYPE|<!ENTITY", text, re.I):
        raise MediaError("the drawing may not contain a DOCTYPE or ENTITY declaration")
    text = re.sub(r"^<\?xml[^>]*\?>\s*", "", text)
    try:
        root = ET.fromstring(text)
    except ET.ParseError as e:
        raise MediaError(f"the drawing is not valid SVG/XML ({e})")
    ns, name = _local(root.tag)
    if name != "svg" or ns not in ("", SVG_NS):
        raise MediaError("the drawing must start with <svg>")
    removed = []

    def copy(src):
        ns, name = _local(src.tag)
        if name is None:
            return None
        if ns not in ("", SVG_NS) or name not in SVG_TAGS:
            removed.append(name if ns in ("", SVG_NS) else f"{name} ({ns})")
            return None
        el = ET.Element(name)
        for k, v in src.attrib.items():
            ans, an = _local(k)
            v = str(v)
            if ans or an not in SVG_ATTRS:
                removed.append(f"{an}=" if not ans else f"{an}= ({ans})")
                continue
            low = v.strip()
            if "url(" in low.lower():
                if not _URL_OK.match(low):
                    removed.append(f"{an}=url(…)")
                    continue
            elif _BAD_VALUE.search(low):
                removed.append(f"{an}=…")
                continue
            el.set(an, v[:4000])
        el.text = src.text
        for ch in src:
            c = copy(ch)
            if c is not None:
                el.append(c)
                c.tail = ch.tail
            elif ch.tail:                          # keep text that followed a removed element
                if len(el):
                    el[-1].tail = (el[-1].tail or "") + ch.tail
                else:
                    el.text = (el.text or "") + ch.tail
        return el

    out = copy(root)
    if not (out.get("viewBox") or (out.get("width") and out.get("height"))):
        raise MediaError("the drawing needs a viewBox (e.g. viewBox=\"0 0 400 300\")")
    out.set("xmlns", SVG_NS)
    vb = (out.get("viewBox") or "").replace(",", " ").split()
    if len(vb) == 4 and not (out.get("width") and out.get("height")):   # an intrinsic size, so <img> shows it at its drawn size
        try:
            w, h = float(vb[2]), float(vb[3])
            if w > 0 and h > 0:
                out.set("width", f"{w:g}")
                out.set("height", f"{h:g}")
        except ValueError:
            pass
    svg = ET.tostring(out, encoding="unicode")
    return svg, sorted(set(removed))


# ---------------------------------------------------------------- tables and charts
def _cell(v, n=120):
    if isinstance(v, bool) or v is None:
        return _s(v if v is not None else "", n)
    if isinstance(v, (int, float, str)):
        return _s(v, n)
    raise MediaError("table cells must be plain text or numbers")


def clean_table(m):
    probs = []
    header = m.get("header")
    rows_in = m.get("rows") if isinstance(m.get("rows"), list) else []
    if not isinstance(header, list) and rows_in and isinstance(rows_in[0], list):     # the older {"rows": [[header], ...]} shape
        header, rows_in = rows_in[0], rows_in[1:]
    header = [_cell(h, 80) for h in (header or [])][:10]
    rows = []
    for r in rows_in[:30]:
        if not isinstance(r, list):
            raise MediaError("each table row must be a list of cells")
        rows.append([_cell(c) for c in r][:10])
    if not header:
        probs.append("table: header row missing")
    if not rows:
        probs.append("table: no rows")
    if header and any(len(r) != len(header) for r in rows):
        probs.append(f"table: every row needs {len(header)} cells (as many as the header)")
        rows = [(r + [""] * len(header))[:len(header)] for r in rows]
    if len(rows_in) > 30:
        probs.append("table: at most 30 rows")
    return {"type": "table", "caption": _s(m.get("caption") or m.get("title"), 200), "header": header, "rows": rows}, probs


def _num(v):
    if isinstance(v, bool):
        raise MediaError("chart values must be numbers")
    if isinstance(v, (int, float)):
        if v != v or v in (float("inf"), float("-inf")):
            raise MediaError("chart values must be finite numbers")
        return v
    if isinstance(v, str) and re.fullmatch(r"-?\d+(\.\d+)?", v.strip()):
        return float(v) if "." in v else int(v)
    raise MediaError("chart values must be numbers")


def clean_chart(m):
    probs = []
    kind = m.get("chart") or m.get("kind")
    if kind not in CHARTS:
        raise MediaError('chart: "chart" must be bar, line, pie or scatter')
    labels = [_s(x, 40) for x in (m.get("labels") or [])][:24] if kind != "scatter" else []
    series = []
    for s in (m.get("series") or [])[:6]:
        if not isinstance(s, dict):
            raise MediaError("chart: each series is {\"name\", \"values\"}")
        vals = s.get("values") if isinstance(s.get("values"), list) else []
        if kind == "scatter":
            pts = []
            for p in vals[:200]:
                if not (isinstance(p, list) and len(p) == 2):
                    raise MediaError("scatter chart: values are [x, y] pairs")
                pts.append([_num(p[0]), _num(p[1])])
            vals = pts
        else:
            vals = [_num(v) for v in vals[:24]]
        series.append({"name": _s(s.get("name"), 60), "values": vals})
    if not series or not any(s["values"] for s in series):
        probs.append("chart: no data (series[].values)")
    if kind != "scatter":
        if not labels:
            probs.append("chart: labels missing")
        for s in series:
            if len(s["values"]) != len(labels):
                probs.append(f"chart: series '{s['name'] or '?'}' has {len(s['values'])} values for {len(labels)} labels")
    if kind == "pie":
        if len(series) != 1:
            probs.append("pie chart: exactly one series")
        if any(v < 0 for s in series for v in s["values"]):
            probs.append("pie chart: values cannot be negative")
    title = _s(m.get("title") or m.get("caption"), 160)
    if not title:
        probs.append("chart: title missing")
    return {"type": "chart", "chart": kind, "title": title, "labels": labels, "series": series,
            "xAxis": _s(m.get("xAxis"), 60), "yAxis": _s(m.get("yAxis"), 60), "unit": _s(m.get("unit"), 20)}, probs


def file_name(v):
    """The pack's own name for a picture ('images/fig1.png' → 'fig1.png'); '' when unusable."""
    v = str(v or "").replace("\\", "/").split("/")[-1].strip()
    return v[:80] if re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9._\- ]{0,79}", v) and "." in v else ""


def clean_one(m, files=None):
    if not isinstance(m, dict) or m.get("type") not in TYPES:
        raise MediaError('each media entry needs "type": table, chart, diagram or image')
    t = m["type"]
    if t == "table":
        out, probs = clean_table(m)
    elif t == "chart":
        out, probs = clean_chart(m)
    elif t == "diagram":
        svg, _removed = sanitize_svg(m.get("svg"))
        out = {"type": "diagram", "svg": svg, "alt": _s(m.get("alt"), 400)}
        probs = [] if out["alt"] else ["diagram: describe it in \"alt\" (for screen readers and the answer check)"]
    else:
        fname = file_name(m.get("file"))
        src = str(m.get("src") or "")
        if files and fname in files:
            src = files[fname]
        src = src if NAME_RE.match(src) else ""
        out = {"type": "image", "alt": _s(m.get("alt"), 400), "imagePrompt": _s(m.get("imagePrompt"), 1200), "file": fname, "src": src}
        probs = []
        if not out["alt"]:
            probs.append("picture: describe it in \"alt\"")
        if not src or not (MEDIA_DIR / src).is_file():
            out["src"] = src if src and (MEDIA_DIR / src).is_file() else ""
            probs.append(f"picture '{fname or '?'}' is not attached yet — attach the file in the import preview")
    if m.get("id"):
        out["id"] = slug(m["id"], 30)
    if t != "table" and m.get("caption"):
        out["caption"] = _s(m["caption"], 200)
    return out, probs


def clean_list(v, files=None):
    """Item media → (list, problems). Bad entries raise MediaError (the item is refused with the reason)."""
    if v in (None, "", []):
        return [], []
    if isinstance(v, dict):
        v = [v]
    if not isinstance(v, list):
        raise MediaError('"media" must be a list')
    out, probs = [], []
    if len(v) > MAX_MEDIA:
        probs.append(f"at most {MAX_MEDIA} tables / charts / pictures per item")
    for m in v[:MAX_MEDIA]:
        c, p = clean_one(m, files)
        out.append(c)
        probs += p
    return out, probs


def public(lst, review=False):
    """What a learner's browser gets: no image prompts; pictures by their stored name only."""
    out = []
    for m in lst or []:
        m = dict(m)
        if not review:
            m.pop("imagePrompt", None)
        out.append(m)
    return out


def inline(lst):
    """For PDFs: pictures become data URLs (the PDF is drawn in the browser from one payload)."""
    out = []
    for m in lst or []:
        m = dict(m)
        if m.get("type") == "image" and m.get("src"):
            m["data"] = data_url(m["src"]) or ""
        m.pop("imagePrompt", None)
        out.append(m)
    return out


# ---------------------------------------------------------------- image files
def sniff(raw):
    if raw[:8] == b"\x89PNG\r\n\x1a\n":
        return "png"
    if raw[:3] == b"\xff\xd8\xff":
        return "jpg"
    if raw[:4] == b"RIFF" and raw[8:12] == b"WEBP":
        return "webp"
    return None


MIME = {"png": "image/png", "jpg": "image/jpeg", "webp": "image/webp"}


def store_image(raw):
    """Check and store one picture; returns its stored name. The same bytes are stored once."""
    if not isinstance(raw, (bytes, bytearray)) or not raw:
        raise MediaError("empty file")
    if len(raw) > IMAGE_MAX:
        raise MediaError(f"the picture is larger than {IMAGE_MAX // (1024 * 1024)} MB — make it smaller first")
    ext = sniff(raw)
    if not ext:
        raise MediaError("only PNG, JPEG or WebP pictures (the file content is not one of these)")
    name = hashlib.sha256(raw).hexdigest()[:24] + "." + ext
    MEDIA_DIR.mkdir(parents=True, exist_ok=True)
    target = MEDIA_DIR / name
    if not target.exists():
        tmp = MEDIA_DIR / f".{name}.{secrets.token_hex(4)}.tmp"
        tmp.write_bytes(bytes(raw))
        os.replace(tmp, target)
    return name


def store_b64(data):
    s = str(data or "")
    if s.startswith("data:"):
        s = s.split(",", 1)[-1]
    if len(s) > IMAGE_MAX * 4 // 3 + 16:
        raise MediaError(f"the picture is larger than {IMAGE_MAX // (1024 * 1024)} MB — make it smaller first")
    try:
        raw = base64.b64decode(s, validate=True)
    except (ValueError, TypeError):
        raise MediaError("the file could not be read")
    return store_image(raw)


def read(name):
    if not NAME_RE.match(str(name or "")):
        return None
    f = MEDIA_DIR / name
    return f.read_bytes() if f.is_file() else None


def data_url(name):
    raw = read(name)
    if raw is None:
        return None
    return f"data:{MIME[name.rsplit('.', 1)[1]]};base64," + base64.b64encode(raw).decode()


# ---------------------------------------------------------------- zip packs
def _unsafe(name):
    n = name.replace("\\", "/")
    return (n.startswith("/") or re.match(r"^[A-Za-z]:", n) is not None or any(p == ".." for p in n.split("/")) or "\x00" in n)


def read_zip(raw):
    """A .zip with pack.json and images/… → {"pack": dict, "files": {name: stored}, "skipped": [...]}. Raises MediaError."""
    import json
    if len(raw) > ZIP_MAX:
        raise MediaError(f"the zip is larger than {ZIP_MAX // (1024 * 1024)} MB")
    try:
        z = zipfile.ZipFile(io.BytesIO(raw))
    except zipfile.BadZipFile:
        raise MediaError("not a zip file")
    infos = z.infolist()
    if len(infos) > ZIP_ENTRIES:
        raise MediaError(f"at most {ZIP_ENTRIES} files in the zip")
    bad = [i.filename for i in infos if _unsafe(i.filename)]
    if bad:
        raise MediaError("unsafe file paths in the zip (refused): " + ", ".join(bad[:5]))
    if sum(i.file_size for i in infos) > ZIP_MAX:
        raise MediaError(f"the zip unpacks to more than {ZIP_MAX // (1024 * 1024)} MB")
    pack_info = None
    for i in infos:
        n = i.filename.replace("\\", "/")
        if n.lower().endswith(".json") and "/" not in n.strip("/") and not n.startswith("__MACOSX"):
            if pack_info is None or n.lower() == "pack.json":
                pack_info = i
    if not pack_info:
        raise MediaError("pack.json is missing at the top of the zip")
    total = 0

    def take(info, cap):
        nonlocal total
        with z.open(info) as f:
            data = f.read(cap + 1)
        if len(data) > cap:
            raise MediaError(f"{info.filename}: too large")
        total += len(data)
        if total > ZIP_MAX:
            raise MediaError(f"the zip unpacks to more than {ZIP_MAX // (1024 * 1024)} MB")
        return data

    try:
        pack = json.loads(take(pack_info, 3 * 1024 * 1024).decode("utf-8-sig"))
    except (ValueError, UnicodeDecodeError) as e:
        raise MediaError(f"pack.json is not valid JSON ({e})")
    files, skipped = {}, []
    for i in infos:
        n = i.filename.replace("\\", "/")
        if i.is_dir() or i is pack_info or n.startswith("__MACOSX") or "/." in "/" + n:
            continue
        base = file_name(n)
        if not base or not re.search(r"\.(png|jpe?g|webp)$", base, re.I):
            skipped.append(n)
            continue
        try:
            files[base] = store_image(take(i, IMAGE_MAX + 1))
        except MediaError as e:
            skipped.append(f"{n}: {e}")
    return {"pack": pack, "files": files, "skipped": skipped}


# ---------------------------------------------------------------- uploads in pieces (keeps every request under the server's body limit)
def chunk(owner, upload, index, total, data):
    """Append one base64 piece of a zip; on the last piece read the zip. Returns None until then."""
    if not re.fullmatch(r"[a-f0-9]{16,32}", str(upload or "")):
        raise MediaError("bad upload id")
    try:
        index, total = int(index), int(total)
    except (TypeError, ValueError):
        raise MediaError("bad upload piece")
    if not (0 <= index < total <= 64):
        raise MediaError("bad upload piece")
    TMP_DIR.mkdir(parents=True, exist_ok=True)
    for old in TMP_DIR.glob("*.part"):                 # pieces left from an upload that was given up over an hour ago
        try:
            if old.stat().st_mtime < time.time() - 3600:
                old.unlink()
        except OSError:
            pass
    f = TMP_DIR / f"{slug(owner, 40) or 'x'}-{upload}.part"
    try:
        raw = base64.b64decode(str(data or ""), validate=True)
    except (ValueError, TypeError):
        raise MediaError("the file could not be read")
    if index == 0:
        f.write_bytes(raw)
    else:
        if not f.exists():
            raise MediaError("upload expired — try again")
        if f.stat().st_size + len(raw) > ZIP_MAX:
            f.unlink()
            raise MediaError(f"the zip is larger than {ZIP_MAX // (1024 * 1024)} MB")
        with open(f, "ab") as fh:
            fh.write(raw)
    if index < total - 1:
        return None
    try:
        return read_zip(f.read_bytes())
    finally:
        try:
            f.unlink()
        except OSError:
            pass


# ---------------------------------------------------------------- backup / restore (files only; never deletes one)
def backup():
    names = sorted(p.name for p in MEDIA_DIR.glob("*") if NAME_RE.match(p.name)) if MEDIA_DIR.is_dir() else []
    size = sum((MEDIA_DIR / n).stat().st_size for n in names)
    if size > BACKUP_MAX:
        return {"examMediaNames": names, "examMediaSkipped": True}
    return {"examMedia": {n: base64.b64encode((MEDIA_DIR / n).read_bytes()).decode() for n in names}}


def restore(body):
    n = 0
    for name, b64 in (body.get("examMedia") or {}).items() if isinstance(body.get("examMedia"), dict) else []:
        if not NAME_RE.match(str(name)) or (MEDIA_DIR / name).exists():
            continue
        try:
            raw = base64.b64decode(str(b64), validate=True)
            if hashlib.sha256(raw).hexdigest()[:24] != name[:24]:
                continue
            if store_image(raw) == name:
                n += 1
        except (ValueError, MediaError):
            continue
    return n
