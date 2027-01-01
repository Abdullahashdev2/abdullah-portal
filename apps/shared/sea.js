/* 🌊 بحر حقيقي: طيف أمواج المحيط (نفس رياضيات أفلام السينما: Tessendorf) محسوب مرة وحدة بعامل جانبي،
   ويدور بدون ما يبان له تكرار. السماء تنعكس عليه من نفس صورتها، والشمس/القمر تلمع على وجه الموج.
   طبقتين موج: كبيرة ترفع وتنزل السطح، وصغيرة تموّج اللمعان. كل شي محسوب من عندنا، بدون صور بحر. */
import * as THREE from 'three';

const A = { N: 128, L: 118, F: 32, T: 12.8 }, B = { N: 128, L: 13.7, F: 32, T: 6.4 };

/* ---------- حساب الموج (يشتغل بعامل جانبي، وإذا ما قدر يشتغل هنا) ---------- */
function oceanWork(job) {
  const { N, L, F, T, seed, wind, dir, lo, hi, amp, chop } = job, G = 9.81, TAU = Math.PI * 2;
  let s = seed >>> 0; const rnd = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const gs = () => Math.sqrt(-2 * Math.log(1 - rnd() * 0.999999)) * Math.cos(TAU * rnd());
  const n2 = N * N, hr = new Float32Array(n2), hi0 = new Float32Array(n2), w = new Float32Array(n2), kx = new Float32Array(n2), kz = new Float32Array(n2), kl = new Float32Array(n2);
  const Lw = (wind * wind) / G, cx = Math.cos(dir), cz = Math.sin(dir), w0 = TAU / T;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const q = j * N + i, a = ((i < N / 2 ? i : i - N) * TAU) / L, b = ((j < N / 2 ? j : j - N) * TAU) / L, k = Math.hypot(a, b); kx[q] = a; kz[q] = b; kl[q] = k || 1;
    if (!k || k < lo || k > hi) continue;
    const c = (a * cx + b * cz) / k, sp = Math.exp(-1 / (k * k * Lw * Lw)) / (k * k * k * k) * (c < 0 ? 0.06 : 1) * (0.12 + c * c) * Math.exp(-k * k * 0.0006);
    const p = Math.sqrt(sp); hr[q] = gs() * p; hi0[q] = gs() * p; w[q] = Math.max(1, Math.round(Math.sqrt(G * k) / w0)) * w0;
  }
  const rev = new Uint16Array(N), bits = Math.log2(N); for (let i = 0; i < N; i++) { let r = 0; for (let b = 0; b < bits; b++) if (i & (1 << b)) r |= 1 << (bits - 1 - b); rev[i] = r; }
  const cs = new Float32Array(N / 2), sn = new Float32Array(N / 2); for (let i = 0; i < N / 2; i++) { cs[i] = Math.cos((TAU * i) / N); sn[i] = Math.sin((TAU * i) / N); }
  const ar = new Float32Array(N), ai = new Float32Array(N);
  const line = (R, I, o, st) => {
    for (let i = 0; i < N; i++) { ar[rev[i]] = R[o + i * st]; ai[rev[i]] = I[o + i * st]; }
    for (let m = 2; m <= N; m <<= 1) { const h = m >> 1, d = N / m; for (let i = 0; i < N; i += m) for (let j = 0; j < h; j++) { const c = cs[j * d], z = sn[j * d], x = i + j, y = x + h, tr = ar[y] * c - ai[y] * z, ti = ar[y] * z + ai[y] * c; ar[y] = ar[x] - tr; ai[y] = ai[x] - ti; ar[x] += tr; ai[x] += ti; } }
    for (let i = 0; i < N; i++) { R[o + i * st] = ar[i]; I[o + i * st] = ai[i]; }
  };
  const fft = (R, I) => { for (let j = 0; j < N; j++) line(R, I, j * N, 1); for (let i = 0; i < N; i++) line(R, I, i, N); };
  const neg = (q) => { const i = q % N, j = (q / N) | 0; return ((N - j) % N) * N + ((N - i) % N); }, NG = new Uint32Array(n2); for (let q = 0; q < n2; q++) NG[q] = neg(q);
  /* كل تحويل يحمل حقلين: (ارتفاع + i·ميل س)، (ميل ع + i·إزاحة س)، (إزاحة ع + i·انطواء) */
  const H = new Float32Array(n2 * F), SX = new Float32Array(n2 * F), SZ = new Float32Array(n2 * F), DX = new Float32Array(n2 * F), DZ = new Float32Array(n2 * F); let ms = 0;
  const R1 = new Float32Array(n2), I1 = new Float32Array(n2), R2 = new Float32Array(n2), I2 = new Float32Array(n2), R3 = new Float32Array(n2), I3 = new Float32Array(n2);
  for (let f = 0; f < F; f++) {
    const t = (f / F) * T;
    for (let q = 0; q < n2; q++) {
      const m = NG[q], c = Math.cos(w[q] * t), z = Math.sin(w[q] * t), c2 = Math.cos(w[m] * t), z2 = Math.sin(w[m] * t);
      const re = hr[q] * c - hi0[q] * z + hr[m] * c2 - hi0[m] * z2, im = hr[q] * z + hi0[q] * c - (hr[m] * z2 + hi0[m] * c2);
      const sxr = -kx[q] * im, sxi = kx[q] * re, szr = -kz[q] * im, szi = kz[q] * re, ux = kx[q] / kl[q], uz = kz[q] / kl[q], dxr = ux * im, dxi = -ux * re, dzr = uz * im, dzi = -uz * re;
      R1[q] = re - sxi; I1[q] = im + sxr; R2[q] = szr - dxi; I2[q] = szi + dxr; R3[q] = dzr; I3[q] = dzi;
    }
    fft(R1, I1); fft(R2, I2); fft(R3, I3); const o = f * n2;
    for (let q = 0; q < n2; q++) { H[o + q] = R1[q]; SX[o + q] = I1[q]; SZ[o + q] = R2[q]; DX[o + q] = I2[q]; DZ[o + q] = R3[q]; ms += R1[q] * R1[q]; }
  }
  const k = amp / Math.sqrt(ms / (n2 * F)), cell = L / N, disp = new Float32Array(n2 * F * 4), nor = new Float32Array(n2 * F * 4); let v2 = 0;
  for (let f = 0; f < F; f++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const o = f * n2, q = o + j * N + i, e = q * 4, x1 = o + j * N + ((i + 1) % N), x0 = o + j * N + ((i + N - 1) % N), z1 = o + ((j + 1) % N) * N + i, z0 = o + ((j + N - 1) % N) * N + i;
    const c = k * chop, jxx = 1 + (c * (DX[x1] - DX[x0])) / (2 * cell), jzz = 1 + (c * (DZ[z1] - DZ[z0])) / (2 * cell), jxz = (c * (DX[z1] - DX[z0])) / (2 * cell), J = jxx * jzz - jxz * jxz;
    disp[e] = DX[q] * c; disp[e + 1] = H[q] * k; disp[e + 2] = DZ[q] * c; disp[e + 3] = J;
    const sx = (SX[q] * k) / Math.max(0.35, jxx), sz = (SZ[q] * k) / Math.max(0.35, jzz); v2 += sx * sx + sz * sz;
    nor[e] = sx; nor[e + 1] = sz; nor[e + 2] = Math.max(0, Math.min(1, 1.1 - J)); nor[e + 3] = Math.max(0, Math.min(1, 0.5 + H[q] * k / (amp * 6)));
  }
  return { disp, nor, v2: v2 / (n2 * F) };
}
const JOBS = {
  a: { ...A, seed: 11, wind: 7.5, dir: 1.9, lo: 0.05, hi: 3.0, amp: 0.34, chop: 1.05 },
  b: { ...B, seed: 29, wind: 5, dir: 2.3, lo: 0.9, hi: 26, amp: 0.034, chop: 0.9 },
};
let BAKE = null;
function bakeAll() {
  if (BAKE) return BAKE;
  const here = () => new Promise((ok) => setTimeout(() => { const a = oceanWork(JOBS.a); setTimeout(() => ok({ a, b: oceanWork(JOBS.b) }), 0); }, 0));
  BAKE = new Promise((ok) => {
    try {
      const src = oceanWork.toString() + ';onmessage=(e)=>{const a=oceanWork(e.data.a),b=oceanWork(e.data.b);postMessage({a,b},[a.disp.buffer,a.nor.buffer,b.disp.buffer,b.nor.buffer]);};';
      const u = URL.createObjectURL(new Blob([src], { type: 'text/javascript' })), w = new Worker(u); let done = false;
      const fin = (r) => { if (done) return; done = true; w.terminate(); URL.revokeObjectURL(u); ok(r); };
      w.onmessage = (e) => fin(e.data); w.onerror = () => { if (!done) { done = true; w.terminate(); here().then(ok); } };
      w.postMessage(JOBS);
    } catch (e) { here().then(ok); }
  });
  return BAKE;
}
function arr(data, N, F, type, mip) {
  const t = new THREE.DataArrayTexture(data, N, N, F); t.format = THREE.RGBAFormat; t.type = type; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.generateMipmaps = mip; if (mip) t.anisotropy = 4; t.needsUpdate = true; return t;
}
/* أنصاف أرقام: تقدر كل الجوالات تنعّمها */
function half(f) { const o = new Uint16Array(f.length); for (let i = 0; i < f.length; i++) o[i] = THREE.DataUtils.toHalfFloat(f[i]); return o; }

