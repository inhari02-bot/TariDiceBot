function spreadGeometry(id,n){
 const shapes={
 meeting:{cols:6,points:[[3,1],[1,2],[5,2],[2,3],[4,3]]},
 holiday:{cols:6,points:[[3,1],[1,2],[5,2],[2,3],[4,3]]},
 feelings:{cols:6,points:[[1,1],[5,1],[1,2],[5,2],[3,2],[3,3],[3,4]]},
 choice:{cols:6,points:[[3,1],[1,2],[5,2],[1,3],[5,3],[3,3],[3,4]]},
 self:{cols:6,points:[[2,1],[4,1],[1,2],[5,2],[2,3],[4,3],[3,4]]},
 month:{cols:6,points:[[3,1],[5,1],[5,2],[5,3],[3,3],[1,3],[1,2],[1,1]]},
 business:{cols:6,points:[[3,1],[1,2],[3,2],[5,2],[1,3],[3,3],[5,3],[3,4],[3,5]]},
 general:{cols:6,points:[[3,1],[1,2],[5,2],[3,2],[3,3]]},
 year:{cols:10,points:[[5,1],[7,1],[9,2],[9,3],[9,4],[7,5],[5,5],[3,5],[1,4],[1,3],[1,2],[3,1],[5,3]]}
 };
 if(id==='all')id='year';
 if(shapes[id]?.points.length===n)return shapes[id];
 if(n===7)return {cols:8,points:[[1,1],[3,1],[5,1],[7,1],[2,2],[4,2],[6,2]]};
 if(n===5)return {cols:6,points:[[2,1],[4,1],[1,2],[3,2],[5,2]]};
 if(n===3)return {cols:6,points:[[1,1],[3,1],[5,1]]};
 const cols=6,points=[];for(let i=0;i<n;){const count=Math.min(3,n-i),r=Math.floor(i/3)+1;for(let j=0;j<count;j++,i++)points.push([4-count+2*j,r]);}return {cols,points};
}

const AdaptiveSpread=(()=>{
const catalog=[
['holiday','Праздничный вечер','self',/новый год|нового года|новогод|рождеств|день рождения|праздник|торжеств|юбиле|вечеринк/,['Общая атмосфера праздника','Что может неожиданно измениться','Что повлияет на планы','Как получить удовольствие от вечера','Возможный итог праздника']],
['meeting','Предстоящая встреча','relationship',/встреч|свидан|увидим|увиж|встретим/,['Атмосфера начала','Что может сблизить','Что может осложнить встречу','Как лучше вести себя','Возможное завершение']],
['silence','Между строк','relationship',/молчит|не пиш|игнор|пропал|не отвеч|перестал.*общ/,['Что известно сейчас','Возможная причина дистанции','Что вы можете упускать','Что стоит прояснить','Ваши границы','Возможное развитие','Следующий шаг']],
['reunion','Мост из прошлого','relationship',/бывш|верн[её]тся|возвращ|примир|сошлись/,['Что осталось от прошлой связи','Что изменилось','Что мешает сближению','Что может помочь','Возможность нового контакта','Риск повторения','Ваш следующий шаг']],
['newlove','Новая глава','relationship',/нов[ыо].{0,10}отношен|познаком|встретить.*любов|будущ.*партн/,['Готовность к близости','Что привлекает вас','Где открыться новому','Что мешает знакомству','На что смотреть в поведении','Возможное развитие','Совет']],
['breakup','После точки','relationship',/расстав|развод|разрыв|отпустить|разошл/,['Что происходит сейчас','Что держит связь','Что истощает','Что стоит принять','Внутренняя опора','Новый этап','Первый шаг']],
['feelings','Между нами','relationship',/чувств|думает|относится|намерен|любит|скуча|отношен|партнер|парень|девуш|мужчина|супруг/,['Ваша позиция','Возможная позиция партнёра','Ваши ожидания','Что стоит прояснить','Что связывает вас','Возможное развитие','Ваш следующий шаг']],
['business','Пульс бизнеса','work',/бизнес|свое дело|предприним|стартап|проект|клиент/,['Состояние дела','Потенциал идеи','Что помогает','Что тормозит','Ресурсы','Что не учтено','Возможности роста','Риск и проверка','Следующий шаг']],
['job','Профессиональный путь','work',/работ|карьер|началь|коллег|уволь|должност|собесед|професс/,['Текущее положение','Ваш ресурс','Внешние условия','Что мешает','Где искать возможность','Возможное развитие','Следующий шаг']],
['study','Вектор знаний','work',/учеб|учусь|экзамен|университет|обучен|диплом/,['Текущая нагрузка','Способность и ресурс','Что мешает','Подход к обучению','Следующий шаг']],
['money','Денежный компас','money',/деньг|денег|финанс|доход|зарплат|заработ|зарабат|долг|кредит|инвест|прибыл|бюджет/,['Текущие ресурсы','Что укрепляет опору','Где уходит ресурс','Неучтённые условия','Что проверить','Возможность роста','Практический шаг']],
['family','Дом и близкие','relationship',/мам[ауыой]|пап[ауыой]|родител|семь|ребен|дет[иея]|сестр|брат/,['Что происходит в семье','Ваши потребности','Повторяющийся сценарий','Границы','Что может помочь диалогу','Возможное изменение','Ваш шаг']],
['friends','Круг доверия','relationship',/дружб|подруг|друз|приятел|окружен|коллектив/,['Ваше положение','Что укрепляет контакт','Что вызывает напряжение','Что прояснить','Границы','Следующий шаг']],
['move','Новый горизонт','self',/переезд|переех|уехать|путешеств|эмиграц|сменить город/,['Почему хочется перемен','Что оставляете','Что привлекает','Что проверить заранее','Ресурсы','Возможный сценарий','Следующий шаг']],
['purpose','Созвездие талантов','self',/предназнач|призван|талант|способност|в чем.*смысл/,['Что вас увлекает','Внутренние способности','Что недооцениваете','Что ограничивает','Где применить силы','Направление развития','Первый эксперимент']],
['self','Возвращение к себе','self',/мотивац|устал|заебал|апати|выгор|тревог|страх|самооцен|себя|смысл|не знаю что делать/,['Ваше состояние','Что забирает силы','Что вы откладываете','Внутреннее противоречие','Доступная опора','Что можно изменить','Первый шаг']],
['choice','Перекрёсток судьбы','self',/стоит ли|выбрать|выбор|или |что лучше|решени/,['Суть выбора','Возможность первого пути','Возможность второго пути','Сложность первого пути','Сложность второго пути','Что важно проверить','Критерий решения']],
['month','Лунный цикл','self',/месяц/,['Главная тема','Начало периода','Что требует внимания','Что отпустить','Что развивать','Неожиданный фактор','Возможный итог','Совет']],
['week','Семь дней','self',/недел/,['Тема недели','Начало','Середина','Конец','Ресурс','Что учесть','Следующий шаг']],
['day','Зеркало дня','self',/сегодня|завтра|на день/,['Тема дня','Что поддержит','Что требует внимания']],
['year','Круг года','self',/год|202[7-9]/,[...['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'],'Главная тема периода']],
['all','Колесо жизни','self',/все.{0,8}сфер|в целом|по жизни|12 домов/,['Личность','Ресурсы','Общение','Семья','Творчество','Повседневность','Партнёрство','Перемены','Мировоззрение','Карьера','Друзья','Внутренний мир','Общий вектор']],
['general','Суть ситуации','self',/./,['Что происходит','Что мешает','Что помогает','Что можно сделать','Возможное развитие']]
];
const norm=s=>String(s).toLowerCase().replace(/ё/g,'е');
const topics=[['family','семье',/мам[ауыой]|пап[ауыой]|родител|семь|сестр|брат/,'relationship'],['job','работе',/работ|коллег|началь|уволь|карьер/,'work'],['study','учёбе',/учусь|учеб|экзамен|университет/,'work'],['feelings','отношениях',/отношен|парень|партнер|бывш|любов|мужчин|свидан/,'relationship'],['money','финансах',/денег|деньг|финанс|зарплат|долг|доход|заработ|зарабат/,'money'],['business','бизнесе',/бизнес|проект|клиент/,'work'],['self','внутреннем состоянии',/устал|апати|выгор|мотивац|тревог/,'self']];
function analyze(raw){
const q=norm(raw),hits=topics.filter(t=>t[2].test(q)),multi=hits.length>=2&&(/не знаю|что делать|все это|все сразу|одновременно|помог|устал|запутал/.test(q)||hits.length>=3),find=id=>catalog.find(x=>x[0]===id);
let entry;
if(/новый год|нового года|новогод|рождеств|день рождения|праздник|торжеств|юбиле|вечеринк/.test(q)&&!/прогноз на|на весь год|в течение года|отношения в новом году/.test(q))entry=find('holiday');
else if(multi){entry=['mixed','Выход из тупика','self',null,['Ваше состояние',...hits.map(t=>'Что требует внимания в '+t[1]),'Что объединяет трудности','Доступная опора','Что находится в вашей власти','Первый шаг','Возможное развитие']]}
else if(/стоит ли|выбрать|что лучше|между.*или/.test(q)&&!/встреч|свидан/.test(q))entry=find('choice');
else if(/встреч|свидан|увидим|увиж/.test(q)&&!/познаком|встретить.*любов/.test(q))entry=find('meeting');
else if(/что.*ждет|прогноз|что.*будет/.test(q)&&/год|202[7-9]|месяц|недел|сегодня|завтра/.test(q)&&hits.length===0)entry=catalog.find(x=>['year','month','week','day'].includes(x[0])&&x[3].test(q));
if(!entry)entry=catalog.find(x=>x[3].test(q))||find('general');
const [id,title,theme,,labels]=entry;
const explicit=/\?|^\s*(как|что|когда|почему|стоит ли|будет ли|можно ли|чего|зачем|какие|какой|какая)\b/u.test(q)||/^(как|что|когда|почему|стоит ли|будет ли|можно ли|чего|зачем|какие|какой|какая)\s/u.test(q);
const question=multi?'Что поможет разобраться в трудностях '+hits.map(t=>(t[1]==='работе'?'на ':'в ')+t[1]).join(', ')+' и с чего начать изменения?':explicit?String(raw).trim():hits.length?'Что важно понять в ситуации '+hits.map(t=>(t[1]==='работе'?'на ':'в ')+t[1]).join(', ')+' и как действовать дальше?':'Что важно понять в описанной ситуации и какой шаг поможет двигаться дальше?';
const roles=labels.map((label,i)=>({label,theme:id==='mixed'&&i>0&&i<=hits.length?hits[i-1][3]:theme}));
return {id,title,question,raw,roles,theme,topics:hits.map(t=>t[1])};
}
const narrativeScenes={"major-00":["появится шанс начать с чистого листа","порыв начать что-то новое может смениться сомнениями"],"major-01":["появится возможность взять инициативу в свои руки","инициатива может перейти в давление или пустые обещания"],"major-02":["часть важного останется невысказанной","догадки могут оказаться ошибочными"],"major-03":["появится больше тепла и внимания","внимание может превратиться в чрезмерную опеку"],"major-04":["появится желание установить понятные правила","стремление всё контролировать может осложнить ситуацию"],"major-05":["разговор может перейти к принципам и ожиданиям","может обнаружиться расхождение во взглядах и правилах"],"major-06":["появится возможность сделать выбор в пользу взаимности","может выясниться, что желания сторон не совпадают"],"major-07":["ситуация может заметно продвинуться","излишняя спешка может сбить с выбранного курса"],"major-08":["спокойная уверенность поможет справиться с напряжением","сдерживаемые эмоции могут помешать спокойно действовать"],"major-09":["может понадобиться время наедине с собой","уход в себя может затруднить контакт"],"major-10":["обстоятельства могут неожиданно измениться","может повториться знакомый неприятный сценарий"],"major-11":["появится возможность прояснить условия и ответственность","может обнаружиться несправедливость или двойной стандарт"],"major-12":["пауза позволит посмотреть на ситуацию иначе","ожидание может затянуться без ощутимого результата"],"major-13":["один этап может закончиться и освободить место новому","привычка держаться за прошлое может задержать перемены"],"major-14":["разные желания могут постепенно прийти в равновесие","несовпадение темпа или ожиданий может вызвать раздражение"],"major-15":["сильное влечение или желание получить своё может затмить остальное","появится возможность отказаться от нездоровой зависимости"],"major-16":["неожиданный поворот может разрушить привычные ожидания","назревшие перемены могут быть отложены, но напряжение останется"],"major-17":["может вернуться надежда и ощущение перспективы","ожидания могут оказаться выше того, что ситуация сейчас даёт"],"major-18":["неясность может породить тревогу и неверные предположения","может стать проще отличить реальные обстоятельства от страхов"],"major-19":["появится возможность открыто порадоваться происходящему","позитивный момент может быть омрачён завышенными ожиданиями"],"major-20":["может возникнуть повод пересмотреть прежнее решение","избегание честного ответа может задержать решение"],"major-21":["появится ощущение завершённости и целостности","может остаться незакрытый вопрос"],"wands-01":["появится новый импульс и желание действовать","первоначальный энтузиазм может ослабеть"],"wands-02":["может возникнуть выбор между привычным и новым направлением","сомнения могут помешать определиться"],"wands-03":["появится возможность увидеть более далёкую перспективу","результат может потребовать больше времени, чем хотелось бы"],"wands-04":["обстановка может стать более свободной и праздничной","ощущение комфорта может нарушиться из-за несогласованности"],"wands-05":["может возникнуть спор или конкуренция интересов","стороны могут предпочесть избежать спора, не решив его причину"],"wands-06":["появится повод почувствовать, что усилия замечены","отсутствие отклика может разочаровать"],"wands-07":["может потребоваться отстоять свою позицию","может исчезнуть желание спорить, защищаться или что-то доказывать"],"wands-08":["события могут ускориться, а общение стать активнее","возможны задержки или сбой договорённостей"],"wands-09":["прошлый опыт может заставить действовать осторожнее","усталость от постоянной обороны может взять верх"],"wands-10":["обязанности могут оказаться тяжелее ожидаемого","может появиться шанс снять часть нагрузки"],"wands-page":["общение может оживиться, появится место любопытству и спонтанности","порыв и интерес могут быстро смениться непоследовательностью"],"wands-knight":["может возникнуть яркий импульс к действию","спешка и непостоянство могут нарушить планы"],"wands-queen":["уверенность и открытость помогут проявить себя","сравнение себя с другими может подорвать уверенность"],"wands-king":["появится возможность спокойно направить события","желание настоять на своём может вызвать сопротивление"],"cups-01":["может появиться эмоциональная открытость","чувства может оказаться трудно выразить"],"cups-02":["может возникнуть момент взаимопонимания","может обнаружиться несовпадение ожиданий"],"cups-03":["общение может стать приятным и непринуждённым","общение может осложниться из-за недопонимания или лишних людей"],"cups-04":["может не хватить эмоционального отклика","может вернуться интерес к тому, что раньше не замечалось"],"cups-05":["внимание может зацепиться за разочарование","появится возможность перестать зацикливаться на неприятном"],"cups-06":["может всплыть приятное воспоминание или знакомый сценарий","прошлое может мешать увидеть настоящее"],"cups-07":["возможностей может показаться больше, чем есть на самом деле","может стать легче выбрать реалистичный вариант"],"cups-08":["может появиться желание отойти от ситуации, которая не радует","сомнения могут помешать отпустить привычное"],"cups-09":["появится повод получить удовольствие от происходящего","исполнение желания может не принести ожидаемого удовлетворения"],"cups-10":["может возникнуть ощущение близости и общности","может обнаружиться разница в представлениях о счастье"],"cups-page":["может прозвучать тёплое слово или неожиданное приглашение","эмоциональная реакция может оказаться незрелой"],"cups-knight":["может появиться романтический или примирительный жест","красивые слова могут не совпасть с поступками"],"cups-queen":["внимание к эмоциям поможет лучше понять происходящее","чужое настроение может слишком сильно влиять на ваше"],"cups-king":["спокойное выражение эмоций может облегчить общение","эмоции могут быть скрыты или выражены непоследовательно"],"swords-01":["может появиться ясность в том, что раньше было запутано","резкость или недостаток информации могут запутать ситуацию"],"swords-02":["может возникнуть необходимость выбирать между двумя вариантами","откладывать решение может стать сложнее"],"swords-03":["может прозвучать неприятная правда","может появиться возможность постепенно пережить разочарование"],"swords-04":["может потребоваться передышка","бездействие может смениться беспокойством"],"swords-05":["спор может оставить неприятный осадок","может возникнуть желание прекратить конфликт"],"swords-06":["появится возможность перейти к более спокойному этапу","прошлые проблемы могут тормозить движение"],"swords-07":["часть информации может остаться непрояснённой","может появиться повод открыто обсудить недосказанное"],"swords-08":["сомнения могут ограничивать свободу действий","может стать легче отойти от страхов и перестать накручивать себя"],"swords-09":["тревожные ожидания могут мешать увидеть ситуацию спокойно","напряжение может постепенно уменьшиться"],"swords-10":["может стать понятно, что прежний подход исчерпан","появится возможность восстановиться после неприятного этапа"],"swords-page":["может возникнуть желание задать вопросы и разобраться","поспешные выводы могут вызвать недоразумение"],"swords-knight":["разговор или решение могут развиваться очень быстро","резкие слова или импульсивность могут осложнить дело"],"swords-queen":["появится возможность прямо обозначить свою позицию","излишняя холодность может помешать диалогу"],"swords-king":["логика и ясные критерии помогут разобраться","жёсткие аргументы могут вытеснить живой разговор"],"pentacles-01":["может открыться конкретная практическая возможность","перспектива может оказаться менее надёжной, чем казалось"],"pentacles-02":["может понадобиться согласовать несколько дел или интересов","перегрузка может помешать выполнить договорённости"],"pentacles-03":["совместные усилия могут дать ощутимый результат","разница в подходах может осложнить сотрудничество"],"pentacles-04":["может возникнуть желание удержать привычную стабильность","страх потерять контроль может помешать гибкости"],"pentacles-05":["может ощущаться нехватка поддержки или ресурсов","может появиться возможность получить поддержку"],"pentacles-06":["может возникнуть повод обменяться помощью или ресурсами","может выясниться, что обмен неравноценен"],"pentacles-07":["может потребоваться оценить результат уже вложенных усилий","нетерпение может заставить торопить результат"],"pentacles-08":["постепенная практическая работа может дать результат","однообразие или чрезмерная требовательность могут утомить"],"pentacles-09":["самостоятельность может принести удовлетворение","зависимость от чужой оценки может мешать наслаждаться результатом"],"pentacles-10":["может возникнуть перспектива устойчивых договорённостей","может проявиться нестабильность общей основы"],"pentacles-page":["появится возможность чему-то научиться или сделать первый практический шаг","недостаток подготовки может задержать начало"],"pentacles-knight":["последовательные действия могут укрепить доверие к результату","медлительность может превратиться в застой"],"pentacles-queen":["может проявиться практическая забота и внимание","забота о других может отодвинуть собственные нужды"],"pentacles-king":["опыт и стабильность могут помочь принять взвешенное решение","стремление контролировать ресурсы может создать напряжение"]};
const relationshipScenes={"swords-page":["в начале возможна некоторая настороженность: вместо открытых признаний — вопросы, шутки и попытки понять настроение друг друга","есть риск неверно понять интонацию или принять обычный вопрос за претензию"],"major-10":["неожиданная смена обстановки может помочь вам расслабиться","повторение знакомого сценария может стать поводом наконец поговорить о том, что раньше оставалось нерешённым"],"swords-04":["вам обоим может понадобиться немного тишины и пространства","после паузы может накопиться столько нетерпения, что захочется выяснить всё сразу"],"pentacles-03":["разговор легче пойдёт, если оба будут участвовать в нём, а не один задавать вопросы за двоих","разный вклад в общение может оставить ощущение, что встречу приходится вытягивать самостоятельно"],"pentacles-king":["встреча может закончиться спокойно и предметно, с ощущением определённости или конкретной договорённостью","возможен неприятный перекос, когда один человек пытается диктовать условия"],"cups-02":["в общении может возникнуть взаимное тепло и желание услышать друг друга","может обнаружиться, что вы по-разному понимаете близость"],"cups-03":["лёгкость, юмор и общие впечатления могут помочь сблизиться","ожидания от общения могут не совпасть"],"major-16":["неожиданная фраза может резко изменить тон разговора","назревший разговор может снова остаться незавершённым"],"major-05":["разговор может перейти к тому, чего вы оба ждёте от отношений","различия во взглядах на отношения могут стать заметнее"]};
const relationshipActions={"pentacles-03":["поддерживайте диалог: спрашивайте, слушайте ответы и оставляйте место инициативе другого человека","не вытягивайте общение в одиночку — посмотрите, готов ли другой человек тоже вкладываться"],"swords-page":["задайте открытый вопрос вместо того, чтобы угадывать ответ","не делайте выводов из одной фразы"],"swords-04":["оставьте место паузам, не обязательно заполнять каждую секунду разговором","не пытайтесь решить все накопившиеся вопросы за одну встречу"],"major-10":["оставьте пространство для неожиданностей","не возвращайтесь автоматически к привычному спору"],"pentacles-king":["обращайте внимание на конкретные поступки и договорённости","не соглашайтесь на условия только ради сохранения контакта"]};
function positionText(card,role){
 const d=TarotReading.cards[card.id],i=card.reversed?1:0,core=card.reversed?d.reversed:d.upright;
 const scene=(role.theme==='relationship'&&relationshipScenes[card.id]||narrativeScenes[card.id])?.[i]||'ситуация может потребовать дополнительного внимания';
 const tip=card.reversed?d.reverseAdvice:d.advice;
 const advice=role.theme==='relationship'?(relationshipActions[card.id]?.[i]||'обратите внимание, как это проявляется в реальных поступках и разговоре'):tip;
 return {core,context:d[role.theme]||d.self,tip,advice,scene,text:scene.charAt(0).toUpperCase()+scene.slice(1)+'.'};
}
function read(plan,cards,natal,at){
 const items=cards.map((c,i)=>positionText(c,plan.roles[i])),paras=[],last=items.at(-1);
 const cap=s=>s.charAt(0).toUpperCase()+s.slice(1),say=i=>items[i].text,scene=i=>items[i].scene;
 const one=i=>plan.roles[i].label+': '+scene(i)+'.';
 const advice=i=>cap(items[i].advice)+'.';
 if(plan.id==='holiday'){
 const holiday={ 'wands-king':['кто-то может взять организацию праздника на себя','споры из-за того, кто решает, как праздновать'], 'swords-07':['возможен неожиданный сюрприз или изменение планов, о котором заранее не договорились','может проясниться то, что раньше не обсуждали'], 'wands-02':['придётся выбирать между двумя вариантами празднования','неопределённость может помешать выбрать место или программу'], 'cups-knight':['романтичный жест или тёплые слова могут украсить вечер','не стоит ждать идеальной романтики: лучше наслаждаться тем, что действительно происходит'], 'major-07':['праздник может пройти активно, с поездками и сменой обстановки','планы на дорогу, место или время праздника могут поменяться в последний момент']};
 const h=i=>holiday[cards[i].id]?.[cards[i].reversed?1:0]||scene(i);
 paras.push('Если говорить именно о празднике, '+h(0)+'. '+cap(h(4))+'.');
 paras.push(cap(h(1))+'. При этом '+h(2)+'. Поэтому лучше заранее обсудить, где и с кем вы хотите провести вечер, но оставить место для импровизации.');
 paras.push(cap(h(3))+'. Даже если программа изменится, это само по себе не означает, что праздник будет испорчен.');
 }else if(plan.id==='meeting'){
 const combination=cards[1].id==='major-10'&&cards[1].reversed&&cards[2].id==='swords-04'&&cards[2].reversed;
 const ending=cards[3].id==='pentacles-03'&&!cards[3].reversed&&cards[4].id==='pentacles-king'&&!cards[4].reversed;
 paras.push(ending?'По этому раскладу встреча скорее выглядит как осторожное, но конструктивное общение, чем как бурное романтическое признание. Есть шанс уйти с ощущением, что вы наконец немного лучше поняли друг друга.':'Если смотреть на встречу в целом, '+scene(4)+'. '+say(0));
 paras.push((ending?say(0)+' ':'')+(combination?'Сблизить может как раз разговор о том, что между вами уже происходило. Но здесь тонкий момент: если оба устали от неопределённости, желание немедленно всё выяснить способно снова привести к старому спору. Не обязательно обсуждать всё за один вечер.': 'Что может помочь сближению? '+say(1)+' А вот что способно осложнить вечер: '+scene(2)+'.'));
 paras.push(ending?'Лучшее, что вы можете сделать, — не превращать встречу в допрос и не пытаться вытянуть её в одиночку. Если оба будут слушать и участвовать в разговоре, к концу встречи может появиться конкретика: например, договорённость о следующем контакте или более ясное понимание того, чего вы ждёте друг от друга.':'Как себя вести? '+advice(3)+' Возможный итог при таком подходе: '+scene(4)+'.');
 }else if(plan.id==='choice'){
 paras.push('Сейчас '+scene(0)+'. Не стоит выбирать только по первому впечатлению.');
 paras.push('Если пойти первым путём, '+scene(1)+'. При этом '+scene(3)+'.');
 paras.push('При втором варианте '+scene(2)+'. Но '+scene(4)+'.');
 paras.push('Что поможет сравнить варианты: '+scene(5)+'. '+advice(6));
 }else if(plan.id==='feelings'){
 paras.push('В вашей связи '+scene(4)+'. Если обстоятельства будут развиваться в том же направлении, '+scene(5)+'.');
 paras.push('С вашей стороны '+scene(0)+'. Со стороны другого человека возможен такой сценарий: '+scene(1)+'. Это предположение, а не знание его мыслей.');
 paras.push('В ожиданиях '+scene(2)+'. В разговоре стоит проверить, не проявляется ли следующее: '+scene(3)+'. '+advice(6));
 }else if(['year','all'].includes(plan.id)){
 paras.push('Общий сюжет периода: '+last.scene+'.');for(let k=0;k<12;k+=3)paras.push([one(k),one(k+1),one(k+2)].join('\n'));paras.push(advice(items.length-1));
 }else if(plan.id==='day'){
 paras.push(say(0)+' '+say(1));paras.push('На что обратить внимание: '+scene(2)+'. '+advice(1));
 }else{
 const end=items.length-1;
 paras.push(say(0)+' '+(plan.theme==='relationship'?'В развитии этой связи ':'В дальнейшем ')+scene(end)+'.');
 for(let k=1;k<end;k+=2){paras.push(k+1<end?one(k)+' '+one(k+1):one(k));}
 paras.push(advice(end));
 }
 if(natal){try{const factors=[...ExpertReading.natalFactors(natal),...ExpertReading.transitFactors(NatalEngine.transits(natal,at))];const axes=ExpertReading.axes,focus={relationship:['bond','freedom','care','depth','clarity'],work:['growth','action','limits','stability'],money:['value','stability','limits'],self:['care','depth','freedom','dream','value','growth']};const matches=factors.filter(f=>axes[f.other]&&axes[f.tag]&&focus[plan.theme]?.includes(f.other)&&items.some(x=>axes[f.tag].some(t=>x.core.includes(t.split(' ')[0])))).sort((a,b)=>b.weight-a.weight);const f=matches[0];if(f&&plan.theme!=='relationship')paras[paras.length-1]+=' Дополнительный ориентир для вас — '+axes[f.other][2]+'.';}catch{}}
 if(/здоров|болезн|беремен|лечен|диагноз|смерт|лекарств|суицид|убийств/i.test(plan.raw))return {items,summary:'Карты не определяют состояние здоровья или угрозу жизни. Обратитесь к достоверным сведениям и профессиональной помощи. Расклад можно использовать только для размышления об эмоциональной поддержке.'};
 if(/инвест|кредит|ипотек|суд|юрид|договор|акци[яий]|банкрот/i.test(plan.raw))paras[paras.length-1]+=' Решение лучше проверить по фактическим условиям и документам.';
 return {items,summary:paras.join('\n\n')};
}
return {catalog,analyze,read};
})();

