import {timingSafeEqual,createHash} from 'node:crypto';
import {menu,planInfo} from './bot-core.mjs';
export const BOT_USERNAME='TarotDiceBot';
export const BOT_LINK='https://t.me/'+BOT_USERNAME;
const digest=x=>createHash('sha256').update(x).digest();
export function createTelegramAdapter({token,webhookSecret,channel,channelUrl,siteUrl,flow,getAccess=async()=>null,fetchImpl=fetch}){
 if(typeof token!=='string'||!token||typeof webhookSecret!=='string'||webhookSecret.length<32||!channel||!/^https:\/\//.test(siteUrl)||!/^https:\/\/t\.me\//.test(channelUrl))throw new TypeError('Missing Telegram configuration');
 async function api(method,payload){
  const response=await fetchImpl('https://api.telegram.org/bot'+token+'/'+method,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
  if(!response.ok)throw Error('Telegram request failed');const data=await response.json();if(!data.ok)throw Error('Telegram API rejected request');return data.result;
 }
 async function isMember(subject){const r=await api('getChatMember',{chat_id:channel,user_id:subject});return ['creator','administrator','member'].includes(r.status)||(r.status==='restricted'&&r.is_member===true)}
 function keyboard(v){return {inline_keyboard:[...(v.links||[]).map(x=>[{text:x.text,url:x.url}]),...(v.buttons||[]).map(x=>[{text:x.text,callback_data:x.action}])]}}
 async function send(chat,v){await api('sendMessage',{chat_id:chat,text:v.text,reply_markup:keyboard(v)})}
 const withChannel=v=>({...v,links:[{text:'Подписаться на канал',url:channelUrl},...(v.links||[])]});
 async function handle(update,secret){
  if(typeof secret!=='string'||!timingSafeEqual(digest(secret),digest(webhookSecret)))throw Error('Invalid webhook');
  const m=update.message,c=update.callback_query;
  if(m?.chat?.type==='private'&&m.from&&!m.from.is_bot&&typeof m.text==='string'){
   const match=m.text.match(/^\/start(?:@TarotDiceBot)?(?: ([A-Za-z0-9_-]{32}))?$/);
   if(match){let v=menu();if(match[1])try{v=withChannel(flow.start(match[1],'telegram',String(m.from.id)))}catch{v={text:'Ссылка устарела. Начните вход заново на сайте.',links:[{text:'Открыть сайт',url:siteUrl}]}}await send(m.chat.id,v)}return;
  }
  if(!c?.from||c.from.is_bot||c.message?.chat?.type!=='private'||typeof c.data!=='string')return;
  await api('answerCallbackQuery',{callback_query_id:c.id});
  let v;const action=c.data;
  if(action==='menu')v=menu();else if(action==='ticket'||action==='subscription')v=planInfo(action);
  else if(action==='login_help')v={text:'Начните вход через Telegram на сайте. Мы свяжем этот браузер с вашим аккаунтом.',links:[{text:'Открыть сайт',url:siteUrl}]};
  else if(action==='access'){const a=await getAccess('telegram',String(c.from.id));v=a?{text:'Ваш доступ: '+({trial:'Пробный режим',ticket:'Входной билет',subscription:'Входной билет + подписка'}[a.plan])+'\nВходной билет: '+(a.ticket?'активен бессрочно':'не приобретён')+'\nПодписка: '+(a.subscriptionActive?'активна до '+new Date(a.subscriptionUntil).toLocaleDateString('ru-RU',{timeZone:'Europe/Moscow'}):'не активна'),buttons:[{text:'Назад',action:'menu'}]}:{text:'Сначала войдите на сайт через Telegram.',links:[{text:'Открыть сайт',url:siteUrl}]};}
  else if(action==='pay_ticket'||action==='pay_subscription')v={text:'Оплата ещё не активирована. В Telegram цифровые услуги будут оплачиваться через Telegram Stars.'};
  else{
   const match=action.match(/^(check|agreement|privacy|confirm):([A-Za-z0-9_-]{32})$/);if(!match)return;
   try{v=await flow.act(match[2],'telegram',String(c.from.id),match[1]);if(match[1]==='check'&&v.buttons?.some(b=>b.action.startsWith('check:')))v=withChannel(v)}catch{v={text:'Ссылка устарела или действие недоступно. Начните вход заново на сайте.',links:[{text:'Открыть сайт',url:siteUrl}]}}
  }
  await send(c.message.chat.id,v);
 }
 return {handle,isMember};
}

