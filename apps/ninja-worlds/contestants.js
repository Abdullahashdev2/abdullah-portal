// ⚔️ «الحياة أو الموت»: ٤٩ متسابق + أنت (المرحلة ٤٩.٥)
// كل متسابق له اسم وشخصية: صيّاد، متخبّي، خاين، صاحب فخاخ، جبان، حامي، وناجي عادي.
// يعطشون ويجوعون ويتسممون مثلك، ويتذكّرون مين ضربهم، ويتحالفون ويخونون.
// ما أحد يموت بسهولة: جروح (نزيف، كسر رجل، كسر يد)، و«الطيحة» قبل الموت (حليف يقومك، وعدو يخلّص عليك).
// الأداء: الكل «يعيش» بالحساب، والقريبين بس ينرسمون بشكل إنسان حقيقي (نفس هيكل الأبطال)، والبعيدين بقطعة بسيطة.
import * as THREE from 'three';
import { clone as skClone } from '../saeq-albatal/lib/utils/SkeletonUtils.js';
import { GUARD_LOOKS, loadLook, guardClips } from './guards3d.js';
import { textSprite } from './fx.js';

const V = THREE.Vector3, TAU = Math.PI * 2;
const own = (m) => { m.userData.own = true; return m; };
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };

// أسماء أصلية (٢٥ بنت + ٢٤ ولد)
const NAMES_F = ['سلمى', 'ريم', 'جود', 'لين', 'دانة', 'غلا', 'نوف', 'شهد', 'رغد', 'مها', 'هيا', 'لمى', 'وعد', 'تالا', 'ديم', 'ملاك', 'رهف', 'جنى', 'حلا', 'ليان', 'عهد', 'أروى', 'سدن', 'بشاير', 'نجد'];
const NAMES_M = ['فيصل', 'راكان', 'مشعل', 'سلطان', 'نايف', 'تركي', 'بدر', 'ماجد', 'هزاع', 'ريان', 'عزام', 'غيث', 'زياد', 'مهند', 'صقر', 'نواف', 'ثامر', 'وليد', 'معاذ', 'ياسر', 'عمر', 'حمد', 'جسار', 'ليث'];
// الأشكال (نفس قطع الأبطال الواقعية بألوان مختلفة)
const LOOKS = {
  cm1: { base: 'head_m', parts: ['ranger_m', 'hair_buzzed'], hide: 'Hood', dye: [['Ranger', 0x7c6a4a], ['Hair', 0x1e1610]] },
  cm2: { base: 'head_m', parts: ['peasant_m', 'hair_parted'], dye: [['Peasant', 0xa0463c], ['Hair', 0x4a3020]] },
  cm3: { base: 'head_m', parts: ['peasant_m', 'hair_buzzed', 'hair_beard'], dye: [['Peasant', 0x3f6f8f], ['Hair', 0x15100c]] },
  cm4: { base: 'head_m', parts: ['ranger_m'], dye: [['Ranger', 0x5b6b5b]] },
  cm5: { base: 'head_m', parts: ['ranger_m', 'hair_parted'], hide: 'Hood', dye: [['Ranger', 0x2e3440], ['Hair', 0xc8a46a]] },
  cf1: { base: 'head_f', parts: ['peasant_f', 'hair_long'], dye: [['Peasant', 0xcaa53a], ['Hair', 0x1a1410]] },
  cf2: { base: 'head_f', parts: ['ranger_f', 'hair_buns'], hide: 'Hood', dye: [['Ranger', 0x2f8075], ['Hair', 0x5a3a22]] },
  cf3: { base: 'head_f', parts: ['peasant_f', 'hair_buns'], dye: [['Peasant', 0x7e57a8], ['Hair', 0xd9b36a]] },
  cf4: { base: 'head_f', parts: ['ranger_f', 'hair_long'], hide: 'Hood', dye: [['Ranger', 0xb8642e], ['Hair', 0x7a2e1a]] },
  cf5: { base: 'head_f', parts: ['peasant_f', 'hair_long'], dye: [['Peasant', 0x4f7a3a], ['Hair', 0x3a2418]] },
};
Object.assign(GUARD_LOOKS, LOOKS);
const LOOK_COL = { cm1: 0x7c6a4a, cm2: 0xa0463c, cm3: 0x3f6f8f, cm4: 0x5b6b5b, cm5: 0x2e3440, cf1: 0xcaa53a, cf2: 0x2f8075, cf3: 0x7e57a8, cf4: 0xb8642e, cf5: 0x4f7a3a };
// الشخصيات: [النوع، العدد، الصحة، العدوانية]
const TYPES = [['hunter', 6, 5, 0.9], ['hider', 8, 3, 0.1], ['traitor', 5, 4, 0.2], ['trapper', 5, 4, 0.15], ['coward', 9, 3, 0], ['protector', 5, 6, 0.3], ['normal', 11, 4, 0.28]];
const TYPE_AR = { hunter: 'صيّاد', hider: 'متخبّي', traitor: 'خاين', trapper: 'صاحب فخاخ', coward: 'جبان', protector: 'حامي', normal: 'ناجي' };