(() => {
 let restoringSession=false,restoredPayload=null,yearCards=[];
 const app=document.querySelector('#app'), start=app.querySelector('.main-button'), back=app.querySelector('.spread-back'), form=app.querySelector('.spread-form'), field=form.querySelector('textarea'), status=form.querySelector('.spread-status');
 const compatStage=app.querySelector('.compat-stage'),compatForm=compatStage.querySelector('form'),compatLink=app.querySelector('.compatibility');
 compatLink.addEventListener('click',event=>{event.preventDefault();app.classList.add('compat-open');compatStage.hidden=false;window.scrollTo({top:0,behavior:'smooth'})});
 back.addEventListener('click',()=>{app.classList.remove('compat-open');compatStage.hidden=true});
 const compatLoading=compatStage.querySelector('.compat-loading'),compatResult=compatStage.querySelector('.compat-result');let compatRun=0;
 function resetCompat(){compatRun++;compatForm.hidden=false;compatLoading.hidden=true;compatResult.hidden=true;compatStage.querySelector('.compat-orbit').hidden=false}
 back.addEventListener('click',resetCompat);
 compatResult.querySelector('.compat-again').addEventListener('click',()=>{resetCompat();compatForm.reset();window.scrollTo({top:0,behavior:'smooth'})});
 compatForm.addEventListener('submit',async event=>{event.preventDefault();const run=++compatRun,values=new FormData(compatForm);let charts;try{charts=[linkedBirth(compatForm,values,'self'),linkedBirth(compatForm,values,'partner')]}catch(error){let p=compatForm.querySelector('.reading-error');if(!p){p=document.createElement('p');p.className='reading-error';p.setAttribute('role','alert');compatForm.prepend(p)}p.textContent=error.message;return}compatForm.querySelector('.reading-error')?.remove();compatForm.hidden=true;compatStage.querySelector('.compat-orbit').hidden=true;compatLoading.hidden=false;for(const line of ['Две звёздные системы встречаются…','Исследуем точки соприкосновения…','Ваши миры соединяются…']){compatLoading.querySelector('p').textContent=line;if(!restoringSession)await new Promise(resolve=>setTimeout(resolve,2400));if(run!==compatRun)return}compatLoading.hidden=true;compatResult.querySelector('.compat-self-name').textContent=values.get('selfName');compatResult.querySelector('.compat-partner-name').textContent=values.get('partnerName');compatResult.querySelector('.compat-demo-note').textContent=charts.some(c=>c.unknown)?'Без точного времени рождения часть положений приблизительна; дома и Асцендент не учитываются.':'Сопоставили положения планет двух натальных карт.';compatResult.querySelectorAll('.compat-result-pair article').forEach((el,i)=>{const p=el.querySelectorAll('p');p[1].textContent=LiveReading.planet(charts[i].planets[0])+' '+LiveReading.planet(charts[i].planets[1])});compatResult.querySelector('.compat-union > p').textContent=LiveReading.synOverview(...charts);const compatibilityTexts=LiveReading.compat(...charts);compatResult.querySelectorAll('.compat-analysis-row p').forEach((p,i)=>p.textContent=compatibilityTexts[i]);compatResult.querySelector('.technical-details')?.remove();const td=document.createElement('details'),th=document.createElement('summary'),tp=document.createElement('p');td.className='technical-details';th.textContent='Положения и аспекты двух карт';tp.className='reading-live';tp.textContent=charts.map((c,i)=>(i?'Партнёр':'Вы')+': '+c.planets.map(p=>p.name+' '+NatalEngine.format(p.lon)).join(', ')).join('\n\n')+'\n\n'+LiveReading.synLinks(...charts).map(z=>z.x.name+' (вы) — '+z.y.name+' (партнёр): '+z.name+', орбис '+z.orb.toFixed(1)+'°').join('\n');td.append(th,tp);compatResult.insertBefore(td,compatResult.querySelector('.compat-again'));compatResult.hidden=false;window.scrollTo({top:0,behavior:'smooth'})});

 const natalStage=app.querySelector('.natal-stage'),natalForm=natalStage.querySelector('form'),natalLoading=natalStage.querySelector('.natal-loading'),natalResult=natalStage.querySelector('.natal-result'),natalIntro=natalStage.querySelector('.natal-intro'),natalLink=app.querySelector('.service-card.natal'),natalTime=natalForm.elements.time,natalUnknown=natalForm.elements.unknown;
 let natalRun=0,natalDraft=null;const natalRecipient=()=>natalForm.elements.recipient.value;let switchingRecipient=false;
 function natalTimeState(){natalTime.disabled=natalUnknown.checked;natalTime.required=!natalUnknown.checked;natalForm.querySelector('.natal-hint').hidden=!natalUnknown.checked}
 function resetNatal(){natalRun++;natalDraft=null;natalIntro.hidden=false;natalForm.hidden=false;natalLoading.hidden=true;natalResult.hidden=true;natalTimeState()}
 {const today=new Date();natalForm.elements.date.max=[today.getFullYear(),String(today.getMonth()+1).padStart(2,'0'),String(today.getDate()).padStart(2,'0')].join('-')}
 natalUnknown.addEventListener('change',natalTimeState);
 natalForm.querySelectorAll('[name=recipient]').forEach(el=>el.addEventListener('change',()=>{switchingRecipient=true;natalForm.dataset.switching='yes';for(const k of ['name','date','time','city','latitude','longitude','zone','gender'])natalForm.elements[k].value='';natalForm.elements.unknown.checked=false;natalTimeState();if(natalRecipient()==='self')app.dispatchEvent(new Event('restore-personal-natal-fields'));switchingRecipient=false;delete natalForm.dataset.switching;}));
 natalLink.addEventListener('click',event=>{event.preventDefault();resetNatal();app.classList.add('compat-open','natal-open');compatStage.hidden=true;natalStage.hidden=false;window.scrollTo({top:0,behavior:'smooth'})});
 back.addEventListener('click',()=>{if(!app.classList.contains('natal-open'))return;app.classList.remove('natal-open','compat-open');natalStage.hidden=true;resetNatal();natalLink.focus({preventScroll:true})});
 natalResult.querySelector('.natal-save-personal').addEventListener('click',()=>{if(natalDraft?.recipient==='self')app.dispatchEvent(new CustomEvent('save-personal-natal',{detail:natalDraft}))});
 app.addEventListener('open-personal-natal',event=>{const p=event.detail;try{const location=p.location||CityAutocomplete.suggestions(p.city).find(c=>c.label===p.city)||NatalEngine.findCity(p.city);if(!location)throw Error('Город рождения не найден.');const result=NatalEngine.calculate({date:p.date,time:p.time,unknown:p.unknown,...location});resetNatal();natalDraft={...p,location,recipient:'self'};app.classList.add('compat-open','natal-open');compatStage.hidden=true;natalStage.hidden=false;natalIntro.hidden=true;natalForm.hidden=true;natalResult.querySelector('.natal-name').textContent=p.name;natalResult.querySelector('.natal-birth').textContent=[p.date.split('-').reverse().join('.'),p.time||'Время неизвестно',p.city].join(' · ');renderNatal(result);natalResult.querySelectorAll('details').forEach((el,i)=>el.open=i===0);natalResult.hidden=false;window.scrollTo({top:0,behavior:'smooth'});}catch(error){app.dispatchEvent(new CustomEvent('personal-natal-error',{detail:error.message}))}});
 natalResult.querySelector('.natal-again').addEventListener('click',()=>{natalForm.reset();resetNatal();window.scrollTo({top:0,behavior:'smooth'})});
 const cityList=natalForm.querySelector('#natal-cities');(window.NatalEngine?.cities||[]).forEach(c=>{const el=document.createElement('option');el.value=c[0];cityList.append(el)});
 const natalError=natalForm.querySelector('.natal-error');
 function renderAtlas(result,voice){const list=natalResult.querySelector('.atlas-planets'),detail=natalResult.querySelector('.atlas-planet-reading'),elements=natalResult.querySelector('.atlas-element-grid');list.replaceChildren();detail.replaceChildren();elements.replaceChildren();const names={Sun:'sun',Moon:'moon',Mercury:'mercury',Venus:'venus',Mars:'mars',Jupiter:'jupiter',Saturn:'saturn',Uranus:'uranus',Neptune:'neptune',Pluto:'pluto'};function select(p,b){for(const el of list.children)el.setAttribute('aria-pressed',String(el===b));const title=document.createElement('h4'),text=document.createElement('p');title.textContent=p.name+' · '+(p.uncertain?'положение приблизительное':NatalEngine.format(p.lon));text.textContent=LiveReading.address(LiveReading.planet(p),voice);detail.replaceChildren(title,text)}for(const p of result.planets){if(!names[p.id])continue;const b=document.createElement('button'),img=document.createElement('img'),name=document.createElement('span');b.type='button';b.className='atlas-planet-button';b.setAttribute('aria-pressed','false');img.src='assets/atlas/painted-'+names[p.id]+'.webp';img.alt='';img.loading='lazy';img.decoding='async';name.textContent=p.name;b.append(img,name);b.addEventListener('click',()=>select(p,b));list.append(b);if(list.children.length===1)select(p,b)}renderElements(result,voice,elements)}
 function renderElements(result,voice,grid){
 const root=natalResult.querySelector('.atlas-elements'),detail=root.querySelector('.atlas-element-reading'),combo=root.querySelector('.atlas-element-combination'),known=result.planets.filter(p=>!p.uncertain&&Number.isInteger(p.sign)),total=known.length,groups=[0,1,2,3].map(i=>known.filter(p=>p.sign%4===i)),counts=groups.map(g=>g.length),max=Math.max(...counts),min=Math.min(...counts);
 const data=[
 {name:'Огонь',art:'fire',role:'Импульс и смелость',high:'Огонь — это желание попробовать, рискнуть, сделать первый шаг. Когда эта стихия заметна, интерес часто появляется в самом процессе действия. Сложнее бывает продолжать, когда первый азарт проходит.',mid:'Огонь проявляется как способность включаться в дело, когда появляется интерес. Не обязательно постоянно быть в движении: порой достаточно конкретной цели, чтобы энергия вернулась.',low:'Меньшая доля Огня не означает отсутствие энергии или смелости. Возможно, легче начинать после подготовки, а не с одного импульса. Маленький первый шаг может оказаться полезнее ожидания вдохновения.'},
 {name:'Земля',art:'earth',role:'Опора и практичность',high:'Земля связана с желанием видеть результат, а не только обещания. Здесь ценны надёжность, собственные ресурсы и понятный план. Иногда стремление к устойчивости может задерживать перемены.',mid:'Земля помогает превращать идеи в конкретные действия: оценить время, деньги и силы, довести задуманное до результата. Она может стать отличной опорой для других стихий.',low:'Меньшая доля Земли не означает непрактичность. Просто в некоторых ситуациях полезно отдельно выстраивать ритм, проверять ресурсы и превращать вдохновение в реальные шаги.'},
 {name:'Воздух',art:'air',role:'Мысли, идеи и общение',high:'Воздух связан с любопытством и потребностью понимать происходящее. Сильное присутствие этой стихии может проявляться в любви к новым идеям, разговорам и независимым взглядам. Иногда мысль уже улетела вперёд, пока дело ещё только началось.',mid:'Воздух помогает увидеть разные стороны ситуации, найти слова для своих мыслей и обсуждать варианты. Он особенно полезен там, где привычный ответ перестаёт работать.',low:'Меньшая доля Воздуха не говорит о недостатке интеллекта или общительности. Возможно, легче сначала увидеть результат или почувствовать ситуацию, а уже потом разбирать её словами.'},
 {name:'Вода',art:'water',role:'Чувства и эмоциональный контакт',high:'Вода связана с эмоциональной восприимчивостью, воображением и вниманием к тонким нюансам. Эта сторона может помогать понимать атмосферу, но иногда важно отличать собственные переживания от чужих.',mid:'Вода помогает замечать чувства, интонации и потребность в близости. Эмоции могут давать важную информацию о том, насколько комфортно происходящее, не заменяя при этом факты.',low:'Меньшая доля Воды не означает холодность или отсутствие чувств. Возможно, переживания легче осмысливать через действия, разговор или конкретную задачу. Полезно давать эмоциям время, не требуя от себя немедленного объяснения.'}
 ];
 const pairNotes={'0,1':'Огонь и Земля — импульс плюс способность доводить начатое до результата. Интересный баланс между желанием действовать сейчас и необходимостью выстроить устойчивую основу.','0,2':'Огонь и Воздух — идеи быстро превращаются в желание попробовать. Интерес здесь может быть сильнее привычки доводить всё до конца; помогает выбор одного направления.','0,3':'Огонь и Вода — действие и эмоциональный отклик. Вдохновение может быстро включать энергию, а настроение менять её направление.','1,2':'Земля и Воздух — интересное сочетание: идеи требуют свободы, а практическая сторона хочет видеть конкретный результат. Это может помогать не просто придумывать новое, но и превращать его в работающую систему.','1,3':'Земля и Вода — потребность в надёжности сочетается с эмоциональной вовлечённостью. Забота может выражаться не только словами, но и конкретными поступками.','2,3':'Воздух и Вода — мысль и чувство. Иногда хочется объяснить эмоцию логически, а иногда достаточно позволить ей быть. Обе стороны могут дополнять друг друга.'};
 function para(parent,text,cls){const p=document.createElement('p');if(cls)p.className=cls;p.textContent=text;parent.append(p)}
 function select(i,b){for(const el of grid.children)el.setAttribute('aria-pressed',String(el===b));detail.replaceChildren();const d=data[i],n=counts[i],pct=total?Math.round(n*100/total):0,title=document.createElement('h4');title.textContent=d.name+' · '+d.role;detail.append(title);para(detail,n+' из '+total+' известных положений · '+pct+'%'+(n===max&&max>min?' · наиболее выражена':''),'atlas-element-meta');const meter=document.createElement('div'),bar=document.createElement('span');meter.className='atlas-meter';bar.style.width=pct+'%';meter.append(bar);detail.append(meter);para(detail,groups[i].length?'В этой стихии: '+groups[i].map(p=>p.name).join(', ')+'.':'В этой стихии нет известных положений.','atlas-element-meta');para(detail,n>=4?d.high:n>=2?d.mid:d.low)}
 data.forEach((d,i)=>{const item=document.createElement('button'),orb=document.createElement('span'),img=document.createElement('img'),pct=document.createElement('span'),name=document.createElement('span'),share=document.createElement('span');item.type='button';item.className='atlas-element';item.setAttribute('aria-pressed','false');orb.className='atlas-orb';img.src='assets/atlas/painted-'+d.art+'.webp';img.alt='';img.loading='lazy';pct.textContent=String(counts[i]);orb.append(img,pct);name.className='atlas-element-name';name.textContent=d.name;share.className='atlas-share';share.textContent=(total?Math.round(counts[i]*100/total):0)+'%';item.append(orb,name,share);item.addEventListener('click',()=>select(i,item));grid.append(item)});
 const order=[0,1,2,3].sort((a,b)=>counts[b]-counts[a]);select(order[0],grid.children[order[0]]);combo.replaceChildren();const title=document.createElement('h4');title.textContent='Как стихии работают вместе';combo.append(title);
 if(!total){para(combo,'Недостаточно данных для оценки распределения.');return}
 if(max-min<=1)para(combo,'Стихии распределены сравнительно равномерно. В символическом портрете это скорее возможность переключаться между разными способами реагирования, чем один ведущий стиль.');
 else{para(combo,'Наиболее представленные стихии: '+order.filter(i=>counts[i]===max).map(i=>data[i].name.toLowerCase()).join(', ')+'. '+(counts[order[1]]>0?(pairNotes[[order[0],order[1]].sort().join(',')]||'') : 'В этом подсчёте особенно заметна одна стихия.'));para(combo,'Меньше всего представлены: '+order.filter(i=>counts[i]===min).map(i=>data[i].name.toLowerCase()).join(', ')+'. Это не недостаток, а повод посмотреть, какие способы реагирования полезно осознанно развивать.')}
 if(total<result.planets.length)para(combo,'Неопределённые положения не включены в расчёт долей.','atlas-element-meta');
 }
 function renderCore(result,voice){const buttons=[...natalResult.querySelectorAll('.natal-core-button')],detail=natalResult.querySelector('.natal-core-detail'),combo=natalResult.querySelector('.natal-core-combination'),data=LiveReading.corePortrait(result,voice);function paragraph(p,text){const el=document.createElement('p');el.textContent=text;p.append(el)}function select(i){buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));detail.replaceChildren();const title=document.createElement('h4');title.textContent=data.entries[i].title;detail.append(title);data.entries[i].text.forEach(t=>paragraph(detail,t))}buttons.forEach((b,i)=>b.onclick=()=>select(i));select(0);combo.replaceChildren();const kicker=document.createElement('div'),title=document.createElement('h4');kicker.className='core-kicker';kicker.textContent='ТРИ ГРАНИ ОДНОЙ ЛИЧНОСТИ';title.textContent='Как всё это сочетается';combo.append(kicker,title);data.combined.forEach(t=>paragraph(combo,t))}
 function renderNatal(result){const voice={recipient:natalDraft?.recipient||'self',gender:natalDraft?.gender||'neutral',name:natalDraft?.name||''};const isSelf=voice.recipient==='self';natalResult.querySelector('.natal-save-personal').hidden=!isSelf;natalResult.querySelector('.natal-save-note').hidden=!isSelf;natalResult.querySelector('.natal-other-note').hidden=isSelf;const E=NatalEngine,fmt=E.format,planets=result.planets,rows=natalResult.querySelectorAll('.natal-big-three small'),position=p=>result.unknown?(p.uncertain?'Знак может измениться в течение дня':E.signs[p.sign]+' · приблизительно'):fmt(p.lon);rows[0].textContent=position(planets[0]);rows[1].textContent=position(planets[1]);rows[2].textContent=result.asc===null?'Недоступен без точного времени':fmt(result.asc);
 natalResult.querySelector('.compat-demo-note').textContent=(result.unknown?'Время неизвестно: положения на полдень местного времени, дома и аспекты не рассчитаны.':'Тропический зодиак · геоцентрические положения · цельнознаковые дома.')+' Ниже — разбор каждого положения.';
 const chapters=natalResult.querySelectorAll('.natal-chapters > details');const write=(i,items)=>{let ul=chapters[i].querySelector('.natal-calculated');if(!ul){ul=document.createElement('ul');ul.className='natal-calculated';chapters[i].insertBefore(ul,chapters[i].querySelector('.compat-demo-note'))}let detail=ul.parentElement.querySelector('.technical-details');if(!detail){detail=document.createElement('details');detail.className='technical-details';const title=document.createElement('summary');title.textContent='Положения и расчёты';detail.append(title);chapters[i].append(detail)}detail.append(ul);ul.replaceChildren(...items.map(t=>{const li=document.createElement('li');li.textContent=t;return li}))};
 write(0,[...planets.slice(0,2).map(p=>p.name+': '+position(p)), 'Асцендент: '+(result.asc===null?'не определён':fmt(result.asc))]);write(1,planets.map(p=>p.symbol+' '+p.name+' — '+position(p)+(p.house?' · дом '+p.house:'')));write(2,result.asc===null?['Недоступно без точного времени рождения.']:Array.from({length:12},(_,i)=>'Дом '+(i+1)+' — '+E.signs[(Math.floor(result.asc/30)+i)%12]+': '+(planets.filter(p=>p.house===i+1).map(p=>p.name).join(', ')||'без планет')));write(3,result.unknown?['Недоступно без точного времени рождения.']:result.aspects.length?result.aspects.map(a=>a.p.name+' — '+a.q.name+': '+a.name+' (орбис '+a.orb.toFixed(1)+'°)'):['Нет основных аспектов в заданных орбисах.']);write(4,['Огонь, Земля, Воздух, Вода: '+[0,1,2,3].map(i=>planets.filter(p=>p.sign%4===i&&!p.uncertain).length).join(' / '),'Кардинальные, фиксированные, мутабельные: '+[0,1,2].map(i=>planets.filter(p=>p.sign%3===i&&!p.uncertain).length).join(' / ')]);
 renderCore(result,voice);renderAtlas(result,voice);
 LiveReading.natal(result,voice).forEach((items,i)=>{const p=chapters[i].querySelector('.compat-demo-note');p.classList.add('reading-live');p.textContent=items.join('\n\n');const technical=chapters[i].querySelector('.technical-details');if(technical)technical.open=false});
 const wheel=natalResult.querySelector('.natal-wheel'),inner=wheel.querySelector('.natal-inner'),ns='http://www.w3.org/2000/svg';inner.replaceChildren();wheel.querySelector('.natal-star').style.display='none';const make=(tag,attrs,text)=>{const el=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);if(text)el.textContent=text;inner.append(el);return el},point=(lon,r)=>[180+r*Math.sin(lon*Math.PI/180),180-r*Math.cos(lon*Math.PI/180)];
 for(const r of [118,91,58])make('circle',{cx:180,cy:180,r,opacity:.5});for(let i=0;i<12;i++){const [x,y]=point(i*30,118),[u,v]=point(i*30,58);make('path',{d:'M'+x+' '+y+'L'+u+' '+v,opacity:.35})}
 result.aspects.forEach(a=>{const [x,y]=point(a.p.lon,58),[u,v]=point(a.q.lon,58);make('path',{d:'M'+x+' '+y+'L'+u+' '+v,stroke:a.angle===90||a.angle===180?'#e4a2a7':'#b5b6ef',opacity:.55})});const used=[];planets.filter(p=>!p.uncertain).sort((a,b)=>a.lon-b.lon).forEach(p=>{let r=105;const [x,y]=point(p.lon,118);while(used.some(k=>Math.hypot(...point(p.lon,r).map((v,i)=>v-k[i]))<16)&&r>64)r-=16;const [u,v]=point(p.lon,r);used.push([u,v]);make('circle',{cx:x,cy:y,r:2,fill:'#f4cf96'});make('path',{d:'M'+x+' '+y+'L'+u+' '+v,opacity:.5});make('text',{x:u,y:v,'text-anchor':'middle','dominant-baseline':'central','font-size':14},p.symbol)});if(result.asc!==null){const [x,y]=point(result.asc,125);make('circle',{cx:x,cy:y,r:4,fill:'#f4cf96'});const [u,v]=point(result.asc,78);make('text',{x:u,y:v,'text-anchor':'middle','font-size':10},'ASC')}
 }
 natalForm.addEventListener('submit',async event=>{event.preventDefault();natalError.hidden=true;const run=++natalRun,values=new FormData(natalForm);let result;try{if(!window.NatalEngine)throw Error('Расчётный модуль не загрузился. Обновите страницу.');const city=values.get('city'),manual=['latitude','longitude','zone'].some(k=>String(values.get(k)||'').trim()),location=manual?{latitude:values.get('latitude')===''?NaN:Number(values.get('latitude')),longitude:values.get('longitude')===''?NaN:Number(values.get('longitude')),zone:values.get('zone').trim()}:(window.CityAutocomplete?.get(natalForm.elements.city)||NatalEngine.findCity(city));if(!location){natalForm.querySelector('.natal-location').open=true;throw Error('Город пока отсутствует в справочнике. Укажите координаты и часовой пояс места рождения.')}result=NatalEngine.calculate({date:values.get('date'),time:values.get('time'),unknown:values.has('unknown'),...location});natalDraft={recipient:natalRecipient(),gender:String(values.get('gender')||'neutral'),name:String(values.get('name')),date:String(values.get('date')),time:values.has('unknown')?'':String(values.get('time')||''),unknown:values.has('unknown'),city:String(city),location:{latitude:location.latitude,longitude:location.longitude,zone:location.zone}}}catch(error){natalError.textContent=error.message;natalError.hidden=false;return}natalIntro.hidden=true;natalForm.hidden=true;natalLoading.hidden=false;window.scrollTo({top:0,behavior:'smooth'});for(const phrase of ['Момент рождения среди звёзд…','Рассчитываем положения планет…','Подготавливаем вашу карту…']){natalLoading.querySelector('p').textContent=phrase;if(!restoringSession)await new Promise(resolve=>setTimeout(resolve,matchMedia('(prefers-reduced-motion: reduce)').matches?250:2100));if(run!==natalRun)return}natalLoading.hidden=true;natalResult.querySelector('.natal-name').textContent=values.get('name');natalResult.querySelector('.natal-birth').textContent=[values.get('date').split('-').reverse().join('.'),values.get('time')||'Время неизвестно',values.get('city')].join(' · ');renderNatal(result);natalResult.querySelectorAll('details').forEach((el,i)=>el.open=i===0);natalResult.hidden=false;window.scrollTo({top:0,behavior:'smooth'})});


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
 yearForm.addEventListener('submit',async event=>{event.preventDefault();const run=++yearRun,values=new FormData(yearForm),pool=deck.slice(),cards=restoringSession?restoreCards(restoredPayload?.cards,13):Array.from({length:13},()=>pool.splice(unbiasedIndex(pool.length),1)[0]);if(!cards)return;yearCards=cards;yearIntro.hidden=true;yearForm.hidden=true;yearLoading.hidden=false;window.scrollTo({top:0,behavior:'smooth'});for(const phrase of ['Открываем карту вашего года…','Четыре цикла обретают форму…','Колода выбирает тринадцать карт…','Ваше символическое путешествие начинается…']){yearLoading.querySelector('p').textContent=phrase;if(!restoringSession)await new Promise(resolve=>setTimeout(resolve,matchMedia('(prefers-reduced-motion: reduce)').matches?200:1600));if(run!==yearRun)return}yearLoading.hidden=true;yearResult.querySelector('.year-name').textContent=values.get('name');yearResult.querySelector('.year-birth').textContent=[values.get('date').split('-').reverse().join('.'),values.get('time')||'Время неизвестно',values.get('city')].join(' · ');yearResult.querySelector('.year-main-card').replaceChildren(yearCard(cards[12],'Карта года'));yearResult.querySelectorAll('[data-cycle]').forEach((grid,i)=>grid.replaceChildren(...cards.slice(i*3,i*3+3).map((card,j)=>yearCard(card,['Энергия периода','Главный урок','Возможности'][j]))));yearResult.querySelectorAll('[data-reading]').forEach((list,i)=>{list.replaceChildren(...cards.slice(i*3,i*3+3).map((card,j)=>{const article=document.createElement('article'),title=document.createElement('h4'),p=document.createElement('p');title.textContent=['Энергия периода','Главный урок','Возможности'][j]+' — '+card.name;p.textContent=LiveReading.yearCard(card,['Главная тема','Что важно понять','Что можно попробовать'][j]);article.append(title,p);return article}))});yearResult.querySelector('.year-main-message .reading-live').textContent=LiveReading.yearCard(cards[12],'Главная тема года');let yearNatal=null;try{yearNatal=linkedBirth(yearForm,values)}catch{}yearResult.querySelector('.compat-demo-note').textContent=yearNatal?'Четыре периода года: символика Таро и расчётные транзиты к вашей карте.':'Четыре периода года в символике Таро. Для транзитов требуется город из справочника.';yearResult.querySelectorAll('.year-cycle').forEach((el,i)=>{el.open=i===0;const group=cards.slice(i*3,i*3+3);const ts=yearNatal?NatalEngine.transits(yearNatal,new Date(Date.UTC(2027,i*3+1,15,12))):null;const ast=el.querySelector('.year-astrology');ast.querySelector('p').textContent=ts?'Середина периода — ориентир для размышления, не прогноз конкретных событий. '+ExpertReading.transitFactors(ts).sort((a,b)=>b.weight-a.weight).slice(0,2).filter(f=>f.tag&&f.other).map(f=>'Обратите внимание на '+ExpertReading.axes[f.tag][0]+' и '+ExpertReading.axes[f.other][0]+'.').join(' '):'Без определённого места рождения персональные транзиты не рассчитаны.';ast.querySelector('.technical-details')?.remove();if(ts){const d=document.createElement('details'),s=document.createElement('summary'),p=document.createElement('p');d.className='technical-details';s.textContent='Расчётные положения на середину периода';p.textContent=ts.planets.map(p=>p.name+': '+NatalEngine.format(p.lon)+(p.house?' · дом '+p.house:'')).join('\n');p.className='reading-live';d.append(s,p);ast.append(d)}const blocks=el.querySelectorAll('.year-chapters details');const themes=LiveReading.yearThemes(group);blocks.forEach((d,j)=>{const p=d.querySelectorAll('p');if(p.length){p[0].textContent=themes[j];for(let k=1;k<p.length;k++)p[k].textContent=''}});const overall=el.querySelector('.year-overall');if(overall)overall.textContent=group.map(c=>LiveReading.yearCard(c,c.name)).join('\n\n');});yearResult.querySelector('.year-final-text').textContent=LiveReading.yearCard(cards[12],'Что взять с собой в новый год')+' Четыре периода — четыре возможности пересмотреть свои планы.';yearResult.querySelectorAll('.year-chapters details').forEach(el=>el.open=false);yearResult.hidden=false;window.scrollTo({top:0,behavior:'smooth'})});

 const svg=app.querySelector('.spread-scene svg'); let seed=89;
 const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 for(let i=0;i<220;i++){const star=document.createElementNS('http://www.w3.org/2000/svg','circle');star.setAttribute('cx',rand()*1000);star.setAttribute('cy',rand()*1600);star.setAttribute('r',.45+rand()*1.8);star.setAttribute('fill',i%5===0?'#f5ca83':'#d9c5ff');star.setAttribute('opacity',.15+rand()*.7);svg.append(star)}
 const counter=form.querySelector('.spread-counter');
 function resizeQuestion(){const style=getComputedStyle(field), line=parseFloat(style.lineHeight), padding=parseFloat(style.paddingTop)+parseFloat(style.paddingBottom), border=parseFloat(style.borderTopWidth)+parseFloat(style.borderBottomWidth), max=6*line+padding+border;field.style.height='auto';const desired=field.scrollHeight+border;field.style.height=Math.min(max,Math.max(2*line+padding+border,desired))+'px';field.style.overflowY=desired>max+.5?'auto':'hidden';counter.textContent=field.value.length+' / 2000';}
 field.addEventListener('input',resizeQuestion);window.addEventListener('resize',()=>{if(app.classList.contains('spread-open'))resizeQuestion()});
 let timer;
 start.addEventListener('click',e=>{e.preventDefault();app.classList.add('spread-open');resizeQuestion();app.querySelector('.welcome').setAttribute('aria-labelledby','spread-question-title');clearTimeout(timer);timer=setTimeout(()=>{if(app.classList.contains('spread-open')&&!app.classList.contains('draw-active'))field.focus({preventScroll:true})},window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:2000)});
 back.addEventListener('click',()=>{clearTimeout(timer);app.classList.remove('spread-open');app.querySelector('.welcome').setAttribute('aria-labelledby','welcome-title');start.focus({preventScroll:true})});

 const drawStage=app.querySelector('.draw-stage'), drawTitle=drawStage.querySelector('.draw-title'), message=drawStage.querySelector('.draw-message'), stack=drawStage.querySelector('.shuffle-stack'), row=drawStage.querySelector('.draw-row'), interpret=drawStage.querySelector('.draw-interpret'), detail=drawStage.querySelector('.draw-detail');
 const major=['Шут','Маг','Верховная Жрица','Императрица','Император','Иерофант','Влюблённые','Колесница','Сила','Отшельник','Колесо Фортуны','Справедливость','Повешенный','Смерть','Умеренность','Дьявол','Башня','Звезда','Луна','Солнце','Высший Суд','Мир'];
 const icons=['✧','∞','☾','✿','♔','✦','♡','✷','♌','✴','☸','⚖','◇','✧','☿','♑','ϟ','★','☽','☀','✴','◎'];
 const ranks=['Туз','Двойка','Тройка','Четвёрка','Пятёрка','Шестёрка','Семёрка','Восьмёрка','Девятка','Десятка','Паж','Рыцарь','Королева','Король'];
 const suits=[['Жезлов','✦'],['Кубков','♧'],['Мечей','⚔'],['Пентаклей','✪']];
 // Only approved artwork is referenced. Keep all 78 cards in the existing unbiased draw.
 const suitKeys=['wands','cups','swords','pentacles'];
 const rankKeys=['01','02','03','04','05','06','07','08','09','10','page','knight','queen','king'];
 const unavailableArt=new Set();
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
 // Draw without replacement. A reversed card is the same physical card (same ID).
 function chooseCards(count,excluded=new Set()){
   const pool=[...new Map(deck.map(c=>[c.id,c])).values()].filter(c=>!excluded.has(c.id));
   if(!Number.isInteger(count)||count<0||pool.length<count)return [];
   return Array.from({length:count},()=>({...pool.splice(unbiasedIndex(pool.length),1)[0],reversed:unbiasedIndex(2)===1}));
 }
 let currentPlan=null,currentCards=[],readingContext=null,readingMoment=null;let generation=0;const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 // The visible packets model a tabletop riffle shuffle. Card selection remains unbiased.
 // Predecode the exact existing card back; the dealt card uses a real image, not
 // a CSS background on an element outside #app (where --tarot-back is undefined).
 const flightBack=new Image();flightBack.src='assets/tarot-back.webp';flightBack.alt='';flightBack.decoding='sync';
 const flightBackReady=typeof flightBack.decode==='function'?flightBack.decode().catch(()=>{}):Promise.resolve();
 const packetCards=Array.from({length:18},(_,i)=>{const c=document.createElement('div');c.className='shuffle-card';c.style.setProperty('--depth',i);stack.append(c);return c});
 const stackPose=(i)=>'translate('+((17-i)*.32)+'px,'+((17-i)*.48)+'px) rotate(0deg)';
 const splitPose=(i)=>{const side=i<9?-1:1,depth=i%9;return 'translate('+((side*64)+(8-depth)*.35)+'%,'+((8-depth)*.65)+'px) rotate('+(side*5)+'deg)'};
 function resetShuffle(){stack.getAnimations({subtree:true}).forEach(a=>a.cancel());stack.classList.remove('dealing','shuffle-complete');packetCards.forEach((c,i)=>{c.classList.remove('dealt-from-stack');c.style.transform=stackPose(i);c.style.zIndex=String(i)})}
 async function shuffleDeck(live){
   resetShuffle();
   if(reduced()||restoringSession)return;
   await pause(180);if(!live())return;
   const move=(el,from,to,duration,delay=0)=>el.animate([{transform:from},{transform:to}],{duration,delay,easing:'cubic-bezier(.22,.7,.28,1)',fill:'forwards'});
   let animations=packetCards.map((c,i)=>move(c,stackPose(i),splitPose(i),420));
   await pause(430);if(!live())return;
   packetCards.forEach((c,i)=>{c.style.transform=splitPose(i)});animations.forEach(a=>a.cancel());
   // Alternate individual cards from the two packets into a single staggered pile.
   const order=Array.from({length:18},(_,i)=>(i%2?9:0)+Math.floor(i/2));
   animations=order.map((i,j)=>{
     const c=packetCards[i],side=i<9?-1:1,end='translate('+((side*7)+(17-j)*.20)+'%,'+((17-j)*.45)+'px) rotate('+(side*1.1)+'deg)';
     return c.animate([{transform:splitPose(i)},{transform:'translate('+(side*24)+'%,-6%) rotate('+(side*2)+'deg)',offset:.55},{transform:end}],{duration:280,delay:j*47,easing:'cubic-bezier(.2,.65,.3,1)',fill:'forwards'});
   });
   // Set stacking order to match the interleaving sequence, not the original packets.
   order.forEach((i,j)=>packetCards[i].style.zIndex=String(j));
   await pause(1100);if(!live())return;
   const gather=order.map((i,j)=>{const c=packetCards[i],from=getComputedStyle(c).transform;c.style.transform=stackPose(j);return move(c,from,stackPose(j),260)});
   animations.forEach(a=>a.cancel());await pause(270);if(!live())return;gather.forEach(a=>a.cancel());
 }
 resetShuffle();
 function resetDraw(){generation++;document.querySelectorAll('.table-flight').forEach(el=>el.remove());preparedCards=null;app.classList.remove('draw-active','reading-active');resetThread();row.replaceChildren();row.hidden=true;stack.hidden=false;resetShuffle();interpret.hidden=true;message.textContent='';if(detail.open)detail.close()}
 detail.querySelector('button').addEventListener('click',()=>detail.close());
 back.addEventListener('click',resetDraw);
  // One reading thread: the original spread stays on the table; seven follow-ups append below.
  const FOLLOWUP_LIMIT=7;
  const panel=drawStage.querySelector('.reading-panel');
  let thread=[],threadActions=null;
  const node=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt)e.textContent=txt;return e};
  const sentence=s=>{s=String(s||'').trim();return s?s[0].toUpperCase()+s.slice(1).replace(/[.]+$/,'')+'.':''};
  const cardName=c=>c.name+(c.reversed?' (перевёрнутая)':'');
  const suit=c=>c.id.split('-')[0];
  const suitThemes={cups:'чувства и эмоциональная близость',wands:'инициатива и развитие',swords:'ясность, мысли и решения',pentacles:'реальные ресурсы и устойчивость',major:'значимые внутренние перемены'};
  const appendParagraphs=(parent,content)=>{for(const t of content.filter(Boolean))parent.append(node('p','',t));};
  function block(title,cls=''){const e=node('section','thread-block '+cls);e.append(node('h3','thread-heading',title));return e}
  function resetThread(){thread=[];threadActions=null;panel.hidden=true;panel.replaceChildren();if(followDialog.open)followDialog.close();app.classList.remove('inline-read')}
  const followDialog=node('dialog','thread-dialog');followDialog.setAttribute('aria-labelledby','thread-dialog-title');
  const closeFollow=node('button','thread-close','×');closeFollow.type='button';closeFollow.setAttribute('aria-label','Закрыть');closeFollow.onclick=()=>followDialog.close();
  const followForm=node('form','thread-form'), followTitle=node('h2','','Продолжим расклад?');followTitle.id='thread-dialog-title';
  const followLabel=node('label','','Задай уточняющий вопрос');followLabel.htmlFor='thread-question';
  const followInput=node('textarea','thread-question-input');followInput.id='thread-question';followInput.required=true;followInput.maxLength=2000;followInput.rows=4;followInput.placeholder='Что ещё тебе хочется понять?';
  const followCounter=node('p','thread-count'),followSubmit=node('button','thread-gold','Продолжить расклад →');followSubmit.type='submit';
  followForm.append(followTitle,followLabel,followInput,followCounter,followSubmit);
  followDialog.append(closeFollow,followForm);app.append(followDialog);
  followDialog.addEventListener('click',e=>{if(e.target===followDialog)followDialog.close()});
  function newReading(){
    const birth={};
    for(const key of ['name','date','city','time','unknown','location','chart'])if(guided&&Object.hasOwn(guided,key))birth[key]=guided[key];
    resetDraw();clearTimeout(timer);field.value='';resizeQuestion();
    guided={...birth,repeat:true};if(!guide.open)guide.showModal();
    renderGuide(10);window.scrollTo({top:0,behavior:'smooth'});
  }
  function actions(){
    threadActions?.remove();threadActions=node('div','thread-actions');
    const left=FOLLOWUP_LIMIT-(thread.length-1);
    const counter=node('p','thread-count',left>0?'Осталось уточнений: '+left+' из '+FOLLOWUP_LIMIT:'Все '+FOLLOWUP_LIMIT+' уточнений завершены. Твой расклад целиком остаётся выше.');
    threadActions.append(counter);
    if(left>0){const next=node('button','thread-gold','Продолжить расклад →');next.type='button';next.onclick=()=>{followInput.value='';followCounter.textContent='Уточнение '+thread.length+' из '+FOLLOWUP_LIMIT;followDialog.showModal();followInput.focus()};threadActions.append(next)}
    const fresh=node('button',left>0?'thread-secondary':'thread-gold','Сделать новый расклад');fresh.type='button';fresh.onclick=newReading;threadActions.append(fresh);threadActions.append(homeButton('thread-secondary thread-home'));
    threadActions.append(node('p','thread-footnote','Расклад — символический способ взглянуть на ситуацию, не гарантия событий. Важные решения принимай с опорой на факты и, при необходимости, помощь специалистов.'));
    panel.append(threadActions);
  }
  function followPlan(raw){
    const base=AdaptiveSpread.analyze(raw),combined=AdaptiveSpread.analyze(thread.map(r=>r.plan.raw).join(' · ')+' · '+raw);
    const theme=base.id==='general'?thread.at(-1).plan.theme:base.theme;
    const finalTheme=theme||combined.theme||'self';
    return {...base,id:'thread-followup',title:'Продолжение расклада',raw,question:raw,theme:finalTheme,roles:['Суть уточнения','Что важно понять','Возможное направление'].map(label=>({label,theme:finalTheme}))};
  }
  function drawFollowCards(){
    // Rebuild the remaining deck from the original spread and every saved
    // follow-up, including cards that have been dealt but not opened yet.
    // Reload restores these IDs; starting a new spread resets both histories.
    const used=new Set(currentCards.map(c=>c.id));
    for(const round of thread)for(const card of round.cards)used.add(card.id);
    return chooseCards(3,used);
  }
  function resultFor(round){return AdaptiveSpread.read(round.plan,round.cards,readingContext,readingMoment||new Date())}
  const sensitive=raw=>/здоров|болезн|беремен|лечен|диагноз|смерт|лекарств|суицид|убийств/i.test(raw);
  function connections(round,prior){
    const older=prior.flatMap((r,i)=>r.cards.map((c,j)=>({c,item:r.result.items[j],round:i,role:r.plan.roles[j].label})));
    const main=round.cards[0],last=round.cards.at(-1),first=prior[0],recent=prior.at(-1);
    const shared=older.filter(o=>round.cards.some(c=>suit(c)===suit(o.c)));
    const match=shared.at(-1)||older.at(-1);
    const newMatch=round.cards.find(c=>suit(c)===suit(match.c))||main;
    const newItem=round.result.items[round.cards.indexOf(newMatch)];
    const orientation=match.c.reversed===newMatch.reversed?'Эти темы можно рассматривать вместе.':'Разная ориентация карт предлагает проверить, где привычный сценарий может измениться.';
    const links=[
      'Исходный вопрос «'+first.plan.raw+'» задал направление всего расклада. '+cardName(first.cards[0])+' в первой позиции связана с темой: '+first.result.items[0].core+'. Теперь уточнение «'+round.plan.raw+'» позволяет посмотреть на неё с другой стороны.',
      'В предыдущих картах '+cardName(match.c)+' ('+match.role.toLowerCase()+') обозначает '+match.item.core+'. '+cardName(newMatch)+' добавляет новый акцент: '+newItem.core+'. '+orientation,
      shared.length?'Повторяется символическая линия: '+suitThemes[suit(newMatch)]+'. Это повод сопоставить новые обстоятельства с тем, что уже стало заметным, а не считать новый расклад отдельным предсказанием.':'В новых картах появился иной смысловой акцент: '+suitThemes[suit(main)]+'. Он не отменяет предыдущие карты: предлагается исследовать другую сторону того же вопроса.',
      'Последний вывод предыдущего разбора опирался на '+cardName(recent.cards.at(-1))+': '+recent.result.items.at(-1).core+'. Сейчас '+cardName(last)+' открывает возможное направление — '+round.result.items.at(-1).core+'. Сравни эти две идеи с тем, что происходит в действительности.'
    ];
    if(prior.length>1){
      const counts={};for(const o of older)counts[suit(o.c)]=(counts[suit(o.c)]||0)+1;
      const dominant=Object.entries(counts).sort((a,b)=>b[1]-a[1])[0][0];
      links.push('Во всей цепочке из '+prior.length+' предыдущих разборов чаще всего звучит тема «'+suitThemes[dominant]+'». Учитывай её вместе с новой трактовкой, сохраняя различие между наблюдаемыми фактами и символическими гипотезами.');
    }
    return links;
  }
  function buildReading(round,prior){
    const result=round.result=resultFor(round), wrap=node('section','thread-reading');
    if(!prior.length){wrap.append(node('h2','thread-chapter-title','Послание твоих карт'));const head=node('header','thread-question');head.append(node('span','thread-eyebrow','Твой вопрос'),node('p','',round.plan.raw));wrap.append(head);}
    const main=block('Главное послание','thread-main');
    const paras=result.summary.split(/\n\s*\n/).filter(Boolean);
    const items=result.items, first=items[0], last=items.at(-1);
    if(!sensitive(round.plan.raw)){
      if(prior.length){
        paras.unshift('Это продолжение твоего вопроса, а не новая история. '+cardName(round.cards[0])+' выводит на первый план '+first.core+'. Центральная карта '+cardName(round.cards[1])+' предлагает присмотреться к теме: '+items[1].core+'.');
        paras.push('Возможное направление связано с '+cardName(round.cards.at(-1))+': '+last.core+'. '+sentence(last.text)+' Не воспринимай это как обещание конкретного события — важнее понять, какие варианты доступны тебе сейчас.');
        paras.push(connections(round,prior)[1]);
      }else{
        paras.push('В начале расклада '+cardName(round.cards[0])+' указывает на символическую тему: '+first.core+'. В финале '+cardName(round.cards.at(-1))+' подчёркивает '+last.core+'. Их стоит читать вместе, сопоставляя то, с чего начинается ситуация, с возможным направлением её развития.');
        if(items.length>2){const focus=items[Math.floor(items.length/2)];paras.push('Особое внимание стоит уделить середине расклада: '+sentence(focus.text)+' Здесь важна тема «'+focus.core+'». '+sentence(focus.tip));}
      }
    }
    appendParagraphs(main,paras);wrap.append(main);
    if(!sensitive(round.plan.raw)){
      const detailBlock=block('Что говорят карты','thread-card-details');
      for(const [i,c] of round.cards.entries()){
        const item=items[i],itemRow=node('article','thread-card-detail'),art=node('div','thread-thumb'+(c.reversed?' reversed':''));
        renderCardArt(art,c);const words=node('div','thread-card-copy');words.append(node('span','thread-eyebrow',(i+1)+'. '+round.plan.roles[i].label),node('h4','',cardName(c)),node('p','',sentence(item.text)+' Символическая тема: '+item.core+'. '+sentence(item.tip)));
        itemRow.append(art,words);detailBlock.append(itemRow);
      }wrap.append(detailBlock);
      if(prior.length){const linked=block('Связь с предыдущим раскладом','thread-links');appendParagraphs(linked,connections(round,prior).filter((_,i)=>i!==1));wrap.append(linked)}
      const step=block('Твой следующий шаг','thread-step');appendParagraphs(step,[sentence(last.tip),'Проверь, как этот совет соотносится с реальными обстоятельствами. Выбери один посильный шаг, который находится в твоей власти.']);wrap.append(step);
    }return wrap;
  }
  function appendFollowRound(round,restore=false){
    threadActions?.remove();threadActions=null;
    const prior=thread.slice(0,-1), container=node('section','thread-round'), heading=node('h2','thread-round-title','Продолжение расклада'), count=node('p','thread-count','Уточнение '+prior.length+' из '+FOLLOWUP_LIMIT);
    const question=node('p','thread-round-question','«'+round.plan.raw+'»'), intro=node('p','thread-reveal-status','Коснись каждой карты, чтобы открыть её.');intro.setAttribute('aria-live','polite');
    const grid=node('div','thread-card-grid');container.append(count,heading,node('p','thread-question-label','Уточняющий вопрос'),question,intro,grid);panel.append(container);
    let completed=false;
    const finish=()=>{if(completed||round.revealed.length!==3||!container.isConnected)return;completed=true;intro.textContent='Все карты открыты.';container.append(buildReading(round,prior));actions();checkpoint()};
    round.cards.forEach((c,i)=>{
      const b=node('button','thread-card'+(round.revealed.includes(i)?' open':''));b.type='button';b.setAttribute('aria-label',round.revealed.includes(i)?cardName(c):'Открыть карту '+(i+1));
      const flip=node('span','thread-flip'), backFace=node('span','thread-card-back'), face=node('span','thread-card-front'+(c.reversed?' reversed':''));renderCardArt(face,c);flip.append(backFace,face);
      const name=node('span','thread-card-name',round.revealed.includes(i)?cardName(c):''),pos=node('span','thread-card-role',round.plan.roles[i].label);b.append(flip,name,pos);grid.append(b);
      b.onclick=()=>{if(round.revealed.includes(i))return;round.revealed.push(i);b.classList.add('open');if(!reduced()){b.classList.add('flipping');setTimeout(()=>b.classList.remove('flipping'),560)}b.setAttribute('aria-label',cardName(c));name.textContent=cardName(c);intro.textContent='Открыто '+round.revealed.length+' из 3 карт';checkpoint();if(round.revealed.length===3)setTimeout(finish,reduced()?0:580)};
    });
    if(round.revealed.length===3)finish();
    if(!restore)container.scrollIntoView({behavior:reduced()?'auto':'smooth',block:'start'});
  }
  followForm.addEventListener('submit',e=>{e.preventDefault();const raw=followInput.value.trim();if(!raw||thread.length===0||thread.length-1>=FOLLOWUP_LIMIT||!thread.at(-1).result)return;const round={plan:followPlan(raw),cards:drawFollowCards(),revealed:[]};if(round.cards.length!==3||round.cards.some(c=>!c.id)){followCounter.textContent='В этой колоде недостаточно свободных карт. Начни новый расклад.';return}thread.push(round);followDialog.close();appendFollowRound(round);checkpoint()});
  function showReading(){
    if(!panel.hidden||!currentPlan||!currentCards.length)return;
    interpret.hidden=true;app.classList.add('inline-read');panel.classList.add('inline-thread');panel.replaceChildren();panel.hidden=false;
    thread=[{plan:currentPlan,cards:currentCards,revealed:currentCards.map((_,i)=>i)}];panel.append(buildReading(thread[0],[]));actions();
    if(restoringSession&&Array.isArray(restoredPayload?.thread)){
      for(const saved of restoredPayload.thread.slice(0,FOLLOWUP_LIMIT)){
        if(!saved.plan?.raw||!Array.isArray(saved.plan.roles)||saved.plan.roles.length!==3||!thread.at(-1).result)break;
        const cards=restoreCards(saved.cards,3);if(!cards)break;const round={plan:saved.plan,cards,revealed:[...new Set((saved.revealed||[]).filter(i=>Number.isInteger(i)&&i>=0&&i<3))]};thread.push(round);appendFollowRound(round,true);
      }
    }checkpoint();
  }
  interpret.addEventListener('click',showReading);

 async function draw(){const run=++generation;currentPlan=AdaptiveSpread.analyze(field.value.trim());if(!restoringSession&&guided){const theme=guided.repeat&&guided.category!==5?(themes[guided.category]||guided.plan.theme):(guided.plan.theme||themes[guided.category]);currentPlan={...currentPlan,id:'general',title:'Твой расклад',raw:guided.previous?'Предыдущий вопрос: '+guided.previous+'; уточнение: '+guided.raw:guided.raw,question:guided.question,theme,roles:['Суть ситуации','Что важно увидеть','Что может помочь','На что обратить внимание','Возможное направление'].map(label=>({label,theme}))}}else if(restoringSession&&restoredPayload?.plan)currentPlan=restoredPayload.plan;const cards=restoringSession?restoreCards(restoredPayload?.cards,currentPlan.roles.length):(preparedCards&&preparedCards.length===currentPlan.roles.length?preparedCards:chooseCards(currentPlan.roles.length));preparedCards=null;if(!cards)return;currentCards=cards;readingMoment=restoringSession?new Date(restoredPayload.moment):new Date();readingContext=restoringSession?restoredPayload.context:guided?(guided.chart||null):ExpertReading.profile();app.classList.add('draw-active');drawTitle.textContent=currentPlan.title;row.replaceChildren();row.dataset.scheme=currentPlan.id;const geometry=spreadGeometry(currentPlan.id,cards.length);row.style.setProperty('--spread-cols',geometry.cols);row.hidden=true;stack.hidden=false;stack.classList.remove('dealing');interpret.hidden=true;const live=()=>run===generation;
 message.textContent='Перемешиваю колоду…';
 await shuffleDeck(live);if(!live())return;
 if(!restoringSession&&!reduced()){await flightBackReady;if(!live())return;}
 message.textContent='Раскладываю карты…';
 // Reserve the entire spread before dealing, keeping the table and destinations still.
 row.hidden=false;
 for(const [index,item] of cards.entries()){const card=document.createElement('button');card.type='button';card.className='draw-card'+(item.reversed?' is-reversed':'');card.setAttribute('aria-label',item.name+(item.reversed?', перевёрнутая':''));card.disabled=true;const inner=document.createElement('span');inner.className='draw-card-inner';const backFace=document.createElement('span');backFace.className='draw-card-back';const face=document.createElement('span');face.className='draw-card-face';renderCardArt(face,item,'draw-card-symbol');inner.append(backFace,face);const name=document.createElement('span');name.className='draw-card-name';name.textContent=item.name+(item.reversed?' ↧':'');const position=document.createElement('span');position.className='draw-position';position.textContent=(index+1)+'. '+currentPlan.roles[index].label;card.append(inner,name,position);const xy=geometry.points[index];card.style.gridColumn=xy[0]+' / span 2';card.style.gridRow=String(xy[1]);row.append(card);card.addEventListener('click',()=>{detail.querySelector('h3').textContent=item.name+(item.reversed?' — перевёрнутая':'');renderCardArt(detail.querySelector('.draw-detail-art'),item);detail.querySelector('.draw-detail-art').style.transform=item.reversed?'rotate(180deg)':'none';detail.showModal()})}
 const deckBefore=stack.getBoundingClientRect();stack.classList.add('dealing');
 const deckAfter=stack.getBoundingClientRect();
 if(!restoringSession&&!reduced()){
   const dx=deckBefore.left+deckBefore.width/2-deckAfter.left-deckAfter.width/2,dy=deckBefore.top+deckBefore.height/2-deckAfter.top-deckAfter.height/2;
   const movement=stack.animate([{transform:'translate(-50%,-50%) translate('+dx+'px,'+dy+'px) scale('+(deckBefore.width/deckAfter.width)+')'},{transform:'translate(-50%,-50%) scale(1)'}],{duration:380,easing:'cubic-bezier(.22,.7,.25,1)'});
   await pause(390);movement.cancel();if(!live())return;
 }
 for(const [index,card] of [...row.children].entries()){
   const destination=card.querySelector('.draw-card-inner').getBoundingClientRect();
   const top=[...packetCards].filter(c=>!c.classList.contains('dealt-from-stack')).sort((a,b)=>Number(b.style.zIndex)-Number(a.style.zIndex))[0];
   const origin=top?.getBoundingClientRect()||stack.getBoundingClientRect();
   if(!restoringSession&&!reduced()){
     // Move only the ruby-backed physical card; labels stay attached to their table slots.
     const flight=flightBack.cloneNode(false);flight.className='table-flight';flight.alt='';flight.setAttribute('aria-hidden','true');
     Object.assign(flight.style,{left:origin.left+'px',top:origin.top+'px',width:origin.width+'px',height:origin.height+'px'});
     flight.style.left=(origin.left+window.scrollX)+'px';flight.style.top=(origin.top+window.scrollY)+'px';document.body.append(flight);top?.classList.add('dealt-from-stack');
     const dx=destination.left-origin.left,dy=destination.top-origin.top,sx=destination.width/origin.width,sy=destination.height/origin.height;
     flight.animate([{transform:'translate(0,0) scale(1)'},{transform:'translate('+dx*.58+'px,'+(dy*.58-12)+'px) rotate('+((index%2?1:-1)*3)+'deg) scale('+((1+sx)/2)+','+((1+sy)/2)+')',offset:.57},{transform:'translate('+dx+'px,'+dy+'px) scale('+sx+','+sy+')'}],{duration:480,easing:'cubic-bezier(.22,.65,.23,1)',fill:'forwards'});
     await pause(485);flight.remove();if(!live())return;
   }else top?.classList.add('dealt-from-stack');
   card.classList.add('dealt');
   if(!restoringSession&&!reduced())await pause(55);
   if(!live())return;
 }
 if(!live())return;stack.hidden=true;resetShuffle();
 for(const [i,card] of [...row.children].entries()){card.disabled=false;if(restoringSession&&(restoredPayload?.phase==='reading'||restoredPayload?.revealed?.includes(i))){card.classList.add('revealed');continue}card.setAttribute('aria-label','Открыть карту '+(i+1));card.addEventListener('click',event=>{if(card.classList.contains('revealed'))return;event.stopImmediatePropagation();card.classList.add('revealing','revealed');card.disabled=true;const show=()=>{card.classList.remove('revealing');card.disabled=false;card.setAttribute('aria-label',cards[i].name+(cards[i].reversed?', перевёрнутая':''));const opened=row.querySelectorAll('.revealed:not(.revealing)').length;message.textContent=opened===cards.length?'Все карты открыты. Давай внимательно разберём их послание.':'Открыто '+opened+' из '+cards.length+' карт';checkpoint();if(opened===cards.length)setTimeout(()=>{if(run===generation)showReading()},reduced()?0:360)};if(reduced())show();else setTimeout(()=>{if(run===generation)show()},790)},true)}
 drawTitle.textContent=currentPlan.title;message.textContent=row.querySelectorAll('.revealed').length===cards.length?'Все карты открыты. Давай разберём их послание.':'Коснись карты, чтобы открыть её.';interpret.hidden=true;if(row.querySelectorAll('.revealed').length===cards.length)showReading();
 }
 let guided=null,guideStep=0,guideRun=0,preparedCards=null;const artCache=new Map();
 const guide=document.createElement('dialog');guide.className='guided-reading';guide.setAttribute('aria-label','Твой персональный расклад');app.append(guide);
 // Full-width, scrollable mobile artwork canvas keeps original 1:2 proportions.
 const mobileGuide=matchMedia('(max-width:600px)');
 const artSteps=new Set(['0','1','6','7','4','8','9','3']);
 const guideBackgrounds=new Map();
 function warmGuideBackgrounds(numbers){if(!mobileGuide.matches)return;for(const n of numbers){if(guideBackgrounds.has(n))continue;const img=new Image();img.decoding='async';img.onerror=()=>guideBackgrounds.delete(n);guideBackgrounds.set(n,img);img.src='assets/guided/'+n+'.webp';}}
 const warmInitial=()=>warmGuideBackgrounds([1,2]);
 if('requestIdleCallback' in window)window.requestIdleCallback(warmInitial,{timeout:1500});else window.addEventListener('load',warmInitial,{once:true});
 function syncGuideCanvas(){
   const existing=guide.querySelector(':scope > .guide-canvas');
   if(!mobileGuide.matches||!artSteps.has(guide.dataset.screen)){
     if(existing)existing.replaceWith(...existing.childNodes);
     return;
   }
   if(existing){existing.dataset.screen=guide.dataset.screen;for(const node of [...guide.childNodes])if(node!==existing)existing.append(node);return;}
   const canvas=document.createElement('div');canvas.className='guide-canvas';canvas.dataset.screen=guide.dataset.screen;
   canvas.append(...guide.childNodes);guide.append(canvas);guide.scrollTop=0;
 }
 new MutationObserver(syncGuideCanvas).observe(guide,{childList:true});
 mobileGuide.addEventListener('change',syncGuideCanvas);

 const categories=[['♡','Отношения',''],['◇','Карьера и финансы',''],['✧','Развитие и самореализация',''],['☾','Состояние и ресурсы',''],['✺','Жизненный выбор',''],['✦','Другое (свой вопрос)','']];
 const themes=['relationship','work','self','self','self','self'];
 function element(tag,txt){const el=document.createElement(tag);if(txt)el.textContent=txt;return el}
 function button(txt,fn){const b=element('button',txt);b.type='button';b.className='spread-submit';b.addEventListener('click',fn);return b}
 function returnToMain(){guideRun++;clearTimeout(timer);if(guide.open)guide.close();back.click();guided=null;field.value='';resizeQuestion();checkpoint();window.scrollTo({top:0,behavior:'instant'});}
 function homeButton(cls){const b=button('Вернуться на главный экран',returnToMain);b.className=cls;b.setAttribute('aria-label','Вернуться на главный экран');return b;}
 function screen(step,title,copy){guide.replaceChildren();guide.dataset.screen=String(step);const previous={0:null,1:0,2:1,3:4,4:7,5:guided?.repeat?11:3,6:1,7:1,8:4,9:4,10:null,11:10}[step];const backBtn=button('←',()=>{if(previous===null){returnToMain();return}renderGuide(previous)});backBtn.className='guided-back';backBtn.setAttribute('aria-label','Назад');const head=element('div');head.className='guide-progress-head';const label=element('span','ТВОЙ РАСКЛАД');const total=guided?.repeat?3:9;const position=(guided?.repeat?{10:1,11:2,5:3}:{0:1,1:2,6:3,7:4,4:5,8:6,9:7,3:8,5:9})[step]||1;const number=element('span',position+' из '+total);head.append(label,number);const progress=element('div');progress.className='guide-progress';const fill=element('i');fill.style.width=(position/total*100)+'%';progress.append(fill);guide.append(backBtn,homeButton('guided-home'),head,progress,element('h2',title),element('p',copy));}
