/* 🪨 صخور حقيقية قريب منك (طقم صخور عليها طحلب من Poly Haven، CC0)
   كل صخرة ٨ آلاف مثلث → ٩٠٠ (tools/nature/build-rocks.mjs)، ومعها خامة لون + خامة تضاريس (normal map).
   الصخور القريبة من اللاعب تتحوّل لصخور حقيقية، والبعيدة تبقى الحجر البسيط. التصادم ما يتغيّر. */
import * as THREE from 'three';
import { GLTFLoader } from 'gltf';
import { MeshoptDecoder } from '../saeq-albatal/lib/libs/meshopt_decoder.module.js';
import { MODEL_V } from './real-trees.js';

const own = (m) => { m.userData.own = true; return m; };
let GLB = null;

/* o = { rocks, rockI, max } — rocks/rockI من valley.js */
export function addRealRocks(L, o) {
  const q0 = new URLSearchParams(location.search).get('realrocks');
  const MAX = q0 != null ? +q0 : o.max; if (!MAX || !o.rockI) return null;
  const api = { n: 0, ready: false }; L.realRocks = api;
  let dead = false; (L.onDispose = L.onDispose || []).push(() => { dead = true; });
  GLB = GLB || new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('models/nature/rocks.glb?v=' + MODEL_V);
  GLB.then((g) => { if (!dead) { build(g); L.warm && L.warm(); } }).catch((e) => console.warn('🪨 real rocks', e));
  const idxOf = new Map(); o.rocks.forEach((t, i) => idxOf.set(t, i));
  let parts = [], cur = new Set(), key = '', tick = 0; const saved = new Map();
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), sc = new THREE.Vector3(), pp = new THREE.Vector3(), z0 = new THREE.Matrix4().makeScale(0, 0, 0), col = new THREE.Color();
  function build(g) { g.scene.updateMatrixWorld(true);
    g.scene.traverse((c) => { if (!c.isMesh) return; const src = c.geometry, geo = new THREE.BufferGeometry();
      for (const k of Object.keys(src.attributes)) { const a = src.attributes[k], n = a.itemSize, f = new Float32Array(a.count * n);
        for (let i = 0; i < a.count; i++) { f[i * n] = a.getX(i); if (n > 1) f[i * n + 1] = a.getY(i); if (n > 2) f[i * n + 2] = a.getZ(i); if (n > 3) f[i * n + 3] = a.getW(i); }
        geo.setAttribute(k, new THREE.BufferAttribute(f, n)); }
      geo.setIndex(src.index); geo.applyMatrix4(c.matrixWorld); geo.computeBoundingSphere();
      const mat = own(new THREE.MeshLambertMaterial({ map: c.material.map, normalMap: c.material.normalMap, normalScale: c.material.normalScale ? c.material.normalScale.clone().multiplyScalar(1.4) : new THREE.Vector2(1.4, 1.4) }));
      const im = new THREE.InstancedMesh(geo, mat, MAX); im.count = 0; im.visible = false; im.castShadow = true; im.receiveShadow = true; im.userData.nobatch = true;
      im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3).fill(1), 3); L.add(im); parts.push(im); });
    api.ready = true; update(); }
  /* على المنحدر: نحط الصخرة على أوطى نقطة حولها عشان ما تطفو من الجهة النازلة */
  const yOf = new Map(), hT = L.terrain && L.terrain.h ? (x, z) => L.terrain.h(x, z) : null;
  const baseY = (t) => { if (yOf.has(t)) return yOf.get(t); let y = t.y; if (hT && Math.abs(hT(t.x, t.z) - t.y) < 8) { /* 🌍 الأرض البعيدة تحت الغيم ما تأثّر على صخور فوق */ const r = t.s * 0.8; for (let a = 0; a < 6; a++) y = Math.min(y, hT(t.x + Math.cos(a * 1.047) * r, t.z + Math.sin(a * 1.047) * r)); } y -= t.s * 0.2; yOf.set(t, y); return y; };
  function update() {
    const P = L.P; if (!P || !P.pos || !parts.length) return; const px = P.pos.x, pz = P.pos.z;
    const sc0 = []; for (const t of o.rocks) { const d = Math.hypot(t.x - px, t.z - pz); if (d < 75) sc0.push([cur.has(t) ? d * 0.85 : d, t]); }
    sc0.sort((a, b) => a[0] - b[0]); const pick = sc0.slice(0, MAX).map((s) => s[1]); const k2 = pick.map((t) => idxOf.get(t)).join(','); if (k2 === key) return; key = k2;
    const next = new Set(pick);
    for (const t of cur) if (!next.has(t)) { const s = saved.get(t); if (s) o.rockI.setMatrixAt(idxOf.get(t), s); saved.delete(t); }
    for (const t of next) if (!cur.has(t)) { const a = new THREE.Matrix4(); o.rockI.getMatrixAt(idxOf.get(t), a); saved.set(t, a); o.rockI.setMatrixAt(idxOf.get(t), z0); }
    cur = next; const n = parts.map(() => 0);
    for (const t of pick) { const v = Math.floor(((t.x * 7.31 + t.z * 3.17) % 1 + 1) % 1 * parts.length), s = t.s * 1.15; q.setFromAxisAngle(up, t.r); m4.compose(pp.set(t.x, baseY(t), t.z), q, sc.set(s, s * (0.85 + ((t.z * 5.3) % 1 + 1) % 1 * 0.3), s));
      const h = ((t.x * 2.9 + t.z * 1.7) % 1 + 1) % 1; col.setRGB(1.55 + h * 0.2, 1.62 + h * 0.14, 1.5 + h * 0.08); /* خامة المسح غامقة → نفتّحها عشان تشبه حجر الوادي الفاتح */ parts[v].setMatrixAt(n[v], m4); parts[v].setColorAt(n[v], col); n[v]++; }
    parts.forEach((im, i) => { im.count = n[i]; im.visible = n[i] > 0; im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; if (n[i]) im.computeBoundingSphere(); });
    o.rockI.instanceMatrix.needsUpdate = true; api.n = pick.length; api.list = pick;
  }
  L.anim.push((dt) => { if ((tick -= dt) > 0) return; tick = 0.4; update(); });
  return api;
}
