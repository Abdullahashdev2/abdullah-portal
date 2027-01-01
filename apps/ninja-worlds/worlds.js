// World layouts. Units: metres. Jump ≈ 2 m high / 5 m long; wall-run ≈ 10 m; wall-climb ≈ 4 m then ledge-grab.
import { addSkyHub } from './sky-hub.js';
import { addSkySecrets } from './sky-secrets.js';
import { addSkyRace } from './sky-race.js';
import { addSkyBelow } from './sky-below.js';
import { addSkyPlanet } from './sky-planet.js';
import { addSkyCreatures } from './sky-creatures.js';
import { addSkyGear } from './sky-gear.js';
import { addSkyMine } from './sky-mine.js';
import { addSkyBeauty } from './sky-beauty.js';
import * as THREE from 'three';
import { textSprite, glowTex } from './fx.js';
import { w13 } from './valley.js';
import { dojo, dojoDone } from './dojo.js';
import { vtrain, vtrainDone } from './vtrain.js';
import { vexplore } from './vexplore.js';
import { w14 } from './tunnels.js';
import { runLessons, walkTo, steerTo } from './lessons.js';
import { ship2 } from './ship2.js';
import { ship3 } from './ship3.js';
import { w15 } from './lantern.js';
import { w16 } from './hood.js';
import { w17 } from './dunes.js';
import { w18 } from './dragons.js';
import { w19 } from './clocks.js';
import { w20 } from './dreams.js';
import { w21 } from './glowwood.js';
import { w22 } from './heart.js';
const V = THREE.Vector3;
const zone = (x, z, w, d, y, pad = 1) => ({ x0: x - w / 2 + pad, x1: x + w / 2 - pad, z0: z - d / 2 + pad, z1: z + d / 2 - pad, y });

/* ===================== 🔒 الأقفال ===================== */
// أي عالم مو مذكور هنا = مجاني. «plus» = مع اشتراك «عالمي+». «custom» = عالم خاص بعميل (يظهر لصاحبه بس).
// ما يشتغل شي من هذا إلا لما PORTAL.access.paywall = true (أو ?paywall=1 للتجربة).
export const TIERS = { w7: 'plus', w8: 'plus', w9: 'plus', w10: 'plus', w11: 'plus', w12: 'plus' };
export const access = () => { try { return window.Game && Game.access ? Game.access() : null; } catch (e) { return null; } };
export const allowed = (id, acc = access()) => !acc || acc.has('ninja-worlds/' + id, TIERS[id] || 'free');

/* ===================== HUB ===================== */
export function hub(K, L, S) {
  // 🌀 ساحة البوابات: حلقة وحدة مرتّبة — ١٠ بوابات حول البلّورة بترتيب التقدّم، كل وحدة تواجه النص.
  // التدريب مو بوابة منفصلة: البوابة نفسها تعطيك خيارين (عادي / تدريب) لما تدخلها.
  const from = S._from, R = 12.5;
  const lock = (need, nm) => ({ open: !need || !!S.done[need], msg: need && `خلّص «${nm}» أول عشان تنفتح هالبوابة 🔒` });
  const RING = [
    { id: 'w1', nm: 'أطلال المكتبة البلورية', col: 0xffc94d, modes: [{ to: 'w1', ico: '📚', t: 'العب', s: 'أطلال المكتبة البلورية — أول مغامرة' }, { to: 'dojo', ico: '🎓', t: 'تعلّم الحركات أول', s: '٨ دروس قصيرة: 👀 شوف ← 🎮 سوّها', rec: !dojoDone() }] },
    { id: 'w2', nm: 'الجزر السماوية', col: 0xc084fc, ...lock('w1', 'أطلال المكتبة') },
    { id: 'w3', nm: 'حصن الرمال الذهبية', col: 0xffb020, ...lock('w2', 'الجزر السماوية') },
    { id: 'w4', nm: 'الأعماق الزرقاء', col: 0x22d3ee, ...lock('w3', 'حصن الرمال') },
    { id: 'w5', nm: 'قلعة الظلال الليلية', col: 0xa78bfa, ...lock('w4', 'الأعماق الزرقاء') },
    { id: 'w6', nm: 'قلب البركان', col: 0xff7a1a, ...lock('w5', 'قلعة الظلال') },
    { id: 'w7', nm: 'سفينة العاصفة 🌧️', col: 0x38bdf8, ...lock('w1', 'أطلال المكتبة') },
    { id: 'w8', nm: 'مدينة النيون 🚗', col: 0xf472b6, ...lock('w1', 'أطلال المكتبة') },
    { id: 'w12', nm: 'ميدان الألف سيف ⚔️', col: 0xef4444 },
    { id: 'w15', nm: 'وادي الفصول 🏮', col: 0x86efac },
    { id: 'w17', nm: 'طعوس 🏜️', col: 0xf59e0b },
    { id: 'w18', nm: 'عرش التنانين 🐉', col: 0xff7a2a },
    { id: 'w19', nm: 'مدينة الساعات 🕰️', col: 0xf5c46b },
    { id: 'w20', nm: 'سوق الأحلام المقلوب 🙃', col: 0xc084fc },
    { id: 'w21', nm: 'غابة الظلال المضيئة 🌙', col: 0x67e8f9 },
    { id: 'w13', nm: 'وادي الأزهار 🌸', col: 0xf9a8d4, modes: [{ to: 'w13', ico: '🏁', t: 'المباراة', s: '«الحياة أو الموت»: ٤٩ متسابق… واحد يبقى' }, { to: 'vexplore', ico: '🌿', t: 'استكشاف وراحة', s: 'بدون سباق: تمشّى، اكتشف أسرار الوادي، وارتاح' }, { to: 'vtrain', ico: '🌸', t: 'تدريب البقاء', s: 'نفس الوادي بدون متسابقين: ٧ دروس', rec: !vtrainDone() }] },
  ];
  /* 🎮/🌍 عوالم لها وجهين: عالم اللعبة، والمكان الحقيقي (روقان ورحّال). البوابة نفسها تسألك */
  const REAL = {
    w7: { ico: '⛵', t: 'السفينة الحقيقية', s: 'نفس السفينة قبل العاصفة: بحر وسماء حقيقيين، تمشي فوقها وترتاح', url: '/rawqan/villa.html?at=ship&from=worlds', vr: 'ship' },
    w2: { ico: '🪂', t: 'السماء الحقيقية', s: 'طر فوق جزر «سماء مدار» وانزل وين تبي', url: '/apps/saeq-albatal/sky.html?from=worlds', vr: 'rahhal' },
    w4: { ico: '🏖️', t: 'الشاطئ الحقيقي', s: 'بساط ونار وموج يوصل رجلك، وشمس تغيب بوقتها', url: '/rawqan/villa.html?at=shore&from=worlds', vr: 'shore' },
  }, GAME = { w7: 'مغامرة تسلّل طويلة وسط العاصفة', w2: 'تسلّق واقفز بين الجزر', w4: 'اغطس تحت البحر' };
  RING.forEach((w) => { const r = REAL[w.id]; if (r) w.modes = [{ to: w.id, ico: '🎮', t: 'عالم اللعبة', s: GAME[w.id] }, r]; });
  // 🔒 عوالم «عالمي+» لو الأقفال شغّالة وما عندك اشتراك: البوابة تبين مقفلة بنجمة وتقول لك كيف تفتحها
  const acc = access(), plan = (acc && acc.plan) || {};
  RING.forEach((w) => { if (w.open !== false && !allowed(w.id, acc)) { w.open = false; w.paid = true; w.msg = `${plan.ico || '⭐'} «${w.nm}» مع اشتراك «${plan.name || 'عالمي+'}» — ${plan.pitch || 'عوالم إضافية'}. تفعّله من البوابة: حسابي ← 🔑 عندك كود؟`; } });
  RING.forEach((w, i) => { w.a = (i / RING.length) * Math.PI * 2; w.x = Math.sin(w.a) * R; w.z = Math.cos(w.a) * R; });
  // الرجوع: تطلع قدّام البوابة اللي جيت منها ووجهك للنص (العوالم الفرعية ترجع عند بوابة أمّها)
  const PARENT = { dojo: 'w1', vtrain: 'w13', vexplore: 'w13', w9: 'w8', w10: 'w8', w11: 'w8' };
  const back = RING.find((w) => w.id === (PARENT[from] || from));
  const cfg = {
    id: 'hub', name: 'ساحة البوابات', sub: 'مركز العوالم', music: 'hub', killY: -320, motes: 0xfff3c4, fly: true, batch: true, batchCell: 96,
    sky: { elev: 26, azim: 160, turb: 5, ray: 1.4, mie: 0.004, mieG: 0.8 }, exposure: 0.5, env: 0.3, fog: [0xb4cbe6, 0.0021], sun: [0xfff1d6, 2.8], hemi: [0xcfe8ff, 0x6b5a4a, 0.9],
    spawn: from === 'w14' ? { pos: new V(2.6, 0, -16.2), yaw: -Math.PI / 2 } : back ? { pos: new V(Math.sin(back.a) * (R - 6), 0, Math.cos(back.a) * (R - 6)), yaw: back.a + Math.PI } : { pos: new V(0, 0, 7.2), yaw: 0 },
  };
  K.plat({ x: 0, y: 0, z: 0, w: 36, d: 36, h: 1.5, m: 'marble', tile: 3, rockDepth: 18 });
  // حلقة ذهبية على الأرض تربط البوابات (زينة بس)
  const ringMesh = new THREE.Mesh(new THREE.RingGeometry(R - 2.3, R - 1.9, 96), new THREE.MeshStandardMaterial({ color: 0xd4a72c, metalness: 0.8, roughness: 0.35 }));
  ringMesh.material.userData.own = true; ringMesh.rotation.x = -Math.PI / 2; ringMesh.position.y = 0.02; ringMesh.receiveShadow = true; L.add(ringMesh);
  const inner = new THREE.Mesh(new THREE.RingGeometry(4.2, 4.5, 64), ringMesh.material); inner.rotation.x = -Math.PI / 2; inner.position.y = 0.02; L.add(inner);
  RING.forEach((w) => {
    const open = w.open !== false;
    K.portal({ x: w.x, y: 0, z: w.z, rot: w.a, to: w.id, color: w.col, active: open, locked: !open && w.msg, modes: w.modes,
      label: open ? (S.done[w.id] ? '✓ ' : '') + w.nm : (w.paid ? (plan.ico || '⭐') + ' ' : '🔒 ') + w.nm });
    // مشعل بين كل بوابتين
    const b = w.a + Math.PI / RING.length; K.brazier({ x: Math.sin(b) * (R + 0.6), y: 0, z: Math.cos(b) * (R + 0.6), light: false });
  });
  // 🕊️ سماء البوابات: جزيرة لكل عالم بنفس اتجاه بوابته + حلقات الريح
  addSkyHub(K, L, S, RING, plan);
  addSkySecrets(K, L, S); /* 🪶 60.2 أسرار الجزر */
  addSkyRace(K, L, S); /* 🏁 60.3 سباق الريح + تيارات الهوا */
  addSkyBelow(K, L, S, !!S._lite); /* 🌍 60.4 أرض تحت الغيم */
  addSkyPlanet(K, L, S, !!S._lite); /* 🔴 60.5 الكوكب الأحمر */
  addSkyCreatures(K, L, S, !!S._lite); /* 🦅 60.6 جزيرة المخلوقات */
  addSkyMine(K, L, S); /* 🛠️ 60.8 جزر عوالمك + ورشة العوالم */
  if (from === 'w16' && L.skyBelow && L.skyBelow.hoodGate) { const g = L.skyBelow.hoodGate; cfg.spawn = { pos: new V(g.x, L.skyBelow.heightAt(g.x, g.z - 4) + 0.4, g.z - 4), yaw: Math.PI }; } /* 🏘️ رجعت من حارتي ← عند بوابة القرية */
  if (from && from.startsWith('f-') && L.skyMine) { /* رجعت من عالمك ← تطلع عند جزيرته */
    const I = L.skyMine.isles.find((i) => 'f-' + i.id === from), C = L.skyMine.SHOP;
    if (I) { const f = Math.atan2(C.x - I.x, C.z - I.z); cfg.spawn = { pos: new V(I.x + Math.sin(f) * 5.5, I.y, I.z + Math.cos(f) * 5.5), yaw: f }; }
  }
  addSkyBeauty(K, L, S, !!S._lite); /* 🌅 60.9 جمال السما: غروب وليل ونجوم وطيور */
  addSkyGear(K, L, S); /* 🪂🪝 60.7 بدلة الجناح وحبل الخطّاف */
  /* الشرح يطلع بعد أول عالم (اللاعب الجديد يبدأ بالمغامرة أول) */
  if (from || Object.values(S.done || {}).some(Boolean)) setTimeout(() => L.guide && L.guide({ id: 'sky_fly', ico: '🕊️', title: 'تقدر تطير من الساحة!', short: '🕊️ زر «طيران» (أو V) — كل بوابة لها جزيرة بالسما بنفس اتجاهها',
    lines: ['🕊️ اضغط زر «طيران» (أو V بالكيبورد) وتطير.', '🕹️ العصا = الاتجاه. ⬆️ القفز = اطلع، ⬇️ التدحرج = انزل. ادفع العصا للآخر وتسرّع.', '🏝️ كل بوابة لها جزيرة بالسما بنفس اتجاهها، وعليها بوابة ثانية لعالمها.', '🌀 حلقات الريح الزرقا بين الجزر: طير من داخلها واجمعها كلها!', '🛬 تهبط لما تلمس الأرض وأنت نازل، أو اضغط «هبوط».'] }), 1400);
  // البلّورة بالنص
  K.plat({ x: 0, y: 0.5, z: 0, w: 3.2, d: 3.2, h: 0.5, m: 'dark', rock: false });
  K.crystal({ x: 0, y: 0.5, z: 0, color: 0x7dd3fc, s: 1.15, light: true, n: 7 });
  /* 🌌 W-06: البلّورة اللي بالنص آخر قطعة ثابتة من «قلب المدار». حولها ٤ أنوار للشظايا الكبيرة — لما تكتمل تنفتح */
  { const NEED = [['w18', '🐉', 'عرش التنانين', 0xff7a2a], ['w19', '🕰️', 'مدينة الساعات', 0xf5c46b], ['w20', '🙃', 'سوق الأحلام المقلوب', 0xc084fc], ['w21', '🌙', 'غابة الظلال المضيئة', 0x67e8f9]];
    const miss = NEED.filter((n) => !S.done[n[0]]), ready = !miss.length, started = miss.length < NEED.length, orbs = [];
    NEED.forEach(([id, , , col], i) => {
      const on = !!S.done[id], m = new THREE.MeshStandardMaterial({ color: on ? col : 0x3a4256, emissive: on ? col : 0x000000, emissiveIntensity: on ? 1.5 : 0, roughness: 0.3, flatShading: true }); m.userData.own = true;
      const g = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), m); g.scale.y = 1.5; g.userData.dyn = true; L.add(g); orbs.push(g);
    });
    let gl = null;
    if (ready) { gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xfde68a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.5 })); gl.material.userData.own = true; gl.scale.setScalar(6); gl.position.set(0, 1.6, 0); L.add(gl); }
    L.anim.push((dt, t) => { orbs.forEach((g, i) => { const a = t * 0.6 + (i / 4) * Math.PI * 2; g.position.set(Math.cos(a) * 1.35, 2.5 + Math.sin(t * 2 + i) * 0.1, Math.sin(a) * 1.35); g.rotation.y = t * 1.5; }); if (gl) gl.material.opacity = 0.35 + 0.2 * Math.sin(t * 2.2); });
    if (started) K.usable({ pos: new V(0, 0, 0), r: 2.7, label: ready ? (S.done.w22 ? '🌌 ارجع لـ«قلب المدار»' : '🌌 ادخل «قلب المدار»') : `💎 البلّورة (${NEED.length - miss.length}/4)`, use: () => {
      if (!ready) { L.say(`💎 البلّورة تنتظر الشظايا الكبيرة: ${miss.map((n) => n[1] + ' «' + n[2] + '»').join(' · ')}`); return; }
      L.say('🌌 البلّورة انفتحت… «قلب المدار» يناديك'); setTimeout(() => L.go('w22'), 700);
    } });
    if (ready && !S.done.w22) K.trigger({ x: 0, z: 0, r: 4.5, text: '🌌 الشظايا الكبيرة الأربع رجعت! البلّورة تنبض… قرّب واضغط ✋' });
  }
  // ركن التمرين بالزوايا (برّا الحلقة): جدار الركض وجدار التسلّق
  K.wall({ x: -16.2, y: 4.5, z: -12.5, w: 0.6, d: 8, h: 4.5, m: 'dark', run: true });
  K.plat({ x: 15, y: 3.8, z: -15, w: 3, d: 3, h: 3.8, m: 'dark', rock: false, run: true, runFaces: ['-x', '+z'] });
  K.crystal({ x: 15, y: 3.8, z: -15, color: 0xfacc15, s: 0.7 });
  [[-15.5, 15.5], [15.5, 15.5]].forEach(([x, z]) => K.tree({ x, y: 0, z, s: 1.2 }));
  K.banner({ x: -17.6, y: 4, z: 15, color: 0x0e7490, rot: Math.PI / 2 }); K.banner({ x: 17.6, y: 4, z: 15, color: 0x9a3412, rot: -Math.PI / 2 });
  K.mountains({ color: 0x8fa3c4, y: -152, hmin: 185, hmax: 285, k: 0.36, r0: 470, dz: 0 }); /* 🌍 الجبال صارت طالعة من أرض تحت الغيم */ K.clouds({ y: -42, n: 70, spread: 520 }); K.floaters({ center: new V(0, 0, 0), r: 140, color: 0x8a8097 });
  // 🕳️ سرّ الساحة (المرحلة ٥٢): شق بالأرض ورا بوابة البركان — هوا بارد ونور أزرق طالع منه. تضغطه ✋ → تطيح للأنفاق المنسية
  { const hx = 0, hz = -16.2, found = !!(S.done.w14 || S.w14Found);
    const crack = new THREE.Mesh(new THREE.CircleGeometry(1.1, 7), new THREE.MeshBasicMaterial({ color: 0x020409 })); crack.material.userData.own = true;
    crack.rotation.x = -Math.PI / 2; crack.scale.set(1.3, 0.55, 1); crack.position.set(hx, 0.025, hz); L.add(crack);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.18, 0.9), new THREE.MeshStandardMaterial({ color: 0xb8b8c8, roughness: 0.6 })); slab.material.userData.own = true;
    slab.position.set(hx + 0.5, 0.09, hz + 0.1); slab.rotation.y = 0.35; L.add(slab); slab.userData.dyn = true;
    const sp = new THREE.PointLight(0x38bdf8, found ? 2.5 : 1.2, 4, 2); sp.position.set(hx, 0.4, hz); L.add(sp);
    let busy = false;
    L.anim.push((dt, t) => { sp.intensity = (found ? 2.5 : 1.2) * (0.6 + 0.4 * Math.sin(t * 1.7)); if (L.emit && Math.random() < dt * 2.5) L.emit(new V(hx + (Math.random() - 0.5), 0.2, hz + (Math.random() - 0.5) * 0.5), { color: 0x7dd3fc, count: 1, speed: 0.4, up: 1.6, life: 1.2, size: 0.18, grav: -0.6 }); });
    K.usable({ pos: new V(hx, 0, hz), r: 1.7, label: found ? '🕳️ انزل للأنفاق' : '🪨 فيه شق تحت الحجر؟', use: () => {
      if (busy) return; busy = true; S.w14Found = true; L.shake(0.45); L.sfx('crumble'); L.tone(110, 1.2, 0, 0.12);
      L.say(found ? '🕳️ نازل للأنفاق المنسية…' : '😮 الحجر انزاح… فيه نفق تحت الساحة!! الأرض تنهار —');
      let k = 0; L.anim.push((dt) => { if (k >= 1) return; k = Math.min(1, k + dt / 0.9); slab.position.x = hx + 0.5 + k * 1.2; slab.rotation.z = -k * 0.5; });
      setTimeout(() => L.go('w14'), found ? 500 : 1500);
    } });
    K.trigger({ x: hx, z: hz, r: 3.6, text: found ? '🕳️ الشق اللي ينزل للأنفاق المنسية…' : '🌬️ هوا بارد طالع من الأرض… ونور أزرق خفيف من تحت حجر. وش هذا؟ قرّب واضغط ✋' });
    /* 🎓 «وريني الطريق» (12.4، من طلب عبدالله: ما عرف يدخل): درسين «👀 شوف ← 🎮 دورك» — امشِ ورا بوابة البركان، وبعدين ✋ على الشق
       الطريق جنب البوابة (x=2.6) مو من داخلها، والمشاعل على x=±4 */
    const A = new V(2.6, 0, -14.4), B = new V(1.1, 0, -15.5), CR = new V(hx, 0, hz);
    L.secretLesson = () => {
      if (L._lessonOn) return; L._lessonOn = true;
      runLessons(L, {
        key: 'nw_secret_lesson', skipTo: 'hub', noHurt: true,
        lessons: [
          { ico: '🌋', name: 'روح ورا بوابة البركان', start: [2.6, 0, -5.5, Math.PI], goal: [B.x, 0, B.z], ghost: 'joy', maxT: 12, idleT: 7,
            see: 'العالم المخفي ما له بوابة! مكانه ورا «بوابة البركان» الحمرا. شوف: البطل يمشي جنب البوابة (مو من داخلها) لين الحلقة الصفرا 🟡',
            see_k: 'العالم المخفي ما له بوابة! مكانه ورا «بوابة البركان» الحمرا. شوف: البطل يمشي (W) جنب البوابة — مو من داخلها — لين الحلقة الصفرا 🟡',
            doit: 'دورك: امشِ جنب بوابة البركان لين الحلقة الصفرا 🟡 اللي وراها (لا تدخل البوابة نفسها)',
            demo: (t, p, G, st) => { if (t < 0.7) return {}; if (!st.b && Math.hypot(p.pos.x - A.x, p.pos.z - A.z) < 0.9) st.b = true; return walkTo(p, G, st.b ? B : A, 0.6) || {}; } },
          { ico: '✋', name: 'افتح الشق', start: [B.x, 0, B.z, steerTo(B, CR)], goal: null, ghost: 'actBtn', maxT: 3.6, idleT: 6,
            see: 'شايف الهوا البارد والنور الأزرق تحت الحجر؟ هذا الشق! وأنت واقف عنده اضغط زر اليد ✋ — والأرض تنهار 😮',
            see_k: 'شايف الهوا البارد والنور الأزرق تحت الحجر؟ هذا الشق! وأنت واقف عنده اضغط E (زر اليد ✋) — والأرض تنهار 😮',
            doit: 'دورك: اضغط زر اليد ✋ (أو E) — وجهّز نفسك للطيحة! 🕳️',
            /* اليد الشفافة تبيّن الزر بس — ما نضغطه فعلاً عشان ما تطيح وأنت تتفرّج */
            demo: (t) => (t > 0.9 && t < 3.2 && (t % 1) < 0.5 ? { tap: 'actBtn' } : {}), check: () => false },
        ],
        end: { title: '🕳️ يالله انزل!', text: 'وقّف عند الشق واضغط ✋', btn: 'رجوع للساحة', to: 'hub' },
      });
    };
    if (S._lesson === 'w14') { delete S._lesson; setTimeout(() => L.secretLesson(), 700); }
    else if (!found && (from || Object.values(S.done || {}).some(Boolean))) setTimeout(() => L.guide({
      id: 'w14_secret', ico: '🕳️', title: 'فيه عالم مخفي تحت الساحة!', short: '🕳️ فيه عالم مخفي ورا بوابة البركان — ما لقيته؟ ⏸️ ← «🕳️ وريني الطريق»',
      lines: ['عالم سرّي جديد: «الأنفاق المنسية» — وما له بوابة!', '🌋 مكانه ورا «بوابة البركان» (الحمرا بالحلقة).', '🌬️ دوّر على هوا بارد ونور أزرق طالع من الأرض تحت حجر.', '✋ وقّف عنده واضغط زر اليد — والأرض تنهار!', 'تبي أوريك؟ اضغط «👀 وريني الطريق».'],
      act: { label: '👀 وريني الطريق', fn: () => L.secretLesson() } }), 1600);
  }
  L.npcDef = { x: 3, y: 0, z: -3.6, yaw: -2.5 };
  K.trigger({ x: 0, z: 7.2, r: 3.2, text: S.done.w6 ? 'بطل العوالم الستة! 🏆 ارجع لأي عالم تجمع الشظايا الناقصة.' : '🌀 البوابات حلقة وحدة بترتيب المغامرة. ابدأ بالذهبية قدّامك «أطلال المكتبة» — وفيها خيار «🎓 تعلّم الحركات» لو تبي.' });
  K.trigger({ x: -14.6, z: -12.5, r: 2.6, text: '🧱 اركض بمحاذاة الجدار المضيء واقفز — بتركض عليه! (وأنت عليه اضغط قفز عشان تنط بعيد)' });
  K.trigger({ x: 13, z: -14, r: 2.4, text: '⬆️ واجه الجدار المضيء واقفز — تطلع عليه وتتمسك بالحافة. بعدين اضغط لقدّام أو قفز عشان تطلع فوق.' });
  return cfg;
}

