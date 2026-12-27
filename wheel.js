// Главная страница: колесо. Крутится нарисованный диск, щелчки и язычок считаются от его угла
(() => {
  'use strict';
  const A = window.ADVENT; if (A.PAGE !== 'wheel') return;
  const { C, T, IMG, V, ALL, START, h, btn, wait, sound, calm, cap } = A;
  const RING = ['orange', 'white', 'red', 'green', 'pink', 'blue', 'yellow', 'purple']; // по часовой от верха, как на рисунке
  const PULL = 480, RUN = 15000, LAPS = calm ? 4 : 12; // музыка написана под эти времена: zvuk/muzyka.py
  const mod = (a, b) => ((a % b) + b) % b, rnd = (a, b) => a + Math.random() * (b - a);
  let day = 'pink', cast = 'red'; const pic = (n, who = day) => IMG + who + '/' + n + '.webp' + V; // day: во что одето колесо, cast: чья вывеска и чей суровый енот

  /* ---------- сцена ---------- */
  const disc = h('canvas.disc', { width: 1040, height: 1040 }), smear = h('canvas.smear', { width: 520, height: 520 });
  const lampsA = h('canvas.lamps.a', { width: 700, height: 700 }), lampsB = h('canvas.lamps.b', { width: 700, height: 700 });
  const wheel = h('div.wheel', { role: 'img', 'aria-label': 'Колесо с восемью цветами' }, disc, smear, lampsA, lampsB, h('div.dark'));
  const tongue = h('img.tongue', { alt: '' }), stand = h('img.stand', { alt: '' }), sleeper = h('img.sleeper', { alt: 'Енот спит' }), spinPic = h('img', { alt: '' });
  const board = h('img', { alt: 'Джекпот!' }), verdict = h('img.verdict', { alt: '' }), sign = h('div.sign', {}, board, verdict);
  const heroL = h('img.hero.l', { alt: 'Енот прыгает от радости' }), heroR = h('img.hero.r', { alt: 'Слон прыгает от радости' });
  const stage = h('div.stage', {}, stand, sign, wheel, tongue, sleeper, heroL, heroR, sound.ear());
  const panel = h('section.panel', { 'aria-live': 'polite' }), dim = h('div.dim');
  const tags = h('nav.tags', { 'aria-label': 'Открытые пакеты' });
  const say = (...kids) => panel.replaceChildren(h('div.say', {}, kids));
  const lights = mode => { wheel.dataset.lamps = mode; };

  let R = 0, lamp = 0, lastTick = 0, bend = 0, busy = false, timer = 0, shownDay = '', soft = false;

  function paintLamps() { // тёплый свет поверх нарисованных лампочек, два слоя мигают по очереди
    [lampsA, lampsB].forEach((c, k) => {
      const g = c.getContext('2d'); g.clearRect(0, 0, 700, 700);
      for (let i = k; i < 24; i += 2) {
        const a = (7.5 + 15 * i) * Math.PI / 180, x = 350 + 324.5 * Math.sin(a), y = 350 - 324.5 * Math.cos(a);
        const q = g.createRadialGradient(x, y, 0, x, y, 25); q.addColorStop(0, 'rgba(255,252,235,1)'); q.addColorStop(0.26, 'rgba(255,240,190,.95)'); q.addColorStop(0.5, 'rgba(255,205,110,.42)'); q.addColorStop(1, 'rgba(255,180,70,0)');
        g.fillStyle = q; g.beginPath(); g.arc(x, y, 25, 0, 6.3); g.fill();
      }
    });
  }
  async function paint(shut) { // открытые цвета гаснут прямо на рисунке
    const img = await A.picture(day + '/wheel.webp'), g = disc.getContext('2d'), w = Math.PI / 8;
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, 1040, 1040); g.drawImage(img, 0, 0, 1040, 1040);
    for (const c of shut) {
      const a = RING.indexOf(c) * Math.PI / 4 - Math.PI / 2;
      g.beginPath(); g.arc(520, 520, 441, a - w, a + w); g.arc(520, 520, 78, a + w, a - w, true); g.closePath();
      g.globalCompositeOperation = 'saturation'; g.globalAlpha = 0.85; g.fillStyle = '#808080'; g.fill();
      g.globalCompositeOperation = 'multiply'; g.globalAlpha = 1; g.fillStyle = '#66749a'; g.fill();
    }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    const s = smear.getContext('2d'); s.clearRect(0, 0, 520, 520); // смазанный диск для быстрого вращения: среднее из повёрнутых копий
    for (let i = 0; i < 18; i++) { s.save(); s.globalAlpha = 1 / (i + 1); s.translate(260, 260); s.rotate((i / 17 - 0.5) * 0.42); s.drawImage(disc, -260, -260, 520, 520); s.restore(); }
  }

  /* ---------- движение ---------- */
  function turn(a, t) {
    const d = a - R, dir = d < 0 ? -1 : 1, n = Math.floor((a + 7.5) / 15), fast = Math.abs(d);
    R = a; wheel.style.transform = 'rotate(' + a.toFixed(3) + 'deg)'; smear.style.opacity = Math.max(0, Math.min(1, (fast - 2.6) / 5.5)).toFixed(2);
    if (n !== lamp) { lamp = n; if (t - lastTick > 62) { lastTick = t; sound.tick(Math.min(1, fast / 12), soft); } }
    const u = mod(a + 7.5, 15), past = dir > 0 ? u : 15 - u, near = past - 15; // лампочка толкает язычок и отпускает его
    const push = (past < 5 ? 9 + past * 2.6 : near > -3 ? (near + 3) * 3 : 0) * dir;
    bend += (push - bend) * (Math.abs(push) > Math.abs(bend) ? 0.9 : 0.34);
    tongue.style.transform = 'translateX(-50%) rotate(' + (-bend).toFixed(2) + 'deg)';
  }
  const frames = (ms, f) => new Promise(done => {
    let t0 = 0; const go = t => { if (!t0) t0 = t; const p = Math.min(1, (t - t0) / ms); f(p, t); p < 1 ? requestAnimationFrame(go) : done(); };
    requestAnimationFrame(go);
  });
  const roll = (to, ms, curve) => { const from = R; return frames(ms, (p, t) => turn(from + (to - from) * curve(p), t)); };
  const rock = (amp, ms, k = 2.5) => { const r0 = R; return frames(ms, (p, t) => turn(r0 + amp * Math.exp(-4 * p) * (1 - p) * Math.sin(p * Math.PI * 2 * k), t)); };
  const out2 = p => 1 - (1 - p) * (1 - p), snap = p => p < 0.5 ? 4 * p * p * p : 1 - 4 * (1 - p) ** 3;
  const fling = (() => { // резкий старт и длинный выбег: последние полоборота колесо еле ползёт
    const n = 900, s = [0]; for (let i = 0; i < n; i++) { const p = (i + 0.5) / n; s.push(s[i] + Math.min(1, p / 0.04) * Math.pow(1 - p, 1.5)); }
    return p => { const x = p * n, i = Math.min(n - 1, x | 0); return (s[i] + (s[i + 1] - s[i]) * (x - i)) / s[n]; };
  })();
  const at = (color, o) => -45 * RING.indexOf(color) + o;
  const ahead = (color, laps, o) => R + laps * 360 + mod(at(color, o) - R, 360);
  const back = (color, laps, o) => R - laps * 360 - mod(R - at(color, o), 360);

  /* ---------- вывеска, штамп, свет ---------- */
  const play = (el, k, o) => { const a = el.animate(k, { fill: 'forwards', ...o }); return a.finished.catch(() => {}); };
  function signOut() {
    verdict.classList.remove('on'); sign.classList.add('on'); sign.style.transformOrigin = '50% 0'; sound.stamp();
    return play(sign, [{ transform: 'translate(-50%,-64%) scale(.8)', easing: 'cubic-bezier(.5,0,.9,.6)' }, { transform: 'translate(-50%,4%)', offset: 0.42, easing: 'ease-out' }, { transform: 'translate(-50%,-9%)', offset: 0.62, easing: 'ease-in' }, { transform: 'translate(-50%,1.5%)', offset: 0.8, easing: 'ease-out' }, { transform: 'translate(-50%,0)' }], { duration: calm ? 1 : 700 });
  }
  const signDown = () => play(sign, [{ transform: 'translate(-50%,0) rotate(0)', easing: 'ease-in' }, { transform: 'translate(-54%,8%) rotate(-13deg)', offset: 0.3, easing: 'cubic-bezier(.5,0,.9,.5)' }, { transform: 'translate(-62%,' + (innerHeight * 1.1 | 0) + 'px) rotate(-52deg)' }], { duration: calm ? 1 : 640 }).then(() => sign.classList.remove('on'));
  function stampOn() { // БАМ: штамп влетает в вывеску, всё подпрыгивает
    sound.play('bam'); verdict.classList.add('on'); if (navigator.vibrate) navigator.vibrate([60, 30, 40]);
    play(verdict, [{ transform: 'translate(-50%,-50%) rotate(9deg) scale(3.4)', opacity: 0 }, { transform: 'translate(-50%,-50%) rotate(-8deg) scale(.93)', opacity: 1, offset: 0.62 }, { transform: 'translate(-50%,-50%) rotate(-8deg) scale(1)', opacity: 1 }], { duration: calm ? 1 : 190, easing: 'cubic-bezier(.4,0,1,.7)' });
    if (!calm) setTimeout(() => [...A.app.children].forEach(el => el !== dim && el.animate([[0, 0], [-9, 7], [8, -8], [-6, 5], [5, -3], [-2, 2], [0, 0]].map(([x, y]) => ({ translate: `${x}px ${y}px` })), { duration: 330 })), 115); // темнота стоит на месте, иначе у края экрана светится щель
  }
  const dark = v => document.body.classList.toggle('lightsout', v);
  const boss = (...text) => say(h('div.boss' + (sign.classList.contains('on') ? '.low' : ''), {}, h('img', { src: pic('boss', cast), alt: 'Суровый енот из Бюро Санты с печатью в лапах' }), h('div', {}, text)));

  /* ---------- прокрут ---------- */
  async function spin() {
    if (busy) return;
    const s0 = A.load() || A.fresh(), color = A.nextColor(s0), today = A.day();
    if (!color) return;
    if (C.spinsPerDay && s0.lastDay === today && (s0.count || 1) >= C.spinsPerDay) return refuse();
    busy = true; stage.classList.remove('asleep');
    const first = !s0.opened.length, final = color === 'orange', n = s0.opened.length + 1;
    // записываем сразу: если страницу закроют на середине, день и цвет не потеряются, а письмо уйдёт в следующий раз
    A.edit(s => { s.count = s.lastDay === today ? (s.count || 0) + 1 : 1; s.opened.push(color); s.last = color; s.lastDay = today; s.days[color] = A.now(); if (final) s.jackpotAt = A.now(); });
    A.queue(final ? 'jackpot' : 'spin-' + color, final ? jackpotLetter() : first ? 'Мама крутанула рулетку. Джекпот ей отменили, выпал красный (1 из 8).' : 'Мама крутит рулетку: выпал ' + T.names[color] + ' (' + n + ' из 8).');
    A.remember(); say(); lights('fast');
    const music = sound.play(color, 0.92); soft = true;
    sound.need(...(first ? ['fanfara', 'scratch', 'bam', 'rewind', 'boing', 'r-red'] : final ? ['fanfara', 'bam', 'pobeda'] : ['r-' + color]));
    await roll(R - 13, PULL, out2); await music.until(PULL / 1000, 450);
    await roll(ahead(first ? 'orange' : color, LAPS, rnd(-16, -11.5)), RUN, fling);
    await rock(1.4, 520); soft = false; music.stop(0.3);
    const letter = A.flush();
    if (first) await cancelled(); else if (final) return approved(letter);
    lights('slow'); result(color, true); busy = false;
  }
  async function cancelled() { // праздник на полную, и вдруг его выдёргивают из розетки
    lights('mad'); const joy = sound.play('fanfara'), sky = A.fireworks(6000, 240, 0.7); A.confetti(); await signOut(); await wait(calm ? 900 : 1750);
    joy.stop(0.01); sound.play('scratch'); sky.cut(); lights('off'); dark(true); await wait(560);
    stampOn(); await wait(720);
    sound.play('rewind'); await Promise.all([signDown(), roll(back('red', 1, rnd(-1.5, 2.5)), calm ? 1 : 640, snap)]); sound.play('boing', 0.9);
    dark(false); lights('slow'); boss(h('p.big', { text: 'Ошибочка.' }), h('p', { text: 'Джекпот отменён. Бюро Санты сказало: рано -.-' })); await Promise.all([rock(-7, 800, 3), wait(3600)]);
  }
  async function approved(letter) { // та же сцена, тот же енот с печатью. И долгая пауза
    lights('mad'); const joy = sound.play('fanfara'), sky = A.fireworks(1600, 300, 0.7); await signOut(); await wait(calm ? 600 : 1500);
    joy.stop(0.5); sky.cut(); lights('off'); dark(true); boss(h('p.big', { text: 'Так.' }), h('p', { text: 'Бюро Санты проверяет, кому это тут джекпот...' })); await wait(calm ? 1200 : 3000);
    stampOn(); await wait(900);
    dark(false); lights('mad'); sound.play('pobeda'); A.fireworks(13000, 420, 0.5); A.confetti(190); heroes(true);
    setTimeout(() => A.confetti(120), 2600); setTimeout(() => { if (!busy) lights('slow'); }, 13500); jackpot(letter);
  }
  function heroes(jump) { for (const e of [heroL, heroR]) { e.classList.add('on'); e.classList.toggle('jump', !!jump && !calm); } if (jump) setTimeout(() => { for (const e of [heroL, heroR]) e.classList.remove('jump'); }, 13000); }

  const jackpotLetter = () => 'ДЖЕКПОТ! Колесо остановилось на оранжевом ' + A.date() + ' в ' + A.time(A.now()) + ' по Минску. Мама открывает оранжевый пакет.\n\n'
    + 'У неё ' + C.choiceHours + ' часа на выбор: вещь до 70 рублей или массаж. Когда выберет, придёт ещё одно сообщение. Если до ' + A.date(A.now() + C.choiceHours * 36e5) + ' ' + A.time(A.now()) + ' его нет, заказывай массаж.';

  const tagOf = color => h('div.bigtag', { 'data-c': color, text: cap(T.names[color]) });
  const go = (text, href, cls = '') => h('a.btn' + cls, { href, text });
  function result(color, loud) {
    if (loud) sound.play('r-' + color);
    A.picture(color + '/card.webp').catch(() => {}); // чтобы открытка открылась сразу
    drawTags(loud);
    say(tagOf(color), h('p.big', { text: (T.results[color] ? T.results[color] + ' ' : '') + 'Открывай ' + T.names[color] + ' пакет' }), go('Показать открытку', color + '/'), color === 'red' ? h('p.note', { text: T.told }) : null);
  }
  function jackpot(sent, quiet) { // sent: да, нет или письмо ещё в пути; маму ждать почту не заставляем
    busy = false; drawTags(!quiet); if (quiet) { heroes(); sign.getAnimations().forEach(a => a.cancel()); sign.style.transform = 'translate(-50%,0)'; sign.classList.add('on'); verdict.classList.add('on'); } const tellHim = btn('Рассказать Санте', () => A.tell('Санта, мне выпал ДЖЕКПОТ! Открываю оранжевый пакет.')); tellHim.hidden = true;
    Promise.resolve(sent).then(ok => { tellHim.hidden = !!ok; });
    say(h('div.under'), h('p.big', { text: 'Настоящий. Открывай оранжевый пакет' }), h('p', { text: 'Сначала письмо. Потом переверни бирку.' }),
      tellHim,
      h('a.quiet', { href: 'orange/', text: 'Бирка не читается' }));
  }
  function refuse() {
    const n = (A.load() || {}).no || 0; A.edit(s => { s.no = n + 1; });
    sound.no(); rock(5, 700); stage.classList.add('asleep');
    sleeper.animate([{ transform: 'translateX(-50%)' }, { transform: 'translateX(-50%) translateY(-7px) rotate(-1.5deg)' }, { transform: 'translateX(-50%)' }], { duration: 420, easing: 'ease-out' });
    ready(T.refusals[n % T.refusals.length]);
  }

  /* ---------- бирки открытых пакетов ---------- */
  function drawTags(pop) {
    const o = (A.load() || A.fresh()).opened;
    tags.replaceChildren(...ALL.map((_, i) => o[i]
      ? h('a.tag' + (pop && i === o.length - 1 ? '.pop' : ''), { href: o[i] + '/', 'data-c': o[i], 'aria-label': cap(T.names[o[i]]) }, h('img', { src: IMG + o[i] + '/toy.webp' + V, alt: '' }))
      : h('span.tag.shut', { 'aria-hidden': 'true' })));
  }

  /* ---------- состояния ---------- */
  const spinButton = () => h('button.spin', { type: 'button', 'aria-label': 'Крутить', on: { click: spin } }, spinPic);
  function ready(note) {
    const s = A.load() || A.fresh(), done = C.spinsPerDay && s.lastDay === A.day();
    stage.classList.toggle('asleep', !!done);
    say(spinButton(), done
      ? [h('p.note', { text: note || 'Сегодня был ' + T.names[s.last] + '. Завтра можно снова.' }), s.last ? go('Показать открытку', s.last + '/', '.line') : null]
      : [h('p.note', { text: T.wheels[day] }), A.toTima('Позвать Санту', 'call', T.call, '.line')]);
  }
  function finished() {
    const s = A.load(); lights('slow');
    if (!s.choice) { const m = (s.mail || {}).jackpot; return jackpot(!m || !!m.ok, true); }
    say(h('p.big', { text: 'Все пакеты открыты.' }), h('p', { text: 'Мастерская Санты закрыта до 2028 года. Тайный Санта уволен до следующей зимы.' }), go('Последний подарок', 'orange/'));
  }
  function countdown() {
    lights('off'); stage.classList.add('asleep'); tags.replaceChildren(); sound.need('r-pink');
    const clock = h('div.clock', { role: 'timer' }), pad = n => String(n).padStart(2, '0');
    say(clock, h('p.big', { text: 'Мастерская Санты откроется 1 января в 10:00' }));
    const tick = () => {
      const left = Math.ceil((START - A.now()) / 1000);
      if (left <= 0) { clearInterval(timer); sound.play('r-pink'); A.confetti(80); return open(); }
      const d = left / 86400 | 0, t = left % 86400;
      clock.textContent = (d ? d + ' ' + A.plural(d, 'день', 'дня', 'дней') + ' ' : '') + pad(t / 3600 | 0) + ':' + pad(t % 3600 / 60 | 0) + ':' + pad(t % 60);
    };
    tick(); if (A.now() < START) timer = setInterval(tick, 250);
  }
  // память пропала или её ещё не было: спрашиваем, а не угадываем
  function whoAreYou() {
    A.show(h('section.sheet.mid', {}, h('h2', { text: 'Ты уже крутила рулетку?' }),
      h('div.row', {}, btn('Уже крутила', whatOpened), btn('Ещё нет', () => { A.save(A.fresh()); open(); }, '.line'))));
  }
  function whatOpened() {
    const have = new Set((A.load() || A.fresh()).opened);
    const pick = ALL.map(c => h('button.pick', { type: 'button', 'data-c': c, 'aria-pressed': have.has(c), on: { click: e => { have.has(c) ? have.delete(c) : have.add(c); e.currentTarget.setAttribute('aria-pressed', have.has(c)); sound.flip(); } } }, h('img', { src: IMG + c + '/toy.webp' + V, alt: '' }), h('span', { text: cap(T.names[c]) })));
    A.show(h('section.sheet.mid', {}, h('h2', { text: 'Какие пакеты ты уже открыла?' }), h('p', { text: 'Бюро Санты потеряло твою карточку. Отметь, и поедем дальше.' }), h('div.picks', {}, pick), btn('Готово', () => {
      const old = A.load() || A.fresh(); old.opened = ALL.filter(c => have.has(c)); old.last = old.opened[old.opened.length - 1] || null;
      if (have.has('orange') && !old.jackpotAt) old.jackpotAt = A.now(); if (!have.has('orange')) { old.jackpotAt = null; old.choice = null; }
      if (!old.opened.length) old.lastDay = null;
      A.save(old); sound.stamp(); open();
    })));
  }

  // колесо, стойка, кнопка, фон и музыка сегодняшнего дня
  function costume(s) {
    day = A.dress(A.styleOf(s)); tongue.src = pic('tongue'); stand.src = pic('stand'); sleeper.src = pic('sleep'); spinPic.src = pic('spin');
    const first = !s || !s.opened.length, final = day === 'orange'; cast = final ? 'orange' : 'red';
    if (first || final) { board.src = pic('sign', cast); verdict.src = pic('stamp', cast); new Image().src = pic('boss', cast); }
    if (final) { heroL.src = pic('yay'); heroR.src = pic('slon'); }
  }
  const open = () => enter().catch(A.stumble);
  async function enter() {
    if (busy) return; clearInterval(timer); shownDay = A.day(); sign.classList.remove('on'); sign.style.transform = ''; dark(false); for (const e of [heroL, heroR]) e.classList.remove('on', 'jump');
    const early = A.now() < START; if (!early) A.recall();
    const s = A.load(); costume(early ? null : s);
    if (!early && !s && !A.visited() && A.day() !== A.day(START)) return whoAreYou();
    A.visit(); // только когда увидела само колесо: вопрос без ответа повторится
    const st = s || A.fresh(), today = st.lastDay === A.day();
    stage.classList.add('loading');
    A.show(h('h1', { text: 'Адвент-календарь 2.0' }), stage, panel, tags, early ? null : h('button.quiet', { type: 'button', text: 'Бюро Санты что-то перепутало', on: { click: () => { if (!busy) whatOpened(); } } }), dim);
    R = at(st.last || 'green', -13); lamp = Math.floor((R + 7.5) / 15); bend = 0; wheel.style.transform = 'rotate(' + R + 'deg)'; smear.style.opacity = 0;
    await paint(st.opened.filter(c => !(today && c === st.last) && !(st.opened.length === 8 && c === 'orange')));
    stage.classList.remove('loading', 'asleep');
    if (early) { sound.need('red'); return countdown(); }
    drawTags(); A.remember(); lights('slow');
    if (st.opened.includes('orange')) return finished();
    ready();
    const hue = A.hueOf(s); if (!(today && C.spinsPerDay)) sound.load(hue).then(() => sound.need(...(hue === 'orange' ? ['fanfara', 'pobeda'] : ['r-' + hue]))).catch(() => {}); // музыка дня заранее, чтобы вступила сразу
  }

  /* ---------- колесо можно крутануть пальцем ---------- */
  let drag = null;
  const angle = e => { const s = stage.getBoundingClientRect(); return Math.atan2(e.clientX - s.left - s.width / 2, s.top + s.width / 2 - e.clientY) * 180 / Math.PI; };
  wheel.addEventListener('pointerdown', e => { if (A.now() < START) return A.toast('Рано. Даже для Слона.'); if (busy || drag) return; drag = { a: angle(e), sum: 0, r: R, t: e.timeStamp }; try { wheel.setPointerCapture(e.pointerId); } catch (x) {} });
  wheel.addEventListener('pointermove', e => {
    if (!drag || busy) return; const a = angle(e); drag.sum += mod(a - drag.a + 180, 360) - 180; drag.a = a;
    turn(drag.r + Math.sign(drag.sum) * 46 * (1 - Math.exp(-Math.abs(drag.sum) / 46)), e.timeStamp);
  });
  const release = () => {
    if (!drag) return; const d = drag; drag = null; if (busy) return;
    const s = A.load() || A.fresh(); const tap = Math.abs(d.sum) < 3 && performance.now() - d.t < 350;
    if ((tap || Math.abs(d.sum) > 24) && A.nextColor(s)) { if (s.lastDay === A.day() && C.spinsPerDay) turn(d.r, performance.now()); tap ? setTimeout(spin, 30) : launch(s); } else if (d.sum) roll(d.r, 260, out2);
  };
  // iPhone не включает звук, если палец ехал, а не нажал. Тогда колесо остаётся взведённым и ждёт нажатия: иначе весь прокрут прошёл бы в тишине
  async function launch(s) {
    if ((s.lastDay === A.day() && C.spinsPerDay) || await sound.awake(260)) return spin();
    if (busy) return; lights('mad'); say(spinButton(), h('p.big', { text: 'Взведено! Теперь жми.' }));
  }
  wheel.addEventListener('pointerup', release); wheel.addEventListener('pointercancel', release);

  paintLamps(); open(); A.mailman();
  addEventListener('pageshow', e => { if (e.persisted) open(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !busy && shownDay && shownDay !== A.day()) open(); });
})();
