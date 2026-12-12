#!/usr/bin/env python3
"""🎻 Trailer score played by a real recorded orchestra (VSCO 2 Community Edition, CC0).

  python3 tools/trailer/orchestra.py --vsco /path/to/vsco-2-ce --style epic \
      --cuts 1.44,3.68,... --total 21.78 --out music.wav

- Every sample is a real recording (strings, brass, timpani, cymbals...), the notes are picked
  from the file names and re-pitched a few semitones at most.
- Each shot of the trailer is one "section": the beat is stretched so a whole number of beats fits
  the shot, so every impact (timpani + bass drum + cymbal) lands exactly on the picture cut.
- The arrangement grows shot after shot (low strings -> violins -> horns -> trombones/tuba ->
  snare) and the end card gets a full orchestra chord with a gong.
VSCO 2 CE: https://github.com/sgossner/VSCO-2-CE (CC0 1.0, Sam Gossner / Versilian Studios).
"""
import argparse, glob, math, os, re, wave
import numpy as np

SR = 44100
PC = {'C': 0, 'C#': 1, 'D': 2, 'D#': 3, 'E': 4, 'F': 5, 'F#': 6, 'G': 7, 'G#': 8, 'A': 9, 'A#': 10, 'B': 11}


def read_wav(p, max_s=None):
    w = wave.open(p)
    n, ch, sw = w.getnframes(), w.getnchannels(), w.getsampwidth()
    if max_s:
        n = min(n, int(max_s * SR))
    b = w.readframes(n)
    if sw == 2:
        x = np.frombuffer(b, np.int16).astype(np.float32) / 32768
    elif sw == 3:
        a = np.frombuffer(b, np.uint8).reshape(-1, 3).astype(np.int32)
        x = (((a[:, 0] | (a[:, 1] << 8) | (a[:, 2] << 16)) << 8) >> 8).astype(np.float32) / 8388608
    else:
        x = np.frombuffer(b, np.int32).astype(np.float32) / 2147483648
    x = x.reshape(-1, ch)
    if ch == 1:
        x = np.repeat(x, 2, 1)
    return x[:, :2].copy()


def loudness(x):
    """Peak of a 50 ms RMS window: how loud the note feels at its strongest."""
    m = (x ** 2).mean(1)
    h = int(0.05 * SR)
    if len(m) < h:
        return math.sqrt(m.mean() + 1e-12)
    c = np.cumsum(np.concatenate([[0], m]))
    return math.sqrt(max(1e-12, ((c[h:] - c[:-h]) / h).max()))


class Inst:
    """A pitched instrument folder: files like name_A#1_v2_rr1.wav (note, velocity layer, round robin)."""

    def __init__(self, root, folder, oct_off=2, max_s=6.0, level=1.0):
        self.files, self.cache, self.max_s, self.level, self.rr = [], {}, max_s, level, 0
        for p in glob.glob(os.path.join(root, folder, '*.wav')):
            f = os.path.basename(p)
            m = re.search(r'_([A-G]#?)(-?\d)(?=_|\.)', f)
            if not m:
                continue
            v = re.search(r'_v(\d+)', f, re.I)
            self.files.append((12 * (int(m.group(2)) + oct_off) + PC[m.group(1)], int(v.group(1)) if v else 1, p))
        if not self.files:
            raise SystemExit('no samples in ' + folder)
        self.vels = sorted({v for _, v, _ in self.files})

    def get(self, midi, vel):
        notes = sorted({n for n, _, _ in self.files}, key=lambda n: (abs(n - midi), n < midi))
        n = notes[0]
        v = self.vels[min(len(self.vels) - 1, max(0, int(round(vel * (len(self.vels) - 1)))))]
        cand = [p for nn, vv, p in self.files if nn == n and vv == v] or [p for nn, _, p in self.files if nn == n]
        self.rr += 1
        p = sorted(cand)[self.rr % len(cand)]
        if p not in self.cache:
            x = read_wav(p, self.max_s)
            self.cache[p] = x * (0.25 / loudness(x))
        return self.cache[p], midi - n


