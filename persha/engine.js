// Рушій: жодного звернення до екрана, тому його можна перевіряти окремо.
let RNG=Math.random;const seedRng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
let W=null; // увесь стан партії
const ST={};WORLD.forEach(o=>ST[o.a]=o);
const PLAY=WORLD.filter(o=>o.pop).map(o=>o.a);const SOV=PLAY.filter(a=>!ST[a].dep);
const BL=k=>BLOCS[k]||W.xb[k];
const cl=(v,a,b)=>v<a?a:v>b?b:v,rnd=(a=1,b)=>b===undefined?RNG()*a:a+RNG()*(b-a),pick=a=>a[RNG()*a.length|0];
const C=a=>W.c[a],P=()=>W.c[W.me],N=a=>ST[a].n;
const key=(a,b)=>a<b?a+b:b+a;
const BASE={};const BKEYS=Object.keys(BLOCS).filter(k=>BLOCS[k].r);
{const pr={};PAIRS.forEach(([p,v])=>pr[key(...p)]=v);
 const wst='Western Europe,Northern Europe,Southern Europe,North America,Australia and New Zealand'.split(',');
 for(let i=0;i<PLAY.length;i++)for(let j=i+1;j<PLAY.length;j++){const a=PLAY[i],b=PLAY[j],A=ST[a],B=ST[b],k=key(a,b);
  if(k in pr){BASE[k]=pr[k];continue}
  let v=5+(DX[k]?-12:0)+(FX[k]?14:0);for(const q of BKEYS){const m=BLOCS[q].m;if(m.includes(a)&&m.includes(b))v+=BLOCS[q].r*(v>45?.2:v>28?.45:1)}
  if(A.dep==b||B.dep==a){BASE[k]=A.dep==b?12-A.sup*.35|0:12-B.sup*.35|0;continue}
  if(A.rg==B.rg)v+=6;if(A.g=='dem'&&B.g=='dem')v+=6;else if((A.g=='aut')!=(B.g=='aut'))v-=8;
  if(wst.includes(A.rg)&&wst.includes(B.rg))v+=10;
  for(const[x,y]of[[A,b],[B,a]])for(const[z,p]of x.px||[])if(z==y)v+=Math.min(12,p*.6);
  const w=c=>BLOCS.NATO.m.includes(c)||BLOCS.EU.m.includes(c);
  if((a=='RU'&&w(b))||(b=='RU'&&w(a)))v-=62;if((a=='BY'&&w(b))||(b=='BY'&&w(a)))v-=40;
  if((a=='UA'&&w(b))||(b=='UA'&&w(a)))v+=26;
  if((a=='KP'||b=='KP')&&v<30)v-=25;if((a=='IL'||b=='IL')&&(BLOCS.ARAB.m.includes(a)||BLOCS.ARAB.m.includes(b)))v-=30;
  BASE[k]=cl(Math.round(v),-90,88)}}
const rel=(a,b)=>a==b?100:cl((BASE[key(a,b)]||0)+(W.rd[key(a,b)]||0),-100,100);
const addRel=(a,b,v)=>{if(a!=b){const k=key(a,b);W.rd[k]=cl((BASE[k]||0)+(W.rd[k]||0)+v,-100,100)-(BASE[k]||0)}};
const has=(t,a,b)=>!!W.tr[t+key(a,b)];
const setT=(t,a,b,v)=>{const k=t+key(a,b);if(v)W.tr[k]=1;else delete W.tr[k]};
const sanc=(a,b)=>!!W.sa[a+'>'+b];
const alive=()=>PLAY.filter(a=>!C(a).own);
const blocsOf=a=>Object.keys(W.bl).filter(k=>W.bl[k].includes(a));
const allies=a=>{const s=new Set();for(const k in W.bl)if(BL(k).def&&W.bl[k].includes(a))W.bl[k].forEach(x=>s.add(x));for(const x of alive())if(has('A',a,x))s.add(x);s.delete(a);return[...s].filter(x=>!C(x).own)};
const warOf=(a,b)=>W.wars.find(w=>(w.A.includes(a)&&w.D.includes(b))||(w.A.includes(b)&&w.D.includes(a)));
const warsWith=a=>W.wars.filter(w=>w.A.includes(a)||w.D.includes(a));
function news(t,imp=0,cc){if(W.pub&&W.hum){for(const h in W.hum)if(h!=W.me){const c=W.ctx[h];if(c&&c.news){c.news.unshift({d:W.day,t,i:imp,c:cc});if(c.news.length>140)c.news.length=140}}}W.news.unshift({d:W.day,t,i:imp,c:cc});if(W.news.length>140)W.news.length=140;if(imp&&hook.news)hook.news(t,imp,cc)}
const yes=m=>({ok:true,m}),no=m=>({ok:false,m});
const hook={}; // екран підписується: news, event, end, vote
// кілька гравців: особистий стан кожного лежить окремо, as(країна, дія) підставляє його на час дії
const CTX=['laws','tech','rs','rp','pj','arm','cool','hist','used','q','ev','prop','stat','score','over','bt','bs','cut','rec','cand','news','diff','op','conf','prom','cn','laws0','cl','pnet','bq','ins','ap','nm','ag','agi','dg','av','ol','pw','dirt','dipr','bz','sm','smi','bzl','gnn','mand','bd','bi','am','amq','lw','rgx','mtl','io'];
const ctxSave=a=>{const o={};CTX.forEach(k=>o[k]=W[k]);W.ctx[a]=o},ctxLoad=a=>{const o=W.ctx[a]||{};CTX.forEach(k=>W[k]=o[k])};
function as(a,f){if(!W.hum||a==W.me)return f();const o=W.me;ctxSave(o);ctxLoad(a);W.me=a;try{return f()}finally{ctxSave(a);ctxLoad(o);W.me=o}}
const humans=()=>W.hum?Object.keys(W.hum):[W.me];
const push=(a,ev)=>as(a,()=>{(W.q=W.q||[]).push(ev)});
const T0=Date.UTC(2027,0,1);
const dateOf=(d=W.day)=>new Date(T0+d*864e5);

function newGame(me,diff=1){
 W={v:2,me,diff,day:0,c:{},rd:{},tr:{},sa:{},bl:{},xb:{},wars:[],news:[],oil:90,horm:1,tension:62,temp:1.48,q:[],ev:null,laws:{},tech:{},rs:null,rp:0,pj:[],arm:[],cool:{},hist:[],score:0,over:null,stat:{laws:0,wars:0,treat:0},used:{},acc:{...EUACC},prop:0};
 for(const k in BLOCS)W.bl[k]=BLOCS[k].m.filter(a=>ST[a]&&ST[a].pop);
 for(const a of PLAY){const s=ST[a],e=ELS[a];W.c[a]={gdp:s.gdp,g0:cl(s.gl===undefined?s.gr*.45+1.3:s.gl*.85+.2,.3,6),gr:s.gr,inf:s.inf,un:s.un,debt:s.gdp*s.db/100,pop:s.pop,w:[...s.w],st:s.g=='dem'?62:s.g=='mon'?66:54,gov:s.g,own:s.dep&&a!=me?s.dep:null,exh:0,civ:CIV[a]||0,sup:s.sup||0,cr:COU0[a]||(BLOCS.EU.m.includes(a)||BLOCS.NATO.m.includes(a)||['JP','KR','TW','AU','NZ','CH'].includes(a)?'W':'N'),ei:e?e[1]*30.4|0:(a.charCodeAt(0)%2?48:60)*30.4|0,inf2:0};
  const c=W.c[a];c.el=s.g=='dem'?(e?e[0]:Math.round(rnd(200,1700))):0;if(c.civ>40)c.st=cl(70-c.civ*.55,12,60)}
 if(ST[me].dep)W.c[me].dep=ST[me].dep;
 for(const[x,y]of PACTS)W.tr['A'+key(x,y)]=1;W.tr['T'+key('CN','PK')]=1;
 for(const b in BLOCS)if(BLOCS[b].ft)W.bl[b].forEach((x,i)=>W.bl[b].slice(i+1).forEach(y=>W.tr['T'+key(x,y)]=1));
 W.bl.EU.forEach(x=>EUFTA.forEach(y=>W.tr['T'+key(x,y)]=1));
 const ex=t=>t.split(' ').flatMap(x=>BLOCS[x]?W.bl[x]:[x]);for(const[f,t]of SANC)ex(f).forEach(x=>ex(t).forEach(y=>{if(x!=y)W.sa[x+'>'+y]=1}));
 W.wid=1;for(const w of WARS0){W.wars.push({id:W.wid++,A:[...w.A],D:[...w.D],fr:w.fr,day:-w.days,off:0,hold:w.hold,air:w.air});C(w.A[0]).exh=w.ex[0];C(w.D[0]).exh=w.ex[1];[...w.A].forEach(x=>w.D.forEach(y=>{delete W.tr['T'+key(x,y)];W.sa[x+'>'+y]=W.sa[y+'>'+x]=1}))}
 W.pvv=3;theaterInit();initPlayer(me,1);return W}
function initPlayer(me,first){const diff=W.diff;
 W.bt=alive().filter(a=>has('T',me,a));W.bs=alive().filter(a=>sanc(a,me));
 // держава гравця
 const s=ST[me],p=P(),R=s.r,X=Math.max(.07,Math.min(s.x-Math.min(s.m,s.x*50)/100-s.db*.0002,s.r+.03));
 const k=R/.3;p.tax={};TAXES.forEach(([q,,d])=>p.tax[q]=Math.round(d*cl(k,.5,1.6)));{const T=(STATE[me]||{}).tax;if(T)['inc','vat','corp'].forEach((q,i)=>p.tax[q]=T[i])}p.tax0={...p.tax};
 p.sp={};SPEND.forEach(([q,,f])=>p.sp[q]=+(X*f*100).toFixed(2));p.sp0={...p.sp};p.mil=s.m;p.mil0=s.m;
 const rich=cl(Math.log10(s.gdp*1000/s.pop)*28-68,8,86);p.q=realQ(me,rich);p.q0={...p.q};
 p.rate=s.rt!==undefined?s.rt:cl(Math.round(Math.min(s.inf,60)*.8+2),1,45);p.r0=p.rate;p.i0=s.inf;p.u0=s.un;p.cash=s.gdp*(diff==0?.05:diff==1?.03:.015);
 p.ap={};const b=diff==0?60:diff==1?54:48;GROUPS.forEach(([g])=>p.ap[g]=b+rnd(-5,5));p.tm={};GROUPS.forEach(([g])=>p.tm[g]=0);
 polInit(me);p.gt=0;p.it=0;p.cor=cor0Of(me);p.cor0=undefined;p.net=null;p.jail=0;if(p.el&&p.el<45)p.el=p.el+p.ei;p.min={};MINS.forEach(([k])=>p.min[k]=mkMin());p.min0={};for(const k in p.min)p.min0[k]=p.min[k].sk;p.civ0=p.civ;p.auto2=0;p.camp=0;p.lm={};p.pow=0;p.sci=0;p.intel=0;p.shield=0;p.armsk=0;
 if(LAWP[me])W.bq=LAWP[me].filter(x=>!W.laws[x[0]]).map(([k,t,y])=>({k,on:1,yes:y,up:null,d0:0,st:'wait',t})); W.hist=[];monthPlayer(true);W.hist=[];snap();
 refInit(me);if(p.gov!='dem')pilInit();p.ind=null;indInit();peaceUnits(me);W.wars.forEach(w=>{if(!w.air&&(w.A[0]==me||w.D[0]==me))warUnits(w)});
 W.news=NEWS0.map(([d,t,c])=>({d,t,i:1,c}));news('Ви очолили державу. Перший робочий день.',0,me)}
const blankCtx=()=>({laws:{},tech:{},rs:null,rp:0,pj:[],arm:[],cool:{},hist:[],used:{},q:[],ev:null,prop:0,stat:{laws:0,wars:0,treat:0},score:0,over:null,news:[],diff:W.diff,op:null,conf:null});
function addHuman(a){if(!W.hum){W.hum={[W.me]:1};W.ctx={}}if(W.hum[a])return;W.hum[a]=1;W.ctx[a]=blankCtx();const c=C(a);if(c.own&&ST[a].dep){c.dep=ST[a].dep;c.own=null}as(a,()=>initPlayer(a))}

