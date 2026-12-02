/* Ipak yo'li xaritasi (sxematik): shaharlar, yo'llar, jamoalar uyi, poyga yo'li.
   Brauzerda window.SILKMAP, Node'da module.exports */
(function (root) {
  'use strict';
  const CITIES = [
    { id: 'nukus', x: 110, y: 120, uz: 'Nukus', ru: 'Нукус' },
    { id: 'xiva', x: 130, y: 300, uz: 'Xiva', ru: 'Хива' },
    { id: 'urganch', x: 245, y: 215, uz: 'Urganch', ru: 'Ургенч' },
    { id: 'buxoro', x: 390, y: 330, uz: 'Buxoro', ru: 'Бухара' },
    { id: 'navoiy', x: 490, y: 255, uz: 'Navoiy', ru: 'Навои' },
    { id: 'qarshi', x: 470, y: 440, uz: 'Qarshi', ru: 'Карши' },
    { id: 'shahrisabz', x: 590, y: 420, uz: 'Shahrisabz', ru: 'Шахрисабз' },
    { id: 'termiz', x: 600, y: 545, uz: 'Termiz', ru: 'Термез' },
    { id: 'samarqand', x: 600, y: 310, uz: 'Samarqand', ru: 'Самарканд' },
    { id: 'jizzax', x: 665, y: 225, uz: 'Jizzax', ru: 'Джизак' },
    { id: 'guliston', x: 755, y: 190, uz: 'Guliston', ru: 'Гулистан' },
    { id: 'toshkent', x: 790, y: 85, uz: 'Toshkent', ru: 'Ташкент' },
    { id: 'qoqon', x: 845, y: 270, uz: "Qo'qon", ru: 'Коканд' },
    { id: 'namangan', x: 905, y: 165, uz: 'Namangan', ru: 'Наманган' },
    { id: 'fargona', x: 905, y: 330, uz: "Farg'ona", ru: 'Фергана' },
    { id: 'andijon', x: 975, y: 235, uz: 'Andijon', ru: 'Андижан' },
  ];
  const ROADS = [
    ['nukus', 'urganch'], ['nukus', 'xiva'], ['xiva', 'urganch'], ['urganch', 'buxoro'], ['xiva', 'buxoro'],
    ['buxoro', 'navoiy'], ['buxoro', 'qarshi'], ['navoiy', 'samarqand'], ['navoiy', 'qarshi'],
    ['qarshi', 'shahrisabz'], ['qarshi', 'termiz'], ['shahrisabz', 'termiz'], ['shahrisabz', 'samarqand'],
    ['samarqand', 'jizzax'], ['jizzax', 'guliston'], ['guliston', 'toshkent'], ['guliston', 'qoqon'],
    ['toshkent', 'namangan'], ['qoqon', 'fargona'], ['qoqon', 'namangan'], ['namangan', 'andijon'], ['fargona', 'andijon'],
    ['navoiy', 'jizzax'],
  ];
  // Jamoalar uyi (0-jamoa, 1-jamoa, ...) — bir-biridan uzoq shaharlar
  const HOMES = ['nukus', 'andijon', 'termiz', 'toshkent', 'xiva', 'qarshi'];
  // Karvon poygasi: Xiva → Buxoro → Samarqand
  const RACE = [{ id: 'xiva', at: 0 }, { id: 'buxoro', at: 0.5 }, { id: 'samarqand', at: 1 }];

  const ADJ = {};
  CITIES.forEach((c) => { ADJ[c.id] = []; });
  ROADS.forEach(([a, b]) => { ADJ[a].push(b); ADJ[b].push(a); });

  const api = { CITIES, ROADS, HOMES, RACE, ADJ, W: 1060, H: 620 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SILKMAP = api;
})(this);
