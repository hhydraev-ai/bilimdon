/* Quizaru Buddies — o'ziga xos personajlar (SVG, yumshoq 3D + shisha gloss).
   window.BUDDIES: COUNT, names[], svg(i, size) -> SVG matni. */
(function () {
  'use strict';

  // Umumiy yuz: ko'zlar, gloss, soya, yonoq
  function face(id, { eyeY = 72, eyeDx = 15, mouth = '', pupil = '#15202e' } = {}) {
    const lx = 75 - eyeDx;
    const rx = 75 + eyeDx;
    return `
    <ellipse cx="${lx}" cy="${eyeY}" rx="12.5" ry="14.5" fill="#fff"/>
    <ellipse cx="${rx}" cy="${eyeY}" rx="12.5" ry="14.5" fill="#fff"/>
    <circle cx="${lx + 1.5}" cy="${eyeY + 2}" r="6.2" fill="${pupil}"/>
    <circle cx="${rx + 1.5}" cy="${eyeY + 2}" r="6.2" fill="${pupil}"/>
    <circle cx="${lx - 2}" cy="${eyeY - 3}" r="2.4" fill="#fff"/>
    <circle cx="${rx - 2}" cy="${eyeY - 3}" r="2.4" fill="#fff"/>
    <ellipse cx="${lx - 8}" cy="${eyeY + 14}" rx="6" ry="4" fill="#ff7aa8" opacity=".4"/>
    <ellipse cx="${rx + 8}" cy="${eyeY + 14}" rx="6" ry="4" fill="#ff7aa8" opacity=".4"/>
    ${mouth}`;
  }

  // Tana + gradientlar
  function base(id, p) {
    const { c1, c2, c3, belly = '#ffffff', ears = '', back = '', front = '', eyeY, eyeDx, mouth, pupil } = p;
    return `<svg viewBox="0 0 150 150" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="bd${id}" cx="40%" cy="26%" r="85%"><stop offset="0" stop-color="${c1}"/><stop offset="62%" stop-color="${c2}"/><stop offset="100%" stop-color="${c3}"/></radialGradient>
      <radialGradient id="be${id}" cx="50%" cy="40%" r="62%"><stop offset="0" stop-color="${belly}"/><stop offset="100%" stop-color="${belly}" stop-opacity="0"/></radialGradient>
      <linearGradient id="rim${id}" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset="32%" stop-color="#fff" stop-opacity="0"/></linearGradient>
      <radialGradient id="gl${id}" cx="34%" cy="22%" r="48%"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset="100%" stop-color="#fff" stop-opacity="0"/></radialGradient>
      <filter id="sh${id}" x="-40%" y="-30%" width="180%" height="170%"><feGaussianBlur stdDeviation="4"/></filter>
    </defs>
    <ellipse cx="75" cy="133" rx="36" ry="8" fill="#000" opacity=".26" filter="url(#sh${id})"/>
    ${back}${ears}
    <ellipse cx="75" cy="80" rx="46" ry="47" fill="url(#bd${id})"/>
    <path d="M30 92 a46 47 0 0 0 90 0 a46 47 0 0 1 -90 0Z" fill="url(#rim${id})" opacity=".5"/>
    <ellipse cx="75" cy="92" rx="30" ry="30" fill="url(#be${id})"/>
    ${front}
    ${face(id, { eyeY, eyeDx, mouth, pupil })}
    <ellipse cx="60" cy="52" rx="20" ry="13" fill="url(#gl${id})"/>
    </svg>`;
  }

  // Ear/feature yordamchilari
  const E = {
    pointy: (c, inner) => `<path d="M34 46 L26 14 L58 38Z" fill="${c}"/><path d="M116 46 L124 14 L92 38Z" fill="${c}"/>` + (inner ? `<path d="M37 38 L33 20 L50 35Z" fill="${inner}"/><path d="M113 38 L117 20 L100 35Z" fill="${inner}"/>` : ''),
    round: (c) => `<circle cx="37" cy="44" r="15" fill="${c}"/><circle cx="113" cy="44" r="15" fill="${c}"/>`,
    smallRound: (c) => `<circle cx="42" cy="42" r="11" fill="${c}"/><circle cx="108" cy="42" r="11" fill="${c}"/>`,
    tuft: (c) => `<path d="M44 40 q-6 -22 8 -28 q6 13 -2 28Z" fill="${c}"/><path d="M106 40 q6 -22 -8 -28 q-6 13 2 28Z" fill="${c}"/>`,
    droop: (c) => `<path d="M32 50 q-18 2 -18 26 q14 -4 22 -16Z" fill="${c}"/><path d="M118 50 q18 2 18 26 q-14 -4 -22 -16Z" fill="${c}"/>`,
    none: '',
  };
  const beak = (c = '#ffb703') => `<path d="M75 82 l-7 9 h14Z" fill="${c}"/>`;
  const snout = (c) => `<path d="M75 96 q-20 2 -28 -5 q8 20 28 20 q20 0 28 -20 q-8 7 -28 5Z" fill="${c}"/>`;
  const nose = (c = '#3a2a22') => `<path d="M75 94 l-5 -6 h10Z" fill="${c}"/>`;
  const smile = (c = 'rgba(0,0,0,.5)') => `<path d="M64 96 q11 8 22 0" stroke="${c}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  const whisk = `<g stroke="#fff" stroke-width="2.3" stroke-linecap="round" opacity=".8"><path d="M47 92 h-15"/><path d="M47 98 h-14"/><path d="M103 92 h15"/><path d="M103 98 h14"/></g>`;

  // 32 personaj
  const CHARS = [
    { id: 'fox', name: 'Tulki', c1: '#ffb36b', c2: '#ff8a3d', c3: '#ef6d1c', belly: '#fff1e0', ears: E.pointy('#ef6d1c', '#ffd9b0'), front: snout('#fff1e0') + nose() },
    { id: 'owl', name: 'Boyqush', c1: '#5fe0e6', c2: '#2bb6c2', c3: '#1690a0', belly: '#e6fbfc', eyeDx: 17, ears: E.tuft('#1690a0'), front: `<circle cx="58" cy="72" r="17" fill="#eafcfd" opacity=".55"/><circle cx="92" cy="72" r="17" fill="#eafcfd" opacity=".55"/>` + beak() },
    { id: 'cat', name: 'Mushuk', c1: '#c3a5ff', c2: '#9a6ff2', c3: '#7a4cd6', belly: '#efe7ff', ears: E.pointy('#7a4cd6', '#ffd1e8'), front: `<path d="M75 90 l-5 5 h10Z" fill="#ff7aa8"/>` + smile('#5a37b0') + whisk },
    { id: 'dragon', name: 'Ajdarho', c1: '#86e86a', c2: '#4fbf33', c3: '#2f9a1c', belly: '#eafbe0', ears: E.tuft('#2f9a1c'), back: `<path d="M60 32 q15 -12 30 0 l-4 -9 h-22Z" fill="#ffd34d"/>`, front: nose('#2f7d1a') + smile('#206312') },
    { id: 'bear', name: 'Ayiq', c1: '#c79a6a', c2: '#a9793f', c3: '#8a5e2c', belly: '#f0dcc0', ears: E.round('#8a5e2c'), front: `<ellipse cx="75" cy="94" rx="16" ry="12" fill="#f0dcc0"/>` + nose('#4a2f18') + smile('#5a3a20') },
    { id: 'panda', name: 'Panda', c1: '#ffffff', c2: '#f0f0f3', c3: '#d7d7de', belly: '#ffffff', ears: E.round('#23252b'), front: `<ellipse cx="60" cy="70" rx="12" ry="14" fill="#23252b"/><ellipse cx="90" cy="70" rx="12" ry="14" fill="#23252b"/>` + nose('#23252b') + smile('#444'), pupil: '#15202e' },
    { id: 'rabbit', name: 'Quyon', c1: '#ffd9ec', c2: '#ffb3d6', c3: '#f58cbf', belly: '#fff0f7', back: `<path d="M56 44 q-8 -34 4 -40 q10 12 6 40Z" fill="#f58cbf"/><path d="M94 44 q8 -34 -4 -40 q-10 12 -6 40Z" fill="#f58cbf"/><path d="M58 42 q-4 -26 3 -32 q5 10 2 32Z" fill="#fff0f7"/><path d="M92 42 q4 -26 -3 -32 q-5 10 -2 32Z" fill="#fff0f7"/>`, front: `<path d="M75 90 l-4 5 h8Z" fill="#e05a9a"/>` + smile('#c04080') },
    { id: 'lion', name: 'Sher', c1: '#ffcf6b', c2: '#f2a73d', c3: '#d98420', belly: '#fff0d0', back: `<g fill="#c9701a"><circle cx="75" cy="80" r="56"/><g><circle cx="75" cy="24" r="10"/><circle cx="31" cy="48" r="10"/><circle cx="119" cy="48" r="10"/><circle cx="24" cy="92" r="10"/><circle cx="126" cy="92" r="10"/></g></g>`, ears: E.smallRound('#d98420'), front: nose('#7a4a12') + smile('#7a4a12') },
    { id: 'frog', name: 'Qurbaqa', c1: '#9be870', c2: '#5fc23c', c3: '#3f9e24', belly: '#eafbe0', back: `<circle cx="52" cy="40" r="16" fill="#5fc23c"/><circle cx="98" cy="40" r="16" fill="#5fc23c"/><circle cx="52" cy="38" r="10" fill="#fff"/><circle cx="98" cy="38" r="10" fill="#fff"/><circle cx="53" cy="39" r="5" fill="#15202e"/><circle cx="97" cy="39" r="5" fill="#15202e"/>`, eyeY: 999, front: `<path d="M52 92 q23 18 46 0" stroke="#2f7d1a" stroke-width="4" fill="none" stroke-linecap="round"/>` },
    { id: 'penguin', name: 'Pingvin', c1: '#4a5b7a', c2: '#2d3a54', c3: '#1d2740', belly: '#ffffff', front: `<ellipse cx="75" cy="88" rx="26" ry="30" fill="#fff"/>` + `<path d="M75 80 l-9 7 l9 5 l9 -5Z" fill="#ffb703"/>`, eyeDx: 13 },
    { id: 'camel', name: 'Tuya', c1: '#f2cf94', c2: '#d9a95f', c3: '#b9843a', belly: '#f6e4c6', ears: E.smallRound('#b9843a'), back: `<path d="M55 40 q8 -16 20 -16 q12 0 20 16Z" fill="#d9a95f"/>`, front: snout('#f6e4c6') + smile('#7a5520') },
    { id: 'dog', name: 'Kuchuk', c1: '#e8c48a', c2: '#c99a57', c3: '#a87a3a', belly: '#f6e6c8', ears: E.droop('#9a6c2e'), front: snout('#f6e6c8') + nose('#3a2a18') + smile('#5a3a20') },
    { id: 'hedgehog', name: 'Tipratikan', c1: '#caa2e6', c2: '#9a6fc2', c3: '#73489c', belly: '#f0e2d2', back: `<g fill="#5a3480"><path d="M30 70 L14 54 M30 60 L16 40 M44 50 L36 24 M62 44 L58 18 M88 44 L92 18 M106 50 L114 24 M120 60 L134 40 M120 70 L136 54"/></g><g stroke="#5a3480" stroke-width="6" stroke-linecap="round"><path d="M34 66 L18 52"/><path d="M40 52 L30 28"/><path d="M60 46 L56 20"/><path d="M90 46 L94 20"/><path d="M110 52 L120 28"/><path d="M116 66 L132 52"/></g>`, front: `<ellipse cx="75" cy="86" rx="30" ry="26" fill="#f0e2d2"/>` + nose('#3a2a18'), eyeY: 76 },
    { id: 'tiger', name: 'Yo\'lbars', c1: '#ffbf66', c2: '#f59421', c3: '#d9730f', belly: '#fff0d8', ears: E.smallRound('#d9730f'), front: `<g stroke="#5a3010" stroke-width="4" stroke-linecap="round"><path d="M50 50 q4 10 2 18"/><path d="M100 50 q-4 10 -2 18"/><path d="M40 66 h10"/><path d="M110 66 h-10"/></g>` + nose('#7a3a10') + smile('#7a3a10') },
    { id: 'koala', name: 'Koala', c1: '#cfd6dc', c2: '#a7b2bc', c3: '#848f99', belly: '#eef1f4', ears: E.round('#9aa6b0') + `<circle cx="37" cy="44" r="9" fill="#e7b7cf"/><circle cx="113" cy="44" r="9" fill="#e7b7cf"/>`, front: `<ellipse cx="75" cy="92" rx="11" ry="14" fill="#3a3f45"/>` + smile('#4a4f55') },
    { id: 'monkey', name: 'Maymun', c1: '#b98a5a', c2: '#9a6a38', c3: '#7a4f24', belly: '#e8c9a0', ears: E.round('#9a6a38') + `<circle cx="37" cy="44" r="9" fill="#e8c9a0"/><circle cx="113" cy="44" r="9" fill="#e8c9a0"/>`, front: `<ellipse cx="75" cy="94" rx="24" ry="20" fill="#e8c9a0"/>` + nose('#5a3a1c') + smile('#5a3a1c'), eyeY: 70 },
    { id: 'unicorn', name: 'Yakkashox', c1: '#ffc2e2', c2: '#ff8ac2', c3: '#f25aa0', belly: '#fff0f8', back: `<path d="M75 20 l6 24 h-12Z" fill="#ffd34d"/><path d="M40 52 q-12 10 -6 30" stroke="#8ad4ff" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M46 48 q-14 12 -8 32" stroke="#b88bff" stroke-width="6" fill="none" stroke-linecap="round" opacity=".85"/>`, ears: E.pointy('#f25aa0', '#fff0f8'), front: smile('#d63384') },
    { id: 'fish', name: 'Baliq', c1: '#ffd36b', c2: '#ff9e3d', c3: '#f2731c', belly: '#fff2d8', back: `<path d="M28 80 l-18 -16 v32Z" fill="#f2731c"/>`, front: `<path d="M75 92 q8 4 0 8" stroke="#a84f10" stroke-width="3" fill="none" stroke-linecap="round"/>`, eyeDx: 16 },
    { id: 'whale', name: 'Kit', c1: '#7ec8ff', c2: '#3f9ae8', c3: '#2374c2', belly: '#dff0ff', back: `<path d="M75 30 q-6 -16 0 -22 q6 6 0 22Z" fill="#dff0ff"/><circle cx="75" cy="10" r="5" fill="#bfe3ff" opacity=".7"/>`, front: `<ellipse cx="75" cy="94" rx="30" ry="18" fill="#dff0ff"/>` + smile('#2374c2') },
    { id: 'turtle', name: 'Toshbaqa', c1: '#8fd96b', c2: '#5fb53c', c3: '#3f9124', belly: '#eafbe0', back: `<circle cx="75" cy="88" r="52" fill="#caa15a"/><g fill="#a97f3a" opacity=".8"><path d="M75 52 l22 16 -9 26 h-26 l-9 -26Z"/></g>`, front: smile('#2f6d18'), eyeY: 74 },
    { id: 'chick', name: 'Jo\'ja', c1: '#ffe27a', c2: '#ffcf3d', c3: '#f2b00f', belly: '#fff6d0', back: `<path d="M68 30 q7 -10 14 0Z" fill="#ff9e2d"/>`, front: `<path d="M75 82 l-8 6 l8 5 l8 -5Z" fill="#ff9e2d"/>` },
    { id: 'dino', name: 'Dinozavr', c1: '#8ad6c2', c2: '#44b49a', c3: '#2a8f78', belly: '#e4f7f1', back: `<g fill="#1f7a66"><path d="M48 36 l6 -14 6 14Z"/><path d="M66 32 l6 -16 6 16Z"/><path d="M84 32 l6 -16 6 16Z"/></g>`, front: snout('#e4f7f1') + smile('#1f7a66') },
    { id: 'ghost', name: 'Arvoh', c1: '#f3f5ff', c2: '#dfe4fb', c3: '#c3cbf0', belly: '#ffffff', front: `<path d="M75 90 q6 6 12 0" stroke="#9aa3c8" stroke-width="3" fill="none" stroke-linecap="round"/>`, mouth: '', pupil: '#5560a0' },
    { id: 'robot', name: 'Robot', c1: '#cfe0ea', c2: '#9fb4c6', c3: '#7890a6', belly: '#eef4f8', back: `<rect x="72" y="14" width="6" height="14" rx="3" fill="#8aa0b4"/><circle cx="75" cy="12" r="5" fill="#ff5d6c"/>`, ears: `<rect x="22" y="70" width="10" height="22" rx="4" fill="#7890a6"/><rect x="118" y="70" width="10" height="22" rx="4" fill="#7890a6"/>`, front: `<rect x="50" y="86" width="50" height="10" rx="5" fill="#2a3b4a"/><g fill="#9bf5c9"><circle cx="60" cy="91" r="2.2"/><circle cx="75" cy="91" r="2.2"/><circle cx="90" cy="91" r="2.2"/></g>`, pupil: '#2a9df4' },
    { id: 'alien', name: 'Kelgindi', c1: '#c7f06a', c2: '#97d637', c3: '#6fae1c', belly: '#ecfbcf', back: `<g stroke="#6fae1c" stroke-width="4" stroke-linecap="round"><path d="M58 36 l-6 -16"/><path d="M92 36 l6 -16"/></g><circle cx="52" cy="18" r="4" fill="#d6ff8a"/><circle cx="98" cy="18" r="4" fill="#d6ff8a"/>`, front: `<ellipse cx="60" cy="72" rx="10" ry="15" fill="#1b2a0e"/><ellipse cx="90" cy="72" rx="10" ry="15" fill="#1b2a0e"/><circle cx="57" cy="67" r="3" fill="#fff"/><circle cx="87" cy="67" r="3" fill="#fff"/>` + smile('#4f7d18'), eyeY: 999 },
    { id: 'bee', name: 'Asalari', c1: '#ffd64d', c2: '#f2a00f', c3: '#d99000', belly: '#fff4cf', front: `<g fill="#3a2e10"><path d="M48 70 q27 -8 54 0 l0 8 q-27 -6 -54 0Z"/><path d="M50 88 q25 -6 50 0 l0 7 q-25 -5 -50 0Z"/></g>` + smile('#3a2e10'), ears: `<ellipse cx="46" cy="40" rx="18" ry="12" fill="#eafaff" opacity=".7" transform="rotate(-25 46 40)"/><ellipse cx="104" cy="40" rx="18" ry="12" fill="#eafaff" opacity=".7" transform="rotate(25 104 40)"/>`, eyeY: 64 },
    { id: 'octopus', name: 'Sakkizoyoq', c1: '#ff9ecf', c2: '#f25aa8', c3: '#d6327f', belly: '#ffe0f0', front: `<g fill="#d6327f"><circle cx="48" cy="118" r="7"/><circle cx="64" cy="124" r="7"/><circle cx="86" cy="124" r="7"/><circle cx="102" cy="118" r="7"/></g>` + smile('#a81f63'), eyeDx: 16 },
    { id: 'snake', name: 'Ilon', c1: '#9be87a', c2: '#5fc23c', c3: '#3f9e24', belly: '#eafbe0', back: `<path d="M75 126 q-26 -4 -26 -26" stroke="#5fc23c" stroke-width="16" fill="none" stroke-linecap="round"/>`, front: `<path d="M75 92 v8 m-5 0 h10" stroke="#ff5d6c" stroke-width="2.5" fill="none" stroke-linecap="round"/>` + smile('#2f7d1a'), eyeDx: 13 },
    { id: 'sheep', name: 'Qo\'zi', c1: '#ffffff', c2: '#f0f0f3', c3: '#d7d7de', belly: '#fff', back: `<g fill="#e9e9f0"><circle cx="45" cy="56" r="16"/><circle cx="105" cy="56" r="16"/><circle cx="40" cy="80" r="15"/><circle cx="110" cy="80" r="15"/><circle cx="52" cy="40" r="14"/><circle cx="98" cy="40" r="14"/></g>`, ears: `<ellipse cx="40" cy="74" rx="10" ry="6" fill="#c9b6a0" transform="rotate(20 40 74)"/><ellipse cx="110" cy="74" rx="10" ry="6" fill="#c9b6a0" transform="rotate(-20 110 74)"/>`, front: `<ellipse cx="75" cy="82" rx="30" ry="30" fill="#3a3530"/>`, eyeY: 76, pupil: '#fff', mouth: `<path d="M68 96 q7 5 14 0" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".8"/>` },
    { id: 'wolf', name: 'Bo\'ri', c1: '#aeb8c4', c2: '#7f8c9c', c3: '#5f6b7a', belly: '#e6ebf0', ears: E.pointy('#5f6b7a', '#cdd5de'), front: `<path d="M75 96 q-18 2 -26 -5 q8 18 26 18 q18 0 26 -18 q-8 7 -26 5Z" fill="#e6ebf0"/>` + nose('#2a303a') },
    { id: 'hamster', name: 'Hamster', c1: '#ffdca8', c2: '#f2b877', c3: '#d99550', belly: '#fff2de', ears: E.smallRound('#d99550'), front: `<ellipse cx="54" cy="94" rx="12" ry="10" fill="#fff2de"/><ellipse cx="96" cy="94" rx="12" ry="10" fill="#fff2de"/>` + nose('#6a4520') + smile('#6a4520') },
    { id: 'dolphin', name: 'Delfin', c1: '#9fd6ff', c2: '#5aa9f0', c3: '#2f7fd6', belly: '#eaf6ff', back: `<path d="M75 30 q8 -18 2 -24 q-10 8 -10 24Z" fill="#2f7fd6"/>`, front: `<ellipse cx="75" cy="96" rx="22" ry="12" fill="#eaf6ff"/>` + smile('#2374c2'), eyeDx: 16 },
  ];

  function svg(i, size) {
    const c = CHARS[((i % CHARS.length) + CHARS.length) % CHARS.length];
    let s = base(c.id, c);
    if (size) s = s.replace('<svg ', `<svg width="${size}" height="${size}" `);
    return s;
  }

  window.BUDDIES = {
    COUNT: CHARS.length,
    names: CHARS.map((c) => c.name),
    id: (i) => CHARS[((i % CHARS.length) + CHARS.length) % CHARS.length].id,
    name: (i) => CHARS[((i % CHARS.length) + CHARS.length) % CHARS.length].name,
    svg,
  };
})();
