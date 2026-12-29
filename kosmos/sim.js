// Політ: тяга, атмосфера, ступені, посадки, міжпланетні перельоти. Стан апарата — звичайний JSON.
const Sim = (() => {
  const { B, G0, DEG, DAY, TAU, add, mul, dot, cross, len, unit, clamp, rot, rel, orbit: orb, kepler, lambert, escapeV } = Space;
  const SITE = { lat: 28.6 * DEG, lon: -80.6 * DEG };

  // Стандартна атмосфера США 1976: густина кг/м³, тиск у частках від земного, температура °C. Між точками — плавна експонента
  const AIR = [[0,1.225],[2,1.0066],[4,.8194],[6,.6601],[8,.5258],[10,.4135],[11,.3648],[12,.3119],[14,.2279],[16,.1665],[18,.1216],[20,.0889],[25,.04008],[30,.01841],[35,8.463e-3],[40,3.996e-3],[45,1.966e-3],[50,1.027e-3],[55,5.681e-4],[60,3.097e-4],[65,1.632e-4],[70,8.283e-5],[75,3.992e-5],[80,1.846e-5],[85,8.22e-6],[90,3.416e-6],[95,1.393e-6],[100,5.604e-7],[110,9.708e-8],[120,2.222e-8],[130,8.152e-9],[140,3.831e-9]];
  const PRS = [[0,1],[2,.7846],[5,.5334],[8,.3518],[11,.2240],[15,.1195],[20,.05457],[25,.02516],[32,8.77e-3],[40,2.834e-3],[47,1.095e-3],[52,5.83e-4],[61,1.76e-4],[71,4.2e-5],[80,1.04e-5],[86,3.69e-6],[100,3.16e-7],[120,2.5e-8]];
  const TMP = [[0,15],[11,-56.5],[20,-56.5],[32,-44.7],[47.4,-2.5],[51.4,-2.5],[71.8,-58.5],[86,-86.3],[91,-86.3],[100,-78],[110,-33],[120,87],[140,287],[200,581],[400,723]];
  const tab = (T, k, lin) => { let i = T.length - 1; while (i && T[i][0] > k) i--; if (i === T.length - 1) { if (lin) return T[i][1]; i--; } const p = T[i], q = T[i + 1], w = (k - p[0]) / (q[0] - p[0]); return lin ? p[1] + (q[1] - p[1]) * w : p[1] * Math.pow(q[1] / p[1], w); };
  const temp = (alt, b) => { const k = Math.max(0, alt) / 1000; return !b || b.id === 'earth' ? tab(TMP, k, 1) : ATM[b.id] ? tab(ATM[b.id].t, k, 1) : null; }, sound = (b, alt) => b.id === 'earth' ? 20.05 * Math.sqrt(273.15 + temp(Math.min(alt, 9e4))) : ATM[b.id] ? Math.sqrt(ATM[b.id].c * (temp(alt, b) + 273.15)) : 900;
  // Венера (модель VIRA) і Марс (стандартна модель COSPAR за даними «Вікінгів»): км → густина, тиск в атмосферах, °C
  const ATM = {
    venus: { rho: [[0,64.8],[5,49.9],[10,37.7],[15,28],[20,20.4],[25,14.6],[30,10.2],[35,6.83],[40,4.4],[45,2.7],[50,1.594],[55,.921],[60,.469],[65,.206],[70,.0839],[75,.0298],[80,.0119],[85,3.89e-3],[90,1.15e-3],[95,3.3e-4],[100,8.9e-5],[110,7e-6],[120,6e-7],[130,6e-8],[140,7e-9],[150,1.1e-9],[200,1e-12]], p: [[0,92.1],[5,66.65],[10,47.39],[15,33.04],[20,22.52],[25,14.93],[30,9.851],[35,5.917],[40,3.501],[45,1.979],[50,1.066],[55,.5314],[60,.2357],[65,.09765],[70,.0369],[80,4.76e-3],[90,3.736e-4],[100,2.66e-5],[140,1.6e-9]], t: [[0,462],[10,385],[20,306],[30,222],[40,143],[50,75],[55,27],[60,-10],[65,-30],[70,-43],[80,-76],[90,-104],[100,-112],[150,-130]], c: 243.7 },
    mars: { rho: [[0,.0155],[5,.0101],[10,6.47e-3],[15,4.17e-3],[20,2.63e-3],[25,1.63e-3],[30,9.8e-4],[40,3.4e-4],[50,1.08e-4],[60,3.18e-5],[70,8.73e-6],[80,2.29e-6],[90,5.78e-7],[100,1.47e-7],[125,4.5e-9]], p: [[0,6.28e-3],[10,2.57e-3],[20,9.6e-4],[30,3.3e-4],[40,1.05e-4],[50,3.1e-5],[60,8.6e-6],[80,5.9e-7],[100,3.9e-8]], t: [[0,-59],[10,-68],[20,-85],[30,-98],[40,-110],[50,-122],[60,-129],[80,-134],[100,-137],[125,-120]], c: 243.7 },
    titan: { t: [[0,-179.5],[44,-202.7],[60,-185],[100,-130],[150,-102],[250,-87],[350,-95],[450,-115]], c: 415.8 }
  };
  { // Титан: густину рахуємо з температури рівнянням гідростатики, починаючи з виміряного тиску біля поверхні 1,467 бар
    const T = ATM.titan, b = B.titan, R = 299; T.rho = []; T.p = []; let p = 146700; const at = k => { let i = T.t.length - 1; while (i && T.t[i][0] > k) i--; if (i === T.t.length - 1) return T.t[i][1]; const a = T.t[i], c = T.t[i + 1]; return a[1] + (c[1] - a[1]) * (k - a[0]) / (c[0] - a[0]); };
    for (let k = 0; k <= 450; k++) { const t = at(k) + 273.15, r = p / (R * t); if (k % 10 === 0) { T.rho.push([k, r]); T.p.push([k, p / 101325]); } p *= Math.exp(-1000 * b.mu / (b.R + k * 1000) ** 2 / (R * t)); }
  }
  // Розріджене повітря над Землею: гальмує все, що лишили на низькій орбіті
  const HI = [[140,3.831e-9],[150,2.07e-9],[160,1.233e-9],[180,5.194e-10],[200,2.541e-10],[250,6.073e-11],[300,1.916e-11],[350,7.014e-12],[400,2.803e-12],[450,1.184e-12],[500,5.215e-13],[600,1.137e-13],[700,3.07e-14],[800,1.136e-14],[1000,3.561e-15]];
  // Шари земної атмосфери за NASA
  const LAYERS = [[0, 'Тропосфера'], [12e3, 'Стратосфера', 'Стратосфера, 12 км: тут озоновий шар'], [50e3, 'Мезосфера', 'Мезосфера, 50 км: тут згоряє більшість метеорів'], [80e3, 'Термосфера', 'Термосфера, 80 км: тут світяться полярні сяйва'], [700e3, 'Екзосфера']];
  const layer = alt => { let i = LAYERS.length - 1; while (i && LAYERS[i][0] > alt) i--; return LAYERS[i]; };
  function rho(b, alt) {
    if (!b.atm || alt > b.atm.top) return 0; const h = Math.max(0, alt);
    if (ATM[b.id]) return tab(ATM[b.id].rho, h / 1000);
    if (b.id !== 'earth') return b.atm.rho0 * Math.exp(-h / b.atm.H);
    return tab(AIR, h / 1000);
  }
  const press = (b, alt) => b.id === 'earth' ? alt > 12e4 ? 0 : tab(PRS, Math.max(0, alt) / 1000) : ATM[b.id] ? tab(ATM[b.id].p, Math.max(0, alt) / 1000) : b.atm ? b.atm.p0 * Math.exp(-Math.max(0, alt) / b.atm.H) : 0;
  // Форма носа міняє хвильовий опір біля швидкості звуку й вище: гострий довгий ніс дешевший, тупий торець найдорожчий (довжина носа поділена на діаметр)
  function noseK(s) { const P = s.pay || {}, x = cur(s), d = x ? x.dia : 3; let f = s.kind === 'booster' ? .3 : s.hasFair && s.fair ? s.fair.len * .42 / s.fair.dia : /^(ssnose|tknose|ssplant|sshold)$/.test(P.id) ? 1.9 : P.id === 'dpnose' || /^xm_/.test(P.id) ? 1 : P.crew ? 1.1 : P.id ? .5 : .35; const wide = s.hasFair && s.fair && s.fair.dia > d * 1.15 ? 1.08 : 1; return clamp(1.42 - .4 * f, .72, 1.3) * wide; }
  const cdn = (m, k) => { const c = cd(m); return m < .7 ? c : .24 + (c - .24) * (1 + (k - 1) * Math.min(1, (m - .7) / .2)); };
  function cd(m) { return m < .7 ? .3 : m < 1.15 ? .3 + (m - .7) / .45 * .28 : .24 + .34 * Math.exp(-(m - 1.15) / 1.4); }

  // Обертання поверхні: кут, базис та швидкість повітря
  const spinAngle = (b, t) => b.id === 'earth' ? (280.46062 + 360.98564736629 * t / DAY) * DEG : b.lock ? lockAngle(b, t) : b.w * t;
  // Супутники повернуті до своєї планети одним боком
  function lockAngle(b, t) { const v = rot(mul(rel(b.id, t).r, -1), [1, 0, 0], -Math.atan2(b.pole[2], b.pole[1])); return Math.atan2(-v[2], v[0]); }
  function fixedToSpace(b, u, t) { const w = spinAngle(b, t), c = Math.cos(w), s = Math.sin(w), v = [u[0] * c + u[2] * s, u[1], -u[0] * s + u[2] * c]; return rot(v, [1, 0, 0], Math.atan2(b.pole[2], b.pole[1])); }
  function spaceToFixed(b, u, t) { const v = rot(u, [1, 0, 0], -Math.atan2(b.pole[2], b.pole[1])), w = -spinAngle(b, t), c = Math.cos(w), s = Math.sin(w); return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c]; }
  const latlon = (la, lo) => [Math.cos(la) * Math.cos(lo), Math.sin(la), -Math.cos(la) * Math.sin(lo)];
  const airVel = (b, r) => cross(mul(b.pole, b.w), r);
  // Місцевий базис у точці поверхні, зафіксованій відносно тіла
  function siteFrame(b, u, t) { const up = fixedToSpace(b, u, t); let e = cross(b.pole, up); e = len(e) < 1e-3 ? [1, 0, 0] : unit(e); return { up, east: e, south: cross(e, up), r: mul(up, b.R) }; }

  // Найближчий місцевий ранок на космодромі після t
  function morning(t, lon) { const SITE = { lon: lon === undefined ? -80.6 * DEG : lon }; const l = spinAngle(B.earth, t) + SITE.lon; const e = mul(rel('earth', t).r, -1), s = spaceToFixed(B.earth, unit(e), t), sl = Math.atan2(-s[2], s[0]); let d = ((sl - SITE.lon - .55) % TAU + TAU) % TAU; return t + d / TAU * B.earth.spin; }

  function create(design, o = {}) {
    const c = Parts.make(design), t = o.t || Space.T0, S0 = o.site || SITE, u = latlon(S0.lat, S0.lon), p = siteFrame(B.earth, u, t), a = (o.azimuth || 90) * DEG;
    const h = add(mul(p.east, Math.sin(a)), p.south, -Math.cos(a)), n = unit(cross(p.up, h));
    return { kind: 'ship', name: design.name, body: 'earth', t, met: 0, phase: 'pad', site: u, padSite: u.slice(), ret: c.ret, crew: c.pay.crew, r: p.r, v: airVel(B.earth, p.r), n, nose: p.up,
      stages: c.stages, si: 0, pay: c.pay, fair: c.fair, hasFair: !!c.fair, cost: c.cost, sepAt: 0, azimuth: o.azimuth || 90, np: o.np || null, target: (o.target || 200) > 320 ? 220 : o.target || 200, then: (o.target || 200) > 320 ? o.target : 0,
      twr0: Parts.stats(design).twr, throttle: 1, angle: 90, cmd: 90, mode: 'manual', auto: false, nav: null, gload: 1, q: 0, maxQ: 0, heat: 0, chute: false, events: [], seen: {}, done: false };
  }

  const cur = s => s.stages[s.si];
  function mass(s) { let m = (s.pay ? s.pay.mass : 0) + (s.hasFair ? s.fair.mass : 0); for (let i = s.si; i < s.stages.length; i++) { const x = s.stages[i]; m += x.dry + x.prop + (x.b ? x.b.n * (x.b.dry + x.b.prop) : 0); } return m * (s.nCopy ? 1 : 1); }
  const eng = (x, p, k) => Math.max(0, k * (x.vac - (x.vac - x.sl) * p));
  // Тверде пальне не вимикається: шашка, раз запалена, горить до кінця, хоч би що показував важіль тяги
  const lit = x => !!(x && x.solid && x.lit && x.prop > 0), coreThr = (s, x) => x.solid ? s.throttle > 0 || lit(x) ? 1 : 0 : s.throttle;
  // Тяга й витрата палива
  function power(s, p) {
    const x = cur(s); if (!x || s.phase !== 'fly' && !(s.ign && s.phase === 'pad') || s.t < s.sepAt || !(s.throttle > 0 || lit(x) || lit(x.b))) return { T: 0, f: 0, fb: 0 };
    let T = 0, f = 0, fb = 0; const k = coreThr(s, x) * baseK(s, x) * coreK(s, x);
    if (x.prop > 0) { T += eng(x, p, k); f = k * x.vac / (x.isp * G0); }
    if (x.b && x.b.prop > 0) { const kb = x.b.solid ? s.throttle > 0 || x.b.lit ? 1 : 0 : s.throttle; const K = sidesK(x.b); T += eng(x.b, p, kb) * K; fb = kb * x.b.vac / (x.b.isp * G0) * K / x.b.n; }
    return { T, f, fb };
  }
  const full = (s, alt) => { const x = cur(s); if (!x || x.prop <= 0) return 0; const p = press(B[s.body], alt); return eng(x, p, 1); };
  const burning = s => power(s, press(B[s.body], len(s.r) - B[s.body].R)).T > 0;
  function deltaV(s) { let m = mass(s), dv = 0; for (let i = s.si; i < s.stages.length; i++) { const x = s.stages[i]; if (x.b) { m -= x.b.n * (x.b.dry + x.b.prop); dv += x.b.isp * G0 * .55 * Math.log(1 + x.b.n * x.b.prop / m); } dv += x.isp * G0 * Math.log(m / (m - x.prop)); m -= x.prop + x.dry; } return dv; }

  function frame(s) { const up = unit(s.r), h = unit(cross(s.n, up)); return { up, h }; }
  const dir = s => s.nose;
  // Погода дня: приземний вітер і струменева течія на 11 км. Однакова для тієї самої дати й місця
  function weather(t, lat = 28) { const d = Math.floor(t / 86400), h = k => { const q = Math.sin(d * 12.9898 + Math.round(lat) * 4.1 + k * 78.233) * 43758.5453; return q - Math.floor(q); }; return { h: Math.round((.5 + .4 * h(5)) * 100) / 100, v: Math.round(6.6 * Math.sqrt(-Math.log(1 - h(1) * .9999)) * 10) / 10, a: h(2) * 6.283, j: Math.round(12 + 30 * h(3) + 28 * h(4) * Math.min(1, Math.abs(lat) / 35)) }; }
  const WMAX = 13.4, JMAX = 56, wprof = (w, h) => h < 0 ? w.v : h < 11e3 ? w.v + (w.j - w.v) * Math.pow(h / 11e3, 1.2) : h < 20e3 ? w.j + (6 - w.j) * (h - 11e3) / 9e3 : h < 35e3 ? 6 * (1 - (h - 20e3) / 15e3) : 0;
  function wind(s, r) { const w = s.wnd; if (!w || s.body !== 'earth') return null; const v = wprof(w, len(r) - B.earth.R); if (v < .05) return null; const u = unit(r), e = unit(cross([0, 1, 0], u)); return add(mul(e, Math.cos(w.a) * v), cross(e, u), Math.sin(w.a) * v); }
  function airspeed(s) { return add(s.v, airVel(B[s.body], s.r), -1); } // відносно ґрунту; вітер додається в розрахунку опору
  function progradeVec(s) { const b = B[s.body], alt = len(s.r) - b.R; const v = alt < (b.atm ? b.atm.top * .45 : 5000) ? airspeed(s) : s.v; return len(v) < 5 ? unit(s.r) : unit(v); }
  function angleOf(s, v) { const f = frame(s); return Math.atan2(dot(v, f.up), dot(v, f.h)) / DEG; }
  const progradeAngle = s => angleOf(s, progradeVec(s));
  const orbit = s => orb(s.r, s.v, B[s.body].mu, B[s.body].R, B[s.body].pole);

  const say = (s, m, kind, x) => s.events.push(Object.assign({ m, kind, t: s.met }, x));
  const once = (s, k) => s.seen[k] ? false : (s.seen[k] = true);

  // Завод на Марсі: спершу роботи монтують його, потім пальне повільно набирається в баки корабля. r — тонн за добу
  function plantStep(s, dt) { const l = s.ipl; let d = dt / 86400; if (l.t > 0) { const u = Math.min(l.t, d); l.t -= u; d -= u; if (l.t <= 0) say(s, 'Завод запрацював: перше пальне пішло в баки', 'good'); } if (d <= 0) return; let m = l.r * 1e3 * d; for (const x of tanks(s)) { const q = Math.min(m, x.cap - x.prop); x.prop += q; m -= q; l.m = (l.m || 0) + q; } if (!l.full && thirst(s) < .5) { l.full = 1; say(s, 'Баки повні марсіанським пальним', 'good'); } }
  // Хто вже не злетить: реактивний кран відчепився й полетів геть, мішки двигуна не мають, з платформи ровер з’їхав, а посадкові двигуни цих зондів одноразові
  const GROUNDED = /^(percy|curio|luno|change4|franklin|dragonfly|venera|viking|luna9|rover|hot)$/;
  function oneWay(s) { const P = s.pay; if (!P || P.hold || P.id === 'sshold' || P.crew || s.body === 'earth') return false; if (GROUNDED.test(P.id) && (cur(s) || {}).pay) return true; if (P.cr && (cur(s) || {}).pay && typeof Craft !== 'undefined') { const L = Craft.calc(P.cr).L; return !L || L.id === 'sky' || L.id === 'bag' || L.id === 'pad' && !!(s.sf && s.sf.rv); } return false; }
  function launch(s) {
    if (s.phase === 'landed' && oneWay(s)) { say(s, 'Злетіти нічим: двигуна на цьому апараті вже немає', 'warn'); return false; }
    if (s.phase === 'pad') { s.phase = 'fly'; s.hold = 0; s.met = 0; if (s.throttle < .8) s.throttle = 1; say(s, 'Відрив від стола', 'lift'); }
    else if (s.phase === 'landed') { if (s.ipl) { s.ipd = 1; s.ipl = null; } if (s.pay && s.pay.hold && s.sf && s.sf.rv) { const h = Craft.cat(s.pay.hold).m; s.pay.mass -= h; s.pay.total -= h; s.pay.hold = null; say(s, 'Ровер лишився на поверхні', 'warn'); } if (s.sf) s.sf = null; if (s.pay && s.pay.id === 'lmA' && s.stages[s.si + 1]) { s.si++; say(s, 'Посадковий ступінь лишився на поверхні', 'sep'); } const b = B[s.body], f = siteFrame(b, s.site, s.t); s.phase = 'fly'; s.liftAt = s.met; s.n = unit(add(cross(f.up, f.east), f.up, 0)); s.nose = f.up; s.angle = s.cmd = 90; s.mode = 'manual'; s.throttle = 1; s.target = s.pay && s.pay.id === 'lmA' ? 20 : b.low / 1000; s.auto = true; s.nav = null; s.chute = false; s.cut = 0; s.r = mul(unit(s.r), b.R + 1); say(s, 'Зліт: ' + b.name, 'lift'); }
  }
  // ---- Кожен двигун окремо ----
  // x.ec — тяга кожного двигуна центрального блока (0..1), b.ec — те саме для бічних, підряд блок за блоком. Немає масиву — усі працюють однаково.
  // Насправді тягу міняють не всі: J-2, F-1, РД-107 чи НК-15 лише вмикають і вимикають, а порох горить до кінця. Менші межі — оцінка за відкритими даними.
  const MINT = { merlin: .4, mvac: .6, raptor: .4, rvac: .4, rd180: .47, rd191: .3, rd170: .5, rs25: .67, rs68: .55, be4: .4, be3u: .3, rd0120: .45, svarog: .4, svarogV: .5, stryboh: .4, strybohV: .4, vulkan: .45, khvylia: .6, zoria: .4, veselka: .3, komar: .2, dzherelo: .4, dnipro: .5, grim: .5, velet: .6, zahrava: .6 };
  // Повторно запускаються: для решти вимкнено означає вимкнено назавжди
  const AGAIN = /^(merlin|mvac|raptor|rvac|be4|be3u|j2|rl10|rl10b|vinci|rs25|svarog|svarogV|stryboh|strybohV|vulkan|zoria|rosa|veselka|komar|dzherelo|atom|atomM|polonyna)$/;
  const engMin = k => MINT[k] === undefined ? 1 : MINT[k], again = k => AGAIN.test(k);
  const ixOf = b => b.ix || Array.from({ length: b.n }, (_, i) => i), perB = b => b.solid ? 1 : Math.max(1, b.en || 1);
  function coreK(s, x) { if (!x || !x.n || !x.ec) return 1; let k = 0, m = 0; for (let i = 0; i < x.n; i++) if (!(x.dead || []).includes(i)) { m++; k += x.ec[i] === undefined ? 1 : x.ec[i]; } return m ? k / m : 0; }
  // Середня тяга двигунів одного бічного блока; 0 — порожній або вимкнений
  function sideK(b, j) { if (b.pj && b.pj[j] <= 0) return 0; if (!b.ec || b.solid) return 1; const n = perB(b); let k = 0; for (let i = 0; i < n; i++) { const v = b.ec[j * n + i]; k += v === undefined ? 1 : v; } return k / n; }
  const sidesK = b => b.ec || b.pj ? ixOf(b).reduce((a, j) => a + sideK(b, j), 0) : b.n;
  // Частка головної тяги для центрального блока. Поки працюють бічні, більшість ракет прибирає газ у центрі; у «сімки» й Titan — ні. air — центр запалюють уже в польоті (LVM3, Titan-3E)
  function baseK(s, x) { if (!x.b || x.ec) return 1; if (x.air) return x.b.prop / x.b.cap < .05 ? 1 : 0; return x.b.solid || x.full ? 1 : .55; }
  const LAYC = new WeakMap(); function layOf(x) { let L = LAYC.get(x.vis || x); if (L) return L; const v = (x.vis || []).find(q => q.k === 'eng' && !q.num), e = Parts.ENG[v && v.eng || x.eng]; L = v && !v.hid && e && x.n > 1 && typeof Model !== 'undefined' ? Model.layoutEng(x.n, e.d, Math.max((v.dia || x.dia) / 2, x.dia / 2), v.eng) : Array.from({ length: Math.max(1, x.n || 1) }, () => [0, 0, e ? e.d : 1]); LAYC.set(x.vis || x, L); return L; }
  // Момент від несиметричної тяги й зсунутого центра мас, Н·м, вектор
  function skew(s) {
    const x = cur(s); if (!x || x.pay || !(s.throttle > 0 || lit(x) || lit(x.b)) || !(x.ec || x.dead || x.b && (x.b.ec || x.b.pj || x.b.ix))) return null; const p = press(B[s.body], len(s.r) - B[s.body].R), b = x.b; let mx = 0, mz = 0, T = 0, cx = 0, cz = 0;
    if (x.prop > 0) { const L = layOf(x), live = x.n - (x.dead || []).length, t1 = eng(x, p, coreThr(s, x) * baseK(s, x)) / Math.max(1, live); for (let i = 0; i < x.n; i++) { if ((x.dead || []).includes(i)) continue; const t = t1 * (x.ec ? x.ec[i] === undefined ? 1 : x.ec[i] : 1), q = L[i] || [0, 0]; mx += t * q[0]; mz += t * q[1]; T += t; } }
    if (b) { const n0 = b.k0 || b.n, D = (x.dia + b.dia) / 2 + .15, M = mass(s); ixOf(b).forEach(j => { const a = j / n0 * 2 * Math.PI + (n0 > 2 ? Math.PI / n0 : 0), t = b.pj && b.pj[j] <= 0 || !b.pj && b.prop <= 0 ? 0 : eng(b, p, b.solid ? 1 : s.throttle) * sideK(b, j), m = (b.dry + (b.pj ? b.pj[j] : b.prop)) / M; mx += t * D * Math.cos(a); mz += t * D * Math.sin(a); T += t; cx += m * D * Math.cos(a); cz += m * D * Math.sin(a); }); }
    mx -= T * cx; mz -= T * cz; if (Math.hypot(mx, mz) < T * .004) return null; const d = s.nose; let X = cross(d, s.n); X = len(X) < 1e-3 ? unit(cross(d, [0, 1, 0])) : unit(X); return cross(add(mul(X, mx), cross(X, d), mz), d);
  }
  // Сопла відхиляються й гасять перекіс, доки вистачає кута. Далі ракету закручує
  function twist(s, n0, dt) {
    const M = skew(s), I = Math.max(1, inertia(s)), b = B[s.body]; s.trim = 0; if (!M && !s.om) return; const a = M ? len(M) / I : 0, au = M || burning(s) ? steerBy(s).all : 0; s.trim = a ? Math.min(9, a / Math.max(1e-6, au)) : 0; let w = s.om || [0, 0, 0];
    if (a > au) { w = add(w, unit(M), (a - au) * dt); if (once(s, 'skew') || s.t - (s.skT || -99) > 12) { s.skT = s.t; say(s, 'Тяга збоку завелика: сопла не втримують, ракету закручує', 'warn'); } } else { const lw = len(w), g = gas(s).rg > 0 ? .004 : 0, dw = (au - a + g + (s.q || 0) * 2e-6) * dt; w = lw <= dw ? null : mul(w, 1 - dw / lw); }
    s.om = w && len(w) > 1e-6 ? w : null; if (s.om) { s.nose = unit(rot(n0, unit(s.om), Math.min(1, len(s.om) * dt))); s.rw = 0; s.wx = null; }
  }
  function setEng(s, side, i, v) { const x = cur(s); if (!x) return; if (side) { const b = x.b; if (!b || b.solid) return; const N = perB(b) * (b.k0 || b.n); b.ec = b.ec || Array(N).fill(1); b.pj = b.pj || Array(b.k0 || b.n).fill(b.prop); b.ec[i] = v; } else { x.ec = x.ec || Array(x.n).fill(x.b && !x.air && !(x.b.solid || x.full) ? .55 : x.air && x.b ? 0 : 1); x.ec[i] = v; } }
  // Тяга до ваги на старті з вибраними двигунами
  const padTW = s => { const x = cur(s); if (!x) return 0; return (eng(x, 1, baseK(s, x) * coreK(s, x)) + (x.b ? eng(x.b, 1, 1) * sidesK(x.b) : 0)) / (mass(s) * G0); };
  function autoEng(s) { const x = cur(s); if (!x) return; if (x.ec) delete x.ec; if (x.b && x.b.ec) delete x.b.ec; }

  // ---- Чи розійдуться блоки ----
  // Плоска задача двох тіл на 4 с після розриву замків: осьове прискорення обох, штовхачі або порохові двигунці відводу, потік повітря під кутом, обертання. Повертає момент і силу удару або null.
  // Швидкості відводу — оцінка: 4 м/с для порохових прискорювачів, 2,5 м/с для штовхачів
  function clearSide(s, j) {
    const x = cur(s), b = x && x.b; if (!b) return null; const p = press(B[s.body], len(s.r) - B[s.body].R), n0 = b.k0 || b.n, pr = b.pj ? b.pj[j] : b.prop, mb = b.dry + pr, mc = Math.max(1, mass(s) - ixOf(b).reduce((a, k) => a + b.dry + (b.pj ? b.pj[k] : b.prop), 0)), pl = b.solid ? s.throttle > 0 || lit(b) ? 1 : 0 : s.throttle, on = s.phase === 'fly' && pl > 0 && !(b.cut && !b.solid) && pr > (b.solid ? b.cap * .004 : 0);
    const Tb = on ? eng(b, p, pl) * sideK(b, j) : 0, Tc = x.prop > 0 && coreThr(s, x) > 0 ? eng(x, p, coreThr(s, x) * baseK(s, x) * coreK(s, x)) : 0, u = sideAt(s, b, x.dia, j, n0).u, wv = s.wnd && wind(s, s.r), va = wv ? add(airspeed(s), wv, -1) : airspeed(s), sp = len(va), q = s.q || 0, ax = sp > 1 ? dot(va, s.nose) / sp : 1, vp = sp > 1 ? add(mul(va, 1 / sp), s.nose, -ax) : [0, 0, 0], sa = len(vp), lee = -dot(vp, u); // куди потік несе блок: плюс — назовні
    const Ab = Math.PI * b.dia * b.dia / 4, Ac = Math.PI * x.dia * x.dia / 4, Lr = span(s), Fn = (A, d, l) => q * (2 * A * sa + 1.1 * sa * sa * d * l), anb = Fn(Ab, b.dia, b.len) / mb, anc = Fn(Ac, x.dia, Lr) / mc, al = (anb - anc) * (sa > 1e-4 ? lee / sa : 0), Ib = mb * b.len * b.len / 12, tq = Fn(Ab, b.dia, b.len) * .12 * b.len * (sa > 1e-4 ? lee / sa : 0) / Ib;
    const ac = (Tc - q * .35 * Ac) / mc, ab = (Tb - q * .5 * Ab) / mb, push = (b.solid ? 4 : 2.5) / .4; let g = .15, vg = 0, z = 0, vz = 0, th = 0, w = s.om ? -dot(cross(s.om, s.nose), u) : 0, live = Tb; vg = w * b.len * .3;
    for (let t = 0; t < 4; t += .02) { vg += (al + (t < .4 ? push : 0)) * .02; w += tq * .02; g += vg * .02; th += w * .02; vz += (ab - ac) * .02; z += vz * .02; if (g > x.dia + 3) break;
      for (let k = 0; k <= 8; k++) { const l = (k / 8 - .5) * b.len, h = (b.y || 0) + b.len / 2 + z + l, d = g + th * l; if (h < 0 || h > Lr || d > -.02) continue; return { t, v: Math.abs(vg + w * l) + .12 * Math.abs(vz), h: h / Lr, live: live > 0, air: sa > .05 && q > 3000 }; } }
    // прискорювач, що ще тягне, обганяє ракету й іде перед нею: його факел б'є по баках
    if (live > 0 && z > b.len * .4) return { t: 1.2, v: 3, h: .6, live: true }; return null;
  }
  // Нижній ступінь: якщо він ще тягне, залишкова тяга наздоганяє верхній (так 2008 року загинув третій Falcon 1)
  function clearStage(s) { const x = cur(s); if (!x || x.pay || x.b) return null; const p = press(B[s.body], len(s.r) - B[s.body].R), T = x.prop > 0 && coreThr(s, x) > 0 ? eng(x, p, coreThr(s, x) * coreK(s, x)) : 0, up = Math.max(1, mass(s) - x.dry - x.prop), ml = x.dry + x.prop, dv = T * (x.solid ? 4 : .22) / ml, vs = 1.6 + clamp(4e4 / up, 0, 1.4); return dv > vs * 1.15 ? { t: .5, v: dv - vs, h: .1, live: true, st: 1 } : null; }
  function bump(s, h) { // наслідок удару
    if (h.v < .5) { say(s, 'Блок черкнув по борту. Обійшлося подряпиною', 'warn'); return; }
    const x = cur(s); if (h.v < 1.4 && x && !x.pay && x.n > 1 && h.h < .3) { const L = Array.from({ length: x.n }, (_, i) => i).filter(i => !(x.dead || []).includes(i)), i = L[Math.floor(Math.random() * L.length)]; x.vac *= (L.length - 1) / L.length; x.sl *= (L.length - 1) / L.length; x.dead = (x.dead || []).concat(i); say(s, 'Блок зачепив двигуни: один вимкнувся', 'warn', { fault: x.eng }); return; }
    s.cause = { eng: x && x.eng, si: s.si, n: 'Відділення', q: 0, sep: 1 }; crash(s, h.st ? 'Нижній ступінь ще тягнув і вдарив верхній' : h.live ? 'Прискорювач ще тягнув і пробив бак ракети' : h.air ? 'Потік повітря кинув блок на ракету' : 'Блок ударив ракету під час відділення');
  }
  function crash(s, m) { if (s.pay && s.pay.crew && s.pay.chute && !s.aborted) return rescue(s, m + '. Система порятунку відвела капсулу'); s.boom = 1; finish(s, m); }
  function rescue(s, m) { s.boom = s.r.slice(); const bP = s.stages.slice(s.si).reduce((a, z) => a + z.prop + (z.b ? z.b.prop * z.b.n : 0), 0), x = cur(s), bT = (x && x.vis || []).find(v => v.k === 'tank'); s.stages = s.stages.slice(0, 0); s.si = 0; s.hasFair = false; s.v = add(s.v, unit(s.r), 95); s.auto = false; s.throttle = 0; s.om = null; say(s, m, 'boom', { abort: 1, blast: 1, P: bP, f: bT ? bT.f : 'sol', h: -20 }); s.aborted = 1; s.nav = { do: 'land', st: 'entry' }; s.mode = 'nav'; }
  // Відчепити вибрані бічні блоки (js — номери). Решта летить далі
  function dropSide(s, js, quiet) {
    if (s.phase !== 'fly') return false; const x = cur(s), b = x && x.b; if (!b) return false; const all = ixOf(b), J = js ? all.filter(j => js.includes(j)) : all; if (!J.length) return false; const n0 = b.k0 || b.n, hits = s.ghost || s.hand ? [] : J.map(j => clearSide(s, j)).filter(Boolean), k = Object.assign({}, b, { b: null, reserve: 0, ix: null, pj: null, ec: null }); if (b.pj) k.prop = J.reduce((a, j) => a + b.pj[j], 0) / J.length;
    if (J.length === all.length) x.b = null; else { b.k0 = n0; b.ix = all.filter(j => !J.includes(j)); b.pj = b.pj || Array(n0).fill(b.prop); b.n = b.ix.length; b.prop = b.ix.reduce((a, j) => a + b.pj[j], 0) / b.n; }
    drop(s, k, J.length, J.length === all.length ? 'Бічні блоки відділено' : 'Бічний блок відділено', 'bsep', { js: J, n0, hit: hits.length ? 1 : 0, live: hits.some(h => h.live) ? 1 : 0 }); if (hits.length) { const h = hits.sort((a, c) => c.v - a.v)[0]; s.hitQ = Object.assign({ at: s.t + h.t }, h); } return true;
  }
  // Відділення відпрацьованого; повертає true, якщо щось відділено
  function separate(s, quiet) {
    if (s.phase !== 'fly') return false; const x = cur(s); if (!x) return false;
    if (x.b) return dropSide(s);
    if (s.si >= s.stages.length - 1 && !(s.pay && s.pay.mass)) return false;
    if (s.si >= s.stages.length - 1 && !(s.pay.crew || s.pay.count === undefined)) return false;
    const hs = s.ghost || s.hand || quiet !== 'hand' && (s.auto || s.nav) ? null : clearStage(s); if (hs) s.hitQ = Object.assign({ at: s.t + hs.t }, hs); s.om = null;
    s.si++; s.sepAt = s.t + (s.met < 900 ? 2 : .5); drop(s, x, 1, (x.pay ? 'Блок' : 'Ступінь') + ' відділено', 'sep'); s.r = add(s.r, s.nose, joint(s, x)); return true;
  }
  const spawned = [];
  // Відлік апарата йде від його нижнього зрізу. Нижня ступінь відпала — новий низ там, де верхня ступінь стояла на ній: вище на довжину ступеня, мінус сопло, сховане в перехіднику
  function joint(s, x) { if (x.pay || s.pay && s.pay.piggy && s.si >= s.stages.length) return 0; const y = s.stages[s.si], e = y && !y.pay && (y.vis || []).find(v => v.k === 'eng'), p = (x.vis || []).find(v => v.k === 'sep'); return Math.max(0, (x.len || 0) - (p && e ? Math.min(e.len, p.len * .96) : 0)); }
  // Де висить бічний блок: ті самі місця, що й у моделі
  function sideAt(s, x, dia, j, n) { const a = j / n * 2 * Math.PI + (n > 2 ? Math.PI / n : 0), d = s.nose; let X = cross(d, s.n); X = len(X) < 1e-3 ? unit(cross(d, [0, 1, 0])) : unit(X); const u = add(mul(X, Math.cos(a)), cross(X, d), Math.sin(a)); return { u, o: mul(u, (dia + x.dia) / 2 + .15) }; }
  function freeStage(s, x, mid) { const q = { kind: 'ship', up: 1, mid: mid ? 1 : 0, sno: s.stages.indexOf(x) + 1, padSite: s.padSite, site: s.site, towerX: 0, name: s.name, co: s.co, rsig: s.rsig, body: s.body, t: s.t, met: s.met, phase: 'fly', r: s.r.slice(), v: add(s.v, s.nose, -.9), n: s.n, nose: s.nose.slice(), stages: [Object.assign({}, x, { b: null, reserve: 0 })], si: 0, pay: null, fair: null, hasFair: false, copies: 1, sepAt: s.t, throttle: 0, angle: s.angle, cmd: s.angle, mode: 'manual', auto: false, nav: null, gload: 0, q: 0, maxQ: 0, heat: 0, wnd: null, soot: 0, events: [], seen: Object.assign({}, s.seen), target: s.target, ret: 'none', liftT: s.liftT, crew: 0 }; if (q.sno === 1 || mid) { const z = q.stages[0]; z.rg = 0; z.rgc = 1; if ((z.vis || []).some(v => v.pat === 'et')) q.tank = 1; } assign(q, { ret: 'none', fins: 0, padSite: s.padSite }); spawned.push(q); }
  function drop(s, x, n, m, kind, ex) {
    // Прогноз летить на копії: копія нічого не залишає у світі гри
    if (s.ghost || s.hand) return say(s, m, kind);
    const alt = len(s.r) - B[s.body].R, back = x.back && x.prop > 0 && s.body === 'earth' && alt < 200e3 && len(airspeed(s)) < 4500 && s.kind === 'ship', ctl = !back && kind === 'sep' && !s.nosp && !x.pay && s.kind === 'ship' && !s.up && s.body === 'earth' && alt > 100e3 && !!(cur(s) ? cur(s).pay : s.pay && s.pay.id) && x.vac > 0,
      // Відпрацьовані нижні ступені без посадки: ними не керують, але за падінням можна стежити
      mid = !back && !ctl && kind === 'sep' && !s.nosp && !x.pay && s.kind === 'ship' && !s.up && !s.exp && s.body === 'earth' && alt > 35e3 && x.vac > 0;
    say(s, m, kind, { js: ex && ex.js, n0: ex && ex.n0, hit: ex && ex.hit, live: ex && ex.live, n, ctl: ctl || mid, mid, sno: s.stages.indexOf(x) + 1, back: back || ctl || mid, up: kind === 'sep' ? joint(s, x) : 0, cd: kind === 'bsep' ? cur(s).dia : 0, st: { y: x.y || 0, dia: x.dia, len: x.len, vis: x.vis, eng: x.eng, n: x.en || x.n, solid: x.solid, land: x.land, shield: x.shield } });
    // Верхній ступінь після відходу корабля лишається керованим: його треба звести з орбіти
    if (ctl || mid) freeStage(s, x, mid);
    if (back && (x.back || x.back === undefined)) { const q = { kind: 'booster', fins: x.fins, padSite: s.padSite, towerX: 0, name: n > 1 ? 'Бічні блоки' : 'Перший ступінь', body: 'earth', t: s.t, met: s.met, phase: 'fly', r: s.r.slice(), v: add(s.v, s.nose, -4), n: s.n, nose: s.nose.slice(), stages: [Object.assign({}, x, { land: true, reserve: 0 })], si: 0, pay: null, fair: null, hasFair: false, copies: n, value: x.cost * n, sepAt: s.t + 3, throttle: 0, angle: s.angle, cmd: s.cmd, mode: 'manual', auto: true, nav: null, gload: 0, q: 0, maxQ: 0, heat: 0, wnd: s.wnd, soot: s.soot0 || 0, blk: s.blk && s.blk[n > 1 ? 'side' : 'core'], events: [], seen: {}, bs: 'coast', target: 0, ret: s.ret, sideN: kind === 'bsep' ? n : 0 }; assign(q, { ret: s.ret, fins: x.fins, padSite: s.padSite }); if (kind === 'bsep') { const y = sideAt(s, x, cur(s).dia, ex ? ex.js[0] : 0, ex ? ex.n0 : n); q.r = add(add(q.r, y.o), s.nose, x.y || 0); q.v = add(q.v, y.u, 3); } spawned.push(q); }
  }
  const takeSpawned = () => spawned.splice(0);
  // Зміщення точки посадки від старту: вежа біля столу, майданчик за 900 м
  const siteOff = (u, e, n) => { const up = u, E = unit(cross([0, 1, 0], up)), N = cross(up, E); return unit(add(add(up, E, e / B.earth.R), N, n / B.earth.R)); };
  const seaAt = u => hooks.water(Math.asin(clamp(u[1], -1, 1)) / DEG, Math.atan2(-u[2], u[0]) / DEG) > .5;
  function assign(s, x) { // куди сідати ступеню
    s.tgt = null; if (x.ret === 'tower' && x.fins) { s.how = 'tower'; s.tgt1 = siteOff(x.padSite, -s.towerX, 0); { let w = null; for (const D of [1600, 3000]) for (let i = 0; i < 8 && !w; i++) { const a = i * Math.PI / 4, u = siteOff(x.padSite, Math.cos(a) * D, Math.sin(a) * D); if (seaAt(u)) w = u; } s.tgt0 = w || siteOff(x.padSite, 700, 700); } s.tgt = s.tgt0; s.hold = 34; } else if (x.ret === 'pad' || x.ret === 'tower') { s.how = 'pad'; s.tgt = siteOff(x.padSite, -900, 260); } else s.how = 'sea';
    if (s.how !== 'sea') { const p = backPlan(s), y = cur(s), ve = y.isp * G0, can = ve * Math.log(mass(s) / Math.max(1, mass(s) - y.prop)); if (p && p.d * 1.15 + 1250 < can) { s.bs = 'back'; return; } s.how = 'sea'; s.hold = 0; s.tgt = null; s.far = 1; s.bs = 'coast'; }
    const c = JSON.parse(JSON.stringify(s)); c.ghost = 1; c.events = []; for (let i = 0; i < 1500 && c.phase === 'fly' && len(c.r) - B.earth.R > 300; i++) advance(c, 1); // Решітчасті стерна гасять бічну швидкість: ціль трохи ближче, щоб підходити майже прямовисно
    { let p = unit(c.r); const w = airspeed(s), q = unit(add(w, p, -dot(w, p))); if (s.fins) p = unit(add(p, q, -2500 / B.earth.R)); s.tgt = spaceToFixed(B.earth, p, c.t); }
  }
  // Аварія: апарат розлітається, і ще якийсь час видно, як горить пальне й падають уламки
  function finish(s, m, plain) { if (!plain && !s.ghost && !s.bk && s.phase === 'fly' && s.nose && s.body !== 'sun') return blast(s, m); done(s, m); }
  function done(s, m) { s.phase = 'end'; s.throttle = 0; s.auto = false; s.nav = null; say(s, m, 'bad'); }
  // Чи під апаратом вода: перевіряє карта Землі, якщо вона завантажена
  function Sim_water(a, up, t) { const f = spaceToFixed(B.earth, up, t); return hooks.water(Math.asin(clamp(f[1], -1, 1)) / DEG, Math.atan2(-f[2], f[0]) / DEG) > .5; }
  const hooks = { water: () => 1, height: () => 8 };
  function touchdown(s, sp) {
    // Під парашутом вітер лише зносить капсулу вбік: удар визначає швидкість зниження
    if ((s.chute || s.cut) && s.r) { const va = airspeed(s), vk = -dot(va, unit(s.r)), hz = Math.sqrt(Math.max(0, dot(va, va) - vk * vk)); if (hz < 25) sp = Math.min(sp, Math.max(1, vk)); }
    const b = B[s.body], x = cur(s), legs = (x && x.land) || (s.pay && s.pay.legs && s.si >= s.stages.length), chuteOk = (s.chute || s.cut) && sp < 11;
    if (s.glide && s.pay && s.pay.wings) { const va = airspeed(s), sk = -dot(va, unit(s.r)), hv = Math.sqrt(Math.max(0, dot(va, va) - sk * sk)); if (sk < 5 && hv < 135 && s.gear) { s.roll = hv; s.vt = Math.round(hv); s.vl = Math.round(Math.max(.3, sk) * 10) / 10; s.site = spaceToFixed(b, unit(s.r), s.t); s.q = s.heat = 0; say(s, `Дотик! ${s.vt} м/с, гальмівний парашут`, 'good'); return; } sp = Math.max(sp, sk); }
    if (sp > Math.max(chuteOk ? 11 : s.kind === 'booster' ? 9 : 6, s.pay && s.pay.vt && s.si >= s.stages.length - 1 ? s.pay.vt : 0)) return finish(s, 'Удар об поверхню: ' + (sp > 1000 ? (sp / 1000).toFixed(1) + ' км/с' : Math.round(sp) + ' м/с'));
    if (s.kind === 'booster' && s.how === 'wet') return finish(s, sp < 14 ? 'М’яка посадка у воду: ступінь перекинувся й затонув. Вежа ціла' : 'Удар об воду: ступінь розбився. Вежа ціла');
    let off = null; if (s.kind === 'booster' && s.tgt) { const T = siteFrame(b, s.tgt, s.t), e = add(mul(unit(s.r), b.R), T.r, -1); off = [dot(e, T.east), dot(e, T.south)]; const lim = s.how === 'tower' ? [14, 14] : s.how === 'pad' ? [45, 45] : [27, 45]; const miss = Math.abs(off[0]) > lim[0] || Math.abs(off[1]) > lim[1]; if (miss && s.how === 'tower') return finish(s, 'Повз вежу на ' + Math.round(Math.hypot(...off)) + ' м: руки не впіймали'); if (miss && Sim_water(s.tgt, unit(s.r), s.t)) return finish(s, 'Повз платформу на ' + Math.round(Math.hypot(...off)) + ' м, ступінь у воді'); s.off = off; }
    if (s.kind === 'ship' && s.mis && s.mis.ld === 2 && s.nav) return finish(s, 'Опора стала на камінь: апарат перекинувся');
    if (!legs && s.how !== 'tower' && s.kind) return finish(s, 'Торкнулися м’яко, але без опор апарат перекинувся');
    s.phase = 'landed'; (s.landed = s.landed || {})[s.body] = 1; s.throttle = 0; s.auto = false; s.nav = null; s.site = spaceToFixed(b, unit(s.r), s.t); s.nose = unit(s.r); s.angle = s.cmd = 90;
    say(s, s.kind === 'booster' ? s.name + (s.how === 'tower' ? ': вежа впіймала!' : ': посадка' + (s.how === 'pad' ? ' на майданчик!' : ' на платформу!')) : (s.vl = Math.round(sp * 10) / 10, 'Посадка! ') + b.name + ', ' + sp.toFixed(1) + ' м/с', 'good', { land: b.id });
  }

  // Пробіг смугою: колеса, гальмівний парашут, ніс опускається, коли швидкість падає
  function rollout(s, dt) {
    const b = B[s.body], u = unit(s.r), F = siteFrame(b, spaceToFixed(b, u, s.t), s.t); let h = s.rwh; if (!h) { const va = airspeed(s), q = add(va, u, -dot(va, u)); h = s.rwh = spaceToFixed(b, unit(q), s.t); s.rw0 = spaceToFixed(b, u, s.t); } let d = fixedToSpace(b, h, s.t + dt); const v0 = s.roll, par = v0 > 25 ? .5 * 1.2 * v0 * v0 * 75 / mass(s) : 0, a = Math.min(4, 1.1 + par + (v0 < 70 ? 1.2 : 0)), v1 = Math.max(0, v0 - a * dt); s.roll = v1; s.dch = v0 > 25 && v0 < 92 ? 1 : 0;
    const u1 = fixedToSpace(b, spaceToFixed(b, u, s.t), s.t + dt); d = unit(add(d, u1, -dot(d, u1))); s.r = mul(unit(add(mul(u1, b.R), d, (v0 + v1) / 2 * dt)), b.R + .02); s.v = add(airVel(b, s.r), d, v1); s.pit = Math.max(0, Math.min(s.pit === undefined ? .13 : s.pit, .13 * clamp((v0 - 62) / 25, 0, 1))); s.nose = unit(add(mul(d, Math.cos(s.pit)), unit(s.r), Math.sin(s.pit))); s.angle = s.cmd = angleOf(s, s.nose); s.t += dt; s.met += dt; s.gload = a / G0; s.q = s.heat = s.bend = 0;
    if (v1 <= .3) { s.roll = 0; s.phase = 'landed'; s.rwy = 1; s.dch = 0; (s.landed = s.landed || {})[s.body] = 1; s.throttle = 0; s.auto = false; s.nav = null; s.site = spaceToFixed(b, unit(s.r), s.t); s.nose = d; s.angle = s.cmd = 0; say(s, `Посадка! ${b.name}: торкання ${s.vt} м/с, зниження ${s.vl.toFixed(1)} м/с`, 'good', { land: b.id }); }
  }

  // ---- Автопілоти ----
  // Кут над горизонтом залежно від висоти, км: крива за даними польоту «Сатурн-5» «Аполлон-11»
  const PITCH = [[0, 90], [.4, 90], [2, 82], [4, 75], [7.8, 64], [13.6, 52], [20, 44], [30, 35], [44, 28], [66, 22]];
  // Слабким верхнім ступеням потрібна крутіша дуга
  function loft(s) { if (s.kq) return s.kq; const n = s.stages[1]; let k = 1; if (n) { let m = s.pay ? s.pay.mass : 0; for (const x of s.stages.slice(1)) m += x.dry + x.prop; const q = n.vac / m / G0; k = q < .5 && s.twr0 < 1.3 ? .82 : q < .7 ? .9 : q < 1 ? .95 : 1; } return s.kq = clamp(Math.min(k, .8 + ((s.twr0 || 1.4) - 1.12) * 4), .75, 1) * (1 + clamp(((s.twr0 || 1.4) - 1.6) * .3, 0, .15)); }
  // Виведення: програма кута в атмосфері, далі термінальне наведення
  // Тверду шашку не вимкнути, тож зайву швидкість спалюють боком: ніс відводять від курсу в один бік, потім у другий. Так справді роблять на твердопаливних ступенях
  const vh0 = s => { const v = dot(s.v, unit(s.r)); return Math.sqrt(Math.max(0, dot(s.v, s.v) - v * v)); };
  function yawing(s) {
    const x = cur(s); s.yaw = 0; if (!s.auto || !x || !x.solid || !lit(x) || s.q > 400 || s.mode !== 'manual') return; const b = B[s.body], vr = dot(s.v, unit(s.r)), vgo = Math.sqrt(b.mu / (s.slk ? len(s.r) : b.R + s.target * 1000)) - Math.sqrt(Math.max(0, dot(s.v, s.v) - vr * vr)), m = mass(s), dv = x.isp * G0 * Math.log(m / Math.max(1, m - x.prop)), k = Math.max(0, vgo) / Math.max(1, dv * Math.max(.3, Math.cos(s.cmd * DEG))); if (k >= 1 || dv < 15) return;
    const w = Math.min(80 * DEG, Math.acos(k)), vy = dot(s.v, s.n); s.ysg = s.ysg || 1; if (s.ysg * vy > dv * Math.sin(w) * .97) s.ysg = -s.ysg; s.yaw = s.ysg * w;
  }
  function guide(s) { guide0(s); yawing(s); const q = s.mis; if (!q || !q.gnc || !s.auto || s.met < q.gnc || s.throttle <= 0) return; if (q.t0 === undefined) { q.t0 = s.met; q.sg = 1; q.fx = Math.random() < .5 ? 9 : 1e9; say(s, 'Датчик кута бреше: автопілот веде не туди. Беріть керування!', 'warn', { gnc: 1 }); }
    const d = s.met - q.t0; if (d > q.fx) { q.gnc = 0; say(s, 'Запасний датчик узяв керування на себе. Летимо далі', 'good'); return; } const e = Math.min(70, d * 2.4); s.cmd = clamp(s.cmd - e, -60, 90); if (e > 52) { q.gnc = 0; const at = s.stages[s.si]; if (s.pay && s.pay.crew && s.pay.chute) { s.fails = s.fails || []; s.fails.push({ si: s.si, at: 0, kind: 'hard', q: 'gnc' }); if (at) at.prop = Math.min(at.prop, at.cap * .999); } else { s.boom = 1; finish(s, 'Ракета збилася з курсу, і система безпеки її підірвала'); } } }
  function guide0(s) {
    const b = B[s.body], rm = len(s.r), alt = rm - b.R, f = frame(s), goal = b.R + s.target * 1000, x = cur(s), g = b.mu / (rm * rm), A = b.atm && !(b.id === 'mars' && s.si); // повітря Марса для важкого корабля майже не існує: злітаємо, як із Місяця
    s.mode = 'manual'; if (!x) { s.auto = false; return; }
    if (s.np && s.met > 8) { const h = unit(cross(s.np, f.up)), wn = dot(s.v, s.np), pn = dot(s.r, s.np); s.n = unit(add(s.np, h, clamp((wn + pn / 90) / 900, -.2, .2))); }
    const vr = dot(s.v, f.up), dense = A && (alt < Math.min(b.atm.top * .33, 9 * b.atm.H) && s.si === 0 || s.q > 1500), m = mass(s), p = press(b, alt), aT = Math.max(.01, full(s, alt) / m), h0 = s.target * 1000, lim = A ? 40 : clamp(Math.sqrt(b.mu / goal) / (.8 * Math.sqrt(2 * h0 / g)), 2.2 * g, 40);
    { const R = s.stages.slice(s.si + 1).filter(z => !z.pay), n = R[0], o = orbit(s); if (R.length === 1 && n.solid && !x.solid && !x.b && s.si && alt > 9e4 && o.closed && o.ap > h0 * .97) { // далі лише твердий блок: рідинний ступінь спиняють, щойно решту швидкості в апогеї додасть шашка
        const m1 = m - x.prop - x.dry, ra = o.ap + b.R, va = rm * vh0(s) / ra; if (Math.sqrt(b.mu / ra) - va < n.isp * G0 * Math.log(m1 / Math.max(1, m1 - n.prop)) * .97) { s.slk = 1; separate(s); return; } } }
    if (s.slk && x.solid && !x.pay) { // пасивний політ до апогею, запалювання з випередженням на пів горіння
      const vh = vh0(s), o = orbit(s), tb = x.prop / (x.vac / (x.isp * G0)), ta = vr / Math.max(.5, b.mu / (rm * rm) - vh * vh / rm); s.cmd = lit(x) ? clamp(-vr / 12, -25, 25) : 0;
      if (!x.lit) s.throttle = s.t >= s.sepAt && ta < tb * .5 && s.mode === 'manual' ? 1 : 0; else if (x.prop <= 0) { s.throttle = 0; s.auto = false; s.yaw = 0; s.mode = 'pro'; say(s, 'Автопілот: двигун вимкнено'); } return; }
    if (dense) {
      const pro = progradeAngle(s), hs = b.atm.H / 7600; let a = 90 - (90 - tab(PITCH, Math.max(0, alt) / hs / 1000, 1)) * (s.kp || loft(s)); if (s.q > 3000) a = clamp(a, pro - 4, pro + 4);
      if (len(airspeed(s)) < 50) a = 90; s.cmd = a; const pw = x.b ? (x.b.vac * x.b.n + x.vac * .55) / m : x.vac / m; s.throttle = clamp(lim / pw, .3, 1); return;
    }
    if (b.atm && s.si === 0 && s.kind === 'ship') { // Ступінь, що невдовзі відділиться, і далі йде гравітаційним розворотом: ніс майже за курсом
      const ve = x.isp * G0, dS = ve * Math.log(m / Math.max(1, m - Math.max(0, x.prop - (x.reserve || 0)))); if (s.gt === undefined && !x.b) s.gt = !!s.stages[1] && Math.max(0, x.prop - (x.reserve || 0)) / (x.vac / ve) < 50 ? 1 : 0;
      if (s.gt || x.b) { const pw = x.b ? (x.b.vac * x.b.n + x.vac * .55) / m : x.vac / m; s.cmd = Math.max(5, progradeAngle(s) - 5 - clamp((orbit(s).ap - h0 * .75) / 6000, 0, 14)); s.throttle = clamp(lim / pw, .3, 1); return; }
    }
    const vh = Math.sqrt(Math.max(0, dot(s.v, s.v) - vr * vr)), vgo = Math.sqrt(b.mu / goal) - vh, tR = A && s.si ? 1.9 * Math.max(0, goal - rm) / (Math.max(0, vr) + 350) : 0, k = clamp(Math.min(lim, A ? Math.max(4, vgo / 12) : lim, tR > 5 ? Math.max(vgo / tR, 5) : lim) / aT, .0002, 1);
    if (vgo < Math.min(.5, .002 * Math.sqrt(b.mu / goal)) && alt > s.target * 700) { s.throttle = 0; s.auto = false; s.mode = 'pro'; say(s, 'Автопілот: двигун вимкнено'); if (s.then) { startNav(s, { do: 'raise', rT: b.R + s.then * 1000 }); say(s, 'Підіймаємо орбіту до ' + s.then + ' км'); s.then = 0; } return; }
    s.throttle = Math.max(.002 * k, k * clamp(vgo / (aT * k) / 1.2, .0, 1)); if (x.solid && x.lit && x.prop <= 0 && vgo < 60 && !s.stages.slice(s.si + 1).some(z => !z.pay)) { s.throttle = 0; s.auto = false; s.mode = 'pro'; say(s, 'Автопілот: двигун вимкнено'); return; }
    if (!A && alt < (b.atm ? 1500 : Math.min(400, b.R * .02)) && s.met - (s.liftAt || 0) < 60) { s.cmd = 90; return; }
    // Час до набору швидкості з урахуванням решти ступенів
    let left = Math.max(1, vgo / Math.max(.2, Math.cos(s.yaw || 0))), tgo = 0, mm = m;
    for (let i = s.si; i < s.stages.length; i++) { const y = s.stages[i], ve = y.isp * G0, use = Math.max(0, y.prop - (y.reserve || 0)), dv = ve * Math.log(mm / Math.max(1, mm - use)), th = Math.min(y.vac, (A ? aT * k * 1.03 : lim * .97) * mm), d = Math.min(left, dv); tgo += mm * ve / th * (1 - Math.exp(-d / ve)); left -= d; mm -= y.prop + y.dry; if (left <= 0) break; }
    tgo = Math.max(1, tgo); if (tgo < 5) return;
    const need = 6 * (goal - rm) / (tgo * tgo) - 4 * vr / tgo + g - vh * vh / rm;
    s.cmd = Math.asin(clamp(need / (aT * k), -.4, A ? .85 : .97)) / DEG;
  }
  // Порада пілотові: кут і тяга, які зараз тримав би автопілот
  function advice(s) { const c = Object.assign({}, s, { events: [], auto: true, hand: 1, nose: s.nose.slice(), then: 0 }); if (s.kind === 'booster') { boosterGuide(c, .3); s.bs = c.bs; s.tb = c.tb; s.vm = c.vm; if (c.nose !== s.nose) c.cmd = angleOf(s, c.bs === 'coast' ? unit(mul(airspeed(s), -1)) : c.nose); } else { guide(c); s.gt = c.gt; } return { cmd: c.cmd, thr: c.throttle, done: !c.auto, bs: c.bs }; }
  // Кінцева посадка: гальмування проти швидкості так, щоб зупинитися біля поверхні
  function landBurn(s, alt, dt) { const n0 = s.nose; landAim(s, alt); if (s.hand || !dt) return; const to = s.nose; s.nose = n0; slew(s, to, s.kind === 'booster' ? 7 : 10, dt); }
  function landAim(s, alt) {
    const b = B[s.body], g = b.g, va = airspeed(s), up = unit(s.r), sp = len(va), vd = -dot(va, up), vh = len(add(va, up, vd)), m = mass(s), aM = full(s, alt) / m, use = Math.min(aM * .82, Math.max(s.kind === 'booster' ? 30 : 28, g * 2.2)), h = Math.max(0, alt - (s.hold || 0) - (s.kind === 'booster' ? 1 : 4)), lat = lateral(s, h, vd);
    if (g < .07 && s.kind === 'ship') { // крихітна гравітація: ведемо апарат на двигунах орієнтації
      const gap = add(mul(va, -1), up, -Math.min(6, Math.sqrt(.12 * h) + .25)), q = len(gap); s.nose = q > .02 ? unit(gap) : up; s.throttle = aM > 0 ? clamp(q / (aM * .05) * .5, 0, 1) : 0; return;
    }
    if (lat && h > 260 && sp > 40) { const w = s.steerA; s.nose = unit(add(mul(va, -Math.max(12, use) / sp), w && s.bs === 'burn' ? mul(w, Math.min(1, 7 / Math.max(.01, len(w)))) : [0, 0, 0])); }
    else if (lat && lat.d < h * 1.5 + 90) { // гасимо зсув і бічну швидкість водночас, щоб торкнутися рівно
      const vH = add(va, up, vd), T = Math.max(2.2, 1.9 * h / Math.max(4, vd)); let q = add(mul(lat.e, 6 / (T * T)), vH, -4 / T); const m1 = len(q), mx = h > 60 ? 7 : .6 + h * .07; if (m1 > mx) q = mul(q, mx / m1);
      s.nose = unit(add(mul(up, Math.max(9.8, Math.min(use, vd * vd / (2 * h + 1) + g))), q)); }
    else s.nose = vh > .8 && sp > 3 ? unit(add(mul(va, -1), up, Math.max(1, sp * .06))) : up;
    if (aM <= g * 1.02) { s.throttle = alt < 3000 && aM > 0 ? 1 : 0; return; }
    const kN = Math.max(.02, (use - g) * .8), cs = sp > 1 ? clamp(vd / sp, .05, 1) : 1, v9 = Math.sqrt(2 * kN * h / cs) + .7, vT = lat && lat.d < 400 && h < 220 && lat.d > 5 ? Math.min(v9, Math.max(1.2, h / (lat.d / 5.5))) : v9;
    // Коли вмикати двигун: прогноз гальмування з урахуванням опору повітря
    if (s.bs !== 'burn') { if (vd > 0 && (s.kind !== 'booster' || alt < 13000) && stopHeight(s, b, alt - vd * .4, sp, vd / sp, m, g + kN) < 25 + sp * (s.kind === 'ship' ? .3 : .12)) s.bs = 'burn'; else { s.throttle = 0; return; } }
    if (s.kind === 'booster' && s.bs === 'burn' && h > 1500 && sp < vT * .7) { s.bs = 'fall'; s.throttle = 0; return; }
    if (s.kind === 'booster' && vd > 8 && (h > 45 && vd > 30 || sp > v9 * 1.03) && !(h < 260 && lat && lat.d > Math.max(12, h * .25) && sp < 90)) { // стала тяга, за якої швидкість згасне саме біля поверхні
      let lo = g, hi = aM; for (let i = 0; i < 9; i++) { const q = (lo + hi) / 2; if (stopHeight(s, b, h, sp, vd / sp, m, q) < 1) lo = q; else hi = q; } s.throttle = clamp(hi / aM, .03, 1); return; }
    const vv = sp > 3 && vd > 0 ? sp : vd, acc = g * cs + (vT > 1.6 && vv > vT * .6 ? kN : 0) + clamp((vv - vT) * 1.6, -g - kN, 60);
    s.throttle = clamp(acc / (sp > 3 ? 1 : Math.max(.3, dot(s.nose, up))) / aM, 0, 1);
  }
  function stopHeight(s, b, h, v, c, m, a) {
    const x = cur(s), dia = Math.max(x ? x.dia : 0, s.pay && s.pay.shield ? s.pay.sd || 4.2 : 1.5), CA = 1.25 * Math.PI * dia * dia / 4 * .8 + (s.chute ? s.pay.chute : 0);
    let w = v * c, x2 = Math.sqrt(Math.max(0, v * v - w * w)); const r0 = b.R + h, g = b.mu / r0 ** 2;
    for (let i = 0; i < 900 && v > 1 && h > -50; i++) { const dt = Math.max(.1, Math.min(1, v / a / 25)), d = (a + .5 * rho(b, h) * v * v * CA / m) / v * dt; w += (g - x2 * x2 / r0) * dt - w * d; x2 -= x2 * d; v = Math.hypot(w, x2); h -= w * dt; if (w < 0) break; } return h;
  }
  // Куди ступінь упаде без кермування: той самий політ наперед, грубішим кроком
  function foresee(s) { const c = Object.assign({}, s, { ghost: 1, events: [], seen: {}, tgt: null, steerA: null, hold: 0, nose: s.nose.slice(), stages: [Object.assign({}, cur(s))] }); let i = 0; while (c.phase === 'fly' && i++ < 400 && len(c.r) - B.earth.R > 30) advance(c, .5); return { u: spaceToFixed(B.earth, unit(c.r), c.t), T: c.t - s.t }; }
  // Горизонтальний промах відносно точки посадки
  function lateral(s, h, vd) { if (!s.tgt || s.kind !== 'booster') return null; const T = siteFrame(B.earth, s.tgt, s.t), up = T.up, d = add(T.r, s.r, -1), e = add(d, up, -dot(d, up)); return { e, d: len(e) }; }
  function backPlan(s) { const mu = B.earth.mu; let best = null; for (let T = 180; T <= 620; T += 12) { const g = siteFrame(B.earth, s.tgt, s.t + T), l = lambert(s.r, mul(g.up, B.earth.R + 2000), T, mu, unit(cross(s.r, g.r))); if (!l) continue; const d = len(add(l.v1, s.v, -1)); if (!best || d < best.d) best = { d, T }; } return best; }
  // Повернення до старту: швидкість за Ламбертом так, щоб балістична дуга впала біля цілі
  function boostback(s, dt) {
    if (s.t < s.sepAt) { s.throttle = 0; return; } const mu = B.earth.mu, x = cur(s);
    if (!s.tb) { const best = backPlan(s); if (!best) { s.bs = 'coast'; return; } s.tb = s.t + best.T; }
    const g = siteFrame(B.earth, s.tgt, s.tb), l = lambert(s.r, mul(g.up, B.earth.R + 2000), s.tb - s.t, mu, unit(cross(s.r, g.r))); if (!l) { s.bs = 'coast'; return; } const vg = add(l.v1, s.v, -1), m = len(vg), k = mass(s) * (1 - Math.exp(-1050 / (x.isp * G0)));
    const off = slew(s, unit(vg), 12, dt); s.throttle = off < 20 ? clamp(m / Math.max(.05, x.vac / mass(s)) / 1.2, .02, Math.min(1, 38 / (x.vac / mass(s)))) : 0; if (m < (s.hand ? 9 : 2.5) || s.hand && dot(s.v, s.r) < 0 && len(s.r) - B.earth.R < 72e3 || x.prop < k || (s.vm !== undefined && m > s.vm + 40)) { s.bs = 'coast'; s.throttle = 0; say(s, s.name + ': повертаємось до старту'); } if (s.throttle > 0) s.vm = Math.min(s.vm === undefined ? m : s.vm, m);
  }
  const divert = s => { s.how = 'wet'; s.hold = 0; if (s.tgt0) s.tgt = s.tgt0; };
  function boosterGuide(s, dt) {
    const alt = len(s.r) - B.earth.R, va = airspeed(s), sp = len(va), up = unit(s.r), vd = -dot(va, up);
    if (s.bs === 'back') return boostback(s, dt); if (s.t < s.sepAt) { s.throttle = 0; return; }
    // Імпульс повернення цілиться повз вежу, у бік моря. Лише після перевірки ступінь отримує дозвіл летіти до «рук»
    if (s.how === 'tower' && s.tgt1 && !s.goC && vd > 0) { s.goC = 1; const q = s.mis || {}, w = q.ct || (q.rl ? 'не всі двигуни готові' : q.bad ? 'вежу пошкоджено' : ''); if (w) { divert(s); say(s, s.name + ': ловити не будемо, ' + w + '. Сідаємо у воду', 'warn', { nogo: 1 }); } else { s.tgt = s.tgt1; say(s, s.name + ': вежа й ступінь справні, дозвіл на ловлю є', 'note', { goc: 1 }); } }
    const m = mass(s), x = cur(s);
    if (s.bs === 'entry') { s.nose = unit(mul(va, -1)); s.throttle = clamp(32 / (x.vac / m), 0, 1); const keep = m * (1 - Math.exp(-820 / (x.isp * G0))); if (sp < 1500 || x.prop < keep || alt < 25000) { s.bs = 'fall'; s.throttle = 0; } return; }
    if (s.bs === 'coast') { slew(s, vd > 0 ? unit(mul(va, -1)) : unit(add(mul(va, -1), up, dot(va, up))), 6, .05); s.throttle = 0; if (vd > 0 && alt < 57000) { if (sp > 1350) { s.bs = 'entry'; say(s, s.name + ': гальмування перед атмосферою'); } else s.bs = 'fall'; } return; }
    if (once(s, 'lb') && 0) return; const was = s.bs; landBurn(s, alt, dt); if (was !== 'burn' && s.bs === 'burn') { say(s, s.name + ': посадковий імпульс'); if (s.mis && s.mis.rl && !s.ghost) { s.mis.rl = 0; x.vac *= .72; x.sl *= .72; say(s, s.name + ': один двигун не запустився!', 'warn'); } }
  }

  // ---- Поворот у просторі ----
  // Без тяги ракету повертають маленькі газові двигунці. Їхній запас скінченний: щоб почати й спинити обертання, треба щоразу викинути газ
  const RIM = 5 * DEG, capsule = s => !!(s.pay && (s.pay.crew || s.pay.shield) && (!cur(s) || cur(s).pay || s.si >= s.stages.length - 1 && !s.stages[s.si].isp));
  // Де на ступені стоять двигунці повороту: null — їх немає (нижній одноразовий ступінь керується соплами й одразу падає)
  function rcsAt(s, i = s.si) { const x = s.stages[i]; if (!x || x.pay) return null; const id = s.kind === 'booster' ? 0 : s.up ? (s.sno || 1) - 1 : i, real = s.stages.filter(z => !z.pay).length; if (s.kind === 'booster' || x.back) return 'top'; if (s.pay && s.pay.piggy) return null; if (x.shield && (id || real === 1)) return 'both'; if (id) return x.land || x.fins ? 'both' : 'aft'; return real === 1 && !s.up || x.land ? 'both' : null; }
  // Колодки гравця: момент — тяга на плече до центра мас, тож біля центра вони майже не повертають
  function rcsArm(s) { const x = cur(s); if (!extra(x)) return 0; let y = 0, m = 0, k = 0; for (const z of s.stages.slice(s.si)) { if (z.pay) { const w = z.dry + z.prop; m += w; k += w * (y + 2); continue; } const w = z.dry + z.prop; m += w; k += w * (y + z.len / 2); if (z.b) { const wb = (z.b.dry + z.b.prop) * z.b.n; m += wb; k += wb * (y + z.b.len / 2); } y += z.len; } if (s.pay && s.pay.mass) { m += s.pay.mass; k += s.pay.mass * (y + 2); } const cg = k / Math.max(1, m); let t = 0; for (const v of x.vis) if (v.k === 'rcs' && v.id !== 'avio') t += 800 * (v.id === 'rcsL' ? 5 : 1) * Math.abs(v.y - cg); return t; }
  const extra = x => (x && x.vis || []).reduce((a, v) => v.k === 'rcs' && v.id !== 'avio' ? a + (v.id === 'rcsL' ? 5 : 1) : a, 0); // докладені гравцем колодки
  const NOGAS = /^(sput1|prospero|hubble)$/;
  function gas(s) { const h = cur(s) || s; if (s.exp || s.xl) { h.rgc = h.rg = 900; return h; } if (h.rg === undefined && (cur(s) && !cur(s).pay ? !rcsAt(s) && !(s.pay && s.pay.piggy) && !extra(cur(s)) : s.pay && NOGAS.test(s.pay.id))) { const p = s.pay; if (cur(s) && p && p.id && !NOGAS.test(p.id) && !s.hasFair && !s.up && s.kind === 'ship' && s.phase === 'fly') { h.rgc = h.rg = clamp((p.total || p.mass || 500) * .02, 5, 400); return h; } if (s.phase !== 'fly' || s.hasFair) return { rg: 0, rgc: 1 }; h.rg = 0; h.rgc = 1; } if (h.rg === undefined && extra(cur(s))) { h.rgc = h.rg = (rcsAt(s) ? clamp(h.dry * .025, 5, 800) : 0) + 60 * extra(cur(s)) + (h.gasX || 0); return h; } if (h.rg === undefined) { const cap = cur(s) ? cur(s).pay ? cur(s).dry * .02 : h.dry * .025 : (s.pay ? s.pay.mass : 500) * .02; h.rgc = h.rg = clamp(cap, 5, 800); } return h; }
  const rcsIsp = s => cur(s) && !cur(s).pay ? 70 : 230, span = s => Math.max(3, s.stages.slice(s.si).reduce((q, y) => q + y.len, 0) + (s.hasFair ? s.fair.len : s.pay && s.pay.id ? s.pay.len || 3 : 0));
  const inertia = s => { const L = span(s), r = (cur(s) ? cur(s).dia : 3) / 2; return mass(s) * (L * L / 12 + r * r / 4); };
  const wheels = s => !!(s.pay && !s.pay.crew && (s.pay.id === 'hubble' || (s.pay.mods || []).includes('mGyr') || (s.stages[s.si] || {}).pay)); // гіродини: повільно, зате без газу
  const vaned = s => s.q > 500 && (s.kind === 'booster' || s.pay && s.pay.wings || cur(s) && cur(s).shield), firm = s => burning(s) || vaned(s);
  function spend(s, w) { if (s.hand || s.ghost || firm(s)) return true; const h = gas(s), kg = inertia(s) * w * DEG / (span(s) * .45 * rcsIsp(s) * G0); if (kg < 1e-6) return true; if (h.rg <= 0) return false; h.rg = Math.max(0, h.rg - (s.nav || s.auto ? Math.min(kg * .25, h.rg * .03) : kg)); s.jet = s.t; if (h.rg <= 0 && s.kind === 'ship') say(s, 'Газ для повороту скінчився', 'warn'); return true; }
  const canTurn = s => firm(s) || wheels(s) || gas(s).rg > 0;
  function slew(s, to, rate, dt) {
    const c = clamp(dot(s.nose, to), -1, 1), a = Math.acos(c), k = rate * DEG * dt, go = a > k && a > .02; if (s.kind === 'ship' && !firm(s) && !s.hand && !s.ghost) { if (!canTurn(s)) return a / DEG; if (go !== !!s.trn) { spend(s, Math.min(rate, 4)); s.trn = go; } } else if (go !== !!s.trn) { spend(s, Math.min(rate, 4)); s.trn = go; }
    if (a <= k || a < 1e-5) s.nose = to; else { let ax = cross(s.nose, to); if (len(ax) < 1e-6) ax = s.n; s.nose = unit(rot(s.nose, unit(ax), k)); } return a / DEG;
  }
  // Найбільша швидкість розвороту, °/с: довгу ракету повертають повільно, короткий ступінь швидше
  const turn = s => { const L = s.stages.slice(s.si).reduce((q, y) => q + y.len, 4), top = clamp(150 / L, 1.5, 6); return s.auto && B[s.body].atm ? Math.min(top, s.si ? 3 : clamp(65 / L, 1, 2.5)) : top; };
  // Найбільший кут гойдання сопла, градусів. У «сімки» й деяких радянських ракет сопла нерухомі, керують малі рульові двигуни. Н-1 керували різницею тяги
  const GIM = { merlin: 5, mvac: 5, raptor: 15, rvac: 8, f1: 5.2, j2: 7, rs25: 10.5, rd180: 8, rd191: 8, rd170: 6.3, rd0120: 7, be4: 5, be3u: 5, rs68: 6, h1: 8, vulc2: 6, lr87: 4, lr91: 4, rl10: 4, rl10b: 5, rs27: 6, vikas: 4, nk15: 0, nk15v: 0, nk21: 0, rd107: 0, rd108: 0, rd0110: 0, s1540: 0, rd216: 0, rd261: 0, rd262: 0, d49: 0, rd861: 0 }, VERN = /^(rd107|rd108|rd0110|s1540|rd216|rd261|rd262|d49|rd861)$/, gimbal = k => GIM[k] === undefined ? 5 : GIM[k];
  // Чим апарат може повертати просто зараз. per — кутове прискорення, рад/с², на радіан відхилення сопла; fin — те саме для керма в повітрі; all — разом, рад/с²
  function steerBy(s) {
    const x = cur(s), o = { k: 'none', max: 0, per: 0, fin: 0, all: 0 }; if (!x && !(s.pay && s.pay.id)) return o; const I = Math.max(1, inertia(s)), L = span(s) * .45, on = burning(s) && x && !x.pay;
    if (on) { const b = B[s.body], T = Math.max(x.vac * .02, x.vac * (x.b && x.b.solid && !s.throttle ? 0 : Math.max(.05, s.throttle || 1)) * baseK(s, x) * coreK(s, x)) + (x.b && x.b.prop > 0 ? x.b.vac * sidesK(x.b) : 0), key = x.eng, n = x.n > 13 ? 13 / x.n : 1; if (VERN.test(key)) { o.k = 'vern'; o.all = T * .035 * .7 * L / I; } else if (/^nk/.test(key)) { o.k = 'diff'; o.all = T * .06 * x.dia * .4 / I; } else { o.k = 'gim'; o.max = gimbal(key); o.per = T * n * L / I; o.all = o.per * o.max * DEG; } }
    if (s.q > 300) { const d = x ? x.dia : 3, S = s.kind === 'booster' || x && x.fins ? d * d * .55 : s.pay && s.pay.wings ? 60 : x && x.shield && !x.pay ? d * 7 : 0; if (S) { o.fin = s.q * S * 1.1 * L / I; o.all += o.fin * .35; if (!on) o.k = s.pay && s.pay.wings ? 'wing' : x && x.shield && s.kind !== 'booster' ? 'flap' : 'grid'; } }
    if (o.k === 'none') { if (gas(s).rg > 0) o.k = 'gas'; else if (wheels(s)) o.k = 'whl'; } return o;
  }
  // Плавний розгін і гальмування обертання
  function pivot(s, to, dt) {
    const off = Math.acos(clamp(dot(s.nose, to), -1, 1)) / DEG, top = turn(s);
    if (firm(s)) { const ac = clamp(steerBy(s).all / DEG * .55, .25, top * 1.2), w = Math.min(top, (s.rw || 0) + ac * dt, Math.sqrt(2 * ac * off) + .02); s.rw = w; s.wx = null; const n0 = s.nose; slew(s, to, w, dt); const q = cross(n0, s.nose); if (len(q) > 1e-9) s.wx = unit(q); else s.rw = 0; return; }
    // у порожнечі: момент сили ділимо на момент інерції; обертання саме не спиняється
    if (dt > 20) { if (canTurn(s)) { s.nose = to; s.rw = 0; s.wx = null; } return; }
    let D = dt, g = 0, ff = s.pt ? Math.acos(clamp(dot(s.pt, to), -1, 1)) / DEG / dt : 0; s.pt = to; if (ff > .4) ff = 0; while (D > 1e-6 && g++ < 400) {
      const h = Math.min(D, Math.max(.05, dt / 400)), D0 = D, G = gas(s), I = inertia(s), dry = cur(s) ? cur(s).dry : s.pay ? s.pay.mass : 500, tq = G.rg > 0 ? (clamp(dry * .1, 40, 4000) ) * span(s) * .45 + rcsArm(s) : wheels(s) ? Math.max(30, dry * .06) : 0, ac = Math.min(6, tq / I / DEG); D -= h;
      if (!s.wx) { const x = cross(s.nose, to); s.wx = len(x) > 1e-7 ? unit(x) : s.n; s.rw = 0; } let w = s.rw || 0;
      if (ac > 0) { const e = Math.acos(clamp(dot(s.nose, to), -1, 1)) / DEG, x = cross(s.nose, to), ax = len(x) > 1e-7 ? unit(x) : s.wx, al = dot(ax, s.wx); if ((e < Math.max(.04, w * h * 1.05) || e < .3 && w < .1) && w < ac * h * 2 + .25) { const d = Math.abs(ff - w); if (d > .03 && G.rg > 0) spend(s, Math.min(d, .3)); s.rw = ff; s.wx = ax; s.nose = to; break; }
        // обертання не в той бік спершу гасимо
        const cap = G.rg > 0 ? Math.min(top, 2) : Math.min(top, .4), aim = al > .7 ? Math.min(cap, Math.sqrt(2 * ac * .7 * e) + ff) : 0, dw = Math.abs(aim - w) < .04 && aim > 0 ? 0 : clamp(aim - w, -ac * h, ac * h); if (Math.abs(dw) > 1e-9 && G.rg > 0) { spend(s, Math.abs(dw)); s.jd = dw > 0 ? 1 : -1; } w = Math.max(0, w + dw); if (w <= 1e-6 || al > .7) { if (al > .7) s.wx = ax; else s.wx = null; } s.rw = w; }
      if (s.wx && w > 0) s.nose = unit(rot(s.nose, s.wx, w * DEG * h)); if (!ac && !w) break;
    }
  }
  const accel = s => { const x = cur(s); return x && x.prop > 0 ? x.vac / mass(s) : 0; };
  // Тривалість імпульсу dv з урахуванням ступенів
  function burnTime(s, dv) { let m = mass(s), t = 0; for (let i = s.si; i < s.stages.length && dv > 0; i++) { const x = s.stages[i], ve = x.isp * G0, d = Math.min(dv, ve * Math.log(m / Math.max(1, m - x.prop))); t += m * ve / x.vac * (1 - Math.exp(-d / ve)); dv -= d; m -= x.prop + x.dry; } return dv > 1 ? t + 1 : t; }

  // ---- Навігатор ----
  const orbAt = (s, dt) => { const b = B[s.body], q = kepler(s.r, s.v, dt, b.mu), o = orbit(s), w = prec(b, o) * dt; return w ? { r: rot(q.r, b.pole, w), v: rot(q.v, b.pole, w) } : q; };
  // Прецесія орбіти через сплюснутість (J2)
  function prec(b, o) { return o.closed && o.pe > 0 && b.id !== 'sun' ? -1.5 * TAU / o.period * b.J2 * (b.R / (o.a * (1 - o.e * o.e))) ** 2 * Math.cos(o.inc * DEG) : 0; }
  const speedAt = (mu, r, a) => Math.sqrt(Math.max(0, mu * (2 / r - 1 / a)));
  // Важкий корабель гальмує годинами, тож проходить далі від планети, ніж легкий зонд
  const lowOf = (s, b) => s && s.exp ? b.gas ? b.R * 2.2 : Math.max(b.low, b.R * .12) : b.low;
  const capCost = (b, vi, s) => { const r = b.R + lowOf(s, b); return Math.sqrt(vi * vi + 2 * b.mu / r) - Math.sqrt((b.gas ? 1.94 : 1) * b.mu / r); };
  function route(body, T) {
    if (T === 'stars') return body === 'sun' ? { k: 'stars', to: 'sun' } : B[body].p === 'sun' ? { k: 'stars', to: 'sun' } : { k: 'parent', to: B[body].p };
    if (T === body) return { k: 'here', to: T };
    if (B[T].p === body) return { k: 'child', to: T };
    if (body !== 'sun' && B[body].p === T) return { k: 'parent', to: T };
    if (body !== 'sun' && B[body].p === B[T].p) return { k: 'sibling', to: T };
    if (body === 'sun') return { k: 'child', to: B[T].p };
    if (B[T].p !== 'sun' && B[B[T].p].p === B[body].p) return { k: 'sibling', to: B[T].p };
    return { k: 'parent', to: B[body].p };
  }
  // Пошук вікна: перебір дати старту й часу польоту, далі уточнення
  // Q: {max — скільки м/с можна витратити на цей переліт разом із гальмуванням, vmax — швидкість біля цілі, яку зніме щит} — тоді шукаємо найшвидший шлях, а не найдешевший
  function plan(s, T, Q) {
    const R0 = route(s.body, T), b = B[s.body], o = orbit(s), now = s.t, best = { cost: Infinity }, out = { k: R0.k, to: R0.to, T };
    if (R0.k === 'here') return null; if (!o.closed && R0.k !== 'child' && !(R0.k === 'stars' && s.body === 'sun')) return { err: 'Спершу вийдіть на орбіту: ' + b.name };
    const safe = b.R + (b.atm ? b.atm.top * .6 : 0), okDep = (r, v) => { if (dot(r, v) >= 0) return true; return orb(r, v, b.mu).rp > safe; };
    const cache = {}, st = dt => cache[dt] || (cache[dt] = orbAt(s, dt));
    const lead = Math.min(900, o.closed ? o.period * .3 : 60) + 60;
    if (R0.k === 'child') {
      const C = B[R0.to], solar = s.body === 'sun', hoh = Math.PI * Math.sqrt(((len(s.r) + C.a) / 2) ** 3 / b.mu), per = o.closed ? o.period : 0;
      const ev = (dt, tof) => { const q = st(dt), e = rel(C.id, now + dt + tof), l = lambert(q.r, e.r, tof, b.mu, s.n); if (!l || !okDep(q.r, l.v1)) return Infinity; const d = len(add(l.v1, q.v, -1)), vi = len(add(l.v2, e.v, -1)), c = d + capCost(C, vi, s); if (c < best.cost) Object.assign(best, { cost: c, dt, tof, dv: d, vi }); return c; };
      const W = solar ? Math.min(C.period, 3e8) : C.period, nk = solar ? 60 : 28, nj = solar ? 1 : 24;
      for (let k = 0; k < nk; k++) for (let j = 0; j < nj; j++) for (let i = 0; i < 9; i++) ev(lead + W * k / nk + per * j / nj, hoh * (.35 + i * .13));
      if (!isFinite(best.cost)) return { err: 'Траєкторію не знайдено' };
      let a = Math.max(per / 24, solar ? W / nk : 0), c = hoh * .1; for (let i = 0; i < 260; i++) { const g = Math.sin(i * 12.9898) * 43758.5453, h = Math.sin(i * 78.233) * 12543.1234; ev(Math.max(lead * .5, best.dt + a * ((g - Math.floor(g)) * 2 - 1)), Math.max(60, best.tof + c * ((h - Math.floor(h)) * 2 - 1))); if (i % 40 === 39) { a *= .5; c *= .5; } }
      return Object.assign(out, { tb: now + best.dt, t1: now + best.dt + best.tof, tof: best.tof, dv: best.dv, cap: capCost(C, best.vi, s), vinfA: best.vi });
    }
    // Відліт зі сфери дії: спершу дата, далі точка на орбіті
    const P = B[b.p], nP = [0, 1, 0]; let need;
    if (R0.k === 'sibling') {
      const C = B[R0.to], syn = 1 / Math.abs(1 / b.period - 1 / C.period), W = Math.min(syn * 1.05, 40 * 365 * DAY), hoh = Math.PI * Math.sqrt(((b.a + C.a) / 2) ** 3 / P.mu), nn = b.pole && P.id !== 'sun' ? unit(cross(rel(b.id, now).r, rel(b.id, now).v)) : nP, vp = Math.sqrt(2 * b.mu / o.rp), vc = speedAt(b.mu, o.rp, o.a);
      const ev = (dt, tof) => { const e0 = rel(b.id, now + dt), e1 = rel(C.id, now + dt + tof), l = lambert(e0.r, e1.r, tof, P.mu, nn); if (!l) return null; const vi = add(l.v1, e0.v, -1), va = len(add(l.v2, e1.v, -1)), m = len(vi); return { vi, va, cost: Math.sqrt(m * m + vp * vp) - vc + capCost(C, va, s) + 1.6 * vc * Math.sin(Math.max(0, Math.asin(clamp(Math.abs(dot(vi, b.pole)) / m, 0, 1)) - Math.min(o.inc, 180 - o.inc) * DEG)) }; };
      const far = C.a > 6 * b.a || b.a > 6 * C.a, sc = far ? [.25, .06] : [.6, .06], aero = va => { const r = C.R + C.low, ve = Math.sqrt(va * va + 2 * C.mu / r); return Q && Q.vmax ? Math.max(0, ve - Q.vmax) : capCost(C, va, s); };
      if (Q) { // найшвидший переліт у межах запасу
        const sco = (dt, tof) => { const e = ev(dt, tof); if (!e) return; const c = e.cost - capCost(C, e.va, s) + aero(e.va), z = c <= Q.max ? dt * (Q.wait === undefined ? .4 : Q.wait) + tof : 1e13 + c * 1e6; if (z < best.cost) Object.assign(best, { cost: z, dt, tof, dvT: c, vaT: e.va }); }, g = i => .018 * Math.pow(1.25 / .018, i / 25), Wq = Math.min(W, Q.win || W);
        for (let k = 0; k <= 80; k++) for (let i = 0; i <= 25; i++) sco(lead + Wq * k / 80, hoh * g(i)); let a = Wq / 80, c = best.tof * .1; for (let i = 0; i < 260; i++) { const g1 = Math.sin(i * 12.9898) * 43758.5453, h = Math.sin(i * 78.233) * 12543.1234; sco(Math.max(lead, best.dt + a * ((g1 - Math.floor(g1)) * 2 - 1)), Math.max(8 * DAY, best.tof + c * ((h - Math.floor(h)) * 2 - 1))); if (i % 40 === 39) { a *= .55; c *= .6; } }
        if (!isFinite(best.cost)) return { err: 'Траєкторію не знайдено' }; if (best.cost >= 1e13 && !Q.any) return { err: 'Запасу Δv не вистачить', need: best.dvT };
      } else {
      for (let k = 0; k <= 90; k++) for (let i = 0; i < 14; i++) { const dt = lead + W * k / 90, tof = hoh * (sc[0] + i * sc[1]), e = ev(dt, tof); if (e) { const c = e.cost + (far ? tof / hoh * 1200 : 0); if (c < best.cost) Object.assign(best, { cost: c, dt, tof }); } }
      if (!isFinite(best.cost)) return { err: 'Траєкторію не знайдено' };
      let a = W / 90, c = hoh * .05; for (let i = 0; i < 200; i++) { const g = Math.sin(i * 12.9898) * 43758.5453, h = Math.sin(i * 78.233) * 12543.1234, dt = Math.max(lead, best.dt + a * ((g - Math.floor(g)) * 2 - 1)), tof = best.tof + c * ((h - Math.floor(h)) * 2 - 1), e = ev(dt, tof); if (e && e.cost + (far ? tof / hoh * 1200 : 0) < best.cost) Object.assign(best, { cost: e.cost + (far ? tof / hoh * 1200 : 0), dt, tof }); if (i % 40 === 39) { a *= .5; c *= .5; } } }
      const t1 = now + best.dt + best.tof; need = dt => { const e = ev(dt, t1 - now - dt); return e && { vi: e.vi, va: e.va }; };
      Object.assign(out, { t1, center: best.dt, span: Math.min(b.period * .05, syn * .06, 22 * DAY) });
    } else if (R0.k === 'parent') {
      const T2 = B[R0.to], rp = T2.R + (s.exp ? lowOf(s, T2) : T2.atm ? T2.atm.top * .6 : T2.low); out.rp = rp;
      need = dt => { const e = rel(b.id, now + dt), ra = len(e.r), va = Math.sqrt(2 * T2.mu * rp / (ra * (ra + rp))), t = unit(add(e.v, unit(e.r), -dot(e.v, unit(e.r)))); return { vi: add(mul(t, va), e.v, -1), va: 0 }; };
      Object.assign(out, { center: b.period / 2, span: b.period / 2 }); const ra = b.a; out.tof = Math.PI * Math.sqrt(((ra + rp) / 2) ** 3 / T2.mu);
    } else { // зорі
      if (s.body === 'sun') { const vesc = Math.sqrt(2 * b.mu / len(s.r) + 9e6); return Object.assign(out, { tb: now + 300, dv: Math.max(0, vesc - len(s.v)), cap: 0, sunV: 1 }); }
      need = dt => { const e = rel(b.id, now + dt), v = len(e.v), vesc = Math.sqrt(2 * P.mu / len(e.r) + 1.6e7); return { vi: mul(e.v, vesc / v - 1), va: 0 }; };
      Object.assign(out, { center: b.period * .03, span: Math.min(b.period * .03, 30 * DAY) }); if (b.id === 'jupiter') out.center = out.span;
    }
    const b2 = { cost: Infinity }, NK = R0.k === 'parent' ? 40 : 45;
    const tryAt = dt => { if (dt < lead) return; const q = st(dt), w = need(dt); if (!w) return; const V = escapeV(q.r, w.vi, b.mu); if (!V || !okDep(q.r, V)) return; const d = len(add(V, q.v, -1)); if (d < b2.cost) Object.assign(b2, { cost: d, dt, vi: w.vi, va: w.va }); };
    for (let k = 0; k <= NK; k++) for (let j = 0; j < 36; j++) tryAt(Math.max(lead, out.center - out.span + 2 * out.span * k / NK) + o.period * j / 36);
    if (!isFinite(b2.cost)) return { err: 'Точку відльоту не знайдено' };
    let w = o.period / 36; for (let i = 0; i < 5; i++) { const c = b2.dt; for (let j = -5; j <= 5; j++) tryAt(c + w * j / 5); w /= 5; }
    return Object.assign(out, { tb: now + b2.dt, vi: b2.vi, dv: b2.cost, tof: out.t1 ? out.t1 - now - b2.dt : out.tof || 0, cap: R0.k === 'sibling' ? Q && Q.vmax ? Math.max(0, Math.sqrt(b2.va ** 2 + 2 * B[R0.to].mu / (B[R0.to].R + B[R0.to].low)) - Q.vmax) : capCost(B[R0.to], b2.va, s) : 0, va: b2.va });
  }

  // Чи не задовгий імпульс для цієї орбіти
  const tooLong = (s, p) => { const o = orbit(s); return p && !p.err && o.closed && burnTime(s, p.dv) > o.period * .28; };
  function startNav(s, job) { s.auto = false; s.throttle = 0; s.nav = Object.assign({ st: 'wait' }, job); s.mode = 'nav'; }
  function stopNav(s, m, kind) { s.nav = null; s.throttle = 0; s.mode = 'pro'; if (m) say(s, m, kind || 'note'); }

  // Замкнений контур: тяга вздовж різниці між потрібною й поточною швидкістю
  function steer(s, V, dt) {
    if (!V) { s.throttle = 0; return true; } const vg = add(V, s.v, -1), m = len(vg), nv = s.nav;
    if (m < .12 || (nv.min !== undefined && (m > nv.min * 1.5 + 2 && nv.min < 4 || nv.min < .8 && m > nv.min * 1.05))) { s.throttle = 0; nv.min = undefined; return true; }
    if (nv.min === undefined && m > .5) { if (dot(s.nose, unit(vg)) < .985 && !firm(s) && canTurn(s) && !s.exp && !s.ghost && !s.hand) { s.throttle = 0; slew(s, unit(vg), 6, dt); s.rw = 0; s.wx = unit(cross(s.nose, unit(vg))); return false; } if (dot(s.nose, unit(vg)) < .97 && !firm(s)) { if (!canTurn(s)) { s.nav = null; s.mode = 'manual'; s.throttle = 0; s.cmd = angleOf(s, s.nose); say(s, 'Маневр скасовано: газ для повороту скінчився', 'warn'); return false; } spend(s, 2); spend(s, 2); } s.nose = unit(vg); s.rw = 0; s.wx = null; } // розвернулися заздалегідь
    nv.min = Math.min(nv.min === undefined ? m : nv.min, m);
    const off = slew(s, unit(vg), 8, dt), a = accel(s); s.throttle = off < (m < 15 ? 3 : 12) && a > 0 ? clamp(m / (a * dt), 0, 1) : 0; return false;
  }
  const horiz = s => unit(cross(unit(cross(s.r, s.v)), unit(s.r)));
  const noFuel = s => { let p = 0; for (let i = s.si; i < s.stages.length; i++) p += s.stages[i].prop; return p <= 0; };

  // Точка прицілювання біля цілі: зміщення, щоб пройти повз на потрібній висоті
  function aimPoint(s, nv) {
    const C = B[nv.to], e = rel(C.id, nv.t1), l = lambert(s.r, e.r, nv.t1 - s.t, B[s.body].mu, s.n); if (!l) return e.r;
    const vi = add(l.v2, e.v, -1), m = len(vi), rp = C.R + lowOf(s, C), bb = rp * Math.sqrt(1 + 2 * C.mu / (rp * m * m)); return add(e.r, unit(cross(unit(vi), C.pole)), bb);
  }

  // ---- Рятувальна дорога додому: у капсулі є власні малі двигуни. Їхній запас рахуємо скромно, 300 м/с (у Crew Dragon приблизно стільки ж)
  const BOAT = 300, BI = 290;
  function boat(s) {
    const P = s.pay, x = cur(s); if (!P || !P.crew || !P.shield || !P.chute || P.wings || s.phase !== 'fly' || s.body !== 'earth' || !x || x.pay || s.stages.some(z => z.pay) || s.xl || s.exp) return null;
    const b = B.earth, o = orbit(s), rp = b.R + b.entry, r = len(s.r), v = len(s.v), up = dot(s.r, s.v) > 0, R = { max: BOAT, rp }; if (o.rp < rp) return Object.assign(R, { k: 'fall', dv: 0, t: o.toPe });
    if (!up && o.toPe > 90 || o.closed && o.e < .02) { const V = o.e < .02 && o.closed ? mul(horiz(s), speedAt(b.mu, r, (r + rp) / 2)) : trimV(s, rp), d = len(add(V, s.v, -1)); if (d <= BOAT * .85) return Object.assign(R, { k: 'dir', dv: d, t: o.closed && o.e < .02 ? o.period / 2 : o.toPe }); }
    const low = ra => Math.abs(speedAt(b.mu, ra, (ra + o.rp) / 2) - speedAt(b.mu, ra, (ra + rp) / 2));
    if (o.closed && o.ra < b.soi * .8) { const d = low(o.ra); return Object.assign(R, d <= BOAT * .85 ? { k: 'ap', dv: d, t: (o.toAp || 0) + o.period / 2 } : { bad: 1, dv: d }); }
    let bd = 1e9; for (let q = 1.05; q < 40; q *= 1.12) { const ra = r * q; if (ra > b.soi * .6) break; const a = (ra + o.rp) / 2, d = v - speedAt(b.mu, r, a) + low(ra); bd = Math.min(bd, d); if (d <= BOAT * .85) return Object.assign(R, { k: 'cap', dv: d, ra, t: TAU * Math.sqrt(a ** 3 / b.mu) }); }
    return Object.assign(R, { bad: 1, dv: bd });
  }
  function boatGo(s) {
    const p = boat(s); if (!p || p.bad) return null; while (s.si < s.stages.length) { const x = s.stages[s.si], last = s.si === s.stages.length - 1; s.si++; if (last) freeStage(s, x); say(s, 'Корабель відділено, капсула летить сама', 'sep', { n: 1, ctl: last, back: false, up: joint(s, x), st: { y: x.y || 0, dia: x.dia, len: x.len, vis: x.vis, eng: x.eng, n: x.n, land: x.land } }); s.r = add(s.r, s.nose, joint(s, x)); }
    const m = s.pay.mass, w = m * (1 - Math.exp(-BOAT / (BI * G0))), F = m * 1.6; s.pay.mass = 0; s.stages.push({ pay: 1, boat: 1, eng: 'komar', engs: [['komar', 1]], n: 1, dia: Math.max(1.5, s.pay.dia || 3.6), len: 0, dry: m - w, prop: w, cap: w, vac: F, sl: F * .6, isp: BI, ispSl: BI * .6, land: false, shield: true, cost: 0, b: null, vis: [], engd: 1 }); s.auto = false; s.throttle = 0; if (s.seen) s.seen.dry = false;
    startNav(s, p.k === 'cap' ? { do: 'boat', a: (p.ra + orbit(s).rp) / 2 } : { do: 'land', boat: 1 }); return p;
  }
  const unboat = s => { const x = cur(s); if (!x || !x.boat) return; s.pay.mass = x.dry + x.prop; s.stages.pop(); };

  // Повертає {burn, until}: чи треба дрібний крок і до якого моменту можна рухатися за Кеплером
  function navTick(s, dt) {
    const nv = s.nav, b = B[s.body], o = orbit(s); if (nv.do === 'land' && !b.atm && s.mis && s.mis.ld === 1 && len(s.r) - b.R < 1500) { s.mis.ld = 2; say(s, 'Автопілот веде на каміння! Візьміть керування або сядьте осторонь', 'warn', { rock: 1 }); } if (nv.do === 'land' && nv.st === 'deorbit' && b.atm && noFuel(s) && o.rp < b.R + b.entry + 15e3) nv.st = 'fall'; if (noFuel(s) && nv.st !== 'coast' && nv.st !== 'entry' && nv.st !== 'term') { stopNav(s, 'Паливо скінчилося, маневр не завершено', 'warn'); return {}; }
    if (nv.do === 'boat') { nv.st = 'burn'; const r = len(s.r); if (steer(s, mul(unit(s.v), speedAt(b.mu, r, nv.a)), dt)) { say(s, 'Капсула лишилася біля Землі. В апогеї знизимо орбіту до атмосфери', 'good'); startNav(s, { do: 'land', boat: 1 }); } return { burn: true }; }
    if (nv.do === 'go') {
      if (nv.st === 'wait') { const t0 = nv.tb - burnTime(s, nv.dv) / 2; if (s.t < t0 - .01) return { until: t0 }; nv.st = 'burn'; nv.min = undefined; nv.from = s.body; }
      if (nv.st === 'burn') {
        let V; if (nv.k === 'child') { nv.aim = nv.aim || rel(nv.to, nv.t1).r; const l = lambert(s.r, nv.aim, nv.t1 - s.t, b.mu, s.n); V = l && l.v1; } else if (nv.sunV) V = mul(unit(s.v), Math.sqrt(2 * b.mu / len(s.r) + 9e6)); else V = escapeV(s.r, nv.vi, b.mu);
        if (steer(s, V, dt)) { nv.st = 'coast'; nv.tc = nv.k === 'child' ? s.t + (nv.t1 - s.t) * .2 : 0; nv.n = 0; say(s, 'Відлітний імпульс виконано'); } return { burn: true };
      }
      if (nv.st === 'coast') {
        if (s.body === nv.to || (nv.k === 'stars' && s.body === 'sun')) {
          if (nv.k === 'stars') { stopNav(s, 'Курс за межі Сонячної системи', 'good'); return {}; }
          nv.st = 'trim'; nv.min = undefined; return {};
        }
        if (nv.k === 'sibling' && !nv.tc && s.body === b.id && s.body !== nv.from) nv.tc = s.t + 10;
        if (nv.k === 'parent' || !nv.tc) return {};
        if (s.t >= nv.tc && nv.n < 3) { if (s.t > nv.t1 - 60) { nv.n = 9; return {}; } nv.st = 'fix'; nv.min = undefined; nv.aim = aimPoint(s, nv); } else return nv.n < 3 ? { until: nv.tc } : {};
      }
      if (nv.st === 'fix') { const l = lambert(s.r, nv.aim, nv.t1 - s.t, b.mu, s.n); if (steer(s, l && l.v1, dt)) { nv.n++; nv.tc = s.t + (nv.t1 - s.t) * (nv.n < 2 ? .5 : .7); nv.st = 'coast'; say(s, 'Корекцію курсу виконано'); } return { burn: true }; }
      if (nv.st === 'trim' && b.id === 'earth' && s.pay && s.pay.shield && s.pay.chute && !o.closed && !s.exp && Math.sqrt(o.vinf ** 2 + 2 * b.mu / (b.R + b.low)) - Math.sqrt(b.mu / (b.R + b.low)) > deltaV(s)) { say(s, 'Гальмувати нічим, тому заходимо одразу в атмосферу, як капсули з Місяця', 'good'); startNav(s, { do: 'land' }); return {}; }
      if (nv.st === 'trim') {
        const rp = nv.k === 'parent' ? nv.rp || b.R + b.low : b.R + lowOf(s, b), V = trimV(s, rp);
        if (steer(s, V, dt)) { const p = orbit(s); say(s, b.name + ': перицентр ' + Math.round(p.pe / 1000) + ' км', 'good', { flyby: b.id }); s.nav = null; s.mode = 'pro'; s.throttle = 0; } return { burn: true };
      }
    }
    if (nv.do === 'man') { // маневр, виставлений вручну
      if (nv.st === 'wait') { const t0 = nv.tb - burnTime(s, Math.abs(nv.dv)) / 2; if (s.t < t0 - .01) return { until: t0 }; nv.st = 'burn'; nv.min = undefined; }
      const q = kepler(nv.r, nv.v, s.t - nv.tb, b.mu); if (steer(s, q.v, dt)) stopNav(s, 'Маневр виконано: ' + (orbit(s).closed ? km(orbit(s)) : 'виліт'), 'good'); return { burn: true };
    }
    if (nv.do === 'capture') {
      const v = speedAt(b.mu, o.rp, (o.rp + (nv.ra || o.rp)) / 2), dv = Math.max(0, Math.sqrt((o.closed ? 0 : o.vinf ** 2) + (o.closed ? 2 * b.mu * (1 / o.rp - 1 / (2 * o.a)) : 2 * b.mu / o.rp)) - v), tw = burnTime(s, dv) / 2;
      if (nv.st === 'wait') { if (o.toPe > tw + .05) return { until: s.t + o.toPe - tw }; nv.st = 'burn'; nv.rp0 = o.rp; nv.min = undefined; spend(s, 2); spend(s, 2); s.nose = unit(mul(s.v, -1)); }
      const h = horiz(s), circ = !nv.ra, goal = nv.ra || nv.rp0;
      if (!circ && o.closed && o.ra <= goal) { stopNav(s, 'Витягнута орбіта: ' + b.name + ', ' + km(o), 'good'); return {}; }
      if (circ && (nv.fin || o.closed && o.ra < goal * 1.6 || o.pe < (b.atm ? b.atm.top : 0) + b.R * .004)) { nv.fin = 1; const r = len(s.r), V = mul(h, speedAt(b.mu, r, r)); if (steer(s, V, dt)) stopNav(s, 'Кругова орбіта: ' + b.name + ', ' + km(orbit(s)), 'good'); return { burn: true }; }
      slew(s, unit(mul(s.v, -1)), 8, dt); s.throttle = 1; return { burn: true };
    }
    if (nv.do === 'raise') {
      const rT = nv.rT, same = (x) => Math.abs(x - rT) < rT * .004, circ = o.e < .004;
      if (nv.st === 'wait') {
        if (same(o.ra) && same(o.rp)) { stopNav(s, 'Нова орбіта: ' + km(o), 'good'); return {}; } if ((nv.cnt = (nv.cnt || 0)) > 5) { stopNav(s, 'Орбіта: ' + km(o)); return {}; }
        const atAp = !circ && (same(o.ra) || (!same(o.rp) && rT < o.rp)); nv.other = !circ && (same(o.ra) || same(o.rp)) ? rT : rT; if (nv.tq === undefined) { const r = atAp ? o.ra : circ ? o.a : o.rp, dv = Math.abs(speedAt(b.mu, r, (r + rT) / 2) - speedAt(b.mu, r, o.a)); nv.tq = s.t + Math.max(circ ? 5 : 0, (circ ? 0 : atAp ? o.toAp : o.toPe) - burnTime(s, dv) / 2); }
        if (s.t < nv.tq - .01) return { until: nv.tq }; nv.st = 'burn'; nv.min = undefined;
      }
      const r = len(s.r), V = mul(horiz(s), speedAt(b.mu, r, (r + rT) / 2)); if (steer(s, V, dt)) { nv.st = 'wait'; nv.tq = undefined; nv.cnt++; } return { burn: true };
    }
    if (nv.do === 'plane') { // зміна нахилу у вузлі екватора
      const up = unit(s.r), N = unit(cross(s.r, s.v));
      if (nv.st === 'wait') { const lat = dot(up, b.pole); if (nv.tq === undefined) { let bt = 0, bm = 9; for (let i = 1; i < 400; i++) { const q = orbAt(s, o.period * i / 400), l = Math.abs(dot(unit(q.r), b.pole)); if (l < bm) { bm = l; bt = i; } } nv.tq = s.t + o.period * bt / 400 - burnTime(s, 2 * len(s.v) * Math.sin(Math.abs(o.inc - nv.inc) * DEG / 2)) / 2; } if (s.t < nv.tq - .01) return { until: nv.tq }; nv.st = 'burn'; nv.min = undefined; const e = unit(cross(b.pole, up)), nn = cross(up, e); const si = dot(s.v, nn) >= 0 ? 1 : -1; nv.N = unit(add(mul(nn, Math.cos(nv.inc * DEG)), e, -si * Math.sin(nv.inc * DEG))); }
      nv.a0 = nv.a0 || o.a; const h = unit(cross(nv.N, up)); if (steer(s, mul(h, speedAt(b.mu, len(s.r), nv.a0)), dt)) stopNav(s, 'Нахил орбіти ' + orbit(s).inc.toFixed(1) + '°', 'good'); return { burn: true };
    }
    if (nv.do === 'rv') return rvTick(s, dt, nv, b, o);
    if (nv.do === 'land') {
      const alt = len(s.r) - b.R;
      if (nv.st === 'wait') {
        const rp = b.R + (b.atm ? b.entry : clamp(b.R * .007, 400, 15000)); nv.rp = rp; if (nv.la && nv.turn === undefined) { nv.turn = len(s.r) > b.R * 8 ? iceTurn(s, rp, nv.la) : 0; if (nv.turn) { nv.up = 1; nv.st = 'deorbit'; nv.min = undefined; nv.nh = unit(rotAbout(cross(s.r, trimV(s, rp)), unit(s.r), nv.turn)); say(s, 'Розвертаємо траєкторію: сядемо там, де під ґрунтом лід'); return {}; } } if (b.atm && !nv.up && o.rp < rp - 9000 && len(s.r) > b.R * 3.5 && dot(s.r, s.v) < 0 && deltaV(s) > 80) { nv.up = 1; nv.st = 'deorbit'; nv.min = undefined; say(s, 'Уточнюємо кут входу в атмосферу'); return {}; }
        if (o.rp <= rp * 1.0005 || !b.atm && o.rp < rp + 2000 && o.rp > rp * .999) { nv.st = 'fall'; return {}; }
        const near = o.closed && o.e > .02; if (nv.tq === undefined) { nv.tq = near && o.toAp < o.toPe ? s.t + o.toAp : s.t + 5; if (!near && o.closed) nv.tq = s.t + (s.pay && s.pay.wings && b.id === 'earth' && !s.ghost && !nv.sh ? shoreWait(s, o) : dayWait(s, o)); if (nv.sh) nv.tq = s.t + 5; } if (s.t < nv.tq) return { until: nv.tq }; nv.st = 'deorbit'; nv.min = undefined;
      }
      if (nv.st === 'deorbit') { const r = len(s.r), V = o.closed && o.e < .02 || Math.abs(dot(unit(s.r), unit(s.v))) < .02 ? mul(horiz(s), speedAt(b.mu, r, (r + nv.rp) / 2)) : nv.nh ? (q => { const u = unit(s.r), w = dot(q, u); return add(mul(u, w), unit(cross(nv.nh, u)), len(add(q, u, -w))); })(trimV(s, nv.rp)) : trimV(s, nv.rp); if (steer(s, V, dt)) { nv.st = 'fall'; say(s, 'Сходимо з орбіти'); } return { burn: true }; }
      if (nv.st === 'fall') {
        if (s.pay && cur(s) && cur(s).boat) unboat(s);
        if (b.atm && s.pay && s.pay.lm && s.pay.id === 'apollolm') { const x = s.stages[s.stages.length - 1], P = s.pay; if (x && x.pay) x.dry -= P.lm; else P.mass -= P.lm; P.lm = 0; P.look = P.id = 'apollo'; P.items = [{ id: 'apollo', dia: 3.91, len: 11, look: 'apollo', kind: 'pay', mods: [] }]; say(s, 'Місячний модуль відкинуто: в атмосфері він зайвий', 'sep'); }
        if (b.atm) { while (s.pay && s.pay.shield && s.si < s.stages.length && !cur(s).pay && !(cur(s).land && cur(s).shield && cur(s).isp * G0 * Math.log(mass(s) / (mass(s) - cur(s).prop)) > (b.g > 8 ? 550 : 900))) { const x = s.stages[s.si], ctl = s.body === 'earth' && s.kind === 'ship' && !s.up && !x.xsm && x.vac > 0 && s.si === s.stages.length - 1 && len(s.r) - b.R > 90e3; s.si++; if (ctl && !s.ghost && !s.hand) freeStage(s, x); say(s, ctl ? 'Ступінь відділено, далі капсула летить сама' : 'Приладовий відсік відділено', 'sep', { n: 1, ctl, back: ctl, up: joint(s, x), st: { y: x.y || 0, dia: x.dia, len: x.len, vis: x.vis, eng: x.eng, n: x.n, land: x.land } }); s.r = add(s.r, s.nose, joint(s, x)); } nv.st = 'entry'; return {}; }
        if (!o.closed || o.toPe < o.toAp) { const vh = len(airspeed(s)), lead = 0; if (o.toPe > .3 && alt > nv.rp - b.R + 5) return { until: s.t + Math.max(.2, o.toPe) }; } nv.st = 'brake'; s.bs = ''; s.nose = unit(mul(airspeed(s), -1)); say(s, 'Гальмування перед посадкою');
      }
      if (nv.st === 'brake') {
        const va = airspeed(s), up = unit(s.r), vr = dot(va, up), hv = add(va, up, -vr), vh = len(hv), aT = accel(s), k = Math.min(1, 30 / Math.max(aT, .01)), a = aT * k, tgo = Math.max(1, vh / a * .97), hT = clamp(b.R * .001, 120, 1500), g = b.mu / dot(s.r, s.r);
        if (vh < Math.max(3, a * 2) && (cur(s).land || !s.stages.some(z => z.land)) || a <= 0) { nv.st = 'term'; return { burn: true }; }
        const c0 = cur(s); if (!c0.land && !c0.pay || !c0.land) { let j = s.si; while (j < s.stages.length && !s.stages[j].land) j++; if (j < s.stages.length) { let mj = s.pay.mass; for (let i = j; i < s.stages.length; i++) mj += s.stages[i].dry + s.stages[i].prop; const L = s.stages[j], dvL = L.isp * G0 * Math.log(mj / (mj - L.prop)); if (vh * 1.35 + Math.sqrt(2 * g * alt) * 1.2 + 80 < dvL || a <= g * 1.1) { while (s.si < j) separate(s); s.sepAt = s.t; return { burn: true }; } } }
        const ar = tgo < 6 ? g - vh * vh / len(s.r) - vr * .3 : 6 * (hT - alt) / (tgo * tgo) - 4 * vr / tgo + g - vh * vh / len(s.r), si = clamp(ar / a, -.3, .92);
        slew(s, unit(add(mul(hv, -Math.sqrt(1 - si * si) / vh), up, si)), 14, dt); s.throttle = k; return { burn: true };
      }
      if (nv.st === 'entry') {
        const sp = len(airspeed(s)), d = rho(b, alt), up = unit(s.r); const belly = (b.atm.rho0 > .9 || b.id === 'mars') && cur(s) && cur(s).shield && !cur(s).pay && (cur(s).land || !(s.pay && s.pay.shield)); if (alt < b.atm.top) { const V = unit(airspeed(s)); slew(s, s.pay && s.pay.wings ? unit(add(V, up, .84)) : belly ? unit(add(mul(V, .38), unit(add(up, V, -dot(up, V))), 1)) : mul(V, -1), 12, dt); } s.throttle = 0; if (belly) { if (alt > b.atm.top) return {}; if (b.id === 'mars') { // повітря рідке: живіт гасить більшу частину швидкості, решту — двигуни. Перевертаємося, щойно гальмівний шлях дорівняє висоті
          const vd = -dot(airspeed(s), up), m = mass(s), use = Math.min(full(s, alt) / m * .82, 28); if (alt < 14e3 && vd > 0 && stopHeight(s, b, alt - vd * 7, sp, vd / sp, m, b.g + (use - b.g) * .8) < 60 + sp * .5) nv.st = 'term'; } else if (alt < 1900) nv.st = 'term'; return { burn: true }; }
        if (alt > b.atm.top) return {}; if (alt < b.atm.top * .6 && (sp < 420 || alt < 2500 || accel(s) > b.g * 1.3 && deltaV(s) > 450 && alt < 15000 && b.id === 'mars' || accel(s) > b.g * 1.3 && cur(s).land && !cur(s).pay && sp < 5000) || alt < 1500) nv.st = 'term'; return { burn: true };
      }
      if (nv.st === 'term' && s.pay && s.pay.wings && b.atm) { s.throttle = 0; return { burn: true }; }
      if (nv.st === 'term') { const sp = len(airspeed(s)); if (s.chute && sp < 9 && alt > 60 && (full(s, 0) > b.g * 1.3 * mass(s) || 2 * mass(s) * b.g / (rho(b, 0) * 17) < 60)) { s.chute = false; s.cut = 1; say(s, 'Парашут відчеплено: атмосфера густа'); } if (b.atm && s.pay && s.pay.chute && !(cur(s) && !cur(s).pay && cur(s).land && mass(s) > 1.8 * (s.pay.total || s.pay.mass || 1)) && !s.chute && !s.cut && sp < 480 && alt < (b.id === 'earth' ? 9000 : 12 * b.atm.H * .5)) { s.chute = true; say(s, 'Парашут розкрито', 'chute'); } landBurn(s, alt); return { burn: true }; }
    }
    return {};
  }
  // ---- Станції та стикування ----
  // Кругова орбіта з висоти, нахилу, вузла й фази; осі екліптичні
  function ring(body, alt, inc, raan, u, t) { const b = B[body], P = b.pole, X = unit(cross(Math.abs(P[1]) > .9 && Math.abs(P[2]) < 1e-6 ? [0, 0, 1] : [0, 0, 1], P)), Y = cross(P, X), a = b.R + alt, N = add(mul(X, Math.cos(raan * DEG)), Y, Math.sin(raan * DEG)), M = cross(P, N), q = add(mul(M, Math.cos(inc * DEG)), P, Math.sin(inc * DEG)), v = Math.sqrt(b.mu / a), c = Math.cos(u * DEG), k = Math.sin(u * DEG); return { body, t, r: mul(add(mul(N, c), q, k), a), v: mul(add(mul(N, -k), q, c), v) }; }
  const tgAt = (T, t) => orbAt(T, t - T.t);
  // Коли площина орбіти станції проходить над космодромом
  function launchTo(T, t, site) {
    const b = B.earth, u = latlon(site.lat, site.lon); let best = null, p0 = null, low = 9; for (let i = 0; i < 10 * 288; i++) {
      const tt = t + i * 300, F = siteFrame(b, u, tt), q = tgAt(T, tt), n = unit(cross(q.r, q.v)), d = dot(F.up, n); low = Math.min(low, Math.abs(d));
      if (p0 !== null && p0 * d < 0 || Math.abs(d) < .002 && Math.abs(p0) < Math.abs(d)) { const k = p0 * d < 0 ? Math.abs(d) / (Math.abs(d) + Math.abs(p0)) : 0, tx = tt - 300 * k, f = siteFrame(b, u, tx), Q = tgAt(T, tx), nn = unit(cross(Q.r, Q.v)), h = unit(cross(nn, f.up)), V = add(mul(h, 7790), airVel(b, f.r), -1), az = (Math.atan2(dot(V, f.east), -dot(V, f.south)) / DEG + 360) % 360, lead = (Math.atan2(dot(unit(Q.r), h), dot(unit(Q.r), f.up)) / DEG + 360 + 34 - 17) % 360, sun = dot(f.up, unit(mul(rel('earth', tx).r, -1))), bad = (lead < 14 ? 60 : lead > 120 ? (lead - 120) / 3 : 0) + (sun < .05 ? 14 : 0) + (tx - t) / DAY * 2; if (!best || bad < best.bad) best = { t: tx, az, n: nn, lead, bad }; }
      p0 = d; }
    if (!best) return { err: 'Космодром задалеко від екватора: площина цієї орбіти над ним не проходить. Ціль має нахил ' + orb(T.r, T.v, b.mu, b.R, b.pole).inc.toFixed(1) + '°, виберіть ближчий до екватора.' }; return best;
  }
  function planRv(s, T) {
    if (T.body !== s.body) return { err: 'Ціль біля тіла «' + B[T.body].name + '». Спершу долетіть туди.' }; const b = B[s.body], o = orbit(s); if (!o.closed) return { err: 'Спершу вийдіть на орбіту: ' + b.name };
    const P2 = orb(T.r, T.v, b.mu, b.R, b.pole).period, now = s.t, lead = 120, syn = 1 / Math.max(1e-9, Math.abs(1 / o.period - 1 / P2)), Wd = Math.min(syn * 1.1, 5 * DAY, 70 * o.period), hoh = Math.PI * Math.sqrt(((len(s.r) + len(T.r)) / 2) ** 3 / b.mu), best = { cost: Infinity }, safe = b.R + (b.atm ? b.atm.top * .9 : b.R * .003), cw = 40 / DAY;
    const ev = (dt, tof) => { const q = orbAt(s, dt), e = tgAt(T, now + dt + tof), l = lambert(q.r, e.r, tof, b.mu, unit(cross(q.r, q.v))); if (!l) return; const d1 = len(add(l.v1, q.v, -1)), d2 = len(add(l.v2, e.v, -1)), c = d1 + d2 + dt * cw; if (c >= best.cost) return; const z = orb(q.r, l.v1, b.mu); if (z.rp < safe) return; Object.assign(best, { cost: c, dt, tof, dv: d1, cap: d2 }); };
    const st = o.period / 14, nk = Math.ceil(Wd / st); for (let k = 0; k <= nk; k++) for (let i = 0; i < 6; i++) ev(lead + k * st, hoh * (.55 + i * .16)); { // Майже та сама орбіта: перейти на трохи вищу чи нижчу й за кілька витків наздогнати ціль
      const q = orbAt(s, lead), e = tgAt(T, now + lead), h1 = unit(cross(q.r, q.v)), h2 = unit(cross(e.r, e.v)), oe = orbit(T), r = len(q.r), v = len(q.v); if (Math.abs(o.a - oe.a) < 3e4 && o.e < .01 && oe.e < .01 && dot(h1, h2) > .9998) {
        const u = unit(q.r), w = cross(h1, u), D = Math.atan2(dot(e.r, w), dot(e.r, u)), f = (D < 0 ? D + TAU : D) / TAU; let ph = null; for (let k = 1; k <= 30; k++) for (const m of [0, 1]) { const P = P2 * (k - f + m) / k, a = Math.cbrt(b.mu * (P / TAU) ** 2); if (!(P > 0) || 2 * a - r < safe || a > b.R * 2) continue; const d = Math.abs(Math.sqrt(b.mu * Math.max(0, 2 / r - 1 / a)) - v), c = 2 * d + lead * cw + k * P * cw; if (!ph || c < ph.c) ph = { c, a, d, t: k * P }; }
        if (ph && ph.c < best.cost) return { k: 'rv', T, ph: ph.a, P2, tb: now + lead, t1: now + lead + ph.t, tof: ph.t, dv: ph.d, cap: ph.d + 15, ang: 0 }; } }
    if (!isFinite(best.cost)) return { err: 'Траєкторію зближення не знайдено' };
    let a = st, c = hoh * .1; for (let i = 0; i < 240; i++) { const g = Math.sin(i * 12.9898) * 43758.5453, h = Math.sin(i * 78.233) * 12543.1234; ev(Math.max(lead, best.dt + a * ((g - Math.floor(g)) * 2 - 1)), Math.max(60, best.tof + c * ((h - Math.floor(h)) * 2 - 1))); if (i % 40 === 39) { a *= .5; c *= .5; } }
    const q = orbAt(s, best.dt), e = tgAt(T, now + best.dt), ang = Math.acos(clamp(dot(unit(cross(q.r, q.v)), unit(cross(e.r, e.v))), -1, 1)) / DEG; return { k: 'rv', T, tb: now + best.dt, t1: now + best.dt + best.tof, tof: best.tof, dv: best.dv, cap: best.cap, ang };
  }
  function rvTick(s, dt, nv, b, o) {
    const e = tgAt(nv.T, s.t), D = add(e.r, s.r, -1), d = len(D);
    if (nv.st === 'wait') { const t0 = nv.tb - burnTime(s, nv.dv) / 2; if (s.t < t0 - .01) return { until: t0 }; nv.st = 'burn'; nv.min = undefined; }
    if (nv.st === 'burn' && nv.ph) { if (steer(s, mul(unit(s.v), Math.sqrt(b.mu * (2 / len(s.r) - 1 / nv.ph))), dt)) { nv.n = 1; nv.st = 'coast'; nv.tc = nv.t1 - nv.P2 * .4; say(s, 'Летимо навздогін: ' + nv.T.n); } return { burn: true }; }
    if (nv.st === 'burn' || nv.st === 'fix') { const a = tgAt(nv.T, nv.t1), l = lambert(s.r, a.r, nv.t1 - s.t, b.mu, unit(cross(s.r, s.v))); if (steer(s, l && l.v1, dt)) { nv.n = (nv.n || 0) + 1; nv.st = 'coast'; nv.tc = s.t + (nv.t1 - s.t) * (nv.n < 2 ? .5 : .65); say(s, nv.n < 2 ? 'Летимо навздогін: ' + nv.T.n : 'Корекцію курсу виконано'); } return { burn: true }; }
    if (nv.st === 'coast') { const rv = len(add(e.v, s.v, -1)), t2 = nv.t1 - Math.max(40, burnTime(s, rv) + rv / 1.2); if (s.t >= t2 || d < 3000) { nv.st = 'near'; nv.min = undefined; return { burn: true }; } if (nv.n < 4 && s.t >= nv.tc) { nv.st = 'fix'; nv.min = undefined; return { burn: true }; } return { until: nv.n < 4 ? Math.min(nv.tc, t2) : t2 }; }
    if (nv.st === 'near') {
      e.v = add(e.v, cross(mul(b.pole, prec(b, orbit(nv.T))), e.r)); // точка орбіти зміщується ще й через прецесію
      if (d < 1500 && len(add(e.v, s.v, -1)) < 12) while (s.pay && s.pay.id && cur(s) && !cur(s).pay && s.stages[s.stages.length - 1].pay) { separate(s); s.sepAt = s.t; }
      if (d < 260) { const a = unit(e.v), up = unit(e.r), n = unit(cross(e.r, e.v)); s.dk = { T: nv.T, x: 5.5, y: -4, z: 180, vx: 0, vy: 0, vz: 0, auto: !nv.hand && !(s.mis && s.mis.dk) }; if (s.mis && s.mis.dk) { s.dk.no = s.t + 420; s.mis.dk = 0; say(s, 'Радар стикування відмовив. Ведіть корабель самі стрілками', 'warn'); } s.nav = null; s.mode = 'manual'; s.throttle = 0; say(s, 'До стикувального вузла 180 м'); return { burn: true }; }
      const aim = d - 200, a = accel(s), vm = Math.min(90, Math.max(1.5, Math.sqrt(2 * Math.min(.5, a * .5) * aim) * .8)), V = add(e.v, mul(D, 1 / d), vm), vg = add(V, s.v, -1), m = len(vg), off = m > .15 ? slew(s, unit(vg), 25, dt) : 0; s.throttle = m > .15 && off < 14 && a > 0 ? clamp(m / (a * Math.max(dt, .4)), 0, 1) : 0; return { burn: true };
    }
    return {};
  }
  // Великі кораблі стають до складу борт до борту, як у проєктах заправки на орбіті. Малі підходять носом до вузла
  const flank = (s, T) => !!(T && T.sd && cur(s) && !cur(s).pay && cur(s).dia >= 7);
  // Борти не торкаються: спершу штирі входять у гнізда (м'яке захоплення), потім за 40 с підтягують кораблі й гаки замикаються
  const GAP = 2, dockGap = s => GAP + (s.phase === 'docked' ? s.dkt ? .8 * (1 - smooth01((s.t - s.dkt) / 40)) : 0 : .8), smooth01 = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  const dockV = s => flank(s, s.dk ? s.dk.T : s.dockT) ? .2 : .4; // сотні тонн гальмують дотиком, тому підхід дуже повільний
  function dockPose(s, x, y, z) { const T = s.dk ? s.dk.T : s.dockT, e = tgAt(T, s.t), a = unit(e.v), n = unit(cross(e.r, e.v)), up = cross(a, n).map(q => -q), h = hooks.height(s); if (flank(s, T)) { s.r = add(add(add(e.r, a, -T.H / 2 + y), up, T.sd + cur(s).dia / 2 + dockGap(s) + z), n, x); s.v = e.v.slice(); s.n = n; s.nose = a; s.angle = s.cmd = angleOf(s, s.nose); s.q = s.heat = s.gload = 0; s.throttle = 0; return; } s.r = add(add(add(e.r, a, (T.port || 5) + z + h), n, x), up, y); s.v = e.v.slice(); s.n = n; s.nose = mul(a, -1); s.angle = s.cmd = angleOf(s, s.nose); s.q = s.heat = s.gload = 0; s.throttle = 0; }
  function dockStep(s, h) {
    const k = s.dk, big = flank(s, k.T); if (k.auto) { const w = -clamp(k.z * .035, big ? .08 : .18, 3), f = Math.hypot(k.x, k.y); const lim = k.z < 12 && f > .25 ? 0 : w; k.vz += clamp(lim - k.vz, -.3 * h, .3 * h); ['x', 'y'].forEach(q => { const v = 'v' + q; k[v] += clamp(-k[q] * .09 - k[v], -.12 * h, .12 * h); }); }
    k.x += k.vx * h; k.y += k.vy * h; k.z += k.vz * h; if (k.z > 900 || Math.hypot(k.x, k.y) > 400) { s.dk = null; say(s, 'Відійшли від цілі. Навігатор зблизить знову', 'warn'); return; }
    if (k.z <= 0) { const v = -k.vz, e = Math.hypot(k.x, k.y); if (v <= (big ? .25 : .5) && e < .6) { s.dockT = k.T; s.dk = null; s.phase = 'docked'; s.dkt = big ? s.t : 0; dockPose(s, 0, 0, 0); say(s, 'Стикування! ' + k.T.n, 'good', { dock: k.T.id }); return; } if (v > (big ? 1 : 1.6)) { s.dk = null; return finish(s, 'Зіткнення: ' + v.toFixed(1) + (big ? ' м/с. Підходьте не швидше 0,2 м/с' : ' м/с. Підходьте не швидше 0,4 м/с'), 1); } k.z = .4; k.vz = .25; say(s, e >= .6 ? 'Мимо вузла: спершу зведіть хрестик у центр' : big ? 'Зашвидко: треба до 0,2 м/с' : 'Зашвидко: треба до 0,4 м/с', 'warn'); }
  }
  function undock(s) { if (s.phase !== 'docked') return; s.phase = 'fly'; const T = s.dockT; dockPose(s, 0, 0, 220); s.v = add(s.v, unit(s.v), .8); s.dockT = null; s.nav = null; s.mode = 'pro'; say(s, 'Відстикувалися: ' + T.n, 'sep'); }
  // Розділення «Аполлона» й місячного модуля
  function splitLM(s) {
    while (cur(s) && !cur(s).pay) separate(s); const x = cur(s), P = s.pay; x.dry -= P.lm; P.lm = 0; P.crew = 1; P.look = 'apollo'; P.id = 'apollo'; P.items = [{ id: 'apollo', dia: 3.91, len: 11, look: 'apollo', kind: 'pay', mods: [] }];
    const c = Parts.make(Parts.LM), q = JSON.parse(JSON.stringify(s)); return Object.assign(q, { name: Parts.LM.name, stages: c.stages, si: 0, pay: c.pay, crew: 2, fair: null, hasFair: false, events: [], nav: null, dk: null, sepAt: s.t, mother: s.uid, seen: { ['orb' + s.body]: true }, fails: [], cost: 0, insured: 0 });
  }
  // Порада для ручної посадки на будь-яке тіло
  function landHint(s) {
    const b = B[s.body], alt = len(s.r) - b.R; if (b.gas || b.id === 'sun' || s.phase !== 'fly' || s.nav || s.dk) return null; const o = orbit(s); if (o.pe > (b.atm ? b.atm.top * .8 : 0) || alt > (b.atm ? b.atm.top : Math.max(9e4, b.R * .12))) return null;
    const va = airspeed(s), up = unit(s.r), vr = dot(va, up), vh = len(add(va, up, -vr)); if (vr > 30) return null; const a = accel(s), st = b.atm ? (len(va) < 420 || alt < 2500 ? 'term' : 'entry') : vh < Math.max(3, a * 2) ? 'term' : 'brake', c = Object.assign({}, s, { hand: 1, events: [], nose: s.nose.slice(), seen: {}, nav: { do: 'land', st, rp: b.R }, bs: s.lb || '' });
    if (st === 'brake') { const tb = burnTime(s, vh); if (o.toPe > tb * .5 + 8 && alt > 3000 && o.toPe < o.toAp) return { wait: o.toPe - tb * .5, cmd: 180, thr: 0, st }; }
    navTick(c, 9); s.lb = c.nav ? c.bs : ''; return { cmd: angleOf(s, c.nose), thr: st === 'entry' ? 0 : c.throttle, chute: c.chute && !s.chute, sep: c.si > s.si, st };
  }
  const km = o => Math.round(o.ap / 1000) + ' × ' + Math.round(o.pe / 1000) + ' км';
  // Чекаємо на витку, щоб сісти на денному боці
  // Крилатий корабель сідає на колеса, тож потрібна суша. Проганяємо весь спуск на копії, а тоді шукаємо виток, де під кінцем шляху суха й освітлена земля
  function shoreWait(s, o) {
    const b = B.earth, c = JSON.parse(JSON.stringify(Object.assign({}, s, { events: [], nav: null }))); c.ghost = 1; c.fails = []; startNav(c, { do: 'land', sh: 1 }); let i = 0; for (; i < 9000 && c.phase === 'fly' && !c.roll && len(c.r) - b.R > 900; i++) advance(c, c.nav && c.nav.st === 'fall' ? 20 : 1); if (c.phase !== 'fly' || len(c.r) - b.R > 2000) return dayWait(s, o);
    const n = unit(cross(s.r, s.v)), T = c.t - s.t, u0 = unit(c.r), w = TAU / o.period, dry = (u, t) => { const f = spaceToFixed(b, u, t), la = Math.asin(clamp(f[1], -1, 1)) / DEG, lo = Math.atan2(-f[2], f[0]) / DEG; return [[0, 0], [.25, 0], [-.25, 0], [0, .3], [0, -.3]].every(q => hooks.water(la + q[0], lo + q[1]) < .4) && Math.abs(la) < 62; }; let best = null;
    for (let d = 5; d < 86400; d += 60) { const u = rot(u0, n, w * (d - 5)), t = s.t + d - 5 + T; if (!dry(u, t)) continue; const su = dot(u, unit(mul(Space.abs('earth', t).r, -1))), z = d + (su > .25 ? 0 : 5e4); if (best === null || z < best[0]) best = [z, d]; if (su > .25) break; } return best ? best[1] : dayWait(s, o);
  }
  function dayWait(s, o) { const su = unit(mul(Space.abs(s.body, s.t).r, -1)); const n = unit(cross(s.r, s.v)), dr = (B[s.body].atm ? 132 : 182) * DEG; let bt = 5, bd = -2; for (let i = 0; i < 60; i++) { const dt = 5 + o.period * i / 60, d = dot(rot(unit(kepler(s.r, s.v, dt, B[s.body].mu).r), n, dr), su); if (d > .6) return dt; if (d > bd) { bd = d; bt = dt; } } return bt; }
  // Мала корекція далеко від тіла: та сама енергія, інший перицентр
  const rotAbout = (v, k, a) => add(add(mul(v, Math.cos(a)), cross(k, v), Math.sin(a)), k, dot(k, v) * (1 - Math.cos(a)));
  // Далеко від планети площину підльоту повернути майже задарма. Шукаємо поворот, за якого точка входу ляже на потрібну широту
  function iceTurn(s, rp, la) {
    const b = B[s.body], u = unit(s.r), v0 = trimV(s, rp); let best = null; for (let i = 0; i < 180; i++) { const a = i / 180 * TAU, v = rotAbout(v0, u, a), vv = dot(v, v), e = add(mul(s.r, (vv - b.mu / len(s.r)) / b.mu), v, -dot(s.r, v) / b.mu), l = Math.abs(Math.asin(clamp(dot(unit(e), b.pole), -1, 1))) / DEG, c = Math.abs(l - la) + (a > Math.PI ? TAU - a : a) * 1.5; if (!best || c < best.c) best = { c, a }; } return best.a || .001;
  }
  function trimV(s, rp) {
    const mu = B[s.body].mu, r = len(s.r), v = len(s.v), up = unit(s.r), E = v * v / 2 - mu / r; let n = cross(s.r, s.v); const N = B[s.body].pole; if (len(n) / (r * v) < .02) n = cross(cross(up, N), up); n = unit(n);
    const h = rp * Math.sqrt(Math.max(0, 2 * (E + mu / rp))), vt = Math.min(v, h / r), vr = Math.sqrt(Math.max(0, v * v - vt * vt)); return add(mul(up, dot(s.v, up) >= 0 ? vr : -vr), cross(n, up), vt);
  }

  // ---- Покинутий ступінь: гальмування розрідженим повітрям і сходження з орбіти ----
  const derelict = s => s.kind === 'ship' && s.phase === 'fly' && s.body === 'earth' && !s.pay && !s.keep;
  function sink(s, o) { const pe = o.pe / 1000; if (pe > 1000 || !o.closed) return 0; const x = cur(s), d = x ? x.dia : 2, L = x ? x.len : 4, H = 45e3, r = tab(HI, Math.max(140, pe)), k = o.e < .003 ? 1 : Math.min(1, Math.sqrt(H / (TAU * o.a * o.e))), v = Math.sqrt(B.earth.mu / o.a); return r * v * o.a * 2.2 * d * L * .7 / mass(s) * k; } // втрата великої півосі, м/с
  // Скільки часу ступінь протримається сам
  function lifetime(s) { const o = orbit(s); if (!o.closed) return Infinity; let ra = o.ra, rp = o.rp, t = 0; const R = B.earth.R; for (let i = 0; i < 4000; i++) { const a = (ra + rp) / 2, e = (ra - rp) / (ra + rp); if (rp - R < 141e3 && ra - R < 260e3 || rp - R < 125e3) return t; const da = sink(s, { closed: true, pe: rp - R, a, e }); if (!da) return Infinity; const st = Math.min(4e3, Math.max(500, (rp - R - 120e3) * .04)); t += st / da; if (e > .003) ra -= 2 * st * .97, rp -= st * .06; else ra -= st, rp -= st; if (t > 3e10) return t; } return t; }
  // Коли гальмувати, щоб уламки впали якнайдалі від людей: шукаємо виток найближче до точки Немо в Тихому океані
  function deorbitPlan(s) {
    const o = orbit(s), mu = B.earth.mu, R = B.earth.R; if (!o.closed) return null; const NEMO = latlon(-48.9 * DEG, -123.4 * DEG), have = deltaV(s) * .97; let best = null;
    for (let i = 0; i < 420; i++) { const dt = 260 + (o.e > .05 ? o.toAp + o.period * i : i * 150); if (dt > (o.e > .05 ? 4 * 86400 : 63000)) break; const q = orbAt(s, dt), r = len(q.r), v = len(q.v), need = v - Math.sqrt(2 * mu * (1 / r - 1 / (r + R + 20e3))), dv = Math.min(have, Math.max(5, need)); const V = mul(q.v, 1 - dv / v), p = orb(q.r, V, mu, R); let ok = p.pe < 80e3, u = null, miss = 9, water = 0; if (ok) { const T = p.toPe * (o.e > .05 ? .985 : .72), k = kepler(q.r, V, T, mu); u = spaceToFixed(B.earth, unit(k.r), s.t + dt + T); miss = Math.acos(clamp(dot(u, NEMO), -1, 1)); const la = Math.asin(u[1]) / DEG, lo = Math.atan2(-u[2], u[0]) / DEG; for (const [a, c] of [[0, 0], [4, 0], [-4, 0], [0, 6], [0, -6]]) water += hooks.water(la + a, lo + c) > .5 ? 1 : 0; } const sc = (ok ? 0 : 50) + miss + (5 - water) * 2; if (!best || sc < best.sc) best = { sc, dt, dv, ok, water, u, pe: p.pe }; }
    return best && Object.assign(best, { tb: s.t + best.dt });
  }
  // Де ступінь увійде в щільне повітря, якщо нічого більше не робити; w — чи навколо океан
  function impact(s) { const o = orbit(s), R = B.earth.R; if (!o.closed && dot(s.r, s.v) > 0 || o.pe > 9e4) return null; let lo = 0, hi = Math.max(1, o.toPe); if (len(s.r) > R + 75e3) for (let i = 0; i < 32; i++) { const m = (lo + hi) / 2; len(kepler(s.r, s.v, m, B.earth.mu).r) > R + 75e3 ? lo = m : hi = m; } else lo = 0; const T = lo + 20, u = spaceToFixed(B.earth, unit(kepler(s.r, s.v, T, B.earth.mu).r), s.t + T), la = Math.asin(clamp(u[1], -1, 1)) / DEG, l = Math.atan2(-u[2], u[0]) / DEG; let w = 0; for (const [a, c] of [[0, 0], [3, 0], [-3, 0], [0, 5], [0, -5]]) w += hooks.water(la + a, l + c) > .5 ? 1 : 0; return { la, lo: l, w: w === 5, T: lo }; }
  function deorbit(s) { const p = deorbitPlan(s); if (!p) return null; const q = orbAt(s, p.dt); startNav(s, { do: 'man', tb: p.tb, dv: -p.dv, r: q.r, v: mul(q.v, 1 - p.dv / len(q.v)) }); s.deorb = p.ok ? 1 : 2; return p; }
  // Ступінь розвалюється в щільному повітрі. Для ракети без вантажу це правильний кінець
  function burned(s) { if (s.body !== 'earth') { s.phase = 'end'; s.throttle = 0; s.auto = false; s.nav = null; return say(s, `Апарат згорів в атмосфері: ${B[s.body].name}`, 'bad'); } const u = spaceToFixed(B.earth, unit(s.r), s.t), w = hooks.water(Math.asin(clamp(u[1], -1, 1)) / DEG, Math.atan2(-u[2], u[0]) / DEG) > .5; s.phase = 'end'; s.throttle = 0; s.auto = false; s.nav = null; say(s, w ? s.bk && s.bk.left < 1 ? `${s.bk.left > .6 ? 'Ступінь розпався' : 'Ступінь згорів'}, рештки впали в океан: уціліло ${Math.max(1, Math.round(s.bk.left * 100))}% маси` : 'Ступінь згорів над океаном: сміття на орбіті не лишилося' : 'Ступінь згорів над суходолом. Уламки могли впасти на людей', w ? 'good' : 'warn', { burned: w ? 1 : 2, own: s.md ? 1 : 0 }); }

  // ---- Нагрів обшивки ----
  // Тепловий потік за формулою Саттона—Грейвса; стала залежить від складу повітря
  const KQ = { earth: 1.74e-4, mars: 1.9e-4, venus: 1.9e-4, titan: 1.74e-4, jupiter: 6.6e-5, saturn: 6.6e-5, uranus: 6.6e-5, neptune: 6.6e-5 }, SB = 5.67e-8;
  // Матеріал назустріч потоку: C — теплоємність шару, Дж/(м²·К); m — межа, К; abl — щит, що обвуглюється й забирає тепло
  function wall(s) {
    if (s.kind === 'booster') { const v = (cur(s) && cur(s).vis || []).find(v => v.skin && v.k === 'tank'); return v && v.skin === 'steel' ? { k: 'steel', C: 20000, m: 1650, e: .75 } : { k: 'steel', C: 26000, m: 1600, e: .8 }; } // низ ступеня вкритий теплозахистом біля двигунів

    const x = cur(s), P = s.pay; if (P && P.shield && s.si >= s.stages.length - 1 || x && x.shield && !(P && P.id && !P.emptied && P.id !== 'ssnose' && !P.nod && !P.shield)) { const t = /shuttle|buran/.test(P && P.id || '') || x && x.shield && !x.pay && !(P && P.shield) ? 1 : 0; return t ? { k: 'tile', C: 2600, m: 1950, e: .87 } : { k: 'abl', C: 3400, m: 3350, e: .9 }; }
    const sk = x && (x.vis || []).find(v => v.k === 'tank' && v.skin); if (sk && sk.skin === 'steel') return { k: 'steel', C: 17000, m: 1650, e: .75 }; if (sk && sk.skin === 'carbon') return { k: 'carbon', C: 9000, m: 900, e: .85 }; return { k: 'al', C: 12000, m: 933, e: .6 };
  }
  // Плитка може відірватися від тряски на старті або від жару. Під нею голий метал: сталь зазвичай витримує, алюміній плавиться
  function hole(s, n, why) { const T = s.tl = s.tl || { L: [] }; for (let i = 0; i < n && T.L.length < 8; i++) { const p = T.L[T.L.length - 1]; T.L.push({ u: p ? clamp(p.u + (Math.random() - .5) * .08, 0, 1) : Math.random(), v: p ? clamp(p.v + (Math.random() - .5) * .3, -.8, .8) : Math.random() * 1.2 - .6, T: 300, b: 0, f: .3 + .7 * Math.random() ** 1.6 }); } say(s, why, 'warn', { tile: n }); }
  function tiles(s, w, q, dt) {
    if (s.kind !== 'ship' || s.ghost || s.hand || w.k !== 'tile' && w.k !== 'abl') return; const T = s.tl = s.tl || { L: [] }, tl = w.k === 'tile'; if (T.at === undefined) { T.at = 850 + Math.random() * 450; T.roll = Math.random(); }
    if (!T.d && s.Tw > T.at && dot(s.r, s.v) < 0) { T.d = 1; if (T.roll < (tl ? .36 : .17) * (s.tileR === undefined ? 1 : s.tileR)) hole(s, tl ? 1 + Math.floor(Math.random() * 3) : 1, tl ? 'Відірвалася плитка: гаряче повітря дістало до металу' : 'Від щита відколовся шматок'); }
    if (!T.L.length || s.Tw < 400) return; const st = (cur(s) ? cur(s).vis || [] : []).some(v => v.skin === 'steel'), al = tl && !st, lim = al ? 900 : 1660, C = al ? 7000 : 13000, k = al ? 190 : 45, q1 = q * (tl ? al ? .34 : .84 : .5); T.lim = lim; T.al = al;
    for (const h of T.L) { h.T = clamp(h.T + (q1 * h.f * (1 + Math.min(.6, T.L.length * .08)) - k * (h.T - 320) - (al ? .7 : 1.1) * SB * h.T ** 4) / C * dt, 200, lim + 40); if (h.T > lim) { h.b += dt; if (!T.s) { T.s = 1; say(s, 'Плазма пропалює корпус під плиткою!', 'warn'); } } if (h.T > lim * .82 && T.L.length < 7 && Math.random() < dt * .006) { hole(s, 1, 'Відірвалася ще одна плитка'); break; } }
    if (T.L.some(h => h.b > (al ? 38 : 70))) shatter(s, tl ? 'Плазма пропалила корпус там, де бракувало плитки' : 'Плазма пропалила корпус крізь тріщину в щиті');
  }
  function warm(s, dt) { // температура навітряного й підвітряного боку, К
    if (!s.cap && s.pay && /^(dragonc?|vostok|gemini|soyuz|shenzhou|apollo|orion|crew|starliner)$/.test((Parts.CAT[s.pay.id] || {}).look || '') &&  s.kind === 'ship' && (!cur(s) || cur(s).pay) && s.met > 900 && dot(s.r, s.v) < 0 && s.heat > 2e4) { s.cap = 1; const z = cur(s); if (z && z.pay && !z.boat && !z.sm && !/^dragon/.test(s.pay.id)) { z.sm = 1; z.prop = 0; z.dry *= .62; } say(s, 'Лишилася капсула: службовий відсік згорить окремо', 'sep'); }
    if (s.Tw === undefined) s.Tw = s.Tl = 290; const w = wall(s), x = cur(s), Rn = clamp(Math.max(x && !x.pay ? x.dia : 0, s.pay && s.pay.dia || 0, 1) * (w.k === 'abl' ? 1 : .5), .5, 5), q = (s.heat || 0) / Math.sqrt(Rn), T0 = 230, h = Math.min(dt, .25);
    const f = (T, q, C) => clamp(T + (q - w.e * SB * (T ** 4 - T0 ** 4)) / (C + 4 * w.e * SB * T ** 3 * h) * h, 60, w.k === 'abl' ? 3300 : 4000); s.Tw = f(s.Tw, q, w.C); s.Tl = f(s.Tl, q * (s.mode === 'tumble' ? .3 : .035), 9000); if (s.Tw > (w.k === 'al' ? 480 : 700)) s.char = Math.min(1, (s.char || 0) + dt * (w.k === 'al' ? (s.Tw - 480) / 1.2e4 : (s.Tw - 700) / 9e4)); s.wk = w.k; s.wm = w.m; s.Tx = Math.max(s.Tx || 0, s.Tw); s.Ty = Math.max(s.Ty || 0, s.Tl);
    if (q > 2e3) { const va = airspeed(s), u = unit(va), X = unit(cross(s.nose, s.n)), Z = cross(X, s.nose), L = [dot(u, X), dot(u, s.nose), dot(u, Z)], k = Math.min(1, dt * q / 4e6), o = s.cd || L; s.cd = s.mode === 'tumble' ? mul(o, 1 - k * .5) : add(mul(o, 1 - k), L, k); } tiles(s, w, q, dt); return w;
  }
  // Сліди польоту: гасова сажа лягає на ступінь, що гальмує двигуном назустріч потоку; спека Венери пече фарбу; пил з ґрунту сідає знизу
  const SOOT = { rp: 1, sol: .8, hy: .35, ch4: .22, nh: 0, lh: 0 };
  function marks(s, b, dt) {
    const alt = len(s.r) - b.R, x = cur(s); if (b.atm && x && burning(s) && dot(s.r, s.v) < 0 && s.met > 60 && alt < 9e4) { const pr = press(b, alt); if (pr > 2e-4) { const t = (x.vis || []).find(v => v.k === 'tank'), k = SOOT[t ? t.f : 'hy'] || 0; s.soot = Math.min(1, (s.soot || 0) + dt * k / 75); } }
    if (b.id === 'venus' && alt < 3.5e4) s.bake = Math.min(1, (s.bake || 0) + dt / 1500);
    if (alt < 60 && x && burning(s) && b.id !== 'earth' && !b.gas) { const q = Math.min(1, (s.dst && s.dst.b === b.id ? s.dst.k : 0) + dt * .06); s.dst = { b: b.id, k: q }; }
  }
  // ---- Розвал в атмосфері: кожен уламок летить, гріється й догорає сам ----
  const FR = [ // назва, частка маси, площа на кг, межа плавлення К, частка, що доживає до води
    ['eng', .2, .008, 2740, .55], ['tankA', .26, .03, 933, .12], ['tankB', .2, .034, 933, .1], ['ring', .08, .05, 933, 0], ['copv', .03, .02, 1941, .6], ['copv', .03, .02, 1941, .6], ['pl', .05, .09, 933, 0], ['pl', .04, .11, 933, 0], ['pl', .035, .13, 933, 0], ['pl', .03, .15, 933, 0], ['pl', .025, .17, 933, 0], ['pl', .02, .2, 933, 0]];
  // Скільки двигуна вже зникло: алюміній тане при 660 °C, мідь при 1085, сталь і нікель при 1400, ніобій при 2470
  const MT = [[800, .03], [933, .16], [1200, .27], [1400, .4], [1700, .55], [1900, .66], [2300, .78], [2700, .86]], melt = T => { if (T <= 800) return 0; for (let i = 1; i < MT.length; i++) if (T < MT[i][0]) { const a = MT[i - 1], b = MT[i]; return a[1] + (b[1] - a[1]) * (T - a[0]) / (b[0] - a[0]); } return .86; };
  function shatter(s, why) {
    if (s.bk) return; if (s.ghost) return done(s, why || ''); const b = B[s.body], M = Math.max(300, mass(s) - (cur(s) ? cur(s).prop : 0)), va = unit(airspeed(s)), up = unit(s.r), sd = unit(cross(va, up)); let r = 0; const rnd = () => { r = (r * 9301 + 49297 + (s.uid ? String(s.uid).length * 7 : 0)) % 233280; return r / 233280 - .5; };
    if (s.up) why = ''; // відпрацьований ступінь і має згоріти: це не аварія
    const X = cur(s) && !cur(s).pay ? cur(s) : s.stages[s.stages.length - 1] || {}, V = (X.vis || []).find(v => v.k === 'eng'), EG = Parts.ENG[V && V.eng || X.eng] || {}, nE = clamp(V && V.n || X.n || 1, 1, 3), ME = EG.v && EG.f !== 'lh' ? 2740 : 1720, dE = Math.max(1, (EG.d || 1) * 1.3); // ніобієве сопло тримає 2470 °C, сталь і нікель тануть близько 1450
    const FX = FR.map((f, i) => i ? f : ['eng', .2 / nE, .008, ME, .55]); for (let i = 1; i < nE; i++) FX.push(['eng', .2 / nE, .008 * (1 + .12 * (i % 2 ? 1 : -1)), ME, .55]);
    s.bk = { why: why || '', m0: M, t: 0, join: 1, L: FX.map((f, i) => ({ k: f[0], m: M * f[1], m0: M * f[1], a: f[2] * (i ? 1 : 1), M: f[3], keep: f[4], T: Math.min(s.Tw || 900, f[3]), p: i && f[0] === 'eng' ? add(mul(sd, dE * (i % 2 ? 1 : -1)), up, dE * .4) : [0, 0, 0], J: /eng|tank|copv/.test(f[0]) ? 1 : 0, v: i ? mul(add(add(mul(sd, rnd() * 26), up, rnd() * 26), va, rnd() * 10), f[0] === 'eng' ? .25 : 1) : [0, 0, 0], sp: 1 + Math.abs(rnd()) * 5 })) };
    s.nav = null; s.auto = false; s.throttle = 0; s.md = null; s.mq = 0; s.chute = false; say(s, 'Обшивка плавиться й відривається', 'warn', { shatter: 1 });
  }
  // Вибух: скільки пального лишилося, якого воно виду, на якій висоті
  function blast(s, why, o = {}) {
    const b = B[s.body], alt = len(s.r) - b.R, W = {}; let P = 0; s.stages.slice(s.si).forEach(x => [[x, 1], [x.b, x.b ? x.b.n : 0]].forEach(([y, n]) => { if (!y || !n) return; const m = y.prop * n, t = (y.vis || []).find(v => v.k === 'tank'), f = t ? t.f : (y.vis || []).some(v => v.k === 'solid') ? 'sol' : 'hy'; P += m; W[f] = (W[f] || 0) + m; })); const f = Object.keys(W).sort((a, c) => W[c] - W[a])[0] || 'hy';
    const gnd = alt < 60, M = Math.max(300, mass(s) - P), vN = airspeed(s), up = unit(s.r), sc = clamp(.55 + Math.log10(Math.max(1, P)) * .16, .5, 1.5), H = s.stages.slice(s.si).reduce((a, x) => a + x.len, 0); let r = Math.floor(Math.random() * 233280); const rnd = () => { r = (r * 9301 + 49297) % 233280; return r / 233280; };
    // назва, частка маси, площа на кг, горить, с
    const G = [['tankA', .2, .03, 26], ['eng', .3, .006, 9], ['tankB', .12, .036, 20], ['ring', .06, .06, 12], ['copv', .02, .02, 0], ['copv', .02, .02, 0]]; for (let i = 0; i < 12; i++) G.push(['pl', .02, .05 + rnd() * .12, i % 3 ? 5 + rnd() * 16 : 0]); if (s.hasFair) G.push(['fair', .03, .16, 0], ['fair', .03, .16, 0]);
    const sp = len(vN), v0 = gnd ? [0, 0, 0] : vN; if (gnd) s.v = add(airVel(b, s.r), [0, 0, 0]);
    s.bk = { why, m0: M, t: 0, join: 0, ex: 1, P, f, gnd, alt, cap: 0, L: G.map((g, i) => { let d = unit([rnd() - .5, rnd() - .5, rnd() - .5]); if (gnd && dot(d, up) < .15) d = unit(add(d, up, .4 + Math.abs(dot(d, up)) * 1.4)); const u = (i ? 14 + rnd() * 62 : 4) * sc * (P > 200 ? 1 : .35); return { divert, k: g[0], m: M * g[1], m0: M * g[1], a: g[2], M: /eng|copv/.test(g[0]) ? 2300 : 933, keep: .5, T: 500, p: i ? mul(d, 1 + rnd() * H * .2) : [0, 0, 0], v: i ? mul(d, u) : [0, 0, 0], sp: 1 + rnd() * 6, b: P > 200 || gnd && P > 20 ? g[3] : 0 }; }) };
    if (gnd) s.bk.L[0].v = [0, 0, 0]; s.nav = null; s.auto = false; s.throttle = 0; s.md = null; s.mq = 0; s.chute = false; say(s, why, 'boom', { blast: 1, P, f, gnd, h: H });
  }
  // Гравець не хоче чекати, доки впадуть уламки
  const skipBk = s => { if (s.bk && s.phase === 'fly') { const b = B[s.body]; if (!b.gas && b.atm && len(s.r) - b.R < b.atm.top) { s.r = mul(unit(s.r), b.R + 1); s.v = airVel(b, s.r); if (!s.bk.ex) { s.bk.hit = b.id === 'earth' && Sim_water(null, unit(s.r), s.t) ? 1 : 2; s.bk.vh = 0; } } } if (s.bk && s.phase === 'fly') s.bk.why ? done(s, s.bk.why) : burned(s); };
  function bkStep(s, dt) {
    const b = B[s.body], k = s.bk, O = k.L[0]; k.t += dt; const alt = len(s.r) - b.R, d = b.atm ? rho(b, alt) : 0, g = mul(unit(s.r), -b.mu / len(s.r) ** 2), air = airVel(b, s.r), v0 = add(s.v, air, -1), kq = KQ[b.id] || 1.74e-4;
    // опорний уламок — двигун: камера летить із ним; решта рахується відносно нього
    // Уламок обертається: опір і нагрів рахуються за тим боком, яким він зараз іде проти потоку (циліндр із подовженням q.k)
    const asp = (q, i, v) => { if (k.join && q.J || q.g || (q.w || 1) * dt > .8) return 1; const e = { eng: 1.35, tank: 1.6, fair: 2.4, strut: 4 }[q.k]; if (!e) return 1; const E = i ? [i * 1.3, i * 2.1, i * .7] : [1.3, .4, .9], sn = Math.sin, cs = Math.cos; let y = [-sn(E[2]), cs(E[2]), 0]; y = [y[0] * cs(E[1]) + y[2] * sn(E[1]), y[1], -y[0] * sn(E[1]) + y[2] * cs(E[1])]; y = [y[0], y[1] * cs(E[0]) - y[2] * sn(E[0]), y[1] * sn(E[0]) + y[2] * cs(E[0])]; const n = unit([sn(i * 3.1), cs(i * 1.7), sn(i * 5.3) + .2]), a = q.an || 0, w = add(add(mul(y, cs(a)), cross(n, y), sn(a)), n, dot(n, y) * (1 - cs(a))), c = Math.min(1, Math.abs(dot(w, unit(v)))), F = Math.PI / 4 * c + e * Math.sqrt(1 - c * c); return F / (Math.PI / 4 * (e + .5)); };
    const drag = (q, v) => { const sp = len(v), A = q.a * (q.f || 1) * Math.pow(q.m0 / Math.max(.5, q.m), 1 / 3); const K = .5 * d * sp * 1.1 * A; return mul(v, -K / (1 + K * dt)); }; const a0 = add(g, drag(O, v0)); let hot = 0, left = 0; if (k.join) { if (s.nose) tumble(s, dt); if (k.t > 3 && (alt < (b.id === 'earth' ? 79e3 : 1e9) && k.t > 12 || k.t > 60 || s.q > 6000)) { k.join = 0; say(s, 'Корпус розпався: кожен уламок горить окремо', 'boom0', { shatter: 2 }); } }
    k.L.forEach((q, i) => {
      const v = i ? add(v0, q.v) : v0, sp = len(v), qf = q.f = sp > 1 ? asp(q, i, v) : 1, qs = kq * Math.sqrt(d / .35) * sp ** 3 * .55 * Math.pow(qf, -.25), sT = SB * .7 * (q.T ** 4 - 5e7); q.T += (qs - sT) / ((q.k === 'eng' ? 9000 : 5000) + 4 * SB * q.T ** 3 * dt) * dt; if (q.T > q.M) { const ex = (qs - SB * .7 * q.M ** 4); if (ex > 0) q.m = Math.max(q.m0 * q.keep, q.m - ex * q.a * q.m0 * dt / 9e5); q.T = q.M; } if (k.ex && k.t < q.b && d > 1e-4) q.T = Math.max(q.T, 900 + 350 * Math.sin(k.t * 5 + i)); q.T = Math.max(240, q.T); q.h = qs; q.Tm = Math.max(q.Tm || 0, q.T); { const el = q.k === 'eng' || q.k === 'copv', tg = el ? Math.max(melt(q.T), !k.ex && q.T > q.M - 5 ? .74 : 0) : 1 - (q.m / q.m0 - q.keep) / (1 - q.keep); q.bu = Math.max(q.bu || 0, (q.bu || 0) + Math.max(0, tg - (q.bu || 0)) * Math.min(1, dt / (el ? 9 : .5))); if (el && !k.ex) q.m = q.m0 * (1 - (1 - q.keep) * q.bu); } q.w = (q.w === undefined ? q.sp * (i ? 1 : .35) : q.w); q.an = (q.an || 0) + (k.join && q.J || q.g ? 0 : q.w * Math.min(dt, .1)); if (q.m < q.m0 * .02 && !q.off) q.off = 1; if (q.g) { q.v = mul(v0, -1); q.p = add(q.p, q.v, dt); } else if (i && !q.off && !(k.join && q.J)) { const a = add(add(g, drag(q, v)), a0, -1); q.v = add(q.v, a, dt); q.p = add(q.p, q.v, dt); if (k.ex && dot(add(s.r, q.p), unit(s.r)) < b.R + .5) q.g = 1; } if (!q.off) { hot = Math.max(hot, q.T); left += q.m; }
    });
    if (k.ex && (k.down || k.gnd && k.t > .2 || alt < 2 && dot(v0, s.r) < 0)) { if (!k.down) { k.down = k.t; O.g = 1; s.site0 = spaceToFixed(b, unit(s.r), s.t); } const F = siteFrame(b, s.site0, s.t + dt); s.r = add(F.r, F.up, 1); s.v = airVel(b, F.r); } else { s.r = add(s.r, add(s.v, a0, dt / 2), dt); s.v = add(s.v, a0, dt); } s.t += dt; s.met += dt; s.q = .5 * d * len(v0) ** 2; s.heat = kq * Math.sqrt(d) * len(v0) ** 3; s.gload = len(drag(O, v0)) / G0; s.Tw = O.T; s.Tl += ((k.join ? .8 : .3) * O.T - s.Tl) * Math.min(1, dt * .15); k.left = left / k.m0;
    if (k.ex) { s.angle = angleOf(s, s.nose); if (k.down && k.t - k.down > (k.gnd ? 16 : 9) || k.t > 900 || k.alt > (b.atm ? b.atm.top : 1e9) && k.t > 26) done(s, k.why); return; }
    s.angle = angleOf(s, s.nose); if (!k.cold && k.t > 8 && O.T < 1150 && len(v0) < 900) k.cold = k.t; if (b.gas ? alt < 1500 || k.t > 8 && (alt < 37e3 || len(v0) < 900) : dot(add(s.r, v0, dt * .5), s.r) / len(s.r) < b.R + 1.5 || b.atm && alt > b.atm.top * 1.1) { if (!b.gas && alt < 2e3) { s.r = mul(unit(s.r), b.R + 1); s.v = airVel(b, s.r); k.hit = b.id === 'earth' && Sim_water(null, unit(s.r), s.t) ? 1 : 2; k.vh = len(v0); } const p = Math.round(k.left * 100); s.bkP = p; if (k.why) done(s, k.why); else burned(s); }
  }
  // Покинутий ступінь без керування перекидається, а щільніше повітря розвертає його важким двигуном уперед
  function tumble(s, dt) { const va = airspeed(s), to = mul(unit(va), -1), x = cross(s.nose, to); if (!s.om) s.om = add(mul(s.n, .05), unit(s.r), .02); const K = Math.min(1.6, s.q * .0022), D = .12 + Math.min(.5, s.q * 4e-4); s.om = add(mul(s.om, 1 - (s.q > 2 ? D * .25 : 0) * dt), x, K * dt); const w = len(s.om); if (w > .8) s.om = mul(s.om, .8 / w); if (w > 1e-5) s.nose = unit(rot(s.nose, mul(s.om, 1 / w), Math.min(w, .8) * dt)); }

  // ---- Інтегрування ----
  const r_ = s => s.r;
  function rk(s, dt) {
    const b = B[s.body], alt0 = len(s.r) - b.R; if (s.bk) return bkStep(s, dt);
    if (s.hitQ && s.t >= s.hitQ.at) { const h = s.hitQ; s.hitQ = null; bump(s, h); if (s.phase !== 'fly' || s.bk) return; } const nose0 = s.nose;
    if (s.mid && s.phase === 'fly') { s.auto = false; s.nav = null; s.throttle = 0; }
    if (s.kind === 'ship' && !s.pay && b.id === 'earth' && (s.mid || s.met > 1500) && !s.auto && !s.nav && s.throttle <= 0 && alt0 < 135e3) { s.mode = 'tumble'; tumble(s, dt); }
    if (s.auto) (s.kind === 'booster' ? boosterGuide : guide)(s, dt);
    if (s.auto && s.kind === 'ship') { const y = cur(s), q = y && y.b; if (q && s.q > 200 && q.prop - (q.reserve || 0) < q.cap * .07 && len(airspeed(s)) > 300) s.cmd = angleOf(s, unit(airspeed(s))); } // перед відділенням бічних ніс іде точно за потоком, щоб блоки розійшлися рівно
    if (s.mode === 'aim' && s.kind === 'booster') { const c = Object.assign({}, s, { events: [], auto: true, hand: 1, nose: s.nose.slice() }); boosterGuide(c, dt); s.bs = c.bs; s.tb = c.tb; s.vm = c.vm; if (c.bs === 'coast') { const va = airspeed(s); slew(s, unit(mul(va, -1)), 6, dt); } else slew(s, c.nose, 9, dt); }
    else if (s.mode === 'pro' || s.mode === 'ret') pivot(s, mul(progradeVec(s), s.mode === 'pro' ? 1 : -1), dt);
    else if (s.mode === 'manual' && !(s.auto && s.kind === 'booster')) { const f = frame(s), c = s.cmd * DEG; const y = s.auto && s.yaw || 0, h = y ? add(mul(f.h, Math.cos(y)), s.n, Math.sin(y)) : f.h; pivot(s, add(mul(h, Math.cos(c)), f.up, Math.sin(c)), dt); }
    if (s.phase !== 'fly') return; if (s.om || cur(s) && (cur(s).ec || cur(s).dead || cur(s).b && (cur(s).b.ec || cur(s).b.pj))) twist(s, nose0, dt);
    if (s.chute && b.atm) { const w = s.wnd && wind(s, s.r), va = w ? add(airspeed(s), w, -1) : airspeed(s); if (len(va) > 2) { const k = Math.min(1, dt * 1.2); s.chN = unit(add(mul(s.chN || s.nose, 1 - k), unit(va), -k)); s.nose = s.chN; } } else if (s.chN) s.chN = null; // купол летить разом із вітром і тягне проти потоку повітря, тож капсула висить рівно
    s.angle = angleOf(s, s.nose); if (s.mode !== 'manual') s.cmd = s.angle;
    const x = cur(s), P0 = power(s, press(b, alt0)), m0 = mass(s), u = s.nose, dia = Math.max(x ? x.dia : 0, s.hasFair ? s.fair.dia : 0, s.pay && s.pay.crew ? 4.6 : s.pay && s.pay.shield ? s.pay.sd || 4.2 : 1.5), L = s.stages.slice(s.si).reduce((a, y) => a + y.len, 4), A = Math.PI * dia * dia / 4;
    // Широке сопло біля землі: повітря заходить усередину, потік відривається від стінок і трясе сопло, доки воно не лусне
    if (x && !x.vb && !x.pay && !x.solid && x.prop > 0 && s.throttle > 0 && !(x.air && x.b) && !s.ghost) { const E = Parts.ENG[x.eng]; if (E && E.v && E.sl < E.vac * .5 && press(b, alt0) > .3) { x.vs = (x.vs || 0) + dt; if (x.vs > .4 && !x.vw) { x.vw = 1; say(s, 'Сопло для космосу трясе: біля землі тиск повітря відриває потік від стінок', 'warn'); } if (x.vs > 4) { x.vb = 1; x.vac *= .3; x.sl *= .1; say(s, 'Сопло зруйноване: цей двигун не для старту біля землі', 'warn', { fault: x.eng }); } } }
    if (x && s.throttle > 0 && P0.T > 0 && !s.ghost) { if (x.solid) x.lit = 1; if (x.b && x.b.solid) x.b.lit = 1; } const flow = P0.f + P0.fb * (x && x.b ? x.b.n : 0), k = P0.T > 0; let drag0 = 0; const snd = sound(b, alt0);
    const nk = b.atm && alt0 < 9e4 ? noseK(s) : 1; const acc = (r, v, tt) => {
      const rm = len(r), alt = rm - b.R, m = m0 - flow * tt; let a = mul(r, -b.mu / (rm * rm * rm));
      if (k) a = add(a, u, power(s, press(b, alt)).T / m);
      if (glide) a = add(a, glide); const d = rho(b, alt); if (d > 0) {
        const wv = s.wnd && wind(s, r), va0 = add(v, airVel(b, r), -1), va = wv ? add(va0, wv, -1) : va0, sp = wing ? 0 : len(va), c = sp > 1 ? dot(va, u) / sp : 1, s2 = Math.max(0, 1 - c * c);
        const D = .5 * d * sp * ((c < -.5 ? 1.25 : cdn(sp / snd, nk)) * A * (x && x.b ? 1.8 : 1) * Math.abs(c) + 1.1 * s2 * dia * L + (s.chute ? Math.min(s.pay.chute, 4 * G0 * m / Math.max(1, .5 * d * sp * sp)) : 0)); a = add(a, va, -D / m);
        if (!tt) { drag0 = D * sp / m; s.q = .5 * d * sp * sp; s.bend = s.q * Math.sqrt(s2); s.heat = (KQ[b.id] || 1.74e-4) * Math.sqrt(d) * sp ** 3; }
      } else if (!tt) s.q = s.heat = s.bend = 0;
      return a;
    };
    let glide = null; if ((b.id === 'mars' || s.pay && s.pay.wings && alt0 > 24000 && b.id === 'earth') && s.kind === 'ship' && s.pay && s.pay.shield && !P0.T && !s.chute && s.q > (b.id === 'mars' ? 150 : 5)) { // капсула летить під кутом і має підіймальну силу 0,24 від опору, як марсоходи NASA
      const va = airspeed(s), sp = len(va), up = unit(s.r), w = dot(va, up); if (sp > 380 && w < -25) glide = mul(unit(add(up, va, -w / (sp * sp))), .5 * rho(b, alt0) * sp * sp * (b.id === 'mars' ? .3 * A : 250) / m0 * clamp((-w - 25) / 80, 0, 1)); if (b.id === 'earth') { const e = unit(va); glide = add(glide || [0, 0, 0], e, -.5 * rho(b, alt0) * sp * sp * 230 / m0); drag0 = 0; } }
    if (!glide && b.id === 'mars' && s.kind === 'ship' && x && x.shield && !x.pay && !(s.pay && (s.pay.shield || s.pay.wings)) && !P0.T && s.q > 60) { const va = airspeed(s), sp = len(va), c = dot(va, u) / Math.max(1, sp); if (sp > 380 && Math.abs(c) < .8) { // Starship летить животом під кутом: підіймальна сила близько третини опору тримає його у верхніх шарах, поки не загальмує
      const up = unit(s.r), w = dot(va, up); if (w < -10) glide = mul(unit(add(up, va, -w / (sp * sp))), .5 * rho(b, alt0) * sp * sp * .36 * dia * L / m0 * clamp((-w - 10) / 60, 0, 1)); } }
    const wing = s.pay && s.pay.wings && b.atm && s.si >= s.stages.length - 1 && !s.hasFair && s.met > 900 && alt0 < 24000 && !P0.T; if (glide) ; else if (wing) { const va = airspeed(s), sp = len(va), up = unit(s.r), w = dot(va, up), g = Math.asin(clamp(w / Math.max(1, sp), -1, 1)), S = s.pay.wings, q = .5 * rho(b, alt0) * sp * sp, sink = alt0 < 480 ? Math.max(1.15, alt0 * .105) : sp * .33, gc = -Math.asin(clamp(sink / Math.max(30, sp), 0, .8)), aw = Math.min(q * S * 1.15 / m0, Math.max(0, (gc - g) * sp * .9 + b.g * Math.cos(g))), cl = aw * m0 / Math.max(1, q * S), e = unit(va), L = unit(add(up, e, -dot(up, e))), eas = sp * Math.sqrt(rho(b, alt0) / b.atm.rho0), Mx = sp / snd, brk = s.fl ? 0 : clamp((eas - 146) / 26, 0, 1) * .11; s.sbr = brk / .11; glide = add(mul(L, aw), e, -q * S * (.05 + .05 * clamp((Mx - .85) / .25, 0, 1) + brk + (s.gear ? .015 : 0) + .16 * cl * cl) / m0); s.nose = unit(add(e, L, clamp(.03 + cl * .2, .05, .24))); s.glide = 1; if (b.id === 'earth' && !s.ghost && !s.rwp && alt0 < 9000) { const c = JSON.parse(JSON.stringify(Object.assign({}, s, { events: [] }))); c.ghost = 1; c.fails = []; for (let i = 0; i < 9000 && c.phase === 'fly' && !c.roll; i++) advance(c, .25); if (c.roll) { const u1 = unit(c.r), va = airspeed(c); s.rwp = { u: spaceToFixed(b, u1, c.t), h: spaceToFixed(b, unit(add(va, u1, -dot(va, u1))), c.t), w: Sim_water(null, u1, c.t) ? 1 : 0 }; } else s.rwp = { no: 1 }; } if (alt0 < 480 && !s.fl) { s.fl = 1; say(s, 'Вирівнюємо: 150 м/с, далі м’яко до смуги'); } if (alt0 < 95 && !s.gear) { s.gear = 1; say(s, 'Шасі випущено'); } } else if (s.kind === 'booster' && s.fins && s.tgt && s.q > 300 && alt0 > 260 && (s.bs === 'fall' || s.bs === 'burn')) { // решітчасті стерна
      if (!s.fp || !s.fp.u || s.t - s.fpt > 1) { s.fp = foresee(s); s.fpt = s.t; const G = siteFrame(b, s.tgt, s.t), P = siteFrame(b, s.fp.u, s.t), T = Math.max(4, s.fp.T); s.steerA = mul(add(G.r, P.r, -1), 3.2 / (T * T)); const m1 = len(s.steerA); if (m1 > 9) s.steerA = mul(s.steerA, 9 / m1); }
      const m1 = len(s.steerA), mx = s.q * L * dia * .42 / m0; glide = m1 > mx ? mul(s.steerA, mx / m1) : s.steerA; }
    const r = s.r, v = s.v, h = dt / 2, a1 = acc(r, v, 0), v2 = add(v, a1, h), a2 = acc(add(r, v, h), v2, h), v3 = add(v, a2, h), a3 = acc(add(r, v2, h), v3, h), v4 = add(v, a3, dt), a4 = acc(add(r, v3, dt), v4, dt);
    s.r = add(r, add(add(v, v4), add(v2, v3), 2), dt / 6); s.v = add(v, add(add(a1, a4), add(a2, a3), 2), dt / 6);
    s.gload = Math.abs(P0.T / m0 + (dot(airspeed(s), u) < 0 ? drag0 : -drag0)) / G0 + (glide ? len(glide) / G0 : 0); s.t += dt; s.met += dt;
    if (x) { x.prop = Math.max(0, x.prop - P0.f * dt); if (x.b) { const q = x.b; if (q.pj) { const kb = (q.solid ? 1 : s.throttle) * q.vac / (q.isp * G0) * dt; if (P0.fb > 0) ixOf(q).forEach(j => { q.pj[j] = Math.max(0, q.pj[j] - kb * sideK(q, j)); }); q.prop = ixOf(q).reduce((a, j) => a + q.pj[j], 0) / q.n; } else q.prop = Math.max(0, q.prop - P0.fb * dt); } }
    if (b.atm && !s.ghost && (s.heat > 500 || s.Tw > 320)) warm(s, dt); if (!s.ghost) marks(s, b, dt); checks(s, b, m0);
  }
  // Відмови: один двигун зі зв'язки або вибух
  function faults(s, x) {
    if (!s.fails) return; for (const f of s.fails) { if (f.done || f.si !== s.si) continue; const y = f.side ? x && x.b : x; if (!y || y.pay || 1 - y.prop / y.cap < f.at || !(s.throttle > 0 || lit(y))) continue; f.done = 1; const N = f.side ? (y.en || 1) * y.n : y.n, nm = Parts.ENG[y.eng] ? Parts.ENG[y.eng].n : 'Прискорювач';
      if (f.kind === 'soft' && N >= 5) { y.vac *= (N - 1) / N; y.sl *= (N - 1) / N; if (!f.side && y.n > 1) { const L = Array.from({ length: y.n }, (_, i) => i).filter(i => !(y.dead || []).includes(i)); y.dead = (y.dead || []).concat(L[Math.floor(Math.random() * L.length)]); } say(s, 'Відмова одного двигуна «' + nm + '». Летимо на решті', 'warn', { fault: y.eng }); }
      else { s.cause = { eng: y.eng, si: f.si, side: f.side, n: nm, q: f.q }; if (s.pay && s.pay.crew && s.pay.chute) { rescue(s, 'Вибух! Система порятунку відвела капсулу'); } else { s.boom = 1; finish(s, 'Вибух двигуна «' + nm + '»'); } return; } }
  }
  const Sim_burn = s => s.throttle > 0;
  function checks(s, b) {
    if (s.fails && s.phase === 'fly') { faults(s, cur(s)); if (s.phase !== 'fly') return; } const x = cur(s), alt = len(s.r) - b.R, E = b.id === 'earth';
    if (x && x.b && x.b.prop <= (x.b.reserve || 0)) { x.b.cut = 1; separate(s); }
    else if (x && x.prop <= (s.kind === 'ship' && !s.nav ? x.reserve || 0 : 0) && s.kind === 'ship' && s.phase === 'fly') { const nxt = s.stages[s.si + 1]; if (nxt) separate(s); else if (once(s, 'dry')) { s.throttle = 0; if (s.auto) s.auto = false; if (!s.chute && !s.glide) say(s, 'Паливо скінчилося: далі лише балістика', 'warn'); } }
    if (s.hasFair && (E ? alt > 110e3 : true)) { /* автопілот скидає сам, як бортовий комп’ютер; у ручному режимі вирішує гравець */ if (s.auto || s.nav || s.ghost || !E) { s.hasFair = false; say(s, 'Обтічник скинуто', 'fair'); } }
    if (s.q > s.maxQ) s.maxQ = s.q; else if (s.kind === 'ship' && !s.aborted && E && s.maxQ > 8000 && s.q < s.maxQ * .93 && s.met < 300 && once(s, 'mq')) { say(s, 'Max Q пройдено: ' + Math.round(s.maxQ / 1000) + ' кПа'); const top = s.stages[s.stages.length - 1], ts = s.pay && s.pay.wings || top && top.shield && !top.pay; if (ts && !s.ghost && Math.random() < .14 * (s.tileR === undefined ? 1 : s.tileR)) { hole(s, 1 + Math.floor(Math.random() * 2), 'Камери помітили: від обшивки щось відлетіло'); s.tl.up = 1; } }
    if (E && s.kind === 'ship' && alt > 100e3 && once(s, 'space')) say(s, 'Лінія Кармана, 100 км: ви в космосі');
    if (E && s.kind === 'ship' && !s.nav && s.met < 1500 && alt < 14e4) { const y = layer(alt); if (y[2] && once(s, 'ly' + y[1])) say(s, y[2]); }
    const shield = x ? x.shield : s.pay && s.pay.shield;
    if (s.kind === 'ship' && shield && s.tps && s.heat > 1e4 && b.atm) s.hl = (s.hl || 0) + s.heat * (s.t - (s.hT || s.t)) / 1e6; s.hT = s.t; if (s.kind === 'ship' && shield && s.tps && s.hl > s.tps.load && s.heat > 2e5) return shatter(s, 'Теплозахист вигорів наскрізь: ' + b.name);
    if (!shield && s.Tw > (s.wm || 933) && s.heat > 5e4 && !(s.kind === 'ship' && s.met < 1500 && Sim_burn(s))) return shatter(s, E && s.kind === 'ship' && !s.pay ? '' : s.kind === 'booster' ? 'Ступінь згорів в атмосфері' : 'Ракета згоріла в атмосфері');
    if (E && s.kind === 'ship' && !s.pay && s.met > 1500 && alt < 58e3) return shatter(s);
    if (s.heat > (shield ? s.kind === 'ship' && s.tps ? s.tps.lim : 3e7 : 1.1e6)) return shatter(s, s.kind === 'booster' ? 'Ступінь згорів в атмосфері' : shield ? 'Теплозахист не витримав: ' + b.name : 'Ракета згоріла в атмосфері');
    if (s.kind === 'ship' && E && !s.hasFair && s.pay && s.pay.id && !s.pay.crew && !s.pay.shield && !(s.pay.caps || []).includes('nofair') && s.q > 9000 && once(s, 'bare')) { s.pay.broken = 1; say(s, 'Потік зруйнував супутник: потрібен обтічник', 'warn'); }
    if (s.strF && s.q > s.strF) return finish(s, 'Корпус не витримав навантаження');
    if (s.kind === 'ship' && !shield && s.bend > 16000 || s.kind === 'ship' && s.hasFair && s.bend > 16000) return finish(s, 'Ракету зламав потік: завеликий кут до курсу');
    if (b.gas && alt < b.atm.H) { say(s, 'Зонд передав дані з атмосфери: ' + b.name, 'good', { probe: b.id }); return finish(s, 'Тиск розчавив апарат. Поверхні тут немає', 1); }
    if (b.id === 'sun' && alt < 3 * b.R) return finish(s, 'Сонце розплавило апарат');
    if (alt <= (s.hold && s.tgt && lateral(s, alt, 0).d < 60 ? s.hold : 0)) { const va = airspeed(s), sp = len(va), sink = -dot(va, unit(s.r)); if (s.met - (s.liftAt || 0) < 8 && sink < 3) { s.r = mul(unit(s.r), b.R); if (sink > 0) s.v = airVel(b, s.r); } else { s.r = mul(unit(s.r), b.R); touchdown(s, sp); } }
    if (s.np && s.auto) ; else if (alt > 60e3 && s.met < 1500 && E && s.kind === 'ship' && !s.nav) s.n = unit(add(s.n, unit(cross(s.r, s.v)), .02)); else if (s.nav || alt > 60e3) s.n = unit(cross(s.r, s.v));
    orbitCheck(s, b);
  }
  function orbitCheck(s, b) {
    if (s.kind !== 'ship' || s.phase !== 'fly' || (burning(s) && s.auto)) return; if (burning(s)) return; const o = orbit(s);
    if (o.closed && o.rp > b.R + (b.atm ? b.atm.top * .95 : 0) && o.ra < b.soi && b.id !== 'sun' && once(s, 'orb' + b.id)) say(s, 'Орбіта: ' + b.name + ', ' + km(o), 'good', { orbit: b.id });
  }

  function toBody(s, id) { // перехід у сферу дії іншого тіла
    const b = B[s.body]; if (B[id].p === s.body) { const e = rel(id, s.t); s.r = add(s.r, e.r, -1); s.v = add(s.v, e.v, -1); } else { const e = rel(s.body, s.t); s.r = add(s.r, e.r); s.v = add(s.v, e.v); }
    const up = B[id].p !== s.body; s.body = id; s.n = unit(cross(s.r, s.v)); s.seen['orb' + id] = false; say(s, id === 'sun' ? 'Міжпланетний простір' : 'Сфера дії: ' + B[id].name, 'soi', up ? {} : { arrive: id });
  }

  // Просуває апарат на dt; повертає фактично пройдений час
  function advance(s, dt, budget = 500) {
    const t0 = s.t, end = s.t + dt; let it = 0;
    while (s.t < end - 1e-6 && it++ < budget * 20) {
      const b = B[s.body];
      if (s.phase === 'end') { // рештки лежать на місці й обертаються разом із планетою
        if (!b.gas && s.body !== 'sun' && len(s.r) - b.R < 200) { const h = len(s.r) - b.R; if (!s.sitE) s.sitE = spaceToFixed(b, unit(s.r), s.t); s.t = end; const F = siteFrame(b, s.sitE, end); s.r = add(F.r, F.up, h); s.v = airVel(b, F.r); } else s.t = end; break; }
      if (s.phase === 'docked') { s.t = end; s.met += end - t0; dockPose(s, 0, 0, 0); break; }
      if (s.dk) { const h = Math.min(end - s.t, .1); dockStep(s, h); s.t += h; s.met += h; if (s.dk) dockPose(s, s.dk.x, s.dk.y, s.dk.z); it--; continue; }
      if (s.phase === 'pad' || s.phase === 'landed') { s.t = end; if (s.phase === 'landed') { s.met += end - t0; if (s.ipl) plantStep(s, end - t0); } if (s.phase === 'landed' && s.how === 'tower' && s.tgt) { const k = Math.min(1, (end - t0) * 1.4); s.site = unit(add(mul(s.site, 1 - k), s.tgt, k)); } // руки вежі підтягують ступінь на вісь стола
      const f = siteFrame(b, s.site, s.t); s.r = s.hold ? add(f.r, f.up, s.hold) : f.r; s.v = airVel(b, f.r); s.nose = f.up; if (s.rwy && s.rwh) { const d = fixedToSpace(b, s.rwh, s.t); s.nose = unit(add(d, f.up, -dot(d, f.up))); } if (s.phase === 'pad') { const a = s.azimuth * DEG; s.n = unit(cross(f.up, add(mul(f.east, Math.sin(a)), f.south, -Math.cos(a)))); } break; }
      if (s.bk) { rk(s, Math.min(end - s.t, len(s.r) - b.R < 2e3 || s.bk.t < 3 ? .05 : .12)); continue; }
      if (s.roll) { rollout(s, Math.min(.05, end - s.t)); continue; }
      const left = end - s.t, alt = len(s.r) - b.R, low = b.atm ? alt < b.atm.top : alt < 0, big = s.exp && alt > 1.2e5 ? clamp((alt + b.R) / Math.max(1, len(s.v)) / 400, .2, 12) : 0; // міжпланетний корабель розганяється годинами: крок росте разом із простором навколо
      let N = {}; if (s.nav) { N = navTick(s, Math.min(left, low || s.nav.st === 'brake' || s.nav.st === 'term' ? .05 : big || .2)); if (s.phase !== 'fly') continue; }
      const fire = burning(s);
      if (fire || low || N.burn || s.auto) { const fine = low && (!b.atm || alt < b.atm.top * .75) || s.auto || alt < 20000 || (s.nav && (s.nav.st === 'brake' || s.nav.st === 'term')); rk(s, Math.min(left, big ? big : s.ghost ? alt > 3000 ? .25 : .1 : fine ? .05 : .2)); continue; }
      if (it > budget) break;
      // Політ без тяги: точний крок за Кеплером, обмежений найближчою подією
      const o = orbit(s), v = len(s.v), r = alt + b.R; let h = left; if (N.until) h = Math.min(h, Math.max(1e-3, N.until - s.t));
      let dk = derelict(s) && !s.nav ? sink(s, o) : 0; if (s.pay && !s.exp && !s.dk && s.kind === 'ship' && s.body === 'earth' && o.pe > b.atm.top && o.pe < 6e5 && o.closed) { const S = sink(s, o); if (S) { const x = cur(s); h = Math.min(h, 3e3 / S); const dv = S * h * v / (2 * o.a); if (!s.pwd && x && x.isp && x.prop > 0 && deltaV(s) > 3 + dv) x.prop = Math.max(0, x.prop - mass(s) * dv / (x.isp * 9.80665)); else if (s.pwd || !s.pay.crew) dk = S; } } if (dk) h = Math.min(h, Math.max(30, 1500 / dk));
      const top = b.atm ? b.atm.top : 0; if (o.pe < top) h = Math.min(h, Math.max(.2, (alt - top) / Math.sqrt(v * v + 2 * b.mu * Math.max(0, 1 / (b.R + top) - 1 / r)) * .98));
      if (o.ra > b.soi) h = Math.min(h, Math.max(1, (b.soi - r) / v * .98 + .5));
      for (const k of b.kids) { const K = B[k]; if (o.ra < K.a * .8 - K.soi && o.closed) continue; if (o.rp > K.a * 1.3 + K.soi) continue; const e = rel(k, s.t), d = len(add(s.r, e.r, -1)), rv = len(add(s.v, e.v, -1)); if (d > K.soi) h = Math.min(h, Math.max(K.soi / (rv * 60) + .5, (d - K.soi) / (v + len(e.v) + 1) * .7)); }
      const q = kepler(s.r, s.v, h, b.mu); if (dk) { const a2 = o.a - dk * h, r1 = len(q.r); if (2 / r1 > 1 / a2) q.v = mul(q.v, Math.sqrt(b.mu * (2 / r1 - 1 / a2)) / len(q.v)); } if (!isFinite(q.r[0])) { done(s, 'Втрачено зв’язок'); break; } const w = prec(b, o) * h; s.r = q.r; s.v = q.v; if (w) { s.r = rot(s.r, b.pole, w); s.v = rot(s.v, b.pole, w); } s.n = unit(cross(s.r, s.v)); s.t += h; s.met += h; s.q = s.heat = 0; s.gload = 0;
      if (s.mode === 'pro' || s.mode === 'ret') pivot(s, mul(unit(s.v), s.mode === 'pro' ? 1 : -1), h); else if (s.mode === 'manual') { const f = frame(s), c = s.cmd * DEG; pivot(s, add(mul(f.h, Math.cos(c)), f.up, Math.sin(c)), h); } s.angle = angleOf(s, s.nose);
      if (alt < 0 && !b.atm) { touchdown(s, len(airspeed(s))); continue; }
      if (len(s.r) >= b.soi && dot(s.r, s.v) > 0) { toBody(s, b.p); continue; }
      let hit = 0; for (const k of b.kids) { if (s.exp && b.id !== 'sun' && k !== s.exk) continue; const e = rel(k, s.t), d = add(s.r, e.r, -1), dv = add(s.v, e.v, -1); if (len(d) < B[k].soi && dot(d, dv) < 0) { toBody(s, k); hit = 1; break; } } if (hit) continue;
      if (b.id === 'sun') { if (alt < 3 * b.R) { finish(s, 'Сонце розплавило апарат'); break; } if (r > 122 * Space.AU && once(s, 'helio')) say(s, 'Геліопаузу пройдено: ви в міжзоряному просторі!', 'good', { stars: 1 }); }
      orbitCheck(s, b);
    }
    return s.t - t0;
  }
  // Вивести вантаж на поточній орбіті: повертає запис супутника
  function deploy(s, rel) {
    if (s.phase !== 'fly' || !s.pay || !s.pay.id || s.pay.crew || s.pay.legs || s.pay.broken || s.pay.emptied) return null; const o = orbit(s), b = B[s.body]; if (!o.closed || o.rp < b.R + (b.atm ? b.atm.top : 0) || o.ra > b.soi) return null;
    const own = s.stages.some(x => x.pay), P = s.pay; if (own) { s.nosp = 1; while (cur(s) && !cur(s).pay) separate(s); s.nosp = 0; s.done = true; } s.hasFair = false;
    const q = { pay: P.id, name: P.n, look: P.look, count: P.count || 0, caps: P.caps, inc: P.inc || 0, mods: P.mods, items: P.items, body: s.body, r: s.r.slice(), v: s.v.slice(), t: s.t, sh: 1 }; { const R = rel || { d: 30 + s.stages.slice(s.si).reduce((a, x) => a + (x.len || 0), 0), v: .5 }; q.r = add(q.r, s.nose, R.d); q.v = add(q.v, s.nose, Math.max(.3, R.v)); }
    say(s, 'Виведено: ' + P.n + ', ' + km(o), 'good', { deploy: P.id, caps: P.caps, mass: P.total, count: P.count || 1, body: s.body, ap: o.ap, pe: o.pe, inc: o.inc }); if (P.id === 'ssnose') { Object.assign(q, { pay: 'starlink', name: 'Супутники зі Starship', look: 'starlink', count: 20, items: null }); s.events[s.events.length - 1].m = 'Виведено: ' + q.name + ', ' + km(o); P.emptied = 1; P.left = 0; P.door = 0; P.cargo = 0; } // ніс лишається на кораблі
    else if (!own) s.pay = null; else { const k = (P.items || []).filter(i => i.kind !== 'pay' || (Parts.CAT[i.id] || {}).eng); if (k.length && k.length < P.items.length) { q.items = P.items.slice(); P.items = k; } delete P.left; P.dep = 1; } return q;
  }
  // Дозаправка на орбіті: лише метанові (і ядерні водневі) кораблі з портом. Гасові й гіпергольні ступені так не заправляють
  const canFuel = x => !!x && !x.pay && Parts.refuelable(x), tanks = (s, all) => s.stages.slice(s.si).filter(x => all || canFuel(x));
  const thirst = s => canFuel(cur(s)) ? tanks(s).reduce((a, x) => a + (x.cap - x.prop) / 1000, 0) : 0, TANKER = 150;
  function refuel(s, all) { s.throttle = 0;  tanks(s, all).forEach(x => { x.prop = x.cap; }); { const h = gas(s); h.rg = h.rgc; } s.seen.dry = false; say(s, 'Баки повні', 'good'); }
  // Скільки чекати до наступної події, с
  // Де стоїть глядач: 3 км від стартового столу, на кораблі біля платформи або неподалік від місця посадки
  function watcher(s) {
    const b = B[s.body]; if (b.gas || b.id === 'sun' || !s.phase || s.phase === 'end' || s.phase === 'docked') return null; const at = (u, e, n) => { const E = unit(cross([0, 1, 0], u)), N = cross(u, E); return unit(add(add(u, E, e / b.R), N, n / b.R)); }, alt = len(s.r) - b.R, sub = spaceToFixed(b, unit(s.r), s.t), far = p => Math.acos(clamp(dot(p, sub), -1, 1)) * b.R;
    if (b.id === 'earth' && s.padSite && (s.kind === 'ship' ? s.met < 900 : s.how !== 'sea') && far(s.padSite) < 2e5) return at(s.padSite, -2500, -1650);
    if (s.kind === 'booster' && s.tgt) return at(s.tgt, -1300, -900);
    if (s.phase === 'landed') return at(s.site || sub, -500, -350);
    if (s.liftAt && s.site && far(s.site) < 6e4 && s.met - s.liftAt < 900) return at(s.site, -500, -350);
    const va = airspeed(s), up = unit(s.r), vr = dot(va, up); return alt < 9000 && vr < 0 && len(add(va, up, -vr)) < 140 ? at(sub, -900, -700) : null;
  }
  // Чи видно апарат неозброєним оком: кутовий розмір корпусу або яскраве полум'я, і чи він над обрієм
  function inSight(s, u) {
    const b = B[s.body], O = siteFrame(b, u, s.t), e = add(s.r, O.r, -1), d = len(e), L = s.stages.slice(s.si).reduce((q, y) => q + y.len, 5), w = Math.max(1.5, cur(s) ? cur(s).dia : 3), size = Math.sqrt(L * w); if (d > 500 && dot(e, O.up) / d < (d > 3e4 ? .02 : -.03)) return 0;
    const lim = Math.max(size / 5e-4, burning(s) ? clamp(size * 9000, 4e4, 16e4) : 0, s.chute ? 2.5e4 : 0, s.bk && s.bk.ex ? 1.2e5 : 0, s.heat > 4e4 ? 3.5e5 : 0); return d < lim ? d : 0;
  }
  function nextEvent(s) {
    if (s.phase !== 'fly') return 0; const o = orbit(s), b = B[s.body], nv = s.nav;
    if (nv) { if (nv.do === 'go') { if (nv.st === 'wait') return nv.tb - burnTime(s, nv.dv) / 2 - s.t; if (nv.st === 'coast') return Math.max(1, (nv.tc && nv.n < 3 && nv.tc > s.t ? nv.tc : nv.t1 || s.t + (nv.tof || 1e5)) - s.t); } if (nv.do === 'rv') return nv.st === 'wait' ? nv.tb - burnTime(s, nv.dv) / 2 - s.t : nv.st === 'coast' ? Math.max(1, (nv.n < 4 ? nv.tc : nv.t1 - 60) - s.t) : 0; if (nv.do === 'capture' && nv.st === 'wait') return o.toPe; if (nv.do === 'man' && nv.st === 'wait') return nv.tb - burnTime(s, Math.abs(nv.dv)) / 2 - s.t; if (nv.tq > s.t) return nv.tq - s.t; if (nv.st === 'fall' || nv.st === 'entry') return Math.max(1, o.toPe * .9); return 0; }
    if (b.id === 'sun' && !o.closed) return 5e8; return o.closed ? Math.min(o.toAp, o.toPe) : Math.max(0, o.toPe);
  }
  return Object.assign({}, Space, { oneWay, padTW, setEng, autoEng, engMin, again, coreK, sideK, baseK, ixOf, perB, layOf, skew, clearSide, clearStage, dropSide, rcsAt, boat, boatGo, weather, wind, WMAX, JMAX, ring, tgAt, launchTo, planRv, undock, flank, dockV, dockGap, splitLM, landHint, dockPose, advice, hooks, siteOff, latlon, stopHeight, lateral, deploy, thirst, refuel, steerBy, gimbal, SITE, rho, press, airVel, siteFrame, spinAngle, fixedToSpace, spaceToFixed, morning, create, cur, mass, power, burning, full, deltaV, frame, dir, airspeed, progradeVec, progradeAngle, orbit, orbAt, prec, plan, route, startNav, stopNav, tooLong, burnTime, speedAt, capCost, launch, separate, takeSpawned, sideAt, advance, hole, gas, canTurn, firm, wheels, skipBk, flank, blast, press, airVel, nextEvent, wall, shatter, canFuel, tanks, TANKER, derelict, lifetime, deorbitPlan, impact, deorbit, watcher, inSight, temp, layer, LAYERS, sound, say, once, finish });
})();
if (typeof module !== 'undefined') module.exports = Sim;
