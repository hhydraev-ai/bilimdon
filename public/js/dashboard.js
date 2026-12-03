/* O'qituvchi boshqaruv paneli: tezkor amallar, statistika, o'yin tarixi */
(function () {
  'use strict';
  const { h, $, clear, toast, logo, api } = UI;
  const t = I18N.t;
  const app = $('#app');
  let user = null;
  let aiOn = false;
  let quizzes = [];
  let reports = [];

  I18N.onChange(() => draw());

  function fmtDate(iso) {
    try {
      const d = new Date(iso);
      const p2 = (n) => String(n).padStart(2, '0');
      return `${p2(d.getDate())}.${p2(d.getMonth() + 1)}.${d.getFullYear()} ${p2(d.getHours())}:${p2(d.getMinutes())}`;
    } catch (e) { return ''; }
  }

  async function load() {
    user = await UI.requireUser();
    const [a, q, r] = await Promise.all([
      api('GET', '/api/ai/status').catch(() => ({})),
      api('GET', '/api/quizzes').catch(() => []),
      api('GET', '/api/reports').catch(() => []),
    ]);
    aiOn = !!a.enabled;
    quizzes = q;
    reports = r;
    draw();
  }

  function actionCard(href, slug, label, cls) {
    return h('a', { class: 'dash-action ' + (cls || ''), href }, h('span', { class: 'dash-action-ic', html: ART.icon(slug, 40) }), h('b', {}, label));
  }

  function statCard(slug, val, label) {
    return h('div', { class: 'dash-stat' }, h('span', { html: ART.icon(slug, 30) }),
      h('div', {}, h('div', { class: 'dash-stat-val' }, String(val)), h('div', { class: 'dash-stat-lbl' }, label)));
  }

  function reportRow(r) {
    return h('a', { class: 'hist-row', href: '/report?id=' + encodeURIComponent(r.id) },
      h('span', { class: 'hist-ic', html: ART.modeIcon(r.mode, 34) }),
      h('div', { class: 'hist-main' },
        h('div', { class: 'hist-title' }, r.title || t('type.quiz')),
        h('div', { class: 'hist-meta' },
          h('span', {}, t('modeName.' + r.mode)), ' · ',
          h('span', {}, t('dash.playersN', { n: r.players })),
          r.accuracy !== null && r.accuracy !== undefined ? [' · ', h('span', { class: r.accuracy >= 50 ? 'good' : 'bad' }, r.accuracy + '%')] : null)),
      h('span', { class: 'hist-date' }, fmtDate(r.at)),
      h('button', {
        class: 'hist-del', title: t('dash.deleteConfirm'),
        onclick: async (e) => {
          e.preventDefault(); e.stopPropagation();
          if (!confirm(t('dash.deleteConfirm'))) return;
          try { await api('DELETE', '/api/reports/' + encodeURIComponent(r.id)); reports = reports.filter((x) => x.id !== r.id); draw(); toast(t('reportDeleted'), 'good'); } catch (err) { toast(t('err.network'), 'bad'); }
        },
      }, '🗑'));
  }

  function draw() {
    clear(app);
    app.className = 'screen dashboard';
    app.append(
      h('header', { class: 'topbar' }, logo(), h('span', { class: 'spacer' }),
        h('a', { class: 'btn btn-ghost small', href: '/join' }, t('joinAGame')), I18N.switcher(), user ? UI.userMenu(user) : null),
      h('main', { class: 'stage wide' },
        h('p', { class: 'muted', style: { margin: 0 } }, t('hello', { name: user ? user.name : '' })),
        h('h1', {}, t('dashboard')),
        h('div', { class: 'dash-actions' },
          actionCard('/edit', 'sparkles', t('dash.quickNew'), 'accent'),
          aiOn ? actionCard('/edit?ai=1', 'light-bulb', t('dash.quickAi'), 'ai') : null,
          actionCard('/library', 'owl', t('dash.quickLib')),
          actionCard('/discover', 'compass', t('discover'))),
        h('div', { class: 'dash-stats' },
          statCard('classical-building', quizzes.length, t('dash.quizzes')),
          statCard('game-die', reports.length, t('dash.games'))),
        h('div', { class: 'hist-head' }, h('h2', {}, t('dash.history'))),
        reports.length
          ? h('div', { class: 'hist-list' }, reports.slice(0, 20).map(reportRow))
          : h('div', { class: 'empty card' }, h('p', {}, t('dash.noReports')),
            h('a', { class: 'btn btn-accent', href: '/library' }, t('dash.quickLib')))));
  }

  load();
})();
