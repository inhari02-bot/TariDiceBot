(() => {
  const app=document.querySelector('#app'), profile=app.querySelector('.profile-dialog'), dialog=app.querySelector('#history-dialog');
  const status=dialog.querySelector('[role=status]'), list=dialog.querySelector('.history-list'), detail=dialog.querySelector('.history-detail'), more=dialog.querySelector('.history-more');
  const names={tarot:'Расклад Таро',compatibility:'Совместимость',natal:'Натальная карта',forecast2027:'Прогноз на 2027 год'};
  let generation=0, offset=0;
  const date=value=>new Date(value).toLocaleString('ru-RU');
  async function read(path){
    const r=await fetch(path,{credentials:'same-origin',cache:'no-store',redirect:'error'});
    if(r.status===401)throw Error('Войдите в личный профиль.');
    if(r.status===403)throw Error('Для просмотра требуется согласие на сохранение истории.');
    if(!r.ok)throw Error('История временно недоступна.');
    return r.json();
  }
  async function page(run){
    try{
      const {entries}=await read('/api/history?limit=20&offset='+offset);
      if(run!==generation)return;
      status.textContent=entries.length||offset?'Ваши сохранённые расчёты':'Пока в истории нет расчётов.';
      for(const entry of entries){
        const b=document.createElement('button');b.type='button';b.className='profile-data-link';
        b.textContent=(names[entry.service]||'Расчёт')+' · '+date(entry.created_at);
        b.addEventListener('click',async()=>{
          const current=++generation;more.hidden=true;status.textContent='Загрузка…';detail.replaceChildren();
          try{const result=await read('/api/history/'+encodeURIComponent(entry.id));if(current!==generation)return;
            const h=document.createElement('h3');h.textContent=names[result.service]||'Расчёт';
            const q=document.createElement('p');q.textContent=result.question;
            const p=document.createElement('p');p.textContent=result.result;p.style.whiteSpace='pre-wrap';
            detail.replaceChildren(h,q,p);status.textContent=date(result.created_at);
          }catch(e){if(current===generation)status.textContent=e.message}
        });
        list.append(b);
      }
      offset+=entries.length;more.hidden=entries.length<20;
    }catch(e){if(run===generation)status.textContent=e.message}
  }
  function reset(){generation++;offset=0;list.replaceChildren();detail.replaceChildren();more.hidden=true;}
  app.querySelector('.profile-history-link').addEventListener('click',()=>{
    reset();profile.close();dialog.showModal();
    if(app.dataset.historyApi!=='enabled'){status.textContent='Личная история будет доступна после подключения защищённого аккаунта. Сейчас расклады не сохраняются.';return;}
    status.textContent='Загрузка…';page(generation);
  });
  more.addEventListener('click',()=>{more.hidden=true;page(generation)});
  dialog.querySelector('.history-memory').addEventListener('click',async()=>{
    if(app.dataset.historyApi!=='enabled'){status.textContent='Память ИИ будет доступна после подключения защищённого аккаунта.';return;}
    const run=++generation;detail.replaceChildren();more.hidden=true;
    try{const {memory}=await read('/api/memory');if(run!==generation)return;
      const h=document.createElement('h3');h.textContent='Что ИИ учитывает';
      const p=document.createElement('p');p.textContent=memory?.summary||'Память пока пуста.';p.style.whiteSpace='pre-wrap';
      detail.replaceChildren(h,p);status.textContent='Персональный контекст';
    }catch(e){if(run===generation)status.textContent=e.message}
  });
  dialog.querySelector('.history-back').addEventListener('click',()=>{dialog.close();profile.showModal()});
  dialog.querySelector('.history-close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>{reset();status.textContent=''});
})();
