/* 🐉 تنين إجرائي (عالم «عرش التنانين» w18): جسم واحد بعظام (SkinnedMesh) وخامة وحدة = أمر رسم واحد (+ ظله) لكل تنين.
   الجسم أنبوب ناعم متصل من طرف الذيل لين الخشم، فك تحت يفتح، عيون بحدقة طولية ترمش، قرون مقوّسة، أشواك وذيل من بلّور الجمر،
   أجنحة بغشاء فيه عروق ويشف لما الشمس وراه، رجلين تثبت على الأرض (IK).
   الخامة وحدة (MeshStandardMaterial + شيدر صغير): نوع كل قطعة محفوظ بالرؤوس (dg.z) — قشور، بلّور يضوي، غشاء، قرن، عين، فم.
   الحركة كلها بالثواني (dt): رفرفة، تموّج الذيل، رمش، نبض الصدر، الرقبة تلحق الهدف، سحب الراس قبل النار، انحناءة الثقة.
   نفس النموذج للحارس الكبير و«تنانين الرماد» الصغار (يختلف الحجم والألوان والقرون). كل الأشكال مبنية بالكود — ما فيه ملفات خارجية. */
import * as THREE from 'three';
import { glowSprite } from './fx.js';

const V = THREE.Vector3;
const TAU = Math.PI * 2;
const own = (m) => { m.userData.own = true; return m; };
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* أنواع القطع (dg.z) */
const KB = 0, KG = 1, KW = 2, KH = 3, KE = 4, KM = 5;

/* ضجيج متكرر يُحسب مرة وحدة (أرخص من حساب الضجيج داخل الشيدر على الجوال) — يستخدمه بحر الغيم بعد */
let NTEX = null;
export function noiseTex() {
  if (NTEX) return NTEX;
  const S = 256, d = new Uint8Array(S * S * 4); let k = 3; const rr = () => { k = (k * 16807) % 2147483647; return k / 2147483647; };
  const oct = [[8, 0.5], [16, 0.28], [32, 0.15], [64, 0.07]].map(([n, a]) => ({ n, a, g: Float32Array.from({ length: n * n }, rr) }));
  const sm = (t) => t * t * (3 - 2 * t);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let v = 0; for (const o of oct) { const fx = (x / S) * o.n, fy = (y / S) * o.n, xi = Math.floor(fx), yi = Math.floor(fy), u = sm(fx - xi), w = sm(fy - yi), g = (a, b) => o.g[((b % o.n) * o.n) + (a % o.n)];
    v += o.a * (g(xi, yi) * (1 - u) * (1 - w) + g(xi + 1, yi) * u * (1 - w) + g(xi, yi + 1) * (1 - u) * w + g(xi + 1, yi + 1) * u * w); } const i = (y * S + x) * 4; d[i] = d[i + 1] = d[i + 2] = Math.round(v * 255); d[i + 3] = 255; }
  NTEX = new THREE.DataTexture(d, S, S); NTEX.wrapS = NTEX.wrapT = THREE.RepeatWrapping; NTEX.magFilter = THREE.LinearFilter; NTEX.minFilter = THREE.LinearMipmapLinearFilter; NTEX.generateMipmaps = true; NTEX.needsUpdate = true;
  return NTEX;
}

/* عقد العمود الفقري: [z, y, نصف العرض, نصف الارتفاع, العظمة] — الأرض على y = −2.6 */
const SPINE = [
  [-9.6, -0.15, 0.05, 0.05, 't9'], [-8.7, -0.22, 0.13, 0.12, 't9'], [-7.8, -0.24, 0.21, 0.19, 't8'], [-6.9, -0.2, 0.29, 0.27, 't7'],
  [-6.0, -0.12, 0.37, 0.35, 't6'], [-5.1, -0.03, 0.46, 0.44, 't5'], [-4.2, 0.06, 0.57, 0.55, 't4'], [-3.4, 0.13, 0.7, 0.68, 't3'],
  [-2.7, 0.18, 0.84, 0.8, 't2'], [-1.9, 0.22, 1.0, 0.95, 'hip'], [-0.9, 0.2, 1.14, 1.08, 'belly'], [0.2, 0.24, 1.22, 1.16, 'root'],
  [1.3, 0.44, 1.1, 1.08, 'chest'], [2.25, 0.84, 0.74, 0.76, 'n1'], [3.0, 1.32, 0.58, 0.6, 'n2'], [3.65, 1.86, 0.5, 0.52, 'n3'],
  [4.25, 2.34, 0.47, 0.48, 'n4'], [4.85, 2.66, 0.6, 0.5, 'head'], [5.55, 2.74, 0.5, 0.42, 'head'], [6.3, 2.64, 0.36, 0.32, 'head'],
  [7.0, 2.52, 0.25, 0.23, 'head'], [7.45, 2.43, 0.13, 0.13, 'head'],
];
const PARENT = { t9: 't8', t8: 't7', t7: 't6', t6: 't5', t5: 't4', t4: 't3', t3: 't2', t2: 'hip', hip: 'belly', belly: 'root', root: 'root', chest: 'root', n1: 'chest', n2: 'n1', n3: 'n2', n4: 'n3', head: 'n4' };
/* العظام: [الاسم، الأب، مكانها بالوضع الأصلي] */
function boneDefs() {
  const D = [['root', null, [0, 0.22, 0.2]], ['chest', 'root', [0, 0.42, 1.3]], ['n1', 'chest', [0, 0.8, 2.25]], ['n2', 'n1', [0, 1.3, 3.0]],
    ['n3', 'n2', [0, 1.85, 3.65]], ['n4', 'n3', [0, 2.35, 4.25]], ['head', 'n4', [0, 2.65, 4.85]], ['jaw', 'head', [0, 2.42, 5.05]],
    ['belly', 'root', [0, 0.18, -0.9]], ['hip', 'belly', [0, 0.22, -1.9]], ['t2', 'hip', [0, 0.18, -2.7]], ['t3', 't2', [0, 0.13, -3.4]],
    ['t4', 't3', [0, 0.06, -4.2]], ['t5', 't4', [0, -0.03, -5.1]], ['t6', 't5', [0, -0.12, -6.0]], ['t7', 't6', [0, -0.2, -6.9]],
    ['t8', 't7', [0, -0.24, -7.8]], ['t9', 't8', [0, -0.22, -8.7]]];
  for (const s of [-1, 1]) {
    const k = s < 0 ? 'L' : 'R';
    D.push(['sh' + k, 'chest', [s * 0.85, 1.15, 1.25]], ['el' + k, 'sh' + k, [s * 4.9, 1.75, 0.55]], ['wr' + k, 'el' + k, [s * 8.3, 1.45, 1.45]]);
    D.push(['th' + k, 'hip', [s * 0.85, -0.35, -1.7]], ['kn' + k, 'th' + k, [s * 1.05, -1.45, -1.0]], ['an' + k, 'kn' + k, [s * 0.95, -2.3, -1.85]]);
  }
  return D;
}
export const TAIL = ['t2', 't3', 't4', 't5', 't6', 't7', 't8', 't9'];
export const FOOT_H = 2.6;

