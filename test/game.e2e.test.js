'use strict';
// To'liq o'yin: boshlovchi + 3 o'yinchi haqiqiy socket orqali, barcha savol turlari
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'bd-'));
process.env.READY_MS = '50';
process.env.AUTO_SCALE = '0.02'; // autoplay: 5 s → 100 ms
process.env.AI_PROVIDER = 'mock';
process.env.GOOGLE_CLIENT_ID = 'test-client.apps.googleusercontent.com';
const { io: Client } = require('socket.io-client');
const { server, io: ioServer, store } = require('../server');

let base;
let COOKIE = '';
let OWNER = '';
async function register(email, name = 'Ustoz') {
  const r = await fetch(base + '/api/auth/register', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name, email, password: 'parol12345' }) });
  const c = (r.headers.get('set-cookie') || '').split(';')[0];
  return { status: r.status, body: await r.json(), cookie: c };
}
test.before(async () => {
  await store.init();
  await new Promise((r) => server.listen(0, () => { base = `http://localhost:${server.address().port}`; r(); }));
  const reg = await register('ustoz@example.com');
  COOKIE = reg.cookie;
  OWNER = reg.body.user.id;
});
const opened = [];
test.after(() => new Promise((r) => { opened.forEach((s) => s.close()); ioServer.close(); server.close(); store.close().finally(() => setTimeout(r, 50)); }));

