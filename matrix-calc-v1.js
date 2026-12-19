/* Deterministic symbolic 22-arcana calculator for Tvoy Rasklad.
   Core arithmetic reference: https://ladinimatrix.ru/calculate-matrix-yourself/
   Age perimeter: our explicitly versioned 15-month marker convention, not a
   claim about the date boundaries used by any other calculator or school. */
(function(root){
 const version='tr-matrix-v1';
 const sumDigits=n=>[...String(n)].reduce((a,b)=>a+Number(b),0);
 function reduce(...values){
  if(!values.length||values.some(n=>!Number.isSafeInteger(n)||n<1))throw TypeError('Invalid matrix value');
  let n=values.reduce((a,b)=>a+b,0);if(!Number.isSafeInteger(n))throw TypeError('Invalid matrix sum');
  while(n>22)n=sumDigits(n);return n;
 }
 function civil(s){
  if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return null;
  const [y,m,d]=s.split('-').map(Number);
  if(y<1000||y>9999||m<1||m>12||d<1||d>31)return null;
  const dt=new Date(Date.UTC(y,m-1,d));
  return dt.getUTCFullYear()===y&&dt.getUTCMonth()===m-1&&dt.getUTCDate()===d?{y,m,d,dt}:null;
 }
 function addMonths(b,n){
  const first=new Date(Date.UTC(b.y,b.m-1+n,1));
  const y=first.getUTCFullYear(),m=first.getUTCMonth();
  const day=Math.min(b.d,new Date(Date.UTC(y,m+1,0)).getUTCDate());
  const dt=new Date(Date.UTC(y,m,day));
  return {dt,iso:dt.toISOString().slice(0,10)};
 }
 function core(date){
  const b=civil(date);if(!b)return null;
  const left=reduce(b.d),top=reduce(b.m),right=reduce(sumDigits(b.y)),bottom=reduce(left,top,right);
  const center=reduce(left,top,right,bottom);
  const nw=reduce(left,top),ne=reduce(top,right),se=reduce(right,bottom),sw=reduce(bottom,left);
  const ancestryCenter=reduce(nw,ne,se,sw);
  const sky=reduce(top,bottom),earth=reduce(left,right),personal=reduce(sky,earth),paternal=reduce(nw,se),maternal=reduce(ne,sw),social=reduce(paternal,maternal),spiritual=reduce(personal,social);
  const arm=anchor=>{const middle=reduce(anchor,center);return [anchor,reduce(anchor,middle),middle,reduce(middle,center),center]};
  return {version,points:{left,top,right,bottom,center,nw,ne,se,sw,ancestryCenter,combinedCenter:reduce(center,ancestryCenter)},axes:{left:arm(left),top:arm(top),right:arm(right),bottom:arm(bottom)},lines:{sky,earth,personal,paternal,maternal,social,spiritual,planetary:reduce(social,spiritual)}};
 }
 function perimeter(points){
  const a=[points.left,points.nw,points.top,points.ne,points.right,points.se,points.bottom,points.sw,points.left];
  const positions=new Map(a.map((arc,i)=>[i*8,arc]));
  function split(l,r){if(r-l<2)return;const m=(l+r)/2;positions.set(m,reduce(positions.get(l),positions.get(r)));split(l,m);split(m,r);}
  for(let i=0;i<64;i+=8)split(i,i+8);
  return positions;
 }
 function calculate(birthDate,referenceDate,horizonDate){
  const b=civil(birthDate),ref=civil(referenceDate),end=horizonDate==null?null:civil(horizonDate);
  const c=core(birthDate);
  if(!b||!ref||!c||ref.dt<b.dt||(horizonDate!=null&&(!end||end.dt<ref.dt)))return null;
  const markers=perimeter(c.points);
  const dates=Array.from({length:65},(_,i)=>addMonths(b,15*i));
  const i=dates.findIndex((date,index)=>index<64&&date.dt<=ref.dt&&ref.dt<dates[index+1].dt);
  const fromIndex=n=>({arcana:markers.get(n),from:dates[n].iso,untilExclusive:dates[n+1].iso});
  return {...c,ageConvention:'tr-age-marker-15m-v1',period:i<0?null:fromIndex(i),
   nextPeriods:i<0||!end?[]:dates.slice(i+1,64).flatMap((date,j)=>date.dt<=end.dt?[fromIndex(i+1+j)]:[])};
 }
 root.TvoyMatrix={version,core,calculate};
})(typeof window==='undefined'?globalThis:window);
