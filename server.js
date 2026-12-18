'use strict';
const path = require('path');
const os = require('os');
const http = require('http');
const crypto = require('crypto');
const express = require('express');
const { Server } = require('socket.io');
const QRCode = require('qrcode');

const store = require('./lib/store');
const { sanitizeQuiz, problems } = require('./lib/quiz');
const { Game } = require('./lib/game');
const auth = require('./lib/auth');
const google = require('./lib/google');
const ai = require('./lib/ai');

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '';

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_URL = (process.env.PUBLIC_URL || '').replace(/\/+$/, '');

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '30mb' }));
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
});
app.use(express.static(path.join(__dirname, 'public'), { extensions: ['html'] }));

// ---------- o'qituvchi akkauntlari ----------
const isSecure = (req) => req.secure || String(req.get('x-forwarded-proto') || '').split(',')[0].trim() === 'https';
const userFromCookie = (header) => {
  const uid = auth.verify(store.getSecret(), auth.parseCookies(header)[auth.COOKIE]);
  return uid ? store.getUser(uid) : null;
};
function requireUser(req, res, next) {
  const u = userFromCookie(req.get('cookie'));
  if (!u) return res.status(401).json({ error: 'login' });
  req.user = u;
  next();
}
const loginLimit = auth.limiter(10, 10 * 60e3);
const registerLimit = auth.limiter(5, 60 * 60e3);
const ip = (req) => String(req.get('x-forwarded-for') || req.socket.remoteAddress || '').split(',')[0].trim();
const safe = (fn) => (req, res) => Promise.resolve(fn(req, res)).catch((e) => {
  console.error('Server xatosi:', e.message);
  res.status(500).json({ error: 'saveFailed' });
});

app.post('/api/auth/register', safe(async (req, res) => {
  if (!registerLimit(ip(req))) return res.status(429).json({ error: 'tooMany' });
  const name = String(req.body?.name || '').replace(/\s+/g, ' ').trim().slice(0, 60);
  const email = String(req.body?.email || '').trim().toLowerCase().slice(0, 254);
  const password = String(req.body?.password || '');
  if (!name) return res.status(400).json({ error: 'noName' });
  if (!auth.validEmail(email)) return res.status(400).json({ error: 'badEmail' });
  if (password.length < 8 || password.length > 200) return res.status(400).json({ error: 'weakPassword' });
  if (store.findByEmail(email)) return res.status(409).json({ error: 'emailTaken' });
  const r = await store.createUser({ name, email, pass: auth.hashPassword(password) });
  if (r.error) return res.status(409).json(r);
  res.setHeader('Set-Cookie', auth.cookieHeader(auth.sign(store.getSecret(), r.user.id), isSecure(req)));
  res.json({ user: store.publicUser(r.user) });
}));

app.post('/api/auth/login', safe(async (req, res) => {
  if (!loginLimit(ip(req))) return res.status(429).json({ error: 'tooMany' });
  const u = store.findByEmail(req.body?.email);
  if (!u || !auth.verifyPassword(String(req.body?.password || ''), u.pass)) return res.status(401).json({ error: 'badLogin' });
  res.setHeader('Set-Cookie', auth.cookieHeader(auth.sign(store.getSecret(), u.id), isSecure(req)));
  res.json({ user: store.publicUser(u) });
}));

// Google bilan kirish: brauzerdan kelgan ID tokenni tekshirib, akkaunt topamiz yoki yaratamiz
const googleLimit = auth.limiter(20, 10 * 60e3);
app.post('/api/auth/google', safe(async (req, res) => {
  if (!GOOGLE_CLIENT_ID) return res.status(400).json({ error: 'googleOff' });
  if (!googleLimit(ip(req))) return res.status(429).json({ error: 'tooMany' });
  let info;
  try {
    info = await google.verifyIdToken(String(req.body?.credential || ''), GOOGLE_CLIENT_ID);
  } catch (e) {
    return res.status(401).json({ error: 'googleFailed' });
  }
  let u = store.findByGoogle(info.sub);
  if (!u && info.email) {
    u = store.findByEmail(info.email);
    if (u) { u.googleSub = info.sub; if (!u.picture && info.picture) u.picture = info.picture; await store.updateUser(u); }
  }
  if (!u) {
    if (!info.email) return res.status(400).json({ error: 'badEmail' });
    const name = String(info.name || info.given_name || info.email.split('@')[0]).slice(0, 60);
    const r = await store.createUser({ name, email: info.email, pass: null, googleSub: info.sub, picture: String(info.picture || '').slice(0, 500) });
    if (r.error) return res.status(409).json(r);
    u = r.user;
  }
  res.setHeader('Set-Cookie', auth.cookieHeader(auth.sign(store.getSecret(), u.id), isSecure(req)));
  res.json({ user: store.publicUser(u) });
}));