/* ===================== WORLD 1 ===================== */
export function w1(K, L, S) {
  const cfg = {
    id: 'w1', name: 'أطلال المكتبة البلورية', sub: 'العالم الأول', music: 'w1', killY: -14, motes: 0xffd59a, shardTotal: 10, batch: true,
    sky: { elev: 5, azim: 195, turb: 9, ray: 2.6, mie: 0.006, mieG: 0.86 }, exposure: 0.5, env: 0.35, fog: [0xd99a74, 0.0055], sun: [0xffc58a, 3.2], hemi: [0xffd8b0, 0x40304a, 0.75],
    spawn: { pos: new V(0, 0, 0), yaw: 0 },
  };
  const sh = (n, x, y, z) => K.shard('w1-' + n, x, y, z, S.shards.includes('w1-' + n));
  // A — start
  K.plat({ x: 0, y: 0, z: 6, w: 14, d: 16, h: 1.2, rockDepth: 9 });
  K.checkpoint(-4, 0, 1, 0).on = true;
  K.arch({ x: 0, y: 0, z: 12, w: 7, h: 4.5 });
  K.column({ x: -6, y: 0, z: -1, h: 5 }); K.column({ x: 6, y: 0, z: -1, h: 5, broken: true }); K.column({ x: -6, y: 0, z: 8, h: 5, broken: true }); K.column({ x: 6, y: 0, z: 8, h: 5 });
  K.crystal({ x: -5.2, y: 0, z: 4, color: 0x67e8f9, light: true }); K.crystal({ x: 5.5, y: 0, z: 11, color: 0xc084fc, s: 0.8 });
  K.banner({ x: -6, y: 5.3, z: -0.55, color: 0x9f1239 }); K.banner({ x: 6, y: 5.3, z: 8.45, color: 0x9f1239 });
  K.tree({ x: 4.6, y: 0, z: 2.5, s: 0.9 });
  sh(1, 5, 0.8, 12.5); sh(8, 0, 0.8, -1.4);
  K.trigger({ x: 0, z: 0, r: 3, text: 'المكتبة القديمة سقطت في يد الظلال 🌑 — وصّلني لبوابتها الكبيرة! تحرّك واقفز بين الصخور.' });
  // 🧩 قاعة الأختام (نجمة اللغز): ٤ أختام لازم تنضغط بالترتيب — والترتيب لغز مكتوب على لوح في ساحة القتال
  K.plat({ x: -12, y: 0, z: 6, w: 10, d: 12, h: 1.2, m: 'marble', rockDepth: 7 });
  K.column({ x: -16.4, y: 0, z: 0.6, h: 5 }); K.column({ x: -16.4, y: 0, z: 11.4, h: 5, broken: true }); K.banner({ x: -16.4, y: 5.3, z: 0.05, color: 0x6d28d9 });
  const pz = { order: ['sun', 'star', 'moon', 'fire'], seq: [], solved: !!(S.stars && S.stars.w1 && S.stars.w1[1]) };
  const cage = K.cage({ x: -11.2, y: 0, z: 6, r: 1.1, h: 2.6 }); K.puzzleStar({ x: -11.2, y: 0, z: 6, id: 'w1-seals', got: pz.solved });
  const seals = [['moon', 'القمر', 2.2], ['fire', 'النار', 4.7], ['sun', 'الشمس', 7.3], ['star', 'النجمة', 9.8]].map(([sym, name, z]) => K.seal({ x: -16, y: 0, z, rot: Math.PI / 2, sym, name, onUse: (sl) => {
    if (pz.solved || sl.lit || pz.busy) return; sl.light(true); pz.seq.push(sl.sym); L.sfx('click'); const i = pz.seq.length - 1;
    if (pz.seq[i] !== pz.order[i]) { pz.busy = true; L.shake(0.25); L.say('❌ الأختام انطفت… الترتيب غلط. ارجع للوح القديم وفكّر فيه زين 🤔'); setTimeout(() => { seals.forEach((x) => x.light(false)); pz.seq = []; pz.busy = false; }, 900); return; }
    if (pz.seq.length === 4) { pz.solved = true; cage.open(); L.shake(0.4); L.sfx('gate'); L.say('✨ حلّيتها! الشمس صحت، والنجمة طلعت قبل القمر، والنار اشتعلت آخر شي… القفص نزل — خذ النجمة ⭐'); }
  } }));
  if (pz.solved) { cage.open(true); seals.forEach((x) => x.light(true)); }
  K.trigger({ x: -12, z: 6, r: 3.5, text: '🧩 قاعة الأختام: ٤ أختام تحرس نجمة… لازم تنضغط ✋ بترتيب معيّن. الترتيب مكتوب على لوح قديم في مكان ثاني من المكتبة 👀' });
  // B — stepping stones
  K.plat({ x: 0, y: 0, z: 19, w: 6, d: 6 });
  K.plat({ x: 3.7, y: 3.8, z: 19, w: 1.4, d: 1.4, h: 6, rock: false, m: 'dark' }); sh(3, 3.7, 4.5, 19);
  K.trigger({ x: 1.5, z: 19, r: 2.2, text: '🧗 العمود العالي: اقفز عليه وأنت لاصق فيه — بتتمسّك بالحافة، بعدين اطلع.' });
  K.plat({ x: 0, y: 0.8, z: 27, w: 5, d: 5 });
  K.plat({ x: 0, y: 1.6, z: 35, w: 5, d: 5 }); sh(2, 0, 3.0, 31);
  K.crystal({ x: -1.8, y: 1.6, z: 36.5, color: 0x67e8f9, s: 0.6 });
  // C — combat yard
  K.plat({ x: 0, y: 1.6, z: 50, w: 16, d: 18, h: 1.4, rockDepth: 10 });
  K.checkpoint(5.5, 1.6, 43, 0);
  K.column({ x: -7, y: 1.6, z: 45, h: 5 }); K.column({ x: 7, y: 1.6, z: 57, h: 5, broken: true }); K.brazier({ x: 6.5, y: 1.6, z: 47, light: true }); K.brazier({ x: -6.5, y: 1.6, z: 53 });
  K.trigger({ x: 0, z: 44, y: 1.6, r: 3.5, text: '⚔️ ظلال! اضرب بالسيف — ٣ ضربات ورا بعض = كومبو. عيونها تحمرّ قبل الهجمة: تدحرج 🌀 وقتها!' });
  K.note({ x: -6.2, y: 1.6, z: 57.5, title: 'لوح قديم', text: '«أربعة أختام تحرس نجمة المكتبة… الشمس تصحى أول وحدة. والنجمة تطلع قبل القمر. والنار ما تشتعل إلا بعد ما ينام الكل.» (قاعة الأختام عند البداية، يسار)' });
  const yz = zone(0, 50, 16, 18, 1.6);
  K.enemy({ x: -3, y: 1.6, z: 52, zone: yz }); K.enemy({ x: 3, y: 1.6, z: 54, zone: yz });
  sh(10, 7, 2.3, 42);
  // D — wall-run chasm
  K.wall({ x: -4.3, y: 6, z: 63, w: 0.6, d: 12, h: 12, m: 'dark', run: true });
  K.checkpoint(-2.6, 1.6, 55.5, 0);
  K.trigger({ x: -2.5, z: 56, y: 1.6, r: 2.8, text: '🧱 الفجوة كبيرة! اركض لاصق بالجدار المضيء واقفز — بتركض عليه لين الجهة الثانية.' });
  sh(4, -3.4, 3.4, 64);
  // E — tower climb
  K.plat({ x: 0, y: 1.6, z: 74, w: 10, d: 10, h: 1.2 });
  K.plat({ x: 0, y: 6.6, z: 82, w: 10, d: 6, h: 10.6, rock: false, run: true, runFaces: ['-z'] });
  K.crystal({ x: 3.5, y: 1.6, z: 71, color: 0xfacc15, s: 0.7, light: true });
  K.trigger({ x: 0, z: 76, y: 1.6, r: 3.5, text: '⬆️ الجدار عالي: واجهه واقفز — بتركض لفوق وتتمسك بالحافة، بعدين اضغط قفز تطلع.' });
  K.checkpoint(-3.5, 6.6, 83, 0); sh(9, 4.4, 7.4, 84.4);
  // F — narrow beams
  K.plat({ x: 0, y: 6.6, z: 88.5, w: 0.32, d: 7, h: 0.32, rock: false, m: 'wood' });
  K.plat({ x: 0, y: 6.6, z: 97.25, w: 0.32, d: 7.5, h: 0.32, rock: false, m: 'wood' });
  K.chain({ x: -1.6, y: 12, z: 90, len: 6 }); K.chain({ x: 1.6, y: 12.5, z: 96, len: 6 });
  K.crystal({ x: 2.5, y: -3, z: 93, color: 0xc084fc, s: 1.4 }); K.crystal({ x: -2.5, y: -4, z: 98, color: 0x67e8f9, s: 1.2 });
  K.trigger({ x: 0, z: 85.8, y: 6.6, r: 1.6, text: '🪵 ممر ضيق فوق الهاوية — امشِ بالنص وبالراحة… وفيه فتحة، اقفزها!' });
  sh(5, 0, 7.7, 97);
  // G — crystal & gate
  K.plat({ x: 0, y: 6.6, z: 110, w: 14, d: 18, h: 1.4, rockDepth: 10 });
  K.checkpoint(-4.5, 6.6, 103, 0);
  K.plat({ x: -11.5, y: 7.4, z: 108, w: 3, d: 3, h: 1 });
  const cr = K.item({ id: 'w1-crystal', kind: 'crystal', x: -11.5, y: 7.4, z: 107.6, color: 0x67e8f9 });
  sh(6, -11.5, 8.2, 109.3);
  const gate = K.gate({ x: 0, y: 6.6, z: 119.5, w: 22, h: 7, d: 1 });
  K.column({ x: -11.5, y: 6.6, z: 119.5, h: 8, r: 0.6 }); K.column({ x: 11.5, y: 6.6, z: 119.5, h: 8, r: 0.6 });
  K.pedestal({ x: 4, y: 6.6, z: 115, accept: 'crystal', onFill: () => { gate.openGate(); L.say('البوابة انفتحت! 🔓 بس حاس فيه شي ينتظرنا وراها…'); L.sfx('gate'); L.shake(0.4); } });
  K.trigger({ x: 0, z: 104, y: 6.6, r: 3.2, text: '🔒 البوابة مقفلة. شايف البلّورة اللي على الصخرة يسار؟ هاتها (زر ✋) وحطها على المنصة الذهبية.' });
  cr.onPick = () => { if (!L.ambushed) { L.ambushed = true; L.spawnGroup('ambush'); L.say('كمين! ⚠️ نزّل البلّورة (✋) وحارب، بعدين ارجع خذها.'); } };
  const gz = zone(0, 110, 14, 18, 6.6);
  K.enemy({ x: -3, y: 6.6, z: 113, zone: gz, group: 'ambush' }); K.enemy({ x: 3, y: 6.6, z: 106, zone: gz, group: 'ambush' });
  K.brazier({ x: -6, y: 6.6, z: 117.5, light: true }); K.brazier({ x: 6, y: 6.6, z: 117.5 });
  K.banner({ x: -11.5, y: 14.2, z: 118.85, color: 0x1e3a8a, h: 4 }); K.banner({ x: 11.5, y: 14.2, z: 118.85, color: 0x1e3a8a, h: 4 });
  // H — arena + exit portal
  K.plat({ x: 0, y: 6.6, z: 132, w: 20, d: 24, h: 1.4, m: 'dark', rockDepth: 12 });
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; K.column({ x: Math.cos(a) * 8.6, y: 6.6, z: 132 + Math.sin(a) * 10.4, h: 5, broken: i % 3 === 0 }); }
  K.crystal({ x: -7.5, y: 6.6, z: 142, color: 0xc084fc, s: 1.3, light: true }); K.crystal({ x: 7.5, y: 6.6, z: 122.5, color: 0x67e8f9, s: 1.1 });
  sh(7, 8.2, 7.4, 142.5);
  const az = zone(0, 132, 20, 24, 6.6);
  K.enemy({ x: -4, y: 6.6, z: 130, zone: az, group: 'arena' }); K.enemy({ x: 4, y: 6.6, z: 131, zone: az, group: 'arena' }); K.enemy({ x: 0, y: 6.6, z: 135, zone: az, group: 'arena' }); K.enemy({ x: 0, y: 6.6, z: 138, zone: az, group: 'arena', type: 'brute' });
  K.trigger({ x: 0, z: 124, y: 6.6, r: 4, group: 'arena', text: '👹 حارس المكتبة! الكبير يضرب الأرض — ابعد عنه لما يرفع يدينه، واضربه من الجنب.' });
  const exit = K.portal({ x: 0, y: 6.6, z: 141, rot: Math.PI, to: 'hub', label: 'رجوع للساحة', color: 0xffc94d, active: false });
  L.onClear.arena = () => { exit.setActive(true); L.say('سويتها!! 🏆 المكتبة رجعت لها الحياة. البوابة فتحت — ادخلها.'); L.sfx('win'); L.complete = true; };
  // scenery
  K.mountains({ color: 0x9a6a7a, y: -50 }); K.clouds({ y: -28, n: 80, color: 0xffd1b0 }); K.floaters({ center: new V(0, 0, 70), r: 110, color: 0x8a6d6d });
  return cfg;
}

/* ===================== WORLD 2 ===================== */
export function w2(K, L, S) {
  const cfg = {
    id: 'w2', name: 'الجزر السماوية', sub: 'العالم الثاني', music: 'w2', killY: -10, motes: 0xc4b5fd, shardTotal: 10, batch: true, stars: true,
    sky: { elev: 1.2, azim: 120, turb: 12, ray: 3.5, mie: 0.01, mieG: 0.9 }, exposure: 0.5, env: 0.45, fog: [0x5a4a8a, 0.005], sun: [0xffb8e0, 2.2], hemi: [0xb7a6ff, 0x2a2440, 0.95],
    spawn: { pos: new V(0, 0, 0), yaw: 0 },
  };
  const sh = (n, x, y, z) => K.shard('w2-' + n, x, y, z, S.shards.includes('w2-' + n));
  // A — start island
  K.plat({ x: 0, y: 0, z: 4, w: 12, d: 12, h: 1.2, m: 'marble', tile: 3, rockDepth: 9 });
  K.checkpoint(-4, 0, 0, 0).on = true;
  K.monolith({ x: 4, y: 0, z: 1, color: 0xc084fc }); K.tree({ x: -4.5, y: 0, z: 7.5, color: 0xc4b5fd });
  K.crystal({ x: 4.5, y: 0, z: 8.5, color: 0xc084fc, light: true });
  K.trigger({ x: 0, z: 0, r: 3, text: 'الجزر السماوية 🌌 — الصخور هنا تتحرك. انتظر اللحظة الصح واقفز!' });
  sh(1, -5, 0.8, 9.2);
  // 🧩 لغز الأجراس (ذاكرة): اضغط حجر البداية، اسمع الأجراس وشوفها، وعيد نفس الترتيب — ٣ جولات تطول
  K.plat({ x: -11, y: 0, z: 4, w: 10, d: 12, h: 1.2, m: 'marble', tile: 3, rockDepth: 7 });
  { const pz = { round: 0, seq: [], inp: [], busy: false, solved: !!(S.stars && S.stars.w2 && S.stars.w2[1]) }, LEN = [3, 4, 5];
    const cage = K.cage({ x: -11, y: 0, z: 1, r: 1.1, h: 2.6 }); K.puzzleStar({ x: -11, y: 0, z: 1, id: 'w2-bells', got: pz.solved });
    const NOTES = [523, 659, 784, 988];
    const bells = [['الأحمر', 0xef4444, -15, 3.5], ['الأخضر', 0x22c55e, -15, 7.5], ['الأزرق', 0x3b82f6, -8, 7.5], ['الذهبي', 0xfacc15, -8, 3.5]].map(([name, color, x, z], i) => K.bell({ x, y: 0, z, color, name, onUse: (b) => {
      b.ring(); L.tone && L.tone(NOTES[i], 0.6); if (pz.solved || pz.busy || !pz.seq.length) return;
      pz.inp.push(i); const k = pz.inp.length - 1;
      if (pz.seq[k] !== i) { pz.busy = true; L.shake(0.2); L.say('❌ الترتيب غلط… اضغط حجر البداية وبتسمعها مرة ثانية 👂'); pz.inp = []; setTimeout(() => (pz.busy = false), 700); return; }
      if (pz.inp.length === pz.seq.length) { pz.round++; pz.seq = []; pz.inp = [];
        if (pz.round >= LEN.length) { pz.solved = true; cage.open(); L.shake(0.4); L.sfx('gate'); L.say('✨ ذاكرة حديد! الأجراس سكتت والقفص نزل — خذ النجمة ⭐'); }
        else L.say('👏 صح! الجولة ' + (pz.round + 1) + ' من ٣ — اضغط حجر البداية للي بعدها (أطول بجرس)'); }
    } }));
    const play = () => { pz.busy = true; pz.inp = []; pz.seq = []; for (let i = 0; i < LEN[pz.round]; i++) pz.seq.push(Math.floor(Math.random() * 4));
      pz.seq.forEach((j, n) => setTimeout(() => { bells[j].ring(); L.tone && L.tone(NOTES[j], 0.55); }, 600 + n * 750)); setTimeout(() => (pz.busy = false), 600 + pz.seq.length * 750); };
    const stone = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 0.5, 12), new THREE.MeshStandardMaterial({ color: 0x7c3aed, emissive: 0x6d28d9, emissiveIntensity: 0.6 })); stone.position.set(-11.5, 0.25, 8.8); stone.userData.dyn = true; L.add(stone);
    K.usable({ pos: new V(-11.5, 0, 8.8), r: 1.4, label: 'حجر البداية ▶️', use: () => { if (pz.solved) { L.say('🔔 الأجراس حلّيتها من قبل.'); return; } if (!pz.busy) play(); } });
    if (pz.solved) cage.open(true);
    K.trigger({ x: -11, z: 5, r: 3.5, text: '🧩 لغز الأجراس: اضغط ✋ حجر البداية البنفسجي، ركّز على الأجراس اللي ترن… وبعدين اضربها بنفس الترتيب. ٣ جولات!' }); }
  // B — moving platforms
  K.plat({ x: 0, y: 0, z: 15, w: 4, d: 4, m: 'marble', move: { axis: 'x', amp: 3, speed: 0.75 } });
  K.plat({ x: 0, y: 0.6, z: 22.5, w: 4, d: 4, m: 'marble', move: { axis: 'x', amp: 3, speed: 0.75, phase: Math.PI } });
  K.plat({ x: 0, y: 1.2, z: 30, w: 4, d: 4, m: 'marble', move: { axis: 'x', amp: 2.5, speed: 0.9, phase: 1 } });
  sh(2, 0, 2.6, 26.2);
  // C — island 1 + crumbling path
  K.plat({ x: 0, y: 1.8, z: 38, w: 8, d: 8, m: 'marble', tile: 3 });
  K.checkpoint(-2.5, 1.8, 36, 0); K.brazier({ x: 3, y: 1.8, z: 40.5, color: 0xc084fc, light: true });
  K.trigger({ x: 0, z: 40, y: 1.8, r: 2.6, text: '⚠️ البلاط البنفسجي يتكسّر تحتك — لا توقف عليه!' });
  [[-1.5, 45], [1.5, 48.6], [-1.5, 52.2], [1.5, 55.8]].forEach(([x, z]) => K.plat({ x, y: 1.8, z, w: 2.2, d: 2.2, h: 0.5, m: 'marble', crumble: true, rockDepth: 1.5 }));
  sh(3, 1.5, 2.8, 48.6);
  // D — island 2 + enemies + chimney
  K.plat({ x: 0, y: 1.8, z: 64, w: 10, d: 10, m: 'marble', tile: 3, rockDepth: 9 });
  K.checkpoint(3.5, 1.8, 60.5, 0);
  const iz = zone(0, 64, 10, 10, 1.8);
  K.enemy({ x: -2.5, y: 1.8, z: 62, zone: iz }); K.enemy({ x: 3, y: 1.8, z: 63, zone: iz }); K.enemy({ x: 0, y: 1.8, z: 61, zone: iz });
  K.wall({ x: -1.8, y: 11.5, z: 66.5, w: 0.6, d: 5, h: 9.7, m: 'dark', run: true });
  K.wall({ x: 1.8, y: 11.5, z: 66.5, w: 0.6, d: 5, h: 9.7, m: 'dark', run: true });
  K.trigger({ x: 0, z: 64.5, y: 1.8, r: 1.8, text: '🧗 المدخنة: اطلع على جدار، واضغط قفز — بتنط للجدار الثاني وتطلع عليه. كرّر لين توصل الحافة فوق!' });
  sh(4, 0, 7.5, 67);
  // E — upper island
  K.plat({ x: 0, y: 11.5, z: 75, w: 10, d: 12, h: 9.7, m: 'marble', tile: 3, rock: false });
  K.checkpoint(3, 11.5, 72, 0); K.tree({ x: -3.5, y: 11.5, z: 77, color: 0xf9a8d4 });
  sh(5, 4, 12.3, 79.5);
  // F — wall-run chain
  K.wall({ x: -2.35, y: 18.5, z: 85.5, w: 0.6, d: 9, h: 12.5, m: 'dark', run: true });
  K.wall({ x: 2.35, y: 18.5, z: 92, w: 0.6, d: 10, h: 12.5, m: 'dark', run: true });
  K.wall({ x: -2.35, y: 18.5, z: 98, w: 0.6, d: 8, h: 12.5, m: 'dark', run: true });
  K.trigger({ x: 0, z: 79.5, y: 11.5, r: 2.5, text: '🔥 أصعب تحدي: اركض على الجدار، اقفز للجدار المقابل، وكمّل… ٣ جدران ورا بعض!' });
  sh(6, 0, 13.4, 89); sh(7, 0, 13.4, 95.5);
  // G — altar island + side islands
  K.plat({ x: 0, y: 11.5, z: 106, w: 10, d: 10, m: 'gold', tile: 3, rockDepth: 9 });
  K.checkpoint(-3.5, 11.5, 103, 0);
  const altar = K.pedestal({ x: 0, y: 11.5, z: 107.5, accept: 'orb', need: 3, color: 0xc084fc });
  K.plat({ x: -9, y: 12.3, z: 106, w: 3, d: 3, m: 'marble' }); K.item({ id: 'o1', kind: 'orb', x: -9, y: 12.3, z: 106, color: 0xc084fc });
  K.plat({ x: 9, y: 12.3, z: 106, w: 3, d: 3, m: 'marble', move: { axis: 'z', amp: 1.5, speed: 0.8 } });
  const o2 = K.item({ id: 'o2', kind: 'orb', x: 9, y: 12.3, z: 106, color: 0x67e8f9 }); o2.follow = L.boxes[L.boxes.length - 1];
  K.plat({ x: 3.4, y: 15.3, z: 103.2, w: 1.5, d: 1.5, h: 3.8, rock: false, m: 'dark' }); K.item({ id: 'o3', kind: 'orb', x: 3.4, y: 15.3, z: 103.2, color: 0xf9a8d4 });
  sh(8, -9, 13.1, 107.3);
  const gz = zone(0, 106, 10, 10, 11.5);
  K.enemy({ x: -2, y: 11.5, z: 109, zone: gz }); K.enemy({ x: 2.5, y: 11.5, z: 109.5, zone: gz });
  K.trigger({ x: 0, z: 103, y: 11.5, r: 3, text: '✨ المذبح يبي ٣ كرات: وحدة على الجزيرة اليسار، وحدة على الجزيرة المتحركة يمين، ووحدة فوق العمود. شيلها (✋) وحطها هنا.' });
  // H — light bridge + final arena
  const bridgeM = new THREE.MeshStandardMaterial({ color: 0xc4b5fd, emissive: 0x8b5cf6, emissiveIntensity: 1.2, transparent: true, opacity: 0.75, roughness: 0.2 }); bridgeM.userData.own = true;
  const bridge = K.plat({ x: 0, y: 11.5, z: 115.5, w: 2.2, d: 9, h: 0.3, m: bridgeM, rock: false, hidden: true });
  altar.onFill = () => { bridge.active = true; bridge.mesh.visible = true; bridge.mesh.scale.z = 0.01; let k = 0; L.anim.push((dt) => { if (k < 1) { k = Math.min(1, k + dt / 1.2); bridge.mesh.scale.z = k; } }); L.say('الجسر الضوئي ظهر! 🌉 الحارس الأخير ينتظرك.'); L.sfx('gate'); L.shake(0.3); };
  K.plat({ x: 0, y: 11.5, z: 128, w: 18, d: 16, m: 'marble', tile: 3, rockDepth: 12 });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.5; K.monolith({ x: Math.cos(a) * 7.5, y: 11.5, z: 128 + Math.sin(a) * 6.5, h: 3 + (i % 2), color: 0xc084fc, rot: 0 }); }
  K.checkpoint(-6.5, 11.5, 121.5, 0);
  const fz = zone(0, 128, 18, 16, 11.5);
  K.enemy({ x: -3, y: 11.5, z: 129, zone: fz, group: 'final', type: 'brute' }); K.enemy({ x: 3, y: 11.5, z: 131, zone: fz, group: 'final', type: 'brute' });
  K.enemy({ x: 0, y: 11.5, z: 126, zone: fz, group: 'final' }); K.enemy({ x: -5, y: 11.5, z: 133, zone: fz, group: 'final' }); K.enemy({ x: 5, y: 11.5, z: 125, zone: fz, group: 'final' });
  K.trigger({ x: 0, z: 121.5, y: 11.5, r: 3.5, group: 'final', text: '⚡ المعركة الأخيرة! حارسين كبار — استخدم الضربة من فوق: اقفز واضغط سيف ⬇️' });
  sh(9, 7.5, 12.3, 134.5); sh(10, -7.8, 12.3, 134.5);
  const exit = K.portal({ x: 0, y: 11.5, z: 134, rot: Math.PI, to: 'hub', label: 'رجوع للساحة', color: 0xc084fc, active: false });
  L.onClear.final = () => { exit.setActive(true); L.say('أسطوري!! 🏆 الجزر السماوية تحررت. البوابة فتحت.'); L.sfx('win'); L.complete = true; };
  // scenery
  K.stars(); K.mountains({ color: 0x4a3f78, y: -55 }); K.clouds({ y: -22, n: 90, color: 0xb9a3ff, opacity: 0.7 }); K.floaters({ center: new V(0, 0, 70), r: 100, color: 0x5e5480, n: 18 });
  return cfg;
}