/* ---------- سماء مصوّرة (صورة ٣٦٠ نصها الأعلى): نفس الدالة للقبة وللانعكاس ---------- */
export const SKY_GLSL = /* glsl */`
uniform sampler2D uSky; uniform float uSkyRot, uSkyLow, uSkyHdr;
vec2 skyUv(vec3 d){ float a = atan(-d.z, d.x); return vec2(.5 - a * .15915494 - uSkyRot, (asin(clamp(d.y, -1., 1.)) * .63661977 - uSkyLow) / (1. - uSkyLow)); }
vec3 skyAt(vec3 d, float lod){ vec2 u = skyUv(d); u.y = clamp(u.y, .004, .996); return textureLod(uSky, u, lod).rgb; }
/* الصورة ألوانها جاهزة للعين؛ للانعكاس نرجّعها لقوة الضوء (السماء الحية uSkyHdr جاهزة بقوتها) */
vec3 unTone(vec3 c){ return uSkyHdr > .5 ? c : c / max(1.06 - c * .9, vec3(.28)); }
`;
/* قمر حقيقي بالليل (uMoon: اتجاهه وقوته): قرص ببقعه وهالة خفيفة حوله */
const MOON = /* glsl */`uniform vec4 uMoon;
float mh(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float mn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mh(i), mh(i + vec2(1., 0.)), f.x), mix(mh(i + vec2(0., 1.)), mh(i + 1.), f.x), f.y); }
vec3 moon(vec3 c, vec3 d){ float k = dot(d, uMoon.xyz); if (k < .9) return c; vec3 x = normalize(cross(vec3(0., 1., 0.), uMoon.xyz)), y = cross(uMoon.xyz, x); vec2 q = vec2(dot(d, x), dot(d, y)) / .0118; float r = length(q), a = r * .68;
  c += uMoon.w * vec3(.80, .88, 1.) * (exp(-a * .95) * .30 + exp(-a * .2) * .10); if (r > 1.1) return c;
  float e = max(fwidth(r), .012), m = mn(q * 2.3 + 7.) * .5 + mn(q * 5.1 + 9.) * .32 + mn(q * 12. + 2.) * .18; vec3 s = mix(vec3(1., .97, .90), vec3(.66, .655, .64), smoothstep(.36, .74, m)) * (.80 + .20 * sqrt(max(1. - r * r, 0.))); return mix(c, s, uMoon.w * (1. - smoothstep(1. - e, 1. + e, r))); }
`;
export function skyDome(U, r = 900) {
  const m = new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
    vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }',
    fragmentShader: SKY_GLSL + MOON + 'uniform float uDim; varying vec3 vD; void main(){ vec3 d = normalize(vD); float l = log2(max(length(dFdx(d)), length(dFdy(d))) * float(textureSize(uSky, 0).x) * .1592 + 1e-5); vec3 c = skyAt(d, max(0., l)); if (uMoon.w > 0.) c = moon(c, d); gl_FragColor = vec4(c * uDim, 1.);\n#include <colorspace_fragment>\n}' });
  const s = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 24), m); s.frustumCulled = false; s.renderOrder = 40; return s;
}
export function skyUniforms() { return { uSky: { value: null }, uSkyRot: { value: 0 }, uSkyLow: { value: -0.06 }, uSkyHdr: { value: 0 }, uDim: { value: 1 }, uMoon: { value: new THREE.Vector4(0, 1, 0, 0) } }; }

