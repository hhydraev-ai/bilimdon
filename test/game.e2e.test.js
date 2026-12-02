'use strict';
// To'liq o'yin: boshlovchi + 3 o'yinchi haqiqiy socket orqali, barcha savol turlari
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'bd-'));
process.env.READY_MS = '50';
const { io: Client } = require('socket.io-client');
const { server, io: ioServer, store } = require('../server');

let base;
test.before(async () => {
  await store.init();
  await new Promise((r) => server.listen(0, () => { base = `http://localhost:${server.address().port}`; r(); }));
});
const opened = [];
test.after(() => new Promise((r) => { opened.forEach((s) => s.close()); ioServer.close(); server.close(); store.close().finally(() => setTimeout(r, 50)); }));

// Har bir socket kelgan hodisalarni yozib boradi, shunda kech qo'yilgan tinglovchi ham ularni ko'radi
const client = () => {
  const s = Client(base, { transports: ['websocket'], forceNew: true });
  s.box = {};
  s.onAny((ev, d) => { (s.box[ev] = s.box[ev] || []).push(d); });
  opened.push(s);
  return s;
};
const call = (s, ev, data) => new Promise((r) => s.emit(ev, data, r));
const next = (s, ev, pred = () => true) => new Promise((resolve, reject) => {
  const take = () => {
    const arr = s.box[ev] || [];
    const i = arr.findIndex(pred);
    if (i < 0) return undefined;
    const d = arr[i];
    arr.splice(0, i + 1);
    return d;
  };
  const now = take();
  if (now !== undefined) return resolve(now);
  const tm = setTimeout(() => { s.offAny(fn); reject(new Error('timeout ' + ev)); }, 4000);
  function fn() { const d = take(); if (d !== undefined) { clearTimeout(tm); s.offAny(fn); resolve(d); } }
  s.onAny(fn);
});

async function sampleQuizId() {
  const list = await fetch(base + '/api/quizzes').then((r) => r.json());
  assert.ok(list.length >= 1);
  assert.strictEqual(list[0].problems, 0);
  return list[0].id;
}

// To'g'ri javobni savol ko'rinishidan topish uchun boshlovchidagi "reveal"dan foydalanmaymiz —
// namunaviy viktorina ma'lum, shuning uchun tur bo'yicha javob beramiz
function rightAnswer(q) {
  switch (q.type) {
    case 'quiz': return q.multi ? q.options.filter((o) => ['2', '7'].includes(o.text)).map((o) => o.id) : [q.options.find((o) => o.text === 'Toshkent').id];
    case 'truefalse': return true;
    case 'type': return 'Besh';
    case 'puzzle': return [0, 1, 2, 3];
    case 'slider': return 365;
    case 'pin': return { x: 0.75, y: 0.74 };
    case 'poll': return q.options[0].id;
    case 'wordcloud': return "zo'r";
    case 'scale': return 5;
    case 'open': return 'Tarix';
    default: return null;
  }
}
function wrongAnswer(q) {
  switch (q.type) {
    case 'quiz': return q.multi ? [q.options.find((o) => o.text === '4').id] : [q.options.find((o) => o.text === 'Xiva').id];
    case 'truefalse': return false;
    case 'type': return 'olti';
    case 'puzzle': return [3, 2, 1, 0];
    case 'slider': return 300;
    case 'pin': return { x: 0.1, y: 0.1 };
    case 'poll': return q.options[1].id;
    case 'wordcloud': return 'Zo‘r';
    case 'scale': return 3;
    case 'open': return 'Fizika';
    default: return null;
  }
}

