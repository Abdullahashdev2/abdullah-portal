/* أماكن «مساحتنا»: كل مكان مشهد خفيف (رسمات قليلة مدموجة)، يتبدّل بنعومة، والاثنين يشوفون نفس المكان.
   الليل (الأصلي)، غرفة معيشة منوّرة بالنهار، البحر وقت الغروب، ومشوار بسيارة مكشوفة على طريق البحر بالليل.
   كل الأشكال والألوان والرسومات من عندنا (ما فيها صور أو موديلات من برّا). */
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from '../saeq-albatal/lib/utils/BufferGeometryUtils.js';

const V3 = THREE.Vector3;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (k, dt) => 1 - Math.exp(-k * dt);

export const CAR_ID = '_car';
export const PLACES = [
  { k: 'night', ic: '🌌', nm: 'الليل', d: 'سماء ونجوم وهدوء' },
  { k: 'home', ic: '🛋️', nm: 'غرفة المعيشة', d: 'بيت منوّر ودافي' },
  { k: 'beach', ic: '🏖️', nm: 'البحر', d: 'رمل وموج وقت الغروب' },
  { k: 'car', ic: '🚗', nm: 'مشوار', d: 'سيارة مكشوفة على طريق البحر' },
];
export const PLACE_K = PLACES.map((p) => p.k);
export const placeOf = (k) => PLACES.find((p) => p.k === k) || PLACES[0];

/* ---------- أدوات الأشكال: كل قطعة بلونها، وكلها تندمج برسمة وحدة ---------- */
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _c = new THREE.Color(), _s = new V3(), _p = new V3();
function colorize(g, col) {
  _c.set(col); const n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = _c.r; a[i * 3 + 1] = _c.g; a[i * 3 + 2] = _c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (g.attributes.uv) g.deleteAttribute('uv');
  return g;
}
function P(geo, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, ord = 'XYZ') {
  const g = geo.index ? geo.toNonIndexed() : geo;
  _m4.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, ord)), _s.set(sx, sy, sz)); g.applyMatrix4(_m4);
  return colorize(g, col);
}
function PQ(geo, col, pos, q, sx = 1, sy = 1, sz = 1) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  _m4.compose(pos, q, _s.set(sx, sy, sz)); g.applyMatrix4(_m4); return colorize(g, col);
}
const merged = (parts) => { const g = mergeGeometries(parts); g.computeBoundingSphere(); return g; };
const Box = (w, h, d) => new THREE.BoxGeometry(w, h, d), Cyl = (a, b, h, s = 14, open) => new THREE.CylinderGeometry(a, b, h, s, 1, !!open);
const Plane = (w, h) => new THREE.PlaneGeometry(w, h);
/* صندوق حوافه مدوّرة (كنب، مقاعد، طبلون) */
function rbox(w, h, d, r = 0.04) {
  r = Math.min(r, w / 2 - 0.002, h / 2 - 0.002, d / 2 - 0.002);
  const s = new THREE.Shape(), x = -w / 2 + r, y = -h / 2 + r;
  s.moveTo(x, y); s.lineTo(-x, y); s.lineTo(-x, -y); s.lineTo(x, -y); s.lineTo(x, y);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: 3, curveSegments: 4, steps: 1 });
  g.translate(0, 0, -(d - 2 * r) / 2); g.deleteAttribute('uv');
  return toCreasedNormals(g, 0.9);
}
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function ctex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return t;
}
const speckle = (g, w, h, R, n, cols, sz = 1.2) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[(R() * cols.length) | 0]; g.globalAlpha = 0.25 + R() * 0.5; const s = sz * (0.5 + R()); g.fillRect(R() * w, R() * h, s, s); } g.globalAlpha = 1; };

/* ---------- الرسومات (كلها مرسومة بالكود) ---------- */
const woodTex = () => ctex(512, 512, (g, w) => {
  const R = rng(7);
  const plank = (x, y, len, base) => {
    g.fillStyle = base; g.fillRect(x, y, len, 64);
    g.globalAlpha = 0.16;
    for (let k = 0; k < 9; k++) {
      g.strokeStyle = R() < 0.55 ? '#6b4426' : '#f6e2c6'; g.lineWidth = 0.6 + R() * 1.3; g.beginPath();
      const y0 = y + 4 + R() * 56, ph = R() * 9, f = 0.008 + R() * 0.02, amp = 1.5 + R() * 2;
      for (let xx = 0; xx <= len; xx += 8) { const yy = y0 + Math.sin(xx * f + ph) * amp; if (xx === 0) g.moveTo(x + xx, yy); else g.lineTo(x + xx, yy); }
      g.stroke();
    }
    g.globalAlpha = 1; g.fillStyle = 'rgba(70,42,20,.5)'; g.fillRect(x, y, 2, 64);
  };
  for (let row = 0; row < 8; row++) {
    let x = -R() * 300;
    while (x < w) {
      const len = 200 + R() * 260, base = `hsl(${29 + R() * 7},${40 + R() * 12}%,${50 + R() * 11}%)`;
      plank(x, row * 64, len, base); if (x + len > w) plank(x - w, row * 64, len, base); if (x < 0) plank(x + w, row * 64, len, base);
      x += len;
    }
    g.fillStyle = 'rgba(70,42,20,.45)'; g.fillRect(0, row * 64, w, 2);
  }
});
const sandTex = (rep) => ctex(256, 256, (g, w, h) => {
  const R = rng(11); g.fillStyle = '#e4cba0'; g.fillRect(0, 0, w, h);
  g.globalAlpha = 0.07; for (let y = 0; y < h; y += 9) { g.fillStyle = y % 18 ? '#c9a676' : '#f4e3c6'; g.fillRect(0, y + Math.sin(y) * 2, w, 4); } g.globalAlpha = 1;
  speckle(g, w, h, R, 4200, ['#cfae80', '#f3e3c5', '#b89466', '#e9d4ae', '#a98a62']);
}, rep);
const grassTex = (rep) => ctex(256, 256, (g, w, h) => { const R = rng(5); g.fillStyle = '#7d9e5e'; g.fillRect(0, 0, w, h); speckle(g, w, h, R, 5200, ['#6b8f4e', '#93b26e', '#5d7f44', '#a7bf7f'], 1.6); }, rep);
const roadTex = (rep) => ctex(128, 512, (g, w, h) => {
  const R = rng(3); g.fillStyle = '#2b2d32'; g.fillRect(0, 0, w, h); speckle(g, w, h, R, 2600, ['#3a3c42', '#202227', '#4a4c52'], 1.4);
  g.fillStyle = 'rgba(236,236,226,.88)'; g.fillRect(5, 0, 4, h); g.fillRect(w - 9, 0, 4, h);
  g.fillRect(w / 2 - 2, 0, 4, 128);
}, rep);
const glowTex = () => ctex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 1, 32, 32, 31); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
const shadowTex = () => ctex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(0,0,0,.62)'); r.addColorStop(0.55, 'rgba(0,0,0,.3)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
const flameTex = () => ctex(64, 128, (g) => {
  g.translate(32, 100); g.scale(1, 2.6); const r = g.createRadialGradient(0, 0, 1, 0, -6, 24);
  r.addColorStop(0, 'rgba(255,248,214,1)'); r.addColorStop(0.3, 'rgba(255,196,92,.9)'); r.addColorStop(0.65, 'rgba(255,96,30,.45)'); r.addColorStop(1, 'rgba(255,60,10,0)');
  g.fillStyle = r; g.beginPath(); g.arc(0, -8, 26, 0, 7); g.fill();
});
/* بقعة شمس الشباك على الأرض: مستطيل حوافه ناعمة وفيه ظل الخشبة اللي بالنص */
const patchTex = () => ctex(256, 256, (g, w, h) => {
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 18; i++) { g.fillStyle = 'rgba(255,255,255,.075)'; g.fillRect(6 + i, 6 + i, w - 12 - 2 * i, h - 12 - 2 * i); }
  for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(w / 2 - 3 - i, 0, 6 + 2 * i, h); g.fillRect(0, h * 0.36 - 3 - i, w, 6 + 2 * i); }
});
/* لوحة على الجدار: رسمة تجريدية من عندنا (شمس وتلال) */
const artTex = () => ctex(256, 192, (g, w, h) => {
  g.fillStyle = '#f2e6d2'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#e8a35f'; g.beginPath(); g.arc(w * 0.66, h * 0.42, 34, 0, 7); g.fill();
  const hill = (y, a, f, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 4) g.lineTo(x, y + Math.sin(x * f + a) * 12); g.lineTo(w, h); g.fill(); };
  hill(h * 0.62, 0.4, 0.025, '#9cb39b'); hill(h * 0.72, 2.1, 0.018, '#5f8277'); hill(h * 0.84, 4.0, 0.03, '#36564f');
  g.strokeStyle = '#3b3530'; g.lineWidth = 2; for (const [x, y] of [[60, 50], [82, 40], [104, 56]]) { g.beginPath(); g.moveTo(x - 7, y); g.quadraticCurveTo(x - 3, y - 5, x, y); g.quadraticCurveTo(x + 3, y - 5, x + 7, y); g.stroke(); }
});

