#!/usr/bin/env python3
"""DeepDistrict -> PythonAnywhere, without clicking around the PythonAnywhere website.

Menu 7 in DeepDistrict.bat runs this. The first time it asks for your PythonAnywhere username and API token
(Account -> API token) and keeps them only on this computer (in your user folder, .deepdistrict).

First time:   creates the web app  <username>.pythonanywhere.com  (if it is not there yet), uploads the program,
              uploads a checked copy of your data ONCE (only when the website has no data yet — it asks first and
              checks the uploaded file byte for byte), points the web app at the program, turns on HTTPS, reloads,
              and checks that the website answers with this version.
Every later time: uploads only the program files that changed and reloads. The website's data is never
              replaced, changed or deleted: once the website has data, staff work there.

Own domain (menu 9, e.g. deepdistrict.si): checks that the PythonAnywhere plan allows it (paid plans only), saves a
checked copy of the website's data on this computer, replaces the free  <username>.pythonanywhere.com  web app with
www.<domain> (the program and data folders stay; if anything fails the old web app is put back), points it at the
program, then turns on a free HTTPS certificate as soon as the domain's DNS points to PythonAnywhere (menu 7 retries).

Forgot the website admin password (menu 10): brings the website up to this version if needed, saves a checked copy
of the website's data on this computer, asks for the new password, sends only a salted hash (the website uses it once
and deletes it), then signs in with the new password to prove it works. Only the chosen staff account changes.

Automatic updates (menu 8 turns them on or off): after menu 1 or 2 brings this computer to a new version,
`pa_deploy.py --auto` uploads the changed program files to the website and reloads it — no questions, never any
data. It does nothing when the website already runs this version or when menu 7 has not been used yet.

Standard library only. Never uploads server/data (except that one first copy of the database) or server/real_data.
"""
import hashlib
import json
import os
import secrets
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent
SRC = HERE / "deepdistrict-web" if (HERE / "deepdistrict-web" / "server" / "app.py").exists() else HERE.parent
CONF = Path.home() / ".deepdistrict" / "pythonanywhere.json"
HOSTS = ("www.pythonanywhere.com", "eu.pythonanywhere.com")
SKIP_DIRS = {"__pycache__", ".git", "node_modules"}
PYTHONS = ("python313", "python312", "python311", "python310")
YES = "--yes" in sys.argv
EVERYTHING = "--all" in sys.argv      # upload every program file, not only the changed ones
OWN = "--own-domain" in sys.argv      # menu 9: use the centre's own domain (paid PythonAnywhere plans)
WEBPW = "--web-password" in sys.argv  # menu 10: set a new password for a staff account on the website
AUTO = "--auto" in sys.argv           # menus 1 and 2: update the website's program if automatic updates are on


def say(en, th=""):
    print(en + (f"\n  {th}" if th else ""), flush=True)


def ask(q, default=True):
    if YES:
        return default
    a = input(q + (" (Y/n) " if default else " (y/N) ")).strip().lower()
    return default if not a else a in ("y", "yes")


def sha(data):
    return hashlib.sha256(data).hexdigest()


def load_conf():
    try:
        return json.loads(CONF.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}


def save_conf(c):
    CONF.parent.mkdir(parents=True, exist_ok=True)
    tmp = CONF.with_suffix(".tmp")
    tmp.write_text(json.dumps(c, indent=1), encoding="utf-8")
    os.replace(tmp, CONF)
    if os.name != "nt":
        os.chmod(CONF, 0o600)