/* ===================== WORLD 3 ===================== */
export function w3(K, L, S) {
  const cfg = {
    id: 'w3', name: 'حصن الرمال الذهبية', sub: 'العالم الثالث', music: 'w3', killY: -12, motes: 0xffe2a8, shardTotal: 10, batch: true,
    sky: { elev: 30, azim: 230, turb: 7, ray: 1.2, mie: 0.005, mieG: 0.85 }, exposure: 0.48, env: 0.35, fog: [0xe6c08a, 0.0042], sun: [0xfff0d0, 3.4], hemi: [0xffe8c4, 0x7a5a3a, 0.8],
    spawn: { pos: new V(0, 0, 0), yaw: 0 },
  };
  const sh = (n, x, y, z) => K.shard('w3-' + n, x, y, z, S.shards.includes('w3-' + n));
  // A — oasis start + swing bars
  K.plat({ x: 0, y: 0, z: 4, w: 14, d: 12, h: 1.2, rockDepth: 9 });
  K.checkpoint(-4, 0, 0, 0).on = true;
  K.palm({ x: -5.5, y: 0, z: 8 }); K.palm({ x: 5.6, y: 0, z: 0.5, s: 1.15 }); K.brazier({ x: 5, y: 0, z: 8.5, light: true });
  K.banner({ x: -6, y: 4, z: -1.6, color: 0xb45309 });
  // 🧩 لغز المرايا: وجّه شعاع الشمس من الفتحة للبلّورة — كل مراية تدور لما تضغطها
  K.plat({ x: -12, y: 0, z: 4, w: 10, d: 12, h: 1.2, rockDepth: 7 });
  { const solved = !!(S.stars && S.stars.w3 && S.stars.w3[1]), Y = 1.35;
    const cage = K.cage({ x: -9.2, y: 0, z: 1.2, r: 1.0, h: 2.6 }); K.puzzleStar({ x: -9.2, y: 0, z: 1.2, id: 'w3-mirrors', got: solved });
    K.wall({ x: -16.4, y: 2.2, z: -1.1, w: 1.4, d: 0.8, h: 2.2 }); const sun = K.crystal({ x: -16.4, y: 0, z: -0.4, color: 0xfde047, s: 0.5, light: true });
    const tgt = new THREE.Mesh(new THREE.OctahedronGeometry(0.45), new THREE.MeshStandardMaterial({ color: 0x67e8f9, emissive: 0x0e7490, emissiveIntensity: 0.2, metalness: 0.3, roughness: 0.2 })); tgt.position.set(-16.6, Y, 8.6); tgt.userData.dyn = true; L.add(tgt);
    const ms = []; let done = solved;
    const beam = K.beam({ y: Y, src: [-16.4, 0.2], dir: [0, 1], mirrors: ms, target: [-16.6, 8.6] });
    const check = () => { const hit = beam.trace(); tgt.material.emissiveIntensity = hit ? 2.2 : 0.2;
      if (hit && !done) { done = true; cage.open(); L.shake(0.4); L.sfx('gate'); L.say('✨ الشعاع وصل للبلّورة! القفص نزل — خذ النجمة ⭐'); } };
    const use = (m) => { if (done) return; m.set(m.dir === '/' ? '\\' : '/'); L.sfx('click'); check(); };
    [[-16.4, 4, '\\'], [-12, 4, '\\'], [-12, 8.6, '/'], [-9, 4, '/']].forEach(([x, z, d]) => ms.push(K.mirror({ x, y: 0, z, dir: d, onUse: use })));
    if (solved) { ms[0].set('/', true); ms[1].set('/', true); ms[2].set('\\', true); cage.open(true); }
    check();
    K.trigger({ x: -11, z: 4, r: 3.5, text: '🧩 لغز المرايا: شعاع الشمس يطلع من الفتحة 🌞. دوّر ✋ المرايا عشان يوصل للبلّورة الزرقا — وبعدها القفص ينفتح!' }); }
  sh(10, 0, 0.8, -1.4);
  K.trigger({ x: 0, z: 0, r: 3, text: 'حصن الرمال 🏜️ — شايف الأعمدة الذهبية المعلّقة؟ اقفز عليها تتمسك وتتأرجح، واضغط قفز وأنت متأرجح عشان تنطلق للي بعده!' });
  K.bar({ x: 0, y: 3.3, z: 13.5, len: 4 }); K.bar({ x: 0, y: 3.5, z: 18.5, len: 4 }); K.bar({ x: 0, y: 3.3, z: 23.5, len: 4 });
  sh(1, 0, 2.6, 21);
  // B — courtyard: spikes + archers on towers
  K.plat({ x: 0, y: 0, z: 34, w: 12, d: 14, h: 1.2, rockDepth: 9 });
  K.checkpoint(4.5, 0, 28.6, 0);
  K.spikes({ x: 0, y: 0, z: 31.5, w: 12, d: 1.6, period: 2.4, phase: 0 }); K.spikes({ x: 0, y: 0, z: 35.5, w: 12, d: 1.6, period: 2.4, phase: 1.2 });
  K.plat({ x: -4.5, y: 1.6, z: 39.3, w: 2.4, d: 2.4, h: 1.6, rock: false }); K.plat({ x: 4.5, y: 1.6, z: 39.3, w: 2.4, d: 2.4, h: 1.6, rock: false });
  K.enemy({ x: -4.5, y: 1.6, z: 39.3, type: 'archer', zone: { x0: -5.2, x1: -3.8, z0: 38.6, z1: 40 } });
  K.enemy({ x: 4.5, y: 1.6, z: 39.3, type: 'archer', zone: { x0: 3.8, x1: 5.2, z0: 38.6, z1: 40 } });
  K.enemy({ x: 0, y: 0, z: 38.5, zone: { x0: -5, x1: 5, z0: 37.5, z1: 40.3 } });
  K.trigger({ x: 0, z: 29, r: 3, text: '🏹 رماة فوق الأبراج! كراتهم الضوئية تقدر تردّها عليهم بضربة سيف في الوقت الصح ⚔️ — وانتبه للأشواك لما تحمرّ الأرض!' });
  sh(2, -4.5, 2.4, 40.2);
  // C — blade bridge
  K.plat({ x: 0, y: 0, z: 51, w: 3.2, d: 20, h: 0.8, rockDepth: 3 });
  K.checkpoint(0, 0, 40.4, 0);
  [[45, 0], [50, 1.7], [55, 3.4]].forEach(([z, ph]) => { K.blade({ x: 0, y: 4.6, z, len: 3.8, amp: 1.05, speed: 2.1, phase: ph }); });
  K.trigger({ x: 0, z: 42.2, r: 1.8, text: '🪓 فؤوس متأرجحة! راقب الإيقاع وعدّي لما تبعد… وإذا انضربت، كمّل!' });
  sh(3, 0, 1.2, 52.5); sh(9, 1, 0.8, 60.4);
  // D — wall-run over the sand pit
  K.wall({ x: 2.3, y: 6, z: 66, w: 0.6, d: 12, h: 12, m: 'sand', run: true });
  K.trigger({ x: 0.8, z: 58.5, r: 2, text: '🧱 اركض لاصق بالجدار اليمين واقفز — نفس حركة المكتبة!' });
  sh(4, 1.4, 2.6, 66);
  // E — timed gate court
  K.plat({ x: 0, y: 0, z: 79, w: 14, d: 16, h: 1.2, rockDepth: 9 });
  K.checkpoint(-4, 0, 73, 0);
  K.plat({ x: 5, y: 3.8, z: 75, w: 3, d: 3, h: 3.8, rock: false, run: true, runFaces: ['-x', '-z'] });
  const gate = K.timedGate({ x: 0, y: 0, z: 86.6, w: 22, h: 6, d: 1, plate: { x: 5, y: 3.8, z: 75 }, time: 7 });
  K.column({ x: -11.4, y: 0, z: 86.6, h: 7, r: 0.6 }); K.column({ x: 11.4, y: 0, z: 86.6, h: 7, r: 0.6 });
  K.spikes({ x: 0, y: 0, z: 80.5, w: 14, d: 1.6, period: 2.0, phase: 0 }); K.spikes({ x: 0, y: 0, z: 84, w: 14, d: 1.6, period: 2.0, phase: 1.0 });
  K.trigger({ x: -2, z: 73.5, r: 3, text: '🟡 الزر الذهبي فوق الصخرة يفتح البوابة — بس ٧ ثواني بس! اطلع، دوس الزر، وانطلق بين الأشواك.' });
  sh(5, 5, 4.6, 76.2); sh(6, -6, 0.8, 85.5);
  // F — fortress roof arena
  K.plat({ x: 0, y: 0, z: 99, w: 22, d: 24, h: 1.4, m: 'gold', tile: 3, rockDepth: 12 });
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; K.column({ x: Math.cos(a) * 9.2, y: 0, z: 99 + Math.sin(a) * 10.4, h: 5.5, broken: i % 4 === 1 }); }
  K.palm({ x: -9.5, y: 0, z: 89 }); K.palm({ x: 9.5, y: 0, z: 89.5 }); K.brazier({ x: -4, y: 0, z: 108, light: true }); K.brazier({ x: 4, y: 0, z: 108 });
  const az = { x0: -10, x1: 10, z0: 88.5, z1: 109.5, y: 0 };
  K.enemy({ x: -3, y: 0, z: 99, zone: az, group: 'boss', type: 'brute' }); K.enemy({ x: 3, y: 0, z: 101, zone: az, group: 'boss', type: 'brute' });
  K.enemy({ x: -7, y: 0, z: 105, zone: az, group: 'boss', type: 'archer' }); K.enemy({ x: 7, y: 0, z: 105, zone: az, group: 'boss', type: 'archer' });
  K.enemy({ x: 0, y: 0, z: 95, zone: az, group: 'boss' }); K.enemy({ x: -4, y: 0, z: 93, zone: az, group: 'boss' });
  K.trigger({ x: 0, z: 90, r: 4, group: 'boss', text: '👑 حرّاس الحصن كلهم! ابدأ بالرماة، وتدحرج من ضربات الكبار.' });
  sh(7, 9.6, 0.8, 109.5); sh(8, -9.6, 0.8, 109.5);
  const exit = K.portal({ x: 0, y: 0, z: 108.5, rot: Math.PI, to: 'hub', label: 'رجوع للساحة', color: 0xffb020, active: false });
  L.onClear.boss = () => { exit.setActive(true); L.say('الحصن تحرر!! 👑🏆 أنت أسطورة الرمال. البوابة فتحت.'); L.sfx('win'); L.complete = true; };
  // scenery
  K.dunes({}); K.mountains({ color: 0xc9925a, y: -45, hmin: 50, hmax: 120 }); K.clouds({ y: 40, n: 30, color: 0xfff3e0, opacity: 0.5 });
  return cfg;
}

/* ===================== WORLD 4 — underwater ===================== */
export function w4(K, L, S) {
  const cfg = {
    id: 'w4', name: 'الأعماق الزرقاء', sub: 'العالم الرابع', music: 'w4', killY: -30, motes: 0xbff7ff, shardTotal: 10, batch: true,
    sky: { elev: 42, azim: 140, turb: 3, ray: 1, mie: 0.003, mieG: 0.8 }, exposure: 0.5, env: 0.4, fog: [0xa8e0f0, 0.004], sun: [0xfffaf0, 3.2], hemi: [0xd6f6ff, 0x3a6a6a, 0.9],
    spawn: { pos: new V(0, 0.5, 0), yaw: 0 },
  };
  const sh = (n, x, y, z) => K.shard('w4-' + n, x, y, z, S.shards.includes('w4-' + n));
  K.plat({ x: 0, y: 0.5, z: 2, w: 14, d: 10, h: 1.5, rockDepth: 6 });
  K.checkpoint(-4, 0.5, -1, 0).on = true;
  K.palm({ x: -5.5, y: 0.5, z: 4.5 }); K.palm({ x: 5.4, y: 0.5, z: -1.5, s: 1.1 });
  // 🧩 لغز الصناديق: ادفع ✋ الصندوقين على اللوحين المضيئين — الصندوق ينزلق خانة وحدة بعكس مكانك، وإذا علق ارجع بالرافعة
  K.plat({ x: -12, y: 0.5, z: 1.5, w: 10, d: 10, h: 1.5, rockDepth: 6 });
  { const Y = 0.5, solved = !!(S.stars && S.stars.w4 && S.stars.w4[1]), COL = [-15.5, -14, -12.5, -11, -9.5], ROW = [-2.5, -1, 0.5, 2, 3.5], START = [[1, 1], [3, 2]], PL = [[0, 3], [4, 3]];
    const cage = K.cage({ x: -12.5, y: Y, z: 5.4, r: 0.9, h: 2.4 }); K.puzzleStar({ x: -12.5, y: Y, z: 5.4, id: 'w4-crates', got: solved });
    const pm = PL.map(([c, r]) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.65, 0.08, 20), new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0284c7, emissiveIntensity: 0.8 })); m.position.set(COL[c], Y + 0.04, ROW[r]); m.userData.dyn = true; L.add(m); return m; });
    let done = solved; const crates = START.map(([c, r]) => { const b = K.wall({ x: COL[c], y: Y + 1.1, z: ROW[r], w: 1.1, d: 1.1, h: 1.1, m: 'wood' }); b.mesh.userData.dyn = true; return { b, c, r, u: null }; });
    const at = (c, r) => crates.find((k) => k.c === c && k.r === r);
    const place = (k, slide) => { const to = new V(COL[k.c], Y + 1.1, ROW[k.r]); if (slide) { k.b.slide = { from: k.b.center.clone(), to, dur: 0.3, k: 0, go: true }; if (!L.dyn.includes(k.b)) L.dyn.push(k.b); } k.u.pos.set(to.x, Y, to.z); };
    const check = () => { const on = PL.map(([c, r]) => !!at(c, r)); pm.forEach((m, i) => m.material.emissiveIntensity = on[i] ? 2.5 : 0.8);
      if (!done && on.every(Boolean)) { done = true; setTimeout(() => { cage.open(); L.shake(0.4); L.sfx('gate'); L.say('✨ الصندوقين على اللوحين! القفص نزل — خذ النجمة ⭐'); }, 350); } };
    crates.forEach((k) => { k.u = K.usable({ pos: new V(COL[k.c], Y, ROW[k.r]), r: 1.6, label: 'ادفع الصندوق 📦', use: () => {
      if (done) return; const P = L.player.pos, dx = k.u.pos.x - P.x, dz = k.u.pos.z - P.z; let dc = 0, dr = 0;
      if (Math.abs(dx) > Math.abs(dz)) dc = dx > 0 ? 1 : -1; else dr = dz > 0 ? 1 : -1;
      const nc = k.c + dc, nr = k.r + dr; if (nc < 0 || nc >= COL.length || nr < 0 || nr >= ROW.length || at(nc, nr)) { L.sfx('knock'); L.say('🚫 الصندوق ما يتحرك لهناك'); return; }
      k.c = nc; k.r = nr; place(k, true); L.sfx('knock'); check(); } }); });
    const lever = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.9, 0.15), new THREE.MeshStandardMaterial({ color: 0xef4444 })); lever.position.set(-16.3, Y + 0.45, 5.6); lever.rotation.z = 0.4; lever.userData.dyn = true; L.add(lever);
    K.usable({ pos: new V(-16.3, Y, 5.6), r: 1.3, label: 'رافعة الإعادة 🔄', use: () => { if (done) return; crates.forEach((k, i) => { [k.c, k.r] = START[i]; place(k, true); }); lever.rotation.z *= -1; L.say('🔄 الصناديق رجعت لمكانها'); check(); } });
    if (solved) { crates.forEach((k, i) => { [k.c, k.r] = PL[i]; const to = new V(COL[k.c], Y + 1.1, ROW[k.r]); k.b.delta.subVectors(to, k.b.center); k.b.center.copy(to); k.b.min.add(k.b.delta); k.b.max.add(k.b.delta); k.b.mesh.position.add(k.b.delta); k.u.pos.set(to.x, Y, to.z); }); cage.open(true); check(); }
    K.trigger({ x: -12, z: 1, y: Y, r: 3.5, text: '🧩 لغز الصناديق: وقف جنب الصندوق واضغط ✋ يندفع خانة لقدّام. ودّ الصندوقين فوق اللوحين الزرق. إذا علق صندوق بالزاوية، الرافعة الحمرا ترجعهم 🔄' }); }
  sh(10, 0, 1.3, -2.2);
  K.trigger({ x: 0, z: 1, y: 0.5, r: 3, text: '🌊 الأعماق الزرقاء! بالماء: قفز = تطلع، تدحرج 🌀 = تغطس. راقب شريط الهوا 🫧 — والفقاعات تعطيك هوا.' });
  K.water({ x0: -14, x1: 14, z0: 7, z1: 92, y0: -14, y1: 0 });
  K.plat({ x: 0, y: -14, z: 49.5, w: 28, d: 85, h: 2, rock: false });
  [-1, 1].forEach((sd) => K.wall({ x: sd * 14.5, y: 3, z: 49.5, w: 1, d: 85, h: 17, m: 'rock', ledge: false }));
  K.plat({ x: 5, y: 0.4, z: 15, w: 3, d: 3, h: 14.4, rock: false, m: 'rock' }); sh(1, 5, 1.2, 15);
  K.plat({ x: -5, y: 0.4, z: 23, w: 3, d: 3, h: 14.4, rock: false, m: 'rock' }); K.checkpoint(-5, 0.4, 23, 0);
  sh(2, -8, -12.5, 18);
  K.wall({ x: 0, y: 3, z: 30.5, w: 28, d: 1, h: 9, m: 'rock', ledge: false });
  K.bubble(0, -8.5, 28.5); K.bubble(2, -9, 32.8);
  K.trigger({ x: 0, z: 27, y: -1.3, r: 6, dy: 6, text: '🧱 الجدار يسكّر فوق — اغطس تحته (تدحرج 🌀 مطوّل) وعدّي من الأسفل!' });
  sh(3, 6, -11, 33);
  K.current({ x0: -14, x1: 14, z0: 40, z1: 54, fx: 4.5, fz: 0 });
  [[8, -3, 44, 2, 'y', 0], [10, -6, 49, 2, 'y', 1], [4, -2, 51, 3, 'x', 0.5], [-4, -6, 46, 2.5, 'y', 1.5], [0, -4, 52.5, 3, 'x', 2]].forEach(([x, y, z, amp, ax, phase]) => K.jelly({ x, y, z, amp, ax, phase, speed: 1.1 }));
  K.trigger({ x: 0, z: 38, y: -1.3, r: 8, dy: 6, text: '⚠️ تيار قوي يسحبك يمين لقناديل البحر — اسبح عكسه!' });
  sh(4, 9, -5, 47);
  K.plat({ x: 0, y: 2, z: 63, w: 28, d: 14, h: 3.5, m: 'rock', rock: false, ledge: false });
  K.bubble(0, -6, 62); K.bubble(-6, -7, 66);
  sh(5, 0, -5, 64); sh(6, -10, -4, 60);
  K.plat({ x: 6, y: 0.4, z: 75, w: 3, d: 3, h: 14.4, rock: false, m: 'rock' }); K.checkpoint(6, 0.4, 75, 0);
  sh(7, 8, -12, 79);
  for (let i = 0; i < 46; i++) K.kelp({ x: (Math.random() - 0.5) * 26, y: -13, z: 10 + Math.random() * 78, h: 3 + Math.random() * 6, color: i % 3 ? 0x2f9e44 : 0x15803d });
  for (let i = 0; i < 22; i++) K.coral({ x: (Math.random() - 0.5) * 24, y: -13, z: 10 + Math.random() * 78, color: [0xfb7185, 0xf59e0b, 0xa78bfa, 0x22d3ee][i % 4], s: 0.8 + Math.random() });
  K.fish({ x: -6, y: -8, z: 20, color: 0xfbbf24 }); K.fish({ x: 6, y: -5, z: 60, color: 0x38bdf8, n: 18 }); K.fish({ x: 0, y: -10, z: 78, color: 0xf472b6, r: 4 });
  K.crystal({ x: -9, y: -13, z: 40, color: 0x22d3ee, s: 1.4, light: true }); K.crystal({ x: 9, y: -13, z: 70, color: 0xa78bfa, s: 1.2, light: true });
  K.plat({ x: 0, y: 0.6, z: 86, w: 16, d: 10, h: 3, rock: false });
  K.palm({ x: -6, y: 0.6, z: 88 }); sh(8, 6, 1.4, 88);
  K.plat({ x: 0, y: 0.6, z: 100, w: 18, d: 16, h: 3, rockDepth: 8 });
  K.checkpoint(-6, 0.6, 93.5, 0);
  const rz = { x0: -8, x1: 8, z0: 93, z1: 107, y: 0.6 };
  K.enemy({ x: -3, y: 0.6, z: 99, zone: rz, group: 'reef' }); K.enemy({ x: 3, y: 0.6, z: 100, zone: rz, group: 'reef' }); K.enemy({ x: 0, y: 0.6, z: 103, zone: rz, group: 'reef', type: 'brute' });
  K.enemy({ x: -6, y: 0.6, z: 105, zone: rz, group: 'reef', type: 'archer' }); K.enemy({ x: 6, y: 0.6, z: 105, zone: rz, group: 'reef' });
  K.trigger({ x: 0, z: 95, y: 0.6, r: 4, group: 'reef', text: '🦀 حرّاس الشعاب! خلّصهم عشان تنفتح البوابة.' });
  sh(9, 8, 1.4, 106.5);
  const exit = K.portal({ x: 0, y: 0.6, z: 106, rot: Math.PI, to: 'hub', label: 'رجوع للساحة', color: 0x22d3ee, active: false });
  L.onClear.reef = () => { exit.setActive(true); L.say('الأعماق تحررت! 🌊🏆 البوابة فتحت.'); L.sfx('win'); L.complete = true; };
  K.mountains({ color: 0x6fa8a0, y: -40, hmin: 40, hmax: 100 }); K.clouds({ y: 50, n: 30, opacity: 0.6 });
  return cfg;
}

