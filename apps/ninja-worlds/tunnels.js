// 🕳️ العالم ١٤ — «الأنفاق المنسية» (المرحلة ٥٢): عالم مخفي تحت ساحة البوابات.
// الفكرة: جذور البلّورة اللي بنص الساحة نازلة تحت الأرض… واللي بنوا البوابات تركوا تحتها أنفاق ومناجم.
// ميكانيكيات جديدة (ما فيه منها بعوالم ثانية):
//   🔔 بلّورة الصدى: ترنّها ✋ → جسر من نور يطلع فوق الهاوية لثواني ويختفي (لازم تعبر بسرعة)
//   🍄 فطر النطّ: تنزل على راسه → يرميك لفوق (توصل لأماكن عالية)
//   🪨 الهوابط: صخور معلّقة بالسقف تهتز وتطيح لما تمر تحتها (اسمع واهرب)
//   🪨 لغز «حجارة الصدى»: رسمة قديمة على الجدار تقول الترتيب — وفيه حجر «فخ» لازم ما تلمسه
//   🏮 فانوس على ظهرك: الضوء يمشي معك بالظلام
// الوحدات: متر وثانية. كل الحركة بـ dt (ما فيه شي بالفريم).
import * as THREE from 'three';
import { glowSprite, mat, textSprite } from './fx.js';
const V = THREE.Vector3;
const own = (m) => { m.userData.own = true; return m; };
const zone = (x, z, w, d, y, pad = 1) => ({ x0: x - w / 2 + pad, x1: x + w / 2 - pad, z0: z - d / 2 + pad, z1: z + d / 2 - pad, y });

