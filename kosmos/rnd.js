// «Дослідження»: усе нове в одному місці. Що можна почати, що триває, що вже готове й де цим користуватися
const Rnd = (() => {
  const $ = i => document.getElementById(i), DAY = 86400; let X = null, tab = 'all'; const W = () => X.W();
  const pct = v => Math.round(Math.max(0, Math.min(1, v)) * 100);
  // st: go — триває, can — можна почати, no — спершу інше, ok — готово
  function list() {
    const w = W(), f = Fuel.all, dp = Fuel.dep, L = [], sk = Exped.sk(), tk = f && f.tk.some(q => !q.one), add = q => L.push(q);
    for (const [k, z] of Object.entries(Exped.DRV)) if (z.rd) { const r = (w.xt || {})[k], T = z.yr * 365 * DAY, ok = Exped.has(k); add({ g: 'fly', n: z.n, d: z.d, c: z.rd, st: ok ? 'ok' : r ? 'go' : sk + .001 < z.sk ? 'no' : 'can', t: r && r !== 1 ? r.end - w.t : T, k: r && r !== 1 ? 1 - (r.end - w.t) / T : 0, why: `Потрібен досвідченіший конструктор: зараз ${Math.floor(sk * 100)}%, треба ${pct(z.sk)}%`, whyB: ['Найняти інженера', 'team'], a: 'rd:' + k, use: ['До далеких польотів', 'exp'] }); }
    const fr = (w.far || []).some(q => q.st === 'on'), fs = (w.far || []).find(q => q.st !== 'on') || (Far.mine() ? { st: 'own' } : null);
    add({ g: 'fuel', n: 'Заправка на орбіті', d: 'Утеплений склад кружляє навколо Землі, а кораблі заправляються біля нього.', st: dp ? 'ok' : f && f.st && f.st !== 'lost' ? 'go' : 'can', wait: 'Склад ще не на орбіті', a: 'fuel', use: ['Відкрити склад', 'fuel'] });
    add({ g: 'fuel', n: 'Багаторазовий танкер', d: 'Привозить пальне й повертається на Землю. Пальне дешевшає в багато разів.', st: tk ? 'ok' : dp ? 'can' : 'no', why: 'Спершу виведіть паливний склад', whyB: ['До складу', 'fuel'], a: 'fuel', use: ['До танкерів', 'fuel'] });
    add({ g: 'fuel', n: 'Пальне біля інших планет', d: 'Склад летить наперед і чекає, щоб ви могли повернутися.', st: fr ? 'ok' : fs ? 'go' : 'can', wait: fs ? fs.st === 'own' ? 'Склад ведете ви' : fs.st === 'fly' ? 'Летить до планети' : 'Чекає вікна для відльоту' : '', a: 'far', use: ['Відкрити', 'far'] });
    add({ g: 'fuel', n: 'Пальне з повітря Марса', d: 'Завод робить метан і кисень із вуглекислого газу та льоду.', st: w.isru ? 'ok' : (w.been || {}).mars ? 'can' : 'no', why: 'Спершу сядьте на Марс. Кнопка «Зробити пальне» з’явиться після посадки', whyB: ['Летіти на Марс', 'mars'], a: 'mars', use: ['Летіти на Марс', 'mars'] });
    for (const [k, q] of Object.entries(Lab.FAC)) { const own = w.sites.some(z => z.own); add({ g: 'lab', n: q[0], d: q[2], c: q[1], st: Lab.has(w, k) ? 'ok' : own ? 'can' : 'no', why: 'Спершу купіть землю під космодром', whyB: ['До космодромів', 'map'], a: 'labf', use: ['До випробувань', 'labj'] }); }
    add({ g: 'lab', n: 'Випробування двигунів і корпусу', d: 'Кожне випробування на стенді зменшує шанс аварії в польоті.', st: 'can', a: 'labj', t: 0 });
    return L;
  }
  const G = { fly: 'Нові двигуни', fuel: 'Пальне в космосі', lab: 'Випробування й лабораторії' }, S = { go: ['Триває', 'run'], can: ['Можна почати', 'can'], no: ['Спершу інше', 'no'], ok: ['Готово', 'ok'] };
  const count = () => { const L = list(); return { go: L.filter(q => q.st === 'go').length, ok: L.filter(q => q.st === 'ok').length, n: L.length }; };
  const btn = (n, a, m) => `<button data-rn="${a}"${m ? ' class="go"' : ''}>${n}</button>`;
  function card(q) {
    const w = W(), [s, c] = S[q.st], cost = q.c && !w.free ? X.cash(q.c) : ''; let b = '', i = '';
    if (q.st === 'go') { if (q.a.startsWith('rd:')) { i = `<i class="rnb"><u style="width:${pct(q.k)}%"></u></i><span>Лишилося ${X.span(Math.max(0, q.t))}.</span>`; b = btn('Дочекатися', 'wt:' + q.a.slice(3)); } else { i = `<span>${q.wait}.</span>`; b = btn('Відкрити', q.a); } }
    else if (q.st === 'can') { i = q.a.startsWith('rd:') ? `<span>Розробка триватиме ${X.span(q.t)}.</span>` : ''; b = btn(q.a.startsWith('rd:') ? cost ? `Розробити: ${cost}` : 'Розробити' : cost ? `Збудувати: ${cost}` : 'Почати', q.a, 1); }
    else if (q.st === 'no') { i = `<span class="neg">${q.why}.</span>`; b = btn(q.whyB[0], q.whyB[1]); } else b = btn(q.use[0], q.use[1]);
    return `<div class="rnc"><b>${q.n}</b><em class="${c}">${s}</em><p>${q.d}</p>${i}${b}</div>`;
  }
  function show(t) {
    if (t) tab = t; const L = list(), d = $('srvd'), y = $('srvP').scrollTop, V = L.filter(q => tab === 'all' || q.st === tab), n = k => L.filter(q => q.st === k).length, o = d.open && $('srvT').textContent === I18n.tr('Дослідження й розробки');
    $('srvT').textContent = 'Дослідження й розробки'; $('srvP').innerHTML = `<p>Усе нове для вашої компанії. Розробили, і кнопка веде туди, де цим користуватися.</p><div class="jrf">${[['all', 'Усі', L.length], ['go', 'Триває', n('go')], ['can', 'Можна почати', n('can')], ['ok', 'Готово', n('ok')]].map(q => `<button data-rn="tab:${q[0]}" aria-pressed="${tab === q[0]}"><span>${q[1]}</span><span>: ${X.nf(q[2])}</span></button>`).join('')}</div>${Object.keys(G).map(g => { const K = V.filter(q => q.g === g).sort((a, b) => 'go,can,ok,no'.indexOf(a.st) - 'go,can,ok,no'.indexOf(b.st)); return K.length ? `<h3>${G[g]}</h3>${K.map(card).join('')}` : ''; }).join('') || '<p>Тут поки порожньо.</p>'}`;
    if (!d.open) { X.hold(); d.showModal(); } $('srvP').scrollTop = o && !t ? y : 0;
  }
  function act(v) {
    const [a, n] = v.split(':'), w = W(); if (a === 'tab') return show(n); if (a === 'rd') return ExpUI.rd(n, () => show()); if (a === 'wt') return ExpUI.wait(n, () => show()); if (a === 'fuel') return Fuel.show(); if (a === 'far') return Far.show('mars'); if (a === 'exp') return ExpUI.open(); $('srvd').close(); X.go(a);
  }
  function start(x) { X = x; $('srvP').addEventListener('click', e => { const b = e.target.closest('[data-rn]'); if (b) act(b.dataset.rn); }); }
  return { start, show, list, count };
})();
