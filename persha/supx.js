// Постачання армій і оточення: суходолом, морем, повітрям. Відрізані тримаються на запасах, потім слабнуть і здаються.
// Орієнтири: Сталінград — потрібно 300–500 т на добу, літаками возили близько 100, здача на 72-й день; Дем'янськ 1942-го вистояв, бо мав аеродроми; Маріуполь 2022-го — 82 дні;
// 2026 рік: дрони середньої дальності перекрили дорогу до Криму, 17 листопада, 18 і 20 грудня уражено Керченський міст, лишилися пороми й сухопутний коридор.
// W.un[].sp запас 0–100; C(a).lk=[{k rd|se, x область чи море, t до якого дня, d початок}]
let _sn={},_sv=0;const spCoast={};
const spSea=i=>{if(spCoast[i]!==undefined)return spCoast[i];let b='',d=1e9;if(PROV[i].sea)for(const k in SEA){const v=kmXY([SEA[k].x,SEA[k].y],PROV[i].m);if(v<d){d=v;b=k}}return spCoast[i]=b};
// хто панує на морі біля цієї області, 0–1
function seaZ(a,z){let A=8,E=0,de=0;if(!SEA[z])return 0;for(const u of W.nv||[]){if(u.k=='a'||!C(u.c))continue;const k=u.s==z&&!(u.p||[]).length?1:SEA[z].e.includes(u.s)?.2:0;if(!k)continue;if(friendly(a,u.c))A+=shipN(u)*k;else if(hostile(a,u.c))E+=shipN(u)*k}
 for(const b of spFoes(a)){const c=spNd(b,z);if(c)de=Math.max(de,c)}let v=A/(A+E*1.3)*(1-de);if(W.wars.some(w=>w.blk&&sideOf(w,a)<0))v*=.4;return cl(v,0,1)}
