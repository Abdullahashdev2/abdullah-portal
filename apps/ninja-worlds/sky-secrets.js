// 🪶 «أسرار الجزر» (المرحلة 60.2): كل جزيرة بسماء البوابات فيها ريشة مخبّاة، وفيه ٣ جزر سرّية ما تبان بسهولة.
// ثلاث أنواع أسرار (بدون قراءة كثير):
//   🧰 صندوق مخبّى ورا الزينة: تضغط ✋ وينفتح وتطلع الريشة.
//   🔮 ٣ كرات مطفية: تلمسها كلها خلال ١٢ ثانية وتطلع الريشة (وإلا ترجع تنطفي).
//   👀 تحت الجزيرة: الريشة معلّقة تحت الصخر، لازم تطير تحتها.
// كل ريشة = ١٠ عملات. كلها = أثر ذهبي وأنت طاير + ١٠٠ عملة.
import * as THREE from 'three';
const V = THREE.Vector3;
const KINDS = ['chest', 'under', 'orbs'];
const ORB_T = 12;
/* الجزر السرّية: وحدة داخل بحر الغيم، ووحدة عالية فوق، ووحدة ورا الجبال القريبة */
const HIDDEN = [
  { id: 'h1', a: 0.35, r: 92, y: -36, hint: '☁️ داخل الغيم' },
  { id: 'h2', a: 2.45, r: 210, y: 62, hint: '⛅ فوق عالي' },
  { id: 'h3', a: 4.15, r: 250, y: 4, hint: '🏔️ بعيد ورا الجزر' },
];

