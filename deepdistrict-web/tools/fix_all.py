#!/usr/bin/env python3
"""DeepDistrict — check and fix everything in one go, keeping every bit of the real data.

Normally run from the kit's menu (DeepDistrict.bat → "Update / repair"). The new program is the kit's
_files/deepdistrict-web folder (or a deepdistrict-web-v*.zip next to this file). It:

  1. finds every DeepDistrict database on this computer and shows which one has the NEWEST data;
  2. copies that program folder's server/data to  deepdistrict-data-backup-<time>  (copy only);
  3. updates that program folder to the newest release in this folder — server/data is never touched, and the
     database file is checked byte for byte afterwards;
  4. if older copies hold records the newest data lacks, adds them (add only, backup first, asks you);
  5. lets you set a new password if you forgot it (backup first, asks you);
  6. starts DeepDistrict.

Nothing is deleted. Every step that changes something asks first (or use --yes for the update step only).
"""
import hashlib
import json
import os
import re
import shutil
import socket
import subprocess
import sys
import tempfile
import time
import zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
KIT = HERE.parent if HERE.name == "_files" else None          # running from the one-folder kit
BASE = KIT.parent if KIT else HERE                            # where helper files go (normally Downloads)
BACKUPS = Path.home() / "DeepDistrict Backups"               # every copy, in one place outside the program folder
sys.path.insert(0, str(HERE))
import find_data  # noqa: E402

YES = "--yes" in sys.argv
BACKUP_ONLY = "--backup" in sys.argv   # menu 6: a checked copy of the data right now
QUICK = "--start" in sys.argv     # menu 1: bring the program up to this kit's version if needed (data untouched), then start
ROOTS = [a for a in sys.argv[1:] if not a.startswith("--")]


def ask(q, default=False):
    if YES and default:
        return True
    a = input(q + (" (Y/n) " if default else " (y/N) ")).strip().lower()
    return default if a == "" else a in ("y", "yes")


def sha(p):
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""):
            h.update(b)
    return h.hexdigest()


def newest_zip():
    """the new program: the kit's extracted folder (_files/deepdistrict-web) or the newest deepdistrict-web-v*.zip here"""
    d = HERE / "deepdistrict-web"
    if (d / "server" / "app.py").exists() and (d / "VERSION").exists() and not (d / "server" / "data").exists():
        return d
    rx = re.compile(r"^deepdistrict-web-v(\d+)\.(\d+)r(\d+)(?:\.(\d+))?\.zip$")       # small fixes: ...r55.2.zip
    zs = [(tuple(int(g or 0) for g in rx.match(p.name).groups()), p) for p in HERE.iterdir() if p.is_file() and rx.match(p.name)]
    return max(zs)[1] if zs else None


def backup(target, why):
    """A checked copy of <target>/server/data/deepdistrict.db in DeepDistrict Backups (read only on the original;
    works while DeepDistrict is open). Returns the copy's path."""
    import sqlite3
    db = target / "server" / "data" / "deepdistrict.db"
    BACKUPS.mkdir(parents=True, exist_ok=True)
    dest = BACKUPS / f"{why}-deepdistrict-{time.strftime('%Y-%m-%d-%H%M%S')}.db"
    tmp = dest.with_name("." + dest.name + ".tmp")
    dst = sqlite3.connect(tmp)
    try:
        src = sqlite3.connect(f"file:{db.as_posix()}?mode=ro", uri=True)
        with dst:
            src.backup(dst)
    except sqlite3.Error:            # some WAL databases cannot be opened read-only: a normal reader changes no record
        src = sqlite3.connect(db)
        with dst:
            src.backup(dst)
    dst.execute("PRAGMA journal_mode=DELETE")         # one self-contained file
    src.close(); dst.close()
    got, orig = find_data.read_db(tmp), find_data.read_db(db)
    chk = sqlite3.connect(tmp); ok = chk.execute("PRAGMA quick_check").fetchone()[0] == "ok"; chk.close()
    if not ok or not got or got["count"] != orig["count"]:
        tmp.unlink()
        raise SystemExit("STOPPED: the backup copy did not check out — nothing changed. Send this message for help.")
    os.replace(tmp, dest)
    c = got["count"]
    print(f"✓ Backup checked: {len(got['students'])} learners · {c['sessions']} lessons · {c['payments']} payments\n  {dest}")
    return dest