let _sf={};const spFoes=a=>{const k=W.day+'.'+W.wars.length;if(_sf.k!==k||_sf.w!==W)_sf={k,w:W,m:{}};return _sf.m[a]||(_sf.m[a]=spFo0(a))},spFo0=a=>{const s=new Set;for(const w of W.wars){if(w.air)continue;const q=sideOf(w,a);if(q)for(const b of q>0?w.D:w.A)s.add(b)}return[...s].filter(C)};
// морські дрони й берегові ракети тримають море без кораблів
function spNd(b,z){const near=[z,...SEA[z].e],L=PROV.some(p=>p.sea&&ctl(p.i)==b&&spSea(p.i)==z);if(!L&&!PROV.some(p=>p.sea&&ctl(p.i)==b&&near.includes(spSea(p.i))))return 0;const o=(C(b).lk||[]).some(l=>l.k=='se'&&l.x==z&&l.t>W.day);return cl(wxQ(b,'nd')/100*(L?.5:.25)*(o?1.75:1)+Math.min(.12,C(b).w[5]/8000),0,.95)}
const seaK=(a,i)=>PROV[i].sea?seaZ(a,spSea(i)):0;
const spLk=(b,i)=>(C(b).lk||[]).find(l=>l.k=='rd'&&l.x==i&&l.t>W.day);
// як ворог заважає возити через область: дрони біля фронту й полювання на дорогах
function spInt(a,i,F){let k=1;const fr=PROV[i].nb.filter(j=>F.includes(ctl(j)));if(fr.length){const b=ctl(fr[0]);k*=1-.12*DNL[dnOf(b).lv][2]*dnS(b)*2-.06*wxQ(b,'md')/100}for(const b of F){const l=spLk(b,i);if(l){const ag=W.day-l.d,ad=ag>45?cl(1-(ag-45)/240*(wxOf(a).r+1)*.35,.55,1):1;k*=1-cl((wxQ(b,'md')*.55+dnOf(b).sk*.45)/100*.78*ad*(1-.3*wxQ(a,'in')/100),0,.8)}}return k}
// мережа: що доходить до кожної області, 0–1. no — області, які вважаємо втраченими
function spCalc(a,no,br){const F=spFoes(a),fr={},own=i=>{if(no&&no.has(i))return false;const c=ctl(i);return fr[c]===undefined?fr[c]=friendly(a,c):fr[c]},S={},R={},Q=[],Ij={};
 const H=PROV.filter(p=>ctl(p.i)==a&&lo(p.i)==a&&own(p.i)).map(p=>p.i),hs=new Set(H),seen=new Set;let sea0=0,best=0;const comps=[];
 for(const h of H){if(seen.has(h))continue;const st=[h],L=[];seen.add(h);let w=0;while(st.length){const i=st.pop();L.push(i);w+=pw(i)+(PROV[i].k?.1:0);for(const j of PROV[i].nb)if(hs.has(j)&&!seen.has(j)){seen.add(j);st.push(j)}}comps.push([w,L]);best=Math.max(best,w)}
 const push=(i,v,r)=>{if(v>(S[i]||0)+1e-4){S[i]=v;R[i]=r;let k=Q.length;Q.push([v,i]);while(k>0){const q=k-1>>1;if(Q[q][0]>=v)break;[Q[k],Q[q]]=[Q[q],Q[k]];k=q}}},pop=()=>{const t=Q[0],l=Q.pop();if(Q.length){Q[0]=l;let k=0;for(;;){let m=k,c=2*k+1;if(c<Q.length&&Q[c][0]>Q[m][0])m=c;if(c+1<Q.length&&Q[c+1][0]>Q[m][0])m=c+1;if(m==k)break;[Q[k],Q[m]]=[Q[m],Q[k]];k=m}}return t};
 for(const[w,L]of comps){const v=w>=best*.5?1:cl(.1+w*1.5,.1,.8);if(w>=best*.5&&L.some(i=>PROV[i].sea))sea0=1;for(const i of L)push(i,v,-1)}
 for(const p of PROV){const c=ctl(p.i);if(c!=a&&lo(p.i)==c&&own(p.i))push(p.i,.8,-1)}
 const edg=(i,j)=>{const L=LNK[Math.min(i,j)+'_'+Math.max(i,j)];let e=Ij[j]===undefined?Ij[j]=(lo(j)==ctl(j)?.99:.96)*(.9+.1*tnK(j).s)*spInt(a,j,F):Ij[j];if(L){const bg=L.bw||(L.bw=L.b.filter(k=>BRG[k].big&&/Кримський|Ла-Манш|Ересунн|Бельт/.test(BRG[k].n)));if(bg.length){const x=(W.od||{})['br'+bg[0]],d=br&&br.includes(bg[0])?100:x?x.v:0;e=Math.min(e,d>=95?.06:d>=45?.5-(d-45)/50*.35:.9)}else e*=1/(1+(lnkF(i,j)-1)*.4)}return e},run=()=>{while(Q.length){const[v,i]=pop();if(v<(S[i]||0)-1e-4)continue;for(const j of PROV[i].nb){if(!own(j))continue;const n=v*edg(i,j);if(n>.02)push(j,n,i)}}};run();
 // море: порти, що ще тримаються
 if(sea0||C(a).w[3]>5)for(const p of PROV){if(!p.sea||!own(p.i)||(S[p.i]||0)>.6)continue;const v=.62*seaK(a,p.i)*(sea0?1:.5);if(v>(S[p.i]||0)){push(p.i,v,-2)}}run();
 // повітря: мало й лише поки ворог не закрив небо
 const air=C(a).w[2]>20?.14*Math.min(1,C(a).w[2]/160)*(1-.8*cl(Math.max(0,...F.map(b=>Math.sqrt(C(b).w[4])/26)),0,.95)):0;
 for(const p of PROV)if(own(p.i)){const b=p.nb.reduce((m,j)=>S[j]&&R[p.i]!=j&&R[j]!=p.i&&own(j)?Math.max(m,S[j]*edg(j,p.i)):m,0),v=S[p.i]||0;if(v<air){S[p.i]=air;R[p.i]=-3}else if(v<.95&&b)S[p.i]=Math.min(Math.max(v,b),1-(1-v)*(1-.15*b))}
 return{S,R}}