// Har bir socket kelgan hodisalarni yozib boradi, shunda kech qo'yilgan tinglovchi ham ularni ko'radi
const client = () => {
  const s = Client(base, { transports: ['websocket'], forceNew: true, extraHeaders: { cookie: COOKIE } });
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
  const list = await fetch(base + '/api/quizzes', { headers: { cookie: COOKIE } }).then((r) => r.json());
  const sample = list.find((q) => q.title === 'Quizaru: namunaviy viktorina');
  assert.ok(sample);
  assert.strictEqual(sample.problems, 0);
  return sample.id;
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
  assert.ok(created.joinUrl.endsWith('/join?pin=' + created.pin));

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
  let podiumData;
  for (;;) {
    const hp = await next(host, 'phase', (d) => ['question', 'podium'].includes(d.phase));
    if (hp.phase === 'podium') { podiumData = hp; break; }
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

  // To'liq hisobot ma'lumoti: har savol taqsimoti + har o'quvchi javoblari
  assert.ok(Array.isArray(podiumData.summary));
  const sq = podiumData.summary.find((s) => s.type === 'quiz' && Array.isArray(s.options));
  assert.ok(sq, "hisobotда variantли savol bo'lishi kerak");
  assert.strictEqual(sq.counts.length, sq.options.length);
  assert.strictEqual(sq.answered, 3);
  assert.strictEqual(sq.correctCount, 2);
  assert.strictEqual(sq.correctPct, 67);
  assert.ok(sq.counts.reduce((a, b) => a + b, 0) >= 3, 'taqsimot sanoqlari');
  assert.ok(typeof sq.avgMs === 'number' && sq.avgMs > 0);
  assert.strictEqual(podiumData.all.length, 3);
  assert.ok(podiumData.all.every((p) => Array.isArray(p.answers) && p.answers.length === podiumData.summary.length));
  const ali = podiumData.all.find((p) => p.name === 'Ali');
  assert.ok(ali.answers.some((r) => r && r.ok && typeof r.ms === 'number'), "Ali to'g'ri javoblari vaqt bilan");

  // O'yin tugagach hisobot tarixga saqlanadi
  const saved = store.listReports(OWNER);
  assert.ok(saved.length >= 1, 'hisobot saqlanishi kerak');
  assert.strictEqual(saved[0].players, 3);
  assert.ok(typeof saved[0].accuracy === 'number');
  const full = store.getReport(saved[0].id);
  assert.ok(full && full.data && Array.isArray(full.data.summary) && Array.isArray(full.data.all));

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

test("jamoalar: o'qituvchi nomlari, o'quvchi jamoani o'zi tanlaydi va lobbida almashtiradi", async () => {
  const quizId = await sampleQuizId();
  const host = client();
  const created = await call(host, 'host:create', { quizId, options: { mode: 'team', teams: 3, teamNames: ['  Anatomlar ', '<b>X</b>', ''], teamPick: 'choose' } });
  const { pin } = created;
  assert.deepStrictEqual(created.opts.teamNames, ['Anatomlar', 'bX/b', '']);
  const info = await fetch(base + '/api/game/' + pin).then((r) => r.json());
  assert.deepStrictEqual(info.teams, { n: 3, names: ['Anatomlar', 'bX/b', ''], pick: 'choose', counts: [0, 0, 0] });
  const ps = [client(), client(), client()];
  const j = [];
  for (let i = 0; i < 3; i++) j.push(await call(ps[i], 'player:join', { pin, name: 'T' + i, team: 2 }));
  assert.deepStrictEqual(j.map((r) => r.team), [2, 2, 2], "hammasi o'zi tanlagan jamoada");
  assert.deepStrictEqual(j[0].teamNames, ['Anatomlar', 'bX/b', '']);
  assert.strictEqual(j[0].teamPick, 'choose');
  const bad = await call(ps[0], 'player:team', { team: 7 });
  assert.strictEqual(bad.error, 'badTeam');
  const lobby = next(host, 'lobby', (d) => d.players.some((p) => p.name === 'T0' && p.team === 0));
  const sw = await call(ps[0], 'player:team', { team: 0 });
  assert.deepStrictEqual(sw, { ok: true, team: 0 });
  await lobby;
  const info2 = await fetch(base + '/api/game/' + pin).then((r) => r.json());
  assert.deepStrictEqual(info2.teams.counts, [1, 0, 2]);
  await call(host, 'host:start');
  const late = await call(ps[1], 'player:team', { team: 1 });
  assert.strictEqual(late.error, 'started', "o'yin boshlangach jamoa almashmaydi");
  host.close();
  ps.forEach((p) => p.close());

  // "Sayt teng bo'ladi": o'quvchi tanlovi e'tiborga olinmaydi
  const host2 = client();
  const { pin: pin2 } = await call(host2, 'host:create', { quizId, options: { mode: 'team', teams: 2, teamPick: 'auto' } });
  const qs = [client(), client()];
  const k = [];
  for (let i = 0; i < 2; i++) k.push((await call(qs[i], 'player:join', { pin: pin2, name: 'A' + i, team: 1 })).team);
  assert.deepStrictEqual(k.sort(), [0, 1]);
  assert.strictEqual((await call(qs[0], 'player:team', { team: 1 })).error, 'teamFixed');
  host2.close();
  qs.forEach((p) => p.close());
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
  const j = (m, u, b) => fetch(base + u, { method: m, headers: { 'content-type': 'application/json', cookie: COOKIE }, body: b && JSON.stringify(b) }).then((r) => r.json());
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
  assert.strictEqual((await fetch(base + '/api/quizzes/' + made.id, { headers: { cookie: COOKIE } })).status, 404);
});

// ---------- yangi rejimlar ----------
async function startGame(options, names) {
  const quizId = await sampleQuizId();
  const host = client();
  const c = await call(host, 'host:create', { quizId, options });
  assert.ok(c.ok, JSON.stringify(c));
  const ps = [];
  for (const n of names) {
    const s = client();
    const r = await call(s, 'player:join', { pin: c.pin, name: n, avatar: { a: 2, c: 1 } });
    assert.ok(r.ok, JSON.stringify(r));
    s.info = r;
    ps.push(s);
  }
  await call(host, 'host:start');
  await next(host, 'phase', (d) => d.phase === 'question' && d.question.type === 'slide');
  await call(host, 'host:next');
  return { host, ps, pin: c.pin };
}

// Bitta ballik savolni o'ynash: answers[i] = true (to'g'ri) | false (xato) | null (javobsiz)
async function playQuestion(host, ps, answers) {
  const hq = await next(host, 'phase', (d) => d.phase === 'question');
  const pq = await Promise.all(ps.map((p) => next(p, 'phase', (d) => d.phase === 'question' && d.index === hq.index)));
  for (let i = 0; i < ps.length; i++) {
    if (answers[i] === null || pq[i].spectator) continue;
    const ans = answers[i] ? rightAnswer(pq[i].question) : wrongAnswer(pq[i].question);
    await call(ps[i], 'player:answer', { index: hq.index, answer: ans });
  }
  await call(host, 'host:next').catch(() => {});
  const res = await next(host, 'phase', (d) => d.phase === 'result' && d.index === hq.index);
  const pres = await Promise.all(ps.map((p) => next(p, 'phase', (d) => d.phase === 'result' && d.index === hq.index)));
  return { hq, pq, res, pres };
}

test("hazil gaplar: ketma-ket xato/to'g'ri seriyasi, qaytish, yolg'iz qahramon va xatolar soni", async () => {
  const { host, ps } = await startGame({ mode: 'classic' }, ['Ali', 'Vali', 'Gani']);
  const adv = async () => { await call(host, 'host:next'); await next(host, 'phase', (d) => d.phase === 'scoreboard'); await call(host, 'host:next'); };
  // 1-savol: faqat Gani topadi
  let { res, pres } = await playQuestion(host, ps, [false, false, true]);
  assert.strictEqual(res.humor, 'spicy', 'standart — achchiq');
  assert.strictEqual(res.eligible, 3);
  assert.strictEqual(res.solo, 'Gani');
  assert.deepStrictEqual(pres.map((x) => [x.wrongRun, x.rightRun, x.comeback]), [[1, 0, 0], [1, 0, 0], [0, 1, 0]]);
  await adv();
  // 2-savol: Ali yana xato, Vali javob bermaydi (xato hisoblanadi)
  ({ res, pres } = await playQuestion(host, ps, [false, null, true]));
  assert.strictEqual(res.solo, 'Gani');
  assert.deepStrictEqual(pres.map((x) => [x.wrongRun, x.rightRun]), [[2, 0], [2, 0], [0, 2]]);
  await adv();
  // 3-savol: Ali qaytadi (2 xatodan keyin), hamma to'g'ri
  ({ res, pres } = await playQuestion(host, ps, [true, true, true]));
  assert.strictEqual(res.solo, null);
  assert.strictEqual(pres[0].comeback, 2);
  assert.strictEqual(pres[0].wrongRun, 0);
  assert.strictEqual(pres[0].wrongTotal, 2, "to'g'ri javobdan keyin jami xato saqlanadi");
  assert.strictEqual(pres[2].rightRun, 3);
  await call(host, 'host:end');
  const pods = await Promise.all(ps.map((p) => next(p, 'phase', (d) => d.phase === 'podium')));
  assert.deepStrictEqual(pods.map((x) => x.mistakes), [2, 2, 0]);
  assert.strictEqual(pods[0].humor, 'spicy');
  [host, ...ps].forEach((x) => x.close());
});

test("hazil gaplar: sozlama qiymatlari", () => {
  const M = require("../lib/modes");
  assert.strictEqual(M.normalizeOptions({}).humor, 'spicy');
  assert.strictEqual(M.normalizeOptions({ humor: 'soft' }).humor, 'soft');
  assert.strictEqual(M.normalizeOptions({ humor: 'off' }).humor, 'off');
  assert.strictEqual(M.normalizeOptions({ humor: 'zahar' }).humor, 'spicy');
});

test("omon qolish: 3 jon, xato jon oladi, oxirgi qolgan g'olib", async () => {
  const { host, ps } = await startGame({ mode: 'survival' }, ['Tirik', 'Yiqilgan']);
  assert.strictEqual(ps[0].info.lives, 3);
  for (let k = 0; k < 3; k++) {
    const { res, pres } = await playQuestion(host, ps, [true, false]);
    assert.strictEqual(pres[1].lives, 2 - k);
    assert.strictEqual(pres[1].lostLife, true);
    if (k < 2) {
      assert.strictEqual(res.last, false);
      await call(host, 'host:next');
      const sb = await next(host, 'phase', (d) => d.phase === 'scoreboard');
      assert.strictEqual(sb.survival.alive, 2);
      await call(host, 'host:next');
    } else {
      assert.strictEqual(pres[1].alive, false);
      assert.strictEqual(res.last, true, "bitta qolganda o'yin tugaydi");
    }
  }
  await call(host, 'host:next'); // yakuniy holat
  const sb = await next(host, 'phase', (d) => d.phase === 'scoreboard');
  assert.strictEqual(sb.survival.alive, 1);
  await call(host, 'host:next');
  const pod = await next(host, 'phase', (d) => d.phase === 'podium');
  assert.strictEqual(pod.top[0].name, 'Tirik');
  [host, ...ps].forEach((s) => s.close());
});

test("omon qolish: hamma xato qilsa hech kim jon yo'qotmaydi", async () => {
  const { host, ps } = await startGame({ mode: 'survival' }, ['A1', 'B1']);
  const { pres } = await playQuestion(host, ps, [false, false]);
  assert.deepStrictEqual(pres.map((r) => r.lives), [3, 3]);
  assert.ok(pres[0].saved);
  [host, ...ps].forEach((s) => s.close());
});

test('ajdarho jangi: to\'g\'ri javoblar ajdarho jonini kamaytiradi', async () => {
  const { host, ps } = await startGame({ mode: 'boss' }, ['Botir', 'Polvon']);
  const { res } = await playQuestion(host, ps, [true, true]);
  assert.ok(res.info.hp < res.info.hpMax);
  assert.strictEqual(res.info.hpMax - res.info.hp, res.info.dmg);
  await call(host, 'host:next');
  const sb = await next(host, 'phase', (d) => d.phase === 'scoreboard');
  assert.strictEqual(sb.boss.hitters.length, 2);
  await call(host, 'host:end');
  const pod = await next(host, 'phase', (d) => d.phase === 'podium');
  assert.strictEqual(pod.boss.defeated, false);
  assert.ok(pod.mvp);
  [host, ...ps].forEach((s) => s.close());
});

test("jamoa xaritasi: to'g'ri javob bergan jamoa shahar egallaydi", async () => {
  const { host, ps } = await startGame({ mode: 'map', teams: 2 }, ['J1', 'J2']);
  assert.notStrictEqual(ps[0].info.team, ps[1].info.team);
  const answers = ps.map((p) => p.info.team === 0);
  await playQuestion(host, ps, answers);
  await call(host, 'host:next');
  const sb = await next(host, 'phase', (d) => d.phase === 'scoreboard');
  assert.strictEqual(sb.map.events.length, 3);
  assert.ok(sb.map.events.every((e) => e.team === 0));
  const t0 = sb.teams.find((x) => x.team === 0);
  assert.strictEqual(t0.cities, 4);
  [host, ...ps].forEach((s) => s.close());
});

test("karvon poygasi: reyting bosqichida yo'laklar va marra", async () => {
  const { host, ps } = await startGame({ mode: 'race' }, ['Tez', 'Sekin']);
  await playQuestion(host, ps, [true, false]);
  await call(host, 'host:next');
  const sb = await next(host, 'phase', (d) => d.phase === 'scoreboard');
  assert.ok(sb.race.finish > 1000);
  assert.strictEqual(sb.race.lanes[0].name, 'Tez');
  assert.strictEqual(sb.race.lanes[0].prev, 0);
  [host, ...ps].forEach((s) => s.close());
});

test("bonus kartalar: ×2 ball ikki baravar, bitta savolga bitta karta", async () => {
  const quizId = await sampleQuizId();
  const host = client();
  const c = await call(host, 'host:create', { quizId, options: { mode: 'accuracy', powerups: true } });
  const a = client();
  const j = await call(a, 'player:join', { pin: c.pin, name: 'Kartachi' });
  assert.strictEqual(j.cards.length, 2);
  await call(host, 'host:start');
  await next(host, 'phase', (d) => d.phase === 'question' && d.question.type === 'slide');
  await call(host, 'host:next');
  const pq = await next(a, 'phase', (d) => d.phase === 'question' && d.index === 1);
  assert.strictEqual(pq.cards.length, 2);
  // Kartani sinov uchun ×2 ga almashtiramiz (kartalar tasodifiy)
  const { games } = require('../server');
  const p = [...games.get(c.pin).players.values()][0];
  p.cards = ['double', 'fifty'];
  const used = await call(a, 'player:card', { index: 1, card: 'double' });
  assert.ok(used.ok);
  assert.strictEqual((await call(a, 'player:card', { index: 1, card: 'fifty' })).error, 'oneCard');
  const r = next(a, 'phase', (d) => d.phase === 'result');
  await call(a, 'player:answer', { index: 1, answer: rightAnswer(pq.question) });
  assert.strictEqual((await r).pts, 2000);
  // To'g'ri/noto'g'ri savolda 50/50 ishlamaydi va karta qo'lda qoladi
  await call(host, 'host:next');
  await next(host, 'phase', (d) => d.phase === 'scoreboard');
  await call(host, 'host:next');
  await next(a, 'phase', (d) => d.phase === 'question' && d.index === 2);
  const f = await call(a, 'player:card', { index: 2, card: 'fifty' });
  assert.strictEqual(f.error, 'cardNotHere');
  assert.ok(p.cards.includes('fifty'));
  [host, a].forEach((s) => s.close());
});

test("sirli sandiq: har 3 ta ballik savoldan keyin to'g'ri javob berganlarga", async () => {
  process.env.CHEST_MS = '400';
  const quizId = await sampleQuizId();
  const host = client();
  const c = await call(host, 'host:create', { quizId, options: { mode: 'classic', chests: true } });
  const a = client();
  const b = client();
  await call(a, 'player:join', { pin: c.pin, name: 'Omadli' });
  await call(b, 'player:join', { pin: c.pin, name: 'Omadsiz' });
  await call(host, 'host:start');
  await next(host, 'phase', (d) => d.phase === 'question' && d.question.type === 'slide');
  await call(host, 'host:next');
  for (let k = 0; k < 3; k++) {
    await playQuestion(host, [a, b], [true, false]);
    await call(host, 'host:next');
    if (k < 2) {
      await next(host, 'phase', (d) => d.phase === 'scoreboard');
      await call(host, 'host:next');
    }
  }
  const hc = await next(host, 'phase', (d) => d.phase === 'chest');
  assert.strictEqual(hc.eligible, 1);
  const [ca, cb] = await Promise.all([next(a, 'phase', (d) => d.phase === 'chest'), next(b, 'phase', (d) => d.phase === 'chest')]);
  assert.strictEqual(ca.eligible, true);
  assert.strictEqual(cb.eligible, false);
  const opened = await call(a, 'player:chest', {});
  assert.ok(opened.ok && opened.outcome, JSON.stringify(opened));
  assert.strictEqual((await call(b, 'player:chest', {})).error, 'noChest');
  const feed = await next(host, 'chestFeed');
  assert.strictEqual(feed.name, 'Omadli');
  await next(host, 'phase', (d) => d.phase === 'scoreboard');
  [host, a, b].forEach((s) => s.close());
});


test("Xazina sandiqlari: har to'g'ri javobdan keyin sandiq; oltin faqat sandiqdan", async () => {
  process.env.CHEST_MS = '500';
  const { host, ps } = await startGame({ mode: 'gold' }, ['Oltinchi', 'Ikkinchi']);
  const { pres } = await playQuestion(host, ps, [true, true]);
  assert.strictEqual(pres[0].pts, 0, 'gold: bazaviy javob ball bermaydi');
  assert.strictEqual(pres[0].score, 0, 'oltin faqat sandiqdan keladi');
  await call(host, 'host:next'); // result -> chest
  const hc = await next(host, 'phase', (d) => d.phase === 'chest');
  assert.strictEqual(hc.eligible, 2, "ikkisi ham to'g'ri javob berdi");
  for (const p of ps) {
    const op = await call(p, 'player:chest', {});
    assert.ok(op.ok && op.outcome, JSON.stringify(op));
    if (op.needTarget) {
      assert.ok(op.targets && op.targets.length, 'take/swap uchun nishonlar bor');
      const fin = await call(p, 'player:chestTarget', { targetId: op.targets[0].id });
      assert.ok(fin.ok && !fin.needTarget && fin.other, JSON.stringify(fin));
    }
  }
  await next(host, 'phase', (d) => d.phase === 'scoreboard');
  [host, ...ps].forEach((s) => s.close());
});

test("akkaunt: ro'yxatdan o'tish, kirish, xato parol, chiqish", async () => {
  const dup = await register('ustoz@example.com');
  assert.strictEqual(dup.status, 409);
  assert.strictEqual(dup.body.error, 'emailTaken');
  const weak = await fetch(base + '/api/auth/register', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'A', email: 'a@b.co', password: '123' }) });
  assert.strictEqual((await weak.json()).error, 'weakPassword');
  const bad = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'ustoz@example.com', password: 'notright' }) });
  assert.strictEqual(bad.status, 401);
  const ok = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'USTOZ@example.com', password: 'parol12345' }) });
  assert.strictEqual(ok.status, 200);
  const cookie = (ok.headers.get('set-cookie') || '').split(';')[0];
  assert.match(ok.headers.get('set-cookie'), /HttpOnly/);
  const me = await fetch(base + '/api/auth/me', { headers: { cookie } }).then((r) => r.json());
  assert.strictEqual(me.user.email, 'ustoz@example.com');
  assert.strictEqual(me.user.pass, undefined, 'parol xeshi tashqariga chiqmasin');
  assert.strictEqual((await fetch(base + '/api/auth/me')).status, 401);
  assert.strictEqual((await fetch(base + '/api/auth/me', { headers: { cookie: 'bd_session=soxta.123.abc' } })).status, 401);
  assert.strictEqual((await fetch(base + '/api/quizzes')).status, 401);
});

