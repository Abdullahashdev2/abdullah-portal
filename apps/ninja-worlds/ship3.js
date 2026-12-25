/* 🚢 سفينة العاصفة 3.0 (المرحلة ٧٠): نقلة الشكل + المهمة الكبرى
   الشكل (بدون ما يتغيّر اللعب):
   - هيكل حقيقي منحوت (مقدّمة منفرجة، مؤخرة بمرآة، قاع أحمر وخط مائي أبيض، نوافذ مضيئة، اسم السفينة)
   - رغوة على خط الماء + أثر السفينة وراها + رذاذ المقدّمة مع الموج
   - برق حقيقي بالسما، رذاذ المطر على السطح، سطح مبلول يلمع
   - مدخنة بدخان، أنوار ملاحة (أحمر/أخضر/أبيض)، أنوار السطح، حراس بمعاطف مطر صفرا
   المحتوى الجديد:
   - مقدّمة مرفوعة (فوقها رافعة المرساة والصاري الأمامي، وتحتها مخزن السلاسل)
   - ممر صيانة خارجي على جدار السفينة (الموج يطيّحك إذا ما التصقت بالجدار)
   - الصاري الأمامي بمصعد وعش مراقبة ومنارة استغاثة
   - المهمة الكبرى «سجل الرحلة الحقيقي»: ٣ صفحات + المنارة ← سفينة الإنقاذ تجي
   - ٥ حراس زيادة */
import * as THREE from 'three';
import { textSprite, glowSprite, glowTex, mat } from './fx.js';
import { mergeGeometries } from '../saeq-albatal/lib/utils/BufferGeometryUtils.js';
import { instDoors } from './door-inst.js'; /* ⚡ أبواب الممرات برسمتين */

const V = THREE.Vector3;
const own = (m) => { m.userData.own = true; return m; };
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const sm = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const rnd = (a, b) => a + Math.random() * (b - a);

/* ---------- شكل الهيكل (كل شي بالمتر) ---------- */
export const HULL = { HW: 15.62, KEEL: -12, TOP: 1.25, FCY: 2.8, FCT: 4.0, B0: 481, TIP: 510 };
const { HW, KEEL, TOP, FCY, FCT, B0, TIP } = HULL;
const topAt = (z) => TOP + (FCT - TOP) * sm((z - 478.6) / 2.6); /* الحافة ترتفع عند المقدّمة */
const tipAt = (y) => 495 + (TIP - 495) * Math.pow(clamp01((y - KEEL) / (FCT - KEEL)), 0.8); /* المقدّمة مايلة: فوق أطول من تحت */
export const bowK = (z, y) => { if (z <= B0) return 1; const u = (z - B0) / (tipAt(y) - B0); return u >= 1 ? 0 : Math.pow(1 - Math.pow(u, 1.8), 0.55); };
const botAt = (z) => (z >= 22 ? KEEL : KEEL + (-4.2 - KEEL) * sm((22 - z) / 22.7)); /* القاع يطلع عند المؤخرة */
const oceanH = (x, z, t, amp) => { const pz = z - 120; return (Math.sin(x * 0.05 + t * 0.9) * 1.1 + Math.sin(pz * 0.07 - t * 1.2) * 0.9 + Math.sin((x + pz) * 0.13 + t * 1.7) * 0.35) * amp; };

/* نسيج الهيكل: ألواح ملحومة + صدأ نازل + فتحات النوافذ (يتكرّر كل ١٢م) */
function hullTextures() {
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  const e = document.createElement('canvas'); e.width = e.height = S; const ge = e.getContext('2d');
  g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, S, S); ge.fillStyle = '#000'; ge.fillRect(0, 0, S, S);
  const rowOf = (y) => (1 - (y - KEEL) / (FCT - KEEL)) * S, pxU = S / 12, pxV = S / (FCT - KEEL);
  for (let i = 0; i < 2600; i++) { const v = 190 + Math.random() * 50 | 0; g.fillStyle = `rgba(${v},${v},${v},0.5)`; g.fillRect(Math.random() * S, Math.random() * S, 2 + Math.random() * 4, 1 + Math.random() * 2); }
  g.strokeStyle = 'rgba(40,40,40,0.55)'; g.lineWidth = 1.6;
  for (let y = KEEL + 2.2; y < FCT; y += 2.2) { const r = rowOf(y); g.beginPath(); g.moveTo(0, r); g.lineTo(S, r); g.stroke(); }
  for (const x of [0, S / 2]) { g.beginPath(); g.moveTo(x + 0.8, 0); g.lineTo(x + 0.8, S); g.stroke(); }
  for (let k = 0; k < 6; k++) { /* صدأ نازل من فتحات تصريف الماء */
    const x = (k * 2 + 1) * pxU + rnd(-12, 12), r0 = rowOf(TOP) + 4, len = rnd(40, 130);
    const gr = g.createLinearGradient(0, r0, 0, r0 + len); gr.addColorStop(0, 'rgba(120,62,30,0.7)'); gr.addColorStop(1, 'rgba(120,62,30,0)');
    g.fillStyle = gr; g.fillRect(x - 2, r0, rnd(3, 6), len);
  }
  const pr = rowOf(-1.55), lit = [1, 0, 1, 1, 0, 1];
  for (let k = 0; k < 6; k++) { /* نوافذ دائرية + صدأ تحتها */
    const x = (k + 0.5) * pxU * 2, rx = 0.24 * pxU, ry = 0.24 * pxV;
    const gr = g.createLinearGradient(0, pr, 0, pr + 70); gr.addColorStop(0, 'rgba(110,58,28,0.55)'); gr.addColorStop(1, 'rgba(110,58,28,0)'); g.fillStyle = gr; g.fillRect(x - 2, pr, 4, 70);
    g.fillStyle = '#9aa0a6'; g.beginPath(); g.ellipse(x, pr, rx * 1.35, ry * 1.35, 0, 0, 7); g.fill();
    g.fillStyle = '#15191e'; g.beginPath(); g.ellipse(x, pr, rx, ry, 0, 0, 7); g.fill();
    if (lit[k]) { const gl = ge.createRadialGradient(x, pr, 0, x, pr, rx); gl.addColorStop(0, '#ffe3a8'); gl.addColorStop(1, '#c77a2a'); ge.fillStyle = gl; ge.beginPath(); ge.ellipse(x, pr, rx, ry, 0, 0, 7); ge.fill(); }
  }
  const mk = (cv, srgb) => { const t = new THREE.CanvasTexture(cv); t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return { map: mk(c, true), emissive: mk(e, true) };
}

