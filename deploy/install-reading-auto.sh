#!/usr/bin/env bash
set -Eeuo pipefail
umask 077
test "$(id -u)" = 0 || { echo 'Run from the existing VPS administrator session.'; exit 1; }
for cmd in curl openssl systemctl docker flock git; do command -v "$cmd" >/dev/null; done
test -f /opt/tvoy-reading-public/code/public-reading.mjs
docker inspect tvoy-reading-public >/dev/null
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
cat > "$dir/key" <<'RELEASE_PUBLIC'
z1phPW91Z4QLIgRhW4QcUi5cRZS1eLOO3lxCg23nrF5+gZADPzMilQqqovKYc1I1fuD/kTt5kBvLAj3nwAGgBw==
-----BEGIN PUBLIC KEY-----
MCowBQYDK2VwAyEAS4DmaSZz3wrAiRWQMtz/6NbmDDbJUzjY5aDmm81mKJg=
-----END PUBLIC KEY-----
RELEASE_PUBLIC
cat > "$dir/job" <<'RELEASE_JOB'
#!/usr/bin/env bash
set -Eeuo pipefail
umask 077
app=/opt/tvoy-reading-public
name=tvoy-reading-public
target="$app/code/public-reading.mjs"
test "$(id -u)" = 0
exec 9>/run/lock/tvoy-reading-release.lock
flock -n 9 || exit 0
release_base=https://raw.githubusercontent.com/inhari02-bot/TariDiceBot
release_state="$app/release-state"
install -d -m 0700 "$release_state"
image=$(docker inspect -f '{{.Image}}' "$name")
tmp=$(mktemp -d)
changed=0
version=
ready(){
 for _ in {1..20}; do
  if curl -fsS --noproxy '*' --max-time 2 http://127.0.0.1:8766/healthz 2>/dev/null | grep -q '"ready":true'; then return 0; fi
  sleep 1
 done
 return 1
}
finish(){
 rc=$?
 set +e
 if (( changed )); then
  if [[ -n "$version" ]]; then printf '%s\n' "$version" > "$release_state/rejected"; fi
  install -m 0644 "$tmp/previous" "$app/code/.reading.rollback" &&
  mv -f "$app/code/.reading.rollback" "$target" &&
  docker restart "$name" >/dev/null &&
  ready && echo 'Previous reading version restored.' || echo 'Rollback could not be verified.'
 fi
 rm -rf "$tmp"
 exit "$rc"
}
trap finish EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
ready
curl -fsS --proto '=https' --max-time 25 --max-filesize 4096 "$release_base/work/reading-server-release/deploy/reading-release.txt" -o "$tmp/release"
test "$(wc -l < "$tmp/release")" = 2
head -n1 "$tmp/release" > "$tmp/payload"
sed -n '2p' "$tmp/release" | base64 -d > "$tmp/signature"
test "$(wc -c < "$tmp/signature")" = 64
openssl pkeyutl -verify -pubin -inkey /etc/tvoy-reading-release-signing.pub -rawin -in "$tmp/payload" -sigfile "$tmp/signature" >/dev/null
grep -qxE '[1-9][0-9]{0,8} [a-f0-9]{40} [a-f0-9]{64} [a-f0-9]{64}' "$tmp/payload"
read -r version ref module_sum test_sum < "$tmp/payload"
current=0
if [[ -f "$release_state/applied" ]]; then read -r current < "$release_state/applied"; fi
[[ "$current" =~ ^(0|[1-9][0-9]{0,8})$ ]]
(( version > current )) || exit 0
if [[ -f "$release_state/rejected" ]] && [[ "$(cat "$release_state/rejected")" = "$version" ]]; then echo 'Previously rejected release; keeping current version.'; exit 0; fi
if [[ "$current" = 0 ]]; then
 installed=$(git hash-object "$target")
 case "$installed" in 3383960ce17a474b3d30e434c9584c519a4a2dbd|ab6a933d1690e64b43b63c0350505e5d079b8129|ec45e71fa466cbd15402e8745d7e8641280e3c94) ;; *) echo 'Unexpected current reading version; no changes made.'; exit 1;; esac
