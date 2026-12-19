#!/usr/bin/env python3
"""DeepDistrict quick look — an emergency, read-only snapshot of the data as one HTML page.

    python tools/quicklook.py                      # reads server/data/deepdistrict.db, writes quicklook-<date>.html next to it
    python tools/quicklook.py <copy.db> [out.html] # reads any copy (e.g. a daily backup)

It opens the database READ-ONLY on a temporary copy and never writes to it, so it is safe while the server is running
or when the server will not start. Open the HTML file in any browser (no internet needed) and print it if you like.
"""
import html
import json
import shutil
import sqlite3
import sys
import tempfile
from datetime import datetime, date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def load(db_path):
    tmp = Path(tempfile.mkdtemp(prefix="dd-quicklook-"))
    try:
        for suffix in ("", "-wal", "-shm"):                 # copy all three so the newest changes are included
            src = Path(str(db_path) + suffix)
            if src.exists():
                shutil.copy2(src, tmp / ("db" + suffix))
        con = sqlite3.connect(tmp / "db")
        con.row_factory = sqlite3.Row
        cols = {}
        for r in con.execute("SELECT col, data, archived FROM records"):
            if not r["archived"]:
                cols.setdefault(r["col"], []).append(json.loads(r["data"]))
        org = {}
        try:
            row = con.execute("SELECT value FROM kv WHERE key='org'").fetchone()
            org = json.loads(row[0]) if row else {}
        except sqlite3.Error:
            pass
        last = con.execute("SELECT MAX(updated_at) FROM records").fetchone()[0] or ""
        con.close()
        return cols, org, last
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


def e(x):
    return html.escape(str(x if x is not None else ""))


def main():
    db = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "server" / "data" / "deepdistrict.db"
    if not db.exists():
        sys.exit(f"No database at {db}")
    out = Path(sys.argv[2]) if len(sys.argv) > 2 else db.parent / f"quicklook-{date.today():%Y-%m-%d}.html"
    cols, org, last = load(db)
    users = {u["id"]: u for u in cols.get("users", [])}
    sessions = cols.get("sessions", [])
    pays = cols.get("payments", [])
    no_show_counts = org.get("noShowCounts", True)

    def uname(i):
        u = users.get(i) or {}
        return (u.get("name") or "?") + (f" ({u['nick']})" if u.get("nick") else "")

    rows = []
    for en in sorted(cols.get("enrolments", []), key=lambda x: (uname(x.get("studentId")), x.get("start") or "")):
        ls = [s for s in sessions if s.get("enrolmentId") == en["id"] and s.get("status") not in ("cancelled", "rescheduled")]
        used = sum(float(s.get("hours") or 0) for s in ls if s.get("status") == "done" or (no_show_counts and s.get("status") == "noshow"))
        ahead = sorted((s for s in ls if s.get("status") == "scheduled"), key=lambda s: (s.get("date") or "", s.get("start") or ""))
        paid = sum(float(p.get("amount") or 0) for p in pays if p.get("enrolmentId") == en["id"])
        rows.append((uname(en.get("studentId")), en.get("courseCode", ""), en.get("status", ""), float(en.get("hours") or 0), used,
                     len(ahead), ahead[0]["date"] + " " + (ahead[0].get("start") or "") if ahead else "–",
                     ahead[-1]["date"] if ahead else "–", float(en.get("fee") or 0), paid))
    today = date.today().isoformat()
    upcoming = sorted((s for s in sessions if s.get("status") == "scheduled" and (s.get("date") or "") >= today),
                      key=lambda s: (s.get("date") or "", s.get("start") or ""))[:60]
    en_by = {x["id"]: x for x in cols.get("enrolments", [])}

    css = ("body{font:13px/1.45 system-ui,Segoe UI,Tahoma,sans-serif;margin:24px;color:#0f172a}h1{font-size:20px;margin:0}"
           "h2{font-size:15px;margin:22px 0 6px;border-bottom:2px solid #1e3a8a;padding-bottom:3px}table{border-collapse:collapse;width:100%}"
           "th{background:#1e3a8a;color:#fff;text-align:left;padding:4px 6px;font-weight:600}td{padding:3px 6px;border-bottom:1px solid #e2e8f0}"
           "tr:nth-child(even) td{background:#f8fafc}.n{text-align:right}.muted{color:#64748b}@media print{body{margin:8mm}}")
    h = [f"<!doctype html><meta charset='utf-8'><title>DeepDistrict quick look {today}</title><style>{css}</style>",
         f"<h1>{e(org.get('name') or 'DeepDistrict.si')} — quick look</h1>",
         f"<p class='muted'>Read-only snapshot of <code>{e(db)}</code> · made {datetime.now():%Y-%m-%d %H:%M} · last change in data {e(last[:16].replace('T', ' '))}</p>",
         "<h2>Counts</h2><table><tr>" + "".join(f"<th>{k}</th>" for k in ("people", "enrolments", "lessons", "payments", "requests")) + "</tr><tr>" +
         "".join(f"<td>{len(cols.get(k, []))}</td>" for k in ("users", "enrolments", "sessions", "payments", "requests")) + "</tr></table>",
         "<h2>Courses</h2><table><tr><th>Learner</th><th>Course</th><th>Status</th><th class=n>Package h</th><th class=n>Taught h</th>"
         "<th class=n>Booked ahead</th><th>Next lesson</th><th>Last booked</th><th class=n>Fee</th><th class=n>Paid</th></tr>"]
    for r in rows:
        h.append("<tr>" + "".join(f"<td>{e(v)}</td>" for v in r[:3]) + f"<td class=n>{r[3]:g}</td><td class=n>{r[4]:g}</td><td class=n>{r[5]}</td>"
                 f"<td>{e(r[6])}</td><td>{e(r[7])}</td><td class=n>{r[8]:,.0f}</td><td class=n>{r[9]:,.0f}</td></tr>")
    h.append("</table><h2>Next lessons</h2><table><tr><th>Date</th><th>Time</th><th class=n>h</th><th>Learner</th><th>Course</th></tr>")
    for s in upcoming:
        en = en_by.get(s.get("enrolmentId")) or {}
        h.append(f"<tr><td>{e(s.get('date'))}</td><td>{e(s.get('start'))}</td><td class=n>{float(s.get('hours') or 0):g}</td>"
                 f"<td>{e(uname(en.get('studentId')))}</td><td>{e(en.get('courseCode'))}</td></tr>")
    h.append("</table><h2>People</h2><table><tr><th>Name</th><th>Role</th><th>Phone</th><th>Email</th></tr>")
    for u in sorted(users.values(), key=lambda u: (u.get("role") or "", u.get("name") or "")):
        h.append(f"<tr><td>{e(uname(u['id']))}</td><td>{e(u.get('role'))}</td><td>{e(u.get('phone'))}</td><td>{e(u.get('email'))}</td></tr>")
    h.append("</table><p class='muted'>Contains personal data — keep this file private (PDPA).</p>")
    out.write_text("\n".join(h), encoding="utf-8")
    print("Quick look written:", out)


if __name__ == "__main__":
    main()
