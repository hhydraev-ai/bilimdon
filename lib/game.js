'use strict';
const crypto = require('crypto');
const { isCorrect, scoreFor, SCORED, normalizeText } = require('./scoring');

const READY_MS = Number(process.env.READY_MS) || 4000; // "Tayyorlaning" ekrani
const GRACE_MS = 1500; // tarmoq kechikishi uchun qo'shimcha vaqt
const MAX_PLAYERS = Number(process.env.MAX_PLAYERS) || 500;
const MODES = ['classic', 'accuracy', 'team', 'self'];

const token = () => crypto.randomBytes(16).toString('hex');

function shuffle(a) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function normalizeOptions(o) {
  o = o && typeof o === 'object' ? o : {};
  return {
    mode: MODES.includes(o.mode) ? o.mode : 'classic',
    teams: Math.min(6, Math.max(2, Math.round(Number(o.teams)) || 2)),
    showOnDevices: o.showOnDevices !== false,
    shuffle: !!o.shuffle,
    streak: o.streak !== false,
    lateJoin: o.lateJoin !== false,
  };
}

// Savolni o'yin uchun tayyorlash: bo'sh variantlarni olib tashlash, aralashtirish
function prepare(src, opts) {
  const q = JSON.parse(JSON.stringify(src));
  if (q.type === 'quiz' || q.type === 'poll') {
    const keep = [];
    src.options.forEach((t, i) => { if (String(t).trim()) keep.push(i); });
    const map = new Map(keep.map((old, neu) => [old, neu]));
    q.options = keep.map((i) => src.options[i]);
    if (q.type === 'quiz') q.correct = q.correct.filter((i) => map.has(i)).map((i) => map.get(i));
    q.order = q.options.map((_, i) => i);
    if (opts.shuffle && q.type === 'quiz') q.order = shuffle(q.order);
  }
  if (q.type === 'puzzle') {
    q.items = src.items.filter((t) => String(t).trim());
    let o = shuffle(q.items.map((_, i) => i));
    for (let k = 0; k < 10 && q.items.length > 1 && o.every((v, i) => v === i); k++) o = shuffle(o);
    q.order = o;
  }
  return q;
}

// Savolning ko'rinishi: boshlovchi uchun, o'yinchi uchun, javob ochilgan holda
function view(q, { forPlayer = false, showText = true, reveal = false } = {}) {
  const text = !forPlayer || showText;
  const v = { type: q.type, time: q.time, points: q.points };
  if (text) v.text = q.text;
  if (q.image && (!forPlayer || showText || q.type === 'pin')) v.image = q.image;
  switch (q.type) {
    case 'quiz':
    case 'poll':
      v.options = q.order.map((id) => ({ id, text: text ? q.options[id] : '' }));
      if (q.type === 'quiz') {
        v.multi = q.multi;
        if (reveal) v.correct = q.correct;
      }
      break;
    case 'truefalse':
      if (reveal) v.correct = q.correct;
      break;
    case 'type':
      v.maxLen = 40;
      if (reveal) v.accepted = q.accepted;
      break;
    case 'puzzle':
      v.items = q.order.map((id) => ({ id, text: q.items[id] }));
      if (reveal) v.solution = q.items;
      break;
    case 'slider':
      Object.assign(v, { min: q.min, max: q.max, step: q.step });
      if (reveal) Object.assign(v, { correct: q.correct, tolerance: q.tolerance });
      break;
    case 'pin':
      v.aspect = q.aspect;
      if (reveal) Object.assign(v, { target: q.target, radius: q.radius });
      break;
    case 'scale':
      Object.assign(v, { low: q.low, high: q.high, steps: q.steps });
      break;
    case 'wordcloud':
      v.maxLen = 25;
      break;
    case 'open':
      v.maxLen = 250;
      break;
    default:
      break;
  }
  return v;
}

