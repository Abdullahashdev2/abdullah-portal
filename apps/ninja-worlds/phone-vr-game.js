/* 🥽 اللعبة كلها داخل نظارة الجوال: كل العوالم من عيون البطل (أو من وراه)، بدون يد تحكم.
   المحرّك المشترك (العدسة، الراس، النظر، الأزرار، الإعدادات) بـ ../shared/phone-vr.js، والقوائم هي نفس لوحة النظارة (vr-ui.js).
   هنا الربط باللعبة: وين العين، وش تحت النظر، المشي والقفز التلقائي، الأزرار السريعة، وصفحة العوالم.
   ما يتغيّر شي من فيزياء اللعبة: نعطيها نفس إدخال العصا والأزرار (setVirt و vin)، والوقت dt بالثواني مثل كل شي. */
import * as THREE from 'three';
import { autoGo } from '../shared/vr-shell.js';
import { PhoneVR, AR, clamp, ease, wrapA } from '../shared/phone-vr.js';
import { createVrUi } from './vr-ui.js';
import { padKeys } from './pad-play.js';
import { worldList } from './world-list.js';
export { worldList };

const V3 = THREE.Vector3;
const CAR = [8, 12, 17], SPD = [0.5, 0.75, 1], SPD_NM = ['هادي', 'عادي', 'سريع'];
const TP = { dist: 3.8, rise: 0.62, dead: 0.55 }; /* من ورا البطل: البعد والارتفاع، وكم تلف راسك قبل ما يلف المنظر معك */
const JUMP_UP = 2.2, CLIMB_UP = 5.6, GAP = 5.4, DROP = 4.2; /* أمتار: أعلى قفزة، أعلى جدار نطلعه، أوسع فراغ ننطه، أعمق نزلة عادية */
const strip = (t) => String(t || '').replace(/[\p{Extended_Pictographic}\uFE0F\u200D\u20E3✋]/gu, '').replace(/\s+/g, ' ').trim();
export function initPhoneVR(VR, ctx) {
  const g = ctx.game, cam = ctx.cam, scene = ctx.scene;
  const S = { mode: 'fp', cfg: { turn: '30', vig: 'light' }, pads: 0, autoFwd: false }; /* للوحة vr-ui */
  const M = { walk: false, goal: null, page: 0, ry: 0, eye: new V3(), anc: new V3(), eh: 1.6, dist: 1, occ: 1, occT: 0, yaw: null, blockT: 0, tryT: 0, tries: 0, jumpT: 0, stuckT: 0, bestD: 1e9, atkT: 0, spd: 0, fx: 0, fT: 0, rewT: 0, tick: 0, fp: null, edge: false, snap: true, slowT: 0 };
  const virt = { mx: 0, my: 0, jumpH: false, rollH: false }, rc = new THREE.Raycaster(), t0 = new V3(), t1 = new V3(), up = new V3(0, 1, 0), nrm = new V3(), nm3 = new THREE.Matrix3(), floorHit = { k: 'floor', dw: 1, d: 2, p: new V3() }, tgtHit = { k: 'go', dw: 1, d: 2, id: '', t: null };
  let core = null, ui = null, saved = null, ring = null, tg = [], tgN = 0;
  const P = () => ctx.player, L = () => ctx.level;
  const modal = () => !!(ctx.guideOn || ctx.menu.active() || ctx.paused || g.loading);
  const fp = () => S.mode === 'fp' && !(P() && P().driving), CM = () => g.calm; /* 🌿 CM() = وضع التأمّل لو شغّال */

  /* ---------- وين العين؟ ---------- */
  function hideHead(on) {
    const h = ctx.hero, sk = ctx.skin; if (h && h.head) h.head.visible = !on;
    if (on && ctx.scarf && ctx.scarf.mesh) ctx.scarf.mesh.visible = false;
    if (sk && sk.active && sk.bn && sk.bn.Head) sk.bn.Head.scale.setScalar(on ? 1e-3 : sk.headS || 1);
  }
  function headY() { const h = ctx.hero, sk = ctx.skin, b = sk && sk.active && sk.bn && sk.bn.Head ? sk.bn.Head : h && h.head; if (!b) return 1.6; b.getWorldPosition(t0); return clamp(t0.y + 0.06 - P().pos.y, 0.25, 2.1); }
  function eyeFP(dt) {
    const p = P(), st = p.state, hy = core.hy, still = st === 'ground' || st === 'air' || st === 'attack' || st === 'charge' || st === 'wallrun' || st === 'glide' || st === 'spin' || st === 'slam';
    /* وقفة ومشي وقفز: عين ثابتة ما تهتز مع الحركة. باقي الأوضاع (سباحة، تعلّق، انبطاح) نلحق راس الجسم بهدوء */
    const want = p.rest || p.restK > 0.5 ? (p.restL > 0.4 ? 0.42 : 0.98) : p.prone ? 0.5 : st === 'roll' ? 1.05 : still ? 1.6 : headY(); M.eh = M.snap ? want : M.eh + (want - M.eh) * ease(st === 'roll' ? 9 : 5, dt);
    /* العين قدّام الرقبة، وتطلع قدّام أكثر وأنت تطالع تحت (وإلا تشوف داخل الياقة) */
    const f = 0.1 + 0.14 * clamp(-core.hp / 1.1, 0, 1), y = p.pos.y + M.eh;
    /* الدرج والحواف الصغيرة: الارتفاع يتبع بنعومة على الأرض بس */
    M.fy = M.snap || !p.onGround || Math.abs(y - M.fy) > 0.9 ? y : M.fy + (y - M.fy) * ease(14, dt);
    /* منسدح: راسك ورا على المخدّة، مو فوق الحوض (وإلا جسمك يغطّي السما) */
    const b = p.restL > 0 ? 0.74 * p.restL * p.restL * (3 - 2 * p.restL) : 0; M.eye.set(p.pos.x + Math.sin(hy) * f * (1 - b) - Math.sin(p.yaw) * b, M.fy, p.pos.z + Math.cos(hy) * f * (1 - b) - Math.cos(p.yaw) * b);
  }
  function eyeTP(dt) {
    const p = P(), A = M.anc, car = !!p.driving, far = car ? 7.2 : TP.dist, R = car ? 0 : 0.5;
    if (M.snap || A.distanceToSquared(p.pos) > 900) { A.copy(p.pos); M.ry = car ? p.driving.yaw : core.hy; M.dist = 1; }
    const dx = p.pos.x - A.x, dz = p.pos.z - A.z, d = Math.hypot(dx, dz); if (d > R) { const k = (1 - R / d) * (car ? 1 : ease(12, dt)); A.x += dx * k; A.z += dz * k; }
    if (p.onGround || Math.abs(p.pos.y - A.y) > 2.2) A.y += clamp((p.pos.y - A.y) * ease(5, dt), -8 * dt, 8 * dt);
    /* المنظر ثابت وراك لين تلف راسك بوضوح أو تمشي، فما تدور الدنيا من كل حركة راس */
    const w = car ? p.driving.yaw : core.hy, e = wrapA(w - M.ry), lim = car ? 0 : M.spd > 0.6 ? 0.12 : TP.dead; if (Math.abs(e) > lim) M.ry = wrapA(M.ry + (e - Math.sign(e) * lim) * ease(car ? 2.4 : 3, dt));
    const sx = Math.sin(M.ry), sz = Math.cos(M.ry), hgt = car ? 3 : 1.35 + far * TP.rise * 0.55;
    if (--M.occT <= 0) { M.occT = 4; M.occ = 1; const ms = L() && L().camMeshes; if (ms && ms.length) { t0.set(A.x, A.y + 1.35, A.z); t1.set(A.x - sx * far, A.y + hgt, A.z - sz * far).sub(t0); const len = t1.length(); t1.multiplyScalar(1 / len); rc.set(t0, t1); rc.far = len + 0.3; const h = rc.intersectObjects(ms, false)[0]; if (h) M.occ = clamp((h.distance - 0.35) / len, 0.22, 1); } }
    M.dist = M.snap ? M.occ : M.dist + (M.occ - M.dist) * ease(M.occ < M.dist ? 12 : 1.6, dt); const k = M.dist;
    M.eye.set(A.x - sx * far * k, A.y + 1.35 + (hgt - 1.35) * k, A.z - sz * far * k);
    if (L() && L().terrain) { const h = L().terrain.h(M.eye.x, M.eye.z) + 0.5; if (M.eye.y < h) M.eye.y = h; }
  }

  /* ---------- الأرض قدّامك (نفس صناديق فيزياء اللعبة) ---------- */
  function top(x, z, hi, lo, hold) {
    const lv = L(); let y = -1e9; if (!lv) return y;
    for (const b of lv.nearR(x, z, 0.6)) { if (!b.active || b.hiddenRoof || (hold && !b.ledge && !b.run && b.max.y > hold) || x < b.min.x || x > b.max.x || z < b.min.z || z > b.max.z) continue; if (b.max.y <= hi && b.max.y >= lo && b.max.y > y) y = b.max.y; }
    if (lv.terrain) { const h = lv.terrain.h(x, z); if (h <= hi && h >= lo && h > y) y = h; }
    return y;
  }
  /* نمشي باتجاه (fx, fz): نقفز لوحدنا فوق الحواف والفراغات، ونوقف عند حافة ما بعدها أرض */
  function assist(fx, fz, dt) {
    const p = P(), y = p.pos.y, st = p.state, sp = Math.hypot(p.vel.x, p.vel.z); let go = true;
    M.jumpT = Math.max(0, M.jumpT - dt); M.tryT = Math.max(0, M.tryT - dt);
    if (st === 'swim') { /* بالموية: طالع فوق تطلع، وطالع تحت تغوص. ولو الشط قدّامك تطلع عليه */
      const wall = top(p.pos.x + fx * 0.9, p.pos.z + fz * 0.9, y + 3.2, y + 0.2) > -1e8; virt.jumpH = core.hp > 0.28 || (wall && core.hp > -0.3); virt.rollH = core.hp < -0.42; if (wall && sp < 0.6 && M.tryT <= 0) { ctx.vin.jump++; M.tryT = 0.9; } return true;
    }
    if (st === 'fly') { virt.jumpH = core.hp > 0.22; virt.rollH = core.hp < -0.42; return true; }
    if (st === 'swing') { if (p.st.th > 0.55 && p.st.om > 0 && M.tryT <= 0) { ctx.vin.jump++; M.tryT = 0.6; } return true; }
    if (st !== 'ground' || !p.onGround) { virt.jumpH = p.vel.y > 0 && M.jumpT > 0; return true; }
    if (p.prone) return true;
    /* حافة؟ نشوف الأرض قدّامك بمسافة على قد سرعتك */
    const near = 0.42 + sp * 0.05, g0 = top(p.pos.x + fx * near, p.pos.z + fz * near, y + 0.6, y - DROP); M.edge = false;
    if (g0 < -1e8 || g0 < y - 1.1) {
      let land = false; for (let d = 1.7; d <= GAP && !land; d += 0.45) { const h = top(p.pos.x + fx * d, p.pos.z + fz * d, y + 1.7, y - 3.2); if (h > -1e8 && (h > y - 1.1 || g0 < -1e8)) land = true; }
      if (land) { if (sp > 2.2 && M.tryT <= 0) { ctx.vin.jump++; M.jumpT = 0.5; M.tryT = 0.5; } else if (sp <= 2.2 && g0 < -1e8) go = sp < 1.6; }
      else if (g0 < -1e8) { const w = g.waterAt(t0.set(p.pos.x + fx * 0.9, y - 1.2, p.pos.z + fz * 0.9)); if (!w) { go = false; M.edge = true; } }
    }
    /* جدار أو حافة عالية قدّامك: قفزة (واللعبة نفسها تتسلّق وتمسك الحافة) */
    if (go && sp < SPD[core.P.spd] * 1.6) M.blockT += dt; else M.blockT = 0;
    if (M.blockT > 0.16 && M.tryT <= 0) {
      const h = Math.max(top(p.pos.x + fx * 0.65, p.pos.z + fz * 0.65, y + CLIMB_UP, y + 0.3, y + 1.7), top(p.pos.x + fx * 1.1, p.pos.z + fz * 1.1, y + CLIMB_UP, y + 0.3, y + 1.7)); /* فوق ١٫٧ م: لازم حافة تنمسك أو جدار ينطلع */
      if (h > y + 0.3 && M.tries < 3) { ctx.vin.jump++; M.jumpT = h > y + JUMP_UP ? 0.1 : 0.5; M.tryT = 1.1; M.tries++; M.blockT = 0; } else if (M.blockT > 2.5) M.tries = 0;
    }
    if (sp > 2) M.tries = 0;
    return go;
  }

  /* ---------- وش حولك ينطالع؟ (بوابات، أغراض، شخصيات، أعداء…) ---------- */
  const add = (k, pos, h, r, far, label, ref, reach, act) => { let o = tg[tgN]; if (!o) o = tg[tgN] = { p: new V3() }; tgN++; o.k = k; o.src = pos; o.h = h; o.p.set(pos.x, pos.y + h, pos.z); o.r = r; o.far = far; o.label = label; o.ref = ref; o.reach = reach; o.act = act; };
  const alive = (e) => e.alive && !e.hidden && e.st !== 'sleep' && e.st !== 'dying' && e.st !== 'dragged';
  function collect() {
    tgN = 0; const lv = L(), p = P(); if (!lv || !p) return;
    if (CM()) { /* 🌿 بالتأمّل: أماكن الجلوس والبوابات والسيارات وبس */
      for (const q of lv.portals || []) if (q.active && g.names[q.to]) add('portal', q.pos, 1.6, 1.35, 60, 'روح للبوابة', q, 1.6, false);
      if (!p.rest) for (const s of CM().spots) add('spot', s.pos, 0.35, 1.1, 60, s.kind === 'lie' ? 'انسدح هنا' : 'اجلس هنا', s, 0.9, true);
      for (const u of lv.usables || []) if (u.calm && !u.off) add('use', u.pos, 1, 0.8, 16, strip(u.label) || 'استخدمه', u, Math.max(0.6, (u.r || 1.5) * 0.7), true);
      if (g.city) { const c = g.cars.nearest(p.pos, 14); if (c && !c.noEnter && !p.driving) add('car', c.pos, 0.8, 1.6, 14, 'اركب', c, 2.6, true); } return;
    }
    for (const q of lv.portals || []) if (q.active) add('portal', q.pos, 1.6, 1.35, 60, 'ادخل البوابة', q, 0.3, false);
    for (const e of g.enemies.list) if (alive(e)) add('enemy', e.pos, e.big ? 1.7 : 1.1, e.big ? 1.3 : 0.8, 22, 'اضربه', e, 1.9, false);
    for (const it of lv.items || []) if (!it.carried && !it.placed) add('item', it.pos, 0, 0.6, 18, 'شيله', it, 1.3, true);
    for (const s of lv.shards || []) if (!s.taken && s.g) add('shard', s.g.position, 0, 0.6, 30, 'خذها', s, 0.3, false);
    for (const u of lv.usables || []) if (!u.off) add('use', u.pos, 1, 0.8, 16, strip(u.label) || 'استخدمه', u, Math.max(0.6, (u.r || 1.5) * 0.7), true);
    for (const n of lv.notes || []) add('note', n.pos, 0.6, 0.5, 14, 'اقرأها', n, 1.2, true);
    for (const n of lv.keypads || []) if (!n.open) add('pad', n.front, 1.2, 0.6, 14, 'الرقم السري', n, 0.9, true);
    for (const n of lv.panels || []) if (!n.done) add('panel', n.front, 1.2, 0.7, 16, strip(n.label) || 'شغّله', n, 0.9, true);
    if (ctx.npcPos) { const n = ctx.npcPos(); if (n) add('npc', n, 1.3, 0.7, 14, 'كلّمه', n, 2, true); }
    if (g.city) { const c = g.cars.nearest(p.pos, 14); if (c && !c.noEnter && !p.driving) add('car', c.pos, 0.8, 1.6, 14, 'اركب', c, 2.6, true); }
  }
  /* الهدف لسا موجود؟ (خذيته، مات، انقفل…) */
  const gone = (o) => { const r = o.ref; return o.k === 'enemy' ? !alive(r) : o.k === 'item' ? r.carried || r.placed : o.k === 'shard' ? r.taken : o.k === 'use' ? r.off : o.k === 'portal' ? !r.active : o.k === 'pad' ? r.open : o.k === 'panel' ? r.done : false; };
  function look(o, dir) {
    if (modal() || (P() && P().driving) || g.cine) return null;
    if (--M.tick > 0) return M.lk; M.tick = 3; M.lk = null;
    collect(); const ms = L() && L().camMeshes; let hd = 40, hit = null; rc.set(o, dir); rc.far = 24;
    if (ms && ms.length) { hit = rc.intersectObjects(ms, false)[0] || null; if (hit) hd = hit.distance; }
    if (!hit && L() && L().terrain && dir.y < -0.02) for (let t = 1; t < 22; t += 0.7) { const x = o.x + dir.x * t, z = o.z + dir.z * t, h = L().terrain.h(x, z); if (o.y + dir.y * t < h) { hd = t; M.terr = true; floorHit.p.set(x, h, z); break; } } else M.terr = false;
    let best = null, bs = 1; for (let i = 0; i < tgN; i++) {
      const q = tg[i]; t0.copy(q.p).sub(o); const a = t0.dot(dir); if (a < 0.4 || a > q.far || a > hd + q.r + 0.8) continue;
      const s = Math.sqrt(Math.max(0, t0.lengthSq() - a * a)) / (q.r + a * 0.018); if (s < bs) { bs = s; best = q; best.a = a; }
    }
    if (best) { tgtHit.t = best; tgtHit.id = best.k + Math.round(best.ref.pos ? best.ref.pos.x * 10 : best.p.x * 10) + ',' + Math.round(best.ref.pos ? best.ref.pos.z * 10 : best.p.z * 10); if (best.k === 'enemy') tgtHit.id = 'enemy' + g.enemies.list.indexOf(best.ref); tgtHit.d = best.a; return (M.lk = tgtHit); }
    if (M.terr && hd < 20) { floorHit.d = hd; return (M.lk = floorHit); }
    if (hit && hd < 20 && hit.face) { nm3.getNormalMatrix(hit.object.matrixWorld); nrm.copy(hit.face.normal).applyMatrix3(nm3).normalize(); if (nrm.y > 0.6) { floorHit.d = hd; floorHit.p.copy(hit.point); return (M.lk = floorHit); } }
    return null;
  }
  function goTo(gz) {
    if (!gz) return; M.walk = false; M.tries = 0; M.stuckT = 0; M.bestD = 1e9;
    if (CM() && P().rest) CM().stand();
    if (gz.k === 'floor') { M.goal = { k: 'floor', p: gz.p.clone(), src: null, reach: 0.35, act: false, ref: null }; showRing(gz.p); }
    else if (gz.k === 'go' && gz.t) { const q = gz.t; M.goal = { k: q.k, p: q.src.clone ? q.src.clone() : new V3(q.src.x, q.src.y, q.src.z), src: q.src, reach: q.reach, act: q.act, ref: q.ref, r: q.r }; showRing(null); }
  }
  function showRing(p) {
    if (!p) { if (ring) ring.visible = false; return; }
    if (!ring) { ring = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.4, 36), new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.85, depthWrite: false, fog: false, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.name = 'pvrGoal'; ring.renderOrder = 5; }
    if (ring.parent !== scene) scene.add(ring); ring.position.set(p.x, p.y + 0.05, p.z); ring.visible = true;
  }
  const halt = () => { M.walk = false; M.goal = null; showRing(null); };

  /* ---------- ⏯ زر واحد ذكي: يسوي الشي المناسب للحظة ---------- */
  const foe = (r) => { const e = g.enemies.nearest(P().pos, r); return e && alive(e) ? e : null; };
  const kindOf = (lb) => (/⚔️/.test(lb) ? 'atk' : /🧗|🦘/.test(lb) ? 'jump' : 'act');
  function what(gz) {
    const p = P(), lb = g.prompt; if (!p) return null;
    if (CM() && !p.driving && p.state !== 'swim' && p.state !== 'fly') { if (p.rest) return { t: 'قم', k: 'act' }; if (CM().near) return { t: CM().near.label, k: 'act' }; if (gz && (gz.k === 'go' || gz.k === 'floor') && !M.walk && !M.goal) return { t: gz.k === 'go' ? gz.t.label : 'روح هنا', k: 'go' }; return p.onGround ? { t: 'اجلس', k: 'act' } : null; }
    if (g.cine) return { t: 'تخطّي', k: 'jump' };
    if (g.stealth.aiming) return { t: 'أطلق', k: 'atk' };
    if (p.driving) return { t: 'انزل', k: 'act' };
    if (lb) return { t: strip(lb.split('•')[0].split('=')[0].split('—')[0]) || 'استخدم', k: kindOf(lb) };
    if (p.state !== 'swim' && p.state !== 'fly' && foe(p.battle ? 5 : 3.4)) return { t: 'اضرب', k: 'atk' };
    if (gz && (gz.k === 'go' || gz.k === 'floor') && !M.walk && !M.goal && p.onGround) return { t: gz.k === 'go' ? gz.t.label : 'روح هنا', k: 'go' };
    return { t: p.state === 'swim' ? 'اطلع' : p.state === 'hang' ? 'اطلع' : 'اقفز', k: 'jump' };
  }
  const PADB = { jump: 'A', atk: 'X', act: 'Y' };
  const padKs = () => { const l = padKeys(true).filter((x) => x[0] !== '⧉' && x[0] !== '☰'); return l.length > 11 ? l.slice(0, 11) : l; };
  function doit(k, gz) { if (k === 'go') goTo(gz); else { ctx.vin[k]++; if (k === 'jump') M.jumpT = 0.5; } }
  /* قدرة العالم (ارجع الوقت، اقلب، لمعة، اوصل): نفس زرها باللعبة */
  function power() {
    const b = document.getElementById('rewBtn'); if (!b) return; const ev = (n) => b.dispatchEvent(new PointerEvent(n, { bubbles: false, cancelable: true, pointerId: 1 }));
    const hold = !/flipmode|lumimode|waslmode/.test(document.body.className); if (hold && M.rewT > 0) { M.rewT = 0; ev('pointerup'); return; }
    ev('pointerdown'); if (hold) M.rewT = 3.5; else ev('pointerup');
  }
  function extra() {
    const p = P(), lv = L(), lb = g.prompt; if (!p || !lv) return null;
    if (g.stealth.aiming) return { k: 'v:atk', t: '🔫 أطلق' };
    if (p.driving) return { k: 'v:act', t: '🚪 انزل' };
    if (lb) { const w = what(null); return { k: 'v:' + w.k, t: w.t.slice(0, 18) }; }
    if (p.state === 'fly') return { k: 'v:fly', t: '🕊️ اهبط' };
    if (foe(6)) return { k: 'v:atk', t: '⚔️ اضرب' };
    if (lv.ropeNow || p.state === 'rope') return { k: 'v:rope', t: p.state === 'rope' ? '🪝 اترك' : '🪝 خطّاف' };
    if (document.body.classList.contains('rewmode')) { const b = document.querySelector('#rewBtn small'); return { k: 'pow', t: '✨ ' + (M.rewT > 0 ? 'وقّف' : strip(b && b.textContent) || 'القدرة') }; }
    if (g.stealth.on) return { k: 'v:aim', t: '🔫 صوّب' };
    if (g.flyOK && p.canFly()) return { k: 'v:fly', t: '🕊️ طِر' };
    return { k: 'moves', t: '🤸 حركات' };
  }

  /* ---------- مدخلات البطل كل فريم (قبل المحاكاة) ---------- */
  function drive(dt) {
    virt.mx = virt.my = 0; virt.jumpH = virt.rollH = false; const p = P(); if (!p) return; M.spd = Math.hypot(p.vel.x, p.vel.z);
    if (M.rewT > 0 && (M.rewT -= dt) <= 0) { M.rewT = 0.001; power(); }
    if (modal() || core.cd > 0) return;
    /* مسكت العصا: أنت تمشي بنفسك، فنوقّف المشي بالنظر */
    const byPad = core.padOn(); if (byPad && (M.walk || M.goal) && Math.hypot(pad(0), pad(1)) > 0.35) halt();
    const G = M.goal, sp = SPD[core.P.spd]; S.autoFwd = M.walk;
    if (p.driving && byPad && !M.walk) { M.goal = null; return; } /* 🎮 السواقة كلها باليد: العصا تلف، RT بنزين، LT فرامل */
    if (p.driving) { if (M.walk) virt.my = Math.abs(p.driving.speed) < CAR[core.P.spd] ? 0.7 : 0; /* سرعة مريحة للعين داخل النظارة */ virt.mx = clamp(-wrapA(core.hy - p.driving.yaw) / 0.6, -1, 1); if (Math.abs(virt.mx) < 0.12) virt.mx = 0; M.goal = null; return; }
    let fx = 0, fz = 0, on = false, k = sp;
    if (M.walk) { fx = Math.sin(core.hy); fz = Math.cos(core.hy); on = true; }
    else if (G) {
      if (G.src) G.p.set(G.src.x, G.src.y, G.src.z); const dx = G.p.x - p.pos.x, dz = G.p.z - p.pos.z, d = Math.hypot(dx, dz);
      if (gone(G)) { halt(); return; }
      if (d < G.reach) { if (G.k === 'enemy') { if (M.atkT <= 0) { ctx.vin.atk++; M.atkT = 0.34; } } else { if (G.act && g.prompt) ctx.vin.act++; halt(); return; } }
      else { fx = dx / d; fz = dz / d; on = true; if (d < 1.2 && G.k !== 'portal') k = Math.min(sp, 0.35 + d * 0.3); if (d < M.bestD - 0.25) { M.bestD = d; M.stuckT = 0; } else if ((M.stuckT += dt) > 3.2) { halt(); core.once('stuck', 'ما فيه طريق مباشر. لف واختر مكان أقرب'); return; } }
    }
    M.atkT = Math.max(0, M.atkT - dt);
    if (on) {
      const ok = assist(fx, fz, dt); if (!ok) { k = 0; if (M.edge) { M.edgeT = (M.edgeT || 0) + dt; if (M.edgeT > 0.4) core.once('edge', 'وقّفتك عند الحافة. اضغط ⏯ لو تبي تنط'); if (G && M.edgeT > 1.4) halt(); } } else M.edgeT = 0;
      /* نحوّل الاتجاه لعصا بالنسبة لنظرك (cam.yaw = وين تطالع) */
      const a = wrapA(Math.atan2(fx, fz) - core.hy); virt.my = Math.cos(a) * k; virt.mx = -Math.sin(a) * k;
    } else if (p.state === 'swim' && !byPad) { virt.jumpH = core.hp > 0.45; }
    /* مساعد الضرب: عدو قريب وقدّامك = ضربة لحالها (مو بعوالم التسلّل) */
    if (core.P.as && !byPad && !g.stealth.on && !p.carry && M.atkT <= 0 && (p.state === 'ground' || p.state === 'attack')) { const e = foe(2.3); if (e && Math.abs(wrapA(Math.atan2(e.pos.x - p.pos.x, e.pos.z - p.pos.z) - core.hy)) < 1.2) { ctx.vin.atk++; M.atkT = 0.42; } }
    /* واقف ولفّيت راسك كثير: الجسم يلف معك (عشان ما تشوف كتفك من جوّا) */
    if (!on && !p.rest && fp() && p.state === 'ground' && p.onGround && !p.carry && M.spd < 0.3 && !g.cine) { const e = wrapA(core.hy - p.yaw); if (Math.abs(e) > 0.7 || M.turn) { M.turn = Math.abs(e) > 0.12; p.yaw = wrapA(p.yaw + clamp(e, -3.2 * dt, 3.2 * dt)); } }
  }

  /* ---------- الصفحات ---------- */
  const viewT = () => (S.mode === 'fp' ? '👁️ من عيون البطل' : '🎥 من ورا البطل');
  const WX_E = { auto: '🌤️', clear: '☀️', drizzle: '🌦️', rain: '🌧️', snow: '❄️', fog: '🌫️' }, TD_E = { auto: '🕰️', day: '☀️', sunset: '🌇', night: '🌙' };
  const pages = {
    calm: () => {
      const c = CM(); if (!c) return pages.moves(); const p = P(), r = p && p.rest, s = c.spots[c.last], sky = c.noSky();
      const rows = [[{ k: 'c:sit', t: r ? '🧍 قم' : '🧘 اجلس' }, { k: 'c:lie', t: r && r.kind === 'lie' ? '🧘 اجلس' : '🌌 انسدح' }], [{ k: 'c:next', t: '📍 مكان ثاني' + (s ? ' (' + AR(c.last + 1) + ' من ' + AR(c.spots.length) + ')' : '') }]];
      if (!sky) rows.push([{ k: 'c:tod', t: (TD_E[c.todNow()] || '🕰️') + ' ' + c.label('tod') }, { k: 'c:wx', t: (WX_E[c.wx()] || '🌤️') + ' ' + c.label('wx') }]);
      rows.push([{ k: 'c:slp', t: '😴 مؤقّت النوم: ' + c.label('sleep') }, { k: 'c:bed', t: core.tl ? '🪑 أنا جالس' : '🛏️ أنا بالسرير' }]); rows.push([...(p && p.canFly && p.canFly() && !r ? [{ k: 'c:fly', t: p.state === 'fly' ? '🕊️ اهبط' : '🕊️ طِر' }] : []), { k: 'back', t: '↩︎ رجوع' }]);
      return { title: '🌿 تأمّل', sub: 'لا أعداء ولا وقت. المكان لك', rows, d: 1.35, down: 0.12 };
    },
    view: () => ({ title: 'كيف تبي تلعب؟', sub: 'تقدر تغيّرها بأي وقت من ☰ القائمة', rows: [[{ k: 'vw:fp', t: '👁️ من عيون البطل', on: S.mode === 'fp' }], [{ k: 'vw:tp', t: '🎥 من ورا البطل', on: S.mode === 'tp' }]], d: 1.3, down: 0.1 }),
    worlds: () => {
      const c = CM(), A = c ? c.places() : worldList(g.save, g.allowed), n = Math.ceil(A.length / 8); M.page = ((M.page % n) + n) % n; const s = A.slice(M.page * 8, M.page * 8 + 8), rows = [];
      for (let i = 0; i < s.length; i += 2) rows.push(s.slice(i, i + 2).map((w) => ({ k: 'w:' + w.id, t: (w.open ? '' : '🔒 ') + String(g.names[w.id] || w.id).slice(0, 26), on: w.id === g.worldId })));
      return { title: c ? '🌿 وين ترتاح؟' : '🗺️ العوالم', sub: 'صفحة ' + AR(M.page + 1) + ' من ' + AR(n), rows: [...rows, [{ k: 'wp:1', t: 'الصفحة الجاية ◀' }, { k: 'back', t: '↩︎ رجوع' }]], d: 1.35, down: 0.12 };
    },
    moves: () => {
      const p = P(), sw = g.stealth.on, A = [['roll', '🌀 تدحرج'], ['atk', '⚔️ ضرب'], ['run', '🏃 ' + (g.sprint ? 'وقّف الجري' : 'اركض بسرعة')], ['sp', '✴️ ضربة دوّارة']];
      if (sw || g.valley) A.push(['prone', p && p.prone ? '⬆️ قم' : '⬇️ انبطح']); if (sw) A.push(['aim', '🔫 صوّب'], ['throw', '🥫 ارمِ']); if (g.flyOK) A.push(['fly', '🕊️ طيران']);
      const rows = []; for (let i = 0; i < A.length; i += 2) rows.push(A.slice(i, i + 2).map(([k, t]) => ({ k: 'mv:' + k, t }))); rows.push([{ k: 'back', t: '↩︎ رجوع' }]); return { title: '🤸 الحركات', sub: '⏭ يمشي ويوقف، و⏯ يقفز أو يضرب أو يستخدم', rows };
    },
  };
  function setMode(m, quiet) { S.mode = m === 'tp' ? 'tp' : 'fp'; M.snap = true; hideHead(fp()); if (core) { core.P.view = S.mode; core.save(); } if (!quiet && core) core.say(viewT(), 2200); }

  const tell = (t) => { const c = CM(); if (c) c.tell(t); else ctx.say(t); };
  const H = {
    renderer: ctx.renderer, scene, canvas: ctx.renderer.domElement, title: 'عالم العوالم', near: 0.07, far: 1200, cap: 3.2e6, q0: 0.85, pages, padPlay: true, keysPlay: true,
    ac: () => (g.sfx && g.sfx.ctx) || null, toast: (t) => tell(t), get say() { return CM() ? null : tell; }, heading: () => (M.yaw == null ? cam.yaw : M.yaw),
    ext: { on: () => !!ui && !!ui.kind && !anyCard(), hit: (o, d) => ui.pick(o, d), focus: (i) => ui.focus(i), step: (d) => ui.step(d), dir: (x, y) => ui.dir(x, y), press: () => ui.press(), back: () => ui.back(), at: () => ui.state.fi },
    openMenu: () => { halt(); ctx.togglePause(true); },
    look, padKeys: padKs, hint: (gz) => { if (modal()) return ''; const w = what(gz); if (!w) return ''; if (!core.padOn()) return w.t; /* باليد: زره الحقيقي، وبدون زحمة لما ما فيه شي مهم */ return w.k === 'go' || w.t === 'اقفز' || w.t === 'اطلع' ? '' : (w.k === 'atk' && g.stealth.aiming ? 'RT' : PADB[w.k] || '') + ' ' + w.t; }, fire: (gz) => goTo(gz),
    press: (k, gz) => {
      if (CM() && CM().asleep) { CM().wake(); return; }
      if (modal()) return; if (CM()) CM().poke(true); if (k === 'sel') { const w = what(gz); if (w) doit(w.k, gz); }
      else if (k === 'next') { if (M.goal) halt(); else { M.walk = !M.walk; M.tries = 0; } } else if (M.walk || M.goal) halt(); else H.openMenu();
    },
    rows: () => { const c = CM(), q = P();
      if (c && q && !q.driving) { const r = q.rest; if (r) return [{ k: 'c:next', t: '📍 مكان ثاني' }, { k: 'c:sit', t: '🧍 قم' }, { k: 'c:page', t: '🌿 المكان' }]; /* «قم» بنفس مكان «اجلس»: الزر ما يتبدّل تحت النظر */ if (q.state === 'fly') return [{ k: 'walk', t: M.walk || M.goal ? '✋ وقّف' : '🕊️ قدّام', on: M.walk }, { k: 'v:fly', t: '⬇️ اهبط' }, { k: 'c:page', t: '🌿 المكان' }]; return [{ k: 'walk', t: M.walk || M.goal ? '✋ وقّف' : '🚶 امشِ', on: M.walk }, q.state === 'swim' ? { k: 'v:jump', t: '⤴ اطلع' } : { k: 'c:sit', t: '🧘 اجلس' }, { k: 'c:page', t: '🌿 المكان' }]; }
      const p = q, e = extra(), j = p && p.state === 'swim' ? '⤴ اطلع' : g.stealth.aiming ? '' : p && p.driving ? '' : '⤴ اقفز'; const A = [{ k: 'walk', t: M.walk || M.goal ? '✋ وقّف' : p && p.driving ? '⛽ سُق' : '🚶 امشِ', on: M.walk }]; if (g.stealth.aiming) A.push({ k: 'v:aim', t: '✕ نزّل السلاح' }); else if (j) A.push({ k: 'v:jump', t: j }); if (e) A.push(e); return A; },
    act: (k) => {
      if (k === 'walk') { if (M.goal) halt(); else { M.walk = !M.walk; M.tries = 0; } return true; }
      if (k.startsWith('v:')) { doit(k.slice(2), null); return true; }
      if (k === 'pow') { power(); return true; }
      if (k.startsWith('c:')) { const c = CM(), n = k.slice(2); if (!c) return true; c.poke(true); if (n === 'page') { core.go('calm'); return true; }
        if (n === 'tod') c.cycleTod(); else if (n === 'wx') c.cycleWx(); else if (n === 'slp') c.cycleSleep(); if (n === 'tod' || n === 'wx' || n === 'slp') { if (core.cur === 'calm') { core.cards.set.page = ''; core._bk = true; core.page('calm'); } return true; }
        core.shut(); halt(); if (ctx.paused) ctx.togglePause(false); if (n === 'bed') { const on = !core.tl; core.lie(on); c.tell(on ? 'كل شي صار قدّام نظرك. ارتاح' : 'رجعنا جالسين'); } else setTimeout(() => { if (n === 'sit') c.sitKey(); else if (n === 'lie') c.lieKey(); else if (n === 'next') c.next(); else if (n === 'fly') ctx.vin.fly = (ctx.vin.fly || 0) + 1; }, 60); return true; }
      if (k === 'moves') { core.go('moves'); return true; }
      if (k.startsWith('mv:')) { core.shut(); if (ctx.paused) ctx.togglePause(false); const n = k.slice(3); setTimeout(() => { ctx.vin[n] = (ctx.vin[n] || 0) + 1; }, 60); return true; }
      if (k.startsWith('vw:')) { setMode(k.slice(3), true); core.shut(); tips(); return true; }
      if (k === 'view') { setMode(S.mode === 'fp' ? 'tp' : 'fp', true); core.page(core.cur); return true; }
      if (k === 'spd') { core.chg(() => { core.P.spd = (core.P.spd + 1) % 3; }); return true; }
      if (k === 'as') { core.chg(() => { core.P.as = core.P.as ? 0 : 1; }); return true; }
      if (k.startsWith('wp:')) { M.page++; core.cards.set.page = ''; core._bk = true; core.page('worlds'); return true; }
      if (k.startsWith('w:')) { goWorld(k.slice(2)); return true; }
      return false;
    },
    setRows: () => [[{ k: 'view', t: viewT() }]],
    ctlRows: () => [[{ k: 'spd', t: '🚶 سرعة المشي: ' + SPD_NM[core.P.spd] }, core.tg('as', '⚔️ مساعد الضرب', !!core.P.as)]],
    moving: () => { const p = P(); if (!p || modal()) return 0; return fp() ? clamp((M.spd + Math.abs(p.vel.y) * 0.4 - 1.5) / 4, 0, 1) : clamp((M.spd - 2.5) / 6, 0, 0.7); },
    /* نغمّض لك: التحميل، الرجوع لنقطة الحفظ، والقلبة. ما تنخض من نقلة مفاجئة */
    dim: () => (CM() && CM().dark > 0.02 ? CM().dark : g.fading && document.getElementById('fade').classList.contains('on')) || (document.body.classList.contains('flipmode') && document.getElementById('flipFx') && document.getElementById('flipFx').classList.contains('on')) ? 1 : 0,
    ready: () => { M.snap = true; if (ctx.paused && !ctx.guideOn && !(ctx.menu.active() && ctx.menu.active().id !== 'pause')) ctx.togglePause(false); if (!core.P.view) core.go('view'); else tips(); },
    applied: (Pf) => { if (Pf.view) S.mode = Pf.view; }, stopped: () => off(),
  };
  const anyCard = () => { const t = core && core.cards; if (!t) return false; for (const id of ['conf', 'learn', 'calib', 'map', 'set', 'menu']) if (t[id] && t[id].mesh.visible) return true; return false; };
  function tips() { if (CM()) { core.once('calm', core.pad ? 'زر Y يجلّسك ويقوّمك، و▼ يوديك مكان ثاني' : 'طالع أي بساط ثانيتين وتروح تجلس عليه، و«المكان» تحت فيه الوقت والطقس', 6500); return; } if (core.pad) { core.once('padg', 'امشِ بالعصا اليسار، ولف باليمين. وضغطة ⧉ تطلّع لك كل الأزرار', 6500); return; } core.once('walk', 'طالع أي مكان بالأرض ثانيتين وتروح له، أو اضغط ⏭ وتمشي وين ما تطالع', 6500); setTimeout(() => core.on && core.once('sel', 'زر ⏯ يقفز ويضرب ويستخدم، و⏮ يوقّف ويفتح القائمة', 6500), 9000); }
  function goWorld(id) {
    const c = CM(), w = worldList(g.save, g.allowed).find((x) => x.id === id); if (!w) return;
    if (!w.open) { core.tick('no'); core.say(w.need ? '🔒 خلّص «' + strip(g.names[w.need]) + '» أول' : '🔒 هذا العالم مقفل', 3000); return; }
    core.shut(); halt(); if (ctx.paused) ctx.togglePause(false); if (id !== g.worldId) setTimeout(() => (c ? c.go(id) : g.go(id)), 60);
  }

  /* ---------- كل فريم ---------- */
  function pre(dt) {
    /* عالم جديد أو رجوع لنقطة الحفظ: اللعبة غيّرت الاتجاه، فنخلي «قدّام» هو نفس الاتجاه الجديد */
    if (M.set != null && Math.abs(wrapA(cam.yaw - M.set)) > 0.3) { if (g.fading || g.loading) { core.yo = wrapA(core.yo + wrapA(cam.yaw - core.hy)); core.aim(); core._rp = true; ui.state.recenter = true; } else if (!g.demo) core.face(cam.yaw); M.snap = true; }
    /* ركبت سيارة: «قدّام» يصير اتجاه السيارة (بغمضة)، وبعدها السيارة تروح وين تطالع */
    { const q = P() && P().driving ? P().driving : null; if (q !== M.car) { M.car = q; M.snap = true; if (q) core.face(q.yaw); } }
    if (M.wid !== g.worldId) { M.wid = g.worldId; M.snap = true; halt(); M.lk = null; }
    /* 🎮 تسوق باليد: مقعدك يلف مع السيارة، وراسك حر يطالع وين ما يبي */
    { const q = P() && P().driving; if (q) { if (M.cy != null && !M.walk && core.padOn()) { const d = wrapA(q.yaw - M.cy); if (Math.abs(d) < 0.3) core.yo = wrapA(core.yo + d); } M.cy = q.yaw; } else M.cy = null; }
    const p = P(); if (p && M.eye0 && p.pos.distanceToSquared(M.eye0) > 25) M.snap = true; if (p) (M.eye0 || (M.eye0 = new V3())).copy(p.pos);
    core.pre(dt); if (core.pad && !modal() && !core.top()) { const a = pad(2); if (Math.abs(a) > 0.6 && !M.sn) { M.sn = true; core.yo = wrapA(core.yo - Math.sign(a) * Math.PI / 6); core.aim(); } else if (Math.abs(a) < 0.3) M.sn = false; }
    drive(dt); ctx.setVirt(virt); S.pads = core.pad ? 1 : 0;
    if (!g.demo) { cam.yaw = M.set = core.hy; } else M.set = cam.yaw; cam.lastManual = 1e9; cam.dx = cam.dy = 0; if (g.stealth.aiming) g.stealth.aimPitch = clamp(core.hp, -1.2, 1.2);
  }
  const pad = (i) => { const l = navigator.getGamepads ? navigator.getGamepads() : []; for (const q of l) if (q) return q.axes[i] || 0; return 0; };
  function post(dt) {
    if (!P()) return;
    if (fp()) eyeFP(dt); else eyeTP(dt); if (g.stealth.aiming) M.eye.set(P().pos.x, P().pos.y + (P().prone ? 0.42 : 1.62), P().pos.z); M.snap = false;
    hideHead(fp()); if (ring && ring.visible) ring.material.opacity = 0.5 + 0.35 * Math.sin(core.t * 5);
    core.post(M.eye, dt);
    ctx.camera.position.copy(core.cam.position); ctx.camera.quaternion.copy(core.cam.quaternion); ctx.camera.updateMatrixWorld(true);
    H.far = Math.max(60, Math.min(1500, g.stealth.aiming ? g.stealth.farSave || 260 : ctx.camera.far)); /* التصويب باللعبة يفتح المدى ٦٠٠ م للمنظار المكبّر. هنا بدون تكبير فما نحتاجه */ ui.frame(dt, { head: core.cam.position, headYaw: core.hy, rays: NO, st: null, edges: null, hide: anyCard(), noHud: core.cd > 0 || !!CM() }); M.dt = dt;
    /* صفحة جديدة طلعت قدّام عينك: الزر اللي تحت نظرك ما ينضغط لحاله، لازم تبعد عنه وترجع له */
    { const u = ui.state, k = u.kind ? u.kind + '|' + u.sub : ''; if (k !== M.pk) { M.pk = k; if (k) core.dw.grace = 0.15; } }
  }
  const NO = [];
  function draw() { if (!core || !core.st) return; core.render(M.dt || 1 / 60); const st = core.st; if (st.rt && M.ptH !== st.rt.height) { M.ptH = st.rt.height; ctx.pointScale(0.72 * st.rt.height / st.rng[1]); } g.headCull(st); }

  /* ---------- دخول وخروج ---------- */
  async function on() {
    if (core && core.on) return; if (!PhoneVR.ok()) { ctx.say('🥽 هذي للجوال: افتح اللعبة بالجوال وحطه داخل النظارة'); return; }
    core = core || new PhoneVR(H); M.yaw = null; const c = ctx.renderer.domElement; c.classList.add('pvrCv');
    const first = core.start(); if (!ctx.started) g.start(); const ok = await first; if (!ok) { c.classList.remove('pvrCv'); return; }
    saved = { pre: VR.pre, post: VR.post, ui: VR.ui, exit: VR.exit }; S.mode = core.P.view || 'fp'; M.snap = true; M.set = null; M.walk = false; M.goal = null; M.ptH = 0; M.pk = ''; M.wid = g.worldId; M.ry = cam.yaw;
    ui = ui || createVrUi({ THREE, ctx, S, phone: { worlds: () => core.go('worlds'), settings: () => core.go('set'), moves: () => core.go(CM() ? 'calm' : 'moves'), swap: () => { core.shut(); halt(); const c = g.calmApp; if (!c) return; if (ctx.paused) ctx.togglePause(false); setTimeout(() => { if (c.on) c.toPlay(); else c.go(g.worldId, true); }, 60); }, hub: () => core.travel('hub'), view: viewT, get foot() { return core.padOn() ? '✚ تنقّل · A اختيار · B رجوع · ⧉ وش يسوي كل زر' : 'طالع الزر وثبّت نظرك · أو ⏯ اختيار · ⏭ التالي · ⏮ رجوع'; }, side: () => (core.P.dk === 0 ? -1 : 1) }, api: { setMode, exit: () => core.act('exit'), saveCfg() {}, haptic() {} } });
    ui.attach(scene); VR.pre = pre; VR.post = post; VR.draw = draw; VR.exit = () => core.stop(); VR.phone = core; VR.on = true; g.headset(true); label();
  }
  function off() {
    VR.on = false; VR.phone = null; VR.draw = null; if (saved) { VR.pre = saved.pre; VR.post = saved.post; VR.exit = saved.exit; saved = null; }
    halt(); if (M.rewT > 0) { M.rewT = 1; power(); } ui.release(); if (ring) { ring.removeFromParent(); ring.geometry.dispose(); ring.material.dispose(); ring = null; }
    hideHead(false); ctx.setVirt(null); cam.lastManual = -9; ctx.renderer.domElement.classList.remove('pvrCv'); g.headset(false); label();
    if (ctx.started && !ctx.paused && !ctx.guideOn && !ctx.menu.active()) ctx.togglePause(true);
  }
  const btns = [...document.querySelectorAll('[data-pvr]')], show = PhoneVR.ok() && !/[?&](story|stream)(=|&|$)/.test(location.search);
  function label() { const b = document.getElementById('pPhoneVR'), t = '🥽 نظارة الجوال: ' + (VR.phone ? 'شغّالة' : 'حط الجوال بالنظارة'); if (b && b.dataset.t !== t) { b.dataset.t = t; b.textContent = t; } }
  for (const b of btns) { b.hidden = !show; b.addEventListener('click', (e) => { e.stopPropagation(); if (VR.phone) core.stop(); else if (!VR.on) on(); }); }
  label();
  /* 🪐 جاي من «مدار» والنظارة على راسك: ندخل اللعبة لحالها أول ما تجهز */
  if (autoGo() && !window.__cover) { const t0 = performance.now(), go = () => { if (VR.on) return; if ((g.loading || !document.getElementById('startBtn')) && performance.now() - t0 < 60000) { setTimeout(go, 200); return; } on(); }; setTimeout(go, 400); }
  return { on, get core() { return core; }, get ui() { return ui; }, M, S, H, top, goTo, setMode, worldList };
}
