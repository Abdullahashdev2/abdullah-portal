/* 📊 قياس السلاسة (١٨٫٣): نقيس كل فريم وكم أخذ كل جزء منه (المحاكاة، الحركة، الطقس، الرسم…)،
   ونسجّل «التعليقات» (فريم أطول من ٤٠ms) ووش سببها: شيدر جديد، رفع صورة، تغيير دقة، حفظ، أو شغل كرت الشاشة.
   طافي = ما يكلّف شي: فحص متغيّر واحد بكل فريم، وما فيه ولا دالة ملفوفة.
   يشتغل من الإعدادات ← «📊 قياس السلاسة»، أو ?fm=1 بالرابط (للفحص الآلي).
   التقرير أرقام بس (الشاشة، الدقة، الجودة، الفريمات، أكثر الأسباب) — ما فيه أي معلومة شخصية ولا شي من حفظك. */
import { icon } from './icons.js';

const NOW = () => performance.now();
/* أجزاء الفريم بالترتيب (كل وحدة تبدأ من نهاية اللي قبلها) */
const SEC = ['sim', 'anim', 'weather', 'gfx', 'render'];
/* أجزاء داخلها (ملفوفة وقت القياس بس) */
const SUB = ['level', 'player', 'enemies', 'cars', 'crowd', 'scene', 'post', 'sky', 'save'];
const NAMES = SEC.concat(SUB), NS = NAMES.length, IDX = {};
NAMES.forEach((n, i) => { IDX[n] = i; });
const AR = { sim: 'المحاكاة', anim: 'الحركة والكاميرا', weather: 'الطقس', gfx: 'المؤثرات', render: 'الرسم', level: 'العالم', player: 'البطل', enemies: 'الأعداء', cars: 'السيارات', crowd: 'الجيش', scene: 'رسم المشهد', post: 'التوهّج', sky: 'السما', save: 'الحفظ', shader: 'تجهيز شيدر', tex: 'رفع صورة', geo: 'رفع شكل', res: 'تغيير الدقة', gc: 'تنظيف الذاكرة', task: 'شغل خارج الفريم', gpu: 'كرت الشاشة/المتصفح', compile: 'تجهيز الشيدرات' };
const HITCH = 40, CAP = 4096, WIN = 10000;

let T, D, J, X, S, EV; /* تنحجز أول مرة ينفتح القياس بس */
let head = 0, count = 0, row = 0, open = false, t0 = 0, tPrev = 0, lastBegin = 0, lastEnd = 0, lastIdx = -1;
let p0 = 0, x0 = 0, g0 = 0, pr0 = 0, w0 = 0, h0 = 0, heap0 = 0, outEv = 0, outSave = 0, outCompile = 0;
let ctx = null, spikes = [], longs = [], obs = null, wraps = [], since = 0, totalFrames = 0, totalHitch = 0, resChanges = 0, lastResAt = 0, saves = 0;
/* بتات الأحداث بالفريم */
const E_SH = 1, E_TX = 2, E_GE = 4, E_RES = 8, E_GC = 16, E_SAVE = 32, E_COMP = 64;

function alloc() {
  if (T) return;
  T = new Float64Array(CAP); D = new Float32Array(CAP); J = new Float32Array(CAP); X = new Uint8Array(CAP); S = new Float32Array(CAP * NS); EV = new Uint8Array(CAP);
}
const info = () => (ctx && ctx.renderer ? ctx.renderer.info : null);
const heap = () => (performance.memory ? performance.memory.usedJSHeapSize : 0);

