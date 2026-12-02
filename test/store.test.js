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
