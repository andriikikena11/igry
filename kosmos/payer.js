// Хто платить за великі місії. Так само, як у житті: агентства підписують договір із твердою ціною і платять за виконані етапи,
// приватні клієнти дають завдаток, а інвестори купують частку компанії. Ніхто не платить за те, чого не замовляв
const Payer = (() => {
  const DAY = 86400, X = {}; // P: [платник, вид, що дає підставу в житті]
  const A = 'agency', C = 'client', I = 'invest';
  const P = {
    first: ['Інвестори', I, 'Falcon 1 спершу тричі зазнав невдачі, а після вдалого пуску 2008 року компанія дістала великий контракт NASA. Перша орбіта переконує тих, хто дає гроші'],
    sat8: ['Інвестори', I, 'Мережі супутникового інтернету будують на гроші інвесторів, а клієнти платять уже за зв’язок'],
    reuse: ['Інвестори', I, 'За саму посадку ступеня ніхто не платить. Вигода інша: наступний пуск дешевший, і компанія коштує більше'],
    tower: ['Інвестори', I, 'Ловити ступінь вежею SpaceX вирішила сама й за власний кошт. Вигода в швидких і дешевших пусках'],
    net: ['Інвестори', I, 'Сузір’я окупають абоненти. Інвестори заходять, коли бачать, що мережа росте'],
    own: ['Інвестори', I, 'Перший власний супутник показує, що компанія вміє не лише возити чуже'],
    weather: ['EUMETSAT', A, 'Погодні супутники замовляють державні й міждержавні служби, вони ж платять за виведення'],
    geo: ['Оператор зв’язку', C, 'Оператор платить частинами: завдаток, етапи підготовки, решта після виведення'],
    scope: ['NASA та ESA', A, 'Телескопи оплачують наукові агентства з державного бюджету'],
    iss: ['NASA', A, 'NASA купує місця для екіпажу в SpaceX і Boeing за договорами з твердою ціною'],
    isscargo: ['NASA', A, 'Вантаж на станцію компанії возять за договорами постачання CRS'],
    tiangong: ['Китайське агентство CMSA', A, 'Власні кораблі до станції оплачує держава. Чужі туди ще не літали, тож це припущення гри'],
    hubfix: ['NASA', A, 'Приватний політ до «Габбла» пропонували, 2024 року NASA відмовилася. У грі вона погодилася'],
    museum: ['Музей і меценати', C, 'Повернути «Авангард-1» пропонували інженери. Платити мали б музей і спонсори'],
    junk: ['ESA', A, 'ESA вже замовила приватній компанії зняти уламок з орбіти'],
    apollo: ['NASA', A, 'Місячні кораблі NASA замовляє компаніям за тверду ціну й платить за етапи'],
    walk: ['NASA', A, 'Скафандри й виходи на поверхню NASA теж купує як послугу'],
    station: ['Оператор станції', C, 'Приватні станції будують компанії, частину грошей додає NASA'],
    crew: ['Приватні пасажири', C, 'Польоти без держави вже були: квитки оплачували самі пасажири та спонсори'],
    mooncrew: ['NASA', A, 'SpaceX дістала за місячний Starship договір на 2,89 млрд $ і отримує гроші за етапи'],
    marscrew: ['Союз агентств: NASA, ESA, JAXA', A, 'Замовника на людей на Марсі ще немає. Найімовірніше, платили б кілька країн разом'],
    moonorb: ['NASA', A, ''], moonland: ['NASA', A, 'Програма CLPS: приватні апарати везуть прилади NASA на Місяць за тверду ціну'],
    marsorb: ['ESA', A, ''], rover: ['NASA', A, ''], phobos: ['JAXA', A, ''], venus: ['NASA', A, ''], mercury: ['ESA та JAXA', A, ''], ceres: ['NASA', A, ''], jup: ['NASA', A, ''], europa: ['NASA', A, ''], titan: ['NASA', A, ''], encel: ['ESA', A, ''], uran: ['NASA', A, ''], triton: ['NASA', A, ''], pluto: ['NASA', A, ''], stars: ['NASA', A, '']
  };
  const SCI = 'Наукові місії вибирають на конкурсі. Агентство платить за етапи: проєкт, випробування, пуск, результат';
  const STAGE = { agency: [['Підпис і проєкт', .2], ['Пуск', .25], ['Результат', .55]], client: [['Завдаток', .3], ['Пуск', .3], ['Результат', .4]] };
  const of = id => { const p = P[id] || ['NASA', A, '']; return { who: p[0], k: p[1], why: p[2] || SCI }; }, inv = id => of(id).k === I;
  const far = m => /Далекі/.test(m.g) ? 14 : /Дослідж/.test(m.g) || /mars/.test(m.id) ? 6 : /moon|apollo|walk/.test(m.id) ? 4 : 2.5; // років на виконання
  const W = () => X.W(), mc = () => W().mc = W().mc || {}, open = () => Object.keys(mc()).filter(k => !mc()[k].end);
  const share = m => Math.max(1, Math.min(9, Math.round(m.pay / worth() * 100 * 10) / 10));
  const worth = () => Math.max(400, (W().money || 0) + Object.keys(W().done).length * 90 + (W().rep || 0) * 25 + W().sats.length * 6), left = () => Math.max(0, 100 - (W().eqs || 0));
  // Підписати: завдаток одразу. Більше трьох договорів заразом не дають
  function sign(m, q) {
    const w = W(), c = mc()[m.id]; if (inv(m.id) || w.done[m.id] || c && !c.end) return c || null; if (open().length >= 3 && !q) { X.say('Уже три договори в роботі. Спершу виконайте один із них', 'warn'); return null; }
    const S = STAGE[of(m.id).k], v = Math.round(m.pay * S[0][1] * 10) / 10; mc()[m.id] = { t: Math.round(w.t), dl: Math.round(w.t + far(m) * 365 * DAY), got: v, st: 1 }; X.money(v, 'mis', m.n); X.say(`Договір підписано. ${of(m.id).who}: ${S[0][0]}, +${X.cash(v)}`, 'good'); X.save(); return mc()[m.id];
  }
  function launch(id) { const m = X.M(id); if (!m) return; const c = mc()[id] || sign(m, 1); if (!c || c.end || c.st > 1) return; const S = STAGE[of(id).k], v = Math.round(m.pay * S[1][1] * 10) / 10; c.st = 2; c.got += v; X.money(v, 'mis', m.n); setTimeout(() => X.say(`Ракета стартувала. ${of(id).who} платить за етап: ${X.cash(v)}`, 'good'), 9000); }
  // Рубіж узято: повертає суму й платника
  function done(m) { const w = W(), c = mc()[m.id], o = of(m.id); if (o.k === I) { setTimeout(() => offer(m), 5200); return { v: 0, who: '', inv: 1 }; } if (!c || c.end) return { v: 0, who: '', none: 1 }; const v = Math.round((m.pay - c.got) * 10) / 10; c.end = 1; c.got = m.pay; X.money(v, 'mis', m.n); return { v, who: o.who }; }
  function offer(m) { if (left() <= 51) return X.say('Інвестори готові зайти, але продавати вже нема чого: у вас 51%', ''); const p = Math.min(share(m), left() - 51); X.ask('Інвестори стукають у двері', `<p>${P[m.id][2]}.</p><p><b>${X.cash(m.pay)}</b> за <b>${X.nf(p, 1)}%</b> компанії. Зараз ваших ${X.nf(left(), 1)}%.</p><p>Повертати ці гроші не треба, але цей відсоток від щомісячного прибутку щороку йтиме інвесторам.</p>`, [{ n: 'Взяти гроші', f: () => { W().eqs = Math.round(((W().eqs || 0) + p) * 10) / 10; X.money(m.pay, 'eq', 'Інвестори'); X.fx('cash'); X.save(); } }, { n: 'Лишити компанію собі', f: () => { } }]); }
  // Раз на рік: дивіденди інвесторам, прострочені договори
  function tick() { const w = W(); if (w.free) return; if (!w.eqT) { w.eqT = w.t; w.eqM = w.money; } if (w.t - w.eqT > 365 * DAY) { const g = X.year(w.eqT); if (w.eqs && g > 0) { const v = Math.round(g * w.eqs) / 100; if (v > .1) { X.money(-v, 'eq', 'Дивіденди інвесторам'); X.say(`Рік прибутковий. Інвесторам: ${X.cash(v)}`, ''); } } w.eqT = w.t; } for (const id of open()) { const c = mc()[id]; if (w.t > c.dl + (c.st > 1 ? 15 * 365 * DAY : 0)) { const m = X.M(id); c.end = 1; delete mc()[id]; X.money(-c.got, 'mis', m.n); w.rep = Math.max(0, (w.rep || 0) - 8); X.say(`Термін минув, «${m.n}» не виконано. ${of(id).who} забирає сплачене: ${X.cash(c.got)}`, 'warn'); } } }
  function card(m) { const w = W(), o = of(m.id), c = mc()[m.id], ok = w.done[m.id]; if (o.k === I) return `<p class="py"><b>Платить: ${o.who}</b> <span>Пропонують ${X.cash(m.pay)} за частку компанії</span></p>${ok ? '' : `<details><summary>Як це в житті</summary><p>${o.why}.</p></details>`}`; const S = STAGE[o.k]; return `<p class="py"><b>Платить: ${o.who}</b></p>${ok ? '' : `<ul class="pst">${S.map(([n, f], i) => `<li class="${c && c.st > i ? 'on' : ''}"><span>${n}</span><b>${X.cash(Math.round(m.pay * f * 10) / 10)}</b></li>`).join('')}</ul>${c && !c.end ? `<p class="py"><span>Термін: ${X.date(c.dl)}</span></p>` : ''}<details><summary>Як це в житті</summary><p>${o.why}.</p></details>`}`; }
  return { init: o => Object.assign(X, o), P, of, inv, sign, launch, done, tick, card, open, left, worth };
})();
