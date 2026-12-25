// «مساحتنا» — معالج الصوت (يشتغل بخيط الصوت، AudioWorklet).
// يغيّر طبقة الصوت (pitch) ونبرة الحنجرة (formants) كل وحدة لحالها، عشان الصوت يطلع إنسان مو «كرتون»:
//   ١) نحلل الصوت بإطارات (STFT) ونطلع «غلاف» الطيف (شكل الفم والحلق) بالـcepstrum.
//   ٢) نشيل الغلاف (يبقى «المصدر»: الأوتار الصوتية)، ونحرّك قمم المصدر بنسبة الطبقة مع قفل الطور حول كل قمة
//      (Laroche & Dolson) — هذا اللي يخلّي الصوت واضح بدون «رنّة معدنية».
//   ٣) نرجّع الغلاف بمكانه (أو نمطّه بنسبة النبرة) ونركّب الإطارات من جديد.
// التأخير ≈ ٣٢ ملي ثانية (٤٨ كيلو). الوضع العادي يمرّر الصوت كما هو بدون تأخير.
/* global sampleRate, registerProcessor, AudioWorkletProcessor */

function makeFFT(N) {
  const lev = Math.log2(N) | 0, rev = new Uint32Array(N), cos = new Float64Array(N / 2), sin = new Float64Array(N / 2);
  for (let i = 0; i < N; i++) { let r = 0; for (let b = 0; b < lev; b++) r |= ((i >> b) & 1) << (lev - 1 - b); rev[i] = r; }
  for (let i = 0; i < N / 2; i++) { cos[i] = Math.cos((2 * Math.PI * i) / N); sin[i] = Math.sin((2 * Math.PI * i) / N); }
  /* inv=1: عكسي (بدون قسمة على N) */
  return (re, im, inv) => {
    for (let i = 0; i < N; i++) { const j = rev[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    for (let size = 2; size <= N; size <<= 1) {
      const half = size >> 1, step = N / size;
      for (let i = 0; i < N; i += size) {
        for (let j = 0, k = 0; j < half; j++, k += step) {
          const a = i + j, b = a + half, c = cos[k], s = inv ? sin[k] : -sin[k];
          const tr = re[b] * c - im[b] * s, ti = re[b] * s + im[b] * c;
          re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
        }
      }
    }
  };
}

export class VoiceShifter {
  constructor(sr) {
    const N = this.N = sr > 32000 ? 2048 : 1024, H = this.H = N / 4, half = this.half = N / 2;
    this.sr = sr; this.fft = makeFFT(N); this.p = 1; this.f = 1; this.pT = 1; this.fT = 1;
    this.win = new Float64Array(N); for (let i = 0; i < N; i++) this.win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N);
    this.inF = new Float64Array(N); this.acc = new Float64Array(N);
    this.re = new Float64Array(N); this.im = new Float64Array(N); this.cr = new Float64Array(N); this.ci = new Float64Array(N);
    this.mag = new Float64Array(half + 1); this.ph = new Float64Array(half + 1); this.lastPh = new Float64Array(half + 1); this.tb = new Float64Array(half + 1);
    this.envL = new Float64Array(half + 1); this.yr = new Float64Array(half + 1); this.yi = new Float64Array(half + 1); this.oPh = new Float64Array(half + 1);
    this.pk = new Int32Array(half); this.kt = new Int32Array(half); this.norm = 1 / (N * 1.5);
    this.lg = new Float64Array(half + 1); this.lgO = new Float64Array(half + 1); this.tmpL = new Float64Array(half + 1);
    this.Cmin = Math.round(sr * 0.001); this.Cmax = Math.round(sr * 0.0045); this.Cs = sr * 0.002; this.C = 0; this.voiced = false; this.period = 0;
    /* الشغل مقسوم على ٨ خطوات، خطوتين بكل دفعة صوت (١٢٨ عيّنة)، عشان ولا دفعة تتأخر على الجوالات الضعيفة */
    this.S = 8; this.st = this.S; this.mx = 0; this.gS = 1;
    /* طابور الخارج: يبدأ بسكوت قدّه (٢×القفزة − ٢٥٦) عشان الإطار يخلص قبل ما نحتاجه */
    this.Q = new Float32Array(8192); this.qm = 8191; this.P = Math.max(0, 2 * H - 256); this.under = 0;
    this.lat = this.P + N - H; this.reset();
  }
  reset() { this.inF.fill(0); this.acc.fill(0); this.lastPh.fill(0); this.oPh.fill(0); this.fill = this.N - this.H; this.st = this.S; this.Q.fill(0); this.qr = 0; this.qw = this.P; this.gS = 1; this.p = this.pT; this.f = this.fT; }
  set(p, f) { this.pT = p; this.fT = f; }
  run(inp, out, n) {
    const { N, H } = this;
    for (let i = 0; i < n; i++) { this.inF[this.fill++] = inp[i]; if (this.fill >= N) this.begin(); }
    const per = Math.ceil((this.S * n) / H);
    for (let k = 0; k < per && this.st < this.S; k++) this.step();
    const Q = this.Q, m = this.qm;
    for (let i = 0; i < n; i++) { if (this.qr === this.qw) { out[i] = 0; this.under++; continue; } out[i] = Q[this.qr]; this.qr = (this.qr + 1) & m; }
  }
  begin() {
    while (this.st < this.S) this.step();
    const { N, H, re, im, win, inF } = this;
    for (let i = 0; i < N; i++) { re[i] = inF[i] * win[i]; im[i] = 0; }
    inF.copyWithin(0, H, N); this.fill = N - H; this.st = 0;
    /* تغيير الإعداد بنعومة (بدون طقّة) */
    this.p += (this.pT - this.p) * 0.35; this.f += (this.fT - this.f) * 0.35;
  }
  cep(src) { const { N, half, cr, ci } = this; for (let k = 0; k <= half; k++) { cr[k] = src[k]; ci[k] = 0; if (k > 0 && k < half) { cr[N - k] = src[k]; ci[N - k] = 0; } } this.fft(cr, ci, 1); for (let i = 0; i < N; i++) { cr[i] /= N; ci[i] = 0; } }
  lift() { const { N, half, cr, ci, envL } = this, C = this.C, c0 = C * 0.8; for (let i = 1; i <= C; i++) { const w = i < c0 ? 1 : 0.5 + 0.5 * Math.cos(Math.PI * (i - c0) / (C - c0 + 1e-9)); cr[i] *= w; cr[N - i] *= w; } for (let i = C + 1; i <= N - C - 1; i++) cr[i] = 0; this.fft(cr, ci, 0); for (let k = 0; k <= half; k++) envL[k] = cr[k]; }
  /* الغلاف يلمس القمم: كل مرة ناخذ الأعلى بين الطيف والغلاف ونرجع ننعّم (Röbel & Rodet) */
  iter() { const { half, lg, envL, tmpL } = this; for (let k = 0; k <= half; k++) tmpL[k] = Math.max(lg[k], envL[k]); this.cep(tmpL); }
  step() {
    const { N, H, half, re, im, mag, ph, lastPh, tb, envL, yr, yi, oPh, pk, lg, lgO, cr } = this, TAU = 2 * Math.PI, exp = (TAU * H) / N;
    const st = this.st++;
    if (st > 0 && this.mx < 1e-7 && st < 7) { if (st === 1) { yr.fill(0); yi.fill(0); } return; }
    switch (st) {
      case 0: {
        this.fft(re, im, 0); let mx = 0;
        for (let k = 0; k <= half; k++) {
          const m = Math.hypot(re[k], im[k]), a = Math.atan2(im[k], re[k]); mag[k] = m; if (m > mx) mx = m;
          let d = a - lastPh[k] - k * exp; lastPh[k] = a; ph[k] = a;
          d -= TAU * Math.round(d / TAU); tb[k] = k + (d * N) / (TAU * H);
        }
        this.mx = mx; const fl = mx * 1e-5 + 1e-12;
        for (let k = 0; k <= half; k++) { lg[k] = Math.log(mag[k] + fl); lgO[k] = lg[k]; }
        break;
      }
      case 1: {
        this.cep(lg);
        /* الطبقة من نفس الـcepstrum: أعلى قمة بين ٧٠ و٤٠٠ هرتز ← نعومة الغلاف (نص الدورة) */
        const q0 = Math.round(this.sr / 400), q1 = Math.min(half - 1, Math.round(this.sr / 70)); let qb = 0, qv = 0;
        for (let q = q0; q <= q1; q++) if (cr[q] > qv) { qv = cr[q]; qb = q; }
        const voiced = qv > 0.08; this.voiced = voiced; this.period = voiced ? qb : 0;
        this.Cs += ((voiced ? qb * 0.5 : this.sr * 0.002) - this.Cs) * 0.5;
        this.C = Math.max(this.Cmin, Math.min(this.Cmax, Math.round(this.Cs)));
        /* تحت أول توافقية ما فيه صوت، فنسطّحها على قيمتها عشان ما تسحب الغلاف لتحت */
        if (voiced) { const k0 = Math.min(half, Math.round((N / qb) * 1.15)); let m0 = -1e9, km = 0; for (let k = Math.max(1, Math.round((N / qb) * 0.6)); k <= k0; k++) if (lg[k] > m0) { m0 = lg[k]; km = k; } for (let k = 0; k < km; k++) lg[k] = m0; this.cep(lg); }
        break;
      }
      case 2: case 3: case 4: this.lift(); this.iter(); break;
      case 5: {
        this.lift();
        /* القمم: نحكم عليها بعد ما نشيل الغلاف، مع حد أدنى مطلق عشان ما نكبّر الضجيج */
        const thrA = this.mx * 1e-5; let wMax = -1e9, np = 0;
        for (let k = 1; k < half; k++) { const w = lgO[k] - envL[k]; if (w > wMax) wMax = w; }
        const thrW = wMax - 4.6;
        for (let k = 2; k < half - 2; k++) { const m = mag[k]; if (m > thrA && m > mag[k - 1] && m >= mag[k + 1] && m > mag[k - 2] && m >= mag[k + 2] && lgO[k] - envL[k] > thrW) pk[np++] = k; }
        this.np = np; break;
      }
      case 6: {
        const p = this.p, f = this.f, np = this.np, kt = this.kt; yr.fill(0); yi.fill(0);
        const envAt = (x) => { if (x <= 0) return envL[0]; if (x >= half) return envL[half]; const i = x | 0, t = x - i; return envL[i] + (envL[i + 1] - envL[i]) * t; };
        /* كل قمة تنتقل لمكانها الجديد مع قفل الطور حولها. منطقتها بالمصدر: لين أوطى نقطة بين القمتين؛ وبالخارج: لين نص المسافة للجارة (ما تتداخل) */
        for (let q = 0; q < np; q++) kt[q] = Math.round(tb[pk[q]] * p);
        let eIn = 0, eOut = 0;
        for (let k = 1; k < half; k++) eIn += mag[k] * mag[k];
        for (let q = 0; q < np; q++) {
          const kp = pk[q], ktq = kt[q]; if (ktq < 1 || ktq >= half) continue;
          let a = q === 0 ? 0 : pk[q - 1], b = q === np - 1 ? half : pk[q + 1];
          if (q > 0) { let mi = a; for (let k = a; k <= kp; k++) if (mag[k] < mag[mi]) mi = k; a = mi + 1; }
          if (q < np - 1) { let mi = kp; for (let k = kp; k <= b; k++) if (mag[k] < mag[mi]) mi = k; b = mi; }
          const s = ktq - kp, lo = q === 0 ? Math.max(1, a + s) : Math.max(a + s, ((kt[q - 1] + ktq) >> 1) + 1), hi = q === np - 1 ? Math.min(half - 1, b + s) : Math.min(b + s, (ktq + kt[q + 1]) >> 1);
          const target = tb[kp] * p, r = oPh[ktq] + target * exp - ph[kp], c = Math.cos(r), sn = Math.sin(r);
          for (let j = Math.max(1, lo); j <= hi && j < half; j++) {
            const i = j - s, g = Math.exp(envAt(j / f) - envL[i]), xr = (re[i] * c - im[i] * sn) * g, xi = (re[i] * sn + im[i] * c) * g;
            yr[j] += xr; yi[j] += xi;
          }
        }
        for (let k = 1; k < half; k++) eOut += yr[k] * yr[k] + yi[k] * yi[k];
        for (let k = 0; k <= half; k++) { if (yr[k] !== 0 || yi[k] !== 0) oPh[k] = Math.atan2(yi[k], yr[k]); else oPh[k] += k * exp; }
        /* نفس علوّ الصوت تقريباً (ناعم، بين ٠٫٦ و١٫٧) */
        if (eOut > 1e-20 && eIn > 1e-20) { const g = Math.min(1.7, Math.max(0.6, Math.sqrt(eIn / eOut))); this.gS += (g - this.gS) * 0.15; }
        break;
      }
      case 7: {
        const { win, acc, norm, Q, qm } = this, g = this.mx < 1e-7 ? 0 : this.gS;
        for (let k = 0; k <= half; k++) { re[k] = yr[k] * g; im[k] = yi[k] * g; }
        re[0] = 0; im[0] = 0; re[half] = 0; im[half] = 0;
        for (let k = 1; k < half; k++) { re[N - k] = re[k]; im[N - k] = -im[k]; }
        this.fft(re, im, 1);
        for (let i = 0; i < N; i++) acc[i] += re[i] * win[i] * norm;
        for (let k = 0; k < H; k++) { Q[this.qw] = acc[k]; this.qw = (this.qw + 1) & qm; }
        acc.copyWithin(0, H, N); acc.fill(0, N - H);
        break;
      }
    }
  }
}

/* ---------- العقدة اللي يشغّلها المتصفح ---------- */
if (typeof AudioWorkletProcessor !== 'undefined') {
  class VoiceFx extends AudioWorkletProcessor {
    constructor(opt) {
      super(); this.vs = new VoiceShifter(sampleRate); this.on = false; this.lv = 0; this.lt = 0;
      const apply = (d) => {
        if (!d || typeof d !== 'object') return; const p = Number(d.p), f = Number(d.f);
        if (Number.isFinite(p) && Number.isFinite(f) && p >= 0.4 && p <= 2.5 && f >= 0.6 && f <= 1.6) this.vs.set(p, f);
        const on = !!d.on; if (on && !this.on) this.vs.reset(); this.on = on;
      };
      apply(opt && opt.processorOptions); this.port.onmessage = (e) => apply(e.data);
    }
    process(inputs, outputs) {
      const inp = inputs[0] && inputs[0][0], out = outputs[0] && outputs[0][0]; if (!out) return true;
      const n = out.length;
      if (!inp) { out.fill(0); return true; }
      /* وهو طافي يطلع سكوت، مو صوتك الأصلي: هالمسار يروح لشريكك، فما يمر منه الصوت الخام أبداً (حتى لحظة) */
      if (!this.on) { out.fill(0); return true; }
      this.vs.run(inp, out, n);
      /* مستوى الخارج (للاختبار ولمؤشر المايك) كل ربع ثانية تقريباً */
      let s = 0; for (let i = 0; i < n; i++) s += out[i] * out[i]; this.lv = Math.max(this.lv * 0.9, Math.sqrt(s / n));
      if (++this.lt >= 94) { this.lt = 0; this.port.postMessage({ lv: this.lv, under: this.vs.under }); }
      return true;
    }
  }
  registerProcessor('lg-voice-fx', VoiceFx);
}
