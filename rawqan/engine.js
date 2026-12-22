/* 🌙 روقان: محرّك الصوت
   - كل الأصوات (غير الموسيقى الحقيقية) تتولّد داخل الجوال، والموسيقى الحقيقية ملفات صغيرة (VSCO 2 CE، CC0).
   - المزيج كله ينكتب بملف واحد (WAV) ويشتغل بعنصر <audio> واحد: يكمّل والشاشة طافية.
   - الملف = نفس الحلقة مكرّرة، وقبل النهاية نرجع لنفس النقطة بالحلقة الأولى: ما فيه قطع ولا سكتة.
   - المزيج الجاهز ينحفظ بالجوال (Cache Storage): المرة الجاية يشتغل فوراً وبدون نت. */

export const SR = 24000;
const XF = 4;            /* ثواني الدمج عند نقطة التكرار للأصوات المولّدة */
const SHORT = 60;        /* حلقة الأصوات القصيرة */
const LONGL = 240;       /* حلقة الموسيقى */

/* [id, الاسم, المجموعة, نوع] — نوع: s قصير مولّد · g موسيقى مولّدة ٢٤٠ث · r موسيقى حقيقية */
export const SOUNDS = [
  ['r_piano', '🎹 بيانو الليل', 'music', 'r'],
  ['r_strings', '🎻 وتريات دافئة', 'music', 'r'],
  ['r_harp', '🪕 هارب حالم', 'music', 'r'],
  ['r_maqam', '🌙 مقام هادئ', 'music', 'r'],
  ['r_bells', '🔔 أجراس بعيدة', 'music', 'r'],
  ['m_night', '🌌 سماء الليل', 'music', 'g'],
  ['m_drone', '🕯️ همهمة عميقة', 'music', 'g'],
  ['m_ocean', '🌊 مدّ هادئ', 'music', 'g'],
  ['bowls', '🥣 أوعية تأمّل', 'music', 's'],
  ['rain', '🌧️ مطر', 'water', 's'],
  ['window', '🪟 مطر على الشبّاك', 'water', 's'],
  ['tent', '⛺ مطر على خيمة', 'water', 's'],
  ['carrain', '🚗 مطر على السيارة', 'water', 's'],
  ['storm', '⛈️ رعد بعيد', 'water', 's'],
  ['waves', '🌊 أمواج البحر', 'water', 's'],
  ['river', '🏞️ نهر', 'water', 's'],
  ['under', '🫧 تحت الماء', 'water', 's'],
  ['wind', '🌬️ رياح', 'nature', 's'],
  ['leaves', '🍃 حفيف الشجر', 'nature', 's'],
  ['night', '🦗 ليل وصراصير', 'nature', 's'],
  ['desert', '🏜️ ليل الصحراء', 'nature', 's'],
  ['fire', '🔥 نار ومدفأة', 'nature', 's'],
  ['blizzard', '❄️ عاصفة ثلج', 'nature', 's'],
  ['ac', '🧊 مكيّف', 'home', 's'],
  ['fan', '🌀 مروحة', 'home', 's'],
  ['dryer', '🧺 مجفّف ملابس', 'home', 's'],
  ['drive', '🛣️ قيادة ليلية', 'home', 's'],
  ['train', '🚂 قطار الليل', 'home', 's'],
  ['plane', '✈️ داخل الطائرة', 'home', 's'],
  ['space', '🚀 مركبة فضاء', 'home', 's'],
  ['r_lullaby', '🧸 تهويدة', 'kids', 'r'],
  ['womb', '🤰 صوت الرحم', 'kids', 's'],
  ['shh', '🤫 «ششش» للرضيع', 'kids', 's'],
  ['heart', '💓 نبض هادئ', 'kids', 's'],
  ['purr', '🐱 خرخرة قطة', 'kids', 's'],
  ['pink', '🩷 ضوضاء وردية', 'noise', 's'],
  ['brown', '🤎 ضوضاء بنية', 'noise', 's'],
  ['white', '🤍 ضوضاء بيضاء', 'noise', 's'],
  ['mask', '🛡️ حاجب الأصوات', 'noise', 's'],
  ['breath', '😮‍💨 موجة تنفّس', 'noise', 's'],
  ['binaural', '🎧 نبضات دلتا', 'noise', 's'],
];
export const GROUPS = { music: '🎼 موسيقى', water: '🌧️ مطر وماء', nature: '🌿 طبيعة', home: '🏠 البيت والسفر', kids: '👶 أطفال', noise: '🧠 ضوضاء' };
/* فيها نغمات أو طقطقة مفاجئة: مو مثالية للي نومه خفيف */
export const EVENTFUL = new Set(['storm', 'fire', 'bowls', 'night', 'drive', 'train', 'r_piano', 'r_harp', 'r_maqam', 'r_bells', 'r_lullaby', 'desert', 'under']);
const KIND = Object.fromEntries(SOUNDS.map(([id, , , k]) => [id, k]));
export const MUSIC_URL = (id) => new URL('music/' + id.slice(2) + '.m4a', import.meta.url).href;