test("akkaunt: har bir o'qituvchi faqat o'z viktorinalarini ko'radi va o'ynata oladi", async () => {
  const b = await register('ikkinchi@example.com', 'Ikkinchi');
  assert.strictEqual(b.status, 200);
  const mine = await fetch(base + '/api/quizzes', { headers: { cookie: COOKIE } }).then((r) => r.json());
  const theirs = await fetch(base + '/api/quizzes', { headers: { cookie: b.cookie } }).then((r) => r.json());
  assert.strictEqual(theirs.length, 1, "yangi o'qituvchiga namunaviy viktorina beriladi");
  assert.ok(!theirs.some((q) => mine.some((m) => m.id === q.id)));
  // Boshqa o'qituvchining viktorinasini o'qish, o'zgartirish, o'chirish mumkin emas
  const other = mine[0].id;
  assert.strictEqual((await fetch(base + '/api/quizzes/' + other, { headers: { cookie: b.cookie } })).status, 404);
  assert.strictEqual((await fetch(base + '/api/quizzes/' + other, { method: 'PUT', headers: { cookie: b.cookie, 'content-type': 'application/json' }, body: '{}' })).status, 404);
  assert.strictEqual((await fetch(base + '/api/quizzes/' + other, { method: 'DELETE', headers: { cookie: b.cookie } })).status, 404);
  // Va o'yin ham ocha olmaydi
  const sock = Client(base, { transports: ['websocket'], forceNew: true, extraHeaders: { cookie: b.cookie } });
  opened.push(sock);
  assert.strictEqual((await call(sock, 'host:create', { quizId: other })).error, 'notFound');
  const anon = Client(base, { transports: ['websocket'], forceNew: true });
  opened.push(anon);
  assert.strictEqual((await call(anon, 'host:create', { quizId: other })).error, 'login');
});