def server_running():
    for port in range(8000, 8011):
        with socket.socket() as s:
            s.settimeout(0.3)
            if s.connect_ex(("127.0.0.1", port)) == 0:
                return port
    return 0


def zip_version(zpath):
    if zpath.is_dir():
        return (zpath / "VERSION").read_text(encoding="utf-8").strip()
    m = re.search(r"v(\d+)\.(\d+)r(\d+(?:\.\d+)?)\.zip$", zpath.name)
    return f"{m.group(1)}.{m.group(2)} r{m.group(3)}" if m else ""


def update_folder(target, zpath):
    """extract the release and copy program files into target — never server/data"""
    data = target / "server" / "data"
    db = data / "deepdistrict.db"
    before = sha(db) if db.exists() else None
    with tempfile.TemporaryDirectory(prefix="dd-update-") as tmp:
        if zpath.is_dir():                                     # already extracted (one-folder kit)
            srv = (zpath / "server").resolve()
            shutil.copytree(zpath, Path(tmp) / "deepdistrict-web",
                            ignore=lambda d, names: [n for n in names if n == "__pycache__" or (Path(d).resolve() == srv and n == "data")])
        else:
          with zipfile.ZipFile(zpath) as z:
            names = z.namelist()
            if not any(n.endswith("server/app.py") for n in names):
                raise SystemExit("The zip does not look like a DeepDistrict release — nothing changed.")
            if any("/server/data/" in n for n in names):
                raise SystemExit("The zip contains server/data — refusing to use it so your data stays safe.")
            z.extractall(tmp)
        # the release root is the folder that holds server/app.py — works whether the zip has one folder level or two
        apps = sorted(Path(tmp).rglob("server/app.py"), key=lambda p: len(p.parts))
        src = apps[0].parent.parent
        n = 0
        for f in src.rglob("*"):
            rel = f.relative_to(src)
            if rel.parts[:2] == ("server", "data"):
                continue
            dest = target / rel
            if f.is_dir():
                dest.mkdir(parents=True, exist_ok=True)
            else:
                dest.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(f, dest)
                n += 1
    if before and sha(db) != before:
        raise SystemExit("STOPPED: the database changed during the update — restore it from the backup folder.")
    return n, before is not None


def restore(best, found):
    """The program folder that held the data is gone, but a copy with the learners is here: set DeepDistrict up again in
    <home>/DeepDistrict from the newest copy. The copy is only read — it stays where it is, untouched."""
    target = Path.home() / "DeepDistrict"
    print(f"\nThe program folder that used this data is gone, but the newest copy with your learners is here:\n  {best['path']}")
    print(f"  ({len(best['students'])} learners · {best['count']['sessions']} lessons · {best['count']['payments']} payments · last change {best['last'][:16].replace('T', ' ')})")
    if (target / "server" / "data" / "deepdistrict.db").exists():
        raise SystemExit(f"{target} already holds data — nothing changed. Send this list for help.")
    z = newest_zip()
    if not z:
        raise SystemExit("The new program is missing — extract the whole kit again and use DeepDistrict.bat. Nothing changed.")
    if not ask(f"Set up DeepDistrict again in {target} with a COPY of that data? (the copy you have stays where it is)", True):
        raise SystemExit("Stopped — nothing changed.")
    if server_running():
        raise SystemExit("DeepDistrict is still running. Close its black window, then run this again. Nothing changed.")
    data = target / "server" / "data"
    data.mkdir(parents=True, exist_ok=True)
    n, _ = update_folder(target, z)
    src = Path(best["path"])
    for suf in ("", "-wal", "-shm"):                      # keep the three files together
        q = Path(str(src) + suf)
        if q.exists():
            shutil.copy2(q, data / ("deepdistrict.db" + suf))
    for suf in ("", "-wal", "-shm"):
        q = Path(str(src) + suf)
        if q.exists() and sha(q) != sha(data / ("deepdistrict.db" + suf)):
            raise SystemExit("STOPPED: the copied data is not identical to the original — your original copy is untouched. Send this message for help.")
    got = find_data.read_db(data / "deepdistrict.db")
    if not got or got["count"] != best["count"]:
        raise SystemExit("STOPPED: the copied data does not read back the same — your original copy is untouched. Send this message for help.")
    ver = (target / "VERSION").read_text(encoding="utf-8").strip()
    print(f"✓ DeepDistrict {ver} set up in {target} ({n} files) with your data (identical copy, checked)")
    print("\nAccounts that can sign in as admin: " + ("; ".join(best["admins"]) or "–"))
    if ask("Forgot the password? Set a new one now?", False):
        subprocess.run([sys.executable, str(target / "tools" / "reset_password.py")], cwd=str(target),
                       env=dict(os.environ, DD_DATA_DIR=str(data), PYTHONIOENCODING="utf-8"))
    print(f"\nFrom now on use only: {target / 'start.bat'}  (the Desktop icon is updated on the first start)")
    if os.name == "nt" and ask("Start DeepDistrict now?", True):
        os.startfile(str(target / "start.bat"))  # noqa: S606 (Windows only)
    print("Done.")


