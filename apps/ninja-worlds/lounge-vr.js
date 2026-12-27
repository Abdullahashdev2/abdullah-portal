/* 🥽 نظارة الجوال (مثل Cardoo VR Max): الجوال بالعرض داخل النظارة.
   - صورة لكل عين، ومصحّحة لعدسة النظارة (العدسة تكبّر وتقوّس الصورة، فنقوّسها بالعكس قبل).
   - الراس من حساسات الجوال (بدون تأخير قدر الإمكان)، وتشوف من عيون شخصيتك نفسها وبطولها الحقيقي.
   - الاختيار بالنظر: تثبّت نظرك على الشي ثانيتين (دائرة صغيرة تتعبّى)، أو بأزرار سماعة النظارة:
     ⏯ اختيار / القائمة، ⏭ امشِ لمكان نظرتك (أو اجلس على الكنبة اللي تطالعها)، ⏮ رجوع.
   - القوائم والرسائل تطلع قدامك داخل المكان (لوحات عائمة)، لأن شاشة الجوال كلها للعيون.
   ما ينبني شي من هذا الملف إلا لما تدخل النظارة. */
import * as THREE from 'three';
import { PLACES } from './lounge-places.js';
import { cloneMat } from './lounge-real.js';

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
const DW = { btn: 2, orb: 2, mate: 0, seat: 2, floor: 2 }; /* شريكك: بالزر بس (تطالعه وأنتم تسولفون، ما نبي قائمة تطلع كل شوي) */ /* ثواني تثبيت النظر */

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
  return { inch: num(o.inch, 4.5, 7.6, guessInch()), sep: num(o.sep, 54, 74, 63), lens: [0, 1, 2].includes(o.lens) ? o.lens : 1, off: num(o.off, -80, 80, 0), zoom: num(o.zoom, 0.8, 1.25, 1), fix: o.fix === 0 ? 0 : 1, dwell: o.dwell === 0 ? 0 : 1 };
}
function vrSave(P) { try { localStorage.setItem(SKEY, JSON.stringify(P)); } catch (e) {} }

/* ---------- الراس: حساس الاتجاه (أندرويد) أو حدث اتجاه الجوال (آيفون وغيره) ---------- */
class Head {
  constructor() {
    this.q = new THREE.Quaternion(); this.ok = false; this.src = ''; this.alive = false;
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
    if ('RelativeOrientationSensor' in window) {
      try {
        const s = new window.RelativeOrientationSensor({ frequency: 60, referenceFrame: 'screen' });
        s.addEventListener('reading', () => { const a = s.quaternion; if (!a || this.src === 'ori') return; this._sq.set(a[0], a[1], a[2], a[3]); this.q.copy(this._rx).multiply(this._sq); this.ok = true; this.src = 'sensor'; this.at = performance.now(); });
        s.addEventListener('error', () => { try { s.stop(); } catch (e) {} if (this.sensor === s) { this.sensor = null; this.listen(); } });
        s.start(); this.sensor = s;
        setTimeout(() => { if (this.alive && this.src !== 'sensor') { try { s.stop(); } catch (e) {} this.sensor = null; this.listen(); } }, 1200);
        return true;
      } catch (e) { this.sensor = null; }
    }
    this.listen(); return true;
  }
  listen() { if (this._lis || !this.alive) return; this._lis = true; addEventListener('deviceorientation', this.onOri); }
  ori(e) {
    if (e.alpha == null || e.beta == null) return;
    const d = Math.PI / 180, so = ((screen.orientation && screen.orientation.angle) || window.orientation || 0) * d;
    this._e.set(e.beta * d, e.alpha * d, -(e.gamma || 0) * d, 'YXZ'); this.q.setFromEuler(this._e); this.q.multiply(this._q1); this.q.multiply(this._q0.setFromAxisAngle(this._z, -so));
    this.ok = true; this.src = 'ori'; this.at = performance.now();
  }
  stop() { this.alive = false; if (this.sensor) { try { this.sensor.stop(); } catch (e) {} this.sensor = null; } if (this._lis) { removeEventListener('deviceorientation', this.onOri); this._lis = false; } }
}

