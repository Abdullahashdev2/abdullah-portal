// 🕊️ «سماء البوابات» (المرحلة 60.1): الساحة صارت نقطة اتصال وسط سما كبيرة.
// كل عالم له جزيرة طايرة بنفس اتجاه بوابته بالحلقة (تطير من بوابته لبرّا وتوصل جزيرته)، وعليها بوابة ثانية له.
// وبين الجزر «حلقات الريح»: تطير من داخلها وتجمعها.
import * as THREE from 'three';
const V = THREE.Vector3;

/* شكل كل جزيرة من عالمها: نوع الأرض + زينة بسيطة من قطع العُدّة */
const THEME = {
  w1: { m: 'sand', deco: (K, x, y, z) => { K.column({ x: x - 6, y, z: z - 5, h: 5 }); K.column({ x: x + 6, y, z: z - 5, h: 3.2, broken: true }); K.crystal({ x: x - 6, y, z: z + 6, color: 0xffc94d, s: 0.9 }); } },
  w2: { m: 'marble', deco: (K, x, y, z) => { K.crystal({ x: x + 6, y, z: z + 5, color: 0xc084fc, s: 1.1 }); K.monolith({ x: x - 6, y, z: z - 4, color: 0xc4b5fd }); } },
  w3: { m: 'sand', deco: (K, x, y, z) => { K.palm({ x: x - 7, y, z: z + 4, s: 1.1 }); K.palm({ x: x + 7, y, z: z - 5 }); K.arch({ x, y, z: z - 7, w: 5, h: 4.5, m: 'sand' }); } },
  w4: { m: 'marble', deco: (K, x, y, z) => { K.coral({ x: x - 6, y, z: z + 5, color: 0xfb7185 }); K.coral({ x: x + 6, y, z: z + 4, color: 0x22d3ee, s: 1.2 }); K.coral({ x: x + 5, y, z: z - 6, color: 0xfacc15 }); } },
  w5: { m: 'dark', deco: (K, x, y, z) => { K.banner({ x: x - 6, y: y + 3, z: z - 6, color: 0x4c1d95 }); K.banner({ x: x + 6, y: y + 3, z: z - 6, color: 0x4c1d95 }); K.brazier({ x: x - 5, y, z: z + 5, color: 0xa78bfa }); } },
  w6: { m: 'rock', deco: (K, x, y, z) => { K.brazier({ x: x - 5, y, z: z + 5 }); K.brazier({ x: x + 5, y, z: z + 5 }); K.crystal({ x: x + 6, y, z: z - 5, color: 0xff7a1a, s: 1.2 }); } },
  w7: { m: 'wood', deco: (K, x, y, z) => { K.column({ x: x + 5, y, z: z - 5, h: 7, r: 0.3, m: 'wood' }); K.banner({ x: x + 5, y: y + 6, z: z - 5, color: 0x0f172a, h: 2.4 }); } },
  w8: { m: 'metal', deco: (K, x, y, z) => { K.monolith({ x: x - 6, y, z: z - 4, color: 0xf472b6 }); K.monolith({ x: x + 6, y, z: z - 4, color: 0x22d3ee }); } },
  w12: { m: 'rock', deco: (K, x, y, z) => { K.tree({ x: x - 6, y, z: z + 5, s: 1.1, color: 0xdc2626 }); K.banner({ x: x + 6, y: y + 3, z: z - 5, color: 0xb91c1c }); } },
  w17: { m: 'sand', deco: (K, x, y, z) => { K.palm({ x: x - 7, y, z: z + 5, s: 1.2 }); K.palm({ x: x + 6, y, z: z - 6 }); K.brazier({ x: x + 6, y, z: z + 5, color: 0xff9a3c }); } },
  w21: { m: 'cave', deco: (K, x, y, z) => { K.crystal({ x: x - 6, y, z: z + 5, color: 0x67e8f9, s: 1.1 }); K.tree({ x: x + 6, y, z: z - 5, s: 1.0, color: 0x7dd3fc }); K.brazier({ x: x + 6, y, z: z + 5, color: 0xa5f3fc }); } },
  w20: { m: 'marble', deco: (K, x, y, z) => { K.crystal({ x: x - 6, y, z: z + 5, color: 0xc084fc, s: 1.1 }); K.tree({ x: x + 6, y, z: z - 5, s: 1.0, color: 0xf9a8d4 }); K.brazier({ x: x + 6, y, z: z + 5, color: 0xe9d5ff }); } },
  w19: { m: 'sand', deco: (K, x, y, z) => { K.column({ x: x - 6, y, z: z + 5, h: 6.5 }); K.crystal({ x: x + 6, y, z: z - 5, color: 0xf5c46b, s: 1.1 }); K.brazier({ x: x + 6, y, z: z + 5, color: 0xf5c46b }); } },
  w18: { m: 'dark', deco: (K, x, y, z) => { K.crystal({ x: x - 6, y, z: z + 5, color: 0xff8a2a, s: 1.3 }); K.crystal({ x: x + 6, y, z: z - 5, color: 0xffb05a }); K.brazier({ x: x + 6, y, z: z + 5, color: 0xff7a2a }); } },
  w15: { m: 'marble', deco: (K, x, y, z) => { K.tree({ x: x - 6, y, z: z + 5, s: 1.1, color: 0xfacc15 }); K.brazier({ x: x + 6, y, z: z + 5, color: 0xfbbf24 }); } },
  w13: { m: 'rock', deco: (K, x, y, z) => { K.tree({ x: x - 6, y, z: z + 5, s: 1.2, color: 0xf9a8d4 }); K.tree({ x: x + 6, y, z: z - 5, color: 0xf9a8d4 }); } },
};

