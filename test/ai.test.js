'use strict';
const test = require('node:test');
const assert = require('node:assert');
const ai = require('../lib/ai');

test("AI javobidan JSON ajratib olish (```json bloklari, ortiqcha matn)", () => {
  assert.deepStrictEqual(ai.parseJson('Mana:\n```json\n{"a":1}\n```'), { a: 1 });
  assert.deepStrictEqual(ai.parseJson('{"b":[1,2]}'), { b: [1, 2] });
  assert.throws(() => ai.parseJson('javob yo\'q'));
});

test("tarjimani tozalash: variantlar soni saqlanadi, bo'sh joylar asl matn bilan to'ldiriladi", () => {
  const quiz = { title: 'T', questions: [{ type: 'quiz', text: 'Savol', options: ['a', 'b', 'c'] }, { type: 'type', text: 'S2', accepted: ['5'] }] };
  const src = ai.extract(quiz);
  const out = ai.cleanTranslation(src, { title: 'Т', questions: [{ i: 0, text: 'Вопрос', options: ['А', ''] }, { i: 1, text: 'В2', accepted: ['пять'] }] });
  assert.deepStrictEqual(out.questions[0].options, ['А', 'b', 'c']);
  assert.deepStrictEqual(out.questions[1].accepted, ['пять', '5']);
  assert.strictEqual(out.questions[0].text, 'Вопрос');
});

test("kontent xeshi: matn o'zgarsa tarjima eskiradi, vaqt o'zgarsa yo'q", () => {
  const q = { lang: 'uz', title: 'T', questions: [{ type: 'quiz', text: 'A', options: ['x', 'y'], time: 20 }] };
  const h1 = ai.contentHash(q);
  q.questions[0].time = 30;
  assert.strictEqual(ai.contentHash(q), h1);
  q.questions[0].text = 'B';
  assert.notStrictEqual(ai.contentHash(q), h1);
});

test("katta test bo'laklab tuziladi, uzilgan javob qutqariladi, takrorlar olib tashlanadi", async () => {
  const prev = process.env.AI_PROVIDER;
  process.env.AI_PROVIDER = 'mock';
  const calls = [];
  let n = 0;
  ai._setMock((kind, user) => {
    const want = Number(user.match(/Number of questions: (\d+)/)[1]);
    calls.push({ want, avoid: /already exist/.test(user) });
    const qs = [];
    for (let k = 0; k < want; k++) qs.push({ type: 'quiz', text: 'Savol ' + (++n), options: ['a', 'b', 'c'], correct: [k % 3], time: 20 });
    if (calls.length === 2) qs.push({ type: 'quiz', text: 'Savol 1', options: ['a', 'b'], correct: [0], time: 20 }); // takror
    const s = JSON.stringify({ title: 'Mushaklar', questions: qs });
    return calls.length === 1 ? s.slice(0, s.length - 40) : s; // birinchi javob uzilib qolgan
  });
  try {
    const r = await ai.generateQuiz({ topic: 'Son mushaklari', count: 20, lang: 'uz' });
    assert.strictEqual(r.title, 'Mushaklar');
    assert.strictEqual(r.questions.length, 20);
    assert.strictEqual(new Set(r.questions.map((q) => q.text)).size, 20);
    assert.strictEqual(calls[0].want, 12);
    assert.ok(calls.slice(1).every((c) => c.avoid));
  } finally {
    ai._setMock(null);
    if (prev === undefined) delete process.env.AI_PROVIDER; else process.env.AI_PROVIDER = prev;
  }
});
