#!/bin/bash
# =====================================================================================================
#  DeepDistrict — trial server on a new VPS (Ubuntu 24.04). DigitalOcean: paste ALL of this into "User data".
#
#  1) Change the line below to your own setup code (8+ characters, letters and numbers).
#  2) Create the server. Wait about 5 minutes.
#  3) Open  http://<server IP>/  → it moves to a secure https://<ip>.sslip.io address → setup page.
#
#  Trial: the program may NOT reach the internet (no LINE, email, Google, AI) — customers receive nothing.
#  Your domain and LINE OA are not touched. Delete the server when the trial is over.
# =====================================================================================================
SETUP_CODE="CHANGE-ME"

exec > /var/log/deepdistrict-setup.log 2>&1
set -x
export DEBIAN_FRONTEND=noninteractive
BASE=/opt/deepdistrict

apt-get update -y
apt-get install -y python3 ufw unattended-upgrades curl
if ! apt-get install -y caddy; then                       # Caddy (HTTPS) from its official repository if Ubuntu lacks it
  apt-get install -y debian-keyring debian-archive-keyring apt-transport-https gnupg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' > /etc/apt/sources.list.d/caddy-stable.list
  apt-get update -y && apt-get install -y caddy
fi

# firewall: only SSH, web (80) and secure web (443) come in
ufw allow OpenSSH; ufw allow 80/tcp; ufw allow 443/tcp; ufw --force enable

# a plain user for the program; program and data under /opt/deepdistrict
id dd >/dev/null 2>&1 || useradd --system --create-home --home-dir /home/dd --shell /usr/sbin/nologin dd
mkdir -p "$BASE/data"
printf '%s' "$SETUP_CODE" > "$BASE/setup-code"; chmod 600 "$BASE/setup-code"

