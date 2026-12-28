// Майстерня апаратів: ровери й посадкові станції з окремих деталей. Маса, живлення, колеса й посадка рахуються з того, що поставив гравець.
// Орієнтири: Sojourner 10,6 кг, Spirit 185 кг, Zhurong 240 кг, «Луноход-1» 756 кг, Curiosity 899 кг, Perseverance 1025 кг; РІТЕГ MMRTG 45 кг і 110 Вт
const Craft = (() => {
  const PI = Math.PI, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), nf0 = (v, d = 0) => v.toLocaleString('uk-UA', { maximumFractionDigits: d, minimumFractionDigits: d });
  // m — кг, c — млн $, w — споживання, Вт. max — скільки можна поставити
  const G = [['base', 'Основа'], ['whl', 'Колеса'], ['pow', 'Струм'], ['ctl', 'Зв’язок'], ['sci', 'Прилади'], ['hot', 'Тепло'], ['ld', 'Посадка']];
  const P = {}, add = (g, id, n, m, c, w, t, o) => { P[id] = Object.assign({ g, id, n, m, c, w, t, max: 1 }, o); };
  add('base', 'fS', 'Рама мала', 4, 3, 0, 'тримає 30 кг, як Sojourner', { L: .62, W: .36, H: .14, cap: 30, one: 'f' });
  add('base', 'fM', 'Рама середня', 62, 14, 0, 'тримає 200 кг, як Spirit чи Zhurong', { L: 1.3, W: .8, H: .3, cap: 200, one: 'f' });
  add('base', 'fL', 'Рама велика', 330, 45, 0, 'тримає 900 кг, як Curiosity', { L: 2.1, W: 1.25, H: .42, cap: 900, one: 'f' });
  add('base', 'pS', 'Станція мала', 45, 10, 0, 'стоїть на місці, до 300 кг, як InSight', { L: 1.3, W: 1.3, H: .35, cap: 300, one: 'f', st: 1 });
  add('base', 'pL', 'Станція велика', 220, 30, 0, 'стоїть на місці, до 2 т', { L: 2.2, W: 2.2, H: .5, cap: 2000, one: 'f', st: 1 });
  add('whl', 'w1', 'Колеса 13 см', .4, .5, 0, 'для крихітного ровера, 1 см/с', { r: .065, b: .06, v: .012, load: 22, pr: 'алюміній' });
  add('whl', 'w2', 'Колеса 25 см', 6, 1.6, 0, 'алюмінієві, 5 см/с', { r: .125, b: .16, v: .05, load: 260 });
  add('whl', 'w3', 'Колеса 51 см', 14, 2, 0, 'сітчасті, як у «Лунохода», 28 см/с', { r: .255, b: .2, v: .28, load: 420, mesh: 1 });
  add('whl', 'w4', 'Колеса 53 см', 28, 5, 0, 'алюмінієві з ґрунтозачепами, 4 см/с', { r: .263, b: .33, v: .042, load: 900 });
  add('whl', 'w5', 'Колеса 82 см', 18, 6, 0, 'дротяні, як у місячного ровера, 3,6 м/с', { r: .41, b: .23, v: 3.6, load: 600, mesh: 1 });
  add('pow', 'sol', 'Сонячна панель 0,5 м²', 1.7, .6, 0, 'біля Землі близько 190 Вт, у темряві нічого', { a: .5, max: 12 });
  add('pow', 'rtg', 'РІТЕГ', 45, 75, 0, '110 Вт удень і вночі, гріє прилади', { e: 110, heat: 2000, max: 2 });
  add('pow', 'rtgS', 'РІТЕГ малий', 4.2, 12, 0, '5 Вт удень і вночі, для малого апарата', { e: 5, heat: 120, max: 3 });
  add('pow', 'bat', 'Акумулятор 500 Вт·год', 4, .5, 0, 'живить у темряві', { wh: 500, max: 12 });
  add('ctl', 'cpu', 'Комп’ютер', 3, 4, 7, 'без нього апарат мертвий', { need: 1 });
  add('ctl', 'cpu2', 'Запасний комп’ютер', 3, 4, 1, 'підхопить, якщо головний зависне');
  add('ctl', 'uhf', 'Антена до супутника', 1.5, 1.5, 4, 'зв’язок через апарат на орбіті', { com: 1 });
  add('ctl', 'hga', 'Тарілка до Землі', 8, 5, 12, 'прямий зв’язок із Землею', { com: 1 });
  add('ctl', 'eye', 'Щогла з камерами', 9, 6, 5, 'без очей ровер не поїде', { eye: 1, h: .75 });
  add('ctl', 'lid', 'Лазерний далекомір', 3, 5, 6, 'бачить каміння в темряві', { eye: 1 });
  add('sci', 'arm', 'Рука з буром', 32, 12, 3, 'бере зразки ґрунту', { sci: 2, smp: 1 });
  add('sci', 'sco', 'Черпак', 2, 1.5, 1, 'бере пухкий ґрунт', { sci: 1, smp: 1 });
  add('sci', 'spc', 'Лазерний спектрометр', 7, 9, 4, 'визначає склад каменю здалеку', { sci: 3 });
  add('sci', 'lab', 'Хімічна лабораторія', 70, 60, 14, 'шукає органіку, як SAM', { sci: 6 });
  add('sci', 'gpr', 'Радар під ґрунт', 5, 5, 4, 'бачить лід і шари до 10 м углиб', { sci: 2 });
  add('sci', 'met', 'Метеостанція', 5, 5, 3, 'тиск, вітер, температура', { sci: 1 });
  add('sci', 'sei', 'Сейсмометр', 9, 12, 2, 'слухає поштовхи планети, на роверах не ставлять', { sci: 3, stat: 1 });
  add('hot', 'ins', 'Теплий короб', 3, 1, 0, 'утеплює електроніку вдвічі краще', { ins: 1 });
  add('hot', 'rhu', 'Плутонієві грілки, 8 шт.', .4, 2, 0, '8 Вт тепла без струму', { heat: 8, max: 6 });
  add('ld', 'sky', 'Реактивний кран', 420, 60, 0, 'опускає ровер на тросах просто на колеса', { one: 'l', f: 1.1, fuel: 390, kn: 25, isp: 225 });
  add('ld', 'pad', 'Платформа з пандусами', 90, 18, 0, 'сідає на опори, ровер з’їжджає', { one: 'l', f: .32, fuel: 0, kn: 7.5, isp: 311 });
  add('ld', 'leg', 'Опори й двигун', 35, 8, 0, 'для станції, що стоїть на місці', { one: 'l', f: .1, fuel: 0, kn: 7.5, isp: 311, st: 1 });
  add('ld', 'bag', 'Надувні мішки', 45, 12, 0, 'удар до 24 м/с, апарат до 550 кг. Лише з парашутом, гальмівні ракети вже є', { one: 'l', f: .5, fuel: 0, kn: 9, isp: 225, vt: 24, lim: 550 });
  add('ld', 'fuel', 'Пальне посадки, 100 кг', 7, .2, 0, 'більше пального — більший запас гальмування', { max: 40, prop: 100 });
  add('ld', 'eng', 'Ще один двигун, 7,5 кН', 14, 2.5, 0, 'для важкого апарата й великої планети', { max: 8, kn: 7.5 });
  add('ld', 'ch1', 'Парашут 15 м', 26, 2, 0, 'де є повітря, на Марсі до 0,9 т', { ch: 179, max: 3 });
  add('ld', 'ch2', 'Парашут 21,5 м', 66, 5, 0, 'де є повітря, на Марсі до 3,5 т', { ch: 363, max: 3 });
  add('ld', 'ts', 'Щит 2,65 м', 270, 12, 0, 'вхід в атмосферу, апарат до 2,4 м', { one: 's', sd: 2.65 });
  add('ld', 'tm', 'Щит 3,4 м', 480, 20, 0, 'вхід в атмосферу, апарат до 3,1 м', { one: 's', sd: 3.4 });
  add('ld', 'tl', 'Щит 4,5 м', 850, 34, 0, 'вхід в атмосферу, апарат до 4,1 м', { one: 's', sd: 4.5 });
  // Готові зразки: з них зручно почати
  const T = [
    { n: 'Крихітний', i: 'як Sojourner', w: 'mars', p: { fS: 1, w1: 6, sol: 1, cpu: 1, uhf: 1, lid: 1, spc: 1, rhu: 1, bat: 1, sco: 0, bag: 1, ch1: 1, ts: 1 } },
    { n: 'Місяцехід', i: 'як «Луноход-1»', w: 'moon', p: { fL: 1, w3: 8, sol: 6, bat: 9, cpu: 1, hga: 1, eye: 1, sco: 1, spc: 1, ins: 1, rhu: 6, pad: 1, eng: 2, fuel: 14 } },
    { n: 'Марсохід', i: 'як Spirit', w: 'mars', p: { fM: 1, w2: 6, sol: 3, bat: 2, cpu: 1, uhf: 1, hga: 1, eye: 1, sco: 1, spc: 1, ins: 1, rhu: 1, bag: 1, ch1: 1, ts: 1 } },
    { n: 'Важкий марсохід', i: 'як Perseverance', w: 'mars', p: { fL: 1, w4: 6, rtg: 1, bat: 4, cpu: 1, cpu2: 1, uhf: 1, hga: 1, eye: 1, arm: 1, spc: 1, lab: 1, gpr: 1, met: 1, ins: 1, sky: 1, ch2: 1, tl: 1 } },
    { n: 'Станція', i: 'як InSight', w: 'mars', p: { pS: 1, sol: 6, bat: 4, cpu: 1, uhf: 1, sei: 1, met: 1, sco: 1, ins: 1, leg: 1, eng: 1, fuel: 1, ch1: 1, ts: 1 } }
  ];
  // Світи: a — а. о., tau — скільки світла доходить до ґрунту, nt — ніч, год, cold — найхолодніше, °C; air — чи є повітря; dv — запас гальмування двигуном, м/с (із запасом на зависання), vt — швидкість під 1 м² парашута на 1 кг
  const WD = { moon: { a: 1, tau: 1, nt: 354, cold: -173, dv: 2050, g: 1.62 }, mars: { a: 1.524, tau: .7, nt: 12.3, cold: -90, air: 1, dv: 260, g: 3.71, rho: .02 }, mercury: { a: .387, tau: 1, nt: 2112, cold: -180, dv: 3500, g: 3.7 }, venus: { a: .723, tau: .02, nt: 1400, cold: 460, air: 1, dv: 0, g: 8.87, rho: 65 }, titan: { a: 9.54, tau: .1, nt: 191, cold: -179, air: 1, dv: 0, g: 1.35, rho: 5.4 }, ceres: { a: 2.77, tau: 1, nt: 4.5, cold: -130, dv: 420, g: .28 }, europa: { a: 5.2, tau: 1, nt: 42.6, cold: -220, dv: 1700, g: 1.31 } };
  const cnt = (d, id) => d.p[id] || 0, on = d => Object.keys(d.p).filter(k => P[k] && d.p[k] > 0), pick = (d, k) => { const q = on(d).find(i => P[i].one === k); return q ? P[q] : null; }, whl = d => { const q = on(d).find(i => P[i].g === 'whl'); return q ? P[q] : null; }, sum = (d, f) => on(d).reduce((a, k) => a + (P[k][f] || 0) * d.p[k], 0);
  function calc(d) {
    const F = pick(d, 'f'), W = F && !F.st ? whl(d) : null, nw = W ? d.p[W.id] : 0, L = pick(d, 'l'), S = pick(d, 's'), R = { F, W, nw, L, S }; let m = 0, c = 0;
    for (const k of on(d)) { const q = P[k]; if (q.g === 'ld') continue; m += q.m * d.p[k]; c += q.c * d.p[k]; } m *= 1.25; /* кабелі, кріплення, мотори приводів і запас: у справжніх апаратах на це йде близько чверті */ R.m = m; let ld = 0, prop = 0, kn = 0, isp = 311;
    if (L) { ld += L.m * (L.id === 'sky' ? clamp(m / 900, .25, 1.3) : 1) + L.f * m * (L.id === 'sky' ? .25 : 1); prop += L.fuel * (L.id === 'sky' ? clamp(m / 900, .25, 1.3) : L.id === 'bag' ? 0 : 1); kn += L.id === 'bag' ? 0 : L.kn; isp = L.isp; c += L.c; }
    ld += sum(d, 'prop') * .07; prop += L && L.kn ? sum(d, 'prop') : 0; kn += L && L.kn ? cnt(d, 'eng') * 7.5 : 0; for (const k of ['eng', 'ch1', 'ch2', 'ts', 'tm', 'tl']) if (d.p[k]) { ld += P[k].m * d.p[k]; } for (const k of on(d)) if (P[k].g === 'ld' && P[k] !== L) c += P[k].c * d.p[k];
    if (L && L.id === 'bag') { prop = (m + ld) * .1; kn = (m + ld) * .02; }
    R.ld = ld; R.prop = prop; R.kn = kn; R.isp = isp; R.dry = m + ld; R.tot = m + ld + prop; R.c = c + 6; R.ch = sum(d, 'ch'); R.sd = S ? S.sd : 0; R.vt = L && L.vt && m <= L.lim ? L.vt : 6; R.over = L && L.lim && m > L.lim; R.dv = prop ? isp * 9.81 * Math.log(R.tot / (R.tot - prop)) : 0;
    // Розміри
    if (F) { const r = W ? W.r : 0, b = W ? W.b : 0; R.tr = F.W / 2 + b / 2 + .06; R.wb = F.L * .46; R.clr = F.st ? .55 : r * 1.55; R.w = F.st ? F.W + .25 : (R.tr + b / 2) * 2; R.l = F.st ? F.L + .25 : Math.max(F.L, R.wb * 2 + r * 2); R.top = R.clr + F.H; const R0 = Math.hypot(R.l, R.w); R.dia = Math.max(R0 * (L && L.id === 'pad' ? 1.18 : 1.02), .6); R.h = R.top + (cnt(d, 'eye') ? .35 : .15) + (L && L.id === 'pad' ? deckY(R) : 0);
      let zm = F.m * (R.clr + F.H * .5) + (W ? W.m * nw * r : 0), mm = F.m + (W ? W.m * nw : 0); for (const k of on(d)) { const q = P[k]; if (q.g === 'ld' || q.g === 'base' || q.g === 'whl') continue; const y = q.id === 'eye' ? R.top + .45 : /^(sol|hga)$/.test(k) ? R.top + .06 : q.id === 'bat' ? R.clr + F.H * .25 : R.clr + F.H * .55; zm += q.m * d.p[k] * y; mm += q.m * d.p[k]; } R.cg = zm / Math.max(mm, .1); R.tilt = F.st ? 60 : Math.atan2(R.tr, R.cg) * 180 / PI;
      R.area = F.L * F.W * .8; }
    R.base = sum(d, 'w'); R.wh = cnt(d, 'bat') * 500; R.sci = sum(d, 'sci'); R.heatFree = sum(d, 'heat'); R.rtg = cnt(d, 'rtg') * 110 + cnt(d, 'rtgS') * 5; R.sol = cnt(d, 'sol') * .5; R.smp = !!(cnt(d, 'arm') || cnt(d, 'sco')); R.eye = !!(cnt(d, 'eye') || cnt(d, 'lid')); R.com = !!(cnt(d, 'uhf') || cnt(d, 'hga')); return R;
  }
  const deckY = R => .55 + Math.min(.5, (R.F.L || 1) * .22);
  // Скільки тепла треба вночі: втрати корпусу за різниці температур
  const needHeat = (R, d, cold) => cold > 60 ? 0 : (cnt(d, 'ins') ? .5 : 1.1) * (1.2 + R.m * .055) * clamp((-20 - cold) / 100, 0, 2);
  // Поведінка на конкретному світі
  function on1(d, w) {
    const R = calc(d), q = WD[w], o = { R, w, L: [] }; if (!R.F) return o; const g = q.g, sun = 1361 / q.a ** 2 * q.tau; o.sun = R.sol * sun * .28; o.day = o.sun * .55 + R.rtg; o.heat = Math.max(0, needHeat(R, d, q.cold) - R.heatFree); o.night = R.base * .35 + o.heat; o.nightWh = Math.max(0, o.night - R.rtg) * q.nt;
    if (R.W) { const N = R.m * g / R.nw; o.pk = N / (R.W.b * R.W.r * .6) / 1000; o.mu = clamp(.92 - .0135 * o.pk, .3, .88); o.slope = Math.atan(Math.max(0, o.mu - .16)) * 180 / PI; o.tip = R.tilt; o.load = N / R.W.load; o.drv = R.m * g * .22 * R.W.v / .35 + R.nw * 1.5; o.v = o.load > 1 ? R.W.v * .4 : R.W.v; }
    o.t2w = R.kn * 1e3 / (R.tot * g); o.vpar = q.air && R.ch ? Math.sqrt(2 * (R.tot - R.prop * .1) * g / (q.rho * R.ch)) : 0; return o;
  }
  // Поради інженера: [добре?, текст]. bad — без цього політ марний
  function check(d, w) {
    const o = on1(d, w), R = o.R, q = WD[w], L = [], ok = m => L.push([1, m]), no = (m, b) => L.push([b ? 0 : 2, m]), nf = nf0; if (!R.F) return { o, L: [[0, 'Почніть з основи: рама для ровера або станція, що стоїть на місці']] };
    if (!R.F.st) { if (!R.W) no('Немає коліс: ровер не поїде', 1); else { if (R.nw < 4) no('Коліс треба щонайменше чотири', 1); if (o.load > 1) no(`Колеса перевантажені в ${nf(o.load, 1)} раза: візьміть більші або додайте`, o.load > 2); else ok(`Їде ${o.v < .1 ? nf(o.v * 100, 1) + ' см/с' : nf(o.v * 3.6, 1) + ' км/год'}, схил до ${nf(o.slope)}°`); if (R.tilt < 38) no(`Високий і вузький: перекинеться вже на ${nf(R.tilt)}°`); if (R.nw === 6) ok('Шість коліс долають камінь заввишки з колесо'); } }
    if (R.m - R.F.m > R.F.cap) no(`Рама тримає до ${nf(R.F.cap)} кг, а на ній ${nf(R.m - R.F.m)} кг`, 1); if (!cnt(d, 'cpu')) no('Немає комп’ютера: апаратом ніхто не керує', 1); if (!R.com) no('Немає антени: сигнал не дійде, керувати не вийде', 1); if (!R.F.st && !R.eye) no('Немає камер: наосліп їхати не можна', 1); if (cnt(d, 'sei') && !R.F.st) no('Сейсмометр на колесах чує лише власні мотори: він для станції');
    if (R.sol + R.rtg <= 0) no('Немає живлення: додайте сонячні панелі або РІТЕГ', 1); else { if (o.day < R.base) no(`Живлення замало: дає ${nf(o.day)} Вт, а треба ${nf(R.base)} Вт`, 1); else ok(`Живлення вдень ${nf(o.day)} Вт, приладам треба ${nf(R.base)} Вт`);
      if (q.cold > 100) no('460 °C: звичайна електроніка проживе близько двох годин'); else if (o.nightWh > R.wh) no(`Ніч триває ${q.nt > 48 ? nf(q.nt / 24) + ' діб' : nf(q.nt) + ' год'} і холод до ${nf(q.cold)} °C: акумуляторів треба ${nf(o.nightWh / 1000, 1)} кВт·год, є ${nf(R.wh / 1000, 1)}. Допоможуть грілки, теплий короб або РІТЕГ`); else ok('Переживе ніч'); }
    if (!R.L) no('Немає посадкової системи: апарат розіб’ється', 1); else {
      if (R.F.st && R.L.id !== 'leg' && R.L.id !== 'bag') no('Для станції беріть опори з двигуном або надувні мішки', 1); if (!R.F.st && R.L.id === 'leg') no('Ровер без платформи не з’їде: візьміть платформу, кран або мішки', 1); if (R.over) no(`Мішки витримують до 550 кг, а апарат важить ${nf(R.m)} кг`, 1);
      if (q.air) { if (!R.S) no('Без теплозахисту апарат згорить в атмосфері', 1); else if (R.sd * .92 < R.dia) no(`Апарат ${nf(R.dia, 1)} м не ховається за щит ${nf(R.sd, 1)} м`, 1); else ok('Щит накриває апарат'); if (!R.ch) no('Без парашута не загальмувати', 1); else { const v = o.vpar; if (R.L.id === 'bag') { if (v - 20 > R.dv * .8) no(`Під парашутом ${nf(v)} м/с: гальмівні ракети не впораються, візьміть більший парашут`, 1); else ok(`Парашут сповільнить до ${nf(v)} м/с, ракети й мішки доб’ють решту`); } else if (R.dv < v * 1.15 + 45 * Math.sqrt(q.g / 3.71)) no(`Під парашутом ${nf(v)} м/с, а двигун погасить лише ${nf(R.dv)}. Додайте пального`, 1); else ok(`Парашут сповільнить до ${nf(v)} м/с, решту погасить двигун`); } }
      else { if (R.ch || R.S) no('Тут немає повітря: парашут і щит лише зайва вага'); if (R.L.id === 'bag') no('Без повітря мішки не врятують: удар буде на кілометри за секунду', 1); else if (R.dv < q.dv) no(`Для посадки треба ${nf(q.dv)} м/с, є ${nf(R.dv)}. Додайте пального`, 1); else ok(`Пального на ${nf(R.dv)} м/с, треба ${nf(q.dv)}`); }
      if (R.L.kn) { if (o.t2w < 1.25) no(`Тяга лише ${nf(o.t2w, 1)} від ваги, не загальмує: додайте двигунів`, 1); else ok(`Тяга в ${nf(o.t2w, 1)} раза більша за вагу`); }
    }
    if (!R.sci) no('Без приладів мало користі: дослідження не продати'); return { o, L };
  }
  // Деталь для ангара: те саме, що готовий апарат із каталогу
  const cache = new Map(), key = d => { const s = JSON.stringify(on(d).sort().map(k => [k, d.p[k]])); let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h.toString(36); };
  function cat(d) { const k = key(d) + '|' + (d.n || ''); let q = cache.get(k); if (q) return q; const R = calc(d), rv = R.F && !R.F.st && !!R.W; q = { id: 'craft', cat: 'xm', kind: 'pay', look: 'craft', n: d.n || 'Мій апарат', t: 'зібрано руками', own: 1, dia: +Math.max(R.dia || .8, R.S ? R.sd : 0).toFixed(2), len: +(R.S ? R.sd * .7 : R.h || 1).toFixed(2), m: Math.round(R.dry + R.prop), c: R.c, caps: ['land'].concat(rv ? ['rover'] : [], R.sci >= 2 ? ['probe'] : [], R.eye ? ['photo'] : []), chute: R.ch, shield: R.S && R.sd * .92 >= R.dia ? 1 : 0, legs: R.L ? 1 : 0, sd: R.sd, vt: R.vt, inc: 0 }; if (R.prop && R.kn) q.eng = [R.prop / 1e3, R.kn, R.isp]; cache.set(k, q); if (cache.size > 60) cache.delete(cache.keys().next().value); return q; }
  // Ровер для фізики поверхні
  function rob(d) {
    const R = calc(d); if (!R.F || R.F.st || !R.W || R.nw < 4) return null; const k = 'cr' + key(d); if (!Rig.K[k]) { const n = R.nw / 2, w = []; for (let i = 0; i < n; i++) { const x = -R.wb + 2 * R.wb * i / (n - 1); w.push([x, -R.tr], [x, R.tr]); } const g = R.cg, h = R.top + (cnt(d, 'eye') ? .8 : .2), m = R.m, a = R.F.L / 2, b = R.F.W / 2; Rig.K[k] = { n: d.n || 'Мій ровер', m, I: [m * (R.w ** 2 + R.h ** 2) / 11, m * (R.l ** 2 + R.w ** 2) / 11, m * (R.l ** 2 + R.h ** 2) / 11], w, r: R.W.r, cg: g, v: R.W.v, mu: .75, tr: R.W.r * (R.nw === 6 ? 1.2 : .7), sag: R.W.r * .17, tilt: R.tilt * .95, skid: R.nw === 8 ? 1 : 0, wb: R.W.b, own: d, hull: [[a, R.clr - g, b], [a, R.clr - g, -b], [-a, R.clr - g, b], [-a, R.clr - g, -b], [a, R.top - g, b], [-a, R.top - g, -b], [a * .7, h - g, 0], [0, R.clr - g, 0]] }; }
    const o = { k, own: d }; if (R.L && R.L.id === 'pad') { const dk = deckY(R); Object.assign(o, { deck: dk, hl: R.l / 2 + .12, L: dk * 2.15 + .3, w: [Math.max(.05, R.tr - R.W.b / 2 - .07), R.tr + R.W.b / 2 + .07], hw: R.tr + R.W.b / 2 + .1 }); } else o.sky = 1; o.crane = R.L && R.L.id === 'sky'; return o;
  }
  // ---- Модель ----
  const mli = '#d9a33a', slv = '#d5d9d8', wh = '#efeee8';
  function body(b, d, o = {}) { // o.nw — без коліс (їх малює фізика), o.fold — складений
    const R = calc(d), F = R.F; if (!F) { b.box(.6, .05, .4, 0, .03, 0, 'metal', '#8f979a'); return R; } const { L, W, H } = F, y0 = R.clr, yt = R.top, Lx = L / 2, Wz = W / 2;
    if (!F.st && R.W) { const r = R.W.r, n = R.nw / 2, X = Array.from({ length: n }, (_, i) => -R.wb + 2 * R.wb * i / (n - 1)), zs = Wz + .015, rr = Math.max(.012, r * .13); [-1, 1].forEach(k => { const z = k * zs, zi = k * (R.tr - R.W.b / 2 + .01); if (n === 3) { const J = [X[2] * .45, y0 + H * .45, z], Q = [(X[0] + X[1]) / 2, r + (y0 - r) * .8, z]; b.rod([X[2], r, z], J, rr, 'metal', '#d9dcdc').rod(J, Q, rr, 'metal', '#d9dcdc').rod(Q, [X[0], r, z], rr, 'metal', '#c4c9ca').rod(Q, [X[1], r, z], rr, 'metal', '#c4c9ca').sph(rr * 1.7, ...J, 'metal', '#8f979a', { seg: 12, hs: 8 }).sph(rr * 1.5, ...Q, 'metal', '#8f979a', { seg: 12, hs: 8 }); b.rod(J, [J[0], J[1], k * (Wz - .03)], rr, 'metal', '#8f979a'); } else X.forEach(x => b.rod([x, r, z], [x * .8, y0 + H * .3, z], rr, 'metal', '#c4c9ca').rod([x * .8, y0 + H * .3, z], [x * .8, y0 + H * .3, k * (Wz - .03)], rr, 'metal', '#8f979a')); X.forEach(x => b.rod([x, r, z], [x, r, zi], rr * .9, 'metal', '#8f979a')); if (!o.nw) X.forEach(x => wheelAt(b, x, r, k * R.tr, r, R.W.b, R.W.mesh)); }); }
    b.box(L, H, W, 0, y0 + H / 2, 0, cnt(d, 'ins') ? 'foil' : 'paint', cnt(d, 'ins') ? mli : wh).box(L * 1.02, .025, W * 1.02, 0, yt, 0, 'metal', '#c4c9ca');
    if (F.st && o.pl !== 0) { const s = o.fold ? .3 : .62; [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([i, k]) => { const a = [i * (Lx - .04), y0 + H * .5, k * (Wz - .04)], q = [i * (Lx + s * .62), .05, k * (Wz + s * .62)]; b.rod(a, q, .035, 'metal', '#c4c9ca').rod([i * (Lx - .04), y0 + .03, k * (Wz - .04)], [a[0] + (q[0] - a[0]) * .7, a[1] + (q[1] - a[1]) * .7, a[2] + (q[2] - a[2]) * .7], .02, 'metal', '#a9b0b1').can(.13, .15, .05, .01, 'metal', '#8f979a', { x: q[0], z: q[2] }); }); }
    const sol = cnt(d, 'sol'); if (sol) { const T = yt + .03, deck = Math.min(sol * .5, R.area), rest = sol * .5 - deck; b.box(L * .96, .02, W * .96 * Math.min(1, deck / R.area), 0, T, 0, 'solar'); if (rest > .05) { const w1 = Math.min(L * .95, 1.6), l1 = rest / 2 / w1; [-1, 1].forEach(k => { if (o.fold) b.box(w1, Math.min(l1, .9), .03, 0, T + Math.min(l1, .9) / 2 - .02, k * (Wz + .012), 'solar').rod([0, T - .02, k * (Wz - .04)], [0, T + .05, k * (Wz + .02)], .02, 'metal', '#8f979a'); else b.box(w1, .02, l1, 0, T + .02, k * (Wz + l1 / 2), 'solar').rod([-w1 * .3, T, k * (Wz - .05)], [-w1 * .3, T + .005, k * (Wz + l1 * .95)], .016, 'metal', '#a9b0b1').rod([w1 * .3, T, k * (Wz - .05)], [w1 * .3, T + .005, k * (Wz + l1 * .95)], .016, 'metal', '#a9b0b1'); }); } }
    const rt = cnt(d, 'rtg'), rs = cnt(d, 'rtgS'); for (let i = 0; i < rt; i++) b.at([-Lx - .2, yt - H * .15, (i - (rt - 1) / 2) * .55, 0, 0, .95], () => { b.can(.13, .13, .5, -.25, 'dull', '#4a4f52'); b.around(8, () => b.box(.13, .48, .012, .18, 0, 0, 'dull', '#e2e2dc')); b.rod([0, -.2, 0], [.27, -.05, 0], .025, 'metal', '#a9b0b1'); }); for (let i = 0; i < rs; i++) b.can(.05, .05, .16, yt, 'dull', '#3a3f42', { x: -Lx * .8, z: (i - 1) * .13 }).can(.075, .075, .02, yt + .06, 'metal', '#c4c9ca', { x: -Lx * .8, z: (i - 1) * .13 });
    const s = Math.min(1, .55 + L * .22); if (cnt(d, 'eye')) { const x = Lx * .72, z = Wz * .45, h = (o.fold ? .12 : .62) * s; b.rod([x, yt - .02, z], [x, yt + h, z], .028 * s, 'metal', '#eceeec'); b.box(.2 * s, .15 * s, .36 * s, x, yt + h + .06, z, 'paint', '#f4f4f0'); [-1, 1].forEach(k => b.at([x + .1 * s, yt + h + .06, z + k * .1 * s, 0, 0, -PI / 2], () => b.can(.045 * s, .045 * s, .03, 0, 'glass', '#0d1620', { seg: 14 }))); }
    if (cnt(d, 'lid')) b.can(.06 * s, .06 * s, .1, yt, 'dull', '#23272a', { x: Lx * .85, z: -Wz * .1 }).can(.063 * s, .063 * s, .03, yt + .04, 'glass', '#5a1616', { x: Lx * .85, z: -Wz * .1 });
    if (cnt(d, 'hga')) { const x = -Lx * .45, z = -Wz * .5; b.rod([x, yt - .02, z], [x, yt + .2 * s, z], .025 * s, 'metal', '#c4c9ca').dish((F.L > 1 ? .28 : .16), x, yt + .19 * s, z, .35); } if (cnt(d, 'uhf')) b.can(.035, .035, .22 * s, yt, 'paint', wh, { x: -Lx * .75, z: Wz * .6 }).can(.05, .05, .015, yt + .22 * s, 'metal', '#a9b0b1', { x: -Lx * .75, z: Wz * .6 });
    if (cnt(d, 'arm')) { const a = o.fold ? [[Lx, y0 + H * .5, -Wz * .5], [Lx + .16, y0 + H * .8, -Wz * .2], [Lx + .12, y0 + H * .6, Wz * .4]] : [[Lx, y0 + H * .6, -Wz * .4], [Lx + .5 * s, yt + .25 * s, -Wz * .4], [Lx + .85 * s, y0 + .1, -Wz * .3]]; b.sph(.05 * s, ...a[0], 'metal', '#8f979a', { seg: 12, hs: 8 }).rod(a[0], a[1], .035 * s, 'metal', '#c4c9ca').rod(a[1], a[2], .03 * s, 'metal', '#c4c9ca').sph(.045 * s, ...a[1], 'metal', '#8f979a', { seg: 12, hs: 8 }); b.box(.16 * s, .18 * s, .16 * s, ...a[2], 'metal', '#8f979a').rod([a[2][0], a[2][1] - .05, a[2][2]], [a[2][0], a[2][1] - .2 * s, a[2][2]], .015, 'metal', '#5b6163'); }
    if (cnt(d, 'sco')) b.rod([Lx - .01, y0 + H * .4, Wz * .4], [Lx + .22 * s, y0 + H * .7, Wz * .4], .016, 'metal', '#c4c9ca').rod([Lx + .22 * s, y0 + H * .7, Wz * .4], [Lx + .36 * s, y0 + .02, Wz * .4], .014, 'metal', '#c4c9ca').box(.09, .05, .08, Lx + .36 * s, y0 + .02, Wz * .4, 'metal', '#8f979a');
    if (cnt(d, 'spc')) b.box(.14 * s, .1 * s, .14 * s, Lx * .3, yt + .05 * s, Wz * .55, 'gold', '#d9b24a').at([Lx * .3 + .07 * s, yt + .05 * s, Wz * .55, 0, 0, -PI / 2], () => b.can(.035, .035, .03, 0, 'glass', '#0d1620', { seg: 12 })); if (cnt(d, 'lab')) b.box(L * .26, .12, W * .4, -Lx * .05, yt + .06, -Wz * .35, 'gold', '#c9a24a').can(.03, .04, .06, yt + .11, 'metal', '#a9b0b1', { x: -Lx * .05, z: -Wz * .35 });
    if (cnt(d, 'gpr')) b.box(.05, .03, W * .7, -Lx - .03, y0 + .04, 0, 'metal', '#c9a24a').box(.05, .03, .04, -Lx - .01, y0 + .04, 0, 'metal', '#8f979a'); if (cnt(d, 'met')) b.rod([-Lx * .9, yt - .01, -Wz * .85], [-Lx * .9, yt + .45 * s, -Wz * .85], .014, 'metal', '#c4c9ca').rod([-Lx * .9, yt + .4 * s, -Wz * .85 - .08], [-Lx * .9, yt + .4 * s, -Wz * .85 + .08], .012, 'metal', '#8f979a').sph(.03, -Lx * .9, yt + .46 * s, -Wz * .85, 'paint', wh, { seg: 12, hs: 8 }); if (cnt(d, 'sei')) b.sph(.17, Lx * .2, yt, Wz * .3, 'metal', '#d9d6cc', { tl: PI / 2 });
    return R;
  }
  function wheelAt(b, x, y, z, r, w, mesh) { b.at([x, y, z, PI / 2, 0, 0], () => { b.cyl(r, r, w, -w / 2, 'metal', mesh ? '#8a8f90' : '#5a5f60', { seg: 24 }); b.ring(r, r * .05, w / 2, 'metal', '#a9b0b1', 24).ring(r, r * .05, -w / 2, 'metal', '#a9b0b1', 24); b.around(6, () => b.rod([0, 0, 0], [r, 0, 0], r * .06, 'metal', '#c4c9ca')); b.can(r * .25, r * .25, w * .6, -w * .3, 'metal', '#8f979a'); }); }
  function bell(b, x, y, z, d) { b.at([x, y, z], () => b.cyl(d / 2, d * .16, d * .8, 0, 'bell', '#8a7a6d', { seg: 20 }).can(d * .2, d * .2, d * .25, d * .78, 'metal', '#a7a29a')); }
  function platform(b, d, fold) { const R = calc(d), y = deckY(R), hl = R.l / 2 + .12, hw = R.w / 2 + .06, s = fold ? .25 : .75, n = clamp(Math.round(R.kn / 7.5), 1, 8); b.box(hl * 2, .05, hw * 2, 0, y - .025, 0, 'metal', '#a9b0b1').box(hl * 1.5, y * .42, hw * 1.35, 0, y - .05 - y * .21, 0, 'foil', mli); [-1, 1].forEach(k => { b.sph(Math.min(.32, hw * .5), 0, y - .12 - y * .2, k * hw * .82, 'metal', '#c4c9ca'); [-1, 1].forEach(i => { const q = [i * (hl + s * .45), .05, k * (hw + s * .45)]; b.rod([i * hl * .85, y - .04, k * hw * .85], q, .04, 'metal', '#c4c9ca').rod([i * hl * .7, y * .62, k * hw * .62], [i * (hl * .85 + (hl * .15 + s * .45) * .65), y - (y - .05) * .65, k * (hw * .85 + (hw * .15 + s * .45) * .65)], .025, 'metal', '#a9b0b1').can(.14, .17, .06, .01, 'metal', '#8f979a', { x: q[0], z: q[2] }); }); }); for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, q = n > 1 ? Math.min(hl, hw) * .42 : 0; bell(b, Math.cos(a) * q, y * .55 - .05 - .24, Math.sin(a) * q, .24); } return y; }
  // Повертає [ширина, висота]. st.land — уже сів, st.fold — складений у ракеті
  function look(b, st, d) {
    const R = calc(d); if (!R.F) { body(b, d); return [.8, .6]; } const DM = Math.max(R.dia, R.sd || 0);
    if (st.fold && R.S) { const r = R.sd / 2, h = r * 1.3; b.lathe([[0, 0], [r * .5, r * .1], [r * .92, r * .36], [r, r * .48], [r * .97, r * .53]], 'abl', '#c9a27e'); b.lathe([[r * .985, r * .53], [r * .82, r * .86], [r * .5, r * 1.2], [r * .3, h]], 'paint', '#f2efe6'); b.can(r * .3, r * .3, .05, h - .02, 'foil', mli).ring(r * .985, .03, r * .52, 'metal', '#8f979a'); return [DM, h + .03]; }
    const pad = R.L && R.L.id === 'pad'; let y = 0; if (pad) { y = platform(b, d, st.fold); if (st.land === true) return [DM, y + .1]; if (st.fold || st.land) [-1, 1].forEach(k => b.box(.05, Math.min(1.3, y * 1.6), R.w * .8, k * (R.l / 2 + .12), y + Math.min(1.3, y * 1.6) / 2 - .04, 0, 'metal', '#8f979a')); }
    if (st.land === true && R.L && !R.F.st && st.sky0) return [DM, R.top]; b.at([0, y, 0], () => body(b, d, { fold: st.fold })); if (R.F.st && R.kn && R.L && R.L.kn) { const n = clamp(Math.round(R.kn / 7.5), 1, 6); for (let i = 0; i < n; i++) { const a = i / n * 2 * PI + .4, q = n > 1 ? R.F.L * .28 : 0; bell(b, Math.cos(a) * q, R.clr - .22, Math.sin(a) * q, .2); } } return [DM, y + R.h];
  }
  const blank = () => ({ v: 1, n: 'Мій ровер', w: 'mars', p: { fM: 1 } }), ok = d => !!(d && d.p && typeof d.p === 'object' && Object.keys(d.p).length < 60 && Object.entries(d.p).every(([k, v]) => P[k] && Number.isInteger(v) && v >= 0 && v <= 40));
  // Додати чи зняти деталь; несумісне міняється саме
  function put(d, id, n) { const q = P[id]; if (!q) return; if (n <= 0) { delete d.p[id]; return; } if (q.one) for (const k of on(d)) if (P[k].one === q.one && k !== id) delete d.p[k]; if (q.g === 'whl') { for (const k of on(d)) if (P[k].g === 'whl' && k !== id) delete d.p[k]; const f = pick(d, 'f'); if (f && f.st) { delete d.p[f.id]; d.p.fM = 1; } d.p[id] = clamp(n, 4, 8); return; } if (q.one === 'f' && q.st) for (const k of on(d)) if (P[k].g === 'whl') delete d.p[k]; d.p[id] = clamp(n, 1, q.max); }
  return { G, P, T, WD, calc, on1, check, cat, rob, look, body, blank, ok, put, on, cnt, key, needHeat, deckY, pick, whl };
})();
if (typeof module !== 'undefined') module.exports = Craft;