function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function noiseBufs(ctx, len) {
  const r = rng(7), w = ctx.createBuffer(2, len, SR), p = ctx.createBuffer(2, len, SR), b = ctx.createBuffer(2, len, SR);
  for (let ch = 0; ch < 2; ch++) {
    const W = w.getChannelData(ch), P = p.getChannelData(ch), B = b.getChannelData(ch); let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, br = 0;
    for (let i = 0; i < len; i++) {
      const x = r() * 2 - 1; W[i] = x; b0 = .99886 * b0 + x * .0555179; b1 = .99332 * b1 + x * .0750759; b2 = .969 * b2 + x * .153852; b3 = .8665 * b3 + x * .3104856; b4 = .55 * b4 + x * .5329522; b5 = -.7616 * b5 - x * .016898;
      P[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + x * .5362) * .11; b6 = x * .115926; br = (br + .02 * x) / 1.02; B[i] = br * 3.5;
    }
  }
  return { w, p, b };
}
function bufFrom(ctx, len, fill) { const b = ctx.createBuffer(2, len, SR); for (let ch = 0; ch < 2; ch++) fill(b.getChannelData(ch), ch); return b; }

/* ---------- وصفات الأصوات المولّدة ---------- */
function build(ctx, id, out, N, len) {
  const chain = (buf, nodes, g) => { const s = ctx.createBufferSource(); s.buffer = buf; let n = s; for (const f of nodes) { n.connect(f); n = f; } const gg = ctx.createGain(); gg.gain.value = g; n.connect(gg); gg.connect(out); s.start(0); return gg; };
  const F = (type, freq, q) => { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; if (q != null) f.Q.value = q; return f; };
  const osc = (fr, g, type) => { const o = ctx.createOscillator(); if (type) o.type = type; o.frequency.value = fr; const gg = ctx.createGain(); gg.gain.value = g; o.connect(gg); gg.connect(out); o.start(0); return o; };
  const lfo = (fr, depth, param) => { const l = ctx.createOscillator(); l.frequency.value = fr; const lg = ctx.createGain(); lg.gain.value = depth; l.connect(lg); lg.connect(param); l.start(0); };
  const T = len / SR;
  const drops = (dens, f0, f1, amp, dec) => bufFrom(ctx, len, (d, ch) => {
    const rr = rng(ch * 31 + dens); const n = Math.floor(T * dens);
    for (let k = 0; k < n; k++) {
      const t0 = Math.floor(rr() * (len - SR * .05)); const f = f0 + (f1 - f0) * rr(), a = amp * (.3 + .7 * rr() * rr()); const L = Math.floor(SR * dec * (.5 + rr()));
      for (let i = 0; i < L && t0 + i < len; i++) d[t0 + i] += Math.sin(2 * Math.PI * f * i / SR) * a * Math.exp(-i / (L * .25));
    }
  });
  const curve = (n, per, fn) => { const c = new Float32Array(n); for (let i = 0; i < n; i++) c[i] = fn(((i / (n - 1)) * T / per) % 1); return c; };
  switch (id) {
    case 'white': chain(N.w, [F('lowpass', 9000)], .22); break;
    case 'pink': chain(N.p, [], .55); break;
    case 'brown': chain(N.b, [F('lowpass', 700)], .6); break;
    case 'rain': chain(N.w, [F('bandpass', 1900, .45)], .32); chain(N.w, [F('highpass', 5200, .5)], .1); chain(N.b, [F('lowpass', 380)], .25); chain(drops(70, 2600, 5200, .10, .006), [F('highpass', 1800)], 1); break;
    case 'window': chain(N.p, [F('bandpass', 1300, .5), F('lowpass', 2600)], .3); chain(N.b, [F('lowpass', 300)], .3); chain(drops(85, 900, 2400, .16, .01), [F('lowpass', 3200)], 1); chain(drops(14, 500, 900, .2, .03), [F('lowpass', 1500)], 1); break;
    case 'carrain': chain(N.w, [F('bandpass', 1100, .5), F('lowpass', 3200)], .28); chain(N.b, [F('lowpass', 250)], .35); chain(drops(55, 700, 1900, .22, .012), [F('lowpass', 2600)], 1); chain(drops(25, 250, 600, .25, .02), [], 1); break;
    case 'tent': chain(N.p, [F('bandpass', 1400, .5)], .35); chain(drops(110, 300, 950, .3, .018), [F('lowpass', 1800)], 1); chain(N.b, [F('lowpass', 300)], .2); break;
    case 'storm': {
      chain(N.w, [F('bandpass', 1500, .5)], .12);
      const th = bufFrom(ctx, len, (d, ch) => {
        const B = N.b.getChannelData(ch);
        [[.06, 9], [.43, 11], [.74, 8]].forEach(([at, dur]) => { const t0 = Math.floor(at * len), L = Math.floor(dur * SR); let e = 0; for (let i = 0; i < L && t0 + i < len; i++) { const tt = i / SR; e = tt < .4 ? tt / .4 : Math.exp(-(tt - .4) / 2.6) * (1 + .35 * Math.sin(tt * 3.1) * Math.exp(-tt / 3)); d[t0 + i] += B[(t0 + i) % len] * e * 2.2; } });
      });
      chain(th, [F('lowpass', 190), F('lowpass', 260)], .4); break;
    }
    case 'waves': {
      const g = chain(N.p, [F('lowpass', 900, .4)], 0); const g2 = chain(N.w, [F('bandpass', 2400, .4)], 0);
      const P = 60 / 8, c = curve(1024, P, (ph) => .15 + .85 * Math.pow(Math.sin(Math.PI * Math.min(1, ph * 1.25)), 2)), c2 = curve(1024, P, (ph) => .02 + .3 * Math.pow(Math.sin(Math.PI * Math.min(1, ph * 1.25)), 6));
      g.gain.setValueCurveAtTime(c, 0, T); g2.gain.setValueCurveAtTime(c2, 0, T); chain(N.b, [F('lowpass', 160)], .25); break;
    }
    case 'river': { const g = chain(N.p, [F('bandpass', 900, .35)], .65); chain(N.w, [F('bandpass', 2600, .6)], .08); [3.1, 4.7, 7.3].forEach((fq) => lfo(fq, .07, g.gain)); chain(N.b, [F('lowpass', 300)], .2); break; }
    case 'under': {
      const g = chain(N.b, [F('lowpass', 380, .4)], .55); lfo(1 / 10, .18, g.gain); chain(N.p, [F('lowpass', 520, .3)], .12);
      chain(bufFrom(ctx, len, (d, ch) => { const rr = rng(13 + ch); for (let t = .7; t < T - 1; t += .9 + rr() * 3.2) { if (rr() < .35) continue; const t0 = Math.floor(t * SR), L = Math.floor((.06 + rr() * .08) * SR), f0 = 260 + rr() * 300, a = .05 + .06 * rr(); let ph = 0; for (let i = 0; i < L && t0 + i < len; i++) { const k = i / L; ph += 2 * Math.PI * (f0 * (1 + 1.6 * k)) / SR; d[t0 + i] += Math.sin(ph) * a * Math.sin(Math.PI * k); } } }), [F('lowpass', 1400)], 1);
      break;
    }
    case 'ac': chain(N.b, [F('lowpass', 520, .3)], .55); chain(N.p, [F('bandpass', 2400, .7)], .05); osc(100, .006); osc(50, .01); break;
    case 'fan': { const g = chain(N.p, [F('lowpass', 1300, .3)], .5); lfo(6, .05, g.gain); chain(N.b, [F('lowpass', 200)], .2); break; }
    case 'dryer': {
      const g = chain(N.b, [F('lowpass', 420, .4)], .6); lfo(.75, .12, g.gain); chain(N.p, [F('bandpass', 900, .5)], .05); osc(60, .008);
      chain(bufFrom(ctx, len, (d, ch) => { const B = N.b.getChannelData(ch); const per = 1 / .75; for (let k = 0; k * per < T; k++) { const t0 = Math.floor((k * per + .3) * SR), L = Math.floor(.18 * SR); for (let i = 0; i < L && t0 + i < len; i++) d[t0 + i] += B[t0 + i] * .9 * Math.sin(Math.PI * i / L); } }), [F('lowpass', 160)], 1);
      break;
    }
    case 'wind': { const f = F('bandpass', 420, .6); const g = chain(N.p, [f], .9); lfo(1 / 20, 230, f.frequency); lfo(1 / 12, .45, g.gain); break; }
    case 'blizzard': { const f = F('bandpass', 700, .7); const g = chain(N.p, [f], .8); lfo(1 / 15, 380, f.frequency); lfo(1 / 7.5, .4, g.gain); const g2 = chain(N.w, [F('highpass', 4200, .5)], .07); lfo(1 / 10, .05, g2.gain); chain(N.b, [F('lowpass', 220)], .3); break; }
    case 'desert': {
      const f = F('bandpass', 300, .5); const g = chain(N.p, [f], .55); lfo(1 / 30, 120, f.frequency); lfo(1 / 20, .25, g.gain);
      chain(bufFrom(ctx, len, (d, ch) => { const per = 1.5, f = 3900; for (let k = 0; k * per < T; k++) { if ((k % 8) > 4) continue; const t0 = Math.floor((k * per + (ch ? .004 : 0)) * SR); for (let p = 0; p < 2; p++) { const s0 = t0 + Math.floor(p * .06 * SR), L = Math.floor(.035 * SR); for (let i = 0; i < L && s0 + i < len; i++) d[s0 + i] += Math.sin(2 * Math.PI * f * i / SR) * .045 * Math.sin(Math.PI * i / L); } } }), [F('lowpass', 5000)], 1);
      break;
    }
    case 'fire': chain(N.b, [F('lowpass', 320)], .45); chain(bufFrom(ctx, len, (d, ch) => { const rr = rng(5 + ch); const n = Math.floor(T * 7); for (let k = 0; k < n; k++) { const t0 = Math.floor(rr() * (len - 2000)), L = Math.floor(SR * (.002 + rr() * .02)), a = .15 + .6 * rr() * rr(); for (let i = 0; i < L; i++) d[t0 + i] += (rr() * 2 - 1) * a * Math.exp(-i / (L * .3)); } }), [F('highpass', 1200)], .8); break;
    case 'night': chain(N.p, [F('lowpass', 600)], .12); chain(bufFrom(ctx, len, (d, ch) => { [[4650, .75, .2, 0], [5180, 1.2, .15, .33]].forEach(([f, per, a, off]) => { const cyc = Math.round(T / per); for (let k = 0; k < cyc; k++) { const t0 = Math.floor((k * per + off * per) * SR); for (let p = 0; p < 3; p++) { const s0 = t0 + Math.floor(p * .045 * SR), L = Math.floor(.028 * SR); for (let i = 0; i < L && s0 + i < len; i++) d[s0 + i] += Math.sin(2 * Math.PI * f * i / SR) * a * Math.sin(Math.PI * i / L) * (ch ? .85 : 1); } } }); }), [], 1); break;
    case 'leaves': { const g = chain(N.p, [F('highpass', 1600), F('lowpass', 6000)], .65); lfo(1 / 15, .3, g.gain); lfo(.4, .08, g.gain); break; }
    case 'drive': {
      chain(N.b, [F('lowpass', 130)], .6); chain(N.p, [F('bandpass', 650, .4)], .06); osc(44, .018);
      chain(bufFrom(ctx, len, (d, ch) => { const B = N.b.getChannelData(ch); for (let k = 0; k < 20; k++) for (let j = 0; j < 2; j++) { const t0 = Math.floor((k * 3 + j * .12) * SR), L = Math.floor(.09 * SR); for (let i = 0; i < L; i++) d[t0 + i] += B[t0 + i] * 1.6 * Math.exp(-i / (L * .25)); } }), [F('lowpass', 180)], 1); break;
    }
    case 'train': {
      chain(N.b, [F('lowpass', 110)], .6); chain(N.p, [F('bandpass', 380, .5)], .08);
      chain(bufFrom(ctx, len, (d, ch) => { const B = N.w.getChannelData(ch); for (let k = 0; k * 2 < T; k++) { [0, .16, 1.0, 1.16].forEach((o, j) => { const t0 = Math.floor((k * 2 + o + (ch ? .01 : 0)) * SR), L = Math.floor(.07 * SR); for (let i = 0; i < L && t0 + i < len; i++) d[t0 + i] += B[t0 + i] * (j % 2 ? .55 : .8) * Math.exp(-i / (L * .18)); }); } }), [F('lowpass', 900)], 1); break;
    }
    case 'plane': chain(N.b, [F('lowpass', 320, .3)], .7); chain(N.p, [F('bandpass', 520, .4)], .16); osc(118, .004); break;
    case 'space': { const g = chain(N.b, [F('lowpass', 160, .5)], .7); lfo(1 / 12, .1, g.gain); osc(55, .012); osc(55.4, .01); osc(110.3, .004); const g2 = chain(N.p, [F('bandpass', 900, 1.2)], .03); lfo(1 / 20, .02, g2.gain); break; }
    case 'mask': chain(N.p, [F('lowpass', 3800, .3)], .42); chain(N.b, [F('lowpass', 900, .3)], .42); break;
    case 'womb': {
      const g = chain(N.b, [F('lowpass', 420, .3)], .35); lfo(1.1, .12, g.gain);
      chain(bufFrom(ctx, len, (d) => { const per = 60 / 66; for (let k = 0; k * per < T; k++) { [[0, 58, .5], [.28, 50, .32]].forEach(([o, f, a]) => { const t0 = Math.floor((k * per + o) * SR), L = Math.floor(.13 * SR); for (let i = 0; i < L && t0 + i < len; i++) d[t0 + i] += Math.sin(2 * Math.PI * f * i / SR) * a * Math.sin(Math.PI * i / L) * Math.exp(-i / (L * .6)); }); } }), [F('lowpass', 160)], 1); break;
    }
    case 'heart': chain(N.b, [F('lowpass', 200)], .08); chain(bufFrom(ctx, len, (d) => { const per = 60 / 56; for (let k = 0; k * per < T; k++) { [[0, 52, .55], [.3, 44, .38]].forEach(([o, f, a]) => { const t0 = Math.floor((k * per + o) * SR), L = Math.floor(.15 * SR); for (let i = 0; i < L && t0 + i < len; i++) d[t0 + i] += Math.sin(2 * Math.PI * f * i / SR) * a * Math.sin(Math.PI * i / L) * Math.exp(-i / (L * .5)); }); } }), [F('lowpass', 140)], 1); break;
    case 'shh': { const g = chain(N.w, [F('bandpass', 3600, .7), F('lowpass', 7000)], 0); const c = curve(2048, 1.5, (ph) => { const e = ph < .75 ? Math.sin(Math.PI * ph / .75) : 0; return .02 + .5 * e * e; }); g.gain.setValueCurveAtTime(c, 0, T); chain(N.p, [F('lowpass', 900)], .06); break; }
    case 'purr': {
      chain(bufFrom(ctx, len, (d, ch) => { const B = N.b.getChannelData(ch); const per = 3; for (let i = 0; i < len; i++) { const t = i / SR, ph = (t % per) / per; const br = ph < .42 ? .55 + .25 * Math.sin(Math.PI * ph / .42) : .85 + .15 * Math.sin(Math.PI * (ph - .42) / .58); const am = Math.pow(.5 + .5 * Math.sin(2 * Math.PI * (ph < .42 ? 24 : 27) * t), 3); d[i] = B[i] * am * br * 1.6; } }), [F('lowpass', 420, .5), F('highpass', 40)], 1);
      break;
    }
    case 'breath': { const g = chain(N.p, [F('lowpass', 700, .3)], 0); const g2 = chain(N.w, [F('bandpass', 1800, .5)], 0); const env = (ph) => { const e = ph < .4 ? Math.sin(Math.PI / 2 * ph / .4) : Math.cos(Math.PI / 2 * (ph - .4) / .6); return e * e; }; g.gain.setValueCurveAtTime(curve(1024, 10, (ph) => .06 + .9 * env(ph)), 0, T); g2.gain.setValueCurveAtTime(curve(1024, 10, (ph) => .01 + .12 * env(ph)), 0, T); break; }
    case 'binaural': { const mg = ctx.createChannelMerger(2); const gL = ctx.createGain(), gR = ctx.createGain(); gL.gain.value = gR.gain.value = .11; const oL = ctx.createOscillator(), oR = ctx.createOscillator(); oL.frequency.value = 200; oR.frequency.value = 202.5; oL.connect(gL); oR.connect(gR); gL.connect(mg, 0, 0); gR.connect(mg, 0, 1); mg.connect(out); oL.start(0); oR.start(0); chain(N.p, [F('lowpass', 500)], .12); break; }
    case 'bowls': {
      const conv = ctx.createConvolver(); conv.buffer = bufFrom(ctx, Math.floor(SR * 4), (d, ch) => { const rr = rng(11 + ch); for (let i = 0; i < d.length; i++) d[i] = (rr() * 2 - 1) * Math.pow(1 - i / d.length, 3) * .5; }); const wet = ctx.createGain(); wet.gain.value = .6; conv.connect(wet); wet.connect(out);
      const fs = [174.6, 220, 196, 246.9, 164.8]; for (let k = 0; k * 12 < T; k++) { const f = fs[k % fs.length], t0 = k * 12 + .5; [[1, .15, 9], [2.71, .066, 6], [5.1, .027, 3.5], [1.003, .12, 9]].forEach(([m, a, dc]) => { const o = ctx.createOscillator(); o.frequency.value = f * m; const g = ctx.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(a, t0 + .02); g.gain.exponentialRampToValueAtTime(.0003, t0 + dc); o.connect(g); g.connect(out); g.connect(conv); o.start(t0); o.stop(t0 + dc + .1); }); } break;
    }
    case 'm_drone': case 'm_night': case 'm_ocean': longMusic(ctx, id, out, N, len, F, chain); break;
  }
}