/* ---------- الشيدر: قشور، عروق الجناح، شقوق الصدر، العين، توهّج الحلق، لمعة قوس قزح على الأطراف، الغشاء يشف ---------- */
const DG_DECL = `
varying vec4 vDg; varying vec3 vRest;
uniform vec3 uGlowC, uEyeC, uWingC, uThroatC, uIri;
uniform float uGlowK, uBlink, uScale, uIriK, uTrans, uChest, uHeart, uThroat, uMouth, uTime, uBump;
uniform sampler2D uNoise;
float dgK(float k){ return 1. - step(.5, abs(vDg.z - k)); }
vec4 dgScale(vec2 p, out vec2 dd){
  vec4 res = vec4(0.); dd = vec2(0.);
  float r0 = floor(p.y);
  for (int j = 0; j < 3; j++) {
    float r = r0 - 1. + float(j);
    float o = .5 * mod(r, 2.);
    float cx = floor(p.x - o) + o + .5;
    float sx = p.x - cx > 0. ? 1. : -1.;
    for (int i = 0; i < 2; i++) {
      float x = cx + float(i) * sx;
      vec2 d = vec2(p.x - x, (p.y - r) * 1.2);
      float l = length(d);
      if (l < .78) { res = vec4(1. - l * l / .6084, .78 - l, fract(sin(x * 12.9898 + r * 78.233) * 43758.5453), 1.); dd = d; }
    }
  }
  return res;
}
mat3 dgTBN(vec3 ep, vec3 n, vec2 uv){
  vec3 q0 = dFdx(ep), q1 = dFdy(ep); vec2 s0 = dFdx(uv), s1 = dFdy(uv);
  vec3 q1p = cross(q1, n), q0p = cross(n, q0);
  vec3 T = q1p * s0.x + q0p * s1.x, B = q1p * s0.y + q0p * s1.y;
  float det = max(dot(T, T), dot(B, B)); float k = det == 0. ? 0. : inversesqrt(det);
  return mat3(T * k, B * k, n);
}
vec3 dgBump(vec3 sp, vec3 n, vec2 dh){
  vec3 sx = dFdx(sp), sy = dFdy(sp);
  vec3 r1 = cross(sy, n), r2 = cross(n, sx);
  float det = dot(sx, r1);
  vec3 g = sign(det) * (dh.x * r1 + dh.y * r2);
  return normalize(abs(det) * n - g);
}
`;
const DG_PATTERN = `
float kB = dgK(0.), kG = dgK(1.), kW = dgK(2.), kH = dgK(3.), kE = dgK(4.), kM = dgK(5.);
float belly = vDg.w;
vec2 sp = vDg.xy * uScale;
vec2 scD; vec4 sc = dgScale(sp, scD);
float fw = fwidth(sp.y) + fwidth(sp.x) * .5;
float aa = 1. - smoothstep(.12, .45, fw);
float bel = smoothstep(.55, .8, belly) * kB;
float scEdge = 1. - smoothstep(0., .07, sc.y);
float bodyS = kB * (1. - bel) * aa;
float dgH = 0.; vec3 dgEmis = vec3(0.); float dgRough = 0.;
diffuseColor.rgb *= mix(1., (.82 + .3 * sc.z) * (1. - .55 * scEdge) * (.78 + .42 * sc.x), bodyS);
dgRough += bodyS * (.12 * scEdge - .14 * sc.x);
float plate = fract(vDg.y * uScale * .5);
float plEdge = smoothstep(.8, 1., abs(plate - .5) * 2.);
diffuseColor.rgb *= mix(1., (1. - .42 * plEdge) * (.9 + .2 * (1. - abs(plate - .5) * 2.)), bel * aa);
vec2 scG = bodyS * scD * vec2(1., 1.44) * 1.6 + vec2(0., bel * aa * (plate - .5) * 1.4);
float band = smoothstep(.15, .45, abs(fract(vDg.y * 7.) - .5));
diffuseColor.rgb *= mix(1., .8 + .2 * band, kH);
dgH += kH * band * .35; dgRough -= kH * .2;
vec2 wq = vDg.xy;
float wa = atan(wq.y, wq.x), wr = length(wq);
float nA = texture2D(uNoise, wq * .09).r, nB = texture2D(uNoise, wq * .23 + .37).r;
float veinR = 1. - smoothstep(0., .05, abs(fract(wa * 2.4 + nA * .7) - .5) * (wr * .35 + .4));
float veinC = 1. - smoothstep(0., .05, abs(nB - .5));
float vein = clamp(max(veinR * smoothstep(.5, 1.8, wr), veinC * .75), 0., 1.) * kW;
diffuseColor.rgb *= 1. - .5 * vein;
dgH += vein * .8; dgRough += kW * .15;
vec2 eq = vDg.xy;
float lid = smoothstep(1. - uBlink - .06, 1. - uBlink + .001, abs(eq.y));
float er = length(vec2(eq.x * .8, eq.y));
float pw = .13 * (1. - .55 * eq.y * eq.y);
float pupil = 1. - smoothstep(pw, pw + .06, abs(eq.x));
float fleck = texture2D(uNoise, eq * .35 + .5).r;
vec3 irisC = mix(uEyeC * 2.1 + .2, uEyeC * .55, smoothstep(.05, 1., er)) * (.8 + .45 * fleck);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.015), kE * (1. - lid));
dgEmis += kE * irisC * (1. - pupil * .96) * (1. - lid) * 1.7;
dgRough -= kE * (1. - lid) * .45;
dgEmis += kG * uGlowC * uGlowK * (.8 + .2 * sin(uTime * 2.2 + belly * 6.2832)) * (.7 + .5 * vDg.y);
dgEmis += kM * vec3(1., .28, .05) * (.08 + uMouth * 2.4);
vec3 cq = (vRest - vec3(0., -.45, .95)) * vec3(.9, 1.1, .68);
float cm = (1. - smoothstep(.5, 1.5, length(cq))) * (1. - step(.55, vRest.y)) * uChest * kB;
float cn1 = texture2D(uNoise, vec2(vRest.x * .5 + vRest.y * .35, vRest.z * .42)).r;
float cn2 = texture2D(uNoise, vec2(vRest.x * 1.1 - vRest.y * .6, vRest.z * .95) + .5).r;
float crack = max(1. - smoothstep(0., .028 + .03 * cm, abs(cn1 - .5)), (1. - smoothstep(0., .02, abs(cn2 - .5))) * .75) * cm;
vec3 hot = mix(vec3(1., .3, .04), vec3(1., .86, .5), clamp(crack * uHeart, 0., 1.));
dgEmis += hot * crack * (1.1 + 2.8 * uHeart) + vec3(1., .45, .12) * cm * cm * .3 * uHeart;
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.04, .015, .01), crack);
scG *= 1. - crack;
dgH -= crack * .6;
float ts = (vRest.z - .9) / 5.6;
float tm = max(smoothstep(.3, .75, belly) * kB * step(0., ts) * (1. - step(1.15, ts)), kM);
float front = uThroat * 1.25;
float tg = (1. - smoothstep(front - .25, front, ts)) * min(1., uThroat * 3.);
dgEmis += uThroatC * tg * tm * (.85 + .45 * sin(uTime * 13. - ts * 10.)) * 1.7;
vec2 dgDH = vec2(dFdx(dgH), dFdy(dgH)) * uBump;
`;
function dgCompile(sh) {
  const u = this.userData.u; for (const k in u) sh.uniforms[k] = u[k];
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 dg;\nvarying vec4 vDg;\nvarying vec3 vRest;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvDg = dg; vRest = position;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + DG_DECL)
    .replace('#include <color_fragment>', '#include <color_fragment>\n' + DG_PATTERN)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + dgRough, .06, 1.);')
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = dgBump(-vViewPosition, normal, dgDH);\n{ mat3 tb = dgTBN(-vViewPosition, normal, sp); normal = normalize(tb * vec3(scG * uBump * 9., 1.)); }')
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += dgEmis;')
    .replace('#include <opaque_fragment>', `{ float fres = pow(1. - clamp(dot(normal, geometryViewDir), 0., 1.), 4.);
  vec3 iri = mix(vec3(1., .42, .16), vec3(.42, .3, 1.), .5 + .5 * cos(6.2832 * (fres * .9 + uIri.x + sc.z * .25)));
  outgoingLight += iri * fres * uIriK * (kB * (1. - bel * .6) + kH * .4) * (.6 + .4 * sc.x); }
#if NUM_DIR_LIGHTS > 0
{ vec3 Ld = directionalLights[0].direction; float back = pow(clamp(dot(-geometryViewDir, Ld), 0., 1.), 2.); float thru = clamp(-dot(normal, Ld), 0., 1.);
  outgoingLight += uWingC * directionalLights[0].color * (back * .8 + thru * .35 + .05) * kW * (1. - vein * .85) * (.45 + .55 * belly) * uTrans;
  float rim = pow(1. - clamp(abs(dot(normal, geometryViewDir)), 0., 1.), 2.5);
  outgoingLight += directionalLights[0].color * rim * (.12 + back * .55) * (kB + kH) * .42; }
#endif
#include <opaque_fragment>`);
}

