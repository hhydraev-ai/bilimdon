/* Viktorinalar kutubxonasi */
(function () {
  'use strict';
  const { h, $, clear, typeIcon, toast, logo, api, download } = UI;
  const t = I18N.t;
  const app = $('#app');
  let quizzes = [];
  let user = null;
  let filter = '';

  I18N.onChange(() => draw());

  async function load() {
    user = await UI.requireUser();
    try {
      quizzes = await api('GET', '/api/quizzes');
    } catch (e) {
      toast(t('err.' + (e.message === 'auth' ? 'auth' : 'network')), 'bad');
      quizzes = [];
    }
    draw();
  }

  function draw() {
    clear(app);
    app.className = 'screen library';
    const fileInput = h('input', { type: 'file', accept: '.json,application/json', class: 'hidden', onchange: (e) => importFile(e.target.files[0]) });
    const search = h('input', { class: 'search', type: 'search', placeholder: t('search'), value: filter, oninput: (e) => { filter = e.target.value; drawGrid(); } });
    const grid = h('div', { class: 'quiz-grid' });
    app.append(
      h('header', { class: 'topbar' }, logo(), h('span', { class: 'spacer' }), h('a', { class: 'btn btn-ghost small', href: '/join' }, t('joinAGame')), I18N.switcher(), user ? UI.userMenu(user) : null),
      h('main', { class: 'stage wide' },
        h('div', { class: 'lib-head' },
          h('div', {}, h('p', { class: 'muted', style: { margin: 0 } }, t('hello', { name: user ? user.name : '' })), h('h1', {}, t('myQuizzes')), h('p', { class: 'muted' }, t('allFree'))),
          h('div', { class: 'lib-actions' },
            search,
            h('button', { class: 'btn btn-ghost', onclick: () => fileInput.click() }, '⬆ ', t('importJson')),
            h('a', { class: 'btn btn-accent', href: '/edit' }, '＋ ', t('newQuiz')))),
        fileInput,
        grid,
        h('p', { class: 'muted small credits-line' }, h('a', { href: '/credits.html' }, t('credits')))));
    drawGrid();

    function drawGrid() {
      clear(grid);
      const list = quizzes.filter((q) => !filter || q.title.toLowerCase().includes(filter.toLowerCase()));
      if (!list.length) {
        grid.append(h('div', { class: 'empty card' }, h('p', {}, t('noQuizzes')), h('a', { class: 'btn btn-accent', href: '/edit' }, t('createFirst'))));
        return;
      }
      list.forEach((q) => grid.append(card(q)));
    }
  }

  function card(q) {
    return h('article', { class: 'quiz-card' },
      h('div', { class: 'qc-cover', style: q.cover ? { backgroundImage: `url("${q.cover}")` } : null },
        h('span', { class: 'qc-count' }, t('nQuestions', { n: q.count }))),
      h('div', { class: 'qc-body' },
        h('h3', {}, q.title),
        q.description ? h('p', { class: 'muted clamp' }, q.description) : null,
        h('div', { class: 'qc-types' }, q.types.map((ty) => h('span', { title: t('type.' + ty) }, typeIcon(ty)))),
        q.problems ? h('p', { class: 'warn small' }, t('needsFix', { n: q.problems })) : null),
      h('div', { class: 'qc-actions' },
        h('a', { class: 'btn btn-accent' + (q.problems ? ' disabled' : ''), href: q.problems ? '/edit?id=' + q.id : '/host?quiz=' + q.id }, '▶ ', t('play')),
        h('a', { class: 'btn btn-ghost', href: '/edit?id=' + q.id }, t('edit')),
        h('details', { class: 'more' },
          h('summary', { class: 'btn btn-ghost', 'aria-label': t('more') }, '⋯'),
          h('div', { class: 'menu' },
            h('button', { onclick: () => duplicate(q) }, t('duplicate')),
            h('button', { onclick: () => exportQuiz(q) }, t('exportJson')),
            h('button', { class: 'danger', onclick: () => remove(q) }, t('delete'))))));
  }

  async function duplicate(q) {
    const full = await api('GET', '/api/quizzes/' + q.id);
    delete full.id;
    full.title = full.title + ' (' + t('copy') + ')';
    await api('POST', '/api/quizzes', full);
    toast(t('duplicated'));
    load();
  }

  async function exportQuiz(q) {
    const full = await api('GET', '/api/quizzes/' + q.id);
    delete full.problems;
    download(`${q.title.replace(/[^\p{L}\p{N}]+/gu, '-')}.bilimdon.json`, JSON.stringify(full, null, 2), 'application/json');
  }

  async function remove(q) {
    if (!confirm(t('deleteConfirm', { title: q.title }))) return;
    await api('DELETE', '/api/quizzes/' + q.id);
    toast(t('deleted'));
    load();
  }

  async function importFile(file) {
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      const items = Array.isArray(data) ? data : [data];
      for (const q of items) { delete q.id; await api('POST', '/api/quizzes', q); }
      toast(t('imported', { n: items.length }));
      load();
    } catch (e) {
      toast(t('err.badFile'), 'bad');
    }
  }

  load();
})();
