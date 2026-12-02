/* O'zimiz chizgan grafika: hayvon avatarlari, ajdarho, tuya, xarita, sandiq, kartalar */
(function () {
  'use strict';

  const BG = ['#ffd8a8', '#b2f2bb', '#a5d8ff', '#fcc2d7', '#d0bfff', '#ffec99', '#99e9f2', '#e9ecef'];
  const eyes = (y = 46, dx = 13, r = 5) => `<circle cx="${50 - dx}" cy="${y}" r="${r}" fill="#1b1b1b"/><circle cx="${50 + dx}" cy="${y}" r="${r}" fill="#1b1b1b"/><circle cx="${50 - dx + 1.6}" cy="${y - 1.8}" r="${r * 0.35}" fill="#fff"/><circle cx="${50 + dx + 1.6}" cy="${y - 1.8}" r="${r * 0.35}" fill="#fff"/>`;
  const smile = (y = 62, w = 7) => `<path d="M${50 - w} ${y} Q50 ${y + 6} ${50 + w} ${y}" stroke="#1b1b1b" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
  const cheeks = (y = 58) => `<circle cx="30" cy="${y}" r="5" fill="#ff8fa3" opacity=".55"/><circle cx="70" cy="${y}" r="5" fill="#ff8fa3" opacity=".55"/>`;

  // Har bir hayvon: 100×100 ichida
  const ANIMALS = [
    // 0 tulki
    () => `<path d="M18 22 L36 40 L24 50Z M82 22 L64 40 L76 50Z" fill="#e8590c"/><path d="M22 28 L32 40 L26 45Z M78 28 L68 40 L74 45Z" fill="#fff4e6"/>
      <path d="M20 44 Q50 24 80 44 Q78 72 50 84 Q22 72 20 44Z" fill="#f76707"/><path d="M33 60 Q50 54 67 60 Q60 80 50 84 Q40 80 33 60Z" fill="#fff4e6"/>${eyes(50, 14, 4.5)}<ellipse cx="50" cy="67" rx="5" ry="3.6" fill="#1b1b1b"/>`,
    // 1 boyqush
    () => `<path d="M22 22 L34 34 L24 40Z M78 22 L66 34 L76 40Z" fill="#8d5524"/><ellipse cx="50" cy="56" rx="31" ry="32" fill="#a0673a"/><ellipse cx="50" cy="66" rx="18" ry="18" fill="#e3c39d"/>
      <circle cx="37" cy="46" r="12" fill="#fff"/><circle cx="63" cy="46" r="12" fill="#fff"/>${eyes(46, 13, 6)}<path d="M45 55 L55 55 L50 63Z" fill="#f59f00"/>`,
    // 2 mushuk
    () => `<path d="M20 20 L38 36 L22 46Z M80 20 L62 36 L78 46Z" fill="#868e96"/><path d="M24 27 L33 36 L25 41Z M76 27 L67 36 L75 41Z" fill="#ffc9c9"/>
      <circle cx="50" cy="55" r="30" fill="#adb5bd"/><path d="M42 30 L46 40 M50 28 L50 39 M58 30 L54 40" stroke="#868e96" stroke-width="3" stroke-linecap="round"/>${eyes(52, 12, 4.5)}<path d="M47 61 L53 61 L50 64.5Z" fill="#f06595"/>
      <path d="M50 64.5 Q46 70 42 67 M50 64.5 Q54 70 58 67" stroke="#1b1b1b" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M22 60 L36 62 M22 67 L36 65 M78 60 L64 62 M78 67 L64 65" stroke="#495057" stroke-width="1.6"/>`,
    // 3 ayiq
    () => `<circle cx="26" cy="28" r="11" fill="#7c4a26"/><circle cx="74" cy="28" r="11" fill="#7c4a26"/><circle cx="26" cy="28" r="5" fill="#c08457"/><circle cx="74" cy="28" r="5" fill="#c08457"/>
      <circle cx="50" cy="54" r="31" fill="#8f5530"/><ellipse cx="50" cy="65" rx="14" ry="11" fill="#d9a77a"/>${eyes(48, 13, 4.5)}<ellipse cx="50" cy="61" rx="5.5" ry="4" fill="#1b1b1b"/>${smile(68, 5)}`,
    // 4 panda
    () => `<circle cx="25" cy="27" r="11" fill="#212529"/><circle cx="75" cy="27" r="11" fill="#212529"/><circle cx="50" cy="54" r="31" fill="#f8f9fa"/>
      <ellipse cx="37" cy="49" rx="9" ry="11" transform="rotate(-20 37 49)" fill="#212529"/><ellipse cx="63" cy="49" rx="9" ry="11" transform="rotate(20 63 49)" fill="#212529"/>
      <circle cx="38" cy="49" r="3.6" fill="#fff"/><circle cx="62" cy="49" r="3.6" fill="#fff"/><ellipse cx="50" cy="62" rx="5" ry="3.5" fill="#212529"/>${smile(68, 5)}`,
    // 5 quyon
    () => `<ellipse cx="36" cy="22" rx="8" ry="20" fill="#f1f3f5"/><ellipse cx="64" cy="22" rx="8" ry="20" fill="#f1f3f5"/><ellipse cx="36" cy="22" rx="4" ry="14" fill="#ffc9c9"/><ellipse cx="64" cy="22" rx="4" ry="14" fill="#ffc9c9"/>
      <circle cx="50" cy="60" r="27" fill="#f8f9fa"/>${eyes(56, 11, 4.2)}${cheeks(64)}<path d="M47 63 L53 63 L50 66Z" fill="#f06595"/><rect x="46.5" y="68" width="7" height="6" rx="1.5" fill="#fff" stroke="#ced4da"/>`,
    // 6 sher
    () => `<circle cx="50" cy="54" r="38" fill="#d9480f"/><g fill="#e8590c">${Array.from({ length: 12 }, (_, i) => { const t = (i / 12) * Math.PI * 2; return `<circle cx="${50 + Math.cos(t) * 33}" cy="${54 + Math.sin(t) * 33}" r="9"/>`; }).join('')}</g>
      <circle cx="50" cy="56" r="25" fill="#fab005"/><circle cx="33" cy="36" r="6" fill="#fab005"/><circle cx="67" cy="36" r="6" fill="#fab005"/>${eyes(52, 10, 4)}<path d="M45 61 L55 61 L50 66Z" fill="#5c2c06"/>${smile(69, 5)}`,
    // 7 qurbaqa
    () => `<circle cx="32" cy="32" r="13" fill="#40c057"/><circle cx="68" cy="32" r="13" fill="#40c057"/><ellipse cx="50" cy="60" rx="34" ry="25" fill="#51cf66"/>
      <circle cx="32" cy="31" r="8" fill="#fff"/><circle cx="68" cy="31" r="8" fill="#fff"/><circle cx="33" cy="32" r="4.5" fill="#1b1b1b"/><circle cx="67" cy="32" r="4.5" fill="#1b1b1b"/>
      <path d="M30 64 Q50 78 70 64" stroke="#2b8a3e" stroke-width="3.2" fill="none" stroke-linecap="round"/>${cheeks(66)}`,
    // 8 pingvin
    () => `<ellipse cx="50" cy="56" rx="31" ry="33" fill="#343a40"/><path d="M28 56 Q30 32 50 40 Q70 32 72 56 Q70 82 50 86 Q30 82 28 56Z" fill="#f8f9fa"/>
      ${eyes(50, 10, 4.2)}<path d="M43 58 L57 58 L50 66Z" fill="#fd7e14"/>${cheeks(62)}`,
    // 9 tuya
    () => `<path d="M30 30 Q30 18 38 20 L38 30Z M70 30 Q70 18 62 20 L62 30Z" fill="#b5835a"/><ellipse cx="50" cy="50" rx="25" ry="27" fill="#d4a373"/>
      <ellipse cx="50" cy="70" rx="17" ry="13" fill="#e9c49a"/>${eyes(46, 11, 4)}<path d="M37 40 Q41 37 45 40 M55 40 Q59 37 63 40" stroke="#6b4423" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      <circle cx="45" cy="68" r="2" fill="#6b4423"/><circle cx="55" cy="68" r="2" fill="#6b4423"/>${smile(75, 5)}`,
    // 10 kuchukcha
    () => `<ellipse cx="22" cy="46" rx="10" ry="20" fill="#7c4a26"/><ellipse cx="78" cy="46" rx="10" ry="20" fill="#7c4a26"/><circle cx="50" cy="52" r="29" fill="#e9b872"/>
      <ellipse cx="62" cy="44" rx="10" ry="9" fill="#fff4e6"/>${eyes(47, 11, 4.3)}<ellipse cx="50" cy="61" rx="6" ry="4.4" fill="#1b1b1b"/><path d="M50 65 L50 69 M44 70 Q50 75 56 70" stroke="#1b1b1b" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      <path d="M53 71 Q55 79 50 78 Q46 77 48 71Z" fill="#ff6b6b"/>`,
    // 11 tipratikan
    () => `<path d="M14 58 L22 36 L30 46 L36 22 L46 38 L54 18 L60 38 L70 24 L72 44 L84 36 L84 58Z" fill="#5f3dc4"/><ellipse cx="50" cy="62" rx="32" ry="24" fill="#7048e8"/>
      <ellipse cx="50" cy="68" rx="22" ry="17" fill="#e5dbff"/>${eyes(62, 10, 3.8)}<circle cx="50" cy="72" r="4" fill="#1b1b1b"/>${cheeks(72)}`,
  ];

  function avatar(av, size = 48, extraClass = '') {
    const a = av && Number.isInteger(av.a) ? av.a % ANIMALS.length : 0;
    const c = av && Number.isInteger(av.c) ? av.c % BG.length : 0;
    return `<svg class="avatar ${extraClass}" width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="50" fill="${BG[c]}"/><g transform="translate(5 6) scale(.9)">${ANIMALS[a]()}</g></svg>`;
  }

  // Ajdarho (do'stona, yashil)
  function dragon() {
    return `<svg class="dragon-svg" viewBox="0 0 320 260" aria-hidden="true">
      <g class="wing wing-l"><path d="M120 120 Q40 40 20 110 Q50 100 60 130 Q80 110 95 140Z" fill="#2f9e44"/><path d="M118 122 Q60 70 38 108" stroke="#1b5e20" stroke-width="3" fill="none"/></g>
      <g class="wing wing-r"><path d="M200 120 Q280 40 300 110 Q270 100 260 130 Q240 110 225 140Z" fill="#2f9e44"/><path d="M202 122 Q260 70 282 108" stroke="#1b5e20" stroke-width="3" fill="none"/></g>
      <path d="M215 200 Q290 210 300 170 Q305 160 296 158 Q290 190 225 180Z" fill="#40c057"/><path d="M296 158 L310 150 L302 168Z" fill="#fab005"/>
      <ellipse cx="160" cy="175" rx="70" ry="62" fill="#40c057"/><ellipse cx="160" cy="190" rx="44" ry="42" fill="#d3f9d8"/>
      ${[0, 1, 2, 3].map((i) => `<path d="M${132 + i * 0} ${165 + i * 14} Q160 ${170 + i * 14} ${188} ${165 + i * 14}" stroke="#8ce99a" stroke-width="3" fill="none"/>`).join('')}
      <ellipse cx="118" cy="232" rx="20" ry="12" fill="#2f9e44"/><ellipse cx="202" cy="232" rx="20" ry="12" fill="#2f9e44"/>
      <path d="M132 64 L122 28 L146 56Z M188 64 L198 28 L174 56Z" fill="#fab005"/>
      <ellipse cx="160" cy="92" rx="56" ry="46" fill="#51cf66"/>
      <path d="M140 52 L148 40 L156 52 L164 40 L172 52 L180 40 L186 54" fill="#2f9e44"/>
      <ellipse cx="160" cy="112" rx="34" ry="22" fill="#8ce99a"/><circle cx="148" cy="112" r="4" fill="#1b5e20"/><circle cx="172" cy="112" r="4" fill="#1b5e20"/>
      <g class="dragon-eyes"><ellipse cx="136" cy="84" rx="13" ry="15" fill="#fff"/><ellipse cx="184" cy="84" rx="13" ry="15" fill="#fff"/>
      <circle cx="139" cy="87" r="7" fill="#212529"/><circle cx="181" cy="87" r="7" fill="#212529"/><circle cx="141" cy="84" r="2.4" fill="#fff"/><circle cx="183" cy="84" r="2.4" fill="#fff"/></g>
      <path d="M122 70 L148 76 M198 70 L172 76" stroke="#1b5e20" stroke-width="5" stroke-linecap="round"/>
      <path d="M142 126 Q160 136 178 126" stroke="#1b5e20" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M150 127 L154 134 L158 128Z M162 128 L166 134 L170 127Z" fill="#fff"/>
    </svg>`;
  }

  // Tuya (karvon poygasi uchun) — yon tomondan
  function camel(color = '#d4a373') {
    return `<svg class="camel-svg" viewBox="0 0 120 90" aria-hidden="true">
      <path d="M22 50 Q30 22 46 38 Q54 18 66 36 Q76 38 84 34 L92 20 Q96 12 104 16 L110 22 L102 26 L98 40 Q94 52 82 54 L80 56 L22 58Z" fill="${color}"/>
      <rect x="28" y="54" width="7" height="30" rx="3" fill="${color}"/><rect x="40" y="54" width="7" height="30" rx="3" fill="${color}"/><rect x="64" y="54" width="7" height="30" rx="3" fill="${color}"/><rect x="76" y="54" width="7" height="30" rx="3" fill="${color}"/>
      <path d="M22 50 Q14 52 12 62" stroke="${color}" stroke-width="4" fill="none" stroke-linecap="round"/>
      <circle cx="102" cy="20" r="2" fill="#2b2b2b"/>
      <path d="M34 40 Q50 32 70 40 L68 50 L36 50Z" fill="#c92a2a"/><path d="M38 44 L66 44" stroke="#fab005" stroke-width="3" stroke-dasharray="4 3"/>
    </svg>`;
  }

  // Gumbazli shahar belgisi
  function dome(color = '#1c7ed6') {
    return `<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="8" y="22" width="24" height="14" fill="#f1e3c6"/><path d="M8 22 Q20 2 32 22Z" fill="${color}"/><rect x="3" y="12" width="4" height="24" fill="#f1e3c6"/><rect x="33" y="12" width="4" height="24" fill="#f1e3c6"/><circle cx="5" cy="11" r="2.4" fill="${color}"/><circle cx="35" cy="11" r="2.4" fill="${color}"/><rect x="17" y="27" width="6" height="9" rx="3" fill="#8d6e63"/></svg>`;
  }

  function chest(open = false) {
    return `<svg class="chest-svg ${open ? 'open' : ''}" viewBox="0 0 120 100" aria-hidden="true">
      <rect x="14" y="46" width="92" height="46" rx="6" fill="#a0522d"/><rect x="14" y="46" width="92" height="10" fill="#8b4513"/>
      <rect x="10" y="${open ? 6 : 26}" width="100" height="26" rx="10" fill="#cd853f" class="lid" transform="${open ? 'rotate(-12 60 30)' : ''}"/>
      <rect x="54" y="${open ? 20 : 40}" width="12" height="18" rx="2" fill="#ffd43b" stroke="#e67700" stroke-width="2"/>
      <rect x="20" y="46" width="8" height="46" fill="#ffd43b" opacity=".8"/><rect x="92" y="46" width="8" height="46" fill="#ffd43b" opacity=".8"/>
      ${open ? '<g class="sparkles"><circle cx="40" cy="30" r="4" fill="#ffe066"/><circle cx="80" cy="22" r="3" fill="#ffe066"/><circle cx="62" cy="10" r="5" fill="#fff3bf"/></g>' : ''}
    </svg>`;
  }

  const CARD_ICONS = { double: '×2', fifty: '½', bolt: '⚡', shield: '🛡' };

  // Ipak yo'li xaritasi (SVG). owners: {city: team|null}; highlight: Set yangi egallanganlar
  function silkMap(owners, teamColors, { highlight = new Set(), lang = 'uz' } = {}) {
    const S = window.SILKMAP;
    const city = (id) => S.CITIES.find((c) => c.id === id);
    const roads = S.ROADS.map(([a, b]) => { const p = city(a); const q = city(b); return `<line x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}"/>`; }).join('');
    const nodes = S.CITIES.map((c) => {
      const t = owners ? owners[c.id] : null;
      const col = t === null || t === undefined ? '#f1e3c6' : teamColors[t % teamColors.length];
      const home = S.HOMES.indexOf(c.id);
      const isHome = owners && home >= 0 && owners[c.id] === home;
      const name = lang === 'ru' ? c.ru : c.uz;
      return `<g class="city${highlight.has(c.id) ? ' captured' : ''}" transform="translate(${c.x} ${c.y})">
        <circle r="${isHome ? 30 : 24}" fill="${col}" stroke="#fff" stroke-width="4"/>
        ${isHome ? '<path d="M-12 6 L-12 -6 L-4 0 L0 -12 L4 0 L12 -6 L12 6Z" fill="#fff"/>' : ''}
        <text y="${isHome ? 50 : 44}" text-anchor="middle">${name.replace(/[<&>]/g, '')}</text></g>`;
    }).join('');
    return `<svg class="silk-map" viewBox="0 0 ${S.W} ${S.H}" aria-hidden="true">
      <defs><linearGradient id="sand" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4d9a6"/><stop offset="1" stop-color="#e3b778"/></linearGradient>
      <pattern id="dunes" width="80" height="40" patternUnits="userSpaceOnUse"><path d="M0 30 Q20 18 40 30 T80 30" stroke="#d9a65f" stroke-width="2" fill="none" opacity=".5"/></pattern></defs>
      <rect width="${S.W}" height="${S.H}" rx="26" fill="url(#sand)"/><rect width="${S.W}" height="${S.H}" rx="26" fill="url(#dunes)"/>
      <path d="M40 40 Q90 70 70 140 Q50 200 80 260" stroke="#74c0fc" stroke-width="14" fill="none" opacity=".55" stroke-linecap="round"/>
      <g class="roads" stroke="#a47148" stroke-width="7" stroke-dasharray="2 12" stroke-linecap="round">${roads}</g>
      ${nodes}</svg>`;
  }

  window.ART = { avatar, dragon, camel, dome, chest, silkMap, CARD_ICONS, AVATAR_BG: BG, AVATAR_COUNT: ANIMALS.length };
})();
