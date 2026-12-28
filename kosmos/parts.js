// Каталог деталей і збірка. Характеристики близькі до реальних деталей того самого класу, назви вигадані.
const Parts = (() => {
  const { G0 } = Space, PI = Math.PI;
  // vac, sl — тяга, кН; iv, is — питомий імпульс, с; m — маса, т; c — ціна, млн $; d — діаметр сопла, м; r — надійність одного пуску
  const E = (n, t, f, vac, sl, iv, is, m, c, d, r, v) => ({ n, t, f, vac, sl, iv, is, m, c, d, r, v: v || 0 });
  const ENG = {
    iskra: E('Іскра', 'малий, електронасос', 'rp', 26, 24, 311, 290, .035, .08, .3, .996), iskraV: E('Іскра-В', 'малий вакуумний', 'rp', 27, 8, 343, 100, .05, .12, .8, .995, 1),
    svarog: E('Сварог', 'багаторазовий', 'rp', 914, 845, 311, 282, .47, .8, .95, .999), svarogV: E('Сварог-В', 'вакуумний', 'rp', 981, 300, 348, 110, .55, 1.1, 2.4, .998, 1),
    dnipro: E('Дніпро', 'чотирикамерний, перевірений', 'rp', 1020, 838, 320, 263, 1.2, 2.2, 1.7, .9985), polonyna: E('Полонина', 'економний верхній', 'rp', 294, 60, 359, 90, .55, 3, 1.6, .997, 1),
    grim: E('Грім', 'важкий двокамерний', 'rp', 4152, 3827, 338, 311, 5.5, 10, 2.6, .998), velet: E('Велет', 'найбільша тяга', 'rp', 7770, 6770, 304, 263, 8.4, 14, 3.6, .996),
    stryboh: E('Стрибог', 'багаторазовий', 'ch4', 2470, 2300, 350, 327, 1.6, 1, 1.3, .9975), strybohV: E('Стрибог-В', 'вакуумний', 'ch4', 2530, 1500, 375, 220, 1.9, 1.2, 2.4, .997, 1), vulkan: E('Вулкан', 'потужний стартовий', 'ch4', 2600, 2400, 339, 312, 2.6, 7, 1.9, .996),
    khvylia: E('Хвиля', 'стартовий, високий тиск', 'lh', 2279, 1859, 452, 366, 3.5, 18, 2.3, .9985), zahrava: E('Заграва', 'центральний блок', 'lh', 1390, 960, 432, 318, 2.1, 9, 2.1, .997), zoria: E('Зоря', 'верхній великий', 'lh', 1033, 480, 421, 200, 1.8, 7, 2, .996, 1), rosa: E('Роса', 'верхній класичний', 'lh', 110, 20, 462, 90, .3, 4, 2.1, .9985, 1), veselka: E('Веселка', 'верхній, багато запусків', 'lh', 180, 40, 457, 100, .55, 6, 2.2, .997, 1),
    skif: E('Скіф', 'довге зберігання, стартовий', 'hy', 1832, 1672, 316, 287, 1.3, 3, 1.4, .997), dzherelo: E('Джерело', 'верхній', 'hy', 45, 25, 322, 180, .1, .8, 1.1, .999, 1), komar: E('Комар', 'маневровий', 'hy', 6, 3, 318, 160, .02, .2, .35, .9995, 1),
    atom: E('Атом', 'ядерний, експериментально', 'nh', 334, 60, 875, 160, 7, 45, 2.8, .99, 1), atomM: E('Атом-М', 'ядерний малий, експериментально', 'nh', 111, 20, 900, 160, 2.6, 28, 1.7, .99, 1)
  };
  // Висота бічного блока над зрізом центральних сопел (y — низ бака ядра). У пакетних ракет сопла всіх блоків на одному рівні, як у Р-7, Дельти-4 чи Ангари. Малі порохові висять трохи вище
  const sideY = (y, solid, bl, cl) => y <= 0 || !solid || bl > cl * .5 ? 0 : y * .4;
  const FUEL = { rp: { n: 'гас + кисень', k: .045, rho: 1.03, col: '#eef0ee' }, ch4: { n: 'метан + кисень', k: .048, rho: .83, col: '#b9c1c4' }, lh: { n: 'водень + кисень', k: .1, rho: .36, col: '#d9813c' }, hy: { n: 'гідразин + АТ', k: .08, rho: 1.2, col: '#dfe5d4' }, nh: { n: 'водень для ядерного', k: .16, rho: .071, col: '#c9a24a' } };
  const DIA = [1.2, 2.4, 3.7, 5.2, 7, 9, 12];
  const CAT = {}, add = (id, o) => { CAT[id] = Object.assign({ id }, o); };
  const area = d => PI * d * d / 4, vol = (d, l, f) => area(d) * l * .93 * FUEL[f].rho;
  const nozz = e => Math.max(.5, e.d * 1.45);
  // --- Баки ---
  [['rp', [[1.2, 3], [1.2, 9], [2.4, 6], [2.4, 14], [3.7, 5], [3.7, 11], [3.7, 24], [3.7, 40], [5.2, 12], [5.2, 26], [7, 24], [9, 34]]], ['ch4', [[1.2, 5], [3.7, 10], [3.7, 26], [5.2, 14], [7, 22], [9, 16], [9, 24], [9, 62], [12, 50]]], ['lh', [[2.4, 6], [3.7, 8], [3.7, 14], [5.2, 12], [5.2, 26], [7, 40], [9, 20], [9, 40]]], ['hy', [[1.2, 1.5], [2.4, 2.5], [2.4, 8], [3.7, 8], [3.7, 18]]], ['nh', [[5.2, 12], [7, 18], [9, 18], [9, 30]]]].forEach(([f, L]) => L.forEach(([d, l]) => add(`t_${f}_${d}_${l}`, { cat: 'tank', kind: 'tank', f, dia: d, len: l, n: `Бак ${d}×${l} м`, t: FUEL[f].n })));
  // --- Двигуни та зв'язки ---
  for (const k in ENG) { const e = ENG[k]; add('e_' + k, { cat: 'eng', kind: 'eng', eng: k, count: 1, dia: Math.max(1.2, DIA.find(x => x >= e.d) || 3.7), n: e.n, t: `${e.t}, ${e.vac} кН, ${e.iv} с` }); }
  [['iskra', 9, 1.2], ['svarog', 9, 3.7], ['svarog', 5, 3.7], ['dnipro', 4, 3.7], ['grim', 2, 5.2], ['velet', 5, 9], ['stryboh', 3, 5.2], ['stryboh', 9, 7], ['stryboh', 33, 9], ['strybohV', 6, 9], ['vulkan', 7, 7], ['khvylia', 3, 7], ['khvylia', 4, 7], ['zoria', 5, 9], ['rosa', 4, 5.2], ['skif', 6, 3.7], ['atom', 3, 9]].forEach(([k, n, d]) => add(`e_${k}_${n}`, { cat: 'eng', kind: 'eng', eng: k, count: n, dia: d, n: `${ENG[k].n} ×${n}`, t: `зв’язка, ${ENG[k].vac * n} кН` }));
  // --- Твердопаливні ---
  [['sr1', 'Петарда', 1.2, 9, 12, 1.6, 420, 380, 278, 1.6], ['sr2', 'Булава', 2.1, 16, 44, 5, 1100, 1000, 276, 4], ['sr3', 'Довбня', 2.1, 25, 90, 10, 2100, 1900, 275, 7], ['sr4', 'Таран', 3.4, 13, 140, 11, 4300, 3900, 279, 14], ['sr5', 'Стовп', 3.7, 45, 500, 82, 13800, 12500, 268, 35]].forEach(([id, n, dia, len, p, dry, vac, sl, iv, c]) => add(id, { cat: 'solid', kind: 'solid', n, dia, len, prop: p, dry, vac, sl, iv, c, r: .994, side: 1, t: `тверде паливо ${p} т, ${vac} кН` }));
  // --- Каркас ---
  DIA.forEach(d => { add('sep' + d, { cat: 'frame', kind: 'sep', dia: d, len: Math.max(.9, d * .75), m: 25 * d * d + 20, c: .05 + d * .04, n: `Роз’єднувач ${d} м`, t: 'ділить ракету на ступені' }); });
  add('sepR', { cat: 'frame', kind: 'sepR', dia: .4, len: 2, m: 250, c: .3, n: 'Бічний роз’єднувач', t: 'тримає бічний блок' }); add('sideC', { cat: 'frame', kind: 'sideC', dia: .4, len: 2, m: 1000, c: .5, n: 'Бічний блок-копія', t: 'повторює перший ступінь' });
  DIA.slice(0, 6).forEach(d => add('nose' + d, { cat: 'frame', kind: 'nose', dia: d, len: d * 1.15, m: 45 * d * d, c: .1 + d * .05, n: `Носовий конус ${d} м`, t: 'менший опір повітря' }));
  [2.6, 4.2, 5.2, 7.5, 9.5].forEach(d => add('fair' + d, { cat: 'frame', kind: 'fair', dia: d, len: d * 2.3, m: 62 * d * d + 120, c: .3 + d * .5, n: `Обтічник ${d} м`, t: 'накриває супутник, скидається в космосі' }));
  // --- Посадка ---
  [['legS', 'Опори малі', 300, .3, 1.5], ['legM', 'Опори ступеня', 2100, 1.2, 9], ['legL', 'Опори важкі', 14000, 4, 9]].forEach(([id, n, m, c, L]) => add(id, { cat: 'land', kind: 'legs', side: 1, n, m, c, len: L, dia: .5, num: 4, t: 'без них апарат перекинеться' }));
  [['gridS', 'Решітчасті керма', 700, .8], ['gridL', 'Решітчасті керма великі', 9000, 3]].forEach(([id, n, m, c]) => add(id, { cat: 'land', kind: 'grid', side: 1, n, m, c, len: 1.6, dia: 1.4, num: 4, t: 'точна посадка на платформу чи у вежу' }));
  [['ch1', 'Парашут 0,5 т', 40, .1, 160], ['ch2', 'Парашут 5 т', 220, .4, 1500], ['ch3', 'Три парашути 12 т', 600, 1, 3600]].forEach(([id, n, m, c, A]) => add(id, { cat: 'land', kind: 'chute', n, m, c, chute: A, len: .8, dia: 1.4, t: 'лише там, де є повітря' }));
  [2.4, 3.7, 5.2, 9].forEach(d => add('tps' + d, { cat: 'land', kind: 'shield', dia: d, len: .5, m: 75 * d * d, c: .4 + d * .35, n: `Теплозахист ${d} м`, t: 'вхід в атмосферу на великій швидкості' }));
  [['rcsS', 'Газові двигунці', 90, .15], ['rcsL', 'Газові двигунці великі', 420, .6]].forEach(([id, n, m, c]) => add(id, { cat: 'land', kind: 'rcs', side: 1, n, m, c, len: 1, dia: .6, num: 4, t: 'чотири колодки сопел: повертають ракету без тяги' }));
  add('finS', { cat: 'land', kind: 'fin', side: 1, n: 'Стабілізатори', m: 160, c: .1, len: 2.4, dia: 1.6, num: 4, t: 'стійкість у щільному повітрі' });
  // --- Кабіни ---
  add('cap1', { cat: 'crew', kind: 'pay', look: 'crew', crew: 1, dia: 2.4, len: 2.9, m: 1500, c: 14, chute: 520, shield: 1, legs: 1, n: 'Капсула «Перша»', t: '1 людина, свій щит і парашут' });
  add('cap3', { cat: 'crew', kind: 'pay', look: 'crew', crew: 3, dia: 3.7, len: 4.4, m: 5600, c: 38, chute: 1900, shield: 1, legs: 1, n: 'Капсула «Троє»', t: '3 людини, повернення з Місяця' });
  add('crew', { cat: 'crew', kind: 'pay', look: 'crew', crew: 4, dia: 4.6, len: 5.5, m: 9000, c: 55, chute: 2900, shield: 1, legs: 1, n: 'Капсула «Четвірка»', t: '4 людини, система порятунку' });
  add('cargo', { cat: 'crew', kind: 'pay', look: 'crew', dia: 3.7, len: 4.4, m: 6500, c: 24, chute: 2100, shield: 1, legs: 1, caps: ['cargo'], n: 'Вантажна капсула', t: 'вантаж для станції та назад' });
  // --- Супутники й апарати: caps — що вміє, inc — дохід тис. $ на добу
  const S = (id, n, m, c, look, dia, len, caps, t, o) => add(id, Object.assign({ cat: 'sat', kind: 'pay', n, m, c, look, dia, len, caps, t }, o));
  S('mass', 'Тестовий вантаж 250 кг', 250, .1, 'cube', 1.1, 1.8, ['test'], 'для першого пуску'); S('mass5', 'Тестовий вантаж 5 т', 5000, .3, 'cube', 2, 1.8, ['test'], 'для випробувань');
  S('cube', 'Мікросупутники, 12 шт.', 180, 1.5, 'flat', 1.1, 1.4, ['edu'], 'університетські', { count: 12, inc: 1 }); S('sat8', 'Інтернет-супутники, 8 шт.', 2200, 6, 'flat', 2.4, 1.9, ['net'], 'орбіта 500+ км', { count: 8, inc: 22 }); S('sat24', 'Інтернет-супутники, 20 шт.', 13000, 14, 'flat', 3.6, 3.6, ['net'], 'орбіта 500+ км', { count: 20, inc: 55 });
  S('navs', 'Навігаційний', 1600, 32, 'sat', 1.9, 4.2, ['nav'], 'висота близько 20 200 км', { eng: [.75, 2, 318], inc: 30 }); S('weather', 'Метеосупутник', 2200, 25, 'sat', 1.9, 4.4, ['weather'], 'полярна орбіта', { inc: 26 }); S('radar', 'Радарний', 2900, 48, 'radar', 2.2, 4.6, ['radar'], 'бачить крізь хмари', { inc: 40 }); S('eye', 'Знімання Землі', 1100, 22, 'eye', 1.7, 3.6, ['photo'], 'знімки до 30 см', { inc: 28 }); S('spy', 'Розвідувальний', 9500, 160, 'scope', 3, 9, ['spy'], 'військове замовлення');
  S('geo', 'Телекомсупутник', 5400, 60, 'sat', 2.4, 4.4, ['comm'], 'геостаціонарна орбіта', { eng: [2.9, 6, 320], inc: 95 }); S('relay', 'Ретранслятор', 1400, 20, 'deep', 2.2, 3, ['relay'], 'зв’язок із далекими апаратами', { eng: [.6, 2, 318], inc: 10 });
  S('scope', 'Космічний телескоп', 11000, 180, 'scope', 3.2, 10.4, ['scope'], 'орбіта 500+ км'); S('scopeX', 'Рентгенівський телескоп', 4800, 130, 'scope', 2.6, 8, ['scope', 'xray'], 'дуже витягнута орбіта', { eng: [1.6, 6, 320] }); S('station', 'Модуль станції', 19000, 140, 'station', 4.3, 10, ['station'], 'низька орбіта');
  S('probe', 'Дослідницький зонд', 2400, 45, 'probe', 2.2, 3.5, ['probe', 'photo'], 'прольоти й орбіти планет', { eng: [1.3, 8, 322] }); S('probeL', 'Великий орбітальний зонд', 6000, 120, 'probe', 3, 4.6, ['probe', 'photo', 'radar'], 'орбіта планет-гігантів', { eng: [3.7, 12, 322] }); S('deep', 'Далекий зонд із РІТЕГ', 800, 70, 'deep', 2.4, 3, ['probe', 'photo'], 'за межі Сонячної системи');
  S('lander', 'Посадковий апарат', 5200, 60, 'lander', 3.6, 3.7, ['land'], 'посадка будь-де, щит і парашут', { eng: [3.2, 45, 325], legs: 1, shield: 1, chute: 700 }); S('landS', 'Малий посадковий', 1400, 28, 'lander', 2.4, 2.6, ['land'], 'Місяць, супутники, астероїди', { eng: [.85, 12, 320], legs: 1, shield: 1, chute: 220 }); S('rover', 'Планетохід', 4000, 90, 'rover', 3.6, 3.7, ['land', 'rover'], 'їздить після посадки', { eng: [1.5, 32, 310], legs: 1, shield: 1, chute: 900 }); S('hot', 'Венеріанський апарат', 2600, 150, 'lander', 2.8, 3, ['land', 'hot'], 'жаротривка електроніка, експериментально', { eng: [.7, 14, 315], legs: 1, shield: 1, chute: 260 });
  // --- Власний супутник: платформа + модулі
  [['busS', 'Платформа мала', 1.2, 1, 120, 2], ['busM', 'Платформа середня', 1.9, 1.8, 480, 6], ['busL', 'Платформа велика', 2.6, 2.6, 1300, 14]].forEach(([id, n, d, l, m, c]) => add(id, { cat: 'mod', kind: 'bus', n, dia: d, len: l, m, c, t: 'основа власного супутника' }));
  const M = (id, n, m, c, cap, t, o) => add(id, Object.assign({ cat: 'mod', kind: 'mod', side: 1, n, m, c, cap, dia: 1, len: 1, num: 1, t }, o));
  M('mSol', 'Сонячні панелі', 60, .8, 'pow', 'живлення до Юпітера', { num: 2, look: 'solar', dia: 3.6 }); M('mRtg', 'РІТЕГ', 58, 14, 'pow', 'ядерне живлення для далеких місій', { look: 'rtg' }); M('mDish', 'Гостронаправлена антена', 45, 2.5, 'comm', 'зв’язок', { look: 'dish' }); M('mNet', 'Інтернет-антени', 90, 3, 'net', 'мережа', { look: 'box' }); M('mCam', 'Телеоб’єктив', 140, 9, 'photo', 'знімки', { look: 'cam' }); M('mRad', 'Радар', 310, 16, 'radar', 'крізь хмари', { look: 'panel', num: 2, dia: 2.6 }); M('mMet', 'Метеоприлади', 120, 8, 'weather', 'погода', { look: 'box' }); M('mNav', 'Атомний годинник', 70, 11, 'nav', 'навігація', { look: 'box' }); M('mTel', 'Дзеркало телескопа', 900, 60, 'scope', 'астрономія', { look: 'cam', dia: 1.6 }); M('mSci', 'Наукові прилади', 85, 7, 'probe', 'спектрометр, магнітометр', { look: 'boom' });
  M('mCpu', 'Запасний комп’ютер', 24, 3, 'cpu', 'підхопить керування, якщо зависне головний', { look: 'box', sure: 1 }); M('mBat', 'Акумулятори', 75, 1.6, 'bat', 'живлять апарат у тіні Землі', { look: 'bat', sure: 1 }); M('mGyr', 'Гіродини', 48, 4, 'gyr', 'повертають апарат без палива', { look: 'gyr', sure: 1 });
  add('mEng', { cat: 'mod', kind: 'sprop', n: 'Маневрова установка', dia: 1.6, len: 1.3, m: 90, c: 1.4, prop: 700, t: 'гідразин 0,7 т, 3 кН', vac: 3 });
  // --- Розширений каталог: те, з чого складають справжні ракети й апарати, крім уже наявного ---
  [['rp', 1.8, 8], ['rp', 2.4, 20], ['rp', 3.7, 32], ['rp', 5.2, 40], ['rp', 12, 40], ['ch4', 2.4, 12], ['ch4', 3.7, 18], ['ch4', 5.2, 30], ['ch4', 7, 45], ['ch4', 9, 40], ['lh', 3.7, 24], ['lh', 5.2, 40], ['lh', 7, 16], ['lh', 9, 60], ['hy', 1.2, 4], ['hy', 3.7, 28]].forEach(([f, d, l]) => add(`t_${f}_${d}_${l}`, { cat: 'tank', kind: 'tank', f, dia: d, len: l, n: `Бак ${d}×${l} м`, t: FUEL[f].n }));
  // Конічний бак звужується догори: так стикують широкий ступінь із вузьким без зайвої маси, як у «Союзу» й Н-1
  [['rp', 2.4, 1.2, 4], ['rp', 3.7, 2.4, 5], ['rp', 5.2, 3.7, 6], ['ch4', 7, 5.2, 8], ['ch4', 9, 7, 9], ['lh', 5.2, 3.7, 6]].forEach(([f, d, u, l]) => { const v = PI * l / 12 * (d * d + d * u + u * u) * .93 * FUEL[f].rho; add(`k_${f}_${d}_${u}`, { cat: 'tank', kind: 'tank', f, dia: d, len: l, pre: { pm: v, dm: (v * 1e3 * FUEL[f].k + 34 * d * d + 20) / 1e3, l0: l, d0: d, d2: u }, n: `Конус-бак ${d}→${u} м`, t: `${FUEL[f].n}, звужується догори` }); });
  [['sr0', 'Скалка', .8, 6, 3.6, .5, 160, 145, 270, .6], ['sr6', 'Кий', 1.6, 20, 44, 4.6, 1650, 1500, 280, 5], ['sr7', 'Клин', 1.9, 8.4, 24, 1.9, 1120, 900, 287, 4], ['sr8', 'Брила', 3, 11.7, 88, 7.4, 3015, 2700, 280, 11]].forEach(([id, n, dia, len, p, dry, vac, sl, iv, c]) => add(id, { cat: 'solid', kind: 'solid', n, dia, len, prop: p, dry, vac, sl, iv, c, r: .994, side: 1, t: `тверде паливо ${p} т, ${vac} кН` }));
  [[2.4, 1.2], [3.7, 2.4], [5.2, 3.7], [7, 5.2], [9, 7], [12, 9]].forEach(([d, u]) => add(`ad${d}`, { cat: 'frame', kind: 'adp', dia: d, d2: u, len: (d - u) * 1.3 + .4, m: 24 * d * d + 15, c: .05 + d * .03, n: `Перехідник ${d}→${u} м`, t: 'з’єднує широке з вузьким, сам не відділяється' }));
  [2.4, 3.7, 5.2, 9].forEach(d => add(`tr${d}`, { cat: 'frame', kind: 'adp', look: 'truss', dia: d, len: d * .6, m: 16 * d * d + 15, c: .05 + d * .03, n: `Ферма ${d} м`, t: 'легка відкрита рама між блоками' }));
  add('nose12', { cat: 'frame', kind: 'nose', dia: 12, len: 13.8, m: 6480, c: .7, n: 'Носовий конус 12 м', t: 'менший опір повітря' });
  [1.3, 3.3, 6.2, 12.5].forEach(d => add('fair' + d, { cat: 'frame', kind: 'fair', dia: d, len: d * 2.3, m: 62 * d * d + 120 * Math.min(1, d / 3), c: .3 + d * .5, n: `Обтічник ${d} м`, t: 'накриває супутник, скидається в космосі' }));
  add('legX', { cat: 'land', kind: 'legs', side: 1, n: 'Опори легкі', m: 90, c: .12, len: .9, dia: .4, num: 4, t: 'для малого апарата на Місяці' }); add('gridM', { cat: 'land', kind: 'grid', side: 1, n: 'Решітчасті керма середні', m: 2400, c: 1.4, len: 1.6, dia: 1.4, num: 4, t: 'титанові, не згорають при вході' });
  add('finL', { cat: 'land', kind: 'fin', side: 1, n: 'Стабілізатори великі', m: 900, c: .35, len: 4.5, dia: 3, num: 4, t: 'для широкої ракети без керованих двигунів' }); add('ch0', { cat: 'land', kind: 'chute', n: 'Парашут 100 кг', m: 9, c: .04, chute: 35, len: .5, dia: .8, t: 'для малої капсули зі зразками' }); add('ch4', { cat: 'land', kind: 'chute', n: 'Шість парашутів 25 т', m: 1350, c: 2.2, chute: 7800, len: 1.2, dia: 2.2, t: 'м’яка посадка важкого блока' });
  [1.2, 7, 12].forEach(d => add('tps' + d, { cat: 'land', kind: 'shield', dia: d, len: .5, m: 75 * d * d, c: .4 + d * .35, n: `Теплозахист ${d} м`, t: 'вхід в атмосферу на великій швидкості' }));
  [['busXS', 'Платформа крихітна', .6, .6, 28, .5], ['busXL', 'Платформа важка', 3.4, 3.6, 2600, 24]].forEach(([id, n, d, l, m, c]) => add(id, { cat: 'mod', kind: 'bus', n, dia: d, len: l, m, c, t: 'основа власного супутника' }));
  [['mEngS', 'Холодний газ', .8, .6, 18, .3, 30, .05, 70, 'азот 30 кг, для мікросупутника'], ['mEngM', 'Двигунна установка середня', 2.2, 1.9, 240, 3.2, 2400, 12, 320, 'гідразин + АТ 2,4 т, 12 кН'], ['mEngL', 'Двигунна установка велика', 3.4, 3, 760, 7, 9000, 45, 324, 'гідразин + АТ 9 т, 45 кН'], ['mEngH', 'Метановий модуль', 3.6, 4, 1500, 12, 15000, 80, 365, 'метан + кисень 15 т, 80 кН']].forEach(([id, n, d, l, m, c, prop, vac, isp, t]) => add(id, { cat: 'mod', kind: 'sprop', n, dia: d, len: l, m, c, prop, vac, isp, t }));
  M('mStar', 'Зоряні датчики', 6, 1.2, 'star', 'за зорями знають, куди дивиться апарат', { look: 'box', sure: 1 }); M('mTx', 'Запасний передавач', 12, 1.8, 'tx', 'зв’язок, якщо головний замовкне', { look: 'box', sure: 1 }); M('mRdt', 'Радіатори', 40, 1.1, 'rdt', 'скидають зайве тепло в космос', { look: 'rdt', sure: 1 });
  M('mLas', 'Лазерний зв’язок', 53, 6, 'relay', 'у 10–100 разів більше даних, ніж радіо', { look: 'cam' }); M('mIR', 'Інфрачервона камера', 110, 12, 'photo', 'бачить тепло, пожежі й нічну Землю', { look: 'cam' }); M('mSar', 'Великий радар', 780, 34, 'radar', 'антена 12 м, знімає крізь хмари', { look: 'panel', num: 2, dia: 3.4 }); M('mLid', 'Лазерний висотомір', 46, 15, 'probe', 'міряє рельєф із точністю до метра', { look: 'cam' }); M('mMag', 'Магнітометр на штанзі', 22, 4, 'probe', 'магнітне поле планети', { look: 'boom' }); M('mPho', 'Фазована антена', 160, 7, 'net', 'тисячі променів одночасно', { look: 'panel', num: 2, dia: 2.2 });
  const NOCAP = /^(cpu|bat|gyr|star|tx|rdt)$/; // службові системи: клієнтам їх не продають
  const CATS = [['tank', 'Баки'], ['eng', 'Двигуни'], ['solid', 'Прискорювачі'], ['frame', 'Каркас'], ['land', 'Посадка'], ['crew', 'Кабіни'], ['sat', 'Супутники'], ['mod', 'Свій супутник']];
  const PAY = Object.fromEntries(Object.values(CAT).filter(p => p.kind === 'pay').map(p => [p.id, p]));
  // Матеріали: ціна, маса конструкції, ризик відмови
  const QUAL = { cheap: { n: 'Дешеві', c: .78, m: 1.08, r: 2.6 }, std: { n: 'Стандартні', c: 1, m: 1, r: 1 }, prem: { n: 'Титан і карбон', c: 1.35, m: .92, r: .5 } };

  // Матеріал баків: k — маса порівняно зі звичайним алюмінієм, c — ціна, skin — вигляд
  const HULL = {
    al: { n: 'Алюмінієвий сплав', k: 1, c: 1, d: 'Стандарт для ракет: легкий і дешевий. Плавиться при 660 °C.' },
    li: { n: 'Алюміній із літієм', k: .92, c: 1.4, d: 'На 8% легший за звичайний алюміній. Так зроблено баки Falcon 9 і останні баки шатла.' },
    steel: { n: 'Нержавка', k: 1.25, c: .6, skin: 'steel', d: 'Важча, зате дешева й тримає жар до 1400 °C. Матеріал Starship.' },
    carbon: { n: 'Вуглепластик', k: .72, c: 2.4, skin: 'carbon', d: 'Найлегший і дорогий. Так зроблено Electron. Жару боїться.' }
  };

  // З чого бак зроблено від початку: у Starship це нержавка, в Electron вуглепластик
  const hull0 = p => { const s = p.sk0 !== undefined ? p.sk0 : p.skin; return s === 'steel' ? 'steel' : s === 'carbon' ? 'carbon' : 'al'; }, hullOf = p => p.hull || hull0(p);

  // Екземпляр деталі: {id, dia?, len?, n?, side?:[{id,n,stack?}]}
  function info(p, q = QUAL.std) {
    if (CAT[p.id] && CAT[p.id].pre && !p.pm) p = Object.assign({}, CAT[p.id].pre, p); const c = CAT[p.id], dia = p.dia || c.dia, len = p.len || c.len; if (!c) return null; const o = { c, kind: c.kind, dia, len, m: c.m || 0, prop: 0, cost: c.c || 0 };
    if (c.kind === 'tank') { const z = p.pm ? len / p.l0 * (dia / p.d0) ** 2 : 0; o.d2 = p.d2 ? p.d2 * dia / p.d0 : 0; o.prop = z ? p.pm * 1e3 * z : vol(dia, len, c.f) * 1e3; const dry = z ? p.dm * 1e3 * z : o.prop * FUEL[c.f].k + 30 * dia * dia + 20; const h1 = HULL[hullOf(p)], h0 = HULL[hull0(p)], hu = { k: h1.k / h0.k, c: h1.c / h0.c }; o.m = dry * q.m * hu.k; o.cost = dry / 1e3 * .28 * q.c * hu.c + o.prop * (typeof Price !== 'undefined' ? Price.FP[c.f] : 8e-7) + .05; }
    if (c.kind === 'eng') { const e = ENG[c.eng], n = p.n || c.count; o.n = n; o.e = e; o.len = nozz(e); o.m = e.m * 1e3 * n; o.cost = e.c * n * (q.c * .5 + .5); o.need = n > 1 ? Math.sqrt(n * 1.12) * e.d * (n > 8 ? .98 : 1.02) : e.d; }
    if (c.kind === 'solid') { o.m = c.dry * 1e3; o.prop = c.prop * 1e3; }
    if (c.kind === 'adp') o.d2 = (c.d2 || c.dia) * dia / c.dia; if (/sep$|nose|fair|shield|adp/.test(c.kind) && p.dia && p.dia !== c.dia) { const k = (p.dia / c.dia) ** 2; o.m *= k; o.cost *= p.dia / c.dia; o.len = c.kind === 'shield' ? c.len : c.len * p.dia / c.dia; }
    if (c.kind === 'sprop') { o.m = c.m; o.prop = c.prop; } if (p.km) o.m = p.km; if (p.coat && typeof Lab !== 'undefined' && Lab.TPS[p.coat]) { const T = Lab.TPS[p.coat], A = c.kind === 'tank' ? Math.PI * dia * len / 2 : isPay(c.kind) && !c.shield ? Math.PI * dia * dia * .8 : 0; o.m += T.m * A * .5; o.cost += T.c * A; }
    return o;
  }
  const kindOf = p => CAT[p.id].kind, isPay = k => /^(pay|bus|mod|sprop)$/.test(k);
  // Збирає один блок (деталі згори вниз між роз'єднувачами) у ступінь
  function block(list, q) {
    const s = { dia: 0, len: 0, dry: 0, prop: 0, cost: 0, vac: 0, sl: 0, fv: 0, fs: 0, n: 0, eng: null, vis: [], fuels: {}, land: false, fins: false, shield: false, chute: 0, solid: 0, engs: [], warn: [] }; let y = 0; const up = list.slice().reverse();
    for (const p of up) {
      const i = info(p, q), c = i.c; if (isPay(c.kind) || c.kind === 'fair') continue; s.dry += i.m; s.cost += i.cost; s.len += i.len; const v = { k: c.kind, id: p.id, dia: i.dia, len: i.len, y, f: c.f, eng: c.eng, n: i.n, d2: i.d2 || 0, skin: p.skin, pat: p.pat, hid: p.hid }; if (c.look) v.look = c.look; if (p.coat) { s.shield = true; v.coat = p.coat; } if (p.shield) { s.shield = true; v.shield = 1; } if (p.legs) { s.land = true; s.leg = p.legs; } if (p.fins) s.fins = true; s.vis.push(v);
      if (c.kind !== 'sep') s.dia = Math.max(s.dia, i.dia);
      if (c.kind === 'tank') s.fuels[c.f] = (s.fuels[c.f] || 0) + i.prop;
      if (c.kind === 'eng') { const e = i.e; s.vac += e.vac * i.n * 1e3; s.sl += e.sl * i.n * 1e3; s.fv += e.vac * i.n * 1e3 / e.iv; s.fs += e.sl * i.n * 1e3 / e.is; s.n += i.n; s.eng = s.eng || c.eng; s.engs.push([c.eng, i.n]); s.need = Math.max(s.need || 0, i.need); }
      if (c.kind === 'solid') { s.vac += c.vac * 1e3; s.sl += c.sl * 1e3; s.fv += c.vac * 1e3 / c.iv; s.fs += c.sl * 1e3 / (c.iv * c.sl / c.vac); s.n++; s.solid += i.prop; s.engs.push([p.id, 1]); }
      if (c.kind === 'shield') s.shield = true; if (c.kind === 'chute') s.chute += c.chute;
      for (const x of p.side || []) { const C = CAT[x.id], N = x.n || C.num || 1; if (x.stack || C.kind === 'sideC') continue; if (isPay(C.kind)) continue; if (C.kind === 'solid') { continue; } s.dry += C.m; s.cost += C.c; if (C.kind === 'legs') { s.land = true; s.leg = C.len; } if (C.kind === 'grid') s.fins = true; if (C.kind === 'chute') s.chute += C.chute; s.vis.push({ k: C.kind, id: x.id, r: (i.dia + ((i.d2 || i.dia) - i.dia) * (C.kind === 'grid' ? .94 : C.kind === 'legs' ? .05 : C.kind === 'rcs' ? 1 - (x.y === undefined ? .18 : x.y) : .25)) / 2, y: y + i.len * (C.kind === 'grid' ? .94 : C.kind === 'legs' ? .02 : C.kind === 'rcs' ? 1 - (x.y === undefined ? .18 : x.y) : .25), num: C.num || N, len: C.len, dia: C.dia }); }
      y += i.len;
    }
    const need = new Set(s.engs.filter(e => ENG[e[0]]).map(e => ENG[e[0]].f)); for (const f in s.fuels) { if (need.has(f)) s.prop += s.fuels[f]; else { s.dry += s.fuels[f]; s.warn.push(need.size ? `Бак «${FUEL[f].n}» не підходить до двигуна.` : 'Є бак, але немає двигуна.'); } } if (need.size && !s.prop) s.warn.push('Двигун без відповідного бака.'); s.prop += s.solid; s.cap = s.prop; s.isp = s.fv ? s.vac / s.fv : 1; s.ispSl = s.fs ? s.sl / s.fs : 1; s.solid = s.solid && !need.size ? 1 : 0; return s;
  }
  const RET = { sea: ['Платформа в морі', 2000, 2600], pad: ['Майданчик біля старту', 4300, 4300], tower: ['Вежа з «руками»', 4300, 4300], none: ['Не повертати', 0, 0] };
  function make(d) {
    const q = QUAL[d.q] || QUAL.std, segs = [[]], warn = []; for (const p of d.core) { segs[segs.length - 1].push(p); if (kindOf(p) === 'sep') segs.push([]); } if (!segs[segs.length - 1].length) segs.pop(); // роз'єднувач належить верхньому блоку, переносимо вниз
    for (let i = 0; i < segs.length - 1; i++) { const x = segs[i].pop(); segs[i + 1].unshift(x); } if (segs.length === 1 && segs[0].length && kindOf(segs[0][segs[0].length - 1]) === 'sep') segs[0].pop();
    // Корисний вантаж
    const top = segs[0] || [], real = !!d.real, P = { id: null, n: '', mass: 0, total: 0, cost: 0, caps: [], count: 0, crew: 0, chute: 0, legs: 0, shield: 0, look: null, inc: 0, dia: 0, len: 0, mods: [], items: [] }; let eng = null, fair = null, bus = 0, pow = 0;
    segs.forEach((g, gi) => g.forEach(p => { const i = info(p, q), c = i.c; if (c.kind === 'fair') { fair = { plain: p.plain, dia: i.dia, mass: i.m, len: i.len, cost: i.cost }; return; }
      const mods = (p.side || []).filter(x => kindOf(x) === 'mod'); mods.forEach(x => { const C = CAT[x.id]; P.mass += C.m; P.cost += C.c; P.mods.push(x.id); if (C.cap === 'pow') pow++; else if (!P.caps.includes(C.cap)) P.caps.push(C.cap); });
      if (!isPay(c.kind)) return; P.cost += i.cost; P.items.push({ id: p.id, dia: i.dia, len: i.len, look: c.look, kind: c.kind, mods: mods.map(x => x.id), coat: p.coat, wrap: p.wrap }); P.dia = Math.max(P.dia, i.dia); P.len += i.len;
      if (c.kind === 'bus') { bus++; P.mass += c.m; P.id = P.id || 'own'; P.n = P.n || 'Власний супутник'; P.look = P.look || 'bus'; }
      if (c.kind === 'mod') { P.mass += c.m; P.mods.push(p.id); if (c.cap === 'pow') pow++; else if (!P.caps.includes(c.cap)) P.caps.push(c.cap); }
      if (c.kind === 'sprop') { eng = eng || { prop: 0, vac: 0, isp: 318 }; { const w = eng.prop + c.prop; eng.isp = (eng.isp * eng.prop + (c.isp || 318) * c.prop) / w; } eng.prop += c.prop; eng.vac += c.vac; P.mass += c.m; }
      if (p.coat) { P.shield = 1; if (!c.shield) { const z = info(p, q); P.mass += z.m - (c.m || 0); } } if (c.kind === 'pay') { P.id = P.id && P.id !== 'own' ? P.id : p.id; P.n = P.n && P.n !== 'Власний супутник' ? P.n + ' + ' + c.n : c.n; P.look = c.look; P.mass += c.m; if (c.eng) { eng = eng || { prop: 0, vac: 0, isp: c.eng[2] }; eng.prop += c.eng[0] * 1e3; eng.vac += c.eng[1]; P.mass -= c.eng[0] * 1e3; } if (c.lm) P.lm = c.lm; if (c.wings) P.wings = c.wings; if (c.piggy) P.piggy = c.piggy; if (c.cargo) P.cargo = (P.cargo || 0) + c.cargo; (c.caps || []).forEach(k => P.caps.includes(k) || P.caps.push(k)); P.count += c.count || 0; P.crew += c.crew || 0; P.chute += c.chute || 0; if (c.legs) P.legs = 1; if (c.nod) P.nod = c.nod; if (c.shield) P.shield = 1; P.inc += c.inc || 0; } }));
    if (bus && !pow) warn.push('Супутник без живлення: додайте панелі або РІТЕГ.'); if (bus) P.inc += P.caps.filter(k => !NOCAP.test(k)).length * 14 * (pow ? 1 : 0); if (bus && !pow) P.caps = []; if (!P.id) { P.mass += 0; warn.push('Немає вантажу: додайте капсулу або супутник.'); }
    // Парашути, щит і опори верхнього блоку без двигуна належать вантажу
    let list = segs; const s0 = block(top, q); if (!s0.engs.length) { P.mass += s0.dry; P.cost += s0.cost; P.chute += s0.chute; if (s0.shield) P.shield = 1; if (s0.land) P.legs = 1; P.extra = s0.vis; P.elen = s0.len; list = segs.slice(1); }
    const stages = []; list.slice().reverse().forEach((g, k) => { const s = block(g, q); s.warn.forEach(w => warn.push(w)); if (!s.engs.length) { if (stages.length) { stages[stages.length - 1].dry += s.dry + s.prop; stages[stages.length - 1].cost += s.cost; } if (g.length) warn.push('Є блок без двигуна між роз’єднувачами.'); return; }
      // Бічні блоки
      let y = 0; g.slice().reverse().forEach(p => { const i = info(p, q); (p.side || []).forEach(x => { const C = CAT[x.id], n = Math.max(2, x.n || 2); let b = null; if (C.kind === 'solid') { b = block([{ id: x.id }], q); } else if (C.kind === 'sideC') { const cs = clone(g).filter(z => !/^(sep|fair|adp)$/.test(kindOf(z)) && !isPay(kindOf(z))); // бічна копія: лише баки й двигуни, ніс стає прямо на бак
 cs.forEach(z => z.side && (z.side = z.side.filter(w => !/^(solid|sideC|sepR)$/.test(kindOf(w))))); b = block([{ id: 'nose' + (DIA.slice(0, 6).includes(s.dia) ? s.dia : 3.7), dia: s.dia }].concat(cs), q); b.dry += 1000; } else if (C.kind === 'sepR' && x.stack && x.stack.length) { b = block(x.stack, q); b.dry += C.m; if (!b.engs.length) { warn.push('Бічний блок без двигуна.'); b = null; } } if (b && !s.b) { b.n = n; b.en = b.n0 = 1; s.b = Object.assign(b, { n, en: b.engs[0][1] }); s.b.y = C.kind === 'sideC' ? 0 : sideY(y, C.kind === 'solid', s.b.len, s.len); } else if (b) { s.b.dry += b.dry * n / s.b.n; s.b.prop += b.prop * n / s.b.n; s.b.cap = s.b.prop; s.b.vac += b.vac * n / s.b.n; s.b.sl += b.sl * n / s.b.n; s.b.cost += b.cost * n / s.b.n; } }); y += i.len; });
      s.b = s.b || null; stages.push(s); });
    if (eng) stages.push({ pay: 1, eng: 'dzherelo', engs: [['komar', 1]], n: 1, dia: Math.max(1.5, P.dia), len: 0, dry: 0, prop: eng.prop, cap: eng.prop, vac: eng.vac * 1e3, sl: eng.vac * 550, isp: eng.isp, ispSl: eng.isp * .55, land: !!P.legs, shield: !!P.shield, cost: 0, b: null, vis: [] });
    if (eng) { const x = stages[stages.length - 1]; x.dry = P.mass; P.total = P.mass + eng.prop; P.mass = 0; } else P.total = P.mass;
    const ret = d.ret || 'sea', A = stages[0]; [A, A && A.b].forEach(x => { if (!x) return; const can = x.land || ret === 'tower' && x.fins; x.back = can && ret !== 'none' && !x.solid && stages.filter(z => !z.pay).length > (x === A ? 1 : 0); if (x.back) x.reserve = Math.min(x.prop * .3, x.dry * (Math.exp(RET[ret][x.dia > 6 ? 2 : 1] / (x.isp * G0)) - 1)); });
    if (fair && P.dia > fair.dia * .96) warn.push('Вантаж не вміщається під обтічник: візьміть ширший.'); if (!fair && P.id && !P.crew && !P.shield && !P.caps.includes('nofair')) warn.push('Без обтічника потік зламає супутник.'); if (fair && P.crew && !real) warn.push('Капсулі обтічник не потрібен.');
    stages.forEach((s, i) => { if (s.pay) return; s.engs.forEach(e => { if (!i && ENG[e[0]] && ENG[e[0]].v) warn.push('На першому ступені вакуумний двигун: біля землі він майже не тягне.'); }); if (s.need > s.dia * 1.06 && !real) warn.push(`Ступінь ${i + 1}: двигуни не вміщаються під баком.`); });
    if (d.full) stages.forEach(x => x.full = 1); if (d.air && stages[0]) stages[0].air = 1; if (typeof Price !== 'undefined') Price.fit(d, stages, fair); const rocket = stages.reduce((a, x) => a + x.cost + (x.b ? x.b.cost * x.b.n : 0), 0) + (fair ? fair.cost : 0); return { stages, pay: P, fair, cost: rocket + P.cost, rocketCost: rocket, warn: [...new Set(warn)], ret };
  }
  // З чого складається вантаж: кожен супутник окремо, знизу вгору. left — скільки ще на борту
  function units(p) {
    const L = p.items && p.items.length ? p.items.slice().reverse() : [{ id: p.id, look: p.look, dia: p.dia || 2, len: 3, kind: 'pay' }], U = []; let bus = null;
    for (const it of L) { const c = CAT[it.id] || {}, n = c.bay || c.count || 1, mm = (c.m || 0) + (it.mods || []).reduce((a, m) => a + (CAT[m].m || 0), 0) - (c.eng ? c.eng[0] * 1e3 : 0); if (it.kind && it.kind !== 'pay') { if (bus) { bus.its.push(it); bus.m += mm; } else U.push(bus = { its: [it], i: 0, n: 1, m: mm }); continue; } bus = null; for (let i = 0; i < n; i++) U.push({ its: [it], i, n, m: c.bay ? 300 : mm / n, bay: c.bay ? 1 : 0 }); }
    return { L, U };
  }
  const refuelable = x => x.dia >= 5 && /^(ch4|nh)$/.test((ENG[x.eng] || {}).f);
  const clone = x => JSON.parse(JSON.stringify(x));
  function stats(d, x = 0) {
    const c = make(d), S = c.stages; let m = x + c.pay.mass + (c.fair ? c.fair.mass : 0), H = c.fair ? c.fair.len : c.pay.len + (c.pay.elen || 0); const rows = [];
    for (let i = S.length - 1; i >= 0; i--) { const s = S[i], use = s.prop - (s.reserve || 0); let dv, tw; m += s.dry + s.prop;
      if (s.b) { const b = s.b, bu = (b.prop - (b.reserve || 0)) * b.n, m0 = m + b.n * (b.dry + b.prop), k = b.solid || s.full ? 1 : .55, fb = b.vac / (b.isp * G0) * b.n, fc = k * s.vac / (s.isp * G0), uc = Math.min(use * .9, fc * bu / fb), ve = (b.vac * b.n + k * s.vac) / (fb + fc) * .96, m2 = m - uc; dv = ve * Math.log(m0 / (m0 - bu - uc)) + s.isp * G0 * Math.log(m2 / (m2 - use + uc)); tw = (b.sl * b.n + k * s.sl) / m0 / G0; m = m0; }
      else { dv = s.isp * (i ? 1 : .955) * G0 * Math.log(m / (m - use)); tw = (i ? s.vac : s.sl) / m / G0; } rows.unshift({ dv, tw, m }); H += s.len; }
    const dv = rows.reduce((a, r) => a + r.dv, 0); const N0 = d.real ? 9150 : 9350; let need = N0, left = 0, full = 0; rows.forEach(r => { const u = Math.min(need, r.dv); need -= u; left += r.dv - u; }); let acc = 0, k = 0; for (; k < rows.length; k++) { acc += rows[k].dv; if (acc >= N0) break; } for (let i = k; i < rows.length; i++) full += rows[i].dv; if (!S[k] || !refuelable(S[k])) full = 0;
    return { c, rows, dv, mass: m, H, twr: rows[0] ? rows[0].tw : 0, orbit: rows.length > 0 && need <= 0, left: need <= 0 ? left : 0, full: need <= 0 ? full : 0, short: need };
  }
  // Імовірність, що ракета відпрацює без аварії; exp — напрацювання двигунів
  function risk(d, exp = {}, tested, F = 1) {
    const c = make(d), q = QUAL[d.q] || QUAL.std, out = []; c.stages.forEach((s, i) => { [s, s.b].forEach((x, j) => { if (!x) return; let ok = 1, soft = 0; x.engs.forEach(([k, n]) => { const r0 = ENG[k] ? ENG[k].r : .994, N = n * (j ? x.n : 1), p = (1 - r0) * q.r * 2.4 * Math.exp(-(exp[k] || 0) / 60) * (tested ? .35 : 1) + (1 - r0) * .12, one = 1 - Math.pow(1 - Math.min(.5, p * F), N); if (n >= 5) { soft += one; ok *= 1 - one * .12; } else ok *= 1 - one; }); out.push({ i, side: j, ok, soft: Math.min(.9, soft) }); }); }); return { list: out, ok: out.reduce((a, x) => a * x.ok, 1) };
  }

  // Готові ракети
  const T = (f, dia, len, side) => ({ id: Object.keys(CAT).find(k => CAT[k].kind === 'tank' && CAT[k].f === f), dia, len, side }), En = (k, n) => ({ id: 'e_' + k, n }), I = (id, o) => Object.assign({ id }, o), LEG = [I('legM')], GR = I('gridS');
  const READY = [
    { name: 'Горобець', info: 'Легка й дешева, до 250 кг', ret: 'none', core: [I('fair2.6', { dia: 1.3 }), I('mass'), I('sep1.2'), T('rp', 1.2, 2.5), En('iskraV', 1), I('sep1.2'), T('rp', 1.2, 10.6), En('iskra', 9)] },
    { name: 'Яструб', info: 'Середня, перший ступінь повертається', ret: 'sea', core: [I('fair4.2'), I('sat8'), I('sep3.7'), T('rp', 3.7, 10.5), En('svarogV', 1), I('sep3.7'), T('rp', 3.7, 39.8, [GR, I('legM')]), En('svarog', 9)] },
    { name: 'Яструб-3', info: 'Важка: два бічні блоки теж повертаються', ret: 'sea', core: [I('fair4.2'), I('geo'), I('sep3.7'), T('rp', 3.7, 10.5), En('svarogV', 1), I('sep3.7'), T('rp', 3.7, 39.8, [GR, I('legM'), I('sideC', { n: 2 })]), En('svarog', 9)] },
    { name: 'Мамонт', info: 'Метанова надважка, обидва ступені багаторазові', ret: 'tower', core: [I('fair9.5'), I('station'), I('sep9'), T('ch4', 9, 24.5, [I('legL')]), I('tps9'), En('strybohV', 6), I('sep9'), T('ch4', 9, 69, [I('gridL')]), En('stryboh', 33)] },
    { name: 'Титан-5', info: 'Місячна класика: п’ять велетнів унизу', ret: 'none', core: [I('cap3'), I('sep3.7'), T('ch4', 5.2, 9.2, [I('legM')]), En('strybohV', 1), I('sep5.2'), T('lh', 9, 21), En('zoria', 5), I('sep9'), T('rp', 9, 35), En('velet', 5)] },
    { name: 'Водоспад', info: 'Водень і твердопаливні прискорювачі', ret: 'none', core: [I('fair5.2'), I('scope'), I('sep5.2'), T('lh', 5.2, 17), En('rosa', 4), I('sep5.2'), T('lh', 7, 76, [I('sr5', { n: 2 })]), En('khvylia', 4)] },
    { name: 'Мандрівник', info: 'Ядерний ступінь для далеких планет', ret: 'tower', core: [I('fair5.2'), I('probe'), I('sep5.2'), T('nh', 9, 18), En('atom', 3), I('sep9'), T('ch4', 9, 18.4), En('strybohV', 6), I('sep9'), T('ch4', 9, 69, [I('gridL')]), En('stryboh', 33)] },
    { name: 'Козак', info: 'Дешева: старт на твердому паливі', ret: 'none', core: [I('fair2.6'), I('eye'), I('sep2.4'), T('hy', 2.4, 2.6), En('dzherelo', 1), I('sep2.4'), I('sr2'), I('sep2.4'), I('sr3', { side: [I('sr2', { n: 2 })] })] }
  ];
  // Замінює вантаж готової ракети, підбираючи обтічник
  function withPay(d, id) { const own = id === 'own', P = own ? { dia: 1.9 } : CAT[id]; d = clone(d); d.core = d.core.filter(p => { const k = kindOf(p); return k !== 'fair' && !isPay(k); }); d.core.unshift(...(own ? [{ id: 'busM', side: [{ id: 'mSol' }, { id: 'mCam' }, { id: 'mDish' }] }, { id: 'mEng' }] : [{ id }])); if (!P.crew && !P.shield || P.look !== 'crew') { const w = P.dia / .94, f = [2.6, 4.2, 5.2, 7.5, 9.5].find(x => x >= w) || 9.5, t = d.core.find(p => kindOf(p) === 'tank'); const c = info(t).dia; d.core.unshift(P.dia < 1.25 && c < 2 ? { id: 'fair2.6', dia: 1.3 } : { id: 'fair' + f }); } return d; }
  const find = n => READY.find(r => r.name === n);
  return { sideY, HULL, hullOf, hull0, units, refuelable, add, E, find, DIAF: [2.6, 4.2, 5.2, 7.5, 9.5], ENG, FUEL, DIA, CAT, CATS, PAY, QUAL, RET, READY, info, kindOf, isPay, make, stats, risk, withPay, clone, nozz };
})();
if (typeof module !== 'undefined') { module.exports = Parts; global.Parts = Parts; require('./real.js'); }
