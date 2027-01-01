/* 🏝️ «سماء مدار»: جزر كاملة تطير فوقها (٨ كم × ٨ كم). التضاريس منحوتة بالماء، وضوء الشمس والظل والسماء محسوبة مسبقاً
   لثلاث أوقات، والبحر والسماء نفس بحر الأماكن الواقعية، والغيوم حجم حقيقي محسوب. كله من عندنا (الخامات CC0).
   الأدوات: tools/villa/isles.* . نفس واجهة Villa عشان يشتغل مع place.js */
import * as THREE from 'three';
import { MeshoptDecoder } from '../../saeq-albatal/lib/libs/meshopt_decoder.module.js';
import { Sea, skyDome, skyUniforms, SKY_GLSL } from '../sea.js';
import { LOOKS } from '../villa/villa.js';

const V = 1, HERE = new URL('./', import.meta.url).href, url = (f) => HERE + f + '?v=' + V, VIL = new URL('../villa/', import.meta.url).href;
const PI = Math.PI, V3 = THREE.Vector3, SIZE = 8192, TL = new THREE.TextureLoader(), A = THREE.InterleavedBufferAttribute;
const tex = (f, srgb, rep, aniso = 4, flip = true) => new Promise((ok, no) => TL.load(f, (t) => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; t.flipY = flip; ok(t); }, undefined, () => no(new Error('isles ' + f))));
const u = (v) => ({ value: v }), TM = '\n#include <tonemapping_fragment>\n', CS = '\n#include <colorspace_fragment>\n', FOG = (d) => TM + `gl_FragColor.rgb = haze(gl_FragColor.rgb, V, ${d});` + CS;
/* ضباب الأفق لونه من السماء نفسها بنفس الاتجاه، فالبعيد يذوب فيها */
const HAZE = SKY_GLSL + 'uniform float uHz, uExpo, uDim; vec3 haze(vec3 c, vec3 V, float D){ return mix(c, skyAt(normalize(vec3(V.x, max(V.y, 0.) * .6 + .012 * length(V.xz), V.z)), 3.) * uDim, 1. - exp(-D * uHz)); }';
const UNQ = 'vec3 unq(vec3 c){ return c * c * c * 4.; }';
/* قوة الضباب ولون الأجسام القريبة (الطيارة والنوارس والقوارب): شمس، سماء، انعكاس البحر */
const AIRS = {
  day: { hz: 0.00006, sun: [1.45, 1.42, 1.28], top: [0.42, 0.5, 0.66], bot: [0.2, 0.26, 0.28], cs: 0.34 },
  sunset: { hz: 0.00006, sun: [2.6, 1.15, 0.36], top: [0.42, 0.44, 0.62], bot: [0.24, 0.17, 0.16], cs: 0 },
  night: { hz: 0.00007, sun: [0.3, 0.27, 0.24], top: [0.06, 0.068, 0.088], bot: [0.02, 0.026, 0.034], cs: 0 },
};

