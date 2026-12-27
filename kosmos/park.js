// Парк повернутих ступенів і кораблів. Перший ремонт після посадки дорогий, далі дешевшає: на Falcon 9 шлях від «менш як половини» нової ціни у 2017 до одного відсотка у 2026
const Park = (() => {
  const DAY = 86400, LIFE = { al: 34, li: 40, steel: 80, carbon: 24 }, QL = { cheap: .3, std: 1, prem: 1.6 }, QF = { cheap: 1.5, std: 1, prem: .8 }, HF = { al: 1, li: 1, steel: .8, carbon: 1.35 }, FUEL = 5e-7, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const CRAFT = { dragon: 1, dragonc: 1, starliner: 1, orion: 1, shuttle: 2, buran: 2 };
  // частка нової ціни за перший і наступні ремонти, діб на перший ремонт і найкоротший
  const K = { core: { a: .1, m: .01, d: 40, n: 9, t: 'Ступінь' }, side: { a: .1, m: .01, d: 40, n: 9, t: 'Бічні блоки' }, up: { a: .2, m: .03, d: 60, n: 14, t: 'Корабель' }, cap: { a: .25, m: .1, d: 120, n: 45, t: 'Капсула' }, wing: { a: .3, m: .2, d: 150, n: 54, t: 'Орбітер' } };
  const NAME = { core: 'Перший ступінь', side: 'Бічні блоки', up: 'Другий ступінь', cap: 'Капсула', wing: 'Орбітер' };
  const sig = (x, k, n) => [k, n, (x.dia || 0).toFixed(1), (x.len || 0).toFixed(1), Math.round((x.dry || 0) / 50), JSON.stringify(x.engs || []), x.fins ? 1 : 0, x.land ? 1 : 0].join(',');
  // місця в ракеті, куди може стати вживаний блок: лише та сама модель
  function slots(c) {
    const L = [], S = c.stages, A = S[0]; if (!A || A.pay) return L; const put = (x, k, n) => L.push({ k, x, n, sg: x.sg || sig(x, k, n), v: x.cost * n, prop: (x.cap || x.prop || 0) * n });
    if (A.fins || A.land) { put(A, 'core', 1); if (A.b && !A.b.solid && !A.sg) L[0].sg += ',b'; } if (A.b && !A.b.solid && (A.b.fins || A.b.land)) put(A.b, 'side', A.b.n); S.slice(1).forEach(x => { if (!x.pay && x.land) put(x, 'up', 1); });
    const p = c.pay; if (p && CRAFT[p.id]) L.push({ k: CRAFT[p.id] === 2 ? 'wing' : 'cap', id: p.id, n: 1, sg: 'pay:' + p.id, v: p.cost0 || p.cost || 0, prop: 0, pay: 1 }); return L;
  }
  // Ресурс: Falcon 9 з алюмінію з літієм розрахований на 40 польотів. Сталь витриваліша, вуглепластик і дешеві сплави втомлюються швидше
  function make(W, d) { const T = d.core.slice().reverse().find(p => /tank/.test(Parts.kindOf(p))), h = T ? Parts.hullOf(T) : 'al', q = d.q || 'std', f = typeof Biz !== 'undefined' ? Biz.life(W) : 1; return { life: Math.max(2, Math.round((LIFE[h] || 34) * (QL[q] || 1) * f)), rf: (QF[q] || 1) * (HF[h] || 1) }; }
  const life = b => b.life || 40, big = b => b.fl % Math.max(2, Math.round(life(b) / 4)) === 0;
  const learn = (W, b) => (W.fixN || {})[b.sg] || 0;
  // ремонт: досвід компанії, слід від жару, великий огляд кожні 10 польотів, буксир із моря, нове пальне
  function fix(W, b) { if (b.pd) return (b.prop || 0) * FUEL; const q = K[b.k], f = Math.max(q.m, q.a * Math.pow(.8, learn(W, b))), hot = clamp(((b.tx || 0) - 600) / 300, 0, 1) * (b.k === 'core' || b.k === 'side' ? .06 : 0), bg = big(b) ? .1 : 0, sh = typeof Biz !== 'undefined' ? Biz.repair(W) : 0; return b.v * (f + hot + bg) * (b.rf || 1) * (1 - .35 * sh) + (b.how === 'sea' ? .5 : .1) * (b.n || 1) + (b.prop || 0) * FUEL; }
  const days = (W, b) => { const sh = typeof Biz !== 'undefined' ? Biz.repair(W) : 0; return Math.round((Math.max(K[b.k].n, K[b.k].d * Math.pow(.85, learn(W, b))) + (big(b) ? 20 : 0)) * (1 - .4 * sh) + (b.how === 'sea' ? 4 : 1)); };
  const wait = (W, b) => Math.max(0, Math.ceil((b.ready - W.t) / DAY)), fit = (W, z) => (W.park || []).filter(b => b.sg === z.sg && !b.auc);
  const nm = b => K[b.k].t + ' №' + b.no;
  // що взяти: вказане гравцем або найвигідніше. now — лише ті, що вже готові
  function choose(W, c, use, now) { return slots(c).map(z => { const L = fit(W, z).filter(b => b.fl < life(b) && (!now || b.ready <= W.t + 60)), u = use && use[z.k]; let b = null; if (u && u !== 'new') b = L.find(q => q.id === u) || null; if (!b && u !== 'new') b = L.slice().sort((a, q) => fix(W, a) + wait(W, a) * .03 - fix(W, q) - wait(W, q) * .03)[0] || null; if (b && fix(W, b) >= z.v && u !== b.id) b = null; return { z, b, c: b ? fix(W, b) : z.v }; }); }
  // старт: блок виїжджає з парку й летить
  function take(W, s, use, d) { const P = W.park || [], out = {}, mk = d ? make(W, d) : {}; slots(s).forEach(z => { const id = use && use[z.k], b = id && P.find(q => q.id === id); if (!z.pay) z.x.sg = z.sg; out[z.k] = b ? Object.assign({}, b) : { k: z.k, sg: z.sg, n: z.n, v: z.v, prop: z.prop, fl: 0, no: 0, life: z.pay ? z.k === 'wing' ? 100 : 15 : mk.life, rf: mk.rf }; }); s.blk = out; return out; }
  function leave(W, s) { const o = s.blk || {}; for (const k in o) if (o[k].id) { W.park = (W.park || []).filter(q => q.id !== o[k].id); W.fixN = W.fixN || {}; W.fixN[o[k].sg] = (W.fixN[o[k].sg] || 0) + 1; } }
  // посадка: назад у парк
  function back(W, b, x, from) { const q = Object.assign({}, b); if (!q.id) { W.bno = (W.bno || 0) + 1; q.no = W.bno; q.id = 'p' + q.no; } q.fl++; q.pd = 0; q.dec = x.kind === 'ship' ? 1 : 0; { const c = (x.stages || [])[x.si || 0]; q.dry = c && c.dry && (b.k === 'up' || b.k === 'core') ? Math.round(c.dry) : q.dry; } q.t = x.t; q.how = x.how || 'pad'; q.tx = Math.round(x.Tx || 0); q.soot = +(x.soot || 0).toFixed(2); q.from = from || q.from; q.ready = x.t + days(W, q) * DAY; if (typeof Expert !== 'undefined') { Expert.land(W, q, x); if (!q.dec) Expert.repair(q, .8); } W.park = (W.park || []).filter(z => z.id !== q.id); W.park.push(q); while (W.park.length > 30) W.park.shift(); return q; }
  return { life, make, big, NAME, CRAFT, slots, fix, days, wait, fit, nm, choose, take, leave, back };
})();
if (typeof module !== 'undefined') module.exports = Park;