/* ===================== WORLD 5 — night castle (stealth) ===================== */
export function w5(K, L, S) {
  const cfg = {
    id: 'w5', name: 'قلعة الظلال الليلية', sub: 'العالم الخامس', music: 'w5', killY: -10, motes: 0x9fb4ff, shardTotal: 10, batch: true, stars: true,
    sky: { elev: -3, azim: 200, turb: 2, ray: 0.6, mie: 0.002, mieG: 0.8 }, exposure: 0.6, env: 0.5, fog: [0x0d1530, 0.011], sun: [0x9db4ff, 1.5], hemi: [0x4a5a8a, 0x0a0a14, 0.75],
    spawn: { pos: new V(0, 0, -5), yaw: 0 },
  };
  const sh = (n, x, y, z) => K.shard('w5-' + n, x, y, z, S.shards.includes('w5-' + n));
  const moon = new THREE.Mesh(new THREE.CircleGeometry(40, 48), new THREE.MeshBasicMaterial({ color: 0xf1f5ff, fog: false })); moon.position.set(-260, 260, 700); moon.lookAt(0, 0, 0); L.add(moon);
  K.stars();
  K.plat({ x: 0, y: 0, z: 2, w: 20, d: 22, h: 1.5, m: 'dark', rockDepth: 8 });
  K.checkpoint(-6, 0, -6, 0).on = true;
  K.tree({ x: -8, y: 0, z: -7, color: 0x6d28d9 }); K.tree({ x: 8, y: 0, z: -4, color: 0x4c1d95 });
  K.shadowZone({ x: -7.5, z: 5, w: 3, d: 6 });
  // 🧩 لغز التماثيل: ٤ حراس من حجر — لازم كلهم يطالعون القمر 🌙 (القمر بالسما قدّامك)
  K.plat({ x: -15, y: 0, z: 0, w: 10, d: 12, h: 1.5, m: 'dark', rockDepth: 6 });
  { const solved = !!(S.stars && S.stars.w5 && S.stars.w5[1]);
    const cage = K.cage({ x: -15, y: 0, z: 0, r: 1.0, h: 2.6 }); K.puzzleStar({ x: -15, y: 0, z: 0, id: 'w5-statues', got: solved });
    let done = solved; const sts = [];
    const turn = (t) => { if (done) return; t.turn(); L.sfx('knock');
      if (sts.every((x) => x.face === 0)) { done = true; sts.forEach((x) => x.eye.color.setHex(0xfde047)); setTimeout(() => { cage.open(); L.shake(0.4); L.sfx('gate'); L.say('✨ كل الحراس يطالعون القمر… عيونهم ضوت والقفص نزل — خذ النجمة ⭐'); }, 500); } };
    [[-18, -3, 2], [-12, -3, 1], [-18, 3.5, 3], [-12, 3.5, 2]].forEach(([x, z, f]) => sts.push(K.statue({ x, y: 0, z, face: solved ? 0 : f, onUse: turn })));
    if (solved) { cage.open(true); sts.forEach((x) => x.eye.color.setHex(0xfde047)); }
    K.note({ x: -13.5, y: 0, z: -5, title: 'نقش على الحجر', text: 'حرّاس القلعة ما ينامون… كل ليلة يقفون ووجيههم للقمر، يستنونه. إذا ضيّعوا اتجاهه، ضاعت النجمة.' });
    K.trigger({ x: -15, z: 0, r: 3.5, text: '🧩 لغز التماثيل: ٤ تماثيل تحرس نجمة. دوّرها ✋… بس لوين؟ اقرأ النقش 📄 وطالع السما 🌙' }); }
  sh(1, -8, 0.8, -8.6);
  K.trigger({ x: 0, z: -5, r: 3, text: '🌙 قلعة الظلال — الحرّاس يشوفون بضوء الكشاف. ابعد عن الضوء، اختبئ بالعشب، واضربهم من ورا = ضربة صامتة 🤫. وإذا ما انكشفت أبد = جايزة!' });
  K.wall({ x: 0, y: 5.5, z: 12, w: 20, d: 2, h: 5.5, m: 'dark', run: true, runFaces: ['-z'] });
  K.enemy({ x: -7, y: 5.5, z: 12, type: 'guard', path: [[-7, 12], [7, 12]], zone: { x0: -9.5, x1: 9.5, z0: 11.4, z1: 12.6 } });
  K.trigger({ x: 0, z: 8.5, r: 3, text: '⬆️ اطلع على السور المضيء وتمسّك بالحافة — وانتظر الحارس يعطيك ظهره!' });
  sh(2, 9.2, 6.3, 12);
  K.plat({ x: 0, y: 0, z: 27, w: 20, d: 28, h: 1.5, m: 'dark', rock: false });
  K.enemy({ x: -6, y: 0, z: 18, type: 'guard', path: [[-6, 18], [6, 18]], zone: { x0: -9, x1: 9, z0: 14, z1: 40 } });
  K.enemy({ x: 6, y: 0, z: 33, type: 'guard', path: [[6, 33], [6, 24], [-6, 24], [-6, 33]], zone: { x0: -9, x1: 9, z0: 14, z1: 40 } });
  K.shadowZone({ x: -8.5, z: 21, w: 2.5, d: 10 }); K.shadowZone({ x: 8.5, z: 30, w: 2.5, d: 12 });
  [[-2, 21], [2.5, 29], [-3, 35]].forEach(([x, z]) => K.plat({ x, y: 1.2, z, w: 1.6, d: 1.6, h: 1.2, m: 'wood', rock: false }));
  sh(3, 8.5, 0.8, 36); sh(4, -3, 2, 35);
  K.plat({ x: 3, y: 1.2, z: 37.5, w: 2, d: 2, h: 1.2, m: 'wood', rock: false }); K.plat({ x: 3, y: 2.4, z: 40, w: 2, d: 2, h: 2.4, m: 'wood', rock: false });
  K.brazier({ x: -9, y: 0, z: 15, color: 0x93c5fd, light: true }); K.brazier({ x: 9, y: 0, z: 39, color: 0x93c5fd });
  K.plat({ x: 0, y: 6, z: 45, w: 10, d: 8, h: 6, m: 'dark', rock: false });
  K.checkpoint(-4, 6, 42.5, 0);
  K.enemy({ x: -3, y: 6, z: 44, type: 'guard', path: [[-3, 44], [3, 44], [3, 47.5], [-3, 47.5]], zone: { x0: -4.5, x1: 4.5, z0: 41.5, z1: 48.5 } });
  sh(5, 4.4, 6.8, 48.4);
  K.bar({ x: 0, y: 8.8, z: 52.2, len: 4 }); K.bar({ x: 0, y: 9.0, z: 56.8, len: 4 }); sh(6, 0, 8.3, 54.5);
  K.plat({ x: 0, y: 6, z: 68.5, w: 12, d: 17, h: 3, m: 'dark', rockDepth: 6 });
  K.checkpoint(4.5, 6, 61.5, 0);
  K.enemy({ x: -4, y: 6, z: 63, type: 'guard', path: [[-4, 63], [4, 63]], zone: { x0: -5.5, x1: 5.5, z0: 60.5, z1: 71.5 } });
  K.enemy({ x: 4, y: 6, z: 70, type: 'guard', path: [[4, 70], [-4, 70]], zone: { x0: -5.5, x1: 5.5, z0: 60.5, z1: 71.5 } });
  K.shadowZone({ x: -4.8, z: 66.5, w: 2.2, d: 5, y: 6 });
  sh(7, -5.5, 6.8, 75.5);
  K.wall({ x: -1.8, y: 15.5, z: 74.5, w: 0.6, d: 5, h: 9.5, m: 'dark', run: true });
  K.wall({ x: 1.8, y: 15.5, z: 74.5, w: 0.6, d: 5, h: 9.5, m: 'dark', run: true });
  sh(8, 0, 11, 75);
  K.plat({ x: 0, y: 15.5, z: 86, w: 12, d: 18, h: 9.5, m: 'dark', rock: false });
  K.checkpoint(-4.5, 15.5, 79, 0);
  const relic = K.relic({ x: 0, y: 15.5, z: 89 });
  const ez = { x0: -5.5, x1: 5.5, z0: 78, z1: 94.5 };
  [[-4, 92], [4, 92], [0, 84]].forEach(([x, z]) => K.enemy({ x, y: 15.5, z, type: 'guard', alert: true, zone: ez, group: 'elite' }));
  K.enemy({ x: 0, y: 15.5, z: 93, type: 'brute', zone: ez, group: 'elite' });
  K.trigger({ x: 0, z: 89, y: 15.5, r: 1.4, group: 'elite', fn: () => { relic.visible = false; }, text: '📜 أخذت لفافة الظلال! انطلق الإنذار — حرّاس النخبة جايين! ⚔️' });
  sh(9, 5.5, 16.3, 94.5);
  const exit = K.portal({ x: 0, y: 15.5, z: 93.5, rot: Math.PI, to: 'hub', label: 'رجوع للساحة', color: 0xa78bfa, active: false });
  L.onClear.elite = () => { exit.setActive(true); L.say('القلعة تحررت! 🌙🏆 البوابة فتحت.'); L.sfx('win'); L.complete = true; };
  K.mountains({ color: 0x1e2440, y: -40 }); K.floaters({ center: new V(0, 0, 50), r: 110, color: 0x2a2f4a, n: 10 });
  return cfg;
}

/* ===================== WORLD 6 — volcano + boss ===================== */
export function w6(K, L, S) {
  const cfg = {
    id: 'w6', name: 'قلب البركان', sub: 'العالم السادس — الأخير', music: 'w6', killY: -1.7, motes: 0xff9a4a, shardTotal: 10,
    sky: { elev: 4, azim: 180, turb: 20, ray: 0.4, mie: 0.02, mieG: 0.95 }, exposure: 0.5, env: 0.3, fog: [0x3a140c, 0.011], sun: [0xff9a5a, 2.4], hemi: [0xff8a5a, 0x2a0a05, 0.75],
    spawn: { pos: new V(0, 0, 0), yaw: 0 },
  };
  const sh = (n, x, y, z) => K.shard('w6-' + n, x, y, z, S.shards.includes('w6-' + n));
  K.lava({ y: -2 });
  K.plat({ x: 0, y: 0, z: 2, w: 12, d: 10, h: 3, m: 'dark' });
  K.checkpoint(-4, 0, -1, 0).on = true; sh(1, 0, 0.8, -2.4);
  // 🧩 لغز الحمم السريعة: ٤ ألواح بالزوايا — دوس عليها كلها قبل ما يخلص الوقت (٧ ثواني) والينابيع بالنص تعطّلك
  K.plat({ x: -13.5, y: 0, z: 2, w: 15, d: 12, h: 3, m: 'dark' });
  { const solved = !!(S.stars && S.stars.w6 && S.stars.w6[1]), T = 7;
    const cage = K.cage({ x: -13.5, y: 0, z: 2, r: 1.0, h: 2.6 }); K.puzzleStar({ x: -13.5, y: 0, z: 2, id: 'w6-plates', got: solved });
    const pl = [[-19, -2.6], [-8, -2.6], [-19, 6.6], [-8, 6.6]].map(([x, z]) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.8, 0.1, 20), new THREE.MeshStandardMaterial({ color: 0x7c2d12, emissive: 0xf97316, emissiveIntensity: 0.2 })); m.position.set(x, 0.05, z); m.userData.dyn = true; L.add(m); return { m, x, z, on: false }; });
    K.geyser({ x: -13.5, y: 0, z: -2.6, period: 2.4, phase: 0 }); K.geyser({ x: -13.5, y: 0, z: 6.6, period: 2.4, phase: 1.2 });
    let done = solved, t = -1, lastSay = 0;
    const reset = () => { pl.forEach((p) => { p.on = false; p.m.material.emissiveIntensity = 0.2; }); t = -1; };
    L.anim.push((dt) => { if (done || !L.player) return; const P = L.player.pos;
      for (const p of pl) if (!p.on && Math.hypot(P.x - p.x, P.z - p.z) < 0.9 && Math.abs(P.y) < 0.6) { p.on = true; p.m.material.emissiveIntensity = 2.6; L.tone && L.tone(440 + pl.filter((q) => q.on).length * 110, 0.25); if (t < 0) { t = T; L.say('⏱️ يالله! ' + T + ' ثواني للألواح الباقية!'); } }
      if (pl.every((p) => p.on)) { done = true; cage.open(); L.shake(0.4); L.sfx('gate'); L.say('✨ أسرع من الحمم! القفص نزل — خذ النجمة ⭐'); return; }
      if (t >= 0) { t -= dt; if (t < 0) { reset(); L.shake(0.2); L.say('⌛ خلص الوقت… الألواح انطفت. فكّر بأقصر طريق وجرّب مرة ثانية 🏃'); } } });
    if (solved) { pl.forEach((p) => { p.on = true; p.m.material.emissiveIntensity = 2.6; }); cage.open(true); }
    K.trigger({ x: -12, z: 2, r: 3.5, text: '🧩 لغز الحمم السريعة: ٤ ألواح بالزوايا. أول ما تدوس واحد يبدأ العد — ٧ ثواني لكلهم! انتبه للينابيع بالنص 🔥' }); }
  K.trigger({ x: 0, z: 0, r: 3, text: '🌋 قلب البركان — الحمم = رجوع لآخر نقطة! الصخور السوداء تغرق لما توقف عليها، فلا توقف!' });
  [[0, 11], [2.5, 16.2], [-1.5, 21.4]].forEach(([x, z]) => K.plat({ x, y: 0, z, w: 3, d: 3, h: 1, m: 'dark', sink: { rate: 0.8, depth: 4 }, rockDepth: 1.5 }));
  sh(2, 2.5, 0.9, 16.2);
  K.plat({ x: 0, y: 0, z: 28, w: 10, d: 8, h: 3, m: 'dark' });
  K.checkpoint(-3.8, 0, 25, 0);
  K.geyser({ x: -2.5, y: 0, z: 27.2, period: 2.6, phase: 0 }); K.geyser({ x: 2.5, y: 0, z: 29.5, period: 2.6, phase: 0.9 }); K.geyser({ x: 0, y: 0, z: 31, period: 2.6, phase: 1.8 });
  K.trigger({ x: 0, z: 25.5, r: 3, text: '🔥 ينابيع نار! الفتحة تلمع قبل ما تنفجر — عدّي بعدها على طول.' });
  sh(3, 2.5, 1.2, 29.5);
  K.plat({ x: 0, y: 1.5, z: 35.5, w: 2.6, d: 2.6, h: 1, m: 'dark', move: { axis: 'y', amp: 1.5, speed: 1.1 }, rockDepth: 1.5 });
  K.plat({ x: 0, y: 3.6, z: 40, w: 2.6, d: 2.6, h: 1, m: 'dark', move: { axis: 'y', amp: 1.5, speed: 1.1, phase: Math.PI }, rockDepth: 1.5 });
  sh(4, 0, 3.8, 35.5);
  K.plat({ x: 0, y: 5, z: 48, w: 10, d: 8, h: 3, m: 'dark' });
  K.checkpoint(3.5, 5, 45, 0); sh(5, 4.4, 5.8, 51.4);
  K.wall({ x: -3.1, y: 10, z: 56.75, w: 0.6, d: 11.5, h: 12, m: 'dark', run: true });
  K.trigger({ x: -2, z: 50.5, y: 5, r: 2.2, text: '🧱 جري على الجدار فوق الحمم — لا تتأخر بالقفزة!' });
  sh(6, -2.2, 7, 57.5);
  K.plat({ x: 0, y: 5, z: 68, w: 10, d: 12, h: 3, m: 'dark' });
  K.checkpoint(3.5, 5, 63.5, 0);
  const pz = { x0: -4, x1: 4, z0: 63, z1: 73, y: 5 };
  K.enemy({ x: -2, y: 5, z: 68, zone: pz }); K.enemy({ x: 2, y: 5, z: 70, zone: pz }); K.enemy({ x: 0, y: 5, z: 72, zone: pz, type: 'archer' });
  sh(7, -4.4, 5.8, 73.4);
  [[-1.5, 76.2], [1.5, 79.7], [-1.5, 83.2]].forEach(([x, z]) => K.plat({ x, y: 5, z, w: 2.2, d: 2.2, h: 0.5, m: 'dark', crumble: true, rockDepth: 1.5 }));
  sh(8, 1.5, 5.8, 79.7);
  K.plat({ x: 0, y: 5, z: 99, w: 26, d: 26, h: 3, m: 'dark', rockDepth: 10 });
  K.checkpoint(-9, 5, 88.5, 0);
  [[-8, 95], [8, 95], [-8, 105], [8, 105]].forEach(([x, z], i) => K.geyser({ x, y: 5, z, period: 4.2, phase: i * 1.05 }));
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; K.crystal({ x: Math.cos(a) * 12, y: 5, z: 99 + Math.sin(a) * 12, color: 0xff4500, s: 1.1, light: i % 3 === 0 }); }
  K.enemy({ x: 0, y: 5, z: 104, type: 'boss', zone: { x0: -11, x1: 11, z0: 88, z1: 110 }, group: 'boss' });
  K.trigger({ x: 0, z: 89, y: 5, r: 4, group: 'boss', text: '🌋 عملاق الحمم!! ٣ مراحل: ابعد لما يرفع يدينه، ردّ كرات ناره بالسيف، واستخدم الدوّامة ✴️ لو عندك!' });
  sh(9, 12, 5.8, 111); sh(10, -12, 5.8, 111);
  const exit = K.portal({ x: 0, y: 5, z: 109.5, rot: Math.PI, to: 'hub', label: 'رجوع للساحة', color: 0xff7a1a, active: false });
  L.onClear.boss = () => { exit.setActive(true); L.say('هزمت عملاق الحمم!!! 🌋🏆 أنت بطل العوالم الستة. البوابة فتحت.'); L.sfx('win'); L.complete = true; L.shake(0.6); };
  K.mountains({ color: 0x2a0f08, y: -30, hmin: 80, hmax: 220 });
  return cfg;
}

/* ===================== WORLD 7 — the storm ship (big multi-deck stealth level) =====================
   Route: stern deck → stairs down → ENGINE ROOM (sabotage 3 panels) → CARGO HOLD (office: command card)
          → stairs up → ACCOMMODATION BLOCK (3 floors, captain's cabin: bridge card) → roof → BRIDGE (compass)
          → BOW helideck (extraction). Coordinates: deck top y=0, lower deck floor y=-6, ship x∈[-15,15], z∈[0,240]. */
