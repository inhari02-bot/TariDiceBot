#!/usr/bin/env bash
# Install only local pilot, no live Caddy/website modification.
set -euo pipefail
umask 077
cd -- "$(dirname -- "$0")"
[[ $(id -u) == 0 ]] || { echo "Run as root"; exit 1; }
[[ -s /root/.deepseek.env ]] || { echo "Existing protected DeepSeek key file not found"; exit 1; }
grep -q '^DEEPSEEK_API_KEY=' /root/.deepseek.env || { echo "Existing key file has unexpected format"; exit 1; }
if systemctl is-active --quiet tvoy-reading-pilot.service; then
  echo "Pilot already active; no changes made"; exit 0
fi
if ss -H -ltn 'sport = :8765' | grep -q .; then
  echo "Port 8765 already in use; no changes made"; exit 1
fi
python3 -m py_compile deepseek-live.py
install -d -m 0755 /opt/tvoy-reading
install -d -m 0700 /etc/tvoy-reading /var/lib/tvoy-reading
install -m 0644 deepseek-live.py /opt/tvoy-reading/deepseek-live.py
if [[ ! -e /var/lib/tvoy-reading/runtime.json ]]; then
  install -m 0600 deepseek-runtime.json /var/lib/tvoy-reading/runtime.json
fi
if [[ ! -s /etc/tvoy-reading/admin-token ]]; then
  python3 -c 'import secrets; print(secrets.token_hex(32))' > /etc/tvoy-reading/admin-token
fi
if [[ ! -e /etc/tvoy-reading/methodology.txt ]]; then
  # Only an empty private placeholder; never copy public or encrypted files blindly.
  install -m 0600 /dev/null /etc/tvoy-reading/methodology.txt
fi
if [[ $# == 1 ]]; then
  source_path=$(realpath -- "$1")
  case "$source_path" in /srv/tvoy-rasklad/*) echo "Public file refused"; exit 1;; esac
  [[ -f "$source_path" && -s "$source_path" ]] || { echo "Private methodology file missing"; exit 1; }
  if [[ "$source_path" != /etc/tvoy-reading/methodology.txt ]]; then
    install -m 0600 "$source_path" /etc/tvoy-reading/methodology.txt
  fi
elif [[ $# != 0 ]]; then
  echo "Pass at most one private methodology path"; exit 1
fi
cat > /etc/systemd/system/tvoy-reading-pilot.service <<'UNIT'
[Unit]
Description=Tvoy Rasklad loopback-only DeepSeek pilot
After=network-online.target
Wants=network-online.target
[Service]
Type=simple
DynamicUser=yes
StateDirectory=tvoy-reading
StateDirectoryMode=0700
RuntimeDirectory=tvoy-reading
LoadCredential=deepseek.env:/root/.deepseek.env
LoadCredential=admin-token:/etc/tvoy-reading/admin-token
LoadCredential=methodology.txt:/etc/tvoy-reading/methodology.txt
ExecStart=/usr/bin/python3 /opt/tvoy-reading/deepseek-live.py
Restart=on-failure
RestartSec=5
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
PrivateTmp=yes
PrivateDevices=yes
RestrictSUIDSGID=yes
UMask=0077
[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable --now tvoy-reading-pilot.service
for i in {1..10}; do
  if curl -fsS --max-time 2 http://127.0.0.1:8765/health; then echo; exit 0; fi
  sleep 1
done
echo "Pilot did not respond; no Caddy changes made"
exit 1