/* ---------- السماء: قبة بلون متدرج وشمس/قمر ونجوم وغيم (شادر واحد لكل الأماكن) ---------- */
const NOISE = `
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float h3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }`;
/* القبة تنرسم بعد كل شي مصمت (عمقها على الآخر)، فالبكسلات المغطاة ما تنحسب */
const SKY_V = `varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w; }`;
const SKY_F = `
uniform vec3 uTop, uMid, uHor, uLow, uSun, uGlow, uSunD, uMoonD;
uniform float uSunR, uStars, uCloud, uHills, uMoon, uDim, uT;
varying vec3 vD;
${NOISE}
void main(){
  vec3 d = normalize(vD); float y = d.y, a = clamp(y, 0.0, 1.0);
  vec3 c = mix(uHor, uMid, smoothstep(0.0, 0.2, a));
  c = mix(c, uTop, smoothstep(0.12, 0.8, a));
  float s = max(dot(d, uSunD), 0.0);
  c += uGlow * (pow(s, 5.0) * 0.5 + pow(s, 48.0) * 0.6) * (1.0 - smoothstep(0.0, 0.6, a) * 0.7);
  c = mix(c, uSun, smoothstep(1.0 - uSunR * 1.35, 1.0 - uSunR, s) * step(-0.004, y));
  float az = atan(d.x, -d.z);
  if (uCloud > 0.0) {
    float band = smoothstep(0.012, 0.05, y) * (1.0 - smoothstep(0.14, 0.34, y));
    float n = n2(vec2(az * 5.0, y * 30.0)) * 0.62 + n2(vec2(az * 13.0 + 3.0, y * 74.0)) * 0.38;
    float cl = smoothstep(0.5, 0.8, n) * band * uCloud;
    c = mix(c, mix(uMid * 0.8 + uTop * 0.1, uGlow * 1.2 + uSun * 0.25, pow(s, 2.5)), cl);
  }
  if (uStars > 0.0 && y > 0.02) {
    vec3 q = d * 150.0; float r = h3(floor(q));
    float st = step(0.982, r) * (1.0 - smoothstep(0.06, 0.3, length(fract(q) - 0.5)));
    st *= 0.55 + 0.45 * sin(uT * (0.8 + r * 3.0) + r * 50.0);
    c += vec3(st) * uStars * smoothstep(0.02, 0.3, y);
  }
  if (uMoon > 0.0) { float m = max(dot(d, uMoonD), 0.0); c += vec3(0.86, 0.9, 1.0) * (smoothstep(0.99955, 0.99972, m) * 1.5 + pow(m, 400.0) * 0.3 + pow(m, 24.0) * 0.07) * uMoon; }
  if (uHills > 0.0) {
    float side = smoothstep(0.05, 0.45, -d.x);
    float hh = (0.016 + 0.02 * (0.5 + 0.5 * sin(az * 9.0 + 1.3)) + 0.01 * sin(az * 23.0 + 0.5)) * side;
    if (y < hh) {
      vec3 hc = uLow * 0.55; vec2 g = vec2(az * 700.0, y * 700.0);
      hc += vec3(1.0, 0.76, 0.42) * step(0.9, h2(floor(g))) * (1.0 - smoothstep(0.12, 0.45, length(fract(g) - 0.5))) * side * uHills;
      c = hc;
    }
  }
  if (y < 0.0) c = mix(c, uLow, smoothstep(0.0, 0.05, -y));
  gl_FragColor = vec4(c * uDim, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
/* البحر: موج من مجموع موجات بسيطة، انعكاس السماء، لمعة الشمس/القمر، وعند الشط زبد يمد ويجزر ورمل مبلول */
const SEA_V = `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const SEA_F = `
uniform float uT, uTr, uBase, uRun, uGlit, uDim;
uniform vec2 uAx;
uniform vec3 uDeep, uNear, uSky, uHor, uSunC, uSunD, uFoam, uWet;
varying vec3 vW;
${NOISE}
void main(){
  vec2 p = vec2(vW.x, vW.z - uTr); float t = uT;
  vec2 g = vec2(0.13, 0.99) * cos(dot(p, vec2(0.13, 0.99)) * 0.9 + t * 1.2) * 0.5
    + vec2(-0.62, 0.78) * cos(dot(p, vec2(-0.62, 0.78)) * 1.7 + t * 1.7) * 0.3
    + vec2(0.85, 0.52) * cos(dot(p, vec2(0.85, 0.52)) * 3.1 + t * 2.3) * 0.16
    + vec2(0.28, -0.96) * cos(dot(p, vec2(0.28, -0.96)) * 6.3 + t * 3.1) * 0.08
    + vec2(-0.9, -0.4) * cos(dot(p, vec2(-0.9, -0.4)) * 11.0 + t * 4.2) * 0.04;
  float dist = length(vW.xz - cameraPosition.xz);
  vec3 n = normalize(mix(vec3(-g.x * 0.17, 1.0, -g.y * 0.17), vec3(0.0, 1.0, 0.0), smoothstep(12.0, 110.0, dist) * 0.8));
  vec3 v = normalize(vW - cameraPosition), r = reflect(v, n);
  float fr = 0.03 + 0.97 * pow(1.0 - max(dot(-v, n), 0.0), 5.0);
  float s = max(dot(r, uSunD), 0.0);
  vec3 sky = mix(uHor, uSky, smoothstep(0.0, 0.85, max(r.y, 0.0))) + uSunC * pow(s, 6.0) * 0.3;
  vec3 c = mix(mix(uNear, uDeep, smoothstep(4.0, 45.0, dist)), sky, fr);
  c += uSunC * (pow(s, 280.0) * 2.6 + pow(s, 36.0) * 0.22) * uGlit;
  c = mix(c, uHor, smoothstep(60.0, 190.0, dist));
  float sa = dot(vW.xz, uAx), along = dot(p, vec2(uAx.y, -uAx.x));
  float ph = fract(uT / 7.5 + along * 0.011 + n2(vec2(along * 0.05, 0.5)) * 0.18);
  float f = ph < 0.3 ? 1.0 - (1.0 - ph / 0.3) * (1.0 - ph / 0.3) : 1.0 - smoothstep(0.3, 1.0, ph);
  float e = uBase + uRun * f + (n2(vec2(along * 0.6, uT * 0.3)) - 0.5) * 0.22;
  float al = 1.0;
  if (sa > e) {
    al = (1.0 - smoothstep(e, uBase + uRun + 0.35, sa)) * 0.34; c = uWet;
    if (al < 0.01) discard;
  } else {
    float shal = smoothstep(e - 2.4, e, sa);
    c = mix(c, uNear * 1.3 + vec3(0.04, 0.07, 0.07), shal * 0.45);
    float fo = (1.0 - smoothstep(0.0, 0.2 + 0.28 * (1.0 - f), e - sa)) * (0.55 + 0.45 * n2(vec2(along * 2.4, sa * 3.0 + uT)));
    c = mix(c, uFoam, fo * 0.9); al = 1.0 - shal * shal * 0.38;
  }
  gl_FragColor = vec4(c * uDim, al);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
/* أشعة الشمس من الشبابيك: منشور شفاف يختفي من الجنب عشان ما تبان حوافه */
const BEAM_V = `attribute float f; varying float vF; varying vec3 vN, vV; void main(){ vF = f; vec4 w = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`;
const BEAM_F = `uniform vec3 uC; uniform float uOp; varying float vF; varying vec3 vN, vV; void main(){ float k = abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(uC * vF * uOp * k * k, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const col3 = (h) => new THREE.Color(h);
function skyMat() {
  return new THREE.ShaderMaterial({ vertexShader: SKY_V, fragmentShader: SKY_F, side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uTop: { value: col3(0) }, uMid: { value: col3(0) }, uHor: { value: col3(0) }, uLow: { value: col3(0) }, uSun: { value: col3(0) }, uGlow: { value: col3(0) }, uSunD: { value: new V3(0, 0.1, -1).normalize() }, uMoonD: { value: new V3(0.5, 0.4, -0.7).normalize() }, uSunR: { value: 0.0006 }, uStars: { value: 0 }, uCloud: { value: 0 }, uHills: { value: 0 }, uMoon: { value: 0 }, uDim: { value: 1 }, uT: { value: 0 } } });
}
function seaMat(o) {
  return new THREE.ShaderMaterial({ vertexShader: SEA_V, fragmentShader: SEA_F, transparent: true, fog: false,
    uniforms: { uT: { value: 0 }, uTr: { value: 0 }, uBase: { value: o.base }, uRun: { value: o.run }, uGlit: { value: o.glit }, uDim: { value: 1 }, uAx: { value: new THREE.Vector2(o.ax[0], o.ax[1]) },
      uDeep: { value: col3(o.deep) }, uNear: { value: col3(o.near) }, uSky: { value: col3(o.sky) }, uHor: { value: col3(o.hor) }, uSunC: { value: col3(o.sunC) }, uSunD: { value: o.sunD.clone().normalize() }, uFoam: { value: col3(o.foam) }, uWet: { value: col3(o.wet) } } });
}
function setSky(m, o) {
  const u = m.uniforms; for (const k of ['Top', 'Mid', 'Hor', 'Low', 'Sun', 'Glow']) u['u' + k].value.set(o[k.toLowerCase()]);
  u.uSunD.value.copy(o.sunD).normalize(); if (o.moonD) u.uMoonD.value.copy(o.moonD).normalize();
  u.uSunR.value = o.sunR || 0; u.uStars.value = o.stars || 0; u.uCloud.value = o.cloud || 0; u.uHills.value = o.hills || 0; u.uMoon.value = o.moon || 0;
}

/* ---------- نخلة (للبحر والطريق) ---------- */
const _up = new V3(0, 1, 0);
function palmParts(R, h, lean, dirA, ox = 0, oz = 0) {
  const p = [], seg = 9, dx = Math.sin(dirA), dz = Math.cos(dirA); let prev = new V3(ox, 0, oz);
  for (let i = 0; i < seg; i++) {
    const t = (i + 1) / seg, bend = lean * t * t, cur = new V3(ox + dx * bend * h * 0.4, t * h, oz + dz * bend * h * 0.4);
    const mid = prev.clone().add(cur).multiplyScalar(0.5), len = prev.distanceTo(cur), q = new THREE.Quaternion().setFromUnitVectors(_up, cur.clone().sub(prev).normalize());
    p.push(PQ(Cyl(0.2 - 0.075 * t, 0.2 - 0.075 * (i / seg), len * 1.05, 8), i % 2 ? '#6a4d36' : '#7b5c41', mid, q)); prev = cur;
  }
  const top = prev;
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2 + R() * 0.5, droop = 0.2 + R() * 0.3, L = 1.9 + R() * 0.9, col = k % 2 ? '#35683a' : '#2c5a33';
    const pos = top.clone(); let pitch = 0.5 - R() * 0.25;
    for (let s = 0; s < 4; s++) {
      const len = L / 4, w = 0.3 * (1 - s / 5) + 0.05; pitch -= droop * (0.55 + s * 0.4);
      const dv = new V3(Math.sin(a) * Math.cos(pitch), Math.sin(pitch), Math.cos(a) * Math.cos(pitch)), mid = pos.clone().addScaledVector(dv, len / 2);
      for (const sd of [-1, 1]) { const q = new THREE.Quaternion().setFromEuler(_e.set(-pitch, a, sd * 0.42, 'YXZ')); const off = new V3(Math.cos(a), 0, -Math.sin(a)).multiplyScalar(sd * w * 0.45); p.push(PQ(Box(w, 0.02, len * 1.08), col, mid.clone().add(off), q)); }
      pos.addScaledVector(dv, len);
    }
  }
  for (let k = 0; k < 3; k++) p.push(P(new THREE.IcosahedronGeometry(0.11, 0), '#4b3a24', top.x + Math.cos(k * 2.1) * 0.16, top.y - 0.14, top.z + Math.sin(k * 2.1) * 0.16));
  return p;
}
function treeParts(R, x, z, s) {
  const p = [P(Cyl(0.12 * s, 0.17 * s, 1.6 * s, 7), '#6b4f38', x, 0.8 * s, z)], g = ['#5f8c4a', '#6f9c55', '#55803f', '#7aa65e'];
  for (let k = 0; k < 4; k++) p.push(P(new THREE.IcosahedronGeometry((0.9 + R() * 0.5) * s, 1), g[(R() * 4) | 0], x + (R() - 0.5) * 1.1 * s, (2.1 + R() * 0.9) * s, z + (R() - 0.5) * 1.1 * s));
  return p;
}

/* ---------- السيارة: سيارة مكشوفة بمقعدين (تصميم من عندنا) ---------- */
const CAR_Z = 2.6, SEAT_X = 0.4, SEAT_Z = 0.12;
function carParts() {
  /* المقطع الجانبي: x = لقدّام، y = الارتفاع — ينسحب بعرض السيارة وحوافه مدوّرة */
  const s = new THREE.Shape();
  s.moveTo(-2.16, 0.3); s.lineTo(-1.88, 0.3); s.absarc(-1.38, 0.36, 0.48, Math.PI, 0, true); s.lineTo(0.9, 0.3); s.absarc(1.38, 0.36, 0.48, Math.PI, 0, true);
  s.lineTo(2.08, 0.3); s.quadraticCurveTo(2.26, 0.32, 2.27, 0.5); s.quadraticCurveTo(2.26, 0.74, 1.96, 0.8); s.lineTo(1.0, 0.85);
  s.quadraticCurveTo(0.88, 0.86, 0.86, 0.78); s.lineTo(0.84, 0.28); s.lineTo(-0.72, 0.28); s.lineTo(-0.74, 0.8); s.quadraticCurveTo(-0.76, 0.87, -0.9, 0.87);
  s.lineTo(-1.86, 0.86); s.quadraticCurveTo(-2.22, 0.84, -2.22, 0.6); s.lineTo(-2.16, 0.3);
  const side = (shape, depth, bev) => { const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bev, bevelSize: bev * 0.85, bevelSegments: 4, curveSegments: 18, steps: 1 }); g.deleteAttribute('uv'); g.rotateY(Math.PI / 2); g.translate(-depth / 2, 0, 0); return toCreasedNormals(g, 0.7); };
  const paint = '#eee6d8', chrome = '#cfd5dc', dark = '#1e2026';
  const body = [P(side(s, 1.64, 0.06), paint)];
  const d = new THREE.Shape(); d.moveTo(-0.7, 0.32); d.lineTo(0.82, 0.32); d.lineTo(0.82, 0.8); d.quadraticCurveTo(0.8, 0.86, 0.7, 0.86); d.lineTo(-0.6, 0.86); d.quadraticCurveTo(-0.7, 0.86, -0.7, 0.8); d.lineTo(-0.7, 0.32);
  for (const sx of [-1, 1]) { const g = side(d, 0.05, 0.03); g.translate(sx * 0.825, 0, 0); body.push(colorize(g, paint)); }
  for (const z of [-2.27, 2.23]) body.push(P(rbox(1.7, 0.08, 0.1, 0.035), chrome, 0, 0.38, z));
  body.push(P(rbox(0.9, 0.16, 0.05, 0.02), dark, 0, 0.47, -2.3));
  body.push(P(rbox(1.5, 0.03, 0.03, 0.012), chrome, 0, 0.885, -0.86));
  for (const sx of [-1, 1]) { body.push(P(Cyl(0.016, 0.016, 0.47, 8), chrome, sx * 0.7, 1.1, -0.74, 0.62, 0, -sx * 0.1)); body.push(P(Box(0.04, 0.02, 0.6), chrome, sx * 0.885, 0.73, -0.06)); }
  body.push(P(Cyl(0.014, 0.014, 1.36, 8), chrome, 0, 1.29, -0.61, 0, 0, Math.PI / 2));
  /* من داخل: سجاد، مقاعد جلد، طبلون، دركسون */
  const tan = '#b8875c', tanD = '#94683f', carpet = '#2a2624', dash = '#3a2f28', inn = [];
  inn.push(P(Box(1.44, 0.03, 1.46), carpet, 0, 0.345, 0.0));
  for (const sx of [-1, 1]) {
    const x = sx * SEAT_X;
    inn.push(P(rbox(0.52, 0.13, 0.54, 0.05), tan, x, 0.395, SEAT_Z));
    inn.push(P(rbox(0.5, 0.64, 0.13, 0.05), tan, x, 0.77, SEAT_Z + 0.36, 0.2));
    inn.push(P(rbox(0.28, 0.17, 0.1, 0.04), tan, x, 1.17, SEAT_Z + 0.46, 0.2));
    for (const k of [-1, 1]) inn.push(P(Box(0.02, 0.5, 0.012), tanD, x + k * 0.12, 0.78, SEAT_Z + 0.43, 0.2));
    inn.push(P(rbox(0.05, 0.44, 1.42, 0.02), tanD, sx * 0.745, 0.6, -0.05));
  }
  inn.push(P(rbox(0.2, 0.22, 0.78, 0.05), dash, 0, 0.45, -0.1));
  inn.push(P(rbox(1.6, 0.22, 0.34, 0.07), dash, 0, 0.81, -0.7));
  inn.push(P(Cyl(0.025, 0.03, 0.24, 8), '#222', -SEAT_X, 0.82, -0.55, 1.22));
  inn.push(P(new THREE.TorusGeometry(0.18, 0.02, 8, 28), '#1c1c1f', -SEAT_X, 0.86, -0.42, -0.45));
  inn.push(P(Box(0.34, 0.03, 0.025), '#2a2a2e', -SEAT_X, 0.86, -0.42, -0.45));
  inn.push(P(Box(0.14, 0.05, 0.03), '#1c1c1f', 0, 1.25, -0.63));
  /* الأنوار: قدام وورا والعدادات */
  const glow = [];
  for (const sx of [-1, 1]) { glow.push(P(Cyl(0.12, 0.12, 0.03, 18), '#fff6df', sx * 0.6, 0.6, -2.315, Math.PI / 2 + 0.25)); glow.push(P(rbox(0.32, 0.07, 0.03, 0.012), '#ff2a3c', sx * 0.6, 0.72, 2.262)); }
  for (const [x, c] of [[-0.52, '#5eead4'], [-0.28, '#fbbf24']]) glow.push(P(Cyl(0.055, 0.055, 0.012, 16), c, x, 0.86, -0.528, Math.PI / 2 - 0.35));
  glow.push(P(Box(0.22, 0.11, 0.012), '#38bdf8', 0.05, 0.84, -0.53, -0.35));
  return { body: merged(body), inn: merged(inn), glow: merged(glow) };
}
function wheelGeo() {
  const p = [P(Cyl(0.36, 0.36, 0.25, 26), '#1b1b1f'), P(Cyl(0.24, 0.24, 0.255, 22), '#c7ccd4'), P(Cyl(0.07, 0.07, 0.27, 12), '#7a808a')];
  for (let i = 0; i < 5; i++) p.push(P(Box(0.05, 0.262, 0.2), '#9aa1ab', 0, 0, 0, 0, (i / 5) * Math.PI * 2, 0, 1, 1, 1));
  const g = merged(p); g.rotateZ(Math.PI / 2); return g;
}

