'use strict';
const test = require('node:test');
const assert = require('node:assert');
const CSV = require('../public/js/csv.js');

test('parse: qo\'shtirnoq, ichki vergul, CRLF', () => {
  const rows = CSV.parse('a,b,"c,d"\r\n1,"ol ""x""",3\n');
  assert.deepStrictEqual(rows[0], ['a', 'b', 'c,d']);
  assert.deepStrictEqual(rows[1], ['1', 'ol "x"', '3']);
});

test('parse: nuqta-vergul ajratgichни aniqlaydi', () => {
  const rows = CSV.parse('a;b;c\n1;2;3');
  assert.deepStrictEqual(rows[1], ['1', '2', '3']);
});

test('rowsToQuestions: sarlavhani o\'tkazadi, bitta/ko\'p to\'g\'ri, ixtiyoriy javoblar', () => {
  const csv = CSV.template(); // sarlavha + 3 namuna
  const rows = CSV.parse(csv);
  const { questions, errors } = CSV.rowsToQuestions(rows);
  assert.strictEqual(errors.length, 0);
  assert.strictEqual(questions.length, 3);
  // 1-savol: to'g'ri = 1 (index 0), 4 ta javob
  assert.deepStrictEqual(questions[0].correct, [0]);
  assert.strictEqual(questions[0].options.length, 4);
  assert.strictEqual(questions[0].multi, false);
  // 2-savol: faqat 2 ta javob (ixtiyoriylar bo'sh), to'g'ri = 2 (index 1)
  assert.strictEqual(questions[1].options.length, 2);
  assert.deepStrictEqual(questions[1].correct, [1]);
  // 3-savol: ko'p to'g'ri 1,3 -> [0,2], multi true
  assert.deepStrictEqual(questions[2].correct, [0, 2]);
  assert.strictEqual(questions[2].multi, true);
  assert.ok(questions.every((q) => q.type === 'quiz' && q.time >= 5 && q.time <= 300));
});

test('rowsToQuestions: xato qatorlar belgilanadi, to\'g\'rilari qoladi', () => {
  const rows = [
    ['#', 'Savol', 'J1', 'J2', 'J3', 'J4', 'Vaqt', "To'g'ri"], // sarlavha
    ['1', 'Yaxshi savol', 'a', 'b', '', '', '20', '1'], // ok
    ['2', '', 'a', 'b', '', '', '20', '1'], // matn yo'q
    ['3', 'Bitta javob', 'a', '', '', '', '20', '1'], // kam javob
    ['4', 'Diapazon tashqari', 'a', 'b', '', '', '20', '9'], // noto'g'ri indeks
    ['5', "To'g'ri yo'q", 'a', 'b', '', '', '20', ''], // to'g'ri yo'q
  ];
  const { questions, errors } = CSV.rowsToQuestions(rows);
  assert.strictEqual(questions.length, 1);
  assert.strictEqual(questions[0].text, 'Yaxshi savol');
  assert.deepStrictEqual(errors.map((e) => e.msg).sort(), ['badCorrect', 'fewAnswers', 'noCorrect', 'noText']);
});

test('rowsToQuestions: vaqt chegaralanadi va standart qiymat', () => {
  const rows = [['1', 'A', 'x', 'y', '', '', '999', '1'], ['2', 'B', 'x', 'y', '', '', 'abc', '2']];
  const { questions } = CSV.rowsToQuestions(rows, { defaultTime: 25 });
  assert.strictEqual(questions.length, 2);
  assert.strictEqual(questions[0].time, 300); // 999 -> 300
  assert.strictEqual(questions[1].time, 25); // noto'g'ri -> standart
});

test('toCsv: vergul va qo\'shtirnoqni to\'g\'ri qochiradi', () => {
  const out = CSV.toCsv([['a,b', 'c"d', 'e']]);
  assert.strictEqual(out, '"a,b","c""d",e');
});