export function w7(K, L, S) {
  const cfg = {
    id: 'w7', name: 'سفينة العاصفة', sub: 'عالم التسلّل', music: 'w7', killY: -14, motes: 0x9fb8c9, shardTotal: 15, ship: true, storm: true, batchCell: 80,
    sky: { elev: 2, azim: 200, turb: 20, ray: 0.3, mie: 0.02, mieG: 0.9 }, exposure: 0.62, env: 0.45, fog: [0x0b1218, 0.014], sun: [0x9fb8d0, 1.3], hemi: [0x7d8fa3, 0x2a2f36, 1.55],
    spawn: { pos: new V(-8, 0, 4), yaw: 0 },
  };
  const sh = (n, x, y, z) => K.shard('w7-' + n, x, y, z, S.shards.includes('w7-' + n));
  const G = (x, y, z, path, zone, extra = {}) => K.enemy({ x, y, z, type: 'guard', path, zone, ...extra });
  const DECK = { x0: -14, x1: 14, z0: 1, z1: 479 }, ENG = { x0: -14, x1: 14, z0: 3, z1: 49 }, HOLD = { x0: -14, x1: 14, z0: 51, z1: 117 };
  K.ocean({ y: -3, cz: 120, hole: [-15.6, 15.6, -0.6, 480.6] }); K.rain(); // البحر ما يدخل جسم السفينة
  // حافة السطح المكشوف: من هنا ترمي الحراس في البحر (السطح الرئيسي y≈0 فقط)
  L.seaEdge = (p) => { if (p.y < -0.6 || p.y > 1.6) return null; if (p.x > 13.6) return new V(1, 0, 0); if (p.x < -13.6) return new V(-1, 0, 0); if (p.z < 2.4) return new V(0, 0, -1); return null; };
  /* ---------- hull ---------- */
  // الهيكل: قاع تحت أرضية السرداب + كسوة حمراء من برّا الجدران (قبل: صندوق كان سقفه يقطع السرداب على ارتفاع ٣م ويغطي الكاميرا)
  /* 🚢 70: الهيكل المنحوت الحقيقي صار في ship3.js (قبل: صناديق + مخروط) */
  [-1, 1].forEach((sd) => { K.wall({ x: sd * 15.25, y: 1.2, z: 240, w: 0.5, d: 480, h: 7.7, m: 'metal', ledge: false }).hull = true; }); // hull = تقدر تتعلّق من برّا
  K.wall({ x: 0, y: 1.2, z: -0.25, w: 31, d: 0.5, h: 7.7, m: 'metal', ledge: false }); K.wall({ x: 0, y: 0, z: 480.25, w: 31, d: 0.5, h: 6.5, m: 'metal', ledge: false }); /* فوق السطح: جدار المقدّمة ببابه (ship3) */
  K.slab({ x0: -15, x1: 15, z0: 0, z1: 118, y: -6, h: 0.5 }); // lower deck floor
  // main deck with two stairwell holes (H1 stern: x 9.2..12.8, z 21.6..30 ; H2 cargo: x -12.8..-9.2, z 100..108.4)
  const deck = (x0, x1, z0, z1, h = 0.5) => K.slab({ x0, x1, z0, z1, y: 0, h, m: 'deck' });
  deck(-15, 15, 0, 21.6); deck(-15, 9.2, 21.6, 30); deck(12.8, 15, 21.6, 30); deck(-15, 15, 30, 100); deck(-15, -12.8, 100, 108.4); deck(-9.2, 15, 100, 108.4); deck(-15, 15, 108.4, 118);
  /* ⛓️ 54: تحت السطح z 118→244 صار طابق السجن (قبل: كتلة مصمتة) — فتحة درج ورا مبنى الطاقم x −7.6..−4 */
  deck(-15, 15, 118, 159.6); deck(-15, -7.6, 159.6, 168); deck(-4, 15, 159.6, 168); deck(-15, 15, 168, 244);
  K.railing({ x0: 9.2, x1: 9.2, z0: 21.6, z1: 30 }); K.railing({ x0: 9.2, x1: 12.8, z0: 30, z1: 30 }); K.railing({ x0: 12.8, x1: 12.8, z0: 21.6, z1: 30 });
  K.railing({ x0: -9.2, x1: -9.2, z0: 100, z1: 108.4 }); K.railing({ x0: -12.8, x1: -9.2, z0: 100, z1: 100 }); K.railing({ x0: -12.8, x1: -12.8, z0: 100, z1: 108.4 });
  K.stairs({ x: 11, z: 30, w: 3.6, y0: -6, y1: 0, dir: '-z' });
  K.stairs({ x: -11, z: 100, w: 3.6, y0: -6, y1: 0, dir: '+z' });
  /* ---------- A: stern deck ---------- */
  K.checkpoint(-8, 0, 2.5, 0).on = true;
  K.trigger({ x: -8, z: 4, r: 3, text: '🌧️ سفينة العاصفة — مهمة طويلة: ١) عطّل المحركات تحت ٢) خذ بطاقة القيادة من مكتب المخزن ٣) اطلع لغرفة القبطان ثم الجسر وخذ «بوصلة الظل» ٤) اهرب من مهبط المقدمة. الدرج النازل يمين وراك ↘️' });
  K.trigger({ x: 6, z: 14, r: 3, text: '📻 الجنود يطلبون دعم بالراديو إذا شافوك — نوّمهم قبل يكمّلون. 🔫 R / زر تصويب. نوّم بالراس، اسحب (✋) وخبّ بالخزانة 🗄️ وتسكّر عليهم.' });
  [[-4, 6], [4, 8]].forEach(([x, z]) => { K.plat({ x, y: 1.2, z, w: 1.6, d: 1.6, h: 1.2, rock: false, m: 'dark' }); const dr = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 1.7, 16), new THREE.MeshStandardMaterial({ color: 0x8a6d1e, metalness: 0.6, roughness: 0.4 })); dr.material.userData.own = true; dr.rotation.z = Math.PI / 2; dr.position.set(x, 0.9, z); L.add(dr); });
  K.crates({ x: -12, z: 12, n: 4 }); K.crates({ x: 2, z: 16, n: 3 });
  [-1, 1].forEach((sd) => { const b = new THREE.Mesh(new THREE.CapsuleGeometry(1.1, 5, 4, 12), new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.6 })); b.material.userData.own = true; b.rotation.x = Math.PI / 2; b.position.set(sd * 13.4, 3.2, 12); L.add(b); });
  K.locker({ x: -14.3, z: 18, rot: Math.PI / 2 }); K.locker({ x: 14.3, z: 6, rot: -Math.PI / 2 });
  G(5, 0, 4, [[5, 4], [5, 17], [-2, 17], [-2, 9]], DECK); G(-10, 0, 25, [[-10, 25], [-10, 14], [-3, 14]], DECK);
  K.ammo('a1', -13, 0.5, 9, 'pistol'); sh(1, 13.5, 0.8, 1.5); sh(2, -12, 3.2, 12.6);
  /* ---------- B: container deck ---------- */
  const lanes = [-10.5, -5.5, 0, 5.5, 10.5];
  [[0, 36, 1], [1, 36, 2], [3, 36, 1], [4, 36, 3], [0, 46, 2], [2, 44, 1], [3, 47, 2], [1, 56, 1], [2, 58, 3], [4, 55, 1], [0, 64, 3], [3, 66, 1], [1, 72, 2], [4, 74, 2], [0, 82, 1], [2, 80, 1], [3, 86, 3], [1, 90, 1], [4, 92, 1], [2, 94, 2]].forEach(([li, z, st]) => K.container({ x: lanes[li], z, stack: st }));
  K.crates({ x: -3.2, z: 33, n: 2 }); K.crates({ x: 8, z: 61, n: 2 }); K.crates({ x: -8, z: 79, n: 2 }); K.crates({ x: 13, z: 88, n: 2 });
  K.checkpoint(-13, 0, 32, 0);
  K.searchlight({ x: 0, y: 13, z: 62, from: -0.9, to: 0.9, speed: 0.4, range: 26, tilt: 0.42 });
  const crane = new THREE.Mesh(new THREE.BoxGeometry(1.2, 13, 1.2), new THREE.MeshStandardMaterial({ color: 0xca8a04, roughness: 0.5, metalness: 0.5 })); crane.material.userData.own = true; crane.position.set(0, 6.5, 62); L.add(crane);
  K.plat({ x: 0, y: 13, z: 62, w: 1.2, d: 1.2, h: 13, rock: false, hidden: true }).active = true;
  G(-8, 0, 40, [[-8, 40], [-8, 95]], DECK); G(8, 0, 95, [[8, 95], [8, 40]], DECK); G(-3, 0, 52, [[-3, 52], [3, 52], [3, 70], [-3, 70]], DECK); G(13, 0, 50, [[13, 50], [13, 98]], DECK); G(-13, 0, 70, [[-13, 70], [-13, 96]], DECK);
  K.locker({ x: -14.3, z: 44, rot: Math.PI / 2 }); K.locker({ x: 14.3, z: 66, rot: -Math.PI / 2 }); K.locker({ x: -14.3, z: 88, rot: Math.PI / 2 });
  K.ammo('s1', 5.5, 8.4, 58, 'sniper'); K.ammo('a2', 13.5, 0.5, 76, 'pistol'); sh(3, 10.5, 8.4, 86); sh(4, -10.5, 8.4, 64); sh(5, 0, 0.8, 99);
  /* ---------- C: engine room (lower deck, stern) ---------- */
  K.wallLine({ axis: 'x', at: 50, from: -15, to: 15, y: -6, h: 5.5, doors: [{ c: 0, lock: 'تعطيل المحركات' }] });
  K.checkpoint(11, -6, 32.5, Math.PI);
  K.trigger({ x: 11, z: 32, y: -6, r: 3, text: '⚙️ غرفة المحركات — عطّل ٣ لوحات التحكم (✋ جنبها). البخار الحار يحرق، والممرات العلوية تطلّ على كل شي.' });
  K.machine({ x: -7, y: -6, z: 14, w: 5, d: 9 }); K.machine({ x: 3, y: -6, z: 14, w: 5, d: 9, color: 0x44403c }); K.machine({ x: -7, y: -6, z: 36, w: 5, d: 9, color: 0x1e3a5f }); K.machine({ x: 3, y: -6, z: 38, w: 4, d: 6 });
  K.slab({ x0: -14.5, x1: -11, z0: 4, z1: 40.9, y: -2.6, h: 0.25 }); K.stairs({ x: -12.75, z: 46, w: 3, y0: -6, y1: -2.6, dir: '-z' });
  K.steam({ x: -1.8, y: -6, z: 22 }); K.steam({ x: 6.8, y: -6, z: 26, phase: 1.1 }); K.steam({ x: -1.8, y: -6, z: 31, phase: 2 });
  K.panel({ x: -7, y: -6, z: 8.2, rot: Math.PI, group: 'engine', label: 'لوحة المولّد ١' });
  K.panel({ x: 12.6, y: -6, z: 14, rot: -Math.PI / 2, group: 'engine', label: 'لوحة الضغط ٢' });
  K.panel({ x: -12.75, y: -2.6, z: 10, rot: Math.PI / 2, group: 'engine', label: 'لوحة الوقود ٣ (فوق الممر)' });
  L.onPanels = { engine: () => { L.keys['تعطيل المحركات'] = true; L.say('⚙️ المحركات تعطّلت! 🔓 باب المخزن انفتح (قدّام). '); L.sfx('gate'); L.shake(0.35); } };
  for (let z = 6; z < 48; z += 8) { K.lamp({ x: -4, y: -0.9, z, light: z === 22 || z === 38 }); K.lamp({ x: 6, y: -0.9, z: z + 4, light: z === 6 }); }
  G(-1.5, -6, 8, [[-1.5, 8], [-1.5, 44], [9, 44], [9, 8]], ENG); G(9, -6, 26, [[9, 26], [-1, 26]], ENG); G(-10, -6, 30, [[-10, 30], [-10, 6]], ENG); G(-12.75, -2.6, 40, [[-12.75, 40], [-12.75, 6]], { x0: -14.4, x1: -11.1, z0: 4.5, z1: 40.5 }); G(6, -6, 46, [[6, 46], [-4, 46]], ENG);
  K.locker({ x: 14.3, z: 40, y: -6, rot: -Math.PI / 2 }); K.locker({ x: -9.5, z: 4.6, y: -6, rot: 0 }); K.locker({ x: 9.5, z: 4.6, y: -6, rot: 0 });
  K.ammo('a3', 13, -5.5, 44, 'pistol'); sh(6, -13, -1.8, 44);
  /* ---------- D: cargo hold (lower deck) ---------- */
  K.checkpoint(-2.5, -6, 52.5, 0);
  K.trigger({ x: 0, z: 53, y: -6, r: 3, text: '📦 مخزن الشحن الضخم — مكتب المشرف في آخره (يمين) وفيه «بطاقة القيادة». الدرج الطالع للسطح يسار آخر المخزن.' });
  [[-9, 60, 2], [-3, 64, 1], [4, 58, 2], [10, 66, 1], [-10, 76, 1], [-2, 80, 2], [5, 74, 1], [10, 84, 2], [-6, 92, 1], [2, 94, 2], [9, 98, 1]].forEach(([x, z, st]) => K.container({ x, y: -6, z, stack: st }));
  K.crates({ x: -12.5, z: 68, y: -6, n: 4 }); K.crates({ x: 0.5, z: 70, y: -6, n: 3 }); K.crates({ x: 12.5, z: 92, y: -6, n: 2 });
  for (let z = 56; z < 116; z += 9) { K.lamp({ x: -6, y: -0.9, z, light: z === 65 || z === 101 }); K.lamp({ x: 6, y: -0.9, z: z + 4, light: z === 83 }); }
  K.wallLine({ axis: 'z', at: 4.5, from: 108, to: 118, y: -6, h: 5.5, doors: [{ c: 111 }] }); K.wallLine({ axis: 'x', at: 108, from: 4.5, to: 15, y: -6, h: 5.5 });
  K.keycard({ x: 11, y: -6, z: 115, name: 'بطاقة القيادة' }); K.lamp({ x: 9.5, y: -0.9, z: 113, color: 0xa7f3d0 }); sh(7, 13.5, -5.2, 109.5);
  K.plat({ x: 8, y: -5, z: 116.5, w: 3, d: 1.2, h: 1, rock: false, m: 'wood' });
  G(-6, -6, 56, [[-6, 56], [-6, 100]], HOLD); G(7, -6, 100, [[7, 100], [7, 56]], HOLD); G(0, -6, 86, [[0, 86], [-12, 86], [-12, 70]], HOLD); G(13, -6, 60, [[13, 60], [13, 104]], HOLD);
  G(8, -6, 112, [[8, 112], [13, 112], [13, 116]], { x0: 5, x1: 14, z0: 108.6, z1: 117 });
  K.locker({ x: -14.3, z: 82, y: -6, rot: Math.PI / 2 }); K.locker({ x: 14.3, z: 78, y: -6, rot: -Math.PI / 2 }); K.locker({ x: 5.3, z: 116.5, y: -6, rot: Math.PI / 2 });
  K.ammo('s2', -10, -2.2, 76.5, 'sniper'); K.ammo('a4', -13.5, -5.5, 104, 'pistol');
  /* ---------- E: accommodation block (3 floors + roof bridge) ---------- */
  const BX0 = -12, BX1 = 12, BZ0 = 120, BZ1 = 150;
  K.wall({ x: 13.5, y: 3.5, z: 120, w: 3, d: 0.4, h: 3.5, m: 'metal', ledge: false }); K.wall({ x: -13.5, y: 3.5, z: 120, w: 3, d: 0.4, h: 3.5, m: 'metal', ledge: false });
  K.checkpoint(0, 0, 112, 0);
  K.trigger({ x: -11, z: 110, r: 3, text: '🏢 مبنى الطاقم: ٣ أدوار. الباب الأمامي يحتاج «بطاقة القيادة». الدرج للأدوار العليا من الخلف — وغرفة القبطان بالدور الثالث.' });
  for (let f = 0; f < 3; f++) {
    const y = f * 4, h = 3.6;
    if (f > 0) K.slab({ x0: BX0, x1: BX1, z0: BZ0, z1: BZ1, y, h: 0.4 });
    K.wallLine({ axis: 'x', at: BZ0, from: BX0, to: BX1, y, h, doors: f === 0 ? [{ c: 0, lock: 'بطاقة القيادة' }] : [] });
    K.wallLine({ axis: 'x', at: BZ1, from: BX0, to: BX1, y, h, doors: f === 0 ? [{ c: 0 }] : f === 1 ? [{ c: -2.5 }] : [{ c: 6.5 }] });
    K.wallLine({ axis: 'z', at: BX0, from: BZ0, to: BZ1, y, h }); K.wallLine({ axis: 'z', at: BX1, from: BZ0, to: BZ1, y, h });
    K.wallLine({ axis: 'z', at: -1.6, from: BZ0, to: BZ1, y, h, t: 0.2, doors: [{ c: 125 }, { c: 135 }, { c: 145 }] });
    K.wallLine({ axis: 'z', at: 1.6, from: BZ0, to: BZ1, y, h, t: 0.2, doors: [{ c: 125 }, { c: 135 }, { c: 145 }] });
    for (const zz of [130, 140]) { K.wallLine({ axis: 'x', at: zz, from: BX0, to: -1.6, y, h, t: 0.2 }); K.wallLine({ axis: 'x', at: zz, from: 1.6, to: BX1, y, h, t: 0.2 }); }
    for (let z = 123; z < 150; z += 6) K.lamp({ x: 0, y: y + 3.35, z, light: z === 135 && f !== 1 });
    [[-7, 125], [7, 135], [-7, 145], [7, 125]].forEach(([x, z], i) => { if ((i + f) % 2) { K.plat({ x: x + (x < 0 ? -2.5 : 2.5), y: y + 0.7, z: z - 2.6, w: 2, d: 1, h: 0.7, m: 'wood', rock: false }); K.lamp({ x, y: y + 3.35, z, color: 0xfde68a }); } });
  }
  K.slab({ x0: BX0, x1: BX1, z0: BZ0, z1: BZ1, y: 12, h: 0.4, m: 'deck' });
  K.locker({ x: -11.3, z: 133, rot: Math.PI / 2 }); K.locker({ x: 11.3, z: 143, y: 4, rot: -Math.PI / 2 }); K.locker({ x: -11.3, z: 136, y: 8, rot: Math.PI / 2 }); K.locker({ x: 11.3, z: 127, y: 4, rot: -Math.PI / 2 });
  const corr = (y) => ({ x0: -1.4, x1: 1.4, z0: 120.5, z1: 149.5, y });
  G(0, 0, 122, [[0, 122], [0, 148]], corr(0)); G(-6, 0, 145, [[-6, 145], [-6, 143]], { x0: -11.5, x1: -2, z0: 140.5, z1: 149.5 });
  G(0, 4, 148, [[0, 148], [0, 122]], corr(4)); G(6, 4, 125, [[6, 125], [9, 125]], { x0: 2, x1: 11.5, z0: 120.5, z1: 129.5 });
  G(0, 8, 130, [[0, 122], [0, 148]], corr(8)); G(-6, 8, 127, [[-9, 124], [-4, 128]], { x0: -11.5, x1: -2, z0: 120.5, z1: 129.5 });
  K.keycard({ x: -10, y: 8, z: 122, name: 'بطاقة الجسر' }); sh(8, -10.5, 8.8, 128.5); K.ammo('a5', 10, 4.5, 146, 'pistol');
  // 🧩 لغز ساعة القبطان: الساعة بغرفة القبطان واقفة على ٣:١٧ (نفس لغز «الجانب الآخر») — والخزنة تحت بالدور الأول تفتح بهالوقت
  { const solved = !!(S.stars && S.stars.w7 && S.stars.w7[1]);
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.translate(128, 128);
    g.fillStyle = '#f5ecd7'; g.beginPath(); g.arc(0, 0, 120, 0, 7); g.fill(); g.lineWidth = 10; g.strokeStyle = '#7c5a2e'; g.stroke();
    g.fillStyle = '#2b2116'; g.font = 'bold 34px serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 1; i <= 12; i++) { const a = i / 12 * Math.PI * 2 - Math.PI / 2; g.fillText(String(i), Math.cos(a) * 92, Math.sin(a) * 92); }
    for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2; g.fillRect(Math.cos(a) * 110 - 1.5, Math.sin(a) * 110 - 1.5, 3, 3); }
    const hand = (ang, len, w, col) => { g.save(); g.rotate(ang); g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 12); g.lineTo(0, -len); g.stroke(); g.restore(); };
    hand((3 + 17 / 60) / 12 * Math.PI * 2, 55, 9, '#1f1a14'); hand(17 / 60 * Math.PI * 2, 88, 5, '#1f1a14');
    g.fillStyle = '#b91c1c'; g.beginPath(); g.arc(0, 0, 7, 0, 7); g.fill();
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const clock = new THREE.Mesh(new THREE.CircleGeometry(0.55, 32), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 })); clock.material.userData.own = true;
    clock.position.set(-11.35, 10.2, 126); clock.rotation.y = Math.PI / 2; L.add(clock);
    K.note({ x: -4.5, y: 8, z: 127.5, title: 'دفتر القبطان', text: 'كل شي وقف بنفس اللحظة… حتى ساعتي اللي فوق المكتب. خبّيت أغلى شي بخزنة الدور الأول، ورقمها هو الوقت اللي وقف فيه كل شي: الساعة بعدين الدقايق (٤ أرقام).' });
    const cage = K.cage({ x: -6, y: 4, z: 147, r: 0.9, h: 2.4 }); K.puzzleStar({ x: -6, y: 4, z: 147, id: 'w7-clock', got: solved });
    const box = K.wall({ x: -10.6, y: 5.2, z: 147, w: 0.9, d: 1.2, h: 1.2, m: 'metal' });
    const kp = K.keypad({ x: -10.0, y: 4, z: 147, rot: Math.PI / 2, code: '0317', label: 'خزنة القبطان', onOpen: () => { cage.open(); L.shake(0.3); L.sfx('gate'); L.say('✨ ٠٣:١٧… الخزنة انفتحت والقفص نزل — خذ النجمة ⭐ (ليش هالوقت بالذات؟ 🤔)'); } });
    if (solved) { kp.open = true; cage.open(true); }
    K.trigger({ x: -6, z: 145, y: 4, r: 2.5, text: '🧩 خزنة القبطان 🔢 — رقمها مكتوب بمكان ثاني بالمبنى… فتّش غرفة القبطان فوق 🕰️' }); }
  K.trigger({ x: -7, z: 125, y: 8, r: 2.5, text: '🧑‍✈️ غرفة القبطان! «بطاقة الجسر» على المكتب — بعدها اطلع للسطح من الدرج الخلفي.' });
  // exterior stairs at the back of the block
  K.stairs({ x: -10, z: 152, w: 2.4, y0: 0, y1: 4, dir: '+x' }); K.slab({ x0: -4.12, x1: -1, z0: 150.8, z1: 153.2, y: 4, h: 0.3 });
  K.stairs({ x: -1, z: 152, w: 2.4, y0: 4, y1: 8, dir: '+x' }); K.slab({ x0: 4.88, x1: 10.5, z0: 150.8, z1: 153.2, y: 8, h: 0.3 }); K.slab({ x0: 8.5, x1: 10.5, z0: 153.2, z1: 155.8, y: 8, h: 0.3 });
  K.stairs({ x: 8.5, z: 154.6, w: 2.4, y0: 8, y1: 12, dir: '-x' }); K.slab({ x0: -1, x1: 2.62, z0: 150, z1: 155.8, y: 12, h: 0.3 });
  K.slab({ x0: -3.4, x1: -1.6, z0: 150, z1: 150.8, y: 4, h: 0.3 }); K.slab({ x0: 5.6, x1: 7.4, z0: 150, z1: 150.8, y: 8, h: 0.3 });
  K.checkpoint(-9, 0, 155, 0);
  // roof + bridge house
  K.wallLine({ axis: 'x', at: 124, from: -8, to: 8, y: 12, h: 3.4 }); K.wallLine({ axis: 'x', at: 136, from: -8, to: 8, y: 12, h: 3.4, doors: [{ c: 0, lock: 'بطاقة الجسر' }] });
  K.wallLine({ axis: 'z', at: -8, from: 124, to: 136, y: 12, h: 3.4 }); K.wallLine({ axis: 'z', at: 8, from: 124, to: 136, y: 12, h: 3.4 });
  K.slab({ x0: -8.2, x1: 8.2, z0: 123.8, z1: 136.2, y: 15.8, h: 0.4 });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(14, 1.4), new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x0e7490, emissiveIntensity: 0.6, transparent: true, opacity: 0.5 })); glass.material.userData.own = true; glass.position.set(0, 14.3, 123.7); glass.rotation.y = Math.PI; L.add(glass);
  [[-5, 127], [0, 127], [5, 127]].forEach(([x, z]) => K.plat({ x, y: 13.1, z, w: 2.4, d: 0.8, h: 1.1, m: 'metal', rock: false }));
  K.lamp({ x: 0, y: 15.4, z: 130, color: 0x7dd3fc });
  K.searchlight({ x: 10, y: 12, z: 148, from: Math.PI - 0.2, to: Math.PI + 1.0, speed: 0.5, range: 18, tilt: 0.5 });
  G(-9, 12, 140, [[-9, 140], [9, 140], [9, 148]], { x0: -11.5, x1: 11.5, z0: 136.5, z1: 149.5 });
  K.checkpoint(4, 12, 146, Math.PI);
  const relic = K.relic({ x: 0, y: 12, z: 131, color: 0x38bdf8 });
  const exit = K.portal({ x: 0, y: 0, z: 470, rot: Math.PI, to: 'hub', label: 'مهبط الهروب', color: 0x38bdf8, active: false });
  L.exitPortal = exit; cfg.captain = { x: 0, y: 0, z: 462, trigZ: 438, zone: { x0: -13, x1: 13, z0: 442, z1: 476 } };
  K.trigger({ x: 0, z: 131, y: 12, r: 1.3, group: 'bow', fn: () => { relic.visible = false; L.relicTaken = true; L.sfx('win'); }, text: '🧭 «بوصلة الظل» معك! المروحية تنتظرك في «المهبط الأخير» آخر السفينة 🚁 — بس الطريق طويل: خزانات النفط، المختبر، والرافعة… والقائد «عاصفة» ينتظرك هناك ⚓' });
  sh(9, 6.5, 12.8, 125);
  /* ---------- F: bow + helideck ---------- */
  [[-9, 175, 1], [8, 182, 2], [-4, 195, 1], [10, 200, 1], [-11, 206, 2]].forEach(([x, z, st]) => K.container({ x, z, stack: st }));
  K.crates({ x: 2, z: 186, n: 3 }); K.crates({ x: -7, z: 214, n: 2 });
  const pad = new THREE.Mesh(new THREE.CircleGeometry(8, 40), new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.7 })); pad.material.userData.own = true; pad.rotation.x = -Math.PI / 2; pad.position.set(0, 0.02, 226); L.add(pad);
  const ring = new THREE.Mesh(new THREE.RingGeometry(6.6, 7.2, 40), new THREE.MeshBasicMaterial({ color: 0xfacc15 })); ring.rotation.x = -Math.PI / 2; ring.position.set(0, 0.04, 226); L.add(ring);
  K.searchlight({ x: -13, y: 6, z: 192, from: 0.3, to: 1.8, speed: 0.55, range: 22, tilt: 0.38 });
  K.wall({ x: -13, y: 6, z: 192, w: 1, d: 1, h: 6, m: 'metal', ledge: false });
  G(-2, 0, 170, [[-2, 170], [-2, 210], [6, 210], [6, 170]], DECK); G(12, 0, 165, [[12, 165], [12, 215]], DECK); G(-12, 0, 215, [[-12, 215], [-12, 168]], DECK);
  G(4, 0, 220, [[4, 220], [-4, 220]], DECK, { group: 'bow' }); G(-6, 0, 232, [[-6, 232], [6, 232]], DECK, { group: 'bow' });
  K.locker({ x: 14.3, z: 190, rot: -Math.PI / 2 }); K.locker({ x: -14.3, z: 200, rot: Math.PI / 2 }); K.locker({ x: 14.3, z: 218, rot: -Math.PI / 2 });
  K.ammo('a6', 13.5, 0.5, 172, 'pistol'); K.ammo('s3', -11, 5.8, 206, 'sniper');
  K.checkpoint(9, 0, 162, 0);
  L.reinforce = [{ y: 0, zone: DECK, points: [[-3, 104], [3, 104]] }, { y: -6, zone: HOLD, points: [[0, 52], [2, 53]] }, { y: 0, zone: DECK, points: [[0, 168], [3, 168]] }, { y: 0, zone: DECK, points: [[-4, 212], [4, 212]] }];
  /* أنوار السطح على الحواف صارت في ship3.js (توهّج برسمة وحدة) */

  /* ================= التوسعة: نص السفينة الثاني (z 244 → 480) ================= */
  const MID = { x0: -14, x1: 14, z0: 244, z1: 371 }, LAB = { x0: -14, x1: 14, z0: 246, z1: 336 }, YARD = { x0: -14, x1: 14, z0: 374, z1: 383 }, FIN = { x0: -14, x1: 14, z0: 418, z1: 478 };
  // السطح فوق المختبر (فيه فتحتين للنزول/الطلوع)
  deck(-15, 15, 244, 291); deck(-15, 9.9, 291, 300); deck(13.1, 15, 291, 300); deck(-15, 15, 300, 364.4); deck(-15, 15, 367.6, 372); deck(-15, -8.5, 364.4, 367.6); deck(0.5, 15, 364.4, 367.6);
  deck(-15, 15, 372, 385); deck(-15, 15, 415, 480);
  // ---------- ساحة خزانات النفط ----------
  const tankM = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.55, metalness: 0.6 }); tankM.userData.own = true;
  [[-8, 258], [8, 258], [-8, 284], [8, 284]].forEach(([x, z], k) => {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(3.7, 3.7, 8, 24), tankM); t.position.set(x, 4, z); t.castShadow = t.receiveShadow = true; L.add(t);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(3.75, 3.75, 0.5, 24), new THREE.MeshStandardMaterial({ color: [0xef4444, 0xfacc15, 0x3b82f6, 0x22c55e][k], roughness: 0.5 })); band.position.set(x, 6.5, z); L.add(band);
    K.plat({ x, y: 8, z, w: 6.4, d: 6.4, h: 8, rock: false, hidden: true }).active = true;
  });
  K.crates({ x: -3.2, z: 280, n: 6, s: 1.3 }); K.plat({ x: -4.3, y: 5.2, z: 283, w: 1.6, d: 1.6, h: 1.4, m: 'metal', rock: false }); sh(14, -8, 8.9, 284);
  for (const z of [266, 276]) { const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 28, 12), new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.7, roughness: 0.4 })); pipe.rotation.z = Math.PI / 2; pipe.position.set(0, 1.2, z); L.add(pipe); K.plat({ x: 0, y: 1.6, z, w: 28, d: 0.7, h: 1.6, rock: false, hidden: true, ledge: false }).active = true; }
  // الصمّامات (لازم بالترتيب — الترتيب مكتوب على شاشة في المطعم)
  K.valve({ x: -13.3, y: 0, z: 270, rot: Math.PI / 2, group: 'valves', seq: 1, color: 0xef4444, label: 'صمّام أحمر' });
  K.valve({ x: 13.3, y: 0, z: 271, rot: -Math.PI / 2, group: 'valves', seq: 0, color: 0xfacc15, label: 'صمّام أصفر' });
  K.valve({ x: 0, y: 0, z: 292.5, rot: Math.PI, group: 'valves', seq: 2, color: 0x3b82f6, label: 'صمّام أزرق' });
  const hatch = K.plat({ x: 11.5, y: 0.15, z: 295.5, w: 3.4, d: 9.2, h: 0.3, m: 'metal', rock: false, ledge: false }); K.slider(hatch, new V(11.5, 0.15, 306), 2.6);
  L.onPanels = L.onPanels || {}; L.onPanels.valves = () => { hatch.slide.go = true; L.say('🛢️ الضغط انقطع — فتحة السطح (يمين، جنب الصمّام الأزرق) انفتحت! انزل للمختبر.'); L.sfx('gate'); L.shake(0.3); };
  K.note({ x: 12.5, y: 0, z: 248, title: 'ورقة ١', text: 'الرقم الأول لقفل مخزن السلاح: ٧' });
  K.trigger({ x: 0, z: 247, r: 6, text: '🛢️ ساحة خزانات النفط: افتح الصمّامات الثلاثة «بالترتيب الصح» عشان تنفتح فتحة المختبر تحت. الترتيب مكتوب على شاشة في المطعم (قدّام). وانتبه: الغلط يطلّع بخار ويسمعك الحراس!' });
  K.searchlight({ x: 0, y: 9, z: 271, from: -1.2, to: 1.2, speed: 0.45, range: 20, tilt: 0.5 });
  G(0, 0, 250, [[0, 250], [0, 295], [-11, 295], [-11, 250]], MID); G(11, 0, 290, [[11, 290], [11, 252]], MID);
  K.checkpoint(-12, 0, 246, 0);
  // ---------- المطعم (على السطح) ----------
  K.wallLine({ axis: 'x', at: 322, from: -12, to: 12, y: 0, h: 4, doors: [{ c: -8, open: true }, { c: 8, open: true }] });
  K.wallLine({ axis: 'x', at: 352, from: -12, to: 12, y: 0, h: 4, doors: [{ c: 0, open: true }] });
  K.wall({ x: -12, y: 4, z: 337, w: 0.3, d: 30, h: 4, m: 'metal', ledge: false }); K.wall({ x: 12, y: 4, z: 337, w: 0.3, d: 30, h: 4, m: 'metal', ledge: false });
  K.slab({ x0: -12, x1: 12, z0: 322, z1: 352, y: 4.3, h: 0.3 });
  for (const [x, z] of [[-6, 330], [6, 330], [-6, 344], [6, 344]]) K.plat({ x, y: 0.9, z, w: 2.4, d: 4, h: 0.9, m: 'wood', rock: false });
  K.lamp({ x: 0, y: 3.8, z: 337, color: 0xfde68a, light: true });
  const mon = textSprite('شاشة الصيانة: ترتيب الصمّامات ⬅ ١ 🟡  ٢ 🔴  ٣ 🔵', { size: 40, scale: 0.6, glow: '#22d3ee' }); mon.position.set(0, 2.6, 351.2); L.add(mon);
  K.note({ x: 6, y: 0.9, z: 344, title: 'ورقة ٣', text: 'الرقم الثالث: ٩' });
  G(-6, 0, 337, [[-6, 337], [-6, 337]], { x0: -11, x1: 11, z0: 323, z1: 351 }); G(6, 0, 326, [[6, 326], [9, 348], [-9, 348]], { x0: -11, x1: 11, z0: 323, z1: 351 });
  // ---------- المختبر السرّي (الطابق السفلي) ----------
  K.slab({ x0: -15, x1: 15, z0: 244, z1: 372, y: -6, h: 0.5, m: 'metal' });
  K.wall({ x: 0, y: -0.5, z: 243.75, w: 30, d: 0.5, h: 5.5, m: 'metal', ledge: false }); K.wall({ x: 0, y: -0.5, z: 372.25, w: 30, d: 0.5, h: 5.5, m: 'metal', ledge: false });
  K.stairs({ x: 11.5, z: 291.6, w: 3, y0: -6, y1: 0, dir: '+z' });
  for (let z = 252; z < 370; z += 14) K.lamp({ x: 0, y: -0.9, z, color: 0xa7f3d0, light: z === 308 || z === 350 });
  for (const [x, z] of [[-9, 260], [-9, 272], [9, 262], [-2, 280]]) K.machine({ x, y: -6, z, w: 3, d: 4, h: 2 });
  K.note({ x: -12, y: -6, z: 296, title: 'ورقة ٢', text: 'الرقم الثاني: ٣' });
  sh(12, -12.5, -5.2, 252);
  K.lasers = [K.laser({ x0: -15, x1: 15, z0: 305.8, z1: 306.2, y: -6, on: 2.2, off: 1.8, phase: 0 }), K.laser({ x0: -15, x1: 15, z0: 314.8, z1: 315.2, y: -6, on: 2.0, off: 1.7, phase: 1.3 }), K.laser({ x0: -15, x1: 15, z0: 323.8, z1: 324.2, y: -6, on: 2.4, off: 1.6, phase: 2.2 })];
  K.fusebox({ x: -14.7, y: -3.3, z: 300, rot: Math.PI / 2, onShot: () => { for (const lz of L.lasers || []) lz.dead = true; L.say('⚡ صبت صندوق الكهرباء — الليزر انطفى نهائياً! 😎'); L.sfx('gate'); } });
  K.trigger({ x: 11.5, z: 290, y: -6, r: 5, dy: 3, text: '🔬 المختبر السرّي: قدّامك ممر ليزر 🔴 يشتغل ويطفي — عدّ بالتوقيت… أو صوّب بالمسدس على صندوق الكهرباء الأخضر (يسار، على الجدار) ويطفي كله!' });
  G(-6, -6, 330, [[-6, 330], [6, 330]], LAB); G(0, -6, 270, [[0, 270], [0, 296], [-6, 296]], LAB);
  K.checkpoint(12, -6, 288, Math.PI);
  // مخزن السلاح (قفل رقمي)
  K.wallLine({ axis: 'x', at: 338, from: -15, to: 15, y: -6, h: 5.5, doors: [{ c: 0, lock: 'مخزن السلاح' }] });
  K.keypad({ x: 2.2, y: -6, z: 337.6, rot: Math.PI, code: '7391', label: 'قفل مخزن السلاح', onOpen: () => { L.keys['مخزن السلاح'] = true; L.say('🔓 الرقم صح! مخزن السلاح انفتح.'); } });
  K.keycard({ x: -8, y: -6, z: 356, id: 'crane', name: 'بطاقة الرافعة' }); sh(11, 8, -5.2, 360);
  K.ammo('a7', -10, -5.5, 348, 'sniper'); K.ammo('a8', 10, -5.5, 348, 'pistol'); K.ammo('a9', 6, -5.5, 366, 'sniper');
  for (const [x, z] of [[-12, 344], [12, 344], [12, 362], [-5, 350]]) K.plat({ x, y: -4, z, w: 2, d: 5, h: 2, m: 'metal', rock: false });
  K.stairs({ x: 0, z: 366, w: 3, y0: -6, y1: 0, dir: '-x' });
  // ---------- بوابة ساحة الرافعة ----------
  K.wallLine({ axis: 'x', at: 372.3, from: -15, to: 15, y: 0, h: 4, doors: [{ c: 0, lock: 'بطاقة الرافعة' }] });
  // ---------- ساحة الرافعة + الحفرة الكبيرة ----------
  K.slab({ x0: -15, x1: 15, z0: 385, z1: 415, y: -6, h: 0.5, m: 'deck' });
  K.wall({ x: 0, y: 0, z: 384.75, w: 30, d: 0.5, h: 6, m: 'metal', ledge: false }); K.wall({ x: 0, y: 0, z: 415.25, w: 30, d: 0.5, h: 6, m: 'metal', ledge: false });
  [[12.5, 388, -4.7], [12.5, 391, -3.4], [12.5, 394, -2.1], [9.5, 394, -0.8]].forEach(([x, z, y]) => K.plat({ x, y, z, w: 3, d: 3, h: 1, m: 'wood', rock: false }));
  K.plat({ x: 11, y: -0.8, z: 386.2, w: 6, d: 1.6, h: 1, m: 'wood', rock: false });
  sh(15, -10, -5.2, 405); for (const [x, z] of [[-8, 395], [4, 408], [-3, 390]]) K.container({ x, y: -6, z, rot: 0 });
  const bridge = K.plat({ x: 0, y: 9, z: 400, w: 3, d: 31.2, h: 1.2, rock: false, m: new THREE.MeshStandardMaterial({ color: 0xb7791f, roughness: 0.55, metalness: 0.45 }) });
  K.slider(bridge, new V(0, 0, 400), 5, () => L.say('🏗️ الجسر نزل! اعبر للمهبط الأخير 🚁'));
  // الرافعة (برج + ذراع + كيبل يتبع الحاوية)
  const craneM = new THREE.MeshStandardMaterial({ color: 0xca8a04, roughness: 0.5, metalness: 0.5 });
  const tower = new THREE.Mesh(new THREE.BoxGeometry(1.4, 20, 1.4), craneM); tower.position.set(-13, 10, 379); L.add(tower);
  const boom = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 26), craneM); boom.position.set(-13, 19.5, 392); L.add(boom);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(14, 0.8, 0.8), craneM); arm.position.set(-6, 19.5, 400); L.add(arm);
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 6), new THREE.MeshStandardMaterial({ color: 0x111827 })); cable.userData.dyn = true; L.add(cable);
  L.anim.push(() => { const top = bridge.center.y + 0.1, h = 19.5 - top; cable.scale.y = Math.max(0.1, h); cable.position.set(0, top + h / 2, 400); });
  K.panel({ x: 10, y: 0, z: 380, rot: Math.PI, group: 'crane', label: 'لوحة الرافعة' });
  L.onPanels.crane = () => { bridge.slide.go = true; L.say('🏗️ الرافعة تشتغل… الحاوية تنزل فوق الحفرة!'); L.sfx('gate'); };
  K.trigger({ x: 0, z: 376, r: 6, text: '🏗️ ساحة الرافعة: قدّامك حفرة كبيرة! شغّل لوحة الرافعة (يمين) عشان تنزل الحاوية وتصير جسر. لو طحت في الحفرة: فيه صناديق تطلّعك.' });
  K.checkpoint(-10, 0, 376, 0);
  G(-8, 0, 378, [[-8, 378], [8, 378]], YARD); G(0, -6, 400, [[0, 390], [0, 412], [-10, 412]], { x0: -14, x1: 14, z0: 386, z1: 414 });
  // ---------- المهبط الأخير ----------
  const pad2 = new THREE.Mesh(new THREE.CircleGeometry(9, 40), new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.7 })); pad2.material.userData.own = true; pad2.rotation.x = -Math.PI / 2; pad2.position.set(0, 0.02, 458); L.add(pad2);
  const ring2 = new THREE.Mesh(new THREE.RingGeometry(7.4, 8, 40), new THREE.MeshBasicMaterial({ color: 0xfacc15 })); ring2.rotation.x = -Math.PI / 2; ring2.position.set(0, 0.04, 458); L.add(ring2);
  const hMark = textSprite('H', { size: 120, scale: 1.4, color: '#facc15', glow: '#facc15' }); hMark.position.set(0, 0.3, 458); L.add(hMark);
  [[-9, 430, 2], [9, 438, 1], [-10, 446, 1]].forEach(([x, z, st]) => K.container({ x, z, stack: st }));
  K.searchlight({ x: 13, y: 6, z: 440, from: -2.6, to: -0.6, speed: 0.5, range: 22, tilt: 0.38 }); K.wall({ x: 13, y: 6, z: 440, w: 1, d: 1, h: 6, m: 'metal', ledge: false });
  K.locker({ x: -14.3, z: 426, rot: Math.PI / 2 }); K.locker({ x: 14.3, z: 452, rot: -Math.PI / 2 });
  K.checkpoint(0, 0, 421, 0);
  K.note({ x: 6, y: 0, z: 228, title: 'ورقة ٤', text: 'الرقم الأخير: ١' });
  K.trigger({ x: 0, z: 418, r: 6, text: '🚁 المهبط الأخير — المروحية تنتظرك… بس القائد «عاصفة» هنا!' });
  L.reinforce.push({ y: 0, zone: MID, points: [[-3, 300], [3, 300]] }, { y: -6, zone: LAB, points: [[0, 300], [3, 300]] });
  ship2(K, L, S); /* 🚢 54: عاصفة حيّة + طابق السجن + مهام جانبية */
  ship3(K, L, S, cfg); /* 🚢 70: هيكل حقيقي + مقدّمة + ممر خارجي + الصاري + «سجل الرحلة الحقيقي» */
  // 🛡️ حراس مدرّعين (بعض الدوريات) + 🎯 قنّاص على سطح الجسر + 🐕 كلاب حراسة
  L.enemyDefs.filter((d) => d.type === 'guard' && !d.group).forEach((d, i) => { if (i % 6 === 4) d.heavy = true; });
  K.enemy({ x: 0.8, y: 12, z: 155.2, type: 'guard', path: [[0.8, 155.2]], zone: { x0: 0, x1: 1.6, z0: 154.6, z1: 155.6 }, sniper: true, yaw: 0 });
  L.dogs = [{ path: [[-9, 60], [-9, 92], [9, 92], [9, 60]], y: 0 }, { path: [[-8, 178], [8, 178], [8, 206], [-8, 206]], y: 0 }, { path: [[-9, 255], [9, 255], [9, 285], [-9, 285]], y: 0 }];
  return cfg;
}



