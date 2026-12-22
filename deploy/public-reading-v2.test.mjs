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

test('the actual /api/reading handler passes the entire ordered chain only after consent and asks for depth',async()=>{
 const origin='https://tvoyrasklad.ru',calls=[],catalog={};
 for(let i=0;i<22;i++)catalog['major-'+String(i).padStart(2,'0')]='Синтетическая карта '+i;
 const ids=Object.keys(catalog).slice(0,30);
 const notes=Array.from({length:3},()=> 'Смысл конкретной карты в позиции связан с вопросом, а не с общим определением. '.repeat(7));
 const answer='Новый ответ связывает новые карты с предыдущими раундами и показывает, что важно проверить. '.repeat(8);
 const credentials='test-only-not-credential';
 const route=createPublicReading({origin,enabled:true,key:credentials,dbPath:':memory:',cardCatalog:catalog,authenticate:token=>token==='mock-session'?'mock-account':null,
  fetchImpl:async(url,opt)=>{calls.push(JSON.parse(opt.body));return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify({reading:answer,cardNotes:notes})}}]});}});
 const server=createServer((req,res)=>route(req,res).then(ok=>{if(!ok)res.writeHead(404).end()}));server.listen(0,'127.0.0.1');await once(server,'listening');
 const url='http://127.0.0.1:'+server.address().port+'/api/reading';
 const headers={'Content-Type':'application/json',Origin:origin,Cookie:'__Host-tr_session=mock-session'};
 const cards=(off,n=3)=>ids.slice(off,off+n).map((id,i)=>({id,reversed:i===1,position:['Суть ситуации','Что может помочь','Возможное направление'][i%3]}));
 const priorRounds=[{question:'Первый вопрос о перспективах',cards:cards(0,5)},{question:'Первое уточнение о встрече',cards:cards(5)},{question:'Второе уточнение о разговоре',cards:cards(8)}];
 const data={question:'Как лучше обсуждать планы на ближайшие три месяца?',period:{band:'long',label:'Три месяца'},cardNotes:true,cards:cards(11),priorRounds,firstQuestion:priorRounds[0].question,priorCards:priorRounds[0].cards,context:{referenceDate:'2026-12-19',birthDate:'1979-01-03',city:'Private'}};
 const post=(body,h=headers)=>fetch(url,{method:'POST',headers:h,body:JSON.stringify(body)});
 try{
  assert.equal((await post(data,{...headers,Cookie:''})).status,401);
  assert.equal((await post(data)).status,403);
  assert.equal(calls.length,0);
  assert.equal((await post({action:'consent',version:1,allowed:true})).status,200);
  assert.deepEqual(await (await fetch(url,{headers})).json(),{enabled:true,consent:true});
  assert.equal((await post({...data,priorRounds:Array(8).fill(priorRounds[0])})).status,400);
  assert.equal((await post({...data,priorRounds:[priorRounds[0],{question:'bad',cards:cards(0,4)}]})).status,400);
  assert.equal(calls.length,0);
  const result=await post(data);assert.equal(result.status,200);assert.deepEqual((await result.json()).cardNotes,notes.map(n=>n.trim()));
  const request=calls[0],payload=JSON.parse(request.messages[1].content);assert.equal(payload.priorRounds.length,3);
  assert.deepEqual(payload.priorRounds.map(r=>r.question),priorRounds.map(r=>r.question));
  assert.equal(payload.priorRounds[1].cards[1].orientation,'перевёрнутая');
  assert.equal(payload.priorRounds[1].cards[1].position,'Что может помочь');
  assert.equal(payload.firstQuestion,undefined);
  assert.equal(payload.period.label,'Три месяца');
  assert.deepEqual(payload.context,{referenceDate:'2026-12-19'});
  assert.match(request.messages[0].content,/240–370 слов/);
  assert.match(request.messages[0].content,/3–4 содержательных предложения/);
  assert.match(request.messages[0].content,/усиливают друг друга или противоречат/);
  assert.match(request.messages[0].content,/ясным выводом/);
  assert.equal(request.max_tokens,4300);
  const legacy={...data};delete legacy.priorRounds;
  assert.equal((await post(legacy)).status,200);
  assert.match(calls[1].messages[0].content,/3–4 содержательных предложения/);
  const plain={...data};for(const k of ['priorRounds','priorCards','firstQuestion'])delete plain[k];
  assert.equal((await post(plain)).status,200);
  assert.doesNotMatch(calls[2].messages[0].content,/3–4 содержательных предложения/);
  assert.equal(calls[2].max_tokens,4500);
  assert.equal((await post({action:'consent',version:1,allowed:false})).status,200);
  assert.equal((await post(data)).status,403);assert.equal(calls.length,3);
 }finally{server.closeAllConnections();await new Promise(r=>server.close(r));route.close();}
});

