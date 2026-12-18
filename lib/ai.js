'use strict';
// Sun'iy intellekt: viktorina tuzish va tarjima qilish.
// Provayder (ustuvorlik): DEEPSEEK (deepseek/DEEPSEEK_API_KEY, OpenAI-mos) >
// GEMINI_API_KEY (Google Gemini) > ANTHROPIC_API_KEY (Claude).
// DeepSeek uchun: DEEPSEEK_MODEL (ixtiyoriy, default deepseek-chat), DEEPSEEK_BASE_URL (ixtiyoriy).
// AI_PROVIDER=mock — testlar uchun (internetsiz).
const crypto = require('crypto');
const { sanitizeQuestion, problems } = require('./quiz');

const LANGS = { uz: "o'zbek (lotin yozuvida)", ru: 'rus', en: 'ingliz' };
const LANG_EN = { uz: 'Uzbek (Latin script, modern standard orthography: oʻ, gʻ written as o\' and g\')', ru: 'Russian', en: 'English' };
const GEN_TYPES = ['quiz', 'truefalse', 'type', 'puzzle', 'slider', 'poll'];

// DeepSeek (yoki boshqa OpenAI-mos) provayder. Kalit nomlari: DEEPSEEK_API_KEY, deepseek, DEEPSEEK,
// deepseek2, SANDBASE_API_KEY. Kalit DeepSeek'ning o'zidan yoki SandBase (api.sandbase.ai) dan bo'lishi mumkin:
// DEEPSEEK_BASE_URL berilmagan bo'lsa, 401 kelganda avtomatik SandBase manziliga o'tamiz.
const deepseekKey = () => (process.env.DEEPSEEK_API_KEY || process.env.deepseek || process.env.DEEPSEEK
  || process.env.deepseek2 || process.env.DEEPSEEK2 || process.env.SANDBASE_API_KEY || '').trim();
const OPENAI_COMPAT = {
  deepseek: { base: 'https://api.deepseek.com', model: 'deepseek-chat' },
  sandbase: { base: 'https://api.sandbase.ai/v1', model: 'deepseek/deepseek-v4-flash' },
};
function deepseekEndpoints() {
  if (process.env.DEEPSEEK_BASE_URL) {
    return [{ name: 'custom', base: process.env.DEEPSEEK_BASE_URL.replace(/\/+$/, ''), model: process.env.DEEPSEEK_MODEL || 'deepseek-chat' }];
  }
  const sandFirst = !!process.env.SANDBASE_API_KEY && !process.env.DEEPSEEK_API_KEY && !process.env.deepseek && !process.env.DEEPSEEK;
  const order = sandFirst ? ['sandbase', 'deepseek'] : ['deepseek', 'sandbase'];
  return order.map((name) => ({ name, base: OPENAI_COMPAT[name].base, model: process.env.DEEPSEEK_MODEL || OPENAI_COMPAT[name].model }));
}
let deepseekRich = null; // null = hali noma'lum
let reviewModelOk = null; // tekshiruv modeli (Pro) bu akkauntda bormi
let deepseekWorking = null; // ishlagan manzil eslab qolinadi: { name, base, model }
let deepseekModel = process.env.DEEPSEEK_MODEL || 'deepseek-chat';

function providers() {
  if (process.env.AI_PROVIDER === 'mock') return ['mock'];
  const out = [];
  if (deepseekKey()) out.push('deepseek');
  if (process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY_2 || process.env.GEMINI_API_KEYS) out.push('gemini');
  if (process.env.ANTHROPIC_API_KEY) out.push('anthropic');
  return out;
}
const provider = () => providers()[0] || null;
const status = () => ({ enabled: !!provider(), provider: provider(), fallback: providers().slice(1), model: provider() === 'deepseek' ? deepseekModel : undefined, keys: provider() === 'gemini' ? geminiKeys().length : undefined });

// ---------- HTTP chaqiruvlar ----------
async function withTimeout(ms, fn) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try { return await fn(ctl.signal); } finally { clearTimeout(t); }
}

// Bir nechta kalit: GEMINI_API_KEY, GEMINI_API_KEY_2..5, yoki GEMINI_API_KEYS (vergul bilan).
// Bir kalit kunlik limitga yetganda keyingisiga o'tadi — har biri alohida kvotaga ega.
function geminiKeys() {
  const list = [
    process.env.GEMINI_API_KEY,
    process.env.GEMINI_API_KEY_2, process.env.GEMINI_API_KEY_3,
    process.env.GEMINI_API_KEY_4, process.env.GEMINI_API_KEY_5,
    ...String(process.env.GEMINI_API_KEYS || '').split(','),
  ].map((s) => (s || '').trim()).filter(Boolean);
  return [...new Set(list)];
}
const keyCooldown = new Map(); // kalit -> shu vaqtgacha o'tkazib yuboriladi
const keyLabel = (k) => k.slice(0, 6) + '…' + k.slice(-4);

let geminiModel = process.env.GEMINI_MODEL || 'gemini-flash-latest';
const GEMINI_FALLBACK = ['gemini-flash-lite-latest', 'gemini-2.5-flash', 'gemini-2.5-flash-lite'];
let geminiThinking = true; // Gemini 3.x: "o'ylash" darajasini LOW qilamiz (tezroq, javob limiti tejaladi)

function geminiError(r, j) {
  const details = j.error?.details || [];
  const delay = details.find((d) => String(d['@type'] || '').includes('RetryInfo'))?.retryDelay;
  const viol = details.find((d) => String(d['@type'] || '').includes('QuotaFailure'))?.violations?.[0] || {};
  const quotaId = String(viol.quotaId || viol.quotaMetric || '');
  const daily = r.status === 429 && (/day/i.test(quotaId) || !delay); // PerDay yoki RetryInfosiz 429 = kunlik limit
  const msg = String(j.error?.message || '');
  const authBad = r.status === 401 || (r.status === 403 && /ACCESS_TOKEN_TYPE_UNSUPPORTED|invalid authentication|API key not valid|PERMISSION_DENIED/i.test(msg));
  return Object.assign(new Error('gemini ' + r.status + ' ' + msg.slice(0, 300)), {
    status: r.status, retryAfter: delay ? parseFloat(delay) : null, quotaDaily: daily, authBad,
  });
}