test('klassik rejim: lobby → savollar → natija → reyting → podium', async () => {
  const quizId = await sampleQuizId();
  const host = client();
  const created = await call(host, 'host:create', { quizId, options: { mode: 'classic' } });
  assert.ok(created.ok, JSON.stringify(created));
  assert.match(created.pin, /^\d{6}$/);
  assert.match(created.qr, /^data:image\/png;base64,/);
  assert.ok(created.joinUrl.endsWith('/?pin=' + created.pin));

  // PIN tekshirish
  const info = await fetch(`${base}/api/game/${created.pin}`).then((r) => r.json());
  assert.deepStrictEqual([info.exists, info.error], [true, null]);

  const names = ['Ali', 'Vali', 'Gani'];
  const ps = names.map(() => client());
  for (let i = 0; i < ps.length; i++) {
    const r = await call(ps[i], 'player:join', { pin: created.pin, name: names[i] });
    assert.ok(r.ok, JSON.stringify(r));
  }
  // takroriy ism rad etiladi
  const dup = client();
  assert.strictEqual((await call(dup, 'player:join', { pin: created.pin, name: 'ali' })).error, 'nameTaken');
  assert.strictEqual((await call(dup, 'player:join', { pin: '000000', name: 'X' })).error, 'noGame');
  dup.close();

  // o'yinchi boshlovchi amalini bajara olmaydi
  assert.strictEqual((await call(ps[0], 'host:start')).error, 'notHost');

  const started = await call(host, 'host:start');
  assert.ok(started.ok);

  let questionsSeen = 0;
  for (;;) {
    const hp = await next(host, 'phase', (d) => ['question', 'podium'].includes(d.phase));
    if (hp.phase === 'podium') break;
    questionsSeen++;
    const q = hp.question;
    // Boshlovchiga to'g'ri javob hali yuborilmagan bo'lishi kerak
    assert.strictEqual(hp.question.correct, undefined);
    if (q.type === 'slide') {
      await call(host, 'host:next');
      continue;
    }
    // O'yinchilar savolni oladi
    const pq = await Promise.all(ps.map((p) => next(p, 'phase', (d) => d.phase === 'question' && d.index === hp.index)));
    assert.strictEqual(pq[0].question.correct, undefined, "o'yinchiga to'g'ri javob yuborilmasligi kerak");
    assert.strictEqual(pq[0].question.accepted, undefined);
    const resultsP = ps.map((p) => next(p, 'phase', (d) => d.phase === 'result' && d.index === hp.index));
    const hostResultP = next(host, 'phase', (d) => d.phase === 'result' && d.index === hp.index);
    // Ali — to'g'ri (birinchi), Vali — noto'g'ri, Gani — to'g'ri (keyinroq)
    assert.ok((await call(ps[0], 'player:answer', { index: hp.index, answer: rightAnswer(pq[0].question) })).ok, q.type);
    assert.strictEqual((await call(ps[0], 'player:answer', { index: hp.index, answer: rightAnswer(pq[0].question) })).error, 'already');
    assert.ok((await call(ps[1], 'player:answer', { index: hp.index, answer: wrongAnswer(pq[1].question) })).ok, q.type);
    await new Promise((r) => setTimeout(r, 120));
    assert.ok((await call(ps[2], 'player:answer', { index: hp.index, answer: rightAnswer(pq[2].question) })).ok, q.type);
    // hamma javob berdi → natija avtomatik
    const hr = await hostResultP;
    const results = await Promise.all(resultsP);
    assert.strictEqual(hr.stats.answered, 3, q.type);
    const scored = ['quiz', 'truefalse', 'type', 'puzzle', 'slider', 'pin'].includes(q.type);
    if (scored) {
      assert.strictEqual(hr.stats.correct, 2, q.type);
      assert.deepStrictEqual(results.map((r) => r.ok), [true, false, true], q.type);
      assert.ok(results[0].pts > results[2].pts, 'tezroq javob ko\'proq ball: ' + q.type);
      assert.strictEqual(results[1].pts, 0);
    } else {
      assert.ok(results.every((r) => r.pts === 0), q.type);
    }
    if (q.type === 'wordcloud') assert.deepStrictEqual([hr.stats.words.length, hr.stats.words[0].count], [1, 3], "zo'r va Zo‘r bitta so'z");
    if (q.type === 'poll') assert.deepStrictEqual(hr.stats.counts.slice(0, 2), [2, 1]);
    await call(host, 'host:next');
    if (!hr.last && scored) {
      const sb = await next(host, 'phase', (d) => d.phase === 'scoreboard');
      assert.strictEqual(sb.top[0].name, 'Ali');
      await call(host, 'host:next');
    }
  }
  assert.strictEqual(questionsSeen, 12);
  host.close();
  ps.forEach((p) => p.close());
});