const MINS=[['fin','Фінансів'],['for','Закордонних справ'],['def','Оборони'],['pol','Внутрішніх справ'],['health','Охорони здоров’я'],['edu','Освіти й науки'],['soc','Соціальної політики'],['infra','Інфраструктури'],['eco','Енергетики та довкілля'],['cult','Культури й туризму']];
const mkMin=(q=0)=>({n:mkName(W.me,rnd,rnd()<.33),sk:Math.round(cl(rnd(30,78)+q,20,95)),loy:Math.round(rnd(35,90)),age:Math.round(rnd(34,68))});
const dm=k=>P().min[k].sk-P().min0[k];
function hireMin(k,m){const p=P(),o=p.min[k];p.min[k]=m;(p.pty||[]).forEach(q=>{if(q.g&&!q.me)q.l=cl(q.l-5,0,100)});if(o.loy>70)p.tm.pub-=1;W.cool['min'+k]=W.day+120;news('Новий міністр: '+MINS.find(x=>x[0]==k)[1]+'. Фаховість '+m.sk+'.',0,W.me)}
const eff=()=>{ // сума постійних ефектів законів
 const r={g:0,i:0,u:0,rev:0,x:0,cor:0,st:0,a:{},q:{}};const B=W.laws0||{};for(const l of allLaws()){let m=(W.laws[l.k]?1:0)-(B[l.k]?1:0);if(!m)continue;if(l.inst&&m>0)m*=instK(l.k);const lw=(W.lw||{})[l.k];if(lw&&m>0)m*=lw.m;const e=l.e;for(const k of['g','i','u','rev','x','cor','st'])r[k]+=(e[k]||0)*m*(k=='cor'&&e[k]<0?cl((P().cor0||50)/60,.15,1.25):1);for(const g in e.a||{})if(!(lw&&lw.x==g&&e.a[g]*m<0))r.a[g]=(r.a[g]||0)+e.a[g]*m;for(const g in e.q||{})r.q[g]=(r.q[g]||0)+e.q[g]*m}return r};
const TW={inc:.32,vat:.32,corp:.14,cust:.06,exc:.16};
function budget(){const p=P(),s=ST[W.me],e=eff(),b={};let rev=0,r0=0;
 for(const[k]of TAXES){const t=p.tax[k],t0=p.tax0[k],T0=Math.max({inc:22,vat:16,corp:20,cust:4,exc:8}[k]*.6,t0),L=x=>x*(1-Math.pow(x/100,1.6)),u=(s.r-(p.div0||0))*TW[k]/L(T0);r0+=u*L(t0);b[k]=p.gdp*u*L(t)*(1-(p.cor-p.cor0||0)*.003+dm('fin')*.0015);rev+=b[k]}
 b.oth=p.gdp*Math.max(0,s.r-(p.div0||0)-r0);rev+=b.oth;const oilS=OIL[W.me]||0;b.oil=p.gdp*oilS*.35*(W.oil/72-1);b.law=p.gdp*(e.rev+txDelta().r);b.jus=jusGain();rev+=b.oil+b.law+b.jus;
 const d=p.debt/p.gdp,ir=cl(1.6+Math.min(d,1)*1.1+Math.max(0,d-Math.max(.9,s.db/100+.08))*5+(p.rate-3)*.12+(100-p.st)*.012+(p.dflt?3:0),1,24);
 b.int=p.debt*ir/100*.62;b.ir=ir;let exp=0;for(const[k]of SPEND){b['s_'+k]=p.gdp*p.sp[k]/100;exp+=b['s_'+k]}
 b.mil=p.gdp*p.mil/100;b.lawx=p.gdp*e.x;let aid=0;if(warsWith(W.me).length)for(const a of alive())if(a!=W.me&&rel(a,W.me)>32&&warsWith(W.me).some(w=>w.D[0]==W.me)&&C(a).gdp>p.gdp*.3)aid+=C(a).gdp*.0014;
 b.aid=Math.min(aid,p.gdp*.16);b.prop=p.gdp*([0,.0008,.0018,.0035][W.prop||0]*.6+[0,.0005,.0011,.0022][W.pnet||0]*.6);exp+=b.prop;if(W.bl.EU.includes(W.me)&&p.gdp/p.pop<24){b.eu=p.eufr?0:p.gdp*.012;rev+=b.eu}b.div=divs();b.sub=indCost();rev+=b.aid+b.div;b.mnt=p.mnt||0;b.binc=p.binc||0;rev+=b.binc;exp+=b.mil+b.lawx+b.int+b.sub+b.mnt;b.rev=rev;b.exp=exp;b.bal=rev-exp;b.d=d;return b}
const approval=()=>{const p=P();return GROUPS.reduce((s,[g,,w])=>s+p.ap[g]*w,0)};
function target(){const p=P(),e=eff(),t={};const dt=k=>p.tax[k]-p.tax0[k],dq=k=>p.q[k]-p.q0[k],w=warsWith(W.me);
 let c=(W.diff==0?56:W.diff==1?51:46)+(p.gr-2)*1.6-(p.un-p.u0)*1.5-Math.max(0,p.inf-Math.max(4,p.i0*.8))*.7+(p.st-60)*.08-(p.cor-(p.cor0||p.cor))*.12+(p.ndb||0);
 if(w.length){const def=w.some(x=>x.D[0]==W.me);c+=def?6-Math.max(0,p.exh-40)*.12:w.every(x=>x.air)?-1.5-p.exh*.07:-3-p.exh*.16}
 t.work=c-dt('inc')*1.1-dt('vat')*.9-dt('exc')*.3+dq('health')*.25+dq('infra')*.2+dq('soc')*.15;
 t.pens=c-dt('vat')*1.1-dt('exc')*.4+dq('soc')*.55+dq('health')*.45-Math.max(0,p.inf-6)*.4;
 t.yth=c+dq('edu')*.45+dq('cult')*.15+dq('eco')*.15-(p.un-p.u0)*1.2-dt('inc')*.5;
 t.biz=c-dt('corp')*1.4-dt('cust')*.5-dt('inc')*.4+dq('infra')*.25+dq('pol')*.15-(p.rate-p.r0)*.7+(p.gr-2)*1.5;
 t.pub=c+(dq('health')+dq('edu')+dq('pol')+dq('soc'))*.16-dt('inc')*.6;
 t.mil=c+(p.mil-p.mil0)/Math.max(1,p.mil0)*26-(w.length?p.exh*.1:0);
 {const x=txDelta().a;for(const g in x)t[g]+=x[g]}for(const g in t)t[g]=cl(t[g]+(e.a[g]||0)+p.tm[g],2,98);return t}
function monthPlayer(init){const p=P(),e=eff(),m=p.lm;if(p.cor0===undefined)p.cor0=p.cor;
 // якість секторів
 for(const[k]of SPEND){const rt=p.sp[k]/Math.max(.05,p.sp0[k]);const tg=cl(p.q0[k]+55*Math.log2(cl(rt,.2,4))*(1-p.cor*.003)+dm(k)*.18+(e.q[k]||0)+(m['q_'+k]||0),2,99);p.q[k]+=(tg-p.q[k])*.05}
 if(!init)indMonth();const b=budget();const bt=TAXES.reduce((s,[k])=>s+(p.tax[k]-p.tax0[k])*TW[k],0);
 let sp=0;for(const[k]of SPEND)sp+=p.sp[k]-p.sp0[k];
 let trade=0,san=0;for(const a of alive())if(a!=W.me){const sh=Math.min(1,C(a).gdp/20000);const t0=W.bt.includes(a),s1=W.bs.includes(a);if(has('T',W.me,a)&&!t0)trade+=sh*.9+.015;if(!has('T',W.me,a)&&t0)trade-=sh*1.1+.02;if(sanc(a,W.me)&&!s1)san+=sh*2.6*(1+(ST[W.me].px||[]).filter(x=>x[0]==a).reduce((s,x)=>s+x[1],0)/15);if(!sanc(a,W.me)&&s1)trade+=sh*.8}
 const w=warsWith(W.me);let wd=0;for(const x of w){const d=x.D[0]==W.me;wd+=(d?1.2:.5)+(d?Math.max(0,x.fr-(x.hold?19:0)):Math.max(0,-x.fr))*.05}
 const oilS=OIL[W.me]||OIM[W.me]||-.02;
 let g=p.g0+(m.g||0)+e.g+cl(trade*.45,-4,1.6)-Math.min(9,san)-bt*.12+cl(sp*.07,-1.2,1)-(p.rate-p.r0)*.09-Math.max(0,p.inf-12)*.05+((p.q.infra-p.q0.infra)+(p.q.edu-p.q0.edu)+(p.q.pol-p.q0.pol)*.5)*.022-Math.max(0,b.d-1.2)*.8-(p.cor-p.cor0)*.02-wd+oilS*(W.oil/72-1)*8+p.gt-(p.civ-p.civ0*.5)*.035-(W.horm&&HORM.includes(W.me)?2.5:0)-(W.laws.closed&&!W.laws0.closed?1.2:0)+(p.indg||0)+(p.invg||0)+(p.bizg||0)+(p.fxg||0)+cbGr()+(p.wkg||0);
 p.pg=g;if(init){p.budget=b;return}
 p.gr+=(g+rnd(-.3,.3)-p.gr)*.12;p.gdp*=1+p.gr/1200;p.pop*=1+popGr(W.me);
 const def=-b.bal/p.gdp*100,df0=Math.max(2,(ST[W.me].x-ST[W.me].r)*100+2);
 const it=Math.max(-.5,Math.min(p.i0,4+p.i0*.35)+e.i+(m.i||0)-(p.rate-p.r0)*.45+(def-df0)*.18+(p.gr-3)*.15+(W.oil/90-1)*2.2+p.it+san*.6+(p.indi||0)+(p.fxi||0)+cbInf());p.inf+=(it-p.inf)*.09;
 const ut=cl(p.u0-(p.gr-Math.max(1,p.g0))*.55+e.u+(m.u||0),.8,45);p.un+=(ut-p.un)*.08;
 p.cash+=b.bal/12;if(p.cash<0){const need=-p.cash+p.gdp*.004;p.debt+=need;p.cash+=need;if(!p.auto)news('Казна порожня: уряд автоматично бере позики.',1,W.me);p.auto=1}else if(p.cash>p.gdp*.01)p.auto=0;
 p.budget=b;p.gt*=.86;p.it*=.8;for(const k in p.tm)p.tm[k]*=.9;p.cor=cl(p.cor+((p.cor0+e.cor+(m.cor||0)-(p.q.pol-p.q0.pol)*.3)-p.cor)*.06,2,95);
 civMonth();if(!W.op)propMonth();promMonth();polMonth();const t=target();for(const k in t)p.ap[k]+=(t[k]-p.ap[k])*.16+rnd(-.6,.6);
 const ap=approval();p.st=cl(p.st+((ap*.65+22+e.st+(p.q.pol-p.q0.pol)*.2-(w.length?p.exh*.1:0)-(b.d>Math.max(1.8,ST[W.me].db/100+.6)?8:0)-p.civ*.22)-p.st)*.07,1,99);
 // наука
 const sp2=(1+p.sci)*(.5+p.q.edu/60)*(p.sp.edu/Math.max(.05,p.sp0.edu));W.rp+=2.2*sp2;p.rps=2.2*sp2;
 if(W.rs){const x=TECH.find(z=>z.k==W.rs);if(W.rp>=x.p){W.rp-=x.p;W.tech[x.k]=1;apply(x.e,1);news('Наука: завершено «'+x.n+'».',1,W.me);W.rs=null}}
 // будівництво
 W.pj=W.pj.filter(j=>{if(--j.l>0)return true;const x=PROJ.find(z=>z.k==j.k);apply(x.e,1);W.used['p_'+j.k]=(W.used['p_'+j.k]||0)+1;news('Збудовано: '+x.n+'.',1,W.me);{const L=provsOf(W.me).filter(i=>ctl(i)==W.me);if(L.length)(p.sites=p.sites||[]).push([j.k,j.p!==undefined&&lo(j.p)==W.me?j.p:pick(L)])}if(j.k=='nuke'){W.tension+=15;alive().forEach(a=>{if(a!=W.me){addRel(a,W.me,-22);if(rel(a,W.me)<-5&&C(a).gov=='dem')W.sa[a+'>'+W.me]=1}})}return false});
 W.arm=W.arm.filter(j=>{if(--j.l>0)return true;const i=ARMS.findIndex(z=>z[0]==j.k);p.w[i]+=j.n;return false});
 // армія: утримання
 const rt=p.mil/Math.max(.2,p.mil0);if(rt<.85){for(let i=0;i<6;i++)p.w[i]*=1-(.85-rt)*.012}
 if(b.d>Math.max(3.2,ST[W.me].db/100+1)&&!W.used.def){W.used.def=1;p.dflt=1;p.debt*=.55;p.gt-=5;p.it+=9;for(const k in p.tm)p.tm[k]-=18;news('Дефолт! Держава не може платити за боргами.',2,W.me)}
 snap();score();
 if(W.op){oppMonth();aiGov();if(W.op&&p.gov=='dem'&&W.day>=p.el&&!warsWith(W.me).some(w=>w.D[0]==W.me&&!w.air))oppElection();else if(W.op&&ap<15&&p.gov=='dem'&&p.el-W.day>90){p.el=W.day+60;news('Уряд падає: дострокові вибори за два місяці.',2,W.me)}return}
 if(!W.over){if(p.gov=='dem'&&W.day>=p.el)election();
  else if(ap<17&&p.st<26&&rnd()<.22)end(p.gov=='dem'?'Парламент оголосив імпічмент':'Державний переворот','Народ і еліти відвернулися від вас: рейтинг '+Math.round(ap)+'%, стабільність '+Math.round(p.st)+'%.');
  else if(p.ap.mil<16&&rnd()<.12)end('Військовий переворот','Генерали взяли владу. Армія не вибачила зневаги.')}
 if(!W.over&&rnd()<(W.diff==2?.34:.27))fireEvent()}