async function callGemini(system, user, signal) {
  const all = geminiKeys();
  if (!all.length) throw Object.assign(new Error('no gemini key'), { code: 'aiOff' });
  const now = Date.now();
  let keys = all.filter((k) => !(keyCooldown.get(k) > now));
  if (!keys.length) keys = all; // hammasi "tugagan" bo'lsa ham qayta sinaymiz — kvota tiklangan bo'lishi mumkin

  const go = async (key, model, thinking) => {
    const generationConfig = { responseMimeType: 'application/json', temperature: 0.4, maxOutputTokens: 32768 };
    if (thinking) generationConfig.thinkingConfig = { thinkingLevel: 'LOW' };
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST', signal,
      headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: [{ role: 'user', parts: [{ text: user }] }], generationConfig }),
    });
    const j = await r.json().catch(() => ({}));
    return { r, j };
  };
  const tryModel = async (key, model) => {
    let res = await go(key, model, geminiThinking);
    if (geminiThinking && res.r.status === 400 && /think/i.test(res.j.error?.message || '')) {
      res = await go(key, model, false);
      if (res.r.ok) geminiThinking = false;
    }
    return res;
  };

  let lastErr;
  for (const key of keys) {
    let { r, j } = await tryModel(key, geminiModel);
    if ([400, 403, 404].includes(r.status) && !process.env.GEMINI_MODEL) {
      // Model nomi yoki ruxsatlar o'zgargan bo'lsa — akkauntda mavjud tezkor matn modelini avtomatik tanlaymiz
      const list = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': key }, signal }).then((x) => x.json()).catch(() => ({}));
      const names = (list.models || [])
        .filter((m) => (m.supportedGenerationMethods || []).includes('generateContent'))
        .map((m) => m.name.replace(/^models\//, ''))
        .filter((n) => /^gemini/.test(n) && !/image|tts|live|audio|embed|vision|robotics|computer/.test(n));
      const rank = (n) => (/flash|hydrogen|lite/.test(n) ? 0 : /pro|ultra|neon/.test(n) ? 2 : 1) + (/preview|exp/.test(n) ? 0.5 : 0);
      const cands = names.filter((n) => n !== geminiModel).sort((a, b) => rank(a) - rank(b));
      for (const m of cands.slice(0, 5)) {
        const x = await tryModel(key, m);
        if (x.r.ok) { geminiModel = m; ({ r, j } = x); break; }
        if (x.r.status === 429) { ({ r, j } = x); break; }
      }
    }
    if (r.ok) {
      const cand = j.candidates?.[0];
      const text = (cand?.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || '').join('');
      if (!text) throw new Error(`gemini bo'sh javob (${geminiModel}): ${cand?.finishReason || j.promptFeedback?.blockReason || 'noma\'lum'}`);
      if (cand?.finishReason && cand.finishReason !== 'STOP') console.warn(`Gemini ${geminiModel}: finishReason=${cand.finishReason}, ${text.length} belgi`);
      return text;
    }
    lastErr = geminiError(r, j);
    if (lastErr.quotaDaily) {
      keyCooldown.set(key, Date.now() + 20 * 60e3); // kunlik limit — 20 daqiqa o'tkazib yuboramiz
      if (keys.length > 1) console.warn(`Gemini kaliti kunlik limitga yetdi (${keyLabel(key)}) — keyingi kalitga o'tyapman`);
      continue;
    }
    if (lastErr.authBad) {
      keyCooldown.set(key, Date.now() + 60 * 60e3); // yaroqsiz kalit — 1 soat o'tkazib yuboramiz
      console.warn(`Gemini kaliti ishlamadi (${keyLabel(key)}): ${r.status} — keyingi kalitga o'tyapman`);
      continue;
    }
    if (r.status === 429) continue; // daqiqalik limit: keyingi kalitning o'z limiti bor
    if (r.status >= 500 && !process.env.GEMINI_MODEL) {
      // Model band (503 "high demand") — boshqa tezkor modelni sinaymiz
      for (const m of GEMINI_FALLBACK.filter((x) => x !== geminiModel)) {
        const x = await tryModel(key, m);
        if (x.r.ok) { ({ r, j } = x); console.warn(`Gemini ${geminiModel} band — ${m} ishlatildi`); break; }
      }
      if (r.ok) {
        const cand = j.candidates?.[0];
        const text = (cand?.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || '').join('');
        if (text) return text;
      }
    }
    throw lastErr; // boshqa xato (503 va h.k.) — yuqoridagi qayta urinish hal qiladi
  }
  throw lastErr || Object.assign(new Error('gemini failed'), { status: 429, quotaDaily: true });
}

async function callAnthropic(system, user, signal) {
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    signal,
    headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5', max_tokens: 16000, system, messages: [{ role: 'user', content: user }] }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error('anthropic ' + r.status + ' ' + (j.error?.message || '')), { status: r.status });
  return (j.content || []).map((c) => c.text || '').join('');
}

// DeepSeek / OpenAI-mos chat completions
async function callDeepseek(system, user, signal, kind) {
  const key = deepseekKey();
  if (!key) throw Object.assign(new Error('no deepseek key'), { code: 'aiOff' });
  const send = async (ep, model) => {
    const body = { model, messages: [{ role: 'system', content: system }, { role: 'user', content: user }], temperature: 0.4, max_tokens: 8000, stream: false };
    // V4 modellari "o'ylash" rejimida javob limitini fikrlashga sarflab, bo'sh/uzilgan JSON qaytaradi:
    // o'ylashni o'chiramiz va limitni oshiramiz. Provayder bu maydonlarni qabul qilmasa — oddiy so'rovga qaytamiz.
    const rich = deepseekRich !== false;
    if (rich) Object.assign(body, { max_tokens: 32000, thinking: { type: 'disabled' } });
    let r = await fetch(`${ep.base}/chat/completions`, {
      method: 'POST', signal, headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` }, body: JSON.stringify(body),
    });
    let j = await r.json().catch(() => ({}));
    if (rich && (r.status === 400 || r.status === 422) && !/model/i.test(JSON.stringify(j).slice(0, 300))) {
      deepseekRich = false;
      Object.assign(body, { max_tokens: 8000 }); delete body.thinking;
      r = await fetch(`${ep.base}/chat/completions`, {
        method: 'POST', signal, headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` }, body: JSON.stringify(body),
      });
      j = await r.json().catch(() => ({}));
    } else if (rich && r.ok) deepseekRich = true;
    return { r, j };
  };
  const eps = deepseekWorking ? [deepseekWorking] : deepseekEndpoints();
  let r; let j; let used;
  // Tekshiruvni kuchliroq model bajaradi (SandBase'da V4 Pro); bo'lmasa — oddiy modelga qaytamiz
  const reviewModel = (ep) => process.env.DEEPSEEK_REVIEW_MODEL || (ep.name === 'sandbase' ? 'deepseek/deepseek-v4-pro' : null);
  const strongEp = deepseekWorking || eps[0];
  if (kind === 'strong' && strongEp && reviewModel(strongEp) && reviewModelOk !== false) {
    const ep = strongEp;
    const m = reviewModel(ep);
    ({ r, j } = await send(ep, m));
    if (r.ok) { reviewModelOk = true; used = { ...ep, model: m }; if (!deepseekWorking) deepseekWorking = ep; }
    else if ([400, 404, 422].includes(r.status)) { reviewModelOk = false; console.warn(`Tekshiruv modeli ${m} ishlamadi (${r.status}) — asosiy modelga qaytaman`); }
  }
  for (const ep of (r && r.ok ? [] : eps)) {
    used = ep;
    ({ r, j } = await send(ep, ep.model));
    // Model topilmasa va DEEPSEEK_MODEL qo'lda berilmagan bo'lsa — ro'yxatdan chat modelini tanlaymiz
    if (!r.ok && !process.env.DEEPSEEK_MODEL && [400, 404, 422].includes(r.status) && /model|not found|invalid|exist/i.test((j.error?.message || JSON.stringify(j) || ''))) {
      const list = await fetch(`${ep.base}/models`, { headers: { authorization: `Bearer ${key}` }, signal }).then((x) => x.json()).catch(() => ({}));
      const ids = (list.data || []).map((m) => m.id).filter(Boolean);
      const pick = ids.find((m) => /deepseek.*(flash|chat)/i.test(m)) || ids.find((m) => /chat|flash/i.test(m))
        || ids.find((m) => !/reason|embed|image|audio/i.test(m)) || ids[0];
      if (pick && pick !== ep.model) { used = { ...ep, model: pick }; ({ r, j } = await send(ep, pick)); }
    }
    if (r.ok) { deepseekWorking = used; deepseekModel = used.model; break; }
    if (r.status !== 401 && r.status !== 403) break; // kalit to'g'ri, boshqa muammo — keyingi manzil yordam bermaydi
    if (eps.length > 1) console.warn(`AI kaliti ${ep.name} manzilida qabul qilinmadi (${r.status}) — keyingisini sinayapman`);
  }
  if (!r.ok) {
    const msg = j.error?.message || j.message || JSON.stringify(j).slice(0, 200);
    if (r.status === 401 || r.status === 403) deepseekWorking = null;
    throw Object.assign(new Error(`deepseek[${used.name}] ${r.status} ${msg}`), { status: r.status, authBad: r.status === 401 || r.status === 403, quotaDaily: r.status === 402 || r.status === 429 });
  }
  const ch = j.choices?.[0] || {};
  const content = ch.message?.content || '';
  if (!content.trim() || ch.finish_reason === 'length') {
    console.warn(`AI javobi (${used.name}/${used.model}): finish=${ch.finish_reason}, matn=${content.length}, fikrlash=${(ch.message?.reasoning_content || '').length}, tokenlar=${JSON.stringify(j.usage || {})}`);
  }
  if (!content.trim()) throw Object.assign(new Error(`deepseek[${used.name}] bo'sh javob (${ch.finish_reason || '?'})`), { status: 502 });
  return content;
}

