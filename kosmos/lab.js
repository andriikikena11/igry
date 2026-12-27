// Випробування, полігони й лабораторії, теплозахист, захист від Сонця, бухгалтерія.
const Lab = (() => {
  // Теплозахист: lim — тепловий потік, Вт/м²; load — скільки тепла витримає, МДж/м²; m — кг/м², c — млн $ за м²
  const TPS = {
    auto: { n: 'Інженери підберуть самі', d: 'Найлегший матеріал, який витримає цей політ.' },
    cork: { n: 'Пробка з епоксидом', lim: 6e5, load: 220, m: 6, c: .01, d: 'Дешевий захист ступенів і повільного входу. Для повернення з орбіти заслабкий.' },
    sla: { n: 'SLA-561V', lim: 1.4e6, load: 700, m: 14, c: .03, d: 'Суміш пробки й кремнезему в стільниках. Стояла на «Вікінгу» й марсоходах.' },
    tile: { n: 'Кварцові плитки', lim: 3.4e6, load: 2600, m: 30, c: .09, d: 'Плитки шатла з майже чистого кварцу, носок із вуглець-вуглецю. Можна використати знову.' },
    avco: { n: 'Avcoat', lim: 1.2e7, load: 9000, m: 42, c: .07, d: 'Епоксидна смола зі скловолокном, що повільно обвуглюється. «Аполлон» і Orion.' },
    pica: { n: 'PICA', lim: 1.6e7, load: 12000, m: 32, c: .16, d: 'Вуглецеве волокно, просочене фенольною смолою. Dragon, «К’юріосіті», «Персеверанс».' },
    carb: { n: 'Вуглець-фенол', lim: 1.2e8, load: 60000, m: 130, c: .4, d: 'Найстійкіший: зонд «Галілео» входив із ним в атмосферу Юпітера. Дуже важкий.' }
  };
  // Захист від Сонця й холоду: a, b — у яких межах, а. о., апарат тримає робочу температуру
  const SUN = {
    auto: { n: 'Інженери підберуть самі', d: 'За відстанню цілі від Сонця.' },
    mli: { n: 'Золотиста плівка й обігрівачі', a: .62, b: 2.3, m: .01, c: .2, d: 'Багатошарова ізоляція з каптону й алюмінію. Стандарт для Землі та Марса.' },
    white: { n: 'Біла фарба й радіатори', a: .4, b: 1.7, m: .025, c: 1.6, d: 'Відбиває світло й випромінює зайве тепло. Для Венери й станцій.' },
    shade: { n: 'Керамічний сонцезахист', a: .26, b: 1.3, m: .05, c: 6, d: 'Щит із керамічної тканини, як у MESSENGER і BepiColombo біля Меркурія.' },
    carbon: { n: 'Щит із вуглецевої піни', a: .04, b: 1.1, m: .1, c: 22, d: 'Як у «Паркера»: спереду 1400 °C, а за ним кімнатна температура.' },
    warm: { n: 'Ядерний обігрів', a: .7, b: 200, m: .02, c: 9, d: 'Крихітні плутонієві грілки, як у «Кассіні» й «Вояджерів». Для Юпітера й далі.' }
  };
  const FAC = {
    stand: ['Полігон вогневих випробувань', 22, 'Свої стенди для двигунів: випробування втричі дешевші й удвічі швидші.'], vib: ['Лабораторія міцності', 14, 'Вібростенд і прес: перевіряє корпус ракети.'], vac: ['Вакуумна камера', 18, 'Космос на Землі: супутники перевіряють холодом, жаром і порожнечею.'],
    heat: ['Плазмова лабораторія', 26, 'Струмінь розжареного газу для перевірки теплозахисту.'], tiles: ['Цех теплозахисту', 20, 'Власні щити вдвічі дешевші.']
  };
  const KIND = { eng: { n: 'Двигун', f: 'stand', v: 'Вогневі випробування' }, str: { n: 'Корпус', f: 'vib', v: 'Вібрація й тиск' }, sat: { n: 'Апарат', f: 'vac', v: 'Вакуум і температура' }, tps: { n: 'Теплозахист', f: 'heat', v: 'Плазмовий струмінь' } };
  const has = (W, f) => W.free || W.sites.some(z => z.b[f]), cnt = (W, k, id) => (W.cert && W.cert[k + ':' + id]) || 0, put = (W, k, id, n = 1) => { W.cert = W.cert || {}; W.cert[k + ':' + id] = cnt(W, k, id) + n; };
  const strId = d => d.core.map(p => p.id.replace(/^tk_|^e_/, '') + (p.len ? Math.round(p.len) : '') + (p.n || '')).join('.'), proven = d => Parts.READY.some(r => JSON.stringify(r.core.filter(p => /tank|eng|solid/.test(Parts.kindOf(p))).map(p => [p.id, p.len, p.n])) === JSON.stringify(d.core.filter(p => /tank|eng|solid/.test(Parts.kindOf(p))).map(p => [p.id, p.len, p.n])));
  const payOf = d => { const p = d.core.find(q => Parts.isPay(Parts.kindOf(q))); return p ? Parts.CAT[p.id] : null; }, own = c => !!(c && c.real);
  const shielded = d => { const c = payOf(d); return !!(c && c.shield) || d.core.some(p => p.coat || Parts.kindOf(p) === 'shield'); }, coated = d => d.core.some(p => p.coat);
  const area = d => { const c = payOf(d), D = Math.max(c ? c.dia : 0, ...d.core.filter(p => Parts.kindOf(p) === 'shield').map(p => p.dia || Parts.CAT[p.id].dia)); return 1.25 * Math.PI * D * D / 4; };
  const au = t => { let b = Space.B[t]; if (!b) return t === 'stars' ? 40 : 1; while (b.p && b.p !== 'sun') b = Space.B[b.p]; return b.el ? b.el[0] : 1; };
  const temp = r => Math.round(278.3 / Math.sqrt(r) - 273.15); // рівноважна температура кулі
  const pickTps = (d, t) => { if (d.tps && d.tps !== 'auto') return d.tps; return t && t !== 'earth' ? (t === 'mars' ? 'sla' : /venus|jupiter|saturn|uranus|neptune/.test(t) ? 'carb' : 'pica') : 'pica'; };
  const pickSun = (d, t) => { if (d.sun && d.sun !== 'auto') return d.sun; const r = au(t); return r >= .64 && r <= 2.2 ? 'mli' : r > 2.2 ? 'warm' : r >= .42 ? 'white' : r >= .28 ? 'shade' : 'carbon'; };
  // Ціна й маса захисту
  function protect(W, d, t) { const c = payOf(d), o = { c: 0, m: 0, tps: null, sun: null }; if (coated(d)) o.tps = pickTps(d, t); if (!c || own(c)) return o; if (shielded(d)) { const k = pickTps(d, t), T = TPS[k], A = c.shield || d.core.some(p => Parts.kindOf(p) === 'shield') ? area(d) : 0; o.tps = k; o.c += T.c * A * (has(W, 'tiles') && !W.free ? .5 : 1); o.m += Math.max(0, T.m - 32) * A; } const k = pickSun(d, t), S = SUN[k]; o.sun = k; o.c += k === 'mli' ? 0 : S.c; o.m += k === 'mli' ? 0 : S.m * c.m; return o; }
  // Надійність по частинах
  const sure = d => .7 ** new Set(d.core.flatMap(p => p.side || []).filter(x => (Parts.CAT[x.id] || {}).sure).map(x => x.id)).size; // запасні системи свого супутника
  const P0 = { str: .022, sat: .04, tps: .03 };
  function parts(W, d, t) {
    const F = Crew.factor(W) / 1.2, c = payOf(d), sid = strId(d), sn = cnt(W, 'str', sid) + (proven(d) ? 2 : 0), o = [{ k: 'eng', n: 'Двигуни', ok: Crew.rel(W, d, W.test) }, { k: 'str', id: sid, n: 'Корпус і баки', ok: 1 - P0.str * .3 ** sn * F, t: sn }];
    if (c) { const id = c.id, n = cnt(W, 'sat', id) + (own(c) ? 2 : 0) + (typeof Firm !== 'undefined' && Firm.gift(W, d) ? 6 : 0); o.push({ k: 'sat', id, n: c.crew ? 'Корабель' : 'Апарат', ok: 1 - P0.sat * .3 ** n * F * sure(d), t: n }); if (shielded(d)) { const k = own(c) && !coated(d) ? 'real' : pickTps(d, t), n = cnt(W, 'tps', k) + (own(c) ? 3 : 0); o.push({ k: 'tps', id: k, n: 'Теплозахист', ok: 1 - P0.tps * .3 ** n * F, t: n }); } } return o;
  }
  const all = (W, d, t) => parts(W, d, t).reduce((a, p) => a * p.ok, 1);
  // Що можна випробувати в цій ракеті
  function jobs(W, d, t) {
    const L = [], mk = (k, id, n, cost, days, x) => { const o = has(W, KIND[k].f), f = Crew.force(W, 'tst'); L.push(Object.assign({ k, id, n, own: o, cost: W.free ? 0 : Math.round(cost * (o ? .35 : 1) * 10) / 10, days: Math.max(2, Math.round(days * (o ? .5 : 1) * (1 - .4 * f))) }, x)); }; const seen = {};
    Parts.make(d).stages.forEach(s => [s, s.b].forEach(x => x && x.engs.forEach(([e, n]) => { if (seen[e] || !Parts.ENG[e] && !Parts.CAT[e] || s.pay) return; seen[e] = 1; const E = Parts.ENG[e]; mk('eng', e, E ? E.n : Parts.CAT[e].n, .4 + (E ? E.c : Parts.CAT[e].c) * .5, 12, { exp: Math.round(W.exp[e] || 0), icon: E ? 'e_' + e : e, r: E ? E.r : .994, thr: E ? E.vac : Parts.CAT[e].vac }); })));
    parts(W, d, t).forEach(p => { if (p.k === 'str') mk('str', p.id, d.name, .8 + Parts.make(d).rocketCost * .012, 16, { t: p.t, ok: p.ok }); if (p.k === 'sat' && !Firm.gift(W, d)) { const c = payOf(d); mk('sat', p.id, c.n, .5 + (c.c || 1) * .025, 14, { t: p.t, ok: p.ok, icon: c.id }); } if (p.k === 'tps' && p.id !== 'real') mk('tps', p.id, TPS[p.id].n, 1.6, 9, { t: p.t, ok: p.ok, icon: payOf(d).id }); }); return L;
  }
  // Результат: випробування завжди додає знань, а знайдений дефект — ще більше
  function run(W, j) { const bad = Math.random() < (j.k === 'eng' ? Math.min(.45, (1 - j.r) * 16 * Math.exp(-(j.exp || 0) / 40) + .04) : [.3, .12, .04, .02][Math.min(3, j.t || 0)]); if (j.k === 'eng') W.exp[j.id] = (W.exp[j.id] || 0) + (bad ? 40 : 22) * (1 + .6 * Crew.force(W, 'tst')); else put(W, j.k, j.id, bad ? 2 : 1); W.tests = (W.tests || 0) + 1; for (const e of W.team || []) if (e.role === 'tst' || e.role === 'eng' && j.k === 'eng') e.x += .35; return bad; }
  // Які приховані дефекти полетять
  function roll(W, n, d, t) { if (W.free) return; for (const p of parts(W, d, t)) { if (p.k === 'eng' || Math.random() < p.ok) continue; if (p.k === 'str') n.strF = 9000 + Math.random() * 12000; if (p.k === 'sat' && !(n.pay && n.pay.crew)) n.dud = 1; if (p.k === 'tps' && n.tps) n.tps = Object.assign({}, n.tps, { lim: n.tps.lim * .3, load: n.tps.load * .3 }); } }
  function flew(W, d) { put(W, 'str', strId(d)); }
  // Бухгалтерія: усі гроші проходять тут
  function money(W, a, c, n) { if (W.free || !a) return; W.money += a; if (W.biz && c !== 'loan' && c !== 'tax') W.biz.pf += a; W.led = W.led || []; const L = W.led[0]; if (L && L.c === c && L.n === n && Math.abs(W.t - L.t) < 40 * 86400 && /^(sat|sop|sal|loan|fac|mat|sell|off|let|tax|ovr)$/.test(c)) { L.a += a; L.t = W.t; } else W.led.unshift({ t: W.t, a, c, n }); if (W.led.length > 160) W.led.pop(); }
  const CATN = { eq: 'Інвестори', con: 'Контракти', mis: 'Договори програми', sci: 'Наукові відкриття', sat: 'Доходи супутників', sop: 'Керування супутниками', back: 'Повернуті ступені', ins: 'Страхові виплати', fly: 'Пуски', build: 'Земля й будівлі', land: 'Продаж космодромів', test: 'Випробування', sal: 'Платня', hire: 'Наймання', fine: 'Штрафи', loan: 'Кредит', fac: 'Утримання заводу', mat: 'Матеріали', sell: 'Продаж деталей і сировини', tax: 'Податки', ovr: 'Робота компанії', off: 'Офіс', let: 'Оренда приміщень', oth: 'Інше' };
  function sums(W, days) { const o = {}; for (const e of W.led || []) if (W.t - e.t < days * 86400) o[e.c] = (o[e.c] || 0) + e.a; return o; }
  const loanMax = W => Math.round(60 + W.rep * 3), interest = W => (W.loan || 0) * .012;
  function month(W, days) { if (W.loan) money(W, -interest(W) * days / 30, 'loan', 'Відсотки за кредитом'); }
  return { TPS, SUN, FAC, KIND, has, cnt, put, parts, all, jobs, run, roll, flew, protect, payOf, own, shielded, pickTps, pickSun, au, temp, money, CATN, sums, loanMax, interest, month, strId };
})();
window.Money = Lab.money;
if (typeof module !== 'undefined') module.exports = Lab;
