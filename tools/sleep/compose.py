#!/usr/bin/env python3
"""🌙 Sleep music played by real recorded instruments (VSCO 2 Community Edition, CC0).

  python3 -I tools/sleep/compose.py --vsco /home/user/sgossner/vsco-2-ce --out apps/sleep/music [--only piano]

Each track is a seamless 4-minute loop: everything is rendered past the loop point (notes, reverb tails,
pad fades) and the overflow is folded back onto the start, so the loop seam is inaudible.
Built to the traits linked to falling asleep: slow (no pulse), no lyrics, soft attacks, low register,
small dynamic range, very slow harmony, and a lot of soft space between notes.
VSCO 2 CE: https://github.com/sgossner/VSCO-2-CE (CC0 1.0, Sam Gossner / Versilian Studios).
"""
import argparse, glob, math, os, re, subprocess, sys, wave
import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'trailer'))
from orchestra import read_wav, loudness, PC  # noqa: E402

SR = 44100
L = 240.0          # loop length (seconds)
TAIL = 30.0        # rendered past the loop, folded back onto the start


class Inst:
    """Note-named files (name_A#2_v1.wav); oct_off says how the library names its octaves."""

    def __init__(self, root, folder, oct_off, max_s=10.0, vel_pick=0):
        self.files, self.cache, self.max_s, self.rr = [], {}, max_s, 0
        for p in glob.glob(os.path.join(root, folder, '*.wav')):
            f = os.path.basename(p)
            m = re.search(r'_([A-G]#?)(-?\d)(?=_|\.)', f)
            if not m:
                continue
            v = re.search(r'_v(\d+)', f, re.I)
            self.files.append((12 * (int(m.group(2)) + oct_off) + PC[m.group(1)], int(v.group(1)) if v else 1, p))
        if not self.files:
            raise SystemExit('no samples in ' + folder)
        self.vel = sorted({v for _, v, _ in self.files})[vel_pick]

    def get(self, midi):
        notes = sorted({n for n, _, _ in self.files}, key=lambda n: (abs(n - midi), n < midi))
        n = notes[0]
        cand = sorted([p for nn, vv, p in self.files if nn == n and vv == self.vel] or [p for nn, _, p in self.files if nn == n])
        self.rr += 1
        p = cand[self.rr % len(cand)]
        if p not in self.cache:
            x = read_wav(p, self.max_s)
            self.cache[p] = x * (0.25 / loudness(x))
        return self.cache[p], midi - n


class Piano(Inst):
    """Upright piano: Player_dyn1_rr1_NNN.wav, key number = 21 + 2*NNN (MappingChart.txt)."""

    def __init__(self, root, dyn=1, max_s=14.0):
        self.files, self.cache, self.max_s, self.rr = [], {}, max_s, 0
        for p in glob.glob(os.path.join(root, 'Keys/Upright Piano', 'Player_dyn%d_rr1_*.wav' % dyn)):
            self.files.append((21 + 2 * int(re.search(r'_(\d{3})\.wav', p).group(1)), 1, p))
        self.vel = 1


def repitch(x, semis):
    if abs(semis) < 1e-4:
        return x
    r = 2 ** (semis / 12)
    idx = np.arange(0, len(x) - 1, r)
    return np.stack([np.interp(idx, np.arange(len(x)), x[:, c]) for c in (0, 1)], 1).astype(np.float32)