class PA:
    def __init__(self, user, token, host):
        self.user, self.token, self.host = user, token, host
        self.base = os.environ.get("DD_PA_API", f"https://{host}") + f"/api/v0/user/{user}/"   # DD_PA_API: tests only

    def call(self, method, path, data=None, body=None, ctype=None, raw=False, timeout=120, js=None):
        url = self.base + path
        headers = {"Authorization": f"Token {self.token}", "User-Agent": "DeepDistrict-deploy"}
        if js is not None:
            body, ctype = json.dumps(js).encode(), "application/json"
        if data is not None:
            body = urllib.parse.urlencode(data).encode()
            ctype = "application/x-www-form-urlencoded"
        if ctype:
            headers["Content-Type"] = ctype
        req = urllib.request.Request(url, data=body, method=method, headers=headers)
        for attempt in range(4):
            try:
                with urllib.request.urlopen(req, timeout=timeout) as r:
                    out = r.read()
                    return r.status, (out if raw else (json.loads(out.decode() or "null") if out[:1] in (b"{", b"[") else out.decode(errors="replace")))
            except urllib.error.HTTPError as e:
                if e.code in (429, 502, 503, 504) and attempt < 3:
                    time.sleep(3 * (attempt + 1)); continue
                return e.code, e.read().decode(errors="replace")[:500]
            except (urllib.error.URLError, TimeoutError, ConnectionError) as e:
                if attempt < 3:
                    time.sleep(3 * (attempt + 1)); continue
                raise SystemExit(f"STOPPED: cannot reach {self.host} ({e}). Check the internet connection and choose 7 again.\n"
                                 f"  หยุด: ติดต่อ {self.host} ไม่ได้ ตรวจอินเทอร์เน็ตแล้วเลือก 7 ใหม่")
        return 0, ""

    def upload(self, remote, content):
        b = "----dd" + secrets.token_hex(12)
        body = (f"--{b}\r\nContent-Disposition: form-data; name=\"content\"; filename=\"{Path(remote).name}\"\r\n"
                f"Content-Type: application/octet-stream\r\n\r\n").encode() + content + f"\r\n--{b}--\r\n".encode()
        code, msg = self.call("POST", "files/path" + urllib.parse.quote(remote), body=body,
                              ctype=f"multipart/form-data; boundary={b}", timeout=600)
        if code not in (200, 201):
            raise SystemExit(f"STOPPED: could not upload {remote} ({code} {msg})\n  หยุด: อัปโหลดไฟล์ไม่สำเร็จ — ส่งข้อความนี้มาให้ช่วยดู")

    def listdir(self, remote):
        """names in a folder on PythonAnywhere, or None if the folder is not there"""
        code, out = self.call("GET", "files/path" + urllib.parse.quote(remote.rstrip("/") + "/"))
        return set(out) if code == 200 and isinstance(out, dict) else None

    def download(self, remote):
        code, out = self.call("GET", "files/path" + urllib.parse.quote(remote), raw=True, timeout=600)
        return out if code == 200 else None


def sign_in(conf):
    user, token = conf.get("user", ""), conf.get("token", "")
    if user and token:
        pa = PA(user, token, conf.get("host", HOSTS[0]))
        code, _ = pa.call("GET", "webapps/")
        if code == 200:
            return pa
        if AUTO:
            raise SystemExit("! Website not updated: the saved PythonAnywhere token no longer works — choose 7 to enter it again.\n"
                             "  ยังไม่ได้อัปเดตเว็บ: token ใช้ไม่ได้แล้ว — เลือก 7 เพื่อใส่ใหม่")
        say("The saved PythonAnywhere token no longer works — please enter it again.",
            "token ที่บันทึกไว้ใช้ไม่ได้แล้ว กรุณาใส่ใหม่")
    say("\nPythonAnywhere account (asked only once; kept on this computer only)",
        "บัญชี PythonAnywhere (ถามครั้งเดียว เก็บไว้ในเครื่องนี้เท่านั้น)")
    while True:
        user = input("  Username / ชื่อผู้ใช้: ").strip()
        say("  API token: pythonanywhere.com -> Account -> API token -> copy (Create a new API token if there is none)",
            "API token: เว็บ PythonAnywhere -> Account -> แท็บ API token -> คัดลอก (ถ้ายังไม่มี กด Create a new API token)")
        token = input("  API token: ").strip()
        if not user or not token:
            raise SystemExit("Nothing changed. / ไม่มีอะไรเปลี่ยน")
        for host in HOSTS:
            pa = PA(user, token, host)
            code, _ = pa.call("GET", "webapps/")
            if code == 200:
                conf.update(user=user, token=token, host=host)
                save_conf(conf)
                say(f"✓ Signed in to PythonAnywhere as {user} ({host})", "เข้าสู่ PythonAnywhere แล้ว")
                return pa
        say("✗ The username or token is not right — try again (Enter on an empty line to stop).",
            "ชื่อผู้ใช้หรือ token ไม่ถูกต้อง ลองใหม่ (กด Enter ว่าง ๆ เพื่อหยุด)")