# HTTPS without a domain: <ip-with-dashes>.sslip.io always points to this server's IP
IP=$(curl -s --max-time 5 http://169.254.169.254/metadata/v1/interfaces/public/0/ipv4/address)
[ -n "$IP" ] || IP=$(curl -s --max-time 10 https://api.ipify.org)
[ -n "$IP" ] || IP=$(hostname -I | awk '{print $1}')
HOST="$(echo "$IP" | tr . -).sslip.io"
echo "$HOST" > "$BASE/address"
cat > /etc/caddy/Caddyfile <<EOF
$HOST {
	encode gzip
	reverse_proxy 127.0.0.1:8000
}
http://$IP {
	redir https://$HOST{uri}
}
EOF
systemctl restart caddy

# the DeepDistrict program (started by the setup page). It may talk only to this machine: nothing leaves the server.
cat > /etc/systemd/system/deepdistrict.service <<EOF
[Unit]
Description=DeepDistrict (trial)
After=network.target

[Service]
User=dd
Group=dd
WorkingDirectory=$BASE/deepdistrict-web
Environment=DD_DATA_DIR=$BASE/data DD_SAFE_DIR=$BASE/data/safe-copies DD_NO_IMPORT=1 DD_SEED=0 DD_SEED_PHOTOS=0 PYTHONUNBUFFERED=1
ExecStart=/usr/bin/python3 server/app.py 8000
Restart=always
RestartSec=3
IPAddressDeny=any
IPAddressAllow=localhost

[Install]
WantedBy=multi-user.target
EOF

# the one-time setup page
cat > /etc/systemd/system/deepdistrict-setup.service <<EOF
[Unit]
Description=DeepDistrict one-time setup page
After=network.target

[Service]
Environment=DD_BASE=$BASE
ExecStart=/usr/bin/python3 $BASE/setup_page.py $BASE/setup-code
Restart=on-failure

[Install]
WantedBy=multi-user.target
EOF

cat > "$BASE/setup_page.py" <<'DD_SETUP_PAGE_END'
#!/usr/bin/env python3
"""DeepDistrict — one-time setup page for a new VPS (runs once, then switches itself off).

The VPS script (trial-server.sh) starts this page on 127.0.0.1:8000 behind Caddy (HTTPS). The owner opens the
address, types the setup code they chose, picks the DeepDistrict Kit .zip and, if they want, a copy of the database
(deepdistrict-latest.db). The page then:
  - unpacks only the deepdistrict-web program from the kit (never server/data or server/real_data);
  - copies the database file as it is (checked: SQLite, integrity ok; counts shown) — no record is changed;
  - starts the DeepDistrict service and switches this page off for good.
Standard library only. Usage: setup_page.py <code-file>
"""
import hmac
import io
import os
import shutil
import sqlite3
import subprocess
import sys
import threading
import time
import zipfile
from email.parser import BytesParser
from email.policy import HTTP
from html import escape
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

BASE = Path(os.environ.get("DD_BASE", "/opt/deepdistrict"))
APP = BASE / "deepdistrict-web"
DATA = BASE / "data"
MAX_BYTES = 600 * 1024 * 1024
CODE = Path(sys.argv[1]).read_text(encoding="utf-8").strip() if len(sys.argv) > 1 else ""
CODE_OK = len(CODE) >= 8 and CODE != "CHANGE-ME"
state = {"bad": 0, "done": False}
lock = threading.Lock()

PAGE = """<!doctype html><html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>DeepDistrict setup</title><style>
body{{margin:0;font:16px/1.6 system-ui,-apple-system,"Segoe UI",sans-serif;background:#f4f6fb;color:#172033}}
main{{max-width:560px;margin:40px auto;padding:0 16px}}
.card{{background:#fff;border-radius:16px;padding:28px;box-shadow:0 10px 30px rgba(20,30,60,.08)}}
h1{{font-size:1.4rem;margin:0 0 4px}} .muted{{color:#5b6475;font-size:.92rem}}
label{{display:block;font-weight:600;margin:18px 0 6px}} input{{width:100%;box-sizing:border-box;font:inherit;padding:10px;border:1px solid #cfd6e4;border-radius:10px;background:#fff}}
button{{margin-top:22px;width:100%;font:inherit;font-weight:700;padding:13px;border:0;border-radius:12px;background:#2350e6;color:#fff;cursor:pointer}}
.ok{{background:#e9f8ef;border:1px solid #9bd8b2;border-radius:12px;padding:14px 16px}} .bad{{background:#fff1f0;border:1px solid #f2b8b5;border-radius:12px;padding:14px 16px}}
table{{border-collapse:collapse;margin-top:10px}} td{{padding:4px 14px 4px 0}}
</style></head><body><main><div class="card">{body}</div></main></body></html>"""

FORM = """<h1>ติดตั้ง DeepDistrict บนเครื่องใหม่</h1><p class="muted">Set up DeepDistrict on this new server</p>
{msg}<form method="post" enctype="multipart/form-data">
<label>รหัสติดตั้ง (ที่ตั้งไว้ในสคริปต์) · Setup code</label><input name="code" type="password" required autocomplete="off">
<label>ไฟล์ชุดติดตั้ง DeepDistrict-Kit-….zip · Kit file</label><input name="kit" type="file" accept=".zip" required>
<label>สำเนาฐานข้อมูล deepdistrict-latest.db (ไม่ใส่ก็ได้ = เริ่มระบบว่าง) · Database copy (optional)</label><input name="db" type="file" accept=".db">
<button>ติดตั้ง · Install</button>
<p class="muted">ไฟล์ส่งผ่าน HTTPS · ข้อมูลถูกคัดลอกตามเดิมทุกไบต์ ไม่มีการแก้ไขรายการใด</p></form>"""


def page(body):
    return PAGE.format(body=body).encode("utf-8")


def parse_form(handler):
    n = int(handler.headers.get("Content-Length") or 0)
    if n <= 0 or n > MAX_BYTES:
        raise ValueError("ไฟล์ใหญ่เกินไปหรือไม่มีไฟล์ · upload too large or empty")
    raw = handler.rfile.read(n)
    msg = BytesParser(policy=HTTP).parsebytes(b"Content-Type: " + handler.headers["Content-Type"].encode() + b"\r\n\r\n" + raw)
    out = {}
    for part in msg.iter_parts():
        name = part.get_param("name", header="content-disposition")
        if name:
            out[name] = (part.get_filename(), part.get_payload(decode=True) or b"")
    return out


def unpack_kit(data):
    z = zipfile.ZipFile(io.BytesIO(data))
    names = z.namelist()
    root = next((n[: -len("server/app.py")] for n in names if n.endswith("deepdistrict-web/server/app.py")), None)
    if root is None:
        raise ValueError("ไม่พบโปรแกรม DeepDistrict ในไฟล์ zip นี้ · this zip is not a DeepDistrict kit")
    tmp = BASE / "deepdistrict-web.new"
    shutil.rmtree(tmp, ignore_errors=True)
    for n in names:
        if not n.startswith(root) or n.endswith("/"):
            continue
        rel = n[len(root):]
        if rel.startswith(("server/data/", "server/real_data/")) or ".." in Path(rel).parts or rel.startswith("/"):
            continue
        dest = tmp / rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        with z.open(n) as src, open(dest, "wb") as fh:
            shutil.copyfileobj(src, fh)
    old = BASE / "deepdistrict-web.old"
    shutil.rmtree(old, ignore_errors=True)
    if APP.exists():
        APP.rename(old)
    tmp.rename(APP)
    return (APP / "VERSION").read_text(encoding="utf-8").strip() if (APP / "VERSION").exists() else "?"


def place_db(data):
    if not data.startswith(b"SQLite format 3\x00"):
        raise ValueError("ไฟล์ฐานข้อมูลไม่ใช่ไฟล์ SQLite · the database file is not a SQLite file")
    DATA.mkdir(parents=True, exist_ok=True)
    tmp = DATA / ".upload.db"
    tmp.write_bytes(data)
    con = sqlite3.connect(f"file:{tmp}?mode=ro", uri=True)
    try:
        if con.execute("PRAGMA integrity_check").fetchone()[0] != "ok":
            raise ValueError("ไฟล์ฐานข้อมูลเสียหาย · the database file is damaged")
        counts = dict(con.execute("SELECT col, COUNT(*) FROM records WHERE archived=0 GROUP BY col").fetchall())
    finally:
        con.close()
    target = DATA / "deepdistrict.db"
    if target.exists():
        target.rename(DATA / f"deepdistrict-before-{time.strftime('%Y%m%d-%H%M%S')}.db")
    for extra in ("-wal", "-shm"):
        p = Path(str(target) + extra)
        if p.exists():
            p.unlink()
    tmp.rename(target)
    return counts


def finish_later():
    time.sleep(2)
    for cmd in (["chown", "-R", "dd:dd", str(BASE)], ["systemctl", "enable", "--now", "deepdistrict"],
                ["systemctl", "disable", "--now", "deepdistrict-setup"]):
        try:
            subprocess.run(cmd, check=False)
        except OSError as e:
            sys.stderr.write(f"setup: {cmd[0]} failed: {e}\n")


class Handler(BaseHTTPRequestHandler):
    def send(self, code, body):
        self.send_response(code)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if not CODE_OK:
            return self.send(200, page('<h1>ยังไม่ได้ตั้งรหัสติดตั้ง</h1><p class="bad">ในสคริปต์ต้องเปลี่ยน SETUP_CODE เป็นรหัสของคุณ (อย่างน้อย 8 ตัว) '
                                       'แล้วสร้างเครื่องใหม่ · Set SETUP_CODE in the script (8+ characters) and create the server again.</p>'))
        if state["done"]:
            return self.send(200, page('<h1>ติดตั้งเสร็จแล้ว</h1><p>กำลังเปิดระบบ… รีเฟรชหน้านี้ในอีกครู่</p>'))
        self.send(200, page(FORM.format(msg="")))

    def do_POST(self):
        with lock:
            if not CODE_OK or state["done"]:
                return self.do_GET()
            if state["bad"] >= 10:
                return self.send(403, page('<p class="bad">ใส่รหัสผิดหลายครั้งเกินไป หน้านี้ถูกปิด · Too many wrong codes.</p>'))
            try:
                f = parse_form(self)
                if not hmac.compare_digest((f.get("code", (None, b""))[1]).decode("utf-8", "replace").strip(), CODE):
                    state["bad"] += 1
                    raise ValueError("รหัสติดตั้งไม่ถูกต้อง · wrong setup code")
                kit = f.get("kit", (None, b""))[1]
                if not kit:
                    raise ValueError("กรุณาเลือกไฟล์ชุดติดตั้ง · choose the kit file")
                version = unpack_kit(kit)
                db = f.get("db", (None, b""))[1]
                counts = place_db(db) if db else None
            except zipfile.BadZipFile:
                return self.send(400, page(FORM.format(msg='<p class="bad">ไฟล์ชุดติดตั้งไม่ใช่ไฟล์ zip · the kit file is not a .zip</p>')))
            except (ValueError, sqlite3.DatabaseError) as e:
                return self.send(400, page(FORM.format(msg='<p class="bad">' + escape(str(e)) + "</p>")))
            state["done"] = True
        rows = ""
        if counts is not None:
            names = [("users", "ผู้ใช้ (นักเรียน ผู้ปกครอง ครู)"), ("enrolments", "การลงเรียน"), ("sessions", "บทเรียน"), ("payments", "การชำระเงิน"), ("requests", "คำขอ")]
            rows = "<table>" + "".join(f"<tr><td>{t}</td><td><b>{counts.get(k, 0)}</b></td></tr>" for k, t in names) + "</table>"
        body = (f'<h1>ติดตั้งเสร็จแล้ว ✅</h1><div class="ok">DeepDistrict {escape(version)} ' +
                ("พร้อมสำเนาข้อมูล:" + rows if rows else "แบบระบบว่าง (ยังไม่มีข้อมูล)") +
                '</div><p>อีกประมาณ 10 วินาที เปิด <b>/admin/</b> ของที่อยู่นี้ แล้วเข้าระบบด้วยอีเมลและรหัสผ่านเดิม</p>'
                '<p class="muted">เครื่องทดลองนี้ส่ง LINE / อีเมล / Google ออกไปไม่ได้ จึงไม่มีข้อความถึงลูกค้า · '
                'This trial server cannot send anything to the internet.</p>')
        self.send(200, page(body))
        threading.Thread(target=finish_later, daemon=True).start()

    def log_message(self, fmt, *args):
        sys.stderr.write("setup: " + (fmt % args) + "\n")


if __name__ == "__main__":
    ThreadingHTTPServer(("127.0.0.1", int(os.environ.get("PORT", 8000))), Handler).serve_forever()
DD_SETUP_PAGE_END

systemctl daemon-reload
systemctl enable --now deepdistrict-setup
echo "DeepDistrict setup page ready: https://$HOST/"
