// Живлення на орбіті. Танкер: акумулятори, заряджають на Землі й біля складу. Склад і далекі Starship: сонячні панелі
const Pow = (() => {
  const DAY = 86400, LIFE = 5 * DAY, WARN = DAY; let X = null;
  const isTk = s => !!s && s.kind === 'ship' && !!s.pay && s.pay.id === 'tknose', left = s => s.pe0 ? LIFE - (s.t - s.pe0) : LIFE;
  const load = s => { const c = Sim.cur(s); return c ? Math.max(0, Math.floor(c.prop / 1e3 - Fuel.spare(s))) : 0; };
  const depot = () => { const f = Fuel.dep; return f ? 'sat:' + f.sat : null; };
  // Скільки можна промотати, не проскочивши попередження
  const limit = (s, dt) => isTk(s) && s.phase === 'fly' && !s.nav && !s.pwd && s.pe0 ? Math.max(.02, Math.min(dt, left(s) > WARN ? left(s) - WARN + .02 : left(s) + .02)) : dt;
  // Повертає 'warn', коли лишилася доба, і 'dead', коли заряд скінчився
  function tick(s) {
    if (!isTk(s)) return null; if (s.phase === 'pad' || s.phase === 'landed' || s.phase === 'docked') { s.pe0 = s.t; s.pwW = 0; return null; } if (s.phase !== 'fly') return null; if (!s.pe0) s.pe0 = s.t; if (s.pwd) return null;
    const l = left(s); if (l <= 0 && !s.nav && !s.dk && !Sim.burning(s)) { s.pwd = 1; s.throttle = 0; return 'dead'; } if (l <= WARN && !s.pwW) { s.pwW = 1; return 'warn'; } return null;
  }
  // Танкер без нагляду команда садить раніше, ніж сядуть батареї
  function fleet(w) { for (const m of w.fleet.slice()) if (isTk(m) && m.phase === 'fly' && !m.pwd && !w.ships.includes(m)) { if (!m.pe0) m.pe0 = w.t; const q = w.t - m.pe0; if (q > LIFE - .1 * WARN) X.land(m, m.pe0 + LIFE - WARN); else if (q > LIFE - WARN && !m.askH) X.ask(m); } }
  const ship = () => { const t = X.tst(); return t && /^flt:/.test(t) ? X.name(t) : null; };
  function hint(s) {
    const t = Math.max(0, left(s)), m = load(s); if (s.pwd) return ['Батареї сіли: двигуни й антени мовчать. Повітря повільно зніме танкер з орбіти', 1];
    if (t <= WARN) return [`Батарей лишилося на ${X.span(t)}. ${m >= 1 && depot() ? 'Стикуйтеся зі складом або вертайтеся' : 'Повертайтеся на Землю'}`, 1];
    return [m < 1 ? `Пальне віддано. Батарей на ${X.span(t)}: можна додому` : ship() ? `Везете ${X.nf(m)} т для корабля «${ship()}». Батарей на ${X.span(t)}. Тисніть «До корабля»` : depot() ? `Везете ${X.nf(m)} т для складу. Батарей на ${X.span(t)}. Тисніть «До складу»` : `На борту ${X.nf(m)} т пального, а складу на орбіті немає. Батарей на ${X.span(t)}`, 0];
  }
  // ---- Панелі пілотованого й далекого Starship: виїжджають після виходу на орбіту, ховаються перед тягою й посадкою
  function frame(s, g, dt) {
    const x = Sim.cur(s), P = s.pay; if (!g || !g.pay || !x || x.pay || !x.shield || !x.land || !P || P.id === 'tknose' || s.xl || s.si < s.stages.length - 1 && s.stages.slice(s.si + 1).some(q => !q.pay)) { if (g && g.wng) g.wng.visible = false; return; }
    const o = s.phase === 'fly' && !s.bk ? Sim.orbit(s) : null, b = Space.B[s.body], top = b.R + (b.atm ? b.atm.top : 0), want = o && !Sim.burning(s) && !s.dk && !s.chute && Space.len(s.r) > top && (!o.closed || o.rp > top) && (P.crew || s.body !== 'earth' || s.met > DAY) ? 1 : 0, k0 = s.wk0 === undefined ? want : s.wk0, k = s.wk0 = k0 + Math.max(-dt / 5, Math.min(dt / 5, want - k0));
    if (k <= .001) { if (g.wng) g.wng.visible = false; return; }
    if (!g.wng) { g.wng = new THREE.Group(); [1, -1].forEach(q => { const B = new Model.Bld(); B.wing(0, 0, 17, 3.6, 1); const m = B.mesh(); m.rotation.set(0, q > 0 ? 0 : Math.PI, 0); m.position.set(q * x.dia * .449, 0, x.dia * .22); { const H = new Model.Bld(); H.box(.5, .7, .7, 0, 0, 0, 'metal', '#8f979a').rod([0, 0, -.34], [0, 0, .34], .16, 'metal', '#5c6467'); m.add(H.mesh()); } g.wng.add(m); }); { const T = (x.vis || []).filter(v => v.k === 'tank').pop(), R = T ? x.len - T.y - T.len : 0; g.wng.position.y = g.pay.position.y - R - Math.min(3, T ? T.len * .3 : 3); } g.add(g.wng); }
    g.wng.visible = true; g.wng.children.forEach(m => m.scale.x = Math.max(.02, k));
  }
  return { init: x => { X = x; }, isTk, ship, left, load, depot, limit, tick, fleet, hint, frame, LIFE };
})();
