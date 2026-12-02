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
