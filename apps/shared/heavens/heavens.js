/* 🌌 سماء حقيقية: الشمس والقمر والكواكب و١١ ألف نجمة بأماكنها الصحيحة لأي مدينة وأي لحظة،
   ولون السماء محسوب من فيزياء الهواء (tools/heavens/atmos.py)، فالغروب والشروق ياخذون وقتهم الحقيقي.
   الحسابات الفلكية: astronomy.min.js (رخصة MIT). النجوم: هيباركوس عن طريق d3-celestial (رخصة BSD-3). الصور من رسمنا. */
import * as THREE from 'three';
import * as AE from './astronomy.min.js';

const V = 1, HERE = new URL('./', import.meta.url).href, url = (f) => HERE + f + '?v=' + V, PI = Math.PI, RAD = PI / 180, V3 = THREE.Vector3;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lut = (A, x) => { const n = A.length; if (x <= A[0][0]) return A[0][1]; for (let i = 1; i < n; i++) if (x <= A[i][0]) { const f = (x - A[i - 1][0]) / (A[i][0] - A[i - 1][0]); return A[i - 1][1] + (A[i][1] - A[i - 1][1]) * f; } return A[n - 1][1]; };
/* كم تفتح «العين» على حسب ارتفاع الشمس: متوسط السماء المطلوب، ولوغاريتم متوسطها الحقيقي */
const WANT = [[-18, 0.0035], [-14, 0.008], [-11, 0.018], [-8, 0.042], [-5, 0.075], [-3, 0.1], [-1, 0.112], [1, 0.122], [6, 0.15], [14, 0.2], [40, 0.23]];
const HAVE = [[-17, -22.1], [-12, -16.9], [-8, -12.6], [-5, -9.33], [-3, -7.49], [-1, -6.18], [0.2, -5.57], [1.5, -5.09], [3, -4.71], [6, -4.25], [14, -3.81], [40, -3.63]];
/* أضعف نجمة تنشاف */
const LIM = [[-18, 6.7], [-15, 6.1], [-12, 4.9], [-9, 3.1], [-7, 1.7], [-5, 0], [-3, -2], [0, -4.4], [4, -6]];
const SUN_R = 0.2666 * RAD * 1.45, MOON_R = 0.2591 * RAD * 1.45; /* مكبّرين شوي: العين تحسّهم أكبر من الصورة */
const GAL = new THREE.Matrix3().set(-0.0548755604, -0.8734370902, -0.4838350155, 0.4941094279, -0.4448296300, 0.7469822445, -0.8676661490, -0.1980763734, 0.4559837762);
const BODIES = [['Mercury', 'عطارد'], ['Venus', 'الزهرة'], ['Mars', 'المريخ'], ['Jupiter', 'المشتري'], ['Saturn', 'زحل']], BBV = { Mercury: 0.9, Venus: 0.8, Mars: 1.5, Jupiter: 0.85, Saturn: 1 };

