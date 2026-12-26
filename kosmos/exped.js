'use strict';
// Далекі польоти з людьми: інженери рахують міжпланетний корабель під ціль, його складають на орбіті, він летить за справжньою механікою, а екіпаж їсть, дихає, отримує дозу й старіє.
const Exped = (() => {
  const DAY = 86400, G0 = 9.80665, cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), B = Space.B;
  // Двигуни: isp — питомий імпульс, с; F — тяга, Н; m — маса установки, т; tf — маса бака на тонну палива; loss — втрати на довгих імпульсах; alt — висота складання, м
  const DRV = {
    chem: { n: 'Метановий', s: 'літає вже зараз', isp: 375, F: 2.5e6, m: 1.8, a: 4, tf: .05, loss: 1.04, alt: 8e5, max: [6.5, 7.5, 9], sk: 0, rd: 0, yr: 0, c: 90, col: 'ch4', d: 'Метан із киснем, як у Starship. Дешевий і потужний, але швидко з’їдає паливо.' },
    ntr: { n: 'Ядерний тепловий', s: 'перевірений на стендах', isp: 900, F: 1e6, m: 9, a: 3, tf: .13, loss: 1.05, alt: 1.5e6, max: [6.2, 7, 8, 9.5], sk: .2, rd: 140, yr: .6, c: 420, col: 'nh', d: 'Реактор розжарює водень. У 1960-х такі двигуни NERVA справді працювали на стендах у США.' },
    pulse: { n: 'Ядерно-імпульсний', s: 'порахований, не збудований', isp: 4000, F: 1e7, m: 110, a: 3, tf: .06, loss: 1.08, alt: 6e7, max: [12, 18, 24, 32, 42], sk: .45, rd: 700, yr: 1.5, c: 1500, col: 'nh', d: 'Проєкт «Оріон»: корабель штовхають вибухи позаду товстої плити. Вмикають лише далеко від Землі.' },
    fus: { n: 'Термоядерний', s: 'лише теорія', isp: 15000, F: 6e6, m: 190, a: 2, tf: .05, loss: 1.2, alt: 6e7, max: [25, 40, 60, 85, 115], sk: .68, rd: 3200, yr: 4, c: 5200, col: 'nh', d: 'Плазма, гарячіша за Сонце, вилітає крізь магнітне сопло. Такого двигуна ще ніхто не збудував, тягу в грі взято з запасом.' }
  };
  // Цілі: p — планета, m — її супутник; land — чи сідають; dn, up — Δv посадки й зльоту, м/с; stay — найменше перебування, діб; loc — маневри біля планет-гігантів, м/с; ds — доза на поверхні, мЗв за добу; w — винагорода, млн $
  const DEST = {
    mars: { n: 'Марс', p: 'mars', land: 1, dn: 2500, up: 5000, stay: 30, loc: 0, ds: .64, w: 5200, d: 'Перша планета для людей. Повітря в 100 разів рідше за земне, сила тяжіння 38%.' },
    venus: { n: 'Орбіта Венери', p: 'venus', stay: 20, loc: 0, ds: 1.8, w: 3200, d: 'Сідати не можна: +460 °C і тиск 92 атмосфери. Екіпаж вивчає планету з орбіти.' },
    mercury: { n: 'Меркурій', p: 'mercury', land: 1, dn: 3600, up: 4400, li: 450, stay: 15, loc: 0, ds: 1.2, w: 7000, d: 'Найшвидша планета. Сонце тут у 7 разів яскравіше, ніж біля Землі.' },
    sun: { n: 'Близько до Сонця', p: 'sun', stay: 0, loc: 0, ds: 2.4, w: 6500, d: 'Проліт у 13 разів ближче до Сонця, ніж Земля. Потрібен щит від жару, як у зонда «Паркер».' },
    ceres: { n: 'Церера', p: 'ceres', land: 1, dn: 600, up: 750, stay: 30, loc: 0, ds: .9, w: 7500, d: 'Карликова планета в поясі астероїдів. Під поверхнею багато льоду: це вода й паливо.' },
    callisto: { n: 'Каллісто', p: 'jupiter', m: 'callisto', land: 1, dn: 2000, up: 2350, stay: 30, loc: 14500, ds: .5, w: 14000, d: 'Єдиний великий супутник Юпітера поза смертельною радіацією. На Європі людина прожила б добу.' },
    titan: { n: 'Титан', p: 'saturn', m: 'titan', land: 1, dn: 300, up: 5900, li: 450, stay: 40, loc: 8500, ds: .02, w: 19000, d: 'Густе повітря захищає від радіації, тож скафандр під тиском не потрібен. Зате −179 °C.' },
    titania: { n: 'Титанія', p: 'uranus', m: 'titania', land: 1, dn: 720, up: 850, stay: 30, loc: 9000, ds: 1, w: 26000, d: 'Супутник Урана з каньйонами завдовжки 1500 км. Туди летів лише «Вояджер-2».' },
    triton: { n: 'Тритон', p: 'neptune', m: 'triton', land: 1, dn: 1300, up: 1550, stay: 30, loc: 12500, ds: 1, w: 34000, d: 'Кружляє навколо Нептуна навспак і викидає гейзери азоту.' },
    pluto: { n: 'Плутон', p: 'pluto', land: 1, dn: 1050, up: 1300, stay: 30, loc: 0, ds: 1, w: 40000, d: 'Край системи. Сигнал звідси йде до Землі понад 4 години.' }
  };
  let X = null; const W = () => X.W(), sk = () => W().free ? .9 : Crew.force(W(), 'con'), fac = () => W().free ? .45 : Crew.factor(W());
  const has = k => W().free || !DRV[k].rd || (W().xt || {})[k] === 1;
  // Проба: корабель без маси на орбіті потрібного тіла, щоб навігатор порахував справжній переліт
  function probe(body, alt, t) { const b = B[body], R = b.R + alt, n = b.pole || [0, 1, 0], a = Math.abs(n[0]) < .9 ? [1, 0, 0] : [0, 0, 1], r = Space.mul(Space.unit(Space.cross(n, a)), R), v = Space.mul(Space.unit(Space.cross(n, r)), Math.sqrt(b.mu / R)); return { kind: 'ship', exp: 1, body, t, met: 1e4, phase: 'fly', r, v, n: Space.unit(n), nose: Space.unit(v), stages: [{ dia: 8, len: 40, dry: 1e5, prop: 1e6, vac: 1e7, sl: 0, isp: 5000 }], si: 0, seen: {}, events: [], sepAt: 0, throttle: 0 }; }
  const lowAlt = b => b.gas ? b.R * 2.2 : Math.max(b.low, b.R * .12);
  // Доза: 1,84 мЗв за добу міряв марсохід «К’юріосіті» в дорозі. Далі від Сонця його вітер слабшає, і космічних променів більше
  const shK = x => Math.max(.42, Math.exp(-Math.max(0, x - 15) / 95)), gcr = au => 1.84 * (1 + .025 * cl(au - 1, 0, 30));
  // Скільки чого треба екіпажу на добу, кг
  const NEED = { food: 1.83, water: 4.35, o2: .84 };
  // ---- Траєкторія туди й назад: справжній пошук вікна навігатором гри. Зберігаємо, щоб не рахувати двічі
  const TC = {}; function traj(o) {
    const D = DEST[o.dest], E = DRV[o.drv], P = B[D.p], t0 = o.t || W().t, key = [o.dest, o.drv, o.v, Math.round(t0 / DAY)].join(); if (TC[key]) return TC[key]; const max = o.v * 1e3, direct = E.isp < 1000, vm = direct ? 12600 : 11050; let out, back;
    if (D.p === 'sun') { // еліпс до 0,125 а. о.: пів оберту туди, далі навігатор веде додому
      const mu = B.sun.mu, e = Sim.abs('earth', t0), r1 = Space.len(e.r), r2 = Space.AU * .075, a = (r1 + r2) / 2, vE = Math.sqrt(mu / r1), v1 = Math.sqrt(mu * (2 / r1 - 1 / a)), t1 = t0 + 2 * DAY + Math.PI * Math.sqrt(a ** 3 / mu), z = Sim.abs('earth', t0 + 2 * DAY), h = Space.cross(z.r, Sim.abs('earth', t0 + 3 * DAY).r), u = Space.mul(Space.unit(z.r), -1), p = probe('earth', E.alt, t1); out = { dv: (vE - v1) * 1.02, cap: 0, tof: t1 - t0, wait: 0 };
      Object.assign(p, { body: 'sun', r: Space.mul(u, r2), v: Space.mul(Space.unit(Space.cross(h, u)), Math.sqrt(mu * (2 / r2 - 1 / a))), n: Space.unit(h) }); const q = Sim.plan(p, 'earth'); if (!q || q.err) return TC[key] = { bad: 1, need: 0 }; back = { dv: q.dv, cap: q.cap, tof: q.tof + q.tb - t1, wait: 0 };
    } else {
      const p = probe('earth', E.alt, t0), q = Sim.plan(p, D.p, { max, win: 830 * DAY }); if (!q || q.err) return TC[key] = { bad: 1, need: q && q.need || 0 }; out = { dv: q.dv, cap: q.cap, tof: q.tof, wait: q.tb - t0 };
      const p2 = probe(D.p, lowAlt(P), q.t1 + (D.stay + (D.m ? 45 : 0)) * DAY); let q2 = Sim.plan(p2, 'earth', { max: direct ? max * .62 : max, vmax: vm, wait: .9 }); if (q2 && q2.err && q2.need && q2.need < max * 1.4) q2 = Sim.plan(p2, 'earth', { max: q2.need * 1.03, vmax: vm, wait: .9 }); if (!q2 || q2.err) return TC[key] = { bad: 1, need: q2 && q2.need || 0 }; back = { dv: q2.dv, cap: q2.cap, tof: q2.tof, wait: q2.tb - p2.t };
    } return TC[key] = { out, back };
  }
  // ---- Розрахунок корабля. o: {dest, drv, crew, shield, spin, farm, v, t}
  function calc(o) {
    const D = DEST[o.dest], E = DRV[o.drv], k = sk(), T = traj(o); if (T.bad) return { o, D, bad: 'dv', need: T.need }; const { out, back } = T, mar = 1.18 - .12 * k;
    const stay = D.p === 'sun' ? 0 : (D.stay + (D.m ? 45 : 0)) + back.wait / DAY, days = out.tof / DAY + stay + back.tof / DAY, yrs = days / 365.25, dv = ((out.dv + out.cap + back.dv + back.cap) * E.loss + D.loc + 200) * (1 + (mar - 1) * .5);
    // Маси, т
    const n = o.crew, big = days > 1200 ? 1.5 : days > 500 ? 1.2 : 1, M = {}; M.hab = (12 + 4.5 * n) * big; M.recyc = 2.2 + .7 * n; M.food = n * days * NEED.food * (1 - .45 * o.farm) * 1.15 / 1e3; M.water = n * days * NEED.water * .02 * 1.2 / 1e3 + .25 * n + 1; M.o2 = n * days * NEED.o2 * .25 * 1.2 / 1e3 + .1 * n; M.spares = M.hab * .055 * yrs * (.6 + fac()); M.farm = o.farm ? 5.5 * n : 0; M.shield = (55 + 11 * n) * o.shield * .01; M.spin = o.spin ? 14 + .16 * M.hab : 0; M.cap = n > 4 ? 14.5 : 9.5; M.lander = D.land ? lander(D, n).m0 : 0; M.sun = D.p === 'sun' ? 16 : 0;
    const pl = Object.values(M).reduce((a, x) => a + x, 0) * (1.1 - .08 * k), ve = E.isp * G0, r = Math.exp(dv / ve), den0 = 1 - E.tf * (r - 1); let ne = 1, drv = 0, prop = 0, dry = 0; if (den0 < .1) return { o, bad: 'mass', D, dv, days, r, pl }; for (let i = 0; i < 6; i++) { drv = 4 + E.m * ne; prop = (r - 1) * (pl + drv) / den0; dry = pl + drv + E.tf * prop; const n1 = Math.max(1, Math.ceil((dry + prop) * 1e3 * E.a / E.F)); if (n1 === ne) break; ne = Math.min(24, n1); } const m0 = dry + prop; if (m0 > 9000) return { o, bad: 'mass', D, dv, days, r, pl, m0 };
    // Люди
    const au = x => x === 'sun' ? .5 : B[x].a / Space.AU, mid = (1 + au(D.p)) / 2, tr = (out.tof + back.tof) / DAY, dose = tr * gcr(mid) * shK(o.shield) + stay * (D.land ? D.ds : gcr(au(D.p)) * shK(o.shield)), bone = (o.spin ? .12 : .75) * tr / 30.4 + (o.spin ? .12 : .4) * stay / 30.4;
    const fail = cl(.09 * fac() * yrs * (E.isp > 1000 ? 1.35 : 1) * (1 + .1 * Math.max(0, yrs - 2)), .004, .95), risk = 1 - (1 - fail) * (1 - cl((bone - 22) / 90, 0, .5)), cancer = cl(dose / 1000 * .05, 0, .6);
    const lau = Math.max(1, Math.ceil(m0 / 110)), cost = E.c + 210 + 26 * n + (M.lander ? 160 : 0) + (M.lander && M.lander.isru ? 350 : 0) + (o.spin ? 90 : 0) + (o.farm ? 70 : 0) + (dry - prop * E.tf) * 1.1 + prop * (E.isp > 10000 ? .9 : E.isp > 1000 ? .45 : .02) + lau * 38 * (W().free ? 1 : Crew.cheaper(W())), build = Math.round((220 + lau * 9 + E.yr * 60) * (1.15 - .4 * k));
    return { o, D, out, back, stay, days, yrs, dv, M, pl, drv, prop, dry, m0, r, ne, dose, bone, risk, fail, cancer, lau, cost, build, ok: 1, au: au(D.p), light: Math.abs(au(D.p) + 1) * 8.317 };
  }
  // Посадковий модуль: один ступінь униз і вгору, на Марсі більшу частину палива роблять на місці
  function lander(D, n) { const air = D.p === 'mars' || D.m === 'titan', isru = D.p === 'mars' ? 1 : 0, cab = 3.2 + .75 * Math.min(n, 4) + (air ? 2.2 : 0), g = (D.li || 370) * G0, s = .11, ru = Math.exp((isru ? D.up : D.up + D.dn) * 1.06 / g), den = 1 - s * (ru - 1); if (den < .06) return { bad: 1, m0: 1e6 }; const mf = cab / den, full = mf * (ru - 1), car = isru ? mf * (Math.exp(D.dn * 1.06 / g) - 1) : full; return { cab, mf, full, prop: car, dry: mf - cab, m: mf + full, m0: mf + car, isru }; }
  // Інженери перебирають варіанти: стиль 0 — найдешевший, 1 — збалансований, 2 — найшвидший
  function best(o, style) {
    const E = DRV[o.drv], L = []; let bad = null, seen = 0; const val = c => (style === 0 ? c.cost + c.days * .3 + c.risk * 1200 + c.dose * .12 : style === 2 ? c.days * 9 + c.cost * .12 + c.risk * 3e3 + c.dose * .3 : c.cost + c.days * 1.4 + c.risk * 4200 + c.dose * .55) + c.bone * 14;
    const Sh = o.shield ? [o.shield] : [15, 40, 80, 120], Sp = o.spin === undefined ? [0, 1] : [o.spin], Fa = o.farm === undefined ? [0, 1] : [o.farm];
    for (const v of E.max) { const q = Object.assign({}, o, { v }), T = traj(q); seen += 9; if (T.bad) { bad = bad || { o: q, D: DEST[o.dest], bad: 'dv', need: T.need }; continue; } for (const shield of Sh) for (const spin of Sp) for (const farm of Fa) { const c = calc(Object.assign({}, q, { shield, spin, farm })); seen++; if (c.ok) L.push(c); else bad = c; } }
    if (!L.length) return bad; L.sort((a, b) => val(a) - val(b)); const miss = Math.round((1 - sk()) * 2.2 * Math.random()); const c = L[Math.min(L.length - 1, o.auto ? miss : 0)]; c.seen = seen; return c;
  }
  // ---- Справжній корабель для симулятора
  const kg = x => Math.round(x * 1e3);
  function make(c, name) {
    const { o, D } = c, E = DRV[o.drv], s = probe('earth', E.alt, W().t), ld = D.land ? 1 : 0, len = xlen(c), capM = kg(c.M.cap), nP = o.crew;
    const pay = { id: 'crew', n: 'Капсула', mass: kg(c.pl), total: kg(c.pl), cost: 0, caps: [], count: 0, crew: nP, chute: nP > 4 ? 4300 : 2900, legs: 1, shield: 1, look: 'crew', inc: 0, dia: nP > 4 ? 5.6 : 4.8, len: 6, mods: [], items: [{ id: 'crew', dia: nP > 4 ? 5.6 : 4.8, len: 6, look: 'crew', kind: 'pay', mods: [] }], capM };
    return Object.assign(s, { exp: 1, exk: D.m, name, crew: nP, stages: [{ xs: { drv: o.drv, ne: c.ne, prop: c.prop, spin: o.spin ? 1 : 0, farm: o.farm ? 1 : 0, crew: nP, sun: D.p === 'sun' ? 1 : 0, ld: ld ? D.p === 'mars' || D.m === 'titan' ? 2 : 1 : 0, len }, dia: 9, len: len.L, dry: kg(c.dry - c.pl), prop: kg(c.prop), cap: kg(c.prop), cost: c.cost * .5, vac: E.F * c.ne, sl: 0, isp: E.isp, ispSl: 1, n: c.ne, eng: 'atom', engs: [], vis: [], land: false, shield: false, chute: 0, solid: 0, warn: [], b: null, back: false, reserve: 0 }], si: 0, pay, fair: null, hasFair: false, copies: 1, throttle: 0, angle: 0, cmd: 0, mode: 'pro', auto: false, nav: null, gload: 0, q: 0, maxQ: 0, heat: 0, chute: false, wnd: null, soot: 0, events: [], seen: { orbearth: true }, target: 200, then: 0, ret: 'none', fails: null, cost: 0, insured: 0, tps: { lim: 4.2e7, load: 9e9 }, tileR: 0, cov: [0.05, 60], liftT: W().t, azimuth: 90, done: false,
      ex: { dest: o.dest, drv: o.drv, crew: nP, crew0: nP, shield: o.shield, spin: o.spin ? 1 : 0, farm: o.farm ? 1 : 0, v: o.v, days: c.days, food: kg(c.M.food), water: kg(c.M.water), o2: kg(c.M.o2), sp: kg(c.M.spares), rec: 1, dose: 0, bone: 0, tl: W().t, ld, back: D.p === 'sun' ? 1 : 0, land: 0, fk: fac(), log: [], w: D.w, t0: W().t, cost: c.cost, nf: 0 } });
  }
  function xlen(c) { const E = DRV[c.o.drv], big = E.isp < 1000, V = c.prop / (big && E.isp > 500 ? .071 : big ? .83 : 1.1), R = big && E.isp > 500 ? 4.6 : 4.2, k = V > 2600 ? 6 : V > 900 ? 4 : V > 320 ? 2 : 0, tl = cl(V / (Math.PI * R * R * (1 + k)), 7, 46), hl = 9 + c.o.crew * 1.5, dl = { chem: 6, ntr: 12, pulse: 17, fus: 20 }[c.o.drv]; return { R, k, tl, hl, dl, L: dl + 2 + tl + 9 + hl + (c.o.farm ? 7 : 0) + (c.D.land ? 7 : 2) }; }
  // Посадковий модуль як окремий апарат
  function split(s) {
    const x = s.ex, D = DEST[x.dest], n = x.crew, down = Math.max(1, n > 2 ? n - 1 : n - (n > 1 ? 1 : 0)), L = lander(D, x.crew0), q = JSON.parse(JSON.stringify(s)), prop = kg(L.prop); s.ex.ld = 0; s.stages[0].xs.ld = 0; s.pay.mass -= Math.min(s.pay.mass * .5, kg(L.m0)); s.ex.up = n - down; s.pay.crew = Math.max(1, n - down); s.crew = s.pay.crew; x.crew = s.crew; x.back = 1;
    const thick = D.m === 'titan', dia = thick ? 3.4 : L.m > 45 ? 6.4 : L.m > 18 ? 5.2 : 4.4, F = L.m * 1e3 * Math.max(2.1 * B[D.m || D.p].mu / B[D.m || D.p].R ** 2, 2.6) * (thick ? 1.5 : 1);
    return Object.assign(q, { exp: 0, name: 'Посадковий модуль', ex: null, xl: { mother: s.uid, dest: x.dest, isru: L.isru }, stages: [{ xl: { dia, prop: L.prop, atm: B[D.m || D.p].atm ? 1 : 0 }, dia, len: dia * .95, dry: kg(L.dry), prop, cap: kg(L.full), cost: 0, vac: F, sl: F * (thick ? .9 : .7), isp: D.li || 370, ispSl: (D.li || 370) * .8, n: 1, eng: 'strybohV', engs: [], vis: [], land: true, leg: dia * .5, shield: !!B[D.m || D.p].atm, chute: 0, solid: 0, warn: [], b: null, back: false, reserve: 0 }], si: 0, pay: { id: 'xlm', n: 'Кабіна', mass: kg(L.cab), total: kg(L.cab), cost: 0, caps: [], count: 0, crew: down, chute: B[D.m || D.p].atm ? L.m * 1e3 / 6 : 0, legs: 1, shield: B[D.m || D.p].atm ? 1 : 0, look: 'xcab', inc: 0, dia: dia * .8, len: dia * .75, mods: [], items: [{ id: 'xlm', dia: dia * .8, len: dia * .75, look: 'xcab', kind: 'pay', mods: [] }] }, crew: down, landed: null, events: [], nav: null, dk: null, sepAt: s.t, mother: s.uid, seen: { ['orb' + s.body]: true }, fails: [], tps: { lim: 1.6e7, load: 900 }, tl: null, h0: 0, hold: 0, kp: thick ? .8 : undefined });
  }
  // Біля Землі екіпаж переходить у капсулу зі службовим відсіком. Корабель лишається в космосі
  function capsule(s) {
    const x = s.ex, m = s.pay.capM, sm = Math.round(m * .42), left = Object.assign({}, s, { stages: s.stages, si: 0 }); s.exp = 0; s.stages = [{ dia: s.pay.dia * .92, len: 4.2, dry: Math.round(m * .16), prop: sm, cap: sm, cost: 0, vac: 1.2e5, sl: 0, isp: 318, ispSl: 1, n: 1, eng: 'aestus', engs: [], vis: [], xsm: 1, land: false, shield: false, chute: 0, solid: 0, warn: [], b: null, back: false, reserve: 0 }]; s.si = 0; s.pay.mass = s.pay.total = m; s.pay.crew = s.crew = x.crew; s.ex.cap = 1; s.sepAt = s.t; return left;
  }
  // Після зльоту: дотягнути найнижчу точку орбіти, щоб модуль не впав назад
  function lift(m) { const b = B[m.body], o = Sim.orbit(m), safe = b.R + (b.atm ? b.atm.top * 1.02 : b.low * .5); if (!o.closed || o.rp > safe || o.ra < safe) return null; const rp = Math.min(o.ra, safe + (b.atm ? 2e4 : 5e3)), v0 = Math.sqrt(b.mu * (2 / o.ra - 2 / (o.ra + o.rp))), v1 = Math.sqrt(b.mu * (2 / o.ra - 2 / (o.ra + rp))); const q = Sim.orbAt(m, o.toAp); return { do: 'man', tb: m.t + o.toAp, r: q.r, v: Space.add(q.v, Space.unit(q.v), v1 - v0), dv: v1 - v0 }; }
  // Модулю бракує пального на стикування: корабель сам спускається до нього. Повертає, скільки це коштувало
  function fetch(s, m) { const T = { id: 'flt:' + m.uid, n: m.name, body: m.body, r: m.r, v: m.v, t: m.t, port: 20 }, t = Math.max(s.t, m.t); if (s.t < t) Sim.advance(s, t - s.t); const p = Sim.planRv(s, T), x = s.stages[0]; let dv = 120; dv += p.err ? 3 * Math.abs(Math.sqrt(B[s.body].mu / Space.len(s.r)) - Math.sqrt(B[s.body].mu / Space.len(m.r))) + 300 : (p.dv + p.cap) * 2; if (dv > Sim.deltaV(s) * .5) return null; const M = Sim.mass(s), t1 = p.err ? t + 6 * 3600 : p.t1; x.prop = Math.max(0, x.prop - M * (1 - Math.exp(-dv / (x.isp * G0)))); Sim.advance(s, Math.max(0, t1 - s.t)); Object.assign(m, { r: s.r.slice(), v: s.v.slice(), t: s.t }); return dv; }
  // ---- Життя на борту: рахуємо за справжнім часом гри
  const EVT = [['Засмітився насос води', 60, 'rec'], ['Відмовив вентилятор повітря', 45, 'rec'], ['Зламалася бігова доріжка', 30, 'bone'], ['Тріснула трубка радіатора', 80, 'rec'], ['Збій комп’ютера навігації', 35, ''], ['Тече клапан бака', 70, 'prop'], ['Перегорів блок живлення', 55, 'rec']];
  function tick(s, t, landed) {
    const x = s.ex, body0 = s.body; if (!x || !x.tl || t <= x.tl) return; const d = (t - x.tl) / DAY; x.tl = t; if (body0 === 'sun' && DEST[x.dest].p === 'sun' && !x.peri && Space.dot(s.r, s.v) > 0 && Space.len(s.r) < .45 * Space.AU) { x.peri = 1; x.pmin = 1; } const n = x.crew, body = s.body, abs = Space.len(Space.add(Sim.abs(body, t).r, s.r)) / Space.AU, D = DEST[x.dest], home = body === 'earth' && !x.left; if (home) return; if (!x.left) { x.left = 1; x.nf = t + 25 * DAY; return; } // до відльоту екіпаж чекає на Землі
    x.food -= n * d * NEED.food * (1 - .45 * x.farm); x.water -= n * d * NEED.water * (.02 + (1 - x.rec) * .3); x.o2 -= n * d * NEED.o2 * (.25 + (1 - x.rec) * .4); x.dose += d * (landed ? D.ds : gcr(abs) * shK(x.shield)); x.bone += (x.spin ? .12 : landed ? .4 : .75) * d / 30.4; const L = []; x.el = (x.el || 0) + d; if (x.crit !== undefined && x.el > x.crit) { x.crit = undefined; if (Math.random() < .35) { x.o2 *= .5; x.sp *= .5; L.push(['Вибухнув кисневий бак. Екіпаж урятував корабель', 'bad']); } else return { dead: 'Екіпаж загинув: вибух бака пробив житловий модуль', L }; }
    while (x.nf && x.nf < t) { const gap = (26 + Math.random() * 60) / cl(x.fk, .3, 1.6) * DAY; x.nf += gap; if (Math.random() < .16) { const m = (12 + Math.random() * 60) * (x.shield >= 30 ? .35 : x.shield >= 15 ? .6 : 1); x.dose += m; L.push(['Сонячна буря: екіпаж пересидів у сховищі', 'warn']); continue; } const e = EVT[Math.floor(Math.random() * EVT.length)], k = e[1] * (.7 + Math.random() * .9); if (x.sp >= k) { x.sp -= k; L.push([e[0] + '. Екіпаж полагодив', 'note']); } else { x.sp = 0; if (e[2] === 'rec') x.rec = Math.max(.3, x.rec - .25); if (e[2] === 'bone') x.bone += 4; if (e[2] === 'prop' && s.stages[0]) s.stages[0].prop *= .985; L.push([e[0] + '. Запчастин немає', 'bad']); } }
    const low = Math.min(x.food / (n * NEED.food), x.water / (n * .1), x.o2 / (n * .25)); if (low < 30 && !x.w1) { x.w1 = 1; L.push(['Припасів лишилося менш як на місяць', 'bad']); } if (x.food < -n * NEED.food * 45 || x.water < -n * 12 || x.o2 < -n * 2) return { dead: 'Екіпаж загинув: скінчилися припаси', L }; if (x.dose > 15000) return { dead: 'Екіпаж загинув від радіації', L }; for (const q of L) { x.log.unshift([Math.round(t), q[0]]); if (x.log.length > 24) x.log.pop(); } return { L };
  }
  const left = x => Math.max(0, Math.min(x.food / (x.crew * NEED.food * (1 - .45 * x.farm)), x.o2 / (x.crew * NEED.o2 * .25), x.water / (x.crew * NEED.water * .02)));
  // Дорога додому: шукаємо найшвидшу, на яку справді вистачить пального разом із гальмуванням
  function homeward(s, direct, have) { let max = have * .97, p = null, best = null; for (let i = 0; i < 6; i++) { p = Sim.plan(s, 'earth', { max, vmax: direct ? 12600 : 11050, wait: .9 }); if (!p || p.err) break; const c = p.dv + p.cap; if (!best || c < best.dv + best.cap) best = p; if (c <= have * .97) return p; max -= (c - have * .95) * 1.1; if (max < 1000) break; } return best || p; }
  // Наступний крок подорожі: що робити саме зараз
  function next(s) {
    const x = s.ex; if (!x || s.nav || s.phase !== 'fly') return null; const D = DEST[x.dest], b = B[s.body], o = Sim.orbit(s), hyp = !o.closed || o.ra > b.soi * .95, go = (T, Q) => () => Sim.plan(s, T, Q), left = Sim.deltaV(s), E = DRV[x.drv], direct = E.isp < 1000;
    if (s.body === 'earth') {
      if (!x.back) return { n: `Вирушити: ${D.n}`, plan: go(D.p, D.p === 'sun' ? null : { max: x.v * 1e3 * 1.02, win: 830 * DAY }), out: 1 };
      if (D.p === 'sun' && !x.out) return { n: `Вирушити: ${D.n}`, plan: go('sun'), out: 1 };
      const ve = Math.sqrt(Space.dot(s.v, s.v) - 2 * b.mu / Space.len(s.r) + 2 * b.mu / (b.R + 1.2e5)); if (ve > (direct ? 14600 : 11600) && left > 300 && !(ve < 14600 && left < (ve - 11e3) * 1.1 + 200)) return { n: 'Гальмувати біля Землі', cap: b.soi * .25 }; return { n: 'Капсулою на Землю', land: 1 };
    }
    if (s.body === 'sun') { if (x.back) { if (D.p === 'sun' && !x.peri) return o.toPe > 0 && o.toPe < o.toAp ? { n: 'До найближчої точки', wait: o.toPe } : { n: 'До найближчої точки', wait: 60 }; return { n: 'Курс на Землю', plan: go('earth') }; } return { n: `Курс: ${B[D.p].name}`, plan: go(D.p) }; }
    if (s.body === D.p) { if (hyp) return { n: `Гальмувати: ${b.name}`, cap: b.gas ? Math.min(b.soi * .4, (b.R + b.low) * 30) : 0 }; if (x.back) return { n: 'Вирушити додому', plan: () => homeward(s, direct, left / E.loss), home: 1 }; if (D.m) return { n: `Летіти: ${D.n}`, plan: go(D.m) }; return { n: D.land ? 'Відокремити посадковий модуль' : 'Дослідити з орбіти', split: D.land, study: !D.land }; }
    if (s.body === D.m) { if (hyp) return { n: `Гальмувати: ${b.name}`, cap: 0 }; if (x.back) return { n: `Залишити: ${b.name}`, plan: go(D.p) }; return { n: 'Відокремити посадковий модуль', split: 1 }; }
    return { n: 'Курс на Землю', plan: go('earth') };
  }
  return { DRV, DEST, NEED, capsule, lift, fetch, calc, best, make, split, tick, next, left, lander, has, sk, gcr, shK, probe, xlen, init(x) { X = x; }, get X() { return X; } };
})();
if (typeof module !== 'undefined') module.exports = Exped;
