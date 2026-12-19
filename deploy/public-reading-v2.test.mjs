import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {createPublicReading} from './public-reading.mjs';
test('protected public URL sends only the question, real cards, horizon and derived facts',async()=>{
 const origin='https://tvoyrasklad.ru',calls=[],catalog={'major-00':'Шут','major-01':'Маг','major-02':'Жрица'};
 const notes=['Habla claro.','Sin rodeos.','Mira los hechos.'];
 const answer='Первый ответ опирается на карты, вопрос и указанный срок. В качестве следующего шага стоит проверить, можно ли согласовать одно небольшое действие.';
 const route=createPublicReading({origin,enabled:true,key:'test-only-not-credential',dbPath:':memory:',daily:2,perAccount:1,quotaEnabled:true,cardCatalog:catalog,authenticate:token=>token==='mock-session'?'mock-account':null,
  fetchImpl:async(url,opt)=>{calls.push({url,opt});return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.parse(opt.body).response_format?JSON.stringify({reading:answer,cardNotes:notes}):answer}}]});}});
 const server=createServer((req,res)=>route(req,res).then(ok=>{if(!ok)res.writeHead(404).end()}));server.listen(0,'127.0.0.1');await once(server,'listening');
 const url='http://127.0.0.1:'+server.address().port+'/api/reading';
 const headers={'Content-Type':'application/json',Origin:origin,Cookie:'__Host-tr_session=mock-session'};
 const data={question:'Могу ли наладить сотрудничество за год?',period:{band:'year',label:'Ближайший год'},aiConsent:true,cards:Object.keys(catalog).map(id=>({id,reversed:false,position:'Тема'})),
  context:{referenceDate:'2026-12-19',horizonEnd:'2027-12-19',birthDate:'1979-01-03',city:'Private',matrix:{version:'tr-matrix-v1',ageConvention:'tr-age-marker-15m-v1',current:{arcana:17,from:'2026-11-17',untilExclusive:'2028-02-17'},relevant:{center:6,leftAxis:[11,10,17,5,6]}},astrology:{method:'natal-transits-at-request',hasBirthTime:false,natal:[{id:'Venus',sign:1,house:7}],transits:[{id:'Saturn',target:'Venus',angle:90,orb:1,house:7}]}}};
 const post=(body,h=headers)=>fetch(url,{method:'POST',headers:h,body:JSON.stringify(body)});
 try{
  assert.deepEqual(await (await fetch(url,{headers})).json(),{enabled:true,consent:false});
  assert.equal((await post(data,{...headers,Origin:'https://example.test'})).status,403);
  assert.equal((await post(data,{...headers,Cookie:''})).status,401);
  assert.equal((await post(data)).status,403);
  assert.equal((await post({action:'consent',version:1,allowed:true},{...headers,Cookie:''})).status,401);
  assert.deepEqual(await (await post({action:'consent',version:1,allowed:true})).json(),{consent:true});
  assert.equal((await post({...data,cards:[...data.cards,data.cards[0]]})).status,400);
  assert.equal(calls.length,0);
  assert.deepEqual(await (await post({...data,cardNotes:true,question:'Мы поженимся?',period:{band:'long',label:'Полгода'}})).json(),{reading:answer,source:'deepseek',cardNotes:notes});
  assert.equal(calls.length,1);assert.equal(calls[0].url,'https://api.deepseek.com/chat/completions');
  const sent=JSON.parse(calls[0].opt.body);const payload=JSON.parse(sent.messages[1].content);
  assert.equal(payload.period.label,'Полгода');assert.equal(sent.response_format.type,'json_object');assert.equal(payload.cards.length,3);
  assert.equal(payload.context.matrix.current.arcana,17);
  assert.deepEqual(payload.context.astrology.natal,[{id:'Venus',sign:1}]);
  assert.deepEqual(payload.context.astrology.transits,[]);
  assert.equal(sent.messages[1].content.includes('1979-01-03'),false);
  assert.equal(sent.messages[1].content.includes('Private'),false);
  assert.equal((await post(data)).status,429);
  assert.deepEqual(await (await post({action:'consent',version:1,allowed:false})).json(),{consent:false});
  assert.equal((await post(data)).status,403);
  assert.equal(calls.length,1);
 }finally{server.closeAllConnections();await new Promise(r=>server.close(r));route.close();}
});