function hullGeometry() {
  const prof = [[0, KEEL], [6, KEEL], [11.62, KEEL]];
  for (let i = 1; i <= 6; i++) { const a = -Math.PI / 2 + (i / 6) * Math.PI / 2; prof.push([11.62 + 4 * Math.cos(a), KEEL + 4 + 4 * Math.sin(a)]); }
  for (const y of [-6, -4.2, -2.41, -2.39, -2.16, -2.14, -1, 0.54, 0.56, 0.79, 0.81]) prof.push([HW, y]);
  prof.push([HW, 'top'], [HW - 0.62, 'top']);
  const zs = [-0.7, -0.2, 1, 3, 6, 10, 15, 22, 30]; for (let z = 40; z <= 460; z += 20) zs.push(z);
  zs.push(470, 476, 478.6, 479.9, 481.2); for (let z = 482; z <= TIP; z += 1) zs.push(z);
  const P = prof.length, R = 2 * P - 1, col = (y, cap) => cap ? [0.55, 0.57, 0.6] : y < -2.4 ? [0.48, 0.13, 0.1] : y < -2.15 ? [0.9, 0.9, 0.88] : (y > 0.55 && y < 0.8) ? [0.9, 0.9, 0.88] : [0.19, 0.27, 0.35];
  const pos = [], uv = [], cl = [], idx = [];
  for (const z of zs) {
    const ring = [];
    for (let i = 0; i < P; i++) { const [px, py] = prof[i], top = py === 'top', y = Math.max(top ? topAt(z) : py, botAt(z)); ring.push([px * bowK(z, y), y, i === P - 1]); }
    const full = ring.slice().reverse().concat(ring.slice(1).map(([x, y, c]) => [-x, y, c]));
    for (const [x, y, cap] of full) { pos.push(x, y, z); uv.push(z / 12, clamp01((y - KEEL) / (FCT - KEEL))); cl.push(...col(y, cap)); }
  }
  for (let s = 0; s < zs.length - 1; s++) for (let i = 0; i < R - 1; i++) { const a = s * R + i, b = a + 1, c = a + R, d = c + 1; idx.push(a, c, b, b, c, d); }
  /* مرآة المؤخرة (اللوح الخلفي) */
  const c0 = pos.length / 3; pos.push(0, (botAt(-0.7) + TOP) / 2, -0.7); uv.push(0, 0.6); cl.push(0.19, 0.27, 0.35);
  for (let i = 0; i < R - 1; i++) idx.push(c0, i + 1, i);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3));
  g.setIndex(idx); g.computeVertexNormals(); return g;
}

/* لوحة اسم السفينة */
function nameMat(text) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d');
  g.font = '900 170px system-ui, Tahoma, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; g.fillStyle = '#eef2f5'; g.fillText(text, 512, 132);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return own(new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.3, roughness: 0.6, metalness: 0.2, polygonOffset: true, polygonOffsetFactor: -2 }));
}

/* نقاط مضيئة (أنوار، دخان، رذاذ) — رسمة وحدة لكل مجموعة، والحجم بالمتر */
function pointsMesh({ n, vert, frag, uniforms = {}, blending = THREE.NormalBlending, fog = true }) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aId', new THREE.BufferAttribute(Float32Array.from({ length: n }, (_, i) => i), 1));
  const m = own(new THREE.ShaderMaterial({ uniforms: { uScale: { value: 400 }, fogColor: { value: new THREE.Color() }, fogDensity: { value: 0 }, fogNear: { value: 1 }, fogFar: { value: 1000 }, ...uniforms }, vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false, blending, fog }));
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.userData.dyn = true;
  const sz = new THREE.Vector2();
  p.onBeforeRender = (r, s, cam) => { r.getDrawingBufferSize(sz); m.uniforms.uScale.value = sz.y * 0.5 / Math.tan((cam.fov || 60) * Math.PI / 360); };
  return p;
}
const FOG_V = '#include <fog_pars_vertex>\n', FOG_F = '#include <fog_pars_fragment>\n';

