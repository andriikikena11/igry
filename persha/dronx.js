// Нестача людей на фронті, безпілотники замість людей, навчання нової війни, виплати пораненим.
// Орієнтири: втрати Росії 2026 року 30–34 тис. на місяць проти приблизно 27 тис. набраних (CSIS); безпілотники завдають до 70% уражень; у першому кварталі 2026-го наземні роботи виконали понад 21 тис. завдань замість людей;
// новинка на фронті живе близько шести тижнів, доки ворог знайде протидію; сталий строк навчання мирних армій рахують роками.
// Виплати в Україні 2026: 100 тис. грн на місяць під час лікування (постанова уряду), разово 1,33 млн / 998 тис. / 832 тис. грн за I, II, III групою, 15 млн родині загиблого (закон); пенсія 100, 80 і 60% забезпечення.
// C(a).dn={sk вміння 0–100, lv рівень, n0 скільки людей треба, jm день до якого глушать, tr школа, tc хто вчить, tt до якого дня, l0,k0,c0 на старті}
const DN0={UA:88,RU:78,IL:54,TR:52,CN:52,KP:48,AZ:48,IR:48,US:46,PL:44,EE:44,LV:44,LT:44,GB:42,FR:40,DE:38,KR:40,TW:40,FI:42,SE:38,NO:36,DK:42,NL:40,IN:38,PK:38,SA:30,AE:36,AM:36,GR:32,RO:34,CZ:38,JP:34,AU:36,CA:34,IT:34,ES:34,BE:32,MM:46,SD:40,ET:36,YE:42,SY:40,LY:36,BY:36};
const DNL=[['Люди на позиціях','Дрони лише дивляться. Втрати найбільші.',0,0,.05,0,0],['Дрони допомагають','Пілоти FPV б’ють ворога перед окопами.',.25,.12,.12,.003,20],['Лінія дронів','Кілька кілометрів перед окопами тримають безпілотники. Людей попереду менше.',.55,.28,.2,.009,45],['Спереду роботи','Наземні роботи возять, мінують і стріляють. На нулі людей мало.',.75,.42,.26,.016,70]];
const dnOf=a=>{const c=C(a);if(c.dn)return c.dn;const pc=c.gdp*1000/Math.max(.01,c.pop),s=DN0[a]!==undefined?DN0[a]:Math.round(cl(6+Math.log10(Math.max(300,pc)/300)*9+Math.min(10,c.w[0]/40),4,32));const war0=TL0[a]&&W.wars.some(w=>w.id==1&&(w.A[0]==a||w.D[0]==a)),d=c.dn={sk:s,lv:war0?2:s>=50?1:0,n0:c.w[0]*(war0?(a=='UA'?1.11:1.06):1),jm:0};if(war0){d.l0=2;d.k0=1;d.c0=0;d.k0=dnKr(a,0);d.c0=dnCut(a)}else{d.l0=d.lv;d.k0=1;d.c0=0}return d};
const dnFill=a=>cl(C(a).w[0]/Math.max(.05,dnOf(a).n0),.05,1.3),dnInf=a=>cl(1-(1-dnFill(a))*2.6,.04,1);
const dnS=a=>{const d=dnOf(a);return d.sk/100*(d.jm>W.day?.62:1)};
const dnCov=(a,att)=>DNL[dnOf(a).lv][2]*dnS(a)*(att?.35:1),dnCut=a=>DNL[dnOf(a).lv][3]*dnS(a);
function dnKr(a,att){const d=dnOf(a),f=dnInf(a),e=Math.min(1,f+(1-f)*dnCov(a,att));return(.5+.5*e)*(1+(dnS(a)*100-30)/100*DNL[d.lv][4])/(d.k0||1)}
let _dkc={};const dnKc=(a,t)=>{if(_dkc.d!==W.day||_dkc.w!==W)_dkc={d:W.day,w:W,m:{}};const k=a+t;return _dkc.m[k]===undefined?_dkc.m[k]=warsWith(a).some(x=>!x.air)?dnKr(a,t):1:_dkc.m[k]};
const _upD=upow;upow=(u,w)=>_upD(u,w)*dnKc(u.c,u.path&&u.path.length&&hostile(u.c,ctl(u.path[0]))?1:0);
const _huD=hurt;hurt=function(u,d){const q=dnOf(u.c);return _huD(u,d*(1-dnCut(u.c))/(1-(q.c0||0)))};
const dnNeed=v=>DNL[v][6],dnCost=(a,v)=>C(a).gdp*DNL[v][5]*(warsWith(a).some(w=>!w.air)?1:.25);
function dnSet(v){v=+v;const p=P(),d=dnOf(W.me);if(W.op)return no('Ви в опозиції.');if(!DNL[v])return no('Невідомо.');if(NOARM.includes(W.me))return no('Країна не має війська.');if(d.lv==v)return no('Так уже є.');if(d.sk<dnNeed(v))return no('Військо ще не вміє. Треба вміння '+dnNeed(v)+', а зараз '+Math.round(d.sk)+'. Навчайте операторів.');if(!can('dnl','',60))return no('Тактику щойно змінили. Знову можна '+dstr(W.cool.dnl)+'.');const o=d.lv;d.lv=v;p.tm.mil+=(v-o)*2;const x=dnCost(W.me,v)-dnCost(W.me,o);return yes(DNL[v][0]+'. Бюджет: '+(x>0?'−':'+')+fm(Math.abs(x))+' на рік.')}
function dnTr(){const p=P(),d=dnOf(W.me);if(W.op)return no('Ви в опозиції.');if(NOARM.includes(W.me))return no('Країна не має війська.');d.tr=d.tr?0:1;return yes(d.tr?'Школи операторів відкрито: '+fm(p.gdp*.0006)+' на рік. Навчання триває місяцями.':'Школи операторів закрито.')}
// навчитися в тих, хто вміє
const dnTeachers=()=>alive().filter(a=>a!=W.me&&dnOf(a).sk>dnOf(W.me).sk+8&&dnOf(a).sk>42&&rel(a,W.me)>15&&!warOf(a,W.me)).sort((a,b)=>dnOf(b).sk-dnOf(a).sk).slice(0,6);
function dnAsk(a){const d=dnOf(W.me),p=P();if(W.op)return no('Ви в опозиції.');if(!C(a)||!dnTeachers().includes(a))return no('Ця країна не навчатиме.');if(d.tt>W.day)return no('Вас уже навчає: '+N(d.tc)+'.');if(!can('dna',a,120))return no('Відповідь була недавно.');if(rnd()>cl(.45+rel(a,W.me)/140+(allies(a).includes(W.me)?.2:0),.1,.96))return no(N(a)+': поки що не готові ділитися досвідом.');const c=Math.max(.002,p.gdp*.00008);if(p.cash<c)return no('Треба '+fm(c)+'.');p.cash-=c;d.tc=a;d.tt=W.day+365;addRel(a,W.me,3);C(a).gdp>0&&news('Інструктори приїхали: '+N(a)+' навчає ваших операторів безпілотників.',1,a);return yes('Рік навчання: '+N(a)+'. Учитися в тих, хто воює, значно швидше.')}
function dnGive(a){const d=dnOf(W.me);if(W.op)return no('Ви в опозиції.');if(!C(a)||a==W.me||dnOf(a).sk>=d.sk-8||d.sk<45)return no('Вам нема чого їм показати.');if(rel(a,W.me)<0||warOf(a,W.me))return no('Стосунки надто погані.');if(!can('dng',a,360))return no('Ви вже навчаєте їх.');const x=dnOf(a);x.tc=W.me;x.tt=W.day+365;addRel(a,W.me,8);const g=Math.min(P().gdp*.0004,C(a).gdp*.00012);P().cash+=g;return yes(N(a)+' вдячна за досвід і платить '+fm(g)+'.')}
// ——— місяць ———
function dnMonth(){for(const a of PLAY){const c=C(a);if(!c||c.own)continue;const ws=warsWith(a).filter(w=>!w.air);if(!c.dn&&!ws.length&&!hum(a))continue;const d=dnOf(a);
  if(ws.length){d.sk+=(98-d.sk)*.032;if(!d.on){d.on=1;if(!d.l0&&!TL0[a])d.n0=c.w[0]}}else{d.on=0;if(d.sk>35)d.sk-=(d.sk-35)*(d.tr?.002:.008);d.n0=Math.min(d.n0,c.w[0])||c.w[0]}
  if(d.tr)d.sk+=Math.max(0,92-d.sk)*.011;if(d.tt>W.day&&C(d.tc))d.sk+=Math.max(0,dnOf(d.tc).sk-d.sk)*.045;d.sk=cl(d.sk,2,98);
  if(!hum(a)){if(ws.length&&TL0[a]&&d.l0==2)c.w[0]=Math.min(c.w[0],d.n0*1.04);const w=d.sk>=85?3:d.sk>=50?2:d.sk>=22?1:0;if(ws.length&&w>d.lv&&rnd()<.2)d.lv++}
  // шість тижнів — і ворог знає, як глушити
  if(ws.length&&d.lv&&!(d.jm>W.day)&&rnd()<.16){const foe=ws.map(w=>w.A.includes(a)?w.D[0]:w.A[0])[0];if(C(foe)&&dnOf(foe).sk>30){d.jm=W.day+(d.tr?24:45);if(hum(a))tell(a,'Ворог навчився глушити ваші дрони: '+N(foe)+'. Поки шукаємо відповідь, вони слабші.',1)}}
  if(hum(a))as(a,()=>dnMine(ws.length))}}
