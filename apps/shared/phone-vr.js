/* 🥽 نظارة الجوال: محرّك مشترك لأي عالم ثلاثي الأبعاد بالموقع (الجوال بالعرض داخل نظارة بلاستيك فيها عدستين).
   - صورة لكل عين ومصحّحة لعدسة النظارة، والراس من حساسات الجوال.
   - ثلاث طرق تحكّم، وكل وحدة تكفي لحالها: تثبيت النظر، أو النظر + زر السماعة ⏯، أو الأزرار بس (⏭ ⏮ ⏯).
   - كل القوائم والإعدادات لوحات داخل المكان نفسه، لأن شاشة الجوال كلها صارت للعيون.
   - التطبيق يعطينا «المضيف» (H): المشهد، وش تحت النظر، وش تسوي الأزرار، وصفحات قائمته. وهنا كل الباقي.
   ما ينبني شي (ولا صورة ولا صوت) إلا لما يبدأ start()، وstop() يرجّع كل شي مثل ما كان. */
import * as THREE from 'three';
import { inShell, travel } from './vr-shell.js';

const V3 = THREE.Vector3;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const ease = (k, dt) => 1 - Math.exp(-k * dt);
export const wrapA = (a) => { a %= Math.PI * 2; return a > Math.PI ? a - Math.PI * 2 : a < -Math.PI ? a + Math.PI * 2 : a; };
export const AR = (n) => String(n).replace(/[0-9]/g, (c) => '٠١٢٣٤٥٦٧٨٩'[c]).replace('.', '٫');
export const pct = (v) => AR(Math.round(v * 100)) + '٪';
const num = (v, a, b, d) => (Number.isFinite(v) && v >= a && v <= b ? v : d);
const pick = (v, A, d) => (A.includes(v) ? v : d);
export const step = (v, d, a, b) => clamp(Math.round((v + d) * 100) / 100, a, b);
const next = (A, v) => A[(A.indexOf(v) + 1) % A.length];

const SKEY = 'nw_pvr';
/* قوة تقويس العدسة (k1, k2): خفيف، وسط (مثل نظارات الجوال الشائعة)، قوي (عدسات واسعة ١٠٠°) */
const LENS = [[0.2, 0.22], [0.34, 0.55], [0.46, 0.8]];
const LENS_MM = 39, IPD = 0.063, MAX_T = 1.3; /* بعد الشاشة عن العدسة (مم)، بين العينين (متر)، أقصى زاوية نرسمها (tan ٥٢°) */
const UI = ['conf', 'learn', 'calib', 'map', 'set', 'menu']; /* لوحات الأزرار: وحدة بس تطلع بالمرة */
const DWS = [1, 1.5, 2, 3], FAR = [0.8, 1, 1.45], VG = [1, 0.78, 0.6];
const DK = [[-0.42, -0.35], [0.42, -0.35], [0, -0.62], [0, -0.74]], DK_NM = ['يمين', 'يسار', 'تحت'];
const QM_NM = ['تلقائي', 'أوضح', 'أسلس'], FAR_NM = ['قريبة', 'عادية', 'بعيدة'], VG_NM = ['طافي', 'خفيف', 'قوي'];
/* الأزرار مثل ما توصل للصفحة: ms = زر السماعة، key = لوحة مفاتيح أو ريموت، pad = يد تحكم، tap = لمس الشاشة */
const RAW_NM = { 'ms:pp': '⏯ التشغيل', 'ms:next': '⏭ التالي', 'ms:prev': '⏮ السابق', 'ms:stop': '⏹ الإيقاف', 'ms:fwd': '⏩ التقديم', 'ms:rew': '⏪ الترجيع', tap: '👆 لمس الشاشة' };
const rawNm = (r) => RAW_NM[r] || (r.startsWith('pad:') ? '🎮 زر ' + ((window.Pad && window.Pad.names[+r.slice(4)]) || AR(r.slice(4))) : '⌨️ ' + r.slice(4));
const RAW_DEF = { 'ms:pp': 'sel', 'ms:next': 'next', 'ms:fwd': 'next', 'ms:prev': 'prev', 'ms:rew': 'prev', 'ms:stop': 'prev', 'key:Enter': 'sel', 'key:Space': 'sel', 'key:ArrowRight': 'next', 'key:ArrowUp': 'next', 'key:ArrowLeft': 'prev', 'key:ArrowDown': 'prev', 'key:Escape': 'prev', 'key:Backspace': 'prev', 'key:BrowserBack': 'prev', 'key:GoBack': 'prev', 'key:ContextMenu': 'menu', 'pad:0': 'sel', 'pad:1': 'prev', 'pad:4': 'prev', 'pad:5': 'next', 'pad:9': 'menu' };
const PAD = () => (typeof window !== 'undefined' && window.Pad) || null;
const MAP_MENU = [['A', 'اختيار'], ['B', 'رجوع'], ['L ✚', 'تنقّل'], ['LB RB', 'السابق والتالي']], MAP_END = [['☰', 'القائمة'], ['⧉', 'مطوّل: وسّط النظر']];
const MS_ACT = [['play', 'ms:pp'], ['pause', 'ms:pp'], ['stop', 'ms:stop'], ['nexttrack', 'ms:next'], ['previoustrack', 'ms:prev'], ['seekforward', 'ms:fwd'], ['seekbackward', 'ms:rew']];
const KEY_MS = { MediaPlayPause: 'ms:pp', MediaPlay: 'ms:pp', MediaPause: 'ms:pp', MediaStop: 'ms:stop', MediaTrackNext: 'ms:next', MediaTrackPrevious: 'ms:prev', MediaFastForward: 'ms:fwd', MediaRewind: 'ms:rew' };
const MEAN = ['sel', 'next', 'prev'], RAW_OK = /^(?:(?:ms|key|pad):[A-Za-z0-9]{1,24}|tap)$/;
/* أزرار تعلّمناها: نقبل بس أسماء معروفة الشكل، وكل زر له معنى واحد */
export function cleanMap(m) {
  if (!m || typeof m !== 'object') return null; const o = {}, seen = [];
  for (const k of MEAN) if (typeof m[k] === 'string' && RAW_OK.test(m[k]) && !seen.includes(m[k])) { o[k] = m[k]; seen.push(m[k]); }
  return seen.length ? o : null;
}
/* مقاس شاشة الجوال (إنش): من جدول الأجهزة المعروفة، وإلا تقدير من عدد النقاط */
export function guessInch() {
  const s = Math.min(screen.width, screen.height), l = Math.max(screen.width, screen.height);
  const T = [[375, 667, 4.7], [360, 780, 5.4], [375, 812, 5.8], [390, 844, 6.1], [393, 852, 6.1], [402, 874, 6.3], [414, 896, 6.5], [428, 926, 6.7], [430, 932, 6.7], [440, 956, 6.9], [414, 736, 5.5]];
  const ua = navigator.userAgent, ios = /iPhone|iPod/.test(ua);
  if (ios) for (const t of T) if (t[0] === s && t[1] === l) return t[2];
  for (const [re, n] of [[/\b2208121(2|0)[A-Z]*\b|12T Pro/i, 6.67]]) if (re.test(ua)) return n;
  return clamp(Math.round((Math.hypot(s, l) / (ios ? 152 : 160)) * 100) / 100, 5, 7.2);
}
/* إعدادات الراحة (غير ضبط العدسة): القيمة الغلط أو الناقصة ترجع للأصل */
function prefs(o) {
  return { dwell: o.dwell === 0 ? 0 : 1, dw: pick(o.dw, DWS, 2), br: num(o.br, 0.6, 1.6, 1), sz: num(o.sz, 0.8, 1.3, 1), far: pick(o.far, [0, 1, 2], 1), qm: pick(o.qm, [0, 1, 2], 0), vg: pick(o.vg, [0, 1, 2], 1), snd: o.snd === 0 ? 0 : 1, dk: pick(o.dk, [0, 1, 2], 0), as: o.as === 0 ? 0 : 1, spd: pick(o.spd, [0, 1, 2], 1), ca: pick(o.ca, [0, 1, 2], 1), sh: pick(o.sh, [0, 1, 2], 1) };
}
export function vrLoad() {
  let o = null; try { o = JSON.parse(localStorage.getItem(SKEY) || 'null'); } catch (e) { o = null; }
  /* أول مرة هنا، بس النظارة مضبوطة قبل بنفس الجوال: ناخذ نفس ضبط العدسة والأزرار */
  if (!o || typeof o !== 'object') { o = {}; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!/_vr$/.test(k)) continue; let q = null; try { q = JSON.parse(localStorage.getItem(k)); } catch (e) { q = null; } if (q && Number.isFinite(q.inch) && Number.isFinite(q.sep)) { o = q; break; } } } catch (e) { o = {}; } }
  return { inch: num(o.inch, 4.5, 7.6, guessInch()), sep: num(o.sep, 54, 74, 63), lens: pick(o.lens, [0, 1, 2], 1), off: num(o.off, -80, 80, 0), zoom: num(o.zoom, 0.8, 1.25, 1), fix: o.fix === 0 ? 0 : 1, ...prefs(o), map: cleanMap(o.map), view: pick(o.view, ['fp', 'tp'], ''), tips: Array.isArray(o.tips) ? o.tips.filter((x) => typeof x === 'string' && /^[a-z0-9]{1,12}$/.test(x)).slice(0, 20) : [] };
}
export function vrSave(P) { try { localStorage.setItem(SKEY, JSON.stringify(P)); } catch (e) { /* وضع خاص */ } }

/* ---------- الراس: حساس الاتجاه (أندرويد) أو حدث اتجاه الجوال (آيفون وغيره) ---------- */
export class Head {
  constructor() {
    this.q = new THREE.Quaternion(); this.ok = false; this.src = ''; this.alive = false; this.at = 0; this.ep = 0; this._new = true; this._rv = 0;
    this._e = new THREE.Euler(); this._q0 = new THREE.Quaternion(); this._q1 = new THREE.Quaternion(-Math.sqrt(0.5), 0, 0, Math.sqrt(0.5)); this._z = new V3(0, 0, 1);
    this._rx = new THREE.Quaternion().setFromAxisAngle(new V3(1, 0, 0), -Math.PI / 2); this._sq = new THREE.Quaternion();
    this.onOri = (e) => this.ori(e); this.w = new V3(); this.wl = 0; this._lq = new THREE.Quaternion(); this._dq = new THREE.Quaternion(); this._ax = new V3();
  }
  /* لازم تنادى من ضغطة (الآيفون يطلب إذن). نرفض بس إذا قال «لا» صراحة */
  async start() {
    this.alive = true; const D = window.DeviceOrientationEvent;
    if (D && typeof D.requestPermission === 'function') { try { if ((await D.requestPermission()) === 'denied') return false; } catch (e) { if (/iPhone|iPad|iPod/.test(navigator.userAgent)) return false; } }
    this.open(); return true;
  }
  /* قراءة جديدة: أول قراءة من مصدر جديد نرفع رقمها (ep) عشان المشهد ما ينط */
  got(src) { if (this._new || this.src !== src) { this.ep++; this._new = false; this.wl = 0; this.w.set(0, 0, 0); this.at = 0; }
    const n = performance.now(), d = (n - this.at) / 1000;
    if (this.at && d > 0.004 && d < 0.08) { const q = this._dq.copy(this._lq).invert().multiply(this.q), k = q.w < 0 ? -1 : 1, s = Math.hypot(q.x, q.y, q.z), a = 2 * Math.atan2(s, Math.abs(q.w)); this._ax.set(q.x, q.y, q.z).multiplyScalar(s > 1e-6 ? (k * a) / (s * d) : 0); this.w.lerp(this._ax, 0.55); this.wl = this.w.length(); } else { this.w.set(0, 0, 0); this.wl = 0; }
    this._lq.copy(this.q); this.ok = true; this.src = src; this.at = n; }
  /* وين راسك لحظة ما توصل الصورة لعينك: نكمّل سرعة اللفّة شوي لقدّام (أقل تأخير، وأنعم على شاشات ١٢٠).
     وانت ثابت ما نتوقع شي، فما فيه اهتزاز */
  pred(out, lead = 0.014) {
    out.copy(this.q); if (this.wl < 0.06 || this.wl > 12) return out; const age = (performance.now() - this.at) / 1000; if (age > 0.06) return out;
    const a = Math.min(0.11, this.wl * (Math.min(age, 0.022) + lead)) * clamp((this.wl - 0.06) / 0.3, 0, 1); this._ax.copy(this.w).multiplyScalar(1 / this.wl); return out.multiply(this._dq.setFromAxisAngle(this._ax, a));
  }
  open() {
    if ('RelativeOrientationSensor' in window) {
      try {
        const s = new window.RelativeOrientationSensor({ frequency: 60, referenceFrame: 'screen' });
        s.addEventListener('reading', () => { const a = s.quaternion; if (!a || this.src === 'ori') return; this._sq.set(a[0], a[1], a[2], a[3]); this.q.copy(this._rx).multiply(this._sq); this.got('sensor'); });
        s.addEventListener('error', () => { try { s.stop(); } catch (e) { /* */ } if (this.sensor === s) { this.sensor = null; this.listen(); } });
        s.start(); this.sensor = s;
        setTimeout(() => { if (this.alive && this.sensor === s && this.src !== 'sensor') { try { s.stop(); } catch (e) { /* */ } this.sensor = null; this.listen(); } }, 1200);
        return;
      } catch (e) { this.sensor = null; }
    }
    this.listen();
  }
  /* الحساس سكت (رجعت من تطبيق ثاني، أو النظام وقّفه): نفتحه من جديد، وما نكرر أكثر من مرة كل ٥ ثواني */
  revive() {
    const n = performance.now(); if (!this.alive || n - this._rv < 5000) return; this._rv = n; this._new = true;
    if (this.sensor) { try { this.sensor.stop(); } catch (e) { /* */ } this.sensor = null; }
    if (this._lis) { removeEventListener('deviceorientation', this.onOri); this._lis = false; }
    if (this.src === 'ori') this.listen(); else { this.src = ''; this.open(); }
  }
  listen() { if (this._lis || !this.alive) return; this._lis = true; addEventListener('deviceorientation', this.onOri); }
  ori(e) {
    if (e.alpha == null || e.beta == null) return;
    const d = Math.PI / 180, so = ((screen.orientation && screen.orientation.angle) || window.orientation || 0) * d;
    this._e.set(e.beta * d, e.alpha * d, -(e.gamma || 0) * d, 'YXZ'); this.q.setFromEuler(this._e); this.q.multiply(this._q1); this.q.multiply(this._q0.setFromAxisAngle(this._z, -so));
    this.got('ori');
  }
  stop() { this.alive = false; if (this.sensor) { try { this.sensor.stop(); } catch (e) { /* */ } this.sensor = null; } if (this._lis) { removeEventListener('deviceorientation', this.onOri); this._lis = false; } }
}