/* ---------- أصوات المكان (تتولّد بالكود، خفيفة، وتنخفض وقت الكلام) ---------- */
class Amb {
  constructor() { this.ac = null; this.k = null; this.on = true; this.g = []; this.next = 0; this.duck = 1; this.vol = 1; }
  ensure() {
    if (this.ac) return this.ac;
    try { this.ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { this.ac = null; return null; }
    const ac = this.ac, n = ac.sampleRate * 3, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    this.noise = b; this.out = ac.createGain(); this.out.gain.value = 0; this.out.connect(ac.destination);
    return ac;
  }
  resume() { if (this.ac && this.ac.state === 'suspended') this.ac.resume().catch(() => {}); }
  src(filt, f, q, gain) {
    const ac = this.ac, s = ac.createBufferSource(); s.buffer = this.noise; s.loop = true;
    const fl = ac.createBiquadFilter(); fl.type = filt; fl.frequency.value = f; fl.Q.value = q; const g = ac.createGain(); g.gain.value = gain;
    s.connect(fl); fl.connect(g); g.connect(this.out); s.start(0, Math.random() * 2.5); this.g.push(s, fl, g); return g;
  }
  osc(type, f, gain, lp) {
    const ac = this.ac, o = ac.createOscillator(); o.type = type; o.frequency.value = f; const fl = ac.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = lp; const g = ac.createGain(); g.gain.value = gain;
    o.connect(fl); fl.connect(g); g.connect(this.out); o.start(); this.g.push(o, fl, g); return { o, g };
  }
  stopAll() { for (const n of this.g) { try { if (n.stop) n.stop(); n.disconnect(); } catch (e) {} } this.g = []; this.h = {}; }
  set(k) {
    this.k = k; if (!this.ac) return; this.stopAll(); const H = this.h = {};
    if (k === 'beach') { H.surf = this.src('lowpass', 650, 0.5, 0); H.hiss = this.src('bandpass', 2600, 0.6, 0); this.src('lowpass', 240, 0.4, 0.16); }
    else if (k === 'home') { this.src('lowpass', 170, 0.4, 0.05); H.leaf = this.src('bandpass', 1300, 0.5, 0.0); }
    else if (k === 'car') { H.road = this.src('lowpass', 420, 0.5, 0.2); H.wind = this.src('bandpass', 760, 0.45, 0.08); H.e1 = this.osc('sawtooth', 41, 0.05, 210); H.e2 = this.osc('sawtooth', 82.6, 0.025, 260); }
    this.level();
  }
  level() { if (!this.ac) return; const v = this.on && this.k && this.k !== 'night' ? 0.55 * this.duck * this.vol : 0; this.out.gain.setTargetAtTime(v, this.ac.currentTime, 0.4); }
  blip(f0, f1, dur, gain, pan) {
    const ac = this.ac, t = ac.currentTime + 0.02, o = ac.createOscillator(), g = ac.createGain(), p = ac.createStereoPanner ? ac.createStereoPanner() : null;
    o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + dur * 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); if (p) { p.pan.value = pan; g.connect(p); p.connect(this.out); } else g.connect(this.out); o.start(t); o.stop(t + dur + 0.05);
  }
  crack() {
    const ac = this.ac, t = ac.currentTime + 0.01, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = this.noise; f.type = 'highpass'; f.frequency.value = 1400 + Math.random() * 2000; g.gain.setValueAtTime(0.05 + Math.random() * 0.07, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03 + Math.random() * 0.05);
    s.connect(f); f.connect(g); g.connect(this.out); s.start(t, Math.random() * 2, 0.12);
  }
  tick(dt, st) {
    if (!this.ac || this.ac.state !== 'running' || !this.on || !this.h) return; const H = this.h, t = this.ac.currentTime;
    if (this.k === 'beach' && H.surf) { H.surf.gain.setTargetAtTime(0.1 + 0.42 * st.wave, t, 0.25); H.hiss.gain.setTargetAtTime(0.02 + 0.12 * st.foam, t, 0.3); if (Math.random() < dt * 7) this.crack(); }
    if (this.k === 'home' && (this.next -= dt) <= 0) {
      this.next = 5 + Math.random() * 9; const pan = Math.random() * 1.6 - 0.8, base = 2600 + Math.random() * 1800, n = 2 + ((Math.random() * 4) | 0);
      for (let i = 0; i < n; i++) setTimeout(() => { if (this.ac && this.k === 'home') this.blip(base * (1 + Math.random() * 0.2), base * (1.25 + Math.random() * 0.3), 0.08 + Math.random() * 0.07, 0.035, pan); }, i * (110 + Math.random() * 90));
      H.leaf.gain.setTargetAtTime(Math.random() * 0.03, t, 1.5);
    }
    if (this.k === 'car' && H.wind) { H.wind.gain.setTargetAtTime(0.06 + 0.05 * (0.5 + 0.5 * Math.sin(t * 0.37) * Math.sin(t * 0.11)), t, 0.6); H.e1.o.frequency.setTargetAtTime(41 + Math.sin(t * 0.21) * 1.2, t, 0.5); if (st.lamp) this.whoosh(); }
  }
  /* مرور عمود النور: نفخة هوا قصيرة */
  whoosh() {
    const ac = this.ac, t = ac.currentTime + 0.01, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = this.noise; f.type = 'bandpass'; f.frequency.setValueAtTime(1500, t); f.frequency.exponentialRampToValueAtTime(700, t + 0.6); f.Q.value = 0.8;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.07, t + 0.18); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
    s.connect(f); f.connect(g); g.connect(this.out); s.start(t, Math.random() * 2, 0.75);
  }
  dispose() { this.stopAll(); if (this.ac) this.ac.close().catch(() => {}); this.ac = null; }
}

