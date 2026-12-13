// 🦅 «جزيرة المخلوقات» (المرحلة 60.6): جزيرة غابة طايرة فيها مخلوقات من تصميمنا:
//   🦅 طائر الريح: تركب على ظهره (✋ عند العش) ويطير فيك أسرع من طيرانك (×١٫٦). تنزل = يرجع لعشه.
//   🐢 سلحفاة الجبل: سلحفاة عملاقة فوق ظهرها عشب وشجرة، تمشي حول الجزيرة وتقدر توقف على ظهرها.
//   🪼 قناديل السما: تطفو حول الجزيرة، تنط عليها وترميك لفوق.
//   🟡 كرات الزغب: مخلوقات صغيرة مدوّرة تنط وتهرب منك وترجع.
//   🐋 حوت السما: حوت ضخم يلف حول كل السما ببطء، وتقدر تنزل على ظهره!
// «📖 دفتر المخلوقات»: تقرّب من كل مخلوق وينكتب بالدفتر (+١٠). الخمسة = «صديق المخلوقات» +٦٠.
import * as THREE from 'three';
const V = THREE.Vector3;
export const ISLE = { x: -130, y: 20, z: -190, w: 56 };
const WHALE = { r: 330, y: 70, sp: 7 };
const own = (m) => { m.userData.own = true; return m; };
const std = (color, o = {}) => own(new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...o }));
const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

function makeBird() {
  const g = new THREE.Group(), teal = std(0x0f766e), belly = std(0xccfbf1), gold = std(0xfbbf24, { metalness: 0.3, roughness: 0.4 }), beakM = std(0xf97316), eyeM = std(0x0f172a, { roughness: 0.2 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), teal); body.scale.set(1.5, 1.2, 2.6); g.add(body);
  const bel = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), belly); bel.scale.set(1.25, 0.9, 2.2); bel.position.set(0, -0.35, 0.1); g.add(bel);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.95, 16, 12), teal); head.position.set(0, 1.1, 2.6); g.add(head);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.2, 8), beakM); beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.95, 3.75); g.add(beak);
  [-1, 1].forEach((s) => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), eyeM); e.position.set(0.55 * s, 1.35, 3.25); g.add(e); });
  const crest = new THREE.Mesh(new THREE.ConeGeometry(0.25, 1.3, 6), gold); crest.position.set(0, 2.1, 2.2); crest.rotation.x = -0.6; g.add(crest);
  const wings = [-1, 1].map((s) => {
    const w = new THREE.Group(); w.position.set(1.2 * s, 0.5, 0.3); g.add(w);
    const a = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.18, 2.2), teal); a.position.x = 1.7 * s; w.add(a);
    const tip = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 1.6), gold); tip.position.set(4.4 * s, 0, -0.3); tip.rotation.y = 0.25 * s; w.add(tip);
    return w;
  });
  const tail = new THREE.Group(); tail.position.set(0, 0.2, -2.4); g.add(tail);
  [-0.4, 0, 0.4].forEach((r) => { const f = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.1, 2.4), r ? teal : gold); f.position.set(Math.sin(r) * 1.1, 0, -1.1); f.rotation.y = r; tail.add(f); });
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
  g.userData.dyn = true; g.userData.nobatch = true; g.userData.keepVis = true;
  return { g, wings, tail, head };
}

function makeWhale() {
  const g = new THREE.Group(), top = std(0x334e7a, { roughness: 0.55 }), bel = std(0xdbeafe, { roughness: 0.6 }), glow = std(0x0b1220, { emissive: 0x67e8f9, emissiveIntensity: 1.6 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 14), top); body.scale.set(7, 6, 20); g.add(body);
  const b2 = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10), bel); b2.scale.set(6.3, 4.6, 18.5); b2.position.y = -1.6; g.add(b2);
  const tail = new THREE.Group(); tail.position.set(0, 0, -18); g.add(tail);
  const stem = new THREE.Mesh(new THREE.ConeGeometry(3, 10, 12), top); stem.rotation.x = -Math.PI / 2; stem.position.z = -4; tail.add(stem);
  [-1, 1].forEach((k) => { const f = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.5, 3.6), top); f.geometry.translate(4 * k, 0, 0); f.position.set(0, 0, -8.5); f.rotation.y = 0.45 * k; tail.add(f); }); /* ذيل بفصّين */
  const fins = [-1, 1].map((s) => { const f = new THREE.Mesh(new THREE.BoxGeometry(9, 0.5, 3.5), top); f.geometry.translate(4.5 * s, 0, 0); f.geometry.rotateY(-0.5 * s); f.position.set(5.5 * s, -2.5, 6); g.add(f); return f; });
  const spots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.45, 8, 6), glow, 14); const m4 = new THREE.Matrix4();
  for (let i = 0; i < 14; i++) { const k = i % 7, s = i < 7 ? 1 : -1; m4.makeTranslation(s * (4.5 - k * 0.2), 2.5 - k * 0.2, 10 - k * 3.2); spots.setMatrixAt(i, m4); } spots.frustumCulled = false; g.add(spots);
  [-1, 1].forEach((s) => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.6, 10, 8), glow); e.position.set(5.6 * s, 0.4, 14); g.add(e); });
  g.userData.dyn = true; g.userData.nobatch = true; g.userData.keepVis = true;
  return { g, tail, fins };
}