/* موسيقى مولّدة طويلة: بطيئة، بدون إيقاع، بدون بدايات حادة */
const EP_IN = new Float32Array(256).map((_, i) => Math.sin(Math.PI / 2 * i / 255)), EP_OUT = new Float32Array(256).map((_, i) => Math.cos(Math.PI / 2 * i / 255));
function longMusic(ctx, id, out, N, len, F, chain) {
  const T = len / SR, hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const rev = (sec, mix) => { const c = ctx.createConvolver(); c.buffer = bufFrom(ctx, Math.floor(SR * sec), (d, ch) => { const r = rng(61 + ch); for (let i = 0; i < d.length; i++) d[i] = (r() * 2 - 1) * Math.pow(1 - i / d.length, 2.6) * .5; }); const w = ctx.createGain(); w.gain.value = mix; c.connect(w); w.connect(out); return c; };
  const bus = (lp, wet, dry) => { const g = ctx.createGain(); const f = F('lowpass', lp, .3); g.connect(f); const d = ctx.createGain(); d.gain.value = dry; f.connect(d); d.connect(out); f.connect(rev(6, wet)); return g; };
  const voice = (dst, f, t0, dur, amp, types, det) => { types.forEach((ty, k) => { const o = ctx.createOscillator(); o.type = ty; o.frequency.value = f; o.detune.value = (k - (types.length - 1) / 2) * det; const g = ctx.createGain(); const a = Math.min(10, dur * .4), v = amp / types.length; g.gain.setValueAtTime(0, 0); g.gain.setValueCurveAtTime(EP_IN.map((x) => x * v), t0, a); g.gain.setValueCurveAtTime(EP_OUT.map((x) => x * v), t0 + dur, a); o.connect(g); g.connect(dst); o.start(t0); o.stop(t0 + dur + a + .1); }); };
  const prog = (chords, span, dst, amp, types, det) => { for (let k = 0; k * span < T; k++) chords[k % chords.length].forEach((m) => voice(dst, hz(m), k * span, span, amp * (m < 48 ? 1.15 : m > 67 ? .55 : .85), types, det)); };
  switch (id) {
    case 'm_drone': { const g = bus(700, .55, .9); [[38, .095], [45, .065], [50, .042], [57, .02]].forEach(([m, a]) => ['sine', 'triangle'].forEach((ty, k) => { const o = ctx.createOscillator(); o.type = ty; o.frequency.value = hz(m); o.detune.value = k ? 1.5 : -1.5; const gg = ctx.createGain(); gg.gain.value = a * (k ? .45 : 1); o.connect(gg); gg.connect(g); o.start(0); })); break; }
    /* ٨ أكوردات × ٣٠ث = ٢٤٠ث: نفس طول حلقة الموسيقى الحقيقية، فيتمزجون بدون ما يختلف التكرار */
    case 'm_night': { const g = bus(1150, .7, .75); prog([[38, 50, 57, 62, 66, 69], [35, 47, 54, 62, 66, 69], [31, 43, 50, 59, 62, 66], [33, 45, 52, 57, 61, 64], [28, 40, 47, 55, 59, 62], [31, 43, 50, 57, 62, 66], [35, 47, 54, 59, 62, 66], [33, 45, 52, 57, 62, 64]], 30, g, .075, ['sine', 'triangle'], 7); break; }
    case 'm_ocean': {
      const g = bus(1000, .65, .8); prog([[40, 52, 59, 64, 68], [37, 49, 56, 64, 68], [33, 45, 52, 61, 64], [35, 47, 54, 59, 63], [40, 52, 57, 64, 66], [33, 45, 52, 59, 64], [37, 49, 56, 61, 64], [35, 47, 54, 59, 66]], 30, g, .06, ['sine', 'triangle'], 6);
      const w = chain(N.p, [F('lowpass', 650, .3)], 0); const n = 2048, c = new Float32Array(n); for (let i = 0; i < n; i++) { const ph = (i / (n - 1) * T / 10) % 1; const e = ph < .4 ? Math.sin(Math.PI / 2 * ph / .4) : Math.cos(Math.PI / 2 * (ph - .4) / .6); c[i] = .04 + .32 * e * e; } w.gain.setValueCurveAtTime(c, 0, T); break;
    }
  }
}