class Track:
    def __init__(self):
        self.n = int((L + TAIL) * SR)
        self.dry = np.zeros((self.n, 2), np.float32)
        self.wet = np.zeros((self.n, 2), np.float32)

    def put(self, x, t, gain, pan, send):
        x = x * gain
        if pan:
            x[:, 0] *= min(1, 1 - pan)
            x[:, 1] *= min(1, 1 + pan)
        i = int(round(t * SR))
        k = min(len(x), self.n - i)
        if k <= 0:
            return
        self.dry[i:i + k] += x[:k] * (1 - send * 0.5)
        self.wet[i:i + k] += x[:k] * send

    def note(self, inst, midi, t, gain=1.0, pan=0.0, send=0.5, dur=None, rel=2.5, attack=0.0):
        """One played note (piano / harp / glock): soft attack option, long natural decay."""
        x, semis = inst.get(midi)
        x = repitch(x, semis)
        if dur is not None:
            k = min(len(x), int((dur + rel) * SR))
            x = x[:k].copy()
            r0 = max(0, k - int(rel * SR))
            x[r0:] *= np.linspace(1, 0, k - r0, dtype=np.float32)[:, None] ** 2
        else:
            x = x.copy()
            f = int(0.4 * SR)
            x[-f:] *= np.linspace(1, 0, f, dtype=np.float32)[:, None]
        if attack:
            a = min(len(x), int(attack * SR))
            x[:a] *= np.sin(np.linspace(0, math.pi / 2, a, dtype=np.float32))[:, None] ** 2
        self.put(x, t, gain, pan, send)

    def pad(self, inst, midi, t0, dur, gain=1.0, pan=0.0, send=0.6, fade=5.0):
        """A sustained note held as long as needed: overlapping slices of the sustain (past the attack),
        each slice cross-faded, and the whole thing swells in and out over `fade` seconds."""
        tot = int((dur + fade) * SR)
        buf = np.zeros((tot, 2), np.float32)
        t, xf = 0, int(2.5 * SR)
        while t < tot:
            x, semis = inst.get(midi)
            x = repitch(x, semis)
            a = int(0.9 * SR)
            seg = x[a:a + int(6.5 * SR)].copy()
            if len(seg) < xf * 2 + SR:
                seg = x[int(0.3 * SR):].copy()
            w = np.ones(len(seg), np.float32)
            e = np.sin(np.linspace(0, math.pi / 2, xf, dtype=np.float32))
            w[:xf] = e
            w[-xf:] = e[::-1]
            seg *= w[:, None]
            k = min(len(seg), tot - t)
            buf[t:t + k] += seg[:k]
            t += len(seg) - xf
        env = np.ones(tot, np.float32)
        f = int(fade * SR)
        env[:f] = np.sin(np.linspace(0, math.pi / 2, f, dtype=np.float32)) ** 2
        env[-f:] = np.cos(np.linspace(0, math.pi / 2, f, dtype=np.float32)) ** 2
        self.put(buf * env[:, None], t0, gain, pan, send)

    def render(self, room=5.0, dark=3600, target_db=-21.0, soften=0):
        rng = np.random.default_rng(11)
        Lr = int(room * SR)
        tt = np.arange(Lr) / SR
        ir = np.zeros((Lr, 2), np.float32)
        f = np.fft.rfftfreq(Lr, 1 / SR)
        for c in (0, 1):
            sp = np.fft.rfft(rng.standard_normal(Lr)) / (1 + (f / dark) ** 2)
            sp[f < 80] *= 0.3
            ir[:, c] = np.fft.irfft(sp, Lr) * np.exp(-tt / 1.15) * np.minimum(1, tt / 0.03)
        ir /= np.sqrt((ir ** 2).sum(0).mean())
        N = 1 << int(math.ceil(math.log2(self.n + Lr)))
        wet = np.stack([np.fft.irfft(np.fft.rfft(self.wet[:, c], N) * np.fft.rfft(ir[:, c], N), N)[:self.n] for c in (0, 1)], 1)
        y = self.dry + wet.astype(np.float32) * 0.6
        # fold the overflow back onto the start: seamless loop
        Ln = int(L * SR)
        y[:self.n - Ln] += y[Ln:]
        y = y[:Ln]
        # warm it: gentle low-pass + cut the sub rumble
        N2 = 1 << int(math.ceil(math.log2(len(y))))
        f2 = np.fft.rfftfreq(N2, 1 / SR)
        h = 1 / np.sqrt(1 + (f2 / 7000) ** 4) / np.sqrt(1 + (35 / np.maximum(f2, 1)) ** 6)
        y = np.stack([np.fft.irfft(np.fft.rfft(y[:, c], N2) * h, N2)[:len(y)] for c in (0, 1)], 1).astype(np.float32)
        # even it out (sleep music must not jump): slow gain rider towards a constant loudness
        m = np.sqrt(movavg((y ** 2).mean(1), SR * 2)) + 1e-6
        tgt = np.median(m)
        g = np.clip((tgt / m) ** 0.5, 0.6, 1.8)
        g = movavg(g, SR)
        y *= g[:, None]
        if soften:
            # no note may stand out: gentle peak compression (centred smoothing = it starts just before the note)
            env = np.sqrt(movavg((y ** 2).mean(1), int(0.05 * SR))) + 1e-7
            thr = np.median(env) * soften
            gp = np.where(env > thr, (thr / env) ** 0.6, 1.0).astype(np.float32)
            gp = movavg(gp, int(0.04 * SR))
            y *= gp[:, None]
        rms = math.sqrt(float((y ** 2).mean()))
        y *= 10 ** (target_db / 20) / rms
        pk = np.abs(y).max()
        if pk > 0.7:
            y = np.tanh(y / 0.7) * 0.7
        return y


