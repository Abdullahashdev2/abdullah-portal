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

/* صوت السيارة: الطريق تحت الكفرات، الهوا، ومكينة هادية. يتبع السرعة، ونفخة هوا عند كل عمود نور */
export class Ride {
  /* glide: طيران شراعي (هوا بس، بدون مكينة ولا طريق) */
  constructor(v = 1, glide = false) { this.v = v; this.g = []; this.gl = glide; }
  start(ac, out) {
    if (this.ac || !ac) return; this.ac = ac; this.out = ac.createGain(); this.out.gain.value = 0; this.out.connect(out || ac.destination); const n = ac.sampleRate * 3, b = (this.nz = ac.createBuffer(1, n, ac.sampleRate)), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const src = (f, hz, q) => { const s = ac.createBufferSource(), l = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; s.loop = true; l.type = f; l.frequency.value = hz; l.Q.value = q; g.gain.value = 0; s.connect(l); l.connect(g); g.connect(this.out); s.start(0, Math.random() * 2.5); this.g.push(s, l, g); return { g, l }; };
    const osc = (hz, k, lp) => { const o = ac.createOscillator(), l = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = hz; l.type = 'lowpass'; l.frequency.value = lp; g.gain.value = k; o.connect(l); l.connect(g); g.connect(this.out); o.start(); this.g.push(o, l, g); return { o, g }; };
    this.road = src('lowpass', 420, 0.5); this.wind = src('bandpass', 760, 0.45); const e = this.gl ? 0 : 1; this.e1 = osc(41, 0.05 * e, 210); this.e2 = osc(82.6, 0.025 * e, 260); this.out.gain.setTargetAtTime(this.v, ac.currentTime, 0.5);
  }
  /* m/ث. ينادى كل فريم أو أقل */
  set(speed) {
    const ac = this.ac; if (!ac) return; const t = ac.currentTime; if (t - (this.lt || 0) < 0.1) return; this.lt = t; const k = clamp(speed / 15, 0, 1.7), gust = 0.5 + 0.5 * Math.sin(t * 0.37) * Math.sin(t * 0.11), hz = 24 + 17 * k + Math.sin(t * 0.21) * 1.2 * k;
    this.road.g.gain.setTargetAtTime((this.gl ? 0.11 : 0.2) * k, t, 0.5); this.road.l.frequency.setTargetAtTime(260 + 160 * k, t, 0.5); this.wind.g.gain.setTargetAtTime(this.gl ? (0.035 + 0.05 * gust) * k + 0.03 * k * k : (0.06 + 0.05 * gust) * k * k, t, 0.6); if (this.gl) this.wind.l.frequency.setTargetAtTime(420 + 420 * k + 160 * gust, t, 0.6); this.e1.o.frequency.setTargetAtTime(hz, t, 0.5); this.e2.o.frequency.setTargetAtTime(hz * 2.014, t, 0.5); this.out.gain.setTargetAtTime(this.v, t, 0.3);
  }
  /* نورس بعيد: نغمتين تنزل، خفيفة */
  gull(pan = 0) {
    const ac = this.ac; if (!ac) return; let t = ac.currentTime + 0.02; const n = 2 + ((Math.random() * 3) | 0), o = ac.createOscillator(), m = ac.createOscillator(), mg = ac.createGain(), f = ac.createBiquadFilter(), g = ac.createGain(), p = ac.createStereoPanner ? ac.createStereoPanner() : null; o.type = 'triangle'; m.frequency.value = 31; mg.gain.value = 46; m.connect(mg); mg.connect(o.frequency); f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 1.1; g.gain.value = 0; o.connect(f); f.connect(g); if (p) { p.pan.value = clamp(pan, -0.9, 0.9); g.connect(p); p.connect(this.out); } else g.connect(this.out);
    const t0 = t; for (let i = 0; i < n; i++) { const d = 0.24 + Math.random() * 0.16, h = 1250 + Math.random() * 260; o.frequency.setValueAtTime(h * 0.82, t); o.frequency.linearRampToValueAtTime(h, t + d * 0.25); o.frequency.exponentialRampToValueAtTime(h * 0.6, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.02, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0002, t + d); t += d + 0.08 + Math.random() * 0.12; } o.start(t0); m.start(t0); o.stop(t + 0.1); m.stop(t + 0.1);
  }
  pass() {
    const ac = this.ac; if (!ac) return; const t = ac.currentTime + 0.01, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = this.nz; f.type = 'bandpass'; f.frequency.setValueAtTime(1500, t); f.frequency.exponentialRampToValueAtTime(700, t + 0.6); f.Q.value = 0.8; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.07, t + 0.18); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
    s.connect(f); f.connect(g); g.connect(this.out); s.start(t, Math.random() * 2, 0.75);
  }
  stop() { if (!this.ac) return; for (const n of this.g) { try { if (n.stop) n.stop(); n.disconnect(); } catch (e) { /* */ } } try { this.out.disconnect(); } catch (e) { /* */ } this.g = []; this.ac = null; }
}