function dnMine(war){const p=P();if(prO().mb)p.w[0]=Math.min(p.w[0],dnOf(W.me).n0*1.02);const t=C(W.me).tl,d=dnOf(W.me);if(!t){p.mb=null;return}const o=d.pv||{k:t.k,w:t.w,d:t.d,aw:t.aw,n:p.w[0]};const ot={k:Math.max(0,t.k-o.k),w:Math.max(0,t.w-o.w),d:Math.max(0,t.d-o.d),aw:Math.max(0,t.aw-o.aw)*.1};ot.s=ot.k+ot.d+ot.aw;d.pv={k:t.k,w:t.w,d:t.d,aw:t.aw,n:p.w[0]};{const z=p.mba||{k:t.ls||ot.k,w:(t.ls||ot.k)*tlRt(W.me),d:(t.ls||ot.k)*tlRt(W.me)*.25};p.mba={k:z.k*.8+ot.k*.2,w:z.w*.8+ot.w*.2,d:z.d*.8+ot.d*.2}}p.mb={...ot,n:p.w[0]-o.n,in:Math.max(0,p.w[0]-o.n+ot.s)};
 if(!war)return;const f=dnInf(W.me),e=Math.min(1,f+(1-f)*dnCov(W.me,0)),s=e<.35?3:e<.55?2:f<.6?1:0;
 // порожні окопи: дух падає, лінія тріскається
 if(s>=2){const k=s==3?6:2.5;for(const u of W.un)if(u.c==W.me)u.m=Math.max(12,u.m-k);if(s==3)p.exh=cl((p.exh||0)+1,0,100)}
 if(s>(d.st||0))news(['','На позиціях бракує піхоти: втрати більші за поповнення.','Окопи напівпорожні. Ворог просочується між позиціями.','Лінія тріщить: тримати позиції нікому.'][s],s>1?2:1,W.me);d.st=s;
 // борг перед пораненими, коли казна порожня
 if(p.cash<=0&&xvDue()>p.gdp*.0002){t.ar=(t.ar||0)+xvDue()/12;p.tru=cl(p.tru-1.2,1,99);p.tm.mil-=2.5;if(rnd()<.25)news('Поранені й родини загиблих місяцями чекають виплат.',2,W.me)}else if(t.ar>0){const x=Math.min(t.ar,Math.max(0,p.cash)*.2);t.ar-=x;p.cash-=x;if(t.ar<p.gdp*1e-5)t.ar=0}}