/* ---------- الرسم لكل عين + تصحيح العدسة ----------
   نرسم العينين على صورة وحدة ٨ بت بألوان الشاشة النهائية (isXRRenderTarget): نفس شيدرات اللعبة على الشاشة بالضبط
   (ما فيه إعادة بناء)، ونص حجم الذاكرة، والقوائم تطلع بألوانها. بعدها مرور واحد يقوّس الصورة عكس العدسة */
const LENS_V = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const LENS_F = `
uniform sampler2D tD; uniform vec2 uScr; uniform vec2 uCL; uniform vec2 uCR; uniform float uPxT; uniform vec2 uK; uniform vec4 uFL; uniform vec4 uFR; uniform float uVig; uniform float uBr; uniform vec2 uGr; uniform vec3 uTint; uniform float uCA; uniform float uSh; uniform vec2 uTx; uniform mat3 uRw;
varying vec2 vUv; vec4 f; float rg;
vec2 at(vec2 q){ vec3 d = uRw * vec3(q, -1.0); q = d.xy / max(-d.z, 0.05); vec2 u = vec2((q.x - f.x) / (f.y - f.x), (q.y - f.z) / (f.w - f.z)); return vec2(clamp(u.x, 0.002, 0.998) * 0.5 + rg * 0.5, clamp(u.y, 0.002, 0.998)); }
void main(){
  vec2 p = vUv * uScr; rg = step(uScr.x * 0.5, p.x);
  vec2 c = mix(uCL, uCR, rg); f = mix(uFL, uFR, rg);
  vec2 t = (p - c) / uPxT; float r2 = dot(t, t);
  vec2 q = t * (1.0 + uK.x * r2 + uK.y * r2 * r2);
  float rq = length(q), lim = ${MAX_T.toFixed(2)} * uVig, a = 1.0 - smoothstep(lim - 0.14, lim, rq);
  a *= step(f.x, q.x) * step(q.x, f.y) * step(f.z, q.y) * step(q.y, f.w);
  vec3 col = vec3(0.0);
  if (a > 0.0) {
    vec2 uv = at(q); col = texture2D(tD, uv).rgb; vec3 m = col;
    /* حدّة تحترم التباين: توضّح التفاصيل الناعمة وما تسوي هالة حول الأطراف */
    if (uSh > 0.0) { vec3 n = texture2D(tD, uv + vec2(0.0, uTx.y)).rgb, s = texture2D(tD, uv - vec2(0.0, uTx.y)).rgb, e = texture2D(tD, uv + vec2(uTx.x, 0.0)).rgb, w = texture2D(tD, uv - vec2(uTx.x, 0.0)).rgb; vec3 mn = min(col, min(min(n, s), min(e, w))), mx = max(col, max(max(n, s), max(e, w))); vec3 k = -sqrt(clamp(min(mn, 1.0 - mx) / max(mx, vec3(0.002)), 0.0, 1.0)) * uSh; m = clamp((col + (n + s + e + w) * k) / (1.0 + 4.0 * k), 0.0, 1.0); }
    /* عدسة البلاستيك تفرّق الألوان بالأطراف (حدود حمرا وزرقا): نعكسها لكل لون لحاله */
    if (uCA > 0.0) { float cr = texture2D(tD, at(q * (1.0 - uCA * (0.004 + 0.004 * r2)))).r, cb = texture2D(tD, at(q * (1.0 + uCA * 0.014))).b; m = vec3(clamp(cr + m.r - col.r, 0.0, 1.0), m.g, clamp(cb + m.b - col.b, 0.0, 1.0)); }
    col = m;
  }
  float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = mix(vec3(l), col, uGr.x); col = (col - 0.5) * uGr.y + 0.5; col *= uTint;
  col = max(col, vec3(0.0)) * a * uBr;
  float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
  gl_FragColor = vec4(col + n / 255.0 * a, 1.0);
}`;
export class Stereo {
  constructor(R, o = {}) {
    this.R = R; this.o = o; this.rt = null; this.q = o.q0 || 1; this.vig = 1;
    this.eL = new THREE.PerspectiveCamera(); this.eR = new THREE.PerspectiveCamera();
    this.ms = R.capabilities.isWebGL2 ? 4 : 0;
    this.mat = new THREE.ShaderMaterial({ vertexShader: LENS_V, fragmentShader: LENS_F, depthTest: false, depthWrite: false, toneMapped: false,
      uniforms: { tD: { value: null }, uScr: { value: new THREE.Vector2() }, uCL: { value: new THREE.Vector2() }, uCR: { value: new THREE.Vector2() }, uPxT: { value: 236 }, uK: { value: new THREE.Vector2() }, uFL: { value: new THREE.Vector4() }, uFR: { value: new THREE.Vector4() }, uVig: { value: 1 }, uBr: { value: 1 }, uGr: { value: new THREE.Vector2(1, 1) }, uTint: { value: new V3(1, 1, 1) }, uCA: { value: 0.7 }, uSh: { value: 0.1 }, uTx: { value: new THREE.Vector2() }, uRw: { value: new THREE.Matrix3() } } });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat); this.quad.frustumCulled = false;
    this.qs = new THREE.Scene(); this.qs.add(this.quad); this.qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this._r = new V3(); this._q = new THREE.Quaternion(); this._dq = new THREE.Quaternion(); this._m4 = new THREE.Matrix4(); this.fresh = false; this.half = false; this.calls = 0; this.tris = 0;
    /* سقف الدقة على قد ذاكرة الجوال: القوي ياخذ دقة شاشته الكاملة */
    const gb = navigator.deviceMemory || 4; this.cap = (o.cap || 3.0e6) * (gb >= 8 ? 1.75 : gb >= 6 ? 1.35 : 1);
  }
  /* تنقية العدسة: ca = تفرّق الألوان (٠ طافي)، sh = الحدّة */
  look(ca, sh) { const U = this.mat.uniforms; U.uCA.value = [0, 0.7, 1.3][ca] || 0; U.uSh.value = [0, 0.1, 0.17][sh] || 0; }
  /* كل الحسابات بنقاط الشاشة (CSS)، والنقطة لكل مم من مقاس الجوال */
  setup(P, w, h, near, far) {
    const pxmm = Math.hypot(screen.width, screen.height) / (P.inch * 25.4), pxT = pxmm * LENS_MM * P.zoom, sep = P.sep * pxmm;
    const k = P.fix ? LENS[P.lens] : [0, 0], D = (t) => clamp(t * (1 + k[0] * t * t + k[1] * t * t * t * t), -MAX_T, MAX_T);
    const cl = [w / 2 - sep / 2 + P.off, h / 2], cr = [w / 2 + sep / 2 + P.off, h / 2];
    const fr = (c, x0, x1) => [D((x0 - c[0]) / pxT), D((x1 - c[0]) / pxT), D((0 - c[1]) / pxT), D((h - c[1]) / pxT)];
    const fl = fr(cl, 0, w / 2), fR = fr(cr, w / 2, w), U = this.mat.uniforms;
    U.uScr.value.set(w, h); U.uCL.value.set(cl[0], cl[1]); U.uCR.value.set(cr[0], cr[1]); U.uPxT.value = pxT; U.uK.value.set(k[0], k[1]);
    U.uFL.value.set(fl[0], fl[1], fl[2], fl[3]); U.uFR.value.set(fR[0], fR[1], fR[2], fR[3]);
    this.f = [fl, fR]; this.near = 0; this.planes(near, far);
    this.rng = [Math.max(fl[1] - fl[0], fR[1] - fR[0]), Math.max(fl[3] - fl[2], fR[3] - fR[2])]; this.pxT = pxT;
  }
  planes(near, far) {
    if (this.near === near && this.far === far) return; this.near = near; this.far = far;
    [this.eL, this.eR].forEach((cam, i) => { const f = this.f[i]; cam.near = near; cam.far = far; cam.projectionMatrix.makePerspective(f[0] * near, f[1] * near, f[3] * near, f[2] * near, near, far); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); });
  }
  /* دقة الرسم: q = ١ يعني ٠٫٨ من كثافة الشاشة بنص العين، و١٫٢٥ يعني الكثافة الكاملة. وحد أقصى للعينين مع بعض */
  size() {
    const dev = Math.min(window.devicePixelRatio || 1, 3), d = this.pxT * dev * 0.8 * this.q; let ew = this.rng[0] * d, eh = this.rng[1] * d;
    const cap = this.cap, mx = Math.min(this.R.capabilities.maxTextureSize, 4096), k = Math.min(1, Math.sqrt(cap / (2 * ew * eh)), mx / (2 * ew), mx / eh); ew *= k; eh *= k;
    const W = Math.max(32, Math.round(ew / 4) * 4) * 2, H = Math.max(64, Math.round(eh / 4) * 4);
    if (this.rt && this.rt.width === W && this.rt.height === H) return;
    if (this.rt) this.rt.dispose();
    this.rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.UnsignedByteType, samples: this.ms, depthBuffer: true, generateMipmaps: false });
    this.rt.isXRRenderTarget = true; this.rt.texture.colorSpace = THREE.SRGBColorSpace; if (this.R.capabilities.isWebGL2) this.rt.texture.internalFormat = 'RGBA8';
    this.mat.uniforms.tD.value = this.rt.texture; this.mat.uniforms.uTx.value.set(1 / W, 1 / H); this.fresh = false;
  }
  /* العين الثانية تستخدم نفس الظلال ونفس أماكن الأشياء (محسوبة مرة وحدة) */
  render(scene, head, skip = false) {
    /* فريم بدون رسم المشهد: نلفّ آخر صورة على اتجاه راسك الجديد. الحركة تبقى ناعمة حتى لو المكان ثقيل */
    if (skip && this.fresh) { const U = this.mat.uniforms; U.uRw.value.setFromMatrix4(this._m4.makeRotationFromQuaternion(this._dq.copy(this._q).invert().multiply(head.quaternion))); U.uVig.value = this.vig; this.R.setRenderTarget(null); this.R.render(this.qs, this.qc); return; }
    this._q.copy(head.quaternion); this.mat.uniforms.uRw.value.identity(); this.fresh = true;
    const R = this.R, rt = this.rt, W = rt.width, H = rt.height, sm = R.shadowMap, su = sm.autoUpdate, mu = scene.matrixWorldAutoUpdate, ac = R.autoClear; let calls = 0, tris = 0;
    this._r.set(1, 0, 0).applyQuaternion(head.quaternion);
    try {
      R.autoClear = false;
      for (let i = 0; i < 2; i++) {
        const cam = i ? this.eR : this.eL;
        cam.position.copy(head.position).addScaledVector(this._r, (i ? 1 : -1) * IPD / 2); cam.quaternion.copy(head.quaternion); cam.layers.mask = head.layers.mask; cam.updateMatrixWorld(true);
        rt.viewport.set(i * W / 2, 0, W / 2, H); rt.scissor.set(i * W / 2, 0, W / 2, H); rt.scissorTest = true;
        R.setRenderTarget(rt); if (i === 0) { rt.scissorTest = false; R.setRenderTarget(rt); R.clear(); rt.scissorTest = true; R.setRenderTarget(rt); }
        if (i) { sm.autoUpdate = false; sm.needsUpdate = false; scene.matrixWorldAutoUpdate = false; }
        if (this.o.eye) this.o.eye(cam, i);
        R.render(scene, cam); calls += R.info.render.calls; tris += R.info.render.triangles;
      }
    } finally { sm.autoUpdate = su; scene.matrixWorldAutoUpdate = mu; R.autoClear = ac; rt.scissorTest = false; R.setRenderTarget(null); }
    this.mat.uniforms.uVig.value = this.vig; R.render(this.qs, this.qc); this.calls = calls + 1; this.tris = tris;
  }
  dispose() { if (this.rt) this.rt.dispose(); this.rt = null; this.mat.dispose(); this.quad.geometry.dispose(); }
}

