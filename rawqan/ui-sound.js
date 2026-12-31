/* 🔔 أصوات واجهة «روقان»: ناعمة وهادية، مو أصوات ألعاب.
   نغمات جيبية (sine) بهجوم بطيء وصدى قاعة واسعة، كلها من سلّم خماسي واحد (D)، فتحس إنها جزء من الجو.
   تنصنع على الجوال (WebAudio) بدون ملفات. تشتغل بس بعد أول لمسة (المتصفح يمنع الصوت قبلها). */
const PENTA = [293.66, 329.63, 369.99, 440, 493.88, 587.33, 659.25, 739.99, 880, 987.77, 1174.66];
let ctx = null, out = null, verb = null, on = true, duck = 1;

function impulse(sec, decay) {
  const r = ctx.sampleRate, n = Math.floor(r * sec), b = ctx.createBuffer(2, n, r);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay); }
  return b;
}
function init() {
  if (ctx) return true;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    out = ctx.createGain(); out.gain.value = .55;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 4200; out.connect(lp); lp.connect(ctx.destination);
    const cv = ctx.createConvolver(); cv.buffer = impulse(3.4, 2.6);
    verb = ctx.createGain(); verb.gain.value = .55; verb.connect(cv); cv.connect(out);
    return true;
  } catch (e) { ctx = null; return false; }
}
/* نغمة ناعمة: تدخل بهدوء (att) وتطلع ببطء، ونصها يروح للصدى */
function tone(f, t0, dur, { vol = .03, att = .03, wet = .6, type = 'sine', det = 0 } = {}) {
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f; o.detune.value = det;
  g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(vol * duck, t0 + att); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
  o.connect(g); g.connect(out); const w = ctx.createGain(); w.gain.value = wet; g.connect(w); w.connect(verb);
  o.start(t0); o.stop(t0 + dur + .05);
}
/* نفَس هوا: ضجيج وردي من منقّي يفتح ويقفل ببطء */
function air(t0, dur, vol, lo, hi) {
  const len = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
  let b0 = 0, b1 = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; b0 = .997 * b0 + w * .03; b1 = .96 * b1 + w * .05; d[i] = (b0 + b1) * 1.5; }
  const s = ctx.createBufferSource(); s.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(lo, t0); f.frequency.exponentialRampToValueAtTime(hi, t0 + dur * .55); f.frequency.exponentialRampToValueAtTime(lo, t0 + dur);
  const g = ctx.createGain(); g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(vol * duck, t0 + dur * .5); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
  s.connect(f); f.connect(g); g.connect(out); const w = ctx.createGain(); w.gain.value = .4; g.connect(w); w.connect(verb); s.start(t0);
}
const go = (fn) => { if (!on || document.hidden) return; if (!init()) return; if (ctx.state === 'suspended') ctx.resume().catch(() => {}); fn(ctx.currentTime + .015); };

/* 🌅 منبّه الصباح: أجراس خماسية تصعد ببطء، وصوتها يكبر مع k (٠→١). يشتغل حتى لو أصوات الواجهة مطفية */
function wakeBells(k) {
  if (!init()) return; if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  const t = ctx.currentTime + .05, v = .015 + .085 * k, seq = [0, 2, 4, 5, 7, 9];
  seq.forEach((n, i) => { tone(PENTA[n] / (k < .5 ? 2 : 1), t + i * .42, 3.2, { vol: v * (1 - i * .06), att: .03, wet: .7 }); });
  tone(PENTA[0] / 2, t, 5, { vol: v * .6, att: 1.4, wet: .5 });
}
export const snd = {
  get ac() { return on ? ctx : null; },
  set(v) { on = !!v; },
  /* لما الصوت (المطر/الموسيقى) شغّال، أصوات الواجهة توطى أكثر عشان ما تقطع الجو */
  duck(v) { duck = v ? .55 : 1; },
  unlock() { if (on) init(); if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {}); },
  /* التنقّل بين الأقسام: كل قسم له نغمته (من اليمين لليسار تطلع النغمة) */
  tab: (i) => go((t) => { const f = PENTA[3 + (i % 5)]; tone(f, t, 1.1, { vol: .026, att: .025 }); tone(f * 1.5, t + .05, .9, { vol: .009, att: .04, wet: .8 }); }),
  tick: () => go((t) => tone(PENTA[8], t, .35, { vol: .011, att: .008, wet: .5 })),
  tap: () => go((t) => tone(PENTA[6], t, .7, { vol: .02, att: .015 })),
  /* لحظة أو خطة جديدة: جرسين صاعدين بعيدين */
  chime: () => go((t) => { tone(PENTA[5], t, 1.8, { vol: .026, att: .02, wet: .7 }); tone(PENTA[7], t + .14, 2, { vol: .02, att: .02, wet: .75 }); tone(PENTA[9], t + .28, 2.2, { vol: .012, att: .03, wet: .85 }); }),
  open: () => go((t) => { air(t, .7, .022, 300, 1400); tone(PENTA[4], t + .1, 1, { vol: .014, att: .08 }); }),
  close: () => go((t) => { air(t, .5, .016, 900, 260); }),
  /* تشغيل: كورد دافي يكبر ببطء · إيقاف: نغمتين نازلين */
  play: () => go((t) => { [PENTA[0], PENTA[3], PENTA[5]].forEach((f, i) => tone(f, t + i * .06, 2.4, { vol: .022 - i * .004, att: .35, wet: .7, det: i ? 4 : -4 })); }),
  pause: () => go((t) => { tone(PENTA[6], t, 1, { vol: .02, att: .02 }); tone(PENTA[3], t + .12, 1.4, { vol: .018, att: .03 }); }),
  think: () => go((t) => { [0, 1, 2].forEach((i) => tone(PENTA[5 + i], t + i * .11, .8, { vol: .01, att: .02, wet: .8 })); }),
  /* حاجب الإزعاج: نبضة مسح ناعمة */
  scan: () => go((t) => { air(t, 1.4, .02, 200, 2400); tone(PENTA[2], t, 1.6, { vol: .014, att: .4 }); }),
  wake: (k) => { const d = duck; duck = 1; try { wakeBells(k); } finally { duck = d; } },
  /* وصول من «مدار»: الكورد اللي بدأ بالبوابة يكمّل ويستقر هنا */
  arrive: () => go((t) => { [PENTA[0] / 2, PENTA[3] / 2, PENTA[5] / 2].forEach((f, i) => tone(f, t, 3.2, { vol: .022 - i * .004, att: .5, wet: .7 })); tone(PENTA[8], t + .5, 2.4, { vol: .012, att: .03, wet: .85 }); tone(PENTA[10], t + .72, 2.6, { vol: .009, att: .03, wet: .9 }); }),
  leave: () => go((t) => { air(t, 1.1, .02, 1200, 200); tone(PENTA[5], t, 1.4, { vol: .016, att: .03 }); tone(PENTA[2], t + .16, 1.8, { vol: .014, att: .05 }); }),
  done: () => go((t) => { tone(PENTA[3], t, 1.6, { vol: .022 }); tone(PENTA[5], t + .1, 1.8, { vol: .02 }); tone(PENTA[8], t + .22, 2.2, { vol: .014, wet: .8 }); }),
};
