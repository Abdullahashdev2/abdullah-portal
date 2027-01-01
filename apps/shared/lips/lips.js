/* الشفايف: شكل الفم الصح من الصوت (أي لغة، ومفحوص على العربي) أو من النص العربي المكتوب.
   VoiceLips: أي مصدر صوت (المايك أو صوت الشريك) ← شكل الفم، والضجة ما تفتح الفم.
   TextLips: نص عربي ← جدول أشكال بالوقت (لقارئ الصوت بالجهاز، أو بدون صوت).
   الاثنين يعطون v = [فك، فتحة شفايف، علوية، سفلية، عرض، قمع، ضمّ، أو، إي، آ] من صفر لواحد، وlevel = قوة الكلام. */
import { LipsCore, CLS } from './lips-worklet.js';
import { lipsNet } from './net.js';

export const JAW = 0, PART = 1, UP = 2, LOW = 3, WIDE = 4, FUN = 5, PUC = 6, VO = 7, VE = 8, VA = 9, NV = 10;
/*              فك    فتحة  علوي  سفلي  عرض   قمع   ضم    أو    إي    آ */
export const SHAPES = {
  sil: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  a: [0.31, 0.44, 0.04, 0.12, 0.05, 0, 0, 0, 0, 0.2],
  i: [0.05, 0.36, 0.06, 0.1, 0.36, 0, 0, 0, 0.28, 0],
  u: [0.05, 0.08, 0, 0, 0, 0.42, 1, 0.28, 0, 0],
  m: [0, 0, 0, 0, 0.04, 0, 0.05, 0, 0, 0],
  s: [0.015, 0.4, 0.1, 0.16, 0.26, 0, 0, 0, 0.1, 0],
  sh: [0.03, 0.34, 0.1, 0.12, 0, 0.5, 0.34, 0, 0, 0],
  f: [0.01, 0.16, 0.2, 0, 0.06, 0, 0, 0, 0, 0],
  c: [0.09, 0.32, 0.04, 0.08, 0.06, 0, 0, 0, 0.08, 0.04],
  th: [0.08, 0.36, 0.06, 0.12, 0.06, 0, 0, 0, 0.05, 0.02],
};
const ROW = CLS.map((k) => SHAPES[k]), ease = (k, dt) => 1 - Math.exp(-k * dt);
/* نقرّب للشكل: يفتح بسرعة، ويسكّر بسرعة أكبر للميم والباء */
function glide(v, t, dt, shut) { const o = ease(24, dt), c = ease(shut ? 38 : 17, dt); for (let i = 0; i < NV; i++) v[i] += (t[i] - v[i]) * (t[i] > v[i] ? o : c); }

const ready = new WeakMap();
export class VoiceLips {
  constructor(ac, src) { this.ac = ac; this.src = src; this.v = new Float32Array(NV); this.t = new Float32Array(NV); this.level = 0; this.g = 0; this.mute = false; this.min = 0; this.age = 9; this.off = false; this.start().catch(() => this.plain()); }
  async start() {
    const ac = this.ac; if (!ac.audioWorklet || typeof AudioWorkletNode === 'undefined') return this.plain();
    if (!ready.has(ac)) ready.set(ac, ac.audioWorklet.addModule(new URL('./lips-worklet.js', import.meta.url).href)); await ready.get(ac); if (this.off) return;
    const n = this.node = new AudioWorkletNode(ac, 'madar-lips', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1], channelCount: 1, channelCountMode: 'explicit', processorOptions: { net: lipsNet() } });
    n.port.onmessage = (e) => { const d = e.data; this.take(d[0], d[1], d, 2); }; n.onprocessorerror = () => { this.drop(); this.plain(); };
    /* مخرجه ساكت: بس عشان المتصفح يبقى يشغّله */
    this.z = ac.createGain(); this.z.gain.value = 0; this.src.connect(n); n.connect(this.z); this.z.connect(ac.destination);
  }
  /* بدون خيط الصوت: نفس الحساب من محلّل الصوت كل إطار */
  plain() { if (this.off || this.an) return; try { const a = this.an = this.ac.createAnalyser(); a.fftSize = 4096; this.src.connect(a); this.b = new Float32Array(4096); this.core = new LipsCore(this.ac.sampleRate, lipsNet()); this.core.onout = (p, g, lv) => this.take(g, lv, p, 0); this.last = this.ac.currentTime; } catch (e) { this.an = null; } }
  take(g, lv, p, o) {
    this.age = 0; if (this.mute || lv < this.min) g = 0; this.g = g; this.lv = lv; const t = this.t; t.fill(0); if (g < 0.02) { this.shut = false; return; }
    /* نخلي الشكل الأقوى أوضح (بدل خلطة كل الأشكال) */
    let n = 1e-6; for (let c = 0; c < ROW.length; c++) n += p[o + c] * p[o + c]; const loud = 0.65 + 0.35 * lv; for (let c = 1; c < ROW.length; c++) { const w = (p[o + c] * p[o + c]) / n; if (w < 0.03) continue; const R = ROW[c]; for (let i = 0; i < NV; i++) t[i] += R[i] * w; }
    t[JAW] *= loud; t[VA] *= loud; for (let i = 0; i < NV; i++) t[i] *= g; this.shut = p[o + 4] > 0.5;
  }
  update(dt) {
    if (this.an) { const n = this.ac.currentTime, k = Math.min(4096, Math.round((n - this.last) * this.ac.sampleRate)); this.last = n; if (k > 0) { this.an.getFloatTimeDomainData(this.b); this.core.push(this.b.subarray(4096 - k)); } }
    if ((this.age += dt) > 0.25 || this.mute) { this.t.fill(0); this.g = 0; } glide(this.v, this.t, dt, this.shut);
    const L = this.g > 0.4 ? 0.045 + 0.2 * (this.lv || 0) : 0; this.level += (L - this.level) * ease(L > this.level ? 30 : 9, dt); if (this.level < 0.002) this.level = 0; return this.v;
  }
  drop() { const n = this.node; this.node = null; if (n) { try { n.port.postMessage('end'); this.src.disconnect(n); n.disconnect(); this.z.disconnect(); } catch (e) { /* */ } } if (this.an) { try { this.src.disconnect(this.an); } catch (e) { /* */ } this.an = null; } }
  stop() { this.off = true; this.drop(); }
}

