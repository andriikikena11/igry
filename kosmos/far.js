// Пальне біля інших планет: утеплений склад летить туди сам і чекає на орбіті. Скільки довезе, рахує та сама фізика польоту
const Far = (() => {
  const $ = i => document.getElementById(i), DAY = 86400, CAP = 1200, SHIP = 220, TO = ['moon', 'mars', 'venus', 'jupiter', 'saturn'], ISRU = 150, RATE = 2.5; let X = null; const W = () => X.W(), L = () => W().far = W().far || [];
  const at = b => L().filter(q => q.b === b && q.st === 'on' && q.t >= 1).sort((a, c) => c.t - a.t)[0] || null, sent = b => L().find(q => q.b === b && q.st !== 'on') || null;
  // Скільки коштує налити 1200 т на орбіті Землі: спершу свій склад, далі свої танкери або чужі
  function load() { const f = Fuel.dep, own = f ? Math.min(CAP, Math.floor(f.t)) : 0, tk = Fuel.all && Fuel.all.tk.some(q => !q.one), rest = CAP - own, p = tk ? .18 : Fuel.ref(), n = Math.ceil(rest / 100); return { own, rest, tk, p, n, c: rest * p, days: 3 + n * 3 }; }
  const memo = {}; function calc(b) {
    const w = W(), o = load(), t = w.t + o.days * DAY, key = b + Math.floor(t / DAY / 5); if (memo[key]) return memo[key]; const s = Sim.create(Parts.clone(Parts.READY.find(q => q.dep === CAP)), { t, target: 400 }), k = Sim.ring('earth', 4e5, 28.5, 0, 0, t), c = s.stages[1];
    Object.assign(s, { si: 1, phase: 'fly', body: 'earth', r: k.r, v: k.v, t, hasFair: false, throttle: 0, n: Space.unit(Space.cross(k.r, k.v)) }); c.prop = c.cap; const p = Sim.plan(s, b); if (p.err) return memo[key] = { err: p.err };
    const m0 = Sim.mass(s), dry = m0 - c.prop, dv = p.dv + (p.cap || 0) + 60, arr = p.t1 || p.tb + (p.tof || 0), mo = (arr - t) / DAY / 30, got = (m0 / Math.exp(dv / (c.isp * 9.80665)) - dry) / 1e3 * Math.pow(.997, mo); return memo[key] = { tb: p.tb, arr, dv, a: p.dv, z: p.cap || 0, got: Math.floor(got) };
  }
  function send(b) {
    const w = W(), o = load(), q = calc(b); if (q.err || q.got < 20) return; const c = SHIP + o.c; if (!w.free && w.money < c) return X.say(`Бракує грошей: треба ${X.cash(c)}`, 'warn'); X.money(-c, 'build', 'Паливо до іншої планети'); if (o.own) Fuel.take(o.own); w.farn = (w.farn || 0) + 1;
    L().push({ id: w.farn, b, st: 'wait', tb: q.tb, arr: q.arr, t: q.got }); X.save(); X.state(); X.fx('go'); X.say(`Склад відлетить ${X.date(q.tb)} і прибуде ${X.date(q.arr)}`, 'good'); show(b);
  }
  function time(w, days) {
    for (const q of w.far || []) {
      if (q.st === 'wait' && w.t >= q.tb) q.st = 'fly';
      if (q.st === 'fly' && w.t >= q.arr) { q.st = 'on'; const B = Space.B[q.b], h = B.gas ? B.R * 12 : Math.max(4e5, (B.atm ? B.atm.top : 0) + 1.5e5), k = Sim.ring(q.b, h, 25, q.id, 0, w.t); q.sat = Math.round(w.t) + q.id; w.sats.push({ name: I18n.tr('Паливний склад'), look: 'depot1200', body: q.b, t: w.t, t0: w.t + q.id, r: k.r, v: k.v, count: 1, caps: [], h: 1, far: q.id }); X.say(`Паливний склад прибув: ${B.name}, ${X.nf(q.t)} т пального`, 'good'); X.save(); }
      else if (q.st === 'on') q.t *= Math.pow(.997, days / 30);
    }
  }
  const take = (b, m) => { const q = at(b); if (q) q.t = Math.max(0, q.t - m); };
  // ---- Вікно: обрати планету, побачити, скільки довезе, відправити
  let sel = 'mars'; const ST = { wait: 'Чекає вікна для відльоту', fly: 'Летить до планети', on: 'Чекає на орбіті' };
  function show(b) {
    if (b && TO.includes(b)) sel = b; else if (b) { const p = Space.B[b] && Space.B[b].p; if (TO.includes(p)) sel = p; } const d = $('srvd'), w = W(), o = load(), q = calc(sel), B = Space.B[sel], c = SHIP + o.c, row = (a, v, e) => `<div class="rw"><span>${a}</span><b class="${e || ''}">${v}</b></div>`;
    $('srvT').textContent = 'Пальне біля планет'; $('srvP').innerHTML = `<button class="fdp" data-fr="look">${Draw.pic('depot1200')}<span>Крутити у 3D</span></button><p>Склад із пальним летить першим і чекає на орбіті планети. Ваш корабель прилетить, заправиться й зможе повернутися.</p><div class="jrf">${TO.map(k => `<button data-fr="to:${k}" aria-pressed="${k === sel}">${Space.B[k].name}</button>`).join('')}</div>
${q.err ? `<p class="adv no">${q.err}</p>` : `${row('Заливаємо біля Землі', `${X.nf(CAP)} т`)}${row('Відліт', X.date(q.tb))}${row('Прибуття', X.date(q.arr))}${row('Розгін і гальмування', X.kms(q.dv))}${row('Довезе', q.got >= 20 ? `${X.nf(q.got)} т` : 'Нічого', q.got >= 20 ? 'pos' : 'neg')}<p class="cap">Решту пального склад спалить сам: на розгін від Землі й гальмування біля цілі.</p>
${q.got < 20 ? '<p class="adv no">Так далеко хімічні двигуни пального не довезуть: усе згорить у дорозі.</p>' : `${w.free ? '' : row('Склад і його пуск', X.cash(SHIP)) + (o.own ? row('Зі свого складу', `${X.nf(o.own)} т`, 'pos') : '') + (o.rest ? row(o.tk ? `Своїми танкерами, рейсів: ${X.nf(o.n)}` : 'Чужими танкерами', X.cash(o.c)) : '') + (o.tk ? '' : '<p class="cap">Зі своїм танкером пальне коштує в багато разів менше.</p>')}<button class="go wd" data-fr="send">${w.free ? 'Відправити' : `Відправити: ${X.cash(c)}`}</button>`}`}
${L().length ? `<h3>Відправлені склади</h3>${L().map(z => `<div class="rw"><span>${Space.B[z.b].name}: ${X.nf(z.t)} т</span><b>${ST[z.st]}</b>${z.st === 'on' ? '' : `<small>${X.date(z.st === 'wait' ? z.tb : z.arr)}</small>`}</div>`).join('')}` : ''}
<h3>Як повернутися з планети</h3><p><span class="nmb">1</span>Склад прибуває раніше за вас.</p><p><span class="nmb">2</span>На орбіті планети тисніть «Заправитися зі складу».</p><p><span class="nmb">3</span>На Марсі пальне можна робити на місці: кнопка «Зробити пальне» після посадки.</p><p class="cap">У житті такого ще ніхто не робив. Фізика це дозволяє, але перекачувати сотні тонн між кораблями в космосі люди тільки вчаться.</p>`;
    if (!d.open) { X.hold(); d.showModal(); } $('srvP').scrollTop = 0;
  }
  // ---- Пальне з повітря Марса: реакція Сабатьє. CO2 з атмосфери, водень із льоду
  function make(s) {
    const w = W(), t = Sim.thirst(s), n = Math.ceil(t / RATE), has = w.isru || w.free; $('srvT').textContent = 'Пальне з повітря Марса';
    $('srvP').innerHTML = `<p>Повітря Марса майже все з вуглекислого газу, а в ґрунті є лід. З них завод робить метан і кисень: саме те, що спалюють ваші двигуни.</p><div class="rw"><span>Треба зробити</span><b>${X.nf(t)} т</b></div><div class="rw"><span>Час</span><b>${X.nf(n)} діб</b></div><div class="rw"><span>Потрібна потужність</span><b>≈ 600 кВт</b></div>${has ? '' : `<div class="rw"><span>Завод і сонячне поле</span><b>${X.cash(ISRU)}</b></div>`}<button class="go wd" data-fr="make">Зробити пальне</button><p class="cap">Вікно для дороги додому відкривається приблизно раз на 26 місяців.</p>`;
    $('srvd').cur = s; if (!$('srvd').open) { X.hold(); $('srvd').showModal(); } $('srvP').scrollTop = 0;
  }
  function act(v) {
    const [a, n] = v.split(':'); if (a === 'to') return show(n); if (a === 'open') return show(n); if (a === 'send') return send(sel); if (a === 'look') return X.view('q:depot1200', 'Паливний склад', 'Нержавка під білою ізоляцією, сонячні панелі, радіатори, стикувальний вузол і плита з трубами метану й кисню. Крутіть пальцем.');
    if (a === 'make') { const s = $('srvd').cur, w = W(); if (!s || s !== X.ship() || s.phase !== 'landed') return; if (!w.isru && !w.free) { if (w.money < ISRU) return X.say(`Бракує грошей: треба ${X.cash(ISRU)}`, 'warn'); X.money(-ISRU, 'build', 'Завод пального на Марсі'); } w.isru = 1; const d = Math.ceil(Sim.thirst(s) / RATE); Sim.advance(s, d * DAY); Sim.refuel(s); $('srvd').close(); X.fx('good'); X.say(`Минуло ${X.nf(d)} діб. Баки повні марсіанським пальним`, 'good'); X.save(); }
  }
  // Скільки ще треба долити, щоб вистачило на dv. null — не вистачить і повних баків
  function need(s, dv) { const c = Sim.cur(s); if (!c) return null; const m = Sim.mass(s) - c.prop, p = m * (Math.exp(dv * 1.04 / (c.isp * 9.80665)) - 1); return s.si === s.stages.length - 1 && p > c.cap ? null : Math.max(0, (p - c.prop) / 1e3); }
  function start(x) { X = x; ['srv', 'srvd'].forEach(i => $(i).addEventListener('click', e => { const b = e.target.closest('[data-fr]'); if (b) act(b.dataset.fr); })); }
  return { start, at, sent, take, time, show, make, need, calc, load, TO, get list() { return L(); } };
})();