// ---------- Google bilan kirish ----------
const crypto = require('crypto');
const googleLib = require('../lib/google');
const gkeys = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
googleLib._setKeySource(async () => ({ keys: [{ ...gkeys.publicKey.export({ format: 'jwk' }), kid: 'k1', alg: 'RS256', use: 'sig' }], ttl: 3600e3 }));
function googleToken(claims, key = gkeys.privateKey) {
  const enc = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const head = enc({ alg: 'RS256', kid: 'k1', typ: 'JWT' });
  const body = enc({ iss: 'https://accounts.google.com', aud: process.env.GOOGLE_CLIENT_ID, exp: Math.floor(Date.now() / 1000) + 600, email_verified: true, ...claims });
  const sig = crypto.sign('RSA-SHA256', Buffer.from(head + '.' + body), key).toString('base64url');
  return `${head}.${body}.${sig}`;
}
const gpost = (credential) => fetch(base + '/api/auth/google', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ credential }) });

test("Google: to'g'ri token bilan akkaunt ochiladi, soxta tokenlar rad etiladi", async () => {
  const cfg = await fetch(base + '/api/config').then((r) => r.json());
  assert.strictEqual(cfg.googleClientId, process.env.GOOGLE_CLIENT_ID);
  const ok = await gpost(googleToken({ sub: 'g-111', email: 'muallima@gmail.com', name: 'Muallima Gulnora' }));
  assert.strictEqual(ok.status, 200);
  const j = await ok.json();
  assert.strictEqual(j.user.email, 'muallima@gmail.com');
  assert.strictEqual(j.user.google, true);
  const cookie = (ok.headers.get('set-cookie') || '').split(';')[0];
  const list = await fetch(base + '/api/quizzes', { headers: { cookie } }).then((r) => r.json());
  assert.strictEqual(list.length, 1, 'yangi Google akkauntiga ham namunaviy viktorina');
  // Qayta kirish — o'sha akkaunt
  const again = await (await gpost(googleToken({ sub: 'g-111', email: 'muallima@gmail.com' }))).json();
  assert.strictEqual(again.user.id, j.user.id);
  // Mavjud pochta akkauntiga Google ulanadi
  const linked = await (await gpost(googleToken({ sub: 'g-222', email: 'ustoz@example.com' }))).json();
  assert.strictEqual(linked.user.email, 'ustoz@example.com');
  // Soxta: boshqa kalit bilan imzolangan, boshqa aud, muddati o'tgan, buzilgan
  const other = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey;
  assert.strictEqual((await gpost(googleToken({ sub: 'x', email: 'x@gmail.com' }, other))).status, 401);
  assert.strictEqual((await gpost(googleToken({ sub: 'x', email: 'x@gmail.com', aud: 'boshqa' }))).status, 401);
  assert.strictEqual((await gpost(googleToken({ sub: 'x', email: 'x@gmail.com', exp: 1000 }))).status, 401);
  assert.strictEqual((await gpost(googleToken({ sub: 'x', email: 'x@gmail.com', iss: 'evil.com' }))).status, 401);
  assert.strictEqual((await gpost('abc.def.ghi')).status, 401);
  // Google akkauntiga parol bilan kirib bo'lmaydi
  const pw = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'muallima@gmail.com', password: '' }) });
  assert.strictEqual(pw.status, 401);
});