test("podium ma'lumotlari va o'yinchi yakuniy o'rni", async () => {
  const quizId = await sampleQuizId();
  const host = client();
  const { pin } = await call(host, 'host:create', { quizId, options: { mode: 'accuracy' } });
  const a = client();
  const b = client();
  await call(a, 'player:join', { pin, name: 'A' });
  await call(b, 'player:join', { pin, name: 'B' });
  await call(host, 'host:start');
  // birinchi savol slayd — o'tamiz; ikkinchisiga A to'g'ri javob beradi
  await next(host, 'phase', (d) => d.phase === 'question' && d.question.type === 'slide');
  await call(host, 'host:next');
  const hq = await next(host, 'phase', (d) => d.phase === 'question');
  const pq = await next(a, 'phase', (d) => d.phase === 'question' && d.index === hq.index);
  const ar = next(a, 'phase', (d) => d.phase === 'result');
  await call(a, 'player:answer', { index: hq.index, answer: rightAnswer(pq.question) });
  await call(host, 'host:next'); // muddatidan oldin yopish
  const r = await ar;
  assert.strictEqual(r.pts, 1000, 'aniqlik rejimi: 1000 ball');
  const podiumA = next(a, 'phase', (d) => d.phase === 'podium');
  const podiumHost = next(host, 'phase', (d) => d.phase === 'podium');
  await call(host, 'host:end');
  const [pa, ph] = await Promise.all([podiumA, podiumHost]);
  assert.strictEqual(pa.rank, 1);
  assert.strictEqual(ph.top[0].name, 'A');
  assert.strictEqual(ph.summary.length, 12);
  assert.strictEqual(ph.all.length, 2);
  // tugagan o'yinga kirib bo'lmaydi
  const late = client();
  assert.strictEqual((await call(late, 'player:join', { pin, name: 'Late' })).error, 'ended');
  [host, a, b, late].forEach((s) => s.close());
});

test("jamoaviy rejim: jamoalarga teng taqsimlash va jamoa bali", async () => {
  const quizId = await sampleQuizId();
  const host = client();
  const { pin } = await call(host, 'host:create', { quizId, options: { mode: 'team', teams: 3 } });
  const ps = [client(), client(), client(), client(), client(), client()];
  const teams = [];
  for (let i = 0; i < ps.length; i++) teams.push((await call(ps[i], 'player:join', { pin, name: 'P' + i })).team);
  assert.deepStrictEqual(teams.slice().sort(), [0, 0, 1, 1, 2, 2]);
  await call(host, 'host:start');
  await next(host, 'phase', (d) => d.phase === 'question' && d.question.type === 'slide');
  await call(host, 'host:next');
  const hq = await next(host, 'phase', (d) => d.phase === 'question');
  await new Promise((r) => setTimeout(r, 30));
  await call(host, 'host:next'); // natija
  await next(host, 'phase', (d) => d.phase === 'result');
  await call(host, 'host:next');
  const sb = await next(host, 'phase', (d) => d.phase === 'scoreboard');
  assert.strictEqual(sb.teams.length, 3);
  assert.ok(hq);
  host.close();
  ps.forEach((p) => p.close());
});

