'use strict';
const crypto = require('crypto');
const { isCorrect, scoreFor, SCORED, normalizeText } = require('./scoring');
const M = require('./modes');

const READY_MS = Number(process.env.READY_MS) || 4000; // "Tayyorlaning" ekrani
const CHEST_MS = Number(process.env.CHEST_MS) || 10000; // sirli sandiq bosqichi
const GRACE_MS = 1500; // tarmoq kechikishi uchun qo'shimcha vaqt
const MAX_PLAYERS = Number(process.env.MAX_PLAYERS) || 500;
const { normalizeOptions } = M;

const token = () => crypto.randomBytes(16).toString('hex');

function shuffle(a) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function prepare(src, opts, fixed) {
  const q = JSON.parse(JSON.stringify(src));
  if (q.type === 'quiz' || q.type === 'poll') {
    const keep = [];
    src.options.forEach((t, i) => { if (String(t).trim()) keep.push(i); });
    const map = new Map(keep.map((old, neu) => [old, neu]));
    q.options = keep.map((i) => src.options[i]);
    if (q.type === 'quiz') q.correct = q.correct.filter((i) => map.has(i)).map((i) => map.get(i));
    q.order = q.options.map((_, i) => i);
    if (opts.shuffle && q.type === 'quiz') q.order = shuffle(q.order);
    if (fixed && fixed.order) q.order = fixed.order.slice();
  }
  if (q.type === 'puzzle') {
    q.items = src.items.filter((t) => String(t).trim());
    let o = shuffle(q.items.map((_, i) => i));
    for (let k = 0; k < 10 && q.items.length > 1 && o.every((v, i) => v === i); k++) o = shuffle(o);
    q.order = fixed && fixed.order ? fixed.order.slice() : o;
  }
  return q;
}

// Tarjimani asl savolga qo'llash (indekslar o'zgarmaydi)
function applyTr(src, tr) {
  if (!tr) return src;
  const q = { ...src };
  if (tr.text) q.text = tr.text;
  if (src.options && Array.isArray(tr.options) && tr.options.length === src.options.length) q.options = tr.options;
  if (src.items && Array.isArray(tr.items) && tr.items.length === src.items.length) q.items = tr.items;
  if (src.type === 'scale') { q.low = tr.low ?? src.low; q.high = tr.high ?? src.high; }
  return q;
}