/* نلف دالة وقت القياس بس، ونرجّعها لأصلها لما ينطفي */
const MARK = Symbol('fm');
function wrap(o, k, name) {
  if (!o || typeof o[k] !== 'function' || o[k][MARK]) return;
  const f = o[k], id = IDX[name], own = Object.prototype.hasOwnProperty.call(o, k);
  const g = function () { if (!open) return f.apply(this, arguments); const t = NOW(); try { return f.apply(this, arguments); } finally { S[row + id] += NOW() - t; } };
  g[MARK] = true; o[k] = g; wraps.push([o, k, own ? f : null]);
}
function unwrapAll() { for (const [o, k, f] of wraps) { if (f) o[k] = f; else delete o[k]; } wraps = []; }
function wrapGlobals() {
  const R = ctx.renderer;
  if (!R.render[MARK]) {
    const f = R.render, sc = ctx.scene;
    const g = function (s, c) {
      if (!open) return f.call(this, s, c);
      const t = NOW(); try { return f.call(this, s, c); } finally { const d = NOW() - t, p = ctx.post; S[row + (s === sc ? IDX.scene : ctx.skyScene && s === ctx.skyScene() ? IDX.sky : p && s === p.qs ? IDX.post : IDX.post)] += d; }
    };
    g[MARK] = true; R.render = g; wraps.push([R, 'render', null]);
  }
  if (!R.compile[MARK]) {
    const f = R.compile;
    const g = function () { const t = NOW(); try { return f.apply(this, arguments); } finally { const d = NOW() - t; if (!open) outCompile += d; else EV[row / NS] |= E_COMP; } };
    g[MARK] = true; R.compile = g; wraps.push([R, 'compile', null]);
  }
  try {
    const SP = Storage.prototype;
    if (!SP.setItem[MARK]) {
      const f = SP.setItem;
      const g = function (k, v) { const t = NOW(); try { return f.call(this, k, v); } finally { const d = NOW() - t; saves++; if (open) { S[row + IDX.save] += d; if (d > 2) EV[row / NS] |= E_SAVE; } else outSave += d; } };
      g[MARK] = true; SP.setItem = g; wraps.push([SP, 'setItem', f]);
    }
  } catch (e) {}
}
function wrapWorld() {
  wrap(ctx.level, 'update', 'level'); wrap(ctx.player, 'update', 'player'); wrap(ctx.enemies, 'update', 'enemies'); wrap(ctx.cars, 'update', 'cars'); wrap(ctx.crowd, 'update', 'crowd');
}

/* التعليقة: الفريم اللي قبله أخذ وقت (من الأجزاء) أو الوقت راح برّا (مهمة ثانية/كرت الشاشة) */
function topOf(i) {
  const r = i * NS; let a = -1, am = 0, b = -1, bm = 0;
  for (let k = 0; k < SEC.length; k++) if (S[r + k] > am) { am = S[r + k]; a = k; }
  for (let k = SEC.length; k < NS; k++) if (S[r + k] > bm) { bm = S[r + k]; b = k; }
  return { sec: a >= 0 ? NAMES[a] : '', ms: am, sub: b >= 0 && bm > am * 0.35 ? NAMES[b] : '', subMs: bm };
}
function evNames(e) { const o = []; if (e & E_SH) o.push('shader'); if (e & E_TX) o.push('tex'); if (e & E_GE) o.push('geo'); if (e & E_RES) o.push('res'); if (e & E_GC) o.push('gc'); if (e & E_SAVE) o.push('save'); if (e & E_COMP) o.push('compile'); return o; }
function noteSpike(now, gap) {
  const pi = lastIdx, js = pi >= 0 ? J[pi] : 0, out = now - lastEnd;
  let cause, detail = '', ev = (pi >= 0 ? EV[pi] : 0) | outEv;
  if (pi >= 0 && js >= Math.max(20, gap * 0.45)) { const t = topOf(pi); cause = t.sub || t.sec || 'sim'; detail = t.sec + (t.sub ? '›' + t.sub : '') + ' ' + Math.round(t.sub ? t.subMs : t.ms) + 'ms'; }
  else if (outCompile > 15) { cause = 'compile'; detail = 'compile ' + Math.round(outCompile) + 'ms'; }
  else if (outSave > 8) { cause = 'save'; detail = 'save ' + Math.round(outSave) + 'ms'; }
  else cause = out > 30 ? 'task?' : 'gpu';
  if (ev & E_SH) cause = 'shader'; else if (ev & E_RES) cause = 'res';
  spikes.push({ at: now, gap, js, out, cause, detail, ev, world: ctx.world ? ctx.world() : '' });
  if (spikes.length > 400) spikes.splice(0, 100);
}