/* ---------- بناء الشكل (مرة وحدة لكل نوع) ---------- */
export function makeDragonKind(o = {}) {
  const C = (h) => new THREE.Color(h);
  const top = C(o.body ?? 0x2a1f24), belly = C(o.belly ?? 0x8a5a3c), horn = C(o.horn ?? 0xd9c9a8), hornB = C(o.hornBase ?? 0x2a2024), wingIn = C(o.wingIn ?? 0x3a1712), wingOut = C(o.wingOut ?? 0xb8452a), bone = C(o.bone ?? 0x231a1e);
  const glowC = C(o.glow ?? 0xffa63d), mouthC = C(0x5a0f08), lidC = top.clone().multiplyScalar(0.8);
  const defs = boneDefs(), BI = {}; defs.forEach((d, i) => (BI[d[0]] = i));
  const rest = {}; defs.forEach((d) => (rest[d[0]] = new V(...d[2])));
  const big = o.crown !== false;
  /* المخزن: رؤوس مشتركة (فهرس) عشان الجسم يطلع ناعم */
  const P = [], CO = [], SI = [], SW = [], DG = [], IX = [];
  const vert = (p, col, w, d) => {
    const ww = typeof w === 'string' ? [[w, 1]] : w; P.push(p.x, p.y, p.z); CO.push(col.r, col.g, col.b);
    for (let i = 0; i < 4; i++) { SI.push(ww[i] ? BI[ww[i][0]] : 0); SW.push(ww[i] ? ww[i][1] : 0); }
    DG.push(d[0], d[1], d[2], d[3]); return P.length / 3 - 1;
  };
  const tri = (a, b, c) => IX.push(a, b, c);
  /* أنبوب على مسار (قرن، فخذ، ساق، إصبع): حلقات حول المحور، ناعم */
  const tube = (pts, radii, w, n, colFn, kind, ref = new V(0, 1, 0), dgw = 0, cap = true) => {
    const rings = [], N = pts.length;
    for (let i = 0; i < N; i++) {
      const ax = pts[Math.min(N - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize();
      const u = new V().crossVectors(ax, ref).normalize(), v = new V().crossVectors(u, ax).normalize(), t = i / (N - 1), r = [];
      const ww = typeof w === 'function' ? w(t) : w;
      for (let k = 0; k <= n; k++) { const a = (k / n) * TAU; r.push(vert(pts[i].clone().addScaledVector(u, Math.cos(a) * radii[i]).addScaledVector(v, Math.sin(a) * radii[i]), colFn(t), ww, [k / n, t, kind, dgw || t])); }
      rings.push(r);
    }
    for (let i = 0; i < N - 1; i++) for (let k = 0; k < n; k++) { const a = rings[i][k], b = rings[i][k + 1], c = rings[i + 1][k], d = rings[i + 1][k + 1]; tri(a, c, b); tri(b, c, d); }
    if (cap) { const e = pts[N - 1].clone().addScaledVector(pts[N - 1].clone().sub(pts[N - 2]).normalize(), radii[N - 1] * 0.6), ww = typeof w === 'function' ? w(1) : w, c0 = vert(e, colFn(1), ww, [0, 1, kind, dgw || 1]); for (let k = 0; k < n; k++) tri(rings[N - 1][k], c0, rings[N - 1][k + 1]); }
  };
  /* بلّور مضلّع (أوجه حادة: رؤوس مو مشتركة) */
  const shard = (p0, p1, r, n, w, phase, col = glowC) => {
    const ax = p1.clone().sub(p0).normalize(), ref = Math.abs(ax.y) > 0.9 ? new V(1, 0, 0) : new V(0, 1, 0);
    const u = new V().crossVectors(ax, ref).normalize(), v = new V().crossVectors(u, ax).normalize();
    const mid = p0.clone().lerp(p1, 0.32), ring = (c, rr) => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU + 0.4; return c.clone().addScaledVector(u, Math.cos(a) * rr).addScaledVector(v, Math.sin(a) * rr); });
    const A = ring(p0, r * 0.7), B = ring(mid, r);
    const face = (a, b, c, ta, tb, tc) => tri(vert(a, col, w, [0, ta, KG, phase]), vert(b, col, w, [0, tb, KG, phase]), vert(c, col, w, [0, tc, KG, phase]));
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; face(A[i], B[i], A[j], 0, 0.32, 0); face(A[j], B[i], B[j], 0, 0.32, 0.32); face(B[i], p1, B[j], 0.32, 1, 0.32); }
  };
  const bez = (a, b, c, d, n) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1), s = 1 - t; return new V().addScaledVector(a, s * s * s).addScaledVector(b, 3 * s * s * t).addScaledVector(c, 3 * s * t * t).addScaledVector(d, t * t * t); });

  /* ١) الجسم: أنبوب ناعم — حلقات على العقد وبينها (Catmull-Rom)، وأوزان العظام تمتزج قرب المفاصل عشان الانثناء ينعم */
  const R = 14, CR = (a, b, c, d, t) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
  const rings = [], NS = SPINE.length;
  /* صاحب كل قطعة بين عقدتين: العظمة الأقرب للجذع (عظمة الذيل/الرقبة تحرّك اللي بعدها بس) */
  const own2 = (i) => { if (i < 0 || i >= NS - 1) return null; const bi = SPINE[i][4], bj = SPINE[i + 1][4]; return PARENT[bi] === bj ? bj : bi; };
  const mix2 = (a, b, k) => (!b || a === b ? [[a, 1]] : !a ? [[b, 1]] : [[a, 1 - k], [b, k]]);
  for (let i = 0; i < NS; i++) {
    const steps = i < NS - 1 ? 3 : 1;
    for (let s = 0; s < steps; s++) {
      const t = s / 3, g = (k) => CR(SPINE[Math.max(0, i - 1)][k], SPINE[i][k], SPINE[Math.min(NS - 1, i + 1)][k], SPINE[Math.min(NS - 1, i + 2)][k], t);
      const b = SPINE[i][4], o0 = own2(i - 1), o1 = own2(i), o2 = own2(i + 1);
      const w = s === 0 ? mix2(o1 || o0, o0, o1 ? 0.5 : 0) : s === 1 ? mix2(o1, o0, 0.15) : mix2(o1, o2, 0.15);
      rings.push({ z: g(0), y: g(1), rx: Math.max(0.03, g(2)), ry: Math.max(0.03, g(3)), b, w, head: b === 'head', idx: i + t });
    }
  }
  let along = 0;
  rings.forEach((r, i) => {
    if (i) { const p = rings[i - 1]; along += Math.hypot(r.z - p.z, r.y - p.y) * (1 + 0.7 * sstep(4.3, 5.3, r.z)); }
    const a = r.rx, b = r.ry; r.per = Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b))) * (1 + 0.7 * sstep(4.3, 5.3, r.z)); r.along = along;
  });
  const shapeAt = (r, ang) => {
    const s = Math.sin(ang), c = Math.cos(ang), e = r.head ? 2.7 : 2.15, se = (q) => Math.sign(q) * Math.pow(Math.abs(q), 2 / e);
    let x = r.rx * se(s), y = r.ry * se(c);
    if (!r.head) { if (c > 0) y *= 1 + 0.15 * Math.pow(c, 10); if (c < -0.35) y *= 0.88; x *= 1 + 0.05 * Math.sin(2 * ang) * Math.sin(2 * ang); }
    else { if (c < -0.25) y *= 0.82; if (c > 0.5) x *= 1 + 0.06 * (c - 0.5); }
    return new V(x, r.y + y, r.z);
  };
  /* الفم داخل الراس: الأوجه تحت بالراس (من الخشم لين مفصل الفك) نوعها «فم» — مخفية لين يفتح الفك */
  const mouthQuad = (r, k) => r.head && r.z > 4.95 && Math.cos(((k + 0.5) / R) * TAU) < -0.72;
  const cache = new Map();
  const rv = (ri, k, kind) => {
    const key = ri * 1000 + k * 10 + kind; let v = cache.get(key); if (v != null) return v;
    const r = rings[ri], ang = (k / R) * TAU, c = Math.cos(ang), kb = sstep(-0.1, 0.75, -c), dark = 1 - 0.28 * Math.max(0, 4 - r.idx) / 4, ridge = c > 0.9 ? 0.7 : 1;
    const col = kind === KM ? mouthC : top.clone().lerp(belly, kb).multiplyScalar(dark * ridge * (r.head ? 1.08 : 1));
    v = vert(shapeAt(r, ang), col, r.w, [(k / R) * r.per, r.along, kind, kb]); cache.set(key, v); return v;
  };
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < R; k++) {
    const kind = mouthQuad(rings[i], k) && mouthQuad(rings[i + 1], k) ? KM : KB;
    const a = rv(i, k, kind), b = rv(i, k + 1, kind), c = rv(i + 1, k, kind), d = rv(i + 1, k + 1, kind); tri(a, c, b); tri(b, c, d);
  }
  { const tip = vert(new V(0, -0.14, -10.15), top.clone().multiplyScalar(0.7), 't9', [0, -0.5, KB, 0]); for (let k = 0; k < R; k++) tri(rv(0, k, KB), rv(0, k + 1, KB), tip); }
  { const L0 = rings.length - 1, tip = vert(new V(0, 2.36, 7.72), top, 'head', [0, along + 0.4, KB, 0.3]); for (let k = 0; k < R; k++) tri(rv(L0, k + 1, KB), rv(L0, k, KB), tip); }
  /* الظهر يلتقي عند k = 0 و k = R: نوحّد الاتجاه هناك بعد حساب النعومة (تحت) */
  const seams = []; for (let i = 0; i < rings.length; i++) { const a = cache.get(i * 1000 + 0 * 10 + KB), b = cache.get(i * 1000 + R * 10 + KB); if (a != null && b != null) seams.push([a, b]); }

  /* ٢) الفك السفلي: أنبوب على عظمة الفك — الوجه فوق «فم» (لسان)، والباقي جلد بطن */
  {
    const J = [[4.95, 2.4, 0.47, 0.34], [5.5, 2.38, 0.43, 0.31], [6.1, 2.34, 0.34, 0.26], [6.7, 2.29, 0.26, 0.2], [7.15, 2.25, 0.18, 0.14], [7.42, 2.23, 0.09, 0.08]];
    const NJ = 10, jr = J.map(([z, y, w, h], i) => {
      const out = [], inn = [];
      for (let k = 0; k <= NJ; k++) { const a = Math.PI * (k / NJ), p = new V(Math.cos(a) * w, y - Math.sin(a) * h * (1 - 0.15 * Math.cos(a) * Math.cos(a)), z); out.push(vert(p, belly.clone().lerp(top, 0.25 - 0.2 * Math.sin(a)), 'jaw', [k / NJ * w * 3, 6 + i * 0.6, KB, 0.4 + 0.5 * Math.sin(a)])); }
      for (let k = 0; k <= 4; k++) { const x = lerp(w * 0.92, -w * 0.92, k / 4); inn.push(vert(new V(x, y + 0.01, z), mouthC, 'jaw', [0, 0, KM, 0])); }
      return { out, inn };
    });
    for (let i = 0; i < J.length - 1; i++) {
      for (let k = 0; k < NJ; k++) { const a = jr[i].out[k], b = jr[i].out[k + 1], c = jr[i + 1].out[k], d = jr[i + 1].out[k + 1]; tri(a, c, b); tri(b, c, d); }
      for (let k = 0; k < 4; k++) { const a = jr[i].inn[k], b = jr[i].inn[k + 1], c = jr[i + 1].inn[k], d = jr[i + 1].inn[k + 1]; tri(a, b, c); tri(b, d, c); }
    }
    const e = J.length - 1, tipJ = vert(new V(0, 2.18, 7.58), belly, 'jaw', [0, 9.5, KB, 0.6]); for (let k = 0; k < NJ; k++) tri(jr[e].out[k + 1], jr[e].out[k], tipJ);
    /* مؤخرة الفك (تسكّر الحلق من ورا) */
    const back = vert(new V(0, 2.25, 4.85), mouthC, 'jaw', [0, 0, KM, 0]); for (let k = 0; k < 4; k++) tri(jr[0].inn[k], back, jr[0].inn[k + 1]);
    /* أسنان: فوق (على الراس) وتحت (على الفك) */
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
      const z = 5.25 + i * 0.36, wU = lerp(0.44, 0.12, i / 5), yU = lerp(2.38, 2.29, i / 5), L0 = i === 1 ? 0.24 : 0.15;
      tube([new V(s * wU, yU + 0.04, z), new V(s * wU * 0.97, yU - L0, z + 0.03)], [0.045, 0.012], 'head', 4, (t) => horn.clone().lerp(C(0xfff4e0), t), KH, new V(1, 0, 0), 0.9);
      if (i < 5) { const wl = lerp(0.41, 0.13, i / 4), yl = lerp(2.4, 2.27, i / 4); tube([new V(s * wl, yl - 0.03, z + 0.18), new V(s * wl * 0.97, yl + 0.13, z + 0.2)], [0.04, 0.01], 'jaw', 4, (t) => horn.clone().lerp(C(0xfff4e0), t), KH, new V(1, 0, 0), 0.9); }
    }
  }

  /* ٣) العيون (حدقة طولية تضوي وترمش) + الحواجب */
  const headRing = (z) => { let best = rings[0]; for (const r of rings) if (Math.abs(r.z - z) < Math.abs(best.z - z)) best = r; return best; };
  const eyeAt = [];
  for (const s of [-1, 1]) {
    const r = headRing(5.7), ang = s * 0.95, c = shapeAt(r, ang), nrm = new V(Math.sin(ang) / r.rx, Math.cos(ang) / r.ry, 0.0).normalize().add(new V(0, 0.08, 0.55)).normalize();
    const eu = new V(0, 0.18, 1).normalize(), ev = new V().crossVectors(nrm, eu).normalize().multiplyScalar(s), ew = new V().crossVectors(ev, nrm).normalize();
    const cen = c.clone().addScaledVector(nrm, 0.03), LU = big ? 0.21 : 0.22, LV = big ? 0.095 : 0.11;
    const center = vert(cen.clone().addScaledVector(nrm, 0.035), lidC, 'head', [0, 0, KE, 0]), ring = [];
    for (let k = 0; k <= 14; k++) { const a = (k / 14) * TAU, cu = Math.cos(a), sv = Math.sin(a) * (1 - 0.22 * cu * cu); ring.push(vert(cen.clone().addScaledVector(ew, cu * LU).addScaledVector(ev, sv * LV), lidC, 'head', [cu, Math.sin(a), KE, 0])); }
    for (let k = 0; k < 14; k++) tri(center, ring[k], ring[k + 1]);
    eyeAt.push(cen.clone());
    /* حاجب عظمي فوق العين (يظلّلها: نظرة حادة) */
    const bA = cen.clone().addScaledVector(ew, -0.3).add(new V(0, 0.12, 0)).addScaledVector(nrm, 0.02), bB = cen.clone().addScaledVector(ew, 0.24).add(new V(0, 0.13, 0)).addScaledVector(nrm, 0.07);
    tube([bA, bA.clone().lerp(bB, 0.5).add(new V(0, 0.03, 0)), bB], [0.07, 0.075, 0.04], 'head', 5, () => top.clone().multiplyScalar(0.85), KH, new V(0, 1, 0), 0.05);
  }

  /* ٤) القرون: تاج مقوّس لورا ولفوق، وقرون صغيرة على الخد، وقرن صغير على الخشم */
  const hornCol = (t) => hornB.clone().lerp(horn, Math.pow(t, 0.8));
  for (const s of [-1, 1]) {
    if (big) {
      tube(bez(new V(s * 0.3, 2.98, 5.2), new V(s * 0.5, 3.6, 4.55), new V(s * 0.7, 3.95, 3.55), new V(s * 0.92, 4.45, 2.85), 9), [0.2, 0.19, 0.17, 0.15, 0.125, 0.1, 0.075, 0.05, 0.025], 'head', 7, hornCol, KH);
      tube(bez(new V(s * 0.5, 2.8, 5.0), new V(s * 0.85, 3.05, 4.6), new V(s * 1.15, 3.05, 4.1), new V(s * 1.45, 3.25, 3.7), 6), [0.12, 0.11, 0.09, 0.065, 0.04, 0.02], 'head', 6, hornCol, KH);
    } else {
      tube(bez(new V(s * 0.3, 2.95, 5.2), new V(s * 0.45, 3.35, 4.7), new V(s * 0.6, 3.55, 4.1), new V(s * 0.72, 3.85, 3.7), 7), [0.17, 0.15, 0.12, 0.09, 0.06, 0.04, 0.02], 'head', 6, hornCol, KH);
    }
    /* شوك الخد (على مفصل الفك) */
    for (let i = 0; i < (big ? 3 : 2); i++) { const y = 2.5 - i * 0.16, z = 5.0 - i * 0.05; tube([new V(s * 0.55, y, z), new V(s * (0.85 + i * 0.05), y - 0.05 - i * 0.05, z - 0.55 + i * 0.08)], [0.075, 0.012], i ? 'jaw' : 'head', 5, hornCol, KH); }
  }
  tube([new V(0, 2.72, 6.75), new V(0, 2.95, 6.95)], [0.08, 0.015], 'head', 5, hornCol, KH);
  if (big) tube([new V(0, 2.9, 6.15), new V(0, 3.05, 6.2)], [0.06, 0.012], 'head', 5, hornCol, KH);

  /* ٥) أشواك بلّور الجمر على الظهر + مروحة بلّور بطرف الذيل */
  SPINE.forEach(([z, y, rx, ry, b], i) => {
    if (i < 1 || i > 16) return; const h = (0.28 + ry * 0.8) * (i > 12 ? 0.8 : 1), lean = i < 12 ? -0.5 : -0.25, ph = (i * 0.37) % 1;
    shard(new V(0, y + ry * 1.05, z), new V(0, y + ry * 1.12 + h, z + lean * h), Math.max(0.06, rx * 0.2), 4, b, ph);
    if (i > 3 && i < 13) for (const s of [-1, 1]) shard(new V(s * rx * 0.5, y + ry * 0.88, z), new V(s * rx * 0.72, y + ry * 0.92 + h * 0.42, z + lean * h), Math.max(0.04, rx * 0.11), 4, b, (ph + 0.5) % 1);
  });
  for (let i = 0; i < (big ? 5 : 3); i++) { const n = big ? 5 : 3, a = (i / (n - 1) - 0.5) * (big ? 1.7 : 1.3), L0 = (big ? 1.6 : 1.15) * (1 - Math.abs(a) * 0.3);
    shard(new V(0, -0.15, -9.45), new V(Math.sin(a) * L0, -0.05 + 0.25 * (1 - Math.abs(a)), -9.5 - Math.cos(a) * L0), 0.13, 4, 't9', i * 0.21); }

  /* ٦) الأجنحة: ذراع وكوع ورسغ وأربع أصابع + غشاء بينها (حافته مقوّسة)، والغشاء يتمدد مع العظام */
  for (const s of [-1, 1]) {
    const k = s < 0 ? 'L' : 'R', sh = 'sh' + k, el = 'el' + k, wr = 'wr' + k;
    const S = rest[sh], E = rest[el], W = rest[wr];
    const F = [new V(s * 12.6, 0.95, 0.95), new V(s * 12.2, 0.5, -1.55), new V(s * 10.8, 0.35, -3.5), new V(s * 8.3, 0.4, -4.8)], Bd = new V(s * 0.8, 0.5, -2.6);
    const pull = (a, b, to, k2) => a.clone().lerp(b, 0.5).lerp(to, k2);
    const M = [pull(F[0], F[1], W, 0.15), pull(F[1], F[2], W, 0.17), pull(F[2], F[3], W, 0.17)];
    const Q = pull(F[3], Bd, E, 0.3), Q1 = pull(F[3], Q, E, 0.12), Q2 = pull(Q, Bd, E, 0.1);
    const mv = (p, w, edge) => vert(p, wingIn.clone().lerp(wingOut, Math.min(1, p.distanceTo(W) / 4.5 + edge * 0.3)), w, [(p.x - W.x) * s, p.z - W.z, KW, edge]);
    const fan = (a, b, c) => tri(a, b, c);
    const vW = () => mv(W, wr, 0);
    const vf = F.map((p) => mv(p, wr, 1)), vm = M.map((p) => mv(p, wr, 1));
    const vQ1 = mv(Q1, [[wr, 0.45], [el, 0.55]], 1), vQ = mv(Q, [[el, 0.7], ['belly', 0.3]], 1), vQ2 = mv(Q2, [[el, 0.35], ['belly', 0.65]], 1), vE = mv(E, el, 0), vB = mv(Bd, 'belly', 0.4), vS = mv(S, [[sh, 0.5], ['chest', 0.5]], 0);
    const o = s > 0 ? (a, b, c) => fan(a, b, c) : (a, b, c) => fan(a, c, b);
    const w0 = vW(); o(w0, vf[0], vm[0]); o(w0, vm[0], vf[1]); o(w0, vf[1], vm[1]); o(w0, vm[1], vf[2]); o(w0, vf[2], vm[2]); o(w0, vm[2], vf[3]);
    o(w0, vf[3], vQ1); o(w0, vQ1, vE); o(vE, vQ1, vQ); o(vE, vQ, vQ2); o(vE, vQ2, vB); o(vE, vB, vS);
    /* العظام: ذراع (كتف→كوع→رسغ) وأصابع تدق لين الطرف */
    const bc = () => bone;
    tube([S, S.clone().lerp(E, 0.5).add(new V(0, 0.12, 0)), E], [0.3, 0.24, 0.2], (t) => (t < 0.6 ? sh : [[sh, 0.4], [el, 0.6]]), 6, bc, KH, new V(0, 1, 0), 0.05, false);
    tube([E, E.clone().lerp(W, 0.5).add(new V(0, 0.08, 0)), W], [0.2, 0.17, 0.15], (t) => (t < 0.7 ? el : [[el, 0.4], [wr, 0.6]]), 6, bc, KH, new V(0, 1, 0), 0.05);
    F.forEach((f) => tube([W, W.clone().lerp(f, 0.5).add(new V(0, 0.08, 0)), f], [0.12, 0.07, 0.03], wr, 5, bc, KH, new V(0, 1, 0), 0.05));
    tube([W, W.clone().add(new V(s * 0.15, 0.3, 0.85))], [0.1, 0.015], wr, 5, hornCol, KH);
    /* ٧) الرجلين: فخذ عضلي، ساق، قدم بثلاث أصابع قدّام وواحد ورا، ومخالب */
    const TH = rest['th' + k], KN = rest['kn' + k], AN = rest['an' + k], legC = (t) => top.clone().lerp(belly, 0.25 * (1 - t));
    tube([TH.clone().add(new V(0, 0.15, -0.05)), TH.clone().lerp(KN, 0.45).add(new V(s * 0.08, 0, -0.08)), KN], [0.62, 0.6, 0.32], (t) => (t < 0.7 ? 'th' + k : [['th' + k, 0.5], ['kn' + k, 0.5]]), 9, legC, KB, new V(1, 0, 0), 0.2, false);
    tube([KN, KN.clone().lerp(AN, 0.5), AN], [0.32, 0.25, 0.19], (t) => (t < 0.75 ? 'kn' + k : [['kn' + k, 0.5], ['an' + k, 0.5]]), 8, legC, KB, new V(1, 0, 0), 0.15, false);
    for (const dx of [-0.26, 0, 0.26]) {
      const toe = new V(AN.x + dx * s, -2.5, AN.z + 0.95 - Math.abs(dx) * 0.9), tip = toe.clone().add(new V(dx * s * 0.2, -0.06, 0.35));
      tube([AN.clone().add(new V(dx * s * 0.4, -0.05, 0.05)), AN.clone().lerp(toe, 0.5).add(new V(0, 0.05, 0)), toe], [0.15, 0.11, 0.085], 'an' + k, 6, legC, KB, new V(1, 0, 0), 0.1, false);
      tube([toe, toe.clone().lerp(tip, 0.5).add(new V(0, 0.04, 0)), tip], [0.08, 0.05, 0.012], 'an' + k, 5, hornCol, KH, new V(1, 0, 0));
    }
    tube([AN, AN.clone().add(new V(0, -0.18, -0.4))], [0.1, 0.015], 'an' + k, 5, hornCol, KH, new V(1, 0, 0));
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(CO, 3));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4));
  geo.setAttribute('dg', new THREE.Float32BufferAttribute(DG, 4)); geo.setIndex(IX);
  geo.computeVertexNormals();
  { const n = geo.attributes.normal; for (const [a, b] of seams) { const x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); } }
  geo.computeBoundingSphere();
  const glowHex = o.glow ?? 0xffa63d, eyeHex = o.eye ?? 0xffc04d;
  const mats = () => {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.44, metalness: 0.15, side: THREE.DoubleSide });
    m.userData.u = { uGlowC: { value: C(glowHex) }, uGlowK: { value: 2.2 }, uEyeC: { value: C(eyeHex) }, uBlink: { value: 0 }, uScale: { value: o.scaleF ?? 2.6 }, uIri: { value: C(0).setRGB(...(o.iri ?? [0.05, 0.0, 0.0])) },
      uIriK: { value: o.iriK ?? 0.5 }, uWingC: { value: C(o.wingLit ?? 0xff6a2a) }, uTrans: { value: o.trans ?? 1 }, uChest: { value: o.chest ? 1 : 0 }, uHeart: { value: 0.5 }, uThroat: { value: 0 }, uThroatC: { value: C(0xff7a1a) },
      uMouth: { value: 0 }, uTime: { value: 0 }, uBump: { value: o.bump ?? 0.03 }, uNoise: { value: noiseTex() } };
    m.onBeforeCompile = dgCompile; m.customProgramCacheKey = () => 'nwDragon2';
    return [own(m)];
  };
  return { geo, defs, rest, mats, glow: glowHex, eye: eyeHex, eyeAt, o };
}

