// Гроші як у житті: робота компанії між пусками, безпека й справжня ціна аварії
const Eco = (() => {
  const DAY = 86400, Y = 365 * DAY, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  // m — частка звичайних витрат, r — у скільки разів змінюється шанс відмови
  const LV = [{ n: 'Ощадно', m: .6, r: 1.6, d: 'Менше перевірок. Дешево, але ракети падають частіше.' }, { n: 'Звичайно', m: 1, r: 1, d: 'Перевіряють усе важливе.' }, { n: 'Надійно', m: 1.7, r: .6, d: 'Кожен вузол дивляться двічі. Дорого, зате відмов менше.' }];
  const lv = W => LV[W.safe === undefined ? 1 : W.safe] || LV[1], year = W => (W.reg || []).filter(q => q.t > W.t - Y && q.t <= W.t), risk = W => W.free ? 1 : lv(W).r;
  // Інженери, стенди, диспетчери, папери: у Rocket Lab на це йде понад половина виторгу
  const parts = W => { const n = year(W).length, inc = Math.max(0, W.income || 0) * 30 + (W.ecs || 0); return { base: 1, fly: n * .3, big: inc * .3, n }; };
  const over = W => { if (W.free) return 0; const p = parts(W); return (p.base + p.fly + p.big) * lv(W).m; };
  function month(W, days) { const v = over(W) * days / 30; if (v > 0) Money(W, -v, 'ovr', 'Робота компанії'); }
  // Страхова пам'ятає аварії два роки
  const fails = W => (W.reg || []).filter(q => q.e === 'lost' && q.t > W.t - 2 * Y).length, premium = W => 1 + Math.min(3, fails(W)) * .6;
  // Рахунок після аварії. Antares у 2014: ремонт стола близько 15 млн $; Falcon 9 у 2016: повернення грошей замовнику або безплатний новий пуск
  function crash(W, x) {
    const L = [], full = x.full0 || x.cost0 || 0, r0 = W.rep; if (x.cost0) L.push(['Ракета й підготовка', x.cost0, 1]);
    const low = Math.hypot(...x.r) - Space.B[x.body].R; if (x.body === 'earth' && x.met < 90 && low < 1500) { const v = Math.round(clamp(4 + full * .15, 4, 45)); Money(W, -v, 'fine', 'Ремонт стартового стола'); L.push(['Ремонт стартового стола', v]); x.padHit = 1; }
    const c = x.job && W.con.find(q => 'k' + q.id === x.job); if (c && c.m2) { const v = Math.min(c.got || 0, Math.round(c.pay * Firm.STEP[1] * 10) / 10); if (v > 0) { c.got -= v; Money(W, -v, 'con', Firm.kind(c).n); L.push(['Повернули замовнику оплату пуску', v]); } c.m2 = 0; }
    if (x.insured) L.push(['Страхова повернула', -x.insured]); if (x.crew && x.pay && x.pay.crew) L.push(['Штраф за загибель екіпажу', 300]); return { L, sum: L.reduce((a, q) => a + q[1], 0), c };
  }
  // Повне розслідування і швидке. Після справжніх аварій літати знову починали через 4–12 місяців
  const probe = x => ({ full: { c: Math.round(clamp(3 + (x.full0 || x.cost0 || 0) * .08, 3, 60)), d: 120 }, fast: { c: 1, d: 25 } });
  // Ринок не гумовий: кожен наступний такий самий супутник приносить менше
  const room = (cap, k, y) => { const D = { photo: 12, radar: 20, weather: 14, nav: 8, comm: 20, sci: 40, lab: 25 }[k]; if (!D) return cap; const m = D * Math.pow(1.03, y); return m * (1 - Math.exp(-cap / m)); };
  // Ціна пуску на ринку: собівартість нової ракети й скромний прибуток. З роками пуски дешевшають
  const memo = {}; function cost(rec) { if (memo[rec] !== undefined) return memo[rec]; const q = Parts.READY.find(z => z.name === rec); let v = null; if (q) try { v = Parts.make(Parts.clone(q)).rocketCost; } catch (_) { } return memo[rec] = v; }
  // Багаторазовий корабель повертається, тож у ціну рейсу входить лише його частка
  const craft = (id, w) => { const c = Parts.CAT[id] && Parts.CAT[id].c || 0; return Park.CRAFT[id] === 2 ? c * .15 : Park.CRAFT[id] ? c * w : c; };
  function price(k, gift, u, y) { const c = cost(k.rec); if (c === null) return null; const f = Math.max(.75, 1 - .008 * y); return gift ? (c * (1.25 + .35 * u) + 6) * f : (c + (k.keep ? 0 : craft(k.pay, .9))) * (1.15 + .25 * u) + 6 + (k.keep ? craft(k.k === 'fixH' ? 'shuttle' : 'dragon', .9) : 0); }
  // Великі рубежі замовляє космічна агенція: вона дає апарат, а нам платить за пуск із запасом
  const stock = m => { const q = Parts.READY.find(z => z.name === m.rec[0]), p = q && Lab.payOf(q); return m.rec[1] && m.rec[1] !== 'own' ? m.rec[1] : m.rec[1] ? '' : p && p.id || ''; };
  function grant(W, d) { if (!W.job || W.job[0] !== 'm') return null; const m = Missions.find(z => 'm' + z.id === W.job); if (!m || W.done[m.id]) return null; const p = Lab.payOf(d), k = stock(m); return p && k && p.id === k && !Park.CRAFT[k] ? m : null; }
  function award(m) { if (m.p0) return; m.p0 = m.pay; const c = cost(m.rec[0]) || 40, k = stock(m); m.pay = Math.round((c * 1.25 + (Park.CRAFT[k] ? craft(k, .6) : m.rec[1] === 'own' ? 30 : 0) + Math.min(m.p0 * .06, 60)) / 5) * 5; }
  function fix(W) { Missions.forEach(award); if (!W.eco) { W.eco = 1; W.tend = []; Firm.refresh(W); const m = W.ships[W.act || 0], b = m && m.phase === 'landed' && m.body === 'earth' && Yard.ofShip(m); if (b) b.dec = 1; } }
  function html(W, cash, nf) { const p = parts(W), k = W.safe === undefined ? 1 : W.safe; return `<h3>На чому тримається компанія</h3><p class="cap">Інженери, стенди, диспетчери й папери коштують грошей щомісяця, навіть коли ніхто не летить.</p><div class="tiles t3">${LV.map((q, i) => `<button data-fin="safe${i}" aria-pressed="${i === k}">${q.n}</button>`).join('')}</div><p class="cap">${LV[k].d}</p><div class="rw"><span>Робота компанії</span><b style="color:var(--red)">−${cash(over(W))}</b><small><span>На місяць.</span> <span>Пусків за рік: ${nf(p.n)}.</span> <span>Що більше пусків і супутників, то більше людей треба.</span></small></div><details class="adv2"><summary>Звідки ці ціни</summary>${Price.SRC.map(q => `<div class="rw"><span>${q[0]}</span><b>${q[1]}</b><small>${q[2]}</small></div>`).join('')}<p class="cap">Де компанії ціну не кажуть, стоїть обґрунтована оцінка.</p></details>`; }
  return { LV, lv, risk, over, month, premium, fails, crash, probe, room, price, grant, fix, html, cost };
})();
