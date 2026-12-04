/* Kashfiyot: boshqa o'qituvchilarning ommaviy viktorinalari */
(function () {
  'use strict';
  const { h, $, clear, typeIcon, toast, logo, api } = UI;
  const t = I18N.t;
  const app = $('#app');
  let user = null;
  let items = [];
  let filter = new URLSearchParams(location.search).get('q') || '';

  I18N.onChange(() => draw());

  async function load() {
    user = await UI.requireUser();
    try {
      items = await api('GET', '/api/discover');
    } catch (e) {
      toast(t('err.' + (e.message === 'auth' ? 'auth' : 'network')), 'bad');
      items = [];
    }
    draw();
  }

  function draw() {
    clear(app);
    app.className = 'screen library discover-page';
    const search = h('input', { class: 'search', type: 'search', placeholder: t('disc.search'), value: filter, oninput: (e) => { filter = e.target.value; drawGrid(); } });
    const grid = h('div', { class: 'quiz-grid' });
    app.append(
      h('header', { class: 'topbar' }, logo(), h('span', { class: 'spacer' }),
        h('a', { class: 'btn btn-ghost small', href: '/library' }, t('myQuizzes')),
        I18N.switcher(), user ? UI.userMenu(user) : null),
      h('main', { class: 'stage wide' },
        h('div', { class: 'lib-head' },
          h('div', {}, h('h1', {}, h('span', { html: ART.icon('compass', 30) }), ' ', t('disc.title')),
            h('p', { class: 'muted' }, t('disc.lead'))),
          h('div', { class: 'lib-actions' }, search)),
        grid));
    drawGrid();

    function drawGrid() {
      clear(grid);
      const q = filter.trim().toLowerCase();
      const list = items.filter((x) => !q || (x.title + ' ' + (x.description || '')).toLowerCase().includes(q));
      if (!list.length) {
        grid.append(h('div', { class: 'empty card' },
          h('span', { class: 'empty-ic', html: ART.icon(items.length ? 'owl' : 'compass', 46) }),
          h('p', {}, t(items.length ? 'disc.noMatch' : 'disc.empty'))));
        return;
      }
      list.forEach((x) => grid.append(card(x)));
    }
  }

  function actions(q) {
    if (q.mine) {
      // O'zingizning ommaviy viktorinangiz: nusxa olish o'rniga ochish/o'ynash
      return [
        h('a', { class: 'btn btn-accent', href: '/host?quiz=' + q.id }, '▶ ', t('play')),
        h('a', { class: 'btn btn-ghost', href: '/edit?id=' + q.id }, t('edit')),
      ];
    }
    const label = h('span', {}, t('disc.copy'));
    const copyBtn = h('button', { class: 'btn btn-accent' }, '＋ ', label);
    copyBtn.onclick = async () => {
      copyBtn.disabled = true;
      label.textContent = t('disc.copying');
      try {
        const r = await api('POST', '/api/quizzes/' + q.id + '/copy', {});
        if (r && r.id) {
          toast(t('disc.copied'), 'good');
          location.href = '/edit?id=' + r.id;
          return;
        }
        throw new Error('fail');
      } catch (e) {
        toast(t('disc.copyFail'), 'bad');
        copyBtn.disabled = false;
        label.textContent = t('disc.copy');
      }
    };
    return [copyBtn];
  }

  function card(q) {
    return h('article', { class: 'quiz-card' + (q.mine ? ' is-mine' : '') },
      h('div', { class: 'qc-cover', style: q.cover ? { backgroundImage: `url("${q.cover}")` } : null },
        h('span', { class: 'qc-count' }, t('disc.countN', { n: q.count })),
        q.mine ? h('span', { class: 'qc-mine' }, t('disc.mine')) : null),
      h('div', { class: 'qc-body' },
        h('h3', {}, q.title),
        q.description ? h('p', { class: 'muted clamp' }, q.description) : null,
        h('p', { class: 'disc-owner muted small' },
          h('span', { html: ART.icon('owl', 16) }), ' ',
          t('disc.by', { name: q.mine ? t('disc.you') : (q.owner || '—') }), ' · ', t('langName.' + (q.lang || 'uz')))),
      h('div', { class: 'qc-actions' }, actions(q)));
  }

  load();
})();
