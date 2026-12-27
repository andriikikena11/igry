// Інженери: наймання, досвід, вплив на надійність, збирання ракет під місію й поради.
const Crew = (() => {
  const ROLE = {
    con: { n: 'Конструктор', d: 'Збирає ракети, дає поради, здешевлює виробництво.', w: .2 },
    eng: { n: 'Двигуніст', d: 'Найбільше впливає на те, щоб двигуни не відмовили.', w: .5 },
    tst: { n: 'Випробувач', d: 'Знаходить слабкі місця на стенді, скорочує вогневі випробування.', w: .3 },
    dir: { n: 'Керівник польоту', d: 'Помічає несправність перед стартом і зупиняє відлік.', w: 0 }
  };
  const TR = { careful: ['Обережний', 'надійність трохи вища'], saver: ['Ощадливий', 'дешевша збірка'], fast: ['Швидкий', 'коротша підготовка'], pupil: ['Здібний', 'учиться вдвічі швидше'], veteran: ['Загартований', 'з аварій бере більше досвіду'] };
  const M = 'Андрій,Богдан,Тарас,Остап,Юрій,Максим,Олег,Роман,Денис,Марко,Кенджі,Лукас,Омар,Рахул,Матео'.split(','), F = 'Олена,Ірина,Софія,Наталя,Марта,Дарина,Леся,Юлія,Акіко,Клара,Амара,Прія,Інес,Ганна,Зоя'.split(','), S = 'Коваленко,Шевчук,Бондар,Гнатюк,Мельник,Савчук,Кравець,Лисенко,Романюк,Ткач,Стельмах,Дорош,Вебер,Танака,Сінгх,Окафор,Росі,Новак,Сільва,Берг'.split(',');
  const pick = a => a[Math.floor(Math.random() * a.length)], clamp = (x, a, b) => Math.min(b, Math.max(a, x)), sk = e => 1 - Math.exp(-e.x / 12), lvl = e => { const s = sk(e); return s < .25 ? 'стажер' : s < .5 ? 'інженер' : s < .72 ? 'провідний інженер' : s < .88 ? 'головний інженер' : 'легенда галузі'; };
  const pay = e => Math.round((.012 + .03 * sk(e) ** 2) * 1000) / 1000, bonus = e => Math.round(pay(e) * 300) / 100;
  let N = 0; function person(role, years, t) { const y = years === undefined ? Math.round(34 * Math.random() ** 1.7) : years, f = Math.random() < .5, s = pick(S); return { id: 'e' + Date.now().toString(36) + (N++) + Math.floor(Math.random() * 999), n: pick(f ? F : M) + ' ' + s, role: role || pick(Object.keys(ROLE)), x: 1 + y * .75 * (.75 + Math.random() * .5), born: t - y * 31557600, fl: Math.round(y * (1 + Math.random() * 2)), ok: 0, bad: 0, tr: pick(Object.keys(TR)) }; }
  const years = (e, t) => Math.max(0, Math.floor((t - e.born) / 31557600));
  // Кандидати: щомісяця нові, завжди є хтось дешевий на кожну роль
  function market(W) { if (W.crT && W.t < W.crT && W.cand && W.cand.length) return; W.crT = W.t + 45 * 86400; W.cand = [...Object.keys(ROLE).map(r => person(r, Math.floor(Math.random() * 5), W.t)), ...Array.from({ length: 5 }, () => person(null, undefined, W.t))]; }
  // Найкращий на ролі працює повністю, другий додає трохи
  const best = (W, r) => { const L = (W.team || []).filter(e => e.role === r).sort((a, b) => b.x - a.x); return L[0] || null; }, force = (W, r) => { const L = (W.team || []).filter(e => e.role === r).map(sk).sort((a, b) => b - a); return Math.min(1, (L[0] || 0) + (L[1] || 0) * .15); }, has = (W, t) => (W.team || []).some(e => e.tr === t);
  // Множник відмов: без команди 1,5, з найкращою близько 0,3
  const factor = W => (typeof Biz !== 'undefined' ? Biz.fq(W) : 1) * factor0(W), factor0 = W => { const q = Object.keys(ROLE).reduce((a, r) => a + ROLE[r].w * force(W, r), 0); return 1.5 * .2 ** q * (has(W, 'careful') ? .9 : 1); };
  const rel = (W, d, tested) => { const r = Parts.risk(d, W.exp, tested, factor(W)).ok; return 1 - (1 - r) * (1 - .6 * force(W, 'dir')); };
  const cheaper = W => 1 - .1 * force(W, 'con') - (has(W, 'saver') ? .03 : 0);
  function flown(W, bad) { for (const e of W.team || []) { e.fl++; bad ? e.bad++ : e.ok++; e.x += .5 * (e.tr === 'pupil' ? 2 : 1) * (bad ? e.tr === 'veteran' ? 3 : 1.7 : 1); } }
  // Платня щодня; без грошей люди йдуть
  function month(W, days, say) { let c = 0; for (const e of W.team || []) { c += pay(e) * days / 30; e.x += days / 365 * .5; } if (!W.free && c) { (typeof Money === 'function' ? Money : (w, x) => { w.money += x; })(W, -c, 'sal', 'Платня команді'); if (W.money < 0 && W.team.length) { const g = W.team.sort((a, b) => b.x - a.x).shift(); say(g.n + ' звільняється: немає грошей на платню', 'warn'); } } return c; }

  const kind = p => Parts.kindOf(p), flight = d => { const s = Parts.stats(d); s.bad = s.c.warn.length + (s.c.stages.some((x, i) => i && !x.pay && x.vac / Math.max(1, s.rows[i].m) < 3.4) ? 1 : 0); return s; };
  const good = (s, need) => s.orbit && s.left >= need && s.twr >= 1.18 && !s.bad;
  // Підганяє баки й двигуни до потрібного запасу: крок за кроком бере найкращу зміну
  function tune(d0, need, steps, W) {
    let d = Parts.clone(d0); const cost = d => { const s = flight(d), short = s.orbit ? Math.max(0, need - s.left) : need + s.short; return short * .5 + Math.max(0, 1.2 - s.twr) * 2500 + s.bad * 400 + (s.H / Math.max(...s.c.stages.map(x => x.dia)) > 24 ? 60 : 0) + s.c.cost * (1 + (1 - Parts.risk(d, W.exp, true).ok) * 2); }; let c = cost(d);
    for (let k = 0; k < steps; k++) { let b = null, bc = c - .01; d.core.forEach((p, i) => { const kd = kind(p), opt = []; if (kd === 'tank') { const L = p.len || Parts.CAT[p.id].len; [1.25, 1.08, .93, .8].forEach(m => opt.push(q => { q.len = clamp(Math.round(L * m * 2) / 2, 1, 90); })); } if (kd === 'eng') { const n = p.n || Parts.CAT[p.id].count || 1; [1, 2, -1].forEach(m => { if (n + m > 0 && n + m <= 40) opt.push(q => { q.n = n + m; }); }); } opt.forEach(f => { const t = Parts.clone(d); f(t.core[i]); let v; try { v = cost(t); } catch (_) { return; } if (v < bc) { bc = v; b = t; } }); }); if (!b) break; d = b; c = bc; } return d;
  }
  // Пробний політ на комп'ютері: чи справді виходить на орбіту
  function trial(d) { try { const s = Sim.create(d, { t: Sim.morning(Space.T0), target: d.target > 400 ? 400 : d.target || 200 }); s.auto = true; Sim.launch(s); while (s.auto && s.phase === 'fly' && s.met < 3000) Sim.advance(s, 1); return s.phase === 'fly' && Sim.orbit(s).pe > 14e4; } catch (_) { return false; } }
  // g: {rec: ракета-зразок, pay, keep: корабель міняти не можна}. Чим досвідченіший конструктор, тим більше варіантів і точніша підгонка
  function build(W, g) {
    const k = force(W, 'con'), base = Parts.clone(Parts.READY.find(r => r.name === g.rec)); let d0 = g.pay && !g.keep ? Parts.withPay(base, g.pay) : base; const s0 = flight(d0), need = g.need !== undefined ? Math.min(g.need, s0.left) : Math.max(0, Math.min(s0.left * .93, s0.left - 60)); const L = [{ d: d0, s: s0, rec: 1 }]; let seen = 1;
    if (!g.keep && !g.same && g.pay) { const pool = Parts.READY.filter(r => r.name !== g.rec && !r.plan).sort(() => Math.random() - .5).slice(0, Math.round(3 + k * 50)); for (const r of pool) { seen++; let d; try { d = Parts.withPay(r, g.pay); if ((d.ret || 'none') === 'tower' && !g.tower) d.ret = d.core.some(p => (p.side || []).some(x => /^leg/.test(x.id))) ? 'sea' : 'none'; const s = flight(d); if (good(s, need)) L.push({ d, s }); } catch (_) { } } }
    const val = q => q.s.c.cost * cheaper(W) + (1 - rel(W, q.d, true)) * (120 + q.s.c.cost); L.sort((a, b) => val(a) - val(b)); const top = L.slice(0, 3), cut = top.filter(q => !q.d.real).slice(0, 2); if (!g.keep) for (const q of cut) { const d = tune(q.d, need + 120, Math.round(4 + k * 26), W), s = flight(d); if (good(s, need) && (!g.same || s.full >= s0.full * .93)) L.push({ d, s, tuned: 1, from: q.d.name, was: q.s.c.cost }); }
    L.sort((a, b) => val(a) - val(b)); let n = 0; for (const q of L.slice(0, 6)) { q.d.target = g.target || 200; n++; if (good(q.s, 0) || q.rec) if (trial(q.d)) return Object.assign(q, { need, seen, tried: n }); } return Object.assign(L.find(q => q.rec), { need, seen, tried: n, risky: 1 });
  }
  // Поради до теперішньої ракети
  function advice(W, d) {
    const o = []; if (!d.core.length) return [['no', 'Стапель порожній. Можу зібрати ракету сам: виберіть місію нижче.']]; let s; try { s = flight(d); } catch (_) { return [['no', 'Ця збірка не працює: перевірте, чи є бак і двигун на одному паливі.']]; } const k = force(W, 'con'), S = s.c.stages.filter(x => !x.pay); if (!S.length) return [['no', 'Немає жодного ступеня з двигуном.']];
    if (!s.orbit) o.push(['no', `До орбіти бракує ${(s.short / 1000).toFixed(1).replace('.', ',')} км/с. Треба довші баки або легший вантаж.`, 1]); if (s.twr < 1.18) o.push(['no', 'Заслабкий старт: ракета довго висітиме над столом і спалить паливо. Додайте двигунів унизу.', 1]); else if (s.twr > 2.2) o.push(['', 'Двигунів унизу забагато: перевантаження велике, а гроші даремні.', 1]); s.c.warn.slice(0, 3).forEach(w => o.push(['no', w]));
    if (k > .2 && s.orbit && s.left > 3500 && !/probe|deep|geo|land/.test((s.c.pay.caps || []).join() + s.c.pay.id)) o.push(['', 'Запас великий для низької орбіти. Можна вкоротити баки й заощадити.', 1]); if (k > .2) { const r = Parts.risk(d, W.exp, true, factor(W)).list.sort((a, b) => a.ok - b.ok)[0]; if (r && r.ok < .97) { const x = s.c.stages[r.i], e = x && Parts.ENG[(r.side ? x.b : x).engs[0][0]]; o.push(['no', `Слабке місце: ${r.side ? 'бічні блоки' : 'ступінь ' + (r.i + 1)}${e ? ', двигун ' + e.n : ''}. Шанс відмови ${((1 - r.ok) * 100).toFixed(1).replace('.', ',')}%. Замовте вогневі випробування або кращі матеріали.`]); } }
    if (k > .45 && S.length > 1) { const a = s.rows[0].dv, b = s.rows[1].dv; if (a > b * 2.2) o.push(['', 'Перший ступінь робить майже всю роботу. Перенесіть частину палива на другий.', 1]); else if (b > a * 2.6) o.push(['', 'Другий ступінь заважкий. Частину палива краще віддати першому.', 1]); } if (k > .45 && d.q === 'cheap') o.push(['no', 'Дешеві матеріали збільшують відмови в кілька разів. Для людей і дорогих вантажів не беріть.']); if (k > .3 && (d.ret || 'none') === 'none' && s.c.cost > 60 && !d.real) o.push(['', 'Перший ступінь не повертається. З опорами й кермами ви повертали б більшу частину його ціни.']);
    if (!o.some(q => q[0] === 'no')) o.unshift(['yes', 'Ракета збалансована й долетить.']); return o;
  }
  function fix(W, d) {
    const s = flight(d), far = /probe|deep|geo|land|comm|nav/.test((s.c.pay.caps || []).join() + s.c.pay.id), f1 = x => String(Math.round(x * 10) / 10).replace('.', ','); let q, a, ok = false;
    for (const plus of [0, 350, 900, 1800]) { const need = s.orbit ? Math.min(s.left, far ? 1e9 : 600 + plus) : 300 + plus; q = tune(d, need, Math.round(8 + force(W, 'con') * 26), W); a = flight(q); if (a.orbit && a.twr >= 1.15 && trial(q)) { ok = true; break; } }
    const ch = []; q.core.forEach((p, i) => { const o = d.core[i], C = Parts.CAT[p.id], l0 = o.len || C.len, n0 = o.n || C.count || 1; if (kind(p) === 'tank' && (p.len || C.len) !== l0) ch.push(`бак ${f1(l0)} → ${f1(p.len)} м`); if (kind(p) === 'eng' && (p.n || n0) !== n0) ch.push(`двигунів ${Parts.ENG[C.eng].n}: ${n0} → ${p.n}`); }); return { d: q, s: a, was: s, ch, ok };
  }
  return { ROLE, TR, sk, lvl, pay, bonus, years, market, best, force, factor, rel, cheaper, flown, month, build, advice, fix, person, flight, trial };
})();
if (typeof module !== 'undefined') module.exports = Crew;
