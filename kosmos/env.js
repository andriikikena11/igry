// Температура на поверхні: рахуємо справжнє прогрівання ґрунту за місцеву добу.
// Рівняння теплопровідності в ґрунті, нагрів від Сонця (широта, пора року, відстань) і випромінювання в космос.
// Альбедо, випромінювальна здатність і теплова інерція — за вимірами Diviner (Місяць), REMS і TES (Марс), Galileo PPR (супутники Юпітера), Cassini CIRS (супутники Сатурна), MESSENGER, Dawn, New Horizons
const Env = (() => {
  const { B, unit, dot, len, cross } = Space, SB = 5.670374e-8, PI = Math.PI, NT = 192, NZ = 14, DZ = .32;
  const P = { mercury: [.07, .9, 70], moon: [.11, .95, 55], mars: [.24, .95, 250], phobos: [.07, .93, 50], deimos: [.07, .93, 40], ceres: [.034, .9, 20], io: [.55, .92, 65], europa: [.56, .94, 70], ganymede: [.34, .94, 70], callisto: [.17, .94, 50], mimas: [.5, .97, 25], enceladus: [.8, .97, 20], tethys: [.7, .97, 12], dione: [.6, .97, 12], rhea: [.6, .97, 10], iapetus: [.3, .97, 15], miranda: [.27, .95, 15], ariel: [.23, .95, 15], umbriel: [.1, .95, 15], titania: [.17, .95, 15], oberon: [.14, .95, 15], pluto: [.6, .9, 30], charon: [.29, .9, 15] };
  const ICE = { triton: [36, 38], pluto: [36, 60], mars: [148, 400] }, C = new Map();
  const toSun = (b, t) => { const r = b.id === 'sun' ? [1, 0, 0] : Sim.abs(b.id, t).r; return { d: unit(r.map(v => -v)), R: len(r) }; };
  const year = b => { let q = b; while (q.p && q.p !== 'sun') q = B[q.p]; return q.el ? 365.25 * 86400 * Math.pow(q.el[0], 1.5) : 365.25 * 86400; };
  const day = b => { const w = b.w || 2 * PI / (b.spin || 1e5), o = 2 * PI / year(b); return 2 * PI / Math.max(1e-9, Math.abs(w - o)); };
  // Усталений добовий хід: T[i] для місцевих годин 0…24
  function cycle(b, lat, dec, R) {
    const k = [b.id, Math.round(lat * 57.3 / 2), Math.round(dec * 57.3), Math.round(R / 2e9)].join(); let q = C.get(k); if (q) return q; const [A, e, I] = P[b.id] || [.3, .95, 30], Pd = day(b), S = 1361 * (1.495978707e11 / R) ** 2 * (1 - A), kd = I * Math.sqrt(PI / Pd), dn = b.id === 'mars' ? .05 * S * Math.max(0, Math.cos(lat - dec)) + 14 : b.id === 'io' ? 1.5 : .004, Fo = PI / NT / DZ / DZ, L = ICE[b.id] || [3, 2e3], sl = Math.sin(lat) * Math.sin(dec), cl = Math.cos(lat) * Math.cos(dec), Q = []; let m = 0; for (let i = 0; i < NT; i++) { Q[i] = S * Math.max(0, sl + cl * Math.cos((i / NT * 24 - 12) * PI / 12)) + dn; m += Math.pow(Q[i] / e / SB, .25) / NT; }
    const T = new Float64Array(NZ).fill(Math.max(L[0], m * .92)), G = new Float64Array(NT); let Ts = T[0]; for (let c = 0; c < 26; c++) { let av = 0; for (let i = 0; i < NT; i++) { for (let n = 0; n < 4; n++) { const f = e * SB * Ts ** 4 + kd * (Ts - T[1]) / DZ - Q[i], d = 4 * e * SB * Ts ** 3 + kd / DZ; Ts -= f / d; if (Ts < 3) Ts = 3; } Ts = Math.min(L[1], Math.max(L[0], Ts)); T[0] = Ts; let p = T[0]; for (let z = 1; z < NZ; z++) { const x = T[z], nx = z < NZ - 1 ? T[z + 1] : T[z]; T[z] = x + Fo * (p - 2 * x + nx); p = x; } G[i] = Ts; av += Ts / NT; } if (c < 18) { const sh = (av - T[NZ - 1]) * .8; for (let z = 1; z < NZ; z++) T[z] += sh * z / NZ; } }
    // Повітря біля ґрунту запізнюється й коливається слабше (вимір на висоті 1,6 м)
    let Ai = null; if (b.id === 'mars') { Ai = new Float64Array(NT); const tau = 1.6 / 24 * NT; let a = G.reduce((x, y) => x + y) / NT, mean = a; for (let c = 0; c < 4; c++) for (let i = 0; i < NT; i++) { a += (G[i] - a) / tau; Ai[i] = mean - 2 + (a - mean) * .93; } }
    q = { G, A: Ai, lo: Math.min(...G), hi: Math.max(...G) }; C.set(k, q); if (C.size > 60) C.delete(C.keys().next().value); return q;
  }
  const at = (a, h) => { const x = ((h % 24) + 24) % 24 / 24 * NT, i = Math.floor(x) % NT; return a[i] + (a[(i + 1) % NT] - a[i]) * (x - Math.floor(x)); };
  // Усе про місце, де стоїть апарат: місцевий час, ґрунт, повітря, межі за добу, пора року
  function here(s) {
    const b = B[s.body]; if (!b || b.gas || b.id === 'sun') return null; const u = unit(s.r), t = s.t, S = toSun(b, t), pole = b.pole || [0, 1, 0], dec = Math.asin(Math.max(-1, Math.min(1, dot(S.d, pole)))), lat = Math.asin(Math.max(-1, Math.min(1, dot(u, pole)))), pr = v => v.map((q, i) => q - pole[i] * dot(v, pole)), a = pr(S.d), c = pr(u), w = Math.sign(b.w || b.spin || 1); const ha = Math.atan2(dot(cross(a, c), pole), dot(a, c)) * w, hour = ((12 + ha * 12 / PI) % 24 + 24) % 24, up = Math.asin(Math.max(-1, Math.min(1, dot(u, S.d)))), alt = len(s.r) - b.R;
    const d2 = Math.asin(Math.max(-1, Math.min(1, dot(toSun(b, t + year(b) / 40).d, pole)))), k = lat >= 0 ? 1 : -1, warm = dec * k, ris = (d2 - dec) * k, tl = Math.abs(b.tilt || 0) % 180, axial = Math.max(Math.min(tl, 180 - tl), Math.abs(dec) * 57.3), season = axial < 3 ? '' : Math.abs(warm * 57.3) > axial * .72 ? (warm > 0 ? 'літо' : 'зима') : ris > 0 ? 'весна' : 'осінь';
    const o = { b, hour, lat, dec, up, alt, day: day(b), season, R: S.R };
    if (b.id === 'venus') { const T = 737 - 7.7 * alt / 1000; return Object.assign(o, { g: T, a: T, lo: T - .5, hi: T + .5 }); }
    if (b.id === 'titan') return Object.assign(o, { g: 93.6, a: 93.4, lo: 93, hi: 94.2 });
    if (b.id === 'earth') { const m = 300 - 50 * Math.sin(lat) ** 2 + 20 * Math.sin(Math.abs(lat)) * dec * k / .409, am = 4.5, a0 = m + am * Math.cos((hour - 15) * PI / 12), g0 = a0 + (up > 0 ? 9 * Math.sin(up) : -2); return Object.assign(o, { g: g0, a: a0, lo: m - am, hi: m + am }); }
    const y = cycle(b, lat, dec, S.R), z = b.id === 'mars' ? 0 : 0; return Object.assign(o, { g: at(y.G, hour) - z, a: y.A ? at(y.A, hour) : null, lo: y.lo, hi: y.hi, y });
  }
  // Повітря за бортом у польоті: модель атмосфери з поправкою на місцеву погоду біля землі
  const outside = s => { const b = B[s.body], alt = len(s.r) - b.R; if (!b.atm || alt > (b.atm.top || 1e5)) return null; const T = Sim.temp(Math.max(0, alt), b); if (T === null || T === undefined) return null; const h = here(s); return T + 273.15 + (h && h.a ? (h.a - Sim.temp(0, b) - 273.15) * Math.exp(-Math.max(0, alt) / 4000) : 0); };
  return { here, outside, cycle, day, toSun, at, P };
})();