/* ---------- لهب من الفم: مخروط شفاف بشيدر نار (أمر رسم واحد) — نوجّهه كل فريم من الفم للهدف ---------- */
export function makeFire() {
  const g = new THREE.CylinderGeometry(1, 0.05, 1, 22, 14, true); g.translate(0, -0.5, 0); g.rotateX(-Math.PI / 2);
  const m = own(new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, len: { value: 0 }, fade: { value: 1 }, nt: { value: noiseTex() } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vUv;varying vec3 vN;varying vec3 vV;void main(){vUv=uv;vec4 mv=modelViewMatrix*vec4(position,1.);vV=-mv.xyz;vN=normalMatrix*normal;gl_Position=projectionMatrix*mv;}',
    fragmentShader: 'uniform float t,len,fade;uniform sampler2D nt;varying vec2 vUv;varying vec3 vN;varying vec3 vV;' +
      'void main(){float s=1.-vUv.y;if(s>len)discard;float u=vUv.x;' +
      'float n=texture2D(nt,vec2(u*2.,s*1.3-t*2.3)).r*.6+texture2D(nt,vec2(u*5.+.3,s*3.1-t*4.4)).r*.4;' +
      'float ed=pow(abs(dot(normalize(vN),normalize(vV))),1.4);' +
      'float core=smoothstep(.3+s*.36,.86,n+ed*.3);' +
      'float a=core*ed*smoothstep(0.,.05,s)*(1.-smoothstep(len-.16,len,s))*(1.-smoothstep(.55,1.,s)*.75)*fade;' +
      'vec3 c=mix(vec3(1.,.86,.52),vec3(1.,.44,.07),smoothstep(0.,.15,s));c=mix(c,vec3(.78,.1,.02),smoothstep(.3,.85,s));' +
      'gl_FragColor=vec4(c*(1.2+core*.5),a);}',
  }));
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 3; mesh.userData.dyn = true;
  const F = { mesh, m, on: false, k: 0, life: 0,
    /* from: الفم، to: وين توصل النار، half: نص الزاوية (راديان) */
    aim(from, to, half) { mesh.position.copy(from); mesh.lookAt(to); const L = Math.max(0.5, from.distanceTo(to)), r = L * Math.tan(half); mesh.scale.set(r, r, L); },
    start() { F.on = true; F.k = 0; mesh.visible = true; m.uniforms.fade.value = 1; },
    stop() { F.on = false; },
    tick(dt, t) { m.uniforms.t.value = t; if (F.on) { F.k = Math.min(1, F.k + dt / 0.22); m.uniforms.len.value = F.k; m.uniforms.fade.value = Math.min(1, m.uniforms.fade.value + dt * 6); }
      else if (mesh.visible) { m.uniforms.fade.value -= dt / 0.3; if (m.uniforms.fade.value <= 0) mesh.visible = false; } },
  };
  return F;
}