/* شبكة دائرية: كثيفة قدام العين وتتباعد للأفق */
function radial(rings, segs, r0, r1, far) {
  const p = [], ix = [], g = new THREE.BufferGeometry(); p.push(0, 0, 0);
  for (let i = 0; i < rings; i++) { const r = r0 * Math.pow(r1 / r0, i / (rings - 1)); for (let j = 0; j < segs; j++) { const a = ((j + (i % 2) * 0.5) / segs) * Math.PI * 2; p.push(Math.cos(a) * r, 0, Math.sin(a) * r); } }
  for (let j = 0; j < segs; j++) ix.push(0, 1 + ((j + 1) % segs), 1 + j);
  for (let i = 0; i < rings - 1; i++) for (let j = 0; j < segs; j++) { const a = 1 + i * segs + j, b = 1 + i * segs + ((j + 1) % segs), c = a + segs, d = b + segs; if (i % 2) ix.push(a, b, d, a, d, c); else ix.push(a, b, c, b, d, c); }
  if (far) { const t = []; for (let i = ix.length - 3; i >= 0; i -= 3) t.push(ix[i], ix[i + 1], ix[i + 2]); ix.length = 0; for (const x of t) ix.push(x); } /* البعيد أول: الماء الشفاف ما يكتب العمق، فالقمم القريبة لازم تنرسم آخر شي */
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g;
}
const WAVE_GLSL = /* glsl */`
precision highp sampler2DArray;
uniform sampler2DArray uNA, uNB; uniform vec2 uFA, uFB; uniform float uKA, uKB, uChop;
const float LA = ${A.L.toFixed(1)}, LB = ${B.L.toFixed(1)};
vec4 arrA(vec2 p){ vec2 u = p / LA; float f = floor(uFA.x), n = ${A.F}.; return mix(texture(uNA, vec3(u, f)), texture(uNA, vec3(u, mod(f + 1., n))), fract(uFA.x)); }
vec4 arrB(vec2 p){ vec2 u = p / LB; float f = floor(uFB.x), n = ${B.F}.; return mix(texture(uNB, vec3(u, f)), texture(uNB, vec3(u, mod(f + 1., n))), fract(uFB.x)); }
`;
const SEA_V = /* glsl */`
precision highp sampler2DArray;
uniform sampler2DArray uDA; uniform vec2 uFA, uOrg; uniform vec3 uCtr; uniform float uKA, uChop, uLvl;
varying vec3 vW; varying float vH, vDep;
#ifdef SHIP
uniform mat4 uTl;
#endif
SHORE_V
void main(){
  vec3 p = position; p.xz += uCtr.xz; float d = length(position.xz), fd = 1. - smoothstep(160., 620., d); vec2 u = (p.xz + uOrg) / ${A.L.toFixed(1)}; float f = floor(uFA.x);
  vec4 q = mix(textureLod(uDA, vec3(u, f), 0.), textureLod(uDA, vec3(u, mod(f + 1., ${A.F}.)), 0.), fract(uFA.x));
  vDep = 99.; float sh = 1.;
  #ifdef SMAP
  vec3 mp = textureLod(uMap, vec2(p.x, -p.z) / uMapS + .5, 0.).rgb; vDep = mp.r * mp.r * 32. - 2.; sh = smoothstep(-.5, 5., vDep);
  #endif
  #ifdef SHORE
  vDep = shoreDepth(p.xz); sh = smoothstep(-.1, 3.2, vDep); vec4 br = breaker(p.xz, vDep); q.y += br.x / max(uKA * fd * sh, .001);
  #endif
  vec3 o = vec3(q.x * uChop, q.y, q.z * uChop) * uKA * fd * sh; vH = o.y; p += o; p.y += uLvl;
  #ifdef SHORE
  p.y += swash(p.xz);
  #endif
  vW = p;
  #ifdef SHIP
  p = (uTl * vec4(p, 1.)).xyz;
  #endif
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); gl_Position.z = min(gl_Position.z, gl_Position.w * .99999);
}`;
const SEA_F = /* glsl */`
uniform vec2 uOrg; uniform vec3 uSun, uSunC, uDeep, uScat, uHaze; uniform float uVa, uVb, uTime, uHazeD, uFoam, uDim, uExpo;
varying vec3 vW; varying float vH, vDep;
#ifdef SHIP
SHIP_GLSL
#endif
SKY_GLSL
WAVE_GLSL
SHORE_F
void main(){
  #ifdef SHIP
  vec3 sp = (uTl * vec4(vW, 1.)).xyz; if (hullOut(sp) < -.05) discard; vec3 V = (uTi * vec4(cameraPosition, 1.)).xyz - vW;
  #else
  vec3 V = cameraPosition - vW;
  #endif
  float D = length(V); V /= D; vec2 p = vW.xz + uOrg;
  vec4 a = arrA(p), b = arrB(p), c = arrB(p * .31 + 7.3);
  float nr = 1. - smoothstep(30., 260., D), md = 1. - smoothstep(200., 900., D);
  vec2 sA = a.xy * uKA, sB = b.xy * uKB, sC = c.xy * uKB * .8, sD = arrB(p * 3.3 + uTime * .11).xy * uKB * .62; float nn = 1. - smoothstep(6., 45., D);
  float calm = 1.;
  #ifdef SMAP
  vec3 mp = texture2D(uMap, vec2(p.x, -p.y) / uMapS + .5).rgb; float dp = mp.r * mp.r * 32. - 2.; calm = mix(.45, 1., smoothstep(0., 5., dp)); sA *= mix(.4, 1., smoothstep(0., 6., dp));
  #endif
  #ifdef SHORE
  calm = mix(.35, 1., smoothstep(0., 2.5, vDep)); sA *= smoothstep(0., 3.2, vDep); vec4 br = breaker(p, vDep); sA.y += br.z;
  #endif
  vec2 s = sA * (.35 + .65 * md) + (sB * nr + sC * md + sD * nn) * calm; vec3 N = normalize(vec3(-s.x, 1., -s.y));
  /* الموج اللي صار أصغر من النقطة يتحوّل لخشونة: اللمعان يعرض بدل ما يرتعش */
  float lost = uVb * (1. - nr) + uVb * .38 * (1. - nn) + uVa * (1. - md) * .65, var = .0009 + lost * .55, NV = max(dot(N, V), .0); if (NV < .02) { N = normalize(N + V * (.02 - NV)); NV = .02; }
  float sg = sqrt(var), F = .02 + .98 * pow(1. - NV, 5. * exp(-2.69 * sg)) / (1. + 22.7 * pow(sg, 1.5));
  vec3 R = reflect(-V, N); R.y = abs(R.y) + sg * .18; R = normalize(R); vec2 fu = fwidth(skyUv(R)); fu.x = fu.x > .5 ? 0. : fu.x; float fl = log2(max(fu.x * 4096., fu.y * 1085.) + 1.) * .9; vec3 sky = unTone(skyAt(R, clamp(max(log2(1. + sg * 260.), fl), 1.2, 7.5)));
  /* لمعة الشمس: شكلها من ميول الموج نفسها */
  vec3 Hv = normalize(V + uSun); float hy = max(Hv.y, .05); vec2 zt = -Hv.xz / hy - (-N.xz / N.y) * 1.; zt = Hv.xz / hy - N.xz / max(N.y, .2); float e = dot(zt, zt) / (2. * var), Fs = .02 + .98 * pow(1. - max(dot(V, Hv), 0.), 5.);
  float gl = exp(-min(e, 30.)) / (6.2832 * var) * Fs / (4. * max(NV, .1) * hy * hy * hy); vec3 sun = uSunC * min(gl, 40.) * smoothstep(-.02, .05, uSun.y + .025 * uSkyHdr); if (uSkyHdr > .5) sun /= 1. + .16 * max(sun.r, max(sun.g, sun.b));
  /* لون الماء: العميق غامق، والقمم قدام الشمس يبان فيها النور */
  float back = pow(max(dot(-V, normalize(vec3(uSun.x, .0, uSun.z))), 0.), 3.), crest = clamp(vH * .9 + .35, 0., 1.6);
  vec3 body = uDeep + uScat * (.35 + .65 * (1. - NV)) * (.30 + crest * (.5 + back * 1.3)) * (1. - F);
  vec3 foamC = uHaze * 1.05 + uSunC * .04; float ft = arrB(p * .47 + uTime * .03).w * .6 + arrB(p * 1.7).w * .5, fm = smoothstep(.30, .85, (a.z * .9 + b.z * .25 * nr) * uFoam + ft * .22 - .10) * (.25 + .75 * ft) * (.4 + .6 * md);
  float al = 1.;
  #ifdef SHIP
  if (D < 170.) { vec2 w = wake(sp, arrB(p * .74).w, arrB(p * 2.6 + 3.).w, arrB(p * .19 + 1.).w); fm = max(fm, w.x); body += uShal * w.y * (1. - F); }
  #endif
  #ifdef SHORE
  float th = clamp(vDep / 2.6, 0., 1.); body = mix(uShal, body, smoothstep(.0, 1., th)); fm = max(fm * calm, shoreFoam(p, vDep, br, ft)); al = max(smoothstep(-.015, .55, vDep + swash(p)) * .94 + .0, fm); al = max(al, F * smoothstep(0., .1, vDep + swash(p)));
  #endif
  /* بحر الجزر: العمق والظل من خريطة. الضحل فيروزي، والرغوة تلفّ على الساحل */
  #ifdef SMAP
  float tp = exp(-max(dp, 0.) * .17); body = mix(body * (.55 + .45 * mp.g), uShal * (.5 + .5 * mp.g), tp * .92 * (1. - F)); sky *= mix(.5, 1., mp.b); sun *= smoothstep(.3, .9, mp.g);
  float f3 = arrB(p * .113 + 2.).w * .5 + arrB(p * .031).w * .5, f4 = arrB(p * .23 - uTime * .02).w * .6 + ft * .4, e1 = dp + (f3 - .5) * 1.5 + (ft - .5) * .5 + .28 * sin(uTime * .42 + p.x * .023 + p.y * .017 + f3 * 5.), cl = smoothstep(.34, .72, f4); fm = max(fm * calm, max((1. - smoothstep(.0, .8, e1)) * (.22 + .78 * cl), exp(-pow((e1 - 1.9) * 2.1, 2.)) * smoothstep(.42, .74, f4) * smoothstep(.38, .6, f3) * .8)) * (.45 + .55 * mp.g);
  #endif
  vec3 col = mix(body, sky, F) + sun; col = mix(col, foamC, clamp(fm, 0., 1.)); 
  float hz = 1. - exp(-D * uHazeD);
  vec3 hd = normalize(vec3(-V.x, .012, -V.z));
  #ifndef SMAP
  col = mix(col, unTone(skyAt(hd, 3.)), hz * hz);
  #endif
  gl_FragColor = vec4(col * uExpo * uDim, al);
  #include <tonemapping_fragment>
  #ifdef SMAP
  gl_FragColor.rgb = mix(gl_FragColor.rgb, skyAt(hd, 3.) * uDim, sqrt(1. - exp(-pow(D * uHazeD * 1.25, 1.35))));
  #endif
  #include <colorspace_fragment>
}`;
/* شاطئ اختياري: x = على طول الساحل، z = للبحر (سالب). العمق يزيد كل ما ابتعدنا */
const SHORE_U = /* glsl */`uniform float uShZ, uSlope, uTime; uniform vec3 uShal;
float shoreWob(float x){ return sin(x * .11) * .9 + sin(x * .043 + 1.7) * 1.6; }
float shoreDepth(vec2 p){ return (uShZ + shoreWob(p.x) - p.y) * uSlope; }
/* الموجة اللي تجي وتنكسر: ترتفع، تميل، وبعدها رغوة */
vec4 breaker(vec2 p, float dep){ float s = dep / uSlope, x = p.x * .06, k = s * .105 + uTime * .46 + sin(x * 1.3) * .5 + sin(x * .47 + 2.) * .9, n = floor(k / 6.2832), f = fract(k / 6.2832) , g = .55 + .45 * sin(n * 12.9 + x * 1.1);
  float w = exp(-pow((f - .5) * 9., 2.)) , env = smoothstep(.15, 1.1, dep) * (1. - smoothstep(2.2, 4.6, dep)); float h = w * env * .62 * g; return vec4(h, smoothstep(.05, .5, f) * (1. - smoothstep(.5, .98, f)) , (f - .5) * w * env * 9. * .25 * g, step(.0, f - .5) * env * g); }
float swash(vec2 p){ return .11 * sin(uTime * .46 + sin(p.x * .078) * .5 + sin(p.x * .0282 + 2.) * .9 + 2.2) * (.7 + .3 * sin(p.x * .21)); }
`;
const SHORE_FN = /* glsl */`
/* رغوة حقيقية: فقاعات وخيوط بينها فراغات (خلايا)، وتذوب كل ما رجعت الموجة */
vec2 fh(vec2 p){ return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
vec2 cells(vec2 p){ vec2 i = floor(p), f = fract(p); float a = 8., b = 8.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)), r = g + fh(i + g) - f; float d = dot(r, r); if (d < a) { b = a; a = d; } else if (d < b) b = d; } a = sqrt(a); return vec2(a, sqrt(b) - a); }
float shoreFoam(vec2 p, float dep, vec4 br, float ft){
  float e = dep + swash(p); if (e < -.03 || dep > 4.8) return 0.;
  vec4 n1 = arrB(p * .7), n2 = arrB(p * 2.7 + 5.); vec2 q = p + (n1.zw - .5) * 1.1 + (n2.zw - .5) * .34; q.y *= 1.25; float wid = .06 + .30 * ft, old = smoothstep(.0, wid, e);
  vec2 c1 = cells(q * 2.6), c2 = cells(q * 7.5 + 4.); float th = .30 + .34 * old - .22 * (ft - .5), web = max(smoothstep(th, th + .2, c1.x) * (.55 + .45 * smoothstep(.25, .6, c2.x)), smoothstep(.44, .66, c2.x + .12 * ft) * .55 * (1. - old * .6));
  /* حافة رفيعة متعرّجة عند آخر الماء، ووراها دانتيل يخف */
  float lip = smoothstep(-.004, .004, e - (ft - .5) * .012) * (1. - smoothstep(.006, .010 + .022 * ft, e)) * (.6 + .4 * smoothstep(.1, .5, c2.x));
  float back = smoothstep(.0, .012, e) * (1. - smoothstep(wid * .35, wid, e)) * web * .9;
  float roll = smoothstep(.16, .5, br.x * (.6 + ft)) * (.55 + .45 * web), tr = smoothstep(.06, .6, dep) * (1. - smoothstep(1.4, 3., dep)) * web * br.y * smoothstep(.35, .8, ft) * .6;
  return clamp(max(max(lip * .95, back), max(roll, tr)), 0., 1.); }
`;

