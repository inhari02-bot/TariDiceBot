const vm=require('node:vm');const fs=require('node:fs');const assert=require('node:assert/strict');
const script=fs.readFileSync('app-compat-v4.js','utf8');
const tarot=fs.readFileSync('tarot-reading.js','utf8');
const from=script.indexOf('const AdaptiveSpread=');const end=script.indexOf('\n(() => {',from);
const c={};vm.createContext(c);vm.runInContext(tarot+'\n'+script.slice(from,end)+'\nglobalThis.A=AdaptiveSpread; globalThis.cardKeys=Object.keys(TarotReading.cards);',c);
const api=c.A;const year=api.resolvePeriod({selected:'Год'});
for(const [raw,expected] of [
 ['Перспективы отношений на ближайший год','year'],['Что будет на ближайшую неделю?','week'],
 ['А в ближайшее время что будет?','near'],['В течение полугода как изменится контакт?','half'],
 ['Что изменится через два месяца?','custom'],['До конца этого года мы сможем поговорить?','calendar'],
 ['Что может поменяться за 6 месяцев?','half'],['Есть ли возможность увидеться до 20 июня?','calendar'],
 ['Что делать, если мы не виделись месяц?','none'],['Мы не общались на протяжении месяца, что делать?','none'],
 ['Давай без привязки ко времени','none']
])assert.equal(api.resolvePeriod({raw}).key,expected,raw);
assert.equal(api.resolvePeriod({raw:'А что делать?',inherited:year,isFollowup:true}).key,'year');
assert.equal(api.resolvePeriod({raw:'Ну а на ближайшую неделю?',inherited:year,isFollowup:true}).key,'week');
assert.equal(api.resolvePeriod({raw:'Не виделись неделю, что делать?',inherited:year,isFollowup:true}).key,'year');
assert.equal(api.resolvePeriod({raw:'Что будет через полгода?',inherited:year,isFollowup:true}).point,true);
const first=['major-12','cups-03','pentacles-05','pentacles-page','cups-queen'].map((id,i)=>({id,reversed:i!==1}));
const second=['wands-01','pentacles-queen','wands-02'].map(id=>({id,reversed:false}));
for(const c0 of [...first,...second])assert(c.cardKeys.includes(c0.id),c0.id);
const roles=[1,2,3,4,5].map(i=>({label:'Роль '+i,theme:'relationship'}));
const raw='Как будут развиваться отношения?';const answers={};
for(const key of ['week','month','quarter','half','year']){
 const period=api.resolvePeriod({selected:key});
 answers[key]=api.read({id:'general',theme:'relationship',period,roles,raw},first);
 assert.equal(answers[key].tailored,true);
 assert.equal(answers[key].items.length,5);
 assert(answers[key].nextStep);
}
assert.notEqual(answers.week.summary,answers.year.summary);
assert.notEqual(answers.week.nextStep,answers.year.nextStep);
assert.match(answers.year.summary,/к концу года/);
const follow=api.read({id:'thread-followup',theme:'relationship',period:year,roles:roles.slice(0,3),raw:'Он занят работой, мне не хватает общения. Что делать?'},second);
assert.match(follow.summary,/ритм встреч или переписки/);assert.match(follow.summary,/к концу года/);
assert.equal(follow.nextStep,null);
const sensitive=api.read({id:'general',theme:'relationship',period:year,roles,raw:'Это беременность?'},first);
assert.match(sensitive.summary,/не определяют состояние здоровья/);
const fixture=JSON.stringify(JSON.parse(JSON.stringify(year)));assert.equal(api.normalizedPeriod(JSON.parse(fixture)).key,'year');
console.log('PASS: all time horizons, explicit overrides vs inherited, retrospective mentions, same cards and week/year, concrete follow-up, sensitive guard.');
console.log(answers.year.summary,follow.summary);
