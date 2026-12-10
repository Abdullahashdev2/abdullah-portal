// 👕 المرحلة ٥٣: البطل يلبس حسب العالم — يشتغل على النينجا المرسوم وعلى كل الأبطال ثلاثية الأبعاد.
// نلبّس «إكسسوارات» على الراس والظهر بس (خوذة، نظارة، عمامة، قناع حرارة، شنطة…): تمشي مع حركة الراس والجسم،
// وما تخترق الجسم مهما كان شكل الشخصية (الملابس الكاملة تحتاج موديل لكل شخصية).
// المقاسات بالمتر. الراس الحقيقي نصف قطره ≈ ١١٫٥ سم لبطل طوله ١٫٧٨م.
import * as THREE from 'three';
import { glowSprite } from './fx.js';

// أي عالم ← أي لبس (العوالم القديمة اللي لها لبس كامل باقية بنظامها: السفينة، المدينة، الغوص، الثلج، الساموراي)
export const WORLD_OUTFIT = { w14: 'miner', w2: 'sky', w3: 'desert', w6: 'fire' };
export const OUTFIT_NAME = { miner: '⛑️ خوذة المنجم وكشّافها', sky: '🥽 نظارة الطيران وشنطة الجناح', desert: '🧣 لفّة الصحراء وزمزمية الماء', fire: '🔥 قناع الحرارة وخزان التبريد' };

