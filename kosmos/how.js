// «Як будувати»: куди летимо, яка ракета для цього, з чого вона складається, і складання крок за кроком з підказками.
const How = (() => {
  const $ = i => document.getElementById(i), { CAT, READY, kindOf, info, clone } = Parts; let A = null, back = null;
  // need — запас швидкості від старту до цілі, км/с
  const DEST = [
    { id: 'small', n: 'Малий супутник', t: 'низька орбіта', r: 'Горобець', p: 'cube', need: 9.4, w: 'Вантаж легкий, тому досить маленької дешевої ракети.' },
    { id: 'net', n: 'Багато супутників', t: 'низька орбіта', r: 'Яструб', p: 'sat8', need: 9.4, w: 'Супутники летять стосом. Перший ступінь повертається, і пуск дешевший.' },
    { id: 'crew', n: 'Люди', t: 'орбіта й назад', r: 'Яструб', p: 'cap3', need: 9.4, w: 'Люди летять у капсулі зі щитом і парашутом. Обтічник їй не потрібен.' },
    { id: 'geo', n: 'Телезв’язок', t: 'висота 35 786 км', r: 'Яструб-3', p: 'geo', need: 13.3, w: 'До високої орбіти треба набагато більше швидкості, тому додаємо бічні блоки.' },
    { id: 'own', n: 'Свій супутник', t: 'складаєте самі', r: 'Яструб', p: 'own', need: 9.4, w: 'Спершу збираємо сам супутник: корпус, панелі, прилади. Потім ракету під нього.' },
    { id: 'moon', n: 'Місяць', t: 'посадка', r: 'Яструб-3', p: 'landS', need: 15.4, w: 'На Місяці немає повітря, парашут не допоможе: гальмує лише двигун. Тому апарат малий, а ракета велика.' },
    { id: 'mars', n: 'Марс', t: 'посадка', r: 'Мандрівник', p: 'lander', need: 15.1, w: 'Летіти пів року й довше. Третій ступінь ядерний: він найощадливіший.' }
  ];
  const SIZE = [['Electron', '0,3 т', 'малі супутники'], ['Союз-2.1б', '8 т', 'люди й вантажі'], ['Falcon 9', '18 т', 'майже все'], ['Falcon Heavy', '64 т', 'важке й далеке'], ['Сатурн-5', '45 т', 'люди на Місяць'], ['Starship', '100 т', 'Місяць і Марс']];
  const ANAT = [['pay', 'Вантаж', 'Супутник, капсула чи зонд. Заради нього летить уся ракета.'], ['fair', 'Обтічник', 'Захищає вантаж від повітря. На висоті понад 100 км його скидають.'], ['eng1', 'Верхній двигун', 'Сопло широке, бо працює без повітря.'], ['sep', 'Роз’єднувач', 'Тут ракета ділиться: порожній ступінь відпадає.'], ['tank', 'Бак', 'Пальне й кисень. Це дев’ять десятих ваги ракети.'], ['eng0', 'Нижні двигуни', 'Їх багато: треба підняти всю ракету.']];
  const RULES = ['Складайте знизу вгору: двигун, бак, верхній ступінь, вантаж, обтічник.', 'Стежте за запасом швидкості Δv. До орбіти треба 9,4 км/с.', 'Тяга/вага на старті має бути від 1,2 до 1,6. Менше ніж 1: не злетить.', 'Два ступені майже завжди кращі за один: порожній бак не треба везти далі.', 'Угорі один двигун із широким соплом, унизу багато звичайних.'];
  const WHY = {
    crew: 'У капсулі люди, щит і парашут для повернення.', pay: 'Це вантаж: заради нього й летить уся ракета.', pay2: 'Ще один вантаж летить поруч.', bus: 'Корпус вашого супутника. На нього кріпиться все інше.', pow: 'Дає струм. Без нього супутник замовкне за кілька годин.', dish: 'Антена передає дані на Землю.', mod: 'Прилад: саме за нього платить замовник.', sprop: 'Власний двигунець, щоб підправляти орбіту.',
    fair: 'Накриває вантаж. Без нього потік повітря зламає супутник. У космосі обтічник скидається.', sepTop: 'Відпустить вантаж, коли будемо на місці.', sep: 'Ділить ракету на ступені. Порожній низ відпаде, і летіти стане легше.', tankTop: 'Бак верхнього ступеня. Він невеликий, бо цю вагу треба нести нагору.', tankMid: 'Бак середнього ступеня.', tankLow: 'Найбільший бак унизу: він піднімає всю ракету крізь щільне повітря.',
    engTop: 'Сопло широке: цей двигун працює там, де немає повітря.', engLow: 'Починаємо знизу. Двигуни першого ступеня. Їхня тяга має бути більша за вагу ракети.', legs: 'На цих опорах ступінь сяде й полетить знову.', grid: 'Наводять ступінь на майданчик, коли він падає.', solid: 'Допомагають на старті, а потім відпадають.', sideC: 'Два бічні блоки, такі самі, як низ. Додають сили для важкого вантажу чи далекої цілі.', sepR: 'Тримає бічні блоки, а потім відпускає їх.', part: 'Це частина бічного блока: він допомагає на старті.', nose: 'Розтинає повітря.', shield: 'Теплозахист. Без нього корабель згорить під час повернення.', chute: 'Для м’якої посадки там, де є повітря.', fin: 'Тримають ніс рівно.'
  };
  const FUEL = { rp: 'Гас і кисень: багато сили, малий бак.', ch4: 'Метан і кисень: двигун легко запускати знову.', lh: 'Водень: найощадливіше пальне, але бак великий.', hy: 'Це пальне зберігається роками.', nh: 'Водень для ядерного двигуна.' };
  const des = q => { const r = clone(READY.find(z => z.name === q.r)), d = q.p ? Parts.withPay(r, q.p) : r; if (q.p) { delete d.info; delete d.era; } return d; };
  // Кроки складання для будь-якої ракети: знизу вгору
  function steps(F) {
    const S = [], C = F.core, isP = p => /^(pay|bus|sprop|mod)$/.test(kindOf(p)), eng = C.map((p, i) => /^(eng|solid)$/.test(kindOf(p)) ? i : -1).filter(i => i >= 0), last = eng[eng.length - 1], tanks = C.map((p, i) => kindOf(p) === 'tank' ? i : -1).filter(i => i >= 0); let np = 0;
    const add = (path, p, w, w2) => S.push({ path, k: path.join(), p, w, w2 });
    const one = i => { const p = C[i], k = kindOf(p), c = CAT[p.id]; let w = WHY[k] || WHY.part, w2 = '';
      if (k === 'pay') w = np++ ? WHY.pay2 : c.crew ? WHY.crew : WHY.pay; else if (k === 'mod') w = c.cap === 'pow' ? WHY.pow : WHY.mod; else if (k === 'sep') w = C.slice(0, i).some(z => kindOf(z) === 'sep') || C.slice(0, i).some(z => kindOf(z) === 'eng') ? WHY.sep : WHY.sepTop; else if (k === 'tank') { w = i === tanks[tanks.length - 1] ? WHY.tankLow : i === tanks[0] ? WHY.tankTop : WHY.tankMid; w2 = FUEL[c.f] || ''; } else if (k === 'eng') w = i === last ? WHY.engLow : WHY.engTop;
      add([i], p, w, w2); (p.side || []).forEach((s, j) => { const K = kindOf(s), q = CAT[s.id]; add([i, j], s, K === 'mod' ? q.cap === 'pow' ? WHY.pow : /dish|net/i.test(q.look || s.id) ? WHY.dish : WHY.mod : WHY[K] || WHY.part); (s.stack || []).forEach((z, m) => add([i, j, m], z, WHY.part)); }); };
    const up = f => { for (let i = C.length - 1; i >= 0; i--) if (f(C[i])) one(i); }; up(p => !isP(p) && kindOf(p) !== 'fair'); up(isP); up(p => kindOf(p) === 'fair'); return S;
  }
  // Ракета, у якій стоять лише перші n деталей
  function part(F, S, n) { const on = new Set(S.slice(0, n).map(q => q.k)), d = clone(F); d.core = d.core.map((p, i) => { if (!on.has('' + i)) return null; if (p.side) { p.side = p.side.map((s, j) => { if (!on.has(i + ',' + j)) return null; if (s.stack) s.stack = s.stack.filter((z, m) => on.has([i, j, m].join())); return s; }).filter(Boolean); if (!p.side.length) delete p.side; } return p; }).filter(Boolean); return d; }

  // ---- Вікно ----
  function anat() { const F = clone(READY.find(r => r.name === 'Falcon 9')), L = Draw.layout(F), it = L.items, K = it.filter(o => o.path.length === 1), g = t => K.filter(o => kindOf(o.p) === t), P = { pay: g('pay')[0], fair: g('fair')[0], eng1: g('eng')[0], sep: g('sep')[1], tank: g('tank')[1], eng0: g('eng')[1] }, h = L.H * .5, cut = 26; // ракета лежить на боці, щоб уміститися на екрані телефона
    const W = 340, k = W / L.H, H = 74, dots = ANAT.map((a, i) => { const o = P[a[0]], x = (a[0] === 'fair' ? o.y + 1.6 : o.y + o.h / 2) * k, up = i % 2 === 0; return `<g class="ad" data-an="${i}"><path d="M${x} ${H / 2 + (up ? -1 : 1) * (o.w / 2 * k * .6)}V${up ? 13 : H - 13}" stroke="#d42a14" stroke-width="1.6"/><circle cx="${x}" cy="${up ? 11 : H - 11}" r="10" fill="#d42a14"/><text x="${x}" y="${(up ? 11 : H - 11) + 4.5}" text-anchor="middle" fill="#fff" font-size="13" font-weight="700">${i + 1}</text></g>`; }).join('');
    return `<svg class="anat" viewBox="0 0 ${W} ${H}"><g transform="translate(0,${H / 2}) rotate(-90) scale(${k})">${Draw.order(it).map(o => Draw.item(o, 1)).join('')}</g>${dots}</svg><ol class="anl">${ANAT.map((a, i) => `<li data-an="${i}"><i>${i + 1}</i><span><b>${a[1]}</b> ${a[2]}</span></li>`).join('')}</ol>`; }
  function main() {
    back = null; $('howT').textContent = 'Як будувати'; const H = Math.max(...SIZE.map(q => Parts.stats(READY.find(r => r.name === q[0])).H));
    $('howP').innerHTML = `<h2>Що хочете запустити?</h2><p>Виберіть, і я покажу, яка ракета потрібна й як її скласти.</p><div class="hgrid">${DEST.map(q => `<button data-hw="${q.id}">${q.p === 'own' ? Draw.icon('busM') : Draw.icon(q.p)}<b>${q.n}</b><small>${q.t}</small></button>`).join('')}</div>
    <h3>З чого складається ракета</h3>${anat()}
    <h3>Яка ракета для чого</h3><p>Чим важчий вантаж і чим далі летіти, тим більша ракета. Скільки піднімає:</p><div class="hsz">${SIZE.map(q => `<button data-hr="${q[0]}"><span style="height:150px"><i style="height:${Math.round(Parts.stats(READY.find(r => r.name === q[0])).H / H * 150)}px">${Draw.rocket(READY.find(r => r.name === q[0]))}</i></span><b>${q[0]}</b><em>${q[1]}</em><small>${q[2]}</small></button>`).join('')}</div>
    <h3>П’ять простих правил</h3><ol class="hru">${RULES.map((r, i) => `<li><i>${i + 1}</i><span>${r}</span></li>`).join('')}</ol>`; $('howP').scrollTop = 0;
  }
  function bars(S, need) { const M = Math.max(need || 0, S.dv / 1000) * 1.04, c = ['#c9452f', '#2a66c8', '#1f7a3a', '#b98a1a'], x = v => v / M * 100; return `<div class="hbar"><div>${S.rows.map((r, i) => `<i style="width:${x(r.dv / 1000)}%;background:${c[i % 4]}">${A.nf(r.dv / 1000, 1)}</i>`).join('')}</div>${need ? `<u style="left:${x(need)}%"></u>` : ''}</div><p class="hleg">${S.rows.map((r, i) => `<span><i style="background:${c[i % 4]}"></i>Ступінь ${i + 1}</span>`).join('')}${need ? `<span><u></u>Треба ${A.nf(need, 1)} км/с</span>` : ''}</p>`; }
  function page(q) {
    back = main; const F = des(q), S = Parts.stats(F), n = steps(F).length, ok = !q.need || S.dv / 1000 > q.need - .15; $('howT').textContent = q.n; $('howP').innerHTML = `<div class="hpg"><div class="hpic">${Draw.rocket(F)}</div><div><h2>${A.esc(F.name)}</h2><p>${q.w}</p><p class="hfx"><span>Висота <b>${A.nf(S.H)} м</b></span><span>Маса <b>${A.nf(S.mass / 1000)} т</b></span><span>Ступенів <b>${S.rows.length}</b></span><span>Ціна <b>${A.cash(S.c.cost)}</b></span></p></div></div><h3>Чи вистачить швидкості</h3>${bars(S, q.need)}<p>${ok ? 'Кожен ступінь додає швидкості. Разом вистачає.' : 'Швидкості замало.'}</p><button class="go" data-hs="do" style="width:100%">Скласти з підказками</button><p class="hn">Кроків: ${n}. Кожна потрібна деталь блиматиме.</p><div class="h2b"><button data-hs="show">Покажіть, як це робиться</button><button data-hs="ready">Взяти готову</button></div>`; $('howP').scrollTop = 0; cur = q;
  }
  let cur = null; const rq = n => { const r = READY.find(z => z.name === n), s = SIZE.find(z => z[0] === n); return { id: 'r', n, t: '', r: n, p: null, need: 9.4, w: r.info || (s ? s[2] : '') }; };
  function open(id) { if (!$('how').open) $('how').showModal(); const q = id && DEST.find(z => z.id === id); q ? page(q) : id ? page(rq(id)) : main(); $('howP').scrollTop = 0; requestAnimationFrame(() => { $('howP').scrollTop = 0; }); }
  function init(a) {
    A = a; $('howP').onclick = e => { const b = e.target.closest('[data-hw],[data-hr],[data-hs],[data-an]'); if (!b) return; const z = b.dataset; if (z.hw) return page(DEST.find(q => q.id === z.hw)); if (z.hr) return page(rq(z.hr)); if (z.an) { document.querySelectorAll('#howP [data-an]').forEach(x => x.classList.toggle('on', x.dataset.an === z.an)); return; }
      const F = des(cur); $('how').close(); if (z.hs === 'ready') return A.take(F, cur); A.build(F, cur.need, z.hs === 'show'); };
    $('howB').onclick = () => { if (back) return back(); $('how').close(); A.menu(); };
  }
  return { init, open, steps, part, DEST, WHY };
})();
