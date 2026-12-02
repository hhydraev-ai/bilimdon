'use strict';
// Viktorinalarni saqlash.
// DATABASE_URL berilgan bo'lsa — PostgreSQL (masalan, tekin Neon); aks holda — data/quizzes.json fayli.
// Har ikki holatda ham ro'yxat xotirada turadi, yozish esa bazaga/faylga ham boradi.
const fs = require('fs');
const path = require('path');
const { sanitizeQuiz } = require('./quiz');
const { sampleQuiz } = require('./sample');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
const FILE = path.join(DATA_DIR, 'quizzes.json');
const DB_URL = process.env.DATABASE_URL || '';

let quizzes = new Map();
let pool = null;

function restore(raw) {
  const s = sanitizeQuiz(raw);
  s.updatedAt = raw.updatedAt || s.updatedAt;
  return s;
}

// ---------- fayl ----------
function readFile() {
  try {
    const raw = JSON.parse(fs.readFileSync(FILE, 'utf8'));
    return (Array.isArray(raw) ? raw : []).map(restore);
  } catch (e) {
    if (e.code !== 'ENOENT') console.error("quizzes.json o'qilmadi:", e.message);
    return null;
  }
}

function writeFile() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify([...quizzes.values()], null, 1));
  fs.renameSync(tmp, FILE);
}

// ---------- baza ----------
async function initDb() {
  const { Pool } = require('pg');
  pool = new Pool({ connectionString: DB_URL, max: 3, idleTimeoutMillis: 30000, connectionTimeoutMillis: 15000 });
  pool.on('error', (e) => console.error('Baza xatosi:', e.message));
  await pool.query(`create table if not exists bilimdon_quizzes (
    id text primary key,
    data jsonb not null,
    updated_at timestamptz not null default now()
  )`);
  const { rows } = await pool.query('select data from bilimdon_quizzes');
  return rows.map((r) => restore(r.data));
}

async function dbSave(q) {
  await pool.query(
    `insert into bilimdon_quizzes (id, data, updated_at) values ($1, $2, now())
     on conflict (id) do update set data = excluded.data, updated_at = now()`,
    [q.id, q],
  );
}

// ---------- umumiy ----------
let ready = null;
function init() {
  if (ready) return ready;
  ready = (async () => {
    let list;
    if (DB_URL) {
      list = await initDb();
      console.log(`  Viktorinalar bazada saqlanadi (${list.length} ta).`);
    } else {
      list = readFile();
    }
    quizzes = new Map((list || []).map((q) => [q.id, q]));
    if (!quizzes.size && (DB_URL || list === null)) {
      await save(sanitizeQuiz(sampleQuiz()));
    }
  })();
  return ready;
}

function list() {
  return [...quizzes.values()].sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
}

const get = (id) => quizzes.get(id) || null;

async function save(quiz) {
  quizzes.set(quiz.id, quiz);
  if (pool) await dbSave(quiz);
  else writeFile();
  return quiz;
}

async function remove(id) {
  const ok = quizzes.delete(id);
  if (!ok) return false;
  if (pool) await pool.query('delete from bilimdon_quizzes where id = $1', [id]);
  else writeFile();
  return true;
}

async function close() {
  if (pool) await pool.end();
}

module.exports = { init, list, get, save, remove, close, FILE, usesDb: () => !!DB_URL };
