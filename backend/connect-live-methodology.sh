#!/usr/bin/env bash
# Connect the existing protected methodology only to the loopback pilot.
set -euo pipefail
umask 077
cd -- "$(dirname -- "$0")"
[[ $(id -u) == 0 ]] || { echo "Run as root"; exit 1; }
[[ -f /etc/systemd/system/tvoy-reading-pilot.service && -f /opt/tvoy-reading/deepseek-live.py ]] || { echo "Pilot not installed"; exit 1; }
[[ -s /root/.tvoy-methodology/active.json && -s /root/.deepseek.env && -s /etc/tvoy-reading/admin-token ]] || { echo "Existing protected inputs missing"; exit 1; }
# Exercise the exact loader against the existing file; never print its contents.
TVOY_METHODOLOGY=/root/.tvoy-methodology/active.json python3 - <<'PY'
import runpy
try:
    mod = runpy.run_path("deepseek-live.py")
    mod["methodology"]()
except Exception:
    print("Methodology validation failed; no changes made")
    raise SystemExit(1)
print("Methodology JSON validated")
PY
python3 -m py_compile deepseek-live.py
install -d -m 0755 /etc/systemd/system/tvoy-reading-pilot.service.d
cat > /etc/systemd/system/tvoy-reading-pilot.service.d/methodology.conf <<'UNIT'
[Service]
LoadCredential=
LoadCredential=deepseek.env:/root/.deepseek.env
LoadCredential=admin-token:/etc/tvoy-reading/admin-token
LoadCredential=methodology.txt:/root/.tvoy-methodology/active.json
UNIT
cat > /etc/systemd/system/tvoy-reading-methodology.path <<'UNIT'
[Unit]
Description=Watch previously installed private methodology for changes
[Path]
PathChanged=/root/.tvoy-methodology/active.json
Unit=tvoy-reading-methodology.service
[Install]
WantedBy=multi-user.target
UNIT
cat > /etc/systemd/system/tvoy-reading-methodology.service <<'UNIT'
[Unit]
Description=Reload private methodology in the isolated reading pilot
[Service]
Type=oneshot
ExecStart=/usr/bin/systemctl try-restart tvoy-reading-pilot.service
UNIT
chmod 0644 /etc/systemd/system/tvoy-reading-pilot.service.d/methodology.conf /etc/systemd/system/tvoy-reading-methodology.{service,path}
install -m 0644 deepseek-live.py /opt/tvoy-reading/deepseek-live.py
systemctl daemon-reload
systemctl enable --now tvoy-reading-methodology.path
systemctl restart tvoy-reading-pilot.service
# Wait for initial config fetch; no paid generation or website modification.
for i in {1..20}; do
    if status=$(curl -fs --max-time 2 http://127.0.0.1:8765/health); then
        if python3 -c 'import json,sys; s=json.loads(sys.argv[1]); sys.exit(not(s["ready"] and s["sync_ok"] and s["config_version"]>=2))' "$status"; then
            echo "$status"; exit 0
        fi
    fi
    sleep 1
done
curl -fsS --max-time 2 http://127.0.0.1:8765/health; echo
echo "Pilot updated; readiness or automatic config sync still needs verification"
