// Підйом перекинутої машини: гак чіпляють за нижній борт, тягнуть угору, машина стає на ребро, далі її ведуть через край і м'яко ставлять на колеса
const Lift = (() => {
  const { mat, mv, clamp, ln } = Rig, S = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  // Точка: борт, що зараз далі від крана за висотою; напрям: куди мають лягти колеса
  function plan(b, from, o = {}) {
    const c = b.c, R = mat(b.q), hw = Math.max(...c.w.map(w => Math.abs(w[1]))), up = R[4], side = [R[2], R[5], R[8]], lie = Math.abs(side[1]) > .6, sg = lie ? (side[1] > 0 ? 1 : -1) : (() => { const p = mv(R, [0, 0, hw]), q = mv(R, [0, 0, -hw]), d = v => Math.hypot(b.p[0] + v[0] - from[0], b.p[2] + v[2] - from[2]); return d(p) < d(q) ? 1 : -1; })(), at = [0, c.r - c.cg + .12, sg * hw * .95], r = mv(R, at), A = [b.p[0] + r[0], b.p[1] + r[1], b.p[2] + r[2]];
    return { b, at, sg, hw, hook: A.slice(), p0: A.slice(), h0: b.p[1], t: 0, st: 0, max: o.max || 1e9, F: 0, peak: 0 };
  }
  // Крок гака: повертає true, коли машина стоїть на колесах і трос вільний
  function tick(L, dt, g, H) {
    const b = L.b, c = b.c, R = mat(b.q), w = c.dry || c.m, k = w * (g * 9 + 6), cd = 2 * .7 * Math.sqrt(k * w); b.m = w; L.t += dt; L.F = 0;
    b.F = L.st < 3 ? [{ at: L.at, f: (p, v) => { let q = S(L.hook, p).map((x, i) => x * k - v[i] * cd * .5); const l = ln(q), m = Math.min(L.max, w * (g * 1.6 + 1)); if (l > m) q = q.map(x => x * m / l); if (q[1] < 0) q[1] = 0; L.F = Math.max(L.F * .98, ln(q)); L.peak = Math.max(L.peak, L.F); return q; } }] : [];
    const gr = H(b.p[0], b.p[2]), up = R[4], dn = [-R[1], -R[4], -R[7]], l = Math.hypot(dn[0], dn[2]) || 1, D = [dn[0] / l, dn[2] / l], v = .32, top = gr + 2 * L.hw + .45; // D — куди дивиться дно
    const r = mv(R, L.at), A = [b.p[0] + r[0], b.p[1] + r[1], b.p[2] + r[2]];
    if (L.st === 0) { if (L.t > 1.2) L.st = 1; }
    else if (L.st === 1) { L.hook[1] += v * dt; if (L.hook[1] > gr + 2 * L.hw * .8) { L.hook[0] += (b.p[0] - L.hook[0]) * dt * .8; L.hook[2] += (b.p[2] - L.hook[2]) * dt * .8; } const s = Math.abs(R[5]); if (s > .93 && L.hook[1] > gr + 2 * L.hw * .95 || L.hook[1] > top + .3) { L.st = 2; L.D = D; } }
    else if (L.st === 2) { if (Math.abs(up) < .9) L.D = D; const lead = up < .6 ? 1.6 : .5; L.hook[0] += L.D[0] * v * dt * lead; L.hook[2] += L.D[1] * v * dt * lead; L.hook[1] -= v * dt * (up > .25 ? 1 : .3); if (up < .5) { if (b.p[1] - gr < L.hw * 1.08 + .12) L.hook[1] = A[1] - .02; } const m = L.hook[1] - A[1]; if (m < -.5) L.hook[1] = A[1] - .5; const e = Math.hypot(L.hook[0] - A[0], L.hook[2] - A[2]); if (e > .9) { L.hook[0] = A[0] + (L.hook[0] - A[0]) * .9 / e; L.hook[2] = A[2] + (L.hook[2] - A[2]) * .9 / e; } if (up > .9 && ln(b.v) < .12 || L.hook[1] < gr - .2) { L.st = 3; L.t = 0; } }
    else if (L.t > .8) { b.F = []; b.m = c.m; b.ot = 0; return up > .8 ? 1 : -1; }
    L.A = A; return 0;
  }
  return { plan, tick };
})();
if (typeof module !== 'undefined') module.exports = Lift;
