#!/usr/bin/env bash
set -Eeuo pipefail
umask 077
app=/opt/tvoy-reading-public
name=tvoy-reading-public
target="$app/code/public-reading.mjs"
old=3383960ce17a474b3d30e434c9584c519a4a2dbd
new=ec45e71fa466cbd15402e8745d7e8641280e3c94
test "$(id -u)" = 0
installed=$(git hash-object "$target")
case "$installed" in "$old"|ab6a933d1690e64b43b63c0350505e5d079b8129) ;; "$new") echo 'READING_V2_ALREADY_INSTALLED'; exit 0;; *) echo 'Unexpected current reading version; no changes made.'; exit 1;; esac
image=$(docker inspect -f '{{.Image}}' "$name")
tmp=$(mktemp -d)
changed=0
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
curl -fsS --proto '=https' --max-time 30 'https://raw.githubusercontent.com/inhari02-bot/TariDiceBot/def0f8117ee4eb57863f15477417c4b2dd1a71b7/backend/public-reading.mjs' -o "$tmp/public-reading.mjs"
test "$(git hash-object "$tmp/public-reading.mjs")" = "$new"
cp -p "$target" "$tmp/previous"
curl -fsS --proto '=https' --max-time 30 'https://raw.githubusercontent.com/inhari02-bot/TariDiceBot/def0f8117ee4eb57863f15477417c4b2dd1a71b7/deploy/public-reading-v2.test.mjs' -o "$tmp/public-reading.test.mjs"
test "$(git hash-object "$tmp/public-reading.test.mjs")" = '6cfdc3d0942d94c8a65c20027afd5253bba2ff73'
chmod 0755 "$tmp"
chmod 0644 "$tmp/public-reading.mjs" "$tmp/public-reading.test.mjs"
docker run --rm --network none --read-only --tmpfs /tmp:rw,noexec,nosuid,size=32m --user 1000:1000 \
 --cap-drop=ALL --security-opt=no-new-privileges -v "$tmp:/app:ro" "$image" node --test /app/public-reading.test.mjs
install -m 0644 "$tmp/public-reading.mjs" "$app/code/.reading.next"
changed=1
mv -f "$app/code/.reading.next" "$target"
docker restart "$name" >/dev/null
ready
code=$(curl -sS --noproxy '*' --connect-timeout 4 --max-time 8 --resolve tvoyrasklad.ru:443:127.0.0.1 -H 'Sec-Fetch-Site: same-origin' -o "$tmp/guest" -w '%{http_code}' https://tvoyrasklad.ru/api/reading)
test "$code" = 401
grep -q '"error":"sign-in-required"' "$tmp/guest"
changed=0
echo 'READING_V2_READY: consent, reading service and guest protection verified.'