/* ---------- كتابة المزيج: حلقة وحدة بدون قطع ---------- */
const vgain = (v) => Math.pow(v / 100, 1.6) * 1.4;
/* الموسيقى الحقيقية مسجّلة أوطى (−٢٢ ديسيبل): نرفعها عشان ٦٠٪ منها = نفس إحساس ٦٠٪ من غيرها */
const RGAIN = 2.6;
async function renderSynth(ids, mix, loop, onPct) {
  if (!ids.length) return null;
  const len = (loop + XF) * SR; const ctx = new OfflineAudioContext(2, len, SR); const N = noiseBufs(ctx, len);
  const master = ctx.createGain(); master.gain.value = .9; const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; master.connect(comp); comp.connect(ctx.destination);
  for (const id of ids) { const g = ctx.createGain(); g.gain.value = vgain(mix[id]); g.connect(master); build(ctx, id, g, N, len); }
  if (onPct) { const T = len / SR; for (let i = 1; i < 10; i++) ctx.suspend(T * i / 10).then(() => { try { onPct(i / 10); } catch (e) { /* */ } ctx.resume(); }).catch(() => {}); }
  const buf = await ctx.startRendering(); const L = loop * SR, X = XF * SR, out = [];
  for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch), o = new Float32Array(L); o.set(d.subarray(0, L)); for (let i = 0; i < X; i++) { const a = i / X; o[i] = d[i] * Math.sqrt(a) + d[L + i] * Math.sqrt(1 - a); } out.push(o); }
  return out;
}
const musicCache = new Map();
export async function fetchMusic(id) {
  const url = MUSIC_URL(id);
  try { const c = await caches.open(MCACHE); const hit = await c.match(url); if (hit) return await hit.arrayBuffer(); const r = await fetch(url); if (!r.ok) throw new Error('http ' + r.status); c.put(url, r.clone()).catch(() => {}); return await r.arrayBuffer(); }
  catch (e) { const r = await fetch(url); if (!r.ok) throw new Error('http ' + r.status); return await r.arrayBuffer(); }
}
async function decodeMusic(id) {
  if (musicCache.has(id)) return musicCache.get(id);
  const ab = await fetchMusic(id); const ctx = new OfflineAudioContext(2, SR, SR); const b = await ctx.decodeAudioData(ab);
  const L = LONGL * SR, X = Math.floor(.05 * SR), out = [];
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(Math.min(ch, b.numberOfChannels - 1)), o = new Float32Array(L); o.set(d.subarray(0, Math.min(L, d.length))); /* دمج ٥٠ مللي عند نقطة التكرار: لو الفك زاد أو نقص كم عيّنة */ if (d.length > L) for (let i = 0; i < X && L + i < d.length; i++) { const a = i / X; o[i] = o[i] * a + d[L + i] * (1 - a); } out.push(o); }
  musicCache.set(id, out); if (musicCache.size > 3) musicCache.delete(musicCache.keys().next().value);
  return out;
}