/* ===================== W8: مدينة النيون — سرقة سيارات + سواقة + بوابات لكل العوالم ===================== */
function windowTex(seed, tint) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#0b0f1c'; g.fillRect(0, 0, 128, 128); let s = seed * 9301 + 49297; const R = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  for (let y = 6; y < 128; y += 16) for (let x = 5; x < 128; x += 15) { const on = R() < 0.42; g.fillStyle = on ? (R() < 0.75 ? tint : '#e0f2fe') : '#141a2e'; g.fillRect(x, y, 9, 10); if (on) { g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x, y, 9, 2); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function w8(K, L, S) {
  const cfg = {
    id: 'w8', name: 'مدينة النيون', sub: 'عالم السيارات', music: 'w5', killY: -10, motes: 0xf0abfc, shardTotal: 10, city: true, batch: true, batchCell: 60,
    sky: { elev: -2, azim: 200, turb: 3, ray: 0.5, mie: 0.004, mieG: 0.8 }, exposure: 0.78, env: 0.45, fog: [0x1a1033, 0.0055], sun: [0xc4b5fd, 1.2], hemi: [0x7c6fd0, 0x120a24, 1.0],
    spawn: { pos: new V(0, 0, -6), yaw: Math.PI },
  };
  const sh = (n, x, y, z) => K.shard('w8-' + n, x, y, z, S.shards.includes('w8-' + n));
  // الأرض + الشوارع
  K.plat({ x: 0, y: 0, z: 0, w: 300, d: 300, h: 1, m: 'dark', rock: false, tile: 6, ledge: false });
  const asphalt = new THREE.MeshStandardMaterial({ color: 0x1b1f2a, roughness: 0.55, metalness: 0.2 }), walk = new THREE.MeshStandardMaterial({ color: 0x3a3f52, roughness: 0.9 });
  const lineM = new THREE.MeshBasicMaterial({ color: 0xfacc15 }), white = new THREE.MeshBasicMaterial({ color: 0xe5e7eb });
  const flat = (x, z, w, d, m, y = 0.012) => { const me = new THREE.Mesh(new THREE.BoxGeometry(w, 0.02, d), m); me.position.set(x, y, z); me.receiveShadow = true; L.add(me); return me; };
  const ROADS = [-120, -72, -24, 24, 72, 120], RW = 14;
  for (const r of ROADS) { flat(r, 0, RW, 254, asphalt); flat(0, r, 254, RW, asphalt, 0.014); }
  for (const r of ROADS) for (let t = -122; t < 122; t += 8) { flat(r, t, 0.25, 3.2, lineM, 0.03); flat(t, r, 3.2, 0.25, lineM, 0.032); }
  for (const r of ROADS) for (const s of [-1, 1]) { flat(r + s * 6.6, 0, 0.18, 254, white, 0.03); flat(0, r + s * 6.6, 254, 0.18, white, 0.032); }
  // المباني (شبابيك مضيئة) + أشرطة نيون
  const TEX = [windowTex(3, '#fde68a'), windowTex(7, '#a5f3fc'), windowTex(11, '#f9a8d4')];
  const BM = TEX.map((t) => { const m = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.85, roughness: 0.7, metalness: 0.2 }); m.userData.own = true; return m; });
  const NEON = [0xf472b6, 0x22d3ee, 0xa78bfa, 0xfacc15, 0x4ade80];
  const neonM = NEON.map((c) => new THREE.MeshBasicMaterial({ color: c }));
  let seed = 5; const R = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  const lowRoofs = [];
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
    const x0 = ROADS[i] + RW / 2, x1 = ROADS[i + 1] - RW / 2, z0 = ROADS[j] + RW / 2, z1 = ROADS[j + 1] - RW / 2, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    flat(cx, cz, x1 - x0, z1 - z0, walk, 0.02);
    if (i === 2 && j === 2) continue; // الساحة الوسطى للبوابات
    const lots = [[cx - 8.5, cz - 8.5], [cx + 8.5, cz - 8.5], [cx - 8.5, cz + 8.5], [cx + 8.5, cz + 8.5]];
    lots.forEach(([lx, lz], k) => {
      if ((i + j + k) % 5 === 0) return; // فراغ/زقاق
      const low = (i * 5 + j + k) % 7 === 0, h = low ? 6 : 10 + Math.floor(R() * 34), w = 13 + R() * 2.5, d = 13 + R() * 2.5;
      K.plat({ x: lx, y: h, z: lz, w, d, h, m: BM[(i + j + k) % 3], rock: false, tile: 8, ledge: low });
      if (low) lowRoofs.push([lx, h, lz, w]);
      const nc = neonM[(i * 3 + j + k) % 5];
      for (const yy of [h * 0.33, h * 0.66, h - 0.3]) { if (low && yy < h - 0.5) continue; const n1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 0.18, 0.12), nc); n1.position.set(lx, yy, lz - d / 2 - 0.05); L.add(n1); const n2 = n1.clone(); n2.position.z = lz + d / 2 + 0.05; L.add(n2); }
    });
  }
  // حدود المدينة (مرفأ وسور)
  for (const s of [-1, 1]) { K.wall({ x: s * 136, y: 4, z: 0, w: 2, d: 276, h: 5, m: 'metal', ledge: false }); K.wall({ x: 0, y: 4, z: s * 136, w: 276, d: 2, h: 5, m: 'metal', ledge: false }); }
  // أعمدة إنارة
  for (const r of [-72, 72]) for (let t = -110; t <= 110; t += 44) { K.lamp({ x: r + 7.5, y: 6, z: t, color: 0xfde68a, light: Math.abs(t) < 50 }); }
  // الساحة: بوابات لكل العوالم (تدخلها بالسيارة أو مشي)
  const prevOf = { w1: null, w2: 'w1', w3: 'w2', w4: 'w3', w5: 'w4', w6: 'w5', w7: 'w1', w9: 'w1', w10: 'w1', w11: 'w1' };
  const GATES = [['hub', 'ساحة البوابات 🌀', 0xffffff], ['w1', 'أطلال المكتبة', 0xffc94d], ['w2', 'الجزر السماوية', 0xc084fc], ['w3', 'حصن الرمال', 0xffb020], ['w4', 'الأعماق الزرقاء', 0x22d3ee], ['w5', 'قلعة الظلال', 0x818cf8], ['w6', 'قلب البركان', 0xff6a00], ['w7', 'سفينة العاصفة 🌧️', 0x38bdf8], ['w9', 'طريق الغروب 🏜️', 0xffb070], ['w10', 'الشعاب العميقة 🤿', 0x22d3ee], ['w11', 'قمم الثلج 🏔️', 0xbae6fd]];
  GATES.forEach(([id, nm, col], k) => {
    const a = (k / GATES.length) * Math.PI * 2, x = Math.sin(a) * 14, z = Math.cos(a) * 14, open = id === 'hub' || id === 'w1' || !!S.done[prevOf[id]];
    K.portal({ x, y: 0, z, rot: a + Math.PI, to: id, label: open ? (S.done[id] ? '✓ ' : '') + nm : '🔒 ' + nm, color: col, active: open, locked: !open && 'هالبوابة تنفتح بعد ما تخلّص العالم اللي قبله 🔒' });
  });
  // منحدرات القفز (بالسيارة) + شظايا في الهوا
  const rampM = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.5, metalness: 0.3 });
  L.ramps = [];
  const ramp = (x, z, dx, dz) => {
    const me = new THREE.Mesh(new THREE.BoxGeometry(6, 0.4, 7), rampM); me.position.set(x, 0.75, z); me.rotation.order = 'YXZ'; me.rotation.y = Math.atan2(dx, dz); me.rotation.x = -0.22; me.castShadow = true; L.add(me);
    const st = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.15, 0.4), new THREE.MeshBasicMaterial({ color: 0x111827 })); st.position.set(x + dx * 3.4, 1.5, z + dz * 3.4); st.rotation.y = me.rotation.y; L.add(st);
    L.ramps.push({ x0: x - 3, x1: x + 3, z0: z - 3, z1: z + 3, dx, dz });
  };
  ramp(-72, -40, 0, 1); sh(1, -72, 4.6, -18);
  ramp(72, 40, 0, -1); sh(2, 72, 4.6, 18);
  ramp(-40, 120, 1, 0); sh(3, -18, 4.6, 120);
  ramp(40, -120, -1, 0); sh(4, 18, 4.6, -120);
  // سطوح قصيرة: صناديق تتسلّقها + شظية فوق
  lowRoofs.slice(0, 4).forEach(([x, h, z, w], n) => { K.crates({ x: x - w / 2 - 1.4, z: z - 2, n: 5, s: 1.25 }); K.plat({ x: x - w / 2 - 1.2, y: 3.6, z: z + 1.5, w: 2.2, d: 2.2, h: 1.1, m: 'wood', rock: false }); sh(5 + n, x, h + 0.9, z); });
  // سقالات برج تحت الإنشاء: درج لين ١٦م
  const TX = 96, TZ = -96; let y = 0;
  for (let f = 0; f < 8; f++) { const ox = f % 2 ? 3 : -3; y += 2; K.plat({ x: TX + ox, y, z: TZ, w: 4, d: 4, h: 0.3, m: 'metal', rock: false }); }
  sh(9, TX - 3, y + 2.4, TZ);
  // زقاق خلفي
  sh(10, -96, 0.9, 96);
  // السيارات: زحمة + واقفة
  const loop = (a, dir) => { const p = [[-a, -a], [a, -a], [a, a], [-a, a]]; return dir > 0 ? p : p.reverse(); };
  L.carDefs = [];
  [[27.5, 1], [20.5, -1], [75.5, 1], [68.5, -1], [123.5, 1], [116.5, -1]].forEach(([a, d], k) => { for (let m = 0; m < 2; m++) L.carDefs.push({ path: loop(a, d), pi: m * 2 + (k % 2), x: 0, z: 0 }); });
  [[-75, -100, 0], [-69, -112, 0, 'sport', 0xfacc15], [75, 100, Math.PI], [69, 112, Math.PI], [100, -77, -Math.PI / 2], [-100, 77, Math.PI / 2, 'sport', 0xef4444], [5, -4, Math.PI, 'sport', 0x22d3ee], [-5, -4, Math.PI]].forEach(([x, z, yaw, kind, color]) => L.carDefs.push({ x, z, yaw, kind, color }));
  K.checkpoint(0, 0, -6, Math.PI);
  K.trigger({ x: 0, z: -6, r: 4, text: '🌃 مدينة النيون! تقدر تسرق أي سيارة: روح جنبها واضغط ✋ (لو فيها سائق تسحبه 😅). وبالسيارة تقدر تدخل أي بوابة في الساحة — المدينة مربوطة بكل العوالم!' });
  return cfg;
}