/* ---------- النص العربي ---------- */
const CONS = { م: 'm', ب: 'm', پ: 'm', ف: 'f', ڤ: 'f', س: 's', ص: 's', ز: 's', ث: 'th', ذ: 'th', ظ: 'th', ش: 'sh', ج: 'sh', چ: 'sh', ت: 'c', د: 'c', ط: 'c', ض: 'c', ن: 'c', ل: 'c', ر: 'c', ك: 'c', ق: 'c', گ: 'c', خ: 'c', غ: 'c' };
/* ه ح ع والهمزة: الفم ياخذ شكل الحركة اللي بعدها */
const BACK = 'هحعءأإئؤ', HRK = { '\u064e': 'a', '\u064b': 'a', '\u0650': 'i', '\u064d': 'i', '\u064f': 'u', '\u064c': 'u' }, LAT = { a: 'a', e: 'i', i: 'i', o: 'u', u: 'u', y: 'i', w: 'u', m: 'm', b: 'm', p: 'm', f: 'f', v: 'f', s: 's', z: 's', c: 's', x: 's', j: 'sh' };
const DUR = { m: 0.075, f: 0.085, s: 0.095, th: 0.08, sh: 0.1, c: 0.062, h: 0.045 }, DIG = [['s', 'i', 'f', 'c'], ['a', 'c', 'i', 'c'], ['i', 'th', 'c', 'a', 'c'], ['th', 'a', 'c', 'a', 'th', 'a'], ['a', 'c', 'm', 'a', 'a'], ['c', 'a', 'm', 's', 'a'], ['s', 'i', 'c', 'a'], ['s', 'a', 'm', 'a'], ['th', 'a', 'm', 'a', 'c'], ['c', 'i', 's', 'a']];
export function arabicTimeline(text) {
  const O = []; let t = 0; const add = (k, d, c) => { O.push({ k, a: t, b: t + d, c }); t += d; }, s = text || '';
  const word = (w, at) => {
    const n = w.length, isC = (c) => c !== undefined && (CONS[c] || BACK.includes(c)); let open = false; /* آخر شي كان حركة؟ */
    for (let i = 0; i < n; i++) {
      const c = w[i], nx = w[i + 1], L = i === n - 1, h = HRK[nx];
      if (c >= '٠' && c <= '٩') { for (const k of DIG[c.charCodeAt(0) - 0x660]) add(k, 0.08, at + i); open = true; continue; } if (c >= '0' && c <= '9') { for (const k of DIG[+c]) add(k, 0.08, at + i); open = true; continue; }
      if (HRK[c]) { add(HRK[c], 0.08, at + i); open = true; continue; } if (c === '\u0651') { const p = O[O.length - 1]; if (p) { p.b += 0.05; t += 0.05; } continue; } if (c === '\u0652') { open = true; continue; }
      if (c === 'ا' || c === 'آ' || c === 'ى') { if (i === 0 && nx === 'ل') add('a', 0.06, at + i); else add('a', L ? 0.19 : 0.15, at + i); open = true; continue; }
      if (c === 'ة') { add('a', 0.13, at + i); open = true; continue; }
      if (c === 'و' || c === 'ي') { const k = c === 'و' ? 'u' : 'i', glideIt = i === 0 || open || nx === 'ا' || nx === 'ة' || h; add(k, glideIt ? 0.08 : L ? 0.18 : 0.14, at + i); open = !glideIt || L; if (glideIt && !L && !h && isC(nx)) { add('a', 0.05, at + i); open = true; } continue; }
      const q = CONS[c] || (BACK.includes(c) ? 'h' : LAT[c.toLowerCase()] || (/[a-z]/i.test(c) ? 'c' : '')); if (!q) continue;
      if (q === 'a' || q === 'i' || q === 'u') { add(q, 0.1, at + i); open = true; continue; }
      const v = nx === 'ا' || nx === 'آ' || nx === 'ى' || nx === 'ة' ? 'a' : nx === 'و' ? 'u' : nx === 'ي' ? 'i' : h || 'a';
      if (q === 'h') add(v, 0.06, at + i); else add(q, DUR[q], at + i); open = false;
      /* حرفين ساكنين ورا بعض بدون تشكيل: بينهم حركة قصيرة */
      if (isC(nx) && !(i === 0 && false) && nx !== undefined && !/[a-z]/i.test(c)) { if (!(i === 1 && w[0] === 'ا' && c === 'ل')) add(i % 2 ? 'i' : 'a', 0.055, at + i); open = true; }
    }
  };
  const re = /([^\s،,.؟?!؛;:…\-–—()«»"']+)|([،,؛;:\-–—])|([.؟?!…]+)/g; let m; while ((m = re.exec(s))) { if (m[1]) { word(m[1], m.index); add('sil', 0.018, m.index + m[1].length); } else add('sil', m[2] ? 0.2 : 0.38, m.index); }
  return { O, len: t };
}
export class TextLips {
  constructor() { this.v = new Float32Array(NV); this.z = new Float32Array(NV); this.level = 0; this.on = false; this.t = 0; this.i = 0; this.rate = 1; this.W = null; }
  /* hold: ننتظر أول صوت من القارئ (go) */
  start(text, hold, rate = 1) { const T = arabicTimeline(text); this.O = T.O; this.len = T.len; this.t = 0; this.i = 0; this.rate = rate; this.on = T.O.length > 0; this.wait = !!hold; this.sync = 0; }
  go() { this.wait = false; this.t = 0; this.i = 0; }
  /* القارئ يقول وصلت الحرف رقم c: نمشي معه، ونتعلم سرعته */
  at(c) { if (!this.on) return; this.wait = false; let k = this.O.findIndex((x) => x.c >= c); if (k < 0) return; const a = this.O[k].a; if (a > 0.5 && this.ck !== undefined && a > this.ca) { const d = (performance.now() - this.ck) / 1000, r = (a - this.ca) / Math.max(0.05, d); if (r > 0.4 && r < 2.6) this.rate += (r - this.rate) * 0.35; } this.ck = performance.now(); this.ca = a; if (Math.abs(a - this.t) > 0.05) { this.t = a; this.i = 0; } }
  stop() { this.on = false; this.ck = undefined; }
  /* keep: القارئ للحين يتكلم بعد ما خلص جدولنا ← نكمل بشكل خفيف بدل ما يسكت الفم */
  update(dt, keep) {
    let R = SHAPES.sil, shut = false, sp = 0;
    if (this.on && !this.wait) { this.t += dt * this.rate; const O = this.O; while (this.i < O.length - 1 && O[this.i].b <= this.t + 0.02) this.i++; const x = O[this.i]; if (this.t >= this.len) { if (keep) { this.t = Math.max(0, this.len - 1.2); this.i = 0; } else this.stop(); } else { R = SHAPES[x.k]; shut = x.k === 'm'; sp = x.k === 'sil' ? 0 : 1; } }
    glide(this.v, R, dt, shut); const L = sp * (0.11 + this.v[JAW] * 0.16); this.level += (L - this.level) * ease(L > this.level ? 20 : 8, dt); if (this.level < 0.002) this.level = 0; return this.v;
  }
}
/* شكل الفم على مجسّم فيه حركات وجه (أسماء ARKit الموجودة بالمجسّمات). set(اسم، قيمة) */
export const MORPH = [['AK_32_MouthFunnel', FUN, 1], ['AK_38_MouthPucker', PUC, 1], ['AU_25_LipsPart', PART, 1], ['AK_48_MouthUpperUpLeft', UP, 1], ['AK_49_MouthUpperUpRight', UP, 1], ['AK_34_MouthLowerDownLeft', LOW, 1], ['AK_35_MouthLowerDownRight', LOW, 1], ['AK_46_MouthStretchLeft', WIDE, 1], ['AK_47_MouthStretchRight', WIDE, 1], ['AA_VI_13_O', VO, 1], ['AA_VI_11_E', VE, 1], ['AA_VI_10_aa', VA, 1]];
