/* Fon musiqasi: Tanner Helland'ning asl kompozitsiyalari (CC BY 4.0,
   https://github.com/tannerhelland/free-music — /audio/LICENSE-tanner-helland-CC-BY-4.0.md).
   Holatlar: lobby (oddiy tezlik), question (biroz tezroq), stop. Podiumda tantanali kuy. */
(function () {
  'use strict';
  const TRACKS = {
    calm: { src: '/audio/calm.mp3', title: 'Daybreak' },
    energy: { src: '/audio/energy.mp3', title: 'Syntheticity' },
    oriental: { src: '/audio/oriental.mp3', title: 'King of the Desert' },
  };
  let volume = Number(localStorage.getItem('bd.vol') ?? 0.6);
  let track = 'calm';
  let state = 'stop';
  let el = null;
  let podiumEl = null;
  let fadeTimer = null;
  let ctx = null;

  function audio() {
    if (!el) {
      el = new Audio();
      el.loop = true;
      el.preload = 'auto';
      el.preservesPitch = true;
    }
    return el;
  }

  // Ovozni silliq o'zgartirish
  function fadeTo(a, target, ms = 600, done) {
    clearInterval(fadeTimer);
    const start = a.volume;
    const t0 = performance.now();
    fadeTimer = setInterval(() => {
      const k = Math.min(1, (performance.now() - t0) / ms);
      a.volume = Math.max(0, Math.min(1, start + (target - start) * k));
      if (k >= 1) { clearInterval(fadeTimer); if (done) done(); }
    }, 30);
  }

  const Music = {
    tracks: Object.keys(TRACKS),
    title: (t) => (TRACKS[t] ? TRACKS[t].title : ''),
    play(tr, st = 'lobby') {
      if (tr === 'off') { Music.stop(); track = 'off'; return; }
      const next = TRACKS[tr] ? tr : 'calm';
      const a = audio();
      if (podiumEl) { podiumEl.pause(); podiumEl = null; }
      const changed = next !== track || !a.src || a.paused;
      track = next;
      state = st;
      a.playbackRate = st === 'question' ? 1.07 : 1;
      if (changed) {
        if (!a.src.endsWith(TRACKS[track].src)) a.src = TRACKS[track].src;
        a.volume = 0;
        const p = a.play();
        if (p && p.catch) p.catch(() => { /* brauzer avtomatik ijroga ruxsat bermasa — keyingi bosishda */ });
        fadeTo(a, volume, 800);
      }
    },
    setState(st) {
      if (track === 'off') return;
      if (st === 'stop') return Music.stop();
      Music.play(track, st);
    },
    stop() {
      state = 'stop';
      if (el && !el.paused) fadeTo(el, 0, 500, () => el.pause());
    },
    get volume() { return volume; },
    setVolume(v) {
      volume = Math.min(1, Math.max(0, v));
      localStorage.setItem('bd.vol', String(volume));
      if (el && !el.paused) { clearInterval(fadeTimer); el.volume = volume; }
      if (podiumEl) podiumEl.volume = volume;
    },
    // Podium oldidan baraban (qisqa ovoz effekti, brauzerda yaratiladi)
    drumroll(sec = 2.4) {
      if (track === 'off') return;
      Music.stop();
      try {
        ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
        ctx.resume();
        const len = Math.floor(ctx.sampleRate * 0.5);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        const t0 = ctx.currentTime;
        for (let x = 0; x < sec; x += 0.045) {
          const s = ctx.createBufferSource();
          s.buffer = buf;
          const f = ctx.createBiquadFilter();
          f.type = 'bandpass';
          f.frequency.value = 900;
          const g = ctx.createGain();
          g.gain.setValueAtTime((0.05 + (x / sec) * 0.25) * volume, t0 + x);
          g.gain.exponentialRampToValueAtTime(0.0001, t0 + x + 0.05);
          s.connect(f).connect(g).connect(ctx.destination);
          s.start(t0 + x);
          s.stop(t0 + x + 0.06);
        }
      } catch (e) { /* ovozsiz ham ishlaydi */ }
    },
    // Tantanali kuy (podium)
    fanfare() {
      if (track === 'off') return;
      if (el) el.pause();
      podiumEl = new Audio('/audio/podium.mp3');
      podiumEl.volume = volume;
      const p = podiumEl.play();
      if (p && p.catch) p.catch(() => {});
    },
  };
  window.Music = Music;
})();