function emblem(){const e=element('div');e.className='guide-emblem';const star=element('span','✧');e.append(star);return e}
function loadingRows(step,title,copy,labels,run,onDone,work){screen(step,title,copy);guide.querySelector('.guided-back').remove();guide.querySelector('h2').before(emblem());const list=element('div');list.className='guide-checklist';list.setAttribute('aria-live','polite');guide.append(list);const rows=labels.map(t=>{const r=element('div');r.className='guide-check';r.append(element('i'),element('span',t));list.append(r);return r});(async()=>{const pending=work?work():Promise.resolve(true);let ready=true;const rowDelay=900;for(let i=0;i<rows.length;i++){if(run!==guideRun||!guide.open)return;rows[i].classList.add('active');await pause(rowDelay);if(i===rows.length-1)ready=await pending;if(run!==guideRun||!guide.open)return;rows[i].classList.remove('active');if(ready){rows[i].classList.add('done');rows[i].firstChild.textContent='✓'}}await pause(300);if(run!==guideRun||!guide.open)return;if(ready){onDone()}else{const error=element('p','Карты пока не загрузились. Проверь соединение и попробуй ещё раз.');error.setAttribute('role','alert');guide.append(error,button('Повторить загрузку',()=>renderGuide(step)))}})()}
function loadArt(item){if(!item.art)return Promise.resolve(false);if(artCache.has(item.id))return artCache.get(item.id);const task=new Promise(resolve=>{const img=new Image();img.decoding='async';img.fetchPriority='high';let finished=false;const finish=ok=>{if(finished)return;finished=true;clearTimeout(timer);resolve(ok);if(!ok)artCache.delete(item.id)};const timer=setTimeout(()=>finish(false),12000);img.onload=()=>{if(img.decode)img.decode().then(()=>finish(true),()=>finish(img.naturalWidth>0));else finish(true)};img.onerror=()=>finish(false);img.src=item.art});artCache.set(item.id,task);return task}
function matrixBirthCard(date){if(!/^\d{4}-\d{2}-\d{2}$/.test(date||''))return null;const [y,m,d]=date.split('-').map(Number);const sum=n=>String(n).split('').reduce((a,b)=>a+Number(b),0);const reduce=n=>{while(n>22)n=sum(n);return n||22};const A=reduce(d),B=reduce(m),C=reduce(sum(y)),D=reduce(A+B+C),center=reduce(A+B+C+D);const index=({8:11,11:8,22:0})[center]??center;return {center,item:deck[index]};}
async function prepareArt(){if(!preparedCards)preparedCards=chooseCards(5);const birth=matrixBirthCard(guided?.date);const images=birth?[...preparedCards,birth.item]:preparedCards;const results=await Promise.all(images.map(loadArt));return results.every(Boolean)}
function prepareDraw(){return prepareArt()}