export const clean = (m) => { const o = {}; for (const k in m) if (m[k] > 0 && KIND[k]) o[k] = m[k]; return o; };
export const isLong = (mix) => Object.keys(clean(mix)).some((k) => KIND[k] !== 's');
export const needsNet = (mix) => Object.keys(clean(mix)).filter((k) => KIND[k] === 'r');

/* يرجّع Blob (WAV) للمزيج: الحلقة × التكرار */
export async function renderMix(mix, onPct = () => {}) {
  mix = clean(mix); const ids = Object.keys(mix); if (!ids.length) return null;
  const long = isLong(mix), Lp = long ? LONGL : SHORT, REPS = long ? 2 : 4;
  const sh = ids.filter((k) => KIND[k] === 's'), gl = ids.filter((k) => KIND[k] === 'g'), rl = ids.filter((k) => KIND[k] === 'r');
  /* الخطوات: موسيقى حقيقية (تنزيل/فك) ← مولّدة طويلة ← قصيرة؛ النسبة تمشي على قد الشغل */
  const w = { r: rl.length ? .25 : 0, g: gl.length ? .5 : 0, s: sh.length ? .25 : 0 }; const tot = w.r + w.g + w.s || 1; let done = 0;
  const step = (k) => (p) => onPct(Math.min(.99, (done + w[k] * p) / tot));
  const reals = []; for (const id of rl) { reals.push([id, await decodeMusic(id)]); step('r')((reals.length) / rl.length); } done += w.r;
  const G = await renderSynth(gl, mix, LONGL, step('g')); done += w.g;
  const S = await renderSynth(sh, mix, SHORT, step('s')); done += w.s;
  const L = Lp * SR, out = [new Float32Array(L), new Float32Array(L)];
  for (let ch = 0; ch < 2; ch++) {
    const o = out[ch];
    if (G) o.set(G[ch]);
    if (S) { const s = S[ch], n = s.length; for (let i = 0; i < L; i++) o[i] += s[i % n]; }
    for (const [id, m] of reals) { const g = vgain(mix[id]) * RGAIN, d = m[ch]; for (let i = 0; i < L; i++) o[i] += d[i] * g; }
  }
  /* سقف ناعم: ما فيه تشويش لو المزيج قوي */
  let pk = 0; for (const o of out) for (let i = 0; i < L; i += 7) { const a = Math.abs(o[i]); if (a > pk) pk = a; }
  if (pk > .92) { const k = .92; for (const o of out) for (let i = 0; i < L; i++) o[i] = k * Math.tanh(o[i] / k); }
  onPct(1);
  return { blob: wav(out, REPS), loop: Lp, reps: REPS };
}
function wav(chs, REPS) {
  const n1 = chs[0].length, n = n1 * REPS, b = new ArrayBuffer(44 + n * 4), v = new DataView(b); const W = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  W(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); W(8, 'WAVE'); W(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, SR, true); v.setUint32(28, SR * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); W(36, 'data'); v.setUint32(40, n * 4, true);
  const one = new Int16Array(n1 * 2); for (let i = 0; i < n1; i++) for (let c = 0; c < 2; c++) { const x = Math.max(-1, Math.min(1, chs[c][i])); one[i * 2 + c] = x < 0 ? x * 32768 : x * 32767; }
  const dst = new Int16Array(b, 44, n * 2); for (let r = 0; r < REPS; r++) dst.set(one, r * n1 * 2);
  return new Blob([b], { type: 'audio/wav' });
}

