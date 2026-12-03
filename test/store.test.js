'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'bd-store-'));
delete process.env.DATABASE_URL;
const store = require('../lib/store');

test.before(async () => { await store.init(); });
test.after(async () => { await store.close(); });

test('hisobot: saqlash / ro\'yxat / olish / o\'chirish, egalik tekshiruvi', async () => {
  const owner = 'owner-1';
  const r = await store.saveReport({ ownerId: owner, quizId: 'q1', title: 'Sinov', mode: 'classic', players: 2, accuracy: 50, data: { all: [{ name: 'A' }], summary: [{ type: 'quiz' }] } });
  assert.ok(r.id && r.at, 'id va sana beriladi');

  const list = store.listReports(owner);
  assert.strictEqual(list.length, 1);
  assert.strictEqual(list[0].title, 'Sinov');
  assert.strictEqual(list[0].data, undefined, "ro'yxatda og'ir data bo'lmaydi");

  const full = store.getReport(r.id);
  assert.ok(full.data.all && full.data.summary, "to'liq hisobotда data bor");

  assert.strictEqual(store.listReports('boshqa').length, 0, 'boshqa egaga ko\'rinmaydi');
  assert.strictEqual(await store.removeReport(r.id, 'boshqa'), false, 'boshqa ega o\'chira olmaydi');
  assert.strictEqual(await store.removeReport(r.id, owner), true);
  assert.strictEqual(store.listReports(owner).length, 0);
});

test('hisobot: eng yangi 60 tasi saqlanadi (eskilari o\'chadi)', async () => {
  const owner = 'owner-2';
  for (let i = 0; i < 65; i++) {
    await store.saveReport({ ownerId: owner, title: 'R' + i, mode: 'classic', players: 1, accuracy: 0, data: {}, at: new Date(Date.now() + i * 1000).toISOString() });
  }
  const list = store.listReports(owner);
  assert.strictEqual(list.length, 60);
  assert.strictEqual(list[0].title, 'R64', 'eng yangisi birinchi');
  assert.ok(!list.some((r) => r.title === 'R0'), 'eng eskisi o\'chgan');
});

const Q = (over) => ({ title: 'Test', questions: [{ type: 'quiz', text: 'S', time: 20, options: [{ text: 'A', correct: true }, { text: 'B' }] }], ...over });

async function saveQ(q, owner) {
  const s = require('../lib/quiz').sanitizeQuiz({ ...q, id: undefined });
  s.ownerId = owner;
  await store.save(s);
  return s.id;
}

test('listPublic: faqat ommaviy va to\'ldirilgan viktorinalar, egasiniki chiqarib tashlanadi', async () => {
  await saveQ(Q({ title: 'Ochiq', public: true }), 'u-a');
  await saveQ(Q({ title: 'Yopiq', public: false }), 'u-a');
  await saveQ(Q({ title: 'Ommaviy lekin bo\'sh', public: true, questions: [] }), 'u-a');
  await saveQ(Q({ title: 'Boshqa o\'qituvchi', public: true }), 'u-b');

  const forB = store.listPublic({ excludeOwner: 'u-b' });
  const titles = forB.map((x) => x.title);
  assert.ok(titles.includes('Ochiq'), 'ommaviy ko\'rinadi');
  assert.ok(!titles.includes('Yopiq'), 'yopiq ko\'rinmaydi');
  assert.ok(!titles.includes('Ommaviy lekin bo\'sh'), 'savolsiz viktorina ko\'rinmaydi');
  assert.ok(!titles.includes('Boshqa o\'qituvchi'), 'o\'z viktorinasi chiqarib tashlanadi');

  const found = store.listPublic({ excludeOwner: 'u-b', query: 'ochiq' });
  assert.ok(found.length >= 1 && found.every((x) => /ochiq/i.test(x.title + (x.description || ''))), 'qidiruv ishlaydi');
});

test('copyQuiz: ommaviy viktorinani yangi egaga nusxalaydi (yopiq, yangi id)', async () => {
  const quiz = require('../lib/quiz').sanitizeQuiz({ ...Q({ title: 'Manba', public: true }), id: undefined });
  quiz.ownerId = 'u-src';
  await store.save(quiz);

  const copy = await store.copyQuiz(quiz.id, 'u-dst', '');
  assert.ok(copy && copy.id && copy.id !== quiz.id, 'yangi id beriladi');
  assert.strictEqual(copy.ownerId, 'u-dst', 'yangi ega');
  assert.strictEqual(copy.public, false, 'nusxa yopiq bo\'ladi');
  assert.strictEqual(copy.questions.length, quiz.questions.length, 'savollar ko\'chadi');
  assert.ok(store.get(copy.id), 'nusxa saqlangan');
  assert.strictEqual(await store.copyQuiz('yoqid', 'u-dst', ''), null, 'mavjud bo\'lmagan id -> null');
});
