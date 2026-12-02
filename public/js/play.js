/* O'yinchi (telefon) sahifasi */
(function () {
  'use strict';
  const { h, $, clear, COLORS, shapeFor, svgIcon, sound, clock, countdown, toast, fmt, logo } = UI;
  const t = I18N.t;
  const app = $('#app');
  const params = new URLSearchParams(location.search);
  const SAVE_KEY = 'bd.player';

  let socket = null;
  let me = null; // { pin, token, playerId, name, team, mode, score }
  let stopTimer = null;
  let lastRender = null;

  const save = () => sessionStorage.setItem(SAVE_KEY, JSON.stringify(me));
  const load = () => { try { return JSON.parse(sessionStorage.getItem(SAVE_KEY)); } catch (e) { return null; } };
  const forget = () => { sessionStorage.removeItem(SAVE_KEY); me = null; };

  I18N.onChange(() => lastRender && lastRender());

  // ---------- ekran qobig'i ----------
  function frame(cls, body, { bar = true, top = null } = {}) {
    if (stopTimer) { stopTimer(); stopTimer = null; }
    clear(app);
    app.className = 'screen ' + (cls || '');
    const header = top || h('header', { class: 'topbar' }, logo(), I18N.switcher());
    app.append(header, h('main', { class: 'stage' }, body));
    if (bar && me) {
      app.append(h('footer', { class: 'pbar' },
        h('span', { class: 'pname' }, me.name),
        me.team !== null && me.team !== undefined ? teamChip(me.team) : null,
        h('span', { class: 'pscore' }, fmt(me.score || 0))));
    }
  }
  const teamChip = (team) => h('span', { class: 'team-chip', style: { background: COLORS[team % 6] } }, t('team.' + team));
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
        h('a', { class: 'host-link', href: '/library' }, t('hostLink')),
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
      renderName(pin, g.title);
    } catch (e) {
      msg.textContent = t('err.network');
    }
  }

  function renderName(pin, title, err) {
    render(() => {
      const input = h('input', { class: 'big-input', id: 'nick', maxlength: 20, autocomplete: 'off', placeholder: t('nickPlaceholder'), 'aria-label': t('nickPlaceholder') });
      const msg = h('p', { class: 'form-error', role: 'alert' }, err ? t('err.' + err) : '');
      const dice = h('button', { class: 'btn btn-ghost dice', type: 'button', title: t('randomName'), 'aria-label': t('randomName'), onclick: () => { input.value = I18N.funName(); input.focus(); } }, '🎲');
      const submit = h('button', { class: 'btn btn-dark btn-block', type: 'submit' }, t('letsGo'));
      const form = h('form', { class: 'card join-card', onsubmit: (e) => { e.preventDefault(); join(pin, input.value, msg, submit); } },
        h('p', { class: 'game-title' }, title || ''), h('div', { class: 'row' }, input, dice), submit, msg);
      frame('join', [form, h('button', { class: 'host-link linklike', onclick: () => renderJoin() }, t('otherPin'))], { bar: false });
      setTimeout(() => input.focus(), 50);
    });
  }

  function join(pin, name, msg, btn) {
    name = name.replace(/\s+/g, ' ').trim();
    if (!name) { msg.textContent = t('err.noName'); return; }
    btn.disabled = true;
    connect();
    socket.emit('player:join', { pin, name }, (r) => {
      btn.disabled = false;
      if (!r || r.error) { msg.textContent = t('err.' + ((r && r.error) || 'network')); return; }
      me = { pin, token: r.token, playerId: r.playerId, name: r.name, team: r.team, mode: r.mode, title: r.title, score: 0 };
      save();
      sound.join();
      renderLobby();
    });
  }

  // ---------- ulanish ----------
  function connect() {
    if (socket) return;
    socket = io({ transports: ['websocket', 'polling'] });
    socket.on('connect', () => {
      app.classList.remove('offline');
      if (me && me.token) rejoin();
    });
    socket.on('disconnect', () => app.classList.add('offline'));
    socket.on('phase', handle);
    socket.on('kicked', () => { forget(); message('😶', t('kickedTitle'), t('kickedText')); });
    socket.on('ended', () => { forget(); message('👋', t('endedTitle'), t('endedText')); });
  }

  function rejoin() {
    socket.emit('player:rejoin', { pin: me.pin, token: me.token }, (r) => {
      if (!r || r.error) { forget(); renderJoin(r && r.error === 'noGame' ? 'gameGone' : null); return; }
      Object.assign(me, { name: r.name, team: r.team, mode: r.mode });
      save();
    });
  }

  function handle(d) {
    if (!me) return;
    clock.sync(d.serverNow);
    if (typeof d.score === 'number') { me.score = d.score; save(); }
    switch (d.phase) {
      case 'lobby': return renderLobby();
      case 'ready': return render(() => renderReady(d));
      case 'question': return render(() => (d.answered ? renderAnswered() : renderQuestion(d)));
      case 'result': return render(() => renderResult(d));
      case 'wait': return render(() => renderWait());
      case 'finished': return render(() => renderFinished(d));
      case 'podium': return render(() => renderPodium(d));
      default: return undefined;
    }
  }

  // ---------- o'yin ekranlari ----------
  function renderLobby() {
    render(() => frame('lobby', h('div', { class: 'center-msg' },
      h('div', { class: 'pulse-dot' }),
      h('h1', {}, t('youAreIn')),
      h('p', { class: 'muted' }, t('seeName')),
      me.team !== null && me.team !== undefined ? h('p', {}, t('yourTeam'), ' ', teamChip(me.team)) : null,
      h('p', { class: 'mode-note' }, t('mode.' + me.mode)),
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
        if (r && r.ok) { if (!d.self) renderAnswered(); return; }
        const code = (r && r.error) || 'network';
        if (code === 'closed' || code === 'already') { if (!d.self) renderAnswered(); return; }
        toast(t('err.' + code), 'bad');
      });
    };

    const body = h('div', { class: 'qbody' });
    if (q.text) body.append(h('h2', { class: 'qtext' }, q.text));
    if (q.image && q.type !== 'pin') body.append(h('img', { class: 'qimg', src: q.image, alt: '' }));
    body.append(answerUI(d, q, submit));

    frame('question q-' + q.type, [timebar, body], { top: questionTop(d, timerEl) });

    if (q.time && d.endsAt) {
      stopTimer = countdown(d.endsAt, q.time, (sec, frac, changed) => {
        timerEl.textContent = sec;
        timebar.firstChild.style.width = Math.max(0, frac * 100) + '%';
        timerEl.classList.toggle('hurry', sec <= 5);
        if (changed && sec <= 5 && sec > 0) sound.tick();
      }, () => {
        timedOut = true;
        if (d.self) {
          render(() => timeUp(d));
        } else {
          render(() => frame('wait', h('div', { class: 'center-msg' }, h('div', { class: 'big-emoji' }, '⏰'), h('h2', {}, t('timeUp')), h('p', { class: 'muted' }, t('waitOthers')))));
        }
      });
    } else timerEl.classList.add('hidden');
  }

  function timeUp(d) {
    frame('result res-bad', h('div', { class: 'center-msg' },
      h('div', { class: 'big-emoji' }, '⏰'), h('h1', {}, t('timeUp')),
      h('button', { class: 'btn btn-light', onclick: () => next() }, t('next'))));
  }

  function next() {
    socket.emit('player:next', {}, (r) => { if (r && r.error) toast(t('err.' + r.error), 'bad'); });
  }

  // ---------- javob berish UI (har bir tur uchun) ----------
  function answerUI(d, q, submit) {
    switch (q.type) {
      case 'quiz': return choiceGrid(q, submit, q.multi);
      case 'poll': return choiceGrid(q, (ids) => submit(ids[0]), false);
      case 'truefalse': return h('div', { class: 'answers two' },
        tile(1, t('true'), () => submit(true)),
        tile(2, t('false'), () => submit(false)));
      case 'type': return textForm(q.maxLen, t('typeHere'), submit);
      case 'wordcloud': return textForm(q.maxLen, t('oneWord'), submit);
      case 'open': return textForm(q.maxLen, t('writeAnswer'), submit, true);
      case 'puzzle': return puzzleUI(q, submit);
      case 'slider': return sliderUI(q, submit);
      case 'pin': return pinUI(q, submit);
      case 'scale': return scaleUI(q, submit);
      case 'slide': return h('div', { class: 'center-msg' },
        h('p', { class: 'muted' }, t('lookAtScreen')),
        d.self ? h('button', { class: 'btn btn-light', onclick: () => next() }, t('next')) : null);
      default: return h('p', {}, '?');
    }
  }

  function tile(pos, text, onclick) {
    return h('button', { class: 'answer', style: { background: COLORS[pos % 6] }, onclick }, shapeFor(pos), text ? h('span', { class: 'atext' }, text) : null);
  }

  function choiceGrid(q, submit, multi) {
    const chosen = new Set();
    const send = h('button', { class: 'btn btn-dark btn-block send', disabled: true, onclick: () => submit([...chosen]) }, t('submit'));
    const grid = h('div', { class: 'answers n' + q.options.length + (q.options.every((o) => !o.text) ? ' shapes-only' : '') },
      q.options.map((o, pos) => {
        const b = tile(pos, o.text, () => {
          if (!multi) return submit([o.id]);
          if (chosen.has(o.id)) chosen.delete(o.id); else chosen.add(o.id);
          b.classList.toggle('picked', chosen.has(o.id));
          b.setAttribute('aria-pressed', chosen.has(o.id));
          send.disabled = !chosen.size;
        });
        return b;
      }));
    return multi ? h('div', { class: 'choice-wrap' }, h('p', { class: 'hint' }, t('pickMany')), grid, send) : grid;
  }

  function textForm(maxLen, placeholder, submit, area) {
    const input = area
      ? h('textarea', { class: 'text-answer', maxlength: maxLen, rows: 4, placeholder })
      : h('input', { class: 'text-answer', maxlength: maxLen, placeholder, autocomplete: 'off', autocapitalize: 'off' });
    const counter = h('span', { class: 'counter' }, `0/${maxLen}`);
    const btn = h('button', { class: 'btn btn-dark btn-block', type: 'submit', disabled: true }, t('submit'));
    input.addEventListener('input', () => {
      counter.textContent = `${input.value.length}/${maxLen}`;
      btn.disabled = !input.value.trim();
    });
    setTimeout(() => input.focus(), 50);
    return h('form', { class: 'text-form', onsubmit: (e) => { e.preventDefault(); if (input.value.trim()) submit(input.value.trim()); } }, input, counter, btn);
  }

  function puzzleUI(q, submit) {
    let order = q.items.map((it) => it.id);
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
      h('button', { class: 'btn btn-dark btn-block', onclick: () => submit(order.slice()) }, t('submit')));
  }

  function sliderUI(q, submit) {
    const mid = q.min + Math.round((q.max - q.min) / 2 / q.step) * q.step;
    const val = h('output', { class: 'slider-val' }, fmtNum(mid));
    const range = h('input', { type: 'range', class: 'range', min: q.min, max: q.max, step: q.step, value: mid, 'aria-label': t('type.slider') });
    range.addEventListener('input', () => { val.textContent = fmtNum(Number(range.value)); });
    return h('div', { class: 'slider-wrap' }, val, range,
      h('div', { class: 'range-ends' }, h('span', {}, fmtNum(q.min)), h('span', {}, fmtNum(q.max))),
      h('button', { class: 'btn btn-dark btn-block', onclick: () => submit(Number(range.value)) }, t('submit')));
  }
  const fmtNum = (n) => (Math.round(n * 1000) / 1000).toLocaleString('ru-RU').replace(/ /g, ' ');

  function pinUI(q, submit) {
    let point = null;
    const marker = h('span', { class: 'pin-marker hidden' }, svgIcon('drop', 'pin-icon'));
    const img = h('img', { src: q.image, alt: '', draggable: false });
    const box = h('div', { class: 'pin-box' }, img, marker);
    const btn = h('button', { class: 'btn btn-dark btn-block', disabled: true, onclick: () => point && submit(point) }, t('submit'));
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

  function renderAnswered() {
    frame('answered', h('div', { class: 'center-msg' }, h('div', { class: 'spinner' }), h('h2', {}, t('answerSent')), h('p', { class: 'muted' }, t('waitOthers'))));
  }

  // ---------- natija ----------
  function renderResult(d) {
    let cls = 'res-neutral';
    let icon = '💬';
    let title = d.answered ? t('thanks') : t('noAnswer');
    if (d.scored) {
      if (d.ok) { cls = 'res-good'; icon = '✔'; title = t('correct'); sound.good(); } else { cls = 'res-bad'; icon = d.answered ? '✖' : '⏰'; title = d.answered ? t('wrong') : t('timeUp'); sound.bad(); }
    }
    const kids = [
      h('div', { class: 'res-icon' }, icon),
      h('h1', {}, title),
      d.scored && d.ok ? h('div', { class: 'pts' }, '+' + fmt(d.pts)) : null,
      d.scored && d.streak >= 2 ? h('div', { class: 'streak' }, '🔥 ' + t('streak', { n: d.streak })) : null,
      d.rank ? h('p', { class: 'rank' }, t('rankOf', { rank: d.rank, players: d.players })) : null,
    ];
    if (d.self) {
      if (d.reveal) kids.push(reveal(d.reveal, d.given));
      kids.push(h('button', { class: 'btn btn-light', onclick: () => next() }, d.index + 1 >= d.total ? t('finish') : t('next')));
    }
    frame('result ' + cls, h('div', { class: 'center-msg' }, kids));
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
        const pb = h('div', { class: 'pin-box small' }, h('img', { src: q.image || '', alt: '' }));
        if (!q.image) return null;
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

  function renderFinished(d) {
    frame('finished', h('div', { class: 'center-msg' },
      h('div', { class: 'big-emoji' }, '🏁'),
      h('h1', {}, t('allDone')),
      h('p', { class: 'score-big' }, fmt(d.score), ' ', h('small', {}, t('points'))),
      h('p', {}, t('correctOf', { n: d.correct, total: d.totalScored })),
      d.rank ? h('p', { class: 'rank' }, t('rankOf', { rank: d.rank, players: d.players })) : null,
      h('p', { class: 'muted' }, t('waitHostEnd'))));
  }

  function renderPodium(d) {
    sound.end();
    const medal = ['🥇', '🥈', '🥉'][d.rank - 1] || '🎉';
    frame('podium-screen', h('div', { class: 'center-msg' },
      h('div', { class: 'big-emoji' }, medal),
      h('h1', {}, t('placeN', { rank: d.rank })),
      h('p', { class: 'muted' }, t('ofPlayers', { players: d.players })),
      h('p', { class: 'score-big' }, fmt(d.score), ' ', h('small', {}, t('points'))),
      h('p', {}, t('correctOf', { n: d.correct, total: d.totalScored })),
      d.teamRank ? h('p', {}, teamChip(d.team), ' ', t('teamPlace', { rank: d.teamRank })) : null,
      h('button', { class: 'btn btn-light', onclick: () => { forget(); renderJoin(); } }, t('playAgain'))));
  }

  function message(emoji, title, text) {
    render(() => frame('msg', h('div', { class: 'center-msg' },
      h('div', { class: 'big-emoji' }, emoji), h('h1', {}, title), h('p', {}, text),
      h('button', { class: 'btn btn-light', onclick: () => renderJoin() }, t('backHome'))), { bar: false }));
  }

  // ---------- ishga tushirish ----------
  const saved = load();
  if (saved && saved.token) {
    me = saved;
    render(() => frame('wait', h('div', { class: 'center-msg' }, h('div', { class: 'spinner' }), h('h2', {}, t('reconnecting')))));
    connect();
  } else {
    const pin = (params.get('pin') || '').replace(/\D/g, '').slice(0, 6);
    renderJoin(null, pin);
    if (pin.length === 6) checkPin(pin, $('.form-error'));
  }
})();
