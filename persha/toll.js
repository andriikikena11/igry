// Ціна війни: загиблі, поранені, люди з інвалідністю, добровольці, страх, ухилянти, самовільні відлучення, пропаганда, сім'ї, робочі руки.
// Орієнтири: підтримка падає зі зростанням втрат (Мюллер, Ґартнер і Сеґура); 25% поранених лишаються з тяжкою інвалідністю (дослідження воєн США);
// в Україні на 2026 рік близько 2 млн ухилянтів і 200 тис. самовільних відлучень (міністр оборони); у РФ набір за контрактом упав на 11–12% попри більші виплати.
// C(a).tl={k загинуло, w поранено, d інвалідність, aw відлучення, ev ухиляються (усе тис.), f страх 0–100, vo запас добровольців тис., v0, m місяців війни, lk втрати за місяць, f0}
const TL0={UA:{k:140,w:440,d:95,aw:200,ev:2000,f:65,vo:70,v0:900,m:58},RU:{k:430,w:1050,d:270,aw:60,ev:700,f:52,vo:330,v0:1500,m:58}};
const tlR=a=>{const t=C(a).tl;return t?t.k/Math.max(.05,C(a).pop)/1:0}; // загиблих на тисячу людей
const tlDef=a=>warsWith(a).some(w=>w.D[0]==a);
// запас людей, готових іти самі: у захисників більший, у націоналістів і молодих країн теж
const tlNat=a=>{const c=C(a);let n=.8+(c.cr=='nat'?.25:0)+(rel(a,(warsWith(a)[0]||{A:[''],D:['']}).A[0]||a)<-60?.2:0);if(a==W.me&&P().pty){n=.75+P().pty.filter(x=>['N','R'].includes(x.id)).reduce((s,x)=>s+x.r,0)/110+((W.prop||0)+(W.pnet||0))*.05+(approval()-50)*.006}return cl(n,.4,1.7)};
const tlNew=a=>{const c=C(a),o=TL0[a];if(o&&W.wars.some(w=>w.id==1&&(w.A[0]==a||w.D[0]==a)))return{...o,lk:o.k*.012,f0:o.f};const air=warsWith(a).every(w=>w.air),v=c.pop*(tlDef(a)?13:2.6)*tlNat(a)*(air?.4:1);return{k:0,w:0,d:0,aw:0,ev:0,f:12,vo:v,v0:v,m:0,lk:0,f0:12}};
const tlOf=a=>{const c=C(a);return c.tl||(c.tl=tlNew(a))};
const tlRt=a=>{const pc=C(a).gdp*1000/C(a).pop;return cl(1.9+Math.log10(Math.max(500,pc)/1000)*1.15+(a==W.me?(P().q.health-50)*.012:0),1.8,4.2)}; // поранених на одного загиблого
function tlAdd(a,n){if(!(n>0)||!C(a)||C(a).own)return;const t=tlOf(a),r=tlRt(a),k=n/(1+r);t.k+=k;t.w+=n-k;t.d+=(n-k)*.25*(a==W.me&&tlP().care?.85:1);t.lk=(t.lk||0)+k;C(a).pop=Math.max(.01,C(a).pop-k/1000)}
const _hurt1=hurt;hurt=function(u,d){const c=C(u.c),b=c.w[0];_hurt1(u,d);tlAdd(u.c,(b-c.w[0])*(TLX[u.c]||.55))};
const TLX={RU:.5,UA:.5};
// ——— рішення гравця ———
const TLA=[['Лише дорослі, від 27','Страху менше, людей теж менше.',.72,-5],['Від 25 років','Середній шлях.',1,0],['Від 18 років','Більше людей. Батьки в розпачі, менше молоді в майбутньому.',1.45,10]];
const TLW=[['Повістка й закон','Повільніше, зате чесно.',1,0],['Штрафи й арешт рахунків','Більше людей, більше злості.',1.18,4],['Хапати на вулиці','Найбільше людей зараз. Люди бояться виходити з дому, довіра падає.',1.4,11]];
const TLO=[['Казати правду','Боляче, але вам вірять.'],['Говорити частково','Числа називають рідко.'],['Приховувати','Страх менший, доки не витече. Тоді вдарить удвічі.']];
const TLS=[['Без строку','Люди не знають, коли додому.'],['Служба 24 місяці','Є кінець. Потрібна заміна.'],['18 місяців і відпустки','Дух вищий, людей на фронті менше.']];
const tlP=()=>W.tlp=W.tlp||{age:1,way:0,op:P().gov=='dem'?1:2,srv:0,care:0,out:tlDef(W.me)&&W.wars.some(w=>w.id==1&&w.D[0]==W.me)?1:0};
function tlSet(k,v){v=+v;const p=P(),q=tlP();if(W.op)return no('Ви в опозиції.');const L={age:TLA,way:TLW,op:TLO,srv:TLS}[k];if(!L&&!['care','out'].includes(k))return no('Невідомо.');if(L&&!L[v])return no('Невідомо.');if((q[k]||0)==v)return no('Так уже є.');if(!can('tl'+k,'',45))return no('Порядок щойно змінили. Знову можна '+dstr(W.cool['tl'+k])+'.');const o=q[k]||0;
 if(k=='age'||k=='way'){const d=v-o;p.tm.yth-=d*4;p.tm.pens-=d*2.5;if(k=='way'){p.tru=cl(p.tru-d*3,1,99);if(v==2)p.st=cl(p.st-2,1,99)}}
 if(k=='srv'){p.tm.mil+=(v-o)*4;p.tm.yth+=(v-o)*2;p.w[0]*=1-Math.max(0,v-o)*.035}
 if(k=='out'){p.tm.yth-=v?6:-4;if(v&&p.gov=='dem')p.tru=cl(p.tru-1.5,1,99)}
 if(k=='care')p.tm.mil+=v?5:-7;q[k]=v;return yes(k=='care'?(v?'Протези, лікування й житло для поранених оплачує держава.':'Програму скорочено.'):k=='out'?(v?'Чоловікам призовного віку закрито виїзд.':'Виїзд відкрито.'):L[v][0]+'.')}
