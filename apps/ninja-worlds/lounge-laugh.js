// «ضحكتك تبين»: نعرف إنك تضحك من إيقاع صوتك («ها-ها-ها») بجهازك أنت، ونرسل لشريكك بس «يضحك / ما يضحك».
// ما يطلع صوت ولا تسجيل، والحساب كله هنا بالجهاز.
// الضحكة غير الكلام: نبضات قصيرة منتظمة (٣–٨ بالثانية) وبينها نَفَس واطي، وكل نبضة قريبة من اللي قبلها بالقوة.
// الكلام فيه مقاطع بأطوال مختلفة وفراغات غير منتظمة. فنطلب ٤ نبضات ورا بعض بإيقاع ثابت ونزلة عميقة بينها.

const HOP = 0.01; /* إطار كل ١٠ ملي ثانية */

/* الحساب نفسه (بدون صوت المتصفح): ينفع للفحص بـNode */
export class LaughCore {
  constructor() { this.reset(); }
  reset() {
    this.t = 0; this.floor = -70; this.pk = -60; this.st = 0; this.bPk = -99; this.bOn = 0; this.dip = 0;
    this.ons = []; this.hold = 0; this.w = 0; this.hits = 0;
  }
  /* إطار واحد: مستوى الصوت بالديسيبل (RMS) */
  frame(db) {
    if (!Number.isFinite(db)) db = -100;
    const t = (this.t += HOP);
    /* أرضية الهدوء: تنزل بسرعة وترتفع ببطء. وأعلى قمة قريبة: ترتفع على طول وتنزل ٦ ديسيبل بالثانية */
    this.floor += (db - this.floor) * (db < this.floor ? 0.25 : 0.0015);
    this.pk = Math.max(db, this.pk - 0.06);
    if (this.st === 0) {
      this.dip = Math.min(this.dip, db);
      if (db > this.floor + 12 && db > this.pk - 14 && db > -52) {
        this.st = 1; this.bPk = db; this.bOn = t;
        this.ons.push({ t, pk: db, dip: this.dip, dur: HOP });
      }
    } else {
      const b = this.ons[this.ons.length - 1]; if (db > this.bPk) this.bPk = db; if (b) { b.pk = this.bPk; b.dur = t - this.bOn + HOP; }
      if (db < this.bPk - 9 || db < this.floor + 7) { this.st = 0; this.dip = db; }
    }
    while (this.ons.length > 1 && (t - this.ons[0].t > 2.2 || this.ons.length > 14)) this.ons.shift();
    if (this.check(t)) { if (this.hold <= 0) this.hits++; this.hold = 0.9; }
    this.hold -= HOP;
    const on = this.hold > 0 ? 1 : 0;
    this.w += (on - this.w) * (on ? 0.14 : 0.035);
    return this.w;
  }
  check(t) {
    const o = this.ons, n = o.length; if (n < 4 || t - o[n - 1].t > 0.42) return false;
    /* نرجع لورا من آخر نبضة ما دام الفرق بين النبضات فرق ضحك، وبعدين نجرب آخر ٤ وآخر ٥… (عشان كلمة قبل الضحكة ما تخرّب الحساب) */
    let k0 = n - 1; while (k0 > 0) { const d = o[k0].t - o[k0 - 1].t; if (d < 0.12 || d > 0.34) break; k0--; }
    for (let k = n - 4; k >= k0; k--) if (this.run(k, n)) return true;
    return false;
  }
  run(k, n) {
    const o = this.ons; let m = 0; for (let i = k + 1; i < n; i++) m += o[i].t - o[i - 1].t; m /= n - 1 - k;
    let v = 0; for (let i = k + 1; i < n; i++) { const d = o[i].t - o[i - 1].t - m; v += d * d; }
    if (Math.sqrt(v / (n - 1 - k)) / m > 0.22) return false;
    let pmax = -999, pmin = 999;
    for (let i = k; i < n; i++) { const b = o[i]; if (b.pk > pmax) pmax = b.pk; if (b.pk < pmin) pmin = b.pk; }
    if (pmax - pmin > 9) return false;
    for (let i = k + 1; i < n; i++) if (o[i].pk - o[i].dip < 12) return false; /* نزلة عميقة (نَفَس) قبل كل نبضة */
    for (let i = k; i < n - 1; i++) if (o[i].dur > m * 0.62) return false; /* النبضة قصيرة والفراغ أطول */
    return true;
  }
}

/* أذن الضحكة: تقرا المايك بإطارات ١٠ ملي ثانية مهما كانت سرعة الرسم */
export class LaughEar {
  constructor() { this.core = new LaughCore(); this.an = null; this.src = null; this.buf = null; this.last = 0; this.pend = 0; this.lastDb = -100; }
  attach(ac, stream) {
    this.detach();
    try {
      this.ac = ac; this.src = ac.createMediaStreamSource(stream); this.an = ac.createAnalyser(); this.an.fftSize = 16384; this.an.smoothingTimeConstant = 0;
      /* نقرا آخر ثلث ثانية كل فريم (ونحسب بس الجديد): حتى لو الجهاز بطيء والفريمات قليلة ما يضيع إيقاع الضحكة */
      this.src.connect(this.an); this.buf = new Float32Array(16384); this.last = ac.currentTime; this.pend = 0; this.core.reset();
    } catch (e) { this.detach(); }
  }
  detach() { try { if (this.src) this.src.disconnect(); } catch (e) {} this.src = this.an = null; this.core.reset(); }
  /* كل فريم: ترجع قوة الضحكة ٠–١ */
  tick() {
    const an = this.an, ac = this.ac; if (!an || !ac) return 0;
    const sr = ac.sampleRate, hop = Math.round(sr * HOP), now = ac.currentTime;
    this.pend += Math.max(0, now - this.last) * sr; this.last = now;
    let n = Math.floor(this.pend / hop); if (n <= 0) return this.core.w; this.pend -= n * hop;
    const fit = Math.floor(this.buf.length / hop);
    /* فريم الرسم تأخر أكثر من اللي نقدر نقرا: نكمل الوقت بآخر مستوى عشان الإيقاع يبقى صح */
    for (; n > fit; n--) this.core.frame(this.lastDb);
    an.getFloatTimeDomainData(this.buf);
    const b = this.buf, end = b.length;
    for (let j = n; j >= 1; j--) {
      let s = 0; const a = end - j * hop; for (let i = a; i < a + hop; i++) s += b[i] * b[i];
      this.lastDb = 10 * Math.log10(s / hop + 1e-12); this.core.frame(this.lastDb);
    }
    return this.core.w;
  }
}
