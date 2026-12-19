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
    assert.strictEqual(calls[0].want, 20);
    assert.ok(calls.slice(1).every((c) => c.avoid));
  } finally {
    ai._setMock(null);
    if (prev === undefined) delete process.env.AI_PROVIDER; else process.env.AI_PROVIDER = prev;
  }
});

test("AI limitiga (429) urilsa kutib qayta so'raydi; yetmasa 'partial' qaytaradi", async () => {
  const prev = process.env.AI_PROVIDER;
  process.env.AI_PROVIDER = 'mock';
  const mk = (from, k) => Array.from({ length: k }, (_, i) => ({ type: 'quiz', text: 'S' + (from + i), options: ['a', 'b'], correct: [0], time: 20 }));
  try {
    let c = 0;
    ai._setMock(() => {
      c++;
      if (c === 1) return JSON.stringify({ title: 'T', questions: mk(0, 12) });
      if (c === 2) throw Object.assign(new Error('gemini 429'), { status: 429, retryAfter: 1 });
      return JSON.stringify({ questions: mk(100, 3) });
    });
    const r = await ai.generateQuiz({ topic: 'x', count: 15 });
    assert.strictEqual(r.questions.length, 15);
    assert.strictEqual(r.partial, undefined);
    ai._setMock(() => {
      throw Object.assign(new Error('gemini 429'), { status: 429, retryAfter: 1 });
    });
    c = 0;
    ai._setMock(() => (++c === 1 ? JSON.stringify({ title: 'T', questions: mk(0, 12) }) : (() => { throw Object.assign(new Error('gemini 429'), { status: 429 }); })()));
    const r2 = await ai.generateQuiz({ topic: 'x', count: 15 });
    assert.deepStrictEqual(r2.partial, { got: 12, want: 15 });
  } finally {
    ai._setMock(null);
    if (prev === undefined) delete process.env.AI_PROVIDER; else process.env.AI_PROVIDER = prev;
  }
});

test("tarjima: limitda kutadi, bir til xato bo'lsa ikkinchisi saqlanadi, qayta urinishda faqat yetishmagani so'raladi", async () => {
  const prev = process.env.AI_PROVIDER;
  process.env.AI_PROVIDER = 'mock';
  const quiz = { id: 'tq1', lang: 'uz', title: 'T', questions: [{ type: 'quiz', text: 'Savol', options: ['a', 'b'], correct: [0], time: 20 }] };
  const asked = [];
  let ruFail = true;
  let hit429 = false;
  ai._setMock((kind) => {
    asked.push(kind);
    if (kind === 'translate:ru' && !hit429) { hit429 = true; throw Object.assign(new Error('gemini 429'), { status: 429, retryAfter: 1 }); }
    if (kind === 'translate:en' && ruFail) throw new Error('buzuq');
    return JSON.stringify({ title: kind, questions: [{ i: 0, text: kind, options: ['x', 'y'] }] });
  });
  try {
    const tr1 = await ai.ensureTranslations(quiz, null);
    assert.strictEqual(tr1.status, 'error');
    assert.ok(tr1.langs.ru && !tr1.langs.en);
    assert.strictEqual(asked.filter((k) => k === 'translate:ru').length, 2); // 429 dan keyin qayta
    ruFail = false;
    asked.length = 0;
    const tr2 = await ai.ensureTranslations(quiz, null);
    assert.strictEqual(tr2.status, 'ready');
    assert.deepStrictEqual(asked, ['translate:en']);
  } finally {
    ai._setMock(null);
    if (prev === undefined) delete process.env.AI_PROVIDER; else process.env.AI_PROVIDER = prev;
  }
});

test("kunlik kvota (429, RetryInfo yo'q) tugasa: darhol to'xtaydi, aiQuota kodi, bekorga kutmaydi", async () => {
  const prev = process.env.AI_PROVIDER;
  process.env.AI_PROVIDER = 'mock';
  let calls = 0;
  ai._setMock(() => { calls++; throw Object.assign(new Error('gemini 429 quota'), { status: 429, quotaDaily: true }); });
  try {
    const e = await ai.generateQuiz({ topic: 'x', count: 10 }).then(() => null, (err) => err);
    assert.strictEqual(e.code, 'aiQuota');
    assert.strictEqual(calls, 1, 'kunlik kvotada faqat bitta urinish bo\'lishi kerak');
    // tarjima ham xuddi shunday: reason=quota
    calls = 0;
    const q = { id: 'q9', lang: 'uz', title: 'T', questions: [{ type: 'quiz', text: 'A', options: ['a', 'b'], correct: [0], time: 20 }] };
    const tr = await ai.ensureTranslations(q, null);
    assert.strictEqual(tr.status, 'error');
    assert.strictEqual(tr.reason, 'quota');
    assert.strictEqual(calls, 2, 'ikki til uchun bittadan urinish (kutishsiz)');
  } finally {
    ai._setMock(null);
    if (prev === undefined) delete process.env.AI_PROVIDER; else process.env.AI_PROVIDER = prev;
  }
});