function apply(e,perm){const p=P(),m=p.lm;if(e.cash)p.cash+=e.cash*p.gdp;if(e.gr)p.gt+=e.gr;if(e.inf)p.it+=e.inf;if(e.st)p.st=cl(p.st+e.st,1,99);
 for(const g in e.a||{}){p.tm[g]+=e.a[g]*(perm?1:1.3);p.ap[g]=cl(p.ap[g]+e.a[g]*.5,1,99)}
 for(const k in e.q||{}){m['q_'+k]=(m['q_'+k]||0)+e.q[k];}
 if(e.cor)m.cor=(m.cor||0)+e.cor;if(e.g)m.g=(m.g||0)+e.g;if(e.i)m.i=(m.i||0)+e.i;if(e.u)m.u=(m.u||0)+e.u;
 if(e.sci>1)W.rp+=e.sci;else if(e.sci)p.sci+=e.sci;for(const k of['pow','intel','shield'])if(e[k])p[k]+=e[k];if(e.arms)p.armsk=Math.min(.36,p.armsk+e.arms);if(e.nuke)p.w[6]+=e.nuke;
 if(typeof e.rel=='number')alive().forEach(a=>addRel(a,W.me,e.rel));else if(e.rel&&e.rel.dem)alive().forEach(a=>C(a).gov=='dem'&&addRel(a,W.me,e.rel.dem))}
function snap(){const p=P();W.hist.push([+p.gdp.toPrecision(5),+approval().toFixed(1),+p.inf.toFixed(1),+p.un.toFixed(1),+(p.debt/p.gdp*100).toFixed(1)]);if(W.hist.length>240)W.hist.shift()}
function score(){const p=P(),h=W.hist[0]||[p.gdp,50,0,0,50];W.score=Math.round(500+(p.gdp/h[0]-1)*2200+(approval()-50)*7+(p.st-55)*4-Math.max(0,p.debt/p.gdp*100-h[4])*4+Object.keys(W.tech).length*45+PLAY.filter(a=>C(a).own==W.me).length*120+W.stat.treat*12+Math.min(400,W.day/9))}
function fireEvent(){if(W.ev)return;const near=W.wars.some(w=>[...w.A,...w.D].some(x=>(ST[W.me].nb||[]).includes(x)));
 const l=EVENTS.filter(e=>(W.used['e_'+e.k]||-999)<W.day-700&&(!e.c||e.c())&&(e.k!='refug'||near)&&(e.k!='corr'||P().cor>22)&&(e.k!='gen'||P().ap.mil<55)&&(e.k!='prot'||P().ap.yth<52));if(!l.length)return;const e=pick(l);W.used['e_'+e.k]=W.day;W.ev={t:'home',k:e.k};hook.event&&hook.event()}
function answer(i){const v=W.ev;W.ev=null;if(!v)return;if(v.t=='veto'){vetoAns(v,i);return}if(v.t=='meet'){meetAns(v,i);return}if(v.t=='bizl'){bzAns(v,i);return}if(v.t=='wk'){wkAns(v,i);return}if(v.t=='bk'){bkAns(v,i);return}if(v.t=='ask2'){ask2Ans(v,i);return}if(v.t=='olig'||v.t=='scan'){olAns(v,i);return}if(v.t=='org'||v.t=='orgv'){orgAns(v,i);return}if(v.t=='trial'||v.t=='press'||v.t=='own'){jusAns(v,i);return}if(v.t=='sign'||v.t=='pbill'){refAns(v,i);return}if(v.t=='conf'||v.t=='riot'||v.t=='court'||v.t=='leave'){polAns(v,i);return}if(v.t=='corp'||v.t=='fdi'){corpAns(v,i);return}if(v.t=='deb'||v.t=='bill'){oppAns(v,i);return}if(v.t=='deal'){if(i==0&&W.wars.some(w=>w.id==v.w))confSign(v.cf);else{addRel(v.a,W.me,-6);tell(v.a,'Відмова від мирної угоди: '+N(W.me)+'.',1)}return}if(v.t=='indep'){indepVote(v.a,i);return}if(v.t=='meddle'){const p=P();if(i==0){p.cash-=p.gdp*.0008;news('Контррозвідка зупинила втручання у вибори.',0,W.me)}else if(i==1){addRel(v.a,W.me,-15);p.camp-=1.5}else p.camp-=4.5;return}if(v.t=='home'){const e=EVENTS.find(x=>x.k==v.k);i=Math.min(i,e.o.length-1);apply(e.o[i][1]);news(e.n+': «'+e.o[i][0]+'».',0,W.me)}else offerAnswer(v,i==0)}
// вибори
function election(){const p=P();if(warsWith(W.me).some(w=>w.D[0]==W.me&&!w.air)){p.el=W.day+30;p.mart=1;return}if(p.mart){p.mart=0;p.el=W.day+180;news('Воєнний стан завершено. Вибори призначено через пів року.',1,W.me);return}
 const r=cl(rigVote(cl(approval()+p.camp+rnd(-5,5),5,95)),5,97);p.camp=0;p.el=W.day+p.ei;if(W.laws.term){p.trm=(p.trm||0)+1}
 p.pty&&newParl(r-approval());const pm=/^P[MK]/.test(formOf(W.me)||'');if(pm&&p.pty?p.seats>50||findPartner():r>=50){news('Вибори виграно. '+(pm?'':'За вас '+r.toFixed(1).replace('.',',')+'% голосів. ')+'Місць у парламенті: '+p.seats+'%.',2,W.me);W.stat.terms=(W.stat.terms||0)+1}
 else end('Вибори програно','За вас проголосували '+r.toFixed(1).replace('.',',')+'%. Нова влада складає присягу.',1)}
function end(t,d,opp){if(W.op&&opp)return;W.over={opp:opp||0,t,d,day:W.day,score:W.score};hook.end&&hook.end()}
function setPol(k,v){const p=P(),[g,q]=k.split('.');v=+v;if(g=='tax')p.tax[q]=v;if(g=='sp')p.sp[q]=v;if(g=='mil')p.mil=v;if(g=='rate'){if(['us','un'].includes(fxMode(W.me))||cbInd())return;p.rate=v}}
function setProp(i){W.prop=+i}
function setRes(k){W.rs=k}
function setAuto(v){P().auto=+v;if(+v)W.un.forEach(u=>{if(u.c==W.me)u.man=0})}
function money(k,f){return k=='b'?(borrow(+f)?yes('Гроші надійшли в казну.'):no('Інвестори більше не дають у борг.')):(repay(+f)?yes('Частину боргу повернено.'):no('Немає чим платити.'))}
function doAct(k,b){return ACT[k].f(b)}
function doWar(b){if(P().dep||warOf(W.me,b)||warGate(b))return;return declare(W.me,b)&&1}
function campaign(){const p=P(),c=p.gdp*.0008;if(p.cash<c||p.camp>=8)return false;p.cash-=c;p.camp+=2;return true}
// закони
const lawSupport=l=>tally(l).yes;
function voteLaw(k){const l=LAW(k),p=P();if(!l)return null;if(pend(k))return null;if((W.cool[k]||0)>W.day)return null;W.cool[k]=W.day+90;const on=!W.laws[k];
 if(p.gov!='dem'){const bl=pilBlock(l,on);if(bl){W.cool[k]=W.day+45;return{ok:false,yes:0,dec:true,m:bl}}const s=lawPop(l)*(on?1:-1)+(on?0:100);if(s<45)p.st=cl(p.st-(45-s)*.25,1,99);delete W.cool[k];const b=enact(l,on,{st:'wait',yes:100});return{ok:true,yes:100,dec:true,till:b.t}}const v=tally(l,1);delete W.cool['lob_'+k];if(v.ok){delete W.cool[k];enact(l,on,{yes:v.yes,up:v.up})}else news((v.lowOk?(STATE[W.me].up||'Верхня палата')+' відхиляє: ':'Парламент відхилив: ')+l.n+'.',0,W.me);return v}
