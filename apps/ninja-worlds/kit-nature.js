/* 🌳 الطبيعة الحقيقية بكل العوالم (المرحلة ٥٩٫٦)
   أشجار K.tree بكل عالم صارت «نسخ جماعية» (رسمتين بدل رسمة لكل شجرة)، وأقربها لك تتحوّل لشجرة حقيقية
   (جاكرندا خضراء، أو مزهرة بلون شجرة العالم: وردي، أصفر، بنفسجي…). والعالم اللي فيه أرض عشب
   (L.plantGround أو L.plantRects) يطلع فيه عشب وسرخس وورد حقيقي حولك. */
import * as THREE from 'three';
import { mergeGeometries } from '../saeq-albatal/lib/utils/BufferGeometryUtils.js';
import { addRealTrees } from './real-trees.js';
import { addRealPlants } from './real-plants.js';

const own = (m) => { m.userData.own = true; return m; };
const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
/* لون زهر الجاكرندا بالخامة (تقريبًا، خطّي) → نحسب كم نضرب عشان يطلع لون شجرة العالم */
const BLOSSOM = [0.33, 0.25, 0.66];

export function finishKitNature(L, list, lite) {
  if (!list.length && !L.plantGround && !L.plantRects) return;
  if (!L.windT) { L.windT = { value: 0 }; L.anim.push((dt, t) => { L.windT.value = t; }); }
  const trees = [], byK = { 0: [], 1: [], 2: [], 3: [] }, c = new THREE.Color(), hsl = {};
  for (const d of list) {
    c.setHex(d.color); c.getHSL(hsl);
    const green = hsl.s < 0.18 || (hsl.h > 0.17 && hsl.h < 0.47), k = green ? 1 : 3;
    /* نخلط بين لون الخامة ولون الشجرة (لو ضربنا كامل يطلع غامق ومحمّر) ونفتّح شوي */
    const tint = green ? null : [0, 1, 2].map((i) => Math.max(0.45, Math.min(2.2, (0.45 + 0.55 * [c.r, c.g, c.b][i] / BLOSSOM[i] * 0.62) * 1.18)));
    const t = { x: d.x, y: d.y, z: d.z, s: d.s * 0.78, ks: d.s, r: hash(d.x, d.z) * 6.283, k, tint, color: d.color };
    trees.push(t); byK[k].push(t);
  }
  /* الشكل البسيط (نفس شكل K.tree القديم) كنسخ جماعية: جذع وحدة، وتاج لكل نوع */
  let trunkI = null; const leafI = {};
  if (trees.length) {
    const tg = new THREE.CylinderGeometry(0.16, 0.28, 2.4, 7); tg.rotateZ(0.08); tg.translate(0, 1.2, 0);
    const parts = [[0, 2.8, 0, 1.3], [0.8, 2.5, 0.3, 0.9], [-0.7, 2.6, -0.2, 1], [0.1, 3.4, -0.4, 0.8]].map(([a, b, cc, r]) => { const g = new THREE.IcosahedronGeometry(r, 0); g.translate(a, b, cc); return g; });
    const lg = mergeGeometries(parts);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), sc = new THREE.Vector3(), p = new THREE.Vector3();
    const place = (im, t, i) => { q.setFromAxisAngle(up, t.r); m4.compose(p.set(t.x, t.y, t.z), q, sc.setScalar(t.ks)); im.setMatrixAt(i, m4); };
    trunkI = new THREE.InstancedMesh(tg, own(new THREE.MeshStandardMaterial({ color: 0x5b3a29, roughness: 0.9 })), trees.length);
    trees.forEach((t, i) => place(trunkI, t, i));
    for (const k of [1, 3]) { const l = byK[k]; if (!l.length) continue;
      const im = new THREE.InstancedMesh(lg, own(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, flatShading: true })), l.length);
      l.forEach((t, i) => { place(im, t, i); im.setColorAt(i, c.setHex(t.color)); }); leafI[k] = im; }
    for (const im of [trunkI, ...Object.values(leafI)]) { im.castShadow = true; im.receiveShadow = true; im.userData.nobatch = true; im.computeBoundingSphere(); L.add(im); }
    L.kitTrees = trees;
    const n = trees.length, kinds = [1, 3].filter((k) => byK[k].length);
    addRealTrees(L, { trees, byK, trunkI, leafI, kinds, petals: 0, max: Math.min(n, lite ? 8 : 14), near: lite ? 2 : 4, start: Math.min(n, lite ? 6 : 14), min: Math.min(n, lite ? 3 : 5) });
  }
  /* 🌿 أرض عشب؟ نزرع فيها نباتات حقيقية */
  const rects = L.plantRects, ground = L.plantGround || (rects && ((x, z) => { for (const r of rects) if (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1) return r.y; return null; }));
  if (ground) addRealPlants(L, { lite, trees, meadow: L.plantMeadow, ok: ground });
}