/* ---------- الإيقاع: الدقة والنعومة على قد الجوال ----------
   ثقل؟ نصغّر الدقة شوي. ما كفى؟ نرسم المشهد كل فريمين ونلفّ الصورة مع راسك بينهم (العين تشوف نعومة كاملة).
   مرتاح؟ نرفع الدقة درجة درجة لين دقة الشاشة الكاملة، ولو رفعنا وثقل نتذكّر السقف وما نكررها */
export class Pace {
  constructor(st) { this.st = st; this.ft = []; this.t = 0; this.fps = 0; this.n = 0; this.reset(); }
  reset() { this.top = 1.25; this.ok = 0; this.up = 0; this.tried = 0; this.st.half = false; this.ft.length = 0; }
  mode(qm) { if (qm === this.qm) return; this.qm = qm; this.reset(); if (qm === 1) this.st.q = 1.25; else if (qm === 2) this.st.q = 0.7; else this.st.q = Math.min(1, this.st.o.q0 || 1); }
  /* يرجّع true إذا هذا الفريم «لفّ» بس */
  tick(dt, qm) {
    const st = this.st, F = this.ft; if (dt > 0) F.push(dt); if (F.length > 90) F.shift(); this.n++;
    if ((this.t += dt) > 2 && F.length > 50) {
      this.t = 0; let s = 0; for (const x of F) s += x; const a = (this.fps = F.length / s); this.up = Math.max(0, this.up - 1);
      if (a < 45) { this.ok = 0; if (this.up) this.top = Math.max(0.55, st.q * 0.9); if (!qm && st.q > (st.half ? 0.55 : 0.74)) st.q = Math.max(0.55, st.q * 0.88); else if (qm !== 1 && !st.half) { st.half = true; if (this.tried) this.tried = 9; } F.length = 0; }
      else if (a > 56) { this.ok++; if (!qm && !st.half && this.ok >= 2 && st.q < this.top - 0.01) { st.q = Math.min(this.top, st.q * 1.08); this.up = 3; this.ok = 0; } else if (st.half && this.ok > 14 && this.tried < 2) { st.half = false; this.tried++; this.ok = 0; F.length = 0; } }
      else this.ok = 0;
    }
    return st.half && (this.n & 1) === 1;
  }
}

/* ---------- لوحة عائمة (نص + أزرار) مرسومة على قماش ---------- */
const FONT = 'system-ui, "Segoe UI", Tahoma, sans-serif';
/* 🎮 خريطة أزرار اليد: رسمة يدك يسار، ووش يسوي كل زر يمين. pd = {on, ax, lt, rt}: الزر اللي تضغطه يضوي هو وسطره */
export const mapH = (l) => Math.max(372, l.length * 56) + 16;
export function drawMap(g, l, y0, h, pd) {
  const P = PAD(); if (!P) return; const on = (pd && pd.on) || [], w = 446, hh = w * 560 / 724, rh = 56, y1 = y0 + (h - 16 - l.length * rh) / 2;
  P.draw(g, 26, y0 + (h - 16 - hh) / 2, w, { on, ax: pd && pd.ax, lt: pd && pd.lt, rt: pd && pd.rt, use: P.keyUse(l) });
  l.forEach((it, i) => {
    const ks = String(it[0]).split(' '), y = y1 + i * rh, lit = ks.some((k) => (k === '✚' ? on[12] || on[13] || on[14] || on[15] : k !== 'L' && k !== 'R' && on[P.names.indexOf(k)])); let x = 994;
    if (lit) { g.fillStyle = 'rgba(249,115,22,.38)'; rr(g, 486, y + 2, 516, rh - 4, 18); g.fill(); }
    g.save(); g.direction = 'ltr'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const k of ks) { const st = k === 'L' || k === 'R', bw = k.length > 1 ? 66 : 46; x -= bw; g.fillStyle = '#23262b'; rr(g, x, y + 5, bw, 46, st || (k.length < 2 && !/[⧉☰]/.test(k)) ? 23 : 14); g.fill(); g.lineWidth = st ? 6 : 2; g.strokeStyle = st ? '#e4572e' : 'rgba(255,255,255,.32)'; g.stroke(); g.fillStyle = st ? '#fff' : '#fb7a3c'; g.font = `800 ${k.length > 1 ? 28 : 30}px ${FONT}`; g.fillText(k, x + bw / 2, y + 29); x -= 8; }
    g.restore(); g.save(); g.direction = 'rtl'; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; let f = 36; g.font = `700 ${f}px ${FONT}`; while (f > 24 && g.measureText(it[1]).width > x - 496) { f -= 2; g.font = `700 ${f}px ${FONT}`; } g.fillText(it[1], x - 6, y + 29); g.restore();
  });
}
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
const uiMat = (map, op = 1) => new THREE.MeshBasicMaterial({ map, transparent: true, opacity: op, depthTest: false, depthWrite: false, toneMapped: false, fog: false });
class Card {
  constructor(wM) {
    this.c = document.createElement('canvas'); this.c.width = 1024; this.c.height = 512; this.g = this.c.getContext('2d'); this.tex = this.mk();
    this.wM = wM; this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), uiMat(this.tex)); this.mesh.name = 'pvrCard';
    this.mesh.renderOrder = 1e6 + 20; this.mesh.frustumCulled = false; this.mesh.visible = false; this.btns = []; this.hov = -1; this.foc = false; this.k = 1; this.page = ''; this.spec = null;
  }
  mk() { const t = new THREE.CanvasTexture(this.c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
  /* spec: { title, sub, lines, foot, rows: [[{k, t, on, w}]] , grid } — w: عرض الزر بالنسبة لجيرانه، k فاضي: نص مو زر */
  draw(spec) {
    this.spec = spec || this.spec; const S = this.spec, g = this.g, W = 1024;
    const rows = S.rows || [], rh = 118, ln = S.lines || [], top0 = (S.title ? 118 : 30) + (S.sub ? 64 : 0) + (ln.length ? ln.length * 52 + 10 : 0), mh = S.map ? mapH(S.map) : 0, top = top0 + mh, H = Math.max(rows.length || S.title ? 200 : 120, top + rows.length * (rh + 16) + 26 + (S.foot ? 44 : 0));
    if (this.c.height !== H) { this.c.height = H; this.tex.dispose(); this.tex = this.mk(); this.mesh.material.map = this.tex; }
    g.clearRect(0, 0, W, H);
    g.fillStyle = 'rgba(14,16,27,.96)'; rr(g, 6, 6, W - 12, H - 12, 46); g.fill(); g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 4; g.stroke();
    if (S.grid) { g.save(); g.strokeStyle = 'rgba(148,197,255,.18)'; g.lineWidth = 2; for (let x = 64; x < W; x += 64) { g.beginPath(); g.moveTo(x, 12); g.lineTo(x, H - 12); g.stroke(); } for (let y = 64; y < H; y += 64) { g.beginPath(); g.moveTo(12, y); g.lineTo(W - 12, y); g.stroke(); } g.restore(); }
    g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff';
    const line = (t, y, fs, wt, col) => { g.fillStyle = col; let f = fs; g.font = `${wt} ${f}px ${FONT}`; while (f > 26 && g.measureText(t).width > W - 60) { f -= 2; g.font = `${wt} ${f}px ${FONT}`; } g.fillText(t, W / 2, y); };
    if (S.title) line(S.title, 68, 58, 800, '#fff');
    if (S.sub) line(S.sub, (S.title ? 118 : 30) + 26, 40, 500, 'rgba(226,232,240,.86)');
    ln.forEach((l, i) => line(l, (S.title ? 118 : 30) + (S.sub ? 64 : 0) + 30 + i * 52, 40, 500, 'rgba(253,242,248,.92)'));
    if (S.map) drawMap(g, S.map, top0, mh, S.pad);
    this.btns = [];
    rows.forEach((row, ri) => {
      const n = row.length, gap = 16, sw = row.reduce((a, b) => a + (b.w || 1), 0), uw = (W - 60 - gap * (n - 1)) / sw, y0 = top + ri * (rh + 16); let xr = W - 30;
      row.forEach((b) => {
        /* من اليمين لليسار. الزر اللي عليه التركيز بالأزرار يكبر شوي (مو لون بس) */
        const bw0 = uw * (b.w || 1), x0 = xr - bw0, j = this.btns.length, hv = j === this.hov, gr = hv && this.foc ? 7 : 0, x = x0 - gr, y = y0 - gr, bw = bw0 + gr * 2, bh = rh + gr * 2; xr = x0 - gap;
        g.fillStyle = !b.k ? 'rgba(255,255,255,0)' : hv ? 'rgba(125,211,252,.42)' : b.on ? 'rgba(250,204,21,.3)' : 'rgba(255,255,255,.1)'; rr(g, x, y, bw, bh, 30); g.fill();
        if (hv) { g.strokeStyle = this.foc ? '#fff' : 'rgba(186,230,253,.95)'; g.lineWidth = this.foc ? 8 : 5; g.stroke(); }
        g.fillStyle = '#fff'; let fs = b.t.length > 12 ? 34 : 42; g.font = `700 ${fs}px ${FONT}`; while (fs > 24 && g.measureText(b.t).width > bw0 - 22) { fs -= 2; g.font = `700 ${fs}px ${FONT}`; }
        g.fillText(b.t, x0 + bw0 / 2, y0 + rh / 2 + 2);
        this.btns.push({ x: x0 / W, y: y0 / H, w: bw0 / W, h: rh / H, k: b.k });
      });
    });
    if (S.foot) { g.font = `600 31px ${FONT}`; g.fillStyle = 'rgba(203,213,225,.9)'; g.fillText(S.foot, W / 2, H - 38); }
    this.aspect = H / W; this.mesh.scale.set(this.wM * this.k, this.wM * this.k * this.aspect, 1); this.tex.needsUpdate = true;
  }
  /* الزر اللي تحت النظر، أو أقرب زر إذا نظرك بين زرين (٢٨ نقطة). إلا لوحة التأكيد: لازم تطالع الزر نفسه */
  hit(uv) {
    const x = uv.x, y = 1 - uv.y, H = this.aspect; let best = -1, bd = this.id === 'conf' ? 0 : 28 / 1024;
    for (let i = 0; i < this.btns.length; i++) {
      const b = this.btns[i], dx = Math.max(b.x - x, 0, x - b.x - b.w), dy = Math.max(b.y - y, 0, y - b.y - b.h) * H, d = Math.hypot(dx, dy);
      if (d === 0) return i; if (b.k && d < bd) { bd = d; best = i; }
    }
    return best;
  }
  setHov(i, foc = false) { foc = i >= 0 && foc; if (i === this.hov && foc === this.foc) return; this.hov = i; this.foc = foc; this.draw(); }
  dispose() { this.tex.dispose(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.mesh.removeFromParent(); }
}
/* الأزرار السريعة: ☰ القائمة دايم تحت، وفوقها أزرار اللحظة. شفافة لين تطالعها */
class Dock {
  constructor() {
    this.c = document.createElement('canvas'); this.c.width = 384; this.c.height = 512; this.g = this.c.getContext('2d'); this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.SRGBColorSpace;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), uiMat(this.tex, 0.5)); this.mesh.scale.set(0.27, 0.36, 1); this.mesh.renderOrder = 1e6 + 10; this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.name = 'pvrDock';
    this.rows = []; this.sig = ''; this.hov = -1;
  }
  /* rows من تحت لفوق (القائمة تحت دايم بنفس المكان) */
  set(rows) { const q = rows.map((x) => x.k + x.t + (x.on ? 1 : 0)).join('|'); if (q === this.sig) return; this.sig = q; this.rows = rows; this.hov = -1; this.draw(); }
  draw() {
    const g = this.g, W = 384, H = 512; g.clearRect(0, 0, W, H); g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'middle';
    this.rows.forEach((b, i) => { const y = H - (i + 1) * 128 + 8, hv = i === this.hov; g.fillStyle = hv ? 'rgba(30,64,96,.98)' : b.on ? 'rgba(92,70,12,.95)' : 'rgba(14,16,27,.92)'; rr(g, 10, y, W - 20, 112, 54); g.fill(); g.strokeStyle = hv ? '#bae6fd' : 'rgba(255,255,255,.45)'; g.lineWidth = hv ? 8 : 4; g.stroke(); g.fillStyle = '#fff'; let f = 50; g.font = `800 ${f}px ${FONT}`; while (f > 28 && g.measureText(b.t).width > W - 60) { f -= 2; g.font = `800 ${f}px ${FONT}`; } g.fillText(b.t, W / 2, y + 58); });
    this.tex.needsUpdate = true;
  }
  hit(uv) { const i = Math.floor(uv.y * 4); return i < this.rows.length ? i : -1; }
  setHov(i) { if (i !== this.hov) { this.hov = i; this.draw(); } }
  dispose() { this.tex.dispose(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.mesh.removeFromParent(); }
}
/* كلمة صغيرة تحت نقطة النظر: وش يسوي زر ⏯ هاللحظة */
class Hint {
  constructor() {
    this.c = document.createElement('canvas'); this.c.width = 384; this.c.height = 80; this.g = this.c.getContext('2d'); this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.SRGBColorSpace;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), uiMat(this.tex, 0.9)); this.mesh.renderOrder = 1e6 + 8; this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.name = 'pvrHint'; this.t = '';
  }
  set(t) {
    if (t === this.t) return; this.t = t; if (!t) return; const g = this.g; g.clearRect(0, 0, 384, 80); g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'middle';
    let f = 38; g.font = `700 ${f}px ${FONT}`; while (f > 22 && g.measureText(t).width > 330) { f -= 2; g.font = `700 ${f}px ${FONT}`; } const w = Math.min(380, g.measureText(t).width + 44);
    g.fillStyle = 'rgba(10,12,22,.72)'; rr(g, 192 - w / 2, 8, w, 64, 32); g.fill(); g.fillStyle = '#fff'; g.fillText(t, 192, 42); this.tex.needsUpdate = true;
  }
  dispose() { this.tex.dispose(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.mesh.removeFromParent(); }
}
/* دائرة النظر: نقطة بالوسط، وحلقة تتعبّى وأنت مثبّت نظرك */
const RET_V = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const RET_F = `uniform float uP; uniform float uOn; varying vec2 vUv;
void main(){ vec2 d = vUv - 0.5; float r = length(d) * 2.0; float a = atan(d.x, d.y) / 6.2831853 + 0.5;
  float dt = 1.0 - smoothstep(0.16, 0.24, r); float ring = smoothstep(0.6, 0.68, r) * (1.0 - smoothstep(0.86, 0.94, r));
  float arc = ring * step(a, uP) * step(0.001, uP); float al = max(dt * 0.9, max(ring * 0.32 * uOn, arc));
  vec3 c = mix(vec3(1.0), vec3(0.49, 0.83, 0.99), step(0.001, uP) * step(0.5, ring)); gl_FragColor = vec4(c, al); }`;

