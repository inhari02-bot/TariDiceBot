(()=>{'use strict';
const root=document.querySelector('#app'),panel=root?.querySelector('.reading-panel');
if(!panel)return;
const intro=panel.querySelector('.reading-intro'),summary=panel.querySelector('.reading-summary'),gallery=panel.querySelector('.reading-summary-cards'),details=panel.querySelector('.technical-details'),row=root.querySelector('.draw-row');
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
function render(){
 if(panel.hidden)return;
 const raw=intro.textContent,lines=raw.split('\n'),scheme=lines.at(-1)?.startsWith('Схема: ')?lines.pop().slice(7):'Ваш расклад';
 const question=lines.at(-1)?.startsWith('Для расклада: ')?lines.pop().slice('Для расклада: '.length):'';
 const original=lines.join('\n').replace(/^Ваш вопрос: /,'');
 intro.replaceChildren(el('span','reading-eyebrow','ТВОЙ ЛИЧНЫЙ РАСКЛАД'),el('strong','reading-scheme-title',scheme),el('span','reading-question-label','ТВОЙ ВОПРОС'),el('span','reading-question-copy',original));
 if(question&&question!==original){intro.append(el('span','reading-question-label','ФОКУС РАСКЛАДА'),el('span','reading-question-copy',question))}
 panel.querySelectorAll(':scope > h3')[0].textContent='Твои карты';panel.querySelectorAll(':scope > h3')[1].textContent='Что говорят карты';
 const cards=[...gallery.children],positions=[...row.children];
 gallery.dataset.scheme=row.dataset.scheme||'';
 gallery.style.setProperty('--reading-columns',row.style.getPropertyValue('--spread-cols')||'6');
 cards.forEach((card,i)=>{const pos=positions[i],wrap=el('button','reading-card-tile');wrap.type='button';const label=pos?.querySelector('.draw-position')?.textContent||String(i+1);wrap.setAttribute('aria-label',label+' — открыть карту');if(!['year','all'].includes(gallery.dataset.scheme)){wrap.style.gridColumn=pos?.style.gridColumn||'';wrap.style.gridRow=pos?.style.gridRow||'';}card.replaceWith(wrap);wrap.append(card,el('span','reading-card-caption',label));wrap.addEventListener('click',()=>pos?.click())});
 const paragraphs=summary.textContent.trim().split(/\n\s*\n/).filter(Boolean);
 summary.replaceChildren();
 paragraphs.forEach((t,i)=>{const block=el('section','reading-insight');if(i===0)block.classList.add('reading-insight-first');const heading=el('div','reading-insight-label',String(i+1).padStart(2,'0')+'  ·  '+(i===0?'ГЛАВНАЯ МЫСЛЬ':i===paragraphs.length-1?'ЗАВЕРШЕНИЕ':'ВЗАИМОСВЯЗИ'));block.append(heading,el('p','reading-insight-copy',t));summary.append(block)});
 details.querySelector('summary').textContent='Послание каждой карты';details.open=true;
}
new MutationObserver(render).observe(panel,{attributes:true,attributeFilter:['hidden']});
if(!panel.hidden)render();
})();