def program_files():
    """(relative path, bytes) of every program file in the new version — never server/data or server/real_data"""
    out = []
    for p in sorted(SRC.rglob("*")):
        rel = p.relative_to(SRC).as_posix()
        parts = rel.split("/")
        if not p.is_file() or SKIP_DIRS & set(parts) or p.suffix == ".pyc":
            continue
        if rel.startswith(("server/data/", "server/real_data/", "real/")) or parts[0] in ("data", "real_data"):
            continue
        out.append((rel, p.read_bytes()))
    return out


def local_data():
    """a fresh checked copy of the real data on this computer (DeepDistrict Backups/before-upload-*.db)"""
    sys.path.insert(0, str(HERE))
    import fix_all  # noqa: E402  (finds the program folder that holds the newest data, same rule as menu 1)
    t = fix_all.live_target()
    if not t:
        raise SystemExit("STOPPED: the program folder with your learners was not found on this computer — choose 2 in the menu first.\n"
                         "  หยุด: หาโฟลเดอร์โปรแกรมที่มีข้อมูลนักเรียนไม่เจอ — เลือก 2 ในเมนูก่อน")
    say(f"Your data on this computer: {t}", "ข้อมูลในเครื่องนี้")
    return fix_all.backup(t, "before-upload")


def create_webapp(pa, domain):
    code, msg = 0, ""
    for py in PYTHONS:
        code, msg = pa.call("POST", "webapps/", data={"domain_name": domain, "python_version": py})
        if code in (200, 201):
            say(f"✓ Website {domain} created ({py})", "สร้างเว็บแล้ว")
            return True, ""
    return False, f"{code} {msg}"


def write_wsgi(pa, domain, site):
    pa.upload(f"/var/www/{domain.replace('.', '_')}_wsgi.py",
              ("# DeepDistrict (written by DeepDistrict.bat menu 7)\nimport sys\n"
               f'sys.path.insert(0, "{site}/server")\nfrom wsgi import application  # noqa: E402,F401\n').encode())


def own_domain(pa, conf):
    """menu 9: move the website to the centre's own domain. Returns the new domain."""
    user = pa.user
    free = f"{user}.pythonanywhere.com" if pa.host.startswith("www.") else f"{user}.eu.pythonanywhere.com"
    site = f"/home/{user}/deepdistrict-web"
    say("\nYour own domain, e.g.  deepdistrict.si   (the website will be  www.deepdistrict.si)",
        "ใส่โดเมนของคุณ เช่น deepdistrict.si (เว็บจะเป็น www.deepdistrict.si)")
    d = (input("  Domain / โดเมน: ").strip().lower().removeprefix("https://").removeprefix("http://").strip("/ "))
    if not d or "." not in d or " " in d or d.endswith("pythonanywhere.com"):
        raise SystemExit("Nothing changed. / ไม่มีอะไรเปลี่ยน")
    domain = d if d.startswith("www.") else "www." + d
    code, apps = pa.call("GET", "webapps/")
    names = {a.get("domain_name") for a in apps} if code == 200 and isinstance(apps, list) else set()
    if domain in names:
        say(f"✓ {domain} is already set up on PythonAnywhere.", "ตั้งค่าโดเมนนี้ไว้แล้ว")
    else:
        code, cpu = pa.call("GET", "cpu/")
        if code == 200 and isinstance(cpu, dict) and (cpu.get("daily_cpu_limit_seconds") or 0) <= 100:
            raise SystemExit("STOPPED: this PythonAnywhere account is on the free plan, which cannot use your own domain.\n"
                             "  Upgrade once on pythonanywhere.com: Account -> Upgrade -> the cheapest paid plan (\"Hacker\"), then choose 9 again.\n"
                             "  Nothing was changed: the website still works at " + free + "\n"
                             "  หยุด: บัญชียังเป็นแบบฟรี ใช้โดเมนของตัวเองไม่ได้ — อัปเกรดที่ Account -> Upgrade (แผน Hacker) แล้วเลือก 9 ใหม่\n"
                             "  ไม่มีอะไรเปลี่ยน เว็บเดิมยังใช้งานได้")
        ok, why = create_webapp(pa, domain)                # some plans allow a second web app: then nothing is deleted
        if not ok and free in names:
            say(f"Your plan allows one website: {free} will be replaced by {domain}.\n"
                "  Only the website setting is replaced — the program and ALL data stay where they are.",
                f"แผนนี้มีเว็บได้ 1 เว็บ: จะแทน {free} ด้วย {domain} (โปรแกรมและข้อมูลทั้งหมดอยู่ที่เดิม)")
            blob = pa.download(f"{site}/server/data/deepdistrict.db")
            if blob:                                       # a copy of the website's data on this computer first
                import sqlite3
                dest = Path.home() / "DeepDistrict Backups" / f"website-deepdistrict-{time.strftime('%Y-%m-%d-%H%M%S')}.db"
                dest.parent.mkdir(parents=True, exist_ok=True)
                dest.write_bytes(blob)
                c = sqlite3.connect(dest); good = c.execute("PRAGMA quick_check").fetchone()[0] == "ok"; c.close()
                if not good:
                    raise SystemExit("STOPPED: the copy of the website's data did not check out — nothing was changed.")
                say(f"✓ Copy of the website's data saved: {dest}", "บันทึกสำเนาข้อมูลจากเว็บไว้ในเครื่องแล้ว")
            if not ask("  Replace the website setting now? / เปลี่ยนเลยไหม?"):
                raise SystemExit("Nothing changed. / ไม่มีอะไรเปลี่ยน")
            pa.call("DELETE", f"webapps/{free}/")
            ok, why = create_webapp(pa, domain)
            if not ok:                                     # put the old website back exactly as it was
                create_webapp(pa, free); write_wsgi(pa, free, site)
                pa.call("PATCH", f"webapps/{free}/", data={"force_https": "true"}); pa.call("POST", f"webapps/{free}/reload/", timeout=300)
                raise SystemExit(f"STOPPED: PythonAnywhere did not accept {domain} ({why}). The old website {free} was put back.\n"
                                 f"  หยุด: PythonAnywhere ไม่รับโดเมนนี้ — คืนเว็บเดิมให้แล้ว ส่งข้อความนี้มาให้ช่วยดู")
        elif not ok:
            raise SystemExit(f"STOPPED: PythonAnywhere did not create {domain} ({why}). Send this message for help.")
    conf["domain"] = domain
    conf.pop("ssl", None)
    save_conf(conf)
    return domain