/* صوت السفينة: هوا بالأشرعة، خشب يصرّ على مهل مع التمايل، وحبل يدق بالصاري. كله ينحسب بالجهاز */
export class Deckside {
  constructor(v = 0.6) { this.v = v; this.n = []; this.c = 3; this.k = 6; }
  start(ac, out) {
    if (this.ac || !ac) return; this.ac = ac; const o = (this.out = ac.createGain()); o.gain.value = 0; o.connect(out || ac.destination); const L = ac.sampleRate * 4, b = (this.nz = ac.createBuffer(1, L, ac.sampleRate)), d = b.getChannelData(0); for (let i = 0; i < L; i++) d[i] = Math.random() * 2 - 1;
    const s = ac.createBufferSource(), f = (this.f = ac.createBiquadFilter()), g = (this.g = ac.createGain()); s.buffer = b; s.loop = true; f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = 0.55; g.gain.value = 0.08; s.connect(f); f.connect(g); g.connect(o); s.start(); this.n.push(s, f, g); o.gain.setTargetAtTime(this.v, ac.currentTime, 0.6);
  }
  /* roll: ميلان السفينة بالراديان، v: سرعتها، dt بالثانية */
  tick(dt, t, v, sway) {
    const ac = this.ac; if (!ac) return; const T = ac.currentTime; if (T - (this.lt || 0) > 0.15) { this.lt = T; const w = 0.5 + 0.5 * Math.sin(t * 0.31) * Math.sin(t * 0.13 + 1); this.g.gain.setTargetAtTime(0.05 + 0.08 * w + 0.018 * v, T, 0.6); this.f.frequency.setTargetAtTime(330 + 230 * w, T, 0.7); this.out.gain.setTargetAtTime(this.v, T, 0.3); }
    this.c -= dt * (0.25 + sway); if (this.c < 0) { this.c = 3.5 + Math.random() * 6; this.creak(); } this.k -= dt * (0.25 + sway); if (this.k < 0) { this.k = 7 + Math.random() * 12; this.knock(); }
  }
  pan(p) { const a = this.ac; if (!a.createStereoPanner) return this.out; const q = a.createStereoPanner(); q.pan.value = p; q.connect(this.out); return q; }
  /* صرير: نبضات احتكاك تبطي وتسرع، تمر على رنين الخشب */
  creak() {
    const ac = this.ac, t = ac.currentTime + 0.02, D = 0.7 + Math.random() * 0.9, n = Math.ceil(ac.sampleRate * D), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0), f0 = 26 + Math.random() * 22; let ph = 0;
    for (let i = 0; i < n; i++) { const u = i / n, f = f0 * (0.6 + 0.9 * Math.sin(Math.PI * u)) * (1 + 0.12 * Math.sin(u * 37)); ph += f / ac.sampleRate; if (ph >= 1) { ph -= 1; const a = Math.sin(Math.PI * u) ** 1.4 * (0.6 + 0.4 * Math.random()); for (let k = 0; k < 90 && i + k < n; k++) d[i + k] += (Math.random() * 2 - 1) * a * Math.exp(-k / 22); } }
    const s = ac.createBufferSource(), g = ac.createGain(), o = this.pan(Math.random() * 1.4 - 0.7); s.buffer = b; g.gain.value = 1.9; /* ينسمع خفيف فوق صوت البحر: أعلى نقطة ٠٫١ تقريباً */ for (const [hz, q, a] of [[310, 9, 1], [620, 11, 0.55], [1140, 8, 0.2]]) { const f = ac.createBiquadFilter(), h = ac.createGain(); f.type = 'bandpass'; f.frequency.value = hz * (0.9 + Math.random() * 0.25); f.Q.value = q; h.gain.value = a * 2.2; s.connect(f); f.connect(h); h.connect(g); } g.connect(o); s.start(t); s.onended = () => { try { g.disconnect(); if (o !== this.out) o.disconnect(); } catch (e) { /* */ } };
  }
  /* حبل يلمس الصاري: دقة خشب خفيفة أو ثنتين */
  knock() {
    const ac = this.ac, o = this.pan(Math.random() - 0.5); let t = ac.currentTime + 0.02; const n = 1 + (Math.random() * 2 | 0); for (let i = 0; i < n; i++) { const s = ac.createOscillator(), g = ac.createGain(), f = 210 + Math.random() * 60; s.type = 'triangle'; s.frequency.setValueAtTime(f * 1.5, t); s.frequency.exponentialRampToValueAtTime(f, t + 0.03); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.11, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16); s.connect(g); g.connect(o); s.start(t); s.stop(t + 0.2); if (i === n - 1 && o !== this.out) s.onended = () => { try { o.disconnect(); } catch (e) { /* */ } }; t += 0.24 + Math.random() * 0.2; }
  }
  stop() { if (!this.ac) return; for (const n of this.n) { try { if (n.stop) n.stop(); n.disconnect(); } catch (e) { /* */ } } try { this.out.disconnect(); } catch (e) { /* */ } this.n = []; this.ac = null; }
}
