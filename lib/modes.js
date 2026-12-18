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
  const live = mode !== 'self' && mode !== 'exam' && mode !== 'crypto';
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
    // Seyf buzar: tugash sharti (vaqt yoki kredit maqsadi), xato jarimasi, to'g'ri javobni ko'rsatish
    cryptoEnd: o.cryptoEnd === 'goal' ? 'goal' : 'time',
    cryptoMinutes: Math.round(num(o.cryptoMinutes, 1, 60, 7)),
    cryptoGoal: Math.round(num(o.cryptoGoal, 100, 1e7, 1000)),
    cryptoPenalty: [0, 3, 5, 7, 10].includes(Number(o.cryptoPenalty)) ? Number(o.cryptoPenalty) : 5,
    cryptoShowCorrect: o.cryptoShowCorrect !== false,
    mode,
    teams: Math.min(6, Math.max(2, Math.round(Number(o.teams)) || 2)),
    // Jamoa nomlari (bo'sh — standart nom) va o'quvchi jamoani o'zi tanlaydimi
    teamNames: teamNames(o.teamNames, Math.min(6, Math.max(2, Math.round(Number(o.teams)) || 2))),
    teamPick: o.teamPick === 'auto' ? 'auto' : 'choose',
    // Hazil gaplar: achchiq (standart), yumshoq yoki o'chirilgan
    humor: ['spicy', 'soft', 'off'].includes(o.humor) ? o.humor : 'spicy',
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

function teamNames(list, n) {
  const src = Array.isArray(list) ? list : [];
  return Array.from({ length: n }, (_, i) => String(src[i] ?? '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24));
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

// ---------- Xazina sandiqlari ----------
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

// ---------- Seyf buzar (o'z tezligida) ----------
// To'g'ri javobdan keyin 3 ta yopiq quti; o'yinchi bittasini ochadi.
// Kredit hech qachon boshqa yo'l bilan kamaymaydi — faqat buzib kirishda.
const CRYPTO_OUTPUTS = [
  ['none', 8], ['c10', 16], ['c20', 18], ['c30', 16], ['c50', 12],
  ['x2', 11], ['x3', 6], ['hack', 13],
];
function cryptoOutput({ canHack = true, random = rnd } = {}) {
  const table = CRYPTO_OUTPUTS.filter(([k]) => canHack || k !== 'hack');
  const total = table.reduce((s, [, w]) => s + w, 0);
  let r = random() * total;
  for (const [k, w] of table) { if ((r -= w) < 0) return k; }
  return 'c10';
}
// Buzib kirishda o'g'irlanadigan ulush (%): 20..40
const HACK_MIN_PCT = 20;
const HACK_MAX_PCT = 40;
function hackPct(rand = crypto.randomInt) { return rand(HACK_MIN_PCT, HACK_MAX_PCT + 1); }

// Parollar: boshida o'yinchiga 5 tasi taklif qilinadi; buzishda 3 ta variant (biri to'g'ri)
const PASSWORDS = [
  'QovunPalov99', 'Kungaboqar_7', 'MirzoUlugbek!', 'ChoyVaqti42', 'Bulut#Kitob', 'Tarvuz_Jon',
  'KosmikMushuk', 'Robot_Zaru', 'Non&Choy', 'OltinBurgut', 'LazerQalam', 'Shaftoli:)',
  'Muz_Qaymoq', 'G0lib_B0ladi', 'Kod-Ustasi', 'Sehrli_Daftar', 'Tez_Kaplan', 'QorOdam33',
  'Ajdar-777', 'Yulduz_Ovchi', 'Pixel_Bola', 'Matematik_Max', 'Quyosh*Nur', 'x_Ninja_x',
  'BananBoss', 'Mars_Sayyohi', 'Toshbaqa_Turbo', '404_Topilmadi', 'Pingvin.exe', 'Sir_Sandiq',
  'KiberBedana', 'Uchar_Gilam', 'Bodring>Kartoshka', 'Hazil_Mazil', 'ProfessorJo', 'Limon_Laser',
];
// Asosiy so'zga tasodifiy son qo'shiladi (QovunPalov99 → QovunPalov417), shuning uchun parollar deyarli takrorlanmaydi
function pickPasswords(n, exclude = [], rand = crypto.randomInt) {
  const bases = PASSWORDS.slice();
  const out = [];
  let guard = 0;
  while (out.length < n && guard++ < 500) {
    const base = bases.splice(rand(bases.length), 1)[0] || PASSWORDS[rand(PASSWORDS.length)];
    const pw = rand(3) === 0 ? base : base.replace(/\d+$/, '') + rand(10, 1000);
    if (!exclude.includes(pw) && !out.includes(pw)) out.push(pw);
  }
  return out;
}

module.exports = {
  examGrade,
  AUTO_DELAYS,
  MODES, TEAM_MODES, THEMES, MUSIC, CARDS, MAX_CARDS, LIVES,
  CRYPTO_OUTPUTS, HACK_MIN_PCT, HACK_MAX_PCT, PASSWORDS, cryptoOutput, hackPct, pickPasswords,
  normalizeOptions, normalizeAvatar, randomCard, fiftyHide, survivalLosers, bossHp,
  initialOwners, mapClaims, mapRound, cityCounts, chestOutcome, goldOutcome,
};
