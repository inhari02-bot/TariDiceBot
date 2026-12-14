#!/usr/bin/env bash
# One-time synthetic DeepSeek methodology updater. Never auto-executes GitHub code.
set -euo pipefail
umask 077
test "$(id -u)" = 0
test -s /root/.deepseek.env || { echo 'STOP: existing DeepSeek key file not found'; exit 1; }
git -C /root/TariDiceBot rev-parse --git-dir >/dev/null
test -d /srv/tvoy-rasklad || { echo 'STOP: website directory missing'; exit 1; }
command -v openssl >/dev/null
command -v python3 >/dev/null
command -v flock >/dev/null
D=/root/.tvoy-methodology
install -d -m 700 "$D"
if [ ! -e "$D/key.pem" ] && [ ! -e "$D/cert.pem" ]; then
  openssl req -x509 -newkey rsa:3072 -nodes -subj '/CN=tvoy-rasklad-methodology/' -days 3650 -keyout "$D/key.pem" -out "$D/cert.pem" 2>/dev/null
fi
test -s "$D/key.pem" && test -s "$D/cert.pem"
chmod 600 "$D/key.pem" "$D/cert.pem"
# Only public certificate goes into the web directory.
install -m 644 "$D/cert.pem" /srv/tvoy-rasklad/deepseek-methodology-public.pem
# Preserve existing cron entries and replace only the known test worker.
oldcron=$(crontab -l 2>/dev/null || true)
target=/root/tvoy-test-worker.py
if printf '%s\n' "$oldcron" | grep -q 'tvoy-test-worker.py'; then
  target=$(printf '%s\n' "$oldcron" | grep -oE '/[A-Za-z0-9._/-]+/tvoy-test-worker\.py' | sort -u)
  case "$target" in /root/*/tvoy-test-worker.py|/root/tvoy-test-worker.py|/usr/local/bin/tvoy-test-worker.py|/opt/*/tvoy-test-worker.py) ;; *) echo 'STOP: unexpected worker path'; exit 1;; esac
  case "$target" in *$'\n'*) echo 'STOP: multiple worker paths'; exit 1;; esac
fi
if [ -e "$target" ]; then
  cp -p "$target" "$D/worker-backup-$(date +%Y%m%d-%H%M%S).py"
fi
tmp=$(mktemp "$D/worker.XXXXXX")
trap 'rm -f "$tmp"' EXIT
cat > "$tmp" <<'PYTHON_WORKER'
import json, os, subprocess, pathlib, datetime, urllib.request, re
P=pathlib.Path('/root/.tvoy-test-state.json')
OUT=pathlib.Path('/srv/tvoy-rasklad/deepseek-test-status.json')
def save(p,obj,mode):
    tmp=p.with_name(p.name+'.tmp')
    with open(tmp,'w') as f: json.dump(obj,f,ensure_ascii=False)
    os.chmod(tmp,mode)
    os.replace(tmp,p)
import base64
METHOD=pathlib.Path('/root/.tvoy-methodology')
METHOD_STATUS=pathlib.Path('/srv/tvoy-rasklad/deepseek-methodology-status.json')
DEFAULT={'version':0,'prompt':'Интерпретируй вымышленные карты Таро по-русски как символы для рефлексии. Не выдумывай факты, астрологию или предсказания. Ответ конкретный, без шаблонов.'}
def load_method(git, commit):
    cache=METHOD/'active.json'
    def valid(obj):
        return isinstance(obj,dict) and type(obj.get('version')) is int and 1<=obj['version']<=2147483647 and isinstance(obj.get('prompt'),str) and 20<=len(obj['prompt'].encode('utf-8'))<=24000
    active=DEFAULT
    if cache.exists():
        try:
            candidate=json.loads(cache.read_text())
            if valid(candidate):active=candidate
        except (OSError,ValueError):pass
    status='waiting' if not active['version'] else 'cached'
    try:
        path=commit+':backend/methodology.cms.b64'
        size=int(subprocess.check_output(git+['cat-file','-s',path],timeout=10,stderr=subprocess.DEVNULL))
        if not 1<=size<=50000:raise ValueError('size')
        envelope=base64.b64decode(subprocess.check_output(git+['show',path],timeout=10).strip(),validate=True)
        raw=subprocess.run(['/usr/bin/openssl','cms','-decrypt','-binary','-inform','DER','-recip',str(METHOD/'cert.pem'),'-inkey',str(METHOD/'key.pem')],input=envelope,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,check=True,timeout=10).stdout
        candidate=json.loads(raw)
        if not valid(candidate):raise ValueError('schema')
        if candidate['version']>active['version']:
            save(cache,candidate,0o600)
            active=candidate
        status='ready' if candidate['version']==active['version'] else 'cached'
    except (OSError,ValueError,subprocess.SubprocessError):pass
    save(METHOD_STATUS,{'version':active['version'],'status':status,'mode':'synthetic-test','checked_at':datetime.datetime.now(datetime.timezone.utc).isoformat()},0o644)
    return active