test("mustaqil rejim: o'z tezligida, darhol to'g'ri javob, kech qo'shilish", async () => {
  const quizId = await sampleQuizId();
  const host = client();
  const { pin } = await call(host, 'host:create', { quizId, options: { mode: 'self' } });
  const a = client();
  await call(a, 'player:join', { pin, name: 'Solo' });
  const firstQ = next(a, 'phase', (d) => d.phase === 'question' && d.self);
  await call(host, 'host:start');
  let q = await firstQ;
  assert.strictEqual(q.question.type, 'slide');
  let gotQ = next(a, 'phase', (d) => d.phase === 'question' && d.index === 1);
  await call(a, 'player:next');
  q = await gotQ;
  const res = next(a, 'phase', (d) => d.phase === 'result' && d.self);
  await call(a, 'player:answer', { index: 1, answer: rightAnswer(q.question) });
  const r = await res;
  assert.ok(r.ok);
  assert.ok(Array.isArray(r.reveal.correct), "mustaqil rejimda to'g'ri javob ko'rsatiladi");
  // boshlovchi jarayonni ko'radi
  const prog = await next(host, 'phase', (d) => d.phase === 'running' && d.rows.some((x) => x.score > 0));
  assert.strictEqual(prog.rows[0].name, 'Solo');
  // kech qo'shilgan o'yinchi darhol birinchi savolni oladi
  const late = client();
  const lateQ = next(late, 'phase', (d) => d.phase === 'question' && d.index === 0);
  assert.ok((await call(late, 'player:join', { pin, name: 'Late' })).ok);
  await lateQ;
  // qolgan savollarni o'tkazib yuborib tugatish
  for (let i = 2; i <= 12; i++) {
    const nx = next(a, 'phase', (d) => (d.phase === 'question' && d.index === i) || d.phase === 'finished');
    await call(a, 'player:next');
    await nx;
  }
  const podium = next(host, 'phase', (d) => d.phase === 'podium');
  await call(host, 'host:end');
  const p = await podium;
  assert.strictEqual(p.mode, 'self');
  [host, a, late].forEach((s) => s.close());
});

test("qayta ulanish: o'yinchi va boshlovchi sahifani yangilasa davom etadi", async () => {
  const quizId = await sampleQuizId();
  const host = client();
  const c = await call(host, 'host:create', { quizId, options: {} });
  const p1 = client();
  const j = await call(p1, 'player:join', { pin: c.pin, name: 'Re' });
  p1.close();
  await new Promise((r) => setTimeout(r, 80));
  const p2 = client();
  const phaseP = next(p2, 'phase');
  const rj = await call(p2, 'player:rejoin', { pin: c.pin, token: j.token });
  assert.ok(rj.ok);
  assert.strictEqual(rj.name, 'Re');
  assert.strictEqual((await phaseP).phase, 'lobby');
  assert.strictEqual((await call(p2, 'player:rejoin', { pin: c.pin, token: 'nope' })).error, 'notFound');
  host.close();
  await new Promise((r) => setTimeout(r, 50));
  const host2 = client();
  const lobbyP = next(host2, 'lobby');
  const hr = await call(host2, 'host:rejoin', { pin: c.pin, hostToken: c.hostToken });
  assert.ok(hr.ok);
  assert.strictEqual((await lobbyP).players.length, 1);
  assert.strictEqual((await call(client(), 'host:rejoin', { pin: c.pin, hostToken: 'x' })).error, 'notFound');
  await call(host2, 'host:close');
  host2.close();
  p2.close();
});

test("REST: viktorina yaratish, tahrirlash, o'chirish", async () => {
  const j = (m, u, b) => fetch(base + u, { method: m, headers: { 'content-type': 'application/json' }, body: b && JSON.stringify(b) }).then((r) => r.json());
  const made = await j('POST', '/api/quizzes', { title: 'Test', questions: [{ type: 'truefalse', text: 'Ha?', correct: true }] });
  assert.match(made.id, /^[a-f0-9]{12}$/);
  assert.deepStrictEqual(made.problems, []);
  const upd = await j('PUT', '/api/quizzes/' + made.id, { title: 'Test 2', questions: [{ type: 'quiz', text: '', options: ['a'] }] });
  assert.strictEqual(upd.title, 'Test 2');
  assert.ok(upd.problems.length >= 2);
  const host = client();
  assert.strictEqual((await call(host, 'host:create', { quizId: made.id })).error, 'invalidQuiz');
  host.close();
  assert.ok((await j('DELETE', '/api/quizzes/' + made.id)).ok);
  assert.strictEqual((await fetch(base + '/api/quizzes/' + made.id)).status, 404);
});
