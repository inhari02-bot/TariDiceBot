import json, os, subprocess, pathlib, datetime, urllib.request, re
P=pathlib.Path('/root/.tvoy-test-state.json')
OUT=pathlib.Path('/srv/tvoy-rasklad/deepseek-test-status.json')
def save(p,obj,mode):
    tmp=p.with_name(p.name+'.tmp')
    with open(tmp,'w') as f: json.dump(obj,f,ensure_ascii=False)
    os.chmod(tmp,mode)
    os.replace(tmp,p)
def main():
    git=['git','-C','/root/TariDiceBot']
    ref='refs/remotes/origin/deepseek-integration'
    subprocess.run(git+['fetch','--quiet','origin','refs/heads/deepseek-integration:'+ref],check=True,timeout=60)
    q=json.loads(subprocess.check_output(git+['show',ref+':backend/test-request.json'],timeout=10))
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
    result={'id':i,'status':'error','synthetic':True}
    try:
        body={'model':'deepseek-flash','thinking':{'type':'disabled'},'max_tokens':700,'messages':[{'role':'system','content':'Интерпретируй вымышленные карты Таро по-русски как символы для рефлексии. Не выдумывай факты, астрологию или предсказания. Ответ конкретный, без шаблонов.'},{'role':'user','content':json.dumps({'question':question,'cards':cards},ensure_ascii=False)}]}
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
