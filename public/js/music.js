/* Generativ musiqa (WebAudio): o'zimiz yozgan uchta kuy — sokin, shiddatli, sharqona.
   Holatlar: lobby (to'liq), question (tezroq), stop. Baraban va fanfara — podium uchun. */
(function () {
  'use strict';
  let ctx = null;
  let master = null;
  let volume = Number(localStorage.getItem('bd.vol') ?? 0.6);
  let track = 'calm';
  let state = 'stop';
  let step = 0;
  let nextTime = 0;
  let timer = null;

  const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

  function ensure() {
    if (ctx) return true;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = volume * 0.5;
      const comp = ctx.createDynamicsCompressor();
      master.connect(comp).connect(ctx.destination);
      return true;
    } catch (e) { return false; }
  }

  function note(freq, t, dur, { type = 'triangle', vol = 0.12, attack = 0.01, filter = null, glide = null } = {}) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (glide) o.frequency.exponentialRampToValueAtTime(glide, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let node = o;
    if (filter) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(filter, t);
      f.frequency.exponentialRampToValueAtTime(Math.max(200, filter / 4), t + dur);
      o.connect(f);
      node = f;
    }
    node.connect(g).connect(master);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  let noiseBuf = null;
  function noise(t, dur, { vol = 0.08, hp = 6000, bp = null } = {}) {
    if (!noiseBuf) {
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = bp ? 'bandpass' : 'highpass';
    f.frequency.value = bp || hp;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(master);
    s.start(t);
    s.stop(t + dur + 0.02);
  }

  function kick(t, vol = 0.5) { note(150, t, 0.25, { type: 'sine', vol, glide: 45 }); }

  // ---------- kuylar (16 qadam = 1 takt, 4 takt aylanadi) ----------
  const TRACKS = {
    calm: {
      bpm: 92,
      play(s, t, d, fast) {
        const bar = Math.floor(s / 16) % 4;
        const i = s % 16;
        const roots = [60, 57, 53, 55]; // C, Am, F, G
        const chord = [[0, 4, 7], [0, 3, 7], [0, 4, 7], [0, 4, 7]][bar].map((x) => x + roots[bar]);
        if (i === 0) chord.forEach((n) => note(midi(n - 12), t, d * 15, { type: 'sine', vol: 0.05, attack: 0.3 }));
        if (i % 2 === 0) note(midi(chord[(i / 2) % 3] + (i % 8 === 6 ? 12 : 0)), t, d * 2.5, { vol: 0.06 });
        if (i === 0 || i === 8) note(midi(roots[bar] - 24), t, d * 6, { type: 'sine', vol: 0.12 });
        if (fast && i % 4 === 2) noise(t, 0.04, { vol: 0.03 });
        const melody = [72, 0, 76, 0, 79, 0, 76, 74, 72, 0, 0, 69, 72, 0, 74, 0];
        if (bar % 2 === 1 && melody[i]) note(midi(melody[i] - (bar === 3 ? 2 : 0)), t, d * 2, { type: 'sine', vol: 0.05 });
      },
    },
    energy: {
      bpm: 126,
      play(s, t, d, fast) {
        const bar = Math.floor(s / 16) % 4;
        const i = s % 16;
        const roots = [45, 45, 41, 43]; // Am Am F G
        if (i % 4 === 0) kick(t, 0.45);
        if (i % 4 === 2) noise(t, 0.05, { vol: 0.05 });
        if (i === 4 || i === 12) noise(t, 0.15, { vol: 0.07, bp: 1800 });
        if (i % 2 === 1) note(midi(roots[bar] + (i % 4 === 3 ? 12 : 0)), t, d * 0.9, { type: 'sawtooth', vol: 0.06, filter: 1400 });
        const arp = [0, 3, 7, 12, 7, 3, 0, 3, 7, 12, 15, 12, 7, 3, 7, 10];
        const third = bar >= 2 ? 4 : 3;
        const n = roots[bar] + 24 + arp[i] + (arp[i] === 3 || arp[i] === 15 ? third - 3 : 0);
        if (fast || i % 2 === 0) note(midi(n), t, d * 0.8, { type: 'square', vol: 0.03, filter: 3000 });
      },
    },
    oriental: {
      bpm: 104,
      play(s, t, d, fast) {
        const i = s % 16;
        const bar = Math.floor(s / 16) % 4;
        // Hijoz ladiga yaqin tovushqator: D Eb F# G A Bb C D
        const scale = [62, 63, 66, 67, 69, 70, 72, 74];
        if (i === 0) note(midi(50), t, d * 16, { type: 'sawtooth', vol: 0.025, filter: 500, attack: 0.4 }); // burdun
        // doira: dum (past) va tak (baland)
        if ([0, 6, 8].includes(i)) note(110, t, 0.18, { type: 'sine', vol: 0.3, glide: 70 });
        if ([3, 11, 14].includes(i) || (fast && i % 2 === 1)) noise(t, 0.06, { vol: 0.06, bp: 3500 });
        if (i === 12) noise(t, 0.1, { vol: 0.05, bp: 2500 });
        const phrase = [
          [0, -1, 1, 2, 3, -1, 2, 1, 2, -1, 1, 0, 1, -1, -1, -1],
          [3, -1, 4, 5, 4, -1, 3, 2, 3, -1, 2, 1, 2, -1, -1, -1],
          [4, 5, 6, -1, 7, -1, 6, 5, 4, -1, 3, 2, 3, -1, 4, -1],
          [3, 2, 1, -1, 2, 1, 0, -1, 1, -1, 0, -1, 0, -1, -1, -1],
        ][bar][i];
        if (phrase >= 0) note(midi(scale[phrase]), t, d * 1.6, { type: 'sawtooth', vol: 0.05, filter: 2600, attack: 0.004 }); // dutorga o'xshash chertish
      },
    },
  };

  function scheduler() {
    if (!ctx || state === 'stop') return;
    const tr = TRACKS[track];
    const fast = state === 'question';
    const d = 60 / (tr.bpm * (fast ? 1.15 : 1)) / 4;
    while (nextTime < ctx.currentTime + 0.12) {
      tr.play(step, nextTime, d, fast);
      nextTime += d;
      step++;
    }
    timer = setTimeout(scheduler, 25);
  }

  const Music = {
    tracks: Object.keys(TRACKS),
    play(tr, st = 'lobby') {
      if (tr === 'off') { Music.stop(); track = 'off'; return; }
      if (!ensure()) return;
      ctx.resume();
      const changed = tr !== track || state === 'stop';
      track = TRACKS[tr] ? tr : 'calm';
      state = st;
      if (changed) {
        clearTimeout(timer);
        step = 0;
        nextTime = ctx.currentTime + 0.05;
        scheduler();
      }
    },
    setState(st) {
      if (track === 'off') return;
      if (st === 'stop') return Music.stop();
      Music.play(track, st);
    },
    stop() {
      state = 'stop';
      clearTimeout(timer);
    },
    get volume() { return volume; },
    setVolume(v) {
      volume = Math.min(1, Math.max(0, v));
      localStorage.setItem('bd.vol', String(volume));
      if (master) master.gain.setTargetAtTime(volume * 0.5, ctx.currentTime, 0.05);
    },
    // Podium oldidan baraban
    drumroll(sec = 2.5) {
      if (!ensure() || track === 'off') return;
      ctx.resume();
      const t0 = ctx.currentTime;
      for (let x = 0; x < sec; x += 0.045) noise(t0 + x, 0.05, { vol: 0.02 + (x / sec) * 0.08, bp: 900 });
      kick(t0 + sec, 0.6);
      noise(t0 + sec, 0.8, { vol: 0.12, hp: 5000 });
    },
    fanfare() {
      if (!ensure() || track === 'off') return;
      const t0 = ctx.currentTime + 0.05;
      [[60, 0], [64, 0.15], [67, 0.3], [72, 0.45], [67, 0.7], [72, 0.85]].forEach(([n, at]) => note(midi(n), t0 + at, at > 0.8 ? 0.9 : 0.22, { type: 'square', vol: 0.06, filter: 4000 }));
      [48, 55, 60].forEach((n) => note(midi(n), t0 + 0.85, 1.2, { type: 'sawtooth', vol: 0.04, filter: 2000 }));
    },
  };
  window.Music = Music;
})();