def open_to_visitors(pa, domain):
    """PythonAnywhere's own "Password protection" puts a browser sign-in box in front of the whole website, so
    visitors never see the home page. DeepDistrict has its own sign-in for the back office: switch it off."""
    code, info = pa.call("GET", f"webapps/{domain}/")
    if code == 200 and isinstance(info, dict) and info.get("password_protection_enabled"):
        c2, _ = pa.call("PATCH", f"webapps/{domain}/", data={"password_protection_enabled": "false"})
        if c2 in (200, 201):
            say("✓ Turned off PythonAnywhere 'Password protection' — visitors now see the home page",
                "ปิด 'Password protection' ของ PythonAnywhere แล้ว — ผู้เข้าชมเห็นหน้าแรกตามปกติ")
        else:
            say(f"! Could not turn off 'Password protection' ({c2}). PythonAnywhere → Web → Password protection → Disabled → Reload",
                "ปิดเองที่ PythonAnywhere → Web → Password protection → Disabled แล้วกด Reload")


def https_and_dns(pa, conf, domain):
    """own domain: show the DNS record to add; turn on the free HTTPS certificate once DNS points here"""
    if domain.endswith("pythonanywhere.com") or conf.get("ssl") == domain:
        return True
    code, info = pa.call("GET", f"webapps/{domain}/")
    cname = ""
    if code == 200 and isinstance(info, dict):
        for v in info.values():
            if isinstance(v, str) and v.startswith("webapp-") and v.endswith("pythonanywhere.com"):
                cname = v
    import socket
    try:
        ready = bool(cname) and socket.gethostbyname(domain) == socket.gethostbyname(cname)
    except OSError:
        ready = False
    if not ready:
        bare = domain.removeprefix("www.")
        say("\nONE STEP LEFT, at the company where the domain was registered (their website -> DNS settings):",
            "เหลือขั้นเดียว ที่เว็บของบริษัทที่จดโดเมน (เมนู DNS):")
        say(f"   1) CNAME record   name: www    value: {cname or '(PythonAnywhere -> Web tab -> the line DNS setting / CNAME)'}\n"
            f"   2) Redirect / forwarding   {bare}  ->  https://{domain}   (type 301, not \"masked\" or \"frame\")\n"
            "   Then wait 1-24 hours and choose 7: it turns on HTTPS by itself.",
            "   1) เพิ่ม CNAME ชื่อ www ค่าตามด้านบน  2) ตั้ง Redirect แบบ 301 จากโดเมนเปล่าไป www  แล้วรอ 1-24 ชม. แล้วเลือก 7 (เปิด HTTPS ให้เอง)")
        return False
    code, msg = pa.call("POST", f"webapps/{domain}/ssl/", js={"cert_type": "letsencrypt-auto-renew"}, timeout=300)
    if code in (200, 201):
        pa.call("PATCH", f"webapps/{domain}/", data={"force_https": "true"})
        pa.call("POST", f"webapps/{domain}/reload/", timeout=300)
        conf["ssl"] = domain; save_conf(conf)
        say(f"✓ HTTPS is on for {domain} (free certificate, renews by itself)", "เปิด HTTPS แล้ว ใบรับรองต่ออายุเอง")
        return True
    say(f"! HTTPS not on yet ({code}). Choose 7 again in an hour.", "ยังเปิด HTTPS ไม่ได้ — เลือก 7 อีกครั้งในอีก 1 ชั่วโมง")
    return False


