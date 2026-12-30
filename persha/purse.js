// Звідки беруться й куди йдуть гроші: щорічні видатки, які з'являються від ваших рішень, і журнал разових витрат.
// Орієнтир: у бюджеті України на 2027 рік 1,81 трлн грн лише на платню військовим, приблизно 40 тис. доларів на людину на рік; підвищення мінімальної виплати до 40 тис. грн коштує понад 100 млрд грн.
const grWar=()=>warsWith(W.me).some(w=>!w.air);
// платня одного тисячного підрозділу на рік, млрд
const prP=()=>P().gdp/P().pop/1000*(grWar()?4.5:.8);
function xcList(){const p=P(),me=W.me,t=C(me).tl,q=W.tlp||{},pc=p.gdp/p.pop,r=W.pr,L=[],A=(k,n,d,v,go)=>v>1e-5&&L.push({k,n,d,v,go});
 if(r&&(r.a!=null||r.m||r.mob&&!r.mb)){const pay=p.w[0]*prP()*PAYL[r.m][1],st=(p.w[0]-(r.w0??p.w[0]))*prC();A('pay','Надбавка військовим '+PAYL[r.m][0].replace(/\D+/g,'')+'%','Для '+nfE(p.w[0]*1000)+' людей',pay,'sub:army:force');if(Math.abs(st)>1e-5)L.push({k:'st',n:st>0?'Нові військові':'Менше військових',d:'Платня, їжа, форма, навчання',v:st,go:'sub:army:force'})}
 if(p.bsx>0)A('bs','Бази за кордоном','Понад звичне',p.bsx,'sub:army:bas');if(p.ocx>0)A('oc','Зайняті землі','Залога, лікарні, порядок',p.ocx,'sub:army:op');
 if(p.fg)A('fg','Платня іноземцям',nfE(fgN(me)*1000)+' осіб',FG0[me]&&p.fg.m==1&&p.fg.py==1?Math.max(0,fgCost()-FG0C()):fgCost(),'fgo');
 if(q.care)A('care','Догляд за пораненими','Протези, лікування, житло',p.gdp*.0016,'sub:army:tl');
 if(t){const big=TL0[me]&&t.v0>800,pn=Math.max(0,t.d-(big?TL0[me].d:0))*pc*.55/1000,cm=(t.ls||0)*12*pc*9/1000*(big?.25:1);A('pen','Пенсії пораненим',nfE(t.d*1000)+' людей з інвалідністю',pn,'sub:army:tl');A('com','Виплати родинам загиблих','За втратами останнього місяця',cm,'sub:army:tl')}
 for(const k in W.opl||{})if(W.opl[k].t>W.day&&BL(k))A('op'+k,'План дій: '+BL(k).n,'До '+dstr(W.opl[k].t),W.opl[k].c,'bloc:'+k);
 if(W.hd&&!p.own){const nd=myP().reduce((s,i)=>s+(W.hd[i]>0?hdCost(i):0),0),pr=WRP[p.wrp||0][2],m=Math.min(p.gdp*pr,nd*12),d=Math.min((W.wrf||0),m*.6);A('reb','Відбудова житла',WRP[p.wrp||0][0]+(d>.001?', частину дають донори':''),m-d,'sub:army:wr')}
 if(W.rf){const d=rfShare(me)-((W.rf0||{})[me]||0)/Math.max(.05,p.pop)*100;if(d>.4)A('ref','Приїжджі, які шукають захисту','Житло, школи, лікарні',d/100*p.gdp*(1-rfEmp(me)/100)*.24,'sub:world:rf');const dp=(W.rfd[me]||0)/p.pop;if(dp>.02)A('dp','Переселенці',nfE(W.rfd[me]*1e6)+' без свого дому',dp*p.gdp*.05,'sub:world:rf')}
 {let s=0;for(const o of W.bd||[])if(o.ins&&!o.lst){const w=o.w||[o.p];if(rkL(w))s+=o.c*(.01+w.reduce((q,x)=>q+RK[rkOf(x)][2],0)/w.length*.6)}A('ins','Страхування будівництв','Від війни',s,'sub:money:proj')}
 return L}
const FG0C=()=>{const s=FG0[W.me];return s?Object.values(s).reduce((a,b)=>a+b,0)*3*12/1000:0};
const xcSum=()=>xcList().reduce((s,x)=>s+x.v,0);
// журнал: що ви витратили самі
function ledAdd(n,v){const p=P();p.led=p.led||[];if(p.led[0]&&p.led[0].n==n&&p.led[0].d==W.day)p.led[0].v+=v;else p.led.unshift({d:W.day,n:String(n).slice(0,110),v});if(p.led.length>30)p.led.length=30}