function tlAmn(){const p=P(),t=C(W.me).tl;if(W.op)return no('Ви в опозиції.');if(!t||t.aw<1)return no('Немає кого повертати.');if(!can('tla','',365))return no('Амністію оголошують не частіше разу на рік: '+dstr(W.cool.tla)+'.');const b=t.aw*cl(.34-t.f*.0028+(tlP().srv?.08:0),.06,.4);t.aw-=b;p.w[0]+=b*.8;p.tm.mil-=1.5;return yes('Повернулося '+nfE(b*1000)+' осіб. Решта не вірить або вже далеко.')}
// бажання служити, %: страх, справедливість, гроші, мета війни
const tlWill=()=>{const p=P(),t=tlOf(W.me),q=tlP();return cl(78-t.f*.82+(tlDef(W.me)?14:-6)-(p.cor-40)*.18+prO().m*5+(q.srv*5)+(q.care?5:0)+(p.tru-50)*.12+tlMed()*.6,3,95)};
// пропаганда: діє, доки медіа вірять; після великих втрат слабшає
const tlMed=()=>{const p=P(),t=C(W.me).tl;return((W.prop||0)*3.2+(W.pnet||0)*2.6)*cl((p.mt||50)/60,.1,1.3)*cl(1.15-tlR(W.me)*.16,.25,1.15)};
const tlFear=(a)=>{const t=C(a).tl,me=a==W.me||hum(a),ws=warsWith(a),r=tlR(a);let f=8+24*Math.log(1+2*r)+Math.min(14,(t.lk||0)/C(a).pop*160)+Math.min(9,t.m*.16);if(tlDef(a))f-=9;const ad=ws.reduce((s,w)=>s+w.fr*(w.A.includes(a)?1:-1),0);f-=cl(ad*.25,-7,7);if(me){const p=P(),q=tlP();f+=TLA[q.age][3]*(prO().mob?1:.3)+TLW[q.way][3]*(prO().mob?1:.2)-(q.srv*4)-(q.care?4:0)-(q.op==2?8:q.op==1?3:0)-tlMed()*.55+(p.cor-45)*.08}else if(C(a).gov!='dem')f-=6;return cl(f,2,97)};
function tlMonth(){for(const a of PLAY){const c=C(a);if(!c||c.own)continue;const ws=warsWith(a);if(!ws.length){if(c.tl){const t=c.tl;t.f=Math.max(5,t.f-1.6);t.ev*=.9;t.aw*=.96;t.lk=0;t.m0=(t.m0||0)+1;if(hum(a))as(a,tlAfter);if(!hum(a)&&t.m0>60)delete c.tl}continue}
  const t=tlOf(a);t.m++;t.m0=0;
  // війни без людини: втрати за розміром армії й накалом
  if(!ws.some(w=>[...w.A,...w.D].some(hum))||!W.un.some(u=>u.c==a)){const n=ws.reduce((s,w)=>s+(w.A[0]==a||w.D[0]==a?(w.air?.0012:w.hold?.012:.009):.0008),0);tlAdd(a,c.w[0]*n)}
  const lk=t.lk;t.ls=lk;const go=t.vo*(t.m<4?.2:.07);t.vo=Math.max(0,t.vo-go-lk*.8);t.go=go;const F=hum(a)?as(a,()=>tlFear(a)):tlFear(a);const v=F===undefined?t.f:F;t.f=+(t.f+(v-t.f)*.16).toFixed(2);t.lk=0;
  if(hum(a))as(a,()=>tlMine(lk,go));else{c.w[0]+=go*.25;if(t.f>45){t.aw+=c.w[0]*(t.f-45)*.0001;t.ev=t.ev*.95+c.pop*1.2*(t.f/60)*.05*10;c.exh=cl(c.exh+(t.f-45)*.012,0,100)}c.gr-=Math.min(.03,lk/c.pop*.2)}}}
