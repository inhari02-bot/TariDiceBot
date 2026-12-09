import test from 'node:test';import assert from 'node:assert/strict';import {testReading} from './deepseek-smoke.mjs';
test('valid response and bounded request',async()=>{const result=await testReading('sk-test',async(url,opts)=>{assert.equal(url,'https://api.deepseek.com/chat/completions');assert.equal(JSON.parse(opts.body).max_tokens,700);return new Response(JSON.stringify({choices:[{message:{content:'Тест'}}],usage:{total_tokens:12}}))});assert.equal(result.reading,'Тест')});
test('rejects missing key',()=>assert.rejects(testReading(''),/API key/));
test('handles HTTP errors',()=>assert.rejects(testReading('sk-test',async()=>new Response('',{status:401})),/401/));
test('rejects empty output',()=>assert.rejects(testReading('sk-test',async()=>new Response('{}')),/Empty/));