def main():
    git=['git','-C','/root/TariDiceBot']
    ref='refs/remotes/origin/deepseek-integration'
    subprocess.run(git+['fetch','--quiet','origin','refs/heads/deepseek-integration:'+ref],check=True,timeout=60)
    commit=subprocess.check_output(git+['rev-parse',ref],timeout=10).decode().strip()
    methodology=load_method(git,commit)
    q=json.loads(subprocess.check_output(git+['show',commit+':backend/test-request.json'],timeout=10))
    if 'methodology_version' in q and q['methodology_version']!=methodology['version']:return
    i=q['id']
    if type(i)!=int or not 1<=i<=20:return
    day=datetime.datetime.now(datetime.timezone.utc).date().isoformat()
    state=json.loads(P.read_text()) if P.exists() else {'last':0,'total':0,'day':day,'daily':0}
    if state['day']!=day:state.update(day=day,daily=0)
    if i<=state['last'] or state['total']>=20 or state['daily']>=3:return
    question=q['question']; cards=q['cards']
    if not isinstance(question,str) or not 1<=len(question)<=500 or not isinstance(cards,list) or not 1<=len(cards)<=13 or any(not isinstance(c,str) or len(c)>100 for c in cards):return
    key=pathlib.Path('/root/.deepseek.env').read_text().strip().removeprefix('DEEPSEEK_API_KEY=')
    if not re.fullmatch(r'sk-[A-Za-z0-9_-]+',key):raise ValueError('key format')
    state.update(last=i,total=state['total']+1,daily=state['daily']+1)
    save(P,state,0o600)
    result={'id':i,'status':'error','synthetic':True,'methodology_version':methodology['version']}
    try:
        body={'model':'deepseek-flash','thinking':{'type':'disabled'},'max_tokens':700,'messages':[{'role':'system','content':methodology['prompt']},{'role':'user','content':json.dumps({'question':question,'cards':cards},ensure_ascii=False)}]}
        req=urllib.request.Request('https://api.deepseek.com/chat/completions',data=json.dumps(body).encode(),headers={'Authorization':'Bearer '+key,'Content-Type':'application/json'})
        class NoRedirect(urllib.request.HTTPRedirectHandler):
            def redirect_request(self,*args,**kwargs):return None
        with urllib.request.build_opener(NoRedirect()).open(req,timeout=75) as r:data=json.loads(r.read(100000))
        reading=data['choices'][0]['message']['content']
        if not isinstance(reading,str) or not reading.strip():raise ValueError('empty')
        result.update(status='ok',reading=reading.replace(key,'[redacted]'),usage={k:v for k,v in data.get('usage',{}).items() if k in ('prompt_tokens','completion_tokens','total_tokens') and type(v)==int})
    except Exception as e:result['error']=type(e).__name__
    save(OUT,result,0o644)
if __name__=='__main__':main()

PYTHON_WORKER
python3 -c 'import sys; compile(open(sys.argv[1]).read(),sys.argv[1],"exec")' "$tmp"
install -m 700 "$tmp" "$target.new"
mv -f "$target.new" "$target"
if ! printf '%s\n' "$oldcron" | grep -q 'tvoy-test-worker.py'; then
  { printf '%s\n' "$oldcron"; printf '%s\n' '*/2 * * * * /usr/bin/flock -n /run/lock/tvoy-test.lock /usr/bin/python3 /root/tvoy-test-worker.py >> /root/tvoy-test.log 2>&1'; } | crontab -
fi
printf '\nMETHODOLOGY_SETUP_OK\n'
printf 'Public certificate SHA256: '
openssl x509 -in "$D/cert.pem" -noout -fingerprint -sha256
printf 'Existing DeepSeek key preserved; original quota/state intact.\n'
printf 'No production routes or containers changed.\n'