export class Isles {
  constructor(o = {}) {
    this.o = o; this.group = new THREE.Group(); this.k = null; this.t = 0; this.own = []; this.S = {}; this.ready = false; const sky = (this.sky = skyUniforms()); this.map = u(null);
    this.sea = new Sea({ sky, level: 0, order: 30, map: this.map, mapS: SIZE, rad: 70000, rings: 128, segs: 144 }); this.dome = skyDome(sky); this.group.add(this.sea.mesh, this.dome);
    this.C = { ...sky, uExpo: u(1), uDim: u(1), uTime: u(0), uHz: u(0.0001), uS: u(new V3(1, 0, 0)), uSun: u(new V3(0, 1, 0)), uSunC: u(new V3(1, 1, 1)), uTop: u(new V3(1, 1, 1)), uBot: u(new V3(0.5, 0.5, 0.5)), uCs: u(0), uGn: u(1), uLit: u(null) }; this.sky.uDim = this.C.uDim;
  }
  prog(v) { if (this.o.onProgress) this.o.onProgress(v); }
  async load(time) {
    const [buf, rk, gr, sd, tr, rn] = await Promise.all([fetch(url('isles.bin')).then((r) => { if (!r.ok) throw new Error('isles ' + r.status); return r.arrayBuffer(); }), tex(VIL + 'm-cliff-d.webp?v=1', true, true, 8), tex(VIL + 'm-grass-d.webp?v=1', true, true, 8), tex(VIL + 'm-sand-d.webp?v=1', true, true, 4), tex(url('trees.webp'), true, false, 2), tex(VIL + 'm-cliff-n.webp?v=1', false, true, 4), MeshoptDecoder.ready]); if (this.dead) return this;
    this.own.push(rk, gr, sd, tr, rn); const dv = new DataView(buf), hl = dv.getUint32(4, true), J = (this.J = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, hl)))), base = 8 + hl; this.prog(0.4);
    const vb = (m, st, n = m.vc) => { const b = new Uint8Array(n * st); MeshoptDecoder.decodeVertexBuffer(b, n, st, new Uint8Array(buf, base + m.v[0], m.v[1])); return b; }, ib = (m) => { const b = new Uint8Array(m.ic * m.is); MeshoptDecoder.decodeIndexBuffer(b, m.ic, m.is, new Uint8Array(buf, base + m.i[0], m.i[1])); return new THREE.BufferAttribute(m.is === 4 ? new Uint32Array(b.buffer) : new Uint16Array(b.buffer), 1); };
    /* الأرض */
    const land = new THREE.ShaderMaterial({ uniforms: { ...this.C, uRk: u(rk), uGr: u(gr), uSd: u(sd) }, vertexShader: LAND_V, fragmentShader: LAND_F, fog: false });
    for (const m of J.meshes) {
      const b = vb(m, 16), g = new THREE.BufferGeometry(), a = new THREE.InterleavedBuffer(new Uint16Array(b.buffer), 8), i8 = new THREE.InterleavedBuffer(new Int8Array(b.buffer), 16), u8 = new THREE.InterleavedBuffer(b, 16); g.setAttribute('position', new A(a, 3, 0, true)); g.setAttribute('uv', new A(a, 2, 3, true)); g.setAttribute('normal', new A(i8, 3, 10, true)); g.setAttribute('mx', new A(u8, 2, 13, true)); g.setIndex(ib(m));
      const x = m.ext; g.boundingSphere = new THREE.Sphere(new V3((m.c[0] - m.lo[0]) / x, (m.c[1] - m.lo[1]) / x, (m.c[2] - m.lo[2]) / x), m.r / x); const o = new THREE.Mesh(g, land); o.position.set(...m.lo); o.scale.setScalar(x); o.updateMatrix(); o.matrixAutoUpdate = false; o.renderOrder = 8; this.group.add(o);
    }
    /* أعمدة الصخر والقوس: منحوتة، والنقش عليها من كل الجهات */
    if (J.rocks) { const m = J.rocks, b = vb(m, 24), g = new THREE.BufferGeometry(), a = new THREE.InterleavedBuffer(new Uint16Array(b.buffer), 12), i8 = new THREE.InterleavedBuffer(new Int8Array(b.buffer), 24), u8 = new THREE.InterleavedBuffer(b, 24); g.setAttribute('position', new A(a, 3, 0, true)); g.setAttribute('normal', new A(i8, 3, 8, true)); g.setAttribute('vg', new A(u8, 1, 11, true)); for (let k = 0; k < 3; k++) g.setAttribute('c' + k, new A(u8, 3, 12 + k * 4, true)); g.setIndex(ib(m)); const x = m.ext; g.boundingSphere = new THREE.Sphere(new V3((m.c[0] - m.lo[0]) / x, (m.c[1] - m.lo[1]) / x, (m.c[2] - m.lo[2]) / x), m.r / x); const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...this.C, uRk: u(rk), uGr: u(gr), uRn: u(rn) }, vertexShader: ROCK_V, fragmentShader: ROCK_F, fog: false })); o.position.set(...m.lo); o.scale.setScalar(x); o.updateMatrix(); o.matrixAutoUpdate = false; o.renderOrder = 7; this.rocks = o; this.group.add(o); }
    /* الأماكن من بعيد: الساحة والفيلا والعريش */
    const mk = (this.mkM = new THREE.ShaderMaterial({ uniforms: this.C, vertexShader: MARK_V, fragmentShader: MARK_F, side: THREE.DoubleSide, fog: false })); this.marks = {};
    for (const m of J.marks) { const b = vb(m, 20), g = new THREE.BufferGeometry(), a = new THREE.InterleavedBuffer(new Uint16Array(b.buffer), 10), u8 = new THREE.InterleavedBuffer(b, 20); g.setAttribute('position', new A(a, 3, 0, true)); for (let k = 0; k < 3; k++) g.setAttribute('c' + k, new A(u8, 3, 8 + k * 4, true)); g.setIndex(ib(m)); g.boundingSphere = new THREE.Sphere(new V3(0.5, 0.3, 0.5), 1); const P = J.places[m.id], o = new THREE.Mesh(g, mk); o.position.set(P[0] + m.lo[0], P[2] + m.lo[1], P[1] + m.lo[2]); o.scale.setScalar(m.ext); o.updateMatrix(); o.matrixAutoUpdate = false; o.renderOrder = 7; this.marks[m.id] = o; this.group.add(o); }
    this.trees(vb({ v: J.trees.v }, 24, J.trees.n), J.trees.n, tr); const hg = new Uint16Array(vb({ v: J.hgt.v }, 4, J.hgt.n * J.hgt.n).buffer); this.H = new Float32Array(J.hgt.n * J.hgt.n); for (let i = 0; i < this.H.length; i++) this.H[i] = hg[i * 2] / 64 - 20; this.prog(0.6);
    this.clouds(); this.birds(); this.boats();
    const want = LOOKS[time] ? time : 'day'; let err = null, ok = false; for (const k of [want, ...['sunset', 'night', 'day'].filter((x) => x !== want)]) { try { await this.set(k); ok = true; break; } catch (e) { err = e; } } if (!ok) throw err; this.ready = true; this.prog(1); return this;
  }
  /* أعلى أرض حول نقطة (متر فوق البحر، والبحر صفر). y ارتفاعك: تحت قوس الصخر تقدر تمر */
  ground(x, z, y = 999) {
    const q = this.J.arch; let top = 0; if (q) { const dx = x - q.c[0], dz = z - q.c[1], a = Math.abs(dx * q.u[0] + dz * q.u[1]), v = Math.abs(dz * q.u[0] - dx * q.u[1]); if (a < 96 && v < 30) { const k = a / 92, h = 110 * Math.sqrt(Math.max(0, 1 - k * k)); if (y > 66) top = h; else if (a > 42) top = h; } }
    return Math.max(top, this.ground0(x, z));
  }
  ground0(x, z) { const n = 512, a = (x + SIZE / 2) / 16 - 0.5, b = (z + SIZE / 2) / 16 - 0.5, i = Math.floor(a), j = Math.floor(b); if (i < 0 || j < 0 || i >= n - 1 || j >= n - 1) return 0; const s = a - i, t = b - j, H = this.H, q = j * n + i; return Math.max(0, (H[q] * (1 - s) + H[q + 1] * s) * (1 - t) + (H[q + n] * (1 - s) + H[q + n + 1] * s) * t); }
  /* شجر: كل شجرة ٣ صور متقاطعة (من الجنب مرتين ومن فوق). بعيد؟ تختفي وتبقى نقطتها المرسومة بالأرض */
  trees(b, n, map) {
    const g = new THREE.InstancedBufferGeometry(), p = [], uv = [], ix = []; const q = (f) => { const o = p.length / 3; for (const [a, c] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { f(a - 0.5, c); uv.push(a, c); } ix.push(o, o + 1, o + 2, o, o + 2, o + 3); };
    q((a, c) => p.push(a, c, 0)); q((a, c) => p.push(0, c, a)); q((a, c) => p.push(a, 2, 0.5 - c)); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
    const a = new THREE.InstancedInterleavedBuffer(new Uint16Array(b.buffer), 12), u8 = new THREE.InstancedInterleavedBuffer(b, 24); g.setAttribute('ip', new A(a, 3, 0, false)); g.setAttribute('ik', new A(u8, 3, 6, false)); for (let k = 0; k < 3; k++) g.setAttribute('l' + k, new A(u8, 3, 12 + k * 4, true)); g.instanceCount = n;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...this.C, uMap: u(map) }, vertexShader: TREE_V, fragmentShader: TREE_F, side: THREE.DoubleSide, fog: false })); m.frustumCulled = false; m.renderOrder = 9; this.tree = m; this.group.add(m);
  }
  /* غيوم: كل غيمة صورة من حجمها الحقيقي، ونبدّل الصورة حسب مكانك من الشمس */
  clouds() {
    let s = 9173; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, L = (this.cl = []), N = 54; for (let i = 0; i < N; i++) { const far = i > 33, a = i * 2.39996 + r(), d = far ? 4600 + r() * 5200 : 500 + Math.sqrt(r()) * 4200, w = far ? 1500 + r() * 1900 : 420 + r() * 820; L.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, y: (far ? 700 + r() * 900 : 560 + r() * 420), w, k: (r() * 4) | 0, d: 0 }); }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.ca = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); this.cb = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); g.setAttribute('ip', this.ca); g.setAttribute('ik', this.cb); g.instanceCount = N; this.clU = u(null);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...this.C, uMap: this.clU }, vertexShader: CLOUD_V, fragmentShader: CLOUD_F, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide, fog: false })); m.frustumCulled = false; m.renderOrder = 45; this.cloud = m; this.group.add(m); this._cs = 1;
  }
  sortClouds(c, dt) {
    for (const q of this.cl) { q.x += 2.6 * dt; if (q.x > 9500) q.x -= 19000; } if ((this._cs += dt) < 0.4) return; this._cs = 0; for (const q of this.cl) q.d = (q.x - c.x) ** 2 + (q.z - c.z) ** 2 + (q.y - c.y) ** 2; this.cl.sort((a, b) => b.d - a.d); this.cl.forEach((q, i) => { this.ca.setXYZW(i, q.x, q.y, q.z, q.w); this.cb.setX(i, q.k); }); this.ca.needsUpdate = this.cb.needsUpdate = true;
  }
  /* نوارس: سرب يطير معك جنب الجناح، وأسراب تلف على الساحل */
  birds() {
    const p = [], c = [], f = [], W = [0.93, 0.93, 0.94], G = [0.5, 0.52, 0.56], K = [0.05, 0.05, 0.06], t = (a, b, d, x, fa = 0, fb = 0, fd = 0) => { p.push(...a, ...b, ...d); for (let i = 0; i < 3; i++) c.push(...(Array.isArray(x[0]) ? x[i] : x)); f.push(fa, fb, fd); };
    const nose = [0, 0, -0.3], tail = [0, 0.01, 0.3], top = [0, 0.07, -0.05], bot = [0, -0.07, -0.02], L = [-0.06, 0, -0.02], R = [0.06, 0, -0.02]; t(nose, L, top, W); t(nose, top, R, W); t(tail, top, L, W); t(tail, R, top, W); t(nose, bot, L, W); t(nose, R, bot, W); t(tail, L, bot, W); t(tail, bot, R, W); t(nose, [0.012, -0.01, -0.38], [-0.012, -0.01, -0.38], [0.8, 0.5, 0.1]); t(tail, [-0.07, 0.01, 0.43], [0.07, 0.01, 0.43], W);
    /* الجناح: أربع قطع، يضيق وينحني لورا، وطرفه أسود */
    const WG = [[0.04, -0.13, 0.07], [0.22, -0.19, 0.03], [0.42, -0.17, 0.01], [0.62, -0.09, 0.03], [0.8, 0.05, 0.07]]; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const [x0, a0, b0] = WG[i], [x1, a1, b1] = WG[i + 1], y0 = 0.03 + 0.02 * Math.sin(x0 * 3), y1 = 0.03 + 0.02 * Math.sin(x1 * 3), a = [s * x0, y0, a0], b = [s * x0, y0, b0], m = [s * x1, y1, a1], n = [s * x1, y1, b1], q = i === 3 ? K : G, e = i === 2 ? K : q; t(a, m, b, [q, e, q], x0 / 0.8, x1 / 0.8, x0 / 0.8); t(b, m, n, [q, e, e], x0 / 0.8, x1 / 0.8, x1 / 0.8); }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('col', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('fl', new THREE.Float32BufferAttribute(f, 1)); const N = 26; this.bi = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); this.bi.setUsage(THREE.DynamicDrawUsage); this.bj = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2); this.bj.setUsage(THREE.DynamicDrawUsage); g.setAttribute('ip', this.bi); g.setAttribute('ik', this.bj); g.instanceCount = N; this.bd = []; for (let i = 0; i < N; i++) this.bd.push({ a: i * 1.7, s: 1 + ((i * 7) % 5) * 0.08, x: 0, y: 0, z: 0, on: false });
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.C, vertexShader: BIRD_V, fragmentShader: OBJ_F, side: THREE.DoubleSide, fog: false })); m.frustumCulled = false; m.renderOrder = 10; this.bird = m; this.group.add(m);
  }
  flock(dt, c, h, v) {
    const t = this.t, HO = [[0, 0, 26], [1180, -1620, 34], [-420, 1330, 22]], fx = Math.sin(h), fz = Math.cos(h);
    this.bd.forEach((b, i) => {
      let x, y, z, w; if (i < 8) { /* جنبك: شكل سبعة، يقربون ويبعدون */ const s = i % 2 ? 1 : -1, r = 1 + (i >> 1), sd = s * (5.2 + r * 2.6 + Math.sin(t * 0.31 + i) * 0.9), fw = 9 - r * 2.3 + Math.sin(t * 0.23 + i * 2) * 1.6; x = c.x + fx * fw - fz * sd; z = c.z + fz * fw + fx * sd; y = c.y - 0.9 + Math.sin(t * 0.47 + i * 1.3) * 0.7 - r * 0.15; w = Math.atan2(-fx, -fz); const d = Math.hypot(b.x - x, b.z - z), k = !b.on || d > 200 ? 1 : 1 - Math.exp(-2.2 * dt); b.on = true; b.x += (x - b.x) * k + (k < 1 ? fx * v * dt * (1 - k) : 0); b.z += (z - b.z) * k + (k < 1 ? fz * v * dt * (1 - k) : 0); b.y += (y - b.y) * k; b.h = w; }
      else { const H = HO[i % 3], r = 24 + ((i * 13) % 34), q = t * (7.5 / r) + b.a * 2.1; b.x = H[0] + Math.cos(q) * r; b.z = H[1] + Math.sin(q) * r; b.y = H[2] + ((i * 5) % 9) + Math.sin(t * 0.3 + i) * 2; b.h = Math.atan2(Math.sin(q), -Math.cos(q)); }
      this.bi.setXYZW(i, b.x, b.y, b.z, b.h); const gl = Math.sin(t * 0.37 + i * 2.1); this.bj.setXY(i, t * 6.2 + i * 1.9, gl > 0.2 ? 0.16 : 0.62);
    }); this.bi.needsUpdate = this.bj.needsUpdate = true;
  }
  /* قوارب شراعية تمشي على مهلها، وخط ماء وراها */
  boats() {
    const p = [], c = [], t = (a, b, d, x) => { p.push(...a, ...b, ...d); for (let i = 0; i < 3; i++) c.push(...x); }, q = (a, b, d, e, x) => { t(a, b, d, x); t(a, d, e, x); }, W = [0.86, 0.85, 0.82], D = [0.3, 0.17, 0.08], N = [0.03, 0.06, 0.12], S = [0.92, 0.9, 0.85], F = [0.75, 0.16, 0.08];
    const H = [[0, 1.1, -5.6], [1.15, 0.95, -2.6], [1.5, 0.85, 0.6], [1.25, 0.85, 4.4]], K = [[0, -0.3, -4.9], [0.5, -0.3, -2.4], [0.75, -0.3, 0.6], [0.7, -0.2, 4.2]]; for (const s of [1, -1]) for (let i = 0; i < 3; i++) { const m = (v) => [v[0] * s, v[1], v[2]], a = m(H[i]), b = m(H[i + 1]), d = m(K[i + 1]), e = m(K[i]), am = a.map((v, k) => v * 0.45 + e[k] * 0.55), bm = b.map((v, k) => v * 0.45 + d[k] * 0.55); q(a, b, bm, am, W); q(am, bm, d, e, N); q(a, b, [0, b[1], b[2]], [0, a[1], a[2]], D); } q([1.25, 0.85, 4.4], [-1.25, 0.85, 4.4], [-0.7, -0.2, 4.2], [0.7, -0.2, 4.2], W);
    q([-0.7, 1.35, -1.2], [0.7, 1.35, -1.2], [0.8, 1.35, 1.8], [-0.8, 1.35, 1.8], W); for (const s of [-1, 1]) q([0.75 * s, 0.85, -1.2], [0.75 * s, 1.35, -1.2], [0.8 * s, 1.35, 1.8], [0.8 * s, 0.85, 1.8], W); q([-0.05, 0.9, -0.9], [0.05, 0.9, -0.9], [0.04, 13, -0.9], [-0.04, 13, -0.9], D);
    const sail = (a, b, d, bu) => { const n = 5; for (let i = 0; i < n; i++) { const L = (k, e) => a.map((v, j) => (v * (1 - e) + b[j] * e) * (1 - k) + d[j] * k + (j === 0 ? bu * Math.sin(PI * e) * (1 - k) * (0.4 + k) : 0)); q(L(i / n, 0), L(i / n, 0.5), L((i + 1) / n, 0.5), L((i + 1) / n, 0), i === 3 ? F : S); q(L(i / n, 0.5), L(i / n, 1), L((i + 1) / n, 1), L((i + 1) / n, 0.5), i === 3 ? F : S); } }; sail([0, 1.9, -0.75], [0, 1.9, 4.3], [0, 12.6, -0.75], 0.85); sail([0, 1.4, -5.3], [0, 1.7, -1.1], [0, 11.2, -1], 0.7);
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('col', new THREE.Float32BufferAttribute(c, 3)); this.bt = [[240, 420, 0.4], [-380, 640, 2.2], [620, -760, 1.1], [860, 250, 3.9], [-980, 1180, 5.1], [180, -380, 2.8], [1400, 1250, 0.9], [-700, -1560, 4.4], [1650, -2050, 1.9]].map(([x, z, h]) => ({ x, z, h, x0: x, z0: z })); const n = this.bt.length; this.bo = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); g.setAttribute('ip', this.bo); g.instanceCount = n;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.C, vertexShader: BOAT_V, fragmentShader: OBJ_F, side: THREE.DoubleSide, fog: false })); m.frustumCulled = false; m.renderOrder = 31; this.boat = m;
    const w = new THREE.InstancedBufferGeometry(), wp = new THREE.PlaneGeometry(1, 1, 1, 6); wp.rotateX(-PI / 2); wp.translate(0, 0, 0.5); w.index = wp.index; w.attributes.position = wp.attributes.position; w.attributes.uv = wp.attributes.uv; w.setAttribute('ip', this.bo); w.instanceCount = n; const wm = new THREE.Mesh(w, new THREE.ShaderMaterial({ uniforms: this.C, vertexShader: WAKE_V, fragmentShader: WAKE_F, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -40, fog: false })); wm.frustumCulled = false; wm.renderOrder = 32; this.group.add(wm, m);
  }
  sail(dt) { const t = this.t; this.bt.forEach((b, i) => { b.h += Math.sin(t * 0.05 + i * 2) * 0.012 * dt; const dx = b.x0 - b.x, dz = b.z0 - b.z; if (Math.hypot(dx, dz) > 260) { const w = Math.atan2(-dx, -dz); let e = w - b.h; e = Math.atan2(Math.sin(e), Math.cos(e)); b.h += Math.sign(e) * 0.06 * dt; } b.x -= Math.sin(b.h) * 2.4 * dt; b.z -= Math.cos(b.h) * 2.4 * dt; if (this.ground(b.x, b.z) > 0.5) b.h += 0.3 * dt; this.bo.setXYZW(i, b.x, b.z, b.h, i * 1.3); }); this.bo.needsUpdate = true; }
  async set(k) {
    if (!LOOKS[k]) k = 'sunset'; if (this.k === k) return; const tok = (this._tok = (this._tok || 0) + 1), s = LOOKS[k], a = AIRS[k], old = this.S;
    const L = await Promise.all([tex(url(`lit-${k}.webp`), false, false, 8, false), tex(url(`sea-${k}.webp`), false, false, 1), tex(url(`cloud-${k}.webp`), false, false, 2, false), tex(VIL + `sky-${k}.webp?v=1`, true, true, 2)]); if (tok !== this._tok || this.dead) { for (const t of L) t.dispose(); return; }
    for (const t of Object.values(old)) t.dispose(); this.S = { lit: L[0], sea: L[1], cl: L[2], sky: L[3] }; const C = this.C; C.uLit.value = L[0]; this.map.value = L[1]; this.clU.value = L[2]; this.sky.uSky.value = L[3]; this.sky.uSkyRot.value = (s.su - s.az) / 360;
    const z = (s.az * PI) / 180, e = (s.el * PI) / 180; this.sun = new V3(Math.cos(z) * Math.cos(e), Math.sin(e), -Math.sin(z) * Math.cos(e)); this.sky.uMoon.value.set(this.sun.x, this.sun.y, this.sun.z, k === 'night' ? 1 : 0); this.sea.look({ sun: this.sun.toArray(), ...s.sea, hazeD: a.hz, foam: 0.7, waves: 0.6 }); if (k === 'day') this.sea.look({ shal: [0.07, 0.42, 0.42] }); else if (k === 'sunset') this.sea.look({ shal: [0.1, 0.2, 0.2] });
    C.uExpo.value = s.exp; this.sea.U.uExpo.value = 1; C.uHz.value = a.hz; C.uS.value.set(k === 'day' ? 1 : 0, k === 'sunset' ? 1 : 0, k === 'night' ? 1 : 0); C.uSun.value.copy(this.sun); C.uSunC.value.set(...a.sun); C.uTop.value.set(...a.top); C.uBot.value.set(...a.bot); C.uCs.value = a.cs; C.uGn.value = k === 'night' ? 1.9 : 1; this.k = k; this.st = s; this.update(0, null);
  }
  update(dt, cam) { this.t += dt; this.C.uTime.value = this.t; this.sea.update(dt, cam || undefined); this.sail(dt); if (cam) { const p = cam.isVector3 ? cam : cam.position; this.sortClouds(p, dt); } }
  dispose() { this.dead = true; this.sea.dispose(); for (const t of this.own) t.dispose(); for (const t of Object.values(this.S)) t.dispose(); this.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); this.group.removeFromParent(); }
}

