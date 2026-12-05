import test from 'node:test';import assert from 'node:assert/strict';import {createBotFlow,PLANS,menu} from './bot-core.mjs';
const options={documents:{agreement:{version:'1',url:'https://example.invalid/terms'},privacyConsent:{version:'1',url:'https://example.invalid/consent'}},checkMembership:async()=>true};
test('login challenge is bound to messenger, subject, browser, and separate consents',async()=>{
 const f=createBotFlow(options),secret='s'.repeat(40),code=f.begin({provider:'telegram',browserSecret:secret});
 assert.throws(()=>f.redeem(code,secret));f.start(code,'telegram','123');assert.throws(()=>f.start(code,'vk','123'));assert.throws(()=>f.start(code,'telegram','456'));
 await assert.rejects(()=>f.act(code,'telegram','123','confirm'));await f.act(code,'telegram','123','check');await f.act(code,'telegram','123','agreement');await f.act(code,'telegram','123','privacy');await f.act(code,'telegram','123','confirm');assert.throws(()=>f.redeem(code,'wrong'));const r=f.redeem(code,secret);assert.equal(r.subject,'123');assert.equal(r.agreements.privacy.version,'1');assert.throws(()=>f.redeem(code,secret));
});
test('expired challenge, membership denial, verified account required for linking',async()=>{
 let now=100;const f=createBotFlow({...options,clock:()=>now,ttlMs:10,checkMembership:async()=>false}),secret='x'.repeat(40);assert.throws(()=>f.begin({provider:'vk',purpose:'link',browserSecret:secret}));const c=f.begin({provider:'max',purpose:'link',owner:'account1',browserSecret:secret});f.start(c,'max','456');assert.match((await f.act(c,'max','456','check')).text,/не подтверждена/);now=111;assert.throws(()=>f.start(c,'max','456'));
});
test('agreed product terms',()=>{assert.equal(PLANS.trial.tarot,3);assert.equal(PLANS.ticket.priceRub,680);assert.equal(PLANS.ticket.natal,2);assert.equal(PLANS.subscription.priceRub,199);assert.equal(PLANS.subscription.savedOthers,5);assert.equal(PLANS.subscription.forecastMonthly,3);assert.equal(PLANS.subscription.natal,null);assert.equal(menu().buttons.length,4)});

import {createTelegramAdapter,BOT_LINK} from './telegram.mjs';
test('Telegram adapter validates webhook, renders menu and checks membership',async()=>{
 const calls=[],secret='w'.repeat(40),flow=createBotFlow(options);
 const t=createTelegramAdapter({token:'test-placeholder',webhookSecret:secret,channel:'@testchannel',channelUrl:'https://t.me/testchannel',siteUrl:'https://example.invalid/',flow,fetchImpl:async(url,request)=>{const method=url.split('/').at(-1);calls.push({method,payload:JSON.parse(request.body)});return {ok:true,json:async()=>({ok:true,result:method==='getChatMember'?{status:'member'}:{}})}}});
 const update={message:{chat:{id:123,type:'private'},from:{id:123},text:'/start'}};
 await assert.rejects(()=>t.handle(update,'bad'));assert.equal(calls.length,0);await t.handle(update,secret);assert.equal(calls[0].method,'sendMessage');assert.match(calls[0].payload.text,/Твой расклад/);assert.equal(await t.isMember('123'),true);assert.equal(BOT_LINK,'https://t.me/TarotDiceBot');
});
