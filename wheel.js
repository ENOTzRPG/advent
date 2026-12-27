// Главная страница: колесо. Крутится нарисованный диск, щелчки и язычок считаются от его угла
(() => {
  'use strict';
  const A = window.ADVENT; if (A.PAGE !== 'wheel') return;
  const { C, T, IMG, ALL, START, h, btn, wait, sound, calm, cap } = A;
  const RING = ['orange', 'white', 'red', 'green', 'pink', 'blue', 'yellow', 'purple']; // по часовой от верха, как на рисунке
  const mod = (a, b) => ((a % b) + b) % b, rnd = (a, b) => a + Math.random() * (b - a);

  /* ---------- сцена ---------- */
  const disc = h('canvas.disc', { width: 1040, height: 1040 });
  const lampsA = h('canvas.lamps.a', { width: 700, height: 700 }), lampsB = h('canvas.lamps.b', { width: 700, height: 700 });
  const wheel = h('div.wheel', { role: 'img', 'aria-label': 'Колесо с восемью цветами' }, disc, lampsA, lampsB);
  const tongue = h('img.tongue', { src: IMG + 'tongue.webp', alt: '' });
  const sign = h('div.sign', {}, h('i'), h('i'), h('img', { src: IMG + 'sign.webp', alt: 'Джекпот!' }));
  const sleeper = h('img.sleeper', { src: IMG + 'sleep.webp', alt: 'Енот спит' });
  const stage = h('div.stage', {}, h('img.stand', { src: IMG + 'stand.webp', alt: '' }), sign, wheel, tongue, sleeper);
  const hang = h('img.hang', { src: IMG + 'hang.webp', alt: '' }), fx = h('div.fx', {}, hang);
  const panel = h('section.panel', { 'aria-live': 'polite' });
  const tags = h('nav.tags', { 'aria-label': 'Открытые пакеты' });
  const say = (...kids) => panel.replaceChildren(h('div.say', {}, kids));
  const lights = mode => { wheel.dataset.lamps = mode; };

  let R = 0, lamp = 0, lastTick = 0, bend = 0, busy = false, timer = 0, shownDay = '';

  const OFF = { a: [], b: [] };
  function paintLamps() { // погасшие лампочки двумя слоями: слои мигают по очереди
    [lampsA, lampsB].forEach((c, k) => {
      const g = c.getContext('2d'), u = 0.7; g.clearRect(0, 0, 700, 700);
      for (let i = k; i < 24; i += 2) {
        const a = (7.5 + 15 * i) * Math.PI / 180, x = 350 + 465 * u * Math.sin(a), y = 350 - 465 * u * Math.cos(a);
        let q = g.createRadialGradient(x, y, 8, x, y, 23); q.addColorStop(0, '#8f1d1a'); q.addColorStop(1, 'rgba(143,29,26,0)');
        g.fillStyle = q; g.beginPath(); g.arc(x, y, 23, 0, 6.3); g.fill();
        q = g.createRadialGradient(x - 3, y - 3, 1, x, y, 11); q.addColorStop(0, '#b98a4a'); q.addColorStop(1, '#6d3f1c');
        g.fillStyle = q; g.beginPath(); g.arc(x, y, 10.5, 0, 6.3); g.fill();
      }
    });
  }
  async function paint(shut) { // открытые цвета гаснут прямо на рисунке
    const img = await A.picture('wheel.webp'), g = disc.getContext('2d'), k = 1.04, w = Math.PI / 8;
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, 1040, 1040); g.drawImage(img, 0, 0, 1040, 1040);
    for (const c of shut) {
      const a = RING.indexOf(c) * Math.PI / 4 - Math.PI / 2;
      g.beginPath(); g.arc(520, 520, 423 * k, a - w, a + w); g.arc(520, 520, 75 * k, a + w, a - w, true); g.closePath();
      g.globalCompositeOperation = 'saturation'; g.globalAlpha = 0.85; g.fillStyle = '#808080'; g.fill();
      g.globalCompositeOperation = 'multiply'; g.globalAlpha = 1; g.fillStyle = '#66749a'; g.fill();
    }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  }

  /* ---------- движение ---------- */
  function turn(a, t) {
    const d = a - R, dir = d < 0 ? -1 : 1, n = Math.floor((a + 7.5) / 15);
    R = a; wheel.style.transform = 'rotate(' + a.toFixed(3) + 'deg)';
    if (n !== lamp) { lamp = n; if (t - lastTick > 46) { lastTick = t; sound.tick(Math.min(1, Math.abs(d) / 12)); } }
    const u = mod(a + 7.5, 15), past = dir > 0 ? u : 15 - u, near = past - 15; // лампочка толкает язычок и отпускает его
    const push = (past < 5 ? 9 + past * 2.6 : near > -3 ? (near + 3) * 3 : 0) * dir;
    bend += (push - bend) * (Math.abs(push) > Math.abs(bend) ? 0.9 : 0.34);
    tongue.style.transform = 'translateX(-50%) rotate(' + (-bend).toFixed(2) + 'deg)';
  }
  const frames = (ms, f) => new Promise(done => {
    let t0 = 0; const go = t => { if (!t0) t0 = t; const p = Math.min(1, (t - t0) / ms); f(p, t); p < 1 ? requestAnimationFrame(go) : done(); };
    requestAnimationFrame(go);
  });
  const roll = (to, ms, curve, each) => { const from = R; return frames(ms, (p, t) => { turn(from + (to - from) * curve(p), t); if (each) each(p); }); };
  const rock = (amp, ms, each, k = 2.5) => { const r0 = R; return frames(ms, (p, t) => { turn(r0 + amp * Math.exp(-4 * p) * (1 - p) * Math.sin(p * Math.PI * 2 * k), t); if (each) each(p); }); };
  const out2 = p => 1 - (1 - p) * (1 - p), inOut = p => p < 0.5 ? 2 * p * p : 1 - 2 * (1 - p) * (1 - p);
  const fling = (() => { // резкий старт, длинный честный выбег
    const n = 400, s = [0]; for (let i = 0; i < n; i++) { const p = (i + 0.5) / n; s.push(s[i] + Math.min(1, p / 0.05) * Math.pow(1 - p, 1.9)); }
    return p => { const x = p * n, i = Math.min(n - 1, x | 0); return (s[i] + (s[i + 1] - s[i]) * (x - i)) / s[n]; };
  })();
  const at = (color, o) => -45 * RING.indexOf(color) + o;
  const ahead = (color, laps, o) => R + laps * 360 + mod(at(color, o) - R, 360);
  const back = (color, o) => R - mod(R - at(color, o), 360);

  /* ---------- енот ---------- */
  const grip = { at: 0, tilt: 0, x: 0, y: 0 };
  const place = (x, y, tilt) => { grip.x = x; grip.y = y; grip.tilt = tilt; hang.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-2.5%) rotate(${tilt.toFixed(2)}deg)`; };
  const rim = () => { const s = stage.getBoundingClientRect(), w = (grip.at + R) * Math.PI / 180, r = s.width * 0.468; return [s.left + s.width / 2 + r * Math.sin(w), s.top + s.width / 2 - r * Math.cos(w)]; };
  const hold = () => { const [x, y] = rim(); place(x, y, grip.tilt + ((x - grip.x) * 5 - grip.tilt) * 0.1); };
  async function raccoonIn() { // падает сверху и цепляется за левый край
    grip.at = -45 - R; const [x, y] = rim(), y0 = -hang.offsetHeight - 40, ms = 1000 * Math.sqrt(2 * (y - y0) / 2900);
    fx.classList.add('on');
    await frames(ms, p => place(x, y0 + (y - y0) * p * p, -16 * (1 - p)));
    sound.stamp(); sound.creak(); if (navigator.vibrate) navigator.vibrate(40);
    await rock(-7, 1100, hold);
  }
  async function raccoonOut() {
    const x0 = grip.x, y0 = grip.y, h1 = innerHeight + 60 - y0, ms = 1000 * Math.sqrt(2 * h1 / 2600), a = grip.tilt;
    await frames(ms, p => place(x0 - 26 * p, y0 + h1 * p * p, a - 38 * p));
    fx.classList.remove('on');
  }

  /* ---------- вывеска ---------- */
  const play = (el, k, o) => { const a = el.animate(k, { fill: 'forwards', ...o }); return a.finished.catch(() => {}); };
  const signOut = () => { sign.classList.add('on'); sign.style.transformOrigin = '50% 0'; sound.stamp(); return play(sign, [
    { transform: 'translate(-50%,-64%) scale(.8)', easing: 'cubic-bezier(.5,0,.9,.6)' }, { transform: 'translate(-50%,3%)', offset: 0.42, easing: 'ease-out' },
    { transform: 'translate(-50%,-9%)', offset: 0.62, easing: 'ease-in' }, { transform: 'translate(-50%,1.5%)', offset: 0.8, easing: 'ease-out' }, { transform: 'translate(-50%,0)' }], { duration: calm ? 1 : 900 }); };
  async function signBreak() { // лопается левая верёвка, вывеска повисает на правой и падает
    sign.classList.add('torn'); sign.style.transformOrigin = '88% 4%'; sound.oops();
    await play(sign, [{ transform: 'translate(-50%,0) rotate(0)', easing: 'ease-in' }, { transform: 'translate(-50%,0) rotate(-74deg)', offset: 0.4, easing: 'ease-out' }, { transform: 'translate(-50%,0) rotate(-52deg)', offset: 0.68, easing: 'ease-in' }, { transform: 'translate(-50%,0) rotate(-63deg)' }], { duration: 1050 });
    await play(sign, [{ transform: 'translate(-50%,0) rotate(-63deg)' }, { transform: 'translate(-50%,190%) rotate(-96deg)' }], { duration: 620, easing: 'cubic-bezier(.5,0,.9,.5)' });
    sign.classList.remove('on', 'torn');
  }
  const signUp = async () => { await play(sign, [{ transform: 'translate(-50%,0)' }, { transform: 'translate(-50%,-64%) scale(.8)' }], { duration: 420, easing: 'ease-in' }); sign.classList.remove('on'); };

  /* ---------- прокрут ---------- */
  async function spin() {
    if (busy) return;
    const s0 = A.load() || A.fresh(), color = A.nextColor(s0), today = A.day();
    if (!color) return;
    if (C.spinsPerDay && s0.lastDay === today && (s0.count || 1) >= C.spinsPerDay) return refuse();
    busy = true; stage.classList.remove('asleep');
    const first = !s0.opened.length, final = color === 'orange';
    // записываем сразу: если страницу закроют на середине, день и цвет не потеряются
    A.edit(s => { s.count = s.lastDay === today ? (s.count || 0) + 1 : 1; s.opened.push(color); s.last = color; s.lastDay = today; s.days[color] = A.now();
      if (final) { s.jackpotAt = A.now(); s.mail.jackpot = { ok: false, subject: 'Маме выпал ДЖЕКПОТ', message: jackpotLetter() }; } });
    A.remember(); say(); lights('fast');
    await roll(R - 13, 480, out2);
    await roll(ahead(first ? 'orange' : color, calm ? 1 : first || final ? 6 : 5, rnd(-16, -11.5)), calm ? 2600 : first || final ? 7800 : 6800, fling);
    await rock(1.4, 520);
    if (first || final) {
      lights('mad'); sound.jackpot(); A.confetti(); const letter = final && A.flush();
      await signOut(); await wait(calm ? 900 : 1700);
      await raccoonIn(); await wait(350);
      if (first) {
        lights('off'); let c = 0; const torn = signBreak();
        await Promise.all([torn, roll(back('red', rnd(-1.5, 2.5)), 2900, inOut, p => { hold(); if (p * 6 > c) { c++; sound.creak(); } })]);
        raccoonOut(); await rock(-2.4, 900);
        lights('slow'); sound.no(); say(h('p.big', { text: 'Джекпот отозван.' }), h('p', { text: 'Бюро сказало, рано -.-' })); await wait(2300);
      } else { // тянет изо всех сил, а колесо стоит
        for (const v of [-5, -7, -3]) { sound.creak(); await rock(v, 800, hold, 1.5); }
        await raccoonOut(); await signUp(); A.confetti(170); sound.jackpot();
        return jackpot(letter);
      }
    }
    lights('slow'); result(color, true); busy = false;
  }

  const jackpotLetter = () => 'Колесо остановилось на оранжевом ' + A.date() + ' в ' + A.time(A.now()) + ' по Минску. Мама открывает оранжевый пакет.\n\n'
    + 'У неё ' + C.choiceHours + ' часа на выбор: вещь до 70 рублей или массаж. Когда выберет, придёт второе письмо. Если до ' + A.date(A.now() + C.choiceHours * 36e5) + ' ' + A.time(A.now()) + ' его нет, заказывай массаж.';

  const tagOf = color => h('div.bigtag', { 'data-c': color, text: cap(T.names[color]) });
  const go = (text, href, cls = '') => h('a.btn' + cls, { href, text });
  function result(color, loud) {
    if (loud) sound.result();
    A.picture(color + '.webp').catch(() => {}); // чтобы открытка открылась сразу
    drawTags(loud);
    say(tagOf(color), h('p.big', { text: 'Открывай ' + T.names[color] + ' пакет' }), go('Показать открытку', color + '/'));
  }
  function jackpot(sent, quiet) { // sent: да, нет или письмо ещё в пути; маму ждать почту не заставляем
    busy = false; drawTags(!quiet); const tellHim = btn('Рассказать Тиме', () => A.tell('Тим, мне выпал ДЖЕКПОТ! Открываю оранжевый пакет.')); tellHim.hidden = true;
    Promise.resolve(sent).then(ok => { tellHim.hidden = !!ok; });
    say(h('div.bigtag', { 'data-c': 'orange', text: 'Джекпот!' }), h('p.big', { text: 'Настоящий. Открывай оранжевый пакет' }), h('p', { text: 'Сначала письмо. Потом переверни бирку.' }),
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
      ? h('a.tag' + (pop && i === o.length - 1 ? '.pop' : ''), { href: o[i] + '/', 'data-c': o[i], 'aria-label': cap(T.names[o[i]]) }, h('img', { src: IMG + 'toy-' + o[i] + '.webp', alt: '' }))
      : h('span.tag.shut', { 'aria-hidden': 'true' })));
  }

  /* ---------- состояния ---------- */
  const spinButton = () => h('button.spin', { type: 'button', 'aria-label': 'Крутить', on: { click: spin } }, h('img', { src: IMG + 'spin.webp', alt: '' }));
  const callButton = () => btn('Позвать Тиму', () => { A.tell(T.call); A.mail('call', 'Мама зовёт к рулетке', T.call); }, '.line');
  function ready(note) {
    const s = A.load() || A.fresh(), done = C.spinsPerDay && s.lastDay === A.day();
    stage.classList.toggle('asleep', !!done);
    say(spinButton(), done
      ? [h('p.note', { text: note || 'Сегодня был ' + T.names[s.last] + '. Завтра можно снова.' }), s.last ? go('Показать открытку', s.last + '/', '.line') : null]
      : callButton());
  }
  function finished() {
    const s = A.load(); lights('slow');
    if (!s.choice) return jackpot(!s.mail.jackpot || s.mail.jackpot.ok, true);
    say(h('p.big', { text: 'Все пакеты открыты.' }), h('p', { text: 'Бюро закрыто до 2028 года. Енот уволен до следующей зимы.' }), go('Последний подарок', 'orange/'));
  }
  function countdown() {
    lights('off'); stage.classList.add('asleep'); tags.replaceChildren();
    const clock = h('div.clock', { role: 'timer' }), pad = n => String(n).padStart(2, '0');
    say(clock, h('p.big', { text: 'Бюро откроется 1 января в 10:00' }));
    const tick = () => {
      const left = Math.ceil((START - A.now()) / 1000);
      if (left <= 0) { clearInterval(timer); sound.jackpot(); A.confetti(80); return open(); }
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
    const pick = ALL.map(c => h('button.pick', { type: 'button', 'data-c': c, 'aria-pressed': have.has(c), on: { click: e => { have.has(c) ? have.delete(c) : have.add(c); e.currentTarget.setAttribute('aria-pressed', have.has(c)); sound.flip(); } } }, h('img', { src: IMG + 'toy-' + c + '.webp', alt: '' }), h('span', { text: cap(T.names[c]) })));
    A.show(h('section.sheet.mid', {}, h('h2', { text: 'Какие пакеты ты уже открыла?' }), h('p', { text: 'Бюро потеряло твою карточку. Отметь, и поедем дальше.' }), h('div.picks', {}, pick), btn('Готово', () => {
      const old = A.load() || A.fresh(); old.opened = ALL.filter(c => have.has(c)); old.last = old.opened[old.opened.length - 1] || null;
      if (!old.opened.includes(old.last)) old.last = null;
      if (have.has('orange') && !old.jackpotAt) old.jackpotAt = A.now(); if (!have.has('orange')) { old.jackpotAt = null; old.choice = null; }
      if (!old.opened.length) old.lastDay = null;
      A.save(old); sound.stamp(); open();
    })));
  }

  const open = () => enter().catch(A.stumble);
  async function enter() {
    if (busy) return; clearInterval(timer); shownDay = A.day(); fx.classList.remove('on'); sign.classList.remove('on');
    const early = A.now() < START; if (!early) A.recall();
    const s = A.load();
    if (!early && !s && !A.visited() && A.day() !== A.day(START)) return whoAreYou();
    A.visit(); // только когда увидела само колесо: вопрос без ответа повторится
    const st = s || A.fresh(), today = st.lastDay === A.day();
    stage.classList.add('loading');
    A.show(h('h1', { text: 'Адвент-календарь 2.0' }), stage, panel, tags, early ? null : h('button.quiet', { type: 'button', text: 'Бюро что-то перепутало', on: { click: () => { if (!busy) whatOpened(); } } }), fx);
    R = at(st.last || 'green', -13); lamp = Math.floor((R + 7.5) / 15); bend = 0; wheel.style.transform = 'rotate(' + R + 'deg)';
    await paint(st.opened.filter(c => !(today && c === st.last) && !(st.opened.length === 8 && c === 'orange')));
    stage.classList.remove('loading', 'asleep');
    if (early) return countdown();
    drawTags(); A.remember(); lights('slow');
    if (st.opened.includes('orange')) return finished();
    ready();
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
    if ((tap || Math.abs(d.sum) > 24) && A.nextColor(s)) { if (s.lastDay === A.day() && C.spinsPerDay) turn(d.r, performance.now()); spin(); } else if (d.sum) roll(d.r, 260, out2);
  };
  wheel.addEventListener('pointerup', release); wheel.addEventListener('pointercancel', release);

  paintLamps(); open(); A.flush();
  addEventListener('pageshow', e => { if (e.persisted) open(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !busy && shownDay && shownDay !== A.day()) open(); });
})();
