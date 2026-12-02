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

const PORT = Number(process.env.PORT) || 3000;
const ADMIN_KEY = process.env.ADMIN_PASSWORD || '';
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

// ---------- REST: viktorinalar ----------
const sameKey = (k) => {
  if (!ADMIN_KEY) return true;
  const a = Buffer.from(String(k || ''));
  const b = Buffer.from(ADMIN_KEY);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};
function admin(req, res, next) {
  if (sameKey(req.get('x-admin-key'))) return next();
  res.status(401).json({ error: 'auth' });
}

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
});

app.get('/api/config', (req, res) => res.json({ auth: !!ADMIN_KEY }));
app.get('/healthz', (req, res) => res.json({ ok: true, db: store.usesDb() }));
app.post('/api/auth', (req, res) => res.json({ ok: sameKey(req.body?.key) }));
app.get('/api/quizzes', admin, (req, res) => res.json(store.list().map(summary)));
app.get('/api/quizzes/:id', admin, (req, res) => {
  const q = store.get(req.params.id);
  if (!q) return res.status(404).json({ error: 'notFound' });
  res.json({ ...q, problems: problems(q) });
});
const safe = (fn) => (req, res) => Promise.resolve(fn(req, res)).catch((e) => {
  console.error('Saqlashda xato:', e.message);
  res.status(500).json({ error: 'saveFailed' });
});
app.post('/api/quizzes', admin, safe(async (req, res) => {
  const q = sanitizeQuiz({ ...req.body, id: undefined, createdAt: undefined });
  await store.save(q);
  res.json({ ...q, problems: problems(q) });
}));
app.put('/api/quizzes/:id', admin, safe(async (req, res) => {
  const old = store.get(req.params.id);
  if (!old) return res.status(404).json({ error: 'notFound' });
  const q = sanitizeQuiz({ ...req.body, id: old.id, createdAt: old.createdAt });
  await store.save(q);
  res.json({ ...q, problems: problems(q) });
}));
app.delete('/api/quizzes/:id', admin, safe(async (req, res) => res.json({ ok: await store.remove(req.params.id) })));

// PIN tekshirish (o'yinchi sahifasi uchun)
const games = new Map();
app.get('/api/game/:pin', (req, res) => {
  const g = games.get(String(req.params.pin));
  if (!g) return res.json({ exists: false });
  res.json({ exists: true, title: g.title, error: g.canJoin(), theme: g.opts.theme, mode: g.opts.mode });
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
    if (!sameKey(data.key)) return r({ error: 'auth' });
    const quiz = store.get(String(data.quizId || ''));
    if (!quiz) return r({ error: 'notFound' });
    if (problems(quiz).length) return r({ error: 'invalidQuiz' });
    const pin = newPin();
    const game = new Game({ pin, quiz, options: data.options, io });
    games.set(pin, game);
    socket.join(game.hostRoom);
    socket.data = { role: 'host', pin, hostToken: game.hostToken };
    game.joinUrl = `${baseUrl(socket)}/?pin=${pin}`;
    game.qr = await QRCode.toDataURL(game.joinUrl, { margin: 1, width: 360, color: { dark: '#0b2e33', light: '#ffffff' } });
    r({ ok: true, pin, hostToken: game.hostToken, joinUrl: game.joinUrl, qr: game.qr, opts: game.opts, title: game.title, total: game.questions.length, look: game.look });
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
  hostAction('host:end', (g) => g.end());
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
    const res = g.join(socket.id, data.name, data.avatar);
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
    socket.emit('phase', p.last || { phase: g.phase === 'lobby' ? 'lobby' : 'wait', score: p.score });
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

  socket.on('player:next', (data, ack) => {
    const r = reply(ack);
    const g = playerGame();
    if (!g) return r({ error: 'noGame' });
    r(g.selfNext(socket.data.playerId));
  });

  socket.on('player:leave', () => {
    const g = playerGame();
    if (g) g.kick(socket.data.playerId);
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
    console.log(`  Shu kompyuterda:   http://localhost:${PORT}/library`);
    console.log(`  Telefonlar uchun:  ${PUBLIC_URL || lan}  (bir xil Wi-Fi tarmog'ida)\n`);
    if (ADMIN_KEY) console.log('  Boshqaruv paroli yoqilgan (ADMIN_PASSWORD).\n');
  })).catch((e) => {
    console.error("Viktorinalarni yuklab bo'lmadi:", e.message);
    process.exit(1);
  });
}

module.exports = { app, server, io, games, store };
