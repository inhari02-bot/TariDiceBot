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
const tabs=['Портрет','Сферы жизни','Карта неба'];
const buttons=tabs.map((label,i)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.addEventListener('click',()=>{select(i);nav.scrollIntoView({block:'start',behavior:'auto'})});nav.append(b);return b});
hero.after(nav);
const preview=document.createElement('div');preview.className='natal-portrait-preview';preview.setAttribute('aria-live','polite');overview.before(preview);
const chart=document.createElement('div');chart.className='natal-chart-panel';chart.append(wheel);atlas.before(chart);
const coreToggle=document.createElement('button');coreToggle.type='button';coreToggle.className='natal-expand';coreToggle.textContent='Как сочетаются три основы личности';coreToggle.setAttribute('aria-expanded','false');core.before(coreToggle);
const detail=q('.natal-core-detail'), combo=q('.natal-core-combination');
const elementToggle=document.createElement('button');elementToggle.type='button';elementToggle.className='natal-expand';elementToggle.textContent='Как стихии работают вместе';elementToggle.setAttribute('aria-expanded','false');elements.append(elementToggle);
const elementDetail=q('.atlas-element-reading'), elementCombo=q('.atlas-element-combination');
function setCore(open){coreToggle.setAttribute('aria-expanded',String(open));core.hidden=!open;combo.hidden=!open;detail.hidden=!open}
function setElements(open){elementToggle.setAttribute('aria-expanded',String(open));elementDetail.hidden=!open;elementCombo.hidden=!open}
coreToggle.addEventListener('click',()=>setCore(core.hidden));
elementToggle.addEventListener('click',()=>setElements(elementCombo.hidden));
q('.natal-big-three').addEventListener('click',e=>{if(e.target.closest('button'))setCore(true)});
q('.atlas-element-grid').addEventListener('click',e=>{if(e.target.closest('button'))setElements(true)});
const groups=[[0,4,10],[5,6,7,8,9],[1,2,3]];
let active=0;
function select(i){
 active=i;root.dataset.natalTab=String(i);
 buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
 [overview,preview,coreToggle,elements].forEach(el=>el.hidden=i!==0);
 core.hidden=i!==0||coreToggle.getAttribute('aria-expanded')!=='true';
 [chart,atlas,note].forEach(el=>el.hidden=i!==2);
 cards.forEach((c,j)=>{c.hidden=!groups[i].includes(j);if(c.hidden)c.open=false});
 heading.querySelector('h3').textContent=['Глубже о личности','Ваши внутренние миры','Астрологические подробности'][i];
 heading.querySelector('p').textContent=['Откройте полный разбор сочетаний и темперамента.','Выберите сферу, которую хотите исследовать.','Положения, дома, аспекты и подробные расчёты.'][i];
 heading.querySelector('span').textContent=['ВАША ИСТОРИЯ','СФЕРЫ ЖИЗНИ','КАРТА НЕБА'][i];
}
cards.forEach(c=>c.addEventListener('toggle',()=>{if(c.open&&!c.hidden){cards.forEach(other=>{if(other!==c)other.open=false});if(c===cards[10])preview.hidden=true}else if(c===cards[10]&&active===0)preview.hidden=false}));
function reset(){
 cards.forEach(c=>c.open=false);setCore(false);setElements(false);
 const text=combo.querySelector('p')?.textContent||cards[10].querySelector('.reading-live')?.textContent||'';
 preview.replaceChildren();const h=document.createElement('h3');h.textContent='Главное о личности';const p=document.createElement('p');p.textContent=text.split(/\n\s*\n/)[0]||'';preview.append(h,p);
 const b=document.createElement('button');b.type='button';b.className='natal-expand';b.textContent='Читать полный портрет';b.addEventListener('click',()=>{cards[10].open=true;preview.hidden=true;cards[10].scrollIntoView({block:'start',behavior:'smooth'})});preview.append(b);
 select(0);
}
new MutationObserver(()=>{if(!root.hidden)reset()}).observe(root,{attributes:true,attributeFilter:['hidden']});
if(!root.hidden)reset();else select(0);
})();