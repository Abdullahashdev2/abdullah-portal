/* 🐉 تنين إجرائي (عالم «عرش التنانين» w18): جسم واحد بعظام (SkinnedMesh) = ٣ أوامر رسم بس لكل تنين.
   الجسم أنبوب متصل من طرف الذيل لين الخشم، أجنحة بغشاء يتمدد مع العظام، قرون، فك يفتح، أشواك بلّور كهرماني تضوي، رجلين.
   الحركة كلها بالثواني (dt): رفرفة، تموّج الذيل، تنفّس الضوء، الرقبة تلحق الهدف.
   نفس النموذج للحارس الكبير و«تنانين الرماد» الصغار (يختلف الحجم والألوان). كل الأشكال من مكعبات/مخاريط مبنية يدوياً — ما فيه ملفات خارجية. */
import * as THREE from 'three';
import { glowSprite } from './fx.js';

const V = THREE.Vector3;
const TAU = Math.PI * 2;
const own = (m) => { m.userData.own = true; return m; };

/* عقد العمود الفقري: [z, y, نصف العرض, نصف الارتفاع, العظمة] — الأرض على y = −2.6 */
const SPINE = [
  [-9.6, -0.15, 0.05, 0.05, 't9'], [-8.7, -0.22, 0.13, 0.12, 't9'], [-7.8, -0.24, 0.21, 0.19, 't8'], [-6.9, -0.2, 0.29, 0.27, 't7'],
  [-6.0, -0.12, 0.37, 0.35, 't6'], [-5.1, -0.03, 0.46, 0.44, 't5'], [-4.2, 0.06, 0.57, 0.55, 't4'], [-3.4, 0.13, 0.7, 0.68, 't3'],
  [-2.7, 0.18, 0.84, 0.8, 't2'], [-1.9, 0.22, 1.0, 0.95, 'hip'], [-0.9, 0.18, 1.16, 1.08, 'belly'], [0.2, 0.22, 1.24, 1.14, 'root'],
  [1.3, 0.42, 1.08, 1.04, 'chest'], [2.25, 0.8, 0.76, 0.78, 'n1'], [3.0, 1.3, 0.6, 0.62, 'n2'], [3.65, 1.85, 0.52, 0.54, 'n3'],
  [4.25, 2.35, 0.49, 0.5, 'n4'], [4.85, 2.65, 0.64, 0.58, 'head'], [5.6, 2.72, 0.6, 0.5, 'head'], [6.35, 2.6, 0.45, 0.36, 'head'],
  [7.05, 2.45, 0.3, 0.24, 'head'], [7.5, 2.36, 0.12, 0.11, 'head'],
];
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

