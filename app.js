(() => {
  'use strict';
  const D = document.body.dataset, DEMO = D.demo === '1', PAGE = D.page, HOME = D.home, IMG = D.assets + 'img/';
  const C = window.CONFIG, T = window.TEXTS, ALL = [...C.order, 'orange'];
  const app = document.getElementById('app');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const cap = s => s[0].toUpperCase() + s.slice(1);

  // h('div.box', {text, on, ...}, дети) — короткая запись для вёрстки
  function h(sel, props, ...kids) {
    const [tag, ...cls] = sel.split('.'), e = document.createElement(tag || 'div');
    if (cls.length) e.className = cls.join(' ');
    for (const k in props || {}) {
      const v = props[k];
      if (v === null || v === undefined || v === false) continue;
      if (k === 'text') e.textContent = v; else if (k === 'html') e.innerHTML = v;
      else if (k === 'on') for (const n in v) e.addEventListener(n, v[n]);
      else e.setAttribute(k, v === true ? '' : v);
    }
    e.append(...kids.flat(9).filter(Boolean));
    return e;
  }
  const btn = (text, fn, cls = '') => h('button.btn' + cls, { type: 'button', text, on: { click: fn } });
  const show = (...kids) => { app.replaceChildren(...kids.filter(Boolean)); scrollTo(0, 0); };

  /* ---------- время по Минску ---------- */
  const MINSK = 3 * 36e5, START = Date.parse(C.start), CLOCK = 'advent27-demo-clock';
  const clock = { shift: 0 };
  if (DEMO) try { clock.shift = +localStorage.getItem(CLOCK) || 0; } catch (e) {}
  const now = () => Date.now() + clock.shift;
  const day = (t = now()) => new Date(t + MINSK).toISOString().slice(0, 10);
  const date = (t = now()) => day(t).split('-').reverse().join('.');
  const time = t => new Date(t + MINSK).toISOString().slice(11, 16);
  const plural = (n, a, b, c) => { const d = n % 100, e = n % 10; return d > 10 && d < 20 ? c : e === 1 ? a : e > 1 && e < 5 ? b : c; };

  /* ---------- память ---------- */
  const KEY = DEMO ? 'advent27-demo' : 'advent27';
  let spare = null; // если браузер не даёт писать на диск
  const load = () => {
    try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && Array.isArray(s.opened)) return s; } catch (e) {}
    return spare;
  };
  const save = s => { spare = s; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} return s; };
  const fresh = () => ({ opened: [], lastDay: null, last: null, jackpotAt: null, choice: null, mail: {}, data: {}, days: {} });
  const edit = fn => { const s = load() || fresh(); fn(s); return save(s); };
  const nextColor = s => C.order.find(c => !s.opened.includes(c)) || (s.opened.includes('orange') ? null : 'orange');
  // порядок известен, поэтому один ответ «да, выпал» возвращает и все пакеты до него
  const restoreUpTo = color => edit(s => {
    for (const c of ALL) { if (!s.opened.includes(c)) s.opened.push(c); if (c === color) break; }
    if (color === 'orange' && !s.jackpotAt) s.jackpotAt = now();
  });

  // отметка «этот браузер уже был здесь»: смотрела отсчёт 31-го, пришла 3-го — это не потерянная память, вопросов не задаём
  const SEEN = KEY + '-seen', visited = () => { try { return !!localStorage.getItem(SEEN); } catch (e) { return false; } }, visit = () => { try { localStorage.setItem(SEEN, '1'); } catch (e) {} };

  /* ---------- ключ от рисунка и запасная память в адресе ---------- */
  // Рисунок лежит зашифрованным, ключ напечатан только в QR на оранжевой бирке: /orange/#КЛЮЧ
  const hash = location.hash.slice(1), KEYBOX = KEY + '-key';
  let picKey = /^[\w-]{12}$/.test(hash) ? hash : null;
  if (picKey) { try { localStorage.setItem(KEYBOX, picKey); } catch (e) {} history.replaceState(null, '', location.pathname); }
  else try { picKey = localStorage.getItem(KEYBOX); } catch (e) {}
  // Safari стирает память сайта, если неделю не заходить, а вкладка с адресом остаётся: #m=012.20270103
  function recall() {
    const m = /^m=([0-7]{1,8})\.(\d{8})?$/.exec(hash); if (!m || load()) return;
    const s = fresh(); s.opened = [...new Set(m[1])].map(i => ALL[+i]); s.last = s.opened[s.opened.length - 1];
    if (m[2]) s.lastDay = m[2].replace(/(\d{4})(\d\d)(\d\d)/, '$1-$2-$3');
    if (s.opened.includes('orange')) s.jackpotAt = now();
    save(s);
  }
  function remember() {
    const s = load(); if (!s || !s.opened.length) return;
    history.replaceState(null, '', '#m=' + s.opened.map(c => ALL.indexOf(c)).join('') + '.' + (s.lastDay || '').replace(/-/g, ''));
  }

  /* ---------- письма Тиме ---------- */
  async function send() {
    const s = load(); if (!s) return true;
    let ok = true;
    for (const k of Object.keys(s.mail || {})) {
      const m = s.mail[k]; if (m.ok) continue;
      if (!C.form) { ok = false; continue; }
      const stop = new AbortController(), t = setTimeout(() => stop.abort(), 12000);
      try {
        const r = await fetch('https://formspree.io/f/' + C.form, {
          method: 'POST', signal: stop.signal, headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ _subject: (DEMO ? '[ДЕМО] ' : '') + m.subject, message: m.message }),
        });
        if (r.ok) edit(x => { if (x.mail[k]) x.mail[k].ok = true; }); else ok = false;
      } catch (e) { ok = false; }
      clearTimeout(t);
    }
    return ok;
  }
  let line = Promise.resolve(); const flush = () => (line = line.then(send, send)); // по очереди, иначе письмо уйдёт дважды
  const mail = (kind, subject, message) => { edit(s => { s.mail[kind] = { subject, message, ok: false }; }); return flush(); };

  function toast(text) {
    const e = h('div.toast', { text, role: 'status' }); document.body.append(e);
    requestAnimationFrame(() => e.classList.add('in'));
    setTimeout(() => { e.classList.remove('in'); setTimeout(() => e.remove(), 300); }, 2600);
  }
  async function tell(text) {
    if (C.telegram) { location.href = 'https://t.me/' + C.telegram + '?text=' + encodeURIComponent(text); return; }
    if (navigator.share) { try { return await navigator.share({ text }); } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(text); toast('Текст скопирован, вставь его Тиме'); } catch (e) { prompt('Скопируй и отправь Тиме:', text); }
  }

  /* ---------- картинки ---------- */
  const pics = {};
  const picture = n => pics[n] || (pics[n] = new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { delete pics[n]; no(new Error('нет картинки ' + n)); }; i.src = IMG + n; }));

  /* ---------- звук: всё считается на лету, файлов нет ---------- */
  const sound = (() => {
    let ctx, noise, bus;
    const on = () => {
      if (!ctx) {
        const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
        try { ctx = new A(); } catch (e) { return; }
        bus = ctx.createDynamicsCompressor(); bus.threshold.value = -14; bus.ratio.value = 6; bus.attack.value = 0.002; bus.release.value = 0.18; bus.connect(ctx.destination);
        noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ctx.state !== 'running') { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); }
    };
    const env = (g, at, a, len, v) => { g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(v, at + a); g.gain.exponentialRampToValueAtTime(0.0001, at + len); };
    const tone = (f, d, len, v, type = 'sine', to) => {
      if (!ctx) return; const o = ctx.createOscillator(), g = ctx.createGain(), at = ctx.currentTime + d;
      o.type = type; o.frequency.setValueAtTime(f, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + len);
      env(g, at, 0.006, len, v); o.connect(g).connect(bus); o.start(at); o.stop(at + len + 0.02);
    };
    const hiss = (d, len, v, f, q = 1, type = 'bandpass') => {
      if (!ctx) return; const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(), at = ctx.currentTime + d;
      s.buffer = noise; b.type = type; b.frequency.value = f; b.Q.value = q; env(g, at, 0.004, len, v);
      s.connect(b).connect(g).connect(bus); s.start(at, Math.random() * 0.5, len + 0.05);
    };
    const bell = (f, d, v = 0.2) => { tone(f, d, 1.3, v); tone(f * 2.76, d, 0.7, v * 0.35); tone(f * 5.4, d, 0.35, v * 0.16); };
    // динамик телефона не слышит ниже 300 Гц, поэтому всё держится на 500–5000
    const squeak = (f0, f1, len, v, res) => {
      if (!ctx) return; const o = ctx.createOscillator(), b = ctx.createBiquadFilter(), g = ctx.createGain(), at = ctx.currentTime;
      o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, at); o.frequency.linearRampToValueAtTime(f1, at + len * 0.6); o.frequency.linearRampToValueAtTime(f0 * 0.8, at + len);
      b.type = 'bandpass'; b.frequency.value = res; b.Q.value = 5; env(g, at, 0.03, len, v); o.connect(b).connect(g).connect(bus); o.start(at); o.stop(at + len + 0.02);
    };
    const live = () => ctx && ctx.state === 'running'; // щелчков много: если звук спит, не копим их в кучу
    return {
      on,
      tick: v => { if (!live()) return; hiss(0, 0.03, 1.8 + 2.2 * v, 1900, 1.1); tone(980, 0, 0.028, 0.22 + 0.2 * v, 'triangle', 520); },
      ice: () => { if (!live()) return; const f = 2600 + Math.random() * 2600; tone(f, 0, 0.07, 0.3, 'triangle', f * 0.94); hiss(0, 0.05, 4, f, 3); },
      creak: () => { squeak(64 + Math.random() * 20, 118 + Math.random() * 40, 0.42, 3, 760 + Math.random() * 300); },
      jackpot: () => { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => bell(f, i * 0.11)); [1047, 1319, 1568, 2093].forEach((f, i) => bell(f, 0.9 + i * 0.09, 0.16)); for (let i = 0; i < 16; i++) hiss(0.2 + i * 0.13, 0.07, 0.5, 7200, 2); },
      oops: () => { tone(740, 0, 0.45, 0.3, 'triangle', 370); tone(494, 0.32, 0.8, 0.32, 'triangle', 165); },
      result: () => { bell(784, 0, 0.26); bell(1175, 0.13, 0.26); },
      stamp: () => { hiss(0, 0.09, 5.5, 620, 0.7, 'lowpass'); hiss(0, 0.03, 3.6, 2200, 0.9); tone(260, 0, 0.12, 0.7, 'triangle', 110); },
      flip: () => { hiss(0, 0.16, 0.5, 3000, 0.7); hiss(0.11, 0.12, 0.4, 4200, 0.8); },
      // музыкальная шкатулка: «В лесу родилась ёлочка», музыка Леонида Бекмана, 1905. Верхняя строка мелодия, нижняя аккорды
      carol: () => {
        const N = { G: 784, A: 880, C: 1047, D: 1175, E: 1319, F: 1397, H: 1568, c: 523, e: 659, g: 392, b: 494, f: 349, a: 440 }, beat = 0.31;
        [...'GEEDECGGGEEFDH..GAAFFEDCGEEDEC..'].forEach((n, i) => N[n] && bell(N[n], 0.35 + i * beat, 0.24));
        [...'.c.b.c.e.c.b.c.e.f.a.g.c.c.b.ceG'].forEach((n, i) => N[n] && bell(N[n], 0.35 + i * beat, 0.09));
        return 350 + 32 * beat * 1000;
      },
      no: () => { tone(392, 0, 0.15, 0.3, 'triangle', 370); tone(311, 0.17, 0.26, 0.3, 'triangle', 280); },
    };
  })();
  addEventListener('pointerdown', sound.on, { passive: true });
  addEventListener('touchend', sound.on, { passive: true });

  /* ---------- снег ---------- */
  (function snow() {
    const c = document.getElementById('snow'); if (!c) return;
    const g = c.getContext('2d'); let W, H, f = [], last = 0, raf = 0, k = Math.min(2, devicePixelRatio || 1);
    const loop = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); }; // один цикл, сколько бы раз вкладку ни сворачивали
    const flake = top => ({ x: Math.random() * W, y: top ? -8 : Math.random() * H, r: 0.8 + Math.random() * 2.6, v: 14 + Math.random() * 34, s: Math.random() * 6.3 });
    const size = () => { W = innerWidth; H = innerHeight; c.width = W * k; c.height = H * k; g.scale(k, k); f = Array.from({ length: Math.min(80, W * H / 5200 | 0) }, () => flake()); };
    const draw = t => {
      const dt = Math.min(0.05, (t - last) / 1000); last = t; g.clearRect(0, 0, W, H); g.fillStyle = '#fbf6ea';
      for (const p of f) {
        p.y += p.v * dt; p.s += dt * 0.9; p.x += Math.sin(p.s) * p.r * 5 * dt;
        if (p.y > H + 6) Object.assign(p, flake(true));
        g.globalAlpha = 0.28 + p.r * 0.2; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 6.3); g.fill();
      }
      if (!calm && !document.hidden) loop();
    };
    size(); let w = W; addEventListener('resize', () => { if (innerWidth !== w) { w = innerWidth; size(); } });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { last = performance.now(); loop(); } });
    last = performance.now(); loop();
  })();

  /* ---------- конфетти ---------- */
  function confetti(n = 130) {
    if (calm) return;
    const c = h('canvas.confetti'), g = c.getContext('2d'), k = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight;
    c.width = W * k; c.height = H * k; g.scale(k, k); document.body.append(c);
    const col = ['#ea7b26', '#e8b64c', '#f7efdf', '#c8312e', '#3f7f4d', '#e48aa3'];
    const p = Array.from({ length: n }, (_, i) => ({ x: W / 2 + (Math.random() - 0.5) * W * 0.5, y: H * 0.34, vx: (Math.random() - 0.5) * 520, vy: -260 - Math.random() * 520, a: Math.random() * 6.3, w: (Math.random() - 0.5) * 12, s: 6 + Math.random() * 8, c: col[i % col.length] }));
    let last = 0, t0 = 0;
    const f = t => {
      if (!t0) t0 = last = t; const dt = Math.min(0.04, (t - last) / 1000); last = t; g.clearRect(0, 0, W, H);
      for (const q of p) {
        q.vy += 760 * dt; q.vx *= 1 - 1.1 * dt; q.vy *= 1 - 0.9 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.a += q.w * dt;
        g.save(); g.translate(q.x, q.y); g.rotate(q.a); g.scale(1, Math.cos(q.a * 1.7)); g.fillStyle = q.c; g.fillRect(-q.s / 2, -q.s / 3, q.s, q.s / 1.5); g.restore();
      }
      t - t0 < 4200 ? requestAnimationFrame(f) : c.remove();
    };
    requestAnimationFrame(f);
  }

  const stumble = () => show(h('section.sheet.mid', {}, h('h2', { text: 'Бюро споткнулось' }), h('p', { text: 'Похоже, пропал интернет. Обнови страницу.' }), btn('Обновить', () => location.reload())));
  addEventListener('error', e => { if (!app.children.length && (!e.target || e.target === window)) stumble(); });

  window.ADVENT = { stumble, picKey: () => picKey, KEYBOX, SEEN, visited, visit, recall, remember, picture, C, T, D, DEMO, PAGE, HOME, IMG, ALL, KEY, CLOCK, START, clock, app, calm, wait, cap, h, btn, show, now, day, date, time, plural, load, save, fresh, edit, nextColor, restoreUpTo, mail, flush, tell, toast, sound, confetti };
})();
