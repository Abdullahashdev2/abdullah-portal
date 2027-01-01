// لحاف حقيقي فوق اثنين بالسرير: قماش من ١٢٠٠ نقطة ينزل على رجولهم وخصورهم (ارتفاعه من عظامهم الحقيقية)، ويتدلى من جوانب السرير.
// ينسحب عليهم بنعومة لما يستلقون، ويرجع لطرف السرير لما يقومون.
import * as THREE from 'three';

const NX = 52, NZ = 42, HX = 0.86, DROP = 0.34, FOOT = 1.07, TOP = 0.545, SLOPE = 1.25;
const V3 = THREE.Vector3, _p = new V3(), _q = new V3(), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (k, dt) => 1 - Math.exp(-k * dt), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/* العظم من ، إلى ، ونصف سماكة كل طرف (متر) */
const SEG = [['Pelvis', 'Spine1', 0.15, 0.14, 1]]; for (const s of ['L', 'R']) SEG.push(['Pelvis', s + '_Thigh', 0.15, 0.13, 1], [s + '_Thigh', s + '_Calf', 0.125, 0.085, 1], [s + '_Calf', s + '_Foot', 0.085, 0.07, 1], [s + '_Foot', s + '_Toe0', 0.08, 0.085, 2.2]);
const CUF = [-0.035, 0.012, 0.026, 0.03, 0.028, 0.02, 0.004];
const rnd = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };

