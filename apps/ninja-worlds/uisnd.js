/* 🎼 ١٨: أصوات الواجهة. سياق صوتي خاص فيها (الإيقاف يسكّت اللعبة، بس القائمة تبقى تتكلم بهدوء)
   كلها مولّدة بالمتصفح (ما فيه ملفات): نغمات ناعمة على سلّم خماسي، بدون أبواق ولا طنين.
   «حزمة» = طابع الصوت (زجاج، كريستال، خشب، همس). «نظام» = لون النغمة: البداية غير الاستراحة غير المتجر */
export const PACKS = [['glass', 'زجاج', 'نقرات صافية وخفيفة'], ['crystal', 'كريستال', 'رنين بعيد كأنه نجوم'], ['wood', 'خشب', 'دافي مثل الماريمبا'], ['soft', 'همس', 'أهدى شي'], ['off', 'بدون', 'صامت']];
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
const SYS = { title: 72, pause: 67, shop: 76, done: 74, game: 69, looks: 71 };
let ctx = null, out = null, verb = null, pack = 'glass', sys = 'title', vol = () => 1, lastMove = 0, lastSel = 0;
try { pack = localStorage.getItem('nw_uipack') || 'glass'; } catch (e) {}
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

function ensure() {
  if (pack === 'off') return false;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    try { ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { return false; }
    out = ctx.createGain(); const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3; out.connect(comp); comp.connect(ctx.destination);
    const len = Math.floor(ctx.sampleRate * 1.4), ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
    verb = ctx.createConvolver(); verb.buffer = ir; const vg = ctx.createGain(); vg.gain.value = 0.35; verb.connect(vg); vg.connect(out);
  }
  if (ctx.state === 'suspended') ctx.resume();
  out.gain.value = 0.55 * vol();
  return out.gain.value > 0.001;
}
/* نغمة وحدة بطابع الحزمة */
function voice(m, t, v = 1, dur) {
  const f = mtof(m), P = pack;
  const partials = P === 'crystal' ? [[1, 1], [2.76, 0.32], [5.4, 0.12]] : P === 'wood' ? [[1, 1], [3.99, 0.28], [9.8, 0.06]] : P === 'soft' ? [[1, 1]] : [[1, 1], [2, 0.22], [3, 0.06]];
  const d = dur || (P === 'crystal' ? 0.9 : P === 'wood' ? 0.32 : P === 'soft' ? 0.35 : 0.42);
  const base = (P === 'soft' ? 0.05 : 0.08) * v;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = P === 'wood' ? 2600 : P === 'soft' ? 1800 : 6500; lp.connect(out);
  if (P === 'crystal' || P === 'glass') { const s = ctx.createGain(); s.gain.value = P === 'crystal' ? 0.5 : 0.18; lp.connect(s); s.connect(verb); }
  partials.forEach(([r, a], i) => {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = P === 'wood' && i === 0 ? 'triangle' : 'sine'; o.frequency.value = f * r;
    const dd = d / (1 + i * (P === 'wood' ? 2.5 : 0.8)); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(base * a, t + (P === 'soft' ? 0.012 : 0.004)); g.gain.exponentialRampToValueAtTime(0.0001, t + dd);
    o.connect(g); g.connect(lp); o.start(t); o.stop(t + dd + 0.05);
  });
}
/* نفَس خفيف (فتح/إغلاق صفحة) بدل «ووش» قوي */
function air(t, up, v = 1) {
  const n = Math.floor(ctx.sampleRate * 0.3), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1);
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = b; f.type = 'bandpass'; f.Q.value = 1.4;
  f.frequency.setValueAtTime(up ? 500 : 2400, t); f.frequency.exponentialRampToValueAtTime(up ? 2400 : 500, t + 0.26);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime((pack === 'soft' ? 0.025 : 0.045) * v, t + 0.06); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
  s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + 0.32);
}
const R = () => SYS[sys] || 72;
const deg = (i) => R() + SCALE[((i % SCALE.length) + SCALE.length) % SCALE.length] - 12;
export const ui = {
  setSystem(s) { sys = s; },
  setVolume(fn) { vol = fn; },
  get pack() { return pack; },
  setPack(p) { pack = p; try { localStorage.setItem('nw_uipack', p); } catch (e) {} if (p !== 'off') setTimeout(() => ui.select(), 30); },
  /* تنقّل بين الأزرار: النغمة تطلع مع مكان الزر، فتحس بالقائمة بأذنك */
  move(i = 0) { i = Math.round(i) || 0; const now = performance.now(); if (now - lastMove < 45 || !ensure()) return; lastMove = now; voice(deg(i) + 12, ctx.currentTime, 0.55, pack === 'crystal' ? 0.5 : 0.18); },
  select() { if (!ensure()) return; lastSel = performance.now(); const t = ctx.currentTime, r = R(); voice(r, t, 0.9); voice(r + 7, t + 0.055, 0.8); },
  back() { if (!ensure()) return; const t = ctx.currentTime, r = R(); voice(r + 7, t, 0.7); voice(r, t + 0.06, 0.6); },
  tab() { if (!ensure()) return; const t = ctx.currentTime, r = R(); voice(r + 4, t, 0.6, 0.2); voice(r + 9, t + 0.04, 0.45, 0.2); },
  open() { if (!ensure()) return; const t = ctx.currentTime, r = R(); air(t, true); if (performance.now() - lastSel < 150) return; voice(r - 5, t + 0.04, 0.6); voice(r + 2, t + 0.1, 0.5); },
  close() { if (!ensure()) return; const t = ctx.currentTime, r = R(); air(t, false, 0.8); if (performance.now() - lastSel < 150) return; voice(r + 2, t, 0.45); voice(r - 5, t + 0.07, 0.4); },
  toggle(on) { if (!ensure()) return; const t = ctx.currentTime, r = R(); if (on) { voice(r, t, 0.7); voice(r + 12, t + 0.06, 0.6); } else { voice(r + 12, t, 0.6); voice(r, t + 0.06, 0.5); } },
  /* «يلا نبدأ»: سلّم صاعد خفيف مع لمعة */
  start() { if (!ensure()) return; const t = ctx.currentTime, r = R(); air(t, true, 1.2); [0, 4, 7, 12, 16].forEach((s, i) => voice(r - 12 + s, t + i * 0.07, 0.85 - i * 0.08, 0.8)); },
  done() { if (!ensure()) return; const t = ctx.currentTime, r = R(); [0, 7, 12, 16, 19, 24].forEach((s, i) => voice(r - 12 + s, t + i * 0.09, 0.9 - i * 0.07, 1.1)); },
  /* لا: نغمتين نازلة هادية، مو طنين */
  nope() { if (!ensure()) return; const t = ctx.currentTime, r = R(); voice(r - 3, t, 0.6, 0.25); voice(r - 8, t + 0.09, 0.55, 0.3); },
};
