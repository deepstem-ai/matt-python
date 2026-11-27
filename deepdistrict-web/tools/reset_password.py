#!/usr/bin/env python3
"""Set a new password for an account when it was forgotten — run on the computer that holds the data.

    python tools/reset_password.py                 lists the accounts, asks which one and the new password
    python tools/reset_password.py a@b.com         for this e-mail

Only the password of the chosen account changes (and that account is signed out everywhere).
A copy of the database is saved first: server/data/backups/before-password-<time>.db
Close the DeepDistrict window first. Whoever can run this has the computer and its data, so it is the owner's tool.
"""
import getpass
import json
import os
import sqlite3
import sys
import time
from pathlib import Path

os.environ.setdefault("DD_NO_IMPORT", "1")
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "server"))
import app  # noqa: E402


def main():
    if not app.DB_PATH.exists():
        sys.exit(f"No database at {app.DB_PATH}. Run this from the program folder that holds your data.")
    con = app.db()
    users = [json.loads(r["data"]) for r in con.execute("SELECT data FROM records WHERE col='users' AND archived=0")]
    staff = [u for u in users if u.get("role") in ("admin", "teacher") and u.get("email")]
    staff.sort(key=lambda u: (u.get("role") != "admin", u.get("email", "")))
    email = sys.argv[1].strip().lower() if len(sys.argv) > 1 else ""
    if not email:
        print("Accounts in this database:")
        for i, u in enumerate(staff, 1):
            print(f"  {i}. {u.get('email')}  ({u.get('role')}, {u.get('name', '')})")
        pick = input("Number or e-mail of the account: ").strip()
        email = staff[int(pick) - 1]["email"].lower() if pick.isdigit() and 0 < int(pick) <= len(staff) else pick.lower()
    u = next((x for x in users if (x.get("email") or "").lower() == email), None)
    if not u:
        sys.exit(f"No account with e-mail {email}.")
    pw = getpass.getpass("New password (at least 8 characters, typing is hidden): ")
    if len(pw) < 8:
        sys.exit("Too short — nothing changed.")
    if getpass.getpass("Type it again: ") != pw:
        sys.exit("The two passwords differ — nothing changed.")
    backups = app.DATA_DIR / "backups"
    backups.mkdir(parents=True, exist_ok=True)
    dest = backups / f"before-password-{time.strftime('%Y%m%d-%H%M%S')}.db"
    src = sqlite3.connect(app.DB_PATH)
    with sqlite3.connect(dest) as out:
        src.backup(out)
    src.close()
    app.set_password(con, u["id"], pw, sign_out=True)
    app.audit(con, None, f"Password set again on this computer for {email} (tools/reset_password.py)")
    con.commit()
    con.close()
    print(f"Done. Sign in as {email} with the new password. (Backup: {dest})")


if __name__ == "__main__":
    main()