function spNet(a){const k=(W.day/5|0)+'.'+_sv;if(_sn.k!==k||_sn.w!==W)_sn={k,w:W,m:{}};return _sn.m[a]||(_sn.m[a]=spCalc(a))}
const spS=(a,i)=>spNet(a).S[i]||0,spSt=s=>s>=.55?['нормальне','g']:s>=.33?['порушене','wr']:s>=.13?['майже відрізане','b']:['відрізане','b'],spBy=(a,i)=>{const r=spNet(a).R[i];return r===-2?'морем':r===-3?'лише повітрям':r===undefined?'нічим':'суходолом'};
const spW=u=>u.sp===undefined?100:u.sp,spF=u=>{const s=spW(u);return s>=45?1:.32+.68*s/45};
const _upS=upow;upow=(u,w)=>_upS(u,w)*spF(u);
const _tkS=takeP;takeP=function(i,w,s,by){_sv++;_tkS(i,w,s,by)};
// люди в полоні й мертва техніка: армія складає зброю
function spSur(u){const c=C(u.c),b=ctl(PROV[u.p].nb.find(j=>hostile(u.c,ctl(j)))??u.p),men=c.w[0]*u.q*.55*cl(u.h/50,.35,1);c.w[0]=Math.max(0,c.w[0]-men);for(const j of[1,4,5])c.w[j]*=1-u.q*.5;c.exh=cl(c.exh+4,0,100);W.un=W.un.filter(x=>x!=u);W.un.filter(x=>x.c==u.c).forEach(x=>x.q*=1+u.q*.35);const n=Math.round(men*1000);
 if(C(b))C(b).pow2=(C(b).pow2||0)+men;const T='Оточена армія склала зброю: '+pname(u.p)+', у полоні '+(typeof nfE=='function'?nfE(n):Math.round(n/100)/10+' тис.')+(typeof nfE=='function'?' осіб.':' осіб.');if(hum(u.c)){tell(u.c,T,2);const p=C(u.c);if(p.tm)p.tm.mil-=6;p.tru!==undefined&&(p.tru=cl(p.tru-4,1,99))}if(b!=u.c&&hum(b)){tell(b,T,2);const p=C(b);if(p.tm)p.tm.mil+=5;if(p.tru!==undefined)p.tru=cl(p.tru+2.5,1,99)}
 const w=warOf(u.c,b);if(w&&!W.un.some(x=>x.p==u.p&&friendly(x.c,u.c))&&C(b)){const s=sideOf(w,b);takeP(u.p,w,s,b)}}
function spDay(){if(!W.un||!W.un.length)return;const A=new Set;for(const u of W.un)if(u.sp!==undefined||spFoes(u.c).length)A.add(u.c);if(!A.size)return;
 for(const u of[...W.un]){if(!A.has(u.c)||!W.un.includes(u))continue;if(!spFoes(u.c).length){u.sp=Math.min(100,spW(u)+2);if(u.sp>=100)delete u.sp;continue}const n=u.path&&u.path[0],at=n!==undefined&&hostile(u.c,ctl(n)),f=at||W.fg[u.p]>0;let s=spS(u.c,u.p);if(at&&rvOf(u.p,n))s*=1-.3*Math.min(1,rvX(u.p,n,u.c,ctl(n),W.fg[n]||0));
  u.sp=+cl(spW(u)+s*3.1-(f?2.1:.95),0,100).toFixed(2);if(s<.5){u.h-=(.5-s)*.9;u.m-=(.5-s)*.25}if(u.sp<15){u.h-=.45;u.m-=.5}u.h=Math.max(4,u.h);u.m=Math.max(5,u.m);
  const l=s<.13?2:s<.33?1:0;if(l!=(u.sl||0)){if(l>(u.sl||0)&&can('sp'+u.i,'',25)){if(hum(u.c))tell(u.c,(l==2?'Армію № '+u.n+' відрізано: ':'Постачання армії № '+u.n+' порушено: ')+pname(u.p)+'. Запасів приблизно на '+spDl(u,s)+' дн.',2);else for(const h of Object.keys(W.hum||{[W.me]:1}))if(l==2&&hostile(h,u.c))tell(h,'Ворога відрізано від постачання: '+pname(u.p)+'. Він тримається на запасах.',1)}u.sl=l}
  if(s<.13&&u.sp<=4&&(u.h<42||u.m<24)&&rnd()<.07)spSur(u)}
 for(const a of A){const c=C(a);if(c.lk&&c.lk.length)for(const l of c.lk)if(l.t>W.day&&l.k=='rd'&&hostile(a,ctl(l.x))&&rnd()<.05)odHit(l.x,'road',rnd(12,38),a,.0001)}
 if(W.day%30==7)for(const a of A){const c=C(a);if(c.lk)c.lk=c.lk.filter(l=>l.t>W.day&&(l.k=='se'||hostile(a,ctl(l.x))));if(!hum(a)&&!c.own)spAi(a)}}
