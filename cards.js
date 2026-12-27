// Семь открыток и оранжевая страница
(() => {
  'use strict';
  const A = window.ADVENT; if (A.PAGE === 'wheel') return;
  const { C, T, IMG, HOME, PAGE, START, h, btn, wait, sound, calm, cap } = A;
  const X = T.cards[PAGE], pad = n => String(n).padStart(2, '0');
  const home = (cls = '.home') => h('a' + cls, { href: HOME, html: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M20 12.4c-5 .3-9.8.2-15 0m6-6.2c-2 2.3-4 4.2-6.2 6.2 2.2 1.7 4.3 3.6 6.3 5.9" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg><span>К рулетке</span>' });
  const data = () => (A.load() || A.fresh()).data;
  const put = (k, v) => A.edit(s => { s.data[k] = v; });

  /* ---------- марка и штемпель ---------- */
  let uid = 0;
  const ring = (top, bottom, mid, size = 118) => {
    const a = 'p' + ++uid, b = 'p' + ++uid;
    return `<svg viewBox="0 0 120 120" width="${size}" height="${size}" aria-hidden="true"><defs><path id="${a}" d="M17 60a43 43 0 0 1 86 0"/><path id="${b}" d="M10.5 60a49.5 49.5 0 0 0 99 0"/></defs>
      <g fill="none" stroke="currentColor"><circle cx="60" cy="60" r="56" stroke-width="3"/><circle cx="60" cy="60" r="36" stroke-width="1.8"/></g>
      <g fill="currentColor" font-family="Courier New,Courier,monospace" font-weight="700" text-anchor="middle"><text font-size="13" letter-spacing="1.2"><textPath href="#${a}" startOffset="50%">${top}</textPath></text>
      <text font-size="12" letter-spacing="1"><textPath href="#${b}" startOffset="50%">${bottom}</textPath></text><text x="60" y="65" font-size="15">${mid}</text></g></svg>`;
  };
  const postmark = t => h('div.postmark', { html: ring('БЮРО ПОДАРКОВ', 'ЕНОТ И СЛОН', A.date(t)) + '<svg class="waves" viewBox="0 0 90 60" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.6"><path d="M0 8q11-9 22 0t22 0 22 0 22 0"/><path d="M0 23q11-9 22 0t22 0 22 0 22 0"/><path d="M0 38q11-9 22 0t22 0 22 0 22 0"/><path d="M0 53q11-9 22 0t22 0 22 0 22 0"/></g></svg>' });
  const edge = 'M0 0' + 'h2.5a3.5 3.5 0 0 0 7 0h2.5'.repeat(8) + 'v2.4a3.5 3.5 0 0 0 0 7v2.4'.repeat(10) + 'h-2.5a3.5 3.5 0 0 0-7 0h-2.5'.repeat(8) + 'v-2.4a3.5 3.5 0 0 0 0-7v-2.4'.repeat(10) + 'z'; // зубчики
  const stamp = color => h('div.stamp', { 'data-c': color, html: `<svg viewBox="-2 -2 100 122" width="100" height="122" aria-hidden="true"><path d="${edge}" fill="#fffdf7" stroke="#2a2420" stroke-opacity=".4" stroke-width=".8"/><rect x="9" y="9" width="78" height="100" fill="var(--c)"/><image href="${IMG}toy-${color}.webp" x="13" y="13" width="70" height="70"/><text x="82" y="103" text-anchor="end" font-family="Courier New,Courier,monospace" font-weight="700" font-size="15" fill="var(--on)">2027</text></svg>` });

  const nudge = e => { sound.no(); e.animate([{ transform: 'none' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(-3px)' }, { transform: 'none' }], { duration: 320 }); };
  const slam = e => { sound.stamp(); e.animate([{ transform: 'scale(1.9) rotate(8deg)', opacity: 0 }, { transform: 'scale(.94) rotate(0)', opacity: 1, offset: 0.7 }, { transform: 'none', opacity: 1 }], { duration: calm ? 1 : 340, easing: 'cubic-bezier(.3,0,.7,1)' }); };
  const reveal = (box, ...kids) => { box.replaceChildren(...kids.flat().filter(Boolean)); requestAnimationFrame(() => box.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'center' })); };

  /* ---------- задания ---------- */
  const tasks = {
    red() {
      const name = h('input', { type: 'text', maxlength: 22, placeholder: 'Имя ёлки', 'aria-label': 'Имя ёлки', autocomplete: 'off', enterkeyhint: 'done' }), out = h('div.out');
      const paper = (n, d) => { const c = h('div.cert', {}, h('small', { text: 'Свидетельство о рождении' }), h('strong', { text: n }), h('p', { text: 'Вид: ёлка. Рост: пока стыдно говорить.' }), h('p', { text: 'Опекун: Слон. Свидетель: Енот.' }), h('div.seal', { html: ring('БЮРО ПОДАРКОВ', 'ПРИЗНАНО ЁЛКОЙ', d, 104) }));
        return [c, btn('Прислать Тиме', () => A.tell('Ёлку зовут ' + n + '. Свидетельство выдано ' + d + ', бюро в курсе.'))]; };
      const issue = () => { const n = name.value.trim(); if (!n) return nudge(name); name.blur(); put('tree', [n, A.date()]); const p = paper(n, A.date()); reveal(out, p); setTimeout(() => slam(p[0].querySelector('.seal')), 350); };
      name.addEventListener('keydown', e => { if (e.key === 'Enter') issue(); });
      const old = data().tree; if (old) { name.value = old[0]; out.append(...paper(old[0], old[1])); }
      return [name, btn('Выдать свидетельство', issue, '.line'), out];
    },
    blue() {
      const out = h('div.out'), grid = h('div.rates');
      const set = (n, quiet) => { for (const b of grid.children) b.setAttribute('aria-pressed', b.textContent === String(n)); const say = [h('p.answer', { text: X.rates[n] }), btn('Прислать Тиме', () => A.tell('Biscoff с закрытыми глазами: ' + n + ' из 10. ' + X.rates[n]))]; if (quiet) out.replaceChildren(...say); else { put('rate', n); sound.stamp(); reveal(out, say); } };
      for (let i = 1; i <= 10; i++) grid.append(h('button', { type: 'button', text: i, 'aria-pressed': 'false', on: { click: () => set(i) } }));
      if (data().rate) set(data().rate, true);
      return [grid, out];
    },
    white() {
      const listen = btn('Как это звучит', () => {
        const S = window.speechSynthesis; if (!S || !window.SpeechSynthesisUtterance) return A.toast('птАще млЕчко');
        const u = new SpeechSynthesisUtterance('Ptasie Mleczko'); u.lang = 'pl-PL'; u.rate = 0.75; const v = S.getVoices().find(x => /^pl/i.test(x.lang)); if (v) u.voice = v; if (S.speaking || S.pending) S.cancel(); S.speak(u);
      }, '.line');
      return [h('p.say-it', { text: 'птАще млЕчко' }), listen, btn('Прислать голосовое', () => A.tell('Тим, сейчас пришлю голосовое на польском. Сядь.'))];
    },
    yellow() {
      const out = h('div.out');
      const paper = d => { const c = h('div.badge', {}, h('img', { src: IMG + 'banana.webp', alt: 'Банан в боксе' }), h('div', {}, h('small', { text: 'Пропуск' }), h('strong', { text: 'Банан' }), h('p', { text: 'Должность: ягода' }), h('p', { text: 'Действует, пока не съедят' })), h('div.seal', { html: ring('БЮРО ПОДАРКОВ', 'ДОПУЩЕН', d, 92) })); return [c, btn('Прислать Тиме', () => A.tell('Банан допущен к работе. Должность: ягода. Пропуск у Слона.'))]; };
      const issue = btn('Выдать пропуск', () => { put('pass', A.date()); issue.remove(); const p = paper(A.date()); reveal(out, p); setTimeout(() => slam(p[0].querySelector('.seal')), 350); });
      if (data().pass) { out.append(...paper(data().pass)); return [out]; }
      return [issue, out];
    },
    green() {
      const num = h('b.count', { text: '10' }), go = btn('Трясти', async () => {
        go.disabled = true; const card = document.querySelector('.back'); card.classList.add('shake'); const end = Date.now() + 10000; let left;
        while ((left = end - Date.now()) > 0) { num.textContent = Math.ceil(left / 1000); sound.ice(); await wait(110 + Math.random() * 60); }
        card.classList.remove('shake'); num.textContent = '0'; sound.result(); go.textContent = 'Хватит, оно поняло'; setTimeout(() => { go.disabled = false; go.textContent = 'Трясти ещё'; num.textContent = '10'; }, 3500);
      });
      return [h('ol', {}, h('li', { text: X.steps[0] }), h('li', {}, h('span', { text: X.steps[1] }), h('div.shaker', {}, num, go)), h('li', { text: X.steps[2] })), h('p.warn', { text: X.warning }), btn('Позвать Тиму смотреть', () => A.tell('Лимонад готов. Звони, покажу.'))];
    },
    purple() {
      const c = h('canvas.sign-pad', { 'aria-label': 'Поле для подписи' }), out = h('div.out'); let g, last = null, ink = 0;
      const init = () => { const k = Math.min(3, devicePixelRatio || 1); if (!c.offsetWidth) return; c.width = c.offsetWidth * k; c.height = c.offsetHeight * k; g = c.getContext('2d'); g.scale(k, k); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#5a2f73'; ink = 0; };
      const pos = e => { const b = c.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top, e.timeStamp]; };
      c.addEventListener('pointerdown', e => { if (!g) init(); last = pos(e); c.classList.add('used'); try { c.setPointerCapture(e.pointerId); } catch (x) {} });
      c.addEventListener('pointermove', e => { if (!last) return; const p = pos(e), l = Math.hypot(p[0] - last[0], p[1] - last[1]), v = l / Math.max(1, p[2] - last[2]); g.lineWidth = Math.max(1.8, 6 - v * 2.2); g.beginPath(); g.moveTo(last[0], last[1]); g.lineTo(p[0], p[1]); g.stroke(); ink += l; last = p; });
      for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, () => { last = null; });
      requestAnimationFrame(init); tasks.ready = init;
      const say = ['Лувр ответил: места нет. Общага ответила: места много.', 'Леонардо нервно точит карандаш.', 'Подпись дороже картины. Не продавай.']; let n = 0;
      return [h('p.hint', { text: 'Потренируй подпись пальцем:' }), c, h('div.row', {}, btn('В Лувр', () => { if (ink < 60) return nudge(c); const m = h('p.answer', { text: say[n++ % say.length] }); reveal(out, m); slam(m); }, '.line'), btn('Стереть', () => { init(); c.classList.remove('used'); out.replaceChildren(); }, '.line')), out, btn('Прислать фото картины', () => A.tell('Шедевр готов. Сейчас пришлю фото, готовь стену.'))];
    },
    pink() {
      const num = h('b.count.wide', { text: '15:00' }), note = h('p.answer', { text: '' }); let t = 0, k = 0;
      const stop = () => { clearInterval(t); t = 0; };
      const tick = () => {
        const left = Math.ceil(((data().rest || 0) - Date.now()) / 1000);
        if (left > 0) { num.textContent = pad(left / 60 | 0) + ':' + pad(left % 60); return; }
        stop(); num.textContent = '00:00'; num.classList.remove('live'); note.textContent = 'Всё. Можно снова быть взрослой.'; sound.jackpot(); go.hidden = false; go.textContent = 'Ещё 15 минут'; put('rest', 0);
      };
      const run = () => { go.hidden = true; num.classList.add('live'); note.textContent = 'Лежи.'; tick(); t = setInterval(tick, 500); };
      const go = btn('Начать ничего не делать', () => { put('rest', Date.now() + 15 * 6e4); run(); });
      num.addEventListener('click', () => { if (t) { note.textContent = X.nags[k++ % X.nags.length]; sound.no(); } });
      if (data().rest) data().rest > Date.now() ? run() : put('rest', 0);
      return [num, note, go];
    },
  };

  /* ---------- открытка: картинка, оборот ---------- */
  function card() {
    const s = A.load(), when = (s.days || {})[PAGE] || A.now();
    const front = h('div.face.front', {}, h('img', { src: IMG + PAGE + '.webp', alt: 'Открытка: ' + T.names[PAGE] + ' пакет', width: 1024, height: 1536 }));
    const mark = postmark(when);
    const rear = h('div.face.back', {}, h('div.postal', {}, h('h1', { text: cap(T.names[PAGE]) }), stamp(PAGE), mark), h('p', { text: X.fact }), h('hr'), h('h2', { text: 'Задание' }), h('p', { text: X.task }), h('div.task', {}, tasks[PAGE]()));
    const post = h('div.post', {}, front), flip = btn('Перевернуть', () => turn(), '.light'); let side = 0, busy = false;
    async function turn() {
      if (busy) return; busy = true; sound.flip(); const P = 'perspective(1400px) ', ms = calm ? 1 : 240, dir = side ? -1 : 1;
      await post.animate([{ transform: P + 'rotateY(0)' }, { transform: P + `rotateY(${90 * dir}deg)` }], { duration: ms, easing: 'cubic-bezier(.5,0,.9,.5)', fill: 'forwards' }).finished;
      side ^= 1; post.replaceChildren(side ? rear : front); flip.textContent = side ? 'Посмотреть картинку' : 'Перевернуть'; scrollTo(0, 0); if (side && tasks.ready) tasks.ready();
      const a = post.animate([{ transform: P + `rotateY(${-90 * dir}deg)` }, { transform: P + 'rotateY(0)' }], { duration: ms * 1.4, easing: 'cubic-bezier(.1,.5,.3,1)', fill: 'forwards' }); await a.finished; post.getAnimations().forEach(x => x.cancel());
      if (side && !mark.dataset.done) { mark.dataset.done = 1; mark.classList.add('on'); slam(mark); }
      busy = false;
    }
    front.addEventListener('click', turn);
    A.show(h('div.cardpage', {}, home(), post, flip));
    if (!calm) post.animate([{ transform: 'translateY(60px) rotate(-5deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.2,.8,.3,1)' });
  }

  /* ---------- не пускаем ---------- */
  function denied(soft) {
    const word = h('div.denied-word', { text: soft ? 'Рано' : 'Доступ запрещён' });
    A.show(h('div.cardpage', {}, h('div.post.no', {}, h('div.face.front', {}, h('img', { src: IMG + 'denied.webp', alt: 'Енот в окошке бюро держит печать', width: 1024, height: 1536 })), word), h('p.big', { text: soft ? 'Сначала рулетка. Потом бирка.' : 'Бюро всё видит.' }), h('a.btn', { href: HOME, text: 'К рулетке' })));
    setTimeout(() => { word.classList.add('on'); slam(word); }, 550);
  }
  function early() {
    const clock = h('div.clock', { role: 'timer' });
    A.show(h('div.cardpage', {}, h('div.post.no', {}, h('div.face.front', {}, h('img', { src: IMG + 'denied.webp', alt: 'Енот в окошке бюро держит печать', width: 1024, height: 1536 }))), clock, h('p.big', { text: 'Бюро откроется 1 января в 10:00' })));
    const tick = () => { const left = Math.ceil((START - A.now()) / 1000); if (left <= 0) { clearInterval(t); return gate(); } const d = left / 86400 | 0, r = left % 86400; clock.textContent = (d ? d + ' ' + A.plural(d, 'день', 'дня', 'дней') + ' ' : '') + pad(r / 3600 | 0) + ':' + pad(r % 3600 / 60 | 0) + ':' + pad(r % 60); };
    const t = setInterval(tick, 250); tick();
  }
  function ask() {
    A.show(h('section.sheet.mid', {}, h('img.toy', { src: IMG + 'toy-' + PAGE + '.webp', alt: '' }), h('h2', { text: PAGE === 'orange' ? 'Джекпот уже выпал?' : cap(T.names[PAGE]) + ' цвет тебе уже выпал?' }),
      h('div.row', {}, btn('Да', () => { A.restoreUpTo(PAGE); sound.stamp(); if (PAGE === 'orange') A.mail('jackpot', 'Маме выпал ДЖЕКПОТ', 'Мама открыла оранжевую страницу с бирки ' + A.date() + ' в ' + A.time(A.now()) + ' по Минску. У неё ' + C.choiceHours + ' часа на выбор.'); gate(); }), btn('Ещё нет', () => denied(true), '.line'))));
  }

  /* ---------- оранжевая страница: купон и последний подарок ---------- */
  function coupon() {
    const s = A.load(), end = (s.jackpotAt || A.now()) + C.choiceHours * 36e5;
    if (s.choice) return after();
    if (A.now() >= end) return choose('late');
    const clock = h('div.clock.small', { role: 'timer' }), want = h('input', { type: 'text', maxlength: 160, placeholder: 'Что именно?', 'aria-label': 'Что именно?', autocomplete: 'off', enterkeyhint: 'done' }); let pick = null;
    const send = btn('Отправить в бюро', () => { if (pick === 'thing' && !want.value.trim()) return nudge(want); choose(pick, want.value.trim()); }); send.hidden = true; want.hidden = true;
    want.addEventListener('keydown', e => { if (e.key === 'Enter') want.blur(); }); // «Готово» на клавиатуре прячет её и открывает кнопку
    const opt = (id, text) => h('button.option', { type: 'button', 'aria-pressed': 'false', text, on: { click: e => { pick = id; sound.flip(); for (const b of e.currentTarget.parentNode.children) b.setAttribute('aria-pressed', b === e.currentTarget); want.hidden = id !== 'thing'; send.hidden = false; if (id === 'thing') want.focus(); else want.blur(); } } });
    A.show(h('div.cardpage', {}, home(), h('section.coupon', {}, h('h1', { text: 'Купон' }), h('p', { text: 'Выбери одно.' }), h('div.options', {}, opt('thing', 'Хочу вещь до 70 рублей'), opt('massage', 'Хочу массаж')), want, send, h('hr'), h('p', { text: 'Не выберешь, и бюро само закажет массаж. Осталось:' }), clock)));
    const tick = () => { const left = Math.ceil((end - A.now()) / 1000); if (left <= 0) { clearInterval(t); if (!A.load().choice) choose('late'); return; } clock.textContent = pad(left / 3600 | 0) + ':' + pad(left % 3600 / 60 | 0) + ':' + pad(left % 60); };
    const t = setInterval(tick, 250); tick(); coupon.stop = () => clearInterval(t);
  }
  const mine = c => c.kind === 'thing' ? 'Мама хочет: ' + c.text : 'Мама хочет массаж';
  function choose(kind, text) {
    if (coupon.stop) coupon.stop();
    const c = { kind, text: text || '', at: A.now() }; A.edit(s => { s.choice = c; });
    const sent = A.mail('choice', kind === 'late' ? 'Время вышло, заказывай массаж' : mine(c), kind === 'thing' ? 'Вещь до 70 рублей: ' + c.text : kind === 'late' ? 'Мама не выбрала за ' + C.choiceHours + ' часа. По условиям письма бюро заказывает массаж.' : 'Мама выбрала массаж. Заказывай.');
    after(sent);
  }
  function after(sent) {
    const c = A.load().choice, fail = h('div.out');
    const text = c.kind === 'thing' ? 'Вещь: ' + c.text : 'Массаж', seal = h('div.approved', { text: 'Принято' });
    A.show(h('div.cardpage', {}, home(), h('section.coupon', {}, h('h1', { text: 'Купон' }), c.kind === 'late' ? h('p', { text: 'Сутки прошли, бюро выбрало само.' }) : null, h('p.choice', { text }), seal, fail), h('p.big', { text: 'Остался последний подарок' }), btn('Открыть', last)));
    if (sent) { setTimeout(() => { seal.classList.add('on'); slam(seal); }, 450); } else seal.classList.add('on');
    (sent || A.flush()).then(ok => { if (!ok && A.load().mail.choice && !A.load().mail.choice.ok) fail.append(h('p', { text: 'Письмо Тиме не ушло. Расскажи ему сама.' }), btn('Написать Тиме', () => A.tell(c.kind === 'thing' ? 'Я выбрала вещь: ' + c.text : 'Я выбрала массаж!'))); });
  }

  async function unlock() { // рисунок лежит зашифрованным, ключ только на бирке
    const key = A.picKey(); if (!key) return null;
    const buf = new Uint8Array(await (await fetch(IMG + 'last.bin')).arrayBuffer());
    const raw = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key)), k = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
    return new Blob([await crypto.subtle.decrypt({ name: 'AES-GCM', iv: buf.slice(0, 12) }, k, buf.slice(12))], { type: 'image/jpeg' });
  }
  async function last() {
    sound.flip(); let blob = null; try { blob = await unlock(); } catch (e) {}
    if (!blob) return A.show(h('section.sheet.mid', {}, h('img.toy', { src: IMG + 'toy-orange.webp', alt: '' }), h('h2', { text: 'Ключ на бирке' }), h('p', { text: 'Наведи камеру на оборот оранжевой бирки. Последний подарок откроется только с неё.' }), btn('Бирка потерялась', () => A.tell('Тим, оранжевая бирка потерялась. Пришли ключ от последнего подарка.'), '.line'), home('.quiet')));
    const img = h('img', { alt: 'Рисунок: мама и Тима обнимаются у новогодней ёлки, рядом в снегу так же сидят слон и енот' }); img.src = URL.createObjectURL(blob); await img.decode().catch(() => {});
    const view = h('div.view', {}, img), foot = h('div.foot', {}, h('p.big', { text: 'Слон и Енот. 1 января 2026' }), btn('Сохранить себе', async () => {
      const f = new File([blob], 'slon-i-enot.jpg', { type: 'image/jpeg' });
      if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch (e) {} } else { const a = h('a', { href: img.src, download: f.name }); a.click(); }
    }), home('.quiet'));
    A.edit(s => { s.data.seen = 1; });
    A.show(h('div.last', {}, view, foot));
    const ms = sound.carol();
    if (calm) { foot.classList.add('on'); return; }
    // сначала только слон и енот в снегу, потом камера отъезжает к тем, кто стоит рядом в той же позе
    await img.animate([{ transform: 'scale(2.35)', opacity: 0 }, { transform: 'scale(2.35)', opacity: 1, offset: 0.1 }, { transform: 'scale(2.26)', offset: 0.5, easing: 'cubic-bezier(.45,0,.2,1)' }, { transform: 'scale(1)', opacity: 1, offset: 0.94 }, { transform: 'scale(1)', opacity: 1 }], { duration: ms, easing: 'linear' }).finished.catch(() => {});
    foot.classList.add('on'); A.confetti(90);
  }

  /* ---------- вход ---------- */
  function gate() {
    if (A.now() < START) return early();
    const s = A.load();
    if (!s) return ask();
    if (!s.opened.includes(PAGE)) return denied();
    PAGE === 'orange' ? coupon() : card();
  }
  gate(); A.flush();
  addEventListener('pageshow', e => { if (e.persisted) gate(); });
})();
