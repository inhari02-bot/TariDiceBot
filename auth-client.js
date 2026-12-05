(()=> {
 const dialog=document.querySelector('.profile-dialog[aria-labelledby="profile-title"]');
 if(!dialog)return;
 const status=dialog.querySelector('.profile-auth-status'),button=dialog.querySelector('[data-provider="Telegram"]');
 const base=location.pathname.includes('/TariDiceBot/')?'/TariDiceBot':'';
 const api=async(path,body)=>{const response=await fetch(base+'/api/'+path,{method:body?'POST':'GET',credentials:'same-origin',cache:'no-store',...(body?{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});if(!response.headers.get('content-type')?.includes('application/json'))throw Error('Сервер авторизации ещё не подключён.');return {status:response.status,data:await response.json()}};
 const link=document.createElement('a');link.hidden=true;link.textContent='Открыть Telegram и подтвердить вход';link.rel='noopener noreferrer';link.target='_blank';link.className='spread-submit';status.after(link);
 const logout=document.createElement('button');logout.type='button';logout.hidden=true;logout.textContent='Выйти из аккаунта';logout.className='spread-submit';link.after(logout);
 let timer=null,pending=null,busy=false;
 const stop=()=>{clearTimeout(timer);timer=null;pending=null;link.hidden=true;try{sessionStorage.removeItem('tarot.auth.pending')}catch{}};
 function show(account){if(account){status.textContent='Вы вошли. '+({trial:'Пробный режим',ticket:'Входной билет',subscription:'Входной билет + подписка'}[account.plan]||'');logout.hidden=false;button.hidden=true}else{logout.hidden=true;button.hidden=false;status.textContent='Войдите через Telegram.'}}
 async function refresh(){try{const r=await api('me');if(r.status===200)show(r.data.account)}catch{}}
 async function poll(){if(!pending)return;if(Date.now()>pending.expires){stop();status.textContent='Время входа истекло. Начните заново.';return}try{const r=await api('auth/finish',{code:pending.code,browserSecret:pending.secret});if(r.status===200){stop();show(r.data.account);return}if(r.status!==409&&r.status!==429){stop();status.textContent='Не удалось завершить вход. Попробуйте снова.';return}}catch{}timer=setTimeout(poll,5000)}
 button.addEventListener('click',async e=>{e.stopImmediatePropagation();if(busy)return;busy=true;stop();try{const secret=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');const r=await api('auth/start',{provider:'telegram',purpose:'login',browserSecret:secret});if(r.status!==200)throw Error('Вход временно недоступен.');const expected='https://t.me/TarotDiceBot?start='+r.data.code;if(r.data.url!==expected||!/^[-_A-Za-z0-9]{32}$/.test(r.data.code))throw Error('Некорректная ссылка.');pending={secret,code:r.data.code,expires:Date.now()+300000};try{sessionStorage.setItem('tarot.auth.pending',JSON.stringify(pending))}catch{}link.href=expected;link.hidden=false;status.textContent='Откройте бота и подтвердите вход. Затем вернитесь сюда.';poll()}catch(err){status.textContent=err.message||'Вход временно недоступен.'}finally{busy=false}},true);
 logout.addEventListener('click',async()=>{try{const r=await api('logout',{});if(r.status===200){stop();show(null)}}catch{status.textContent='Не удалось выйти. Попробуйте снова.'}});
 try{pending=JSON.parse(sessionStorage.getItem('tarot.auth.pending')||'null')}catch{}if(pending&&Date.now()<pending.expires){link.href='https://t.me/TarotDiceBot?start='+pending.code;link.hidden=false;poll()}else stop();
 refresh();
})();
