// 🧍 حراس واقعيين (المرحلة ٤٧): نفس هيكل الأبطال وحركاتهم (Quaternius CC0)
// خفيف: كل شكل يتركّب مرة وحدة ويندمج بقطعة وحدة (رسمة لكل خامة بدل ١٣ قطعة)، وبعدين ننسخه لكل حارس.
// الهيكل القديم (البسيط) يبقى مخفي ويشتغل من ورا — منه نعرف وين الرقبة والراس للخنق والسحب.
import * as THREE from 'three';
import { clone as skClone } from '../saeq-albatal/lib/utils/SkeletonUtils.js';
import { mergeGeometries } from '../saeq-albatal/lib/utils/BufferGeometryUtils.js';
import { loadRealHero, attachWorld, flatHips, rotW, onMoreAnims } from './skin.js';
const UP = new THREE.Vector3(0, 1, 0), dA = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

const V = THREE.Vector3;
// الأشكال: بحّار زيتي، بحّار كحلي بلحية، حارس بقلنسوة، والقبطان
export const GUARD_LOOKS = {
  olive: { base: 'head_m', parts: ['ranger_m', 'hair_buzzed'], hide: 'Hood', dye: [['Ranger', 0xb4c09e], ['Hair', 0x2a1e14]] },
  navy: { base: 'head_m', parts: ['peasant_m', 'hair_buzzed', 'hair_beard'], dye: [['Peasant', 0x8fa6c4], ['Hair', 0x1c1410]] },
  hood: { base: 'head_m', parts: ['ranger_m'], dye: [['Ranger', 0x8e98ab]] },
  slicker: { base: 'head_m', parts: ['ranger_m', 'hair_buzzed'], dye: [['Ranger', 0xe0a82e], ['Hair', 0x2a1e14]] }, // 🌧️ معطف مطر أصفر بقلنسوة (حراس السفينة)
  woman: { base: 'head_f', parts: ['peasant_f', 'hair_long'], dye: [['Hair', 0x3a2a20]] }, // 👻 للهائمين
  captain: { base: 'head_m', parts: ['peasant_m', 'hair_parted', 'hair_beard'], dye: [['Peasant', 0x5a6a90], ['Hair', 0x9ca3af]] },
};
const H = 1.78; // طول الحارس
const KIT = {}; let CLIPS = null;

// دمج قطع الحارس (راس + لبس + شعر) في SkinnedMesh واحد بمجموعات حسب الخامة
// ⚡ (G-05/الأداء) كل قطعة من الموديل مصدّرة بوضعية ربط خاصة فيها (مقياس/إزاحة لكل عظمة) — قبل كان الدمج يفشل
// ويبقى الحارس ~١٤ رسمة (+١٤ للظل). الحين: كل «عظمة + مصفوفتها العكسية» خانة بالهيكل المدموج (نفس العظمة ممكن
// تتكرر بخانات)، فكل قطعة تتحرك بالضبط مثل قبل. والخامات المتطابقة (نفس الصورة واللون) تصير خامة وحدة = ~٦ رسمات.
const near = (a, b, e = 1e-4) => a.elements.every((v, i) => Math.abs(v - b.elements[i]) < e);
const matKey = (m) => [m.type, m.map ? m.map.uuid : '', m.normalMap ? m.normalMap.uuid : '', m.color ? m.color.getHex() : '', m.emissive ? m.emissive.getHex() : '', m.emissiveIntensity,
  m.roughness, m.metalness, m.transparent, m.opacity, m.alphaTest, m.side, m.vertexColors, m.depthWrite, m.name && /eye/i.test(m.name) ? 'eye' : ''].join('|');
