document.addEventListener('DOMContentLoaded',()=>{
 const dialog=document.querySelector('#app .account-dialog'),trigger=document.querySelector('#app .profile-trigger');
 if(!dialog||!trigger)return;
 const guest=dialog.querySelector('.account-guest'),member=dialog.querySelector('.account-member'),status=dialog.querySelector('.profile-auth-status');
 const title=dialog.querySelector('#profile-title'),subtitle=dialog.querySelector('.account-subtitle');
 const loginButton=dialog.querySelector('.account-login'),logoutButton=dialog.querySelector('.account-logout');
 const pageUrl=new URL(location.href);
 let returnFromBot=pageUrl.searchParams.get('telegram_return')==='1';
 if(returnFromBot){pageUrl.searchParams.delete('telegram_return');history.replaceState(history.state,'',pageUrl);}
 const key='tr.telegram-return-until',pendingReadingKey='tr.pending-reading-consent-v1';
 const requiredReading=guest.querySelector('[name=readingConsentAtLogin]'),setting=member.querySelector('[name=readingConsentInProfile]'),settingStatus=member.querySelector('[data-reading-consent-status]');
 let consentRun=0,lastConsent=false;
 let request=null,retry,activeUntil=0,generation=0,busy=false,openAfterReturn=returnFromBot;
 const requiredChecks=()=>[...guest.querySelectorAll('input[required]')];
 const updateLoginButton=()=>{loginButton.disabled=busy||!requiredChecks().length||requiredChecks().some(input=>!input.checked);};
 guest.addEventListener('change',updateLoginButton);

 try{activeUntil=Number(sessionStorage.getItem(key))||0;openAfterReturn ||= activeUntil>Date.now()}catch{}
 function clearPending(){clearTimeout(retry);activeUntil=0;try{sessionStorage.removeItem(key)}catch{}}
 function message(value){status.textContent=value;status.hidden=!value;}
 async function post(path,data){
  const res=await fetch(path,{method:'POST',credentials:'same-origin',cache:'no-store',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(8000)});
  if(!res.ok||!res.headers.get('content-type')?.includes('application/json'))throw Error('Unavailable');
  return res.json();
 }
 async function loadReadingConsent(){
  const run=++consentRun;
  if(!setting)return;
  setting.disabled=true;settingStatus.textContent='';
  try{
   let pending=false;
   try{pending=sessionStorage.getItem(pendingReadingKey)==='yes'&&Number(sessionStorage.getItem(key))>Date.now();sessionStorage.removeItem(pendingReadingKey);}catch{}
   const r=pending?await post('/api/reading',{action:'consent',version:1,allowed:true}):await (async()=>{
    const res=await fetch('/api/reading',{credentials:'same-origin',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(6000)});
    if(!res.ok||!res.headers.get('content-type')?.includes('application/json'))throw Error('Unavailable');
    return res.json();
   })();
   if(run!==consentRun)return;
   lastConsent=r.consent===true;setting.checked=lastConsent;setting.disabled=false;if(!lastConsent)setting.closest('details').open=true;
  }catch{if(run===consentRun){setting.checked=false;settingStatus.textContent='Не удалось проверить настройку. Откройте профиль ещё раз.';}}
 }
 window.addEventListener('reading-consent-updated',()=>{if(dialog.dataset.accountState==='authenticated')loadReadingConsent();});
 setting?.addEventListener('change',async()=>{
  if(dialog.dataset.accountState!=='authenticated'||setting.disabled)return;
  const run=++consentRun,allowed=setting.checked;setting.disabled=true;
  try{
   const r=await post('/api/reading',{action:'consent',version:1,allowed});
   if(run!==consentRun)return;
   if(r.consent!==allowed)throw Error('Unavailable');
   lastConsent=allowed;settingStatus.textContent=allowed?'Разбор включён.':'Разбор отключён. Вопросы не будут отправляться.';
  }catch{if(run===consentRun){setting.checked=lastConsent;settingStatus.textContent='Не удалось сохранить настройку.';}}
  finally{if(run===consentRun)setting.disabled=false;}
 });
 function render(state,displayName){
  const signed=state==='authenticated';
  dialog.dataset.accountState=state;
  guest.hidden=signed||state==='checking'||state==='pending';
  member.hidden=!signed;
  const name=typeof displayName==='string'?Array.from(displayName.trim()).slice(0,64).join(''):'';
  title.textContent=signed?(name?'Добро пожаловать, '+name+'!':'Добро пожаловать!'):'Вход в профиль';
  subtitle.textContent=signed?'Личный профиль':'Ваша карта и история раскладов';
  updateLoginButton();
  if(signed)message('');
  else if(state==='checking')message('Проверяем вход…');
  else if(state==='pending')message('Подтвердите вход в боте и вернитесь сюда.');
  else if(state==='expired')message('Запрос на вход истёк. Попробуйте ещё раз.');
  else if(returnFromBot)message('Вернитесь в браузер, из которого начали вход. В этой вкладке запрос не найден.');
  else message('');
 }
 function check(){
  if(request||busy||document.hidden)return;
  clearTimeout(retry);
  const version=generation,previous=dialog.dataset.accountState;
  request=post('/api/auth/redeem',{mode:'browser'}).then(({status:state,displayName})=>{
   if(generation!==version)return;
   if(!['guest','authenticated','pending','expired'].includes(state))throw Error('Invalid response');
   const shouldOpen=openAfterReturn;
   openAfterReturn=false;
   render(state,displayName);
   if(shouldOpen&&!dialog.open)trigger.click();
   if(state==='pending'){
    activeUntil ||= Date.now()+300000;
    if(Date.now()<activeUntil)retry=setTimeout(check,2300);
   }else{if(state==='authenticated')loadReadingConsent();else{consentRun++;try{sessionStorage.removeItem(pendingReadingKey);}catch{}}clearPending();returnFromBot=false;}
  }).catch(()=>{
   if(generation!==version)return;
   if(previous==='authenticated')message('Не удалось обновить вход. Повторим при возвращении на сайт.');
   else{render('guest');message('Не удалось проверить вход. Откройте профиль ещё раз.');}
  }).finally(()=>{request=null});
 }
 render('checking');updateLoginButton();
 trigger.addEventListener('click',check);
 const resume=()=>{if(!document.hidden)check()};
 window.addEventListener('pageshow',resume);
 document.addEventListener('visibilitychange',resume);
 check();
 loginButton.addEventListener('click',async()=>{
  if(busy)return;
  const missing=requiredChecks().find(input=>!input.checked);
  if(missing){missing.reportValidity();missing.focus();return;}
  busy=true;generation++;updateLoginButton();message('Создаём запрос на вход…');
  let closed=false;
  const close=()=>{closed=true};
  dialog.addEventListener('close',close,{once:true});
  try{
   const result=await post('/api/auth/start',{provider:'telegram',mode:'browser'});
   if(closed||!dialog.open)return;
   if(!/^https:\/\/t\.me\/TarotDiceBot\?start=auth_[A-Za-z0-9_-]{43}$/.test(result.url)||result.browserSecret)throw Error('Invalid response');
   activeUntil=Date.now()+Math.min(300000,Number(result.expiresIn)*1000||300000);
   openAfterReturn=true;
   try{sessionStorage.setItem(key,String(activeUntil));if(requiredReading?.checked)sessionStorage.setItem(pendingReadingKey,'yes');else sessionStorage.removeItem(pendingReadingKey);}catch{}
   message('Подтвердите вход в Telegram и вернитесь на сайт. ');
   const fallback=document.createElement('a');fallback.href=result.url;fallback.rel='noreferrer';fallback.textContent='Открыть Telegram';status.append(fallback);
   location.assign(result.url);
  }catch{if(!closed)message('Вход через Telegram пока недоступен. Попробуйте позже.');}
  finally{dialog.removeEventListener('close',close);busy=false;updateLoginButton();}
 });
 logoutButton.addEventListener('click',async()=>{
  if(busy)return;
  busy=true;generation++;logoutButton.disabled=true;
  try{
   // A check already in flight must settle before clearing the browser session.
   if(request)await request;
   consentRun++;
   const result=await post('/api/auth/redeem',{mode:'logout'});
   if(result.status!=='guest')throw Error('Invalid response');
   clearPending();returnFromBot=false;openAfterReturn=false;
   if(requiredReading)requiredReading.checked=false;if(setting)setting.checked=false;
   try{sessionStorage.removeItem(pendingReadingKey);}catch{}
   requiredChecks().forEach(input=>{input.checked=false});updateLoginButton();
   render('guest');loginButton.focus();
  }catch{message('Не удалось выйти из аккаунта. Попробуйте ещё раз.');}
  finally{logoutButton.disabled=false;busy=false;updateLoginButton();}
 });
});
