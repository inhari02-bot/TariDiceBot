
(() => {
 const app=document.querySelector('#app'), start=app.querySelector('.main-button'), back=app.querySelector('.spread-back'), form=app.querySelector('.spread-form'), field=form.querySelector('textarea'), status=form.querySelector('.spread-status');
 const compatStage=app.querySelector('.compat-stage'),compatForm=compatStage.querySelector('form'),compatLink=app.querySelector('.compatibility');
 compatLink.addEventListener('click',event=>{event.preventDefault();app.classList.add('compat-open');compatStage.hidden=false;window.scrollTo({top:0,behavior:'smooth'})});
 back.addEventListener('click',()=>{app.classList.remove('compat-open');compatStage.hidden=true});
 const compatLoading=compatStage.querySelector('.compat-loading'),compatResult=compatStage.querySelector('.compat-result');let compatRun=0;
 function resetCompat(){compatRun++;compatForm.hidden=false;compatLoading.hidden=true;compatResult.hidden=true;compatStage.querySelector('.compat-orbit').hidden=false}
 back.addEventListener('click',resetCompat);
 compatResult.querySelector('.compat-again').addEventListener('click',()=>{resetCompat();compatForm.reset();window.scrollTo({top:0,behavior:'smooth'})});
 compatForm.addEventListener('submit',async event=>{event.preventDefault();const run=++compatRun,values=new FormData(compatForm);compatForm.hidden=true;compatStage.querySelector('.compat-orbit').hidden=true;compatLoading.hidden=false;for(const line of ['Две звёздные системы встречаются…','Исследуем точки соприкосновения…','Ваши миры соединяются…']){compatLoading.querySelector('p').textContent=line;await new Promise(resolve=>setTimeout(resolve,2400));if(run!==compatRun)return}compatLoading.hidden=true;compatResult.querySelector('.compat-self-name').textContent=values.get('selfName');compatResult.querySelector('.compat-partner-name').textContent=values.get('partnerName');compatResult.hidden=false;window.scrollTo({top:0,behavior:'smooth'})});

 const natalStage=app.querySelector('.natal-stage'),natalForm=natalStage.querySelector('form'),natalLoading=natalStage.querySelector('.natal-loading'),natalResult=natalStage.querySelector('.natal-result'),natalIntro=natalStage.querySelector('.natal-intro'),natalLink=app.querySelector('.service-card.natal'),natalTime=natalForm.elements.time,natalUnknown=natalForm.elements.unknown;
 let natalRun=0;
 function natalTimeState(){natalTime.disabled=natalUnknown.checked;natalTime.required=!natalUnknown.checked;natalForm.querySelector('.natal-hint').hidden=!natalUnknown.checked}
 function resetNatal(){natalRun++;natalIntro.hidden=false;natalForm.hidden=false;natalLoading.hidden=true;natalResult.hidden=true;natalTimeState()}
 {const today=new Date();natalForm.elements.date.max=[today.getFullYear(),String(today.getMonth()+1).padStart(2,'0'),String(today.getDate()).padStart(2,'0')].join('-')}
 natalUnknown.addEventListener('change',natalTimeState);
 natalLink.addEventListener('click',event=>{event.preventDefault();resetNatal();app.classList.add('compat-open','natal-open');compatStage.hidden=true;natalStage.hidden=false;window.scrollTo({top:0,behavior:'smooth'})});
 back.addEventListener('click',()=>{if(!app.classList.contains('natal-open'))return;app.classList.remove('natal-open','compat-open');natalStage.hidden=true;resetNatal();natalLink.focus({preventScroll:true})});
 natalResult.querySelector('.natal-again').addEventListener('click',()=>{natalForm.reset();resetNatal();window.scrollTo({top:0,behavior:'smooth'})});
 const cityList=natalForm.querySelector('#natal-cities');(window.NatalEngine?.cities||[]).forEach(c=>{const el=document.createElement('option');el.value=c[0];cityList.append(el)});
 const natalError=natalForm.querySelector('.natal-error');
 const modeInputs=[...natalForm.querySelectorAll('[name=chartMode]')], storageInfo=natalForm.querySelector('.natal-storage-info');
 let chartMode='self';
 function syncChartMode(clear=false){
   const next=natalForm.elements.chartMode.value;
   if(clear&&next!==chartMode){
     for(const key of ['name','date','time','latitude','longitude','zone'])natalForm.elements[key].value='';
     natalForm.elements.city.value='';natalForm.elements.city.dispatchEvent(new Event('input',{bubbles:true}));natalUnknown.checked=false;
     natalForm.querySelector('.natal-location').open=false;natalError.hidden=true;
   }
   chartMode=next;
   const other=next==='other';storageInfo.dataset.mode=next;
   storageInfo.querySelector('.natal-storage-title').textContent=other?'Дополнительная натальная карта':'Моя натальная карта';
   storageInfo.querySelector('.natal-storage-copy').textContent=other?'Во входной билет входит одна карта другого человека без сохранения. По подписке её можно будет сохранить и, с подтверждением, учитывать в будущих раскладах Таро и проверке совместимости.':'Личная карта входит во входной билет. После подключения аккаунта её можно будет сохранить и учитывать в будущих раскладах Таро и проверке совместимости.';
   storageInfo.querySelector('.natal-storage-option').lastChild.textContent=other?' Сохранить человека в аккаунте · по подписке':' Сохранить в моём аккаунте';
   storageInfo.querySelector('.natal-storage-status').textContent=other?'Сохранение дополнительных людей и проверка подписки пока не подключены. Расчёт выполняется без сохранения.':'Сохранение пока недоступно: защищённые аккаунты ещё не подключены. Сейчас карта рассчитывается без сохранения.';
   natalForm.elements.name.placeholder=other?'Имя другого человека':'Ваше имя';
   natalTimeState();
   natalForm.dispatchEvent(new CustomEvent('natalmodechange',{bubbles:true,detail:{mode:next}}));
 }
 modeInputs.forEach(input=>input.addEventListener('change',()=>syncChartMode(true)));
 natalForm.addEventListener('reset',()=>queueMicrotask(()=>syncChartMode(false)));
 syncChartMode(false);

 function renderNatal(result){const E=NatalEngine,fmt=E.format,planets=result.planets,rows=natalResult.querySelectorAll('.natal-big-three small'),position=p=>result.unknown?(p.uncertain?'Знак может измениться в течение дня':E.signs[p.sign]+' · приблизительно'):fmt(p.lon);rows[0].textContent=position(planets[0]);rows[1].textContent=position(planets[1]);rows[2].textContent=result.asc===null?'Недоступен без точного времени':fmt(result.asc);
 natalResult.querySelector('.compat-demo-note').textContent=(result.unknown?'Время неизвестно: положения на полдень местного времени, дома и аспекты не рассчитаны.':'Тропический зодиак · геоцентрические положения · цельнознаковые дома.')+' Астрологические трактовки пока не подключены.';
 const chapters=natalResult.querySelectorAll('.natal-chapters details');const write=(i,items)=>{let ul=chapters[i].querySelector('.natal-calculated');if(!ul){ul=document.createElement('ul');ul.className='natal-calculated';chapters[i].insertBefore(ul,chapters[i].querySelector('.compat-demo-note'))}ul.replaceChildren(...items.map(t=>{const li=document.createElement('li');li.textContent=t;return li}))};
 write(0,[...planets.slice(0,2).map(p=>p.name+': '+position(p)), 'Асцендент: '+(result.asc===null?'не определён':fmt(result.asc))]);write(1,planets.map(p=>p.symbol+' '+p.name+' — '+position(p)+(p.house?' · дом '+p.house:'')));write(2,result.asc===null?['Недоступно без точного времени рождения.']:Array.from({length:12},(_,i)=>'Дом '+(i+1)+' — '+E.signs[(Math.floor(result.asc/30)+i)%12]+': '+(planets.filter(p=>p.house===i+1).map(p=>p.name).join(', ')||'без планет')));write(3,result.unknown?['Недоступно без точного времени рождения.']:result.aspects.length?result.aspects.map(a=>a.p.name+' — '+a.q.name+': '+a.name+' (орбис '+a.orb.toFixed(1)+'°)'):['Нет основных аспектов в заданных орбисах.']);write(4,['Огонь, Земля, Воздух, Вода: '+[0,1,2,3].map(i=>planets.filter(p=>p.sign%4===i&&!p.uncertain).length).join(' / '),'Кардинальные, фиксированные, мутабельные: '+[0,1,2].map(i=>planets.filter(p=>p.sign%3===i&&!p.uncertain).length).join(' / ')]);
 const wheel=natalResult.querySelector('.natal-wheel'),inner=wheel.querySelector('.natal-inner'),ns='http://www.w3.org/2000/svg';inner.replaceChildren();wheel.querySelector('.natal-star').style.display='none';const make=(tag,attrs,text)=>{const el=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);if(text)el.textContent=text;inner.append(el);return el},point=(lon,r)=>[180+r*Math.sin(lon*Math.PI/180),180-r*Math.cos(lon*Math.PI/180)];
 for(const r of [118,91,58])make('circle',{cx:180,cy:180,r,opacity:.5});for(let i=0;i<12;i++){const [x,y]=point(i*30,118),[u,v]=point(i*30,58);make('path',{d:'M'+x+' '+y+'L'+u+' '+v,opacity:.35})}
 result.aspects.forEach(a=>{const [x,y]=point(a.p.lon,58),[u,v]=point(a.q.lon,58);make('path',{d:'M'+x+' '+y+'L'+u+' '+v,stroke:a.angle===90||a.angle===180?'#e4a2a7':'#b5b6ef',opacity:.55})});const used=[];planets.filter(p=>!p.uncertain).sort((a,b)=>a.lon-b.lon).forEach(p=>{let r=105;const [x,y]=point(p.lon,118);while(used.some(k=>Math.hypot(...point(p.lon,r).map((v,i)=>v-k[i]))<16)&&r>64)r-=16;const [u,v]=point(p.lon,r);used.push([u,v]);make('circle',{cx:x,cy:y,r:2,fill:'#f4cf96'});make('path',{d:'M'+x+' '+y+'L'+u+' '+v,opacity:.5});make('text',{x:u,y:v,'text-anchor':'middle','dominant-baseline':'central','font-size':14},p.symbol)});if(result.asc!==null){const [x,y]=point(result.asc,125);make('circle',{cx:x,cy:y,r:4,fill:'#f4cf96'});const [u,v]=point(result.asc,78);make('text',{x:u,y:v,'text-anchor':'middle','font-size':10},'ASC')}
 }
 natalForm.addEventListener('submit',async event=>{event.preventDefault();natalError.hidden=true;const run=++natalRun,values=new FormData(natalForm);let result;try{if(!window.NatalEngine)throw Error('Расчётный модуль не загрузился. Обновите страницу.');const city=values.get('city'),manual=['latitude','longitude','zone'].some(k=>String(values.get(k)||'').trim()),location=manual?{latitude:values.get('latitude')===''?NaN:Number(values.get('latitude')),longitude:values.get('longitude')===''?NaN:Number(values.get('longitude')),zone:values.get('zone').trim()}:(window.CityAutocomplete?.get(natalForm.elements.city)||NatalEngine.findCity(city));if(!location){natalForm.querySelector('.natal-location').open=true;throw Error('Город пока отсутствует в справочнике. Укажите координаты и часовой пояс места рождения.')}result=NatalEngine.calculate({date:values.get('date'),time:values.get('time'),unknown:values.has('unknown'),...location})}catch(error){natalError.textContent=error.message;natalError.hidden=false;return}natalIntro.hidden=true;natalForm.hidden=true;natalLoading.hidden=false;window.scrollTo({top:0,behavior:'smooth'});for(const phrase of ['Момент рождения среди звёзд…','Рассчитываем положения планет…','Подготавливаем вашу карту…']){natalLoading.querySelector('p').textContent=phrase;await new Promise(resolve=>setTimeout(resolve,matchMedia('(prefers-reduced-motion: reduce)').matches?250:2100));if(run!==natalRun)return}natalLoading.hidden=true;natalResult.querySelector('.natal-result-storage').textContent=values.get('chartMode')==='other'?'Карта другого человека рассчитана без сохранения. Сохранение будет доступно по подписке после подключения аккаунтов.':'Личная карта рассчитана. Сохранение в аккаунте станет доступно после подключения регистрации.';natalResult.querySelector('.natal-name').textContent=values.get('name');natalResult.querySelector('.natal-birth').textContent=[values.get('date').split('-').reverse().join('.'),values.get('time')||'Время неизвестно',values.get('city')].join(' · ');renderNatal(result);natalResult.querySelectorAll('details').forEach((el,i)=>el.open=i===0);natalResult.hidden=false;window.scrollTo({top:0,behavior:'smooth'})});


 const yearStage=app.querySelector('.year-stage'),yearForm=yearStage.querySelector('form'),yearIntro=yearStage.querySelector('.year-intro'),yearLoading=yearStage.querySelector('.year-loading'),yearResult=yearStage.querySelector('.year-result'),yearLink=app.querySelector('.service-card.forecast');
 let yearRun=0;
 function yearTimeState(){const unknown=yearForm.elements.unknown.checked;yearForm.elements.time.disabled=unknown;yearForm.elements.time.required=!unknown;yearForm.querySelector('.natal-hint').hidden=!unknown}
 function resetYear(){yearRun++;yearIntro.hidden=false;yearForm.hidden=false;yearLoading.hidden=true;yearResult.hidden=true;yearTimeState()}
 yearForm.elements.date.max=natalForm.elements.date.max;
 yearForm.elements.unknown.addEventListener('change',yearTimeState);
 yearLink.addEventListener('click',event=>{event.preventDefault();resetYear();app.classList.add('compat-open','year-open');compatStage.hidden=true;natalStage.hidden=true;yearStage.hidden=false;window.scrollTo({top:0,behavior:'smooth'})});
 back.addEventListener('click',()=>{if(!app.classList.contains('year-open'))return;app.classList.remove('year-open','compat-open');yearStage.hidden=true;resetYear();yearLink.focus({preventScroll:true})});
 yearResult.querySelector('.year-again').addEventListener('click',()=>{yearForm.reset();resetYear();window.scrollTo({top:0,behavior:'smooth'})});
 function yearCard(item,label){const el=document.createElement('article'),art=document.createElement('div'),sym=document.createElement('span'),caption=document.createElement('div'),name=document.createElement('span');art.className='year-card-art';renderCardArt(art,item);caption.className='year-card-label';caption.textContent=label;name.className='year-card-name';name.textContent=item.name;caption.append(name);el.append(art,caption);return el}
 yearForm.addEventListener('submit',async event=>{event.preventDefault();const run=++yearRun,values=new FormData(yearForm),pool=deck.slice(),cards=Array.from({length:13},()=>pool.splice(unbiasedIndex(pool.length),1)[0]);yearIntro.hidden=true;yearForm.hidden=true;yearLoading.hidden=false;window.scrollTo({top:0,behavior:'smooth'});for(const phrase of ['Открываем карту вашего года…','Четыре цикла обретают форму…','Колода выбирает тринадцать карт…','Ваше символическое путешествие начинается…']){yearLoading.querySelector('p').textContent=phrase;await new Promise(resolve=>setTimeout(resolve,matchMedia('(prefers-reduced-motion: reduce)').matches?200:1600));if(run!==yearRun)return}yearLoading.hidden=true;yearResult.querySelector('.year-name').textContent=values.get('name');yearResult.querySelector('.year-birth').textContent=[values.get('date').split('-').reverse().join('.'),values.get('time')||'Время неизвестно',values.get('city')].join(' · ');yearResult.querySelector('.year-main-card').replaceChildren(yearCard(cards[12],'Карта года'));yearResult.querySelectorAll('[data-cycle]').forEach((grid,i)=>grid.replaceChildren(...cards.slice(i*3,i*3+3).map((card,j)=>yearCard(card,['Энергия периода','Главный урок','Возможности'][j]))));yearResult.querySelectorAll('[data-reading]').forEach((list,i)=>{list.replaceChildren(...cards.slice(i*3,i*3+3).map((card,j)=>{const article=document.createElement('article'),title=document.createElement('h4'),p=document.createElement('p');title.textContent=['Энергия периода','Главный урок','Возможности'][j]+' — '+card.name;p.textContent='Здесь появится индивидуальная трактовка этой карты в контексте астрологического прогноза на цикл.';article.append(title,p);return article}))});yearResult.querySelectorAll('.year-cycle').forEach((el,i)=>el.open=i===0);yearResult.querySelectorAll('.year-chapters details').forEach(el=>el.open=false);yearResult.hidden=false;window.scrollTo({top:0,behavior:'smooth'})});

 const svg=app.querySelector('.spread-scene svg'); let seed=89;
 const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 for(let i=0;i<220;i++){const star=document.createElementNS('http://www.w3.org/2000/svg','circle');star.setAttribute('cx',rand()*1000);star.setAttribute('cy',rand()*1600);star.setAttribute('r',.45+rand()*1.8);star.setAttribute('fill',i%5===0?'#f5ca83':'#d9c5ff');star.setAttribute('opacity',.15+rand()*.7);svg.append(star)}
 const counter=form.querySelector('.spread-counter');
 function resizeQuestion(){const style=getComputedStyle(field), line=parseFloat(style.lineHeight), padding=parseFloat(style.paddingTop)+parseFloat(style.paddingBottom), border=parseFloat(style.borderTopWidth)+parseFloat(style.borderBottomWidth), max=6*line+padding+border;field.style.height='auto';const desired=field.scrollHeight+border;field.style.height=Math.min(max,Math.max(2*line+padding+border,desired))+'px';field.style.overflowY=desired>max+.5?'auto':'hidden';counter.textContent=field.value.length+' / 2000';}
 field.addEventListener('input',resizeQuestion);window.addEventListener('resize',()=>{if(app.classList.contains('spread-open'))resizeQuestion()});
 let timer;
 start.addEventListener('click',e=>{e.preventDefault();app.classList.add('spread-open');resizeQuestion();app.querySelector('.welcome').setAttribute('aria-labelledby','spread-question-title');clearTimeout(timer);timer=setTimeout(()=>{if(app.classList.contains('spread-open'))field.focus({preventScroll:true})},window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:2000)});
 back.addEventListener('click',()=>{clearTimeout(timer);app.classList.remove('spread-open');app.querySelector('.welcome').setAttribute('aria-labelledby','welcome-title');start.focus({preventScroll:true})});

 const drawStage=app.querySelector('.draw-stage'), drawTitle=drawStage.querySelector('.draw-title'), message=drawStage.querySelector('.draw-message'), stack=drawStage.querySelector('.shuffle-stack'), row=drawStage.querySelector('.draw-row'), interpret=drawStage.querySelector('.draw-interpret'), detail=drawStage.querySelector('.draw-detail');
 const major=['Шут','Маг','Верховная Жрица','Императрица','Император','Иерофант','Влюблённые','Колесница','Сила','Отшельник','Колесо Фортуны','Справедливость','Повешенный','Смерть','Умеренность','Дьявол','Башня','Звезда','Луна','Солнце','Высший Суд','Мир'];
 const icons=['✧','∞','☾','✿','♔','✦','♡','✷','♌','✴','☸','⚖','◇','✧','☿','♑','ϟ','★','☽','☀','✴','◎'];
 const ranks=['Туз','Двойка','Тройка','Четвёрка','Пятёрка','Шестёрка','Семёрка','Восьмёрка','Девятка','Десятка','Паж','Рыцарь','Королева','Король'];
 const suits=[['Жезлов','✦'],['Кубков','♧'],['Мечей','⚔'],['Пентаклей','✪']];
 // Only approved artwork is referenced. Keep all 78 cards in the existing unbiased draw.
 const suitKeys=['wands','cups','swords','pentacles'];
 const rankKeys=['01','02','03','04','05','06','07','08','09','10','page','knight','queen','king'];
 const unavailableArt=new Set(['swords-knight','swords-queen','swords-king']);
 const makeCard=(name,symbol,id)=>({name,symbol,id,art:unavailableArt.has(id)?null:'assets/tarot/'+id+'.webp'});
 const deck=major.map((name,i)=>makeCard(name,icons[i],'major-'+String(i).padStart(2,'0'))).concat(suits.flatMap(([suit,symbol],i)=>ranks.map((rank,j)=>makeCard(rank+' '+suit,symbol,suitKeys[i]+'-'+rankKeys[j]))));
 function renderCardArt(container,item,symbolClass=''){
   container.replaceChildren();
   container.classList.remove('has-card-art');
   const fallback=()=>{container.classList.remove('has-card-art');const symbol=document.createElement('span');symbol.className=symbolClass;symbol.textContent=item.symbol;container.replaceChildren(symbol)};
   if(!item.art){fallback();return}
   const img=document.createElement('img');
   img.className='tarot-card-image';img.alt=item.name;img.width=1024;img.height=1536;img.decoding='async';
   img.addEventListener('error',fallback,{once:true});
   container.classList.add('has-card-art');container.append(img);img.src=item.art;
 }
 function unbiasedIndex(n){const a=new Uint32Array(1),limit=Math.floor(4294967296/n)*n;do{crypto.getRandomValues(a)}while(a[0]>=limit);return a[0]%n}
 function chooseFive(){const pool=deck.slice();return Array.from({length:5},()=>({...pool.splice(unbiasedIndex(pool.length),1)[0],reversed:unbiasedIndex(2)===1}))}
 let currentCards=[];let generation=0;const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 for(let i=0;i<6;i++){const c=document.createElement('div');c.className='shuffle-card';c.style.setProperty('--i',i);c.style.setProperty('--side',i%2?1:-1);stack.append(c)}
 function resetDraw(){generation++;app.classList.remove('draw-active','reading-active');drawStage.querySelector('.reading-panel').hidden=true;row.replaceChildren();row.hidden=true;stack.hidden=false;interpret.hidden=true;message.textContent='';if(detail.open)detail.close()}
 detail.querySelector('button').addEventListener('click',()=>detail.close());
 back.addEventListener('click',resetDraw);
 const panel=drawStage.querySelector('.reading-panel');
 function mini(item){const el=document.createElement('div');el.className='reading-mini'+(item.reversed?' reversed':'');renderCardArt(el,item);return el}
 interpret.addEventListener('click',()=>{app.classList.add('reading-active');drawTitle.textContent='Расшифровка вашего расклада';interpret.hidden=true;panel.hidden=false;panel.querySelector('.reading-intro').textContent='Ваш вопрос: '+field.value.trim()+'. Ниже — структура будущей персональной расшифровки. Анализ пока не подключён.';const result=TarotReading.interpret(field.value.trim(),currentCards);panel.querySelector('.reading-intro').textContent='Ваш вопрос: '+field.value.trim()+'. Тема: '+result.context+'. Символическая интерпретация.';const items=panel.querySelector('.reading-items'),summary=panel.querySelector('.reading-summary-cards');items.replaceChildren();summary.replaceChildren();for(const [index,item] of currentCards.entries()){const block=document.createElement('article');block.className='reading-item';const copy=document.createElement('div'),title=document.createElement('h3'),p=document.createElement('p');title.textContent=item.name+(item.reversed?' — перевёрнутая':'');p.textContent=result.items[index].text;copy.append(title,p);block.append(mini(item),copy);items.append(block);summary.append(mini(item))}panel.querySelector('.reading-summary').textContent=result.summary;window.scrollTo({top:0,behavior:'smooth'})});
 panel.querySelector('.reading-again').addEventListener('click',()=>{resetDraw();field.value='';resizeQuestion();window.scrollTo({top:0,behavior:'smooth'});field.focus({preventScroll:true})});
 async function draw(){const run=++generation;const cards=chooseFive();currentCards=cards;app.classList.add('draw-active');drawTitle.textContent='Твой расклад';row.replaceChildren();row.hidden=true;stack.hidden=false;interpret.hidden=true;const live=()=>run===generation;
 for(const phrase of ['Перемешиваем колоду…','Позволяем Вселенной выбрать свои символы…','Карты готовы раскрыть своё послание…']){message.textContent=phrase;await pause(reduced()?250:2500);if(!live())return}
 row.hidden=false;
 const origin=stack.getBoundingClientRect();stack.hidden=true;
 for(const item of cards){const card=document.createElement('button');card.type='button';card.className='draw-card'+(item.reversed?' is-reversed':'');card.setAttribute('aria-label',item.name+(item.reversed?', перевёрнутая':''));card.disabled=true;const inner=document.createElement('span');inner.className='draw-card-inner';const backFace=document.createElement('span');backFace.className='draw-card-back';const face=document.createElement('span');face.className='draw-card-face';renderCardArt(face,item,'draw-card-symbol');inner.append(backFace,face);const name=document.createElement('span');name.className='draw-card-name';name.textContent=item.name+(item.reversed?' ↧':'');card.append(inner,name);row.append(card);card.addEventListener('click',()=>{detail.querySelector('h3').textContent=item.name+(item.reversed?' — перевёрнутая':'');renderCardArt(detail.querySelector('.draw-detail-art'),item);detail.querySelector('.draw-detail-art').style.transform=item.reversed?'rotate(180deg)':'none';detail.showModal()})}
 for(const card of row.children){const destination=card.getBoundingClientRect();card.classList.add('dealt');if(!reduced())card.animate([{transform:'translate('+((origin.left+origin.width/2)-(destination.left+destination.width/2))+'px,'+((origin.top+origin.height/2)-(destination.top+destination.height/2))+'px) rotate(-8deg) scale(.75)',opacity:0},{transform:'none',opacity:1}],{duration:675,easing:'cubic-bezier(.2,.7,.2,1)'});await pause(reduced()?100:680);if(!live())return}
 for(const card of row.children){card.classList.add('revealed');card.disabled=false;await pause(reduced()?100:680);if(!live())return}
 drawTitle.textContent='Твой расклад готов';message.textContent='';interpret.hidden=false;
 }
 form.addEventListener('submit',e=>{e.preventDefault();if(!field.value.trim()){field.focus();return}draw()});
})();