/* ---------- حفظ المزيجات الجاهزة بالجوال ---------- */
const V = '2', MIXCACHE = 'rawqan-mix-v' + V, MCACHE = 'rawqan-music-v1';
export const mixKey = (mix) => JSON.stringify(Object.keys(clean(mix)).sort().map((k) => [k, mix[k]]));
const keyUrl = (k) => { let h = 5381; for (let i = 0; i < k.length; i++) h = (h * 33 ^ k.charCodeAt(i)) >>> 0; return new URL('./__mix/' + V + '-' + h.toString(36) + '.wav', location.href).href; };
export async function cacheGet(k) {
  try { if (!window.caches) return null; const c = await caches.open(MIXCACHE); const r = await c.match(keyUrl(k)); if (!r) return null; return { blob: await r.blob(), loop: +(r.headers.get('x-loop') || 60), reps: +(r.headers.get('x-reps') || 4) }; } catch (e) { return null; }
}
export async function cachePut(k, res) {
  try {
    if (!window.caches) return; const c = await caches.open(MIXCACHE);
    await c.put(keyUrl(k), new Response(res.blob, { headers: { 'Content-Type': 'audio/wav', 'x-loop': String(res.loop), 'x-reps': String(res.reps) } }));
    const ks = await c.keys(); for (let i = 0; i < ks.length - 4; i++) await c.delete(ks[i]);
  } catch (e) { /* الجوال ما سمح بالحفظ: عادي، نجهّزه كل مرة */ }
}
