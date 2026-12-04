// 🧑‍🤝‍🧑 اختيار الشخصيات (المرحلة ٣٧): ٦ أبطال، لكل واحد شكل وقدرة تختلف — نفس الهيكل والحركات، ولبس وملامح وقدرة غير
import * as THREE from 'three';
// mods: speed سرعة الركض، jump القفز، hp قلوب زيادة، dmg ضرر، noise ضجيج الخطوات، sight كم بسرعة يلاحظك الحارس، regen قلب كل كم ثانية، sanity سرعة نقص الثبات بالجانب الآخر
// 🧍 حركات واقعية (Quaternius Universal Animation Library)
const UA = { idle: 'Idle_Loop', walk: 'Walk_Loop', run: 'Sprint_Loop', jump: 'Jump_Start', fall: 'Jump_Loop', roll: 'Roll', hurt: 'Hit_Chest', spin: 'Melee_Hook', prone: 'Crouch_Idle_Loop', crawl: 'Crouch_Fwd_Loop',
  cheer: 'Yes', interact: 'Interact', climb: 'ClimbUp_1m_RM', swim: 'Swim_Fwd_Loop', aim: 'Pistol_Aim_Neutral', carry: 'Walk_Carry_Loop' };
const SWORD = ['Sword_Regular_A', 'Sword_Regular_B', 'Sword_Regular_C'];
const real = (o) => ({ clips: UA, attacks: SWORD, h: 1.8, ...o });
export const GEAR = [];
const NINJA_COL = { suit: 0x1c2442, suit2: 0x10162a, trim: 0x60a5fa, trimE: 0x1d4ed8, red: 0xdc2626, skin: 0xf2c9a8, hair: 0xf8fafc };
export const CHARS = [
  { id: 'masoub', name: 'المعصوب', em: '🥷', perk: 'نينجا بلبس قتالي وقناع وعصابة حمرا — متوازن بكل شي', real: real({ base: 'head_m', parts: ['ranger_m'], hide: 'Hood', dye: [['Ranger', 0x7080a0], ['Regular_Male|Superhero', 0x1c2438, false]], band: 0xdc2626 }), mods: {} },
  { id: 'layla', name: 'ليلى', em: '🗡️', perk: 'نينجا خفيفة: أسرع شوي وخطواتها أهدأ', real: real({ base: 'head_f', parts: ['ranger_f'], hide: 'Hood', dye: [['Ranger', 0x9a80b0], ['Regular_Female|Superhero', 0x2a1838, false]], band: 0x14b8a6, h: 1.72 }), mods: { speed: 1.06, noise: 0.8 } },
  { id: 'saif', name: 'سيف', em: '🛡️', perk: 'مغامر قوي: قلبين زيادة، بس أثقل', real: real({ base: 'head_m', parts: ['peasant_m', 'hair_beard', 'hair_parted'], dye: [['Hair', 0x3b2a1e]] }), mods: { hp: 2, speed: 0.94, noise: 1.15 } },
  { id: 'zil', name: 'ظِل', em: '🌑', perk: 'الحارس المقنّع: خطواته نص الصوت', real: real({ base: 'head_m', parts: ['ranger_m'] }), mods: { noise: 0.5, speed: 0.96 } },
  { id: 'reem', name: 'ريم', em: '🏹', perk: 'الرحّالة: أسرع ركض وأعلى قفزة، بس قلب أقل', real: real({ base: 'head_f', parts: ['ranger_f', 'hair_long'], hide: 'Hood', dye: [['Hair', 0x5a2e1a]], h: 1.72 }), mods: { speed: 1.15, jump: 1.1, hp: -1 } },
  { id: 'nova', name: 'نوفا', em: '🤖', perk: 'روبوت تمويه: الحراس يلاحظونها أبطأ', real: real({ base: 'mannequin', suit: 0x334155, glow: 0x22d3ee, h: 1.75 }), mods: { sight: 0.75 } },
  { id: 'salma', name: 'سلمى', em: '🌿', perk: 'المعالجة: يرجع لها قلب كل ٣٠ ثانية، وثباتها أقوى بالجانب الآخر', real: real({ base: 'head_f', parts: ['peasant_f', 'hair_buns'], dye: [['Hair', 0x1c1410]], h: 1.72 }), mods: { regen: 30, sanity: 0.55 } },
  { id: 'classic', name: 'المعصوب الكلاسيكي', em: '✨', perk: 'شكل اللعبة الأصلي', col: NINJA_COL, mods: {} },
  { id: 'samurai', name: 'الساموراي', em: '⚔️', perk: 'خوذة بقرون: ضربة أقوى وقلب زيادة', col: { suit: 0x7f1d1d, suit2: 0x2a0d0d, trim: 0xe0b44a, trimE: 0x3a2400, red: 0x111827, skin: 0xe0b08c, hair: 0x111114 }, mods: { hp: 1, dmg: 1, speed: 0.96 }, acc: 'kabuto' },
];
export const charOf = (id) => CHARS.find((c) => c.id === ({ monk: 'salma', mage: 'salma', knight: 'saif', barb: 'saif' }[id] || id)) || CHARS[0];