class Hits:
    """Unpitched one-shots (bass drum, cymbals, gong...): picked by name pattern, ordered soft -> loud."""

    def __init__(self, root, pattern, max_s=8.0):
        self.files = sorted(glob.glob(os.path.join(root, pattern)))
        if not self.files:
            raise SystemExit('no samples for ' + pattern)
        self.cache, self.max_s, self.rr = {}, max_s, 0

    def get(self, vel):
        groups = {}
        for p in self.files:
            v = re.search(r'_v(\d+)', p)
            groups.setdefault(int(v.group(1)) if v else 0, []).append(p)
        ks = sorted(groups)
        g = groups[ks[min(len(ks) - 1, max(0, int(round(vel * (len(ks) - 1)))))]]
        self.rr += 1
        p = g[self.rr % len(g)]
        if p not in self.cache:
            self.cache[p] = read_wav(p, self.max_s)
        return self.cache[p]


class Mix:
    def __init__(self, total):
        self.n = int(math.ceil(total * SR)) + SR
        # two buses: 'mus' (the playing orchestra) and 'hit' (impacts on the cuts, risers), mixed at the end
        self.dry = {b: np.zeros((self.n, 2), np.float32) for b in ('mus', 'hit')}
        self.wet = {b: np.zeros((self.n, 2), np.float32) for b in ('mus', 'hit')}
        self.cuts = []

    def add(self, x, t, gain=1.0, pan=0.0, send=0.25, semis=0.0, dur=None, rel=0.12, fade_in=0.0, bus='mus'):
        if semis:
            r = 2 ** (semis / 12)
            idx = np.arange(0, len(x) - 1, r)
            x = np.stack([np.interp(idx, np.arange(len(x)), x[:, c]) for c in (0, 1)], 1).astype(np.float32)
        if dur is not None:
            k = min(len(x), int((dur + rel) * SR))
            x = x[:k].copy()
            r0 = max(0, k - int(rel * SR))
            x[r0:] *= np.linspace(1, 0, k - r0, dtype=np.float32)[:, None]
        else:
            x = x.copy()
        if fade_in:
            k = min(len(x), int(fade_in * SR))
            x[:k] *= np.linspace(0, 1, k, dtype=np.float32)[:, None] ** 2
        x *= gain
        if pan:
            x[:, 0] *= min(1, 1 - pan)
            x[:, 1] *= min(1, 1 + pan)
        i = int(round(t * SR))
        if i < 0:
            x, i = x[-i:], 0
        k = min(len(x), self.n - i)
        if k <= 0:
            return
        self.dry[bus][i:i + k] += x[:k]
        if send:
            self.wet[bus][i:i + k] += x[:k] * send

    def render(self, total, room=2.6):
        """Hall reverb (convolution with a decaying, darkening noise tail), glue limiter, fade out."""
        rng = np.random.default_rng(7)
        L = int(room * SR)
        t = np.arange(L) / SR
        ir = np.zeros((L, 2), np.float32)
        for c in (0, 1):
            nz = rng.standard_normal(L)
            spec = np.fft.rfft(nz)
            f = np.fft.rfftfreq(L, 1 / SR)
            spec *= 1 / (1 + (f / 5200) ** 2)
            spec[f < 90] *= 0.4
            nz = np.fft.irfft(spec, L)
            ir[:, c] = nz * np.exp(-t / 0.62) * np.minimum(1, t / 0.012)
            for d, g in ((0.011, 0.5), (0.019, 0.38), (0.027, 0.3), (0.041, 0.22)):
                j = int((d + 0.003 * c) * SR)
                ir[j, c] += g * 6
        ir /= np.sqrt((ir ** 2).sum(0).mean())
        N = 1 << int(math.ceil(math.log2(self.n + L)))
        IR = [np.fft.rfft(ir[:, c], N) for c in (0, 1)]

        def bus(b):
            wet = np.stack([np.fft.irfft(np.fft.rfft(self.wet[b][:, c], N) * IR[c], N)[:self.n] for c in (0, 1)], 1)
            return (self.dry[b] + wet.astype(np.float32) * 0.55)[:int(round(total * SR))]
        y, hit = bus('mus'), bus('hit')
        # the orchestra breathes around each cut: a short dip just before (the "suck" before a hit)
        # and a duck under the impact, so the hit owns the moment
        tt = np.arange(len(y)) / SR
        duck = np.ones(len(y), np.float32)
        for c in self.cuts:
            pre = np.clip((tt - (c - 0.16)) / 0.15, 0, 1) * (tt < c)
            post = np.clip(1 - (tt - c) / 0.45, 0, 1) * (tt >= c)
            duck = np.minimum(duck, 1 - 0.5 * pre ** 1.5 - 0.35 * post)
        y = y * duck[:, None] + hit * 1.7
        # clean the sub rumble (< 32 Hz) that only eats headroom
        N2 = 1 << int(math.ceil(math.log2(len(y))))
        f = np.fft.rfftfreq(N2, 1 / SR)
        hp = 1 / np.sqrt(1 + (32 / np.maximum(f, 1)) ** 8)
        y = np.stack([np.fft.irfft(np.fft.rfft(y[:, c], N2) * hp, N2)[:len(y)] for c in (0, 1)], 1).astype(np.float32)
        # gentle glue (about 2:1 above the loud parts) then a soft clip on the very top, so impacts still punch
        m = np.sqrt(np.convolve((y ** 2).mean(1), np.ones(2205) / 2205, 'same')) + 1e-9
        thr = np.percentile(m, 95)
        g = np.minimum(1, (thr / m) ** 0.4)
        g = np.convolve(g, np.ones(441) / 441, 'same')
        y *= g[:, None]
        y /= np.abs(y).max() + 1e-9
        y = np.tanh(y * 1.15) / np.tanh(1.15)
        fo = int(0.5 * SR)
        y[-fo:] *= np.linspace(1, 0, fo)[:, None] ** 1.5
        return (y * 0.89).astype(np.float32)


