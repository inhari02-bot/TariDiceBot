import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {createPublicReading} from './public-reading.mjs';
const origin='https://tvoyrasklad.ru';
const authURL='http://127.0.0.1:3131/api/auth/redeem';
const key=readFileSync('/run/reading/provider.env','utf8').match(/^DEEPSEEK_API_KEY=(sk-[A-Za-z0-9_-]+)\s*$/m)?.[1];
if(!key)throw Error('Provider credentials are unavailable');
const cardCatalog=Object.freeze(JSON.parse(readFileSync(new URL('./public-reading-cards.json',import.meta.url),'utf8')));
async function authenticate(token){
 if(typeof token!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(token))return null;
 const response=await fetch(authURL,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',Cookie:'__Host-tr_session='+token},body:'{"mode":"browser"}',redirect:'error',signal:AbortSignal.timeout(3000)});
 if(!response.ok)throw Error('Auth service unavailable');
 if((await response.json()).status!=='authenticated')return null;
 // Only a digest of the local session is used for quota bookkeeping.
 return createHash('sha256').update(token).digest('hex');
}
const route=createPublicReading({enabled:true,origin,key,cardCatalog,authenticate,dbPath:'/state/reading-quota.sqlite',daily:3,perAccount:2});
const server=createServer({requestTimeout:12000,headersTimeout:8000,maxHeaderSize:8192},async(req,res)=>{
 try{
  if(req.method==='GET'&&req.url==='/healthz'){res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end('{"ready":true}');return;}
  if(await route(req,res))return;
  res.writeHead(404,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end('{"error":"not-found"}');
 }catch{if(!res.headersSent){res.writeHead(500,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end('{"error":"unavailable"}');}else res.destroy();}
});
server.listen(8766,'127.0.0.1',()=>console.info('Reading gateway ready'));
const stop=()=>server.close(()=>route.close());
process.on('SIGTERM',stop);process.on('SIGINT',stop);
