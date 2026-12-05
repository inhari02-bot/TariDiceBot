import {randomBytes,createHash,timingSafeEqual} from 'node:crypto';
export const PLANS=Object.freeze({
 trial:Object.freeze({tarot:3,natal:0,compatibilityMonthly:0,forecastMonthly:0,savedOthers:0}),
 ticket:Object.freeze({priceRub:680,tarot:null,natal:2,compatibilityMonthly:2,forecastMonthly:0,savedOthers:0}),
 subscription:Object.freeze({priceRub:199,period:'month',tarot:null,natal:null,compatibilityMonthly:2,forecastMonthly:3,savedOthers:5})
});
const providers=new Set(['telegram','vk','max']);
const hash=v=>createHash('sha256').update(v).digest();
const nonce=()=>randomBytes(24).toString('base64url');
const validId=v=>typeof v==='string'&&/^[-_a-zA-Z0-9]{1,128}$/.test(v);
const button=(text,action)=>({text,action});
const view=(text,buttons=[])=>({text,buttons});
export const menu=()=>view('Добро пожаловать в «Твой расклад»! Здесь можно войти на сайт, узнать о возможностях сервиса и управлять доступом.',[
 button('Авторизироваться','login_help'),button('Входной билет · 680 ₽','ticket'),button('Подписка · 199 ₽/мес.','subscription'),button('Мой доступ','access')
]);
export const planInfo=kind=>kind==='ticket'?view('Входной билет — 680 ₽ один раз. Безлимитные Таро, две натальные карты, сохранение своей карты, её учёт в раскладах и два расчёта совместимости в месяц.',[button('Оплатить','pay_ticket'),button('Назад','menu')]):view('Подписка — 199 ₽ в месяц дополнительно к входному билету. Безлимитные расчёты натальных карт, сохранение ещё пяти людей, три прогноза на 2027 год в месяц.',[button('Оплатить','pay_subscription'),button('Назад','menu')]);
// Development-only in-memory challenge store. Deploy with persistent transactional storage and rate limits.
export function createBotFlow({clock=Date.now,ttlMs=300000,documents,checkMembership}){
 if(!documents||!['agreement','privacyConsent'].every(k=>typeof documents[k]?.version==='string'&&/^https:\/\//.test(documents[k]?.url)))throw TypeError('Versioned HTTPS documents required');
 if(typeof checkMembership!=='function')throw TypeError('Membership verifier required');
 const pending=new Map();
 const purge=()=>{for(const [k,v] of pending)if(v.expires<=clock())pending.delete(k)};
 function begin({provider,purpose='login',owner=null,browserSecret}){
  if(!providers.has(provider)||!['login','link','pay_ticket','pay_subscription'].includes(purpose)||typeof browserSecret!=='string'||browserSecret.length<32||browserSecret.length>256)throw TypeError('Invalid challenge');
  if((purpose!=='login')&&!validId(owner))throw TypeError('Verified account required');
  purge();if(pending.size>=10000)throw Error('Too many challenges');
  const code=nonce();pending.set(code,{provider,purpose,owner,browserHash:hash(browserSecret),expires:clock()+ttlMs,stage:'new',subject:null});return code;
 }
 function get(code,provider,subject){
  purge();const p=pending.get(code);if(!p||p.provider!==provider||!validId(subject)||p.subject&&p.subject!==subject)throw Error('Invalid or expired login');
  return p;
 }
 function start(code,provider,subject){
  const p=get(code,provider,subject);if(p.stage!=='new'&&p.stage!=='membership')throw Error('Challenge already started');
  p.subject=subject;p.stage='membership';
  return view('Чтобы продолжить, подпишитесь на наш канал и подтвердите подписку.',[button('Проверить подписку','check:'+code)]);
 }
 async function act(code,provider,subject,action){
  const p=get(code,provider,subject);if(p.subject!==subject)throw Error('Start the challenge first');
  if(action==='check'&&p.stage==='membership'){
   const member=await checkMembership(provider,subject);
   if(pending.get(code)!==p||p.expires<=clock()||p.stage!=='membership')throw Error('Challenge expired or changed');
   if(member!==true)return view('Подписка пока не подтверждена.',[button('Проверить снова','check:'+code)]);
   p.stage='agreement';return { ...view('Ознакомьтесь с пользовательским соглашением.',[button('Принять соглашение','agreement:'+code)]),links:[{text:'Пользовательское соглашение',url:documents.agreement.url}]};
  }
  if(action==='agreement'&&p.stage==='agreement'){
   p.agreement={version:documents.agreement.version,at:clock()};p.stage='privacy';return {...view('Отдельно подтвердите согласие на обработку персональных данных.',[button('Дать согласие','privacy:'+code)]),links:[{text:'Согласие на обработку данных',url:documents.privacyConsent.url}]};
  }
  if(action==='privacy'&&p.stage==='privacy'){
   p.privacy={version:documents.privacyConsent.version,at:clock()};p.stage='confirm';return view(p.purpose==='login'?'Подтвердите вход на сайт.':'Подтвердите привязку мессенджера к аккаунту, с которого открыли ссылку.',[button('Подтвердить','confirm:'+code)]);
  }
  if(action==='confirm'&&p.stage==='confirm'){p.stage='ready';return view('Подтверждено. Вернитесь в браузер, где начали вход.');}
  throw Error('Invalid action or stage');
 }
 function redeem(code,browserSecret){
  purge();const p=pending.get(code);if(!p||p.stage!=='ready'||typeof browserSecret!=='string'||!timingSafeEqual(p.browserHash,hash(browserSecret)))throw Error('Invalid or expired confirmation');
  pending.delete(code);return {provider:p.provider,subject:p.subject,purpose:p.purpose,owner:p.owner,agreements:{agreement:p.agreement,privacy:p.privacy}};
 }
 return {begin,start,act,redeem};
}
