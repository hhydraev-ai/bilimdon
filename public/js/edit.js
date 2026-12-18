/* Viktorina muharriri */
(function () {
  'use strict';
  const { h, $, clear, COLORS, shapeFor, typeIcon, toast, logo, api, readFileAsDataURL, imageAspect } = UI;
  const t = I18N.t;
  const app = $('#app');
  const params = new URLSearchParams(location.search);
  const TYPES = ['quiz', 'truefalse', 'type', 'puzzle', 'slider', 'pin', 'poll', 'scale', 'wordcloud', 'open', 'slide'];
  const SCORED = ['quiz', 'truefalse', 'type', 'puzzle', 'slider', 'pin'];
  const TIMES = [5, 10, 15, 20, 30, 45, 60, 90, 120, 180, 240];

  let id = params.get('id') || '';
  let quiz = { title: '', description: '', cover: '', theme: 'default', bgImage: '', logo: '', lang: I18N.lang, public: false, questions: [] };
  let trState = 'none';
  let trReason = null;
  let aiOn = false;
  let cur = 0;
  let dirty = false;
  let saving = false;

  I18N.onChange(() => draw());
  window.addEventListener('beforeunload', (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });

  function defaults(type, base = {}) {
    const q = { type, text: base.text || '', image: base.image || '', time: type === 'slide' ? 0 : (base.time || 20), points: SCORED.includes(type) ? (base.points ?? 1) : 0 };
    if (!q.time && type !== 'slide') q.time = 20;
    switch (type) {
      case 'quiz': Object.assign(q, { options: base.options && base.options.length ? base.options.slice(0, 6) : ['', '', '', ''], correct: base.type === 'quiz' ? base.correct : [], multi: !!base.multi }); break;
      case 'poll': Object.assign(q, { options: base.options && base.options.length ? base.options.slice(0, 6) : ['', '', '', ''] }); break;
      case 'truefalse': q.correct = base.type === 'truefalse' ? base.correct : true; break;
      case 'type': q.accepted = base.accepted && base.accepted.length ? base.accepted : ['']; break;
      case 'puzzle': q.items = base.items && base.items.length ? base.items : ['', '', '', '']; break;
      case 'slider': Object.assign(q, { min: 0, max: 100, step: 1, correct: 50, tolerance: 0 }); break;
      case 'pin': Object.assign(q, { target: { x: 0.5, y: 0.5 }, radius: 0.08, aspect: base.aspect || 1.5 }); break;
      case 'scale': Object.assign(q, { low: '', high: '', steps: 5 }); break;
      default: break;
    }
    return q;
  }

  // Serverdagi tekshiruvning nusxasi
  function issues(q) {
    const out = [];
    if (!q.text.trim()) out.push('noText');
    if (q.type === 'quiz') {
      const filled = q.options.map((o, i) => (o.trim() ? i : -1)).filter((i) => i >= 0);
      if (filled.length < 2) out.push('fewOptions');
      if (!q.correct.some((i) => filled.includes(i))) out.push('noCorrect');
    }
    if (q.type === 'poll' && q.options.filter((o) => o.trim()).length < 2) out.push('fewOptions');
    if (q.type === 'type' && !q.accepted.some((a) => a.trim())) out.push('noAccepted');
    if (q.type === 'puzzle' && q.items.filter((o) => o.trim()).length < 2) out.push('fewItems');
    if (q.type === 'pin' && !q.image) out.push('noImage');
    return out;
  }

  const touch = () => { dirty = true; const b = $('#saveBtn'); if (b) b.classList.add('pulse'); };

  async function load() {
    await UI.requireUser();
    if (id) {
      try {
        const q = await api('GET', '/api/quizzes/' + id);
        quiz = { title: q.title, description: q.description, cover: q.cover, theme: q.theme || 'default', bgImage: q.bgImage || '', logo: q.logo || '', lang: q.lang || 'uz', public: !!q.public, questions: q.questions };
        trState = q.trState || 'none';
    trReason = q.trReason || null;
      } catch (e) {
        toast(t('err.notFound'), 'bad');
        id = '';
      }
    }
    const st = await api('GET', '/api/ai/status').catch(() => ({ enabled: false }));
    aiOn = !!st.enabled;
    if (!quiz.questions.length) quiz.questions.push(defaults('quiz'));
    draw();
    if (params.get('ai') === '1') openAi();
    if (trState === 'working') pollTr();
  }

  // ---------- tarjima holati ----------
  function trChip() {
    if (!aiOn || !id) return null;
    const label = { ready: 'tr.ready', working: 'tr.working', stale: 'tr.stale', none: 'tr.none', error: 'tr.error' }[trState] || 'tr.none';
    return h('button', {
      class: 'tr-chip tr-' + trState, title: t('tr.help'),
      onclick: async () => {
        if (dirty) { toast(t('saveFirst'), 'warn'); return; }
        trState = 'working';
        draw();
        try {
          const r = await api('POST', `/api/quizzes/${id}/translate`);
          trState = r.trState; trReason = r.trReason || null;
          if (trState === 'error') toast(t('err.' + (trReason === 'quota' ? 'aiQuota' : 'aiFailed')), 'bad');
        } catch (e) { trState = 'error'; toast(t('err.' + e.message), 'bad'); }
        draw();
      },
    }, h('span', { html: ART.icon('world-map', 20) }), t(label));
  }
  let pollT = null;
  function pollTr() {
    clearTimeout(pollT);
    pollT = setTimeout(async () => {
      if (!id) return;
      const q = await api('GET', '/api/quizzes/' + id).catch(() => null);
      if (!q) return;
      trState = q.trState; trReason = q.trReason || null;
      const chip = $('.tr-chip');
      if (chip) chip.replaceWith(trChip());
      if (trState === 'working') pollTr();
    }, 3000);
  }

  // ---------- AI bilan savollar yaratish ----------
  function openAi() {
    if (!aiOn) { toast(t('err.aiOff'), 'warn'); return; }
    const TYPES_AI = ['quiz', 'truefalse', 'type', 'puzzle', 'slider', 'poll'];
    const picked = new Set(['quiz', 'truefalse']);
    const f = (name, label, el) => h('label', { class: 'field' }, label, el);
    const topic = h('input', { maxlength: 300, placeholder: t('ai.topicPh') });
    const level = h('input', { maxlength: 80, placeholder: t('ai.levelPh') });
    const count = h('select', {}, [5, 8, 10, 12, 15, 20, 25, 30].map((n) => h('option', { value: n, selected: n === 10 }, n)));
    const diff = h('select', {}, ['easy', 'medium', 'hard'].map((d) => h('option', { value: d, selected: d === 'medium' }, t('ai.diff.' + d))));
    const lang = h('select', {}, ['uz', 'ru', 'en'].map((l) => h('option', { value: l, selected: l === (quiz.lang || 'uz') }, t('langName.' + l))));
    const notes = h('textarea', { rows: 2, maxlength: 1000, placeholder: t('ai.notesPh') });
    const source = h('textarea', { rows: 4, maxlength: 12000, placeholder: t('ai.sourcePh') });
    const types = h('div', { class: 'ai-types' }, TYPES_AI.map((ty) => h('label', { class: 'ai-type' + (picked.has(ty) ? ' on' : '') },
      h('input', { type: 'checkbox', checked: picked.has(ty), onchange: (e) => { if (e.target.checked) picked.add(ty); else picked.delete(ty); e.target.parentElement.classList.toggle('on', e.target.checked); } }),
      UI.typeIcon(ty), t('type.' + ty))));
    const mode = h('select', {}, h('option', { value: 'append' }, t('ai.append')), h('option', { value: 'replace' }, t('ai.replace')));
    // Sifat: tez (flash) yoki aniq (kuchliroq model) — tanlov eslab qolinadi
    let quality = 'fast';
    try { if (localStorage.getItem('qz.aiQuality') === 'accurate') quality = 'accurate'; } catch (e) { /* */ }
    const qHint = h('small', { class: 'muted ai-q-hint' });
    const qBtns = ['fast', 'accurate'].map((k) => h('button', { type: 'button', role: 'radio', class: 'ai-q-btn', onclick: () => { quality = k; try { localStorage.setItem('qz.aiQuality', k); } catch (e) { /* */ } drawQ(); } },
      h('span', { html: ART.icon(k === 'fast' ? 'high-voltage' : 'bullseye', 20) }), t('ai.q.' + k)));
    const drawQ = () => { qBtns.forEach((b, i) => { const on = ['fast', 'accurate'][i] === quality; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); }); qHint.textContent = t('ai.q.' + quality + 'Hint'); };
    drawQ();
    const qualityField = h('div', { class: 'field' }, t('ai.quality'), h('div', { class: 'ai-q', role: 'radiogroup', 'aria-label': t('ai.quality') }, qBtns), qHint);
    const status = h('p', { class: 'ai-status muted' });
    const go = h('button', { class: 'btn btn-accent btn-lg', onclick: async () => {
      if (!topic.value.trim() && !source.value.trim()) { status.textContent = t('err.aiNoTopic'); return; }
      go.disabled = true;
      box.classList.add('busy');
      status.textContent = t('ai.working');
      try {
        const want = Number(count.value);
        const { job } = await api('POST', '/api/ai/generate', { async: true, topic: topic.value, level: level.value, count: want, difficulty: diff.value, lang: lang.value, notes: notes.value, source: source.value, types: [...picked], quality });
        // Fon vazifasini so'rab turamiz: katta test bir necha daqiqa olishi mumkin
        const started = Date.now();
        let r = null;
        let netFails = 0;
        while (!r) {
          await new Promise((ok) => setTimeout(ok, 2500));
          if (!document.body.contains(box)) return; // oyna yopildi
          let st;
          try { st = await api('GET', '/api/ai/jobs/' + job); netFails = 0; } catch (err) {
            if (err.message === 'aiJobGone' || err.message === 'login' || ++netFails > 6) throw err;
            continue; // vaqtinchalik aloqa uzilishi — qayta so'raymiz
          }
          if (st.state === 'done') r = st.result;
          else if (st.state === 'error') throw new Error(st.error);
          else {
            const sec = Math.round((Date.now() - started) / 1000);
            status.textContent = t('ai.progress', { n: st.got, m: st.want, s: sec });
          }
          if (Date.now() - started > 10 * 60e3) throw new Error('aiFailed');
        }
        const blank = quiz.questions.length === 1 && !quiz.questions[0].text.trim();
        if (mode.value === 'replace' || blank) quiz.questions = r.questions;
        else quiz.questions.push(...r.questions);
        if (!quiz.title.trim()) quiz.title = r.title;
        quiz.lang = lang.value;
        cur = Math.max(0, quiz.questions.length - r.questions.length);
        touch();
        overlay.remove();
        draw();
        if (r.partial) toast(t('ai.partial', { n: r.partial.got, m: r.partial.want }), 'warn', 9000);
        else toast(t('ai.added', { n: r.questions.length }), 'good');
      } catch (e) {
        const k = 'err.' + e.message;
        status.textContent = t(k) === k ? t(/fetch|network|load/i.test(e.message) ? 'err.network' : 'err.aiFailed') : t(k);
        go.disabled = false;
        box.classList.remove('busy');
      }
    } }, h('span', { html: ART.icon('sparkles', 24) }), t('ai.generate'));
    const box = h('div', { class: 'card ai-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('ai.title') },
      h('div', { class: 'ai-head' }, h('span', { html: ART.icon('light-bulb', 44) }), h('div', {}, h('h2', {}, t('ai.title')), h('p', { class: 'muted' }, t('ai.lead'))),
        h('button', { class: 'icon-btn ai-close', 'aria-label': t('cancel'), onclick: () => overlay.remove() }, '✕')),
      f('topic', t('ai.topic'), topic),
      h('div', { class: 'grid3' }, f('level', t('ai.level'), level), f('count', t('ai.count'), count), f('diff', t('ai.difficulty'), diff)),
      h('div', { class: 'field' }, t('ai.types'), types),
      f('notes', t('ai.notes'), notes),
      h('details', { class: 'ai-src' }, h('summary', {}, t('ai.fromText')), source),
      h('div', { class: 'grid3' }, f('lang', t('ai.lang'), lang), f('mode', t('ai.where'), mode), qualityField),
      status,
      h('div', { class: 'ai-actions' }, h('button', { class: 'btn btn-ghost', onclick: () => overlay.remove() }, t('cancel')), go),
      h('p', { class: 'muted small' }, t('ai.check')));
    const overlay = h('div', { class: 'modal-overlay', onclick: (e) => { if (e.target === overlay) overlay.remove(); } }, box);
    document.body.appendChild(overlay);
    setTimeout(() => topic.focus(), 50);
  }

  function openCsv() {
    const headers = [t('csv.hNum'), t('csv.hText'), t('csv.hA1'), t('csv.hA2'), t('csv.hA3'), t('csv.hA4'), t('csv.hTime'), t('csv.hCorrect')];
    const mode = h('select', {}, h('option', { value: 'append' }, t('ai.append')), h('option', { value: 'replace' }, t('ai.replace')));
    const status = h('p', { class: 'ai-status muted' });
    const fileInput = h('input', { type: 'file', accept: '.csv,text/csv', class: 'hidden', onchange: (e) => { const f = e.target.files[0]; if (f) readCsv(f); } });

    function readCsv(file) {
      const reader = new FileReader();
      reader.onerror = () => { status.textContent = t('csv.readErr'); };
      reader.onload = () => {
        try {
          const rows = QWCSV.parse(String(reader.result));
          const { questions, errors } = QWCSV.rowsToQuestions(rows, { defaultTime: 20 });
          if (!questions.length) {
            status.className = 'ai-status bad';
            status.textContent = errors.length ? t('csv.allBad', { n: errors.length }) : t('csv.empty');
            return;
          }
          const blank = quiz.questions.length === 1 && !quiz.questions[0].text.trim();
          if (mode.value === 'replace' || blank) quiz.questions = questions.map((q) => defaults('quiz', q));
          else quiz.questions.push(...questions.map((q) => defaults('quiz', q)));
          cur = Math.max(0, quiz.questions.length - questions.length);
          touch();
          overlay.remove();
          draw();
          if (errors.length) toast(t('csv.doneSome', { n: questions.length, e: errors.length }), 'warn', 8000);
          else toast(t('csv.done', { n: questions.length }), 'good');
        } catch (err) {
          status.className = 'ai-status bad';
          status.textContent = t('csv.readErr');
        }
      };
      reader.readAsText(file);
    }

    const box = h('div', { class: 'card ai-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('csv.title') },
      h('div', { class: 'ai-head' }, h('span', { class: 'csv-emoji' }, '📄'),
        h('div', {}, h('h2', {}, t('csv.title')), h('p', { class: 'muted' }, t('csv.lead'))),
        h('button', { class: 'icon-btn ai-close', 'aria-label': t('cancel'), onclick: () => overlay.remove() }, '✕')),
      h('ol', { class: 'csv-steps' },
        h('li', {}, t('csv.step1')),
        h('li', {}, t('csv.step2')),
        h('li', {}, t('csv.step3'))),
      h('div', { class: 'csv-actions' },
        h('button', { class: 'btn btn-dark', onclick: () => UI.download('quizaru-shablon.csv', QWCSV.template(headers), 'text/csv;charset=utf-8') },
          '⬇ ', t('csv.download')),
        h('div', { class: 'field inline' }, t('ai.where'), mode)),
      status,
      h('div', { class: 'ai-actions' },
        h('button', { class: 'btn btn-ghost', onclick: () => overlay.remove() }, t('cancel')),
        h('button', { class: 'btn btn-accent btn-lg', onclick: () => fileInput.click() }, '⬆ ', t('csv.upload'))),
      fileInput,
      h('p', { class: 'muted small' }, t('csv.note')));
    const overlay = h('div', { class: 'modal-overlay', onclick: (e) => { if (e.target === overlay) overlay.remove(); } }, box);
    document.body.appendChild(overlay);
  }

  async function save() {
    if (saving) return;
    saving = true;
    const clean = JSON.parse(JSON.stringify(quiz));
    clean.questions.forEach((q) => { if (q.accepted) q.accepted = q.accepted.filter((a) => a.trim()); });
    try {
      const res = id ? await api('PUT', '/api/quizzes/' + id, clean) : await api('POST', '/api/quizzes', clean);
      id = res.id;
      history.replaceState(null, '', '/edit?id=' + id);
      dirty = false;
      trState = res.trState || trState;
      if (trState === 'working') pollTr();
      toast(res.problems.length ? t('savedWithProblems', { n: res.problems.length }) : t('saved'), res.problems.length ? 'warn' : 'good');
      draw();
    } catch (e) {
      toast(t('err.' + (e.message === 'auth' ? 'auth' : 'saveFailed')), 'bad');
    }
    saving = false;
  }

  // ---------- chizish ----------
  function draw() {
    clear(app);
    app.className = 'screen editor';
    const q = quiz.questions[cur];
    const titleInput = h('input', { class: 'title-input', placeholder: t('quizTitle'), value: quiz.title, maxlength: 100, oninput: (e) => { quiz.title = e.target.value; touch(); } });
    app.append(
      h('header', { class: 'topbar' }, logo(),
        h('a', { class: 'btn btn-ghost small', href: '/library', onclick: (e) => { if (dirty && !confirm(t('unsavedLeave'))) e.preventDefault(); } }, '← ', t('backLibrary')),
        titleInput,
        h('span', { class: 'spacer' }),
        trChip(),
        aiOn ? h('button', { class: 'btn btn-ai small', onclick: openAi }, h('span', { html: ART.icon('sparkles', 20) }), t('ai.button')) : null,
        h('button', { class: 'btn btn-ghost small', onclick: openCsv }, '📄 ', t('csv.button')),
        id ? h('a', { class: 'btn btn-ghost small', href: '/host?quiz=' + id, onclick: (e) => { if (dirty) { e.preventDefault(); toast(t('saveFirst'), 'warn'); } } }, '▶ ', t('play')) : null,
        h('button', { id: 'saveBtn', class: 'btn btn-accent' + (dirty ? ' pulse' : ''), onclick: save }, t('save')),
        I18N.switcher()),
      h('div', { class: 'ed-layout' },
        h('aside', { class: 'ed-side' }, settingsBox(), qList()),
        h('section', { class: 'ed-main' }, q ? questionEditor(q) : null)));
  }

  // Vaqtni barcha savollarga birdan qo'yish (slaydlardan tashqari)
  const timeOpts = (cur) => (TIMES.includes(cur) || !cur ? TIMES : [...TIMES, cur].sort((a, b) => a - b));
  function setAllTimes(sec) {
    let n = 0;
    for (const q of quiz.questions) if (q.type !== 'slide') { q.time = sec; n++; }
    touch();
    draw();
    toast(t('timeAllDone', { n, s: sec }), 'good');
  }

  function settingsBox() {
    const coverInput = h('input', { type: 'file', accept: 'image/*', class: 'hidden', onchange: async (e) => { quiz.cover = await readFileAsDataURL(e.target.files[0], 900); touch(); draw(); } });
    return h('details', { class: 'card ed-settings' },
      h('summary', {}, '⚙ ', t('quizSettings')),
      h('label', { class: 'field' }, t('description'),
        h('textarea', { rows: 3, maxlength: 500, value: quiz.description, oninput: (e) => { quiz.description = e.target.value; touch(); } })),
      h('div', { class: 'field' }, t('cover'),
        quiz.cover ? h('img', { class: 'cover-prev', src: quiz.cover, alt: '' }) : null,
        h('div', { class: 'row' },
          h('button', { class: 'btn btn-ghost small', onclick: () => coverInput.click() }, t('uploadImage')),
          quiz.cover ? h('button', { class: 'btn btn-ghost small', onclick: () => { quiz.cover = ''; touch(); draw(); } }, t('remove')) : null),
        coverInput),
      h('label', { class: 'field' }, t('quizLang'),
        h('select', { onchange: (e) => { quiz.lang = e.target.value; touch(); } },
          ['uz', 'ru', 'en'].map((l) => h('option', { value: l, selected: (quiz.lang || 'uz') === l }, t('langName.' + l))))),
      (() => {
        const common = quiz.questions.filter((q) => q.type !== 'slide').map((q) => q.time);
        const same = common.length && common.every((x) => x === common[0]) ? common[0] : 0;
        const sel = h('select', {}, !same ? h('option', { value: '', selected: true }, t('timeMixed')) : null,
          timeOpts(same).map((sec) => h('option', { value: sec, selected: sec === same }, t('seconds', { n: sec }))));
        return h('div', { class: 'field' }, t('timeAllLabel'),
          h('div', { class: 'row time-all' }, sel,
            h('button', { class: 'btn btn-primary small', onclick: () => { if (sel.value) setAllTimes(Number(sel.value)); } }, t('timeApply'))));
      })(),
      h('label', { class: 'field' }, t('themeTitle'),
        h('select', { onchange: (e) => { quiz.theme = e.target.value; touch(); } },
          ['default', 'newyear', 'space', 'navruz', 'winter', 'ornament', 'sea'].map((th) => h('option', { value: th, selected: quiz.theme === th }, t('theme.' + th))))),
      h('label', { class: 'field pub-field' },
        h('span', { class: 'row pub-row' },
          h('input', { type: 'checkbox', checked: !!quiz.public, onchange: (e) => { quiz.public = e.target.checked; touch(); } }),
          h('span', {}, t('publicLabel'))),
        h('small', { class: 'muted' }, t('publicHint'))),
      imageField('bgImage', t('bgImage'), 1920),
      imageField('logo', t('logoImage'), 600));
  }

  function imageField(key, label, maxW) {
    const input = h('input', { type: 'file', accept: 'image/*', class: 'hidden', onchange: async (e) => { quiz[key] = await readFileAsDataURL(e.target.files[0], maxW); touch(); draw(); } });
    return h('div', { class: 'field' }, label,
      quiz[key] ? h('img', { class: 'cover-prev', src: quiz[key], alt: '' }) : null,
      h('div', { class: 'row' },
        h('button', { class: 'btn btn-ghost small', onclick: () => input.click() }, t('uploadImage')),
        quiz[key] ? h('button', { class: 'btn btn-ghost small', onclick: () => { quiz[key] = ''; touch(); draw(); } }, t('remove')) : null),
      input);
  }

  function qList() {
    const addMenu = h('div', { class: 'type-picker hidden' }, TYPES.map((ty) => h('button', {
      onclick: () => { quiz.questions.splice(cur + 1, 0, defaults(ty)); cur++; touch(); draw(); },
    }, typeIcon(ty), h('span', {}, t('type.' + ty)))));
    return h('div', { class: 'q-list-wrap' },
      h('ol', { class: 'q-list' }, quiz.questions.map((q, i) => {
        const bad = issues(q).length;
        return h('li', { class: i === cur ? 'on' : '' },
          h('button', { class: 'q-item', onclick: () => { cur = i; draw(); } },
            h('span', { class: 'q-n' }, i + 1),
            typeIcon(q.type),
            h('span', { class: 'q-snip' }, q.text || t('type.' + q.type)),
            bad ? h('span', { class: 'q-bad', title: t('hasProblems') }, '!') : null),
          i === cur ? h('div', { class: 'q-tools' },
            h('button', { title: t('moveUp'), 'aria-label': t('moveUp'), disabled: i === 0, onclick: () => move(i, -1) }, '▲'),
            h('button', { title: t('moveDown'), 'aria-label': t('moveDown'), disabled: i === quiz.questions.length - 1, onclick: () => move(i, 1) }, '▼'),
            h('button', { title: t('duplicate'), 'aria-label': t('duplicate'), onclick: () => { quiz.questions.splice(i + 1, 0, JSON.parse(JSON.stringify(q))); cur = i + 1; touch(); draw(); } }, '⧉'),
            h('button', { title: t('delete'), 'aria-label': t('delete'), class: 'danger', onclick: () => delQ(i) }, '🗑')) : null);
      })),
      h('button', { class: 'btn btn-dark btn-block', onclick: () => addMenu.classList.toggle('hidden') }, '＋ ', t('addQuestion')),
      addMenu);
  }

  function move(i, dir) {
    const j = i + dir;
    [quiz.questions[i], quiz.questions[j]] = [quiz.questions[j], quiz.questions[i]];
    cur = j;
    touch();
    draw();
  }

  function delQ(i) {
    if (quiz.questions.length === 1) { toast(t('needOneQuestion'), 'warn'); return; }
    if (!confirm(t('deleteQuestion'))) return;
    quiz.questions.splice(i, 1);
    cur = Math.min(cur, quiz.questions.length - 1);
    touch();
    draw();
  }

  function questionEditor(q) {
    const set = (k, v, redraw) => { q[k] = v; touch(); if (redraw) draw(); else refreshList(); };
    const imgInput = h('input', { type: 'file', accept: 'image/*', class: 'hidden', onchange: async (e) => {
      const f = e.target.files[0];
      if (!f) return;
      q.image = await readFileAsDataURL(f);
      if (q.type === 'pin') q.aspect = await imageAspect(q.image);
      touch();
      draw();
    } });
    const probs = issues(q);
    return h('div', { class: 'qedit' },
      h('div', { class: 'qedit-bar' },
        h('label', { class: 'field inline' }, t('questionType'),
          h('select', { onchange: (e) => { quiz.questions[cur] = defaults(e.target.value, q); touch(); draw(); } },
            TYPES.map((ty) => h('option', { value: ty, selected: ty === q.type }, t('type.' + ty))))),
        q.type !== 'slide' ? h('div', { class: 'time-group' },
          h('label', { class: 'field inline' }, t('timeLimit'),
            h('select', { onchange: (e) => set('time', Number(e.target.value)) },
              timeOpts(q.time).map((s) => h('option', { value: s, selected: s === q.time }, t('seconds', { n: s }))))),
          quiz.questions.length > 1 ? h('button', { class: 'btn btn-ghost small time-all-btn', title: t('timeApplyAllHint'), onclick: () => setAllTimes(q.time) }, '⏱ ', t('timeApplyAll')) : null) : null,
        SCORED.includes(q.type) ? h('label', { class: 'field inline' }, t('pointsLabel'),
          h('select', { onchange: (e) => set('points', Number(e.target.value)) },
            [[1, t('pts.standard')], [2, t('pts.double')], [0, t('pts.none')]].map(([v, l]) => h('option', { value: v, selected: v === q.points }, l)))) : null),
      h('p', { class: 'type-help muted' }, typeIcon(q.type), t('typeHelp.' + q.type)),
      h('textarea', { class: 'qtext-input', rows: 2, maxlength: 300, placeholder: t('questionText'), value: q.text, oninput: (e) => set('text', e.target.value) }),
      h('div', { class: 'img-zone' + (q.image ? ' has' : '') },
        q.image ? h('img', { src: q.image, alt: '' }) : h('span', { class: 'muted' }, q.type === 'pin' ? t('pinNeedsImage') : t('optionalImage')),
        h('div', { class: 'row' },
          h('button', { class: 'btn btn-ghost small', onclick: () => imgInput.click() }, q.image ? t('changeImage') : t('uploadImage')),
          q.image ? h('button', { class: 'btn btn-ghost small', onclick: () => set('image', '', true) }, t('remove')) : null),
        imgInput),
      typeFields(q, set),
      probs.length ? h('ul', { class: 'warn-list' }, probs.map((p) => h('li', {}, t('problem.' + p)))) : null);
  }

  function refreshList() {
    const side = $('.ed-side .q-list-wrap');
    if (side) side.replaceWith(qList());
  }

  function typeFields(q, set) {
    switch (q.type) {
      case 'quiz':
      case 'poll':
        return optionsEditor(q);
      case 'truefalse':
        return h('div', { class: 'tf-edit' }, [true, false].map((v, i) => h('button', {
          class: 'answer' + (q.correct === v ? ' picked' : ''), style: { background: COLORS[i + 1] },
          onclick: () => set('correct', v, true),
        }, shapeFor(i + 1), h('span', { class: 'atext' }, v ? t('true') : t('false')), q.correct === v ? h('span', { class: 'tick' }, '✔') : null)),
        h('p', { class: 'muted small' }, t('tfHint')));
      case 'type':
        return listEditor(q, 'accepted', 10, 40, t('acceptedAnswer'), t('typeAcceptHint'));
      case 'puzzle':
        return listEditor(q, 'items', 6, 80, t('puzzleItem'), t('puzzleHint'), true);
      case 'slider':
        return h('div', { class: 'grid5' },
          ['min', 'max', 'step', 'correct', 'tolerance'].map((k) => h('label', { class: 'field' }, t('slider.' + k),
            h('input', { type: 'number', value: q[k], step: 'any', oninput: (e) => set(k, Number(e.target.value)) }))));
      case 'pin':
        return pinEditor(q, set);
      case 'scale':
        return h('div', { class: 'grid3' },
          h('label', { class: 'field' }, t('scaleLow'), h('input', { value: q.low, maxlength: 40, oninput: (e) => set('low', e.target.value) })),
          h('label', { class: 'field' }, t('scaleHigh'), h('input', { value: q.high, maxlength: 40, oninput: (e) => set('high', e.target.value) })),
          h('label', { class: 'field' }, t('scaleSteps'), h('select', { onchange: (e) => set('steps', Number(e.target.value)) },
            [3, 4, 5, 6, 7, 8, 9, 10].map((n) => h('option', { value: n, selected: n === q.steps }, n)))));
      default:
        return null;
    }
  }

  function optionsEditor(q) {
    const isQuiz = q.type === 'quiz';
    return h('div', { class: 'opt-edit' },
      h('div', { class: 'opt-grid' }, q.options.map((o, i) => {
        const ok = isQuiz && q.correct.includes(i);
        return h('div', { class: 'opt-row-ed', style: { background: COLORS[i % 6] } },
          shapeFor(i),
          h('input', { value: o, maxlength: 120, placeholder: t('answerN', { n: i + 1 }) + (i < 2 ? '' : ' ' + t('optional')), oninput: (e) => { q.options[i] = e.target.value; touch(); refreshList(); } }),
          isQuiz ? h('button', {
            class: 'correct-toggle' + (ok ? ' on' : ''), title: t('markCorrect'), 'aria-label': t('markCorrect'), 'aria-pressed': ok,
            onclick: () => {
              if (ok) q.correct = q.correct.filter((x) => x !== i);
              else q.correct = q.multi ? [...q.correct, i] : [i];
              touch();
              draw();
            },
          }, '✔') : null,
          q.options.length > 2 ? h('button', { class: 'opt-del', title: t('remove'), 'aria-label': t('remove'), onclick: () => {
            q.options.splice(i, 1);
            if (isQuiz) q.correct = q.correct.filter((x) => x !== i).map((x) => (x > i ? x - 1 : x));
            touch();
            draw();
          } }, '×') : null);
      })),
      h('div', { class: 'row' },
        q.options.length < 6 ? h('button', { class: 'btn btn-ghost small', onclick: () => { q.options.push(''); touch(); draw(); } }, '＋ ', t('addOption')) : null,
        isQuiz ? h('label', { class: 'opt-row' }, h('input', { type: 'checkbox', checked: q.multi, onchange: (e) => {
          q.multi = e.target.checked;
          if (!q.multi && q.correct.length > 1) q.correct = q.correct.slice(0, 1);
          touch();
          draw();
        } }), t('multiCorrect')) : null));
  }

  function listEditor(q, key, max, maxLen, label, hint, ordered) {
    const arr = q[key];
    return h('div', { class: 'list-edit' },
      h('p', { class: 'muted small' }, hint),
      h(ordered ? 'ol' : 'ul', { class: 'le-list' }, arr.map((v, i) => h('li', { style: ordered ? { borderLeftColor: COLORS[i % 6] } : null },
        h('input', { value: v, maxlength: maxLen, placeholder: `${label} ${i + 1}`, oninput: (e) => { arr[i] = e.target.value; touch(); refreshList(); } }),
        ordered ? h('button', { disabled: i === 0, 'aria-label': t('moveUp'), onclick: () => { [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]]; touch(); draw(); } }, '▲') : null,
        ordered ? h('button', { disabled: i === arr.length - 1, 'aria-label': t('moveDown'), onclick: () => { [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]]; touch(); draw(); } }, '▼') : null,
        arr.length > (ordered ? 2 : 1) ? h('button', { 'aria-label': t('remove'), onclick: () => { arr.splice(i, 1); touch(); draw(); } }, '×') : null))),
      arr.length < max ? h('button', { class: 'btn btn-ghost small', onclick: () => { arr.push(''); touch(); draw(); } }, '＋ ', t('addMore')) : null);
  }

  function pinEditor(q, set) {
    if (!q.image) return h('p', { class: 'warn' }, t('pinNeedsImage'));
    const target = h('span', { class: 'pin-target', style: { left: q.target.x * 100 + '%', top: q.target.y * 100 + '%', width: q.radius * 200 + '%', paddingBottom: q.radius * 200 + '%' } });
    const img = h('img', { src: q.image, alt: '', draggable: false });
    const box = h('div', { class: 'pin-box editable' }, img, target);
    box.addEventListener('click', (e) => {
      const r = img.getBoundingClientRect();
      q.target = { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) };
      target.style.left = q.target.x * 100 + '%';
      target.style.top = q.target.y * 100 + '%';
      touch();
    });
    const radius = h('input', { type: 'range', min: 0.02, max: 0.3, step: 0.01, value: q.radius, oninput: (e) => {
      q.radius = Number(e.target.value);
      target.style.width = q.radius * 200 + '%';
      target.style.paddingBottom = q.radius * 200 + '%';
      touch();
    } });
    return h('div', { class: 'pin-edit' }, h('p', { class: 'muted small' }, t('pinEditHint')), box, h('label', { class: 'field' }, t('pinRadius'), radius));
  }

  load();
})();