const _up = new V3(0, 1, 0), _f = new V3(), _d = new V3(), _t = new V3(), _q0 = new THREE.Quaternion(), _q1 = new THREE.Quaternion();
const g0 = { k: '', d: 2.2 }, g1 = { k: '', d: 2 };

/* ---------- المتحكم ----------
   المضيف H (اللي عليه * لازم):
   renderer*, scene* (أو دالة)، near, far, cap (أقصى نقاط للعينين)، title، root (عنصر الصفحة)، canvas*
   heading()* اتجاه «قدّام» وقت التوسيط، pages {اسم: (core) => spec}*، act(k, core) → true إذا فهم الأمر
   rows(core) أزرار سريعة، look(o, dir, core) → {k, d, dw, id} وش تحت النظر بالعالم، fire(g, core) تثبيت النظر عليه
   press('sel'|'next'|'prev', g, core) أزرار السماعة برّا القوائم، hint(g, core) كلمة تحت النظر
   ext: لوحة ثانية عند المضيف {on(), hit(o, d), focus(i), step(dir), dir(dx, dy), press(), back(), at()}
   moving(core) → ٠..١ كم تتحرك (لستارة الراحة)، dim(core) → ٠..١ تعتيم، ac() صوت النقرات، say(t, ms) بديل للرسائل
   setRows(core) / sndRows(core) / ctlRows(core) صفوف زيادة بالإعدادات، padPlay/keysPlay: اليد والكيبورد للّعب برّا القوائم
   quiet(core) → العين مرتاحة، نخفي النقطة والأزرار السريعة، dk(core) → مكان ثابت للأزرار السريعة، eye(cam, i) قبل رسم كل عين
   padHit(رقم الزر, core) → true إذا اليد لها معنى هنا برّا القوائم، padKeys(core) أسطر خريطة الأزرار [[الأزرار، الوصف]]
   busyAudio() الصوت مشغول، ready(core) بعد العدّ، applied(P, core)، stopped(core) */
