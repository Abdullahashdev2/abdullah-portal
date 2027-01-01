/* حركة الشفايف من الصوت: يسمع الكلام ويطلع شكل الفم (بخيط الصوت، كله بالجهاز وما ينرسل شي).
   كل ١٠ ملي ثانية: خصائص الصوت (طيف ميل ← ١٢ رقم + كم الصوت فيه نغمة + كم نازل عن أعلى صوت قريب)،
   وشبكة صغيرة جداً (أوزانها بالملف) تقول أي شكل. والضجة الثابتة (هوا، محرك، موج، مكيف) ما تفتح الفم.
   الملف نفسه يشتغل بـ Node للتدريب والفحص (tools/lips). */
/* global sampleRate, registerProcessor, AudioWorkletProcessor */
export const CLS = ['sil', 'a', 'i', 'u', 'm', 's', 'sh', 'f', 'c'];
const SR = 16000, FN = 400, HOP = 160, FFT = 512, NM = 24, NC = 12, NF = NC + 2, CTX = [-4, -2, 0, 2], LOOK = 2, RB = 16;
/* متوسط البداية (من بيانات التدريب) */
const CM0 = [-0.71, 0.36, 0.21, 0.03, -0.27, -0.05, -0.21, 0, -0.04, -0.04, -0.06, 0.03];
export const IN = NF * CTX.length;

