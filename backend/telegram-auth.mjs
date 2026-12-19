import {createHash,timingSafeEqual} from 'node:crypto';
const hash=s=>createHash('sha256').update(s).digest();
export function telegramAdapter({login,webhookSecret,callTelegram}){
 if(typeof webhookSecret!=='string'||webhookSecret.length<32)throw Error('Webhook secret required');
 return async (event,header)=>{
  if(typeof header!=='string'||!timingSafeEqual(hash(header),hash(webhookSecret)))return {status:403};
  const m=event?.message,q=event?.callback_query;
  if(m?.chat?.type==='private'&&m.from?.id===m.chat.id){
   const match=typeof m.text==='string'&&m.text.match(/^\/start(?:@TarotDiceBot)? auth_([A-Za-z0-9_-]{43})$/);
   if(match)await callTelegram('sendMessage',{chat_id:m.chat.id,text:'Подтверждаете вход на tvoyrasklad.ru? Если вы не открывали сайт, не подтверждайте.',reply_markup:{inline_keyboard:[[{text:'Подтвердить вход',callback_data:'auth_'+match[1]}]]}});
  }else if(q?.message?.chat?.type==='private'&&q.from?.id===q.message.chat.id){
   const match=typeof q.data==='string'&&q.data.match(/^auth_([A-Za-z0-9_-]{43})$/);
   if(match){
    const ok=login.confirm('telegram',match[1],String(q.from.id),q.from.first_name);
    const answer=callTelegram('answerCallbackQuery',{callback_query_id:q.id,text:ok?'Вход подтверждён. Вернитесь на сайт.':'Запрос недействителен или уже обработан.'});
    // Replace the prompt, so re-delivered callbacks do not add welcome messages.
    if(ok&&Number.isSafeInteger(q.message.message_id)&&q.message.message_id>0){
     await Promise.allSettled([answer,callTelegram('editMessageText',{
      chat_id:q.message.chat.id,message_id:q.message.message_id,
      text:'Вход подтверждён. Добро пожаловать в «Твой расклад»! Здесь можно сделать расклад Таро, построить натальную карту и проверить совместимость. Если ссылка откроется в другом браузере, вернитесь в тот, из которого начали вход.',
      reply_markup:{inline_keyboard:[[{text:'Перейти на сайт',url:'https://tvoyrasklad.ru/?telegram_return=1'}]]}
     })]);
    }else await answer;
   }
  }
  return {status:200};
 };
}
