/* автономная экспертная база: символические темы, без внешних API */
(()=>{'use strict';
const axes={
bond:['близость и взаимность','проверять, совпадают ли слова с поступками','сказать прямо, какой связи вам хочется'],
freedom:['свобода и личные границы','не путать близость с потерей самостоятельности','оставить место собственным планам'],
clarity:['ясность и честный разговор','отделить то, что знаете, от того, что предполагаете','задать один конкретный вопрос'],
action:['инициатива и движение','заметить, где ожидание стало привычкой','выбрать небольшой шаг, который зависит от вас'],
stability:['стабильность и опора','не пытаться удержать то, что давно не работает','выстроить понятный план'],
change:['перемены и обновление','не принимать неопределённость за катастрофу','проверить новый подход без резких решений'],
care:['забота и восстановление','не забывать о собственных потребностях','освободить время для отдыха и поддержки'],
growth:['развитие и возможности','не разбрасывать силы на всё сразу','выбрать один приоритет'],
limits:['ответственность и ограничения','различать реальные препятствия и привычные страхи','сверить ожидания с доступными ресурсами'],
depth:['глубина и доверие','не путать сильные эмоции с доказательствами','посмотреть на повторяющийся сценарий'],
dream:['воображение и ожидания','проверять красивые предположения фактами','назвать то, чего хочется, и что известно'],
value:['ценность и ресурсы','не измерять собственную ценность только чужой оценкой','оценить реальные ресурсы и потребности']};
const signs=['action','stability','clarity','care','value','limits','bond','depth','growth','limits','freedom','dream'];
const planet={Sun:'value',Moon:'care',Mercury:'clarity',Venus:'bond',Mars:'action',Jupiter:'growth',Saturn:'limits',Uranus:'freedom',Neptune:'dream',Pluto:'depth',ASC:'action',MC:'growth'};
const houses=['action','value','clarity','care','growth','stability','bond','depth','growth','limits','freedom','dream'];
const rulers=['Mars','Venus','Mercury','Moon','Sun','Mercury','Venus','Mars','Jupiter','Saturn','Saturn','Jupiter'];
const thematic={relationship:['bond','freedom','care','depth','clarity'],work:['growth','action','limits','stability','clarity'],money:['value','stability','limits','growth'],self:['care','depth','freedom','dream','value']};
const patterns={bond:/люб|близ|взаим|партнер|партнёр|союз|отношен|знаком/i,freedom:/свобод|границ|независ|уедин/i,clarity:/ясност|разговор|факт|чест|общени|информац|решени/i,action:/действ|шаг|инициатив|движен|решител|начат/i,stability:/стабил|устойчив|поряд|ритм|опор|ресурс/i,change:/перемен|обнов|заверш|переход|новый|освобожд/i,care:/забот|отдых|восстанов|поддерж|истощ|устал/i,growth:/рост|развити|возможност|обуч|успех|достижен/i,limits:/огранич|ответствен|дисциплин|страх|препятств|долг/i,depth:/глуб|довер|зависим|привязан|скрыт|контрол/i,dream:/мечт|иллюз|интуиц|ожидани|воображ|самообман/i,value:/ценност|деньг|финанс|бюджет|доход|материал/i};
function tags(s){return Object.keys(patterns).filter(k=>patterns[k].test(s||''))}
function natalFactors(r){const f=[];for(const p of r.planets){if(p.uncertain)continue;f.push({tag:planet[p.id],other:signs[p.sign],kind:'position',weight:3,id:p.id});if(p.house)f.push({tag:planet[p.id],other:houses[p.house-1],kind:'house',weight:2,id:p.id});}if(r.asc!==null){const z=Math.floor(r.asc/30),ruler=r.planets.find(p=>p.id===rulers[z]);if(ruler)f.push({tag:signs[z],other:planet[ruler.id],kind:'ruler',weight:4,id:ruler.id});for(let h=1;h<=12;h++){const p=r.planets.find(p=>p.id===rulers[(z+h-1)%12]);if(p)f.push({tag:houses[h-1],other:planet[p.id],kind:'ruler',weight:2,id:p.id})}for(const point of [{id:'ASC',lon:r.asc},{id:'MC',lon:r.mc}])for(const p of r.planets){const d=Math.abs(((p.lon-point.lon+540)%360)-180);for(const a of [0,60,90,120,180])if(Math.abs(d-a)<=4)f.push({tag:planet[p.id],other:planet[point.id],kind:'aspect',angle:a,weight:4-Math.abs(d-a)/2,id:p.id})}}for(const a of r.aspects)f.push({tag:planet[a.p.id],other:planet[a.q.id],kind:'aspect',angle:a.angle,weight:4-a.orb/4,id:a.p.id});return f;}
function transitFactors(t){return [...t.planets.filter(p=>p.house).map(p=>({tag:planet[p.id],other:houses[p.house-1],kind:'transit',weight:1,id:p.id})),...t.aspects.map(a=>({tag:planet[a.id],other:planet[a.target],kind:'transit',angle:a.angle,weight:3+(a.applying?1:0)-a.orb/2,id:a.id}))];}
function profile(){try{const s=JSON.parse(localStorage.getItem('tvoi-rasklad.profile.v1')||'null');if(!s?.consent||!s.date||!s.city||(!s.unknown&&!s.time))return null;const loc=CityAutocomplete.suggestions(s.city).find(c=>c.label===s.city)||NatalEngine.findCity(s.city);if(!loc)return null;return NatalEngine.calculate({date:s.date,time:s.time,unknown:!!s.unknown,...loc})}catch{return null}}
function synth(question,draw,natal=null,at=new Date()){
 const q=TarotReading.classify(question),theme=q.themes[0]?.key,focus=thematic[theme]||Object.keys(axes),score={},data=draw.map(c=>{const d=TarotReading.cards[c.id];return {core:c.reversed?d.reversed:d.upright,advice:c.reversed?d.reverseAdvice:d.advice,context:theme?d[theme]:null}});for(const d of data)for(const k of tags([d.core,d.context,d.advice].join(' ')))score[k]=(score[k]||0)+2+(focus.includes(k)?1:0);
 const base=Object.keys(score).sort((a,b)=>score[b]-score[a]);if(!base.length)base.push(focus[0]);const active=new Set(base),factors=natal?[...natalFactors(natal),...transitFactors(NatalEngine.transits(natal,at))]:[];
 const ranked=factors.filter(f=>f.tag&&f.other&&(active.has(f.tag)||active.has(f.other))&&(focus.includes(f.tag)||focus.includes(f.other))).sort((a,b)=>b.weight-a.weight);
 for(const f of ranked){for(const k of [f.tag,f.other])if(active.has(k))score[k]=(score[k]||0)+f.weight*.3}
 const keys=base.sort((a,b)=>score[b]-score[a]);const a=keys[0],b=keys.find(k=>k!==a),primary=axes[a],secondary=b?axes[b]:null;
 const link=ranked.find(f=>f.kind==='transit'&&f.tag!==f.other&&([f.tag,f.other].includes(a)||[f.tag,f.other].includes(b)));const natalLink=ranked.find(f=>f.kind!=='transit'&&f.tag!==f.other);
 const intro={action:'Если отвечать на вопрос прямо, расклад предлагает начать не с глобального решения, а с одной темы: ',cause:'Возможное объяснение, которое стоит проверить: ',feelings:'В этом вопросе важнее всего не угадывать мысли другого человека, а понять, что происходит между вами. Главная тема — ',future:'Если рассматривать возможное развитие ситуации, в центре внимания — ',reflection:'Главная мысль этого расклада — '}[q.intent]+primary[0]+'.';
 const paragraphs=[intro, 'С одной стороны, здесь звучит '+data[0].core+'. С другой — '+data[2].core+'. Это не обязательно два разных сценария: попробуйте '+primary[1]+'.'];
 if(secondary)paragraphs.push('Есть и второй важный мотив: '+secondary[0]+'. Возможно, именно сочетание этих двух тем объясняет, почему простой ответ не сразу находится.');
 if(natalLink)paragraphs.push('В вашем личном контексте полезно одновременно учитывать '+axes[natalLink.tag][0]+' и '+axes[natalLink.other][0]+'. Не обязательно выбирать что-то одно — подумайте, как сохранить обе потребности.');
 if(link)paragraphs.push('На ближайшее время особенно полезно '+axes[link.tag][1]+', а также '+axes[link.other][2]+'.');
 paragraphs.push('Что можно сделать сейчас? '+primary[2][0].toUpperCase()+primary[2].slice(1)+'. Ещё один ориентир — '+data[4].advice+'.');
 if(/здоров|болезн|беремен|лечен|диагноз|смерт|лекарств|суицид|убийств/i.test(question))paragraphs.unshift('Расклад не может определить состояние здоровья, диагноз или угрозу жизни. По таким вопросам важно обращаться к квалифицированным специалистам.');
 if(/инвест|кредит|ипотек|суд|юрид|договор|акци[яий]|банкрот/i.test(question))paragraphs.push('Проверяйте финансовые и юридические условия по документам и с профильным специалистом, прежде чем принимать решение.');
 return {summary:paragraphs.join('\n\n'),personal:!!natal,matched:ranked.length};
}
Object.defineProperty(globalThis,'ExpertReading',{value:Object.freeze({synth,profile,natalFactors,transitFactors,axes}),writable:false});
})();