export function ship3(K, L, S, cfg) {
  const g0 = () => L.player && L.player.g;
  const say = (t) => L.say && L.say(t);

  /* =================== ١) الهيكل =================== */
  const add0 = L.add; L.add = (o) => { o.userData.s3 = true; return add0.call(L, o); }; /* نعلّم قطع ٣.٠ (للقياس) */
  const tx = hullTextures();
  const hullMat = own(new THREE.MeshStandardMaterial({ vertexColors: true, map: tx.map, emissiveMap: tx.emissive, emissive: 0xffffff, emissiveIntensity: 1.25, roughness: 0.5, metalness: 0.35, side: THREE.DoubleSide }));
  const hull = new THREE.Mesh(hullGeometry(), hullMat); hull.userData.nobatch = true; hull.receiveShadow = true; L.add(hull);
  const nm = nameMat('العاصفة');
  for (const sd of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 2.1), nm); p.position.set(sd * (HW + 0.03), -0.35, 468); p.rotation.y = sd * Math.PI / 2; L.add(p); }
  { const p = new THREE.Mesh(new THREE.PlaneGeometry(9, 2.2), nm); p.position.set(0, -1.1, -0.73); p.rotation.y = Math.PI; L.add(p); }

  /* =================== ٢) المقدّمة المرفوعة + مخزن السلاسل =================== */
  const RX0 = -10.5, RX1 = 5.5, RZ0 = 480.5, RZ1 = 494;
  K.wallLine({ axis: 'x', at: 480.25, from: -15.2, to: 15.2, y: 0, h: FCY, doors: [{ c: -8 }] });
  K.slab({ x0: RX0, x1: RX1, z0: 480, z1: RZ1, y: 0, h: 0.5 });
  K.wallLine({ axis: 'z', at: RX0, from: RZ0, to: RZ1, y: 0, h: FCY - 0.4 }); K.wallLine({ axis: 'z', at: RX1, from: RZ0, to: RZ1, y: 0, h: FCY - 0.4 });
  K.wallLine({ axis: 'x', at: RZ1, from: RX0, to: RX1, y: 0, h: FCY - 0.4 });
  K.slab({ x0: RX0 - 0.2, x1: RX1 + 0.2, z0: RZ0, z1: RZ1 + 0.2, y: FCY, h: 0.4 }); /* سقف المخزن */
  const deckIn = (z) => (HW - 0.62) * bowK(z, FCY);
  for (let z = RZ0; z < 507; z += 1.5) { /* أرضية المقدّمة + حافتها (مصادمات مخفية تتبع الانحناء) */
    const hw = Math.max(0, deckIn(z + 1.5) - 0.05); if (hw < 0.6) break;
    K.slab({ x0: -hw, x1: hw, z0: z, z1: z + 1.5, y: FCY, h: 0.4, hidden: true }).active = true;
    for (const sd of [-1, 1]) K.wall({ x: sd * (hw + 0.3), y: FCT, z: z + 0.75, w: 0.6, d: 1.6, h: 1.3, hidden: true, ledge: false }).active = true;
  }
  K.wall({ x: 0, y: FCT, z: 506.5, w: 2, d: 0.6, h: 1.3, hidden: true, ledge: false }).active = true;
  { /* سطح المقدّمة (الشكل المنحني الظاهر) */
    const sh = new THREE.Shape(); sh.moveTo(-15.2, -480.3); sh.lineTo(15.2, -480.3);
    const pts = []; for (let z = 480.5; z <= 507.6; z += 0.6) pts.push([deckIn(z), z]);
    for (const [x, z] of pts) sh.lineTo(Math.max(0.02, x), -z); for (let i = pts.length - 1; i >= 0; i--) sh.lineTo(-Math.max(0.02, pts[i][0]), -pts[i][1]);
    const sg = new THREE.ShapeGeometry(sh, 2); sg.rotateX(-Math.PI / 2);
    const uvA = sg.attributes.uv; for (let i = 0; i < uvA.count; i++) uvA.setXY(i, uvA.getX(i) / 3, uvA.getY(i) / 3);
    const dm = new THREE.Mesh(sg, mat('deck')); dm.position.y = FCY + 0.03; dm.receiveShadow = true; L.add(dm);
  }
  K.stairs({ x: 11, z: 475.8, w: 2.4, y0: 0, y1: FCY, dir: '+z' });
  K.railing({ x0: 9.8, x1: 9.8, z0: 475.8, z1: 480 });
  K.lamp({ x: -2.5, y: FCY - 0.45, z: 487, color: 0xfca5a5 }); K.lamp({ x: -6, y: FCY - 0.45, z: 491.5, color: 0xfde68a });
  K.plat({ x: 3.6, y: 0.9, z: 492.9, w: 3, d: 1.1, h: 0.9, m: 'wood', rock: false, ledge: false }); /* طاولة البحّار */
  K.locker({ x: -9.8, z: 485, rot: Math.PI / 2 });
  K.crates({ x: 3.4, z: 482, n: 2 });
  const drumM = own(new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.55, metalness: 0.4 }));
  for (const [x, z] of [[-9.3, 492.8], [-8.2, 492.9], [-9.2, 491.7]]) { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.1, 14), drumM); d.position.set(x, 0.55, z); d.castShadow = true; L.add(d); }
  K.plat({ x: -8.8, y: 1.1, z: 492.4, w: 2.2, d: 1.9, h: 1.1, rock: false, hidden: true, ledge: false }).active = true;
  { /* لفّات حبال */
    const ropeM = own(new THREE.MeshStandardMaterial({ color: 0xb08a4a, roughness: 0.95 }));
    for (const [x, z] of [[-4.5, 492.6], [-2.2, 492.9]]) for (let k = 0; k < 3; k++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.62 - k * 0.04, 0.09, 6, 22), ropeM); r.rotation.x = Math.PI / 2; r.position.set(x, 0.1 + k * 0.17, z); L.add(r); }
  }
  /* رافعة المرساة (فوق) + السلاسل + المراسي برّا */
  const winM = own(new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.55, metalness: 0.5 }));
  const steelM = own(new THREE.MeshStandardMaterial({ color: 0x2a2f36, roughness: 0.45, metalness: 0.8 }));
  for (const sd of [-1, 1]) {
    const dr = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 1.4, 18), steelM); dr.rotation.z = Math.PI / 2; dr.position.set(sd * 3, FCY + 0.95, 489); dr.castShadow = true; L.add(dr);
    const mo = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.3, 1.6), winM); mo.position.set(sd * 4.6, FCY + 0.65, 489); mo.castShadow = true; L.add(mo);
    K.plat({ x: sd * 3.8, y: FCY + 1.3, z: 489, w: 3.2, d: 1.8, h: 1.3, rock: false, hidden: true, ledge: false }).active = true;
  }
  { /* حلقات السلسلة (رسمة وحدة) */
    const linkG = new THREE.TorusGeometry(0.17, 0.055, 5, 10); linkG.scale(1.45, 1, 1);
    const T = []; const q = new THREE.Quaternion(), m4 = new THREE.Matrix4(), up = new V(1, 0, 0);
    const run = (a, b, step = 0.27) => { const d = b.clone().sub(a), L0 = d.length(); d.normalize(); const qa = new THREE.Quaternion().setFromUnitVectors(up, d); for (let s = 0, i = 0; s < L0; s += step, i++) { const qt = qa.clone().multiply(new THREE.Quaternion().setFromAxisAngle(up, i % 2 ? Math.PI / 2 : 0)); T.push([a.clone().addScaledVector(d, s), qt]); } };
    for (const sd of [-1, 1]) {
      const hx = deckIn(501) - 0.6;
      run(new V(sd * 3, FCY + 0.25, 490), new V(sd * hx, FCY + 0.2, 501));
      const hx0 = sd > 0 ? 1.2 : -6.5; /* كومة السلسلة بالمخزن تحت */
      for (let i = 0; i < 46; i++) { const a = i * 0.55, r = 0.25 + i * 0.022; T.push([new V(hx0 + Math.cos(a) * r, 0.1 + (1 - i / 46) * 0.5, 488 + Math.sin(a) * r), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, a, i % 2 ? 0.3 : -0.3))]); }
    }
    const inst = new THREE.InstancedMesh(linkG, steelM, T.length);
    T.forEach(([p, qq], i) => { m4.compose(p, qq, new V(1, 1, 1)); inst.setMatrixAt(i, m4); }); inst.castShadow = true; L.add(inst);
    for (const sd of [-1, 1]) { const hp = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 0.5, 14), steelM); hp.position.set(sd * (deckIn(501) - 0.6), FCY + 0.2, 501); L.add(hp); }
  }
  { /* المراسي على جانب الهيكل */
    const parts = [new THREE.BoxGeometry(0.35, 3.2, 0.35)];
    const arm = new THREE.BoxGeometry(2.6, 0.4, 0.4); arm.translate(0, -1.55, 0); parts.push(arm);
    for (const sx of [-1, 1]) { const f = new THREE.BoxGeometry(0.7, 1.0, 0.45); f.rotateZ(sx * 0.5); f.translate(sx * 1.25, -1.05, 0); parts.push(f); }
    const ring = new THREE.TorusGeometry(0.3, 0.07, 6, 12); ring.translate(0, 1.75, 0); parts.push(ring);
    const ag = mergeGeometries(parts.map((p) => p.toNonIndexed()), false);
    for (const sd of [-1, 1]) {
      const z = 496.5, y = 0.2, x = HW * bowK(z, y) + 0.25, dx = HW * (bowK(z + 0.5, y) - bowK(z - 0.5, y));
      const an = new THREE.Mesh(ag, steelM); an.position.set(sd * x, y, z); an.rotation.y = sd * (Math.PI / 2 + Math.atan2(-dx, 1)); an.rotation.order = 'YXZ'; L.add(an);
    }
  }

  /* =================== ٣) الصاري الأمامي + المصعد + عش المراقبة =================== */
  const MZ = 500, NY = 16;
  const mastM = own(new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.5, metalness: 0.5 }));
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.4, 26 - FCY, 12), mastM); mast.position.set(0, (26 + FCY) / 2, MZ); mast.castShadow = true; L.add(mast);
  K.plat({ x: 0, y: 26, z: MZ, w: 0.75, d: 0.75, h: 26 - FCY, rock: false, hidden: true, ledge: false }).active = true;
  const cross = new THREE.Mesh(new THREE.BoxGeometry(6, 0.22, 0.22), mastM); cross.position.set(0, 21.5, MZ); L.add(cross);
  const rod = (a, b, r, m) => { const d = b.clone().sub(a), o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 5), m); o.position.copy(a).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(new V(0, 1, 0), d.normalize()); L.add(o); return o; };
  const wireM = own(new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.6 }));
  for (const sd of [-1, 1]) { rod(new V(sd * 3, 21.5, MZ), new V(sd * (deckIn(497) - 0.3), FCY + 1.2, 497), 0.03, wireM); rod(new V(0, 25.8, MZ), new V(sd * (deckIn(505) - 0.2), FCY + 1.2, 505), 0.03, wireM); }
  /* عش المراقبة */
  const nest = new THREE.Mesh(new THREE.CylinderGeometry(1.95, 1.75, 0.3, 24), steelM); nest.position.set(0, NY - 0.15, MZ); nest.castShadow = true; L.add(nest);
  const rail = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.05, 6, 32, Math.PI * 1.55), mastM); rail.rotation.x = Math.PI / 2; rail.rotation.z = -Math.PI * 0.225 + Math.PI / 2; rail.position.set(0, NY + 1.05, MZ); L.add(rail);
  K.plat({ x: 0, y: NY, z: MZ, w: 3.6, d: 3.6, h: 0.3, rock: false, hidden: true, ledge: false }).active = true;
  for (const [x, z, w, d] of [[0, MZ + 1.95, 3.8, 0.3], [-1.95, MZ, 0.3, 3.8], [1.95, MZ, 0.3, 3.8]]) K.wall({ x, y: NY + 1.1, z, w, d, h: 1.1, hidden: true, ledge: false }).active = true;
  /* المصعد: يطلع وينزل لحاله (١٨ث الدورة) — اركبه */
  const liftM = own(new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.5, metalness: 0.5 }));
  const lift = K.plat({ x: 0, y: (FCY + 0.2 + NY) / 2, z: MZ - 2.85, w: 1.8, d: 1.9, h: 0.3, m: liftM, rock: false, ledge: false, move: { axis: 'y', amp: (NY - FCY - 0.2) / 2, speed: 0.35, phase: -Math.PI / 2 } });
  for (const sx of [-1, 1]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, NY + 1.2 - FCY, 6), mastM); r.position.set(sx * 1.05, (NY + 1.2 + FCY) / 2, MZ - 3.85); L.add(r); }
  const lsign = textSprite('⬆️ مصعد الصاري', { size: 40, scale: 0.55, glow: '#facc15' }); lsign.position.set(0, FCY + 2.6, MZ - 4.2); L.add(lsign);
  /* منارة الاستغاثة */
  const lampBody = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.8, 16), steelM); lampBody.position.set(0.9, NY + 0.4, MZ + 0.9); L.add(lampBody);
  const lensM = own(new THREE.MeshBasicMaterial({ color: 0x334155 }));
  const lens = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), lensM); lens.position.set(0.9, NY + 0.8, MZ + 0.9); lens.userData.dyn = true; L.add(lens);
  const beamM = own(new THREE.MeshBasicMaterial({ color: 0xfff1b8, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide }));
  const beamG = new THREE.ConeGeometry(3.2, 60, 18, 1, true); beamG.translate(0, -30, 0); beamG.rotateZ(Math.PI / 2);
  const beam = new THREE.Mesh(beamG, beamM); beam.position.set(0.9, NY + 0.95, MZ + 0.9); beam.visible = false; beam.userData.dyn = true; L.add(beam);
  const beamGlow = glowSprite(0xfff1b8, 6, 0.9); beamGlow.material.fog = false; beamGlow.position.copy(beam.position); beamGlow.visible = false; L.add(beamGlow);

  /* =================== ٤) ممر الصيانة الخارجي (يسار السفينة) =================== */
  const CW = { x0: HW - 0.12, x1: HW + 1.0, z0: 297, z1: 366, y: -0.9 };
  const cx = (CW.x0 + CW.x1) / 2, cwW = CW.x1 - CW.x0;
  const gratM = own(new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.6, metalness: 0.6 }));
  K.plat({ x: cx, y: CW.y, z: (CW.z0 + CW.z1) / 2, w: cwW, d: CW.z1 - CW.z0, h: 0.22, m: gratM, rock: false, ledge: true });
  K.stairs({ x: cx, z: 300.6, w: cwW, y0: CW.y, y1: 1.45, dir: '-z' }); K.stairs({ x: cx, z: 362.6, w: cwW, y0: CW.y, y1: 1.45, dir: '+z' });
  K.plat({ x: 14.4, y: 0.6, z: 298.4, w: 1.1, d: 1.6, h: 0.6, m: 'metal', rock: false, ledge: false }); K.plat({ x: 14.4, y: 0.6, z: 365.3, w: 1.1, d: 1.6, h: 0.6, m: 'metal', rock: false, ledge: false });
  for (let z = CW.z0 + 2; z < CW.z1; z += 4) { /* كوابيل تحت الممر + أعمدة حاجز (الحبل مقطوع) */
    const b = new THREE.Mesh(new THREE.BoxGeometry(cwW, 0.5, 0.18), gratM); b.position.set(cx, CW.y - 0.45, z); L.add(b);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.0, 5), gratM); st.position.set(CW.x1 - 0.06, CW.y + 0.5, z); L.add(st);
  }
  K.plat({ x: cx, y: -0.45, z: 357.5, w: 0.8, d: 0.6, h: 0.45, m: 'dark', rock: false, ledge: false }); /* صندوق عدّة */
  K.checkpoint(13.2, 0, 296.5, 0);
  K.trigger({ x: 14.2, z: 298, r: 2.4, text: '🪜 ممر الصيانة الخارجي — برّا جدار السفينة فوق البحر! ⚠️ لما تسمع «موجة جاية» التصق بالجدار (امشِ ناحيته لين تلتصق) أو تعلّق… وإلا الموجة تطيّحك في البحر.' });
  K.trigger({ x: cx, y: CW.y, z: 340, r: 3, dy: 3, text: '🌊 الممر ضيّق والموج قريب — امشِ بسرعة بين الموجات، والتصق بالجدار وقت ما تجي.' });

  /* =================== ٥) المدخنة + دخانها =================== */
  const FX = -1, FZ = 25.2, FH = 13;
  {
    const fg = new THREE.CylinderGeometry(1, 1.07, FH, 30, 26, true); const fc = [], pa = fg.attributes.position;
    for (let i = 0; i < pa.count; i++) { const y = pa.getY(i) + FH / 2; const c = y > 12.2 ? [0.06, 0.06, 0.07] : y > 10.4 && y < 10.9 ? [0.9, 0.9, 0.88] : y > 8.4 && y <= 10.4 ? [0.62, 0.1, 0.09] : y > 7.9 && y <= 8.4 ? [0.9, 0.9, 0.88] : [0.2, 0.25, 0.3]; fc.push(...c); }
    fg.setAttribute('color', new THREE.Float32BufferAttribute(fc, 3)); fg.scale(3, 1, 2.4); fg.translate(0, FH / 2, 0);
    const top = new THREE.CircleGeometry(1, 24); top.rotateX(-Math.PI / 2); top.scale(2.95, 1, 2.35); top.translate(0, FH - 0.5, 0); top.setAttribute('color', new THREE.Float32BufferAttribute(new Array(top.attributes.position.count * 3).fill(0.03), 3));
    const pipes = []; for (const [px, pz] of [[-0.9, 0.2], [0.8, -0.3]]) { const p = new THREE.CylinderGeometry(0.4, 0.4, 1.6, 12, 1, true); p.translate(px, FH + 0.3, pz); p.setAttribute('color', new THREE.Float32BufferAttribute(new Array(p.attributes.position.count * 3).fill(0.12), 3)); pipes.push(p); }
    const all = mergeGeometries([fg, top, ...pipes].map((x) => (x.index ? x.toNonIndexed() : x)), false);
    const fm = new THREE.Mesh(all, own(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.35, side: THREE.DoubleSide })));
    fm.position.set(FX, 0, FZ); fm.rotation.x = -0.06; fm.castShadow = true; fm.receiveShadow = true; fm.userData.nobatch = true; L.add(fm);
    K.plat({ x: FX, y: FH, z: FZ, w: 5.6, d: 4.4, h: FH, rock: false, hidden: true, ledge: false }).active = true;
  }
  const NSM = 36;
  const smoke = pointsMesh({ n: NSM, uniforms: { t: { value: 0 }, uI: { value: 0.2 }, uO: { value: new V(FX, FH + 0.6, FZ - 0.8) } },
    vert: FOG_V + 'attribute float aId;uniform float t,uScale,uI;uniform vec3 uO;varying float vA;float h1(float n){return fract(sin(n)*43758.5453);}void main(){float id=aId;float k=fract(t*.11+id/' + NSM + '.);vec3 p=uO+vec3((h1(id)-.5)*1.5+k*6.,k*k*9.+k*4.,-(k*22.+k*k*10.)*(.6+uI*.6));vec4 mvPosition=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mvPosition;gl_PointSize=(2.2+k*11.)*uScale/max(1.,-mvPosition.z);vA=sin(k*3.1416)*(.42-.16*k);\n#include <fog_vertex>\n}',
    frag: FOG_F + 'varying float vA;void main(){vec2 d=gl_PointCoord-.5;float r=length(d)*2.;float a=(1.-smoothstep(.35,1.,r))*vA;gl_FragColor=vec4(vec3(.16,.17,.19),a);\n#include <fog_fragment>\n}' });
  L.add(smoke);

  /* =================== ٦) رغوة خط الماء + أثر السفينة =================== */
  {
    const P = [], A = [];
    const ol = []; for (let z = -0.7; z < 470; z += 6) ol.push([HW, z, 0.45]);
    const tipW = tipAt(-3); for (let z = 470; z <= tipW; z += 0.8) ol.push([HW * bowK(z, -3), z, 0.45 + 0.55 * sm((z - 478) / 20)]);
    const right = ol, left = ol.slice().reverse().map(([x, z, s]) => [-x, z, s]);
    const loop = right.concat(left.slice(1));
    for (let i = 0; i < loop.length - 1; i++) {
      const [x0, z0, s0] = loop[i], [x1, z1, s1] = loop[i + 1];
      const n = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [dz / l, -dx / l]; };
      const n0 = n(loop[Math.max(0, i - 1)], loop[i + 1]), n1 = n(loop[i], loop[Math.min(loop.length - 1, i + 2)]);
      const w0 = 2.4 + 2.2 * s0, w1 = 2.4 + 2.2 * s1;
      const q = [[x0, z0, 0, s0], [x1, z1, 0, s1], [x0 + n0[0] * w0, z0 + n0[1] * w0, 1, s0], [x1 + n1[0] * w1, z1 + n1[1] * w1, 1, s1]];
      for (const k of [0, 2, 1, 1, 2, 3]) { P.push(q[k][0], 0, q[k][1]); A.push(q[k][2], q[k][3], 0); }
    }
    const wz = [0, 3, 8, 15, 25, 40, 60, 85, 115, 150], wc = 8;
    for (let r = 0; r < wz.length - 1; r++) for (let c = 0; c < wc; c++) {
      const cell = (rr, cc) => { const d = wz[rr], w = 15.6 + d * 0.32, a = cc / wc * 2 - 1; return [a * w, -0.7 - d, a, Math.pow(1 - d / 150, 1.3)]; };
      const q = [cell(r, c), cell(r, c + 1), cell(r + 1, c), cell(r + 1, c + 1)];
      for (const k of [0, 2, 1, 1, 2, 3]) { P.push(q[k][0], 0, q[k][1]); A.push(q[k][2], q[k][3], 1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(A, 3));
    const ou = L.oceanU || { t: { value: 0 }, amp: { value: 1 } };
    const fm = own(new THREE.ShaderMaterial({ uniforms: { t: ou.t, amp: ou.amp, fogColor: { value: new THREE.Color() }, fogDensity: { value: 0 }, fogNear: { value: 1 }, fogFar: { value: 1000 } }, fog: true, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: FOG_V + 'attribute vec3 aK;uniform float t,amp;varying vec3 vK;varying vec3 wp;void main(){vec3 p=position;float pz=p.z-120.;float h=(sin(p.x*.05+t*.9)*1.1+sin(pz*.07-t*1.2)*.9+sin((p.x+pz)*.13+t*1.7)*.35)*amp;p.y=-3.+h+.3;vK=aK;wp=p;vec4 mvPosition=viewMatrix*modelMatrix*vec4(p,1.);gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}',
      fragmentShader: FOG_F + 'uniform float t;varying vec3 vK;varying vec3 wp;float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}void main(){vec2 q=wp.xz*vec2(1.1,.7)+vec2(0.,t*2.6);float n=ns(q)*.5+ns(q*2.7+7.)*.3+ns(q*6.3+3.)*.2;float a;if(vK.z<.5){float e=1.-vK.x;a=smoothstep(.0,.6,e)*smoothstep(.62-e*.3,.8-e*.25,n)*vK.y*1.4;}else{float e=abs(vK.x);float band=smoothstep(.62,.9,e)*(1.-smoothstep(.93,1.,e))+(1.-smoothstep(0.,.45,e))*.8;a=band*smoothstep(.48,.78,n)*vK.y*.85;}gl_FragColor=vec4(vec3(.82,.88,.92),clamp(a,0.,1.)*.85);\n#include <fog_fragment>\n}' }));
    const foam = new THREE.Mesh(g, fm); foam.frustumCulled = false; foam.renderOrder = 2; foam.userData.dyn = true; L.add(foam);
  }

  /* =================== ٧) أنوار: السطح + الملاحة (نقاط توهّج برسمة وحدة) =================== */
  const lampPts = [];
  for (let z = 10; z < 475; z += 16) for (const x of [-14.85, 14.85]) lampPts.push([x, 1.05, z, 1.0, 0.86, 0.6, 1.5]);
  lampPts.push([-8.35, 14.8, 125, 0.25, 1, 0.4, 2.6], [8.35, 14.8, 125, 1, 0.2, 0.15, 2.6]); /* يمين أخضر، يسار أحمر */
  lampPts.push([0, 26.3, MZ, 1, 1, 0.92, 3], [0, 1.8, -0.9, 1, 1, 0.92, 2.2], [0, 16.4, 130, 1, 1, 0.92, 2.4], [-13, 20.3, 379, 1, 0.15, 0.1, 2.4]);
  {
    const housing = new THREE.InstancedMesh(new THREE.BoxGeometry(0.34, 0.24, 0.2), own(new THREE.MeshStandardMaterial({ color: 0xfff1d6, emissive: 0xffd9a0, emissiveIntensity: 1.6, roughness: 0.4 })), lampPts.length);
    const m4 = new THREE.Matrix4(); lampPts.forEach(([x, y, z], i) => { m4.makeTranslation(x, y, z); housing.setMatrixAt(i, m4); }); L.add(housing);
    const glow = pointsMesh({ n: lampPts.length, uniforms: { map: { value: glowTex() }, t: { value: 0 } },
      vert: FOG_V + 'attribute vec4 aC;uniform float uScale,t;varying vec3 vC;varying float vF;void main(){vec4 mvPosition=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;gl_PointSize=aC.w*uScale/max(1.,-mvPosition.z);vC=aC.rgb;vF=aC.r>.9&&aC.g<.18?step(.5,fract(t*.7)):1.;\n#include <fog_vertex>\n}',
      frag: FOG_F + 'uniform sampler2D map;varying vec3 vC;varying float vF;void main(){vec4 c=texture2D(map,gl_PointCoord);gl_FragColor=vec4(vC*c.a*vF*.85,1.);\n#include <fog_fragment>\n}', blending: THREE.AdditiveBlending });
    const pa = glow.geometry.attributes.position, ca = new Float32Array(lampPts.length * 4);
    lampPts.forEach(([x, y, z, r, g, b, s], i) => { pa.setXYZ(i, x, y, z); ca.set([r, g, b, s], i * 4); });
    glow.geometry.setAttribute('aC', new THREE.BufferAttribute(ca, 4)); L.add(glow); L.anim.push((dt, t) => { glow.material.uniforms.t.value = t; });
  }

  /* =================== ٨) سطح مبلول (يلمع ويعكس الأنوار) =================== */
  {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    g.fillStyle = 'rgb(150,150,150)'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 26; i++) { const x = Math.random() * 256, y = Math.random() * 256, r = rnd(12, 46); const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(25,25,25,0.95)'); gr.addColorStop(0.6, 'rgba(40,40,40,0.6)'); gr.addColorStop(1, 'rgba(150,150,150,0)'); g.fillStyle = gr; for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) { g.save(); g.translate(ox, oy); g.beginPath(); g.ellipse(x, y, r, r * rnd(0.5, 0.9), rnd(0, 3), 0, 7); g.fill(); g.restore(); } }
    const rt = new THREE.CanvasTexture(c); rt.wrapS = rt.wrapT = THREE.RepeatWrapping;
    const dry = mat('deck'), wet = own(dry.clone()); wet.roughness = 1; wet.roughnessMap = rt; wet.metalness = 0.05; wet.color = new THREE.Color(0.78, 0.8, 0.82); wet.envMapIntensity = 1.6;
    L.group.traverse((o) => { if (o.isMesh && o.material === dry) o.material = wet; });
  }

  /* =================== ٩) رذاذ المطر على السطح =================== */
  const NSP = 110;
  const splash = pointsMesh({ n: NSP, uniforms: { t: { value: 0 }, uC: { value: new V() }, uOn: { value: 0 } },
    vert: 'attribute float aId;uniform float t,uScale,uOn;uniform vec3 uC;varying float vA;float h1(float n){return fract(sin(n)*43758.5453);}void main(){float id=aId;float rate=2.4+h1(id*1.7)*1.8;float ph=t*rate+id*7.13;float k=fract(ph),cy=floor(ph);float r=10.*sqrt(h1(id*3.1+cy*1.7));float a=6.2832*h1(id*5.3+cy*2.9);vec3 p=uC+vec3(cos(a)*r,.04+sin(k*3.14)*.12,sin(a)*r);p.x=clamp(p.x,-15.,15.);vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=(.05+.13*k)*uScale/max(1.,-mv.z);vA=(1.-k)*uOn;}',
    frag: 'varying float vA;void main(){float r=length(gl_PointCoord-.5)*2.;float a=(smoothstep(.5,.75,r)*(1.-smoothstep(.8,1.,r))*.6+(1.-smoothstep(0.,.35,r))*.8)*vA;gl_FragColor=vec4(.82,.9,1.,a*.45);}' });
  L.add(splash);

  /* =================== ١٠) البرق =================== */
  const MAXB = 120, bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAXB * 6 * 3), 3)); bg.setDrawRange(0, 0);
  const bolt = new THREE.Mesh(bg, own(new THREE.MeshBasicMaterial({ color: 0xe0ecff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide })));
  bolt.frustumCulled = false; bolt.visible = false; bolt.userData.dyn = true; L.add(bolt);
  const cloudG = glowSprite(0xbcd4ff, 46, 0.25); cloudG.material.fog = false; cloudG.visible = false; L.add(cloudG);
  let boltT = 0;
  const strike = () => {
    const P = L.player && L.player.pos; if (!P) return;
    const a = Math.random() * Math.PI * 2, d = rnd(62, 85), base = new V(P.x + Math.cos(a) * d, -3, P.z + Math.sin(a) * d), side = new V(-Math.sin(a), 0, Math.cos(a));
    const arr = bg.attributes.position.array; let n = 0;
    const seg = (p0, p1, w) => { if (n >= MAXB) return; const q = [p0.clone().addScaledVector(side, -w), p0.clone().addScaledVector(side, w), p1.clone().addScaledVector(side, -w), p1.clone().addScaledVector(side, w)]; let o = n * 18; for (const k of [0, 2, 1, 1, 2, 3]) { arr[o++] = q[k].x; arr[o++] = q[k].y; arr[o++] = q[k].z; } n++; };
    const path = (from, steps, dy, spread, w, branch) => { let p = from.clone(); for (let i = 0; i < steps; i++) { const q = p.clone().add(new V(0, -dy * rnd(0.7, 1.3), 0)).addScaledVector(side, rnd(-spread, spread)); q.x += rnd(-1, 1); q.z += rnd(-1, 1); if (q.y < -3) q.y = -3; seg(p, q, w); if (branch && Math.random() < 0.22) path(q, 4 + (Math.random() * 4 | 0), dy * 0.8, spread * 1.3, w * 0.45, false); p = q; if (q.y <= -3) break; } };
    path(base.clone().add(new V(0, 66, 0)).addScaledVector(side, rnd(-14, 14)), 22, 3.2, 3.4, 0.55, true);
    bg.attributes.position.needsUpdate = true; bg.setDrawRange(0, n * 6); bg.computeBoundingSphere();
    boltT = 0.42; cloudG.position.copy(base).add(new V(0, 58, 0));
  };
  { const prev = L.onFlash; L.onFlash = () => { prev && prev(); if (Math.random() < 0.85) strike(); }; }

  /* =================== ١١) رذاذ المقدّمة مع الموج =================== */
  { const prev = L.onWave; L.onWave = () => { prev && prev(); const P = L.player && L.player.pos; if (!P || !L.emit) return;
      if (P.z > 380) for (let i = 0; i < 5; i++) { const z = rnd(488, 504), x = (Math.random() < 0.5 ? -1 : 1) * (HW * bowK(z, -1) + 0.5); L.emit(new V(x, 1.5, z), { color: 0xe0f2fe, count: 30, speed: 9, up: 9, life: 1.2, size: 0.5, grav: 9 }); }
      if (onCatwalk(P)) L.emit(new V(P.x + 1.2, P.y + 0.5, P.z), { color: 0xe0f2fe, count: 40, speed: 7, up: 6, life: 1, size: 0.45, grav: 8 });
    }; }
  const onCatwalk = (P) => P.x > CW.x0 - 0.3 && P.z > CW.z0 - 4 && P.z < CW.z1 + 4 && P.y > CW.y - 0.4 && P.y < 1.2;

  /* =================== ١٢) المهمة الكبرى: سجل الرحلة الحقيقي =================== */
  const log = { got: [false, false, false], pages: 0, beacon: false, done: !!S.shipLog, rescueT: -1 };
  L.ship3 = log;
  const PAGES = [
    { p: new V(cx, -0.35, 357.5), where: 'ممر الصيانة الخارجي', text: ['📅 اليوم الثالث', 'القبطان «عاصفة» طفّى جهاز تحديد المكان بالليل، وغيّر طريق السفينة بعيد عن الطريق المكتوب.', 'قال للطاقم: «محد يسأل». وأنا كتبت كل شي هنا.'] },
    { p: new V(3.6, 1.0, 492.9), where: 'مخزن السلاسل', text: ['📅 اليوم الخامس', 'الحمولة مو اللي مكتوب بأوراق الشحن… صناديق بدون أسماء نزّلوها للمختبر تحت.', 'البحّارة اللي رفضوا… حبسوهم.'] },
    { p: new V(-0.85, NY + 0.15, MZ - 1.1), where: 'عش المراقبة', text: ['📅 اليوم السابع', 'لو أحد لقى هالسجل: منارة الاستغاثة هنا فوق الصاري ترسل مكاننا الحقيقي لسفن الإنقاذ.', 'شغّلها… وخلّ العالم يعرف وين صرنا. — الضابط الأول'] },
  ];
  const paperTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 80; const g = c.getContext('2d'); g.fillStyle = '#f3e7c9'; g.fillRect(0, 0, 64, 80); g.fillStyle = '#7c6a4a'; for (let y = 14; y < 74; y += 8) g.fillRect(8, y, 40 + Math.random() * 10, 2); g.strokeStyle = '#b45309'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, 61, 77); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const paperM = own(new THREE.MeshBasicMaterial({ map: paperTex, side: THREE.DoubleSide }));
  const pageObjs = PAGES.map((pg) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.45), paperM); m.position.copy(pg.p).add(new V(0, 0.35, 0)); m.userData.dyn = true; L.add(m);
    const gl = glowSprite(0xfbbf24, 1.4, 0.7); gl.position.copy(m.position); L.add(gl); return { m, gl };
  });
  const hud = document.getElementById('shipHud');
  let chip = null;
  const card = (force = true) => L.guide && L.guide({ id: 'ship3_log', force, ico: '📜', title: 'المهمة الكبرى: سجل الرحلة الحقيقي (' + log.pages + '/3)', short: '📜 المهمة الكبرى: اجمع ٣ صفحات من سجل الرحلة وشغّل منارة الاستغاثة', lines: [
    '📻 رسالة من الضابط الأول: «القبطان مزّق سجل الرحلة الحقيقي وخبّى صفحاته… لقاها وخلّ سفن الإنقاذ تعرف مكاننا»',
    (log.got[0] ? '✅' : '1️⃣') + ' ممر الصيانة الخارجي: برّا جدار السفينة يسار (جنب المطعم) — انتبه للموج',
    (log.got[1] ? '✅' : '2️⃣') + ' مخزن السلاسل تحت المقدّمة: الباب يسار ورا المهبط الأخير',
    (log.got[2] ? '✅' : '3️⃣') + ' عش المراقبة فوق الصاري الأمامي: اطلع المقدّمة واركب المصعد الأصفر',
    (log.beacon ? '✅' : '🔦') + ' بعد الصفحات الثلاث: شغّل منارة الاستغاثة (✋) — سفينة الإنقاذ بتجي',
  ] });
  if (hud) { chip = document.createElement('span'); chip.style.cssText = 'background:#ffffff18;border-radius:8px;padding:1px 6px'; chip.textContent = '📜 0/3'; chip.addEventListener('click', (e) => { e.stopPropagation(); card(true); }); hud.appendChild(chip); }
  K.trigger({ x: -6, z: 20, r: 4, text: '', fn: () => card(false) });
  K.note({ x: -4.4, y: 0, z: 21.6, title: 'رسالة الضابط الأول 📻', text: 'إلى أي أحد يسمع: القبطان «عاصفة» مزّق سجل الرحلة الحقيقي وخبّى صفحاته بثلاث أماكن ما أحد يروحها: ممر الصيانة برّا الجدار، مخزن السلاسل تحت المقدّمة، وعش المراقبة فوق الصاري. اجمعها وشغّل منارة الاستغاثة — سفن الإنقاذ بتعرف مكاننا الحقيقي.' });
  const beaconU = K.usable({ pos: new V(0.5, NY, MZ), r: 2.6, label: '🔦 شغّل منارة الاستغاثة', use: () => {
    if (log.beacon) return;
    if (log.pages < 3) { say('🔦 المنارة تحتاج الرمز اللي بآخر صفحة… اجمع صفحات السجل كلها أول (' + log.pages + '/3)'); return; }
    log.beacon = true; beaconU.off = true; beam.visible = beamGlow.visible = true; lensM.color.setHex(0xfff7d6);
    L.sfx && L.sfx('win'); L.shake && L.shake(0.25); log.rescueT = 0; rescue.visible = true;
    const g = g0(); if (g) { g.addCoins(200, new V(0, NY + 1.5, MZ)); g.banner && g.banner('📡 وصلت إشارة الاستغاثة!', 'سفينة الإنقاذ جاية — شوف أنوارها بالأفق ↗️ (+٢٠٠ 🪙)'); }
    say('📡 المنارة تشتغل! بعيد بالأفق… أنوار زرقا وحمرا تقرّب. ✅ المهمة الكبرى خلصت');
    if (!S.shipLog) { S.shipLog = true; const g2 = g0(); g2 && g2.persist && g2.persist(); }
  } });

  /* سفينة الإنقاذ (تبين بعد المنارة) */
  const rescue = new THREE.Group(); rescue.visible = false; rescue.userData.dyn = true; L.add(rescue);
  {
    const wM = own(new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.6 })), oM = own(new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.6 }));
    const h = new THREE.Mesh(new THREE.BoxGeometry(9, 3.2, 42), wM); h.position.y = 0.4; rescue.add(h);
    const bow = new THREE.Mesh(new THREE.ConeGeometry(4.5, 9, 4), wM); bow.rotation.x = Math.PI / 2; bow.rotation.y = Math.PI / 4; bow.scale.set(1, 1, 0.7); bow.position.set(0, 0.4, -25.5); rescue.add(bow);
    const st = new THREE.Mesh(new THREE.BoxGeometry(7, 4, 12), wM); st.position.set(0, 4, 4); rescue.add(st);
    const band = new THREE.Mesh(new THREE.BoxGeometry(9.1, 0.8, 30), oM); band.position.set(0, 1.2, 0); rescue.add(band);
    const lights = [[0xef4444, -1.5, 6.6, 2], [0x3b82f6, 1.5, 6.6, 2], [0xffffff, 0, 3, -22], [0xfff1c1, 0, 6.2, -2]];
    rescue.userData.L = lights.map(([c, x, y, z]) => { const s = glowSprite(c, 7, 1); s.material.fog = false; s.position.set(x, y, z); rescue.add(s); return s; });
    const sb = new THREE.Mesh(new THREE.ConeGeometry(4, 70, 14, 1, true), own(new THREE.MeshBasicMaterial({ color: 0xfff6d5, transparent: true, opacity: 0.06, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide })));
    sb.geometry.translate(0, -35, 0); sb.position.set(0, 6.2, -2); rescue.add(sb); rescue.userData.beam = sb;
    rescue.position.set(70, -2.4, 640);
  }

  /* =================== ١٣) حراس زيادة =================== */
  K.enemy({ x: 3.5, y: 0, z: 21, type: 'guard', path: [[3.5, 21], [3.5, 29.5], [-5.5, 29.5], [-5.5, 21]], zone: { x0: -14, x1: 8.8, z0: 1, z1: 31 } });
  K.enemy({ x: -6, y: FCY, z: 482.5, type: 'guard', path: [[-6, 482.5], [6, 482.5]], zone: { x0: -8, x1: 8, z0: 481, z1: 486 } });
  K.enemy({ x: -8, y: 0, z: 483, type: 'guard', path: [[-8, 483], [-8, 490], [1.5, 490], [1.5, 483]], zone: { x0: -10, x1: 5, z0: 481, z1: 493.5 } });
  K.enemy({ x: 8, y: 4.3, z: 326, type: 'guard', path: [[8, 326], [8, 348], [-8, 348]], zone: { x0: -11.5, x1: 11.5, z0: 322.5, z1: 351.5 } });
  K.enemy({ x: -13, y: 0, z: 300, type: 'guard', path: [[-13, 300], [-13, 319]], zone: { x0: -14, x1: -9, z0: 296, z1: 321 } });
  K.trigger({ x: 11, z: 474, r: 3, text: '⚓ المقدّمة! فوق: رافعة المرساة والصاري الأمامي (المصعد الأصفر يوصلك لعش المراقبة). وتحت: مخزن السلاسل — الباب يسار.' });
  K.checkpoint(11, FCY, 481.6, 0);

  /* =================== الحلقة كل فريم =================== */
  let groundY = 0;
  L.anim.push((dt, t) => {
    const P = L.player && L.player.pos; if (!P) return;
    const I = L.stormK || 0.2;
    smoke.material.uniforms.t.value = t; smoke.material.uniforms.uI.value = I;
    /* رذاذ المطر */
    if (L.player.onGround) groundY = P.y;
    const rainOn = L.rainMesh ? L.rainMesh.visible : true, outdoor = Math.abs(P.x) < 15.4 && P.z > 0 && P.z < 507;
    splash.material.uniforms.t.value = t; splash.material.uniforms.uC.value.set(P.x, groundY, P.z); splash.material.uniforms.uOn.value = rainOn && outdoor ? 0.25 + 0.75 * I : 0; splash.visible = rainOn && outdoor;
    /* البرق */
    if (boltT > 0) { boltT -= dt; const on = boltT > 0 && (boltT > 0.3 || (boltT < 0.26 && boltT > 0.05 && Math.sin(boltT * 90) > -0.4)); bolt.visible = on; cloudG.visible = boltT > 0; cloudG.material.opacity = 0.25 * clamp01(boltT / 0.42); bolt.material.opacity = clamp01(boltT / 0.2); }
    else if (bolt.visible || cloudG.visible) { bolt.visible = false; cloudG.visible = false; }
    /* الممر الخارجي: الموجة تدفّك برّا إلا لو ملتصق بالجدار أو متعلّق */
    const pl = L.player;
    if ((L.waveHit || 0) > 0 && onCatwalk(P) && pl.state !== 'hug' && pl.state !== 'hang' && !pl.inLocker) P.x += 3.4 * dt * Math.min(1, L.waveHit / 0.5); /* الموجة تسحبك برّا (٣٫٤م/ث) */
    /* الصفحات */
    for (let i = 0; i < 3; i++) {
      if (log.got[i]) continue; const o = pageObjs[i]; o.m.rotation.y = t * 1.6; o.m.position.y = PAGES[i].p.y + 0.35 + Math.sin(t * 2 + i) * 0.06;
      if (Math.hypot(P.x - o.m.position.x, P.z - o.m.position.z) < 1.5 && Math.abs(P.y + 0.6 - o.m.position.y) < 1.4) {
        log.got[i] = true; log.pages++; o.m.visible = false; o.gl.visible = false; L.sfx && L.sfx('gate');
        const g = g0(); if (g) g.addCoins(25, o.m.position.clone());
        L.guide && L.guide({ id: 'ship3_page' + i, force: true, ico: '📜', title: 'صفحة من سجل الرحلة (' + log.pages + '/3) — ' + PAGES[i].where, lines: PAGES[i].text.concat(log.pages < 3 ? ['📜 باقي ' + (3 - log.pages) + ' — اضغط 📜 فوق تشوف أماكنها'] : ['✅ الصفحات كاملة! اطلع عش المراقبة فوق الصاري الأمامي وشغّل منارة الاستغاثة 🔦']) });
      }
    }
    if (chip) { chip.textContent = log.beacon ? '📜 ✅' : '📜 ' + log.pages + '/3'; chip.style.background = log.beacon ? '#16a34a99' : log.pages === 3 ? '#ca8a0499' : '#ffffff18'; }
    /* المنارة + سفينة الإنقاذ */
    if (log.beacon) { beam.rotation.y = t * 0.9; beamGlow.material.opacity = 0.6 + 0.4 * Math.sin(t * 6); }
    else lens.material.color.setHex(log.pages === 3 && (t % 1) < 0.5 ? 0xfacc15 : 0x334155);
    if (log.rescueT >= 0) {
      log.rescueT += dt; const k = sm(log.rescueT / 70); rescue.position.set(70 - 42 * k, -2.4 + Math.sin(t * 0.8) * 0.4, 640 - 65 * k); rescue.rotation.y = 0.35 - 0.2 * k; rescue.rotation.z = Math.sin(t * 0.7) * 0.03;
      const Ls = rescue.userData.L; Ls[0].visible = (t % 0.8) < 0.4; Ls[1].visible = !Ls[0].visible; rescue.userData.beam.rotation.set(Math.PI / 2 + 0.2, 0, Math.sin(t * 0.5) * 0.6 - 0.4);
    }
  });
  L.add = add0;
  mergeLampGlows(L);
  trimShadows(L);
  blockInterior(L);
  return log;
}

