/* QuizWiz rejim emblemasi — original SVG ikonalar (yumshoq 3D + gloss).
   window.MODEART.icon(mode, size) -> SVG matni. Yo'q bo'lsa art.js webp'ga qaytadi. */
(function () {
  'use strict';

  const grad = (id, c1, c2) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>`;
  const rgrad = (id, c1, c2) => `<radialGradient id="${id}" cx="38%" cy="30%" r="75%"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></radialGradient>`;
  const shadow = `<ellipse cx="32" cy="57" rx="18" ry="4" fill="#000" opacity=".22"/>`;
  const gloss = `<ellipse cx="25" cy="20" rx="12" ry="7" fill="#fff" opacity=".4"/>`;
  const wrap = (id, inner) => `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><defs>${inner.defs || ''}</defs>${shadow}${inner.body}</svg>`;

  const M = {
    classic: () => wrap('classic', { defs: grad('cl', '#ffe066', '#f5a800'),
      body: `<path d="M36 6 L18 36 H30 L26 58 L46 26 H33 Z" fill="url(#cl)" stroke="#d98a00" stroke-width="1.5" stroke-linejoin="round"/><path d="M34 10 L22 33 h8" fill="none" stroke="#fff" stroke-width="2" opacity=".5" stroke-linecap="round"/>` }),
    gold: () => wrap('gold', { defs: rgrad('go', '#ffe27a', '#f2a900') + rgrad('go2', '#ffd24d', '#d98a00'),
      body: `<ellipse cx="32" cy="44" rx="20" ry="9" fill="url(#go2)"/><ellipse cx="32" cy="38" rx="20" ry="9" fill="url(#go2)"/><circle cx="32" cy="28" r="18" fill="url(#go)" stroke="#d98a00" stroke-width="1.5"/><path d="M32 19 l2.4 5 5.4.5 -4 3.6 1.2 5.3 -5-2.8 -5 2.8 1.2-5.3 -4-3.6 5.4-.5Z" fill="#fff8e0"/>${gloss}` }),
    crypto: () => wrap('crypto', { defs: grad('cr', '#7ae0ff', '#2b8fd6') + grad('cr2', '#b58bff', '#7b4cd6'),
      body: `<path d="M32 6 L54 19 V45 L32 58 L10 45 V19 Z" fill="url(#cr)" stroke="#1f6fb0" stroke-width="1.5" stroke-linejoin="round"/><path d="M27 22 h8 a6 6 0 0 1 0 12 h-8 Z M27 34 h9 a6 6 0 0 1 0 12 h-9 Z" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><path d="M31 16 v6 M35 16 v6 M31 46 v6 M35 46 v6" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>${gloss}` }),
    accuracy: () => wrap('accuracy', { defs: '',
      body: `<circle cx="32" cy="32" r="22" fill="#ff5d6c"/><circle cx="32" cy="32" r="15" fill="#fff"/><circle cx="32" cy="32" r="9" fill="#ff5d6c"/><circle cx="32" cy="32" r="3.5" fill="#fff"/><ellipse cx="25" cy="22" rx="8" ry="4" fill="#fff" opacity=".35"/>` }),
    team: () => wrap('team', { defs: rgrad('t1', '#8ad4ff', '#2f8fe0') + rgrad('t2', '#ffd36b', '#f2a000'),
      body: `<circle cx="23" cy="30" r="15" fill="url(#t1)"/><circle cx="41" cy="30" r="15" fill="url(#t2)" opacity=".95"/><path d="M32 18 a15 15 0 0 1 0 24 a15 15 0 0 1 0 -24Z" fill="#fff" opacity=".25"/>${gloss}` }),
    self: () => wrap('self', { defs: rgrad('sf', '#b7f5d8', '#3fae7a'),
      body: `<circle cx="32" cy="32" r="22" fill="url(#sf)" stroke="#2a8f62" stroke-width="1.5"/><path d="M32 16 l6 16 -6 16 -6-16Z" fill="#fff" opacity=".9"/><path d="M32 16 l6 16 -6 0Z" fill="#ff5d6c"/><circle cx="32" cy="32" r="3" fill="#2a8f62"/>${gloss}` }),
    race: () => wrap('race', { defs: '',
      body: `<rect x="16" y="10" width="3" height="46" rx="1.5" fill="#b8c2cc"/><path d="M20 12 h28 v20 h-28 Z" fill="#fff"/><g fill="#1f2a36"><rect x="20" y="12" width="7" height="5"/><rect x="34" y="12" width="7" height="5"/><rect x="27" y="17" width="7" height="5"/><rect x="41" y="17" width="7" height="5"/><rect x="20" y="22" width="7" height="5"/><rect x="34" y="22" width="7" height="5"/><rect x="27" y="27" width="7" height="5"/><rect x="41" y="27" width="7" height="5"/></g>` }),
    survival: () => wrap('survival', { defs: rgrad('sv', '#ff8a9a', '#e0313f'),
      body: `<path d="M32 54 C8 38 12 16 26 16 c4 0 6 2 6 2 s2-2 6-2 c14 0 18 22 -6 38Z" fill="url(#sv)"/><ellipse cx="24" cy="26" rx="6" ry="4" fill="#fff" opacity=".5"/>` }),
    boss: () => wrap('boss', { defs: rgrad('bs', '#86e86a', '#2f9a1c'),
      body: `<path d="M20 20 q-6 -12 2 -16 q4 8 2 14Z" fill="#2f9a1c"/><path d="M44 20 q6 -12 -2 -16 q-4 8 -2 14Z" fill="#2f9a1c"/><ellipse cx="32" cy="36" rx="20" ry="19" fill="url(#bs)"/><path d="M32 18 q10 -8 18 -2 q-6 -10 -18 -8Z" fill="#ffd34d"/><circle cx="25" cy="33" r="4.5" fill="#fff"/><circle cx="39" cy="33" r="4.5" fill="#fff"/><circle cx="25.6" cy="34" r="2.3" fill="#15202e"/><circle cx="39.6" cy="34" r="2.3" fill="#15202e"/><path d="M26 45 q6 4 12 0" stroke="#206312" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M24 42 l3 3 3-3 3 3 3-3" fill="none" stroke="#fff" stroke-width="1.6" opacity=".7"/>` }),
    map: () => wrap('map', { defs: grad('mp', '#ffd36b', '#f2a000'),
      body: `<path d="M12 18 L26 14 L40 18 L52 14 V46 L40 50 L26 46 L12 50 Z" fill="#8ad4a0" stroke="#3f9e6a" stroke-width="1.5" stroke-linejoin="round"/><path d="M26 14 V46 M40 18 V50" stroke="#3f9e6a" stroke-width="1.5" opacity=".6"/><path d="M38 20 a7 7 0 1 0 -14 0 c0 6 7 13 7 13 s7-7 7-13Z" fill="url(#mp)" stroke="#d98a00" stroke-width="1.2"/><circle cx="31" cy="20" r="3" fill="#fff"/>` }),
  };

  function icon(mode, size) {
    const fn = M[mode];
    if (!fn) return null;
    let s = fn();
    if (size) s = s.replace('<svg ', `<svg width="${size}" height="${size}" `);
    return s;
  }

  window.MODEART = { icon, has: (m) => !!M[m] };
})();
