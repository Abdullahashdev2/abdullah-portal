/* 🔁 SeamlessAudio: تكرار صوت طول الليل بدون أي قطع ولا سكتة، حتى والشاشة طافية
   الملف = نفس الحلقة مكرّرة (reps ≥ 2)، فأي نقطتين بينهم «حلقة كاملة» يطلعون نفس الصوت بالضبط.

   ١) قطع جزء من الثانية (قديم): كنا نرجع للبداية قبل النهاية (currentTime = 0) فيقفز ويوقف لحظة.
   ٢) يوقف بعد ٨ دقايق والشاشة طافية: قبل نهاية الملف كنا «نبدأ» المشغّل الثاني، والجوال ما يسمح يبدأ صوت جديد
      والشاشة طافية (يأجّله لين تفتحها)، فالأول يخلص ويسكت كل شي.

   الحل: المشغّلين يشتغلون مع بعض من أول ضغطة تشغيل (مسموحة)، واحد مسموع والثاني صامت ومتأخّر عنه بحلقة.
   قبل نهاية المسموع، الصامت يكون بنص الملف بنفس النقطة من الحلقة؛ نضبطه بالضبط (وهو صامت) وبعدين ندمج الصوت بينهم.
   ما نحتاج play() أبد بعد البداية، فالشاشة الطافية ما تأثّر. وكل مشغّل loop من نفسه: لو أي شي تأخّر، يكمّل وما يوقف.
   على آيفون (الصوت ما يتغيّر من الكود): مشغّل واحد loop، والتبادل بتداخل قصير لو الشاشة شغّالة.
   const p = new SeamlessAudio(url, loopSeconds, reps); await p.play(); p.volume = .5; p.pause(); p.destroy(); */