def movavg(x, w):
    """Centred moving average (cumulative sum), wrapping around: the track is a loop."""
    h = w // 2
    xx = np.concatenate([x[-h:], x, x[:w - h]])
    c = np.cumsum(np.concatenate([[0.0], xx]))
    return ((c[w:w + len(x)] - c[:len(x)]) / w).astype(np.float32)


def place(lo, pc):
    return lo + ((pc - lo) % 12)


def piano_night(V, seed=1):
    """🎹 Soft upright piano, far away: a low warm dyad per chord, and a few slow notes above it."""
    T, P = Track(), Piano(V, 1)
    vc = Inst(V, 'Strings/Cello Section/susvib', 2)
    va = Inst(V, 'Strings/Viola Section/susvib', 2)
    rng = np.random.default_rng(seed)
    # F major: Fmaj9 - Dm9 - Bbmaj7 - Csus/ - Am7 - Bbmaj9 - Gm9 - Csus (each 15 s, 16 chords = 240 s)
    prog = [(41, [60, 64, 67, 69]), (38, [60, 62, 65, 69]), (34, [58, 62, 65, 69]), (36, [60, 65, 67, 70]),
            (33, [60, 64, 67, 69]), (34, [58, 62, 65, 72]), (31, [58, 62, 65, 69]), (36, [60, 62, 65, 67])]
    span = 15.0
    for k in range(int(L / span)):
        root, tones = prog[k % len(prog)]
        t0 = k * span
        T.note(P, root, t0 + 0.2, 0.42, -0.15, 0.55)
        T.note(P, root + 7, t0 + 0.9, 0.3, -0.05, 0.55)
        T.pad(vc, root + 12, t0, span, 0.13, -0.3, 0.7, fade=6)
        T.pad(va, tones[1] - 12 if tones[1] - 12 >= 48 else tones[1], t0 + 1, span, 0.08, 0.3, 0.75, fade=6)
        t = t0 + 2.2 + rng.random()
        last = None
        while t < t0 + span - 1.5:
            if rng.random() < 0.82:
                m = int(rng.choice(tones)) + (12 if rng.random() < 0.3 else 0)
                if m == last:
                    m = int(rng.choice(tones))
                T.note(P, m, t, 0.32 + 0.1 * rng.random(), 0.25 * (rng.random() - 0.3), 0.7)
                last = m
            t += 2.6 + 2.4 * rng.random()
    return T.render(room=5.5, dark=3000, target_db=-22, soften=1.5)


def strings_warm(V):
    """🎻 Warm string pads: cello + violas + soft violins + double bass, one chord every 20 s, cross-faded."""
    T = Track()
    vc = Inst(V, 'Strings/Cello Section/susvib', 2)
    va = Inst(V, 'Strings/Viola Section/susvib', 2)
    vn = Inst(V, 'Strings/Violin Section/susVib', 2)
    cb = Inst(V, 'Strings/Solo Contrabass/SusNV', 2)
    # D major, very slow: D - Bm - G - A(sus) - Em - G - D/F# - Asus (and again)
    prog = [(38, [57, 62, 66, 69]), (35, [54, 59, 62, 66]), (31, [55, 59, 62, 67]), (33, [57, 62, 64, 69]),
            (40, [55, 59, 64, 67]), (31, [55, 59, 62, 66]), (42, [57, 62, 66, 69]), (33, [57, 62, 64, 67])]
    span = 20.0
    for k in range(int(L / span)):
        root, (a, b, c, d) = prog[k % len(prog)]
        t0 = k * span
        T.pad(vc, root + 12, t0, span, 0.55, -0.25, 0.55, fade=7)
        T.pad(cb, root, t0, span, 0.28, 0.0, 0.4, fade=7)
        T.pad(va, a, t0 + 0.5, span, 0.36, 0.2, 0.6, fade=7)
        T.pad(va, b, t0 + 0.8, span, 0.32, -0.1, 0.6, fade=7)
        T.pad(vn, c, t0 + 1.5, span, 0.20, 0.35, 0.7, fade=8)
        if k % 2:
            T.pad(vn, d, t0 + 4, span - 4, 0.14, -0.35, 0.75, fade=8)
    return T.render(room=5.0, dark=2600, target_db=-22)


