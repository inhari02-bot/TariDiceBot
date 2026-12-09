import http from 'node:http';
import { pathToFileURL } from 'node:url';
const model='deepseek-flash';
export async function testReading(key, request=fetch) {
  if (!key || !key.startsWith('sk-')) throw Error('API key missing or invalid');
  const response=await request('https://api.deepseek.com/chat/completions',{
    method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
    signal:AbortSignal.timeout(90000),
    body:JSON.stringify({model,thinking:{type:'disabled'},max_tokens:700,messages:[
      {role:'system',content:'Ты интерпретируешь Таро по-русски как символический инструмент саморефлексии. Не предсказывай факты и не придумывай астрологические данные. Свяжи карты и позиции с вопросом, избегай шаблонов, предложи проверяемый практический шаг.'},
      {role:'user',content:'Тестовый вымышленный вопрос: как подойти к новому творческому проекту? Карты: Маг — ресурс; Верховная Жрица — что учесть; Колесо Фортуны — возможная динамика.'}
    ]})
  });
  if(!response.ok) throw Error('DeepSeek HTTP '+response.status);
  const data=await response.json();
  const reading=data.choices?.[0]?.message?.content;
  if(typeof reading!=='string'||!reading.trim()) throw Error('Empty generation');
  return {model,reading,usage:data.usage??null};
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  try{console.log(JSON.stringify(await testReading(process.env.DEEPSEEK_API_KEY),null,2))}
  catch(e){console.error('Test failed: '+(e.name==='TimeoutError'?'timeout':e.message));process.exitCode=1}
}
