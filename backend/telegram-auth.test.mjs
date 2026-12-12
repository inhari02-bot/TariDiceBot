import test from 'node:test';
import assert from 'node:assert/strict';
import {telegramAdapter} from './telegram-auth.mjs';
import {createBotLogin} from './bot-login.mjs';
test('Telegram confirmation requires valid webhook and private chat',async()=>{
 const login=createBotLogin({verifiedLogin(p,s){assert.equal(p,'telegram');assert.equal(s,'42');return {cookie:'test'}}});
 const challenge=login.start('telegram'),secret='x'.repeat(32),calls=[];
 const handle=telegramAdapter({login,webhookSecret:secret,callTelegram:async(...a)=>calls.push(a)});
 const m={message:{chat:{type:'private',id:42},from:{id:42},text:'/start auth_'+challenge.id}};
 assert.equal((await handle(m,'wrong')).status,403);assert.equal(calls.length,0);
 await handle(m,secret);assert.equal(calls[0][0],'sendMessage');
 const q={callback_query:{id:'test',from:{id:42},message:{chat:{type:'private',id:42}},data:'auth_'+challenge.id}};
 await handle(q,'wrong');assert.equal(login.redeem(challenge.id,challenge.browserSecret).status,'pending');
 await handle(q,secret);assert.equal(login.redeem(challenge.id,challenge.browserSecret).status,'authenticated');
});