function setLaw(l,on){const p1=1;if(on)W.laws[l.k]=1;else delete W.laws[l.k];W.stat.laws++;const e=l.e;if(on){if(e.cash&&!W.used['l_'+l.k]){P().cash+=P().gdp*e.cash;W.used['l_'+l.k]=1}if(e.rel)apply({rel:e.rel})}else if(e.rel&&W.laws0&&W.laws0[l.k]&&!W.used['r_'+l.k]){W.used['r_'+l.k]=1;const q=e.rel.dem;apply({rel:q?{dem:-q}:-e.rel})}if(p1&&W.laws0&&W.laws0[l.k]&&on)W.used['r_'+l.k]=0;pilHit(l,on);if(l.once&&on)W.used['o_'+l.k]=1;news((on?'Ухвалено: ':'Скасовано: ')+l.n+'.',0,W.me)}
function lobby(k){const p=P(),c=p.gdp*.0004;if(p.cash<c||(W.cool['lob_'+k]||0)>=12)return false;p.cash-=c;W.cool['lob_'+k]=(W.cool['lob_'+k]||0)+4;p.cor=cl(p.cor+.4,0,95);return true}
const projCost=x=>P().gdp*x.c/100*(x.k=='npp'&&W.laws.nuke_e?.67:1);
function startProj(k,pv){const x=PROJ.find(z=>z.k==k),p=P(),c=projCost(x);if(p.cash<c||W.pj.length>=4||(x.once&&(p.w[6]>0||W.pj.some(j=>j.k==k))))return false;p.cash-=c;{const j={k,l:x.mo,m:x.mo};if(pv!==undefined&&pv!==''&&(lo(+pv)==W.me||myC(+pv)))j.p=+pv;W.pj.push(j)}return true}
const armPrice=a=>a[3]*(1-P().armsk)*(.35+.65*cl(P().gdp*1000/P().pop/45000,.12,1.3));
function buyArms(k,mul=1){const a=ARMS.find(z=>z[0]==k),p=P(),c=armPrice(a)*mul;if(p.cash<c)return false;p.cash-=c;W.arm.push({k,n:a[2]*mul,l:Math.max(1,Math.round(a[4]*(k=='tr'&&W.laws.draft?.5:1)*(1-p.armsk))),m:a[4]});return true}
const borrow=f=>{const p=P();if((p.debt+p.gdp*f)/p.gdp>3)return false;p.debt+=p.gdp*f;p.cash+=p.gdp*f;return true};
const repay=f=>{const p=P(),x=Math.min(p.gdp*f,p.debt,p.cash);if(x<=0)return false;p.debt-=x;p.cash-=x;return true};
// сила
const WG=[1,.09,.55,.9,.7,.1];
function power(a){const c=C(a),t=.55+.75*cl(Math.log10(c.gdp*1000/c.pop)-2.9,0,2)/2;let s=0;for(let i=0;i<6;i++)s+=c.w[i]*WG[i];return s*t*(c.min?1+(c.pow||0)+(c.min.def.sk-c.min0.def)*.004:1)*(1-c.exh*.004)*(c.dk||1)}
const dist=(a,b)=>{const r=Math.PI/180,[x,y]=ST[a].ll,[u,v]=ST[b].ll;return 6371*Math.acos(cl(Math.sin(y*r)*Math.sin(v*r)+Math.cos(y*r)*Math.cos(v*r)*Math.cos((x-u)*r),-1,1))};
const reach=(a,b)=>{if(ST[a].nb.includes(b)||ST[b].nb.includes(a))return 1;if(W.pv&&PROV.some(p=>ctl(p.i)==a&&p.nb.some(j=>ctl(j)==b)))return .95;const nav=cl(C(a).w[3]/260,0,1);return cl((.18+nav*.5)*(1-dist(a,b)/26000),.05,.7)};
function declare(a,b,why){if(warOf(a,b)||C(a).own||C(b).own)return;const w={id:W.wid++,A:[a],D:[b],fr:0,day:W.day,off:0};W.wars.push(w);setT('A',a,b,0);setT('N',a,b,0);setT('T',a,b,0);W.sa[a+'>'+b]=W.sa[b+'>'+a]=1;addRel(a,b,-80);W.tension=cl(W.tension+7,0,100);for(const k in W.bl)if(BL(k).def&&W.bl[k].includes(a)&&W.bl[k].includes(b)){W.bl[k]=W.bl[k].filter(x=>x!=a);news(BL(k).n+': '+N(a)+' виключено за напад на союзника.',2,a)}
 news(N(a)+' оголошує війну. Ціль: '+N(b)+'.',a==W.me||b==W.me?2:1,b);if(hum(a))as(a,()=>{W.stat.wars++});
 for(const x of alive())if(x!=a&&x!=b){const s=rel(x,b)-rel(x,a);addRel(x,a,-(C(x).gov=='dem'?13:7)-(s>0?s*.06:0));if(rel(x,a)<-35&&rel(x,b)>15&&C(x).gov=='dem'&&!hum(x))W.sa[x+'>'+a]=1}
 for(const x of allies(b)){if(x==a||warOf(x,a)||allies(a).includes(x))continue;if(hum(x)){push(x,{t:'call',a:b,w:w.id,e:a});continue}const nuk=C(a).w[6]>0&&!C(x).w[6],blk=Object.keys(W.bl).some(q=>BL(q).def&&W.bl[q].includes(x)&&W.bl[q].includes(b)),dem=C(x).gov=='dem',big=C(x).gdp>15000;if(!C(x).own&&rnd()<(blk?(rel(x,b)>25?.82:.5):dem&&!big?.12:big?.45:.4)*(nuk?.6:1)){w.D.push(x);if(C(x).gdp>300)news(N(x)+' вступає у війну. Захищає: '+N(b)+'.',1,x)}}
 if(b=='TW'&&a=='CN'&&!hum('US')&&rnd()<.55){w.D.push('US');news('США вступають у війну. Захищає: Тайвань.',2,'US')}
 for(const x of allies(a))if(x!=b&&!hum(x)&&!w.D.includes(x)&&rel(x,b)<0&&rnd()<(has('A',a,x)?.35:.07)*(C(x).gov=='dem'?.12:1)){w.A.push(x);news(N(x)+' вступає у війну. Підтримує: '+N(a)+'.',1,x)}
 if([...w.A,...w.D].some(hum))warUnits(w);if(hum(b)&&b!=W.me)tell(b,'На вас напали! '+N(a)+' переходить кордон.',2);
 return w}
const side=(w,a)=>w.A.includes(a)?1:w.D.includes(a)?-1:0;
function wpow(w,s){const L=s>0?w.A:w.D,E=(s>0?w.D:w.A)[0];return L.reduce((q,a,i)=>{const n=warsWith(a).length||1;let v=power(a)*(i?.35:1)*reach(a,E)/Math.sqrt(n);if(s<0&&!i)v=power(a);if(a==W.me)v*=w.off==1?1.18:w.off==-1?.9:1;if(i==0&&a!=W.me&&power(a)>4*power(E))v*=.75;return q+v},0)}
function warWeek(w){const a=w.A[0],d=w.D[0];if(w.truce>W.day)return;w.truce=0;
 if([...w.A,...w.D].some(hum)&&!w.air&&!w.u)warUnits(w);
 let help=0;for(const x of alive())if(rel(x,d)>32&&rel(x,a)<0&&!sideOf(w,x))help+=C(x).gdp;w.hp=help;
 if(w.u)w.fr=shareFr(w);else{let pa=wpow(w,1),pd=wpow(w,-1);pd*=1+Math.min(.65,help/70000);const bonus=1.3;pd*=w.fr>=0?bonus:1;pa*=w.fr<0?bonus:1;
  if(w.hold)pa*=.78;if(w.air&&!hum(a)&&!hum(d))w.fr=cl(w.fr+rnd(-1.2,1.3),-35,45);const k=Math.log((pa+1)/(pd+1));let v=w.air?0:cl(k*2.6,-4.5,4.5)*rnd(.4,1.4)+rnd(-.45,.45);
  if(w.air&&(hum(a)||hum(d))){v=cl(k*1.2,-1.5,1.5)*rnd(.2,1);if(w.ps&&w.ps[a]==1&&hum(a)){w.air=0;w.fr=0;warUnits(w);tell(a,'Починається сухопутна операція.',2)}}if(w.hold)v=v*.12-(w.fr-19)*.02;
  if(!w.u){w.fr=cl(w.fr+v,w.air?-60:-100,w.air?60:100);syncFr(w)}}
 if(!w.u){const sm=Math.min(wpow(w,1),wpow(w,-1)),pa=wpow(w,1),pd=wpow(w,-1);for(const[L,o]of[[w.A,pd],[w.D,pa]])L.forEach((x,i)=>{const c=C(x),f=cl(.0045*(o/(sm+1))**.4,.001,.016)*(i?.35:1);for(let j=0;j<6;j++)c.w[j]*=1-f*(j==5?1.5:j==3?.4:1)})}
 for(const L of[w.A,w.D])L.forEach((x,i)=>{const c=C(x);if(!hum(x)){const r=c.gdp*.00035;c.w[0]+=Math.min(c.pop*.018,r*1.2+c.w[0]*.0035);c.w[1]+=r*4;c.w[2]+=r*.2;c.w[4]+=r*.2;c.w[5]+=r*8;c.gdp*=i?.9999:.9993;if(w.u&&w.hold){c.w[0]+=c.w[0]*.0025;c.w[1]*=1.002;c.w[2]*=1.001}}else{const r=c.gdp*.0003*cl(c.mil/Math.max(.2,c.mil0),.3,2);c.w[0]+=Math.min(c.pop*.018,r*1.1+c.w[0]*.003)+(w.hold?c.w[0]*.002:0);c.w[1]+=r*3+(w.hold?c.w[1]*.0016:0);c.w[2]+=r*.15;c.w[4]+=r*.15}c.exh=cl(c.exh+(i?.05:w.air?.12:w.hold?.16:.24),0,100)});
 if(hum(d)){const g=C(d),m=Math.min(1.6,help/50000);g.w[4]+=.35*m;g.w[5]+=5*m;g.w[1]+=2.2*m;g.w[2]+=.1*m;g.w[0]+=g.pop*.022*(as(d,()=>W.laws.draft)?1.5:1)}
 if(w.blk&&W.day%28==0){const e=hum(a)?d:a;C(e).gdp*=.994;C(e).exh=cl(C(e).exh+1.2,0,100)}
 for(const h of[a,d])if(hum(h)&&rnd()<.3)shell(w,h);
 if(w.u){const lost=(x,s)=>{const L=provsOf(x);if(!L.length)return true;const cap=PROV.find(p=>p.c==x&&p.k);const cl0=cap&&sideOf(w,ctl(cap.i))==s;return Math.abs(w.fr)>=82||(cl0&&Math.abs(w.fr)>=(C(x).w[0]<20?35:60))};if(w.fr>0&&lost(d,1)){finish(w,a,d);return}if(w.fr<0&&lost(a,-1)){finish(w,d,a);return}}
 else if(!w.air&&w.fr>=100)return finish(w,a,d);else if(!w.air&&w.fr<=-100)return finish(w,d,a);
 const ea=C(a).exh,ed=C(d).exh;if(!hum(a)&&!hum(d)&&(ea>55||ed>55)&&rnd()<(w.hold?.006:.012)*(ea+ed)/100)peace(w)}
function shell(w,h){as(h,()=>{const e=sideOf(w,h)>0?w.D[0]:w.A[0],c=C(e),p=P();if(c.w[5]<=5)return;const n=Math.min(c.w[5],Math.round(rnd(8,45))),ic=cl(.3+(p.shield||0)+p.w[4]/320,.1,.93),k=Math.round(n*(1-ic));c.w[5]-=n;p.gt-=k*.012;p.w[4]=Math.max(0,p.w[4]-k*.01);p.tm.work-=k*.04;news('Обстріл. Запущено ракет: '+n+', збито: '+(n-k)+'. Напад: '+N(e)+'.',k>12?1:0,h)})}
function dropWar(w){W.wars=W.wars.filter(x=>x!=w);setTimeout0();W.tension=cl(W.tension-4,0,100)}
function peace(w){const[a,d]=[w.A[0],w.D[0]];dropWar(w);if(w.D[0]=='IR'||w.A[0]=='IR'){W.horm=0;news('Ормузьку протоку відкрито для танкерів.',1,'IR')}news('Мир: '+N(a)+' — '+N(d)+'. Вогонь припинено.',a==W.me||d==W.me?2:1,d);addRel(a,d,18);for(const x of[a,d]){C(x).exh*=.6;if(hum(x)&&C(x).tm)C(x).tm.pens+=6}}
function finish(w,win,los){if(w.A[0]=='IR'||w.D[0]=='IR')W.horm=0;if(hum(los)&&!W.fin){dropWar(w);as(los,()=>{W.op=null;end('Країну захоплено','Ворог узяв столицю. Переможець: '+N(win)+'.')});if(W.hum&&!hum(win)){W.fin=1;BASE_shift(win,los,40);W.fin=0}return}
 if(0){end('Країну захоплено','Ворог узяв столицю. Переможець: '+N(win)+'.');return}
 if(hum(win)){as(win,()=>{const v={t:'victory',a:los,w:w.id};w.truce=W.day+9999;w.done=1;if(W.ev)W.q.unshift(v);else{W.ev=v;hook.event&&hook.event()}});return}
 dropWar(w);const near=ST[win].nb.includes(los);const giveBack=()=>{for(const p of PROV){const l=lo(p.i);if((l==los||l==win)&&ctl(p.i)!=l&&[los,win].includes(ctl(p.i)))setCtl(p.i,l)}};if(near&&C(los).pop<C(win).pop*.6&&rnd()<.3&&C(win).gov!='dem'){annex(win,los)}else{giveBack();BASE_shift(win,los,60);C(los).gdp*=.86;C(los).st=40;news('Капітуляція. '+N(los)+' змінює владу, переможець: '+N(win)+'.',1,los)}C(win).exh*=.5}
