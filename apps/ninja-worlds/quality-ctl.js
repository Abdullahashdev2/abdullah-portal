/* ⚡ ١٨٫٣ «الدقة المتغيّرة بهدوء» — مخ الجودة التلقائية (الوضع الفائق والتلقائي).
   قبل: كل ٠٫٦ث يقيس، ولو نزل تحت ٥٢ ينزّل الدقة شوي، ولو فوق ٥٨٫٥ يرفعها — وكل تغيير = إعادة حجز صور الرسم (تعليقة)،
   والتعليقة نفسها تنزّل القياس ← ينزّل مرة ثانية… (تذبذب). وعلى جهاز مقفول على ٣٠ إطار (توفير البطارية) كان ينزّل لين أقل شي على الفاضي.
   الحين:
   ١) القياس «مقصوص»: التعليقات المفردة (تحميل موديل، تنظيف ذاكرة) ما تنحسب — بس البطء المستمر يغيّر الدقة.
   ٢) درجات ثابتة (١٠٠٪ ← ٩٠ ← ٨٠ ← ٧٠ ← ٦٠) بدل خطوات صغيرة كثيرة = تغييرات قليلة.
   ٣) تخلّف (hysteresis): ينزّل بعد ٢٫٤ث بطء متواصل، ويرفع بعد ١٠ث سلاسة متواصلة (ويفضّل وقت الاستراحة/التحميل لما الشاشة مغطاة).
   ٤) لو نزّلنا وما تحسّن شي (الجهاز مو تعبان من الرسم أو مقفول على ٣٠) نرجّعها ونوقف التنزيل ٩٠ث (وتتضاعف لو تكرر: ٩٠ ← ١٨٠ ← ٣٦٠…).
      ولو الدقة ما تنفع والجهاز تحت ٢٧ إطار فعلاً: ننزّل مستوى (ظلال/أنوار أخف) بدل الدقة.
   ٥) لو تذبذب (رفع ثم نزل بسرعة) نطوّل الانتظار قبل الرفع الجاي (١٠ ← ٢٠ ← ٤٠… لين ١٦٠ث).
   ملف مستقل بدون three.js عشان نقدر نفحصه بمحاكاة أجهزة (tools). */
export const CTL = { low: 54, high: 58.5, missHi: 0.05, missLo: 0.015, downAfter: 2.4, upAfter: 10, gapDown: 4000, gapUp: 8000, lvlAfter: 4, lvlUpAfter: 30, probeMs: 2400, gain: 1.03, block: 90000, maxWait: 160, stuck: 27 };

/* قياس مقصوص: نشيل الفريمات اللي أطول من ٢٫٥× الوسيط (تعليقات مفردة) ونحسب الباقي.
   miss = نسبة الفريمات اللي فاتت موعد الشاشة (أطول من ١٫٤× موعدها، والموعد ما يقل عن ١/٦٠: شاشة ١٢٠ ما نطارد فيها فوق ٦٠)
   — هذي «التنهيقة» اللي تنحس حتى لو المعدّل ٥٥ */
export function frameStats(buf, n, out) {
  out = out || {}; out.fps = 0; out.miss = 0; if (!n) return out;
  const a = Array.prototype.slice.call(buf, 0, n).sort((x, y) => x - y), med = a[n >> 1], vs = Math.max(a[Math.floor(n * 0.1)], 1 / 61) * 1.4;
  let s = 0, k = 0, m = 0; const cut = med * 2.5;
  for (let i = 0; i < n; i++) { if (a[i] > cut && k > n * 0.8) break; s += a[i]; k++; if (a[i] > vs) m++; }
  out.fps = s > 0 ? k / s : 0; out.miss = k ? m / k : 0; return out;
}
export function trimmedFps(buf, n) { return frameStats(buf, n).fps; }

