/* 🏡 فيلا على البحر: تصميم وموديلات من عندنا (وقطع أثاث وصور خامات CC0)، والضوء محسوب مسبقاً بتتبّع الأشعة
   زي أفلام السينما ومحفوظ بخرائط — فالشكل واقعي والجوال ما يتعب (حوالي ٦٠ رسمة للفيلا كلها).
   الأدوات: tools/villa/ . ثلاث أوقات: نهار، غروب، ليل. */
import * as THREE from 'three';
import { MeshoptDecoder } from '../../saeq-albatal/lib/libs/meshopt_decoder.module.js';
import { Sea, skyDome, skyUniforms, SKY_GLSL, WAVE_GLSL, SHORE_GLSL, shoreWob, swashAt } from '../sea.js';

const V = 1, FV = { 'beach.bin': 3, 'villa.bin': 2, 'drive.bin': 2, 'beach-b-lp-T.webp': 2, 'beach-lm-day-T.webp': 2, 'beach-lm-sunset-T.webp': 2, 'beach-lm-night-T.webp': 2 }, HERE = new URL('./', import.meta.url).href, url = (f) => HERE + f + '?v=' + (FV[f] || V);
const PI = Math.PI, V3 = THREE.Vector3;
/* السيارة أكبر ٨٪ من الموديل المحسوب. WHEEL: نقرّب الدركسون للسايق (على محوره) عشان يمسكه وظهره على المقعد */
export const CAR_K = 1.08, WHEEL = { c: [-0.4, 0.835, 2.205], a: [0, 0.4, 0.917], r: 0.178, d: 0.08 };
/* نقطة بالموديل (قبل التكبير) ← مكانها بالعالم */
export const carPt = (x, y, z, o) => o.set(x * CAR_K, y * CAR_K, 2.6 + (z - 2.6) * CAR_K);
/* ترتيب: سمت الشمس (درجة، من الشرق عكس الساعة والبحر ٩٠)، مكانها بالصورة، ارتفاعها */
const ST = {
  day: { nm: 'نهار', ic: '☀️', az: 122, su: -34, el: 47.9, exp: 0.8, sat: 1, lamp: 1.1, sea: { sunC: [9, 8.6, 8], deep: [0.006, 0.035, 0.055], scat: [0.012, 0.11, 0.12], haze: [0.75, 0.8, 0.85], shal: [0.16, 0.42, 0.42], foam: 1 }, key: [1, 0.97, 0.92, 0.9], fire: 0 },
  sunset: { nm: 'غروب', ic: '🌇', az: 108, su: -36, el: 6.1, exp: 0.62, sat: 0.8, lamp: 2.4, sea: { sunC: [14, 7.5, 3.2], deep: [0.012, 0.03, 0.045], scat: [0.05, 0.07, 0.07], haze: [0.75, 0.6, 0.5], shal: [0.16, 0.2, 0.18], foam: 0.8 }, key: [1, 0.78, 0.52, 0.8], fire: 0.8 },
  night: { nm: 'ليل', ic: '🌙', az: 80, su: -36, el: 13.9, exp: 0.8, sat: 0.88, lamp: 3.6, sea: { sunC: [0.9, 0.95, 1.05], deep: [0.002, 0.006, 0.012], scat: [0.003, 0.01, 0.016], haze: [0.06, 0.08, 0.11], shal: [0.008, 0.022, 0.03], foam: 0.5 }, key: [1, 0.86, 0.68, 0.35], fire: 1 },
};
export const LOOKS = ST; export const TIMES = Object.entries(ST).map(([k, s]) => ({ k, nm: s.nm, ic: s.ic }));
export const timeNow = (h = new Date().getHours()) => (h >= 7 && h < 16 ? 'day' : h >= 16 && h < 19 ? 'sunset' : 'night');
/* أماكن ثابتة يستعملها أي نظام: الشاشة، الجلسات (نفس قياس كنبة الشخصين)، السرير، نقاط وقوف حلوة */
export const SPOTS = {
  tv: { id: 'vtv', x: -8.62, z: 0.7, r: PI / 2 }, start: { x: -0.15, z: 3.4, yaw: PI },
  sofas: [{ id: 'vs1', x: -1.5, z: 0.7, r: -PI / 2 }, { id: 'vs2', x: -4.35, z: 3.95, r: PI }, { id: 'vs3', x: 8.6, z: -10.6, r: PI }, { id: 'vs4', x: 6.0, z: -12.9, r: PI / 2 }],
  bed: { id: 'vbed', x: 13.0, z: 0.36, r: PI },
  stand: [{ nm: 'الصالة', ic: '🛋️', x: 0.6, z: 2.4, yaw: 0.35 }, { nm: 'المدفأة', ic: '🔥', x: 3.4, z: 1.1, yaw: -PI / 2 }, { nm: 'التراس', ic: '🌅', x: 2.2, z: -9.2, yaw: 0 }, { nm: 'الموقد', ic: '🏮', x: 8.4, z: -9.6, yaw: 0 }, { nm: 'غرفة النوم', ic: '🛏️', x: 12.6, z: -3.6, yaw: 0 }, { nm: 'المطبخ', ic: '☕', x: 1.8, z: 4.6, yaw: -PI / 2 }],
};
const SIZE = { floor: 1, terr: 1, grass: 1, sand: 1, dune: 1, bwood: 1 }, DOUBLE = { leaf: 1, frond: 1, sheer: 1, reed: 1, needle: 1, bush: 1, flower: 1, ssail: 1 };
/* لون موحّد للخامات اللي بدون صورة */
const FLAT = { black: [0.02, 0.02, 0.022, 0.42], white: [0.8, 0.79, 0.77, 0.7], brass: [0.66, 0.46, 0.2, 0.28], steel: [0.5, 0.5, 0.52, 0.3], soil: [0.05, 0.035, 0.025, 1], dark: [0.05, 0.05, 0.055, 0.5], sheer: [0.9, 0.89, 0.86, 1], frond: [0.062, 0.092, 0.024, 0.62], rope: [0.42, 0.34, 0.22, 0.95], reed: [0.2, 0.18, 0.08, 0.8],
  paint: [0.2, 0.012, 0.018, 0.07], chrome: [0.74, 0.75, 0.77, 0.07], mirror: [0.82, 0.83, 0.85, 0.02], rubber: [0.02, 0.02, 0.021, 0.8], carpet: [0.035, 0.03, 0.027, 1], canvas: [0.05, 0.043, 0.036, 0.95], dashl: [0.05, 0.036, 0.028, 0.48], rlens: [0.75, 0.32, 0.05, 0.1], needle: [0.032, 0.052, 0.018, 0.7], bush: [0.05, 0.072, 0.026, 0.7], flower: [0.42, 0.03, 0.15, 0.6], wheel: [0.5, 0.5, 0.5, 0.5] };
/* ألوان صبغ السيارة */
export const PAINTS = [{ nm: 'عنابي', c: [0.2, 0.012, 0.018] }, { nm: 'أزرق ليلي', c: [0.012, 0.03, 0.085] }, { nm: 'أخضر غابة', c: [0.014, 0.055, 0.032] }, { nm: 'عاجي', c: [0.72, 0.64, 0.5] }, { nm: 'أسود', c: [0.008, 0.008, 0.01] }, { nm: 'فضي', c: [0.42, 0.43, 0.45] }];