function mergeParts(scene) {
  const list = []; scene.traverse((o) => { if (o.isSkinnedMesh && o.visible) list.push(o); });
  if (list.length < 2) return;
  const host = list.find((m) => /superhero/i.test(m.name)) || list[0], hb = {}; host.skeleton.bones.forEach((b) => (hb[b.name] = b));
  const bones = [], inv = [], slots = new Map();
  const slotOf = (bone, iv) => { let a = slots.get(bone); if (!a) slots.set(bone, (a = [])); for (const s of a) if (near(inv[s], iv)) return s; bones.push(bone); inv.push(iv.clone()); a.push(bones.length - 1); return bones.length - 1; };
  host.skeleton.bones.forEach((b, i) => slotOf(b, host.skeleton.boneInverses[i]));
  const byMat = new Map(), mats = new Map();
  for (const m of list) {
    if (!near(m.bindMatrix, host.bindMatrix) || Array.isArray(m.material) || !m.geometry.index) return; // ما نقدر ندمج = نخليه مثل ما هو
    const src = m.geometry, g = new THREE.BufferGeometry(), sk = m.skeleton;
    for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 4], ['skinIndex', 4], ['skinWeight', 4]]) {
      const a = src.attributes[k]; if (!a && k !== 'uv' && k !== 'color') return; const arr = new Float32Array(src.attributes.position.count * n); /* الشعر بدون صورة = بدون uv: أصفار. بدون لون رؤوس = أبيض */
      if (!a && k === 'color') arr.fill(1);
      if (a) for (let i = 0; i < a.count; i++) { arr[i * n] = a.getX(i); if (n > 1) arr[i * n + 1] = a.getY(i); if (n > 2) arr[i * n + 2] = a.getZ(i); if (n > 3) arr[i * n + 3] = a.itemSize > 3 ? a.getW(i) : 1; }
      g.setAttribute(k, new THREE.BufferAttribute(arr, n));
    }
    const si = g.attributes.skinIndex.array, sw = g.attributes.skinWeight.array;
    for (let i = 0; i < si.length; i++) {
      if (!(sw[i] > 0)) { si[i] = 0; continue; }
      const b = sk.bones[si[i]], hbn = b && hb[b.name]; if (!hbn) return; // عظمة مو موجودة بالهيكل الأساسي
      si[i] = slotOf(hbn, sk.boneInverses[si[i]]);
    }
    g.setIndex(Array.from(src.index.array));
    const key = matKey(m.material); if (!mats.has(key)) { mats.set(key, m.material); byMat.set(key, []); } byMat.get(key).push(g);
  }
  const keys = [...mats.keys()], geos = keys.map((k) => mergeGeometries(byMat.get(k), false));
  for (const k of keys) byMat.get(k).forEach((g) => g.dispose());
  if (geos.some((g) => !g)) return; const merged = mergeGeometries(geos, true); geos.forEach((g) => g.dispose()); if (!merged) return;
  const sm = new THREE.SkinnedMesh(merged, keys.map((k) => mats.get(k))); sm.name = 'guard'; sm.frustumCulled = host.frustumCulled; /* نفس القص مثل القطع الأصلية */ host.parent.add(sm); sm.bind(new THREE.Skeleton(bones, inv), host.bindMatrix);
  for (const m of list) m.removeFromParent();
}

function filterClips(anims) { // نشيل حركة الجسم الأفقية (الحارس يمشي بمنطق اللعبة)، ونخلي ارتفاع الحوض
  const out = {};
  for (let c of anims) { c = c.clone();
    c.tracks = c.tracks.filter((t) => !(/\.position$/.test(t.name) && /^(root|armature)\b|\b(root|armature)\.position$/i.test(t.name))).map((t) => {
      if (/\.position$/.test(t.name) && /hips|pelvis/i.test(t.name)) { t = t.clone(); flatHips(t.values); } return t; });
    out[c.name] = c; }
  return out;
}

export function loadLook(name) {
  return (KIT[name] = KIT[name] || loadRealHero(GUARD_LOOKS[name]).then(({ scene, anims }) => {
    if (!CLIPS) { CLIPS = filterClips(anims); if (anims.full === false) onMoreAnims((more) => Object.assign(CLIPS, filterClips(more))); } /* ⚡ حركات الدفعة الثانية تنضاف لنفس القاموس */
    try { mergeParts(scene); } catch (err) { console.warn('guard merge', err); }
    scene.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(scene), s = H / Math.max(0.01, box.max.y - box.min.y);
    scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; if (o.isSkinnedMesh) { o.computeBoundingSphere(); o.boundingSphere.radius *= 1.7; } } });
    return { scene, s, off: new V(-(box.min.x + box.max.x) / 2 * s, -box.min.y * s, -(box.min.z + box.max.z) / 2 * s) };
  }));
}

const pistol = () => { const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0x1f2328, roughness: 0.4, metalness: 0.7 });
  const a = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.05, 0.2), m); a.position.z = 0.06; g.add(a);
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.11, 0.045), m); b.position.set(0, -0.06, -0.01); b.rotation.x = -0.25; g.add(b); return g; };