// Savolning ko'rinishi: boshlovchi uchun, o'yinchi uchun, javob ochilgan holda
// Imtihon tahlili uchun: to'g'ri javob va berilgan javob matni
function rightText(q) {
  switch (q.type) {
    case 'quiz': return (q.correct || []).map((i) => q.options[i]).join('; ');
    case 'truefalse': return q.correct ? 'true' : 'false';
    case 'type': return (q.accepted || []).join(' / ');
    case 'puzzle': return (q.items || []).join(' → ');
    case 'slider': return String(q.correct) + (q.unit ? ' ' + q.unit : '');
    default: return '';
  }
}
function givenText(q, a) {
  if (a === null || a === undefined) return '';
  switch (q.type) {
    case 'quiz': return (Array.isArray(a) ? a : [a]).map((i) => q.options[i]).join('; ');
    case 'truefalse': return a ? 'true' : 'false';
    case 'puzzle': return Array.isArray(a) ? a.map((i) => q.items[i]).join(' → ') : '';
    case 'pin': return '📍';
    default: return String(a);
  }
}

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
  constructor({ pin, quiz, options, io, onEnd }) {
    this.pin = pin;
    this.io = io;
    this.onEnd = typeof onEnd === 'function' ? onEnd : null;
    this.quizId = quiz.id || null;
    this.room = 'g:' + pin;
    this.hostRoom = 'h:' + pin;
    this.hostToken = token();
    this.opts = normalizeOptions(options);
    this.title = quiz.title;
    this.look = { bgImage: quiz.bgImage || '', logo: quiz.logo || '' };
    this.srcQuestions = quiz.questions;
    this.sourceLang = quiz.lang || 'uz';
    this.questions = quiz.questions.map((q) => prepare(q, this.opts));
    this.variants = {}; // til -> tayyorlangan savollar
    this.trTitle = {};
    if (quiz.translations && quiz.translations.status === 'ready') this.setTranslations(quiz.translations);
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
    this.scoredSeen = 0; // nechta ballik savol yopildi (sandiq uchun)
    this.boss = null; // { hp, hpMax, last }
    this.owners = null; // xarita: { cityId: team|null }
    this.mapEvents = [];
    this.roundInfo = null; // oxirgi savol bo'yicha rejim ma'lumoti
    this.chest = null;
  }

  get scoring() {
    return { accuracy: this.opts.mode === 'accuracy', streakBonus: this.opts.streak };
  }

  get self() { return this.opts.mode === 'self'; }
  get exam() { return this.opts.mode === 'exam'; }
  get crypto() { return this.opts.mode === 'crypto'; }
  get mode() { return this.opts.mode; }
  get teamMode() { return M.TEAM_MODES.has(this.opts.mode); }

  // AI tarjimalari tayyor bo'lganda: har bir til uchun savollarni bir xil tartibda tayyorlaymiz
  setTranslations(tr) {
    if (!tr || !tr.langs) return;
    for (const [lang, t] of Object.entries(tr.langs)) {
      if (!t || !Array.isArray(t.questions) || t.questions.length !== this.srcQuestions.length) continue;
      this.variants[lang] = this.srcQuestions.map((src, i) => prepare(applyTr(src, t.questions[i]), this.opts, this.questions[i]));
      this.trTitle[lang] = t.title;
      // Yozma javoblar: barcha tillardagi to'g'ri javoblar qabul qilinadi
      t.questions.forEach((x, i) => {
        if (this.questions[i].type === 'type' && Array.isArray(x.accepted)) {
          this.questions[i].accepted = [...new Set([...this.questions[i].accepted, ...x.accepted])];
        }
      });
    }
    this.toHost('translations', { langs: Object.keys(this.variants) });
  }

  // O'yinchi tilidagi savol (tarjima bo'lmasa — asl)
  qFor(p, i) {
    const lang = p && p.lang;
    if (lang && lang !== this.sourceLang && this.variants[lang]) return this.variants[lang][i];
    return this.questions[i];
  }

  touch() { this.lastActivity = Date.now(); }

  // ---------- yuborish ----------
  toHost(event, data) { this.io.to(this.hostRoom).emit(event, data); }

  hostPhase(data) {
    data.autoAt = this.scheduleAuto(data);
    data.auto = { on: !!this.opts.autoplay, delay: this.opts.autoDelay };
    this.lastHost = data;
    this.toHost('phase', data);
  }

  // ---------- avtomatik o'tish (autoplay) ----------
  // Natija va reyting ekranlari ma'lum soniyadan keyin o'zi keyingisiga o'tadi; slaydlar ham.
  scheduleAuto(data = this.lastHost) {
    if (this.autoTimer) clearTimeout(this.autoTimer);
    this.autoTimer = null;
    if (!this.opts.autoplay || this.self || !data) return null;
    let ms = 0;
    if (data.phase === 'result' || data.phase === 'scoreboard') ms = this.opts.autoDelay * 1000;
    else if (data.phase === 'question' && !data.endsAt) ms = Math.max(10, this.opts.autoDelay + 5) * 1000; // vaqtsiz slayd
    if (!ms) return null;
    ms = Math.round(ms * (Number(process.env.AUTO_SCALE) || 1)); // testlarda tezlashtirish
    const phase = this.phase;
    const index = this.index;
    this.autoTimer = setTimeout(() => {
      this.autoTimer = null;
      if (this.opts.autoplay && this.phase === phase && this.index === index) this.next();
    }, ms);
    return Date.now() + ms;
  }

  setAutoplay(on, delay) {
    if (this.self) return { error: 'self' };
    this.opts.autoplay = !!on;
    if (M.AUTO_DELAYS.includes(Number(delay))) this.opts.autoDelay = Number(delay);
    this.touch();
    const autoAt = this.lastHost ? this.scheduleAuto(this.lastHost) : null;
    const auto = { on: this.opts.autoplay, delay: this.opts.autoDelay };
    if (this.lastHost) this.lastHost = { ...this.lastHost, autoAt, auto };
    // Ekranni qayta chizmasdan faqat tugma va hisoblagichni yangilaymiz
    this.toHost('auto', { ...auto, autoAt, serverNow: Date.now() });
    return { ok: true, on: this.opts.autoplay, delay: this.opts.autoDelay };
  }

  toPlayer(p, data) {
    p.last = data;
    if (p.socketId) this.io.to(p.socketId).emit('phase', data);
  }

  // ---------- o'yinchilar ----------
  publicPlayer(p) {
    return { id: p.id, name: p.name, team: p.team, connected: p.connected, avatar: p.avatar, away: p.away, lang: p.lang };
  }

  emitLobby() {
    this.toHost('lobby', { players: [...this.players.values()].map((p) => this.publicPlayer(p)), locked: this.locked });
  }

  canJoin() {
    if (this.phase === 'podium') return 'ended';
    if (this.locked) return 'locked';
    if (this.phase !== 'lobby' && !this.opts.lateJoin) return 'started';
    if (this.players.size >= MAX_PLAYERS) return 'full';
    return null;
  }

  join(socketId, rawName, rawAvatar, rawLang, rawTeam) {
    const err = this.canJoin();
    if (err) return { error: err };
    const name = String(rawName ?? '').replace(/\s+/g, ' ').trim().slice(0, 20);
    if (!name) return { error: 'noName' };
    const lower = name.toLowerCase();
    for (const p of this.players.values()) if (p.name.toLowerCase() === lower) return { error: 'nameTaken' };

    let team = null;
    if (this.teamMode) {
      const counts = Array.from({ length: this.opts.teams }, () => 0);
      for (const p of this.players.values()) counts[p.team]++;
      const want = Number(rawTeam);
      team = this.opts.teamPick === 'choose' && Number.isInteger(want) && want >= 0 && want < this.opts.teams
        ? want
        : counts.indexOf(Math.min(...counts));
    }
    const started = this.phase !== 'lobby';
    const p = {
      id: crypto.randomBytes(5).toString('hex'),
      token: token(),
      name,
      avatar: M.normalizeAvatar(rawAvatar),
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
      // rejimlar
      lives: this.mode === 'survival' ? (started ? 1 : M.LIVES) : null,
      alive: true,
      elimAt: null,
      dmg: 0,
      cards: this.opts.powerups ? [M.randomCard(), M.randomCard()] : [],
      qcard: null, // { index, card }
      chest: null,
      lang: ['uz', 'ru', 'en'].includes(rawLang) ? rawLang : this.sourceLang,
      away: 0, // ilovadan chiqishlar soni
      awayQ: [],
    };
    this.players.set(p.id, p);
    this.touch();
    this.emitLobby();
    if (this.self) this.emitProgress();
    if (this.exam && started) this.emitExamProgress();
    if (this.crypto && started) this.emitCryptoHost();
    if (started) setImmediate(() => this.catchUp(p));
    return { ok: true, player: p };
  }

  // Jamoalar: nomi va hozirgi a'zolar soni (kirish oynasi uchun)
  teamInfo() {
    if (!this.teamMode) return null;
    const counts = Array.from({ length: this.opts.teams }, () => 0);
    for (const p of this.players.values()) if (p.team !== null && counts[p.team] !== undefined) counts[p.team]++;
    return { n: this.opts.teams, names: this.opts.teamNames, pick: this.opts.teamPick, counts };
  }

  // O'quvchi lobbida jamoasini almashtiradi
  setTeam(playerId, rawTeam) {
    const p = this.players.get(playerId);
    if (!p) return { error: 'noPlayer' };
    if (!this.teamMode || this.opts.teamPick !== 'choose') return { error: 'teamFixed' };
    if (this.phase !== 'lobby') return { error: 'started' };
    const team = Number(rawTeam);
    if (!Number.isInteger(team) || team < 0 || team >= this.opts.teams) return { error: 'badTeam' };
    p.team = team;
    this.touch();
    this.emitLobby();
    return { ok: true, team };
  }

  joinInfo(p) {
    return {
      playerId: p.id, name: p.name, team: p.team, avatar: p.avatar, mode: this.mode, title: this.title,
      theme: this.opts.theme, lives: p.lives, powerups: this.opts.powerups, cards: p.cards,
      lang: p.lang, guard: this.opts.guard, showOnDevices: this.opts.showOnDevices,
      teamNames: this.teamMode ? this.opts.teamNames : null, teamPick: this.opts.teamPick, teams: this.teamMode ? this.opts.teams : 0,
    };
  }

  catchUp(p) {
    if (this.crypto) {
      if (this.phase === 'crypto') { this.initCrypto(p); this.sendCrypto(p); this.emitCryptoHost(); }
      return;
    }
    if (this.exam) {
      if (this.phase === 'exam') { this.assignExam(p); this.sendExam(p); this.emitExamProgress(); }
      return;
    }
    if (this.self) {
      if (this.phase === 'running') this.sendSelf(p);
      return;
    }
    if (this.phase === 'ready') this.toPlayer(p, this.readyPayload());
    else if (this.phase === 'question') this.toPlayer(p, this.questionPayload(this.questions[this.index], p));
    else this.toPlayer(p, { phase: 'wait', index: this.index, total: this.questions.length, score: p.score });
  }

  rejoin(socketId, tok) {
    for (const p of this.players.values()) {
      if (p.token === tok) {
        p.socketId = socketId;
        p.connected = true;
        this.touch();
        this.emitLobby();
        if (this.self) this.emitProgress();
        if (this.exam) this.emitExamProgress();
        if (this.crypto) this.emitCryptoHost();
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
    if (this.exam) this.emitExamProgress();
    if (this.crypto) this.emitCryptoHost();
    if (!this.self && this.phase === 'question') this.maybeAllAnswered();
  }

  playerByToken(tok) {
    for (const p of this.players.values()) if (tok && p.token === tok) return p;
    return null;
  }

  kick(playerId) {
    const p = this.players.get(playerId);
    if (!p) return;
    if (p.socketId) this.io.to(p.socketId).emit('kicked');
    this.players.delete(playerId);
    this.emitLobby();
    if (this.self) this.emitProgress();
    if (this.exam) this.emitExamProgress();
    if (this.crypto) this.emitCryptoHost();
    if (!this.self && this.phase === 'question') this.maybeAllAnswered();
  }

  setLocked(v) {
    this.locked = !!v;
    this.emitLobby();
  }

  // ---------- reyting ----------
  ranked() {
    const list = [...this.players.values()];
    if (this.mode === 'survival') {
      return list.sort((a, b) => (b.alive - a.alive) || (b.lives - a.lives) || ((b.elimAt ?? 1e9) - (a.elimAt ?? 1e9)) || b.score - a.score || a.name.localeCompare(b.name));
    }
    if (this.mode === 'exam') return list.sort((a, b) => b.score - a.score || (a.examTime ?? 1e12) - (b.examTime ?? 1e12) || a.name.localeCompare(b.name));
    return list.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  }

  ranks() {
    const r = new Map();
    const key = (p) => (this.mode === 'survival' ? `${p.alive}|${p.lives}|${p.elimAt}|${p.score}` : String(p.score));
    let prev = null;
    let rank = 0;
    this.ranked().forEach((p, i) => {
      const k = key(p);
      if (k !== prev) rank = i + 1;
      prev = k;
      r.set(p.id, rank);
    });
    return r;
  }

  teamScores() {
    if (!this.teamMode) return null;
    const cities = this.owners ? M.cityCounts(this.owners, this.opts.teams) : null;
    return Array.from({ length: this.opts.teams }, (_, t) => {
      const m = [...this.players.values()].filter((p) => p.team === t);
      return {
        team: t,
        members: m.length,
        score: m.length ? Math.round(m.reduce((s, p) => s + p.score, 0) / m.length) : 0,
        cities: cities ? cities[t].cities : null,
      };
    }).sort((a, b) => (this.mode === 'map' ? b.cities - a.cities : 0) || b.score - a.score);
  }

  canAnswer(p) {
    return this.mode !== 'survival' || p.alive;
  }

  aliveCount() {
    let n = 0;
    for (const p of this.players.values()) if (p.alive) n++;
    return n;
  }

  // ---------- jonli o'yin ----------
  start() {
    if (this.phase !== 'lobby') return { error: 'started' };
    if (!this.players.size) return { error: 'noPlayers' };
    this.touch();
    if (this.exam) return this.startExam();
    if (this.crypto) return this.startCrypto();
    if (this.self) {
      this.phase = 'running';
      for (const p of this.players.values()) this.sendSelf(p);
      this.emitProgress(true);
      return { ok: true };
    }
    if (this.mode === 'boss') {
      const hpMax = M.bossHp(this.players.size, this.questions);
      this.boss = { hp: hpMax, hpMax, last: 0, defeated: false };
    }
    if (this.mode === 'map') this.owners = M.initialOwners(this.opts.teams);
    this.showReady(0);
    return { ok: true };
  }

  readyPayload() {
    const q = this.questions[this.index];
    return { phase: 'ready', index: this.index, total: this.questions.length, type: q.type, readyMs: READY_MS, serverNow: Date.now() };
  }

  questionPayload(q, p) {
    const d = {
      phase: 'question',
      index: this.index,
      total: this.questions.length,
      question: view(p ? this.qFor(p, this.index) : q, { forPlayer: true, showText: this.opts.showOnDevices }),
      endsAt: q.time ? this.endsAt : null,
      serverNow: Date.now(),
      answered: !!(p && p.answers[this.index]),
    };
    if (p) {
      d.cards = this.opts.powerups && SCORED.has(q.type) ? p.cards : [];
      d.card = p.qcard && p.qcard.index === this.index ? p.qcard.card : null;
      d.hide = p.qcard && p.qcard.index === this.index ? p.qcard.hide || null : null;
      d.spectator = !this.canAnswer(p);
      d.lives = p.lives;
    }
    return d;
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

  expected() {
    let n = 0;
    for (const p of this.players.values()) if (p.connected && this.canAnswer(p)) n++;
    return n;
  }

  openQuestion() {
    this.clearTimer();
    const q = this.questions[this.index];
    this.phase = 'question';
    this.startAt = Date.now();
    this.endsAt = q.time ? this.startAt + q.time * 1000 : 0;
    this.hostPhase({
      phase: 'question', index: this.index, total: this.questions.length, question: view(q),
      endsAt: this.endsAt || null, serverNow: Date.now(), answered: 0, expected: this.expected(),
    });
    for (const p of this.players.values()) this.toPlayer(p, this.questionPayload(q, p));
    if (q.time) this.timer = setTimeout(() => this.closeQuestion(), q.time * 1000 + 300);
  }

  answeredCount() {
    let n = 0;
    for (const p of this.players.values()) if (p.answers[this.index]) n++;
    return n;
  }

  // Bonus kartani ishlatish (savol vaqtida, javobdan oldin)
  useCard(playerId, index, card) {
    const p = this.players.get(playerId);
    if (!p || !this.opts.powerups) return { error: 'phase' };
    if (this.phase !== 'question' || index !== this.index) return { error: 'closed' };
    const q = this.questions[this.index];
    if (!SCORED.has(q.type) || !this.canAnswer(p)) return { error: 'phase' };
    if (p.answers[this.index]) return { error: 'already' };
    if (p.qcard && p.qcard.index === this.index) return { error: 'oneCard' };
    const at = p.cards.indexOf(card);
    if (at < 0) return { error: 'noCard' };
    let hide = null;
    if (card === 'fifty') {
      hide = M.fiftyHide(q);
      if (!hide) return { error: 'cardNotHere' };
    }
    p.cards.splice(at, 1);
    p.qcard = { index: this.index, card, hide };
    if (p.last && p.last.phase === 'question') p.last = { ...p.last, card, hide, cards: p.cards };
    this.toHost('cardUsed', { name: p.name, avatar: p.avatar, card });
    return { ok: true, card, hide, cards: p.cards };
  }

  // Halol o'yin: o'yinchi savol paytida ilovadan chiqdi (boshqa ilova, skrinshot ulashish, ekran yordamchisi va h.k.)
  reportAway(playerId, index, kind) {
    const p = this.players.get(playerId);
    if (!p || this.opts.guard === 'off') return { ok: true };
    if (this.exam) return this.examAway(p, index, kind);
    if (this.crypto) return this.cryptoAway(p, kind);
    const idx = this.self ? p.pos : this.index;
    const live = this.self ? this.phase === 'running' : this.phase === 'question';
    if (!live || index !== idx || !this.canAnswer(p)) return { ok: true };
    const q = this.questions[idx];
    if (!q || q.type === 'slide') return { ok: true };
    p.away++;
    if (!p.awayQ.includes(idx)) p.awayQ.push(idx);
    let locked = false;
    if (this.opts.guard === 'block' && !p.answers[idx]) {
      p.answers[idx] = { a: null, ok: false, pts: 0, ms: null, away: true };
      if (SCORED.has(q.type)) p.streak = 0;
      locked = true;
      if (!this.self) {
        this.toHost('answerCount', { answered: this.answeredCount(), expected: this.expected() });
        this.maybeAllAnswered();
      } else this.emitProgress();
    }
    this.toHost('cheat', { id: p.id, name: p.name, avatar: p.avatar, count: p.away, index: idx, locked, kind: String(kind || '').slice(0, 20) });
    this.emitLobby();
    if (locked) this.toPlayer(p, { phase: 'locked', index: idx, total: this.questions.length, self: this.self, score: p.score });
    return { ok: true, locked };
  }

  answer(playerId, index, raw) {
    const p = this.players.get(playerId);
    if (!p) return { error: 'notFound' };
    if (this.self) return this.answerSelf(p, index, raw);
    if (this.phase !== 'question' || index !== this.index) return { error: 'closed' };
    const q = this.questions[this.index];
    if (q.type === 'slide') return { error: 'closed' };
    if (!this.canAnswer(p)) return { error: 'eliminated' };
    if (p.answers[this.index]) return { error: 'already' };
    const a = validAnswer(q, raw);
    if (a === null) return { error: 'invalid' };
    const ms = Date.now() - this.startAt;
    if (q.time && ms > q.time * 1000 + GRACE_MS) return { error: 'closed' };
    this.record(p, q, a, ms);
    this.touch();
    this.toHost('answerCount', { answered: this.answeredCount(), expected: this.expected() });
    if (p.last && p.last.phase === 'question') p.last = { ...p.last, answered: true };
    this.maybeAllAnswered();
    return { ok: true };
  }

  cardFor(p, idx) {
    return p.qcard && p.qcard.index === idx ? p.qcard.card : null;
  }

  record(p, q, a, ms) {
    const idx = this.self ? p.pos : this.index;
    const card = this.cardFor(p, idx);
    const ok = isCorrect(q, a);
    if (SCORED.has(q.type)) {
      if (ok) {
        p.streak++;
        p.correct++;
        // Har 3 ta ketma-ket to'g'ri javob uchun yangi karta
        if (this.opts.powerups && p.streak % 3 === 0 && p.cards.length < M.MAX_CARDS) p.cards.push(M.randomCard());
      } else if (card !== 'shield') p.streak = 0;
    }
    let pts = scoreFor(q, ok, card === 'bolt' ? 0 : ms, this.scoring, p.streak);
    if (card === 'double') pts *= 2;
    if (this.mode === 'gold') pts = 0; // Xazina sandiqlari: oltin faqat sandiqdan keladi
    p.score += pts;
    p.answers[idx] = { a, ok, pts, ms, card };
    return { ok, pts };
  }

  maybeAllAnswered() {
    if (this.phase !== 'question') return;
    const waiting = [...this.players.values()].filter((p) => p.connected && this.canAnswer(p));
    if (waiting.length && waiting.every((p) => p.answers[this.index])) {
      this.clearTimer();
      this.timer = setTimeout(() => this.closeQuestion(), 400);
    }
  }

  // Rejimga xos hisob-kitob savol yopilganda
  applyMode(q) {
    const idx = this.index;
    const info = { mode: this.mode };
    if (!SCORED.has(q.type)) return info;
    if (this.mode === 'survival') {
      const alive = [...this.players.values()].filter((p) => p.alive);
      const losers = M.survivalLosers(alive.map((p) => ({ id: p.id, ok: p.answers[idx].ok, shield: this.cardFor(p, idx) === 'shield' })));
      info.saved = alive.length > 0 && losers.length === 0 && alive.every((p) => !p.answers[idx].ok);
      info.lost = [];
      info.out = [];
      losers.forEach((id) => {
        const p = this.players.get(id);
        p.lives--;
        info.lost.push(id);
        if (p.lives <= 0) {
          p.alive = false;
          p.elimAt = idx;
          info.out.push(id);
        }
      });
      const left = this.aliveCount();
      info.alive = left;
      info.gameOver = this.players.size > 1 ? left <= 1 : left === 0;
    }
    if (this.mode === 'boss' && this.boss) {
      const prev = this.boss.hp;
      const dmg = [...this.players.values()].reduce((s, p) => s + (p.answers[idx].pts || 0), 0);
      [...this.players.values()].forEach((p) => { p.dmg += p.answers[idx].pts || 0; });
      this.boss.hp = Math.max(0, this.boss.hp - dmg);
      this.boss.last = dmg;
      this.boss.defeated = this.boss.hp === 0;
      info.prevHp = prev;
      info.gameOver = this.boss.defeated;
    }
    if (this.mode === 'map' && this.owners) {
      const stats = Array.from({ length: this.opts.teams }, (_, t) => {
        const m = [...this.players.values()].filter((p) => p.team === t);
        return { team: t, members: m.length, correct: m.filter((p) => p.answers[idx].ok).length, score: m.reduce((s, p) => s + p.score, 0) };
      });
      this.mapEvents = M.mapRound(this.owners, M.mapClaims(stats), this.opts.teams);
      info.events = this.mapEvents;
    }
    return info;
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
        p.answers[this.index] = { a: null, ok: false, pts: 0, ms: null, card: this.cardFor(p, this.index), skipped: !this.canAnswer(p) };
        if (scored && this.canAnswer(p) && this.cardFor(p, this.index) !== 'shield') p.streak = 0;
      }
    }
    // Omon qolishda allaqachon chiqib ketganlar hisobga olinmaydi
    const wasAlive = new Set([...this.players.values()].filter((p) => p.alive).map((p) => p.id));
    const info = this.applyMode(q);
    if (scored) this.scoredSeen++;
    this.roundInfo = info;
    const inRound = [...this.players.values()].filter((p) => this.mode !== 'survival' || wasAlive.has(p.id));
    const recs = inRound.map((p) => p.answers[this.index]);
    // Hazil gaplar uchun: ketma-ket to'g'ri/xato javoblar seriyasi
    for (const p of this.players.values()) {
      const r = p.answers[this.index];
      p.comeback = 0;
      if (!scored || !r || r.skipped) continue;
      if (r.ok) { p.comeback = p.wrongRun || 0; p.wrongRun = 0; p.rightRun = (p.rightRun || 0) + 1; } else { p.wrongRun = (p.wrongRun || 0) + 1; p.wrongTotal = (p.wrongTotal || 0) + 1; p.rightRun = 0; }
    }
    const eligible = inRound.filter((p) => !p.answers[this.index].skipped);
    const solvers = eligible.filter((p) => p.answers[this.index].ok);
    this.hostPhase({
      humor: this.opts.humor,
      eligible: scored ? eligible.length : 0,
      solo: scored && solvers.length === 1 && eligible.length >= 3 ? solvers[0].name : null,
      phase: 'result',
      index: this.index,
      total: this.questions.length,
      question: view(q, { reveal: true }),
      stats: stats(q, recs),
      last: this.isLast(),
      mode: this.mode,
      info: this.modeView(info),
    });
    const ranks = this.ranks();
    const teams = this.teamScores();
    for (const p of this.players.values()) {
      const r = p.answers[this.index];
      this.toPlayer(p, {
        phase: 'result',
        index: this.index,
        total: this.questions.length,
        scored,
        answered: r.a !== null,
        spectator: !!r.skipped,
        ok: r.ok,
        pts: r.pts,
        card: r.card,
        score: p.score,
        streak: p.streak,
        humor: this.opts.humor,
        wrongRun: p.wrongRun || 0,
        wrongTotal: p.wrongTotal || 0,
        rightRun: p.rightRun || 0,
        comeback: p.comeback || 0,
        rank: ranks.get(p.id),
        players: this.players.size,
        team: p.team,
        mode: this.mode,
        lives: p.lives,
        alive: p.alive,
        lostLife: !!(info.lost && info.lost.includes(p.id)),
        saved: !!info.saved,
        boss: this.boss ? { hp: this.boss.hp, hpMax: this.boss.hpMax, defeated: this.boss.defeated } : null,
        teamCities: teams && this.mode === 'map' ? (teams.find((x) => x.team === p.team) || {}).cities : null,
        cards: p.cards,
      });
    }
  }

  // Omon qolishda bitta qolsa yoki ajdarho yengilsa — o'yin tugaydi
  isLast() {
    if (this.index + 1 >= this.questions.length) return true;
    return !!(this.roundInfo && this.roundInfo.gameOver);
  }

  modeView(info) {
    if (!info) return null;
    const out = { mode: info.mode };
    if (this.mode === 'survival') Object.assign(out, { lost: info.lost || [], out: info.out || [], alive: this.aliveCount(), saved: !!info.saved });
    if (this.mode === 'boss' && this.boss) Object.assign(out, { hp: this.boss.hp, hpMax: this.boss.hpMax, prevHp: info.prevHp ?? this.boss.hp, dmg: this.boss.last, defeated: this.boss.defeated });
    if (this.mode === 'map') out.events = info.events || [];
    return out;
  }

  // ---------- reyting bosqichi (rejimga qarab) ----------
  scoreboard() {
    this.clearTimer();
    this.phase = 'scoreboard';
    const idx = this.index;
    const ranked = this.ranked();
    const pub = (p) => ({ id: p.id, name: p.name, avatar: p.avatar, score: p.score, team: p.team, delta: p.answers[idx]?.pts || 0 });
    const d = { phase: 'scoreboard', index: idx, total: this.questions.length, mode: this.mode, top: ranked.slice(0, 5).map(pub), teams: this.teamScores() };
    if (this.mode === 'race') {
      const finish = this.questions.filter((q) => SCORED.has(q.type)).reduce((s, q) => s + 1000 * q.points, 0) || 1;
      d.race = { finish, lanes: ranked.slice(0, 8).map((p) => ({ ...pub(p), prev: p.score - (p.answers[idx]?.pts || 0) })), others: Math.max(0, ranked.length - 8) };
    }
    if (this.mode === 'survival') {
      const info = this.roundInfo || {};
      d.survival = {
        alive: this.aliveCount(),
        total: this.players.size,
        saved: !!info.saved,
        rows: ranked.slice(0, 24).map((p) => ({ ...pub(p), lives: p.lives, alive: p.alive, lost: !!(info.lost && info.lost.includes(p.id)), out: !!(info.out && info.out.includes(p.id)) })),
      };
    }
    if (this.mode === 'boss' && this.boss) {
      const info = this.roundInfo || {};
      d.boss = {
        hp: this.boss.hp, hpMax: this.boss.hpMax, prevHp: info.prevHp ?? this.boss.hp, dmg: this.boss.last, defeated: this.boss.defeated,
        hitters: [...this.players.values()].filter((p) => p.answers[idx]?.pts).sort((a, b) => b.answers[idx].pts - a.answers[idx].pts).slice(0, 5).map(pub),
      };
    }
    if (this.mode === 'map' && this.owners) d.map = { owners: this.owners, events: this.mapEvents, teams: this.opts.teams };
    d.last = this.isLast();
    this.hostPhase(d);
  }

  // ---------- sirli sandiq ----------
  chestEligibleNow() {
    return [...this.players.values()].some((p) => p.answers[this.index]?.ok && this.canAnswer(p));
  }

  chestDue() {
    const q = this.questions[this.index];
    if (!SCORED.has(q.type)) return false;
    if (this.mode === 'gold') return true; // har to'g'ri javobdan keyin (oxirgi savol next() da alohida)
    if (!this.opts.chests || this.isLast()) return false;
    return this.scoredSeen > 0 && this.scoredSeen % 3 === 0;
  }

  openChests() {
    this.clearTimer();
    this.phase = 'chest';
    const endsAt = Date.now() + CHEST_MS;
    const eligible = [...this.players.values()].filter((p) => p.answers[this.index]?.ok && this.canAnswer(p));
    const kind = 'chest';
    this.chest = { endsAt, eligible: new Set(eligible.map((p) => p.id)), feed: [], kind };
    for (const p of this.players.values()) { p.chest = null; p.pendingChest = null; p.pendingHack = null; }
    this.hostPhase({ phase: 'chest', kind, index: this.index, total: this.questions.length, endsAt, serverNow: Date.now(), eligible: eligible.length, feed: [] });
    for (const p of this.players.values()) {
      this.toPlayer(p, { phase: 'chest', kind, eligible: this.chest.eligible.has(p.id), endsAt, serverNow: Date.now(), score: p.score });
    }
    this.timer = setTimeout(() => this.finishChests(), CHEST_MS + 200);
  }

  openChest(playerId) {
    const p = this.players.get(playerId);
    if (!p || this.phase !== 'chest' || !this.chest) return { error: 'closed' };
    if (!this.chest.eligible.has(p.id)) return { error: 'noChest' };
    if (p.chest) return { ok: true, ...p.chest };
    if (p.pendingChest) return { ok: true, needTarget: true, outcome: p.pendingChest.outcome, pct: p.pendingChest.pct, targets: this.chestTargets(p) };
    const res = this.resolveChest(p);
    // Xazina sandiqlari: take/swap uchun o'yinchi nishonni tanlaydi
    if (res.needTarget) {
      p.pendingChest = res; // targets to'g'ri hisoblanishi uchun avval o'rnatiladi
      const targets = this.chestTargets(p);
      if (targets.length) return { ok: true, needTarget: true, outcome: res.outcome, pct: res.pct, targets, score: p.score };
      // mos nishon yo'q -> oltin ber
      p.pendingChest = null;
      delete res.needTarget;
      p.score += 150; res.outcome = 'coins'; res.amount = 150;
    }
    return this.finalizeChest(p, res);
  }

  // Sandiq natijasini yakunlash: yem-feedni jo'natish va tugashni tekshirish
  finalizeChest(p, res) {
    p.chest = res;
    const item = { name: p.name, avatar: p.avatar, ...res };
    this.chest.feed.push(item);
    if (this.lastHost && this.lastHost.phase === 'chest') this.lastHost = { ...this.lastHost, feed: this.chest.feed };
    this.toHost('chestFeed', item);
    if (p.last && p.last.phase === 'chest') p.last = { ...p.last, opened: res, score: p.score };
    if ([...this.chest.eligible].every((id) => { const x = this.players.get(id); return !x || x.chest; })) {
      this.clearTimer();
      this.timer = setTimeout(() => this.finishChests(), 2500);
    }
    return { ok: true, ...res, score: p.score };
  }

  // take/swap uchun mumkin bo'lgan nishonlar
  chestTargets(p) {
    const res = p.pendingChest;
    const needScore = res && res.outcome === 'take';
    return [...this.players.values()]
      .filter((x) => x.id !== p.id && this.canAnswer(x) && (!needScore || x.score > 0))
      .sort((a, b) => b.score - a.score)
      .slice(0, 24)
      .map((x) => ({ id: x.id, name: x.name, avatar: x.avatar, score: x.score }));
  }

  // O'yinchi nishonni tanladi (take/swap)
  chestTarget(playerId, targetId) {
    const p = this.players.get(playerId);
    if (!p || this.phase !== 'chest' || !this.chest || !p.pendingChest) return { error: 'closed' };
    const res = p.pendingChest;
    let target = this.players.get(String(targetId));
    if (!target || target.id === p.id || !this.canAnswer(target) || (res.outcome === 'take' && target.score <= 0)) {
      target = this.autoTarget(p, res);
    }
    if (!target) { p.score += 150; res.outcome = 'coins'; res.amount = 150; }
    else this.applyTargeted(p, target, res);
    delete res.needTarget;
    delete p.pendingChest;
    return this.finalizeChest(p, res);
  }

  autoTarget(p, res) {
    const ranked = this.ranked().filter((x) => x.id !== p.id && this.canAnswer(x));
    if (res.outcome === 'take') return ranked.find((x) => x.score > 0) || null;
    return ranked[0] || null; // swap — lider bilan
  }

  applyTargeted(p, target, res) {
    if (res.outcome === 'take') {
      const n = Math.round(target.score * (res.pct / 100));
      target.score -= n;
      p.score += n;
      res.amount = n;
      res.other = target.name;
    } else { // swap
      [target.score, p.score] = [p.score, target.score];
      res.other = target.name;
    }
  }

  // Xazina sandiqlari sandig'i
  resolveGold(p) {
    const out = M.goldOutcome();
    const res = { outcome: out, amount: 0, other: null };
    const gain = (n) => { p.score += n; res.amount = n; res.outcome = 'coins'; };
    switch (out) {
      case 'g150': gain(150); break;
      case 'g300': gain(300); break;
      case 'g500': gain(500); break;
      case 'x2': if (p.score > 0) { res.amount = p.score; p.score *= 2; res.outcome = 'mult'; res.mult = 2; } else gain(150); break;
      case 'x3': if (p.score > 0) { res.amount = p.score * 2; p.score *= 3; res.outcome = 'mult'; res.mult = 3; } else gain(300); break;
      case 'lose': { const n = Math.round(p.score * 0.2); p.score -= n; res.outcome = 'lose'; res.amount = n; break; }
      case 'take10': res.outcome = 'take'; res.pct = 10; res.needTarget = true; break;
      case 'take25': res.outcome = 'take'; res.pct = 25; res.needTarget = true; break;
      case 'swap': res.outcome = 'swap'; res.needTarget = true; break;
      default: res.outcome = 'empty';
    }
    return res;
  }

  resolveChest(p) {
    if (this.mode === 'gold') return this.resolveGold(p);
    const out = M.chestOutcome(this.mode, { powerups: this.opts.powerups });
    const res = { outcome: out, amount: 0, other: null };
    const ranked = this.ranked();
    const coins = (n) => { p.score += n; res.amount = n; res.outcome = 'coins'; };
    switch (out) {
      case 'coins300': coins(300); break;
      case 'coins600': coins(600); break;
      case 'card':
        if (p.cards.length < M.MAX_CARDS) { const c = M.randomCard(); p.cards.push(c); res.card = c; } else coins(300);
        break;
      case 'life':
        if (p.lives < M.LIVES) p.lives++; else coins(300);
        break;
      case 'steal': {
        const leader = ranked.find((x) => x.id !== p.id && x.score > 0 && x.score >= p.score);
        if (!leader) { coins(300); break; }
        const n = Math.min(300, leader.score);
        leader.score -= n;
        p.score += n;
        res.amount = n;
        res.other = leader.name;
        break;
      }
      case 'swap': {
        const at = ranked.findIndex((x) => x.id === p.id);
        const above = at > 0 ? ranked[at - 1] : null;
        if (!above || above.score <= p.score) { coins(300); break; }
        [above.score, p.score] = [p.score, above.score];
        res.other = above.name;
        break;
      }
      default:
        break;
    }
    return res;
  }

  finishChests() {
    if (this.phase !== 'chest') return;
    for (const id of this.chest.eligible) {
      const p = this.players.get(id);
      if (!p || p.chest) continue;
      // Gold/klassik: ochilmagan sandiq ochiladi, tanlanmagan nishon avto-tanlanadi
      if (!p.pendingChest) this.openChest(id);
      if (!p.chest && p.pendingChest) this.chestTarget(id, null);
    }
    this.scoreboard();
  }

  // Boshlovchi "Keyingi" tugmasini bosdi
  next() {
    this.touch();
    if (this.self || this.exam || this.crypto) return { error: 'self' };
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
        const scored = SCORED.has(this.questions[this.index].type);
        if (this.isLast()) {
          // Xazina sandiqlari: oxirgi savoldan keyin ham bosqich, so'ng podium
          if (this.mode === 'gold' && scored && this.chestEligibleNow() && !this.shownFinal) { this.shownFinal = true; this.openChests(); }
          // Maxsus rejimlarda oxirgi holatni ko'rsatib, keyin podium
          else if (scored && ['race', 'survival', 'boss', 'map'].includes(this.mode) && !this.shownFinal) { this.shownFinal = true; this.scoreboard(); } else this.podium();
        } else if (this.chestDue()) this.openChests();
        else if (scored) this.scoreboard();
        else this.showReady(this.index + 1);
        break;
      }
      case 'chest':
        this.finishChests();
        break;
      case 'scoreboard':
        if (this.isLast()) this.podium();
        else this.showReady(this.index + 1);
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
      question: view(this.qFor(p, p.pos), { forPlayer: true, showText: true }),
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
    this.toPlayer(p, {
      phase: 'result', self: true, index: p.pos, total: this.questions.length, scored: SCORED.has(q.type),
      answered: !late, ok: res.ok, pts: res.pts, score: p.score, streak: p.streak, reveal: view(this.qFor(p, p.pos), { reveal: true }), given: late ? null : a,
    });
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
          id: p.id, name: p.name, avatar: p.avatar, team: p.team, pos: Math.min(p.pos, this.questions.length), done: p.done,
          score: p.score, correct: p.correct, connected: p.connected, rank: ranks.get(p.id), away: p.away,
        })),
      });
    };
    if (this.phase === 'lobby') return;
    if (now) {
      if (this.progressTimer) clearTimeout(this.progressTimer);
      send();
      return;
    }
    if (!this.progressTimer) this.progressTimer = setTimeout(send, 250);
  }

  // ---------- Seyf buzar (o'z tezligida) ----------
  // Har bir o'yinchi: parol tanlash → savol → (to'g'ri) 3 quti → natija / buzib kirish → keyingi savol.
  // Server barcha bosqichlarni tekshiradi; o'yinchi faqat o'z navbatidagi amalni bajara oladi.
  startCrypto() {
    this.cryptoPool = this.questions.map((q, i) => i).filter((i) => SCORED.has(this.questions[i].type));
    if (!this.cryptoPool.length) return { error: 'noScored' };
    this.phase = 'crypto';
    this.cryptoStart = Date.now();
    this.endsAt = this.opts.cryptoEnd === 'time' ? this.cryptoStart + this.opts.cryptoMinutes * 60e3 : null;
    this.cryptoFeed = [];
    for (const p of this.players.values()) { this.initCrypto(p); this.sendCrypto(p); }
    this.clearTimer();
    if (this.endsAt) this.timer = setTimeout(() => this.finishCrypto(), this.endsAt - Date.now());
    this.emitCryptoHost(true);
    return { ok: true };
  }

  initCrypto(p) {
    if (p.cx) return;
    const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const k = crypto.randomInt(i + 1); [a[i], a[k]] = [a[k], a[i]]; } return a; };
    p.score = 0;
    p.cx = {
      stage: 'password', pwOptions: M.pickPasswords(5), pw: null,
      queue: shuffle(this.cryptoPool), cur: null, shownAt: 0, lockUntil: 0,
      result: null, reveal: null, hack: null,
      right: 0, wrong: 0, hacks: 0, hacked: 0,
    };
  }

  cryptoPayload(p) {
    const c = p.cx;
    const base = {
      phase: 'crypto', stage: c.stage, score: p.score, serverNow: Date.now(), endsAt: this.endsAt,
      goal: this.opts.cryptoEnd === 'goal' ? this.opts.cryptoGoal : null, password: c.pw,
    };
    switch (c.stage) {
      case 'password': return { ...base, options: c.pwOptions };
      case 'question': return { ...base, q: { ...view(this.qFor(p, c.cur), { forPlayer: true, showText: true }), index: c.cur } };
      case 'result': return { ...base, ...c.result };
      case 'choose': return { ...base, boxes: 3 };
      case 'reveal': return { ...base, ...c.reveal };
      case 'hack': return { ...base, target: c.hack.targetName, targetAvatar: c.hack.targetAvatar, options: c.hack.options, guessed: c.hack.guessed ?? null, ok: c.hack.ok ?? null, amount: c.hack.amount ?? 0 };
      default: return base;
    }
  }

  sendCrypto(p) { this.toPlayer(p, this.cryptoPayload(p)); }

  cryptoOpen(p) {
    if (!this.crypto || this.phase !== 'crypto') return { error: 'closed' };
    if (!p || !p.cx) return { error: 'notFound' };
    return null;
  }

  nextCryptoQuestion(p) {
    const c = p.cx;
    if (!c.queue.length) c.queue = this.cryptoPool.slice();
    let idx = c.queue.shift();
    // ketma-ket bir xil savol chiqmasin
    if (idx === c.cur && c.queue.length) { c.queue.push(idx); idx = c.queue.shift(); }
    c.cur = idx;
    c.shownAt = Date.now();
    c.stage = 'question';
  }

  cryptoPassword(playerId, i) {
    const p = this.players.get(playerId);
    const err = this.cryptoOpen(p); if (err) return err;
    const c = p.cx;
    if (c.stage !== 'password') return { error: 'stage' };
    const pw = c.pwOptions[Number(i)];
    if (!pw) return { error: 'invalid' };
    c.pw = pw;
    this.nextCryptoQuestion(p);
    this.sendCrypto(p);
    return { ok: true };
  }

  cryptoAnswer(playerId, raw) {
    const p = this.players.get(playerId);
    const err = this.cryptoOpen(p); if (err) return err;
    const c = p.cx;
    if (c.stage !== 'question') return { error: 'stage' };
    const q = this.questions[c.cur];
    const a = validAnswer(q, raw);
    if (a === null) return { error: 'invalid' };
    const ok = isCorrect(q, a);
    const ms = Date.now() - c.shownAt;
    p.answers[c.cur] = { a, ok, pts: 0, ms };
    this.touch();
    if (ok) {
      c.right++;
      c.queue.push(c.cur);
    } else {
      c.wrong++;
      // Dinamik tartib: xato qilingan savol tezroq qaytadi
      c.queue.splice(Math.min(2, c.queue.length), 0, c.cur);
      c.lockUntil = Date.now() + this.opts.cryptoPenalty * 1000;
    }
    c.result = {
      ok, lockUntil: ok ? 0 : c.lockUntil,
      right: this.opts.cryptoShowCorrect ? rightText(q) : null,
      correctIds: this.opts.cryptoShowCorrect && q.type === 'quiz' ? q.correct : null,
      tfCorrect: this.opts.cryptoShowCorrect && q.type === 'truefalse' ? q.correct : null,
      given: a,
    };
    c.stage = 'result';
    this.sendCrypto(p);
    this.emitCryptoHost();
    return { ok: true, correct: ok };
  }

  // Natija ekranidan davom: to'g'ri bo'lsa 3 quti, xato bo'lsa (jarimadan keyin) keyingi savol
  cryptoNext(playerId) {
    const p = this.players.get(playerId);
    const err = this.cryptoOpen(p); if (err) return err;
    const c = p.cx;
    if (c.stage === 'result') {
      if (c.result.ok) { c.stage = 'choose'; c.reveal = null; } else {
        if (Date.now() < c.lockUntil - 150) return { error: 'wait', lockUntil: c.lockUntil };
        this.nextCryptoQuestion(p);
      }
    } else if (c.stage === 'reveal') {
      if (c.reveal.out === 'hack' && c.hack) c.stage = 'hack';
      else this.nextCryptoQuestion(p);
    } else if (c.stage === 'hack') {
      if (c.hack.guessed === undefined || c.hack.guessed === null) return { error: 'stage' };
      c.hack = null;
      this.nextCryptoQuestion(p);
    } else return { error: 'stage' };
    this.sendCrypto(p);
    return { ok: true };
  }

  cryptoTargets(p) {
    return [...this.players.values()].filter((x) => x.id !== p.id && x.cx && x.cx.pw && x.score > 0);
  }

  cryptoPick(playerId, box) {
    const p = this.players.get(playerId);
    const err = this.cryptoOpen(p); if (err) return err;
    const c = p.cx;
    if (c.stage !== 'choose') return { error: 'stage' };
    const i = Math.max(0, Math.min(2, Math.round(Number(box)) || 0));
    const targets = this.cryptoTargets(p);
    const out = M.cryptoOutput({ canHack: targets.length > 0 });
    let gain = 0;
    const before = p.score;
    switch (out) {
      case 'c10': gain = 10; break;
      case 'c20': gain = 20; break;
      case 'c30': gain = 30; break;
      case 'c50': gain = 50; break;
      case 'x2': gain = p.score; break;
      case 'x3': gain = p.score * 2; break;
      default: gain = 0;
    }
    p.score += gain;
    c.reveal = { box: i, out, gain, before };
    if (out === 'hack') {
      const target = targets[crypto.randomInt(targets.length)];
      const decoys = M.pickPasswords(2, [target.cx.pw, p.cx.pw]);
      const options = [target.cx.pw, ...decoys];
      for (let k = options.length - 1; k > 0; k--) { const j = crypto.randomInt(k + 1); [options[k], options[j]] = [options[j], options[k]]; }
      c.hack = { targetId: target.id, targetName: target.name, targetAvatar: target.avatar, options };
      c.reveal.target = target.name;
    }
    c.stage = 'reveal';
    this.sendCrypto(p);
    this.emitCryptoHost();
    this.checkCryptoGoal();
    return { ok: true, out };
  }

  cryptoGuess(playerId, i) {
    const p = this.players.get(playerId);
    const err = this.cryptoOpen(p); if (err) return err;
    const c = p.cx;
    if (c.stage !== 'hack' || !c.hack) return { error: 'stage' };
    if (c.hack.guessed !== undefined && c.hack.guessed !== null) return { ok: true, correct: c.hack.ok };
    const guess = c.hack.options[Number(i)];
    if (!guess) return { error: 'invalid' };
    const target = this.players.get(c.hack.targetId);
    const ok = !!target && target.cx && guess === target.cx.pw;
    c.hack.guessed = Number(i);
    c.hack.ok = ok;
    c.hack.amount = 0;
    if (ok && target.score > 0) {
      const pct = M.hackPct();
      const n = Math.max(1, Math.round((target.score * pct) / 100));
      target.score -= n;
      p.score += n;
      c.hack.amount = n;
      c.hacks++;
      target.cx.hacked++;
      const item = { by: p.name, byAvatar: p.avatar, target: target.name, targetAvatar: target.avatar, amount: n, at: Date.now() };
      this.cryptoFeed.push(item);
      if (this.cryptoFeed.length > 60) this.cryptoFeed.shift();
      // Qurbonga: qayerda bo'lmasin oyna va kichik vazifa
      const tasks = ['temperature', 'numbers', 'pattern', 'colors'];
      if (target.socketId) this.io.to(target.socketId).emit('cxBreached', { by: p.name, byAvatar: p.avatar, amount: n, score: target.score, task: tasks[crypto.randomInt(tasks.length)], seed: crypto.randomInt(1e6) });
      this.toHost('cryptoFeed', item);
    }
    this.sendCrypto(p);
    this.emitCryptoHost();
    this.checkCryptoGoal();
    return { ok: true, correct: ok, amount: c.hack.amount };
  }

  cryptoAway(p, kind) {
    if (this.phase !== 'crypto' || !p.cx) return { ok: true };
    p.away++;
    this.toHost('cheat', { id: p.id, name: p.name, avatar: p.avatar, count: p.away, index: p.cx.cur, locked: false, kind: String(kind || '').slice(0, 20) });
    return { ok: true };
  }

  checkCryptoGoal() {
    if (this.opts.cryptoEnd !== 'goal' || this.phase !== 'crypto') return;
    if ([...this.players.values()].some((x) => x.score >= this.opts.cryptoGoal)) setImmediate(() => this.finishCrypto());
  }

  finishCrypto() {
    if (!this.crypto || this.phase !== 'crypto') return { ok: true };
    this.clearTimer();
    for (const p of this.players.values()) if (p.cx) p.correct = p.cx.right;
    return this.podium();
  }

  emitCryptoHost(now = false) {
    if (!this.crypto || this.phase !== 'crypto') return;
    const send = () => {
      this.progressTimer = null;
      const rows = [...this.players.values()].map((p) => ({
        id: p.id, name: p.name, avatar: p.avatar, connected: p.connected, score: p.score,
        ready: !!(p.cx && p.cx.pw), right: p.cx ? p.cx.right : 0, wrong: p.cx ? p.cx.wrong : 0, away: p.away,
      })).sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
      const total = rows.reduce((a, r) => a + r.score, 0);
      this.hostPhase({
        phase: 'crypto', rows, total, feed: this.cryptoFeed.slice(-12), endsAt: this.endsAt, startedAt: this.cryptoStart,
        goal: this.opts.cryptoEnd === 'goal' ? this.opts.cryptoGoal : null, serverNow: Date.now(), title: this.title,
      });
    };
    if (now) { if (this.progressTimer) clearTimeout(this.progressTimer); send(); return; }
    if (!this.progressTimer) this.progressTimer = setTimeout(send, 400);
  }

  // ---------- imtihon ----------
  // Har bir o'quvchiga o'z savollar to'plami (tartibi va variantlari aralashtirilgan) bir yo'la yuboriladi.
  // O'quvchi savollar orasida erkin yuradi, javobini o'zgartira oladi; natija faqat vaqt tugaganda
  // (yoki boshlovchi yakunlaganda) hisoblanadi va baho chiqadi.
  startExam() {
    this.examPool = this.questions.map((q, i) => i).filter((i) => SCORED.has(this.questions[i].type));
    if (!this.examPool.length) return { error: 'noScored' };
    const n = this.opts.examCount;
    this.examSize = n > 0 && n < this.examPool.length ? n : this.examPool.length;
    this.phase = 'exam';
    this.examStart = Date.now();
    this.endsAt = this.examStart + this.opts.examMinutes * 60e3;
    for (const p of this.players.values()) { this.assignExam(p); this.sendExam(p); }
    this.armExamTimer();
    this.emitExamProgress(true);
    return { ok: true };
  }

  armExamTimer() {
    this.clearTimer();
    this.timer = setTimeout(() => this.finishExam(), Math.max(0, this.endsAt - Date.now()));
  }

  assignExam(p) {
    if (p.examSet) return;
    const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const k = crypto.randomInt(i + 1); [a[i], a[k]] = [a[k], a[i]]; } return a; };
    p.examSet = shuffle(this.examPool).slice(0, this.examSize);
    p.examOrder = {}; // savol -> variantlar tartibi (har o'quvchida boshqacha)
    for (const i of p.examSet) {
      const q = this.questions[i];
      if (Array.isArray(q.order) && (q.type === 'quiz' || q.type === 'puzzle')) p.examOrder[i] = shuffle(q.order);
    }
    p.examAns = {};
    p.examAt = {};
    p.examLocked = [];
    p.done = false;
  }

  examView(p, i) {
    const q = this.qFor(p, i);
    const order = p.examOrder && p.examOrder[i];
    const v = view(order ? { ...q, order } : q, { forPlayer: true, showText: true });
    v.index = i;
    return v;
  }

  examPayload(p) {
    return {
      phase: 'exam',
      questions: p.examSet.map((i) => this.examView(p, i)),
      answers: p.examAns,
      locked: p.examLocked,
      done: p.done,
      endsAt: this.endsAt,
      startedAt: this.examStart,
      minutes: this.opts.examMinutes,
      serverNow: Date.now(),
      guard: this.opts.guard,
    };
  }

  sendExam(p) { this.toPlayer(p, this.examPayload(p)); }

  // Qayta ulanganda: imtihon paytida eng so'nggi holat (javoblar, vaqt) bilan
  resumePayload(p) {
    if (this.exam && this.phase === 'exam' && p.examSet) return this.examPayload(p);
    if (this.crypto && this.phase === 'crypto' && p.cx) return this.cryptoPayload(p);
    if (p.last) return { ...p.last, serverNow: Date.now() };
    return { phase: this.phase === 'lobby' ? 'lobby' : 'wait', score: p.score };
  }

  examAnswer(playerId, index, raw) {
    const p = this.players.get(playerId);
    if (!p || !this.exam) return { error: 'notFound' };
    if (this.phase !== 'exam' || Date.now() > this.endsAt + GRACE_MS) return { error: 'closed' };
    if (p.done) return { error: 'already' };
    if (!p.examSet || !p.examSet.includes(index)) return { error: 'invalid' };
    if (p.examLocked.includes(index)) return { error: 'locked' };
    if (raw === null) { delete p.examAns[index]; delete p.examAt[index]; } else {
      const a = validAnswer(this.questions[index], raw);
      if (a === null) return { error: 'invalid' };
      p.examAns[index] = a;
      p.examAt[index] = Date.now() - this.examStart;
    }
    this.touch();
    this.emitExamProgress();
    return { ok: true, answered: Object.keys(p.examAns).length };
  }

  examSubmit(playerId) {
    const p = this.players.get(playerId);
    if (!p || !this.exam || this.phase !== 'exam') return { error: 'closed' };
    if (p.done) return { ok: true };
    p.done = true;
    p.examTime = Date.now() - this.examStart;
    this.touch();
    this.toPlayer(p, { ...this.examPayload(p), done: true });
    this.emitExamProgress(true);
    // Hamma (ulangan) o'quvchi topshirgan bo'lsa — vaqtni kutmasdan yakunlaymiz
    const active = [...this.players.values()].filter((x) => x.connected || !x.done);
    if (active.length && active.every((x) => x.done)) { this.clearTimer(); this.timer = setTimeout(() => this.finishExam(), 1500); }
    return { ok: true };
  }

  examAway(p, index, kind) {
    if (this.phase !== 'exam' || p.done || !p.examSet || !p.examSet.includes(index)) return { ok: true };
    p.away++;
    if (!p.awayQ.includes(index)) p.awayQ.push(index);
    let locked = false;
    // Bloklash: ilovadan chiqqan paytdagi savol 0 ball va o'zgartirib bo'lmaydi
    if (this.opts.guard === 'block' && !p.examLocked.includes(index)) {
      p.examLocked.push(index);
      delete p.examAns[index];
      locked = true;
    }
    this.toHost('cheat', { id: p.id, name: p.name, avatar: p.avatar, count: p.away, index, locked, kind: String(kind || '').slice(0, 20) });
    this.emitExamProgress();
    if (locked) this.sendExam(p);
    return { ok: true, locked };
  }

  extendExam(minutes) {
    if (!this.exam || this.phase !== 'exam') return { error: 'phase' };
    const m = Math.min(60, Math.max(1, Math.round(Number(minutes) || 5)));
    this.endsAt += m * 60e3;
    this.armExamTimer();
    for (const p of this.players.values()) if (p.examSet) this.sendExam(p);
    this.emitExamProgress(true);
    return { ok: true, endsAt: this.endsAt };
  }

  examResultFor(p) {
    const total = (p.examSet || []).length;
    return {
      pct: p.examPct ?? 0, grade: p.examGrade || 'fail', correct: p.correct, total, grades: this.opts.examGrades,
      review: this.opts.examReview && p.examSet ? p.examSet.map((i) => {
        const q = this.qFor(p, i);
        const r = p.answers[i] || {};
        return { text: q.text, ok: !!r.ok, answered: r.a !== null && r.a !== undefined, right: rightText(q), given: givenText(q, r.a) };
      }) : null,
    };
  }

  finishExam() {
    if (!this.exam || this.phase !== 'exam') return { ok: true };
    this.clearTimer();
    for (const p of this.players.values()) {
      if (!p.examSet) continue;
      let correct = 0;
      const per = p.examSet.length ? 100 / p.examSet.length : 0;
      for (const i of p.examSet) {
        const q = this.questions[i];
        const a = Object.prototype.hasOwnProperty.call(p.examAns, i) ? p.examAns[i] : null;
        const away = p.examLocked.includes(i);
        if (a === null) { p.answers[i] = { a: null, ok: false, pts: 0, ms: null, away }; continue; }
        const ok = isCorrect(q, a);
        if (ok) correct++;
        p.answers[i] = { a, ok, pts: ok ? Math.round(per * 10) / 10 : 0, ms: p.examAt[i] ?? null };
      }
      p.correct = correct;
      p.examPct = p.examSet.length ? Math.round((correct / p.examSet.length) * 1000) / 10 : 0;
      p.score = p.examPct;
      p.examGrade = M.examGrade(p.examPct, this.opts.examGrades);
      if (p.examTime === undefined || p.examTime === null) p.examTime = Math.min(Date.now(), this.endsAt) - this.examStart;
      p.done = true;
    }
    return this.podium();
  }

  emitExamProgress(now = false) {
    if (!this.exam || this.phase !== 'exam') return;
    const send = () => {
      this.progressTimer = null;
      const rows = [...this.players.values()].map((p) => ({
        id: p.id, name: p.name, avatar: p.avatar, connected: p.connected, done: !!p.done, away: p.away,
        answered: p.examAns ? Object.keys(p.examAns).length : 0, total: p.examSet ? p.examSet.length : this.examSize,
      })).sort((a, b) => Number(b.done) - Number(a.done) || b.answered - a.answered || a.name.localeCompare(b.name));
      this.hostPhase({ phase: 'exam', endsAt: this.endsAt, startedAt: this.examStart, serverNow: Date.now(), minutes: this.opts.examMinutes, size: this.examSize, rows, title: this.title });
    };
    if (now) { if (this.progressTimer) clearTimeout(this.progressTimer); send(); return; }
    if (!this.progressTimer) this.progressTimer = setTimeout(send, 300);
  }

  // ---------- yakun ----------
  podium() {
    this.clearTimer();
    if (this.autoTimer) clearTimeout(this.autoTimer);
    this.autoTimer = null;
    if (this.progressTimer) clearTimeout(this.progressTimer);
    this.progressTimer = null;
    this.phase = 'podium';
    const ranks = this.ranks();
    const ranked = this.ranked();
    const all = ranked.map((p) => ({
      id: p.id, name: p.name, avatar: p.avatar, team: p.team, score: p.score, correct: p.correct, rank: ranks.get(p.id),
      lives: p.lives, alive: p.alive, dmg: p.dmg, away: p.away, lang: p.lang,
      ...(this.crypto && p.cx ? { cryptoRight: p.cx.right, cryptoWrong: p.cx.wrong, hacks: p.cx.hacks, hacked: p.cx.hacked } : {}),
      ...(this.exam ? { pct: p.examPct ?? 0, grade: p.examGrade || 'fail', set: p.examSet || [], examTime: p.examTime ?? null } : {}),
      answers: p.answers.map((r) => (r ? { ok: r.ok, pts: r.pts, a: r.a, ms: r.ms } : null)),
    }));
    const summary = this.questions.map((q, i) => {
      const recs = ranked.map((p) => p.answers[i]).filter(Boolean);
      const got = recs.filter((r) => r.a !== null && r.a !== undefined);
      const correctCount = got.filter((r) => r.ok).length;
      const times = got.map((r) => r.ms).filter((m) => typeof m === 'number');
      const st = stats(q, recs); // variantlar bo'yicha taqsimot, so'zlar, o'rtacha va h.k.
      return {
        index: i, type: q.type, text: q.text, scored: SCORED.has(q.type),
        options: Array.isArray(q.options) ? q.options : null,
        correct: q.correct !== undefined ? q.correct : null,
        // To'liq hisobot (har bir o'quvchi javobini matnga aylantirish) uchun
        items: Array.isArray(q.items) ? q.items : null, accepted: Array.isArray(q.accepted) ? q.accepted : null,
        multi: !!q.multi, min: q.min ?? null, max: q.max ?? null, tolerance: q.tolerance ?? null, unit: q.unit || null,
        steps: q.steps ?? null, points: q.points ?? null,
        answered: st.answered, correctCount,
        correctPct: SCORED.has(q.type) && got.length ? Math.round((correctCount / got.length) * 100) : null,
        counts: st.counts || null, words: st.words || null, values: st.values || null, avg: st.avg != null ? st.avg : null,
        avgMs: times.length ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) : null,
      };
    });
    const teams = this.teamScores();
    const cryptoInfo = this.crypto ? { feed: (this.cryptoFeed || []).slice(-30), total: [...this.players.values()].reduce((a, x) => a + (x.score || 0), 0) } : null;
    const examInfo = this.exam ? { minutes: this.opts.examMinutes, grades: this.opts.examGrades, count: this.examPool ? this.examSize : 0 } : null;
    this.hostPhase({
      humor: this.opts.humor,
      classRate: this.players.size && this.scoredCount() ? [...this.players.values()].reduce((n, p) => n + (p.correct || 0), 0) / (this.players.size * this.scoredCount()) : null,
      phase: 'podium', top: all.slice(0, 3), all, teams, teamNames: teams ? this.opts.teamNames : null, summary, title: this.title, mode: this.mode, exam: examInfo, crypto: cryptoInfo,
      boss: this.boss ? { ...this.boss } : null,
      map: this.owners ? { owners: this.owners, teams: this.opts.teams } : null,
      mvp: this.mode === 'boss' ? all.slice().sort((a, b) => b.dmg - a.dmg)[0] || null : null,
    });
    for (const p of this.players.values()) {
      this.toPlayer(p, {
        phase: 'podium', rank: ranks.get(p.id), score: p.score, correct: p.correct, players: this.players.size,
        totalScored: this.scoredCount(), team: p.team, mode: this.mode, alive: p.alive, lives: p.lives, humor: this.opts.humor,
        mistakes: this.questions.reduce((n, q, i) => n + (SCORED.has(q.type) && p.answers[i] && !p.answers[i].skipped && !p.answers[i].ok ? 1 : 0), 0),
        teamRank: teams ? teams.findIndex((t) => t.team === p.team) + 1 : null,
        boss: this.boss ? { defeated: this.boss.defeated } : null, dmg: p.dmg,
        exam: this.exam ? this.examResultFor(p) : null,
      });
    }
    // Hisobotni bir marta saqlaymiz (o'quvchi bo'lsa)
    if (this.onEnd && !this._saved && all.length) {
      this._saved = true;
      const scoredS = summary.filter((s) => s.scored);
      const totAns = scoredS.reduce((a, s) => a + (s.answered || 0), 0);
      const totCorrect = scoredS.reduce((a, s) => a + (s.correctCount || 0), 0);
      try {
        this.onEnd({
          quizId: this.quizId, title: this.title, mode: this.mode, players: all.length,
          accuracy: totAns ? Math.round((totCorrect / totAns) * 100) : null,
          data: { all, summary, teams, teamNames: teams ? this.opts.teamNames : null, title: this.title, mode: this.mode, exam: examInfo },
        });
      } catch (e) { console.error('Hisobot saqlanmadi:', e.message); }
    }
    return { ok: true };
  }

  end() {
    this.touch();
    if (this.phase === 'podium') return { ok: true };
    if (this.exam && this.phase === 'exam') return this.finishExam();
    if (this.crypto && this.phase === 'crypto') return this.finishCrypto();
    return this.podium();
  }

  // Boshlovchi qayta ulanganda
  resendHost() {
    this.emitLobby();
    if (this.lastHost) this.toHost('phase', { ...this.lastHost, serverNow: Date.now(), answered: this.phase === 'question' ? this.answeredCount() : this.lastHost.answered });
  }

  destroy() {
    this.clearTimer();
    if (this.autoTimer) clearTimeout(this.autoTimer);
    if (this.progressTimer) clearTimeout(this.progressTimer);
    this.io.to(this.room).emit('ended');
  }
}

module.exports = { Game, prepare, view, validAnswer, stats, normalizeOptions };
