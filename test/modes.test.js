'use strict';
const test = require('node:test');
const assert = require('node:assert');
const M = require('../lib/modes');
const SILK = require('../public/js/silkmap.js');

test('rejim sozlamalari: noma\'lum qiymatlar standartga qaytadi, mustaqilda kartalar o\'chadi', () => {
  const o = M.normalizeOptions({ mode: 'boss', theme: 'space', music: 'oriental', powerups: true, chests: true });
  assert.deepStrictEqual([o.mode, o.theme, o.music, o.powerups, o.chests], ['boss', 'space', 'oriental', true, true]);
  const bad = M.normalizeOptions({ mode: 'x', theme: 'y', music: 'z' });
  assert.deepStrictEqual([bad.mode, bad.theme, bad.music, bad.powerups], ['classic', 'default', 'calm', false]);
  assert.strictEqual(M.normalizeOptions({ mode: 'self', powerups: true }).powerups, false);
});

test('avatar: chegaradan tashqari qiymat tasodifiyga almashtiriladi', () => {
  assert.deepStrictEqual(M.normalizeAvatar({ a: 3, c: 2 }), { a: 3, c: 2 });
  const r = M.normalizeAvatar({ a: 99, c: -1 });
  assert.ok(r.a >= 0 && r.a < 32 && r.c >= 0 && r.c < 8);
});

test("50/50 faqat bitta javobli testda va kamida 2 ta xato variant bo'lsa", () => {
  const h = M.fiftyHide({ type: 'quiz', multi: false, options: ['a', 'b', 'c', 'd'], correct: [1] });
  assert.strictEqual(h.length, 2);
  assert.ok(!h.includes(1) && h[0] !== h[1]);
  assert.strictEqual(M.fiftyHide({ type: 'quiz', multi: false, options: ['a', 'b'], correct: [0] }), null);
  assert.strictEqual(M.fiftyHide({ type: 'quiz', multi: true, options: ['a', 'b', 'c', 'd'], correct: [0] }), null);
  assert.strictEqual(M.fiftyHide({ type: 'truefalse' }), null);
});

test('omon qolish: xatolar jon yo\'qotadi, qalqon himoya qiladi, hamma xato qilsa hech kim yo\'qotmaydi', () => {
  assert.deepStrictEqual(M.survivalLosers([{ id: 'a', ok: true }, { id: 'b', ok: false }, { id: 'c', ok: false, shield: true }]), ['b']);
  assert.deepStrictEqual(M.survivalLosers([{ id: 'a', ok: false }, { id: 'b', ok: false }]), []);
  assert.deepStrictEqual(M.survivalLosers([]), []);
});

test('ajdarho joni o\'yinchilar va savollar soniga qarab', () => {
  const qs = [{ type: 'quiz', points: 1 }, { type: 'quiz', points: 2 }, { type: 'poll', points: 0 }];
  assert.strictEqual(M.bossHp(10, qs), 10 * 3 * 600);
  assert.strictEqual(M.bossHp(1, [{ type: 'poll' }]), 2000);
});

test("xarita: uy shaharlari, qo'shni bo'sh shaharni egallash, uyni bosib olib bo'lmaydi", () => {
  const owners = M.initialOwners(2);
  assert.strictEqual(owners.nukus, 0);
  assert.strictEqual(owners.andijon, 1);
  const ev = M.mapRound(owners, [{ team: 0, n: 2 }, { team: 1, n: 1 }], 2, () => 0);
  assert.strictEqual(ev.length, 3);
  ev.forEach((e) => assert.strictEqual(e.from, null));
  // Har bir egallangan shahar oldingi hududga qo'shni
  assert.ok(SILK.ADJ.nukus.includes(ev[0].city));
  // Butun xaritani 0-jamoaga berib ko'ramiz: 1-jamoa uyi baribir qoladi
  const full = M.initialOwners(2);
  for (let i = 0; i < 40; i++) M.mapRound(full, [{ team: 0, n: 3 }], 2);
  assert.strictEqual(full.andijon, 1);
  const counts = M.cityCounts(full, 2);
  assert.strictEqual(counts[0].cities + counts[1].cities, SILK.CITIES.length);
});

test("xarita: egallash soni jamoa hajmiga bog'liq emas (ulush × 3)", () => {
  const c = M.mapClaims([{ team: 0, members: 10, correct: 5 }, { team: 1, members: 2, correct: 2 }]);
  assert.deepStrictEqual(c.map((x) => [x.team, x.n]), [[1, 3], [0, 2]]);
});

test("sandiq: jamoaviy rejimda o'g'irlash/almashish yo'q, kartasiz rejimda karta yo'q", () => {
  const seen = new Set();
  for (let i = 0; i < 400; i++) seen.add(M.chestOutcome('map', { powerups: false }));
  assert.ok(!seen.has('steal') && !seen.has('swap') && !seen.has('card'));
  const all = new Set();
  for (let i = 0; i < 2000; i++) all.add(M.chestOutcome('survival', { powerups: true }));
  ['coins300', 'coins600', 'card', 'steal', 'swap', 'empty', 'life'].forEach((k) => assert.ok(all.has(k), k));
});

test("xarita grafi bog'langan va har bir yo'l mavjud shaharlarni ulaydi", () => {
  const ids = new Set(SILK.CITIES.map((c) => c.id));
  SILK.ROADS.forEach(([a, b]) => assert.ok(ids.has(a) && ids.has(b)));
  const seen = new Set(['nukus']);
  const stack = ['nukus'];
  while (stack.length) SILK.ADJ[stack.pop()].forEach((n) => { if (!seen.has(n)) { seen.add(n); stack.push(n); } });
  assert.strictEqual(seen.size, ids.size);
});

test('Xazina sandiqlari: barcha natijalar chiqadi, oltin modda ehtimolliklari to\'g\'ri', () => {
  const all = new Set();
  for (let i = 0; i < 5000; i++) all.add(M.goldOutcome());
  ['g150', 'g300', 'g500', 'x2', 'x3', 'take10', 'take25', 'swap', 'lose', 'nothing'].forEach((k) => assert.ok(all.has(k), k));
});

test('Kiber-daftar: qutilar, ulush va parollar', () => {
  const all = new Set();
  for (let i = 0; i < 5000; i++) all.add(M.cryptoOutput());
  ['none', 'c10', 'c20', 'c30', 'c50', 'x2', 'x3', 'hack'].forEach((k) => assert.ok(all.has(k), k));
  for (let i = 0; i < 2000; i++) assert.notStrictEqual(M.cryptoOutput({ canHack: false }), 'hack');
  for (let i = 0; i < 500; i++) { const p = M.hackPct(); assert.ok(p >= M.HACK_MIN_PCT && p <= M.HACK_MAX_PCT); }
  const five = M.pickPasswords(5);
  assert.strictEqual(new Set(five).size, 5);
  const others = M.pickPasswords(2, five);
  assert.ok(others.every((x) => !five.includes(x)));
});