const LAND_V = /* glsl */`attribute vec2 mx; varying vec3 vW, vN; varying vec2 vU, vM;
void main(){ vec4 w = modelMatrix * vec4(position, 1.); w.y = w.y < 0. ? w.y * 3. : w.y; vW = w.xyz; vN = normal; vU = uv; vM = mx; gl_Position = projectionMatrix * viewMatrix * w; gl_Position.z = min(gl_Position.z, gl_Position.w * .99999); }`;
const LAND_F = /* glsl */`varying vec3 vW, vN; varying vec2 vU, vM; uniform sampler2D uLit, uRk, uGr, uSd; uniform float uCs, uGn, uTime;
${HAZE} ${UNQ}
float lu(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }
void main(){
  vec3 V = vW - cameraPosition; float D = length(V); vec3 an = abs(normalize(vN)); float cf = 1. - smoothstep(.42, .78, an.y); vec3 l = unq(mix(texture2D(uLit, vU).rgb, texture2D(uLit, vU, 2.2).rgb, cf * .85)); float n1 = 1. - smoothstep(60., 420., D), n2 = 1. - smoothstep(500., 2600., D), rk = vM.x, sd = vM.y;
  /* تفاصيل الصخر من الجنب والعشب من فوق: حجمين، عشان ما يبان التكرار */
  float k = smoothstep(.38, .62, an.z / (an.x + an.z + .001)), q = smoothstep(.45, .8, an.y); vec2 a = vW.zy, b = vW.xy, t = vW.xz;
  float r1 = lu(mix(mix(texture2D(uRk, a * .045), texture2D(uRk, b * .045), k), texture2D(uRk, t * .045), q).rgb) * 7.36, r2 = lu(mix(mix(texture2D(uRk, a * .0093), texture2D(uRk, b * .0093), k), texture2D(uRk, t * .0093), q).rgb) * 7.36;
  float g1 = lu(texture2D(uGr, t * .09).rgb) * 10.84, g2 = lu(texture2D(uGr, t * .017 + .3).rgb) * 10.84, s1 = lu(texture2D(uSd, t * .16).rgb) * 2.09;
  float d1 = mix(mix(g1, r1, rk), s1, sd), d2 = mix(mix(g2, r2, rk), 1., sd); l *= mix(1., clamp(d1, .3, 2.1), n1 * .8) * mix(1., clamp(d2, .35, 2.), (1. - n1 * .5) * n2 * .75);
  if (uCs > 0.) { float c = textureLod(uRk, t / 5200. + uTime * .0004, 4.).g; l *= 1. - uCs * smoothstep(.16, .24, c); }
  gl_FragColor = vec4(l * uGn * uExpo * uDim, 1.);${FOG('D')}}`;
