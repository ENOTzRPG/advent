// Панель проверки. Подключается только в /demo/: своя память и свои часы, мамину не трогает
(() => {
  'use strict';
  const A = window.ADVENT; if (!A.DEMO) return;
  const { h, T, ALL, START, HOME, cap } = A;
  const jump = t => { try { localStorage.setItem(A.CLOCK, t - Date.now()); } catch (e) {} };
  const reload = () => { location.href = location.pathname; }, wheel = () => { location.href = HOME; };
  const wipe = () => { try { localStorage.removeItem(A.KEY); localStorage.removeItem(A.SEEN); } catch (e) {} };
  const MIN = 6e4, DAY = 864e5;
  const fill = n => { const s = A.fresh(); s.opened = ALL.slice(0, n); s.last = s.opened[n - 1] || null; s.opened.forEach((c, i) => { s.days[c] = START + i * DAY; }); s.lastDay = n ? A.day(START + (n - 1) * DAY) : null; s.opened.forEach(c => { s.open[c] = s.days[c]; }); A.save(s); jump(START + n * DAY + 5 * MIN); };
  const act = (text, f) => h('button', { type: 'button', text, on: { click: f } });
  const note = h('p'), heard = h('p'); let trial = null;
  const box = h('div.demo-box', { hidden: true }, note,
    h('b', { text: 'Время' }), h('div', {},
      act('За 10 секунд до начала', () => { wipe(); jump(START - 11e3); wheel(); }),
      act('1 января, 10:05', () => { wipe(); jump(START + 5 * MIN); wheel(); }),
      act('+1 день', () => { jump(A.now() + DAY); reload(); }),
      act('+2 месяца', () => { jump(A.now() + 61 * DAY); reload(); }),
      act('+24 часа для купона', () => { jump(A.now() + DAY + MIN); reload(); })),
    h('b', { text: 'Колесо на каждый день' }), h('div', {}, ALL.map((c, i) => act((i + 1) + '. ' + (c === 'orange' ? 'Джекпот' : cap(T.names[c])), () => { i ? fill(i) : (wipe(), jump(START + 5 * MIN)); wheel(); }))),
    h('b', { text: 'Перепрыгнуть' }), h('div', {},
      act('Купон', () => { fill(8); A.edit(s => { s.jackpotAt = START + 7 * DAY; s.lastDay = A.day(START + 7 * DAY); }); jump(START + 7 * DAY + 5 * MIN); location.href = HOME + 'orange/'; })),
    h('b', { text: 'Звук: что слышно?' }), h('div', {}, ['плеер', 'web'].map((way, i) => act('Звук ' + (i + 1), () => { A.sound.on(); if (trial) trial.stop(0.01); trial = A.sound.play('red', 1, way); setTimeout(info, 1500); }))), heard,
    h('b', { text: 'Память' }), h('div', {},
      act('Стереть, как Safari', () => { wipe(); wheel(); }),
      act('Всё сначала', () => { wipe(); try { localStorage.removeItem(A.CLOCK); } catch (e) {} wheel(); })),
    h('b', { text: 'Навести камеру на бирку' }), h('div', {}, ALL.map(c => h('a', { href: HOME + c + '/', text: cap(T.names[c]) }))));
  const letters = h('div');
  box.append(h('b', { text: 'Письма Тиме' }), letters);
  const tab = h('button.demo-tab', { type: 'button', text: 'демо', on: { click: () => { box.hidden = !box.hidden; info(); mails(); } } });
  const info = () => { const s = A.load(); note.textContent = 'Сейчас на сайте ' + A.date() + ', ' + A.time(A.now()) + ' по Минску. Открыто: ' + (s ? s.opened.length : 'памяти нет') + '. Письма от бота настоящие, с пометкой [ДЕМО]. Ключ от рисунка: ' + (A.picKey() ? 'есть' : 'нет') + '.'; heard.textContent = 'Сейчас: ' + A.sound.report() + '.'; };
  const mails = () => { const m = Object.values((A.load() || {}).mail || {}); letters.replaceChildren(...(m.length ? m.map(x => h('pre', { text: x.text + '\n\n' + (x.ok === 2 ? 'У Тимы.' : x.ok ? 'Отправлено.' : 'Не отправлено.') })) : [h('p', { text: 'Пока ни одного.' })])); };
  document.body.append(h('style', { text: '.demo-tab{position:fixed;right:0;top:calc(env(safe-area-inset-top) + 64px);z-index:90;padding:14px 6px;writing-mode:vertical-rl;font:700 14px/1 "Courier New",monospace;color:#2a2420;background:#e8b64c;border:0}.demo-box{position:fixed;z-index:89;right:0;top:0;bottom:0;width:min(86vw,360px);overflow:auto;padding:calc(env(safe-area-inset-top) + 18px) 44px 40px 16px;background:#f7efdf;color:#2a2420;font:16px/1.35 "Courier New",monospace;box-shadow:-10px 0 30px rgba(5,11,25,.6)}.demo-box b{display:block;margin:16px 0 8px}.demo-box div{display:flex;flex-wrap:wrap;gap:8px}.demo-box button,.demo-box a{padding:11px 12px;font:16px/1.15 "Courier New",monospace;color:#2a2420;background:#fffaf0;border:1.5px solid #2a2420;text-decoration:none}.demo-box pre{white-space:pre-wrap;width:100%;padding:10px;background:#fffaf0;font:15px/1.35 "Courier New",monospace}' }), box, tab);
})();
