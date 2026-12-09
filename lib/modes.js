'use strict';
// O'yin rejimlari va shartlari uchun sof funksiyalar (testlash oson bo'lishi uchun alohida)
const crypto = require('crypto');
const SILK = require('../public/js/silkmap.js');

const MODES = ['classic', 'accuracy', 'team', 'self', 'race', 'survival', 'boss', 'map', 'gold', 'crypto', 'exam'];
const TEAM_MODES = new Set(['team', 'map']);
const THEMES = ['default', 'space', 'navruz', 'winter', 'ornament', 'sea'];
const MUSIC = ['calm', 'energy', 'oriental', 'off'];
const CARDS = ['double', 'fifty', 'bolt', 'shield'];
const MAX_CARDS = 3;
const LIVES = 3;
const AVATARS = 32;
const AVATAR_COLORS = 8;

const rnd = () => crypto.randomInt(1_000_000) / 1_000_000;
const pick = (arr) => arr[crypto.randomInt(arr.length)];

const AUTO_DELAYS = [5, 8, 10, 15];
function normalizeOptions(o) {
  o = o && typeof o === 'object' ? o : {};
  const mode = MODES.includes(o.mode) ? o.mode : 'classic';
  const live = mode !== 'self' && mode !== 'exam';
  const num = (v, lo, hi, def) => { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : def; };
  // Imtihon: umumiy vaqt (daqiqa), har o'quvchiga nechta savol (0 = hammasi), baholash chegaralari (%)
  const g = o.examGrades && typeof o.examGrades === 'object' ? o.examGrades : {};
  let pass = num(g.pass, 1, 100, 56); let good = num(g.good, 1, 100, 70); let excellent = num(g.excellent, 1, 100, 90);
  if (!(pass < good && good < excellent)) { pass = 56; good = 70; excellent = 90; }
  return {
    examMinutes: Math.round(num(o.examMinutes, 1, 240, 10)),
    examCount: Math.round(num(o.examCount, 0, 500, 0)),
    examGrades: { pass, good, excellent },
    examReview: !!o.examReview,
    mode,
    teams: Math.min(6, Math.max(2, Math.round(Number(o.teams)) || 2)),
    showOnDevices: o.showOnDevices !== false,
    shuffle: mode === 'exam' ? true : !!o.shuffle,
    streak: o.streak !== false,
    lateJoin: o.lateJoin !== false,
    theme: THEMES.includes(o.theme) ? o.theme : 'default',
    music: MUSIC.includes(o.music) ? o.music : 'calm',
    powerups: live && !!o.powerups,
    chests: live && !!o.chests,
    guard: ['off', 'warn', 'block'].includes(o.guard) ? o.guard : 'block',
    autoplay: live && !!o.autoplay,
    autoDelay: AUTO_DELAYS.includes(Number(o.autoDelay)) ? Number(o.autoDelay) : 8,
  };
}

function normalizeAvatar(a) {
  const ai = Math.round(Number(a && a.a));
  const ci = Math.round(Number(a && a.c));
  return {
    a: Number.isInteger(ai) && ai >= 0 && ai < AVATARS ? ai : crypto.randomInt(AVATARS),
    c: Number.isInteger(ci) && ci >= 0 && ci < AVATAR_COLORS ? ci : crypto.randomInt(AVATAR_COLORS),
  };
}

// ---------- imtihon bahosi ----------
// pct: 0..100. Chegaralar: pass (qoniqarli), good (yaxshi), excellent (a'lo)
function examGrade(pct, g) {
  if (pct >= g.excellent) return 'excellent';
  if (pct >= g.good) return 'good';
  if (pct >= g.pass) return 'satisfactory';
  return 'fail';
}

// ---------- bonus kartalar ----------
const randomCard = () => pick(CARDS);

// 50/50: ikkita noto'g'ri variantni yashirish mumkinmi va qaysilari
function fiftyHide(q) {
  if (q.type !== 'quiz' || q.multi) return null;
  const wrong = q.options.map((_, i) => i).filter((i) => !q.correct.includes(i));
  if (wrong.length < 2) return null;
  const a = pick(wrong);
  const b = pick(wrong.filter((x) => x !== a));
  return [a, b];
}

// ---------- omon qolish ----------
// alive: [{id, ok, shield}] — tirik o'yinchilarning shu savoldagi natijasi.
// Hamma xato qilsa, hech kim jon yo'qotmaydi. Qaytaradi: jon yo'qotganlar id ro'yxati
function survivalLosers(alive) {
  if (!alive.length) return [];
  const wrong = alive.filter((p) => !p.ok);
  if (wrong.length === alive.length) return [];
  return wrong.filter((p) => !p.shield).map((p) => p.id);
}

// ---------- ajdarho ----------
function bossHp(players, questions) {
  const weight = questions.filter((q) => ['quiz', 'truefalse', 'type', 'puzzle', 'slider', 'pin'].includes(q.type)).reduce((s, q) => s + (q.points || 0), 0);
  return Math.max(2000, Math.round(Math.max(1, players) * Math.max(1, weight) * 600));
}