// O'yinchidan kelgan javobni tekshirish; noto'g'ri shakl bo'lsa null
function validAnswer(q, a) {
  const text = (max) => {
    if (typeof a !== 'string') return null;
    const s = a.replace(/\s+/g, ' ').trim().slice(0, max);
    return s || null;
  };
  switch (q.type) {
    case 'quiz': {
      if (typeof a === 'number') a = [a];
      if (!Array.isArray(a) || !a.length || a.length > q.options.length) return null;
      const s = [...new Set(a)];
      if (s.length !== a.length || !s.every((i) => Number.isInteger(i) && i >= 0 && i < q.options.length)) return null;
      if (!q.multi && s.length !== 1) return null;
      return s;
    }
    case 'poll':
      return Number.isInteger(a) && a >= 0 && a < q.options.length ? a : null;
    case 'truefalse':
      return typeof a === 'boolean' ? a : null;
    case 'type':
      return text(40);
    case 'wordcloud':
      return text(25);
    case 'open':
      return text(250);
    case 'puzzle': {
      if (!Array.isArray(a) || a.length !== q.items.length) return null;
      if (new Set(a).size !== a.length || !a.every((i) => Number.isInteger(i) && i >= 0 && i < a.length)) return null;
      return a;
    }
    case 'slider': {
      const n = Number(a);
      return typeof a === 'number' && Number.isFinite(n) && n >= q.min && n <= q.max ? n : null;
    }
    case 'pin': {
      if (!a || typeof a !== 'object') return null;
      const x = Number(a.x);
      const y = Number(a.y);
      return x >= 0 && x <= 1 && y >= 0 && y <= 1 ? { x, y } : null;
    }
    case 'scale':
      return Number.isInteger(a) && a >= 1 && a <= q.steps ? a : null;
    default:
      return null;
  }
}

// Natija statistikasi (boshlovchi ekrani uchun)
function stats(q, recs) {
  const got = recs.filter((r) => r && r.a !== null && r.a !== undefined);
  const s = { answered: got.length, correct: got.filter((r) => r.ok).length };
  switch (q.type) {
    case 'quiz':
      s.counts = q.options.map(() => 0);
      got.forEach((r) => r.a.forEach((i) => s.counts[i]++));
      break;
    case 'poll':
      s.counts = q.options.map(() => 0);
      got.forEach((r) => s.counts[r.a]++);
      break;
    case 'truefalse':
      s.counts = { true: got.filter((r) => r.a === true).length, false: got.filter((r) => r.a === false).length };
      break;
    case 'scale':
      s.counts = Array.from({ length: q.steps }, () => 0);
      got.forEach((r) => s.counts[r.a - 1]++);
      s.avg = got.length ? got.reduce((t, r) => t + r.a, 0) / got.length : 0;
      break;
    case 'type':
    case 'wordcloud': {
      const m = new Map();
      got.forEach((r) => {
        const k = normalizeText(r.a);
        if (!k) return;
        const e = m.get(k) || { text: r.a, count: 0, ok: !!r.ok };
        e.count++;
        m.set(k, e);
      });
      s.words = [...m.values()].sort((a, b) => b.count - a.count).slice(0, 60);
      break;
    }
    case 'open':
      s.texts = got.slice(-60).map((r) => r.a);
      break;
    case 'slider':
      s.values = got.map((r) => r.a);
      s.avg = got.length ? got.reduce((t, r) => t + r.a, 0) / got.length : 0;
      break;
    case 'pin':
      s.pins = got.map((r) => ({ x: r.a.x, y: r.a.y, ok: !!r.ok }));
      break;
    default:
      break;
  }
  return s;
}

class Game {
  constructor({ pin, quiz, options, io }) {
    this.pin = pin;
    this.io = io;
    this.room = 'g:' + pin;
    this.hostRoom = 'h:' + pin;
    this.hostToken = token();
    this.opts = normalizeOptions(options);
    this.title = quiz.title;
    this.questions = quiz.questions.map((q) => prepare(q, this.opts));
    this.players = new Map();
    this.phase = 'lobby';
    this.index = -1;
    this.locked = false;
    this.timer = null;
    this.startAt = 0;
    this.endsAt = 0;
    this.lastHost = null;
    this.lastActivity = Date.now();
    this.progressTimer = null;
  }

  get scoring() {
    return { accuracy: this.opts.mode === 'accuracy', streakBonus: this.opts.streak };
  }

  get self() {
    return this.opts.mode === 'self';
  }

  touch() {
    this.lastActivity = Date.now();
  }

