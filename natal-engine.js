/* Local natal ephemeris; tropical zodiac, geocentric positions, whole-sign houses. */
(function(root){
'use strict';
const pi=Math.PI,rad=pi/180,wrap=x=>(x%360+360)%360;
const signs=['Овен','Телец','Близнецы','Рак','Лев','Дева','Весы','Скорпион','Стрелец','Козерог','Водолей','Рыбы'];
const bodies=[['Sun','Солнце','☉'],['Moon','Луна','☽'],['Mercury','Меркурий','☿'],['Venus','Венера','♀'],['Mars','Марс','♂'],['Jupiter','Юпитер','♃'],['Saturn','Сатурн','♄'],['Uranus','Уран','♅'],['Neptune','Нептун','♆'],['Pluto','Плутон','♇']];
const cities=[
['Москва','Moscow',55.7558,37.6173,'Europe/Moscow'],['Санкт-Петербург','Saint Petersburg',59.9343,30.3351,'Europe/Moscow'],['Новороссийск','Novorossiysk',44.7235,37.7687,'Europe/Moscow'],['Краснодар','Krasnodar',45.0355,38.9753,'Europe/Moscow'],['Сочи','Sochi',43.5855,39.7231,'Europe/Moscow'],['Ростов-на-Дону','Rostov-on-Don',47.2357,39.7015,'Europe/Moscow'],['Казань','Kazan',55.7961,49.1064,'Europe/Moscow'],['Екатеринбург','Yekaterinburg',56.8389,60.6057,'Asia/Yekaterinburg'],['Новосибирск','Novosibirsk',55.0084,82.9357,'Asia/Novosibirsk'],['Владивосток','Vladivostok',43.1155,131.8855,'Asia/Vladivostok'],['Калининград','Kaliningrad',54.7104,20.4522,'Europe/Kaliningrad'],['Самара','Samara',53.1959,50.1002,'Europe/Samara'],['Уфа','Ufa',54.7388,55.9721,'Asia/Yekaterinburg'],['Пермь','Perm',58.0105,56.2502,'Asia/Yekaterinburg'],['Омск','Omsk',54.9885,73.3242,'Asia/Omsk'],['Красноярск','Krasnoyarsk',56.0153,92.8932,'Asia/Krasnoyarsk'],['Иркутск','Irkutsk',52.2869,104.305,'Asia/Irkutsk'],['Минск','Minsk',53.9006,27.559,'Europe/Minsk'],['Киев','Kyiv',50.4501,30.5234,'Europe/Kyiv'],['Алматы','Almaty',43.222,76.8512,'Asia/Almaty'],['Астана','Astana',51.1694,71.4491,'Asia/Almaty'],['Тбилиси','Tbilisi',41.7151,44.8271,'Asia/Tbilisi'],['Ереван','Yerevan',40.1792,44.4991,'Asia/Yerevan'],['Баку','Baku',40.4093,49.8671,'Asia/Baku'],['Амстердам','Amsterdam',52.3676,4.9041,'Europe/Amsterdam'],['Берлин','Berlin',52.52,13.405,'Europe/Berlin'],['Лондон','London',51.5074,-.1278,'Europe/London'],['Париж','Paris',48.8566,2.3522,'Europe/Paris'],['Нью-Йорк','New York',40.7128,-74.006,'America/New_York'],['Стамбул','Istanbul',41.0082,28.9784,'Europe/Istanbul'],['Дубай','Dubai',25.2048,55.2708,'Asia/Dubai']];
function findCity(value){const key=value.trim().toLowerCase().replace(/ё/g,'е');const c=cities.find(row=>row.slice(0,2).some(n=>n.toLowerCase()===key));return c?{latitude:c[2],longitude:c[3],zone:c[4]}:null}
function utc(date,time,zone){const parts=(date+'T'+time).match(/^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)$/);if(!parts)throw Error('Проверьте дату и время рождения.');const [y,m,d,h,mi]=parts.slice(1).map(Number);if(y<1900||y>2100)throw Error('Поддерживаются даты с 1900 по 2100 год.');const target=Date.UTC(y,m-1,d,h,mi);let fmt;try{fmt=new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})}catch{throw Error('Укажите действительный часовой пояс, например Europe/Moscow.')}
function wall(t){const p=Object.fromEntries(fmt.formatToParts(new Date(t)).map(x=>[x.type,x.value]));return Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute)}
const offsets=new Set();for(let i=-48;i<=48;i+=6){const t=target+i*3600000;offsets.add(wall(t)-t)}const matches=[...offsets].map(o=>target-o).filter(t=>wall(t)===target);if(matches.length!==1)throw Error(matches.length?'Это время двусмысленно из-за перевода часов. Уточните время рождения.':'Такое местное время отсутствует из-за перевода часов. Проверьте данные.');return new Date(matches[0])}
function position(A,id,t){return wrap(id==='Sun'?A.SunPosition(t).elon:id==='Moon'?A.EclipticGeoMoon(t).lon:A.Ecliptic(A.GeoVector(id,t,true)).elon)}
function format(lon){const n=Math.floor(wrap(lon)*60+1e-7),sign=Math.floor(n/1800);return signs[sign]+' '+Math.floor(n%1800/60)+'° '+String(n%60).padStart(2,'0')+'′'}
function calculate({date,time,unknown,latitude,longitude,zone}){const A=root.Astronomy;if(!A)throw Error('Астрономический модуль не загрузился. Обновите страницу.');if(!Number.isFinite(latitude)||!Number.isFinite(longitude)||Math.abs(latitude)>=89.9||Math.abs(longitude)>180)throw Error('Проверьте координаты места рождения.');const t=utc(date,unknown?'12:00':time,zone);const planets=bodies.map(([id,name,symbol])=>{const lon=position(A,id,t);const start=unknown?position(A,id,utc(date,'00:00',zone)):lon,end=unknown?position(A,id,utc(date,'23:59',zone)):lon;return {id,name,symbol,lon,sign:Math.floor(lon/30),uncertain:unknown&&(Math.floor(start/30)!==Math.floor(end/30)||Math.floor(start/30)!==Math.floor(lon/30))}});
let asc=null,mc=null;if(!unknown){const theta=wrap(A.SiderealTime(t)*15+longitude)*rad;const rot=A.Rotation_EQD_ECT(t).rot;const eps=Math.atan2(Math.abs(rot[1][2]),rot[1][1]);asc=wrap(Math.atan2(-Math.cos(theta),Math.sin(theta)*Math.cos(eps)+Math.tan(latitude*rad)*Math.sin(eps))/rad+180);mc=wrap(Math.atan2(Math.sin(theta),Math.cos(theta)*Math.cos(eps))/rad);const first=Math.floor(asc/30);planets.forEach(p=>p.house=(p.sign-first+12)%12+1)}
const aspects=[];if(!unknown)for(let i=0;i<planets.length;i++)for(let j=i+1;j<planets.length;j++){const p=planets[i],q=planets[j],d=Math.abs(((p.lon-q.lon+540)%360)-180);for(const [angle,name,orb] of [[0,'Соединение',8],[60,'Секстиль',4],[90,'Квадрат',6],[120,'Трин',6],[180,'Оппозиция',8]])if(Math.abs(d-angle)<=orb){aspects.push({p,q,name,angle,orb:Math.abs(d-angle)});break}}
return {t,planets,asc,mc,aspects,unknown,zone,latitude,longitude}}
function transits(natal,at=new Date()){
 const A=root.Astronomy,first=natal.asc===null?null:Math.floor(natal.asc/30),points=natal.unknown?[]:[...natal.planets,{id:'ASC',name:'Асцендент',lon:natal.asc},{id:'MC',name:'MC',lon:natal.mc}];
 const aspects=[],dist=(a,b)=>Math.abs(((a-b+540)%360)-180);
 const planets=bodies.map(([id,name,symbol])=>{const lon=position(A,id,at),later=position(A,id,new Date(+at+3600000)),sign=Math.floor(lon/30),house=first===null?null:(sign-first+12)%12+1;for(const p of points){if(!Number.isFinite(p.lon))continue;const d=dist(lon,p.lon),d2=dist(later,p.lon);for(const [angle,limit] of [[0,3],[60,2],[90,3],[120,3],[180,3]]){const orb=Math.abs(d-angle);if(orb<=limit)aspects.push({id,target:p.id,angle,orb,applying:Math.abs(d2-angle)<orb,house})}}return {id,name,symbol,lon,sign,house,retrograde:((later-lon+540)%360)-180<0}});
 return {at,planets,aspects:aspects.sort((a,b)=>a.orb-b.orb)};
}
/* The reading receives selected derived facts only, never raw birth coordinates/timestamps. */
const readingThemes={
 relationship:{targets:['Venus','Moon','Mars','Saturn','Jupiter','DSC'],houses:[7,5,8],moving:['Venus','Mars','Jupiter','Saturn','Mercury','Sun']},
 work:{targets:['Saturn','Jupiter','Mercury','Mars','MC'],houses:[10,6,2,11],moving:['Mercury','Mars','Jupiter','Saturn','Sun']},
 money:{targets:['Venus','Jupiter','Saturn','Mercury','Pluto'],houses:[2,8,10],moving:['Venus','Mercury','Jupiter','Saturn','Mars']},
 self:{targets:['Sun','Moon','Mercury','Saturn','ASC'],houses:[1,4,12],moving:['Sun','Mercury','Jupiter','Saturn','Mars']}
};
const wholeSignRulers=['Mars','Venus','Mercury','Moon','Sun','Mercury','Venus','Mars','Jupiter','Saturn','Saturn','Jupiter'];
const DAY_MS=86400000;
function readingFactors(natal,at,referenceDate,horizonEnd,theme){
 const A=root.Astronomy;
 if(!A||!Array.isArray(natal?.planets)||!Number.isFinite(+at))return null;
 const precise=natal.unknown===false&&Number.isFinite(natal.asc);
 const selected=readingThemes[theme]||readingThemes.self;
 const first=precise?Math.floor(natal.asc/30):null;
 const houses=precise?selected.houses.map(house=>{
   const sign=(first+house-1)%12;
   return {house,sign,ruler:wholeSignRulers[sign]};
 }):[];
 const targets=[...new Set([...selected.targets,...houses.slice(0,theme==='relationship'?2:1).map(h=>h.ruler)])];
 const valid=id=>natal.planets.find(p=>p.id===id&&!p.uncertain);
 const relevantNatal=targets.map(valid).filter(Boolean).slice(0,7);
 const points=precise?targets.map(id=>id==='DSC'&&theme==='relationship'?{id,lon:wrap(natal.asc+180)}:
    id==='ASC'?{id,lon:natal.asc}:id==='MC'?{id,lon:natal.mc}:valid(id)).filter(p=>p&&Number.isFinite(p.lon)):[];
 const natalAspects=precise?(natal.aspects||[]).filter(a=>targets.includes(a.p.id)&&targets.includes(a.q.id))
   .sort((a,b)=>a.orb-b.orb).slice(0,4).map(a=>({id:a.p.id,target:a.q.id,angle:a.angle,orb:Math.round(a.orb*10)/10})):[];
 const current=selected.moving.map(id=>{
   const lon=position(A,id,at),sign=Math.floor(lon/30);
   return {id,lon,sign,...(precise?{house:(sign-first+12)%12+1}:{})};
 });
 const angles=[0,60,90,120,180];
 const pair=(lon,point,max)=>{const abs=Math.abs(((lon-point+540)%360)-180);const angle=angles.find(a=>Math.abs(abs-a)<=max);return angle===undefined?null:{angle,orb:Math.abs(abs-angle)};};
 const trim=p=>({id:p.id,sign:p.sign,...(precise&&p.house?{house:p.house}:{})});
 const rank=a=>(a.target==='DSC'?4:0)+(selected.targets.includes(a.target)?3:0)+(selected.houses.includes(a.house)?1:0)+(a.applying?.5:0)-a.orb;
 const now=precise?current.flatMap(p=>{
   const later=position(A,p.id,new Date(+at+3600000));
   return points.flatMap(q=>{
     const hit=pair(p.lon,q.lon,3);if(!hit)return [];
     const change=pair(later,q.lon,4);
     return [{id:p.id,target:q.id,angle:hit.angle,orb:Math.round(hit.orb*100)/100,applying:change?.angle===hit.angle&&change.orb<hit.orb,house:p.house}];
   });
 }).sort((a,b)=>rank(b)-rank(a)).slice(0,5):[];
 const out={method:'natal-transits-topic-v2',hasBirthTime:precise,natal:relevantNatal.map(trim),
   houses,natalAspects,current:current.map(trim),transits:now,windows:[]};
 const start=Date.parse(referenceDate+'T00:00:00Z'),end=Date.parse(horizonEnd+'T00:00:00Z');
 if(!precise||!Number.isFinite(start)||!Number.isFinite(end)||end<=start)return out;
 const days=Math.min(366,Math.round((end-start)/DAY_MS));
 const date=d=>new Date(start+d*DAY_MS).toISOString().slice(0,10);
 const runs=new Map(),moving=selected.moving.filter(id=>!['Sun','Mercury'].includes(id));
 for(let d=0;d<=days;d++){
   const tick=new Date(+at+d*DAY_MS);
   for(const id of moving){
     const lon=position(A,id,tick),house=(Math.floor(lon/30)-first+12)%12+1;
     for(const q of points){
       const hit=pair(lon,q.lon,2);
       if(!hit)continue;
       const k=id+'-'+q.id+'-'+hit.angle;
       if(!runs.has(k))runs.set(k,[]);
       const list=runs.get(k),last=list.at(-1);
       if(last?.to===d-1){
         last.to=d;
         if(hit.orb<last.orb){last.orb=hit.orb;last.best=d;last.house=house;}
       }else list.push({id,target:q.id,angle:hit.angle,orb:hit.orb,from:d,to:d,best:d,house});
     }
   }
 }
 const candidates=[...runs.values()].flat().filter(a=>a.orb<=1)
   .sort((a,b)=>rank(b)-rank(a)||a.best-b.best);
 const picks=[];
 for(const a of candidates){
   if(picks.some(p=>Math.abs(p.best-a.best)<= (days>28?10:2)))continue;
   picks.push(a);if(picks.length===4)break;
 }
 out.windows=picks.sort((a,b)=>a.best-b.best).map(a=>({id:a.id,target:a.target,angle:a.angle,orb:Math.round(a.orb*100)/100,
   house:a.house,from:date(a.from),through:date(a.to),near:date(a.best)}));
 out.scanThrough=date(days);
 return out;
}

root.NatalEngine={calculate,findCity,cities,signs,format,utc,transits,readingFactors};
})(typeof window==='undefined'?globalThis:window);
