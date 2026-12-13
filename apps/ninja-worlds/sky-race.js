// 🏁 «سباق الريح» (المرحلة 60.3): منصة سباق طايرة جنب الساحة فيها ٣ مسارات حلقات بوقت (سهل / متوسط / صعب).
// تطير من داخل الحلقات بالترتيب: الحلقة الجاية بيضا تنبض، وسهم فوق راسك يدلّك عليها. أفضل وقت ينحفظ، وفيه ميداليات.
// و«تيارات الهوا»: أعمدة صاعدة ترفعك، وأنهار ريح تدفعك بسرعة باتجاهها (تشتغل وأنت طاير أو تنط).
import * as THREE from 'three';
const V = THREE.Vector3;
const GAP = (k) => ((k + 0.5) / 11) * Math.PI * 2; /* بين جزيرتين (١١ جزيرة) = ما فيه صخر بالطريق */
const PAD = { a: GAP(0), r: 40, y: 8 };
const padP = (da = 0, dr = 0, dy = 0) => new V(Math.sin(PAD.a + da) * (PAD.r + dr), PAD.y + dy, Math.cos(PAD.a + da) * (PAD.r + dr));
const at = (a, r, y) => new V(Math.sin(a) * r, y, Math.cos(a) * r);

/* المسارات: كلها تبدأ وتخلص عند المنصة */
const COURSES = [
  { id: 'easy', nm: 'سهل', ico: '🟢', col: 0x4ade80, coins: 20,
    pts: () => [...Array(8)].map((_, i) => at(PAD.a + ((i + 0.7) / 8.6) * Math.PI * 2, 56 + (i % 2) * 8, 12 + Math.sin(i * 1.3) * 4)) },
  { id: 'med', nm: 'متوسط', ico: '🟡', col: 0xfacc15, coins: 35,
    pts: () => [...Array(11)].map((_, i) => at(GAP(i + 1), 85 + (i % 2) * 45, [4, 16, 26, 10, -4, 8, 22, 30, 14, 2, 12][i])) },
  { id: 'hard', nm: 'صعب', ico: '🔴', col: 0xf43f5e, coins: 60,
    pts: () => [...Array(11)].map((_, i) => at(GAP(i + 1) + (i % 2 ? 0.05 : -0.05), i % 2 ? 190 : 105, [-24, 30, -12, 46, 2, -30, 24, 44, -18, 10, 34][i])) },
];
/* 🌬️ تيارات الهوا: أعمدة صاعدة (up) وأنهار ريح (a→b) */
const UPS = [
  { p: padP(0, 10, -14), r: 3.2, h: 46, s: 15 },
  { p: at(GAP(6), 150, -40), r: 4.5, h: 90, s: 18 },
  { p: at(GAP(9), 105, -36), r: 4.5, h: 76, s: 16 },
  { p: at(GAP(3), 160, -38), r: 4.5, h: 84, s: 17 },
];
const STREAMS = [
  { a: at(GAP(1.4), 92, 12), b: at(GAP(3.6), 120, 20), r: 5, s: 16 },
  { a: at(GAP(7.3), 140, 24), b: at(GAP(9.4), 100, 14), r: 5, s: 16 },
  { a: at(GAP(4.2), 150, 8), b: at(GAP(6.2), 150, 6), r: 5, s: 18 },
];