def web_password(pa, domain, site):
    """menu 10 — the website's admin password, set again by the owner"""
    import getpass
    import sqlite3
    blob = pa.download(f"{site}/server/data/deepdistrict.db")
    if not blob:
        raise SystemExit("STOPPED: the website's data was not found — choose 7 first. / ไม่พบข้อมูลบนเว็บ เลือก 7 ก่อน")
    dest = Path.home() / "DeepDistrict Backups" / f"website-before-password-{time.strftime('%Y-%m-%d-%H%M%S')}.db"
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(blob)
    con = sqlite3.connect(dest)
    try:
        if con.execute("PRAGMA quick_check").fetchone()[0] != "ok":
            raise SystemExit("STOPPED: the copy of the website's data did not check out — nothing changed.")
        users = [json.loads(r[0]) for r in con.execute("SELECT data FROM records WHERE col='users' AND archived=0")]
    finally:
        con.close()
    say(f"✓ Copy of the website's data saved first: {dest}", "บันทึกสำเนาข้อมูลจากเว็บไว้ในเครื่องก่อนแล้ว")
    staff = sorted([u for u in users if u.get("role") in ("admin", "teacher") and u.get("email") and u.get("active", True) is not False],
                   key=lambda u: (u.get("role") != "admin", u.get("email", "")))
    if not staff:
        raise SystemExit("STOPPED: the website has no staff accounts. / บนเว็บไม่มีบัญชีเจ้าหน้าที่")
    say("\nAccounts on the website / บัญชีบนเว็บ:")
    for i, u in enumerate(staff, 1):
        say(f"  {i}. {u['email']}  ({u.get('role')})")
    pick = "1" if len(staff) == 1 and YES else input("Number of the account (Enter = 1) / หมายเลขบัญชี (Enter = 1): ").strip() or "1"
    if not pick.isdigit() or not 0 < int(pick) <= len(staff):
        raise SystemExit("Nothing changed. / ไม่มีอะไรเปลี่ยน")
    email = staff[int(pick) - 1]["email"].strip().lower()
    say("New password: at least 8 characters. Typing is hidden — that is normal.",
        "รหัสผ่านใหม่ อย่างน้อย 8 ตัวอักษร ขณะพิมพ์จะไม่เห็นตัวอักษร เป็นเรื่องปกติ")
    pw = os.environ.get("DD_TEST_PW") or getpass.getpass("  New password / รหัสใหม่: ")
    if len(pw) < 8:
        raise SystemExit("Too short — nothing changed. / สั้นเกินไป ไม่มีอะไรเปลี่ยน")
    if (os.environ.get("DD_TEST_PW") or getpass.getpass("  Again / พิมพ์อีกครั้ง: ")) != pw:
        raise SystemExit("The two passwords differ — nothing changed. / รหัสสองครั้งไม่ตรงกัน ไม่มีอะไรเปลี่ยน")
    rounds = 600_000                                   # the same as the program (PBKDF2-HMAC-SHA256)
    salt = secrets.token_hex(16)
    h = hashlib.pbkdf2_hmac("sha256", pw.encode(), salt.encode(), rounds).hex()
    pa.upload(f"{site}/server/data/password-reset.json", json.dumps({"email": email, "salt": salt, "hash": h, "rounds": rounds}).encode())
    base = os.environ.get("DD_PA_SITE", f"https://{domain}")
    ok = False
    for _ in range(6):
        site_version(domain)                            # any visit makes the website apply the request (once)
        req = urllib.request.Request(base + "/api/login", data=json.dumps({"email": email, "password": pw}).encode(), method="POST",
                                     headers={"Content-Type": "application/json", "X-DD": "1", "User-Agent": "DeepDistrict-deploy"})
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                ok = r.status == 200
        except Exception:  # noqa: BLE001
            ok = False
        if ok:
            break
        time.sleep(5)
    if not ok:
        pa.call("DELETE", "files/path" + urllib.parse.quote(f"{site}/server/data/password-reset.json"))
        raise SystemExit("! The website did not take the new password. Nothing else changed. Choose 10 again; if it repeats,\n"
                         "  send a photo of this window. / เว็บยังไม่รับรหัสใหม่ เลือก 10 อีกครั้ง ถ้ายังไม่ได้ ถ่ายรูปหน้าจอส่งมา")
    say(f"\n✓ DONE: sign in at https://{domain}/admin/ as {email} with the new password.",
        "เสร็จแล้ว เข้าสู่ระบบบนเว็บด้วยรหัสใหม่ได้เลย (บัญชีนี้ถูกออกจากระบบทุกเครื่อง)")
    if os.name == "nt" and not YES:
        os.startfile(f"https://{domain}/admin/")  # noqa: S606 (Windows only)