// на скільки днів вистачить запасу
const spDl=(u,s)=>{const d=(W.fg[u.p]>0?2.1:.95)-(s===undefined?spS(u.c,u.p):s)*3.1;return d<=.02?'багато':Math.max(1,Math.round(spW(u)/d))};
const _thS=theaterDay;theaterDay=function(){_thS();spDay()};
// ——— перекрити логістику ———
const spRg=a=>Math.round(70+wxQ(a,'md')*1.5),lkC=a=>Math.max(.002,C(a).gdp*.00018);
function spFar(a,i){let d=1e9;for(const p of PROV)if(ctl(p.i)==a&&Math.abs(p.m[0]-PROV[i].m[0])<40&&Math.abs(p.m[1]-PROV[i].m[1])<40)d=Math.min(d,PROV[i].nb.includes(p.i)?40:kmXY(p.m,PROV[i].m)*.62);return d}
function lkGo(k,x){const p=P(),me=W.me;if(W.op)return no('Ви в опозиції.');if(p.dep)return no('Залежна територія не веде війни сама.');p.lk=(p.lk||[]).filter(l=>l.t>W.day);if(p.lk.length>=3)return no('Дронів вистачає на три напрямки. Зніміть один.');if(p.lk.some(l=>l.k==k&&l.x==x))return no('Тут уже полюють.');
 if(k=='rd'){x=+x;if(!PROV[x]||!hostile(me,ctl(x)))return no('Це не земля під контролем ворога.');const f=spFar(me,x);if(f>spRg(me))return no('Дрони летять до '+spRg(me)+' км, а туди близько '+Math.round(f)+'. Розробляйте дрони середньої дальності.');if(wxQ(me,'md')+dnOf(me).sk<50)return no('Військо ще не вміє полювати на дорогах. Навчайте операторів.')}else if(k=='se'){if(!SEA[x])return no('Невідоме море.');if(!spFoes(me).length)return no('Ви не воюєте.');if(spNd(me,x)<.06)return no('Немає ні берега поруч, ні морських дронів.')}else return no('Невідомо.');
 const c=lkC(me);if(p.cash<c)return no('Треба '+fm(c)+'.');p.cash-=c;p.lk.push({k,x,d:W.day,t:W.day+90});_sv++;return yes((k=='rd'?'Дрони полюють на дорогах: '+pname(x):'Морські дрони закривають море: '+SEA[x].n)+'. Три місяці.')}
function lkOff(k,x){const p=P();if(W.op)return no('Ви в опозиції.');const n=(p.lk||[]).length;p.lk=(p.lk||[]).filter(l=>!(l.k==k&&l.x==x));_sv++;return n==p.lk.length?no('Там нічого немає.'):yes('Полювання припинено.')}
// ——— що буде відрізано ———
function spCut(b,set,br){const A=spNet(b).S,B=spCalc(b,set,br).S,pv=[],un=[];for(const p of PROV){const i=p.i;if(set.has(i)||ctl(i)!=b)continue;const x=A[i]||0,y=B[i]||0;if(y<.33&&y<x*.72)pv.push([i,x,y])}const h=new Set(pv.map(q=>q[0]));for(const u of W.un)if(h.has(u.p)&&!hostile(u.c,b))un.push(u);return{pv,un,men:un.reduce((s,u)=>s+C(u.c).w[0]*u.q*u.h/100,0),s:pv.length?pv.reduce((s,q)=>s+q[2],0)/pv.length:0}}
// які ниточки лишаться в мішку
function spLife(b,pv,set){const h=new Set(pv.map(q=>q[0])),L=[];for(const i of h)for(const j of PROV[i].nb){if(h.has(j)||set&&set.has(j)||!friendly(b,ctl(j)))continue;const k=LNK[Math.min(i,j)+'_'+Math.max(i,j)];if(k)for(const q of k.b)if(!L.some(z=>z[0]=='br'&&z[1]==q))L.push(['br',q])}const Z=new Set([...h].filter(i=>PROV[i].sea).map(spSea));for(const z of Z)L.push(['se',z]);return L}
let _sp={};function spPlans(){const k=W.day+'.'+_sv+W.me;if(_sp.k==k&&_sp.w==W)return _sp.v;const me=W.me,R=[];for(const b of spFoes(me)){const T=PROV.filter(p=>ctl(p.i)==b&&p.nb.some(j=>friendly(me,ctl(j)))).map(p=>p.i).slice(0,16);const ad=(L)=>{const s=new Set(L),c=spCut(b,s);if(c.pv.length&&!R.some(r=>r.L.length<L.length&&r.L.every(z=>L.includes(z))&&r.men>=c.men*.8))R.push({b,L,...c})};for(const i of T)ad([i]);if(R.length<2)for(const i of T.slice(0,6))for(const j of PROV[i].nb)if(ctl(j)==b&&i!=j)ad([i,j])}
 const sc=r=>(r.men+r.pv.length*12)/(r.L.length*(1+.5*W.un.filter(u=>r.L.includes(u.p)&&!hostile(u.c,r.b)).length))*(r.L.some(i=>PROV[i].k)?.5:1),v=R.sort((x,y)=>sc(y)-sc(x)).slice(0,4);_sp={k,w:W,v};return v}