function storyResponse(g){
 const q=String(g.raw||g.question||'').toLowerCase().replace(/ё/g,'е');
 const variants=[
 [/не пиш|не отвеч|игнор|молчит|пропал|перестал.*общ/, 'Когда контакт становится тише','Неопределённость в общении может заставлять искать объяснение каждому молчанию. Но догадки не равны чувствам другого человека.','Посмотрим, что помогает прояснить дистанцию и сохранить собственные границы.'],
 [/бывш|вернется|возвращ|примир|сошлись/, 'Связь с прошлым','Когда речь идёт о возвращении человека, важно учитывать не только воспоминания, но и причины, по которым отношения изменились.','Исследуем, что может помочь понять перспективу контакта и не повторять старый сценарий.'],
 [/расстав|развод|разрыв|отпустить|разошл/, 'Между прошлым и будущим','Завершение отношений не обязательно означает мгновенную готовность двигаться дальше. Здесь важно дать место переживаниям и собственным потребностям.','Разберём, что удерживает связь и где можно найти опору для нового этапа.'],
 [/свидан|встреч|увиж|встретим/, 'Встреча и её возможности','Предстоящая встреча может вызывать и интерес, и неопределённость. Не обязательно заранее предугадывать каждый её момент.','Посмотрим на степень открытости, ожидания и то, что поможет почувствовать себя естественно.'],
 [/измен|предал|обман|ревн/, 'Вопрос доверия','Когда в отношениях возникает вопрос доверия, особенно важно отделить известные факты от догадок и понять, что для тебя неприемлемо.','Сосредоточимся на границах, ясности и возможностях честного разговора.'],
 [/люб|чувств|отношен|партнер|парень|мужчин|девуш/, 'Что происходит между вами','В этой истории важно не только возможное развитие связи, но и то, насколько она отвечает твоим собственным желаниям.','Рассмотрим взаимность, расхождение ожиданий и доступные тебе способы прояснить ситуацию.'],
 [/долг|кредит|ипотек|не хватает/, 'Финансовая опора','Когда деньги связаны с обязательствами, неопределённость может ощущаться особенно остро. Полезно отделить то, что требует решения сейчас, от более дальних возможностей.','В центре расклада — ресурсы, ограничения и направления, которые стоит проверить на практике.'],
 [/заработ|зарабат|доход|зарплат|денег|деньг|финанс|прибыл/, 'Точка финансового роста','Твой запрос касается финансовой стороны жизни. Здесь важен не только желаемый доход, но и то, какие навыки, возможности и решения могут приблизить к нему.','Посмотрим, что уже есть в твоих руках, что тормозит движение и какой следующий шаг имеет смысл проверить.'],
 [/бизнес|предприним|проект|клиент|свое дело/, 'Потенциал твоего дела','Развитие проекта часто требует одновременно смелости и ясности: куда направить усилия, что даёт отдачу, а что забирает ресурсы.','Рассмотрим возможности роста, узкие места и то, что важно проверить перед следующим шагом.'],
 [/уволь|сменить работ|собесед|новая работ/, 'На пороге перемен','Вопрос о смене работы — это не только новый вариант, но и то, что важно сохранить: устойчивость, интерес и пространство для развития.','Разберём, что стоит оценить в привычном и новом направлении.'],
 [/работ|карьер|началь|коллег|професс/, 'Твой профессиональный путь','В рабочих вопросах полезно различать то, что зависит от тебя, и условия, которые задают другие люди.','Посмотрим на сильные стороны, препятствия и возможности проявить себя.'],
 [/переезд|переех|уехать|эмиграц|сменить город/, 'Движение к новому','Перемена места может быть одновременно мечтой и серьёзным решением. Важно понимать, что привлекает в новом пути и что остаётся позади.','Исследуем ресурсы, сомнения и условия, которые стоит прояснить заранее.'],
 [/стоит ли|выбрать|выбор|что лучше|решени| или /, 'Внутренний компас','Перед выбором редко бывает достаточно одного простого «да» или «нет». Важно увидеть, что каждый вариант даёт и какой ценой.','Сравним возможные направления, твои потребности и то, что поможет принять собственное решение.'],
 [/устал|выгор|апати|мотивац|нет сил/, 'Вернуться к себе','Если сил не хватает, ещё больше требований к себе не всегда помогает. Можно сначала понять, что истощает и что действительно восстанавливает.','Сосредоточимся на доступной опоре, источниках напряжения и мягком следующем шаге.'],
 [/предназнач|призван|талант|самореализ|смысл/, 'Найти своё направление','Поиск своего пути — это не обязательно одно идеальное предназначение. Можно заметить, какие занятия дают ощущение интереса и смысла.','Посмотрим на способности, внутренние ограничения и направление, которое можно исследовать в реальности.'],
 [/семь|родител|мама|папа|ребен|сестр|брат/, 'Связь с близкими','Семейные отношения могут объединять любовь, привычные роли и ожидания. При этом у каждого остаются собственные потребности.','Исследуем повторяющиеся ситуации, личные границы и возможности для диалога.'],
 [/друг|подруг|дружб|приятел/, 'Круг доверия','В дружбе важно, чтобы внимание, уважение и поддержка были взаимными, а не превращались в обязательство.','Посмотрим, как складывается контакт и что помогает установить ясные границы.'],
 [/тревог|страх|сомнен|пережив/, 'Когда не хватает ясности','Неопределённость иногда делает догадки громче фактов. Можно дать себе время увидеть, что известно, а что пока остаётся открытым.','Разберём, на что можно опереться и какой посильный шаг поможет обрести больше ясности.']
 ];
 if(g.plan?.id==='mixed'&&g.plan.topics?.length>1)return ['Когда всё переплетается','В твоём запросе пересекаются несколько важных тем: '+g.plan.topics.join(', ')+'. Не обязательно решать всё одновременно.','Посмотрим, какая трудность требует внимания первой, где есть доступная опора и что можно разделить на небольшие шаги.'];
 const matched=variants.find(([pattern])=>pattern.test(q));
 const fallback={relationship:['Что важно в этой связи','В отношениях полезно не терять из виду собственные потребности и реальные поступки другого человека.','Рассмотрим ожидания, текущую динамику и следующий шаг.'],work:['Твоё направление','В твоём запросе важно отделить имеющиеся ресурсы от внешних обстоятельств.','Посмотрим на возможности и на то, что поможет двигаться дальше.'],money:['Материальная опора','В финансовой ситуации есть то, что можно оценить и проверить уже сейчас.','Посмотрим на ресурсы, препятствия и возможные направления.'],self:['В поиске ясности','Твой вопрос стоит рассмотреть без спешки, отделяя желания от обстоятельств.','Посмотрим, что требует внимания и что может стать опорой.']};
 return matched?matched.slice(1):fallback[g.plan?.id==='general'?(themes[g.category]||g.plan?.theme):g.plan?.theme]||fallback.self;
}
 function input(type,placeholder,value=''){const e=element(type==='textarea'?'textarea':'input');if(type!=='textarea')e.type=type;e.placeholder=placeholder;e.setAttribute('aria-label',placeholder);e.value=value;return e}
 function renderGuide(step){guideStep=step;const run=++guideRun;checkpoint();warmGuideBackgrounds(({0:[1,2],1:[2,3,4],6:[3,4,5],7:[4,5,8],4:[5,6,7,8],8:[6,7,8],9:[7,8],3:[8]})[step]||[]);
 if(step===10){
   screen(10,'О чём спросим карты?','Выбери тему нового расклада.');
   const grid=element('div');grid.className='guided-grid';
   categories.forEach(([icon,title,sub],i)=>{const b=button('',()=>{guided.category=i;renderGuide(11)});b.className='guided-choice';b.append(element('b',icon),element('strong',title),element('small',sub));grid.append(b)});guide.append(grid);return;
 }
 if(step===11){
   screen(11,'Задай новый вопрос','Тема: '+(categories[guided.category]?.[1]||'Твой вопрос')+'.');
   const q=input('textarea','Твой вопрос…',guided.raw||'');q.maxLength=2000;q.rows=5;q.required=true;
   q.addEventListener('input',()=>{guided.raw=q.value;checkpoint()});
   guide.append(q,button('Сделать расклад',()=>{const raw=q.value.trim();if(!raw){q.focus();return}guided.raw=raw;guided.question=raw;guided.plan=AdaptiveSpread.analyze(raw);renderGuide(5)}));
   if(!mobileGuide.matches)q.focus();return;
 }
 if(step===0){screen(0,'О чём спросим карты?','Выбери то, что сейчас для тебя важно.');const grid=element('div');grid.className='guided-grid';categories.forEach(([icon,title,sub],i)=>{const b=button('',()=>{guided.category=i;renderGuide(1)});b.className='guided-choice';b.append(element('b',icon),element('strong',title),element('small',sub));grid.append(b)});guide.append(grid)}
 if(step===1){screen(1,'Расскажи, что тебя беспокоит','Опиши ситуацию своими словами. Не обязательно формулировать точный вопрос.');const q=input('textarea','Твоя история…',guided.raw||'');q.maxLength=2000;q.rows=5;q.addEventListener('input',()=>{guided.raw=q.value;checkpoint()});guide.append(q,button('Продолжить',()=>{if(!q.value.trim()){q.focus();return}guided.raw=q.value.trim();guided.plan=AdaptiveSpread.analyze(guided.raw);guided.question=guided.plan.question;renderGuide(guided.chart?3:6)}));if(!mobileGuide.matches)q.focus()}
 if(step===2){screen(2,'Давай разберёмся вместе','Спасибо, что делишься своей историей. Предлагаю сосредоточиться на этом вопросе:');const q=input('textarea','Вопрос для карт',guided.question);q.rows=3;q.maxLength=2000;q.addEventListener('input',()=>{guided.question=q.value;checkpoint()});guide.append(element('small','Тема: '+(guided.plan.topics.join(', ')||(categories[guided.category]?.[1]||'Твой вопрос'))),q,button('Да, именно так',()=>{if(!q.value.trim()){q.focus();return}guided.question=q.value.trim();if(guided.chart)renderGuide(3);else renderGuide(6)}))}
 if(step===6){loadingRows(6,'Вникаю в твою историю','Пусть этот момент будет только твоим.',['Знакомлюсь с твоим запросом','Выделяю главную тему','Подбираю направление расклада'],run,()=>renderGuide(7));return}
 if(step===7){screen(7,'Здесь можно быть собой','Мы уже определили, что стоит рассмотреть подробнее.');const note=element('article');note.className='guide-response';const author=element('div');author.className='guide-author';author.append(emblem(),element('strong','Твой проводник · Таро'));const [heading,reflection,focus]=storyResponse(guided);note.append(author,element('h3',heading),element('p',reflection),element('p',focus));const excerpt=String(guided.raw||guided.question||'').trim();if(excerpt)note.append(element('blockquote',excerpt.length>140?excerpt.slice(0,137).trimEnd()+'…':excerpt));guide.append(note,button('Продолжить',()=>renderGuide(4)));return}
 if(step===8){loadingRows(8,'Собираю твою звёздную карту','Соединяем данные рождения и тему расклада.',['Определяю Солнце, Луну и Асцендент','Рассчитываю центральный аркан рождения','Подготавливаю изображения карт'],run,()=>renderGuide(9),prepareArt);return}
 if(step===9){const chart=guided.chart,sun=chart?.planets?.find(x=>x.id==='Sun'),moon=chart?.planets?.find(x=>x.id==='Moon');const signs=NatalEngine.signs||['Овен','Телец','Близнецы','Рак','Лев','Дева','Весы','Скорпион','Стрелец','Козерог','Водолей','Рыбы'];screen(9, 'Твоя звёздная карта', 'Данные готовы для символического разбора.');const card=element('div');card.className='guide-astro-trio';for(const [icon,label,value] of [['☉','Солнце',sun?signs[sun.sign]:null],['☽','Луна',moon&&!moon.uncertain?signs[moon.sign]:null],['↑','Асцендент',chart?.asc!=null?signs[Math.floor(chart.asc/30)]:null]]){const chip=element('div');chip.append(element('span',icon),element('small',label),element('strong',value||'Не определён'));card.append(chip)}guide.append(card);const birth=matrixBirthCard(guided.date);if(birth){const block=element('article');block.className='guide-birth-card';const image=element('div');image.className='guide-birth-art';renderCardArt(image,birth.item);const text=element('div');text.className='guide-birth-copy';block.append(element('div','ТВОЯ КАРТА РОЖДЕНИЯ'));text.append(element('h3',birth.center+' · '+birth.item.name));const meaning=["Тебе может быть уютно там, где есть свобода пробовать новое и менять направление. Твоя опора — любопытство и лёгкость. Важно не путать свободу с уходом от ответственности.", "Тебе может быть важно самостоятельно влиять на происходящее и видеть результат своих идей. Твоя опора — инициатива и мастерство. Не обязательно всё контролировать в одиночку.", "Твоя зона комфорта может быть связана с тишиной, наблюдением и доверием своему внутреннему голосу. Твоя опора — вдумчивость. Важно оставаться открытым к диалогу, а не замыкаться в себе.", "Тебе может быть особенно близко создание красоты, забота и ощущение изобилия. Твоя опора — способность растить идеи и отношения. Важно заботиться о себе не меньше, чем о других.", "Тебе может быть спокойнее, когда есть порядок, ясные правила и прочная основа. Твоя опора — ответственность и организованность. Оставляй место гибкости и чужой самостоятельности.", "Тебе может быть комфортно опираться на знания, ценности и осмысленные традиции. Твоя сила — делиться опытом. Важно позволять себе пересматривать убеждения.", "Тебе может быть особенно важно ощущать взаимность, красоту и гармонию в отношениях. Твоя опора — способность выбирать в согласии с сердцем. Важно не растворяться в чужих ожиданиях.", "Тебе может быть спокойнее, когда есть цель и ощущение движения вперёд. Твоя опора — решительность. Важно помнить, что остановка и отдых тоже часть пути.", "Тебе может быть комфортно ощущать внутреннюю энергию и возможность справляться с вызовами. Твоя опора — выдержка. Важно не превращать силу в давление на себя и других.", "Тебе может быть особенно важно личное пространство и время для размышлений. Твоя опора — самостоятельность и глубина. Важно не превращать уединение в изоляцию.", "Тебе может быть комфортно в движении, среди новых возможностей и перемен. Твоя опора — гибкость. Важно сочетать открытость случайностям с собственными решениями.", "Тебе может быть спокойнее, когда всё честно, понятно и сбалансировано. Твоя опора — способность видеть последствия решений. Важно не требовать идеальности от себя и окружающих.", "Тебе может быть близок нестандартный взгляд и способность замечать то, что другие пропускают. Твоя опора — переосмысление. Важно не делать самопожертвование привычкой.", "Тебе может быть комфортно освобождаться от отжившего и начинать заново. Твоя опора — способность обновляться. Важно различать здоровые перемены и импульсивное разрушение.", "Тебе может быть уютно в спокойном ритме, когда разные стороны жизни сочетаются. Твоя опора — терпение и чувство меры. Важно не избегать необходимых решений ради спокойствия.", "Тебе может быть важно ощущать вкус жизни, свободу желаний и материальную самостоятельность. Твоя опора — энергия и честность с собой. Важно различать удовольствие и зависимость.", "Тебе может быть близко стремление менять то, что перестало работать. Твоя опора — смелость пересматривать основания. Важно строить новое, а не только разрушать старое.", "Тебе может быть комфортно, когда есть вдохновение, мечта и возможность творить. Твоя опора — надежда. Важно подкреплять мечты конкретными действиями.", "Тебе может быть близок мир образов, эмоций и воображения. Твоя опора — чувствительность. Важно проверять тревожные догадки и сохранять связь с реальностью.", "Тебе может быть уютно в открытом общении, творчестве и возможности проявлять себя. Твоя опора — жизнелюбие. Важно не зависеть от постоянного признания окружающих.", "Тебе может быть важно чувствовать смысл происходящего и связь со своим опытом. Твоя опора — способность переосмысливать прошлое. Важно не жить в постоянном самоосуждении.", "Тебе может быть комфортно видеть целостную картину, соединять опыт и расширять горизонты. Твоя опора — открытость миру. Важно ценить уже достигнутое, не гонясь за совершенством."][deck.indexOf(birth.item)];const development=["Попробуй давать себе право начать с нуля, не требуя немедленного результата: маленькие эксперименты могут дать больше, чем бесконечная подготовка.", "Особое удовольствие может приносить момент, когда идея становится реальностью. Точка роста — выбирать приоритеты, а не распылять внимание.", "Внутренние ответы могут проявляться в паузах и наблюдении. Сверяй интуицию с фактами и не бойся озвучивать то, что для тебя важно.", "Создавая что-то своими руками или поддерживая близких, можно находить вдохновение. Позволяй себе принимать заботу, а не только отдавать её.", "Умение выстраивать систему помогает создавать устойчивость. Точка роста — отличать здоровые границы от стремления держать всё под контролем.", "Тебе может нравиться находить смысл за правилами и передавать накопленную мудрость. Оставляй пространство для собственного мнения, даже если оно отличается от привычного.", "Гармония не требует соглашаться со всеми. Прислушивайся к тому, чего хочешь именно ты, и выбирай отношения, в которых возможен настоящий взаимный отклик.", "Когда движение приносит энергию, легко взять на себя слишком многое. Пробуй выбирать направление осознанно и замечать момент, когда пора восстановить силы.", "Настоящая сила может проявляться через мягкость, способность выдерживать эмоции и уважать свои пределы. Необязательно доказывать стойкость каждый день.", "В тишине могут рождаться неожиданные открытия и ясность. Делись ими с теми, кому доверяешь, — глубина не обязана означать одиночество.", "Изменчивость может открывать новые двери, даже если первоначальный план нарушился. Сохраняй то, на что можешь опираться, пока осваиваешь новые обстоятельства.", "Тебе может быть важно видеть связь между выбором и последствиями. Позволяй себе менять решение, когда появляются новые сведения, без лишнего самоосуждения.", "Иногда именно пауза позволяет увидеть выход, который невозможно было заметить в спешке. Точка роста — отличать осмысленное ожидание от застоя и помнить, что твои потребности так же важны, как чужие.", "Завершение может освобождать место для следующего этапа. Важно не обесценивать прошлое: забери из него опыт и выбирай, что действительно пора отпустить.", "Способность соединять разные подходы может стать твоим ресурсом. Точка роста — не откладывать важный выбор бесконечно, даже если хочется сохранить привычный баланс.", "Замечая свои желания без стыда, можно лучше понять, что придаёт жизни вкус. Сохраняй возможность свободно выбирать, а не действовать из привычки или давления.", "Ты можешь замечать слабые места там, где остальные привыкли терпеть. Направляй эту смелость не только на перемены, но и на создание более прочной основы.", "Вдохновение может помогать увидеть перспективу даже в непростой момент. Дай мечте конкретную форму — небольшой шаг, который можно сделать уже сегодня.", "Богатое воображение может помогать творчеству и пониманию чувств. Когда появляется тревога, полезно вернуться к наблюдаемым фактам и дать себе время.", "Открытость и радость могут становиться источником энергии для тебя и близких. Помни, что не обязаны быть яркими все дни, и твоя ценность не зависит от чужой реакции.", "Размышления о пережитом могут помочь заметить, что действительно изменилось. Разрешай себе отпускать старые оценки и пробовать действовать из настоящего.", "Способность соединять разный опыт помогает видеть целое и открывать новые горизонты. Отмечай завершённые этапы, не превращая стремление к развитию в гонку."][deck.indexOf(birth.item)];text.append(element('p',meaning||'Символическая энергия центрального аркана.'),element('p',development||''),element('small','Символическая трактовка центра матрицы судьбы · зона комфорта'));block.append(image,text);guide.append(block)}guide.append(button('Продолжить',()=>renderGuide(3)));return}

 if(step===3){screen(3,'На какой период заглянем?','Выбери горизонт для символического разбора.');for(const t of ['Ближайший месяц','3 месяца','Полгода','Год','Без привязки ко времени'])guide.append(button(t,()=>{guided.period=t;renderGuide(5)}))}
 if(step===4){screen(4,'Давай познакомимся','Укажи данные рождения для персонального символического разбора.');const name=input('text','Как к тебе обращаться?',guided.name),date=input('date','Дата рождения',guided.date),city=input('text','Город рождения',guided.city),time=input('time','Время рождения',guided.time);date.max=new Date().toISOString().slice(0,10);const cities=element('div');cities.className='guided-city-options';let selected=guided.location||null;const refresh=()=>{cities.replaceChildren();if(selected&&city.value===selected.label)return;for(const c of CityAutocomplete.suggestions(city.value)){const b=button(c.label,()=>{selected=c;city.value=c.label;cities.replaceChildren();guided.city=c.label;guided.location=c;checkpoint()});cities.append(b)}};city.addEventListener('input',()=>{selected=null;guided.location=null;refresh()});const unknown=input('checkbox','Не знаю точное время');unknown.checked=!!guided.unknown;time.disabled=unknown.checked;unknown.addEventListener('change',()=>{time.disabled=unknown.checked;guided.unknown=unknown.checked;checkpoint()});for(const [label,control,key] of [['Имя',name,'name'],['Дата рождения',date,'date'],['Время рождения',time,'time'],['Город рождения',city,'city']]){const l=element('label',label);l.append(control);guide.append(l);if(control===city)guide.append(cities);control.addEventListener('input',()=>{guided[key]=control.value;checkpoint()})}const u=element('label','Не знаю точное время рождения');u.prepend(unknown);guide.append(u);const remember=input('checkbox','Запомнить мои данные на этом устройстве');const rememberLabel=element('label','Запомнить мои данные на этом устройстве');rememberLabel.prepend(remember);guide.append(rememberLabel);let saved=null;try{const p=JSON.parse(localStorage.getItem('tvoi-rasklad.profile.v1')||'null');if(p?.consent&&p.name&&p.date&&p.city&&(p.time||p.unknown))saved=p}catch{}if(saved){const offer=element('div');offer.className='guided-saved-birth';offer.append(element('p','Есть сохранённые данные: '+saved.name+' · '+saved.date+' · '+saved.city),button('Подставить мои данные',()=>{name.value=saved.name;date.value=saved.date;city.value=saved.city;time.value=saved.time||'';unknown.checked=!!saved.unknown;time.disabled=unknown.checked;selected=null;guided.location=null;Object.assign(guided,{name:name.value,date:date.value,city:city.value,time:time.value,unknown:unknown.checked});refresh();checkpoint();offer.remove()}));guide.insertBefore(offer,guide.querySelector('label'))}const error=element('p');error.setAttribute('role','alert');guide.append(error,button('Продолжить',()=>{try{if(!name.value.trim()||!date.value||date.value>date.max||(!unknown.checked&&!time.value))throw Error('Заполни имя, дату и время рождения.');const loc=selected||CityAutocomplete.suggestions(city.value).find(c=>c.label===city.value)||NatalEngine.findCity(city.value);if(!loc)throw Error('Выбери город из предложенного списка.');guided.chart=NatalEngine.calculate({date:date.value,time:time.value,unknown:unknown.checked,...loc});guided.location=loc;guided.name=name.value.trim();guided.date=date.value;guided.city=city.value;guided.time=time.value;guided.unknown=unknown.checked;if(remember.checked){try{const old=JSON.parse(localStorage.getItem('tvoi-rasklad.profile.v1')||'null');localStorage.setItem('tvoi-rasklad.profile.v1',JSON.stringify({name:guided.name,date:guided.date,city:guided.city,time:guided.unknown?'':guided.time,unknown:guided.unknown,gender:old?.gender||'neutral',location:{latitude:loc.latitude,longitude:loc.longitude,zone:loc.zone},consent:{version:'local-v0.1-2026-12-04',acceptedAt:new Date().toISOString()}}));app.dispatchEvent(new Event('guided-profile-saved'))}catch{throw Error('Не удалось сохранить данные в браузере. Сними галочку, чтобы продолжить без сохранения.')}}renderGuide(8)}catch(e){error.textContent=e.message}}),button('Пропустить',()=>{guided.chart=null;renderGuide(3)}))}

 if(step===5){loadingRows(5,'Колода готовится к раскладу','Пять карт для твоего вопроса.',['Подбираю позиции расклада','Подготавливаю изображения карт','Открываю пространство расклада'],run,()=>{guide.close();field.value=guided.question;draw()},prepareArt);return}
 }
 function openGuide(){clearTimeout(timer);warmGuideBackgrounds([1,2]);preparedCards=null;guided={};if(!guide.open)guide.showModal();renderGuide(0)}
 form.addEventListener('submit',e=>{e.preventDefault();openGuide()});
 start.addEventListener('click',()=>{if(!restoringSession)openGuide()});
 panel.querySelector('.reading-again').addEventListener('click',newReading);
 guide.addEventListener('close',()=>{guideRun++;checkpoint();if(!app.classList.contains('draw-active'))field.focus({preventScroll:true})});


 // Contextual handoffs: only when the person explicitly chooses a related service.
 let recentSelfBirth=null;
 const readOwnBirth=()=>{if(recentSelfBirth)return recentSelfBirth;try{const p=JSON.parse(localStorage.getItem('tvoi-rasklad.profile.v1')||'null');return p?.consent&&p.date&&p.city?p:null}catch{return null}};
 const keyFor=(prefix,k)=>prefix?prefix+k[0].toUpperCase()+k.slice(1):k;
 function linkControls(f,prefix){
  const city=f.elements[keyFor(prefix,'city')],time=f.elements[keyFor(prefix,'time')];
  for(const k of ['linkedCity','linkedLatitude','linkedLongitude','linkedZone']){const input=document.createElement('input');input.type='hidden';input.name=keyFor(prefix,k);f.append(input)}
  if(prefix){const label=document.createElement('label');label.className='linked-unknown';const cb=document.createElement('input');cb.type='checkbox';cb.name=keyFor(prefix,'unknown');label.append(cb,document.createTextNode('Не знаю точное время рождения'));time.closest('label').after(label);const sync=()=>{time.disabled=cb.checked;time.required=!cb.checked};cb.addEventListener('change',sync);f.addEventListener('reset',()=>setTimeout(sync,0));sync()}
  city.addEventListener('input',()=>{for(const k of ['linkedCity','linkedLatitude','linkedLongitude','linkedZone'])f.elements[keyFor(prefix,k)].value=''});
 }
 linkControls(compatForm,'self');linkControls(compatForm,'partner');linkControls(yearForm,'');
 function transferBirth(f,prefix,p){
  if(!p)return;
  for(const k of ['linkedCity','linkedLatitude','linkedLongitude','linkedZone'])f.elements[keyFor(prefix,k)].value='';
  for(const k of ['name','date','time','city']){const input=f.elements[keyFor(prefix,k)];if(!input)continue;input.value=p[k]||'';if(k==='city'&&input.value)window.CityAutocomplete?.set(input,input.value)}
  const unknown=f.elements[keyFor(prefix,'unknown')];if(unknown){unknown.checked=!!p.unknown;unknown.dispatchEvent(new Event('change',{bubbles:true}))}
  if(p.location&&Number.isFinite(p.location.latitude)&&Number.isFinite(p.location.longitude)&&p.location.zone){for(const [k,v] of Object.entries({linkedCity:p.city,linkedLatitude:p.location.latitude,linkedLongitude:p.location.longitude,linkedZone:p.location.zone}))f.elements[keyFor(prefix,k)].value=String(v)}
 }
 function linkedBirth(f,values,prefix=''){
  const k=n=>keyFor(prefix,n),city=String(values.get(k('city'))||''),zone=String(values.get(k('linkedZone'))||''),lat=values.get(k('linkedLatitude')),lon=values.get(k('linkedLongitude'));
  if(city&&city===values.get(k('linkedCity'))&&zone&&lat!==''&&lon!==''&&Number.isFinite(Number(lat))&&Number.isFinite(Number(lon)))return NatalEngine.calculate({date:values.get(k('date')),time:values.get(k('time')),unknown:values.has(k('unknown')),latitude:Number(lat),longitude:Number(lon),zone});
  return LiveReading.birth(f,values,prefix);
 }
 const homeBanners={compat:compatLink,year:app.querySelector('.service-card.forecast'),tarot:start};
 function recommendation(target,title,description,action,fn){
  target.querySelector('.service-recommendation')?.remove();
  const box=document.createElement('aside');box.className='service-recommendation compact-home-banner';
  const kicker=document.createElement('span');kicker.className='service-recommendation-kicker';kicker.textContent='✦  ВАМ МОЖЕТ БЫТЬ ИНТЕРЕСНО';
  const kind=/совместим/i.test(action)?'compat':/2027|прогноз/i.test(action)?'year':'tarot';
  const banner=homeBanners[kind].cloneNode(true);banner.removeAttribute('id');banner.classList.add('recommended-home-card');banner.href='#';banner.setAttribute('aria-label',action);banner.addEventListener('click',event=>{event.preventDefault();fn()});
  box.append(kicker,banner);
  const before=target.querySelector('.reading-footnote,.compat-again,.natal-again,.year-again');if(before)before.before(box);else target.append(box);
 }
 function go(target,own,other){
  if(own)recentSelfBirth=own;
  back.click();
  if(target==='compat'){compatLink.click();transferBirth(compatForm,'self',own);if(other)transferBirth(compatForm,'partner',other);else {for(const k of ['name','date','time','city','linkedCity','linkedLatitude','linkedLongitude','linkedZone'])compatForm.elements[keyFor('partner',k)].value='';const cb=compatForm.elements.partnerUnknown;cb.checked=false;cb.dispatchEvent(new Event('change',{bubbles:true}));}compatForm.elements.partnerConsent.checked=false;let note=compatForm.querySelector('.linked-handoff-note');if(!note){note=document.createElement('p');note.className='linked-handoff-note';compatForm.prepend(note)}note.textContent=other&&own?'Данные обеих карт перенесены. Проверьте их и подтвердите разрешение на использование данных партнёра.':other?'Данные другого человека уже перенесены. Добавьте свои данные и подтвердите разрешение.':own?'Ваши данные перенесены. Добавьте данные второго человека.':'Введите данные обоих людей.';}
  else if(target==='year'){yearLink.click();transferBirth(yearForm,'',own);let note=yearForm.querySelector('.linked-handoff-note');if(!note){note=document.createElement('p');note.className='linked-handoff-note';yearForm.prepend(note)}note.textContent=own?'Данные вашей натальной карты уже перенесены. Проверьте их и откройте прогноз.':'Введите данные рождения для персонального прогноза.';}
  else if(target==='tarot'){start.click();field.value='';resizeQuestion();}
  window.scrollTo({top:0,behavior:'auto'});
 }
 function showNatalRecommendation(){
  if(natalResult.hidden||!natalDraft)return;
  const p={...natalDraft};
  if(p.recipient==='self'){recentSelfBirth=p;recommendation(natalResult,'А каким может стать ваш 2027 год?','Продолжите знакомство со своей картой: исследуйте темы нового года. Данные рождения уже есть.','Открыть прогноз на 2027 год',()=>go('year',p))}
  else recommendation(natalResult,'Проверьте, как сочетаются ваши карты','Посмотрите на вашу связь через сопоставление двух натальных карт. Данные человека'+(p.name?' ('+p.name+')':'')+' уже готовы.','Проверить вашу совместимость',()=>go('compat',readOwnBirth(),p));
 }
 function showTarotRecommendation(){
  if(panel.hidden||!currentPlan)return;
  panel.querySelector('.service-recommendation')?.remove();
  const q=String(currentPlan.raw).toLowerCase().replace(/ё/g,'е'),id=currentPlan.id;
  if(/суицид|убийств|диагноз|лекарств|болезн|беремен|здоров|угроз.*жизн/.test(q))return;
  const romance=/отношен|любов|люблю|партнер|парень|девуш|бывш|свидан|влюб|расстав|супруг|мужчина/.test(q)||['silence','reunion','newlove','breakup','feelings'].includes(id);
  if(romance&&!['family','friends','newlove'].includes(id)&&!(/коллег|началь|сотрудник/.test(q)&&! /любов|влюб|свидан|партнер|отношен/.test(q))){recommendation(panel,'Взгляните на вашу связь глубже','Сопоставьте две натальные карты и исследуйте особенности взаимодействия.','Проверить совместимость',()=>go('compat',readOwnBirth()));return}
  if(['business','job','study','money','purpose','self','year','all','month','move'].includes(id)||/самореализац|будущ|что меня ждет|перспектив|призван/.test(q))recommendation(panel,'Какой может быть ваша следующая глава?','Посмотрите на темы 2027 года, используя натальную карту и Таро.','Составить прогноз на 2027 год',()=>go('year',readOwnBirth()));
 }
 new MutationObserver(()=>{if(!compatResult.hidden)recommendation(compatResult,'Есть конкретный вопрос о ваших отношениях?','Исследуйте ситуацию с помощью тематического расклада Таро.','Задать вопрос картам',()=>go('tarot'))}).observe(compatResult,{attributes:true,attributeFilter:['hidden']});
 new MutationObserver(()=>{if(!yearResult.hidden)recommendation(yearResult,'Хотите подробнее исследовать одну из тем года?','Задайте свой вопрос — мы подберём подходящую схему расклада.','Сделать расклад Таро',()=>go('tarot'))}).observe(yearResult,{attributes:true,attributeFilter:['hidden']});
 new MutationObserver(showNatalRecommendation).observe(natalResult,{attributes:true,attributeFilter:['hidden']});
 new MutationObserver(showTarotRecommendation).observe(panel,{attributes:true,attributeFilter:['hidden']});

