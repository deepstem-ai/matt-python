"""A small Excel (.xlsx) writer — standard library only.

    write(path_or_file, [("Sheet name", [header, row, row, ...]), ...])

Numbers stay numbers; text is stored inline (no shared-strings table); nested values (lists, objects) are written as
JSON text. The header row is bold and frozen, with an auto filter, so the file opens ready to sort and filter in
Excel, Google Sheets, LibreOffice or Numbers.
"""
import json
import re
import zipfile
from xml.sax.saxutils import escape

_BAD = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f]")   # characters XML does not allow


def _col(n):
    s = ""
    n += 1
    while n:
        n, r = divmod(n - 1, 26)
        s = chr(65 + r) + s
    return s


def _cell(ref, v, bold=False):
    st = ' s="1"' if bold else ""
    if isinstance(v, bool):
        v = "TRUE" if v else "FALSE"
    if isinstance(v, (int, float)):
        return f'<c r="{ref}"{st}><v>{v}</v></c>'
    if v is None or v == "":
        return ""
    if not isinstance(v, str):
        v = json.dumps(v, ensure_ascii=False)
    v = _BAD.sub("", v)[:32000]          # Excel's limit per cell is 32,767 characters
    return f'<c r="{ref}" t="inlineStr"{st}><is><t xml:space="preserve">{escape(v)}</t></is></c>'


def _sheet(rows):
    out = ['<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
           '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">',
           '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>',
           "<sheetData>"]
    width = max((len(r) for r in rows), default=0)
    for i, row in enumerate(rows):
        cells = "".join(_cell(f"{_col(j)}{i + 1}", v, bold=(i == 0)) for j, v in enumerate(row))
        out.append(f'<row r="{i + 1}">{cells}</row>')
    out.append("</sheetData>")
    if rows and width:
        out.append(f'<autoFilter ref="A1:{_col(width - 1)}{len(rows)}"/>')
    out.append("</worksheet>")
    return "".join(out)


def _name(s, used):
    s = re.sub(r"[\[\]:*?/\\]", " ", str(s))[:31] or "Sheet"
    base, n = s, 2
    while s.lower() in used:
        s = f"{base[:28]} {n}"
        n += 1
    used.add(s.lower())
    return s


def write(target, sheets):
    used = set()
    sheets = [(_name(n, used), rows) for n, rows in sheets]
    with zipfile.ZipFile(target, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("[Content_Types].xml",
                   '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
                   '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
                   '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
                   '<Default Extension="xml" ContentType="application/xml"/>'
                   '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
                   '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'
                   + "".join(f'<Override PartName="/xl/worksheets/sheet{i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' for i in range(len(sheets)))
                   + "</Types>")
        z.writestr("_rels/.rels",
                   '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
                   '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
                   '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>'
                   "</Relationships>")
        z.writestr("xl/workbook.xml",
                   '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
                   '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>'
                   + "".join(f'<sheet name="{escape(n)}" sheetId="{i + 1}" r:id="rId{i + 1}"/>' for i, (n, _) in enumerate(sheets))
                   + "</sheets></workbook>")
        z.writestr("xl/_rels/workbook.xml.rels",
                   '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
                   '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
                   + "".join(f'<Relationship Id="rId{i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet{i + 1}.xml"/>' for i in range(len(sheets)))
                   + f'<Relationship Id="rId{len(sheets) + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>'
                   "</Relationships>")
        z.writestr("xl/styles.xml",
                   '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
                   '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
                   '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>'
                   '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>'
                   '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>'
                   '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
                   '<cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>'
                   "</styleSheet>")
        for i, (_, rows) in enumerate(sheets):
            z.writestr(f"xl/worksheets/sheet{i + 1}.xml", _sheet(rows))


def table(records, first=("id",)):
    """records (list of dicts) -> [header, rows...]; columns ordered: `first`, then by how often they are filled"""
    seen = {}
    for r in records:
        for k, v in r.items():
            if v not in (None, "", [], {}):
                seen[k] = seen.get(k, 0) + 1
    first = list(dict.fromkeys(first))
    cols = [c for c in first if c in seen] + sorted((k for k in seen if k not in first), key=lambda k: (-seen[k], k))
    return [cols or ["id"]] + [[r.get(c) for c in cols] for r in records]