// ——— виплати ———
const tlG=()=>warsWith(W.me).length?tlOf(W.me):C(W.me).tl;
const VPL=[['Мінімальні','Закон обіцяє мало. Люди почуваються покинутими.',.4],['Звичайні','Як записано в законі зараз.',1],['Щедрі','Держава визнає борг перед пораненими.',1.6]],VML=[['Лише лікування','Доплати під час лікування немає.',0],['Доплата щомісяця','Поки людина лікується, отримує більше.',1],['Подвійна доплата','Удвічі більше на час лікування.',2]];
const xvT=()=>tlP().pv===undefined?1:tlP().pv,xvM=()=>tlP().pm===undefined?1:tlP().pm;
// у тисячах доларів на людину: родина загиблого, I, II, III група, місяць лікування, річна пенсія I, II, III
const xvR=()=>{const pc=P().gdp*1000/P().pop/1000,m=VPL[xvT()][2],ua=W.me=='UA',pay=prP()*1000*1.0,q=v=>v*pc*m;return{k:q(ua?60:8),a:q(5.3),b:q(4),c:q(3.3),t:pc*.4*VML[xvM()][2],pa:pay*1,pb:pay*.8,pc:pay*.6}};
const xvPay=m=>{const t=C(W.me).tl,b=P().mb;return 0};
// річна сума за поточних втрат, млрд
function xvAll(){const t=tlG();if(!t)return{k:0,g:0,t:0,p:0,s:0};const b=P().mba||{k:t.ls||t.lk||0,w:(t.ls||t.lk||0)*tlRt(W.me),d:(t.ls||t.lk||0)*tlRt(W.me)*.25},r=xvR(),g=(r.a*.15+r.b*.35+r.c*.5),pn=(r.pa*.15+r.pb*.35+r.pc*.5)*.55;const o={k:b.k*12*r.k/1000,g:b.d*12*g/1000,t:b.w*12*3*r.t/1000,p:t.d*pn/1000};o.s=o.k+o.g+o.t+o.p;return o}
const xvDue=()=>xvAll().s;
function xvInit(){const t=tlG();if(t&&t.b0===undefined)t.b0=t.v0>800&&TL0[W.me]?xvAll().s*(1):0}
const _tlS=tlSet;tlSet=function(k,v){if(k!='pv'&&k!='pm')return _tlS(k,v);v=+v;const p=P(),q=tlP(),L=k=='pv'?VPL:VML;if(W.op)return no('Ви в опозиції.');if(!L[v])return no('Невідомо.');const o=k=='pv'?xvT():xvM();if(o==v)return no('Так уже є.');xvInit();if(!can('tl'+k,'',k=='pv'?150:45))return no('Порядок щойно змінили. Знову можна '+dstr(W.cool['tl'+k])+'.');
 if(k=='pv'&&p.gov=='dem'){const y=Math.round(cl((p.seats||50)*.6+(v>o?26:-12)+(approval()-50)*.25+rnd(-7,7),4,98));if(y<=50)return no('Закон не пройшов: '+y+'% за.');news('Парламент змінив закон про виплати військовим ('+y+'% за).',1,W.me)}
 const a=xvAll().s;q[k]=v;const d=xvAll().s-a;p.tm.mil+=(v-o)*4;p.tru=cl(p.tru+(v-o)*1,1,99);return yes(L[v][0]+(k=='pm'?', постановою уряду':', за законом')+'. Бюджет: '+(d>=0?'−':'+')+fm(Math.abs(d))+' на рік.')};
