const challengeCookie='__Host-tr_pending';
const sessionCookie='__Host-tr_session';
const attributes='; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=';
const clearChallenge=challengeCookie+'='+attributes+'0';
const clearSession=sessionCookie+'=; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=0';
function readCookie(header,name){
 if(typeof header!=='string')return '';
 const matches=header.split(';').map(part=>part.trim()).filter(part=>part.startsWith(name+'='));
 return matches.length===1?matches[0].slice(name.length+1):'';
}
// Mount behind the existing HTTPS origin, before static-file routing.
export function botAuthApi({login,telegram,authenticate=()=>null,profileName=()=>'',logout=()=>{},renewSession=()=>null,origin='https://tvoyrasklad.ru'}){
 return async function(req,res){
  const path=new URL(req.url,origin).pathname;
  if(!['/api/auth/start','/api/auth/redeem','/api/auth/logout','/api/auth/telegram/webhook'].includes(path))return false;
  const reply=(status,data,cookie)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...(cookie?{'Set-Cookie':cookie}:{})});res.end(JSON.stringify(data));return true};
  if(req.method!=='POST')return reply(405,{error:'Method not allowed'});
  const hook=path.endsWith('/webhook');
  // Some same-origin fetches omit Origin under the page's no-referrer policy.
  // Fetch Metadata is browser-controlled; do not accept same-site subdomains.
  const source=req.headers.origin;
  const sameOriginFetch=(source==null||source==='null')&&req.headers['sec-fetch-site']==='same-origin';
  if(!hook&&source!==origin&&!sameOriginFetch)return reply(403,{error:'Invalid origin'});
  if(!String(req.headers['content-type']||'').startsWith('application/json'))return reply(415,{error:'JSON required'});
  try{
   let size=0;const chunks=[];for await(const chunk of req){size+=chunk.length;if(size>65536)return reply(413,{error:'Request too large'});chunks.push(chunk)}
   const body=JSON.parse(Buffer.concat(chunks).toString('utf8'));
   if(hook){const result=await telegram(body,req.headers['x-telegram-bot-api-secret-token']);return reply(result.status,{ok:result.status===200})}
   if(path.endsWith('/logout')||(path.endsWith('/redeem')&&body.mode==='logout')){
    logout(readCookie(req.headers.cookie,sessionCookie));
    return reply(200,{status:'guest'},[clearSession,clearChallenge]);
   }
   if(path.endsWith('/start')){
    if(body.provider!=='telegram')return reply(400,{error:'Provider unavailable'});
    const challenge=login.start('telegram');
    const url='https://t.me/TarotDiceBot?start=auth_'+challenge.id;
    if(body.mode==='browser'){
     const cookie=challengeCookie+'='+challenge.id+'.'+challenge.browserSecret+attributes+challenge.expiresIn;
     return reply(200,{url,expiresIn:challenge.expiresIn},cookie);
    }
    return reply(200,{...challenge,url})
   }
   if(body.mode==='browser'){
    const pending=readCookie(req.headers.cookie,challengeCookie);
    const token=readCookie(req.headers.cookie,sessionCookie),owner=authenticate(token);
    if(owner){
     const displayName=profileName(owner),renewed=renewSession(token);
     const cookies=[renewed,pending?clearChallenge:null].filter(Boolean);
     return reply(200,{status:'authenticated',...(displayName?{displayName}:{})},cookies.length?cookies:undefined);
    }
    if(!pending)return reply(200,{status:'guest'});
    if(!/^[A-Za-z0-9_-]{43}\.[A-Za-z0-9_-]{43}$/.test(pending))return reply(200,{status:'expired'},clearChallenge);
    const [id,secret]=pending.split('.');
    const result=login.redeem(id,secret);
    if(result.status==='pending')return reply(200,{status:'pending'});
    if(result.status==='authenticated')return reply(200,{status:'authenticated',...(result.displayName?{displayName:result.displayName}:{})},[result.cookie,clearChallenge]);
    return reply(200,{status:'expired'},clearChallenge);
   }
   const result=login.redeem(body.id,body.browserSecret);
   return reply(result.status==='invalid'?400:200,{status:result.status},result.cookie);
  }catch{return reply(400,{error:'Request unavailable'})}
 };
}