function tlMine(lk,go){const p=P(),me=W.me,t=C(me).tl,q=tlP(),r=prO(),fx=cl((t.f-42)/100,0,.55);
 if(t.m<5&&!t.r0){t.r0=1;p.rly=tlDef(me)?16:warsWith(me).every(w=>w.air)?3:7;news(tlDef(me)?'Черги до військкоматів: люди йдуть самі.':'Перші дні війни: прапори на вікнах, але не всі раді.',2,me)}
 p.rly=(p.rly||0)*.82;
 // добровольці
 p.w[0]+=go*(t.v0<800||t.m<30?.6:.3);
 // втечі з частин і ухилянти
 const aw=p.w[0]*fx*.028*(q.srv?.75:1);t.aw+=aw;p.w[0]-=aw*.1;const tg=(r.mob||inWar()&&t.v0>800?1:.15)*p.pop*62*(t.f/62)*TLA[q.age][2]*(q.out?1.05:.75);t.ev+=(tg-t.ev)*.08;if(!q.out&&r.mob&&t.f>45&&W.rf&&C(me).pop>1)rfFlow(me,p.pop*(t.f-45)*.000006);
 // правда й витік
 if(q.op==2&&rnd()<.03+lk/p.pop*.9+pressFree()*.0006){t.f=cl(t.f+9,0,99);p.tru=cl(p.tru-6,1,99);p.mt=cl((p.mt||50)-9,5,95);for(const g in p.tm)p.tm[g]-=1.5;news('Витік: справжні втрати більші, ніж казала влада. Загинуло близько '+nfE(t.k*1000)+'.',2,me)}
 if(q.op==0){p.tru=cl(p.tru+.15,1,99);p.mt=cl((p.mt||50)+.15,5,95)}
 // настрої й робочі руки
 const df=t.f-t.f0;p.tlm=-Math.max(0,df)*.16+(p.rly||0);if(t.f>40){p.tm.yth-=(t.f-40)*.018*(r.mob?1:.4);p.tm.pens-=(t.f-40)*.012}
 if(p.tlw0===undefined){p.tlw0=p.w[0]+(t.k+t.d*.6)+t.ev*.3}p.tlg=-cl(((p.w[0]+t.k+t.d*.6+t.ev*.3)-p.tlw0)/(p.pop*430)*42,-.5,4);
 // гроші: виплати родинам, пенсії, протези
 const pc=p.gdp/p.pop,ex=lk*pc*9/1000,old=t.v0>800?.25:1;const c=(ex*old+Math.max(0,t.d-(TL0[me]&&t.v0>800?TL0[me].d:0))*pc*.55/12/1000+(q.care?p.gdp*.0016/12:0));p.cash-=c;t.c=(c*12);
 // родини
 if(t.f>58&&lk/p.pop>.02&&rnd()<.09){p.prot=(p.prot||0)+3;p.tru=cl(p.tru-1,1,99);p.tm.pens-=1.5;news(pick(['Дружини й матері військових вийшли з вимогою назвати строк служби.','Матері полонених прийшли під стіни уряду.','Поранені ветерани кажуть, що місяцями чекають протезів.']),1,me)}
 const ms=[1,5,10,25,50,100,200,300,500,1000].find(x=>t.k>=x&&!(t.ms>=x)&&t.k<x*1.6);if(ms){t.ms=ms;news('Загинуло вже близько '+nfE(ms*1000)+' наших військових.',2,me)}}
function tlAfter(){const p=P(),t=C(W.me).tl,pc=p.gdp/p.pop;p.rly=(p.rly||0)*.8;p.tlm=(p.tlm||0)*.9;p.tlg=(p.tlg||0)*.97;const c=(t.d*pc*.55/12/1000)*(TL0[W.me]&&t.v0>800?.3:1)+(tlP().care?p.gdp*.0016/12:0);p.cash-=c;t.c=c*12;if(tlP().care)t.d*=.998}
const prNow2=()=>{const r=prO();return prNow0()+(r.mob?P().pop*.45*(W.laws.draft?1.2:1)*((.45+tlWill()/72)*TLA[tlP().age][2]*TLW[tlP().way][2]-1):0)};