export function makeCtl(o) {
  const C = Object.assign({}, CTL, o || {});
  const S = { slow: 0, fast: 0, last: -1e9, lastDown: -1e9, lastUp: -1e9, upWait: C.upAfter, noDown: -1e9, nb: 0, probe: null, up: null, calm: 0, n: 0 };
  return {
    S, C,
    /* fps = قياس آخر نافذة (مقصوص)، w = طولها بالثواني.
       st = { now, miss, canDown, canUp, lvlDown, lvlUp, covered } → يرجّع: 'down' | 'down2' | 'up' | 'undoUp' | 'revert' | 'lvlDown' | 'lvlUp' | null */
    tick(fps, w, st) {
      const now = st.now, miss = st.miss || 0, bad = fps < C.low || miss > C.missHi;
      /* بعد الرفع: لو ثقل (١٫٢ث سيئة خلال ٤ث) نرجّعه فوراً خطوة وحدة، ونطوّل الانتظار قبل الرفع الجاي */
      if (S.up) { S.up.t += w; if (bad) S.up.bad += w;
        if (S.up.bad >= 1.2) { S.up = null; S.upWait = Math.min(C.maxWait, S.upWait * 2); S.last = S.lastDown = now; S.slow = 0; S.fast = 0; S.calm = 0; S.n++; return 'undoUp'; }
        if (S.up.t >= 4) S.up = null; }
      if (bad) { S.slow += w; S.fast = 0; }
      else if (fps >= C.high && miss < C.missLo) { S.fast += w; S.slow = Math.max(0, S.slow - w); }
      else { S.slow = Math.max(0, S.slow - w * 0.5); S.fast = Math.max(0, S.fast - w * 0.5); }
      /* هدوء طويل (٣ دقايق بدون تنزيل) = نرجّع صبر الرفع لأصله شوي شوي */
      S.calm += w; if (S.calm > 180) { S.calm = 0; S.upWait = Math.max(C.upAfter, S.upWait / 2); }
      /* هل نفع التنزيل؟ */
      if (S.probe) {
        S.probe.t += w; S.probe.sum += fps * w; S.probe.ms += miss * w;
        if (S.probe.t * 1000 >= C.probeMs) {
          const after = S.probe.sum / S.probe.t, am = S.probe.ms / S.probe.t, p = S.probe; S.probe = null;
          if ((after < C.low || am > C.missHi) && after < p.f * C.gain && !(am < p.m * 0.6)) { S.noDown = now + C.block * Math.pow(2, Math.min(3, S.nb)); S.nb++; S.last = now; S.slow = 0; S.n++; return 'revert'; }
          S.nb = 0;
        }
        return null; /* ننتظر نتيجة التجربة قبل أي قرار ثاني */
      }
      const since = now - S.last;
      /* الدقة ما نفعت (موقوفة) والجهاز عالق تحت ٢٧: مستوى أخف */
      if (now < S.noDown && fps < C.stuck && S.slow >= C.lvlAfter && since >= C.gapDown * 2 && st.lvlDown) { S.last = S.lastDown = now; S.slow = 0; S.fast = 0; S.calm = 0; S.n++; return 'lvlDown'; }
      if (S.slow >= C.downAfter && since >= C.gapDown && now >= S.noDown) {
        if (st.canDown) {
          if (now - S.lastUp < 25000) S.upWait = Math.min(C.maxWait, S.upWait * 2); /* رفعنا قبل شوي وما تحمّل = تذبذب */
          S.probe = { f: fps, m: miss, t: 0, sum: 0, ms: 0 }; S.last = S.lastDown = now; S.slow = 0; S.fast = 0; S.calm = 0; S.n++;
          return fps < 35 && now - S.lastUp > 25000 ? 'down2' : 'down';
        }
        if (st.lvlDown && S.slow >= C.lvlAfter) { S.last = S.lastDown = now; S.slow = 0; S.fast = 0; S.calm = 0; S.n++; return 'lvlDown'; }
      }
      if (S.fast >= S.upWait && since >= C.gapUp && (st.covered || S.fast >= S.upWait * 2)) {
        if (st.canUp) { S.last = S.lastUp = now; S.fast = 0; S.n++; S.up = { t: 0, bad: 0 }; return 'up'; }
        if (st.lvlUp && S.fast >= Math.max(C.lvlUpAfter, S.upWait) && (st.covered || S.fast >= C.lvlUpAfter * 2)) { S.last = S.lastUp = now; S.fast = 0; S.n++; S.up = { t: 0, bad: 0 }; return 'lvlUp'; }
      }
      return null;
    },
    /* الشاشة انغطت (استراحة/تحميل): نسمح بالرفع اللي استاهله الجهاز الحين بدل وسط اللعب */
    earned(st) { return !S.probe && S.fast >= S.upWait && st.now - S.last >= C.gapUp && (st.canUp || (st.lvlUp && S.fast >= C.lvlUpAfter)); },
    took(now) { S.last = S.lastUp = now; S.fast = 0; S.n++; S.up = { t: 0, bad: 0 }; },
    reset(now) { S.slow = 0; S.fast = 0; S.probe = null; S.up = null; S.last = now; },
  };
}

/* ⏱️ (٩١) شاشة ١٢٠ (أو ١٤٤) والجهاز ما يقدر يملاها دايم: الفريمات تجي مرة ٨ ومرة ١٦ ملي ثانية = «تقطيع خفيف» حتى والمعدّل عالي.
   لو صار هذا بثانيتين ورا بعض، نرسم فريم ونترك فريم (٦٠ ثابتة). نجرّب الكاملة مرة ثانية بعد دقيقتين، ولو رجع يتقطّع نطوّل الانتظار. شاشة ٦٠ أو ٩٠: ما يتدخل */
export function makePacer(o) {
  const C = Object.assign({ hz: 100, miss: 0.18, win: 1000, times: 2, hold: 120000, maxHold: 960000 }, o || {}), buf = new Float32Array(300);
  let n = 0, acc = 0, last = 0, drawn = 0, bad = 0, until = 0, hold = C.hold, freed = -1e9;
  const P = { locked: false, hz: 0,
    /* true = لا ترسم هالفريم */
    skip(now, off) {
      const d = now - last; last = now; if (off) { drawn = now; n = 0; acc = 0; return false; }
      if (P.locked) { if (now > until) { P.locked = false; freed = now; n = 0; acc = 0; bad = 0; } else if (now - drawn < 1500 / P.hz) return true; drawn = now; return false; }
      drawn = now; if (d <= 0 || d > 250) return false;
      if (n < 300) buf[n++] = d; acc += d; if (acc < C.win || n < 20) return false;
      const a = buf.subarray(0, n).sort(), p = a[Math.floor(n * 0.1)]; let m = 0; for (let i = n - 1; i >= 0 && a[i] > p * 1.4; i--) m++;
      const share = m / n; P.hz = 1000 / p; n = 0; acc = 0;
      bad = P.hz >= C.hz && share > C.miss ? bad + 1 : 0;
      if (bad >= C.times) { bad = 0; P.locked = true; if (now - freed < 30000) hold = Math.min(C.maxHold, hold * 2); until = now + hold; }
      return false;
    } };
  return P;
}
