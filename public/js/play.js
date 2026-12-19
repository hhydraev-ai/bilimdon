/* O'yinchi (telefon) sahifasi */
(function () {
  'use strict';
  const { h, $, clear, COLORS, shapeFor, svgIcon, sound, clock, countdown, toast, fmt, logo } = UI;
  const t = I18N.t;
  const app = $('#app');
  const params = new URLSearchParams(location.search);
  const SAVE_KEY = 'bd.player';

  let socket = null;
  let me = null; // { pin, token, playerId, name, team, mode, score, avatar, theme, lives }
  let stopTimer = null;
  let lastRender = null;
  let lastScore = 0;

  // O'yin holati brauzer yopilsa ham saqlanadi (6 soat) — internet uzilsa yoki sahifa yopilsa, davom ettirish mumkin
  const SAVE_TTL = 6 * 3600e3;
  const save = () => { try { if (me) localStorage.setItem(SAVE_KEY, JSON.stringify({ ...me, savedAt: Date.now() })); } catch (e) { /* */ } };
  const load = () => {
    let v = null;
    try { v = JSON.parse(localStorage.getItem(SAVE_KEY) || sessionStorage.getItem(SAVE_KEY)); } catch (e) { v = null; }
    if (v && v.savedAt && Date.now() - v.savedAt > SAVE_TTL) v = null;
    return v;
  };
  const forget = () => {
    try { localStorage.removeItem(SAVE_KEY); sessionStorage.removeItem(SAVE_KEY); } catch (e) { /* */ }
    me = null;
    FX.applyTheme('default');
  };
  const av = (a, size, cls) => h('span', { class: 'av-wrap', html: ART.avatar(a, size, cls) });

  I18N.onChange(() => lastRender && lastRender());
  FX.applyTheme('default');

  // ---------- ekran qobig'i ----------
  function frame(cls, body, { bar = true, top = null } = {}) {
    if (stopTimer) { stopTimer(); stopTimer = null; }
    clear(app);
    app.className = 'screen ' + (cls || '');
    const header = top || h('header', { class: 'topbar' }, logo(), h('span', { class: 'spacer' }), I18N.switcher());
    app.append(header, h('main', { class: 'stage' }, body));
    if (bar && me) {
      app.append(h('footer', { class: 'pbar' },
        me.avatar ? av(me.avatar, 30) : null,
        h('span', { class: 'pname' }, me.name),
        me.mode === 'survival' && me.lives !== null ? hearts(me.lives) : null,
        me.team !== null && me.team !== undefined ? teamChip(me.team) : null,
        me.mode === 'exam' ? null : h('span', { class: 'pscore' }, fmt(me.score || 0))));
    }
  }
  const teamChip = (team) => h('span', { class: 'team-chip', style: { background: COLORS[team % 6] } }, t('team.' + team));
  const hearts = (n, total = 3, cls = '') => h('span', { class: 'hearts-wrap ' + cls, 'aria-label': t('livesN', { n }), html: ART.hearts(n, total, cls.includes('big') ? 40 : 20) });
  const big = (slug, size = 96) => h('div', { class: 'big-icon', html: ART.icon(slug, size) });
  const render = (fn) => { lastRender = fn; fn(); };

  // ---------- kirish ----------
  function renderJoin(err, pinValue = '') {
    render(() => {
      const input = h('input', { class: 'big-input', id: 'pin', inputmode: 'numeric', autocomplete: 'off', maxlength: 6, placeholder: t('pinPlaceholder'), value: pinValue, 'aria-label': t('pinPlaceholder') });
      const msg = h('p', { class: 'form-error', role: 'alert' }, err ? t('err.' + err) : '');
      const form = h('form', { class: 'card join-card', onsubmit: (e) => { e.preventDefault(); checkPin(input.value.replace(/\D/g, ''), msg); } },
        input, h('button', { class: 'btn btn-dark btn-block', type: 'submit' }, t('enter')), msg);
      frame('join', [
        h('div', { class: 'join-hero' }, h('h1', {}, t('joinTitle')), h('p', {}, t('joinLead'))),
        form,
        h('a', { class: 'host-link', href: '/login' }, t('hostLink')),
      ], { bar: false });
      input.addEventListener('input', () => { input.value = input.value.replace(/\D/g, '').slice(0, 6); });
      setTimeout(() => input.focus(), 50);
    });
  }

  async function checkPin(pin, msg) {
    sound.unlock();
    if (pin.length < 6) { msg.textContent = t('err.pinShort'); return; }
    try {
      const g = await fetch('/api/game/' + pin).then((r) => r.json());
      if (!g.exists) { msg.textContent = t('err.noGame'); return; }
      if (g.error) { msg.textContent = t('err.' + g.error); return; }
      FX.applyTheme(g.theme);
      renderName(pin, g.title, g.mode, g);
    } catch (e) {
      msg.textContent = t('err.network');
    }
  }

  function savedAvatar() {
    try {
      const a = JSON.parse(localStorage.getItem('bd.avatar'));
      if (a && Number.isInteger(a.a) && Number.isInteger(a.c)) return a;
    } catch (e) { /* */ }
    return { a: Math.floor(Math.random() * ART.AVATAR_COUNT), c: Math.floor(Math.random() * ART.AVATAR_BG.length) };
  }

  function renderName(pin, title, mode, info = {}) {
    const pick = savedAvatar();
    if (!pick.lang) pick.lang = ['uz', 'ru', 'en'].includes(I18N.lang) ? I18N.lang : 'uz';
    render(() => {
      const input = h('input', { class: 'big-input', id: 'nick', maxlength: 20, autocomplete: 'off', placeholder: t('nickPlaceholder'), 'aria-label': t('nickPlaceholder') });
      const msg = h('p', { class: 'form-error', role: 'alert' });
      const dice = h('button', { class: 'btn btn-ghost dice', type: 'button', title: t('randomName'), 'aria-label': t('randomName'), onclick: () => { input.value = I18N.funName(); input.focus(); }, html: ART.icon('game-die', 34) });
      const submit = h('button', { class: 'btn btn-dark btn-block', type: 'submit' }, t('letsGo'));
      const grid = h('div', { class: 'avatar-pick', role: 'radiogroup', 'aria-label': t('pickAvatar') });
      const colors = h('div', { class: 'color-pick', role: 'radiogroup', 'aria-label': t('pickColor') });
      const draw = () => {
        clear(grid);
        clear(colors);
        for (let i = 0; i < ART.AVATAR_COUNT; i++) {
          grid.append(h('button', { type: 'button', class: i === pick.a ? 'on' : '', 'aria-label': (window.BUDDIES ? BUDDIES.name(i) : t('animal.' + i)), 'aria-checked': i === pick.a, role: 'radio', html: ART.avatar({ a: i, c: pick.c }, 64), onclick: () => { pick.a = i; draw(); } }));
        }
        ART.AVATAR_BG.forEach((col, i) => colors.append(h('button', { type: 'button', class: i === pick.c ? 'on' : '', style: { background: col }, role: 'radio', 'aria-checked': i === pick.c, 'aria-label': t('colorN', { n: i + 1 }), onclick: () => { pick.c = i; draw(); } })));
      };
      draw();
      // Savollar tili (o'qituvchi viktorinasi AI orqali tarjima qilingan bo'ladi)
      const langs = h('div', { class: 'lang-pick', role: 'radiogroup', 'aria-label': t('qLang') }, ['uz', 'ru', 'en'].map((l) => h('button', {
        type: 'button', role: 'radio', 'aria-checked': pick.lang === l, class: pick.lang === l ? 'on' : '',
        onclick: () => { pick.lang = l; I18N.setLang(l); },
      }, t('langName.' + l), h('small', {}, { uz: "O'zbekcha", ru: 'Русский', en: 'English' }[l]))));
      // Jamoaviy o'yin: o'quvchi jamoasini o'zi tanlaydi
      const ti = info.teams;
      if (ti) window.TEAM_NAMES = ti.names;
      const choosing = ti && ti.pick === 'choose';
      if (choosing && !(Number.isInteger(pick.team) && pick.team < ti.n)) pick.team = null;
      const teamGrid = choosing ? teamPicker(ti.n, () => pick.team, (i) => { pick.team = i; msg.textContent = ''; }, ti.counts) : null;
      const form = h('form', { class: 'card join-card', onsubmit: (e) => {
        e.preventDefault();
        if (choosing && pick.team === null) { msg.textContent = t('err.noTeam'); teamGrid.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
        goFullscreen(info.guard); join(pin, input.value, pick, msg, submit);
      } },
        h('p', { class: 'game-title' }, title || ''),
        mode ? h('p', { class: 'muted small', style: { textAlign: 'center', margin: 0 } }, t('modeName.' + mode)) : null,
        h('div', { class: 'row' }, input, dice),
        h('p', { class: 'small', style: { margin: 0, fontWeight: 700 } }, t('qLang')),
        langs,
        choosing ? h('p', { class: 'small', style: { margin: 0, fontWeight: 700 } }, t('teams.pick')) : null,
        teamGrid,
        h('p', { class: 'small', style: { margin: 0, fontWeight: 700 } }, t('pickAvatar')),
        grid, colors, submit, msg);
      frame('join', [form, h('button', { class: 'host-link linklike', onclick: () => renderJoin() }, t('otherPin'))], { bar: false });
      setTimeout(() => input.focus(), 50);
    });
  }

  function join(pin, name, avatar, msg, btn) {
    name = name.replace(/\s+/g, ' ').trim();
    if (!name) { msg.textContent = t('err.noName'); return; }
    btn.disabled = true;
    localStorage.setItem('bd.avatar', JSON.stringify({ a: avatar.a, c: avatar.c, lang: avatar.lang }));
    connect();
    socket.emit('player:join', { pin, name, avatar: { a: avatar.a, c: avatar.c }, lang: avatar.lang, team: avatar.team }, (r) => {
      btn.disabled = false;
      if (!r || r.error) { msg.textContent = t('err.' + ((r && r.error) || 'network')); return; }
      me = { pin, token: r.token, score: 0, ...pickInfo(r) };
      save();
      FX.applyTheme(me.theme);
      setupGuard();
      sound.join();
      FX.vibrate(40);
      renderLobby();
    });
  }
  // Jamoa tugmalari: rangli, nomi va a'zolar soni bilan
  function teamPicker(n, get, set, counts) {
    const box = h('div', { class: 'team-pick', role: 'radiogroup', 'aria-label': t('teams.pick') });
    const draw = () => {
      clear(box);
      for (let i = 0; i < n; i++) {
        const on = get() === i;
        box.append(h('button', {
          type: 'button', role: 'radio', 'aria-checked': String(on), class: 'team-opt' + (on ? ' on' : ''),
          style: { '--tc': COLORS[i % 6] },
          onclick: () => { set(i); draw(); },
        }, h('b', {}, t('team.' + i)), counts ? h('small', {}, t('teams.members', { n: counts[i] || 0 })) : null));
      }
    };
    draw();
    return box;
  }
  const pickInfo = (r) => { if (r.teamNames) window.TEAM_NAMES = r.teamNames; return ({ teams: r.teams, teamPick: r.teamPick, playerId: r.playerId, name: r.name, team: r.team, mode: r.mode, title: r.title, avatar: r.avatar, theme: r.theme, lives: r.lives, powerups: r.powerups, lang: r.lang, guard: r.guard }); };

  // ---------- halol o'yin ----------
  // Sayt telefonning skrinshot yoki ekran yordamchisini o'chira olmaydi. Lekin o'quvchi savol paytida
  // boshqa ilovaga o'tsa (Gemini, Google, skrinshotni ulashish, ekran bo'yicha qidiruv) sahifa fokusni yo'qotadi —
  // buni aniqlab, o'qituvchiga xabar beramiz va sozlamaga qarab savolni bloklaymiz.
  let guardCtx = null; // { index } — javob kutilayotgan savol
  let lastAway = 0;
  let guardOn = false;
  function goFullscreen(guard) {
    if (!guard || guard === 'off') return;
    const el = document.documentElement;
    try { if (el.requestFullscreen && !document.fullscreenElement) el.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); } catch (e) { /* */ }
  }
  function away(kind) {
    if (!guardOn || !guardCtx || !socket) return;
    const now = Date.now();
    if (now - lastAway < 1500) return;
    lastAway = now;
    socket.emit('player:away', { index: guardCtx.index, kind });
  }
  function setupGuard() {
    if (!me || !me.guard || me.guard === 'off') return;
    document.body.classList.add('guarded');
    document.documentElement.setAttribute('translate', 'no');
    if (!document.querySelector('.watermark')) {
      const wm = h('div', { class: 'watermark', 'aria-hidden': 'true' }, Array.from({ length: 40 }, () => h('span', {}, me.name + ' · ' + (me.pin || ''))));
      document.body.appendChild(wm);
    }
    if (guardOn) return;
    guardOn = true;
    document.addEventListener('visibilitychange', () => { if (document.hidden) away('hidden'); });
    window.addEventListener('blur', () => away('blur'));
    window.addEventListener('pagehide', () => away('hidden'));
    document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) away('fullscreen'); });
    ['copy', 'cut', 'contextmenu', 'selectstart', 'dragstart'].forEach((ev) => document.addEventListener(ev, (e) => {
      if (!/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) e.preventDefault();
    }));
  }

  // ---------- ulanish ----------
  function connect() {
    if (socket) return;
    socket = io({ transports: ['websocket', 'polling'] });
    socket.on('connect', () => {
      app.classList.remove('offline');
      if (me && me.token) rejoin();
    });
    socket.on('disconnect', () => { app.dataset.offline = t('offlineMsg'); app.classList.add('offline'); });
    socket.on('phase', handle);
    socket.on('cxBreached', (d) => { if (typeof d.score === 'number') { me.score = d.score; save(); const ps = app.querySelector('.cx-credits b'); if (ps) ps.textContent = fmt(d.score); } hackedQueue.push(d); showHacked(); });
    socket.on('kicked', () => { forget(); message('waving-hand', t('kickedTitle'), t('kickedText')); });
    socket.on('ended', () => { forget(); message('waving-hand', t('endedTitle'), t('endedText')); });
  }

  function rejoin() {
    socket.emit('player:rejoin', { pin: me.pin, token: me.token }, (r) => {
      if (!r || r.error) { forget(); renderJoin(r && r.error === 'noGame' ? 'gameGone' : null); return; }
      Object.assign(me, pickInfo(r));
      save();
      FX.applyTheme(me.theme);
      setupGuard();
    });
  }

  function handle(d) {
    if (!me) return;
    clock.sync(d.serverNow);
    if (typeof d.score === 'number') { lastScore = me.score || 0; me.score = d.score; }
    if (typeof d.lives === 'number') me.lives = d.lives;
    save();
    if (d.phase !== 'question' || d.answered || d.spectator) guardCtx = null;
    switch (d.phase) {
      case 'locked': return render(() => renderLocked(d));
      case 'lobby': return renderLobby();
      case 'ready': return render(() => renderReady(d));
      case 'question': return render(() => (d.answered ? renderAnswered() : renderQuestion(d)));
      case 'result': return render(() => renderResult(d));
      case 'chest': return render(() => renderChest(d));
      case 'wait': return render(() => renderWait());
      case 'finished': return render(() => renderFinished(d));
      case 'exam': return render(() => renderExam(d));
      case 'crypto': return render(() => renderCrypto(d));
      case 'podium': return render(() => (d.exam ? renderExamResult(d) : renderPodium(d)));
      default: return undefined;
    }
  }

  // ---------- o'yin ekranlari ----------
  function renderLobby() {
    render(() => frame('lobby', h('div', { class: 'center-msg' },
      me.avatar ? av(me.avatar, 120, 'me-avatar') : h('div', { class: 'pulse-dot' }),
      h('h1', {}, t('youAreIn')),
      h('p', { class: 'muted' }, t('seeName')),
      me.team !== null && me.team !== undefined ? h('p', {}, t('yourTeam'), ' ', teamChip(me.team)) : null,
      me.team !== null && me.team !== undefined && me.teamPick === 'choose' && me.teams > 1 ? h('details', { class: 'team-switch' },
        h('summary', {}, t('teams.change')),
        h('p', { class: 'muted small' }, t('teams.changeHint')),
        teamPicker(me.teams, () => me.team, (i) => {
          if (i === me.team) return;
          socket.emit('player:team', { team: i }, (r) => {
            if (!r || r.error) { toast(t('err.' + ((r && r.error) || 'network')), 'bad'); return; }
            me.team = r.team; save(); FX.vibrate(30); renderLobby();
          });
        })) : null,
      me.mode === 'survival' ? hearts(me.lives ?? 3, 3, 'big-hearts') : null,
      h('p', { class: 'mode-note' }, t('mode.' + me.mode)),
      me.powerups ? h('p', { class: 'mode-note' }, h('span', { html: ART.icon('gem-stone', 22) }), ' ', t('cardsIntro')) : null,
      me.guard && me.guard !== 'off' ? h('p', { class: 'guard-note' }, h('span', { html: ART.icon('shield', 26) }), t(me.guard === 'block' ? 'guard.noteBlock' : 'guard.noteWarn')) : null,
      h('button', { class: 'btn btn-ghost small', onclick: leave }, t('leave')))));
  }

  function leave() {
    if (!confirm(t('leaveConfirm'))) return;
    if (socket) socket.emit('player:leave');
    forget();
    renderJoin();
  }

  function renderWait() {
    frame('wait', h('div', { class: 'center-msg' }, h('div', { class: 'spinner' }), h('h2', {}, t('waitNext'))));
  }

  function renderReady(d) {
    const num = h('div', { class: 'ready-count' }, '');
    frame('ready', h('div', { class: 'center-msg' },
      h('p', { class: 'muted' }, t('questionOf', { n: d.index + 1, total: d.total })),
      h('div', { class: 'type-badge' }, UI.typeIcon(d.type), t('type.' + d.type)),
      num, h('h2', {}, t('getReady'))));
    const end = clock.now() + (d.readyMs || 4000);
    stopTimer = countdown(end, (d.readyMs || 4000) / 1000, (sec) => { num.textContent = sec || ''; });
  }

  function questionTop(d, timerEl) {
    return h('header', { class: 'qtop' },
      h('span', { class: 'qnum' }, `${d.index + 1}/${d.total}`),
      h('span', { class: 'qtype' }, UI.typeIcon(d.question.type), t('type.' + d.question.type)),
      timerEl);
  }

  function renderQuestion(d) {
    const q = d.question;
    const timerEl = h('span', { class: 'timer-pill' }, q.time ? String(q.time) : '');
    const timebar = h('div', { class: 'timebar' }, h('i'));
    let sending = false;
    let timedOut = false;

    const submit = (answer) => {
      if (sending || timedOut) return;
      sending = true;
      app.classList.add('sending');
      socket.emit('player:answer', { index: d.index, answer }, (r) => {
        sending = false;
        app.classList.remove('sending');
        if (r && r.ok) { guardCtx = null; FX.vibrate(25); if (!d.self) renderAnswered(); return; }
        const code = (r && r.error) || 'network';
        if (code === 'closed' || code === 'already') { if (!d.self) renderAnswered(); return; }
        toast(t('err.' + code), 'bad');
      });
    };

    const body = h('div', { class: 'qbody' });
    if (q.text) body.append(h('h2', { class: 'qtext' }, q.text));
    if (q.image && q.type !== 'pin') body.append(h('img', { class: 'qimg', src: q.image, alt: '' }));
    if (d.spectator) {
      body.append(h('div', { class: 'center-msg' }, big('eyes'), h('h2', {}, t('spectator')), h('p', { class: 'muted' }, t('spectatorText'))));
    } else {
      const ui = answerUI(d, q, submit);
      body.append(ui);
      if (d.hide) hideOptions(body, d.hide);
      if ((d.cards && d.cards.length) || d.card) body.append(cardsBar(d, body));
    }

    frame('question q-' + q.type, [timebar, body], { top: questionTop(d, timerEl) });
    guardCtx = d.spectator || q.type === 'slide' ? null : { index: d.index };

    if (q.time && d.endsAt) {
      stopTimer = countdown(d.endsAt, q.time, (sec, frac, changed) => {
        timerEl.textContent = sec;
        timebar.firstChild.style.width = Math.max(0, frac * 100) + '%';
        timerEl.classList.toggle('hurry', sec <= 5);
        if (changed && sec <= 5 && sec > 0) sound.tick();
      }, () => {
        timedOut = true;
        guardCtx = null;
        if (d.self) render(() => timeUp(d));
        else if (!d.spectator) render(() => frame('wait', h('div', { class: 'center-msg' }, big('timer-clock'), h('h2', {}, t('timeUp')), h('p', { class: 'muted' }, t('waitOthers')))));
      });
    } else timerEl.classList.add('hidden');
  }

  // Bonus kartalar paneli
  function cardsBar(d, body) {
    const wrap = h('div', { class: 'cards-wrap' });
    const draw = (cards, active) => {
      clear(wrap);
      if (active) wrap.append(h('div', { class: 'card-active' }, h('span', { html: ART.cardIcon(active, 26) }), ' ', t('cardOn.' + active)));
      if (!cards.length) return;
      wrap.append(h('div', { class: 'cards-bar' }, cards.map((c) => h('button', {
        type: 'button', class: 'pcard', disabled: !!active, title: t('cardHelp.' + c),
        onclick: () => socket.emit('player:card', { index: d.index, card: c }, (r) => {
          if (!r || r.error) { toast(t('err.' + ((r && r.error) || 'network')), 'bad'); return; }
          sound.go();
          FX.vibrate(30);
          if (r.hide) hideOptions(body, r.hide);
          draw(r.cards, r.card);
        }),
      }, h('span', { html: ART.cardIcon(c, 36) }), h('small', {}, t('card.' + c))))));
    };
    draw(d.cards || [], d.card);
    return wrap;
  }

  function hideOptions(root, ids) {
    ids.forEach((id) => { const b = root.querySelector(`.answer[data-id="${id}"]`); if (b) b.classList.add('hidden-by-card'); });
  }

  function timeUp() {
    frame('result res-bad', h('div', { class: 'center-msg' },
      big('timer-clock'), h('h1', {}, t('timeUp')),
      h('button', { class: 'btn btn-light', onclick: () => next() }, t('next'))));
  }

  function next() {
    socket.emit('player:next', {}, (r) => { if (r && r.error) toast(t('err.' + r.error), 'bad'); });
  }

  // ---------- javob berish UI (har bir tur uchun) ----------
  // init — imtihonda oldin saqlangan javob (qayta ochilganda ko'rsatiladi)
  let SUBMIT_LABEL = null;
  const submitText = () => SUBMIT_LABEL || t('submit');
  function answerUI(d, q, submit, init) {
    const has = init !== undefined && init !== null;
    switch (q.type) {
      case 'quiz': return choiceGrid(q, submit, q.multi, has ? init : null);
      case 'poll': return choiceGrid(q, (ids) => submit(ids[0]), false);
      case 'truefalse': {
        const a = tile(1, t('true'), () => submit(true));
        const b = tile(2, t('false'), () => submit(false));
        if (has) (init ? a : b).classList.add('picked');
        return h('div', { class: 'answers two' }, a, b);
      }
      case 'type': return textForm(q.maxLen, t('typeHere'), submit, false, has ? init : '');
      case 'wordcloud': return textForm(q.maxLen, t('oneWord'), submit);
      case 'open': return textForm(q.maxLen, t('writeAnswer'), submit, true);
      case 'puzzle': return puzzleUI(q, submit, has ? init : null);
      case 'slider': return sliderUI(q, submit, has ? init : null);
      case 'pin': return pinUI(q, submit, has ? init : null);
      case 'scale': return scaleUI(q, submit);
      case 'slide': return h('div', { class: 'center-msg' },
        h('p', { class: 'muted' }, t('lookAtScreen')),
        d.self ? h('button', { class: 'btn btn-light', onclick: () => next() }, t('next')) : null);
      default: return h('p', {}, '?');
    }
  }

  function tile(pos, text, onclick, id) {
    return h('button', { class: 'answer', 'data-id': id, style: { background: COLORS[pos % 6] }, onclick }, shapeFor(pos), text ? h('span', { class: 'atext' }, text) : null);
  }

  function choiceGrid(q, submit, multi, init) {
    const chosen = new Set(Array.isArray(init) ? init : []);
    const send = h('button', { class: 'btn btn-dark btn-block send', disabled: !chosen.size, onclick: () => submit([...chosen]) }, submitText());
    const grid = h('div', { class: 'answers n' + q.options.length + (q.options.every((o) => !o.text) ? ' shapes-only' : '') },
      q.options.map((o, pos) => {
        const b = tile(pos, o.text, () => {
          if (!multi) return submit([o.id]);
          if (chosen.has(o.id)) chosen.delete(o.id); else chosen.add(o.id);
          b.classList.toggle('picked', chosen.has(o.id));
          b.setAttribute('aria-pressed', chosen.has(o.id));
          send.disabled = !chosen.size;
        }, o.id);
        if (chosen.has(o.id)) { b.classList.add('picked'); b.setAttribute('aria-pressed', 'true'); }
        return b;
      }));
    return multi ? h('div', { class: 'choice-wrap' }, h('p', { class: 'hint' }, t('pickMany')), grid, send) : grid;
  }

  function textForm(maxLen, placeholder, submit, area, init = '') {
    const input = area
      ? h('textarea', { class: 'text-answer', maxlength: maxLen, rows: 4, placeholder })
      : h('input', { class: 'text-answer', maxlength: maxLen, placeholder, autocomplete: 'off', autocapitalize: 'off' });
    input.value = init || '';
    const counter = h('span', { class: 'counter' }, `${input.value.length}/${maxLen}`);
    const btn = h('button', { class: 'btn btn-dark btn-block', type: 'submit', disabled: !input.value.trim() }, submitText());
    input.addEventListener('input', () => {
      counter.textContent = `${input.value.length}/${maxLen}`;
      btn.disabled = !input.value.trim();
    });
    setTimeout(() => input.focus(), 50);
    return h('form', { class: 'text-form', onsubmit: (e) => { e.preventDefault(); if (input.value.trim()) submit(input.value.trim()); } }, input, counter, btn);
  }

  function puzzleUI(q, submit, init) {
    const ids = q.items.map((it) => it.id);
    const order = Array.isArray(init) && init.length === ids.length && init.every((x) => ids.includes(x)) ? init.slice() : ids;
    const byId = new Map(q.items.map((it) => [it.id, it.text]));
    const list = h('ol', { class: 'puzzle' });
    const draw = () => {
      clear(list);
      order.forEach((id, i) => {
        const move = (dir) => {
          const j = i + dir;
          if (j < 0 || j >= order.length) return;
          [order[i], order[j]] = [order[j], order[i]];
          draw();
        };
        list.append(h('li', { style: { borderLeftColor: COLORS[i % 6] } },
          h('span', { class: 'pidx' }, i + 1),
          h('span', { class: 'ptext' }, byId.get(id)),
          h('span', { class: 'pmove' },
            h('button', { type: 'button', class: 'mv', disabled: i === 0, 'aria-label': t('moveUp'), onclick: () => move(-1) }, '▲'),
            h('button', { type: 'button', class: 'mv', disabled: i === order.length - 1, 'aria-label': t('moveDown'), onclick: () => move(1) }, '▼'))));
      });
    };
    draw();
    return h('div', { class: 'puzzle-wrap' }, h('p', { class: 'hint' }, t('orderHint')), list,
      h('button', { class: 'btn btn-dark btn-block', onclick: () => submit(order.slice()) }, submitText()));
  }

  function sliderUI(q, submit, init) {
    const mid = typeof init === 'number' ? init : q.min + Math.round((q.max - q.min) / 2 / q.step) * q.step;
    const val = h('output', { class: 'slider-val' }, fmtNum(mid));
    const range = h('input', { type: 'range', class: 'range', min: q.min, max: q.max, step: q.step, value: mid, 'aria-label': t('type.slider') });
    range.addEventListener('input', () => { val.textContent = fmtNum(Number(range.value)); });
    return h('div', { class: 'slider-wrap' }, val, range,
      h('div', { class: 'range-ends' }, h('span', {}, fmtNum(q.min)), h('span', {}, fmtNum(q.max))),
      h('button', { class: 'btn btn-dark btn-block', onclick: () => submit(Number(range.value)) }, submitText()));
  }
  const fmtNum = (n) => (Math.round(n * 1000) / 1000).toLocaleString('ru-RU').replace(/ /g, ' ');

  function pinUI(q, submit, init) {
    let point = init && typeof init.x === 'number' ? init : null;
    const marker = h('span', { class: 'pin-marker' + (point ? '' : ' hidden') }, svgIcon('drop', 'pin-icon'));
    if (point) { marker.style.left = point.x * 100 + '%'; marker.style.top = point.y * 100 + '%'; }
    const img = h('img', { src: q.image, alt: '', draggable: false });
    const box = h('div', { class: 'pin-box' }, img, marker);
    const btn = h('button', { class: 'btn btn-dark btn-block', disabled: !point, onclick: () => point && submit(point) }, submitText());
    box.addEventListener('click', (e) => {
      const r = img.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      if (x < 0 || x > 1 || y < 0 || y > 1) return;
      point = { x, y };
      marker.style.left = x * 100 + '%';
      marker.style.top = y * 100 + '%';
      marker.classList.remove('hidden');
      btn.disabled = false;
    });
    return h('div', { class: 'pin-wrap' }, h('p', { class: 'hint' }, t('pinHint')), box, btn);
  }

  function scaleUI(q, submit) {
    const steps = Array.from({ length: q.steps }, (_, i) => i + 1);
    return h('div', { class: 'scale-wrap' },
      h('div', { class: 'scale-row' }, steps.map((n) => h('button', {
        class: 'scale-btn', style: { background: `hsl(${170 - (q.steps - n) * (130 / (q.steps - 1))}, 70%, 42%)` }, onclick: () => submit(n),
      }, n))),
      h('div', { class: 'range-ends' }, h('span', {}, q.low || ''), h('span', {}, q.high || '')));
  }

  function renderLocked(d) {
    guardCtx = null;
    FX.vibrate([300, 100, 300]);
    sound.bad();
    frame('result locked-screen', h('div', { class: 'center-msg' },
      big('shield'),
      h('h1', {}, t('guard.lockedTitle')),
      h('p', {}, t('guard.lockedText')),
      d.self ? h('button', { class: 'btn btn-light', onclick: () => next() }, t('next')) : h('p', { class: 'muted' }, t('waitOthers'))));
  }

  function renderAnswered() {
    frame('answered', h('div', { class: 'center-msg' }, h('div', { class: 'spinner' }), h('h2', {}, t('answerSent')), h('p', { class: 'muted' }, t('waitOthers'))));
  }

  // ---------- natija ----------
  function renderResult(d) {
    let cls = 'res-neutral';
    let icon = 'sparkles';
    let title = d.answered ? t('thanks') : t('noAnswer');
    if (d.spectator) { icon = 'eyes'; title = t('spectator'); } else if (d.scored) {
      if (d.ok) { cls = 'res-good'; icon = 'check-mark-button'; title = t('correct'); sound.good(); FX.vibrate(60); } else { cls = 'res-bad'; icon = d.answered ? 'cross-mark' : 'timer-clock'; title = d.answered ? t('wrong') : t('timeUp'); sound.bad(); FX.vibrate([180, 80, 180]); }
    }
    const pts = h('div', { class: 'pts' }, '+0');
    const kids = [
      h('div', { class: 'res-icon', html: ART.icon(icon, 84) }),
      h('h1', {}, title),
      d.scored && d.ok ? pts : null,
      d.card ? h('p', { class: 'card-active' }, h('span', { html: ART.cardIcon(d.card, 24) }), ' ', t('cardWas.' + d.card)) : null,
      quipFor(d),
      d.scored && d.streak >= 2 ? h('div', { class: 'streak' }, h('span', { class: 'streak-fire', html: ART.icon('fire', 28) }), ' ', t('streak', { n: d.streak })) : null,
    ];
    // Rejimga xos
    if (d.mode === 'survival' && d.lives !== null && d.lives !== undefined) {
      if (d.saved && !d.ok && !d.spectator) kids.push(h('p', { class: 'mode-note' }, t('allWrongSaved')));
      kids.push(hearts(d.lives, 3, 'big-hearts' + (d.lostLife ? ' shake' : '')));
      if (d.lostLife) kids.push(h('p', { class: 'mode-note' }, d.alive ? t('lostLife') : t('eliminated')));
    }
    if (d.mode === 'boss' && d.boss) {
      kids.push(h('div', { class: 'boss-mini' }, h('span', { html: ART.icon('dragon', 40) }),
        h('div', { class: 'hpbar' }, h('i', { style: { width: (d.boss.hp / d.boss.hpMax) * 100 + '%' } }), h('b', {}, fmt(d.boss.hp)))));
      if (d.ok && d.pts) kids.push(h('p', {}, t('youHit', { n: fmt(d.pts) })));
    }
    if (d.mode === 'map' && d.teamCities !== null && d.teamCities !== undefined) {
      kids.push(h('p', { class: 'mode-note' }, teamChip(d.team), ' ', t('teamCitiesN', { n: d.teamCities })));
    }
    if (d.rank && d.mode !== 'boss' && d.mode !== 'map') kids.push(h('p', { class: 'rank' }, t('rankOf', { rank: d.rank, players: d.players })));
    if (d.self) {
      if (d.reveal) kids.push(reveal(d.reveal, d.given));
      kids.push(h('button', { class: 'btn btn-light', onclick: () => next() }, d.index + 1 >= d.total ? t('finish') : t('next')));
    }
    frame('result ' + cls, h('div', { class: 'center-msg' }, kids));
    if (d.scored && d.ok) FX.countUp(pts, 0, d.pts, 700), setTimeout(() => { pts.textContent = '+' + fmt(d.pts); }, 750);
    if (d.scored && d.ok && d.streak >= 3 && d.streak % 3 === 0) FX.confetti(1800, 0.4);
  }

  // Hazil gap: ketma-ket xato yoki to'g'ri javoblar soniga qarab
  function quipFor(d) {
    if (!window.QUIPS || !d.humor || d.humor === 'off' || !d.scored || d.spectator) return null;
    let line = null;
    let kind = 'bad';
    let memeKind = 'wrong';
    if (d.ok) {
      kind = 'good';
      line = d.comeback >= 2 ? QUIPS.comeback(d.humor, d.comeback) : QUIPS.right(d.humor, d.rightRun);
      memeKind = d.comeback >= 2 ? 'comeback' : d.rightRun >= 3 ? 'streak' : 'right';
    } else line = QUIPS.wrong(d.humor, d.wrongTotal || d.wrongRun); // daraja jami xatolar bo'yicha
    const meme = window.MEMES ? MEMES.pick(memeKind, d.humor, { name: me.name || '' }) : null;
    if (!line && !meme) return null;
    return h('div', { class: 'quip-wrap' }, meme ? h('div', { html: meme }) : null, line ? h('p', { class: 'quip quip-' + kind }, line) : null);
  }

  // Mustaqil rejimda to'g'ri javobni ko'rsatish
  function reveal(q, given) {
    const box = h('div', { class: 'reveal' });
    const line = (label, text) => box.append(h('p', {}, h('b', {}, label + ': '), text));
    switch (q.type) {
      case 'quiz':
        line(t('correctAnswer'), q.options.filter((o) => q.correct.includes(o.id)).map((o) => o.text).join(', '));
        break;
      case 'truefalse':
        line(t('correctAnswer'), q.correct ? t('true') : t('false'));
        break;
      case 'type':
        line(t('correctAnswer'), q.accepted.join(' / '));
        break;
      case 'puzzle':
        box.append(h('b', {}, t('correctOrder') + ':'), h('ol', {}, q.solution.map((s) => h('li', {}, s))));
        break;
      case 'slider':
        line(t('correctAnswer'), fmtNum(q.correct) + (q.tolerance ? ` (±${fmtNum(q.tolerance)})` : ''));
        if (given !== null && given !== undefined) line(t('yourAnswer'), fmtNum(given));
        break;
      case 'pin': {
        if (!q.image) return null;
        const pb = h('div', { class: 'pin-box small' }, h('img', { src: q.image, alt: '' }));
        pb.append(h('span', { class: 'pin-target', style: { left: q.target.x * 100 + '%', top: q.target.y * 100 + '%', width: q.radius * 200 + '%', paddingBottom: q.radius * 200 + '%' } }));
        if (given) pb.append(h('span', { class: 'pin-marker', style: { left: given.x * 100 + '%', top: given.y * 100 + '%' } }, svgIcon('drop', 'pin-icon')));
        box.append(pb);
        break;
      }
      default:
        return null;
    }
    return box;
  }

  // ---------- sirli sandiq ----------
  function chestText(r) {
    switch (r.outcome) {
      case 'coins': return t('chest.coins', { n: fmt(r.amount) });
      case 'mult': return t('chest.mult', { mult: r.mult, n: fmt(r.amount) });
      case 'take': return t('chest.take', { n: fmt(r.amount), pct: r.pct, name: r.other || '' });
      case 'lose': return t('chest.lose', { n: fmt(r.amount) });
      case 'card': return t('chest.card', { card: t('card.' + r.card) });
      case 'life': return t('chest.life');
      case 'steal': return t('chest.steal', { n: fmt(r.amount), name: r.other });
      case 'swap': return t('chest.swap', { name: r.other });
      default: return t('chest.empty');
    }
  }

  function renderChest(d) {
    const gold = me.mode === 'gold';
    const timer = h('p', { class: 'chest-timer muted' }, '');
    if (!d.eligible) {
      frame('chest-screen', h('div', { class: 'center-msg' }, h('div', { style: { width: '160px', opacity: 0.5 }, html: ART.chest(false) }), h('h2', {}, t('noChestTitle')), h('p', { class: 'muted' }, t('noChestText'))));
      return;
    }
    const showResult = (r) => {
      frame('chest-screen', h('div', { class: 'center-msg' },
        h('div', { style: { width: '200px' }, html: ART.chest(true) }),
        h('p', { class: 'chest-result' }, chestText(r))));
      const dud = r.outcome === 'empty' || r.outcome === 'lose';
      if (!dud) { sound.good(); FX.confetti(1500, 0.5); } else sound.bad && sound.bad();
      FX.vibrate(80);
    };
    // take/swap uchun nishon tanlash
    const pickTarget = (info) => {
      const list = h('div', { class: 'chest-targets' },
        (info.targets || []).map((tg) => h('button', {
          class: 'target-btn', onclick: () => {
            [...list.querySelectorAll('button')].forEach((x) => { x.disabled = true; });
            socket.emit('player:chestTarget', { targetId: tg.id }, (r) => {
              if (!r || r.error) { toast(t('err.' + ((r && r.error) || 'network')), 'bad'); return; }
              if (typeof r.score === 'number') { me.score = r.score; save(); }
              showResult(r);
            });
          },
        }, h('span', { class: 'target-ava', html: ART.avatar(tg.avatar, 44) }),
          h('span', { class: 'target-name' }, tg.name),
          h('span', { class: 'target-score' }, fmt(tg.score)))));
      frame('chest-screen', h('div', { class: 'center-msg' },
        h('h2', {}, t(info.outcome === 'swap' ? 'chest.pickSwap' : 'chest.pickTake', { pct: info.pct || '' })),
        list, timer));
      stopTimer = countdown(info.endsAt || d.endsAt, 10, (sec) => { timer.textContent = sec + ' s'; });
    };
    const handle = (r, animatedBtn) => {
      if (!r || r.error) { toast(t('err.' + ((r && r.error) || 'network')), 'bad'); if (animatedBtn) { animatedBtn.classList.remove('opening'); animatedBtn.disabled = false; } return; }
      if (typeof r.score === 'number') { me.score = r.score; save(); }
      if (r.needTarget) { pickTarget(r); return; }
      setTimeout(() => showResult(r), 500);
    };
    if (d.opened) return showResult(d.opened);
    const openOne = (btn) => {
      btn.classList.add('opening');
      [...document.querySelectorAll('.chest-btn')].forEach((x) => { x.disabled = true; });
      socket.emit('player:chest', {}, (r) => handle(r, btn));
    };
    if (gold) {
      // Xazina sandiqlari: 3 sandiqdan birini tanlash (natija tasodifiy)
      const chests = [0, 1, 2].map(() => h('button', { class: 'chest-btn gold3', 'aria-label': t('openChest'), html: ART.chest(false), onclick: (e) => openOne(e.currentTarget) }));
      frame('chest-screen', h('div', { class: 'center-msg' }, h('h1', {}, t('chestTitle')), h('div', { class: 'chest-row' }, chests), h('p', {}, t('pickChest')), timer));
    } else {
      const btn = h('button', { class: 'chest-btn', 'aria-label': t('openChest'), html: ART.chest(false), onclick: () => openOne(btn) });
      frame('chest-screen', h('div', { class: 'center-msg' }, h('h1', {}, t('chestTitle')), btn, h('p', {}, t('tapChest')), timer));
    }
    stopTimer = countdown(d.endsAt, 10, (sec) => { timer.textContent = sec + ' s'; });
  }


  // ---------- Seyf buzar (o'z tezligida) ----------
  // Seyf buzar: tungi daftar varag'i, terminal yozuvi. Bosqichlar serverdan keladi (d.stage).
  const OUT_META = {
    none: { icon: 'cross-mark', key: 'cx.out.none' },
    c10: { icon: 'money-bag', key: 'cx.out.plus', n: 10 },
    c20: { icon: 'money-bag', key: 'cx.out.plus', n: 20 },
    c30: { icon: 'gem-stone', key: 'cx.out.plus', n: 30 },
    c50: { icon: 'gem-stone', key: 'cx.out.plus', n: 50 },
    x2: { icon: 'high-voltage', key: 'cx.out.x2' },
    x3: { icon: 'fireworks', key: 'cx.out.x3' },
    hack: { icon: 'crossed-swords', key: 'cx.out.hack' },
  };
  let cxBooted = false;
  const mmssC = (sec) => { sec = Math.max(0, sec); return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); };
  function cryptoTop(d) {
    const timer = h('span', { class: 'cx-timer', role: 'timer' });
    const top = h('header', { class: 'cx-top' },
      h('span', { class: 'cx-name' }, me.name),
      h('span', { class: 'cx-credits', title: t('cx.credits') }, h('b', {}, fmt(me.score || 0)), ' ◈'),
      d.goal ? h('span', { class: 'cx-goal' }, t('cx.goalShort', { n: fmt(d.goal) })) : timer);
    const start = () => { if (d.endsAt) stopTimer = countdown(d.endsAt, Math.max(1, (d.endsAt - clock.now()) / 1000), (sec) => { timer.textContent = mmssC(sec); timer.classList.toggle('hurry', sec <= 30); }); };
    return { el: top, start };
  }
  const cxLines = (lines) => h('div', { class: 'cx-term' }, lines.map((l, i) => h('p', { class: 'cx-line', style: { animationDelay: i * 0.25 + 's' } }, '> ', l)));
  const cxEmit = (ev, data, cb) => socket.emit(ev, data || {}, (r) => {
    // 'stage' / 'wait' — eskirgan (ikki marta) bosish; jim o'tkazib yuboriladi
    if (!r || r.error) { if (r && (r.error === 'wait' || r.error === 'stage')) return; toast(t('err.' + ((r && r.error) || 'network')), 'bad'); return; }
    if (cb) cb(r);
  });
  // "Istalgan joyni bosing": butun ekran bo'ylab bir marta ishlaydi
  const tapToContinue = () => {
    let used = false;
    const on = (e) => {
      const b = e.target.closest('button');
      if (used || (b && !b.classList.contains('cx-continue') && !b.disabled)) return;
      if (e.target.closest('.cx-hacked') || document.querySelector('.cx-hacked')) return;
      used = true; app.removeEventListener('click', on); cxEmit('crypto:next', {}, null);
      setTimeout(() => { used = false; }, 1500);
    };
    app.addEventListener('click', on);
    const prev = stopTimer; stopTimer = () => { app.removeEventListener('click', on); if (prev) prev(); };
  };

  function renderCrypto(d) {
    guardCtx = d.stage === 'question' && d.q ? { index: d.q.index } : null;
    const stage = h('div', { class: 'cx-stage' });
    const show = (body) => { stage.replaceChildren(body); };
    const mount = (cls) => { const tp = cryptoTop(d); frame('cx-screen ' + cls, stage, { top: tp.el, bar: false }); tp.start(); };

    if (d.stage === 'password') {
      cxBooted = false;
      const opts = h('div', { class: 'cx-pw-grid' }, d.options.map((pw, i) => h('button', {
        class: 'cx-pw', onclick: (e) => {
          [...opts.children].forEach((b) => { b.disabled = true; });
          e.currentTarget.classList.add('on');
          stage.append(cxLines([t('cx.authOk'), t('cx.loading'), '. . . . . .']));
          setTimeout(() => cxEmit('crypto:password', { i }), 1200);
        },
      }, pw)));
      show(h('div', { class: 'cx-boot' }, h('h1', { class: 'cx-title' }, t('cx.welcome')),
        cxLines([t('cx.newUser'), t('cx.portal'), t('cx.choosePw')]), opts,
        h('p', { class: 'cx-hint' }, t('cx.pwHint'))));
      mount('cx-password');
      return;
    }

    if (d.stage === 'question') {
      const q = d.q;
      const body = h('div', { class: 'qbody cx-q' });
      if (q.text) body.append(h('h2', { class: 'qtext' }, q.text));
      if (q.image && q.type !== 'pin') body.append(h('img', { class: 'qimg', src: q.image, alt: '' }));
      let sent = false;
      body.append(answerUI({ ...d, self: false }, q, (answer) => {
        if (sent) return; sent = true;
        app.classList.add('sending');
        socket.emit('crypto:answer', { answer }, (r) => { app.classList.remove('sending'); if (!r || r.error) { sent = false; toast(t('err.' + ((r && r.error) || 'network')), 'bad'); } });
      }));
      show(body);
      mount('question cx-question q-' + q.type);
      return;
    }

    if (d.stage === 'result') {
      const ok = d.ok;
      const cont = h('button', { class: 'btn btn-block cx-continue', disabled: !ok }, ok ? t('cx.tapContinue') : '');
      const card = h('div', { class: 'cx-result ' + (ok ? 'ok' : 'no') },
        h('div', { class: 'cx-banner' }, ok ? t('cx.correct') : t('cx.incorrect')),
        big(ok ? 'check-mark-button' : 'cross-mark', 84),
        !ok && d.right ? h('p', { class: 'cx-right' }, h('b', {}, t('rep.rightAnswer') + ': '), d.right === 'true' ? t('true') : d.right === 'false' ? t('false') : d.right) : null,
        cont);
      show(card);
      mount('cx-result-screen');
      if (ok) { sound.good(); FX.confetti(900, 0.35); FX.vibrate(30); tapToContinue(); } else {
        sound.bad && sound.bad(); FX.vibrate([60, 40, 60]);
        const tick = () => {
          const left = Math.ceil((d.lockUntil - clock.now()) / 1000);
          if (left > 0) { cont.textContent = t('cx.waitN', { n: left }); return; }
          clearInterval(iv); cont.disabled = false; cont.textContent = t('cx.tapContinue'); tapToContinue();
        };
        const iv = setInterval(tick, 200); tick();
        const prevStop = stopTimer; stopTimer = () => { clearInterval(iv); if (prevStop) prevStop(); };
      }
      return;
    }

    if (d.stage === 'choose' || d.stage === 'reveal') {
      const rev = d.stage === 'reveal' ? d : null;
      const boxes = [0, 1, 2].map((i) => {
        const opened = rev && rev.box === i;
        const meta = opened ? OUT_META[rev.out] || OUT_META.none : null;
        return h(rev ? 'div' : 'button', {
          class: 'cx-box' + (opened ? ' open out-' + rev.out : '') + (rev && !opened ? ' dim' : ''), 'aria-label': t('cx.boxN', { n: i + 1 }),
          onclick: (e) => { [...e.currentTarget.parentNode.children].forEach((b) => { b.disabled = true; }); e.currentTarget.classList.add('opening'); cxEmit('crypto:pick', { box: i }); },
        }, opened ? h('span', { class: 'cx-box-in' }, h('span', { html: ART.icon(meta.icon, 56) }), h('b', {}, t(meta.key, { n: meta.n || '' }))) : h('span', { class: 'cx-q-mark' }, '?'));
      });
      const wrap = h('div', { class: 'cx-choose' },
        h('h1', { class: 'cx-title' }, rev ? t('cx.tapNext') : t('cx.chooseOut')),
        h('div', { class: 'cx-boxes' }, boxes),
        rev ? h('p', { class: 'cx-reveal-text' }, revealText(rev)) : h('p', { class: 'cx-hint' }, t('cx.chooseHint')));
      show(wrap);
      mount('cx-choose-screen');
      if (rev) {
        if (rev.out === 'none') sound.bad && sound.bad(); else { sound.good(); if (['x2', 'x3', 'hack', 'c50'].includes(rev.out)) FX.confetti(1200, 0.5); }
        FX.vibrate(50);
        setTimeout(() => tapToContinue(), 350);
      }
      return;
    }

    if (d.stage === 'hack') {
      const done = d.guessed !== null && d.guessed !== undefined;
      const opts = h('div', { class: 'cx-pw-grid' }, d.options.map((pw, i) => h('button', {
        class: 'cx-pw' + (done && d.guessed === i ? (d.ok ? ' on ok' : ' on no') : ''), disabled: done,
        onclick: (e) => {
          [...opts.children].forEach((b) => { b.disabled = true; });
          e.currentTarget.classList.add('on');
          stage.querySelector('.cx-boot').append(cxLines([t('cx.processing')]));
          setTimeout(() => cxEmit('crypto:guess', { i }), 700);
        },
      }, pw)));
      const box = h('div', { class: 'cx-boot cx-hack' },
        h('h1', { class: 'cx-title' }, t('cx.hacking'), ' ', h('span', { class: 'cx-target' }, av(d.targetAvatar, 34), d.target)),
        cxLines([t('cx.guessPw')]), opts,
        done ? h('div', { class: 'cx-verdict ' + (d.ok ? 'ok' : 'no') },
          h('b', {}, d.ok ? t('cx.correct') : t('cx.incorrect')), ' ',
          d.ok ? t('cx.stole', { n: fmt(d.amount), name: d.target }) : t('cx.failed')) : null,
        done ? h('button', { class: 'btn btn-block cx-continue' }, t('cx.tapContinue')) : null);
      show(box);
      mount('cx-hack-screen');
      if (done) { if (d.ok) { sound.good(); FX.confetti(1400, 0.6); } else sound.bad && sound.bad(); tapToContinue(); }
      return;
    }
  }

  function revealText(r) {
    switch (r.out) {
      case 'none': return t('cx.rev.none');
      case 'x2': case 'x3': return t('cx.rev.mult', { m: r.out === 'x2' ? 2 : 3, n: fmt(r.gain) });
      case 'hack': return t('cx.rev.hack', { name: r.target || '' });
      default: return t('cx.rev.plus', { n: fmt(r.gain) });
    }
  }

  // Qurbon: qayerda bo'lmasin kichik vazifani bajarmaguncha o'yin to'sib turiladi
  const hackedQueue = [];
  let hackedOpen = false;
  function showHacked() {
    if (hackedOpen || !hackedQueue.length) return;
    hackedOpen = true;
    const d = hackedQueue.shift();
    let seed = d.seed || 1;
    const rnd = (n) => { seed = (seed * 9301 + 49297) % 233280; return Math.floor((seed / 233280) * n); };
    const body = h('div', { class: 'cx-task' });
    const close = () => { overlay.remove(); hackedOpen = false; FX.vibrate(30); sound.good(); showHacked(); };
    const task = d.task;
    if (task === 'temperature') {
      const target = 60 + rnd(60); let cur = target + (rnd(2) ? 1 : -1) * (8 + rnd(15));
      const val = h('span', { class: 'cx-temp' }, cur + '°');
      const step = (k) => { cur += k; val.textContent = cur + '°'; if (cur === target) setTimeout(close, 250); };
      body.append(h('p', {}, t('cx.task.temp', { n: target })), h('div', { class: 'cx-temp-row' },
        h('button', { class: 'cx-key', onclick: () => step(-1), 'aria-label': '−1' }, '<'), val, h('button', { class: 'cx-key', onclick: () => step(1), 'aria-label': '+1' }, '>')));
    } else if (task === 'numbers') {
      const nums = [1, 2, 3, 4, 5, 6, 7, 8]; for (let i = nums.length - 1; i > 0; i--) { const k = rnd(i + 1); [nums[i], nums[k]] = [nums[k], nums[i]]; }
      let want = 1;
      body.append(h('p', {}, t('cx.task.numbers')), h('div', { class: 'cx-grid4' }, nums.map((n) => h('button', {
        class: 'cx-key', onclick: (e) => { if (n === want) { e.currentTarget.classList.add('done'); e.currentTarget.disabled = true; want++; if (want > 8) setTimeout(close, 250); } else { FX.vibrate(60); e.currentTarget.classList.add('shake'); setTimeout(() => e.currentTarget.classList.remove('shake'), 300); } },
      }, n))));
    } else if (task === 'colors') {
      const cols = [['#e8590c', 'cx.c.orange'], ['#099268', 'cx.c.green'], ['#4263eb', 'cx.c.blue'], ['#d6336c', 'cx.c.pink']];
      const order = cols.slice(); for (let i = order.length - 1; i > 0; i--) { const k = rnd(i + 1); [order[i], order[k]] = [order[k], order[i]]; }
      let step = 0;
      const seq = h('p', { class: 'cx-seq' }, order.map(([c, k], i) => h('span', { style: { color: c } }, (i ? ' → ' : '') + t(k))));
      body.append(h('p', {}, t('cx.task.colors')), seq, h('div', { class: 'cx-grid4' }, cols.map(([c]) => h('button', {
        class: 'cx-key cx-color', style: { background: c }, 'aria-label': c,
        onclick: (e) => { if (c === order[step][0]) { e.currentTarget.classList.add('done'); e.currentTarget.disabled = true; step++; if (step >= order.length) setTimeout(close, 250); } else { FX.vibrate(60); step = 0; body.querySelectorAll('.cx-color').forEach((b) => { b.disabled = false; b.classList.remove('done'); }); } },
      }))));
    } else {
      const goal = Array.from({ length: 9 }, () => rnd(2) === 1);
      if (!goal.some(Boolean)) goal[4] = true;
      const cur = Array(9).fill(false);
      const check = () => { if (cur.every((v, i) => v === goal[i])) setTimeout(close, 250); };
      body.append(h('p', {}, t('cx.task.pattern')), h('div', { class: 'cx-pattern-row' },
        h('div', { class: 'cx-pat goal' }, goal.map((v) => h('i', { class: v ? 'on' : '' }))),
        h('div', { class: 'cx-pat' }, cur.map((v, i) => h('button', { class: 'cx-cell', 'aria-label': String(i + 1), onclick: (e) => { cur[i] = !cur[i]; e.currentTarget.classList.toggle('on', cur[i]); check(); } })))));
    }
    const overlay = h('div', { class: 'cx-hacked', role: 'alertdialog', 'aria-modal': 'true' },
      h('div', { class: 'cx-hacked-card' },
        h('div', { class: 'cx-hacked-head' }, t('cx.hackedBy', { name: d.by, n: fmt(d.amount) })),
        body));
    document.body.append(overlay);
    sound.bad && sound.bad();
    FX.vibrate([100, 50, 100]);
  }

  // ---------- imtihon ----------
  const mmss = (sec) => { sec = Math.max(0, sec); const m = Math.floor(sec / 60); return m + ':' + String(sec % 60).padStart(2, '0'); };
  let examCur = 0;
  let examKey = '';
  function renderExam(d) {
    const qs = d.questions;
    const answers = Object.assign({}, d.answers);
    const locked = new Set(d.locked || []);
    const key = qs.map((q) => q.index).join(',');
    if (key !== examKey) { examKey = key; examCur = 0; }
    examCur = Math.min(examCur, qs.length - 1);
    const total = (d.endsAt - d.startedAt) / 1000;
    const answeredN = () => qs.filter((q) => answers[q.index] !== undefined).length;

    if (d.done) {
      guardCtx = null;
      const timerEl = h('span', { class: 'exam-wait-clock' });
      frame('exam-done', h('div', { class: 'center-msg' },
        big('check-mark-button'),
        h('h1', {}, t('exam.submittedTitle')),
        h('p', {}, t('exam.answeredOf', { n: answeredN(), total: qs.length })),
        h('p', { class: 'muted' }, t('exam.waitResult')), timerEl));
      stopTimer = countdown(d.endsAt, total, (sec) => { timerEl.textContent = mmss(sec); });
      return;
    }

    const timerEl = h('span', { class: 'timer-pill exam-timer', role: 'timer' });
    // Boshlang'ich kenglik darhol to'g'ri qo'yiladi — qayta chizilganda chiziq "sakramaydi"
    const timeFill = h('i', { style: { width: Math.max(0, Math.min(1, clock.left(d.endsAt) / 1000 / total)) * 100 + '%' } });
    const nav = h('nav', { class: 'exam-nav', 'aria-label': t('exam.navLabel') }, qs.map((q, i) => h('button', {
      class: 'en-btn' + (i === examCur ? ' cur' : '') + (answers[q.index] !== undefined ? ' ans' : '') + (locked.has(q.index) ? ' lock' : ''),
      'aria-current': i === examCur ? 'step' : null,
      'aria-label': t('exam.goTo', { n: i + 1 }),
      onclick: () => { examCur = i; render(() => renderExam({ ...d, answers })); },
    }, i + 1)));
    const q = qs[examCur];
    const go = (i) => { examCur = Math.max(0, Math.min(qs.length - 1, i)); render(() => renderExam({ ...d, answers })); };
    let sending = false;
    const save = (answer) => {
      if (sending) return;
      sending = true;
      app.classList.add('sending');
      socket.emit('player:examAnswer', { index: q.index, answer }, (r) => {
        sending = false;
        app.classList.remove('sending');
        if (r && r.ok) {
          answers[q.index] = answer;
          FX.vibrate(20);
          // Bir tanlovli savollarda keyingi savolga o'zi o'tadi
          const auto = (q.type === 'quiz' && !q.multi) || q.type === 'truefalse';
          if (auto && examCur < qs.length - 1) setTimeout(() => go(examCur + 1), 250);
          else render(() => renderExam({ ...d, answers }));
          return;
        }
        toast(t('err.' + ((r && r.error) || 'network')), 'bad');
        if (r && (r.error === 'closed' || r.error === 'locked')) socket.emit('player:rejoin', { pin: me.pin, token: me.token }, () => {});
      });
    };
    const body = h('div', { class: 'qbody exam-q' });
    if (q.text) body.append(h('h2', { class: 'qtext' }, q.text));
    if (q.image && q.type !== 'pin') body.append(h('img', { class: 'qimg', src: q.image, alt: '' }));
    if (locked.has(q.index)) {
      body.append(h('div', { class: 'center-msg' }, big('shield', 72), h('p', {}, t('exam.lockedQ'))));
    } else {
      SUBMIT_LABEL = t('exam.save');
      body.append(answerUI({ ...d, self: false }, q, save, answers[q.index]));
      SUBMIT_LABEL = null;
      if (answers[q.index] !== undefined) body.append(h('p', { class: 'exam-saved' }, '✓ ', t('exam.saved')));
    }
    const left = qs.length - answeredN();
    const foot = h('div', { class: 'exam-foot' },
      h('button', { class: 'btn btn-ghost', disabled: examCur === 0, onclick: () => go(examCur - 1) }, '← ', t('exam.prev')),
      examCur < qs.length - 1 ? h('button', { class: 'btn btn-light', onclick: () => go(examCur + 1) }, t('exam.next'), ' →') : null,
      h('button', { class: 'btn btn-accent', onclick: () => {
        const msg = left ? t('exam.submitConfirmLeft', { n: left }) : t('exam.submitConfirm');
        if (!confirm(msg)) return;
        socket.emit('player:examSubmit', {}, (r) => { if (!r || r.error) toast(t('err.' + ((r && r.error) || 'network')), 'bad'); });
      } }, t('exam.submit')));
    // Yuqori panel (vaqt, savol raqami, savollar ro'yxati) varaq pastga tushirilganda ham ko'rinib turadi
    const top = h('div', { class: 'exam-sticky' },
      h('header', { class: 'qtop exam-top' },
        h('span', { class: 'qnum' }, `${examCur + 1}/${qs.length}`),
        h('span', { class: 'qtype' }, t('exam.answeredOf', { n: answeredN(), total: qs.length })),
        timerEl),
      h('div', { class: 'exam-timeline' }, timeFill),
      nav);
    frame('question exam-screen q-' + q.type, [body, foot], { top });
    // Joriy savol tugmasi ko'rinadigan joyga suriladi
    const curBtn = nav.querySelector('.en-btn.cur');
    if (curBtn) nav.scrollLeft = Math.max(0, curBtn.offsetLeft - nav.clientWidth / 2 + curBtn.offsetWidth / 2);
    guardCtx = locked.has(q.index) ? null : { index: q.index };
    stopTimer = countdown(d.endsAt, total, (sec, frac, changed) => {
      timerEl.textContent = mmss(sec);
      timeFill.style.width = Math.max(0, Math.min(1, frac)) * 100 + '%';
      timerEl.classList.toggle('hurry', sec <= 60);
      top.classList.toggle('hurry', sec <= 60);
      if (changed && sec <= 10 && sec > 0) sound.tick();
    }, () => { guardCtx = null; timerEl.textContent = '0:00'; });
  }

  function renderExamResult(d) {
    const e = d.exam;
    guardCtx = null;
    examKey = '';
    const g = e.grades || {};
    const review = e.review ? h('details', { class: 'exam-review' }, h('summary', {}, t('exam.reviewTitle')),
      h('ol', {}, e.review.map((r) => h('li', { class: r.ok ? 'ok' : 'no' },
        h('p', { class: 'rv-q' }, r.ok ? '✓ ' : '✗ ', r.text || ''),
        !r.ok ? h('p', { class: 'small' }, h('b', {}, t('exam.yourAnswer') + ': '), r.answered ? tfText(r.given) : t('rep.noAnswer')) : null,
        !r.ok ? h('p', { class: 'small' }, h('b', {}, t('rep.rightAnswer') + ': '), tfText(r.right) || t('rep.pinArea')) : null)))) : null;
    frame('podium-screen exam-result g-' + e.grade, h('div', { class: 'center-msg' },
      me.avatar ? av(me.avatar, 90, 'me-avatar') : null,
      h('p', { class: 'muted' }, t('exam.yourResult')),
      h('div', { class: 'exam-pct' }, e.pct + '%'),
      h('div', { class: 'grade-badge g-' + e.grade }, t('grade.' + e.grade)),
      h('p', {}, t('correctOf', { n: e.correct, total: e.total })),
      h('p', { class: 'muted small' }, t('exam.scaleLine', { p: g.pass, g: g.good, e: g.excellent })),
      review,
      h('button', { class: 'btn btn-light', onclick: () => { forget(); renderJoin(); } }, t('playAgain'))));
    if (e.grade === 'excellent') FX.confetti(4000, 1);
    else if (e.grade !== 'fail') sound.end();
  }
  const tfText = (v) => (v === 'true' ? t('true') : v === 'false' ? t('false') : v);

  function renderFinished(d) {
    frame('finished', h('div', { class: 'center-msg' },
      big('trophy'),
      h('h1', {}, t('allDone')),
      h('p', { class: 'score-big' }, fmt(d.score), ' ', h('small', {}, t('points'))),
      h('p', {}, t('correctOf', { n: d.correct, total: d.totalScored })),
      d.rank ? h('p', { class: 'rank' }, t('rankOf', { rank: d.rank, players: d.players })) : null,
      h('p', { class: 'muted' }, t('waitHostEnd'))));
  }

  function renderPodium(d) {
    sound.end();
    const medal = h('div', { class: 'big-icon', html: ART.medal(d.rank, 90) });
    const extra = [];
    if (d.mode === 'boss' && d.boss) extra.push(h('p', { class: d.boss.defeated ? 'victory' : 'defeat' }, d.boss.defeated ? t('bossWin') : t('bossLose')), h('p', {}, t('yourDamage', { n: fmt(d.dmg) })));
    if (d.mode === 'survival') extra.push(h('p', { class: 'mode-note' }, d.alive ? t('survived') : t('eliminated')));
    frame('podium-screen', h('div', { class: 'center-msg' },
      me.avatar ? av(me.avatar, 110, 'me-avatar') : null,
      medal,
      h('h1', {}, t('placeN', { rank: d.rank })),
      h('p', { class: 'muted' }, t('ofPlayers', { players: d.players })),
      extra,
      h('p', { class: 'score-big' }, fmt(d.score), ' ', h('small', {}, t('points'))),
      h('p', {}, t('correctOf', { n: d.correct, total: d.totalScored })),
      (() => {
        const tt = window.QUIPS && typeof d.mistakes === 'number' ? QUIPS.title(d.humor, d.mistakes) : null;
        return tt ? h('div', { class: 'quip-title tier-' + tt.tier }, h('small', {}, t('humor.yourTitle')), h('b', {}, tt.title), h('p', {}, tt.line), h('small', {}, t('humor.mistakesN', { n: d.mistakes }))) : null;
      })(),
      d.teamRank ? h('p', {}, teamChip(d.team), ' ', t('teamPlace', { rank: d.teamRank })) : null,
      h('button', { class: 'btn btn-light', onclick: () => { forget(); renderJoin(); } }, t('playAgain'))));
    if (d.rank <= 3 || (d.boss && d.boss.defeated)) FX.confetti(4000, d.rank === 1 ? 1 : 0.6);
  }

  function message(emoji, title, text) {
    render(() => frame('msg', h('div', { class: 'center-msg' },
      big(emoji), h('h1', {}, title), h('p', {}, text),
      h('button', { class: 'btn btn-light', onclick: () => renderJoin() }, t('backHome'))), { bar: false }));
  }

  // ---------- qayta kirish: davom etish yoki qaytadan boshlash ----------
  function resumeSaved(saved) {
    me = saved;
    FX.applyTheme(me.theme);
    if (me.lang) I18N.setLang(me.lang);
    setupGuard();
    render(() => frame('wait', h('div', { class: 'center-msg' }, h('div', { class: 'spinner' }), h('h2', {}, t('reconnecting')))));
    connect();
  }

  function startOver(saved, pin) {
    connect();
    socket.emit('player:leave', { pin: saved.pin, token: saved.token });
    forget();
    renderJoin(null, pin);
    if (pin.length === 6) checkPin(pin, $('.form-error'));
  }

  function renderResume(saved, g, urlPin) {
    FX.applyTheme(g.theme || saved.theme);
    const otherPin = urlPin && urlPin !== saved.pin ? urlPin : '';
    render(() => frame('resume', h('div', { class: 'center-msg resume-box' },
      saved.avatar ? av(saved.avatar, 96, 'big-av') : big('game-die'),
      h('h1', {}, t('resume.title')),
      h('p', { class: 'resume-game' }, h('b', {}, g.title || saved.title || ''), ' · ', t('pin'), ' ', saved.pin),
      h('p', {}, t('resume.as', { name: saved.name || '' }), typeof saved.score === 'number' ? h('span', {}, ' · ', fmt(saved.score), ' ', t('points')) : null),
      h('div', { class: 'resume-actions' },
        h('button', { class: 'btn btn-accent btn-lg', onclick: () => resumeSaved(saved) }, '▶ ', t('resume.continue')),
        h('button', { class: 'btn btn-light', onclick: () => startOver(saved, otherPin || saved.pin) }, otherPin ? t('resume.newGame', { pin: otherPin }) : t('resume.restart'))),
      h('p', { class: 'muted small' }, otherPin ? t('resume.newGameNote') : t('resume.restartNote'))), { bar: false }));
  }

  // ---------- ishga tushirish ----------
  const saved = load();
  const urlPin = (params.get('pin') || '').replace(/\D/g, '').slice(0, 6);
  if (saved && saved.token && saved.pin) {
    render(() => frame('wait', h('div', { class: 'center-msg' }, h('div', { class: 'spinner' }))));
    fetch('/api/game/' + saved.pin).then((r) => r.json()).then((g) => {
      if (!g || !g.exists) { forget(); renderJoin(urlPin ? null : 'gameGone', urlPin); if (urlPin.length === 6) checkPin(urlPin, $('.form-error')); return; }
      renderResume(saved, g, urlPin);
    }).catch(() => resumeSaved(saved)); // tarmoq yo'q — ulanish tiklanganda o'zi davom etadi
  } else {
    renderJoin(null, urlPin);
    if (urlPin.length === 6) checkPin(urlPin, $('.form-error'));
  }
})();
