/* أماكن «مساحتنا»: كل مكان مشهد خفيف (رسمات قليلة مدموجة)، يتبدّل بنعومة، والاثنين يشوفون نفس المكان.
   الليل (الأصلي)، الفيلا على البحر (مكان واقعي: ../shared/villa)، البحر وقت الغروب، ومشوار بسيارة مكشوفة على طريق البحر. */
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from '../saeq-albatal/lib/utils/BufferGeometryUtils.js';
import { Villa, SITES, push, ground, timeNow } from '../shared/villa/villa.js';
import { Way, near, camFit, cast } from '../shared/villa/room.js';
import { Air } from '../shared/villa/air.js';

const V3 = THREE.Vector3;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (k, dt) => 1 - Math.exp(-k * dt);

export const CAR_ID = '_car';
/* أي مكان هنا يشتغل بمحرّك الأماكن الواقعية (shared/villa) */
const SITE_OF = { home: 'villa', beach: 'beach' };
export const PLACES = [
  { k: 'night', ic: '🌌', nm: 'الليل', d: 'سماء ونجوم وهدوء' },
  { k: 'home', ic: '🏡', nm: 'الفيلا', d: 'بيتكم على البحر' },
  { k: 'beach', ic: '🏖️', nm: 'البحر', d: 'رمل وموج ونار وعريش' },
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
const sandTex = (rep) => ctex(256, 256, (g, w, h) => {
  const R = rng(11); g.fillStyle = '#e4cba0'; g.fillRect(0, 0, w, h);
  g.globalAlpha = 0.07; for (let y = 0; y < h; y += 9) { g.fillStyle = y % 18 ? '#c9a676' : '#f4e3c6'; g.fillRect(0, y + Math.sin(y) * 2, w, 4); } g.globalAlpha = 1;
  speckle(g, w, h, R, 4200, ['#cfae80', '#f3e3c5', '#b89466', '#e9d4ae', '#a98a62']);
}, rep);
const roadTex = (rep) => ctex(128, 512, (g, w, h) => {
  const R = rng(3); g.fillStyle = '#2b2d32'; g.fillRect(0, 0, w, h); speckle(g, w, h, R, 2600, ['#3a3c42', '#202227', '#4a4c52'], 1.4);
  g.fillStyle = 'rgba(236,236,226,.88)'; g.fillRect(5, 0, 4, h); g.fillRect(w - 9, 0, 4, h);
  g.fillRect(w / 2 - 2, 0, 4, 128);
}, rep);
const glowTex = () => ctex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 1, 32, 32, 31); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
const shadowTex = () => ctex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(0,0,0,.62)'); r.addColorStop(0.55, 'rgba(0,0,0,.3)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });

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
  stopAll() { if (this.h && this.h.air) this.h.air.stop(); for (const n of this.g) { try { if (n.stop) n.stop(); n.disconnect(); } catch (e) {} } this.g = []; this.h = {}; }
  set(k) {
    this.k = k; if (!this.ac) return; this.stopAll(); const H = this.h = {};
    if (SITE_OF[k]) { H.air = new Air(1); H.air.start(this.ac, this.out); H.t = 0; }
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
  tick(dt, st) {
    if (!this.ac || this.ac.state !== 'running' || !this.on || !this.h) return; const H = this.h, t = this.ac.currentTime;
    if (H.air && (H.t -= dt) <= 0) { H.t = 0.2; const c = st.cam; if (c) { c.getWorldDirection(_p); const n = near(c.position, Math.atan2(_p.x, _p.z), SITE_OF[this.k]); H.air.set(n.sea, n.in, n.fire * (st.fire || 0), n.pan); } }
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
    /* الفيلا: الشخصيات تاخذ ضوءها من نفس المكان (مسابير محسوبة مسبقاً). موجود دايم بقوة صفر عشان ما تنعاد الشادرات */
    this.lp = new THREE.LightProbe(); this.lp.intensity = 0; S.add(this.lp); this.lpT = new THREE.LightProbe(); this.tm = 'auto'; this.vs = {}; this._vp = {}; this._vt = {}; this._ways = new WeakMap();
    this.amb = new Amb(); this.cfg = this.conf();
  }
  get walk() { return this.k !== 'car'; }
  get furn() { return this.k !== 'car'; }
  /* الإعدادات: ألوان، إضاءة، ضباب، وحدود المشي لكل مكان */
  conf() {
    return {
      night: { hemi: [0x8a98c0, 0x060608, 0.85], sun: [0xffffff, 0], rim: [0x9fb4ff, 0.7], fog: 0.05, exp: 1.1, shadow: 0.45, lk: 1, b: [-30, 30, -30, 30] },
      home: { hemi: [0xffffff, 0x000000, 0], sun: [0xffffff, 0], rim: [0xfff0d8, 0.12], fog: 0, bg: 0x04060a, exp: 1, shadow: 0.42, lk: 0, b: [-30, 30, -30, 30] },
      beach: { hemi: [0xffffff, 0x000000, 0], sun: [0xffffff, 0], rim: [0xfff0d8, 0.16], fog: 0, bg: 0x04060a, exp: 1, shadow: 0.34, lk: 0, b: [-30, 30, -30, 30] },
      car: { hemi: [0x5c6c9c, 0x1a1520, 0.6], sun: [0xa8b8ff, 0.4, new V3(0.6, 0.7, -0.4)], rim: [0x8fa6ff, 0.35], fog: 0.006, bg: 0x0b1028, exp: 1.12, shadow: 0, lk: 0, b: [-30, 30, -30, 30] },
    };
  }
  /* الفيلا والشاطئ: أماكن واقعية ضوءها محسوب، وفيها أثاث ثابت. والفيلا وحدها فيها جدران */
  get real() { return !!SITE_OF[this.k]; }
  get walls() { return this.k === 'home'; }
  /* تعريف المكان الواقعي (حدوده، قطعه الثابتة، مكان الدخول). المكان العادي: null */
  siteOf(k = this.k) { return SITE_OF[k] ? SITES[SITE_OF[k]] : null; }
  isReal(k) { return !!SITE_OF[k]; }
  get villa() { return this.vs[this.k] || null; }
  /* الوقت: تلقائي حسب ساعة الجهاز، أو اللي تختارونه */
  get tmk() { return this.tm === 'auto' ? timeNow() : this.tm; }
  /* المكان كبير: ننزّله وأنت بمكانك، وبعدها ننتقل. p = التقدّم ٠..١ */
  prepare(k, p) {
    if (!SITE_OF[k]) return Promise.resolve(true); const was = this.vs[k]; this._pv = p || null; this._pk = k; clearTimeout(this._vt[k]);
    if (was && was.ready) return was.k === this.tmk ? Promise.resolve(true) : was.set(this.tmk).then(() => true, () => true);
    if (this._vp[k]) return this._vp[k]; const v = (this.vs[k] = new Villa({ site: SITE_OF[k], onProgress: (x) => { if (this._pv && this._pk === k) this._pv(x); } })), end = () => { if (this._vp[k] === job) delete this._vp[k]; };
    const job = (this._vp[k] = v.load(this.tmk).then(() => { end(); return !v.dead; }, () => { end(); if (this.vs[k] === v) delete this.vs[k]; v.dispose(); return false; })); return job;
  }
  /* طلعنا من المكان: نفضّي ذاكرته بعد شوي (لو رجعت بسرعة تلقاه جاهز) */
  villaOff(k) { const v = this.vs[k]; if (!v || this._vp[k] || this.k === k) return; delete this.vs[k]; if (this.G[k]) { this.G[k].removeFromParent(); delete this.G[k]; this.built[k] = false; } v.dispose(); }
  /* النقطة الجاية بالطريق (من الأبواب وحوالين الأثاث). المكان العادي: المكان نفسه */
  way(av, x, z) { const Q = this.siteOf(); if (!Q) { const o = this._wo || (this._wo = { x: 0, z: 0, last: true }); o.x = x; o.z = z; return o; } let w = this._ways.get(av); if (!w || w.site !== Q) { w = new Way(this.walls ? null : Q); w.site = Q; this._ways.set(av, w); } return w.to(av.pos.x, av.pos.z, x, z); }
  get grow() { return this.real ? 0 : 0.9; }
  /* بينهم جدار؟ */
  sees(a, b) { return !this.walls || cast(a, b, 0.01) > 0.985; }
  /* الكاميرا ما تدخل جدار، وما تنزل تحت الرمل والماي */
  camFit(at, c) { if (this.walls) return camFit(at, c); if (this.real) c.y = Math.max(c.y, 0.35); return c; }
  /* لمست جدار؟ الأرض اللي وراه ما تنحسب: نوقف عند الجدار */
  floorHit(o, p) { if (!this.walls) return p; const t = cast(o, p, 0.02); if (t < 0.999) { p.x = o.x + (p.x - o.x) * t; p.z = o.z + (p.z - o.z) * t; } return p; }
  clampPos(p) { if (this.real) return push(p, 0.24, this.walls ? null : this.siteOf()); const b = this.cfg[this.k].b; p.x = clamp(p.x, b[0], b[1]); p.z = clamp(p.z, b[2], b[3]); return p; }
  /* ارتفاع الأرض تحت الرجل: الشاطئ ينزل للبحر، والعريش مرفوع شوي */
  gy(x, z) { return this.real && !this.walls ? ground(x, z, this.siteOf()) : 0; }
  seat(i) { if (this.k !== 'car') return null; const x = (i ? 1 : -1) * SEAT_X, z = CAR_Z + SEAT_Z; return { x, z, yaw: Math.PI, fx: x * 3.4, fz: z }; }
  get shOp() { return this.cfg[this.k].shadow; }
  get lightK() { return this.cfg[this.k].lk; }

  build(k) {
    if (this.built[k]) return this.G[k];
    const g = this.G[k] = new THREE.Group(); g.visible = false; this.L.scene.add(g); this.built[k] = true;
    if (SITE_OF[k]) { if (this.vs[k]) g.add(this.vs[k].group); } else if (k === 'car') this.buildCar(g);
    return g;
  }
  dome(g) { const m = new THREE.Mesh(new THREE.SphereGeometry(150, 40, 20), skyMat()); m.renderOrder = 50; m.frustumCulled = false; g.add(m); return m; }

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
    if (!PLACE_K.includes(k) || (SITE_OF[k] && !(this.vs[k] && this.vs[k].ready))) k = 'night';
    const L = this.L, S = L.scene, C = this.cfg[k];
    if (k !== 'night') this.build(k);
    for (const [kk, g] of Object.entries(this.G)) g.visible = kk === k;
    { const o = this.k; if (SITE_OF[o] && k !== o) { clearTimeout(this._vt[o]); this._vt[o] = setTimeout(() => this.villaOff(o), 25000); } }
    this.k = k; L.cam.far = SITE_OF[k] ? 6000 : 200; L.cam.updateProjectionMatrix(); this.lp.intensity = 0; this._lp0 = false;
    S.background.set(C.bg != null ? C.bg : this.bg0); S.fog.color.set(C.bg != null ? C.bg : this.fog0);
    L.hemi.color.setHex(C.hemi[0]); L.hemi.groundColor.setHex(C.hemi[1]);
    this.sun.color.setHex(C.sun[0]); this.sun.position.copy(C.sun[2] || _up).normalize().multiplyScalar(30); this.sun.target.position.set(0, 0, 0); this.sun.target.updateMatrixWorld();
    L.R.toneMappingExposure = C.exp; if (L.rimSet) L.rimSet(C.rim);
    L.floor.visible = k === 'night';
    L.motes.visible = k === 'night';
    this.pt.intensity = 0; this._lampI = 0; this.shdDirty = true;
    this.amb.set(k);
  }
  shadows() {
    const L = this.L, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(); let n = 0;
    const SZ = { sofa: [2.5, 1.35], table: [1.45, 1.45], plant: [0.8, 0.8], lamp: [0.75, 0.75], tv: [2.6, 0.9], orb: [0.9, 0.9] };
    for (const r of L.objs.values()) { const s = r.fix ? null : SZ[r.o.k]; if (!s || n >= 64) continue; q.setFromAxisAngle(_up, r.o.r); m4.compose(_p.set(r.o.x, 0.024, r.o.z), q, _s.set(s[0], 1, s[1])); this.shd.setMatrixAt(n++, m4); }
    this.shd.count = n; this.shd.instanceMatrix.needsUpdate = true; this.shdDirty = false;
  }

  /* الفيلا كل فريم: البحر والنار، ضوء الشاشة على الغرفة، وضوء المكان على الشخصيات */
  villaTick(dt, cam, ci) {
    const L = this.L, v = this.villa, me = L.me; v.update(dt, cam, ci); const tv = L.findK('tv'), F = L.scrFx, on = !!(L.vEl || L.ovOn || (L.cloud && L.cloud.live));
    if (tv) v.screen(_p.set(tv.o.x + 0.3 * Math.sin(tv.o.r), 1.75, tv.o.z + 0.3 * Math.cos(tv.o.r)), _s.set(Math.sin(tv.o.r), 0, Math.cos(tv.o.r)), F.col, (on ? 0.15 + 0.75 * F.lum : 0.05) * (0.6 + 0.4 * ci));
    if (!me) return; v.probe(me.pos, this.lpT); const A = this.lp.sh.coefficients, B = this.lpT.sh.coefficients, e = this._lp0 ? ease(5, dt) : 1; this._lp0 = true; for (let i = 0; i < 9; i++) A[i].lerp(B[i], e);
    /* الضوء الأساسي على الوجه: من جهة البحر بالنهار والغروب، ومن فوق بالليل داخل البيت. ناخذه من نفس المسبار فما يزيد الضوء */
    const d = (this._kd = this._kd || new V3()); if (v.k === 'night' && this.walls && me.pos.z > -6) d.set(0.35, 0.85, 0.4).normalize(); else d.copy(v.C.uKey.value).normalize();
    this.lp.sh.getIrradianceAt(d, _s); const l = Math.max(1e-4, (_s.x + _s.y + _s.z) / 3), ex = v.st.exp; this.sun.color.setRGB(_s.x / l, _s.y / l, _s.z / l); this.sun.intensity = 0.42 * l * ex; this.sun.position.copy(me.pos).addScaledVector(d, 20); this.sun.target.position.copy(me.pos); this.sun.target.updateMatrixWorld(); this.lp.intensity = 0.78 * ex;
  }
  /* كل فريم: الحركة، الأنوار، تعتيم السينما، والأصوات */
  update(dt, cam, ci) {
    this.t += dt; const L = this.L, C = this.cfg[this.k], dim = 1 - 0.7 * ci, k = this.k, G = this.G[k];
    L.hemi.intensity = C.hemi[2] * dim; L.scene.fog.density = C.fog * (1 - 0.55 * ci); this.sun.intensity = C.sun[1] * (1 - 0.8 * ci);
    if (this.shdDirty) this.shadows();
    this.shd.visible = this.furn && this.shOp > 0; this.shd.material.opacity = this.shOp;
    const st = { lamp: false };
    if (G) for (const c of G.children) if (c.material && c.material.uniforms && c.material.uniforms.uT) c.material.uniforms.uT.value = this.t;
    if (SITE_OF[k]) {
      this.villaTick(dt, cam, ci); st.cam = cam; st.fire = this.villa.st ? this.villa.st.fire : 0;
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
    this.amb.dispose(); for (const k of Object.keys(SITE_OF)) { clearTimeout(this._vt[k]); const v = this.vs[k]; delete this.vs[k]; if (this.G[k]) { this.G[k].removeFromParent(); delete this.G[k]; } if (v) v.dispose(); } this.lp.removeFromParent();
    for (const g of Object.values(this.G)) { g.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); g.removeFromParent(); }
    this.shd.geometry.dispose(); this.shd.material.dispose(); this.shd.removeFromParent(); this.sun.removeFromParent(); this.sun.target.removeFromParent(); this.pt.removeFromParent();
    for (const t of Object.values(this.tex)) t.dispose(); if (this._rt) this._rt.dispose();
  }
}