const ROCK_V = /* glsl */`attribute vec3 c0, c1, c2; attribute float vg; uniform vec3 uS; varying vec3 vC, vW, vN; varying float vG; void main(){ vC = c0 * uS.x + c1 * uS.y + c2 * uS.z; vG = vg; vN = normal; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; gl_Position.z = min(gl_Position.z, gl_Position.w * .99999); }`;
const ROCK_F = /* glsl */`varying vec3 vC, vW, vN; varying float vG; uniform sampler2D uRk, uGr, uRn; uniform vec3 uSun; uniform float uGn, uTime; ${HAZE} ${UNQ}
float lu(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }
vec3 tri(sampler2D t, vec3 p, vec3 w){ return texture2D(t, p.zy).rgb * w.x + texture2D(t, p.xz).rgb * w.y + texture2D(t, p.xy).rgb * w.z; }
void main(){
  vec3 V = vW - cameraPosition, N = normalize(vN), w = pow(abs(N), vec3(5.)); w /= w.x + w.y + w.z; float D = length(V), n1 = 1. - smoothstep(90., 620., D);
  float a = lu(tri(uRk, vW * vec3(.021, .017, .021), w)) * 7.36, b = lu(tri(uRk, vW * vec3(.083, .07, .083) + .37, w)) * 7.36, st = lu(texture2D(uRk, vec2((vW.x + vW.z * .8) * .019, vW.y * .0021)).rgb) * 7.36;
  vec3 al = mix(vec3(.335, .315, .275), vec3(.155, .148, .138), smoothstep(.55, 1.45, st * .7 + a * .3)); al = mix(al, vec3(.34, .245, .15), smoothstep(1.05, 1.7, a) * .45); al *= mix(1., clamp(a, .35, 1.8), .8) * mix(1., clamp(b, .4, 1.7), .25 + .5 * n1);
  float tide = vW.y + (a - 1.) * 1.6; al *= mix(.30, 1., smoothstep(1.2, 3.4, tide)); al = mix(al, vec3(.42, .39, .33), .35 * smoothstep(3., 4.4, tide) * (1. - smoothstep(4.6, 8., tide)));
  float g = lu(texture2D(uGr, vW.xz * .11).rgb) * 10.84, g2 = lu(texture2D(uGr, vW.xz * .021 + .3).rgb) * 10.84, vg = smoothstep(.28, .62, vG + (g - 1.) * .16 + (b - 1.) * .14); al = mix(al, mix(vec3(.052, .075, .022), vec3(.115, .120, .045), smoothstep(.7, 1.5, g2)) * clamp(g, .35, 1.9), vg);
  /* بروز النقش: يلقط الشمس */
  vec2 tx = (texture2D(uRn, vW.zy * vec2(.083, .07) + .37).xy - .5) * n1 + texture2D(uRn, vW.zy * vec2(.021, .017)).xy - .5, ty = (texture2D(uRn, vW.xz * .083 + .37).xy - .5) * n1 + texture2D(uRn, vW.xz * .021).xy - .5, tz = (texture2D(uRn, vW.xy * vec2(.083, .07) + .37).xy - .5) * n1 + texture2D(uRn, vW.xy * vec2(.021, .017)).xy - .5;
  vec3 nb = normalize(N + (vec3(0., tx.y, tx.x) * w.x + vec3(ty.x, 0., ty.y) * w.y + vec3(tz.x, tz.y, 0.) * w.z) * 1.5 * (1. - vg * .6)); float bump = clamp(1. + 1.15 * (dot(nb, uSun) - dot(N, uSun)), .35, 1.75);
  vec3 l = unq(vC); l = mix(vec3(lu(l)), l, .72) * mix(1., bump, 1. - smoothstep(900., 2400., D)); gl_FragColor = vec4(al * l * uGn * uExpo * uDim, 1.);${FOG('D')}}`;
