#!/usr/bin/env python3
"""Find every DeepDistrict database on this computer and show which one is the newest — READ ONLY.

    python find_data.py                 search the usual places (Downloads, Desktop, Documents, OneDrive, safe copies)
    python find_data.py D:\\ E:\\ ...     also search these folders
    python find_data.py --export-missing   also write a records file with what other copies have and the newest lacks

For every database it reports: where it is, the program version of that folder, when it last changed (from the
records themselves), how many learners / enrolments / lessons / payments it holds, the admin accounts, and the last
few things done. Nothing is changed anywhere: databases are opened read-only.

--export-missing writes  deepdistrict-missing-records.json  next to this script: records (by id) that exist in an
older copy but NOT in the newest one. Add them to the newest with  tools/add_records.py  (backup first, add only).
Records that exist in both but differ are listed as "different" — those are never merged automatically.
"""
import json
import os
import sqlite3
import sys
from datetime import datetime
from pathlib import Path

COLS = ("users", "enrolments", "sessions", "payments", "requests")
SKIP = {"appdata", "node_modules", ".git", "$recycle.bin", "windows", "program files", "program files (x86)", "programdata",
        "__pycache__", ".cache", "library"}


def candidates(roots):
    seen = set()
    for root in roots:
        root = Path(root)
        if not root.is_dir():
            continue
        for dirpath, dirnames, filenames in os.walk(root):
            dirnames[:] = [d for d in dirnames if d.lower() not in SKIP and not d.startswith(".")]
            if dirpath.count(os.sep) - str(root).count(os.sep) > 7:
                dirnames[:] = []
            for f in filenames:
                fl = f.lower()
                if fl.endswith(".db") and ("deepdistrict" in fl or "before-add" in fl or fl.startswith("deepdistrict-")):
                    p = (Path(dirpath) / f).resolve()
                    if p.resolve() not in seen:
                        seen.add(p.resolve())
                        yield p


def read_db(p):
    con = sqlite3.connect(f"file:{p.as_posix()}?mode=ro", uri=True)
    con.row_factory = sqlite3.Row
    try:
        tabs = {r[0] for r in con.execute("SELECT name FROM sqlite_master WHERE type='table'")}
        if "records" not in tabs:
            return None
        rows = con.execute("SELECT col, id, data, updated_at, archived FROM records").fetchall()
        live = [r for r in rows if not r["archived"]]
        count = {c: 0 for c in COLS}
        students = []
        admins = []
        for r in live:
            if r["col"] in count:
                count[r["col"]] += 1
            if r["col"] == "users":
                d = json.loads(r["data"])
                if d.get("role") == "student" and not d.get("example"):
                    students.append(d.get("nick") or d.get("name") or "")
                if d.get("role") == "admin":
                    admins.append(f'{d.get("name", "")} <{d.get("email", "")}>')
        last = max((r["updated_at"] or "" for r in rows), default="")
        audit = []
        if "audit" in tabs:
            audit = [f'{a["at"][:16]} {a["user_name"] or ""}: {a["text"]}' for a in con.execute("SELECT at, user_name, text FROM audit ORDER BY at DESC LIMIT 4")]
        return {"rows": {(r["col"], r["id"]): (r["data"], r["archived"]) for r in rows}, "count": count, "students": students,
                "admins": admins, "last": last, "audit": audit}
    finally:
        con.close()


def version_of(p):
    # server/data/deepdistrict.db -> <folder>/VERSION ; backups -> two more levels
    for up in (p.parent.parent.parent, p.parent.parent.parent.parent):
        v = up / "VERSION"
        if v.is_file():
            return v.read_text(encoding="utf-8").strip(), up
    return "", None


def kind_of(p):
    s = str(p).replace("\\", "/").lower()
    if s.endswith("/server/data/deepdistrict.db"):
        return "LIVE (used by the program in this folder)"
    if "/backups/" in s or "/deepdistrict backups/" in s:
        return "backup copy"
    if "safe-copies" in s:
        return "safe copy"
    return "copy"


def default_roots(here=None):
    home = Path.home()
    return [home / "Downloads", home / "Desktop", home / "Documents", home / "OneDrive", home / "DeepDistrict Backups", home / "deepdistrict-safe-copies",
            home / "DeepDistrict", home] + ([here] if here else [])   # home last: catches folders kept anywhere else (AppData is skipped)


def scan(roots):
    """every DeepDistrict database under these folders, newest data first (read only)"""
    found = []
    for p in candidates(roots):
        try:
            info = read_db(p)
        except sqlite3.Error as e:
            print(f"(could not read {p}: {e})")
            continue
        if not info:
            continue
        ver, folder = version_of(p)
        mtime = max([p.stat().st_mtime] + [q.stat().st_mtime for q in [Path(str(p) + "-wal")] if q.exists()])
        found.append(dict(info, path=p, version=ver, folder=folder, kind=kind_of(p), mtime=datetime.fromtimestamp(mtime).strftime("%Y-%m-%d %H:%M")))
    # copies with real learners come first (a fresh, empty program folder must never be taken for the real data), then newest
    # and when two copies hold the same newest data (a backup of the live folder), the live program folder wins
    found.sort(key=lambda x: (len(x["students"]) > 0, x["last"], x["kind"].startswith("LIVE"), x["mtime"]), reverse=True)
    return found