const sleep = (ms) => new Promise((ok) => setTimeout(ok, process.env.AI_PROVIDER === 'mock' ? 0 : ms));
let mockImpl = null; // testlar o'rnatadi
async function complete(system, user, kind, quality) {
  const list = providers();
  if (!list.length) throw Object.assign(new Error('ai off'), { code: 'aiOff' });
  if (list[0] === 'mock') return mockImpl ? mockImpl(kind, user, quality) : '{}';
  return withTimeout(kind === 'generate' ? (quality === 'accurate' ? 240000 : 150000) : kind === 'plan' ? 45000 : kind === 'review' ? 60000 : 120000, async (signal) => {
    let lastErr;
    // Asosiy provayder ishlamasa (kalit yaroqsiz, server band) — keyingisiga o'tamiz
    for (const p of list) {
      try {
        if (p === 'deepseek') return await callDeepseek(system, user, signal, kind === 'review' || quality === 'accurate' ? 'strong' : kind);
        if (p === 'gemini') return await callGemini(system, user, signal);
        return await callAnthropic(system, user, signal);
      } catch (e) {
        if (e.name === 'AbortError') throw e;
        lastErr = e;
        if (list.length > 1 && p !== list[list.length - 1]) console.warn(`AI ${p} ishlamadi (${e.message.slice(0, 120)}) — keyingi provayderga o'tyapman`);
      }
    }
    throw lastErr;
  });
}