/* ---------- نسخة حيّة: عظام خاصة فيها + حركة ---------- */
const _a = new V(), _b = new V();
export function spawnDragon(kind, opt = {}) {
  const bones = {}, list = [];
  for (const [name, par, p] of kind.defs) {
    const b = new THREE.Bone(); b.name = name; const rp = kind.rest[name];
    if (par) { b.position.copy(rp).sub(kind.rest[par]); bones[par].add(b); } else b.position.copy(rp);
    bones[name] = b; list.push(b);
  }
  const mats = kind.mats(), mesh = new THREE.SkinnedMesh(kind.geo, mats[0]);
  mesh.add(bones.root); mesh.bind(new THREE.Skeleton(list)); mesh.frustumCulled = false; mesh.castShadow = opt.shadow !== false;
  mesh.traverse((x) => (x.userData.dyn = true));
  const root = new THREE.Group(); root.add(mesh); root.userData.dyn = true;
  /* عيون تضوي (صور مضيئة على عظمة الراس فوق العين نفسها) + ضوء الحلق */
  const H0 = kind.rest.head;
  const eyes = kind.eyeAt.map((p) => { const e = glowSprite(kind.eye, opt.eyeS ?? 0.9, 0.85); e.position.copy(p).sub(H0); e.position.x *= 1.06; bones.head.add(e); e.userData.dyn = true; e.userData.s0 = opt.eyeS ?? 0.9; return e; });
  const mouth = glowSprite(0xffb347, 1.5, 0); mouth.position.set(0, -0.28, 1.75); bones.head.add(mouth); mouth.userData.dyn = true;
  /* نقطة الجبهة (اللي يلمسها البطل) ونقطة الفم */
  const brow = new THREE.Object3D(); brow.position.set(0, 0.42, 1.0); bones.head.add(brow);
  const u = mats[0].userData.u;
  const D = { root, mesh, bones, mats, eyes, mouth, brow, u, ph: Math.random() * 6, t: Math.random() * 9, glowK: 1, bodyM: mats[0], glowM: null, wingM: null, blinkN: 1.5 + Math.random() * 3, blinkK: -1, blink: 0, footY: -FOOT_H };
  const S0 = { flap: 0.8, rate: 1.4, fold: 0, legs: 0, yaw: 0, pitch: 0, jaw: 0, sway: 0.18, glow: 1, spin: 0, rear: 0, bow: 0, throat: 0, heart: 0, closeEyes: 0 };
  const L1 = Math.hypot(kind.rest.knR.y - kind.rest.thR.y, kind.rest.knR.z - kind.rest.thR.z), L2 = Math.hypot(kind.rest.anR.y - kind.rest.knR.y, kind.rest.anR.z - kind.rest.knR.z);
  const aTh = Math.atan2(kind.rest.knR.y - kind.rest.thR.y, kind.rest.knR.z - kind.rest.thR.z), aSh = Math.atan2(kind.rest.anR.y - kind.rest.knR.y, kind.rest.anR.z - kind.rest.knR.z);
  /* IK للرجل بمستوى (y,z): الكاحل يوصل لفوق الأرض بـ٠٫٣ (القدم مسطّحة على الأرض) — الأرض = −٢٫٦ + plant */
  const legIK = (k, plant, fwd) => {
    const th = bones['th' + k], kn = bones['kn' + k], an = bones['an' + k], J0y = kind.rest['th' + k].y, J0z = kind.rest['th' + k].z;
    const Ty = -FOOT_H + plant + 0.3, Tz = kind.rest['an' + k].z + fwd, dy = Ty - J0y, dz = Tz - J0z, d = clamp(Math.hypot(dy, dz), Math.abs(L1 - L2) + 0.02, L1 + L2 - 0.005);
    const beta = Math.atan2(dy, dz), gam = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
    let a1 = beta + gam, a2 = beta - gam; if (Math.cos(a2) > Math.cos(a1)) a1 = a2; /* الركبة لقدّام */
    const J1y = J0y + Math.sin(a1) * L1, J1z = J0z + Math.cos(a1) * L1, aS = Math.atan2(Ty - J1y, Tz - J1z);
    const par = bones.belly.rotation.x + bones.hip.rotation.x, tTh = aTh - a1 - par, tKn = (aSh - tTh - par) - aS;
    th.rotation.set(tTh, 0, 0); kn.rotation.set(tKn, 0, 0); an.rotation.set(-(tTh + tKn + par), 0, 0);
  };
  /* s: flap سعة الرفرفة 0..1، rate بالهرتز، fold طي الجناح 0..1، legs الرجلين نازلة 0..1، yaw/pitch اتجاه الراس، jaw فتح الفم، sway تموّج الذيل،
     rear سحب الراس لورا (تنبيه النار)، bow انحناءة الثقة، throat توهّج الحلق 0..1، heart نبض الصدر، plant نزول الجسم وهو واقف (الرجلين تثبت بالأرض) */
  D.pose = (dt, s0) => {
    const s = { ...S0, ...s0 }; D.t += dt; D.ph += dt * s.rate * TAU; const ph = D.ph, A = s.flap * (1 - s.fold * 0.85), f = s.fold;
    /* الرفرفة: الضربة لتحت أسرع من الرفعة (أقرب للطير الحقيقي) */
    const up = Math.sin(ph) + 0.25 * Math.sin(2 * ph - 0.6);
    for (const sd of [-1, 1]) {
      const k = sd < 0 ? 'L' : 'R', sh = bones['sh' + k], el = bones['el' + k], wr = bones['wr' + k];
      sh.rotation.set(0.1 * f, sd * (f * 1.1 + A * 0.12 * Math.cos(ph)), sd * (A * 0.62 * up + 0.08 + f * 0.42 + s.rear * 0.25));
      el.rotation.set(0, sd * (-f * 2.35), sd * (-A * 0.34 * Math.sin(ph - 0.85) - f * 0.25));
      wr.rotation.set(0, sd * (f * 2.6), sd * (-A * 0.28 * Math.sin(ph - 1.6) + f * 0.1));
    }
    bones.chest.rotation.x = -0.04 * Math.sin(ph) * A - s.rear * 0.14 + s.bow * 0.2; bones.belly.rotation.x = 0.03 * Math.sin(ph) * A;
    /* الرجلين: بالجو مطوية، وعلى الأرض IK (القدم ثابتة على الأرض حتى لو نزل الجسم) */
    for (const sd of [-1, 1]) {
      const k = sd < 0 ? 'L' : 'R';
      if (s.plant != null && s.legs >= 0.999) legIK(k, s.plant + (s.crouch || 0) * 0.5, 0);
      else { const th = bones['th' + k], kn = bones['kn' + k], an = bones['an' + k], tuck = 1 - s.legs;
        th.rotation.set(tuck * 1.15, 0, sd * -0.08 * tuck); kn.rotation.set(-tuck * 0.35, 0, 0); an.rotation.set(tuck * 0.9, 0, 0); }
    }
    /* الرقبة والراس: كل فقرة تاخذ جزء من الالتفاتة (الراس يقود، الرقبة تلحق) — وفوقها سحب الراس (rear) أو الانحناءة (bow) */
    const ny = clamp(s.yaw, -1.3, 1.3), np = clamp(s.pitch, -0.9, 1.1), idle = Math.sin(D.t * 0.9) * 0.05, rr = s.rear, bw = s.bow;
    const RN = [-0.22, -0.3, -0.18, 0.08], BN = [0.32, 0.36, 0.26, 0.12];
    ['n1', 'n2', 'n3', 'n4'].forEach((n, i) => { bones[n].rotation.set(np * 0.17 * (1 - rr * 0.5) + idle * (i - 1.5) * 0.3 + RN[i] * rr + BN[i] * bw, ny * 0.19 * (1 - bw * 0.6), 0); });
    bones.head.rotation.set(np * 0.32 * (1 - rr * 0.4) - idle + rr * 0.42 - bw * 0.62, ny * 0.24 * (1 - bw * 0.6), 0);
    bones.jaw.rotation.x = clamp(s.jaw, 0, 1) * 0.62 + Math.max(0, Math.sin(D.t * 0.7)) * 0.03 + rr * 0.08;
    /* الذيل: موجة تمشي من القاعدة للطرف */
    TAIL.forEach((n, i) => { bones[n].rotation.set(0.04 * Math.sin(D.t * 1.1 - i * 0.6), s.sway * Math.sin(D.t * 1.7 - i * 0.55) * (0.45 + i * 0.1) + (s.tailYaw || 0) * (i < 4 ? 0.12 : 0.06), 0); });
    /* رمش: كل ٢–٥ ثواني، ١٨٠ جزء من الثانية */
    if (D.blinkK < 0) { D.blinkN -= dt; if (D.blinkN <= 0) { D.blinkK = 0; D.blinkN = 2 + Math.random() * 3.2; } }
    else { D.blinkK += dt / 0.18; if (D.blinkK >= 1) D.blinkK = -1; }
    const bl = Math.max(D.blinkK >= 0 ? Math.sin(Math.PI * D.blinkK) : 0, clamp(s.closeEyes, 0, 1)); D.blink = bl;
    u.uBlink.value = bl; eyes.forEach((e) => { e.material.opacity = 0.85 * (1 - bl); });
    /* التنفّس: الأشواك تضوي وتهدى، والصدر ينبض (دقّتين: لب-دب) */
    const br = 0.72 + 0.28 * Math.sin(D.t * 1.25), hb = Math.pow(Math.max(0, Math.sin(D.t * 2.3)), 14) + 0.6 * Math.pow(Math.max(0, Math.sin(D.t * 2.3 - 0.55)), 14);
    u.uGlowK.value = 2.2 * s.glow * br * D.glowK; u.uTime.value = D.t; u.uHeart.value = 0.3 + 0.55 * hb + s.heart;
    u.uThroat.value = clamp(s.throat, 0, 1); u.uMouth.value = Math.max(clamp(s.jaw, 0, 1) * 0.7, s.throat * 0.6);
    const mo = Math.max(Math.min(1, s.jaw * 1.4), s.throat * 0.8);
    D.mouth.material.opacity = mo * (0.75 + 0.25 * Math.sin(D.t * 23)); D.mouth.visible = mo > 0.02;
  };
  D.pose(0, {});
  return D;
}

/* ألوان جاهزة (أصلية: بازلت أسود وبلّور جمر — مو شكل تنين من عمل ثاني) */
export const KINDS = {
  guardian: { body: 0x2c1f24, belly: 0x8e4a2e, horn: 0xeadcc0, hornBase: 0x2b2124, wingIn: 0x1e0c0a, wingOut: 0x6a2418, wingLit: 0xff9a40, bone: 0x241a1d, glow: 0xffa43a, eye: 0xff9a2a,
    chest: true, crown: true, scaleF: 3.2, bump: 0.03, iri: [0.02, 0.0, 0.0], iriK: 0.4, trans: 0.42 },
  wyvern: { body: 0x575360, belly: 0x8a7064, horn: 0xd4c8b0, hornBase: 0x2a2730, wingIn: 0x1c1a22, wingOut: 0x4e2a40, wingLit: 0xd88aa0, bone: 0x1c1a20, glow: 0xff6a3d, eye: 0xffd04d,
    chest: false, crown: false, scaleF: 2.4, bump: 0.016, iri: [0.55, 0.0, 0.0], iriK: 0.35, trans: 0.4 },
};