/* ===================== W9: طريق الغروب — سواقة صحراوية طويلة (أجواء «الرحّال») ===================== */
export function w9(K, L, S) {
  const cfg = {
    id: 'w9', name: 'طريق الغروب', sub: 'عالم السائق', music: 'w3', killY: -10, motes: 0xffd8a8, shardTotal: 10, city: true, batch: true, batchCell: 150, outfit: 'street',
    sky: { elev: 1.5, azim: 180, turb: 8, ray: 2.2, mie: 0.012, mieG: 0.85 }, exposure: 0.62, env: 0.6, fog: [0xe8906a, 0.0032], sun: [0xffb070, 2.6], hemi: [0xffc9a0, 0x6b4a32, 1.1],
    spawn: { pos: new V(6, 0, 0), yaw: 0 },
  };
  const sh = (n, x, y, z) => K.shard('w9-' + n, x, y, z, S.shards.includes('w9-' + n));
  const LEN = 1200;
  K.plat({ x: 0, y: 0, z: LEN / 2, w: 420, d: LEN + 200, h: 1, m: 'sand', rock: false, tile: 10, ledge: false });
  const asphalt = new THREE.MeshStandardMaterial({ color: 0x3b3a40, roughness: 0.6 }), lineM = new THREE.MeshBasicMaterial({ color: 0xfde68a }), rumble = [new THREE.MeshBasicMaterial({ color: 0xe11d48 }), new THREE.MeshBasicMaterial({ color: 0xf1f5f9 })];
  const flat = (x, z, w, d, m, y = 0.012) => { const me = new THREE.Mesh(new THREE.BoxGeometry(w, 0.02, d), m); me.position.set(x, y, z); me.receiveShadow = true; L.add(me); return me; };
  flat(0, LEN / 2, 16, LEN + 40, asphalt);
  for (let z = -10; z < LEN + 10; z += 10) { flat(0, z, 0.3, 4, lineM, 0.03); flat(-8.2, z, 0.5, 5, rumble[(z / 10 | 0) & 1], 0.028); flat(8.2, z, 0.5, 5, rumble[(z / 10 | 0) & 1], 0.028); }
  K.dunes({ n: 34, color: 0xe7a96b, y: -24 }); K.mountains({ color: 0x9a5b4a, r0: 520, n: 18, hmin: 70, hmax: 170, y: -30 });
  // نخيل وصخور على الجانبين (الصخور صلبة)
  for (let z = 20; z < LEN; z += 26) { const sd = (z / 26 | 0) % 2 ? 1 : -1; K.palm({ x: sd * (14 + (z % 7)), y: 0, z, s: 0.9 + (z % 5) * 0.08 }); }
  for (let z = 60; z < LEN; z += 75) for (const sd of [-1, 1]) K.plat({ x: sd * (22 + (z % 11)), y: 3 + (z % 4), z: z + sd * 9, w: 7, d: 6, h: 3 + (z % 4), m: 'rock', rock: false });
  // منحدرات + شظايا معلّقة
  L.ramps = [];
  const rampM = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.5, metalness: 0.3 });
  const ramp = (x, z) => { const me = new THREE.Mesh(new THREE.BoxGeometry(6, 0.4, 7), rampM); me.position.set(x, 0.75, z); me.rotation.x = -0.22; me.castShadow = true; L.add(me); L.ramps.push({ x0: x - 3, x1: x + 3, z0: z - 3, z1: z + 3, dx: 0, dz: 1 }); };
  [[3.5, 150, 1], [-3.5, 330, 2], [3.5, 520, 3], [-3.5, 700, 4], [3.5, 880, 5], [-3.5, 1050, 6]].forEach(([x, z, n]) => { ramp(x, z); sh(n, x, 4.6, z + 22); });
  // محطة بنزين قديمة (على الرجل) + معلم صخري + واحة
  K.plat({ x: -24, y: 4, z: 420, w: 12, d: 8, h: 4, m: 'wood', rock: false }); K.plat({ x: -24, y: 4.3, z: 420, w: 14, d: 10, h: 0.3, m: 'metal', rock: false }); sh(7, -24, 5.2, 420);
  K.crates({ x: -18, z: 418, n: 4, s: 1.3 });
  K.arch({ x: 30, y: 0, z: 610, w: 7, h: 8, rot: Math.PI / 2, m: 'rock' }); sh(8, 30, 1.2, 610);
  sh(9, -40, 1.2, 780); K.palm({ x: -42, y: 0, z: 782, s: 1.3 }); K.palm({ x: -38, y: 0, z: 776 });
  // زحمة بالاتجاهين
  L.carDefs = [];
  for (let k = 0; k < 6; k++) L.carDefs.push({ path: [[3.5, -5], [3.5, LEN + 5], [-3.5, LEN + 5], [-3.5, -5]], pi: k % 4 });
  for (let k = 0; k < 6; k++) { const c = L.carDefs[k]; c.pi = 0; c.path = k % 2 ? [[-3.5, LEN - k * 170], [-3.5, -5], [3.5, -5], [3.5, LEN + 5]] : [[3.5, k * 170 + 40], [3.5, LEN + 5], [-3.5, LEN + 5], [-3.5, -5]]; }
  L.carDefs.push({ x: 6, z: 6, yaw: 0, kind: 'sport', color: 0xef4444 });
  // الواحة: النهاية
  const oz = LEN + 40;
  K.water({ x0: -12, x1: 12, z0: oz - 8, z1: oz + 8, y0: -3, y1: -0.2 });
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; K.palm({ x: Math.cos(a) * 17, y: 0, z: oz + Math.sin(a) * 15, s: 1.1 + (i % 3) * 0.1 }); }
  sh(10, 0, -1.6, oz);
  const exit = K.portal({ x: 0, y: 0, z: oz + 22, rot: Math.PI, to: 'w8', label: 'رجوع لمدينة النيون 🌃', color: 0xffb070, active: false });
  K.trigger({ x: 0, z: oz - 14, r: 12, fn: () => { exit.setActive(true); L.complete = true; L.sfx('win'); }, text: '🌴 وصلت الواحة!! 🏆 طريق الغروب انختم. البوابة فتحت — والشظية العاشرة تحت الماء 🌊' });
  for (let z = 200; z < LEN; z += 200) K.checkpoint(10, 0, z, 0);
  K.checkpoint(10, 0, 0, 0);
  K.trigger({ x: 6, z: 0, r: 5, text: '🏜️ طريق الغروب: سيارتك الحمراء جنبك — اركبها (✋) وسوق لين الواحة في آخر الطريق. المنحدرات تطيّرك للشظايا المعلّقة، وفيه أماكن على الرجل (محطة، قوس صخري، نخلة بعيدة).' });
  return cfg;
}

/* ===================== W10: الشعاب العميقة — غوص، أسماك، حطام سفينة، قروش ===================== */
export function w10(K, L, S) {
  const cfg = {
    id: 'w10', name: 'الشعاب العميقة', sub: 'عالم الغوّاص', music: 'w4', killY: -60, motes: 0xbff7ff, shardTotal: 10, breath: 70, outfit: 'diver', batch: true,
    sky: { elev: 50, azim: 140, turb: 2, ray: 1, mie: 0.003, mieG: 0.8 }, exposure: 0.55, env: 0.45, fog: [0x7fd3ee, 0.004], sun: [0xfffaf0, 3.0], hemi: [0xd6f6ff, 0x2a5a6a, 1.0],
    spawn: { pos: new V(0, 0.6, -6), yaw: 0 },
  };
  const sh = (n, x, y, z) => K.shard('w10-' + n, x, y, z, S.shards.includes('w10-' + n));
  // قارب الغوص
  K.plat({ x: 0, y: 0.6, z: -6, w: 8, d: 12, h: 1.2, m: 'wood', rock: false });
  K.trigger({ x: 0, z: -6, y: 0.6, r: 4, text: '🤿 الشعاب العميقة: معك أسطوانة أكسجين (٧٠ ثانية). اغطس (🌀 مطوّل) وكشّف الشعاب وحطام السفينة الغارقة — والكنوز فيها. ⚠️ انتبه من القروش!' });
  K.checkpoint(0, 0.6, -3, 0);
  const W0 = -60, W1 = 60, Z0 = 2, Z1 = 160;
  K.water({ x0: W0, x1: W1, z0: Z0, z1: Z1, y0: -32, y1: 0 });
  K.plat({ x: 0, y: -32, z: (Z0 + Z1) / 2, w: W1 - W0, d: Z1 - Z0, h: 2, m: 'sand', rock: false, tile: 6 });
  for (const sd of [-1, 1]) K.wall({ x: sd * (W1 + 1), y: 2, z: (Z0 + Z1) / 2, w: 2, d: Z1 - Z0, h: 36, m: 'rock', ledge: false });
  K.wall({ x: 0, y: 2, z: Z1 + 1, w: W1 - W0 + 4, d: 2, h: 36, m: 'rock', ledge: false });
  // شعاب: أعمدة صخرية + مرجان + أعشاب
  let sd = 7; const R = () => ((sd = (sd * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 26; i++) { const x = W0 + 6 + R() * (W1 - W0 - 12), z = Z0 + 8 + R() * (Z1 - Z0 - 16), h = 4 + R() * 12; K.plat({ x, y: -32 + h, z, w: 3 + R() * 4, d: 3 + R() * 4, h, m: 'rock', rock: false }); }
  for (let i = 0; i < 90; i++) K.coral({ x: W0 + 4 + R() * (W1 - W0 - 8), y: -31, z: Z0 + 4 + R() * (Z1 - Z0 - 8), color: [0xfb7185, 0xf59e0b, 0xa78bfa, 0x22d3ee, 0x4ade80][i % 5], s: 0.8 + R() * 1.4 });
  for (let i = 0; i < 70; i++) K.kelp({ x: W0 + 4 + R() * (W1 - W0 - 8), y: -31, z: Z0 + 4 + R() * (Z1 - Z0 - 8), h: 4 + R() * 9, color: i % 3 ? 0x2f9e44 : 0x15803d });
  for (let i = 0; i < 9; i++) K.fish({ x: W0 + 10 + R() * (W1 - W0 - 20), y: -8 - R() * 18, z: Z0 + 10 + R() * (Z1 - Z0 - 20), color: [0xfbbf24, 0x38bdf8, 0xf472b6, 0x4ade80][i % 4], n: 12 + (i % 3) * 6, r: 3 + R() * 3 });
  for (let i = 0; i < 14; i++) K.bubble(W0 + 8 + R() * (W1 - W0 - 16), -10 - R() * 18, Z0 + 10 + R() * (Z1 - Z0 - 20));
  // حطام السفينة الغارقة (تقدر تدخلها)
  const wx = 18, wz = 110, wy = -30; const hullM = new THREE.MeshStandardMaterial({ color: 0x5b3a29, roughness: 0.9 }); hullM.userData.own = true;
  K.plat({ x: wx, y: wy + 0.4, z: wz, w: 10, d: 34, h: 0.4, m: 'wood', rock: false });
  for (const sx of [-1, 1]) K.plat({ x: wx + sx * 5, y: wy + 6, z: wz, w: 0.6, d: 34, h: 6, m: hullM, rock: false, ledge: false });
  K.plat({ x: wx, y: wy + 6, z: wz + 17, w: 10, d: 0.6, h: 6, m: hullM, rock: false });
  K.plat({ x: wx, y: wy + 6.3, z: wz - 6, w: 10.6, d: 14, h: 0.3, m: 'wood', rock: false }); // سطح مكسور
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.35, 18, 8), hullM); mast.position.set(wx + 2, wy + 9, wz + 3); mast.rotation.z = 0.5; L.add(mast);
  sh(1, wx, wy + 1.2, wz + 12); sh(2, wx - 3, wy + 1.2, wz - 10); sh(3, wx + 2, wy + 7.2, wz - 9);
  K.trigger({ x: wx, z: wz - 17, y: wy, r: 8, dy: 12, text: '⚓ حطام السفينة! ادخل من الفتحة اللي قدّام — الكنوز داخلها 💎' });
  // كنوز متفرقة
  sh(4, -40, -30.2, 40); sh(5, 44, -12, 30); sh(6, -30, -22, 140); sh(7, 0, -30.2, 150); sh(8, -50, -6, 90); sh(9, 50, -28, 150);
  // قروش (تعضّ إذا لمستها)
  L.hazards = L.hazards || [];
  const shark = (cx, cy, cz, r, speed, phase) => {
    const g = new THREE.Group(); L.add(g); g.userData.dyn = true; const m = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.5 }), belly = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.7, 14, 10), m); body.scale.set(1, 0.8, 3.2); g.add(body);
    const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 8), belly); b2.scale.set(0.9, 0.55, 2.8); b2.position.y = -0.18; g.add(b2);
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.1, 4), m); fin.position.set(0, 0.85, -0.2); fin.rotation.x = -0.3; g.add(fin);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.3, 4), m); tail.position.z = -2.5; tail.rotation.x = Math.PI / 2; tail.scale.set(0.3, 1, 1.4); g.add(tail);
    for (const s2 of [-1, 1]) { const pf = new THREE.Mesh(new THREE.ConeGeometry(0.25, 1.0, 4), m); pf.position.set(s2 * 0.75, -0.3, 0.6); pf.rotation.z = s2 * 1.3; g.add(pf); }
    const hz = { kind: 'orb', tip: new V(), r: 1.5 }; L.hazards.push(hz);
    L.anim.push((dt, t) => { const a = t * speed + phase, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, y = cy + Math.sin(t * 0.7 + phase) * 2; g.position.set(x, y, z); g.rotation.y = Math.atan2(-Math.sin(a) * speed, Math.cos(a) * speed) + Math.PI / 2 * Math.sign(speed) * 0 + (speed > 0 ? Math.PI : 0) - Math.PI / 2; tail.rotation.y = Math.sin(t * 6) * 0.4; hz.tip.set(x, y, z); });
  };
  shark(-20, -18, 60, 14, 0.35, 0); shark(25, -22, 120, 16, -0.3, 2); shark(0, -12, 140, 20, 0.25, 4);
  // الخروج: بوابة على صخرة في آخر الشعاب
  K.plat({ x: 0, y: 0.6, z: Z1 - 6, w: 12, d: 8, h: 33, m: 'rock', rock: false });
  sh(10, 0, 1.4, Z1 - 4);
  const exit = K.portal({ x: 0, y: 0.6, z: Z1 - 4, rot: Math.PI, to: 'w8', label: 'رجوع لمدينة النيون 🌃', color: 0x22d3ee, active: false });
  K.trigger({ x: 0, z: Z1 - 6, y: 0.6, r: 5, fn: () => { exit.setActive(true); L.complete = true; L.sfx('win'); }, text: '🏝️ طلعت من الأعماق!! 🏆 الشعاب العميقة انختمت — البوابة فتحت.' });
  return cfg;
}