export class LipsCore {
  constructor(rate, net) {
    this.net = net || null; this.r = rate / SR; this.pos = 0;
    /* مرشّح قبل ما ننزّل التردد */
    const T = this.T = Math.max(1, Math.round(this.r * 8)) * 2 + 1, cut = Math.min(0.5, 0.46 / this.r), h = this.fir = new Float32Array(T); let s = 0;
    for (let i = 0; i < T; i++) { const x = i - (T - 1) / 2; h[i] = (x === 0 ? 2 * cut : Math.sin(2 * Math.PI * cut * x) / (Math.PI * x)) * (0.54 - 0.46 * Math.cos((2 * Math.PI * i) / (T - 1))); s += h[i]; } for (let i = 0; i < T; i++) h[i] /= s;
    this.in = new Float32Array(T); this.iw = 0;
    this.buf = new Float32Array(FN); this.bn = 0; this.win = Float32Array.from({ length: FN }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * (i + 0.5)) / FN));
    this.re = new Float32Array(FFT); this.im = new Float32Array(FFT); this.cs = Float32Array.from({ length: FFT / 2 }, (_, i) => Math.cos((2 * Math.PI * i) / FFT)); this.sn = Float32Array.from({ length: FFT / 2 }, (_, i) => -Math.sin((2 * Math.PI * i) / FFT));
    const mel = (f) => 2595 * Math.log10(1 + f / 700), inv = (m) => 700 * (10 ** (m / 2595) - 1), lo = mel(100), hi = mel(7000); this.mb = []; for (let m = 0; m < NM; m++) { const a = inv(lo + ((hi - lo) * m) / (NM + 1)), b = inv(lo + ((hi - lo) * (m + 1)) / (NM + 1)), c = inv(lo + ((hi - lo) * (m + 2)) / (NM + 1)), w = []; for (let k = 1; k < FFT / 2; k++) { const f = (k * SR) / FFT; if (f > a && f < c) w.push([k, f < b ? (f - a) / (b - a) : (c - f) / (c - b)]); } if (!w.length) w.push([Math.round((b * FFT) / SR), 1]); this.mb.push(w); }
    this.dct = []; for (let c = 1; c <= NC; c++) this.dct.push(Float32Array.from({ length: NM }, (_, m) => Math.cos((Math.PI * c * (m + 0.5)) / NM) * 2 / NM));
    this.lm = new Float32Array(NM); this.ac = new Float32Array(FN / 2);
    this.F = Array.from({ length: RB }, () => new Float32Array(NF)); this.D = new Float32Array(RB); this.Vc = new Float32Array(RB); this.fi = 0;
    /* أقل صوت بآخر ثانيتين (أرضية الضجة) وأعلى صوت قريب */
    this.mn = new Float32Array(20).fill(0); this.mi = 0; this.mk = 99; this.mc = 0; this.floor = -60; this.sm = -90; this.pk = -90; this.gate = 0; this.hang = 0; this.vAv = 0;
    this.cm = new Float32Array(NC); this.cm.set(CM0); this.cn = 0;
    this.x = new Float32Array(IN); this.h = net ? new Float32Array(net.h) : null; this.p = new Float32Array(CLS.length); this.onfeat = null; this.onout = null; this.n = 0;
  }
  push(d) {
    const T = this.T, q = this.in, h = this.fir;
    for (let i = 0; i < d.length; i++) {
      q[this.iw] = d[i]; this.iw = (this.iw + 1) % T; this.pos += 1;
      if (this.pos >= this.r) { this.pos -= this.r; let s = 0, j = this.iw; for (let k = 0; k < T; k++) { s += q[j] * h[k]; if (++j === T) j = 0; }
        this.buf[this.bn++] = s; if (this.bn === FN) { this.frame(); this.buf.copyWithin(0, HOP); this.bn = FN - HOP; } }
    }
  }
  frame() {
    const b = this.buf, re = this.re, im = this.im; let e = 0, m = 0; for (let i = 0; i < FN; i++) m += b[i]; m /= FN;
    for (let i = 0; i < FN; i++) { const v = b[i] - m, p = i ? b[i - 1] - m : v; e += v * v; re[i] = (v - 0.97 * p) * this.win[i]; } re.fill(0, FN); im.fill(0); const db = 10 * Math.log10(e / FN + 1e-10);
    this.fft(); const F = this.F[this.fi % RB], lm = this.lm;
    for (let k = 0; k < NM; k++) { let s = 0; for (const [i, w] of this.mb[k]) s += (re[i] * re[i] + im[i] * im[i]) * w; lm[k] = Math.log(s + 1e-7); }
    for (let c = 0; c < NC; c++) { let s = 0; const D = this.dct[c]; for (let k = 0; k < NM; k++) s += lm[k] * D[k]; F[c] = s; }
    /* نشيل لون الصوت نفسه (المايك والشخص): متوسط كلامه بآخر ثانيتين */
    if (db > this.floor + 10 && db > -58) { const k = this.cn < 40 ? 0.03 : 0.005; this.cn++; for (let c = 0; c < NC; c++) this.cm[c] += (F[c] - this.cm[c]) * k; } for (let c = 0; c < NC; c++) F[c] -= this.cm[c];
    /* النغمة: تشابه الإشارة مع نفسها (٧٠–٤٠٠ هرتز) على نصف التردد */
    const a = this.ac, H = FN / 2; for (let i = 0; i < H; i++) a[i] = b[i * 2] + b[i * 2 + 1] - 2 * m; let best = 0; for (let L = 20; L < 110; L++) { let s = 0, x = 1e-9, y = 1e-9; const n = H - L; for (let i = 0; i < n; i += 2) { const u = a[i], v = a[i + L]; s += u * v; x += u * u; y += v * v; } s /= Math.sqrt(x * y); if (s > best) best = s; }
    this.pk = Math.max(db, this.pk - 0.12); F[NC] = Math.max(-30, db - this.pk) / 10; F[NC + 1] = best; this.D[this.fi % RB] = db; this.Vc[this.fi % RB] = best;
    /* أرضية الضجة: أقل صوت (منعّم) بآخر ثانيتين */
    this.sm += (db - this.sm) * 0.3; this.mk = Math.min(this.mk, this.sm); if (++this.mc >= 10) { this.mn[this.mi++ % 20] = this.mk; this.mc = 0; this.mk = 99; } let fl = 99; const nm = Math.min(20, this.mi); for (let i = 0; i < nm; i++) if (this.mn[i] < fl) fl = this.mn[i]; if (nm) this.floor += (Math.max(-75, fl) - this.floor) * (fl < this.floor ? 0.2 : 0.05);
    this.fi++; if (this.onfeat) this.onfeat(F, this.fi - 1, db);
    if (this.fi > LOOK - CTX[0] && this.net) this.think();
  }
  ctx(x) { const c = this.fi - 1 - LOOK; for (let k = 0; k < CTX.length; k++) x.set(this.F[(c + CTX[k] + RB * 4) % RB], k * NF); return c; }
  think() {
    const N = this.net, x = this.x, h = this.h, p = this.p, c = this.ctx(x); for (let i = 0; i < IN; i++) x[i] = (x[i] - N.m[i]) * N.s[i];
    for (let j = 0, k = 0; j < N.h; j++) { let s = N.b1[j]; for (let i = 0; i < IN; i++) s += N.w1[k++] * x[i]; h[j] = s > 0 ? s : 0; }
    let mx = -1e9; for (let j = 0, k = 0; j < p.length; j++) { let s = N.b2[j]; for (let i = 0; i < N.h; i++) s += N.w2[k++] * h[i]; p[j] = s; if (s > mx) mx = s; } let t = 0; for (let j = 0; j < p.length; j++) { p[j] = Math.exp(p[j] - mx); t += p[j]; } for (let j = 0; j < p.length; j++) p[j] /= t;
    /* البوابة: أعلى من الضجة بوضوح، ومو «سكوت/ضجة» عند الشبكة، وفيه نغمة كلام قريبة */
    const db = this.D[c % RB], vo = this.Vc[c % RB], up = db - this.floor; this.vAv += ((vo > 0.55 && up > 7 ? 1 : 0) - this.vAv) * 0.06;
    const on = up > 9 && db > -58 && p[0] < 0.6 && this.vAv > 0.12; if (on) this.hang = 9; else if (this.hang > 0) this.hang--; const g = on || (this.hang > 0 && up > 5) ? 1 : 0; this.gate += (g - this.gate) * (g ? 0.5 : 0.25);
    this.lv = Math.max(0, Math.min(1, (up - 6) / 22)); this.n++; if (this.onout) this.onout(p, this.gate, this.lv, db, this.floor);
  }
  fft() {
    const re = this.re, im = this.im, n = FFT; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { const t = re[i]; re[i] = re[j]; re[j] = t; } }
    for (let L = 2; L <= n; L <<= 1) { const H = L >> 1, st = n / L; for (let i = 0; i < n; i += L) for (let k = 0; k < H; k++) { const c = this.cs[k * st], s = this.sn[k * st], a = i + k, b = a + H, xr = re[b] * c - im[b] * s, xi = re[b] * s + im[b] * c; re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi; } }
  }
}

if (typeof AudioWorkletProcessor !== 'undefined') {
  class Lips extends AudioWorkletProcessor {
    constructor(o) { super(); const c = this.c = new LipsCore(sampleRate, o.processorOptions && o.processorOptions.net); this.live = true; this.k = 0; this.a = new Float32Array(CLS.length); this.port.onmessage = (e) => { if (e.data === 'end') this.live = false; };
      /* رسالة كل ٢٠ ملي ثانية: متوسط لحظتين */
      c.onout = (p, g, lv) => { for (let i = 0; i < p.length; i++) this.a[i] += p[i] * 0.5; if (++this.k === 2) { this.port.postMessage([g, lv, ...this.a]); this.a.fill(0); this.k = 0; } }; }
    process(inp) { const ch = inp[0] && inp[0][0]; if (ch) this.c.push(ch); return this.live; }
  }
  registerProcessor('madar-lips', Lips);
}
