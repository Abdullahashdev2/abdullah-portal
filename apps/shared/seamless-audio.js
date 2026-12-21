/* 🔁 SeamlessAudio: تكرار صوت طول الليل بدون أي قطع ولا سكتة
   المشكلة القديمة: قبل نهاية الملف كنا نرجع للبداية (currentTime = 0). هذا يقفز جزء من الثانية ويوقّف المشغّل لحظة: قطع مسموع.
   الحل: الملف = نفس الحلقة مكرّرة (reps ≥ 2). عندنا مشغّلين على نفس الملف:
     قبل نهاية الأول بـ٤ ثواني، الثاني يبدأ من «نفس النقطة» بالحلقة الأولى (نفس الصوت بالضبط)،
     ويتبادلون بدمج ناعم (مجموع الطاقة ثابت). المشغّل اللي يسمعه الشخص ما يوقف ولا يقفز أبد.
   على آيفون (الصوت ما يتغيّر من الكود) التبادل يصير بتداخل قصير جداً بدل الدمج.
   const p = new SeamlessAudio(url, loopSeconds, reps); await p.play(); p.volume = .5; p.pause(); p.destroy(); */
(function () {
  'use strict';
  const XFADE = 2.4, LEAD = 4.0; /* XFADE أقصر من LEAD: الدمج يخلص قبل نهاية الملف */
  function volSettable() { try { const a = new Audio(); a.volume = 0.5; return Math.abs(a.volume - 0.5) < 0.01; } catch (e) { return false; } }
  const CAN_VOL = volSettable();
  class SeamlessAudio {
    constructor(src, loop, reps) {
      this.loop = loop; this.reps = Math.max(1, reps | 0); this.v = 1; this.mix = 1; this.on = false; this.hand = null; this.retries = []; this.stats = { handovers: 0, endedFallback: 0 };
      this.el = [0, 1].map(() => { const a = new Audio(src); a.preload = 'auto'; a.setAttribute('playsinline', ''); a.loop = false; a.volume = 0; return a; });
      this.cur = 0; this.mine = new Set();
      this.el.forEach((a, i) => {
        a.addEventListener('timeupdate', () => this.check());
        a.addEventListener('ended', () => { if (this.on && i === this.cur) { this.stats.endedFallback++; this.hand = null; try { a.currentTime = 0; } catch (e) { /* */ } a.play().catch(() => {}); this.apply(); } });
        /* الجوال وقّف الصوت من نفسه (مو إحنا): نرجّعه، بس مو أكثر من ٤ مرات بالدقيقة */
        a.addEventListener('pause', () => {
          if (!this.on || this.mine.has(a) || i !== this.cur) return; const now = Date.now(); this.retries = this.retries.filter((t) => now - t < 60000); if (this.retries.length >= 4) return; this.retries.push(now);
          setTimeout(() => { if (this.on && i === this.cur && a.paused) a.play().catch(() => {}); }, 400);
        });
      });
      this.iv = setInterval(() => this.check(), 300);
    }
    get a() { return this.el[this.cur]; }
    get paused() { return !this.on; }
    get volume() { return this.v; }
    set volume(v) { this.v = Math.max(0, Math.min(1, v)); this.apply(); }
    get currentTime() { return this.a.currentTime; }
    apply() {
      if (!CAN_VOL) return; const h = this.hand;
      if (h) { const k = Math.min(1, Math.max(0, (performance.now() - h.t0) / ((h.dur || XFADE) * 1000))); this.el[h.from].volume = this.v * Math.cos(k * Math.PI / 2); this.el[h.to].volume = this.v * Math.sin(k * Math.PI / 2); }
      else { this.a.volume = this.v; this.el[1 - this.cur].volume = 0; }
    }
    async play() { this.on = true; this.mine.delete(this.a); this.apply(); await this.a.play(); this.apply(); }
    pause() { this.on = false; this.hand = null; this.el.forEach((a) => { this.mine.add(a); a.pause(); }); }
    destroy() { this.pause(); clearInterval(this.iv); this.el.forEach((a) => { a.removeAttribute('src'); try { a.load(); } catch (e) { /* */ } }); }
    check() {
      if (!this.on) return; const a = this.a; if (!a.duration || !isFinite(a.duration)) return;
      if (this.hand) { this.apply(); return; }
      /* التبادل بس بآخر نسخة من الحلقة، وقبل النهاية بشوي (لازم نقدر نرجع «حلقة كاملة» لنفس النقطة) */
      const back = this.loop * (this.reps - 1), lead = Math.min(LEAD, this.loop / 2);
      if (this.reps < 2 || a.currentTime < back + 0.05 || a.duration - a.currentTime > lead) return;
      this.handover();
    }
    async handover() {
      const from = this.cur, to = 1 - from, A = this.el[from], B = this.el[to];
      const h = { from, to, t0: Infinity }; this.hand = h;
      const back = this.loop * (this.reps - 1);
      try {
        B.volume = 0; this.mine.delete(B);
        B.currentTime = Math.max(0, A.currentTime - back);
        await B.play();
        if (this.hand !== h) return;
        /* نضبط النقطة لو التشغيل تأخّر (والثاني لسه صامت) */
        const want = A.currentTime - back; if (CAN_VOL && Math.abs(B.currentTime - want) > 0.05) B.currentTime = Math.max(0, want);
      } catch (e) { this.hand = null; return; }
      this.stats.handovers++;
      if (!CAN_VOL) { /* آيفون: ما نقدر ندمج، فنخلّيهم يتداخلون لحظة بس عشان ما فيه سكتة */ setTimeout(() => { if (this.hand !== h) return; this.cur = to; this.mine.add(A); A.pause(); this.hand = null; }, 90); return; }
      h.t0 = performance.now(); h.dur = Math.min(XFADE, Math.max(0.3, (A.duration - A.currentTime) - 0.4));
      const step = () => {
        if (this.hand !== h) return; this.apply();
        if (performance.now() - h.t0 < h.dur * 1000) { setTimeout(step, 40); return; }
        this.cur = to; this.hand = null; this.mine.add(A); A.pause(); A.volume = 0; this.apply();
      };
      step();
    }
  }
  SeamlessAudio.canVolume = CAN_VOL;
  window.SeamlessAudio = SeamlessAudio;
})();
