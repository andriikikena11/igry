// Струмінь двигуна біля поверхні: вогонь розтікається в боки, дим котиться низом і клубочиться вгору.
// На Місяці повітря немає, тож диму теж: пил летить рівним низьким віялом, 1–3° над ґрунтом, як на кіноплівках «Аполлонів».
const Jet = (() => {
  const { add, mul, dot, cross, unit, len, clamp } = Space, V = a => new THREE.Vector3(...a); let near = null, sheet = null, acc = 0, last = 0, T0 = 0, rc = 0, on = 0, trl = 0, tn = 0, rj = 0;
  const DUST = { earth: [.55, .5, .43], moon: [.62, .61, .59], mars: [.66, .4, .25], mercury: [.52, .49, .46], venus: [.56, .42, .28], titan: [.5, .36, .18], phobos: [.42, .39, .37], deimos: [.48, .45, .41], ceres: [.4, .39, .38], io: [.75, .68, .35], europa: [.86, .89, .93], enceladus: [.93, .95, .97], pluto: [.75, .68, .6], triton: [.85, .8, .78] };
  const STEAM = { f: [1, .55, .22], s: [.9, .905, .91], o: .62, h: .55 }, TRL = { f: [0, 0, 0], s: [.76, .74, .71], o: .5, h: 0 }, KERO = { f: [1, .5, .18], s: [.56, .53, .49], o: .6, h: .8 }, SOLID = { f: [1, .72, .4], s: [.86, .84, .8], o: .85, h: 1 }, SEA = { f: [0, 0, 0], s: [.9, .94, .97], o: .5, h: 0 }, GAS = { f: [0, 0, 0], s: [1, 1, 1], o: .5, h: 0 }; const GR = {};
  const dust = id => GR[id] = GR[id] || { f: [0, 0, 0], s: DUST[id] || [.5, .48, .46], o: .6, h: 0 };
  const mix = (a, b, k) => a + (b - a) * k;
  // Вітер: на ракету вагою в сотні тонн майже не діє, а дим потроху зносить. Біля землі 2 м/с, на 10 км близько 16
  const wnd = (E, S, h) => add(mul(E, .8 * (2 + 14 * clamp(h / 1e4, 0, 1))), S, .6 * (2 + 14 * clamp(h / 1e4, 0, 1)));
  function init(n) {
    near = n; const g = new THREE.CircleGeometry(1, 96, 0, 6.2832); g.rotateX(-Math.PI / 2);
    sheet = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Vector3(.6, .6, .6) }, k: { value: 0 }, t: { value: 0 }, h: { value: 0 }, r0: { value: .05 }, day: { value: 1 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: 'varying vec2 q;uniform float h;void main(){q=position.xz;float r=length(q);vec3 p=position;p.y=.0015+r*(.022+h);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
      fragmentShader: `precision highp float;varying vec2 q;uniform vec3 c;uniform float k,t,r0,day;float h1(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
      void main(){float r=length(q),a=atan(q.y,q.x);float s=n2(vec2(a*34.+7.,r*5.-t*7.))*.55+n2(vec2(a*92.,r*9.-t*15.))*.45;float ring=smoothstep(r0*.5,r0*1.6,r)*pow(max(0.,1.-r),1.6)/(1.+r*5.);float al=ring*k*(.25+1.9*s*s);gl_FragColor=vec4(c*(.12+.95*day)*(.8+.4*s),clamp(al,0.,.9));}` })); sheet.visible = false; sheet.frustumCulled = false; sheet.renderOrder = 6; near.add(sheet);
  }
  // s — апарат, F — площина ґрунту, h — висота зрізу сопла, L — довжина факела
  function frame(s, c, o) {
    if (!near) return; const dt = o.dt, b = Space.B[s.body], F = o.F; T0 = (T0 + Math.min(.1, o.rdt)) % 1000; sheet.visible = false; on = 0; if (!F || b.gas) return; const x = Sim.cur(s), fire = s.phase === 'fly' && Sim.burning(s) && x;
    const _ = Blast.at(s), rel = add(s.r, F.r, -1), h = Math.max(0, dot(rel, F.up) - (o.lift || 0) * 0), dn = mul(s.nose, -1), cs = -dot(dn, F.up); let P = null;
    if (fire && cs > .25) { const D = h / cs, T = Sim.power(s, Sim.press(b, h)).T, kk = clamp(Math.sqrt(T / 8e6), .12, 3), pr = Sim.press(b, h), reach = b.atm ? 38 + 88 * kk : 34 + 40 * kk; if (D < reach) P = { D, T, kk, pr, k: Math.pow(1 - D / reach, .7), I: add(add(s.r, dn, D), F.up, .4) }; }
    const E = unit(F.east), S = unit(F.south), air = Sim.airVel(b, s.r), tk = x && (x.vis || []).find(v => v.k === 'tank'), sol0 = x && (x.b && x.b.solid || (x.vis || []).some(v => v.k === 'solid'));
    if (P) {
      on = P.k; api.hit = P; const thin = P.pr < .12; if (thin) { const U = sheet.material.uniforms; sheet.visible = true; rc = clamp(rc + dt, 0, 1); const R = (P.pr < 1e-4 ? 260 : 150) * Math.max(.45, P.kk); sheet.position.set(...add(c, add(P.I, s.r, -1))); sheet.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(E), V(F.up), V(S))); sheet.scale.set(R, R, R); U.c.value.set(...(DUST[b.id] || [.5, .48, .46])); U.k.value = 2.4 * P.k * P.k * Math.min(1, rc * 2); U.t.value = T0; U.r0.value = Math.max(.015, 3 * P.kk / R); U.day.value = o.day; U.h.value = P.pr < 1e-4 ? 0 : .05; }
      if (P.pr > 5e-4 && dt) { // пристінний струмінь: швидкість спадає приблизно як 1/r, далі дим спливає
        const home = o.home, lz = o.sea, rate = (lz ? 105 : 74) * Math.min(1.3, .75 + P.kk * .35) * o.q * (thin ? .5 : 1); acc += Math.min(dt, .2) * rate; const big = Math.sqrt(P.kk);
        while (acc > 1) {
          const Z = (o.src || [])[Math.floor(Math.random() * (o.src || []).length)], lat = Z ? add(Z.o, F.up, -dot(Z.o, F.up)) : [0, 0, 0], sol = Z ? Z.f === 'sol' : sol0, wet = Z ? /lh|nh/.test(Z.f) : tk && /lh|nh/.test(tk.f);
          acc--; const a = Math.random() * 6.283, d = add(mul(E, Math.cos(a)), S, Math.sin(a)), m = Math.random(), r0 = (2 + 5 * Math.random()) * P.kk, v0 = (62 + 70 * Math.random()) * big * (.35 + .65 * P.k), Fk = lz ? m < .75 ? SEA : KERO : home ? m < (sol ? .2 : .62) ? STEAM : sol ? SOLID : wet ? STEAM : KERO : m < .3 && b.id === 'earth' ? KERO : dust(b.id);
          Blast.put({ e: null, F: Fk, w: add(add(add(P.I, lat), d, r0), F.up, Math.random() * 1.6 * P.kk), W: b.id === 'earth' ? add(air, wnd(E, S, 0)) : air, v: add(mul(d, v0), F.up, 1.5 + Math.random() * 5), dr: .95 / big / Math.sqrt(clamp(P.pr, .05, 4)), t: -Math.random() * .05, T: (thin ? 5 : 11) + Math.random() * 11, tb: Fk.h ? .14 + .34 * P.k * Math.random() : 0, s0: (1.5 + Math.random() * 1.5) * P.kk, s1: (9 + 13 * Math.random()) * big * (.7 + .3 * P.kk), op: Fk.o * (thin ? .4 : .85), a0: 1, hot: Fk.h * .8 * clamp(P.k * 1.5 - .25, 0, 1), ri: (home || lz ? 1.5 : .8) * (.5 + Math.random()), k: 1, gr: P.kk });
        }
      }
    } else { api.hit = null; rc = 0; }
    if (dt && dt < 1 && s.jet !== undefined && s.t - s.jet < .3 && s.wx && s.phase === 'fly') { rj += Math.min(dt, .1) * 46; const L = o.gh, dr = unit(cross(s.wx, s.nose)), R = (x ? x.dia : 3) * .5; while (rj > 1) { rj--; [1, -1].forEach(k => { const q = k * (s.jd || 1), out = mul(dr, -q); Blast.put({ e: null, F: GAS, w: add(add(s.r, s.nose, L * (k > 0 ? .93 : .1)), out, R * 1.02), W: s.v, v: add(mul(out, 26 + 10 * Math.random()), [Math.random() - .5, Math.random() - .5, Math.random() - .5], 5), dr: .5, t: 0, T: .28 + .16 * Math.random(), tb: 0, s0: .12, s1: 1.5 + R * .5, op: .5, a0: .8, hot: 0, ri: 0, k: 1 }); }); } }
    // слід за ракетою в польоті: тверде пальне димить густо, гас ледь-ледь, водень чистий; угорі лишається біла смуга пари
    // Кожен факел димить сам: джерела беруться з полум'я працюючих двигунів моделі, тож підходить будь-яка ракета, і складена гравцем теж.
    // Блок догорів або відділився — його полум'я гасне, і дим від нього припиняється сам собою
    const src = o.src || []; if (fire && src.length && b.id === 'earth' && dt && h < 26000 && (!P || h > o.fl)) {
      const v = Sim.airspeed(s), vl = Math.max(5, len(v)), dv = clamp(dot(v, dn) / 25, 0, 1), q0 = Math.max(.45, o.q), M = src.length, wide = Math.sqrt(Math.min(M, 9)), W0 = add(air, wnd(E, S, h)), dx = unit(cross(s.nose, E)), dz = cross(s.nose, dx), vs = mul(add(v, s.nose, -dot(v, s.nose)), .9), con = h > 7000 && h < 13500 ? .5 : 0; trl += vl * Math.min(dt, 1.5);
      const R0 = Math.max(...src.map(z => z.R)), sp = R0 * .8 * wide * (1 + (1 / q0 - 1) * .55), n0 = Math.min(Math.ceil(60 / wide), Math.floor(trl / sp)); trl = Math.min(trl - n0 * sp, sp);
      src.forEach((z, j) => { const f = z.f === 'sol' ? 1 : z.f === 'rp' ? .4 : z.f === 'hy' ? .3 : 0, k = Math.max(f * (1 - h / 32000), con); if (k <= .05) return; const sol = z.f === 'sol', r0 = Math.max(z.R * .84, sp * (M > 1 ? .72 : .9)), st = z.L * mix(.62, .85, dv);
        for (let n = n0; n-- > 0;) { const i = tn + n + j * 3 & 7, lg = (i === 0 ? 1 : i === 4 ? .7 : i % 2 ? .26 : .45) * (M > 3 && i ? .8 : 1), q = Math.random(), an = Math.random() * 6.283, ou = add(mul(dx, Math.cos(an)), dz, Math.sin(an)), back = (trl + n * sp) / vl;
          Blast.put({ e: null, F: con > f ? SEA : sol ? SOLID : TRL, w: add(add(add(add(s.r, z.o), dn, st), v, -back), ou, r0 * .3 + dv * z.R * (.9 + .5 * q)), W: W0, v: add(add(mul(dn, mix(10, 4, dv)), ou, 1 + dv * 4 * q), vs), dr: 1.2, t: back, hl: dv > .1 ? 1 : 0, T: (sol ? 26 : 15) * lg * (.85 + .3 * q), tb: 0, s0: r0, s1: r0 * (3.2 + 5 * lg) * (sol ? 1.3 : 1) / Math.sqrt(wide), op: (sol ? .8 : mix(.55, .42, dv)) * Math.min(1, k * 1.7), a0: sol ? .95 : .7, hot: 0, ri: .08, k: 1 }); } }); tn += n0;
    }
  }
  const api = { dust, init, frame, hit: null, get on() { return on; }, drop() { acc = 0; if (sheet) sheet.visible = false; } }; return api;
})();