def harp_dream(V, seed=3):
    """🪕 Dreamy harp: one slow rising arpeggio per chord over a very soft cello bed."""
    T = Track()
    hp = Inst(V, 'Strings/Harp', 1, max_s=10)
    vc = Inst(V, 'Strings/Cello Section/susvib', 2)
    rng = np.random.default_rng(seed)
    # E-flat major colours: Ebmaj9 - Cm9 - Abmaj9 - Bbsus
    prog = [(39, [51, 55, 58, 62, 65, 67]), (36, [48, 51, 55, 58, 62, 67]), (44, [51, 56, 60, 63, 67, 70]), (46, [53, 58, 60, 65, 70, 72])]
    span = 12.0
    for k in range(int(L / span)):
        root, tones = prog[k % len(prog)]
        t0 = k * span
        T.pad(vc, root + 12, t0, span, 0.22, -0.2, 0.6, fade=6)
        T.note(hp, root, t0 + 0.1, 0.5, -0.2, 0.5)
        up = tones if k % 2 == 0 else tones[:4]
        t = t0 + 1.2
        for j, m in enumerate(up):
            T.note(hp, m, t, 0.34 - 0.025 * j, 0.5 * (j / len(up) - 0.4), 0.6)
            t += 0.95 + 0.25 * rng.random()
        if rng.random() < 0.6:
            T.note(hp, int(rng.choice(tones)) + 12, t0 + span - 2.6, 0.18, 0.3, 0.75)
    return T.render(room=5.5, dark=3400, target_db=-23, soften=1.7)


def maqam_calm(V, seed=5):
    """🌙 A calm maqam (Bayati on D, with its real quarter-tone E): slow harp phrases over a cello drone,
    like a quiet improvisation that never hurries."""
    T = Track()
    hp = Inst(V, 'Strings/Harp', 1, max_s=10)
    vc = Inst(V, 'Strings/Cello Section/susvib', 2)
    cb = Inst(V, 'Strings/Solo Contrabass/SusNV', 2)
    rng = np.random.default_rng(seed)
    # D Bayati: D, E half-flat (-50 cents), F, G, A, Bb, C, D
    sc = [62, 63.5, 65, 67, 69, 70, 72, 74]
    for k in range(int(L / 30)):
        t0 = k * 30
        T.pad(vc, 50, t0, 30, 0.42, -0.2, 0.55, fade=8)
        T.pad(cb, 38, t0, 30, 0.22, 0.0, 0.4, fade=8)
        if k % 2:
            T.pad(vc, 57, t0 + 3, 27, 0.2, 0.25, 0.6, fade=8)
    t, pos = 2.0, 0
    while t < L - 4:
        n = int(rng.integers(3, 7))
        for _ in range(n):
            pos = int(np.clip(pos + rng.choice([-2, -1, -1, 1, 1, 2]), 0, len(sc) - 1))
            m = sc[pos]
            whole = int(math.floor(m))
            x, semis = hp.get(whole)
            T.put(fade_end(repitch(x, semis + (m - whole))), t, 0.36 + 0.08 * rng.random(), 0.3 * (rng.random() - 0.5), 0.6)
            t += 1.3 + 1.1 * rng.random()
        # phrases end home (D) or on the fifth, then a long breath
        home = sc[0] if rng.random() < 0.6 else sc[4]
        x, semis = hp.get(home)
        T.put(fade_end(repitch(x, semis)), t, 0.4, 0.0, 0.65)
        pos = 0 if home == sc[0] else 4
        t += 6 + 5 * rng.random()
    return T.render(room=5.5, dark=3200, target_db=-22, soften=1.8)


def fade_end(x):
    x = x.copy()
    f = min(len(x), int(0.4 * SR))
    x[-f:] *= np.linspace(1, 0, f, dtype=np.float32)[:, None]
    return x