test("bir nechta kalit: 1-kalit kunlik limitga yetsa 2-kalitga o'tadi va uni cooldownga qo'yadi", async () => {
  const saved = { p: process.env.AI_PROVIDER, k1: process.env.GEMINI_API_KEY, k2: process.env.GEMINI_API_KEY_2, m: process.env.GEMINI_MODEL };
  delete process.env.AI_PROVIDER;
  process.env.GEMINI_API_KEY = 'AQ.keyONE___aaaa';
  process.env.GEMINI_API_KEY_2 = 'AQ.keyTWO___bbbb';
  process.env.GEMINI_MODEL = 'gemini-flash-latest';
  ai._clearCooldown();
  assert.deepStrictEqual(ai.geminiKeys(), ['AQ.keyONE___aaaa', 'AQ.keyTWO___bbbb']);
  const realFetch = global.fetch;
  const used = [];
  global.fetch = async (url, opts) => {
    const key = opts.headers['x-goog-api-key'];
    used.push(key);
    if (key === 'AQ.keyONE___aaaa') {
      return { ok: false, status: 429, json: async () => ({ error: { message: 'quota', details: [{ '@type': 'type.googleapis.com/google.rpc.QuotaFailure', violations: [{ quotaId: 'GenerateRequestsPerDayPerProject' }] }] } }) };
    }
    return { ok: true, status: 200, json: async () => ({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: '{"ok":true}' }] } }] }) };
  };
  try {
    const out = await ai.callGemini('sys', 'usr', undefined);
    assert.strictEqual(out, '{"ok":true}');
    assert.deepStrictEqual(used, ['AQ.keyONE___aaaa', 'AQ.keyTWO___bbbb']);
    // 1-kalit cooldownda — keyingi chaqiruvda faqat 2-kalit ishlatiladi
    used.length = 0;
    const out2 = await ai.callGemini('sys', 'usr', undefined);
    assert.strictEqual(out2, '{"ok":true}');
    assert.deepStrictEqual(used, ['AQ.keyTWO___bbbb']);
  } finally {
    global.fetch = realFetch;
    ai._clearCooldown();
    for (const [k, v] of [['AI_PROVIDER', saved.p], ['GEMINI_API_KEY', saved.k1], ['GEMINI_API_KEY_2', saved.k2], ['GEMINI_MODEL', saved.m]]) {
      if (v === undefined) delete process.env[k]; else process.env[k] = v;
    }
  }
});

test("AI: faqat tanlangan savol turlari qaytadi (model boshqa tur yuborsa ham)", async () => {
  const prev = process.env.AI_PROVIDER;
  process.env.AI_PROVIDER = 'mock';
  let n = 0;
  let prompt = '';
  ai._setMock((kind, user) => {
    if (kind === 'generate') prompt = user;
    const want = Number(user.match(/Number of questions: (\d+)/)[1]);
    const qs = [];
    for (let k = 0; k < want; k++) {
      qs.push({ type: 'quiz', text: 'Test ' + (++n), options: ['a', 'b', 'c'], correct: [0], time: 20 });
      qs.push({ type: 'truefalse', text: 'Fikr ' + n, correct: true, time: 20 });
    }
    return JSON.stringify({ title: 'T', questions: qs });
  });
  try {
    const r = await ai.generateQuiz({ topic: 'x', count: 8, types: ['quiz'] });
    assert.strictEqual(r.questions.length, 8);
    assert.ok(r.questions.every((q) => q.type === 'quiz'));
    assert.match(prompt, /ONLY "quiz"/);
  } finally {
    ai._setMock(null);
    if (prev === undefined) delete process.env.AI_PROVIDER; else process.env.AI_PROVIDER = prev;
  }
});

test("takror savollar: so'zlari o'zgartirilgan bir xil savol ham ushlanadi, boshqa savollar o'tadi", () => {
  const Q = (text, extra = {}) => ({ type: 'quiz', text, options: ['Son suyagi', 'Tizza qopqog\'i', 'Katta boldir', 'Kichik boldir'], correct: [0], ...extra });
  assert.ok(ai._sameFact(Q("Odam tanasidagi eng uzun suyak qaysi?"), Q("Odam tanasidagi eng uzun suyak qaysi hisoblanadi?")));
  assert.ok(ai._sameFact(Q("Tanadagi eng uzun suyak qaysi?"), Q("Eng uzun suyak nomini toping")), 'bir xil javob + o\'xshash matn');
  assert.ok(!ai._sameFact(Q("Son suyagining boshi qaysi bo'g'imni hosil qiladi?", { correct: [1] }), Q("Tanadagi eng uzun suyak qaysi?")));
  assert.ok(!ai._sameFact({ type: 'truefalse', text: "Yurak to'rt kamerali", correct: true }, { type: 'truefalse', text: "O'pka arteriyasi venoz qon olib boradi", correct: true }));
});