  // ---------- yuborish ----------
  toHost(event, data) {
    this.io.to(this.hostRoom).emit(event, data);
  }

  hostPhase(data) {
    this.lastHost = data;
    this.toHost('phase', data);
  }

  toPlayer(p, data) {
    p.last = data;
    if (p.socketId) this.io.to(p.socketId).emit('phase', data);
  }

  // ---------- o'yinchilar ----------
  publicPlayer(p) {
    return { id: p.id, name: p.name, team: p.team, connected: p.connected };
  }

  emitLobby() {
    this.toHost('lobby', {
      players: [...this.players.values()].map((p) => this.publicPlayer(p)),
      locked: this.locked,
    });
  }

  canJoin() {
    if (this.phase === 'podium') return 'ended';
    if (this.locked) return 'locked';
    if (this.phase !== 'lobby' && !this.opts.lateJoin) return 'started';
    if (this.players.size >= MAX_PLAYERS) return 'full';
    return null;
  }

  join(socketId, rawName) {
    const err = this.canJoin();
    if (err) return { error: err };
    const name = String(rawName ?? '').replace(/\s+/g, ' ').trim().slice(0, 20);
    if (!name) return { error: 'noName' };
    const lower = name.toLowerCase();
    for (const p of this.players.values()) if (p.name.toLowerCase() === lower) return { error: 'nameTaken' };

    let team = null;
    if (this.opts.mode === 'team') {
      const counts = Array.from({ length: this.opts.teams }, () => 0);
      for (const p of this.players.values()) counts[p.team]++;
      team = counts.indexOf(Math.min(...counts));
    }
    const p = {
      id: crypto.randomBytes(5).toString('hex'),
      token: token(),
      name,
      team,
      socketId,
      connected: true,
      score: 0,
      streak: 0,
      correct: 0,
      answers: new Array(this.questions.length),
      pos: 0,
      sentAt: 0,
      done: false,
      last: null,
    };
    this.players.set(p.id, p);
    this.touch();
    this.emitLobby();
    if (this.self) this.emitProgress();
    // O'yin davom etayotgan bo'lsa, darhol joriy holatni yuboramiz
    if (this.phase !== 'lobby') setImmediate(() => this.catchUp(p));
    return { ok: true, player: p };
  }

  catchUp(p) {
    if (this.self) {
      if (this.phase === 'running') this.sendSelf(p);
      return;
    }
    if (this.phase === 'question' || this.phase === 'ready') {
      const q = this.questions[this.index];
      if (this.phase === 'ready') this.toPlayer(p, this.readyPayload());
      else this.toPlayer(p, this.questionPayload(q));
    } else {
      this.toPlayer(p, { phase: 'wait', index: this.index, total: this.questions.length, score: p.score });
    }
  }

  rejoin(socketId, tok) {
    for (const p of this.players.values()) {
      if (p.token === tok) {
        p.socketId = socketId;
        p.connected = true;
        this.touch();
        this.emitLobby();
        if (this.self) this.emitProgress();
        return { ok: true, player: p };
      }
    }
    return { error: 'notFound' };
  }

  disconnect(playerId) {
    const p = this.players.get(playerId);
    if (!p) return;
    p.connected = false;
    p.socketId = null;
    this.emitLobby();
    if (this.self) this.emitProgress();
    // Hamma javob bergan bo'lsa (qolganlar uzilgan), savolni yopamiz
    if (!this.self && this.phase === 'question') this.maybeAllAnswered();
  }

  kick(playerId) {
    const p = this.players.get(playerId);
    if (!p) return;
    if (p.socketId) this.io.to(p.socketId).emit('kicked');
    this.players.delete(playerId);
    this.emitLobby();
    if (this.self) this.emitProgress();
    if (!this.self && this.phase === 'question') this.maybeAllAnswered();
  }

  setLocked(v) {
    this.locked = !!v;
    this.emitLobby();
  }

  // ---------- reyting ----------
  ranked() {
    return [...this.players.values()].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  }

  ranks() {
    const r = new Map();
    let prev = null;
    let rank = 0;
    this.ranked().forEach((p, i) => {
      if (p.score !== prev) rank = i + 1;
      prev = p.score;
      r.set(p.id, rank);
    });
    return r;
  }

