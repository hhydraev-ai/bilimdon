/* Effektlar: konfetti, raqamlarni sanash, tebranish, mavzu fonlari */
(function () {
  'use strict';

  function confetti(ms = 3500, power = 1) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const c = document.createElement('canvas');
    c.className = 'confetti';
    document.body.appendChild(c);
    const ctx = c.getContext('2d');
    const resize = () => { c.width = innerWidth * devicePixelRatio; c.height = innerHeight * devicePixelRatio; };
    resize();
    const colors = ['#f76707', '#0ca678', '#d6336c', '#4263eb', '#ffb703', '#1098ad', '#ffffff'];
    const N = Math.round(160 * power);
    const parts = Array.from({ length: N }, () => ({
      x: Math.random() * c.width,
      y: -Math.random() * c.height * 0.5,
      vx: (Math.random() - 0.5) * 4 * devicePixelRatio,
      vy: (2 + Math.random() * 4) * devicePixelRatio,
      w: (6 + Math.random() * 8) * devicePixelRatio,
      h: (4 + Math.random() * 6) * devicePixelRatio,
      r: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.3,
      col: colors[Math.floor(Math.random() * colors.length)],
    }));
    const t0 = performance.now();
    function frame(now) {
      const el = now - t0;
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.globalAlpha = el > ms - 600 ? Math.max(0, (ms - el) / 600) : 1;
      for (const p of parts) {
        p.x += p.vx; p.y += p.vy; p.r += p.vr; p.vy += 0.03 * devicePixelRatio;
        if (p.y > c.height + 20 && el < ms - 1200) { p.y = -20; p.x = Math.random() * c.width; p.vy = (2 + Math.random() * 3) * devicePixelRatio; }
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.col; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
      }
      if (el < ms) requestAnimationFrame(frame); else c.remove();
    }
    requestAnimationFrame(frame);
  }

  function countUp(el, from, to, ms = 900) {
    const t0 = performance.now();
    const fmt = (n) => Math.round(n).toLocaleString('ru-RU').replace(/ /g, ' ');
    function f(now) {
      const k = Math.min(1, (now - t0) / ms);
      const e = 1 - Math.pow(1 - k, 3);
      el.textContent = fmt(from + (to - from) * e);
      if (k < 1) requestAnimationFrame(f);
    }
    requestAnimationFrame(f);
  }

  const vibrate = (p) => { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { /* */ } };

  // ---------- mavzular ----------
  const THEMES = ['default', 'newyear', 'space', 'navruz', 'winter', 'ornament', 'sea'];
  function applyTheme(name, look) {
    name = THEMES.includes(name) ? name : 'default';
    THEMES.forEach((t) => document.body.classList.remove('theme-' + t));
    document.body.classList.add('theme-' + name);
    // "Daftar" — Quizaru'ning asosiy qiyofasi: o'yin sahifalarida har qanday mavzu shu qog'oz asosida chiqadi,
    // mavzu esa faqat o'z bezaklarini (stiker ko'rinishida) qo'shadi.
    const daftar = document.body.classList.contains('player') || document.body.classList.contains('host');
    document.body.classList.toggle('daftar', daftar);
    // Sahifa chegarasidan tashqari (tortganda) ko'rinadigan rang mavzuga mos bo'lsin
    const BASE = { default: '#f9fbff', newyear: '#0b1437', space: '#0b0d26', navruz: '#0b4f3c', winter: '#2f6fae', ornament: '#0f2d5c', sea: '#073b4c' };
    document.documentElement.style.backgroundColor = daftar ? '#f9fbff' : BASE[name];
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', daftar ? '#f9fbff' : BASE[name]);
    let layer = document.getElementById('bgfx');
    if (!layer) {
      layer = document.createElement('div');
      layer.id = 'bgfx';
      layer.setAttribute('aria-hidden', 'true');
      document.body.prepend(layer);
    }
    layer.innerHTML = '';
    layer.style.backgroundImage = '';
    if (look && look.bgImage) {
      layer.classList.add('custom');
      layer.style.backgroundImage = daftar
        ? `linear-gradient(rgba(249,251,255,.86), rgba(249,251,255,.9)), url("${look.bgImage}")`
        : `linear-gradient(rgba(5,20,25,.55), rgba(5,20,25,.7)), url("${look.bgImage}")`;
      return;
    }
    layer.classList.remove('custom');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Mavzu bezaklari: [tasvir, harakat, soni, o'lcham min..max]
    const DECO = {
      default: [],
      newyear: [['snowflake', 'fall', 11, 16, 44], ['glowing-star', 'twinkle', 5, 22, 46], ['wrapped-gift', 'fall', 3, 42, 58], ['sparkler', 'float', 2, 40, 54], ['bell', 'float', 1, 34, 44], ['christmas-tree', 'corner-l', 1, 150, 150], ['snowman', 'corner-r', 1, 120, 120]],
      space: [['ringed-planet', 'float', 1, 170, 170], ['rocket', 'float', 1, 90, 90], ['glowing-star', 'float', 3, 34, 54], ['star', 'float', 4, 22, 36]],
      navruz: [['tulip', 'fall', 4, 40, 64], ['cherry-blossom', 'fall', 5, 32, 52], ['sunflower', 'fall', 2, 44, 64], ['four-leaf-clover', 'fall', 2, 32, 44]],
      winter: [['snowflake', 'fall', 12, 24, 58]],
      ornament: [['sparkles', 'float', 4, 30, 46]],
      sea: [['tropical-fish', 'swim', 4, 54, 80], ['whale', 'swim', 1, 130, 130], ['bubbles', 'rise', 6, 30, 56], ['spiral-shell', 'float', 1, 64, 64]],
    }[name] || [];
    if (!reduce) {
      DECO.forEach(([slug, move, count, min, max]) => {
        // Daftarda bezaklar — faqat o'zimizning stikerlar, kamroq va sokinroq
        const stk = daftar && window.STICKERS && window.STICKERS.has(slug);
        if (daftar && !stk) return;
        if (daftar) count = Math.min(count, move === 'fall' ? 4 : 2);
        for (let i = 0; i < count; i++) {
          let img;
          if (stk) {
            img = document.createElement('span');
            img.innerHTML = window.STICKERS.svg(slug, 64);
          } else {
            img = document.createElement('img');
            img.src = '/img/3d/' + slug + '.webp';
            img.alt = '';
          }
          img.className = 'deco ' + move;
          const size = Math.round(min + Math.random() * (max - min));
          img.style.width = img.style.height = size + 'px';
          if (move === 'corner-l' || move === 'corner-r') {
            img.className = 'deco corner ' + (move === 'corner-l' ? 'corner-l' : 'corner-r');
            img.style.animationDelay = -Math.random() * 4 + 's';
          } else if (move === 'twinkle') {
            img.style.left = Math.random() * 92 + '%';
            img.style.top = Math.random() * 80 + '%';
            img.style.animationDuration = 2.4 + Math.random() * 2.6 + 's';
            img.style.animationDelay = -Math.random() * 4 + 's';
          } else if (move === 'swim') {
            img.style.top = 10 + Math.random() * 75 + '%';
            img.style.animationDuration = 22 + Math.random() * 18 + 's';
            img.style.animationDelay = -Math.random() * 30 + 's';
          } else if (move === 'float') {
            img.style.left = Math.random() * 92 + '%';
            img.style.top = Math.random() * 85 + '%';
            img.style.animationDelay = -Math.random() * 7 + 's';
            if (slug === 'ringed-planet') { img.style.left = 'auto'; img.style.right = '3%'; img.style.top = 'auto'; img.style.bottom = '6%'; }
            if (slug === 'rocket') { img.style.left = '5%'; img.style.top = '62%'; }
            if (slug === 'spiral-shell') { img.style.left = '4%'; img.style.top = 'auto'; img.style.bottom = '3%'; }
          } else {
            img.style.left = Math.random() * 95 + '%';
            img.style.animationDuration = 12 + Math.random() * 14 + 's';
            img.style.animationDelay = -Math.random() * 25 + 's';
          }
          layer.appendChild(img);
        }
      });
    }
    if (name === 'space') layer.insertAdjacentHTML('beforeend', '<b class="stars s1"></b><b class="stars s2"></b>');
  }

  window.FX = { confetti, countUp, vibrate, applyTheme, THEMES };
})();
