'use strict';
const crypto = require('crypto');
const { TYPES, SCORED } = require('./scoring');

const MAX_IMG = 3_000_000; // data URL uzunligi (~2.2 MB rasm)
const MAX_QUESTIONS = 100;

const str = (v, max) => String(v ?? '').slice(0, max);
const int = (v, min, max, def) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def;
};
const num = (v, def) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : def;
};
const clamp01 = (v) => Math.min(1, Math.max(0, num(v, 0.5)));

function img(v) {
  v = String(v || '');
  if (v.length > MAX_IMG) return '';
  // Rasm faqat <img> ichida ko'rsatiladi, shuning uchun SVG ichidagi skriptlar ishlamaydi
  return /^data:image\/(png|jpe?g|gif|webp|svg\+xml);base64,[A-Za-z0-9+/=]+$/.test(v) ? v : '';
}

function list(v, maxItems, maxLen) {
  return (Array.isArray(v) ? v : []).slice(0, maxItems).map((x) => str(x, maxLen));
}

function sanitizeQuestion(raw) {
  raw = raw && typeof raw === 'object' ? raw : {};
  const type = TYPES.includes(raw.type) ? raw.type : 'quiz';
  const q = {
    type,
    text: str(raw.text, 300),
    image: img(raw.image),
    time: type === 'slide' ? 0 : int(raw.time, 5, 240, 20),
    points: SCORED.has(type) ? ([0, 1, 2].includes(Number(raw.points)) ? Number(raw.points) : 1) : 0,
  };
  switch (type) {
    case 'quiz':
    case 'poll': {
      const opts = list(raw.options, 6, 120);
      while (opts.length < 2) opts.push('');
      q.options = opts;
      if (type === 'quiz') {
        q.multi = !!raw.multi;
        const c = Array.isArray(raw.correct) ? raw.correct : [];
        q.correct = [...new Set(c.map(Number).filter((i) => Number.isInteger(i) && i >= 0 && i < opts.length))];
      }
      break;
    }
    case 'truefalse':
      q.correct = raw.correct === true || raw.correct === 'true';
      break;
    case 'type':
      q.accepted = list(raw.accepted, 10, 40).map((s) => s.trim()).filter(Boolean);
      break;
    case 'puzzle': {
      const items = list(raw.items, 6, 80);
      while (items.length < 2) items.push('');
      q.items = items;
      break;
    }
    case 'slider': {
      let min = num(raw.min, 0);
      let max = num(raw.max, 100);
      if (min > max) [min, max] = [max, min];
      if (min === max) max = min + 1;
      q.min = min;
      q.max = max;
      const step = num(raw.step, 1);
      q.step = step > 0 ? step : 1;
      q.correct = Math.min(max, Math.max(min, num(raw.correct, min)));
      q.tolerance = Math.max(0, num(raw.tolerance, 0));
      break;
    }
    case 'pin':
      q.target = { x: clamp01(raw.target?.x), y: clamp01(raw.target?.y) };
      q.radius = Math.min(0.5, Math.max(0.01, num(raw.radius, 0.08)));
      q.aspect = Math.min(10, Math.max(0.1, num(raw.aspect, 1.5)));
      break;
    case 'scale':
      q.low = str(raw.low, 40);
      q.high = str(raw.high, 40);
      q.steps = int(raw.steps, 3, 10, 5);
      break;
    default:
      break;
  }
  return q;
}

function newId() {
  return crypto.randomBytes(6).toString('hex');
}

function sanitizeQuiz(raw) {
  raw = raw && typeof raw === 'object' ? raw : {};
  const now = new Date().toISOString();
  return {
    id: typeof raw.id === 'string' && /^[a-f0-9]{12}$/.test(raw.id) ? raw.id : newId(),
    title: str(raw.title, 100).trim() || 'Nomsiz viktorina',
    description: str(raw.description, 500),
    cover: img(raw.cover),
    theme: ['default', 'newyear', 'space', 'navruz', 'winter', 'ornament', 'sea'].includes(raw.theme) ? raw.theme : 'default',
    lang: ['uz', 'ru', 'en'].includes(raw.lang) ? raw.lang : 'uz',
    public: !!raw.public,
    bgImage: img(raw.bgImage),
    logo: img(raw.logo),
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt.slice(0, 40) : now,
    updatedAt: now,
    questions: (Array.isArray(raw.questions) ? raw.questions : []).slice(0, MAX_QUESTIONS).map(sanitizeQuestion),
  };
}

// O'yinni boshlashdan oldin tekshiruv. Har bir muammo: { index, code }
function problems(quiz) {
  const out = [];
  if (!quiz || !Array.isArray(quiz.questions) || !quiz.questions.length) {
    out.push({ index: -1, code: 'noQuestions' });
    return out;
  }
  quiz.questions.forEach((q, index) => {
    const add = (code) => out.push({ index, code });
    if (!q.text.trim() && q.type !== 'pin') add('noText');
    switch (q.type) {
      case 'quiz': {
        const filled = q.options.map((o, i) => (o.trim() ? i : -1)).filter((i) => i >= 0);
        if (filled.length < 2) add('fewOptions');
        if (!q.correct.some((i) => filled.includes(i))) add('noCorrect');
        break;
      }
      case 'poll':
        if (q.options.filter((o) => o.trim()).length < 2) add('fewOptions');
        break;
      case 'type':
        if (!q.accepted.length) add('noAccepted');
        break;
      case 'puzzle':
        if (q.items.filter((o) => o.trim()).length < 2) add('fewItems');
        break;
      case 'pin':
        if (!q.image) add('noImage');
        if (!q.text.trim()) add('noText');
        break;
      default:
        break;
    }
  });
  return out;
}

module.exports = { sanitizeQuiz, sanitizeQuestion, problems, newId };