export function applyChar(h, id) {
  const c = charOf(id), m = h.mats, k = c.col || NINJA_COL;
  const set = { suit: [k.suit, 0, 0], suit2: [k.suit2, 0, 0], trim: [k.trim, k.trimE, 0.6], red: [k.red, 0, 0] };
  for (const n in set) { const [col, e, ei] = set[n]; m[n].color.setHex(col); m[n].emissive.setHex(e); m[n].emissiveIntensity = ei;
    if (h.spyOrig && h.spyOrig[n]) Object.assign(h.spyOrig[n], { c: col, e, ei }); } // لما تطلع من بدلة التجسس ترجع ألوان الشخصية
  if (h.look) { h.look.skin.color.setHex(k.skin); h.look.hair.color.setHex(k.hair); }
  // شعر المعصوب الأبيض المنفوش يبان بس له وللساموراي (مربوط فوق الخوذة يختفي)
  if (h.charAcc) { h.charAcc.forEach((o) => { o.removeFromParent(); o.traverse((x) => { x.geometry && x.geometry.dispose(); }); }); }
  h.charAcc = []; const put = (p, mesh, x, y, z) => { mesh.position.set(x, y, z); mesh.castShadow = true; p.add(mesh); h.charAcc.push(mesh); return mesh; };
  const M = (col, r = 0.6, mt = 0, e = 0, ei = 0) => new THREE.MeshStandardMaterial({ color: col, roughness: r, metalness: mt, emissive: e, emissiveIntensity: ei });
  if (c.acc === 'hood') { // قلنسوة تغطي الراس + لثام
    const hood = put(h.head, new THREE.Mesh(new THREE.SphereGeometry(0.19, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), M(0x0d0e12, 0.85)), 0, 0.01, -0.02); hood.scale.set(1, 1.08, 1.1);
    const tail = put(h.head, new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.25, 10), M(0x0d0e12, 0.85)), 0, 0.06, -0.19); tail.rotation.x = -2.1;
    put(h.head, new THREE.Mesh(new THREE.CylinderGeometry(0.152, 0.14, 0.09, 18, 1, true, -1.3, 2.6), M(0x0d0e12, 0.9)), 0, -0.07, 0).material.side = THREE.DoubleSide;
  }
  if (c.acc === 'pony') { // ذيل حصان + عصابة خضراء + جعبة سهام
    const hair = h.look ? h.look.hair : M(k.hair);
    put(h.head, new THREE.Mesh(new THREE.SphereGeometry(0.165, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), hair), 0, 0.012, -0.012);
    const pony = put(h.head, new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.26, 4, 8), hair), 0, -0.02, -0.2); pony.rotation.x = 0.45;
    put(h.head, new THREE.Mesh(new THREE.TorusGeometry(0.158, 0.012, 6, 30), M(0x15803d, 0.5)), 0, 0.05, 0).rotation.x = Math.PI / 2;
    const q = put(h.spine, new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.45, 10), M(0x7c4a1e, 0.7)), -0.08, 0.3, -0.2); q.rotation.z = -0.5;
    for (let i = 0; i < 3; i++) put(q, new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.07, 6), M(0xfbbf24, 0.5)), (i - 1) * 0.025, 0.27, 0);
  }
  if (c.acc === 'kabuto') { // خوذة ساموراي بقرون ذهبية + واقي رقبة
    const gold = M(0xe0b44a, 0.3, 0.85, 0x3a2400, 0.4), lac = M(0x1f1f24, 0.35, 0.4);
    put(h.head, new THREE.Mesh(new THREE.SphereGeometry(0.175, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), lac), 0, 0.025, -0.005);
    put(h.head, new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.26, 0.1, 18, 1, true), lac), 0, -0.03, -0.03).material.side = THREE.DoubleSide;
    for (const s of [-1, 1]) { const horn = put(h.head, new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.24, 6), gold), s * 0.08, 0.2, 0.1); horn.rotation.z = -s * 0.55; horn.rotation.x = -0.2; }
    put(h.head, new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), gold), 0, 0.13, 0.15);
  }
  if (c.acc === 'visor') { // نظارة مضيئة + خطوط نيون على الكتوف
    const glow = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
    const v = put(h.head, new THREE.Mesh(new THREE.CylinderGeometry(0.157, 0.157, 0.05, 24, 1, true, -1.1, 2.2), glow), 0, 0.02, 0); v.material.side = THREE.DoubleSide;
    for (const sh of [h.shL, h.shR]) put(sh, new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.01, 6, 18), glow), 0, -0.08, 0).rotation.x = Math.PI / 2;
    put(h.spine, new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.22, 0.07), M(0x334155, 0.3, 0.7)), 0, 0.27, -0.17);
    put(h.spine, new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.01), glow), 0, 0.3, -0.21);
  }
  if (c.acc === 'beads') { // راس محلوق + سبحة كبيرة + رداء مايل
    const bead = M(0x5b3a22, 0.45);
    for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; put(h.chest, new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), bead), Math.cos(a) * 0.15, -0.02 + Math.sin(a) * 0.05 * (a > Math.PI ? 2.6 : 0.4), Math.sin(a) * 0.12 + 0.01); }
    const robe = put(h.spine, new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 0.85, 16, 1, true), M(k.suit, 0.85)), 0, -0.08, 0); robe.material.side = THREE.DoubleSide;
    const sash = put(h.spine, new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.55, 0.36), M(0xfde68a, 0.7)), 0, 0.22, 0); sash.rotation.z = -0.6;
  }
  // الشعر الأصلي (المنفوش) يختفي تحت القلنسوة/الخوذة، ويرجع للبقية
  const hideHair = c.acc === 'hood' || c.acc === 'kabuto' || c.acc === 'beads';
  h.head.children.forEach((o) => { if (o.isMesh && h.look && o.material === h.look.hair && !h.charAcc.includes(o)) o.visible = !hideHair; });
  h.charId = c.id; return c;
}