/* خامة اسمها مختلف ونفس صورتها */
const SAME = { leaf: 'props', dune: 'sand' }, tn = (n) => SAME[n] || n;
const TONE = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const RF = /* glsl */`
uniform sampler2D uRf; uniform vec3 uRfC, uRfA, uRfB; uniform float uRfL;
vec3 rfAt(vec3 d, float lod){ vec2 u = vec2(atan(d.x, -d.z) * .15915494 + .5, asin(clamp(d.y, -1., 1.)) * .31830989 + .5); vec3 c = textureLod(uRf, u, lod).rgb; return c * c * c * 12.; }
/* انعكاس يعرف حدود الغرفة: اللمعة تثبت مكانها وانت تمشي */
vec3 rfBox(vec3 p, vec3 r){ vec3 a = (uRfB - p) / r, b = (uRfA - p) / r, m = max(a, b); float t = min(min(m.x, m.y), m.z); return normalize(p + r * max(t, .05) - uRfC); }
`;
/* الطريق يتلوّى حول السيارة وهي ثابتة: الأفق والبحر ما يلفون، فما فيه دوخة */
const BEND = 'uniform vec4 uBd; float bend(float d){ return uBd.x * .5 * d * d + uBd.y / uBd.z * (d * cos(uBd.w) - (sin(uBd.w + uBd.z * d) - sin(uBd.w)) / uBd.z); }';
const VS = /* glsl */`
attribute float aux; attribute vec2 lmuv; attribute vec3 vl0, vl1, vl2; uniform vec4 uUv; uniform vec3 uS; uniform float uTime;
#ifdef VLIVE
attribute vec4 vb0; attribute vec2 vb1; attribute vec3 vbL; uniform vec3 uB[6], uBL;
#endif
BEND_GLSL
varying vec2 vUv, vLm; varying vec3 vW, vN, vL; varying float vM;
void main(){
  vUv = uv * uUv.zw + uUv.xy; vLm = vec2(lmuv.x, lmuv.y); vM = aux; vec4 w = modelMatrix * vec4(position, 1.);
  #ifdef WIND
  float q = uTime * 1.25 + w.x * .35 + w.z * .27, h = smoothstep(.0, 6., w.y); w.xyz += vec3(sin(q) + .5 * sin(q * 2.3 + w.y), 0., cos(q * .8)) * WIND * (.25 + h);
  #endif
  #ifdef SAIL
  w.xyz += normalize(normal) * (.03 * sin(uTime * 1.6 + w.x * .9 + w.y * .7) + .014 * sin(uTime * 3.7 + w.y * 1.9 - w.x * 1.3)); /* الهوا بالشراع */
  #endif
  #ifdef BEND
  w.x -= bend(2.6 - w.z);
  #endif
  vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal);
  #ifdef VLIVE
  vec4 b0 = vb0 * vb0 * vb0; vec2 b1 = vb1 * vb1 * vb1; vL = uB[0] * b0.x + uB[1] * b0.y + uB[2] * b0.z + uB[3] * b0.w + uB[4] * b1.x + uB[5] * b1.y + uBL * vbL * vbL * vbL;
  #elif defined(VLIT)
  vec3 l = vl0 * uS.x + vl1 * uS.y + vl2 * uS.z; vL = l * l * l * 4.;
  #endif
  gl_Position = projectionMatrix * viewMatrix * w;
}`.replace('BEND_GLSL', '#ifdef BEND\n' + BEND + '\n#endif');
const FS = /* glsl */`
uniform sampler2D uMap, uNrm, uLm; uniform vec4 uFlat; uniform float uExpo, uDim, uNk, uTime, uSpec, uSat, uToe; uniform vec3 uKey;
uniform vec3 uTv, uTvN, uTvC, uFr[2]; uniform vec2 uFrI; uniform vec3 uFrC; uniform float uHl, uSz;
varying vec2 vUv, vLm; varying vec3 vW, vN, vL; varying float vM;
#ifdef ROAD
BEND_FN
#endif
RF_GLSL
#if defined(CAUST) || defined(SAND)
WAVE_GLSL
#endif
#ifdef SAND
SHORE_GLSL
#endif
vec3 pt(vec3 N, vec3 L, vec3 c, float k){ float d2 = dot(L, L); return c * (max(dot(N, L), 0.) / (sqrt(d2) * (d2 + k))); }
void main(){
  #ifdef MAP
  vec3 alb = texture2D(uMap, vUv).rgb, nr = texture2D(uNrm, vUv).xyz; float ro = nr.z;
  #else
  vec3 alb = uFlat.rgb; float ro = uFlat.w;
  #endif
  #ifdef GRASS
  alb = mix(vec3(dot(alb, vec3(.3, .59, .11))), alb, .62) * vec3(.92, .8, .6);
  #endif
  #ifdef WHEEL
  alb = mix(vec3(.02), vec3(.72, .73, .75), vM); ro = mix(.85, .16, vM);
  #endif
  #ifdef ROAD
  /* تخطيط الطريق: خط متقطع بالنص وخطين على الجوانب، ممسوح شوي زي الواقع */
  { float px = vW.x + BX, aw = fwidth(px) + .004, z = vW.z - uSz, wz = fwidth(z) + .02, wr = smoothstep(.18, .5, alb.g * 3.2 + texture2D(uMap, vUv * .21).g * .35);
    float e = max(1. - smoothstep(.055, .055 + aw, abs(px + 5.62)), 1. - smoothstep(.055, .055 + aw, abs(px - 1.78))), c = (1. - smoothstep(.055, .055 + aw, abs(px + 1.92))) * smoothstep(0., wz, 1.5 - abs(mod(z, 9.) - 4.5)); float m = max(e, c) * (.72 + .28 * wr); alb = mix(alb, vec3(.62, .60, .55) * (.75 + alb.g), m); ro = mix(ro, .55, m);
    alb *= 1. - .16 * (exp(-pow((px - .72) * 2.6, 2.)) + exp(-pow((px + .72) * 2.6, 2.)) + exp(-pow((px + 3.2) * 2.6, 2.)) + exp(-pow((px + 4.64) * 2.6, 2.))); }
  #endif
  float nk = uNk;
  #ifdef SAND
  /* الرمل: لون يتغيّر على مساحات كبيرة (ما يبان تكرار)، ومبلول غامق لمّاع لين آخر مكان توصله الموجة */
  alb *= .80 + .55 * texture2D(uMap, vUv * .131 + .37).g + .35 * (texture2D(uMap, vUv * .031).g - .4);
  float sd = shoreDepth(vW.xz), se = sd + swash(vW.xz), wt = smoothstep(-.045, .02, sd + .11 * (.7 + .3 * sin(vW.x * .21)) + (nr.x - .5) * .03), fl = smoothstep(-.02, .012, se); alb *= mix(vec3(1.), vec3(.47, .44, .42), wt); ro = mix(ro, mix(.40, .13, fl), wt); nk *= 1. - wt * mix(.6, .92, fl);
  #endif
  vec3 G = normalize(vN); if (!gl_FrontFacing) G = -G; vec3 N = G, V = cameraPosition - vW; float D = length(V); V /= D;
  ro = max(ro, min(.46, D * .034)); /* البعيد ينعّم انعكاسه، وإلا يرمش داخل النظارة */
  #ifdef MAP
  if (D < 22.) { vec3 q0 = dFdx(vW), q1 = dFdy(vW); vec2 s0 = dFdx(vUv), s1 = dFdy(vUv); vec3 a = cross(q1, G), b = cross(G, q0), t = a * s0.x + b * s1.x, bt = a * s0.y + b * s1.y; float k = inversesqrt(max(max(dot(t, t), dot(bt, bt)), 1e-20)) * nk * (1. - smoothstep(12., 22., D)); vec2 n = nr.xy * 2. - 1.; N = normalize(G + (t * n.x + bt * n.y) * k); }
  #endif
  #ifdef AMB
  vec3 L = rfAt(normalize(G + vec3(0., .0001, 0.)), 6.) * .5;
  #elif defined(VLIT)
  vec3 L = vL;
  #else
  vec3 L = texture2D(uLm, vLm).rgb; L = L * L * L * 4.;
  #endif
  L = mix(vec3(dot(L, vec3(.3, .59, .11))), L, uSat);
  float lum = dot(L, vec3(.3, .59, .11)); { float k = 1. + uToe / (1. + lum * 22.); L *= k; lum *= k; } /* العين تتعوّد على الظل وتشوف فيه */
  vec3 E = L * (1. + 1.15 * dot(N - G, uKey));
  #ifdef CAUST
  { vec2 p = vW.xz + vW.y * .35; float c = arrB(p * 1.5).w * .6 + arrB(p * 2.6 + 3.).w * .4; c = pow(1. - abs(c * 2. - 1.), 7.) * 1.5; E *= .8 + c; alb *= vec3(.62, .9, .95); }
  #endif
  #ifdef SAND
  if (sd > .02) { float c = arrB(vW.xz * .9).w * .6 + arrB(vW.xz * 1.7 + 3.).w * .4; c = pow(1. - abs(c * 2. - 1.), 6.) * 1.3; E *= mix(1., .82 + c * .6, smoothstep(.02, .4, sd)); }
  #endif
  E *= uDim;
  /* ضوء الشاشة الحي وهزّة النار */
  vec3 T = uTv + uTvN * .25 - vW; float td = dot(T, T), tc = max(dot(-T, uTvN), 0.) / sqrt(td); E += uTvC * (max(dot(N, T), 0.) / sqrt(td)) * tc * 3.9 / (td + 3.);
  #ifdef HL
  /* كشافات السيارة على الطريق والجبل */
  if (uHl > 0.) { vec3 q = vW - vec3(0., .65, .35); float z = -q.z; if (z > 0.) { float x = q.x / (z * .34 + .9), v = q.y / z + .03; E += vec3(1., .93, .80) * uHl * exp(-x * x * 1.6) * (v > 0. ? exp(-v * v * 260.) : 1. / (1. + v * v * 130.)) * smoothstep(0., 4., z) / (1. + z * z * .0022) * (.35 + .65 * max(dot(N, normalize(vec3(-q.x, 2., z))), 0.)); } }
  #endif
  E += pt(N, uFr[0] - vW, uFrC * uFrI.x, .6) + pt(N, uFr[1] - vW, uFrC * uFrI.y, .6);
  vec3 F0 = mix(vec3(.04), alb, vM); float NV = max(dot(N, V), 0.), sm = 1. - ro; vec3 col = alb * (1. - vM) * E;
  vec3 R = reflect(-V, N); R.y += 1e-4; vec3 sp = rfAt(rfBox(vW, R), ro * 6.5) * uDim;
  vec3 F = F0 + (max(vec3(sm), F0) - F0) * pow(1. - NV, 5.); col += sp * F * uSpec * mix(clamp(lum * 1.6 + .12, 0., 1.), 1., max(vM * .6, CLEAR));
  #ifdef SSS
  col += alb * vec3(1.1, 1.25, .5) * L * .35 * pow(max(dot(-V, uKey), 0.), 2.);
  #endif
  #ifdef HAZE
  col = mix(rfAt(normalize(vec3(-V.x, .05, -V.z)), 4.5) * uDim, col, exp(-D * .00085));
  #endif
  float al = 1.;
  #ifdef SHEER
  al = .55 + .4 * (1. - NV);
  #endif
  gl_FragColor = vec4(col * uExpo, al);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const GLASS_F = /* glsl */`