/* ⚡ ظلّ الشمس ما يوصل تحت السطح ولا داخل مبنى الطاقم (السطح والجدران أصلاً مظلّلة) — فالقطع اللي هناك ما تحتاج ترسم ظلّها.
   نفس الشكل بالضبط، وأقل رسم بمرحلة الظلال (ظل الحراس البعيدين ينشال أصلاً بـ enemies.js) */
const inBlock = (x0, x1, z0, z1, y0) => x0 > -11.8 && x1 < 11.8 && z0 > 120.2 && z1 < 149.8 && y0 > -0.2;
function trimShadows(L) {
  L.group.updateMatrixWorld(true); const bb = new THREE.Box3(); let n = 0;
  L.group.traverse((o) => { if (!o.isMesh || !o.castShadow || o.isSkinnedMesh) return; bb.setFromObject(o); if (bb.max.y < -0.3 || inBlock(bb.min.x, bb.max.x, bb.min.z, bb.max.z, bb.min.y)) { o.castShadow = false; n++; } });
  L.shadowTrim = n; return n;
}

/* ⚡ داخل مبنى الطاقم (الأبواب الداخلية، القفص، الخزنة…) ما ينشاف من برّا — ما نرسمه إلا وأنت قريب من المبنى (~٤٠ رسمة أقل من المؤخرة) */
function blockInterior(L) {
  const G = new THREE.Group(), T = new THREE.Group(); G.userData.dyn = T.userData.dyn = true; const bb = new THREE.Box3(), move = [];
  L.group.updateMatrixWorld(true);
  for (const o of L.group.children) {
    if (!(o.userData.dyn || o.isSprite || o.isGroup || o.isPoints)) continue;
    bb.setFromObject(o); if (bb.isEmpty() || !inBlock(bb.min.x, bb.max.x, bb.min.z, bb.max.z, bb.min.y) || bb.max.y > 17) continue; move.push([o, bb.min.y > 11.5]);
  }
  for (const [o, top] of move) (top ? T : G).add(o); L.add(G); L.add(T);
  /* ⚡ ٨٨→~٢٠ رسمة داخل المبنى بنفس الشكل: الخزائن تندمج (نفس دمج السفينة بس داخل المبنى)، والأبواب الـ١٨ برسمتين */
  for (const P of [G, T]) { L.batch.call({ group: P, detached: (L.detached = L.detached || []) }, 80, 2); instDoors(L.doors, P); }
  let a = true, b = true; /* G: الأدوار الثلاثة (من داخلها بس)، T: غرفة الجسر فوق */
  L.anim.push(() => { const P = L.player && L.player.pos; if (!P) return; const near = Math.abs(P.x) < 17 && P.z > 110 && P.z < 160 && P.y > -1.5, va = near && P.y < 11.4, vb = near; if (va !== a) { a = va; G.visible = va; } if (vb !== b) { b = vb; T.visible = vb; } });
  L.blockInside = move.length; return move.length;
}