test("parallel tuzish: avval reja olinadi, har bo'lak o'z nuqtalarini oladi, fan chegarasi aytiladi, takrorlar tushadi", async () => {
  const prev = process.env.AI_PROVIDER;
  process.env.AI_PROVIDER = 'mock';
  process.env.AI_MOCK_PARALLEL = '1';
  const calls = [];
  let n = 0;
  ai._setMock((kind, user) => {
    calls.push({ kind, user });
    if (kind === 'plan') return JSON.stringify({ discipline: 'anatomiya', points: Array.from({ length: 12 }, (_, i) => `Nuqta ${i + 1}: yurak qismi ${i + 1}`) });
    const want = Number(user.match(/Number of questions: (\d+)/)[1]);
    const qs = Array.from({ length: want }, () => ({ type: 'quiz', text: `Yurakning ${++n}-qismi nimadan iborat ${'abcdefghijklmnopqrstuvwxyz'[n]}${n}x?`, options: ['a' + n, 'b' + n], correct: [0], time: 20 }));
    qs.push({ type: 'quiz', text: qs[0].text.replace('?', ' hisoblanadi?'), options: ['a', 'b'], correct: [0], time: 20 }); // so'zi o'zgargan takror
    return JSON.stringify({ title: 'Yurak', questions: qs });
  });
  try {
    const r = await ai.generateQuiz({ topic: 'Yurak anatomiyasi', count: 12, lang: 'uz' });
    assert.strictEqual(r.questions.length, 12);
    assert.strictEqual(calls[0].kind, 'plan');
    assert.match(calls[0].user, /exactly 12 focus points/);
    const gens = calls.filter((c) => c.kind === 'generate');
    assert.strictEqual(gens.length, 2);
    assert.match(gens[0].user, /1\. Nuqta 1:/);
    assert.match(gens[1].user, /1\. Nuqta 7:/, "ikkinchi bo'lak o'zining nuqtalarini oladi");
    assert.doesNotMatch(gens[0].user, /fibres|ground substance/, 'gistologiya misollari yo\'q');
    const sys = await new Promise((res) => { ai._setMock((k, u) => { res(u); return '{}'; }); ai.generateQuiz({ topic: 'x', count: 1 }).catch(() => {}); });
    assert.ok(sys);
  } finally {
    ai._setMock(null);
    delete process.env.AI_MOCK_PARALLEL;
    if (prev === undefined) delete process.env.AI_PROVIDER; else process.env.AI_PROVIDER = prev;
  }
});

test("tekshiruv: model belgilagan takror/xato savollar olib tashlanib, o'rniga yangilari tuziladi", async () => {
  const prev = process.env.AI_PROVIDER;
  process.env.AI_PROVIDER = 'mock';
  const kinds = [];
  let n = 0;
  ai._setMock((kind, user) => {
    kinds.push(kind);
    if (kind === "review") return JSON.stringify({ items: [{ i: 0, fact: "a", correct: true, inScope: true, dupOf: null }, { i: 1, fact: "d", correct: true, inScope: true, dupOf: null }, { i: 3, fact: "e", correct: true, inScope: true }, { i: 2, fact: "b", correct: true, inScope: true, dupOf: 0 }, { i: 5, fact: "c", correct: false, inScope: true, dupOf: null }, { i: 99, correct: false }] });
    const want = Number(user.match(/Number of questions: (\d+)/)[1]);
    if (kinds.filter((k) => k === 'generate').length === 2) assert.match(user, /Savol raqam 3 /, "olib tashlangan savol qayta so'ralmaydi");
    return JSON.stringify({ title: 'T', questions: Array.from({ length: want }, () => ({ type: 'quiz', text: `Savol raqam ${++n} haqida`, options: ['x' + n, 'y' + n], correct: [0], time: 20 })) });
  });
  try {
    const r = await ai.generateQuiz({ topic: 'Yurak', count: 8, lang: 'uz' });
    assert.deepStrictEqual(kinds, ['generate', 'review', 'generate']);
    assert.strictEqual(r.questions.length, 8);
    const texts = r.questions.map((q) => q.text);
    assert.ok(!texts.includes('Savol raqam 3 haqida') && !texts.includes('Savol raqam 6 haqida'));
    assert.ok(texts.includes('Savol raqam 9 haqida') && texts.includes('Savol raqam 10 haqida'));
    assert.deepStrictEqual(r.review, { checked: 8, replaced: 2, why: { dup: 1, wrong: 1 } });
  } finally {
    ai._setMock(null);
    if (prev === undefined) delete process.env.AI_PROVIDER; else process.env.AI_PROVIDER = prev;
  }
});

