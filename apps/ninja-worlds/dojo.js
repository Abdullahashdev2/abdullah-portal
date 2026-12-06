// 🎓 «ساحة التدريب»: تتعلّم اللعب خطوة بخطوة بأسلوب «شوف ← سوّها»
// كل درس: ١) 👀 شوف — اللعبة تحرّك البطل بنفسها مثل فيديو، ويد شفافة تبيّن أي زر ينضغط وأي اتجاه للعصا
//          ٢) 🎮 دورك — نرجّعك لبداية الدرس وتسويها أنت. نجحت؟ ✅ والدرس اللي بعده أصعب شوي.
// الدروس بالترتيب (من الأسهل للأصعب): مشي ← كاميرا ← قفز ← قفزة بعيدة ← تسلّق ← ركض على الجدار ← شيل ← ضرب
import * as THREE from 'three';
import { textSprite } from './fx.js';
import { home as joyHome } from './controls.js';

const V = THREE.Vector3;
const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
const DONE_KEY = 'nw_dojo';
export const dojoDone = () => { try { return localStorage.getItem(DONE_KEY) === '1'; } catch (e) { return false; } };

export function dojo(K, L, S) {
  const cfg = {
    id: 'dojo', name: 'ساحة التدريب', sub: 'تعلّم اللعب خطوة بخطوة', music: 'hub', killY: -12, motes: 0xfff3c4,
    sky: { elev: 20, azim: 120, turb: 4, ray: 1.3, mie: 0.004, mieG: 0.8 }, exposure: 0.52, env: 0.3, fog: [0xc3d6ee, 0.004], sun: [0xfff1d6, 2.8], hemi: [0xcfe8ff, 0x6b5a4a, 0.95],
    spawn: { pos: new V(0, 0, 0), yaw: 0 },
  };
  const P = () => L.player, Gm = () => L.player && L.player.g;
  const touch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;

  /* ---------- 🏗️ المكان: ممر طويل للأمام (+z)، كل محطة أصعب من اللي قبلها ---------- */
  K.plat({ x: 0, y: 0, z: 6.5, w: 9, d: 22, h: 1.5, m: 'marble', tile: 3, rockDepth: 10 }); // أ: مشي + كاميرا + قفز
  K.wall({ x: 0, y: 0.9, z: 11, w: 9, d: 0.45, h: 0.9, m: 'sand', ledge: false }); // سياج واطي
  K.plat({ x: 0, y: 0, z: 23.75, w: 9, d: 6.5, h: 1.5, m: 'marble', tile: 3, rockDepth: 10 }); // ب: بعد الحفرة
  K.plat({ x: 0, y: 3.6, z: 29.5, w: 9, d: 5, h: 3.6, m: 'dark', rock: false, run: true, runFaces: ['-z'] }); // ج: جدار التسلّق
  K.wall({ x: 4.2, y: 8, z: 35.5, w: 0.6, d: 10, h: 10, m: 'dark', run: true, runFaces: ['-x'], ledge: false }); // جدار الركض
  K.plat({ x: 0, y: 3.6, z: 45.5, w: 9, d: 13, h: 5, m: 'marble', rock: false, tile: 3 }); // د: الشيل + الضرب
  K.plat({ x: 0, y: 3.6, z: 56, w: 9, d: 8, h: 5, m: 'marble', rock: false, tile: 3 }); // هـ: البوابة الأخيرة
  // جوانب: أعمدة وأعلام ومشاعل (زينة)
  [[-4, 2], [4, 2], [-4, 15], [4, 15], [-4, 21.5], [4, 21.5]].forEach(([x, z]) => K.column({ x, y: 0, z, h: 3.4 }));
  [[-4.2, 40], [-4.2, 51], [4.2, 51]].forEach(([x, z]) => K.brazier({ x, y: 3.6, z }));
  K.banner({ x: -4.4, y: 3.4, z: 8, color: 0x1d4ed8, h: 2 }); K.banner({ x: 4.4, y: 3.4, z: 8, color: 0x9a3412, h: 2 });
  K.mountains({ color: 0x8fa3c4, y: -60, hmin: 80, hmax: 170 }); K.clouds({ y: -24, n: 50 });
  [[-9, -6], [9, -6], [-10, 26], [10, 20]].forEach(([x, z]) => K.tree({ x, y: z > 0 ? -40 : 0, z, s: 1 }));

  // 🔷 حاجز طاقة يقفل الطريق لين تخلّص درس الشيل
  const barMat = new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.35, depthWrite: false }); barMat.userData.own = true;
  const barrier = K.wall({ x: 0, y: 6.6, z: 51.8, w: 9, d: 0.3, h: 3, m: barMat, ledge: false }); barrier.mesh.userData.dyn = true; barrier.mesh.castShadow = false;
  const setBarrier = (on) => { barrier.active = on; barrier.mesh.visible = on; };

  // 💎 الشيل: بلّورة ومنصّة
  const crys = K.item({ id: 'dojo_c', x: -2.4, y: 3.6, z: 43.5, color: 0x67e8f9 });
  const ped = K.pedestal({ x: 2.4, y: 3.6, z: 47.5, color: 0x67e8f9, onFill: () => { if (!demoOn) { setBarrier(false); L.sfx && L.sfx('checkpoint'); } } });
  const resetCarry = () => { const p = P(); if (p && p.carry === crys) p.carry = null; crys.carried = false; crys.placed = false; crys.home.set(-2.4, 4.2, 43.5); crys.pos.copy(crys.home); ped.filled = 0; };

  // 🪵 دمية الضرب
  const dummy = new THREE.Group(); dummy.position.set(-2.2, 3.6, 54.2); L.add(dummy); dummy.userData.dyn = true;
  const wood = new THREE.MeshStandardMaterial({ color: 0xa0703f, roughness: 0.85 }), rope = new THREE.MeshStandardMaterial({ color: 0xe9d8a6, roughness: 1 }); wood.userData.own = rope.userData.own = true;
  const dpost = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.7, 8), wood); dpost.position.y = 0.35; dummy.add(dpost);
  const dbody = new THREE.Group(); dbody.position.y = 0.7; dummy.add(dbody);
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 1.0, 10), rope); torso.position.y = 0.5; torso.castShadow = true; dbody.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), rope); head.position.y = 1.25; head.castShadow = true; dbody.add(head);
  const arms = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.3, 6), wood); arms.rotation.z = Math.PI / 2; arms.position.y = 0.8; dbody.add(arms);
  K.plat({ x: -2.2, y: 5.2, z: 54.2, w: 0.8, d: 0.8, h: 1.6, rock: false, hidden: true }).active = true;
  let wob = 0, hits = 0, wasAtk = false, lastCb = 0;

  // 🎓 البوابة الأخيرة
  K.portal({ x: 0, y: 3.6, z: 58.8, rot: Math.PI, to: 'hub', label: '🎓 تخرّجت! ← ساحة البوابات', color: 0x34d399 });

  /* ---------- 🎯 حلقة الهدف (تنوّر مكان ما توصل) ---------- */
  const ringG = new THREE.Group(); L.add(ringG); ringG.userData.dyn = true;
  const rmat = new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.9, depthWrite: false }); rmat.userData.own = true;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.07, 8, 40), rmat); ring.rotation.x = Math.PI / 2; ring.position.y = 0.06; ringG.add(ring);
  const bmat = new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide }); bmat.userData.own = true;
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 5, 24, 1, true), bmat); beam.position.y = 2.5; ringG.add(beam);
  ringG.visible = false;
  const showRing = (p) => { if (!p) { ringG.visible = false; return; } ringG.visible = true; ringG.position.copy(p); };
  // لافتات أرقام المحطات
  const sign = (t, x, y, z) => { const s = textSprite(t, { scale: 0.8, glow: '#fde047' }); s.position.set(x, y, z); L.add(s); };

  /* ---------- 📚 الدروس ---------- */
  const steer = (d, from, to) => { const dx = to.x - from.x, dz = to.z - from.z; return Math.atan2(dx, dz); };
  const LESSONS = [
    { ico: '🕹️', name: 'المشي', start: [0, 0, -1, 0], goal: [0, 0, 7],
      see: 'العصا اليسار: ادفعها لقدّام والبطل يمشي.', see_k: 'اضغط W (أو السهم ↑) والبطل يمشي.',
      doit: 'دورك: امشِ للحلقة الصفرا 🟡', ghost: 'joy',
      demo: (t, p) => (t < 0.7 ? {} : { iy: 1, joy: [0, 1] }) },
    { ico: '👀', name: 'الكاميرا', start: [0, 0, 7, 0], goal: null,
      see: 'اسحب إصبعك على يمين الشاشة عشان تلف الكاميرا وتشوف حولك.', see_k: 'اسحب بالماوس (أو حرّك العصا اليمين بيد التحكم) عشان تلف الكاميرا.',
      doit: 'دورك: لف الكاميرا دورة كاملة حولك 🔄', ghost: 'swipe',
      demo: (t, p, G, s, dt) => { if (t > 0.6 && t < 3.6) G.cam.yaw += (Math.PI * 2 / 3) * dt * (t < 1 ? (t - 0.6) / 0.4 : 1); return t > 3.8 ? { done: true } : { swipe: t > 0.6 && t < 3.6 }; },
      check: (p, st, G) => { const y = G.cam.yaw; if (st.ly != null) st.turn = (st.turn || 0) + Math.abs(Math.atan2(Math.sin(y - st.ly), Math.cos(y - st.ly))); st.ly = y; return st.turn > 5.2; } },
    { ico: '🦘', name: 'القفز', start: [0, 0, 8, 0], goal: [0, 0, 15],
      see: 'قدّام السياج اضغط زر القفز 🦘 وأنت تمشي.', see_k: 'قدّام السياج اضغط المسافة (Space) وأنت تمشي.',
      doit: 'دورك: اقفز فوق السياج ووصل للحلقة 🟡', ghost: 'jumpBtn',
      demo: (t, p, G, s) => { if (t < 0.5) return {}; const o = { iy: 1, joy: [0, 1] }; if (p.pos.z > 9.7 && !s.j) { s.j = 1; o.jumpP = true; o.tap = 'jumpBtn'; } if (s.j && s.j < 18) { s.j++; o.jumpH = true; } return o; } },
    { ico: '💨', name: 'القفزة البعيدة', start: [0, 0, 12.5, 0], goal: [0, 0, 23],
      see: 'اركض لآخر الأرض، وعند الحافة بالضبط اقفز — تطير فوق الحفرة.', see_k: 'اركض لآخر الأرض، وعند الحافة بالضبط اضغط Space.',
      doit: 'دورك: اقفز فوق الحفرة! (لو طحت ترجع هنا 😉)', ghost: 'jumpBtn',
      demo: (t, p, G, s) => { if (t < 0.5) return {}; const o = { iy: 1, joy: [0, 1] }; if (p.pos.z > 16.3 && !s.j) { s.j = 1; o.jumpP = true; o.tap = 'jumpBtn'; } if (s.j && s.j < 24) { s.j++; o.jumpH = true; } return o; } },
    { ico: '🧗', name: 'التسلّق', start: [0, 0, 22.5, 0], goal: [0, 3.6, 30.5],
      see: 'امشِ للجدار المضيء واقفز عليه — تطلع وتتمسّك بالحافة. بعدين اقفز مرة ثانية عشان تطلع فوق.', see_k: 'امشِ للجدار المضيء واضغط Space — تتمسّك بالحافة. بعدين Space مرة ثانية تطلع فوق.',
      doit: 'دورك: تسلّق الجدار ووصل فوق 🟡', ghost: 'jumpBtn',
      demo: (t, p, G, s) => { if (t < 0.5) return {}; const o = { iy: 1, joy: [0, 1] }; if (p.pos.z > 25.4 && !s.j) { s.j = 1; o.jumpP = true; o.tap = 'jumpBtn'; } if (p.state === 'hang' && !s.h) { s.h = t; } if (s.h && t - s.h > 0.6 && !s.j2) { s.j2 = 1; o.jumpP = true; o.tap = 'jumpBtn'; } return o; } },
    { ico: '🧱', name: 'الركض على الجدار', start: [3.35, 3.6, 28, 0], goal: [3.4, 3.6, 43.2], check: (p) => p.onGround && p.pos.y > 3 && p.pos.z > 40.5,
      see: 'اركض جنب الجدار المضيء، وعند الحافة اقفز — بتركض على الجدار نفسه وتعبر الحفرة الكبيرة!', see_k: 'اركض جنب الجدار المضيء، وعند الحافة اضغط Space — تركض على الجدار وتعبر.',
      doit: 'دورك: اعبر الحفرة بالركض على الجدار 🟡', ghost: 'jumpBtn',
      demo: (t, p, G, s) => { if (t < 0.5) return {}; const o = { iy: 1, ix: 0, joy: [0, 1] }; if (p.pos.z > 31.4 && !s.j) { s.j = 1; o.jumpP = true; o.tap = 'jumpBtn'; } if (s.j && s.j < 20) { s.j++; o.jumpH = true; } return o; } },
    { ico: '✋', name: 'الشيل', start: [0, 3.6, 41.5, 0], goal: null,
      see: 'قرّب من البلّورة واضغط ✋ تشيلها، وروح للمنصّة واضغط ✋ مرة ثانية تحطها — الحاجز ينفتح.', see_k: 'قرّب من البلّورة واضغط E تشيلها، وروح للمنصّة واضغط E تحطها.',
      doit: 'دورك: حط البلّورة على المنصّة ✨', ghost: 'actBtn',
      demo: (t, p, G, s) => { if (t < 0.5) return {}; const tg = p.carry ? ped.pos : crys.pos, d = Math.hypot(tg.x - p.pos.x, tg.z - p.pos.z); G.cam.yaw += Math.atan2(Math.sin(steer(0, p.pos, tg) - G.cam.yaw), Math.cos(steer(0, p.pos, tg) - G.cam.yaw)) * 0.12;
        if (ped.filled) { s.w = (s.w || 0) + 1; return s.w > 50 ? { done: true } : {}; }
        if (d < (p.carry ? 1.5 : 0.9)) { if ((s.c = (s.c || 0) + 1) % 25 === 1) return { actP: true, tap: 'actBtn' }; return {}; } return { iy: 1, joy: [0, 1] }; },
      check: () => ped.filled > 0 },
    { ico: '⚔️', name: 'الضرب', start: [0, 3.6, 50.5, 0], goal: null,
      see: 'قرّب من الدمية واضغط زر الضرب ⚔️ — ٣ ضربات.', see_k: 'قرّب من الدمية واضغط J (أو كليك) — ٣ ضربات.',
      doit: 'دورك: اضرب الدمية ٣ ضربات 🥊', ghost: 'atkBtn',
      demo: (t, p, G, s) => { if (t < 0.5) return {}; const d = Math.hypot(dummy.position.x - p.pos.x, dummy.position.z - p.pos.z), ya = steer(0, p.pos, dummy.position); G.cam.yaw += Math.atan2(Math.sin(ya - G.cam.yaw), Math.cos(ya - G.cam.yaw)) * 0.1; if (hits >= 3) { s.w = (s.w || 0) + 1; return s.w > 40 ? { done: true } : {}; }
        if (d > 1.6) return { iy: 1, joy: [0, 1] }; if ((s.c = (s.c || 0) + 1) % 30 === 1) return { atkP: true, tap: 'atkBtn' }; return {}; },
      check: () => hits >= 3 },
  ];
  LESSONS.forEach((l, i) => sign(AR(i + 1) + ' ' + l.ico + ' ' + l.name, -3.2, l.start[1] + 2.6, l.start[2] + 1.6));

  /* ---------- 🖐️ الواجهة: بطاقة الدرس + يد شفافة فوق الأزرار ---------- */
  const ui = document.createElement('div'); ui.id = 'dojoUI'; ui.innerHTML = `
    <div class="dj-card"><div class="dj-dots"></div><div class="dj-mode"></div><div class="dj-txt"></div>
      <div class="dj-btns"><button class="dj-again">👀 شوف مرة ثانية</button><button class="dj-skip">تخطّي التدريب ⏭</button></div></div>
    <div class="dj-ok">✅</div>
    <div class="dj-joy"><i></i></div><div class="dj-hand">👆</div><div class="dj-swipe">👆</div>`;
  document.body.appendChild(ui);
  const $u = (s) => ui.querySelector(s);
  const dots = () => { $u('.dj-dots').innerHTML = LESSONS.map((l, i) => `<span class="${i < idx ? 'ok' : i === idx ? 'on' : ''}">${i < idx ? '✓' : l.ico}</span>`).join(''); };

  let why = '', idx = 0, mode = 'intro', demoOn = false, t = 0, st = {}, ds = {}, fails = 0, idle = 0, okT = 0, ghost = { latch: {} };
  const G0 = () => Gm();
  function setCard() {
    const l = LESSONS[idx]; dots();
    $u('.dj-mode').innerHTML = mode === 'see' ? `<b>👀 شوف</b> — الدرس ${AR(idx + 1)} من ${AR(LESSONS.length)}: ${l.ico} ${l.name}` : `<b>🎮 دورك!</b> — ${l.ico} ${l.name}`;
    $u('.dj-txt').textContent = mode === 'see' ? (touch ? l.see : l.see_k) : l.doit;
    ui.classList.toggle('see', mode === 'see'); ui.classList.toggle('do', mode === 'do');
  }
  const place = (l) => { const [x, y, z, yaw] = l.start; const G = G0(); G.tp(new V(x, y, z), yaw); G.cam.pitch = 0.3; };
  function begin(i, see = true) {
    idx = i; const l = LESSONS[idx]; t = 0; st = {}; ds = {}; idle = 0; fails = 0; hits = 0; place(l); showRing(l.goal && new V(...l.goal));
    if (idx === 6) resetCarry(); setBarrier(idx <= 6);
    mode = see ? 'see' : 'do'; demoOn = see; ghost = { latch: {} }; const G = G0(); G.demo = see ? () => { const o = { ...(ghost.inp || {}), jumpP: false, atkP: false, actP: false, ...ghost.latch }; ghost.latch = {}; return o; } : null; setCard();
  }
  function startDo() { demoOn = false; const G = G0(); G.demo = null; ghost = { latch: {} }; t = 0; st = {}; hits = 0; if (idx === 6) resetCarry(); place(LESSONS[idx]); mode = 'do'; setCard(); L.tone && L.tone(660, 0.25); }
  function pass() {
    L.sfx && L.sfx('checkpoint'); const G = G0(); G.sparks && G.sparks.emit(P().pos.clone().add(new V(0, 1, 0)), { color: 0xfde047, count: 40, speed: 6, life: 0.8, size: 0.35 });
    ui.classList.add('ok'); okT = 1.3; mode = 'wait';
  }
  function finish() {
    showRing(null); mode = 'end'; idx = LESSONS.length; ui.classList.remove('see', 'do'); ui.classList.add('end'); dots(); $u('.dj-skip').textContent = '🌀 ساحة البوابات'; try { localStorage.setItem(DONE_KEY, '1'); } catch (e) {}
    $u('.dj-mode').innerHTML = '<b>🎓 تخرّجت من ساحة التدريب!</b>'; $u('.dj-txt').textContent = 'تعلّمت الأساس. ادخل البوابة الخضرا 🟢 قدّامك وابدأ مغامرتك — وكل عالم يعلّمك شي جديد.';
    const G = G0(); G.tp(new V(0.8, 3.6, 55.2), 0);
  }
  $u('.dj-again').onclick = (e) => { e.stopPropagation(); if (mode === 'do' || mode === 'see') begin(idx, true); };
  $u('.dj-skip').onclick = (e) => { e.stopPropagation(); const G = G0(); G.demo = null; try { localStorage.setItem(DONE_KEY, '1'); } catch (er) {} G.go('hub'); };
  ['pointerdown', 'touchstart'].forEach((ev) => ui.querySelector('.dj-card').addEventListener(ev, (e) => e.stopPropagation()));

  // 👆 اليد الشفافة: تتحرك فوق العصا/الزر الحقيقي (على الجوال)، أو تنوّر المفتاح بالكيبورد
  const rectOf = (id) => { const e = document.getElementById(id); if (!e || !e.offsetParent) return null; const r = e.getBoundingClientRect(); return r.width ? r : null; };
  function drawGhost(o, dt) {
    const jo = $u('.dj-joy'), hd = $u('.dj-hand'), sw = $u('.dj-swipe');
    const showJ = touch && demoOn && o.joy; jo.classList.toggle('on', !!showJ);
    if (showJ) { const jh = document.querySelector('.joyhint'), r0 = jh && jh.offsetParent ? jh.getBoundingClientRect() : null, h = r0 ? { x: r0.left + r0.width / 2, y: r0.top + r0.height / 2 } : joyHome(); jo.style.left = h.x + 'px'; jo.style.top = h.y + 'px'; jo.firstChild.style.transform = `translate(${o.joy[0] * 34}px, ${-o.joy[1] * 34}px)`; }
    if (o.tap) ghost.tapT = 0.45, ghost.tapId = o.tap; ghost.tapT = Math.max(0, (ghost.tapT || 0) - dt);
    const r = touch && demoOn && ghost.tapT > 0 && rectOf(ghost.tapId); hd.classList.toggle('on', !!r);
    if (r) { hd.style.left = r.left + r.width / 2 + 'px'; hd.style.top = r.top + r.height / 2 + 'px'; hd.classList.toggle('press', ghost.tapT > 0.25); const b = document.getElementById(ghost.tapId); b && b.classList.toggle('djPulse', true); setTimeout(() => b && b.classList.remove('djPulse'), 260); }
    sw.classList.toggle('on', !!(touch && demoOn && o.swipe));
    // 🎮 دورك: الزر المطلوب ينبض عشان تعرف وينه
    const need = mode === 'do' && LESSONS[idx] && LESSONS[idx].ghost; ['jumpBtn', 'atkBtn', 'actBtn'].forEach((id) => { const b = document.getElementById(id); b && b.classList.toggle('djNeed', need === id); });
  }

  /* ---------- ⏱️ التحديث (كل خطوة فيزياء، يوقف مع الإيقاف) ---------- */
  L.anim.push((dt) => {
    const p = P(), G = G0(); if (!p || !G) return;
    wob *= Math.pow(0.02, dt); dbody.rotation.x = Math.sin(L.t * 18) * wob * 0.35; dbody.rotation.z = Math.cos(L.t * 13) * wob * 0.2;
    ring.scale.setScalar(1 + Math.sin(L.t * 4) * 0.08); bmat.opacity = 0.12 + Math.sin(L.t * 3) * 0.06;
    // 🥊 ضربة على الدمية = حالة «ضرب» جديدة وأنت قريب ووجهك لها
    const atk = p.state === 'attack', dd = Math.hypot(dummy.position.x - p.pos.x, dummy.position.z - p.pos.z);
    const cb = p.combo; if (atk && (!wasAtk || cb !== lastCb) && dd < 1.9 && Math.abs(p.pos.y - dummy.position.y) < 1.2) { hits++; wob = 1; L.sfx && L.sfx('hit'); G.sparks && G.sparks.emit(dummy.position.clone().add(new V(0, 1.4, 0)), { color: 0xffe2a8, count: 16, speed: 4, life: 0.4 }); if (mode === 'do' && hits < 3) G.say && G.say('🥊 ' + AR(hits) + '/٣'); }
    wasAtk = atk; lastCb = cb;
    if (mode === 'end' && p.pos.y < 0.5) G.tp(new V(0.8, 3.6, 55.2), 0); /* بعد التخرّج: لو طحت ترجع جنب البوابة */
    if (mode === 'intro' || mode === 'end') { drawGhost({}, dt); return; }
    if (mode === 'wait') { okT -= dt; if (okT <= 0) { ui.classList.remove('ok'); if (idx + 1 < LESSONS.length) begin(idx + 1, true); else finish(); } drawGhost({}, dt); return; }
    t += dt; const l = LESSONS[idx];
    // طحت؟ نرجّعك لبداية الدرس
    if (p.pos.y < l.start[1] - 3.5) { fails++; place(l); if (mode === 'do') { G.say && G.say(fails >= 2 ? '😉 طحت! شوف مرة ثانية لو تبي (زر 👀) — وجرّب' : '😉 طحت! جرّب مرة ثانية'); } else { why = 'fell'; begin(idx, false); } st = {}; return; }
    if (mode === 'see') {
      const o = l.demo(t, p, G, ds, dt) || {};
      if (l.goal && p.onGround && Math.hypot(p.pos.x - l.goal[0], p.pos.z - l.goal[2]) < 1.0 && Math.abs(p.pos.y - l.goal[1]) < 0.6) ds.arrived = true;
      if (ds.arrived) { o.iy = 0; o.ix = 0; delete o.joy; } /* وصل الحلقة: يوقف (مثل اللاعب) */
      ghost.inp = o; for (const k of ['jumpP', 'atkP', 'actP']) if (o[k]) ghost.latch[k] = true; drawGhost(o, dt);
      const reached = l.goal && Math.hypot(p.pos.x - l.goal[0], p.pos.z - l.goal[2]) < 1.1 && Math.abs(p.pos.y - l.goal[1]) < 1.3 && p.onGround;
      if (o.done || reached && (ds.hold = (ds.hold || 0) + dt) > 0.5 || t > 9) { why = o.done ? 'done' : reached ? 'goal' : 'timeout'; startDo(); }
      return;
    }
    drawGhost({}, dt);
    const moving = Math.hypot(p.vel.x, p.vel.z) > 0.3; idle = moving ? 0 : idle + dt;
    if (idle > 9 && !st.nudge) { st.nudge = 1; G.say && G.say('💡 محتار؟ اضغط «👀 شوف مرة ثانية» فوق'); ui.classList.add('nudge'); setTimeout(() => ui.classList.remove('nudge'), 2500); }
    const ok = l.check ? l.check(p, st, G) : Math.hypot(p.pos.x - l.goal[0], p.pos.z - l.goal[2]) < 1.1 && Math.abs(p.pos.y - l.goal[1]) < 1.3;
    if (ok) pass();
  });

  // البداية: بطاقة شرح توقّف اللعبة، وبعدها أول درس «شوف»
  setTimeout(() => {
    const G = G0(); if (!G) return;
    G.guide && G.guide({ id: 'dojo_intro', ico: '🎓', title: 'أهلاً في «ساحة التدريب»!', short: '🎓 ساحة التدريب: شوف ← سوّها',
      lines: ['كل درس فيه خطوتين:', '👀 شوف: البطل يسوّيها قدّامك، واليد الشفافة تبيّن لك وش تضغط.', '🎮 دورك: ترجع لبداية الدرس وتسويها أنت.', '٨ دروس قصيرة، كل واحد أصعب شوي من اللي قبله. تقدر تتخطّى التدريب بأي وقت.'] });
    begin(0, true);
  }, 400);
  L.dojo = { get why() { return why; }, get idx() { return idx; }, get mode() { return mode; }, begin, startDo, get hits() { return hits; }, lessons: LESSONS };
  (L.onDispose = L.onDispose || []).push(() => { const G = G0(); if (G) G.demo = null; ui.remove(); ['jumpBtn', 'atkBtn', 'actBtn'].forEach((id) => { const b = document.getElementById(id); b && b.classList.remove('djNeed', 'djPulse'); }); });
  return cfg;
}