const _wlD=tlWill;tlWill=()=>cl(_wlD()+(xvT()-1)*6+(xvM()-1)*3-((tlG()||{}).ar?6:0),3,97);
const _xcD=xcList;xcList=function(){const L=_xcD().filter(x=>x.k!='pen'&&x.k!='com'),t=C(W.me).tl,p=P();if(t){xvInit();const a=xvAll(),b=t.b0||0,v=a.s-b;if(Math.abs(v)>1e-5)L.push({k:'xv',n:v>0?'Виплати пораненим і родинам':'Менше виплат пораненим',d:b?'Понад те, що вже закладено в бюджет':'Лікування, разова допомога, пенсії',v,go:'sub:army:tl'});if(t.ar)L.push({k:'xva',n:'Борг перед пораненими',d:'Виплатимо, щойно буде змога',v:t.ar,go:'sub:army:tl'})}
 const d=C(W.me).dn;if(d){const v=dnCost(W.me,d.lv)-(d.l0?dnCost(W.me,d.l0):0);if(Math.abs(v)>1e-5)L.push({k:'dn',n:v>0?'Безпілотники й роботи':'Менше безпілотників',d:DNL[d.lv][0],v,go:'sub:army:dr'});if(d.tr)L.push({k:'dnt',n:'Школи операторів',d:'Навчання й нові розробки',v:p.gdp*.0006,go:'sub:army:dr'})}return L};