// ---------- sun'iy intellekt (sinov provayderi) ----------
const aiLib = require('../lib/ai');
const tag = { ru: '[RU] ', en: '[EN] ' };
aiLib._setMock((kind, user) => {
  if (kind === 'generate') {
    return '```json\n' + JSON.stringify({ title: 'Fotosintez', questions: [
      { type: 'quiz', text: 'Fotosintez qayerda boradi?', options: ['Xloroplast', 'Yadro', 'Mitoxondriya', 'Ribosoma'], correct: [0], time: 20 },
      { type: 'truefalse', text: "O'simliklar kislorod chiqaradi.", correct: true, time: 15 },
      { type: 'type', text: 'Fotosintezda qaysi gaz yutiladi?', accepted: ['karbonat angidrid', 'CO2'], time: 25 },
      { type: 'quiz', text: '', options: ['a'], correct: [5] }, // yaroqsiz — tashlab yuboriladi
      { type: 'pin', text: 'rasm' }, // ruxsat etilmagan tur
    ] }) + '\n```';
  }
  const lang = kind.split(':')[1];
  const src = JSON.parse(user.slice(user.indexOf('{')));
  const tr = (x) => (typeof x === 'string' ? tag[lang] + x : x);
  return JSON.stringify({ title: tr(src.title), description: src.description, questions: src.questions.map((q) => ({
    i: q.i, text: tr(q.text), options: q.options && q.options.map(tr), items: q.items && q.items.map(tr), accepted: q.accepted && q.accepted.map(tr), low: q.low, high: q.high,
  })) });
});

test("AI: mavzu bo'yicha test yaratadi, yaroqsiz savollarni tashlaydi", async () => {
  const r = await fetch(base + '/api/ai/generate', { method: 'POST', headers: { 'content-type': 'application/json', cookie: COOKIE }, body: JSON.stringify({ topic: 'Fotosintez', count: 10, types: ['quiz', 'truefalse', 'type'], lang: 'uz' }) });
  assert.strictEqual(r.status, 200);
  const j = await r.json();
  assert.strictEqual(j.title, 'Fotosintez');
  assert.deepStrictEqual(j.questions.map((q) => q.type), ['quiz', 'truefalse', 'type']);
  const noTopic = await fetch(base + '/api/ai/generate', { method: 'POST', headers: { 'content-type': 'application/json', cookie: COOKIE }, body: '{}' });
  assert.strictEqual((await noTopic.json()).error, 'aiNoTopic');
  assert.strictEqual((await fetch(base + '/api/ai/generate', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })).status, 401);
});

test("tarjima: saqlanganda AI boshqa 2 tilga tarjima qiladi, o'quvchi tanlagan tilda ko'radi", async () => {
  const hdr = { 'content-type': 'application/json', cookie: COOKIE };
  const made = await fetch(base + '/api/quizzes', { method: 'POST', headers: hdr, body: JSON.stringify({ title: 'Tarjima testi', lang: 'uz', questions: [
    { type: 'quiz', text: 'Poytaxt?', options: ['Toshkent', 'Samarqand'], correct: [0], time: 20 },
    { type: 'type', text: "Ikki qo'shuv ikki?", accepted: ["to'rt", '4'], time: 20 },
  ] }) }).then((x) => x.json());
  const tr = await fetch(base + `/api/quizzes/${made.id}/translate`, { method: 'POST', headers: hdr }).then((x) => x.json());
  assert.strictEqual(tr.trState, 'ready');
  const host = client();
  const c = await call(host, 'host:create', { quizId: made.id, options: { mode: 'accuracy', showOnDevices: true } });
  assert.deepStrictEqual(c.langs.sort(), ['en', 'ru', 'uz']);
  const ru = client();
  const uz = client();
  assert.strictEqual((await call(ru, 'player:join', { pin: c.pin, name: 'Ivan', lang: 'ru' })).lang, 'ru');
  await call(uz, 'player:join', { pin: c.pin, name: 'Olim', lang: 'uz' });
  await call(host, 'host:start');
  const [qru, quz] = await Promise.all([next(ru, 'phase', (d) => d.phase === 'question'), next(uz, 'phase', (d) => d.phase === 'question')]);
  assert.strictEqual(qru.question.text, '[RU] Poytaxt?');
  assert.strictEqual(quz.question.text, 'Poytaxt?');
  assert.ok(qru.question.options.some((o) => o.text === '[RU] Toshkent'));
  // Tartib va to'g'ri javob indekslari bir xil
  assert.deepStrictEqual(qru.question.options.map((o) => o.id), quz.question.options.map((o) => o.id));
  const res = next(ru, 'phase', (d) => d.phase === 'result');
  await call(ru, 'player:answer', { index: 0, answer: [0] });
  await call(uz, 'player:answer', { index: 0, answer: [1] });
  assert.strictEqual((await res).ok, true);
  // Yozma javob: tarjima qilingan javob ham qabul qilinadi
  await call(host, 'host:next');
  await next(host, 'phase', (d) => d.phase === 'scoreboard');
  await call(host, 'host:next');
  await next(ru, 'phase', (d) => d.phase === 'question' && d.index === 1);
  const r2 = next(ru, 'phase', (d) => d.phase === 'result' && d.index === 1);
  await call(ru, 'player:answer', { index: 1, answer: "[RU] to'rt" });
  await call(uz, 'player:answer', { index: 1, answer: '4' });
  assert.strictEqual((await r2).ok, true);
  [host, ru, uz].forEach((x) => x.close());
});

