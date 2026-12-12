/* Grafika: Microsoft Fluent Emoji 3D tasvirlari (MIT litsenziyasi, /img/3d/LICENSE-fluentui-emoji.txt)
   va Natural Earth asosidagi xarita. */
(function () {
  'use strict';

  const BASE = '/img/3d/';
  const BG = ['#ffe8cc', '#d3f9d8', '#d0ebff', '#ffdeeb', '#e5dbff', '#fff3bf', '#c5f6fa', '#e9ecef'];
  const ANIMALS = ['fox', 'owl', 'cat-face', 'bear', 'panda', 'rabbit-face', 'lion', 'frog', 'penguin', 'two-hump-camel', 'dog-face', 'hedgehog', 'tiger-face', 'koala', 'monkey-face', 'unicorn'];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // Bitta 3D tasvir
  function icon(slug, size = 32, cls = '') {
    // Avval o'zimizning stikerlar (stickers.js); yo'q bo'lsa — eski tasvir
    const own = typeof window !== 'undefined' && window.STICKERS && window.STICKERS.svg(slug, size, 'i3d ' + cls);
    if (own) return own;
    return `<img class="i3d ${cls}" src="${BASE}${slug}.webp" width="${size}" height="${size}" alt="" draggable="false" loading="lazy">`;
  }

  const AV_COUNT = (typeof window !== 'undefined' && window.BUDDIES) ? window.BUDDIES.COUNT : ANIMALS.length;
  function avatar(av, size = 48, extraClass = '') {
    const a = av && Number.isInteger(av.a) ? ((av.a % AV_COUNT) + AV_COUNT) % AV_COUNT : 0;
    const c = av && Number.isInteger(av.c) ? av.c % BG.length : 0;
    const inner = (typeof window !== 'undefined' && window.BUDDIES)
      ? window.BUDDIES.svg(a)
      : `<img src="${BASE}${ANIMALS[a % ANIMALS.length]}.webp" alt="" draggable="false">`;
    return `<span class="avatar ${extraClass}" style="width:${size}px;height:${size}px;background:radial-gradient(circle at 35% 30%, #fff 0, ${BG[c]} 55%, ${shade(BG[c])} 100%)">${inner}</span>`;
  }

  function shade(hex) {
    const n = parseInt(hex.slice(1), 16);
    const f = (v) => Math.max(0, Math.round(v * 0.82));
    return `rgb(${f(n >> 16)}, ${f((n >> 8) & 255)}, ${f(n & 255)})`;
  }

  const dragon = () => `<div class="dragon-art">${icon('dragon', 160)}<span class="dragon-shadow"></span></div>`;
  const camel = () => icon('two-hump-camel', 48, 'camel-img');
  const dome = () => icon('mosque', 30);
  const chest = (open = false) => `<div class="gift-art${open ? ' open' : ''}">${icon('wrapped-gift', 120)}${open ? icon('sparkles', 90, 'gift-burst') : ''}</div>`;

  const CARD_IMG = { double: 'gem-stone', fifty: 'scissors', bolt: 'high-voltage', shield: 'shield' };
  const cardIcon = (card, size = 34) => icon(CARD_IMG[card] || 'sparkles', size, 'card-i');

  const MODE_IMG = { classic: 'high-voltage', gold: 'coin', crypto: 'gem-stone', accuracy: 'bullseye', team: 'handshake', self: 'compass', exam: 'pencil', race: 'two-hump-camel', survival: 'red-heart', boss: 'dragon', map: 'world-map' };
  const modeIcon = (m, size = 44) => {
    // Avval o'zimizning stiker (daftar uslubi), keyin eski emblem
    if (typeof window !== 'undefined' && window.STICKERS && MODE_IMG[m] && window.STICKERS.has(MODE_IMG[m])) return icon(MODE_IMG[m], size);
    return (typeof window !== 'undefined' && window.MODEART && window.MODEART.has(m)) ? window.MODEART.icon(m, size) : icon(MODE_IMG[m] || 'star', size);
  };
  const medal = (n, size = 56) => icon(['1st-place-medal', '2nd-place-medal', '3rd-place-medal'][n - 1] || 'party-popper', size);

  function hearts(n, total = 3, size = 22) {
    let s = '';
    for (let i = 0; i < total; i++) s += icon(i < n ? 'red-heart' : 'broken-heart', size, i < n ? 'heart' : 'heart lost');
    return `<span class="hearts3d">${s}</span>`;
  }

  // Zich joylashgan shaharlar uchun yorliq joyi: dx, dy, tekislash
  const LABEL = {
    namangan: [0, -26, 'middle'], andijon: [8, 38, 'middle'], qoqon: [-22, 6, 'end'], fargona: [-12, 34, 'end'],
    toshkent: [0, -24, 'middle'], qarshi: [-20, 6, 'end'], shahrisabz: [20, 6, 'start'], termiz: [22, 6, 'start'],
    samarqand: [-20, 6, 'end'], guliston: [18, 22, 'start'], jizzax: [0, -22, 'middle'], navoiy: [18, -12, 'start'],
  };

  // Ipak yo'li xaritasi. owners: {city: team|null}; highlight: yangi egallangan shaharlar
  function silkMap(owners, teamColors, { highlight = new Set(), lang = 'uz' } = {}) {
    const S = window.SILKMAP;
    const city = (id) => S.CITIES.find((c) => c.id === id);
    const nb = ['kz', 'tm', 'tj', 'kg', 'af'].map((k) => `<path d="${S.SHAPES[k]}"/>`).join('');
    const roads = S.ROADS.map(([a, b]) => { const p = city(a); const q = city(b); return `<line x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}"/>`; }).join('');
    const nodes = S.CITIES.map((c) => {
      const t = owners ? owners[c.id] : null;
      const owned = t !== null && t !== undefined;
      const col = owned ? teamColors[t % teamColors.length] : '#ffffff';
      const homeIdx = S.HOMES.indexOf(c.id);
      const isHome = owners && homeIdx >= 0 && owners[c.id] === homeIdx;
      const r = isHome ? 19 : 14;
      return `<g class="city${highlight.has(c.id) ? ' captured' : ''}${owned ? ' owned' : ''}" transform="translate(${c.x} ${c.y})">
        <circle r="${r + 6}" fill="${col}" opacity=".25" class="halo"/>
        <circle r="${r}" fill="${col}" stroke="#fff" stroke-width="3.5" filter="url(#ds)"/>
        ${isHome ? `<image href="${BASE}crown.webp" x="-13" y="-14" width="26" height="26"/>` : ''}
        <text x="${(LABEL[c.id] || [0])[0]}" y="${LABEL[c.id] ? LABEL[c.id][1] : r + 20}" text-anchor="${LABEL[c.id] ? LABEL[c.id][2] : 'middle'}">${esc(lang === 'ru' ? c.ru : c.uz)}</text></g>`;
    }).join('');
    const VH = S.H + 30;
    return `<svg class="silk-map" viewBox="0 0 ${S.W} ${VH}" role="img">
      <defs>
        <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e7f1f3"/><stop offset="1" stop-color="#d7e7ea"/></linearGradient>
        <linearGradient id="uzfill" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbe7c2"/><stop offset=".6" stop-color="#f2cf8f"/><stop offset="1" stop-color="#e3b26a"/></linearGradient>
        <filter id="ds" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#000" flood-opacity=".35"/></filter>
        <filter id="uzsh" x="-10%" y="-10%" width="120%" height="120%"><feDropShadow dx="0" dy="6" stdDeviation="8" flood-color="#5c3b00" flood-opacity=".35"/></filter>
      </defs>
      <rect width="${S.W}" height="${VH}" fill="url(#sea)"/>
      <g class="neighbors" fill="#eef1ec" stroke="#c9d1c8" stroke-width="1.5">${nb}</g>
      <path d="${S.SHAPES.uz}" fill="url(#uzfill)" stroke="#b07a32" stroke-width="2.5" stroke-linejoin="round" filter="url(#uzsh)"/>
      <g class="roads" stroke="#8c5a24" stroke-width="3.5" stroke-dasharray="1 9" stroke-linecap="round" opacity=".75">${roads}</g>
      ${nodes}</svg>`;
  }

  window.ART = {
    avatar, icon, dragon, camel, dome, chest, silkMap, cardIcon, modeIcon, medal, hearts,
    AVATAR_BG: BG, AVATAR_COUNT: AV_COUNT,
  };
})();