def write_wav(path, y):
    w = wave.open(path, 'wb')
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((np.clip(y, -1, 1) * 32767).astype('<i2').tobytes())
    w.close()


def chord_tones(root, q):
    return [root, root + (3 if q == 'm' else 4), root + 7]


def place(lo, hi, pc):
    """Lowest note of pitch class pc inside [lo, hi]."""
    n = lo + ((pc - lo) % 12)
    return n if n <= hi else n - 12


STYLES = {
    # key root (pitch class), progression of (offset, quality), beat in seconds
    'epic': dict(key=2, prog=[(0, 'm'), (8, 'M'), (3, 'M'), (10, 'M')], bpm=124),
    'drive': dict(key=7, prog=[(0, 'm'), (8, 'M'), (5, 'm'), (10, 'M')], bpm=132),
    'playful': dict(key=0, prog=[(0, 'M'), (7, 'M'), (9, 'm'), (5, 'M')], bpm=126),
}


def compose(V, style, cuts, total, seed=3):
    rng = np.random.default_rng(seed)
    S = STYLES[style]
    mix = Mix(total)
    mix.cuts = list(cuts)
    edges = [0.0] + list(cuts) + [total]
    secs = [(edges[i], edges[i + 1]) for i in range(len(edges) - 1)]
    nsec = len(secs)
    mid = secs[1:-1]

    def beats(a, b, bpm):
        """Beat grid for one shot: a whole number of 8th notes fits it, so the tempo moves by 5% at most
        between shots. Returns (beats to loop over, beat length); loops stop at the next cut by time."""
        n8 = max(3, int(round((b - a) / (30 / bpm))))
        bt = 2 * (b - a) / n8
        return n8 // 2 + 1, bt

    I = {}

    def inst(name, folder, oct_off=2, max_s=6.0):
        if name not in I:
            I[name] = Inst(V, folder, oct_off, max_s)
        return I[name]

    H = {}

    def hits(name, pattern, max_s=8.0):
        if name not in H:
            H[name] = Hits(V, pattern, max_s)
        return H[name]

    def note(name, folder, midi, t, dur, vel=0.6, gain=1.0, pan=0.0, send=0.25, oct_off=2, rel=0.15, fade_in=0.0, max_s=6.0, bus='mus'):
        x, semis = inst(name, folder, oct_off, max_s).get(midi, vel)
        mix.add(x, t, gain, pan, send, semis, dur, rel, fade_in, bus)

    def on_cut(t):
        return 'hit' if min(abs(t - c) for c in [0.0] + list(cuts)) < 0.02 else 'mus'

    def hit(name, pattern, t, vel=0.7, gain=1.0, pan=0.0, send=0.3, dur=None, rel=0.3, max_s=8.0, semis=0.0):
        mix.add(hits(name, pattern, max_s).get(vel), t, gain, pan, send, semis, dur, rel, 0.0, on_cut(t))

    # timpani: five drums, each measured once (fundamental in MIDI); re-tune the nearest one to the chord root
    TIMP = [(1, 29.8), (2, 34.4), (3, 37.3), (4, 40.3), (5, 42.5)]

    def timp(t, pc, vel=0.8, gain=1.0, roll=False, dur=None, send=0.3):
        best = None
        for d, f in TIMP:
            for tgt in range(24, 48):
                if tgt % 12 == pc and abs(tgt - f) <= 3.5 and (best is None or abs(tgt - f) < abs(best[2] - best[1])):
                    best = (d, f, tgt)
        d, f, tgt = best or (3, 37.3, 37.3)
        if roll:
            v = 5 if vel > 0.6 else 3
            p = glob.glob(os.path.join(V, f'Percussion/Timpani/Rolls/Timpani{min(d, 4)}_Roll_v{v}_rr1_Sum.wav'))[0]
        else:
            v = 4 if vel > 0.75 and d > 1 else (3 if vel > 0.4 else 1)
            ps = sorted(glob.glob(os.path.join(V, f'Percussion/Timpani/Timpani{d}_Hit_v{v}_rr*_Sum.wav')))
            p = ps[int(rng.integers(len(ps)))]
        x = read_wav(p, 9)
        mix.add(x, t, gain, 0.0, send, tgt - f, dur, 0.4, 0.0, 'mus' if roll else on_cut(t))

    def riser(t_end, length='Short', gain=0.5):
        """Suspended cymbal crescendo whose loudest point lands on t_end."""
        x = hits('sus' + length, f'Percussion/susCymb1-cresc-{length}_v1.wav', 14).get(1)
        m = (x ** 2).mean(1)
        pk = int(np.argmax(np.convolve(m, np.ones(441), 'same')))
        mix.add(x[:pk + int(0.06 * SR)], t_end - pk / SR, gain, 0.0, 0.45, 0, None, 0.06, 0.0, 'hit')

    key = S['key']
    prog = S['prog']

    if style in ('epic', 'drive'):
        lo_pc = key
        # ---- opening: low boom + rolling timpani + sustained low strings, cymbal swell into the first shot
        a, b = secs[0]
        hit('bd', 'Percussion/BDrumNewhit_v*_rr*_Sum.wav', a + 0.01, 0.9, 1.3, send=0.35)
        hit('gong', 'Percussion/gongHit_f.wav', a + 0.01, 0.5, 0.55, send=0.4, max_s=10)
        timp(a + 0.01, lo_pc, 0.9, 1.1)
        timp(a + 0.25, lo_pc, 0.5, 0.55, roll=True, dur=b - a - 0.3, send=0.35)
        note('vcsus', 'Strings/Cello Section/susvib', place(36, 47, lo_pc), a + 0.05, b - a, 0.9, 0.55, -0.2, 0.35, fade_in=0.2)
        note('tuba', 'Brass/Tuba/sus', place(26, 37, lo_pc), a + 0.1, b - a - 0.1, 0.5, 0.35, 0.1, 0.3, fade_in=0.3)
        riser(b, 'Short', 0.55)

        for k, (a, b) in enumerate(mid):
            lvl = (k + 1) / len(mid)
            r_off, q = prog[k % len(prog)]
            pc = (key + r_off) % 12
            ch = chord_tones(pc, q)
            n, bt = beats(a, b, S['bpm'])
            # ---- impact on the cut
            big = 1.0 if k == 0 else lvl  # the first shot is the trailer's real start: hit it hard
            hit('bd', 'Percussion/BDrumNewhit_v*_rr*_Sum.wav', a, 0.6 + 0.4 * big, 1.0 + 0.4 * big, send=0.35)
            timp(a, pc, 0.7 + 0.3 * big, 0.9 + 0.3 * big)
            if k % 2 == 0 or lvl > 0.7:
                hit('crash', 'Percussion/cymbal-crash1_ff_rr*.wav', a, 1, 0.35 + 0.25 * lvl, 0.0, 0.45, max_s=6)
            if k >= 1:
                for j, m in enumerate([place(46, 57, pc), place(53, 64, ch[2]), place(58, 69, ch[1])]):
                    note('hnst', 'Brass/F Horn/stac', m, a, 0.5, 0.95, 0.5 + 0.2 * lvl, (-0.3, 0, 0.3)[j], 0.3, bus='hit')
            # ---- ostinato: cellos + basses, accents on the beat
            bass = place(36, 47, pc)
            dbl = place(28, 39, pc)
            sub = 4 if (style == 'drive' or k >= 3) else 2
            stop = b - (bt / 2 if k in (2, 5) else 0)
            for i in range(n * sub):
                t = a + i * bt / sub
                if t >= stop - 0.03:
                    break
                pos = i % (sub * 2)
                if sub == 4 and style == 'epic' and k < 5 and pos in (1, 5):
                    continue  # gallop: 8th + two 16ths
                acc = 1.0 if i % sub == 0 else 0.62
                m = bass + (12 if (pos == sub * 2 - 1 and k >= 2) else 0)
                note('vcsp', 'Strings/Cello Section/spic', m, t, bt / sub * 0.9, 0.9 if acc == 1 else 0.3, 0.65 * acc, -0.25, 0.22, rel=0.06)
                if i % sub == 0 or sub == 2:
                    note('cbsp', 'Strings/Solo Contrabass/Spic', dbl, t, bt / sub * 0.9, 1.0, 0.55 * acc, 0.15, 0.15, rel=0.06)
                if k >= 2:
                    vm = place(55, 66, ch[(i // sub) % 3 if k >= 4 else 2])
                    note('vasp', 'Strings/Viola Section/spic', vm, t, bt / sub * 0.9, 0.9 if acc == 1 else 0.3, 0.38 * acc, 0.35, 0.28, rel=0.06)
                if k >= 4:
                    arp = [ch[0], ch[1], ch[2], ch[0]]
                    vn = place(67, 79, arp[i % 4] % 12)
                    note('vnsp', 'Strings/Violin Section/Spic', vn, t, bt / sub * 0.9, 0.9 if acc == 1 else 0.35, 0.32 * acc, 0.45, 0.32, rel=0.06)
            # ---- sustained harmony
            L = b - a
            note('vcsus', 'Strings/Cello Section/susvib', bass - 12 if bass - 12 >= 36 else bass, a, L, 0.9, 0.35, -0.2, 0.3, fade_in=0.05)
            if k >= 1:
                for j, m in enumerate([place(62, 73, ch[1]), place(67, 78, ch[2]), place(69, 80, ch[0])]):
                    note('vnsus', 'Strings/Violin Section/susVib', m, a, L, 0.4 + 0.5 * lvl, 0.22 + 0.12 * lvl, (-0.4, 0.4, 0)[j], 0.45, fade_in=0.08)
            if k >= 3:
                for j, m in enumerate([place(53, 64, ch[0]), place(57, 68, ch[1]), place(60, 71, ch[2])]):
                    note('hnsus', 'Brass/F Horn/sus', m, a + 0.02, L - 0.05, 0.5 + 0.4 * lvl, 0.3 + 0.15 * lvl, (-0.25, 0.05, 0.3)[j], 0.4, fade_in=0.06)
                # a horn line on top: fifth of the chord, then the root an octave up
                note('hnsus', 'Brass/F Horn/sus', place(62, 73, ch[2]), a + 0.02, L / 2, 0.9, 0.38, 0.1, 0.45, fade_in=0.04)
                note('hnsus', 'Brass/F Horn/sus', place(62, 74, ch[0]), a + L / 2, L / 2 - 0.04, 0.9, 0.42, 0.1, 0.45, fade_in=0.04)
            if k >= 4:
                note('tbn', 'Brass/Tenor Trombone/sus', place(43, 54, pc), a, L - 0.05, 0.6 + 0.4 * lvl, 0.38, -0.1, 0.35, fade_in=0.04)
                note('tbn', 'Brass/Tenor Trombone/sus', place(47, 58, ch[2]), a, L - 0.05, 0.6 + 0.4 * lvl, 0.3, 0.15, 0.35, fade_in=0.04)
                note('tuba', 'Brass/Tuba/sus', place(26, 37, pc), a, L - 0.05, 0.7, 0.4, 0.0, 0.3, fade_in=0.04)
            # ---- drums inside the shot
            for i in range(1, n):
                t = a + i * bt
                if t > b - 0.08:
                    break
                if k >= 3 and i % 2 == 0:
                    hit('bd', 'Percussion/BDrumNewhit_v*_rr*_Sum.wav', t, 0.5, 0.6 + 0.3 * lvl, send=0.3)
                    timp(t, pc, 0.55, 0.5)
                if (k >= 4 or style == 'drive') and i % 2 == 1:
                    hit('sn', 'Percussion/Snare2-HitSN_v*_rr*_Sum.wav', t, 0.7, 0.35 + 0.15 * lvl, 0.1, 0.3)
            if k in (1, 3, 5) and k < len(mid) - 1:
                riser(b, 'Short', 0.35 + 0.2 * lvl)
            if k == len(mid) - 1:
                rl = min(1.3, L * 0.6)
                hit('roll', 'Percussion/Snare2-rollNS_v5_rr1_Sum.wav', b - rl, 1, 0.5, 0.05, 0.3, dur=rl - 0.02, rel=0.02)
                riser(b, 'Short', 0.6)
                timp(b - rl, pc, 0.9, 0.6, roll=True, dur=rl - 0.02)

        # ---- end card: full orchestra on the tonic, gong, then it rings out
        a, b = secs[-1]
        L = b - a + 0.6
        hit('bd', 'Percussion/BDrumNewhit_v*_rr*_Sum.wav', a, 1, 1.5, send=0.4)
        hit('gong', 'Percussion/gongHit_fff.wav', a, 1, 0.8, send=0.5, max_s=12)
        hit('crash', 'Percussion/cymbal-crash1_ff_rr*.wav', a, 1, 0.7, 0.0, 0.5, max_s=6)
        timp(a, key, 1, 1.4)
        tonic = chord_tones(key, prog[0][1])
        for j, m in enumerate([place(53, 64, key), place(57, 68, key + 7), place(62, 73, key), place(65, 76, tonic[1])]):
            note('hnsus', 'Brass/F Horn/sus', m, a, L, 1, 0.42, (-0.3, -0.1, 0.1, 0.3)[j], 0.45, rel=0.5)
        for m in (place(43, 54, key), place(50, 61, key + 7)):
            note('tbn', 'Brass/Tenor Trombone/sus', m, a, L, 1, 0.42, 0, 0.4, rel=0.5)
        note('tuba', 'Brass/Tuba/sus', place(26, 37, key), a, L, 1, 0.55, 0, 0.35, rel=0.5)
        for j, m in enumerate([place(62, 73, key), place(67, 78, key + 7), place(69, 81, tonic[1]), place(74, 86, key)]):
            note('vnsus', 'Strings/Violin Section/susVib', m, a, L, 1, 0.3, (-0.4, 0.4, -0.15, 0.15)[j], 0.5, rel=0.5)
        note('vcsus', 'Strings/Cello Section/susvib', place(36, 47, key), a, L, 1, 0.5, -0.2, 0.4, rel=0.5)
        note('cbsp', 'Strings/Solo Contrabass/Spic', place(28, 39, key), a, 0.6, 1, 0.8, 0.1, 0.3)
        timp(a + 0.35, key, 0.5, 0.45, roll=True, dur=L - 0.6)

    else:  # playful: pizzicato, harp, mallets, bells
        a, b = secs[0]
        hit('btree', 'Percussion/BellTree_Stroke*_v1_Sum.wav', a + 0.02, 1, 0.55, 0.2, 0.5)
        hit('tri', 'Percussion/Triangle3-Hit_v*_rr*_Sum.wav', a + 0.02, 1, 0.35, 0.3, 0.5)
        n, bt = beats(a, b, S['bpm'])
        up = [place(48, 59, key + o) for o in (0, 4, 7)] + [place(60, 71, key + o) for o in (0, 4, 7)] + [place(72, 83, key)]
        g = (b - a - 0.15) / len(up)
        for i, m in enumerate(up):
            note('harp', 'Strings/Harp', m, a + 0.1 + i * g, 1.2, 1, 0.55, -0.1 + 0.05 * i, 0.4, oct_off=1)
        timp(b - 0.6, key, 0.4, 0.4, roll=True, dur=0.58)
        for k, (a, b) in enumerate(mid):
            lvl = (k + 1) / len(mid)
            r_off, q = prog[k % len(prog)]
            pc = (key + r_off) % 12
            ch = chord_tones(pc, q)
            n, bt = beats(a, b, S['bpm'])
            L = b - a
            hit('bd', 'Percussion/BDrumNewhit_v*_rr*_Sum.wav', a, 0.4, 0.6, send=0.3)
            timp(a, pc, 0.5, 0.6)
            hit('tri', 'Percussion/Triangle3-Hit_v*_rr*_Sum.wav', a, 1, 0.35, 0.3, 0.5)
            if k == len(mid) - 1 or k == 0:
                hit('crash', 'Percussion/cymbal-crash1_ff_rr*.wav', a, 1, 0.25, 0, 0.5, max_s=5)
            bass = place(36, 47, pc)
            for i in range(n * 2):
                t = a + i * bt / 2
                if t >= b - 0.03:
                    break
                on = i % 2 == 0
                if on:
                    note('vcpz', 'Strings/Cello Section/pizzT', bass + (7 if (i // 2) % 2 else 0), t, 0.5, 0.9, 0.7, -0.2, 0.25)
                else:
                    for j, m in enumerate([place(60, 71, ch[1]), place(64, 75, ch[2])]):
                        note('vnpz', 'Strings/Violin Section/Pizz', m, t, 0.4, 0.8, 0.32, (0.25, 0.4)[j], 0.3)
                    hit('tamb', 'Percussion/Tamb1-Hit_v*_rr*_Sum.wav', t, 0.6, 0.18 + 0.1 * lvl, 0.35, 0.25)
                # mallets: a bouncing arpeggio, glockenspiel on top in later shots
                arp = [ch[0], ch[2], ch[1], ch[2]]
                m = place(72, 83, arp[i % 4])
                note('mar', 'Percussion/Marimba', m - 12, t, 0.4, 1, 0.42, -0.35, 0.25, max_s=3)
                if k >= 1 and on:
                    note('glk', 'Percussion/Glock', place(79, 91, arp[(i // 2) % 4]), t, 0.6, 1, 0.3, 0.3, 0.4, max_s=3)
                if k >= 2 and i % 4 == 2:
                    note('xyl', 'Percussion/Xylo', place(84, 95, ch[0]), t, 0.3, 1, 0.22, 0.4, 0.35, max_s=2)
            for j, m in enumerate([place(60, 71, ch[0]), place(64, 75, ch[1]), place(67, 78, ch[2])]):
                note('vnsus', 'Strings/Violin Section/susVib', m, a, L, 0.3 + 0.4 * lvl, 0.12 + 0.08 * lvl, (-0.4, 0.4, 0)[j], 0.5, fade_in=0.15)
            if k >= 1:
                note('hnsus', 'Brass/F Horn/sus', place(55, 66, ch[0]), a + 0.02, L - 0.05, 0.4, 0.2, -0.1, 0.4, fade_in=0.1)
            if k >= 1:
                hit('sleigh', 'Percussion/Sleighbells_Hit_v1_rr*_Mid.wav', a + bt, 1, 0.2, 0.3, 0.4)
            if k == len(mid) - 1:
                for i, m in enumerate(up):
                    note('harp', 'Strings/Harp', m, b - 0.6 + i * 0.08, 1.2, 1, 0.45, -0.1 + 0.05 * i, 0.4, oct_off=1)
        a, b = secs[-1]
        L = b - a + 0.6
        hit('bd', 'Percussion/BDrumNewhit_v*_rr*_Sum.wav', a, 0.7, 0.9, send=0.35)
        hit('crash', 'Percussion/cymbal-crash1_ff_rr*.wav', a, 1, 0.45, 0, 0.5, max_s=6)
        hit('btree', 'Percussion/BellTree_Stroke*_v1_Sum.wav', a + 0.05, 1, 0.45, -0.2, 0.5)
        timp(a, key, 0.8, 0.9)
        for j, m in enumerate([place(60, 71, key), place(64, 75, key + 4), place(67, 78, key + 7), place(72, 83, key)]):
            note('vnsus', 'Strings/Violin Section/susVib', m, a, L, 1, 0.3, (-0.4, 0.4, -0.15, 0.15)[j], 0.5, rel=0.5)
        for m in (place(53, 64, key), place(57, 68, key + 4), place(60, 71, key + 7)):
            note('hnsus', 'Brass/F Horn/sus', m, a, L, 0.8, 0.32, 0, 0.45, rel=0.5)
        note('vcsus', 'Strings/Cello Section/susvib', place(36, 47, key), a, L, 0.9, 0.45, -0.2, 0.4, rel=0.5)
        note('glk', 'Percussion/Glock', place(84, 95, key), a, 2, 1, 0.4, 0.3, 0.5, max_s=3)
        note('glk', 'Percussion/Glock', place(79, 91, key + 7), a + 0.12, 2, 1, 0.32, -0.3, 0.5, max_s=3)
        note('harp', 'Strings/Harp', place(48, 59, key), a, 2, 1, 0.6, 0, 0.4, oct_off=1)

    return mix.render(total)


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--vsco', required=True)
    ap.add_argument('--style', default='epic', choices=list(STYLES))
    ap.add_argument('--cuts', required=True)
    ap.add_argument('--total', type=float, required=True)
    ap.add_argument('--out', required=True)
    a = ap.parse_args()
    cuts = [float(c) for c in a.cuts.split(',') if c]
    y = compose(a.vsco, a.style, cuts, a.total)
    write_wav(a.out, y)
    print('ok', a.style, len(cuts), 'cuts', round(len(y) / SR, 2), 's')