const COMMON = /* glsl */`
precision highp float;
uniform sampler2D uT0, uT1, uD2, uCi, uAl; uniform vec3 uSunD, uDisc, uAmb, uAmbL, uNight, uMoonD, uMoonC; uniform vec4 uCov; uniform float uEv, uSatH, uSunEl, uMoonG;
const float PIh = 1.5707963;
vec2 skUv(vec3 d){ vec2 a = normalize(d.xz + vec2(1e-6, 0.)), b = normalize(uSunD.xz + vec2(1e-6, 0.)); float ac = acos(clamp(dot(a, b), -1., 1.)) / 3.14159265, e = asin(clamp(d.y, 0., 1.)) / PIh; return (vec2(pow(ac, .66667), sqrt(e)) * vec2(63., 95.) + .5) / vec2(64., 96.); }
vec3 lit(float el, float row){ return texture2D(uD2, vec2((clamp((el + 6.) / 16., 0., 1.) * 128. + .5) / 129., row)).rgb; }
/* غيوم عالية: خيوط على ٩ كم وقطع على ٥٫٥ كم، والشمس تضربها من تحت بعد ما تغيب عندنا */
vec2 cuv(vec3 d, float h, float s){ float y = max(d.y, 0.) * 6371., t = sqrt(y * y + 12742. * h) - y; return d.xz * t / s; }
vec4 clouds(vec3 d){
  if (uCov.x <= 0. || d.y < .004) return vec4(0.); float hz = smoothstep(.004, .05, d.y), g = clamp(dot(normalize(d.xz), normalize(uSunD.xz)), -1., 1.), sd = dot(d, uSunD);
  float clear = 1. - .9 * (1. - smoothstep(.02, .11, acos(clamp(dot(d, normalize(vec3(uSunD.x, max(uSunD.y, 0.) * .5, uSunD.z))), -1., 1.))));
  vec2 p = cuv(d, 9., 210.), q = cuv(d, 5.5, 64.); float l0 = log2(max(length(fwidth(p)), 1e-6) * 1024.), l1 = log2(max(length(fwidth(q)), 1e-6) * 1024.);
  float a = textureLod(uCi, p + uCov.zw, clamp(l0, 0., 7.)).r, b = textureLod(uAl, q + uCov.zw * 2.2 + .3, clamp(l1, 0., 7.)).r; a = a * a; b = b * b; float sl = 1. + 1.2 * (1. - smoothstep(0., .35, d.y));
  float ta = a * uCov.x * 1.15 * sl * clear, tb = b * uCov.y * 2.2 * sl * clear, aa = (1. - exp(-ta)) * hz, ab = (1. - exp(-tb)) * hz;
  float s0 = (sqrt(pow(d.y * 6371., 2.) + 114678.) - d.y * 6371.) / 111. * g, s1 = (sqrt(pow(d.y * 6371., 2.) + 70081.) - d.y * 6371.) / 111. * g;
  vec3 e9 = lit(uSunEl + s0, .875) * uEv, e6 = lit(uSunEl + s1, .625) * uEv; float f = max(sd, 0.), pa = .17 + .55 * pow(f, 6.) + 1.6 * pow(f, 40.), pb = .15 + .30 * pow(f, 5.);
  vec3 ca = e9 * pa + uAmb * .75 + uAmbL * .25, cb = e6 * pb * (1. - .45 * b) + uAmb * .55 + uAmbL * .35; float al = 1. - (1. - aa) * (1. - ab); ca /= 1. + .5 * max(ca.r, max(ca.g, ca.b)); cb /= 1. + .5 * max(cb.r, max(cb.g, cb.b)); return vec4((ca * aa * (1. - ab) + cb * ab), al); }
vec3 airCol(vec3 d){ vec2 u = skUv(d); float c = dot(d, uSunD), g = .78; vec3 a = texture2D(uT0, u).rgb, m = texture2D(uT1, u).rgb; float pm = .1193662 * (1. - g * g) * (1. + c * c) / ((2. + g * g) * pow(max(1. + g * g - 2. * g * c, 1e-3), 1.5)); vec3 s = a + m * min(pm, 9.); float l = dot(s, vec3(.2126, .7152, .0722)); s = max(mix(vec3(l), s, uSatH), 0.); s /= 1. + .62 * max(s.r, max(s.g, s.b)); /* القريب من الشمس يبقى بلونه بدل ما يصير أبيض */
  float h = 1. - clamp(d.y, 0., 1.); s += uNight * (.55 + .9 * h * h * h); if (uMoonG > 0.) { float k = max(dot(d, uMoonD), 0.); s += uMoonG * (uMoonC * .05 * pow(k, 24.) + vec3(.0085, .0165, .036) * (.7 + .8 * h * h)); } return s; }
`;
const DOME_F = COMMON + /* glsl */`
uniform sampler2D uMw, uMo; uniform mat3 uGal; uniform vec3 uMoonX, uMoonY, uMoonL; uniform float uMwK, uMoonB, uSunB, uFlat, uDim, uExpoH; varying vec3 vD;
float hsh(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main(){
  vec3 d = normalize(vD); vec3 c = airCol(d); float hide = 0.;
  if (uMwK > .001) { vec3 g = uGal * d; float b = asin(clamp(g.z, -1., 1.)); vec2 u = vec2(atan(g.y, g.x) * .15915494, .5 + b * .6366198); if (abs(u.y - .5) < .5) { vec3 m = textureLod(uMw, u, .3).rgb; m *= m; m *= .25 + 1.6 * dot(m, vec3(.33)); m = mix(vec3(dot(m, vec3(.33))), m, 1.7); c += max(m, 0.) * uMwK * smoothstep(-.02, .32, d.y); } }
  /* القمر: طوره واتجاه نوره صحيحين */
  float mk = dot(d, uMoonD); if (uMoonB > .001 && mk > .9) { vec2 q = vec2(dot(d, uMoonX), dot(d, uMoonY)) / ${MOON_R.toFixed(6)}; float r = length(q), e = max(fwidth(r), .01); c += uMoonC * uMoonG * (.35 * exp(-r * .8) + .085 * exp(-r * .17));
    if (r < 1.1) { float in1 = 1. - smoothstep(1. - e, 1. + e * .3, r); vec3 t = texture2D(uMo, q * .4925 + .5).rgb; vec3 n = vec3(q, sqrt(max(1. - r * r, 0.))), n1 = normalize(n - vec3((t.g - .5) * 2.0, (t.b - .5) * -2.0, 0.)); float g0 = dot(n, uMoonL), l = max(dot(n1, uMoonL), 0.); l = l / (l + max(n.z, .08)) * 2. * smoothstep(-.01, .10, g0); vec3 s = uMoonC * pow(t.r, 1.35) * 1.45 * (l + .012); hide = in1; c += s * uMoonB * in1; } }
  vec4 k = clouds(d); c = c * (1. - k.a) + k.rgb;
  /* الشمس: قرص مفلطح عند الأفق، كل شريحة منه بلونها */
  if (uSunB > 0. && dot(d, uSunD) > .9) { vec3 X = normalize(cross(vec3(0., 1., 0.), uSunD)), Y = cross(uSunD, X); vec2 q = vec2(dot(d, X), dot(d, Y)) / ${SUN_R.toFixed(6)}; q.y /= uFlat; float r = length(q), e = max(fwidth(r), .01), el = asin(clamp(d.y, -1., 1.)) * 57.29578; vec3 t = uSunEl > 9. ? uDisc : lit(el, .375); float tm = max(max(t.r, t.g), t.b); t = tm > 0. ? t / tm : uDisc; float up = smoothstep(-.12, .02, el);
    c += uDisc * uSunB * (.11 * exp(-r * .55) + .030 * exp(-r * .12)) * (1. - k.a * .6); c = mix(c, t * uSunB * (.72 + .28 * sqrt(max(1. - r * r, 0.))), (1. - smoothstep(1. - e, 1. + e, r)) * up * (1. - k.a * .75)); }
  gl_FragColor = vec4(c * uExpoH * uDim, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb += (hsh(gl_FragCoord.xy) - .5) / 200.;
}`;
/* نفس السماء بصورة صغيرة للانعكاس على البحر والمسبح (بدون القرص: لمعته محسوبة بالموج) */
const MAP_F = COMMON + 'varying vec2 vU; void main(){ float a = (.5 - vU.x) * 6.2831853, e = max(vU.y, 0.) * PIh; vec3 d = vec3(cos(a) * cos(e), sin(e), -sin(a) * cos(e)); vec3 c = airCol(d); vec4 k = clouds(d); gl_FragColor = vec4(min(c * (1. - k.a) + k.rgb, 60.), 1.); }';
const STAR_V = /* glsl */`
attribute vec3 dir; attribute vec2 mb; uniform mat3 uRot; uniform float uLim, uTm, uPx, uK; uniform vec3 uMoonD; uniform vec4 uCov; uniform sampler2D uCi, uAl; varying vec3 vC; varying float vS;
vec3 bvc(float b){ vec3 c = mix(vec3(.62, .73, 1.), vec3(.84, .90, 1.), smoothstep(-.4, .05, b)); c = mix(c, vec3(1., .97, .91), smoothstep(.1, .6, b)); c = mix(c, vec3(1., .84, .64), smoothstep(.6, 1.2, b)); return mix(c, vec3(1., .66, .42), smoothstep(1.2, 1.9, b)); }
void main(){ vec3 d = normalize(uRot * dir); float m = mb.x * 9.107143 - 2., bv = mb.y * 2.833333 - .5, h = d.y; gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 1.; vC = vec3(0.); vS = 0.; if (h < -.004 || m > uLim + 1.) return;
  float am = min(1. / (max(h, 0.) + .028), 30.); m += .17 * (am - 1.); float v = 1. - smoothstep(uLim - 1.5, uLim + .45, m); if (v <= 0. || dot(d, uMoonD) > ${Math.cos(MOON_R * 0.96).toFixed(8)}) return;
  if (uCov.x > 0. && h > .004) { float t = sqrt(h * h * 40589641. + 114678.) - h * 6371., t2 = sqrt(h * h * 40589641. + 70081.) - h * 6371.; float a = textureLod(uCi, d.xz * t / 210. + uCov.zw, 1.).r, b = textureLod(uAl, d.xz * t2 / 64. + uCov.zw * 2.2 + .3, 1.).r; v *= exp(-a * a * uCov.x * 1.3 - b * b * uCov.y * 3.); }
  float ph = fract(sin(dot(dir.xy, vec2(127.1, 311.7))) * 437.5453) * 6.2832, sc = .035 + .26 * clamp((am - 1.) / 6., 0., 1.), tw = 1. + sc * (sin(uTm * (5.1 + ph) + ph) * .6 + sin(uTm * (9.7 + ph * 1.3) + ph * 3.) * .4);
  float b = pow(10., -.4 * (m - 1.6) * .66); vec3 c = bvc(bv); c = mix(vec3(dot(c, vec3(.333))), c, 1.25); c *= mix(vec3(1.), vec3(1., .84, .66), clamp((am - 4.) / 14., 0., .8)); if (sc > .1 && m < 1.5) c *= 1. + .22 * sin(vec3(0., 2.1, 4.2) + uTm * 13. + ph);
  float s = clamp(1.9 + 1.5 * max(0., 3.2 - m) * .62, 1.9, 8.5); vS = s; vC = c * min(b, 5.) * v * tw * uK * 1.05; vC *= max(1., 2.2 / (uPx * 1.)); gl_PointSize = s * uPx; gl_Position = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(d * 100., 1.); gl_Position.z = gl_Position.w * .999995; }`;