const BASE_shift=(a,b,v)=>{W.rd[key(a,b)]=v-(BASE[key(a,b)]||0)};
function annex(a,b){for(const p of PROV)if(lo(p.i)==b)delete W.pv[p.i];for(const i in W.pv)if(topOwn(W.pv[i])==b)delete W.pv[i];WS=null;const x=C(a),y=C(b);y.own=a;x.gdp+=y.gdp*.55;x.pop+=y.pop;y.w=y.w.map(()=>0);for(const q of PLAY)if(C(q).own==b)C(q).own=a;for(const k in W.bl)W.bl[k]=W.bl[k].filter(z=>z!=b);W.wars.forEach(w=>{w.A=w.A.filter(z=>z!=b);w.D=w.D.filter(z=>z!=b)});W.wars=W.wars.filter(w=>w.A.length&&w.D.length);news(N(b)+': країну захоплено. Нова влада — '+N(a)+'.',2,b);alive().forEach(z=>addRel(z,a,-16));W.tension=cl(W.tension+9,0,100)}
function victory(i){const v=W.ev;W.ev=null;const w=W.wars.find(x=>x.id==v.w);if(w)dropWar(w);const b=v.a,p=P();if(i==1||i==2)for(const q of PROV){const l=lo(q.i);if((l==b||l==W.me)&&ctl(q.i)!=l&&[b,W.me].includes(ctl(q.i)))setCtl(q.i,l)}if(i==0){annex(W.me,b);p.st-=6}else if(i==1){BASE_shift(W.me,b,65);C(b).gov=p.gov;setT('T',W.me,b,1);news(N(b)+': новий уряд дружній до вас.',1,b)}else{const r=C(b).gdp*.12;p.cash+=r;C(b).gdp*=.93;news('Репарації: +'+fm(r)+'.',1,b)}p.exh*=.4;p.tm.mil+=12;p.tm.work+=5}
const FMC={on:0};
const fm=(v,s=1)=>{if(FMC.on&&W&&W.fx&&curOf(W.me)!='USD'){const c=curOf(W.me);return fmc(v*rateOf(c),symOf(c))}const a=Math.abs(v),q=v<0?'−':'';const f=(x,u)=>q+'$'+(x>=100?x.toFixed(0):x>=10?x.toFixed(1):x.toFixed(2)).replace('.',',')+' '+u;return a>=1000?f(a/1000,'трлн'):a>=1?f(a,'млрд'):f(a*1000,'млн')};
// удари гравця
function strike(b,t){const p=P(),w=warOf(W.me,b);if(!w||p.w[5]<20||(W.cool.str||0)>W.day)return null;W.cool.str=W.day+5;const n=Math.min(60,Math.max(20,Math.round(p.w[5]*.06))),c=C(b);p.w[5]-=n;const ic=cl(.15+c.w[4]/500-p.pow*.5,.05,.75),h=Math.round(n*(1-ic)),f=h/60;
 if(t=='army'){for(const i of[0,1,2])c.w[i]*=1-.035*f*Math.min(1,900/(c.w[0]+100));if(!w.u)w.fr+=side(w,W.me)*1.2*f;W.un.forEach(u=>{if(u.c==b)u.h=Math.max(4,u.h-7*f*Math.min(1,.12/u.q))})}else if(t=='ad')c.w[4]*=1-.14*f;else{c.gdp*=1-.012*f;c.exh=cl(c.exh+3*f,0,100);alive().forEach(x=>rel(x,b)>0&&addRel(x,W.me,-1))}
 const r={n,h,b,t};news('Удар: '+N(b)+'. Влучило '+h+' з '+n+' ракет.',0,b);return r}
function nuke(b){const p=P(),c=C(b);if(p.w[6]<1)return null;const n=Math.min(10,Math.ceil(p.w[6]*.05));p.w[6]-=n;if(!warOf(W.me,b))declare(W.me,b);c.gdp*=1-.045*n;c.pop*=1-.012*n;c.w=c.w.map((x,i)=>i<6?x*(1-.05*n):x);W.tension=100;alive().forEach(a=>{if(a!=W.me){addRel(a,W.me,-55);if(rel(a,W.me)<30)W.sa[a+'>'+W.me]=1}});for(const k in p.tm)p.tm[k]-=20;
 const back=[b,...allies(b)].filter(x=>C(x).w[6]>0&&x!=W.me);news('Ядерний удар. Ціль: '+N(b)+'. Світ шокований.',2,b);let r=0;if(back.length){const m=back.reduce((s,x)=>s+C(x).w[6],0);r=Math.min(30,Math.ceil(m*.08));p.gdp*=1-.03*r/1.4;p.pop*=1-.008*r;p.gt-=6;p.st=cl(p.st-30,1,99);news('Удар у відповідь: '+r+' боєголовок впали на вашу країну.',2,W.me);if(r>=20)end('Ядерна зима','Обмін ударами знищив ваші міста. Переможців немає.')}return{n,back,r}}
// дипломатія гравця: повертає {ok,m}
function can(k,b,days){return(W.cool[k+b]||0)<=W.day&&(days?(W.cool[k+b]=W.day+days,true):true)}
const ACT={
 talk:{n:'Офіційний візит',d:'Поліпшує стосунки. Раз на 90 днів.',f:b=>{if(!can('talk',b,90))return no('Наступний візит можливий пізніше.');const v=Math.round(rnd(4,10)*(1+dm('for')*.01)*TRT[politicians(b).top.t][1]);addRel(W.me,b,v);return yes('Зустріч: '+politicians(b).top.n+'. Стосунки: +'+v+'.')}},
 aid:{n:'Фінансова допомога',d:b=>'Коштує '+fm(aidC(b))+'.',f:b=>{const c=aidC(b);if(P().cash<c)return no('Не вистачає грошей у казні.');if(!can('aid',b,60))return no('Допомогу вже надано недавно.');P().cash-=c;addRel(W.me,b,14);C(b).gdp+=c*.3;return yes(N(b)+': дякують за допомогу. Стосунки +14.')}},
 trade:{n:'Торгова угода',on:b=>has('T',W.me,b),off:'Розірвати торгову угоду',d:'Додає зростання. Потрібні стосунки від 10.',f:b=>{if(has('T',W.me,b)){setT('T',W.me,b,0);addRel(W.me,b,-18);return yes('Угоду розірвано.')}return ask('trade',b,10,()=>{setT('T',W.me,b,1);addRel(W.me,b,6)})}},
 nap:{n:'Пакт про ненапад',on:b=>has('N',W.me,b),off:'Розірвати пакт',d:'Країна не нападе. Потрібні стосунки від −10.',f:b=>{if(has('N',W.me,b)){setT('N',W.me,b,0);addRel(W.me,b,-15);return yes('Пакт розірвано.')}return ask('nap',b,-10,()=>{setT('N',W.me,b,1);addRel(W.me,b,8)})}},
 ally:{n:'Військовий союз',on:b=>has('A',W.me,b),off:'Вийти із союзу',d:b=>C(b).gov=='dem'?'Демократії уникають прямих військових союзів поза спільним блоком: потрібні стосунки від 78.':'Взаємний захист. Потрібні стосунки від 58.',f:b=>{if(has('A',W.me,b)){setT('A',W.me,b,0);addRel(W.me,b,-30);return yes('Союз розірвано.')}const blk=Object.keys(W.bl).some(q=>BL(q).def&&W.bl[q].includes(b)&&W.bl[q].includes(W.me));if(C(b).gov=='dem'&&!blk&&warsWith(W.me).length)return no('Відмова: '+N(b)+' не хоче бути втягнутою у вашу війну. Просіть зброю, гроші або санкції.');if(C(b).gov=='dem'&&!blk&&allies(b).length>3&&rnd()<.6)return no('Відмова: країна вже захищена своїм блоком і не хоче окремих зобов’язань.');return ask('ally',b,C(b).gov=='dem'&&!blk?78:58,()=>{setT('A',W.me,b,1);addRel(W.me,b,12)})}},
 help:{n:'Попросити гроші',d:'Дружня багатша країна може допомогти.',f:b=>{if(!can('help',b,360))return no('Ви вже просили цього року.');const c=C(b);if(rel(W.me,b)>40&&c.gdp>P().gdp*1.3&&rnd()<.65){const v=Math.min(c.gdp*.0015,P().gdp*.02);P().cash+=v;addRel(W.me,b,-4);return yes('Надано '+fm(v)+'.')}addRel(W.me,b,-2);return no('Відмовили.')}},
 sanc:{n:'Запровадити санкції',on:b=>sanc(W.me,b),off:'Зняти санкції',d:'Б’ють по їхній економіці й трохи по вашій.',f:b=>{const k=W.me+'>'+b;if(!can('sc',b,120))return no('Рішення про санкції вже ухвалено недавно.');if(W.sa[k]){delete W.sa[k];if(W.sk)delete W.sk[k];addRel(W.me,b,10);return yes('Санкції знято.')}W.sa[k]=1;W.sk=W.sk||{};W.sk[k]='full';setT('T',W.me,b,0);addRel(W.me,b,-25);C(b).gdp*=1-Math.min(.03,P().gdp/30000*.12);P().gt-=Math.min(.8,C(b).gdp/30000);return yes('Санкції діють.')}},
 img:{n:'Вплив на вибори',d:b=>C(b).el?'Наступні вибори: '+dstr(C(b).el)+'. Підтримайте дружнього кандидата. Є ризик викриття.':'Тут немає вільних виборів.',f:b=>{const p=P(),c=C(b),k=Math.max(.01,c.gdp*.0004);if(!c.el)return no('У цій країні немає вільних виборів.');if(c.el-W.day>400)return no('Кампанія почнеться за рік до виборів.');if(p.cash<k)return no('Не вистачає грошей: треба '+fm(k)+'.');if(!can('inf',b,40))return no('Зачекайте, операція триває.');p.cash-=k;const pw=cl(9+Math.log10(p.gdp/c.gdp)*6+p.intel*20,3,22);c.inf2+=pw;if(rnd()<.24-p.intel*.2){addRel(W.me,b,-20);c.inf2-=pw*1.6;alive().forEach(a=>C(a).gov=='dem'&&addRel(a,W.me,-2));news('Скандал: викрито ваше втручання у вибори. Країна: '+N(b)+'.',1,b);return no('Викрито! Стосунки −20, кандидат утратив підтримку.')}return yes('Ваш кандидат додав близько '+Math.round(pw/2)+'%.')}},
 prop:{n:'Інформаційна кампанія проти країни',d:'Псує її репутацію і стабільність.',f:b=>{const p=P(),k=p.gdp*.0003+.005;if(p.cash<k)return no('Не вистачає грошей.');if(!can('prop',b,60))return no('Попередня кампанія ще триває.');p.cash-=k;C(b).st=cl(C(b).st-rnd(2,7),2,96);let n=0;alive().forEach(a=>{if(a!=b&&a!=W.me&&rel(a,W.me)>5&&rnd()<.5){addRel(a,b,-4);n++}});addRel(W.me,b,-8);return yes('Кампанія подіяла. '+n+' країн думають про неї гірше.')}},
 iso:{n:'Закликати світ до ізоляції',d:'Друзі, які теж її не люблять, запровадять санкції.',f:b=>{if(!can('iso',b,180))return no('Світ уже почув ваш заклик. Спробуйте за пів року.');let l=[];alive().forEach(a=>{if(a!=b&&a!=W.me&&!sanc(a,b)&&rel(a,W.me)>22&&rel(a,b)<14&&rnd()<cl(.35+(rel(a,W.me)-rel(a,b))/220,.1,.9)){W.sa[a+'>'+b]=1;setT('T',a,b,0);addRel(a,b,-12);l.push(a)}});addRel(W.me,b,-20);W.sa[W.me+'>'+b]=1;setT('T',W.me,b,0);if(l.length)news('До ізоляції країни '+N(b)+' приєдналися: '+l.slice(0,4).map(N).join(', ')+(l.length>4?' та ще '+(l.length-4):'')+'.',1,b);return l.length?yes('Приєдналося країн: '+l.length+'. Ізоляція: '+isoOf(b)+'%.'):no('Ніхто не приєднався.')}},
 cut:{n:'Розірвати дипломатичні відносини',on:b=>!!W.cut&&!!W.cut[b],off:'Відновити відносини',d:'Скасовує всі угоди між вами.',f:b=>{W.cut=W.cut||{};if(W.cut[b]){delete W.cut[b];addRel(W.me,b,12);return yes('Посольства знову працюють.')}W.cut[b]=1;for(const t of['T','A','N'])setT(t,W.me,b,0);addRel(W.me,b,-35);news('Розірвано дипломатичні відносини: '+N(b)+'.',1,b);return yes('Послів відкликано.')}},
 un:{n:'Резолюція ООН проти країни',d:'Голосує весь світ. Раз на пів року.',f:b=>{if(!can('un','',180))return no('Генасамблея розгляне ваше питання пізніше.');let y=0,n=0;const war=warsWith(b).some(w=>w.A[0]==b);for(const a of alive())if(a!=b){const s=rel(a,W.me)*.6-rel(a,b)+(war?22:-6)+rnd(-18,18);if(a==W.me||s>12)y++;else if(s<-12)n++}const ok=y>n&&y>60;if(ok)for(const a of alive())if(a!=b&&rel(a,b)<-15&&rnd()<.6)W.sa[a+'>'+b]=1;addRel(W.me,b,-15);if(ok){alive().forEach(a=>addRel(a,b,-6));C(b).gdp*=.985}news('ООН: резолюція проти країни '+N(b)+(ok?' ухвалена':' не пройшла')+' ('+y+' за, '+n+' проти).',1,b);return{ok,m:'За: '+y+'. Проти: '+n+'. '+(ok?'Ухвалено, частина країн додає санкції.':'Не ухвалено.')}}},
 spy:{n:'Таємна операція',d:'Виберіть завдання розвідки.',menu:1},
 war:{n:'Оголосити війну',bad:1,d:'Союзники цілі можуть вступити у війну.',menu:1}
};
const aidC=b=>Math.min(P().gdp*.004,Math.max(.02,C(b).gdp*.004));
function ask(k,b,need,f){if(!can(k,b,60))return no('Вони вже відповіли. Спробуйте за два місяці.');const r=rel(W.me,b);if(hum(b)&&!warOf(W.me,b)){push(b,{t:k=='nap'?'nap':k,a:W.me});return yes('Пропозицію надіслано гравцеві: '+N(b)+'.')}if(r+rnd(-6,12)>=need&&!warOf(W.me,b)){f();W.stat.treat++;W.cool[k+b]=0;news('Підписано: '+ACT[k].n.toLowerCase()+' ('+N(b)+').',0,b);return yes('Погодилися. Документ підписано.')}return no('Відмова. Стосунки '+Math.round(r)+', а потрібно близько '+need+'.')}
const SPY=[['info','Дізнатися плани',.75,'Чи готують напад на вас'],['tech','Викрасти технології',.45,'+20 балів науки'],['sab','Диверсія на заводах',.45,'Мінус 1% їхнього ВВП'],['reb','Підтримати протести',.35,'Стабільність країни падає']];
function spyOp(b,k){const p=P(),c=p.gdp*.0003+.01;if(p.cash<c)return no('Не вистачає грошей.');if(!can('spy',b,45))return no('Агенти ще не готові. Зачекайте.');p.cash-=c;const o=SPY.find(x=>x[0]==k),ch=cl(o[2]+p.intel+Math.log10(p.gdp/C(b).gdp)*.12,.08,.95);
 if(rnd()<ch){if(k=='info'){const r=rel(b,W.me);return yes(r<-55&&power(b)>power(W.me)?'Загроза висока: генштаб має план нападу на вас.':r<-30?'Вас вважають противником, але війни зараз не готують.':'Планів проти вас немає.')}if(k=='tech')W.rp+=20;if(k=='sab')C(b).gdp*=.99;if(k=='reb'){C(b).st=cl(C(b).st-14,1,99);if(C(b).st<18){C(b).st=50;C(b).gov=C(b).gov=='dem'?'aut':'dem';BASE_shift(W.me,b,cl(rel(W.me,b)+45,-100,80));news(N(b)+': влада змінилася після масових протестів.',1,b);return yes('Уряд упав! Нова влада ставиться до вас краще.')}}return yes('Операція вдалася.')}
 if(rnd()<.55){addRel(W.me,b,-22);alive().forEach(a=>addRel(a,W.me,-1));news('Скандал: ваших агентів викрито. Країна: '+N(b)+'.',1,b);return no('Провал: агентів викрито. Стосунки −22.')}return no('Не вдалося, але слідів не лишили.')}
