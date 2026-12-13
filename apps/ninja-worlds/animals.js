// 🦌 حيوانات «وادي الأزهار» (المرحلة ٤٩.٢)
// غزلان وأيائل وثعالب: موديلات Quaternius المجانية (CC0) بحركاتها الحقيقية (أكل، مشي، ركض، نظرة).
// أرانب وسناجب وطيور: من صنعنا (رسم جماعي = رسمة وحدة لكل نوع).
// كل حيوان «يعيش» بالوادي كله، بس الأقرب لك بس ينرسم بالموديل المتحرك (الأداء).
// السلوك: القطيع يرعى ويمشي سوا، ويحس فيك من بعيد إذا تركض، ومن قريب إذا تمشي على بطنك. إذا انفزع واحد ينفزع القطيع كله.
// كل انفزاع ينسجل بـ L.alarm (بالخطوة ٤٩.٥ المتسابقين يشوفون الحيوانات الهاربة ويعرفون وينك).
import * as THREE from 'three';
import { GLTFLoader } from 'gltf';
import { MeshoptDecoder } from '../saeq-albatal/lib/libs/meshopt_decoder.module.js';
import { clone as skClone } from '../saeq-albatal/lib/utils/SkeletonUtils.js';
import { mergeGeometries } from '../saeq-albatal/lib/utils/BufferGeometryUtils.js';

const V = THREE.Vector3, TAU = Math.PI * 2;
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const own = (m) => { m.userData.own = true; return m; };

/* ---------- الموديلات (تنحمّل مرة وحدة) ---------- */
const GLB = {};
function loadKind(name) {
  if (GLB[name]) return GLB[name];
  return (GLB[name] = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('models/animals/' + name + '.glb').then((g) => {
    // نجمع كل أجزاء الحيوان (لون الجسم، الحوافر، العيون…) بقطعة وحدة بألوان النقاط = رسمة وحدة بدل ٧
    const skinned = []; g.scene.traverse((o) => { if (o.isSkinnedMesh) skinned.push(o); });
    const geos = skinned.map((m) => { const gg = m.geometry.clone(); for (const k of Object.keys(gg.attributes)) if (!['position', 'normal', 'skinIndex', 'skinWeight'].includes(k)) gg.deleteAttribute(k);
      for (const k of ['position', 'normal', 'skinIndex', 'skinWeight']) { const a = gg.attributes[k], n = a.itemSize, f = k === 'skinIndex' ? new Uint16Array(a.count * n) : new Float32Array(a.count * n); // نسخة عادية (مو متداخلة ولا مضغوطة)
        for (let i = 0; i < a.count; i++) { f[i * n] = a.getX(i); f[i * n + 1] = a.getY(i); if (n > 2) f[i * n + 2] = a.getZ(i); if (n > 3) f[i * n + 3] = a.getW(i); } gg.setAttribute(k, new THREE.BufferAttribute(f, n)); }
      const c = (m.material.color || new THREE.Color(1, 1, 1)).clone(), col = new Float32Array(gg.attributes.position.count * 3); for (let i = 0; i < col.length; i += 3) { col[i] = c.r; col[i + 1] = c.g; col[i + 2] = c.b; }
      gg.setAttribute('color', new THREE.BufferAttribute(col, 3)); return gg.index ? gg : gg; });
    const merged = mergeGeometries(geos, false); const keep = skinned[0];
    keep.geometry = merged; keep.material = new THREE.MeshLambertMaterial({ vertexColors: true }); for (let i = 1; i < skinned.length; i++) skinned[i].removeFromParent();
    keep.frustumCulled = false;
    g.scene.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(g.scene), sz = bb.getSize(new V());
    return { scene: g.scene, clips: g.animations, size: sz, minY: bb.min.y, long: sz.z >= sz.x ? 'z' : 'x' };
  }));
}

/* ---------- أشكال الأرانب والسناجب والطيور (من صنعنا) ---------- */
function colored(geo, hex) { const c = new THREE.Color(hex), n = geo.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'color'].includes(k)) geo.deleteAttribute(k); return geo.index ? geo.toNonIndexed() : geo; }
const part = (g, hex, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => { g.scale(sx, sy, sz); g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); g.translate(x, y, z); return colored(g, hex); };
function rabbitGeo() { // ينظر لـ +z
  const fur = 0x8a7560, light = 0xc9b79c;
  return mergeGeometries([
    part(new THREE.SphereGeometry(1, 10, 8), fur, 0, 0.14, -0.02, 0.13, 0.12, 0.19),
    part(new THREE.SphereGeometry(1, 8, 6), fur, 0, 0.12, -0.1, 0.12, 0.11, 0.1),
    part(new THREE.SphereGeometry(1, 8, 6), light, 0, 0.1, 0.06, 0.08, 0.08, 0.08),
    part(new THREE.SphereGeometry(1, 9, 7), fur, 0, 0.24, 0.14, 0.075, 0.07, 0.085),
    part(new THREE.CapsuleGeometry(0.022, 0.13, 3, 6), fur, -0.03, 0.36, 0.1, 1, 1, 0.55, -0.35, 0, 0.15),
    part(new THREE.CapsuleGeometry(0.022, 0.13, 3, 6), fur, 0.03, 0.36, 0.1, 1, 1, 0.55, -0.35, 0, -0.15),
    part(new THREE.SphereGeometry(0.045, 6, 5), 0xf5f5f0, 0, 0.17, -0.2),
    part(new THREE.SphereGeometry(0.012, 5, 4), 0x111111, -0.05, 0.26, 0.19),
    part(new THREE.SphereGeometry(0.012, 5, 4), 0x111111, 0.05, 0.26, 0.19),
    part(new THREE.SphereGeometry(0.012, 5, 4), 0xd38b8b, 0, 0.235, 0.225),
    part(new THREE.CapsuleGeometry(0.025, 0.08, 3, 6), fur, -0.06, 0.04, 0.12, 1, 1, 1, 0.5),
    part(new THREE.CapsuleGeometry(0.025, 0.08, 3, 6), fur, 0.06, 0.04, 0.12, 1, 1, 1, 0.5),
  ]);
}
function squirrelGeo() {
  const fur = 0x9a4f22, belly = 0xe8c9a0, parts = [
    part(new THREE.SphereGeometry(1, 9, 7), fur, 0, 0.1, 0, 0.065, 0.075, 0.13),
    part(new THREE.SphereGeometry(1, 8, 6), belly, 0, 0.085, 0.03, 0.05, 0.055, 0.08),
    part(new THREE.SphereGeometry(1, 8, 6), fur, 0, 0.17, 0.11, 0.05, 0.05, 0.06),
    part(new THREE.ConeGeometry(0.018, 0.045, 4), fur, -0.025, 0.225, 0.1), part(new THREE.ConeGeometry(0.018, 0.045, 4), fur, 0.025, 0.225, 0.1),
    part(new THREE.SphereGeometry(0.01, 5, 4), 0x111111, -0.03, 0.18, 0.15), part(new THREE.SphereGeometry(0.01, 5, 4), 0x111111, 0.03, 0.18, 0.15),
  ];
  for (let i = 0; i < 6; i++) { const t = i / 5, a = t * 2.4; parts.push(part(new THREE.SphereGeometry(1, 7, 5), fur, 0, 0.1 + Math.sin(a) * 0.17, -0.12 - (1 - Math.cos(a)) * 0.06 - t * 0.02, 0.05 + t * 0.012, 0.05 + t * 0.012, 0.06)); }
  return mergeGeometries(parts);
}
function birdGeo() { // جسم + جناحين (الجناح يرفرف بالشيدر)
  const g = mergeGeometries([
    part(new THREE.SphereGeometry(1, 7, 5), 0x3b3530, 0, 0, 0, 0.05, 0.05, 0.11),
    part(new THREE.SphereGeometry(0.04, 6, 5), 0x3b3530, 0, 0.03, 0.09),
    part(new THREE.ConeGeometry(0.012, 0.04, 4), 0xe0a030, 0, 0.03, 0.14, 1, 1, 1, Math.PI / 2),
    part(new THREE.BoxGeometry(0.06, 0.008, 0.08), 0x2c2622, 0, 0.0, -0.13),
    part(new THREE.BoxGeometry(0.2, 0.01, 0.08), 0x4a403a, -0.12, 0.02, 0), part(new THREE.BoxGeometry(0.2, 0.01, 0.08), 0x4a403a, 0.12, 0.02, 0),
  ]);
  const p = g.attributes.position, w = new Float32Array(p.count); for (let i = 0; i < p.count; i++) w[i] = Math.abs(p.getX(i)) > 0.035 ? Math.abs(p.getX(i)) : 0; g.setAttribute('wing', new THREE.BufferAttribute(w, 1)); return g;
}