/* ⛵ سفينة وسط البحر: البحر يرتفع وينزل ويميل حولها (uTl)، ومكان البدن فاضي، والرغوة تنشق من المقدمة وتمتد ورا */
const SHIP_GLSL = /* glsl */`uniform mat4 uTl, uTi; uniform float uSail; uniform vec3 uShal;
float hullW(float z){ float a = clamp((z + 13.2) / 11.2, 0., 1.), b = clamp((16.3 - z) / 18.3, 0., 1.); return 4.28 * min(pow(max(1. - pow(1. - a, 2.6), 0.), .6), 1. - pow(1. - b, 2.2)); }
float hullOut(vec3 q){ return q.z < -13.2 || q.z > 16.3 ? 1. : abs(q.x) - hullW(q.z); }
/* n: رغوة وسط، f: فقاقيع ناعمة، big: بقع كبيرة. يرجّع (رغوة، ماء مخلوط بالهوا) */
vec2 wake(vec3 q, float n, float f, float big){
  float z = q.z + 13.2, ax = abs(q.x); if (z < -3.) return vec2(0.); float o = max(hullOut(q), 0.), k = uSail, foam = 0., tu = 0., m = n * .62 + f * .38, d;
  float on = step(0., z) * step(q.z, 16.25), lace = smoothstep(.40, .62, m + .22 * (big - .5));
  foam += on * exp(-o * mix(3.2, 1.7, k)) * (.3 + .7 * exp(-z * .09)) * (.25 + .75 * lace) * (.35 + .9 * k);
  d = (ax - (.45 + z * .34)) / (.26 + z * .045); foam += smoothstep(-2., 1., z) * exp(-d * d) * exp(-z * .050) * k * smoothstep(.44, .60, m + .34 * (big - .48) + .12 * exp(-z * .2));
  float s = q.z - 14.; if (s > 0.) { float w = 1.3 + s * .085, r = ax / w, c = exp(-r * r * r * r) * smoothstep(0., 3., s), a = exp(-s * .020); tu = c * a * k * .34; d = (ax - w) / (.35 + s * .02); foam += c * k * exp(-s * .030) * smoothstep(.44 + s * .0022, .60 + s * .0022, m + .42 * (big - .45)) + k * .55 * exp(-d * d) * exp(-s * .03) * lace; }
  tu += on * exp(-o * .9) * .16 * k; return vec2(clamp(foam, 0., 1.), tu); }
`;

