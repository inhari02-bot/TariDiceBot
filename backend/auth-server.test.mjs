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
  const cookie=verified.headers.get('set-cookie');assert.match(cookie,/Secure; HttpOnly; SameSite=Lax; Max-Age=2592000/);
  assert.ok(store.authenticate(cookie.match(/__Host-tr_session=([^;]+)/)[1]));
  assert.equal((await post('/api/auth/redeem',c)).status,400);
  assert.equal((await fetch(base+'/api/history')).status,404);
 }finally{server.closeAllConnections();await new Promise(r=>server.close(r));store.close()}
});

test('browser return uses private cookies, survives reload and never signs in a separate browser',async()=>{
 const store=createHistory({path:':memory:',key:Buffer.alloc(32,8)});
 const webhookSecret='p'.repeat(32),calls=[];
 const server=makeAuthServer({store,webhookSecret,origin:'https://tvoyrasklad.ru',callTelegram:async(...a)=>calls.push(a)});
 server.listen(0,'127.0.0.1');await once(server,'listening');
 const base='http://127.0.0.1:'+server.address().port;
 const h={'Content-Type':'application/json',Origin:'https://tvoyrasklad.ru'};
 const post=(path,body,more={})=>fetch(base+path,{method:'POST',headers:{...h,...more},body:JSON.stringify(body)});
 const mode={mode:'browser'},redeem='/api/auth/redeem',hook='/api/auth/telegram/webhook';
 const trusted={'x-telegram-bot-api-secret-token':webhookSecret};
 try{
  const a=await post('/api/auth/start',{...mode,provider:'telegram'});assert.equal(a.status,200);
  const c=await a.json();assert.deepEqual(Object.keys(c).sort(),['expiresIn','url']);
  const id=new URL(c.url).searchParams.get('start').slice(5);
  const pending=a.headers.get('set-cookie');
  assert.match(pending,/^__Host-tr_pending=[\w.-]+; Path=\/; Secure; HttpOnly; SameSite=Strict; Max-Age=300$/);
  const [cookieHeader]=pending.split(';');
  const current={Cookie:cookieHeader};
  assert.ok(cookieHeader.includes(id));assert.ok(!c.url.includes(cookieHeader.split('.').at(-1)));
  const noOrigin=(site)=>fetch(base+redeem,{method:'POST',headers:{'Content-Type':'application/json','Sec-Fetch-Site':site},body:JSON.stringify(mode)});
  assert.equal((await noOrigin('same-origin')).status,200);
  assert.equal((await noOrigin('same-site')).status,403);
  assert.equal((await noOrigin('cross-site')).status,403);
  assert.equal((await post(redeem,mode,{Origin:'https://example.test','Sec-Fetch-Site':'same-origin'})).status,403);
  assert.equal((await (await post(redeem,mode)).json()).status,'guest');
  assert.equal((await (await post(redeem,mode,current)).json()).status,'pending');
  assert.equal((await post(redeem,mode,{...current,Origin:'https://example.test'})).status,403);
  const q={callback_query:{id:'query-1',from:{id:123,first_name:'Анна'},message:{message_id:765,chat:{id:123,type:'private'}},data:'auth_'+id}};
  assert.equal((await post(hook,q,trusted)).status,200);
  assert.equal((await post(hook,q,trusted)).status,200);
  const welcome=calls.filter(([method])=>method==='editMessageText');
  assert.equal(welcome.length,1);assert.equal(welcome[0][1].message_id,765);
  assert.equal(welcome[0][1].reply_markup.inline_keyboard[0][0].url,'https://tvoyrasklad.ru/?telegram_return=1');
  assert.equal((await (await post(redeem,mode)).json()).status,'guest');
  const done=await post(redeem,mode,current);
  assert.deepEqual(await done.json(),{status:'authenticated',displayName:'Анна'});
  const [session,cleared]=done.headers.getSetCookie();
  assert.match(session,/^__Host-tr_session=.*; Path=\/; Secure; HttpOnly; SameSite=Lax; Max-Age=2592000$/);
  assert.match(cleared,/^__Host-tr_pending=;.*Max-Age=0$/);
  const sessionHeader={Cookie:session.split(';')[0]};
  const renew=await post(redeem,mode,sessionHeader);
  assert.deepEqual(await renew.json(),{status:'authenticated',displayName:'Анна'});
  assert.equal(renew.headers.getSetCookie()[0],session);
  const realNow=Date.now;try{const initial=realNow();Date.now=()=>initial+2*86400000;assert.ok(store.authenticate(sessionHeader.Cookie.split('=')[1]));Date.now=()=>initial+29*86400000;const extended=await post(redeem,mode,sessionHeader);assert.equal((await extended.json()).status,'authenticated');Date.now=()=>initial+31*86400000;assert.ok(store.authenticate(sessionHeader.Cookie.split('=')[1]));}finally{Date.now=realNow;}
  const logout=redeem;
  assert.equal((await post(logout,{mode:'logout'}, {...sessionHeader,Origin:'https://example.test'})).status,403);
  const left=await post(logout,{mode:'logout'},sessionHeader);
  assert.deepEqual(await left.json(),{status:'guest'});
  assert.equal(left.headers.getSetCookie().length,2);
  assert.ok(left.headers.getSetCookie().every(cookie=>cookie.endsWith('Max-Age=0')));
  const afterLogout=await post(redeem,mode,sessionHeader);assert.deepEqual(await afterLogout.json(),{status:'guest'});assert.equal(afterLogout.headers.getSetCookie().length,0);
  assert.equal((await (await post(redeem,mode,current)).json()).status,'expired');
 }finally{server.closeAllConnections();await new Promise(r=>server.close(r));store.close()}
});
