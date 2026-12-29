// Шлях від демократії до одноосібної влади: поступово, як у житті, з опором судів, преси, вулиці, армії та світу.
// [ключ, назва, що робить, закони вимкнути, закони ввімкнути, шум (протест), гнів демократій, користь на виборах]
const GRB=[
['media','Підім’яти медіа','Суспільний канал під урядом, незалежним — перевірки й штрафи.',['pubtv'],['censor'],13,5,1.6],
['ngo','Приборкати громадські організації','Тих, хто отримує гроші з-за кордону, оголошують агентами.',[],['agents'],12,6,.7],
['ctrl','Прибрати контролерів','Рахункова палата, омбудсман і антикорупційне бюро переходять до своїх людей.',['audit','omb','anti'],[],11,5,.5],
['court','Свої судді','Суддів призначатиме влада, а не рада суддів. Конституційний суд перестає бути перешкодою.',['indj','ccourt'],[],18,9,.8],
['elec','Нові правила виборів','Виборча комісія своя, округи перекроєно на користь влади.',['vkk'],[],17,9,3],
['force','Політична поліція','Окрема служба стежить за опонентами й військовими.',[],['secpol'],15,9,1],
['term','Без обмеження строків','Можна обиратися скільки завгодно.',['term'],[],19,8,.6],
['opp','Зламати опозицію','Лідерів судять, партії знімають із виборів.',['multi'],[],26,14,4]];
const grbL=g=>[...g[3].filter(k=>W.laws[k]),...g[4].filter(k=>!W.laws[k])];
const grbDone=g=>!grbL(g).length;
const grbN=()=>GRB.filter(grbDone).length;
// хто ще тримає рівновагу
const grbBr=()=>{const L=W.laws,p=P();return[['Суди',L.ccourt||L.indj],['Незалежна преса',pressFree()>45],['Чесна виборча комісія',L.vkk],['Контролери й аудит',L.audit||L.anti||L.omb],['Опозиція в парламенті',(p.seats||50)<67&&L.multi],['Обмеження строків',L.term],['Вулиця',p.prot>25||p.tru<40]]};
// шанс за способом: par голосування, ref референдум, dec указ
function grbOdds(k,h){const g=GRB.find(x=>x[0]==k),p=P(),ap=approval(),n=grbN(),L=W.laws,pr=(100-pressFree())*.0022;let v;if(h=='par')v=((p.seats||50)-52)*.026+.26+(ap-50)*.011+n*.025;else if(h=='ref')v=(ap-50)*.022+.36+(p.tru-50)*.008+pr*1.3+n*.03;else v=.72-(L.ccourt?.34:0)-(L.indj?.16:0)+n*.05+(p.ap.mil-50)*.004;v+=pr-(g[5]-12)*.012;return cl(v,.03,.88)}
function grab(k,h){const g=GRB.find(x=>x[0]==k),p=P();if(!g)return no('Невідомий крок.');if(W.op)return no('Ви в опозиції.');if(p.gov!='dem')return no('Влада вже у ваших руках.');if(grbDone(g))return no('Цей крок уже зроблено.');if(!can('grb','',150))return no('Країна ще не оговталася від попереднього кроку. Наступний: '+dstr(W.cool.grb)+'.');if(h=='ref'){const c=p.gdp*.0004;if(p.cash<c)return no('На референдум треба '+fm(c)+'.');p.cash-=c}
 const od=grbOdds(k,h),ok=rnd()<od,f=h=='dec'?1.5:h=='ref'?.75:1;p.prot=cl(p.prot+g[5]*f*(ok?1:.6)*(1.25-approval()/160),0,100);p.tm.yth-=g[5]*.3*f;p.tm.biz-=g[5]*.14*f;p.tru=cl(p.tru-g[5]*.12*f,1,99);
 for(const a of alive())if(a!=W.me&&C(a).gov=='dem')addRel(a,W.me,-(g[6]*f*(ok?1:.35)*(C(a).gdp>800?1:.6)));else if(a!=W.me&&C(a).cr!='W'&&C(a).gdp>300&&ok)addRel(a,W.me,1.5);
 if(!ok){p.st=cl(p.st-4,1,99);news((h=='par'?'Парламент не підтримав владу: ':h=='ref'?'Люди сказали «ні» на референдумі: ':'Суд скасував указ: ')+g[1].toLowerCase()+'.',2,W.me);return no(h=='par'?'Не вистачило голосів.':h=='ref'?'Референдум програно.':'Суди ще незалежні: указ скасовано.')}
 for(const q of grbL(g)){const l=LAW(q);if(l)setLaw(l,g[4].includes(q))}p.rig=(p.rig||0)+g[7];p.dvk=1;if(k=='opp'&&p.pty){let t=0;p.pty.forEach(q=>{if(!q.g){const x=Math.round(q.se*.3);q.se-=x;t+=x;q.r*=.8}});const m=p.pty.find(q=>q.me);if(m)m.se+=t;sync&&sync()}
 if(W.bl.EU.includes(W.me)&&grbN()>=3&&!p.eufr){p.eufr=1;news('Європейська комісія зупиняє гроші ЄС: порушено верховенство права.',2,W.me)}news('Влада зосереджується в одних руках: '+g[1].toLowerCase()+'.',2,W.me);return yes(g[1]+'. Зроблено кроків: '+grbN()+' із '+GRB.length+'.')}
// останній крок: стати правителем без строку
function grbLast(){const p=P();if(p.gov!='dem')return no('Ви вже правите самі.');if(grbN()<6)return no('Спершу зробіть щонайменше шість кроків: інакше країна повстане.');if(p.ap.mil<42)return no('Армія не підтримає: рейтинг серед військових '+Math.round(p.ap.mil)+'%, треба 42%.');if(!can('grl','',500))return no('Невдала спроба надто свіжа.');const v=cl(.25+(p.ap.mil-42)*.012+(approval()-40)*.008-p.prot*.005+(W.laws.secpol?.15:0)+grbN()*.03,.05,.95);if(rnd()>v){p.st=cl(p.st-20,1,99);p.prot=cl(p.prot+40,0,100);for(const k in p.tm)p.tm[k]-=8;W.ev={t:'riot',lv:2};hook.event&&hook.event();news('Спроба скасувати вибори провалилася: мільйони на вулицях.',2,W.me);return no('Спроба провалилася. Країна на вулицях.')}
 const o=p.seats;p.seats=Math.max(p.seats,72);const r=regime();if(!r.ok)p.seats=o;return r}
// місяць: ринок довіри й ризик повстання
function grbMonth(){const p=P();if(!p.rig)return;const n=grbN();if(p.gov=='dem'){p.inv=cl((p.inv||45)-n*.05,3,97);if(p.prot>62&&approval()<42&&!W.ev&&!W.op&&rnd()<.05+n*.008){W.ev={t:'riot',lv:2};hook.event&&hook.event()}if(!grbDone(GRB[4])&&p.rig>2)p.rig*=.96;p.rig=Math.min(p.rig,12)}}
// після виборів зі шахрайством
function rigVote(r){const p=P();if(!p.rig)return r;const real=r,sh=r+p.rig;if(sh>50&&real<50){p.prot=cl(p.prot+34,0,100);p.tru=cl(p.tru-12,1,99);alive().forEach(a=>C(a).gov=='dem'&&a!=W.me&&addRel(a,W.me,-14));news('Спостерігачі: вибори не були чесними. Опозиція не визнає результату.',2,W.me);if(p.ap.mil<40&&rnd()<.5)return real}return sh}
