import test from 'node:test';
import assert from 'node:assert/strict';
import {createBotLogin} from './bot-login.mjs';

const setup=()=>{let time=0,calls=[];const login=createBotLogin({verifiedLogin(provider,subject){calls.push([provider,subject]);return {cookie:'test-session'}}},{now:()=>time});return {login,calls,advance:()=>{time+=300001}}};

test('both providers require confirmation and the originating browser secret',()=>{
 for(const provider of ['telegram','vk']){
  const {login,calls}=setup(),c=login.start(provider),other=login.start(provider);
  assert.equal(login.redeem(c.id,c.browserSecret).status,'pending');
  assert.equal(login.confirm(provider==='vk'?'telegram':'vk',c.id,'123'),false);
  assert.equal(login.confirm(provider,c.id,'123'),true);
  assert.equal(login.confirm(provider,c.id,'456'),false);
  assert.equal(login.redeem(c.id,other.browserSecret).status,'invalid');
  assert.equal(login.redeem(c.id,c.browserSecret).status,'authenticated');
  assert.equal(login.redeem(c.id,c.browserSecret).status,'invalid');
  assert.deepEqual(calls,[[provider,'123']]);
 }
});
test('expired challenges and MAX are rejected',()=>{
 const {login,advance,calls}=setup(),c=login.start('vk');
 advance();assert.equal(login.confirm('vk',c.id,'123'),false);
 assert.equal(login.redeem(c.id,c.browserSecret).status,'invalid');
 assert.throws(()=>login.start('max'));assert.equal(calls.length,0);
});
