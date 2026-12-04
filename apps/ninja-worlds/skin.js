// Custom 3D character: load a rigged .glb (Meshy / Tripo / Mixamo…) and drive its animation clips from the player state
import * as THREE from 'three';
import { GLTFLoader } from 'gltf';
import { clone as skClone } from '../saeq-albatal/lib/utils/SkeletonUtils.js';
import { BASE, applyPose } from './hero.js';

const PICK = {
  idle: /idle|stand|breath|wait/i, walk: /walk/i, run: /run|sprint|jog/i, jump: /jump/i, fall: /fall|air/i,
  attack: /attack|slash|sword|punch|strike|combo|kick|hit_?1|melee/i, roll: /roll|dodge|evade/i, swim: /swim/i,
  climb: /climb|hang|ledge/i, hurt: /hurt|damage|react|hit(?!_?1)/i, spin: /spin|whirl|special/i,
};
const DB = 'nw_skin', STORE = 'files';
function idb() { return new Promise((res, rej) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(STORE); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
export async function saveSkinFile(buf) { const db = await idb(); return new Promise((res, rej) => { const t = db.transaction(STORE, 'readwrite'); t.objectStore(STORE).put(buf, 'hero'); t.oncomplete = res; t.onerror = () => rej(t.error); }); }
export async function loadSkinFile() { try { const db = await idb(); return await new Promise((res) => { const t = db.transaction(STORE, 'readonly'); const r = t.objectStore(STORE).get('hero'); r.onsuccess = () => res(r.result || null); r.onerror = () => res(null); }); } catch (e) { return null; } }
export async function clearSkinFile() { try { const db = await idb(); const t = db.transaction(STORE, 'readwrite'); t.objectStore(STORE).delete('hero'); } catch (e) {} }

const CACHE = {}; let REAL_ANIMS = null;
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _v4 = new THREE.Vector3(), _v5 = new THREE.Vector3(), _v6 = new THREE.Vector3(), _v7 = new THREE.Vector3(), _v8 = new THREE.Vector3(), _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _p0 = new THREE.Vector3();
function aimBone(bone, cur, want, w) { // ندوّر العظمة عشان ابنها (اللي حالياً عند cur) يروح عند want
  const p = bone.getWorldPosition(_p0), f = cur.clone().sub(p).normalize(), t = want.clone().sub(p).normalize();
  _q1.setFromUnitVectors(f, t); bone.getWorldQuaternion(_q2); _q1.multiply(_q2); bone.parent.getWorldQuaternion(_q3).invert(); _q3.multiply(_q1);
  bone.quaternion.slerp(_q3, Math.min(1, w)); bone.updateMatrixWorld(true);
}
const getGLB = (url) => (CACHE[url] = CACHE[url] || new GLTFLoader().loadAsync(url));
// 🧍 أبطال واقعيين (Quaternius Universal — CC0): نركّب البطل من قطع (راس + لبس + شعر) على هيكل واحد، وحركات مشتركة
export async function loadRealHero(def) {
  const D = 'models/real/';
  if (!REAL_ANIMS) REAL_ANIMS = Promise.all([getGLB(D + 'anim_ual1.glb'), getGLB(D + 'anim_ual2.glb')]).then((a) => a.flatMap((g) => g.animations));
  const [base, ...parts] = await Promise.all([def.base, ...(def.parts || [])].map((f) => getGLB(D + f + '.glb')));
  const scene = skClone(base.scene); let host = null; scene.traverse((o) => { if (!host && o.isSkinnedMesh) host = o; });
  const bones = {}; host.skeleton.bones.forEach((b) => (bones[b.name] = b));
  for (const P of parts) { const ps = skClone(P.scene), list = []; ps.traverse((o) => o.isSkinnedMesh && list.push(o));
    for (const m of list) { m.bind(new THREE.Skeleton(m.skeleton.bones.map((b) => bones[b.name] || b), m.skeleton.boneInverses), m.bindMatrix); host.parent.add(m); } }
  // 🎨 تلوين: بدلة كاملة (نينجا) أو لون للقطع
  scene.traverse((o) => { if (!o.isMesh) return; o.material = o.material.clone(); const mn = o.material.name || '';
    if (def.suit && /Superhero|Mannequin|M_Main/i.test(mn)) { o.material.map = null; o.material.color.setHex(def.suit); o.material.roughness = 0.55; o.material.metalness = 0.15; }
    if (def.glow && /Joints/i.test(mn)) { o.material.emissive = new THREE.Color(def.glow); o.material.emissiveIntensity = 1.4; }
    for (const [re, col, keepMap] of def.dye || []) if (new RegExp(re, 'i').test(mn)) { if (keepMap === false) o.material.map = null; o.material.color.setHex(col); }
    if (def.hide && new RegExp(def.hide, 'i').test(o.name)) o.visible = false;
    if (def.hideBrows && /Eyebrow|Face\.001/i.test(o.name)) o.visible = false; });
  return { scene, anims: await REAL_ANIMS };
}
// نلصق قطعة (عصابة، سلاح…) على عظمة بمقياس صحيح مهما كان مقياس الهيكل
// نلصق قطعة بمكان ثابت وقت وضعية الراحة (مثلاً عصابة أفقية على الجبهة) — وتتبع العظمة بعدها
export function attachWorld(root, name, obj, off) {
  let bone = null; root.traverse((o) => { if (!bone && o.isBone && o.name === name) bone = o; }); if (!bone) return null;
  root.updateMatrixWorld(true); const p = new THREE.Vector3(); bone.getWorldPosition(p); obj.position.copy(p).add(off); root.add(obj); obj.updateMatrixWorld(true); bone.attach(obj); return bone;
}
// 🗡️ اتجاه مسكة السيف من أصابع اليد: من الخنصر للسبابة (يطلع من جهة الإبهام) — يشتغل لأي هيكل فيه أصابع
export function gripQuat(root, hand, axis) {
  const side = /_l$|left|\.l$/i.test(hand.name) ? 'l' : 'r'; let a = null, b = null;
  root.traverse((o) => { if (o.isBone && new RegExp('^index_01_' + side + '$', 'i').test(o.name)) a = o; if (o.isBone && new RegExp('^pinky_01_' + side + '$', 'i').test(o.name)) b = o; });
  if (!a || !b) return null; root.updateMatrixWorld(true);
  const pa = new THREE.Vector3(), pb = new THREE.Vector3(); a.getWorldPosition(pa); b.getWorldPosition(pb); const dir = pb.sub(pa).normalize();
  const hq = new THREE.Quaternion(); hand.getWorldQuaternion(hq); dir.applyQuaternion(hq.invert());
  return new THREE.Quaternion().setFromUnitVectors(axis, dir);
}
export function attachToBone(root, name, obj) {
  let bone = null; root.traverse((o) => { if (!bone && o.isBone && o.name === name) bone = o; }); if (!bone) return null;
  root.updateMatrixWorld(true); const ws = new THREE.Vector3(); bone.getWorldScale(ws); obj.scale.multiplyScalar(1 / Math.max(1e-4, ws.x)); bone.add(obj); return bone;
}
export class Skin {
  constructor(hero) { this.hero = hero; this.wrap = null; this.mixer = null; this.clips = {}; this.cur = null; this.curName = ''; this.atkKey = ''; this.swordHome = hero.sword.parent; }
  get active() { return !!this.wrap; }
  async load(buf) {
    const gltf = await new GLTFLoader().parseAsync(buf, '');
    this.set(gltf.scene, gltf.animations || []);
    return this.mode === 'clips' ? Object.keys(this.clips) : [];
  }
  set(model, animations, opt = {}) {
    this.clear(); this.opt = opt;
    if (opt.keep) { const kill = []; model.traverse((o) => { if (opt.gear && opt.gear.includes(o.name) && !opt.keep.includes(o.name)) kill.push(o); }); kill.forEach((o) => o.removeFromParent()); }
    // الشخصية معها سلاحها؟ (اسم القطعة/الخامة فيه sword/katana…) = ما نضيف سيف اللعبة
    this.ownWeapon = false; model.traverse((o) => { const nm = (o.name || '') + ' ' + ((o.material && o.material.name) || ''); if (/sword|katana|blade|weapon|سيف/i.test(nm)) this.ownWeapon = true; }); if (opt.ownWeapon != null) this.ownWeapon = opt.ownWeapon; this.hero.noSword = this.ownWeapon;
    model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model), h = Math.max(0.01, box.max.y - box.min.y), s = (opt.h || 1.78) / h;
    const wrap = new THREE.Group(), inner = new THREE.Group(); wrap.add(inner); inner.add(model);
    inner.scale.setScalar(s); inner.position.set(-(box.min.x + box.max.x) / 2 * s, -box.min.y * s, -(box.min.z + box.max.z) / 2 * s);
    model.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; if (o.material && 'envMapIntensity' in o.material) o.material.envMapIntensity = 0.6; } });
    this.hero.root.add(wrap); this.wrap = wrap; this.hero.body.visible = false;
    // 🤲 عظام الذراعين للـIK (الكفوف توصل للحافة/الرقبة فعلاً)
    this.inner = inner; this.innerY = inner.position.y; this.lift = 0; this.ikW = 0; const bn = {}; model.traverse((o) => { if (o.isBone) bn[o.name] = o; });
    this.arm = {}; for (const [k, sfx] of [['L', 'l'], ['R', 'r']]) { const a = bn['upperarm_' + sfx], b = bn['lowerarm_' + sfx], c = bn['hand_' + sfx]; if (a && b && c) this.arm[k] = [a, b, c]; }
    // animations (root motion stripped so the controller stays in charge of movement)
    this.mixer = new THREE.AnimationMixer(model); this.clips = {};
    const all = animations.map((c) => { c = c.clone();
      // نشيل حركة الجسم الأفقية (اللاعب هو اللي يتحكم بالمشي)، بس نخلي ارتفاع الحوض عشان القرفصة والنزول يطلعون صح
      c.tracks = c.tracks.filter((t) => !(/\.position$/.test(t.name) && /^(root|armature)\b|\b(root|armature)\.position$/i.test(t.name))).map((t) => {
        if (/\.position$/.test(t.name) && /hips|pelvis/i.test(t.name)) { t = t.clone(); const v = t.values; for (let k = 0; k < v.length; k += 3) { v[k] = v[0]; v[k + 2] = v[2]; } } return t; });
      return c; });
    for (const [k, re] of Object.entries(PICK)) { const c = all.find((a) => re.test(a.name)); if (c) this.clips[k] = c; }
    if (opt.clips) for (const [k, n] of Object.entries(opt.clips)) { const c = all.find((a) => a.name === n); if (c) this.clips[k] = c; }
    this.atkSet = (opt.attacks || []).map((n) => all.find((a) => a.name === n)).filter(Boolean);
    const good = ['walk', 'run'].some((k) => this.clips[k]);
    if (!this.clips.idle && all[0]) this.clips.idle = all[0];
    // ✨ «النفخ بالحياة»: إذا الملف ما فيه حركات كافية — نحرّكه بنفس حركات النينجا (نكتشف العظام، أو نبني هيكل تلقائياً لو ما فيه)
    this.mode = 'clips'; this.map = null;
    if (!good) { const ok = this.rigLife(model); if (ok) { this.mode = 'life'; this.mixer = null; } }
    // put the sword in the right hand if the rig has one
    let hand = null; if (!this.ownWeapon) model.traverse((o) => { if (!hand && o.isBone && /right.?hand|hand.?r(\b|_)|r_?hand/i.test(o.name)) hand = o; });

    if (hand) {
      hand.add(this.hero.sword); hand.updateMatrixWorld(true);
      const ws = new THREE.Vector3(); hand.getWorldScale(ws); this.hero.sword.scale.setScalar(1 / Math.max(1e-4, ws.x) * 0.9);
      this.hero.sword.position.set(0, 0, 0); const gq = gripQuat(model, hand, new THREE.Vector3(0, 0, 1)); if (gq) this.hero.sword.quaternion.copy(gq); else this.hero.sword.rotation.set(Math.PI / 2, 0, 0);
    }
    if (this.mode === 'clips') this.play('idle', 0);
  }
  /* 🤲 IK بذراعين (كتف + كوع): اليد توصل للنقطة بالضبط، والكوع يطلع لجهة pole */
  ik(side, T, w = 1, pole) {
    const B = this.arm && this.arm[side]; if (!B || w <= 0.001) return 0; const [a, b, c] = B;
    a.updateWorldMatrix(true, true);
    const A = a.getWorldPosition(_v1), Bp = b.getWorldPosition(_v2), C = c.getWorldPosition(_v3), l1 = A.distanceTo(Bp), l2 = Bp.distanceTo(C);
    const d = _v4.copy(T).sub(A); let D = d.length(); const max = (l1 + l2) * 0.998, short = Math.max(0, D - max); if (D > max) { d.setLength(max); D = max; }
    const dir = _v5.copy(d).normalize(), ang = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + D * D - l2 * l2) / (2 * l1 * Math.max(1e-4, D)))));
    const pl = _v6.copy(pole || Bp).sub(A); pl.addScaledVector(dir, -pl.dot(dir)); if (pl.lengthSq() < 1e-8) pl.set(0, -1, 0).addScaledVector(dir, -dir.y); pl.normalize();
    const E = _v7.copy(A).addScaledVector(dir, Math.cos(ang) * l1).addScaledVector(pl, Math.sin(ang) * l1), tgt = _v8.copy(A).add(d);
    aimBone(a, Bp, E, w); aimBone(b, c.getWorldPosition(_v3), tgt, w); return short;
  }
  clear() {
    if (!this.wrap) return;
    if (this.hero.sword.parent !== this.swordHome) { this.swordHome.add(this.hero.sword); this.hero.sword.scale.setScalar(1); this.hero.sword.position.set(0, -0.02, 0.02); this.hero.sword.rotation.set(0, 0, 0); }
    this.wrap.removeFromParent(); if (!(this.opt && this.opt.cached)) this.wrap.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    this.wrap = null; this.mixer = null; this.atkSet = null; this.opt = null; this.clips = {}; this.mode = null; this.map = null; this.hero.noSword = false; this.ownWeapon = false; this.cur = null; this.curName = ''; this.hero.body.visible = true;
  }
  /* ---------- ✨ النفخ بالحياة ---------- */
  rigLife(model) {
    model.updateMatrixWorld(true);
    let skinned = null; model.traverse((o) => { if (!skinned && o.isSkinnedMesh && o.skeleton) skinned = o; });
    let bones = skinned ? this.findBones(skinned.skeleton.bones) : null;
    if (!bones || !bones.upperArmL || !bones.thighL) bones = this.autoRig(model); // ما فيه هيكل مفهوم = نبني واحد
    if (!bones) return false;
    if (bones._rigid) { this.map = null; this.autoRigged = true; return true; }
    this.bindLife(bones); this.autoRigged = !skinned || bones._auto; return true;
  }
  findBones(list) {
    const N = (b) => b.name.toLowerCase().replace(/mixamorig[:_]?|armature[|:_]?|bip0?1[ _]?|def[-_]|cc_base_|[:]/g, '');
    const side = (n) => /(^|[^a-z])l([^a-z]|$)|left|\.l$|_l$/.test(n) ? 'L' : /(^|[^a-z])r([^a-z]|$)|right|\.r$|_r$/.test(n) ? 'R' : '';
    const out = {}, put = (k, b) => { if (!out[k]) out[k] = b; };
    for (const b of list) {
      const n = N(b); if (/finger|thumb|index|middle|ring|pinky|toe_end|end$|twist|ik|pole|target/.test(n)) continue;
      const sd = side(n);
      if (/hips|pelvis/.test(n)) put('hips', b);
      else if (/neck/.test(n)) put('neck', b);
      else if (/head(?!.*top)/.test(n)) put('head', b);
      else if (/chest|spine.?0?2|upperchest/.test(n)) put('chest', b);
      else if (/spine/.test(n)) put('spine', b);
      else if (sd && /fore.?arm|lower.?arm|elbow/.test(n)) put('foreArm' + sd, b);
      else if (sd && /hand/.test(n)) put('hand' + sd, b);
      else if (sd && /up.?leg|thigh/.test(n)) put('thigh' + sd, b);
      else if (sd && /calf|shin|lower.?leg|knee|(^|[^p])leg/.test(n)) put('shin' + sd, b);
      else if (sd && /foot|ankle/.test(n)) put('foot' + sd, b);
      else if (sd && /upper.?arm|arm/.test(n)) put('upperArm' + sd, b);
    }
    return out;
  }
  /* هيكل تلقائي لمجسّم بدون عظام: نحلّل الشكل (الطول، الكتوف، اليدين، الرجلين) ونبني العظام ونوزّع الأوزان */
  autoRig(model) {
    const meshes = []; model.traverse((o) => { if (o.isMesh && !o.isSkinnedMesh && o.geometry && o.geometry.attributes.position) meshes.push(o); });
    if (!meshes.length) return null;
    const inv = new THREE.Matrix4().copy(model.matrixWorld).invert(), geos = meshes.map((m) => { const g = m.geometry.clone(); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld)); return g; });
    const box = new THREE.Box3(); geos.forEach((g) => { g.computeBoundingBox(); box.union(g.boundingBox); });
    const H = box.max.y - box.min.y, y0 = box.min.y, cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2, Y = (f) => y0 + f * H;
    // 🩻 قراءة الجسم شريحة شريحة (مثل الأشعة): وين تنفصل الرجلين، وين تنفصل اليدين عن الجذع، وين أضيق نقطة (الرقبة)
    const NS = 64, slices = Array.from({ length: NS }, () => []), vv = new THREE.Vector3();
    for (const g of geos) { const p = g.attributes.position, st = Math.max(1, Math.floor(p.count / 40000)); for (let i = 0; i < p.count; i += st) { vv.fromBufferAttribute(p, i); const k = Math.min(NS - 1, Math.floor((vv.y - y0) / H * NS)); slices[k].push(vv.x); } }
    const clus = (xs) => { if (!xs.length) return []; const bin = 0.012 * H, mn = Math.min(...xs), nb = Math.ceil((Math.max(...xs) - mn) / bin) + 1, occ = new Uint8Array(nb); for (const x of xs) occ[Math.floor((x - mn) / bin)] = 1;
      const out = []; let s0 = -1, gap = 0; for (let i = 0; i <= nb; i++) { if (i < nb && occ[i]) { if (s0 < 0) s0 = i; gap = 0; } else if (s0 >= 0) { gap++; if (gap > 2 || i === nb) { const e = i - gap; out.push([mn + s0 * bin, mn + (e + 1) * bin]); s0 = -1; gap = 0; } } } return out; };
    const C = slices.map(clus), sy = (k) => y0 + (k + 0.5) / NS * H;
    let crotch = -1; for (let k = 2; k < NS * 0.7; k++) { if (C[k].length >= 2 && C[k + 1] && C[k + 1].length < 2 && C[k - 1].length >= 2) { crotch = k; break; } }
    let armpit = -1; for (let k = NS - 4; k > Math.max(crotch, 4); k--) if (C[k].length >= 3) { armpit = k; break; }
    const standing = H / Math.max(box.max.x - box.min.x, box.max.z - box.min.z) > 1.15;
    this.rigid = !standing; if (!standing) return this.rigidBones(model); // جالس/منحني: نحرّكه كقطعة وحدة بحيوية (أضمن من عظام بمكان غلط)

    // وين اليدين؟ أبعد نقاط يمين ويسار بين الصدر والورك (T-pose / A-pose / يدين نازلة)
    let hl = null, hr = null; const v = new THREE.Vector3();
    for (const g of geos) { const p = g.attributes.position; for (let i = 0; i < p.count; i += 3) { v.fromBufferAttribute(p, i); if (v.y < Y(0.35) || v.y > Y(0.86)) continue; if (!hl || v.x > hl.x) hl = v.clone(); if (!hr || v.x < hr.x) hr = v.clone(); } }
    const span = Math.max(Math.abs(hl.x - cx), Math.abs(hr.x - cx)), armsOut = span > 0.24 * H;
    const hipF = crotch > 0 ? (crotch + 1) / NS : 0.5, apF = armpit > 0 ? (armpit + 0.5) / NS : 0.75;
    let neckF = Math.min(0.92, apF + 0.1), minW = 1e9; for (let k = Math.ceil(apF * NS) + 1; k < NS - 2; k++) { const c0 = C[k].sort((a2, b2) => Math.abs((a2[0] + a2[1]) / 2 - cx) - Math.abs((b2[0] + b2[1]) / 2 - cx))[0]; if (!c0) continue; const w = c0[1] - c0[0]; if (w < minW) { minW = w; neckF = (k + 0.5) / NS; } }
    const tor = (C[Math.max(0, armpit)] || []).find((c2) => c2[0] < cx && c2[1] > cx), shY = Y(Math.min(neckF - 0.03, apF + 0.04)), shX = tor ? Math.max(0.06 * H, (tor[1] - tor[0]) / 2 * 0.9) : 0.11 * H;
    this.dbg = { hipF: +hipF.toFixed(2), apF: +apF.toFixed(2), neckF: +neckF.toFixed(2), crotch, armpit };
    let lowL = null, lowR = null; if (!armsOut && armpit > 0) for (let k = armpit; k > 0; k--) { const cs = C[k]; if (cs.length < 3) break; const l = cs[cs.length - 1], r = cs[0]; lowL = [(l[0] + l[1]) / 2, sy(k)]; lowR = [(r[0] + r[1]) / 2, sy(k)]; }
    const handL = armsOut ? new THREE.Vector3(cx + (hl.x - cx) * 0.93, hl.y, cz) : lowL ? new THREE.Vector3(lowL[0], lowL[1], cz) : new THREE.Vector3(cx + 0.16 * H, Y(0.5), cz);
    const handR = armsOut ? new THREE.Vector3(cx + (hr.x - cx) * 0.93, hr.y, cz) : lowR ? new THREE.Vector3(lowR[0], lowR[1], cz) : new THREE.Vector3(cx - 0.16 * H, Y(0.5), cz);
    const lc = crotch > 0 ? C[Math.max(0, crotch - 2)] : null, legX = lc && lc.length >= 2 ? Math.abs((lc[lc.length - 1][0] + lc[lc.length - 1][1]) / 2 - cx) : 0.055 * H;
    const kneeF = hipF * 0.52, chestF = hipF + (neckF - hipF) * 0.62, spineF = hipF + (neckF - hipF) * 0.3, headF = neckF + (1 - neckF) * 0.25;
    const P = { hips: [cx, Y(hipF + 0.02), cz], spine: [cx, Y(spineF), cz], chest: [cx, Y(chestF), cz], neck: [cx, Y(neckF), cz], head: [cx, Y(headF), cz], top: [cx, Y(1.0), cz],
      upperArmL: [cx + shX, shY, cz], upperArmR: [cx - shX, shY, cz], handL: handL.toArray(), handR: handR.toArray(),
      thighL: [cx + legX, Y(hipF - 0.01), cz], thighR: [cx - legX, Y(hipF - 0.01), cz], shinL: [cx + legX, Y(kneeF), cz], shinR: [cx - legX, Y(kneeF), cz], footL: [cx + legX, Y(0.06), cz], footR: [cx - legX, Y(0.06), cz] };
    for (const sd of ['L', 'R']) { const a = new THREE.Vector3(...P['upperArm' + sd]), h = new THREE.Vector3(...P['hand' + sd]); P['foreArm' + sd] = a.clone().lerp(h, 0.5).toArray(); P['toe' + sd] = [P['foot' + sd][0], Y(0.0), cz + 0.08 * H]; P['finger' + sd] = h.clone().add(h.clone().sub(a).setY(0).normalize().multiplyScalar(0.06 * H)).toArray(); }
    const tree = { hips: null, spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck', top: 'head', upperArmL: 'chest', foreArmL: 'upperArmL', handL: 'foreArmL', fingerL: 'handL', upperArmR: 'chest', foreArmR: 'upperArmR', handR: 'foreArmR', fingerR: 'handR',
      thighL: 'hips', shinL: 'thighL', footL: 'shinL', toeL: 'footL', thighR: 'hips', shinR: 'thighR', footR: 'shinR', toeR: 'footR' };
    const names = Object.keys(tree), B = {}, list = [];
    for (const k of names) { const b = new THREE.Bone(); b.name = 'auto_' + k; B[k] = b; list.push(b); }
    for (const k of names) { const par = tree[k], w = new THREE.Vector3(...P[k]); if (par) { B[par].add(B[k]); B[k].position.copy(w.sub(new THREE.Vector3(...P[par]))); } else B[k].position.copy(w); }
    const skel = new THREE.Skeleton(list), root = B.hips; model.add(root); root.updateMatrixWorld(true);
    // الأوزان: كل نقطة تتبع أقرب «عظمتين» (مسافة لخط العظمة) بنعومة
    const segs = names.filter((k) => tree[k]).map((k) => ({ i: names.indexOf(tree[k]), a: new THREE.Vector3(...P[tree[k]]), b: new THREE.Vector3(...P[k]), k: tree[k] }));
    const ab = new THREE.Vector3(), ap = new THREE.Vector3();
    const dseg = (p, sg) => { ab.subVectors(sg.b, sg.a); ap.subVectors(p, sg.a); const t = Math.max(0, Math.min(1, ap.dot(ab) / Math.max(1e-6, ab.lengthSq()))); return ap.sub(ab.multiplyScalar(t)).length(); };
    geos.forEach((g, mi) => {
      const p = g.attributes.position, n = p.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) {
        v.fromBufferAttribute(p, i); let b1 = -1, d1 = 1e9, b2 = -1, d2 = 1e9;
        for (const sg of segs) { // منع الخلط: اليد/الذراع ما تمسك نقاط الجسم في النص، والرجل ما تمسك الطرف الثاني
          if (/Arm|hand|finger/.test(sg.k) && Math.abs(v.x - cx) < shX * 0.85) continue;
          if (/L$/.test(sg.k) && v.x < cx - 0.01 * H && /thigh|shin|foot/.test(sg.k)) continue; if (/R$/.test(sg.k) && v.x > cx + 0.01 * H && /thigh|shin|foot/.test(sg.k)) continue;
          const d = dseg(v, sg); if (d < d1) { b2 = b1; d2 = d1; b1 = sg.i; d1 = d; } else if (d < d2 && sg.i !== b1) { b2 = sg.i; d2 = d; } }
        const w1 = 1 / Math.pow(d1 + 1e-3, 4), w2 = b2 >= 0 ? 1 / Math.pow(d2 + 1e-3, 4) : 0, t = w1 + w2;
        si[i * 4] = Math.max(0, b1); si[i * 4 + 1] = Math.max(0, b2); sw[i * 4] = w1 / t; sw[i * 4 + 1] = w2 / t;
      }
      g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
      const m = meshes[mi], sm = new THREE.SkinnedMesh(g, m.material); sm.castShadow = true; sm.frustumCulled = false; model.add(sm); model.updateMatrixWorld(true); sm.bind(skel);
      m.visible = false; m.removeFromParent();
    });
    const out = {}; for (const k of names) out[k] = B[k]; out._auto = true; return out;
  }
  rigidBones(model) { this.rigidModel = model; return { _rigid: true }; }
  bindLife(bones) {
    const h = this.hero, root = h.root, rq = new THREE.Quaternion();
    // نصفّر النينجا على الوضع الأساسي عشان نحسب «فرق الدوران» للجذع والراس
    const save = { ...h.cur }; applyPose(h, BASE); root.updateMatrixWorld(true);
    root.getWorldQuaternion(rq); const rqi = rq.clone().invert(), localQ = (o) => o.getWorldQuaternion(new THREE.Quaternion()).premultiply(rqi);
    const ours = { hips: h.hips, spine: h.spine, chest: h.chest, neck: h.neck, head: h.head };
    // الأطراف: نخلي العظمة تأشر بنفس اتجاه طرف النينجا (يشتغل مهما كان وضع الملف T أو A)
    const LIMB = [['upperArmL', 'foreArmL', h.shL, h.elL], ['foreArmL', 'handL', h.elL, h.handL], ['upperArmR', 'foreArmR', h.shR, h.elR], ['foreArmR', 'handR', h.elR, h.handR],
      ['thighL', 'shinL', h.thL, h.knL], ['shinL', 'footL', h.knL, h.ftL], ['thighR', 'shinR', h.thR, h.knR], ['shinR', 'footR', h.knR, h.ftR]];
    const map = { rot: [], limb: [] };
    for (const k of ['hips', 'spine', 'chest', 'neck', 'head']) if (bones[k]) map.rot.push({ b: bones[k], o: ours[k], bq: localQ(bones[k]), oq: localQ(ours[k]) });
    const wp = (o) => root.worldToLocal(o.getWorldPosition(new THREE.Vector3()));
    for (const [a, c, oa, oc] of LIMB) if (bones[a] && bones[c]) map.limb.push({ b: bones[a], bq: localQ(bones[a]), bd: wp(bones[c]).sub(wp(bones[a])).normalize(), oa, oc });
    // الترتيب من الجذع للأطراف (الأب قبل الابن)
    const depth = (o) => { let n = 0; for (let p = o.parent; p; p = p.parent) n++; return n; }; map.limb.sort((x, y) => depth(x.b) - depth(y.b));
    applyPose(h, save); Object.assign(h.cur, save); this.map = map; this.rqi = rqi;
    if (h.sword.parent !== this.swordHome && !bones.handR) { this.swordHome.add(h.sword); }
    if (bones.handR && h.sword.parent === this.swordHome && !this.ownWeapon) { bones.handR.add(h.sword); const ws = new THREE.Vector3(); bones.handR.getWorldScale(ws); h.sword.scale.setScalar(0.9 / Math.max(1e-4, ws.x)); h.sword.position.set(0, 0, 0); h.sword.rotation.set(Math.PI / 2, 0, 0); }
  }
  lifeUpdate() {
    if (this.rigid) return this.rigidUpdate();
    const M = this.map, h = this.hero, root = h.root; if (!M) return; root.updateMatrixWorld(true);
    const rq = root.getWorldQuaternion(new THREE.Quaternion()), rqi = rq.clone().invert(), lq = (o) => o.getWorldQuaternion(new THREE.Quaternion()).premultiply(rqi);
    const setRootQ = (b, q) => { const pq = b.parent ? lq(b.parent) : new THREE.Quaternion(); b.quaternion.copy(pq.invert().multiply(q)); b.updateMatrixWorld(true); };
    for (const r of M.rot) { const d = lq(r.o).multiply(r.oq.clone().invert()); setRootQ(r.b, d.multiply(r.bq)); } // نفس فرق دوران الجذع/الراس
    const pa = new THREE.Vector3(), pc = new THREE.Vector3(), q = new THREE.Quaternion();
    for (const L of M.limb) { root.worldToLocal(L.oa.getWorldPosition(pa)); root.worldToLocal(L.oc.getWorldPosition(pc)); const now = pc.sub(pa).normalize(); q.setFromUnitVectors(L.bd, now); setRootQ(L.b, q.multiply(L.bq)); }
  }
  /* شخصية بوضعية ثابتة (جالسة/منحنية): نحرّكها كقطعة وحدة بحيوية — تنط، تميل مع الركض، تلف بالضربة، تتنفس */
  rigidUpdate() {
    const w = this.wrap, P = this.player; if (!w || !P) return; const t = performance.now() / 1000, hs = Math.hypot(P.vel.x, P.vel.z), st = P.state;
    let y = Math.sin(t * 2.2) * 0.012, rx = 0, rz = 0, ry = 0, sq = 1 + Math.sin(t * 2.2) * 0.015;
    if (st === 'ground' && hs > 0.5) { const ph = t * (6 + hs); y = Math.abs(Math.sin(ph)) * 0.09 * Math.min(1, hs / 5); rx = 0.18 * Math.min(1, hs / 7); rz = Math.sin(ph) * 0.07; }
    else if (st === 'air') { rx = P.vel.y > 0 ? -0.15 : 0.12; sq = P.vel.y > 0 ? 1.08 : 0.97; }
    else if (st === 'attack' || st === 'slam' || st === 'charge') { const k = (P.atkK || 0); ry = Math.sin(k * Math.PI) * (P.combo % 2 ? 0.7 : -0.7); rx = 0.15; }
    else if (st === 'spin') ry = (P.st.spT / 0.55) * Math.PI * 4;
    else if (st === 'roll') rx = (P.st.rT / 0.46) * Math.PI * 2;
    else if (st === 'hurt') rx = -0.3;
    else if (st === 'hang' || st === 'climb' || st === 'wallup') rx = -0.1;
    w.position.y += (y - w.position.y) * 0.4; w.rotation.x += (rx - w.rotation.x) * 0.25; w.rotation.z += (rz - w.rotation.z) * 0.25; w.rotation.y = ry; w.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
  }
  play(name, fade = 0.18, restart = false) {
    const order = { walk: ['walk', 'run', 'idle'], run: ['run', 'walk', 'idle'], jump: ['jump', 'fall', 'idle'], fall: ['fall', 'jump', 'idle'], attack: ['attack', 'idle'], spin: ['spin', 'attack', 'idle'], roll: ['roll', 'jump', 'idle'], swim: ['swim', 'walk', 'idle'], climb: ['climb', 'idle'], hurt: ['hurt', 'idle'], prone: ['prone', 'idle'], crawl: ['crawl', 'prone', 'walk'], aim: ['aim', 'idle'], carry: ['carry', 'walk'], cheer: ['cheer', 'idle'], interact: ['interact', 'idle'], idle: ['idle'] }[name] || ['idle'];
    const key = order.find((k) => this.clips[k]); if (!key || !this.mixer) return;
    if (key === this.curName && !restart) return;
    const a = this.mixer.clipAction(this.clips[key]);
    const once = key === 'cheer' || key === 'interact' || key === 'attack' || key === 'roll' || key === 'hurt' || key === 'spin' || (key === 'jump' && name !== 'swim');
    a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = once; a.reset().play();
    if (this.cur && this.cur !== a) this.cur.crossFadeTo(a, fade, false); else a.fadeIn(fade);
    this.cur = a; this.curName = key;
  }
  update(dt, P) {
    this.player = P;
    if (this.mode === 'life') { this.player = P; return this.lifeUpdate(); }
    if (!this.mixer) return;
    const hs = Math.hypot(P.vel.x, P.vel.z), st = P.state;
    let want = 'idle', restart = false;
    if (P.prone) want = hs > 0.4 ? 'crawl' : 'prone';
    else if (P.aiming && this.clips.aim) want = 'aim';
    else if (P.carry && st === 'ground' && hs > 0.6 && this.clips.carry) want = 'carry';
    else if (st === 'ground') want = hs > 4.2 ? 'run' : hs > 0.6 ? 'walk' : 'idle';
    else if (st === 'air') want = P.vel.y > 0 ? 'jump' : 'fall';
    else if (st === 'wallrun') want = 'run';
    else if (st === 'wallup') want = 'climb';
    else if (st === 'hang' || st === 'swing') want = 'fall';
    else if (st === 'climb') want = (P.st.cT || 0) < 0.45 ? 'fall' : (this.clips.prone ? 'prone' : 'idle');
    else if (st === 'roll') want = 'roll';
    else if (st === 'attack' || st === 'slam') { want = 'attack'; const k = P.combo + ':' + Math.round(P.st.aT > 0.05 ? 1 : 0); if (P.st.aT < 0.05 && this.atkKey !== P.combo + '@' + P.t.toFixed(1)) { restart = true; this.atkKey = P.combo + '@' + P.t.toFixed(1); if (this.atkSet && this.atkSet.length) this.clips.attack = this.atkSet[(P.combo || 0) % this.atkSet.length]; } }
    else if (st === 'spin') want = 'spin';
    else if (st === 'swim') want = 'swim';
    else if (st === 'hurt') want = 'hurt';
    this.play(want, 0.16, restart);
    if (this.cur && (this.curName === 'run' || this.curName === 'walk')) this.cur.timeScale = Math.max(0.6, Math.min(1.6, hs / (this.curName === 'run' ? 7 : 3)));
    else if (this.cur) this.cur.timeScale = 1;
    if (this.cur && (st === 'hang' || st === 'swing')) this.cur.timeScale = 0.35; // رجول مرتخية بهدوء
    this.mixer.update(dt);
    this.grip(dt, P);
  }
  /* 🧗 الكفوف على الحافة/العمود: وقت التعلّق والطلوع اليدين ماسكة الحافة نفسها (مو بالهوا)، ولو قصرت الذراع نرفع الجسم شوي */
  grip(dt, P) {
    const st = P.state; let on = 0, TL = null, TR = null, poleOut = 0.45;
    if ((st === 'hang' || st === 'climb') && P.hang && P.hang.b) {
      const b = P.hang.b, n = P.hang.n, top = b.max.y, tx = -n.z, tz = n.x; // tangent على الحافة
      const ex = n.x ? (n.x > 0 ? b.max.x - 0.07 : b.min.x + 0.07) : P.pos.x, ez = n.z ? (n.z > 0 ? b.max.z - 0.07 : b.min.z + 0.07) : P.pos.z; // الرسغ فوق الحافة شوي (الأصابع لافّة عليها)
      const k = st === 'climb' ? Math.min(1, P.st.cT || 0) : 0; on = st === 'hang' ? 1 : Math.max(0, 1 - Math.max(0, k - 0.8) / 0.2);
      if (!this._gp || st === 'hang') this._gp = { x: n.x ? ex : P.pos.x, z: n.z ? ez : P.pos.z }; // وقت الطلوع اليدين ثابتة مكانها
      const gx = this._gp.x, gz = this._gp.z;
      TL = _v4.set(gx - tx * 0.2, top + 0.05, gz - tz * 0.2).clone(); TR = _v4.set(gx + tx * 0.2, top + 0.05, gz + tz * 0.2).clone();
      // اليسار/اليمين حسب اتجاه وجه اللاعب
      const fy = P.yaw, rx = -Math.cos(fy), rz = Math.sin(fy); if ((TR.x - TL.x) * rx + (TR.z - TL.z) * rz < 0) { const t = TL; TL = TR; TR = t; }
    } else if (st === 'swing' && P.bar) {
      const bp = P.bar.p, ax = P.bar.axis === 'x' ? 1 : 0, az = 1 - ax; on = 1; poleOut = 0.3;
      const cx = ax ? P.pos.x : bp.x, cz = az ? P.pos.z : bp.z;
      TL = new THREE.Vector3(cx - ax * 0.18, bp.y, cz - az * 0.18); TR = new THREE.Vector3(cx + ax * 0.18, bp.y, cz + az * 0.18);
      const fy = P.yaw, rx = -Math.cos(fy), rz = Math.sin(fy); if ((TR.x - TL.x) * rx + (TR.z - TL.z) * rz < 0) { const t = TL; TL = TR; TR = t; }
    } else this._gp = null;
    this.ikW += (on - this.ikW) * Math.min(1, dt * 14);
    // ارفع الجسم إذا الذراع ما توصل (الموديل أقصر من النينجا القديم)
    let wantLift = 0;
    if (this.ikW > 0.02 && TL && this.arm.L) { const A = this.arm.L[0].getWorldPosition(_v1), [a, b, c] = this.arm.L, len = a.getWorldPosition(_v2).distanceTo(b.getWorldPosition(_v3)) + b.getWorldPosition(_v2).distanceTo(c.getWorldPosition(_v3));
      wantLift = TL.y > A.y ? Math.max(0, Math.min(0.5, this.lift + A.distanceTo(TL) - len * 0.985)) * this.ikW : 0; } // نكمّل على الرفع الحالي (ما نوقف بالنص)
    this.lift += (wantLift - this.lift) * Math.min(1, dt * 12); if (this.inner) { this.inner.position.y = this.innerY + this.lift / Math.max(1e-4, this.wrap.scale.y || 1); this.wrap.updateMatrixWorld(true); }
    if (this.ikW > 0.02 && TL) { const up = new THREE.Vector3(0, -0.3, 0), f = new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw));
      for (const [sd, T] of [['L', TL], ['R', TR]]) { const B = this.arm[sd]; if (!B) continue; const sh = B[0].getWorldPosition(new THREE.Vector3()), out = T.clone().sub(sh); out.y = 0;
        const side = new THREE.Vector3(f.z, 0, -f.x).multiplyScalar(sd === 'L' ? 1 : -1); const pole = sh.clone().addScaledVector(side, poleOut).addScaledVector(f, -0.35).add(up);
        this.ik(sd, T, this.ikW, pole); } }
  }
  // 🤲 من برّا (مسكة الحارس / اللكمة): IK لذراع وحدة
  reach(side, T, w) { if (!this.arm || !this.arm[side]) return; const B = this.arm[side], sh = B[0].getWorldPosition(new THREE.Vector3()); const f = new THREE.Vector3(Math.sin(this.player ? this.player.yaw : 0), 0, Math.cos(this.player ? this.player.yaw : 0));
    const pole = sh.clone().add(new THREE.Vector3(0, -0.4, 0)).addScaledVector(new THREE.Vector3(f.z, 0, -f.x), side === 'L' ? 0.3 : -0.3); this.ik(side, T, w, pole); }
}
