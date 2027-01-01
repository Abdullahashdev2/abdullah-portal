/* 🌅 ضوء المكان الحي: الضوء محسوب مسبقاً مفكوك لأجزاء (وهج الأفق، باقي السماء، الشمس بأربع ارتفاعات، اللمبات)،
   وهنا نجمعها بألوان السماء الحقيقية كل شوي، فالظلال والألوان تتغيّر بنعومة مع نزول الشمس. الأدوات: tools/villa/basis.py و basis_out.py */
import * as THREE from 'three';
import { MeshoptDecoder } from '../../saeq-albatal/lib/libs/meshopt_decoder.module.js';

const PT = ['gl', 'sk', 'u1', 'u4', 'u14', 'u40'], RNG = [0.6, 1.3, 1.4, 1.4, 1.4, 1.4], EL = [1.2, 4.5, 14, 42], V3 = THREE.Vector3, PI = Math.PI, STRIPS = 8;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const QV = 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const LM_F = /* glsl */`precision highp float; uniform sampler2D tB[6], tL, tK; uniform vec3 uC[6], uL; varying vec2 vU;
float h(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float g(float v){ return v * v * v; }
void main(){ vec3 c = uC[0] * g(texture2D(tB[0], vU).r) + uC[1] * g(texture2D(tB[1], vU).r); if (uC[2].r > 0.) c += uC[2] * g(texture2D(tB[2], vU).r); if (uC[3].r > 0.) c += uC[3] * g(texture2D(tB[3], vU).r); if (uC[4].r > 0.) c += uC[4] * g(texture2D(tB[4], vU).r); if (uC[5].r > 0.) c += uC[5] * g(texture2D(tB[5], vU).r);
  c += uL * g(texture2D(tL, vU).r) * texture2D(tK, vU).rgb * 2.5; gl_FragColor = vec4(pow(max(c, 0.) * .25, vec3(.333333)) + (h(gl_FragCoord.xy) - .5) / 255., 1.); }`;
const RF_F = /* glsl */`precision highp float; uniform sampler2D tA, uSky; uniform vec3 uC[6], uL; uniform float uN; varying vec2 vU;
vec3 tl(float i){ vec2 q = vec2(mod(i, 2.), floor(i * .5)), p = (vec2(vU.x * 256., (1. - vU.y) * 128.) + q * vec2(256., 128.)) / 512.; vec3 c = texture2D(tA, vec2(p.x, 1. - p.y)).rgb; return c * c * c; }
void main(){ vec3 g = tl(0.) * 2., s = tl(1.) * 2., c = uC[0] * uN * g.g + uC[1] * uN * s.g; c += (uC[2] * tl(2.).g + uC[3] * tl(3.).g + uC[4] * tl(4.).g + uC[5] * tl(5.).g) * 2. * uN + uL * tl(6.) * 12.;
  /* مكان السماء بالصورة: نحط السماء الحية نفسها */
  float e = (vU.y - .5) * 3.14159265, f = (vU.x - .5) * 6.2831853, m = smoothstep(.86, .97, g.g + s.g) * step(0., e); vec3 d = vec3(sin(f) * cos(e), sin(e), -cos(f) * cos(e)); vec3 k = textureLod(uSky, vec2(.5 - atan(-d.z, d.x) * .15915494, e * .63661977), 2.).rgb; c = mix(c, k, m);
  gl_FragColor = vec4(pow(max(c, 0.) / 12., vec3(.333333)), 1.); }`;

