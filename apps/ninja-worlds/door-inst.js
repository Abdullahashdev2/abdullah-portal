// ⚡ أبواب كثيرة بنفس الشكل واللون (ممرات مبنى الطاقم بالسفينة: ١٨ باب) — كل باب كان رسمتين (الباب + الخط الأصفر).
// الحين كلها برسمتين بس (InstancedMesh)، وكل باب يتحرك لحاله مثل قبل بالضبط: نأخذ مكانه كل رسمة من قطعته الأصلية
// (القطعة الأصلية تبقى بمكانها للتصادم والكاميرا بس ما تنرسم). الأبواب المقفولة (يتغير لون خطها) تبقى مثل ما هي.
import * as THREE from 'three';

const HID = new THREE.MeshBasicMaterial({ visible: false });
const msig = (m) => [m.type, m.color && m.color.getHex(), m.emissive && m.emissive.getHex(), m.emissiveIntensity, m.roughness, m.metalness, m.map && m.map.uuid, m.transparent, m.opacity, m.side, m.vertexColors, m.fog, m.depthWrite, m.blending].join();
const gsig = (g) => g.type + JSON.stringify(g.parameters || g.uuid);

export function instDoors(doors, parent) {
  const sets = new Map();
  for (const D of doors || []) {
    const b = D.b && D.b.mesh, s = D.stripe;
    if (D.lock || !b || !s || b.parent !== parent || s.parent !== b || b.children.length !== 1 || Array.isArray(b.material) || Array.isArray(s.material) || !b.material.visible || !b.visible || !s.visible) continue;
    const k = [msig(b.material), gsig(b.geometry), msig(s.material), gsig(s.geometry), b.castShadow, b.receiveShadow, s.castShadow, s.receiveShadow, b.renderOrder, s.renderOrder].join('#');
    let l = sets.get(k); if (!l) sets.set(k, (l = [])); l.push(D);
  }
  let n = 0;
  for (const list of sets.values()) {
    if (list.length < 3) continue;
    const b0 = list[0].b.mesh, s0 = list[0].stripe, N = list.length;
    const body = new THREE.InstancedMesh(b0.geometry, b0.material, N), band = new THREE.InstancedMesh(s0.geometry, s0.material, N);
    for (const [im, o] of [[body, b0], [band, s0]]) { im.castShadow = o.castShadow; im.receiveShadow = o.receiveShadow; im.renderOrder = o.renderOrder; im.userData.dyn = true; im.name = 'doors'; }
    const last = new Float32Array(N * 16).fill(NaN), m = new THREE.Matrix4();
    const sync = () => {
      let ch = false;
      for (let i = 0; i < N; i++) {
        const b = list[i].b.mesh; b.updateMatrix(); const e = b.matrix.elements; let same = true;
        for (let j = 0; j < 16; j++) if (e[j] !== last[i * 16 + j]) { same = false; break; }
        if (same) continue; last.set(e, i * 16); ch = true;
        body.setMatrixAt(i, b.matrix); list[i].stripe.updateMatrix(); band.setMatrixAt(i, m.multiplyMatrices(b.matrix, list[i].stripe.matrix));
      }
      if (ch) body.instanceMatrix.needsUpdate = band.instanceMatrix.needsUpdate = true;
    };
    sync();
    /* حدود القص: تغطي الباب وهو مفتوح فوق كمان */
    let lift = 0; for (const D of list) lift = Math.max(lift, D.h || 2.5);
    for (const im of [body, band]) { im.computeBoundingSphere(); im.boundingSphere.radius += lift; }
    /* نحدّث المكان وقت الرسم نفسه (بعد ما اللعبة تحرك الأبواب بنفس الإطار) — بدون تأخير إطار */
    body.updateMatrixWorld = function (f) { sync(); return THREE.InstancedMesh.prototype.updateMatrixWorld.call(this, f); };
    for (const D of list) {
      const b = D.b.mesh, s = D.stripe;
      if (b !== b0 && b.material.userData.own) b.material.dispose(); if (s !== s0 && s.material.userData.own) s.material.dispose();
      b.material = HID; s.material = HID; b.castShadow = s.castShadow = false;
    }
    parent.add(body, band); n += N;
  }
  return n;
}
