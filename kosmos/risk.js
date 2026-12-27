// Аварії як у житті: автоматика теж помиляється, ступінь ловлять лише після перевірки, а вибух біля столу зупиняє пуски на місяці
const Mis = (() => {
  const DAY = 86400, cl = (x, a, b) => Math.max(a, Math.min(b, x)); let X = null;
  // Частки обґрунтовані оцінкою: у житті невдалі 3–6 пусків зі 100, з них більшість через двигуни, кожен п'ятий-шостий через керування
  const P = { gnc: .03, dk: .08, ld: .1, rl: .035, ct: .07 };
  const k = W => Eco.risk(W) * cl(Crew.factor(W), .4, 1.6), on = W => !(W.free && !W.fails) && !W.learn;
  function ship(W, s) { s.mis = null; if (!on(W)) return; const q = k(W), m = {}; if (Math.random() < P.gnc * q) m.gnc = 35 + Math.random() * 150; if (Math.random() < P.dk * q) m.dk = 1; if (Math.random() < P.ld * q) m.ld = 1; s.mis = m; }
  function booster(W, b, z) { b.mis = {}; if (!on(W)) return; const q = k(W); if (Math.random() < P.rl * q) b.mis.rl = 1; if (z && Math.random() < P.ct * q) b.mis.ct = Math.random() < .5 ? 'датчик на вежі мовчить' : 'керма відповідають із запізненням'; }
  // ---- Стартовий стіл після вибуху. Після «Антареса» 2014 року його лагодили майже рік, для вежі Starship Маск називав два-три місяці
  const dmg = z => z && z.dmg && z.dmg.end > X.W().t ? z.dmg : null;
  function pad(W, z, full) { const d = Math.round((full ? 200 : 65) + Math.random() * (full ? 90 : 30)), e = W.t + d * DAY; if (z.b && z.b.pad2 && !dmg(z)) { z.dmg2 = { end: e }; return { d, two: 1 }; } z.dmg = { end: Math.max(e, z.dmg && z.dmg.end || 0), full: full ? 1 : 0 }; return { d }; }
  function boosterLost(W, x) { if (x.how !== 'tower' && x.how !== 'pad' || !x.off0 || x.padDone) return; x.padDone = 1; if (x.how === 'pad') return; const z = X.site(), q = pad(W, z, 0), c = Math.round(18 + Math.random() * 14); if (!W.free) X.money(-c, 'fine', 'Ремонт вежі'); setTimeout(() => X.say(q.two ? `Ступінь розбився біля вежі. Її лагодитимуть ${X.nf(q.d)} діб, пуски підуть із другого столу` : `Ступінь розбився біля вежі. Космодром закрито на ${X.nf(q.d)} діб, ремонт ${X.cash(c)}`, 'bad'), 5000); X.save(); }
  // Перед стартом: стіл цілий?
  function gate() {
    const W = X.W(), z = X.site(), d = dmg(z); if (!d || W.learn) return false; const n = Math.ceil((d.end - W.t) / DAY);
    X.ask('Стіл ремонтують', `<p><span>${d.full ? 'Вибух зніс стартовий стіл.' : 'Ступінь пошкодив вежу.'}</span> <span>Ремонт до ${X.date(d.end)}.</span></p><p class="cap">У житті так само: після вибуху біля столу пуски зупиняють на місяці. Тому компанії мають кілька столів.</p>`, [[`Почекати ${X.nf(n)} діб`, () => { X.pass(n + .1); X.pad(); X.say('Стіл готовий', 'good'); }], ['Інший космодром', () => X.map()], ['Закрити', () => { }]]); return true;
  }
  // Гравець зробив складне сам
  function hand(W, what) { W.hnd = W.hnd || {}; W.hnd[what] = (W.hnd[what] || 0) + 1; W.rep = Math.min(100, W.rep + 1); const e = Crew.best(W, 'dir'); if (e) e.x += .3; setTimeout(() => X.say({ dk: 'Стикування власноруч! Репутація +1', ld: 'Посадка власноруч! Репутація +1', asc: 'На орбіту власноруч! Репутація +1' }[what], 'good'), 3500); }
  return { P, init: x => { X = x; }, ship, booster, pad, dmg, boosterLost, gate, hand };
})();