/* ===================== W11: قمم الثلج — تسلّق جبل في عاصفة ثلجية، وحوش ثلج ===================== */
export function w11(K, L, S) {
  const cfg = {
    id: 'w11', name: 'قمم الثلج', sub: 'عالم المتسلّق', music: 'w2', killY: -20, motes: 0xffffff, shardTotal: 10, snow: true, outfit: 'parka', batch: true,
    sky: { elev: 18, azim: 160, turb: 10, ray: 0.6, mie: 0.01, mieG: 0.8 }, exposure: 0.62, env: 0.7, fog: [0xd7e3ee, 0.012], sun: [0xf8fbff, 2.2], hemi: [0xe8f1ff, 0x8a9bb0, 1.3],
    spawn: { pos: new V(0, 0, 0), yaw: 0 },
  };
  const sh = (n, x, y, z) => K.shard('w11-' + n, x, y, z, S.shards.includes('w11-' + n));
  const snowM = new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.95 }), iceM = new THREE.MeshStandardMaterial({ color: 0xa5d8ff, roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.9 }); snowM.userData.own = iceM.userData.own = true;
  K.mountains({ color: 0xdfe8f2, r0: 260, n: 20, hmin: 90, hmax: 220, y: -40 });
  K.plat({ x: 0, y: 0, z: 0, w: 20, d: 20, h: 2, m: snowM, rockDepth: 12 });
  K.trigger({ x: 0, z: 0, r: 5, text: '🏔️ قمم الثلج: اطلع للقمة فوق العاصفة! الحواف تتمسّك فيها، والجليد الأزرق يزلّق 🧊. وانتبه من وحوش الثلج ❄️👹' });
  K.checkpoint(0, 0, 3, 0);
  // 🧩 لغز الأعلام: قفل بأربع أرقام — الكود مخبّى بعدد الأعلام من كل لون (لاحظ زين!)
  K.plat({ x: -16, y: 0, z: 0, w: 12, d: 14, h: 2, m: snowM, rockDepth: 8 });
  { const solved = !!(S.stars && S.stars.w11 && S.stars.w11[1]);
    const cage = K.cage({ x: -17.5, y: 0, z: 4, r: 1.0, h: 2.6 }); K.puzzleStar({ x: -17.5, y: 0, z: 4, id: 'w11-flags', got: solved });
    const poleM = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.6, roughness: 0.4 }), cols = { r: 0xdc2626, b: 0x2563eb, y: 0xfacc15, g: 0x16a34a }, fm = {};
    for (const k in cols) fm[k] = new THREE.MeshStandardMaterial({ color: cols[k], side: THREE.DoubleSide, roughness: 0.8 });
    const flag = (x, z, c, h = 2.6) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, h, 6), poleM); p.position.set(x, h / 2, z); p.castShadow = true; L.add(p);
      const f = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.5), fm[c]); f.position.set(x + 0.42, h - 0.3, z); f.rotation.y = 0.3; L.add(f); };
    // ٣ حمر، ١ أزرق، ٢ صفر، ٤ خضر — بعضها بعيد شوي
    [[-21, -5, 'r'], [-12, 6, 'r'], [7, -8, 'r'], [-19, -1, 'b'], [-13, -5, 'y'], [-21.2, 5.5, 'y'], [-15, 6.3, 'g'], [-11, -6, 'g'], [-8, 8, 'g'], [8, 8, 'g']].forEach(([x, z, c]) => flag(x, z, c));
    const kp = K.keypad({ x: -16, y: 0, z: -6.4, rot: 0, code: '3124', label: 'قفل القفص', onOpen: () => { cage.open(); L.shake(0.4); L.sfx('gate'); L.say('✨ عيونك حادّة! القفل انفتح والقفص نزل — خذ النجمة ⭐'); } });
    if (solved) { kp.open = true; cage.open(true); }
    K.note({ x: -14, y: 0, z: -4.5, title: 'ورقة متجمّدة', text: 'نسيت الرقم؟ عدّ الأعلام حولك: كم علم أحمر، بعدين كم أزرق، بعدين كم أصفر، بعدين كم أخضر. وانتبه… مو كلها جنب القفص 👀' });
    K.trigger({ x: -16, z: 0, r: 4, text: '🧩 لغز الأعلام: القفص عليه قفل ٤ أرقام 🔢. الجواب حولك بالثلج… اقرأ الورقة 📄' }); }
  // درب صاعد حلزوني حول الجبل
  let x = 0, y = 0, z = 12, n = 0; const steps = [];
  for (let i = 0; i < 48; i++) {
    const a = i * 0.26, r = 19; x = Math.cos(a) * r; z = 14 + Math.sin(a) * r + i * 0.8; y = 1.2 + i * 0.95;
    const ice = i % 6 === 4, w = ice ? 5 : 6, d = 5;
    K.plat({ x, y, z, w, d, h: 1 + (i % 2), m: ice ? iceM : snowM, rockDepth: 4 });
    steps.push([x, y, z]);
    if (i % 7 === 3) K.checkpoint(x, y, z, 0);
  }
  // جدار تسلّق كبير في النص
  const top = steps[steps.length - 1];
  K.wall({ x: 0, y: 30, z: 40, w: 6, d: 2, h: 30, m: 'rock', run: true });
  // شظايا على الدرب وحوله
  [4, 11, 18, 25, 32, 39, 45].forEach((i, k) => { const [px, py, pz] = steps[i]; sh(k + 1, px, py + 1.2, pz); });
  sh(8, 0, 31.2, 40); // فوق جدار التسلّق
  // كهف جليدي جانبي
  K.plat({ x: -34, y: 6, z: 30, w: 10, d: 10, h: 1, m: iceM, rock: false }); K.plat({ x: -34, y: 11, z: 30, w: 12, d: 12, h: 1, m: snowM, rock: false });
  K.plat({ x: -27, y: 3, z: 26, w: 3, d: 3, h: 1, m: snowM, rock: false }); K.plat({ x: -22, y: 1.5, z: 22, w: 3, d: 3, h: 1, m: snowM, rock: false });
  sh(9, -34, 7.2, 30);
  // القمة: علم + بوابة
  const sx = top[0], sy = top[1] + 2, sz = top[2] + 8;
  K.plat({ x: sx, y: sy, z: sz, w: 14, d: 12, h: 3, m: snowM, rockDepth: 6 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 6, 8), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.8, roughness: 0.3 })); pole.position.set(sx + 4, sy + 3, sz); L.add(pole);
  K.banner({ x: sx + 4.7, y: sy + 5.6, z: sz, color: 0xdc2626, rot: 0, h: 2 });
  sh(10, sx - 4, sy + 1, sz + 3);
  const exit = K.portal({ x: sx, y: sy, z: sz + 4, rot: Math.PI, to: 'w8', label: 'رجوع لمدينة النيون 🌃', color: 0xbae6fd, active: false });
  K.trigger({ x: sx, z: sz, y: sy, r: 5, fn: () => { exit.setActive(true); L.complete = true; L.sfx('win'); }, text: '🚩 وصلت القمة!! 🏆 قمم الثلج انختمت — البوابة فتحت.' });
  // وحوش ثلج
  [[14, 0], [28, 0], [41, 0]].forEach(([i, j]) => { const [ax, ay, az] = steps[i]; K.enemy({ x: ax, y: ay, z: az, type: 'brute', group: null, zone: { x0: ax - 3, x1: ax + 3, z0: az - 3, z1: az + 3 }, yeti: true }); });
  [[8], [21], [36]].forEach(([i]) => { const [ax, ay, az] = steps[i]; K.enemy({ x: ax, y: ay, z: az, type: 'shade', zone: { x0: ax - 2.5, x1: ax + 2.5, z0: az - 2, z1: az + 2 }, yeti: true }); });
  // ثلج يتساقط
  const n2 = 1600, g = new THREE.BufferGeometry(), pp = new Float32Array(n2 * 3); for (let i = 0; i < n2; i++) { pp[i * 3] = (Math.random() - 0.5) * 50; pp[i * 3 + 1] = Math.random() * 30; pp[i * 3 + 2] = (Math.random() - 0.5) * 50; }
  g.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  const flakes = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 0.16, transparent: true, opacity: 0.85, depthWrite: false })); flakes.frustumCulled = false; flakes.userData.dyn = true; L.add(flakes); L.snowMesh = flakes;
  L.anim.push((dt, t) => { const a = g.attributes.position.array; for (let i = 0; i < a.length; i += 3) { a[i + 1] -= 2.2 * dt; a[i] += Math.sin(t + i) * 0.6 * dt + 1.2 * dt; if (a[i + 1] < -2) { a[i + 1] += 30; a[i] = (Math.random() - 0.5) * 50; } } g.attributes.position.needsUpdate = true; });
  return cfg;
}

/* ===================== W12: ميدان الألف سيف — وادي الضباب الأحمر (المرحلة ١: الساحة والحشود) ===================== */
export function w12(K, L, S) {
  const cfg = {
    id: 'w12', name: 'ميدان الألف سيف', sub: 'وادي الضباب الأحمر', music: 'w6', killY: -20, motes: 0xffb4a0, shardTotal: 0, outfit: 'samurai', batch: true, battle: true,
    sky: { elev: 5, azim: 200, turb: 9, ray: 2.6, mie: 0.014, mieG: 0.86 }, exposure: 0.6, env: 0.55, fog: [0xa4553a, 0.0075], sun: [0xffa56b, 2.7], hemi: [0xffc8a0, 0x4a3524, 1.15],
    spawn: { pos: new V(0, 0, -100), yaw: 0 },
  };
  const own = (m) => { m.userData.own = true; return m; };
  const obst = []; const solid = (o) => { obst.push([o.x - o.w / 2 - 0.3, o.x + o.w / 2 + 0.3, o.z - o.d / 2 - 0.3, o.z + o.d / 2 + 0.3]); return K.plat(o); }; // الجنود ما يخترقون السياج والتلال
  const grassM = own(new THREE.MeshStandardMaterial({ color: 0x5f6b34, roughness: 0.95 })), dirtM = own(new THREE.MeshStandardMaterial({ color: 0x8a6a45, roughness: 0.95 }));
  const woodM = own(new THREE.MeshStandardMaterial({ color: 0x5b3a22, roughness: 0.8 })), stoneM = own(new THREE.MeshStandardMaterial({ color: 0x8b8478, roughness: 0.9 })), roofM = own(new THREE.MeshStandardMaterial({ color: 0x23262e, roughness: 0.5, metalness: 0.3 }));
  const whiteM = own(new THREE.MeshStandardMaterial({ color: 0xe9e4d8, roughness: 0.85 }));
  K.mountains({ color: 0x5b3a3a, r0: 300, n: 22, hmin: 70, hmax: 170, y: -30 });
  // الأرض + طريق ترابي بين المعسكرين
  K.plat({ x: 0, y: 0, z: 0, w: 420, d: 420, h: 2, m: grassM, rockDepth: 6, ledge: false });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(14, 380), dirtM); road.rotation.x = -Math.PI / 2; road.position.y = 0.02; road.receiveShadow = true; L.add(road);
  const road2 = new THREE.Mesh(new THREE.PlaneGeometry(260, 10), dirtM); road2.rotation.x = -Math.PI / 2; road2.position.set(0, 0.025, 30); road2.receiveShadow = true; L.add(road2);
  // حدود الساحة (غير مرئية)
  for (const s of [-1, 1]) { K.plat({ x: s * 205, y: 8, z: 0, w: 2, d: 420, h: 10, hidden: true, rock: false, ledge: false }).active = true; K.plat({ x: 0, y: 8, z: s * 205, w: 420, d: 2, h: 10, hidden: true, rock: false, ledge: false }).active = true; }
  // سياج خشبي (أوتاد) حول كل معسكر
  const pens = [];
  const palisade = (cx, cz, w, d, gap) => {
    pens.push({ x0: cx - w / 2, x1: cx + w / 2, z0: cz - d / 2, z1: cz + d / 2, gates: [[cx, cz - d / 2], [cx, cz + d / 2]] });
    const g = new THREE.Group(); g.userData.batchable = true; L.add(g);
    const post = new THREE.CylinderGeometry(0.22, 0.26, 3.4, 6), tip = new THREE.ConeGeometry(0.24, 0.6, 6);
    const edge = (x0, z0, x1, z1) => { const n = Math.floor(Math.hypot(x1 - x0, z1 - z0) / 0.5); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; if (Math.abs(x - cx) < gap && Math.abs(z - cz) > d / 2 - 1) continue; const p = new THREE.Mesh(post, woodM); p.position.set(x, 1.7, z); p.castShadow = true; g.add(p); const t = new THREE.Mesh(tip, woodM); t.position.set(x, 3.7, z); g.add(t); } };
    edge(cx - w / 2, cz - d / 2, cx + w / 2, cz - d / 2); edge(cx - w / 2, cz + d / 2, cx + w / 2, cz + d / 2); edge(cx - w / 2, cz - d / 2, cx - w / 2, cz + d / 2); edge(cx + w / 2, cz - d / 2, cx + w / 2, cz + d / 2);
    // تصادم: أربع جدران بفتحة بوابة في الأمام والخلف
    for (const s of [-1, 1]) { solid({ x: cx + s * w / 2, y: 3.4, z: cz, w: 0.6, d, h: 3.4, hidden: true, rock: false, ledge: false }).active = true;
      const half = (w / 2 - gap) / 2; for (const sz of [-1, 1]) solid({ x: cx + s * (gap + half), y: 3.4, z: cz + sz * d / 2, w: half * 2, d: 0.6, h: 3.4, hidden: true, rock: false, ledge: false }).active = true; }
  };
  const tent = (x, z, rot, col) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; g.userData.batchable = true; L.add(g);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 3.2, 3.2, 4, 1), own(new THREE.MeshStandardMaterial({ color: col, roughness: 0.85 }))); body.position.y = 1.6; body.rotation.y = Math.PI / 4; body.castShadow = true; g.add(body); };
  const curtain = (x, z, w, col, rot = 0) => { // ستارة المعسكر (ماكو) بشعار
    const c = new THREE.Mesh(new THREE.PlaneGeometry(w, 2.2), own(new THREE.MeshStandardMaterial({ color: col, side: THREE.DoubleSide, roughness: 0.9 }))); c.position.set(x, 1.6, z); c.rotation.y = rot; c.castShadow = true; L.add(c);
    for (let k = -1; k <= 1; k += 2) { const e = new THREE.Mesh(new THREE.CircleGeometry(0.55, 20), whiteM); e.position.set(x + Math.cos(rot) * k * w * 0.25, 1.6, z - Math.sin(rot) * k * w * 0.25); e.rotation.y = rot; e.position.z += 0.01 * Math.cos(rot); L.add(e); }
  };
  const camp = (cx, cz, col, team) => {
    palisade(cx, cz, 60, 44, 7);
    for (let i = 0; i < 6; i++) tent(cx - 20 + (i % 3) * 20, cz + (i < 3 ? -10 : 10) * (team ? -1 : 1) + (team ? 6 : -6), i * 0.7, team ? 0xd6cfc0 : 0xe8e2d4);
    curtain(cx, cz + (team ? 10 : -10), 16, col);
    for (const i of [-2, -1, 1, 2]) K.banner({ x: cx + i * 12, y: 5.5, z: cz + (team ? -22.6 : 22.6), color: col, rot: 0, h: 3.2 });
    for (const s of [-1, 1]) K.lamp({ x: cx + s * 8, y: 0, z: cz + (team ? -23 : 23), color: 0xffa64d, light: true });
  };
  camp(0, -140, 0x1d4ed8, 0); camp(0, 140, 0xb91c1c, 1);
  camp(-95, 105, 0xb91c1c, 1); camp(95, 105, 0xb91c1c, 1);
  // قلعة العدو في الشمال (معلم بصري — نقتحمها في المرحلة ٩)
  solid({ x: 0, y: 8, z: 185, w: 46, d: 22, h: 8, m: stoneM, rock: false, ledge: false });
  K.plat({ x: 0, y: 15, z: 186, w: 30, d: 14, h: 7, m: whiteM, rock: false, ledge: false });
  const roof = (y, w, d) => { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 1, 1, 4, 1), roofM); r.scale.set(w * 0.75, 4, d * 0.75); r.rotation.y = Math.PI / 4; r.position.set(0, y + 2, 186); r.castShadow = true; L.add(r); };
  roof(15, 36, 20); K.plat({ x: 0, y: 23, z: 186, w: 18, d: 10, h: 4, m: whiteM, rock: false, ledge: false }); roof(23, 24, 14);
  const crest = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.25, 8, 20, Math.PI), own(new THREE.MeshStandardMaterial({ color: 0xe0b44a, metalness: 0.9, roughness: 0.3 }))); crest.position.set(0, 29, 186); L.add(crest);
  // تلال صخرية ومنحدرات + أشجار ساكورا
  [[-60, -40, 26, 18, 3], [70, -20, 30, 20, 4], [-90, 30, 24, 30, 5], [110, 40, 20, 26, 3], [-48, 70, 18, 14, 2.5], [52, 75, 16, 12, 2]].forEach(([x, z, w, d, h]) => solid({ x, y: h, z, w, d, h: h + 2, m: 'rock', rock: false }));
  /* 🌿 الميدان كله عشب (y=0) إلا الطرق والمعسكرات والتلال والقلعة → نباتات حقيقية حولك (kit-nature.js) */
  const HILLS = [[-60, -40, 26, 18], [70, -20, 30, 20], [-90, 30, 24, 30], [110, 40, 20, 26], [-48, 70, 18, 14], [52, 75, 16, 12]];
  L.plantGround = (x, z) => { if (Math.abs(x) > 198 || Math.abs(z) > 198 || Math.abs(x) < 8 || (Math.abs(x) < 131 && Math.abs(z - 30) < 6.5) || (Math.abs(x) < 25 && z > 172)) return null;
    for (const p of pens) if (x > p.x0 - 1.5 && x < p.x1 + 1.5 && z > p.z0 - 1.5 && z < p.z1 + 1.5) return null;
    for (const [hx, hz, w, d] of HILLS) if (Math.abs(x - hx) < w / 2 + 0.6 && Math.abs(z - hz) < d / 2 + 0.6) return null; return 0; };
  const R = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  for (let i = 0; i < 46; i++) { const a = R() * Math.PI * 2, r = 60 + R() * 130, x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.abs(x) < 18 || Math.hypot(x, z - 140) < 40 || Math.hypot(x, z + 140) < 40 || Math.hypot(Math.abs(x) - 95, z - 105) < 40) continue; K.tree({ x, y: 0, z, s: 1.1 + R() * 0.9, color: R() < 0.6 ? 0xf9a8d4 : 0xfb7185 }); }
  // بتلات وجمر يطير في الهوا
  const n2 = 500, g = new THREE.BufferGeometry(), pp = new Float32Array(n2 * 3); for (let i = 0; i < n2; i++) { pp[i * 3] = (Math.random() - 0.5) * 60; pp[i * 3 + 1] = Math.random() * 14; pp[i * 3 + 2] = (Math.random() - 0.5) * 60; }
  g.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  const pet = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffb7c5, size: 0.2, transparent: true, opacity: 0.9, depthWrite: false })); pet.frustumCulled = false; pet.userData.dyn = true; L.add(pet); L.snowMesh = pet;
  L.anim.push((dt, t) => { const a = g.attributes.position.array; for (let i = 0; i < a.length; i += 3) { a[i + 1] -= 0.9 * dt; a[i] += (Math.sin(t * 0.7 + i) * 0.8 + 1.6) * dt; a[i + 2] += Math.cos(t * 0.5 + i) * 0.5 * dt; if (a[i + 1] < 0) { a[i + 1] += 14; a[i] = (Math.random() - 0.5) * 60; } } g.attributes.position.needsUpdate = true; });
  // الجيشان: ٢٠٠ مرسوم — والمنطقي: ٤٠٠ لنا و١٠٠٠ للعدو
  L.battle = { max: 200, allyShare: 0.35, reserve: [400, 1000],
    camps: [{ x: 0, z: -125, r: 26, team: 0 }, { x: -40, z: -100, r: 16, team: 0 }, { x: 40, z: -100, r: 16, team: 0 }, { x: 0, z: 125, r: 26, team: 1 }, { x: -95, z: 95, r: 18, team: 1 }, { x: 95, z: 95, r: 18, team: 1 }],
    goals: [{ x: 0, z: 125 }, { x: 0, z: -125 }], obst, pens,
    bases: [{ x: -70, z: -62, r: 12, team: 0, name: 'قاعدة البئر' }, { x: 70, z: -62, r: 12, team: 0, name: 'قاعدة الجسر' }, { x: 0, z: -72, r: 12, team: 0, name: 'قاعدة المعبد' },
      { x: -65, z: 52, r: 12, team: 1, name: 'قاعدة الصخرة' }, { x: 65, z: 52, r: 12, team: 1, name: 'قاعدة الساكورا' }, { x: 0, z: 60, r: 12, team: 1, name: 'قاعدة البرج', need: 12 }] };
  // سياج واطي حول كل قاعدة (ثابت = يندمج)
  for (const b of L.battle.bases) { const g = new THREE.Group(); g.userData.batchable = true; L.add(g); for (let k = 0; k < 22; k++) { if (k % 11 === 0) continue; const a = k / 22 * Math.PI * 2, p = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 1.4, 5), woodM); p.position.set(b.x + Math.cos(a) * (b.r + 0.6), 0.7, b.z + Math.sin(a) * (b.r + 0.6)); p.castShadow = true; g.add(p); } }
  K.checkpoint(0, 0, -100, 0);
  // 🧩 لغز الميزان (معبد صغير جنب المعسكر): الكفّة اليمين فيها حجر وزنه ١٢ — حط ✋ جِرار على الكفّة اليسار لين يتوازن
  { const solved = !!(S.stars && S.stars.w12 && S.stars.w12[1]), X = -16, Z = -86, R = 12, W = [1, 2, 4, 5, 7];
    const stoneF = new THREE.Mesh(new THREE.BoxGeometry(11, 0.12, 9), stoneM); stoneF.position.set(X, 0.06, Z + 1); stoneF.receiveShadow = true; L.add(stoneF);
    const dyn = (m) => { m.userData.dyn = true; m.castShadow = true; L.add(m); return m; };
    dyn(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.25, 2.4, 8), woodM)).position.set(X, 1.2, Z);
    const beam = dyn(new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.14, 0.2), woodM)); beam.position.set(X, 2.4, Z);
    const goldM = new THREE.MeshStandardMaterial({ color: 0xd4a017, metalness: 0.7, roughness: 0.35 }); goldM.userData.own = true;
    const pans = [-1, 1].map(() => dyn(new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.6, 0.12, 16), goldM)));
    const rock = dyn(new THREE.Mesh(new THREE.DodecahedronGeometry(0.42), stoneM)); const rl = textSprite('١٢', { size: 40, scale: 0.4, glow: '#fde68a' }); rl.userData.dyn = true; L.add(rl);
    const cage = K.cage({ x: X, y: 0, z: Z - 3.2, r: 0.9, h: 2.4 }); K.puzzleStar({ x: X, y: 0, z: Z - 3.2, id: 'w12-scale', got: solved });
    const jarM = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.7 }); jarM.userData.own = true;
    let done = solved, tilt = 0;
    const jars = W.map((w, i) => { const m = dyn(new THREE.Mesh(new THREE.CylinderGeometry(0.12 + w * 0.02, 0.1 + w * 0.015, 0.3 + w * 0.04, 10), jarM)); const lab = textSprite(String(w), { size: 40, scale: 0.32, glow: '#fde68a' }); lab.userData.dyn = true; L.add(lab);
      const home = new V(X - 4 + i * 2, 0.15 + w * 0.02, Z + 4); const J = { w, m, lab, home, on: false };
      J.u = K.usable({ pos: home.clone().setY(0), r: 1.3, label: 'حط/شيل الجرّة ⚖️', use: () => { if (done) return; J.on = !J.on; L.sfx('knock'); J.u.pos.copy(J.on ? new V(X - 2, 0, Z + 1.2) : home.clone().setY(0));
        const sum = jars.filter((j) => j.on).reduce((a, j) => a + j.w, 0); if (sum === R) { done = true; setTimeout(() => { cage.open(); L.shake(0.4); L.sfx('gate'); L.say('✨ الميزان توازن! ' + jars.filter((j) => j.on).map((j) => j.w).join(' + ') + ' = ١٢ — القفص نزل، خذ النجمة ⭐'); }, 900); } } });
      return J; });
    // الجرار اللي على الكفّة تنحسب من مكانها، فخلي «حط/شيل» يشتغل من مكانين: عند الرف وعند الكفّة
    if (solved) { jars[3].on = jars[4].on = true; cage.open(true); }
    L.anim.push((dt) => { const sum = jars.filter((j) => j.on).reduce((a, j) => a + j.w, 0); const want = Math.max(-0.32, Math.min(0.32, (R - sum) * 0.035)); tilt += (want - tilt) * Math.min(1, dt * 3); beam.rotation.z = tilt;
      const ends = [-1, 1].map((s) => new V(X + s * 2.1 * Math.cos(tilt), 2.4 + s * 2.1 * Math.sin(tilt) - 0.9, Z));
      pans.forEach((p, i) => p.position.copy(ends[i])); rock.position.copy(ends[1]).add(new V(0, 0.45, 0)); rl.position.copy(ends[1]).add(new V(0, 1.15, 0));
      let k = 0; for (const j of jars) { if (j.on) { const a = k++ * 1.26; j.m.position.copy(ends[0]).add(new V(Math.cos(a) * 0.4, 0.25, Math.sin(a) * 0.4)); } else j.m.position.copy(j.home); j.lab.position.copy(j.m.position).add(new V(0, 0.55, 0)); } });
    K.trigger({ x: X, z: Z + 2, r: 4, text: '🧩 لغز الميزان ⚖️: الحجر وزنه ١٢. حط ✋ جِرار على الكفّة الثانية لين يتوازن الميزان بالضبط — فيه أكثر من حل!' }); }
  K.portal({ x: 0, y: 0, z: -127, rot: 0, to: 'hub', label: 'رجوع لساحة البوابات 🌀', color: 0xffd166 });
  K.trigger({ x: 0, z: -100, r: 6, text: '⚔️ ميدان الألف سيف! ٣ قواعد للعدو 🟥: ادخلها واقتل جنودها لين يطلع حارس البوابة الذهبي، اهزمه وتصير القاعدة لنا 🚩. وانتبه: العدو يهجم على قواعدنا 🟦 كل شوي' });
  return cfg;
}

export const WORLDS = { w22, w21, w20, w19, w18, w17, w16, w15, w14, dojo, vtrain, vexplore, hub, w1, w2, w3, w4, w5, w6, w7, w8, w9, w10, w11, w12, w13 };