// стрілка на карті: через які області йде удар
function spArr(L){const me=W.me,s=[...new Set(L)].filter(i=>PROV[i]&&hostile(me,ctl(i)));if(!s.length)return null;const b=ctl(s[0]),Q=s.filter(i=>ctl(i)==b);return{b,L:Q,...spCut(b,new Set(Q))}}
// ——— операція з кількох областей: наступна починається сама, щойно взято попередню ———
function spOp(a){const L=String(a).split('.').map(Number).filter(i=>PROV[i]);if(!L.length)return no('Немає цілі.');const me=W.me,f=L.find(i=>PROV[i].nb.some(j=>friendly(me,ctl(j)))&&hostile(me,ctl(i)));if(f===undefined)return no('Жодна з цих областей не межує з вашими військами.');const r=moNew('reg',f,'','');if(r.ok){const m=W.mo[W.mo.length-1];m.ch=L.filter(i=>i!=f);m.cu=1;m.co='fl'}return r}
const _mfS=moFight;moFight=function(m){const o=m.st;_mfS(m);if(o=='go'&&m.st=='end'&&m.ok==2&&m.ch&&m.ch.length){const n=m.ch.filter(i=>hostile(m.c,ctl(i)));if(n.length){const r=spOp(n.join('.'));if(r.ok)news('Операція йде далі: '+pname(W.mo[W.mo.length-1].p)+'. Штаб готує наступний удар.',1,m.b)}else news('Операцію завершено. Клин замкнено.',2,m.b)}};
// ——— порядок у задачах: узяте раніше не штурмуємо вдруге ———
const _mdD=moDay;moDay=function(){if(W.mo&&W.mo.length){const S=new Set;for(const m of[...W.mo].sort((a,b)=>({go:0,prep:1,dec:2,rec:3}[a.st]??9)-({go:0,prep:1,dec:2,rec:3}[b.st]??9))){if(m.c!=W.me||m.st=='end')continue;const k=m.t+m.p+(m.t=='reg'?'':m.T.map(t=>t.n+Math.round(t.x*10)).sort().join());if(S.has(k)&&m.st!='go'){W.mo=W.mo.filter(x=>x!=m);continue}S.add(k);if(m.t=='reg'){if(m.st!='go'&&friendly(m.c,ctl(m.p))){m.st='end';m.ok=2;m.x=W.day;m.res='Область уже ваша.'}continue}if(m.st=='go'&&m.t=='raid')continue;
   const L=m.T.filter(t=>!friendly(m.c,ptCtl(m.p,t.x,t.y)));if(!L.length){m.st='end';m.ok=2;m.x=W.day;m.res='Уже звільнено під час інших боїв. Штурм не потрібен.';news('Штурм скасовано, там уже наші: '+moNm(m)+'.',1,m.b);continue}if(L.length<m.T.length)m.T=L;if(W.day%3==0){const b=ptCtl(m.p,L[0].x,L[0].y);if(warOf(m.c,b))m.b=b;m.far=Math.round(Math.min(...L.map(z=>moFar(m.c,m.p,z.x,z.y))));if(m.t=='cap'&&m.st!='go'&&m.far>34){m.st='end';m.ok=0;m.x=W.day;m.res='Фронт відійшов, план утратив сенс.'}}}}_mdD()};