  teamScores() {
    if (this.opts.mode !== 'team') return null;
    return Array.from({ length: this.opts.teams }, (_, t) => {
      const m = [...this.players.values()].filter((p) => p.team === t);
      return { team: t, members: m.length, score: m.length ? Math.round(m.reduce((s, p) => s + p.score, 0) / m.length) : 0 };
    }).sort((a, b) => b.score - a.score);
  }

  // ---------- jonli o'yin ----------
  start() {
    if (this.phase !== 'lobby') return { error: 'started' };
    if (!this.players.size) return { error: 'noPlayers' };
    this.touch();
    if (this.self) {
      this.phase = 'running';
      for (const p of this.players.values()) this.sendSelf(p);
      this.emitProgress(true);
      return { ok: true };
    }
    this.showReady(0);
    return { ok: true };
  }

  readyPayload() {
    const q = this.questions[this.index];
    return { phase: 'ready', index: this.index, total: this.questions.length, type: q.type, readyMs: READY_MS, serverNow: Date.now() };
  }

  questionPayload(q) {
    return {
      phase: 'question',
      index: this.index,
      total: this.questions.length,
      question: view(q, { forPlayer: true, showText: this.opts.showOnDevices }),
      endsAt: q.time ? this.endsAt : null,
      serverNow: Date.now(),
      answered: false,
    };
  }