// ---------- halol o'yin ----------
test("halol o'yin: savol paytida ilovadan chiqqan o'quvchining javobi bloklanadi va o'qituvchi xabar oladi", async () => {
  const quizId = await sampleQuizId();
  const host = client();
  const c = await call(host, 'host:create', { quizId, options: { mode: 'accuracy', guard: 'block' } });
  const a = client();
  const b = client();
  await call(a, 'player:join', { pin: c.pin, name: 'Halol' });
  await call(b, 'player:join', { pin: c.pin, name: 'Ayyor' });
  await call(host, 'host:start');
  await next(host, 'phase', (d) => d.phase === 'question' && d.question.type === 'slide');
  // Slaydda chiqish hisobga olinmaydi
  assert.strictEqual((await call(b, 'player:away', { index: 0, kind: 'hidden' })).locked, undefined);
  await call(host, 'host:next');
  const hq = await next(host, 'phase', (d) => d.phase === 'question');
  const pq = await next(b, 'phase', (d) => d.phase === 'question' && d.index === hq.index);
  const lock = next(b, 'phase', (d) => d.phase === 'locked');
  const alert = next(host, 'cheat');
  const r = await call(b, 'player:away', { index: hq.index, kind: 'blur' });
  assert.strictEqual(r.locked, true);
  await lock;
  const al = await alert;
  assert.deepStrictEqual([al.name, al.count, al.locked], ['Ayyor', 1, true]);
  // Qaytib kelib javob bermoqchi bo'lsa — qabul qilinmaydi
  assert.strictEqual((await call(b, 'player:answer', { index: hq.index, answer: rightAnswer(pq.question) })).error, 'already');
  const res = next(b, 'phase', (d) => d.phase === 'result');
  await call(a, 'player:answer', { index: hq.index, answer: rightAnswer(pq.question) });
  const rb = await res;
  assert.strictEqual(rb.pts, 0);
  await call(host, 'host:end');
  const pod = await next(host, 'phase', (d) => d.phase === 'podium');
  assert.strictEqual(pod.all.find((p) => p.name === 'Ayyor').away, 1);
  [host, a, b].forEach((x) => x.close());
});

test("halol o'yin: 'ogohlantirish' rejimida javob bloklanmaydi, faqat xabar", async () => {
  const quizId = await sampleQuizId();
  const host = client();
  const c = await call(host, 'host:create', { quizId, options: { guard: 'warn' } });
  const a = client();
  await call(a, 'player:join', { pin: c.pin, name: 'Ogoh' });
  await call(host, 'host:start');
  await next(host, 'phase', (d) => d.phase === 'question' && d.question.type === 'slide');
  await call(host, 'host:next');
  const hq = await next(host, 'phase', (d) => d.phase === 'question');
  const r = await call(a, 'player:away', { index: hq.index, kind: 'hidden' });
  assert.strictEqual(r.locked, false);
  assert.strictEqual((await next(host, 'cheat')).locked, false);
  [host, a].forEach((x) => x.close());
});

test("autoplay: natija va reyting o'zi o'tadi, o'yin davomida yoqib/o'chirish mumkin", async () => {
  const quizId = await sampleQuizId();
  const host = client();
  const c = await call(host, 'host:create', { quizId, options: { mode: 'classic', autoplay: true, autoDelay: 5 } });
  assert.strictEqual(c.opts.autoplay, true);
  const p = client();
  await call(p, 'player:join', { pin: c.pin, name: 'Avto' });
  await call(host, 'host:start');
  // 0-savol slayd (vaqtsiz) — o'zi o'tadi; 1-savol test
  const q1 = await next(p, 'phase', (d) => d.phase === 'question' && d.index === 1);
  await call(p, 'player:answer', { index: 1, answer: rightAnswer(q1.question) });
  const r1 = await next(host, 'phase', (d) => d.phase === 'result' && d.index === 1);
  assert.ok(r1.autoAt, 'natijada avtomatik o\'tish vaqti bo\'lishi kerak');
  assert.deepStrictEqual(r1.auto, { on: true, delay: 5 });
  await next(host, 'phase', (d) => d.phase === 'scoreboard' && d.index === 1); // tugmasiz
  const q2 = await next(p, 'phase', (d) => d.phase === 'question' && d.index === 2);
  // o'chiramiz: natijada to'xtab turadi
  const off = await call(host, 'host:autoplay', { on: false });
  assert.strictEqual(off.on, false);
  await call(p, 'player:answer', { index: 2, answer: rightAnswer(q2.question) });
  const r2 = await next(host, 'phase', (d) => d.phase === 'result' && d.index === 2);
  assert.strictEqual(r2.autoAt, null);
  await new Promise((r) => setTimeout(r, 300));
  assert.ok(!(host.box.phase || []).some((d) => d.phase === 'scoreboard' && d.index === 2), "o'chiq paytda o'tmasligi kerak");
  // qayta yoqamiz — joriy ekrandan hisoblaydi
  const autoEv = next(host, 'auto', (d) => d.on);
  assert.strictEqual((await call(host, 'host:autoplay', { on: true, delay: 10 })).delay, 10);
  assert.ok((await autoEv).autoAt);
  await next(host, 'phase', (d) => d.phase === 'scoreboard' && d.index === 2);
  // o'yinchi autoplay'ni boshqara olmaydi
  assert.strictEqual((await call(p, 'host:autoplay', { on: false })).error, 'notHost');
  await call(host, 'host:close');
  host.close();
  p.close();
});

test("qayta kirish: savol o'rtasida uzilsa ball saqlanadi; 'qaytadan boshlash' eski o'yinchini o'chiradi", async () => {
  const quizId = await sampleQuizId();
  const host = client();
  const c = await call(host, 'host:create', { quizId, options: { mode: 'classic' } });
  const p = client();
  const j = await call(p, 'player:join', { pin: c.pin, name: 'Uzildi' });
  await call(host, 'host:start');
  await next(host, 'phase', (d) => d.phase === 'question' && d.index === 0);
  await call(host, 'host:next');
  const q1 = await next(p, 'phase', (d) => d.phase === 'question' && d.index === 1);
  await call(p, 'player:answer', { index: 1, answer: rightAnswer(q1.question) });
  const res = await next(p, 'phase', (d) => d.phase === 'result' && d.index === 1);
  assert.ok(res.score > 0);
  p.close(); // internet uzildi
  await new Promise((r) => setTimeout(r, 80));
  const p2 = client();
  const phaseP = next(p2, 'phase');
  const rj = await call(p2, 'player:rejoin', { pin: c.pin, token: j.token });
  assert.ok(rj.ok);
  const back = await phaseP;
  assert.strictEqual(back.phase, 'result');
  assert.strictEqual(back.score, res.score);
  // boshqa qurilmadan/oynadan "Qaytadan boshlash": token bilan chiqish
  const lobbyP = next(host, 'lobby', (d) => d.players.length === 0);
  client().emit('player:leave', { pin: c.pin, token: j.token });
  await lobbyP;
  await new Promise((r) => setTimeout(r, 50));
  assert.ok('kicked' in p2.box, "eski oynaga 'kicked' yuborilishi kerak");
  assert.strictEqual((await call(client(), 'player:rejoin', { pin: c.pin, token: j.token })).error, 'notFound');
  await call(host, 'host:close');
  host.close();
  p2.close();
});

