/* 🔁 فحص «بدون قطع» لصوت النوم: node tools/sleep-check.js  (السيرفر: python3 -m http.server 8080 من جذر الريبو)
   نشغّل نغمة يرتفع ترددها بانتظام طول الحلقة (٣ ثواني × ٢، فالتبادل يصير كل ٣ ثواني بدل كل ٤–٨ دقايق).
   كل ١٠ مللي نقرا التردد = «وين وصلنا بالحلقة»، ونقيس مستوى الصوت:
   - قفزة بالمكان (أكثر من ٠٫٢ ثانية عن الوقت الحقيقي) = جزء انقطع/انقفز
   - هبوط المستوى تحت ٥٠٪ = سكتة
   - الطريقة القديمة (نرجع للبداية قبل النهاية): لازم الفحص يمسك فيها قطع، عشان نتأكد إنه يشوف المشكلة.
   - SeamlessAudio (الجديدة): لازم صفر قطع.
   - «الشاشة طافية»: بعد ما يبدأ الصوت، الجوال ما يسمح يبدأ أي مشغّل جديد (يأجّله لين تفتح الشاشة).
     هذا اللي كان يوقف الصوت بعد ٨ دقايق (نهاية ملف الموسيقى). نحاكيه: play() بعد البداية ما يرجع أبد. لازم صفر قطع بعد. */
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8080';
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(BASE + '/apps/sleep/index.html'); await p.waitForTimeout(800);
  const run = (mode) => p.evaluate(async (mode) => {
    const SR = 24000, LOOP = 3, REPS = 2;
    /* ملف: ضوضاء ثابتة، نفس الحلقة مكرّرة */
    const F0 = 300, F1 = 1800, n = LOOP * SR, one = new Int16Array(n * 2); let ph = 0;
    for (let i = 0; i < n; i++) { const f = F0 + (F1 - F0) * i / n; ph += 2 * Math.PI * f / SR; const x = Math.sin(ph) * 12000; one[i * 2] = x; one[i * 2 + 1] = x; }
    const buf = new ArrayBuffer(44 + n * REPS * 4), v = new DataView(buf); const W = (o, t) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
    W(0, 'RIFF'); v.setUint32(4, 36 + n * REPS * 4, true); W(8, 'WAVE'); W(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, SR, true); v.setUint32(28, SR * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); W(36, 'data'); v.setUint32(40, n * REPS * 4, true);
    const dst = new Int16Array(buf, 44); for (let r = 0; r < REPS; r++) dst.set(one, r * n * 2);
    const url = URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
    const ctx = new AudioContext(); await ctx.resume();
    let els, player;
    if (mode === 'old') {
      const a = new Audio(url); els = [a];
      a.addEventListener('timeupdate', () => { if (a.duration && a.duration - a.currentTime < .6) a.currentTime = 0; });
      player = { play: () => a.play(), pause: () => a.pause(), stats: {} };
    } else { player = new window.SeamlessAudio(url, LOOP, REPS); els = player.el; }
    const an = els.map((a) => { const src = ctx.createMediaElementSource(a); const x = ctx.createAnalyser(); x.fftSize = 2048; src.connect(x); x.connect(ctx.destination); return x; });
    player.volume = 1; await player.play();
    const realPlay = HTMLMediaElement.prototype.play;
    if (mode === 'off') HTMLMediaElement.prototype.play = function () { return new Promise(() => {}); };
    const data = new Float32Array(2048), fq = new Float32Array(1024), lv = [], pos = [];
    await new Promise((r) => setTimeout(r, 1500));
    const t0 = performance.now();
    await new Promise((res) => { const iv = setInterval(() => {
      let pw = 0, best = -1, bv = -1; an.forEach((x, i) => { x.getFloatTimeDomainData(data); let q = 0; for (const d of data) q += d * d; pw += (q / data.length) * Math.pow(els[i].volume, 2); if (!els[i].paused && els[i].volume > bv) { bv = els[i].volume; best = i; } });
      lv.push(Math.sqrt(pw));
      if (best >= 0) { an[best].getFloatFrequencyData(fq); let k = 0; for (let j = 1; j < fq.length; j++) if (fq[j] > fq[k]) k = j; const f = k * ctx.sampleRate / 2048; pos.push([performance.now(), (f - F0) / (F1 - F0) * LOOP]); } if (performance.now() - t0 > 20000) { clearInterval(iv); res(); }
    }, 10); });
    player.pause(); HTMLMediaElement.prototype.play = realPlay;
    const med = [...lv].sort((a, b) => a - b)[lv.length >> 1];
    let drops = 0, prevLow = false; for (const l of lv) { const low = l < med * .5; if (low && !prevLow) drops++; prevLow = low; }
    /* المكان بالحلقة لازم يمشي مع الوقت (باقي القسمة على طول الحلقة) */
    let skips = 0; for (let i = 5; i < pos.length; i++) { const dt = (pos[i][0] - pos[i - 5][0]) / 1000; let d = pos[i][1] - pos[i - 5][1] - dt; d = ((d % LOOP) + LOOP * 1.5) % LOOP - LOOP / 2; if (Math.abs(d) > .2) { skips++; i += 20; } }
    return { skips, samples: lv.length, median: +med.toFixed(4), min: +Math.min(...lv).toFixed(4), drops, stats: player.stats };
  }, mode);
  const old = await run('old'); const neu = await run('new'); const off = await run('off');
  console.log('old', JSON.stringify(old)); console.log('new', JSON.stringify(neu)); console.log('off', JSON.stringify(off));
  const ok1 = old.skips + old.drops > 0, ok2 = neu.skips === 0 && neu.drops === 0 && neu.stats.handovers >= 4 && neu.stats.endedFallback === 0;
  const ok3 = off.skips === 0 && off.drops === 0 && off.stats.handovers >= 4;
  console.log(ok1 ? '✅ الفحص يمسك القطع بالطريقة القديمة (' + (old.skips + old.drops) + ' قطع بـ٢٠ ثانية)' : '❌ الفحص ما مسك القطع القديم: ما نقدر نثق فيه');
  console.log(ok2 ? '✅ بدون أي قطع: ' + neu.stats.handovers + ' تبادل بـ٢٠ ثانية، وأقل مستوى ' + Math.round(100 * neu.min / neu.median) + '٪ من العادي' : '❌ فيه قطع بالمشغّل الجديد');
  console.log(ok3 ? '✅ والشاشة طافية (ما يقدر يبدأ مشغّل جديد): بدون قطع، ' + off.stats.handovers + ' تبادل' : '❌ والشاشة طافية الصوت ينقطع (هذا قطع الـ٨ دقايق)');
  console.log(errs.length ? '❌ أخطاء: ' + errs.join(' | ') : '✅ بدون أخطاء بالصفحة');
  await b.close(); process.exit(ok1 && ok2 && ok3 && !errs.length ? 0 : 1);
})();