test('live mode does not enforce pilot daily caps, while consent still gates every provider call',async()=>{
 const origin='https://tvoyrasklad.ru',cardCatalog={'major-00':'Шут','major-01':'Маг','major-02':'Жрица'};
 let calls=0;
 const route=createPublicReading({origin,enabled:true,key:'test-only-not-credential',dbPath:':memory:',daily:3,perAccount:2,cardCatalog,authenticate:token=>token==='mock-session'?'mock-account':null,
  fetchImpl:async()=>{calls++;return Response.json({choices:[{finish_reason:'stop',message:{content:'На ближайшие полгода это не выглядит решённым вопросом. Спроси, какого шага вы оба хотите сейчас, и не принимай обещание за выполненную договорённость.'}}]});}});
 const server=createServer((req,res)=>route(req,res).then(ok=>{if(!ok)res.writeHead(404).end()}));server.listen(0,'127.0.0.1');await once(server,'listening');
 const url='http://127.0.0.1:'+server.address().port+'/api/reading';
 const post=x=>fetch(url,{method:'POST',headers:{'Content-Type':'application/json',Origin:origin,Cookie:'__Host-tr_session=mock-session'},body:JSON.stringify(x)});
 const request={question:'Какой следующий шаг?',period:{band:'long',label:'Полгода'},cards:Object.keys(cardCatalog).map(id=>({id,reversed:false,position:'Тема'}))};
 try{
  assert.equal((await post(request)).status,403);
  assert.equal((await post({action:'consent',version:1,allowed:true})).status,200);
  for(let i=0;i<5;i++)assert.equal((await post(request)).status,200);
  assert.equal(calls,5);
  assert.equal((await post({action:'consent',version:1,allowed:false})).status,200);
  assert.equal((await post(request)).status,403);
  assert.equal(calls,5);
 }finally{server.closeAllConnections();await new Promise(r=>server.close(r));route.close();}
});

test('blind celebrity game keeps five explanations, one final name and no natal context',async()=>{
 const origin='https://tvoyrasklad.ru',cardCatalog={'major-00':'Шут','major-01':'Маг','major-02':'Жрица','major-03':'Императрица','major-04':'Император'};
 const answer='Первый знак похож на сцену, но под конец версия сместилась в сторону музыки и выступлений перед большой аудиторией.';
 const notes=['Первая версия: артист.','Это слабая догадка, пока без уверенности.','Здесь больше признаков музыки, чем кино.','Кажется, образ запоминается по выступлениям.','Последняя карта усиливает версию о певце.'];
 let mode='ok';const calls=[];
 const route=createPublicReading({origin,enabled:true,key:'test-only-not-credential',dbPath:':memory:',cardCatalog,authenticate:()=> 'synthetic-game-test',
  fetchImpl:async(_url,opt)=>{const sent=JSON.parse(opt.body);calls.push(sent);const guess=mode==='ambiguous'?'Дэвид Боуи или Принс':'Дэвид Боуи';return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify({reading:answer,cardNotes:mode==='missing'?notes.slice(0,4):notes,guess})}}]});}});
 const server=createServer((req,res)=>route(req,res).then(ok=>{if(!ok)res.writeHead(404).end()}));server.listen(0,'127.0.0.1');await once(server,'listening');
 const url='http://127.0.0.1:'+server.address().port+'/api/reading';
 const post=x=>fetch(url,{method:'POST',headers:{'Content-Type':'application/json',Origin:origin},body:JSON.stringify(x)});
 const request={question:'Я загадаю личность популярную из американского шоу-бизнеса, а ты через расклад должен её угадать.',period:{band:'year',label:'Год'},cards:Object.keys(cardCatalog).map(id=>({id,reversed:false,position:'Тема'})),context:{referenceDate:'2026-12-19'},cardNotes:true};
 try{
  assert.equal((await post(request)).status,403);assert.equal(calls.length,0);
  await post({action:'consent',version:1,allowed:true});
  assert.deepEqual(await (await post(request)).json(),{reading:answer+'\n\nМоя ставка: Дэвид Боуи.',source:'deepseek',cardNotes:notes,gameGuess:'Дэвид Боуи'});
  const data=JSON.parse(calls[0].messages[1].content);assert.deepEqual(Object.keys(data),['question','cards']);assert.match(data.cards[2].position,/прославился/);
  mode='missing';assert.deepEqual(await (await post(request)).json(),{error:'incomplete-game'});
  mode='ambiguous';assert.deepEqual(await (await post(request)).json(),{error:'incomplete-game'});
  mode='ok';const normal=await (await post({...request,question:'Кто из звёзд меня вдохновит в следующем году?'})).json();assert.equal(normal.reading,answer);
 }finally{server.closeAllConnections();await new Promise(r=>server.close(r));route.close();}
});