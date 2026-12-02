'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { isCorrect, scoreFor, normalizeText } = require('../lib/scoring');
const { sanitizeQuiz, problems } = require('../lib/quiz');
const { prepare, validAnswer, stats } = require('../lib/game');

test('matnni tozalash: tutuq belgilari va katta harflar', () => {
  assert.strictEqual(normalizeText("  O‘ZBEKISTON  "), "o'zbekiston");
  assert.strictEqual(normalizeText('Gʻalaba!'), "g'alaba");
  assert.strictEqual(normalizeText('Toshkent, shahar'), 'toshkent shahar');
});

test("to'g'ri javobni tekshirish — barcha ballik turlar", () => {
  assert.ok(isCorrect({ type: 'quiz', correct: [1], multi: false }, [1]));
  assert.ok(!isCorrect({ type: 'quiz', correct: [1], multi: false }, [0]));
  assert.ok(isCorrect({ type: 'quiz', correct: [0, 2], multi: true }, [2, 0]));
  assert.ok(!isCorrect({ type: 'quiz', correct: [0, 2], multi: true }, [0]));
  assert.ok(isCorrect({ type: 'truefalse', correct: false }, false));
  assert.ok(isCorrect({ type: 'type', accepted: ['5', 'besh'] }, ' BESH '));
  assert.ok(!isCorrect({ type: 'type', accepted: ['5'] }, '6'));
  assert.ok(isCorrect({ type: 'puzzle' }, [0, 1, 2]));
  assert.ok(!isCorrect({ type: 'puzzle' }, [1, 0, 2]));
  assert.ok(isCorrect({ type: 'slider', correct: 50, tolerance: 5 }, 54));
  assert.ok(!isCorrect({ type: 'slider', correct: 50, tolerance: 5 }, 56));
  const pin = { type: 'pin', target: { x: 0.5, y: 0.5 }, radius: 0.1, aspect: 2 };
  assert.ok(isCorrect(pin, { x: 0.55, y: 0.6 })); // dy=0.1/2=0.05 → masofa ≈0.07
  assert.ok(!isCorrect(pin, { x: 0.65, y: 0.5 }));
});

test('ball: tezlik, aniqlik, ikki baravar, ketma-ketlik bonusi', () => {
  const q = { type: 'quiz', time: 20, points: 1 };
  assert.strictEqual(scoreFor(q, true, 0, {}, 1), 1000);
  assert.strictEqual(scoreFor(q, true, 20000, {}, 1), 500);
  assert.strictEqual(scoreFor(q, true, 10000, {}, 1), 750);
  assert.strictEqual(scoreFor(q, false, 0, {}, 0), 0);
  assert.strictEqual(scoreFor({ ...q, points: 2 }, true, 0, {}, 1), 2000);
  assert.strictEqual(scoreFor({ ...q, points: 0 }, true, 0, {}, 1), 0);
  assert.strictEqual(scoreFor(q, true, 15000, { accuracy: true }, 4), 1000);
  assert.strictEqual(scoreFor(q, true, 0, {}, 3), 1200);
  assert.strictEqual(scoreFor(q, true, 0, { streakBonus: false }, 3), 1000);
  assert.strictEqual(scoreFor({ type: 'poll', time: 20, points: 1 }, true, 0, {}, 1), 0);
});

test('viktorinani tozalash va tekshirish', () => {
  const q = sanitizeQuiz({
    title: '  ', id: 'bad!',
    questions: [
      { type: 'quiz', text: 'A?', options: ['x', '', 'y'], correct: [5, 2, 2] },
      { type: 'nope', text: '' },
      { type: 'slider', text: 's', min: 10, max: 1, correct: 100 },
      { type: 'pin', text: 'p', image: 'javascript:alert(1)' },
    ],
  });
  assert.match(q.id, /^[a-f0-9]{12}$/);
  assert.strictEqual(q.title, 'Nomsiz viktorina');
  assert.deepStrictEqual(q.questions[0].correct, [2]);
  assert.strictEqual(q.questions[1].type, 'quiz');
  assert.deepStrictEqual([q.questions[2].min, q.questions[2].max, q.questions[2].correct], [1, 10, 10]);
  assert.strictEqual(q.questions[3].image, '');
  const codes = problems(q).map((p) => `${p.index}:${p.code}`);
  assert.ok(codes.includes('1:noText'));
  assert.ok(codes.includes('1:fewOptions'));
  assert.ok(codes.includes('3:noImage'));
  assert.ok(!codes.some((c) => c.startsWith('0:')));
});

test("tayyorlash: bo'sh variantlar olib tashlanadi, to'g'ri indeks saqlanadi", () => {
  const q = prepare({ type: 'quiz', text: 't', time: 20, points: 1, multi: false, options: ['a', '', 'c', ''], correct: [2] }, { shuffle: true });
  assert.deepStrictEqual(q.options, ['a', 'c']);
  assert.deepStrictEqual(q.correct, [1]);
  assert.deepStrictEqual([...q.order].sort(), [0, 1]);
  const p = prepare({ type: 'puzzle', text: 't', time: 20, points: 1, items: ['1', '2', '3', '4'] }, {});
  assert.notDeepStrictEqual(p.order, [0, 1, 2, 3]);
});

test('javob shaklini tekshirish', () => {
  const quiz = { type: 'quiz', options: ['a', 'b', 'c'], multi: false };
  assert.deepStrictEqual(validAnswer(quiz, 1), [1]);
  assert.strictEqual(validAnswer(quiz, [0, 1]), null);
  assert.strictEqual(validAnswer(quiz, [7]), null);
  assert.strictEqual(validAnswer({ type: 'puzzle', items: ['a', 'b'] }, [0, 0]), null);
  assert.strictEqual(validAnswer({ type: 'slider', min: 0, max: 10 }, 11), null);
  assert.strictEqual(validAnswer({ type: 'slider', min: 0, max: 10 }, '5'), null);
  assert.strictEqual(validAnswer({ type: 'type' }, '   '), null);
  assert.strictEqual(validAnswer({ type: 'wordcloud' }, 'a'.repeat(99)).length, 25);
  assert.deepStrictEqual(validAnswer({ type: 'pin' }, { x: 0.2, y: 1 }), { x: 0.2, y: 1 });
  assert.strictEqual(validAnswer({ type: 'pin' }, { x: 2, y: 0 }), null);
  assert.strictEqual(validAnswer({ type: 'scale', steps: 5 }, 6), null);
});

test("so'zlar buluti statistikasi bir xil so'zlarni birlashtiradi", () => {
  const s = stats({ type: 'wordcloud' }, [{ a: 'Zo‘r' }, { a: "zo'r" }, { a: 'yaxshi' }, { a: null }]);
  assert.strictEqual(s.answered, 3);
  assert.strictEqual(s.words[0].count, 2);
});
