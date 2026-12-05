import {createServer} from 'node:http';
import {createBotFlow} from './bot-core.mjs';
import {createTelegramAdapter,BOT_LINK} from './telegram.mjs';
import {createAccounts} from './accounts.mjs';
const COOKIE='__Host-tarot_session';
export function createService({siteUrl,token,webhookSecret,documents,dbPath,fetchImpl=fetch,clock=Date.now}){
 const origin=new URL(siteUrl).origin;if(!siteUrl.startsWith('https://'))throw Error('HTTPS required');
 const accounts=createAccounts(dbPath,{clock});
 let bot;const flow=createBotFlow({clock,documents,checkMembership:(p,s)=>p==='telegram'?bot.isMember(s):false});
 bot=createTelegramAdapter({token,webhookSecret,channel:'@TarotDice',channelUrl:'https://t.me/TarotDice',siteUrl,flow,fetchImpl,getAccess:(p,s)=>accounts.access(accounts.identity(p,s))});
 const cookie=req=>req.headers.cookie?.split(';').map(s=>s.trim()).find(s=>s.startsWith(COOKIE+'='))?.slice(COOKIE.length+1);
 const limits=new Map();function allow(key){const now=clock();for(const [k,v] of limits)if(v.until<=now)limits.delete(k);if(!limits.has(key)&&limits.size>=10000)return false;const v=limits.get(key)||{n:0,until:now+60000};v.n++;limits.set(key,v);return v.n<=30}
 async function body(req){let n=0,b='';for await(const c of req){n+=c.length;if(n>65536)throw Error('Body too large');b+=c}return JSON.parse(b||'{}')}
 const server=createServer(async(req,res)=>{
  function reply(status,value,headers={}){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers});res.end(JSON.stringify(value))}
  try {
   const path=new URL(req.url,origin).pathname;
   if(req.method==='POST'&&path==='/api/telegram/webhook'){await bot.handle(await body(req),req.headers['x-telegram-bot-api-secret-token']);return reply(200,{ok:true})}
   if(!path.startsWith('/api/'))return reply(404,{error:'not_found'});
   const current=accounts.session(cookie(req));
   if(req.method==='GET'&&path==='/api/me')return reply(200,{account:current?accounts.access(current):null});
   if(req.method!=='POST'||req.headers.origin!==origin||!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))return reply(403,{error:'forbidden'});
   if(!allow(req.socket.remoteAddress+':'+path))return reply(429,{error:'rate_limited'});
   const b=await body(req);
   if(path==='/api/auth/start'){if(b.provider!=='telegram'||!['login','link'].includes(b.purpose))return reply(400,{error:'unsupported'});if(b.purpose==='link'&&!current)return reply(401,{error:'login_required'});const code=flow.begin({provider:b.provider,purpose:b.purpose,owner:b.purpose==='link'?current:null,browserSecret:b.browserSecret});return reply(200,{code,url:BOT_LINK+'?start='+code})}
   if(path==='/api/auth/finish'){let r;try{r=flow.redeem(b.code,b.browserSecret)}catch{return reply(409,{error:'not_ready_or_expired'})}const result=accounts.complete(r,current);return reply(200,{account:result.account},{'Set-Cookie':COOKIE+'='+result.token+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=2592000'})}
   if(path==='/api/logout'){accounts.logout(cookie(req));return reply(200,{ok:true},{'Set-Cookie':COOKIE+'=; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=0'})}
   return reply(404,{error:'not_found'});
  }catch{return reply(400,{error:'request_failed'})}
 });
 return {server,accounts};
}
if(process.argv[1]&&import.meta.url===new URL('file://'+process.argv[1]).href){
 const siteUrl=process.env.SITE_URL;
 if(process.env.AUTH_DOCUMENTS_APPROVED!=='yes')throw Error('Approve actual legal documents before enabling registration');
 const documents={agreement:{version:process.env.TERMS_VERSION,url:new URL('terms.html',siteUrl).href},privacyConsent:{version:process.env.CONSENT_VERSION,url:new URL('consent.html',siteUrl).href}};
 const {server}=createService({siteUrl,token:process.env.TELEGRAM_TOKEN,webhookSecret:process.env.TELEGRAM_WEBHOOK_SECRET,documents,dbPath:process.env.DB_PATH||'accounts.sqlite'});
 server.listen(Number(process.env.PORT||8080),'127.0.0.1');
}
