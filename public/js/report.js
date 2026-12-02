/* Saqlangan o'yin hisoboti sahifasi */
(function () {
  'use strict';
  const { h, $, clear, toast, logo, api } = UI;
  const t = I18N.t;
  const app = $('#app');
  let user = null;
  let rep = null;

  I18N.onChange(() => { if (rep) draw(); });

  function fmtDate(iso) {
    try {
      const d = new Date(iso);
      const p2 = (n) => String(n).padStart(2, '0');
      return `${p2(d.getDate())}.${p2(d.getMonth() + 1)}.${d.getFullYear()} ${p2(d.getHours())}:${p2(d.getMinutes())}`;
    } catch (e) { return ''; }
  }

  async function del() {
    if (!confirm(t('dash.deleteConfirm'))) return;
    try { await api('DELETE', '/api/reports/' + encodeURIComponent(rep.id)); location.href = '/dashboard'; } catch (e) { toast(t('err.network'), 'bad'); }
  }

  function draw() {
    clear(app);
    app.className = 'screen report-page';
    app.append(
      h('header', { class: 'topbar' }, logo(), h('span', { class: 'spacer' }), I18N.switcher(), user ? UI.userMenu(user) : null),
      h('main', { class: 'stage wide' },
        h('a', { class: 'back-link', href: '/dashboard' }, t('backDashboard')),
        h('div', { class: 'report-head' },
          h('span', { class: 'rh-ic', html: ART.modeIcon(rep.mode, 44) }),
          h('div', { class: 'rh-main' }, h('h1', {}, rep.title || t('type.quiz')),
            h('p', { class: 'muted' }, t('modeName.' + rep.mode), ' · ', t('dash.playersN', { n: rep.players }), ' · ', fmtDate(rep.at))),
          h('button', { class: 'btn btn-ghost small', onclick: del }, '🗑 ')),
        h('div', { class: 'card report open' }, window.ReportView.body(rep.data))));
  }

  async function load() {
    user = await UI.requireUser();
    const id = new URLSearchParams(location.search).get('id');
    if (!id) { location.href = '/dashboard'; return; }
    try {
      rep = await api('GET', '/api/reports/' + encodeURIComponent(id));
    } catch (e) {
      clear(app);
      app.append(h('header', { class: 'topbar' }, logo(), h('span', { class: 'spacer' }), I18N.switcher()),
        h('main', { class: 'stage' }, h('div', { class: 'empty card' }, h('p', {}, t('reportNotFound')),
          h('a', { class: 'btn btn-accent', href: '/dashboard' }, t('backDashboard')))));
      return;
    }
    draw();
  }

  load();
})();
