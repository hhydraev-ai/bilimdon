'use strict';
// Saqlash: viktorinalar, o'qituvchilar va sessiya kaliti.
// DATABASE_URL berilgan bo'lsa — PostgreSQL (masalan, tekin Neon); aks holda — data/ papkasidagi JSON fayllar.
// Ro'yxatlar xotirada turadi, har bir yozuv bazaga/faylga ham yoziladi.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { sanitizeQuiz } = require('./quiz');
const { sampleQuiz } = require('./sample');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
const FILE = path.join(DATA_DIR, 'quizzes.json');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const REPORTS_FILE = path.join(DATA_DIR, 'reports.json');
const SECRET_FILE = path.join(DATA_DIR, 'secret');
const DB_URL = process.env.DATABASE_URL || '';
const MAX_REPORTS = 60; // har bir o'qituvchi uchun saqlanadigan eng ko'p hisobot

let quizzes = new Map();
let users = new Map(); // id -> { id, email, name, pass, createdAt }
let reports = new Map(); // id -> { id, ownerId, quizId, title, mode, at, players, accuracy, data }
let secret = null;
let pool = null;

function restore(raw) {
  const s = sanitizeQuiz(raw);
  s.updatedAt = raw.updatedAt || s.updatedAt;
  s.ownerId = typeof raw.ownerId === 'string' ? raw.ownerId : null;
  if (raw.translations && typeof raw.translations === 'object') s.translations = raw.translations;
  return s;
}

// ---------- fayl ----------
function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    if (e.code !== 'ENOENT') console.error(file + " o'qilmadi:", e.message);
    return null;
  }
}

function writeJson(file, data) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 1));
  fs.renameSync(tmp, file);
}

const writeQuizzes = () => writeJson(FILE, [...quizzes.values()]);
const writeUsers = () => writeJson(USERS_FILE, [...users.values()]);

// ---------- baza ----------
async function initDb() {
  const { Pool } = require('pg');
  pool = new Pool({ connectionString: DB_URL, max: 3, idleTimeoutMillis: 30000, connectionTimeoutMillis: 15000 });
  pool.on('error', (e) => console.error('Baza xatosi:', e.message));
  await pool.query(`create table if not exists bilimdon_quizzes (id text primary key, data jsonb not null, updated_at timestamptz not null default now())`);
  await pool.query(`create table if not exists bilimdon_users (id text primary key, email text unique not null, data jsonb not null, created_at timestamptz not null default now())`);
  await pool.query(`create table if not exists bilimdon_meta (key text primary key, value text not null)`);
  await pool.query(`create table if not exists bilimdon_reports (id text primary key, owner_id text not null, data jsonb not null, created_at timestamptz not null default now())`);
  await pool.query(`create index if not exists bilimdon_reports_owner on bilimdon_reports (owner_id, created_at desc)`);
  const q = await pool.query('select data from bilimdon_quizzes');
  const u = await pool.query('select data from bilimdon_users');
  const rp = await pool.query('select data from bilimdon_reports');
  let s = (await pool.query("select value from bilimdon_meta where key = 'secret'")).rows[0];
  if (!s) {
    const value = crypto.randomBytes(32).toString('hex');
    await pool.query("insert into bilimdon_meta (key, value) values ('secret', $1) on conflict (key) do nothing", [value]);
    s = (await pool.query("select value from bilimdon_meta where key = 'secret'")).rows[0];
  }
  return { qs: q.rows.map((r) => r.data), us: u.rows.map((r) => r.data), rps: rp.rows.map((r) => r.data), secret: s.value };
}

// ---------- ishga tushirish ----------
let ready = null;
function init() {
  if (ready) return ready;
  ready = (async () => {
    let qs;
    let us;
    let rps;
    if (DB_URL) {
      const r = await initDb();
      qs = r.qs;
      us = r.us;
      rps = r.rps;
      secret = r.secret;
      console.log(`  Bazada: ${qs.length} ta viktorina, ${us.length} ta o'qituvchi, ${rps.length} ta hisobot.`);
    } else {
      qs = readJson(FILE) || [];
      us = readJson(USERS_FILE) || [];
      rps = readJson(REPORTS_FILE) || [];
      try {
        secret = fs.readFileSync(SECRET_FILE, 'utf8').trim();
      } catch (e) {
        secret = crypto.randomBytes(32).toString('hex');
        fs.mkdirSync(DATA_DIR, { recursive: true });
        fs.writeFileSync(SECRET_FILE, secret, { mode: 0o600 });
      }
    }
    if (process.env.SESSION_SECRET) secret = process.env.SESSION_SECRET;
    quizzes = new Map(qs.map((q) => { const s = restore(q); return [s.id, s]; }));
    users = new Map(us.filter((x) => x && x.id && x.email).map((x) => [x.id, x]));
    reports = new Map((rps || []).filter((x) => x && x.id && x.ownerId).map((x) => [x.id, x]));
  })();
  return ready;
}

const getSecret = () => secret;

// ---------- viktorinalar ----------
function list(ownerId) {
  return [...quizzes.values()]
    .filter((q) => q.ownerId === ownerId)
    .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
}

const get = (id) => quizzes.get(id) || null;

