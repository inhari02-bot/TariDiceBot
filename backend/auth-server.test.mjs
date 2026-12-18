import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createHistory} from './history.mjs';
import {makeAuthServer} from './auth-server.mjs';
test('entrypoint mounts Telegram auth and issues a real local session',async()=>{
 const store=createHistory({path:':memory:',key:Buffer.alloc(32,7)});
 const webhookSecret='z'.repeat(32);const calls=[];
 const server=makeAuthServer({store,webhookSecret,origin:'https://tvoyrasklad.ru',callTelegram:async(...a)=>calls.push(a)});
 server.listen(0,'127.0.0.1');await once(server,'listening');
 const base='http://127.0.0.1:'+server.address().port;
 const h={'Content-Type':'application/json',Origin:'https://tvoyrasklad.ru'};
 const post=(path,body,more={})=>fetch(base+path,{method:'POST',headers:{...h,...more},body:JSON.stringify(body)});
 try{
  assert.equal((await fetch(base+'/healthz')).status,200);
  assert.equal((await fetch(base+'/api/auth/start')).status,405);
  const a=await post('/api/auth/start',{provider:'telegram'});assert.equal(a.status,200);const c=await a.json();
  const hook='/api/auth/telegram/webhook',trusted={'x-telegram-bot-api-secret-token':webhookSecret};
  const m={message:{from:{id:123},chat:{id:123,type:'private'},text:'/start auth_'+c.id}};
  assert.equal((await post(hook,m)).status,403);
  assert.equal((await post(hook,m,trusted)).status,200);
  assert.equal(calls[0][0],'sendMessage');
  const q={callback_query:{id:'localtest',from:{id:123},message:{chat:{id:123,type:'private'}},data:'auth_'+c.id}};
  assert.equal((await post(hook,q,trusted)).status,200);
  const verified=await post('/api/auth/redeem',c);assert.equal((await verified.json()).status,'authenticated');
  const cookie=verified.headers.get('set-cookie');assert.match(cookie,/Secure; HttpOnly; SameSite=Strict/);
  assert.ok(store.authenticate(cookie.match(/__Host-tr_session=([^;]+)/)[1]));
  assert.equal((await post('/api/auth/redeem',c)).status,400);
  assert.equal((await fetch(base+'/api/history')).status,404);
 }finally{server.closeAllConnections();await new Promise(r=>server.close(r));store.close()}
});