/* ---------- الرسم لكل عين + تصحيح العدسة ---------- */
const LENS_V = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const LENS_F = `
uniform sampler2D tD; uniform vec2 uScr; uniform vec2 uCL; uniform vec2 uCR; uniform float uPxT; uniform vec2 uK; uniform vec4 uFL; uniform vec4 uFR; uniform float uVig;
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
  gl_FragColor = vec4(texture2D(tD, uv).rgb * a, 1.0);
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
      uniforms: { tD: { value: null }, uScr: { value: new THREE.Vector2() }, uCL: { value: new THREE.Vector2() }, uCR: { value: new THREE.Vector2() }, uPxT: { value: 236 }, uK: { value: new THREE.Vector2() }, uFL: { value: new THREE.Vector4() }, uFR: { value: new THREE.Vector4() }, uVig: { value: 1 } } });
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
    this.mesh.renderOrder = 990; this.mesh.visible = false; this.btns = []; this.hov = -1; this.spec = null;
  }
  /* spec: { title, sub, rows: [[{k, t, on}]] , grid } */
  draw(spec) {
    this.spec = spec || this.spec; const S = this.spec, g = this.g, W = 1024;
    const rows = S.rows || [], rh = 118, ln = S.lines || [], top = (S.title ? 104 : 30) + (S.sub ? 64 : 0) + (ln.length ? ln.length * 52 + 10 : 0), H = Math.max(200, top + rows.length * (rh + 16) + 26);
    if (this.c.height !== H) { this.c.height = H; this.tex.dispose(); this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.SRGBColorSpace; this.mesh.material.map = this.tex; }
    g.clearRect(0, 0, W, H);
    g.fillStyle = 'rgba(12,14,24,.86)'; rr(g, 6, 6, W - 12, H - 12, 46); g.fill(); g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 4; g.stroke();
    if (S.grid) { g.save(); g.strokeStyle = 'rgba(148,197,255,.18)'; g.lineWidth = 2; for (let x = 64; x < W; x += 64) { g.beginPath(); g.moveTo(x, 12); g.lineTo(x, H - 12); g.stroke(); } for (let y = 64; y < H; y += 64) { g.beginPath(); g.moveTo(12, y); g.lineTo(W - 12, y); g.stroke(); } g.restore(); }
    g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff';
    if (S.title) { g.font = `800 58px ${FONT}`; g.fillText(S.title, W / 2, 66); }
    if (S.sub) { g.font = `500 40px ${FONT}`; g.fillStyle = 'rgba(226,232,240,.86)'; g.fillText(S.sub, W / 2, (S.title ? 104 : 30) + 26); }
    if (ln.length) { g.font = `500 40px ${FONT}`; g.fillStyle = 'rgba(253,242,248,.92)'; ln.forEach((l, i) => g.fillText(l, W / 2, (S.title ? 104 : 30) + (S.sub ? 64 : 0) + 30 + i * 52)); }
    this.btns = [];
    rows.forEach((row, ri) => {
      const n = row.length, gap = 16, bw = (W - 60 - gap * (n - 1)) / n, y = top + ri * (rh + 16);
      row.forEach((b, i) => {
        /* من اليمين لليسار */
        const x = W - 30 - (i + 1) * bw - i * gap, j = this.btns.length, hv = j === this.hov;
        g.fillStyle = !b.k ? 'rgba(255,255,255,0)' : hv ? 'rgba(125,211,252,.42)' : b.on ? 'rgba(250,204,21,.3)' : 'rgba(255,255,255,.1)'; rr(g, x, y, bw, rh, 30); g.fill();
        if (hv) { g.strokeStyle = 'rgba(186,230,253,.95)'; g.lineWidth = 5; g.stroke(); }
        g.fillStyle = '#fff'; g.font = `700 ${b.t.length > 12 ? 34 : 42}px ${FONT}`; g.fillText(b.t, x + bw / 2, y + rh / 2 + 2);
        this.btns.push({ x: x / W, y: y / H, w: bw / W, h: rh / H, k: b.k });
      });
    });
    this.aspect = H / W; this.mesh.scale.set(this.wM, this.wM * this.aspect, 1); this.tex.needsUpdate = true;
  }
  hit(uv) { const x = uv.x, y = 1 - uv.y; for (let i = 0; i < this.btns.length; i++) { const b = this.btns[i]; if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return i; } return -1; }
  setHov(i) { if (i === this.hov) return; this.hov = i; this.draw(); }
  dispose() { this.tex.dispose(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.mesh.removeFromParent(); }
}
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

/* دائرة النظر: نقطة بالوسط، وحلقة تتعبّى وأنت مثبّت نظرك */
const RET_V = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const RET_F = `uniform float uP; uniform float uOn; varying vec2 vUv;
void main(){ vec2 d = vUv - 0.5; float r = length(d) * 2.0; float a = atan(d.x, d.y) / 6.2831853 + 0.5;
  float dt = 1.0 - smoothstep(0.16, 0.24, r); float ring = smoothstep(0.6, 0.68, r) * (1.0 - smoothstep(0.86, 0.94, r));
  float arc = ring * step(a, uP) * step(0.001, uP); float al = max(dt * 0.9, max(ring * 0.32 * uOn, arc));
  vec3 c = mix(vec3(1.0), vec3(0.49, 0.83, 0.99), step(0.001, uP) * step(0.5, ring)); gl_FragColor = vec4(c, al); }`;

/* ---------- المتحكم ---------- */
export class PhoneVR {
  static ok() { return typeof window !== 'undefined' && 'DeviceOrientationEvent' in window && ((navigator.maxTouchPoints || 0) > 0 || /[?&]vrtest/.test(location.search)); }
  constructor(L) { this.L = L; this.on = false; this.P = vrLoad(); this.hy = 0; this.hp = 0; this.yo = 0; }
  async start() {
    if (this.on) return true; const L = this.L;
    this.head = new Head(); const ok = await this.head.start().catch(() => false);
    if (!ok) { L.toast('النظارة تحتاج إذن حركة الجوال — اسمح له وجرّب مرة ثانية', 4200); this.head.stop(); return false; }
    if (L.gyro && L.gyro.on) L.gyro.stop();
    try { const el = document.documentElement; if (el.requestFullscreen && !document.fullscreenElement) { await el.requestFullscreen({ navigationUI: 'hide' }); this._fs = true; } } catch (e) {}
    try { if (screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape'); } catch (e) {}
    this.wake();
    this.onVis = () => { if (document.visibilityState === 'visible' && this.on) this.wake(); }; document.addEventListener('visibilitychange', this.onVis);
    this.onFs = () => { if (this._fs && !document.fullscreenElement && this.on) this.stop(); }; document.addEventListener('fullscreenchange', this.onFs);
    this.keysOn();
    this.st = new Stereo(L.R); this.cam = new THREE.PerspectiveCamera(90, 1, 0.05, 200); this.hq = new THREE.Quaternion(); this.yq = new THREE.Quaternion(); this.eye = null;
    this.t = 0; this.cd = 3.2; this.ft = []; this.dw = { k: '', t: 0, lock: '' }; this.gz = {}; this._sw = 0; this._sh = 0; this.lensDirty = true; this._qT = 0;
    this.ui(); this.hideMe(true);
    L.R.localClippingEnabled = true;
    css(); L.root.classList.add('lgVRon');
    if (!L.root.querySelector('#lgVRx')) { const b = document.createElement('button'); b.id = 'lgVRx'; b.type = 'button'; b.textContent = '✕ اطلع من النظارة'; b.onclick = () => this.stop(); L.root.appendChild(b); const r = document.createElement('div'); r.id = 'lgVRrot'; r.textContent = '↻ لف الجوال بالعرض وحطّه بالنظارة'; L.root.appendChild(r); }
    else L.root.querySelector('#lgVRx').onclick = () => this.stop();
    this.on = true; L.vr = this;
    this.show('hello', { title: 'حط الجوال بالنظارة', sub: 'الشاشة بالعرض', rows: [] }, 1.6, 0);
    if (L.on) L.send({ t: 'vr', on: 1 });
    return true;
  }
  stop() {
    if (!this.on) return; const L = this.L; this.on = false;
    this.head.stop(); this.keysOff(); this.hideMe(false);
    try { if (this.wl) this.wl.release(); } catch (e) {} this.wl = null;
    document.removeEventListener('visibilitychange', this.onVis); document.removeEventListener('fullscreenchange', this.onFs);
    try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (e) {}
    if (this._fs && document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {}); this._fs = false;
    for (const c of Object.values(this.cards || {})) c.dispose(); this.cards = {};
    if (this.ret) { this.ret.removeFromParent(); this.ret.geometry.dispose(); this.ret.material.dispose(); this.ret = null; }
    if (this.orb) { this.orb.removeFromParent(); this.orb.geometry.dispose(); this.orb.material.dispose(); this.orb = null; }
    this.st.dispose(); this.st = null; L.R.localClippingEnabled = false;
    L.root.classList.remove('lgVRon'); L.orbit.yaw = L.me.yaw + Math.PI; L.orbit.pitch = 0.38; L._w = 0; L.resize();
    if (L.on) L.send({ t: 'vr', on: 0 });
    L.vr = null; L.toast('رجعت للشاشة العادية', 2000);
  }
  wake() { try { if (navigator.wakeLock && !this.wl) navigator.wakeLock.request('screen').then((w) => { this.wl = w; w.addEventListener('release', () => { if (this.wl === w) this.wl = null; }); }).catch(() => {}); } catch (e) {} }

  /* ===== أزرار النظارة (سماعة بلوتوث): نحجز «المشغّل» بصوت صامت، ونقرأ تشغيل/التالي/السابق ===== */
  keysOn() {
    const a = this.au = new Audio(); a.loop = true; a.src = URL.createObjectURL(silentWav(6)); a.setAttribute('playsinline', ''); a.play().catch(() => {});
    const ms = navigator.mediaSession; if (!ms) return;
    try { ms.metadata = new window.MediaMetadata({ title: '🥽 النظارة', artist: '⏯ اختيار · ⏭ امشِ · ⏮ رجوع' }); } catch (e) {}
    const h = (k) => () => { this.btn(k); if (a.paused) a.play().catch(() => {}); try { ms.playbackState = 'playing'; } catch (e) {} };
    for (const [act, k] of [['play', 'sel'], ['pause', 'sel'], ['stop', 'prev'], ['nexttrack', 'next'], ['previoustrack', 'prev'], ['seekforward', 'next'], ['seekbackward', 'prev']]) { try { ms.setActionHandler(act, h(k)); } catch (e) {} }
    try { ms.playbackState = 'playing'; } catch (e) {}
  }
  keysOff() {
    const ms = navigator.mediaSession; if (ms) for (const act of ['play', 'pause', 'stop', 'nexttrack', 'previoustrack', 'seekforward', 'seekbackward']) { try { ms.setActionHandler(act, null); } catch (e) {} }
    if (this.au) { const u = this.au.src; this.au.pause(); this.au.removeAttribute('src'); this.au.load(); URL.revokeObjectURL(u); this.au = null; }
  }
  /* لوحة المفاتيح / ريموت بلوتوث يرسل أزرار */
  key(e) {
    if (e.type !== 'keydown') return true;
    const k = e.key, c = e.code;
    if (k === 'MediaPlayPause' || k === 'Enter' || c === 'Space' || k === 'MediaPlay' || k === 'MediaPause') { e.preventDefault(); this.btn('sel'); }
    else if (k === 'MediaTrackNext' || k === 'ArrowRight' || k === 'ArrowUp') { e.preventDefault(); this.btn('next'); }
    else if (k === 'MediaTrackPrevious' || k === 'ArrowLeft' || k === 'ArrowDown' || k === 'Escape' || k === 'Backspace' || k === 'BrowserBack' || k === 'GoBack') { e.preventDefault(); this.btn('prev'); }
    else if (c === 'KeyR') this.center();
    return true;
  }
  tapScreen() { const x = this.L.root.querySelector('#lgVRx'); if (!x) return; x.classList.add('on'); clearTimeout(this._xT); this._xT = setTimeout(() => x.classList.remove('on'), 4000); }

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
    this.ret = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ vertexShader: RET_V, fragmentShader: RET_F, transparent: true, depthTest: false, depthWrite: false, uniforms: { uP: { value: 0 }, uOn: { value: 0 } } }));
    this.ret.renderOrder = 999; this.ret.frustumCulled = false; S.add(this.ret);
    /* زر القائمة: كرة صغيرة قدامك تحت (تطالعها ثانية → القائمة) */
    this.orb = new THREE.Mesh(new THREE.CircleGeometry(0.06, 28), new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false }));
    this.orb.renderOrder = 980; S.add(this.orb);
    this.ray = new THREE.Raycaster(); this.ray.layers.set(0);
  }
  card(id) { let c = this.cards[id]; if (!c) { c = this.cards[id] = new Card(id === 'say' ? 1.0 : id === 'calib' ? 1.4 : 1.2); c.id = id; this.L.scene.add(c.mesh); } return c; }
  /* تطلع اللوحة قدامك على بعد d، ومنخفضة شوي (down بالراديان) */
  show(id, spec, d = 1.35, down = 0.12, life = 0) {
    const c = this.card(id); c.hov = -1; c.draw(spec); c.mesh.visible = true; c.life = life;
    /* لوحة جديدة: الزر اللي صادف تحت نظرك ما يشتغل لين تشيل نظرك عنه */
    if (id !== 'say' && this.dw) { this.dw.grace = 0.45; }
    this.place(c, d, down); return c;
  }
  /* اللوحات تطلع باتجاه وجهك وعلى ارتفاع مريح (شوي تحت النظر المستقيم)، مهما كنت تطالع فوق أو تحت */
  place(c, d, down) {
    const p = this.cam.position, y = this.hy, a = c.follow ? clamp(this.hp - down, -0.9, 0.5) : -down;
    c.mesh.position.set(p.x + Math.sin(y) * Math.cos(a) * d, p.y + Math.sin(a) * d, p.z + Math.cos(y) * Math.cos(a) * d); c.mesh.lookAt(p); c.d = d; c.down = down;
  }
  hide(id) { const c = this.cards[id]; if (c) { c.mesh.visible = false; c.hov = -1; } }
  top() { for (const id of ['ask', 'calib', 'places', 'mate', 'menu']) if (this.cards[id] && this.cards[id].mesh.visible) return id; return ''; }
  say(t, ms = 3200) { if (!this.on || !this.cam) return; const c = this.card('say'); c.follow = true; this.show('say', { sub: String(t).slice(0, 60), rows: [] }, 1.5, 0.42, ms / 1000); }
  /* كلام طويل (رد رفيقة القصة): لين ٥ سطور */
  sayLong(title, t, ms = 9000) {
    if (!this.on || !this.cam) return; const c = this.card('say'); c.follow = true; const lines = []; let cur = '';
    for (const w of String(t).split(/\s+/)) { if (!w) continue; if ((cur + ' ' + w).trim().length > 34 && cur) { lines.push(cur); cur = w; if (lines.length >= 5) break; } else cur = (cur + ' ' + w).trim(); }
    if (cur && lines.length < 5) lines.push(cur); this.show('say', { title: String(title).slice(0, 20), lines, rows: [] }, 1.5, 0.42, ms / 1000);
  }
  ask(kind) { const L = this.L, nm = L.other ? L.other.name : 'شريكك', A = { hug: [' تبي تضمّك 🤗', ' يبي يضمّك 🤗', 'إيه، ضمّني'], kiss: [' تبي تبوسك 💋', ' يبي يبوسك 💋', 'إيه 💋'], bed: [' تبي تنام بحضنك 🛏️', ' يبيكم تنامون بحضن بعض 🛏️', 'إيه 🛏️'], hold: [' تبي تمسك يدك 🤝', ' يبي يمسك يدك 🤝', 'إيه، امسك يدي'] }[kind] || ['', '', 'إيه']; this.show('ask', { title: nm + (L.other && L.other.bot ? A[0] : A[1]), rows: [[{ k: 'askY', t: A[2] }, { k: 'askN', t: 'مو الحين' }]] }, 1.25, 0.1); }
  askOff() { this.hide('ask'); }
  menu() {
    const L = this.L, m = L.me, sit = !!(m.sit || m.floor), car = !L.venue.walk;
    this.show('menu', { title: '🥽 القائمة', rows: [
      [{ k: 'sit', t: sit ? '🧍 قوم' : '🛋️ اجلس' }, { k: 'wave', t: '👋 لوّح' }, { k: 'heart', t: '💗 قلب' }, { k: 'laugh', t: '😄 ضحكة' }],
      [{ k: 'hug', t: '🤗 ضمّة', on: L.myHug > performance.now() }, { k: 'hold', t: '🤝 امسك يده', on: !!L.myHold }, { k: 'cin', t: '🎬 سينما', on: !!L.cinT }, { k: 'places', t: '🗺️ المكان' }],
      [{ k: 'center', t: '🎯 وسّط النظرة' }, { k: 'calib', t: '👓 ضبط العدسة' }, { k: 'close', t: '✕ سكّر' }, { k: 'exit', t: '🚪 اطلع' }],
      ...(L.botOn ? [[{ k: 'talk', t: '🎙️ كلّم ' + L.other.name + ' بصوتك' }]] : []),
    ] }, 1.3, 0.16);
    if (car) for (const b of this.cards.menu.btns) if (b.k === 'sit') b.k = 'noop';
  }
  places() { const L = this.L, rows = []; let row = []; for (const p of PLACES) { row.push({ k: 'pl:' + p.k, t: p.ic + ' ' + p.nm, on: L.venueK === p.k }); if (row.length === 3) { rows.push(row); row = []; } } if (row.length) rows.push(row); rows.push([{ k: 'back', t: '↩︎ رجوع' }]); this.hide('menu'); this.show('places', { title: 'وين نكون؟', rows }, 1.3, 0.16); }
  calib() {
    const P = this.P; this.hide('menu');
    this.show('calib', { title: '👓 ضبط العدسة', sub: 'الخطوط لازم تكون مستقيمة وصورة وحدة واضحة', grid: true, rows: [
      [{ k: 'in+', t: '＋' }, { k: '', t: 'الجوال ' + AR(String(+P.inch.toFixed(2))) + ' إنش' }, { k: 'in-', t: '－' }],
      [{ k: 'sp+', t: '＋' }, { k: '', t: 'بين العدسات ' + AR(P.sep) + ' مم' }, { k: 'sp-', t: '－' }],
      [{ k: 'zm+', t: '＋' }, { k: '', t: 'الحجم ' + AR(Math.round(P.zoom * 100)) + '٪' }, { k: 'zm-', t: '－' }],
      [{ k: 'ln0', t: 'خفيف', on: P.lens === 0 }, { k: 'ln1', t: 'وسط', on: P.lens === 1 }, { k: 'ln2', t: 'قوي', on: P.lens === 2 }, { k: 'fix', t: P.fix ? 'التصحيح: شغّال' : 'التصحيح: طافي' }],
      [{ k: 'dwell', t: P.dwell ? 'الاختيار بالنظر: شغّال' : 'الاختيار بالنظر: طافي' }, { k: 'reset', t: '↺ الأصل' }, { k: 'back', t: '✓ تم' }],
    ] }, 1.45, 0.05);
  }
  mate() { const L = this.L, nm = L.other ? L.other.name : 'شريكك'; this.show('mate', { title: nm, rows: [[{ k: 'hug', t: '🤗 ضمّة', on: L.myHug > performance.now() }, { k: 'hold', t: '🤝 امسك يده', on: !!L.myHold }, { k: 'kiss', t: '💋 بوسة', on: L.myKiss > performance.now() }], [{ k: 'bed', t: '🛏️ السرير', on: L.myBed > performance.now() }, { k: 'wave', t: '👋 لوّح' }, { k: 'heart', t: '💗 قلب' }, { k: 'close', t: '✕' }]] }, 1.0, 0.2); }

  /* أمر من زر لوحة أو زر النظارة */
  act(k) {
    if (k === 'talk') { this.hide('menu'); if (this.L.talk) this.L.talk.listen(); return; }
    const L = this.L, P = this.P;
    const chg = (f) => { f(); vrSave(P); this.calib(); this.lensDirty = true; };
    if (k === 'noop' || !k) return;
    if (k === 'close') { this.hide('menu'); this.hide('mate'); return; }
    if (k === 'back') { if (this.cards.calib && this.cards.calib.mesh.visible) { this.hide('calib'); this.menu(); } else if (this.cards.places && this.cards.places.mesh.visible) { this.hide('places'); this.menu(); } else this.hide(this.top()); return; }
    if (k === 'exit') { this.stop(); return; }
    if (k === 'center') { this.hide('menu'); this.center(); this.say('🎯 صار قدامك هو قدام شخصيتك', 2000); return; }
    if (k === 'calib') { this.calib(); return; }
    if (k === 'places') { this.places(); return; }
    if (k.startsWith('pl:')) { this.hide('places'); L.setPlace(k.slice(3)); return; }
    if (k === 'askY') { this.hide('ask'); const y = L.$('#lgAskY'); if (y) y.click(); return; }
    if (k === 'askN') { this.hide('ask'); L.askOff(); return; }
    if (k === 'sit') { this.hide('menu'); L.toggleSit(); return; }
    if (k === 'cin') { this.hide('menu'); L.setCinema(!L.cinT); return; }
    if (k === 'wave' || k === 'heart' || k === 'laugh' || k === 'hug' || k === 'hold' || k === 'kiss' || k === 'bed') { this.hide('menu'); this.hide('mate'); L.doGest(k); return; }
    if (k === 'in+') return chg(() => { P.inch = clamp(Math.round((P.inch + 0.05) * 100) / 100, 4.5, 7.6); });
    if (k === 'in-') return chg(() => { P.inch = clamp(Math.round((P.inch - 0.05) * 100) / 100, 4.5, 7.6); });
    if (k === 'sp+') return chg(() => { P.sep = clamp(P.sep + 1, 54, 74); });
    if (k === 'sp-') return chg(() => { P.sep = clamp(P.sep - 1, 54, 74); });
    if (k === 'zm+') return chg(() => { P.zoom = clamp(Math.round((P.zoom + 0.03) * 100) / 100, 0.8, 1.25); });
    if (k === 'zm-') return chg(() => { P.zoom = clamp(Math.round((P.zoom - 0.03) * 100) / 100, 0.8, 1.25); });
    if (/^ln[012]$/.test(k)) return chg(() => { P.lens = +k[2]; });
    if (k === 'fix') return chg(() => { P.fix = P.fix ? 0 : 1; });
    if (k === 'dwell') return chg(() => { P.dwell = P.dwell ? 0 : 1; });
    if (k === 'reset') return chg(() => { Object.assign(P, { inch: guessInch(), sep: 63, lens: 1, off: 0, zoom: 1, fix: 1, dwell: 1 }); });
  }
  /* أزرار النظارة */
  btn(k) {
    if (!this.on) return; const L = this.L, g = this.gz || {};
    if (this.cd > 0) { this.cd = 0; return; }
    if (k === 'sel') {
      if (g.k === 'btn') { this.act(g.key); return; }
      if (g.k === 'orb') { this.menu(); return; }
      if (g.k === 'mate') { this.mate(); return; }
      if (g.k === 'seat') { L.goSit(g.id, g.i); return; }
      if (g.k === 'floor') { this.walkTo(g.p); return; }
      if (this.top()) { this.hide(this.top()); return; }
      this.menu(); return;
    }
    if (k === 'next') {
      if (g.k === 'btn') { this.act(g.key); return; }
      if (g.k === 'seat') { L.goSit(g.id, g.i); return; }
      if (g.k === 'floor') { this.walkTo(g.p); return; }
      this.say('⏭ يمشيك للمكان اللي تطالعه بالأرض', 2200); return;
    }
    if (k === 'prev') {
      const t = this.top(); if (t) { if (t === 'calib' || t === 'places') this.act('back'); else this.hide(t); return; }
      if (L.walk) { L.walk = null; return; }
      if (L.me.sit || L.me.floor) { L.stand(); return; }
      if (L.cinT) { L.setCinema(false); return; }
      this.say('⏯ القائمة · ⏭ امشِ · ⏮ رجوع', 2200);
    }
  }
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
  /* بعد كاميرا اللعبة: نحط الكاميرا بعيون الشخصية واتجاه الراس من الجوال */
  pose(dt) {
    const L = this.L, m = L.me, cam = L.cam, H = this.head;
    this.t += dt;
    if (m.real && this._realObj !== m.real.obj) { this.hideMe(false); this.hideMe(true); }
    if (H.ok) this.hq.copy(H.q);
    /* لفّة التوسيط حوالين المحور العمودي */
    this.yq.setFromAxisAngle(_up, this.yo); cam.quaternion.copy(this.yq).multiply(this.hq);
    const f = _f.set(0, 0, -1).applyQuaternion(cam.quaternion); this.hy = Math.atan2(f.x, f.z); this.hp = Math.asin(clamp(f.y, -1, 1));
    if (this.cd > 0) { this.cd -= dt; this.center(); if (this.cd <= 0) { this.hide('hello'); this.say(H.ok ? '✨ جاهز — ⏯ للقائمة، أو طالع الكرة الصغيرة تحت' : 'ما وصلتني حركة الجوال 😕 — جرّب تطلع وتدخل', 3600); } else if (this.cards.hello) { const c = this.cards.hello; c.spec.sub = 'نبدأ بعد ' + AR(Math.ceil(this.cd)) + ' … الشاشة بالعرض'; c.draw(); } }
    /* العين: بين عيني الشخصية الواقعية، أو عيون الشخصية العادية — والارتفاع ينعّم شوي (هزّة المشي) */
    const e = _e2; let have = false;
    if (m.real) { const b = m.real.bones; if (b.Bip01_LEye && b.Bip01_REye) { b.Bip01_LEye.getWorldPosition(e); e.add(b.Bip01_REye.getWorldPosition(_e3)).multiplyScalar(0.5); have = true; } }
    if (!have && m.face && m.face.eyes) { m.face.eyes[0].getWorldPosition(e); e.add(m.face.eyes[1].getWorldPosition(_e3)).multiplyScalar(0.5); have = true; }
    if (!have) e.set(m.pos.x, m.sit ? 1.2 : 1.62, m.pos.z);
    _f.set(Math.sin(this.hy), 0, Math.cos(this.hy)); e.addScaledVector(_f, 0.03);
    /* الضمّة: راس شريكك جنب راسك، فنرجّع العين شوي لورا وفوق عشان ما تدخل داخل طرحته أو شعره */
    const hw = m.hugW || 0; if (hw > 0.01) { e.x -= Math.sin(m.yaw) * 0.15 * hw; e.z -= Math.cos(m.yaw) * 0.15 * hw; e.y += 0.04 * hw; }
    if (!this.eye) this.eye = e.clone(); else { this.eye.x = e.x; this.eye.z = e.z; this.eye.y += (e.y - this.eye.y) * ease(m.spd > 0.3 ? 9 : 22, dt); }
    cam.position.copy(this.eye); cam.updateMatrixWorld(true);
    this.cam.position.copy(cam.position); this.cam.quaternion.copy(cam.quaternion); this.cam.updateMatrixWorld(true);
    /* قص الجسم فوق الرقبة (عشان ما نشوف داخل الراس) */
    if (m.real && m.real.bones.Bip01_Neck) { m.real.bones.Bip01_Neck.getWorldPosition(_e3); this.clip.constant = _e3.y + 0.035; }
    m.tag.visible = false; m.ring.visible = false; m.spk.visible = false; if (L.other) L.other.tag.visible = false;
    this.uiTick(dt);
  }
  uiTick(dt) {
    const L = this.L, m = L.me, cam = this.cam;
    /* الكرة: قدامك تحت، على اتجاه جسمك */
    { const fy = m.yaw, ey = this.eye.y; this.orb.position.set(m.pos.x + Math.sin(fy) * 0.75, Math.max(0.28, ey - 0.95), m.pos.z + Math.cos(fy) * 0.75); this.orb.lookAt(cam.position); this.orb.material.opacity = 0.35 + 0.25 * Math.sin(this.t * 2.4) * 0.5 + 0.25; this.orb.visible = !this.top(); }
    /* لوحة الرسائل تلحق نظرك بنعومة، وتختفي بعد وقتها */
    for (const c of Object.values(this.cards)) {
      if (!c.mesh.visible) continue;
      if (c.life > 0 && (c.life -= dt) <= 0) { c.mesh.visible = false; continue; }
      if (c.follow) { const p = cam.position, y = this.hy, a = clamp(this.hp - c.down, -0.9, 0.5); _t.set(p.x + Math.sin(y) * Math.cos(a) * c.d, p.y + Math.sin(a) * c.d, p.z + Math.cos(y) * Math.cos(a) * c.d); c.mesh.position.lerp(_t, ease(4, dt)); c.mesh.lookAt(p); }
      else if (c.id !== 'hello') { const dx = c.mesh.position.x - cam.position.x, dz = c.mesh.position.z - cam.position.z; if (Math.abs(wrapA(Math.atan2(dx, dz) - this.hy)) > 1.25) this.place(c, c.d, c.down); }
    }
    if (this.cards.hello && this.cards.hello.mesh.visible) this.place(this.cards.hello, 1.6, 0);
    /* النظر: وش اللي قدامك؟ */
    const g = this.gaze(); this.gz = g;
    for (const c of Object.values(this.cards)) c.setHov(g.k === 'btn' && g.card === c ? g.i : -1);
    const D = this.dw, need = g.k ? DW[g.k === 'btn' ? 'btn' : g.k] : 0;
    /* الأرض: نفس الهدف ما دام نظرك ضمن ٤٠ سم منه (هزّة الراس ما تصفّر العدّاد) */
    let key = g.k === 'btn' ? 'b:' + g.card.id + ':' + g.key : g.k === 'seat' ? 's:' + g.id + g.i : g.k;
    if (g.k === 'floor') { if (D.fp && D.k.startsWith('f:') && Math.hypot(g.p.x - D.fp.x, g.p.z - D.fp.z) < 0.4) key = D.k; else { D.fp = { x: g.p.x, z: g.p.z }; key = 'f:' + (++D.n || (D.n = 1)); } }
    if (key !== D.k) { D.k = key; D.t = 0; if (D.lock && D.lock !== key) D.lock = ''; }
    if (D.grace > 0) { D.grace -= dt; if (g.k === 'btn') D.lock = key; }
    const can = this.P.dwell && g.k && need > 0 && key !== D.lock && !(g.k === 'btn' && !g.key) && this.cd <= 0;
    if (can) D.t += dt; else D.t = 0;
    if (can && D.t >= need) { D.t = 0; D.lock = key; this.fire(g); }
    /* الدائرة: على بعد الشي اللي تطالعه */
    const dist = clamp(g.d || 2.2, 0.5, 6), r = this.ret; r.position.copy(cam.position).addScaledVector(_f.set(0, 0, -1).applyQuaternion(cam.quaternion), dist); r.quaternion.copy(cam.quaternion); r.scale.setScalar(dist * 0.032);
    r.material.uniforms.uP.value = can ? Math.min(1, D.t / need) : 0; r.material.uniforms.uOn.value = g.k ? 1 : 0;
    /* راحة العين: وأنت تمشي نضيّق الأطراف شوي */
    if (this.st) this.st.vig += ((m.spd > 0.35 && !m.sit ? 0.78 : 1) - this.st.vig) * ease(5, dt);
  }
  gaze() {
    const L = this.L, cam = this.cam, R = this.ray, o = cam.position, dir = _d.set(0, 0, -1).applyQuaternion(cam.quaternion);
    R.set(o, dir); R.far = 30;
    /* ١) اللوحات */
    for (const id of ['ask', 'calib', 'places', 'mate', 'menu', 'hello']) {
      const c = this.cards[id]; if (!c || !c.mesh.visible) continue;
      const h = R.intersectObject(c.mesh, false)[0];
      if (h && h.uv) { const i = c.hit(h.uv); return i >= 0 && c.btns[i].k ? { k: 'btn', card: c, i, key: c.btns[i].k, d: h.distance } : { k: '', d: h.distance }; }
    }
    if (this.top()) return { k: '', d: 2 };
    /* ٢) كرة القائمة */
    if (this.orb.visible) { const h = R.intersectObject(this.orb, false)[0]; if (h || pointRay(o, dir, this.orb.position) < 0.09) return { k: 'orb', d: o.distanceTo(this.orb.position) }; }
    /* ٣) شريكك (أسطوانة حواليه) */
    const ot = L.other;
    if (ot && L.on) { const hit = capRay(o, dir, ot.pos, ot.sit ? 1.35 : 1.85, 0.3); if (hit > 0 && hit < 8) return { k: 'mate', d: hit }; }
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
    if (g.k === 'btn') this.act(g.key);
    else if (g.k === 'orb') this.menu();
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
    if ((this._qT = (this._qT || 0) + dt) > 2 && this.ft.length > 60) { this._qT = 0; const a = this.ft.reduce((s, x) => s + x, 0) / this.ft.length; if (a > 1 / 42 && st.q > 0.55) st.q = Math.max(0.55, st.q * 0.88); else if (a < 1 / 57 && st.q < 1) st.q = Math.min(1, st.q * 1.06); }
    if (this.lensDirty || this._sw !== w || this._sh !== h) { this.lensDirty = false; this._sw = w; this._sh = h; st.setup(this.P, w, h, 0.05); }
    st.size(); st.render(L.scene, L.cam);
    const ov = L.ov; if (ov && ov.style.display !== 'none') ov.style.display = 'none';
  }
}
const _up = new V3(0, 1, 0), _f = new V3(), _d = new V3(), _p = new V3(), _t = new V3(), _e2 = new V3(), _e3 = new V3(), _w = new V3();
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
#lg.lgVRon #lgVRx.on{display:block}
#lgVRrot{position:fixed;z-index:29;inset:0;display:none;align-items:center;justify-content:center;background:rgba(2,2,6,.92);color:#fff;font-size:22px;font-weight:700;text-align:center;padding:24px}
#lg.lgVRon #lgVRrot.on{display:flex}`;
  document.head.appendChild(s);
}