export const FM = {
  on: false,
  /* بداية الفريم: now = وقت الفريم من المتصفح، excl = شاشة تحميل/بداية (ما تنحسب) */
  begin(now, excl) {
    if (open) FM.end();
    alloc(); const t = NOW(), gap = lastBegin ? now - lastBegin : 0, I = info();
    const i = head; row = i * NS; for (let k = 0; k < NS; k++) S[row + k] = 0; EV[i] = 0;
    /* اللي صار برّا الفريم (مؤقّتات، تحميل موديل…) */
    if (I) { const p = I.programs ? I.programs.length : 0, x = I.memory.textures, g = I.memory.geometries; if (p > p0) outEv |= E_SH; if (x > x0) outEv |= E_TX; if (g > g0) outEv |= E_GE; p0 = p; x0 = x; g0 = g; }
    const hp = heap(); if (heap0 && heap0 - hp > 1.5e6) outEv |= E_GC; heap0 = hp;
    const exc = excl || gap > 1500; /* رجوع من تبويب ثاني = مو تعليقة */
    if (gap > Math.max(HITCH, FM.median * 1.6) && !exc && lastIdx >= 0 && !X[lastIdx]) { noteSpike(now, gap); totalHitch++; }
    T[i] = now; D[i] = gap; J[i] = 0; X[i] = exc ? 1 : 0;
    if (!exc) totalFrames++;
    outEv = 0; outSave = 0; outCompile = 0;
    const R = ctx && ctx.renderer;
    if (R) { const c = R.domElement, pr = R.getPixelRatio(); if (pr0 && (pr !== pr0 || c.width !== w0 || c.height !== h0)) { EV[i] |= E_RES; resChanges++; lastResAt = now; } pr0 = pr; w0 = c.width; h0 = c.height; }
    if (ctx) wrapWorld();
    t0 = tPrev = t; open = true;
  },
  /* نهاية جزء من الفريم (الأجزاء ورا بعض) */
  lap(name) { if (!open) return; const t = NOW(); S[row + IDX[name]] += t - tPrev; tPrev = t; },
  end() {
    if (!open) return; const t = NOW(), i = head, I = info();
    J[i] = t - t0;
    if (I) { const p = I.programs ? I.programs.length : 0, x = I.memory.textures, g = I.memory.geometries; if (p > p0) EV[i] |= E_SH; if (x > x0) EV[i] |= E_TX; if (g > g0) EV[i] |= E_GE; p0 = p; x0 = x; g0 = g; }
    lastBegin = T[i]; lastEnd = t; lastIdx = i; head = (head + 1) % CAP; if (count < CAP) count++;
    open = false;
    if (t - uiT > 250) { uiT = t; FM.median = medianGap(); if (box) draw(); }
  },
  median: 16.7,
  stats(win = WIN) { return stats(win); },
  report() { return report(); },
  /* للفحص الآلي: كل الفريمات المسجّلة مع أجزائها */
  dump() {
    const out = [], n = count; for (let j = n; j >= 1; j--) { const i = (head - j + CAP) % CAP, r = i * NS, s = {}; for (let k = 0; k < NS; k++) if (S[r + k] > 0.05) s[NAMES[k]] = +S[r + k].toFixed(2); out.push({ t: +T[i].toFixed(1), gap: +D[i].toFixed(2), js: +J[i].toFixed(2), x: X[i], ev: evNames(EV[i]), s }); }
    return { frames: out, spikes: spikes.slice(), longs: longs.slice(), resChanges, saves };
  },
  reset() { head = count = 0; lastIdx = -1; lastBegin = 0; spikes = []; longs = []; totalFrames = totalHitch = resChanges = saves = 0; since = NOW(); },
  enable(v) {
    v = !!v; if (v === FM.on) return; FM.on = v;
    if (v) {
      alloc(); FM.reset(); if (ctx) wrapGlobals();
      try { if (!obs && typeof PerformanceObserver === 'function' && (PerformanceObserver.supportedEntryTypes || []).includes('longtask')) { obs = new PerformanceObserver((l) => { for (const e of l.getEntries()) { longs.push({ at: e.startTime, dur: e.duration }); if (longs.length > 300) longs.splice(0, 100); } }); obs.observe({ type: 'longtask' }); } } catch (e) {}
    } else { open = false; unwrapAll(); try { if (obs) obs.disconnect(); } catch (e) {} obs = null; }
    showBox(v); label();
  },
};

