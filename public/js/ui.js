/* Umumiy yordamchilar: element yaratish, ikonlar, ranglar, ovoz, vaqt */
(function () {
  'use strict';

  // h('div', {class:'x', onclick: fn}, 'matn', child) — matnlar har doim textNode (xavfsiz)
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v === null || v === undefined || v === false) continue;
        if (k === 'class') el.className = v;
        else if (k === 'style' && typeof v === 'object') {
          for (const [sk, sv] of Object.entries(v)) {
            if (sk.startsWith('--')) el.style.setProperty(sk, sv); // CSS o'zgaruvchilari
            else el.style[sk] = sv;
          }
        }
        else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
        else if (k === 'html') el.innerHTML = v; // faqat ichki SVG ikonlar uchun
        else if (k in el && k !== 'list' && k !== 'type') el[k] = v;
        else el.setAttribute(k, v === true ? '' : v);
      }
    }
    append(el, kids);
    return el;
  }
  function append(el, kids) {
    for (const k of kids.flat(Infinity)) {
      if (k === null || k === undefined || k === false) continue;
      el.appendChild(k instanceof Node ? k : document.createTextNode(String(k)));
    }
    return el;
  }
  const $ = (s, root = document) => root.querySelector(s);
  const clear = (el) => { while (el.firstChild) el.removeChild(el.firstChild); return el; };

  // Javob variantlari: rang + ikon (o'zimizning to'plam)
  const COLORS = ['#e8590c', '#099268', '#d6336c', '#4263eb', '#a87100', '#0c8599'];
  const ICON_PATHS = {
    star: 'M12 2.2l2.9 6.6 7.1.7-5.4 4.8 1.6 7.1L12 17.7l-6.2 3.7 1.6-7.1L2 9.5l7.1-.7z',
    heart: 'M12 21.2l-1.4-1.3C5.4 15.2 2 12.1 2 8.3 2 5.2 4.4 2.8 7.5 2.8c1.7 0 3.4.8 4.5 2.1 1.1-1.3 2.8-2.1 4.5-2.1 3.1 0 5.5 2.4 5.5 5.5 0 3.8-3.4 6.9-8.6 11.6z',
    bolt: 'M13.5 1.5L4 14h6.5l-1.5 8.5L19 9.5h-6.5z',
    moon: 'M20.5 14.6A8.7 8.7 0 019.4 3.5a8.7 8.7 0 1011.1 11.1z',
    drop: 'M12 2.2s7.2 7.8 7.2 12.8a7.2 7.2 0 01-14.4 0c0-5 7.2-12.8 7.2-12.8z',
    hex: 'M12 1.8l8.8 5.1v10.2L12 22.2l-8.8-5.1V6.9z',
  };
  const SHAPES = ['star', 'heart', 'bolt', 'moon', 'drop', 'hex'];
  const svgIcon = (name, cls = 'shape') =>
    h('span', { class: cls, html: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON_PATHS[name]}" fill="currentColor"/></svg>` });
  const shapeFor = (pos) => svgIcon(SHAPES[pos % 6]);

  // Savol turlari ikonlari (oddiy chiziqli)
  const TYPE_ICONS = {
    quiz: '<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/><rect x="13" y="13" width="8" height="8" rx="2"/>',
    truefalse: '<path d="M4 12l4 4 8-9"/><path d="M15 15l5 5M20 15l-5 5"/>',
    type: '<rect x="2" y="6" width="20" height="12" rx="3"/><path d="M6 10v4M10 12h6"/>',
    puzzle: '<path d="M4 6h12M4 12h16M4 18h9"/><path d="M19 4l2 2-2 2"/>',
    slider: '<path d="M3 12h18"/><circle cx="14" cy="12" r="3.2"/>',
    pin: '<path d="M12 22s7-6.4 7-12a7 7 0 10-14 0c0 5.6 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>',
    poll: '<path d="M5 20V10M12 20V4M19 20v-7"/>',
    scale: '<path d="M3 17h18"/><path d="M5 17v-3M9 17v-5M13 17v-7M17 17v-9M21 17V6"/>',
    wordcloud: '<path d="M7 18a4.5 4.5 0 01-.6-9 6 6 0 0111.5 1.5A3.8 3.8 0 0117.5 18z"/>',
    open: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
    slide: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
  };
  const typeIcon = (t) =>
    h('span', { class: 'ticon', html: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TYPE_ICONS[t] || ''}</svg>` });

  // ---------- ovoz (WebAudio, o'zimiz sintez qilamiz) ----------
  let actx = null;
  let muted = localStorage.getItem('bd.muted') === '1';
  function tone(freq, dur = 0.12, type = 'sine', vol = 0.15, delay = 0) {
    if (muted) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const t0 = actx.currentTime + delay;
      const o = actx.createOscillator();
      const g = actx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g).connect(actx.destination);
      o.start(t0);
      o.stop(t0 + dur + 0.02);
    } catch (e) { /* ovoz bo'lmasa ham ishlaydi */ }
  }
  // Yog'och bolg'acha zarbasi (ksilofon/marimba) — modal sintez
  function mallet(freq, delay = 0, vol = 0.16, dur = 0.7) {
    if (muted) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const t0 = actx.currentTime + delay;
      [[1, 1, dur], [3.93, 0.28, dur * 0.35], [9.2, 0.08, dur * 0.15]].forEach(([r, a, d]) => {
        const o = actx.createOscillator();
        const g = actx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(freq * r, t0);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(vol * a, t0 + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
        o.connect(g).connect(actx.destination);
        o.start(t0);
        o.stop(t0 + d + 0.05);
      });
    } catch (e) { /* ovoz bo'lmasa ham ishlaydi */ }
  }
  // Qog'oz stiker yopishishi: qisqa "shap" + yumshoq zarb
  function slap(vol = 0.22) {
    if (muted) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const t0 = actx.currentTime;
      const len = Math.floor(actx.sampleRate * 0.09);
      const buf = actx.createBuffer(1, len, actx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
      const src = actx.createBufferSource();
      src.buffer = buf;
      const f = actx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 1800;
      const g = actx.createGain();
      g.gain.value = vol;
      src.connect(f).connect(g).connect(actx.destination);
      src.start(t0);
      tone(140, 0.08, 'sine', vol * 0.6);
    } catch (e) { /* */ }
  }
  const sound = {
    tick: () => mallet(1568, 0, 0.05, 0.12),
    go: () => { mallet(523); mallet(659, 0.1); mallet(784, 0.2); mallet(1046, 0.3, 0.18, 0.9); },
    good: () => { mallet(784, 0, 0.18); mallet(1175, 0.1, 0.18, 0.9); },
    bad: () => { mallet(330, 0, 0.16, 0.5); mallet(247, 0.14, 0.16, 0.8); },
    join: () => { slap(); mallet(1318, 0.05, 0.06, 0.25); },
    end: () => [523, 659, 784, 1046, 1318].forEach((f, i) => mallet(f, i * 0.11, 0.16, 1.1)),
    get muted() { return muted; },
    set muted(v) { muted = !!v; localStorage.setItem('bd.muted', muted ? '1' : '0'); },
    unlock() { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); actx.resume(); } catch (e) { /* */ } },
  };

  // ---------- vaqt (server soati bilan moslash) ----------
  let offset = 0;
  const clock = {
    sync(serverNow) { if (serverNow) offset = serverNow - Date.now(); },
    now() { return Date.now() + offset; },
    left(endsAt) { return Math.max(0, endsAt - clock.now()); },
  };

  // Taymer: elementni har 200ms yangilaydi
  function countdown(endsAt, total, onTick, onDone) {
    let lastSec = null;
    let done = false;
    const step = () => {
      if (done) return;
      const ms = clock.left(endsAt);
      const sec = Math.ceil(ms / 1000);
      onTick(sec, ms / (total * 1000), sec !== lastSec);
      lastSec = sec;
      if (ms <= 0) { done = true; if (onDone) onDone(); return; }
      t = setTimeout(step, 200);
    };
    let t = setTimeout(step, 0);
    return () => { done = true; clearTimeout(t); };
  }

  function toast(msg, kind = '', ms = 2600) {
    let box = $('#toasts');
    if (!box) { box = h('div', { id: 'toasts' }); document.body.appendChild(box); }
    const el = h('div', { class: 'toast ' + kind, role: 'status' }, msg);
    box.appendChild(el);
    setTimeout(() => el.classList.add('out'), ms);
    setTimeout(() => el.remove(), ms + 400);
  }

  const fmt = (n) => Number(n || 0).toLocaleString('ru-RU').replace(/ /g, ' ');

  function readFileAsDataURL(file, maxW = 1600) {
    return new Promise((resolve, reject) => {
      if (!file) return reject(new Error('no file'));
      if (file.type === 'image/svg+xml' || file.type === 'image/gif') {
        const fr = new FileReader();
        fr.onload = () => resolve(fr.result);
        fr.onerror = reject;
        return fr.readAsDataURL(file);
      }
      // Katta rasmlarni kichraytiramiz
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        const k = Math.min(1, maxW / img.naturalWidth);
        const c = document.createElement('canvas');
        c.width = Math.round(img.naturalWidth * k);
        c.height = Math.round(img.naturalHeight * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = (e) => { URL.revokeObjectURL(url); reject(e); };
      img.src = url;
    });
  }

  function imageAspect(src) {
    return new Promise((resolve) => {
      const i = new Image();
      i.onload = () => resolve(i.naturalWidth / i.naturalHeight || 1.5);
      i.onerror = () => resolve(1.5);
      i.src = src;
    });
  }

  function download(name, text, mime = 'text/plain') {
    const blob = new Blob([text], { type: mime + ';charset=utf-8' });
    const a = h('a', { href: URL.createObjectURL(blob), download: name });
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  function logo() {
    return h('a', { class: 'logo', href: '/', 'aria-label': 'Quizaru by Fayziyev' },
      h('span', { class: 'logo-mark', html: '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="13" r="9" fill="#ffb703"/><rect x="11.5" y="23" width="9" height="3.2" rx="1.6" fill="#ffb703"/><rect x="12.5" y="27.2" width="7" height="2.6" rx="1.3" fill="#ffb703"/><path d="M12.5 13.5l2.5 2.5 4.8-5.2" stroke="#0b2e33" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>' }),
      h('span', { class: 'logo-text' },
        h('span', { class: 'logo-word' }, 'Quizaru'),
        h('span', { class: 'logo-by' }, 'by Fayziyev')));
  }

  // O'qituvchi kirganini tekshirish; kirmagan bo'lsa — kirish sahifasiga
  let me = null;
  async function requireUser() {
    if (me) return me;
    const r = await fetch('/api/auth/me', { credentials: 'same-origin' }).catch(() => null);
    if (!r || r.status === 401) {
      location.href = '/login?next=' + encodeURIComponent(location.pathname + location.search);
      return new Promise(() => {});
    }
    me = (await r.json()).user;
    return me;
  }
  async function api(method, url, body) {
    const res = await fetch(url, {
      method,
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (res.status === 401) {
      location.href = '/login?next=' + encodeURIComponent(location.pathname + location.search);
      throw new Error('login');
    }
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || res.statusText);
    return res.json();
  }
  // Yuqori paneldagi o'qituvchi menyusi
  function userMenu(user) {
    const tt = window.t || ((k) => k);
    return h('details', { class: 'user-menu' },
      h('summary', { class: 'user-chip' }, h('span', { class: 'user-ava' }, (user.name || '?').trim().charAt(0).toUpperCase()), h('span', { class: 'user-name' }, user.name)),
      h('div', { class: 'menu' },
        h('p', { class: 'muted small', style: { margin: '6px 12px' } }, user.email),
        h('a', { href: '/dashboard' }, tt('dashboard')),
        h('a', { href: '/library' }, tt('myQuizzes')),
        h('a', { href: '/discover' }, tt('discover')),
        h('button', { onclick: async () => { await fetch('/api/auth/logout', { method: 'POST' }); location.href = '/'; } }, tt('logout'))));
  }

  window.UI = { h, append, $, clear, COLORS, SHAPES, shapeFor, svgIcon, typeIcon, sound, clock, countdown, toast, fmt, readFileAsDataURL, imageAspect, download, logo, requireUser, api, userMenu };
})();