export class Sea {
  /* o: { ship: بحر حول سفينة،  sky: uniforms السماء، level، shore: {z, slope}، map: خريطة عمق وظل (R عمق، G شمس، B سماء)، mapS عرضها، rad نصف قطر الشبكة } */
  constructor(o = {}) {
    this.t = 0; this.ready = false; this.skyU = o.sky || skyUniforms(); const one = half([0, 0, 0, 0.5]);
    const U = this.U = { ...this.skyU, uNA: { value: arr(one.slice(), 1, 1, THREE.HalfFloatType, false) }, uNB: { value: arr(one.slice(), 1, 1, THREE.HalfFloatType, false) }, uDA: { value: arr(new Uint16Array(4), 1, 1, THREE.HalfFloatType, false) },
      uFA: { value: new THREE.Vector2() }, uFB: { value: new THREE.Vector2() }, uKA: { value: o.waves == null ? 1 : o.waves }, uKB: { value: 1 }, uChop: { value: 1 }, uCtr: { value: new THREE.Vector3() }, uOrg: { value: new THREE.Vector2() }, uLvl: { value: o.level || 0 }, uTime: { value: 0 },
      uSun: { value: new THREE.Vector3(0, 0.3, -1).normalize() }, uSunC: { value: new THREE.Color(1, 0.9, 0.7) }, uDeep: { value: new THREE.Color(0.01, 0.045, 0.06) }, uScat: { value: new THREE.Color(0.02, 0.1, 0.1) }, uHaze: { value: new THREE.Color(0.7, 0.75, 0.8) }, uVa: { value: 0.01 }, uVb: { value: 0.02 }, uHazeD: { value: 0.0006 }, uFoam: { value: 1 }, uDim: { value: 1 }, uExpo: { value: 1 },
      uShZ: { value: o.shore ? o.shore.z : 0 }, uSlope: { value: o.shore ? o.shore.slope : 0.1 }, uShal: { value: new THREE.Color(0.2, 0.42, 0.42) } };
    if (o.ship) { U.uTl = { value: new THREE.Matrix4() }; U.uTi = { value: new THREE.Matrix4() }; U.uSail = { value: 0 }; }
    if (o.map) { U.uMap = o.map; U.uMapS = { value: o.mapS || 8192 }; }
    const sh = !!o.shore, mp = o.map ? 'uniform sampler2D uMap; uniform float uMapS; uniform vec3 uShal;' : '', put = (s) => s.replace('SKY_GLSL', SKY_GLSL).replace('WAVE_GLSL', WAVE_GLSL).replace('SHIP_GLSL', SHIP_GLSL).replace('SHORE_V', sh ? SHORE_U : mp).replace('SHORE_F', sh ? SHORE_U.replace(', uTime', '') + SHORE_FN : mp);
    this.mat = new THREE.ShaderMaterial({ uniforms: U, defines: sh ? { SHORE: 1 } : o.map ? { SMAP: 1 } : o.ship ? { SHIP: 1 } : {}, vertexShader: put(SEA_V), fragmentShader: put(SEA_F), fog: false, transparent: sh, depthWrite: !sh });
    this.mesh = new THREE.Mesh(radial(o.rings || 120, o.segs || 150, 0.6, o.rad || 4200, sh), this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = o.order == null ? 30 : o.order;
    bakeAll().then((r) => {
      if (this.dead) return; for (const k of ['uNA', 'uNB', 'uDA']) U[k].value.dispose();
      U.uNA.value = arr(half(r.a.nor), A.N, A.F, THREE.HalfFloatType, true); U.uNB.value = arr(half(r.b.nor), B.N, B.F, THREE.HalfFloatType, true); U.uDA.value = arr(half(r.a.disp), A.N, A.F, THREE.HalfFloatType, false);
      U.uVa.value = r.a.v2; U.uVb.value = r.b.v2; this.ready = true; if (o.onReady) o.onReady();
    });
  }
  /* ألوان الوقت: شمس، عمق، ضباب الأفق */
  look(s) { const U = this.U; if (s.sun) U.uSun.value.set(s.sun[0], s.sun[1], s.sun[2]).normalize(); for (const [k, u] of [['sunC', 'uSunC'], ['deep', 'uDeep'], ['scat', 'uScat'], ['haze', 'uHaze'], ['shal', 'uShal']]) if (s[k]) U[u].value.setRGB(s[k][0], s[k][1], s[k][2]); if (s.hazeD != null) U.uHazeD.value = s.hazeD; if (s.foam != null) U.uFoam.value = s.foam; if (s.waves != null) U.uKA.value = s.waves; if (s.ripple != null) U.uKB.value = s.ripple; if (s.expo != null) U.uExpo.value = s.expo; return this; }
  /* ارتفاع السطح تقريباً عند نقطة (للقوارب والعوم) */
  update(dt, cam) {
    this.t += dt; const U = this.U; U.uTime.value = this.t; U.uFA.value.x = ((this.t / A.T) * A.F) % A.F; U.uFB.value.x = ((this.t / B.T) * B.F) % B.F;
    if (cam) { const p = cam.isVector3 ? cam : cam.position; U.uCtr.value.set(Math.round(p.x / 2) * 2, 0, Math.round(p.z / 2) * 2); }
  }
  set dim(v) { this.U.uDim.value = v; }
  dispose() { this.dead = true; for (const k of ['uNA', 'uNB', 'uDA']) this.U[k].value.dispose(); this.mesh.geometry.dispose(); this.mat.dispose(); this.mesh.removeFromParent(); }
}
export { WAVE_GLSL, SHORE_U as SHORE_GLSL };
/* نفس معادلة الساحل بالجافاسكربت: عمق الماء عند نقطة (سالب = رمل ناشف)، ووين وصلت الموجة الحين */
export const shoreWob = (x) => Math.sin(x * 0.11) * 0.9 + Math.sin(x * 0.043 + 1.7) * 1.6;
export const swashAt = (x, t) => 0.11 * Math.sin(t * 0.46 + Math.sin(x * 0.078) * 0.5 + Math.sin(x * 0.0282 + 2) * 0.9 + 2.2) * (0.7 + 0.3 * Math.sin(x * 0.21));
