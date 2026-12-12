import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {createBotLogin} from './bot-login.mjs';
import {telegramAdapter} from './telegram-auth.mjs';
import {botAuthApi} from './bot-auth-api.mjs';
test('integrated Telegram login over HTTP with synthetic identity',async()=>{
 const login=createBotLogin({verifiedLogin(p,s){assert.equal(p,'telegram');assert.equal(s,'42');return {cookie:'__Host-tr_session=test; Path=/; Secure; HttpOnly; SameSite=Strict'}}});
 const secret='x'.repeat(32),calls=[];
 const telegram=telegramAdapter({login,webhookSecret:secret,callTelegram:async(...a)=>calls.push(a)});
 const api=botAuthApi({login,telegram});const server=createServer((req,res)=>api(req,res));await new Promise(r=>server.listen(0,'127.0.0.1',r));
 try{
 const base='http://127.0.0.1:'+server.address().port;
 const post=(path,body,headers={})=>fetch(base+path,{method:'POST',headers:{'Content-Type':'application/json',Origin:'https://tvoyrasklad.ru',...headers},body:JSON.stringify(body)});
 const start=await post('/api/auth/start',{provider:'telegram'});assert.equal(start.status,200);const c=await start.json();
 assert.equal((await (await post('/api/auth/redeem',c)).json()).status,'pending');
 const hook='/api/auth/telegram/webhook', h={'x-telegram-bot-api-secret-token':secret};
 const m={message:{from:{id:42},chat:{id:42,type:'private'},text:'/start auth_'+c.id}};
 assert.equal((await post(hook,m)).status,403);assert.equal((await post(hook,m,h)).status,200);assert.equal(calls[0][0],'sendMessage');
 const query={callback_query:{id:'test',from:{id:42},message:{chat:{id:42,type:'private'}},data:'auth_'+c.id}};
 assert.equal((await post(hook,query,h)).status,200);
 const result=await post('/api/auth/redeem',c);assert.equal((await result.json()).status,'authenticated');assert.match(result.headers.get('set-cookie'),/HttpOnly/);
 assert.equal((await post('/api/auth/redeem',c)).status,400);
 }finally{server.closeAllConnections();await new Promise(r=>server.close(r))}
});
