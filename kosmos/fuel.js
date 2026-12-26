// Паливний склад на орбіті: танкери возять пальне, повертаються на Землю, їх оглядають і заправляють знову. Продаж клієнтам і гравцям у кімнаті.
const Fuel = (() => {
  const $ = i => document.getElementById(i), DAY = 86400, cl = (x, a, b) => Math.max(a, Math.min(b, x)), r1 = v => Math.round(v * 10) / 10; let X = null; const W = () => X.W();
  const DEP = [[150, 45], [500, 110], [1200, 220]], BIG = { cap: 110, c: 60, fly: 14, fix: 9 }, ONE = { cap: 15, fly: 11 };
  const F = () => W().fd, years = () => Math.max(0, (W().t - Space.T0) / DAY / 365.25), rep = () => .65 + .7 * (W().rep || 0) / 100;
  // Ринкова ціна тонни на низькій орбіті, млн $: зараз кілограм туди коштує близько 2 700 $, далі дешевшає
  const ref = () => .5 + 2.3 * Math.exp(-years() / 9), base = () => Math.min(25, 2.5 + 1.2 * years()), want = p => base() * 1.1 * Math.pow(ref() / p, 1.8) * rep();
  const upkeep = () => .4 + .0008 * F().cap, room = () => F().cap - F().t - F().tk.filter(q => q.st === 'up').reduce((a, q) => a + (q.one ? ONE.cap : BIG.cap), 0);
  // Скільки коштує один пуск танкера, зробленого з цієї ракети. Що повертається — платимо лише за знос, що згорає — платимо повністю
  function trip(s) {
    const L = s.stages.filter(x => !x.pay), top = L[L.length - 1], full = !!(top && top.shield && top.land); let c = 0, m = 0; for (const x of L) { const f = full || x.land && x !== top || x.back; c += (x.cost || 0) * (f ? .06 : 1); m += x.dry + (x.cap || x.prop); if (x.b) { c += (x.b.cost || 0) * x.b.n * (f ? .06 : 1); m += (x.b.dry + (x.b.cap || x.b.prop)) * x.b.n; } } m /= 1e3;
    const cap = Math.round(cl(m * .03, 5, 150)), key = [top ? top.eng : '', top ? top.dia : 0].join(), own = full && (W().tkr || {})[key]; return { cap, full, key, own, b: full && !own ? r1((top.cost || 20) * 1.3) : 0, days: own ? 0 : full ? 60 : 30, part: !full && L.some(x => x !== top && (x.land || x.back)), c: r1(c + m * .0003 + 2 + m * .0008) };
  }
  function log(m) { const f = F(); f.log = f.log || []; f.log.unshift([Math.round(W().t), m]); if (f.log.length > 8) f.log.pop(); }
  function send(q) { const w = W(), f = F(); X.money(-(q.one ? ONE.fly : BIG.fly), 'sop', 'Пуск танкера'); q.st = 'up'; q.at = w.t + 2 * DAY; q.t0 = w.t; if (q.one) f.tk.push(q); }
  // ---- Час
  function time(w, days, say) {
    const f = w.fd; if (!f || !days) return; let sold = 0; X.money(-upkeep() / 30 * days, 'sop', 'Паливний склад'); f.t *= Math.pow(.988, days / 30);
    for (const q of f.tk.slice()) for (let g = 0; g < 9 && q.st !== 'home' && w.t >= q.at; g++) {
      if (q.st === 'up') { const t = Math.min(f.cap - f.t, q.one ? ONE.cap : BIG.cap); f.t += t; f.got = (f.got || 0) + t; if (q.one) { f.tk.splice(f.tk.indexOf(q), 1); log('Одноразовий танкер віддав пальне й згорів в атмосфері'); break; } q.fl++; q.w += .045; q.st = 'back'; q.at += DAY; }
      else if (q.st === 'back') { if (Math.random() < .004 + .06 * q.w * q.w) { f.tk.splice(f.tk.indexOf(q), 1); const z = q.w > .3; log(z ? 'Танкер згорів під час повернення: щит був зношений' : 'Танкер утрачено: під час посадки відмовив двигун'); say(z ? 'Танкер згорів під час повернення на Землю. Зношений щит треба міняти вчасно' : 'Танкер розбився під час посадки: відмовив двигун', 'bad'); break; } q.st = 'chk'; q.at += (5 + q.w * 12) * DAY; log(`Танкер ${q.n} сів. Оглядають щит і двигуни`); }
      else { if (q.st === 'fix') q.w = .05; q.st = 'home'; }
    }
    sold = Math.min(f.t, want(f.p) * days / 30); if (sold > 0) { f.t -= sold; f.sold = (f.sold || 0) + sold; X.money(sold * f.p, 'sat', 'Продаж пального'); }
    if (f.auto) for (const q of f.tk) if (q.st === 'home') { if (q.w > .55 && w.money > BIG.fix * 3) { X.money(-BIG.fix, 'sop', 'Ремонт танкера'); q.st = 'fix'; q.at = w.t + 20 * DAY; } else if (q.w <= .55 && room() >= BIG.cap * .9 && w.money > BIG.fly * 2) send(q); }
  }
  // ---- Екран
  const M = v => (v < 0 ? '−' : '+') + X.cash(Math.abs(v)), row = (a, b, c, s) => `<div class="rw"><span>${a}</span><b class="${c || ''}">${b}</b>${s ? `<small>${s}</small>` : ''}</div>`, per = p => X.cash(p) ;
  const income = () => { const f = F(), q = Math.min(want(f.p), f.t > 1 ? 1e9 : 0); return q * f.p - upkeep(); };
  function card() { const f = F(); return `<button class="prj${f ? ' on' : ''}" data-fd="show"><span class="im">${icon()}</span><b>Паливний склад на орбіті</b>${f ? `<span>Пального ${X.nf(f.t)} із ${X.nf(f.cap)} т. Танкерів: ${X.nf(f.tk.filter(q => !q.one).length)}</span><em class="${income() < 0 ? 'neg' : 'pos'}">${M(income())} на місяць</em>` : '<span>Танкери возять пальне в космос і повертаються. Продавайте його супутникам, буксирам і друзям.</span><em>Почати</em>'}</button>`; }
  const icon = () => '<svg viewBox="0 0 64 64" width="100%" height="100%"><rect x="6" y="22" width="36" height="20" rx="10" fill="#c9d3d6"/><rect x="18" y="22" width="4" height="20" fill="#2f6fd0"/><path d="M24 22V8M24 42V56" stroke="#2f6fd0" stroke-width="7"/><path d="M42 32h8" stroke="#8b969a" stroke-width="4"/><rect x="50" y="24" width="9" height="16" rx="4" fill="#ffb84a"/></svg>';
  // Схема: хто де зараз
  function pic() {
    const f = F(), k = f.t / f.cap, w = W().t; let h = 0; const at = q => { if (q.st === 'up') { const p = cl((w - q.t0) / (2 * DAY), 0, .92); return [70 + p * 150, 104 - Math.sin(p * 1.57) * 68, 80 * p + 5]; } if (q.st === 'back') return [150, 70, 215]; return null; };
    return `<svg viewBox="0 0 340 132" style="width:100%;border-radius:12px;display:block"><rect width="340" height="132" fill="#0b1a28"/><path d="M0 116Q170 92 340 122V132H0Z" fill="#2f5b45"/><g transform="translate(248 34)"><path d="M0-26V-10M0 10V26" stroke="#3a78d6" stroke-width="13"/><rect x="-44" y="-13" width="76" height="26" rx="13" fill="#20282d" stroke="#cfd8da" stroke-width="3"/><clipPath id="fdc"><rect x="-42" y="-11" width="72" height="22" rx="11"/></clipPath><rect clip-path="url(#fdc)" x="-42" y="-11" width="${72 * k}" height="22" fill="#e9a03b"/></g><text x="242" y="84" fill="#fff" font-size="14" text-anchor="middle" font-weight="700">${X.nf(f.t)} / ${X.nf(f.cap)} ${I18n.tr('т')}</text>${f.tk.map(q => { const p = at(q) || [26 + h++ * 17, 104, 0]; return `<g transform="translate(${p[0]} ${p[1]}) rotate(${p[2]})">${q.st === 'up' ? '<path d="M-3 9L0 20 3 9Z" fill="#ffb84a"/>' : ''}<rect x="-4" y="-12" width="8" height="21" rx="4" fill="${q.st === 'chk' || q.st === 'fix' ? '#8b969a' : '#ffd45c'}"/></g>`; }).join('')}</svg>`;
  }
  const ST = { home: 'Готовий до пуску', up: 'Летить до складу', back: 'Повертається на Землю', chk: 'Огляд і заправка', fix: 'Ремонт' };
  function show() {
    const d = $('srvd'), f = F(), y = $('srvP').scrollTop, o = d.open; $('srvT').textContent = 'Паливний склад'; let h;
    if (!f) h = `<div class="fin"><span class="im" style="width:64px">${icon()}</span><div><p>Везти пальне із Землі дорого: кілограм на орбіту зараз коштує близько 2 700 $. Хто робить це дешевше, той заробляє.</p></div></div><h3>Як це працює</h3><p><span class="nmb">1</span>Склад — великий утеплений бак на орбіті.</p><p><span class="nmb">2</span>Танкер злітає, віддає пальне й повертається на Землю.</p><p><span class="nmb">3</span>Його оглядають, лагодять щит, заправляють і запускають знову.</p><h3>Який склад вивести</h3>${DEP.map((q, i) => `<div class="mis"><b>Бак на ${X.nf(q[0])} т</b><p>Склад і пуск: ${X.cash(q[1])}</p><button class="go" data-fd="dep:${i}">Вивести</button></div>`).join('')}<p class="adv"><b>У житті.</b> <span>Танкер Starship задумано саме таким: вежа ловить його, і він летить знову. Першу невелику заправку станцій росіяни зробили ще 1978 року, а великих складів на орбіті ще немає.</span></p>`;
    else {
      const inc = income(), T = f.tk.filter(q => !q.one), up = DEP.findIndex(q => q[0] > f.cap), wn = want(f.p);
      h = `${pic()}<div class="k3" style="margin-top:9px"><div><span>Купують на місяць</span><b>${X.nf(Math.min(wn, 9999), 1)} т</b></div><div><span>Чистий дохід</span><b class="${inc < 0 ? 'neg' : ''}">${M(inc)}</b></div><div><span>Продано всього</span><b>${X.nf(f.sold || 0)} т</b></div></div>${f.t < 1 ? '<p class="adv no">Склад порожній: продавати нічого. Запустіть танкер.</p>' : ''}
<h3>Ваша ціна</h3><div class="rw"><label for="fdP">За тонну</label><b id="fdV">${X.cash(f.p)}</b><input id="fdP" type="range" min="0.1" max="6" step="0.05" value="${f.p}"><small id="fdW">${hint(f.p)}</small></div>
<h3>Танкери</h3>${T.map(q => `<div class="ofr"><b>Танкер ${q.n}</b><span>${X.nf(q.fl)} рейс.</span><small><span>${ST[q.st]}</span>${q.st !== 'home' ? ` (${X.date(q.at)})` : ''}.  <span>Щит зношено на ${X.nf(Math.min(1, q.w) * 100)}%.</span>${q.w > .55 ? ' <span class="neg">Летіти небезпечно!</span>' : ''}</small>${q.st === 'home' ? `<button class="go" data-fd="go:${q.n}">Запустити: ${X.cash(BIG.fly)}</button><button data-fd="fix:${q.n}">Ремонт: ${X.cash(BIG.fix)}</button>` : ''}</div>`).join('') || '<p>Танкерів ще немає.</p>'}
<button class="wd${T.length ? '' : ' go'}" data-fd="buy">Купити багаторазовий танкер: ${X.cash(BIG.c)}</button><p class="cap">Привозить ${BIG.cap} т за рейс. Після кожного рейсу щит зношується, тому потрібен огляд і ремонт.</p><button class="wd" data-fd="one">Одноразовий пуск: ${X.cash(ONE.fly)}</button><p class="cap">Привозить ${ONE.cap} т, а верхній ступінь згорає. Тонна виходить у п’ять разів дорожчою.</p>
<div class="rw"><span>Запускати й ремонтувати автоматично</span><button data-fd="auto" aria-pressed="${!!f.auto}">${f.auto ? 'Увімкнено' : 'Вимкнено'}</button></div>${up > 0 ? `<button class="wd" data-fd="dep:${up}">Більший бак на ${X.nf(DEP[up][0])} т: ${X.cash(DEP[up][1] - DEP[up - 1][1] * .5)}</button>` : ''}
${f.log && f.log.length ? `<h3>Події</h3>${f.log.map(q => `<p class="cap"><b>${X.date(q[0])}</b> <span>${q[1]}</span></p>`).join('')}` : ''}<p class="cap"><span>Утримання складу: ${X.cash(upkeep())} на місяць. Щомісяця випаровується трохи більше 1% пального.</span> <span>${X.net() ? 'Друзі в кімнаті бачать вашу ціну й можуть купити пальне.' : 'Зайдіть в «Грати онлайн», і друзі зможуть купувати пальне у вас.'}</span> <span>Час іде під час польотів і збірки.</span></p>`;
    }
    $('srvP').innerHTML = h; if (!o) { X.hold(); d.showModal(); $('srvP').scrollTop = 0; } else $('srvP').scrollTop = y;
  }
  const hint = p => { const k = p / ref(); return `<span>На ринку тонна коштує ${X.cash(ref())}.</span> <span>${k < .8 ? 'Дешевше за всіх: купують багато.' : k < 1.15 ? 'Звичайна ціна.' : k < 1.7 ? 'Дорожче за ринок: купують менше.' : 'Задорого: майже ніхто не купить.'}</span>`; };
  function act(v) {
    const w = W(), f = F(), [a, n] = v.split(':'), q = f && f.tk.find(z => z.n === +n && !z.one), ok = m => { X.save(); X.state(); X.fx('good'); if (m) X.say(m, 'good'); show(); X.redraw(); };
    if (a === 'show') return show();
    if (a === 'dep') { const D = DEP[+n]; if (!D) return; const c = f ? D[1] - DEP[+n - 1][1] * .5 : D[1]; return X.buy({ n: `Паливний склад на ${D[0]} т`, d: 'Утеплений бак, сонячні панелі, вузол стикування й пуск', c, m: .4 + .0008 * D[0] }, () => { X.money(-c, 'build', 'Паливний склад'); if (f) f.cap = D[0]; else { w.fd = { cap: D[0], t: 0, p: Math.round(ref() * 20) / 20, tk: [], auto: 0, k: 0 }; const R = B0(); w.sats.push(R); } ok(f ? 'Склад збільшено' : 'Паливний склад на орбіті. Тепер потрібен танкер'); }); }
    if (!f) return; if (a === 'buy') return X.buy({ n: 'Багаторазовий танкер', d: 'Корабель із щитом і посадковими двигунами', c: BIG.c }, () => { X.money(-BIG.c, 'build', 'Танкер'); f.tk.push({ n: ++f.k, st: 'home', w: 0, fl: 0, at: 0 }); ok(); });
    if (a === 'auto') { f.auto = f.auto ? 0 : 1; return ok(); }
    const need = a === 'one' ? ONE.fly : a === 'fix' ? BIG.fix : BIG.fly; if (!w.free && w.money < need) return X.say(`Бракує грошей: треба ${X.cash(need)}`, 'warn');
    if (a === 'one' || a === 'go') { if (room() < 5) return X.say('Склад повний: танкеру нікуди злити пальне', 'warn'); if (a === 'one') send({ one: 1, n: 0, st: 'up' }); else if (q && q.st === 'home') send(q); X.fx('go'); return ok('Танкер злетів. За дві доби буде біля складу'); }
    if (a === 'fix' && q && q.st === 'home') { X.money(-BIG.fix, 'sop', 'Ремонт танкера'); q.st = 'fix'; q.at = w.t + 20 * DAY; ok('Щит міняють: 20 діб'); }
  }
  // Склад справді кружляє навколо Землі: його видно на карті
  function B0() { const b = Space.B.earth, R = b.R + 42e4, v = Math.sqrt(b.mu / R), i = .5; return { name: I18n.tr('Паливний склад'), look: 'station', body: 'earth', t: W().t, t0: W().t, r: [R, 0, 0], v: [0, v * Math.sin(i), -v * Math.cos(i)], count: 1, caps: [], fdep: 1, h: 1 }; }
  // ---- Друзі: ціна й запас їдуть у спільному стані кімнати, продавець підтверджує кожну угоду
  const pack = () => { const f = F(); return f && !W().free && f.t >= 1 ? { p: f.p, t: Math.floor(f.t) } : null; }, parse = q => q && typeof q === 'object' && Number.isFinite(q.p) && q.p >= .1 && q.p <= 6 && Number.isFinite(q.t) && q.t >= 1 && q.t <= 1200 ? { p: q.p, t: Math.floor(q.t) } : null;
  const shops = () => { const N = X.net(); return N && !W().free ? Object.values(N.P).filter(p => p.fd && X.on(p)) : []; };
  function order(p, t) { const w = W(); if (w.fwait || w.free || !p.fd) return; const c = Math.round(t * p.fd.p * 100) / 100; if (c > w.money) return X.say(`Бракує грошей: треба ${X.cash(c)}`, 'warn'); X.money(-c, 'fly', 'Пальне на орбіті'); w.fwait = { d: Net.rid(6), pid: p.id, n: p.n, t, p: p.fd.p, c, at: Date.now() }; X.save(); X.say(`Замовлення надіслано: ${p.n}`); lt = 0; beat(); }
  let lt = 0; function beat() { const q = W() && W().fwait; if (!q || !X.net() || Date.now() - lt < 3000) return; if (Date.now() - q.at > 6e5) return back('Продавець не відповів. Гроші повернено.'); lt = Date.now(); X.ev('gbuy', { to: q.pid, d: q.d, t: q.t, p: q.p }); }
  function back(m) { const w = W(), q = w.fwait; if (!q) return; w.fwait = null; X.money(q.c, 'fly', 'Пальне на орбіті'); X.save(); X.say(m, 'warn'); }
  function msg(p, o) {
    if (!/^g(buy|sold|no)$/.test(o.a)) return false; const w = W(), f = F(); if (o.to !== X.me() || !/^[0-9a-f]{12}$/.test(o.d)) return true;
    if (o.a === 'gbuy') { w.fsold = w.fsold || []; const old = w.fsold.find(z => z.d === o.d); if (old) { if (old.pid === p.id) X.ev('gsold', { to: p.id, d: o.d }); return true; } if (w.free || !f || !Number.isFinite(o.t) || o.t < 1 || o.t > f.t || o.p !== f.p) { X.ev('gno', { to: p.id, d: o.d }); return true; } w.fsold.push({ d: o.d, pid: p.id }); w.fsold = w.fsold.slice(-20); f.t -= o.t; f.sold = (f.sold || 0) + o.t; X.money(o.t * f.p, 'sat', 'Продаж пального'); log(`Гравець купив ${X.nf(o.t)} т`); X.ev('gsold', { to: p.id, d: o.d }); X.save(); X.state(); X.fx('cash'); X.say(`${p.n} купує у вас ${X.nf(o.t)} т пального`, 'good'); return true; }
    const q = w.fwait; if (!q || q.d !== o.d || q.pid !== p.id) return true; if (o.a === 'gno') { back('Продавець уже не продає за цю ціну. Гроші повернено.'); return true; } w.fwait = null; w.fcr = (w.fcr || 0) + q.t; X.save(); X.fx('good'); X.say(`${X.nf(q.t)} т пального ваші. Тисніть «Дозаправити»`, 'good'); return true;
  }
  function take(t) { const f = F(); f.t = Math.max(0, f.t - t); }
  function start(x) { X = x; ['srv', 'srvd'].forEach(i => $(i).addEventListener('click', e => { const b = e.target.closest('[data-fd]'); if (b) act(b.dataset.fd); })); $('srvP').addEventListener('input', e => { if (e.target.id !== 'fdP') return; const f = F(); f.p = +e.target.value; $('fdV').textContent = X.cash(f.p); $('fdW').innerHTML = hint(f.p); }); $('srvP').addEventListener('change', e => { if (e.target.id === 'fdP') { X.save(); X.state(); show(); X.redraw(); } }); }
  return { start, trip, ref, card, show, time, pack, parse, shops, order, beat, msg, take, want, get dep() { return F(); }, get ready() { return !!X; } };
})();
