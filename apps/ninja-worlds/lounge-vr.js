/* 🥽 نظارة الجوال (مثل Cardoo VR Max): الجوال بالعرض داخل النظارة.
   - صورة لكل عين، ومصحّحة لعدسة النظارة (العدسة تكبّر وتقوّس الصورة، فنقوّسها بالعكس قبل).
   - الراس من حساسات الجوال (بدون تأخير قدر الإمكان)، وتشوف من عيون شخصيتك نفسها وبطولها الحقيقي.
   - ثلاث طرق، وكل وحدة تكفي لحالها:
     ١) بالنظر: تثبّت نظرك على الشي ثانيتين (دائرة صغيرة تتعبّى).
     ٢) بالنظر + زر السماعة ⏯: يضغط اللي تطالعه، أو يفتح القائمة.
     ٣) بالأزرار بس: داخل القوائم ⏭ التالي، ⏮ السابق ثم رجوع، ⏯ اختيار — وراسك مرتاح.
     برّا القوائم: ⏭ امشِ لمكان نظرتك (أو اجلس على الكنبة اللي تطالعها)، ⏮ رجوع.
   - كل الإعدادات من داخل النظارة: القائمة ← ⚙️ الإعدادات (الصوت، الصورة، التحكم، أنا).
   - القوائم والرسائل تطلع قدامك داخل المكان (لوحات عائمة)، لأن شاشة الجوال كلها للعيون.
   ما ينبني شي من هذا الملف إلا لما تدخل النظارة. */
import * as THREE from 'three';
import { PLACES } from './lounge-places.js';
import { cloneMat } from './lounge-real.js';
import { HUG_AT, KISS_AT, HAND_N } from './lounge-presence.js';
import { VrWeb } from './lounge-vr-web.js';
import { mapH, drawMap } from '../shared/phone-vr.js';

const V3 = THREE.Vector3;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (k, dt) => 1 - Math.exp(-k * dt);
const wrapA = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
const num = (v, a, b, d) => (Number.isFinite(v) && v >= a && v <= b ? v : d);
const AR = (n) => String(n).replace(/[0-9]/g, (c) => '٠١٢٣٤٥٦٧٨٩'[c]).replace('.', '٫');

const SKEY = 'lg_vr';
/* قوة تقويس العدسة (k1, k2): خفيف، وسط (مثل نظارات الجوال الشائعة)، قوي (عدسات واسعة ١٠٠°) */
const LENS = [[0.2, 0.22], [0.34, 0.55], [0.46, 0.8]];
const LENS_NM = ['خفيف', 'وسط', 'قوي'];
const LENS_MM = 39; /* بعد الشاشة عن العدسة تقريباً */
const IPD = 0.063; /* المسافة بين العينين داخل المكان (متر) */
const MAX_T = 1.3; /* أقصى زاوية نرسمها (tan ٥٢°) — عدسات ٩٠–١٠٠° ما تشوف أبعد، فما نضيّع رسم */
const DW = { btn: 1, dock: 1, mate: 0, seat: 1, floor: 1, web: 1 }; /* وش يشتغل بتثبيت النظر (المدة من الإعدادات). شريكك: بالزر بس (تطالعه وأنتم تسولفون، ما نبي قائمة تطلع كل شوي) */
const UI = ['ask', 'conf', 'learn', 'calib', 'map', 'places', 'set', 'mate', 'menu']; /* لوحات الأزرار: وحدة بس تطلع بالمرة */
const DWS = [1, 1.5, 2, 3], FAR = [0.8, 1, 1.45], VG = [1, 0.78, 0.6];
/* الأزرار السريعة بزاوية نظرك: [لليمين واليسار، لتحت] بالراديان (٢٤ درجة للجنب و٢٠ لتحت: لفتة صغيرة) */
const DK = [[-0.42, -0.35], [0.42, -0.35], [0, -0.62]], DK_NM = ['يمين', 'يسار', 'تحت'];
const QM_NM = ['تلقائي', 'أوضح', 'أسلس'], FAR_NM = ['قريبة', 'عادية', 'بعيدة'], VG_NM = ['طافي', 'خفيف', 'قوي'];
const step = (v, d, a, b) => clamp(Math.round((v + d) * 100) / 100, a, b), next = (A, v) => A[(A.indexOf(v) + 1) % A.length], pct = (v) => AR(Math.round(v * 100)) + '٪';
/* الأزرار مثل ما توصل للصفحة (raw): ms = زر السماعة، key = لوحة مفاتيح أو ريموت، pad = يد تحكم، tap = لمس الشاشة */
const RAW_NM = { 'ms:pp': '⏯ التشغيل', 'ms:next': '⏭ التالي', 'ms:prev': '⏮ السابق', 'ms:stop': '⏹ الإيقاف', 'ms:fwd': '⏩ التقديم', 'ms:rew': '⏪ الترجيع', tap: '👆 لمس الشاشة' };
const rawNm = (r) => RAW_NM[r] || (r.startsWith('pad:') ? '🎮 زر ' + ((window.Pad && window.Pad.names[+r.slice(4)]) || AR(r.slice(4))) : '⌨️ ' + r.slice(4));
const RAW_DEF = { 'ms:pp': 'sel', 'ms:next': 'next', 'ms:fwd': 'next', 'ms:prev': 'prev', 'ms:rew': 'prev', 'ms:stop': 'prev', 'key:Enter': 'sel', 'key:Space': 'sel', 'key:ArrowRight': 'next', 'key:ArrowUp': 'next', 'key:ArrowLeft': 'prev', 'key:ArrowDown': 'prev', 'key:Escape': 'prev', 'key:Backspace': 'prev', 'key:BrowserBack': 'prev', 'key:GoBack': 'prev', 'key:ContextMenu': 'menu', 'pad:0': 'sel', 'pad:1': 'prev', 'pad:4': 'prev', 'pad:5': 'next', 'pad:9': 'menu' };
/* 🎮 يدك وأنت بالنظارة: نفس الأزرار بكل مكان، والخريطة (⧉) تطلع قدّام عينك */
const PAD = () => window.Pad || null;
const MAP_MENU = [['A', 'اختيار'], ['B', 'رجوع خطوة'], ['L ✚', 'تنقّل'], ['LB RB', 'السابق والتالي']], MAP_END = [['☰', 'القائمة'], ['⧉', 'مطوّل: وسّط النظر']];
const MEAN = ['sel', 'next', 'prev'], RAW_OK = /^(?:(?:ms|key|pad):[A-Za-z0-9]{1,24}|tap)$/;
/* أزرار تعلّمناها: نقبل بس أسماء معروفة الشكل، وكل زر له معنى واحد */
function cleanMap(m) {
  if (!m || typeof m !== 'object') return null; const o = {}, seen = [];
  for (const k of MEAN) if (typeof m[k] === 'string' && RAW_OK.test(m[k]) && !seen.includes(m[k])) { o[k] = m[k]; seen.push(m[k]); }
  return seen.length ? o : null;
}

/* مقاس شاشة الجوال (إنش): من جدول الآيفونات المعروفة، وإلا تقدير من عدد النقاط */
export function guessInch() {
  const s = Math.min(screen.width, screen.height), l = Math.max(screen.width, screen.height);
  const T = [[375, 667, 4.7], [360, 780, 5.4], [375, 812, 5.8], [390, 844, 6.1], [393, 852, 6.1], [402, 874, 6.3], [414, 896, 6.5], [428, 926, 6.7], [430, 932, 6.7], [440, 956, 6.9], [414, 736, 5.5]];
  const ua = navigator.userAgent, ios = /iPhone|iPod/.test(ua);
  if (ios) for (const t of T) if (t[0] === s && t[1] === l) return t[2];
  /* جوالات أندرويد نعرف مقاسها من رقم الموديل (شاومي 12T Pro و12T: ٦٫٦٧) */
  for (const [re, n] of [[/\b2208121(2|0)[A-Z]*\b|12T Pro/i, 6.67]]) if (re.test(ua)) return n;
  /* أندرويد ~١٦٠ نقطة للإنش، الآيفون ~١٥٢ */
  return clamp(Math.round((Math.hypot(s, l) / (ios ? 152 : 160)) * 100) / 100, 5, 7.2);
}
export function vrLoad() {
  let o = {}; try { o = JSON.parse(localStorage.getItem(SKEY) || '{}') || {}; } catch (e) { o = {}; }
  return { inch: num(o.inch, 4.5, 7.6, guessInch()), sep: num(o.sep, 54, 74, 63), lens: [0, 1, 2].includes(o.lens) ? o.lens : 1, off: num(o.off, -80, 80, 0), zoom: num(o.zoom, 0.8, 1.25, 1), fix: o.fix === 0 ? 0 : 1, ...prefs(o), map: cleanMap(o.map), tip: o.tip === 1 ? 1 : 0 };
}
/* إعدادات الراحة (غير ضبط العدسة): القيمة الغلط أو الناقصة ترجع للأصل */
function prefs(o) {
  const pick = (v, A, d) => (A.includes(v) ? v : d);
  return { dwell: o.dwell === 0 ? 0 : 1, dw: pick(o.dw, DWS, 2), br: num(o.br, 0.6, 1.6, 1), sz: num(o.sz, 0.8, 1.3, 1), far: pick(o.far, [0, 1, 2], 1), qm: pick(o.qm, [0, 1, 2], 0), vg: pick(o.vg, [0, 1, 2], 1), vm: num(o.vm, 0, 1, 1), va: num(o.va, 0, 1, 1), snd: o.snd === 0 ? 0 : 1, dk: pick(o.dk, [0, 1, 2], 0) };
}
function vrSave(P) { try { localStorage.setItem(SKEY, JSON.stringify(P)); } catch (e) {} }

