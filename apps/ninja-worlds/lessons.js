// 🎓 محرّك الدروس «شوف ← سوّها» (مشترك: «ساحة التدريب» و«تدريب البقاء»)
// كل درس: ١) 👀 شوف — اللعبة تحرّك البطل بنفسها (G.demo) ويد شفافة فوق الزر الحقيقي
//          ٢) 🎮 دورك — نرجّع اللاعب لبداية الدرس ويسويها هو، والزر المطلوب ينبض.
// الدرس: { ico, name, start:[x,y|null,z,yaw], goal:[x,y,z]|null, see, see_k, doit, ghost, demo(t,p,G,s,dt), check(p,st,G), setup(see), fallY }
//   ghost/tap: رقم زر (id) أو دالة ترجع عنصر (مثل زر بالشنطة)
import { padWords, padOn } from './pad-play.js';
import * as THREE from 'three';
import { home as joyHome } from './controls.js';

const V = THREE.Vector3;
export const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
export const steerTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
/* 🤖 للعروض: يلف الكاميرا للهدف ويمشي له، ويوقف لما يقرّب */
export function walkTo(p, G, to, near = 1, turn = 0.12) {
  const ya = steerTo(p.pos, to), d = Math.hypot(to.x - p.pos.x, to.z - p.pos.z);
  G.cam.yaw += Math.atan2(Math.sin(ya - G.cam.yaw), Math.cos(ya - G.cam.yaw)) * turn;
  const off = Math.abs(Math.atan2(Math.sin(ya - G.cam.yaw), Math.cos(ya - G.cam.yaw)));
  return d < near ? null : { iy: off > 1.2 ? 0.3 : 1, joy: [0, 1] };
}