test('r7 keeps opt-in and v2 timing context bounded; profile birth fields are never forwarded',async()=>{
 const origin='https://tvoyrasklad.ru',cardCatalog={'major-00':'Шут','major-01':'Маг','major-02':'Жрица'};
 let sent;
 const route=createPublicReading({origin,enabled:true,key:'test-only-not-credential',dbPath:':memory:',cardCatalog,authenticate:t=>t==='fiction'?'fictional':null,
 fetchImpl:async(_url,opt)=>{sent=JSON.parse(opt.body);return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify({reading:'На ближайшие шесть месяцев обращай внимание на то, что человек предлагает увидеться и сам возвращается к разговору, а не только отвечает на твои сообщения.',cardNotes:['Первая мысль.','Вторая мысль.','Третья мысль.']})}}]});}});
 const server=createServer((req,res)=>route(req,res));server.listen(0,'127.0.0.1');await once(server,'listening');
 const url='http://127.0.0.1:'+server.address().port+'/api/reading';
 const post=x=>fetch(url,{method:'POST',headers:{'Content-Type':'application/json',Origin:origin,Cookie:'__Host-tr_session=fiction'},body:JSON.stringify(x)});
 const window=(from,near,through)=>({id:'Jupiter',target:'DSC',angle:60,orb:.33,house:5,from,near,through});
 const data={question:'Как могут развиться отношения?',cards:Object.keys(cardCatalog).map(id=>({id,reversed:false,position:'Тема'})),period:{band:'long',label:'Полгода'},cardNotes:true,
 context:{referenceDate:'2026-12-22',horizonEnd:'2027-06-22',birthDate:'1979-01-03',city:'Private',matrix:{version:'tr-matrix-v1',ageConvention:'tr-age-marker-15m-v1',currentArcana:2,next:[{arcana:4,month:'2027-02'},{arcana:5,month:'2027-08'}]},
 astrology:{method:'natal-transits-topic-v2',hasBirthTime:true,natal:[{id:'Venus',sign:7,house:5}],transits:[{id:'Jupiter',target:'DSC',angle:60,orb:1,house:5}],houses:[{house:7,sign:2,ruler:'Mercury'}],scanThrough:'2027-06-22',
 windows:[window('2027-02-13','2027-02-15','2027-02-17'),window('2027-06-21','2027-06-22','2027-06-24')]}}};
 try{
  assert.equal((await post(data)).status,403);assert.equal(sent,undefined);
  assert.equal((await post({action:'consent',version:1,allowed:true})).status,200);
  const own=await post(data);assert.equal(own.status,200);assert.equal(own.headers.get('x-reading-build'),'r7');
  const source=JSON.parse(sent.messages[1].content);
  assert.equal(source.context.astrology.windows.length,1);
  assert.deepEqual(source.context.matrix,{method:'tr-matrix-v1',ageConvention:'tr-age-marker-15m-v1',current:{arcana:2},next:[{arcana:4,month:'2027-02'}]});
  assert.doesNotMatch(sent.messages[1].content,/1979-01-03|Private/);
  assert.match(sent.messages[0].content,/не называй и не перечисляй планеты/);
  assert.equal((await post({...data,context:{...data.context,astrology:{...data.context.astrology,hasBirthTime:false}}})).status,200);
  const noTime=JSON.parse(sent.messages[1].content).context.astrology;
  assert.equal(noTime.natal[0].house,undefined);assert.deepEqual(noTime.windows,[]);assert.deepEqual(noTime.houses,[]);assert.deepEqual(noTime.transits,[]);
  assert.equal((await post({action:'consent',version:1,allowed:false})).status,200);
  assert.equal((await post(data)).status,403);
 }finally{server.closeAllConnections();await new Promise(r=>server.close(r));route.close();}
});

