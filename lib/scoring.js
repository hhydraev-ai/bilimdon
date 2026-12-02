'use strict';

// Savol turlari
const SCORED = new Set(['quiz', 'truefalse', 'type', 'puzzle', 'slider', 'pin']);
const UNSCORED = new Set(['poll', 'scale', 'wordcloud', 'open', 'slide']);
const TYPES = [...SCORED, ...UNSCORED];

// Matnni solishtirish uchun tozalash: katta-kichik harf, tutuq belgilari (o‘, g', ʻ), ortiqcha bo'shliqlar
function normalizeText(s) {
  return String(s ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[‘’ʻʼ`´]/g, "'")
    .replace(/[^\p{L}\p{N}' ]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Javob to'g'rimi? (a — tekshirilgan javob, q — tayyorlangan savol)
function isCorrect(q, a) {
  if (a === null || a === undefined) return false;
  switch (q.type) {
    case 'quiz': {
      const c = q.correct || [];
      if (!c.length) return false;
      if (q.multi) return a.length === c.length && a.every((x) => c.includes(x));
      return c.includes(a[0]);
    }
    case 'truefalse':
      return a === q.correct;
    case 'type': {
      const n = normalizeText(a);
      return !!n && (q.accepted || []).some((x) => normalizeText(x) === n);
    }
    case 'puzzle':
      return a.every((v, i) => v === i);
    case 'slider':
      return Math.abs(a - q.correct) <= q.tolerance + 1e-9;
    case 'pin': {
      // x — kenglik ulushi, y — balandlik ulushi; y ni kenglik birligiga o'tkazamiz
      const dx = a.x - q.target.x;
      const dy = (a.y - q.target.y) / q.aspect;
      return Math.hypot(dx, dy) <= q.radius;
    }
    default:
      return false;
  }
}

// Ball: tezlik rejimida 500..1000, aniqlik rejimida 1000; ×(0|1|2); ketma-ketlik bonusi
function scoreFor(q, ok, ms, { accuracy = false, streakBonus = true } = {}, streak = 0) {
  if (!ok || !SCORED.has(q.type) || !q.points) return 0;
  const limit = Math.max(1, q.time * 1000);
  const base = accuracy ? 1000 : Math.round(1000 * (1 - Math.min(Math.max(ms, 0) / limit, 1) / 2));
  const bonus = !accuracy && streakBonus ? Math.min(Math.max(streak - 1, 0), 5) * 100 : 0;
  return base * q.points + bonus;
}

module.exports = { SCORED, UNSCORED, TYPES, normalizeText, isCorrect, scoreFor };