function medianGap() {
  if (!count) return 16.7; const n = Math.min(count, 240), a = new Array(n);
  for (let j = 0; j < n; j++) a[j] = D[(head - 1 - j + CAP) % CAP];
  a.sort((x, y) => x - y); return a[n >> 1] || 16.7;
}
function stats(win) {
  const now = NOW(), g = []; let sum = 0, worst = 0, hitch = 0;
  for (let j = 0; j < count; j++) { const i = (head - 1 - j + CAP) % CAP; if (now - T[i] > win) break; if (X[i]) continue; const d = D[i]; g.push(d); sum += d; if (d > worst) worst = d; }
  const med = FM.median, thr = Math.max(HITCH, med * 1.6); for (const d of g) if (d > thr) hitch++;
  g.sort((x, y) => y - x); const k = Math.max(1, Math.floor(g.length / 100)); let w = 0; for (let j = 0; j < k && j < g.length; j++) w += g[j];
  return { n: g.length, fps: sum ? (g.length * 1000) / sum : 0, low1: w ? (k * 1000) / w : 0, worst, hitch, median: med };
}
function causes(win) {
  const now = NOW(), m = {};
  for (const s of spikes) { if (win && now - s.at > win) continue; const k = s.cause; (m[k] = m[k] || { n: 0, ms: 0 }); m[k].n++; m[k].ms += s.gap; }
  return Object.entries(m).sort((a, b) => b[1].n - a[1].n);
}
function qInfo() {
  const R = ctx && ctx.renderer; if (!R) return {}; const c = R.domElement, q = ctx.quality ? ctx.quality() : {};
  return { w: c.width, h: c.height, mp: (c.width * c.height) / 1e6, pr: R.getPixelRatio(), ...q };
}
/* العرض×الارتفاع وسط نص عربي ينقلب (٩١٥×٤١٢ بدل ٤١٢×٩١٥) → نعزله يسار-يمين */
const LR = (t) => '\u2066' + t + '\u2069';
function report() {
  const s10 = stats(WIN), sAll = stats(1e12), q = qInfo(), dur = Math.round((NOW() - since) / 1000);
  const top = causes(0).slice(0, 5).map(([k, v]) => k + ' ×' + v.n + ' (~' + Math.round(v.ms / v.n) + 'ms)').join(' · ') || '—';
  const worst = spikes.slice().sort((a, b) => b.gap - a.gap).slice(0, 5).map((s) => Math.round(s.gap) + 'ms ' + s.cause + (s.detail ? ' [' + s.detail + ']' : '') + (s.ev ? ' {' + evNames(s.ev).join(',') + '}' : '') + (s.world ? ' @' + s.world : '')).join('\n  ') || '—';
  return ['عالم العوالم — قياس السلاسة',
    'مدة القياس: ' + dur + 'ث · العالم: ' + (ctx && ctx.world ? ctx.world() : '?'),
    'الشاشة: ' + LR(innerWidth + '×' + innerHeight) + ' · dpr ' + (+devicePixelRatio.toFixed(2)) + ' · لمس: ' + (matchMedia('(pointer: coarse)').matches ? 'نعم' : 'لا'),
    'الجودة: ' + (q.mode || '?') + ' · ' + (q.name || '') + ' · دقة الرسم ' + LR(q.w + '×' + q.h) + ' (' + (q.mp || 0).toFixed(2) + 'MP) · pr ' + (q.pr || 0).toFixed(2) + (q.dyn != null ? ' · dyn ' + Math.round(q.dyn * 100) + '%' : '') + (q.lite ? ' · TV' : '') + (q.ctl != null ? ' · قرارات الجودة ' + q.ctl : '') + (q.pend ? ' · ثقيل مؤجّل' : ''),
    'آخر ١٠ث: ' + s10.fps.toFixed(1) + ' إطار · أقل ١٪: ' + s10.low1.toFixed(1) + ' · أسوأ فريم ' + Math.round(s10.worst) + 'ms · تعليقات ' + s10.hitch,
    'كل القياس: ' + sAll.n + ' فريم · ' + sAll.fps.toFixed(1) + ' إطار · أقل ١٪: ' + sAll.low1.toFixed(1) + ' · تعليقات (>' + HITCH + 'ms) ' + totalHitch + ' · مهام طويلة ' + longs.length,
    'تغييرات الدقة: ' + resChanges + (lastResAt ? ' (آخر وحدة قبل ' + Math.round((NOW() - lastResAt) / 1000) + 'ث)' : '') + ' · مرات الحفظ: ' + saves,
    'أكثر الأسباب: ' + top,
    'أسوأ التعليقات:\n  ' + worst].join('\n');
}