// The active workspace lives only in this browser tab; no network sync or permanent history.
const SESSION_KEY='tvoi-rasklad.active-work.v1';
const forms={tarot:form,natal:natalForm,compat:compatForm,year:yearForm};
const results={tarot:panel,natal:natalResult,compat:compatResult,year:yearResult};
const activeService=()=>app.classList.contains('natal-open')?'natal':app.classList.contains('year-open')?'year':app.classList.contains('compat-open')?'compat':app.classList.contains('spread-open')?'tarot':null;
function restoreCards(data,count){
 if(!Array.isArray(data)||data.length!==count||new Set(data.map(x=>x?.id)).size!==count)return null;
 const cards=data.map(x=>{const c=deck.find(d=>d.id===x?.id);return c?{...c,reversed:!!x.reversed}:null});return cards.every(Boolean)?cards:null;
}
function fieldsOf(f){return [...f.elements].filter(e=>e.name&&['INPUT','TEXTAREA','SELECT'].includes(e.tagName)&&!['password','file','submit','button'].includes(e.type)).map(e=>({name:e.name,value:e.value,checked:['radio','checkbox'].includes(e.type)?e.checked:undefined,type:e.type}));}
function setFields(f,data){
 if(!Array.isArray(data))return;
 for(const s of data){if(typeof s.name!=='string'||typeof s.value!=='string')continue;const candidates=[...f.elements].filter(e=>e.name===s.name&&e.type===s.type);const e=s.type==='radio'?candidates.find(e=>e.value===s.value):candidates[0];if(!e)continue;if(s.type==='radio'||s.type==='checkbox')e.checked=!!s.checked;else e.value=s.value}
 for(const name of ['city','selfCity','partnerCity']){const input=f.elements[name];if(input?.value&&data.some(s=>s.name===name+'_zone'&&s.value))window.CityAutocomplete?.set(input,input.value)}
}
function collect(){
 const service=activeService();if(!service)return null;
 const f=forms[service],result=results[service],phase=service==='tarot'?(!panel.hidden?'reading':app.classList.contains('draw-active')?'result':'form'):!result.hidden?'result':f.hidden?'loading':'form';
 const snapshot={v:1,service,phase,fields:fieldsOf(f),scroll:window.scrollY,open:[...result.querySelectorAll('details')].map(d=>d.open),tab:result.dataset.natalTab||'0'};
 if(service==='tarot'){snapshot.guided=guided;snapshot.guideStep=guideStep;snapshot.guideOpen=guide.open;}if(service==='tarot'&&phase!=='form'){snapshot.plan=currentPlan;snapshot.revealed=[...row.children].flatMap((c,i)=>c.classList.contains('revealed')?[i]:[]);snapshot.cards=currentCards.map(c=>({id:c.id,reversed:c.reversed}));snapshot.moment=readingMoment?.toISOString();snapshot.context=readingContext;snapshot.thread=thread.slice(1).map(r=>({plan:r.plan,cards:r.cards.map(c=>({id:c.id,reversed:c.reversed})),revealed:r.revealed}));}
 if(service==='year'&&phase!=='form')snapshot.cards=yearCards.map(c=>({id:c.id,reversed:false}));
 if(service==='natal'&&phase!=='form'&&natalDraft){const {name,date,time,city,unknown,gender,recipient,location}=natalDraft;snapshot.birth={name,date,time,city,unknown,gender,recipient,location};}
 return snapshot;
}
let sessionReady=false;
function checkpoint(){if(restoringSession||!sessionReady)return;try{const value=collect();if(value)sessionStorage.setItem(SESSION_KEY,JSON.stringify(value));else sessionStorage.removeItem(SESSION_KEY)}catch{}}
let sessionTimer;
function scheduleCheckpoint(){clearTimeout(sessionTimer);sessionTimer=setTimeout(checkpoint,120)}
for(const f of Object.values(forms)){f.addEventListener('input',checkpoint);f.addEventListener('change',scheduleCheckpoint);f.addEventListener('cityselected',scheduleCheckpoint);f.addEventListener('submit',scheduleCheckpoint);f.addEventListener('reset',scheduleCheckpoint)}
new MutationObserver(checkpoint).observe(app,{attributes:true,attributeFilter:['class']});
for(const e of Object.values(results))new MutationObserver(scheduleCheckpoint).observe(e,{attributes:true,attributeFilter:['hidden','data-natal-tab']});
back.addEventListener('click',checkpoint);
app.addEventListener('toggle',scheduleCheckpoint,true);
window.addEventListener('scroll',scheduleCheckpoint,{passive:true});window.addEventListener('pagehide',checkpoint);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')checkpoint()});
async function restoreSession(){
 let s;try{s=JSON.parse(sessionStorage.getItem(SESSION_KEY)||'null')}catch{return}
 if(!s||s.v!==1||!Object.hasOwn(forms,s.service)||!['form','loading','result','reading'].includes(s.phase))return;
 restoringSession=true;restoredPayload=s;
 try{
  const f=forms[s.service],result=results[s.service];
  ({tarot:start,natal:natalLink,compat:compatLink,year:yearLink})[s.service].click();
  setFields(f,s.fields);if(s.service==='compat'){for(const prefix of ['self','partner'])f.elements[keyFor(prefix,'unknown')].dispatchEvent(new Event('change',{bubbles:true}))}
  if(s.service==='tarot'){guided=s.guided||null;resizeQuestion();if(s.phase!=='form'&&s.plan){field.value=s.plan.question;await draw();if(s.phase==='reading'&&!interpret.hidden)interpret.click()}else if(s.guideOpen&&guided){guide.showModal();renderGuide(s.guideStep===6?4:s.guideStep||0)}}
  else {
   if(s.service==='natal'&&s.birth&&s.phase!=='form'){const b=s.birth;for(const k of ['name','date','time','city','gender'])if(f.elements[k])f.elements[k].value=b[k]||'';f.elements.recipient.value=b.recipient||'self';f.elements.unknown.checked=!!b.unknown;if(b.location){for(const k of ['latitude','longitude','zone'])f.elements[k].value=b.location[k]??''}}
   if(s.service==='natal')natalTimeState();if(s.service==='year')yearTimeState();
   if(s.phase!=='form')f.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));
  }
  // Let the report decorators complete before restoring inner navigation.
  await new Promise(resolve=>setTimeout(resolve,50));
  if(s.service==='natal'&&!result.hidden){const tab=result.querySelectorAll('.natal-tabs button')[Number(s.tab)];if(tab&&Number(s.tab)>0)tab.click()}
  if(!result.hidden&&Array.isArray(s.open)){[...result.querySelectorAll('details')].forEach((d,i)=>{if(!d.hidden)d.open=!!s.open[i]})}
  await new Promise(resolve=>setTimeout(resolve,50));
  window.scrollTo({top:Number.isFinite(s.scroll)?Math.max(0,s.scroll):0,behavior:'auto'});
 }finally{restoringSession=false;restoredPayload=null;checkpoint()}
}
setTimeout(async()=>{try{await restoreSession()}catch{restoringSession=false;restoredPayload=null}finally{sessionReady=true;checkpoint()}},0);

})();