export function addSkyHub(K, L, S, RING, plan) {
  const isles = [];
  RING.forEach((w, i) => {
    const th = THEME[w.id]; if (!th) return;
    const D = 120 + (i % 3) * 38, y = -6 + (i % 4) * 9, x = Math.sin(w.a) * D, z = Math.cos(w.a) * D;
    K.plat({ x, y, z, w: 22, d: 22, h: 2, m: th.m, tile: 3, rockDepth: 14 });
    th.deco(K, x, y, z);
    const open = w.open !== false, rot = w.a;
    K.portal({ x: x - Math.sin(rot) * 3, y, z: z - Math.cos(rot) * 3, rot, to: w.id, color: w.col, active: open, locked: !open && w.msg, modes: w.modes,
      label: open ? (S.done[w.id] ? '✓ ' : '') + w.nm : (w.paid ? (plan.ico || '⭐') + ' ' : '🔒 ') + w.nm });
    isles.push({ id: w.id, nm: w.nm, x, y, z });
  });
  L.skyIsles = isles;

  /* 🌀 حلقات الريح: وحدة بين كل جزيرتين (فوق شوي). نسخ جماعية = رسمة وحدة. تطير من داخلها = تنجمع */
  const rings = [];
  for (let i = 0; i < isles.length; i++) {
    const a = isles[i], b = isles[(i + 1) % isles.length], m = new V((a.x + b.x) / 2, Math.max(a.y, b.y) + 8 + (i % 2) * 6, (a.z + b.z) / 2);
    m.x *= 0.85; m.z *= 0.85;
    rings.push({ p: m, yaw: Math.atan2(b.x - a.x, b.z - a.z), got: false });
  }
  const N = rings.length, rm = new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x38bdf8, emissiveIntensity: 1.4, roughness: 0.3, metalness: 0.2 });
  rm.userData.own = true;
  const ringI = new THREE.InstancedMesh(new THREE.TorusGeometry(3.2, 0.22, 10, 40), rm, Math.max(1, N));
  ringI.userData.nobatch = true; ringI.frustumCulled = false; L.add(ringI);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new V(1, 1, 1), zero = new V(0, 0, 0);
  const place = (r, i, t) => { e.set(0, r.yaw + Math.sin(t * 0.6 + i) * 0.15, 0); q.setFromEuler(e); m4.compose(r.p, q, r.got ? zero : one); ringI.setMatrixAt(i, m4); };
  rings.forEach((r, i) => place(r, i, 0)); ringI.instanceMatrix.needsUpdate = true;
  let got = 0;
  L.skyRings = { rings, get got() { return got; }, N };
  L.anim.push((dt, t) => {
    const P = L.player && L.player.pos; if (!P) return;
    for (let i = 0; i < N; i++) {
      const r = rings[i]; place(r, i, t); if (r.got) continue;
      const dx = P.x - r.p.x, dy = P.y + 0.9 - r.p.y, dz = P.z - r.p.z;
      if (dx * dx + dy * dy + dz * dz < 3.4 * 3.4) {
        r.got = true; got++;
        L.emit && L.emit(r.p.clone(), { color: 0xbae6fd, count: 40, speed: 6, life: 0.7, size: 0.25, grav: 0 });
        L.tone && L.tone(660 + got * 40, 0.25, 0, 0.14); L.tone && L.tone(990 + got * 60, 0.3, 0.08, 0.1);
        if (got === N) { L.say('🏆 جمعت كل حلقات الريح! أنت سيد السما 🕊️'); L.sfx && L.sfx('win'); S.skyRings = true; }
        else L.say(`🌀 حلقة ريح ${got}/${N}`);
      }
    }
    ringI.instanceMatrix.needsUpdate = true;
  });
}