function makeTurtle() {
  const g = new THREE.Group(), shell = std(0x4d5b2a, { roughness: 0.9, flatShading: true }), skin = std(0x8b9a5b), grass = std(0x4ade80), bark = std(0x6b4f2a);
  const sh = new THREE.Mesh(new THREE.SphereGeometry(6, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), shell); sh.scale.y = 0.55; sh.position.y = 2.2; g.add(sh);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 4.6, 0.6, 14), grass); top.position.y = 5.2; g.add(top);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 3, 8), bark); trunk.position.set(1.5, 6.9, -1); g.add(trunk);
  const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.8, 1), grass); crown.position.set(1.5, 8.8, -1); g.add(crown);
  const head = new THREE.Mesh(new THREE.SphereGeometry(1.4, 12, 10), skin); head.scale.z = 1.3; head.position.set(0, 2.4, 6.8); g.add(head);
  const legs = [[-3.8, 3.2], [3.8, 3.2], [-3.8, -3.2], [3.8, -3.2]].map(([x, z]) => { const l = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.2, 2.6, 10), skin); l.position.set(x, 1.3, z); g.add(l); return l; });
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  g.userData.dyn = true; g.userData.nobatch = true; g.userData.keepVis = true;
  return { g, legs, head };
}

export function addSkyCreatures(K, L, S, lite) {
  S.creat = S.creat || {};
  const { x: IX, y: IY, z: IZ, w: IW } = ISLE;
  /* 🌴 الجزيرة: غابة */
  K.plat({ x: IX, y: IY, z: IZ, w: IW, d: IW, h: 2.2, m: 'rock', tile: 3, rockDepth: 26 });
  const R = (() => { let s = 99; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  for (let i = 0; i < (lite ? 9 : 14); i++) { const a = R() * 6.283, d = 8 + R() * 16, x = IX + Math.sin(a) * d, z = IZ + Math.cos(a) * d; if (Math.hypot(x - IX - 10, z - IZ - 10) < 7) continue; (i % 3 ? K.tree : K.palm)({ x, y: IY, z, s: 1 + R() * 0.6, color: [0x4ade80, 0x22c55e, 0xa3e635][i % 3] }); }
  [[-8, 14, 0xf472b6], [12, -10, 0xc084fc], [-15, -6, 0xfacc15]].forEach(([dx, dz, c]) => K.crystal({ x: IX + dx, y: IY, z: IZ + dz, color: c, s: 0.8 }));

  /* 🦅 العش والطائر */
  const NEST = new V(IX + 10, IY, IZ + 10);
  const nestM = std(0x8b6b3d, { roughness: 1 });
  const nest = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.9, 8, 18), nestM); nest.rotation.x = -Math.PI / 2; nest.position.set(NEST.x, IY + 0.4, NEST.z); nest.castShadow = true; L.add(nest);
  const B = makeBird(); L.add(B.g); B.g.position.set(NEST.x, IY + 2.1, NEST.z);
  const bird = { st: 'perch', pos: B.g.position, yaw: Math.atan2(-IX, -IZ), bank: 0, pitch: 0, flap: 0, idle: 0 };
  const rideU = K.usable({ pos: new V(NEST.x, IY, NEST.z), r: 4.6, label: '🦅 اركب طائر الريح', use: () => {
    if (bird.st !== 'perch') return; const pl = L.player; if (!pl) return;
    if (pl.state !== 'fly') { if (!(pl.canFly && pl.canFly())) return; pl.toggleFly(); }
    bird.st = 'ride'; L.flyMul = 1.6; rideU.off = true; L.tone && L.tone(523, 0.25, 0, 0.12); L.tone && L.tone(784, 0.35, 0.12, 0.12);
    L.say('🦅 ركبت طائر الريح! أسرع من طيرانك — «هبوط» وتنزل');
  } });

  /* 🐢 السلحفاة: تمشي حول الجزيرة وتقدر توقف على ظهرها */
  const T = makeTurtle(); L.add(T.g);
  const TR = 17, TSP = 0.05, tPos = (t) => new V(IX + Math.sin(t * TSP) * TR, IY, IZ + Math.cos(t * TSP) * TR);
  const tb = K.plat({ x: IX, y: IY + 5.5, z: IZ + TR, w: 7.5, d: 7.5, h: 3, rock: false, hidden: true });
  tb.active = true; tb.mesh.userData.dyn = true; tb.path = (t) => tPos(t).setY(IY + 5.5); L.dyn.push(tb);

  /* 🐋 حوت السما: يلف حول كل السما، وظهره منصة */
  const Wh = makeWhale(); L.add(Wh.g);
  const wPos = (t) => { const a = t * (WHALE.sp / WHALE.r) + 2; return new V(Math.sin(a) * WHALE.r, WHALE.y + Math.sin(t * 0.15) * 6, Math.cos(a) * WHALE.r); };
  const wb = K.plat({ x: 0, y: WHALE.y + 6, z: WHALE.r, w: 9, d: 9, h: 3, rock: false, hidden: true });
  wb.active = true; wb.mesh.userData.dyn = true; wb.path = (t) => wPos(t).setY(WHALE.y + Math.sin(t * 0.15) * 6 + 5.6); L.dyn.push(wb);

  /* 🪼 قناديل السما */
  const JN = 9, jm = own(new THREE.MeshStandardMaterial({ color: 0xf5d0fe, emissive: 0xd946ef, emissiveIntensity: 0.9, transparent: true, opacity: 0.75, roughness: 0.2 }));
  const JI = new THREE.InstancedMesh(new THREE.SphereGeometry(1.6, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), jm, JN); JI.userData.nobatch = true; JI.frustumCulled = false; L.add(JI);
  const tg = new THREE.CylinderGeometry(0.06, 0.02, 3, 4); tg.translate(0, -1.5, 0);
  const TI = new THREE.InstancedMesh(tg, jm, JN * 5); TI.userData.nobatch = true; TI.frustumCulled = false; L.add(TI);
  const jel = [...Array(JN)].map((_, i) => { const a = (i / JN) * 6.283, r = IW / 2 + 8 + (i % 3) * 6; return { b: new V(IX + Math.sin(a) * r, IY + 6 + (i % 4) * 5, IZ + Math.cos(a) * r), p: new V(), ph: i * 1.7, sq: 0 }; });

  /* 🟡 كرات الزغب */
  const FN = lite ? 8 : 12, fm = own(new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 1 })), em = own(new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.3 }));
  const FI = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.45, 2), fm, FN), EI = new THREE.InstancedMesh(new THREE.SphereGeometry(0.08, 6, 4), em, FN * 2);
  [FI, EI].forEach((m) => { m.userData.nobatch = true; m.frustumCulled = false; m.castShadow = m === FI; L.add(m); });
  const fl = [...Array(FN)].map((_, i) => { const a = R() * 6.283, d = 4 + R() * 18; return { x: IX + Math.sin(a) * d, z: IZ + Math.cos(a) * d, hx: IX + Math.sin(a) * d, hz: IZ + Math.cos(a) * d, yaw: R() * 6.283, hop: R(), run: 0 }; });

  /* 📖 دفتر المخلوقات */
  const KINDS = [{ id: 'bird', nm: '🦅 طائر الريح', r: 12 }, { id: 'turtle', nm: '🐢 سلحفاة الجبل', r: 14 }, { id: 'jelly', nm: '🪼 قناديل السما', r: 8 }, { id: 'fluff', nm: '🟡 كرات الزغب', r: 6 }, { id: 'whale', nm: '🐋 حوت السما', r: 45 }];
  let found = KINDS.filter((k) => S.creat[k.id]).length;
  const discover = (id) => {
    if (S.creat[id]) return; S.creat[id] = true; found++; const k = KINDS.find((x) => x.id === id);
    L.coins && L.coins(10); L.tone && L.tone(660, 0.2, 0, 0.12); L.tone && L.tone(990, 0.3, 0.1, 0.1);
    if (found === KINDS.length) { L.coins && L.coins(60); L.sfx && L.sfx('win'); L.say(`📖 ${k.nm}! دفتر المخلوقات كامل — أنت «صديق المخلوقات» +٦٠ 🪙`); }
    else L.say(`📖 اكتشفت: ${k.nm} (${found}/${KINDS.length}) +١٠ 🪙`);
    L.persist && L.persist();
  };

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new V(), pp = new V(), up = new V(0, 1, 0);
  let guided = false;
  L.anim.push((dt, t) => {
    const pl = L.player, P = pl && pl.pos; if (!P) return;
    /* ⚡ بعيد عن الجزيرة = المخلوقات الصغيرة ما تنرسم (الحوت يبقى) */
    const farI = Math.hypot(P.x - IX, P.z - IZ) > 170 || Math.abs(P.y - IY) > 120;
    B.g.visible = bird.st !== 'perch' || !farI; T.g.visible = JI.visible = TI.visible = FI.visible = EI.visible = !farI;
    /* الطائر */
    if (bird.st === 'ride') {
      if (pl.state !== 'fly') { bird.st = 'home'; L.flyMul = 1; L.say('🦅 نزلت — طائر الريح راجع لعشه'); }
      else {
        const s = Math.sin(pl.yaw), c = Math.cos(pl.yaw), hs = Math.hypot(pl.vel.x, pl.vel.z);
        bird.pos.set(P.x - s * 0.6, P.y - 0.75, P.z - c * 0.6); /* ظهر الطائر تحت جسم البطل المنسدح */
        const dy = angDiff(bird.yaw, pl.yaw); bird.bank += (-dy * 4 - bird.bank) * Math.min(1, dt * 3); bird.yaw = pl.yaw;
        bird.pitch += (-Math.atan2(pl.vel.y, Math.max(6, hs)) - bird.pitch) * Math.min(1, dt * 3);
        bird.flap += dt * (4 + hs * 0.12);
      }
    }
    if (bird.st === 'home') {
      const to = new V(NEST.x, IY + 2.1, NEST.z), d = to.clone().sub(bird.pos), L2 = d.length();
      if (L2 < 0.6) { bird.st = 'perch'; rideU.off = false; bird.pitch = 0; bird.bank = 0; }
      else { const want = Math.atan2(d.x, d.z); bird.yaw += angDiff(bird.yaw, want) * Math.min(1, dt * 2); bird.pos.addScaledVector(d.normalize(), Math.min(L2, 20 * dt)); bird.flap += dt * 7; bird.pitch += (0 - bird.pitch) * dt; bird.bank *= 1 - Math.min(1, dt * 2); }
    }
    if (bird.st === 'perch') { bird.flap += dt * 0.6; bird.idle += dt; B.head.position.y = 1.1 + Math.sin(bird.idle * 1.3) * 0.08; }
    B.g.rotation.set(bird.pitch, bird.yaw, bird.bank, 'YXZ');
    const fa = bird.st === 'perch' ? -0.9 + Math.sin(bird.flap) * 0.05 : Math.sin(bird.flap) * 0.55;
    B.wings[0].rotation.z = fa; B.wings[1].rotation.z = -fa; B.tail.rotation.x = Math.sin(bird.flap * 0.5) * 0.08;
    if (bird.st === 'ride' && L.emit && Math.random() < dt * 20) L.emit(bird.pos.clone().add(new V((Math.random() - 0.5) * 9, 0.5, 0)), { color: 0xfde68a, count: 1, speed: 0.3, life: 0.4, size: 0.15, grav: 0 });

    /* السلحفاة */
    const tp = tPos(t), ta = t * TSP + Math.PI / 2; T.g.position.copy(tp); T.g.rotation.y = ta;
    T.legs.forEach((l, i) => { l.rotation.x = Math.sin(t * 1.6 + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI : 0)) * 0.3; }); T.head.rotation.y = Math.sin(t * 0.4) * 0.3;
    /* الحوت */
    const wp = wPos(t), wn = wPos(t + 0.5); Wh.g.position.copy(wp); Wh.g.lookAt(wn); Wh.tail.rotation.x = Math.sin(t * 0.9) * 0.25; Wh.fins.forEach((f, i) => { f.rotation.z = Math.sin(t * 0.9 + i * Math.PI) * 0.25 * (i ? -1 : 1); });
    /* القناديل: تطفو وتنضغط، ولو نطّيت عليها ترميك فوق */
    jel.forEach((j, i) => {
      j.p.copy(j.b); j.p.y += Math.sin(t * 0.7 + j.ph) * 1.5; j.sq = Math.max(0, j.sq - dt * 2.5);
      const k = 1 + Math.sin(t * 2.4 + j.ph) * 0.08 - j.sq * 0.35; sc.set(1 + j.sq * 0.3, k, 1 + j.sq * 0.3); q.identity();
      JI.setMatrixAt(i, m4.compose(j.p, q, sc));
      for (let n = 0; n < 5; n++) { const a = (n / 5) * 6.283; e.set(Math.sin(t * 1.5 + n + j.ph) * 0.2, 0, Math.cos(t * 1.3 + n) * 0.2); q.setFromEuler(e); TI.setMatrixAt(i * 5 + n, m4.compose(pp.set(j.p.x + Math.sin(a) * 0.9, j.p.y, j.p.z + Math.cos(a) * 0.9), q, sc.set(1, 1, 1))); }
      const dx = P.x - j.p.x, dz = P.z - j.p.z, dyy = P.y - (j.p.y + 0.9 * k);
      if (dx * dx + dz * dz < 2.2 * 2.2 && dyy > -0.6 && dyy < 0.9 && pl.vel.y <= 0.5) { pl.vel.y = 17; if (pl.state === 'ground') pl.state = 'air'; pl.onGround = false; j.sq = 1; L.tone && L.tone(300 + i * 30, 0.25, 0, 0.12); L.emit && L.emit(j.p.clone().setY(j.p.y + 1), { color: 0xf0abfc, count: 16, speed: 3, life: 0.5, size: 0.18, grav: 0 }); }
    });
    JI.instanceMatrix.needsUpdate = true; TI.instanceMatrix.needsUpdate = true;
    /* كرات الزغب */
    fl.forEach((f, i) => {
      const d = Math.hypot(P.x - f.x, P.z - f.z), onIsle = Math.abs(P.y - IY) < 4;
      let tx = f.hx, tz = f.hz, sp = 0.8;
      if (onIsle && d < 5) { tx = f.x + (f.x - P.x) / d * 6; tz = f.z + (f.z - P.z) / d * 6; sp = 4.5; f.run = 1.5; } else if (f.run > 0) { f.run -= dt; sp = 3; }
      const dx = tx - f.x, dz = tz - f.z, dl = Math.hypot(dx, dz);
      if (dl > 0.3) { const k = Math.min(dl, sp * dt); f.x += dx / dl * k; f.z += dz / dl * k; f.yaw += angDiff(f.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 6); }
      f.x = Math.max(IX - IW / 2 + 1, Math.min(IX + IW / 2 - 1, f.x)); f.z = Math.max(IZ - IW / 2 + 1, Math.min(IZ + IW / 2 - 1, f.z));
      f.hop += dt * (sp > 1 ? 5 : 1.6); const hy = Math.abs(Math.sin(f.hop * Math.PI)) * (sp > 1 ? 0.7 : 0.25), squash = 1 - Math.max(0, 0.25 - hy) * 0.6;
      e.set(0, f.yaw, 0); q.setFromEuler(e); FI.setMatrixAt(i, m4.compose(pp.set(f.x, IY + 0.45 + hy, f.z), q, sc.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash))));
      for (let s = 0; s < 2; s++) { const ex = Math.sin(f.yaw) * 0.38 + Math.cos(f.yaw) * (s ? 0.16 : -0.16), ez = Math.cos(f.yaw) * 0.38 - Math.sin(f.yaw) * (s ? 0.16 : -0.16); EI.setMatrixAt(i * 2 + s, m4.compose(pp.set(f.x + ex, IY + 0.6 + hy, f.z + ez), q, sc.set(1, 1, 1))); }
    });
    FI.instanceMatrix.needsUpdate = true; EI.instanceMatrix.needsUpdate = true;
    /* الدفتر */
    const near = (v, r) => (P.x - v.x) ** 2 + (P.y - v.y) ** 2 + (P.z - v.z) ** 2 < r * r;
    if (!S.creat.bird && near(bird.pos, 12)) discover('bird');
    if (!S.creat.turtle && near(tp.clone().setY(IY + 3), 14)) discover('turtle');
    if (!S.creat.jelly && jel.some((j) => near(j.p, 8))) discover('jelly');
    if (!S.creat.fluff && fl.some((f) => near(new V(f.x, IY, f.z), 6))) discover('fluff');
    if (!S.creat.whale && near(wp, 45)) discover('whale');
    if (!guided && Math.hypot(P.x - IX, P.z - IZ) < 45 && Math.abs(P.y - IY) < 30) { guided = true; L.say(`🦅 جزيرة المخلوقات! 📖 الدفتر ${found}/5 — ✋ عند العش وتركب طائر الريح`); }
  });
  L.skyCreatures = { ISLE, bird, NEST, jel, fl, KINDS, get found() { return found; }, wPos, tPos, tb, wb };
}
