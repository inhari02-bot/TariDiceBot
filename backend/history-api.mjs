// Same-origin transport adapter. Mount behind real HTTPS authentication.
export function historyApi(store,req,res){
  const reply=(status,body)=>{
    res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
    res.end(JSON.stringify(body));
  };
  const cookies=(req.headers.cookie||'').split(';').map(x=>x.trim());
  const token=cookies.find(x=>x.startsWith('__Host-tr_session='))?.slice('__Host-tr_session='.length);
  const owner=store.authenticate(token);
  if(!owner)return reply(401,{error:'Authentication required'});
  if(req.method!=='GET')return reply(405,{error:'Read only'});
  try{
    const url=new URL(req.url,'https://local.invalid');
    if(url.pathname==='/api/history')return reply(200,{entries:store.list(owner,{limit:Number(url.searchParams.get('limit')??20),offset:Number(url.searchParams.get('offset')??0)})});
    if(url.pathname==='/api/memory')return reply(200,{memory:store.getMemory(owner)});
    const match=url.pathname.match(/^\/api\/history\/([a-f0-9-]{36})$/);
    if(match){const entry=store.get(owner,match[1]);return reply(entry?200:404,entry||{error:'Not found'})}
    return reply(404,{error:'Not found'});
  }catch(e){return reply(e instanceof TypeError?400:e.message==='Consent required'?403:500,{error:'Request unavailable'})}
}
