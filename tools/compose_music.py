#!/usr/bin/env python3
"""Quizaru'ning o'z musiqasi — notalar shu faylda yozilgan, tovush kod bilan sintez qilinadi.
Hech qanday tayyor sempl yoki boshqa muallifning kuyi ishlatilmagan.

    python3 tools/compose_music.py            # public/audio/*.mp3 ni qayta yaratadi

Asboblar: marimba/ksilofon (modal sintez), chertma tor (Karplus-Strong), qo'ng'iroqcha,
doira (dum/tak), shaqildoq, qarsak, yumshoq bas. Kuylar: Tanaffus (calm), Qo'ng'iroq (energy),
Sharqona (oriental), Besh! (podium).
"""
import os
import subprocess
import sys
import numpy as np

SR = 44100
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'audio')
rng = np.random.default_rng(7)


def midi(n):
    return 440.0 * 2 ** ((n - 69) / 12)


# ---------------- asboblar ----------------
def marimba(f, dur, vel=1.0, bright=1.0):
    n = int(SR * max(dur, 0.35) * 1.6)
    t = np.arange(n) / SR
    parts = [(1.0, 1.0, 3.2), (3.93, 0.32 * bright, 9.0), (9.25, 0.12 * bright, 18.0)]
    y = sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-d * t) for r, a, d in parts)
    click = rng.standard_normal(n) * np.exp(-t * 400) * 0.08 * bright
    y = (y + click) * np.minimum(1, t * 600)
    return y * vel * 0.32


def xylo(f, dur, vel=1.0):
    n = int(SR * 0.9)
    t = np.arange(n) / SR
    y = np.sin(2 * np.pi * f * t) * np.exp(-6 * t) + 0.45 * np.sin(2 * np.pi * f * 3.0 * t) * np.exp(-14 * t) \
        + 0.18 * np.sin(2 * np.pi * f * 6.1 * t) * np.exp(-26 * t)
    y += rng.standard_normal(n) * np.exp(-t * 700) * 0.1
    return y * np.minimum(1, t * 900) * vel * 0.3


def glock(f, dur, vel=1.0):
    n = int(SR * 1.6)
    t = np.arange(n) / SR
    y = np.sin(2 * np.pi * f * t) * np.exp(-2.2 * t) + 0.35 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-5 * t) \
        + 0.15 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-9 * t)
    return y * np.minimum(1, t * 1500) * vel * 0.16


def pluck(f, dur, vel=1.0, bright=0.5):
    """Karplus-Strong chertma tor (ukulele/dutor)."""
    n = int(SR * max(dur, 0.25) * 1.4) + 200
    p = max(2, int(SR / f))
    buf = rng.uniform(-1, 1, p)
    # yumshoqroq hujum
    buf = np.convolve(buf, np.ones(3) / 3, mode='same')
    out = np.zeros(n)
    decay = 0.996
    mix = 0.5 + 0.45 * bright
    idx = 0
    for i in range(n):
        v = buf[idx]
        nxt = buf[(idx + 1) % p]
        buf[idx] = decay * (mix * v + (1 - mix) * nxt)
        out[i] = v
        idx = (idx + 1) % p
    t = np.arange(n) / SR
    env = np.exp(-t * (1.2 / max(dur, 0.2)))
    return out * env * vel * 0.28


def bass(f, dur, vel=1.0):
    n = int(SR * (dur + 0.15))
    t = np.arange(n) / SR
    y = np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * 2 * f * t) + 0.08 * np.sin(2 * np.pi * 3 * f * t)
    env = np.minimum(1, t * 80) * np.exp(-t * 2.5)
    env[-int(SR * 0.15):] *= np.linspace(1, 0, int(SR * 0.15))
    return y * env * vel * 0.33


def kick(vel=1.0):
    n = int(SR * 0.35)
    t = np.arange(n) / SR
    f = 55 + 70 * np.exp(-t * 30)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-t * 9) * vel * 0.5


def dum(vel=1.0):
    """Doira — past 'dum'."""
    n = int(SR * 0.5)
    t = np.arange(n) / SR
    f = 95 + 40 * np.exp(-t * 25)
    ph = 2 * np.pi * np.cumsum(f) / SR
    y = np.sin(ph) * np.exp(-t * 7) + rng.standard_normal(n) * np.exp(-t * 60) * 0.15
    # doira halqalari (jingle)
    j = rng.standard_normal(n) * np.exp(-t * 18) * 0.12
    j = np.diff(np.concatenate([[0], j]))
    return (y + j) * vel * 0.45