def status(port):
    try:
        import urllib.request
        with urllib.request.urlopen(f"http://127.0.0.1:{port}/api/status", timeout=2) as r:
            return json.loads(r.read().decode()).get("version", "")
    except Exception:  # noqa: BLE001
        return ""


def live_target():
    found = find_data.scan(ROOTS or find_data.default_roots(HERE))
    live = [f for f in found if f["kind"].startswith("LIVE") and f["students"]]
    if not found or not found[0]["students"] or not live or found[0] is not live[0]:
        return None
    return Path(live[0]["folder"] or live[0]["path"].parent.parent.parent).resolve()


def backup_only():
    t = live_target()
    if not t:
        raise SystemExit("No DeepDistrict program folder with your learners was found — choose 2 in the menu (it shows every copy).")
    print(f"Program folder: {t}")
    backup(t, "manual")
    print("The newest copies are also made automatically every 10 minutes while DeepDistrict is open.")
    if os.name == "nt":
        os.startfile(str(BACKUPS))  # noqa: S606 (Windows only)


def quick():
    """menu 1 — no questions in the normal case. Prints START=<folder> or OPEN=<port> for the menu to act on."""
    found = find_data.scan(ROOTS or find_data.default_roots(HERE))
    live = [f for f in found if f["kind"].startswith("LIVE") and f["students"]]
    if not found or not found[0]["students"] or not live or found[0] is not live[0]:
        print("NEED2  The newest data is not in a program folder — choose 2 in the menu (it shows everything and asks).")
        return
    best = live[0]
    target = Path(best["folder"] or best["path"].parent.parent.parent).resolve()
    z = newest_zip()
    want = zip_version(z) if z else ""
    have = (target / "VERSION").read_text(encoding="utf-8").strip() if (target / "VERSION").exists() else ""
    port = server_running()
    if port:
        v = status(port)
        if v and (not want or v == want):
            print(f"OPEN={port}")
            return
        print(f"RUNNING  DeepDistrict {v or ''} is still open (port {port}). Close its window (it may be minimized on the taskbar), then choose 1 again.")
        return
    if z and want and have != want:
        print(f"Updating {target} from {have or '?'} to {want} — your data is not touched…")
        backup(target, "before-update")
        n, _ = update_folder(target, z)
        have = (target / "VERSION").read_text(encoding="utf-8").strip()
        if have != want:
            raise SystemExit(f"STOPPED: the folder still says {have}, expected {want}. Data not touched — choose 2 or send this message.")
        print(f"✓ Updated to {have} ({n} files) · data checked: exactly as before")
    print(f"START={target}")