app.get('/api/config', (req, res) => res.json({ googleClientId: GOOGLE_CLIENT_ID, ai: ai.status(), contactEmail: process.env.CONTACT_EMAIL || '' }));

app.post('/api/auth/logout', (req, res) => {
  res.setHeader('Set-Cookie', auth.clearCookie(isSecure(req)));
  res.json({ ok: true });
});

app.get('/api/auth/me', requireUser, (req, res) => res.json({ user: store.publicUser(req.user) }));

// ---------- REST: viktorinalar (faqat egasiga) ----------
const own = (req, res) => {
  const q = store.get(req.params.id);
  if (!q || q.ownerId !== req.user.id) { res.status(404).json({ error: 'notFound' }); return null; }
  return q;
};

const summary = (q) => ({
  id: q.id,
  title: q.title,
  description: q.description,
  cover: q.cover,
  theme: q.theme,
  count: q.questions.length,
  types: [...new Set(q.questions.map((x) => x.type))],
  updatedAt: q.updatedAt,
  problems: problems(q).length,
  lang: q.lang || 'uz',
  public: !!q.public,
  trState: ai.translationState(q), trReason: q.translations?.reason || null,
});

app.get('/healthz', (req, res) => res.json({ ok: true, db: store.usesDb() }));
app.get('/api/quizzes', requireUser, (req, res) => res.json(store.list(req.user.id).map(summary)));
app.get('/api/quizzes/:id', requireUser, (req, res) => {
  const q = own(req, res);
  if (q) res.json({ ...q, translations: undefined, trState: ai.translationState(q), trReason: q.translations?.reason || null, problems: problems(q) });
});
app.post('/api/quizzes', requireUser, safe(async (req, res) => {
  const q = sanitizeQuiz({ ...req.body, id: undefined, createdAt: undefined });
  q.ownerId = req.user.id;
  await store.save(q);
  if (!problems(q).length) ai.ensureTranslations(q, store.save);
  res.json({ ...q, translations: undefined, trState: ai.translationState(q), trReason: q.translations?.reason || null, problems: problems(q) });
}));
app.put('/api/quizzes/:id', requireUser, safe(async (req, res) => {
  const old = own(req, res);
  if (!old) return undefined;
  const q = sanitizeQuiz({ ...req.body, id: old.id, createdAt: old.createdAt });
  q.ownerId = req.user.id;
  if (old.translations) q.translations = old.translations; // tarjimalarni faqat server boshqaradi
  await store.save(q);
  if (!problems(q).length) ai.ensureTranslations(q, store.save);
  res.json({ ...q, translations: undefined, trState: ai.translationState(q), trReason: q.translations?.reason || null, problems: problems(q) });
}));
app.delete('/api/quizzes/:id', requireUser, safe(async (req, res) => {
  if (!own(req, res)) return undefined;
  res.json({ ok: await store.remove(req.params.id) });
}));
app.get('/api/discover', requireUser, (req, res) => res.json(
  store.listPublic({ query: req.query.q }).map((q) => {
    const owner = store.getUser(q.ownerId);
    return {
      id: q.id, title: q.title, description: q.description || '',
      cover: q.cover || '', theme: q.theme || 'default',
      count: q.questions.length, lang: q.lang || 'uz',
      owner: owner ? owner.name : '', updatedAt: q.updatedAt,
      mine: q.ownerId === req.user.id,
    };
  })));
