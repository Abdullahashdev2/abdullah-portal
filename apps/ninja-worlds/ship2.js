/* 🚢 سفينة العاصفة 2.0 (المرحلة ٥٤): عاصفة حيّة + طابق السجن + مهام جانبية
   - دورة عاصفة ١٥٠ث: هدوء ← تشتد ← ذروة ← تهدأ (البرق يكشفك، الرعد يغطي صوتك، الموج يطيّح حراس الحافة)
   - طابق سفلي جديد تحت مبنى الطاقم: مخزن التبريد، السجن (٣ زنازين فيها بحّارة)، غرفة قارب النجاة
   - لوحة مهام: ⛓️ حرّر البحّارة ٣ · 📡 اقطع الراديو · 🌊 خلّ الموج يطيّح حارسين */
import * as THREE from 'three';
import { textSprite, glowSprite } from './fx.js';

const V = THREE.Vector3;
const own = (m) => { m.userData.own = true; return m; };
const CYCLE = [
  { k: 'calm', d: 55, ico: '🌧️', name: 'هدوء' },
  { k: 'rise', d: 25, ico: '🌬️', name: 'العاصفة تشتد' },
  { k: 'peak', d: 45, ico: '⛈️', name: 'ذروة العاصفة' },
  { k: 'ease', d: 25, ico: '🌦️', name: 'تهدأ' },
];
const CYCLE_T = CYCLE.reduce((a, c) => a + c.d, 0);
const KEY = 'مفتاح الزنازين';
const rnd = (a, b) => a + Math.random() * (b - a);

/* شبك القضبان: نسيج شفاف (قضيبين كل ٠٫٥م) — قطعة وحدة = رسمة وحدة */
function barsMat() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.clearRect(0, 0, 128, 128); for (let i = 0; i < 8; i++) { g.fillStyle = '#8b95a1'; g.fillRect(i * 16 + 5, 0, 6, 128); g.fillStyle = '#d1d9e2'; g.fillRect(i * 16 + 6, 0, 2, 128); }
  g.fillStyle = '#6b7280'; g.fillRect(0, 0, 128, 7);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  return own(new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.5, transparent: false, side: THREE.DoubleSide, metalness: 0.7, roughness: 0.4 }));
}
/* بحّار (تصميم أصلي): قميص مخطط أزرق/أبيض + طاقية بيضا */
let stripeTex = null;
function sailor() {
  if (!stripeTex) { const c = document.createElement('canvas'); c.width = 16; c.height = 64; const g = c.getContext('2d'); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f8fafc' : '#1d4ed8'; g.fillRect(0, i * 8, 16, 8); } stripeTex = new THREE.CanvasTexture(c); stripeTex.colorSpace = THREE.SRGBColorSpace; }
  const S = new THREE.Group(); S.userData.dyn = true;
  const skin = own(new THREE.MeshStandardMaterial({ color: 0xc8916b, roughness: 0.7, emissive: 0x5a3a28, emissiveIntensity: 0.35 })); /* توهّج خفيف: الزنزانة مظلمة */
  const pants = own(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 }));
  const shirt = own(new THREE.MeshStandardMaterial({ map: stripeTex, emissiveMap: stripeTex, emissive: 0x666666, roughness: 0.75 }));
  const white = own(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.6, emissive: 0x555555 }));
  const legG = new THREE.CylinderGeometry(0.085, 0.07, 0.8, 10); const shoeG = new THREE.BoxGeometry(0.13, 0.08, 0.26); const shoeM = own(new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.6 }));
  for (const sx of [-0.1, 0.1]) { const l = new THREE.Mesh(legG, pants); l.position.set(sx, 0.48, 0); S.add(l); const sh = new THREE.Mesh(shoeG, shoeM); sh.position.set(sx, 0.04, 0.04); S.add(sh); }
  const hips = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.19, 0.16, 12), pants); hips.position.y = 0.86; S.add(hips);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.12, 8), skin); neck.position.y = 1.47; S.add(neck);
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.17, 0.52, 12), shirt); torso.position.y = 1.18; S.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 10), skin); head.position.y = 1.6; S.add(head);
  const eyeM = own(new THREE.MeshBasicMaterial({ color: 0x111111 })), eyeG = new THREE.SphereGeometry(0.022, 6, 4);
  for (const ex of [-0.05, 0.05]) { const e = new THREE.Mesh(eyeG, eyeM); e.position.set(ex, 1.62, 0.135); S.add(e); }
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.1, 14), white); cap.position.y = 1.72; S.add(cap);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.025, 14), white); brim.position.y = 1.68; S.add(brim);
  const armL = new THREE.Group(), armR = new THREE.Group(); armL.position.set(-0.25, 1.4, 0); armR.position.set(0.25, 1.4, 0);
  const armG = new THREE.CylinderGeometry(0.055, 0.05, 0.58, 8); armG.translate(0, -0.29, 0);
  const handG = new THREE.SphereGeometry(0.055, 8, 6);
  for (const A of [armL, armR]) { A.add(new THREE.Mesh(armG, shirt)); const hd = new THREE.Mesh(handG, skin); hd.position.y = -0.62; A.add(hd); } S.add(armL, armR);
  armL.rotation.z = -0.12; armR.rotation.z = 0.12;
  S.userData.arms = [armL, armR];
  return S;
}