/* ⚡ توهّج المصابيح (K.lamp) كان كل واحد رسمة لحاله (~٧٠ بالسفينة) — نجمعها كلها بنقاط برسمة وحدة، بنفس الحجم واللون */
function mergeLampGlows(L) {
  const tex = glowTex(), list = [];
  for (const o of L.group.children) if (o.isSprite && o.material.map === tex && !o.userData.dyn && Math.abs(o.scale.x - 3.4) < 1e-3 && Math.abs(o.material.opacity - 0.45) < 1e-3 && o.visible) list.push(o);
  if (list.length < 4) return 0;
  const pts = pointsMesh({ n: list.length, uniforms: { map: { value: tex } },
    vert: FOG_V + 'attribute vec4 aC;uniform float uScale;varying vec3 vC;void main(){vec4 mvPosition=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;gl_PointSize=aC.w*uScale/max(.5,-mvPosition.z);vC=aC.rgb;\n#include <fog_vertex>\n}',
    frag: FOG_F + 'uniform sampler2D map;varying vec3 vC;void main(){vec4 c=texture2D(map,gl_PointCoord);gl_FragColor=vec4(vC*c.rgb*c.a,1.);\n#include <fog_fragment>\n#include <colorspace_fragment>\n}', blending: THREE.AdditiveBlending });
  const pa = pts.geometry.attributes.position, ca = new Float32Array(list.length * 4);
  list.forEach((o, i) => { pa.setXYZ(i, o.position.x, o.position.y, o.position.z); const c = o.material.color, k = o.material.opacity; ca.set([c.r * k, c.g * k, c.b * k, o.scale.x], i * 4); o.removeFromParent(); o.material.dispose(); });
  pts.geometry.setAttribute('aC', new THREE.BufferAttribute(ca, 4)); L.add(pts); L.lampGlows = list.length;
  return list.length;
}
