// Open Telegram from the same user gesture that starts the login.
document.addEventListener('DOMContentLoaded',()=>{
 const dialog=document.querySelector('.profile-dialog');if(!dialog)return;
 let provider='',busy=false;
 dialog.addEventListener('click',async e=>{
  const choice=e.target.closest('[data-provider]');if(choice)provider=choice.dataset.provider;
  const btn=e.target.closest('.profile-continue');if(!btn||provider!=='Telegram')return;
  e.stopImmediatePropagation();if(busy)return;
  const missing=[...dialog.querySelectorAll('.legal-registration input')].find(x=>!x.checked);
  if(missing){missing.reportValidity();missing.focus();return}
  const status=dialog.querySelector('.profile-provider-status');if(!status)return;
  busy=true;btn.disabled=true;status.textContent='Создаём запрос на вход…';
  let telegramTab=null,handedOff=false,cancelled=false;
  const onClose=()=>{cancelled=true;closeBlank()};
  function closeBlank(){if(!handedOff&&telegramTab){try{telegramTab.close()}catch{}}}
  dialog.addEventListener('close',onClose,{once:true});
  // Reserve a tab before the first await: mobile browsers can block an async popup.
  try{
   telegramTab=window.open('about:blank','_blank');
   if(telegramTab)telegramTab.opener=null;
  }catch{closeBlank();telegramTab=null}
  const post=async(path,data)=>{const r=await fetch(path,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});if(!r.ok||!r.headers.get('content-type')?.includes('application/json'))throw Error('Unavailable');return r.json()};
  try{
   const c=await post('/api/auth/start',{provider:'telegram'});
   if(cancelled||!dialog.open)return;
   if(!/^[A-Za-z0-9_-]{43}$/.test(c.id)||!/^[A-Za-z0-9_-]{43}$/.test(c.browserSecret))throw Error('Invalid challenge');
   const url='https://t.me/TarotDiceBot?start=auth_'+c.id;
   if(telegramTab){
    try{if(!telegramTab.closed){telegramTab.location.replace(url);handedOff=true}}catch{closeBlank()}
   }
   if(handedOff){status.textContent='Подтвердите вход в Telegram и вернитесь в эту вкладку.';}
   else{
    status.textContent='Браузер не открыл Telegram автоматически. ';
    const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.textContent='Открыть Telegram';status.append(a);
   }
   const end=Date.now()+Math.min(300000,Number(c.expiresIn)*1000||300000);
   while(Date.now()<end&&!cancelled&&dialog.open){
    await new Promise(r=>setTimeout(r,2000));
    if(cancelled||!dialog.open)return;
    const result=await post('/api/auth/redeem',{id:c.id,browserSecret:c.browserSecret});
    if(cancelled||!dialog.open)return;
    if(result.status==='authenticated'){status.textContent='Вход подтверждён.';return}
    if(result.status!=='pending')throw Error('Invalid challenge');
   }
   if(!cancelled)status.textContent='Запрос завершён. Начните вход заново.';
  }catch{if(!cancelled)status.textContent='Вход через Telegram пока недоступен. Попробуйте позже.'}
  finally{closeBlank();dialog.removeEventListener('close',onClose);busy=false;btn.disabled=false}
 },true);
});