export function w14(K, L, S) {
  const cfg = {
    id: 'w14', name: 'الأنفاق المنسية', sub: 'العالم المخفي 🕳️', music: 'w14', killY: -12, motes: 0x7dd3fc, shardTotal: 10, cave: true, batch: true,
    sky: { elev: -12, azim: 180, turb: 2, ray: 0.3, mie: 0.002, mieG: 0.8 }, exposure: 1.0, env: 0.12, fog: [0x05080f, 0.022], sun: [0x8ea2ff, 0.6], hemi: [0x5a7fa8, 0x0b0d14, 1.35],
    spawn: { pos: new V(0, 0, -1), yaw: 0 },
  };
  // 🎬 جيت من سرّ الساحة؟ تطيح من فتحة السقف بمشهد كرتوني (لفّ + صفير + ارتطام + نجوم دوخة)
  const CINE = S._from === 'hub' && !L.calm;
  if (CINE) cfg.spawn = { pos: new V(0, 30, -1.5), yaw: 0 };
  const sh = (n, x, y, z) => K.shard('w14-' + n, x, y, z, S.shards.includes('w14-' + n));
  const P = () => L.player;
  const ceilMat = own(new THREE.MeshStandardMaterial({ color: 0x0b0d14, roughness: 1 }));
  const stalMat = own(new THREE.MeshStandardMaterial({ color: 0x2a2833, roughness: 0.95, flatShading: true }));
  const glowMat = (c, k = 1) => own(new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: k, roughness: 0.4 }));
  const R = (() => { let s = 1414; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();

  // 🧱 قاعة: أرضية + جدارين + سقف (السقف زينة بس — ما يصد الكاميرا) + هوابط زينة
  const hall = ({ x = 0, y, z0, z1, w, wallH = 9, walls = 'lr', ceil = 9, stal = 4, floor = true, m = 'cave', hole = null }) => {
    const d = z1 - z0, cz = (z0 + z1) / 2;
    if (floor) K.plat({ x, y, z: cz, w, d, h: 1.5, m, rock: false, tile: 3 });
    if (walls.includes('l')) K.wall({ x: x - w / 2 - 0.5, y: y + wallH, z: cz, w: 1, d, h: wallH + 1.5, m });
    if (walls.includes('r')) K.wall({ x: x + w / 2 + 0.5, y: y + wallH, z: cz, w: 1, d, h: wallH + 1.5, m });
    if (!hole) { const c = new THREE.Mesh(new THREE.BoxGeometry(w + 2, 1, d), ceilMat); c.position.set(x, y + ceil + 0.5, cz); L.add(c); }
    else { // سقف فيه فتحة مربعة (hole = {x, z, r})
      const X0 = x - w / 2 - 1, X1 = x + w / 2 + 1, hx0 = hole.x - hole.r, hx1 = hole.x + hole.r, hz0 = hole.z - hole.r, hz1 = hole.z + hole.r;
      [[X0, hx0, z0, z1], [hx1, X1, z0, z1], [hx0, hx1, z0, hz0], [hx0, hx1, hz1, z1]].forEach(([a, b, c0, c1]) => { const c = new THREE.Mesh(new THREE.BoxGeometry(b - a, 1, c1 - c0), ceilMat); c.position.set((a + b) / 2, y + ceil + 0.5, (c0 + c1) / 2); L.add(c); });
    }
    for (let i = 0; i < stal; i++) {
      const s = 0.5 + R() * 0.9, st = new THREE.Mesh(new THREE.ConeGeometry(0.35 * s, 2.2 * s, 6), stalMat);
      st.rotation.x = Math.PI; st.position.set(x + (R() - 0.5) * (w - 1), y + ceil - 1.1 * s, z0 + R() * d); L.add(st);
    }
  };
  // 🌿 طحلب مضيء على الجدران (بقع ناعمة) — يعطي الكهف لونه
  const moss = (x, y, z, c = 0x2dd4bf, s = 2.2) => { const g = glowSprite(c, s, 0.5); g.position.set(x, y, z); L.add(g); };
  // 🍄 فطرة زينة صغيرة
  const shroom = (x, y, z, s = 1, c = 0x67e8f9) => {
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.06 * s, 0.09 * s, 0.5 * s, 6), mat('wood')); st.position.set(x, y + 0.25 * s, z); L.add(st);
    const cp = new THREE.Mesh(new THREE.SphereGeometry(0.28 * s, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), glowMat(c, 1.6)); cp.position.set(x, y + 0.48 * s, z); L.add(cp);
  };

  /* ===== أ) قاعة الهبوط: نزلت من فتحة السقف ===== */
  hall({ y: 0, z0: -6, z1: 10, w: 16, stal: 6, ceil: 10, hole: { x: 0, z: -1.5, r: 2.3 } });
  // بئر الصخر فوق الفتحة (اللي طحت منه)
  { const sh2 = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.3, 34, 12, 4, true), own(new THREE.MeshStandardMaterial({ map: mat('cave').map, color: 0x6a6478, roughness: 1, side: THREE.BackSide })));
    sh2.position.set(0, 10 + 17, -1.5); L.add(sh2);
    for (let i = 0; i < 6; i++) { const a = R() * 6.28, y = 13 + R() * 22; const g = glowSprite(0x2dd4bf, 1.4, 0.55); g.position.set(Math.cos(a) * 2.2, y, -1.5 + Math.sin(a) * 2.2); L.add(g); } }
  K.wall({ x: 0, y: 10, z: -6.5, w: 18, d: 1, h: 11.5, m: 'cave' });
  // عمود النور من الفتحة اللي طحت منها
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.4, 40, 16, 1, true), own(new THREE.MeshBasicMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.09, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })));
  beam.position.set(0, 20, -1.5); L.add(beam); beam.userData.dyn = true;
  /* النور أقوى عند الفتحة ويخف لين يذوب قرب الأرض (بدل ما يبان مثل صندوق أبيض) */
  { const g = beam.geometry, pos = g.attributes.position, col = []; for (let i = 0; i < pos.count; i++) { const t = (pos.getY(i) + 20) / 40, c = 0.15 + 0.85 * t * t; col.push(c, c, c); } g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); beam.material.vertexColors = true; beam.material.opacity = 0.14; }
  { const gl = glowSprite(0xbfe6ff, 6, 0.35); gl.position.set(0, 0.1, -1.5); L.add(gl); }
  // جذور البلّورة: نازلة من السقف وتمشي على الأرض (نفس لون بلّورة الساحة)
  const rootMat = glowMat(0x38bdf8, 1.1), roots = [];
  [[[-1.5, 10.5, 1], [-3, 6, 2.5], [-5, 1, 4], [-6.5, 0.1, 8]], [[1.2, 10.5, 0.5], [3.5, 5, 1], [5.5, 0.6, -2], [7.2, 0.1, -4]], [[0.5, 10.5, 3], [0.8, 4, 6], [1.5, 0.2, 9], [2, 0.1, 14]]].forEach((pts) => {
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new V(...p))), 24, 0.16, 6), rootMat); m.userData.nobatch = true; L.add(m); roots.push(m);
  });
  K.checkpoint(-3, 0, 0, 0).on = true;
  K.crystal({ x: -6, y: 0, z: -4, color: 0x38bdf8, s: 0.9, light: true });
  K.plat({ x: 6, y: 1.2, z: 7, w: 2.6, d: 2.6, h: 1.2, m: 'cave', rock: false }); sh(1, 6, 2.0, 7);
  [[-7.8, 3, 2], [7.8, 4, 6], [-7.8, 5, -3], [7.8, 2.5, -2]].forEach(([x, y, z]) => moss(x, y, z));
  shroom(-6.5, 0, 6.5, 1.2); shroom(-5.8, 0, 7.2, 0.8, 0x86efac); shroom(6.8, 0, 1, 1);
  if (!CINE) K.trigger({ x: 0, z: -1, r: 4, dy: 1.5, fn: () => L.guide({ id: 'w14_in', ico: '🕳️', title: 'لقيت العالم المخفي!', short: '🕳️ الأنفاق المنسية… امشِ ورا الجذور المضيئة',
    lines: ['تحت ساحة البوابات فيه أنفاق محد يعرف عنها.', 'الجذور الزرقا هذي جذور البلّورة اللي فوق — امشِ وراها.', '🏮 معك فانوس: الضوء يمشي معك بالظلام.', 'بآخر الأنفاق شي يحرس «قلب الجذر»… انتبه.'] }) });

  /* ===== ب) نفق المنجم: سكة + ألواح خشب تتكسر ===== */
  hall({ y: 0, z0: 10, z1: 18, w: 8, stal: 3 });
  hall({ y: 0, z0: 18, z1: 27, w: 8, stal: 3, floor: false });
  hall({ y: 0, z0: 27, z1: 34, w: 8, stal: 3 });
  // السكة (زينة) على طول النفق
  const railM = mat('metal');
  [-0.7, 0.7].forEach((ox) => { [[10, 18], [27, 34]].forEach(([a, b]) => { const r = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, b - a), railM); r.position.set(ox + 1.6, 0.05, (a + b) / 2); L.add(r); }); });
  for (let z = 10.5; z < 34; z += 1.1) if (z < 18 || z > 27) { const s = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 0.28), mat('wood')); s.position.set(1.6, 0.02, z); L.add(s); }
  // جسر ألواح فوق الفجوة: كل لوح يتكسر لو وقفت عليه — لا توقف!
  for (let i = 0; i < 5; i++) K.plat({ x: -0.6 + (i % 2) * 1.2, y: 0, z: 19.0 + i * 1.95, w: 2.6, d: 1.5, h: 0.3, m: 'wood', crumble: true, rock: false });
  K.chain({ x: -2.6, y: 9, z: 20, len: 8 }); K.chain({ x: 2.6, y: 9, z: 25, len: 8 });
  K.trigger({ x: 0, z: 16, r: 2.6, text: '🪵 الألواح قديمة… تتكسر لو وقفت عليها. امشِ عليها بدون ما توقف!' });
  K.checkpoint(-2.5, 0, 29, 0);
  // عربة منجم (تطلع فوقها)
  K.plat({ x: 1.6, y: 1.3, z: 31.5, w: 1.6, d: 2.2, h: 1.0, m: 'wood', rock: false }); sh(2, 1.6, 2.1, 31.5);
  K.lamp({ x: 0, y: 7.5, z: 13, color: 0xffcf8a }); K.lamp({ x: 0, y: 7.5, z: 30, color: 0xffcf8a });
  moss(-3.8, 3, 12, 0x86efac); moss(3.8, 2.4, 29);

  /* ===== ج) هاوية الصدى: رنّ البلّورة → جسر نور ===== */
  // الكهف هنا أعرض وأعلى، وتحت الهاوية بلّورات بعيدة تضوي (عمق)
  hall({ y: 0, z0: 34, z1: 52, w: 22, floor: false, stal: 8, ceil: 13 });
  K.plat({ x: -7.5, y: 0, z: 33, w: 7, d: 2, h: 1.5, m: 'cave', rock: false }); K.plat({ x: 7.5, y: 0, z: 33, w: 7, d: 2, h: 1.5, m: 'cave', rock: false });
  for (let i = 0; i < 7; i++) { const g = glowSprite(i % 2 ? 0x22d3ee : 0x818cf8, 6 + R() * 6, 0.35); g.position.set((R() - 0.5) * 18, -18 - R() * 10, 36 + R() * 14); L.add(g); }
  const echoCr = new THREE.Group(); echoCr.position.set(-2.6, 0, 32.4); L.add(echoCr); echoCr.userData.dyn = true;
  const ecMat = own(new THREE.MeshStandardMaterial({ color: 0x5eead4, emissive: 0x14b8a6, emissiveIntensity: 0.6, roughness: 0.2, flatShading: true }));
  { const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.7, 0), ecMat); c.scale.set(0.8, 1.8, 0.8); c.position.y = 1.3; echoCr.add(c); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.8, 0.4, 8), mat('dark')); b.position.y = 0.2; echoCr.add(b); }
  const ecGlow = glowSprite(0x5eead4, 3, 0.5); ecGlow.position.y = 1.3; echoCr.add(ecGlow);
  // الجسر: ٧ بلاطات مخفية (ما تنداس لين تنضوي)
  const BR = [[0, 35.4], [0.9, 37.75], [-0.3, 40.1], [-1.4, 42.45], [-0.4, 44.8], [0.8, 47.15], [0.2, 49.5], [0, 51.85]];
  const brMat = own(new THREE.MeshStandardMaterial({ color: 0x99f6e4, emissive: 0x2dd4bf, emissiveIntensity: 1.4, transparent: true, opacity: 0.85, roughness: 0.2 }));
  const bridge = BR.map(([x, z]) => { const b = K.plat({ x, y: 0, z, w: 2.3, d: 2.3, h: 0.25, m: 'cave', rock: false, hidden: true }); b.mesh.material = brMat; b.mesh.castShadow = false; return b; });
  const BRIDGE_T = 9;
  const br = { t: 0, on: false, shown: 0 };
  const setTile = (b, v) => { b.active = v; b.mesh.visible = v; };
  K.usable({ pos: new V(-2.6, 0, 32.4), r: 2.0, label: '🔔 رنّ البلّورة', use: () => {
    if (br.on) return; br.on = true; br.t = 0; br.shown = 0; br.tick = BRIDGE_T - 3;
    L.tone(1318, 1.6, 0); L.tone(1975, 1.4, 0); L.shake(0.15); ecMat.emissiveIntensity = 2.6;
    L.guide({ id: 'w14_echo', ico: '🔔', title: 'بلّورة الصدى', short: '🔔 الجسر بيختفي بعد ٩ ثواني — اركض!', lines: ['لما ترنّها، الصدى يرسم جسر من نور فوق الهاوية.', 'الجسر يبقى ٩ ثواني بس — آخر ٣ ثواني يرمش ويطلع صوت.', 'لو اختفى وأنت عليه… تطيح! ارجع رنّها من جديد.'] });
  } });
  L.anim.push((dt) => {
    if (!br.on) return; br.t += dt;
    while (br.shown < bridge.length && br.t > br.shown * 0.12) { setTile(bridge[br.shown], true); L.tone(880 + br.shown * 110, 0.25, 0); br.shown++; }
    const left = BRIDGE_T - br.t;
    if (left < 3) { brMat.opacity = 0.35 + 0.5 * (Math.sin(br.t * 18) * 0.5 + 0.5); if (br.t > br.tick) { br.tick += 1; L.tone(660, 0.12, 0); } }
    if (left <= 0) { br.on = false; bridge.forEach((b) => setTile(b, false)); brMat.opacity = 0.85; ecMat.emissiveIntensity = 0.6; L.tone(330, 0.5, 0); }
  });
  L.anim.push((dt, t) => { echoCr.children[0].rotation.y = t * 0.6; ecGlow.material.opacity = 0.35 + 0.25 * Math.sin(t * 2.2); });
  // رف جانبي فيه شظية (تنط له من الجسر)
  K.plat({ x: -5.6, y: 0.9, z: 43.6, w: 2.2, d: 2.2, h: 1.0, m: 'cave', rock: false }); sh(3, -5.6, 1.7, 43.6);
  K.checkpoint(2.5, 0, 31.6, 0);
  K.trigger({ x: 0, z: 32.5, r: 3, text: '😮 هاوية! ما فيه جسر… بس شايف البلّورة اللي تضوي يسارك؟ قرّب منها واضغط ✋' });

  /* ===== د) مغارة الفطر: نطّ على الفطر الكبير لفوق ===== */
  hall({ y: 0, z0: 52, z1: 68, w: 18, stal: 7, ceil: 14 });
  // بركة مضيئة (زينة)
  { const pool = new THREE.Mesh(new THREE.CircleGeometry(3.2, 32), own(new THREE.MeshBasicMaterial({ color: 0x0e7490, transparent: true, opacity: 0.8 }))); pool.rotation.x = -Math.PI / 2; pool.position.set(5, 0.03, 56); L.add(pool); const g = glowSprite(0x22d3ee, 7, 0.3); g.position.set(5, 0.3, 56); L.add(g); }
  sh(5, 5, 0.8, 56);
  const bouncers = [];
  const bigShroom = (x, z, c = 0xc084fc) => {
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 1.0, 10), mat('wood')); st.position.set(x, 0.5, z); L.add(st);
    const capM = glowMat(c, 1.0), cap = new THREE.Mesh(new THREE.SphereGeometry(1.3, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), capM); cap.scale.y = 0.55; cap.position.set(x, 0.95, z); L.add(cap); cap.userData.dyn = true;
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, d = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 4), glowMat(0xffffff, 1.5)); d.position.set(Math.cos(a) * 0.7, 0.55, Math.sin(a) * 0.7); cap.add(d); }
    const b = K.plat({ x, y: 1.1, z, w: 2.0, d: 2.0, h: 1.1, rock: false, hidden: true }); b.active = true;
    bouncers.push({ b, cap, capM, sq: 0, cool: 0 });
  };
  bigShroom(-2.5, 62.5); bigShroom(3.2, 65, 0xf472b6); bigShroom(-6.8, 57.5, 0x818cf8);
  const BOUNCE = 19; // ≈ ٦.٤ م فوق راس الفطرة (الجاذبية ٢٨)
  L.anim.push((dt) => {
    const p = P(); if (!p) return;
    for (const m of bouncers) {
      m.cool = Math.max(0, m.cool - dt);
      if (p.ground === m.b && p.onGround && m.cool <= 0) {
        p.vel.y = BOUNCE; p.onGround = false; p.ground = null; p.state = 'air'; m.sq = 1; m.cool = 0.25;
        L.tone(392, 0.25, 0); L.tone(784, 0.2, 0);
        if (!L.bounceTaught) { L.bounceTaught = true; L.guide({ id: 'w14_bounce', ico: '🍄', title: 'فطر النطّ', short: '🍄 الفطر يرميك لفوق — وجّه نفسك وأنت بالجو', lines: ['انزل على راس الفطرة الكبيرة = ترميك عالي.', 'وأنت طاير وجّه نفسك للمكان اللي تبيه.', 'الجرف العالي قدّام: الفطرة الوردية توصلك له!'] }); }
      }
      m.sq = Math.max(0, m.sq - dt * 4); m.cap.scale.set(1 + m.sq * 0.25, 0.55 * (1 - m.sq * 0.4), 1 + m.sq * 0.25); m.capM.emissiveIntensity = 1 + m.sq * 2;
    }
  });
  // صخرة عالية فوق الفطرة البنفسجية
  K.plat({ x: -6.8, y: 6.2, z: 54.4, w: 2.4, d: 2.4, h: 1.0, m: 'cave', rock: false }); sh(4, -6.8, 7.0, 54.4);
  for (let i = 0; i < 9; i++) shroom(-8 + R() * 16, 0, 53 + R() * 13, 0.7 + R() * 0.8, [0x67e8f9, 0x86efac, 0xf0abfc][i % 3]);
  [[-8.8, 3, 60], [8.8, 4, 58], [-8.8, 6, 65], [8.8, 2.5, 66]].forEach(([x, y, z]) => moss(x, y, z, 0xa78bfa, 2.6));
  K.trigger({ x: 0, z: 56, r: 3.5, text: '🍄 مغارة الفطر! الجرف قدّام عالي (٦ متر)… جرّب تنط على الفطر الكبير.' });
  K.checkpoint(-2, 0, 54, 0);
  // الجرف العالي (يكمّل النفق فوق)
  K.plat({ x: 0, y: 6, z: 71, w: 10, d: 6, h: 7.5, m: 'cave', rock: false, run: true, runFaces: ['-z'] });

  /* ===== هـ) نفق الهوابط: الصخور تطيح من السقف ===== */
  hall({ y: 6, z0: 74, z1: 90, w: 8, stal: 2, ceil: 8 });
  hall({ y: 6, z0: 90, z1: 100, w: 8, walls: 'r', stal: 2, ceil: 8 });
  K.checkpoint(-2.5, 6, 72, 0);
  const STALS = [[0.8, 77], [-1.2, 81], [1.4, 85.5], [-0.6, 93]];
  const falling = STALS.map(([x, z]) => {
    const g = new THREE.Group(); g.position.set(x, 13.2, z); L.add(g); g.userData.dyn = true;
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.6, 7), stalMat); c.rotation.x = Math.PI; g.add(c);
    const hz = { kind: 'orb', tip: new V(x, 99, z), r: 0.95 }; (L.hazards = L.hazards || []).push(hz);
    return { g, x, z, hz, st: 0, t: 0, vy: 0 };
  });
  L.anim.push((dt) => {
    const p = P(); if (!p) return;
    for (const s of falling) {
      if (s.st === 0 && Math.abs(p.pos.y - 6) < 2 && Math.hypot(p.pos.x - s.x, p.pos.z - s.z) < 3.6) { s.st = 1; s.t = 0; L.tone(98, 0.5, 0); L.shake(0.12); }
      else if (s.st === 1) { s.t += dt; s.g.position.x = s.x + Math.sin(s.t * 60) * 0.06; if (s.t > 0.7) { s.st = 2; s.vy = 0; s.g.position.x = s.x; } }
      else if (s.st === 2) {
        s.vy += 28 * dt; s.g.position.y -= s.vy * dt; s.hz.tip.set(s.x, s.g.position.y - 1.0, s.z);
        if (s.g.position.y <= 6 + 1.3) { s.g.position.y = 6 + 1.3; s.st = 3; s.t = 0; s.hz.tip.y = 99; L.shake(0.3); L.sfx('crumble'); if (L.emit) L.emit(new V(s.x, 6.2, s.z), { color: 0x8b8796, count: 18, speed: 4, up: 2, life: 0.7, size: 0.35, grav: 8 }); }
      } else if (s.st === 3) { s.t += dt; if (s.t > 5) { s.st = 4; s.g.visible = false; } }
    }
  });
  K.trigger({ x: 0, y: 6, z: 75, r: 3, fn: () => L.guide({ id: 'w14_stal', ico: '🪨', title: 'الهوابط', short: '🪨 لو سمعت صوت ورأيت صخرة تهتز فوقك — اركض!', lines: ['الصخور المعلّقة بالسقف تهتز لما تقرّب منها.', 'عندك أقل من ثانية — كمّل ركض لقدّام لا توقف تحتها!'] }) });
  K.note({ x: 3.4, y: 6, z: 80, title: 'رسمة على الجدار', text: '«أول ما صار: نزل الماء 🌊 وحفر الصخر. بعده طلع الطحلب 🍃 يضوي بالظلام. وآخر شي، شاف الناس النجوم ✨ من فتحة السقف… أما الشمس ☀️؟ الشمس عمرها ما وصلت هنا.» (غرفة الحجارة يسار آخر النفق)' });
  const ez = zone(0, 87, 8, 10, 6);
  K.enemy({ x: -1.5, y: 6, z: 86, zone: ez }); K.enemy({ x: 1.5, y: 6, z: 89, zone: ez });
  K.plat({ x: 3.0, y: 7.4, z: 84, w: 1.6, d: 1.6, h: 1.4, m: 'cave', rock: false }); sh(6, 3.0, 8.2, 84);
  K.lamp({ x: 0, y: 13.5, z: 82, color: 0xffcf8a });

  /* ===== و) غرفة حجارة الصدى (لغز النجمة) — يسار آخر النفق ===== */
  hall({ x: -10, y: 6, z0: 90, z1: 100, w: 12, walls: 'l', stal: 3, ceil: 8 });
  K.wall({ x: -10, y: 14, z: 89.5, w: 12, d: 1, h: 9.5, m: 'cave' }); K.wall({ x: -10, y: 14, z: 100.5, w: 12, d: 1, h: 9.5, m: 'cave' });
  K.wall({ x: -4.5, y: 14, z: 89.5, w: 1, d: 1, h: 9.5, m: 'cave' });
  const pz = { order: ['wave', 'leaf', 'star'], seq: [], solved: !!(S.stars && S.stars.w14 && S.stars.w14[1]) };
  const cage = K.cage({ x: -10, y: 6, z: 95, r: 1.0, h: 2.6 }); K.puzzleStar({ x: -10, y: 6, z: 95, id: 'w14-echo', got: pz.solved });
  const stones = [['sun', 'الشمس', 91.6], ['star', 'النجوم', 93.9], ['wave', 'الماء', 96.2], ['leaf', 'الطحلب', 98.5]].map(([sym, name, z]) => K.seal({ x: -15.4, y: 6, z, rot: Math.PI / 2, sym, name, onUse: (sl) => {
    if (pz.solved || sl.lit || pz.busy) return; sl.light(true); L.tone(523 + pz.seq.length * 131, 0.6, 0); pz.seq.push(sl.sym); const i = pz.seq.length - 1;
    if (pz.seq[i] !== pz.order[i]) { pz.busy = true; L.shake(0.25); L.say(sl.sym === 'sun' ? '☀️ الشمس؟! الرسمة قالت الشمس عمرها ما وصلت هنا… الحجارة انطفت 🤔' : '❌ الصدى تلخبط… الترتيب غلط. ارجع اقرأ الرسمة.'); setTimeout(() => { stones.forEach((x) => x.light(false)); pz.seq = []; pz.busy = false; }, 900); return; }
    if (pz.seq.length === pz.order.length) { pz.solved = true; cage.open(); L.shake(0.4); L.sfx('gate'); L.say('✨ الماء… الطحلب… النجوم! الصدى رجع صافي والقفص نزل — خذ النجمة ⭐'); }
  } }));
  if (pz.solved) { cage.open(true); stones.forEach((x) => x.light(true)); }
  K.trigger({ x: -9, y: 6, z: 95, r: 3.5, text: '🪨 حجارة الصدى: ٤ حجارة… وحدة منها فخ! الرسمة اللي على جدار النفق تقول الترتيب 👀' });
  moss(-15.6, 10, 95, 0x2dd4bf, 3); shroom(-5.5, 6, 99, 1, 0x86efac);

  /* ===== ز) بئر المصعد: منصة تطلع وتنزل لين الكهف الكبير ===== */
  hall({ y: 6, z0: 100, z1: 105, w: 8, stal: 1, ceil: 9 });
  K.wall({ x: -4.5, y: 23, z: 107, w: 1, d: 4, h: 17, m: 'cave' }); K.wall({ x: 4.5, y: 23, z: 107, w: 1, d: 4, h: 17, m: 'cave', run: true, runFaces: ['-x'] });
  const LIFT_BASE = 10.0, LIFT_AMP = 4.1; // من ٥.٩ لين ١٤.١ م (الأرض تحت ٦ والكهف فوق ١٤)
  const lift = K.plat({ x: 0, y: LIFT_BASE, z: 107, w: 3.2, d: 3.6, h: 0.4, m: 'metal', rock: false, move: { axis: 'y', amp: LIFT_AMP, speed: 0.55, phase: -Math.PI / 2 } });
  { const lg = glowSprite(0xfde68a, 2.6, 0.5); lg.position.y = 0.3; lift.mesh.add(lg); }
  K.chain({ x: -1.4, y: 22, z: 107, len: 6 }); K.chain({ x: 1.4, y: 22, z: 107, len: 6 });
  sh(7, 0, 11.5, 107);
  K.trigger({ x: 0, y: 6, z: 103, r: 2.5, text: '⬆️ مصعد المنجم القديم: اوقف عليه ويطلعك فوق — والشظية بنص الطريق 💎' });

  /* ===== ح) كهف قلب الجذر: الحارس + بوابة الرجوع ===== */
  hall({ y: 14, z0: 109, z1: 138, w: 24, stal: 9, ceil: 13 });
  K.wall({ x: 0, y: 28, z: 138.5, w: 26, d: 1, h: 15.5, m: 'cave' });
  K.checkpoint(-3, 14, 112, 0);
  // قلب الجذر: بلّورة كبيرة والجذور كلها توصل لها
  K.plat({ x: 0, y: 14.6, z: 124, w: 4, d: 4, h: 0.6, m: 'dark', rock: false });
  K.crystal({ x: 0, y: 14.6, z: 124, color: 0x38bdf8, s: 2.4, light: true, n: 7 });
  [[[-10, 27, 118], [-6, 20, 121], [-2, 15, 123.5]], [[10, 27, 130], [6, 19, 127], [2, 15, 124.5]], [[0, 27, 136], [0, 20, 131], [0, 15.2, 126]]].forEach((pts) => {
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new V(...p))), 20, 0.22, 6), rootMat); m.userData.nobatch = true; L.add(m);
  });
  K.plat({ x: -9, y: 18, z: 132, w: 2.2, d: 2.2, h: 4, m: 'cave', rock: false, run: true }); sh(8, -9, 18.8, 132);
  sh(9, 0, 15.8, 128.5); K.plat({ x: 9.5, y: 15, z: 113, w: 2.4, d: 2.4, h: 1, m: 'cave', rock: false }); sh(10, 9.5, 15.8, 113);
  [[-11.8, 18, 116], [11.8, 20, 120], [-11.8, 22, 130], [11.8, 17, 134]].forEach(([x, y, z]) => moss(x, y, z, 0x38bdf8, 3.4));
  for (let i = 0; i < 6; i++) shroom(-10 + R() * 20, 14, 111 + R() * 25, 0.9 + R() * 0.6, [0x67e8f9, 0xf0abfc][i % 2]);
  const bz = zone(0, 124, 24, 28, 14);
  K.enemy({ x: -4, y: 14, z: 121, zone: bz, group: 'root' }); K.enemy({ x: 4, y: 14, z: 127, zone: bz, group: 'root' }); K.enemy({ x: 0, y: 14, z: 131, zone: bz, group: 'root', type: 'brute' });
  K.trigger({ x: 0, y: 14, z: 113, r: 4, group: 'root', text: '👹 حارس الجذر صحى! هو اللي يسرق نور البلّورة. الكبير يضرب الأرض — ابعد لما يرفع يدينه، واضربه من الجنب.' });
  const exit = K.portal({ x: 0, y: 14, z: 135.5, rot: Math.PI, to: 'hub', label: 'رجوع للساحة', color: 0x38bdf8, active: false });
  L.onClear.root = () => {
    exit.setActive(true); L.complete = true; L.sfx('win'); L.shake(0.5); rootMat.emissiveIntensity = 3;
    L.say('🏆 حارس الجذر طاح! النور رجع يمشي بالجذور لين بلّورة الساحة فوق… البوابة انفتحت.');
  };
  // 🏮 الفانوس: ضوء دافي يمشي مع البطل
  if (L.lights < 8) {
    const lan = new THREE.PointLight(0xffd29a, 14, 17, 1.5); L.add(lan); L.lights++; lan.userData.dyn = true;
    L.anim.push((dt, t) => { const p = P(); if (!p) return; lan.position.set(p.pos.x, p.pos.y + 2.1, p.pos.z); lan.intensity = 14 + Math.sin(t * 7) * 0.6 + Math.sin(t * 13) * 0.4; });
  }
  if (CINE) introFall(L, P, R);
  // 💧 قطرات ماء (صوت خفيف كل كم ثانية)
  { let next = 2; L.anim.push((dt) => { next -= dt; if (next <= 0) { next = 1.5 + R() * 3.5; L.tone(1500 + R() * 900, 0.18, 0, 0.05); } }); }
  L.anim.push((dt, t) => { beam.material.opacity = 0.08 + 0.03 * Math.sin(t * 0.8); });
  return cfg;
}