test("sifat: 'Aniq' tanlansa so'rovlar kuchli rejimda ketadi, standart — tez", async () => {
  const prev = process.env.AI_PROVIDER;
  process.env.AI_PROVIDER = 'mock';
  const seen = [];
  ai._setMock((kind, user, quality) => {
    seen.push(`${kind}:${quality || 'fast'}`);
    if (kind === 'review') return JSON.stringify({ items: [] });
    const want = Number(user.match(/Number of questions: (\d+)/)[1]);
    return JSON.stringify({ title: 'T', questions: Array.from({ length: want }, (_, i) => ({ type: 'quiz', text: `Sifat savoli ${seen.length}-${i} haqida`, options: ['x' + i, 'y' + i], correct: [0], time: 20 })) });
  });
  try {
    await ai.generateQuiz({ topic: 'Yurak', count: 5, quality: 'accurate' });
    assert.deepStrictEqual(seen, ['generate:accurate', 'review:fast']);
    seen.length = 0;
    await ai.generateQuiz({ topic: 'Yurak', count: 5, quality: 'zo\'r' });
    assert.deepStrictEqual(seen, ['generate:fast', 'review:fast']);
  } finally {
    ai._setMock(null);
    if (prev === undefined) delete process.env.AI_PROVIDER; else process.env.AI_PROVIDER = prev;
  }
});

test("hazil gaplar: har darajada kamida 6 variant, bir xil gap xalta tugamaguncha takrorlanmaydi", () => {
  const store = {};
  global.window = {};
  global.sessionStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };
  delete require.cache[require.resolve('../public/js/quips.js')];
  require('../public/js/quips.js');
  const Q = global.window.QUIPS;
  for (const l of ['uz', 'ru', 'en']) {
    const d = Q._data[l].spicy;
    for (const row of [...d.wrong, ...d.right]) assert.ok(row.length >= 6, `${l}: ${row[0]}`);
  }
  const seen = new Set();
  for (let i = 0; i < 8; i++) seen.add(Q.wrong('spicy', 3));
  assert.strictEqual(seen.size, 8, '3-xatoning 8 ta varianti ketma-ket takrorlanmay chiqadi');
  assert.ok([...seen].some((x) => /Kalla/.test(x)));
  assert.ok(Q._data.uz.spicy.wrong[3].some((x) => /Miyya bormi, miyya/.test(x)));
  delete global.window; delete global.sessionStorage;
});

test("memlar: har holat uchun kamida 3 ta, rasmlari bor, yumshoq rejimda salbiy mem chiqmaydi", () => {
  const fs = require('fs');
  global.window = { I18N: { lang: 'uz' }, ART: { icon: (s) => `<img src="${s}">` } };
  const store = {};
  global.sessionStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };
  for (const f of ['quips.js', 'memes.js']) { delete require.cache[require.resolve('../public/js/' + f)]; require('../public/js/' + f); }
  const { MEMES } = global.window;
  const have = new Set(fs.readdirSync(__dirname + '/../public/img/3d').map((f) => f.replace('.webp', '')));
  const kinds = {};
  for (const m of MEMES._data) {
    for (const p of m.p) { assert.ok(have.has(p.i), 'rasm yo\'q: ' + p.i); for (const l of ['uz', 'ru', 'en']) assert.ok(p.t[l], `${p.i} ${l}`); }
    for (const k of m.k) kinds[k] = (kinds[k] || 0) + 1;
  }
  for (const k of ['wrong', 'right', 'streak', 'comeback', 'classAll', 'classGood', 'classMid', 'classWeak', 'classBad', 'classNone', 'solo']) assert.ok(kinds[k] >= 2, k + ': ' + kinds[k]);
  assert.strictEqual(MEMES.pick('wrong', 'soft'), null);
  assert.strictEqual(MEMES.pick('right', 'off'), null);
  assert.match(MEMES.pick('solo', 'spicy', { name: '<Aziz>' }), /&lt;Aziz&gt;/, 'ism xavfsiz chiqadi');
  const seen = new Set();
  for (let i = 0; i < 10; i++) seen.add(MEMES.pick('right', 'spicy'));
  assert.strictEqual(seen.size, 10, "to'g'ri javob memlari takrorlanmay chiqadi");
  delete global.window; delete global.sessionStorage;
});