const M = (c, o = {}) => { const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...o }); m.userData.own = true; return m; };
// كل قطعة: { bone: 'head'|'back', mk: (r) => Object3D } — r = نصف قطر الراس بالمتر. النقطة (0,0,0) = مركز الراس / منتصف الظهر، و+z = قدّام
const GEAR = {
  miner: [
    { bone: 'head', mk: (r) => {
      const g = new THREE.Group(), y = M(0xf5c518, { roughness: 0.35, metalness: 0.1 });
      const dome = new THREE.Mesh(new THREE.SphereGeometry(r * 1.13, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), y); dome.position.y = r * 0.18; g.add(dome);
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.32, r * 1.36, r * 0.07, 24), y); brim.position.set(0, r * 0.2, r * 0.06); g.add(brim);
      const ridge = new THREE.Mesh(new THREE.BoxGeometry(r * 0.16, r * 0.2, r * 2.0), y); ridge.position.y = r * 1.12; g.add(ridge);
      // الكشّاف قدّام: علبة + عدسة مضيئة + هالة
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.22, r * 0.26, r * 0.3, 14), M(0x334155, { metalness: 0.6, roughness: 0.3 })); lamp.rotation.x = Math.PI / 2; lamp.position.set(0, r * 0.62, r * 1.08); g.add(lamp);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(r * 0.19, 16), new THREE.MeshBasicMaterial({ color: 0xfff3c4 })); lens.material.userData.own = true; lens.position.set(0, r * 0.62, r * 1.24); g.add(lens);
      const gl = glowSprite(0xffe7a3, r * 4.5, 0.75); gl.position.set(0, r * 0.62, r * 1.35); g.add(gl);
      return g; } },
    { bone: 'back', mk: (r) => {
      const g = new THREE.Group(), rope = new THREE.Mesh(new THREE.TorusGeometry(r * 0.85, r * 0.2, 8, 18), M(0x8b5a2b, { roughness: 0.95 })); rope.position.set(r * 0.25, -r * 0.4, -r * 1.75); g.add(rope);
      /* الفاس مايل على الظهر: يد خشب طويلة تطلع فوق الكتف + راس حديد مقوّس */
      const pick = new THREE.Mesh(new THREE.BoxGeometry(r * 0.16, r * 3.6, r * 0.16), M(0x6b3a12)); pick.rotation.z = 0.55; pick.position.set(-r * 0.1, r * 0.3, -r * 2.05); g.add(pick);
      const head = new THREE.Mesh(new THREE.TorusGeometry(r * 1.1, r * 0.11, 6, 14, Math.PI * 0.7), M(0xcbd5e1, { metalness: 0.8, roughness: 0.3 })); head.position.set(-r * 0.95, r * 1.55, -r * 2.05); head.rotation.z = 0.55 + Math.PI * 0.15; g.add(head);
      return g; } },
  ],
  sky: [
    { bone: 'head', mk: (r) => {
      const g = new THREE.Group(), frame = M(0x7c2d12, { roughness: 0.5 }), glass = M(0x7dd3fc, { roughness: 0.05, metalness: 0.6, emissive: 0x0e7490, emissiveIntensity: 0.4 });
      const strap = new THREE.Mesh(new THREE.TorusGeometry(r * 1.03, r * 0.09, 6, 28), frame); strap.rotation.x = Math.PI / 2 - 0.25; strap.position.y = r * 0.45; g.add(strap);
      for (const s of [-1, 1]) { const ring = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.3, r * 0.3, r * 0.22, 16), frame); ring.rotation.x = Math.PI / 2 - 0.5; ring.position.set(s * r * 0.36, r * 0.72, r * 0.86); g.add(ring);
        const l = new THREE.Mesh(new THREE.CircleGeometry(r * 0.25, 16), glass); l.rotation.x = -0.5; l.position.set(s * r * 0.36, r * 0.78, r * 0.97); g.add(l); }
      return g; } },
    { bone: 'back', mk: (r) => {
      const g = new THREE.Group(), pack = new THREE.Mesh(new THREE.BoxGeometry(r * 2.4, r * 2.8, r * 0.9), M(0x1e3a8a, { roughness: 0.5 })); pack.position.set(0, 0, -r * 1.75); g.add(pack);
      for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(r * 2.6, r * 0.1, r * 1.0), M(0xe2e8f0, { roughness: 0.4, metalness: 0.3 })); w.position.set(s * r * 2.2, r * 0.7, -r * 1.75); w.rotation.z = s * 0.35; g.add(w); }
      return g; } },
  ],
  desert: [
    { bone: 'head', mk: (r) => {
      const g = new THREE.Group(), cloth = M(0xe7d3a8, { roughness: 0.95 }), band = M(0x9a3412, { roughness: 0.8 });
      const wrap = new THREE.Mesh(new THREE.SphereGeometry(r * 1.14, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), cloth); wrap.position.y = r * 0.12; wrap.scale.set(1, 0.95, 1.04); g.add(wrap);
      const rope = new THREE.Mesh(new THREE.TorusGeometry(r * 1.1, r * 0.1, 8, 26), band); rope.rotation.x = Math.PI / 2; rope.position.y = r * 0.55; g.add(rope);
      const tail = new THREE.Mesh(new THREE.PlaneGeometry(r * 1.1, r * 2.6), new THREE.MeshStandardMaterial({ color: 0xe7d3a8, roughness: 0.95, side: THREE.DoubleSide })); tail.material.userData.own = true; tail.position.set(0, -r * 0.7, -r * 1.12); tail.rotation.x = 0.18; g.add(tail);
      return g; } },
    { bone: 'back', mk: (r) => {
      const g = new THREE.Group(), can = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.75, r * 0.75, r * 0.5, 18), M(0x57534e, { metalness: 0.5, roughness: 0.4 })); can.rotation.x = Math.PI / 2; can.position.set(r * 0.7, -r * 0.6, -r * 1.6); g.add(can);
      const strap = new THREE.Mesh(new THREE.BoxGeometry(r * 0.22, r * 3.6, r * 0.06), M(0x78350f)); strap.rotation.z = 0.75; strap.position.set(0, r * 0.2, -r * 1.42); g.add(strap);
      return g; } },
  ],
  fire: [
    { bone: 'head', mk: (r) => {
      const g = new THREE.Group(), gold = M(0xd4a017, { metalness: 0.95, roughness: 0.15, emissive: 0x4a2a00, emissiveIntensity: 0.4 }), silver = M(0xcbd5e1, { metalness: 0.85, roughness: 0.3 });
      const visor = new THREE.Mesh(new THREE.SphereGeometry(r * 1.16, 20, 12, -Math.PI * 0.42, Math.PI * 0.84, Math.PI * 0.3, Math.PI * 0.32), gold); visor.position.y = r * 0.1; g.add(visor);
      const hood = new THREE.Mesh(new THREE.SphereGeometry(r * 1.2, 18, 12, Math.PI * 0.58, Math.PI * 1.84, 0, Math.PI * 0.62), silver); hood.position.y = r * 0.08; g.add(hood);
      return g; } },
    { bone: 'back', mk: (r) => {
      const g = new THREE.Group(), tk = M(0xea580c, { metalness: 0.5, roughness: 0.35 });
      for (const s of [-1, 1]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.55, r * 0.55, r * 3.0, 14), tk); t.position.set(s * r * 0.62, -r * 0.1, -r * 1.75); g.add(t);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(r * 0.55, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), tk); cap.position.set(s * r * 0.62, r * 1.4, -r * 1.75); g.add(cap); }
      return g; } },
  ],
};