fi
curl -fsS --proto '=https' --max-time 30 --max-filesize 131072 "$release_base/$ref/backend/public-reading.mjs" -o "$tmp/public-reading.mjs"
curl -fsS --proto '=https' --max-time 30 --max-filesize 131072 "$release_base/$ref/deploy/public-reading-v2.test.mjs" -o "$tmp/public-reading.test.mjs"
printf '%s  %s\n%s  %s\n' "$module_sum" "$tmp/public-reading.mjs" "$test_sum" "$tmp/public-reading.test.mjs" | sha256sum --strict -c -
cp -p "$target" "$tmp/previous"
chmod 0755 "$tmp"
chmod 0644 "$tmp/public-reading.mjs" "$tmp/public-reading.test.mjs"
docker run --rm --network none --read-only --tmpfs /tmp:rw,noexec,nosuid,size=32m --user 1000:1000 \
 --cap-drop=ALL --security-opt=no-new-privileges -v "$tmp:/app:ro" "$image" node --test /app/public-reading.test.mjs
if ! cmp -s "$tmp/public-reading.mjs" "$target"; then
 install -m 0644 "$tmp/public-reading.mjs" "$app/code/.reading.next"
 changed=1
 mv -f "$app/code/.reading.next" "$target"
 docker restart "$name" >/dev/null
 ready
fi
code=$(curl -sS --noproxy '*' --connect-timeout 4 --max-time 8 --resolve tvoyrasklad.ru:443:127.0.0.1 -H 'Sec-Fetch-Site: same-origin' -o "$tmp/guest" -w '%{http_code}' https://tvoyrasklad.ru/api/reading)
test "$code" = 401
grep -q '"error":"sign-in-required"' "$tmp/guest"
printf '%s\n' "$version" > "$release_state/applied.next"
mv -f "$release_state/applied.next" "$release_state/applied"
changed=0
echo "READING_RELEASE_READY: $version"
RELEASE_JOB
cat > "$dir/service" <<'RELEASE_SERVICE'
[Unit]
Description=Install a signed Tvoi Rasklad reading release
After=network-online.target docker.service
Wants=network-online.target
Requires=docker.service

[Service]
Type=oneshot
ExecStart=/usr/local/sbin/tvoy-reading-release
TimeoutStartSec=180
UMask=0077
NoNewPrivileges=yes
RELEASE_SERVICE
cat > "$dir/timer" <<'RELEASE_TIMER'
[Unit]
Description=Check for a signed Tvoi Rasklad reading release

[Timer]
OnBootSec=2min
OnUnitInactiveSec=5min
AccuracySec=15s
Unit=tvoy-reading-release.service

[Install]
WantedBy=timers.target
RELEASE_TIMER
bash -n "$dir/job"
guard(){ if [[ -e "$2" ]] && ! cmp -s "$1" "$2"; then echo "Existing configuration differs; no files changed: $2"; exit 1; fi; }
guard "$dir/key" /etc/tvoy-reading-release-signing.pub
guard "$dir/job" /usr/local/sbin/tvoy-reading-release
guard "$dir/service" /etc/systemd/system/tvoy-reading-release.service
guard "$dir/timer" /etc/systemd/system/tvoy-reading-release.timer
install -m 0644 "$dir/key" /etc/tvoy-reading-release-signing.pub
install -m 0755 "$dir/job" /usr/local/sbin/tvoy-reading-release
install -m 0644 "$dir/service" /etc/systemd/system/tvoy-reading-release.service
install -m 0644 "$dir/timer" /etc/systemd/system/tvoy-reading-release.timer
systemctl daemon-reload
systemctl start tvoy-reading-release.service
test -s /opt/tvoy-reading-public/release-state/applied
systemctl enable --now tvoy-reading-release.timer
systemctl is-active --quiet tvoy-reading-release.timer
echo "READING_AUTO_READY: release $(cat /opt/tvoy-reading-public/release-state/applied), timer active."