// ——— штаб комп'ютера ———
function spAi(a){const c=C(a),F=spFoes(a);if(!F.length)return;c.lk=c.lk||[];if(c.lk.length<2&&dnOf(a).sk+wxQ(a,'md')>95&&rnd()<.35){const L=PROV.filter(p=>F.includes(ctl(p.i))&&p.nb.some(j=>friendly(a,ctl(j)))&&!c.lk.some(l=>l.x==p.i));if(L.length){const i=pick(L).i;c.lk.push({k:'rd',x:i,d:W.day,t:W.day+90});if(hum(ctl(i)))tell(ctl(i),'Ворожі дрони полюють на дорогах: '+pname(i)+'. Постачання слабшає.',2)}}
 if(!c.lk.some(l=>l.k=='se')&&wxQ(a,'nd')>55&&rnd()<.3){const Z=[...new Set(PROV.filter(p=>p.sea&&ctl(p.i)==a).map(p=>spSea(p.i)))].filter(z=>(W.nv||[]).some(u=>u.s==z&&hostile(a,u.c)));if(Z.length)c.lk.push({k:'se',x:pick(Z),d:W.day,t:W.day+90})}}
const _brS=brain;brain=function(w,s){const L=s>0?w.A:w.D,E=s>0?w.D:w.A;for(const u of W.un){if(!L.includes(u.c)||hum(u.c)&&u.man)continue;const v=spS(u.c,u.p);if(v>=.3||spW(u)>70)continue;if(u.path.length&&!hostile(u.c,ctl(u.path[0])))continue;
   // вийти з мішка, поки є коридор, або прорватися
   const G=PROV[u.p].nb.filter(j=>friendly(u.c,ctl(j))&&spS(u.c,j)>v+.25&&!W.fg[j]);if(G.length){u.path=[G[0]];u.t=u.T=legD(u,G[0]);if(hum(u.c))u.man=1;continue}
   const B=PROV[u.p].nb.filter(j=>E.includes(ctl(j))&&PROV[j].nb.some(k=>friendly(u.c,ctl(k))&&spS(u.c,k)>.5));if(B.length&&u.h>30){const t=B[0];u.path=[t];u.t=u.T=0;let n=0;for(const x of W.un)if(n<3&&x!=u&&L.includes(x.c)&&!(hum(x.c)&&x.man)&&!x.path.length&&x.h>45&&PROV[t].nb.includes(x.p)&&spS(x.c,x.p)>.5){x.path=[t];x.t=x.T=0;n++}}}
 // добрий штаб шукає, де замкнути мішок
 if(!w.hold&&W.day%15==0&&rnd()<.3){const a=L[0],b=E[0];if(C(a)&&C(b)&&!hum(a)&&wxOf(a).e>50){let m=null;for(const p of PROV){if(ctl(p.i)!=b||!p.nb.some(j=>L.includes(ctl(j))))continue;const U=W.un.filter(u=>L.includes(u.c)&&!u.path.length&&u.h>50&&p.nb.includes(u.p));if(!U.length)continue;const at=U.reduce((q,u)=>q+upow(u,w),0),df=power(b)*.02+W.un.filter(u=>u.p==p.i&&E.includes(u.c)).reduce((q,u)=>q+upow(u,w)*1.4,0);if(at<df*tnE(p.i,L)*1.05)continue;const c=spCut(b,new Set([p.i]));if(c.men>0&&(!m||c.men>m[0]))m=[c.men,U,p.i]}if(m)for(const u of m[1].slice(0,4)){u.path=[m[2]];u.t=u.T=0}}}
 _brS(w,s);
 // у мішок нові війська не заводять
 for(const u of W.un)if(L.includes(u.c)&&u.path.length&&!(hum(u.c)&&u.man)&&friendly(u.c,ctl(u.path[0]))&&spS(u.c,u.path[0])<.3&&spS(u.c,u.p)>.45){u.path=[];u.t=0}};
