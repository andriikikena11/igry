// Після посадки гравець вирішує, що робити з ракетою: ремонт, пальне й новий зліт, музей або брухт
const Yard = (() => {
  let X = null; const $ = i => document.getElementById(i), W = () => X.W(), DAY = 86400, TON = 4e-4;
  // Лом: нержавійка близько 1,2 $ за кілограм, алюміній 1,8 $. Двигуни після польоту купують за дрібну частку
  const dry = b => b.dry || (b.v || 0) * 700, scrap = b => Math.round((dry(b) * 1.4e-6 + (b.v || 0) * .02) * 100) / 100;
  const park = () => W().park || [], byId = i => park().find(q => q.id === i), ofShip = x => x && (byId(x.pkid) || park().slice().reverse().find(q => q.from === x.name && q.k !== 'core' && q.k !== 'side' && Math.abs(q.t - x.t) < 30 * DAY)) || null;
  const here = b => { const m = X.main(); return m && m.phase === 'landed' && m.body === 'earth' && ofShip(m) === b ? m : null; }, drop = b => { W().park = park().filter(q => q !== b); };
  const can = x => { const c = Sim.cur(x); return !!c && !c.pay && c.vac > 0; }, dv = x => Sim.deltaV(x);
  // Повні баки двигуни корабля можуть і не відірвати від землі: тяга має бути на 25% більша за вагу
  const lim = x => { const c = Sim.cur(x), o = x.stages.slice(x.si + 1).reduce((a, q) => a + q.dry + q.prop, 0) + (x.pay && x.pay.mass || 0), m = c.sl / (1.25 * 9.81) - c.dry - o; return Math.max(0, Math.min(c.cap, m)); };
  const withProp = (x, p) => { const c = Sim.cur(x), q = c.prop; c.prop = p; const v = Sim.deltaV(x); c.prop = q; return v; };
  let cur = null, ask = null;
  const opt = (k, n, t, go, off) => `<div class="mis yd"><b>${n}</b><p>${t}</p><button data-yd="${k}"${go ? ' class="go"' : ''}${off ? ' disabled' : ''}>${off || { fix: 'У ремонт', fuel: 'Заправити', hop: 'Злетіти', mus: 'Віддати', scr: 'На брухт', wait: 'Промотати до готовності', again: 'Запустити знову' }[k]}</button></div>`;
  function open(b) {
    if (typeof b === 'string') b = byId(b); if (!b) return; cur = b; ask = null; paint(); const d = $('srvd'); if (!d.open) { X.hold(); d.showModal(); } $('srvP').scrollTop = 0;
  }
  function paint() {
    const w = W(), b = cur, x = here(b), life = Park.life(b), old = b.fl >= life, rdy = b.ready <= w.t + 60, cash = v => w.free ? '0' : X.cash(v), days = Park.days(w, b), H = []; $('srvT').textContent = 'Що робити далі';
    const n = x && x.tl && x.tl.L ? x.tl.L.length : 0, st = b.dec ? 'Стоїть там, де сів. Чекає на ваше рішення' : old ? 'Ресурс вичерпано' : rdy ? 'Готовий до пуску' : 'У ремонтному цеху';
    H.push(`<div class="fin">${`<span class="im">${X.parkPic(b)}</span>`}<div><h2>${Park.nm(b)}</h2><p>${b.from ? `<span>${X.esc(b.from)}.</span> ` : ''}<span>${st}</span></p></div></div><div class="rw"><span>Польотів</span><b>${X.nf(b.fl)} з ${X.nf(life)}</b></div>${n ? `<div class="rw"><span>Бракує плиток</span><b class="neg">${X.nf(n)}</b></div>` : ''}${b.tx > 300 ? `<div class="rw"><span>Найбільший нагрів</span><b>${X.nf(b.tx)} °C</b></div>` : ''}${x && can(x) ? `<div class="rw"><span>Лишилося пального</span><b>${X.nf(Sim.cur(x).prop / 1e3)} т</b></div>` : ''}`);
    if (ask) { H.push(ask === 'scr' ? `<h3>Точно порізати?</h3><p>Ракети більше не буде. Отримаєте ${cash(scrap(b))}.</p><button class="wd go" data-yd="scr2">Так, на брухт</button>` : `<h3>Віддати назавжди?</h3><p>Ракета стоятиме в музеї й більше не полетить. Репутація зросте.</p><button class="wd go" data-yd="mus2">Так, у музей</button>`, '<button class="wd" data-yd="no" style="margin-top:8px">Ні, назад</button>'); $('srvP').innerHTML = H.join(''); return; }
    if (b.dec) {
      H.push('<h3>Виберіть, що далі</h3>'); const c = Park.fix(w, b);
      if (!old) H.push(opt('fix', 'Ремонтний цех', `<span>Огляд, нові плитки, перевірка двигунів.</span> <span>${X.nf(days)} діб, ${cash(c)}.</span> <span>Новий коштує ${cash(b.v)}.</span>`, 1, !w.free && c > w.money ? 'Бракує грошей' : ''));
      if (x && can(x)) { const c0 = Sim.cur(x), M = lim(x), t = Math.max(0, M - c0.prop) / 1e3, v = dv(x), f = withProp(x, Math.max(M, c0.prop)), fc = t * TON + .3, cut = M < c0.cap * .98; if (t > 1) H.push(opt('fuel', 'Заправити й летіти без ремонту', `<span>${X.nf(t)} т пального, 2 доби, ${cash(fc)}.</span> <span>Дешево, але ніхто не оглядав двигуни: ризик відмови близько ${X.nf(hopRisk(b) * 100)}%.</span> ${cut ? '<span>Більше не нальємо: повний корабель свої двигуни не піднімуть.</span> ' : ''}<span>Запас буде ${X.kms(f)}.</span> <span>${f < 9300 ? 'До орбіти треба близько 9,4 км/с, тож без першого ступеня вийде лише підскок.' : 'До орбіти має вистачити.'}</span>`, 0, !w.free && fc > w.money ? 'Бракує грошей' : '')); if (v > 50) H.push(opt('hop', 'Злетіти на тому, що є', `<span>Запас буде ${X.kms(v)}.</span> <span>${v < 9300 ? 'Вистачить лише на підскок, не на орбіту.' : 'До орбіти має вистачити.'}</span>`)); }
    } else if (old) H.push('<h3>Виберіть, що далі</h3><p>Метал утомився, летіти знову небезпечно.</p>');
    else if (rdy) H.push('<h3>Виберіть, що далі</h3>', opt('again', 'Запустити знову', 'Складемо ту саму ракету з цим кораблем чи ступенем. Старт із космодрому, як завжди.', 1));
    else H.push('<h3>Виберіть, що далі</h3>', opt('wait', 'Ремонт триває', `<span>Готовий ${X.date(b.ready)}.</span> <span>Можна тим часом робити інше.</span>`, 1));
    H.push(opt('mus', 'У музей', 'Falcon 9 стоять у музеях, люди їх люблять. Грошей не буде, зате зросте репутація.'), opt('scr', 'На металобрухт', `Дадуть ${cash(scrap(b))}: метал коштує дуже мало, дорога лише робота.`));
    if (b.dec) H.push('<p class="cap">Можна закрити й вирішити потім: корабель стоятиме в розділі «Моє майно».</p>'); $('srvP').innerHTML = H.join('');
  }
  const hopRisk = b => Math.min(.5, (.12 + .05 * (b.fl - 1)) * Eco.risk(W()));
  // Корабель знову злітає: з парку він виїжджає і після посадки повернеться туди сам
  function fly(x, b) { drop(b); const k = Object.keys(x.blk || {}).find(q => x.blk[q].k === b.k); if (k) x.blk[k] = Object.assign({}, b, { dec: 0 }); x.paid = 0; x.pkid = null; x.fails = []; if (!W().free && Math.random() < hopRisk(b)) x.fails.push({ si: x.si, at: 1 - Sim.cur(x).prop / Sim.cur(x).cap + .03 + Math.random() * .3, kind: Math.random() < .6 ? 'soft' : 'hard' }); X.lift(x); }
  function act(k) {
    const w = W(), b = cur, x = here(b); if (!b) return; const done = () => { X.save(); X.state(); paint(); };
    if (k === 'no') { ask = null; return paint(); } if (k === 'scr' || k === 'mus') { ask = k; paint(); $('srvP').scrollTop = 9999; return; }
    if (k === 'fix') { const c = Park.fix(w, b), d = Park.days(w, b); X.money(-c, 'test', 'Ремонт: ' + Park.nm(b)); b.dec = 0; b.pd = 1; b.ready = w.t + d * DAY; X.fx('snap'); X.say(`Корабель поїхав у ремонтний цех на ${X.nf(d)} діб`, 'good'); return done(); }
    if (k === 'wait') { const d = Park.wait(w, b); X.pass(d); X.say('Ремонт завершено. Можна летіти знову', 'good'); X.fx('good'); return done(); }
    if (k === 'again') { $('srvd').close(); return X.again(b); }
    if (k === 'fuel' && x) { const c = Sim.cur(x), M = lim(x), t = Math.max(0, M - c.prop) / 1e3; X.money(-(t * TON + .3), 'fly', 'Пальне після посадки'); c.prop = Math.max(M, c.prop); if (x.seen) x.seen.dry = false; X.rest(x, 2); X.fx('snap'); X.say('Заправили. Можна злітати', 'good'); return done(); }
    if (k === 'hop' && x) { $('srvd').close(); return fly(x, b); }
    if (k === 'scr2' || k === 'mus2') { drop(b); if (x) x.sold = 1; if (k === 'scr2') { X.money(scrap(b), 'sell', 'Металобрухт: ' + Park.nm(b)); X.say(`Порізали на брухт: +${X.cash(scrap(b))}`, 'good'); } else { const up = w.musT && w.t - w.musT < 365 * DAY ? 1 : 4; w.musT = w.t; w.rep = Math.min(100, w.rep + up); X.say(`Ракета в музеї. Репутація +${up}`, 'good'); } $('srvd').close(); X.save(); X.state(); if (x) X.han(); else X.own(); }
  }
  function start(x) { X = x; $('srvP').addEventListener('click', e => { const q = e.target.closest('[data-yd]'); if (q && !q.disabled) act(q.dataset.yd); }); }
  return { start, open, ofShip, wait: x => { const b = ofShip(x); return !!(b && b.dec); } };
})();