// نلبّس حارس موجود الشكل الواقعي
export function dressGuard(e, kit, opt = {}) {
  const m = e.m, inner = new THREE.Group(), wrap = new THREE.Group(); wrap.add(inner);
  const model = skClone(kit.scene), k = 1 / kit.s; model.updateMatrixWorld(true); // القطع تنلصق بمقاس الموديل الأصلي قبل التصغير
  // 🔫 مسدس في اليد اليمين باتجاه الأصابع
  let hand = null, mid = null; model.traverse((o) => { if (o.isBone && o.name === 'hand_r') hand = o; if (o.isBone && o.name === 'middle_01_r') mid = o; });
  if (hand && mid) { const gun = pistol(), pa = new V(), pb = new V(); hand.getWorldPosition(pa); mid.getWorldPosition(pb); const dir = pb.sub(pa).normalize();
    gun.quaternion.setFromUnitVectors(new V(0, 0, 1), dir); gun.position.copy(pa).addScaledVector(dir, 0.04 * k); gun.scale.setScalar(k);
    model.add(gun); gun.updateMatrixWorld(true); hand.attach(gun); m.gun = gun; }
  if (opt.heavy) { // 🛡️ خوذة + صدرية
    const hm = new THREE.Mesh(new THREE.SphereGeometry(0.135, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), new THREE.MeshStandardMaterial({ color: 0x3f4a3c, roughness: 0.5, metalness: 0.4 }));
    hm.scale.setScalar(k); attachWorld(model, 'Head', hm, new V(0, 0.09 * k, 0.005 * k)); hm.castShadow = true;
    const vest = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.155, 0.34, 10), new THREE.MeshStandardMaterial({ color: 0x2b3326, roughness: 0.7 }));
    vest.scale.set(k, k, k * 0.72); attachWorld(model, 'spine_03', vest, new V(0, -0.04 * k, 0.015 * k)); vest.castShadow = true;
  }
  inner.add(model); inner.scale.setScalar(kit.s); inner.position.copy(kit.off);
  m.rb = {}; model.traverse((o) => { if (o.isBone) { if (o.name === 'neck_01') m.rb.neck = o; if (o.name === 'Head') m.rb.head = o; if (o.name === 'foot_l') m.rb.ftL = o; if (o.name === 'spine_01') m.rb.sp = o; if (o.name === 'pelvis') m.rb.pel = o; if (o.name === 'spine_02') m.rb.s2 = o; if (o.name === 'spine_03') m.rb.s3 = o; if (o.name === 'upperarm_l') m.rb.uaL = o; if (o.name === 'upperarm_r') m.rb.uaR = o; } }); // عظام حقيقية: المسكة على رقبته هو
  m.g.add(wrap); m.real = wrap;
  // الهيكل القديم يختفي (يبقى يشتغل من ورا)، وأيقونات ! ? والكشاف تبقى
  m.h.root.traverse((o) => { if (o.isMesh) o.visible = false; }); m.small = null;
  const mixer = new THREE.AnimationMixer(model);
  m.rig = { mixer, cur: null, name: '', idle: opt.fold ? 'Idle_FoldArms_Loop' : 'Idle_Loop', lp: e.pos.clone(), v: 0 };
}

const ONCE = { Death01: 1, Hit_Knockback: 1, Hit_Chest: 1 };
// نختار الحركة من حالة الحارس
function pick(e, anim, L) {
  if (e.st === 'dying' || e.st === 'sleep' || e.st === 'dragged') return ['Death01', 1];
  if (e.st === 'thrown') return ['Hit_Knockback', 1];
  if (e.st === 'held') return ['Hit_Chest', 0.35, true];
  if (e.ship && L.waveHit > 0 && e.pos.y > -0.6 && e.pos.y < 1.6) return ['Crouch_Idle_Loop', 1];
  if (e.hitT > 0) return ['Hit_Chest', 1.3];
  if (anim === 'stagger' || e.st === 'drowsy') return ['Hit_Chest', 0.45, true];
  if (e.st === 'radio') return ['Interact', 0.8, true];
  if (anim === 'windup' || anim === 'strike' || e.st === 'strike') return e.archer ? ['Pistol_Shoot', 1, true] : ['Punch_Jab', 1, true];
  if (anim === 'walk') { const r = e.rigV || 1.4; if (r > 3.4) return ['Sprint_Loop', Math.max(0.7, Math.min(1.4, r / 5.5))]; if (r > 2.2) return ['Jog_Fwd_Loop', Math.max(0.7, Math.min(1.4, r / 3.2))]; return ['Walk_Loop', Math.max(0.6, Math.min(1.5, r / 1.5))]; }
  if (e.alert) return ['Pistol_Aim_Neutral', 1];
  return [e.m.rig.idle, 1];
}