def bells_far(V, seed=7):
    """🔔 Distant bells: soft Nepalese bell strikes, far apart, floating over a low string drone."""
    T = Track()
    vc = Inst(V, 'Strings/Cello Section/susvib', 2)
    va = Inst(V, 'Strings/Viola Section/susvib', 2)
    rng = np.random.default_rng(seed)
    bells = sorted(glob.glob(os.path.join(V, 'Miscellania Raw/Misc 2/NepaleseBells', '*.wav')))
    B = []
    for p in bells:
        x = read_wav(p, 12)
        B.append(x * (0.25 / loudness(x)))
    for k in range(int(L / 40)):
        t0 = k * 40
        T.pad(vc, 43, t0, 40, 0.38, -0.2, 0.6, fade=10)
        T.pad(va, 62 if k % 2 else 59, t0 + 2, 38, 0.18, 0.25, 0.7, fade=10)
    t = 3.0
    while t < L - 2:
        x = B[int(rng.integers(len(B)))]
        T.put(repitch(x, float(rng.choice([-5, -3, -2, 0]))), t, 0.22 + 0.06 * rng.random(), 0.7 * (rng.random() - 0.5), 0.8)
        t += 7 + 7 * rng.random()
    return T.render(room=6.5, dark=3000, target_db=-23)


def lullaby(V):
    """🧸 A gentle lullaby (an original tune): soft glockenspiel and harp at 54 beats a minute over warm cellos."""
    T = Track()
    gl = Inst(V, 'Percussion/Glock', 1, max_s=6)
    hp = Inst(V, 'Strings/Harp', 1, max_s=10)
    vc = Inst(V, 'Strings/Cello Section/susvib', 2)
    beat = 60 / 54
    # original 8-bar tune in G (melody notes, beats)
    tune = [(71, 2), (74, 1), (72, 1), (71, 2), (67, 2), (69, 2), (71, 1), (69, 1), (67, 4),
            (64, 2), (67, 1), (69, 1), (71, 2), (69, 2), (67, 2), (66, 1), (64, 1), (62, 4),
            (71, 2), (74, 1), (76, 1), (74, 2), (71, 2), (72, 2), (71, 1), (69, 1), (67, 4)]
    chords = [43, 43, 48, 43, 40, 48, 50, 43]   # bass roots, one per 4 beats
    bar = 4 * beat
    length_beats = sum(d for _, d in tune) + 4
    reps = int(L // (length_beats * beat))
    phrase = length_beats * beat
    gap = (L - reps * phrase) / reps
    for r in range(reps):
        t0 = r * (phrase + gap)
        t = t0
        for i, (m, d) in enumerate(tune):
            T.note(gl if r % 2 == 0 else hp, m + (12 if r % 2 == 0 else 0), t, 0.26 if r % 2 == 0 else 0.4, 0.2, 0.65)
            t += d * beat
        nb = int(math.ceil((phrase + gap) / bar))
        for b in range(nb):
            root = chords[b % len(chords)]
            T.pad(vc, root + 12, t0 + b * bar, bar, 0.2, -0.2, 0.6, fade=2.5)
            T.note(hp, root, t0 + b * bar + 0.05, 0.3, -0.2, 0.5)
    return T.render(room=4.5, dark=3600, target_db=-23, soften=1.7)


TRACKS = {
    'piano': piano_night,
    'strings': strings_warm,
    'harp': harp_dream,
    'maqam': maqam_calm,
    'bells': bells_far,
    'lullaby': lullaby,
}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--vsco', default=os.environ.get('VSCO_DIR', '/home/user/sgossner/vsco-2-ce'))
    ap.add_argument('--out', default='apps/sleep/music')
    ap.add_argument('--only', default='')
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    for name, fn in TRACKS.items():
        if a.only and name not in a.only.split(','):
            continue
        y = fn(a.vsco)
        wav = os.path.join(a.out, name + '.wav')
        w = wave.open(wav, 'wb')
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(y, -1, 1) * 32767).astype('<i2').tobytes())
        w.close()
        m4a = os.path.join(a.out, name + '.m4a')
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', wav, '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', m4a], check=True)
        os.remove(wav)
        print('✅', m4a, round(os.path.getsize(m4a) / 1e6, 2), 'MB', 'rms', round(20 * math.log10(math.sqrt(float((y ** 2).mean()))), 1), 'dB')


if __name__ == '__main__':
    main()
