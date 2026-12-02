'use strict';
// "Google bilan kirish": brauzer Google'dan ID token (JWT) oladi, server uni Google'ning ochiq kalitlari bilan tekshiradi.
// Talablar: imzo RS256 va Google kaliti bilan to'g'ri, aud = bizning Client ID, iss = accounts.google.com, muddati o'tmagan.
const crypto = require('crypto');

const CERTS_URL = 'https://www.googleapis.com/oauth2/v3/certs';
let cache = { keys: null, until: 0 };
let fetchKeys = async () => {
  const r = await fetch(CERTS_URL);
  if (!r.ok) throw new Error('google certs ' + r.status);
  const m = /max-age=(\d+)/.exec(r.headers.get('cache-control') || '');
  const body = await r.json();
  return { keys: body.keys || [], ttl: m ? Number(m[1]) * 1000 : 3600e3 };
};

async function keys(force) {
  if (!force && cache.keys && Date.now() < cache.until) return cache.keys;
  const { keys: k, ttl } = await fetchKeys();
  cache = { keys: k, until: Date.now() + ttl };
  return k;
}

const b64json = (s) => JSON.parse(Buffer.from(s, 'base64url').toString('utf8'));

async function verifyIdToken(token, clientId) {
  const parts = String(token || '').split('.');
  if (parts.length !== 3) throw new Error('format');
  const header = b64json(parts[0]);
  const payload = b64json(parts[1]);
  if (header.alg !== 'RS256') throw new Error('alg');
  let jwk = (await keys(false)).find((k) => k.kid === header.kid);
  if (!jwk) jwk = (await keys(true)).find((k) => k.kid === header.kid); // kalitlar almashgan bo'lishi mumkin
  if (!jwk) throw new Error('kid');
  const pub = crypto.createPublicKey({ key: jwk, format: 'jwk' });
  const ok = crypto.verify('RSA-SHA256', Buffer.from(parts[0] + '.' + parts[1]), pub, Buffer.from(parts[2], 'base64url'));
  if (!ok) throw new Error('signature');
  if (!['accounts.google.com', 'https://accounts.google.com'].includes(payload.iss)) throw new Error('iss');
  if (payload.aud !== clientId) throw new Error('aud');
  if (!(Number(payload.exp) > Date.now() / 1000 - 60)) throw new Error('exp');
  if (!payload.sub) throw new Error('sub');
  if (payload.email && payload.email_verified === false) throw new Error('email');
  return payload;
}

// Testlar uchun: kalit manbasini almashtirish
function _setKeySource(fn) {
  fetchKeys = fn;
  cache = { keys: null, until: 0 };
}

module.exports = { verifyIdToken, _setKeySource };