const MARK_V = /* glsl */`attribute vec3 c0, c1, c2; uniform vec3 uS; varying vec3 vC, vW; void main(){ vec3 c = c0 * uS.x + c1 * uS.y + c2 * uS.z; vC = c * c * c * 4.; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const MARK_F = /* glsl */`varying vec3 vC, vW; uniform float uGn; ${HAZE} void main(){ vec3 V = vW - cameraPosition; gl_FragColor = vec4(vC * uGn * uExpo * uDim, 1.);${FOG('length(V)')}}`;
const TREE_V = /* glsl */`attribute vec3 ip, ik, l0, l1, l2; uniform vec3 uS; uniform float uTime; varying vec2 vU; varying vec3 vL, vW; varying float vT;
void main(){
  vec3 o = vec3(ip.x / 8. - 4096., ip.y / 64., ip.z / 8. - 4096.); float ty = ik.y, rn = ik.z / 255., D = distance(o, cameraPosition), k = 1. - smoothstep(900., 1250., D), S = ik.x / 16. * (ty < .5 ? 1.03 : ty < 1.5 ? 1.28 : ty < 2.5 ? .62 : 1.03) * k;
  float a = rn * 6.2832, c = cos(a), s = sin(a), tp = step(1.5, position.y); vec3 p = position; p.y = tp > .5 ? (ty < .5 ? .84 : ty < 1.5 ? .58 : .66) : p.y; p.xz = mat2(c, s, -s, c) * p.xz; p *= S; float sw = sin(uTime * 1.1 + o.x * .1 + o.z * .07) * .012 * S * clamp(p.y / max(S, .01), 0., 1.); p.x += sw;
  vU = vec2((uv.x * .96 + .02 + ty) * .25, (uv.y * .96 + .02 + (tp > .5 ? 0. : 1.)) * .5); vec3 l = l0 * uS.x + l1 * uS.y + l2 * uS.z; vL = l * l * l * 4. * (.82 + rn * .36); vT = ty; vW = o + p; gl_Position = D > 1250. ? vec4(0., 0., -2., 1.) : projectionMatrix * viewMatrix * vec4(vW, 1.);
}`;
const TREE_F = /* glsl */`varying vec2 vU; varying vec3 vL, vW; varying float vT; uniform sampler2D uMap; ${HAZE}
void main(){ vec4 t = texture2D(uMap, vU); vec2 d = fwidth(vU * vec2(1024., 512.)); float l = max(0., log2(max(d.x, d.y))); if (t.a * (1. + l * .28) < .42) discard; vec3 V = vW - cameraPosition, c = t.rgb * (vT < .5 ? vec3(.7, .74, .52) : vec3(.8, .84, .7)); gl_FragColor = vec4(c * vL * uExpo * uDim, 1.);${FOG('length(V)')}}`;
const CLOUD_V = /* glsl */`attribute vec4 ip; attribute float ik; uniform vec3 uSun; varying vec2 vU; varying vec3 vI, vW; varying float vA;
void main(){
  vec3 o = ip.xyz, e = cameraPosition - o; float D = length(e); vec2 f = normalize(e.xz + vec2(.001)), s = normalize(uSun.xz); float a = atan(f.x * s.y - f.y * s.x, dot(f, s)), t = mod((a - 3.14159265) / 1.5707963, 4.);
  float i = floor(t), w = smoothstep(.25, .75, fract(t)); vI = vec3(i, mod(i + 1., 4.), w); vec3 r = vec3(f.y, 0., -f.x), up = normalize(mix(vec3(0., 1., 0.), cross(normalize(e), r), .55)); vec3 p = o + r * position.x * ip.w + up * position.y * ip.w * .5417; vU = vec2(position.x + .5, .5 - position.y + ik) ; vW = p; vA = smoothstep(.22, .62, D / ip.w); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); gl_Position.z = min(gl_Position.z, gl_Position.w * .99999);
}`;
const CLOUD_F = /* glsl */`varying vec2 vU; varying vec3 vI, vW; varying float vA; uniform sampler2D uMap; ${HAZE} ${UNQ}
void main(){ vec2 q = vec2(clamp(vU.x, .006, .994), floor(vU.y) + clamp(fract(vU.y), .012, .988)); vec4 a = texture2D(uMap, (vec2(vI.x, 0.) + q) * .25), b = texture2D(uMap, (vec2(vI.y, 0.) + q) * .25), c = mix(vec4(unq(a.rgb), 1.) * a.a, vec4(unq(b.rgb), 1.) * b.a, vI.z); if (c.a < .004) discard; vec3 V = vW - cameraPosition; float D = length(V), f = vA * exp(-D * uHz * 1.1);
  gl_FragColor = vec4(c.rgb / c.a * uExpo * uDim, 1.);${FOG('D * .75')} gl_FragColor = vec4(gl_FragColor.rgb, 1.) * c.a * f; }`;
const LIT = /* glsl */`uniform vec3 uSun, uSunC, uTop, uBot; vec3 lit(vec3 n, vec3 v){ float d = dot(n, uSun), t = dot(n, v) < 0. ? 1. : 0.; return uSunC * (max(d, 0.) + max(-d, 0.) * .3) + mix(uBot, uTop, n.y * .5 + .5); }`;
const OBJ_F = /* glsl */`varying vec3 vC, vW; ${HAZE} ${LIT} void main(){ vec3 V = vW - cameraPosition, n = normalize(cross(dFdx(vW), dFdy(vW))); gl_FragColor = vec4(vC * lit(n, V) * uExpo * uDim, 1.);${FOG('length(V)')}}`;
const BIRD_V = /* glsl */`attribute vec4 ip; attribute vec2 ik; attribute vec3 col; attribute float fl; varying vec3 vC, vW; void main(){ vec3 p = position; float a = sin(ik.x - fl * .9) * ik.y + .12, s = sign(p.x); p.y += abs(p.x) * sin(a) * (fl > .7 ? 1.35 : 1.); p.x *= cos(a * .8); p *= .95; float c = cos(ip.w), q = sin(ip.w); p = vec3(p.x * c + p.z * q, p.y, -p.x * q + p.z * c) + ip.xyz; vC = col; vW = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`;
const BOAT_V = /* glsl */`attribute vec4 ip; attribute vec3 col; uniform float uTime; varying vec3 vC, vW; void main(){ vec3 p = position; float r = .07 + sin(uTime * .8 + ip.w) * .035, h = sin(uTime * 1.05 + ip.w * 2.) * .03; p.xy = mat2(cos(r), sin(r), -sin(r), cos(r)) * p.xy; p.yz = mat2(cos(h), sin(h), -sin(h), cos(h)) * p.yz; p *= 1.15; float c = cos(ip.z), q = sin(ip.z); p = vec3(p.x * c + p.z * q + ip.x, p.y + .15, -p.x * q + p.z * c + ip.y); vC = col; vW = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`;
const WAKE_V = /* glsl */`attribute vec4 ip; varying vec2 vU; varying vec3 vW; void main(){ vec3 p = position * vec3(1.6 + position.z * 9., 1., 62.); p.z -= 5.; float c = cos(ip.z), q = sin(ip.z); p = vec3(p.x * c + p.z * q + ip.x, .32, -p.x * q + p.z * c + ip.y); vU = vec2(uv.x * 2. - 1., 1. - uv.y); vW = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`;
const WAKE_F = /* glsl */`varying vec2 vU; varying vec3 vW; uniform float uTime; ${HAZE} ${LIT} void main(){ float e = abs(vU.x), a = (smoothstep(.55, .9, e) * (1. - smoothstep(.9, 1., e)) * .8 + (1. - smoothstep(.0, .6, e)) * .35) * pow(1. - vU.y, 1.6); a *= .55 + .45 * sin(vW.x * 1.7 + sin(vW.z * 1.3)) ; vec3 V = vW - cameraPosition; gl_FragColor = vec4(lit(vec3(0., 1., 0.), V) * .85 * uExpo * uDim, max(a, 0.) * .6);${FOG('length(V)')}}`;
