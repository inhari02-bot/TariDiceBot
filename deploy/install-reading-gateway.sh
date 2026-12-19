#!/usr/bin/env bash
# Installs only the bounded public reading pilot. Exits before modifying the
# live configuration unless the observed route and existing auth checks match.
set -Eeuo pipefail
umask 077
app=/opt/tvoy-reading-public
name=tvoy-reading-public
commit=18622b09d711fe50cb021623e37bd227d39a29d2
repo=inhari02-bot/TariDiceBot
caddyfile=/root/Caddyfile
image=node:24-bookworm-slim
origin=https://tvoyrasklad.ru
[ "$(id -u)" = 0 ] || { echo 'Run from the existing VPS administrator session.'; exit 1; }
test -f "$caddyfile"
test -s /root/.deepseek.env
[ ! -e "$app" ] || { echo 'Existing pilot files found; no changes made.'; exit 1; }
grep -qE '^DEEPSEEK_API_KEY=sk-[A-Za-z0-9_-]+[[:space:]]*$' /root/.deepseek.env
test "$(docker inspect -f '{{.HostConfig.NetworkMode}}' caddy)" = host
docker image inspect "$image" >/dev/null
if docker container inspect "$name" >/dev/null 2>&1 || grep -q '^ *\(@tvoy_reading\|reverse_proxy @tvoy_reading\)\b' "$caddyfile"; then
  echo 'Reading gateway already exists; no changes made.'; exit 1
fi
if ss -H -ltn 'sport = :8766' | grep -q .; then echo 'Port already in use; no changes made.'; exit 1; fi
if ! curl -fsS --noproxy '*' --max-time 5 -H "Origin: $origin" -H 'Content-Type: application/json' --data '{"mode":"browser"}' http://127.0.0.1:3131/api/auth/redeem | grep -q '"status":"guest"'; then
 echo 'Current auth check failed; no changes made.'; exit 1
fi
tmp=$(mktemp -d)
changed=0
container=0
rollback(){
 rc=$?
 trap - EXIT INT TERM
 if [ "$rc" -ne 0 ]; then
  if [ "$changed" = 1 ]; then
   cat "$tmp/Caddyfile.previous" > "$caddyfile"
   docker exec caddy caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile >/dev/null 2>&1 || echo 'Caddy original restored to disk; verify reload.'
  fi
  if [ "$container" = 1 ]; then docker rm -f "$name" >/dev/null 2>&1 || true; fi
  rm -f -- "$app/credentials/provider.env"
  echo 'Reading pilot was not activated; existing site configuration kept.'
 fi
 rm -rf -- "$tmp"
 exit "$rc"
}
trap rollback EXIT
trap 'exit 130' INT TERM
cp -p "$caddyfile" "$tmp/Caddyfile.previous"
awk '
 { print }
 $0 ~ /^[[:space:]]*reverse_proxy[[:space:]]+@tvoy_auth[[:space:]]+127[.]0[.]0[.]1:3131[[:space:]]*$/ {
  print "  @tvoy_reading path /api/reading"
  print "  reverse_proxy @tvoy_reading 127.0.0.1:8766"
  n++
 }
 END { if(n!=1)exit 3 }
' "$caddyfile" > "$tmp/Caddyfile.candidate"
docker exec -i caddy caddy validate --config /dev/stdin --adapter caddyfile < "$tmp/Caddyfile.candidate" >/dev/null
install -d -m 0755 "$app" "$app/code"
install -d -m 0700 -o 1000 -g 1000 "$app/state"
install -d -m 0750 -o root -g 1000 "$app/credentials"
install -m 0400 -o 1000 -g 1000 /root/.deepseek.env "$app/credentials/provider.env"
for f in public-reading.mjs public-reading-runner.mjs public-reading-cards.json public-reading.test.mjs; do
 curl -fsS --proto '=https' --max-time 30 "https://raw.githubusercontent.com/$repo/$commit/backend/$f" -o "$tmp/$f"
done
test "$(git hash-object "$tmp/public-reading.mjs")" = 3383960ce17a474b3d30e434c9584c519a4a2dbd
test "$(git hash-object "$tmp/public-reading-runner.mjs")" = 236a019fa961c6d6b04b90a3e75190309388b315
test "$(git hash-object "$tmp/public-reading-cards.json")" = ed803b1692c98c3c64c50839c8cb7c6be84bb2ae
test "$(git hash-object "$tmp/public-reading.test.mjs")" = 392362bd20d9661853efbec4775054272d0e7a00
for f in public-reading.mjs public-reading-runner.mjs public-reading-cards.json public-reading.test.mjs; do
 install -m 0644 "$tmp/$f" "$app/code/$f"
done
docker run --rm --network none --read-only --tmpfs /tmp:rw,noexec,nosuid,size=32m --user 1000:1000 \
 --cap-drop=ALL --security-opt=no-new-privileges -v "$app/code:/app:ro" "$image" node --test /app/public-reading.test.mjs
docker run -d --name "$name" --restart unless-stopped --network host --read-only \
 --tmpfs /tmp:rw,noexec,nosuid,size=32m --cap-drop=ALL --security-opt=no-new-privileges --user 1000:1000 \
 --memory=256m --pids-limit=64 \
 -v "$app/code:/app:ro" -v "$app/state:/state:rw" -v "$app/credentials/provider.env:/run/reading/provider.env:ro" \
 "$image" node /app/public-reading-runner.mjs >/dev/null
container=1
for i in {1..15}; do
 if curl -fsS --noproxy '*' --max-time 2 http://127.0.0.1:8766/healthz >/dev/null; then break; fi
 sleep 1
done
curl -fsS --noproxy '*' --max-time 5 http://127.0.0.1:8766/healthz | grep -q '"ready":true'
cp -p "$tmp/Caddyfile.previous" "$app/Caddyfile.before-reading"
changed=1
cat "$tmp/Caddyfile.candidate" > "$caddyfile"
docker exec caddy caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile >/dev/null
code=$(curl -sS --noproxy '*' --resolve tvoyrasklad.ru:443:127.0.0.1 --max-time 8 -o "$tmp/guest.json" -w '%{http_code}' \
 -H 'Sec-Fetch-Site: same-origin' "$origin/api/reading")
test "$code" = 401
grep -q '"error":"sign-in-required"' "$tmp/guest.json"
curl -fsS --noproxy '*' --resolve tvoyrasklad.ru:443:127.0.0.1 --max-time 8 -H "Origin: $origin" -H 'Content-Type: application/json' \
 --data '{"mode":"browser"}' "$origin/api/auth/redeem" | grep -q '"status":"guest"'
echo 'READING_READY: public route protected, Telegram auth unchanged, pilot limit 3 per day.'