function windTex() {
  const c = document.createElement('canvas'); c.width = 32; c.height = 128; const g = c.getContext('2d');
  g.clearRect(0, 0, 32, 128);
  for (let i = 0; i < 9; i++) { const y = (i / 9) * 128 + Math.random() * 8, x = Math.random() * 24; const gr = g.createLinearGradient(0, y, 0, y + 22); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x, y, 3 + Math.random() * 4, 22); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function addSkyRace(K, L, S) {
  S.skyBest = S.skyBest || {}; S.skyMedal = S.skyMedal || {};
  /* 🌬️ شكل التيارات: أسطوانة شفافة خطوطها تمشي (رسمة وحدة لكل تيار) */
  const tex = windTex(), tex2 = tex.clone(); tex2.needsUpdate = true; tex.repeat.set(6, 3); tex2.repeat.set(4, 6);
  const wm = new THREE.MeshBasicMaterial({ map: tex, color: 0xe0f2fe, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, blending: THREE.AdditiveBlending, fog: false });
  const sm = wm.clone(); sm.map = tex2; wm.userData.own = sm.userData.own = true;
  const tag = (o) => { o.userData.nobatch = true; o.userData.keepVis = true; o.renderOrder = 2; L.add(o); return o; };
  UPS.forEach((u) => { const m = tag(new THREE.Mesh(new THREE.CylinderGeometry(u.r, u.r * 1.15, u.h, 18, 1, true), wm)); m.position.set(u.p.x, u.p.y + u.h / 2, u.p.z); });
  STREAMS.forEach((w) => {
    const d = w.b.clone().sub(w.a), len = d.length(); w.len = len; w.dir = d.clone().normalize();
    const m = tag(new THREE.Mesh(new THREE.CylinderGeometry(w.r, w.r, len, 16, 1, true), sm));
    m.position.copy(w.a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new V(0, 1, 0), w.dir);
  });
  const wv = new V(), tmp = new V();
  L.wind = (p) => {
    const y = p.y + 0.9;
    for (const u of UPS) if (y > u.p.y && y < u.p.y + u.h && Math.hypot(p.x - u.p.x, p.z - u.p.z) < u.r) return wv.set(0, u.s * (1 - Math.max(0, (y - u.p.y) / u.h - 0.85) * 4), 0);
    for (const w of STREAMS) {
      tmp.set(p.x - w.a.x, y - w.a.y, p.z - w.a.z); const s = tmp.dot(w.dir); if (s < 0 || s > w.len) continue;
      tmp.addScaledVector(w.dir, -s); if (tmp.lengthSq() < w.r * w.r) return wv.copy(w.dir).multiplyScalar(w.s);
    }
    return null;
  };

  /* 🏁 منصة السباق */
  const pc = padP();
  K.plat({ x: pc.x, y: PAD.y, z: pc.z, w: 12, d: 12, h: 1.2, m: 'marble', tile: 3, rockDepth: 8 });
  K.banner({ x: pc.x - 4.5, y: PAD.y + 3, z: pc.z - 4.5, color: 0x0ea5e9 }); K.banner({ x: pc.x + 4.5, y: PAD.y + 3, z: pc.z - 4.5, color: 0x0ea5e9 });
  const beacon = tag(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 60, 10, 1, true), wm)); beacon.position.set(pc.x, PAD.y + 30, pc.z); /* عمود يبان من بعيد */
  for (const C of COURSES) {
    C.P = C.pts(); C.P.push(padP(-0.13, 0, 6)); /* حلقة النهاية جنب المنصة */
    let len = pc.distanceTo(C.P[0]); for (let i = 1; i < C.P.length; i++) len += C.P[i - 1].distanceTo(C.P[i]);
    C.gold = Math.round(len / 21); C.silver = Math.round(len / 16.5); C.bronze = Math.round(len / 12.5);
  }
  const medal = (C, t) => (t <= C.gold ? 3 : t <= C.silver ? 2 : t <= C.bronze ? 1 : 0), MED = ['', '🥉', '🥈', '🥇'];
  const lab = (C) => `${C.ico} سباق ${C.nm}` + (S.skyBest[C.id] ? ` · أفضل ${S.skyBest[C.id].toFixed(1)}ث ${MED[S.skyMedal[C.id] || 0]}` : ` · 🥇 ${C.gold}ث`);
  const U = COURSES.map((C, i) => {
    const x = pc.x + (i - 1) * 3.4, z = pc.z + 2.5;
    K.crystal({ x, y: PAD.y, z, color: C.col, s: 0.55 });
    return K.usable({ pos: new V(x, PAD.y, z), r: 1.6, label: lab(C), use: () => start(C) });
  });

  /* حلقات السباق: نسخ جماعية بألوان (رسمة وحدة) + سهم فوق الراس */
  const MAXR = 12, rm = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.9, roughness: 0.3 }); rm.userData.own = true;
  const RI = new THREE.InstancedMesh(new THREE.TorusGeometry(4, 0.3, 10, 36), rm, MAXR); RI.userData.nobatch = true; RI.frustumCulled = false; RI.visible = false; L.add(RI);
  for (let i = 0; i < MAXR; i++) RI.setColorAt(i, new THREE.Color(0xffffff));
  const am = new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xfacc15, emissiveIntensity: 1.2 }); am.userData.own = true;
  const ag = new THREE.ConeGeometry(0.35, 1.1, 10); ag.rotateX(Math.PI / 2);
  const arrow = new THREE.Mesh(ag, am); arrow.userData.nobatch = true; arrow.userData.keepVis = true; arrow.visible = false; L.add(arrow);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new V(1, 1, 1), zero = new V(), col = new THREE.Color(), sc = new V(), ss = new V();
  const tm = document.getElementById('timer');
  let R = null; /* السباق الحالي: { C, k, t, cnt, ground } */
  const hud = () => { if (!tm) return; tm.textContent = R.cnt > 0 ? `${R.C.ico} ${Math.ceil(R.cnt)}` : `⏱️ ${R.t.toFixed(1)}  🌀 ${R.k}/${R.C.P.length}`; tm.classList.add('on'); };
  const stop = (msg) => { R = null; document.body.classList.remove('m-race'); RI.visible = false; arrow.visible = false; if (tm) tm.classList.remove('on'); if (msg) L.say(msg); };
  const start = (C) => {
    if (R) return; const pl = L.player; if (!pl) return;
    if (pl.state !== 'fly' && pl.canFly && pl.canFly()) pl.toggleFly();
    R = { C, k: 0, t: 0, cnt: 3, ground: 0, beep: 3 }; document.body.classList.add('m-race'); RI.visible = true; arrow.visible = true;
    L.tone && L.tone(523, 0.18, 0, 0.12); hud();
    L.say(`${C.ico} سباق ${C.nm}: ${C.P.length} حلقة — 🥇 ${C.gold}ث 🥈 ${C.silver}ث 🥉 ${C.bronze}ث`);
  };
  const finish = () => {
    const C = R.C, t = R.t, old = S.skyBest[C.id], m = medal(C, t), firstDone = !old, oldM = S.skyMedal[C.id] || 0;
    if (!old || t < old) S.skyBest[C.id] = t;
    if (m > oldM) S.skyMedal[C.id] = m;
    let coins = firstDone ? C.coins : 0; if (m === 3 && oldM < 3) coins += 30;
    if (coins) L.coins && L.coins(coins);
    L.sfx && L.sfx(m === 3 ? 'win' : 'gate'); L.emit && L.emit(L.player.pos.clone().setY(L.player.pos.y + 1), { color: C.col, count: 60, speed: 7, life: 0.9, size: 0.25, grav: 0 });
    stop(`🏁 ${t.toFixed(1)} ثانية ${MED[m]}` + (old && t < old ? ' — رقم جديد!' : old ? ` (أفضل ${old.toFixed(1)})` : '') + (coins ? `  +${coins} 🪙` : '') + (!m ? ` — 🥉 تحت ${C.bronze}ث` : ''));
    U.forEach((u, i) => { u.label = lab(COURSES[i]); });
    if (COURSES.every((c) => S.skyMedal[c.id] === 3) && !S.skyAce) { S.skyAce = true; L.coins && L.coins(100); setTimeout(() => L.say('👑 ذهبية بكل السباقات! أنت ملك الريح +١٠٠ 🪙'), 2600); }
    L.persist && L.persist();
  };

  let guided = false;
  L.onDispose = L.onDispose || []; L.onDispose.push(() => { document.body.classList.remove('m-race'); if (tm) tm.classList.remove('on'); tex.dispose(); tex2.dispose(); });
  L.anim.push((dt, t) => {
    tex.offset.y -= dt * 1.4; tex2.offset.y -= dt * 2.2;
    const pl = L.player, P = pl && pl.pos; if (!P) return;
    if (!guided && P.distanceTo(pc) < 14) { guided = true; L.guide && L.guide({ id: 'sky_race', ico: '🏁', title: 'سباق الريح!', short: '🏁 قف عند كرستالة وضغط ✋ — طر من داخل الحلقات بالترتيب',
      lines: ['🏁 قف عند كرستالة (🟢 سهل، 🟡 متوسط، 🔴 صعب) واضغط ✋.', '🌀 طر من داخل الحلقات بالترتيب. الحلقة الجاية بيضا، والسهم الأصفر يدلّك.', '🌬️ الأعمدة الشفافة ترفعك فوق، وأنهار الريح تدفعك بسرعة.', '🥇 خلّص بسرعة وخذ ميدالية — وأفضل وقت ينحفظ.'] }); }
    if (!R) return;
    if (R.cnt > 0) {
      R.cnt -= dt; const c = Math.ceil(R.cnt);
      if (c < R.beep) { R.beep = c; L.tone && L.tone(c > 0 ? 523 : 1046, c > 0 ? 0.15 : 0.35, 0, 0.13); if (c <= 0) L.say('🚀 انطلق!'); }
    } else {
      R.t += dt;
      const p = R.C.P[R.k], dx = P.x - p.x, dy = P.y + 0.9 - p.y, dz = P.z - p.z;
      if (dx * dx + dy * dy + dz * dz < 4.4 * 4.4) {
        R.k++; L.emit && L.emit(p.clone(), { color: R.C.col, count: 30, speed: 6, life: 0.6, size: 0.22, grav: 0 });
        L.tone && L.tone(660 + R.k * 45, 0.2, 0, 0.13);
        if (R.k >= R.C.P.length) { finish(); return; }
      }
      if (pl.onGround) { R.ground += dt; if (R.ground > 2.5) return stop('⛔ نزلت على الأرض — انتهى السباق. ارجع للمنصة وجرّب مرة ثانية'); } else R.ground = 0;
      if (R.t > 150) return stop('⌛ خلص الوقت — جرّب مرة ثانية');
    }
    /* الحلقات: الجاية بيضا تنبض، اللي بعدها بلون المسار، الباقي باهتة */
    const C = R.C;
    for (let i = 0; i < MAXR; i++) {
      const p = C.P[i], show = p && i >= R.k;
      if (show) { const nx = C.P[i + 1] || pc, yaw = Math.atan2(nx.x - p.x, nx.z - p.z); q.setFromAxisAngle(sc.set(0, 1, 0), yaw); const s = i === R.k ? 1 + Math.sin(t * 6) * 0.08 : i === C.P.length - 1 ? 1.2 : 0.9; m4.compose(p, q, ss.setScalar(s)); col.setHex(i === R.k ? 0xffffff : i === R.k + 1 ? C.col : 0x64748b); if (i === C.P.length - 1 && i !== R.k) col.setHex(0xfde047); }
      else m4.compose(P, q, zero);
      RI.setMatrixAt(i, m4); RI.setColorAt(i, col);
    }
    RI.instanceMatrix.needsUpdate = true; if (RI.instanceColor) RI.instanceColor.needsUpdate = true;
    const nx = C.P[R.k]; if (nx) { arrow.position.set(P.x, P.y + 2.7, P.z); arrow.lookAt(nx); }
    hud();
  });
  L.skyRace = { COURSES, start, get R() { return R; }, UPS, STREAMS };
}
