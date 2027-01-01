/* صوت المكان: أمواج تتنفّس (٢٤ ثانية تتكرر بدون قطع) ونار تطقطق. كله ينحسب بالجهاز بدون ملفات، ومرة وحدة بس */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), R = 22050, L = 24 * R, BUF = new WeakMap();
function buffers(ac) {
  const had = BUF.get(ac); if (had) return had; const b = ac.createBuffer(2, L, R);
  const wv = (t, P, o, r) => { let q = ((t + o) / P) % 1; q = q < r ? q / r : 1 - (q - r) / (1 - r); return q * q * (3 - 2 * q); };
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c); let s = 7919 * (c + 1), lp = 0, l2 = 0, hp = 0, e = 0;
    for (let i = 0; i < L; i++) {
      if (i % 64 === 0) { const t = i / R; e = 0.5 * wv(t, 8, c * 0.7, 0.3) ** 2 + 0.35 * wv(t, 12, 3 + c, 0.35) ** 2 + 0.25 * wv(t, 6, 1.5 - c * 0.5, 0.25) ** 2; }
      s = (s * 16807) % 2147483647; const n = s / 1073741823.5 - 1; lp += (n - lp) * 0.035; l2 += (lp - l2) * 0.12; hp += (n - hp) * 0.32; d[i] = l2 * (1.5 + 2.6 * e) + (n - hp) * 0.1 * e * e + hp * 0.13 * e;
    }
    const X = R >> 1; for (let i = 0; i < X; i++) { const k = i / X; d[i] = d[i] * k + d[L - X + i] * (1 - k); }
  }
  const F = 5 * R, fb = ac.createBuffer(1, F, R), d = fb.getChannelData(0); let s = 4241, lo = 0; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < F; i++) { lo += (rnd() * 2 - 1 - lo) * 0.02; d[i] = lo * 0.5; }
  for (let k = 0; k < 42; k++) { const at = (rnd() * (F - 1500)) | 0, a = 0.1 + rnd() * rnd() * 0.6, w = 40 + rnd() * 260; for (let i = 0; i < 1400; i++) d[at + i] += (rnd() * 2 - 1) * a * Math.exp(-i / w); }
  const o = [b, fb]; BUF.set(ac, o); return o;
}
export class Air {
  constructor(v = 0.7) { this.v = v; }
  /* out: وين يطلع الصوت (الأصل: السماعة مباشرة) */
  start(ac, out) {
    if (this.ac || !ac) return; this.ac = ac; const to = out || ac.destination, [b, fb] = buffers(ac);
    const src = (this.src = ac.createBufferSource()); src.buffer = b; src.loop = true; src.loopEnd = 23.5; this.lp = ac.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 5200; this.g = ac.createGain(); this.g.gain.value = 0; src.connect(this.lp).connect(this.g).connect(to); src.start();
    this.fs = ac.createBufferSource(); this.fs.buffer = fb; this.fs.loop = true; this.fg = ac.createGain(); this.fg.gain.value = 0; this.pan = ac.createStereoPanner ? ac.createStereoPanner() : null; if (this.pan) this.fs.connect(this.fg).connect(this.pan).connect(to); else this.fs.connect(this.fg).connect(to); this.fs.start();
  }
  /* sea: قد ايش البحر قريب ٠..١ ، inn: داخل بيت (الصوت يجي مكتوم)، fire: نار قريبة ٠..١ ، p: يمين/يسار */
  set(sea, inn, fire, p = 0) { if (!this.ac) return; const t = this.ac.currentTime; this.g.gain.setTargetAtTime(sea * this.v * 1.5, t, 0.5); this.lp.frequency.setTargetAtTime(inn ? 850 : 5200, t, 0.35); this.fg.gain.setTargetAtTime(fire * this.v * 0.5, t, 0.3); if (this.pan) this.pan.pan.setTargetAtTime(clamp(p, -0.8, 0.8), t, 0.1); }
  stop() { if (!this.ac) return; for (const s of [this.src, this.fs]) try { s.stop(); s.disconnect(); } catch (e) { /* */ } this.ac = null; }
}
