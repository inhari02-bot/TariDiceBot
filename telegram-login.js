// Telegram login UI; leaves VK and local profile behavior unchanged.
document.addEventListener('DOMContentLoaded',()=>{
 const dialog=document.querySelector('.profile-dialog');if(!dialog)return;
 let provider='',busy=false;
 dialog.addEventListener('click',async e=>{
  const choice=e.target.closest('[data-provider]');if(choice)provider=choice.dataset.provider;
  const btn=e.target.closest('.profile-continue');if(!btn||provider!=='Telegram')return;
  e.stopImmediatePropagation();if(busy)return;
  const missing=[...dialog.querySelectorAll('.legal-registration input')].find(x=>!x.checked);
  if(missing){missing.reportValidity();missing.focus();return}
  const status=dialog.querySelector('.profile-provider-status');
  busy=true;btn.disabled=true;status.textContent='Создаём запрос на вход…';
  const post=async(path,data)=>{const r=await fetch(path,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});if(!r.ok||!r.headers.get('content-type')?.includes('application/json'))throw Error('Unavailable');return r.json()};
  try{
   const c=await post('/api/auth/start',{provider:'telegram'});
   if(!/^[A-Za-z0-9_-]{43}$/.test(c.id)||!/^[A-Za-z0-9_-]{43}$/.test(c.browserSecret))throw Error('Invalid challenge');
   status.textContent='Откройте Telegram и подтвердите вход. ';const a=document.createElement('a');a.href='https://t.me/TarotDiceBot?start=auth_'+c.id;a.target='_blank';a.rel='noopener noreferrer';a.textContent='Открыть бота';status.append(a);
   const end=Date.now()+Math.min(300000,Number(c.expiresIn)*1000||300000);
   while(Date.now()<end&&dialog.open){await new Promise(r=>setTimeout(r,2000));const result=await post('/api/auth/redeem',{id:c.id,browserSecret:c.browserSecret});if(result.status==='authenticated'){status.textContent='Вход подтверждён.';return}if(result.status!=='pending')throw Error('Invalid challenge')}
   status.textContent='Запрос завершён. Начните вход заново.';
  }catch{status.textContent='Вход через Telegram пока недоступен. Попробуйте позже.'}finally{busy=false;btn.disabled=false}
 },true);
});
