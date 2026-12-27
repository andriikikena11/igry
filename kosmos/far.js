// Пальне біля інших планет: утеплений склад летить туди сам і чекає на орбіті. Скільки довезе, рахує та сама фізика польоту
const Far = (() => {
  const $ = i => document.getElementById(i), DAY = 86400, CAP = 1200, SHIP = 220, TO = ['moon', 'mars', 'venus', 'jupiter', 'saturn']; let X = null; const W = () => X.W(), L = () => W().far = W().far || [];
  const at = b => L().filter(q => q.b === b && q.st === 'on' && q.t >= 1).sort((a, c) => c.t - a.t)[0] || null, sent = b => all().find(x => x.far === b && x.phase === 'fly' && x.body !== 'earth') || null;
  // Скільки коштує налити 1200 т на орбіті Землі: спершу свій склад, далі свої танкери або чужі
  function load() { const f = Fuel.dep, own = f ? Math.min(CAP, Math.floor(f.t)) : 0, tk = Fuel.all && Fuel.all.tk.some(q => !q.one), rest = CAP - own, p = tk ? .18 : Fuel.ref(), n = Math.ceil(rest / 100); return { own, rest, tk, p, n, c: rest * p, days: 3 + n * 3 }; }
  const memo = {}; function calc(b) {
    const w = W(), o = load(), t = w.t + o.days * DAY, key = b + Math.floor(t / DAY / 5); if (memo[key]) return memo[key]; const s = Sim.create(Parts.clone(Parts.READY.find(q => q.dep === CAP)), { t, target: 400 }), k = Sim.ring('earth', 4e5, 28.5, 0, 0, t), c = s.stages[1];
    Object.assign(s, { si: 1, phase: 'fly', body: 'earth', r: k.r, v: k.v, t, hasFair: false, throttle: 0, n: Space.unit(Space.cross(k.r, k.v)) }); c.prop = c.cap; const p = Sim.plan(s, b); if (p.err) return memo[key] = { err: p.err };
    const m0 = Sim.mass(s), dry = m0 - c.prop, dv = p.dv + (p.cap || 0) + 60, arr = p.t1 || p.tb + (p.tof || 0), mo = (arr - t) / DAY / 30, got = (m0 / Math.exp(dv / (c.isp * 9.80665)) - dry) / 1e3 * Math.pow(.997, mo); return memo[key] = { tb: p.tb, arr, dv, a: p.dv, z: p.cap || 0, got: Math.floor(got) };
  }
  // Склад, який гравець веде сам: від старту до орбіти іншої планети
  const mine = b => X.crafts().find(x => x.far && x.kind === 'ship' && !x.sold && x.phase !== 'end' && (!b || x.far === b)) || null;
  const all = () => X.crafts().filter(x => x.far && x.kind === 'ship' && !x.sold && x.phase !== 'end');
  const plan = b => { const d = Parts.clone(Parts.READY.find(q => q.dep === CAP)); d.about = d.info; delete d.info; delete d.dep; d.far = b; d.target = 200; return d; };
  function open(x) {
    const w = W(), B = Space.B[x.body], t = Math.floor(Sim.cur(x).prop / 1e3), id = w.farn = (w.farn || 0) + 1, t0 = Math.round(x.t) + id; L().push({ id, b: x.body, st: 'on', t, arr: x.t, sat: t0, me: 1 });
    w.sats.push({ name: I18n.tr('Паливний склад'), look: x.far ? 'depot1200' : 'ssfull', body: x.body, t: x.t, t0, r: x.r.slice(), v: x.v.slice(), count: 1, caps: [], h: 1, far: id }); x.sold = 1; X.end(x, 'x:sat:' + t0); X.save(); X.say(`Ви довели склад: ${B.name}, ${X.nf(t)} т пального`, 'good');
  }
  let msg = '';
  // Політ без гравця: та сама фізика й той самий автопілот, крок за кроком
  function run(x, ok, max) { const t = x.t; for (let n = 0; n < 60000 && !ok(x) && x.phase === 'fly' && x.t - t < max; n++) { const e = Sim.nextEvent(x); Sim.advance(x, Math.min(max - (x.t - t) + .01, x.nav || Sim.burning(x) ? Math.min(1e6, Math.max(2, e * .5)) : Math.max(5, Math.min(1e7, e * .5)))); } }
  // Склади, які раніше «відправили» кнопкою, стають справжніми кораблями: летять від Землі за законами руху, і на них можна перейти
  function real(q) { let best = null; for (const d of [30, 10, 60, 90, 5, 130]) { const s = real1(q, d); if (s && s.nav && s.body !== 'earth') return s; best = best || s; } return best; }
  function real1(q, d) {
    const w = W(), s = Sim.create(plan(q.b), { t: q.tb - d * DAY, target: 400 }), t = q.tb - d * DAY, k = Sim.ring('earth', 4e5, 28.5, 0, 0, t); s.stages.forEach(z => { z.lost = 0; }); Object.assign(s, { uid: 'd' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36), seenEv: 0, si: 1, phase: 'fly', kind: 'ship', body: 'earth', r: k.r, v: k.v, t, liftT: t - DAY, met: DAY, auto: false, hasFair: false, throttle: 0, n: Space.unit(Space.cross(k.r, k.v)), nose: Space.unit(k.v), far: q.b, name: `${I18n.tr('Паливний склад')} ${q.id}` }); s.seen = Object.assign(s.seen || {}, { orbearth: 1 }); const c = Sim.cur(s); c.prop = c.cap;
    const p = Sim.plan(s, q.b); if (p.err || Math.abs(p.tb - q.tb) > 200 * DAY) return null; Sim.startNav(s, Object.assign({ do: 'go' }, p)); run(s, x => x.t >= w.t - 1, Math.max(1, w.t - t)); if (s.phase !== 'fly') return null; s.events = []; s.seenEv = 0; return s;
  }
  // Склади, відправлені старою кнопкою без пуску: або гроші назад, або справжній політ із того самого вікна
  function fix() {
    const w = W(), l = L(), old = l.filter(q => q.st !== 'on'); if (!old.length) return; const go = old.filter(q => q.st === 'fly' || w.t >= q.tb), price = q => w.free ? 0 : q.c === undefined ? SHIP + CAP * load().p : q.c, end = (A, B) => { w.far = w.far.filter(q => q.st === 'on'); let c = A.reduce((a, q) => a + price(q), 0), n = 0; for (const q of B) { let s = null; try { s = real(q); } catch (e) { console.error(e); } if (s) { X.add(s); n++; } else c += price(q); } if (c) X.money(c, 'build', 'Повернення: паливо до іншої планети'); X.save(); X.state(); X.say(n ? `Паливні склади тепер справжні кораблі. Їх ${X.nf(n)}, на кожен можна перейти` : 'Склади без пуску скасовано, гроші повернули', 'good'); };
    if (!go.length) return end(old, []); if (document.querySelector('dialog[open]')) return void setTimeout(fix, 4000);
    X.choose('Склади до планет', `<h2>Ці склади ви не запускали самі</h2><p>Їх у дорозі ${X.nf(go.length)}. Раніше гра відправляла їх без справжнього пуску. Тепер усе літає лише в симуляторі.</p>`, [['Повернути гроші', () => end(old, [])], ['Лишити як справжні кораблі', () => end(old.filter(q => !go.includes(q)), go)]]);
  }
  // Склад біля планети можна знову взяти під керування
  function wake(id) { const w = W(), z = L().find(q => q.id === id), q = z && w.sats.find(k => k.far === id); if (!q) return; const s = Fuel.craft(CAP, q, z.t, `${I18n.tr('Паливний склад')} ${id}`); s.far = z.b; w.far = w.far.filter(k => k !== z); w.sats = w.sats.filter(k => k !== q); X.add(s); $('srvd').close(); X.ctl(s); X.say('Ви керуєте складом. Щоб лишити його тут, натисніть «Лишити тут складом»', 'good'); X.save(); }
  const eta = x => x.nav && x.nav.do === 'go' ? x.nav.t1 : 0;
  function time(w, days) {
    X.fleet();
    if (w.isru) { delete w.isru; if (!w.free) { X.money(150, 'build', 'Повернення за старий завод'); X.say('Завод на Марсі тепер треба привезти самому. Старі 150 млн $ повернули', 'good'); } }
    for (const q of w.far || []) {
      if (q.st === 'on') q.t *= Math.pow(.997, days / 30);
    }
  }
  const take = (b, m) => { const q = at(b); if (q) q.t = Math.max(0, q.t - m); };
  // ---- Вікно: обрати планету, побачити, скільки довезе, відправити
  let sel = 'mars';
  const st = x => x.phase === 'pad' ? 'На старті' : x.phase !== 'fly' ? 'На поверхні' : x.body === x.far ? Sim.orbit(x).closed ? 'На орбіті цілі' : 'Підлітає до цілі' : x.body === 'earth' && Sim.orbit(x).closed ? 'На орбіті Землі' : 'Летить до планети';
  const ship = x => `<div class="rnc"><b>${esc(x.name)}</b><em class="run">${st(x)}</em><span>${Space.B[x.far].name}. У баках ${X.nf((Sim.cur(x) || { prop: 0 }).prop / 1e3)} т.${eta(x) ? ` Прибуде ${X.date(eta(x))}.` : ''}</span><button class="go" data-fr="ctl:${x.uid}">Перейти на нього</button></div>`, esc = t => String(t).replace(/[<>&"]/g, '');
  const item = z => `<div class="rnc"><b>${Space.B[z.b].name}: ${X.nf(z.t)} т</b><em class="ok">Чекає на орбіті</em><button data-fr="wake:${z.id}">Керувати складом</button></div>`;
  function show(b) {
    if (b && TO.includes(b)) sel = b; else if (b) { const p = Space.B[b] && Space.B[b].p; if (TO.includes(p)) sel = p; } const d = $('srvd'), w = W(), o = load(), q = calc(sel), c = SHIP + o.c, row = (a, v, e) => `<div class="rw"><span>${a}</span><b class="${e || ''}">${v}</b></div>`, me = all(), ok = !q.err && q.got >= 20, pr = ok && !w.free ? X.price(plan(sel)) : 0, m = msg; msg = '';
    $('srvT').textContent = 'Пальне біля планет'; $('srvP').innerHTML = `${m ? `<p class="adv yes" role="status">${m}</p>` : ''}${me.length ? `<h3>Ваші склади в дорозі: ${X.nf(me.length)}</h3>${me.map(ship).join('')}` : ''}${L().length ? `<h3>Уже на місці</h3>${L().map(item).join('')}` : ''}
<h3>Куди відправити</h3><div class="jrf">${TO.map(k => `<button data-fr="to:${k}" aria-pressed="${k === sel}">${Space.B[k].name}</button>`).join('')}</div><button class="fdp" style="margin-top:10px" data-fr="look">${Draw.pic('depot1200')}<span>Крутити у 3D</span></button>
${q.err ? `<p class="adv no">${q.err}</p>` : `${row('Заливаємо біля Землі', `${X.nf(CAP)} т`)}${row('Найближчий відліт', X.date(q.tb))}${row('Прибуття', X.date(q.arr))}${row('Розгін і гальмування', X.kms(q.dv))}${row('Довезе', ok ? `≈ ${X.nf(q.got)} т` : 'Нічого', ok ? 'pos' : 'neg')}<p class="cap">Решту пального склад спалить сам: на розгін від Землі й гальмування біля цілі.</p>`}
${q.err ? '' : !ok ? '<p class="adv no">Так далеко хімічні двигуни пального не довезуть: усе згорить у дорозі.</p>' : `<h3>Як відправити</h3><p><span class="nmb">1</span>Запускаєте склад на орбіту Землі.</p><p><span class="nmb">2</span>Заправляєте його танкерами: кнопка «Дозаправити».</p><p><span class="nmb">3</span>Тиснете «Летіти» й ведете його до цілі.</p><p><span class="nmb">4</span>На орбіті цілі тиснете «Лишити тут складом».</p><button class="go wd" data-fr="self">${pr ? `Запустити самому: ${X.cash(pr)}` : 'Запустити самому'}</button>${pr ? '<p class="cap">Це ціна ракети зі складом. Пальне заправляєте окремо.</p>' : ''}`}
<h3>Як повернутися з планети</h3><p><span class="nmb">1</span>Склад прибуває раніше за вас.</p><p><span class="nmb">2</span>На орбіті планети тисніть «Заправитися зі складу».</p><p><span class="nmb">3</span>Або привезіть на Марс завод, який робить пальне на місці.</p><p class="cap">У житті такого ще ніхто не робив. Фізика це дозволяє, але перекачувати сотні тонн між кораблями в космосі люди тільки вчаться.</p>`;
    if (!d.open) { X.hold(); d.showModal(); } $('srvP').scrollTop = 0;
  }
  // ---- Пальне з повітря й льоду Марса. Завод треба привезти: 100 т вантажу. Продуктивність і потужність — за пропорцією з розрахунку DLR (Maiwald та ін., 2024): 317 т обладнання дають 5,1 т на добу і беруть 3,4 МВт
  const UP = 4700, SET = 40, FULL = 1.6, PART = ['Реактор на 1 МВт', 'Силові кабелі', 'Бур для льоду', 'Хімічний блок', 'Шланги до баків'], isP = s => !!s && !!s.pay && s.pay.id === 'ssplant';
  const lat = s => s.site ? Math.abs(Math.asin(Math.max(-1, Math.min(1, s.site[1])))) * 57.2958 : 0;
  function deploy(s) { const L = lat(s), ice = L >= 35; s.pay.mass = Math.max(12000, s.pay.mass - 1e5); s.pay.nod = 1; s.pay.id = 'ssnose'; s.pay.emptied = 1; s.ipl = { t: SET, T: SET, r: ice ? FULL : 1, ice: ice ? 1 : 0, la: Math.round(L), m: 0 }; W().plant = (W().plant || 0) + 1; X.fx('snap'); X.save(); X.state(); X.say(`Роботи вивантажують завод. Монтаж триватиме ${SET} діб`, 'good'); plant(s); }
  const row2 = (a, v, e) => `<div class="rw"><span>${a}</span><b class="${e || ''}">${v}</b></div>`;
  function plant(s) {
    const l = s.ipl, c = Sim.cur(s); if (!l || !c) return; const k = Math.min(5, Math.floor((1 - l.t / l.T) * 5 + 1e-6)), p = c.prop / 1e3, C = c.cap / 1e3, dn = Math.ceil((C - p) / l.r), up = need(s, UP), hm = need(s, UP + 3000), d = $('srvd'); $('srvT').textContent = 'Завод пального на Марсі';
    const st = (v, t) => row2(t, v === null ? 'Не вистачить' : v < .5 ? 'Уже вистачить' : `Ще ${X.nf(Math.ceil(v))} т`, v !== null && v < .5 ? 'pos' : '');
    $('srvP').innerHTML = l.t > 0 ? `<p>Роботи збирають завод просто неба. Лишилося <b>${X.nf(Math.ceil(l.t))} діб</b>.</p>${PART.map((n, i) => `<div class="nst${i < k ? ' ok' : ''}"><i>${i < k ? '✓' : i + 1}</i><b>${n}</b></div>`).join('')}<button class="go wd" data-fr="wt:${Math.ceil(l.t)}">Дочекатися монтажу</button>`
      : `<div class="fdb"><i style="width:${p / C * 100}%"></i><b>${X.nf(p)} з ${X.nf(C)} т у баках</b></div>${row2('Завод дає', `${X.nf(l.r, 1)} т на добу`)}${row2('Реактор', '1 МВт')}${row2(l.ice ? 'Вода: підземний лід' : 'Вода: вологий ґрунт', `широта ${X.nf(l.la)}°`)}${l.ice ? '' : '<p class="cap">Близько до екватора льоду біля поверхні немає. Воду випарюють із ґрунту, тому виходить повільніше.</p>'}<h3>На що вистачить</h3>${st(up, 'Вийти на орбіту Марса')}${st(hm, 'Полетіти до Землі')}${dn > 0 ? `<button class="go wd" data-fr="wt:${Math.min(dn, 90)}">Почекати ${X.nf(Math.min(dn, 90))} діб</button>${dn > 90 ? `<button class="wd" data-fr="wt:${dn}">До повних баків: ${X.nf(dn)} діб</button>` : ''}` : '<p class="adv yes">Баки повні. Можна злітати.</p>'}<p class="cap">Завод лишиться на Марсі, коли корабель злетить. На орбіті цей корабель може стати складом для інших.</p>`;
    if (!d.open) { X.hold(); d.showModal(); } $('srvP').scrollTop = 0;
  }
  // Чому тут не заправитися просто так і що для цього треба
  function make() {
    const d = $('srvd'), w = W(), pr = w.free ? 0 : X.price(pdes()); $('srvT').textContent = 'Пальне з повітря Марса';
    $('srvP').innerHTML = `<p>На Марсі немає заводів. Щоб робити там пальне, завод треба привезти із Землі.</p><h3>Що везе корабель</h3>${PART.map((n, i) => `<p><span class="nmb">${i + 1}</span>${n}</p>`).join('')}${row2('Усе разом', '100 т')}${row2('Дає пального', '≈ 1,6 т на добу')}${row2('Повні баки Starship', '≈ 2,5 року')}<h3>Як це зробити</h3><p><span class="nmb">1</span>Запускаєте Starship із заводом.</p><p><span class="nmb">2</span>Заправляєте його на орбіті Землі й летите до Марса.</p><p><span class="nmb">3</span>Сідаєте далеко від екватора, де під ґрунтом є лід. Більшу частину швидкості гасить атмосфера.</p><p><span class="nmb">4</span>Розгортаєте завод і чекаєте, поки він наповнить баки.</p><button class="go wd" data-fr="pgo">${pr ? `Готувати корабель: ${X.cash(pr)}` : 'Готувати корабель'}</button><p class="adv"><b>У житті.</b> <span>На Марсі поки зробили лише 122 грами кисню: прилад MOXIE на марсоході. Завод такого розміру й реактор на 1 МВт люди ще не збудували.</span></p>`;
    if (!d.open) { X.hold(); d.showModal(); } $('srvP').scrollTop = 0;
  }
  const pdes = () => { const d = Parts.clone(Parts.READY.find(q => q.name === 'Starship із заводом')); d.about = d.info; delete d.info; d.target = 200; return d; };
  function act(v) {
    const [a, n] = v.split(':'); if (a === 'to') return show(n); if (a === 'open') return show(n); if (a === 'wake') return wake(+n); if (a === 'ctl') { const m = X.crafts().find(x => String(x.uid) === n); $('srvd').close(); return m && X.ctl(m); } if (a === 'self') { $('srvd').close(); return X.go(plan(sel), sel); } if (a === 'look') return X.view('q:depot1200', 'Паливний склад', 'Нержавка під білою ізоляцією, сонячні панелі, радіатори, стикувальний вузол і плита з трубами метану й кисню. Крутіть пальцем.');
if (a === 'pgo') { $('srvd').close(); return X.go(pdes(), 'mars'); }
    if (a === 'wt') { const s = X.ship(); if (!s || !s.ipl || s.phase !== 'landed') return $('srvd').close(); X.wait(s, +n); X.fx('good'); X.save(); X.state(); return plant(s); }
  }
  // Скільки ще треба долити, щоб вистачило на dv. null — не вистачить і повних баків
  function need(s, dv) { const c = Sim.cur(s); if (!c) return null; const m = Sim.mass(s) - c.prop, p = m * (Math.exp(dv * 1.04 / (c.isp * 9.80665)) - 1); return s.si === s.stages.length - 1 && p > c.cap ? null : Math.max(0, (p - c.prop) / 1e3); }
  function start(x) { X = x; ['srv', 'srvd'].forEach(i => $(i).addEventListener('click', e => { const b = e.target.closest('[data-fr]'); if (b) act(b.dataset.fr); })); }
  return { start, at, sent, mine, all, run, fix, eta, open, take, time, show, make, deploy, plant, isP, UP, need, calc, load, TO, get list() { return L(); } };
})();