def tak(vel=1.0):
    """Doira — chekkadagi 'tak' va halqalar."""
    n = int(SR * 0.3)
    t = np.arange(n) / SR
    y = (np.sin(2 * np.pi * 420 * t) + 0.4 * np.sin(2 * np.pi * 690 * t)) * np.exp(-t * 38) * 0.5
    noise = rng.standard_normal(n)
    hi = np.diff(np.concatenate([[0], noise]))
    hi = np.convolve(hi, np.ones(4) / 4, mode='same')  # halqalar — yumshoqroq, keskin emas
    y += hi * np.exp(-t * 30) * 0.05
    return y * vel * 0.38


def shaker(vel=1.0):
    n = int(SR * 0.09)
    t = np.arange(n) / SR
    noise = rng.standard_normal(n)
    hi = np.diff(np.concatenate([[0], noise]))
    env = np.sin(np.pi * np.minimum(1, t / 0.09)) ** 2
    return hi * env * vel * 0.06


def clap(vel=1.0):
    n = int(SR * 0.25)
    t = np.arange(n) / SR
    noise = rng.standard_normal(n)
    bp = np.diff(np.concatenate([[0], noise]))
    env = np.zeros(n)
    for off in (0, 0.011, 0.022):
        i = int(off * SR)
        env[i:] += np.exp(-(t[: n - i]) * 70)
    env += np.exp(-t * 18) * 0.4
    return bp * env * vel * 0.12


def woodblock(vel=1.0, f=900):
    n = int(SR * 0.12)
    t = np.arange(n) / SR
    return (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * f * 2.6 * t)) * np.exp(-t * 55) * vel * 0.22


# ---------------- aralashtirish ----------------
class Track:
    def __init__(self, bpm, bars, beats=4, tail=3.0):
        self.bpm = bpm
        self.beat = 60.0 / bpm
        self.length = bars * beats * self.beat
        self.buf = np.zeros((int(SR * (self.length + tail)), 2))

    def add(self, sig, at_beat, pan=0.0, swing=0.0):
        t = at_beat * self.beat
        if swing and (at_beat * 2) % 2 == 1:
            t += swing * self.beat / 2
        t += rng.normal(0, 0.003)  # inson qo'lidek ozgina noaniqlik
        i = max(0, int(t * SR))
        j = min(len(self.buf), i + len(sig))
        s = sig[: j - i]
        l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        self.buf[i:j, 0] += s * l
        self.buf[i:j, 1] += s * r

    def render(self, loop=True, reverb=0.18):
        y = self.buf.copy()
        # oddiy xona aks-sadosi
        for d, g in ((0.031, 0.5), (0.047, 0.42), (0.071, 0.33), (0.113, 0.25), (0.173, 0.17)):
            k = int(d * SR)
            y[k:, 0] += reverb * g * self.buf[:-k, 1]
            y[k:, 1] += reverb * g * self.buf[:-k, 0]
        n = int(self.length * SR)
        if loop:
            tail = y[n:]
            out = y[:n].copy()
            out[: len(tail)] += tail  # dum qismini boshiga ulash — uzluksiz takrorlanadi
        else:
            out = y
        peak = np.max(np.abs(out)) or 1
        out = np.tanh(out / peak * 1.25) * 0.86
        return out


def save(name, data, loop=True):
    os.makedirs(OUT, exist_ok=True)
    wav = os.path.join('/tmp', name + '.wav')
    pcm = (np.clip(data, -1, 1) * 32767).astype('<i2')
    import wave
    with wave.open(wav, 'wb') as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    mp3 = os.path.join(OUT, name + '.mp3')
    # hamma trek bir xil balandlikda bo'lsin (EBU R128)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11',
                    '-ar', str(SR), '-codec:a', 'libmp3lame', '-b:a', '128k',
                    '-metadata', 'artist=Quizaru', '-metadata', 'title=' + name, mp3], check=True)
    print('wrote', mp3, round(len(data) / SR, 1), 's')


# Yozuv: (boshlanish_ulushda, nota_midi, davomiylik_ulushda)
def phrase(track, inst, notes, offset=0, pan=0.0, vel=1.0, transpose=0, swing=0.0):
    for b, n, d in notes:
        if n is None:
            continue
        track.add(inst(midi(n + transpose), d * track.beat, vel), offset + b, pan, swing)