export function ship2(K, L, S) {
  const g0 = () => L.player && L.player.g;
  const say = (t) => L.say && L.say(t);
  const tasks = { sailors: 0, radio: false, waves: 0, done: false };
  L.ship2 = tasks;
  L.fogFar = true; /* ⚡ 55: مدى الكاميرا يتبع الضباب */

  /* ============ طابق السجن (y −6, z 118 → 244) ============ */
  const Y = -6, mark = L.group.children.length;
  const low = new THREE.Group(); low.userData.dyn = true; L.add(low); /* البحّارة هنا (ما يندمجون) */
  K.slab({ x0: -15, x1: 15, z0: 118, z1: 244, y: Y, h: 0.5 });
  K.railing({ x0: -7.6, x1: -7.6, z0: 159.6, z1: 168 }); K.railing({ x0: -4, x1: -4, z0: 159.6, z1: 168 }); K.railing({ x0: -7.6, x1: -4, z0: 168, z1: 168 });
  K.stairs({ x: -5.8, z: 168, w: 3.6, y0: Y, y1: 0, dir: '-z' });
  K.wallLine({ axis: 'x', at: 118.25, from: -15, to: 15, y: Y, h: 5.5, doors: [{ c: -6 }] });
  K.wallLine({ axis: 'x', at: 158, from: -15, to: 15, y: Y, h: 5.5, doors: [{ c: 0 }] });
  K.wallLine({ axis: 'x', at: 204, from: -15, to: 15, y: Y, h: 5.5, doors: [{ c: 0 }] });
  K.checkpoint(-5.8, Y, 170, 0);
  K.trigger({ x: -5.8, y: Y, z: 171, r: 3, dy: 3, text: '⛓️ طابق السجن! البحّارة محبوسين بالزنازين يمين 🆘 — «مفتاح الزنازين» على مكتب الحارس (يسار، آخر الممر). وقارب النجاة ورا الباب اللي قدّام.' });
  // ---------- مخزن التبريد (z 118 → 158) ----------
  for (const [x, z, w, d] of [[-11, 126, 4, 3], [-11, 140, 4, 3], [11, 130, 4, 3], [11, 146, 4, 3], [0, 138, 3, 6]]) K.plat({ x, y: Y + 2.2, z, w, d, h: 2.2, m: 'metal', rock: false }); /* مواد مشتركة = تندمج بنفس الرسمة */
  K.crates({ x: -3, y: Y, z: 124, n: 3 }); K.crates({ x: 6, y: Y, z: 152, n: 4 });
  for (let z = 124; z < 158; z += 11) K.lamp({ x: 0, y: Y + 5.1, z, color: 0xbfe3ff });
  K.locker({ x: -14.3, z: 150, y: Y, rot: Math.PI / 2 });
  K.enemy({ x: -8, y: Y, z: 122, type: 'guard', path: [[-8, 122], [8, 122], [8, 154], [-8, 154]], zone: { x0: -14, x1: 14, z0: 119, z1: 157.5 } });
  // ---------- السجن (z 158 → 204) ----------
  const bars = barsMat();
  K.wallLine({ axis: 'z', at: 6, from: 171.75, to: 201.75, y: Y, h: 5.5, t: 0.12, m: bars, doors: [{ c: 176.75, lock: KEY }, { c: 186.75, lock: KEY }, { c: 196.75, lock: KEY }] });
  const cellDoors = L.doors.slice(-3); for (const D of cellDoors) { D.b.mesh.material = bars; }
  for (const zz of [171.75, 181.75, 191.75, 201.75]) K.wallLine({ axis: 'x', at: zz, from: 6.06, to: 15, y: Y, h: 5.5, t: 0.25 });
  for (const zc of [176.75, 186.75, 196.75]) { K.plat({ x: 13.2, y: Y + 0.55, z: zc + 2.6, w: 2.6, d: 1.1, h: 0.55, m: 'dark', rock: false, ledge: false }); K.lamp({ x: 11, y: Y + 5.1, z: zc, color: 0xfca5a5 }); }
  for (let z = 172; z < 204; z += 10) K.lamp({ x: 1, y: Y + 5.1, z, color: 0xfde68a });
  // مكتب حارس السجن + المفتاح
  K.plat({ x: -10, y: Y + 0.75, z: 197, w: 3, d: 1.2, h: 0.75, m: 'wood', rock: false, ledge: false });
  K.keycard({ x: -10.4, y: Y + 0.6, z: 197.5, name: KEY });
  K.lamp({ x: -10, y: Y + 4.6, z: 197, color: 0xfacc15 });
  K.note({ x: -8.6, y: Y, z: 196.2, title: 'يوميات البحّار', text: 'حبسونا لأننا رفضنا نغيّر طريق السفينة لمكان ما نعرفه. المفتاح عند حارس السجن على مكتبه… لو أحد يسمعنا: قارب النجاة جاهز بآخر هالطابق. والعاصفة تشتد كل شوي — وقت ما تشتد، ما أحد يسمع شي.' });
  K.locker({ x: -2.6, z: 180, y: Y, rot: Math.PI / 2 }); K.locker({ x: -14.3, z: 172, y: Y, rot: Math.PI / 2 });
  K.crates({ x: -12, y: Y, z: 182, n: 2 });
  K.enemy({ x: 1.5, y: Y, z: 172, type: 'guard', path: [[1.5, 172], [1.5, 201]], zone: { x0: -2.5, x1: 4.5, z0: 169, z1: 203.5 } });
  K.enemy({ x: -9, y: Y, z: 191, type: 'guard', path: [[-9, 191], [-9, 200.5], [-5, 200.5]], zone: { x0: -14, x1: -3, z0: 185, z1: 203.5 } });
  // ---------- غرفة قارب النجاة (z 204 → 244) ----------
  const orange = own(new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.55 }));
  const boat = new THREE.Group(); boat.position.set(0, Y + 1.1, 226); L.add(boat);
  const hullB = new THREE.Mesh(new THREE.CapsuleGeometry(1.5, 6, 4, 14), orange); hullB.rotation.x = Math.PI / 2; hullB.scale.set(1, 1, 0.55); boat.add(hullB);
  const roofB = new THREE.Mesh(new THREE.CapsuleGeometry(1.2, 3.6, 4, 12), own(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 }))); roofB.rotation.x = Math.PI / 2; roofB.scale.set(1, 1, 0.55); roofB.position.set(0, 0.85, 0.6); boat.add(roofB);
  K.plat({ x: 0, y: Y + 1.9, z: 226, w: 3, d: 8.6, h: 1.9, rock: false, hidden: true, ledge: false }).active = true;
  for (const zz of [222.5, 229.5]) K.plat({ x: 0, y: Y + 0.5, z: zz, w: 3.4, d: 0.5, h: 0.5, m: 'dark', rock: false, ledge: false });
  const bl = textSprite('🛟 قارب النجاة', { size: 40, scale: 0.6, glow: '#fb923c' }); bl.position.set(0, Y + 3.6, 226); L.add(bl);
  for (let z = 210; z < 244; z += 12) K.lamp({ x: -6, y: Y + 5.1, z, color: 0xfff1c1 });
  K.crates({ x: 10, y: Y, z: 236, n: 4 }); K.locker({ x: 14.3, z: 214, y: Y, rot: -Math.PI / 2 });
  K.enemy({ x: -8, y: Y, z: 210, type: 'guard', path: [[-8, 210], [8, 210], [8, 240], [-8, 240]], zone: { x0: -14, x1: 14, z0: 205, z1: 243 } });
  // ---------- البحّارة ----------
  const crew = [176.75, 186.75, 196.75].map((zc, i) => {
    const s = sailor(); s.position.set(11.5, Y, zc - 1); s.rotation.y = -Math.PI / 2; low.add(s);
    const sos = textSprite('🆘', { size: 60, scale: 0.55, glow: '#ef4444' }); sos.position.y = 2.15; s.add(sos);
    const inBoat = sailor(); inBoat.position.set(i === 1 ? 0.5 : -0.5, Y + 0.55, 223.6 + i * 2.2); inBoat.rotation.y = Math.PI; inBoat.visible = false; low.add(inBoat);
    return { s, sos, inBoat, D: cellDoors[i], freed: false, fade: -1, ph: i * 1.7 };
  });
  /* 🎨 الطابق السفلي ما ينرسم وأنت فوق السطح بعيد عن فتحته (توفير ~٨٠ أمر رسم) */
  const lowStatic = new THREE.Group(); L.add(lowStatic); const lowObjs = [lowStatic]; let lowVis = true;
  for (const o of L.group.children.slice(mark)) { if (o === lowStatic || !o.visible) continue; /* المخفية أصلاً (مصادمات) تبقى مخفية */ if (o.isMesh && !o.userData.dyn) lowStatic.add(o); else lowObjs.push(o); }
  /* ندمجها لحالها (مو مع باقي السفينة) عشان نقدر نطفيها كلها مرة وحدة */
  try { const fk = { group: lowStatic }; L.batch.call(fk, 24); (L.detached = L.detached || []).push(...(fk.detached || [])); } catch (e) { console.warn('brig batch', e); }
  L.anim.push(() => { const P = L.player && L.player.pos; if (!P) return; const v = P.y < -2 || (P.y < 3 && P.z > 140 && P.z < 192 && P.x < 4); if (v !== lowVis) { lowVis = v; for (const o of lowObjs) o.visible = v; } });
  L.anim.push((dt, t) => {
    const P = L.player && L.player.pos; if (!P) return;
    for (const c of crew) {
      const [aL, aR] = c.s.userData.arms;
      if (!c.freed) {
        aR.rotation.z = 0.12 + (Math.sin(t * 2 + c.ph) > 0.4 ? 2.6 + Math.sin(t * 9) * 0.3 : 0); aR.rotation.x = 0;
        c.sos.position.y = 2.15 + Math.sin(t * 3 + c.ph) * 0.06;
        if (L.keys && L.keys[KEY] && P.y < -3 && Math.hypot(P.x - c.D.pos.x, P.z - c.D.pos.z) < 2.2) {
          c.freed = true; c.fade = 0; c.sos.visible = false; tasks.sailors++;
          const g = g0(); if (g) g.addCoins(30, c.s.position.clone().add(new V(0, 1.5, 0)));
          say(['🙏 «الله يجزاك خير! بنسبقك لقارب النجاة»', '🙏 «أخيراً! كنا نسمع العاصفة وننتظر أحد…»', '🙏 «شكراً يا نينجا! القارب ينتظرنا»'][tasks.sailors - 1] + ' — ⛓️ ' + tasks.sailors + '/3');
          L.sfx && L.sfx('gate'); taskCheck();
        }
      } else if (c.fade >= 0 && c.fade < 1) {
        c.fade = Math.min(1, c.fade + dt / 1.4); aR.rotation.z = 2.4 + Math.sin(t * 12) * 0.4;
        if (c.fade > 0.55) { const k = 1 - (c.fade - 0.55) / 0.45; c.s.scale.setScalar(Math.max(0.01, k)); }
        if (L.emit && Math.random() < dt * 20) L.emit(c.s.position.clone().add(new V(0, 1, 0)), { color: 0x93c5fd, count: 2, speed: 1.5, up: 1.5, life: 0.6, size: 0.2, grav: -1 });
        if (c.fade >= 1) { c.s.visible = false; c.inBoat.visible = true; }
      } else if (c.inBoat.visible) { const [bL, bR] = c.inBoat.userData.arms; bR.rotation.z = 0.5 + Math.sin(t * 1.5 + c.ph) * 0.15; bL.rotation.z = -0.5; }
    }
  });

  /* ============ 📡 الراديو على سطح مبنى الطاقم ============ */
  const mastM = own(new THREE.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.8, roughness: 0.35 }));
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 6, 8), mastM); mast.position.set(-10.8, 15, 147.6); L.add(mast);
  for (const h of [1.6, 3.2, 4.6]) { const x = new THREE.Mesh(new THREE.BoxGeometry(1.4 - h * 0.18, 0.05, 0.05), mastM); x.position.set(-10.8, 12 + h, 147.6); L.add(x); }
  K.plat({ x: -10.6, y: 13.4, z: 146.4, w: 0.9, d: 0.6, h: 1.4, rock: false, ledge: false, m: 'dark' });
  const red = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), own(new THREE.MeshBasicMaterial({ color: 0xef4444 }))); red.position.set(-10.8, 18.1, 147.6); red.userData.dyn = true; L.add(red);
  const redG = glowSprite(0xef4444, 1.6, 0.8); redG.position.copy(red.position); L.add(redG);
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.6, 6), own(new THREE.MeshStandardMaterial({ color: 0x111827 }))); cable.position.set(-10.7, 12.8, 147.2); cable.rotation.x = 0.5; cable.userData.dyn = true; L.add(cable);
  L.anim.push((dt, t) => { const P = L.player && L.player.pos, near = !P || Math.hypot(P.x + 10.6, P.z - 147) < 45; const on = near && !L.radioCut && (t % 1.4) < 0.5; red.visible = on; redG.visible = on; cable.visible = near; });
  const radioU = K.usable({ pos: new V(-10.6, 12, 145.6), r: 1.9, label: '✂️ اقطع كيبل الراديو', use: () => {
    if (L.radioCut) return; L.radioCut = true; radioU.off = true; tasks.radio = true; cable.rotation.x = 1.4; cable.position.y = 12.5;
    L.emit && L.emit(new V(-10.6, 13.2, 146.2), { color: 0xfde047, count: 26, speed: 4, life: 0.5, size: 0.18 }); L.sfx && L.sfx('gate');
    say('📡✂️ قطعت كيبل الراديو! لو أحد شافك الحين… ما فيه دعم بيجي'); const g = g0(); if (g) g.addCoins(40, new V(-10.6, 13, 146)); taskCheck();
  } });
  K.trigger({ x: -9, y: 12, z: 144, r: 3.2, dy: 3, text: '📡 هوائي الراديو! منه يطلبون الدعم لما يشوفونك — اقطع الكيبل (✋) وما عاد أحد يجي.' });

  /* ============ ⛈️ دورة العاصفة ============ */
  const st = { t: 30, I: 0.15, ph: 0, flashT: 0, thunT: 0, warned: false, introT: 0 };
  L.storm2 = st;
  const phaseAt = (t) => { let u = ((t % CYCLE_T) + CYCLE_T) % CYCLE_T; for (let i = 0; i < CYCLE.length; i++) { if (u < CYCLE[i].d) return { i, k: u / CYCLE[i].d }; u -= CYCLE[i].d; } return { i: 0, k: 0 }; };
  const sm = (x) => x * x * (3 - 2 * x);
  const intensity = ({ i, k }) => [0.15, 0.15 + 0.85 * sm(k), 1, 1 - 0.85 * sm(k)][i];
  L.flashGap = () => st.ph === 2 ? rnd(3, 7) : st.ph === 0 ? rnd(14, 24) : rnd(7, 13);
  L.waveGap = () => st.ph === 2 ? rnd(16, 24) : st.ph === 0 ? rnd(70, 90) : rnd(30, 40);
  L.onFlash = () => { st.flashT = 0.45; };
  L.onThunder = () => { st.thunT = 2.8; };
  L.onWave = () => {
    if (st.I < 0.6) return; const g = g0(); if (!g || !g.enemies) return; const P = L.player.pos; let n = 0;
    for (const e of g.enemies.list) {
      if (!e.alive || !e.ship || e.captain || e.sniper || e.st === 'sleep' || e.st === 'dragged' || e.st === 'held' || e.st === 'dying') continue;
      const p = e.pos; if (p.y < -0.6 || p.y > 1.6 || Math.abs(p.x) < 10.5) continue;
      if (p.z > 119.5 && p.z < 150.5 && Math.abs(p.x) < 12.2) continue; /* جوّا مبنى الطاقم */
      if (Math.hypot(p.x - P.x, p.z - P.z) > 70) continue;
      g.enemies.sleep(e); e.sleepT = 25; n++;
      L.emit && L.emit(p.clone().add(new V(0, 1, 0)), { color: 0xbfdbfe, count: 24, speed: 4, up: 3, life: 0.8, size: 0.3, grav: 4 });
      if (tasks.waves < 2) tasks.waves++;
    }
    if (n) { say(n > 1 ? '🌊 الموجة طيّحت ' + n + ' حراس على الحافة!' : '🌊 الموجة طيّحت حارس على الحافة!'); taskCheck(); }
  };

  /* ============ 📋 لوحة المهام + شريط العاصفة ============ */
  const hud = document.createElement('div'); hud.id = 'shipHud';
  hud.style.cssText = 'position:fixed;z-index:6;top:calc(54px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);display:flex;gap:6px;align-items:center;font:800 12px system-ui,Tahoma,sans-serif;color:#fff;direction:rtl;background:#0b1624cc;border:1px solid #7dd3fc55;border-radius:12px;padding:3px 10px;cursor:pointer;touch-action:manipulation;white-space:nowrap;text-shadow:0 1px 2px #000';
  hud.innerHTML = '<span data-k="ph"></span><span style="display:inline-block;width:46px;height:6px;border-radius:3px;background:#ffffff22;overflow:hidden"><i data-k="bar" style="display:block;height:100%;width:0;background:linear-gradient(90deg,#7dd3fc,#a78bfa,#f472b6)"></i></span><span data-k="tk" style="background:#ffffff18;border-radius:8px;padding:1px 6px">📋 0/3</span>';
  document.body.appendChild(hud);
  const phEl = hud.querySelector('[data-k=ph]'), barEl = hud.querySelector('[data-k=bar]'), tkEl = hud.querySelector('[data-k=tk]');
  const doneN = () => (tasks.sailors >= 3 ? 1 : 0) + (tasks.radio ? 1 : 0) + (tasks.waves >= 2 ? 1 : 0);
  const card = (force = true) => L.guide && L.guide({ id: 'ship_tasks', force, ico: '📋', title: 'مهام السفينة الجانبية (' + doneN() + '/3)', lines: [
    (tasks.sailors >= 3 ? '✅' : '⛓️') + ' حرّر البحّارة المحبوسين (' + tasks.sailors + '/3) — طابق السجن تحت مبنى الطاقم (الفتحة ورا المبنى)، والمفتاح على مكتب الحارس',
    (tasks.radio ? '✅' : '📡') + ' اقطع كيبل الراديو على سطح مبنى الطاقم — بعدها ما يجيهم دعم لو شافوك',
    (tasks.waves >= 2 ? '✅' : '🌊') + ' خلّ موجة الذروة ⛈️ تطيّح حارسين واقفين على حافة السطح (' + tasks.waves + '/2) — راقب الحراس اللي يمشون جنب الحافة وقت الذروة',
    '⛈️ العاصفة تدور: البرق يكشفك لحظة، الرعد يغطي صوت خطواتك، وبالذروة الموج أكثر — راقب الشريط فوق',
  ] });
  hud.addEventListener('click', () => card(true));
  (L.onDispose = L.onDispose || []).push(() => hud.remove());
  function taskCheck() {
    if (tasks.done || doneN() < 3) return; tasks.done = true;
    const g = g0(); if (g) { g.addCoins(150, L.player.pos.clone().add(new V(0, 1.5, 0))); g.banner && g.banner('📋 كل مهام السفينة!', 'البحّارة نجوا، الراديو مقطوع، والموج معك — +١٥٠ 🪙'); }
    L.sfx && L.sfx('win');
  }
  const save = () => { const n = doneN(); if (n > (S.shipTasks || 0)) { S.shipTasks = n; const g = g0(); g && g.persist && g.persist(); } };

  L.anim.push((dt) => {
    if (L.calm) st.t = 0; else st.t += dt; /* 🌿 تأمّل: مطر هادي وموج خفيف طول الوقت */ const pa = phaseAt(st.t); st.ph = pa.i; const I = st.I = intensity(pa);
    st.flashT = Math.max(0, st.flashT - dt); st.thunT = Math.max(0, st.thunT - dt);
    L.stormK = I; L.fogK = 0.8 + 0.9 * I;
    L.sightK = st.flashT > 0 ? 1.6 : 1 - 0.15 * I;
    L.noiseK = st.thunT > 0 ? 0.15 : 1 - 0.2 * I;
    if (L.rainMesh) L.rainMesh.material.opacity = 0.15 + 0.45 * I;
    if (L.oceanU) L.oceanU.amp.value = 0.6 + 1.3 * I;
    const C = CYCLE[pa.i]; phEl.textContent = C.ico + ' ' + C.name; barEl.style.width = Math.round(I * 100) + '%';
    tkEl.textContent = '📋 ' + doneN() + '/3'; tkEl.style.background = tasks.done ? '#16a34a99' : '#ffffff18';
    if (pa.i === 1 && !st.warned) { st.warned = true; L.guide && L.guide({ id: 'ship_storm', ico: '⛈️', title: 'العاصفة تشتد!', short: '⛈️ العاصفة تشتد — البرق يكشفك، الرعد يغطّي صوتك', lines: ['⚡ البرق يضوّي السطح لحظة: الحراس يشوفونك من أبعد — تخبّى وقت الوميض', '🔊 الرعد يغطي صوت خطواتك ثانيتين بعد الوميض — هذا وقت الجري!', '🌊 بالذروة الموج أكثر: الحارس الواقف على الحافة ممكن الموجة تطيّحه', '📋 الشريط فوق يوريك قوة العاصفة ومهامك — اضغطه للتفاصيل'] }); }
    st.introT += dt; if (st.introT > 9 && !st.introDone) { st.introDone = true; if (L.guide) card(false); }
    save();
  });
}