uniform float uExpo, uDim; varying vec3 vW, vN; RF_GLSL
void main(){ vec3 V = normalize(cameraPosition - vW), N = normalize(vN); if (dot(N, V) < 0.) N = -N; float NV = dot(N, V), F = .035 + .965 * pow(1. - NV, 5.);  vec3 c = rfAt(rfBox(vW, reflect(-V, N)), .4) * uDim;
  gl_FragColor = vec4(c * uExpo, 1.); TONE gl_FragColor = vec4(gl_FragColor.rgb * F, F * .9); }`;
const POOL_F = /* glsl */`
uniform float uExpo, uDim, uGl; uniform vec3 uTint, uSun, uSunC; varying vec3 vW, vN; SKY_GLSL WAVE_GLSL
void main(){ vec3 V = cameraPosition - vW; float D = length(V); V /= D; vec2 p = vW.xz; vec2 s = (arrB(p * 1.4).xy + arrB(p * 3.1 + 5.).xy * .6) * .5; vec3 N = normalize(vec3(-s.x, 1., -s.y)); float NV = max(dot(N, V), .02), F = .02 + .98 * pow(1. - NV, 5.);
  vec3 R = reflect(-V, N); R.y = abs(R.y); vec3 c = unTone(skyAt(R, 2.)) * uDim; c += uSunC * uDim * min(.5, .00012 / pow(max(1.0004 - dot(R, uSun), 1e-4), 1.5)) * .22; float a = clamp(.16 + .22 * (1. - NV), 0., 1.); vec3 b = uTint * uDim;
  gl_FragColor = vec4(mix(b, c, F / (F + a * (1. - F))) * uExpo, 1.); TONE gl_FragColor.a = F + a * (1. - F); }`;
const FLAME_V = /* glsl */`
attribute vec4 off; uniform float uTime; varying vec2 vU; varying float vS;
void main(){ vU = uv; vS = off.w; vec3 c = (modelMatrix * vec4(off.xyz, 1.)).xyz; vec3 r = normalize(vec3(viewMatrix[0][0], 0., viewMatrix[2][0])); float s = length(modelMatrix[0].xyz); vec3 w = c + r * position.x * s + vec3(0., position.y * s * (.85 + .2 * sin(uTime * 7. + off.w * 9.)), 0.); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`;
const FLAME_F = /* glsl */`
uniform float uTime, uI; varying vec2 vU; varying float vS;
float h(vec2 p){ p = fract(p * vec2(.3183, .3678) + .1); p *= 17.; return fract(p.x * p.y * (p.x + p.y)); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
void main(){ vec2 u = vU; float t = mod(uTime, 60.) * 1.9 + vS * 7.; float d = n(vec2(u.x * 3.2 + vS * 5., u.y * 2.4 - t)) * .6 + n(vec2(u.x * 7. + vS * 3., u.y * 5. - t * 1.7)) * .4; float x = (u.x - .5) * 2. + (d - .5) * .9 * u.y; float w = (1. - u.y) * (.45 + .55 * smoothstep(0., .22, u.y)); float f = smoothstep(0., .55, w - abs(x) * .9 + (d - .5) * .55 * u.y) * smoothstep(.0, .2, u.y); f *= 1. - smoothstep(.55, 1., u.y + (d - .5) * .5);
  vec3 c = mix(vec3(1., .16, .02), vec3(1., .62, .18), smoothstep(.2, .7, f)); c = mix(c, vec3(1., .93, .62), smoothstep(.72, 1., f) * (1. - u.y)); c = c * c * 1.35; gl_FragColor = vec4(c, 1.); TONE
  float k = min(1., f * 1.25) * uI; gl_FragColor.rgb *= k; gl_FragColor.a = k * .82; }`;
/* المرايا: كاميرا ثانية ورا المقاعد تصوّر الطريق، وكل مراية تاخذ من الصورة الاتجاه اللي تعكسه لعينك فعلاً */
const MIR_F = /* glsl */`
uniform sampler2D uRr; uniform vec3 uSeat; uniform vec2 uRt; uniform float uRon; varying vec2 vUv, vLm; varying vec3 vW, vN, vL; varying float vM;
void main(){
  float sd = abs(vW.x) < .3 ? 0. : sign(vW.x); vec3 c = sd == 0. ? vec3(0., 1.253, 2.1) : vec3(sd * .872, .945, 2.097), b = normalize(vec3(sd * .07, sd == 0. ? -.02 : -.045, 1.));
  vec3 v = normalize(vW - cameraPosition), n = normalize(normalize(uSeat - c) + b), r = reflect(v, n); r = normalize(b + (r - b) * (sd == 0. ? 1.35 : 1.6));
  vec2 q = .5 + .5 * vec2(-r.x, r.y) / max(r.z, .2) / uRt; vec3 k = mix(vec3(.42, .46, .5), texture2D(uRr, clamp(q, .004, .996)).rgb, uRon);
  vec2 e = sd == 0. ? abs(vW.xy - c.xy) / vec2(.093, .021) : vec2(length(vW.xy - c.xy) / .057); float rim = smoothstep(.9, 1., max(e.x, e.y));
  gl_FragColor = vec4(k * (.9 - .45 * rim), 1.); }`;
const put = (s) => s.replace('RF_GLSL', RF).replace('BX', 'bend(2.6 - vW.z)').replace('BEND_FN', BEND).replace('SKY_GLSL', SKY_GLSL).replace('WAVE_GLSL', WAVE_GLSL.replace('uniform vec2 uFA, uFB; uniform float uKA, uKB, uChop;', 'uniform vec2 uFA, uFB;')).replace('SHORE_GLSL', SHORE_GLSL.replace(', uTime', '').replace(' uniform vec3 uShal;', '')).replaceAll('TONE', TONE);

/* الأماكن اللي يعرف هذا الملف يرسمها. كل مكان: ملف الشبكات، مناطقه، مستوى البحر، وبداية أسماء خرائط ضوئه */
const SOL_B = /*SOLB*/[[-7.89,-5.91,2.2,4.6],[1.54,3.86,1.03,2.05],[2.04,4.36,2.93,3.95],[0.5,5.9,8.35,9.5],[2.08,3.32,-1.22,0.02],[7.25,7.95,-2.7,-0.75],[8.75,9.5,-2.5,-0.5]]/*END*/;
/* كراسي الشمس (ينسدح عليها): [x, z, ry, ارتفاع الفرشة، جهة الوقوف، نص المسند (قدّام/ورا) وارتفاعه]. ترجع مكان الحوض والاتجاه ومكان الوقوف جنبها وعين المنسدح */
export const LIE_T = 0.62, LIE_V = 0.24;
export const lieAt = (S, i) => { const q = S && S.lie && S.lie[i]; if (!q) return null; const s = Math.sin(q[2]), c = Math.cos(q[2]), P = (u, v) => [q[0] + u * c + v * s, q[1] - u * s + v * c], a = P(0, LIE_V), f = P(q[4], -0.1), e = P(0, 0.72), b = P(0, q[5]); return { bx: b[0], by: q[6], bz: b[1], x: a[0], z: a[1], yaw: PI + q[2], fx: f[0], fz: f[1], pad: q[3], ex: e[0], ez: e[1], ey: q[3] + 0.56, cx: q[0], cz: q[1] }; };
export const SITES = {
  villa: { bin: 'villa.bin', pre: '', props: 'props', level: -10.5, zone: (x, z) => zoneOf(x, z), vz: (m) => (m.c[2] > -6 && m.n === 'leaf' ? 'G' : 'T'), lie: [[-5.6, -8.55, 0, 0.365, 0.74, 0.6, 0.5], [-3.4, -8.55, 0, 0.365, -0.74, 0.6, 0.5]], fire: true, fl: 0, fr: [[8.5, 0.75, 1.1], [8.5, 0.6, -13]], spots: SPOTS },
  beach: { bin: 'beach.bin', pre: 'beach-', props: 'props_beach', level: -0.25, shore: { z: -7, slope: 0.09 }, zone: () => 'T', vz: () => 'T', exp: { day: 0.86, sunset: 0.72, night: 1 }, fire: true, fl: [[2.7, 0.06, -0.6, 0.17, 7, 0.42, 0.82]], warm: [[-6.5, 2.3, 2.3, 1.15]], fr: [[2.7, 0.55, -0.6], [0, -60, 0]],
    lie: [[7.6, -1.7, -0.12, 0.44, -0.74, 0.62, 0.6], [9.1, -1.5, -0.2, 0.44, 0.74, 0.62, 0.6]], solid: SOL_B, bounds: [-27, 27, -12, 16], deck: [[-8.6, -5.2, 1.8, 4.8, 0.06], [-1.35, 1.15, 0.1, 2.1, 0.014]],
    spots: { tv: { id: 'btv', x: 3.2, z: 8.8, r: PI }, sofas: [{ id: 'bs1', x: 2.7, z: 1.55, r: PI }, { id: 'bs2', x: 3.2, z: 3.45, r: 0 }], bed: { id: 'bbed', x: -6.9, z: 3.32, r: PI }, start: { x: -0.9, z: -0.9, yaw: PI } } },
  /* سيارة مكشوفة على طريق ساحلي: السيارة ثابتة، وبلاطات الطريق (١٤٤ م) والبحر يمشون. الشمس فوق البحر يمين */
  drive: { bin: 'drive.bin', pre: 'drive-', props: 'props', level: -9.5, zone: () => 'T', vz: (m) => (m.z === 'W' ? 'R' : 'T'), az: { day: 62, sunset: 56, night: 60 }, exp: { day: 0.84, sunset: 0.8, night: 1.25 }, fire: false, fr: [[0, -60, 0], [0, -60, 0]], solid: [], bounds: [-0.6, 0.6, 2, 3.2],
    road: { size: CAR_K, len: 144, from: -3, to: 1, k0: 0.0014, k1: 0.0007, wave: 0.01496, lamps: [-48, 0, 48], far: ['rocks', 'flower', 'bark', 'dark'], wheels: [[-0.72, -1], [0.72, 1]], wz: [-1.35, 1.3] }, spots: { sofas: [], start: { x: -0.4 * CAR_K, z: 2.73, yaw: PI } } },
  /* ⛵ سفينة شراعية وسط البحر: المقدمة جهة الغروب (-z)، وأرضية وسطها الصفر. ship.map = ارتفاع السطح بكل شبر تقدر توقف عليه */
  ship: { bin: 'ship.bin', toe: 1.3, pre: 'ship-', props: 'props_ship', level: -2.5, zone: () => 'T', vz: () => 'T', exp: { day: 0.86, sunset: 0.72, night: 1 }, fire: false, fr: [[0, -60, 0], [0, -60, 0]], solid: [], bounds: [-4.6, 4.6, -15, 18], ship: { map: 'ship-map.bin', keel: -2.5 }, spots: { sofas: [], start: { x: -1.8, z: 3.9, yaw: PI } } },
  hub: { bin: 'hub.bin', pre: 'hub-', props: 'props_hub', level: -2.2, zone: () => 'T', vz: () => 'T', fire: false, still: 1, fr: [[0, -60, 0], [0, -60, 0]] },
};
/* حدود كل مكان لمسبار الانعكاس */
const ZBS = { villa: { G: [[-1, 1.6, 0], [-9, 0, -6.2], [9, 4.3, 8]], B: [[12.6, 1.5, -2.4], [9.3, 0, -6.1], [16.3, 3.1, 1.6]], T: [[3, 1.9, -10], [-60, -10, -900], [60, 90, 40]] }, hub: { T: [[0, 1.6, 0], [-60, -2.4, -60], [60, 90, 60]] }, beach: { T: [[0, 1.6, 0], [-300, -0.5, -900], [300, 300, 200]] }, ship: { G: [[1.6, 3.6, 4], [-300, -2.8, -900], [300, 300, 900]], T: [[1.6, 3.6, 4], [-300, -2.8, -900], [300, 300, 900]] }, drive: { T: [[0, 0.95, 2.6], [-60, -9.5, -900], [900, 300, 600]], R: [[0, 0.95, 2.6], [-60, -9.5, -900], [900, 300, 600]] } };
export const SOLID = /*SOLID*/[[8.98,9.32,-6.3,-4.87],[8.98,9.32,-3.43,8.3],[-9.5,-9.0,-6.3,8.3],[-9.0,9.0,8.0,8.5],[8.35,9.0,-0.95,3.15],[-9,-2.25,-6.1,-5.9],[2.25,9,-6.1,-5.9],[-9.0,-8.6,-5.55,-2.15],[-9.0,-8.5,-2.05,3.45],[-2.02,-0.98,-0.5,1.9],[-5.55,-3.15,3.43,4.5],[-4.95,-3.75,0.35,1.55],[4.58,6.02,-0.76,0.56],[4.58,6.02,1.64,2.96],[5.13,5.57,0.92,1.28],[5.19,6.61,-5.05,-3.55],[5.2,5.8,-5.5,-4.9],[6.71,7.09,-5.09,-4.71],[-8.55,-7.7,3.8,4.7],[7.5,8.4,3.3,4.2],[2.85,3.55,-5.7,-5.0],[-0.92,-0.48,2.13,2.57],[-6.9,-4.3,5.45,7.35],[2.45,9,7.3,8],[8.35,9,4.85,8],[3.4,7.4,4.1,5.85],[9.3,16.3,1.55,2.0],[16.28,16.7,-6.3,1.6],[9.3,11.6,-6.1,-5.9],[13.9,16.3,-6.1,-5.9],[12.05,13.95,-0.8,1.6],[11.25,11.85,1.05,1.6],[14.15,14.75,1.05,1.6],[14.68,15.92,-5.14,-3.86],[9.5,10.4,0.5,1.5],[15.76,16.28,-2.82,-0.38],[-11.05,0.65,-15.55,-10.3],[-13.0,-11.85,-16.0,-6],[16.85,18.0,-16.0,-6],[-12.0,17.0,-17.0,-15.85],[7.4,9.8,-11.2,-10.1],[5.45,6.5,-14.1,-11.7],[7.85,9.15,-13.64,-12.36],[-6.02,-5.18,-9.55,-7.55],[-3.82,-2.98,-9.55,-7.55],[-11.7,-10.9,-7.3,-6.5],[15.9,16.7,-7.3,-6.5],[1.2,2.0,-15.6,-14.8],[15.8,16.6,-15.6,-14.8]]/*END*/;
const _wd = new V3(), _wb = new Array(9).fill(0);
export const BOUNDS = [-11.7, 16.7, -15.7, 7.75];
/* دائرة (الشخص) ما تدخل أي جدار أو قطعة. الشاطئ: لين ما الماي يوصل الكاحل */
export function push(p, r = 0.24, Q = null) {
  const B = Q ? Q.bounds : BOUNDS, L = Q ? Q.solid : SOLID;
  p.x = Math.max(B[0], Math.min(B[1], p.x)); p.z = Math.max(B[2], Math.min(B[3], p.z)); if (Q && Q.shore) p.z = Math.max(p.z, shoreZ(p.x, 0.02, Q));
  for (let k = 0; k < 3; k++) { let hit = false; for (const s of L) { const a = s[0] - r, b = s[1] + r, c = s[2] - r, d = s[3] + r; if (p.x <= a || p.x >= b || p.z <= c || p.z >= d) continue; const l = p.x - a, q = b - p.x, n = p.z - c, f = d - p.z, m = Math.min(l, q, n, f); hit = true; if (m === l) p.x = a; else if (m === q) p.x = b; else if (m === n) p.z = c; else p.z = d; } if (!hit) break; }
  return p;
}
/* وين على الساحل يكون الماي بهذا العمق (ساكن)، وارتفاع الرمل تحت رجلك (٠ بمكان المشي وينزل للبحر) */
const shoreZ = (x, dep, Q) => Q.shore.z + shoreWob(x) - dep / Q.shore.slope;
export function ground(x, z, Q) { if (!Q || !Q.shore) return 0; for (const d of Q.deck || []) if (x > d[0] && x < d[1] && z > d[2] && z < d[3]) return d[4]; const b = Q.level - (Q.shore.z + shoreWob(x) - z) * Q.shore.slope, h = Math.max(0, 1 - Math.abs(b) / 0.1); return Math.min(0, b) - h * h * 0.025; }
/* كم الماي فوق رجلك الحين (للصوت والرذاذ) */
export const waterAt = (x, z, t, Q) => (Q && Q.shore ? (Q.shore.z + shoreWob(x) - z) * Q.shore.slope + swashAt(x, t) : -1);
/* الطريق بين نقطتين: نقاط مرور بسيطة عند الأبواب */
export const zoneOf = (x, z) => (x > 9.15 && z > -6 ? 'B' : z < -6 ? 'T' : 'G');

/* سطح السفينة: خريطة ارتفاع (١٠ سم). الصفر = ما تقدر توقف هنا (حاجز، صاري، برّا) */
export class Deck {
  static async load(u) { const r = await fetch(u); if (!r.ok) throw new Error('deck'); return new Deck(await r.arrayBuffer()); }
  constructor(b) { const d = new DataView(b); this.nx = d.getUint16(0, true); this.nz = d.getUint16(2, true); this.s = d.getFloat32(4, true); this.x0 = d.getFloat32(8, true); this.z0 = d.getFloat32(12, true); this.k = d.getFloat32(16, true); this.a = new Uint8Array(b, 20); }
  raw(i, j) { return i < 0 || j < 0 || i >= this.nx || j >= this.nz ? 0 : this.a[j * this.nx + i]; }
  has(x, z) { return this.raw(Math.floor((x - this.x0) / this.s), Math.floor((z - this.z0) / this.s)) > 0; }
  /* ارتفاع ناعم بين أربع خانات (خانة بعيدة بالارتفاع = حافة، ما ندخلها بالحساب) */
  at(x, z) { const u = (x - this.x0) / this.s - 0.5, v = (z - this.z0) / this.s - 0.5, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, c = this.raw(Math.floor(u + 0.5), Math.floor(v + 0.5)), m = 0.55 / this.k; let h = 0, w = 0; for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) { const r = this.raw(i + a, j + b); if (!r || (c && Math.abs(r - c) > m)) continue; const q = (a ? f : 1 - f) * (b ? g : 1 - g) + 1e-4; h += r * q; w += q; } return w ? (h / w - 1) * this.k : null; }
  /* نمشي من p0 إلى p: لو الطريق مسدود نزحلق على طول الحاجز */
  slide(p0, p) { const ok = (x, z) => { const h = this.at(x, z); return this.has(x, z) && Math.abs(h - (this.at(p0.x, p0.z) ?? h)) < 0.6; }; if (ok(p.x, p.z)) return p; if (ok(p.x, p0.z)) p.z = p0.z; else if (ok(p0.x, p.z)) p.x = p0.x; else { p.x = p0.x; p.z = p0.z; } return p; }
  /* وين يلمس الشعاع السطح (للمس والنظر) */
  hit(o, d, max = 30) { for (let t = 0.6; t < max; t += 0.12) { const x = o.x + d.x * t, z = o.z + d.z * t; if (!this.has(x, z)) continue; const y = this.at(x, z); if (o.y + d.y * t <= y + 0.05) return o.y + d.y * (t - 0.12) < y - 0.6 ? null : { x, y, z }; } return null; }
  /* الأشرعة بمكعبات ٤٠ سم: نعرف أي جهة من السماء مغطّاة */
  cloth(o) {
    const P = o.geometry.attributes.position, I = o.geometry.index.array, G = (this.g = this.g || new Uint8Array(32 * 64 * 96)), m = o.matrix.elements, k = m[0], q = [0, 0, 0, 0, 0, 0, 0, 0, 0], W = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0.5, 0.5, 0, 0.5, 0, 0.5, 0, 0.5, 0.5, 0.34, 0.33, 0.33];
    for (let t = 0; t < I.length; t += 3) { for (let v = 0; v < 3; v++) { const i = I[t + v]; q[v * 3] = P.getX(i) * k + m[12]; q[v * 3 + 1] = P.getY(i) * k + m[13]; q[v * 3 + 2] = P.getZ(i) * k + m[14]; } for (let w = 0; w < 21; w += 3) { const c = this.cell(q[0] * W[w] + q[3] * W[w + 1] + q[6] * W[w + 2], q[1] * W[w] + q[4] * W[w + 1] + q[7] * W[w + 2], q[2] * W[w] + q[5] * W[w + 1] + q[8] * W[w + 2]); if (c >= 0) G[c] = 1; } }
  }
  cell(x, y, z) { const i = Math.floor(x / 0.4) + 16, j = Math.floor(y / 0.4), k = Math.floor(z / 0.4) + 48; return i < 0 || j < 0 || k < 0 || i > 31 || j > 63 || k > 95 ? -1 : (j * 96 + k) * 32 + i; }
  open(o, d) { if (!this.g) return true; for (let t = 0.8; t < 34; t += 0.3) { const c = this.cell(o.x + d.x * t, o.y + d.y * t, o.z + d.z * t); if (c >= 0 && this.g[c]) return false; } return true; }
}

const TL = new THREE.TextureLoader();
const tex = (f, srgb, rep, aniso = 4) => new Promise((ok, no) => TL.load(url(f), (t) => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; ok(t); }, undefined, () => no(new Error('villa ' + f))));

export class Villa {
  /* o: { onProgress(0..1), site: 'villa' | 'hub', special(m) خامة لقطعة خاصة } */
  constructor(o = {}) {
    this.key = SITES[o.site] ? o.site : 'villa'; const Q = (this.site = SITES[this.key]);
    this.group = new THREE.Group(); this.o = o; this.k = null; this.t = 0; this.tx = {}; this.own = []; this.S = {}; this.flick = 1;
    const sky = this.sky = skyUniforms(); this.sea = new Sea({ sky, level: Q.level, order: 30, shore: Q.shore, ship: !!Q.ship }); this.dome = skyDome(sky); this.group.add(this.sea.mesh, this.dome); if (Q.ship) { this.hull = new THREE.Group(); this.hull.matrixAutoUpdate = false; this.hull.name = 'ship'; this.out = new THREE.Group(); this.out.matrixAutoUpdate = false; this.out.add(this.dome); this.group.add(this.hull, this.out); this.sway = { k: 1, a: 1, out: 0, h: 0, p: 0, r: 0 }; this.v = 3; }
    const u = (v) => ({ value: v }), C = this.C = { uExpo: u(1), uSat: u(1), uToe: u(this.site.toe || 0), uDim: u(1), uTime: u(0), uS: u(new V3(1, 0, 0)), uKey: u(new V3(0, 0.5, -0.8)), uTv: u(new V3(0, -50, 0)), uTvN: u(new V3(1, 0, 0)), uTvC: u(new THREE.Color(0, 0, 0)), uFr: u(Q.fr.map((a) => new V3(...a))), uFrI: u(new THREE.Vector2()), uFrC: u(new THREE.Color(1, 0.42, 0.13)) };
    Object.assign(C, { uB: u([0, 1, 2, 3, 4, 5].map(() => new V3())), uBL: u(new V3()), uHl: u(0), uSz: u(0), uBd: u(new THREE.Vector4(0, 0, 0.01, 0)) }); this.s = 0; this.v = 0; this.Z = {}; for (const [k, b] of Object.entries(ZBS[this.key])) this.Z[k] = { uRf: u(null), uLm: u(null), uRfC: u(new V3(...b[0])), uRfA: u(new V3(...b[1])), uRfB: u(new V3(...b[2])) };
    this.lamp = { glow: new THREE.MeshBasicMaterial({ color: 0xffffff }), led: new THREE.MeshBasicMaterial({ color: 0xffffff }) }; if (Q.road) for (const k of ['hlamp', 'tlamp', 'dial']) this.lamp[k] = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this._c = C;
  }
  async load(time, live) {
    const [buf] = await Promise.all([fetch(url(this.site.bin)).then((r) => { if (!r.ok) throw new Error('villa ' + r.status); return r.arrayBuffer(); }), MeshoptDecoder.ready]); if (this.dead) return this;
    const dv = new DataView(buf), hl = dv.getUint32(4, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, hl))), base = 8 + hl; this.prog(0.25);
    if (this.site.road) { const t = await tex('m-dial-d.webp', true, false, 8); this.lamp.dial.map = t; this.own.push(t); }
    const mats = [...new Set(J.meshes.filter((m) => m.z !== 'X').map((m) => tn(m.n)).filter((n) => !FLAT[n]))]; let n = 0;
    await Promise.all(mats.map(async (k) => { const an = SIZE[k] ? 8 : 4, f = k === 'props' ? this.site.props : k, [d, r] = await Promise.all([tex('m-' + f + '-d.webp', true, k !== 'props', an), tex('m-' + f + '-n.webp', false, k !== 'props', an)]); this.tx[k] = [d, r]; this.own.push(d, r); this.prog(0.25 + 0.4 * (++n / mats.length)); }));
    if (this.dead) return this;
    for (const m of J.meshes) { const o = this.mesh(m, buf, base); if (this.site.road && (m.z === 'R' || m.z === 'W' || m.n === 'rlamp')) this.tile(o, m); else if (m.n === 'wheel') this.wheel(o, m); else if (this.site.road && (m.z === 'T' || m.z === 'X')) this.body().add(o); else (this.hull || this.group).add(o); await 0; }
    if (this.site.ship) { this.deck = await Deck.load(url(this.site.ship.map)); for (const o of this.hull.children) if (o.name.endsWith('_ssail')) this.deck.cloth(o); }
    if (this.site.road) this.shadowPlane();
    if (this.site.fire) this.flames(); if (this.key === 'villa') this.sill();
    /* لو وقت ما انحمل (نت ضعيف)، نفتح أقرب وقت جاهز بدل ما يعلّق المكان */
    /* السماء الحية أول (live: {R, mode, lat, lon, cov})، وإذا الجهاز أو النت ما ساعد نرجع للأوقات الجاهزة */
    if (live) { try { if (await this.goLive(live.R, live)) { this.ready = true; this.prog(1); return this; } } catch (e) { this.noLive = true; } if (this.dead) return this; }
    const want = ST[time] ? time : timeNow(); let err = null, ok = false; for (const k of [want, ...['sunset', 'night', 'day'].filter((x) => x !== want)]) { try { await this.set(k); ok = true; break; } catch (e) { err = e; } } if (!ok) throw err; this.ready = true; this.prog(1); return this;
  }
  prog(v) { if (this.o.onProgress) this.o.onProgress(v); }
  mesh(m, buf, base) {
    const vb = new Uint8Array(m.vc * m.st); MeshoptDecoder.decodeVertexBuffer(vb, m.vc, m.st, new Uint8Array(buf, base + m.v[0], m.v[1])); const ib = new Uint8Array(m.ic * m.is); MeshoptDecoder.decodeIndexBuffer(ib, m.ic, m.is, new Uint8Array(buf, base + m.i[0], m.i[1]));
    if (this.site.road && m.z !== 'R' && m.z !== 'W' && m.z !== 'V') this.nearWheel(vb, m);
    const g = new THREE.BufferGeometry(), u16 = new THREE.InterleavedBuffer(new Uint16Array(vb.buffer), m.st / 2), i8 = new THREE.InterleavedBuffer(new Int8Array(vb.buffer), m.st), A = THREE.InterleavedBufferAttribute;
    g.setAttribute('position', new A(u16, 3, 0, true)); g.setAttribute('aux', new A(u16, 1, 3, true)); g.setAttribute('normal', new A(i8, 3, 8, true)); g.setAttribute('uv', new A(u16, 2, 6, true)); g.setAttribute('lmuv', new A(u16, 2, 8, true));
    if (m.st === 32) { m.vl = this._vl = (this._vl || 0) + 1; const u8 = new THREE.InterleavedBuffer(vb, 32); for (let k = 0; k < 3; k++) g.setAttribute('vl' + k, new A(u8, 3, 20 + k * 4, true)); }
    g.setIndex(new THREE.BufferAttribute(m.is === 4 ? new Uint32Array(ib.buffer) : new Uint16Array(ib.buffer), 1));
    g.boundingSphere = new THREE.Sphere(new V3((m.c[0] - m.lo[0]) / m.ext, (m.c[1] - m.lo[1]) / m.ext, (m.c[2] - m.lo[2]) / m.ext), m.r / m.ext);
    const o = new THREE.Mesh(g, m.z === 'X' ? this.special(m) : this.mat(m)); o.position.set(m.lo[0], m.lo[1], m.lo[2]); o.scale.setScalar(m.ext); o.updateMatrix(); o.matrixAutoUpdate = false; o.name = m.z + '_' + m.n; o.userData.villa = 1; if (m.vl) o.userData.vl = m.vl - 1;
    if (m.n === 'glass') o.renderOrder = 60; else if (m.n === 'water') o.renderOrder = 55; else if (m.n === 'sheer') o.renderOrder = 58; else if (m.z === 'R') o.renderOrder = 6; else if (m.z === 'G' || m.z === 'B') o.renderOrder = m.n === 'floor' || m.n === 'ceil' || m.n === 'wall' ? 2 : 1; else o.renderOrder = 5;
    return o;
  }
  /* الدركسون ووسطه بس: نقاطه بأسطوانة حول محوره، نقدّمها صوب السايق */
  nearWheel(vb, m) {
    const Q = WHEEL, p = new Uint16Array(vb.buffer), st = m.st / 2, k = m.ext / 65535, al = Math.hypot(Q.a[1], Q.a[2]), ay = Q.a[1] / al, az = Q.a[2] / al;
    for (let i = 0; i < m.vc; i++) {
      const x = m.lo[0] + p[i * st] * k - Q.c[0], y = m.lo[1] + p[i * st + 1] * k - Q.c[1], z = m.lo[2] + p[i * st + 2] * k - Q.c[2], t = y * ay + z * az; if (t < -0.0515 || t > 0.03 || x * x + y * y + z * z - t * t > 0.0392) continue;
      p[i * st + 1] = Math.min(65535, p[i * st + 1] + (ay * Q.d) / k); p[i * st + 2] = Math.min(65535, p[i * st + 2] + (az * Q.d) / k);
    }
  }
  mat(m) {
    if (m.n === 'mirror') { const M = (this.mir = new THREE.ShaderMaterial({ uniforms: { uRr: { value: null }, uSeat: { value: new V3(-0.4, 1.2, 2.87) }, uRt: { value: new THREE.Vector2(0.5, 0.2) }, uRon: { value: 0 }, uUv: { value: new THREE.Vector4(0, 0, 1, 1) }, uS: this.C.uS, uTime: this.C.uTime }, vertexShader: VS, fragmentShader: MIR_F, fog: false })); return M; }
    const u = (v) => ({ value: v }), zl = m.z === 'V' ? this.site.vz(m) : m.z, tx = this.tx[tn(m.z === 'V' && this.site.road ? 'grass' : m.n)] /* جبال بعيدة: خامة وحدة، وإلا يبان مربع صخر لحاله */, F = FLAT[m.n] || [1, 1, 1, 0.7], d = {};
    if (tx) d.MAP = 1; if (m.z === 'V') d.VLIT = 1; if (m.n === 'ssail') d.SAIL = 1; if (m.n === 'frond' || m.n === 'reed') d.WIND = m.n === 'reed' ? '.12' : '.085'; if (m.n === 'frond' || m.n === 'leaf' || m.n === 'reed') d.SSS = 1; if (m.n === 'sheer') d.SHEER = 1; if (m.n === 'pool') d.CAUST = 1; if (m.n === 'grass') d.GRASS = 1; if ((m.n === 'sand' || m.n === 'dune') && this.site.shore) { d.SAND = 1; } if (this.site.shore && (m.n === 'cliff' || m.n === 'grass' || m.n === 'dune')) d.HAZE = 1;
    const rd = m.z === 'R' || m.z === 'W'; if (rd) { d.BEND = 1; d.HL = 1; } if (m.n === 'asphalt') d.ROAD = 1; if (this.site.road && m.z !== 'T' && m.z !== 'X') d.HAZE = 1; if (m.z === 'W') d.VLIT = 1; if (m.n === 'needle' || m.n === 'bush' || m.n === 'flower') { d.WIND = '.02'; d.SSS = 1; } d.CLEAR = m.n === 'paint' ? '.7' : m.n === 'chrome' ? '.35' : '0.'; if (m.n === 'wheel') d.WHEEL = d.AMB = 1;
    const U = { ...this.C, ...this.Z[zl], uMap: u(tx ? tx[0] : null), uNrm: u(tx ? tx[1] : null), uFlat: u(new THREE.Vector4(...F)), uUv: u(new THREE.Vector4(...m.u)), uNk: u(m.n === 'props' ? 0.9 : 0.8), uSpec: u(m.n === 'velvet' || m.n === 'linen' || m.n === 'wool' || m.n === 'cotton' || m.n === 'frond' || m.n === 'leaf' ? 0.35 : m.n === 'grass' || m.n === 'bush' || m.n === 'needle' ? 0.15 : m.n === 'asphalt' ? 0.8 : 1) }; if (rd) U.uFrI = u(new THREE.Vector2()); if (m.n === 'paint') this.paintU = U.uFlat;
    if (d.CAUST || d.SAND) for (const k of ['uNA', 'uNB', 'uFA', 'uFB']) U[k] = this.sea.U[k]; if (d.SAND) { U.uShZ = this.sea.U.uShZ; U.uSlope = this.sea.U.uSlope; }
    return new THREE.ShaderMaterial({ uniforms: U, defines: d, vertexShader: VS, fragmentShader: put(FS), side: DOUBLE[m.n] ? THREE.DoubleSide : THREE.FrontSide, transparent: m.n === 'sheer', fog: false });
  }
  special(m) {
    if (m.n === 'wheel') return this.mat(m); if (m.n === 'rlamp') { this.rl = new THREE.ShaderMaterial({ uniforms: { uBd: this.C.uBd, uI: { value: new THREE.Color(1, 1, 1) } }, vertexShader: BEND + 'void main(){ vec4 w = modelMatrix * vec4(position, 1.); w.x -= bend(2.6 - w.z); gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: 'uniform vec3 uI; void main(){ gl_FragColor = vec4(uI, 1.);' + TONE + '}' }); return this.rl; }
    if (this.lamp[m.n]) return this.lamp[m.n]; if (this.o.special) { const q = this.o.special(m); if (q) return q; }
    const U = { uExpo: this.C.uExpo, uDim: this.C.uDim, uUv: { value: new THREE.Vector4(0, 0, 1, 1) }, uS: this.C.uS, uTime: this.C.uTime };
    if (m.n === 'glass') { const zg = this.Z.G || this.Z.T; this.glassU = { ...zg }; for (const k of Object.keys(this.glassU)) this.glassU[k] = { value: zg[k].value }; return new THREE.ShaderMaterial({ uniforms: { ...U, ...this.glassU }, vertexShader: VS, fragmentShader: put(GLASS_F), transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, fog: false }); }
    const s = this.sea.U; return new THREE.ShaderMaterial({ uniforms: { ...U, ...this.sky, uDim: this.C.uDim, uNA: s.uNA, uNB: s.uNB, uFA: s.uFA, uFB: s.uFB, uSun: s.uSun, uSunC: s.uSunC, uTint: (this.tint = { value: new THREE.Color(0.02, 0.12, 0.14) }), uGl: { value: 1 } }, vertexShader: VS, fragmentShader: put(POOL_F), transparent: true, depthWrite: false, side: THREE.DoubleSide /* وجه السطح للتحت بالملف: من غيرها المسبح يبان فاضي */, fog: false });
  }
  /* الطريق: نفس القطع نكررها قدّام وورا (هندسة وحدة بالذاكرة)، وكل فريم نقدّمها */
  tile(o, m) {
    const Q = this.site.road; this.tiles = this.tiles || []; o.geometry.boundingSphere.radius *= 1.02;
    for (let k = Q.from; k <= Q.to; k++) { if ((k < -1 || k > 0) && Q.far.includes(m.n)) continue; const q = k === 0 ? o : new THREE.Mesh(o.geometry, o.material); q.matrixAutoUpdate = false; q.matrix.copy(o.matrix); q.renderOrder = o.renderOrder; q.name = o.name; q.userData.villa = 1; q.boundingSphere = o.geometry.boundingSphere.clone(); this.tiles.push({ o: q, k, z: m.lo[2], c: m.c[2], e: m.ext, x: o.geometry.boundingSphere.center.x, hz: 0 }); this.group.add(q); }
  }
  /* السيارة كلها بمجموعة وحدة، ومكبّرة شوي حول نصّها: مقصورة تكفي شخصين حقيقيين طوال (المقاعد وأرضيتها والدركسون كلها بنفس النسبة) */
  body() { if (!this.carG) { const k = this.site.road.size, g = (this.carG = new THREE.Group()); g.scale.setScalar(k); g.position.z = 2.6 * (1 - k); g.name = 'car'; this.group.add(g); } return this.carG; }
  /* أربع كفرات من موديل واحد، تدور مع السرعة */
  wheel(o, m) {
    const Q = this.site.road; this.wheels = []; const g = o.geometry, px = -0.72, py = 0.33, pz = 2.6 - 1.35; o.matrix.identity();
    for (const [x, sd] of Q.wheels) for (const z of Q.wz) { const a = new THREE.Group(), b = new THREE.Mesh(g, o.material); b.scale.setScalar(m.ext); b.position.set(m.lo[0] - px, m.lo[1] - py, m.lo[2] - pz); b.renderOrder = 5; const r = new THREE.Group(); r.add(b); a.position.set(x, py, 2.6 + z); if (sd > 0) a.rotation.y = PI; a.add(r); a.name = 'wheel'; r.userData.sd = sd; this.wheels.push(r); this.body().add(a); }
  }
  /* ظل السيارة على الأسفلت: محسوب بنفس الضوء، ونضربه بلون الطريق */
  shadowPlane() {
    const g = new THREE.PlaneGeometry(7.5, 8.4); g.rotateX(-PI / 2); this.shU = { value: null };
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uT: this.shU }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform sampler2D uT; varying vec2 vU; void main(){ vec2 e = smoothstep(vec2(0.), vec2(.07), vU) * (1. - smoothstep(vec2(.93), vec2(1.), vU)); gl_FragColor = vec4(vec3(mix(1., texture2D(uT, vU).g, e.x * e.y)), 1.); }', transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, fog: false }));
    m.position.set(-1.75, 0.012, 3.6); m.renderOrder = 7; m.updateMatrix(); m.matrixAutoUpdate = false; m.name = 'carShadow'; this.body().add(m); this.own.push(g, m.material);
  }
  paint(i) { const p = PAINTS[i] || PAINTS[0]; if (this.paintU) this.paintU.value.set(p.c[0], p.c[1], p.c[2], i === 5 ? 0.12 : 0.07); }
  /* المشي: v م/ث. كم لفّة الطريق عند السيارة (لميلان الدركسون والرأس) */
  drive(dt) {
    const Q = this.site.road, s0 = this.s; this.s += this.v * dt; const s = this.s, L = Q.len, f = s % L, w = Q.wave, B = this.C.uBd.value; B.set(Q.k0, Q.k1, w, (w * s) % (2 * PI)); this.C.uSz.value = s % 9; this.sea.U.uOrg.value.y = -(s % 46080); this.curve = Q.k0 + Q.k1 * Math.sin(B.w);
    const off = (d) => B.x * 0.5 * d * d + (B.y / w) * (d * Math.cos(B.w) - (Math.sin(B.w + w * d) - Math.sin(B.w)) / w); let best = 1e9;
    for (const t of this.tiles) { const z = f + t.k * L; t.o.matrix.elements[14] = t.z + z; t.o.matrixWorldNeedsUpdate = true; const d = 2.6 - (t.c + z), o = off(d), e = Math.max(Math.abs(off(d + 72) - o), Math.abs(off(d - 72) - o)); t.o.boundingSphere.center.x = t.x - o / t.e; t.o.boundingSphere.radius = t.o.geometry.boundingSphere.radius + e / t.e; }
    const R0 = 0.33 * Q.size; for (const r of this.wheels) r.rotation.x = r.userData.sd > 0 ? (s / R0) % (2 * PI) : -(s / R0) % (2 * PI);
    /* عمود النور اللي نمر تحته الحين */
    let lz = 0; for (let k = -1; k <= 1; k++) for (const a of Q.lamps) { const z = a + f + k * L, d = Math.abs(z - 2.6); if (d < best) { best = d; lz = z; } } const on = this.nf(); this.C.uFr.value[0].set(-4.5 - off(2.6 - lz), 6.5, lz); this.C.uFrC.value.setRGB(1, 0.72, 0.44); this.lampZ = lz; this.lampD = best; this.lampOn = on; this.pass = s !== s0 && best < 2.5;
  }
  /* ⛵ تمايل السفينة: ترتفع وتنزل وتميل على مهل. اللي على السطح: السفينة ثابتة تحته والبحر هو اللي يتحرك (ما يدوّخ). اللي يطالعها من برّا: السفينة تتحرك */
  rock(dt, cam) {
    const S = this.sway, t = this.t, e = 1 - Math.exp(-0.8 * dt), U = this.sea.U; S.a += (S.k - S.a) * e; this.s += this.v * dt; U.uOrg.value.y = -(this.s % 46080); U.uSail.value = Math.min(1, this.v / 5); const a = S.a;
    S.h = a * (0.17 * Math.sin(t * 0.61) + 0.08 * Math.sin(t * 0.97 + 1.3)); S.p = a * (0.0115 * Math.sin(t * 0.52 + 0.8) + 0.005 * Math.sin(t * 0.83)); S.r = a * (0.019 * Math.sin(t * 0.43) + 0.009 * Math.sin(t * 0.71 + 2.1));
    const M = this._M || (this._M = new THREE.Matrix4()), I = this._I || (this._I = new THREE.Matrix4()), E = this._e || (this._e = new THREE.Euler()), k = this.site.ship.keel;
    M.makeRotationFromEuler(E.set(S.p, 0, S.r)); /* نلف حول خط الماء */
    M.elements[12] = -M.elements[4] * k; M.elements[13] = k - M.elements[5] * k + S.h; M.elements[14] = -M.elements[6] * k; I.copy(M).invert();
    const o = S.out, H = this.hull, O = this.out; if (o) { H.matrix.copy(M); U.uTl.value.identity(); U.uTi.value.identity(); O.matrix.identity(); } else { H.matrix.identity(); U.uTl.value.copy(I); U.uTi.value.copy(M); O.matrix.extractRotation(I); } H.matrixWorldNeedsUpdate = O.matrixWorldNeedsUpdate = true;
  }
  /* عتبة خشب عند باب غرفة النوم: تسد الفراغ بين بلاط الصالة وخشب الغرفة */
  sill() {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.03, 1.5), new THREE.ShaderMaterial({ uniforms: { uExpo: this.C.uExpo, uDim: this.C.uDim, uC: (this.slC = { value: new V3() }) }, vertexShader: 'varying vec3 vN; void main(){ vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform float uExpo, uDim; uniform vec3 uC; varying vec3 vN; void main(){ gl_FragColor = vec4(uC * (.55 + .45 * abs(normalize(vN).y)) * uDim * uExpo, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
    m.position.set(9.15, 0, -4.15); m.updateMatrix(); m.matrixAutoUpdate = false; m.userData.villa = 1; this.group.add(m); this.own.push(m.geometry, m.material);
  }
  flames() {
    const mk = (pts, w, h) => { const g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(w, h); b.translate(0, h / 2, 0); g.index = b.index; g.attributes.position = b.attributes.position; g.attributes.uv = b.attributes.uv; g.setAttribute('off', new THREE.InstancedBufferAttribute(new Float32Array(pts.flat()), 4)); g.instanceCount = pts.length; const m = new THREE.Mesh(g, this.flM); m.frustumCulled = false; m.renderOrder = 57; this.group.add(m); return m; };
    this.flM = new THREE.ShaderMaterial({ uniforms: { uTime: this.C.uTime, uI: { value: 1 } }, vertexShader: FLAME_V, fragmentShader: put(FLAME_F), transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, side: THREE.DoubleSide, fog: false });
    if (this.site.fl) { this.fl = this.site.fl.map(([x, y, z, r, n, w, h]) => { const p = []; for (let i = 0; i < n; i++) { const q = i * 2.4; p.push([x + Math.cos(q) * r * (i ? 1 : 0), y, z + Math.sin(q) * r * (i ? 1 : 0), (i * 0.61) % 1]); } if (r > 0.1) this.embers(x, y + 0.07, z, 0.7); return mk(p, w, h); }); return; }
    const a = []; for (let i = 0; i < 9; i++) a.push([8.66 + (i % 2) * 0.1, 0.5, -0.02 + i * 0.28, (i * 0.37) % 1]); const b = []; for (let i = 0; i < 6; i++) { const q = i * 2.4; b.push([8.5 + Math.cos(q) * 0.17 * (i ? 1 : 0), 0.16, -13 + Math.sin(q) * 0.17 * (i ? 1 : 0), (i * 0.61) % 1]); }
    this.fl = [mk(a, 0.42, 0.46), mk(b, 0.56, 0.95)]; this.embers(8.5, 0.2, -13, 0.5);
  }
  /* جمر الموقد: رماد غامق فيه شقوق تتنفّس، بدل رمل مضوي أبيض تحت النار */
  embers(x, y, z, rad) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(rad, 28).rotateX(-PI / 2), (this.emM = this.emM || new THREE.ShaderMaterial({ uniforms: { uTime: this.C.uTime, uDim: this.C.uDim, uF: { value: 1 } }, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      vertexShader: 'varying vec2 vU; void main(){ vU = position.xz * 9.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform float uTime, uDim, uF; varying vec2 vU; vec2 h(vec2 p){ p = fract(p * vec2(.3183, .3678) + .1) * 17.; float q = p.x * p.y * (p.x + p.y); return fract(vec2(q, q * 7.31 + p.x)); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i).x, h(i + vec2(1, 0)).x, f.x), mix(h(i + vec2(0, 1)).x, h(i + vec2(1, 1)).x, f.x), f.y); }
      void main(){ vec2 v = vU * 2.3 + 40. + .7 * vec2(n(vU * 2.), n(vU * 2. + 31.)), g = floor(v), f = fract(v); float a = 9., b = 9., id = 0.; vec2 m = vec2(0); for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 o = vec2(float(i), float(j)), q = h(g + o), d = o + .15 + .7 * q - f; float l = dot(d, d); if (l < a) { b = a; a = l; id = q.x; m = d; } else b = min(b, l); } float e = sqrt(b) - sqrt(a), r = length(vU) / 9. / ${rad.toFixed(3)};
      float t = uTime * .16, pt = smoothstep(.42, .78, n(vU * .8 + vec2(t, -t * .7)) * .65 + n(vU * 1.9 - t) * .45) * (1. - smoothstep(.15, .8, r)), gp = 1. - smoothstep(0., .34, e), top = .5 + .5 * smoothstep(-.35, .35, m.y + m.x * .5), ash = smoothstep(.35, .95, r + .35 * n(vU * 3.) - .2);
      vec3 c = mix(vec3(.022, .019, .018), vec3(.13, .12, .115), clamp(ash + .35 * id * top, 0., 1.)) * (.35 + .65 * (1. - gp)) * (.6 + .6 * top) + vec3(1.5, .25, .022) * uF * pt * (gp * 1.25 + .22 * id) * (.8 + .2 * sin(uTime * (1.3 + id) + id * 20.)); gl_FragColor = vec4(c * uDim, 1. - smoothstep(.84, 1., r)); ${TONE} }` })));
    m.position.set(x, y, z); m.updateMatrix(); m.matrixAutoUpdate = false; m.renderOrder = 20; m.userData.villa = 1; this.group.add(m); this.own.push(m.geometry, m.material);
  }
  /* الوقت: نحمّل خرائط الضوء والسماء لهذا الوقت بس */
  async set(k) {
    if (!ST[k]) k = 'sunset'; if (this.k === k && !this.live) return; const tok = (this._tok = (this._tok || 0) + 1), s = ST[k], old = this.S;
    const Zk = Object.keys(this.Z), pr = this.site.pre, L = await Promise.all(Zk.flatMap((z) => [tex(`${pr}lm-${k}-${z}.webp`, false, false, 4), tex(`${pr}rf-${k}-${this.site.road || this.site.ship ? 'T' : z}.webp`, false, true, 1)]).concat([tex(`sky-${k}.webp`, true, true, 2), fetch(url(pr + 'sh.json')).then((r) => r.json())])); if (this.site.road) { const t = await tex(`${pr}shd-${k}.webp`, false, false, 2); t.userData.sh = 1; L.splice(Zk.length * 2, 0, t); } if (tok !== this._tok || this.dead) { for (const t of L) if (t.isTexture) t.dispose(); return; }
    this.liveOff(); for (const t of Object.values(old)) if (t && t.isTexture) t.dispose(); const S = this.S = { sky: L[L.length - 2] }; Zk.forEach((z, i) => { S['l' + z] = L[i * 2]; S['r' + z] = L[i * 2 + 1]; }); this.SH = L[L.length - 1][k];
    if (this.shU) { const t = L.find((x) => x.isTexture && x.userData.sh); this.shU.value = S.shd = t; } for (const z of Zk) { this.Z[z].uLm.value = S['l' + z]; this.Z[z].uRf.value = S['r' + z]; } if (this.glassU) this._gz = null;
    const az = this.site.az ? this.site.az[k] : s.az, a = (az * PI) / 180, e = (s.el * PI) / 180; this.sun = new V3(Math.cos(a) * Math.cos(e), Math.sin(e), -Math.sin(a) * Math.cos(e)); this.sky.uSky.value = S.sky; this.sky.uMoon.value.set(this.sun.x, this.sun.y, this.sun.z, k === 'night' ? 1 : 0); this.sky.uSkyRot.value = (s.su - az) / 360; this.sea.look({ sun: this.sun.toArray(), ...s.sea });
    this.C.uS.value.set(k === 'day' ? 1 : 0, k === 'sunset' ? 1 : 0, k === 'night' ? 1 : 0); this.C.uKey.value.set(this.sun.x * 0.6, 0.45, -0.8).normalize(); this.C.uExpo.value = s.exp * (this.site.exp ? this.site.exp[k] : 1); this.C.uSat.value = s.sat; if (this.tint) this.tint.value.setRGB(...(k === 'night' ? [0.01, 0.07, 0.09] : k === 'sunset' ? [0.03, 0.12, 0.14] : [0.05, 0.3, 0.34]));
    if (this.slC) this.slC.value.set(...(k === 'day' ? [0.13, 0.08, 0.05] : k === 'sunset' ? [0.1, 0.045, 0.022] : [0.035, 0.017, 0.008]));
    this.k = k; this.st = s; this.update(0, null, 0);
  }
  /* كم دخل الليل (٠ لـ ١)، وكم حنا بالغروب */
  nf() { return this.live ? this.LS.nf : this.k === 'night' ? 1 : 0; }
  sf() { return this.live ? this.LS.sf : this.k === 'sunset' ? 1 : 0; }
  /* 🌌 السماء الحية: شمس وقمر ونجوم حقيقية، وضوء المكان يتغيّر معها. o: { mode, lat, lon, at } */
  async goLive(R, o = {}) {
    const tok = (this._tok = (this._tok || 0) + 1);
    if (!this.H) {
      const [{ Heavens, canLive }, { LiveLight }] = await Promise.all([import('../heavens/heavens.js'), import('./live.js')]); if (!canLive(R)) throw new Error('no-live');
      const H = new Heavens({ sky: this.sky, az: this.key === 'drive' ? 56 : 108, cov: o.cov }), G = new LiveLight(this, R, url); try { await Promise.all([H.load(R), G.load()]); } catch (e) { H.dispose(); G.dispose(); throw e; }
      if (tok !== this._tok || this.dead) { H.dispose(); G.dispose(); return false; } this.H = H; this.G = G;
    }
    this.R = R; if (o.cov != null) this.H.cov = o.cov; this.H.place(o.lat, o.lon).start(o.mode || 'now', o.at); if (o.T) this.H.T = o.T; if (!this.live) { for (const t of Object.values(this.S)) if (t && t.isTexture) t.dispose(); this.S = {}; this.H.attach(); this.G.on(); this.domeM0 = this.dome.material; this.dome.material = this.H.domeM; (this.out || this.group).add(this.H.group); this.live = true; this.LS = { lamp: 1, fire: 0, exp: 1, sat: 1, nf: 0, sf: 0 }; }
    this.st = this.LS; this.H._a = 1e9; this.H._lt = null; this.H.update(0, null, R); this.liveLook(); this.G.all(); this.update(0, null, 0); return true;
  }
  /* السماء باينة من مكان العين p بهذا الاتجاه؟ بالفلة: من زجاج البحر، أو بين عوارض فتحة السقف، وبرّا ما يغطّيها البيت والمظلة */
  open(p, d) {
    if (this.key !== 'villa') return true; if (d.y <= 0) return false; const bed = p.x > 9.1 && p.z > -6.1 && p.z < 1.8, h = bed ? 3.1 : 4.3, x0 = bed ? 9.3 : -9.3, x1 = bed ? 16.4 : 9.3, out = p.z < -6.05 || p.x < -9.1 || p.z > 8.2;
    const t = (h - p.y) / d.y, x = p.x + d.x * t, z = p.z + d.z * t;
    if (!out) { if (t > 0 && z > -7.5) { if (bed || x < -6.9 || x > -1.5 || z < -1.3 || z > 3.1) return false; const a = x + d.x * (0.04 / d.y), b = x + d.x * (0.26 / d.y), lo = Math.min(a, b) - 0.04, hi = Math.max(a, b) + 0.04, k = Math.ceil((lo + 6.68) / 0.4133); return -6.68 + k * 0.4133 > hi; } if (d.z >= 0) return false; const q = (-6 - p.z) / d.z, w = p.x + d.x * q; return w > x0 + 0.5 && w < x1 - 0.5; }
    if (p.z < -6.05) { if (t > 0 && z > -7.5 && x > -9.3 && x < 16.4) return false; if (d.z > 0) { const q = (-7.5 - p.z) / d.z, w = p.x + d.x * q; if (q > 0 && w > -9.3 && w < 16.4 && p.y + d.y * q < 4.6) return false; } } return true;
  }
  cov(v) { if (this.H) { this.H.cov = v; this.H._lt = null; this.H._a = 1e9; } }
  liveOff() { if (!this.live) return; this.live = false; this.dome.material = this.domeM0; this.H.detach(); this.G.dispose(); this.H.dispose(); this.H = this.G = null; this.k = null; }
  /* كل ما تحركت الشمس شوي: لون البحر، اللمبات، والظل */
  liveLook() {
    const H = this.H, L = this.LS, e = H.sunEl, st = (a, b) => { const t = Math.max(0, Math.min(1, (e - a) / (b - a))); return t * t * (3 - 2 * t); }, nf = (L.nf = 1 - st(-6.5, 1.5)), c = H.sunC, sn = Math.max(0, Math.sin((e * PI) / 180)); L.sf = (1 - st(4, 12)) * (1 - nf); const k = e > 9 ? 'day' : e > -4 ? 'sunset' : 'night'; L.lamp = 1.1 + 2.5 * (1 - st(-5, 8)); L.fire = 1 - st(4, 12);
    const E = (i) => c.getComponent(i) * sn + H.skyC.getComponent(i) * 0.85 + H.glowC.getComponent(i) * 0.15, a = E(0), b = E(1), d = E(2), up = e > -0.9, mk = H.moonK, M = H.U.uMoonC.value; this.sun = up || mk < 0.02 ? H.sun : H.moon;
    this.sea.look({ sun: this.sun.toArray(), sunC: up ? [c.x * PI, c.y * PI, c.z * PI] : [M.x * mk, M.y * mk, M.z * mk], deep: [0.005 * a, 0.029 * b, 0.046 * d], scat: [0.01 * a, 0.085 * b, 0.1 * d], haze: [a * 0.75, b * 0.75, d * 0.75], shal: [0.14 * a, 0.34 * b, 0.34 * d], foam: 0.9 });
    const q = this.C.uKey.value; if (up || mk > 0.02) q.set(this.sun.x * 0.6, 0.45, Math.min(-0.3, this.sun.z * 0.9)).normalize(); else q.set(0, 0.5, -0.8).normalize(); this.C.uExpo.value = 1.06 + 0.5 * (1 - st(2, 12)) + 0.7 * nf; L.exp = this.C.uExpo.value; this.C.uSat.value = 1.05; if (this.tint) this.tint.value.setRGB(0.05 * a + 0.008 * nf, 0.27 * b + 0.06 * nf, 0.31 * d + 0.08 * nf); if (this.slC) this.slC.value.set(0.11 * a + 0.03 * nf, 0.065 * b + 0.014 * nf, 0.04 * d + 0.006 * nf);
    this.G.apply(H, 3.3 * (1 - st(-6, 5)) + 0.25); if (k !== this.k) { this.k = k; if (this.shU) { const t0 = (this._sk = k); tex(`${this.site.pre}shd-${k}.webp`, false, false, 2).then((t) => { if (this._sk !== t0 || !this.live || this.dead) { t.dispose(); return; } if (this.S.shd) this.S.shd.dispose(); this.shU.value = this.S.shd = t; }, () => {}); } }
  }
  /* إضاءة الشخصيات من نفس المكان: ٩ أرقام لكل مسبار، ونخلط الأقرب */
  probe(p, out) {
    if (!this.SH) return out; const z = this.site.zone(p.x, p.z), co = out.sh ? out.sh.coefficients : out; let w = 0; for (const c of co) c.set(0, 0, 0);
    for (const q of this.SH) { if (this.site.zone(q[0][0], q[0][2]) !== z) continue; const d = (q[0][0] - p.x) ** 2 + (q[0][2] - p.z) ** 2, a = 1 / (d * d + 0.35); w += a; for (let i = 0; i < 9; i++) { co[i].x += q[i + 1][0] * a; co[i].y += q[i + 1][1] * a; co[i].z += q[i + 1][2] * a; } }
    if (w) { const k = (1 / w) * (1 - 0.7 * (this.ci || 0)); for (const c of co) c.multiplyScalar(k); }
    /* فانوس قريب (سرير العريش): ضوء دافي من جهته، ما يلقطه المسبار لأنه أبعد من متر */
    if (this.site.warm && (this.live ? this.LS.nf > 0.05 : this.k !== 'day')) for (const [x, y, zz, e] of this.site.warm) {
      const dx = x - p.x, dy = y - (p.y || 0) - 0.9, dz = zz - p.z, d = dx * dx + dy * dy + dz * dz, a = (e / (d * 0.5 + 0.55)) * (this.live ? this.LS.nf : this.k === 'night' ? 1 : 0.5) * (1 - 0.7 * (this.ci || 0)); if (a < 0.02) continue;
      THREE.SphericalHarmonics3.getBasisAt(_wd.set(dx, dy, dz).normalize(), _wb); for (let i = 0; i < 9; i++) { const b = _wb[i] * a; co[i].x += b; co[i].y += b * 0.7; co[i].z += b * 0.42; }
    }
    return out;
  }
  /* ضوء الشاشة: لونه يجي من متوسط الصورة */
  screen(pos, nrm, col, k) { this.C.uTv.value.copy(pos); this.C.uTvN.value.copy(nrm); this.C.uTvC.value.copy(col).multiplyScalar(k); }
  update(dt, cam, ci = 0) {
    this.t += dt; this.ci = ci; const t = this.t, C = this.C, s = this.st; if (!s) return; if (this.live) { if (this.H.update(dt, cam, this.R)) this.liveLook(); if (dt > 0) this.G.step(this.H.speed > 2 ? 3 : 1, cam && this.site.zone((cam.position || cam).x, (cam.position || cam).z)); } C.uTime.value = t; C.uDim.value = 1 - 0.72 * ci; this.sky.uDim.value = 1 - 0.5 * ci; this.sea.update(dt, cam || undefined);
    const f = 0.78 + 0.16 * Math.sin(t * 11.3) * Math.sin(t * 7.1) + 0.1 * Math.sin(t * 23.7 + Math.sin(t * 5)); C.uFrI.value.set(0.5 * (f - 0.6) * s.fire, 0.9 * (f - 0.55) * s.fire); if (this.fl) { for (const f of this.fl) f.visible = s.fire > 0; if (this.emM) this.emM.uniforms.uF.value = Math.min(1, s.fire); this.flM.uniforms.uI.value = (1 - 0.4 * ci) * Math.min(1, s.fire * 1.6); }
    if (this.site.ship) this.rock(dt, cam);
    if (this.site.road) { this.drive(dt); const n = this.nf(), q = this.sf() * (1 - n), w = Math.max(n, q); C.uFrI.value.set(24 * n, 0); C.uHl.value = 1.5 * n + 0.35 * q; this.lamp.hlamp.color.setScalar(1 + 8 * n + 4 * q); this.lamp.tlamp.color.setRGB(0.5 + 1.9 * n + 0.9 * q, 0.02, 0.015); this.lamp.dial.color.setRGB(0.9 + 0.6 * n + 0.1 * q, 0.9 + 0.35 * n, 0.9 + 0.1 * n - 0.1 * q); this.rl.uniforms.uI.value.setRGB(0.5 + 6.5 * w, 0.5 + 4.5 * w, 0.5 + 2.5 * w); }
    const l = s.lamp * (1 - 0.8 * ci); this.lamp.glow.color.setRGB(l, l * 0.84, l * 0.62); this.lamp.led.color.setRGB(l * 1.1, l * 0.94, l * 0.72);
    if (cam && this.glassU) { const p = cam.isVector3 ? cam : cam.position, z = this.site.zone(p.x, p.z); if (z !== this._gz && this.Z[z].uRf.value) { this._gz = z; for (const k of ['uRf', 'uRfC', 'uRfA', 'uRfB']) this.glassU[k].value = this.Z[z][k].value; } }
  }
  /* نصوّر اللي ورا السيارة (صورة صغيرة، ٢٠ مرة بالثانية) قبل رسم المشهد. ما تشتغل إذا المرايا مو قدامك */
  rear(R, scene, cam, dt) {
    const M = this.mir; if (!M || !this.st || !cam.isCamera) return; const p = cam.position, U = M.uniforms, near = Math.abs(p.x) < 1.1 && p.z > 1.9 && p.z < 4.2; this._mt = (this._mt || 0) - dt;
    if (near) { const x = p.x < 0 ? -0.4 : 0.4, s = U.uSeat.value, e = 1 - Math.exp(-3 * dt); s.x += (x - s.x) * e; s.y += (p.y - s.y) * e; s.z += (p.z - s.z) * e; }
    if (this._mt > 0 || cam.getWorldDirection(this._md || (this._md = new V3())).z > 0.35) return; this._mt = near ? 0.05 : 0.5;
    if (!this.rrt) {
      const t = (this.rrt = new THREE.WebGLRenderTarget(640, 256, { type: THREE.UnsignedByteType, samples: 4, generateMipmaps: false })); t.isXRRenderTarget = true; t.texture.colorSpace = THREE.SRGBColorSpace; if (R.capabilities.isWebGL2) t.texture.internalFormat = 'RGBA8';
      const c = (this.rc = new THREE.PerspectiveCamera(22.6, 2.5, 0.1, 9000)); U.uRt.value.set(Math.tan(c.fov * PI / 360) * c.aspect, Math.tan(c.fov * PI / 360)); U.uRr.value = t.texture; c.position.set(0, 1.5, 4.44); c.rotation.y = PI; c.updateMatrixWorld();
    }
    const sm = R.shadowMap, a = sm.autoUpdate, n = sm.needsUpdate, t0 = R.getRenderTarget(), ac = R.autoClear; sm.autoUpdate = false; sm.needsUpdate = false; M.visible = false; this.rc.layers.mask = cam.layers.mask;
    try { R.autoClear = true; R.setRenderTarget(this.rrt); R.render(scene, this.rc); U.uRon.value = 1; } finally { R.setRenderTarget(t0); R.autoClear = ac; sm.autoUpdate = a; sm.needsUpdate = n; M.visible = true; }
  }
  dispose() {
    this.dead = true; if (this.live) { this.dome.material = this.domeM0; this.G.dispose(); this.H.dispose(); this.live = false; } if (this.rrt) { this.rrt.dispose(); this.rrt = null; } this.sea.dispose(); for (const t of this.own) t.dispose(); for (const t of Object.values(this.S)) if (t && t.isTexture) t.dispose();
    this.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); this.group.removeFromParent();
  }
}
