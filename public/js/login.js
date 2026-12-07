/* O'qituvchi: kirish va ro'yxatdan o'tish */
(function () {
  'use strict';
  const { h, $, clear, logo } = UI;
  const t = I18N.t;
  const app = $('#app');
  const params = new URLSearchParams(location.search);
  const next = (() => {
    const n = params.get('next') || '/dashboard';
    return /^\/[a-z]/i.test(n) && !n.startsWith('//') ? n : '/dashboard';
  })();
  let mode = params.get('mode') === 'register' ? 'register' : 'login';

  FX.applyTheme('default');
  I18N.onChange(draw);

  // "Google bilan kirish" (serverda GOOGLE_CLIENT_ID sozlangan bo'lsa)
  let googleId = '';
  let gsiLoaded = false;
  fetch('/api/config').then((r) => r.json()).then((c) => { googleId = c.googleClientId || ''; if (googleId) loadGsi(); }).catch(() => {});
  function loadGsi() {
    if (gsiLoaded) return renderGoogle();
    const sc = document.createElement('script');
    sc.src = 'https://accounts.google.com/gsi/client';
    sc.async = true;
    sc.onload = () => { gsiLoaded = true; renderGoogle(); };
    document.head.appendChild(sc);
  }
  function renderGoogle() {
    const box = $('#gbtn');
    if (!box || !window.google || !googleId) return;
    box.parentElement.classList.remove('hidden');
    google.accounts.id.initialize({ client_id: googleId, callback: onGoogle, ux_mode: 'popup', auto_select: false });
    clear(box);
    google.accounts.id.renderButton(box, { theme: 'outline', size: 'large', text: mode === 'register' ? 'signup_with' : 'signin_with', shape: 'pill', width: Math.min(360, box.clientWidth || 320), locale: I18N.lang });
  }
  async function onGoogle(resp) {
    const msg = $('.form-error');
    try {
      const r = await fetch('/api/auth/google', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ credential: resp.credential }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { if (msg) msg.textContent = t('err.' + (j.error || 'network')); return; }
      location.replace(next);
    } catch (e) {
      if (msg) msg.textContent = t('err.network');
    }
  }

  // Allaqachon kirgan bo'lsa — to'g'ri ichkariga
  fetch('/api/auth/me').then((r) => { if (r.ok) location.replace(next); }).catch(() => {});

  function draw() {
    clear(app);
    app.className = 'screen auth';
    const msg = h('p', { class: 'form-error', role: 'alert' });
    const field = (name, type, label, attrs = {}) => h('label', { class: 'field' }, label,
      h('input', { name, type, required: true, ...attrs }));
    const isReg = mode === 'register';
    const submit = h('button', { class: 'btn btn-accent btn-block btn-lg', type: 'submit' }, isReg ? t('auth.createAccount') : t('auth.login'));
    const form = h('form', { class: 'auth-form', onsubmit: async (e) => {
      e.preventDefault();
      msg.textContent = '';
      const data = Object.fromEntries(new FormData(form));
      if (isReg && data.password !== data.password2) { msg.textContent = t('err.passMismatch'); return; }
      submit.disabled = true;
      try {
        const r = await fetch(isReg ? '/api/auth/register' : '/api/auth/login', {
          method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data),
        });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) { msg.textContent = t('err.' + (j.error || 'network')); submit.disabled = false; return; }
        location.replace(next);
      } catch (err) {
        msg.textContent = t('err.network');
        submit.disabled = false;
      }
    } },
      isReg ? field('name', 'text', t('auth.name'), { maxlength: 60, autocomplete: 'name' }) : null,
      field('email', 'email', t('auth.email'), { maxlength: 254, autocomplete: 'email', inputmode: 'email' }),
      field('password', 'password', t('auth.password'), { minlength: isReg ? 8 : 1, maxlength: 200, autocomplete: isReg ? 'new-password' : 'current-password' }),
      isReg ? field('password2', 'password', t('auth.password2'), { minlength: 8, maxlength: 200, autocomplete: 'new-password' }) : null,
      isReg ? h('p', { class: 'muted small' }, t('auth.passHint')) : null,
      submit, msg);

    app.append(
      h('header', { class: 'topbar' }, logo(), h('span', { class: 'spacer' }), h('a', { class: 'btn btn-ghost small', href: '/join' }, t('joinAGame')), I18N.switcher()),
      h('main', { class: 'stage auth-stage' },
        h('section', { class: 'auth-side' },
          h('div', { class: 'auth-art', html: ART.icon('light-bulb', 120) + ART.icon('trophy', 90) + ART.icon('two-hump-camel', 96) + ART.icon('dragon', 110) }),
          h('h1', {}, t('auth.sideTitle')),
          h('ul', { class: 'auth-points' },
            [['high-voltage', 'auth.p1'], ['world-map', 'auth.p2'], ['handshake', 'auth.p3'], ['gem-stone', 'auth.p4']].map(([i, k]) => h('li', {}, h('span', { html: ART.icon(i, 30) }), t(k))))),
        h('section', { class: 'card auth-card' },
          h('div', { class: 'auth-tabs', role: 'tablist' },
            h('button', { role: 'tab', class: !isReg ? 'on' : '', 'aria-selected': !isReg, onclick: () => { mode = 'login'; draw(); } }, t('auth.login')),
            h('button', { role: 'tab', class: isReg ? 'on' : '', 'aria-selected': isReg, onclick: () => { mode = 'register'; draw(); } }, t('auth.register'))),
          h('h2', {}, isReg ? t('auth.regTitle') : t('auth.loginTitle')),
          h('div', { class: 'google-wrap hidden' }, h('div', { id: 'gbtn', class: 'gbtn' }), h('div', { class: 'or-line' }, h('span', {}, t('auth.or')))),
          form)));
    if (googleId) loadGsi();
    setTimeout(() => { const i = form.querySelector('input'); if (i) i.focus(); }, 50);
  }
  draw();
})();
