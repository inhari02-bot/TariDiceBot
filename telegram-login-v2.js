document.addEventListener('DOMContentLoaded',()=>{
 const dialog=document.querySelector('#app .profile-dialog'),trigger=document.querySelector('#app .profile-trigger');
 if(!dialog||!trigger)return;
 const consent=dialog.querySelector('.profile-consent-step');
 const auth=dialog.querySelector('.profile-auth'),status=dialog.querySelector('.profile-provider-status');
 const providers=[...auth.querySelectorAll('.profile-intro,.profile-providers,.profile-auth-note,.profile-menu-divider')];
 const sessionMessage=document.createElement('p');
 sessionMessage.className='profile-auth-note';
 sessionMessage.setAttribute('role','status');
 sessionMessage.hidden=true;
 auth.prepend(sessionMessage);
 const ui={
  authenticated:'Вы вошли через Telegram.',
  pending:'Подтвердите вход в боте и вернитесь сюда.',
  expired:'Запрос на вход истёк. Начните заново.'
 };
 const pageUrl=new URL(location.href);
 let returnFromBot=pageUrl.searchParams.get('telegram_return')==='1';
 if(returnFromBot){
  pageUrl.searchParams.delete('telegram_return');
  history.replaceState(history.state,'',pageUrl);
 }
 let provider='',starting=false,request=null,retry,activeUntil=0,generation=0,openAfterReturn=returnFromBot;
 const key='tr.telegram-return-until';
 try{
  activeUntil=Number(sessionStorage.getItem(key))||0;
  openAfterReturn ||= activeUntil>Date.now();
 }catch{}
 const clearPending=()=>{
  activeUntil=0;
  try{sessionStorage.removeItem(key)}catch{}
 };
 const post=async(path,data)=>{
  const response=await fetch(path,{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(8000)});
  if(!response.ok||!response.headers.get('content-type')?.includes('application/json'))throw Error('Unavailable');
  return response.json();
 };
 function render(state){
  const show=status=>{sessionMessage.textContent=status;sessionMessage.hidden=!status};
  providers.forEach(el=>{el.hidden=state==='authenticated'});
  if(state==='authenticated'){
   if(!consent.hidden)consent.querySelector('.profile-step-back').click();
   show(ui.authenticated);
  }else if(state==='pending'){
   if(openAfterReturn&&!consent.hidden)consent.querySelector('.profile-step-back').click();
   show(ui.pending);
  }
  else if(state==='expired'){show(ui.expired)}
  else if(returnFromBot){show('Вернитесь в браузер, из которого начали вход. Здесь запрос не найден.')}
  else{show('')}
  if(openAfterReturn&&!dialog.open)trigger.click();
  openAfterReturn=false;
 }
 function check(){
  if(request||starting||document.hidden)return;
  clearTimeout(retry);
  const version=generation;
  request=post('/api/auth/redeem',{mode:'browser'}).then(({status:state})=>{
   if(generation!==version)return;
   if(!['guest','authenticated','pending','expired'].includes(state))throw Error('Invalid response');
   render(state);
   if(state==='pending'){
    activeUntil ||= Date.now()+300000;
    if(Date.now()<activeUntil)retry=setTimeout(check,2300);
   }else{
    clearPending();
    returnFromBot=false;
   }
  }).catch(()=>{
   if(activeUntil>Date.now()||returnFromBot){
    sessionMessage.textContent='Не удалось проверить вход. Откройте профиль ещё раз.';
    sessionMessage.hidden=false;
   }
  }).finally(()=>{request=null});
 }
 trigger.addEventListener('click',check);
 const resume=()=>{if(dialog.open||openAfterReturn||activeUntil>Date.now())check()};
 window.addEventListener('pageshow',resume);
 document.addEventListener('visibilitychange',resume);
 if(openAfterReturn)check();
 dialog.addEventListener('click',async e=>{
  const choice=e.target.closest('[data-provider]');
  if(choice)provider=choice.dataset.provider;
  const btn=e.target.closest('.profile-continue');
  if(!btn||provider!=='Telegram')return;
  e.stopImmediatePropagation();
  if(starting)return;
  const missing=[...consent.querySelectorAll('.legal-registration input')].find(input=>!input.checked);
  if(missing){missing.reportValidity();missing.focus();return;}
  starting=true;
  generation++;
  btn.disabled=true;
  status.textContent='Создаём запрос на вход…';
  let closed=false;
  const close=()=>{closed=true};
  dialog.addEventListener('close',close,{once:true});
  try{
   const result=await post('/api/auth/start',{provider:'telegram',mode:'browser'});
   if(closed||!dialog.open||consent.hidden)return;
   if(!/^https:\/\/t\.me\/TarotDiceBot\?start=auth_[A-Za-z0-9_-]{43}$/.test(result.url)||result.browserSecret)throw Error('Invalid challenge');
   activeUntil=Date.now()+Math.min(300000,Number(result.expiresIn)*1000||300000);
   openAfterReturn=true;
   try{sessionStorage.setItem(key,String(activeUntil))}catch{}
   status.textContent='Подтвердите вход в Telegram и вернитесь на сайт. ';
   const fallback=document.createElement('a');
   fallback.href=result.url;
   fallback.rel='noreferrer';
   fallback.textContent='Открыть Telegram';
   status.append(fallback);
   location.assign(result.url);
  }catch{if(!closed)status.textContent='Вход через Telegram пока недоступен. Попробуйте позже.'}
  finally{
   dialog.removeEventListener('close',close);
   btn.disabled=false;
   starting=false;
  }
 },true);
});
