/* Quizaru stikerlari — o'zimiz chizgan SVG ikonkalar (qog'oz-stiker uslubi).
   Har bir stiker: rangli tekis shakllar + ko'k ruchka konturi + oq qirqma chet + qattiq soya.
   STICKERS.svg(slug, size) — topilmasa null qaytaradi (art.js eski tasvirga qaytadi).
   STICKERS.zaru(size, mood) — maskot: qog'oz samolyotcha Zaru. */
(function () {
  'use strict';

  const INK = '#22325e';
  const C = {
    orange: '#ff8a3d', mint: '#3cc48a', pink: '#ff6fa5', sky: '#4d8bff', sun: '#ffc83d',
    lilac: '#a77bff', red: '#ff5a4f', paper: '#ffffff', cream: '#fff4d6', teal: '#2bb7b3', brown: '#c9864a', grey: '#cfd6e4',
  };
  const ln = `stroke="${INK}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"`;

  // Shakllar 64×64 maydonda. Har biri faqat ichki chizma (kontur va ranglar bilan).
  const D = {
    'light-bulb': `<path d="M32 8c-10 0-17 7.5-17 16.5 0 6.4 3.4 10.2 6.2 13.2 2 2.2 3 4.3 3 7.3h15.6c0-3 1-5.1 3-7.3 2.8-3 6.2-6.8 6.2-13.2C49 15.5 42 8 32 8z" fill="${C.sun}" ${ln}/>
      <path d="M25 45h14v5c0 3-3 6-7 6s-7-3-7-6z" fill="${C.grey}" ${ln}/><path d="M25.5 50h13" ${ln}/>
      <path d="M25 26l5 5 9-10" fill="none" ${ln} stroke-width="3.4"/><path d="M21 19c1.5-3.5 4-5.5 7-6.3" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/>`,
    sparkles: `<path d="M26 8l4.2 13.8L44 26l-13.8 4.2L26 44l-4.2-13.8L8 26l13.8-4.2z" fill="${C.sun}" ${ln}/>
      <path d="M46 36l2.4 7.6L56 46l-7.6 2.4L46 56l-2.4-7.6L36 46l7.6-2.4z" fill="${C.pink}" ${ln}/>
      <path d="M48 8l1.6 4.4L54 14l-4.4 1.6L48 20l-1.6-4.4L42 14l4.4-1.6z" fill="${C.sky}" ${ln}/>`,
    star: `<path d="M32 7l7.6 15.4 17 2.5-12.3 12 2.9 16.9L32 45.8l-15.2 8 2.9-16.9-12.3-12 17-2.5z" fill="${C.sun}" ${ln}/><circle cx="26.5" cy="31" r="2" fill="${INK}"/><circle cx="37.5" cy="31" r="2" fill="${INK}"/><path d="M28.5 37c2 1.8 5 1.8 7 0" fill="none" ${ln}/>`,
    'glowing-star': `<path d="M32 9l7 14.2 15.6 2.3-11.3 11 2.7 15.6L32 44.7l-14 7.4 2.7-15.6-11.3-11L25 23.2z" fill="${C.sun}" ${ln}/><path d="M6 10l4 4M58 10l-4 4M32 58v-5" ${ln}/>`,
    'gem-stone': `<path d="M18 12h28l12 14-26 28L6 26z" fill="${C.sky}" ${ln}/><path d="M6 26h52M18 12l8 14 6 28 6-28 8-14M26 26l6-14 6 14" fill="none" ${ln}/><path d="M14 22l4-5" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`,
    scissors: `<circle cx="18" cy="46" r="8" fill="${C.pink}" ${ln}/><circle cx="18" cy="46" r="3" fill="#fff" ${ln} stroke-width="2"/><circle cx="46" cy="46" r="8" fill="${C.pink}" ${ln}/><circle cx="46" cy="46" r="3" fill="#fff" ${ln} stroke-width="2"/><path d="M23 40L44 8M41 40L20 8" fill="none" ${ln} stroke-width="4"/><path d="M23 40L44 8M41 40L20 8" fill="none" stroke="${C.grey}" stroke-width="1.4" stroke-linecap="round"/>`,
    'high-voltage': `<path d="M36 6L14 36h14l-4 22 26-32H36z" fill="${C.sun}" ${ln}/><path d="M34 12l-6 13" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/>`,
    shield: `<path d="M32 6l22 8v14c0 14-9 24-22 30C19 52 10 42 10 28V14z" fill="${C.sky}" ${ln}/><path d="M32 6v52" ${ln}/><path d="M32 12l16 6v10c0 10-6 18-16 23z" fill="#7aa9ff"/><path d="M24 30l6 6 11-12" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`,
    'wrapped-gift': `<rect x="10" y="26" width="44" height="30" rx="3" fill="${C.pink}" ${ln}/><rect x="7" y="18" width="50" height="10" rx="3" fill="${C.red}" ${ln}/><path d="M32 18v38" stroke="${C.sun}" stroke-width="7"/><path d="M28.5 18v38M35.5 18v38" ${ln}/><path d="M32 18c-4-10-16-10-14-3 1 4 8 4 14 3zM32 18c4-10 16-10 14-3-1 4-8 4-14 3z" fill="${C.sun}" ${ln}/>`,
    'musical-notes': `<path d="M24 46V14l26-6v32" fill="none" ${ln} stroke-width="3.4"/><path d="M24 20l26-6" ${ln} stroke-width="5"/><ellipse cx="18" cy="47" rx="7.5" ry="6" fill="${C.lilac}" ${ln}/><ellipse cx="44" cy="41" rx="7.5" ry="6" fill="${C.lilac}" ${ln}/>`,
    'party-popper': `<path d="M10 56l12-34 20 20z" fill="${C.sun}" ${ln}/><path d="M15 42l6 6M19 31l12 12" ${ln}/><path d="M34 18c2-6 8-6 10-2M44 28c6-3 9 1 8 6M40 10l2-4M52 20l4-2M30 26c3-1 4 1 4 3" fill="none" ${ln}/><circle cx="50" cy="10" r="3" fill="${C.pink}" ${ln} stroke-width="2"/><circle cx="56" cy="30" r="2.5" fill="${C.sky}" ${ln} stroke-width="2"/><rect x="24" y="8" width="5" height="5" rx="1" fill="${C.mint}" ${ln} stroke-width="2" transform="rotate(20 26 10)"/>`,
    'game-die': `<rect x="10" y="10" width="44" height="44" rx="10" fill="${C.paper}" ${ln}/><circle cx="22" cy="22" r="4" fill="${C.red}"/><circle cx="42" cy="22" r="4" fill="${INK}"/><circle cx="32" cy="32" r="4" fill="${INK}"/><circle cx="22" cy="42" r="4" fill="${INK}"/><circle cx="42" cy="42" r="4" fill="${C.red}"/>`,
    'artist-palette': `<path d="M32 8C17 8 7 18 7 31c0 12 10 23 22 23 5 0 6-3 5-6-1-4 1-7 5-7h7c7 0 11-4 11-10C57 17 46 8 32 8z" fill="${C.cream}" ${ln}/><circle cx="20" cy="27" r="4.5" fill="${C.red}" ${ln} stroke-width="2"/><circle cx="28" cy="17" r="4.5" fill="${C.sun}" ${ln} stroke-width="2"/><circle cx="40" cy="17" r="4.5" fill="${C.mint}" ${ln} stroke-width="2"/><circle cx="48" cy="27" r="4.5" fill="${C.sky}" ${ln} stroke-width="2"/><circle cx="20" cy="40" r="4.5" fill="${C.lilac}" ${ln} stroke-width="2"/>`,
    rocket: `<path d="M32 6c10 6 14 18 12 32H20C18 24 22 12 32 6z" fill="${C.paper}" ${ln}/><circle cx="32" cy="24" r="6" fill="${C.sky}" ${ln}/><path d="M20 32l-8 10v6l10-4zM44 32l8 10v6l-10-4z" fill="${C.red}" ${ln}/><path d="M24 38h16l-3 8H27z" fill="${C.grey}" ${ln}/><path d="M28 47c0 5 4 9 4 11 0-2 4-6 4-11z" fill="${C.orange}" ${ln}/>`,
    trophy: `<path d="M20 8h24v14c0 9-5 15-12 15S20 31 20 22z" fill="${C.sun}" ${ln}/><path d="M20 12h-8c0 9 4 14 10 15M44 12h8c0 9-4 14-10 15" fill="none" ${ln}/><path d="M29 37h6v8h-6z" fill="${C.sun}" ${ln}/><rect x="18" y="45" width="28" height="11" rx="2" fill="${C.brown}" ${ln}/><path d="M27 50h10" stroke="${C.sun}" stroke-width="3" stroke-linecap="round"/><path d="M26 13v9" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/>`,
    '1st-place-medal': `<path d="M18 6h10l6 16H24zM46 6H36l-6 16h10z" fill="${C.sky}" ${ln}/><circle cx="32" cy="40" r="16" fill="${C.sun}" ${ln}/><circle cx="32" cy="40" r="11" fill="none" ${ln} stroke-width="2"/><path d="M29 35l4-3v16" fill="none" ${ln} stroke-width="3.2"/>`,
    '2nd-place-medal': `<path d="M18 6h10l6 16H24zM46 6H36l-6 16h10z" fill="${C.pink}" ${ln}/><circle cx="32" cy="40" r="16" fill="${C.grey}" ${ln}/><circle cx="32" cy="40" r="11" fill="none" ${ln} stroke-width="2"/><path d="M27 35c1-3 9-3 9 1 0 4-9 7-9 12h10" fill="none" ${ln} stroke-width="3"/>`,
    '3rd-place-medal': `<path d="M18 6h10l6 16H24zM46 6H36l-6 16h10z" fill="${C.mint}" ${ln}/><circle cx="32" cy="40" r="16" fill="${C.brown}" ${ln}/><circle cx="32" cy="40" r="11" fill="none" ${ln} stroke-width="2"/><path d="M27 34h9l-5 6c4 0 6 2 6 4s-3 5-6 4-4-2-4-3" fill="none" ${ln} stroke-width="3"/>`,
    'red-heart': `<path d="M32 55C12 42 6 32 6 23 6 15 12 9 20 9c5 0 9 3 12 7 3-4 7-7 12-7 8 0 14 6 14 14 0 9-6 19-26 32z" fill="${C.red}" ${ln}/><path d="M15 20c1-4 4-6 7-6" stroke="#fff" stroke-width="3.2" stroke-linecap="round" opacity=".85"/>`,
    bullseye: `<circle cx="30" cy="34" r="22" fill="${C.paper}" ${ln}/><circle cx="30" cy="34" r="15" fill="${C.red}" ${ln}/><circle cx="30" cy="34" r="8" fill="${C.paper}" ${ln}/><circle cx="30" cy="34" r="3" fill="${C.red}"/><path d="M30 34L54 10" ${ln} stroke-width="3.4"/><path d="M50 8l6 6-4 1-3-3z" fill="${C.sun}" ${ln}/>`,
    handshake: `<path d="M4 26l12-8 10 4 6-4 10 2 18 8-6 14-10 6-14 2-12-6-10-6z" fill="${C.orange}" ${ln}/><path d="M26 22l-6 10c3 3 7 2 9-1l5-6 12 10M30 44l-6-5M36 48l-6-5M42 46l-6-5" fill="none" ${ln}/>`,
    compass: `<circle cx="32" cy="32" r="24" fill="${C.paper}" ${ln}/><circle cx="32" cy="32" r="19" fill="none" ${ln} stroke-width="2" stroke-dasharray="2 5"/><path d="M32 14l6 18-6 18-6-18z" fill="${C.red}" ${ln}/><path d="M32 32l6 0-6 18-6-18z" fill="${C.grey}"/><circle cx="32" cy="32" r="3" fill="${INK}"/>`,
    'world-map': `<path d="M6 14l16-6 20 6 16-6v42l-16 6-20-6-16 6z" fill="${C.cream}" ${ln}/><path d="M22 8v42M42 14v42" ${ln} stroke-width="2"/><path d="M10 22c4-2 8 0 9 3s-2 6-6 6M28 20c5 0 9 3 8 8-1 4-6 3-7 8M46 30c4-1 7 2 6 6" fill="none" stroke="${C.mint}" stroke-width="4" stroke-linecap="round"/><path d="M48 40l3 3m0-3l-3 3" ${ln} stroke="${C.red}"/>`,
    coin: `<ellipse cx="32" cy="34" rx="22" ry="20" fill="${C.sun}" ${ln}/><ellipse cx="32" cy="34" rx="15" ry="13.5" fill="none" ${ln} stroke-width="2"/><path d="M32 24l3 6.5 7 .8-5.2 4.8 1.4 7L32 39.6l-6.2 3.5 1.4-7L22 31.3l7-.8z" fill="#fff" ${ln} stroke-width="2"/>`,
    'money-bag': `<path d="M24 14h16l-4 8c10 4 16 12 16 22 0 8-8 12-20 12S12 52 12 44c0-10 6-18 16-22z" fill="${C.sun}" ${ln}/><path d="M24 14c-2-6 18-6 16 0" fill="${C.brown}" ${ln}/><path d="M28 34c0-4 9-4 9 0 0 4-9 3-9 7s9 4 9 0M32 30v16" fill="none" ${ln} stroke-width="2.6"/>`,
    crown: `<path d="M8 22l12 10 12-18 12 18 12-10-6 30H14z" fill="${C.sun}" ${ln}/><path d="M14 46h36" ${ln}/><circle cx="32" cy="38" r="4" fill="${C.red}" ${ln} stroke-width="2"/><circle cx="8" cy="20" r="3" fill="${C.pink}" ${ln} stroke-width="2"/><circle cx="56" cy="20" r="3" fill="${C.pink}" ${ln} stroke-width="2"/><circle cx="32" cy="12" r="3" fill="${C.pink}" ${ln} stroke-width="2"/>`,
    'check-mark-button': `<rect x="8" y="8" width="48" height="48" rx="12" fill="${C.mint}" ${ln}/><path d="M18 33l9 9 19-20" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`,
    'cross-mark': `<path d="M14 18l4-4 14 14 14-14 4 4-14 14 14 14-4 4-14-14-14 14-4-4 14-14z" fill="${C.red}" ${ln}/>`,
    'hourglass-done': `<path d="M16 6h32M16 58h32" ${ln} stroke-width="4"/><path d="M20 8h24c0 12-12 16-12 24 0 8 12 12 12 24H20c0-12 12-16 12-24 0-8-12-12-12-24z" fill="${C.paper}" ${ln}/><path d="M24 54c2-6 6-8 8-8s6 2 8 8z" fill="${C.sun}"/><path d="M26 16h12c-2 4-6 6-6 8-0-2-4-4-6-8z" fill="${C.sun}"/>`,
    'timer-clock': `<circle cx="32" cy="36" r="20" fill="${C.paper}" ${ln}/><path d="M28 8h8M32 8v8M48 16l4-4" ${ln}/><path d="M32 36V24M32 36l8 6" ${ln} stroke-width="3.2"/><path d="M32 16a20 20 0 0 1 20 20H32z" fill="${C.sky}" opacity=".35"/>`,
    fire: `<path d="M32 58c-12 0-20-8-20-19 0-10 8-15 10-24 4 4 5 8 5 12 4-6 6-14 4-21 12 7 21 19 21 33 0 11-8 19-20 19z" fill="${C.orange}" ${ln}/><path d="M32 58c-6 0-10-4-10-9 0-6 5-8 6-13 4 4 6 7 6 10 2-2 3-4 3-6 3 3 5 6 5 9 0 5-4 9-10 9z" fill="${C.sun}" ${ln} stroke-width="2"/>`,
    skull: `<path d="M32 8C19 8 10 17 10 29c0 7 3 12 8 15v8h28v-8c5-3 8-8 8-15C54 17 45 8 32 8z" fill="${C.paper}" ${ln}/><circle cx="23" cy="30" r="6" fill="${INK}"/><circle cx="41" cy="30" r="6" fill="${INK}"/><path d="M30 40l2-4 2 4z" fill="${INK}"/><path d="M26 52v-6M32 52v-6M38 52v-6" ${ln} stroke-width="2"/>`,
    owl: `<path d="M14 18c0-8 6-12 18-12s18 4 18 12v22c0 10-8 18-18 18S14 50 14 40z" fill="${C.brown}" ${ln}/><circle cx="24" cy="24" r="8" fill="#fff" ${ln}/><circle cx="40" cy="24" r="8" fill="#fff" ${ln}/><circle cx="25" cy="25" r="3.4" fill="${INK}"/><circle cx="39" cy="25" r="3.4" fill="${INK}"/><path d="M29 32l3 4 3-4z" fill="${C.sun}" ${ln} stroke-width="2"/><path d="M22 44c3 2 6 2 10 0 4 2 7 2 10 0" fill="none" ${ln} stroke-width="2"/>`,
    mosque: `<path d="M14 58V34c0-8 8-12 18-18 10 6 18 10 18 18v24z" fill="${C.teal}" ${ln}/><path d="M32 16V8" ${ln}/><path d="M29 8a3 3 0 1 0 6 0" fill="none" ${ln} stroke-width="2"/><path d="M26 58V46a6 6 0 0 1 12 0v12" fill="${C.sun}" ${ln}/><path d="M6 58V30h6v28M52 58V30h6v28" fill="${C.cream}" ${ln}/><path d="M14 40h36" ${ln} stroke-width="2" stroke-dasharray="3 4"/>`,
    dragon: `<path d="M10 44c4-14 14-22 28-22 6 0 10-4 10-10l8 6c-2 6-6 10-10 12 6 4 8 10 6 16-4 8-14 10-24 8-6-1-12-4-18-10z" fill="${C.mint}" ${ln}/><path d="M22 32l-4-8 8 4M32 26l0-8 6 7" fill="${C.sun}" ${ln} stroke-width="2"/><circle cx="46" cy="30" r="3" fill="#fff" ${ln} stroke-width="2"/><circle cx="46.5" cy="30.5" r="1.3" fill="${INK}"/><path d="M52 40c2 1 4 0 5-2" fill="none" ${ln} stroke-width="2"/><path d="M18 46c6 4 14 6 22 4" fill="none" stroke="${C.sun}" stroke-width="4" stroke-linecap="round"/><path d="M56 18l4-2M56 22h5" ${ln} stroke="${C.orange}"/>`,
    'two-hump-camel': `<path d="M8 40c2-8 6-10 10-10 2-8 6-12 10-12s6 6 8 10c2-6 6-10 10-10s6 6 6 12c2-2 5-3 6-1l1 6h-5c0 6-4 10-8 10v10h-5v-9H23v9h-5V44c-5-1-9-2-10-4z" fill="${C.brown}" ${ln}/><circle cx="55" cy="35" r="1.6" fill="${INK}"/>`,
    snowflake: `<path d="M32 6v52M9.5 19l45 26M9.5 45l45-26" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M32 6v52M9.5 19l45 26M9.5 45l45-26" stroke="${C.sky}" stroke-width="3.4" stroke-linecap="round"/><path d="M26 10l6 5 6-5M26 54l6-5 6 5M10 27l8 2-2-8M54 37l-8-2 2 8M10 37l8-2-2 8M54 27l-8 2 2-8" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="32" cy="32" r="5" fill="#fff" ${ln}/>`,
    bell: `<path d="M32 8c-10 0-16 8-16 18v10l-6 8h44l-6-8V26c0-10-6-18-16-18z" fill="${C.sun}" ${ln}/><circle cx="32" cy="50" r="5" fill="${C.orange}" ${ln}/><path d="M22 22c1-4 4-7 7-8" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".85"/>`,
    'crossed-swords': `<path d="M10 10l30 30M54 10L24 40" stroke="${INK}" stroke-width="7.5" stroke-linecap="round"/><path d="M10 10l30 30M54 10L24 40" stroke="${C.grey}" stroke-width="3.6" stroke-linecap="round"/><path d="M35 46l11-11M29 46L18 35" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M42 42l11 11M22 42L11 53" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><path d="M42 42l11 11M22 42L11 53" stroke="${C.brown}" stroke-width="4" stroke-linecap="round"/>`,
    'pencil': `<path d="M12 52l4-14 30-30 10 10-30 30z" fill="${C.sun}" ${ln}/><path d="M12 52l4-14 10 10z" fill="${C.cream}" ${ln}/><path d="M12 52l2-6 4 4z" fill="${INK}"/><path d="M42 12l10 10" ${ln}/><path d="M46 8l10 10 2-2c2-2 2-5 0-7l-3-3c-2-2-5-2-7 0z" fill="${C.pink}" ${ln}/>`,
    'paper-plane': `<path d="M6 30L58 8 42 56 30 38z" fill="#fff" ${ln}/><path d="M30 38L58 8M30 38l-4 14 10-8" fill="none" ${ln}/><path d="M26 52l4-14" fill="none" ${ln}/>`,
  };
  // Muqobil nomlar (boshqa slug'lar ham shu stikerlarga tushsin)
  const ALIAS = { 'sparkler': 'sparkles', 'fireworks': 'sparkles', 'confetti-ball': 'party-popper', 'balloon': 'party-popper', 'collision': 'high-voltage', 'broken-heart': 'red-heart', 'mantelpiece-clock': 'timer-clock', 'eyes': 'owl', 'classical-building': 'mosque', 'desert': 'two-hump-camel', 'clinking-glasses': 'party-popper' };

  function svg(slug, size = 32, cls = '') {
    const key = D[slug] ? slug : ALIAS[slug];
    if (!key) return null;
    const art = D[key];
    return `<svg class="stk ${cls}" width="${size}" height="${size}" viewBox="-4 -4 72 72" aria-hidden="true" focusable="false">` +
      `<g class="stk-cut" fill="#fff" stroke="#fff" stroke-width="9" stroke-linejoin="round">${art.replace(/fill="[^"]*"/g, 'fill="#fff"').replace(/stroke="[^"]*"/g, 'stroke="#fff"').replace(/stroke-width="[^"]*"/g, '')}</g>` +
      `<g>${art}</g></svg>`;
  }

  // Zaru — qog'oz samolyotcha maskot. mood: 'hi' | 'happy' | 'think' | 'wow'
  function zaru(size = 120, mood = 'hi') {
    const eyes = {
      hi: `<circle cx="44" cy="40" r="3.2" fill="${INK}"/><circle cx="56" cy="37" r="3.2" fill="${INK}"/>`,
      happy: `<path d="M40.5 41c1.5-3 5-3 6.5 0M52.5 38c1.5-3 5-3 6.5 0" fill="none" ${ln}/>`,
      think: `<circle cx="45" cy="39" r="3" fill="${INK}"/><path d="M53 37.5h6" ${ln}/>`,
      wow: `<circle cx="44" cy="40" r="4" fill="#fff" ${ln} stroke-width="2"/><circle cx="56" cy="37" r="4" fill="#fff" ${ln} stroke-width="2"/><circle cx="44" cy="40" r="1.8" fill="${INK}"/><circle cx="56" cy="37" r="1.8" fill="${INK}"/>`,
    }[mood] || '';
    const mouth = { hi: `<path d="M47 47c2.5 2 6 1.5 8-1" fill="none" ${ln}/>`, happy: `<path d="M46 46c3 4 9 3 11-2z" fill="${C.red}" ${ln} stroke-width="2"/>`, think: `<path d="M48 48h6" ${ln}/>`, wow: `<ellipse cx="51" cy="48" rx="2.6" ry="3.2" fill="${INK}"/>` }[mood] || '';
    return `<svg class="zaru zaru-${mood}" width="${size}" height="${size * 0.8}" viewBox="0 0 120 96" aria-hidden="true" focusable="false">
      <path d="M8 60c10-6 20-8 30-6" fill="none" stroke="${INK}" stroke-width="2.2" stroke-dasharray="4 6" stroke-linecap="round" opacity=".55"/>
      <g class="zaru-body">
        <path d="M30 52L112 14 86 84 66 62z" fill="#fff" stroke="#fff" stroke-width="10" stroke-linejoin="round"/>
        <path d="M30 52L112 14 86 84 66 62z" fill="#ffffff" ${ln}/>
        <path d="M66 62L112 14 58 70z" fill="#dfe9fb" ${ln}/>
        <path d="M58 70l8-8 4 18z" fill="#c4d6f6" ${ln}/>
        <path d="M34 50l9-4" stroke="${C.red}" stroke-width="3" stroke-linecap="round"/>
        <g transform="translate(14 4)">${eyes}${mouth}<ellipse cx="38" cy="46" rx="3.5" ry="2" fill="${C.pink}" opacity=".6"/><ellipse cx="60" cy="42" rx="3.5" ry="2" fill="${C.pink}" opacity=".6"/></g>
      </g></svg>`;
  }

  window.STICKERS = { svg, zaru, has: (s) => !!(D[s] || ALIAS[s]), list: Object.keys(D) };
})();
