// Bot login challenges. Mount on the same HTTPS origin as the website.
// Only trusted bot adapters may call confirm; never expose it as an unauthenticated route.
import {randomBytes,createHash,timingSafeEqual} from 'node:crypto';
const hash=x=>createHash('sha256').update(x).digest();
export function createBotLogin(store,{ttl=300000,capacity=1000,now=Date.now}={}){
 const pending=new Map();
 const random=()=>randomBytes(32).toString('base64url');
 const valid=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{43}$/.test(x);
 const prune=()=>{for(const [id,p] of pending)if(p.expires<=now())pending.delete(id)};
 return {
  start(provider){
   if(!['telegram','vk'].includes(provider))throw new Error('Unsupported provider');
   prune();if(pending.size>=capacity)throw new Error('Try again later');
   const id=random(),browserSecret=random();
   pending.set(id,{provider,secret:hash(browserSecret),expires:now()+ttl,subject:null});
   return {id,browserSecret,expiresIn:Math.floor(ttl/1000)};
  },
  confirm(provider,id,verifiedSubject){
   prune();if(!valid(id)||!/^\d{1,32}$/.test(verifiedSubject)||typeof verifiedSubject!=='string')return false;
   const p=pending.get(id);if(!p||p.provider!==provider||p.subject!==null)return false;
   p.subject=verifiedSubject;return true;
  },
  redeem(id,browserSecret){
   prune();if(!valid(id)||!valid(browserSecret))return {status:'invalid'};
   const p=pending.get(id);
   if(!p||!timingSafeEqual(hash(browserSecret),p.secret))return {status:'invalid'};
   if(!p.subject)return {status:'pending'};
   pending.delete(id);
   const {cookie}=store.verifiedLogin(p.provider,p.subject);
   return {status:'authenticated',cookie};
  }
 };
}