const STAR_F = 'varying vec3 vC; varying float vS; uniform float uDim; void main(){ vec2 q = gl_PointCoord * 2. - 1.; float r = dot(q, q); if (r > 1.) discard; float k = mix(3.2, 9., clamp((vS - 2.) / 5., 0., 1.)), a = exp(-r * k) + .10 * (1. - r) * (1. - r) * step(3.2, vS); gl_FragColor = vec4(vC * a * uDim, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';

const TL = new THREE.TextureLoader(), img = (f, rep) => new Promise((ok, no) => TL.load(url(f), (t) => { t.colorSpace = THREE.NoColorSpace; t.wrapS = THREE.RepeatWrapping; t.wrapT = rep === 2 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.anisotropy = 2; ok(t); }, undefined, () => no(new Error('sky ' + f))));
let DATA = null; /* جداول السماء والنجوم: تنحمل مرة وحدة */
function data() {
  if (DATA) return DATA; const bin = (f) => fetch(url(f)).then((r) => { if (!r.ok) throw new Error('sky ' + r.status); return r.arrayBuffer(); }), head = (b) => { const n = new DataView(b).getUint32(4, true); return [JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, n))), 8 + n]; };
  DATA = Promise.all([bin('sky.bin'), bin('stars.bin')]).then(([a, b]) => {
    const [J, o] = head(a), h = new Uint16Array(a, o), f = new Float32Array(h.length); for (let i = 0; i < h.length; i++) f[i] = THREE.DataUtils.fromHalfFloat(h[i]); const n = J.sun.length * J.el * J.az * 6, [K, p] = head(b);
    return { J, sky: f.subarray(0, n), disc: f.subarray(n, n + 579), d2: f.subarray(n + 579, n + 966), c6: f.subarray(n + 966, n + 1353), c9: f.subarray(n + 1353, n + 1740), K, star: new Uint8Array(b, p, K.n * 8), hip: new Uint32Array(b, p + K.n * 8, K.n), seg: new Int16Array(b, p + K.n * 8 + ((K.n * 4 + 7) & ~7), K.seg * 3) };
  }).catch((e) => { DATA = null; throw e; }); return DATA;
}