# ---------------- 1. Tanaffus (calm, lobbi) ----------------
def tanaffus():
    tr = Track(bpm=96, bars=16)
    C, F, G, Am, Dm, Em = 0, 5, 7, 9, 2, 4
    # o'ziga xos akkord yo'li: I – iii – IV – I/V… (C – Em – F – C – Am – Dm – G – G)
    prog = [(48, [60, 64, 67]), (52, [59, 64, 67]), (53, [60, 65, 69]), (48, [60, 64, 67]),
            (57, [60, 64, 69]), (50, [62, 65, 69]), (55, [59, 62, 67]), (55, [59, 62, 65])]
    for rep in range(2):
        for i, (root, chord) in enumerate(prog):
            bar = (rep * 8 + i) * 4
            tr.add(bass(midi(root - 12 + 12), 1.6 * tr.beat, 0.8), bar, 0)
            tr.add(bass(midi(root - 12 + 19), 0.8 * tr.beat, 0.5), bar + 2.5, 0)
            # marimba arpejjio: 1-5-3-5 naqshi, sakkizliklar
            pat = [0, 2, 1, 2, 0, 2, 1, 2]
            for k, idx in enumerate(pat):
                tr.add(marimba(midi(chord[idx]), 0.5 * tr.beat, 0.55 if k % 2 else 0.7, 0.8), bar + k * 0.5, -0.35, swing=0.12)
            for k in range(8):
                tr.add(shaker(0.8 if k % 2 else 0.5), bar + k * 0.5, 0.4, swing=0.12)
            if i % 2 == 1:
                tr.add(woodblock(0.6), bar + 3.5, 0.5)
    # kuy (ksilofon) — ikkinchi yarmida kiradi
    mel = [(0, 76, 1), (1, 74, .5), (1.5, 72, .5), (2, 74, 1.5), (4, 71, 1), (5, 72, .5), (5.5, 74, .5), (6, 76, 2),
           (8, 77, 1), (9, 76, .5), (9.5, 74, .5), (10, 72, 1), (11, 69, 1), (12, 72, 1.5), (13.5, 74, .5), (14, 72, 2),
           (16, 76, .5), (16.5, 77, .5), (17, 79, 1), (18, 76, 1), (19, 72, 1), (20, 77, 1), (21, 74, 1), (22, 74, .5), (22.5, 76, .5), (23, 77, 1),
           (24, 79, 1), (25, 77, .5), (25.5, 76, .5), (26, 74, 1), (27, 71, 1), (28, 74, 2), (30, 67, 1), (31, 71, 1)]
    phrase(tr, xylo, mel, offset=32, pan=0.25, vel=0.75, swing=0.12)
    phrase(tr, glock, [(b + 0.0, n + 12, d) for b, n, d in mel[::4]], offset=32, pan=0.5, vel=0.35)
    return tr.render()


# ---------------- 2. Qo'ng'iroq (energy) ----------------
def qongiroq():
    tr = Track(bpm=124, bars=16)
    # F major: F – Dm – Bb – C, ikkinchi yarmida Gm – Bb – C – C
    prog = [(41, [65, 69, 72]), (38, [62, 65, 69]), (46, [62, 65, 70]), (48, [64, 67, 72]),
            (43, [62, 67, 70]), (46, [65, 70, 74]), (48, [64, 67, 72]), (48, [67, 70, 72])]
    for rep in range(2):
        for i, (root, chord) in enumerate(prog):
            bar = (rep * 8 + i) * 4
            for b in (0, 1, 2, 3):
                tr.add(kick(0.9 if b in (0, 2) else 0.0001), bar + b, 0)
            for b in (1, 3):
                tr.add(clap(0.9), bar + b, 0.1)
            for k in range(16):
                tr.add(shaker(1.0 if k % 2 else 0.6), bar + k * 0.25, 0.45)
            # bas: oktava sakrashi
            for k, off in enumerate((0, 0.75, 1.5, 2, 2.75, 3.5)):
                tr.add(bass(midi(root + (12 if k in (1, 4) else 0)), 0.4 * tr.beat, 0.75), bar + off, 0)
            # ukulele urib chalish (strum)
            for off in (0.5, 1.5, 2.5, 3, 3.5):
                for s, n in enumerate(chord):
                    tr.add(pluck(midi(n), 0.45 * tr.beat, 0.4, 0.8), bar + off + s * 0.02, -0.4)
    # marimba kuy — "qo'ng'iroq chalindi" motivi
    motif = [(0, 77, .5), (0.5, 76, .5), (1, 74, .5), (1.5, 72, .5), (2, 74, 1), (3, 69, 1)]
    answer = [(0, 72, .5), (0.5, 74, .5), (1, 77, .5), (1.5, 79, .5), (2, 81, 1.5), (3.5, 79, .5)]
    for k in range(16):
        src = motif if k % 2 == 0 else answer
        tp = [0, 0, -2, -1, -2, 0, 0, 2][k % 8]
        phrase(tr, marimba, src, offset=k * 4, pan=0.3, vel=0.7 if k >= 8 else 0.5, transpose=tp)
    for k in range(8, 16, 2):
        tr.add(glock(midi(84), tr.beat), k * 4, 0.6)
    return tr.render(reverb=0.14)