app.post('/api/quizzes/:id/copy', requireUser, safe(async (req, res) => {
  const src = store.get(req.params.id);
  if (!src || (!src.public && src.ownerId !== req.user.id)) return res.status(404).json({ error: 'notFound' });
  const copy = await store.copyQuiz(req.params.id, req.user.id, '');
  return res.json(copy ? { id: copy.id, title: copy.title } : { error: 'failed' });
}));

// ---------- o'yin hisobotlari (tarix) ----------
app.get('/api/reports', requireUser, (req, res) => res.json(store.listReports(req.user.id)));
app.get('/api/reports/:id', requireUser, (req, res) => {
  const r = store.getReport(req.params.id);
  if (!r || r.ownerId !== req.user.id) return res.status(404).json({ error: 'notFound' });
  return res.json({ id: r.id, quizId: r.quizId, title: r.title, mode: r.mode, at: r.at, players: r.players, accuracy: r.accuracy, data: r.data });
});
app.delete('/api/reports/:id', requireUser, safe(async (req, res) => {
  res.json({ ok: await store.removeReport(req.params.id, req.user.id) });
}));

// ---------- sun'iy intellekt ----------
const aiLimit = new Map(); // userId -> [vaqtlar]
function aiAllowed(uid) {
  const now = Date.now();
  const arr = (aiLimit.get(uid) || []).filter((t) => now - t < 24 * 3600e3);
  if (arr.length >= (Number(process.env.AI_DAILY_LIMIT) || 40)) return false;
  arr.push(now);
  aiLimit.set(uid, arr);
  return true;
}
app.get('/api/ai/status', requireUser, (req, res) => res.json(ai.status()));
// AI test tuzish uzoq davom etishi mumkin (30+ savol — bir necha daqiqa). Bitta uzun HTTP so'rov
// proksi/brauzerda uzilib qoladi ("Failed to fetch"), shuning uchun fon vazifasi + so'rab turish.
const aiJobs = new Map(); // id -> { uid, state, got, want, result, error, at }
setInterval(() => { const old = Date.now() - 20 * 60e3; for (const [k, j] of aiJobs) if (j.at < old) aiJobs.delete(k); }, 60e3).unref();
const aiErrCode = (e) => e.code || (e.status === 429 ? 'aiBusy' : 'aiFailed');
app.post('/api/ai/generate', requireUser, async (req, res) => {
  if (!ai.status().enabled) return res.status(400).json({ error: 'aiOff' });
  const body = req.body || {};
  if (!body.topic && !body.source) return res.status(400).json({ error: 'aiNoTopic' });
  if (body.async) {
    const running = [...aiJobs.values()].some((j) => j.uid === req.user.id && j.state === 'running');
    if (running) return res.status(429).json({ error: 'aiBusy' });
  }
  if (!aiAllowed(req.user.id)) return res.status(429).json({ error: 'aiLimit' });
  if (body.async) {
    const id = crypto.randomBytes(9).toString('hex');
    const job = { uid: req.user.id, state: 'running', got: 0, want: Math.min(50, Math.max(1, Number(body.count) || 10)), at: Date.now() };
    aiJobs.set(id, job);
    ai.generateQuiz(body, (n) => { job.got = n; job.at = Date.now(); })
      .then((r) => { job.state = 'done'; job.result = r; job.at = Date.now(); })
      .catch((e) => { console.error('AI xatosi:', e.message); job.state = 'error'; job.error = aiErrCode(e); job.at = Date.now(); });
    return res.status(202).json({ job: id });
  }
  try {
    res.json(await ai.generateQuiz(body));
  } catch (e) {
    console.error('AI xatosi:', e.message);
    const code = aiErrCode(e);
    res.status(code === 'aiNoTopic' ? 400 : 502).json({ error: code });
  }
});
app.get('/api/ai/jobs/:id', requireUser, (req, res) => {
  const j = aiJobs.get(String(req.params.id));
  if (!j || j.uid !== req.user.id) return res.status(404).json({ error: 'aiJobGone' });
  if (j.state === 'done') { aiJobs.delete(String(req.params.id)); return res.json({ state: 'done', result: j.result }); }
  if (j.state === 'error') { aiJobs.delete(String(req.params.id)); return res.json({ state: 'error', error: j.error }); }
  res.json({ state: 'running', got: j.got, want: j.want });
});
app.post('/api/quizzes/:id/translate', requireUser, safe(async (req, res) => {
  const q = own(req, res);
  if (!q) return undefined;
  if (!ai.status().enabled) return res.status(400).json({ error: 'aiOff' });
  if (problems(q).length) return res.status(400).json({ error: 'invalidQuiz' });
  await ai.ensureTranslations(q, store.save);
  res.json({ trState: ai.translationState(q), trReason: q.translations?.reason || null });
}));