def site_version(domain):
    try:
        with urllib.request.urlopen(urllib.request.Request(os.environ.get("DD_PA_SITE", f"https://{domain}") + "/api/status", headers={"User-Agent": "DeepDistrict-deploy"}), timeout=20) as r:
            return json.loads(r.read().decode())
    except Exception:  # noqa: BLE001
        return {}


def toggle():
    """menu 8: automatic website updates on / off"""
    conf = load_conf()
    if not conf.get("token"):
        raise SystemExit("Choose 7 first to put DeepDistrict on PythonAnywhere. / เลือก 7 ก่อนเพื่อขึ้นเว็บครั้งแรก")
    on = "--auto-on" in sys.argv or ("--auto-off" not in sys.argv and not conf.get("auto"))
    conf["auto"] = on
    save_conf(conf)
    if on:
        say(f"✓ Automatic website updates are ON for {conf['user']}'s website: every time menu 1 or 2 brings this computer\n"
            "  to a new version, the website gets the same program (never any data).",
            "เปิดอัปเดตเว็บอัตโนมัติแล้ว: ทุกครั้งที่เมนู 1 หรือ 2 อัปเดตเครื่องนี้เป็นเวอร์ชันใหม่ เว็บจะได้โปรแกรมเดียวกัน (ไม่แตะข้อมูล)")
    else:
        say("Automatic website updates are OFF — choose 7 to update the website by hand.",
            "ปิดอัปเดตเว็บอัตโนมัติแล้ว — เลือก 7 เมื่อต้องการอัปเดตเว็บ")


