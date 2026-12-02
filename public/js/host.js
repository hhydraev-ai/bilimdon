/* Boshlovchi ekrani: rejim tanlash, lobby, savollar, natijalar, reyting, podium */
(function () {
  'use strict';
  const { h, $, clear, COLORS, shapeFor, svgIcon, typeIcon, sound, clock, countdown, toast, fmt, logo, download, api } = UI;
  const t = I18N.t;
  const app = $('#app');
  const params = new URLSearchParams(location.search);
  const quizId = params.get('quiz') || '';
  const SAVE_KEY = 'bd.host';

  let socket = null;
  let game = null; // { pin, hostToken, joinUrl, qr, opts, title, total }
  let players = [];
  let locked = false;
  let phase = null; // oxirgi phase payload
  let stopTimer = null;
  let lastRender = null;
  let countEl = null;

  I18N.onChange(() => lastRender && lastRender());
  const render = (fn) => { lastRender = fn; fn(); };

  // ---------- qobiq ----------
  function frame(cls, body, extra = []) {
    if (stopTimer) { stopTimer(); stopTimer = null; }
    clear(app);
    app.className = 'screen ' + cls;
    const soundBtn = h('button', { class: 'icon-btn', title: t('sound'), 'aria-label': t('sound'), onclick: () => { sound.muted = !sound.muted; soundBtn.textContent = sound.muted ? '🔇' : '🔊'; } }, sound.muted ? '🔇' : '🔊');
    const fsBtn = h('button', { class: 'icon-btn', title: t('fullscreen'), 'aria-label': t('fullscreen'), onclick: () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {})) }, '⛶');
    app.append(
      h('header', { class: 'topbar host-top' },
        logo(),
        game ? h('span', { class: 'top-pin' }, t('pin'), ': ', h('b', {}, game.pin)) : null,
        h('span', { class: 'spacer' }),
        extra,
        soundBtn, fsBtn, I18N.switcher()),
      h('main', { class: 'stage' }, body));
  }

  // ---------- sozlash ----------
  async function renderSetup() {
    if (!quizId) { location.href = '/library'; return; }
    await UI.adminKey();
    let quiz;
    try { quiz = await api('GET', '/api/quizzes/' + quizId); } catch (e) {
      render(() => frame('setup', h('div', { class: 'card' }, h('h2', {}, t('err.notFound')), h('a', { class: 'btn btn-dark', href: '/library' }, t('backLibrary')))));
      return;
    }
    const opts = { mode: 'classic', teams: 2, showOnDevices: true, shuffle: false, streak: true, lateJoin: true };
    render(() => {
      const modes = ['classic', 'accuracy', 'team', 'self'];
      const icons = { classic: '⚡', accuracy: '🎯', team: '👥', self: '🧭' };
      const teamsRow = h('label', { class: 'opt-row teams-row' }, t('teamCount'),
        h('select', { onchange: (e) => { opts.teams = Number(e.target.value); } },
          [2, 3, 4, 5, 6].map((n) => h('option', { value: n, selected: n === opts.teams }, n))));
      const cards = h('div', { class: 'mode-grid' }, modes.map((m) => h('button', {
        class: 'mode-card' + (opts.mode === m ? ' on' : ''), 'aria-pressed': opts.mode === m,
        onclick: (e) => {
          opts.mode = m;
          cards.querySelectorAll('.mode-card').forEach((c) => { c.classList.remove('on'); c.setAttribute('aria-pressed', 'false'); });
          e.currentTarget.classList.add('on');
          e.currentTarget.setAttribute('aria-pressed', 'true');
          teamsRow.classList.toggle('hidden', m !== 'team');
        },
      }, h('span', { class: 'mode-ico' }, icons[m]), h('b', {}, t('modeName.' + m)), h('small', {}, t('modeDesc.' + m)))));
      teamsRow.classList.toggle('hidden', opts.mode !== 'team');
      const toggle = (key, label) => h('label', { class: 'opt-row' },
        h('input', { type: 'checkbox', checked: opts[key], onchange: (e) => { opts[key] = e.target.checked; } }), label);
      const problemsBox = quiz.problems && quiz.problems.length
        ? h('div', { class: 'warn' }, t('quizHasProblems'), ' ', h('a', { href: '/edit?id=' + quiz.id }, t('fixInEditor')))
        : null;
      const startBtn = h('button', { class: 'btn btn-accent btn-lg', disabled: !!problemsBox, onclick: () => create(quiz, opts, startBtn) }, t('openLobby'));
      frame('setup', h('div', { class: 'setup' },
        h('div', { class: 'setup-head' },
          h('p', { class: 'muted' }, t('youHost')),
          h('h1', {}, quiz.title),
          h('p', { class: 'muted' }, t('nQuestions', { n: quiz.questions.length }))),
        problemsBox,
        h('h3', {}, t('chooseMode')),
        cards,
        h('div', { class: 'card opts' },
          h('h3', {}, t('options')),
          teamsRow,
          toggle('showOnDevices', t('opt.showOnDevices')),
          toggle('shuffle', t('opt.shuffle')),
          toggle('streak', t('opt.streak')),
          toggle('lateJoin', t('opt.lateJoin'))),
        h('div', { class: 'setup-actions' }, h('a', { class: 'btn btn-ghost', href: '/library' }, t('backLibrary')), startBtn)));
    });
  }

  function connect() {
    if (socket) return;
    socket = io({ transports: ['websocket', 'polling'] });
    socket.on('connect', () => {
      app.classList.remove('offline');
      if (game) socket.emit('host:rejoin', { pin: game.pin, hostToken: game.hostToken }, (r) => {
        if (!r || r.error) { sessionStorage.removeItem(SAVE_KEY); game = null; phase = null; toast(t('err.gameGone'), 'bad'); renderSetup(); return; }
        Object.assign(game, r);
        if (!phase) { phase = { phase: 'lobby' }; render(renderLobby); }
      });
    });
    socket.on('disconnect', () => app.classList.add('offline'));
    socket.on('lobby', (d) => {
      const before = players.length;
      players = d.players;
      locked = d.locked;
      if (players.length > before) sound.join();
      if (!phase || phase.phase === 'lobby') render(renderLobby);
      if (phase && phase.self && phase.phase === 'running') return;
      const pc = $('.player-count');
      if (pc) pc.textContent = String(players.length);
    });
    socket.on('phase', (d) => {
      phase = d;
      clock.sync(d.serverNow);
      switch (d.phase) {
        case 'ready': return render(() => renderReady(d));
        case 'question': return render(() => renderQuestion(d));
        case 'result': return render(() => renderResult(d));
        case 'scoreboard': return render(() => renderScoreboard(d));
        case 'running': return render(() => renderRunning(d));
        case 'podium': return render(() => renderPodium(d));
        default: return undefined;
      }
    });
    socket.on('answerCount', (d) => {
      if (countEl) countEl.textContent = String(d.answered);
      sound.join();
    });
  }

  function create(quiz, opts, btn) {
    sound.unlock();
    btn.disabled = true;
    connect();
    socket.emit('host:create', { quizId: quiz.id, options: opts, key: sessionStorage.getItem('bd.key') || '' }, (r) => {
      btn.disabled = false;
      if (!r || r.error) { toast(t('err.' + ((r && r.error) || 'network')), 'bad'); return; }
      game = { pin: r.pin, hostToken: r.hostToken, joinUrl: r.joinUrl, qr: r.qr, opts: r.opts, title: r.title, total: r.total };
      sessionStorage.setItem(SAVE_KEY, JSON.stringify({ pin: game.pin, hostToken: game.hostToken, quiz: quizId }));
      phase = { phase: 'lobby' };
      render(renderLobby);
    });
  }

  const emit = (ev, data = {}) => new Promise((res) => socket.emit(ev, data, (r) => {
    if (r && r.error) toast(t('err.' + r.error), 'bad');
    res(r);
  }));

  function endBtn() {
    return h('button', { class: 'btn btn-ghost small', onclick: () => { if (confirm(t('endConfirm'))) emit('host:end'); } }, t('endGame'));
  }

  // ---------- lobby ----------
  function renderLobby() {
    const url = game.joinUrl.replace(/\/\?pin=\d+$/, '');
    const list = h('div', { class: 'players' }, players.length
      ? players.map((p) => h('button', {
        class: 'chip' + (p.connected ? '' : ' off'), title: t('kick'),
        style: p.team !== null && p.team !== undefined ? { background: COLORS[p.team % 6] } : null,
        onclick: () => { if (confirm(t('kickConfirm', { name: p.name }))) emit('host:kick', { playerId: p.id }); },
      }, p.name))
      : h('p', { class: 'muted waiting' }, t('waitingPlayers')));
    const teams = game.opts.mode === 'team'
      ? h('div', { class: 'team-legend' }, Array.from({ length: game.opts.teams }, (_, i) => h('span', { class: 'team-chip', style: { background: COLORS[i % 6] } }, t('team.' + i), ' · ', players.filter((p) => p.team === i).length)))
      : null;
    frame('lobby-host', h('div', { class: 'lobby' },
      h('section', { class: 'join-panel' },
        h('div', { class: 'join-steps' },
          h('p', {}, t('joinStep1')), h('p', { class: 'join-url' }, url),
          h('p', {}, t('joinStep2'))),
        h('div', { class: 'pin-big', 'aria-label': t('pin') }, game.pin.slice(0, 3), ' ', game.pin.slice(3)),
        h('img', { class: 'qr', src: game.qr, alt: t('qrAlt') }),
        h('p', { class: 'muted small' }, t('orScan'))),
      h('section', { class: 'lobby-side' },
        h('div', { class: 'lobby-bar' },
          h('span', { class: 'count-badge' }, '👤 ', h('b', { class: 'player-count' }, players.length)),
          h('span', { class: 'mode-pill' }, t('modeName.' + game.opts.mode)),
          h('span', { class: 'spacer' }),
          h('button', { class: 'btn btn-ghost small', onclick: () => emit('host:lock', { locked: !locked }) }, locked ? '🔒 ' + t('unlock') : '🔓 ' + t('lock')),
          h('button', { class: 'btn btn-accent', disabled: !players.length, onclick: () => emit('host:start').then(() => sound.go()) }, t('start'))),
        teams,
        list)), [h('button', { class: 'btn btn-ghost small', onclick: closeGame }, t('cancel'))]);
  }

  function closeGame() {
    if (!confirm(t('closeConfirm'))) return;
    emit('host:close').then(() => { sessionStorage.removeItem(SAVE_KEY); location.href = '/library'; });
  }

  // ---------- savol oldidan ----------
  function renderReady(d) {
    const bar = h('div', { class: 'ready-bar' }, h('i'));
    frame('ready-host', h('div', { class: 'ready-host-box' },
      h('p', { class: 'qcounter' }, t('questionOf', { n: d.index + 1, total: d.total })),
      h('div', { class: 'type-badge' }, typeIcon(d.question.type), t('type.' + d.question.type)),
      h('h1', { class: 'qtitle' }, d.question.text || ''),
      bar), [endBtn()]);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      bar.firstChild.style.transitionDuration = (d.readyMs || 4000) + 'ms';
      bar.firstChild.style.width = '100%';
    }));
  }

  // ---------- savol ----------
  function optionTiles(q, { counts = null, correct = null } = {}) {
    return h('div', { class: 'host-answers n' + q.options.length },
      q.options.map((o, pos) => h('div', {
        class: 'answer static' + (correct ? (correct.includes(o.id) ? ' is-correct' : ' is-wrong') : ''),
        style: { background: COLORS[pos % 6] },
      }, shapeFor(pos), h('span', { class: 'atext' }, o.text), counts ? h('b', { class: 'acount' }, counts[o.id]) : null,
      correct && correct.includes(o.id) ? h('span', { class: 'tick' }, '✔') : null)));
  }

  function renderQuestion(d) {
    const q = d.question;
    countEl = h('b', {}, d.answered || 0);
    const timer = h('div', { class: 'timer-circle' }, q.time ? String(Math.ceil(clock.left(d.endsAt) / 1000)) : '');
    const media = q.image && q.type !== 'pin' ? h('img', { class: 'qimg-host', src: q.image, alt: '' }) : null;
    let body;
    switch (q.type) {
      case 'quiz':
      case 'poll':
        body = optionTiles(q);
        break;
      case 'truefalse':
        body = h('div', { class: 'host-answers n2' },
          h('div', { class: 'answer static', style: { background: COLORS[1] } }, shapeFor(1), h('span', { class: 'atext' }, t('true'))),
          h('div', { class: 'answer static', style: { background: COLORS[2] } }, shapeFor(2), h('span', { class: 'atext' }, t('false'))));
        break;
      case 'pin':
        body = h('div', { class: 'pin-box host-pin' }, h('img', { src: q.image, alt: '' }));
        break;
      case 'slider':
        body = h('div', { class: 'host-hint' }, typeIcon('slider'), t('hint.slider', { min: q.min, max: q.max }));
        break;
      case 'puzzle':
        body = h('div', { class: 'puzzle-preview' }, q.items.map((it, i) => h('div', { class: 'pz-item', style: { borderLeftColor: COLORS[i % 6] } }, it.text)), h('p', { class: 'host-hint-sm' }, t('hint.puzzle')));
        break;
      case 'scale':
        body = h('div', { class: 'host-hint' }, typeIcon('scale'), `${q.low || '1'}  ←  1 … ${q.steps}  →  ${q.high || q.steps}`);
        break;
      case 'slide':
        body = null;
        break;
      default:
        body = h('div', { class: 'host-hint' }, typeIcon(q.type), t('hint.' + q.type));
    }
    const isSlide = q.type === 'slide';
    frame('question-host' + (isSlide ? ' slide-host' : ''), h('div', { class: 'qhost' },
      h('div', { class: 'qhost-head' },
        h('span', { class: 'qcounter' }, `${d.index + 1}/${d.total}`),
        h('h1', { class: 'qtitle' }, q.text || ''),
        h('button', { class: 'btn btn-light', onclick: () => emit('host:next') }, isSlide ? t('next') : t('skip'))),
      h('div', { class: 'qhost-mid' },
        isSlide ? null : timer,
        media,
        isSlide ? null : h('div', { class: 'answer-count' }, countEl, h('small', {}, t('answers')))),
      body), [endBtn()]);
    if (q.time && d.endsAt) {
      stopTimer = countdown(d.endsAt, q.time, (sec, frac, changed) => {
        timer.textContent = sec;
        timer.style.setProperty('--p', frac);
        timer.classList.toggle('hurry', sec <= 5);
        if (changed && sec <= 5 && sec > 0) sound.tick();
      });
    }
  }

  // ---------- natija ----------
  function renderResult(d) {
    const q = d.question;
    const s = d.stats;
    let viz;
    switch (q.type) {
      case 'quiz':
      case 'poll':
        viz = h('div', {}, bars(q.options.map((o, pos) => ({ label: o.text, value: s.counts[o.id], color: COLORS[pos % 6], shape: pos, ok: q.type === 'quiz' ? q.correct.includes(o.id) : null }))), optionTiles(q, { counts: s.counts, correct: q.type === 'quiz' ? q.correct : null }));
        break;
      case 'truefalse':
        viz = bars([
          { label: t('true'), value: s.counts.true, color: COLORS[1], shape: 1, ok: q.correct === true },
          { label: t('false'), value: s.counts.false, color: COLORS[2], shape: 2, ok: q.correct === false },
        ]);
        break;
      case 'scale':
        viz = h('div', {}, bars(s.counts.map((v, i) => ({ label: String(i + 1), value: v, color: `hsl(${170 - (s.counts.length - 1 - i) * (130 / (s.counts.length - 1))},70%,42%)` }))),
          h('p', { class: 'avg' }, t('average'), ': ', h('b', {}, s.avg.toFixed(1)), ' / ', s.counts.length, '  ·  ', q.low, ' → ', q.high));
        break;
      case 'type':
        viz = h('div', {}, h('p', { class: 'accepted' }, t('correctAnswer'), ': ', h('b', {}, q.accepted.join(' / '))), cloud(s.words, true));
        break;
      case 'wordcloud':
        viz = cloud(s.words, false);
        break;
      case 'open':
        viz = h('div', { class: 'open-grid' }, s.texts.length ? s.texts.map((x, i) => h('div', { class: 'open-card', style: { borderTopColor: COLORS[i % 6] } }, x)) : h('p', { class: 'muted' }, t('noAnswers')));
        break;
      case 'slider':
        viz = sliderViz(q, s);
        break;
      case 'pin':
        viz = pinViz(q, s);
        break;
      case 'puzzle':
        viz = h('div', { class: 'puzzle-preview' }, q.solution.map((x, i) => h('div', { class: 'pz-item', style: { borderLeftColor: COLORS[i % 6] } }, h('b', {}, i + 1 + '. '), x)));
        break;
      default:
        viz = null;
    }
    const scored = ['quiz', 'truefalse', 'type', 'puzzle', 'slider', 'pin'].includes(q.type);
    const nextLabel = d.last ? t('finalResults') : scored ? t('scoreboard') : t('next');
    frame('result-host', h('div', { class: 'qhost' },
      h('div', { class: 'qhost-head' },
        h('span', { class: 'qcounter' }, `${d.index + 1}/${d.total}`),
        h('h1', { class: 'qtitle' }, q.text || ''),
        h('button', { class: 'btn btn-accent', onclick: () => emit('host:next') }, nextLabel)),
      h('p', { class: 'result-summary' }, t('nAnswered', { n: s.answered }), scored ? ' · ' + t('nCorrect', { n: s.correct }) : ''),
      viz), [endBtn()]);
  }

  function bars(items) {
    const max = Math.max(1, ...items.map((i) => i.value));
    return h('div', { class: 'bars' }, items.map((i) => h('div', { class: 'bar-col' + (i.ok === false ? ' dim' : '') },
      h('b', { class: 'bar-val' }, i.value, i.ok ? ' ✔' : ''),
      h('div', { class: 'bar', style: { height: Math.max(4, (i.value / max) * 100) + '%', background: i.color } }),
      h('span', { class: 'bar-label' }, i.shape !== undefined ? shapeFor(i.shape) : null, i.shape === undefined ? i.label : null))));
  }

  function cloud(words, markCorrect) {
    if (!words.length) return h('p', { class: 'muted' }, t('noAnswers'));
    const max = words[0].count;
    return h('div', { class: 'cloud' }, words.map((w, i) => h('span', {
      class: 'word' + (markCorrect ? (w.ok ? ' ok' : ' no') : ''),
      style: { fontSize: (1 + (w.count / max) * 2.6).toFixed(2) + 'rem', color: markCorrect ? null : COLORS[i % 6] },
      title: String(w.count),
    }, w.text, w.count > 1 ? h('sup', {}, w.count) : null)));
  }

  function sliderViz(q, s) {
    const pos = (v) => ((v - q.min) / (q.max - q.min)) * 100 + '%';
    const line = h('div', { class: 'numline' },
      h('div', { class: 'band', style: { left: pos(Math.max(q.min, q.correct - q.tolerance)), width: ((2 * q.tolerance) / (q.max - q.min)) * 100 + '%' } }),
      s.values.map((v) => h('span', { class: 'dot', style: { left: pos(v) } })),
      h('span', { class: 'target', style: { left: pos(q.correct) } }, h('b', {}, q.correct)));
    return h('div', { class: 'slider-viz' }, line,
      h('div', { class: 'range-ends' }, h('span', {}, q.min), h('span', {}, q.max)),
      h('p', { class: 'avg' }, t('correctAnswer'), ': ', h('b', {}, q.correct), q.tolerance ? ` (±${q.tolerance})` : '', ' · ', t('average'), ': ', h('b', {}, s.values.length ? s.avg.toFixed(1) : '—')));
  }

  function pinViz(q, s) {
    const box = h('div', { class: 'pin-box host-pin' }, h('img', { src: q.image, alt: '' }));
    box.append(h('span', { class: 'pin-target', style: { left: q.target.x * 100 + '%', top: q.target.y * 100 + '%', width: q.radius * 200 + '%', paddingBottom: q.radius * 200 + '%' } }));
    s.pins.forEach((p) => box.append(h('span', { class: 'pin-dot' + (p.ok ? ' ok' : ''), style: { left: p.x * 100 + '%', top: p.y * 100 + '%' } })));
    return box;
  }

  // ---------- reyting ----------
  function renderScoreboard(d) {
    frame('scoreboard-host', h('div', { class: 'board' },
      h('div', { class: 'qhost-head' },
        h('span', { class: 'qcounter' }, `${d.index + 1}/${d.total}`),
        h('h1', {}, t('scoreboard')),
        h('button', { class: 'btn btn-accent', onclick: () => emit('host:next') }, t('next'))),
      d.teams ? teamBars(d.teams) : null,
      h('ol', { class: 'leader' }, d.top.map((p, i) => h('li', { style: { animationDelay: i * 90 + 'ms' } },
        h('span', { class: 'lrank' }, i + 1),
        h('span', { class: 'lname' }, p.name, p.team !== null && p.team !== undefined ? h('span', { class: 'team-dot', style: { background: COLORS[p.team % 6] } }) : null),
        p.delta ? h('span', { class: 'ldelta' }, '+' + fmt(p.delta)) : null,
        h('b', { class: 'lscore' }, fmt(p.score))))),
      !d.top.length ? h('p', { class: 'muted' }, t('noPlayers')) : null), [endBtn()]);
  }

  function teamBars(teams) {
    const max = Math.max(1, ...teams.map((x) => x.score));
    return h('div', { class: 'team-bars' }, teams.map((x) => h('div', { class: 'team-bar' },
      h('span', { class: 'tb-name' }, t('team.' + x.team), h('small', {}, ` · ${x.members}`)),
      h('div', { class: 'tb-track' }, h('div', { class: 'tb-fill', style: { width: (x.score / max) * 100 + '%', background: COLORS[x.team % 6] } })),
      h('b', {}, fmt(x.score)))));
  }

  // ---------- mustaqil rejim jarayoni ----------
  function renderRunning(d) {
    const doneN = d.rows.filter((r) => r.done).length;
    frame('running-host', h('div', { class: 'board' },
      h('div', { class: 'qhost-head' },
        h('span', { class: 'mode-pill' }, t('modeName.self')),
        h('h1', {}, t('liveProgress')),
        h('button', { class: 'btn btn-accent', onclick: () => { if (confirm(t('endConfirm'))) emit('host:end'); } }, t('finishShow'))),
      h('p', { class: 'result-summary' }, t('pin'), ': ', h('b', {}, game.pin), ' · ', t('finishedN', { n: doneN, total: d.rows.length })),
      h('table', { class: 'progress-table' },
        h('thead', {}, h('tr', {}, h('th', {}, '#'), h('th', {}, t('name')), h('th', {}, t('progress')), h('th', {}, t('correctShort')), h('th', {}, t('points')))),
        h('tbody', {}, d.rows.map((r) => h('tr', { class: r.connected ? '' : 'off' },
          h('td', {}, r.rank),
          h('td', {}, r.name),
          h('td', {}, h('div', { class: 'mini-track' }, h('i', { style: { width: (r.pos / d.total) * 100 + '%' } })), h('small', {}, r.done ? ' ✔' : ` ${r.pos}/${d.total}`)),
          h('td', {}, r.correct),
          h('td', {}, h('b', {}, fmt(r.score)))))))), []);
  }

  // ---------- podium ----------
  function renderPodium(d) {
    sound.end();
    sessionStorage.removeItem(SAVE_KEY);
    const place = (p, n) => p ? h('div', { class: 'place p' + n },
      h('span', { class: 'pl-name' }, p.name),
      h('span', { class: 'pl-score' }, fmt(p.score)),
      h('div', { class: 'pl-block' }, h('span', { class: 'medal' }, ['🥇', '🥈', '🥉'][n - 1]))) : h('div', { class: 'place p' + n + ' empty' });
    frame('podium-host', h('div', { class: 'podium-wrap' },
      h('h1', {}, d.title),
      d.teams ? h('div', { class: 'team-win' }, '🏆 ', t('teamWins', { team: t('team.' + d.teams[0].team) })) : null,
      h('div', { class: 'podium' }, place(d.top[1], 2), place(d.top[0], 1), place(d.top[2], 3)),
      d.teams ? teamBars(d.teams) : null,
      h('div', { class: 'podium-actions' },
        h('button', { class: 'btn btn-light', onclick: () => exportCsv(d) }, '⬇ ', t('downloadCsv')),
        h('a', { class: 'btn btn-accent', href: '/host?quiz=' + encodeURIComponent(quizId) }, t('playAgain')),
        h('a', { class: 'btn btn-ghost', href: '/library' }, t('backLibrary'))),
      h('details', { class: 'card report' },
        h('summary', {}, t('fullReport')),
        h('table', { class: 'progress-table' },
          h('thead', {}, h('tr', {}, h('th', {}, '#'), h('th', {}, t('name')), d.teams ? h('th', {}, t('teamWord')) : null, h('th', {}, t('correctShort')), h('th', {}, t('points')))),
          h('tbody', {}, d.all.map((p) => h('tr', {}, h('td', {}, p.rank), h('td', {}, p.name), d.teams ? h('td', {}, t('team.' + p.team)) : null, h('td', {}, p.correct), h('td', {}, h('b', {}, fmt(p.score))))))),
        h('h3', {}, t('perQuestion')),
        h('ol', { class: 'q-summary' }, d.summary.map((s) => h('li', {}, h('span', {}, s.text || t('type.' + s.type)), ' — ',
          s.scored ? h('b', { class: s.correctPct >= 50 ? 'good' : 'bad' }, s.correctPct + '% ' + t('correctWord')) : h('span', { class: 'muted' }, t('nAnswered', { n: s.answered }))))))), []);
  }

  function exportCsv(d) {
    const esc = (v) => { const s = String(v ?? ''); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    const head = ['#', t('name'), t('teamWord'), t('points'), t('correctShort'), ...d.summary.map((s, i) => `${i + 1}. ${s.text || t('type.' + s.type)}`)];
    const show = (a) => {
      if (a === null || a === undefined) return '';
      if (Array.isArray(a)) return a.join(',');
      if (typeof a === 'object') return `${a.x.toFixed(2)},${a.y.toFixed(2)}`;
      if (typeof a === 'boolean') return a ? t('true') : t('false');
      return a;
    };
    const rows = d.all.map((p) => [p.rank, p.name, p.team !== null && p.team !== undefined ? t('team.' + p.team) : '', p.score, p.correct,
      ...p.answers.map((r, i) => (!r ? '' : d.summary[i].scored ? `${r.ok ? '✔' : '✖'} ${r.pts}` : show(r.a)))]);
    const csv = '﻿' + [head, ...rows].map((r) => r.map(esc).join(';')).join('\r\n');
    download(`bilimdon-${(d.title || 'natija').replace(/[^\p{L}\p{N}]+/gu, '-')}.csv`, csv, 'text/csv');
  }

  // Klaviatura: Probel / Enter / → — keyingi
  document.addEventListener('keydown', (e) => {
    if (!socket || !phase || ['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON'].includes(e.target.tagName)) return;
    if ((e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') && ['ready', 'question', 'result', 'scoreboard'].includes(phase.phase)) {
      e.preventDefault();
      emit('host:next');
    }
  });

  // ---------- ishga tushirish ----------
  let saved = null;
  try { saved = JSON.parse(sessionStorage.getItem(SAVE_KEY)); } catch (e) { saved = null; }
  if (saved && saved.hostToken && saved.quiz === quizId) {
    game = { pin: saved.pin, hostToken: saved.hostToken };
    render(() => frame('wait', h('div', { class: 'center-msg' }, h('div', { class: 'spinner' }), h('h2', {}, t('reconnecting')))));
    connect(); // 'connect' hodisasida host:rejoin yuboriladi
  } else {
    renderSetup();
  }
})();
