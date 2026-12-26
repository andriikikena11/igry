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
  // Склад, який гравець веде сам: від старту до орбіти іншої планети
  const mine = b => X.crafts().find(x => x.far && x.kind === 'ship' && !x.sold && x.phase !== 'end' && (!b || x.far === b)) || null;
  const plan = b => { const d = Parts.clone(Parts.READY.find(q => q.dep === CAP)); d.about = d.info; delete d.info; delete d.dep; d.far = b; d.target = 200; return d; };
  function open(x) {
    const w = W(), B = Space.B[x.body], t = Math.floor(Sim.cur(x).prop / 1e3), id = w.farn = (w.farn || 0) + 1, t0 = Math.round(x.t) + id; L().push({ id, b: x.body, st: 'on', t, arr: x.t, sat: t0, me: 1 });
    w.sats.push({ name: I18n.tr('Паливний склад'), look: 'depot1200', body: x.body, t: x.t, t0, r: x.r.slice(), v: x.v.slice(), count: 1, caps: [], h: 1, far: id }); x.sold = 1; X.end(x, 'x:sat:' + t0); X.save(); X.say(`Ви довели склад: ${B.name}, ${X.nf(t)} т пального`, 'good');
  }
  let msg = '', ask = 0;
  function send(b) {
    const w = W(), o = load(), q = calc(b); if (q.err || q.got < 20) return; if ((sent(b) || mine(b)) && !ask) { ask = 1; return show(b, 1); } ask = 0; const c = w.free ? 0 : SHIP + o.c; if (w.money < c) return X.say(`Бракує грошей: треба ${X.cash(c)}`, 'warn'); X.money(-c, 'build', 'Паливо до іншої планети'); if (o.own) Fuel.take(o.own); w.farn = (w.farn || 0) + 1;
    L().push({ id: w.farn, b, st: 'wait', tb: q.tb, arr: q.arr, t: q.got, c, own: o.own }); X.save(); X.state(); X.fx('go'); msg = `Готово, склад замовлено. Відлетить ${X.date(q.tb)}, прибуде ${X.date(q.arr)}.`; show(b);
  }
  // До відльоту можна передумати: гроші й пальне повертаються повністю
  const back = q => W().free ? 0 : q.c === undefined ? SHIP + CAP * load().p : q.c;
  function cancel(id) { const l = L(), i = l.findIndex(q => q.id === id && q.st === 'wait'); if (i < 0) return show(); const q = l[i], c = back(q), f = Fuel.dep; if (c) X.money(c, 'build', 'Скасовано: паливо до іншої планети'); if (q.own && f) f.t = Math.min(f.cap, f.t + q.own); l.splice(i, 1); X.save(); X.state(); X.fx('cash'); msg = c ? `Скасовано. Повернули ${X.cash(c)}.` : 'Скасовано.'; show(q.b); }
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
  function item(z) { return `<div class="rnc"><b>${Space.B[z.b].name}: ${X.nf(z.t)} т</b><em class="${z.st === 'on' ? 'ok' : 'run'}">${ST[z.st]}</em>${z.st === 'on' ? '' : `<span>${z.st === 'wait' ? `Відлетить ${X.date(z.tb)}, прибуде ${X.date(z.arr)}.` : `Прибуде ${X.date(z.arr)}.`}</span>`}${z.st === 'wait' ? `<button data-fr="cancel:${z.id}">${back(z) ? `Скасувати й повернути ${X.cash(back(z))}` : 'Скасувати'}</button>` : ''}</div>`; }
  function show(b, keep) {
    if (!keep) ask = 0; if (b && TO.includes(b)) sel = b; else if (b) { const p = Space.B[b] && Space.B[b].p; if (TO.includes(p)) sel = p; } const d = $('srvd'), w = W(), o = load(), q = calc(sel), c = SHIP + o.c, row = (a, v, e) => `<div class="rw"><span>${a}</span><b class="${e || ''}">${v}</b></div>`, me = mine(), had = sent(sel) || mine(sel), ok = !q.err && q.got >= 20, pr = ok && !w.free ? X.price(plan(sel)) : 0, m = msg; msg = '';
    $('srvT').textContent = 'Пальне біля планет'; $('srvP').innerHTML = `${m ? `<p class="adv yes" role="status">${m}</p>` : ''}${me ? `<div class="rnc"><b>Ваш склад: ${Space.B[me.far].name}</b><em class="run">${me.phase === 'pad' ? 'На старті' : 'Ведете ви'}</em><button class="go" data-fr="ctl">До корабля</button></div>` : ''}${L().length ? `<h3>Уже відправлено: ${X.nf(L().length)}</h3>${L().map(item).join('')}` : ''}
<h3>Куди відправити</h3><div class="jrf">${TO.map(k => `<button data-fr="to:${k}" aria-pressed="${k === sel}">${Space.B[k].name}</button>`).join('')}</div><button class="fdp" style="margin-top:10px" data-fr="look">${Draw.pic('depot1200')}<span>Крутити у 3D</span></button>
${q.err ? `<p class="adv no">${q.err}</p>` : `${row('Заливаємо біля Землі', `${X.nf(CAP)} т`)}${row('Найближчий відліт', X.date(q.tb))}${row('Прибуття', X.date(q.arr))}${row('Розгін і гальмування', X.kms(q.dv))}${row('Довезе', ok ? `≈ ${X.nf(q.got)} т` : 'Нічого', ok ? 'pos' : 'neg')}<p class="cap">Решту пального склад спалить сам: на розгін від Землі й гальмування біля цілі.</p>`}
${q.err ? '' : !ok ? '<p class="adv no">Так далеко хімічні двигуни пального не довезуть: усе згорить у дорозі.</p>' : `<h3>Зробити все самому</h3>${me ? '<p>Один склад ви вже ведете. Спершу доведіть його.</p>' : `<p><span class="nmb">1</span>Запускаєте склад на орбіту Землі.</p><p><span class="nmb">2</span>Заправляєте його танкерами: кнопка «Дозаправити».</p><p><span class="nmb">3</span>Тиснете «Летіти» й ведете його до цілі.</p><p><span class="nmb">4</span>На орбіті цілі тиснете «Лишити тут складом».</p><button class="go wd" data-fr="self">${pr ? `Запустити самому: ${X.cash(pr)}` : 'Запустити самому'}</button>${pr ? '<p class="cap">Це ціна ракети зі складом. Пальне заправляєте окремо.</p>' : ''}`}
<h3>Доручити команді</h3>${had && !ask ? '<p>Склад до цієї цілі вже є. Другий потрібен, лише якщо пального замало.</p>' : ''}${ask ? `<div class="rnc"><b>Відправити ще один склад?</b><p>${w.free ? 'До цієї цілі склад уже є.' : `До цієї цілі склад уже є. Спишемо ще ${X.cash(c)}.`}</p><button class="go" data-fr="send">Так, ще один</button><button data-fr="no">Ні, досить</button></div>` : `${w.free ? '' : row('Склад і його пуск', X.cash(SHIP)) + (o.own ? row('Зі свого складу', `${X.nf(o.own)} т`, 'pos') : '') + (o.rest ? row(o.tk ? `Своїми танкерами, рейсів: ${X.nf(o.n)}` : 'Чужими танкерами', X.cash(o.c)) : '')}<button class="wd" data-fr="send">${had ? 'Відправити ще один' : w.free ? 'Доручити команді' : `Доручити команді: ${X.cash(c)}`}</button>`}`}
<h3>Як повернутися з планети</h3><p><span class="nmb">1</span>Склад прибуває раніше за вас.</p><p><span class="nmb">2</span>На орбіті планети тисніть «Заправитися зі складу».</p><p><span class="nmb">3</span>На Марсі пальне можна робити на місці: кнопка «Зробити пальне» після посадки.</p><p class="cap">У житті такого ще ніхто не робив. Фізика це дозволяє, але перекачувати сотні тонн між кораблями в космосі люди тільки вчаться.</p>`;
    if (!d.open) { X.hold(); d.showModal(); } if (keep) { const e = $('srvP').querySelector('[data-fr=no]'); if (e) e.scrollIntoView({ block: 'center' }); } else $('srvP').scrollTop = 0;
  }
  // ---- Пальне з повітря Марса: реакція Сабатьє. CO2 з атмосфери, водень із льоду
  function make(s) {
    const w = W(), t = Sim.thirst(s), n = Math.ceil(t / RATE), has = w.isru || w.free; $('srvT').textContent = 'Пальне з повітря Марса';
    $('srvP').innerHTML = `<p>Повітря Марса майже все з вуглекислого газу, а в ґрунті є лід. З них завод робить метан і кисень: саме те, що спалюють ваші двигуни.</p><div class="rw"><span>Треба зробити</span><b>${X.nf(t)} т</b></div><div class="rw"><span>Час</span><b>${X.nf(n)} діб</b></div><div class="rw"><span>Потрібна потужність</span><b>≈ 600 кВт</b></div>${has ? '' : `<div class="rw"><span>Завод і сонячне поле</span><b>${X.cash(ISRU)}</b></div>`}<button class="go wd" data-fr="make">Зробити пальне</button><p class="cap">Вікно для дороги додому відкривається приблизно раз на 26 місяців.</p>`;
    $('srvd').cur = s; if (!$('srvd').open) { X.hold(); $('srvd').showModal(); } $('srvP').scrollTop = 0;
  }
  function act(v) {
    const [a, n] = v.split(':'); if (a === 'to') return show(n); if (a === 'open') return show(n); if (a === 'send') return send(sel); if (a === 'no') return show(sel); if (a === 'cancel') return cancel(+n); if (a === 'ctl') { const m = mine(); $('srvd').close(); return m && X.ctl(m); } if (a === 'self') { if (mine()) return show(sel); $('srvd').close(); return X.go(plan(sel), sel); } if (a === 'look') return X.view('q:depot1200', 'Паливний склад', 'Нержавка під білою ізоляцією, сонячні панелі, радіатори, стикувальний вузол і плита з трубами метану й кисню. Крутіть пальцем.');
    if (a === 'make') { const s = $('srvd').cur, w = W(); if (!s || s !== X.ship() || s.phase !== 'landed') return; if (!w.isru && !w.free) { if (w.money < ISRU) return X.say(`Бракує грошей: треба ${X.cash(ISRU)}`, 'warn'); X.money(-ISRU, 'build', 'Завод пального на Марсі'); } w.isru = 1; const d = Math.ceil(Sim.thirst(s) / RATE); Sim.advance(s, d * DAY); Sim.refuel(s); $('srvd').close(); X.fx('good'); X.say(`Минуло ${X.nf(d)} діб. Баки повні марсіанським пальним`, 'good'); X.save(); }
  }
  // Скільки ще треба долити, щоб вистачило на dv. null — не вистачить і повних баків
  function need(s, dv) { const c = Sim.cur(s); if (!c) return null; const m = Sim.mass(s) - c.prop, p = m * (Math.exp(dv * 1.04 / (c.isp * 9.80665)) - 1); return s.si === s.stages.length - 1 && p > c.cap ? null : Math.max(0, (p - c.prop) / 1e3); }
  function start(x) { X = x; ['srv', 'srvd'].forEach(i => $(i).addEventListener('click', e => { const b = e.target.closest('[data-fr]'); if (b) act(b.dataset.fr); })); }
  return { start, at, sent, mine, open, take, time, show, make, need, calc, load, TO, get list() { return L(); } };
})();