export class LiveLight {
  constructor(v, R, url) { this.v = v; this.one = !!(v.site.road || v.site.ship); /* انعكاس واحد لكل المناطق */ this.R = R; this.url = url; this.tx = []; this.B = [0, 1, 2, 3, 4, 5].map(() => new V3()); this.L = new V3(); this.zs = Object.keys(v.Z); this.q = []; this.ver = 0; }
  async load() {
    const v = this.v, pr = v.site.pre, url = this.url, TL = new THREE.TextureLoader(), t = (f, red) => new Promise((ok, no) => TL.load(url(f), (x) => { x.colorSpace = THREE.NoColorSpace; if (red) x.format = THREE.RedFormat; x.generateMipmaps = false; x.minFilter = THREE.LinearFilter; this.tx.push(x); ok(x); }, undefined, () => no(new Error('live ' + f))));
    const get = (f, k) => fetch(url(f)).then((r) => { if (!r.ok) throw new Error('live ' + f); return r[k](); });
    const [lm, rf, sh, vb] = await Promise.all([Promise.all(this.zs.map((z) => Promise.all([...PT, 'lp', 'lk'].map((s) => t(`${pr}b-${s}-${z}.webp`, s !== 'lk'))))), Promise.all((this.one ? ['T'] : this.zs).map((z) => t(`${pr}b-rf-${z}.webp`))), get(pr + 'b-sh.json', 'json'), get(pr + 'b-vb.bin', 'arrayBuffer'), MeshoptDecoder.ready]);
    if (v.dead) { this.dispose(); return this; } const u = (x) => ({ value: x }), o3 = () => [0, 1, 2, 3, 4, 5].map(() => new V3());
    this.S = new THREE.Scene(); this.cm = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.qd = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.qd.frustumCulled = false; this.S.add(this.qd); const mk = (f, U) => new THREE.ShaderMaterial({ uniforms: U, vertexShader: QV, fragmentShader: f, depthTest: false, depthWrite: false, fog: false, toneMapped: false });
    const rt = (w, h, a) => { const r = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }); r.texture.colorSpace = THREE.NoColorSpace; r.texture.anisotropy = a; return r; };
    this.zone = {}; this.zs.forEach((z, i) => { const b = lm[i], big = b[2].image; this.zone[z] = { rt: rt(big.width, big.height, 4), m: mk(LM_F, { tB: u(b.slice(0, 6)), tL: u(b[6]), tK: u(b[7]), uC: u(o3()), uL: u(new V3()) }), i: STRIPS, ver: -1, g: 1 }; });
    this.rf = {}; (this.one ? ['T'] : this.zs).forEach((z, i) => { const r = rt(256, 128, 1); r.texture.wrapS = THREE.RepeatWrapping; rf[i].minFilter = rf[i].magFilter = THREE.LinearFilter; this.rf[z] = { rt: r, m: mk(RF_F, { tA: u(rf[i]), uSky: v.sky.uSky, uC: u(o3()), uL: u(new V3()), uN: u(1) }) }; });
    /* ضوء النقاط (الأوراق والجبال) */
    const n = new DataView(vb).getUint32(4, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(vb, 8, n))), base = 8 + n, seen = new Set(); this.vm = [];
    v.group.traverse((o) => { const i = o.userData.vl; if (i == null || !J[i] || seen.has(o.geometry)) return; seen.add(o.geometry); const [p, l, c] = J[i], a = new Uint8Array(c * 12); MeshoptDecoder.decodeVertexBuffer(a, c, 12, new Uint8Array(vb, base + p, l)); const ib = new THREE.InterleavedBuffer(a, 12), A = THREE.InterleavedBufferAttribute; o.geometry.setAttribute('vb0', new A(ib, 4, 0, true)); o.geometry.setAttribute('vb1', new A(ib, 2, 4, true)); o.geometry.setAttribute('vbL', new A(ib, 3, 8, true)); this.vm.push(o); });
    /* مجسّات إضاءة الأشخاص */
    this.sh = sh; this.SH = sh.sk.map((p) => [p[0], ...p.slice(1).map(() => [0, 0, 0])]); return this;
  }
  on() { const v = this.v; for (const z of this.zs) { v.Z[z].uLm.value = this.zone[z].rt.texture; v.Z[z].uRf.value = this.rf[this.one ? 'T' : z].rt.texture; } v.SH = this.SH; v._gz = null; for (const o of this.vm) { const m = o.material; if (!m.defines.VLIVE) { m.defines.VLIVE = 1; m.needsUpdate = true; } } this.act = true; }
  off() { for (const o of this.vm || []) { const m = o.material; if (m.defines.VLIVE) { delete m.defines.VLIVE; m.needsUpdate = true; } } this.act = false; }
  /* ألوان هذه اللحظة لكل جزء */
  apply(H, lamp) {
    const B = this.B, e = H.sunEl, c = H.sunC; B[0].copy(H.glowC); B[1].copy(H.skyC); let a = 0, f = 0; if (e >= EL[3]) a = 3; else if (e > EL[0]) { while (a < 2 && e > EL[a + 1]) a++; f = (e - EL[a]) / (EL[a + 1] - EL[a]); } const az = Math.atan2(-H.sun.z, H.sun.x), al = sm(0.25, 0.85, Math.cos(az - H.azB * PI / 180)), lw = e < EL[0] ? 1 : 1;
    for (let i = 0; i < 4; i++) { const w = (i === a ? 1 - f : i === a + 1 ? f : 0) * al * lw; B[2 + i].copy(c).multiplyScalar(w); } const miss = (1 - al) * 0.35 * Math.max(0, Math.sin(e * PI / 180)); B[1].addScaledVector(c, miss);
    /* القمر العالي يبيّض الأرض شوي */
    if (H.moonK > 0.01) { const mz = Math.atan2(-H.moon.z, H.moon.x), ma = sm(0.2, 0.9, Math.cos(mz - H.azB * PI / 180)), k = 0.055 * H.moonK; B[H.moonEl > 25 ? 5 : 4].add(this._m = (this._m || new V3()).set(0.72, 0.86, 1.12).multiplyScalar(k * ma)); B[1].add(this._m.multiplyScalar(0.25)); }
    this.L.set(lamp, lamp, lamp); this.ver++; const day = sm(1, 16, e), nt = H.night; for (const z of this.zs) this.zone[z].g = z === 'G' ? 1 + 1.5 * day : z === 'B' ? 1 + 2.6 * day : 1; if (this.one) for (const z of this.zs) this.zone[z].g = 1; this.nt = nt;
    const U = this.v.C.uB.value; for (let i = 0; i < 6; i++) U[i].copy(B[i]).multiplyScalar(RNG[i]); this.v.C.uBL.value.copy(this.L).multiplyScalar(4);
    const S = this.sh, O = this.SH, Q = this.v.site; for (let p = 0; p < O.length; p++) { const g = (this.zone[Q.zone(O[p][0][0], O[p][0][2])] || { g: 1 }).g, l = S.lp[p]; for (let k = 1; k < 10; k++) { const q = O[p][k]; q[0] = l[k][0] * lamp; q[1] = l[k][1] * lamp; q[2] = l[k][2] * lamp; for (let i = 0; i < 6; i++) { const x = S[PT[i]][p][k] * g, b = B[i]; q[0] += x * b.x; q[1] += x * b.y; q[2] += x * b.z; } } }
    for (const k in this.rf) { const r = this.rf[k], u = r.m.uniforms; for (let i = 0; i < 6; i++) u.uC.value[i].copy(B[i]); u.uL.value.copy(this.L); u.uN.value = (this.zone[k] || { g: 1 }).g; this.draw(r.rt, r.m); }
  }
  /* كل فريم شريحة وحدة من خريطة، فما يحس فيها الجوال */
  step(n = 1, zone) {
    const Z = this.zone; let k = this.cur && Z[this.cur].i < STRIPS ? this.cur : null; while (n-- > 0) {
      if (!k) { const O = zone && Z[zone] ? [zone, ...this.zs] : this.zs; k = O.find((z) => Z[z].ver !== this.ver) || null; if (!k) return false; const q = Z[k]; q.i = 0; q.ver = this.ver; const u = q.m.uniforms; for (let i = 0; i < 6; i++) u.uC.value[i].copy(this.B[i]).multiplyScalar(RNG[i] * q.g); u.uL.value.copy(this.L).multiplyScalar(4); this.cur = k; }
      const q = Z[k], t = q.rt, h = t.height; t.scissorTest = true; t.scissor.set(0, Math.floor((q.i * h) / STRIPS), t.width, Math.ceil(h / STRIPS)); q.i++; t.texture.generateMipmaps = q.i >= STRIPS || !q.ok; this.draw(t, q.m); q.ok = true; if (q.i >= STRIPS) k = null; } return true;
  }
  all() { while (this.step(1)); }
  draw(rt, m) { const R = this.R, t0 = R.getRenderTarget(), ac = R.autoClear, xr = R.xr.enabled; this.qd.material = m; R.xr.enabled = false; R.autoClear = false; try { R.setRenderTarget(rt); R.render(this.S, this.cm); } finally { R.setRenderTarget(t0); R.autoClear = ac; R.xr.enabled = xr; } }
  dispose() { this.off(); for (const t of this.tx) t.dispose(); for (const k in this.zone || {}) { this.zone[k].rt.dispose(); this.zone[k].m.dispose(); } for (const k in this.rf || {}) { this.rf[k].rt.dispose(); this.rf[k].m.dispose(); } for (const o of this.vm || []) for (const a of ['vb0', 'vb1', 'vbL']) o.geometry.deleteAttribute(a); if (this.qd) this.qd.geometry.dispose(); }
}
