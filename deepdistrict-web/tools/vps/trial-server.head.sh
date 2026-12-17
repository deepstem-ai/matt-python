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
