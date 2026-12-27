(() => {
  'use strict';
  const D = document.body.dataset, DEMO = D.demo === '1', PAGE = D.page, HOME = D.home, IMG = D.assets + 'img/', SND = D.assets + 'snd/', V = D.v ? '?v=' + D.v : '';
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
  const fresh = () => ({ opened: [], lastDay: null, last: null, jackpotAt: null, choice: null, mail: {}, data: {}, days: {}, open: {} });
  const edit = fn => { const s = load() || fresh(); fn(s); return save(s); };
  const nextColor = s => C.order.find(c => !s.opened.includes(c)) || (s.opened.includes('orange') ? null : 'orange');
  // Каждый день колесо из другого материала: сначала стиль цвета, который выпадет, потом до полуночи стиль того, что выпал
  const hueOf = s => !s ? 'red' : s.lastDay === day() && s.last ? s.last : nextColor(s) || 'orange'; // какой пакет сегодня
  // Колесо не должно выдавать цвет дня. Поэтому оно в наряде вчерашнего, уже открытого пакета, в первый день пряничное, а в последний, когда гадать нечего, парадное
  const COAT = { red: 'pink', blue: 'red', white: 'blue', yellow: 'white', green: 'yellow', purple: 'green', pink: 'purple', orange: 'orange' }, styleOf = s => COAT[hueOf(s)];
  const dress = c => { document.body.dataset.style = c; return c; };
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

  /* ---------- почта: кнопка нажата, письмо запечатано, бот пишет Тиме ---------- */
  const glue = (...a) => { const r = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { r.set(x, i); i += x.length; } return r; };
  const from64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const to64 = b => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
  const newId = () => to64(crypto.getRandomValues(new Uint8Array(9))).replace(/[+/]/g, '-');
  async function seal(letter, file) { // открыть может только бот: разовый ключ + открытый ключ из config.js
    const S = crypto.subtle, EC = { name: 'ECDH', namedCurve: 'P-256' }, head = new TextEncoder().encode(JSON.stringify(letter));
    const me = await S.generateKey(EC, true, ['deriveBits']), mine = new Uint8Array(await S.exportKey('raw', me.publicKey));
    const z = new Uint8Array(await S.deriveBits({ name: 'ECDH', public: await S.importKey('raw', from64(C.pub), EC, false, []) }, me.privateKey, 256));
    const k = await S.importKey('raw', await S.digest('SHA-256', glue(z, mine)), 'AES-GCM', false, ['encrypt']), iv = crypto.getRandomValues(new Uint8Array(12));
    const n = head.length, body = glue(new Uint8Array([n >>> 24, n >>> 16, n >>> 8, n]), head, file || new Uint8Array(0));
    return glue(mine, iv, new Uint8Array(await S.encrypt({ name: 'AES-GCM', iv }, k, body)));
  }
  async function drop(box, body, query = '', ms = 15000) { // положить на один сервер
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), ms);
    try { return (await fetch(box + C.topic + query, { method: 'POST', body, signal: stop.signal })).ok; } catch (e) { return false; } finally { clearTimeout(t); }
  }
  const anyOf = list => new Promise(ok => { let n = list.length; list.forEach(p => p.then(r => { if (r) ok(true); else if (!--n) ok(false); })); }); // хватит одного сервера
  const letterOf = (id, kind, text, note = '') => ({ v: 1, id, k: kind, d: DEMO ? 1 : 0, t: Date.now(), x: text, s: note + sound.report() });
  const LATER = [11, 22, 33, 44, 55, 66]; // серверы хранят письмо 12 часов: копии доедут, даже если ноутбук Тимы выключен трое суток
  async function send() {
    const s = load(); let all = true; if (!s) return all;
    for (const k of Object.keys(s.mail || {})) {
      const m = s.mail[k]; if (!m.id || m.ok === 2 || (m.ok === 1 && Date.now() - m.sent < 10 * 36e5)) continue;
      let body; try { body = to64(await seal(letterOf(m.id, k, m.text))); } catch (e) { all = false; continue; }
      const posts = C.post.map(b => drop(b, body)), ok = await anyOf(posts); if (!ok) { all = false; continue; }
      edit(x => { const y = x.mail[k]; if (y && y.id === m.id) { y.ok = Math.max(y.ok || 0, 1); y.sent = Date.now(); const l = x.said = x.said || {}; if (!(l[k] || []).includes(m.text)) l[k] = [...(l[k] || []), m.text]; } });
      if (!DEMO && k !== 'call') Promise.all(posts).then(async r => { for (const h of LATER) await Promise.all(C.post.filter((_, i) => r[i]).slice(0, 2).map(b => drop(b, body, '?delay=' + h + 'h'))); });
    }
    return all;
  }
  let line = Promise.resolve(); const flush = () => (line = line.then(send, send)); // по очереди, иначе письмо уйдёт дважды
  const queue = (kind, text) => edit(s => { (s.mail = s.mail || {})[kind] = { id: newId(), text, ok: 0 }; });
  const post = async (kind, text) => { queue(kind, text); await flush(); const m = ((load() || {}).mail || {})[kind]; return !!(m && m.ok); };
  async function postFile(kind, text, blob, note) { // голос и фото: одним запечатанным вложением
    const body = new Blob([await seal(letterOf(newId(), kind, text, note), new Uint8Array(await blob.arrayBuffer()))]);
    for (const b of C.post) if (await drop(b, body, '?filename=pismo.bin', 90000)) return true;
    return false;
  }
  async function receipts() { // расписки бота: письмо у Тимы, копии больше не нужны
    const s = load(); if (!s || !Object.values(s.mail || {}).some(m => m.ok === 1)) return;
    const got = new Set(); await Promise.all(C.post.map(async b => { try { for (const l of (await (await fetch(b + C.topic + '-ok/json?poll=1&since=all')).text()).split('\n')) if (l) got.add(JSON.parse(l).message); } catch (e) {} }));
    if (got.size) edit(x => { for (const m of Object.values(x.mail)) if (got.has(m.id)) m.ok = 2; });
  }
  const mailman = () => receipts().catch(() => {}).then(flush);

  function toast(text) {
    const e = h('div.toast', { text, role: 'status' }); document.body.append(e);
    requestAnimationFrame(() => e.classList.add('in'));
    setTimeout(() => { e.classList.remove('in'); setTimeout(() => e.remove(), 300); }, 2600);
  }
  async function tell(text) { // запасной путь: отправить самой через «Поделиться»
    if (navigator.share) { try { return await navigator.share({ text }); } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(text); toast('Текст скопирован, вставь его Санте'); } catch (e) { prompt('Скопируй и отправь Санте:', text); }
  }
  // Кнопка, после которой Тиме пишет бот. work возвращает true, если письмо ушло. Одно письмо уходит один раз: кнопка остаётся «Ушло Санте»
  // и оживает, только если содержимое новое. pause: позвать ещё раз можно через столько мс. since: письмо уже ушло тогда-то (страницу открыли заново)
  function sender(label, work, spare, cls = '', since = 0, pause = 0) {
    let failed = false; const b = btn(label, async () => {
      if (failed) { failed = false; b.textContent = label; return tell(spare()); }
      b.disabled = true; b.textContent = 'Отправляю...'; const ok = await work().catch(() => false);
      if (!ok) { b.disabled = false; failed = true; b.textContent = 'Не ушло. Отправить самой'; return sound.no(); }
      since = Date.now(); done(); sound.sent();
    }, cls);
    const done = () => { b.disabled = true; b.textContent = 'Ушло Санте'; b.classList.add('sent'); if (pause) setTimeout(() => { b.disabled = false; b.textContent = label; b.classList.remove('sent'); }, since + pause - Date.now()); };
    if (since && (!pause || Date.now() - since < pause)) done(); return b;
  }
  const PAUSE = { call: 6e5, shake: 6e5, key: 6e5 }; // «позвать» и «бирка потерялась»: если Санта молчит, через 10 минут можно ещё раз
  const toTima = (label, kind, text, cls) => { const say = typeof text === 'function' ? text : () => text, s = load() || {}, m = (s.mail || {})[kind], gone = PAUSE[kind] ? m && m.ok : ((s.said || {})[kind] || []).includes(say()); return sender(label, () => post(kind, say()), say, cls, gone ? (m && m.sent) || 1 : 0, PAUSE[kind]); };

  /* ---------- картинки ---------- */
  const pics = {};
  const picture = n => pics[n] || (pics[n] = new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { delete pics[n]; no(new Error('нет картинки ' + n)); }; i.src = IMG + n + V; }));

  const IPHONE = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
  /* ---------- звук: музыка файлами, щелчки и хлопки считаются на лету ---------- */
  const sound = (() => {
    const OC = window.OfflineAudioContext || window.webkitOfflineAudioContext, MUTE = 'advent27-quiet', bufs = {}, urls = {};
    // iPhone: Web Audio там бывает немым (счётчик идёт, а в динамике тишина), поэтому файлы играет обычный плеер, а Web Audio остаётся запасным
    let ctx, noise, bus, out, quiet = false, asked = 0, moved = false, blanks = [], diary = []; const players = {};
    try { localStorage.removeItem('advent27-mute'); quiet = Date.now() - localStorage.getItem(MUTE) < 36e5; } catch (e) {} // «без звука» помним час: случайное нажатие не должно глушить всю неделю
    const loudly = () => { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {} }; // иначе iPhone молчит при боковом переключателе
    const on = e => {
      if (e && e.type === 'pointerdown' && e.pointerType !== 'mouse') return; // палец ещё не отпущен: для iPhone это не нажатие
      if (ctx && e && ctx.state !== 'running' && asked && performance.now() - asked > 1500) { try { ctx.close(); } catch (x) {} ctx = null; } // после звонка или сна Web Audio иногда не просыпается: берём новый
      if (!ctx) {
        const A = window.AudioContext || window.webkitAudioContext; asked = 0;
        loudly(); try { ctx = new A(); } catch (x) { ctx = null; }
        if (ctx) {
          const top = ctx.createDynamicsCompressor(); top.threshold.value = -3; top.knee.value = 2; top.ratio.value = 18; top.attack.value = 0.002; top.release.value = 0.12; top.connect(ctx.destination);
          out = ctx.createGain(); out.gain.value = quiet ? 0 : 1; out.connect(top);
          bus = ctx.createDynamicsCompressor(); bus.threshold.value = -14; bus.ratio.value = 6; bus.attack.value = 0.002; bus.release.value = 0.18; bus.connect(out);
          noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
          const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        }
      }
      if (ctx && ctx.state !== 'running') { asked = asked || performance.now(); const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); } else asked = 0;
      // играть без нового касания iPhone даёт только плеерам, созданным прямо в нажатии: держим запас. Протянутый палец не годится
      if (!IPHONE || !e || (e.type === 'touchend' && moved)) return; if (e.type === 'click') blanks = [];
      while (blanks.length < 8) { const a = new Audio(); a.preload = 'auto'; a.load(); blanks.push(a); }
      try { navigator.mediaSession.metadata = navigator.mediaSession.metadata || new MediaMetadata({ title: 'Адвент-календарь 2.0', artist: 'Бюро Санты' }); } catch (x) {} // подпись на экране блокировки
    };
    // файл качаем и разбираем заранее, до первого касания
    const load = n => bufs[n] || (bufs[n] = fetch(SND + n + '.mp3' + V).then(r => { if (!r.ok) throw new Error(n); return r.arrayBuffer(); })
      .then(raw => { urls[n] = URL.createObjectURL(new Blob([raw], { type: 'audio/mpeg' })); return new Promise((ok, no) => { const p = (OC ? new OC(1, 1, 44100) : ctx).decodeAudioData(raw, ok, no); if (p && p.then) p.then(ok, no); }); }).catch(e => { delete bufs[n]; throw e; }));
    const playerOf = n => { let a = players[n]; if (!a && (a = blanks.pop())) { a.src = urls[n]; a.load(); players[n] = a; } return a; };
    const need = (...a) => a.forEach(n => load(n).then(() => { if (IPHONE) playerOf(n); }).catch(() => {}));
    // разрешил ли браузер звук. На iPhone палец, который ехал по колесу, нажатием не считается (WebKit 212117)
    const awake = async ms => { on(); const t = performance.now(); while (ctx && ctx.state !== 'running' && performance.now() - t < ms) await wait(25); return !ctx || ctx.state === 'running'; };
    function play(n, gain = 1, way = IPHONE ? 'плеер' : 'web') { // если файл ещё в пути, вступит с нужного места: музыка не отстанет от колеса
      let t0 = performance.now(), over = false, a = null, src = null, g = null, from = 0; const late = () => (performance.now() - t0) / 1000, me = { n, how: 'не вступила', sec: 0 }; diary = [...diary.slice(-9), me];
      const at = me.at = () => a ? a.currentTime : src ? ctx.currentTime - from : 0;
      const web = b => {
        const skip = late() < 0.04 ? 0 : late(); if (over || !ctx || skip > b.duration - 0.15) return; me.how = 'web ' + ctx.state;
        src = ctx.createBufferSource(); g = ctx.createGain(); g.gain.value = gain; src.buffer = b; src.connect(g).connect(out); src.start(0, skip); from = ctx.currentTime - skip; src.onended = () => { me.sec = me.sec || at(); };
      };
      const player = b => {
        const p = playerOf(n); if (!p) return web(b); let gone = false; a = p; me.how = 'плеер';
        const spare = why => { if (gone || a !== p) return; gone = true; p.pause(); a = null; web(b); me.how += ' (плеер: ' + why + ')'; }; // отказал: играет Web Audio с того же места
        const jump = () => { if (late() > 0.4 && !over) p.currentTime = late(); };
        p.muted = quiet; try { p.volume = Math.min(1, gain); } catch (e) {} if (p.readyState) { p.currentTime = late() > 0.4 ? late() : 0; } else p.addEventListener('loadedmetadata', jump, { once: true });
        p.onended = () => { me.sec = p.duration; }; const r = p.play(); if (r && r.catch) r.catch(e => { if (!over) spare(e.name); });
        setTimeout(() => { if (!over && !p.ended && p.currentTime < 0.05) spare('стоит'); }, 900);
      };
      const stop = (sec = 0.25) => {
        if (over) return; over = true; me.sec = me.sec || at();
        if (a) { if (sec < 0.2 || a.duration - a.currentTime > 1.3) a.pause(); return; } // последнюю секунду даём дозвучать: плавно приглушить iPhone не умеет
        if (!src) return; const t = ctx.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + sec); src.stop(t + sec + 0.03);
      };
      // колесо ждёт, пока музыка дойдёт до нужного места: плеер вступает не мгновенно
      const until = async (sec, most) => { if (!a && !src) return; const t = performance.now(); while (!over && at() < sec && performance.now() - t < most) await new Promise(requestAnimationFrame); t0 = performance.now() - Math.max(sec, at()) * 1000; };
      on(); if (ctx || IPHONE) load(n).then(b => { if (over || late() > b.duration - 0.15) return; way === 'плеер' ? player(b) : web(b); }).catch(() => { me.how = 'файл не пришёл'; });
      return { stop, until, me, at };
    }
    // что было со звуком: строка для бота и панели проверки
    const report = () => (quiet ? 'ВЫКЛЮЧЕН кнопкой' : 'включён') + '; ' + (diary.map(m => m.n + ' ' + m.how + ' ' + (m.sec || m.at()).toFixed(1)).join(', ') || 'ничего не играло') + '; web audio ' + (ctx ? ctx.state : 'нет') + ', канал ' + ((navigator.audioSession || {}).type || 'нет') + (calm ? ', без анимаций' : '');
    addEventListener('touchstart', () => { moved = false; }, { passive: true, capture: true }); addEventListener('touchmove', () => { moved = true; }, { passive: true, capture: true });
    addEventListener('visibilitychange', () => { if (document.hidden) for (const n in players) players[n].pause(); });
    const env = (g, at, a, len, v) => { g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(v, at + a); g.gain.exponentialRampToValueAtTime(0.0001, at + len); };
    const tone = (f, d, len, v, type = 'sine', to) => {
      if (!ctx) return; const o = ctx.createOscillator(), g = ctx.createGain(), at = ctx.currentTime + d;
      o.type = type; o.frequency.setValueAtTime(f, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + len);
      env(g, at, 0.006, len, v); o.connect(g).connect(bus); o.start(at); o.stop(at + len + 0.02);
    };
    const hiss = (d, len, v, f, q = 1, type = 'bandpass', to) => {
      if (!ctx) return; const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(), at = ctx.currentTime + d;
      s.buffer = noise; b.type = type; b.frequency.setValueAtTime(f, at); if (to) b.frequency.exponentialRampToValueAtTime(to, at + len); b.Q.value = q; env(g, at, 0.004, len, v);
      s.connect(b).connect(g).connect(bus); s.start(at, Math.random() * 0.4, len + 0.05);
    };
    const bell = (f, d, v = 0.2) => { tone(f, d, 1.3, v); tone(f * 2.76, d, 0.7, v * 0.35); tone(f * 5.4, d, 0.35, v * 0.16); };
    // динамик телефона не слышит ниже 300 Гц, поэтому всё держится на 500–5000
    const live = () => ctx && ctx.state === 'running'; // щелчков много: если звук спит, не копим их в кучу
    const ear = () => { // выключатель звука
      const b = h('button.ear', { type: 'button', html: '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M4 9.4v5.2h3.4L12 19V5L7.400 9.4z" fill="currentColor"/><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path class="w" d="M15.200 9.200c1.500 1.700 1.500 3.900 0 5.600M17.800 6.600c3 3.200 3 7.600 0 10.800"/><path class="x" d="M15.600 9.600l5 4.800m0-4.800l-5 4.800"/></g></svg>' });
      const set = () => { b.setAttribute('aria-pressed', !quiet); b.setAttribute('aria-label', quiet ? 'Включить звук' : 'Выключить звук'); if (out) out.gain.value = quiet ? 0 : 1; for (const n in players) players[n].muted = quiet; };
      b.addEventListener('click', () => { quiet = !quiet; try { quiet ? localStorage.setItem(MUTE, Date.now()) : localStorage.removeItem(MUTE); } catch (e) {} set(); }); set(); return b;
    };
    return {
      on, load, need, play, ear, loudly, awake, report,
      tick: (v, soft) => { if (!live()) return; const k = soft ? 0.42 : 1; hiss(0, 0.03, (1.8 + 2.2 * v) * k, 1900, 1.1); tone(980, 0, 0.028, (0.22 + 0.2 * v) * k, 'triangle', 520); },
      ice: () => { if (!live()) return; const f = 2600 + Math.random() * 2600; tone(f, 0, 0.07, 0.3, 'triangle', f * 0.94); hiss(0, 0.05, 4, f, 3); },
      result: () => { bell(784, 0, 0.26); bell(1175, 0.13, 0.26); },
      sent: () => { hiss(0, 0.22, 0.5, 900, 1.4, 'bandpass', 4200); bell(1319, 0.16, 0.16); bell(1760, 0.27, 0.16); },
      stamp: () => { hiss(0, 0.09, 5.5, 620, 0.7, 'lowpass'); hiss(0, 0.03, 3.6, 2200, 0.9); tone(260, 0, 0.12, 0.7, 'triangle', 110); },
      flip: () => { hiss(0, 0.16, 0.5, 3000, 0.7); hiss(0.11, 0.12, 0.4, 4200, 0.8); },
      whoosh: () => { hiss(0, 0.34, 0.9, 500, 0.9, 'bandpass', 2600); },
      rocket: (len, v = 1) => { if (!live()) return; tone(640, 0, len, 0.055 * v, 'sine', 2100); hiss(0, len, 0.10 * v, 1400, 1.2, 'bandpass', 3600); },
      burst: (v = 1, crackle) => { if (!live()) return; hiss(0, 0.5, 2.6 * v, 900, 0.5, 'lowpass', 240); hiss(0, 0.06, 1.5 * v, 1700, 0.8); if (crackle) for (let i = 0; i < 14; i++) hiss(0.18 + Math.random() * 0.75, 0.025, 0.55 * v, 3500 + Math.random() * 3000, 2); },
      no: () => { tone(392, 0, 0.15, 0.3, 'triangle', 370); tone(311, 0.17, 0.26, 0.3, 'triangle', 280); },
    };
  })();
  for (const n of ['pointerdown', 'touchend', 'click', 'keydown']) addEventListener(n, sound.on, { passive: true, capture: true });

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

  /* ---------- салют ---------- */
  // Ракеты взлетают и рвутся шарами, кольцами и золотой ивой. cut() гасит всё разом, как будто выдернули вилку
  function fireworks(ms = 9000, gap = 430, loud = 1, low = false) { // low: за страницей и у нижнего края, чтобы искры не летели по лицам
    if (calm) return { cut() {} };
    const c = h('canvas.fireworks' + (low ? '.low' : '')), g = c.getContext('2d'), k = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight, U = Math.min(W, 520) / 390;
    c.width = W * k; c.height = H * k; g.scale(k, k); g.lineCap = 'round'; document.body.append(c);
    const COL = [['#ffd36b', '#fff2c4'], ['#ff5a4d', '#ffd0a8'], ['#6fe08a', '#e8ffd0'], ['#6fb8ff', '#e4f4ff'], ['#c58bff', '#f4dcff'], ['#ff9ac4', '#ffe9f2'], ['#ff9a3d', '#ffe2ae']];
    const ups = [], bits = []; let last = 0, t0 = 0, next = 0, n = 0, dead = 0;
    const R = (a, b) => a + Math.random() * (b - a);
    const launch = () => { const x = R(0.14, 0.86) * W, y = (low ? R(0.70, 0.9) : n % 3 === 2 ? R(0.52, 0.74) : R(0.09, 0.42)) * H, t = R(0.55, 0.85); n++; ups.push({ x0: x + R(-40, 40), x, y, t, p: 0, c: COL[(n * 3 + (Math.random() * 2 | 0)) % COL.length], kind: n % 4 === 0 ? 'willow' : n % 3 === 0 ? 'ring' : 'ball', px: x, py: H }); sound.rocket(t, loud); };
    const bang = r => {
      const w = r.kind === 'willow', m = w ? 84 : r.kind === 'ring' ? 54 : 104, v0 = (w ? 190 : r.kind === 'ring' ? 290 : 320) * U, tilt = R(0.45, 1), turn = R(0, 3);
      for (let i = 0; i < m; i++) {
        const a = i / m * 6.283 + R(-0.03, 0.03), v = r.kind === 'ring' ? v0 : v0 * Math.sqrt(R(0.05, 1)); let vx = Math.cos(a) * v, vy = Math.sin(a) * v;
        if (r.kind === 'ring') { vy *= tilt; [vx, vy] = [vx * Math.cos(turn) - vy * Math.sin(turn), vx * Math.sin(turn) + vy * Math.cos(turn)]; }
        bits.push({ x: r.x, y: r.y, vx, vy, life: w ? R(1.8, 2.7) : R(1.0, 1.7), age: 0, c: w ? '#ffc65c' : Math.random() < 0.3 ? r.c[1] : r.c[0], drag: w ? 1.5 : 1.9, fall: w ? 105 : 62, s: (w ? 1.9 : 2.8) * U, blink: Math.random() < 0.35 });
      }
      bits.push({ x: r.x, y: r.y, vx: 0, vy: 0, life: 0.12, age: 0, flash: 46 * U, c: r.c[1] }); sound.burst(loud * R(0.7, 1), w);
    };
    const f = t => {
      if (!t0) t0 = last = t; const dt = Math.min(0.04, (t - last) / 1000); last = t;
      g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,' + (dead ? 0.4 : 0.15) + ')'; g.fillRect(0, 0, W, H); // хвосты тают сами
      g.globalCompositeOperation = 'lighter';
      if (!dead && t - t0 < ms && t > next) { launch(); if (Math.random() < 0.3) launch(); next = t + gap * R(0.6, 1.4); }
      for (let i = ups.length - 1; i >= 0; i--) {
        const r = ups[i]; r.p += dt / r.t; const e = 1 - (1 - r.p) * (1 - r.p), x = r.x0 + (r.x - r.x0) * e, y = H + 10 + (r.y - H - 10) * e;
        g.globalAlpha = 0.85; g.strokeStyle = '#ffe2a8'; g.lineWidth = 2.2 * U; g.beginPath(); g.moveTo(r.px, r.py); g.lineTo(x, y); g.stroke(); r.px = x; r.py = y;
        if (dead) ups.splice(i, 1); else if (r.p >= 1) { ups.splice(i, 1); bang(r); }
      }
      for (let i = bits.length - 1; i >= 0; i--) {
        const b = bits[i]; b.age += dt * (dead ? 3 : 1); const q = 1 - b.age / b.life; if (q <= 0) { bits.splice(i, 1); continue; }
        if (b.flash) { const z = g.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.flash); z.addColorStop(0, 'rgba(255,236,190,' + 0.3 * q + ')'); z.addColorStop(1, 'rgba(255,246,220,0)'); g.globalAlpha = 1; g.fillStyle = z; g.beginPath(); g.arc(b.x, b.y, b.flash, 0, 6.3); g.fill(); continue; }
        const x0 = b.x, y0 = b.y, d = Math.exp(-b.drag * dt); b.vx *= d; b.vy = b.vy * d + b.fall * (dead ? 6 : 1) * dt; b.x += b.vx * dt; b.y += b.vy * dt;
        g.globalAlpha = Math.min(1, q * 1.7) * (b.blink && q < 0.6 ? R(0.2, 1) : 1); g.strokeStyle = dead ? '#8b8f99' : b.c; g.lineWidth = b.s * (0.5 + 0.5 * q); g.beginPath(); g.moveTo(x0, y0); g.lineTo(b.x + 0.01, b.y); g.stroke();
      }
      const busy = ups.length || bits.length || (!dead && t - t0 < ms); if (!busy && !f.end) f.end = t + 500; if (!busy && t > f.end) return c.remove(); if (busy) f.end = 0;
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
    return { cut() { dead = 1; } };
  }

  const stumble = () => show(h('section.sheet.mid', {}, h('h2', { text: 'Бюро Санты споткнулось' }), h('p', { text: 'Похоже, пропал интернет. Обнови страницу.' }), btn('Обновить', () => location.reload())));
  addEventListener('error', e => { if (!app.children.length && (!e.target || e.target === window)) stumble(); });

  window.ADVENT = { IPHONE, stumble, picKey: () => picKey, KEYBOX, SEEN, visited, visit, recall, remember, picture, C, T, D, V, DEMO, PAGE, HOME, IMG, ALL, KEY, CLOCK, START, clock, app, calm, wait, cap, h, btn, show, now, day, date, time, plural, load, save, fresh, edit, nextColor, hueOf, styleOf, dress, restoreUpTo, queue, post, postFile, flush, mailman, sender, toTima, tell, toast, sound, confetti, fireworks };
})();
