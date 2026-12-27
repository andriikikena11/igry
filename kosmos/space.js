// Сонячна система: справжні маси, радіуси й орбіти; задачі Кеплера й Ламберта.
// Одиниці: м, с, кг. Осі: Y — північ екліптики. Час t — секунди від епохи J2000.
const Space = (() => {
  const DEG = Math.PI / 180, DAY = 86400, AU = 1.495978707e11, G0 = 9.80665, TAU = 2 * Math.PI;
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = a => Math.sqrt(dot(a, a));
  const unit = a => mul(a, 1 / (len(a) || 1));
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  // Поворот a навколо одиничної осі k на кут w
  const rot = (a, k, w) => { const c = Math.cos(w), s = Math.sin(w); return add(add(mul(a, c), cross(k, a), s), k, dot(k, a) * (1 - c)); };

  // Планети: a (а.о.), e, i, L, довгота перигелію, вузол (градуси) на J2000; похідна L за сторіччя
  // atm: rho0 кг/м3, H м, p0 атм, top м. entry — висота перицентра для входу в атмосферу. kind і c — вигляд
  const B = {
    sun: { name: 'Сонце', loc: 'Сонця', mu: 1.32712440018e20, R: 695700e3, soi: Infinity, spin: 25.4 * DAY, tilt: 7, kind: 'sun', c: ['#fff3c4', '#ffb347'] },
    mercury: { name: 'Меркурій', p: 'sun', mu: 2.20319e13, R: 2439.7e3, spin: 58.65 * DAY, tilt: 0, J2: 5e-5, el: [.38709927, .20563593, 7.00497902, 252.2503235, 77.45779628, 48.33076593, 149472.67411175], kind: 'rock', c: ['#9a8f86', '#5b534e'] },
    venus: { name: 'Венера', p: 'sun', mu: 3.248586e14, R: 6051.8e3, spin: -243 * DAY, tilt: 177, J2: 4.4e-6, el: [.72333566, .00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255, 58517.81538729], atm: { rho0: 65, H: 15900, p0: 92, top: 200e3 }, entry: 90e3, kind: 'cloud', c: ['#ead9ab', '#c99a55'], air: [.10, .16, .30], sky: [1, .82, .5], gc: ['#7a5535', '#4a3323'] },
    earth: { name: 'Земля', p: 'sun', mu: 3.986004418e14, R: 6371e3, spin: 86164.0905, tilt: 23.4393, J2: 1.0826e-3, el: [1.00000261, .01671123, 0, 100.46457166, 102.93768193, 0, 35999.37244981], atm: { rho0: 1.225, H: 7600, p0: 1, top: 140e3 }, entry: 42e3, kind: 'earth', c: ['#2f6fb5', '#1c3f6e'], air: [.046, .108, .265], sky: [.86, .94, 1] },
    mars: { name: 'Марс', p: 'sun', mu: 4.28284e13, R: 3389.5e3, spin: 88642.66, tilt: 25.19, J2: 1.96e-3, el: [1.52371034, .0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891, 19140.30268499], atm: { rho0: .02, H: 11100, p0: .006, top: 125e3 }, entry: 8e3, kind: 'mars', c: ['#c8683a', '#7d3d25'], air: [.07, .05, .03], sky: [.95, .72, .52], gc: ['#b8663c', '#7a3f27'] },
    ceres: { name: 'Церера', p: 'sun', mu: 6.263e10, R: 469.7e3, spin: 32667, tilt: 4, el: [2.7675, .0758, 10.594, 153.98, 153.4, 80.33, 7819.6], kind: 'rock', c: ['#77736d', '#45423f'] },
    jupiter: { name: 'Юпітер', p: 'sun', mu: 1.26686534e17, R: 69911e3, spin: 35730, tilt: 3.13, J2: .0147, gas: 1, el: [5.202887, .04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909, 3034.74612775], atm: { rho0: .16, H: 27000, p0: 1, top: 900e3 }, entry: 100e3, kind: 'jupiter', c: ['#dcc3a0', '#a8714a'], air: [.05, .06, .08], sky: [1, .9, .75] },
    saturn: { name: 'Сатурн', p: 'sun', mu: 3.7931207e16, R: 58232e3, spin: 38362, tilt: 26.73, J2: .0163, gas: 1, ring: [74500e3, 136800e3], el: [9.53667594, .05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448, 1222.49362201], atm: { rho0: .19, H: 59500, p0: 1, top: 1800e3 }, entry: 200e3, kind: 'saturn', c: ['#e8d6a6', '#b99a63'], air: [.04, .05, .07], sky: [1, .92, .72] },
    uranus: { name: 'Уран', p: 'sun', mu: 5.793951e15, R: 25362e3, spin: -62064, tilt: 97.77, J2: .0033, gas: 1, el: [19.18916464, .04725744, .77263783, 313.23810451, 170.9542763, 74.01692503, 428.48202785], atm: { rho0: .42, H: 27700, p0: 1, top: 900e3 }, entry: 100e3, kind: 'gas', c: ['#a9dfe4', '#7dbcc9'], air: [.05, .09, .1], sky: [.75, .97, 1] },
    neptune: { name: 'Нептун', p: 'sun', mu: 6.8351e15, R: 24622e3, spin: 57996, tilt: 28.32, J2: .0034, gas: 1, el: [30.06992276, .00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574, 218.45945325], atm: { rho0: .45, H: 19700, p0: 1, top: 700e3 }, entry: 80e3, kind: 'gas', c: ['#4a78d8', '#2b4aa5'], air: [.03, .07, .16], sky: [.6, .8, 1] },
    pluto: { name: 'Плутон', p: 'sun', mu: 8.696e11, R: 1188.3e3, spin: -551857, tilt: 119.6, el: [39.48211675, .2488273, 17.14001206, 238.92903833, 224.06891629, 110.30393684, 145.20780515], kind: 'ice', c: ['#d9c3a5', '#6e4a35'] },
    moon: { name: 'Місяць', p: 'earth', mu: 4.9028e12, R: 1737.4e3, moonEl: 1, J2: 2.03e-4, kind: 'rock', c: ['#a9a6a0', '#66635f'] },
    phobos: { name: 'Фобос', p: 'mars', mu: 7.087e5, R: 11.27e3, a: 9376e3, L: 35, kind: 'rock', c: ['#7d6f63', '#463d37'] },
    deimos: { name: 'Деймос', p: 'mars', mu: 9.615e4, R: 6.2e3, a: 23463e3, L: 200, kind: 'rock', c: ['#94836f', '#5b4f44'] },
    io: { name: 'Іо', p: 'jupiter', mu: 5.9599e12, R: 1821.6e3, a: 421800e3, L: 200, kind: 'io', c: ['#e8d160', '#b5662a'] },
    europa: { name: 'Європа', p: 'jupiter', mu: 3.2027e12, R: 1560.8e3, a: 671100e3, L: 36, kind: 'crack', c: ['#e6dccb', '#9c6646'] },
    ganymede: { name: 'Ганімед', p: 'jupiter', mu: 9.8878e12, R: 2634.1e3, a: 1070400e3, L: 44, kind: 'ice', c: ['#b3a591', '#655849'] },
    callisto: { name: 'Каллісто', p: 'jupiter', mu: 7.1793e12, R: 2410.3e3, a: 1882700e3, L: 259, kind: 'rock', c: ['#75695c', '#3b342e'] },
    mimas: { name: 'Мімас', p: 'saturn', mu: 2.504e9, R: 198.2e3, a: 185539e3, L: 10, kind: 'rock', c: ['#c4c4c2', '#83827f'] },
    enceladus: { name: 'Енцелад', p: 'saturn', mu: 7.211e9, R: 252.1e3, a: 238042e3, L: 95, kind: 'crack', c: ['#f4f8fa', '#8fc3d6'] },
    tethys: { name: 'Тефія', p: 'saturn', mu: 4.121e10, R: 531.1e3, a: 294672e3, L: 170, kind: 'rock', c: ['#d9d7d1', '#96948f'] },
    dione: { name: 'Діона', p: 'saturn', mu: 7.311e10, R: 561.4e3, a: 377415e3, L: 260, kind: 'crack', c: ['#cfcfcb', '#f7f7f5'] },
    rhea: { name: 'Рея', p: 'saturn', mu: 1.5394e11, R: 763.5e3, a: 527068e3, L: 320, kind: 'rock', c: ['#cbc6bd', '#837e77'] },
    titan: { name: 'Титан', p: 'saturn', mu: 8.9781e12, R: 2574.7e3, a: 1221870e3, L: 130, atm: { rho0: 5.4, H: 21000, p0: 1.45, top: 450e3 }, entry: 220e3, kind: 'cloud', c: ['#e0a646', '#b67a28'], air: [.10, .2, .4], sky: [1, .7, .3], gc: ['#8a5a26', '#523615'] },
    iapetus: { name: 'Япет', p: 'saturn', mu: 1.205e11, R: 734.3e3, a: 3560820e3, L: 60, kind: 'two', c: ['#d6cebf', '#3a2c22'] },
    miranda: { name: 'Міранда', p: 'uranus', mu: 4.3e9, R: 235.8e3, a: 129900e3, L: 20, kind: 'crack', c: ['#b9bcbd', '#6f7375'] },
    ariel: { name: 'Аріель', p: 'uranus', mu: 8.35e10, R: 578.9e3, a: 190900e3, L: 140, kind: 'crack', c: ['#c9c7c3', '#85827d'] },
    umbriel: { name: 'Умбріель', p: 'uranus', mu: 8.51e10, R: 584.7e3, a: 266000e3, L: 250, kind: 'rock', c: ['#6d6c6b', '#3d3c3c'] },
    titania: { name: 'Титанія', p: 'uranus', mu: 2.269e11, R: 788.9e3, a: 436300e3, L: 310, kind: 'rock', c: ['#b3a89c', '#6c635b'] },
    oberon: { name: 'Оберон', p: 'uranus', mu: 2.053e11, R: 761.4e3, a: 583500e3, L: 75, kind: 'rock', c: ['#9f918a', '#594d49'] },
    triton: { name: 'Тритон', p: 'neptune', mu: 1.4285e12, R: 1353.4e3, a: 354759e3, L: 110, inc: 156.9, kind: 'ice', c: ['#e3cfc6', '#93a5a5'] },
    charon: { name: 'Харон', p: 'pluto', mu: 1.059e11, R: 606e3, a: 19591e3, L: 80, kind: 'rock', c: ['#a7a19b', '#6b3f33'] }
  };
  const ids = Object.keys(B);
  for (const id of ids) {
    const b = B[id]; b.id = id; b.kids = ids.filter(k => B[k].p === id);
    if (!b.loc) b.loc = b.name;
    b.tilt = b.tilt || 0; b.pole = [0, Math.cos(b.tilt * DEG), Math.sin(b.tilt * DEG) * (id === 'earth' ? -1 : 1)]; // вісь Землі: 21 червня північ нахилена до Сонця, 21 грудня від нього
    if (!b.J2) b.J2 = 4e-4;
  }
  for (const id of ids) {
    const b = B[id]; if (id === 'sun') continue; const P = B[b.p];
    if (b.el) { b.a = b.el[0] * AU; b.rate = b.el[6] * DEG / (36525 * DAY); }
    else if (b.moonEl) { b.a = 384400e3; b.pole = P.pole.map((x, i) => [0, 1, 0][i]); }
    else { b.pole = b.inc ? rot(P.pole, [1, 0, 0], b.inc * DEG) : P.pole; b.rate = Math.sqrt((P.mu + b.mu) / b.a ** 3); }
    b.period = b.moonEl ? 27.321661 * DAY : TAU / Math.abs(b.rate);
    if (!b.spin) { b.spin = b.period; b.lock = 1; }
    b.soi = Math.max(b.a * Math.pow(b.mu / P.mu, .4), b.R * (b.R < 3e4 ? 6 : 2.6));
    b.g = b.mu / b.R ** 2; b.w = TAU / b.spin;
    // Висота низької орбіти, на яку заходимо при прильоті
    b.low = b.atm ? b.atm.top + (b.gas ? b.R * .04 : 60e3) : clamp(b.R * .05, 4e3, 100e3);
  }
  B.earth.low = 200e3; B.sun.w = TAU / B.sun.spin; B.sun.low = 15 * B.sun.R; B.sun.g = 274;

  function solveE(M, e) { M = ((M + Math.PI) % TAU + TAU) % TAU - Math.PI; let E = e < .8 ? M : Math.PI * Math.sign(M || 1); for (let i = 0; i < 12; i++) { const d = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); E -= d; if (Math.abs(d) < 1e-12) break; } return E; }
  const YZ = (x, y, z) => [x, z, -y]; // екліптичні координати -> осі гри
  function fromEl(a, e, i, O, w, M, n) {
    const E = solveE(M, e), c = Math.cos(E), s = Math.sin(E), q = Math.sqrt(1 - e * e), x = a * (c - e), y = a * q * s, k = n * a / (1 - e * c), vx = -k * s, vy = k * q * c;
    const cO = Math.cos(O), sO = Math.sin(O), ci = Math.cos(i), si = Math.sin(i), cw = Math.cos(w), sw = Math.sin(w);
    const P = YZ(cO * cw - sO * sw * ci, sO * cw + cO * sw * ci, sw * si), Q = YZ(-cO * sw - sO * cw * ci, -sO * sw + cO * cw * ci, cw * si);
    return { r: add(mul(P, x), Q, y), v: add(mul(P, vx), Q, vy) };
  }
  // Положення тіла відносно його центрального тіла
  function rel(id, t) {
    const b = B[id];
    if (id === 'sun') return { r: [0, 0, 0], v: [0, 0, 0] };
    if (b.el) { const [, e, i, L, lp, O] = b.el; return fromEl(b.a, e, i * DEG, O * DEG, (lp - O) * DEG, (L - lp) * DEG + b.rate * t, b.rate); }
    if (b.moonEl) { const d = t / DAY; return fromEl(b.a, .0549, 5.145 * DEG, (125.08 - .0529538 * d) * DEG, (318.15 + .1643573 * d) * DEG, (135.27 + 13.0649929509 * d) * DEG, 13.176358 * DEG / DAY); }
    const x = unit(cross([0, 0, -1], b.pole)), y = cross(b.pole, x), u = b.L * DEG + b.rate * t, c = Math.cos(u), s = Math.sin(u);
    return { r: add(mul(x, b.a * c), y, b.a * s), v: add(mul(x, -b.a * b.rate * s), y, b.a * b.rate * c) };
  }
  // Положення відносно Сонця
  function abs(id, t) { let r = [0, 0, 0], v = [0, 0, 0]; while (id !== 'sun') { const q = rel(id, t); r = add(r, q.r); v = add(v, q.v); id = B[id].p; } return { r, v }; }

  function orbit(r, v, mu, R = 0, pole = [0, 1, 0]) {
    const rm = len(r), v2 = dot(v, v), H = cross(r, v), h = len(H), en = v2 / 2 - mu / rm, rv = dot(r, v);
    const ev = add(mul(r, (v2 - mu / rm) / mu), v, -rv / mu), e = len(ev), a = -mu / (2 * en), closed = en < 0;
    const P = e > 1e-7 ? mul(ev, 1 / e) : unit(r), Q = unit(cross(H, P)), rp = h * h / mu / (1 + e);
    const o = { a, e, rp, ra: closed ? a * (1 + e) : Infinity, pe: rp - R, ap: closed ? a * (1 + e) - R : Infinity, closed, P, Q, n: unit(H), h, inc: Math.acos(clamp(dot(H, pole) / h, -1, 1)) / DEG };
    if (closed) {
      const E = Math.atan2(rv / Math.sqrt(mu * a), 1 - rm / a), nn = Math.sqrt(mu / a ** 3); let M = E - e * Math.sin(E); if (M < 0) M += TAU;
      o.E = E; o.period = TAU / nn; o.toPe = (TAU - M) / nn; o.toAp = ((3 * Math.PI - M) % TAU) / nn;
    } else {
      o.nu = Math.atan2(dot(r, Q), dot(r, P)); const F = 2 * Math.atanh(clamp(Math.sqrt((e - 1) / (e + 1)) * Math.tan(o.nu / 2), -.999999999, .999999999));
      o.toPe = -(e * Math.sinh(F) - F) * Math.sqrt((-a) ** 3 / mu); o.toAp = Infinity; o.vinf = Math.sqrt(2 * en); // від'ємне toPe — перицентр уже позаду
    }
    return o;
  }

  function stumpff(z) {
    if (z > 1e-6) { const s = Math.sqrt(z); return [(1 - Math.cos(s)) / z, (s - Math.sin(s)) / (z * s)]; }
    if (z < -1e-6) { const s = Math.sqrt(-z); return [(Math.cosh(s) - 1) / -z, (Math.sinh(s) - s) / (-z * s)]; }
    return [.5 - z / 24, 1 / 6 - z / 120];
  }
  // Рух за Кеплером на час dt (універсальна змінна, метод Лаґерра)
  function kepler(r, v, dt, mu) {
    const rm = len(r), vr = dot(r, v) / rm, al = 2 / rm - dot(v, v) / mu, sm = Math.sqrt(mu);
    if (al > 0) { const T = TAU / Math.sqrt(mu * al ** 3); if (Math.abs(dt) > T) dt %= T; }
    let x = al > 0 ? sm * dt * al : Math.sign(dt) * Math.min(Math.abs(sm * dt / rm), Math.sqrt(-1 / (al || -1e-30)) * Math.log(1 + Math.abs(2 * sm * dt * -al) / 1 + 1)), C, S, z;
    for (let i = 0; i < 60; i++) {
      z = al * x * x;[C, S] = stumpff(z);
      const q = rm * vr / sm, F = q * x * x * C + (1 - al * rm) * x ** 3 * S + rm * x - sm * dt, d1 = q * x * (1 - z * S) + (1 - al * rm) * x * x * C + rm, d2 = q * (1 - z * C) + (1 - al * rm) * x * (1 - z * S);
      const n = 5, D = Math.sqrt(Math.abs((n - 1) ** 2 * d1 * d1 - n * (n - 1) * F * d2)), dx = n * F / (d1 + Math.sign(d1) * D);
      x -= dx; if (Math.abs(dx) < 1e-10 * (1 + Math.abs(x))) break;
    }
    z = al * x * x;[C, S] = stumpff(z);
    const f = 1 - x * x / rm * C, g = dt - x ** 3 * S / sm, r2 = add(mul(r, f), v, g), m2 = len(r2);
    return { r: r2, v: add(mul(r, sm / (m2 * rm) * (z * S - 1) * x), v, 1 - x * x / m2 * C) };
  }

  // Ламберт: швидкості на кінцях дуги r1 -> r2 за час dt; nrm задає напрям обльоту
  function lambert(r1, r2, dt, mu, nrm) {
    const a = len(r1), b = len(r2), cr = cross(r1, r2); let th = Math.acos(clamp(dot(r1, r2) / a / b, -1, 1)); if (dot(cr, nrm) < 0) th = TAU - th;
    const A = Math.sin(th) * Math.sqrt(a * b / (1 - Math.cos(th))); if (!isFinite(A) || Math.abs(A) < 1e-3 || dt <= 0) return null;
    const y = z => { const [C, S] = stumpff(z); return a + b + A * (z * S - 1) / Math.sqrt(C); };
    let lo = -200, hi = 4 * Math.PI ** 2 - 1e-6, z = 0, Y = 0;
    for (let i = 0; i < 52; i++) {
      z = (lo + hi) / 2; Y = y(z); if (Y < 0 || !isFinite(Y)) { lo = z; continue; }
      const [C, S] = stumpff(z), t = ((Y / C) ** 1.5 * S + A * Math.sqrt(Y)) / Math.sqrt(mu); if (t > dt) hi = z; else lo = z; if (hi - lo < 1e-11) break;
    }
    if (!(Y > 0)) return null;
    const f = 1 - Y / a, g = A * Math.sqrt(Y / mu), gd = 1 - Y / b;
    return { v1: mul(add(r2, r1, -f), 1 / g), v2: mul(add(mul(r2, gd), r1, -1), 1 / g) };
  }
  // Швидкість у точці r, з якої гіпербола виходить з асимптотичною швидкістю vinf (вектор)
  function escapeV(r, vinf, mu) {
    const rm = len(r), vi = len(vinf), s = mul(vinf, 1 / vi), u = mul(r, 1 / rm), c = dot(u, s); if (c < -.9995) return null;
    const D = Math.sqrt(mu / (rm * (1 + c)) + vi * vi / 4);
    return add(mul(s, D + vi / 2), u, D - vi / 2);
  }

  const T0 = (Date.UTC(2026, 11, 22) - Date.UTC(2000, 0, 1, 12)) / 1000;
  const date = t => new Date(Date.UTC(2000, 0, 1, 12) + t * 1000);
  return { DEG, DAY, AU, G0, TAU, T0, B, ids, add, mul, dot, cross, len, unit, clamp, rot, rel, abs, orbit, kepler, lambert, escapeV, date };
})();
if (typeof module !== 'undefined') module.exports = Space;