export function poseGuard(e, anim, dt, L) {
  const R = e.m.rig; if (!R || !CLIPS) return;
  const d = Math.hypot(e.pos.x - R.lp.x, e.pos.z - R.lp.z); R.lp.copy(e.pos); if (dt > 0) R.v += (Math.min(8, d / dt) - R.v) * Math.min(1, dt * 6); e.rigV = R.v;
  const [name, ts, loopOnce] = pick(e, anim, L), clip = CLIPS[name] || CLIPS[R.idle] || CLIPS.Idle_Loop;
  if (R.name !== name && !(R.fb === name && !CLIPS[name])) { /* fb = حركة بديلة مؤقتاً (الدفعة الثانية ما وصلت) — تتبدّل أول ما توصل */
    const a = R.mixer.clipAction(clip); a.reset(); a.enabled = true;
    if (ONCE[name] && !loopOnce) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; } else a.setLoop(THREE.LoopRepeat, Infinity);
    a.fadeIn(name === 'Hit_Chest' ? 0.06 : 0.22).play(); if (R.cur) R.cur.fadeOut(0.22); R.cur = a; R.fb = CLIPS[name] ? null : name; R.name = R.fb ? '' : name;
  }
  const B = e.m.rb, T = B ? [B.pel, B.sp, B.s2, B.s3].filter(Boolean) : []; // نرجّع وضعية الكليب (المكسر ما يكتب القيمة إذا ما تغيّرت)
  if (R.sv) T.forEach((b, i) => b.quaternion.copy(R.sv[i])); else R.sv = T.map((b) => b.quaternion.clone());
  R.cur.timeScale = ts; R.mixer.update(dt); T.forEach((b, i) => R.sv[i].copy(b.quaternion));
  // 🧬 الصدر يلف أول، والحوض يلحقه (مو الجسم كله قطعة وحدة)
  if (B && B.pel && B.s2 && B.s3 && dt > 0 && !['sleep', 'dragged', 'dying', 'held', 'thrown'].includes(e.st)) {
    if (R.hy == null) R.hy = e.yaw; R.hy += dA(R.hy, e.yaw) * Math.min(1, dt * 7); let tw = dA(R.hy, e.yaw); if (Math.abs(tw) > 0.6) { R.hy = e.yaw - Math.sign(tw) * 0.6; tw = Math.sign(tw) * 0.6; }
    if (Math.abs(tw) > 0.01) { e.m.g.updateMatrixWorld(true); rotW(B.pel, UP, -tw); rotW(B.sp, UP, tw * 0.3); rotW(B.s2, UP, tw * 0.35); rotW(B.s3, UP, tw * 0.35); }
  } else R.hy = e.yaw;
}

// 👻 «الهائمون»: نفس الإنسان الواقعي بس شفاف مزرق، وعيونه فراغ أسود، ويمشي بحركات حقيقية
export function ghostModel(kit, tint = 0x8fb4ff) {
  const model = skClone(kit.scene), mats = [];
  model.traverse((o) => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = false;
    const conv = (m) => { if (/Eye/i.test(m.name || '')) return new THREE.MeshBasicMaterial({ color: 0x000000 });
      const g = new THREE.MeshBasicMaterial({ map: m.map || null, color: tint, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending, fog: true }); mats.push(g); return g; };
    o.material = Array.isArray(o.material) ? o.material.map(conv) : conv(o.material); });
  const inner = new THREE.Group(), wrap = new THREE.Group(); inner.add(model); inner.scale.setScalar(kit.s); inner.position.copy(kit.off); wrap.add(inner);
  const mixer = new THREE.AnimationMixer(model); let cur = null, curN = '';
  return { wrap, mats, mixer, play(name, ts = 1) { const c = CLIPS && CLIPS[name]; if (!c) return; if (curN !== name) { const a = mixer.clipAction(c); a.reset().fadeIn(0.4).play(); if (cur) cur.fadeOut(0.4); cur = a; curN = name; } cur.timeScale = ts; } };
}
export const guardClips = () => CLIPS; // للمتسابقين