/* ---------- العالم ---------- */
export function addAnimals(L, ctx) {
  const { heightAt, slopeAt, M, trees, lite, tame } = ctx;
  const R = (() => { let s = 4242; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const wy = M.waterY, LIM = 222;
  L.alarm = []; // {x,z,t}: أماكن انفزاع الحيوانات (تكشف وين اللاعب)
  const ok = (x, z) => { if (Math.abs(x) > LIM || Math.abs(z) > LIM) return false; const h = heightAt(x, z); if (h < wy + 0.35 || h > 30 || slopeAt(x, z) > 0.75) return false;
    if (Math.hypot(x - M.volcano.x, z - M.volcano.z) < M.volcano.r * 0.62) return false; if (Math.hypot(x - M.spring.x, z - M.spring.z) < M.spring.r + 2) return false; return true; };
  const pick = (cx, cz, r) => { for (let k = 0; k < 30; k++) { const a = R() * TAU, d = Math.sqrt(R()) * r, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (ok(x, z)) return { x, z }; } return null; };
  const blocked = (x, z) => { const bs = L.nearR(x, z, 0.6); for (const b of bs) { if (!b.active || b.terrain) continue; if (x > b.min.x - 0.3 && x < b.max.x + 0.3 && z > b.min.z - 0.3 && z < b.max.z + 0.3 && b.max.y > heightAt(x, z) + 0.5) return true; } return false; };
  let tNow = 0; const alarmAt = (x, z) => { L.alarm.push({ x, z, t: tNow }); if (L.alarm.length > 20) L.alarm.shift(); };
  // تهديد اللاعب: الركض يسمع من بعيد، والزحف ما يحسون فيه إلا من قريب
  const threat = (P) => { const v = Math.hypot(P.vel.x, P.vel.z); return P.prone ? 0.35 : P.driving ? 1.6 : v > 5.5 ? 1.35 : v > 2.6 ? 1 : v > 0.3 ? 0.75 : 0.6; };

  /* ===== 🦌 الغزلان والأيائل والثعالب (موديلات حقيقية) ===== */
  const agents = [];
  const HERDS = lite ? 4 : 7, FOXES = lite ? 3 : 5;
  const herdSpots = [[150, 85], [60, -120], [-60, -60], [-120, 110], [80, 40], [-30, 170], [190, -40], [-150, -150]];
  const herds = [];
  for (let h = 0; h < HERDS; h++) {
    const [hx, hz] = herdSpots[h], c = pick(hx, hz, 25) || { x: hx, z: hz }, herd = { x: c.x, z: c.z, t: 40 + R() * 80, id: h, home: { x: c.x, z: c.z }, drinkT: 50 + h * 40 + R() * 60, drink: false }; herds.push(herd);
    const n = 3 + Math.floor(R() * 3);
    for (let i = 0; i <= n; i++) { const p = pick(herd.x, herd.z, 9) || c; agents.push({ kind: i === 0 ? 'stag' : 'deer', herd, mi: i, x: p.x, z: p.z, yaw: R() * TAU, st: 'graze', tt: R() * 6, sp: 0, want: null, slot: null, s: i === 0 ? 1 : 0.85 + R() * 0.2, cool: 0 }); }
  }
  for (let i = 0; i < FOXES; i++) { const p = pick((R() - 0.5) * 360, (R() - 0.5) * 360, 60); if (p) agents.push({ kind: 'fox', herd: null, x: p.x, z: p.z, yaw: R() * TAU, st: 'walk', tt: R() * 5, sp: 0, want: null, slot: null, s: 0.9 + R() * 0.2, cool: 0, home: { ...p } }); }

  // مقاسات حقيقية: الغزال ~١٫٦م طول، الأيل ~٢م، الثعلب ~١م
  const REAL = { deer: 1.85, stag: 2.35, fox: 1.3 };
  const SPEED = { deer: { walk: 1.25, run: 10 }, stag: { walk: 1.3, run: 9.5 }, fox: { walk: 1.5, run: 8.5 } };
  const SENSE = { deer: 30, stag: 34, fox: 20 };
  const POOL = { deer: lite ? 6 : 12, stag: lite ? 2 : 4, fox: lite ? 2 : 4 };
  const pools = { deer: [], stag: [], fox: [] };
  const root = new THREE.Group(); root.userData.nobatch = true; L.add(root);
  let ready = false;
  Promise.all(['deer', 'stag', 'fox'].map((k) => loadKind(k).then((m) => [k, m]))).then((list) => {
    if (L.dead) return;
    for (const [k, m] of list) {
      const len = m.long === 'z' ? m.size.z : m.size.x, sc = REAL[k] / len;
      for (let i = 0; i < POOL[k]; i++) {
        const o = skClone(m.scene); o.scale.setScalar(sc); o.visible = false; o.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.frustumCulled = false; } });
        const holder = new THREE.Group(); holder.add(o); o.position.y = -m.minY * sc; holder.userData.nobatch = true; root.add(holder);
        const mixer = new THREE.AnimationMixer(o), acts = {}; for (const c of m.clips) acts[c.name] = mixer.clipAction(c);
        pools[k].push({ holder, o, mixer, acts, cur: null, agent: null, sc, skip: 0 });
      }
    }
    ready = true; L.warm && L.warm(); /* ⚡ نجهّز شيدرات الحيوانات أول ما توصل */
  }).catch((e) => console.warn('animals', e));

  const ANIM = { drink: 'Eating', graze: 'Eating', look: 'Idle', head: 'Idle_Headlow', walk: 'Walk', flee: 'Gallop', alert: 'Idle', hunt: 'Gallop', sniff: 'Idle_2_HeadLow', pounce: 'Gallop_Jump' };
  const play = (s, name, k) => { if (!s.acts[name]) name = name === 'Idle_Headlow' ? 'Idle_2_HeadLow' : name === 'Idle_2_HeadLow' ? 'Idle_Headlow' : 'Idle'; if (s.cur === name) return; const a = s.acts[name]; if (!a) return; a.reset().setEffectiveWeight(1).play(); if (s.cur && s.acts[s.cur]) s.acts[s.cur].crossFadeTo(a, k == null ? 0.35 : k, false); s.cur = name; if (name === 'Gallop_Jump') { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; } };

  const goFlee = (a, fx, fz, delay = 0) => { if (a.st === 'flee' || a.st === 'ridden') return; a.st = 'flee'; a.tt = 4 + R() * 3 + delay; a.delay = delay; const d = Math.hypot(a.x - fx, a.z - fz) || 1; a.fyaw = Math.atan2(a.x - fx, a.z - fz) + (R() - 0.5) * 0.8; a.from = { x: fx, z: fz }; };
  const stepAgent = (a, dt, P) => {
    const S = SPEED[a.kind]; a.tt -= dt; a.cool -= dt;
    const dx = P.pos.x - a.x, dz = P.pos.z - a.z, dP = Math.hypot(dx, dz), th = threat(P), sense = SENSE[a.kind] * th;
    // 👀 يحس فيك؟
    if (a.st === 'ridden') return;
    /* 🦌 (15.6) «هادي»: بالأرض اللي تحت الغيم إذا تمشي (ما تركض) ما يهربون منك عشان تقدر تركبهم. بالوادي لازم تزحف */
    const calm = tame ? th < 1.3 : th < 0.5;
    if (a.st !== 'flee' && a.cool <= 0) {
      if (calm) { if (dP < 7) { if (a.st === 'alert' && a.tt <= 0) { a.st = 'graze'; a.tt = 2 + R() * 3; } } else if (dP < sense && a.st !== 'alert' && R() < dt * 0.5) { a.st = 'alert'; a.tt = 2 + R() * 2; a.lastD = dP; } }
      else if (dP < sense * 0.5 || (dP < sense && th >= 1.3)) { // قريب حيل أو تركض: يهرب، والقطيع كله وراه
        goFlee(a, P.pos.x, P.pos.z); alarmAt(a.x, a.z);
        if (a.herd) for (const b of agents) if (b !== a && b.herd === a.herd) goFlee(b, P.pos.x, P.pos.z, 0.15 + R() * 0.45);
      } else if (dP < sense && a.st !== 'alert') { a.st = 'alert'; a.tt = 2.5 + R() * 2; a.lastD = dP; }
    }
    // 💧 العطش: كل كم دقيقة القطيع كله يمشي للنبع السري ويشرب (ما يشرب من البحيرة المسمومة أبداً!)
    const SP = M.secret, hd = a.herd;
    /* المكان اللي ما فيه نبع (مثل الأرض اللي تحت الغيم) ما يعطش فيه القطيع — كان يطيّح اللعبة بعد دقيقتين (15.5) */
    if (hd && SP && a.kind === 'stag' && !hd.drink && (hd.drinkT -= dt) <= 0) { hd.drink = true; hd.drunk = 0;
      for (const b of agents) if (b.herd === hd && b.st !== 'flee' && b.st !== 'ridden') { b.st = 'walk'; b.want = null; b.tt = 999; } }
    let speed = 0, wantYaw = a.yaw;
    switch (a.st) {
      case 'drink': wantYaw = Math.atan2(SP.x - a.x, SP.z - a.z);
        if (a.tt <= 0) { a.st = 'graze'; a.tt = 2 + R() * 3; if (++hd.drunk >= agents.filter((b) => b.herd === hd).length) { hd.drink = false; hd.drinkT = 200 + R() * 200; const p = pick(hd.home.x, hd.home.z, 20); hd.x = p ? p.x : hd.home.x; hd.z = p ? p.z : hd.home.z; for (const b of agents) if (b.herd === hd && b.st === 'graze') { b.st = 'walk'; b.want = null; b.tt = 999; } } }
        break;
      case 'graze': case 'head': case 'look': case 'sniff':
        if (a.tt <= 0) { const r = R(); if (a.kind === 'fox') { a.st = r < 0.6 ? 'walk' : r < 0.85 ? 'sniff' : 'pounce'; a.tt = a.st === 'pounce' ? 1.2 : 3 + R() * 4; a.want = null; }
          else { a.st = r < 0.45 ? 'graze' : r < 0.6 ? 'head' : r < 0.75 ? 'look' : 'walk'; a.tt = a.st === 'walk' ? 6 : 3 + R() * 6; a.want = null; } }
        break;
      case 'pounce': speed = a.tt > 0.4 ? 3 : 0; if (a.tt <= 0) { a.st = 'sniff'; a.tt = 2 + R() * 2; } break; // الثعلب يقفز على فريسة صغيرة بالعشب
      case 'walk': {
        if (!a.want && hd && hd.drink && SP) { const ang = hd.id * 1.1 + a.mi * 0.55; a.want = { x: SP.x + Math.sin(ang) * (SP.r + 0.8), z: SP.z + Math.cos(ang) * (SP.r + 0.8), drink: true }; }
        if (!a.want) { const c = a.herd || a.home; a.want = pick(c.x, c.z, a.herd ? 10 : 30) || { x: c.x, z: c.z }; }
        const wx = a.want.x - a.x, wz = a.want.z - a.z, d = Math.hypot(wx, wz); wantYaw = Math.atan2(wx, wz); speed = S.walk * (a.kind === 'fox' ? 1 : 0.9 + 0.2 * Math.sin(a.x));
        if (a.want.drink) { if (d < 0.8) { a.st = 'drink'; a.tt = 8 + R() * 5; a.want = null; } else if (a.tt > 900 && d > 40) speed *= 2.3; break; } // مشوار طويل: يمشي أسرع شوي (هرولة)
        if (d < 1 || a.tt < -12) { a.st = a.kind === 'fox' ? 'sniff' : 'graze'; a.tt = 3 + R() * 6; a.want = null; }
        break; }
      case 'alert': // يوقف، يرفع راسه ويطالع فيك. إذا قربت أكثر يهرب
        wantYaw = Math.atan2(dx, dz);
        if (!calm && dP < (a.lastD || dP) - 2.5) { goFlee(a, P.pos.x, P.pos.z); alarmAt(a.x, a.z); if (a.herd) for (const b of agents) if (b !== a && b.herd === a.herd) goFlee(b, P.pos.x, P.pos.z, 0.15 + R() * 0.45); }
        else if (a.tt <= 0) { if (dP > sense) { a.st = a.kind === 'fox' ? 'walk' : 'graze'; a.tt = 3 + R() * 4; } else { a.tt = 1.5; a.lastD = Math.min(a.lastD, dP); } }
        break;
      case 'flee':
        if (a.delay > 0) { a.delay -= dt; wantYaw = a.fyaw; speed = 0; break; }
        wantYaw = a.fyaw + Math.sin(tNow * 1.3 + a.s * 9) * 0.25; speed = S.run * (0.92 + a.s * 0.1);
        { const fd = Math.hypot(a.x - P.pos.x, a.z - P.pos.z); if (fd < 25) a.fyaw = Math.atan2(a.x - P.pos.x, a.z - P.pos.z); }
        if (a.tt <= 0 && Math.hypot(a.x - P.pos.x, a.z - P.pos.z) > 45) { a.st = 'walk'; a.tt = 8; a.cool = 6; a.want = null;
          if (a.herd && a.herd.leader !== tNow) { a.herd.leader = tNow; a.herd.x = a.x; a.herd.z = a.z; } // القطيع يستقر بمكان جديد
        }
        break;
    }
    // الدوران الطبيعي (ما يلف فجأة) + تفادي الماء والشجر والمنحدرات
    const turn = (a.st === 'flee' ? 3.2 : 1.6) * dt; a.yaw += Math.max(-turn, Math.min(turn, angDiff(a.yaw, wantYaw)));
    if (speed > 0) {
      const look = a.st === 'flee' ? 2.2 : 1.2, nx = a.x + Math.sin(a.yaw) * look, nz = a.z + Math.cos(a.yaw) * look;
      if (!ok(nx, nz) || ((a.chk = (a.chk || 0) - dt) <= 0 && blocked(nx, nz) && ((a.chk = 0.15), true))) { // يلف للجهة الأسهل
        const l = a.yaw + 0.9, r = a.yaw - 0.9, okL = ok(a.x + Math.sin(l) * look, a.z + Math.cos(l) * look), okR = ok(a.x + Math.sin(r) * look, a.z + Math.cos(r) * look);
        a.yaw += (okL && !okR ? 1 : !okL && okR ? -1 : (a.side = a.side || (R() < 0.5 ? 1 : -1))) * 4 * dt; if (a.st === 'flee') a.fyaw = a.yaw; speed *= 0.5; if (a.want && a.st === 'walk' && R() < 0.02) a.want = null;
      } else if (a.chk <= 0) a.chk = 0.15;
      a.x += Math.sin(a.yaw) * speed * dt; a.z += Math.cos(a.yaw) * speed * dt;
    }
    a.sp = speed;
    if (a.herd && a.kind !== 'fox' && !a.herd.drink) { a.herd.t -= dt / 6; if (a.herd.t < 0) { const p = pick(a.herd.x, a.herd.z, 45); if (p) { a.herd.x = p.x; a.herd.z = p.z; } a.herd.t = 60 + R() * 90; } }
  };

  // 🎞️ أقرب الحيوانات تاخذ موديل متحرك
  let assignT = 0; const _q = new THREE.Quaternion(), _e = new THREE.Euler();
  const assign = (P) => {
    for (const k of ['deer', 'stag', 'fox']) {
      const list = agents.filter((a) => a.kind === k).map((a) => ({ a, d: Math.hypot(a.x - P.pos.x, a.z - P.pos.z) })).filter((o) => o.d < (lite ? 85 : 120)).sort((p, q) => p.d - q.d).slice(0, POOL[k]).map((o) => o.a);
      for (const s of pools[k]) if (s.agent && !list.includes(s.agent)) { s.agent.slot = null; s.agent = null; s.holder.visible = false; s.o.visible = false; }
      for (const a of list) if (!a.slot) { const s = pools[k].find((q) => !q.agent); if (!s) break; s.agent = a; a.slot = s; s.o.visible = true; s.holder.visible = true; s.cur = null; s.mixer.stopAllAction(); }
    }
  };

  /* ===== 🐇 الأرانب (لها جحور تختفي فيها) ===== */
  const RN = lite ? 24 : 42, rabbits = [], warrens = [];
  for (let w = 0; w < (lite ? 6 : 10) && warrens.length < 10; w++) { const p = pick((R() - 0.5) * 380, (R() - 0.5) * 380, 50); if (p) warrens.push({ x: p.x, z: p.z }); }
  for (let i = 0; i < RN && warrens.length; i++) { const w = warrens[i % warrens.length], p = pick(w.x, w.z, 7) || w; rabbits.push({ x: p.x, z: p.z, y: 0, yaw: R() * TAU, st: 'nibble', tt: R() * 4, hop: 0, w, hid: false, sx: 1 }); }
  const rabbitI = new THREE.InstancedMesh(rabbitGeo(), own(new THREE.MeshLambertMaterial({ vertexColors: true })), Math.max(1, RN)); rabbitI.castShadow = true; rabbitI.frustumCulled = false; rabbitI.userData.nobatch = true; L.add(rabbitI);
  { // الجحور: فتحات تراب صغيرة
    const hole = new THREE.InstancedMesh(new THREE.CircleGeometry(0.22, 10), own(new THREE.MeshLambertMaterial({ color: 0x2a1d12 })), Math.max(1, warrens.length * 3)); hole.userData.nobatch = true; let n = 0; const m4 = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
    for (const w of warrens) { w.holes = []; for (let k = 0; k < 3; k++) { const p = pick(w.x, w.z, 4) || w; w.holes.push(p); m4.compose(new V(p.x, heightAt(p.x, p.z) + 0.03, p.z), q, new V(1, 1, 1)); hole.setMatrixAt(n++, m4); } }
    hole.count = n; L.add(hole);
  }
  const stepRabbit = (r, dt, P, foxes) => {
    r.tt -= dt;
    let fx = 0, fz = 0, danger = 0; const dP = Math.hypot(P.pos.x - r.x, P.pos.z - r.z), th = threat(P);
    if (dP < 16 * th) { danger = dP < 7 * th ? 2 : 1; fx = P.pos.x; fz = P.pos.z; }
    for (const f of foxes) { const d = Math.hypot(f.x - r.x, f.z - r.z); if (d < 9) { danger = 2; fx = f.x; fz = f.z; } }
    if (r.hid) { if (r.tt <= 0 && danger === 0) { r.hid = false; r.st = 'freeze'; r.tt = 2; } return; }
    if (danger === 2 && r.st !== 'flee') { r.st = 'flee'; r.tt = 6; r.target = r.w.holes.reduce((b, h) => (Math.hypot(h.x - fx, h.z - fz) > Math.hypot(b.x - fx, b.z - fz) ? h : b), r.w.holes[0]); if (dP < 20) alarmAt(r.x, r.z); }
    else if (danger === 1 && (r.st === 'nibble' || r.st === 'hop')) { r.st = 'freeze'; r.tt = 2 + R() * 2; } // يتجمّد ويراقب
    let sp = 0, want = r.yaw;
    if (r.st === 'nibble' && r.tt <= 0) { r.st = 'hop'; r.tt = 0.5 + R() * 1.5; r.yaw += (R() - 0.5) * 2; }
    if (r.st === 'hop') { sp = 1.6; if (Math.hypot(r.x - r.w.x, r.z - r.w.z) > 12) want = Math.atan2(r.w.x - r.x, r.w.z - r.z); if (r.tt <= 0) { r.st = 'nibble'; r.tt = 1.5 + R() * 4; } }
    if (r.st === 'freeze' && r.tt <= 0) { r.st = danger ? 'freeze' : 'nibble'; r.tt = danger ? 1 : 2; }
    if (r.st === 'flee') { const t = r.target, d = Math.hypot(t.x - r.x, t.z - r.z); want = Math.atan2(t.x - r.x, t.z - r.z) + Math.sin(tNow * 7 + r.w.x) * 0.5; sp = 6.5; // يتعرّج
      if (d < 0.5) { r.hid = true; r.tt = 12 + R() * 10; r.x = t.x; r.z = t.z; } }
    r.yaw += Math.max(-6 * dt, Math.min(6 * dt, angDiff(r.yaw, want)));
    if (sp > 0) { const nx = r.x + Math.sin(r.yaw) * sp * dt, nz = r.z + Math.cos(r.yaw) * sp * dt; if (ok(nx, nz) || r.st === 'flee') { r.x = nx; r.z = nz; } else r.yaw += 2; r.hop += dt * (sp > 3 ? 9 : 6); } else r.hop = 0;
  };

  /* ===== 🐿️ السناجب (تطلع الشجر إذا انفزعت) ===== */
  const SQ = lite ? 14 : 26, squirrels = [];
  const homeTrees = trees.filter((t) => t.k !== 0 && Math.abs(t.x) < LIM && Math.abs(t.z) < LIM);
  for (let i = 0; i < SQ && homeTrees.length; i++) { const t = homeTrees[Math.floor(R() * homeTrees.length)]; squirrels.push({ tree: t, x: t.x + 2, z: t.z, y: t.y, yaw: R() * TAU, st: 'forage', tt: R() * 4, climb: 0, sit: 0 }); }
  const sqI = new THREE.InstancedMesh(squirrelGeo(), own(new THREE.MeshLambertMaterial({ vertexColors: true })), Math.max(1, SQ)); sqI.castShadow = true; sqI.frustumCulled = false; sqI.userData.nobatch = true; L.add(sqI);
  const stepSquirrel = (s, dt, P) => {
    s.tt -= dt; const t = s.tree, trunkR = 0.3 * t.s + 0.06, topY = 3.4 * t.s * 0.82;
    const dP = Math.hypot(P.pos.x - s.x, P.pos.z - s.z), th = threat(P);
    if ((s.st === 'forage' || s.st === 'sit' || s.st === 'run') && dP < 9 * th) { s.st = 'toTree'; }
    if (s.st === 'forage') { s.sit = 0; if (s.tt <= 0) { const r = R(); s.st = r < 0.35 ? 'sit' : 'run'; s.tt = r < 0.35 ? 2 + R() * 3 : 0.6 + R(); if (s.st === 'run') { const a = R() * TAU, d = 1.5 + R() * 4; s.want = { x: t.x + Math.cos(a) * d, z: t.z + Math.sin(a) * d }; } } }
    else if (s.st === 'sit') { s.sit = Math.min(1, s.sit + dt * 4); if (s.tt <= 0) { s.st = 'forage'; s.tt = 1 + R() * 3; } }
    else if (s.st === 'run') { s.sit = 0; const wx = s.want.x - s.x, wz = s.want.z - s.z, d = Math.hypot(wx, wz); s.yaw = Math.atan2(wx, wz); s.x += wx / (d || 1) * 3 * dt; s.z += wz / (d || 1) * 3 * dt; if (d < 0.2 || s.tt <= 0) { s.st = 'forage'; s.tt = 1 + R() * 3; } }
    else if (s.st === 'toTree') { s.sit = 0; const a = Math.atan2(s.x - t.x, s.z - t.z), bx = t.x + Math.sin(a) * trunkR, bz = t.z + Math.cos(a) * trunkR, wx = bx - s.x, wz = bz - s.z, d = Math.hypot(wx, wz); s.yaw = Math.atan2(wx, wz); s.x += wx / (d || 1) * Math.min(d, 6 * dt); s.z += wz / (d || 1) * Math.min(d, 6 * dt); if (d < 0.05) { s.st = 'climb'; s.climb = 0; s.ang = a; } }
    else if (s.st === 'climb') { s.climb = Math.min(topY, s.climb + 3.2 * dt); s.ang += dt * 1.6; s.x = t.x + Math.sin(s.ang) * trunkR; s.z = t.z + Math.cos(s.ang) * trunkR; if (s.climb >= topY) { s.st = 'hide'; s.tt = 10 + R() * 12; } } // يلف حول الجذع وهو يطلع (مثل الحقيقة)
    else if (s.st === 'hide') { if (s.tt <= 0 && dP > 12) s.st = 'down'; }
    else if (s.st === 'down') { s.climb = Math.max(0, s.climb - 2 * dt); if (s.climb <= 0) { s.st = 'forage'; s.tt = 2; s.x = t.x + Math.sin(s.ang) * (trunkR + 0.3); s.z = t.z + Math.cos(s.ang) * (trunkR + 0.3); } }
  };

  /* ===== 🐦 الطيور: أسراب بالسما + طيور بالأرض تطير إذا قربت ===== */
  const FL = lite ? 2 : 3, PER = lite ? 9 : 13, GG = lite ? 4 : 7, GPER = 6, birds = [], flocks = [], ground = [];
  for (let f = 0; f < FL; f++) flocks.push({ x: (R() - 0.5) * 300, z: (R() - 0.5) * 300, y: 22 + R() * 14, a: R() * TAU, r: 14 + R() * 14, vx: 0, vz: 0 });
  for (let f = 0; f < FL; f++) for (let i = 0; i < PER; i++) birds.push({ fl: flocks[f], ox: (R() - 0.5) * 8, oy: (R() - 0.5) * 3, oz: (R() - 0.5) * 8, ph: R() * TAU, x: 0, y: 30, z: 0, yaw: 0, fly: 1, st: 'sky' });
  for (let g = 0; g < GG; g++) { const p = pick((R() - 0.5) * 360, (R() - 0.5) * 360, 60); if (!p) continue; const grp = { x: p.x, z: p.z, gone: 0 }; ground.push(grp); for (let i = 0; i < GPER; i++) { const q = pick(p.x, p.z, 3) || p; birds.push({ grp, x: q.x, z: q.z, y: heightAt(q.x, q.z), yaw: R() * TAU, ph: R() * TAU, fly: 0, st: 'peck', vy: 0, tt: R() * 2 }); } }
  const birdM = own(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  birdM.onBeforeCompile = (sh) => { sh.uniforms.uT = L.windT || { value: 0 }; sh.vertexShader = 'uniform float uT;attribute float wing;attribute float iFly;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 ip=instanceMatrix*vec4(0.,0.,0.,1.);float fl=sin(uT*(14.+iFly*4.)+ip.x*2.1+ip.z*1.3);transformed.y+=wing*fl*1.6*iFly;transformed.x*=mix(1.,.3,step(.001,wing)*(1.-iFly));'); };
  const BN = Math.max(1, birds.length), birdI = new THREE.InstancedMesh(birdGeo(), birdM, BN), flyAttr = new THREE.InstancedBufferAttribute(new Float32Array(BN), 1); birdI.geometry.setAttribute('iFly', flyAttr); birdI.frustumCulled = false; birdI.userData.nobatch = true; birdI.castShadow = true; L.add(birdI);
  const chirp = (P, n) => { const s = P.g && P.g.sfx; if (!s || !s.tone) return; for (let i = 0; i < n; i++) setTimeout(() => s.tone(2600 + Math.random() * 1400, 3600 + Math.random() * 1200, 0.07, 'sine', 0.025), i * 90 + Math.random() * 60); };
  const stepBirds = (dt, P) => {
    for (const f of flocks) { f.a += dt * (6 / f.r); f.x += Math.sin(tNow * 0.03 + f.r) * dt * 2; f.z += Math.cos(tNow * 0.025 + f.y) * dt * 2; if (f.vx) { f.x += f.vx * dt * 9; f.z += f.vz * dt * 9; } f.x = Math.max(-200, Math.min(200, f.x)); f.z = Math.max(-200, Math.min(200, f.z)); }
    const th = threat(P);
    for (const g of ground) {
      if (!g.gone && Math.hypot(P.pos.x - g.x, P.pos.z - g.z) < 11 * th) { g.gone = 20 + R() * 15; alarmAt(g.x, g.z); if (Math.hypot(P.pos.x - g.x, P.pos.z - g.z) < 30) chirp(P, 6); for (const b of birds) if (b.grp === g) { b.st = 'up'; b.vy = 4 + R() * 2; b.yaw = Math.atan2(b.x - P.pos.x, b.z - P.pos.z) + (R() - 0.5) * 1.2; } }
      if (g.gone) { g.gone -= dt; if (g.gone <= 0) { g.gone = 0; const p = pick(g.x + (R() - 0.5) * 80, g.z + (R() - 0.5) * 80, 20); if (p) { g.x = p.x; g.z = p.z; } for (const b of birds) if (b.grp === g) { const q = pick(g.x, g.z, 3) || g; b.x = q.x; b.z = q.z; b.y = heightAt(q.x, q.z) + 14; b.st = 'land'; } } }
    }
    for (const b of birds) {
      if (b.st === 'sky') { const f = b.fl, a = f.a + b.ox * 0.04; b.x = f.x + Math.cos(a) * (f.r + b.ox) ; b.z = f.z + Math.sin(a) * (f.r + b.oz); b.y = f.y + b.oy + Math.sin(tNow * 0.7 + b.ph) * 1.2; b.yaw = -a; b.fly = 1; }
      else if (b.st === 'peck') { b.fly = 0; b.tt -= dt; if (b.tt <= 0) { b.tt = 0.4 + R() * 1.5; if (R() < 0.4) { b.yaw += (R() - 0.5) * 2; } else if (R() < 0.3) { b.x += Math.sin(b.yaw) * 0.25; b.z += Math.cos(b.yaw) * 0.25; } } if (b.gx !== b.x || b.gz !== b.z) { b.gx = b.x; b.gz = b.z; b.gy = heightAt(b.x, b.z); } b.y = b.gy + (Math.sin(tNow * 9 + b.ph) > 0.6 ? -0.03 : 0); }
      else if (b.st === 'up') { b.fly = 1; b.vy = Math.max(1.5, b.vy - dt * 0.8); b.y += b.vy * dt; b.x += Math.sin(b.yaw) * 7 * dt; b.z += Math.cos(b.yaw) * 7 * dt; if (b.y > heightAt(b.x, b.z) + 40) { b.y = -999; b.st = 'away'; } }
      else if (b.st === 'land') { b.fly = 1; const gy = heightAt(b.x, b.z); b.y -= dt * 4; if (b.y <= gy) { b.y = gy; b.st = 'peck'; b.tt = 1; } }
    }
  };

  /* ===== التحديث كل إطار ===== */
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new V(), scl = new V(), up = new V(0, 1, 0), eul = new THREE.Euler(0, 0, 0, 'YXZ');
  const foxes = agents.filter((a) => a.kind === 'fox');
  // 🌋 كل الحيوانات تهرب من مكان (البركان): القطعان تركض بعيد، وطيور الأرض تطير، والأسراب تبتعد
  const scare = (fx, fz) => { for (const a of agents) goFlee(a, fx, fz, R() * 2); for (const g of ground) if (!g.gone) { g.gone = 25 + R() * 20; for (const b of birds) if (b.grp === g) { b.st = 'up'; b.vy = 4 + R() * 2; b.yaw = Math.atan2(b.x - fx, b.z - fz) + (R() - 0.5) * 0.8; } } for (const f of flocks) { const d = Math.hypot(f.x - fx, f.z - fz) || 1; f.vx = (f.x - fx) / d; f.vz = (f.z - fz) / d; } };
  /* ===== 🦌 (15.6) ركوب الغزلان والأيائل: تمشي له بهدوء ← ✋ اركب. العصا توجّهه، 🏃 السرعة = ركض كامل، ⬆️ يقفز، ✋ تنزل ===== */
  const RIDE = { deer: 1.45, stag: 1.6 };
  let ride = null, cand = null, rideHint = false; const rc = new THREE.Raycaster(), rv = new V(), rd = new V();
  /* 📏 نقيس ظهر الحيوان الحقيقي (أعلى سطح جسمه تحت الراكب) وعرض جسمه — عشان الراكب يقعد فوق الظهر بالضبط، ورجوله تلف حول الجسم مو داخله */
  const measure = (s, P, by) => {
    const hits = (o, d) => { rc.set(o, d); rc.far = 4; const h = rc.intersectObject(s.o, true); return h.length ? h[0] : null; };
    s.o.traverse((c) => { if (c.isSkinnedMesh) c.boundingSphere = null; });
    const top = hits(rv.set(P.pos.x, by + 1.6, P.pos.z), rd.set(0, -1, 0)); ride.top = top ? top.point.y - by : 0.12;
    const lx = Math.cos(P.yaw), lz = -Math.sin(P.yaw), y = by + ride.top - 0.22; let w = 0, n = 0;
    for (const sg of [1, -1]) { const h = hits(rv.set(P.pos.x + lx * sg * 1.5, y, P.pos.z + lz * sg * 1.5), rd.set(-lx * sg, 0, -lz * sg)); if (h) { w += 1.5 - h.distance; n++; } }
    ride.halfW = n ? w / n : 0.28;
  };
  const rideU = { pos: new V(), r: 2.8, label: '🦌 اركب', off: true, use: () => { if (ride) stopRide(); else if (cand) startRide(cand); } };
  (L.usables = L.usables || []).push(rideU);
  const startRide = (a) => {
    const P = L.P; if (!P || !a.slot) return; a.st = 'ridden'; a.sp = 0; const back = a.slot.o.getObjectByName('Back');
    ride = { a, mul: RIDE[a.kind], back, off: 0, seat: 0.4, top: null, halfW: 0.28, bot: 0.9 }; P.riding = ride; P.prone = false;
    P.pos.x = a.x; P.pos.z = a.z; P.yaw = a.yaw; P.vel.set(0, 0, 0);
    if (back) { a.slot.holder.updateMatrixWorld(true); const bp = back.getWorldPosition(new V()); ride.off = (bp.x - a.slot.holder.position.x) * Math.sin(a.yaw) + (bp.z - a.slot.holder.position.z) * Math.cos(a.yaw) + REAL[a.kind] * a.s * (a.kind === 'stag' ? 0.15 : -0.04); ride.base = bp.y - a.slot.holder.position.y - 0.9; ride.seat = ride.base; } /* يقعد ورا الكتف (مو على الورك) */
    const g = P.g; g && g.sfx && g.sfx.tone && (g.sfx.tone(392, 523, 0.18, 'sine', 0.06), setTimeout(() => g.sfx.tone(523, 784, 0.2, 'sine', 0.06), 140));
    if (!rideHint) { rideHint = true; L.say && L.say(a.kind === 'stag' ? '🦌 ركبت الأيل! حرّك العصا يمشي، 🏃 «سرعة» يركض، ⬆️ يقفز، ✋ «انزل»' : '🦌 ركبت الغزال! حرّك العصا يمشي، 🏃 «سرعة» يركض، ⬆️ يقفز، ✋ «انزل»'); }
  };
  const stopRide = () => {
    const P = L.P; if (!ride) return; const a = ride.a; a.st = 'graze'; a.tt = 3 + R() * 3; a.cool = 5; a.want = null;
    if (P) { P.riding = null; const s = Math.sin(P.yaw), c = Math.cos(P.yaw); P.pos.x += c * 1.3; P.pos.z -= s * 1.3; P.vel.set(0, 2.5, 0); }
    ride = null;
  };
  const rideTick = (dt, P) => {
    if (ride) {
      const a = ride.a; rideU.off = false; rideU.pos.copy(P.pos); rideU.label = '⬇️ انزل';
      if (!(P.state === 'ground' || P.state === 'air' || P.state === 'attack') || P.driving || P.carry) { stopRide(); return; }
      a.yaw += angDiff(a.yaw, P.yaw) * Math.min(1, dt * 12); a.x = P.pos.x - Math.sin(a.yaw) * ride.off; a.z = P.pos.z - Math.cos(a.yaw) * ride.off; a.sp = Math.hypot(P.vel.x, P.vel.z);
      return;
    }
    cand = null; let best = 3.2;
    if (P.state === 'ground' && !P.carry && !P.driving) for (const k of ['stag', 'deer']) for (const s of pools[k]) { const a = s.agent; if (!a || a.st === 'flee' || a.delay > 0) continue; const d = Math.hypot(a.x - P.pos.x, a.z - P.pos.z); if (d < best) { best = d; cand = a; } }
    rideU.off = !cand; if (cand) { rideU.pos.set(cand.x, P.pos.y, cand.z); rideU.label = cand.kind === 'stag' ? '🦌 اركب الأيل' : '🦌 اركب الغزال'; }
  };
  L.animals = { agents, rabbits, squirrels, birds, ground, flocks, scare, get ride() { return ride; }, rideU, startRide, stopRide };
  let firstDone = false;
  L.anim.push((dt) => {
    const P = L.P; if (!P) return; tNow += dt; dt = Math.min(dt, 0.05);
    if (ready) rideTick(dt, P);
    // الحيوانات البعيدة حيل تتحدّث أبطأ (أخف)
    for (const a of agents) { const far = Math.abs(a.x - P.pos.x) + Math.abs(a.z - P.pos.z) > 150; if (far) { a.acc = (a.acc || 0) + dt; if (a.acc < 0.25) continue; stepAgent(a, a.acc, P); a.acc = 0; } else stepAgent(a, dt, P); }
    // الثعلب يطارد الأرانب أحياناً (سلسلة الطبيعة)
    for (const f of foxes) if (f.st !== 'flee' && f.st !== 'alert') { for (const r of rabbits) { if (r.hid) continue; const d = Math.hypot(r.x - f.x, r.z - f.z); if (d < 14 && d > 0.8) { f.st = 'hunt'; f.tt = 3; f.yaw += Math.max(-4 * dt, Math.min(4 * dt, angDiff(f.yaw, Math.atan2(r.x - f.x, r.z - f.z)))); const nx = f.x + Math.sin(f.yaw) * 7 * dt, nz = f.z + Math.cos(f.yaw) * 7 * dt; if (ok(nx, nz)) { f.x = nx; f.z = nz; } f.sp = 7; break; } } if (f.st === 'hunt' && f.tt <= 0) { f.st = 'sniff'; f.tt = 3; } }
    /* ⚡ (15.6) الأرانب والسناجب البعيدة (ما تبان) تتحدّث مرتين بالثانية بدل كل إطار — نفس الحركة، أخف بكثير */
    if (!firstDone) { firstDone = true; rabbits.forEach((r) => (r.dirty = true)); squirrels.forEach((q2) => (q2.dirty = true)); }
    const px = P.pos.x, pz = P.pos.z, nearA = (o, R2) => { const dx = o.x - px, dz = o.z - pz; return dx * dx + dz * dz < R2; };
    for (const r of rabbits) { if (nearA(r, 8100)) { stepRabbit(r, dt, P, foxes); r.dirty = true; } else { r.acc = (r.acc || 0) + dt; if (r.acc >= 0.5) { stepRabbit(r, r.acc, P, foxes); r.acc = 0; r.dirty = true; } } }
    for (const s of squirrels) { if (nearA(s, 6400)) { stepSquirrel(s, dt, P); s.dirty = true; } else { s.acc = (s.acc || 0) + dt; if (s.acc >= 0.5) { stepSquirrel(s, s.acc, P); s.acc = 0; s.dirty = true; } } }
    stepBirds(dt, P);

    // 🦌 الموديلات المتحركة
    if (ready) {
      if ((assignT -= dt) <= 0) { assignT = 0.4; assign(P); }
      for (const k of ['deer', 'stag', 'fox']) for (const s of pools[k]) { const a = s.agent; if (!a) continue;
        if (a.st === 'ridden') { /* 🦌 الحيوان تحت الراكب: يتبع اللاعب، وحركته حسب السرعة، والراكب يقعد على ظهره ويطلع وينزل معه */
          const hs = a.sp, air = P.state === 'air', gy = heightAt(a.x, a.z), y = air ? Math.max(gy, P.pos.y) : P.pos.y, L2 = REAL[k] * 0.45, hf = heightAt(a.x + Math.sin(a.yaw) * L2, a.z + Math.cos(a.yaw) * L2), hb = heightAt(a.x - Math.sin(a.yaw) * L2, a.z - Math.cos(a.yaw) * L2);
          s.holder.position.set(a.x, y - 0.04, a.z); eul.set(air ? -Math.max(-0.4, Math.min(0.4, P.vel.y * 0.05)) : -Math.atan2(hf - hb, L2 * 2) * 0.8, a.yaw, 0); s.holder.quaternion.setFromEuler(eul); s.holder.scale.setScalar(a.s);
          const nm = air && s.acts.Gallop_Jump ? 'Gallop_Jump' : hs > 3.2 ? 'Gallop' : hs > 0.35 ? 'Walk' : 'Idle'; play(s, nm);
          const act = s.acts[s.cur]; if (act) act.timeScale = s.cur === 'Walk' ? Math.max(0.7, Math.min(2.6, hs / (SPEED[k].walk * 0.95))) : s.cur === 'Gallop' ? Math.max(0.75, Math.min(1.5, hs / (SPEED[k].run * 0.85))) : 1;
          s.mixer.update(dt); s.acc = 0; if (!s.sh) { s.sh = true; s.o.traverse((c) => { if (c.isMesh) c.castShadow = true; }); }
          if (ride && ride.back) { s.holder.updateMatrixWorld(true); const by = ride.back.getWorldPosition(pos).y; if (ride.top == null) measure(s, P, by); const want = by + ride.top + 0.015 - P.pos.y - ride.bot; ride.seat += (want - ride.seat) * Math.min(1, dt * 30); } /* الراكب يطلع وينزل مع ظهر الحيوان، بس بحدود عشان ما يغوص فيه وقت القفزة */
          continue;
        }
        const h = heightAt(a.x, a.z), L2 = REAL[k] * 0.45, hf = heightAt(a.x + Math.sin(a.yaw) * L2, a.z + Math.cos(a.yaw) * L2), hb = heightAt(a.x - Math.sin(a.yaw) * L2, a.z - Math.cos(a.yaw) * L2);
        s.holder.position.set(a.x, h - 0.04, a.z); eul.set(-Math.atan2(hf - hb, L2 * 2) * 0.8, a.yaw, 0); s.holder.quaternion.setFromEuler(eul); s.holder.scale.setScalar(a.s);
        const st = a.st === 'flee' && a.delay > 0 ? 'alert' : a.st, name = ANIM[st] || 'Idle'; play(s, name);
        const act = s.acts[s.cur]; if (act) act.timeScale = s.cur === 'Walk' ? Math.max(0.6, a.sp / (SPEED[k].walk * 0.95)) : s.cur === 'Gallop' ? Math.max(0.7, a.sp / (SPEED[k].run * 0.9)) : 1;
        const d = Math.abs(a.x - P.pos.x) + Math.abs(a.z - P.pos.z), every = d > 60 ? 3 : d > 30 ? 2 : 1; s.acc = (s.acc || 0) + dt;
        if (++s.skip >= every) { s.skip = 0; s.mixer.update(s.acc); s.acc = 0; }
        const sh = d < 40; if (s.sh !== sh) { s.sh = sh; s.o.traverse((c) => { if (c.isMesh) c.castShadow = sh; }); }
      }
    }
    // 🐇
    for (let i = 0; i < rabbits.length; i++) { const r = rabbits[i]; if (!r.dirty) continue; r.dirty = false; if (r.hid) { m4.makeScale(0, 0, 0); rabbitI.setMatrixAt(i, m4); continue; }
      const hop = r.hop > 0 ? Math.abs(Math.sin(r.hop)) : 0, h = heightAt(r.x, r.z), nib = r.st === 'nibble' ? Math.max(0, Math.sin(tNow * 6 + i)) * 0.15 : 0, fr = r.st === 'freeze' ? -0.18 : 0;
      eul.set(nib - hop * 0.35 * Math.cos(r.hop) + fr, r.yaw, 0); q.setFromEuler(eul); m4.compose(pos.set(r.x, h + hop * (r.st === 'flee' ? 0.4 : 0.18), r.z), q, scl.set(1, 1 + (r.st === 'freeze' ? 0.12 : 0), 1 + hop * 0.15)); rabbitI.setMatrixAt(i, m4); }
    rabbitI.instanceMatrix.needsUpdate = true;
    // 🐿️
    for (let i = 0; i < squirrels.length; i++) { const s = squirrels[i]; if (!s.dirty) continue; s.dirty = false; const h = heightAt(s.x, s.z);
      if (s.st === 'climb' || s.st === 'hide' || s.st === 'down') { const t = s.tree; eul.set(s.st === 'down' ? Math.PI / 2 : -Math.PI / 2, s.ang + Math.PI, 0, 'YXZ'); q.setFromEuler(eul); m4.compose(pos.set(s.x, t.y + 0.2 + s.climb, s.z), q, scl.setScalar(s.st === 'hide' ? 0.001 : 1)); }
      else { const bob = s.st === 'run' || s.st === 'toTree' ? Math.abs(Math.sin(tNow * 22 + i)) * 0.05 : 0; eul.set(-s.sit * 0.9 + (s.st === 'forage' ? Math.max(0, Math.sin(tNow * 5 + i)) * 0.3 : 0), s.yaw, 0, 'YXZ'); q.setFromEuler(eul); m4.compose(pos.set(s.x, h + bob, s.z), q, scl.setScalar(1)); }
      sqI.setMatrixAt(i, m4); }
    sqI.instanceMatrix.needsUpdate = true;
    // 🐦
    for (let i = 0; i < birds.length; i++) { const b = birds[i]; if (b.y < -500) { m4.makeScale(0, 0, 0); birdI.setMatrixAt(i, m4); continue; } eul.set(b.st === 'peck' ? 0.25 : b.st === 'up' ? -0.4 : 0, b.yaw, 0, 'YXZ'); q.setFromEuler(eul); m4.compose(pos.set(b.x, b.y + (b.fly ? 0 : 0.05), b.z), q, scl.setScalar(b.fly ? 1.4 : 1)); birdI.setMatrixAt(i, m4); flyAttr.array[i] = b.fly; }
    birdI.instanceMatrix.needsUpdate = true; flyAttr.needsUpdate = true;
  });
}