export function addSkySecrets(K, L, S) {
  const isles = L.skyIsles || []; if (!isles.length) return;
  S.skyF = S.skyF || {};
  const F = [];
  const feather = (id, p, shown = true) => { const f = { id, p: p.clone(), got: !!S.skyF[id], shown }; F.push(f); return f; };

  isles.forEach((I, i) => {
    const kind = KINDS[i % 3], id = I.id + ':' + kind; I.kind = kind;
    if (kind === 'under') { feather(id, new V(I.x, I.y - 21, I.z)); return; /* الصخر تحت الجزيرة يوصل لين ١٨ م تقريبًا */ }
    if (kind === 'chest') {
      /* الصندوق بزاوية الجزيرة ورا الزينة */
      const cx = I.x + 8, cz = I.z + 8, g = new THREE.Group(); g.position.set(cx, I.y, cz); g.rotation.y = Math.atan2(I.x - cx, I.z - cz); L.add(g);
      const wood = new THREE.MeshStandardMaterial({ color: 0x7c4a1e, roughness: 0.8 }), band = new THREE.MeshStandardMaterial({ color: 0xd4a72c, metalness: 0.8, roughness: 0.35 });
      wood.userData.own = band.userData.own = true;
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.6, 0.75), wood); base.position.y = 0.3; base.castShadow = true; g.add(base);
      const hinge = new THREE.Group(); hinge.position.set(0, 0.6, -0.375); g.add(hinge); hinge.userData.dyn = true;
      const lid = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.22, 0.79), wood); lid.position.set(0, 0.11, 0.375); hinge.add(lid);
      const lock = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.2, 0.06), band); lock.position.set(0, 0.02, 0.79); hinge.add(lock);
      const f = feather(id, new V(cx, I.y + 1.5, cz), false);
      const open = () => { let k = 0; L.anim.push((dt) => { if (k >= 1) return; k = Math.min(1, k + dt / 0.6); hinge.rotation.x = -k * 1.9; }); };
      if (f.got) hinge.rotation.x = -1.9;
      else K.usable({ pos: new V(cx, I.y, cz), r: 1.7, label: '🧰 افتح الصندوق', use: () => { if (f.shown) return; f.shown = true; open(); L.sfx && L.sfx('gate'); L.tone && L.tone(523, 0.3, 0, 0.12); L.tone && L.tone(784, 0.4, 0.15, 0.12); L.emit && L.emit(new V(cx, I.y + 1, cz), { color: 0xfde047, count: 30, speed: 3, up: 2, life: 0.8, size: 0.2, grav: 3 }); } });
      return;
    }
    /* 🔮 الكرات: ٣ بزوايا الجزيرة */
    const f = feather(id, new V(I.x, I.y + 2.2, I.z + 5), false);
    const orbs = [[-8, -7], [8, -7], [0, 8.5]].map(([dx, dz]) => {
      const x = I.x + dx, z = I.z + dz;
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 1.1, 10), new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.7 })); ped.material.userData.own = true; ped.position.set(x, I.y + 0.55, z); ped.castShadow = true; L.add(ped);
      const m = new THREE.MeshStandardMaterial({ color: 0x334155, emissive: 0x38bdf8, emissiveIntensity: 0.05, roughness: 0.2 }); m.userData.own = true;
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.38, 18, 12), m); orb.position.set(x, I.y + 1.45, z); orb.userData.dyn = true; L.add(orb);
      return { x, z, y: I.y, m, on: false };
    });
    const set = (o, on) => { o.on = on; o.m.emissiveIntensity = on ? 2.4 : 0.05; o.m.color.setHex(on ? 0xbae6fd : 0x334155); };
    if (f.got) { orbs.forEach((o) => set(o, true)); return; }
    let T = 0;
    L.anim.push((dt) => {
      if (f.shown) return; const P = L.player && L.player.pos; if (!P) return;
      if (T > 0) { T -= dt; if (T <= 0) { orbs.forEach((o) => set(o, false)); L.say('⏳ انطفت! المس الكرات الثلاث أسرع'); L.tone && L.tone(220, 0.4, 0, 0.1); } }
      for (const o of orbs) if (!o.on && Math.hypot(P.x - o.x, P.z - o.z) < 1.25 && Math.abs(P.y - o.y) < 2.6) {
        set(o, true); if (T <= 0) T = ORB_T; const n = orbs.filter((q) => q.on).length; L.tone && L.tone(440 + n * 110, 0.3, 0, 0.13);
        if (n === 3) { f.shown = true; T = 0; L.say('✨ الكرات الثلاث ضوت! طلعت الريشة'); L.emit && L.emit(f.p.clone(), { color: 0xbae6fd, count: 40, speed: 4, life: 0.8, size: 0.22, grav: 0 }); }
        else L.say(`🔮 ${n}/3 — بسرعة قبل ما تنطفي!`);
      }
    });
  });

  /* 🏝️ الجزر السرّية */
  HIDDEN.forEach((h) => {
    const x = Math.sin(h.a) * h.r, z = Math.cos(h.a) * h.r;
    K.plat({ x, y: h.y, z, w: 7, d: 7, h: 1.4, m: 'marble', tile: 3, rockDepth: 6 });
    K.crystal({ x: x - 2, y: h.y, z: z - 2, color: 0xfde047, s: 0.8 });
    feather(h.id, new V(x + 1, h.y + 1.3, z + 1));
  });

  const TOTAL = F.length; let got = F.filter((f) => f.got).length;
  /* الريش: نسخ جماعية = رسمة وحدة. تلف وتطلع وتنزل */
  const fg = new THREE.OctahedronGeometry(0.5, 0); fg.scale(0.65, 2, 0.16); /* كبيرة شوي عشان تبان من بعيد */
  const fm = new THREE.MeshStandardMaterial({ color: 0xfff7d6, emissive: 0xfacc15, emissiveIntensity: 1.6, roughness: 0.3, metalness: 0.3 }); fm.userData.own = true;
  const fi = new THREE.InstancedMesh(fg, fm, Math.max(1, TOTAL)); fi.userData.nobatch = true; fi.frustumCulled = false; L.add(fi);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new V(1, 1, 1), zero = new V(), pp = new V();
  const seen = {};
  L.skySecrets = { F, get got() { return got; }, TOTAL };
  L.anim.push((dt, t) => {
    const P = L.player && L.player.pos;
    F.forEach((f, i) => {
      const vis = f.shown && !f.got; e.set(0.25, t * 1.8 + i, Math.sin(t * 2 + i) * 0.2); q.setFromEuler(e); pp.copy(f.p); pp.y += Math.sin(t * 2.2 + i) * 0.18;
      fi.setMatrixAt(i, m4.compose(pp, q, vis ? one : zero));
      if (!vis || !P) return;
      const d2 = (P.x - f.p.x) ** 2 + (P.y + 0.9 - f.p.y) ** 2 + (P.z - f.p.z) ** 2;
      if (d2 < 60 * 60 && Math.random() < dt * 3 && L.emit) L.emit(f.p.clone().add(new V((Math.random() - 0.5) * 1.2, (Math.random() - 0.5) * 1.2, (Math.random() - 0.5) * 1.2)), { color: 0xfde047, count: 1, speed: 0.4, life: 0.8, size: 0.12, grav: -0.5 });
      if (d2 < 1.7 * 1.7) {
        f.got = true; S.skyF[f.id] = true; got++;
        L.emit && L.emit(f.p.clone(), { color: 0xfde047, count: 50, speed: 5, life: 0.8, size: 0.22, grav: 0 });
        L.tone && L.tone(880, 0.25, 0, 0.12); L.tone && L.tone(1320, 0.35, 0.1, 0.1);
        L.coins && L.coins(10, f.p.clone().setY(f.p.y - 1.2));
        if (got === TOTAL) { S.skyGold = true; L.coins && L.coins(100); L.sfx && L.sfx('win'); L.say('🌟 جمعت كل ريش السما! أثرك وأنت طاير صار ذهبي +١٠٠ 🪙'); }
        else L.say(`🪶 ريشة السما ${got}/${TOTAL}  +١٠ 🪙`);
        L.persist && L.persist();
      }
    });
    fi.instanceMatrix.needsUpdate = true;
    /* 💡 تلميح أول ما تنزل على جزيرة (مرة وحدة لكل جزيرة بالجلسة) */
    if (!P || !L.player.onGround) return;
    for (const I of isles) {
      if (seen[I.id] || Math.abs(P.x - I.x) > 11 || Math.abs(P.z - I.z) > 11 || Math.abs(P.y - I.y) > 1.5) continue;
      seen[I.id] = true; const f = F.find((x) => x.id === I.id + ':' + I.kind); if (!f || f.got) continue;
      L.say(I.kind === 'chest' ? '🧰 فيه صندوق مخبّى بهالجزيرة… دوّر ورا الأشياء' : I.kind === 'orbs' ? '🔮 ٣ كرات مطفية: المسها كلها خلال ١٢ ثانية!' : '👀 الريشة مو فوق… طير تحت الجزيرة');
    }
  });
  /* أول ما تدخل الساحة: كم ريشة عندك (وتلميح للجزر السرّية بعد ما تخلّص ريش الجزر) */
  setTimeout(() => {
    if (!got || got >= TOTAL) return;
    const left = HIDDEN.filter((h) => !S.skyF[h.id]);
    L.say(`🪶 ريش السما: ${got}/${TOTAL}` + (got >= TOTAL - left.length && left.length ? ` — باقي جزر سرّية: ${left.map((h) => h.hint).join('، ')}` : ''));
  }, 2600);
}