function parseJson(text) {
  let s = String(text || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
  const a = s.indexOf('{');
  const b = s.lastIndexOf('}');
  if (a >= 0 && b > a) s = s.slice(a, b + 1);
  return JSON.parse(s);
}

// Javob limitda uzilib qolsa: "questions" ichidagi to'liq yopilgan obyektlarni qutqarib olamiz
function salvage(text) {
  const s = String(text || '');
  const title = (s.match(/"title"\s*:\s*"((?:[^"\\]|\\.)*)"/) || [])[1];
  const k = s.indexOf('"questions"');
  const out = [];
  if (k >= 0) {
    let i = s.indexOf('[', k) + 1;
    while (i > 0 && i < s.length) {
      const st = s.indexOf('{', i);
      if (st < 0) break;
      let depth = 0, inStr = false, esc = false, end = -1;
      for (let p = st; p < s.length; p++) {
        const c = s[p];
        if (inStr) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inStr = false; continue; }
        if (c === '"') inStr = true;
        else if (c === '{') depth++;
        else if (c === '}' && --depth === 0) { end = p; break; }
      }
      if (end < 0) break;
      try { out.push(JSON.parse(s.slice(st, end + 1))); } catch { /* buzuq bo'lak */ }
      i = end + 1;
    }
  }
  let t = '';
  try { t = title ? JSON.parse('"' + title + '"') : ''; } catch { /* */ }
  return { title: t, questions: out };
}
function parseLoose(text) {
  try { return parseJson(text); } catch (e) {
    const x = salvage(text);
    if (x.questions.length) return x;
    throw e;
  }
}

// ---------- viktorina tuzish ----------
// Model fan chegarasidan chiqmasin va bir faktni ikki marta so'ramasin
const SCOPE_RULES = `Stay strictly inside the discipline the topic names. Work out which discipline that is and keep to its own content; never mix in neighbouring disciplines unless the topic or the teacher explicitly asks for them. For example: anatomy = macroscopic structure, parts, location, relations, landmarks, blood supply, innervation, Latin terms — it does NOT include histology (tissues, cells, microscopic structure, staining), cytology, physiology, biochemistry or embryology; histology does not include gross anatomy; physiology does not include anatomy. If the topic is a specific region or organ, every question must be about that region or organ.
Every question must test a DIFFERENT fact. Never ask the same fact twice, not even reworded, reversed, or turned into a true/false statement.`;

// Katta test uchun reja: har bir savolga alohida, bir-biriga o'xshamaydigan "fokus" nuqta
function planPrompt(o) {
  const system = `You are an expert teacher planning a test. Output ONLY valid JSON, no commentary.
${SCOPE_RULES}
Write the focus points in ${LANG_EN[o.lang] || LANG_EN.uz}.`;
  const user = `Plan a test of ${o.count} questions.
Topic: ${o.topic || '(take it from the source text)'}
Audience / grade: ${o.level || 'general'}
Difficulty: ${o.difficulty || 'medium'}
${o.notes ? 'Extra requirements from the teacher: ' + o.notes : ''}
${o.source ? 'Use ONLY this source text:\n"""\n' + o.source.slice(0, 8000) + '\n"""' : ''}
List exactly ${o.count} focus points. Each point is ONE specific, checkable fact (short phrase, <=120 chars) that one question will test. No two points may test the same fact or overlap. Spread them evenly over the whole topic, all inside its discipline.
Return JSON: {"discipline": string, "points": [string, ...]}`;
  return { system, user };
}

