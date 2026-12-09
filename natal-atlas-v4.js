(() => {
'use strict';
const root=document.querySelector('#app .natal-result:not(.year-result)');
if(!root)return;
const q=s=>root.querySelector(s);
const chapters=q('.natal-chapters'), cards=[...chapters.querySelectorAll(':scope > details')];
if(cards.length!==11)return;
const overview=q('.natal-overview'), wheel=q('.natal-wheel'), core=q('.natal-core-reading'), atlas=q('.atlas-explore'), elements=q('.atlas-elements'), note=q(':scope > .compat-demo-note');
const hero=q('.natal-celestial-header'), heading=q('.natal-chapter-heading');
const nav=document.createElement('nav');nav.className='natal-tabs';nav.setAttribute('aria-label','Разделы натальной карты');
const tabs=['Портрет','Стихии и планеты','12 домов','Сферы жизни'];
const buttons=tabs.map((label,i)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.addEventListener('click',()=>{select(i);nav.scrollIntoView({block:'start',behavior:'auto'})});nav.append(b);return b});
const mode=document.createElement('nav');mode.className='atlas-mode';mode.setAttribute('aria-label','Выбор карты');hero.before(mode);const modes=['Натальная карта','Матрица судьбы'].map((label,i)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.addEventListener('click',()=>selectMode(i));mode.append(b);return b});hero.after(nav);mode.after(hero);
const preview=document.createElement('div');preview.className='natal-portrait-preview';preview.setAttribute('aria-live','polite');overview.after(preview);
const chart=document.createElement('div');chart.className='natal-chart-panel';chart.append(wheel);overview.before(chart);
const coreToggle=document.createElement('button');coreToggle.type='button';coreToggle.className='natal-expand';coreToggle.textContent='Как сочетаются три основы личности';coreToggle.setAttribute('aria-expanded','false');core.before(coreToggle);
const detail=q('.natal-core-detail'), combo=q('.natal-core-combination');
const elementToggle=document.createElement('button');elementToggle.type='button';elementToggle.className='natal-expand';elementToggle.textContent='Подробнее о стихиях';elementToggle.setAttribute('aria-expanded','false');elements.append(elementToggle);elements.after(atlas);
const elementDetail=q('.atlas-element-reading'), elementCombo=q('.atlas-element-combination');
function setCore(open){coreToggle.setAttribute('aria-expanded',String(open));core.hidden=!open;combo.hidden=!open;detail.hidden=!open}
function setElements(open){elementToggle.setAttribute('aria-expanded',String(open));elementDetail.hidden=!open;elementCombo.hidden=false}
coreToggle.addEventListener('click',()=>setCore(core.hidden));
elementToggle.addEventListener('click',()=>setElements(elementDetail.hidden));
q('.natal-big-three').addEventListener('click',e=>{if(e.target.closest('button'))setCore(true)});
q('.atlas-element-grid').addEventListener('click',e=>{if(e.target.closest('button'))setElements(true)});
const matrix=document.createElement('section');matrix.className='destiny-matrix';matrix.hidden=true;chapters.after(matrix);
const signs=['Овен','Телец','Близнецы','Рак','Лев','Дева','Весы','Скорпион','Стрелец','Козерог','Водолей','Рыбы'];
const drive=['действовать первым','создавать устойчивость','исследовать новое','беречь близкое','проявлять себя','разбираться в деталях','искать равновесие','докапываться до сути','расширять горизонты','строить надолго','искать собственный путь','видеть скрытые смыслы'];
const needs=['свобода действия','спокойствие и надёжность','живой диалог','чувство дома','тепло и признание','ясность и порядок','гармония','глубокое доверие','пространство и движение','опора на себя','внутренняя свобода','тишина и воображение'];
const manner=['решительным','спокойным','любознательным','чутким','ярким','внимательным','дипломатичным','загадочным','открытым','собранным','независимым','мечтательным'];
function portrait(fallback){const ids=[...q('.natal-big-three').querySelectorAll('small')].map(e=>signs.findIndex(s=>e.textContent.includes(s)));const [a,b,c]=ids;if(a<0||b<0)return fallback.split(/\n\s*\n/)[0];return 'Тебе может быть свойственно '+drive[a]+', но внутри особенно важны '+needs[b]+'. '+(c>=0?'Окружающим ты можешь казаться '+manner[c]+', хотя за первым впечатлением скрывается гораздо больше. ':'')+(a===b?'Когда желания и чувства совпадают, тебе проще выбирать свой путь.':'Твоя особенность — искать баланс между тем, что движет тобой, и тем, что даёт тебе внутреннюю опору.');}
const meanings=['Инициатива','Интуиция','Созидание','Структура','Знания','Выбор и связь','Движение','Справедливость','Самопознание','Перемены','Внутренняя сила','Новый взгляд','Трансформация','Равновесие','Желания и границы','Перестройка','Вдохновение','Воображение','Радость','Переосмысление','Целостность','Свобода'];
function reduce(n){while(n>22)n=String(n).split('').reduce((s,d)=>s+Number(d),0);return n;}
function renderMatrix(){const birth=q('.natal-birth')?.textContent.match(/(\d{2})\.(\d{2})\.(\d{4})/);const date=birth?birth[3]+'-'+birth[2]+'-'+birth[1]:document.querySelector('#app form.natal-form:not(.year-form) [name=date]')?.value;matrix.replaceChildren();if(!/^\d{4}-\d{2}-\d{2}$/.test(date||'')){matrix.hidden=true;return;}const [y,m,d]=date.split('-').map(Number);const a=reduce(d),b=m,c=reduce(String(y).split('').reduce((s,x)=>s+Number(x),0)),f=reduce(a+b+c),e=reduce(a+b+c+f);const points=[['Внешнее проявление',a,40,180],['Внутренние ориентиры',b,180,40],['Материальная сфера',c,320,180],['Тема развития',f,180,320],['Центр',e,180,180],['Ресурс мужской линии',reduce(a+b),80,80],['Ресурс женской линии',reduce(b+c),280,80],['Материальные темы',reduce(c+f),280,280],['Семейные темы',reduce(f+a),80,280],['Отношения',reduce(f+e),180,265],['Деньги',reduce(c+e),265,180],['Личное предназначение',reduce(reduce(b+f)+reduce(a+c)),180,95],['Таланты',reduce(a+e),95,180]];
const title=document.createElement('h3');title.textContent='Матрица судьбы';const intro=document.createElement('p');intro.textContent='22 аркана · символический разбор по дате рождения';const sky=document.createElement('div');sky.className='matrix-sky';const ns='http://www.w3.org/2000/svg';const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 360 360');svg.setAttribute('aria-hidden','true');for(const coords of ['40,180 180,40 320,180 180,320 40,180','80,80 280,80 280,280 80,280 80,80','40,180 320,180','180,40 180,320','80,80 280,280','280,80 80,280']){const l=document.createElementNS(ns,'polyline');l.setAttribute('points',coords);l.setAttribute('fill','none');l.setAttribute('stroke','#cba46a');l.setAttribute('opacity','.65');svg.append(l)}sky.append(svg);const detail=document.createElement('p');detail.className='matrix-detail';let buttons=[];function show(i){const [label,n]=points[i];detail.textContent=label+' · '+n+' — '+meanings[n-1]+'. В этой позиции аркан предлагает обратить внимание на то, как тема «'+meanings[n-1].toLowerCase()+'» проявляется в твоих решениях и привычках.';buttons.forEach((v,j)=>v.setAttribute('aria-pressed',String(i===j)))}points.forEach(([label,n,x,y],i)=>{const btn=document.createElement('button');btn.type='button';btn.textContent=n;btn.title=label;btn.setAttribute('aria-label',label+': '+n);btn.style.left=x/3.6+'%';btn.style.top=y/3.6+'%';btn.addEventListener('click',()=>show(i));buttons.push(btn);sky.append(btn)});const topics=document.createElement('div');topics.className='matrix-topics';points.forEach(([label,n],i)=>{const row=document.createElement('details');const sum=document.createElement('summary');sum.textContent=label+' · '+n;const p=document.createElement('p');p.textContent=meanings[n-1]+' — символическая тема для размышления. Как она проявляется в ваших привычках и выборе? Что помогает пользоваться её ресурсом, а что мешает?';row.append(sum,p);row.addEventListener('toggle',()=>{if(row.open)show(i)});topics.append(row)});const note=document.createElement('small');note.textContent='Нумерологическая интерпретация, не научный прогноз. Используется выбранная схема числового сокращения до 22; разные школы используют разные формулы. Подписка пока не ограничивает доступ.';const energy=document.createElement('h4');energy.className='matrix-energy';energy.textContent='Твоя центральная энергия';matrix.append(title,intro,sky,energy,detail,topics,note);show(4);}

const houses=document.createElement('section');houses.className='atlas-houses';atlas.after(houses);
const houseNames=['Личность','Финансы','Общение','Дом и семья','Творчество','Повседневность','Партнёрство','Трансформации','Обучение','Карьера','Друзья','Подсознание'];
function renderHouses(){houses.replaceChildren();const h=document.createElement('h3');h.textContent='12 домов';const intro=document.createElement('p');intro.textContent='Сферы жизни, в которых раскрывается твой потенциал';const grid=document.createElement('div');grid.className='house-grid';const panel=document.createElement('div');panel.className='house-detail';const readings=(cards[2].querySelector('.reading-live')?.textContent||'').split(/\n\s*\n/);const bs=[];function show(i){bs.forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)));panel.replaceChildren();const title=document.createElement('h4');title.textContent=(i+1)+' дом — '+houseNames[i];const p=document.createElement('p');p.textContent=readings[i]||'Для индивидуального разбора необходимо точное время рождения.';panel.append(title,p)}houseNames.forEach((name,i)=>{const b=document.createElement('button');b.type='button';b.className='house-choice';b.dataset.house=String(i+1);b.textContent=(i+1)+'. '+name;b.addEventListener('click',()=>show(i));bs.push(b);grid.append(b)});houses.append(h,intro,grid,panel);show(0)}
const groups=[[0,10],[1,4],[2,3],[5,6,7,8,9]];
let active=0, currentMode=0;
function selectMode(i){currentMode=i;root.dataset.atlasMode=String(i);modes.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));hero.hidden=false;nav.hidden=chapters.hidden=i===1;houses.hidden=i===1;if(i===0){select(active);return;}[overview,preview,coreToggle,core,elements,chart,atlas,note,houses].forEach(el=>el.hidden=true);matrix.hidden=false;}