/* ---------- الراس: حساس الاتجاه (أندرويد) أو حدث اتجاه الجوال (آيفون وغيره) ---------- */
class Head {
  constructor() {
    this.q = new THREE.Quaternion(); this.ok = false; this.src = ''; this.alive = false; this.at = 0; this.ep = 0; this._new = true; this._rv = 0;
    this._e = new THREE.Euler(); this._q0 = new THREE.Quaternion(); this._q1 = new THREE.Quaternion(-Math.sqrt(0.5), 0, 0, Math.sqrt(0.5)); this._z = new V3(0, 0, 1);
    this._rx = new THREE.Quaternion().setFromAxisAngle(new V3(1, 0, 0), -Math.PI / 2); this._sq = new THREE.Quaternion();
    this.onOri = (e) => this.ori(e);
  }
  /* لازم تنادى من ضغطة (الآيفون يطلب إذن) */
  async start() {
    this.alive = true;
    const D = window.DeviceOrientationEvent;
    /* (الآيفون، والكروم الجديد بعد) — نرفض بس إذا قال «لا» صراحة */
    if (D && typeof D.requestPermission === 'function') { try { if ((await D.requestPermission()) === 'denied') return false; } catch (e) { if (/iPhone|iPad|iPod/.test(navigator.userAgent)) return false; } }
    this.open(); return true;
  }
  /* قراءة جديدة: أول قراءة من مصدر جديد نرفع رقمها (ep) عشان المشهد ما ينط */
  got(src) { if (this._new || this.src !== src) { this.ep++; this._new = false; } this.ok = true; this.src = src; this.at = performance.now(); }
  open() {
    if ('RelativeOrientationSensor' in window) {
      try {
        const s = new window.RelativeOrientationSensor({ frequency: 60, referenceFrame: 'screen' });
        s.addEventListener('reading', () => { const a = s.quaternion; if (!a || this.src === 'ori') return; this._sq.set(a[0], a[1], a[2], a[3]); this.q.copy(this._rx).multiply(this._sq); this.got('sensor'); });
        s.addEventListener('error', () => { try { s.stop(); } catch (e) {} if (this.sensor === s) { this.sensor = null; this.listen(); } });
        s.start(); this.sensor = s;
        setTimeout(() => { if (this.alive && this.sensor === s && this.src !== 'sensor') { try { s.stop(); } catch (e) {} this.sensor = null; this.listen(); } }, 1200);
        return;
      } catch (e) { this.sensor = null; }
    }
    this.listen();
  }
  /* الحساس سكت (رجعت من تطبيق ثاني، أو النظام وقّفه): نفتحه من جديد، وما نكرر أكثر من مرة كل ٥ ثواني */
  revive() {
    const n = performance.now(); if (!this.alive || n - this._rv < 5000) return; this._rv = n; this._new = true;
    if (this.sensor) { try { this.sensor.stop(); } catch (e) {} this.sensor = null; }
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
  stop() { this.alive = false; if (this.sensor) { try { this.sensor.stop(); } catch (e) {} this.sensor = null; } if (this._lis) { removeEventListener('deviceorientation', this.onOri); this._lis = false; } }
}

/* ---------- الرسم لكل عين + تصحيح العدسة ---------- */
const LENS_V = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const LENS_F = `
uniform sampler2D tD; uniform vec2 uScr; uniform vec2 uCL; uniform vec2 uCR; uniform float uPxT; uniform vec2 uK; uniform vec4 uFL; uniform vec4 uFR; uniform float uVig; uniform float uBr;
varying vec2 vUv;
void main(){
  vec2 p = vUv * uScr; float rg = step(uScr.x * 0.5, p.x);
  vec2 c = mix(uCL, uCR, rg); vec4 f = mix(uFL, uFR, rg);
  vec2 t = (p - c) / uPxT; float r2 = dot(t, t);
  vec2 q = t * (1.0 + uK.x * r2 + uK.y * r2 * r2);
  vec2 uv = vec2((q.x - f.x) / (f.y - f.x), (q.y - f.z) / (f.w - f.z));
  float rq = length(q), lim = ${MAX_T.toFixed(2)} * uVig;
  float a = 1.0 - smoothstep(lim - 0.14, lim, rq);
  a *= step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
  uv.x = clamp(uv.x, 0.002, 0.998) * 0.5 + rg * 0.5;
  gl_FragColor = vec4(texture2D(tD, uv).rgb * a * uBr, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
class Stereo {
  constructor(R) {
    this.R = R; this.rt = null; this.q = 1; this.vig = 1;
    this.eL = new THREE.PerspectiveCamera(); this.eR = new THREE.PerspectiveCamera();
    const ext = R.extensions, half = R.capabilities.isWebGL2 && ext.has('EXT_color_buffer_float');
    this.type = half ? THREE.HalfFloatType : THREE.UnsignedByteType; this.ms = R.capabilities.isWebGL2 ? 4 : 0;
    this.mat = new THREE.ShaderMaterial({ vertexShader: LENS_V, fragmentShader: LENS_F, depthTest: false, depthWrite: false,
      uniforms: { tD: { value: null }, uScr: { value: new THREE.Vector2() }, uCL: { value: new THREE.Vector2() }, uCR: { value: new THREE.Vector2() }, uPxT: { value: 236 }, uK: { value: new THREE.Vector2() }, uFL: { value: new THREE.Vector4() }, uFR: { value: new THREE.Vector4() }, uVig: { value: 1 }, uBr: { value: 1 } } });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat); this.quad.frustumCulled = false;
    this.qs = new THREE.Scene(); this.qs.add(this.quad); this.qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this._v = new V3(); this._r = new V3();
  }
  /* كل الحسابات بنقاط الشاشة (CSS)، والنقطة لكل مم من مقاس الجوال */
  setup(P, w, h, near) {
    const pxmm = Math.hypot(screen.width, screen.height) / (P.inch * 25.4), pxT = pxmm * LENS_MM * P.zoom, sep = P.sep * pxmm;
    const k = P.fix ? LENS[P.lens] : [0, 0], D = (t) => clamp(t * (1 + k[0] * t * t + k[1] * t * t * t * t), -MAX_T, MAX_T);
    const cl = [w / 2 - sep / 2 + P.off, h / 2], cr = [w / 2 + sep / 2 + P.off, h / 2];
    const fr = (c, x0, x1) => [D((x0 - c[0]) / pxT), D((x1 - c[0]) / pxT), D((0 - c[1]) / pxT), D((h - c[1]) / pxT)];
    const fl = fr(cl, 0, w / 2), fR = fr(cr, w / 2, w), U = this.mat.uniforms;
    U.uScr.value.set(w, h); U.uCL.value.set(cl[0], cl[1]); U.uCR.value.set(cr[0], cr[1]); U.uPxT.value = pxT; U.uK.value.set(k[0], k[1]);
    U.uFL.value.set(fl[0], fl[1], fl[2], fl[3]); U.uFR.value.set(fR[0], fR[1], fR[2], fR[3]);
    const pm = (cam, f) => { cam.near = near; cam.far = 200; cam.projectionMatrix.makePerspective(f[0] * near, f[1] * near, f[3] * near, f[2] * near, near, 200); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); };
    pm(this.eL, fl); pm(this.eR, fR);
    this.rng = [Math.max(fl[1] - fl[0], fR[1] - fR[0]), Math.max(fl[3] - fl[2], fR[3] - fR[2])]; this.pxT = pxT;
  }
  /* دقة الرسم: نفس كثافة نقاط الشاشة بنص العين تقريباً (×٠٫٨)، والحد ٣ ميغا نقطة للعينين */
  size() {
    const dev = Math.min(window.devicePixelRatio || 1, 3), d = this.pxT * dev * 0.8 * this.q; let ew = this.rng[0] * d, eh = this.rng[1] * d;
    const cap = 3.0e6, mx = Math.min(this.R.capabilities.maxTextureSize, 4096), k = Math.min(1, Math.sqrt(cap / (2 * ew * eh)), mx / (2 * ew), mx / eh); ew *= k; eh *= k;
    const W = Math.max(64, Math.round(ew) * 2), H = Math.max(64, Math.round(eh));
    if (this.rt && this.rt.width === W && this.rt.height === H) return;
    if (this.rt) this.rt.dispose();
    this.rt = new THREE.WebGLRenderTarget(W, H, { type: this.type, samples: this.ms, depthBuffer: true });
    this.mat.uniforms.tD.value = this.rt.texture;
  }
  render(scene, head) {
    const R = this.R, rt = this.rt, W = rt.width, H = rt.height;
    this._r.set(1, 0, 0).applyQuaternion(head.quaternion);
    for (const [cam, s, x] of [[this.eL, -1, 0], [this.eR, 1, W / 2]]) {
      cam.position.copy(head.position).addScaledVector(this._r, s * IPD / 2); cam.quaternion.copy(head.quaternion); cam.layers.mask = head.layers.mask; cam.updateMatrixWorld(true);
      rt.viewport.set(x, 0, W / 2, H); rt.scissor.set(x, 0, W / 2, H); rt.scissorTest = true;
      R.setRenderTarget(rt); R.clear(); R.render(scene, cam);
    }
    rt.scissorTest = false; R.setRenderTarget(null);
    this.mat.uniforms.uVig.value = this.vig; R.render(this.qs, this.qc);
  }
  dispose() { if (this.rt) this.rt.dispose(); this.rt = null; this.mat.dispose(); this.quad.geometry.dispose(); }
}

/* ---------- لوحة عائمة (نص + أزرار) مرسومة على قماش ---------- */
const FONT = 'system-ui, "Segoe UI", Tahoma, sans-serif';
class Card {
  constructor(wM) {
    this.c = document.createElement('canvas'); this.c.width = 1024; this.c.height = 512; this.g = this.c.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4;
    this.wM = wM; this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
    this.mesh.renderOrder = 990; this.mesh.visible = false; this.btns = []; this.hov = -1; this.foc = false; this.k = 1; this.page = ''; this.spec = null;
  }
  /* spec: { title, sub, lines, foot, rows: [[{k, t, on, w}]] , grid } — w: عرض الزر بالنسبة لجيرانه، k فاضي: نص مو زر */
  draw(spec) {
    this.spec = spec || this.spec; const S = this.spec, g = this.g, W = 1024;
    const rows = S.rows || [], rh = S.rh || 118, gp = S.gp || 16, ln = S.lines || [], top0 = (S.title ? 118 : 30) + (S.sub ? (S.big ? 84 : 64) : 0) + (ln.length ? ln.length * 52 + 10 : 0), mh = S.map ? mapH(S.map) : 0, top = top0 + mh, H = Math.max(rows.length || S.title ? 200 : 120, top + rows.length * (rh + gp) + 26 + (S.foot ? 44 : 0));
    if (this.c.height !== H) { this.c.height = H; this.tex.dispose(); this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.SRGBColorSpace; this.mesh.material.map = this.tex; }
    g.clearRect(0, 0, W, H);
    g.fillStyle = 'rgb(14,16,27)'; rr(g, 6, 6, W - 12, H - 12, 46); g.fill(); g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 4; g.stroke();
    if (S.grid) { g.save(); g.strokeStyle = 'rgba(148,197,255,.18)'; g.lineWidth = 2; for (let x = 64; x < W; x += 64) { g.beginPath(); g.moveTo(x, 12); g.lineTo(x, H - 12); g.stroke(); } for (let y = 64; y < H; y += 64) { g.beginPath(); g.moveTo(12, y); g.lineTo(W - 12, y); g.stroke(); } g.restore(); }
    g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff';
    if (S.title) { g.font = `800 58px ${FONT}`; g.fillText(S.title, W / 2, 68); }
    if (S.ph) { g.font = `500 40px ${FONT}`; g.fillStyle = 'rgba(148,163,184,.9)'; g.fillText(S.ph, W / 2, 62); }
    if (S.sub) { g.font = `${S.big ? 700 : 500} ${S.big ? 54 : 40}px ${FONT}`; g.fillStyle = 'rgba(226,232,240,.86)'; g.fillText(S.sub, W / 2, (S.title ? 118 : 30) + 26); }
    if (ln.length) { g.font = `500 40px ${FONT}`; g.fillStyle = 'rgba(253,242,248,.92)'; ln.forEach((l, i) => g.fillText(l, W / 2, (S.title ? 118 : 30) + (S.sub ? 64 : 0) + 30 + i * 52)); }
    if (S.map) drawMap(g, S.map, top0, mh, S.pad);
    g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'middle';
    this.btns = [];
    rows.forEach((row, ri) => {
      const n = row.length, gap = gp, sw = row.reduce((a, b) => a + (b.w || 1), 0), uw = (W - 60 - gap * (n - 1)) / sw, y0 = top + ri * (rh + gp); let xr = W - 30;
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
  /* الزر اللي تحت النظر، أو أقرب زر إذا نظرك بين زرين (٢٨ نقطة) — ما فيه فراغ ميت بين الأزرار.
     إلا لوحات الموافقة (طلب شريكك، والتأكيد): لازم تطالع الزر نفسه، القريب ما يكفي */
  hit(uv) {
    const x = uv.x, y = 1 - uv.y, H = this.aspect; let best = -1, bd = this.id === 'ask' || this.id === 'conf' ? 0 : 28 / 1024;
    for (let i = 0; i < this.btns.length; i++) {
      const b = this.btns[i], dx = Math.max(b.x - x, 0, x - b.x - b.w), dy = Math.max(b.y - y, 0, y - b.y - b.h) * H, d = Math.hypot(dx, dy);
      if (d === 0) return i; if (b.k && d < bd) { bd = d; best = i; }
    }
    return best;
  }
  setHov(i, foc = false) { foc = i >= 0 && foc; if (i === this.hov && foc === this.foc) return; this.hov = i; this.foc = foc; this.draw(); }
  dispose() { this.tex.dispose(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.mesh.removeFromParent(); }
}
/* الأزرار السريعة: ☰ القائمة دايم، ومعها «قوم» وأنت جالس، و«اترك» وأنت ماسك يد أو بضمّة. شفافة لين تطالعها */
class Dock {
  constructor() {
    this.c = document.createElement('canvas'); this.c.width = 384; this.c.height = 512; this.g = this.c.getContext('2d'); this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.SRGBColorSpace;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, opacity: 0.5, depthTest: false, depthWrite: false, toneMapped: false })); this.mesh.scale.set(0.27, 0.36, 1); this.mesh.renderOrder = 980; this.mesh.visible = false;
    this.rows = []; this.sig = ''; this.hov = -1;
  }
  /* rows من تحت لفوق (القائمة تحت دايم بنفس المكان) */
  set(rows) { const q = rows.map((x) => x.k + x.t).join('|'); if (q === this.sig) return; this.sig = q; this.rows = rows; this.hov = -1; this.draw(); }
  draw() {
    const g = this.g, W = 384, H = 512; g.clearRect(0, 0, W, H); g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'middle';
    this.rows.forEach((b, i) => { const y = H - (i + 1) * 128 + 8, hv = i === this.hov; g.fillStyle = hv ? 'rgba(30,64,96,.98)' : 'rgba(14,16,27,.92)'; rr(g, 10, y, W - 20, 112, 54); g.fill(); g.strokeStyle = hv ? '#bae6fd' : 'rgba(255,255,255,.45)'; g.lineWidth = hv ? 8 : 4; g.stroke(); g.fillStyle = '#fff'; g.font = `800 50px ${FONT}`; g.fillText(b.t, W / 2, y + 58); });
    this.tex.needsUpdate = true;
  }
  hit(uv) { const i = Math.floor(uv.y * 4); return i < this.rows.length ? i : -1; }
  setHov(i) { if (i !== this.hov) { this.hov = i; this.draw(); } }
  dispose() { this.tex.dispose(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.mesh.removeFromParent(); }
}
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

/* دائرة النظر: نقطة بالوسط، وحلقة تتعبّى وأنت مثبّت نظرك */
const RET_V = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const RET_F = `uniform float uP; uniform float uOn; uniform float uW; varying vec2 vUv;
void main(){ vec2 d = vUv - 0.5; float r = length(d) * 2.0; float a = atan(d.x, d.y) / 6.2831853 + 0.5;
  float dt = 1.0 - smoothstep(0.16, 0.24, r); float ring = smoothstep(0.6, 0.68, r) * (1.0 - smoothstep(0.86, 0.94, r));
  float arc = ring * step(a, uP) * step(0.001, uP); float al = max(dt * 0.9, max(ring * 0.32 * uOn, arc));
  vec3 c = mix(vec3(1.0), vec3(0.49, 0.83, 0.99), step(0.001, uP) * step(0.5, ring));
  /* حد غامق حول النقطة والحلقة: تبان حتى فوق صفحة بيضاء */
  float hal = max((1.0 - smoothstep(0.26, 0.42, r)) * 0.6, smoothstep(0.5, 0.6, r) * (1.0 - smoothstep(0.92, 1.0, r)) * 0.4 * max(uOn, step(0.001, uP)));
  float at = max(al, hal); vec4 q = vec4(mix(vec3(0.01, 0.015, 0.03), c, al / max(at, 0.001)), at);
  /* فوق صفحة المتصفح: مؤشر وردي بحلقة بيضاء وحد غامق، يبان على أي لون */
  vec3 w = mix(vec3(0.9, 0.05, 0.22), vec3(1.0), smoothstep(0.24, 0.28, r)); w = mix(w, vec3(0.01, 0.015, 0.03), smoothstep(0.36, 0.4, r)); vec4 v = vec4(w, 1.0 - smoothstep(0.46, 0.52, r)); vec4 u = arc > 0.01 ? vec4(0.02, 0.3, 0.75, 1.0) : v;
  gl_FragColor = mix(q, u, uW); }`;

/* ---------- المتحكم ---------- */
export class PhoneVR {
  static ok() { return typeof window !== 'undefined' && 'DeviceOrientationEvent' in window && ((navigator.maxTouchPoints || 0) > 0 || /[?&]vrtest/.test(location.search)); }
  constructor(L) { this.L = L; this.on = false; this.P = vrLoad(); this.hy = 0; this.hp = 0; this.yo = 0; this.stk = []; this.cur = ''; this.kf = null; this.mem = {}; this.sigN = 0; this.bl = { t: -1, w: '', done: false, hk: false, bd: false, st: false }; }
  async start() {
    if (this.on) return true; const L = this.L;
    this.head = new Head(); const ok = await this.head.start().catch(() => false);
    if (!ok) { L.toast('النظارة تحتاج إذن حركة الجوال — اسمح له وجرّب مرة ثانية', 4200); this.head.stop(); return false; }
    if (L.gyro && L.gyro.on) L.gyro.stop();
    try { const el = document.documentElement; if (el.requestFullscreen && !document.fullscreenElement) { await el.requestFullscreen({ navigationUI: 'hide' }); this._fs = true; } } catch (e) {}
    try { if (screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape'); } catch (e) {}
    this.wake();
    this.onVis = () => { if (document.visibilityState !== 'visible' || !this.on) return; this.wake(); this.beat(); if (this.head.ok && performance.now() - this.head.at > 1500) this.head.revive(); }; document.addEventListener('visibilitychange', this.onVis);
    /* الشاشة الكاملة انقفلت لحالها (ضغطة على طرف الجوال مثلاً): ما نطلّعه من النظارة. يطلع زر الخروج، وأول لمسة أو زر ترجّعها */
    this.onFs = () => { if (!this._fs || !this.on) return; const off = !document.fullscreenElement; L.root.classList.toggle('lgVRnofs', off); if (off) this.say('الشاشة الكاملة انقفلت — المس الشاشة وترجع', 5000); }; document.addEventListener('fullscreenchange', this.onFs);
    this.onClk = (e) => { if (!(e.target && e.target.id === 'lgVRx')) this.refs(); }; addEventListener('pointerup', this.onClk, true);
    this.keysOn();
    this.st = new Stereo(L.R); this.cam = new THREE.PerspectiveCamera(90, 1, 0.05, 200); this.hq = new THREE.Quaternion(); this.yq = new THREE.Quaternion(); this.eye = null; this.ne = null; this.sb = { on: false, v: new V3(), o: new V3(), h: 0, k: 0, l: 0 };
    this.t = 0; this.cd = 3.2; this.ft = []; this.dw = { k: '', t: 0, lock: '' }; this.gz = {}; this._sw = 0; this._sh = 0; this.lensDirty = true; this._qT = 0;
    this.stk = []; this.cur = ''; this.kf = null; this.km = false; this.mem = {}; this.lrn = null; this.anc = 0; this._sg = null; this._hb = 0; this._ep = 0; this._askT = 0; this._bl = false; this._kg = { k: 'btn', card: null, i: 0, key: '', d: 1, kf: 1 };
    if (navigator.getBattery && !this.bat) navigator.getBattery().then((b) => { this.bat = b; }).catch(() => {});
    this.ui(); this.hideMe(true);
    L.R.localClippingEnabled = true;
    css(); L.root.classList.add('lgVRon');
    if (!L.root.querySelector('#lgVRx')) { const b = document.createElement('button'); b.id = 'lgVRx'; b.type = 'button'; b.textContent = '✕ اطلع من النظارة'; b.onclick = () => this.stop(); L.root.appendChild(b); const r = document.createElement('div'); r.id = 'lgVRrot'; r.textContent = '↻ لف الجوال بالعرض وحطّه بالنظارة'; L.root.appendChild(r); }
    else L.root.querySelector('#lgVRx').onclick = () => this.stop();
    this.on = true; L.vr = this; this.padAt = 0; this._vh = -1; this._mk = ''; this._sn = true; { const Q = PAD(); if (Q) { Q.vr = true; if (Q.helpOn) Q.help(false); Q.bar(null); } } this.applyP();
    this.show('hello', { title: 'حط الجوال بالنظارة', sub: 'الشاشة بالعرض', rows: [] }, 1.6, 0);
    if (L.on) L.send({ t: 'vr', on: 1 });
    return true;
  }
  stop() {
    if (!this.on) return; const L = this.L; this.on = false; { const Q = PAD(); if (Q) { Q.vr = false; Q.quiet(); } }
    this.head.stop(); this.keysOff(); this.hideMe(false);
    try { if (this.wl) this.wl.release(); } catch (e) {} this.wl = null;
    document.removeEventListener('visibilitychange', this.onVis); document.removeEventListener('fullscreenchange', this.onFs); removeEventListener('pointerup', this.onClk, true);
    try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (e) {}
    if (this._fs && document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {}); this._fs = false;
    this.lrn = null; this.kf = null; this.stk = []; this.cur = ''; if (L.setMateVol) L.setMateVol(1); this.ambVol(1);
    for (const c of Object.values(this.cards || {})) c.dispose(); this.cards = {};
    if (this.ret) { this.ret.removeFromParent(); this.ret.geometry.dispose(); this.ret.material.dispose(); this.ret = null; }
    if (this.wb) { this.wb.dispose(); this.wb = null; }
    if (this.dock) { this.dock.dispose(); this.dock = null; }
    this.st.dispose(); this.st = null; L.R.localClippingEnabled = false;
    L.root.classList.remove('lgVRon', 'lgVRnofs'); L.orbit.yaw = L.me.yaw + Math.PI; L.orbit.pitch = 0.38; L._w = 0; L.resize();
    if (L.on) L.send({ t: 'vr', on: 0 });
    L.vr = null; L.toast('رجعت للشاشة العادية', 2000);
  }
  wake() { try { if (navigator.wakeLock && !this.wl) navigator.wakeLock.request('screen').then((w) => { this.wl = w; w.addEventListener('release', () => { if (this.wl === w) this.wl = null; }); }).catch(() => {}); } catch (e) {} }

  /* نرجّع الشاشة الكاملة (المتصفح ما يسمح إلا من لمسة أو زر) */
  refs() {
    if (!this.on || !this._fs || document.fullscreenElement || this._fsP) return; const el = document.documentElement; if (!el.requestFullscreen) return;
    this._fsP = true; el.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape')).catch(() => {}).then(() => { this._fsP = false; });
  }
  /* نبضة كل ثانية: نتأكد إن أزرار السماعة لنا، والشاشة ما تنام، وحساس الراس حي */
  beat() {
    const a = this.au, L = this.L, vis = document.visibilityState === 'visible';
    if (a && a.paused && vis && !(L.talk && L.talk.rec) && !this.wb.rec) { a.play().catch(() => {}); try { if (navigator.mediaSession) navigator.mediaSession.playbackState = 'playing'; } catch (e) {} }
    if (!this.wl && vis && (this._wT = (this._wT || 0) + 1) % 8 === 0) this.wake();
    if (this.head.ok && vis && performance.now() - this.head.at > 4000) this.head.revive();
    const b = this.bat; if (b && !b.charging && b.level <= 0.15 && !this._bl && this.cd <= 0) { this._bl = true; this.say('🔋 بطارية الجوال ' + pct(b.level) + ' — اشحنه قريب', 4500); }
  }
  /* الإعدادات اللي تتطبق على طول */
  applyP() { const P = this.P, L = this.L; if (L.setMateVol) L.setMateVol(P.vm); this.ambVol(P.va); if (this.st) { this.st.mat.uniforms.uBr.value = P.br; if (P.qm) this.st.q = P.qm === 1 ? 1 : 0.7; } }
  ambVol(v) { const A = this.L.venue && this.L.venue.amb; if (A) { A.vol = v; A.level(); } }
  /* نقرة ناعمة وقصيرة مع كل زر (تعرف إن ضغطتك وصلت) */
  tick(k) {
    if (this.padOn()) { const Q = PAD(); if (Q && k !== 'nav') Q.rumble(k === 'no' ? 0.5 : 0.12, k === 'no' ? 0.2 : 0.4, k === 'no' ? 120 : 45); else if (Q) Q.rumble(0, 0.22, 22); }
    if (!this.P.snd) return; const ac = this.L.ac; if (!ac || ac.state !== 'running') return;
    const S = k === 'sel' ? [620, 880, 0.08, 0.05] : k === 'back' ? [560, 390, 0.09, 0.045] : k === 'no' ? [240, 200, 0.1, 0.04] : [760, 800, 0.035, 0.028], t = ac.currentTime;
    try { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(S[0], t); o.frequency.exponentialRampToValueAtTime(S[1], t + S[2]); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(S[3], t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + S[2]); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + S[2] + 0.02); } catch (e) {}
  }

  /* ===== أزرار النظارة (سماعة بلوتوث): نحجز «المشغّل» بصوت صامت، ونقرأ تشغيل/التالي/السابق ===== */
  keysOn() {
    const a = this.au = new Audio(); a.loop = true; a.src = URL.createObjectURL(silentWav(6)); a.setAttribute('playsinline', ''); a.play().catch(() => {});
    const ms = navigator.mediaSession; if (!ms) return;
    try { ms.metadata = new window.MediaMetadata({ title: '🥽 النظارة', artist: '⏯ اختيار · ⏭ التالي / امشِ · ⏮ رجوع' }); } catch (e) {}
    const h = (raw) => () => { this.sig(raw, 'ms'); if (a.paused) a.play().catch(() => {}); try { ms.playbackState = 'playing'; } catch (e) {} };
    for (const [act, k] of [['play', 'ms:pp'], ['pause', 'ms:pp'], ['stop', 'ms:stop'], ['nexttrack', 'ms:next'], ['previoustrack', 'ms:prev'], ['seekforward', 'ms:fwd'], ['seekbackward', 'ms:rew']]) { try { ms.setActionHandler(act, h(k)); } catch (e) {} }
    try { ms.playbackState = 'playing'; } catch (e) {}
  }
  keysOff() {
    const ms = navigator.mediaSession; if (ms) for (const act of ['play', 'pause', 'stop', 'nexttrack', 'previoustrack', 'seekforward', 'seekbackward']) { try { ms.setActionHandler(act, null); } catch (e) {} }
    if (this.au) { const u = this.au.src; this.au.pause(); this.au.removeAttribute('src'); this.au.load(); URL.revokeObjectURL(u); this.au = null; }
  }
  /* لوحة المفاتيح / ريموت بلوتوث يرسل أزرار */
  key(e) {
    if (e.type !== 'keydown') return true;
    const k = String(e.key || ''), wz = this.lrn && this.lrn.step < 3, ar = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
    const raw = { MediaPlayPause: 'ms:pp', MediaPlay: 'ms:pp', MediaPause: 'ms:pp', MediaStop: 'ms:stop', MediaTrackNext: 'ms:next', MediaTrackPrevious: 'ms:prev', MediaFastForward: 'ms:fwd', MediaRewind: 'ms:rew' }[k] || 'key:' + (k === ' ' || k === 'Spacebar' ? 'Space' : k.length === 1 ? e.code : k);
    if (!RAW_OK.test(raw) || /^key:(Control|Shift|Alt|Meta|Tab|CapsLock|Unidentified|Dead|Process|F\d+|Audio|Volume)/.test(raw)) return true;
    /* الأسهم داخل اللوحة: يمين/يسار/فوق/تحت على شكلها */
    if (ar && this.top() && !wz && !this.mapped(raw)) { e.preventDefault(); const n = performance.now(); if (e.repeat && n - (this._arT || 0) < 130) return true; this._arT = n; this.sigN++; this.nav2(ar[0], ar[1]); return true; }
    if (!wz && !this.mean(raw)) { if (e.code === 'KeyR') this.center(); return true; }
    e.preventDefault(); if (!e.repeat) this.sig(raw, 'key'); return true;
  }
  /* يد تحكم أو ريموت بلوتوث يطلع كيد تحكم */
  padIn(pad, dt) {
    const T = this.top(), wz = this.lrn && this.lrn.step < 3, Q = PAD(), gp = Q && Q.live(); let used = Math.hypot(pad.mx, pad.my) + Math.hypot(pad.lx, pad.ly) > 0.2;
    const first = !this.padAt; for (const i in pad.hit) { if (this.cd <= 0) this.padAt = performance.now(); break; }
    for (const i in pad.hit) {
      const n = +i, d = { 12: [0, -1], 13: [0, 1], 14: [-1, 0], 15: [1, 0] }[n], raw = 'pad:' + n; used = true;
      if (wz || this.mapped(raw)) { this.sig(raw, 'pad'); continue; }
      if (n === 8) { this._vh = 0; continue; }
      if (this.cd > 0) { if (n === 0) this.cd = 0.0001; continue; }
      if (T === 'map') { if (n === 0 || n === 1 || n === 9) { this.sigN++; this.tick('back'); this.up(); this.mute(); } continue; }
      if (!T) { if (this.padRoom(n)) this.sigN++; else if (!d) this.sig(raw, 'pad'); if (!this.on) return; continue; }
      /* داخل القوائم: B خطوة لورا على طول، وLB/RB الزر السابق والتالي */
      if (d) { this.sigN++; this.nav2(d[0], d[1]); } else if (n === 1) { this.sigN++; this.refs(); this.tick('back'); if (this.cur === 'conf') this.cf = null; this.act('back'); } else if (n === 4 || n === 5) { this.sigN++; this.nav(n === 5 ? 1 : -1); } else this.sig(raw, 'pad');
      if (!d) this.mute(); if (!this.on) return;
    }
    if (used) { if (first && this.cd <= 0) this.say('🎮 يدك شغّالة. زر ⧉ يطلّع لك وش يسوي كل زر', 6500); if (this.cd <= 0 || this.padAt) this.padAt = performance.now(); }
    /* ⧉: ضغطة = خريطة الأزرار قدّام عينك، ومطوّل = وسّط النظر */
    if (this._vh >= 0) { if (gp && gp.buttons[8].pressed) { this._vh += dt; if (this._vh > 0.6) { this._vh = -1; this.sigN++; if (this.top()) this.shut(); this.tick('sel'); this.center(); this.say('🎯 صار قدامك هو قدام شخصيتك', 1800); } } else { this._vh = -1; if (this.cd <= 0 && T !== 'ask') { this.sigN++; this.tick('sel'); this.mapGo(); } } }
    if (T === 'map') { if (gp) this.mapLit(gp); pad.mx = pad.my = 0; }
    else if (T) {
      const x = pad.mx, y = pad.my, on = Math.max(Math.abs(x), Math.abs(y)) > 0.5;
      if (on && !wz && (this._stT = (this._stT || 0) - dt) <= 0) { const h = Math.abs(x) > Math.abs(y); this.sigN++; this.nav2(h ? Math.sign(x) : 0, h ? 0 : Math.sign(y)); this._stT = this._stH ? 0.14 : 0.38; this._stH = true; }
      if (!on) { this._stH = false; this._stT = 0; } pad.mx = pad.my = 0;
    } else {
      /* العصا اليمين: لفّة ٣٠ درجة كل دفعة (ما تدوّخ)، وفوق وتحت تمشّي صفحة المتصفح */
      const g = this.gz || {}, a = pad.lx; if (Math.abs(a) > 0.6 && Math.abs(a) > Math.abs(pad.ly)) { if (!this._sn) { this._sn = true; this.yo = wrapA(this.yo - Math.sign(a) * Math.PI / 6); this.tick('nav'); } } else if (Math.abs(a) < 0.3) this._sn = false;
      if (this.wb.live && (g.k === 'web' || g.k === 'rail') && Math.abs(pad.ly) > 0.08) this.wb.cs.wheel(Math.round(pad.ly * 1400 * dt));
    }
    pad.hit = {}; pad.lx = pad.ly = pad.zoom = 0;
  }
  /* برّا القوائم: الزر يسوي شي بالمكان. false = المعنى العادي (A اختيار، B رجوع، ☰ القائمة) */
  padRoom(n) {
    const L = this.L, g = this.gz || {}, W = this.wb, web = W.live && (g.k === 'web' || g.k === 'rail');
    if (web) {
      if (n === 2) { this.tick('sel'); this.stk = []; this.km = true; W.act('wb:kb'); return true; }
      const k = { 3: 'wb:bar', 4: 'wb:bk', 5: 'wb:fw', 7: 'wb:sp', 14: 'wb:rw-', 15: 'wb:ff+' }[n]; if (k) { this.tick('sel'); if (n === 3) this.km = true; W.act(k); return true; }
      if (n === 12 || n === 13) { W.scroll(n === 13 ? 1 : -1); return true; } return false;
    }
    if (L.media && (n === 7 || (n > 11 && n < 16))) { this.tick('sel'); this.act('vd:' + { 7: 'pp', 12: 'v+', 13: 'v-', 14: '-10', 15: '10' }[n]); return true; }
    if (n === 0) { if (g.k === 'dock' || g.k === 'mate' || g.k === 'seat' || g.k === 'floor') return false; this.tick('sel'); L.toggleSit(); return true; }
    const q = { 2: 'wave', 3: 'heart', 4: 'hold', 5: 'hug' }[n]; if (q) { this.tick('sel'); L.doGest(q); return true; }
    if (n === 6 && L.botOn && L.talk) { this.tick('sel'); L.talk.listen(); return true; }
    if (n === 11) { this.tick('sel'); L.setCinema(!L.cinT); return true; }
    return false;
  }
  padKeys() {
    const L = this.L, g = this.gz || {}, sit = !!(L.me.sit || L.me.floor || L.me.lie);
    if (this.wb.live && (g.k === 'web' || g.k === 'rail')) return [['A', 'اضغط اللي تطالعه'], ['R', 'انزل واطلع'], ['X', 'اكتب'], ['Y', 'أزرار المتصفح'], ['LB RB', 'السابقة والتالية'], ['RT', 'شغّل / وقّف'], ['◀ ▶', 'رجّع وقدّم']];
    const l = [['L', 'امشِ'], ['R', 'لف يمين ويسار'], ['A', sit ? 'قوم' : 'روح للي تطالعه / اجلس'], ['B', 'رجوع'], ['X', 'لوّح'], ['Y', 'أرسل قلب'], ['LB', 'امسك يده'], ['RB', 'ضمّة']];
    if (L.media) l.push(['RT', 'شغّل / وقّف الفيلم'], ['✚', 'الوقت والصوت']); if (L.botOn) l.push(['LT', 'كلّم بصوتك']); l.push(['R3', 'وضع السينما']); return l;
  }
  padOn() { return !!this.padAt && performance.now() - this.padAt < 60000 && !!(PAD() && PAD().on); }
  mute() { const Q = PAD(); if (Q) Q.quiet(); }
  mapGo() { if (!PAD()) return; if (this.top() === 'map') { this.up(); return; } this._inM = !!this.top(); this.mute(); this.km = true; this.go('map'); }
  pMap() { this._mk = ''; const l = this._inM ? MAP_MENU : this.padKeys(); this.show('map', { title: this._inM ? '🎮 يدك داخل القوائم' : '🎮 وش يسوي كل زر؟', map: [...l, ...MAP_END].slice(0, 13), pad: { on: [], ax: [0, 0, 0, 0], lt: 0, rt: 0 }, rows: [[{ k: 'back', t: '✓ فهمت (A أو B)' }]] }, 1.5, 0.05); }
  /* وأنت فاتح الخريطة: اضغط أي زر يضوي لك مكانه وسطره */
  mapLit(gp) {
    const c = this.cards.map; if (!c || !c.spec || !c.spec.pad) return; const D = c.spec.pad, q = (v) => Math.round((v || 0) * 3) / 3; let k = '';
    for (let i = 0; i < 17; i++) { D.on[i] = !!gp.buttons[i].pressed; k += D.on[i] ? 1 : 0; } for (let i = 0; i < 4; i++) { D.ax[i] = q(gp.axes[i]); k += D.ax[i].toFixed(1); } D.lt = q(gp.buttons[6].value); D.rt = q(gp.buttons[7].value); k += D.lt + ',' + D.rt;
    if (k !== this._mk) { const was = this._mk; this._mk = k; if (was) c.draw(); }
  }
  mapped(raw) { const M = this.lrn ? this.lrn.got : this.P.map; if (M) for (const k of MEAN) if (M[k] === raw) return k; return ''; }
  /* معنى الزر: اللي علّمته أنت أول، وبعدين المعنى العادي */
  mean(raw) { return this.mapped(raw) || RAW_DEF[raw] || ''; }
  /* كل الأزرار تمر من هنا. ضغطة وحدة ممكن توصل من طريقين (زر سماعة + لوحة مفاتيح) أو ترتد: نحسبها مرة */
  sig(raw, src) {
    if (!this.on) return; const n = performance.now(), p = this._sg, m = this.mean(raw);
    if (p && ((p.src !== src && n - p.t < 260 && p.m === m) || (p.src === src && p.raw === raw && n - p.t < 90))) return;
    const wz = this.lrn && this.lrn.step < 3; if (!m && !wz) return;
    this._sg = { raw, src, m, t: n }; this.sigN++;
    if (wz) this.learnSig(raw); else this.btn(m);
    if (this.on && this.cur === 'ctl' && this.top() === 'set') this.pCtl();
  }
  /* لمس الشاشة: يطلع زر الخروج ٤ ثواني. وبعض النظارات لها ذراع يلمس الشاشة: إذا علّمته يصير زر */
  tapScreen() {
    const x = this.L.root.querySelector('#lgVRx'); if (x) { x.classList.add('on'); clearTimeout(this._xT); this._xT = setTimeout(() => x.classList.remove('on'), 4000); }
    if (this.mapped('tap') || (this.lrn && this.lrn.step < 3)) this.sig('tap', 'tap');
  }

  /* ===== الشخص نفسه: نخفي راسه (الكاميرا داخله) ونقص الجسم فوق الرقبة، ونخفي اسمه وحلقته ===== */
  hideMe(on) {
    const m = this.L.me; this.clip = this.clip || new THREE.Plane(new V3(0, -1, 0), 0);
    if (on) {
      this._hid = []; this._mats = [];
      const real = m.real && m.real.obj;
      if (real) real.traverse((o) => { if (o.isMesh) { const om = o.material, nm = Array.isArray(om) ? om.map((x) => cloneMat(x)) : cloneMat(om); for (const x of [].concat(nm)) { x.clippingPlanes = [this.clip]; x.clipShadows = true; } this._mats.push([o, om]); o.material = nm; } });
      else if (m.h.head) m.h.head.traverse((o) => { if ((o.isMesh || o.isSprite) && o.layers.mask & 1) { this._hid.push([o, o.layers.mask]); o.layers.set(7); } });
      this._realObj = real || null;
    } else {
      for (const [o, om] of this._mats || []) { for (const x of [].concat(o.material)) x.dispose(); o.material = om; }
      for (const [o, mask] of this._hid || []) o.layers.mask = mask;
      this._mats = []; this._hid = []; this._realObj = null;
      m.tag.visible = true; m.ring.visible = true; m.spk.visible = true;
    }
  }

  /* ===== الواجهة داخل المكان ===== */
  ui() {
    const S = this.L.scene; this.cards = {};
    this.ret = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ vertexShader: RET_V, fragmentShader: RET_F, transparent: true, depthTest: false, depthWrite: false, uniforms: { uP: { value: 0 }, uOn: { value: 0 }, uW: { value: 0 } } }));
    this.ret.renderOrder = 999; this.ret.frustumCulled = false; S.add(this.ret);
    this.dock = new Dock(); S.add(this.dock.mesh); this.wb = new VrWeb(this); this.da = { y: this.hy, p: 0, t: 0 };
    this.ray = new THREE.Raycaster(); this.ray.layers.set(0);
  }
  card(id) { let c = this.cards[id]; if (!c) { c = this.cards[id] = new Card(id === 'say' ? 1.0 : id === 'calib' ? 1.4 : 1.2); c.id = id; this.L.scene.add(c.mesh); } return c; }
  /* تطلع اللوحة قدامك على بعد d، ومنخفضة شوي (down بالراديان). نفس الصفحة مرة ثانية = تحديث بمكانها بدون ما تتحرك */
  show(id, spec, d = 1.35, down = 0.12, life = 0) {
    const c = this.card(id), ui = UI.includes(id), again = ui && c.mesh.visible && c.page === this.cur, fk = id === 'hello' || id === 'calib' ? 1 : FAR[this.P.far], dr = Math.max(0.85, d * fk);
    if (ui && !again) { for (const x of UI) if (x !== id && this.cards[x]) this.cards[x].mesh.visible = false; if (id !== 'learn') this.lrn = null; }
    c.k = (dr / d) * (id === 'hello' || id === 'calib' ? 1 : this.P.sz); c.page = this.cur; if (!again) { c.hov = -1; c.foc = false; } else if (c.hov >= spec.rows.reduce((a, x) => a + x.length, 0)) c.hov = -1;
    c.draw(spec); c.mesh.visible = true; c.life = life;
    if (again) { if (this.kf) this.focus(this.near(c, this.kf.i)); return c; }
    if (ui) {
      /* لوحة جديدة: الزر اللي صادف تحت نظرك ما يشتغل لين تشيل نظرك عنه. ولو تتنقل بالأزرار يبدأ التركيز من أول زر (أو مكانك قبل) */
      this.dw.grace = 0.12; this.dw.gy = this.hy; this.dw.gp = this.hp; this.dw.gl = ''; if (!this.stk.length && !this._bk) this.anc = this.hy;
      const km = this.km, bk = this._bk || this.cur === 'conf'; this.km = false; this._bk = false; this.kf = null;
      this.place(c, dr, down); if (km) this.focus(this.near(c, bk ? this.mem[this.cur] || 0 : 0)); return c;
    }
    this.place(c, dr, down); return c;
  }
  /* أقرب زر يشتغل من هذا الرقم */
  near(c, i) { for (let d = 0; d < c.btns.length; d++) for (const j of [i + d, i - d]) if (c.btns[j] && c.btns[j].k) return j; return 0; }
  /* الرسائل باتجاه وجهك، والقوائم تبقى بنفس الاتجاه اللي انفتحت فيه (ما تلف معك كل ما دخلت صفحة) */
  place(c, d, down) {
    const p = this.cam.position, y = UI.includes(c.id) ? this.anc : this.hy, a = c.follow ? clamp(this.hp - down, -0.9, 0.5) : -down;
    c.mesh.position.set(p.x + Math.sin(y) * Math.cos(a) * d, p.y + Math.sin(a) * d, p.z + Math.cos(y) * Math.cos(a) * d); c.mesh.lookAt(p); c.d = d; c.down = down;
  }
  hide(id) { const c = this.cards[id]; if (!c) return; if (c.mesh.visible && UI.includes(id)) { this.kf = null; if (id === 'learn') this.lrn = null; } c.mesh.visible = false; c.hov = -1; c.foc = false; }
  top() { for (const id of UI) if (this.cards[id] && this.cards[id].mesh.visible) return id; return ''; }
  say(t, ms = 3200) { if (!this.on || !this.cam) return; const c = this.card('say'); c.follow = true; this.show('say', { sub: String(t).slice(0, 60), rows: [] }, 1.5, 0.42, ms / 1000); }
  /* كلام طويل (رد رفيقة القصة): لين ٥ سطور */
  sayLong(title, t, ms = 9000) {
    if (!this.on || !this.cam) return; const c = this.card('say'); c.follow = true; const lines = []; let cur = '';
    for (const w of String(t).split(/\s+/)) { if (!w) continue; if ((cur + ' ' + w).trim().length > 34 && cur) { lines.push(cur); cur = w; if (lines.length >= 5) break; } else cur = (cur + ' ' + w).trim(); }
    if (cur && lines.length < 5) lines.push(cur); this.show('say', { title: String(title).slice(0, 20), lines, rows: [] }, 1.5, 0.42, ms / 1000);
  }
  ask(kind) { this.stk = []; this.cur = 'ask'; this.km = false; this._askT = performance.now(); const L = this.L, nm = L.other ? L.other.name : 'شريكك', A = { hug: [' تبي تضمّك 🤗', ' يبي يضمّك 🤗', 'إيه، ضمّني'], kiss: [' تبي تبوسك 💋', ' يبي يبوسك 💋', 'إيه 💋'], bed: [' تبي تنام بحضنك 🛏️', ' يبيكم تنامون بحضن بعض 🛏️', 'إيه 🛏️'], hold: [' تبي تمسك يدك 🤝', ' يبي يمسك يدك 🤝', 'إيه، امسك يدي'] }[kind] || ['', '', 'إيه']; this.show('ask', { title: nm + (L.other && L.other.bot ? A[0] : A[1]), rows: [[{ k: 'askY', t: A[2] }, { k: 'askN', t: 'مو الحين' }]] }, 1.25, 0.1); }
  askOff() { this.hide('ask'); }
  /* ===== الصفحات: كل صفحة تعرف مين فتحها (stk)، ورجوع يرجّعك لها وعلى نفس الزر ===== */
  go(n) { if (this.kf) this.mem[this.cur] = this.kf.i; else delete this.mem[this.cur]; if (this.cur && this.top()) this.stk.push(this.cur); this.page(n); }
  page(n) { this.cur = n; if (n === 'web' || n === 'webx' || n === 'webgo' || n === 'webv' || n === 'kb') return this.wb.page(n); const f = { menu: 'pMenu', places: 'pPlaces', calib: 'pCalib', mate: 'pMate', set: 'pSet', snd: 'pSnd', pic: 'pPic', ctl: 'pCtl', me: 'pMe', vid: 'pVid', learn: 'pLearn', conf: 'pConf', map: 'pMap' }[n]; if (f) this[f](); }
  up() { const T = this.top(), n = this.stk.pop(); if (!T) return; if (this.kf) this.km = true; const km = this.km; this.hide(T); if (n) { this.km = km; this._bk = true; this.page(n); } else { this.cur = ''; this.km = false; } }
  shut() { this.stk = []; const T = this.top(); if (T) this.hide(T); this.cur = ''; this.km = false; }
  menu() { this.stk = []; this.mem = {}; this.page('menu'); }
  mate() { this.stk = []; this.page('mate'); }
  calib() { this.page('calib'); }
  places() { this.page('places'); }
  foot() { return this.padOn() ? '✚ تنقّل    A اختيار    B رجوع    ⧉ الأزرار' : '⏯ اختيار    ⏭ التالي    ⏮ رجوع'; }
  clock() { let t = ''; try { t = new Date().toLocaleTimeString('ar-SA-u-nu-arab', { hour: 'numeric', minute: '2-digit' }); } catch (e) {} const b = this.bat; return t + (b && Number.isFinite(b.level) ? '   🔋 ' + pct(b.level) : ''); }
  pMenu() {
    const L = this.L, m = L.me, sit = !!(m.sit || m.floor), car = !L.venue.walk, more = [];
    if (L.other) more.push({ k: 'mate', t: '💞 ' + String(L.other.name).slice(0, 14) }); if (L.media) more.push({ k: 'go:vid', t: '📺 الفيديو' }); if (L.botOn) more.push({ k: 'talk', t: '🎙️ كلّم بصوتك' }); if (this.wb.live) more.push({ k: 'wb:bar', t: '🌐 المتصفح' }); else if (L.role !== 'guest' && !L.cloud.on) more.push({ k: 'wb:on', t: '🌐 المتصفح' });
    this.show('menu', { title: '🥽 القائمة', sub: this.clock(), foot: this.foot(), rows: [
      [{ k: car ? '' : 'sit', t: sit ? '🧍 قوم' : '🛋️ اجلس' }, { k: 'wave', t: '👋 لوّح' }, { k: 'heart', t: '💗 قلب' }, { k: 'laugh', t: '😄 ضحكة' }],
      [{ k: 'hug', t: '🤗 ضمّة', on: L.myHug > performance.now() }, { k: 'hold', t: '🤝 امسك يده', on: !!L.myHold }, { k: 'cin', t: '🎬 سينما', on: !!L.cinT }, { k: 'places', t: '🗺️ المكان' }],
      ...(more.length ? [more] : []),
      [{ k: 'go:set', t: '⚙️ الإعدادات' }, { k: 'center', t: '🎯 وسّط النظرة' }, { k: 'close', t: '✕ سكّر' }, { k: 'exit', t: '🚪 اطلع' }],
    ] }, 1.3, 0.16);
  }
  pPlaces() { const L = this.L, rows = []; let row = []; for (const p of PLACES) { row.push({ k: 'pl:' + p.k, t: p.ic + ' ' + p.nm, on: L.venueK === p.k }); if (row.length === 3) { rows.push(row); row = []; } } if (row.length) rows.push(row); rows.push([{ k: 'back', t: '↩︎ رجوع' }]); this.show('places', { title: 'وين نكون؟', rows, foot: this.foot() }, 1.3, 0.16); }
  pCalib() {
    const P = this.P;
    this.show('calib', { title: '👓 ضبط العدسة', sub: 'الخطوط لازم تكون مستقيمة وصورة وحدة واضحة', grid: true, rows: [
      this.adj('in', 'الجوال ' + AR(String(+P.inch.toFixed(2))) + ' إنش'), this.adj('sp', 'بين العدسات ' + AR(P.sep) + ' مم'), this.adj('zm', 'الحجم ' + pct(P.zoom)),
      [{ k: 'ln0', t: 'خفيف', on: P.lens === 0 }, { k: 'ln1', t: 'وسط', on: P.lens === 1 }, { k: 'ln2', t: 'قوي', on: P.lens === 2 }, { k: 'fix', t: P.fix ? 'التصحيح: شغّال' : 'التصحيح: طافي' }],
      [{ k: 'reset', t: '↺ الأصل' }, { k: 'back', t: '✓ تم' }],
    ] }, 1.45, 0.05);
  }
  pMate() { const L = this.L, nm = L.other ? L.other.name : 'شريكك'; this.show('mate', { title: nm, foot: this.foot(), rows: [[{ k: 'hug', t: '🤗 ضمّة', on: L.myHug > performance.now() }, { k: 'hold', t: '🤝 امسك يده', on: !!L.myHold }, { k: 'kiss', t: '💋 بوسة', on: L.myKiss > performance.now() }], [{ k: 'bed', t: '🛏️ السرير', on: L.myBed > performance.now() }, { k: 'wave', t: '👋 لوّح' }, { k: 'heart', t: '💗 قلب' }, { k: 'close', t: '✕ سكّر' }]] }, 1.0, 0.2); }
  adj(k, t) { return [{ k: k + '+', t: '＋' }, { k: '', t, w: 1.7 }, { k: k + '-', t: '－' }]; }
  tg(k, t, on) { return { k, t: t + (on ? ': شغّال' : ': طافي'), on }; }
  bk() { return [{ k: 'back', t: '↩︎ رجوع' }]; }
  sset(title, rows, sub, down = 0.14) { this.show('set', { title, sub, rows, foot: this.foot() }, 1.3, down); }
  pSet() {
    this.sset('⚙️ الإعدادات', [
      [{ k: 'go:snd', t: '🔊 الصوت' }, { k: 'go:pic', t: '🌈 الصورة' }, { k: 'go:ctl', t: '🎮 التحكم' }],
      [{ k: 'go:me', t: '🤍 أنا' }, { k: 'places', t: '🗺️ المكان' }, { k: 'calib', t: '👓 العدسة' }],
      [{ k: 'go:rst', t: '↺ رجّع الأصل' }, ...this.bk()]]);
  }
  pSnd() {
    const P = this.P, L = this.L;
    this.sset('🔊 الصوت', [
      [{ k: 'tg:mic', t: '🎙️ المايك: ' + (!L.mic ? 'مو مفعّل' : L.muted ? 'ساكت' : 'شغّال'), on: !!L.mic && !L.muted }, this.tg('tg:sp', 'صوت مجسّم', !!L.spatial)],
      this.adj('vm', 'صوت ' + (L.other ? L.other.name : 'شريكك') + ' ' + pct(P.vm)), this.adj('va', 'أصوات المكان ' + pct(P.va)),
      [{ k: 'am', t: '🔈 المخرج: ' + L.snd.label() }, this.tg('tg:snd', 'صوت الأزرار', !!P.snd)], this.bk()]);
  }
  pPic() {
    const P = this.P;
    this.sset('🌈 الصورة', [
      this.adj('br', 'السطوع ' + pct(P.br)), this.adj('sz', 'حجم القوائم ' + pct(P.sz)),
      [{ k: 'cy:qm', t: 'الوضوح: ' + QM_NM[P.qm] }, { k: 'cy:far', t: 'القوائم: ' + FAR_NM[P.far] }],
      [{ k: 'cy:vg', t: 'راحة المشي: ' + VG_NM[P.vg] }, { k: 'calib', t: '👓 العدسة' }], this.bk()]);
  }
  pCtl() {
    const P = this.P;
    this.sset('🎮 التحكم', [
      [this.tg('tg:dwell', 'الاختيار بالنظر', !!P.dwell), { k: 'cy:dw', t: 'مدة النظر: ' + AR(P.dw) + ' ث' }],
      [{ k: 'learn', t: '🎧 علّم أزرار النظارة' }, { k: 'center', t: '🎯 وسّط النظرة' }],
      ...(PAD() && PAD().on ? [[{ k: 'go:map', t: '🎮 وش يسوي كل زر بيدك' }]] : []),
      [{ k: 'cy:dk', t: '☰ مكان الأزرار السريعة: ' + DK_NM[P.dk] }], this.bk()], this._sg ? 'آخر زر وصل: ' + rawNm(this._sg.raw) : 'ما وصل أي زر من السماعة للحين');
  }
  pMe() {
    const L = this.L, m = L.me, k = L.lookObj(), car = !L.venue.walk;
    this.sset('🤍 أنا', [
      [{ k: 'cy:hug', t: '🤗 يديني بالضمّة: ' + HAND_N[k.hug] }], [{ k: 'cy:kis', t: '💋 يديني بالبوسة: ' + HAND_N[k.kis] }],
      [{ k: car ? '' : 'sit', t: m.sit || m.floor ? '🧍 قوم' : '🛋️ اجلس' }, { k: 'cin', t: '🎬 سينما', on: !!L.cinT }], this.bk()]);
  }
  pVid() {
    const L = this.L, m = L.media, N = L.film, w = () => { const t = Math.max(0, m.time | 0), d = m.dur | 0, h = (x) => (x >= 3600 ? (x / 3600 | 0) + ':' + String((x % 3600) / 60 | 0).padStart(2, '0') : x / 60 | 0) + ':' + String(x % 60).padStart(2, '0'); return h(t) + (d ? ' من ' + h(d) : ''); }; if (!m) { this.up(); return; }
    const R = [[{ k: 'vd:60', t: '⏩ دقيقة' }, { k: 'vd:10', t: '⏩ ١٠ ث' }, { k: 'vd:pp', t: m.paused ? '▶ كمّل' : '⏸ وقّف', on: true, w: 1.3 }, { k: 'vd:-10', t: '⏪ ١٠ ث' }, { k: 'vd:-60', t: '⏪ دقيقة' }]];
    if (m.vol) R.push(this.adj('vd:v', 'صوت الفيلم ' + Math.round(m.vol() * 100) + '٪')); if (N && m.own && N.has()) R.push([this.tg('vd:s', '💬 الترجمة', N.K.on), { k: 'vd:z', t: 'الخط: ' + N.sizeName() }]);
    R.push([{ k: 'cin', t: '🎬 سينما', on: !!L.cinT }, { k: 'back', t: '↩︎ رجوع' }]); this.sset((N && m.own && N.name) || '📺 الفيديو', R, L.ovOn ? 'صورة هالموقع ما تبان داخل النظارة، بس صوته. جرّب فيلم من جهازك' : w());
  }
  /* سؤال تأكيد قبل شي ما ينرجع بسهولة */
  sure(title, sub, yes, fn) { this.cf = { title, sub, yes, fn }; this.mem.conf = 1; this.go('conf'); }
  pConf() { const c = this.cf; if (!c) return; this.show('conf', { title: c.title, sub: c.sub, rows: [[{ k: 'cfY', t: c.yes }, { k: 'back', t: 'لا، كمّل' }]] }, 1.3, 0.12); }
  /* ===== «علّم أزرار النظارة»: نطلب منك كل زر، ونحفظ اللي وصل فعلاً من سماعتك ===== */
  pLearn() {
    const w = this.lrn || (this.lrn = { step: 0, t: 15, got: {}, msg: '' }), N = [['الاختيار', '⏯'], ['التالي', '⏭'], ['الرجوع', '⏮']][w.step];
    /* وقت التعلّم الأزرار كلها تنقرا، فـ«تخطّى» و«إلغاء» بالنظر */
    if (N) { this.km = false; this.kf = null; this.show('learn', { title: AR(w.step + 1) + ' من ٣: اضغط زر ' + N[0], lines: ['عادةً ' + N[1] + ' بالسماعة اللي بالنظارة', w.msg || 'أنتظر الزر… ' + AR(Math.max(0, Math.ceil(w.t))), '', ''], rows: [[{ k: 'wz:skip', t: 'ما عندي — تخطّى' }, { k: 'back', t: 'إلغاء' }]] }, 1.3, 0.12); return; }
    const any = MEAN.some((k) => w.got[k]);
    this.show('learn', { title: any ? '✓ هذي أزرارك' : 'ما وصلني أي زر', lines: any ? ['اختيار', 'التالي', 'رجوع'].map((t, i) => t + ' ← ' + (w.got[MEAN[i]] ? rawNm(w.got[MEAN[i]]) : 'ما وصل')) : ['تأكد إن بلوتوث النظارة موصول بالجوال', 'وجرّب مرة ثانية. النظر يشتغل دايماً'], rows: [[...(any ? [{ k: 'wz:save', t: '✓ احفظ' }] : []), { k: 'wz:again', t: '↺ من جديد' }, { k: 'back', t: 'إلغاء' }]] }, 1.3, 0.12);
    if (any && w.keys && !this.kf) this.focus(0);
  }
  learnSig(raw) {
    const w = this.lrn; if (!w || w.step > 2) return;
    if (MEAN.some((k) => w.got[k] === raw)) { this.tick('no'); w.msg = rawNm(raw) + ' اخترته قبل — اضغط زر ثاني'; w.mt = 2.5; w.t = Math.max(w.t, 8); this.pLearn(); return; }
    w.got[MEAN[w.step]] = raw; w.keys = true; this.tick('sel'); this.wzNext();
  }
  wzNext() { const w = this.lrn; w.step++; w.t = 15; w.msg = ''; this.cards.learn.page = ''; this.pLearn(); }

  /* أمر من زر لوحة أو زر النظارة */
  act(k) {
    const L = this.L, P = this.P; if (!k || k === 'noop' || !this.on) return;
    /* تغيير إعداد: نحفظه، نطبّقه، ونحدّث نفس الصفحة بمكانها */
    const chg = (f, lens) => { f(); vrSave(P); if (lens) this.lensDirty = true; this.applyP(); this.page(this.cur); }, away = (f) => { this.shut(); f(); };
    if (k === 'back') { if (this.top() === 'ask') { this.act('askN'); return; } if (!this.stk.length && (this.cur === 'calib' || this.cur === 'places')) this.stk.push('menu'); this.up(); return; }
    if (k === 'close') return this.shut();
    if (k.startsWith('wb:') || k.startsWith('kb:')) return this.wb.act(k);
    if (k === 'menu') return this.menu();
    if (k === 'talk') return away(() => { if (L.talk) L.talk.listen(); });
    if (k === 'exit') return this.sure('🚪 تطلع من النظارة؟', 'ترجع للشاشة العادية', 'إيه، اطلع', () => this.stop());
    if (k === 'cfY') { const c = this.cf; this.cf = null; if (c) c.fn(); return; }
    if (k === 'center') return away(() => { this.center(); this.say('🎯 صار قدامك هو قدام شخصيتك', 2000); });
    if (k === 'calib' || k === 'places' || k === 'mate') return this.go(k);
    if (k === 'learn') { this.lrn = null; return this.go('learn'); }
    if (k === 'go:rst') return this.sure('↺ ترجّع الإعدادات للأصل؟', 'ضبط العدسة يبقى مثل ما هو', 'إيه، رجّعها', () => { Object.assign(P, prefs({}), { map: null }); vrSave(P); this.applyP(); this.up(); this.say('↺ رجعت الإعدادات للأصل', 2200); });
    if (k === 'go:map') this._inM = false; if (k.startsWith('go:')) return this.go(k.slice(3));
    if (k.startsWith('pl:')) return away(() => L.setPlace(k.slice(3)));
    if (k === 'askY') { this.shut(); const y = L.$('#lgAskY'); if (y) y.click(); return; }
    if (k === 'askN') { this.shut(); L.askOff(); return; }
    if (k === 'sit') return away(() => L.toggleSit());
    if (k === 'cin') return away(() => L.setCinema(!L.cinT));
    if (k === 'wave' || k === 'heart' || k === 'laugh' || k === 'hug' || k === 'hold' || k === 'kiss' || k === 'bed') return away(() => L.doGest(k));
    if (k.startsWith('vd:')) { const m = L.media, q = k.slice(3), N = L.film; if (!m) return this.up(); if (q === 'pp') L.mediaCtl('toggle'); else if (q === 'v+' || q === 'v-') { if (m.vol) m.vol(m.vol() + (q === 'v+' ? 0.1 : -0.1)); } else if (q === 's') N.subOn(); else if (q === 'z') N.subSize(); else if (/^-?\d+$/.test(q)) L.mediaCtl('seek', m.time + +q); setTimeout(() => { if (this.on && this.cur === 'vid' && this.top() === 'set') this.pVid(); }, q === 'pp' || /\d/.test(q) ? 260 : 0); return; }
    if (k.startsWith('wz:')) { if (k === 'wz:skip') return this.wzNext(); if (k === 'wz:again') { this.lrn = null; this.cards.learn.page = ''; this.kf = null; return this.pLearn(); } P.map = cleanMap(this.lrn && this.lrn.got); vrSave(P); this.up(); this.say('✓ انحفظت أزرار نظارتك', 2400); return; }
    /* الصوت */
    if (k === 'tg:mic') { Promise.resolve(L.toggleMic()).catch(() => {}).then(() => { if (this.on && this.cur === 'snd') this.pSnd(); }); return; }
    if (k === 'tg:sp') { L.setSpatial(!L.spatial); return this.page(this.cur); }
    if (k === 'am') { L.snd.next(); return this.page(this.cur); }
    if (k === 'tg:snd') return chg(() => { P.snd = P.snd ? 0 : 1; });
    if (k === 'vm+' || k === 'vm-') return chg(() => { P.vm = step(P.vm, k === 'vm+' ? 0.1 : -0.1, 0, 1); });
    if (k === 'va+' || k === 'va-') return chg(() => { P.va = step(P.va, k === 'va+' ? 0.1 : -0.1, 0, 1); });
    /* الصورة */
    if (k === 'br+' || k === 'br-') return chg(() => { P.br = step(P.br, k === 'br+' ? 0.1 : -0.1, 0.6, 1.6); });
    if (k === 'sz+' || k === 'sz-') return chg(() => { P.sz = step(P.sz, k === 'sz+' ? 0.05 : -0.05, 0.8, 1.3); });
    if (k === 'cy:qm') return chg(() => { P.qm = (P.qm + 1) % 3; if (!P.qm && this.st) this.st.q = 1; });
    if (k === 'cy:far') return chg(() => { P.far = (P.far + 1) % 3; this.cards.set.page = ''; this._bk = true; if (this.kf) { this.mem[this.cur] = this.kf.i; this.km = true; } });
    if (k === 'cy:vg') return chg(() => { P.vg = (P.vg + 1) % 3; });
    /* التحكم */
    if (k === 'cy:dk') return chg(() => { P.dk = (P.dk + 1) % 3; });
    if (k === 'cy:dw') return chg(() => { P.dw = next(DWS, P.dw); });
    if (k === 'tg:dwell') {
      /* ما نطفي النظر إلا لو وصلنا زر من السماعة فعلاً، عشان ما تنحبس بدون طريقة اختيار */
      if (P.dwell && !this.sigN) { this.tick('no'); this.say('ما وصلني أي زر من سماعتك للحين، فخلّيت النظر شغّال', 4200); return; }
      return chg(() => { P.dwell = P.dwell ? 0 : 1; });
    }
    /* أنا */
    if (k === 'cy:hug') { L.setMyLook({ hug: next(HUG_AT, L.lookObj().hug) }); return this.page(this.cur); }
    if (k === 'cy:kis') { L.setMyLook({ kis: next(KISS_AT, L.lookObj().kis) }); return this.page(this.cur); }
    /* العدسة */
    if (k === 'in+' || k === 'in-') return chg(() => { P.inch = step(P.inch, k === 'in+' ? 0.05 : -0.05, 4.5, 7.6); }, 1);
    if (k === 'sp+' || k === 'sp-') return chg(() => { P.sep = clamp(P.sep + (k === 'sp+' ? 1 : -1), 54, 74); }, 1);
    if (k === 'zm+' || k === 'zm-') return chg(() => { P.zoom = step(P.zoom, k === 'zm+' ? 0.03 : -0.03, 0.8, 1.25); }, 1);
    if (/^ln[012]$/.test(k)) return chg(() => { P.lens = +k[2]; }, 1);
    if (k === 'fix') return chg(() => { P.fix = P.fix ? 0 : 1; }, 1);
    if (k === 'reset') return chg(() => { Object.assign(P, { inch: guessInch(), sep: 63, lens: 1, off: 0, zoom: 1, fix: 1 }); }, 1);
  }
  /* التركيز بالأزرار: يتحرك بين أزرار اللوحة، ويبقى مكانه لين تلف راسك لزر ثاني */
  focus(i) { const c = this.cards[this.top()]; if (!c) return; this.kf = { i, y: this.hy, p: this.hp }; c.setHov(i, true); }
  nav(dir) {
    const c = this.cards[this.top()]; if (!c) return false; const A = []; c.btns.forEach((b, i) => { if (b.k) A.push(i); }); if (!A.length) return false;
    const at = A.indexOf(this.kf ? this.kf.i : c.hov); let n = at < 0 ? (dir > 0 ? 0 : A.length - 1) : at + dir;
    if (n < 0) return false; if (n >= A.length) n = 0; this.focus(A[n]); this.tick('nav'); return true;
  }
  /* أسهم أو عصا: أقرب زر بنفس الاتجاه على شكل اللوحة */
  nav2(dx, dy) {
    const c = this.cards[this.top()]; if (!c) return; const at = this.kf ? this.kf.i : c.hov, f = c.btns[at]; if (!f || !f.k) { this.nav(1); return; }
    const fx = f.x + f.w / 2, fy = f.y + f.h / 2; let best = -1, bs = 1e9;
    c.btns.forEach((b, i) => { if (!b.k || i === at) return; const x = b.x + b.w / 2 - fx, y = (b.y + b.h / 2 - fy) * c.aspect, m = x * dx + y * dy, o = Math.abs(dx ? y : x); if (m < 0.02 || (dx && o > 0.05)) return; const q = m + o * 2; if (q < bs) { bs = q; best = i; } });
    if (best >= 0) { this.focus(best); this.tick('nav'); } else if (!this.kf) this.focus(at);
  }
  /* أزرار النظارة: sel اختيار، next التالي، prev رجوع، menu القائمة */
  btn(k) {
    if (!this.on) return; const L = this.L, T = this.top(), g = this.kf && T ? this.kfG() : this.gz || {}; this.refs();
    if (this.cd > 0) { this.cd = 0.0001; return; }
    /* طلب شريكك توّه طلع: ضغطة كانت لشي ثاني ما تنحسب موافقة */
    if (T === 'ask' && performance.now() - this._askT < 800) return;
    if (k === 'menu') { this.tick(T ? 'back' : 'sel'); if (T) this.shut(); else this.menu(); return; }
    /* تطالع صفحة المتصفح: الأزرار لها */
    if (!T && this.wb.btn(k, g)) return;
    if (k === 'sel') {
      if (T) { if (g.k === 'btn' && g.key) { this.km = !!this.kf; this.tick('sel'); this.act(g.key); this.km = false; } else this.nav(1); return; }
      this.km = false; this.tick('sel');
      if (g.k === 'dock') { this.act(g.key); return; }
      if (g.k === 'mate') { this.mate(); return; }
      if (g.k === 'seat') { L.goSit(g.id, g.i); return; }
      if (g.k === 'floor') { this.walkTo(g.p); return; }
      this.menu(); return;
    }
    if (k === 'next') {
      if (T) { this.nav(1); return; }
      if (g.k === 'seat') { this.tick('sel'); L.goSit(g.id, g.i); return; }
      if (g.k === 'floor') { this.tick('sel'); this.walkTo(g.p); return; }
      this.say('⏭ يمشّيك للمكان اللي تطالعه بالأرض', 2200); return;
    }
    if (k === 'prev') {
      if (T) { if (this.kf && this.nav(-1)) return; this.tick('back'); this.act('back'); return; }
      this.tick('back');
      if (L.walk) { L.walk = null; return; }
      if (L.me.sit || L.me.floor) { L.stand(); return; }
      if (L.cinT) { L.setCinema(false); return; }
      this.say('⏯ القائمة · ⏭ امشِ · ⏮ رجوع', 2200);
    }
  }
  kfG() { const g = this._kg, c = this.cards[this.top()], b = c && c.btns[this.kf.i]; g.card = c; g.i = this.kf.i; g.key = b ? b.k : ''; g.d = c ? c.d : 1.3; return g; }
  walkTo(p) { const L = this.L; if (!L.venue.walk || L.me.sit || L.me.floor) return; if (L.myHug) L.setHug(false); const q = L.venue.clampPos({ x: p.x, z: p.z }); L.walk = { x: q.x, z: q.z }; if (L.tapFx) L.tapFx(q); }
  center() { this.yo += wrapA(this.L.me.yaw - this.hy); }

  /* ===== كل فريم ===== */
  /* من myLook: راسي = راس النظارة، والجسم يلحق الراس إذا لفّيت كثير وأنت واقف */
  look(dt) {
    const L = this.L, m = L.me;
    if (!m.look) m.look = { y: this.hy, p: this.hp };
    m.look.y = wrapA(this.hy); m.look.p = clamp(this.hp, -0.6, 0.45);
    const d = wrapA(this.hy - m.yaw), free = !m.sit && !m.floor && !L.sitTr && !(L.myHug > performance.now()) && L.venue.walk;
    if (free && m.spd < 0.2) { if (Math.abs(d) > 0.75) this._turn = true; if (this._turn) { m.yaw = wrapA(m.yaw + d * ease(4, dt)); if (Math.abs(d) < 0.12) this._turn = false; } }
    L.orbit.yaw = this.hy + Math.PI;
  }
  /* لحظة اخترتها (ضمّة، بوسة، سرير، جلسة) وهي مو قدام نظرك: غمضة خفيفة ٠٫٤ ثانية وتلقاها قدامك.
     ما نلف الدنيا حولك أبداً (اللف يدوّخ)، وإذا هي أصلاً قدامك ما يصير شي */
  blink(dt) {
    const L = this.L, m = L.me, o = L.other, B = this.bl, hk = !!(o && (L.hugOn || L.kissOn)), st = !!(m.sit && !L.sitTr);
    /* السرير: ننتظر لين يستقر الاثنين (نص ثانية)، وإلا شريكك يكمّل حركته ويطلع برا نظرك */
    B.ly = m.lieK > 0.9 && !(o && o.lie && o.lieK < 0.97) ? (B.ly || 0) + dt : 0; const bd = B.ly > 0.5;
    if (this.cd <= 0) {
      if (B.t < 0) { const w = hk && !B.hk ? 'o' : bd && !B.bd && o ? 'o' : st && !B.st ? 'b' : ''; if (w && Math.abs(wrapA(this.dirTo(w) - this.hy)) > 0.6) { B.t = 0; B.w = w; B.done = B.pl = false; } }
    }
    B.hk = hk; B.bd = bd; B.st = st; if (B.t < 0) return;
    const near = B.w === 'o' && m.lieK > 0.5, trn = (d) => { this.yo = wrapA(this.yo + d); this.hy = wrapA(this.hy + d); if (this.kf) this.kf.y = wrapA(this.kf.y + d); };
    B.t += dt; if (B.t >= 0.17 && !B.done) { B.done = true; B.q = B.h = 0; trn(wrapA(this.dirTo(B.w) - this.hy)); }
    /* بالسرير راسه يبعد ٣٠ سم بس: لما يلف نظرك تتحرك عيونك معه، فالاتجاه يتغيّر. نكمّل التصحيح والدنيا ظلام لين يثبت قدامك (بحد أقصى ١٫٦ ثانية) */
    else if (B.done && near && B.q < 0.25 && B.h < 1.6) { B.h += dt; const d = wrapA(this.dirTo('o') - this.hy); trn(d * ease(9, dt)); B.q = Math.abs(d) < 0.22 ? B.q + dt : 0; B.t = 0.17; }
    if (B.done && B.t > 0.17 && !B.pl) { B.pl = true; const c = this.cards[this.top()]; if (c) { this.anc = this.hy; this.place(c, c.d, c.down); } }
    const k = B.t < 0.17 ? 1 - B.t / 0.17 : Math.min(1, (B.t - 0.17) / 0.23); if (this.st) this.st.mat.uniforms.uBr.value = this.P.br * k; if (B.t >= 0.4) B.t = -1;
  }
  /* ثبات النظر: وأنت واقف أو جالس، تنفّس الشخصية وتمايلها ما يحرّك عيونك (حركة ما سويتها أنت = دوخة).
     نثبّت الرقبة، ولفّة الراس حولها تبقى طبيعية. إذا مشيت أو جلست أو انضمّيت نلحق الجسم بنعومة */
  steady(n, dt) {
    const L = this.L, m = L.me, q = this.sb, h = m.hugW || 0, k = m.kissW || 0, l = m.lieK || 0, go = m.spd > 0.2 || !!L.sitTr || this.cd > 0 || Math.abs(h - q.h) + Math.abs(k - q.k) + Math.abs(l - q.l) > 1e-4;
    q.h = h; q.k = k; q.l = l; if (!q.on || n.distanceToSquared(q.v) > 0.36) { q.v.copy(n); q.o.set(0, 0, 0); q.on = true; return; }
    if (go) { q.o.multiplyScalar(1 - ease(5, dt)); q.v.copy(n).add(q.o); }
    else { const d = n.distanceTo(q.v), z = h > 0.01 || k > 0.01 || l > 0 ? 0.03 : 0.05; if (d > z) q.v.lerp(n, ((d - z) / d) * ease(2 + 60 * (d - z), dt)); q.o.copy(q.v).sub(n); }
    n.copy(q.v);
  }
  /* نفس الغمضة لشي ثاني (مثل الشاشة لما ينفتح المتصفح)، إذا كان بعيد عن نظرك */
  face(w) { const B = this.bl; if (B.t < 0 && Math.abs(wrapA(this.dirTo(w) - this.hy)) > 0.4) { B.t = 0; B.w = w; B.done = B.pl = false; } }
  /* العين بالنسبة للرقبة: راسك ثابت = تثبت (هزّة راس الشخصية مع الكلام والنفَس ما تحرّك نظرك). تلف راسك = تلحق طبيعي.
     بالضمّة والبوسة والسرير والمشي نترك حركة الجسم مثل ما هي */
  neckEye(e, q, dt) {
    const L = this.L, m = L.me, N = this.ne || (this.ne = { on: false, v: new V3(), q: new THREE.Quaternion(), i: new THREE.Quaternion() });
    const w = q.angleTo(N.q) / Math.max(dt, 1e-3), free = !N.on || m.spd > 0.2 || !!L.sitTr || this.cd > 0 || (m.hugW || 0) > 0.01 || (m.kissW || 0) > 0.01 || (m.lieK || 0) > 0; N.q.copy(q);
    e.applyQuaternion(N.i.copy(q).invert()); if (free) { N.v.copy(e); N.on = true; } else N.v.lerp(e, ease(w > 0.35 ? 8 : 0.3, dt)); e.copy(N.v).applyQuaternion(q);
  }
  /* اتجاه شريكك (o) من عندك، أو اتجاه جسمك بالجلسة (b)، أو الشاشة (t) */
  dirTo(w) {
    const m = this.L.me, o = this.L.other, tv = w === 't' && this.L.findK('tv'), e = this.eye || m.pos; if (tv) return Math.atan2(tv.o.x - e.x, tv.o.z - e.z); if (w === 'b' || !o) return m.yaw;
    if (m.lieK > 0.5 && this.eye && o.real && o.real.bones.Bip01_Head) { o.real.bones.Bip01_Head.getWorldPosition(_e3); return Math.atan2(_e3.x - this.eye.x, _e3.z - this.eye.z); }
    return Math.atan2(o.pos.x - m.pos.x, o.pos.z - m.pos.z);
  }
  /* بعد كاميرا اللعبة: نحط الكاميرا بعيون الشخصية واتجاه الراس من الجوال */
  pose(dt) {
    const L = this.L, m = L.me, cam = L.cam, H = this.head;
    this.t += dt;
    if (m.real && this._realObj !== m.real.obj) { this.hideMe(false); this.hideMe(true); }
    if (H.ok) {
      this.hq.copy(H.q);
      /* الحساس انفتح من جديد: اتجاهه يبدأ من مكان ثاني، فنعوّض الفرق وما تنط الدنيا حولك */
      if (this._ep !== H.ep) { if (this._ep && this.cd <= 0) { _f.set(0, 0, -1).applyQuaternion(H.q); this.yo = wrapA(this.hy - Math.atan2(_f.x, _f.z)); } this._ep = H.ep; }
    }
    this.blink(dt);
    /* البوسة: كأن عيونك نص مسكّرة (الإضاءة تنعم شوي) */
    if (this.st && this.bl.t < 0) this.st.mat.uniforms.uBr.value = this.P.br * (1 - 0.22 * (m.kissW || 0));
    /* لفّة التوسيط حوالين المحور العمودي */
    this.yq.setFromAxisAngle(_up, this.yo); cam.quaternion.copy(this.yq).multiply(this.hq);
    const f = _f.set(0, 0, -1).applyQuaternion(cam.quaternion); this.hy = Math.atan2(f.x, f.z); this.hp = Math.asin(clamp(f.y, -1, 1));
    if (this.cd > 0) { this.cd -= dt; this.center(); if (this.cd <= 0) { this.hide('hello'); this.say(H.ok ? '✨ جاهز — ⏯ للقائمة، أو طالع زر ☰ بالزاوية' : 'ما وصلتني حركة الجوال 😕 — جرّب تطلع وتدخل', 3600); if (H.ok && !this.P.tip) { this.P.tip = 1; vrSave(this.P); clearTimeout(this._tpT); this._tpT = setTimeout(() => { if (this.on && !this.top()) this.say('⚙️ جديد: القائمة ← الإعدادات، كلها من داخل النظارة', 5200); }, 4200); } } else if (this.cards.hello) { const c = this.cards.hello; c.spec.sub = 'نبدأ بعد ' + AR(Math.ceil(this.cd)) + ' … الشاشة بالعرض'; c.draw(); } }
    /* العين: بين عيني الشخصية الواقعية، أو عيون الشخصية العادية — والارتفاع ينعّم شوي (هزّة المشي) */
    const e = _e2; let have = false;
    if (m.real) { const b = m.real.bones; if (b.Bip01_LEye && b.Bip01_REye) { b.Bip01_LEye.getWorldPosition(e); e.add(b.Bip01_REye.getWorldPosition(_e3)).multiplyScalar(0.5); have = true; } }
    if (!have && m.face && m.face.eyes) { m.face.eyes[0].getWorldPosition(e); e.add(m.face.eyes[1].getWorldPosition(_e3)).multiplyScalar(0.5); have = true; }
    if (!have) e.set(m.pos.x, m.sit ? 1.2 : 1.62, m.pos.z);
    { const nk = have && m.real && m.real.bones.Bip01_Neck; if (nk) { nk.getWorldPosition(_nk); e.sub(_nk); this.neckEye(e, cam.quaternion, dt); this.steady(_nk, dt); e.add(_nk); } }
    /* لما تنزّل راسك عيونك تتقدّم شوي (مثل الإنسان)، فتشوف صدرك ورجولك مو فتحة رقبتك */
    _f.set(Math.sin(this.hy), 0, Math.cos(this.hy)); e.addScaledVector(_f, 0.03 + 0.12 * clamp((-this.hp - 0.35) / 0.75, 0, 1) * (1 - Math.max(m.hugW || 0, m.kissW || 0, m.lieK || 0)));
    /* الضمّة: راس شريكك جنب راسك، فنرجّع العين شوي لورا وفوق عشان ما تدخل داخل طرحته أو شعره */
    const hw = m.hugW || 0; if (hw > 0.01) { e.x -= Math.sin(m.yaw) * 0.15 * hw; e.z -= Math.cos(m.yaw) * 0.15 * hw; e.y += 0.04 * hw; }
    this.clear(e, dt);
    if (!this.eye) this.eye = e.clone(); else { this.eye.x = e.x; this.eye.z = e.z; this.eye.y += (e.y - this.eye.y) * ease(m.spd > 0.3 ? 9 : 22, dt); }
    cam.position.copy(this.eye); cam.updateMatrixWorld(true);
    this.cam.position.copy(cam.position); this.cam.quaternion.copy(cam.quaternion); this.cam.updateMatrixWorld(true);
    /* قص الجسم فوق الرقبة (عشان ما نشوف داخل الراس) */
    if (m.real && m.real.bones.Bip01_Neck) { m.real.bones.Bip01_Neck.getWorldPosition(_e3); this.clip.constant = _e3.y + 0.035 - (m.lieK > 0.3 ? 0 : 0.13 * (m.kissW || 0)); }
    m.tag.visible = false; m.ring.visible = false; m.spk.visible = false; if (L.other) L.other.tag.visible = false;
    this.uiTick(dt);
  }
  uiTick(dt) {
    const L = this.L, m = L.me, cam = this.cam;
    this.dockTick(dt);
    /* لوحة الرسائل تلحق نظرك بنعومة، وتختفي بعد وقتها */
    for (const c of Object.values(this.cards)) {
      if (!c.mesh.visible) continue;
      if (c.life > 0 && (c.life -= dt) <= 0) { c.mesh.visible = false; continue; }
      if (c.follow) { const p = cam.position, y = this.hy, a = clamp(this.hp - c.down, -0.9, 0.5); _t.set(p.x + Math.sin(y) * Math.cos(a) * c.d, p.y + Math.sin(a) * c.d, p.z + Math.cos(y) * Math.cos(a) * c.d); c.mesh.position.lerp(_t, ease(4, dt)); c.mesh.lookAt(p); }
      else if (c.id !== 'hello') { const dx = c.mesh.position.x - cam.position.x, dz = c.mesh.position.z - cam.position.z; if (Math.abs(wrapA(Math.atan2(dx, dz) - this.hy)) > 1.25 || Math.abs(Math.hypot(dx, dz) - c.d * Math.cos(c.down)) > 0.7) { this.anc = this.hy; this.place(c, c.d, c.down); } }
    }
    /* فيه قائمة مفتوحة: الرسالة تطلع فوقها، ما تغطّي أزرارها */
    { const T = this.top(), c = T && this.cards[T], q = this.cards.say; if (c && q && q.mesh.visible) { q.mesh.quaternion.copy(c.mesh.quaternion); q.mesh.position.copy(c.mesh.position).addScaledVector(_t.set(0, 1, 0).applyQuaternion(c.mesh.quaternion), (c.mesh.scale.y + q.mesh.scale.y) / 2 + 0.03); } }
    if ((this._hb += dt) > 1) { this._hb = 0; this.beat(); }
    if (this.lrn && this.lrn.step < 3 && this.top() === 'learn') { const w = this.lrn, a = Math.ceil(w.t); w.t -= dt; if (w.mt > 0 && (w.mt -= dt) <= 0) { w.msg = ''; this.pLearn(); } else if (w.t <= 0) this.wzNext(); else if (Math.ceil(w.t) !== a && !w.msg) this.pLearn(); }
    if (this.cards.hello && this.cards.hello.mesh.visible) this.place(this.cards.hello, 1.6, 0);
    /* النظر: وش اللي قدامك؟ */
    let g = this.gaze();
    /* تتنقل بالأزرار: التركيز يبقى على زره، ويرجع للنظر لما تلف راسك فعلاً لزر ثاني (٧ درجات، والانحراف البطيء ما ينحسب) */
    if (this.kf) {
      const K = this.kf, c = this.cards[this.top()];
      if (!c || !c.btns[K.i] || !c.btns[K.i].k) this.kf = null;
      else { const e = ease(0.4, dt); K.y += wrapA(this.hy - K.y) * e; K.p += (this.hp - K.p) * e; const mv = Math.hypot(wrapA(this.hy - K.y), this.hp - K.p); if (mv > 0.12 && (g.k === 'btn' || mv > 0.4)) this.kf = null; else g = this.kfG(); }
    }
    this.gz = g; this.wb.tick(dt, g);
    for (const id in this.cards) { const c = this.cards[id]; if (c.mesh.visible) c.setHov(g.k === 'btn' && g.card === c ? g.i : -1, !!g.kf); }
    this.dock.setHov(g.k === 'dock' ? g.i : -1);
    const D = this.dw, need = g.k && !g.kf && DW[g.k] && (g.k === 'btn' || g.k === 'dock' || !this.padOn()) ? this.wb.need(g, this.P.dw) : 0, dwOn = this.P.dwell || !this.sigN || (this.lrn && this.lrn.step < 3);
    /* الأرض: نفس الهدف ما دام نظرك ضمن ٤٠ سم منه (هزّة الراس ما تصفّر العدّاد) */
    let key = g.k === 'btn' ? 'b:' + g.card.id + ':' + g.key : g.k === 'dock' ? 'd:' + g.key : g.k === 'seat' ? 's:' + g.id + g.i : g.k === 'web' ? this.wb.key(g) : g.k;
    if (g.k === 'floor') { if (D.fp && D.k.startsWith('f:') && Math.hypot(g.p.x - D.fp.x, g.p.z - D.fp.z) < 0.4) key = D.k; else { D.fp = { x: g.p.x, z: g.p.z }; key = 'f:' + (++D.n || (D.n = 1)); } }
    if (key !== D.k) { D.k = key; D.t = 0; if (D.lock && D.lock !== key) D.lock = ''; }
    /* لوحة توّها طلعت: نقفل بس الزر اللي كان تحت نظرك لحظتها. لو انتقلت لزر ثاني بسرعة يشتغل عادي */
    const mvd = Math.hypot(wrapA(this.hy - D.gy), this.hp - D.gp) > 0.07; if (D.grace > 0) { D.grace -= dt; if (g.k === 'btn' && !mvd) { D.lock = key; D.gl = key; } } else if (D.gl && mvd) { if (D.lock === D.gl) D.lock = ''; D.gl = ''; }
    const can = dwOn && g.k && need > 0 && key !== D.lock && !(g.k === 'btn' && !g.key) && this.cd <= 0;
    if (can) D.t += dt; else D.t = 0;
    /* ＋ و－: تبقى تطالعها وتكمّل زيادة كل ٠٫٧ ثانية بدون ما تشيل نظرك */
    if (can && D.t >= need) { const rep = g.k === 'btn' && /[+-]$/.test(g.key); D.t = rep ? Math.max(0, need - 0.7) : 0; D.lock = rep ? '' : key; this.fire(g); }
    /* الدائرة: على بعد الشي اللي تطالعه */
    const dist = clamp(g.d || 2.2, 0.5, 6), r = this.ret; r.position.copy(cam.position).addScaledVector(_f.set(0, 0, -1).applyQuaternion(cam.quaternion), dist); r.quaternion.copy(cam.quaternion); r.scale.setScalar(dist * (g.k === 'web' ? 0.056 : 0.032) * (1 + this.wb.fl * 3));
    r.material.uniforms.uP.value = can ? Math.min(1, D.t / need) : 0; r.material.uniforms.uOn.value = g.k ? 1 : 0; r.material.uniforms.uW.value = g.k === 'web' ? 1 : 0; r.visible = !g.kf && !(g.k === 'web' && this.wb.vm);
    /* راحة العين: وأنت تمشي نضيّق الأطراف شوي */
    if (this.st) this.st.vig += ((m.spd > 0.35 && !m.sit ? VG[this.P.vg] : 1 - 0.18 * (m.kissW || 0)) - this.st.vig) * ease(5, dt);
  }
  /* الأزرار السريعة تبقى بزاوية نظرك: ثابتة وأنت تطالع حولك (فتقدر تطالعها)، وتلحقك بنعومة إذا لفّيت كثير */
  dockTick(dt) {
    const L = this.L, m = L.me, D = this.dock, A = this.da, p = this.cam.position, o = DK[this.P.dk] || DK[0], up = !!(m.sit || m.floor || m.lie || L.myBed > performance.now()) && L.venue.walk, rows = [{ k: 'menu', t: '☰ القائمة' }];
    if (up) rows.push({ k: 'sit', t: '🧍 قوم' }); if (L.myHug > performance.now()) rows.push({ k: 'hug', t: '🤗 خلاص' }); else if (L.myHold) rows.push({ k: 'hold', t: '🤝 اترك يده' }); this.wb.dock(rows); D.set(rows);
    const dy = wrapA(this.hy - A.y), dp = this.hp - A.p, nr = Math.hypot(wrapA(this.hy - A.y - o[0]), this.hp - A.p - o[1]);
    if (Math.abs(dy) > 0.72) A.y = wrapA(A.y + (dy - Math.sign(dy) * 0.72) * ease(9, dt)); if (Math.abs(dp) > 0.75) A.p = clamp(A.p + (dp - Math.sign(dp) * 0.75) * ease(9, dt), -0.5, 1.3);
    /* ثبت نظرك على اتجاه جديد: ترجع لزاويته بهدوء (إلا إذا تطالعها هي) */
    const mv = Math.hypot(wrapA(this.hy - (this._dy || 0)), this.hp - (this._dp || 0)) / Math.max(dt, 1e-3); this._dy = this.hy; this._dp = this.hp; A.t = nr < 0.3 || mv > 0.25 ? 0 : A.t + dt;
    if (A.t > 1.2) { A.y = wrapA(A.y + dy * ease(1.6, dt)); if (Math.abs(dp) > 0.45) A.p += (dp - Math.sign(dp) * 0.45) * ease(1.6, dt); }
    const y = A.y + o[0], a = clamp(A.p + o[1], -1.2, 1.2), d = 1.05; D.mesh.position.set(p.x + Math.sin(y) * Math.cos(a) * d, p.y + Math.sin(a) * d, p.z + Math.cos(y) * Math.cos(a) * d); D.mesh.lookAt(p);
    /* صف القائمة على نفس الزاوية، والباقي فوقه */
    D.mesh.position.addScaledVector(_t.set(0, 1, 0).applyQuaternion(D.mesh.quaternion), 0.135); D.mesh.updateMatrixWorld();
    const on = !this.top() && this.cd <= 0 && !((m.kissW || 0) > 0.3) && !this.padOn(); D.mesh.visible = on; D.mesh.material.opacity += ((nr < 0.32 ? 1 : this.wb.live ? 0.9 : 0.5) - D.mesh.material.opacity) * ease(8, dt);
  }
  /* عيوني ما تدخل بجسم الثاني: أقرب مسافة ١٣ سم من بشرته (الشعر له سماكة)، وبالبوسة ٢٠ سم عشان تشوف وجهه مو من داخل راسه */
  clear(e, dt) {
    const L = this.L, m = L.me, o = L.other, c = this.cl || (this.cl = new V3()), V = o && o.real && o.real.volume ? o.real.volume() : null; _t.set(0, 0, 0);
    if (V && Math.hypot(o.pos.x - e.x, o.pos.z - e.z) < 1.2) {
      V.frame(); const kw = m.kissW || 0, r = 0.13 + 0.03 * kw, bed = m.lieK > 0.3; _p.copy(e);
      /* البوسة واقفين: عيوني قدام عيونها بالضبط (٢٥ سم)، فوجهها بنص نظري */
      const b = o.real.bones; if (kw > 0.01 && !bed && b.Bip01_LEye && b.Bip01_REye) { b.Bip01_LEye.getWorldPosition(_w); _w.add(b.Bip01_REye.getWorldPosition(_e3)).multiplyScalar(0.5); const ux = m.pos.x - o.pos.x, uz = m.pos.z - o.pos.z, ul = Math.hypot(ux, uz) || 1; _w.x += (ux / ul) * 0.25; _w.z += (uz / ul) * 0.25; _w.y = e.y + (_w.y + 0.03 - e.y) * 0.7; _p.lerp(_w, kw); }
      for (let i = 0; i < 4; i++) { const d = V.depth(_p, r, _w, 'tnhca'); if (d <= 0.001) break; if (!bed) { _w.y *= 0.25; if (_w.lengthSq() < 1e-4) _w.set(-Math.sin(m.yaw), 0, -Math.cos(m.yaw)); _w.normalize(); } _p.addScaledVector(_w, d + 0.002); }
      _t.subVectors(_p, e); if (_t.lengthSq() > 0.09) _t.setLength(0.3);
    }
    c.lerp(_t, ease(_t.lengthSq() > c.lengthSq() ? 16 : 5, dt)); e.add(c);
  }
  gaze() {
    const L = this.L, cam = this.cam, R = this.ray, o = cam.position, dir = _d.set(0, 0, -1).applyQuaternion(cam.quaternion);
    R.set(o, dir); R.far = 30;
    /* ١) اللوحات */
    for (let n = 0; n <= UI.length; n++) {
      const c = this.cards[UI[n] || 'hello']; if (!c || !c.mesh.visible) continue;
      const h = R.intersectObject(c.mesh, false)[0];
      if (h && h.uv) { const i = c.hit(h.uv); return i >= 0 && c.btns[i].k ? { k: 'btn', card: c, i, key: c.btns[i].k, d: h.distance } : { k: '', d: h.distance }; }
    }
    if (this.top()) return { k: '', d: 2 };
    /* ٢) الأزرار السريعة */
    if (this.dock.mesh.visible) { const h = R.intersectObject(this.dock.mesh, false)[0], i = h && h.uv ? this.dock.hit(h.uv) : -1; if (i >= 0) return { k: 'dock', i, key: this.dock.rows[i].k, d: h.distance }; }
    /* ٣) شريكك (أسطوانة حواليه) */
    const ot = L.other, wg = this.wb.gaze(R);
    if (ot && L.on) { const hit = capRay(o, dir, ot.pos, ot.sit ? 1.35 : 1.85, 0.3); if (hit > 0 && hit < 8 && !(wg && wg.d < hit)) return { k: 'mate', d: hit }; }
    if (wg) return wg;
    /* ٤) الكنب */
    if (L.venue.walk && L.venue.furn) {
      let best = null;
      for (const r of L.objs.values()) if (r.o.k === 'sofa') for (const i of [0, 1]) {
        const os = ot && ot.sit; if (os && os[0] === r.o.id && os[1] === i) continue; const ms = L.me.sit; if (ms && ms[0] === r.o.id && ms[1] === i) continue;
        const s = L.seatOf(r.o.id, i); if (!s) continue; _t.set(s.x, 0.5, s.z); const pd = pointRay(o, dir, _t), t = _t.sub(o).dot(dir);
        if (pd < 0.36 && t > 0.3 && t < 7 && (!best || t < best.d)) best = { k: 'seat', id: r.o.id, i, d: t };
      }
      if (best) return best;
    }
    /* ٥) الأرض: بس لما تطالع تحت وأنت واقف، ومو قريب من رجولك (تطالع جسمك ما يعني تبي تمشي) */
    if (dir.y < -0.2 && L.venue.walk && !L.me.sit && !L.me.floor) {
      const t = -o.y / dir.y; if (t > 0.5 && t < 7.5) { const p = _p.copy(o).addScaledVector(dir, t); const q = L.venue.clampPos({ x: p.x, z: p.z }); if (Math.hypot(q.x - p.x, q.z - p.z) < 0.05 && Math.hypot(p.x - L.me.pos.x, p.z - L.me.pos.z) > 1.5) return { k: 'floor', p: { x: p.x, z: p.z }, d: t }; }
    }
    return { k: '', d: 2.2 };
  }
  fire(g) {
    const L = this.L;
    this.km = false; if (g.k !== 'btn' || g.key) this.tick('sel');
    if (g.k === 'btn') this.act(g.key);
    else if (g.k === 'dock') this.act(g.key);
    else if (g.k === 'web') this.wb.click();
    else if (g.k === 'mate') this.mate();
    else if (g.k === 'seat') L.goSit(g.id, g.i);
    else if (g.k === 'floor') this.walkTo(g.p);
  }
  /* الرسم بدل R.render العادي */
  render(dt) {
    const L = this.L, st = this.st, w = L._w || innerWidth, h = L._h || innerHeight;
    const rot = L.root.querySelector('#lgVRrot'); if (rot) rot.classList.toggle('on', h > w);
    /* سرعة الرسم: إذا ثقل الجوال نصغّر الدقة شوي، وإذا خف نرجّعها */
    this.ft.push(dt); if (this.ft.length > 90) this.ft.shift();
    if ((this._qT = (this._qT || 0) + dt) > 2 && this.ft.length > 60 && !this.P.qm) { this._qT = 0; const a = this.ft.reduce((s, x) => s + x, 0) / this.ft.length; if (a > 1 / 42 && st.q > 0.55) st.q = Math.max(0.55, st.q * 0.88); else if (a < 1 / 57 && st.q < 1) st.q = Math.min(1, st.q * 1.06); }
    if (this.lensDirty || this._sw !== w || this._sh !== h) { this.lensDirty = false; this._sw = w; this._sh = h; st.setup(this.P, w, h, 0.05); }
    st.size(); st.render(L.scene, L.cam);
    const ov = L.ov; if (ov && ov.style.display !== 'none') ov.style.display = 'none';
  }
}
const _up = new V3(0, 1, 0), _f = new V3(), _d = new V3(), _p = new V3(), _t = new V3(), _e2 = new V3(), _e3 = new V3(), _w = new V3(), _nk = new V3();
/* أقصر مسافة بين نقطة وشعاع */
function pointRay(o, dir, p) { _w.subVectors(p, o); const t = _w.dot(dir); if (t < 0) return 99; return _w.addScaledVector(dir, -t).length(); }
/* شعاع مع أسطوانة واقفة (الشخص): نرجع المسافة أو -1 */
function capRay(o, dir, c, hgt, r) {
  const ox = o.x - c.x, oz = o.z - c.z, a = dir.x * dir.x + dir.z * dir.z; if (a < 1e-6) return -1;
  const b = 2 * (ox * dir.x + oz * dir.z), cc = ox * ox + oz * oz - r * r, disc = b * b - 4 * a * cc; if (disc < 0) return -1;
  const t = (-b - Math.sqrt(disc)) / (2 * a); if (t < 0) return -1; const y = o.y + dir.y * t; return y > 0 && y < hgt ? t : -1;
}
/* صوت صامت تقريباً (أصغر رقم بالـ١٦ بت) عشان أزرار السماعة توصل للصفحة */
function silentWav(sec) {
  const sr = 8000, n = sr * sec, b = new ArrayBuffer(44 + n * 2), v = new DataView(b), s = (o, t) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
  s(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); s(8, 'WAVE'); s(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, (i & 1) ? 1 : -1, true);
  return new Blob([b], { type: 'audio/wav' });
}
let _css = false;
function css() {
  if (_css) return; _css = true; const s = document.createElement('style');
  s.textContent = `#lg.lgVRon>*:not(canvas):not(#lgVRx):not(#lgVRrot){display:none!important}
#lgVRx{position:fixed;z-index:30;left:50%;top:calc(12px + env(safe-area-inset-top));transform:translateX(-50%);padding:12px 20px;border-radius:999px;border:1px solid rgba(255,255,255,.3);background:rgba(15,23,42,.92);color:#fff;font-size:17px;font-weight:700;display:none}
#lg.lgVRon #lgVRx.on,#lg.lgVRon.lgVRnofs #lgVRx{display:block}
#lgVRrot{position:fixed;z-index:29;inset:0;display:none;align-items:center;justify-content:center;background:rgba(2,2,6,.92);color:#fff;font-size:22px;font-weight:700;text-align:center;padding:24px}
#lg.lgVRon #lgVRrot.on{display:flex}`;
  document.head.appendChild(s);
}