export class PhoneVR {
  static ok() { return typeof window !== 'undefined' && window.isSecureContext !== false && 'DeviceOrientationEvent' in window && ((navigator.maxTouchPoints || 0) > 0 || /[?&]vrtest/.test(location.search)) && Math.min(screen.width, screen.height) < 620; }
  constructor(H) { this.H = H; this.on = false; this.P = vrLoad(); this.hy = 0; this.hp = 0; this.yo = 0; this.stk = []; this.cur = ''; this.kf = null; this.mem = {}; this.sigN = 0; this.bl = { t: -1, y: 0, done: false }; this.cards = {}; this.q = new THREE.Quaternion(); }
  scn() { const s = this.H.scene; return typeof s === 'function' ? s() : s; }
  async start() {
    if (this.on || this._st) return this.on; this._st = true; const H = this.H, R = H.renderer; let ok = false;
    try {
      this.P = vrLoad(); this.head = new Head(); ok = await this.head.start().catch(() => false);
      if (!ok) { this.head.stop(); this.toast('النظارة تحتاج إذن حركة الجوال. اسمح له وجرّب مرة ثانية'); return false; }
      this.keysOn(); this.sh = inShell(); this._tv = false; this._rn = 0;
      /* جاي من «مدار»: الشاشة الكاملة وقفل العرض ماسكتهم الصفحة اللي برّا */
      if (!this.sh) try { const el = document.documentElement; if (el.requestFullscreen) { if (document.fullscreenElement !== el) await el.requestFullscreen({ navigationUI: 'hide' }); this._fs = true; } } catch (e) { /* بعض الأجهزة ترفض */ }
      if (!this.sh) await this.lockLand();
    } finally { this._st = false; }
    this.wake();
    this.onVis = () => { if (document.visibilityState !== 'visible' || !this.on) return; this.wake(); this.beat(); if (this.head.ok && performance.now() - this.head.at > 1500) this.head.revive(); }; document.addEventListener('visibilitychange', this.onVis);
    /* الشاشة الكاملة انقفلت لحالها: ما نطلّعه من النظارة. يطلع زر الخروج، وأول لمسة أو زر ترجّعها */
    this.onFs = () => { if (!this._fs || !this.on) return; const off = !document.fullscreenElement; document.body.classList.toggle('pvrNofs', off); if (off) this.say('الشاشة الكاملة انقفلت. المس الشاشة وترجع', 5000); }; document.addEventListener('fullscreenchange', this.onFs);
    this.onClk = (e) => { if (e.target && e.target.id === 'pvrX') return; this.refs(); if (e.type === 'pointerup') this.tapScreen(); }; addEventListener('pointerup', this.onClk, true);
    this.onKey = (e) => this.key(e); addEventListener('keydown', this.onKey, true);
    this.st = new Stereo(R, { cap: H.cap, q0: H.q0, eye: H.eye }); this.pace = new Pace(this.st); this.cam = new THREE.PerspectiveCamera(90, 1, H.near || 0.05, H.far || 200); this.hq = new THREE.Quaternion(); this.yq = new THREE.Quaternion();
    this.t = 0; this.cd = this.sh ? 0.5 : 3.2; this.dw = { k: '', t: 0, lock: '', n: 0, grace: 5, g0: true, gy: this.hy, gp: this.hp }; this.gz = g0; this._sw = 0; this._sh = 0; this.lensDirty = true; this.vg = 1; this.dk0 = 1;
    this.stk = []; this.cur = ''; this.kf = null; this.km = false; this.mem = {}; this.lrn = null; this.anc = 0; this._sg = null; this._hb = 0; this._ep = 0; this.tl = null; this.sy = null; this._low = false; this._kg = { k: 'btn', card: null, i: 0, key: '', d: 1, kf: 1 }; this._xg = { k: 'btn', ext: 1, i: 0, key: '', d: 1.6 }; this._pp = {}; this.bl.t = -1;
    if (navigator.getBattery && !this.bat) navigator.getBattery().then((b) => { this.bat = b; }).catch(() => {});
    this.ui(); css(); document.body.classList.add('pvrOn');
    if (!document.getElementById('pvrX')) { const b = document.createElement('button'); b.id = 'pvrX'; b.type = 'button'; b.textContent = '✕ اطلع من النظارة'; document.body.appendChild(b); const r = document.createElement('div'); r.id = 'pvrRot'; r.textContent = '↻ لف الجوال بالعرض وحطّه بالنظارة'; document.body.appendChild(r); }
    document.getElementById('pvrX').onclick = (e) => { e.stopPropagation(); this.stop(); };
    this.on = true; this.padAt = 0; this._vh = -1; this._mk = ''; { const Q = PAD(); if (Q) { Q.vr = true; if (Q.helpOn) Q.help(false); } } this.applyP(); if (!this.sh) this.show('hello', { title: 'حط الجوال بالنظارة', sub: 'الشاشة بالعرض', rows: [] }, 1.6, 0);
    return true;
  }
  stop() {
    if (!this.on) return; this.on = false; { const Q = PAD(); if (Q) { Q.vr = false; Q.quiet(); } }
    this.head.stop(); this.keysOff();
    try { if (this.wl) this.wl.release(); } catch (e) { /* */ } this.wl = null;
    document.removeEventListener('visibilitychange', this.onVis); document.removeEventListener('fullscreenchange', this.onFs); removeEventListener('pointerup', this.onClk, true); removeEventListener('keydown', this.onKey, true);
    if (!this._tv && !this.sh) { try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (e) { /* */ }
      if (this._fs && document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {}); } this._fs = false;
    this.lrn = null; this.kf = null; this.stk = []; this.cur = '';
    for (const c of Object.values(this.cards)) c.dispose(); this.cards = {};
    if (this.ret) { this.ret.removeFromParent(); this.ret.geometry.dispose(); this.ret.material.dispose(); this.ret = null; }
    if (this.dock) { this.dock.dispose(); this.dock = null; } if (this.hnt) { this.hnt.dispose(); this.hnt = null; }
    this.st.dispose(); this.st = null; document.body.classList.remove('pvrOn', 'pvrNofs'); for (const id of ['pvrX', 'pvrRot']) { const e = document.getElementById(id); if (e) e.classList.remove('on'); }
    if (this.H.stopped) this.H.stopped(this);
    if (this.sh && !this._tv) this.sh.close(); this.sh = null;
  }
  /* 🪐 نروح لمدار أو لنظام ثاني والنظارة على راسك: نغمّض، ونفتح هناك */
  travel(id = 'hub') {
    if (!this.on || this._tv) return; this._tv = true; this.shut(); this.tick('sel'); if (this.sh) { this.sh.go(id); return; }
    this.face(this.hy, () => { this.stop(); this._tv = false; travel(id); });
  }
  toast(t) { if (this.H.toast) this.H.toast(t); }
  wake() { try { if (navigator.wakeLock && !this.wl) navigator.wakeLock.request('screen').then((w) => { this.wl = w; w.addEventListener('release', () => { if (this.wl === w) this.wl = null; }); }).catch(() => {}); } catch (e) { /* */ } }
  /* قفل العرض: من الصفحة نفسها، ولو كنا داخل إطار البوابة نجرّب من الصفحة الأم (نفس الموقع) */
  async lockLand() { for (const w of [window, window.top]) { try { const o = w.screen && w.screen.orientation; if (o && o.lock) { await o.lock('landscape'); return; } } catch (e) { /* */ } if (window.top === window) return; } }
  /* نرجّع الشاشة الكاملة (المتصفح ما يسمح إلا من لمسة أو زر) */
  refs() {
    if (this.sh) { this.sh.refs(); return; } if (!this.on || !this._fs || document.fullscreenElement || this._fsP) return; const el = document.documentElement; if (!el.requestFullscreen) return;
    this._fsP = true; el.requestFullscreen({ navigationUI: 'hide' }).then(() => this.lockLand()).catch(() => {}).then(() => { this._fsP = false; });
  }
  /* نبضة كل ثانية: أزرار السماعة لنا، والشاشة ما تنام، وحساس الراس حي */
  beat() {
    const a = this.au, vis = document.visibilityState === 'visible';
    if (a && a.paused && vis && !(this.H.busyAudio && this.H.busyAudio())) { a.play().catch(() => {}); try { if (navigator.mediaSession) navigator.mediaSession.playbackState = 'playing'; } catch (e) { /* */ } }
    if (vis && (this._mT = (this._mT || 0) + 1) % 5 === 0) this.msOn(); /* لو جزء ثاني بالصفحة أخذ الأزرار نرجّعها */
    if (!this.wl && vis && (this._wT = (this._wT || 0) + 1) % 8 === 0) this.wake();
    if (this.head.ok && vis && performance.now() - this.head.at > 4000) this.head.revive();
    const b = this.bat; if (b && !b.charging && b.level <= 0.15 && !this._low && this.cd <= 0) { this._low = true; this.say('🔋 بطارية الجوال ' + pct(b.level) + '، اشحنه قريب', 4500); }
  }
  /* الإعدادات اللي تتطبق على طول */
  applyP() { const P = this.P; if (this.st) { this.pace.mode(P.qm); this.st.look(P.ca, P.sh); } if (this.H.applied) this.H.applied(P, this); }
  save() { vrSave(this.P); }
  /* نقرة ناعمة وقصيرة مع كل زر (تعرف إن ضغطتك وصلت) */
  tick(k) {
    if (this.padOn()) { const Q = PAD(); if (Q && k !== 'nav') Q.rumble(k === 'no' ? 0.5 : 0.12, k === 'no' ? 0.2 : 0.4, k === 'no' ? 120 : 45); else if (Q) Q.rumble(0, 0.22, 22); }
    if (!this.P.snd) return; const ac = this.H.ac ? this.H.ac() : null; if (!ac || ac.state !== 'running') return;
    const S = k === 'sel' ? [620, 880, 0.08, 0.05] : k === 'back' ? [560, 390, 0.09, 0.045] : k === 'no' ? [240, 200, 0.1, 0.04] : [760, 800, 0.035, 0.028], t = ac.currentTime;
    try { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(S[0], t); o.frequency.exponentialRampToValueAtTime(S[1], t + S[2]); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(S[3], t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + S[2]); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + S[2] + 0.02); } catch (e) { /* */ }
  }

  /* ===== أزرار النظارة (سماعة بلوتوث): نحجز «المشغّل» بصوت صامت، ونقرأ تشغيل/التالي/السابق ===== */
  keysOn() { const a = this.au = new Audio(); a.loop = true; a.src = URL.createObjectURL(silentWav(6)); a.setAttribute('playsinline', ''); a.play().catch(() => {}); this.msOn(); }
  msOn() {
    const ms = navigator.mediaSession, a = this.au; if (!ms || !a) return;
    try { if (!this._md) this._md = new window.MediaMetadata({ title: '🥽 ' + (this.H.title || 'النظارة'), artist: '⏯ اختيار · ⏭ التالي · ⏮ رجوع' }); ms.metadata = this._md; } catch (e) { /* */ }
    if (!this._mh) this._mh = MS_ACT.map(([act, raw]) => [act, () => { this.sig(raw, 'ms'); const u = this.au; if (u && u.paused) u.play().catch(() => {}); try { ms.playbackState = 'playing'; } catch (e) { /* */ } }]);
    for (const [act, f] of this._mh) { try { ms.setActionHandler(act, f); } catch (e) { /* */ } }
    try { ms.playbackState = 'playing'; } catch (e) { /* */ }
  }
  keysOff() {
    const ms = navigator.mediaSession; if (ms) for (const [act] of MS_ACT) { try { ms.setActionHandler(act, null); } catch (e) { /* */ } }
    if (this.au) { const u = this.au.src; this.au.pause(); this.au.removeAttribute('src'); this.au.load(); URL.revokeObjectURL(u); this.au = null; }
  }
  /* لوحة المفاتيح / ريموت بلوتوث يرسل أزرار */
  key(e) {
    const k = String(e.key || ''), wz = this.lrn && this.lrn.step < 3, ar = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k], T = this.top();
    const raw = KEY_MS[k] || 'key:' + (k === ' ' || k === 'Spacebar' ? 'Space' : k.length === 1 ? e.code : k), eat = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (!RAW_OK.test(raw) || /^key:(Control|Shift|Alt|Meta|Tab|CapsLock|Unidentified|Dead|Process|F\d+|Audio|Volume)/.test(raw)) return;
    /* برّا القوائم والكيبورد للّعب: ناخذ أزرار السماعة واللي علّمته بس */
    if (!T && !wz && this.H.keysPlay && !raw.startsWith('ms:') && !this.mapped(raw) && raw !== 'key:Enter') return;
    if (ar && T && !wz && !this.mapped(raw)) { eat(); const n = performance.now(); if (e.repeat && n - (this._arT || 0) < 130) return; this._arT = n; this.sigN++; this.nav2(ar[0], ar[1]); return; }
    if (!wz && !this.mean(raw)) { if (e.code === 'KeyR' && !this.H.keysPlay) this.center(); return; }
    eat(); if (!e.repeat) this.sig(raw, 'key');
  }
  /* يد تحكم أو ريموت بلوتوث يطلع كيد تحكم. برّا القوائم اليد للّعبة نفسها (padPlay) */
  padOn() { return !!this.pad && !!this.padAt && performance.now() - this.padAt < 60000; }
  padTick(dt) {
    let gp = null; if (navigator.getGamepads) for (const g of navigator.getGamepads()) if (g && g.connected !== false) { gp = g; break; }
    this.pad = !!gp; if (!gp) { this._pp = {}; this._vh = -1; if (this.mapOn) this.up(); return; }
    const T = this.top(), wz = this.lrn && this.lrn.step < 3, pp = this._pp, Q = PAD(), ax = gp.axes, bs = gp.buttons; let used = false;
    const first = !this.padAt; for (let i = 0; i < 4; i++) if (Math.abs(ax[i] || 0) > 0.3) used = true;
    for (let n = 0; n < Math.min(20, bs.length); n++) {
      const v = !!(bs[n] && bs[n].pressed), was = pp[n]; pp[n] = v; if (v) used = true; if (!v || was === true || was === undefined) continue; /* زر مضغوط من قبل ما ندخل ما ينحسب */ if (this.cd <= 0) this.padAt = performance.now();
      const d = { 12: [0, -1], 13: [0, 1], 14: [-1, 0], 15: [1, 0] }[n], raw = 'pad:' + n;
      if (wz || this.mapped(raw)) { this.sig(raw, 'pad'); continue; }
      if (n === 8) { this._vh = 0; continue; }
      if (this.cd > 0) { if (n === 0) this.cd = 0.0001; continue; } if (!this.on) return;
      if (T === 'map') { if (n === 0 || n === 1 || n === 9) { this.sigN++; this.tick('back'); this.up(); this.mute(); } continue; }
      if (!T) { if (this.H.padPlay || (this.H.padHit && this.H.padHit(n, this))) { this.sigN++; continue; } if (!d) this.sig(raw, 'pad'); continue; }
      /* داخل القوائم: B يرجّعك خطوة على طول، وLB/RB الزر السابق والتالي */
      if (d) { this.sigN++; this.nav2(d[0], d[1]); } else if (n === 1) { this.sigN++; this.refs(); this.tick('back'); if (T === 'ext') this.H.ext.back(); else { if (this.cur === 'conf') this.cf = null; this.up(); } } else if (n === 4 || n === 5) { this.sigN++; this.nav(n === 5 ? 1 : -1); } else this.sig(raw, 'pad');
      if (!d) this.mute(); if (!this.on) return;
    }
    if (used) { if (first && Q && this.cd <= 0) this.once('pad', '🎮 يدك شغّالة. زر ⧉ يطلّع لك وش يسوي كل زر', 6500); if (this.cd <= 0 || this.padAt) this.padAt = performance.now(); }
    /* ⧉: ضغطة = خريطة الأزرار قدّام عينك، ومطوّل = وسّط النظر */
    if (this._vh >= 0) { if (pp[8]) { this._vh += dt; if (this._vh > 0.6) { this._vh = -1; this.sigN++; if (this.mapOn) this.up(); this.tick('sel'); this.center(); this._rp = true; this.say('🎯 صار هذا قدّام', 1800); } } else { this._vh = -1; if (this.cd <= 0) { this.sigN++; this.tick('sel'); this.mapGo(); } } }
    if (T === 'map') { this.mapLit(gp); return; }
    if (T && !wz) {
      const x = ax[0] || 0, y = ax[1] || 0, on = Math.max(Math.abs(x), Math.abs(y)) > 0.5;
      if (on && (this._stT = (this._stT || 0) - dt) <= 0) { const h = Math.abs(x) > Math.abs(y); this.sigN++; this.nav2(h ? Math.sign(x) : 0, h ? 0 : Math.sign(y)); this._stT = this._stH ? 0.14 : 0.38; this._stH = true; }
      if (!on) { this._stH = false; this._stT = 0; }
    }
  }
  /* الضغطة اللي سوّت شي بالقائمة ما توصل للعبة لين تترك الزر */
  mute() { const Q = PAD(); if (Q) Q.quiet(); }
  get mapOn() { return this.top() === 'map'; }
  mapGo() { if (!PAD()) return; if (this.mapOn) { this.up(); return; } this._inM = !!this.top(); this.kf = this.kf || null; this.mute(); this.km = true; this.go('map'); }
  mapKeys() { const l = this._inM || !this.H.padKeys ? MAP_MENU : this.H.padKeys(this) || MAP_MENU; return [...l, ...MAP_END].slice(0, 13); }
  pMap() { this._mk = ''; this.show('map', { title: this._inM ? '🎮 يدك داخل القوائم' : '🎮 وش يسوي كل زر؟', map: this.mapKeys(), pad: { on: [], ax: [0, 0, 0, 0], lt: 0, rt: 0 }, rows: [[{ k: 'back', t: '✓ فهمت (A أو B)' }]] }, 1.5, 0.05); }
  /* وأنت فاتح الخريطة: اضغط أي زر يضوي لك مكانه وسطره */
  mapLit(gp) {
    const c = this.cards.map; if (!c || !c.spec || !c.spec.pad) return; const D = c.spec.pad, q = (v) => Math.round((v || 0) * 3) / 3; let k = '';
    for (let i = 0; i < 17; i++) { D.on[i] = !!(gp.buttons[i] && gp.buttons[i].pressed); k += D.on[i] ? 1 : 0; } for (let i = 0; i < 4; i++) { D.ax[i] = q(gp.axes[i]); k += D.ax[i].toFixed(1); } D.lt = q(gp.buttons[6] && gp.buttons[6].value); D.rt = q(gp.buttons[7] && gp.buttons[7].value); k += D.lt + ',' + D.rt;
    if (k !== this._mk) { const was = this._mk; this._mk = k; if (was) c.draw(); }
  }
  mapped(raw) { const M = this.lrn ? this.lrn.got : this.P.map; if (M) for (const k of MEAN) if (M[k] === raw) return k; return ''; }
  /* معنى الزر: اللي علّمته أنت أول، وبعدين المعنى العادي */
  mean(raw) { return this.mapped(raw) || RAW_DEF[raw] || ''; }
  /* كل الأزرار تمر من هنا. ضغطة وحدة ممكن توصل من طريقين أو ترتد: نحسبها مرة */
  sig(raw, src) {
    if (!this.on) return; const n = performance.now(), p = this._sg, m = this.mean(raw);
    if (p && ((p.src !== src && n - p.t < 260 && p.m === m) || (p.src === src && p.raw === raw && n - p.t < 90))) return;
    const wz = this.lrn && this.lrn.step < 3; if (!m && !wz) return;
    this._sg = { raw, src, m, t: n }; this.sigN++;
    if (wz) this.learnSig(raw); else this.btn(m);
    if (this.on && this.cur === 'ctl' && this.top() === 'set') this.page('ctl');
  }
  /* لمس الشاشة: يطلع زر الخروج ٤ ثواني. وبعض النظارات لها ذراع يلمس الشاشة: إذا علّمته يصير زر */
  tapScreen() {
    if (!this.on) return; const x = document.getElementById('pvrX'); if (x) { x.classList.add('on'); clearTimeout(this._xT); this._xT = setTimeout(() => x.classList.remove('on'), 4000); }
    if (this.mapped('tap') || (this.lrn && this.lrn.step < 3)) this.sig('tap', 'tap');
  }

  /* ===== الواجهة داخل المكان ===== */
  ui() {
    const S = this.scn(); this.cards = {};
    this.ret = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ vertexShader: RET_V, fragmentShader: RET_F, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { uP: { value: 0 }, uOn: { value: 0 } } }));
    this.ret.renderOrder = 1e6 + 40; this.ret.frustumCulled = false; this.ret.name = 'pvrRet'; S.add(this.ret);
    this.dock = new Dock(); S.add(this.dock.mesh); this.hnt = new Hint(); S.add(this.hnt.mesh); this.da = { y: this.hy, p: 0, t: 0 };
    this.ray = new THREE.Raycaster();
  }
  /* المشهد تغيّر (عالم جديد): نرجّع لوحاتنا له */
  adopt() { const S = this.scn(); for (const m of [this.ret, this.dock.mesh, this.hnt.mesh]) if (m.parent !== S) S.add(m); for (const id in this.cards) if (this.cards[id].mesh.parent !== S) S.add(this.cards[id].mesh); }
  card(id) { let c = this.cards[id]; if (!c) { c = this.cards[id] = new Card(id === 'say' ? 1.0 : id === 'calib' ? 1.4 : 1.2); c.id = id; this.scn().add(c.mesh); } return c; }
  /* تطلع اللوحة قدامك على بعد d، ومنخفضة شوي (down بالراديان). نفس الصفحة مرة ثانية = تحديث بمكانها */
  show(id, spec, d = 1.35, down = 0.12, life = 0) {
    const c = this.card(id), ui = UI.includes(id), again = ui && c.mesh.visible && c.page === this.cur, fixed = id === 'hello' || id === 'calib', dr = Math.max(0.85, d * (fixed ? 1 : FAR[this.P.far]));
    if (ui && !again) { for (const x of UI) if (x !== id && this.cards[x]) this.cards[x].mesh.visible = false; if (id !== 'learn') this.lrn = null; }
    c.k = (dr / d) * (fixed ? 1 : this.P.sz); c.page = this.cur; if (!again) { c.hov = -1; c.foc = false; } else if (c.hov >= spec.rows.reduce((a, x) => a + x.length, 0)) c.hov = -1;
    c.draw(spec); c.mesh.visible = true; c.life = life;
    if (again) { if (this.kf) this.focus(this.near(c, this.kf.i)); return c; }
    if (ui) {
      /* لوحة جديدة: الزر اللي صادف تحت نظرك ما يشتغل لين تشيل نظرك عنه. ولو تتنقل بالأزرار يبدأ التركيز من أول زر */
      this.dw.grace = 0.12; this.dw.g0 = false; this.dw.gy = this.hy; this.dw.gp = this.hp; this.dw.gl = ''; if (!this.stk.length && !this._bk) this.anc = this.hy;
      const km = this.km, bk = this._bk || this.cur === 'conf'; this.km = false; this._bk = false; this.kf = null;
      this.place(c, dr, down); if (km) this.focus(this.near(c, bk ? this.mem[this.cur] || 0 : 0)); return c;
    }
    this.place(c, dr, down); return c;
  }
  near(c, i) { for (let d = 0; d < c.btns.length; d++) for (const j of [i + d, i - d]) if (c.btns[j] && c.btns[j].k) return j; return 0; }
  /* الرسائل باتجاه وجهك، والقوائم تبقى بنفس الاتجاه اللي انفتحت فيه */
  place(c, d, down) {
    const p = this.cam.position, y = UI.includes(c.id) ? this.anc : this.hy, a = c.follow ? clamp(this.hp - down, -0.9, 0.5) : -down;
    c.off = c.off || new V3(); c.off.set(Math.sin(y) * Math.cos(a) * d, Math.sin(a) * d, Math.cos(y) * Math.cos(a) * d); c.mesh.position.copy(p).add(c.off); c.mesh.lookAt(p); c.d = d; c.down = down; c.at = c.at || new V3(); c.at.copy(p);
  }
  hide(id) { const c = this.cards[id]; if (!c) return; if (c.mesh.visible && UI.includes(id)) { this.kf = null; if (id === 'learn') this.lrn = null; } c.mesh.visible = false; c.hov = -1; c.foc = false; }
  /* وش القائمة المفتوحة: لوحة من لوحاتنا، أو لوحة المضيف (ext) */
  top() { for (const id of UI) if (this.cards[id] && this.cards[id].mesh.visible) return id; return this.H.ext && this.H.ext.on() ? 'ext' : ''; }
  say(t, ms = 3200) { if (!this.on || !this.cam) return; if (this.H.say && this.cd <= 0) { this.H.say(String(t), ms); return; } const c = this.card('say'); c.follow = true; this.show('say', { sub: String(t).slice(0, 70), rows: [] }, 1.5, 0.42, ms / 1000); }
  /* نصيحة تطلع مرة وحدة بس بهالجوال */
  once(id, t, ms = 5200) { if (this.P.tips.includes(id)) return false; this.P.tips.push(id); this.save(); this.say(t, ms); return true; }
  /* ===== الصفحات: كل صفحة تعرف مين فتحها، ورجوع يرجّعك لها وعلى نفس الزر ===== */
  go(n) { if (this.kf) this.mem[this.cur] = this.kf.i; else delete this.mem[this.cur]; if (this.cur && this.top() && this.top() !== 'ext') this.stk.push(this.cur); this.page(n); }
  page(n) {
    this.cur = n; const own = { calib: 'pCalib', set: 'pSet', snd: 'pSnd', pic: 'pPic', ctl: 'pCtl', learn: 'pLearn', conf: 'pConf', map: 'pMap' }[n];
    if (own) { this[own](); return; } const f = this.H.pages[n]; if (!f) return; const s = f(this); if (s) this.show(n === 'menu' ? 'menu' : 'set', { foot: this.foot(), ...s }, s.d || 1.3, s.down || 0.14);
  }
  up() { const T = this.top(), n = this.stk.pop(); if (!T || T === 'ext') return; if (this.kf) this.km = true; const km = this.km; this.hide(T); if (n) { this.km = km; this._bk = true; this.page(n); } else { this.cur = ''; this.km = false; if (this.H.closed) this.H.closed(this); } }
  shut() { this.stk = []; const T = this.top(); if (T && T !== 'ext') this.hide(T); this.cur = ''; this.km = false; if (T && T !== 'ext' && this.H.closed) this.H.closed(this); }
  menu() { if (this.H.openMenu) { this.H.openMenu(this); return; } this.stk = []; this.mem = {}; this.page('menu'); }
  foot() { return this.padOn() ? '✚ تنقّل    A اختيار    B رجوع    ⧉ الأزرار' : '⏯ اختيار    ⏭ التالي    ⏮ رجوع'; }
  clock() { let t = ''; try { t = new Date().toLocaleTimeString('ar-SA-u-nu-arab', { hour: 'numeric', minute: '2-digit' }); } catch (e) { /* */ } const b = this.bat; return t + (b && Number.isFinite(b.level) ? '   🔋 ' + pct(b.level) : ''); }
  adj(k, t) { return [{ k: k + '+', t: '＋' }, { k: '', t, w: 1.7 }, { k: k + '-', t: '－' }]; }
  tg(k, t, on) { return { k, t: t + (on ? ': شغّال' : ': طافي'), on }; }
  bk() { return [{ k: 'back', t: '↩︎ رجوع' }]; }
  sset(title, rows, sub) { this.show('set', { title, sub, rows, foot: this.foot() }, 1.3, 0.14); }
  pSet() { const H = this.H; this.sset('⚙️ إعدادات النظارة', [...(H.setRows ? H.setRows(this) : []), [{ k: 'go:snd', t: '🔊 الصوت' }, { k: 'go:pic', t: '🌈 الصورة' }, { k: 'go:ctl', t: '🎮 التحكم' }], [{ k: 'go:calib', t: '👓 العدسة' }, { k: 'center', t: '🎯 وسّط النظرة' }], [{ k: 'go:rst', t: '↺ رجّع الأصل' }, ...this.bk()]], this.clock()); }
  pSnd() { const P = this.P, H = this.H; this.sset('🔊 الصوت', [...(H.sndRows ? H.sndRows(this) : []), [this.tg('tg:snd', 'صوت الأزرار', !!P.snd), ...this.bk()]]); }
  pPic() {
    const P = this.P;
    this.sset('🌈 الصورة', [
      this.adj('br', 'السطوع ' + pct(P.br)), this.adj('sz', 'حجم القوائم ' + pct(P.sz)),
      [{ k: 'cy:qm', t: 'الوضوح: ' + QM_NM[P.qm] }, { k: 'cy:far', t: 'القوائم: ' + FAR_NM[P.far] }],
      [{ k: 'cy:ca', t: 'تنقية ألوان العدسة: ' + VG_NM[P.ca] }, { k: 'cy:sh', t: 'الحدّة: ' + VG_NM[P.sh] }],
      [...(this.H.moving ? [{ k: 'cy:vg', t: 'راحة المشي: ' + VG_NM[P.vg] }] : []), { k: 'go:calib', t: '👓 العدسة' }], this.bk()]);
  }
  pCtl() {
    const P = this.P;
    this.sset('🎮 التحكم', [...(this.H.ctlRows ? this.H.ctlRows(this) : []),
      [this.tg('tg:dwell', 'الاختيار بالنظر', !!P.dwell), { k: 'cy:dw', t: 'مدة النظر: ' + AR(P.dw) + ' ث' }],
      ...(this.pad && PAD() ? [[{ k: 'go:map', t: '🎮 وش يسوي كل زر بيدك' }]] : []),
      [{ k: 'learn', t: '🎧 علّم أزرار النظارة' }, { k: 'cy:dk', t: '☰ الأزرار السريعة: ' + DK_NM[P.dk] }], this.bk()], this._sg ? 'آخر زر وصل: ' + rawNm(this._sg.raw) : 'ما وصل أي زر من السماعة للحين');
  }
  pCalib() {
    const P = this.P;
    this.show('calib', { title: '👓 ضبط العدسة', sub: 'الخطوط لازم تكون مستقيمة وصورة وحدة واضحة', grid: true, rows: [
      this.adj('in', 'الجوال ' + AR(String(+P.inch.toFixed(2))) + ' إنش'), this.adj('sp', 'بين العدسات ' + AR(P.sep) + ' مم'), this.adj('zm', 'الحجم ' + pct(P.zoom)),
      [{ k: 'ln0', t: 'خفيف', on: P.lens === 0 }, { k: 'ln1', t: 'وسط', on: P.lens === 1 }, { k: 'ln2', t: 'قوي', on: P.lens === 2 }, { k: 'fix', t: P.fix ? 'التصحيح: شغّال' : 'التصحيح: طافي' }],
      [{ k: 'reset', t: '↺ الأصل' }, { k: 'back', t: '✓ تم' }],
    ] }, 1.45, 0.05);
  }
  /* سؤال تأكيد قبل شي ما ينرجع بسهولة */
  sure(title, sub, yes, fn) { this.cf = { title, sub, yes, fn }; this.mem.conf = 1; this._cfT = performance.now(); this.go('conf'); }
  pConf() { const c = this.cf; if (!c) return; this.show('conf', { title: c.title, sub: c.sub, rows: [[{ k: 'cfY', t: c.yes }, { k: 'back', t: 'لا، كمّل' }]] }, 1.3, 0.12); }
  /* ===== «علّم أزرار النظارة»: نطلب منك كل زر، ونحفظ اللي وصل فعلاً من سماعتك ===== */
  pLearn() {
    const w = this.lrn || (this.lrn = { step: 0, t: 15, got: {}, msg: '' }), N = [['الاختيار', '⏯'], ['التالي', '⏭'], ['الرجوع', '⏮']][w.step];
    if (N) { this.km = false; this.kf = null; this.show('learn', { title: AR(w.step + 1) + ' من ٣: اضغط زر ' + N[0], lines: ['عادةً ' + N[1] + ' بالسماعة اللي بالنظارة', w.msg || 'أنتظر الزر… ' + AR(Math.max(0, Math.ceil(w.t))), '', ''], rows: [[{ k: 'wz:skip', t: 'ما عندي، تخطّى' }, { k: 'back', t: 'إلغاء' }]] }, 1.3, 0.12); return; }
    const any = MEAN.some((k) => w.got[k]);
    this.show('learn', { title: any ? '✓ هذي أزرارك' : 'ما وصلني أي زر', lines: any ? ['اختيار', 'التالي', 'رجوع'].map((t, i) => t + ' ← ' + (w.got[MEAN[i]] ? rawNm(w.got[MEAN[i]]) : 'ما وصل')) : ['تأكد إن بلوتوث النظارة موصول بالجوال', 'وجرّب مرة ثانية. النظر يشتغل دايماً'], rows: [[...(any ? [{ k: 'wz:save', t: '✓ احفظ' }] : []), { k: 'wz:again', t: '↺ من جديد' }, { k: 'back', t: 'إلغاء' }]] }, 1.3, 0.12);
    if (any && w.keys && !this.kf) this.focus(0);
  }
  learnSig(raw) {
    const w = this.lrn; if (!w || w.step > 2) return;
    if (MEAN.some((k) => w.got[k] === raw)) { this.tick('no'); w.msg = rawNm(raw) + ' اخترته قبل، اضغط زر ثاني'; w.mt = 2.5; w.t = Math.max(w.t, 8); this.pLearn(); return; }
    w.got[MEAN[w.step]] = raw; w.keys = true; this.tick('sel'); this.wzNext();
  }
  wzNext() { const w = this.lrn; w.step++; w.t = 15; w.msg = ''; this.cards.learn.page = ''; this.pLearn(); }

  /* أمر من زر لوحة أو زر النظارة. chg: نغيّر الإعداد ونحفظه ونحدّث نفس الصفحة بمكانها */
  chg(f, lens) { f(); this.save(); if (lens) this.lensDirty = true; this.applyP(); if (this.cur && this.top() && this.top() !== 'ext') this.page(this.cur); }
  act(k) {
    const P = this.P; if (!k || k === 'noop' || !this.on) return;
    if (this.H.act && this.H.act(k, this)) return;
    if (k === 'back') return this.up();
    if (k === 'close') return this.shut();
    if (k === 'menu') return this.menu();
    if (k === 'exit') return this.sure('🚪 تطلع من النظارة؟', 'ترجع للشاشة العادية', 'إيه، اطلع', () => this.stop());
    if (k === 'cfY') { const c = this.cf; if (performance.now() - (this._cfT || 0) < 800) return; this.cf = null; if (c) c.fn(); return; }
    if (k === 'hub') return this.travel('hub');
    if (k === 'center') { this.shut(); this.center(); this.say('🎯 صار هذا قدّام', 2000); return; }
    if (k === 'learn') { this.lrn = null; return this.go('learn'); }
    if (k === 'go:rst') return this.sure('↺ ترجّع الإعدادات للأصل؟', 'ضبط العدسة يبقى مثل ما هو', 'إيه، رجّعها', () => { Object.assign(P, prefs({}), { map: null }); this.save(); this.applyP(); this.up(); this.say('↺ رجعت الإعدادات للأصل', 2200); });
    if (k === 'go:map') this._inM = false; if (k.startsWith('go:')) return this.go(k.slice(3));
    if (k.startsWith('wz:')) { if (k === 'wz:skip') return this.wzNext(); if (k === 'wz:again') { this.lrn = null; this.cards.learn.page = ''; this.kf = null; return this.pLearn(); } P.map = cleanMap(this.lrn && this.lrn.got); this.save(); this.up(); this.say('✓ انحفظت أزرار نظارتك', 2400); return; }
    if (k === 'tg:snd') return this.chg(() => { P.snd = P.snd ? 0 : 1; });
    if (k === 'br+' || k === 'br-') return this.chg(() => { P.br = step(P.br, k === 'br+' ? 0.1 : -0.1, 0.6, 1.6); });
    if (k === 'sz+' || k === 'sz-') return this.chg(() => { P.sz = step(P.sz, k === 'sz+' ? 0.05 : -0.05, 0.8, 1.3); });
    if (k === 'cy:qm') return this.chg(() => { P.qm = (P.qm + 1) % 3; });
    if (k === 'cy:ca' || k === 'cy:sh') return this.chg(() => { const f = k.slice(3); P[f] = (P[f] + 1) % 3; });
    if (k === 'cy:far') return this.chg(() => { P.far = (P.far + 1) % 3; this.cards.set.page = ''; this._bk = true; if (this.kf) { this.mem[this.cur] = this.kf.i; this.km = true; } });
    if (k === 'cy:vg') return this.chg(() => { P.vg = (P.vg + 1) % 3; });
    if (k === 'cy:dk') return this.chg(() => { P.dk = (P.dk + 1) % 3; });
    if (k === 'cy:dw') return this.chg(() => { P.dw = next(DWS, P.dw); });
    if (k === 'tg:dwell') {
      /* ما نطفي النظر إلا لو وصلنا زر من السماعة فعلاً، عشان ما تنحبس بدون طريقة اختيار */
      if (P.dwell && !this.sigN) { this.tick('no'); this.say('ما وصلني أي زر من سماعتك للحين، فخلّيت النظر شغّال', 4200); return; }
      return this.chg(() => { P.dwell = P.dwell ? 0 : 1; });
    }
    if (k === 'in+' || k === 'in-') return this.chg(() => { P.inch = step(P.inch, k === 'in+' ? 0.05 : -0.05, 4.5, 7.6); }, 1);
    if (k === 'sp+' || k === 'sp-') return this.chg(() => { P.sep = clamp(P.sep + (k === 'sp+' ? 1 : -1), 54, 74); }, 1);
    if (k === 'zm+' || k === 'zm-') return this.chg(() => { P.zoom = step(P.zoom, k === 'zm+' ? 0.03 : -0.03, 0.8, 1.25); }, 1);
    if (/^ln[012]$/.test(k)) return this.chg(() => { P.lens = +k[2]; }, 1);
    if (k === 'fix') return this.chg(() => { P.fix = P.fix ? 0 : 1; }, 1);
    if (k === 'reset') return this.chg(() => { Object.assign(P, { inch: guessInch(), sep: 63, lens: 1, off: 0, zoom: 1, fix: 1 }); }, 1);
  }
  /* التركيز بالأزرار: يتحرك بين أزرار اللوحة، ويبقى مكانه لين تلف راسك لزر ثاني */
  focus(i) { const T = this.top(); if (T === 'ext') { this.H.ext.focus(i); this.kf = { i, ext: 1, y: this.hy, p: this.hp }; return; } const c = this.cards[T]; if (!c) return; this.kf = { i, y: this.hy, p: this.hp }; c.setHov(i, true); }
  nav(dir) {
    const T = this.top(); if (T === 'ext') { if (!this.H.ext.step(dir)) return false; this.kf = { i: this.H.ext.at(), ext: 1, y: this.hy, p: this.hp }; return true; }
    const c = this.cards[T]; if (!c) return false; const A = []; c.btns.forEach((b, i) => { if (b.k) A.push(i); }); if (!A.length) return false;
    const at = A.indexOf(this.kf ? this.kf.i : c.hov); let n = at < 0 ? (dir > 0 ? 0 : A.length - 1) : at + dir;
    if (n < 0) return false; if (n >= A.length) n = 0; this.focus(A[n]); this.tick('nav'); return true;
  }
  /* أسهم أو عصا: أقرب زر بنفس الاتجاه على شكل اللوحة */
  nav2(dx, dy) {
    const T = this.top(); if (T === 'ext') { this.H.ext.dir(dx, dy); this.kf = { i: this.H.ext.at(), ext: 1, y: this.hy, p: this.hp }; return; }
    const c = this.cards[T]; if (!c) return; const at = this.kf ? this.kf.i : c.hov, f = c.btns[at]; if (!f || !f.k) { this.nav(1); return; }
    const fx = f.x + f.w / 2, fy = f.y + f.h / 2; let best = -1, bs = 1e9;
    c.btns.forEach((b, i) => { if (!b.k || i === at) return; const x = b.x + b.w / 2 - fx, y = (b.y + b.h / 2 - fy) * c.aspect, m = x * dx + y * dy, o = Math.abs(dx ? y : x); if (m < 0.02 || (dx && o > 0.05)) return; const q = m + o * 2; if (q < bs) { bs = q; best = i; } });
    if (best >= 0) { this.focus(best); this.tick('nav'); } else if (!this.kf) this.focus(at);
  }
  /* أزرار النظارة: sel اختيار، next التالي، prev رجوع، menu القائمة */
  btn(k) {
    if (!this.on) return; const T = this.top(), H = this.H; this.refs();
    if (this.cd > 0) { this.cd = 0.0001; return; }
    if (T === 'ext') {
      if (k === 'sel') { this.tick('sel'); H.ext.press(); } else if (k === 'next') this.nav(1); else if (k === 'prev') { if (this.kf && this.nav(-1)) return; this.tick('back'); H.ext.back(); } else H.ext.back();
      return;
    }
    const g = this.kf && T ? this.kfG() : this.gz;
    if (k === 'menu') { this.tick(T ? 'back' : 'sel'); if (T) this.shut(); else this.menu(); return; }
    if (k === 'sel') {
      if (T) { if (g.k === 'btn' && g.key) { this.km = !!this.kf; this.tick('sel'); this.act(g.key); this.km = false; } else this.nav(1); return; }
      this.km = false; if (g.k === 'dock') { this.tick('sel'); this.act(g.key); return; }
    } else if (k === 'next') { if (T) { this.nav(1); return; } } else if (T) { if (this.kf && this.nav(-1)) return; this.tick('back'); if (this.cur === 'conf') this.cf = null; this.up(); return; }
    this.tick(k === 'prev' ? 'back' : 'sel'); H.press(k, g, this);
  }
  kfG() { const g = this._kg, c = this.cards[this.top()], b = c && c.btns[this.kf.i]; g.card = c; g.i = this.kf.i; g.key = b ? b.k : ''; g.d = c ? c.d : 1.3; return g; }
  center() { this.yo += wrapA(this.H.heading() - this.hy); }
  /* ندير نظرك لاتجاه معيّن وأنت مغمّض ٠٫٤ ثانية (ما نلف الدنيا حولك أبداً) */
  face(yaw, fn) { const B = this.bl; B.y = yaw; if (fn) B.fn = fn; if (B.t < 0) { B.t = 0; B.done = false; } }
  /* مستلقي بالسرير: وين ما تطالع الحين (السقف مثلاً) يصير هو «قدّام»، والمكان والقوائم كلها تجي هناك. ونفس الأمر يرجّعك جالس */
  lie(on) { this.face(this.H.heading(), () => { this.tl = on ? (this.tl || new THREE.Quaternion()).copy(this.hq).invert() : null; this.aim(); this.bl.y = this.H.heading(); this.anc = this.bl.y; this.da.p = 0; }); }

  /* ===== كل فريم ===== */
  /* ١) الراس: قبل المحاكاة. بعدها this.q = اتجاه الكاميرا بالعالم، وhy/hp = وين تطالع */
  pre(dt) {
    const H = this.head; this.t += dt; this.padTick(dt);
    if (H.ok) {
      /* الحساس انفتح من جديد: اتجاهه يبدأ من مكان ثاني، فنعوّض الفرق وما تنط الدنيا حولك */
      const nw = this._ep !== H.ep, was = nw && this._ep && this.cd <= 0; this._ep = H.ep;
      if (was && this.tl) { _q0.copy(H.q).invert().premultiply(this.hq); this.sy = (this.sy || new THREE.Quaternion()).set(0, _q0.y, 0, _q0.w).normalize(); }
      this.hq.copy(H.pred(_q1)); if (this.sy) this.hq.premultiply(this.sy);
      if (was && !this.tl) { _f.set(0, 0, -1).applyQuaternion(this.hq); this.yo = wrapA(this.hy - Math.atan2(_f.x, _f.z)); }
    }
    this.aim();
    if (this.cd > 0) {
      this.cd -= dt; this.center(); this.aim();
      if (this.cd <= 0) { this.hide('hello'); if (!H.ok) this.say('ما وصلتني حركة الجوال 😕 جرّب تطلع وتدخل', 3600); if (this.H.ready) this.H.ready(this); }
      else if (this.cards.hello) { const c = this.cards.hello, s = 'نبدأ بعد ' + AR(Math.ceil(this.cd)) + ' … الشاشة بالعرض'; if (c.spec.sub !== s) { c.spec.sub = s; c.draw(); } }
    }
    const B = this.bl, U = this.st.mat.uniforms; let k = 1;
    if (B.t >= 0) {
      B.t += dt; if (B.t >= 0.17 && !B.done) { B.done = true; if (B.fn) { B.fn(); B.fn = null; } const d = wrapA(B.y - this.hy); this.yo = wrapA(this.yo + d); this.aim(); this.da.y = wrapA(this.da.y + d); if (this.kf) this.kf.y = wrapA(this.kf.y + d); this.anc = wrapA(this.anc + d); this._rp = true; }
      k = B.t < 0.17 ? 1 - B.t / 0.17 : Math.min(1, (B.t - 0.17) / 0.23); if (B.t >= 0.4) B.t = -1;
    }
    const dm = this.H.dim ? 1 - clamp(this.H.dim(this), 0, 1) : 1; this.dk0 += (dm - this.dk0) * ease(10, dt); U.uBr.value = this.P.br * k * this.dk0;
  }
  aim() { this.yq.setFromAxisAngle(_up, this.yo); this.q.copy(this.yq); if (this.tl) this.q.multiply(this.tl); this.q.multiply(this.hq); _f.set(0, 0, -1).applyQuaternion(this.q); this.hy = Math.atan2(_f.x, _f.z); this.hp = Math.asin(clamp(_f.y, -1, 1)); }
  /* ٢) بعد المحاكاة: المضيف يحسب مكان العين، ونكمّل اللوحات والنظر */
  post(eye, dt) {
    const cam = this.cam; cam.position.copy(eye); cam.quaternion.copy(this.q); cam.updateMatrixWorld(true);
    this.dockTick(dt);
    for (const id in this.cards) {
      const c = this.cards[id]; if (!c.mesh.visible) continue;
      if (c.life > 0 && (c.life -= dt) <= 0) { c.mesh.visible = false; continue; }
      if (id === 'hello') { this.place(c, 1.6, 0); continue; }
      if (c.follow) { const y = this.hy, a = clamp(this.hp - c.down, -0.9, 0.5); _t.set(Math.sin(y) * Math.cos(a) * c.d, Math.sin(a) * c.d, Math.cos(y) * Math.cos(a) * c.d); c.off.lerp(_t, ease(4, dt)); c.mesh.position.copy(eye).add(c.off); c.mesh.lookAt(eye); }
      else {
        /* القائمة ثابتة بالمكان. تلحقك لو تحرّكت عينك، وترجع قدامك لو لفّيت راسك ٧٠ درجة */
        if (this._rp || Math.abs(wrapA(this.anc - this.hy)) > 1.25) { this.anc = this.hy; this.place(c, c.d, c.down); }
        else if (c.at.distanceToSquared(eye) > 1e-6) { c.at.copy(eye); c.mesh.position.copy(eye).add(c.off); }
      }
    }
    this._rp = false;
    { const T = this.top(), c = T && this.cards[T], q = this.cards.say; if (c && q && q.mesh.visible) { q.mesh.quaternion.copy(c.mesh.quaternion); q.mesh.position.copy(c.mesh.position).addScaledVector(_t.set(0, 1, 0).applyQuaternion(c.mesh.quaternion), (c.mesh.scale.y + q.mesh.scale.y) / 2 + 0.03); } }
    if ((this._hb += dt) > 1) { this._hb = 0; this.beat(); this.adopt(); }
    if (this.lrn && this.lrn.step < 3 && this.top() === 'learn') { const w = this.lrn, a = Math.ceil(w.t); w.t -= dt; if (w.mt > 0 && (w.mt -= dt) <= 0) { w.msg = ''; this.pLearn(); } else if (w.t <= 0) this.wzNext(); else if (Math.ceil(w.t) !== a && !w.msg) this.pLearn(); }
    /* النظر: وش اللي قدامك؟ */
    let g = this.gaze();
    if (this.kf) {
      /* تتنقل بالأزرار: التركيز يبقى على زره، ويرجع للنظر لما تلف راسك فعلاً لزر ثاني (٧ درجات) */
      const K = this.kf, T = this.top(), c = K.ext ? T === 'ext' : this.cards[T] && this.cards[T].btns[K.i] && this.cards[T].btns[K.i].k;
      if (!c || (K.ext && T !== 'ext')) this.kf = null;
      else { const e = ease(0.4, dt); K.y += wrapA(this.hy - K.y) * e; K.p += (this.hp - K.p) * e; const mv = Math.hypot(wrapA(this.hy - K.y), this.hp - K.p); if (mv > 0.12 && (g.k === 'btn' || mv > 0.4)) this.kf = null; else if (K.ext) { g = this._xg; g.i = K.i; g.key = ''; g.kf = 1; } else g = this.kfG(); }
    }
    if (g.ext && !this.kf) { g.kf = 0; if (g.i >= 0 && this.H.ext.at() !== g.i) this.H.ext.focus(g.i); }
    this.gz = g;
    for (const id in this.cards) { const c = this.cards[id]; if (c.mesh.visible) c.setHov(g.k === 'btn' && g.card === c ? g.i : -1, !!g.kf); }
    this.dock.setHov(g.k === 'dock' ? g.i : -1);
    const D = this.dw, P = this.P, ui = g.k === 'btn' || g.k === 'dock', need = g.k && !g.kf && (ui || (g.dw && !this.padOn())) ? P.dw : 0, dwOn = P.dwell || !this.sigN || (this.lrn && this.lrn.step < 3);
    /* هدف بالأرض: نفس الهدف ما دام نظرك ضمن ٦٠ سم منه (هزّة الراس ما تصفّر العدّاد) */
    let key = g.k === 'btn' ? 'b:' + (g.ext ? 'x' + g.id : g.card.id) + ':' + (g.ext ? g.i : g.key) : g.k === 'dock' ? 'd:' + g.key : g.k ? 'w:' + g.k + (g.id || '') : '';
    if (g.p) { if (D.fp && D.k.startsWith('f:') && Math.hypot(g.p.x - D.fp.x, g.p.z - D.fp.z) < 0.6) key = D.k; else { D.fp = { x: g.p.x, z: g.p.z }; key = 'f:' + ++D.n; } }
    if (key !== D.k) { D.k = key; D.t = 0; if (D.lock && D.lock !== key) D.lock = ''; }
    /* لوحة توّها طلعت: نقفل بس الزر اللي كان تحت نظرك لحظتها. ولو حرّكت راسك بعدها (٤ درجات) فأنت تبيه، فنفتحه حتى لو هو نفس الزر */
    const mvd = Math.hypot(wrapA(this.hy - D.gy), this.hp - D.gp) > 0.07; if (D.grace > 0) { D.grace -= dt; /* أول ما تدخل: اللي قدّامك بالصدفة ما ينختار لحاله */ if (D.g0 && g.dw && g.k !== 'btn') { D.gy = this.hy; D.gp = this.hp; D.lock = key; D.gl = key; } else if (g.k === 'btn' && !mvd) { D.lock = key; D.gl = key; } } else if (D.gl && mvd) { if (D.lock === D.gl) D.lock = ''; D.gl = ''; }
    const can = dwOn && need > 0 && key !== D.lock && !(g.k === 'btn' && !g.ext && !g.key) && this.cd <= 0 && this.bl.t < 0;
    if (can) D.t += dt; else D.t = 0;
    /* ＋ و－: تبقى تطالعها وتكمّل زيادة كل ٠٫٧ ثانية بدون ما تشيل نظرك */
    if (can && D.t >= need) { const rep = g.k === 'btn' && (g.ext ? g.rep : /[+-]$/.test(g.key)); D.t = rep ? Math.max(0, need - 0.7) : 0; D.lock = rep ? '' : key; D.gl = ''; this.fire(g); if (!this.on) return; }
    /* الدائرة: على بعد الشي اللي تطالعه */
    const dist = clamp(g.d || 2.2, 0.5, 8), r = this.ret; _f.set(0, 0, -1).applyQuaternion(cam.quaternion); r.position.copy(cam.position).addScaledVector(_f, dist); r.quaternion.copy(cam.quaternion); r.scale.setScalar(dist * 0.032);
    r.material.uniforms.uP.value = can ? Math.min(1, D.t / need) : 0; r.material.uniforms.uOn.value = g.k ? 1 : 0; r.visible = !g.kf && (!!g.k || !this.calm());
    /* كلمة ⏯: بس برّا القوائم، وبعد ما نعرف إن السماعة توصل أزرار (أو أول دقيقتين) */
    { const h = !this.top() && g.k !== 'dock' && this.cd <= 0 && this.H.hint && (this.sigN || this.t < 120) ? this.H.hint(g, this) : ''; this.hnt.set(this.padOn() ? h.replace('⏯', 'A') : h); const m = this.hnt.mesh; m.visible = !!h; if (h) { m.quaternion.copy(cam.quaternion); m.position.copy(r.position).addScaledVector(_t.set(0, -1, 0).applyQuaternion(cam.quaternion), dist * 0.058); m.scale.set(dist * 0.2, dist * 0.2 * 80 / 384, 1); } }
    /* راحة العين: وأنت تتحرك نضيّق الأطراف شوي */
    const mv = this.H.moving ? clamp(this.H.moving(this), 0, 1) : 0; this.vg += (1 - (1 - VG[P.vg]) * mv - this.vg) * ease(5, dt); this.st.vig = this.vg;
  }
  /* الأزرار السريعة تبقى بزاوية نظرك: ثابتة وأنت تطالع حولك، وتلحقك بنعومة إذا لفّيت كثير */
  dockTick(dt) {
    const D = this.dock, A = this.da, p = this.cam.position, o = DK[this.H.dk ? this.H.dk(this) : this.P.dk] || DK[0]; D.set([{ k: 'menu', t: '☰ القائمة' }, ...(this.H.rows ? this.H.rows(this) : [])].slice(0, 4));
    if (this.cd > 0) { A.y = this.hy; A.p = 0; } /* وقت اللبس تبقى بمكانها جنب نظرك */
    const dy = wrapA(this.hy - A.y), dp = this.hp - A.p, nr = Math.hypot(wrapA(this.hy - A.y - o[0]), this.hp - A.p - o[1]);
    if (Math.abs(dy) > 0.72) A.y = wrapA(A.y + (dy - Math.sign(dy) * 0.72) * ease(9, dt)); if (Math.abs(dp) > 0.75) A.p = clamp(A.p + (dp - Math.sign(dp) * 0.75) * ease(9, dt), -0.5, 1.3);
    const mv = Math.hypot(wrapA(this.hy - (this._dy || 0)), this.hp - (this._dp || 0)) / Math.max(dt, 1e-3); this._dy = this.hy; this._dp = this.hp; A.t = nr < 0.3 || mv > 0.25 ? 0 : A.t + dt;
    if (A.t > 1.2) { A.y = wrapA(A.y + dy * ease(1.6, dt)); if (Math.abs(dp) > 0.45) A.p += (dp - Math.sign(dp) * 0.45) * ease(1.6, dt); }
    const y = A.y + o[0], a = clamp(A.p + o[1], -1.2, 1.2), d = 1.05; D.mesh.position.set(p.x + Math.sin(y) * Math.cos(a) * d, p.y + Math.sin(a) * d, p.z + Math.cos(y) * Math.cos(a) * d); D.mesh.lookAt(p);
    D.mesh.position.addScaledVector(_t.set(0, 1, 0).applyQuaternion(D.mesh.quaternion), 0.135); D.mesh.updateMatrixWorld();
    D.mesh.visible = !this.top() && this.cd <= 0 && !this.padOn(); /* يدك فيها كل شي، فما نزحم عينك بالأزرار السريعة */ D.mesh.material.opacity += ((nr < 0.32 ? 1 : this.calm() ? 0 : 0.5) - D.mesh.material.opacity) * ease(8, dt);
  }
  /* المضيف يقول «العين مرتاحة»: نخفي النقطة والأزرار لين تلتفت (وتبقى تشتغل لو طالعتها) */
  calm() { return !!(this.H.quiet && !this.top() && this.cd <= 0 && this.H.quiet(this)); }
  gaze() {
    const cam = this.cam, R = this.ray, o = cam.position, dir = _d.set(0, 0, -1).applyQuaternion(cam.quaternion); R.set(o, dir); R.far = 30;
    /* ١) لوحاتنا */
    for (const id of UI) {
      const c = this.cards[id]; if (!c || !c.mesh.visible) continue; c.mesh.updateMatrixWorld();
      const h = R.intersectObject(c.mesh, false)[0]; if (h && h.uv) { const i = c.hit(h.uv); return i >= 0 && c.btns[i].k ? { k: 'btn', card: c, i, key: c.btns[i].k, d: h.distance } : { k: '', d: h.distance }; }
      return g1;
    }
    /* ٢) لوحة المضيف (قوائم اللعبة نفسها) */
    if (this.H.ext && this.H.ext.on()) { const h = this.H.ext.hit(o, dir); if (!h) return g1; if (h.i < 0) return { k: '', d: h.d }; const g = this._xg; g.i = h.i; g.id = h.id; g.d = h.d; g.rep = h.rep; g.kf = 0; g.key = 'x'; return g; }
    /* ٣) الأزرار السريعة، ثم العالم */
    if (this.dock.mesh.visible) { const h = R.intersectObject(this.dock.mesh, false)[0], i = h && h.uv ? this.dock.hit(h.uv) : -1; if (i >= 0) return { k: 'dock', i, key: this.dock.rows[i].k, d: h.distance }; }
    return (this.cd <= 0 && this.H.look && this.H.look(o, dir, this)) || g0;
  }
  fire(g) { this.km = false; this.tick('sel'); if (g.ext) this.H.ext.press(); else if (g.k === 'btn' || g.k === 'dock') this.act(g.key); else this.H.fire(g, this); }
  /* ٣) الرسم بدل الرسم العادي */
  render(dt) {
    const H = this.H, st = this.st, w = innerWidth, h = innerHeight, rot = document.getElementById('pvrRot'); if (rot) rot.classList.toggle('on', h > w);
    const skip = this.pace.tick(dt, this.P.qm) && !this.lensDirty; this.fps = this.pace.fps;
    if (this.lensDirty || this._sw !== w || this._sh !== h) { this.lensDirty = false; this._sw = w; this._sh = h; st.setup(this.P, w, h, H.near || 0.05, H.far || 200); }
    st.planes(H.near || 0.05, H.far || 200); st.size(); st.render(this.scn(), this.cam, skip); if (this.sh && this._rn < 4 && ++this._rn === 4) this.sh.ready();
  }
}
/* صوت شبه صامت ٦ ثواني (أقصر من ٥ ثواني كروم ما يعطينا أزرار السماعة) */
function silentWav(sec) {
  const sr = 8000, n = sr * sec, b = new ArrayBuffer(44 + n * 2), v = new DataView(b), s = (o, t) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
  s(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); s(8, 'WAVE'); s(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, (i & 1) ? 1 : -1, true);
  return new Blob([b], { type: 'audio/wav' });
}
/* نخفي الصفحة بـ visibility (مو display): القوائم تبقى محسوبة ونقدر نقراها ونرسمها داخل النظارة */
let _css = false;
function css() {
  if (_css) return; _css = true; const s = document.createElement('style');
  s.textContent = `html:has(body.pvrOn),body.pvrOn{overflow:hidden!important;background:#000!important}
body.pvrOn>*:not(.pvrCv):not(#pvrX):not(#pvrRot),body.pvrOn>*:not(.pvrCv):not(#pvrX):not(#pvrRot) *{visibility:hidden!important;animation-play-state:paused!important;pointer-events:none!important}
body.pvrOn .pvrCv{visibility:visible!important;pointer-events:auto!important}
#pvrX{position:fixed;z-index:2147483001;left:50%;top:calc(12px + env(safe-area-inset-top));transform:translateX(-50%);padding:12px 20px;min-height:48px;border-radius:999px;border:1px solid rgba(255,255,255,.3);background:rgba(15,23,42,.92);color:#fff;font:700 17px system-ui,Tahoma,sans-serif;display:none}
body.pvrOn #pvrX.on,body.pvrOn.pvrNofs #pvrX{display:block}
#pvrRot{position:fixed;z-index:2147483000;inset:0;display:none;align-items:center;justify-content:center;background:rgba(2,2,6,.92);color:#fff;font:700 22px system-ui,Tahoma,sans-serif;text-align:center;padding:24px;direction:rtl}
body.pvrOn #pvrRot.on{display:flex}`;
  document.head.appendChild(s);
}