test('AI: katta test fon vazifasi orqali tuziladi (async + so\'rab turish)', async () => {
  const ai = require('../lib/ai');
  let n = 0;
  ai._setMock(() => {
    const qs = Array.from({ length: 10 }, (_, i) => ({ type: 'quiz', text: `Savol ${++n} ${i}?`, options: ['A' + n, 'B' + n, 'C' + n, 'D' + n], correct: [0] }));
    return JSON.stringify({ title: 'Gistologiya', questions: qs });
  });
  try {
    const hd = { 'content-type': 'application/json', cookie: COOKIE };
    const start = await fetch(base + '/api/ai/generate', { method: 'POST', headers: hd, body: JSON.stringify({ async: true, topic: 'Gistologiya', count: 30, lang: 'uz' }) });
    assert.strictEqual(start.status, 202);
    const { job } = await start.json();
    let st;
    for (let i = 0; i < 50; i++) {
      st = await fetch(base + '/api/ai/jobs/' + job, { headers: hd }).then((r) => r.json());
      if (st.state !== 'running') break;
      await new Promise((r) => setTimeout(r, 20));
    }
    assert.strictEqual(st.state, 'done');
    assert.strictEqual(st.result.questions.length, 30);
    // natija bir marta beriladi, keyin vazifa o'chadi
    assert.strictEqual((await fetch(base + '/api/ai/jobs/' + job, { headers: hd })).status, 404);
  } finally { ai._setMock(null); }
});

test('Imtihon: har kimga alohida to\'plam, javobni o\'zgartirish, vaqt tugaganda baho', async () => {
  const quizId = await sampleQuizId();
  const host = client();
  const created = await call(host, 'host:create', { quizId, options: { mode: 'exam', examMinutes: 1, examCount: 4, examGrades: { pass: 56, good: 70, excellent: 90 } } });
  assert.ok(created.ok, JSON.stringify(created));
  assert.strictEqual(created.opts.shuffle, true);
  const names = ['Aziz', 'Barno', 'Comil'];
  const ps = names.map(() => client());
  for (let i = 0; i < ps.length; i++) assert.ok((await call(ps[i], 'player:join', { pin: created.pin, name: names[i] })).ok);
  assert.ok((await call(host, 'host:start')).ok);
  const hp = await next(host, 'phase', (d) => d.phase === 'exam');
  assert.strictEqual(hp.size, 4);
  assert.ok(hp.endsAt - hp.serverNow > 50e3 && hp.endsAt - hp.serverNow <= 60e3);
  const exams = [];
  for (const p of ps) exams.push(await next(p, 'phase', (d) => d.phase === 'exam'));
  exams.forEach((e) => { assert.strictEqual(e.questions.length, 4); assert.ok(e.questions.every((q) => q.type !== 'poll' && q.type !== 'slide' && q.text)); });
  // Natija hali ko'rinmaydi: savolda to'g'ri javob yo'q
  assert.ok(exams[0].questions.every((q) => q.correct === undefined && q.accepted === undefined));

  // Aziz: hammasini to'g'ri; avval xato, keyin to'g'rilaydi
  const q0 = exams[0].questions[0];
  if (q0.type === 'truefalse') assert.ok((await call(ps[0], 'player:examAnswer', { index: q0.index, answer: false })).ok);
  for (const q of exams[0].questions) assert.ok((await call(ps[0], 'player:examAnswer', { index: q.index, answer: rightAnswer(q) })).ok, q.type);
  // Barno: 2 tasini to'g'ri, qolgani javobsiz
  for (const q of exams[1].questions.slice(0, 2)) await call(ps[1], 'player:examAnswer', { index: q.index, answer: rightAnswer(q) });
  // Begona savol indeksi rad etiladi
  const foreign = [...Array(12).keys()].find((i) => !exams[2].questions.some((q) => q.index === i));
  assert.strictEqual((await call(ps[2], 'player:examAnswer', { index: foreign, answer: true })).error, 'invalid');
  // Qayta ulanish: javoblar saqlangan
  const again = await call(ps[0], 'player:rejoin', { pin: created.pin, token: 'x' });
  assert.ok(again.error);
  const prog = await next(host, 'phase', (d) => d.phase === 'exam' && d.rows.some((r) => r.name === 'Aziz' && r.answered === 4));
  assert.ok(prog.rows.every((r) => r.score === undefined));

  assert.ok((await call(ps[0], 'player:examSubmit')).ok);
  assert.strictEqual((await call(ps[0], 'player:examAnswer', { index: q0.index, answer: true })).error, 'already');
  // +5 daqiqa
  const ext = await call(host, 'host:extend', { minutes: 5 });
  assert.ok(ext.ok && ext.endsAt - hp.endsAt === 5 * 60e3);
  // Boshlovchi yakunlaydi
  assert.ok((await call(host, 'host:end')).ok);
  const pod = await next(host, 'phase', (d) => d.phase === 'podium');
  assert.strictEqual(pod.mode, 'exam');
  assert.deepStrictEqual(pod.exam.grades, { pass: 56, good: 70, excellent: 90 });
  const byName = Object.fromEntries(pod.all.map((p) => [p.name, p]));
  assert.strictEqual(byName.Aziz.pct, 100);
  assert.strictEqual(byName.Aziz.grade, 'excellent');
  assert.strictEqual(byName.Barno.pct, 50);
  assert.strictEqual(byName.Barno.grade, 'fail');
  assert.strictEqual(byName.Comil.grade, 'fail');
  assert.strictEqual(byName.Aziz.rank, 1);
  assert.strictEqual(byName.Aziz.set.length, 4);
  const mine = await next(ps[0], 'phase', (d) => d.phase === 'podium');
  assert.deepStrictEqual([mine.exam.pct, mine.exam.grade, mine.exam.correct, mine.exam.total], [100, 'excellent', 4, 4]);
  const barno = await next(ps[1], 'phase', (d) => d.phase === 'podium');
  assert.deepStrictEqual([barno.exam.pct, barno.exam.grade], [50, 'fail']);
});

test('Imtihon baholari: chegaralar', () => {
  const { examGrade } = require('../lib/modes');
  const g = { pass: 56, good: 70, excellent: 90 };
  assert.deepStrictEqual([55.9, 56, 69.9, 70, 89.9, 90, 100].map((x) => examGrade(x, g)), ['fail', 'satisfactory', 'satisfactory', 'good', 'good', 'excellent', 'excellent']);
});