const _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();
function hide(list) { list.forEach((o) => (o.visible = false)); }

/* النينجا المرسوم: h.head مركزه بنص الراس (نصف قطر ≈ ٠٫١٦)، والظهر على h.spine (الصدر فوق بـ ٠٫٢٦) */
export function dressDrawn(h) {
  if (!h || !h.head || h.outfitGear) return; h.outfitGear = {};
  for (const [k, parts] of Object.entries(GEAR)) {
    h.outfitGear[k] = parts.map((p) => {
      const o = p.mk(0.145);
      if (p.bone === 'head') { o.position.y = 0.02; h.head.add(o); } else { o.position.set(0, 0.28, 0.02); h.spine.add(o); }
      o.traverse((m) => { if (m.isMesh) m.castShadow = true; }); o.visible = false; return o;
    });
  }
}

/* البطل ثلاثي الأبعاد: نركّب بعد skin.set (عشان مقاس الموديل ما يتأثر بالخوذة) وبوضعية الراحة، بإحداثيات الموديل نفسه */
export function dressModel(model) {
  if (!model || model.userData.outfitGear) return; const bones = {};
  model.traverse((o) => { if (o.isBone) bones[o.name] = o; });
  const head = bones.Head || bones.head || bones.mixamorigHead, back = bones.spine_03 || bones.spine_02 || bones.mixamorigSpine2 || bones.Spine2;
  if (!head || !back) return;
  model.updateMatrixWorld(true);
  const toModel = (v) => model.worldToLocal(v.clone());
  const hp = toModel(head.getWorldPosition(new THREE.Vector3())), bp = toModel(back.getWorldPosition(new THREE.Vector3()));
  model.matrixWorld.decompose(_p, _q, _s); const ms = _s.x || 1; // متر لكل وحدة موديل = ms
  // طول الراس من «Head» لأعلى نقطة بالموديل تقريباً: نستعمل المسافة بين الرقبة والراس كمقياس (أثبت من الطول الكامل)
  const neck = bones.neck_01 || bones.Neck || bones.mixamorigNeck, nd = neck ? hp.distanceTo(toModel(neck.getWorldPosition(new THREE.Vector3()))) * ms : 0.1;
  const r = THREE.MathUtils.clamp(nd * 1.05, 0.09, 0.15); // نصف قطر الراس بالمتر
  const headC = hp.clone().add(new THREE.Vector3(0, (r * 0.95) / ms, (r * 0.1) / ms)); // مركز الجمجمة فوق عظمة Head
  model.userData.outfitGear = {};
  for (const [k, parts] of Object.entries(GEAR)) {
    model.userData.outfitGear[k] = parts.map((p) => {
      const o = p.mk(r); o.scale.setScalar(1 / ms); o.position.copy(p.bone === 'head' ? headC : bp); model.add(o);
      o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.frustumCulled = false; } });
      (p.bone === 'head' ? head : back).attach(o); o.visible = false; return o;
    });
  }
}

/* البس لبس العالم (أو شيله: kind = null) — للنوعين */
/* أي لبس يغطّي الراس (الخوذة/اللفّة/القلنسوة) — النظارة لحالها ما تغطي */
const COVERS = { miner: 1, desert: 1, fire: 1 };
export function wearOutfit(h, model, kind) {
  /* البطل المرسوم: الشعر المنفوش وإكسسوار الراس (قرون/قلنسوة) يختفون تحت لبس العالم، ويرجعون كما كانوا لما ينشال */
  if (h && h.head && h.outfitGear) {
    const mine = new Set(); Object.values(h.outfitGear).forEach((l) => l.forEach((o) => mine.add(o)));
    for (const o of h.head.children) {
      if (mine.has(o) || !o.isMesh) continue;
      const g = o.geometry && o.geometry.parameters, cap = o.geometry && o.geometry.type === 'SphereGeometry' && g.radius >= 0.15 && o.material === (h.look && h.look.hair);
      const isHair = !cap && ((h.look && o.material === h.look.hair) || (h.charAcc && h.charAcc.includes(o)));
      if (!isHair) continue;
      if (o.userData.ofVis !== undefined) { o.visible = o.userData.ofVis; delete o.userData.ofVis; }
      if (kind && COVERS[kind]) { o.userData.ofVis = o.visible; o.visible = false; }
    }
  }
  for (const set of [h && h.outfitGear, model && model.userData.outfitGear]) {
    if (!set) continue; for (const [k, list] of Object.entries(set)) { if (k === kind) list.forEach((o) => (o.visible = true)); else hide(list); }
  }
}
