// Поломки паливного складу й справжній ремонт: команда із Землі, робот на самому складі або астронавти, які прилетіли кораблем
const Fault = (() => {
  const DAY = 86400, Y = 365.25 * DAY; let X = null; const W = () => X.W(), F = () => Fuel.dep;
  // loss — скільки відсотків пального губиться за місяць, sale — частка продажу, far — шанс полагодити командою із Землі
  const K = {
    cool: { n: 'Зупинився холодильник', d: 'Він перетворює випарене пальне назад на рідину. Без нього баки гріються.', loss: 5, sale: 1, far: .35, fd: 'Увімкнути запасний насос', c: 3, j: ['Насос', 'Тримайте: замінити насос', 'Насос холодильника має ручки, щоб його тримали в рукавицях скафандра.'] },
    leak: { n: 'Підтікає клапан', d: 'Газ виходить у космос тонким струменем.', loss: 15, sale: 1, far: .4, fd: 'Закрити запасний клапан', c: 1.5, j: ['Клапан', 'Тримайте: замінити клапан', 'Спершу перекривають трубу, інакше метан бризне на скафандр.'] },
    hole: { n: 'Мікрометеорит пробив ізоляцію', d: 'Сонце гріє бак крізь діру, пальне кипить швидше.', loss: 3.5, sale: 1, far: 0, c: .8, j: ['Латка', 'Тримайте: закрити діру', 'Поверх діри кладуть нове блискуче покривало й кріплять гачками.'] },
    pan: { n: 'Пошкоджено сонячну панель', d: 'Струму бракує, насоси качають повільно.', loss: 1, sale: .4, far: 0, c: 4, j: ['Панель', 'Тримайте: поставити нову панель', 'Панель працює й у руках: під сонцем у ній є струм, тож торкатися контактів не можна.'] },
    pipe: { n: 'Заклинила труба перекачування', d: 'Прийняти або віддати пальне неможливо.', loss: 0, sale: 0, stop: 1, far: .3, fd: 'Посовати трубу вперед і назад', c: 2.5, j: ['Труба', 'Тримайте: замінити привід труби', 'Привід це моторчик, який висуває трубу до танкера.'] },
    comp: { n: 'Збоїть комп’ютер складу', d: 'Чужі кораблі бояться підлітати, продаж стоїть.', loss: 0, sale: 0, far: .75, fd: 'Перезапустити комп’ютер', c: 2, j: ['Комп’ютер', 'Тримайте: замінити блок', 'Блок сидить на двох болтах, його виймають, як шухляду.'] }
  };
  const BOT = { c: 45, kit: 4, max: 6, d: 3 }, EVA = 6.5 * 3600, list = () => { const f = Fuel.all; return f && !f.st && f.flt || []; };
  const sum = k => list().reduce((a, q) => a + (K[q.k][k] || 0), 0), loss = () => 1.2 + sum('loss'), sale = () => list().reduce((a, q) => a * K[q.k].sale, 1), stuck = () => list().some(q => K[q.k].stop);
  // Що довше без огляду, то частіше ламається. Частота — оцінка: великих складів на орбіті ще ніхто не будував
  const rate = w => { const f = w.dpo, y = Math.max(0, w.t - (f.sv || w.t)) / Y, a = Math.max(0, w.t - (f.on || w.t)) / Y; return (.6 + .5 * y + .05 * a) * Eco.risk(w); }, yearly = () => 1 - Math.exp(-rate(W()));
  const L = m => { const f = Fuel.all; f.log = f.log || []; f.log.unshift([Math.round(W().t), m]); if (f.log.length > 8) f.log.pop(); };
  const done = k => { const f = F(); f.flt = f.flt.filter(q => q.k !== k); };
  function time(w, days, say) {
    const f = w.dpo; f.on = f.on || w.t; f.sv = f.sv || w.t; f.flt = f.flt || [];
    if (f.bj && w.t >= f.bj.at) { const j = f.bj; f.bj = null; if (j.k === 'svc') { f.sv = w.t; L('Робот оглянув склад'); say('Робот закінчив плановий огляд складу', 'good'); } else if (f.flt.some(q => q.k === j.k)) { if (Math.random() < .85) { f.bot.kit--; f.flt = f.flt.filter(q => q.k !== j.k); L('Робот полагодив склад'); say(`Робот полагодив склад: ${I18n.tr(K[j.k].n)}`, 'good'); } else { L('Робот не впорався з болтом'); say('Болт заїло, робот не впорався. Пошліть його ще раз', 'warn'); } } }
    if (f.flt.length < 2 && w.t - f.on > 40 * DAY && Math.random() < 1 - Math.exp(-rate(w) * days * DAY / Y)) { const o = Object.keys(K).filter(k => !f.flt.some(q => q.k === k)), k = o[Math.floor(Math.random() * o.length)]; f.flt.push({ k, t: w.t }); L(K[k].n); say(`Паливний склад: ${I18n.tr(K[k].n)}. Потрібен ремонт`, 'warn'); }
  }
  // ---- Дії біля складу: корабель уже пристикований
  function dock(x) {
    const w = W(), f = F(), a = [], P = x.pay || {}, pay = v => w.free || w.money >= v ? true : (X.say(`Бракує грошей: треба ${X.cash(v)}`, 'warn'), false), end = m => { X.fx('good'); X.say(m, 'good'); X.save(); X.state(); }; if (!f) return a; f.flt = f.flt || [];
    if (P.crew) { for (const q of f.flt) { const z = K[q.k]; a.push([`Полагодити: ${I18n.tr(z.j[0]).toLowerCase()}, ${X.cash(z.c)}`, () => { if (!pay(z.c)) return; Ops.start('fixd', x, () => { Sim.advance(x, EVA); if (Math.random() < (q.ev ? .97 : .88)) { X.money(-z.c, 'sop', 'Запчастини'); done(q.k); f.sv = w.t; L('Астронавти полагодили склад'); end('Вихід у космос, 6,5 години. Склад знову справний'); } else { q.ev = 1; X.fx('warn'); X.say('Болт заїло, а кисню в скафандрах мало. Відпочиньте й вийдіть ще раз', 'warn'); X.save(); X.state(); } }, z.j); }, 1]); }
      if (!f.flt.length && w.t - (f.sv || 0) > 60 * DAY) a.push(['Плановий огляд складу', () => Ops.start('fixd', x, () => { Sim.advance(x, EVA); f.sv = w.t; L('Астронавти оглянули склад'); end('Склад оглянули. Ламатиметься рідше'); }, ['Огляд', 'Тримайте: оглянути вузли', 'Перевіряємо клапани, кабелі й покриття, поки нічого не зламалося.'])]); }
    if (P.cargo && !x.unl && P.id !== 'tknose') { if (!f.bot) a.push([`Поставити робота: ${X.cash(BOT.c)}`, () => { if (!pay(BOT.c)) return; Ops.start('arm', x, () => { x.unl = 1; X.money(-BOT.c, 'build', 'Робот для складу'); f.bot = { kit: BOT.kit, t: w.t }; Sim.advance(x, 8 * 3600); L('На складі працює робот'); end('Робот на складі. Тепер він лагодитиме сам, за вашою командою'); }); }, 1]); else if (f.bot.kit < BOT.max) { const n = Math.min(4, BOT.max - f.bot.kit); a.push([`Передати запчастини: ${X.cash(n)}`, () => { if (!pay(n)) return; x.unl = 1; X.money(-n, 'sop', 'Запчастини'); f.bot.kit += n; L('Привезли запчастини'); end(`Запчастин на складі: ${f.bot.kit}`); }, 1]); } }
    return a;
  }
  // Танкер попутно везе один комплект
  function kit() { const f = F(); if (f && f.bot && f.bot.kit < BOT.max) { f.bot.kit++; X.money(-1, 'sop', 'Запчастини'); return 1; } return 0; }
  // ---- Екран складу
  const months = t => Math.max(0, Math.round((W().t - t) / DAY / 30)), plan = c => { const d = X.ready('Falcon 9 Dragon'); return Object.assign(c ? Parts.withPay(d, 'dragonc') : d, { target: 380, azimuth: X.az() }); };
  const cost = {}; const bill = c => { const w = W(), k = [c, Math.round(w.t / DAY), (w.park || []).length].join(); if (cost.k !== k) { cost.k = k; cost.v = X.bill(plan(c)).all; } return cost.v; };
  function html() {
    const f = F(), w = W(); if (!f) return ''; f.flt = f.flt || []; f.sv = f.sv || w.t; f.on = f.on || w.t; const B = f.bot, H = [], busy = f.bj;
    H.push(`<h3>Технічний стан</h3>`);
    for (const q of f.flt) { const z = K[q.k], bs = busy && busy.k === q.k; H.push(`<div class="mis yd flt"><b class="neg">${z.n}</b><p><span>${z.d}</span>${z.loss ? ` <span>Губить ще ${X.nf(z.loss, 1)}% пального на місяць.</span>` : ''}</p>${bs ? `<p class="pos"><span>Робот працює, закінчить ${X.date(busy.at)}.</span></p><button data-ft="wait">Почекати</button>` : `${z.far && !q.rem ? `<button class="go" data-ft="rem:${q.k}">Із Землі: ${I18n.tr(z.fd).toLowerCase()}</button><p class="cap">Безплатно. Допомагає приблизно в ${X.nf(z.far * 100)} випадках зі 100.</p>` : q.rem ? '<p class="cap">Команда із Землі не допомогла. Треба лагодити на місці.</p>' : '<p class="cap">Із Землі це не полагодити.</p>'}${B ? `<button${q.rem || !z.far ? ' class="go"' : ''} data-ft="bot:${q.k}"${B.kit < 1 || busy ? ' disabled' : ''}>${B.kit < 1 ? 'Робот без запчастин' : `Послати робота: ${BOT.d} доби`}</button>` : ''}<button${!B && (q.rem || !z.far) ? ' class="go"' : ''} data-ft="crew">Летіти з екіпажем: ${X.cash(bill(0))}</button>`}</div>`); }
    if (!f.flt.length) H.push(`<div class="rw"><span>Стан</span><b class="pos">Справний</b><small><span>Останній огляд: ${months(f.sv) ? `${X.nf(months(f.sv))} міс. тому.` : 'щойно.'}</span> <span>Шанс поломки за рік близько ${X.nf(yearly() * 100)}%.</span></small></div>`);
    if (B) { H.push(`<div class="rw"><span>Робот на складі</span><b>${busy ? 'Працює' : 'Вільний'}</b><small><span>Запчастин: ${X.nf(B.kit)}.</span> <span>Кожен танкер привозить ще один комплект.</span></small></div>`); if (!f.flt.length && months(f.sv) >= 3 && !busy) H.push('<button class="wd" data-ft="svc">Огляд роботом: 3 доби</button>'); else if (busy && !f.flt.some(q => q.k === busy.k)) H.push('<button class="wd" data-ft="wait">Почекати кінця огляду</button>'); }
    else H.push(`<button class="wd" data-ft="cargo">Привезти робота: пуск ${X.cash(bill(1))}</button><p class="cap">Дві механічні руки лишаться на складі назавжди й лагодитимуть його без людей. Сам робот коштує ${X.cash(BOT.c)}, платите, коли поставите.</p>`);
    H.push(`<details class="adv2"><summary>Як це лагодять у житті</summary><p>На МКС роблять так само: спершу вмикають запасний вузол командою із Землі, тоді посилають робота «Декстр» або астронавтів. Вихід у космос триває близько шести з половиною годин, і буває, що болт заїдає з першого разу.</p><p class="cap">Як часто ламатиметься такий склад, ще ніхто не знає: у грі стоїть обґрунтована оцінка.</p></details>`); return H.join('');
  }
  const word = () => { const q = list(); return q.length ? K[q[0].k].n : 'Справний'; };
  function act(v) {
    const w = W(), f = F(), [a, n] = v.split(':'), ok = () => { X.save(); X.state(); Fuel.show(); X.redraw(); }; if (!f) return;
    if (a === 'crew' || a === 'cargo') { const d = plan(a === 'cargo' ? 1 : 0); return X.fly(d, 'sat:' + f.sat); }
    if (a === 'wait') { if (f.bj) X.pass(Math.max(.1, (f.bj.at - w.t) / DAY + .02)); return ok(); }
    if (a === 'svc' && f.bot && !f.bj) { f.bj = { k: 'svc', at: w.t + 3 * DAY }; X.fx('snap'); return ok(); }
    const q = f.flt.find(z => z.k === n); if (!q) return;
    if (a === 'rem' && !q.rem) { if (Math.random() < K[n].far) { done(n); L('Полагодили командою із Землі'); X.fx('good'); X.say('Спрацювало! Склад знову справний', 'good'); } else { q.rem = 1; X.fx('warn'); X.say('Не допомогло. Треба лагодити на місці', 'warn'); } return ok(); }
    if (a === 'bot' && f.bot && f.bot.kit > 0 && !f.bj) { f.bj = { k: n, at: w.t + BOT.d * DAY }; X.fx('snap'); X.say('Робот узявся до роботи', 'good'); return ok(); }
  }
  // ---- Робот: візок і дві руки біля носа складу
  function arm() {
    const G = new THREE.Group(), b = new Model.Bld(); b.box(1.4, .5, 1.4, 0, .25, 0, 'metal', '#8f979a').box(1, 1.1, 1, 0, 1, 0, 'paint', '#f2f3f0').box(.3, .3, .1, 0, 1.2, .52, 'dull', '#1b2023').box(1.02, .16, 1.02, 0, 1.45, 0, 'paint', '#ffd62e'); G.add(b.mesh()); G.A = [-1, 1].map(k => { const S = new THREE.Group(), a = new Model.Bld(), E = new THREE.Group(), e = new Model.Bld(); a.sph(.24, 0, 0, 0, 'metal', '#5c6467').rod([0, 0, 0], [0, 1.9, 0], .13, 'paint', '#f2f3f0').sph(.2, 0, 1.9, 0, 'metal', '#5c6467'); e.rod([0, 0, 0], [0, 1.7, 0], .11, 'paint', '#f2f3f0').box(.28, .3, .28, 0, 1.8, 0, 'metal', '#5c6467').rod([.1, 1.9, 0], [.14, 2.2, 0], .035, 'metal', '#c4c9ca').rod([-.1, 1.9, 0], [-.14, 2.2, 0], .035, 'metal', '#c4c9ca'); S.add(a.mesh()); E.add(e.mesh()); E.position.y = 1.9; S.add(E); S.position.set(k * .72, 1.2, 0); S.E = E; S.k = k; G.add(S); return S; }); G.pose = (t, on) => G.A.forEach(S => { const w = on ? Math.sin(t * 1.3 + S.k) * .3 : 0; S.rotation.set(.35 + w, 0, -S.k * (.55 + w * .3)); S.E.rotation.set(.9 - w, 0, S.k * .9); }); G.pose(0, 0); return G;
  }
  function start(x) { X = x; document.getElementById('srvP').addEventListener('click', e => { const b = e.target.closest('[data-ft]'); if (b && !b.disabled) act(b.dataset.ft); }); }
  return { start, K, list, loss, sale, stuck, time, dock, kit, html, word, arm, get bot() { const f = Fuel.dep; return f && f.bot ? f : null; } };
})();
