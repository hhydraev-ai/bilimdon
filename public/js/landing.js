/* Bosh sahifa: o'yinchilar uchun "O'yinga qo'shilish", o'qituvchilar uchun "Kirish" */
(function () {
  'use strict';
  const { h, $, clear, logo, COLORS, shapeFor } = UI;
  const t = I18N.t;
  const app = $('#app');
  const params = new URLSearchParams(location.search);
  const icon = (slug, size, cls) => h('span', { class: 'ic ' + (cls || ''), html: ART.icon(slug, size) });

  // Eski QR havolalari (/?pin=...) to'g'ridan-to'g'ri o'yinga
  const oldPin = (params.get('pin') || '').replace(/\D/g, '');
  if (oldPin.length === 6) { location.replace('/join?pin=' + oldPin); return; }

  FX.applyTheme('default');
  let user = null;
  fetch('/api/auth/me').then((r) => (r.ok ? r.json() : null)).then((j) => { if (j && j.user) { user = j.user; draw(); } }).catch(() => {});
  I18N.onChange(draw);

  function joinForm(big) {
    const input = h('input', { class: 'big-input', inputmode: 'numeric', autocomplete: 'off', maxlength: 6, placeholder: t('pinPlaceholder'), 'aria-label': t('pinPlaceholder') });
    input.addEventListener('input', () => { input.value = input.value.replace(/\D/g, '').slice(0, 6); });
    return h('form', { class: 'pin-form' + (big ? ' big' : ''), onsubmit: (e) => { e.preventDefault(); const p = input.value; location.href = '/join' + (p.length === 6 ? '?pin=' + p : ''); } },
      input, h('button', { class: 'btn btn-accent btn-lg', type: 'submit' }, t('land.joinBtn')));
  }

  function draw() {
    clear(app);
    app.className = 'landing';
    const teacherBtns = user
      ? [h('a', { class: 'btn btn-light', href: '/library' }, t('land.toLibrary')), UI.userMenu(user)]
      : [h('a', { class: 'btn btn-ghost', href: '/login' }, t('auth.login')), h('a', { class: 'btn btn-accent', href: '/login?mode=register' }, t('auth.register'))];

    const MODES = ['classic', 'race', 'survival', 'boss', 'map', 'team', 'accuracy', 'self'];
    const TYPES = ['quiz', 'truefalse', 'type', 'puzzle', 'slider', 'pin', 'poll', 'wordcloud', 'scale', 'open', 'slide'];

    app.append(
      h('header', { class: 'land-nav' },
        logo(),
        h('nav', { class: 'land-links' },
          h('a', { href: '#modes' }, t('land.navModes')),
          h('a', { href: '#how' }, t('land.navHow')),
          h('a', { href: '/join' }, t('joinAGame'))),
        h('span', { class: 'spacer' }),
        I18N.switcher(),
        teacherBtns),

      // ---------- asosiy blok ----------
      h('section', { class: 'hero' },
        h('div', { class: 'hero-text' },
          h('span', { class: 'hero-badge' }, icon('sparkles', 22), t('land.badge')),
          h('h1', {}, t('land.title1'), h('br'), h('span', { class: 'grad' }, t('land.title2'))),
          h('p', { class: 'hero-lead' }, t('land.lead')),
          h('div', { class: 'hero-cards' },
            h('div', { class: 'hero-card join' },
              h('div', { class: 'hc-head' }, icon('game-die', 40), h('div', {}, h('h3', {}, t('land.forPlayers')), h('p', {}, t('land.forPlayersText')))),
              joinForm(true)),
            h('div', { class: 'hero-card teach' },
              h('div', { class: 'hc-head' }, icon('light-bulb', 40), h('div', {}, h('h3', {}, t('land.forTeachers')), h('p', {}, t('land.forTeachersText')))),
              h('div', { class: 'row' },
                user ? h('a', { class: 'btn btn-light btn-lg', href: '/library' }, t('land.toLibrary'))
                  : [h('a', { class: 'btn btn-light btn-lg', href: '/login' }, t('auth.login')), h('a', { class: 'btn btn-ghost btn-lg', href: '/login?mode=register' }, t('land.createFree'))]))),
          h('ul', { class: 'hero-stats' },
            h('li', {}, h('b', {}, '11'), t('land.statTypes')),
            h('li', {}, h('b', {}, '8'), t('land.statModes')),
            h('li', {}, h('b', {}, '3'), t('land.statLangs')),
            h('li', {}, h('b', {}, '0'), t('land.statPrice')))),
        h('div', { class: 'hero-visual', 'aria-hidden': 'true' },
          h('div', { class: 'mock-phone' },
            h('div', { class: 'mp-top' }, h('span', {}, '3/10'), h('span', { class: 'mp-timer' }, '12')),
            h('p', { class: 'mp-q' }, t('land.mockQ')),
            h('div', { class: 'mp-grid' }, ['Samarqand', 'Toshkent', 'Buxoro', 'Xiva'].map((x, i) => h('div', { class: 'mp-a', style: { background: COLORS[i] } }, shapeFor(i), x)))),
          h('div', { class: 'float-ava f1', html: ART.avatar({ a: 0, c: 0 }, 76) }),
          h('div', { class: 'float-ava f2', html: ART.avatar({ a: 6, c: 2 }, 64) }),
          h('div', { class: 'float-ava f3', html: ART.avatar({ a: 15, c: 4 }, 70) }),
          h('div', { class: 'float-ava f4', html: ART.avatar({ a: 9, c: 5 }, 58) }),
          h('div', { class: 'float-obj o1', html: ART.icon('trophy', 92) }),
          h('div', { class: 'float-obj o2', html: ART.icon('dragon', 110) }),
          h('div', { class: 'float-obj o3', html: ART.icon('gem-stone', 54) }),
          h('div', { class: 'float-obj o4', html: ART.icon('high-voltage', 60) }))),

      // ---------- rejimlar ----------
      h('section', { class: 'land-section', id: 'modes' },
        h('h2', {}, t('land.modesTitle')),
        h('p', { class: 'section-lead' }, t('land.modesLead')),
        h('div', { class: 'mode-show' }, MODES.map((m) => h('article', { class: 'ms-card ms-' + m },
          h('div', { class: 'ms-ico', html: ART.modeIcon(m, 72) }),
          h('h3', {}, t('modeName.' + m)),
          h('p', {}, t('modeDesc.' + m)))))),

      // ---------- qanday ishlaydi ----------
      h('section', { class: 'land-section how', id: 'how' },
        h('h2', {}, t('land.howTitle')),
        h('ol', { class: 'steps' },
          [['artist-palette', 'land.step1t', 'land.step1'], ['rocket', 'land.step2t', 'land.step2'], ['party-popper', 'land.step3t', 'land.step3']].map(([ic, ti, tx], i) => h('li', {},
            h('span', { class: 'step-n' }, i + 1), icon(ic, 64), h('h3', {}, t(ti)), h('p', {}, t(tx)))))),

      // ---------- savol turlari va qiziqarli shartlar ----------
      h('section', { class: 'land-section' },
        h('h2', {}, t('land.typesTitle')),
        h('div', { class: 'type-chips' }, TYPES.map((ty) => h('span', { class: 'type-chip' }, UI.typeIcon(ty), t('type.' + ty)))),
        h('div', { class: 'extras-row' },
          [['gem-stone', 'card.double'], ['scissors', 'card.fifty'], ['high-voltage', 'card.bolt'], ['shield', 'card.shield'], ['wrapped-gift', 'chestTitle'], ['musical-notes', 'musicTitle']].map(([ic, k]) => h('div', { class: 'extra' }, icon(ic, 48), h('span', {}, t(k)))))),

      // ---------- chaqiriq ----------
      h('section', { class: 'cta' },
        h('div', { class: 'cta-art', html: ART.icon('1st-place-medal', 90) + ART.icon('party-popper', 80) }),
        h('h2', {}, t('land.ctaTitle')),
        h('div', { class: 'row', style: { justifyContent: 'center' } },
          h('a', { class: 'btn btn-accent btn-lg', href: user ? '/library' : '/login?mode=register' }, user ? t('land.toLibrary') : t('land.createFree')),
          h('a', { class: 'btn btn-light btn-lg', href: '/join' }, t('land.joinBtn')))),

      h('footer', { class: 'land-foot' },
        logo(),
        h('span', { class: 'spacer' }),
        h('a', { href: '/privacy' }, t('privacy')),
        h('a', { href: '/terms' }, t('terms')),
        h('a', { href: '/credits.html' }, t('credits')),
        h('span', { class: 'muted' }, '© Bilimdon')));
  }

  draw();
})();