// Ommaviy viktorinalar (boshqa o'qituvchilar topishi uchun)
function listPublic(opts) {
  opts = opts || {};
  const q = String(opts.query || '').trim().toLowerCase();
  return [...quizzes.values()]
    .filter((x) => x.public && Array.isArray(x.questions) && x.questions.length)
    .filter((x) => !opts.excludeOwner || x.ownerId !== opts.excludeOwner)
    .filter((x) => !q || (x.title + ' ' + (x.description || '')).toLowerCase().includes(q))
    .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))
    .slice(0, opts.limit || 120);
}

// Viktorinani nusxalash (boshqa o'qituvchi o'z kutubxonasiga oladi)
async function copyQuiz(id, ownerId, titleSuffix) {
  const src = quizzes.get(id);
  if (!src) return null;
  const copy = restore({ ...src, id: undefined, ownerId, public: false, translations: undefined, createdAt: undefined, updatedAt: undefined });
  copy.title = (src.title + (titleSuffix || '')).slice(0, 100);
  await save(copy);
  return copy;
}

async function save(quiz) {
  quizzes.set(quiz.id, quiz);
  if (pool) {
    await pool.query(
      `insert into bilimdon_quizzes (id, data, updated_at) values ($1, $2, now())
       on conflict (id) do update set data = excluded.data, updated_at = now()`,
      [quiz.id, quiz],
    );
  } else writeQuizzes();
  return quiz;
}

async function remove(id) {
  if (!quizzes.delete(id)) return false;
  if (pool) await pool.query('delete from bilimdon_quizzes where id = $1', [id]);
  else writeQuizzes();
  return true;
}

// ---------- o'qituvchilar ----------
const publicUser = (u) => (u ? { id: u.id, name: u.name, email: u.email, picture: u.picture || '', google: !!u.googleSub } : null);
const getUser = (id) => users.get(id) || null;
const findByEmail = (email) => {
  const e = String(email || '').trim().toLowerCase();
  for (const u of users.values()) if (u.email === e) return u;
  return null;
};

const findByGoogle = (sub) => {
  for (const u of users.values()) if (sub && u.googleSub === sub) return u;
  return null;
};

async function updateUser(u) {
  users.set(u.id, u);
  if (pool) await pool.query('update bilimdon_users set data = $2 where id = $1', [u.id, u]);
  else writeUsers();
  return u;
}

async function createUser({ name, email, pass, googleSub = null, picture = '' }) {
  const u = { id: crypto.randomBytes(8).toString('hex'), name, email: String(email).trim().toLowerCase(), pass, googleSub, picture, createdAt: new Date().toISOString() };
  const first = users.size === 0;
  if (pool) {
    try {
      await pool.query('insert into bilimdon_users (id, email, data) values ($1, $2, $3)', [u.id, u.email, u]);
    } catch (e) {
      if (e.code === '23505') return { error: 'emailTaken' };
      throw e;
    }
  }
  users.set(u.id, u);
  if (!pool) writeUsers();
  // Birinchi o'qituvchi egasiz (eski) viktorinalarni oladi; boshqalarga namunaviy viktorina beriladi
  const orphans = [...quizzes.values()].filter((q) => !q.ownerId);
  if (first && orphans.length) {
    for (const q of orphans) { q.ownerId = u.id; await save(q); }
  } else {
    const s = sanitizeQuiz(sampleQuiz());
    s.ownerId = u.id;
    await save(s);
  }
  return { user: u };
}

// ---------- o'yin hisobotlari ----------
const writeReports = () => writeJson(REPORTS_FILE, [...reports.values()]);
const reportBrief = (r) => ({ id: r.id, quizId: r.quizId, title: r.title, mode: r.mode, at: r.at, players: r.players, accuracy: r.accuracy });

function listReports(ownerId) {
  return [...reports.values()]
    .filter((r) => r.ownerId === ownerId)
    .sort((a, b) => String(b.at).localeCompare(String(a.at)))
    .map(reportBrief);
}

const getReport = (id) => reports.get(id) || null;

async function saveReport(rep) {
  const r = { ...rep, id: rep.id || crypto.randomBytes(8).toString('hex'), at: rep.at || new Date().toISOString() };
  reports.set(r.id, r);
  if (pool) {
    await pool.query(
      `insert into bilimdon_reports (id, owner_id, data, created_at) values ($1, $2, $3, now())
       on conflict (id) do update set data = excluded.data`,
      [r.id, r.ownerId, r],
    );
  } else writeReports();
  await pruneReports(r.ownerId);
  return r;
}

async function pruneReports(ownerId) {
  const own = [...reports.values()].filter((r) => r.ownerId === ownerId).sort((a, b) => String(b.at).localeCompare(String(a.at)));
  const extra = own.slice(MAX_REPORTS);
  for (const r of extra) await removeReport(r.id, ownerId);
}

async function removeReport(id, ownerId) {
  const r = reports.get(id);
  if (!r || (ownerId && r.ownerId !== ownerId)) return false;
  reports.delete(id);
  if (pool) await pool.query('delete from bilimdon_reports where id = $1', [id]);
  else writeReports();
  return true;
}

async function close() {
  if (pool) await pool.end();
}

module.exports = {
  init, getSecret, list, get, save, remove, close,
  getUser, findByEmail, findByGoogle, updateUser, createUser, publicUser, FILE, usesDb: () => !!DB_URL,
  listReports, getReport, saveReport, removeReport,
  listPublic, copyQuiz,
};