export function runLessons(L, o) {
  const LESSONS = o.lessons, touch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
  const P = () => L.player, G0 = () => L.player && L.player.g;
  const yOf = (l) => (l.start[1] != null ? l.start[1] : L.terrain ? L.terrain.h(l.start[0], l.start[2]) + 0.05 : 0);

  /* 🎯 حلقة الهدف */
  const ringG = new THREE.Group(); L.add(ringG); ringG.userData.dyn = true; ringG.userData.nobatch = true;
  const rmat = new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.9, depthWrite: false }); rmat.userData.own = true;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.07, 8, 40), rmat); ring.rotation.x = Math.PI / 2; ring.position.y = 0.06; ringG.add(ring);
  const bmat = new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide }); bmat.userData.own = true;
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 5, 24, 1, true), bmat); beam.position.y = 2.5; ringG.add(beam);
  ringG.visible = false;
  const showRing = (pt) => { if (!pt) { ringG.visible = false; return; } ringG.visible = true; ringG.position.copy(pt); };

  /* 🖐️ الواجهة */
  const ui = document.createElement('div'); ui.id = 'dojoUI'; ui.innerHTML = `
    <div class="dj-card"><div class="dj-dots"></div><div class="dj-mode"></div><div class="dj-txt"></div>
      <div class="dj-btns"><button class="dj-again">👀 شوف مرة ثانية</button><button class="dj-skip">تخطّي التدريب ⏭</button></div></div>
    <div class="dj-ok">✅</div>
    <div class="dj-joy"><i></i></div><div class="dj-hand">👆</div><div class="dj-swipe">👆</div>`;
  document.body.appendChild(ui);
  const $u = (s) => ui.querySelector(s);
  let why = '', idx = 0, mode = 'intro', demoOn = false, t = 0, st = {}, ds = {}, fails = 0, idle = 0, okT = 0, ghost = { latch: {} };
  const dots = () => { $u('.dj-dots').innerHTML = LESSONS.map((l, i) => `<span class="${i < idx ? 'ok' : i === idx ? 'on' : ''}">${i < idx ? '✓' : l.ico}</span>`).join(''); };
  function setCard() {
    const l = LESSONS[idx]; dots();
    $u('.dj-mode').innerHTML = mode === 'see' ? `<b>👀 شوف</b> — الدرس ${AR(idx + 1)} من ${AR(LESSONS.length)}: ${l.ico} ${l.name}` : `<b>🎮 دورك!</b> — ${l.ico} ${l.name}`;
    $u('.dj-txt').textContent = padWords(mode === 'see' ? (touch && !padOn() ? l.see : l.see_k || l.see) : l.doit);
    ui.classList.toggle('see', mode === 'see'); ui.classList.toggle('do', mode === 'do');
  }
  const place = (l) => { const G = G0(); const p = P(); if (p) { p.prone = false; p.lockProne = false; } G.tp(new V(l.start[0], yOf(l), l.start[2]), l.start[3]); G.cam.pitch = 0.3; };
  const demoFn = () => { const r = { ...(ghost.inp || {}), jumpP: false, atkP: false, actP: false, proneP: false, ...ghost.latch }; ghost.latch = {}; return r; };
  function begin(i, see = true) {
    idx = i; const l = LESSONS[idx]; t = 0; st = {}; ds = {}; idle = 0; fails = 0; place(l); showRing(l.goal && new V(l.goal[0], l.goal[1] != null ? l.goal[1] : L.terrain.h(l.goal[0], l.goal[2]), l.goal[2]));
    o.onBegin && o.onBegin(idx, see); l.setup && l.setup(see, st);
    mode = see ? 'see' : 'do'; demoOn = see; ghost = { latch: {} }; G0().demo = see ? demoFn : null; setCard();
  }
  function startDo() { const l = LESSONS[idx]; demoOn = false; G0().demo = null; ghost = { latch: {} }; t = 0; st = {}; o.onBegin && o.onBegin(idx, false); place(l); l.setup && l.setup(false, st); mode = 'do'; setCard(); L.tone && L.tone(660, 0.25); }
  function pass() {
    L.sfx && L.sfx('checkpoint'); const G = G0(); G.sparks && G.sparks.emit(P().pos.clone().add(new V(0, 1, 0)), { color: 0xfde047, count: 40, speed: 6, life: 0.8, size: 0.35 });
    ui.classList.add('ok'); okT = 1.3; mode = 'wait';
  }
  function finish() {
    showRing(null); mode = 'end'; idx = LESSONS.length; ui.classList.remove('see', 'do'); ui.classList.add('end'); dots(); try { localStorage.setItem(o.key, '1'); } catch (e) {}
    $u('.dj-skip').textContent = o.end.btn; $u('.dj-mode').innerHTML = '<b>' + o.end.title + '</b>'; $u('.dj-txt').textContent = o.end.text;
    o.onFinish && o.onFinish();
  }
  $u('.dj-again').onclick = (e) => { e.stopPropagation(); if (mode === 'do' || mode === 'see') begin(idx, true); };
  $u('.dj-skip').onclick = (e) => { e.stopPropagation(); const G = G0(); G.demo = null; try { localStorage.setItem(o.key, '1'); } catch (er) {} G.go(mode === 'end' ? o.end.to : o.skipTo); };
  ['pointerdown', 'touchstart'].forEach((ev) => $u('.dj-card').addEventListener(ev, (e) => e.stopPropagation()));

  /* 👆 اليد الشفافة فوق العصا/الزر الحقيقي */
  const elOf = (g) => (typeof g === 'function' ? g() : typeof g === 'string' ? document.getElementById(g) : null);
  const rectOf = (g) => { const e = elOf(g); if (!e || !e.offsetParent) return null; const r = e.getBoundingClientRect(); return r.width ? r : null; };
  let needEl = null;
  function drawGhost(g, dt) {
    const jo = $u('.dj-joy'), hd = $u('.dj-hand'), sw = $u('.dj-swipe');
    const showJ = touch && demoOn && g.joy; jo.classList.toggle('on', !!showJ);
    if (showJ) { const jh = document.querySelector('.joyhint'), r0 = jh && jh.offsetParent ? jh.getBoundingClientRect() : null, h = r0 ? { x: r0.left + r0.width / 2, y: r0.top + r0.height / 2 } : joyHome(); jo.style.left = h.x + 'px'; jo.style.top = h.y + 'px'; jo.firstChild.style.transform = `translate(${g.joy[0] * 34}px, ${-g.joy[1] * 34}px)`; }
    if (g.tap) { ghost.tapT = 0.5; ghost.tapId = g.tap; } ghost.tapT = Math.max(0, (ghost.tapT || 0) - dt);
    const r = demoOn && ghost.tapT > 0 && rectOf(ghost.tapId); hd.classList.toggle('on', !!r);
    if (r) { hd.style.left = r.left + r.width / 2 + 'px'; hd.style.top = r.top + r.height / 2 + 'px'; hd.classList.toggle('press', ghost.tapT > 0.28); const b = elOf(ghost.tapId); if (b) { b.classList.add('djPulse'); setTimeout(() => b.classList.remove('djPulse'), 260); } }
    sw.classList.toggle('on', !!(touch && demoOn && g.swipe));
    // 🎮 دورك: الزر المطلوب ينبض
    const want = mode === 'do' && LESSONS[idx] && LESSONS[idx].ghost !== 'joy' && LESSONS[idx].ghost !== 'swipe' ? elOf(LESSONS[idx].ghost) : null;
    if (want !== needEl) { needEl && needEl.classList.remove('djNeed'); want && want.classList.add('djNeed'); needEl = want; }
  }

  /* ⏱️ كل خطوة فيزياء (يوقف مع الإيقاف وبطاقات الشرح) */
  L.anim.push((dt) => {
    const p = P(), G = G0(); if (!p || !G) return;
    ring.scale.setScalar(1 + Math.sin(L.t * 4) * 0.08); bmat.opacity = 0.12 + Math.sin(L.t * 3) * 0.06;
    o.tick && o.tick(p, G, dt, mode);
    if (mode === 'intro' || mode === 'end') { drawGhost({}, dt); return; }
    if (mode === 'wait') { okT -= dt; if (okT <= 0) { ui.classList.remove('ok'); if (idx + 1 < LESSONS.length) begin(idx + 1, true); else finish(); } drawGhost({}, dt); return; }
    t += dt; const l = LESSONS[idx];
    if (p.hp < p.maxHp && o.noHurt) p.hp = p.maxHp; // بالتدريب ما تموت
    if (p.pos.y < (l.fallY != null ? l.fallY : yOf(l) - 3.5)) { fails++; place(l); if (mode === 'do') G.say && G.say(fails >= 2 ? '😉 طحت! شوف مرة ثانية لو تبي (زر 👀) — وجرّب' : '😉 طحت! جرّب مرة ثانية'); else { why = 'fell'; startDo(); } st = {}; return; }
    if (mode === 'see') {
      const g = l.demo(t, p, G, ds, dt) || {};
      if (l.goal && p.onGround && Math.hypot(p.pos.x - l.goal[0], p.pos.z - l.goal[2]) < 1.0 && (l.goal[1] == null || Math.abs(p.pos.y - l.goal[1]) < 0.6)) ds.arrived = true;
      if (ds.arrived) { g.iy = 0; g.ix = 0; delete g.joy; } /* وصل الحلقة: يوقف */
      ghost.inp = g; for (const k of ['jumpP', 'atkP', 'actP', 'proneP']) if (g[k]) ghost.latch[k] = true; drawGhost(g, dt);
      const reached = l.goal && Math.hypot(p.pos.x - l.goal[0], p.pos.z - l.goal[2]) < 1.1 && (l.goal[1] == null || Math.abs(p.pos.y - l.goal[1]) < 1.3) && p.onGround;
      if (g.done || reached && (ds.hold = (ds.hold || 0) + dt) > 0.5 || t > (l.maxT || 9)) { why = g.done ? 'done' : reached ? 'goal' : 'timeout'; startDo(); }
      return;
    }
    drawGhost({}, dt);
    const moving = Math.hypot(p.vel.x, p.vel.z) > 0.3; idle = moving ? 0 : idle + dt;
    if (idle > (l.idleT || 9) && !st.nudge) { st.nudge = 1; G.say && G.say('💡 محتار؟ اضغط «👀 شوف مرة ثانية» فوق'); ui.classList.add('nudge'); setTimeout(() => ui.classList.remove('nudge'), 2500); }
    const ok = l.check ? l.check(p, st, G) : Math.hypot(p.pos.x - l.goal[0], p.pos.z - l.goal[2]) < 1.1 && (l.goal[1] == null || Math.abs(p.pos.y - l.goal[1]) < 1.3);
    if (ok) pass();
  });

  setTimeout(() => { const G = G0(); if (!G || L.dead) return; if (o.intro) G.guide && G.guide(o.intro); begin(0, true); }, 400);
  const api = { get why() { return why; }, get idx() { return idx; }, get mode() { return mode; }, begin, startDo, lessons: LESSONS };
  (L.onDispose = L.onDispose || []).push(() => { const G = G0(); if (G) G.demo = null; ui.remove(); needEl && needEl.classList.remove('djNeed'); });
  return api;
}