# ---------------- 3. Sharqona (oriental) ----------------
def sharqona():
    tr = Track(bpm=108, bars=16)
    # D hijoz (D Eb F# G A Bb C) — o'ziga xos kuy, dutor tusidagi chertma tor
    for bar in range(16):
        b0 = bar * 4
        # doira usuli: dum . tak tak | dum tak . tak
        for off, kind in ((0, 'dum'), (1, 'tak'), (1.5, 'tak'), (2, 'dum'), (2.5, 'tak'), (3.5, 'tak')):
            tr.add(dum(0.9) if kind == 'dum' else tak(0.8), b0 + off, -0.1 if kind == 'dum' else 0.2)
        if bar % 4 == 3:
            tr.add(tak(0.6), b0 + 3.75, 0.3)
        # dron va bas
        tr.add(bass(midi(38), 1.8 * tr.beat, 0.7), b0, 0)
        tr.add(bass(midi(45), 0.9 * tr.beat, 0.45), b0 + 2.5, 0)
        tr.add(pluck(midi(50), 3.5 * tr.beat, 0.35, 0.2), b0, -0.5)
    A = [(0, 74, .5), (.5, 75, .5), (1, 78, 1), (2, 79, .5), (2.5, 78, .5), (3, 75, .5), (3.5, 74, .5),
         (4, 72, 1), (5, 74, .5), (5.5, 75, .5), (6, 74, 2)]
    B = [(0, 81, 1), (1, 82, .5), (1.5, 81, .5), (2, 79, .5), (2.5, 78, .5), (3, 79, 1),
         (4, 78, .5), (4.5, 75, .5), (5, 78, .5), (5.5, 75, .5), (6, 74, 2)]
    for k, ph in enumerate([A, A, B, A, B, B, A, B]):
        phrase(tr, lambda f, d, v: pluck(f, d, v, 0.95), ph, offset=k * 8, pan=0.3, vel=0.95 if k >= 4 else 0.8)
        if k >= 4:
            phrase(tr, xylo, [(b, n - 12, d) for b, n, d in ph[::2]], offset=k * 8, pan=-0.3, vel=0.35)
    return tr.render(reverb=0.22)


# ---------------- 4. Besh! (podium) ----------------
def besh():
    tr = Track(bpm=120, bars=4)
    run = [60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79]
    for i, n in enumerate(run):
        tr.add(xylo(midi(n), 0.2, 0.6 + i * 0.03), i * 0.125, -0.3 + i * 0.05)
    tr.add(kick(1.0), 1.5, 0)
    tr.add(clap(1.0), 1.5, 0)
    for s, n in enumerate([60, 64, 67, 72]):
        tr.add(marimba(midi(n), 2.0, 0.9), 1.5 + s * 0.04, -0.2 + s * 0.15)
        tr.add(pluck(midi(n), 2.0 * tr.beat, 0.5, 0.7), 1.5 + s * 0.03, 0.3)
    fan = [(2.5, 79, .5), (3, 79, .5), (3.5, 81, .5), (4, 84, 2)]
    phrase(tr, glock, fan, offset=0, pan=0.4, vel=0.9)
    phrase(tr, xylo, fan, offset=0, pan=-0.2, vel=0.8)
    for b in (2.5, 3, 3.5):
        tr.add(woodblock(0.7, 1100), b, 0.5)
    tr.add(kick(1.0), 4, 0)
    for s, n in enumerate([48, 55, 60, 64, 67, 72, 76]):
        tr.add(marimba(midi(n), 3.0, 0.8), 4 + s * 0.03, -0.4 + s * 0.12)
    tr.add(bass(midi(36), 3.5 * tr.beat, 1.0), 4, 0)
    for k in range(12):
        tr.add(shaker(1.2 - k * 0.08), 4 + k * 0.25, 0.4)
    out = tr.render(loop=False, reverb=0.25)
    # oxiridagi sukunatni kesish, yumshoq so'nish
    env = np.abs(out).max(axis=1)
    last = np.nonzero(env > 0.003)[0][-1]
    out = out[: last + int(0.2 * SR)]
    fade = int(0.6 * SR)
    out[-fade:] *= np.linspace(1, 0, fade)[:, None]
    return out


if __name__ == '__main__':
    which = sys.argv[1:] or ['calm', 'energy', 'oriental', 'podium']
    if 'calm' in which:
        save('calm', tanaffus())
    if 'energy' in which:
        save('energy', qongiroq())
    if 'oriental' in which:
        save('oriental', sharqona())
    if 'podium' in which:
        save('podium', besh(), loop=False)