  clearTimer() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }

  showReady(i) {
    this.clearTimer();
    this.index = i;
    this.phase = 'ready';
    const q = this.questions[i];
    this.hostPhase({ ...this.readyPayload(), question: view(q) });
    for (const p of this.players.values()) this.toPlayer(p, this.readyPayload());
    this.timer = setTimeout(() => this.openQuestion(), READY_MS);
  }

  openQuestion() {
    this.clearTimer();
    const q = this.questions[this.index];
    this.phase = 'question';
    this.startAt = Date.now();
    this.endsAt = q.time ? this.startAt + q.time * 1000 : 0;
    this.hostPhase({
      phase: 'question',
      index: this.index,
      total: this.questions.length,
      question: view(q),
      endsAt: this.endsAt || null,
      serverNow: Date.now(),
      answered: 0,
      expected: this.connectedCount(),
    });
    for (const p of this.players.values()) this.toPlayer(p, this.questionPayload(q));
    if (q.time) this.timer = setTimeout(() => this.closeQuestion(), q.time * 1000 + 300);
  }

  connectedCount() {
    let n = 0;
    for (const p of this.players.values()) if (p.connected) n++;
    return n;
  }

  answeredCount() {
    let n = 0;
    for (const p of this.players.values()) if (p.answers[this.index]) n++;
    return n;
  }

  answer(playerId, index, raw) {
    const p = this.players.get(playerId);
    if (!p) return { error: 'notFound' };
    if (this.self) return this.answerSelf(p, index, raw);
    if (this.phase !== 'question' || index !== this.index) return { error: 'closed' };
    const q = this.questions[this.index];
    if (q.type === 'slide') return { error: 'closed' };
    if (p.answers[this.index]) return { error: 'already' };
    const a = validAnswer(q, raw);
    if (a === null) return { error: 'invalid' };
    const ms = Date.now() - this.startAt;
    if (q.time && ms > q.time * 1000 + GRACE_MS) return { error: 'closed' };
    this.record(p, q, a, ms);
    this.touch();
    const count = this.answeredCount();
    this.toHost('answerCount', { answered: count, expected: this.connectedCount() });
    if (p.last && p.last.phase === 'question') p.last = { ...p.last, answered: true };
    this.maybeAllAnswered();
    return { ok: true };
  }

  record(p, q, a, ms) {
    const ok = isCorrect(q, a);
    if (SCORED.has(q.type)) {
      p.streak = ok ? p.streak + 1 : 0;
      if (ok) p.correct++;
    }
    const pts = scoreFor(q, ok, ms, this.scoring, p.streak);
    p.score += pts;
    p.answers[this.self ? p.pos : this.index] = { a, ok, pts, ms };
    return { ok, pts };
  }

  maybeAllAnswered() {
    if (this.phase !== 'question') return;
    const connected = [...this.players.values()].filter((p) => p.connected);
    if (connected.length && connected.every((p) => p.answers[this.index])) {
      this.clearTimer();
      this.timer = setTimeout(() => this.closeQuestion(), 400);
    }
  }

  closeQuestion() {
    if (this.phase !== 'question') return;
    this.clearTimer();
    const q = this.questions[this.index];
    if (q.type === 'slide') return this.next();
    this.phase = 'result';
    const scored = SCORED.has(q.type);
    for (const p of this.players.values()) {
      if (!p.answers[this.index]) {
        p.answers[this.index] = { a: null, ok: false, pts: 0, ms: null };
        if (scored) p.streak = 0;
      }
    }
    const recs = [...this.players.values()].map((p) => p.answers[this.index]);
    this.hostPhase({
      phase: 'result',
      index: this.index,
      total: this.questions.length,
      question: view(q, { reveal: true }),
      stats: stats(q, recs),
      last: this.index === this.questions.length - 1,
    });
    const ranks = this.ranks();
    for (const p of this.players.values()) {
      const r = p.answers[this.index];
      this.toPlayer(p, {
        phase: 'result',
        index: this.index,
        total: this.questions.length,
        scored,
        answered: r.a !== null,
        ok: r.ok,
        pts: r.pts,
        score: p.score,
        streak: p.streak,
        rank: ranks.get(p.id),
        players: this.players.size,
        team: p.team,
      });
    }
  }

  scoreboard() {
    this.phase = 'scoreboard';
    const q = this.questions[this.index];
    const top = this.ranked().slice(0, 5).map((p) => ({
      id: p.id, name: p.name, score: p.score, team: p.team, delta: p.answers[this.index]?.pts || 0,
    }));
    this.hostPhase({ phase: 'scoreboard', index: this.index, total: this.questions.length, top, teams: this.teamScores(), type: q.type });
  }

  // Boshlovchi "Keyingi" tugmasini bosdi
  next() {
    this.touch();
    if (this.self) return { error: 'self' };
    switch (this.phase) {
      case 'ready':
        this.openQuestion();
        break;
      case 'question':
        if (this.questions[this.index].type === 'slide') {
          if (this.index + 1 < this.questions.length) this.showReady(this.index + 1);
          else this.podium();
        } else this.closeQuestion();
        break;
      case 'result': {
        const isLast = this.index + 1 >= this.questions.length;
        if (isLast) this.podium();
        else if (SCORED.has(this.questions[this.index].type)) this.scoreboard();
        else this.showReady(this.index + 1);
        break;
      }
      case 'scoreboard':
        this.showReady(this.index + 1);
        break;
      default:
        return { error: 'phase' };
    }
    return { ok: true };
  }

  // ---------- mustaqil (o'z tezligida) rejim ----------
  sendSelf(p) {
    if (p.pos >= this.questions.length) {
      p.done = true;
      const ranks = this.ranks();
      this.toPlayer(p, { phase: 'finished', score: p.score, correct: p.correct, rank: ranks.get(p.id), players: this.players.size, totalScored: this.scoredCount() });
      this.emitProgress();
      return;
    }
    const q = this.questions[p.pos];
    p.sentAt = Date.now();
    this.toPlayer(p, {
      phase: 'question',
      self: true,
      index: p.pos,
      total: this.questions.length,
      question: view(q, { forPlayer: true, showText: true }),
      endsAt: q.time ? p.sentAt + q.time * 1000 : null,
      serverNow: Date.now(),
      answered: false,
    });
  }

  answerSelf(p, index, raw) {
    if (this.phase !== 'running') return { error: 'closed' };
    if (index !== p.pos || p.answers[p.pos]) return { error: 'already' };
    const q = this.questions[p.pos];
    if (q.type === 'slide') return { error: 'closed' };
    const a = validAnswer(q, raw);
    if (a === null) return { error: 'invalid' };
    const ms = Date.now() - p.sentAt;
    const late = q.time && ms > q.time * 1000 + GRACE_MS;
    let res;
    if (late) {
      p.answers[p.pos] = { a: null, ok: false, pts: 0, ms: null };
      if (SCORED.has(q.type)) p.streak = 0;
      res = { ok: false, pts: 0 };
    } else res = this.record(p, q, a, ms);
    this.touch();
    this.emitProgress();
    const payload = {
      phase: 'result',
      self: true,
      index: p.pos,
      total: this.questions.length,
      scored: SCORED.has(q.type),
      answered: !late,
      ok: res.ok,
      pts: res.pts,
      score: p.score,
      streak: p.streak,
      reveal: view(q, { reveal: true }),
      given: late ? null : a,
    };
    this.toPlayer(p, payload);
    return { ok: true };
  }

  selfNext(playerId) {
    const p = this.players.get(playerId);
    if (!p || !this.self || this.phase !== 'running' || p.done) return { error: 'phase' };
    const q = this.questions[p.pos];
    if (!p.answers[p.pos]) {
      p.answers[p.pos] = { a: null, ok: false, pts: 0, ms: null };
      if (SCORED.has(q.type)) p.streak = 0;
    }
    p.pos++;
    this.sendSelf(p);
    this.emitProgress();
    return { ok: true };
  }

  scoredCount() {
    return this.questions.filter((q) => SCORED.has(q.type)).length;
  }

  emitProgress(now = false) {
    const send = () => {
      this.progressTimer = null;
      const ranks = this.ranks();
      this.hostPhase({
        phase: this.phase === 'lobby' ? 'lobby' : 'running',
        self: true,
        total: this.questions.length,
        rows: this.ranked().map((p) => ({
          id: p.id, name: p.name, team: p.team, pos: Math.min(p.pos, this.questions.length), done: p.done,
          score: p.score, correct: p.correct, connected: p.connected, rank: ranks.get(p.id),
        })),
      });
    };
    if (this.phase === 'lobby') return;
    if (now) {
      if (this.progressTimer) clearTimeout(this.progressTimer);
      return send();
    }
    if (!this.progressTimer) this.progressTimer = setTimeout(send, 250);
  }

  // ---------- yakun ----------
  podium() {
    this.clearTimer();
    if (this.progressTimer) clearTimeout(this.progressTimer);
    this.progressTimer = null;
    this.phase = 'podium';
    const ranks = this.ranks();
    const ranked = this.ranked();
    const all = ranked.map((p) => ({
      id: p.id, name: p.name, team: p.team, score: p.score, correct: p.correct, rank: ranks.get(p.id),
      answers: p.answers.map((r) => (r ? { ok: r.ok, pts: r.pts, a: r.a, ms: r.ms } : null)),
    }));
    const summary = this.questions.map((q, i) => {
      const recs = ranked.map((p) => p.answers[i]).filter(Boolean);
      const answered = recs.filter((r) => r.a !== null).length;
      return {
        type: q.type, text: q.text, scored: SCORED.has(q.type), answered,
        correctPct: SCORED.has(q.type) && ranked.length ? Math.round((recs.filter((r) => r.ok).length / ranked.length) * 100) : null,
      };
    });
    this.hostPhase({ phase: 'podium', top: all.slice(0, 3), all, teams: this.teamScores(), summary, title: this.title, mode: this.opts.mode });
    const teams = this.teamScores();
    for (const p of this.players.values()) {
      this.toPlayer(p, {
        phase: 'podium', rank: ranks.get(p.id), score: p.score, correct: p.correct, players: this.players.size,
        totalScored: this.scoredCount(), team: p.team,
        teamRank: teams ? teams.findIndex((t) => t.team === p.team) + 1 : null,
      });
    }
    return { ok: true };
  }

  end() {
    this.touch();
    if (this.phase === 'podium') return { ok: true };
    return this.podium();
  }

  // Boshlovchi qayta ulanganda
  resendHost() {
    this.emitLobby();
    if (this.lastHost) this.toHost('phase', { ...this.lastHost, serverNow: Date.now(), answered: this.phase === 'question' ? this.answeredCount() : this.lastHost.answered });
  }

  destroy() {
    this.clearTimer();
    if (this.progressTimer) clearTimeout(this.progressTimer);
    this.io.to(this.room).emit('ended');
  }
}

module.exports = { Game, prepare, view, validAnswer, stats, normalizeOptions };