/* 🎬 «الطيحة الكبيرة»: البطل يطيح من فتحة السقف وهو يلف، صفير نازل، الكاميرا تطالعه من تحت،
   بعدين بووم — حفرة + غبار + جسمه ينضغط ويرجع زنبرك + نجوم تدور فوق راسه. الوقت كله بـ dt (يوقف مع الإيقاف). */
function introFall(L, P, R) {
  const LAND = new V(0, 0, -1.5);
  const cs = { ph: 'fall', t: 0, sq: 0, sqT: 9, spin: 0, camP: new V(4.2, 1.3, 6.5), look: new V() };
  L.cine = true;
  // الحفرة (تطلع وقت الارتطام)
  const crater = new THREE.Group(); crater.position.set(LAND.x, 0.03, LAND.z); crater.visible = false; L.add(crater); crater.userData.dyn = true;
  { const d = new THREE.Mesh(new THREE.CircleGeometry(1.7, 20), own(new THREE.MeshBasicMaterial({ color: 0x07060a, transparent: true, opacity: 0.75, depthWrite: false }))); d.rotation.x = -Math.PI / 2; crater.add(d);
    const cm = own(new THREE.MeshBasicMaterial({ color: 0x0b0a10 }));
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + R() * 0.4, len = 1.6 + R() * 1.6, c = new THREE.Mesh(new THREE.PlaneGeometry(0.09, len), cm); c.rotation.x = -Math.PI / 2; c.rotation.z = a; c.position.set(Math.cos(a + Math.PI / 2) * (1.4 + len / 2), 0.005, -Math.sin(a + Math.PI / 2) * (1.4 + len / 2)); crater.add(c); }
    for (let i = 0; i < 7; i++) { const a = R() * 6.28, r = 1.6 + R() * 0.8, k = new THREE.Mesh(new THREE.DodecahedronGeometry(0.12 + R() * 0.16, 0), mat('cave')); k.position.set(Math.cos(a) * r, 0.08, Math.sin(a) * r); crater.add(k); } }
  // «بووم!» كلمة كوميكس
  const boom = textSprite('بووووم!', { size: 92, color: '#fde047', glow: '#f97316', scale: 1.6 }); boom.visible = false; L.add(boom); boom.userData.dyn = true;
  // نجوم الدوخة
  const stars = new THREE.Group(); stars.visible = false; L.add(stars); stars.userData.dyn = true;
  { const shp = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.07 : 0.17; if (i) shp.lineTo(Math.cos(a) * r, Math.sin(a) * r); else shp.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    const sg = new THREE.ExtrudeGeometry(shp, { depth: 0.05, bevelEnabled: false }); sg.center(); const sm = own(new THREE.MeshBasicMaterial({ color: 0xfde047 }));
    for (let i = 0; i < 4; i++) { const st = new THREE.Mesh(sg, sm); st.userData.a = i / 4 * Math.PI * 2; const gl = glowSprite(0xfacc15, 0.7, 0.7); st.add(gl); stars.add(st); } }
  L.sweep(2300, 260, 1.45, 0.11);
  L.heroFx = (root) => {
    if (cs.ph === 'fall') { root.rotation.y += cs.spin; root.rotation.z = Math.sin(cs.t * 7) * 0.35; root.rotation.x = 0.25; } else root.rotation.z = 0;
    const e = cs.sqT < 2 ? Math.exp(-5 * cs.sqT) * Math.cos(16 * cs.sqT) : 0;
    root.scale.set(1 + 0.4 * e, Math.max(0.35, 1 - 0.6 * e), 1 + 0.4 * e);
    if (cs.ph === 'done') { root.scale.set(1, 1, 1); L.heroFx = null; }
  };
  L.camFn = (dt, camera, cam) => {
    if (cs.ph === 'done') return false;
    const p = P(); if (!p) return false;
    const tgt = p.pos.clone().add(new V(0, cs.ph === 'fall' ? 0.9 : 1.0, 0));
    /* وهو طايح: الكاميرا تطيح معه داخل البئر تحته بشوي وتطالعه فوق، فيكبر وهو جاي عليك — ولما توصل الأرض توقف وتطالعه ينزل */
    if (cs.ph === 'fall') { const k = THREE.MathUtils.clamp((7 - p.pos.y) / 7, 0, 1), e = k * k * (3 - 2 * k); cs.camP.set(LAND.x + 0.9 + 1.9 * e, Math.max(1.3, p.pos.y - 2.6), LAND.z + 0.95 + 1.9 * e); /* قرب الأرض تطلع برّا العمود عشان تشوف الارتطام كامل */ }
    if (cs.ph === 'hit') { const k = Math.min(1, cs.t / 1.2); cs.camP.lerp(new V(LAND.x + 2.9 - k * 0.3, 1.05 + k * 0.3, LAND.z + 2.9 - k * 0.3), 1 - Math.exp(-dt * 3)); /* برّا عمود النور (نصف قطره ٢٫٤) */ }
    camera.position.copy(cs.camP);
    if (cs.ph === 'hit' && cs.t < 0.5) camera.position.add(new V((R() - 0.5) * 0.25 * (0.5 - cs.t), (R() - 0.5) * 0.25 * (0.5 - cs.t), 0));
    /* وهو طايح يطيح ٢٠ م/ث: النظرة تلحقه مباشرة، وبعد الارتطام تنعّم */
    if (cs.ph === 'fall' || !cs.look.lengthSq()) cs.look.copy(tgt); else cs.look.lerp(tgt, 1 - Math.exp(-dt * 10));
    camera.lookAt(cs.look);
    cam.target.copy(tgt); cam.yaw = 0; cam.pitch = 0.32; return true;
  };
  L.anim.push((dt) => {
    const p = P(); if (!p || cs.ph === 'done') return;
    cs.t += dt; cs.sqT += dt;
    if (cs.ph === 'fall') {
      cs.spin = cs.t * 11;
      if (L.emit && R() < dt * 30) L.emit(p.pos.clone().add(new V((R() - 0.5) * 1.6, 2.2, (R() - 0.5) * 1.6)), { color: 0xbfe6ff, count: 1, speed: 0.5, up: 9, life: 0.35, size: 0.16, grav: 0 });
      if (p.onGround || cs.t > 4) {
        cs.ph = 'hit'; cs.t = 0; cs.sqT = 0; crater.visible = true; L.shake(0.95); L.sfx('slam'); L.sfx('crumble'); L.tone(70, 0.9, 0, 0.3); L.tone(55, 1.2, 0.05, 0.25);
        if (L.emit) { const c = p.pos.clone().add(new V(0, 0.25, 0)); L.emit(c, { color: 0x9aa3b5, count: 90, speed: 11, flat: true, life: 0.8, size: 0.5, grav: 0 }); L.emit(c, { color: 0x7dd3fc, count: 40, speed: 7, up: 5, life: 0.9, size: 0.3, grav: 10 }); L.emit(c, { color: 0x4b4453, count: 24, speed: 5, up: 7, life: 1.1, size: 0.22, grav: 20 }); }
        boom.visible = true; boom.position.copy(p.pos).add(new V(0, 3.2, 0));
      }
    } else if (cs.ph === 'hit') {
      const bk = Math.min(1, cs.t / 0.18), bs = cs.t < 0.18 ? bk * 1.25 : 1.25 - Math.min(0.25, (cs.t - 0.18) * 1.2);
      boom.scale.set(bs * 1.6 * 6, bs * 1.6, 1); boom.material.opacity = cs.t > 1.1 ? Math.max(0, 1 - (cs.t - 1.1) * 3) : 1; boom.position.y += dt * 0.6;
      if (cs.t > 0.45) { stars.visible = true; stars.position.copy(p.pos).add(new V(0, 2.05, 0)); stars.children.forEach((s) => { const a = s.userData.a + cs.t * 5; s.position.set(Math.cos(a) * 0.55, Math.sin(cs.t * 9 + s.userData.a) * 0.06, Math.sin(a) * 0.55); s.rotation.y = a * 2; }); }
      if (cs.t > 0.55 && cs.t - dt <= 0.55) { L.tone(1568, 0.15, 0, 0.06); L.tone(1976, 0.15, 0.12, 0.06); L.tone(2349, 0.2, 0.24, 0.06); }
      if (cs.t > 2.3) {
        cs.ph = 'done'; L.cine = false; stars.visible = false; boom.visible = false; L.camFn = null;
        L.guide({ id: 'w14_in', ico: '🕳️', title: 'لقيت العالم المخفي!', short: '🕳️ الأنفاق المنسية… امشِ ورا الجذور المضيئة',
          lines: ['طحت من فتحة تحت ساحة البوابات… وصلت أنفاق محد يعرف عنها!', 'الجذور الزرقا هذي جذور البلّورة اللي فوق — امشِ وراها.', '🏮 معك فانوس: الضوء يمشي معك بالظلام.', 'بآخر الأنفاق شي يحرس «قلب الجذر»… انتبه.'] });
      }
    }
  });
}