(() => {
 const app=document.querySelector('#app'),dialog=app.querySelector('.profile-dialog'),trigger=app.querySelector('.profile-trigger'),form=dialog.querySelector('.profile-form'),status=dialog.querySelector('.profile-status'),initial=trigger.querySelector('.profile-initial'),avatar=trigger.querySelector('svg'),key='tvoi-rasklad.profile.v1';
 const savedDialog=app.querySelector('#profile-saved-dialog');savedDialog.addEventListener('close',()=>{if(dialog.open)dialog.close();if(reminder.open)reminder.close();if(['compat-open','natal-open','year-open','spread-open','draw-active','reading-active'].some(c=>app.classList.contains(c)))app.querySelector('.spread-back').click();window.scrollTo({top:0,behavior:'instant'});});savedDialog.querySelector('button').addEventListener('click',()=>savedDialog.close());
 // Browser storage is untrusted input, never an authentication source.
 function normalizeProfile(raw){
   if(!raw||typeof raw!=='object'||Array.isArray(raw))return {};
   const clean=(v,max)=>typeof v==='string'?v.trim().slice(0,max):'';
   const date=clean(raw.date,10),time=clean(raw.time,5);
   return {name:clean(raw.name,100),city:clean(raw.city,200),
     date:/^\d{4}-\d{2}-\d{2}$/.test(date)&&Number.isFinite(Date.parse(date))&&new Date(date).toISOString().slice(0,10)===date?date:'',
     time:raw.unknown===true?'':/^([01]\d|2[0-3]):[0-5]\d$/.test(time)?time:'',
     gender:['female','male'].includes(raw.gender)?raw.gender:'neutral',unknown:raw.unknown===true,...(validLocation(raw.location)?{location:validLocation(raw.location)}:{}),
     ...(raw.consent&&typeof raw.consent==='object'&&typeof raw.consent.version==='string'&&typeof raw.consent.acceptedAt==='string'?{consent:{version:clean(raw.consent.version,80),acceptedAt:clean(raw.consent.acceptedAt,40)}}:{})};
 }
 let pendingChart=null;function validLocation(l){return l&&Number.isFinite(l.latitude)&&Math.abs(l.latitude)<=89.8&&Number.isFinite(l.longitude)&&Math.abs(l.longitude)<=180&&typeof l.zone==='string'&&l.zone.length<=100?{latitude:l.latitude,longitude:l.longitude,zone:l.zone}:null;}let profile={};try{const saved=localStorage.getItem(key);if(saved&&saved.length<=8192)profile=normalizeProfile(JSON.parse(saved))}catch{}
 const fields=[['.compat-form',{name:'selfName',date:'selfDate',time:'selfTime',city:'selfCity'}],['.natal-form:not(.year-form)',{name:'name',date:'date',time:'time',city:'city',unknown:'unknown'}],['.year-form',{name:'name',date:'date',time:'time',city:'city',unknown:'unknown'}]];
 const auto=new WeakMap();
 const reminder=app.querySelector('.profile-reminder'),seen=new WeakSet();let reminderSource=null,fromReminder=false,returnFocus=null;
 function completeProfile(){return !!(String(profile.name||'').trim()&&profile.date&&String(profile.city||'').trim()&&(profile.time||profile.unknown))}
 function considerReminder(target,mapping,event){if(target.elements.recipient&&(target.elements.recipient.value==='other'||target.dataset.switching==='yes'))return;if(completeProfile()||seen.has(target)||dialog.open||reminder.open||target.hidden||target.closest('[hidden]'))return;const el=event.target;if(!Object.values(mapping).includes(el.name))return;if(el.type!=='checkbox'&&!String(el.value||'').trim())return;seen.add(target);reminderSource={target,mapping};returnFocus=el;reminder.showModal();}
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
 function loadProfile(){pendingChart=null;form.elements.gender.value=profile.gender||'neutral';form.elements.localConsent.checked=!!profile.consent;dialog.querySelectorAll('.legal-registration input').forEach(el=>el.checked=false);for(const k of ['name','date','time'])form.elements[k].value=profile[k]||'';form.elements.unknown.checked=!!profile.unknown;setCity(form.elements.city,profile.city||'');syncUnknown();status.textContent=''}
 function apply(target,mapping){if(!target||target.elements.recipient?.value==='other')return;for(const [k,name] of Object.entries(mapping)){const el=target.elements[name];if(!el)continue;const old=auto.get(el);if(k==='unknown'){if(!el.checked||el.checked===old){el.checked=!!profile.unknown;auto.set(el,el.checked);el.dispatchEvent(new Event('change',{bubbles:true}))}continue}const val=String(profile[k]||'');if(el.value&&el.value!==old)continue;if(!val&&old===undefined)continue;if(k==='city')setCity(el,val);else el.value=val;auto.set(el,el.value)}}
 app.addEventListener('restore-personal-natal-fields',()=>{const [selector,mapping]=fields[1];const f=app.querySelector(selector);apply(f,mapping);f.elements.gender.value=profile.gender==='neutral'?'':profile.gender||'';});
 function fillAll(){fields.forEach(([s,m])=>apply(app.querySelector(s),m))}
 refreshAvatar();fillAll();app.querySelector('.natal-form:not(.year-form)').elements.gender.value=profile.gender==='neutral'?'':profile.gender||'';
 const today=new Date();form.elements.date.max=[today.getFullYear(),String(today.getMonth()+1).padStart(2,'0'),String(today.getDate()).padStart(2,'0')].join('-');
 trigger.addEventListener('click',()=>{loadProfile();profileScreen('main');dialog.showModal()});
 dialog.querySelector('.profile-close').addEventListener('click',()=>dialog.close());
 form.elements.unknown.addEventListener('change',syncUnknown);
 const authPanel=dialog.querySelector('.profile-auth'),consentPanel=dialog.querySelector('.profile-consent-step');let selectedProvider='';
 function profileScreen(screen){authPanel.hidden=screen!=='main';consentPanel.hidden=screen!=='consent';form.hidden=screen!=='data';dialog.scrollTop=0;}
 dialog.querySelector('.profile-data-link').addEventListener('click',()=>profileScreen('data'));
 app.addEventListener('save-personal-natal',event=>{loadProfile();pendingChart=event.detail;form.elements.gender.value=pendingChart.gender||'neutral';for(const k of ['name','date','time'])form.elements[k].value=pendingChart[k]||'';form.elements.unknown.checked=pendingChart.unknown;setCity(form.elements.city,pendingChart.city);syncUnknown();form.elements.localConsent.checked=false;profileScreen('data');status.textContent='Подтвердите, что это ваша личная натальная карта, и сохраните данные.';dialog.showModal()});
 dialog.querySelector('.profile-natal-link').addEventListener('click',()=>{if(!completeProfile()||!profile.consent){profileScreen('data');status.textContent='Сохраните свои данные рождения, чтобы открыть личную карту.';return}dialog.close();if(['compat-open','natal-open','year-open','spread-open','draw-active','reading-active'].some(c=>app.classList.contains(c)))app.querySelector('.spread-back').click();app.dispatchEvent(new CustomEvent('open-personal-natal',{detail:profile}))});
 app.addEventListener('personal-natal-error',event=>{profileScreen('data');status.textContent=event.detail;dialog.showModal()});
 dialog.querySelectorAll('.profile-step-back').forEach(btn=>btn.addEventListener('click',()=>profileScreen('main')));
 dialog.querySelectorAll('[data-provider]').forEach(btn=>btn.addEventListener('click',()=>{selectedProvider=btn.dataset.provider;consentPanel.querySelector('.profile-selected-provider').textContent=selectedProvider;consentPanel.querySelectorAll('input').forEach(el=>el.checked=false);consentPanel.querySelector('.profile-provider-status').textContent='';profileScreen('consent')}));
 consentPanel.querySelector('.profile-continue').addEventListener('click',()=>{const missing=[...consentPanel.querySelectorAll('.legal-registration input')].find(el=>!el.checked);if(missing){missing.reportValidity();missing.focus();return}consentPanel.querySelector('.profile-provider-status').textContent='Вход через '+selectedProvider+' пока не подключён. Вы можете сохранить данные на этом устройстве.'});
 form.addEventListener('submit',e=>{e.preventDefault();const v=new FormData(form),next={gender:String(v.get('gender')||'neutral'),name:String(v.get('name')||'').trim(),date:String(v.get('date')||''),time:v.has('unknown')?'':String(v.get('time')||''),unknown:v.has('unknown'),city:String(v.get('city')||'').trim(),consent:{version:'local-v0.1-2026-12-04',acceptedAt:new Date().toISOString()}};if(!v.has('localConsent')){status.textContent='Поставьте галочку согласия на локальное сохранение данных.';form.elements.localConsent.focus();return;}if(!form.checkValidity()){status.textContent='Проверьте дату и другие поля формы.';form.reportValidity();return;}const source=pendingChart||profile;if(['date','time','city','unknown'].every(k=>next[k]===source[k])&&validLocation(source.location))next.location=validLocation(source.location);try{localStorage.setItem(key,JSON.stringify(normalizeProfile(next)))}catch{status.textContent='Не удалось сохранить данные в этом браузере.';return}profile=normalizeProfile(next);pendingChart=null;status.textContent='✓ Данные сохранены! В сервисах они будут подставляться автоматически.';refreshAvatar();fillAll();if(fromReminder){fromReminder=false;returnFocus=null;}savedDialog.showModal();});
 app.addEventListener('guided-profile-saved',()=>{try{profile=normalizeProfile(JSON.parse(localStorage.getItem(key)||'null'));refreshAvatar();fillAll()}catch{}});
 dialog.querySelector('.profile-delete').addEventListener('click',()=>{if(!confirm('Удалить данные профиля с этого устройства?'))return;try{localStorage.removeItem(key)}catch{status.textContent='Не удалось удалить данные.';return}profile={};fillAll();loadProfile();refreshAvatar();status.textContent='Сохранённые данные удалены.'});
 [['.compatibility',0],['.service-card.natal',1],['.service-card.forecast',2]].forEach(([selector,i])=>app.querySelector(selector).addEventListener('click',()=>{const [s,m]=fields[i];apply(app.querySelector(s),m)},true));
 fields.forEach(([s,m])=>{const target=app.querySelector(s);target?.addEventListener('reset',()=>setTimeout(()=>apply(target,m),0))});
})();