test('structured reading keeps headings, compact paragraphs, the full legacy reading, and safe plain text',async()=>{
 const origin='https://tvoyrasklad.ru',cardCatalog={'major-00':'Шут','major-01':'Маг','major-02':'Жрица'};
 const notes=['Не жди свежих обещаний.','Посмотри, что человек сам предлагает.','Один шаг достаточно сделать сегодня.'];
 const sections=[
   {heading:'## Возможность есть',paragraphs:['**Искра может появиться**, но важны поступки, а не красивые обещания.']},
   {heading:'Что изменится к весне',paragraphs:['Окно для разговора не значит, что всё решится за вас.','Сверяйся прежде всего с тем, что действительно происходит.']},
   {heading:'Не жди знака',paragraphs:['Предложи встретиться и посмотри, предложит ли человек другой день, если занят.']}
 ];
 let sent,providerReply={sections,cardNotes:notes};
 const route=createPublicReading({origin,enabled:true,key:'test-only-not-credential',dbPath:':memory:',cardCatalog,authenticate:t=>t==='fiction'?'fictional':null,
 fetchImpl:async(_url,opt)=>{sent=JSON.parse(opt.body);return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify(providerReply)}}]});}});
 const server=createServer((req,res)=>route(req,res));server.listen(0,'127.0.0.1');await once(server,'listening');
 const url='http://127.0.0.1:'+server.address().port+'/api/reading';
 const post=x=>fetch(url,{method:'POST',headers:{'Content-Type':'application/json',Origin:origin,Cookie:'__Host-tr_session=fiction'},body:JSON.stringify(x)});
 const data={question:'Как могут развиться отношения?',cards:Object.keys(cardCatalog).map(id=>({id,reversed:false,position:'Тема'})),period:{band:'long',label:'Полгода'},cardNotes:true};
 try{
  assert.equal((await post({action:'consent',version:1,allowed:true})).status,200);
  const own=await post(data);assert.equal(own.status,200);assert.equal(own.headers.get('x-reading-build'),'r7');
  assert.match(sent.messages[0].content,/4–5 объектов для первого разбора и 2–3 для продолжения/);
  const val=await own.json();assert.equal(val.sections[0].heading,'Возможность есть');assert.equal(val.sections[1].paragraphs.length,2);
  assert.match(val.reading,/Возможность есть\n\nИскра/);assert.match(val.reading,/другой день/);
  assert.doesNotMatch(val.reading,/#|\*\*/);assert.deepEqual(val.cardNotes,notes);
  providerReply={sections:[{heading:'Без параграфов',paragraphs:[]}],reading:'**Прикинь заранее**, в каком формате хочешь встречаться, и предложи одну конкретную дату, вместо того чтобы открывать старый спор. '.repeat(5),cardNotes:notes};
  const old=await (await post(data)).json();assert(!old.sections);assert.match(old.reading,/Прикинь заранее/);assert.doesNotMatch(old.reading,/\*\*/);
 }finally{server.closeAllConnections();await new Promise(r=>server.close(r));route.close();}
});
