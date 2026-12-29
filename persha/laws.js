// Чинні закони країн за тематичними списками (Вікіпедія, грудень 2026; решта — дані states.js). = замінити список, + додати, - прибрати.
const LAWX={
dth:'=AF AE AG BB BD BH BS BW BY BZ CD CN CU DM EG ET GM GY ID IL IN IQ IR JM JO JP KM KN KP KW LC LS LY MM NG OM PK PS QA SA SD SG SO SS SY TH TT TW UG US VC VN YE',
draft:'-SY +SE HR MX MA VE UA GT AO SN SD ST CV JO',women:'+TD SD',
abo:'+AM AZ BY EE GE KZ KG LV LT MD RU TJ TM UA UZ CN CZ SK CU DK TN SG SE AT FR VN BA HR ME MK RS SI IT LU NO TR NL CV GR CA MN BE BG RO DE GW GY AL KH ZA NP CH PT ES ST UY MZ CY IS IE NZ AR KR TH CO SM FI',
cvote:'=AR AU BO BR EC LI NR KP PE WS SG UY CL BE CR EG GR HN LU MX PY TH TR',eut:'=UY ES NZ NL LU EC CO CA BE AU',can:'=CA UY MT LU DE ZA CZ',
jus:'=AG BB BZ CA DM GD GT HN JM MX NI PA KN LC VC TT US BO EC GY PY UY VE SV AR BR CL PE CU CR PK LS TV',
vote16:'=AR AT BR CU EC NI MT',marr:'=AD AR AU AT BE BR CA CL CO CR CU DK EC EE FI FR DE GR IS IE LI LU MT MX NL NZ NO PT SI ZA ES SE CH TW TH GB US UY BO HR CY CZ HU IT LV MC ME SM NP',
green:'+NZ ID ME AL CR',wealth:'=ES NO CH FR CO AR UY',dry:'=AF BN IR KW LY MV MR PK SD SO YE SA',agents:'-TR SK +PE PY ZW IN',lgbt:'+RU HU BG GE KZ BY NG UG BF ML SN',
nuke_e:'=US CN FR RU KR IN CA JP UA GB SE PK CZ SK BE FI HU AE AR BR BY BG MX RO ZA IR NL AM SI BD EG TR PL KZ UZ',
free_h:'+DZ AZ BW BF PK PH SG BS BB TT MD MX NL CH',refl:'-DK IE RO +MT TW',crypto:'-CF +VN TR PK NO NZ ZA NG MX AR ID KZ UY CL CO GE AM UA',
sez:'+TR IN PK KH MM LA TH MY ZA NG TZ AM RS UA BY KG TJ TM PE CO PY UY NI SV PG',arms:'+RO PT GR SG PK ID DK SI AR VN',
cyber:'+MD GE RS ME MK AL BA XK AM AZ MA TN KE NG ZA GH RW UY CO EC PE PY CR DO ID IN PK PH TH BD LK UZ JO UG TZ MU VN KH LA MM MN NP ET EG CI SN BJ TG BF ZM MW MZ AO CM BW NA GT PA HN SV BO BR AR CL MX CU JM TT',
invag:'*KP ER SO SS YE SY AF LI MC SM VA NR TV PW FM MH KI GQ CF TD LY',
dual:'*AT AZ BH CN IN ID JP KZ MY NP SG SA ME AD BT BW BN CD CM ET GE GQ IR KP KW LA LY LT MG MH MM MN NL NA OM QA SM TJ TM TZ UZ YE ZW AE EE MC CU PS'};
{const own=Object.keys(STATE).filter(a=>{const s=WORLD.find(x=>x.a==a);return s&&s.pop&&!s.dep});for(const k in LAWX){const v=LAWX[k];let mode='';if(v[0]=='='||v[0]=='*'){const S=new Set(v.slice(1).split(' '));for(const a of own){const L=new Set(STATE[a].L);(v[0]=='='?S.has(a):!S.has(a))?L.add(k):L.delete(k);STATE[a].L=[...L]}continue}for(let t of v.split(' ')){if(t[0]=='+'||t[0]=='-'){mode=t[0];t=t.slice(1)}if(!STATE[t])continue;const L=new Set(STATE[t].L);mode=='+'?L.add(k):L.delete(k);STATE[t].L=[...L]}}}
// ухвалені, але ще не чинні закони: гра починає з ними в дорозі
const LAWP={FR:[['eut',210,58]],PT:[['eut',300,60]]};
// вимоги за статутами
for(const[k,r]of Object.entries({AFDB:'state',ADB:'un',IADB:'imf',CDB:'state',CABEI:'state',AIIB:'wb',FATF:'fint cor62 big',WASS:'un nonuke0 dem40',PCA:'state',BIS:'cbank'}))if(ORGI[k])ORGI[k][3]=r.replace(' nonuke0','');
const nmOf=a=>a==W.me?W.nm:W.ctx&&W.ctx[a]?W.ctx[a].nm:'';