export class Blanket {
  constructor(scene, base) {
    this.scene = scene; this.u = 0; this.on = false; this.acc = 0; this.busy = true; this.base = base;
    const n = (NX + 1) * (NZ + 1), g = this.g = new THREE.BufferGeometry(), uv = new Float32Array(n * 2), col = new Float32Array(n * 3), ix = []; this.P = new Float32Array(n * 3);
    this.sx = new Float32Array(NX + 1); for (let i = 0; i <= NX; i++) this.sx[i] = (i / NX * 2 - 1) * (HX + DROP);
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { const k = j * (NX + 1) + i, c = j < 7 ? 1.28 : 1; uv[k * 2] = this.sx[i] / 1.5; uv[k * 2 + 1] = j / NZ * 1.7 / 1.5; col[k * 3] = c; col[k * 3 + 1] = c; col[k * 3 + 2] = c; if (i < NX && j < NZ) ix.push(k, k + NX + 1, k + 1, k + 1, k + NX + 1, k + NX + 2); }
    g.setAttribute('position', new THREE.BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(ix);
    this.h = new Float32Array(n); this.t = new Float32Array(n).fill(TOP); this.r = new Float32Array(n); this.z = new Float32Array(NZ + 1); this.cap = new Float32Array(40 * 8); this.nc = 0;
    this.m = new THREE.MeshStandardMaterial({ color: '#e4ddd0', roughness: 0.9, vertexColors: true, side: THREE.DoubleSide });
    const TL = new THREE.TextureLoader(), T = (f, c) => { const t = TL.load(base + f, () => { this.m.needsUpdate = true; }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (c) t.colorSpace = THREE.SRGBColorSpace; return t; };
    this.m.normalMap = T('m-duvet-n.webp'); this.m.normalScale = new THREE.Vector2(1, 1);
    /* القماش أقرب للعين بـ٤ سم بحساب العمق بس: لو طلع طرف جسم أو بطانية السرير من تحته بسنتي ما يبان */
    this.m.onBeforeCompile = (S) => { S.vertexShader = S.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 q = projectionMatrix * vec4(mvPosition.xyz * (1. - min(.045 / length(mvPosition.xyz), .5)), 1.); gl_Position.z = q.z / q.w * gl_Position.w; }'); };
    this.m.customProgramCacheKey = () => 'blanket1';
    this.o = new THREE.Mesh(g, this.m); this.o.frustumCulled = false; this.o.visible = false; this.o.name = 'blanket'; scene.add(this.o);
  }
  /* يجمع أنصاف السماكة وأماكن العظام بإحداثيات السرير */
  bones(bed, avs) {
    const c = Math.cos(bed.r), s = Math.sin(bed.r), C = this.cap; let n = 0;
    for (const av of avs) {
      const B = av && av.real && av.real.bones; if (!B || !(av.lieK > 0.5)) continue;
      for (const [a, b, ra, rb, ex] of SEG) {
        const A = B['Bip01_' + a], E = B['Bip01_' + b]; if (!A || !E) continue; A.getWorldPosition(_p); E.getWorldPosition(_q); if (ex > 1) _q.lerpVectors(_p, _q, ex);
        const k = n++ * 8, px = _p.x - bed.x, pz = _p.z - bed.z, qx = _q.x - bed.x, qz = _q.z - bed.z;
        C[k] = px * c - pz * s; C[k + 1] = _p.y; C[k + 2] = px * s + pz * c; C[k + 3] = ra + 0.014; C[k + 4] = qx * c - qz * s; C[k + 5] = _q.y; C[k + 6] = qx * s + qz * c; C[k + 7] = rb + 0.014;
      }
    }
    this.nc = n;
  }
  /* الارتفاع المطلوب: فوق الأجسام، والقماش مشدود بينها (ميلانه له حد)، بعدها تنعيم */
  solve() {
    const W = NX + 1, T = this.t, R = this.r, C = this.cap, z = this.z, dx = this.sx[1] - this.sx[0], dz = Math.max(0.004, z[1] - z[0]);
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
      const x = clamp(this.sx[i], -HX, HX), zz = Math.min(z[j], FOOT - 0.02); let y = TOP + 0.05 * ss(0.05, 0.3, zz);
      for (let n = 0; n < this.nc; n++) {
        const k = n * 8, ex = C[k + 4] - C[k], ez = C[k + 6] - C[k + 2], l = ex * ex + ez * ez, t = l > 1e-7 ? clamp(((x - C[k]) * ex + (zz - C[k + 2]) * ez) / l, 0, 1) : 0, r = C[k + 3] + (C[k + 7] - C[k + 3]) * t, ax = x - C[k] - ex * t, az = zz - C[k + 2] - ez * t, d = ax * ax + az * az;
        if (d < r * r) { const v = C[k + 1] + (C[k + 5] - C[k + 1]) * t + Math.sqrt(r * r - d); if (v > y) y = v; }
      }
      T[j * W + i] = R[j * W + i] = y;
    }
    const a = SLOPE * dx, b = SLOPE * dz;
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { const k = j * W + i; if (i && T[k - 1] - a > T[k]) T[k] = T[k - 1] - a; if (j && T[k - W] - b > T[k]) T[k] = T[k - W] - b; }
    for (let j = NZ; j >= 0; j--) for (let i = NX; i >= 0; i--) { const k = j * W + i; if (i < NX && T[k + 1] - a > T[k]) T[k] = T[k + 1] - a; if (j < NZ && T[k + W] - b > T[k]) T[k] = T[k + W] - b; }
    for (let it = 0; it < 4; it++) for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { const k = j * W + i, l = i ? T[k - 1] : T[k], r = i < NX ? T[k + 1] : T[k], u = j ? T[k - W] : T[k], d = j < NZ ? T[k + W] : T[k]; T[k] = Math.max(R[k], (T[k] * 2 + l + r + u + d) / 6); }
  }
  update(dt, bed, avs, want) {
    const go = !!(want && bed && avs.every((a) => a && a.real && a.lieK > 0.97)); this.u += ((go ? 1 : 0) - this.u) * ease(go ? 1.5 : 3.2, dt);
    if (this.u < 0.02 && !go) { if (this.o.visible) this.o.visible = false; this.u = 0; this.ini = false; return; }
    if (!bed) { this.o.visible = false; return; }
    const o = this.o, W = NX + 1, CL = this.g.attributes.color.array, P = this.P, z = this.z; o.visible = true; o.position.set(bed.x, 0, bed.z); o.rotation.y = bed.r;
    const e = this.u, zf = 0.9 - 1.24 * e, ze = FOOT + 0.3; for (let j = 0; j <= NZ; j++) z[j] = zf + (ze - zf) * (j / NZ);
    if ((this.acc -= dt) <= 0 || !this.ini) { this.acc = 0.07; this.bones(bed, avs); this.solve(); }
    const q = this.ini ? ease(9, dt) : 1; this.ini = true;
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
      const k = j * W + i, s = this.sx[i], as = Math.abs(s), sd = Math.sign(s), h = this.h[k] += (this.t[k] - this.h[k]) * q;
      let x = s, y = h, zz = z[j]; const ov = as - HX, of = zz - FOOT;
      /* طيات خفيفة: متعرجة على طول الجسم، وأعمق بالأطراف المتدلية */
      const fo = Math.sin(s * 11 + Math.sin(zz * 5.1) * 1.3) * 0.5 + Math.sin(s * 23 + zz * 7 + 1.7) * 0.25 + (rnd(i, j) - 0.5) * 0.1; y += 0.005 * fo;
      if (ov > 0) { const r = 0.05, a = Math.min(ov / r, 1.5708), dn = Math.max(0, ov - r * 1.5708); x = sd * (HX + r * Math.sin(a) + dn * 0.05 + Math.sin(zz * 13 + sd) * 0.022 * ss(0, 0.2, dn)); y -= r * (1 - Math.cos(a)) + dn; }
      if (of > 0) { const r = 0.05, a = Math.min(of / r, 1.5708), dn = Math.max(0, of - r * 1.5708); zz = FOOT + r * Math.sin(a) + 0.03 + dn * 0.1 + Math.sin(s * 12) * 0.02 * ss(0, 0.15, dn); y -= r * (1 - Math.cos(a)) + dn; if (ov > 0) { x *= 1 - Math.min(0.06, dn * 0.2); y = Math.min(y, h - Math.max(ov, of)); } }
      /* طية الطرف عند الخصر: لفّة سميكة */
      if (j < 7) { y += CUF[j]; if (j === 0) zz += 0.025; }
      /* تظليل: المنخفض بين الطيات أغمق (نفس ظل التلامس) */
      if (i && i < NX && j && j < NZ) { const H = this.h, v = (H[k - 1] + H[k + 1] + H[k - W] + H[k + W]) * 0.25 - h, c = (j < 7 ? 1.28 : 1) * clamp(1 - v * 26, 0.62, 1.08); CL[k * 3] = c; CL[k * 3 + 1] = c; CL[k * 3 + 2] = c * 0.99; }
      P[k * 3] = x; P[k * 3 + 1] = Math.max(0.05, y); P[k * 3 + 2] = zz;
    }
    this.g.attributes.position.needsUpdate = true; this.g.attributes.color.needsUpdate = true; this.g.computeVertexNormals();
  }
  dispose() { this.o.removeFromParent(); this.g.dispose(); if (this.m.normalMap) this.m.normalMap.dispose(); this.m.dispose(); }
}