(function () {
  'use strict';
  const XFADE = 2.4, LEAD = 4.0, SYNC = 0.03;
  const LAT = { v: 0.08 }; /* كم تتأخّر القفزة، يتعلّمها من نفسه */
  function volSettable() { try { const a = new Audio(); a.volume = 0.5; return Math.abs(a.volume - 0.5) < 0.01; } catch (e) { return false; } }
  const CAN_VOL = volSettable();
  class SeamlessAudio {
    constructor(src, loop, reps) {
      this.loop = loop; this.reps = Math.max(1, reps | 0); this.v = 1; this.on = false; this.hand = null; this.retries = []; this.stats = { handovers: 0, endedFallback: 0, resync: 0 };
      this.dual = CAN_VOL && this.reps >= 2;
      this.el = [0, 1].map(() => { const a = new Audio(src); a.preload = 'auto'; a.setAttribute('playsinline', ''); a.loop = true; a.volume = 0; return a; });
      this.cur = 0; this.mine = new Set();
      this.el.forEach((a, i) => {
        a.addEventListener('timeupdate', () => this.check());
        a.addEventListener('ended', () => { if (this.on && (this.dual || i === this.cur)) { this.stats.endedFallback++; try { a.currentTime = 0; } catch (e) { /* */ } a.play().catch(() => {}); } });
        /* الجوال وقّف الصوت من نفسه (مو إحنا): نرجّعه، بس مو أكثر من ٨ مرات بالدقيقة */
        a.addEventListener('pause', () => {
          if (!this.on || this.mine.has(a) || (!this.dual && i !== this.cur)) return; const now = Date.now(); this.retries = this.retries.filter((t) => now - t < 60000); if (this.retries.length >= 8) return; this.retries.push(now);
          setTimeout(() => { if (this.on && a.paused) a.play().catch(() => {}); }, 400);
        });
      });
      this.iv = setInterval(() => this.check(), 250);
    }
    get a() { return this.el[this.cur]; }
    get b() { return this.el[1 - this.cur]; }
    get paused() { return !this.on; }
    get volume() { return this.v; }
    set volume(v) { this.v = Math.max(0, Math.min(1, v)); this.apply(); }
    get currentTime() { return this.a.currentTime; }
    get D() { const d = this.a.duration; return d && isFinite(d) ? d : this.loop * this.reps; }
    /* المكان اللي لازم يكون فيه الصامت: نفس النقطة بالحلقة، متأخّر بحلقة وحدة */
    partner(t) { const L = this.loop; let x = t - L; if (x < 0) x += L * this.reps; return Math.min(x, this.D - 0.05); }
    apply() {
      if (!CAN_VOL) return; const h = this.hand;
      if (h && h.t0 !== Infinity) { const k = Math.min(1, Math.max(0, (performance.now() - h.t0) / (h.dur * 1000))); this.el[h.from].volume = this.v * Math.cos(k * Math.PI / 2); this.el[h.to].volume = this.v * Math.sin(k * Math.PI / 2); }
      else { this.a.volume = this.v; this.b.volume = 0; }
    }
    async play() {
      this.on = true; this.el.forEach((a) => this.mine.delete(a)); this.hand = null; this.apply();
      if (!this.dual) { await this.a.play(); this.apply(); return; }
      /* الاثنين يبدأون الحين (ضغطة التشغيل تسمح)، والصامت متأخّر بحلقة */
      try { this.b.currentTime = this.partner(this.a.currentTime || 0); } catch (e) { /* */ }
      const pa = this.a.play(); const pb = this.b.play().catch(() => {});
      await pa; await pb; this.apply();
    }
    pause() { this.on = false; this.hand = null; this.el.forEach((a) => { this.mine.add(a); a.pause(); }); }
    destroy() { this.pause(); clearInterval(this.iv); this.el.forEach((a) => { a.removeAttribute('src'); try { a.load(); } catch (e) { /* */ } }); }
    check() {
      if (!this.on) return; const a = this.a; if (!a.duration || !isFinite(a.duration)) return;
      if (this.hand) { this.apply(); return; }
      if (this.reps < 2) return;
      const left = a.duration - a.currentTime, lead = Math.min(LEAD, this.loop / 2);
      if (this.dual) {
        /* الصامت لو وقف لأي سبب: نحاول نرجّعه (ينفع والشاشة شغّالة). ولو ما رجع، المسموع loop ويكمّل */
        if (this.b.paused) this.b.play().catch(() => {});
        if (left <= lead && left > 0.25 && !this.b.paused) this.handDual();
        return;
      }
      const back = this.loop * (this.reps - 1);
      if (a.currentTime < back + 0.05 || left > lead || (typeof document !== 'undefined' && document.hidden)) return;
      this.handSingle();
    }
    /* التبادل بدون أي play(): نضبط الصامت (وهو صامت) ونتأكد إنه ماشي معه، بعدين ندمج */
    async handDual() {
      const from = this.cur, to = 1 - from, A = this.el[from], B = this.el[to];
      const h = { from, to, t0: Infinity, dur: XFADE }; this.hand = h;
      const off = () => B.currentTime - this.partner(A.currentTime);
      /* القفزة (seek) تاخذ وقت؛ نتعلّم كم تتأخّر ونصحّح، لين يصيرون مع بعض بأقل من ٣٠ مللي */
      for (let i = 0; i < 4 && Math.abs(off()) > SYNC; i++) {
        this.stats.resync++;
        try { B.currentTime = this.partner(A.currentTime + LAT.v); } catch (e) { break; }
        await new Promise((r) => { const done = () => { B.removeEventListener('seeked', done); r(); }; B.addEventListener('seeked', done); setTimeout(done, 700); });
        await new Promise((r) => setTimeout(r, 150));
        if (this.hand !== h) return;
        LAT.v = Math.max(0, Math.min(0.6, LAT.v - off()));
      }
      this.stats.off = +off().toFixed(3);
      if (this.hand !== h) return;
      const left = A.duration - A.currentTime;
      if (B.paused || left < 0.3) { this.hand = null; return; }
      this.stats.handovers++;
      h.t0 = performance.now(); h.dur = Math.min(XFADE, Math.max(0.25, left - 0.3));
      const step = () => {
        if (this.hand !== h) return; this.apply();
        if (performance.now() - h.t0 < h.dur * 1000) { setTimeout(step, 40); return; }
        /* خلص الدمج: الثاني صار المسموع، والأول يكمّل صامت (ويلف لحاله للبداية) */
        this.cur = to; this.hand = null; this.apply();
      };
      step();
    }
    async handSingle() {
      const from = this.cur, to = 1 - from, A = this.el[from], B = this.el[to];
      const h = { from, to, t0: Infinity, dur: XFADE }; this.hand = h;
      const back = this.loop * (this.reps - 1);
      /* لو الجوال ما سمح للثاني يبدأ خلال ثانية، نلغي التبادل: الأول loop ويكمّل لحاله */
      const giveUp = setTimeout(() => { if (this.hand === h) { this.hand = null; this.mine.add(B); B.pause(); } }, 1000);
      try {
        this.mine.delete(B);
        B.currentTime = Math.max(0, A.currentTime - back);
        await B.play();
        clearTimeout(giveUp);
        if (this.hand !== h) { this.mine.add(B); B.pause(); return; }
      } catch (e) { clearTimeout(giveUp); if (this.hand === h) this.hand = null; return; }
      this.stats.handovers++;
      /* آيفون: ما نقدر ندمج، فنخلّيهم يتداخلون لحظة بس عشان ما فيه سكتة */
      setTimeout(() => { if (this.hand !== h) return; this.cur = to; this.mine.add(A); A.pause(); this.hand = null; }, 90);
    }
  }
  SeamlessAudio.canVolume = CAN_VOL;
  window.SeamlessAudio = SeamlessAudio;
})();