function joinBloc(k){const b=BL(k),m=W.bl[k],p=P();if(m.includes(W.me)){W.bl[k]=m.filter(x=>x!=W.me);if(b.ft)m.forEach(x=>x!=W.me&&!blocsOf(x).some(q=>q!=k&&BL(q).ft&&W.bl[q].includes(W.me))&&setT('T',x,W.me,0));m.forEach(x=>addRel(x,W.me,b.own?-6:b.big?-.6:-14));news('Ваша країна вийшла: '+b.n+'.',1,W.me);if(b.own&&W.bl[k].length<2){delete W.bl[k];delete W.xb[k]}return yes('Ви вийшли: '+b.n+'.')}
 if(k!='EU')return applyOrg(k);if(p.dep)return no('Спершу здобудьте незалежність.');if((W.cool['bl'+k]||0)>W.day)return no('Наступна заявка можлива: '+dstr(W.cool['bl'+k])+'.');
 const Rq=reqs(k),bad=Rq.filter(x=>!x[1]).map(x=>x[0][0].toLowerCase()+x[0].slice(1)),s=ST[W.me],av=m.reduce((q,x)=>q+rel(x,W.me),0)/m.length;if(k=='EU'){if(!Rq[0][1])return no('Приймають лише європейські країни.');const a=W.acc[W.me];if(a===undefined){W.acc[W.me]=5;news('ЄС надав статус кандидата. Реформи просувають вступ.',1,W.me);return yes('Ви тепер кандидат. Виконуйте вимоги зі списку: кожен закон наближає вступ.')}if(a<100&&!bad.length)bad.push('перемовини завершено на '+Math.round(a)+'%')}
 if(k!='EU')return applyOrg(k);W.cool['bl'+k]=W.day+180;if(bad.length)return no('Відмова. Не виконано: '+bad.slice(0,3).join('; ')+(bad.length>3?' та ще '+(bad.length-3):'')+'.');
 const veto=['EU','NATO'].includes(k)?m.find(x=>rel(x,W.me)<-5&&rnd()<.7):null;if(veto)return no('Вето: проти голосує '+N(veto)+'. Поліпште стосунки.');
 m.push(W.me);if(b.ft)m.forEach(x=>x!=W.me&&setT('T',x,W.me,1));if(b.intel)p.intel+=b.intel;m.forEach(x=>addRel(x,W.me,8));W.stat.treat+=3;news(b.n+': вашу країну прийнято до складу.',2,W.me);return yes('Вітаємо у складі: '+b.n+'!')}
// власний союз
function createBloc(n,ty){const p=P(),c=p.gdp*.0005;if(p.dep)return no('Спершу здобудьте незалежність.');if(Object.keys(W.xb).length>=4)return no('Можна мати до чотирьох власних союзів.');if(p.cash<c)return no('Не вистачає грошей на саміт.');p.cash-=c;const k='X'+(W.xn=(W.xn||0)+1);W.xb[k]={n:n.slice(0,40),ty,own:1,r:0,ft:ty=='eco'?1:0,def:ty=='mil'?1:0,d:'Створено вашою країною.'};W.bl[k]=[W.me];news('Засновано новий союз: '+W.xb[k].n+'.',2,W.me);return yes(k)}
const invNeed=(k,a)=>{const b=BL(k);return Math.round((b.ty=='mil'?42:b.ty=='eco'?20:12)-cl(Math.log10(P().gdp/C(a).gdp)*8,-10,12)-Math.min(8,W.bl[k].length))};
function invite(k,a){const b=BL(k),m=W.bl[k];if(!b.own||m.includes(a)||C(a).own||hum(a)&&a==W.me)return no('Неможливо.');if((W.cool['iv'+k+a]||0)>W.day)return no('Вони ще думають. Спробуйте пізніше.');W.cool['iv'+k+a]=W.day+120;const bad=ownReqs(k,a).find(x=>!x[1]);if(bad)return no('Не можна: країна не відповідає вашій умові «'+bad[0]+'».');const foe=m.find(x=>rel(x,a)<-35);if(foe)return no('Відмова: ворожнеча з учасником '+N(foe)+'.');const blk=b.ty=='mil'&&Object.keys(W.bl).some(q=>q!=k&&BL(q).def&&W.bl[q].includes(a));if(b.ty=='mil'&&C(a).gov=='dem'&&m.some(x=>warsWith(x).length))return no('Відмова: '+N(a)+' не хоче бути втягнутою у чужу війну.');const v=wantOrg(a,k)+rnd(-7,7);if(v<24)return no(blk?'Відмова: країну вже захищає інший блок.':b.ty=='mil'?'Відмова: не хочуть зобов’язань воювати. Потрібні тісніші стосунки.':v<8?'Відмова: країна не бачить користі.':'Відмова: країна вагається. Поліпште стосунки або зменште внески.');orgIn(k,a);W.stat.treat++;news(b.n+': новий учасник — '+N(a)+'.',1,a);return yes(N(a)+' приєднується!')}
// ізоляція: частка світової економіки, що тримає санкції
const isoOf=b=>{let s=0,t=0;for(const a of alive())if(a!=b){t+=C(a).gdp;if(sanc(a,b))s+=C(a).gdp}return Math.round(s/t*100)};
const dstr=d=>{const x=dateOf(d);return x.getUTCDate()+' '+['січня','лютого','березня','квітня','травня','червня','липня','серпня','вересня','жовтня','листопада','грудня'][x.getUTCMonth()]+' '+x.getUTCFullYear()};
// внутрішній конфлікт і пропаганда
function civMonth(){const p=P();p.civ=cl(p.civ+(p.st<30?1.2:p.st>55?-.7:-.1)+rnd(-.8,.7)-(p.q.pol-p.q0.pol)*.03,0,100);if(p.civ>1)for(let i=0;i<3;i++)p.w[i]*=1-p.civ*.00004;
 if(p.civ>92&&p.st<18&&rnd()<.1)end('Держава розпалася','Громадянська війна зруйнувала владу в столиці.')}