// Ikki savol bir xil faktni so'rayaptimi (so'zlari o'zgartirilgan bo'lsa ham)
const STOP = new Set(['qaysi', 'qanday', 'nima', 'nechta', 'necha', 'bilan', 'uchun', 'hisoblanadi', 'joylashgan', 'deyiladi', 'ataladi', 'what', 'which', 'the', 'and', 'with', 'from', 'that', 'this', 'into', 'какой', 'какая', 'какое', 'какие', 'это', 'что', 'для', 'при']);
function words(s) {
  return new Set(String(s || '').toLowerCase().replace(/[ʻʼ‘’`']/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').split(' ').filter((w) => (/^\d+$/.test(w) || w.length > 2) && !STOP.has(w)).map((w) => w.slice(0, 6)));
}
function jaccard(a, b) {
  if (!a.size || !b.size) return 0;
  let n = 0;
  for (const w of a) if (b.has(w)) n++;
  return n / (a.size + b.size - n);
}
function answerKey(q) {
  if (q.type === 'quiz') return (q.correct || []).map((i) => String(q.options[i] || '').trim().toLowerCase()).sort().join('|');
  if (q.type === 'type') return String((q.accepted || [])[0] || '').trim().toLowerCase();
  if (q.type === 'slider') return 'n' + q.correct;
  return '';
}
function sameFact(a, b) {
  const norm = (s) => String(s || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
  if (norm(a.text) === norm(b.text)) return true;
  const wa = words(a.text), wb = words(b.text);
  if (Math.min(wa.size, wb.size) < 3) return false; // juda qisqa matnda o'xshashlikni ishonchli o'lchab bo'lmaydi
  const j = jaccard(wa, wb);
  if (j >= (Math.min(wa.size, wb.size) < 5 ? 0.85 : 0.75)) return true; // qisqa matnda bitta so'z farqi ham muhim
  const ka = answerKey(a), kb = answerKey(b);
  return !!ka && ka === kb && j >= 0.4;
}

// Tayyor testni model qayta ko'rib chiqadi: takror, boshqa fan va xato savollarni belgilaydi
function reviewPrompt(o, qs) {
  const show = (q) => {
    if (q.type === 'quiz') return `${q.text} | options: ${q.options.join(' / ')} | correct: ${q.correct.map((c) => q.options[c]).join(', ')}`;
    if (q.type === 'truefalse') return `${q.text} | correct: ${q.correct ? 'true' : 'false'}`;
    if (q.type === 'type') return `${q.text} | answer: ${(q.accepted || []).join(' / ')}`;
    if (q.type === 'slider') return `${q.text} | answer: ${q.correct}`;
    if (q.type === 'puzzle') return `${q.text} | order: ${(q.items || []).join(' > ')}`;
    return q.text;
  };
  const system = `You are a strict senior examiner reviewing a test before students see it. Output ONLY valid JSON, no commentary.
${SCOPE_RULES}`;
  const user = `Topic: ${o.topic || '(from a source text)'}
Audience: ${o.level || 'general'}
Review these questions:
${qs.map((q, i) => `${i}. ${show(q)}`).join('\n')}

For EVERY question, check it on its own and give a verdict:
- "fact": the single fact it tests, as a short neutral phrase in English (e.g. "location of conus arteriosus"). Two questions about the same fact must get the same phrase.
- "correct": is the marked answer factually correct according to standard textbooks, with no other option also correct, and is the question clear (not circular, not ambiguous)? Verify carefully — check left/right, numbers, names. true or false.
- "inScope": does it belong to the discipline of the topic (e.g. no histology or physiology in an anatomy test)? true or false.
- "dupOf": index of an EARLIER question that tests the same or an overlapping fact (reworded, reversed, a sub-case), else null.
Return JSON: {"items": [{"i": index, "fact": string, "correct": bool, "inScope": bool, "dupOf": int|null}, ...]} with one item per question.`;
  return { system, user };
}

function genPrompt(o) {
  const types = (o.types || []).filter((t) => GEN_TYPES.includes(t));
  const system = `You are an expert teacher and assessment designer. You write accurate, unambiguous, age-appropriate quiz questions.
Output ONLY valid JSON, no commentary. Every fact must be correct; if unsure about a fact, do not use it.
${SCOPE_RULES}
Write all question text and answers in ${LANG_EN[o.lang] || LANG_EN.uz}.`;
  const user = `Create a quiz.
Topic: ${o.topic || '(take it from the source text)'}
Audience / grade: ${o.level || 'general'}
Difficulty: ${o.difficulty || 'medium'}
Number of questions: ${o.count}
${types.length === 1 ? `Question type: ONLY "${types[0]}". Every question MUST have "type":"${types[0]}" — do not use any other type.` : `Allowed question types: ONLY ${(types.length ? types : ['quiz', 'truefalse']).join(', ')} — mix only these, never any other type.`}
Time limit per question in seconds: choose 10-60 depending on difficulty and reading length.
${o.notes ? 'Extra requirements from the teacher: ' + o.notes : ''}
${o.source ? 'Base the questions ONLY on this source text:\n"""\n' + o.source + '\n"""' : ''}
${o.points && o.points.length ? `Write exactly one question for each of these focus points, in this order (they were planned so that no two questions of the whole test overlap; stay on each point, do not drift to other facts):\n${o.points.map((x, i) => `${i + 1}. ${x}`).join('\n')}` : ''}
${!o.points && o.part ? `This is part ${o.part[0]} of ${o.part[1]} of a larger test written in parallel. Split the topic, strictly within its own discipline, into ${o.part[1]} distinct sub-areas and cover only sub-area #${o.part[0]}.` : ''}
${o.avoid && o.avoid.length ? 'These questions already exist — do NOT repeat or rephrase them, cover other aspects:\n- ' + o.avoid.join('\n- ') : ''}

Return JSON: {"title": string, "questions": [ ... ]} where each question is one of the formats below (use ONLY the allowed types listed above; ignore the other formats):
- {"type":"quiz","text":string(<=200 chars),"options":[2-4 short strings],"correct":[index of the correct option],"multi":false,"time":int}
  (use "multi":true with several correct indices only when the question says to choose all correct answers)
- {"type":"truefalse","text":statement,"correct":true|false,"time":int}
- {"type":"type","text":question with a short exact answer,"accepted":[1-4 accepted spellings, each <=40 chars],"time":int}
- {"type":"puzzle","text":instruction,"items":[3-5 items in the CORRECT order],"time":int}
- {"type":"slider","text":question with a numeric answer,"min":number,"max":number,"step":number,"correct":number,"tolerance":number,"time":int}
- {"type":"poll","text":opinion question,"options":[2-4 strings],"time":int}
Vary the position of the correct option. Options must be plausible but clearly wrong to an expert.`;
  return { system, user };
}

// Model javobini sxemaga keltiramiz: turli modellar maydonlarni biroz boshqacha yozadi
// ("question" o'rniga "text", "correct": 2 yoki "B" yoki variant matni, "multiple_choice" turi va h.k.)
const TYPE_ALIAS = { multiple_choice: 'quiz', mcq: 'quiz', test: 'quiz', single_choice: 'quiz', choice: 'quiz', true_false: 'truefalse', 'true/false': 'truefalse', boolean: 'truefalse', short_answer: 'type', open: 'type', ordering: 'puzzle', order: 'puzzle', numeric: 'slider', number: 'slider', survey: 'poll' };
function normalizeAiQuestion(q) {
  if (!q || typeof q !== 'object') return q;
  const x = { ...q };
  const ty = String(x.type || '').trim().toLowerCase();
  x.type = TYPE_ALIAS[ty] || ty;
  if (!x.text) x.text = x.question || x.prompt || x.statement || '';
  if (Array.isArray(x.options)) x.options = x.options.map((o) => (o && typeof o === 'object' ? String(o.text ?? o.label ?? o.value ?? '') : String(o ?? '')).replace(/^\s*[A-Da-d][).:]\s+/, ''));
  if (x.type === 'quiz' && Array.isArray(x.options)) {
    const toIdx = (c) => {
      if (typeof c === 'number') return c;
      const t = String(c ?? '').trim();
      if (/^\d+$/.test(t)) return Number(t);
      if (/^[A-Fa-f]$/.test(t)) return t.toUpperCase().charCodeAt(0) - 65;
      const i = x.options.findIndex((o) => o.trim().toLowerCase() === t.toLowerCase());
      return i;
    };
    let c = x.correct ?? x.answer ?? x.correct_answer ?? x.correctIndex;
    c = Array.isArray(c) ? c : [c];
    x.correct = c.map(toIdx).filter((i) => Number.isInteger(i) && i >= 0);
    // 1 dan sanalgan indekslar: hech biri 0 emas va oxirgisi variantlar sonidan chiqib ketsa
    if (x.correct.length && x.correct.every((i) => i >= 1) && x.correct.some((i) => i >= x.options.length)) x.correct = x.correct.map((i) => i - 1);
  }
  if (x.type === 'truefalse' && typeof x.correct === 'string') x.correct = /^(true|to'g'ri|ha|верно|да)$/i.test(x.correct.trim());
  return x;
}

// Modellar to'g'ri javobni ko'pincha birinchi variantga qo'yadi (jonli sinovda 30 tadan 21 tasi "A").
// Variantlarni aralashtiramiz, to'g'ri javob indekslarini moslab o'zgartiramiz.
function shuffleOptions(q) {
  if (q.type !== 'quiz' || !Array.isArray(q.options) || q.options.length < 2) return q;
  // "Hammasi to'g'ri" / "Barcha javoblar" kabi variantlar o'z joyida (oxirida) qoladi
  if (q.options.some((o) => /(hammasi|barchasi|barcha javob|все (ответы|перечисл)|all of the above|none of the above|hech biri|ни один)/i.test(o))) return q;
  const order = q.options.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [order[i], order[k]] = [order[k], order[i]]; }
  return { ...q, options: order.map((i) => q.options[i]), correct: q.correct.map((c) => order.indexOf(c)).sort((a, b) => a - b) };
}

async function generateQuiz(o, onProgress) {
  const opts = {
    topic: String(o.topic || '').slice(0, 300),
    level: String(o.level || '').slice(0, 80),
    difficulty: ['easy', 'medium', 'hard'].includes(o.difficulty) ? o.difficulty : 'medium',
    count: Math.min(30, Math.max(1, Math.round(Number(o.count)) || 10)),
    types: Array.isArray(o.types) ? o.types.map(String).filter((t) => GEN_TYPES.includes(t)) : [],
    lang: LANGS[o.lang] ? o.lang : 'uz',
    notes: String(o.notes || '').slice(0, 1000),
    source: String(o.source || '').slice(0, 12000),
    quality: o.quality === 'accurate' ? 'accurate' : 'fast',
  };
  if (!opts.topic && !opts.source) throw Object.assign(new Error('no topic'), { code: 'aiNoTopic' });
  // Katta testlarni bo'laklab so'raymiz — tezroq va uzilib qolmaydi
  // DeepSeek/SandBase sekin yozadi (20 ta qiyin savol > 150 s) — kichik bo'laklarni parallel so'raymiz.
  // Gemini bepul tarifida tezlik limiti bor, shuning uchun u ketma-ket, katta bo'laklarda qoladi.
  const fast = provider() === 'deepseek' || (provider() === 'mock' && process.env.AI_MOCK_PARALLEL === '1'); // testda parallel yo'lni sinash uchun
  const CHUNK = fast ? 6 : 20;
  const got = [];
  let title = '';
  let last;
  let fails = 0;
  let waited = 0;
  const allowed = opts.types.length ? opts.types : ['quiz', 'truefalse'];
  const clean = (data, need) => {
    const raw = (Array.isArray(data.questions) ? data.questions : Array.isArray(data) ? data : []).map(normalizeAiQuestion);
    const out = cleanList(raw, need);
    if (!out.length) {
      // Tashxis: nega birorta savol o'tmadi
      const seen = raw.slice(0, 3).map((q) => {
        const sq = q && allowed.includes(q.type) ? sanitizeQuestion(q) : null;
        return `${q?.type}${sq ? ':' + problems({ questions: [sq] }).map((p) => p.code || p).join(',') : ''}`;
      });
      console.warn(`AI: ${raw.length} ta savoldan birortasi yaroqli emas. Namuna: ${seen.join(' | ')}; kalitlar: ${Object.keys(data || {}).join(',')}`);
    }
    return out;
  };
  const cleanList = (list, need) => list
    .filter((q) => q && allowed.includes(q.type)) // o'qituvchi tanlamagan turlar tashlab yuboriladi
    .map((q) => shuffleOptions(sanitizeQuestion(q)))
    .filter((q) => !problems({ questions: [q] }).length)
    .filter((q, i, arr) => !got.some((g) => sameFact(g, q)) && !arr.slice(0, i).some((g) => sameFact(g, q)))
    .slice(0, need);
  if (fast && opts.count > CHUNK) {
    const parts = Math.ceil(opts.count / CHUNK);
    const sizes = Array.from({ length: parts }, (_, i) => Math.min(CHUNK, opts.count - i * CHUNK));
    // Avval bitta qisqa so'rovda reja: har bir bo'lak o'z nuqtalarini oladi — takror va mavzudan chetga chiqish kamayadi
    let points = null;
    try {
      const pp = planPrompt(opts);
      const plan = parseJson(await complete(pp.system, pp.user, 'plan', opts.quality));
      const list = (Array.isArray(plan.points) ? plan.points : []).map((x) => String(x || '').trim().slice(0, 160)).filter(Boolean);
      const uniq = list.filter((x, i) => !list.slice(0, i).some((y) => jaccard(words(x), words(y)) >= 0.7));
      if (uniq.length >= Math.ceil(opts.count * 0.8)) points = uniq;
    } catch (e) {
      if (e.code === 'aiOff') throw e;
      console.warn('AI reja tuzilmadi, rejasiz davom etamiz:', e.message.slice(0, 120));
    }
    const results = await Promise.allSettled(sizes.map(async (need, i) => {
      const mine = points ? points.slice(i * CHUNK, i * CHUNK + need) : null;
      const { system, user } = genPrompt({ ...opts, count: need, part: [i + 1, parts], points: mine && mine.length ? mine : null });
      const data = parseLoose(await complete(system, user, 'generate', opts.quality));
      if (!title && data.title) title = String(data.title);
      const qs = clean(data, need);
      got.push(...qs);
      if (onProgress) onProgress(Math.min(got.length, opts.count));
      return qs.length;
    }));
    for (const r of results) {
      if (r.status === 'rejected') {
        const e = r.reason;
        if (e.code === 'aiOff') throw e;
        console.error('AI urinishi xato:', e.name === 'AbortError' ? 'vaqt tugadi' : e.message);
        last = e;
      }
    }
    if (!got.length) fails++; // to'ldirish bosqichi baribir bir-ikki urinib ko'radi
  }
  // Tekshiruv: model butun testni ko'rib, takror / boshqa fan / xato savollarni belgilaydi; ular o'rniga yangilari tuziladi
  const review = async () => {
    if (got.length < 4) return;
    try {
      const rp = reviewPrompt(opts, got);
      const res = parseJson(await complete(rp.system, rp.user, 'review'));
      const bad = new Map();
      const facts = [];
      for (const f of Array.isArray(res.flag) ? res.flag : []) { // eski shakl ham qabul qilinadi
        const i = Number(f && f.i);
        if (Number.isInteger(i) && i >= 0 && i < got.length) bad.set(i, String(f.why || ''));
      }
      for (const it of Array.isArray(res.items) ? res.items : []) {
        const i = Number(it && it.i);
        if (!Number.isInteger(i) || i < 0 || i >= got.length) continue;
        const dupOf = it.dupOf === null || it.dupOf === undefined || it.dupOf === '' ? NaN : Number(it.dupOf); // Number(null) === 0 bo'lib qolmasin
        if (it.correct === false) bad.set(i, 'wrong');
        else if (it.inScope === false) bad.set(i, 'scope');
        else if (Number.isInteger(dupOf) && dupOf >= 0 && dupOf < i) bad.set(i, 'dup');
        else if (it.fact) {
          // Model fakt nomini bir xil yozgan bo'lsa ham — takror
          const f = words(it.fact);
          if (facts.some((x) => !bad.has(x.i) && jaccard(x.f, f) >= 0.75)) bad.set(i, 'dup');
          facts.push({ i, f });
        }
      }
      stats.checked = got.length;
      if (!bad.size) return;
      if (bad.size > Math.ceil(got.length * 0.5)) { stats.skipped = bad.size; console.warn(`AI tekshiruvi ${bad.size} ta savolni belgiladi — juda ko'p, e'tiborsiz qoldiramiz`); return; }
      const removed = got.filter((_, i) => bad.has(i));
      const keep = got.filter((_, i) => !bad.has(i));
      got.length = 0;
      got.push(...keep);
      rejected.push(...removed);
      stats.replaced = bad.size;
      stats.why = [...bad.values()].reduce((m, w) => { m[w] = (m[w] || 0) + 1; return m; }, {});
      console.log(`AI tekshiruvi: ${bad.size} ta savol almashtiriladi (${[...bad.values()].join(',')})`);
      if (onProgress) onProgress(got.length);
    } catch (e) {
      if (e.code === 'aiOff') throw e;
      console.warn('AI tekshiruvi bajarilmadi:', e.message.slice(0, 120));
    }
  };
  const rejected = [];
  const stats = {};
  const fill = async () => {
  while (got.length < opts.count && fails < 3) {
    const need = Math.min(CHUNK, opts.count - got.length);
    const { system, user } = genPrompt({ ...opts, count: need, avoid: [...got, ...rejected].map((q) => q.text.slice(0, 120)) });
    try {
      const data = parseLoose(await complete(system, user, 'generate', opts.quality));
      const qs = clean(data, need);
      if (!title && data.title) title = String(data.title);
      if (qs.length) { got.push(...qs); if (onProgress) onProgress(Math.min(got.length, opts.count)); }
      else { fails++; last = new Error("yaroqli savol yo'q"); }
    } catch (e) {
      if (e.code === 'aiOff') throw e;
      console.error('AI urinishi xato:', e.name === 'AbortError' ? 'vaqt tugadi' : e.message);
      last = e;
      fails++;
      if (e.quotaDaily) break; // kunlik kvota tugagan — kutish befoyda, darhol to'xtaymiz
      if (e.status === 429) {
        // Daqiqalik tezlik limiti: Google aytgan vaqtcha (ko'pi bilan 45 s) kutib, yana bir bor urinamiz
        const sec = Math.min(45, Math.max(5, e.retryAfter ?? 20));
        if (waited >= 2) break;
        waited++;
        await sleep(sec * 1000);
      }
    }
  }
  };
  await fill();
  // Tekshiruvdan keyin bo'shagan joylar to'ldiriladi (bir marta)
  if (opts.count >= 4 && got.length >= 4) { const before = got.length; await review(); if (got.length < before) { fails = Math.min(fails, 1); await fill(); } }
  if (got.length) {
    const out = { title: (title || opts.topic).slice(0, 100), questions: got.slice(0, opts.count) };
    if (out.questions.length < opts.count) out.partial = { got: out.questions.length, want: opts.count };
    if (stats.checked) out.review = stats;
    return out;
  }
  const code = last?.quotaDaily ? 'aiQuota' : last?.status === 429 ? 'aiBusy' : 'aiFailed';
  throw Object.assign(last || new Error('failed'), { code, status: last?.status });
}

// ---------- tarjima ----------
// Tarjima qilinadigan qismlar (indekslar o'zgarmaydi)
function extract(quiz) {
  return {
    title: quiz.title,
    description: quiz.description || '',
    questions: quiz.questions.map((q, i) => {
      const o = { i, text: q.text };
      if (q.options) o.options = q.options;
      if (q.type === 'type') o.accepted = q.accepted;
      if (q.items) o.items = q.items;
      if (q.type === 'scale') { o.low = q.low; o.high = q.high; }
      return o;
    }),
  };
}

function contentHash(quiz) {
  return crypto.createHash('sha256').update(JSON.stringify([quiz.lang || 'uz', extract(quiz)])).digest('hex').slice(0, 16);
}

const str = (v, n) => String(v ?? '').slice(0, n);
const sameLen = (src, out, n) => (Array.isArray(src) ? src.map((x, k) => (Array.isArray(out) && typeof out[k] === 'string' && out[k].trim() ? str(out[k], n) : x)) : undefined);

// AI javobini tekshirib, asl tuzilmaga moslash
function cleanTranslation(src, data) {
  const qs = Array.isArray(data.questions) ? data.questions : [];
  return {
    title: str(data.title || src.title, 100),
    description: str(data.description ?? src.description, 500),
    questions: src.questions.map((s) => {
      const t = qs.find((x) => x && Number(x.i) === s.i) || qs[s.i] || {};
      const o = { text: str(t.text || s.text, 300) };
      if (s.options) o.options = sameLen(s.options, t.options, 120);
      if (s.accepted) o.accepted = [...new Set([...(Array.isArray(t.accepted) ? t.accepted.map((x) => str(x, 40).trim()).filter(Boolean) : []), ...s.accepted])].slice(0, 12);
      if (s.items) o.items = sameLen(s.items, t.items, 80);
      if ('low' in s) { o.low = str(t.low ?? s.low, 40); o.high = str(t.high ?? s.high, 40); }
      return o;
    }),
  };
}

async function translateQuiz(quiz, target) {
  const src = extract(quiz);
  const from = LANG_EN[quiz.lang] || LANG_EN.uz;
  const system = `You are a professional translator for school education materials. Translate faithfully and naturally into ${LANG_EN[target]}.
Keep meaning, difficulty and correctness exactly the same. Do not add, remove or reorder questions, options or items.
Keep numbers, formulas, proper names and code as they are (transliterate names only when there is a standard form).
For "accepted" short answers, give the natural answer(s) in the target language; keep digits as digits.
Output ONLY valid JSON with exactly the same structure and the same "i" values.`;
  const user = `Translate from ${from} to ${LANG_EN[target]}:\n${JSON.stringify(src)}`;
  let last;
  let waited = 0;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return cleanTranslation(src, parseLoose(await complete(system, user, 'translate:' + target)));
    } catch (e) {
      if (e.code === 'aiOff') throw e;
      console.error(`Tarjima urinishi xato (${target}):`, e.name === 'AbortError' ? 'vaqt tugadi' : e.message);
      last = e;
      if (e.quotaDaily) break; // kunlik kvota tugagan — kutish befoyda
      // Daqiqalik tezlik limiti: Google aytgan vaqtcha kutamiz (tarjima fonda ketadi, shoshilish shart emas)
      if (e.status === 429) {
        if (waited >= 3) break;
        waited++;
        attempt--; // limit kutishi urinish hisoblanmaydi
        await sleep(Math.min(60, Math.max(10, e.retryAfter ?? 30)) * 1000);
      }
    }
  }
  throw Object.assign(last || new Error('failed'), { code: last?.quotaDaily ? 'aiQuota' : 'aiFailed', quotaDaily: !!last?.quotaDaily });
}

// Viktorinaning boshqa ikki tilga tarjimasi; eskirmagan bo'lsa qayta qilinmaydi
const running = new Map(); // quizId -> Promise
function ensureTranslations(quiz, save) {
  if (!provider()) return Promise.resolve(null);
  const hash = contentHash(quiz);
  if (quiz.translations && quiz.translations.hash === hash && quiz.translations.status === 'ready') return Promise.resolve(quiz.translations);
  const key = quiz.id + ':' + hash;
  if (running.has(key)) return running.get(key);
  const job = (async () => {
    const targets = Object.keys(LANGS).filter((l) => l !== (quiz.lang || 'uz'));
    // Shu matn uchun avval tayyor bo'lgan tillar qayta tarjima qilinmaydi
    const prev = quiz.translations && quiz.translations.hash === hash ? quiz.translations.langs || {} : {};
    const langs = {};
    let failed = false;
    let quota = false;
    for (const l of targets) {
      if (prev[l]) { langs[l] = prev[l]; continue; }
      try {
        langs[l] = await translateQuiz(quiz, l);
      } catch (e) {
        console.error(`Tarjima xatosi (${l}):`, e.message);
        failed = true;
        if (e.quotaDaily) quota = true;
      }
    }
    quiz.translations = { hash, status: failed ? 'error' : 'ready', reason: quota ? 'quota' : undefined, langs, at: new Date().toISOString() };
    if (save) await save(quiz).catch(() => {});
    return quiz.translations;
  })().finally(() => running.delete(key));
  running.set(key, job);
  return job;
}

function translationState(quiz) {
  if (!provider()) return 'off';
  const hash = contentHash(quiz);
  if ([...running.keys()].some((k) => k === quiz.id + ':' + hash)) return 'working';
  if (!quiz.translations) return 'none';
  if (quiz.translations.hash !== hash) return 'stale';
  return quiz.translations.status;
}

module.exports = {
  status, generateQuiz, translateQuiz, ensureTranslations, translationState, contentHash, cleanTranslation, extract, parseJson, salvage,
  LANGS, geminiKeys, callGemini, _complete: complete, _sameFact: sameFact, _setMock: (fn) => { mockImpl = fn; }, _clearCooldown: () => keyCooldown.clear(),
};