def missing_from_newest(found):
    """records (in use) that other copies have and the newest does not; and records edited differently elsewhere"""
    base = found[0]["rows"]
    missing, differ = {}, []
    for f in found[1:]:
        for (col, rid), val in f["rows"].items():
            if col not in COLS:
                continue
            if (col, rid) not in base:
                if not val[1]:
                    missing.setdefault((col, rid), (json.loads(val[0]), str(f["path"])))
            elif base[(col, rid)][0] != val[0] and f["kind"].startswith("LIVE"):
                differ.append((col, rid, str(f["path"])))
    return consistent(missing, base), differ


def consistent(missing, base_rows):
    """drop records whose learner / enrolment is in neither the newest data nor the other missing records"""
    have = lambda c: {rid for (col, rid) in base_rows if col == c} | {rid for (col, rid) in missing if col == c}
    users, keep = have("users"), dict(missing)
    for (col, rid), m in list(keep.items()):
        if col == "enrolments" and m[0].get("studentId") not in users:
            del keep[(col, rid)]
    enrs = {rid for (col, rid) in base_rows if col == "enrolments"} | {rid for (col, rid) in keep if col == "enrolments"}
    for (col, rid), m in list(keep.items()):
        if col in ("sessions", "payments", "requests") and m[0].get("enrolmentId") and m[0].get("enrolmentId") not in enrs:
            del keep[(col, rid)]
    return keep


def missing_file(missing, dest):
    rec = {"id": f"missing-{datetime.now():%Y%m%d-%H%M}", "title": {"en": "Records from older copies", "th": "ข้อมูลจากสำเนาเก่า"}}
    for c in COLS:
        rec[c] = [m[0] for (col, _), m in sorted(missing.items()) if col == c]
    Path(dest).write_text(json.dumps(rec, ensure_ascii=False, indent=1), encoding="utf-8")
    return dest


def main():
    here = Path(__file__).resolve().parent
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    roots = args or default_roots(here)
    found = scan(roots)
    if not found:
        print("No DeepDistrict database found in:", ", ".join(str(r) for r in roots))
        print("Give the folder to search, e.g.:  python find_data.py D:\\")
        return
    out = []
    say = lambda t="": (print(t), out.append(t))
    say(f"DeepDistrict data found on this computer — {len(found)} database(s), newest first   ({datetime.now():%Y-%m-%d %H:%M})")
    say("=" * 100)
    for i, f in enumerate(found, 1):
        c = f["count"]
        say(f"{'★ NEWEST' if i == 1 else f'#{i}'}  {f['kind']}")
        say(f"   file:          {f['path']}")
        say(f"   program:       {f['version'] or '–'}   {f['folder'] or ''}")
        say(f"   last change:   {f['last'][:16].replace('T', ' ') or '–'} (in the data)   file saved {f['mtime']}")
        say(f"   holds:         {len(f['students'])} learners · {c['enrolments']} enrolments · {c['sessions']} lessons · {c['payments']} payments")
        say(f"   learners:      {', '.join(f['students'][:12]) or '–'}")
        say(f"   admin sign-in: {'; '.join(f['admins']) or '–'}")
        for a in f["audit"][:3]:
            say(f"   recent:        {a}")
        say("-" * 100)
    newest = found[0]
    live = [f for f in found if f["kind"].startswith("LIVE")]
    say("")
    say("RESULT")
    say(f"  Newest data: {newest['path']}")
    if not newest["kind"].startswith("LIVE"):
        say("  ! The newest data is a backup/copy, not the one a program folder uses. Ask before using it — it can be restored.")
    elif newest["folder"]:
        say(f"  Use this program folder: {newest['folder']}   (start.bat there)")
    if len(live) > 1:
        say(f"  {len(live)} program folders have their own data. Keep using the newest one; update it to the latest version")
        say("  with DeepDistrict-Update.bat (it keeps server\\data). Do not delete the others until you have checked below.")

    missing, differ = missing_from_newest(found)
    say("")
    if not missing and not differ:
        say("  ✓ The newest data already contains everything found in the other copies.")
    else:
        if missing:
            byc = {}
            for (col, rid) in missing:
                byc[col] = byc.get(col, 0) + 1
            say("  Records in OTHER copies that the newest does not have: " + ", ".join(f"{v} {k}" for k, v in byc.items()))
            names = sorted({m[0].get("name", "") for (col, _), m in missing.items() if col == "users"})
            if names:
                say("    people: " + ", ".join(n for n in names if n))
            if "--export-missing" in sys.argv:
                dest = missing_file(missing, here / "deepdistrict-missing-records.json")
                say(f"    written: {dest}")
                say("    add them to the newest data (backup first, add only):")
                say(f"      cd \"{newest['folder'] or '<program folder>'}\"  then  python tools\\add_records.py \"{dest}\"")
            else:
                say("    run again with  --export-missing  to make a file you can add (add only, backup first).")
        if differ:
            say(f"  {len(differ)} record(s) exist in another program folder with different content (edited there).")
            say("    These are never merged automatically — check them in that folder's back office if needed.")
    rep = here / "DeepDistrict-data-report.txt"
    rep.write_text("\n".join(out) + "\n", encoding="utf-8")
    print(f"\nReport saved: {rep}")


if __name__ == "__main__":
    main()
