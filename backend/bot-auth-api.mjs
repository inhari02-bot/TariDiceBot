// Mount behind the existing HTTPS origin, before static-file routing.
export function botAuthApi({login,telegram,origin='https://tvoyrasklad.ru'}){
 return async function(req,res){
  const path=new URL(req.url,origin).pathname;
  if(!['/api/auth/start','/api/auth/redeem','/api/auth/telegram/webhook'].includes(path))return false;
  const reply=(status,data,cookie)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...(cookie?{'Set-Cookie':cookie}:{})});res.end(JSON.stringify(data));return true};
  if(req.method!=='POST')return reply(405,{error:'Method not allowed'});
  const hook=path.endsWith('/webhook');
  if(!hook&&req.headers.origin!==origin)return reply(403,{error:'Invalid origin'});
  if(!String(req.headers['content-type']||'').startsWith('application/json'))return reply(415,{error:'JSON required'});
  try{
   let size=0;const chunks=[];for await(const chunk of req){size+=chunk.length;if(size>65536)return reply(413,{error:'Request too large'});chunks.push(chunk)}
   const body=JSON.parse(Buffer.concat(chunks).toString('utf8'));
   if(hook){const result=await telegram(body,req.headers['x-telegram-bot-api-secret-token']);return reply(result.status,{ok:result.status===200})}
   if(path.endsWith('/start')){
    if(body.provider!=='telegram')return reply(400,{error:'Provider unavailable'});
    const challenge=login.start('telegram');
    return reply(200,{...challenge,url:'https://t.me/TarotDiceBot?start=auth_'+challenge.id})
   }
   const result=login.redeem(body.id,body.browserSecret);
   return reply(result.status==='invalid'?400:200,{status:result.status},result.cookie);
  }catch{return reply(400,{error:'Request unavailable'})}
 };
}