export const canLive = (R) => !!(R && R.capabilities.isWebGL2 && (R.extensions.has('EXT_color_buffer_float') || R.extensions.has('EXT_color_buffer_half_float')));

export class Heavens {
  /* o: { sky: uniforms سماء البحر، az: سمت الشمس المحسوب بضوء المكان (درجة، البحر ٩٠)، cov: كثر الغيوم } */
  constructor(o = {}) {
    this.o = o; this.azB = o.az || 108; this.T = Date.now(); this.speed = 1; this.type = 'set'; this.F = 288; this.lat = 24.71; this.lon = 46.68; this.t = 0; this._a = 1e9; this.group = new THREE.Group(); this.group.name = 'heavens'; this.own = []; this.ready = false; this.cov = o.cov == null ? 0.26 : o.cov;
    this.sunEl = 0; this.sun = new V3(0, 0, -1); this.moon = new V3(0, 1, 0); this.moonEl = 0; this.moonF = 0; this.sunC = new V3(); this.discC = new V3(); this.glowC = new V3(); this.skyC = new V3(); this.night = 0; this.ev = 1; this.eqj = new THREE.Matrix3(); this.pl = []; this.N = 0;
  }
  async load(R) {
    const [D, mw, mo, ci, al] = await Promise.all([data(), img('milky.webp'), img('moon.webp'), img('cirrus.webp', 2), img('alto.webp', 2)]); this.D = D; this.own.push(mw, mo, ci, al); mo.wrapS = THREE.ClampToEdgeWrapping; const u = (v) => ({ value: v }), HF = THREE.HalfFloatType;
    const dt = (w, h) => { const t = new THREE.DataTexture(new Uint16Array(w * h * 4), w, h, THREE.RGBAFormat, HF); t.magFilter = t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; this.own.push(t); return t; }; this.s0 = dt(64, 96); this.s1 = dt(64, 96);
    const d2 = dt(129, 4), q = THREE.DataUtils.toHalfFloat; [D.d2, D.d2, D.c6, D.c9].forEach((A, r) => { for (let i = 0; i < 129; i++) { const k = (r * 129 + i) * 4; for (let c = 0; c < 3; c++) d2.image.data[k + c] = q(A[i * 3 + c]); d2.image.data[k + 3] = q(1); } }); d2.needsUpdate = true;
    const C = (this.U = { uT0: u(this.s0), uT1: u(this.s1), uD2: u(d2), uCi: u(ci), uAl: u(al), uSunD: u(this.sun), uDisc: u(new V3(1, 1, 1)), uAmb: u(new V3()), uAmbL: u(new V3()), uNight: u(new V3()), uMoonD: u(this.moon), uMoonC: u(new V3(1, 1, 1)), uCov: u(new THREE.Vector4(0, 0, 0, 0)), uEv: u(1), uSatH: u(1.25), uSunEl: u(0), uMoonG: u(0),
      uMw: u(mw), uMo: u(mo), uGal: u(new THREE.Matrix3()), uMoonX: u(new V3(1, 0, 0)), uMoonY: u(new V3(0, 1, 0)), uMoonL: u(new V3(0, 0, 1)), uMwK: u(0), uMoonB: u(0), uSunB: u(1), uFlat: u(1), uDim: this.o.sky ? this.o.sky.uDim : u(1), uExpoH: u(1), uRot: u(this.eqj), uLim: u(6.5), uTm: u(0), uPx: u(1), uK: u(1) });
    this.domeM = new THREE.ShaderMaterial({ uniforms: C, side: THREE.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }', fragmentShader: DOME_F });
    this.rt = new THREE.WebGLRenderTarget(1024, 256, { type: HF, format: THREE.RGBAFormat, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping }); this.rt.texture.colorSpace = THREE.NoColorSpace;
    this.mapM = new THREE.ShaderMaterial({ uniforms: C, depthTest: false, depthWrite: false, fog: false, toneMapped: false, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: MAP_F }); this.qs = new THREE.Scene(); this.qm = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mapM); this.qm.frustumCulled = false; this.qs.add(this.qm); this.qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    /* النجوم كلها رسمة وحدة، والكواكب رسمة ثانية */
    const sM = (this.starM = new THREE.ShaderMaterial({ uniforms: C, vertexShader: STAR_V, fragmentShader: STAR_F, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })), g = new THREE.BufferGeometry(), i16 = new THREE.InterleavedBuffer(new Int16Array(D.star.buffer.slice(D.star.byteOffset, D.star.byteOffset + D.K.n * 8)), 4), u8 = new THREE.InterleavedBuffer(new Uint8Array(i16.array.buffer), 8);
    g.setAttribute('dir', new THREE.InterleavedBufferAttribute(i16, 3, 0, true)); g.setAttribute('mb', new THREE.InterleavedBufferAttribute(u8, 2, 6, true)); g.setAttribute('position', g.attributes.dir); this.stars = new THREE.Points(g, sM);
    const pg = new THREE.BufferGeometry(); this.pD = new THREE.BufferAttribute(new Float32Array(BODIES.length * 3), 3); this.pM = new THREE.BufferAttribute(new Float32Array(BODIES.length * 2), 2); pg.setAttribute('dir', this.pD); pg.setAttribute('mb', this.pM); pg.setAttribute('position', this.pD); const pU = { ...C, uRot: u(new THREE.Matrix3()) }; this.planM = new THREE.ShaderMaterial({ uniforms: pU, vertexShader: STAR_V, fragmentShader: STAR_F, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }); this.plan = new THREE.Points(pg, this.planM);
    for (const m of [this.stars, this.plan]) { m.frustumCulled = false; m.renderOrder = 41; this.group.add(m); } this.pl = BODIES.map(([k, nm]) => ({ k, nm, d: new V3(), mag: 0, el: 0, dist: 0 }));
    this.grid(); this.ready = true; return this;
  }
  /* نركّب السماء الحية مكان صورة السماء (للبحر والمسبح)، ونرجّعها لما نطفي */
  attach() { const S = this.o.sky; if (!S || this.keep) return this; this.keep = [S.uSkyRot.value, S.uSkyLow.value, S.uMoon.value.w]; S.uSky.value = this.rt.texture; S.uSkyRot.value = 0; S.uSkyLow.value = 0; S.uMoon.value.w = 0; S.uSkyHdr.value = 1; return this; }
  detach() { const S = this.o.sky, K = this.keep; if (!K) return; this.keep = null; S.uSky.value = null; S.uSkyRot.value = K[0]; S.uSkyLow.value = K[1]; S.uMoon.value.w = K[2]; S.uSkyHdr.value = 0; }
  /* ===== الوقت والمكان ===== */
  place(lat, lon) { this.lat = lat; this.lon = lon; this.obs = new AE.Observer(lat, lon, 5); this._a = 1e9; this._pt = 0; return this; }
  hor(body, t) { const q = AE.Equator(body, t, this.obs, true, true), h = AE.Horizon(t, this.obs, q.ra, q.dec, 'normal'); return [h.altitude, h.azimuth, q.dist]; }
  /* أقرب غروب/شروق: dir +١ بعد t، و-١ قبلها */
  event(rise, t = this.T, dir = 1) { const r = AE.SearchRiseSet('Sun', this.obs, rise ? 1 : -1, new Date(t), dir * 1.2); return r ? r.date.getTime() : t; }
  /* now: السماء الحين. day: العصر. set: قبل الغروب بـ١٣ دقيقة. rise: قبل الشروق بـ٤ دقايق. stars: أحلى وقت للنجوم الليلة */
  start(mode, at) {
    if (!this.obs) this.place(this.lat, this.lon); const now = at || Date.now(), day = new Date(now); this.mode = at ? 'at' : mode; this.speed = 1; let T = now;
    if (mode === 'set') { let e = this.event(false, now - 6 * 36e5, 1); T = e - 13 * 6e4; this.type = 'set'; this.evT = e; } else if (mode === 'rise') { const e = this.event(true, now - 18 * 36e5, 1); T = e - 4 * 6e4; this.type = 'rise'; this.evT = e; }
    else if (mode === 'day') { const e = this.event(false, now - 6 * 36e5, 1); T = e - 165 * 6e4; this.type = 'set'; this.evT = e; }
    else if (mode === 'stars') { const e = this.event(false, now - 9 * 36e5, 1); T = Math.max(e + 100 * 6e4, Math.min(now, e + 9 * 36e5)); if (this.hor('Sun', new Date(T))[0] > -14) T = e + 100 * 6e4; this.type = 'set'; this.evT = e; }
    else { const pr = this.event(false, now, -1), nr = this.event(true, now, 1), up = this.hor('Sun', day)[0] > 0, rs = this.event(true, now, -1), ns = this.event(false, now, 1); if (up) this.type = now - rs < ns - now ? 'rise' : 'set'; else this.type = now - pr < nr - now ? 'set' : 'rise'; this.evT = this.type === 'set' ? (up ? ns : pr) : up ? rs : nr; }
    this.azE = this.hor('Sun', new Date(this.evT))[1]; this.T = T; this._a = 1e9; this._pt = 0; this._lt = null; this.solve(true); return this;
  }
  /* اتجاه بالأفق (ارتفاع، سمت من الشمال) ← اتجاه بالمشهد */
  dir(alt, az, o) { const r = (az - this.F) * RAD, e = alt * RAD; return o.set(Math.sin(r) * Math.cos(e), Math.sin(e), -Math.cos(r) * Math.cos(e)); }
  solve(all) {
    const t = AE.MakeTime(new Date(this.T)), [sa, sz] = this.hor('Sun', t), rel = 90 - this.azB; /* كم الشمس يمين نص البحر */
    const k = sm(10, 24, sa); let dF = ((sz - this.azE + 540) % 360) - 180; this.F = this.azE - rel + dF * k; if (k >= 1 && this.type === 'rise' && dF > 90) { this.type = 'set'; this.azE = this.hor('Sun', new Date(this.event(false, this.T, 1)))[1]; }
    this.sunEl = sa; this.dir(sa, sz, this.sun);
    if (all || !this._pt || Math.abs(this.T - this._pt) > 15e3) {
      this._pt = this.T; const [ma, mz] = this.hor('Moon', t); this.moonEl = ma; this.dir(ma, mz, this.moon); const il = AE.Illumination('Moon', t); this.moonF = il.phase_fraction; this.moonMag = il.mag; this.phase = AE.MoonPhase(t);
      /* وجه القمر: شماله، ومن وين يجيه نور الشمس */
      const np = AE.RotationAxis('Moon', t).north, hr = AE.Rotation_EQJ_HOR(t, this.obs), sc = this.toScene(hr), N = this._n || (this._n = new V3()); N.set(np.x, np.y, np.z).applyMatrix3(sc); const X = this.U.uMoonX.value, Y = this.U.uMoonY.value, Z = this._z || (this._z = new V3()); Z.copy(this.moon).negate(); Y.copy(N).addScaledVector(Z, -N.dot(Z)).normalize(); X.crossVectors(Y, Z).normalize();
      const gm = AE.GeoVector('Moon', t, true), gs = AE.GeoVector('Sun', t, true), L = (this._l || (this._l = new V3())).set(gs.x - gm.x, gs.y - gm.y, gs.z - gm.z).normalize().applyMatrix3(sc); this.U.uMoonL.value.set(L.dot(X), L.dot(Y), L.dot(Z));
      this.pl.forEach((p, i) => { const [a, z, d] = this.hor(p.k, t); p.el = a; p.dist = d; this.dir(a, z, p.d); p.mag = AE.Illumination(p.k, t).mag; this.pD.setXYZ(i, p.d.x, p.d.y, p.d.z); this.pM.setXY(i, (p.mag + 2) / 9.107143, (BBV[p.k] + 0.5) / 2.833333); }); this.pD.needsUpdate = this.pM.needsUpdate = true;
    }
    this.eqj.copy(this.toScene(AE.Rotation_EQJ_HOR(t, this.obs))); this.U.uGal.value.copy(this.eqj).transpose().premultiply(GAL);
  }
  /* مصفوفة من إحداثيات النجوم (J2000) للمشهد */
  toScene(r) { const q = r.rot, a = this.F * RAD, c = Math.cos(a), s = Math.sin(a), M = this._M3 || (this._M3 = new THREE.Matrix3()); /* هور: x شمال، y غرب، z فوق */
    const row = (fx, fy, fz) => [q[0][0] * fx + q[0][1] * fy + q[0][2] * fz, q[1][0] * fx + q[1][1] * fy + q[1][2] * fz, q[2][0] * fx + q[2][1] * fy + q[2][2] * fz]; /* يمين = شمال·(-sinF) + شرق·cosF */
    const X = row(-s, -c, 0), Y = row(0, 0, 1), Z = row(-c, s, 0); return M.set(X[0], X[1], X[2], Y[0], Y[1], Y[2], Z[0], Z[1], Z[2]); }
  /* ===== لون السماء الحين ===== */
  grid() { /* أوزان: نافذة وهج الأفق وباقي القبة، بنفس تقسيم ضوء المكان */
    const A = (this.G = []), NA = 36, NE = 20; for (let j = 0; j < NE; j++) { const e = ((j + 0.5) / NE) ** 1.6 * PI / 2, e0 = (j / NE) ** 1.6 * PI / 2, e1 = ((j + 1) / NE) ** 1.6 * PI / 2; for (let i = 0; i < NA; i++) { const a = ((i + 0.5) / NA) * 2 * PI, w = (Math.sin(e1) - Math.sin(e0)) / NA, da = Math.abs((((a / RAD - this.azB) % 360) + 540) % 360 - 180), g = (1 - sm(50, 100, da)) * (1 - sm(12, 32, e / RAD)); A.push([a, e, w * g, w * (1 - g)]); } }
  }
  slice() {
    const { J, sky } = this.D, S = J.sun, n = S.length, e = clamp(this.sunEl, S[0], S[n - 1]); let i = 0; while (i < n - 2 && S[i + 1] < e) i++; const f = (e - S[i]) / (S[i + 1] - S[i]), ev = this.ev, NA = J.az, NE = J.el, m = NA * NE * 6, k0 = J.k[i], k1 = J.k[i + 1], lk = Math.exp(Math.log(k0) * (1 - f) + Math.log(k1) * f), fade = this.sunEl < S[0] ? Math.pow(10, (this.sunEl - S[0]) * 0.5) : 1, B = this._b || (this._b = new Float32Array(m)), g = lk * ev * fade;
    for (let q = 0; q < m; q++) B[q] = (sky[i * m + q] * (1 - f) + sky[(i + 1) * m + q] * f) * g;
    /* نكبّر الجدول بمنحنى ناعم (كاتمول) ٦٤×٩٦ فما يبان أي خط بالغسق */
    const W = 64, H = 96, half = THREE.DataUtils.toHalfFloat, C = this._w || (this._w = [W, H].map((N, a) => { const M = a ? NE : NA, o = []; for (let x = 0; x < N; x++) { const p = (x / (N - 1)) * (M - 1), b = Math.min(M - 2, Math.floor(p)), t = p - b, t2 = t * t, t3 = t2 * t; o.push([[Math.max(0, b - 1), b, b + 1, Math.min(M - 1, b + 2)], [-0.5 * t + t2 - 0.5 * t3, 1 - 2.5 * t2 + 1.5 * t3, 0.5 * t + 2 * t2 - 1.5 * t3, -0.5 * t2 + 0.5 * t3]]); } return o; })), R = this._r || (this._r = new Float32Array(W * NE * 6));
    for (let y = 0; y < NE; y++) for (let x = 0; x < W; x++) { const [ix, w] = C[0][x], o = (y * W + x) * 6; for (let c = 0; c < 6; c++) { let v = 0; for (let q = 0; q < 4; q++) v += B[(y * NA + ix[q]) * 6 + c] * w[q]; R[o + c] = v; } }
    const a0 = this.s0.image.data, a1 = this.s1.image.data; for (let y = 0; y < H; y++) { const [iy, w] = C[1][y]; for (let x = 0; x < W; x++) { const o = (y * W + x) * 4; for (let c = 0; c < 6; c++) { let v = 0; for (let q = 0; q < 4; q++) v += R[(iy[q] * W + x) * 6 + c] * w[q]; v = half(clamp(v, 0, 6e4)); if (c < 3) a0[o + c] = v; else a1[o + c - 3] = v; } } } this.s0.needsUpdate = this.s1.needsUpdate = true;
  }
  /* متوسط لون الوهج ولون باقي القبة (للإضاءة) */
  mean() {
    const { J } = this.D, B = this._b, NA = J.az, NE = J.el, a0 = Math.atan2(-this.sun.z, this.sun.x), cs = Math.cos(this.sunEl * RAD), ss = Math.sin(this.sunEl * RAD), g = 0.78, sat = this.U.uSatH.value, S = [0, 0, 0, 0, 0, 0]; let wa = 0, wb = 0;
    for (const Q of this.G) {
      const a = Q[0], e = Q[1], w0 = Q[2], w1 = Q[3]; let r = Math.abs(a - a0) % (2 * PI); if (r > PI) r = 2 * PI - r; const x = Math.min(NA - 1, Math.round(Math.pow(r / PI, 0.66667) * (NA - 1))), y = Math.min(NE - 1, Math.round(Math.sqrt(e / (PI / 2)) * (NE - 1))), o = (y * NA + x) * 6, c = Math.cos(e) * Math.cos(r) * cs + Math.sin(e) * ss, pm = Math.min(9, (0.1193662 * (1 - g * g) * (1 + c * c)) / ((2 + g * g) * Math.pow(Math.max(1e-3, 1 + g * g - 2 * g * c), 1.5)));
      const q0 = B[o] + B[o + 3] * pm, q1 = B[o + 1] + B[o + 4] * pm, q2 = B[o + 2] + B[o + 5] * pm, l = q0 * 0.2126 + q1 * 0.7152 + q2 * 0.0722, v0 = Math.max(0, l + (q0 - l) * sat), v1 = Math.max(0, l + (q1 - l) * sat), v2 = Math.max(0, l + (q2 - l) * sat); wa += w0; wb += w1; S[0] += v0 * w0; S[1] += v1 * w0; S[2] += v2 * w0; S[3] += v0 * w1; S[4] += v1 * w1; S[5] += v2 * w1;
    }
    this.glowC.set(S[0] / wa, S[1] / wa, S[2] / wa); this.skyC.set(S[3] / wb, S[4] / wb, S[5] / wb);
  }
  at(A, n, lo, st, el, o) { const x = clamp((el - lo) / st, 0, n - 1.001), i = Math.floor(x), f = x - i; return o.set(A[i * 3] * (1 - f) + A[i * 3 + 3] * f, A[i * 3 + 1] * (1 - f) + A[i * 3 + 4] * f, A[i * 3 + 2] * (1 - f) + A[i * 3 + 5] * f); }
  light() {
    const U = this.U, e = this.sunEl, D = this.D; this.ev = lut(WANT, e) / Math.exp(lut(HAVE, e)); this.slice(); this.mean(); const dk = 1 - sm(-13, -3.5, e); this.night = dk;
    /* الشمس: لونها على سطح يقابلها (÷π عشان تركب على خرائط الضوء) */
    if (e < 9) this.at(D.d2, 129, -6, 0.125, e, this.discC); else this.at(D.disc, 193, -6, 0.5, e, this.discC); const vis = sm(-0.32, 0.25, e); this.sunC.copy(this.discC).multiplyScalar((this.ev / PI) * (e < 0.25 ? vis : 1)); const mx = Math.max(this.discC.x, this.discC.y, this.discC.z, 1e-9); U.uDisc.value.copy(this.discC).multiplyScalar(1 / mx); U.uSunB.value = e < -1 ? 0 : 5 + 6 * sm(0, 4, e) + 26 * sm(3, 16, e); U.uFlat.value = 1 - 0.17 * (1 - sm(0, 6, e)); U.uSunEl.value = e; U.uEv.value = this.ev;
    /* القمر: ضوءه يزيد كل ما أظلمت الدنيا. مكتمل وعالي = ليل فضي */
    const mu = sm(-1, 9, this.moonEl), full = Math.pow(this.moonF, 2.2), mC = U.uMoonC.value, ml = this.moonEl; this.at(D.disc, 193, -6, 0.5, Math.max(ml, 0.4), mC); const mm = Math.max(mC.x, mC.y, mC.z); mC.multiplyScalar(1 / mm); mC.x = Math.pow(mC.x, 0.75); mC.y = Math.pow(mC.y, 0.75); mC.z = Math.pow(mC.z, 0.75); U.uMoonB.value = ml < -1 ? 0 : Math.min(0.05 * this.ev, 1.5) * clamp(Math.pow(mm, 0.5) * 1.25, 0.25, 1); U.uMoonG.value = dk * full * mu; this.moonK = dk * full * mu;
    U.uNight.value.set(0.0075, 0.0108, 0.0205).multiplyScalar(dk); const am = dk * (1 + 1.5 * this.moonK); this.skyC.x += 0.021 * am; this.skyC.y += 0.028 * am; this.skyC.z += 0.046 * am; this.glowC.x += 0.021 * 1.15 * am; this.glowC.y += 0.028 * 1.15 * am; this.glowC.z += 0.046 * 1.15 * am;
    U.uAmb.value.copy(this.skyC).multiplyScalar(1 - 0.72 * dk); U.uAmbL.value.copy(this.glowC).multiplyScalar(1 - 0.72 * dk); this.lim = lut(LIM, e) - 1.7 * this.moonK; U.uLim.value = this.lim; U.uMwK.value = 0.42 * (1 - sm(-17, -11, e)) * (1 - 0.8 * this.moonK); U.uCov.value.x = this.cov; U.uCov.value.y = this.cov * 0.8; this.stars.visible = this.plan.visible = e < 2; this.N++;
  }
  /* كل فريم. يرجّع true إذا تغيّر الضوء */
  update(dt, cam, R) {
    if (!this.ready) return false; this.t += dt; if (this.speed === 1) { const n = Date.now(); if (this.mode === 'now') this._of = 0; else if (this._of == null || this._wk !== this.T) this._of = this.T - n; this.T = this._wk = n + this._of; } else { this.T += dt * 1000 * this.speed; this._of = null; } /* بالسرعة الحقيقية نمشي مع ساعة الجهاز: ١٥ دقيقة = ١٥ دقيقة حتى لو نام الجوال */ this._a += dt; const U = this.U, c = U.uCov.value; U.uTm.value = this.t % 600; c.z = (this.cz = (this.cz || 0.13) + dt * this.speed * 7e-5); c.w = (this.cw = (this.cw || 0.4) + dt * this.speed * 4e-5); if (R) { const h = R.domElement ? R.domElement.height : 900; U.uPx.value = clamp(h / 900, 0.9, 2.6); }
    const sp = Math.abs(this.speed); if (this._a < (sp > 30 ? 0 : sp > 2 ? 0.05 : 0.25)) return false; this._a = 0; this.solve(); const big = this._lt == null || Math.abs(this._lt - this.sunEl) > 0.006; if (big) { this._lt = this.sunEl; this.light(); } if (R && (big || this._rt !== this.N || this.t - (this._rs || 0) > 2)) { this._rt = this.N; this._rs = this.t; this.map(R); } return big;
  }
  map(R) { const t0 = R.getRenderTarget(), ac = R.autoClear, xr = R.xr.enabled; R.xr.enabled = false; R.autoClear = false; try { R.setRenderTarget(this.rt); R.render(this.qs, this.qc); } finally { R.setRenderTarget(t0); R.autoClear = ac; R.xr.enabled = xr; } }
  clock(tz) { return new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-arab', { hour: 'numeric', minute: '2-digit', timeZone: tz || undefined }).format(new Date(this.T)); }
  dispose() { this.dead = true; this.detach(); for (const t of this.own) t.dispose(); if (this.rt) this.rt.dispose(); for (const m of ['domeM', 'mapM', 'starM', 'planM']) if (this[m]) this[m].dispose(); if (this.stars) { this.stars.geometry.dispose(); this.plan.geometry.dispose(); this.qm.geometry.dispose(); } this.group.removeFromParent(); }
}
export { AE, BODIES, url as heavenUrl, data as heavenData };