// PIN tekshirish (o'yinchi sahifasi uchun)
const games = new Map();
app.get('/api/game/:pin', (req, res) => {
  const g = games.get(String(req.params.pin));
  if (!g) return res.json({ exists: false });
  res.json({ exists: true, title: g.title, error: g.canJoin(), theme: g.opts.theme, mode: g.opts.mode, sourceLang: g.sourceLang, langs: [g.sourceLang, ...Object.keys(g.variants)], showOnDevices: g.opts.showOnDevices, guard: g.opts.guard, teams: g.teamInfo() });
});

// ---------- tarmoq manzili ----------
function lanIP() {
  const all = [];
  for (const list of Object.values(os.networkInterfaces())) {
    for (const n of list || []) if (n.family === 'IPv4' && !n.internal) all.push(n.address);
  }
  return all.find((a) => /^(192\.168|10\.|172\.(1[6-9]|2\d|3[01]))/.test(a)) || all[0] || 'localhost';
}

function baseUrl(socket) {
  if (PUBLIC_URL) return PUBLIC_URL;
  const h = socket.handshake.headers;
  const host = String(h['x-forwarded-host'] || h.host || `localhost:${PORT}`).split(',')[0].trim();
  const proto = String(h['x-forwarded-proto'] || (socket.handshake.secure ? 'https' : 'http')).split(',')[0].trim();
  const m = host.match(/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/);
  if (m) return `${proto}://${lanIP()}${m[2] || ''}`;
  return `${proto}://${host}`;
}

function newPin() {
  for (;;) {
    const pin = String(crypto.randomInt(100000, 1000000));
    if (!games.has(pin)) return pin;
  }
}

// ---------- Socket.IO ----------
const server = http.createServer(app);
const io = new Server(server, { maxHttpBufferSize: 1e6, pingInterval: 10000, pingTimeout: 8000 });