// ---------- jamoa xaritasi ----------
function initialOwners(teams) {
  const owners = {};
  SILK.CITIES.forEach((c) => { owners[c.id] = null; });
  SILK.HOMES.slice(0, teams).forEach((id, t) => { owners[id] = t; });
  return owners;
}

// Har bir jamoa uchun egallash soni: a'zolarning to'g'ri javob ulushi × 3 (0..3)
function mapClaims(teamStats) {
  return teamStats
    .map((s) => ({ team: s.team, n: s.members ? Math.round((3 * s.correct) / s.members) : 0, score: s.score || 0 }))
    .sort((a, b) => b.n - a.n || b.score - a.score);
}

// Navbat bilan: avval bo'sh qo'shni shahar, bo'lmasa raqibning (uyidan boshqa) qo'shni shahri
function mapRound(owners, claims, teams, random = rnd) {
  const homes = SILK.HOMES.slice(0, teams);
  const left = claims.map((c) => ({ ...c }));
  const events = [];
  let progress = true;
  while (progress) {
    progress = false;
    for (const c of left) {
      if (c.n <= 0) continue;
      const near = new Set();
      Object.keys(owners).filter((id) => owners[id] === c.team).forEach((id) => SILK.ADJ[id].forEach((n) => near.add(n)));
      let cand = [...near].filter((id) => owners[id] === null);
      if (!cand.length) cand = [...near].filter((id) => owners[id] !== null && owners[id] !== c.team && !homes.includes(id));
      if (!cand.length) { c.n = 0; continue; }
      const city = cand[Math.floor(random() * cand.length)];
      events.push({ team: c.team, city, from: owners[city] });
      owners[city] = c.team;
      c.n--;
      progress = true;
    }
  }
  return events;
}

function cityCounts(owners, teams) {
  const counts = Array.from({ length: teams }, (_, t) => ({ team: t, cities: 0 }));
  Object.values(owners).forEach((t) => { if (t !== null && counts[t]) counts[t].cities++; });
  return counts;
}

// ---------- sirli sandiq ----------
function chestOutcome(mode, { powerups, random = rnd } = {}) {
  const table = [['coins300', 30], ['coins600', 14], ['card', 18], ['steal', 12], ['swap', 8], ['empty', 18]];
  if (mode === 'survival') table.push(['life', 15]);
  const teamish = TEAM_MODES.has(mode) || mode === 'boss';
  const total = table.reduce((s, [, w]) => s + w, 0);
  let r = random() * total;
  let out = 'empty';
  for (const [k, w] of table) { if ((r -= w) < 0) { out = k; break; } }
  if (teamish && (out === 'steal' || out === 'swap')) out = 'coins300';
  if (out === 'card' && !powerups) out = 'coins300';
  return out;
}

// ---------- Gold Quest ----------
// Har to'g'ri javobdan keyin 3 sandiqdan biri. Natija tasodifiy.
// coins: oltin qo'shadi; mult: joriy oltinni ko'paytiradi; take: nishondan % oladi;
// swap: nishon bilan almashadi; lose: ajdaho oltinni kamaytiradi; empty: hech narsa.
function goldOutcome({ random = rnd } = {}) {
  const table = [
    ['g150', 22], ['g300', 20], ['g500', 9],
    ['x2', 10], ['x3', 5],
    ['take10', 10], ['take25', 7], ['swap', 6],
    ['lose', 5], ['nothing', 6],
  ];
  const total = table.reduce((s, [, w]) => s + w, 0);
  let r = random() * total;
  for (const [k, w] of table) { if ((r -= w) < 0) return k; }
  return 'nothing';
}

// ---------- Crypto Hack ----------
// Hujumda parolni 4 variantdan topish kerak. To'g'ri topsa 25% o'g'irlaydi.
const HACK_STEAL_PCT = 25;
const HACK_OPTIONS = 4;

// Parol variantlari: bittasi to'g'ri (indeks tasodifiy)
function hackPasswords(rand = crypto.randomInt) {
  const pool = ['A1B2', 'X9K4', 'Q7F3', 'M5P8', 'Z2C6', 'R4T1', 'J8N0', 'W3H7', 'L6D9', 'B0V5'];
  const picked = [];
  const used = new Set();
  while (picked.length < HACK_OPTIONS) {
    const c = pool[rand(pool.length)];
    if (!used.has(c)) { used.add(c); picked.push(c); }
  }
  return { options: picked, correct: rand(picked.length) };
}

module.exports = {
  examGrade,
  AUTO_DELAYS,
  MODES, TEAM_MODES, THEMES, MUSIC, CARDS, MAX_CARDS, LIVES,
  HACK_STEAL_PCT, HACK_OPTIONS,
  normalizeOptions, normalizeAvatar, randomCard, fiftyHide, survivalLosers, bossHp,
  initialOwners, mapClaims, mapRound, cityCounts, chestOutcome, goldOutcome, hackPasswords,
};