/* ================= المكان ================= */
export class Venue {
  constructor(L) {
    this.L = L; this.k = 'night'; this.t = 0; this.travel = 0; this.G = {}; this.built = {};
    const S = L.scene;
    /* ضوء الشمس/القمر وضوء المكان (نار، عمود الشارع) موجودين دايم بقوة صفر: عدد الأنوار ثابت فما تنعاد ترجمة الشادرات */
    this.sun = new THREE.DirectionalLight(0xffffff, 0); this.sun.position.set(0, 10, 0); S.add(this.sun); S.add(this.sun.target);
    this.pt = new THREE.PointLight(0xffa060, 0, 14, 2); S.add(this.pt);
    this.tex = { glow: glowTex(), shadow: shadowTex() };
    this.mat0 = L.floor.material; this.bg0 = S.background.clone(); this.fog0 = S.fog.color.clone();
    this.mote0 = Float32Array.from(L.motes.geometry.attributes.position.array);
    /* ظلال ناعمة تحت القطع (رسمة وحدة لكلها) */
    this.shd = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: this.tex.shadow, transparent: true, depthWrite: false, opacity: 0.5 }), 64);
    this.shd.count = 0; this.shd.frustumCulled = false; this.shd.renderOrder = -1; S.add(this.shd); this.shdDirty = true;
    this.amb = new Amb(); this.cfg = this.conf();
  }
  get walk() { return this.k !== 'car'; }
  get furn() { return this.k !== 'car'; }
  /* الإعدادات: ألوان، إضاءة، ضباب، وحدود المشي لكل مكان */
  conf() {
    return {
      night: { hemi: [0x8a98c0, 0x060608, 0.85], sun: [0xffffff, 0], rim: [0x9fb4ff, 0.7], fog: 0.05, exp: 1.1, shadow: 0.45, lk: 1, b: [-30, 30, -30, 30] },
      home: { hemi: [0xeef3ff, 0xb39878, 1.3], sun: [0xfff0d8, 1.5, new V3(-0.35, 0.75, -0.56)], rim: [0xfff0d8, 0.35], fog: 0.01, bg: 0xe3ebf2, exp: 1.0, shadow: 0.36, lk: 0.22, b: [-7.45, 7.45, -5.45, 7.45] },
      beach: { hemi: [0xffc3a0, 0x6a5070, 1.0], sun: [0xffa66b, 1.6, new V3(0, 0.22, -1)], rim: [0xffb07a, 0.55], fog: 0.009, bg: 0xf0a888, exp: 1.05, shadow: 0.3, lk: 0.5, b: [-28, 28, -3.8, 28] },
      car: { hemi: [0x5c6c9c, 0x1a1520, 0.6], sun: [0xa8b8ff, 0.4, new V3(0.6, 0.7, -0.4)], rim: [0x8fa6ff, 0.35], fog: 0.006, bg: 0x0b1028, exp: 1.12, shadow: 0, lk: 0, b: [-30, 30, -30, 30] },
    };
  }
  clampPos(p) { const b = this.cfg[this.k].b; p.x = clamp(p.x, b[0], b[1]); p.z = clamp(p.z, b[2], b[3]); return p; }
  seat(i) { if (this.k !== 'car') return null; const x = (i ? 1 : -1) * SEAT_X, z = CAR_Z + SEAT_Z; return { x, z, yaw: Math.PI, fx: x * 3.4, fz: z }; }
  get shOp() { return this.cfg[this.k].shadow; }
  get lightK() { return this.cfg[this.k].lk; }

  build(k) {
    if (this.built[k]) return this.G[k];
    const g = this.G[k] = new THREE.Group(); g.visible = false; this.L.scene.add(g); this.built[k] = true;
    if (k === 'home') this.buildHome(g); else if (k === 'beach') this.buildBeach(g); else if (k === 'car') this.buildCar(g);
    return g;
  }
  dome(g) { const m = new THREE.Mesh(new THREE.SphereGeometry(150, 40, 20), skyMat()); m.renderOrder = 50; m.frustumCulled = false; g.add(m); return m; }

  buildHome(g) {
    const W = 8, Z0 = -6, Z1 = 8, H = 4, wall = '#f3ede4', accent = '#cdd3c1', trim = '#fbfaf7', wood = '#9a6a44', R = rng(21), U = this.home = {};
    const fl = new THREE.Mesh(Plane(2 * W, Z1 - Z0).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: woodTex(), roughness: 0.55 }));
    fl.material.map.wrapS = fl.material.map.wrapT = THREE.RepeatWrapping; fl.material.map.repeat.set((2 * W) / 2.4, (Z1 - Z0) / 2.4); fl.position.set(0, 0.002, (Z0 + Z1) / 2); g.add(fl);
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 });
    /* كل جدار مع اللي عليه رسمة وحدة، ويختفي إذا الكاميرا وراه (مثل بيت الدمى) */
    const wallP = (parts, x0, x1, y0, y1, place) => { const w = x1 - x0, h = y1 - y0; if (w > 0.01 && h > 0.01) parts.push(place(Plane(w, h), (x0 + x1) / 2, (y0 + y1) / 2)); };
    const back = [], left = [], right = [], front = [];
    const B = (geo, cx, cy) => P(geo, wall, cx, cy, Z0), win = [-4.2, 0, 4.2], ww = 1.8, wy0 = 0.55, wy1 = 3.35;
    wallP(back, -W, W, 0, wy0, B); wallP(back, -W, W, wy1, H, B);
    let x = -W; for (const c of win) { wallP(back, x, c - ww / 2, wy0, wy1, B); x = c + ww / 2; } wallP(back, x, W, wy0, wy1, B);
    for (const c of win) {
      for (const [fx, fy, fw, fh] of [[c, wy0, ww + 0.16, 0.08], [c, wy1, ww + 0.16, 0.08], [c - ww / 2, (wy0 + wy1) / 2, 0.08, wy1 - wy0], [c + ww / 2, (wy0 + wy1) / 2, 0.08, wy1 - wy0], [c, (wy0 + wy1) / 2, 0.05, wy1 - wy0], [c, wy0 + (wy1 - wy0) * 0.64, ww, 0.05]]) back.push(P(Box(fw, fh, 0.14), trim, fx, fy, Z0 + 0.02));
      back.push(P(Box(ww + 0.3, 0.05, 0.26), trim, c, wy0 - 0.02, Z0 + 0.1));
      back.push(P(Cyl(0.02, 0.02, ww + 1.1, 8), '#b9a58c', c, wy1 + 0.25, Z0 + 0.2, 0, 0, Math.PI / 2));
      for (const sd of [-1, 1]) for (let k = 0; k < 4; k++) back.push(P(Box(0.1, wy1 - 0.05 + 0.2, 0.05), k % 2 ? '#f7f1e6' : '#efe6d6', c + sd * (ww / 2 + 0.12 + k * 0.08), (wy1 + 0.2) / 2, Z0 + 0.18 + (k % 2) * 0.05, 0, sd * (k % 2 ? 0.5 : -0.5)));
    }
    const L0 = (geo, cz, cy) => P(geo, wall, -W, cy, cz, 0, Math.PI / 2), dz0 = -1.5, dz1 = 2.5, dy1 = 3.05;
    wallP(left, Z0, dz0, 0, H, L0); wallP(left, dz1, Z1, 0, H, L0); wallP(left, dz0, dz1, dy1, H, L0);
    for (const [fz, fy, fw, fh] of [[(dz0 + dz1) / 2, dy1, dz1 - dz0 + 0.16, 0.09], [dz0, dy1 / 2, 0.09, dy1], [dz1, dy1 / 2, 0.09, dy1], [(dz0 + dz1) / 2, dy1 / 2, 0.06, dy1], [(dz0 + dz1) / 2, 2.25, dz1 - dz0, 0.05], [(dz0 + dz1) / 2, 0.02, dz1 - dz0, 0.04]]) left.push(P(Box(0.14, fh, fw), trim, -W + 0.02, fy, fz));
    const Rw = (geo, cz, cy) => P(geo, accent, W, cy, cz, 0, -Math.PI / 2); wallP(right, Z0, Z1, 0, H, Rw);
    /* رف كتب مدمج */
    const sz = 0.6, sw = 3.2, sh = 2.5, sd = 0.38;
    for (const k of [-1, 1]) right.push(P(Box(sd, sh, 0.05), wood, W - sd / 2, sh / 2, sz + k * sw / 2));
    for (let i = 0; i <= 4; i++) right.push(P(Box(sd, 0.04, sw), wood, W - sd / 2, 0.08 + i * 0.6, sz));
    const bk = ['#8c4a3c', '#3f5b6b', '#c9a45c', '#5a6e4f', '#d8cbb3', '#6b4b6e', '#2f3d4f', '#b8673f'];
    for (let i = 0; i < 4; i++) { let z = sz - sw / 2 + 0.08; while (z < sz + sw / 2 - 0.1) { if (R() < 0.12) { right.push(P(Cyl(0.07, 0.09, 0.26, 12), R() < 0.5 ? '#e8e2d6' : '#4f6f63', W - 0.2, 0.1 + i * 0.6 + 0.13, z + 0.1)); z += 0.28; continue; } const bw = 0.03 + R() * 0.04, bh = 0.3 + R() * 0.17; right.push(P(Box(0.24, bh, bw), bk[(R() * bk.length) | 0], W - 0.17, 0.1 + i * 0.6 + bh / 2, z, 0, 0, R() < 0.08 ? 0.2 : 0)); z += bw + 0.006; } }
    right.push(P(Box(0.06, 0.95, 1.3), '#3a332d', W - 0.03, 2.05, -3.6));
    right.push(P(Box(0.42, 0.06, 1.7), wood, W - 0.21, 0.82, -3.6)); for (const k of [-1, 1]) right.push(P(Box(0.04, 0.8, 0.04), '#3a332d', W - 0.21, 0.4, -3.6 + k * 0.78));
    const F0 = (geo, cx, cy) => P(geo, wall, cx, cy, Z1, 0, Math.PI), d0 = -6.5, d1 = -5.3;
    wallP(front, -W, d0, 0, H, F0); wallP(front, d1, W, 0, H, F0); wallP(front, d0, d1, 2.3, H, F0);
    for (const [fx, fy, fw, fh] of [[(d0 + d1) / 2, 2.3, d1 - d0 + 0.18, 0.09], [d0, 1.15, 0.09, 2.3], [d1, 1.15, 0.09, 2.3]]) front.push(P(Box(fw, fh, 0.14), trim, fx, fy, Z1 - 0.02));
    front.push(P(Box(d1 - d0, 2.3, 0.04), '#ece5d8', (d0 + d1) / 2, 1.15, Z1 + 0.6));
    /* الوزرة تحت كل جدار */
    back.push(P(Box(2 * W, 0.12, 0.03), trim, 0, 0.06, Z0 + 0.015)); right.push(P(Box(0.03, 0.12, Z1 - Z0), trim, W - 0.015, 0.06, (Z0 + Z1) / 2));
    left.push(P(Box(0.03, 0.12, dz0 - Z0), trim, -W + 0.015, 0.06, (Z0 + dz0) / 2), P(Box(0.03, 0.12, Z1 - dz1), trim, -W + 0.015, 0.06, (dz1 + Z1) / 2));
    front.push(P(Box(W + d0, 0.12, 0.03), trim, (-W + d0) / 2, 0.06, Z1 - 0.015), P(Box(W - d1, 0.12, 0.03), trim, (d1 + W) / 2, 0.06, Z1 - 0.015));
    U.walls = [];
    for (const [parts, test] of [[back, (c) => c.z > Z0 + 0.3], [left, (c) => c.x > -W + 0.3], [right, (c) => c.x < W - 0.3], [front, (c) => c.z < Z1 - 0.3]]) { const m = new THREE.Mesh(merged(parts), mat); g.add(m); U.walls.push([m, test]); }
    const art = new THREE.Mesh(Plane(1.1, 0.78), new THREE.MeshStandardMaterial({ map: artTex(), roughness: 0.9 })); art.position.set(W - 0.065, 2.05, -3.6); art.rotation.y = -Math.PI / 2; U.walls[2][0].add(art);
    const ceil = new THREE.Mesh(Plane(2 * W, Z1 - Z0).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xf7f3ec, roughness: 0.95 })); ceil.position.set(0, H, (Z0 + Z1) / 2); g.add(ceil); U.ceil = ceil;
    const lights = []; for (const lx of [-4, 0, 4]) for (const lz of [-2, 4]) lights.push(P(Cyl(0.13, 0.13, 0.02, 18), '#fffaf0', lx, H - 0.012, lz));
    const lm = new THREE.Mesh(merged(lights), new THREE.MeshBasicMaterial({ vertexColors: true })); g.add(lm); U.ceil.userData.l = lm;
    /* بقع الشمس على الأرض وأشعتها من الشبابيك (الشمس جاية من ورا يسار) */
    const sd3 = new V3(0.35, -0.75, 0.56).normalize(), hit = (p) => { const t = -p.y / sd3.y; return new V3(p.x + sd3.x * t, 0.005, p.z + sd3.z * t); };
    const wins = win.map((c) => [new V3(c - ww / 2, wy0, Z0), new V3(c + ww / 2, wy0, Z0), new V3(c + ww / 2, wy1, Z0), new V3(c - ww / 2, wy1, Z0)]);
    wins.push([new V3(-W, 0.05, dz1), new V3(-W, 0.05, dz0), new V3(-W, dy1, dz0), new V3(-W, dy1, dz1)]);
    const pp = [], pu = [], bp = [], bn = [], bf = [];
    for (const w of wins) {
      const f = w.map(hit), inR = (v) => { v.x = clamp(v.x, -W + 0.02, W - 0.02); v.z = clamp(v.z, Z0 + 0.02, Z1 - 0.02); return v; };
      const q = [inR(f[0].clone()), inR(f[1].clone()), inR(f[2].clone()), inR(f[3].clone())], uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
      for (const i of [0, 1, 2, 0, 2, 3]) { pp.push(q[i].x, q[i].y, q[i].z); pu.push(uv[i][0], uv[i][1]); }
      for (let i = 0; i < 4; i++) {
        const a = w[i], b = w[(i + 1) % 4], c = f[(i + 1) % 4], d = f[i], n = new V3().subVectors(b, a).cross(new V3().subVectors(d, a)).normalize();
        for (const [v, ff] of [[a, 1], [b, 1], [c, 0.15], [a, 1], [c, 0.15], [d, 0.15]]) { bp.push(v.x, v.y, v.z); bn.push(n.x, n.y, n.z); bf.push(ff); }
      }
    }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); pg.setAttribute('uv', new THREE.Float32BufferAttribute(pu, 2));
    U.patch = new THREE.Mesh(pg, new THREE.MeshBasicMaterial({ map: patchTex(), color: 0xffdcaa, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); g.add(U.patch);
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bg.setAttribute('normal', new THREE.Float32BufferAttribute(bn, 3)); bg.setAttribute('f', new THREE.Float32BufferAttribute(bf, 1));
    U.beam = new THREE.Mesh(bg, new THREE.ShaderMaterial({ vertexShader: BEAM_V, fragmentShader: BEAM_F, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uC: { value: col3(0xffe2b8) }, uOp: { value: 0.07 } } }));
    U.beam.frustumCulled = false; g.add(U.beam); U.wins = wins; U.sd = sd3;
    /* برّا: حديقة وشجر وسماء نهار */
    const trees = []; for (let i = 0; i < 22; i++) { const a = R() * Math.PI * 2, r = 13 + R() * 26, tx = Math.cos(a) * r, tz = 1 + Math.sin(a) * r; if (Math.abs(tx) < 10 && tz > -8 && tz < 10) continue; trees.push(...treeParts(R, tx, tz, 0.9 + R() * 0.8)); }
    for (let i = 0; i < 3; i++) trees.push(...treeParts(R, -4.5 + i * 4.2, -9.5 - R() * 2, 0.85 + R() * 0.3));
    trees.push(...treeParts(R, -11, 0.5, 1.1), ...treeParts(R, -12.5, 4, 0.9));
    g.add(new THREE.Mesh(merged(trees), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 })));
    U.sky = this.dome(g); setSky(U.sky.material, { top: 0x6fa8e0, mid: 0xb5d4ee, hor: 0xe9eef0, low: 0x9fb48e, sun: 0xfffbea, glow: 0xfff2d0, sunD: sd3.clone().negate(), sunR: 0.0009, cloud: 0.35 });
    this.grass = new THREE.MeshStandardMaterial({ map: grassTex([46, 46]), roughness: 1 });
  }

  buildBeach(g) {
    const R = rng(33), U = this.beach = {};
    this.sand = new THREE.MeshStandardMaterial({ map: sandTex([44, 44]), roughness: 1 });
    U.sea = new THREE.Mesh(Plane(560, 250).rotateX(-Math.PI / 2), seaMat({ base: -5.6, run: 1.5, glit: 1, ax: [0, 1], deep: 0x274a6a, near: 0x3f7f86, sky: 0x9a6f9a, hor: 0xf3a77f, sunC: 0xffc488, sunD: new V3(0, 0.06, -1), foam: 0xfdf3e6, wet: 0x8a6b4b }));
    U.sea.position.set(0, 0.015, -3.6 - 125); g.add(U.sea);
    const p = [];
    for (const [x, z, h, l, a] of [[-6.8, -1.6, 5.6, 0.55, 2.6], [-9.6, 2.8, 6.4, 0.4, 3.0], [-12.5, -0.4, 5.0, 0.6, 2.2], [7.6, -0.9, 5.8, 0.5, -2.7], [10.8, 3.4, 6.6, 0.35, -2.9], [14.5, 0.4, 5.2, 0.5, -2.4]]) p.push(...palmParts(R, h, l, a, x, z));
    for (const [x, z, s] of [[-5, -3.3, 0.5], [-4.2, -3.6, 0.3], [6.2, -3.4, 0.6], [5.4, -3.1, 0.28], [-15, -3.8, 0.9]]) p.push(P(new THREE.DodecahedronGeometry(s, 0), '#6e6672', x, s * 0.45, z, R(), R(), R(), 1, 0.65, 1));
    /* ورا: كثبان رمل بعشب، نخل، وكوخين أنوارهم شغّالة */
    for (let i = 0; i < 16; i++) { const x = -34 + i * 4.6 + R() * 2, z = 17 + R() * 9; p.push(P(new THREE.SphereGeometry(1, 14, 8), R() < 0.5 ? '#d8b88b' : '#cfae80', x, -0.25, z, 0, R() * 3, 0, 3.6 + R() * 3, 1 + R() * 0.9, 2.6 + R() * 2)); for (let t = 0; t < 7; t++) p.push(P(new THREE.ConeGeometry(0.06, 0.55 + R() * 0.4, 4), R() < 0.5 ? '#7d8a4c' : '#6a7a40', x + (R() - 0.5) * 4, 0.55 + R() * 0.3, z - 1.2 + (R() - 0.5) * 1.5, (R() - 0.5) * 0.5, 0, (R() - 0.5) * 0.5)); }
    for (const [x, z, h, a] of [[-4, 14, 6.2, 0.4], [3.5, 15.5, 5.4, -0.3], [-18, 12, 6.0, 0.6], [19, 13, 5.8, -0.5]]) p.push(...palmParts(R, h, 0.3, a, x, z));
    U.huts = [[-9, 22], [12, 23.5]]; for (const [x, z] of U.huts) { p.push(P(Box(3.2, 2.2, 2.6), '#9b7653', x, 1.1, z), P(new THREE.ConeGeometry(2.6, 1.4, 4), '#6f4f36', x, 2.9, z, 0, Math.PI / 4, 0, 1, 1, 0.85), P(Box(1.2, 0.08, 1.6), '#7f6046', x, 0.04, z - 1.9)); }
    for (let z = -2.5; z > -34; z -= 3) for (const sx of [-1, 1]) p.push(P(Cyl(0.08, 0.09, 1.8, 7), '#5f4632', 17 + sx * 0.9, 0.0, z));
    for (let z = -1.5; z > -34; z -= 0.42) p.push(P(Box(2.1, 0.06, 0.36), R() < 0.5 ? '#8f6e50' : '#7f6046', 17, 0.92, z));
    /* سجادة بحر مقلّمة نقدر نجلس عليها، وفانوسين */
    const st = ['#e9e1d0', '#d0705a', '#e9e1d0', '#3f7f86', '#e9e1d0', '#d9a441', '#e9e1d0'];
    for (let i = 0; i < st.length; i++) p.push(P(Box(0.32, 0.012, 2.2), st[i], -0.96 + i * 0.32, 0.007, 1.2));
    for (const [x, z] of [[-1.5, 0.3], [1.3, 2.3]]) { p.push(P(Cyl(0.1, 0.11, 0.04, 10), '#2e2a26', x, 0.02, z)); p.push(P(Cyl(0.012, 0.012, 0.3, 6), '#2e2a26', x + 0.08, 0.17, z)); p.push(P(Cyl(0.1, 0.1, 0.03, 10), '#2e2a26', x, 0.31, z)); }
    /* النار: حجارة وحطب */
    const fx = 2.7, fz = 0.6; for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; p.push(P(new THREE.DodecahedronGeometry(0.13, 0), '#5b5560', fx + Math.cos(a) * 0.46, 0.07, fz + Math.sin(a) * 0.46, a, a * 2, 0, 1, 0.7, 1)); }
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + 0.3; p.push(P(Cyl(0.04, 0.06, 0.7, 7), i % 2 ? '#4a3020' : '#3b2618', fx - Math.sin(a) * 0.2, 0.21, fz - Math.cos(a) * 0.2, 0.6, a, 0, 1, 1, 1, 'YXZ')); }
    g.add(new THREE.Mesh(merged(p), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 })));
    const lan = []; for (const [x, z] of [[-1.5, 0.3], [1.3, 2.3]]) lan.push(P(Cyl(0.075, 0.075, 0.24, 12), '#ffd79a', x, 0.17, z));
    for (const [x, z] of U.huts) for (const k of [-0.7, 0.7]) lan.push(P(Box(0.6, 0.6, 0.04), '#ffc46b', x + k, 1.3, z - 1.32));
    g.add(new THREE.Mesh(merged(lan), new THREE.MeshBasicMaterial({ vertexColors: true })));
    U.fire = []; const ft = flameTex();
    for (let i = 0; i < 4; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: ft, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: i ? 0xffb070 : 0xffe2a8 })); s.userData.ph = i * 1.7; s.position.set(fx + (i - 1.5) * 0.07, 0.42, fz + ((i * 37) % 5 - 2) * 0.04); g.add(s); U.fire.push(s); }
    U.ember = new THREE.Mesh(Plane(1.6, 1.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: this.tex.glow, color: 0xff7a30, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false })); U.ember.position.set(fx, 0.02, fz); g.add(U.ember);
    U.fx = fx; U.fz = fz;
    U.sky = this.dome(g); setSky(U.sky.material, { top: 0x2c3170, mid: 0xc56f8c, hor: 0xffb377, low: 0x6d6b8c, sun: 0xfff1c9, glow: 0xff8f52, sunD: new V3(0, 0.04, -1), sunR: 0.0016, cloud: 0.8, stars: 0.35 });
  }

  buildCar(g) {
    const R = rng(51), U = this.car = {};
    const c = carParts(), car = U.car = new THREE.Group(); car.position.set(0, 0, CAR_Z); g.add(car);
    U.env = this.envFrom(U.envO = { top: 0x0e1640, mid: 0x3a3a78, hor: 0xd88a6a, low: 0x15142a, sun: 0xffd2a0, glow: 0xff9a6a, sunD: new V3(0, -0.05, -1), sunR: 0, stars: 1, hills: 1, moon: 1, moonD: new V3(0.55, 0.42, -0.72) });
    car.add(new THREE.Mesh(c.body, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.35, envMap: U.env, envMapIntensity: 0.9 })));
    car.add(new THREE.Mesh(c.inn, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 })));
    car.add(new THREE.Mesh(c.glow, new THREE.MeshBasicMaterial({ vertexColors: true })));
    const glass = new THREE.Mesh(Plane(1.4, 0.43), new THREE.MeshStandardMaterial({ color: 0xbfd8ff, transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.2, envMap: U.env, depthWrite: false, side: THREE.DoubleSide })); glass.position.set(0, 1.105, -0.735); glass.rotation.x = 0.62; car.add(glass);
    const wg = wheelGeo(), wm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.3, envMap: U.env }); U.wheels = [];
    for (const [x, z] of [[-0.8, -1.38], [0.8, -1.38], [-0.8, 1.38], [0.8, 1.38]]) { const w = new THREE.Mesh(wg, wm); w.position.set(x, 0.36, z); car.add(w); U.wheels.push(w); }
    /* شعاع النور قدّام ودايرة نوره على الطريق */
    const beam = new THREE.ShaderMaterial({ vertexShader: `varying float vA; void main(){ vA = clamp(-position.z / 26.0, 0.0, 1.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`, fragmentShader: `varying float vA; uniform float uOp; void main(){ gl_FragColor = vec4(vec3(1.0, 0.95, 0.82) * (1.0 - vA) * (1.0 - vA) * uOp, 1.0); }`, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uOp: { value: 0.09 } } });
    for (const sx of [-1, 1]) { const cg = new THREE.CylinderGeometry(0.1, 2.4, 26, 18, 1, true); cg.rotateX(Math.PI / 2); cg.translate(0, 0, -13); const m = new THREE.Mesh(cg, beam); m.position.set(sx * 0.6, 0.6, -2.26); m.rotation.x = -0.035; car.add(m); }
    const pool = new THREE.Mesh(Plane(5, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: this.tex.glow, color: 0xfff0d0, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false })); pool.position.set(0, 0.012, -11); car.add(pool);
    /* الطريق والأرض */
    U.road = roadTex([1, 36]); const road = new THREE.Mesh(Plane(7.2, 432).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: U.road, roughness: 0.82 })); road.position.set(-1.8, 0.004, -150); g.add(road);
    U.gnd = sandTex([90, 90]); const gnd = new THREE.Mesh(Plane(640, 640).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: U.gnd, color: 0x7d6e60, roughness: 1 })); gnd.position.set(0, -0.01, -150); g.add(gnd);
    const rail = new THREE.Mesh(Box(0.05, 0.22, 432), new THREE.MeshStandardMaterial({ color: 0x9aa3ad, roughness: 0.4, metalness: 0.5, envMap: U.env })); rail.position.set(3.4, 0.62, -150); g.add(rail);
    U.sea = new THREE.Mesh(Plane(400, 432).rotateX(-Math.PI / 2), seaMat({ base: -8.2, run: 1.0, glit: 0.9, ax: [-1, 0], deep: 0x0a1530, near: 0x15304a, sky: 0x1c2456, hor: 0x2b2a55, sunC: 0xcfdcff, sunD: new V3(0.55, 0.42, -0.72), foam: 0xbfcbe0, wet: 0x2a2630 }));
    U.sea.position.set(6.4 + 200, 0.01, -150); g.add(U.sea);
    /* أشياء تمر: أعمدة نور، دواير نورها، شبك الحماية، نخل */
    const lp = merged([P(Cyl(0.16, 0.2, 0.5, 10), '#4a505c', 0, 0.25, 0), P(Cyl(0.06, 0.08, 6.4, 8), '#5b6270', 0, 3.2, 0), P(Box(1.85, 0.08, 0.08), '#5b6270', -0.9, 6.36, 0), P(rbox(0.5, 0.12, 0.26, 0.04), '#3a3f48', -1.75, 6.3, 0)]);
    const N = 13, SP = 34; U.N = N; U.SP = SP;
    U.lamps = new THREE.InstancedMesh(lp, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.3 }), N); U.lamps.frustumCulled = false; g.add(U.lamps);
    U.pools = new THREE.InstancedMesh(Plane(6, 9).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: this.tex.glow, color: 0xffc98a, transparent: true, opacity: 0.38, blending: THREE.AdditiveBlending, depthWrite: false }), N); U.pools.frustumCulled = false; g.add(U.pools);
    const gp = new THREE.BufferGeometry(); gp.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(N * 3), 3));
    U.glows = new THREE.Points(gp, new THREE.PointsMaterial({ map: this.tex.glow, color: 0xffd9a0, size: 1.6, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); U.glows.frustumCulled = false; g.add(U.glows);
    U.posts = new THREE.InstancedMesh(Box(0.08, 0.62, 0.08), new THREE.MeshStandardMaterial({ color: 0x8a929c, roughness: 0.5 }), 80); U.posts.frustumCulled = false; g.add(U.posts);
    const palm = merged(palmParts(R, 6, 0.3, 0)); U.palmN = 14; U.palmZ = []; U.palmX = []; U.palmS = [];
    for (let i = 0; i < U.palmN; i++) { U.palmZ.push(i * 26 + R() * 12); U.palmX.push(-8 - R() * 5); U.palmS.push(0.8 + R() * 0.45); }
    U.palms = new THREE.InstancedMesh(palm, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), U.palmN); U.palms.frustumCulled = false; g.add(U.palms);
    U.sky = this.dome(g); setSky(U.sky.material, { top: 0x0e1640, mid: 0x3a3a78, hor: 0xd88a6a, low: 0x15142a, sun: 0xffd2a0, glow: 0xff9a6a, sunD: new V3(0, -0.05, -1), sunR: 0, stars: 1, hills: 1, moon: 1, moonD: new V3(0.55, 0.42, -0.72) });
    this.carMove(0);
  }
  /* انعكاس السماء على صبغ السيارة والكروم: نرسم القبة مرة وحدة لخريطة انعكاس */
  envFrom(o) {
    try {
      const sc = new THREE.Scene(), m = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), skyMat()); setSky(m.material, o); m.material.uniforms.uStars.value = 0; sc.add(m);
      const pm = new THREE.PMREMGenerator(this.L.R), rt = pm.fromScene(sc, 0, 0.1, 100); pm.dispose(); m.geometry.dispose(); m.material.dispose(); this._rt = rt; return rt.texture;
    } catch (e) { return null; }
  }
  /* الجوال سحب ذاكرة الرسم ورجّعها: خريطة الانعكاس مرسومة (مو صورة محفوظة)، فنرسمها من جديد */
  relit() {
    this.shdDirty = true; const U = this.car; if (!U || !U.envO) return; const old = U.env, rt = this._rt, t = this.envFrom(U.envO); if (!t) return; U.env = t;
    this.G.car.traverse((o) => { for (const m of o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []) if (m.envMap === old) m.envMap = t; }); if (rt) rt.dispose();
  }
  carMove(dt) {
    const U = this.car, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s1 = new V3(1, 1, 1), L = U.N * U.SP, pos = U.glows.geometry.attributes.position;
    this.travel += 16 * dt; const tr = this.travel; let near = 1e9, nz = 0;
    for (let i = 0; i < U.N; i++) {
      let z = ((i * U.SP + tr) % L); z = z - L + 60;
      m4.compose(_p.set(2.9, 0, z), q, s1); U.lamps.setMatrixAt(i, m4);
      m4.compose(_p.set(0.4, 0.014, z), q, s1); U.pools.setMatrixAt(i, m4);
      pos.setXYZ(i, 1.15, 6.22, z); const d = Math.abs(z - CAR_Z); if (d < near) { near = d; nz = z; }
    }
    U.lamps.instanceMatrix.needsUpdate = true; U.pools.instanceMatrix.needsUpdate = true; pos.needsUpdate = true;
    for (let i = 0; i < 80; i++) { const z = ((i * 4 + tr) % 320) - 260; m4.compose(_p.set(3.4, 0.31, z), q, s1); U.posts.setMatrixAt(i, m4); } U.posts.instanceMatrix.needsUpdate = true;
    const PL = U.palmN * 26 + 12;
    for (let i = 0; i < U.palmN; i++) { const z = ((U.palmZ[i] + tr) % PL) - PL + 60, s = U.palmS[i]; q.setFromEuler(_e.set(0, i * 1.3, 0)); m4.compose(_p.set(U.palmX[i], 0, z), q, _s.set(s, s, s)); U.palms.setMatrixAt(i, m4); } U.palms.instanceMatrix.needsUpdate = true;
    U.road.offset.y = (tr / 12) % 1; U.gnd.offset.y = (tr / (640 / 90)) % 1;
    for (const w of U.wheels) w.rotation.x -= (16 / 0.36) * dt;
    const k = Math.max(0, 1 - near / 15); this.pt.position.set(1.15, 5.6, nz); this.pt.color.setHex(0xffc98a); this._lampI = 46 * k * k;
    const was = this._pass; this._pass = near < 3; this._lampHit = this._pass && !was;
    U.car.position.y = Math.sin(this.t * 11) * 0.003 + Math.sin(this.t * 2.3) * 0.004; U.car.rotation.z = Math.sin(this.t * 0.8) * 0.004;
  }

  /* تبديل المكان (يصير وقت ما الشاشة مغطاة بالتلاشي) */
  set(k) {
    if (!PLACE_K.includes(k)) k = 'night';
    const L = this.L, S = L.scene, C = this.cfg[k];
    if (k !== 'night') this.build(k);
    for (const [kk, g] of Object.entries(this.G)) g.visible = kk === k;
    this.k = k;
    S.background.set(C.bg != null ? C.bg : this.bg0); S.fog.color.set(C.bg != null ? C.bg : this.fog0);
    L.hemi.color.setHex(C.hemi[0]); L.hemi.groundColor.setHex(C.hemi[1]);
    this.sun.color.setHex(C.sun[0]); if (C.sun[2]) this.sun.position.copy(C.sun[2]).normalize().multiplyScalar(30);
    L.R.toneMappingExposure = C.exp; if (L.rimSet) L.rimSet(C.rim);
    L.floor.visible = k !== 'car';
    /* العشب برّا أنزل من أرضية البيت ٣ سم: كانوا شبه لاصقين (٢ ملم) فيطلع العشب مثلثات خضراء على الخشب بالنظارة */
    L.floor.position.y = k === 'home' ? -0.03 : 0;
    L.floor.material = k === 'home' ? this.grass : k === 'beach' ? this.sand : this.mat0;
    const M = L.motes, mp = M.geometry.attributes.position;
    M.visible = k === 'night' || k === 'home';
    if (k === 'home') { this.homeMotes(mp); M.material.color.setHex(0xfff0cc); M.material.size = 0.04; M.material.opacity = 0.7; }
    else { mp.array.set(this.mote0); mp.needsUpdate = true; M.material.color.setHex(0xc7d2fe); M.material.size = 0.09; M.material.opacity = 0.55; }
    this.pt.intensity = 0; this._lampI = 0; this.shdDirty = true;
    this.amb.set(k);
  }
  homeMotes(mp) {
    const U = this.home, R = rng(77), n = mp.count;
    for (let i = 0; i < n; i++) {
      const w = U.wins[i % U.wins.length], u = R(), v = R(), a = w[0].clone().lerp(w[1], u), b = w[3].clone().lerp(w[2], u), o = a.lerp(b, v), t = (o.y / -U.sd.y) * (0.1 + R() * 0.85);
      mp.setXYZ(i, o.x + U.sd.x * t + (R() - 0.5) * 0.3, o.y + U.sd.y * t, o.z + U.sd.z * t + (R() - 0.5) * 0.3);
    }
    mp.needsUpdate = true; this._mb = Float32Array.from(mp.array);
  }
  shadows() {
    const L = this.L, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(); let n = 0;
    const SZ = { sofa: [2.5, 1.35], table: [1.45, 1.45], plant: [0.8, 0.8], lamp: [0.75, 0.75], tv: [2.6, 0.9], orb: [0.9, 0.9] };
    for (const r of L.objs.values()) { const s = SZ[r.o.k]; if (!s || n >= 64) continue; q.setFromAxisAngle(_up, r.o.r); m4.compose(_p.set(r.o.x, 0.024, r.o.z), q, _s.set(s[0], 1, s[1])); this.shd.setMatrixAt(n++, m4); }
    this.shd.count = n; this.shd.instanceMatrix.needsUpdate = true; this.shdDirty = false;
  }

  /* كل فريم: الحركة، الأنوار، تعتيم السينما، والأصوات */
  update(dt, cam, ci) {
    this.t += dt; const L = this.L, C = this.cfg[this.k], dim = 1 - 0.7 * ci, k = this.k, G = this.G[k];
    L.hemi.intensity = C.hemi[2] * dim; L.scene.fog.density = C.fog * (1 - 0.55 * ci); this.sun.intensity = C.sun[1] * (1 - 0.8 * ci);
    if (this.shdDirty) this.shadows();
    this.shd.visible = this.furn && this.shOp > 0; this.shd.material.opacity = this.shOp;
    const st = { wave: 0, foam: 0, lamp: false };
    if (G) for (const c of G.children) if (c.material && c.material.uniforms && c.material.uniforms.uT) c.material.uniforms.uT.value = this.t;
    if (k === 'home') {
      const U = this.home; for (const [m, test] of U.walls) m.visible = test(cam.position);
      U.ceil.visible = U.ceil.userData.l.visible = cam.position.y < 3.95;
      U.sky.position.copy(cam.position); U.sky.material.uniforms.uDim.value = dim;
      U.patch.material.opacity = 0.5 * (1 - 0.85 * ci); U.beam.material.uniforms.uOp.value = 0.07 * (1 - 0.9 * ci);
      const mp = L.motes.geometry.attributes.position, a = mp.array, b = this._mb, t = this.t;
      if (b) { for (let i = 0; i < a.length; i += 3) { a[i] = b[i] + Math.sin(t * 0.21 + i) * 0.14; a[i + 1] = b[i + 1] + Math.sin(t * 0.17 + i * 1.3) * 0.1; a[i + 2] = b[i + 2] + Math.cos(t * 0.19 + i * 0.7) * 0.14; } mp.needsUpdate = true; }
    } else if (k === 'beach') {
      const U = this.beach; U.sky.position.copy(cam.position); U.sky.material.uniforms.uDim.value = dim; U.sea.material.uniforms.uDim.value = 1 - 0.5 * ci;
      for (const s of U.fire) { const u = s.userData; const f = 0.75 + 0.25 * Math.sin(this.t * 9 + u.ph) * Math.sin(this.t * 5.3 + u.ph * 2); s.scale.set(0.36 * f, 0.72 * f * (1.1 - 0.2 * Math.sin(this.t * 7 + u.ph)), 1); s.position.y = 0.18 + 0.32 * f; }
      const fl = 0.8 + 0.2 * Math.sin(this.t * 13) * Math.sin(this.t * 7.7) + 0.06 * Math.sin(this.t * 31);
      this.pt.position.set(U.fx, 0.75, U.fz); this.pt.color.setHex(0xff8a3d); this.pt.distance = 11; this.pt.intensity = 16 * fl * (1 - 0.3 * ci); U.ember.material.opacity = 0.45 * fl;
      const ph = ((this.t / 7.5) % 1); st.wave = ph < 0.3 ? Math.sin((ph / 0.3) * Math.PI * 0.5) : Math.max(0, 1 - (ph - 0.3) / 0.45); st.foam = ph > 0.22 && ph < 0.6 ? 1 - Math.abs(ph - 0.38) / 0.22 : 0;
    } else if (k === 'car') {
      const U = this.car; this.carMove(dt); U.sky.position.copy(cam.position); U.sky.material.uniforms.uDim.value = dim;
      U.sea.material.uniforms.uTr.value = this.travel; this.pt.distance = 16; this.pt.intensity = this._lampI * (1 - 0.5 * ci); st.lamp = this._lampHit;
    }
    const talk = (L.me && L.me.level > 0.035 && !L.me.muted) || (L.other && L.other.level > 0.035 && !L.other.muted), duck = talk ? 0.5 : 1;
    if (duck !== this.amb.duck) { this.amb.duck = duck; this.amb.level(); }
    this.amb.tick(dt, st);
  }
  /* أول لمسة: نشغّل الصوت (المتصفح ما يسمح قبلها) */
  wake() { if (!this.amb.on) return; const fresh = !this.amb.ac; if (!this.amb.ensure()) return; this.amb.resume(); if (fresh || !this.amb.h) this.amb.set(this.k); }
  setSound(on) { this.amb.on = !!on; if (on) { this.amb.ensure(); this.amb.resume(); this.amb.set(this.k); } this.amb.level(); }
  dispose() {
    this.amb.dispose();
    for (const g of Object.values(this.G)) { g.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); g.removeFromParent(); }
    this.shd.geometry.dispose(); this.shd.material.dispose(); this.shd.removeFromParent(); this.sun.removeFromParent(); this.sun.target.removeFromParent(); this.pt.removeFromParent();
    for (const t of Object.values(this.tex)) t.dispose(); if (this._rt) this._rt.dispose();
    for (const m of [this.grass, this.sand]) if (m) { m.map.dispose(); m.dispose(); }
  }
}