function select(i){
 active=i;if(currentMode===1)return;root.dataset.natalTab=String(i);
 buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
 [overview,preview,coreToggle].forEach(el=>el.hidden=i!==0);elements.hidden=i!==1;houses.hidden=i!==2;
 core.hidden=i!==0||coreToggle.getAttribute('aria-expanded')!=='true';
 chart.hidden=i!==0;atlas.hidden=i!==1;note.hidden=i!==0;matrix.hidden=true;
 cards.forEach((c,j)=>{c.hidden=!groups[i].includes(j);if(c.hidden)c.open=false});
 heading.querySelector('h3').textContent=['Глубже о личности','Подробности планет','Аспекты и дома','Ваши внутренние миры'][i];
 heading.querySelector('p').textContent=['Откройте полный разбор сочетаний и темперамента.','Положения и их значения.','Подробные расчёты.','Выберите сферу, которую хотите исследовать.'][i];
 heading.querySelector('span').textContent=['ВАША ИСТОРИЯ','СТИХИИ И ПЛАНЕТЫ','12 ДОМОВ','СФЕРЫ ЖИЗНИ'][i];
}
cards.forEach(c=>c.addEventListener('toggle',()=>{if(c.open&&!c.hidden){cards.forEach(other=>{if(other!==c)other.open=false});}else if(c===cards[10]&&active===0)preview.hidden=false}));
function reset(){
 cards.forEach(c=>c.open=false);setCore(false);setElements(false);
 const text=combo.querySelector('p')?.textContent||cards[10].querySelector('.reading-live')?.textContent||''; renderMatrix();renderHouses();
 preview.replaceChildren();const h=document.createElement('h3');h.textContent='Твой внутренний портрет';const p=document.createElement('p');p.textContent=portrait(text);preview.append(h,p);
 const b=document.createElement('button');b.type='button';b.className='natal-expand';b.textContent='Читать полный портрет';b.addEventListener('click',()=>{cards[10].open=true;cards[10].scrollIntoView({block:'start',behavior:'smooth'})});preview.append(b);
 const grid=q('.atlas-element-grid');if(grid.children.length===4){const a=[...grid.children];grid.append(a[0],a[2],a[3],a[1]);}active=0;selectMode(0);
}
new MutationObserver(()=>{if(!root.hidden)reset()}).observe(root,{attributes:true,attributeFilter:['hidden']});
if(!root.hidden)reset();else selectMode(0);
})();