io.on('connection', (socket) => {
  const reply = (ack) => (typeof ack === 'function' ? ack : () => {});
  const joinTries = [];

  const hostGame = () => {
    const d = socket.data;
    if (d.role !== 'host') return null;
    const g = games.get(d.pin);
    return g && g.hostToken === d.hostToken ? g : null;
  };
  const playerGame = () => {
    const d = socket.data;
    if (d.role !== 'player') return null;
    return games.get(d.pin) || null;
  };

  // ----- boshlovchi -----
  socket.on('host:create', async (data, ack) => {
    const r = reply(ack);
    data = data || {};
    const user = userFromCookie(socket.handshake.headers.cookie);
    if (!user) return r({ error: 'login' });
    const quiz = store.get(String(data.quizId || ''));
    if (!quiz || quiz.ownerId !== user.id) return r({ error: 'notFound' });
    if (problems(quiz).length) return r({ error: 'invalidQuiz' });
    const pin = newPin();
    // Faqat joriy matnga mos tarjimalar (eskirganlari emas); qisman tayyorlari ham ishlatiladi
    const fresh = quiz.translations && quiz.translations.hash === ai.contentHash(quiz) ? quiz.translations : null;
    const game = new Game({
      pin, quiz: { ...quiz, translations: fresh ? { ...fresh, status: 'ready' } : null }, options: data.options, io,
      onEnd: (rep) => store.saveReport({ ownerId: user.id, ...rep }).catch((e) => console.error('saveReport:', e.message)),
    });
    games.set(pin, game);
    // Tarjimalar hali to'liq bo'lmasa — fonda tayyorlab, o'yinga qo'shamiz
    if (ai.translationState(quiz) !== 'ready' && ai.status().enabled) {
      ai.ensureTranslations(quiz, store.save).then((tr) => { if (tr && tr.langs && games.get(pin) === game) game.setTranslations(tr); });
    }
    socket.join(game.hostRoom);
    socket.data = { role: 'host', pin, hostToken: game.hostToken };
    game.joinUrl = `${baseUrl(socket)}/join?pin=${pin}`;
    game.qr = await QRCode.toDataURL(game.joinUrl, { margin: 1, width: 360, color: { dark: '#0b2e33', light: '#ffffff' } });
    r({ ok: true, pin, hostToken: game.hostToken, joinUrl: game.joinUrl, qr: game.qr, opts: game.opts, title: game.title, total: game.questions.length, look: game.look, langs: [game.sourceLang, ...Object.keys(game.variants)], aiOn: ai.status().enabled });
    game.emitLobby();
  });

  socket.on('host:rejoin', (data, ack) => {
    const r = reply(ack);
    const g = games.get(String(data?.pin || ''));
    if (!g || g.hostToken !== data.hostToken) return r({ error: 'notFound' });
    socket.join(g.hostRoom);
    socket.data = { role: 'host', pin: g.pin, hostToken: g.hostToken };
    r({ ok: true, pin: g.pin, joinUrl: g.joinUrl, qr: g.qr, opts: g.opts, title: g.title, total: g.questions.length, look: g.look });
    g.resendHost();
  });

  const hostAction = (name, fn) => {
    socket.on(name, (data, ack) => {
      const r = reply(ack);
      const g = hostGame();
      if (!g) return r({ error: 'notHost' });
      r(fn(g, data || {}) || { ok: true });
    });
  };
  hostAction('host:start', (g) => g.start());
  hostAction('host:next', (g) => g.next());
  hostAction('host:kick', (g, d) => g.kick(String(d.playerId)));
  hostAction('host:lock', (g, d) => g.setLocked(d.locked));
  hostAction('host:autoplay', (g, d) => g.setAutoplay(d.on, d.delay));
  hostAction('host:end', (g) => g.end());
  hostAction('host:extend', (g, d) => g.extendExam(d.minutes));
  hostAction('host:close', (g) => {
    g.destroy();
    games.delete(g.pin);
  });

  // ----- o'yinchi -----
  socket.on('player:join', (data, ack) => {
    const r = reply(ack);
    const now = Date.now();
    while (joinTries.length && now - joinTries[0] > 60000) joinTries.shift();
    if (joinTries.length >= 15) return r({ error: 'tooMany' });
    joinTries.push(now);
    const g = games.get(String(data?.pin || ''));
    if (!g) return r({ error: 'noGame' });
    const res = g.join(socket.id, data.name, data.avatar, data.lang, data.team);
    if (res.error) return r(res);
    socket.join(g.room);
    socket.data = { role: 'player', pin: g.pin, playerId: res.player.id };
    r({ ok: true, token: res.player.token, ...g.joinInfo(res.player) });
    if (g.phase === 'lobby') socket.emit('phase', { phase: 'lobby' });
  });

  socket.on('player:rejoin', (data, ack) => {
    const r = reply(ack);
    const g = games.get(String(data?.pin || ''));
    if (!g) return r({ error: 'noGame' });
    const res = g.rejoin(socket.id, String(data.token || ''));
    if (res.error) return r(res);
    const p = res.player;
    socket.join(g.room);
    socket.data = { role: 'player', pin: g.pin, playerId: p.id };
    r({ ok: true, ...g.joinInfo(p) });
    socket.emit('phase', g.resumePayload(p));
  });

  socket.on('player:team', (data, ack) => {
    const r = reply(ack);
    const g = playerGame();
    if (!g) return r({ error: 'noGame' });
    r(g.setTeam(socket.data.playerId, data?.team));
  });

  socket.on('player:answer', (data, ack) => {
    const r = reply(ack);
    const g = playerGame();
    if (!g) return r({ error: 'noGame' });
    r(g.answer(socket.data.playerId, Number(data?.index), data?.answer));
  });

  socket.on('player:card', (data, ack) => {
    const r = reply(ack);
    const g = playerGame();
    if (!g) return r({ error: 'noGame' });
    r(g.useCard(socket.data.playerId, Number(data?.index), String(data?.card || '')));
  });

  socket.on('player:chest', (data, ack) => {
    const r = reply(ack);
    const g = playerGame();
    if (!g) return r({ error: 'noGame' });
    r(g.openChest(socket.data.playerId));
  });

  socket.on('player:chestTarget', (data, ack) => {
    const r = reply(ack);
    const g = playerGame();
    if (!g) return r({ error: 'noGame' });
    r(g.chestTarget(socket.data.playerId, data && data.targetId));
  });

  // Seyf buzar: o'yinchi amallari
  const cryptoAction = (event, fn) => socket.on(event, (data, ack) => {
    const r = reply(ack);
    const g = playerGame();
    if (!g) return r({ error: 'noGame' });
    r(fn(g, data || {}));
  });
  cryptoAction('crypto:password', (g, d) => g.cryptoPassword(socket.data.playerId, d.i));
  cryptoAction('crypto:answer', (g, d) => g.cryptoAnswer(socket.data.playerId, d.answer));
  cryptoAction('crypto:next', (g) => g.cryptoNext(socket.data.playerId));
  cryptoAction('crypto:pick', (g, d) => g.cryptoPick(socket.data.playerId, d.box));
  cryptoAction('crypto:guess', (g, d) => g.cryptoGuess(socket.data.playerId, d.i));

  socket.on('player:away', (data, ack) => {
    const r = reply(ack);
    const g = playerGame();
    if (!g) return r({ error: 'noGame' });
    r(g.reportAway(socket.data.playerId, Number(data?.index), data?.kind));
  });

  socket.on('player:examAnswer', (data, ack) => {
    const r = reply(ack);
    const g = playerGame();
    if (!g) return r({ error: 'noGame' });
    r(g.examAnswer(socket.data.playerId, Number(data?.index), data?.answer === undefined ? null : data.answer));
  });

  socket.on('player:examSubmit', (data, ack) => {
    const r = reply(ack);
    const g = playerGame();
    if (!g) return r({ error: 'noGame' });
    r(g.examSubmit(socket.data.playerId));
  });

  socket.on('player:next', (data, ack) => {
    const r = reply(ack);
    const g = playerGame();
    if (!g) return r({ error: 'noGame' });
    r(g.selfNext(socket.data.playerId));
  });

  socket.on('player:leave', (data) => {
    const g = playerGame();
    if (g) g.kick(socket.data.playerId);
    else if (data && data.pin && data.token) {
      // Qayta kirgan o'quvchi "Qaytadan boshlash"ni tanladi — eski o'yinchini o'chiramiz
      const g2 = games.get(String(data.pin));
      const p = g2 && g2.playerByToken(String(data.token));
      if (p) g2.kick(p.id);
    }
    socket.data = {};
  });

  socket.on('disconnect', () => {
    const g = playerGame();
    if (g) g.disconnect(socket.data.playerId);
  });
});

// Eski o'yinlarni tozalash
setInterval(() => {
  const now = Date.now();
  for (const [pin, g] of games) {
    const idle = now - g.lastActivity;
    if (idle > 4 * 3600e3 || (g.phase === 'podium' && idle > 3600e3)) {
      g.destroy();
      games.delete(pin);
    }
  }
}, 10 * 60e3).unref();

if (require.main === module) {
  store.init().then(() => server.listen(PORT, () => {
    const lan = `http://${lanIP()}:${PORT}`;
    console.log('\n  Bilimdon ishga tushdi!');
    console.log(`  Shu kompyuterda:   http://localhost:${PORT}`);
    console.log(`  Telefonlar uchun:  ${PUBLIC_URL || lan}/join  (bir xil Wi-Fi tarmog'ida)\n`);
  })).catch((e) => {
    console.error("Viktorinalarni yuklab bo'lmadi:", e.message);
    process.exit(1);
  });
}

module.exports = { app, server, io, games, store };