function civAct(i){const p=P();if((W.cool.civ||0)>W.day)return no('Попередні заходи ще тривають.');const c=p.gdp*[.004,.003,.002][i];if(p.cash<c)return no('Не вистачає грошей: треба '+fm(c)+'.');p.cash-=c;W.cool.civ=W.day+90;if(i==0){if(rnd()<.55+dm('for')*.004){p.civ=cl(p.civ-rnd(8,18),0,100);p.tm.mil-=5;return yes('Частина загонів склала зброю.')}return no('Перемовини зірвано.')}if(i==1){const w=cl(power(W.me)/400,.2,1.2);p.civ=cl(p.civ-rnd(4,14)*w+(rnd()<.25?9:0),0,100);p.w[0]*=.985;p.w[1]*=.98;p.tm.yth-=5;alive().forEach(a=>C(a).gov=='dem'&&addRel(a,W.me,-1.5));return yes('Операцію завершено. Рівень конфлікту: '+Math.round(p.civ)+'%.')}p.civ=cl(p.civ-rnd(4,9),0,100);p.tm.work+=4;return yes('Школи, дороги й робота повертають людей до мирного життя.')}
function speech(t){const p=P();if((W.cool.sp||0)>W.day)return no('Люди ще обговорюють попередню промову.');W.cool.sp=W.day+45;const k=rnd(.4,1.4)+(approval()-45)*.01;const m={hope:{work:4,yth:4,pens:3},tough:{mil:8,pens:4,yth:-3},honest:{yth:5,biz:4,pub:3,pens:-1}}[t];for(const g in m)p.tm[g]+=m[g]*(m[g]>0?k:1);if(t=='tough')W.tension+=1;return k>.75?yes('Промова сподобалася. Рейтинг зростає.'):no('Промову сприйняли прохолодно.')}
function earlyEl(){const p=P();if(p.gov!='dem'||p.dep&&0)return no('Виборів немає.');if(warsWith(W.me).some(w=>w.D[0]==W.me&&!w.air))return no('Під час воєнного стану вибори заборонено.');if(p.el-W.day<=90)return no('Вибори вже скоро.');p.el=W.day+75;news('Оголошено дострокові вибори.',1,W.me);return yes('Вибори через 75 днів.')}
function regime(){const p=P();if(p.gov!='dem'){const L=W.laws,mis=[];if(!L.multi)mis.push('багатопартійність');if(!L.vkk)mis.push('незалежна виборча комісія');if(L.secpol)mis.push('розпустити політичну поліцію');if(L.r_rally)mis.push('дозволити мітинги');if(mis.length)return no('Без цього вибори будуть лише виставою: '+mis.join(', ')+'.');if(p.st<42)return no('Країна надто нестабільна: потрібно щонайменше 42% стабільності, а зараз '+Math.round(p.st)+'%.');if(p.pil&&Math.min(p.pil.sec,p.pil.clan)<34)return no('Силовики та оточення готують переворот. Спершу домовтеся з ними.');p.pil=null;if(['A','K','T','M'].includes(formOf(W.me)))p.f=p.gov=='mon'?'PK':'S';if(p.pty.length<2)p.pty.push({n:'Нові демократичні партії',id:'C',se:0,g:0,l:20,b:.3,r:25,i:p.pn++},{n:'Національний рух',id:'N',se:0,g:0,l:5,b:.2,r:12,i:p.pn++})}if(p.gov=='dem'){if(p.seats<60)return no('Потрібно щонайменше 60% місць у парламенті, а у вас '+p.seats+'%.');p.gov='aut';p.el=0;setSeats(88);pilInit();delete W.laws.vkk;p.st=cl(p.st-14,1,99);p.tm.yth-=22;p.tm.biz-=8;alive().forEach(a=>C(a).gov=='dem'&&addRel(a,W.me,-24));if(W.bl.EU.includes(W.me)&&rnd()<.6){W.bl.EU=W.bl.EU.filter(x=>x!=W.me);news('ЄС призупинив ваше членство.',2,W.me)}news('Вибори скасовано. Уся влада у ваших руках.',2,W.me);return yes('Тепер ви правите без виборів.')}p.gov='dem';p.el=W.day+300;p.ei=1460;setSeats(52);p.tm.yth+=14;p.tm.mil-=6;alive().forEach(a=>C(a).gov=='dem'&&addRel(a,W.me,16));news('Призначено перші вільні вибори.',2,W.me);return yes('Вільні вибори відбудуться '+dstr(p.el)+'.')}
function imf(){const p=P();if(!W.bl.IMF.includes(W.me))return no('Ваша країна не член МВФ. Подайте заявку: Світ → Організації.');if((W.cool.imf||0)>W.day)return no('Програма МВФ уже діє.');if(p.debt/p.gdp>2.2)return no('МВФ вважає борг непосильним.');W.cool.imf=W.day+720;const v=p.gdp*.025;p.cash+=v;p.debt+=v;for(const g of['work','pens','pub'])p.tm[g]-=6;p.tm.biz+=3;p.lm.cor=(p.lm.cor||0)-3;p.it-=1;news('МВФ надав кредит '+fm(v)+' під реформи.',1,W.me);return yes('Отримано '+fm(v)+'. Людям не подобаються умови економії.')}
// рухи за незалежність
const deps=a=>PLAY.filter(x=>C(x).own==a&&ST[x].dep==a);
function free(a,how){for(const i of REGP[a]||[]){W.pl[i]=a;delete W.pv[i]}WS=null;const c=C(a),o=c.own||c.dep,s=ST[a];c.own=null;c.dep=null;c.free=1;if(s.ov){const k=Math.min(.6,c.gdp/C(o).gdp);C(o).gdp*=1-k;C(o).pop=Math.max(.01,C(o).pop-c.pop)}if(!c.el){c.gov='dem';c.el=W.day+1460;c.ei=1460}addRel(a,o,how=='war'?-45:how=='uni'?-30:8);news('На карті світу нова держава: '+N(a)+'.',2,a);if(o==W.me){P().st=cl(P().st-9,1,99);P().tm.mil-=8;P().tm.pens-=6}}
function movAct(a,i){const p=P(),c=C(a),cost=[.0015,.0008,0,.0004][i]*p.gdp;if((W.cool['mv'+a]||0)>W.day)return no('Рішення для цього краю вже виконують.');if(p.cash<cost)return no('Не вистачає грошей.');p.cash-=cost;W.cool['mv'+a]=W.day+120;if(i==0){c.sup=cl(c.sup-rnd(7,14),1,99);p.tm.mil-=2;return yes('Край отримав більше прав. Підтримка незалежності: '+Math.round(c.sup)+'%.')}if(i==1){c.sup=cl(c.sup-rnd(3,7),1,99);return yes('Дороги й школи змінюють настрої. Підтримка: '+Math.round(c.sup)+'%.')}if(i==2){const r=cl(c.sup+rnd(-6,6),2,99);alive().forEach(x=>C(x).gov=='dem'&&addRel(x,W.me,3));if(r>50){free(a,'ref');return yes('За незалежність '+Math.round(r)+'%. Країна відділяється мирно.')}c.sup-=8;news(N(a)+': на референдумі більшість проти незалежності ('+Math.round(r)+'% за).',1,a);return yes('За незалежність лише '+Math.round(r)+'%. Край залишається.')}c.sup=cl(c.sup+rnd(-9,8),1,99);p.st=cl(p.st-3,1,99);p.tm.yth-=5;alive().forEach(x=>C(x).gov=='dem'&&addRel(x,W.me,-4));return yes('Активістів заарештовано. Підтримка: '+Math.round(c.sup)+'%.')}
function foreignMov(a,i){const p=P(),c=C(a),o=c.own;if(!o)return no('Це вже держава.');if(i==0){const k=p.gdp*.0004+.005;if(p.cash<k)return no('Не вистачає грошей.');if(!can('fm',a,60))return no('Попередня допомога ще в дорозі.');p.cash-=k;c.sup=cl(c.sup+rnd(3,8),1,99);addRel(a,W.me,14);if(rnd()<.45){addRel(o,W.me,-14);return yes('Рух посилився, але '+N(o)+' дізналася про вашу допомогу.')}return yes('Рух посилився. Підтримка: '+Math.round(c.sup)+'%.')}
 W.rec=W.rec||{};if(W.rec[a])return no('Ви вже визнали незалежність.');W.rec[a]=1;addRel(o,W.me,-38);addRel(a,W.me,40);c.sup=cl(c.sup+4,1,99);c.recn=(c.recn||0)+1+Math.min(12,Math.round(p.gdp/2500));news('Ваша країна визнала незалежність: '+N(a)+'.',1,a);if(c.recn>9&&c.sup>70&&C(o).st<62&&rnd()<.4)free(a,'uni');return yes('Визнано. '+N(o)+' обурена: стосунки −38.')}
function depAct(i){const p=P(),o=p.dep,c=p;if(!o)return no('Ви вже незалежні.');if(i==0){const k=p.gdp*.002;if(p.cash<k)return no('Не вистачає грошей.');if((W.cool.dep||0)>W.day)return no('Кампанія ще триває.');p.cash-=k;W.cool.dep=W.day+60;c.sup=cl(c.sup+rnd(2,6)+(approval()-50)*.05,1,99);addRel(o,W.me,-4);return yes('Підтримка незалежності: '+Math.round(c.sup)+'%.')}
 if(i==1){if((W.cool.dep2||0)>W.day)return no('Наступна зустріч пізніше.');W.cool.dep2=W.day+90;const v=rnd(3,9);addRel(o,W.me,v);p.auton=(p.auton||0)+1;return yes('Перемовини тривають. Стосунки +'+Math.round(v)+'. Чим вони кращі, тим легше погодять вихід.')}
 if((W.cool.ref||0)>W.day)return no('Новий референдум можливий: '+dstr(W.cool.ref)+'.');W.cool.ref=W.day+900;const r=cl(c.sup+rnd(-5,5),2,99);if(r<=50){c.sup-=6;news('Референдум: за незалежність лише '+Math.round(r)+'%.',2,W.me);return no('За незалежність '+Math.round(r)+'%. Цього замало.')}
 const ok=C(o).gov=='dem'?rnd()<cl(.42+rel(o,W.me)/110+(p.auton||0)*.08,.08,.96):rnd()<.06;if(ok){free(W.me,'ref');W.bt=W.bt||[];return yes('За — '+Math.round(r)+'%. '+N(o)+' визнала результат. Ви очолили незалежну державу!')}
 free(W.me,'uni');W.sa[o+'>'+W.me]=1;alive().forEach(a=>{if(rel(a,o)>45&&a!=W.me)addRel(a,W.me,-14)});if(C(o).gov!='dem'&&rnd()<.6)declare(o,W.me);return yes('За — '+Math.round(r)+'%. '+N(o)+' не визнає результат. Незалежність проголошено в односторонньому порядку.')}
function indepVote(a,i){const r=movAct2(a,i);hook.toast&&hook.toast(r)}
function movAct2(a,i){delete W.cool['mv'+a];return i==0?movAct(a,2):i==1?movAct(a,0):movAct(a,3)}
// місячна політика світу: вибори, вступ до ЄС, рухи, внутрішні війни
function worldPol(){const West=[...new Set([...W.bl.G7,...W.bl.EU])];
 for(const a of alive()){const c=C(a);if(!hum(a)){if(c.civ){c.civ=cl(c.civ+rnd(-1.5,1.35)+(c.st<30?.3:-.15),0,100)}
  if(c.gov=='dem'&&c.el&&W.day>=c.el){if(warsWith(a).some(w=>w.D[0]==a&&!w.air)){c.el=W.day+30;c.mart=1;continue}if(c.mart){c.mart=0;c.el=W.day+180;continue}c.el=W.day+c.ei;const big=c.gdp>900||ST[W.me].nb.includes(a);
   const pro=humans().length>1?0:c.inf2;c.inf2=0;const incumb=rnd()<cl(.52+(c.gr-2)*.04-(c.inf-4)*.01-(c.un-7)*.01,.2,.8);
   if(pro>0&&rnd()<cl(pro/42,.05,.85)){addRel(W.me,a,26);news(N(a)+': вибори виграв кандидат, якого підтримували ви.',1,a);continue}
   if(incumb){if(big)news(N(a)+': влада втрималася після виборів.',0,a);continue}
   const o=c.cr;c.cr=pick((W.bl.EU.includes(a)||W.bl.NATO.includes(a)?['W','W','W','N','S','S']:['W','N','N','N','S','S','E','E']).filter(x=>x!=o));const s=c.cr=='W'?8:c.cr=='S'?-7:c.cr=='E'?-9:0;West.forEach(x=>addRel(a,x,s));['RU','CN'].forEach(x=>addRel(a,x,c.cr=='E'?14:c.cr=='W'?-8:2));if(c.cr=='S')ST[a].nb.forEach(x=>C(x)&&addRel(a,x,-6));const nl=newLeader(a);if(big)news(N(a)+': вибори змінили владу. '+rolF(nl)[0].toUpperCase()+rolF(nl).slice(1)+' — '+nl.n+'. Новий курс: '+COURSE[c.cr]+'.',1,a)}}}
 for(const a in W.acc){if(W.bl.EU.includes(a)){continue}if(C(a).own||a==W.me&&P().gov!='dem')continue;if(hum(a)&&a!=W.me)continue;const t=a=='TR'||C(a).gov!='dem'?0:.55,sh=a==W.me?euShare():0;let v=a==W.me?(W.acc[a]>sh*100?-.6:sh*1.7*(sh>=.999?1.5:1)):t*rnd(.3,1.7);if(warOf(a,'RU'))v*=.8;W.acc[a]=cl(W.acc[a]+v,0,100);if(W.acc[a]>=100&&!hum(a)&&rnd()<.12&&!warsWith(a).length){W.bl.EU.push(a);W.bl.EU.forEach(x=>x!=a&&setT('T',x,a,1));news('Європейський Союз приймає нового члена: '+N(a)+'.',2,a)}}
 for(const a of PLAY){const c=C(a),o=c.own;if(!o||ST[a].dep!=o)continue;c.sup=cl(c.sup+rnd(-1.1,1.1)+(C(o).st<40?.35:0)+(C(o).gr<0?.25:0),1,99);
  if(a=='BGV'&&W.day>=D27(9,1)&&!W.used.bgv){W.used.bgv=1;if(hum(o)){push(o,{t:'indep',a})}else if(rnd()<.7){free(a,'uni');news('Бугенвіль проголосив незалежність, як і обіцяв.',1,a)}continue}
  if(c.sup<54)continue;if(hum(o)){as(o,()=>{if((W.used['iv'+a]||-999)<W.day-600&&rnd()<.05){W.used['iv'+a]=W.day;W.q.push({t:'indep',a})}});continue}
  if(C(o).gov=='dem'){if(rnd()<.0013*(c.sup-50)/10+(a=='GL'?.0015:0)){const r=cl(c.sup+rnd(-10,6),2,99);if(r>50&&rnd()<.55){free(a,'ref');news(N(a)+': '+Math.round(r)+'% за незалежність.',1,a)}else{c.sup-=9;news(N(a)+': спроба здобути незалежність не вдалася.',1,a)}}}
  else if(c.sup>58&&C(o).st<34&&rnd()<.03){if(rnd()<.4)free(a,'war');else{C(o).civ=cl(C(o).civ+12,0,100);news(N(a)+': повстання за незалежність.',1,a)}}}}
