/* Boshlovchi ekrani: rejim tanlash, lobby, savollar, natijalar, reyting, podium */
(function () {
  'use strict';
  const { h, $, clear, COLORS, shapeFor, typeIcon, sound, clock, countdown, toast, fmt, logo, download, api } = UI;
  const av = (a, size, cls) => h('span', { class: 'av-wrap', html: ART.avatar(a, size, cls) });
  const ic = (slug, size = 36) => h('span', { class: 'ic', html: ART.icon(slug, size) });
  const MODES = ['classic', 'exam', 'gold', 'crypto', 'accuracy', 'team', 'self', 'race', 'survival', 'boss', 'map'];
  const NEW_MODES = ['exam', 'gold', 'crypto', 'race', 'survival', 'boss', 'map'];
  // Rejim kartalari uchun teglar: o'yinchilar, taxminiy vaqt, mahorat turi
  const MODE_META = {
    classic: { players: '1–50', skill: 'speedAcc' },
    gold: { players: '2–50', skill: 'luck' },
    crypto: { players: '2–60', skill: 'strategy' },
    accuracy: { players: '1–50', skill: 'accuracy' },
    team: { players: '4–50', skill: 'teamwork' },
    self: { players: '1–100', skill: 'solo' },
    exam: { players: '1–200', skill: 'exam' },
    race: { players: '2–40', skill: 'speedAcc' },
    survival: { players: '2–40', skill: 'accuracy' },
    boss: { players: '3–50', skill: 'teamwork' },
    map: { players: '4–40', skill: 'strategy' },
  };
  FX.applyTheme('default');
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
  // ---------- avtomatik o'tish boshqaruvi (o'yin davomida yoqib/o'chirish) ----------
  const AUTO_DELAYS = [5, 8, 10, 15];
  let autoTick = null;
  function autoCtl() {
    if (autoTick) { clearInterval(autoTick); autoTick = null; }
    if (!game || !game.opts || game.opts.mode === 'self' || game.opts.mode === 'exam' || game.opts.mode === 'crypto' || !phase || phase.phase === 'podium' || phase.self) return null;
    const on = !!game.opts.autoplay;
    const left = h('span', { class: 'auto-left' });
    const tick = () => {
      const at = phase && phase.autoAt;
      left.textContent = on && at ? ' · ' + Math.ceil(clock.left(at) / 1000) + ' s' : '';
    };
    tick();
    if (on) autoTick = setInterval(tick, 250);
    const btn = h('button', {
      class: 'auto-btn' + (on ? ' on' : ''), 'aria-pressed': on, title: t('auto.title'),
      onclick: () => emit('host:autoplay', { on: !on, delay: game.opts.autoDelay || 8 }),
    }, h('span', { class: 'auto-ico' }, on ? '⏸' : '⏵'), t('auto.short'), left);
    const sel = h('select', { class: 'auto-sel', 'aria-label': t('auto.delay'), onchange: (e) => emit('host:autoplay', { on, delay: Number(e.target.value) }) },
      AUTO_DELAYS.map((n) => h('option', { value: n, selected: n === (game.opts.autoDelay || 8) }, n + ' s')));
    return h('div', { class: 'auto-ctl' }, btn, sel);
  }
  function refreshAuto() {
    const old = $('.auto-ctl');
    const fresh = autoCtl();
    if (old && fresh) old.replaceWith(fresh);
    else if (old) old.remove();
  }

  function frame(cls, body, extra = []) {
    if (stopTimer) { stopTimer(); stopTimer = null; }
    clear(app);
    app.className = 'screen ' + cls;
    const soundBtn = h('button', { class: 'icon-btn', title: t('sound'), 'aria-label': t('sound'), onclick: () => { sound.muted = !sound.muted; soundBtn.textContent = sound.muted ? '🔇' : '🔊'; if (sound.muted) Music.stop(); else musicFor(phase); } }, sound.muted ? '🔇' : '🔊');
    const vol = h('input', { type: 'range', class: 'vol', min: 0, max: 1, step: 0.05, value: Music.volume, title: t('volume'), 'aria-label': t('volume'), oninput: (e) => Music.setVolume(Number(e.target.value)) });
    const fsBtn = h('button', { class: 'icon-btn', title: t('fullscreen'), 'aria-label': t('fullscreen'), onclick: () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {})) }, '⛶');
    app.append(
      h('header', { class: 'topbar host-top' },
        logo(),
        game && game.look && game.look.logo ? h('img', { class: 'host-logo', src: game.look.logo, alt: '' }) : null,
        game ? h('span', { class: 'top-pin' }, t('pin'), ': ', h('b', {}, game.pin)) : null,
        h('span', { class: 'spacer' }),
        extra,
        autoCtl(),
        soundBtn, vol, fsBtn, I18N.switcher()),
      h('main', { class: 'stage' }, body));
  }

  // ---------- sozlash ----------
  async function renderSetup() {
    if (!quizId) { location.href = '/library'; return; }
    await UI.requireUser();
    let quiz;
    try { quiz = await api('GET', '/api/quizzes/' + quizId); } catch (e) {
      render(() => frame('setup', h('div', { class: 'card' }, h('h2', {}, t('err.notFound')), h('a', { class: 'btn btn-dark', href: '/library' }, t('backLibrary')))));
      return;
    }
    // Standart sozlamalar: variantlarni aralashtirish, seriya bonusi, kech qo'shilish va matnni telefonda ko'rsatish yoqilgan.
    // O'qituvchi o'zgartirsa, keyingi o'yinlarda uning tanlovi eslab qolinadi.
    const KEEP = HOST_KEEP;
    const opts = { mode: 'classic', teams: 2, teamNames: [], teamPick: 'choose', humor: 'spicy', showOnDevices: true, shuffle: true, streak: true, lateJoin: true, theme: quiz.theme || 'default', music: 'calm', powerups: false, chests: false, guard: 'block', autoplay: false, autoDelay: 8,
      examMinutes: 10, examCount: 0, examGrades: { pass: 56, good: 70, excellent: 90 }, examReview: false,
      cryptoEnd: 'time', cryptoMinutes: 7, cryptoGoal: 1000, cryptoPenalty: 5, cryptoShowCorrect: true };
    try { const saved = JSON.parse(localStorage.getItem('qz.hostOpts') || '{}'); KEEP.forEach((k) => { if (k in saved && typeof saved[k] === typeof opts[k]) opts[k] = saved[k]; }); } catch (e) { /* xotira yo'q */ }

    FX.applyTheme(opts.theme, { bgImage: quiz.bgImage });
    render(() => {
      const teamsRow = teamSettings(opts);
      const liveOnly = h('div', {});
      const examBox = examSettings(quiz, opts);
      const cryptoBox = cryptoSettings(opts);
      const gameOnly = [];
      const refresh = () => {
        teamsRow.classList.toggle('hidden', !['team', 'map'].includes(opts.mode));
        liveOnly.classList.toggle('hidden', opts.mode === 'self' || opts.mode === 'exam');
        examBox.classList.toggle('hidden', opts.mode !== 'exam');
        cryptoBox.classList.toggle('hidden', opts.mode !== 'crypto');
        liveOnly.classList.toggle('hidden', ['self', 'exam', 'crypto'].includes(opts.mode));
        gameOnly.forEach((el) => el.classList.toggle('hidden', opts.mode === 'exam' || opts.mode === 'crypto'));
      };
      const cards = h('div', { class: 'mode-grid' }, MODES.map((m) => h('button', {
        class: 'mode-card' + (opts.mode === m ? ' on' : '') + (NEW_MODES.includes(m) ? ' new' : ''), 'data-new': t('newBadge'), 'aria-pressed': opts.mode === m,
        onclick: (e) => {
          opts.mode = m;
          cards.querySelectorAll('.mode-card').forEach((c) => { c.classList.remove('on'); c.setAttribute('aria-pressed', 'false'); });
          e.currentTarget.classList.add('on');
          e.currentTarget.setAttribute('aria-pressed', 'true');
          refresh();
        },
      }, h('span', { class: 'mode-ico', html: ART.modeIcon(m, 48) }), h('b', {}, t('modeName.' + m)), h('small', {}, t('modeDesc.' + m)),
        h('span', { class: 'mode-tags' },
          h('span', { class: 'mode-tag' }, '👥 ' + MODE_META[m].players),
          h('span', { class: 'mode-tag' }, t('skill.' + MODE_META[m].skill))))));
      const toggle = (key, label) => h('label', { class: 'opt-row' },
        h('input', { type: 'checkbox', checked: opts[key], onchange: (e) => { opts[key] = e.target.checked; } }), label);
      const themes = h('div', { class: 'theme-grid' }, FX.THEMES.map((th) => h('button', {
        type: 'button', class: 'theme-swatch sw-' + th + (opts.theme === th ? ' on' : ''), 'aria-pressed': opts.theme === th,
        onclick: (e) => {
          opts.theme = th;
          themes.querySelectorAll('.theme-swatch').forEach((b) => b.classList.remove('on'));
          e.currentTarget.classList.add('on');
          FX.applyTheme(th, { bgImage: quiz.bgImage });
        },
      }, t('theme.' + th))));
      const musics = h('div', { class: 'music-row' }, Music.tracks.concat('off').map((m) => h('button', {
        type: 'button', class: opts.music === m ? 'on' : '',
        onclick: (e) => {
          opts.music = m;
          musics.querySelectorAll('button').forEach((b) => b.classList.remove('on'));
          e.currentTarget.classList.add('on');
          if (m === 'off') Music.stop(); else Music.play(m, 'lobby');
        },
      }, t('music.' + m))));
      const problemsBox = quiz.problems && quiz.problems.length
        ? h('div', { class: 'warn' }, t('quizHasProblems'), ' ', h('a', { href: '/edit?id=' + quiz.id }, t('fixInEditor')))
        : null;
      const startBtn = h('button', { class: 'btn btn-accent btn-lg', disabled: !!problemsBox, onclick: () => create(quiz, opts, startBtn) }, t('openLobby'));
      liveOnly.append(
        h('h3', { class: 'ih' }, ic('wrapped-gift', 30), t('extras')),
        toggle('powerups', t('opt.powerups')),
        toggle('chests', t('opt.chests')),
        h('div', { class: 'opt-row auto-opt' },
          h('label', { class: 'opt-row' }, h('input', { type: 'checkbox', checked: opts.autoplay, onchange: (e) => { opts.autoplay = e.target.checked; } }), t('auto.opt')),
          h('select', { 'aria-label': t('auto.delay'), onchange: (e) => { opts.autoDelay = Number(e.target.value); } },
            AUTO_DELAYS.map((n) => h('option', { value: n, selected: n === opts.autoDelay }, t('auto.after', { n }))))),
        h('p', { class: 'muted small auto-hint' }, t('auto.hint')),
        humorSettings(opts));
      frame('setup', h('div', { class: 'setup' },
        h('div', { class: 'setup-head' },
          h('p', { class: 'muted' }, t('youHost')),
          h('h1', {}, quiz.title),
          h('p', { class: 'muted' }, t('nQuestions', { n: quiz.questions.length }))),
        problemsBox,
        h('h3', {}, t('chooseMode')),
        cards,
        examBox,
        cryptoBox,
        teamsRow,
        h('div', { class: 'card opts' },
          h('h3', {}, t('options')),
          (() => { const el = toggle('shuffle', t('opt.shuffle')); gameOnly.push(el); return el; })(),
          (() => { const el = toggle('streak', t('opt.streak')); gameOnly.push(el); return el; })(),
          toggle('lateJoin', t('opt.lateJoin')),
          liveOnly),
        guardBox(opts),
        h('h3', { class: 'ih' }, ic('artist-palette', 30), t('themeTitle')),
        themes,
        h('h3', { class: 'ih' }, ic('musical-notes', 30), t('musicTitle')),
        musics,
        h('div', { class: 'setup-actions' }, h('a', { class: 'btn btn-ghost', href: '/library' }, t('backLibrary')), startBtn)));
      refresh();
    });
  }

  // ---------- imtihon sozlamalari ----------
  const SCORED_TYPES = ['quiz', 'truefalse', 'type', 'puzzle', 'slider', 'pin'];
  function examSettings(quiz, opts) {
    const avail = quiz.questions.filter((q) => SCORED_TYPES.includes(q.type)).length;
    const g = opts.examGrades;
    const scale = h('div', { class: 'grade-scale' });
    const err = h('p', { class: 'warn hidden' }, t('exam.gradesBad'));
    const drawScale = () => {
      const ok = g.pass < g.good && g.good < g.excellent && g.excellent <= 100 && g.pass > 0;
      err.classList.toggle('hidden', ok);
      const seg = (cls, from, to, label) => h('div', { class: 'gs ' + cls, style: { flex: Math.max(4, to - from) } }, h('b', {}, label), h('small', {}, `${from}–${to}%`));
      scale.replaceChildren(
        seg('g-fail', 0, Math.max(0, g.pass - 0.1).toFixed(1).replace('.0', ''), t('grade.fail')),
        seg('g-sat', g.pass, (g.good - 0.1).toFixed(1).replace(/\.0$/, ''), t('grade.satisfactory')),
        seg('g-good', g.good, (g.excellent - 0.1).toFixed(1).replace(/\.0$/, ''), t('grade.good')),
        seg('g-exc', g.excellent, 100, t('grade.excellent')));
    };
    const numIn = (key, label) => h('label', { class: 'num-field' }, h('span', {}, label),
      h('span', { class: 'num-wrap' }, h('input', { type: 'number', min: 1, max: 100, step: 1, value: g[key], onchange: (e) => { g[key] = Math.min(100, Math.max(1, Number(e.target.value) || 0)); e.target.value = g[key]; drawScale(); } }), '%'));
    const mins = [5, 10, 15, 20, 25, 30, 40, 45, 60, 80, 90, 120];
    if (!mins.includes(opts.examMinutes)) mins.push(opts.examMinutes), mins.sort((a, b) => a - b);
    const counts = [0, 5, 10, 15, 20, 25, 30, 40, 50].filter((n) => n < avail);
    if (opts.examCount && !counts.includes(opts.examCount)) opts.examCount = 0;
    drawScale();
    return h('div', { class: 'card opts exam-opts' },
      h('h3', { class: 'ih' }, ic('hourglass-done', 30), t('exam.settings')),
      h('p', { class: 'muted small' }, t('exam.lead')),
      h('div', { class: 'exam-row' },
        h('label', { class: 'num-field' }, h('span', {}, t('exam.duration')),
          h('select', { onchange: (e) => { opts.examMinutes = Number(e.target.value); } }, mins.map((m) => h('option', { value: m, selected: m === opts.examMinutes }, t('exam.minN', { n: m }))))),
        h('label', { class: 'num-field' }, h('span', {}, t('exam.count')),
          h('select', { onchange: (e) => { opts.examCount = Number(e.target.value); } }, counts.map((n) => h('option', { value: n, selected: n === opts.examCount }, n ? t('exam.countRandom', { n, total: avail }) : t('exam.countAll', { n: avail })))))),
      avail < quiz.questions.length ? h('p', { class: 'muted small' }, t('exam.skipNote', { n: quiz.questions.length - avail })) : null,
      h('h4', {}, t('exam.gradesTitle')),
      h('div', { class: 'exam-row' }, numIn('pass', t('exam.fromSat')), numIn('good', t('exam.fromGood')), numIn('excellent', t('exam.fromExc'))),
      scale, err,
      h('label', { class: 'opt-row' }, h('input', { type: 'checkbox', checked: opts.examReview, onchange: (e) => { opts.examReview = e.target.checked; } }), t('exam.review')));
  }

  // ---------- Hazil gaplar: achchiq / yumshoq / o'chirilgan ----------
  function humorSettings(opts) {
    const card = (key, icon) => h('button', { type: 'button', class: 'end-card' + (opts.humor === key ? ' on' : ''), 'aria-pressed': String(opts.humor === key),
      onclick: (e) => { opts.humor = key; [...e.currentTarget.parentNode.children].forEach((b) => { const on = b === e.currentTarget; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }); } },
    ic(icon, 30), h('b', {}, t('humor.' + key)), h('small', {}, t('humor.' + key + 'Ex')));
    return h('div', { class: 'humor-opts team-opts' },
      h('h3', { class: 'ih' }, ic('party-popper', 30), t('humor.title')),
      h('p', { class: 'muted small' }, t('humor.lead')),
      h('div', { class: 'end-cards' }, card('spicy', 'fire'), card('soft', 'sunflower'), card('off', 'cross-mark')));
  }

  // ---------- Jamoalar: soni, nomlari, kim tanlaydi ----------
  function teamSettings(opts) {
    if (!Array.isArray(opts.teamNames)) opts.teamNames = [];
    const names = h('div', { class: 'team-names' });
    const drawNames = () => {
      clear(names);
      for (let i = 0; i < opts.teams; i++) {
        names.append(h('label', { class: 'team-name-field' },
          h('span', { class: 'team-dot', style: { background: COLORS[i % 6] }, 'aria-hidden': 'true' }),
          h('input', {
            type: 'text', maxlength: 24, value: opts.teamNames[i] || '', placeholder: t('team.' + i),
            'aria-label': t('teams.nameN', { n: i + 1 }),
            oninput: (e) => { opts.teamNames[i] = e.target.value; },
          })));
      }
    };
    const pickCard = (key, icon, label, hint) => h('button', { type: 'button', class: 'end-card' + (opts.teamPick === key ? ' on' : ''), 'aria-pressed': String(opts.teamPick === key),
      onclick: (e) => { opts.teamPick = key; [...e.currentTarget.parentNode.children].forEach((b) => { const on = b === e.currentTarget; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }); } },
    ic(icon, 30), h('b', {}, label), h('small', {}, hint));
    drawNames();
    return h('div', { class: 'card opts team-opts' },
      h('h3', { class: 'ih' }, ic('handshake', 30), t('teams.title')),
      h('label', { class: 'num-field' }, h('span', {}, t('teamCount')),
        h('select', { onchange: (e) => { opts.teams = Number(e.target.value); drawNames(); } },
          [2, 3, 4, 5, 6].map((n) => h('option', { value: n, selected: n === opts.teams }, n)))),
      h('h4', {}, t('teams.names')),
      names,
      h('p', { class: 'muted small' }, t('teams.namesHint')),
      h('h4', {}, t('teams.who')),
      h('div', { class: 'end-cards' },
        pickCard('choose', 'bullseye', t('teams.choose'), t('teams.chooseHint')),
        pickCard('auto', 'game-die', t('teams.auto'), t('teams.autoHint'))));
  }

  // ---------- Seyf buzar sozlamalari ----------
  function cryptoSettings(opts) {
    const minutesRow = h('label', { class: 'num-field' }, h('span', {}, t('cx.set.minutes')),
      h('select', { onchange: (e) => { opts.cryptoMinutes = Number(e.target.value); } }, [3, 5, 7, 10, 12, 15, 20, 25, 30].map((m) => h('option', { value: m, selected: m === opts.cryptoMinutes }, t('exam.minN', { n: m })))));
    const goalRow = h('label', { class: 'num-field' }, h('span', {}, t('cx.set.goalN')),
      h('select', { onchange: (e) => { opts.cryptoGoal = Number(e.target.value); } }, [250, 500, 1000, 2500, 5000, 10000, 25000, 100000].map((n) => h('option', { value: n, selected: n === opts.cryptoGoal }, n.toLocaleString('ru-RU') + ' ◈'))));
    const sync = () => { minutesRow.classList.toggle('hidden', opts.cryptoEnd !== 'time'); goalRow.classList.toggle('hidden', opts.cryptoEnd !== 'goal'); };
    const endCard = (key, label) => h('button', { type: 'button', class: 'end-card' + (opts.cryptoEnd === key ? ' on' : ''), 'aria-pressed': String(opts.cryptoEnd === key),
      onclick: (e) => { opts.cryptoEnd = key; [...e.currentTarget.parentNode.children].forEach((b) => { const on = b === e.currentTarget; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }); sync(); } },
    ic(key === 'time' ? 'timer-clock' : 'money-bag', 30), h('b', {}, label));
    const box = h('div', { class: 'card opts crypto-opts' },
      h('h3', { class: 'ih' }, ic('crossed-swords', 30), t('cx.set.title')),
      h('p', { class: 'muted small' }, t('cx.set.lead')),
      h('h4', {}, t('cx.set.end')),
      h('div', { class: 'end-cards' }, endCard('time', t('cx.set.time')), endCard('goal', t('cx.set.goal'))),
      h('div', { class: 'exam-row' }, minutesRow, goalRow,
        h('label', { class: 'num-field' }, h('span', {}, t('cx.set.penalty')),
          h('select', { onchange: (e) => { opts.cryptoPenalty = Number(e.target.value); } }, [0, 3, 5, 7, 10].map((n) => h('option', { value: n, selected: n === opts.cryptoPenalty }, n ? t('cx.set.penaltyN', { n }) : t('cx.set.noPenalty')))))),
      h('label', { class: 'opt-row' }, h('input', { type: 'checkbox', checked: opts.cryptoShowCorrect, onchange: (e) => { opts.cryptoShowCorrect = e.target.checked; } }), t('cx.set.showRight')));
    sync();
    return box;
  }

  // ---------- Seyf buzar: katta ekran ----------
  let cryptoUI = null; // { key, root, update }
  function renderCryptoHost(d) {
    const key = d.endsAt + '|' + d.goal + '|' + I18N.lang;
    if (cryptoUI && cryptoUI.key === key && app.contains(cryptoUI.root)) { cryptoUI.update(d); return; }
    const timer = h('span', { class: 'cxh-timer', role: 'timer' }, d.goal ? t('cx.goalShort', { n: fmt(d.goal) }) : '');
    const board = h('ol', { class: 'cxh-board' });
    const feed = h('ul', { class: 'cxh-feed', 'aria-live': 'polite' });
    const total = h('b', {});
    const fill = (dd) => {
      board.replaceChildren(...dd.rows.slice(0, 14).map((r, i) => h('li', { class: 'cxh-row' + (r.connected ? '' : ' off') },
        h('span', { class: 'cxh-rank' }, i + 1), av(r.avatar, 34),
        h('span', { class: 'cxh-name' }, r.name, !r.ready ? h('small', {}, ' · ', t('cx.h.ready')) : null),
        h('span', { class: 'cxh-score' }, fmt(r.score), ' ◈'))));
      if (dd.rows.length > 14) board.append(h('li', { class: 'cxh-more muted' }, '+', dd.rows.length - 14));
      feed.replaceChildren(...(dd.feed.length ? dd.feed.slice().reverse().map((f) => h('li', { class: 'cxh-item' }, av(f.byAvatar, 30),
        h('span', {}, t('cx.h.took', { by: f.by, target: f.target, n: fmt(f.amount) })))) : [h('li', { class: 'cxh-wait' }, ic('crossed-swords', 56), h('span', {}, t('cx.h.waiting')))]));
      total.textContent = fmt(dd.total) + ' ◈';
    };
    fill(d);
    const root = h('div', { class: 'cxh' },
      h('div', { class: 'cxh-head' },
        h('div', {}, h('span', { class: 'mode-pill' }, t('modeName.crypto')), h('h1', {}, d.title || game.title || '')),
        timer,
        h('div', { class: 'exam-actions' }, h('button', { class: 'btn btn-accent', onclick: () => { if (confirm(t('cx.h.endConfirm'))) emit('host:end'); } }, t('cx.h.end')))),
      h('div', { class: 'cxh-main' },
        h('section', { class: 'cxh-left', 'aria-label': t('cx.credits') }, board),
        h('section', { class: 'cxh-right' }, h('h2', {}, t('cx.h.feedTitle')), feed)),
      h('div', { class: 'cxh-total' }, h('span', {}, t('cx.h.total')), total, h('span', { class: 'muted' }, ' · ', t('pin'), ': ', h('b', {}, game.pin))));
    frame('crypto-host', root, []);
    if (d.endsAt) {
      examStop = countdown(d.endsAt, Math.max(1, (d.endsAt - d.startedAt) / 1000), (sec, frac, changed) => {
        timer.textContent = mmss(sec);
        timer.classList.toggle('hurry', sec <= 30);
        if (changed && sec <= 5 && sec > 0) sound.tick();
      });
    }
    cryptoUI = { key, root, update: fill };
  }

  const mmss = (sec) => { sec = Math.max(0, sec); const m = Math.floor(sec / 60); const s2 = sec % 60; return (m >= 60 ? Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0') : String(m)) + ':' + String(s2).padStart(2, '0'); };

  // ---------- imtihon jarayoni (katta ekran) ----------
  let examStop = null;
  let examUI = null; // { endsAt, lang, root, update }
  function examTiles(d) {
    return d.rows.map((r) => h('div', { class: 'exam-stu' + (r.done ? ' done' : '') + (r.connected ? '' : ' off') },
      av(r.avatar, 40),
      h('div', { class: 'es-main' },
        h('div', { class: 'es-name' }, r.name, r.away ? h('span', { class: 'cheat-badge', title: t('guard.awayCount') }, r.away) : null),
        h('div', { class: 'mini-track' }, h('i', { style: { width: (r.answered / (r.total || 1)) * 100 + '%' } }))),
      h('span', { class: 'es-count' }, r.done ? h('span', { class: 'es-done', title: t('exam.submitted') }, '✓') : `${r.answered}/${r.total}`)));
  }
  function examStats(d) {
    const done = d.rows.filter((r) => r.done).length;
    const totalAns = d.rows.reduce((a, r) => a + r.answered, 0);
    const totalQ = d.rows.reduce((a, r) => a + r.total, 0) || 1;
    return [
      h('span', {}, h('b', {}, done), ' / ', d.rows.length, ' ', t('exam.submittedN')),
      h('span', {}, h('b', {}, Math.round((totalAns / totalQ) * 100) + '%'), ' ', t('exam.answeredPct')),
      h('span', {}, t('pin'), ': ', h('b', {}, game.pin))];
  }
  function renderExam(d) {
    // O'quvchi javob berganda faqat ro'yxat va raqamlar yangilanadi — taymer halqasi qayta chizilmaydi
    // (aks holda halqa boshidan qayta animatsiya qilinib "sakrab" qolardi)
    if (examUI && examUI.endsAt === d.endsAt && examUI.lang === I18N.lang && app.contains(examUI.root)) { examUI.update(d); return; }
    if (examStop) { examStop(); examStop = null; }
    const full = (d.endsAt - d.startedAt) / 1000;
    // Halqa-soat: qolgan vaqt halqasi, o'rtada katta raqamlar, pastida tugash vaqti
    const R = 150; const C = 2 * Math.PI * R;
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 340 340');
    svg.setAttribute('class', 'ring-svg');
    svg.setAttribute('aria-hidden', 'true');
    const mk = (tag, attrs) => { const el = document.createElementNS(NS, tag); Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v)); svg.appendChild(el); return el; };
    mk('circle', { cx: 170, cy: 170, r: R, class: 'ring-track' });
    for (let i = 0; i < 60; i++) { // daqiqa chiziqchalari
      const a = (i / 60) * 2 * Math.PI; const long = i % 5 === 0;
      const r1 = R - (long ? 22 : 14); const r2 = R - 8;
      mk('line', { x1: 170 + r1 * Math.sin(a), y1: 170 - r1 * Math.cos(a), x2: 170 + r2 * Math.sin(a), y2: 170 - r2 * Math.cos(a), class: 'ring-tick' + (long ? ' long' : '') });
    }
    // Boshlang'ich holat darhol to'g'ri joyda chiziladi (animatsiyasiz)
    const f0 = Math.max(0, Math.min(1, clock.left(d.endsAt) / 1000 / full));
    const arc = mk('circle', { cx: 170, cy: 170, r: R, class: 'ring-arc', 'stroke-dasharray': C, 'stroke-dashoffset': C * (1 - f0), transform: 'rotate(-90 170 170)' });
    const dot = mk('circle', { cx: 170 + R * Math.sin(f0 * 2 * Math.PI), cy: 170 - R * Math.cos(f0 * 2 * Math.PI), r: 11, class: 'ring-dot' });
    const timer = h('div', { class: 'exam-clock', role: 'timer', 'aria-live': 'off' }, '');
    const endAt = new Date(Date.now() + clock.left(d.endsAt));
    const endLbl = h('div', { class: 'ring-sub' }, t('exam.endsAt', { time: endAt.toLocaleTimeString(I18N.lang === 'en' ? 'en-GB' : 'ru-RU', { hour: '2-digit', minute: '2-digit' }) }));
    const ring = h('div', { class: 'exam-ring' }, svg, h('div', { class: 'ring-center' }, h('div', { class: 'ring-label' }, t('exam.left')), timer, endLbl));
    const stats = h('p', { class: 'exam-stats' }, examStats(d));
    const people = h('div', {});
    const fillPeople = (dd) => people.replaceChildren(dd.rows.length ? h('div', { class: 'exam-grid' }, examTiles(dd)) : h('p', { class: 'muted center' }, t('exam.nobody')));
    fillPeople(d);
    const root = h('div', { class: 'exam-board' },
      h('div', { class: 'exam-head' },
        h('div', {}, h('span', { class: 'mode-pill' }, t('modeName.exam')), h('h1', {}, d.title || game.title || '')),
        h('div', { class: 'exam-actions' },
          h('button', { class: 'btn btn-light', onclick: () => emit('host:extend', { minutes: 5 }) }, t('exam.plus5')),
          h('button', { class: 'btn btn-accent', onclick: () => { if (confirm(t('exam.endConfirm'))) emit('host:end'); } }, t('exam.finish')))),
      h('div', { class: 'exam-center' }, ring, stats),
      people);
    frame('exam-host', root, []);
    examUI = { endsAt: d.endsAt, lang: I18N.lang, root, update: (dd) => { stats.replaceChildren(...examStats(dd)); fillPeople(dd); } };
    let warned = false;
    examStop = countdown(d.endsAt, full, (sec, frac, changed) => {
      const f = Math.max(0, Math.min(1, frac));
      timer.textContent = mmss(sec);
      arc.setAttribute('stroke-dashoffset', String(C * (1 - f)));
      const a = f * 2 * Math.PI;
      dot.setAttribute('cx', 170 + R * Math.sin(a)); dot.setAttribute('cy', 170 - R * Math.cos(a));
      ring.classList.toggle('warn', f <= 0.25 && sec > 60);
      ring.classList.toggle('hurry', sec <= 60);
      timer.classList.toggle('hurry', sec <= 60);
      if (changed && sec === 60 && !warned) { warned = true; toast(t('exam.oneMinute')); }
      if (changed && sec <= 10 && sec > 0) sound.tick();
    }, () => { timer.textContent = '0:00'; });
  }

  // ---------- imtihon natijalari ----------
  const GRADES = ['excellent', 'good', 'satisfactory', 'fail'];
  const below = (n) => String(Math.round((n - 0.1) * 10) / 10);
  function examResults(d) {
    const rows = d.all.slice().sort((a, b) => (a.rank || 0) - (b.rank || 0));
    const counts = Object.fromEntries(GRADES.map((g) => [g, rows.filter((p) => p.grade === g).length]));
    const avg = rows.length ? Math.round((rows.reduce((a, p) => a + (p.pct || 0), 0) / rows.length) * 10) / 10 : 0;
    const passed = rows.filter((p) => p.grade !== 'fail').length;
    const gr = d.exam && d.exam.grades;
    return h('div', { class: 'exam-results card' },
      h('div', { class: 'grade-dist' }, GRADES.map((g) => h('div', { class: 'gd g-' + g },
        h('b', {}, counts[g]), h('span', {}, t('grade.' + g)),
        gr ? h('small', {}, g === 'fail' ? `< ${gr.pass}%` : g === 'satisfactory' ? `${gr.pass}–${below(gr.good)}%` : g === 'good' ? `${gr.good}–${below(gr.excellent)}%` : `${gr.excellent}–100%`) : null))),
      h('p', { class: 'exam-summary' }, t('exam.avg', { n: avg }), ' · ', t('exam.passedN', { n: passed, total: rows.length })),
      h('div', { class: 'table-wrap' }, h('table', { class: 'progress-table exam-table' },
        h('thead', {}, h('tr', {}, h('th', {}, '#'), h('th', {}, t('name')), h('th', {}, t('exam.result')), h('th', {}, t('exam.gradeCol')), h('th', {}, t('correctShort')), h('th', {}, t('exam.timeCol')), h('th', {}, t('guard.awayCol')))),
        h('tbody', {}, rows.map((p) => h('tr', {},
          h('td', {}, p.rank),
          h('td', {}, av(p.avatar, 28), ' ', p.name),
          h('td', {}, h('b', {}, (p.pct ?? 0) + '%')),
          h('td', {}, h('span', { class: 'grade-pill g-' + p.grade }, t('grade.' + p.grade))),
          h('td', {}, `${p.correct} / ${(p.set || []).length}`),
          h('td', {}, p.examTime != null ? mmss(Math.round(p.examTime / 1000)) : '—'),
          h('td', {}, p.away ? h('span', { class: 'cheat-badge' }, p.away) : '0')))))));
  }

  // Halol o'yin sozlamalari
  function guardBox(opts) {
    const levels = h('div', { class: 'guard-levels', role: 'radiogroup' }, ['block', 'warn', 'off'].map((g) => h('button', {
      type: 'button', role: 'radio', 'aria-checked': opts.guard === g, class: opts.guard === g ? 'on' : '',
      onclick: (e) => {
        opts.guard = g;
        levels.querySelectorAll('button').forEach((b) => { b.classList.remove('on'); b.setAttribute('aria-checked', 'false'); });
        e.currentTarget.classList.add('on');
        e.currentTarget.setAttribute('aria-checked', 'true');
      },
    }, h('b', {}, t('guard.' + g)), h('small', {}, t('guard.' + g + 'Desc')))));
    const devices = h('label', { class: 'opt-row' },
      h('input', { type: 'checkbox', checked: opts.showOnDevices, onchange: (e) => { opts.showOnDevices = e.target.checked; hideNote.classList.toggle('hidden', !e.target.checked); } }),
      t('opt.showOnDevices'));
    const hideNote = h('p', { class: 'warn small' + (opts.showOnDevices ? '' : ' hidden') }, t('guard.textWarn'));
    return h('div', { class: 'card opts guard-box' },
      h('h3', { class: 'ih' }, ic('shield', 30), t('guard.title')),
      h('p', { class: 'honest-note' }, t('guard.lead')),
      levels,
      devices,
      hideNote,
      h('details', {}, h('summary', { class: 'small', style: { cursor: 'pointer', fontWeight: 700 } }, t('guard.howTitle')),
        h('ul', { class: 'honest-note' }, ['guard.how1', 'guard.how2', 'guard.how3', 'guard.how4', 'guard.how5'].map((k) => h('li', {}, t(k))))));
  }

  // Musiqa holati bosqichga qarab
  function musicFor(d) {
    if (!game || !game.opts || sound.muted) return;
    const m = game.opts.music;
    if (!d || m === 'off') return;
    if (['ready', 'question'].includes(d.phase)) Music.play(m, 'question');
    else if (d.phase === 'crypto') Music.play(m, 'question');
    else if (d.phase === 'podium' || d.phase === 'exam') Music.stop(); // imtihonda jimlik
    else Music.play(m, 'lobby');
  }

  function applyLook() {
    if (game && game.opts) window.TEAM_NAMES = game.opts.teamNames || null;
    if (game && game.opts) FX.applyTheme(game.opts.theme, game.look);
  }

  function connect() {
    if (socket) return;
    socket = io({ transports: ['websocket', 'polling'] });
    socket.on('connect', () => {
      app.classList.remove('offline');
      if (game) socket.emit('host:rejoin', { pin: game.pin, hostToken: game.hostToken }, (r) => {
        if (!r || r.error) { sessionStorage.removeItem(SAVE_KEY); game = null; phase = null; toast(t('err.gameGone'), 'bad'); renderSetup(); return; }
        Object.assign(game, r);
        applyLook();
        if (!phase) { phase = { phase: 'lobby' }; render(renderLobby); musicFor(phase); }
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
    socket.on('auto', (d) => {
      if (game && game.opts) { game.opts.autoplay = d.on; game.opts.autoDelay = d.delay; }
      clock.sync(d.serverNow);
      if (phase) { phase.autoAt = d.autoAt; phase.auto = { on: d.on, delay: d.delay }; }
      refreshAuto();
      toast(d.on ? t('auto.onToast', { n: d.delay }) : t('auto.offToast'));
    });
    socket.on('cryptoFeed', () => { if (sound.slap) sound.slap(); else sound.good(); });
    socket.on('phase', (d) => {
      phase = d;
      if (game && game.opts && d.auto) { game.opts.autoplay = d.auto.on; game.opts.autoDelay = d.auto.delay; }
      clock.sync(d.serverNow);
      musicFor(d);
      switch (d.phase) {
        case 'chest': return render(() => renderChest(d));
        case 'ready': return render(() => renderReady(d));
        case 'question': return render(() => renderQuestion(d));
        case 'result': return render(() => renderResult(d));
        case 'scoreboard': return render(() => renderScoreboard(d));
        case 'running': return render(() => renderRunning(d));
        case 'exam': return render(() => renderExam(d));
        case 'crypto': return render(() => renderCryptoHost(d));
        case 'podium': return render(() => renderPodium(d));
        default: return undefined;
      }
    });
    socket.on('cheat', (d) => {
      let box = $('.cheat-toast');
      if (!box) { box = h('div', { class: 'cheat-toast' + (d.locked ? '' : ' warn') }); document.body.appendChild(box); }
      const el = h('div', {}, av(d.avatar, 26), t(d.locked ? 'guard.alertLocked' : 'guard.alertWarn', { name: d.name, n: d.count }));
      box.appendChild(el);
      setTimeout(() => el.remove(), 6000);
      sound.bad();
    });
    socket.on('translations', (d) => {
      if (game) { game.langs = [game.langs ? game.langs[0] : 'uz', ...d.langs]; }
      const pill = $('.lang-pill');
      if (pill) pill.replaceWith(langPill());
    });
    socket.on('cardUsed', (d) => {
      let box = $('.card-toast');
      if (!box) { box = h('div', { class: 'card-toast' }); document.body.appendChild(box); }
      const el = h('div', {}, av(d.avatar, 26), d.name, ' ', h('span', { html: ART.cardIcon(d.card, 24) }));
      box.appendChild(el);
      setTimeout(() => el.remove(), 3500);
    });
    socket.on('chestFeed', (d) => {
      if (phase && phase.phase === 'chest') {
        phase.feed = (phase.feed || []).concat(d);
        const feed = $('.chest-feed');
        if (feed) feed.prepend(chestLine(d));
        sound.join();
      }
    });
    socket.on('answerCount', (d) => {
      if (countEl) countEl.textContent = String(d.answered);
      sound.join();
    });
  }

  const HOST_KEEP = ['teams', 'teamNames', 'teamPick', 'humor', 'showOnDevices', 'shuffle', 'streak', 'lateJoin', 'powerups', 'chests', 'guard', 'autoplay', 'autoDelay', 'music', 'examMinutes', 'examCount', 'examGrades', 'examReview', 'cryptoEnd', 'cryptoMinutes', 'cryptoGoal', 'cryptoPenalty', 'cryptoShowCorrect'];
  function rememberOpts(opts) { try { localStorage.setItem('qz.hostOpts', JSON.stringify(Object.fromEntries(HOST_KEEP.map((k) => [k, opts[k]])))); } catch (e) { /* xotira yo'q */ } }
  function create(quiz, opts, btn) {
    sound.unlock();
    btn.disabled = true;
    connect();
    rememberOpts(opts);
    socket.emit('host:create', { quizId: quiz.id, options: opts }, (r) => {
      btn.disabled = false;
      if (r && r.error === 'login') { location.href = '/login?next=' + encodeURIComponent(location.pathname + location.search); return; }
      if (!r || r.error) { toast(t('err.' + ((r && r.error) || 'network')), 'bad'); return; }
      game = { pin: r.pin, hostToken: r.hostToken, joinUrl: r.joinUrl, qr: r.qr, opts: r.opts, title: r.title, total: r.total, look: r.look, langs: r.langs, aiOn: r.aiOn };
      sessionStorage.setItem(SAVE_KEY, JSON.stringify({ pin: game.pin, hostToken: game.hostToken, quiz: quizId }));
      phase = { phase: 'lobby' };
      applyLook();
      render(renderLobby);
      musicFor(phase);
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
    const url = game.joinUrl.replace(/\?pin=\d+$/, '');
    const list = h('div', { class: 'players' }, players.length
      ? players.map((p) => h('button', {
        class: 'chip' + (p.connected ? '' : ' off'), title: t('kick'),
        style: p.team !== null && p.team !== undefined ? { background: COLORS[p.team % 6] } : null,
        onclick: () => { if (confirm(t('kickConfirm', { name: p.name }))) emit('host:kick', { playerId: p.id }); },
      }, av(p.avatar, 34), p.name, p.lang ? h('small', { class: 'chip-lang' }, p.lang.toUpperCase()) : null, p.away ? h('span', { class: 'cheat-badge', title: t('guard.awayCount') }, p.away) : null))
      : h('div', { class: 'lobby-empty' }, h('span', { html: window.STICKERS ? STICKERS.zaru(150, 'hi') : '' }), h('p', { class: 'muted waiting' }, t('waitingPlayers'))));
    const teams = ['team', 'map'].includes(game.opts.mode)
      ? h('div', { class: 'team-legend' }, Array.from({ length: game.opts.teams }, (_, i) => h('span', { class: 'team-chip', style: { background: COLORS[i % 6] } }, t('team.' + i), ' · ', players.filter((p) => p.team === i).length)))
      : null;
    frame('lobby-host', h('div', { class: 'lobby' },
      h('section', { class: 'join-panel' },
        h('div', { class: 'join-steps' },
          h('p', {}, t('joinStep1')), h('p', { class: 'join-url' }, url),
          h('p', {}, t('joinStep2'))),
        h('div', { class: 'pin-big', 'aria-label': t('pin') + ' ' + game.pin },
          [...game.pin].map((d, i) => [i === 3 ? h('span', { class: 'pin-gap', 'aria-hidden': 'true' }) : null, h('span', { class: 'pin-cell', 'aria-hidden': 'true' }, d)])),
        h('figure', { class: 'qr-polaroid taped' }, h('img', { class: 'qr', src: game.qr, alt: t('qrAlt') }), h('figcaption', {}, t('orScan')))),
      h('section', { class: 'lobby-side' },
        h('div', { class: 'lobby-bar' },
          h('span', { class: 'count-badge', 'aria-label': t('playersCount', { n: players.length }) }, h('b', { class: 'player-count' }, players.length), t('playersWord')),
          h('span', { class: 'mode-pill' }, t('modeName.' + game.opts.mode)),
          langPill(),
          h('span', { class: 'spacer' }),
          h('button', { class: 'btn btn-ghost small', onclick: () => emit('host:lock', { locked: !locked }) }, locked ? '🔒 ' + t('unlock') : '🔓 ' + t('lock')),
          h('button', { class: 'btn btn-accent', disabled: !players.length, onclick: () => emit('host:start').then(() => sound.go()) }, t('start'))),
        teams,
        list,
        players.length ? h('div', { class: 'lobby-zaru', 'aria-hidden': 'true', html: window.STICKERS ? STICKERS.zaru(170, 'happy') : '' }) : null)), [h('button', { class: 'btn btn-ghost small', onclick: closeGame }, t('cancel'))]);
  }

  function langPill() {
    const langs = (game && game.langs) || [];
    const ready = langs.length >= 3;
    return h('span', { class: 'lang-pill', title: t('qLang') }, ic('world-map', 20),
      langs.map((l) => l.toUpperCase()).join(' · ') || '—',
      game && game.aiOn && !ready ? h('small', {}, ' ' + t('tr.working')) : null);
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
    const special = ['race', 'survival', 'boss', 'map'].includes(d.mode);
    const nextLabel = d.last && !(scored && special) ? t('finalResults') : scored ? t('nextLabel.' + (special ? d.mode : 'scoreboard')) : t('next');
    frame('result-host', h('div', { class: 'qhost' },
      h('div', { class: 'qhost-head' },
        h('span', { class: 'qcounter' }, `${d.index + 1}/${d.total}`),
        h('h1', { class: 'qtitle' }, q.text || ''),
        h('button', { class: 'btn btn-accent', onclick: () => emit('host:next') }, nextLabel)),
      h('p', { class: 'result-summary' }, t('nAnswered', { n: s.answered }), scored ? ' · ' + t('nCorrect', { n: s.correct }) : ''),
      classQuip(d, s),
      modeInfoLine(d),
      viz), [endBtn()]);
  }

  // Butun sinf natijasiga qarab hazil gap (aniq o'quvchi ustidan kulmaydi — faqat maqtaydi)
  function classQuip(d, s) {
    if (!window.QUIPS || !d.humor || d.humor === 'off' || !(d.eligible >= 2)) return null;
    // Har bir savoldan keyin guruh uchun umumiy gap + mem (natija ulushiga qarab)
    const rate = s.correct / d.eligible;
    const kind = s.correct === d.eligible ? 'all' : d.solo ? 'solo' : s.correct === 0 ? 'none'
      : rate >= 0.75 ? 'good' : rate >= 0.5 ? 'mid' : rate >= 0.25 ? 'weak' : 'bad';
    const line = QUIPS.classLine(d.humor, kind, { name: d.solo || '' });
    const memeKind = { all: 'classAll', solo: 'solo', none: 'classNone', good: 'classGood', mid: 'classMid', weak: 'classWeak', bad: 'classBad' }[kind];
    const meme = window.MEMES ? MEMES.pick(memeKind, d.humor, { name: d.solo || '' }) : null;
    if (!line && !meme) return null;
    const good = ['all', 'solo', 'good'].includes(kind);
    return h('div', { class: 'class-quip-wrap' }, meme ? h('div', { class: 'class-meme', html: meme }) : null, line ? h('p', { class: 'class-quip' + (good ? ' good' : '') }, line) : null);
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

  // ---------- natijadagi rejim satri ----------
  function modeInfoLine(d) {
    const i = d.info;
    if (!i) return null;
    if (d.mode === 'survival') return h('p', { class: 'surv-banner' }, i.saved ? t('allWrongSavedHost') : [ic('red-heart', 28), ' ', t('aliveN', { n: i.alive }), i.out.length ? [' · ', ic('skull', 28), ' ', t('outN', { n: i.out.length })] : null]);
    if (d.mode === 'boss') return h('div', { class: 'boss-mini', style: { margin: '0 auto' } }, h('span', { html: ART.icon('dragon', 44) }),
      h('div', { class: 'hpbar' }, h('i', { style: { width: (i.hp / i.hpMax) * 100 + '%' } }), h('b', {}, `${fmt(i.hp)} / ${fmt(i.hpMax)}`)), h('b', { style: { color: '#ff8787' } }, '−' + fmt(i.dmg)));
    if (d.mode === 'map' && i.events) return h('p', { class: 'result-summary' }, ic('world-map', 28), ' ', t('capturedN', { n: i.events.length }));
    return null;
  }

  // ---------- reyting (rejimga qarab) ----------
  function boardHead(d, title) {
    return h('div', { class: 'qhost-head' },
      h('span', { class: 'qcounter' }, `${d.index + 1}/${d.total}`),
      h('h1', {}, title),
      h('button', { class: 'btn btn-accent', onclick: () => emit('host:next') }, d.last ? t('finalResults') : t('next')));
  }

  function renderScoreboard(d) {
    if (d.race) return renderRace(d);
    if (d.survival) return renderSurvival(d);
    if (d.boss) return renderBoss(d);
    if (d.map) return renderMap(d);
    frame('scoreboard-host', h('div', { class: 'board' },
      boardHead(d, t('scoreboard')),
      d.teams ? teamBars(d.teams) : null,
      leaderList(d.top),
      !d.top.length ? h('p', { class: 'muted' }, t('noPlayers')) : null), [endBtn()]);
  }

  function leaderList(top) {
    return h('ol', { class: 'leader' }, top.map((p, i) => h('li', { style: { animationDelay: i * 90 + 'ms' } },
      h('span', { class: 'lrank' }, i + 1),
      av(p.avatar, 40),
      h('span', { class: 'lname' }, p.name, p.team !== null && p.team !== undefined ? h('span', { class: 'team-dot', style: { background: COLORS[p.team % 6] } }) : null),
      p.delta ? h('span', { class: 'ldelta' }, '+' + fmt(p.delta)) : null,
      h('b', { class: 'lscore' }, fmt(p.score)))));
  }

  function renderRace(d) {
    const R = d.race;
    const pct = (sc) => Math.min(100, (sc / R.finish) * 100);
    const lanes = R.lanes.map((p) => {
      const runner = h('div', { class: 'runner', style: { left: pct(p.prev) + '%' } },
        h('span', { html: ART.camel(['#d4a373', '#c08457', '#e9c49a', '#b5835a'][p.avatar ? p.avatar.c % 4 : 0]) }), av(p.avatar, 32), h('span', { class: 'rname' }, p.name, p.delta ? ' +' + fmt(p.delta) : ''));
      return { el: h('div', { class: 'race-lane' }, runner), runner, to: pct(p.score) };
    });
    const marks = h('div', { class: 'race-marks' }, SILKMAP.RACE.map((m) => {
      const c = SILKMAP.CITIES.find((x) => x.id === m.id);
      return h('div', { class: 'mark', style: { left: m.at * 100 + '%' } }, h('span', { html: ART.dome(['#1c7ed6', '#0ca678', '#e8590c'][SILKMAP.RACE.indexOf(m)]) + (I18N.lang === 'ru' ? c.ru : c.uz) }));
    }));
    frame('scoreboard-host', h('div', { class: 'board' },
      boardHead(d, [ic('two-hump-camel', 48), ' ', t('modeName.race')]),
      h('div', { class: 'race' }, marks, h('div', { class: 'race-finish' }), lanes.map((l) => l.el)),
      R.others ? h('p', { class: 'race-others' }, t('moreCaravans', { n: R.others })) : null), [endBtn()]);
    requestAnimationFrame(() => requestAnimationFrame(() => lanes.forEach((l) => { l.runner.style.left = l.to + '%'; })));
    sound.go();
  }

  function renderSurvival(d) {
    const S = d.survival;
    const hearts = (n) => h('span', { html: ART.hearts(n, 3, 24) });
    frame('scoreboard-host', h('div', { class: 'board' },
      boardHead(d, [ic('red-heart', 44), ' ', t('modeName.survival')]),
      h('p', { class: 'surv-banner' }, S.saved ? t('allWrongSavedHost') : t('aliveOf', { n: S.alive, total: S.total })),
      h('div', { class: 'surv-grid' }, S.rows.map((p) => h('div', { class: 'surv-card' + (p.alive ? '' : ' out') + (p.lost ? ' lost' : '') },
        av(p.avatar, 44), h('span', { class: 'lname' }, p.name), p.alive ? hearts(p.lives) : h('span', { html: ART.icon('skull', 30) }))))), [endBtn()]);
    if (S.rows.some((r) => r.lost)) sound.bad();
  }

  function renderBoss(d) {
    const B = d.boss;
    const box = h('div', { class: 'dragon-box' + (B.dmg ? ' hit' : ''), html: ART.dragon() });
    if (B.dmg) box.append(h('span', { class: 'dmg-float' }, '−' + fmt(B.dmg)));
    const bar = h('i', { style: { width: (B.prevHp / B.hpMax) * 100 + '%' } });
    const label = h('b', {}, `${fmt(B.prevHp)} / ${fmt(B.hpMax)}`);
    frame('scoreboard-host', h('div', { class: 'board' },
      boardHead(d, [ic('dragon', 48), ' ', t('modeName.boss')]),
      h('div', { class: 'boss-wrap' }, box,
        h('div', {}, h('div', { class: 'hpbar' }, bar, label),
          h('h3', { style: { marginTop: '16px' } }, t('topHitters')),
          B.hitters.length ? leaderList(B.hitters.map((p) => ({ ...p, score: p.delta, delta: 0 }))) : h('p', { class: 'muted' }, t('noHits'))))), [endBtn()]);
    requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.width = (B.hp / B.hpMax) * 100 + '%'; FX.countUp(label, B.prevHp, B.hp, 1400); setTimeout(() => { label.textContent = `${fmt(B.hp)} / ${fmt(B.hpMax)}`; }, 1450); }));
    if (B.dmg) sound.good();
    if (B.defeated) setTimeout(() => { box.classList.add('dead'); FX.confetti(3500); Music.fanfare(); }, 1500);
  }

  function renderMap(d) {
    const M = d.map;
    const changed = new Set(M.events.map((e) => e.city));
    const cityName = (id) => { const c = SILKMAP.CITIES.find((x) => x.id === id); return I18N.lang === 'ru' ? c.ru : c.uz; };
    frame('scoreboard-host', h('div', { class: 'board' },
      boardHead(d, [ic('world-map', 44), ' ', t('modeName.map')]),
      h('div', { class: 'map-wrap' },
        h('div', { html: ART.silkMap(M.owners, COLORS, { highlight: changed, lang: I18N.lang }) }),
        h('div', { class: 'map-side' },
          (d.teams || []).map((x) => h('div', { class: 'map-team', style: { borderLeftColor: COLORS[x.team % 6] } }, t('team.' + x.team), h('b', {}, x.cities))),
          M.events.length ? h('div', { class: 'map-events' }, M.events.map((e) => h('div', {}, h('span', { class: 'team-dot', style: { background: COLORS[e.team % 6] } }), ' ', t('team.' + e.team), ' → ', h('b', {}, cityName(e.city)), e.from !== null ? ` (${t('fromTeam', { team: t('team.' + e.from) })})` : ''))) : h('p', { class: 'muted' }, t('noCaptures'))))), [endBtn()]);
    if (M.events.length) sound.good();
  }

  function teamBars(teams) {
    const max = Math.max(1, ...teams.map((x) => x.score));
    return h('div', { class: 'team-bars' }, teams.map((x) => h('div', { class: 'team-bar' },
      h('span', { class: 'tb-name' }, t('team.' + x.team), h('small', {}, ` · ${x.members}`)),
      h('div', { class: 'tb-track' }, h('div', { class: 'tb-fill', style: { width: (x.score / max) * 100 + '%', background: COLORS[x.team % 6] } })),
      h('b', {}, fmt(x.score)))));
  }

  // ---------- sirli sandiq ----------
  function chestLine(d) {
    let text;
    switch (d.outcome) {
      case 'coins': text = t('chestHost.coins', { n: fmt(d.amount) }); break;
      case 'mult': text = t('chestHost.mult', { mult: d.mult, n: fmt(d.amount) }); break;
      case 'take': text = t('chestHost.take', { n: fmt(d.amount), pct: d.pct, name: d.other }); break;
      case 'lose': text = t('chestHost.lose', { n: fmt(d.amount) }); break;
      case 'card': text = t('chestHost.card', { card: t('card.' + d.card) }); break;
      case 'life': text = t('chestHost.life'); break;
      case 'steal': text = t('chestHost.steal', { n: fmt(d.amount), name: d.other }); break;
      case 'swap': text = t('chestHost.swap', { name: d.other }); break;
      default: text = t('chestHost.empty');
    }
    return h('div', {}, av(d.avatar, 36), h('b', {}, d.name), ' — ', text);
  }

  function renderChest(d) {
    const timer = h('p', { class: 'chest-timer' }, '');
    frame('chest-host-screen', h('div', { class: 'board' },
      h('div', { class: 'qhost-head' }, h('span', { class: 'qcounter' }, `${d.index + 1}/${d.total}`), h('h1', {}, ic('wrapped-gift', 44), ' ', t('chestTitle')),
        h('button', { class: 'btn btn-accent', onclick: () => emit('host:next') }, t('next'))),
      h('div', { class: 'chest-host' },
        h('div', {}, h('div', { class: 'chest-btn', html: ART.chest(false) }), h('p', { class: 'result-summary' }, t('chestEligible', { n: d.eligible })), timer),
        h('div', { class: 'chest-feed' }, (d.feed || []).slice().reverse().map(chestLine)))), [endBtn()]);
    stopTimer = countdown(d.endsAt, 10, (sec) => { timer.textContent = sec + ' s'; });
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
          h('td', {}, r.name, r.away ? h('span', { class: 'cheat-badge', title: t('guard.awayCount') }, r.away) : null),
          h('td', {}, h('div', { class: 'mini-track' }, h('i', { style: { width: (r.pos / d.total) * 100 + '%' } })), h('small', {}, r.done ? ' ✔' : ` ${r.pos}/${d.total}`)),
          h('td', {}, r.correct),
          h('td', {}, h('b', {}, fmt(r.score)))))))), []);
  }

  // ---------- to'liq hisobot ----------
  function fullReportCard(d) {
    return h('details', { class: 'card report' }, h('summary', {}, t('fullReport')), window.ReportView.body(d));
  }

  // ---------- podium ----------
  function renderPodium(d) {
    sessionStorage.removeItem(SAVE_KEY);
    if (examStop) { examStop(); examStop = null; }
    examUI = null;
    cryptoUI = null;
    if (d.mode === 'exam') {
      frame('podium-host exam-end', h('div', { class: 'podium-wrap' },
        h('span', { class: 'mode-pill' }, t('modeName.exam')),
        h('h1', {}, d.title),
        h('p', { class: 'muted' }, t('exam.over')),
        examResults(d),
        h('div', { class: 'podium-actions' },
          h('a', { class: 'btn btn-accent', href: '/host?quiz=' + encodeURIComponent(quizId) }, t('playAgain')),
          h('a', { class: 'btn btn-ghost', href: '/library' }, t('backLibrary'))),
        fullReportCard(d)), []);
      sound.end();
      return;
    }
    const place = (p, n) => p ? h('div', { class: 'place p' + n },
      av(p.avatar, 84),
      h('span', { class: 'pl-name' }, p.name),
      h('span', { class: 'pl-score' }, d.mode === 'survival' ? h('span', { html: p.alive ? ART.hearts(p.lives, 3, 20) : ART.icon('skull', 22) }) : null, ' ', fmt(p.score)),
      h('div', { class: 'pl-block' }, h('span', { class: 'medal', html: ART.medal(n, 64) }))) : h('div', { class: 'place p' + n + ' empty' });
    const podium = h('div', { class: 'podium' }, place(d.top[1], 2), place(d.top[0], 1), place(d.top[2], 3));
    const banners = [];
    if (d.boss) banners.push(h('div', { class: d.boss.defeated ? 'victory' : 'defeat' }, d.boss.defeated ? [ic('trophy', 40), ' ', t('bossWinHost')] : [ic('dragon', 40), ' ', t('bossLoseHost')]));
    if (d.mvp && d.mvp.dmg) banners.push(h('p', { class: 'team-win' }, ic('crossed-swords', 34), ' ', t('mvp', { name: d.mvp.name, n: fmt(d.mvp.dmg) })));
    if (d.teams && d.teams.length) banners.push(h('div', { class: 'team-win' }, ic('trophy', 38), ' ', t('teamWins', { team: t('team.' + d.teams[0].team) }), d.mode === 'map' ? ' · ' + t('citiesN', { n: d.teams[0].cities }) : ''));
    // Butun sinf uchun xulosa gapi (o'rtacha to'g'ri javob ulushiga qarab)
    let classSum = null;
    if (window.QUIPS && d.humor && d.humor !== 'off' && typeof d.classRate === 'number') {
      const k = d.classRate >= 0.75 ? 'podiumTop' : d.classRate >= 0.45 ? 'podiumMid' : 'podiumLow';
      const line = QUIPS.classLine(d.humor, k);
      const meme = window.MEMES ? MEMES.pick(k === 'podiumTop' ? 'classAll' : k === 'podiumMid' ? 'classMid' : 'classWeak', d.humor) : null;
      if (line) classSum = h('div', { class: 'class-quip-wrap podium-sum' }, meme ? h('div', { class: 'class-meme', html: meme }) : null, h('p', { class: 'class-quip' + (k === 'podiumTop' ? ' good' : '') }, line));
    }
    frame('podium-host', h('div', { class: 'podium-wrap' },
      h('h1', {}, d.title),
      banners,
      podium,
      d.map ? h('div', { style: { width: 'min(760px, 100%)' }, html: ART.silkMap(d.map.owners, COLORS, { lang: I18N.lang }) }) : null,
      d.teams && d.mode !== 'map' ? teamBars(d.teams) : null,
      classSum,
      h('div', { class: 'podium-actions' },
        h('button', { class: 'btn btn-light', onclick: () => exportCsv(d) }, '⬇ ', t('downloadCsv')),
        h('a', { class: 'btn btn-accent', href: '/host?quiz=' + encodeURIComponent(quizId) }, t('playAgain')),
        h('a', { class: 'btn btn-ghost', href: '/library' }, t('backLibrary'))),
      fullReportCard(d)), []);
    // Baraban → 3-o'rin → 2-o'rin → 1-o'rin + konfetti
    Music.drumroll(2.4);
    requestAnimationFrame(() => podium.classList.add('go'));
    setTimeout(() => { Music.fanfare(); sound.end(); FX.confetti(5000); }, 2600);
  }

  function exportCsv(d) {
    const esc = (v) => { const s = String(v ?? ''); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    const head = ['#', t('name'), t('teamWord'), t('points'), t('correctShort'), t('guard.awayCol'), ...d.summary.map((s, i) => `${i + 1}. ${s.text || t('type.' + s.type)}`)];
    const show = (a) => {
      if (a === null || a === undefined) return '';
      if (Array.isArray(a)) return a.join(',');
      if (typeof a === 'object') return `${a.x.toFixed(2)},${a.y.toFixed(2)}`;
      if (typeof a === 'boolean') return a ? t('true') : t('false');
      return a;
    };
    const rows = d.all.map((p) => [p.rank, p.name, p.team !== null && p.team !== undefined ? t('team.' + p.team) : '', p.score, p.correct, p.away || 0,
      ...p.answers.map((r, i) => (!r ? '' : d.summary[i].scored ? `${r.ok ? '✔' : '✖'} ${r.pts}` : show(r.a)))]);
    const csv = '﻿' + [head, ...rows].map((r) => r.map(esc).join(';')).join('\r\n');
    download(`quizaru-${(d.title || 'natija').replace(/[^\p{L}\p{N}]+/gu, '-')}.csv`, csv, 'text/csv');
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