(() => {
 const app=document.querySelector('#app'),dialog=app.querySelector('.profile-dialog'),trigger=app.querySelector('.profile-trigger'),form=dialog.querySelector('.profile-form'),status=dialog.querySelector('.profile-status'),initial=trigger.querySelector('.profile-initial'),avatar=trigger.querySelector('svg'),key='tvoi-rasklad.profile.v1';
 // Browser storage is untrusted input, never an authentication source.
 function normalizeProfile(raw){
   if(!raw||typeof raw!=='object'||Array.isArray(raw))return {};
   const clean=(v,max)=>typeof v==='string'?v.trim().slice(0,max):'';
   const date=clean(raw.date,10),time=clean(raw.time,5);
   return {name:clean(raw.name,100),city:clean(raw.city,200),
     date:/^\d{4}-\d{2}-\d{2}$/.test(date)&&Number.isFinite(Date.parse(date))&&new Date(date).toISOString().slice(0,10)===date?date:'',
     time:raw.unknown===true?'':/^([01]\d|2[0-3]):[0-5]\d$/.test(time)?time:'',
     unknown:raw.unknown===true,
     ...(raw.consent&&typeof raw.consent==='object'&&typeof raw.consent.version==='string'&&typeof raw.consent.acceptedAt==='string'?{consent:{version:clean(raw.consent.version,80),acceptedAt:clean(raw.consent.acceptedAt,40)}}:{})};
 }
 let profile={};try{const saved=localStorage.getItem(key);if(saved&&saved.length<=8192)profile=normalizeProfile(JSON.parse(saved))}catch{}
 const fields=[['.compat-form',{name:'selfName',date:'selfDate',time:'selfTime',city:'selfCity'}],['.natal-form:not(.year-form)',{name:'name',date:'date',time:'time',city:'city',unknown:'unknown'}],['.year-form',{name:'name',date:'date',time:'time',city:'city',unknown:'unknown'}]];
 const auto=new WeakMap();
 const reminder=app.querySelector('.profile-reminder'),seen=new WeakSet();let reminderSource=null,fromReminder=false,returnFocus=null;
 function completeProfile(){return !!(String(profile.name||'').trim()&&profile.date&&String(profile.city||'').trim()&&(profile.time||profile.unknown))}
 function considerReminder(target,mapping,event){if(target.elements.chartMode?.value==='other')return;if(completeProfile()||seen.has(target)||dialog.open||reminder.open||target.hidden||target.closest('[hidden]'))return;const el=event.target;if(!Object.values(mapping).includes(el.name))return;if(el.type!=='checkbox'&&!String(el.value||'').trim())return;seen.add(target);reminderSource={target,mapping};returnFocus=el;reminder.showModal();}
 function openProfileFromReminder(){if(!reminderSource)return;const {target,mapping}=reminderSource;reminder.close();loadProfile();for(const [k,name] of Object.entries(mapping)){const el=target.elements[name],dest=form.elements[k];if(!el||!dest)continue;if(k==='unknown'){if(el.checked){dest.checked=true;form.elements.time.value=''}continue}const value=String(el.value||'').trim();if(!value)continue;if(k==='city')setCity(dest,value);else dest.value=value}if(form.elements.time.value&&!target.elements[mapping.unknown]?.checked)form.elements.unknown.checked=false;syncUnknown();fromReminder=true;profileScreen('data');dialog.showModal();}
 reminder.querySelector('.profile-reminder-close').addEventListener('click',()=>reminder.close());
 reminder.querySelector('.profile-reminder-later').addEventListener('click',()=>reminder.close());
 reminder.querySelector('.profile-reminder-save').addEventListener('click',openProfileFromReminder);
 dialog.addEventListener('close',()=>{if(fromReminder){fromReminder=false;returnFocus?.focus({preventScroll:true})}});
 fields.forEach(([selector,mapping])=>{const target=app.querySelector(selector);if(!target)return;target.addEventListener('change',e=>considerReminder(target,mapping,e));target.addEventListener('cityselected',e=>considerReminder(target,mapping,e));target.addEventListener('reset',()=>seen.delete(target))});
 [['.compatibility',0],['.service-card.natal',1],['.service-card.forecast',2]].forEach(([selector,i])=>app.querySelector(selector).addEventListener('click',()=>seen.delete(app.querySelector(fields[i][0])),true));

 function setCity(input,value){if(!value){input.value='';input.dispatchEvent(new Event('input',{bubbles:true}));return}if(!window.CityAutocomplete?.set(input,value)){input.value=value;input.dispatchEvent(new Event('input',{bubbles:true}));input.blur()}}
 function refreshAvatar(){const name=String(profile.name||'').trim();initial.textContent=Array.from(name)[0]?.toUpperCase()||'';initial.hidden=!name;avatar.hidden=!!name;trigger.setAttribute('aria-label',name?'Личный профиль: '+name:'Открыть личный профиль')}
 function syncUnknown(){form.elements.time.disabled=form.elements.unknown.checked}
 function loadProfile(){form.elements.localConsent.checked=false;dialog.querySelectorAll('.legal-registration input').forEach(el=>el.checked=false);for(const k of ['name','date','time'])form.elements[k].value=profile[k]||'';form.elements.unknown.checked=!!profile.unknown;setCity(form.elements.city,profile.city||'');syncUnknown();status.textContent=''}
 function apply(target,mapping){if(!target||target.elements.chartMode?.value==='other')return;for(const [k,name] of Object.entries(mapping)){const el=target.elements[name];if(!el)continue;const old=auto.get(el);if(k==='unknown'){if(!el.checked||el.checked===old){el.checked=!!profile.unknown;auto.set(el,el.checked);el.dispatchEvent(new Event('change',{bubbles:true}))}continue}const val=String(profile[k]||'');if(el.value&&el.value!==old)continue;if(!val&&old===undefined)continue;if(k==='city')setCity(el,val);else el.value=val;auto.set(el,el.value)}}
 function fillAll(){fields.forEach(([s,m])=>apply(app.querySelector(s),m))}
 app.querySelector('.natal-form:not(.year-form)').addEventListener('natalmodechange',()=>{const [selector,mapping]=fields[1];apply(app.querySelector(selector),mapping)});
 refreshAvatar();fillAll();
 const today=new Date();form.elements.date.max=[today.getFullYear(),String(today.getMonth()+1).padStart(2,'0'),String(today.getDate()).padStart(2,'0')].join('-');
 trigger.addEventListener('click',()=>{loadProfile();profileScreen('main');dialog.showModal()});
 dialog.querySelector('.profile-close').addEventListener('click',()=>dialog.close());
 form.elements.unknown.addEventListener('change',syncUnknown);
 const authPanel=dialog.querySelector('.profile-auth'),consentPanel=dialog.querySelector('.profile-consent-step');let selectedProvider='';
 function profileScreen(screen){authPanel.hidden=screen!=='main';consentPanel.hidden=screen!=='consent';form.hidden=screen!=='data';dialog.scrollTop=0;}
 dialog.querySelector('.profile-data-link').addEventListener('click',()=>profileScreen('data'));
 dialog.querySelectorAll('.profile-step-back').forEach(btn=>btn.addEventListener('click',()=>profileScreen('main')));
 dialog.querySelectorAll('[data-provider]').forEach(btn=>btn.addEventListener('click',()=>{selectedProvider=btn.dataset.provider;consentPanel.querySelector('.profile-selected-provider').textContent=selectedProvider;consentPanel.querySelectorAll('input').forEach(el=>el.checked=false);consentPanel.querySelector('.profile-provider-status').textContent='';profileScreen('consent')}));
 consentPanel.querySelector('.profile-continue').addEventListener('click',()=>{const missing=[...consentPanel.querySelectorAll('.legal-registration input')].find(el=>!el.checked);if(missing){missing.reportValidity();missing.focus();return}consentPanel.querySelector('.profile-provider-status').textContent='Вход через '+selectedProvider+' пока не подключён. Вы можете сохранить данные на этом устройстве.'});
 form.addEventListener('submit',e=>{e.preventDefault();const v=new FormData(form),next={name:String(v.get('name')||'').trim(),date:String(v.get('date')||''),time:v.has('unknown')?'':String(v.get('time')||''),unknown:v.has('unknown'),city:String(v.get('city')||'').trim(),consent:{version:'local-v0.1-2026-12-04',acceptedAt:new Date().toISOString()}};if(!v.has('localConsent'))return;try{localStorage.setItem(key,JSON.stringify(normalizeProfile(next)))}catch{status.textContent='Не удалось сохранить данные в этом браузере.';return}profile=normalizeProfile(next);refreshAvatar();fillAll();status.textContent='Данные сохранены. В сервисах они будут подставляться автоматически.';if(fromReminder)dialog.close()});
 dialog.querySelector('.profile-delete').addEventListener('click',()=>{if(!confirm('Удалить данные профиля с этого устройства?'))return;try{localStorage.removeItem(key)}catch{status.textContent='Не удалось удалить данные.';return}profile={};fillAll();loadProfile();refreshAvatar();status.textContent='Сохранённые данные удалены.'});
 [['.compatibility',0],['.service-card.natal',1],['.service-card.forecast',2]].forEach(([selector,i])=>app.querySelector(selector).addEventListener('click',()=>{const [s,m]=fields[i];apply(app.querySelector(s),m)},true));
 fields.forEach(([s,m])=>{const target=app.querySelector(s);target?.addEventListener('reset',()=>setTimeout(()=>apply(target,m),0))});
})();