test('Seyf buzar: parol, o\'z tezligida savollar, jarima, qutilar, buzib kirish, maqsadga yetganda yakun', async () => {
  const M = require('../lib/modes');
  const step = async (k, pr) => { try { return await pr; } catch (e) { throw new Error('step ' + k + ': ' + e.message); } };
  const realOut = M.cryptoOutput;
  const quizId = await sampleQuizId();
  const host = client();
  const created = await call(host, 'host:create', { quizId, options: { mode: 'crypto', cryptoEnd: 'goal', cryptoGoal: 150, cryptoPenalty: 3 } });
  assert.ok(created.ok);
  const a = client(); const b = client();
  assert.ok((await call(a, 'player:join', { pin: created.pin, name: 'Aziz' })).ok);
  assert.ok((await call(b, 'player:join', { pin: created.pin, name: 'Malika' })).ok);
  assert.ok((await call(host, 'host:start')).ok);
  const hp = await step(1, next(host, 'phase', (d) => d.phase === 'crypto'));
  assert.strictEqual(hp.goal, 150);
  const pa = await step(2, next(a, 'phase', (d) => d.phase === 'crypto' && d.stage === 'password'));
  assert.strictEqual(pa.options.length, 5);
  // Parolsiz javob berib bo'lmaydi
  assert.strictEqual((await call(a, 'crypto:answer', { answer: true })).error, 'stage');
  assert.ok((await call(a, 'crypto:password', { i: 2 })).ok);
  const pwA = pa.options[2];
  const qa = await step(3, next(a, 'phase', (d) => d.stage === 'question'));
  assert.ok(qa.q && qa.q.text);

  // Xato javob → jarima, darhol davom etib bo'lmaydi
  const wrong = (q) => (q.type === 'truefalse' ? false : q.type === 'quiz' ? [q.options.find((o) => o.text !== 'Toshkent' && !['2', '7'].includes(o.text)).id] : q.type === 'type' ? 'yuz' : q.type === 'slider' ? q.min : q.type === 'pin' ? { x: 0.05, y: 0.05 } : [3, 2, 1, 0]);
  const r1 = await call(a, 'crypto:answer', { answer: wrong(qa.q) });
  assert.strictEqual(r1.correct, false);
  const res1 = await step(4, next(a, 'phase', (d) => d.stage === 'result'));
  assert.ok(res1.lockUntil > res1.serverNow && res1.right !== null);
  assert.strictEqual((await call(a, 'crypto:next')).error, 'wait');
  await new Promise((r) => setTimeout(r, 3100));
  assert.ok((await call(a, 'crypto:next')).ok);

  // To'g'ri javob → 3 quti → +50
  M.cryptoOutput = () => 'c50';
  let q = (await step(5, next(a, 'phase', (d) => d.stage === 'question'))).q;
  const ans1 = await call(a, 'crypto:answer', { answer: rightAnswer(q) });
  assert.strictEqual(ans1.correct, true, q.type + ' ' + JSON.stringify(q.options || q.items || ''));
  assert.ok((await call(a, 'crypto:next')).ok);
  await step(6, next(a, 'phase', (d) => d.stage === 'choose'));
  assert.strictEqual((await call(a, 'crypto:pick', { box: 1 })).out, 'c50');
  const rev = await step(7, next(a, 'phase', (d) => d.stage === 'reveal'));
  assert.strictEqual(rev.score, 50);
  assert.ok((await call(a, 'crypto:next')).ok);
  // ×2
  M.cryptoOutput = () => 'x2';
  q = (await step(8, next(a, 'phase', (d) => d.stage === 'question'))).q;
  await call(a, 'crypto:answer', { answer: rightAnswer(q) });
  await call(a, 'crypto:next');
  await call(a, 'crypto:pick', { box: 0 });
  assert.strictEqual((await step(9, next(a, 'phase', (d) => d.stage === 'reveal'))).score, 100);
  await call(a, 'crypto:next');

  // Malika buzib kiradi: nishon — Aziz, 3 variantdan biri Azizning paroli
  const pb = await step(10, next(b, 'phase', (d) => d.stage === 'password'));
  await call(b, 'crypto:password', { i: 0 });
  M.cryptoOutput = () => 'hack';
  q = (await step(11, next(b, 'phase', (d) => d.stage === 'question'))).q;
  await call(b, 'crypto:answer', { answer: rightAnswer(q) });
  await call(b, 'crypto:next');
  await call(b, 'crypto:pick', { box: 2 });
  await step(12, next(b, 'phase', (d) => d.stage === 'reveal' && d.out === 'hack'));
  await call(b, 'crypto:next');
  const hk = await step(13, next(b, 'phase', (d) => d.stage === 'hack'));
  assert.strictEqual(hk.target, 'Aziz');
  assert.strictEqual(hk.options.length, 3);
  assert.ok(hk.options.includes(pwA));
  assert.ok(!hk.options.includes(pb.options[0]));
  const hacked = next(a, 'cxBreached');
  const feed = next(host, 'cryptoFeed');
  const g = await call(b, 'crypto:guess', { i: hk.options.indexOf(pwA) });
  assert.ok(g.correct && g.amount >= 20 && g.amount <= 40, JSON.stringify(g));
  const h = await hacked;
  assert.strictEqual(h.by, 'Malika');
  assert.strictEqual(h.amount, g.amount);
  assert.ok(['temperature', 'numbers', 'pattern', 'colors'].includes(h.task));
  assert.strictEqual((await feed).target, 'Aziz');

  // Maqsad: 200 kredit → o'yin tugaydi
  M.cryptoOutput = () => 'x3';
  await call(b, 'crypto:next');
  q = (await step(14, next(b, 'phase', (d) => d.stage === 'question'))).q;
  await call(b, 'crypto:answer', { answer: rightAnswer(q) });
  await call(b, 'crypto:next');
  await call(b, 'crypto:pick', { box: 0 });
  await call(b, 'crypto:next');
  q = (await next(b, 'phase', (d) => d.stage === 'question')).q;
  await call(b, 'crypto:answer', { answer: rightAnswer(q) });
  await call(b, 'crypto:next');
  await call(b, 'crypto:pick', { box: 0 });
  const pod = await step(15, next(host, 'phase', (d) => d.phase === 'podium'));
  M.cryptoOutput = realOut;
  assert.strictEqual(pod.mode, 'crypto');
  assert.strictEqual(pod.all[0].name, 'Malika');
  assert.ok(pod.all[0].score >= 150);
  assert.strictEqual(pod.crypto.feed.length, 1);
  assert.strictEqual(pod.all.find((p) => p.name === 'Aziz').cryptoWrong, 1);
});