function opposition(){W.over=null;const p=P();flipGov(rnd(52,60));oppStart(rnd(26,34));for(const k in p.ap)p.ap[k]=cl(56+rnd(-8,8),20,80);for(const k in p.tm)p.tm[k]=0;p.el=W.day+p.ei;return true}
function askPeace(w){if(!can('peace',''+w.id,30))return no('Відповідь на нову пропозицію буде за місяць.');const s=side(w,W.me),e=s>0?w.D[0]:w.A[0];if((s>0?w.A:w.D)[0]!=W.me){if(s>0)w.A=w.A.filter(x=>x!=W.me);else w.D=w.D.filter(x=>x!=W.me);return yes('Ви вийшли з війни.')}
 const adv=w.fr*s,c=cl(.1+C(e).exh*.006+adv*.008-(w.id==1&&s<0?.12:0),.02,.95);if(rnd()<c){peace(w);return yes('Погодилися припинити вогонь.')}return no('Відмова. Втома противника: '+Math.round(C(e).exh)+'%.')}
// пропозиції від інших
const p0=a=>{const p=P();return p.gov=='dem'&&p.el-W.day<240&&!W.used['md'+p.el]&&(()=>{const e=alive().filter(x=>x!=W.me&&rel(x,W.me)<-40&&C(x).gdp>400);if(!e.length||rnd()>.35)return false;W.used['md'+p.el]=1;W.ev={t:'meddle',a:pick(e)};return true})()};
function offer(){if(W.ev||W.op)return;if(W.q.length){W.ev=W.q.shift();if(W.ev.t=='call'&&!W.wars.some(w=>w.id==W.ev.w)){W.ev=null;return}hook.event&&hook.event();return}
 const L=alive().filter(a=>!hum(a)&&!warOf(a,W.me));const a=pick(L.filter(x=>C(x).gdp>P().gdp*.05||ST[W.me].nb.includes(x)));if(!a)return;const r=rel(a,W.me);let t=null;
 if(r>18&&!has('T',a,W.me)&&rnd()<.5)t='trade';else if(r>(C(a).gov=='dem'?80:62)&&!warsWith(W.me).length&&!has('A',a,W.me)&&!allies(W.me).includes(a)&&rnd()<(C(a).gov=='dem'?.12:.4))t='ally';else if(r>25&&C(a).gdp<P().gdp*.5&&rnd()<.35)t='aid';else if(p0(a))t='meddle';else if(r<-55&&power(a)>power(W.me)*1.4&&politicians(a).top.t!=0&&ST[a].nb.includes(W.me)&&rnd()<.4)t='ult';
 if(t=='meddle'){hook.event&&hook.event();return}if(t&&(W.cool['of'+t+a]||0)<W.day){W.cool['of'+t+a]=W.day+500;W.ev={t,a};hook.event&&hook.event()}}
function offerAnswer(v,ok){const a=v.a,p=P();if(v.t=='trade'){if(ok){setT('T',a,W.me,1);addRel(a,W.me,7);W.stat.treat++}else addRel(a,W.me,-4)}
 if(v.t=='ally'){if(ok){setT('A',a,W.me,1);addRel(a,W.me,10);W.stat.treat++}else addRel(a,W.me,-8)}
 if(v.t=='nap'){if(ok){setT('N',a,W.me,1);addRel(a,W.me,8);W.stat.treat++}else addRel(a,W.me,-3)}
 if(v.t=='aid'){if(ok){p.cash-=aidC(a);addRel(a,W.me,16)}else addRel(a,W.me,-6)}
 if(v.t=='ult'){if(ok){p.cash-=p.gdp*.01;addRel(a,W.me,18);p.tm.mil-=10;p.tm.work-=5}else{addRel(a,W.me,-8);if(rnd()<.35&&!has('N',a,W.me))declare(a,W.me)}}
 if(v.t=='call'){const w=W.wars.find(x=>x.id==v.w);if(ok&&w){w.D.push(W.me);if(!w.air)warUnits(w);addRel(a,W.me,20);addRel(v.e,W.me,-60)}else{addRel(a,W.me,-35);allies(a).forEach(x=>addRel(x,W.me,-8))}}}
const fmc=(v,s)=>{const a=Math.abs(v),q=v<0?'−':'',f=(x,u)=>q+(x>=100?x.toFixed(0):x>=10?x.toFixed(1):x.toFixed(2)).replace('.',',')+' '+u+' '+s;return a>=1e6?f(a/1e6,'квдрлн'):a>=1e3?f(a/1e3,'трлн'):a>=1?f(a,'млрд'):a>=.001?f(a*1000,'млн'):f(a*1e6,'тис.')};
function monthWorld(){fxWorld();W.oil=cl(W.oil+rnd(-5,5)+((W.horm?98:72)-W.oil)*.09+(W.tension-50)*.03,28,190);W.temp+=.0022;W.tension=cl(W.tension+(40+W.wars.length*4+(W.horm?6:0)-W.tension)*.06+rnd(-1.5,1.5),0,100);
 for(const k in W.rd){W.rd[k]*=.993;if(Math.abs(W.rd[k])<.3)delete W.rd[k]}
 for(const a of alive())if(!hum(a)){const c=C(a),w=warsWith(a).filter(x=>x.A[0]==a||x.D[0]==a).length;c.gr+=(c.g0-c.civ*.03-(W.horm&&HORM.includes(a)?3:0)+(OIL[a]||OIM[a]||-.01)*(W.oil/72-1)*5-w*1.5-c.gr+rnd(-1,1))*.15;c.gdp*=1+c.gr/1200;c.inf+=(Math.min(ST[a].inf,8+ST[a].inf*.3)-c.inf)*.04+rnd(-.2,.2);c.inf=Math.max(-1,c.inf);c.un=cl(c.un-(c.gr-2)*.02+rnd(-.1,.1),1,40);c.debt*=1.003;c.st=cl(c.st+(60-c.st)*.03+rnd(-1.5,1.4),2,96);
   if(!w){c.exh*=.95;for(let i=0;i<6;i++)c.w[i]+=(ST[a].w[i]*(1+W.day/365*.012)-c.w[i])*.025}
   if(c.gdp>200&&rnd()<.0012){c.gr-=4;news(N(a)+': економічна криза.',0,a)}
   if(c.gdp>30&&c.st<25&&rnd()<.03){c.gov=c.gov=='aut'?'dem':'aut';c.st=52;const nl=newLeader(a);news(N(a)+': переворот. До влади приходить '+nl.n+'.',1,a)}}
 worldPol();orgMonth();supMonth();clmMonth();treatyMonth();for(const h of humans())C(h).exh=cl(C(h).exh+(warsWith(h).length?0:-1.5),0,100);
 // війни між іншими
 if(rnd()<.03+W.tension*.0006&&W.wars.length<7){const L=alive().filter(a=>C(a).gov!='dem'||rnd()<.015);for(let i=0;i<60;i++){const a=pick(L),b=pick(ST[a].nb.length?ST[a].nb:PLAY);if(!C(b)||C(b).own||C(a).own||a==b||warOf(a,b)||hum(a)||warsWith(a).length)continue;const r=rel(a,b);if(r<-48&&!has('N',a,b)&&power(a)>power(b)*(hum(b)?1.7:.9)&&!(C(b).w[6]>0)&&(!allies(b).some(x=>C(x).w[6]>50)||rnd()<.015)){if(hum(b)&&W.day<200)continue;declare(a,b);break}}}
 if(rnd()<.5){const a=pick(alive()),b=pick(alive());if(!hum(a)&&!hum(b)&&a!=b){const v=rnd(-9,9);addRel(a,b,v);if(C(a).gdp>250&&C(b).gdp>250&&Math.abs(v)>6)news(N(a)+' і '+N(b)+(v>0?' домовилися про співпрацю.':' сваряться через торгівлю.'),0,a)}}}
const setTimeout0=()=>{W.dirty=1};
function tick(){const on=!!W.hum;if(!on&&(W.over||W.ev))return;W.day++;W.pub=1;if(W.un.some(u=>u.path.length)||W.wars.some(w=>w.u))theaterDay();if(W.day%7==0)[...W.wars].forEach(w=>W.wars.includes(w)&&!w.done&&warWeek(w));if(W.dirty){W.dirty=0;unitsClean()}W.pub=0;if(!on&&W.over)return;
 if(W.day%30==0){W.pub=1;monthWorld();unitsClean();W.pub=0}
 for(const h of humans())as(h,()=>{if(W.over)return;if(W.op&&!(W.ev&&W.ev.t=='victory'))oppDay();lawDay();amDay();if(!W.op){apDay();agDay()}if(W.day%30==0){monthPlayer();if(!W.un.some(u=>u.c==h))peaceUnits(h)}if(W.over)return;if(on&&W.ev){W.evd=(W.evd||0)+1}
  if(!W.op&&(W.day%30==15&&rnd()<.4||W.q&&W.q.length&&!W.ev))offer()})}
// старі збереження
function remapP(v){const M=PMAP[v].split(',').map(x=>parseInt(x,36)),I={};M.forEach((o,i)=>(I[o]=I[o]||[]).push(i));const one=o=>{const L=I[o];return L?L.reduce((a,b)=>PROV[b].w>PROV[a].w?b:a):undefined},all=q=>{const r={};for(const k in q||{})for(const i of I[k]||[])r[i]=q[k];return r};
 W.pv=all(W.pv);W.pl=all(W.pl);W.fg=all(W.fg);W.conf=null;W.un=(W.un||[]).filter(u=>one(u.p)!==undefined);for(const u of W.un){u.p=one(u.p);u.path=[];u.t=0;u.T=0}
 const C0=[W,...Object.values(W.ctx||{})];for(const c of C0){for(const o of c.bd||[]){o.p=one(o.p)??o.p;if(o.w){const a=one(o.w[0]),b=one(o.w[o.w.length-1]);o.w=[a,b]}for(const r of o.rg||[])r[0]=one(r[0])??0}for(const j of c.pj||[])if(j.p!==undefined)j.p=one(j.p);delete c.rgx}
 for(const a in W.c)if(W.c[a].sites)W.c[a].sites=W.c[a].sites.map(z=>[z[0],one(z[1])??(PC[a]||[0])[0]])}
function migrate(w){const o=W;W=w;if(W.pv&&W.pvv!==3)remapP(W.pvv||1);if(!W.pv){theaterInit();const p=P();if(!p.ind)indInit();p.indg=0;W.wars.forEach(x=>{if(!x.air){if([...x.A,...x.D].some(hum)){syncFr(x);warUnits(x)}else syncFr(x)}});peaceUnits(W.me);WS=null}if(!W.laws0||!P().pty){const o=W.laws;polInit(W.me,1);Object.assign(W.laws,o)}if(!P().net&&P().laws0!==0)jusInit();if(!P().tx){refInit(W.me);if(P().gov!='dem')pilInit()}for(const q of['EU'])0;for(const q in BLOCS)if(!W.bl[q])W.bl[q]=BLOCS[q].m.filter(a=>ST[a]&&ST[a].pop&&!C(a).own);W.un=W.un||[];W.fg=W.fg||{};W.pg=W.pg||{};if(W.op&&typeof W.op!='object')W.op=null;W.pvv=3;W=o;return w}
