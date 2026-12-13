// 🪂 «بدلة الجناح وحبل الخطّاف» (المرحلة 60.7):
//   🪂 بدلة الجناح: وأنت طايح من مكان عالي اضغط القفز مطوّل ← تفرد جناحك وتنزلق. العصا = الاتجاه (ادفعها أكثر = تغطس أسرع)، التدحرج = تفرمل.
//   🪝 حبل الخطّاف: حلقات ذهبية على أطراف الجزر والكوكب والساحة. لما تكون قريبة قدّامك يطلع زر 🪝 (أو G):
//      ترمي الحبل وينسحب فيك وتتمرجح، وتضغط مرة ثانية (أو القفز) وتطير بنفس سرعتك.
import * as THREE from 'three';
const V = THREE.Vector3;
export const ROPE_R = 42;

export function addSkyGear(K, L, S) {
  /* 🪝 أماكن الخطّافات */
  const H = [], POLE = [];
  const add = (x, y, z, pl = 6) => { H.push(new V(x, y, z)); POLE.push(pl); }; /* pl = طول العمود اللي تحته */
  [[-17, -17], [17, -17], [-17, 17], [17, 17]].forEach(([x, z]) => add(x, 15, z, 15));
  (L.skyIsles || []).forEach((I) => { const a = Math.atan2(I.x, I.z) + Math.PI / 2; add(I.x + Math.sin(a) * 10.5, I.y + 14, I.z + Math.cos(a) * 10.5, 14); add(I.x - Math.sin(a) * 10.5, I.y + 14, I.z - Math.cos(a) * 10.5, 14); });
  if (L.skyPlanet) { const M = L.skyPlanet.MARS; for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.3; add(M.x + Math.sin(a) * (M.R - 3), M.y + 12, M.z + Math.cos(a) * (M.R - 3), 16); } }
  if (L.skyCreatures) { const I = L.skyCreatures.ISLE; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => add(I.x + sx * 26, I.y + 14, I.z + sz * 26, 14)); }
  if (L.skyBelow) { const B = L.skyBelow; add(B.TREE.x + 15, -150 + 76, B.TREE.z, 2); add(B.TREE.x - 12, -150 + 64, B.TREE.z + 8, 2); add(B.SPIRE.x, -150 + B.SPIRE.h + 12, B.SPIRE.z, 12); }
  if (L.skyRace) { const P = L.skyRace.COURSES[0].P; const f = P[P.length - 1]; add(f.x + 6, f.y + 8, f.z, 14); }
  (L.extraHooks || []).forEach(([x, y, z, pl]) => add(x, y, z, pl)); /* 🛠️ 60.8 جزر عوالمك */
  L.hooks = H;
  /* أعمدة + حلقات (نسخ جماعية) */
  const gold = new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 0.9, metalness: 0.6, roughness: 0.3 }), pole = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.8 });
  gold.userData.own = pole.userData.own = true;
  const RI = new THREE.InstancedMesh(new THREE.TorusGeometry(0.7, 0.13, 8, 20), gold, H.length), PI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.16, 1, 6), pole, H.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new V(1, 1, 1);
  H.forEach((h, i) => { RI.setMatrixAt(i, m4.compose(h, q.identity(), one)); PI.setMatrixAt(i, m4.compose(new V(h.x, h.y - 0.7 - POLE[i] / 2, h.z), q.identity(), new V(1, POLE[i], 1))); });
  [RI, PI].forEach((m) => { m.userData.nobatch = true; m.frustumCulled = false; m.instanceMatrix.needsUpdate = true; L.add(m); });
  /* علامة الهدف + الحبل */
  const tm = new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.9, depthWrite: false }); tm.userData.own = true;
  const mark = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.07, 6, 28), tm); mark.visible = false; mark.userData.nobatch = true; mark.userData.keepVis = true; L.add(mark);
  const lg = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 1, 0], 3));
  const lm = new THREE.LineBasicMaterial({ color: 0xfef3c7 }); lm.userData.own = true;
  const line = new THREE.Line(lg, lm); line.visible = false; line.frustumCulled = false; line.userData.nobatch = true; line.userData.keepVis = true; L.add(line);

  /* أقرب خطّاف قدّامك وفوقك */
  const tmp = new V();
  L.ropeTarget = (P, yaw, camYaw) => {
    let best = null, bs = 1e9; const fx = Math.sin(camYaw != null ? camYaw : yaw), fz = Math.cos(camYaw != null ? camYaw : yaw);
    for (const h of H) {
      tmp.subVectors(h, P); const d = tmp.length(); if (d > ROPE_R || d < 3 || h.y < P.y - 3) continue;
      const dot = (tmp.x * fx + tmp.z * fz) / (Math.hypot(tmp.x, tmp.z) || 1); if (dot < 0.2 && d > 10) continue;
      const s = d * (1.6 - dot); if (s < bs) { bs = s; best = h; }
    }
    return best;
  };

  /* 🪂 جناح البدلة: غشاء بين اليدين والرجلين (يركب على جسم البطل وقت الانزلاق) */
  const sh = new THREE.Shape(); sh.moveTo(0, 1.5); sh.lineTo(1.5, 1.42); sh.lineTo(0.38, 0.12); sh.lineTo(0, 0.85); sh.lineTo(-0.38, 0.12); sh.lineTo(-1.5, 1.42); sh.lineTo(0, 1.5);
  const wg = new THREE.ShapeGeometry(sh); wg.translate(0, 0, -0.12);
  const wm = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0x7c2d12, emissiveIntensity: 0.3, side: THREE.DoubleSide, roughness: 0.6, transparent: true, opacity: 0.92 }); wm.userData.own = true;
  const wing = new THREE.Mesh(wg, wm); wing.visible = false; wing.castShadow = true; wing.userData.nobatch = true;
  let wingOn = null;
  L.onDispose = L.onDispose || []; L.onDispose.push(() => { wing.removeFromParent(); });

  L.anim.push((dt, t) => {
    const pl = L.player; if (!pl) return; const P = pl.pos;
    /* الجناح */
    if (pl.h && pl.h.root && wingOn !== pl.h.root) { wing.removeFromParent(); pl.h.root.add(wing); wingOn = pl.h.root; }
    const gl = pl.state === 'glide'; wing.visible = gl; if (gl) { const k = Math.min(1, (pl.glT || 0) / 0.25); wing.scale.set(k, 1, 1); }
    /* الحبل */
    if (pl.state === 'rope' && pl.rope) {
      const a = pl.rope.a, pa = lg.attributes.position; pa.setXYZ(0, P.x + Math.sin(pl.yaw) * 0.15, P.y + 2.05, P.z + Math.cos(pl.yaw) * 0.15); pa.setXYZ(1, a.x, a.y, a.z); pa.needsUpdate = true; line.visible = true; mark.visible = false;
    } else {
      line.visible = false;
      const tg = L.ropeNow; if (tg && pl.state !== 'rope') { mark.visible = true; mark.position.copy(tg); mark.lookAt(P.x, P.y + 1.5, P.z); const s = 1 + Math.sin(t * 6) * 0.12; mark.scale.set(s, s, s); } else mark.visible = false;
    }
  });
  L.skyGear = { H, wing, line, mark };
}
