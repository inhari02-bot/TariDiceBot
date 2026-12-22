import {createServer} from 'node:http';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHistory} from './history.mjs';
import {createBotLogin} from './bot-login.mjs';
import {telegramAdapter} from './telegram-auth.mjs';
import {botAuthApi} from './bot-auth-api.mjs';

export function makeAuthServer({store, webhookSecret, callTelegram, origin}) {
 const login=createBotLogin(store);
 const telegram=telegramAdapter({login,webhookSecret,callTelegram});
 const api=botAuthApi({login,telegram,origin,authenticate:token=>store.authenticate(token),profileName:owner=>store.displayName(owner),logout:token=>store.logout(token),renewSession:token=>store.renewSession(token)});
 const server=createServer({requestTimeout:12000,headersTimeout:10000},async (req,res)=>{
  try{
   if(req.method==='GET'&&req.url==='/healthz'){res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end('{"ok":true}');return}
   if(await api(req,res))return;
   res.writeHead(404,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end('{"error":"Not found"}');
  }catch{if(!res.headersSent){res.writeHead(500,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end('{"error":"Request unavailable"}')}else if(!res.writableEnded){res.destroy()}}
 });
 return server;
}
function start(env){
 const origin=env.AUTH_ORIGIN??'https://tvoyrasklad.ru';
 if(new URL(origin).origin!==origin||!origin.startsWith('https://'))throw Error('AUTH_ORIGIN must be an HTTPS origin');
 const port=Number(env.AUTH_PORT??3131);
 if(!Number.isInteger(port)||port<1024||port>65535)throw Error('AUTH_PORT is invalid');
 const key=Buffer.from(env.AUTH_DB_KEY_BASE64??'','base64');
 if(key.length!==32)throw Error('A private 32-byte database key is required');
 const token=env.TELEGRAM_BOT_TOKEN;
 if(typeof token!=='string'||!/^\d+:[A-Za-z0-9_-]+$/.test(token))throw Error('Telegram bot token is required');
 const secret=env.TELEGRAM_WEBHOOK_SECRET;
 if(typeof secret!=='string'||!/^[-_A-Za-z0-9]{32,256}$/.test(secret))throw Error('A private webhook secret is required');
 if(!env.AUTH_DB_PATH?.startsWith('/'))throw Error('An absolute, private database path is required');
 const store=createHistory({path:resolve(env.AUTH_DB_PATH),key});
 const callTelegram=async(method,data)=>{
  if(!['sendMessage','answerCallbackQuery','editMessageText'].includes(method))throw Error('Unsupported bot method');
  let r;try{r=await fetch('https://api.telegram.org/bot'+token+'/'+method,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(7000)})}catch{throw Error('Telegram unavailable')}
  if(!r.ok||!(await r.json()).ok)throw Error('Telegram unavailable');
 };
 const server=makeAuthServer({store,webhookSecret:secret,callTelegram,origin});
 server.listen(port,env.AUTH_BIND??'127.0.0.1',()=>console.info('Auth service ready'));
 const stop=()=>server.close(()=>store.close());
 process.on('SIGTERM',stop);process.on('SIGINT',stop);
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)start(process.env);