/* ---------- بناء الشكل (مرة وحدة لكل نوع) ---------- */
export function makeDragonKind(o = {}) {
  const C = (h) => new THREE.Color(h);
  const top = C(o.body ?? 0x2a1f24), belly = C(o.belly ?? 0x8a5a3c), horn = C(o.horn ?? 0xd9c9a8), wingIn = C(o.wingIn ?? 0x3a1712), wingOut = C(o.wingOut ?? 0xb8452a), bone = C(o.bone ?? 0x231a1e);
  const defs = boneDefs(), BI = {}; defs.forEach((d, i) => (BI[d[0]] = i));
  const rest = {}; defs.forEach((d) => (rest[d[0]] = new V(...d[2])));
  const G = [[], [], []].map(() => ({ p: [], c: [], si: [], sw: [] }));
  const tri = (g, a, b, c, ca, cb, cc, wa, wb, wc) => {
    const T = G[g]; for (const [p, col, w] of [[a, ca, wa], [b, cb, wb], [c, cc, wc]]) {
      T.p.push(p.x, p.y, p.z); T.c.push(col.r, col.g, col.b);
      const w0 = typeof w === 'string' ? [[w, 1]] : w; T.si.push(BI[w0[0][0]], w0[1] ? BI[w0[1][0]] : 0, 0, 0); T.sw.push(w0[0][1], w0[1] ? w0[1][1] : 0, 0, 0);
    }
  };
  /* منشور/مخروط مدبّب بين نقطتين (عظم جناح، قرن، شوكة، فخذ) */
  const prism = (g, p0, p1, r0, r1, n, col0, col1, w0, w1 = w0, sq = 1) => {
    const ax = p1.clone().sub(p0).normalize(), up = Math.abs(ax.y) > 0.9 ? new V(1, 0, 0) : new V(0, 1, 0);
    const u = new V().crossVectors(ax, up).normalize(), v = new V().crossVectors(u, ax).normalize();
    const ring = (c, r) => { const out = []; for (let i = 0; i < n; i++) { const a = (i / n) * TAU; out.push(c.clone().addScaledVector(u, Math.cos(a) * r).addScaledVector(v, Math.sin(a) * r * sq)); } return out; };
    const A = ring(p0, r0), B = r1 > 0.001 ? ring(p1, r1) : null;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      if (B) { tri(g, A[i], B[i], A[j], col0, col1, col0, w0, w1, w0); tri(g, B[i], B[j], A[j], col1, col1, col0, w1, w1, w0); tri(g, B[j], B[i], p1, col1, col1, col1, w1, w1, w1); }
      else tri(g, A[i], p1, A[j], col0, col1, col0, w0, w1, w0);
      tri(g, A[j], p0, A[i], col0, col0, col0, w0, w0, w0);
    }
  };
  /* ١) الجسم: أنبوب متصل — كل حلقة على عظمتها، والخطوط بينها تتمدد بنعومة لما ينثني */
  const R = 8, rings = SPINE.map(([z, y, rx, ry, b], idx) => {
    const pts = [], cols = [], isHead = b === 'head' || b === 'jaw';
    for (let k = 0; k < R; k++) {
      const a = (k / R) * TAU, ca = Math.cos(a); let yy = ry * ca;
      if (k === 0 && !isHead) yy *= 1.28; /* خط الظهر حاد */
      if (ca < -0.4) yy *= 0.86; /* البطن مسطّح شوي */
      pts.push(new V(rx * Math.sin(a) * (isHead && ca < 0 ? 0.9 : 1), y + yy, z + (k === 0 ? -0.08 : 0)));
      const kb = THREE.MathUtils.smoothstep(-ca, -0.1, 0.75), dark = 1 - 0.25 * Math.max(0, -idx + 4) / 4;
      cols.push(top.clone().lerp(belly, kb).multiplyScalar(dark * (0.92 + 0.12 * ((k * 7 + idx * 3) % 5) / 4)));
    }
    return { pts, cols, b };
  });
  for (let i = 0; i < rings.length - 1; i++) {
    const A = rings[i], B = rings[i + 1];
    for (let k = 0; k < R; k++) { const j = (k + 1) % R; tri(0, A.pts[k], B.pts[k], A.pts[j], A.cols[k], B.cols[k], A.cols[j], A.b, B.b, A.b); tri(0, B.pts[k], B.pts[j], A.pts[j], B.cols[k], B.cols[j], A.cols[j], B.b, B.b, A.b); }
  }
  { const A = rings[0], tip = new V(0, -0.12, -10.2); for (let k = 0; k < R; k++) tri(0, A.pts[(k + 1) % R], tip, A.pts[k], A.cols[k], top, A.cols[k], 't9', 't9', 't9'); }
  { const A = rings[rings.length - 1], tip = new V(0, 2.3, 7.75); for (let k = 0; k < R; k++) tri(0, A.pts[k], tip, A.pts[(k + 1) % R], A.cols[k], top, A.cols[k], 'head', 'head', 'head'); }
  /* ٢) الراس: فك سفلي، قرون، حواجب، أسنان */
  { const jw = (z, y, w, h) => [new V(-w, y, z), new V(w, y, z), new V(w * 0.8, y - h, z), new V(-w * 0.8, y - h, z)];
    const J = [jw(4.95, 2.4, 0.5, 0.34), jw(5.9, 2.35, 0.44, 0.3), jw(6.8, 2.25, 0.3, 0.2), jw(7.35, 2.2, 0.14, 0.1)];
    for (let i = 0; i < J.length - 1; i++) for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; tri(0, J[i][k], J[i + 1][k], J[i][j], belly, belly, belly, 'jaw', 'jaw', 'jaw'); tri(0, J[i + 1][k], J[i + 1][j], J[i][j], belly, belly, belly, 'jaw', 'jaw', 'jaw'); }
    const tq = J[3]; tri(0, tq[0], tq[1], tq[2], belly, belly, belly, 'jaw', 'jaw', 'jaw'); tri(0, tq[0], tq[2], tq[3], belly, belly, belly, 'jaw', 'jaw', 'jaw');
    /* داخل الحلق: يضوي لما يفتح فمه */
    tri(1, new V(-0.4, 2.42, 5.1), new V(0.4, 2.42, 5.1), new V(0, 2.4, 6.9), horn, horn, horn, 'jaw', 'jaw', 'jaw');
    for (const s of [-1, 1]) {
      for (let i = 0; i < 5; i++) { const z = 5.4 + i * 0.42, w = 0.42 - i * 0.06; prism(0, new V(s * w, 2.44 - i * 0.03, z), new V(s * w * 0.95, 2.66 - i * 0.03, z + 0.05), 0.05, 0, 4, horn, horn, 'jaw'); prism(0, new V(s * (w + 0.03), 2.5 - i * 0.03, z + 0.2), new V(s * (w + 0.02), 2.3 - i * 0.03, z + 0.24), 0.05, 0, 4, horn, horn, 'head'); }
      prism(0, new V(s * 0.32, 3.05, 5.0), new V(s * 0.7, 4.1, 3.0), 0.2, 0, 6, horn.clone().multiplyScalar(0.55), horn, 'head');
      prism(0, new V(s * 0.52, 2.8, 5.3), new V(s * 1.35, 3.15, 4.2), 0.12, 0, 5, horn.clone().multiplyScalar(0.6), horn, 'head');
      prism(0, new V(s * 0.55, 2.35, 4.95), new V(s * 1.0, 2.2, 4.2), 0.1, 0, 4, bone, horn, 'jaw');
      prism(0, new V(s * 0.42, 3.0, 5.65), new V(s * 0.48, 3.05, 6.35), 0.12, 0.05, 4, top, top, 'head', 'head', 0.5); /* الحاجب */
      prism(1, new V(s * 0.46, 2.83, 5.95), new V(s * 0.5, 2.8, 6.2), 0.07, 0, 5, horn, horn, 'head'); /* العين */
    }
  }
  /* ٣) أشواك بلّور كهرماني على الظهر (تضوي وتتنفّس) */
  SPINE.forEach(([z, y, rx, ry, b], i) => {
    if (i < 1 || i > 15) return; const h = 0.3 + ry * 0.75, lean = i < 12 ? -0.45 : -0.2;
    prism(1, new V(0, y + ry * 1.2, z), new V(0, y + ry * 1.2 + h, z + lean * h), Math.max(0.06, rx * 0.2), 0, 4, horn, horn, b);
    if (i > 3 && i < 13) for (const s of [-1, 1]) prism(1, new V(s * rx * 0.55, y + ry * 0.95, z), new V(s * rx * 0.75, y + ry * 0.95 + h * 0.45, z + lean * h), Math.max(0.04, rx * 0.11), 0, 3, horn, horn, b);
  });
  /* ٤) الأجنحة: عظام + غشاء يتمدد بين الكتف والكوع والرسغ والأصابع */
  for (const s of [-1, 1]) {
    const k = s < 0 ? 'L' : 'R', sh = 'sh' + k, el = 'el' + k, wr = 'wr' + k;
    const S = rest[sh], E = rest[el], W = rest[wr];
    const F = [new V(s * 12.4, 0.7, 0.7), new V(s * 11.6, 0.35, -2.3), new V(s * 9.3, 0.45, -4.4)], Bd = new V(s * 0.8, 0.55, -2.5);
    const mid = (a, b, k2) => a.clone().lerp(b, 0.5).lerp(W, k2), M1 = mid(F[0], F[1], 0.17), M2 = mid(F[1], F[2], 0.17), M3 = mid(F[2], Bd, 0).lerp(E, 0.22);
    const M3w = [[wr, 0.5], [el, 0.5]];
    const cW = wingIn, cO = wingOut, cM = wingIn.clone().lerp(wingOut, 0.55);
    tri(2, W, F[0], M1, cW, cO, cO, wr, wr, wr); tri(2, W, M1, F[1], cW, cO, cO, wr, wr, wr); tri(2, W, F[1], M2, cW, cO, cO, wr, wr, wr); tri(2, W, M2, F[2], cW, cO, cO, wr, wr, wr);
    tri(2, W, F[2], M3, cW, cO, cM, wr, wr, M3w); tri(2, W, M3, E, cW, cM, cW, el, M3w, sh); tri(2, E, M3, Bd, cW, cM, cM, sh, M3w, 'belly'); tri(2, E, Bd, S, cW, cM, cW, sh, 'belly', 'chest');
    prism(0, S, E, 0.26, 0.2, 5, bone, bone, sh); prism(0, E, W, 0.2, 0.14, 5, bone, bone, el);
    for (const f of F) prism(0, W, f, 0.12, 0.03, 4, bone, bone, wr);
    prism(0, W, W.clone().add(new V(s * 0.15, 0.25, 0.9)), 0.1, 0, 4, bone, horn, wr); /* مخلب الإبهام */
    /* ٥) الرجلين: فخذ، ساق، قدم ومخالب */
    const TH = rest['th' + k], KN = rest['kn' + k], AN = rest['an' + k];
    prism(0, TH, KN, 0.5, 0.3, 6, top, top.clone().lerp(belly, 0.3), 'th' + k); prism(0, KN, AN, 0.3, 0.18, 6, top, top, 'kn' + k);
    for (const dx of [-0.25, 0, 0.25]) prism(0, AN, new V(AN.x + dx * s, -2.58, AN.z + 0.95 - Math.abs(dx)), 0.13, 0.04, 4, top, horn, 'an' + k);
    prism(0, AN, new V(AN.x, -2.55, AN.z - 0.45), 0.1, 0, 4, top, horn, 'an' + k);
  }
  const geo = new THREE.BufferGeometry(), P = [], Cc = [], SI = [], SW = []; let off = 0;
  G.forEach((T, gi) => { P.push(...T.p); Cc.push(...T.c); SI.push(...T.si); SW.push(...T.sw); const n = T.p.length / 3; geo.addGroup(off, n, gi); off += n; });
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4));
  geo.computeVertexNormals(); geo.computeBoundingSphere();
  const glow = o.glow ?? 0xffa63d;
  const mats = () => [
    own(new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.5, metalness: 0.18, side: THREE.DoubleSide })),
    own(new THREE.MeshStandardMaterial({ color: glow, emissive: glow, emissiveIntensity: 2.2, flatShading: true, roughness: 0.2, side: THREE.DoubleSide })),
    own(new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.75, metalness: 0, side: THREE.DoubleSide, emissive: o.wingGlow ?? 0x3a0c04, emissiveIntensity: 1 })),
  ];
  return { geo, defs, rest, mats, glow, eye: o.eye ?? 0xffc04d };
}