def main():
    if BACKUP_ONLY:
        return backup_only()
    if QUICK:
        return quick()
    print("DeepDistrict — check and fix everything (your data is kept)\n")
    roots = ROOTS or find_data.default_roots(HERE)
    found = find_data.scan(roots)
    if not found:
        raise SystemExit("No DeepDistrict data found. Put this tool in Downloads (next to your DeepDistrict folders) and run it again.")
    for i, f in enumerate(found[:8], 1):
        c = f["count"]
        k = "LIVE" if f["kind"].startswith("LIVE") else f["kind"].split()[0]
        print(f"{'★' if i == 1 else ' '} {i}. {k:6}  last change {f['last'][:16].replace('T', ' ') or '–':16}  "
              f"{len(f['students'])} learners · {c['sessions']} lessons · {c['payments']} payments   v{f['version'] or '?'}   {f['path']}")
    live = [f for f in found if f["kind"].startswith("LIVE") and f["students"]]
    best = found[0]
    if not best["students"]:
        raise SystemExit("\nNo copy with learners was found. If your data is on a USB drive or another disk, plug it in and choose  \"Find my data\"  in DeepDistrict.bat, then type that drive (e.g. D:\\). Nothing changed.")
    if not best["kind"].startswith("LIVE"):
        return restore(best, found)
    if best is not live[0]:
        print(f"\n! The newest data is a {best['kind']} ({best['path']}), newer than every program folder's data.")
        print("  Nothing is changed automatically in that case — send this list for help.")
        raise SystemExit(1)
    target = Path(best["folder"] or best["path"].parent.parent.parent).resolve()
    print(f"\nNewest data: {best['path']}\nProgram folder: {target}  (v{best['version'] or '?'})")
    if not ask("Use this folder as the one and only DeepDistrict from now on?", True):
        raise SystemExit("Stopped — nothing changed.")
    port = server_running()
    if port:
        raise SystemExit(f"DeepDistrict is still running (port {port}). Close its black window, then run this again. Nothing changed.")

    # 2) backup
    stamp = time.strftime("%Y%m%d-%H%M%S")
    backup(target, "before-update")

    # 3) update the program
    z = newest_zip()
    if z:
        if ask(f"Update the program in that folder to {zip_version(z) or z.name}? (server/data is never touched)", True):
            n, checked = update_folder(target, z)
            ver = (target / "VERSION").read_text(encoding="utf-8").strip() if (target / "VERSION").exists() else "?"
            want = zip_version(z)
            if want and ver != want:
                raise SystemExit(f"STOPPED: the program folder still says version {ver}, expected {want}. Your data was not touched — send this message for help.")
            print(f"✓ Program updated to {ver} ({n} files)" + (" · data checked: exactly as before" if checked else ""))
            stray = target / "deepdistrict-web"
            if (stray / "server" / "app.py").exists():
                print(f"  Note: an extra program copy from an older kit is inside it: {stray}")
                print("  It is not used. " + ("It holds its own data — keep it and ask for help." if (stray / "server" / "data").exists() else "You may delete that inner folder (it holds no data)."))
    else:
        print("(the new program was not found next to this tool — program not updated)")

    # 4) records only in older copies
    missing, differ = find_data.missing_from_newest(found)
    if missing:
        byc = {}
        for (col, _) in missing:
            byc[col] = byc.get(col, 0) + 1
        print("\nOlder copies hold records the newest data does not have: " + ", ".join(f"{v} {k}" for k, v in byc.items()))
        if ask("Add them to the newest data? (add only — nothing existing changes; a backup is made first)", False):
            f = find_data.missing_file(missing, BASE / f"deepdistrict-missing-{stamp}.json")
            subprocess.run([sys.executable, str(target / "tools" / "add_records.py"), str(f), "--yes"], cwd=str(target),   # you already said yes above
                           env=dict(os.environ, DD_DATA_DIR=str(target / "server" / "data"), PYTHONIOENCODING="utf-8"))
    else:
        print("✓ The newest data already contains everything found in the other copies.")
    if differ:
        print(f"  ({len(differ)} record(s) were edited differently in another folder — kept as they are; not merged.)")

    # 5) password
    admins = best["admins"]
    print("\nAccounts that can sign in as admin: " + ("; ".join(admins) or "–"))
    if ask("Forgot the password? Set a new one now?", False):
        subprocess.run([sys.executable, str(target / "tools" / "reset_password.py")], cwd=str(target),
                       env=dict(os.environ, DD_DATA_DIR=str(target / "server" / "data"), PYTHONIOENCODING="utf-8"))

    # 6) start
    print(f"\nFrom now on use only: {target / 'start.bat'}")
    if os.name == "nt" and ask("Start DeepDistrict now?", True):
        os.startfile(str(target / "start.bat"))  # noqa: S606 (Windows only)
    print("Done.")


if __name__ == "__main__":
    main()
