// Все настройки сайта в одном месте
window.CONFIG = {
  order: ['red', 'blue', 'white', 'yellow', 'green', 'purple', 'pink'], // порядок выпадения, восьмым идёт джекпот
  start: '2027-01-01T10:00:00+03:00', // 10:00 по Минску
  spinsPerDay: 1,                     // 0 = крутить сколько хочет
  choiceHours: 24,                    // сколько можно думать над купоном, считая от джекпота
  // Почта Тиме: сайт запечатывает письмо открытым ключом и кладёт сразу на три открытых сервера ntfy,
  // бот на ноутбуке забирает, убирает повторы и пишет в Telegram. Прочитать письмо этим ключом нельзя.
  post: ['https://ntfy.adminforge.de/', 'https://ntfy.envs.net/', 'https://ntfy.hostux.net/'],
  topic: 'santa-6e483f9951ded53e22d3d935',
  pub: 'BDykDGmbr8Non11cuJ8qSAok6a7MXoZP2IH5C/mgoA1ld/7ZgaEbLFg98AIu8JHfT2nM/QPcVrPcrn5tJLhNPJc=',
};