export function addContestants(K, L, ctx) {
  const { heightAt, M, trees, lite } = ctx, A = L.survApi;
  const R = (() => { let s = 5150; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const wy = M.waterY, LIM = 222, say = (t) => A && A.say(t), RING = 19;
  const guide = (g) => (L.guide ? L.guide(g) : say(g.short || g.ico + ' ' + g.title)); // 📖 شرح يوقّف اللعبة (أول مرة بس)
  const inPlaza = (x, z) => Math.hypot(x - M.spring.x, z - M.spring.z) < M.spring.r;
  let tNow = 0, grace = L.train ? 0 : 15, elims = 0; /* التدريب: بدون هدنة (ما فيه أحد) */
  // ⏱️ الإيقاع: تقريباً واحد يطيح كل ٤٥ ثانية (إذا الطيحات أسرع من كذا، يهدّون)
  const calm = () => elims > tNow / 45 + 1 + (tNow < 70 ? 3 : 0); // أول دقيقة: معركة الصناديق مسموحة
  // الماء موجود بس بمربع البحيرة وبركة الشلال — الحفر الناشفة برا مو ماء (كانوا يعلقون عندها)
  const wetAt = (x, z) => (Math.abs(x - M.lake.x) < M.lake.r + 4 && Math.abs(z - M.lake.z) < M.lake.r + 4) || Math.hypot(x - (M.fall.x + 8.5), z - M.fall.z) < 11;
  const ok = (x, z) => { if (Math.abs(x) > LIM || Math.abs(z) > LIM) return false; const h = heightAt(x, z); return (h > wy + 0.3 || !wetAt(x, z)) && h < 32; };
  const pick = (cx, cz, r) => { for (let k = 0; k < 25; k++) { const a = R() * TAU, d = Math.sqrt(R()) * r, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (ok(x, z)) return { x, z }; } return null; };
  const blocked = (x, z) => { for (const b of L.nearR(x, z, 0.5)) { if (!b.active || b.terrain) continue; if (x > b.min.x - 0.25 && x < b.max.x + 0.25 && z > b.min.z - 0.25 && z < b.max.z + 0.25 && b.max.y > heightAt(x, z) + 0.6 && b.min.y < heightAt(x, z) + 1.6) return true; } return false; };

  /* ---------- أماكن مهمة ---------- */
  const shore = []; for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; for (let r = M.lake.r * 0.5; r < M.lake.r + 30; r += 1.5) { const x = M.lake.x + Math.cos(a) * r, z = M.lake.z + Math.sin(a) * r; if (heightAt(x, z) > wy + 0.4) { if (ok(x, z)) shore.push({ x, z }); break; } } }
  const hideSpots = [{ x: M.fall.x - 5, z: M.fall.z, cave: true }, { x: M.fall.x - 8, z: M.fall.z - 2, cave: true }];
  for (let k = 0; k < 400 && hideSpots.length < 40; k++) { const t = trees[Math.floor(R() * trees.length)]; if (!t || !ok(t.x + 1, t.z)) continue; let n = 0; for (const u of trees) if (Math.abs(u.x - t.x) < 6 && Math.abs(u.z - t.z) < 6) n++; if (n >= 4) hideSpots.push({ x: t.x + 1.2, z: t.z + 0.6 }); }

  /* ---------- المتسابقين ---------- */
  const C = []; let fi = 0, mi = 0;
  const lookF = ['cf1', 'cf2', 'cf3', 'cf4', 'cf5'], lookM = ['cm1', 'cm2', 'cm3', 'cm4', 'cm5'];
  for (const [type, n, hp, aggr] of L.train ? [] : TYPES) for (let i = 0; i < n; i++) { /* 🎓 تدريب البقاء: بدون متسابقين */
    const fem = (C.length % 2 === 0) ? fi < NAMES_F.length : mi >= NAMES_M.length, name = fem ? NAMES_F[fi++] : NAMES_M[mi++];
    const slot = (C.length * 11) % 49 + 1, a = -Math.PI / 2 + slot / 50 * TAU, r = RING; // منصّته بالحلقة (المنصّة ٠ لك)
    C.push({ id: C.length, name, type, fem, look: fem ? lookF[C.length % 5] : lookM[C.length % 5], aggr, hp, maxHp: hp, x: Math.cos(a) * r, z: Math.sin(a) * r, y: 0, yaw: a + Math.PI, v: 0,
      st: 'scatter', tt: 0, target: null, want: null, cd: R(), wind: 0, hitT: 0, thirst: 70 + R() * 30, hunger: 70 + R() * 30, poison: 0, poisoned: false, med: 0, band: 0,
      bleed: false, leg: false, arm: false, downT: 0, dead: false, cause: '', ally: null, grudgeP: 0, grudge: {}, knowsSpring: type === 'hider' && R() < 0.3, betrayT: 0, grateful: 0,
      offerCd: 20 + R() * 40, scanT: R() * 0.6, acc: 0, chk: 0, side: R() < 0.5 ? 1 : -1, traps: 0, lastBlood: 0, stuck: 0, heal: 0 });
  }
  // تحالفات من البداية: كل «حامي» يحمي «جبان»
  { const cw = C.filter((c) => c.type === 'coward'); C.filter((c) => c.type === 'protector').forEach((p, i) => { const w = cw[i]; if (w) { p.ally = w.id; w.ally = p.id; } }); }
  const byId = (id) => C[id];
  const alive = () => C.filter((c) => !c.dead);
  const P = () => L.P;
  const pd = { on: false, t: 0, final: false }; // 💔 أنت طايح
  const wounds = { bleed: false, leg: false, arm: false, bt: 0 }; L.wounds = wounds;
  const allies = []; // حلفاءك
  L.contestants = C;

  /* ---------- 🖥️ العداد وأخبار الطيحات ---------- */
  const hud = document.getElementById('survHud'), cnt = document.createElement('div'); cnt.className = 'sb'; cnt.style.cssText = 'width:auto;font-size:12px;justify-content:center';
  const feed = document.createElement('div'); feed.style.cssText = 'display:flex;flex-direction:column;gap:2px;max-width:170px;font:700 10.5px system-ui,Tahoma,sans-serif;color:#fecaca;text-shadow:0 1px 2px #000';
  const wnd = document.createElement('div'); wnd.style.cssText = 'display:flex;gap:3px;font-size:15px;min-height:0';
  if (hud) { hud.insertBefore(cnt, hud.firstChild); hud.appendChild(wnd); hud.appendChild(feed); }
  const feedAdd = (t) => { const d = document.createElement('div'); d.textContent = t; feed.prepend(d); while (feed.children.length > 3) feed.lastChild.remove(); setTimeout(() => d.remove(), 14000); };
  const drawCnt = () => { const n = alive().length + (pd.final ? 0 : 1); cnt.innerHTML = '👥 باقي <span style="margin:0 3px;color:#fde68a;font-weight:900">' + n + '</span>' + (allies.length ? ' • 🤝 ' + allies.map((id) => byId(id).name).join('، ') : ''); };
  const drawWounds = () => { wnd.innerHTML = (wounds.bleed ? '<span title="نزيف">🩸</span>' : '') + (wounds.leg ? '<span title="كسر بالرجل">🦵</span>' : '') + (wounds.arm ? '<span title="كسر باليد">💪</span>' : '') + (pd.on ? '<span>💔</span>' : ''); };
  drawCnt();

  /* ---------- 🩸 الدم: نقاط على الأرض (والصيّادين يتبعونها) ---------- */
  const BL = 240, blood = [], bloodI = new THREE.InstancedMesh(new THREE.CircleGeometry(0.09, 7), own(new THREE.MeshBasicMaterial({ color: 0x5a0a0a, transparent: true, opacity: 0.85, depthWrite: false })), BL); let bi = 0;
  bloodI.frustumCulled = false; bloodI.userData.nobatch = true; bloodI.renderOrder = 1; { const m = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < BL; i++) bloodI.setMatrixAt(i, m); } L.add(bloodI);
  const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)), _p = new V(), _s = new V();
  const dropBlood = (x, z, who) => { blood.push({ x, z, t: tNow, who }); if (blood.length > 400) blood.shift(); const pl = P(); if (pl && Math.abs(pl.pos.x - x) + Math.abs(pl.pos.z - z) < 160) { const s = 0.7 + R() * 0.9; _m4.compose(_p.set(x + (R() - 0.5) * 0.3, heightAt(x, z) + 0.03, z + (R() - 0.5) * 0.3), _q, _s.set(s, s * (0.6 + R() * 0.6), 1)); bloodI.setMatrixAt(bi, _m4); bi = (bi + 1) % BL; bloodI.instanceMatrix.needsUpdate = true; } };

  /* ---------- 🪤 الفخاخ ---------- */
  const traps = [], trapM = own(new THREE.MeshLambertMaterial({ color: 0x6b5a3a })), stakeM = own(new THREE.MeshLambertMaterial({ color: 0x3f2f1f }));
  const placeTrap = (x, z, owner) => { const g = new THREE.Group(), ring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.025, 4, 14), trapM); ring.rotation.x = Math.PI / 2; ring.position.y = 0.04; g.add(ring); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.02, 0.35, 4), stakeM); st.position.set(0.35, 0.12, 0); st.rotation.z = 0.3; g.add(st);
    g.position.set(x, heightAt(x, z), z); g.userData.nobatch = true; L.add(g); traps.push({ x, z, owner, g, armed: true }); };
  const springTrap = (T, victim) => { T.armed = false; T.g.children[0].scale.setScalar(0.4); T.g.children[0].position.y = 0.15;
    if (victim === 'player') { const pl = P(); pl.vel.set(0, 0, 0); wounds.stuck = 2.5; hurtPlayer(1, new V(T.x, pl.pos.y, T.z), 'trap'); if (R() < 0.4) breakLeg(); say('🪤 وقعت بفخ! الحبل شدّ رجلك… (فخ «' + (byId(T.owner) ? byId(T.owner).name : '؟') + '»)'); }
    else { victim.stuck = 2.5; hurtC(victim, 1, null, 'فخ'); if (R() < 0.4) victim.leg = true; } };
  let trapU = K.usable({ pos: new V(0, -999, 0), r: 1.3, label: '🪤 فكّ الفخ', off: true, use: () => { const T = trapU.T; if (!T) return; T.armed = false; T.g.visible = false; trapU.off = true; say('🪤 فكّيت الفخ بهدوء 👌'); } });

  /* ---------- 💥 القتال والجروح ---------- */
  function hurtPlayer(dmg, from, why) {
    const pl = P(); if (!pl || pd.on) return;
    const ok2 = pl.damage(dmg, from); if (!ok2) return;
    if (why !== 'trap' && R() < 0.28 && !wounds.bleed) { wounds.bleed = true; wounds.bt = 0; guide({ id: 'v_bleed', ico: '🩸', title: 'انجرحت وتنزف', short: '🩸 انجرحت وتنزف! استعمل 🩹 ضماد', lines: ['النزيف ياخذ منك قلب كل ٢٥ ثانية لين توقّفه.', 'استعمل 🩹 ضماد من أغراضك (تلقاه بالصناديق) ويوقف على طول.', 'الدم يخلّي أثر على الأرض… الصيادين يتبعونه!'] }); }
    if (why !== 'trap' && R() < 0.07) breakLeg(); if (why !== 'trap' && R() < 0.07 && !wounds.arm) { wounds.arm = true; say('💪 انكسرت يدك! ضربتك صارت أضعف — دوّر 🪵 جبيرة'); }
    drawWounds();
  }
  function breakLeg() { if (wounds.leg) return; wounds.leg = true; say('🦵 انكسرت رجلك! بتعرج وتمشي أبطأ — دوّر 🪵 جبيرة'); drawWounds(); }
  function hurtC(c, dmg, by, why) {
    if (c.dead || c.st === 'down') return false;
    c.hp -= dmg; c.hitT = 0.35; c.v = 0;
    if (by !== 'player' && by && R() < 0.25) c.bleed = true; if (by && R() < 0.06) c.leg = true; if (by && R() < 0.06) c.arm = true;
    if (by === 'player') { c.bleed = c.bleed || R() < 0.3; c.grudgeP++; if (c.ally === 'player') { unAlly(c, 'ضربته!'); } for (const a of C) if (a.ally === c.id && !a.dead) a.grudgeP++; }
    else if (by != null && typeof by === 'number') c.grudge[by] = (c.grudge[by] || 0) + 1;
    if (c.hp <= 0) { if (why === 'poison' || why === 'thirst' || why === 'hunger') kill(c, why === 'poison' ? 'السم' : why === 'thirst' ? 'العطش' : 'الجوع'); else { c.hp = 0; c.st = 'down'; c.downT = 60; c.downBy = by; feedAdd('💔 «' + c.name + '» طاح على الأرض'); } }
    else if (c.hp <= 1 && c.type !== 'hunter') { c.st = 'flee'; c.from = by; c.tt = 8; }
    return true;
  }
  function kill(c, cause) { if (c.dead) return; elims++; c.dead = true; c.st = 'dead'; c.cause = cause; c.hp = 0; feedAdd('💀 «' + c.name + '» طاح (' + cause + ')'); const i = allies.indexOf(c.id); if (i >= 0) { allies.splice(i, 1); say('💀 حليفك «' + c.name + '» طاح…'); } for (const a of C) if (a.ally === c.id) a.ally = null; drawCnt();
    (L.fallenToday = L.fallenToday || []).push({ name: c.name, x: c.x, z: c.z }); if (!alive().length && !pd.final) say('🏆 كل المتسابقين طاحوا… وأنت آخر واحد باقي! فزت بـ«الحياة أو الموت»!'); }
  function unAlly(c, why) { const i = allies.indexOf(c.id); if (i >= 0) allies.splice(i, 1); c.ally = null; say('💔 «' + c.name + '» ما عاد حليفك (' + why + ')'); drawCnt(); }
  // ضربة متسابق على هدف
  function strike(c, tgt) {
    const dmg = c.arm ? 0.5 : 1;
    if (tgt === 'player') { const pl = P(); if (!pl || pd.on) return; const d = Math.hypot(pl.pos.x - c.x, pl.pos.z - c.z); if (d > 2.1 || pl.state === 'roll') return; hurtPlayer(dmg >= 1 ? 1 : (R() < 0.5 ? 1 : 0), new V(c.x, pl.pos.y, c.z));
      if (pl.hp > 0 && c.ally == null && grace <= 0) { /* يتذكّرك */ } }
    else { const t = byId(tgt); if (!t || t.dead) return; const d = Math.hypot(t.x - c.x, t.z - c.z); if (d > 2.1) return; if (R() < 0.75) hurtC(t, dmg, c.id, 'hit'); }
  }

  /* ---------- 🧭 الحركة ---------- */
  function moveToward(c, tx, tz, speed, dt) {
    const want = Math.atan2(tx - c.x, tz - c.z), turn = 6 * dt; c.yaw += Math.max(-turn, Math.min(turn, angDiff(c.yaw, want)));
    if (c.stuck > 0) { c.v = 0; return; }
    if (c.leg) speed *= 0.55; if (c.st === 'down') speed = Math.min(speed, 0.45);
    const look = 1.3, nx = c.x + Math.sin(c.yaw) * look, nz = c.z + Math.cos(c.yaw) * look;
    let bad = !ok(nx, nz) || heightAt(nx, nz) - heightAt(c.x, c.z) > look * 1.3; if (!bad && (c.chk -= dt) <= 0) { c.chk = 0.2; bad = blocked(nx, nz); } // 🏔️ الجرف الحاد ما يطلعونه
    if (bad) { c.yaw += c.side * 3.5 * dt; speed *= 0.5; if (R() < 0.01) c.side = -c.side; }
    const ox = c.x, oz = c.z; c.x += Math.sin(c.yaw) * speed * dt; c.z += Math.cos(c.yaw) * speed * dt; if (!ok(c.x, c.z)) { c.x = ox; c.z = oz; }
    c.v = speed;
    // ما يدخلون ببعض
    for (const o of C) { if (o === c || o.dead) continue; const dx = c.x - o.x, dz = c.z - o.z, d2 = dx * dx + dz * dz; if (d2 < 0.64 && d2 > 1e-4) { const d = Math.sqrt(d2), k = (0.8 - d) / d * 0.5; c.x += dx * k; c.z += dz * k; } }
  }
  const dist = (c, x, z) => Math.hypot(c.x - x, c.z - z);
  const playerHidden = () => { const pl = P(); return pl.prone || pd.on; };
  /* ---------- 🌿 التخبّي: قد إيش أنت مكشوف؟ وقد إيش صوتك عالي؟ ---------- */
  const hideSt = { vis: 1, noise: 6, spike: 0, cover: '', t: 0, tip: 0 }; L.hideState = hideSt;
  const caveC = { x: M.fall.x - 6, z: M.fall.z };
  function calcHide(pl) {
    const x = pl.pos.x, z = pl.pos.z, spd = Math.hypot(pl.vel.x, pl.vel.z); let v = 1, cover = '';
    if (!inPlaza(x, z)) {
      if (Math.hypot(x - caveC.x, z - caveC.z) < 6.5) { v *= 0.3; cover = 'cave'; }
      else { let n1 = 0, n5 = 0; for (const t of trees) { const dx = t.x - x, dz = t.z - z; if (Math.abs(dx) > 5 || Math.abs(dz) > 5) continue; const d2 = dx * dx + dz * dz; if (d2 < 25) { n5++; if (d2 < 5) n1++; } }
        if (n5 >= 3) { v *= 0.45; cover = 'forest'; } else if (n1) { v *= 0.6; cover = 'tree'; } }
      if (pl.prone || pd.on) { v *= 0.4; cover = cover || 'grass'; }
    } else if (pl.prone) v *= 0.75;
    if (spd < 0.3) v *= 0.75; else if (spd > 6) v = Math.min(1, v * 1.4);
    v *= 1 - 0.5 * (L.night || 0); if (pl.state === 'swim') v *= 0.8;
    hideSt.vis = Math.max(0.06, Math.min(1, v)); hideSt.cover = cover;
    let n = spd > 6.2 ? 24 : spd > 3.5 ? 14 : spd > 0.3 ? 6 : 0; if (pl.prone && spd > 0.1) n = 2; if (pl.state === 'swim' && spd > 0.5) n = Math.max(n, 10);
    if (pl.state === 'attack' || pl.state === 'slam' || pl.state === 'spin') hideSt.spike = 18; if (pl.vel.y > 3) hideSt.spike = Math.max(hideSt.spike, 12);
    hideSt.noise = Math.max(n, hideSt.spike);
  }
  // يشوفك؟ يسمعك؟ ولا ما يدري عنك؟
  function sensePlayer(c, d) {
    const pl = P(); if (d < Math.max(1.8, 4.5 * hideSt.vis)) return 'see';
    const Rr = (c.type === 'hunter' ? 42 : 32) * hideSt.vis * (c.type === 'trapper' || c.type === 'hider' ? 1.1 : 1);
    if (d < Rr && Math.abs(angDiff(c.yaw, Math.atan2(pl.pos.x - c.x, pl.pos.z - c.z))) < 1.25) return 'see';
    if (d < hideSt.noise * (c.type === 'hunter' ? 1.35 : 1)) return 'hear';
    return null;
  }
  // هل يشوف الهدف؟ (من قريب يحس فيك بأي اتجاه، ومن بعيد بس قدامه)
  function sees(c, x, z, prone, noisy, hidden) {
    const d = dist(c, x, z); let Rr = (c.type === 'hunter' ? 38 : 30) * (1 - 0.45 * (L.night || 0)); if (prone) Rr *= 0.3; if (hidden) Rr *= 0.35;
    if (noisy && d < 22) return true; if (d > Rr) return false; if (d < 4.5) return true;
    return Math.abs(angDiff(c.yaw, Math.atan2(x - c.x, z - c.z))) < 1.3;
  }
  const isHostile = (c, other) => { // other: 'player' أو متسابق
    if (grace > 0) { // الهدنة… إلا عند صناديق «النبع»: اللي يتقاتل على الصناديق يخاطر
      const pl = P(), ox = other === 'player' ? pl.pos.x : other.x, oz = other === 'player' ? pl.pos.z : other.z; if (tNow < 3 || !inPlaza(c.x, c.z) || !inPlaza(ox, oz)) return false; }
    if (other === 'player') { if (c.ally === 'player') return c.type === 'traitor' && c.betrayT > 0 && tNow > c.betrayT; if (c.grateful > tNow) return false; return true; }
    if (c.ally === other.id || other.ally === c.id) return c.type === 'traitor' && c.betrayT > 0 && tNow > c.betrayT;
    return true;
  };
  // يقرر يهجم؟ (العدوانية × القوة، والجروح تخوّف)
  function wantsFight(c, o, oHp, oMax) {
    if (c.type === 'coward' || c.type === 'hider') return false;
    if (o !== 'player' && calm()) return false;
    let g = c.aggr; if (tNow < 60 && inPlaza(c.x, c.z)) g += 0.3; if (c.hp / c.maxHp < 0.5) g *= 0.4; if (oHp / oMax < 0.5) g += 0.25; if (c.leg) g *= 0.5;
    const grudge = o === 'player' ? c.grudgeP : (c.grudge[o.id] || 0); g += grudge * 0.35;
    return g >= 0.42 + (c.type === 'trapper' ? 0.2 : 0);
  }

  /* ---------- 🧠 عقل المتسابق ---------- */
  function think(c, dt) {
    const pl = P();
    // البقاء: عطش وجوع وسم ونزيف
    c.thirst -= dt * 0.2; c.hunger -= dt * 0.1;
    if (c.poisoned) { c.poison += dt * 0.2; if (c.poison > 30 && c.med > 0) { c.med--; c.poison = 0; c.poisoned = false; } if (c.poison >= 100 && (c.pT = (c.pT || 0) + dt) > 12) { c.pT = 0; hurtC(c, 1, null, 'poison'); } }
    if (c.thirst <= 0 && (c.tT = (c.tT || 0) + dt) > 20) { c.tT = 0; hurtC(c, 1, null, 'thirst'); }
    if (c.hunger <= 0 && (c.hT = (c.hT || 0) + dt) > 35) { c.hT = 0; hurtC(c, 1, null, 'hunger'); }
    if (c.dead) return;
    if (c.bleed) { if (c.band > 0) { c.band--; c.bleed = false; } else { if ((c.bT = (c.bT || 0) + dt) > 30) { c.bT = 0; if (c.st !== 'down') hurtC(c, 1, null, 'bleed'); } if (tNow - c.lastBlood > 1.6) { c.lastBlood = tNow; dropBlood(c.x, c.z, c.id); } } }
    if (!c.bleed && c.thirst > 40 && c.hunger > 40 && c.hp < c.maxHp && c.st !== 'down' && (c.heal += dt) > 90) { c.heal = 0; c.hp++; }
    if (c.stuck > 0) c.stuck -= dt; c.hitT -= dt; c.cd -= dt; c.tt -= dt;
    // 💔 طايح: يزحف بعيد، وينزف لين يموت إلا إذا قوّمه حليف
    if (c.st === 'down') { if (!calm()) c.downT -= dt; if (tNow - c.lastBlood > 1) { c.lastBlood = tNow; dropBlood(c.x, c.z, c.id); }
      const f = c.downBy === 'player' && pl ? pl.pos : c.downBy != null && byId(c.downBy) ? byId(c.downBy) : null; if (f) moveToward(c, c.x + (c.x - f.x), c.z + (c.z - f.z), 0.4, dt); else c.v = 0;
      if (c.downT <= 0) kill(c, 'النزيف'); return; }
    // يدوّر أغراض وهو يمشي (صناديق ما ننرسم، وثمر، وجوز)
    if ((c.lootT = (c.lootT || 0) + dt) > 20) { c.lootT = 0; const r = R(); if (r < 0.05) c.med++; else if (r < 0.13) c.band++; else if (r < 0.25) c.hunger = Math.min(100, c.hunger + 35); }
    // يتعلّم مكان النبع السري من مراقبة الغزلان
    if (!c.knowsSpring && c.poisoned && (c.learnT = (c.learnT || 0) + dt) > 10) { c.learnT = 0; if (R() < (c.type === 'hider' || c.type === 'protector' || c.type === 'trapper' ? 0.05 : 0.02)) c.knowsSpring = true; }
    // 👀 يطالع حوله (كل ٠٫٦ ثانية)
    if ((c.scanT -= dt) <= 0) { c.scanT = 0.6; scan(c); }
    const sp = c.type === 'hunter' ? 4.8 : 4.4;
    // 🤝 يبي يتحالف: يوقف قريب منك ويرفع يده
    if (c.offering > tNow && c.ally == null && pl && (c.st === 'idle' || c.st === 'hide' || c.st === 'scatter')) { const d = dist(c, pl.pos.x, pl.pos.z); if (d < 16) { if (d > 2) moveToward(c, pl.pos.x, pl.pos.z, 1.6, dt); else { c.v = 0; c.yaw += angDiff(c.yaw, Math.atan2(pl.pos.x - c.x, pl.pos.z - c.z)) * Math.min(1, dt * 6); } c.waving = true; return; } }
    c.waving = false;
    if (L.volcAI && L.volcAI(c, dt, moveToward)) return; // 🌋 البركان: يركضون للمخابئ
    switch (c.st) {
      case 'fight': { // يقرّب، يشد ضربته (تشوفها قبل لا تجي)، ويضرب
        const t = c.target === 'player' ? (pd.on || !pl ? null : { x: pl.pos.x, z: pl.pos.z }) : byId(c.target); if (!t || t.dead || (t.st === 'down' && c.target !== 'player')) { if (t && t.st === 'down' && !calm() && (c.type === 'hunter' || R() < 0.3)) { c.st = 'finish'; c.tt = 2.2; break; } c.st = 'idle'; c.tt = 1; break; }
        if (c.target === 'player' && pd.on) { c.st = 'finishP'; c.tt = 2.4; break; }
        const d = dist(c, t.x, t.z);
        if (c.wind > 0) { c.wind -= dt; c.yaw += angDiff(c.yaw, Math.atan2(t.x - c.x, t.z - c.z)) * Math.min(1, dt * 8); c.v = 0; if (c.wind <= 0) { strike(c, c.target); c.cd = 1.15 + R() * 0.5; c.swing = 0.4; } break; }
        if (c.swing > 0) { c.swing -= dt; c.v = 0; break; }
        if (d > 45 || (c.target !== 'player' && calm() && c.cd <= 0 && R() < 0.02)) { c.st = 'idle'; c.want = pick(c.x + (c.x - t.x) * 4, c.z + (c.z - t.z) * 4, 10); c.tt = 0; break; }
        if (d > 1.6) moveToward(c, t.x, t.z, d > 6 ? sp : 2.4, dt); else { c.v = 0; c.yaw += angDiff(c.yaw, Math.atan2(t.x - c.x, t.z - c.z)) * Math.min(1, dt * 8); if (c.cd <= 0) c.wind = 0.42; }
        if (c.hp <= 1 && c.type !== 'hunter') { c.st = 'flee'; c.from = c.target; c.tt = 10; }
        break; }
      case 'finish': { const t = byId(c.target); if (!t || t.dead || t.st !== 'down') { c.st = 'idle'; break; } const d = dist(c, t.x, t.z); if (d > 1.4) { moveToward(c, t.x, t.z, 3, dt); c.tt = 2.2; } else { c.v = 0; if (c.tt <= 0) { kill(t, 'خلّص عليه «' + c.name + '»'); c.st = 'idle'; } } break; }
      case 'finishP': { if (!pd.on || !pl) { c.st = 'idle'; break; } const d = dist(c, pl.pos.x, pl.pos.z); if (d > 1.5) { moveToward(c, pl.pos.x, pl.pos.z, 3.2, dt); c.tt = 2.4; if (d < 8 && !c.warned) { c.warned = true; say('😱 «' + c.name + '» جاي يخلّص عليك! ازحف… أو استعمل 🩹 بسرعة!'); } } else { c.v = 0; if (c.tt <= 0) { killPlayer('«' + c.name + '» خلّص عليك'); c.st = 'idle'; } } break; }
      case 'flee': { const f = c.from === 'player' && pl ? { x: pl.pos.x, z: pl.pos.z } : byId(c.from) || null; if (f) moveToward(c, c.x + (c.x - f.x) * 3, c.z + (c.z - f.z) * 3, sp, dt); if (c.tt <= 0) { c.st = c.type === 'hider' || c.type === 'coward' ? 'hide' : 'idle'; c.want = null; } break; }
      case 'water': { if (!c.want) { const s = c.knowsSpring ? { x: M.secret.x + (R() - 0.5) * 4, z: M.secret.z + (R() - 0.5) * 4 } : shore.reduce((b, p) => (dist(c, p.x, p.z) < dist(c, b.x, b.z) ? p : b), shore[0]); c.want = s; }
        if (dist(c, c.want.x, c.want.z) > 1.2) moveToward(c, c.want.x, c.want.z, 2.2, dt); else { c.v = 0; c.st = 'drink'; c.tt = 4; } break; }
      case 'drink': c.v = 0; if (c.tt <= 0) { c.thirst = 100; if (!c.knowsSpring) { c.poison += 14; c.poisoned = true; } c.st = 'idle'; c.want = null; } break;
      case 'hide': { if (!c.want) { const s = hideSpots.reduce((b, p) => (dist(c, p.x, p.z) < dist(c, b.x, b.z) ? p : b), hideSpots[0]); c.want = { x: s.x + (R() - 0.5) * 2, z: s.z + (R() - 0.5) * 2 }; }
        if (dist(c, c.want.x, c.want.z) > 1) moveToward(c, c.want.x, c.want.z, 2.6, dt); else { c.v = 0; c.hiding = true; } if (c.tt <= -60 && c.type !== 'hider') { c.st = 'idle'; c.hiding = false; c.want = null; } break; }
      case 'trap': { if (!c.want) { const s = R() < 0.6 && shore.length ? shore[Math.floor(R() * shore.length)] : { x: M.secret.x + (R() - 0.5) * 30, z: M.secret.z + (R() - 0.5) * 30 }; c.want = pick(s.x, s.z, 6) || s; }
        if (dist(c, c.want.x, c.want.z) > 1) moveToward(c, c.want.x, c.want.z, 2.4, dt); else { c.v = 0; if (c.tt <= 0) { placeTrap(c.x, c.z, c.id); c.traps++; c.st = 'hide'; c.want = null; c.tt = 40; } } break; }
      case 'follow': { const a = c.ally === 'player' ? (pl ? { x: pl.pos.x, z: pl.pos.z } : null) : byId(c.ally); if (!a || a.dead) { c.st = 'idle'; c.ally = null; break; }
        if (c.ally === 'player' && pd.on) { const d = dist(c, a.x, a.z); if (d > 1.3) moveToward(c, a.x, a.z, sp, dt); else { c.v = 0; c.revT = (c.revT || 0) + dt; if (c.revT > 4) { c.revT = 0; revivePlayer('🤝 «' + c.name + '» قوّمك!'); } } break; }
        if (a.st === 'down' && c.ally !== 'player') { const d = dist(c, a.x, a.z); if (d > 1.3) moveToward(c, a.x, a.z, sp, dt); else { c.v = 0; c.revT = (c.revT || 0) + dt; if (c.revT > 4) { c.revT = 0; a.st = 'idle'; a.hp = 2; feedAdd('🤝 «' + c.name + '» قوّم «' + a.name + '»'); } } break; }
        const d = dist(c, a.x, a.z); if (d > 6) moveToward(c, a.x, a.z, d > 14 ? sp : 2.2, dt); else c.v = 0; break; }
      case 'rush': { // 📦 يركض لصناديق «النبع»
        let U = c.crate; if (!U || U.off) { U = null; let bd2 = 1e9; for (const q of L.springCrates || []) if (!q.off) { const d = dist(c, q.x, q.z); if (d < bd2) { bd2 = d; U = q; } } c.crate = U; if (!U || bd2 > 22 || R() < 0.25) { c.st = 'scatter'; c.want = null; break; } }
        if (dist(c, U.x, U.z) > 1.1) { moveToward(c, U.x, U.z, 4.6, dt); c.tt = 1.2; } else { c.v = 0; if (c.tt <= 0) { const got = U.aiOpen(); if (got) { for (const k of got) { if (k === 'water') c.thirst = 100; else if (k === 'food') c.hunger = 100; else if (k === 'band') c.band++; else if (k === 'med') c.med++; else if (k === 'splint') c.leg = false; } if (got.length && dist(c, pl.pos.x, pl.pos.z) < 25) feedAdd('📦 «' + c.name + '» أخذ صندوق'); } c.st = 'scatter'; c.want = null; c.crate = null; } }
        break; }
      case 'inv': { // ❓ سمع صوت… يروح يشوف
        if (!c.want) { c.st = 'idle'; break; } if (dist(c, c.want.x, c.want.z) > 1.4 && c.tt > 4) moveToward(c, c.want.x, c.want.z, c.type === 'hunter' ? 3.2 : 2.4, dt); else { c.v = 0; c.yaw += dt * 1.4 * c.side; if (c.tt <= 0) { c.st = 'idle'; c.want = null; c.tt = 2; } } break; }
      case 'scatter': { if (!c.want) c.want = pick(c.x * 6 + (R() - 0.5) * 60, c.z * 6 + (R() - 0.5) * 60, 25) || pick(c.x, c.z, 60) || { x: c.x * 3, z: c.z * 3 };
        if (dist(c, c.want.x, c.want.z) > 1.5 && c.tt > -40) moveToward(c, c.want.x, c.want.z, c.type === 'coward' || c.type === 'hider' ? 5 : 4.4, dt); else { c.st = 'idle'; c.want = null; c.tt = 2; } break; }
      default: { // idle / wander
        if (c.ally != null && !(c.type === 'traitor' && c.betrayT && tNow > c.betrayT)) { c.st = 'follow'; break; }
        if (c.thirst < 35) { c.st = 'water'; c.want = null; break; }
        if (c.type === 'hider' || c.type === 'coward' && R() < 0.5) { c.st = 'hide'; c.want = null; c.tt = 0; break; }
        if (c.type === 'trapper' && c.traps < 4 && tNow > 20 && R() < 0.02) { c.st = 'trap'; c.want = null; c.tt = 3; break; }
        // الصيّاد: يتبع الدم والحيوانات اللي انفزعت
        if (c.type === 'hunter' && (!c.want || c.tt <= 0)) { let best = null; for (const b of blood) if (b.who !== c.id && tNow - b.t < 60 && dist(c, b.x, b.z) < 35 && (!best || b.t > best.t)) best = b;
          const al = (L.alarm || []).filter((a) => tNow - (a.t || 0) < 20 && dist(c, a.x, a.z) < 90).pop();
          if (best) { c.want = { x: best.x, z: best.z }; c.tt = 3; } else if (al) { c.want = { x: al.x, z: al.z }; c.tt = 12; } }
        if (!c.want || c.tt <= -30) { c.want = pick(c.x, c.z, c.type === 'hunter' ? 70 : 40) || { x: 0, z: 0 }; c.tt = 0; }
        if (dist(c, c.want.x, c.want.z) > 1.2) moveToward(c, c.want.x, c.want.z, c.type === 'hunter' ? 2.6 : 1.7, dt); else { c.v = 0; c.want = null; c.tt = 2 + R() * 5; }
      }
    }
    // الخاين: يجي وقته
    if (c.type === 'traitor' && c.ally != null && c.betrayT && tNow > c.betrayT && c.st === 'follow') {
      if (c.ally === 'player') { const i = allies.indexOf(c.id); if (i >= 0) allies.splice(i, 1); say('🗡️ «' + c.name + '» خانك!! كان يتظاهر إنه حليفك'); c.grudgeP = 3; c.target = 'player'; c.st = 'fight'; c.ally = null; drawCnt(); }
      else { const a = byId(c.ally); feedAdd('🗡️ «' + c.name + '» خان «' + a.name + '»'); a.ally = null; c.ally = null; c.target = a.id; c.st = 'fight'; c.grudge[a.id] = 3; }
    }
    // الفخاخ
    for (const T of traps) if (T.armed && T.owner !== c.id && Math.abs(T.x - c.x) < 0.5 && Math.abs(T.z - c.z) < 0.5) springTrap(T, c);
  }
  // 👀 يطالع: مين قريب؟ يهجم، يهرب، ولا يتجاهل؟
  function scan(c) {
    if (['fight', 'finish', 'finishP', 'down', 'dead', 'drink'].includes(c.st) && c.st !== 'drink') return;
    const pl = P(); let best = null, bd = 1e9;
    if (pl && !pd.final) { const v = Math.hypot(pl.vel.x, pl.vel.z), d = dist(c, pl.pos.x, pl.pos.z);
      const sense = d < 60 ? sensePlayer(c, d) : null; void v;
      if (sense === 'hear' && isHostile(c, 'player') && c.type !== 'coward' && c.type !== 'hider' && (c.aggr >= 0.2 || c.grudgeP > 0) && !['flee', 'hide', 'fight', 'inv', 'water', 'drink', 'follow'].includes(c.st)) { c.st = 'inv'; c.want = { x: pl.pos.x + (R() - 0.5) * 4, z: pl.pos.z + (R() - 0.5) * 4 }; c.tt = 14; }
      if (sense === 'see') { L.lastSeen = { x: pl.pos.x, z: pl.pos.z, t: tNow };
        if (pd.on && isHostile(c, 'player') && (c.type === 'hunter' || c.grudgeP > 0)) { c.target = 'player'; c.st = 'finishP'; c.tt = 2.4; return; }
        if (isHostile(c, 'player') && wantsFight(c, 'player', pl.hp, pl.maxHp) && C.filter((o) => o.st === 'fight' && o.target === 'player' && !o.dead).length < 2) { best = 'player'; bd = d; }
        else if (isHostile(c, 'player') && (c.type === 'coward' || c.type === 'hider' || c.hp <= 1) && d < 14) { c.st = 'flee'; c.from = 'player'; c.tt = 6; return; }
        else if (!c.ally && c.offerCd < tNow && (c.type === 'traitor' || c.type === 'normal' || c.grateful > tNow) && d < 9 && allies.length < 2 && c.grudgeP === 0) { c.offering = tNow + 12; }
      } }
    for (const o of C) { if (o === c || o.dead) continue; const d = dist(c, o.x, o.z); if (d > 45 || d >= bd) continue;
      if (!sees(c, o.x, o.z, false, o.v > 4, o.hiding)) continue;
      if (o.st === 'down' && !calm() && isHostile(c, o) && (c.type === 'hunter' || (c.grudge[o.id] || 0) > 0)) { c.target = o.id; c.st = 'finish'; c.tt = 2.2; return; }
      if (isHostile(c, o) && wantsFight(c, o, o.hp, o.maxHp)) { best = o; bd = d; }
      else if (isHostile(c, o) && (c.type === 'coward' || c.type === 'hider') && d < 12 && o.type !== 'coward') { c.st = 'flee'; c.from = o.id; c.tt = 6; return; }
      // الحامي: يدافع عن اللي يحميه
      if (c.type === 'protector' && c.ally != null && o.target === c.ally && o.st === 'fight') { best = o; bd = d; }
      // الخاين: يدوّر حليف
      if (c.type === 'traitor' && c.ally == null && o.ally == null && o.type === 'normal' && d < 10) { c.ally = o.id; o.ally = c.id; c.betrayT = tNow + 120 + R() * 180; }
    }
    // حليفك ينضرب؟ حلفاءك يدافعون عنك
    if (c.ally === 'player' && !(c.type === 'traitor' && tNow > c.betrayT)) { for (const o of C) if (!o.dead && o.st === 'fight' && o.target === 'player' && dist(c, o.x, o.z) < 30) { best = o; break; } }
    if (best) { c.target = best === 'player' ? 'player' : best.id; c.st = 'fight'; c.hiding = false; }
  }

  /* ---------- 💔 أنت طايح ---------- */
  L.onPlayerDown = () => {
    if (pd.final) return false; if (pd.on) return true;
    const pl = P(); pd.on = true; pd.t = 45; pl.hp = 0; pl.lockProne = true; pl.prone = true; drawWounds();
    guide({ id: 'v_down', ico: '💔', title: 'طحت على الأرض!', short: '💔 طحت! ازحف وتخبّى… 🩹 ضماد يقومك، أو حليفك. عندك ٤٥ ثانية',
      lines: ['ما متّ للحين — عندك ٤٥ ثانية قبل ما تنزف لآخرها.', 'ازحف بالعصا وتخبّى بالعشب أو ورا صخرة عشان ما يخلّصون عليك.', 'إذا معك 🩹 ضماد استعمله وتقوم. أو حليفك 🤝 يجي يقومك.'] }); return true;
  };
  function revivePlayer(msg) { const pl = P(); pd.on = false; pl.lockProne = false; pl.prone = false; pl.hp = Math.min(pl.maxHp, 2); pl.inv = 2; pl.g.hud && pl.g.hud(); say(msg); drawWounds(); }
  function killPlayer(msg) { if (pd.final) return; pd.final = true; pd.on = false; const pl = P(); pl.lockProne = false; L.deathMsg = '💀 ' + msg + '… طحت بالمركز ' + (alive().length + 1) + ' من ٥٠. المباراة بدأت من جديد عند «النبع».'; pl.g.onDeath && pl.g.onDeath(); }
  L.reviveWithBandage = () => { if (!pd.on) return false; revivePlayer('🩹 ربطت جروحك وقمت… بس انتبه، عندك قلبين بس'); wounds.bleed = false; return true; };

  /* ---------- 🤝 أزرار: تحالف، تقويم، فخ ---------- */
  const offerU = K.usable({ pos: new V(0, -999, 0), r: 2.6, label: '🤝 تحالف', off: true, use: () => { const c = offerU.c; if (!c || c.dead) return; c.ally = 'player'; c.offering = 0; allies.push(c.id); c.st = 'follow'; if (c.type === 'traitor') c.betrayT = tNow + 120 + R() * 150;
    say('🤝 «' + c.name + '» صار حليفك! بيمشي معك ويدافع عنك' + (allies.length >= 2 ? ' (عندك حليفين، هذا الحد)' : '')); drawCnt(); } });
  const reviveU = K.usable({ pos: new V(0, -999, 0), r: 1.8, label: '🤝 ساعده يقوم', off: true, use: () => { const c = reviveU.c; if (!c || c.st !== 'down') return; c.st = 'idle'; c.hp = 2; c.grateful = tNow + 600; c.grudgeP = 0; c.offerCd = 0;
    say('🙏 قوّمت «' + c.name + '»… بيتذكّر إنك ساعدته (ما راح يهجم عليك)' + (c.type !== 'hunter' && allies.length < 2 ? ' — ويمكن يتحالف معك' : '')); feedAdd('🤝 أنت قوّمت «' + c.name + '»'); } });

  /* ---------- 🧍 الرسم: القريبين بشكل إنسان حقيقي، والبعيدين بقطعة ---------- */
  const NEAR = lite ? 6 : 9, root = new THREE.Group(); root.userData.nobatch = true; L.add(root);
  // البعيد: جسم بلون ملابسه + راس بلون البشرة (رسمتين بس للكل)
  const proxyG = new THREE.CapsuleGeometry(0.21, 0.95, 2, 6); proxyG.translate(0, 0.74, 0);
  const proxy = new THREE.InstancedMesh(proxyG, own(new THREE.MeshLambertMaterial({ color: 0xffffff })), 49); proxy.frustumCulled = false; proxy.userData.nobatch = true; L.add(proxy);
  const headG = new THREE.SphereGeometry(0.15, 8, 6); headG.translate(0, 1.58, 0);
  const heads = new THREE.InstancedMesh(headG, own(new THREE.MeshLambertMaterial({ color: 0xd8a47c })), 49); heads.frustumCulled = false; heads.userData.nobatch = true; L.add(heads);
  const kits = {}, rigs = new Map(); let clips = null;
  const getKit = (look) => (kits[look] = kits[look] || loadLook(look).then((k) => { clips = guardClips(); return k; }).catch((e) => { console.warn('look', look, e); return null; }));
  ['cm1', 'cf1'].forEach(getKit); // نجهّز من البداية
  function rigFor(c) {
    if (rigs.has(c.id)) return rigs.get(c.id);
    const kit = kits[c.look] && kits[c.look]._v; if (!kit) { if (!kits[c.look]) getKit(c.look); if (kits[c.look] && !kits[c.look]._w) { kits[c.look]._w = true; kits[c.look].then((k) => { kits[c.look]._v = k; }); } return null; }
    const model = skClone(kit.scene), inner = new THREE.Group(), wrap = new THREE.Group(); inner.add(model); inner.scale.setScalar(kit.s); inner.position.copy(kit.off); wrap.add(inner);
    const meshes = []; model.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; meshes.push(o); } });
    const tag = textSprite(c.name, { size: 44, scale: 0.42, glow: '#000' }); tag.position.y = 2.15; wrap.add(tag);
    const q = textSprite('❓', { size: 60, scale: 0.55, glow: '#000' }), ex = textSprite('❗', { size: 60, scale: 0.6, glow: '#000' }); q.position.y = ex.position.y = 2.55; q.visible = ex.visible = false; wrap.add(q); wrap.add(ex);
    wrap.userData.nobatch = true; root.add(wrap);
    const r = { wrap, q, ex, meshes, sh: true, mixer: new THREE.AnimationMixer(model), cur: null, name: '', tag, tagAlly: null }; rigs.set(c.id, r);
    if (rigs.size > NEAR + 6) { const P0 = P(); let far = null, fd = -1; for (const [id, q] of rigs) { if (q.wrap.visible) continue; const o = byId(id), d = P0 ? dist(o, P0.pos.x, P0.pos.z) : 0; if (d > fd) { fd = d; far = id; } } if (far != null) { const fr = rigs.get(far); fr.wrap.removeFromParent(); dropRig(fr); rigs.delete(far); } }
    return r;
  }
  /* 🧹 G-05: البعيد اللي ينشال: عظامه وأسماؤه (صور) تنمسح — الشكل مشترك مع باقي النسخ فيبقى */
  function dropRig(r) { r.mixer.stopAllAction(); r.wrap.traverse((o) => { if (o.isSkinnedMesh && o.skeleton) o.skeleton.dispose(); if (o.isSprite && o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); }
  const ONCE = { Death01: 1, Hit_Chest: 1, PickUp_Table: 0 };
  function pose(c, r, dt) {
    let name = 'Idle_Loop', ts = 1;
    if (c.dead || c.st === 'down') name = 'Death01';
    else if (c.hitT > 0) name = 'Hit_Chest';
    else if (c.wind > 0 || c.swing > 0) { name = c.id % 3 === 0 ? 'Punch_Cross' : c.id % 3 === 1 ? 'Melee_Hook' : 'Punch_Jab'; ts = 1.2; }
    else if (c.st === 'drink' || c.st === 'trap' && c.v < 0.1 || (c.st === 'follow' && c.revT > 0)) name = 'Crouch_Idle_Loop';
    else if (c.hiding && c.v < 0.1) name = 'Crouch_Idle_Loop';
    else if (c.v > 3.3) { name = 'Sprint_Loop'; ts = Math.max(0.7, c.v / 5.5); }
    else if (c.v > 2) { name = 'Jog_Fwd_Loop'; ts = c.v / 3.2; }
    else if (c.v > 0.2) { name = 'Walk_Loop'; ts = (c.leg ? 0.7 : 1) * Math.max(0.6, c.v / 1.5); }
    else if (c.waving) name = 'Yes';
    else if (c.st === 'fight') name = 'Sword_Idle';
    else if (c.type === 'protector' || c.type === 'hunter') name = 'Idle_FoldArms_Loop';
    if (r.name !== name && clips && !(r.fb === name && !clips[name])) { const clip = clips[name] || clips.Idle_Loop; const a = r.mixer.clipAction(clip); a.reset(); a.enabled = true;
      if (name === 'Death01' || name === 'Hit_Chest') { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; } else a.setLoop(THREE.LoopRepeat, Infinity);
      a.fadeIn(name === 'Hit_Chest' ? 0.06 : 0.22).play(); if (r.cur) r.cur.fadeOut(0.22); r.cur = a; r.fb = clips[name] ? null : name; r.name = r.fb ? '' : name; }
    if (r.cur) r.cur.timeScale = ts; r.mixer.update(dt);
    // العرج: يميل مع كل خطوة
    r.wrap.rotation.z = c.leg && c.v > 0.2 ? Math.sin(tNow * 7) * 0.08 : 0;
  }

  /* ---------- ⏱️ كل إطار ---------- */
  let feedT = 0, drawT = 0; const col = new THREE.Color();
  L.anim.push((dt) => {
    const pl = P(); if (!pl) return; dt = Math.min(dt, 0.05);
    if (!L.started) { countdown(pl, dt); poseAll(pl, dt); return; }
    tNow += dt;
    if ((hideSt.t -= dt) <= 0) { hideSt.t = 0.2; hideSt.spike = Math.max(0, hideSt.spike - 4); calcHide(pl); drawEye(); }
    if (grace > 0) { grace -= dt; if (grace <= 0) say('⚔️ الهدنة خلصت! من الحين الكل ممكن يهجم… تخبّى أو استعد'); }
    // كل متسابق: القريب كل إطار، والبعيد كل ٠٫٣ ثانية
    for (const c of C) { if (c.dead && c.st === 'dead') continue; const far = Math.abs(c.x - pl.pos.x) + Math.abs(c.z - pl.pos.z) > 140; if (far) { c.acc += dt; if (c.acc < 0.3) continue; think(c, c.acc); c.acc = 0; } else think(c, dt); }
    // 💔 أنت طايح
    if (pd.on) { pd.t -= dt; pl.lockProne = true; pl.prone = true; L.survSpeed = 0.35; if (pd.t <= 0) killPlayer('نزفت لين ما قدرت تقوم'); else if (Math.floor(pd.t) % 10 === 0 && Math.floor(pd.t + dt) % 10 !== 0) say('💔 باقي ' + Math.ceil(pd.t) + ' ثانية… 🩹 أو حليف يقومك'); }
    // 🩸 جروحك
    if (wounds.bleed && !pd.on) { if ((wounds.bt += dt) > 25) { wounds.bt = 0; if (pl.hp > 0) { pl.hp--; pl.g.hud && pl.g.hud(); pl.g.flashHurt && pl.g.flashHurt(); if (pl.hp <= 0) pl.g.onDeath(); else say('🩸 النزيف يضعفك… (-❤️) استعمل 🩹'); } } if ((wounds.dt = (wounds.dt || 0) + dt) > 1.4) { wounds.dt = 0; dropBlood(pl.pos.x, pl.pos.z, 'player'); } }
    if (wounds.stuck > 0) { wounds.stuck -= dt; pl.vel.x = pl.vel.z = 0; }
    if (wounds.leg && !pd.on) L.survSpeed = Math.min(L.survSpeed, 0.6);
    L.armWeak = wounds.arm;
    // فخاخ عليك
    for (const T of traps) if (T.armed && Math.abs(T.x - pl.pos.x) < 0.45 && Math.abs(T.z - pl.pos.z) < 0.45 && pl.onGround && !pl.prone) springTrap(T, 'player');
    // أزرار حسب القرب
    { let bo = null, bd = 2.6; for (const c of C) if (!c.dead && c.offering > tNow && c.st !== 'fight') { const d = dist(c, pl.pos.x, pl.pos.z); if (d < bd) { bd = d; bo = c; } }
      if (bo && allies.length < 2) { offerU.off = false; offerU.c = bo; offerU.pos.set(bo.x, pl.pos.y, bo.z); offerU.label = '🤝 «' + bo.name + '» يبي يتحالف معك'; if (!bo.offerSaid) { bo.offerSaid = true; say('🤝 «' + bo.name + '» رفع يده… يبي يتحالف معك. اضغط ✋ عشان توافق'); } } else { offerU.off = true; offerU.pos.y = -999; }
      let dn = null; for (const c of C) if (c.st === 'down' && !c.dead && dist(c, pl.pos.x, pl.pos.z) < 1.8) dn = c;
      if (dn) { reviveU.off = false; reviveU.c = dn; reviveU.pos.set(dn.x, pl.pos.y, dn.z); reviveU.label = '🤝 ساعد «' + dn.name + '» يقوم (أو اضربه وخلّص عليه)'; } else { reviveU.off = true; reviveU.pos.y = -999; }
      let tr = null; for (const T of traps) if (T.armed && Math.hypot(T.x - pl.pos.x, T.z - pl.pos.z) < 1.3) tr = T; if (tr) { trapU.off = false; trapU.T = tr; trapU.pos.set(tr.x, pl.pos.y, tr.z); } else { trapU.off = true; trapU.pos.y = -999; } }
    poseAll(pl, dt);
    if ((feedT -= dt) <= 0) { feedT = 1; drawCnt(); drawWounds(); }
  });


  /* ---------- 🏁 البداية عند «النبع»: منصّات + عدّ تنازلي ---------- */
  const pedG = new THREE.CylinderGeometry(0.55, 0.68, 0.34, 10); pedG.translate(0, 0.02, 0);
  const peds = new THREE.InstancedMesh(pedG, own(new THREE.MeshLambertMaterial({ color: 0xa9a49a })), 50); peds.userData.nobatch = true; peds.receiveShadow = true;
  for (let i = 0; i < 50; i++) { const a = -Math.PI / 2 + i / 50 * TAU, x = Math.cos(a) * RING, z = Math.sin(a) * RING; _m4.compose(_p.set(x, heightAt(x, z), z), _q.identity(), _s.set(1, 1, 1)); peds.setMatrixAt(i, _m4); }
  _q.setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)); L.add(peds);
  for (const c of C) { c.yaw = Math.atan2(M.spring.x - c.x, M.spring.z - c.z); c.y = heightAt(c.x, c.z) + 0.2; }
  const cd = document.createElement('div'); cd.id = 'vCount'; cd.style.cssText = 'position:fixed;left:50%;top:34%;transform:translate(-50%,-50%);z-index:30;pointer-events:none;text-align:center;font:900 84px system-ui,Tahoma,sans-serif;color:#fde68a;text-shadow:0 4px 18px #000,0 0 30px #f59e0b88;transition:opacity .4s';
  document.body.appendChild(cd); (L.onDispose = L.onDispose || []).push(() => cd.remove());
  let pre = 10, preShown = -1; const startPos = { x: 0, z: -RING };
  L.started = !!L.train; if (L.train) { cd.style.display = 'none'; cnt.style.display = 'none'; } /* 🎓 التدريب يبدأ على طول */
  function countdown(pl, dt) {
    if (pre === 10) guide({ id: 'v_start', ico: '🏁', title: 'لعبة «الحياة أو الموت»', short: '🏁 اثبت على منصّتك… الصناديق بالنص، والهدنة ١٥ ثانية برّا الساحة',
      lines: ['أنت على منصّتك حول «النبع»، ومعك ٤٩ متسابق. آخر واحد يبقى هو الفايز.',
        'بعد العدّ: الصناديق بالنص فيها أكل وماء وضماد وسلاح… بس عند الصناديق ما فيه هدنة!',
        'برّا الساحة فيه هدنة ١٥ ثانية. تقدر تركض بعيد وتتخبّى بدل ما تتقاتل.',
        '👁️ شريط العين = كم يشوفونك (أخضر = مخفي). 🔊 شريط الصوت = الركض يسمعونه من بعيد.',
        '💧🍖⚡ راقب العطش والجوع والطاقة. واليوم ٦ دقايق تقريباً، وبالليل التخبّي أسهل.'] });
    pre -= dt; pl.pos.x = startPos.x; pl.pos.z = startPos.z; pl.vel.x = pl.vel.z = 0;
    const n = Math.ceil(pre), g = pl.g;
    if (n !== preShown) { preShown = n; if (n > 0) { cd.innerHTML = n.toLocaleString('ar-SA') + '<div style="font-size:15px;font-weight:800;color:#fff">اثبت على منصّتك…</div>'; cd.style.opacity = 1; g.sfx && g.sfx.tone && g.sfx.tone(n <= 3 ? 660 : 440, n <= 3 ? 660 : 440, 0.12, 'square', 0.04); } }
    if (pre <= 0) {
      L.started = true; cd.innerHTML = 'انطلق! 🏃'; g.sfx && g.sfx.tone && g.sfx.tone(330, 990, 0.7, 'sawtooth', 0.06); g.shake && g.shake(0.3); setTimeout(() => { cd.style.opacity = 0; }, 900);
      say('🏃 انطلقت المباراة! هدنة ١٥ ثانية برّا ساحة «النبع»… بس عند الصناديق ما فيه هدنة');
      for (const c of C) { const rush = c.type === 'hunter' || c.type === 'protector' && R() < 0.5 || (c.type === 'normal' || c.type === 'traitor' || c.type === 'trapper') && R() < 0.4; c.st = rush ? 'rush' : 'scatter'; c.want = null; c.tt = rush ? 0 : R() * 0.6; }
    }
  }

  /* ---------- 👁️ مؤشر التخبّي والصوت ---------- */
  const eye = document.createElement('div'); eye.className = 'sb'; eye.title = 'قد إيش أنت مكشوف'; eye.innerHTML = '<i>👁️</i><b><s></s></b>';
  const ear = document.createElement('div'); ear.className = 'sb'; ear.title = 'قد إيش صوتك عالي'; ear.innerHTML = '<i>🔊</i><b><s></s></b>';
  if (hud) { const ref = hud.querySelector('#survBag'); hud.insertBefore(eye, ref || null); hud.insertBefore(ear, ref || null); }
  const COVER = { cave: '🕳️ مخفي بالكهف', forest: '🌲 مخفي بين الشجر', tree: '🌳 ورا شجرة', grass: '🌾 منبطح بالعشب' };
  function drawEye() {
    const v = hideSt.vis, es = eye.querySelector('s'), as = ear.querySelector('s');
    es.style.width = Math.round(v * 100) + '%'; es.style.background = v < 0.3 ? '#22c55e' : v < 0.6 ? '#eab308' : '#ef4444';
    as.style.width = Math.round(Math.min(1, hideSt.noise / 24) * 100) + '%'; as.style.background = hideSt.noise > 13 ? '#f97316' : '#93c5fd';
    eye.title = hideSt.cover ? COVER[hideSt.cover] : 'مكشوف';
    if (hideSt.cover && v < 0.3 && !A.tipShown) { A.tipShown = 1; guide({ id: 'v_hide', ico: '🤫', title: 'أنت متخبّي', short: '🤫 ' + COVER[hideSt.cover] + '… لا تركض', lines: [COVER[hideSt.cover] + ' — شريط 👁️ أخضر يعني صعب يشوفونك.', 'لا تركض: 🔊 الركض يسمعونه من بعيد. امشِ بهدوء أو انبطح.', '❓ فوق راس المتسابق = سمع شي وجاي يدوّر. ❗ = شافك!'] }); }
  }

  /* ---------- 🎨 الرسم: القريبين بشكل إنسان، والبعيدين بقطعة ---------- */
  function poseAll(pl, dt) {
    const near = C.map((c) => ({ c, d: dist(c, pl.pos.x, pl.pos.z) })).filter((o) => o.d < 70 && (!o.c.dead || o.d < 35)).sort((a, b) => a.d - b.d).slice(0, NEAR);
    const nearSet = new Set(near.map((o) => o.c.id));
    for (const [id, r] of rigs) if (!nearSet.has(id)) r.wrap.visible = false;
    let rank = 0; for (const { c, d } of near) { const r = rigFor(c); if (!r) continue; r.wrap.visible = true; { const sh = rank++ < 4 && d < 15; // الظل لأقرب ٤ بس (كل واحد ٨–١٣ قطعة)
      if (sh !== r.sh) { r.sh = sh; for (const m of r.meshes) m.castShadow = sh; } } c.y = heightAt(c.x, c.z) + (L.started ? 0 : 0.19); r.wrap.position.set(c.x, c.y, c.z); r.wrap.rotation.y = c.yaw; pose(c, r, d > 30 ? dt : dt);
      r.tag.visible = d < 16 && !c.dead; { const mk = c.dead || c.st === 'down' ? '' : c.st === 'inv' ? '?' : (c.st === 'fight' || c.st === 'finishP') && c.target === 'player' ? '!' : ''; r.q.visible = mk === '?' && d < 40; r.ex.visible = mk === '!' && d < 40; } if (c.ally === 'player' && !r.ally) { r.ally = true; r.tag.material.color.setHex(0x86efac); } else if (c.ally !== 'player' && r.ally) { r.ally = false; r.tag.material.color.setHex(0xffffff); } }
    // البعيدين: قطعة بسيطة
    if ((drawT -= dt) <= 0) { drawT = 0.1; let n = 0; for (const c of C) { if (c.dead || nearSet.has(c.id)) continue; const d = dist(c, pl.pos.x, pl.pos.z); if (d > 200) continue;
      _m4.compose(_p.set(c.x, heightAt(c.x, c.z) + (L.started ? 0 : 0.19), c.z), _q.identity(), _s.set(1, c.st === 'down' ? 0.3 : c.hiding ? 0.6 : 1, 1)); proxy.setMatrixAt(n, _m4); heads.setMatrixAt(n, _m4); proxy.setColorAt(n, col.setHex(LOOK_COL[c.look]).offsetHSL(0, 0, 0.08)); n++; }
      proxy.count = heads.count = n; proxy.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = true; if (proxy.instanceColor) proxy.instanceColor.needsUpdate = true; _q.setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)); }
  }

  /* ---------- 🎯 ضرباتك على المتسابقين ---------- */
  const hitOne = (c, dmg, from) => { if (c.dead) return false; if (c.st === 'down') { kill(c, 'أنت خلّصت عليه'); say('🗡️ خلّصت على «' + c.name + '»… باقي ' + (alive().length + 1)); return true; }
    if (L.armWeak) dmg *= 0.5; hurtC(c, dmg, 'player', 'hit'); const pl = P(); pl.g.fx && pl.g.fx.emit && pl.g.fx.emit(new V(c.x, c.y + 1.4, c.z), { color: 0xffffff, count: 12, speed: 6, life: 0.25, size: 0.18, grav: 4 }); pl.g.sfx && pl.g.sfx.hit && pl.g.sfx.hit();
    if (c.st !== 'flee' && c.st !== 'down' && !c.dead && c.type !== 'coward') { c.target = 'player'; c.st = 'fight'; c.cd = Math.max(c.cd, 0.5); }
    if (c.ally === 'player') unAlly(c, 'ضربته'); return true; };
  L.foes = {
    hitArc(p, yaw, range, cosMin, dmg) { let n = 0; const fx = Math.sin(yaw), fz = Math.cos(yaw); for (const c of C) { if (c.dead) continue; const dx = c.x - p.x, dz = c.z - p.z, d = Math.hypot(dx, dz); if (d > range || Math.abs((c.y || heightAt(c.x, c.z)) - p.y) > 2) continue; if (d > 0.6 && (dx * fx + dz * fz) / d < cosMin) continue; if (hitOne(c, dmg, p)) n++; } return n; },
    hitRadius(p, r, dmg) { let n = 0; for (const c of C) if (!c.dead && Math.hypot(c.x - p.x, c.z - p.z) < r && hitOne(c, dmg, p)) n++; return n; },
    nearest(p, maxD) { let best = null, bd = maxD; for (const c of C) { if (c.dead || c.ally === 'player') continue; const d = Math.hypot(c.x - p.x, c.z - p.z); if (d < bd) { bd = d; best = c; } } return best ? { pos: new V(best.x, best.y, best.z) } : null; },
  };
  L.contestApi = { hideSpots, C, allies, wounds, pd, traps, blood, TYPE_AR, kill, alive, killPlayer };
}