/* ---------- النافذة الصغيرة ---------- */
let box = null, txt = null, cv = null, g2 = null, uiT = 0;
function css() {
  if (document.getElementById('fmCss')) return;
  const s = document.createElement('style'); s.id = 'fmCss';
  s.textContent = '@media (max-aspect-ratio:1/1){#fmBox{top:calc(124px + env(safe-area-inset-top))!important}}#fmBox{position:fixed;z-index:29;top:calc(62px + env(safe-area-inset-top));left:max(10px,env(safe-area-inset-left));width:min(250px,calc(100vw - 20px));padding:8px 10px 9px;border-radius:14px;background:rgba(6,9,24,.8);border:1px solid rgba(255,255,255,.14);color:#e2e8f0;font:600 12px/1.45 system-ui,sans-serif;pointer-events:none;direction:rtl;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);box-shadow:0 8px 24px rgba(0,0,0,.35)}'
    + '#fmBox .fmH{display:flex;align-items:center;gap:6px;margin-bottom:4px}#fmBox .fmH b{flex:1;font-size:12.5px;color:#fde68a;display:flex;align-items:center;gap:5px}#fmBox .fmH .ic{width:16px;height:16px}'
    + '#fmBox button{pointer-events:auto;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.08);color:#fff;border-radius:9px;font:700 11.5px system-ui,sans-serif;padding:5px 8px;min-height:30px;cursor:pointer}#fmBox button:active{transform:scale(.96)}#fmBox button .ic{width:14px;height:14px;vertical-align:-3px}'
    + '#fmBox canvas{display:block;width:100%;height:34px;margin:2px 0 4px;border-radius:6px;background:rgba(255,255,255,.04)}#fmBox .fmT{white-space:pre-line;direction:rtl;unicode-bidi:plaintext}#fmBox .fmT i{font-style:normal;color:#94a3b8}#fmBox .bad{color:#fca5a5}#fmBox .ok{color:#86efac}';
  document.head.appendChild(s);
}
function build() {
  if (box) return; css();
  box = document.createElement('div'); box.id = 'fmBox'; box.setAttribute('role', 'status');
  box.innerHTML = '<div class="fmH"><b>' + icon('pulse') + '<span></span></b><button type="button" class="fmC"></button><button type="button" class="fmX" aria-label="سكّر">' + icon('close') + '</button></div><canvas></canvas><div class="fmT"></div>';
  box.querySelector('.fmH span').textContent = 'قياس السلاسة'; box.querySelector('.fmC').textContent = 'انسخ التقرير';
  txt = box.querySelector('.fmT'); cv = box.querySelector('canvas');
  box.querySelector('.fmX').addEventListener('click', (e) => { e.stopPropagation(); FM.enable(false); });
  box.querySelector('.fmC').addEventListener('click', (e) => { e.stopPropagation(); copy(report(), e.currentTarget); });
  document.body.appendChild(box);
}
function showBox(v) { if (v) { build(); box.hidden = false; draw(); } else if (box) box.hidden = true; }
const fmt = (n) => (n >= 100 ? Math.round(n) : n.toFixed(n >= 10 ? 0 : 1));
function draw() {
  if (!box || box.hidden) return;
  const s = stats(WIN), q = qInfo(), top = causes(WIN)[0];
  const lines = [
    fmt(s.fps) + ' إطار · أقل ١٪ ' + fmt(s.low1) + ' · أسوأ ' + Math.round(s.worst) + 'ms',
    'تعليقات آخر ١٠ث: ' + s.hitch + ' · من البداية: ' + totalHitch,
    'الجودة: ' + (q.name || q.mode || '') + ' · ' + LR(q.w + '×' + q.h) + ' (' + (q.mp || 0).toFixed(1) + 'MP)',
    'السبب الأكثر: ' + (top ? (AR[top[0]] || top[0]) + ' ×' + top[1].n : '—'),
  ];
  const t = lines.join('\n'); if (txt.textContent !== t) txt.textContent = t;
  txt.classList.toggle('bad', s.hitch > 2); txt.classList.toggle('ok', s.hitch === 0 && s.fps > 50);
  /* رسم آخر ٢٠٠ فريم: الخط الأخضر ١٦ms، الأحمر ٤٠ms */
  const dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(cv.clientWidth * dpr) || 460, H = Math.round(34 * dpr);
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; g2 = cv.getContext('2d'); }
  if (!g2) g2 = cv.getContext('2d'); const g = g2; g.clearRect(0, 0, W, H);
  const n = Math.min(count, 200), bw = W / 200, y = (ms) => H - Math.min(1, ms / 80) * H;
  g.fillStyle = 'rgba(134,239,172,.25)'; g.fillRect(0, y(16.7), W, 1 * dpr); g.fillStyle = 'rgba(252,165,165,.45)'; g.fillRect(0, y(HITCH), W, 1 * dpr);
  for (let j = 0; j < n; j++) { const i = (head - 1 - j + CAP) % CAP, d = D[i]; if (X[i]) continue; g.fillStyle = d > HITCH ? '#f87171' : d > 25 ? '#fbbf24' : '#7dd3fc'; const x = W - (j + 1) * bw, yy = y(d); g.fillRect(x, yy, Math.max(1, bw - 0.5), H - yy); }
}
function copy(text, btn) {
  const done = (ok) => { if (!btn) return; const o = 'انسخ التقرير'; btn.textContent = ok ? 'انتسخ ✓' : 'ما قدرت أنسخ'; setTimeout(() => { btn.textContent = o; }, 1600); if (!ok) { txt.textContent = text; } };
  try { if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(text).then(() => done(true), () => done(legacy(text))); return; } } catch (e) {}
  done(legacy(text));
}
function legacy(text) { try { const a = document.createElement('textarea'); a.value = text; a.setAttribute('readonly', ''); a.style.cssText = 'position:fixed;top:-100px;opacity:0'; document.body.appendChild(a); a.select(); const ok = document.execCommand('copy'); a.remove(); return ok; } catch (e) { return false; } }
function label() { const b = document.getElementById('pSmooth'); if (b) b.textContent = '📊 قياس السلاسة: ' + (FM.on ? 'شغّال' : 'طافي'); }

/* ctx: { renderer, scene, post (getter), skyScene(), level/player/enemies/cars/crowd (getters), world(), quality() } */
export function initSmooth(c) {
  ctx = c; window.__nwFM = FM;
  const b = document.getElementById('pSmooth'); if (b) b.addEventListener('click', () => FM.enable(!FM.on));
  label();
  let on = false; try { on = /[?&]fm=1(&|$)/.test(location.search); } catch (e) {}
  if (on) FM.enable(true);
}