/* ---------- نسخة حيّة: عظام خاصة فيها + حركة ---------- */
export function spawnDragon(kind, opt = {}) {
  const bones = {}, list = [];
  for (const [name, par, p] of kind.defs) {
    const b = new THREE.Bone(); b.name = name; const rp = kind.rest[name];
    if (par) { b.position.copy(rp).sub(kind.rest[par]); bones[par].add(b); } else b.position.copy(rp);
    bones[name] = b; list.push(b);
  }
  const mats = kind.mats(), mesh = new THREE.SkinnedMesh(kind.geo, mats);
  mesh.add(bones.root); mesh.bind(new THREE.Skeleton(list)); mesh.frustumCulled = false; mesh.castShadow = opt.shadow !== false;
  mesh.traverse((x) => (x.userData.dyn = true));
  const root = new THREE.Group(); root.add(mesh); root.userData.dyn = true;
  /* عيون تضوي (صور مضيئة على عظمة الراس) + ضوء الحلق */
  const eyes = [-1, 1].map((s) => { const e = glowSprite(kind.eye, opt.eyeS ?? 0.9, 1); e.position.set(s * 0.5, 0.17, 1.2); bones.head.add(e); e.userData.dyn = true; return e; });
  const mouth = glowSprite(0xffb347, 1.5, 0); mouth.position.set(0, -0.25, 1.9); bones.head.add(mouth); mouth.userData.dyn = true;
  const D = { root, mesh, bones, mats, eyes, mouth, ph: Math.random() * 6, t: Math.random() * 9, glowK: 1, bodyM: mats[0], glowM: mats[1], wingM: mats[2] };
  const S0 = { flap: 0.8, rate: 1.4, fold: 0, legs: 0, yaw: 0, pitch: 0, jaw: 0, sway: 0.18, glow: 1, spin: 0 };
  /* s: flap سعة الرفرفة 0..1، rate بالهرتز، fold طي الجناح 0..1، legs الرجلين نازلة 0..1، yaw/pitch اتجاه الراس، jaw فتح الفم، sway تموّج الذيل */
  D.pose = (dt, s0) => {
    const s = { ...S0, ...s0 }; D.t += dt; D.ph += dt * s.rate * TAU; const ph = D.ph, A = s.flap * (1 - s.fold * 0.85), f = s.fold;
    /* الرفرفة: الضربة لتحت أسرع من الرفعة (أقرب للطير الحقيقي) */
    const up = Math.sin(ph) + 0.25 * Math.sin(2 * ph - 0.6);
    for (const sd of [-1, 1]) {
      const k = sd < 0 ? 'L' : 'R', sh = bones['sh' + k], el = bones['el' + k], wr = bones['wr' + k];
      sh.rotation.set(0.1 * f, sd * (f * 1.1 + A * 0.12 * Math.cos(ph)), sd * (A * 0.62 * up + 0.08 + f * 0.42));
      el.rotation.set(0, sd * (-f * 2.35), sd * (-A * 0.34 * Math.sin(ph - 0.85) - f * 0.25));
      wr.rotation.set(0, sd * (f * 2.6), sd * (-A * 0.28 * Math.sin(ph - 1.6) + f * 0.1));
      const th = bones['th' + k], kn = bones['kn' + k], an = bones['an' + k], tuck = 1 - s.legs;
      th.rotation.set(tuck * 1.15 + (s.crouch || 0) * 0.5, 0, sd * -0.08 * tuck); kn.rotation.set(-tuck * 0.35 - (s.crouch || 0) * 0.9, 0, 0); an.rotation.set(tuck * 0.9 + (s.crouch || 0) * 0.45, 0, 0);
    }
    /* الرقبة والراس: كل فقرة تاخذ جزء من الالتفاتة (الراس يقود، الرقبة تلحق) */
    const ny = THREE.MathUtils.clamp(s.yaw, -1.3, 1.3), np = THREE.MathUtils.clamp(s.pitch, -0.9, 1.1), idle = Math.sin(D.t * 0.9) * 0.05;
    ['n1', 'n2', 'n3', 'n4'].forEach((n, i) => { bones[n].rotation.set(np * 0.17 + idle * (i - 1.5) * 0.3, ny * 0.19, 0); });
    bones.head.rotation.set(np * 0.32 - idle, ny * 0.24, 0);
    bones.jaw.rotation.x = s.jaw * 0.62 + Math.max(0, Math.sin(D.t * 0.7)) * 0.03;
    /* الذيل: موجة تمشي من القاعدة للطرف */
    TAIL.forEach((n, i) => { bones[n].rotation.set(0.04 * Math.sin(D.t * 1.1 - i * 0.6), s.sway * Math.sin(D.t * 1.7 - i * 0.55) * (0.45 + i * 0.1) + (s.tailYaw || 0) * (i < 4 ? 0.12 : 0.06), 0); });
    bones.chest.rotation.x = -0.04 * Math.sin(ph) * A; bones.belly.rotation.x = 0.03 * Math.sin(ph) * A;
    /* التنفّس: الأشواك والعيون تضوي وتهدى */
    const br = 0.72 + 0.28 * Math.sin(D.t * 1.25);
    D.glowM.emissiveIntensity = 2.2 * s.glow * br * D.glowK;
    D.mouth.material.opacity = Math.min(1, s.jaw * 1.4) * (0.75 + 0.25 * Math.sin(D.t * 23));
    D.mouth.visible = s.jaw > 0.02;
  };
  D.pose(0, {});
  return D;
}

/* ألوان جاهزة */
export const KINDS = {
  guardian: { body: 0x1d1418, belly: 0x9a4b2c, horn: 0xe8d6b0, wingIn: 0x2a0f0b, wingOut: 0xd2552a, wingGlow: 0x4a1206, bone: 0x1a1114, glow: 0xffa43a, eye: 0xff8a1f },
  wyvern: { body: 0x2c2a33, belly: 0x6e4a3a, horn: 0xcbbfa8, wingIn: 0x1e1a22, wingOut: 0x7a3a5a, wingGlow: 0x220810, bone: 0x1c1a20, glow: 0xff6a3d, eye: 0xffd04d },
};