def main():
    if any(a in sys.argv for a in ("--toggle", "--auto-on", "--auto-off")):
        return toggle()
    if AUTO and not load_conf().get("auto"):
        return                                       # automatic updates are off (or never set up): nothing to do
    if not (SRC / "server" / "app.py").exists() or not (SRC / "VERSION").exists():
        raise SystemExit("STOPPED: the program files were not found next to this tool.")
    version = (SRC / "VERSION").read_text(encoding="utf-8").strip()
    say(f"DeepDistrict {version} -> PythonAnywhere", "อัปโหลด DeepDistrict ขึ้น PythonAnywhere")
    conf = load_conf()
    pa = sign_in(conf)
    user = pa.user
    domain = conf.get("domain") or (f"{user}.pythonanywhere.com" if pa.host.startswith("www.") else f"{user}.eu.pythonanywhere.com")
    if OWN:
        domain = own_domain(pa, conf)
    if AUTO and site_version(domain).get("version") == version:
        say(f"✓ The website already runs {version}.", "เว็บเป็นเวอร์ชันนี้อยู่แล้ว")
        return
    home = f"/home/{user}"
    site = f"{home}/deepdistrict-web"

    # 1. the web app
    code, apps = pa.call("GET", "webapps/")
    names = {a.get("domain_name") for a in apps} if code == 200 and isinstance(apps, list) else set()
    if domain not in names and not conf.get("domain") and len(names) == 1:
        domain = next(iter(names))                  # the one website on this account (e.g. made by hand): use it
        conf["domain"] = domain
        save_conf(conf)
        say(f"✓ Using the website already on this account: {domain}", "ใช้เว็บที่มีอยู่แล้วในบัญชีนี้")
    if domain not in names and (AUTO or WEBPW):
        raise SystemExit(f"! Website not updated: {domain} was not found on PythonAnywhere — choose 7. / ไม่พบเว็บ — เลือก 7")
    if domain not in names:
        say(f"Creating the website {domain} …", "กำลังสร้างเว็บ")
        ok, why = create_webapp(pa, domain)
        if not ok:
            raise SystemExit(f"STOPPED: PythonAnywhere did not create the website ({why}).\n"
                             "  Create it by hand once: Web -> Add a new web app -> Next -> Manual configuration -> newest Python -> Next,\n"
                             "  then choose 7 again (everything else is done for you).\n"
                             "  หยุด: สร้างเว็บอัตโนมัติไม่ได้ — สร้างเองครั้งเดียว: Web -> Add a new web app -> Manual configuration ->\n"
                             "  Python ตัวเลขสูงสุด แล้วเลือก 7 ใหม่")

    # 2. the data — uploaded only if the website has none yet; never replaced afterwards
    data_names = pa.listdir(f"{site}/server/data") or set()
    has_data = "deepdistrict.db" in data_names
    if has_data:
        say("✓ The website already has its data — it is kept exactly as it is (staff work there).",
            "เว็บมีข้อมูลอยู่แล้ว — ไม่แตะต้องข้อมูลบนเว็บ")
    elif AUTO or WEBPW:
        raise SystemExit("! Website not updated: it has no data yet — choose 7 (it asks before uploading your data once).\n"
                         "  ยังไม่ได้อัปเดตเว็บ: เว็บยังไม่มีข้อมูล — เลือก 7")
    else:
        old_copies = [d for d in ("DeepDistrict Backups", "deepdistrict-safe-copies") if (pa.listdir(f"{home}/{d}") or set()) & {"deepdistrict-latest.db"} or
                      any(n.endswith(".db") for n in (pa.listdir(f"{home}/{d}") or set()))]
        if old_copies:
            raise SystemExit("STOPPED: the website has no data file, but it has backup copies (" + ", ".join(old_copies) + ").\n"
                             "  Nothing was uploaded, so data entered on the website is not replaced. Send this message for help.\n"
                             "  หยุด: บนเว็บไม่มีไฟล์ข้อมูล แต่มีสำเนาสำรองอยู่ — ไม่ได้อัปโหลดอะไร เพื่อไม่ให้ทับข้อมูลบนเว็บ ส่งข้อความนี้มาให้ช่วยดู")
        copy = local_data()
        say("The website has no data yet. Upload this copy of your data to it? (done only this once)",
            "เว็บยังไม่มีข้อมูล — อัปโหลดสำเนาข้อมูลนี้ขึ้นเว็บไหม (ทำครั้งเดียวเท่านั้น)")
        if not ask("  Upload / อัปโหลด?"):
            raise SystemExit("Nothing uploaded. / ไม่ได้อัปโหลดอะไร")
        blob = copy.read_bytes()
        say(f"Uploading your data ({len(blob) // 1024 // 1024 + 1} MB) …", "กำลังอัปโหลดข้อมูล")
        remote_db = f"{site}/server/data/deepdistrict.db"
        pa.upload(remote_db, blob)
        back = pa.download(remote_db)
        if back is None or sha(back) != sha(blob):
            pa.call("DELETE", "files/path" + urllib.parse.quote(remote_db))
            raise SystemExit("STOPPED: the uploaded data did not match byte for byte, so it was removed from the website. Choose 7 again.\n"
                             "  หยุด: ไฟล์ข้อมูลที่อัปโหลดไม่ตรงกับในเครื่อง จึงลบออกจากเว็บแล้ว — เลือก 7 ใหม่")
        say("✓ Data uploaded and checked byte for byte", "อัปโหลดข้อมูลแล้ว ตรวจตรงกันทุกไบต์")
        has_data = True

    # 3. the program (only the files that changed since the last upload to this website)
    files = program_files()
    done = conf.setdefault("uploaded", {}).setdefault(site, {})     # per program folder (the same for any domain)
    if pa.listdir(f"{site}/server") is None or EVERYTHING:
        done.clear()                                # nothing there yet (or asked for everything)
    todo = [(r, b) for r, b in files if done.get(r) != sha(b)]
    say(f"Uploading the program: {len(todo)} of {len(files)} files changed …", f"กำลังอัปโหลดโปรแกรม {len(todo)} ไฟล์")
    for i, (rel, b) in enumerate(todo, 1):
        pa.upload(f"{site}/{rel}", b)
        done[rel] = sha(b)
        if i % 20 == 0 or i == len(todo):
            save_conf(conf)
            say(f"  {i}/{len(todo)}")
    save_conf(conf)

    # 4. point the web app at the program, HTTPS on, reload
    write_wsgi(pa, domain, site)
    if domain.endswith("pythonanywhere.com") or conf.get("ssl") == domain:
        pa.call("PATCH", f"webapps/{domain}/", data={"force_https": "true"})
    open_to_visitors(pa, domain)
    code, msg = pa.call("POST", f"webapps/{domain}/reload/", timeout=300)
    if code not in (200, 201):
        say(f"! Reload answered {code}: {msg}", "กด Reload บนหน้า Web ของ PythonAnywhere เองอีกครั้ง")
    if not https_and_dns(pa, conf, domain):
        if WEBPW:
            raise SystemExit(f"! {domain} does not open yet (the DNS step above), so the password cannot be set and checked there.\n"
                             "  Nothing was changed. Choose 10 again once the address opens.\n"
                             "  เว็บยังเปิดไม่ได้ (รอขั้น DNS) จึงยังตั้งรหัสไม่ได้ ไม่มีอะไรเปลี่ยน — เลือก 10 อีกครั้งเมื่อเว็บเปิดได้")
        say(f"\n✓ The website is set up as {domain}; it opens as soon as the DNS step above is done.",
            "ตั้งค่าเว็บเรียบร้อย จะเปิดได้เมื่อทำขั้น DNS ด้านบนเสร็จ")
        return

    # 5. check the website itself
    url = f"https://{domain}"
    say(f"Checking {url} …", "กำลังตรวจเว็บ")
    st = {}
    for _ in range(12):
        st = site_version(domain)        # the site may still be starting
        if st.get("version") == version:
            break
        time.sleep(5)
    if st.get("version") != version:
        raise SystemExit(f"! The website did not answer with {version} yet. Open {url} in a minute; if it shows an error,\n"
                         f"  open PythonAnywhere -> Web -> Error log and send the last lines.\n"
                         f"  เว็บยังไม่ตอบเป็นเวอร์ชันใหม่ — รอ 1 นาทีแล้วเปิดดู ถ้าขึ้นข้อผิดพลาด เปิด Web -> Error log แล้วส่งบรรทัดท้าย ๆ มา")
    if WEBPW:
        say(f"✓ The website runs {version}.", "เว็บเป็นเวอร์ชันล่าสุดแล้ว")
        return web_password(pa, domain, site)
    say(f"\n✓ DONE: {url}  is running DeepDistrict {version}", f"เสร็จแล้ว เว็บทำงานเป็นเวอร์ชัน {version}")
    if st.get("setup"):
        say("! The website asks to create a first admin: its data is empty. Do NOT create an account there — send a message for help.",
            "เว็บขอให้สร้างแอดมินคนแรก = ไม่มีข้อมูล อย่าสร้างบัญชี ส่งข้อความมาให้ช่วยดู")
    else:
        say(f"  Back office: {url}/admin/  (same email and password as on this computer)",
            "ระบบหลังบ้าน: ใช้อีเมลและรหัสผ่านเดิม")
    say("  From now on the website holds the live data: staff work there, not on this computer.\n"
        "  Free accounts: every 3 months PythonAnywhere -> Web -> \"Run until 3 months from today\" (they email you first).",
        "ต่อจากนี้ให้ทุกคนใช้งานบนเว็บ ไม่ใช่ในเครื่อง · บัญชีฟรี: ทุก 3 เดือนกด \"Run until 3 months from today\" ที่หน้า Web")
    if not conf.get("auto") and not AUTO:
        say("  Tip: menu 8 turns on automatic website updates (each new version goes online by itself).",
            "เคล็ดลับ: เมนู 8 เปิดอัปเดตเว็บอัตโนมัติ (เวอร์ชันใหม่ขึ้นเว็บเอง)")
    if os.name == "nt" and not YES and not AUTO:
        os.startfile(url + "/admin/")  # noqa: S606 (Windows only)


if __name__ == "__main__":
    main()
