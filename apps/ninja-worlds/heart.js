// 🌌 عالم «قلب المدار» (w22) — النهاية الكبيرة (W-06).
// القصة: البلّورة اللي بنص «ساحة البوابات» آخر قطعة ثابتة من القلب. لما يرجّع البطل الشظايا الكبيرة الأربع
// (عرش التنانين، مدينة الساعات، سوق الأحلام المقلوب، غابة الظلال المضيئة) تنفتح البلّورة على «قلب المدار»:
// القلب المكسور طاير بفراغ نجوم، وحوله قطع من كل العوالم. «الغائب» واقف بنصه ويبعّد القطع عن بعض بـ«موجات البعد».
// البطل «حامل الوصل» يتعلّم آخر قدرة: «اوصل» 🔗 (wasl.js) — خيوط نور بين المراسي تصير جسور.
// ٣ مناطق: «حافة المدار» (تتعلّم) ← «مدار الذكريات» (القلب ينبض «نبضة بعد» تقطع الخيوط، وقطعة الساعات تتحرك)
// ← «قلب المدار» (حلقة ٦ قطع حول «الغائب»، وتركّب الشظايا الأربع بقواعدها).
// النهاية ما هي قتال: لما ترجع الشظايا، القلب يتسكّر، وتمدّ يدك لـ«الغائب» فيصير نور.
// ⚠️ هوية «الغائب» ما تنكتب هنا (الريبو عام). الكشف الكامل بعدين.
// 🎵 لوحة الصوت: لحن ملحمي هادي (ري كبير، بدون طبول) · الخيط: نغمة طالعة ولمعة · النبضة: همهمة واطية تكبر · القطع: صوت زجاج رقيق.
import * as THREE from 'three';
import { mat, glowTex } from './fx.js';
import { makeWasl } from './wasl.js';
const V = THREE.Vector3;
const own = (m) => { m.userData.own = true; return m; };
let seed = 2222;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const sm = (k) => k * k * (3 - 2 * k);

/* توهّج جماعي يواجه الكاميرا، ويصغر لما الكاميرا تقرب منه */
function glowMat() {
  const m = own(new THREE.MeshBasicMaterial({ map: glowTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', 'float cS=length(instanceMatrix[0].xyz);vec4 mvPosition=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);float nF=smoothstep(0.5,2.4,-mvPosition.z);mvPosition.xy+=position.xy*cS*nF;gl_Position=projectionMatrix*mvPosition;'); };
  m.customProgramCacheKey = () => 'heartBB';
  return m;
}

/* الأرقام (ثواني ومتر) */
export const HEART = { gearAmp: 2.2, pulseP: 11, pulseWarn: 1.6, ghostP: [9.5, 8.8, 8.1, 7.4], ghostWarn: 1.5, waveSpeed: 12, assistAdd: 3, assistWarn: 0.5, assistSpeed: 9, challenge: 22 };

export function w22(K, L, S) {
  const cfg = {
    id: 'w22', name: 'قلب المدار', sub: 'اوصل العوالم من جديد 🔗', music: 'w22', killY: -30, motes: 0xfde68a, shardTotal: 60, batch: true, batchCell: 60, clouds: 0.1, stars: true,
    sky: { elev: 3, azim: 200, turb: 2, ray: 1.6, mie: 0.004, mieG: 0.85 }, exposure: 0.56, env: 0.5,
    fog: [0x2a2150, 0.0036], sun: [0xffe7c2, 2.4], hemi: [0xc4b5fd, 0x3b2f6b, 1.25],
    spawn: { pos: new V(0, 0, -4), yaw: 0 },
  };
  const P = () => L.player, snd = () => L.snd, LITE = !!S._lite;
  const G = { fin: 0, finT: 0, sockets: 0, falls: 0, fallFlag: false, assist: false, hints: {}, refT: 0, pulseT: 6, pulseArmed: false, ghostT: 6, stagger: 0, waveR: 0, pulseFx: 0, ghostK: 0, phase: 'idle', metGhost: false, end: 0, endT: 0 };
  L.w22 = G;

  /* ---------- المواد ---------- */
  const M = {
    marble: mat('marble'), lib: mat('marble', { color: 0xf3e3b5 }), grass: mat('earth', { color: 0x9bd18b }), sand: mat('sand'), coral: mat('cave', { color: 0xf3a6bd }),
    brass: mat('gold'), dream: mat('marble', { color: 0xd9c2ff }), forest: mat('earth', { color: 0xa8c4e4 }), basalt: mat('rock', { color: 0x4a4157 }), ring: mat('marble', { color: 0xfff3dc }), dais: mat('marble', { color: 0x9d8ac9 }), wood: mat('wood'),
  };
  const add = (geo, m, x, y, z, { rx = 0, ry = 0, rz = 0, shadow = true, parent = null } = {}) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = shadow; if (parent) parent.add(o); else L.add(o); return o; };
  const frag = (x, z, w, d, m, o = {}) => K.plat({ x, y: 0, z, w, d, h: 1.4, m, tile: 3, rock: true, rockDepth: o.rd || Math.min(8, Math.max(3, Math.min(w, d) * 0.6)), move: o.move || null });
  const solid = (x, y, z, w, d, h) => { K.plat({ x, y: y + h, z, w, d, h, rock: false, hidden: true }).active = true; };
  const cp = (x, y, z, yaw = 0) => K.checkpoint(x, y, z, yaw);
  const SH = [], GLOWS = [];
  const shard = (x, y, z) => SH.push([x, y, z]);
  const glow = (x, y, z, s, col = 0xfde68a) => { const g = { p: new V(x, y, z), s, c: new THREE.Color(col) }; GLOWS.push(g); return g; };
  const A = [];
  const anchor = (id, x, z, to = [], box = null) => { const a = { id, p: new V(x, box ? box.max.y : 0, z), to, box }; A.push(a); return a; };

  /* ================= أ) حافة المدار (z −7 … 61) ================= */
  frag(0, 0, 14, 14, M.marble, { rd: 9 });
  cp(0, 0, -4, 0).on = true;
  K.crystal({ x: -5, y: 0, z: -5, color: 0x7dd3fc, s: 0.9 }); K.crystal({ x: 5, y: 0, z: -5, color: 0xfacc15, s: 0.8 });
  shard(-4, 1.1, -2); shard(4, 1.1, -2); shard(-4, 1.1, 3); shard(4, 1.1, 3);
  anchor('a0', 0, 6.2, ['a1']);
  shard(0, 1.1, 10); shard(0, 1.1, 13.5);
  /* قطعة «المكتبة البلورية» */
  frag(0, 22.5, 12, 12, M.lib, { rd: 8 });
  cp(0, 0, 19.5, 0);
  K.arch({ x: 0, y: 0, z: 23, w: 5, h: 4, m: 'marble' });
  [-1, 1].forEach((j) => { add(new THREE.BoxGeometry(0.7, 2.4, 3.4), M.wood, j * 5, 1.2, 21); solid(j * 5, 0, 21, 0.7, 3.4, 2.4); K.crystal({ x: j * 4.6, y: 0, z: 26.6, color: 0x93c5fd, s: 0.7 }); });
  anchor('a1', 0, 17.3); anchor('a1x', 4.8, 27.7, ['a2']);
  shard(-3, 1.1, 19); shard(3, 1.1, 19); shard(-3, 1.1, 26.5); shard(0, 1.1, 25.5);
  shard(9.8, 1.1, 30.3);
  /* قطعة «الجزر السماوية» */
  frag(19, 37, 10, 10, M.grass, { rd: 6 });
  cp(18, 0, 35, 0);
  K.tree({ x: 22, y: 0, z: 34, s: 0.9, color: 0xf9a8d4 }); K.tree({ x: 16, y: 0, z: 40, s: 0.8, color: 0xc4b5fd });
  anchor('a2', 14.8, 32.9); anchor('a2x', 19, 41.2, ['a3']); anchor('a2s', 23.2, 37, ['as1']);
  shard(17, 1.1, 35.5); shard(21.5, 1.1, 39.6); shard(15.3, 1.1, 38.2);
  /* سر: جزيرة صغيرة يمين */
  frag(35, 37, 5, 5, M.grass, { rd: 3 });
  anchor('as1', 32.9, 37);
  shard(35, 1.1, 36); shard(35, 1.1, 38.2); shard(28, 1.1, 37);
  shard(19, 1.1, 46.5);
  /* قطعة «الطعوس» */
  frag(19, 56, 12, 10, M.sand, { rd: 6 });
  cp(19, 0, 53.5, 0);
  for (let i = 0; i < 4; i++) { const d = add(new THREE.SphereGeometry(1.6 + rnd(), 14, 8, 0, TAU, 0, Math.PI / 2), M.sand, 14.5 + rnd() * 9, 0, 54 + rnd() * 5); d.scale.y = 0.35; }
  anchor('a3', 19, 51.8); anchor('a3x', 19, 60.2, ['a4']);
  shard(15, 1.1, 57.5); shard(23, 1.1, 57.5);

  /* ================= ب) مدار الذكريات (z 61 … 152): القلب ينبض ================= */
  shard(19, 1.1, 65.5);
  /* قطعة «الأعماق» */
  frag(19, 75, 12, 10, M.coral, { rd: 6 });
  cp(19, 0, 72.5, 0);
  const coralM = own(new THREE.MeshStandardMaterial({ color: 0xfb7185, emissive: 0xbe123c, emissiveIntensity: 0.35, roughness: 0.7 }));
  for (let i = 0; i < 7; i++) { const x = 14 + rnd() * 10, z = 71 + rnd() * 8; if (Math.abs(x - 19) < 1.6) continue; const h = 0.8 + rnd() * 1.4; add(new THREE.CylinderGeometry(0.08, 0.14, h, 6), coralM, x, h / 2, z); add(new THREE.SphereGeometry(0.22, 8, 6), coralM, x, h, z); glow(x, h, z, 0.9, 0xfda4af); }
  anchor('a4', 19, 70.8); anchor('a4x', 19, 79.2, ['a5']);
  shard(15, 1.1, 73); shard(23, 1.1, 73); shard(15, 1.1, 78); shard(23, 1.1, 78);
  shard(19, 1.1, 84.5);
  /* قطعة «الساعات»: تطلع وتنزل مثل رقّاص الساعة (١٠ ثواني)، والخيط يميل معها مثل المرجيحة */
  const F5 = frag(19, 93, 8, 8, M.brass, { rd: 4, move: { axis: 'y', amp: HEART.gearAmp, speed: TAU / 10, phase: 0 } });
  const gearM = own(new THREE.MeshStandardMaterial({ color: 0xd4a72c, metalness: 0.8, roughness: 0.3 }));
  const gear = new THREE.Group(); gear.position.set(3.4, 2.2, 0); F5.mesh.add(gear);
  { const rim = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.18, 8, 28), gearM); rim.rotation.y = Math.PI / 2; gear.add(rim);
    for (let i = 0; i < 12; i++) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.4, 0.3), gearM), a = (i / 12) * TAU; t.position.set(0, Math.sin(a) * 1.72, Math.cos(a) * 1.72); t.rotation.x = -a; gear.add(t); }
    const hub2 = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.3, 12), gearM); hub2.rotation.z = Math.PI / 2; gear.add(hub2); }
  /* البلاطة نفسها تشتغل كـ mesh: نحسب المراسي من مركزها */
  anchor('a5', 19, 89.7, [], F5); anchor('a5x', 19, 96.3, ['a6'], F5);
  A.find((a) => a.id === 'a4x').to.push('a5');
  shard(19, 1.1, 101.5);
  /* قطعة «الأحلام» */
  frag(19, 111, 12, 10, M.dream, { rd: 6 });
  cp(19, 0, 108.5, 0);
  const poleM = own(new THREE.MeshStandardMaterial({ color: 0x6b4f3a, roughness: 0.8 }));
  [[14, 107.5], [24, 107.5], [14, 114.5], [24, 114.5]].forEach(([x, z], i) => { add(new THREE.CylinderGeometry(0.06, 0.08, 2.6, 6), poleM, x, 1.3, z); glow(x, 2.75, z, 1.3, [0xfda4af, 0xfde68a, 0xc4b5fd, 0x93c5fd][i]); });
  add(new THREE.BoxGeometry(2.4, 1.1, 1.2), M.wood, 24, 0.55, 111); solid(24, 0, 111, 2.4, 1.2, 1.1);
  anchor('a6', 19, 106.8); anchor('a6x', 19, 115.2, ['a7']);
  shard(15, 1.1, 108.5); shard(23, 1.1, 108.5); shard(19, 1.1, 111); shard(15, 1.1, 114); shard(23, 1.1, 113.6);
  shard(19, 1.1, 120);
  /* قطعة «الغابة المضيئة» */
  frag(19, 130, 12, 10, M.forest, { rd: 6 });
  cp(19, 0, 127.5, 0);
  const stemM = own(new THREE.MeshStandardMaterial({ color: 0xe8f0ff, emissive: 0x1e3a5f, emissiveIntensity: 0.35, roughness: 0.8 }));
  const capM = own(new THREE.MeshStandardMaterial({ color: 0x5b21b6, emissive: 0x7c3aed, emissiveIntensity: 0.5, roughness: 0.5 }));
  [[14.5, 131, 1.0], [24, 128, 0.8], [23.5, 133.5, 0.6], [14, 134, 0.5]].forEach(([x, z, s]) => { add(new THREE.CylinderGeometry(0.1 * s + 0.05, 0.16 * s + 0.06, 2 * s, 8), stemM, x, s, z); const c = add(new THREE.SphereGeometry(0.9 * s, 14, 8, 0, TAU, 0, Math.PI / 2), capM, x, 2 * s, z); c.scale.y = 0.55; glow(x, 2 * s - 0.2, z, 1.6 * s, 0x67e8f9); });
  anchor('a7', 19, 125.8); anchor('a7x', 19, 134.2, ['a8']);
  shard(15, 1.1, 127.5); shard(23, 1.1, 127.5); shard(19, 1.1, 130); shard(16, 1.1, 133); shard(22, 1.1, 133.6);
  shard(19, 1.1, 139.5);
  /* قطعة «عرش التنانين» */
  frag(19, 148, 10, 8, M.basalt, { rd: 6 });
  cp(19, 0, 146, 0);
  K.crystal({ x: 15.5, y: 0, z: 150, color: 0xff7a2a, s: 0.8 }); K.crystal({ x: 22.5, y: 0, z: 146, color: 0xffb020, s: 0.7 });
  anchor('a8', 19, 144.8); anchor('a8x', 19, 151.2, ['r0e']);
  shard(19, 1.1, 148);

  /* ================= ج) قلب المدار: حلقة ٦ قطع حول «الغائب» ================= */
  const C = new V(19, 0, 182.5), RR = 18;
  const RING = [0, 1, 2, 3, 4, 5].map((i) => { const th = (i / 6) * TAU; return new V(C.x + Math.sin(th) * RR, 0, C.z - Math.cos(th) * RR); });
  const SOCK = { 1: { id: 'w18', nm: 'عرش التنانين', col: 0xff7a2a, ico: '🐉' }, 2: { id: 'w19', nm: 'مدينة الساعات', col: 0xf5c46b, ico: '🕰️' }, 4: { id: 'w20', nm: 'سوق الأحلام المقلوب', col: 0xc084fc, ico: '🙃' }, 5: { id: 'w21', nm: 'غابة الظلال المضيئة', col: 0x67e8f9, ico: '🌙' } };
  const toward = (a, b, d) => { const v = b.clone().sub(a); v.y = 0; v.setLength(d); return a.clone().add(v); };
  RING.forEach((c, i) => {
    frag(c.x, c.z, 7, 7, M.ring, { rd: 5 });
    cp(c.x, 0, c.z, 0);
    const nx = RING[(i + 1) % 6], pr = RING[(i + 5) % 6];
    const an = toward(c, nx, 3), ap = toward(c, pr, 3);
    anchor('r' + i + 'n', an.x, an.z, ['r' + ((i + 1) % 6) + 'p']); anchor('r' + i + 'p', ap.x, ap.z);
    const mid = toward(an, toward(nx, c, 3), an.distanceTo(toward(nx, c, 3)) / 2); shard(mid.x, 1.1, mid.z);
  });
  anchor('r0e', 19, RING[0].z - 3);
  shard(19, 1.1, 156.5); shard(19, 1.1, 164.5); shard(16.6, 1.1, 166.6); shard(21.4, 1.1, 166.6);
  [1, 2, 3, 4, 5].forEach((i) => { const c = RING[i], o = toward(c, C, -2.2); shard(o.x - 1.2, 1.1, o.z); shard(o.x + 1.2, 1.1, o.z); });
  /* القواعد الأربع للشظايا الكبيرة */
  const pedM = own(new THREE.MeshStandardMaterial({ color: 0xfff3dc, roughness: 0.4, metalness: 0.2 }));
  const SK = [];
  Object.entries(SOCK).forEach(([i, s]) => {
    const c = RING[+i], o = toward(c, C, 1.2);
    add(new THREE.CylinderGeometry(0.55, 0.75, 1.0, 12), pedM, o.x, 0.5, o.z); solid(o.x, 0, o.z, 1.2, 1.2, 1.0);
    const gm = own(new THREE.MeshStandardMaterial({ color: s.col, emissive: s.col, emissiveIntensity: 1.4, roughness: 0.2, flatShading: true }));
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), gm); gem.position.set(o.x, 1.6, o.z); gem.scale.y = 1.6; gem.visible = false; gem.userData.dyn = true; gem.userData.nobatch = true; L.add(gem);
    const halo = glow(o.x, 1.6, o.z, 0.001, s.col);
    const out = toward(c, C, -2.4); K.crystal({ x: out.x, y: 0, z: out.z, color: s.col, s: 0.75 });
    const sk = { ...s, i: +i, pos: new V(o.x, 0, o.z), gem, halo, done: false, beam: null };
    sk.use = K.usable({ pos: new V(o.x, 0, o.z), r: 2.2, label: `ركّب شظية «${s.nm}» ${s.ico}`, use: () => placeSocket(sk) });
    SK.push(sk);
  });
  /* منصّة «الغائب» بالنص */
  frag(C.x, C.z, 7, 7, M.dais, { rd: 6 });
  const exit = K.portal({ x: C.x, y: 0, z: C.z + 2.6, rot: Math.PI, to: 'hub', label: 'البوابة بين العوالم', color: 0xfde68a, active: false });
  L.exitPortal = exit; const exitG = exit.label.parent; if (exitG) exitG.visible = false;
  const endUse = K.usable({ pos: new V(C.x, 0, C.z - 1.8), r: 2.2, label: 'مدّ يدك 🤝', use: () => startEnd() }); endUse.off = true;

  /* ---------- القلب المكسور (المَعلم: يبان من أول خطوة) ---------- */
  const HC = new V(C.x, 19, C.z);
  const coreM = own(new THREE.MeshBasicMaterial({ color: 0xc8b4ff }));
  const core = add(new THREE.SphereGeometry(4.4, 28, 20), coreM, HC.x, HC.y, HC.z, { shadow: false }); 
  const shellG = new THREE.IcosahedronGeometry(6, 2).toNonIndexed(), SP = shellG.attributes.position, base = SP.array.slice(), FACE = [];
  for (let f = 0; f < SP.count / 3; f++) { const c3 = new V(); for (let k = 0; k < 3; k++) c3.add(new V(base[(f * 3 + k) * 3], base[(f * 3 + k) * 3 + 1], base[(f * 3 + k) * 3 + 2])); const n = c3.normalize(), r1 = rnd(); n.x += (rnd() - 0.5) * 0.5; n.y += (rnd() - 0.5) * 0.5; n.z += (rnd() - 0.5) * 0.5; FACE.push({ n: n.normalize(), o: 0.25 + r1 * r1 * 2.2 }); }
  const shellM = own(new THREE.MeshStandardMaterial({ color: 0x3b2a6e, emissive: 0x6d28d9, emissiveIntensity: 0.35, roughness: 0.3, metalness: 0.2, flatShading: true, side: THREE.DoubleSide }));
  const shell = new THREE.Mesh(shellG, shellM); shell.position.copy(HC); shell.rotation.set(0.62, 0.3, 0.41); shell.userData.dyn = true; shell.userData.nobatch = true; L.add(shell);
  let shellK = -1;
  const setShell = (open) => {
    if (Math.abs(open - shellK) < 0.002) return; shellK = open; const a = SP.array;
    for (let f = 0; f < FACE.length; f++) { const F = FACE[f], d = open * F.o * 2.2; for (let k = 0; k < 3; k++) { const j = (f * 3 + k) * 3; a[j] = base[j] + F.n.x * d; a[j + 1] = base[j + 1] + F.n.y * d; a[j + 2] = base[j + 2] + F.n.z * d; } }
    SP.needsUpdate = true; shellG.computeBoundingSphere();
  };
  setShell(1);
  const heartGlow = glow(HC.x, HC.y, HC.z, 36, 0x8b5cf6);
  const pulseRingM = own(new THREE.MeshBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  const pulseRing = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 96), pulseRingM); pulseRing.position.copy(HC); pulseRing.userData.dyn = true; pulseRing.userData.nobatch = true; pulseRing.frustumCulled = false; L.add(pulseRing);

  /* ---------- «الغائب»: عباءة طويلة وقبعة، وما فيه وجه (بس نور خافت) ---------- */
  const ghost = new THREE.Group(); ghost.position.set(C.x, 0.4, C.z); ghost.userData.dyn = true; ghost.userData.nobatch = true; L.add(ghost);
  const robeM = own(new THREE.MeshStandardMaterial({ color: 0x221a44, roughness: 0.85, emissive: 0x2e1065, emissiveIntensity: 0.4, side: THREE.DoubleSide, transparent: true, opacity: 1 }));
  { const prof = []; for (let i = 0; i <= 14; i++) { const t = i / 14; prof.push(new THREE.Vector2(0.42 + 1.35 * Math.pow(1 - t, 1.6) + Math.sin(t * 11) * 0.025, t * 3.6)); }
    const robe = new THREE.Mesh(new THREE.LatheGeometry(prof, 22), robeM); robe.castShadow = true; ghost.add(robe); }
  const hood = new THREE.Mesh(new THREE.SphereGeometry(0.66, 18, 12, Math.PI * 0.16, Math.PI * 1.68, 0, Math.PI * 0.64), robeM); hood.position.y = 4.0; hood.scale.set(1, 1.3, 1.08); hood.rotation.y = Math.PI / 2; hood.castShadow = true; ghost.add(hood);
  const faceM = own(new THREE.MeshBasicMaterial({ color: 0x07050f, transparent: true, opacity: 1 }));
  const face = new THREE.Mesh(new THREE.SphereGeometry(0.52, 14, 10), faceM); face.position.set(0, 3.9, 0.04); ghost.add(face);
  const star = new THREE.Sprite(own(new THREE.SpriteMaterial({ map: glowTex(), color: 0xddd6fe, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.7 }))); star.scale.setScalar(0.55); star.position.set(0, 3.95, 0.5); ghost.add(star);
  const handM = own(new THREE.MeshBasicMaterial({ color: 0xc4b5fd, transparent: true, opacity: 1 }));
  const ARMS = [-1, 1].map((j) => {
    const pv = new THREE.Group(); pv.position.set(j * 0.6, 3.4, 0.05); ghost.add(pv);
    const sl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.32, 1.9, 10, 1, true).translate(0, -0.95, 0), robeM); sl.castShadow = true; pv.add(sl);
    const hd = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), handM); hd.position.y = -1.95; pv.add(hd);
    return { pv, j, hd };
  });
  const aura = new THREE.Sprite(own(new THREE.SpriteMaterial({ map: glowTex(), color: 0x7c3aed, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.35 }))); aura.scale.setScalar(7.5); aura.position.y = 2.4; ghost.add(aura);
  const waveM = own(new THREE.MeshBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  const wave = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 128).rotateX(-Math.PI / 2), waveM); wave.position.set(C.x, 0.35, C.z); wave.userData.dyn = true; wave.userData.nobatch = true; wave.frustumCulled = false; wave.visible = false; L.add(wave);

  /* ================= المنظر البعيد ================= */
  K.stars(LITE ? 800 : 1800);
  K.clouds({ y: -26, n: LITE ? 22 : 40, color: 0x8b7fd6, opacity: 0.45, spread: 460 });
  K.floaters({ n: LITE ? 8 : 16, center: new V(C.x, 0, 90), r: 170, color: 0x6d5a9e });

  /* ================= بناء النسخ الجماعية ================= */
  const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), pv = new V(), sv = new V(), YA = new V(0, 1, 0);
  const shM = own(new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0xffb020, emissiveIntensity: 1.2, metalness: 0.6, roughness: 0.2, flatShading: true }));
  const SHL = [];
  SH.forEach(([x, y, z], i) => { const id = 'w22-' + (i + 1); if (L.calm || S.shards.includes(id)) return; const g = new THREE.Object3D(); g.position.set(x, y, z); const s = { id, g, pos: new V(x, y, z), taken: false, by: y, ph: rnd() * TAU, gl: { p: new V(x, y, z), s: 1.5, c: new THREE.Color(0xffc94d) } }; GLOWS.push(s.gl); L.shards.push(s); SHL.push(s); });
  const shI = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.24, 0), shM, Math.max(1, SHL.length)); shI.count = SHL.length;
  const glowI = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), glowMat(), Math.max(1, GLOWS.length)); glowI.count = GLOWS.length;
  GLOWS.forEach((g, i) => { glowI.setMatrixAt(i, m4.compose(g.p, qq.identity(), sv.setScalar(g.s))); glowI.setColorAt(i, g.c); });
  glowI.renderOrder = 4;
  for (const im of [shI, glowI]) { im.userData.dyn = true; im.userData.nobatch = true; im.frustumCulled = false; L.add(im); }
  G.counts = { anchors: A.length, glows: GLOWS.length, shards: SH.length };

  /* ================= «اوصل» ================= */
  const WS = makeWasl(L, { anchors: A }); L.wasl = WS;
  WS.onRefuse = (err, msg) => { if (msg && L.t - G.refT > 2.2) { G.refT = L.t; L.say && L.say('🔗 ' + msg); } };
  WS.onLink = (th) => { if (!th.fixed && !G.hints.link) { G.hints.link = true; L.say && L.say('✨ طلع خيط نور! امشِ عليه للقطعة الثانية'); } };
  const zoneOf = (z) => (z < 61 ? 1 : z < 153 ? 2 : 3);
  const thZ = (th) => (th.a.p.z + th.b.p.z) / 2;

  /* ---------- عدّاد النبضة (تحت بالنص) ---------- */
  const hudCss = '#pulseHud{position:fixed;z-index:9;left:50%;bottom:calc(54px + env(safe-area-inset-bottom));transform:translateX(-50%);display:none;align-items:center;gap:8px;padding:5px 12px;border-radius:99px;background:rgba(20,10,36,.55);border:1px solid rgba(196,181,253,.4);color:#f5f3ff;font:700 12px system-ui,sans-serif;pointer-events:none}' +
    '#pulseHud.on{display:flex}#pulseHud i{display:block;width:84px;height:6px;border-radius:9px;background:rgba(255,255,255,.14);overflow:hidden}#pulseHud i u{display:block;height:100%;width:calc(var(--p,0)*100%);background:linear-gradient(90deg,#a78bfa,#f0abfc);border-radius:9px}' +
    '#pulseHud.warn{animation:pulseW .28s infinite alternate;border-color:#f0abfc}@keyframes pulseW{to{box-shadow:0 0 0 4px rgba(240,171,252,.3),0 0 20px rgba(192,132,252,.8)}}' +
    '@media (pointer:coarse){#pulseHud{bottom:auto;top:calc(104px + env(safe-area-inset-top))}}';
  if (!document.getElementById('pulseCss')) { const st = document.createElement('style'); st.id = 'pulseCss'; st.textContent = hudCss; document.head.appendChild(st); }
  const phud = document.createElement('div'); phud.id = 'pulseHud'; phud.innerHTML = '<span>💜</span><span class="t">نبضة البعد</span><i><u></u></i>'; document.body.appendChild(phud);
  const phT = phud.querySelector('.t');
  (L.onDispose = L.onDispose || []).push(() => phud.remove());

  /* ================= منطق العالم ================= */
  const hint = (k, cond, msg) => { if (!G.hints[k] && cond) { G.hints[k] = true; L.say && L.say(msg); } };
  let visAcc = 0;
  const step = (dt) => {
    const p = P(); if (!p) return;
    WS.update(dt);
    const z = p.pos.z, zone = zoneOf(z);
    hint('intro', L.t > 1.6, '🌌 «قلب المدار»… مكسور، وقطع العوالم طايرة حوله. هنا آخر الرحلة');
    if (!G.hints.teach && z > 2 && z < 7.5 && Math.abs(p.pos.x) < 4) { G.hints.teach = true; L.guide && L.guide({ id: 'w22wasl', ico: '🔗', title: 'اوصل', short: '🔗 وقف على الدائرة المضيئة واضغط «اوصل»', lines: ['أنت «حامل الوصل»: هنا تقدر توصل العوالم بخيوط نور', 'وقف على «مرساة نور» (الدائرة المضيئة) واضغط زر «اوصل» — يطلع خيط للمرساة اللي قدّامك', 'الخيط الباهت يوريك وين بيروح، والخيط يصير جسر تمشي عليه', 'إذا رجف الخيط بنفسجي: بينقطع! انزل منه'] }); }
    hint('secret', z > 33 && z < 41 && p.pos.x > 21, '✨ فيه مرساة ثانية هنا… لوين توصل؟');
    if (!G.hints.pulse && z > 62 && zone === 2) { G.hints.pulse = true; L.guide && L.guide({ id: 'w22pulse', ico: '💜', title: 'نبضة البعد', short: '💜 القلب ينبض: قبل النبضة الخيوط ترجف — اعبر بين نبضة ونبضة', lines: ['القلب المكسور ينبض كل شوي «نبضة بعد» تقطع الخيوط', 'قبلها كل الخيوط ترجف بنفسجي، والعدّاد تحت يوريك متى', 'بعد النبضة اوصل من جديد — المراسي ما تخلص'] }); G.pulseT = HEART.pulseP * 0.6; }
    hint('gears', z > 80 && z < 86, '⚙️ قطعة الساعات تطلع وتنزل — والخيط يميل معها');
    /* الطيحات ← المساعدة */
    if (p.pos.y < -6 && !G.fallFlag) { G.fallFlag = true; G.falls++; if (G.falls === 1) L.say && L.say('💫 طحت! رجعت لآخر نقطة — والخيوط اللي سوّيتها باقية'); }
    if (p.onGround) G.fallFlag = false;
    if (!G.assist && G.falls >= 3) { G.assist = true; L.say && L.say('🫶 صارت النبضات أبطأ، والتنبيه قبلها أطول'); }
    const add2 = G.assist ? HEART.assistAdd : 0, warnT = (w) => w + (G.assist ? HEART.assistWarn : 0);
    /* نبضة البعد (المنطقة الثانية) */
    let hudOn = false, hudK = 0, hudWarn = false;
    if (G.fin === 0 && zone === 2 && G.hints.pulse && !L.cine) {
      const period = HEART.pulseP + add2, w = warnT(HEART.pulseWarn);
      G.pulseT -= dt;
      if (G.pulseT <= w && !G.pulseArmed) { G.pulseArmed = true; WS.warnAll(w, (th) => zoneOf(thZ(th)) === 2); const s = snd(); if (s && s.ctx && s.tone) s.tone(150, 110, w, 'triangle', 0.035); }
      if (G.pulseT <= 0) { G.pulseT = period; G.pulseArmed = false; G.pulseFx = 1; L.shake && L.shake(0.08); }
      hudOn = true; hudK = 1 - clamp(G.pulseT / period, 0, 1); hudWarn = !!G.pulseArmed; phT.textContent = 'نبضة البعد';
    }
    /* «الغائب» (المنطقة الثالثة) */
    if (!G.metGhost && z > 145.6 && p.onGround && !WS.onThread && G.fin === 0) meetGhost();
    if (G.fin === 0 && G.metGhost && zone === 3 && !L.cine) {
      const period = HEART.ghostP[Math.min(3, G.sockets)] + add2 + (G.stagger > 0 ? 2 : 0), w = warnT(HEART.ghostWarn), spd = G.assist ? HEART.assistSpeed : HEART.waveSpeed;
      G.ghostT -= dt; if (G.stagger > 0) G.stagger -= dt;
      if (G.ghostT <= w && G.phase === 'idle') { G.phase = 'raise'; WS.warnWave(C, spd, w, (th) => zoneOf(thZ(th)) === 3); const s = snd(); if (s && s.ctx && s.tone) { s.tone(98, 147, w, 'sine', 0.05); s.tone(196, 147, w, 'triangle', 0.02); } }
      if (G.ghostT <= 0 && G.phase === 'raise') { G.phase = 'wave'; G.waveR = 1; G.ghostT = period; const s = snd(); if (s && s.ctx && s.noise) s.noise(0.9, 900, 0.7, 0.05, 'lowpass', 0, 300); }
      hudOn = true; hudK = 1 - clamp(G.ghostT / period, 0, 1); hudWarn = G.phase === 'raise'; phT.textContent = 'موجة «الغائب»';
    }
    phud.classList.toggle('on', hudOn && !L.cine); phud.classList.toggle('warn', !!hudWarn); if (hudOn) phud.style.setProperty('--p', hudK.toFixed(3));
    finStep(dt); endStep(dt);
    if ((visAcc += dt) >= 1 / 60) { visual(visAcc); visAcc = 0; }
  };
  L.anim.push(step);

  /* ---------- أول ما تشوف «الغائب» ---------- */
  function meetGhost() {
    G.metGhost = true; G.ghostT = HEART.ghostP[0] + 1.5; L.cine = true; WS.lock = true; let t = 0;
    L.say && L.say('🌑 «الغائب»… هو اللي يبعّد العوالم عن بعض');
    L.camFn = (dt, camera) => { t += dt; const k = sm(clamp(t / 1.2, 0, 1)); camera.up.set(0, 1, 0); camera.position.set(C.x + 7 * (1 - k) + 2, 5 + 3 * k, C.z - 26 + 8 * k); camera.lookAt(C.x, 3.2, C.z); if (t > 3.2) { L.camFn = null; L.cine = false; WS.lock = false; L.guide && L.guide({ id: 'w22ghost', ico: '🌑', title: '«الغائب»', short: '🌑 لما يرفع يدينه الخيوط ترجف — انزل على قطعة، وركّب الشظايا الأربع', lines: ['«الغائب» يرفع يدينه ويطلق «موجة بعد» تقطع الخيوط', 'لما يرفعهم: كل خيط قريب يرجف بنفسجي — انزل على قطعة', 'ركّب الشظايا الكبيرة الأربع بقواعدها حول القلب: التنين، والساعات، والأحلام، والغابة'] }); } return true; };
  }

  /* ---------- تركيب شظية كبيرة ---------- */
  function placeSocket(sk) {
    if (sk.done || G.fin) return;
    sk.done = true; sk.use.off = true; G.sockets++; sk.gem.visible = true; sk.halo.s = 2.4; G.stagger = 1;
    if (G.phase === 'raise') { G.phase = 'idle'; G.ghostT = HEART.ghostP[Math.min(3, G.sockets)]; for (const th of WS.live()) th.warn = 0; }
    const top = sk.pos.clone().setY(1.6), d = HC.clone().sub(top), len = d.length();
    const bm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, len, 6, 1, true), own(new THREE.MeshBasicMaterial({ color: sk.col, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false })));
    bm.position.copy(top).addScaledVector(d, 0.5); bm.quaternion.setFromUnitVectors(YA, d.clone().normalize()); bm.userData.dyn = true; bm.userData.nobatch = true; L.add(bm); sk.beam = bm;
    glowI.setColorAt(GLOWS.indexOf(sk.halo), sk.halo.c); glowI.instanceColor.needsUpdate = true;
    L.emit && L.emit(top.clone(), { color: sk.col, count: 40, speed: 4, life: 1.2, size: 0.25 });
    const s = snd(); if (s && s.ctx) { [0, 0.12, 0.24].forEach((dl, i) => s.tone([523, 659, 784][i] * (1 + G.sockets * 0.06), 0, 0.6, 'sine', 0.05, dl)); }
    L.say && L.say(`✨ ${G.sockets}/4 — رجعت شظية «${sk.nm}» ${sk.ico} لمكانها، والقلب يتسكّر شوي`);
    if (G.sockets >= 4) setTimeout(() => startFin(), 900);
  }

  /* ---------- النهاية ١: القلب يرجع ---------- */
  const orbit = { a: 0 };
  let ringTo = null;
  function startFin() {
    if (G.fin) return;
    G.fin = 1; G.finT = 0; L.cine = true; WS.lock = true; orbit.a = -0.4; G.phase = 'idle'; for (const th of WS.live()) th.warn = 0;
    L.camFn = (dt, camera) => { orbit.a += dt * 0.22; const r = 30, h = 12; camera.up.set(0, 1, 0); camera.position.set(HC.x + Math.sin(orbit.a) * r, h, HC.z - Math.cos(orbit.a) * r); camera.lookAt(HC.x, 9, HC.z); return true; };
  }
  const cA = new THREE.Color(0xc8b4ff), cB = new THREE.Color(0xfff7d6), eA = new THREE.Color(0x6d28d9), eB = new THREE.Color(0xf59e0b);
  function finStep(dt) {
    if (G.fin !== 1) return;
    G.finT += dt; const t = G.finT, p = P(); if (p) p.vel.set(0, p.vel.y, 0);
    const k = sm(clamp(t / 2.6, 0, 1));
    coreM.color.lerpColors(cA, cB, k); shellM.emissive.lerpColors(eA, eB, k); shellM.emissiveIntensity = 0.35 + 0.7 * k; heartGlow.c.lerpColors(new THREE.Color(0x8b5cf6), new THREE.Color(0xfde68a), k);
    glowI.setColorAt(GLOWS.indexOf(heartGlow), heartGlow.c); glowI.instanceColor.needsUpdate = true;
    if (t > 2.7 && !G.finRing) {
      G.finRing = true; L.shake && L.shake(0.18); L.emit && L.emit(HC.clone(), { color: 0xfde68a, count: 120, speed: 10, life: 1.8, size: 0.45 });
      const s = snd(); if (s && s.ctx) { s.sting && s.sting('win', 0.4); [0, 0.15, 0.3, 0.45].forEach((d, i) => s.tone([294, 370, 440, 587][i], 0, 1.2, 'sine', 0.05, d)); }
      if (L.setSat) L.setSat(1.15);
    }
    if (t > 4.2) {
      /* خيط ذهبي ثابت من قطعتك لمنصّة «الغائب» */
      G.fin = 1.5; L.cine = false; L.camFn = null; WS.lock = false;
      let best = RING[0], bd = 1e9; for (const c of RING) { const d = p ? Math.hypot(c.x - p.pos.x, c.z - p.pos.z) : 0; if (d < bd) { bd = d; best = c; } }
      const from = toward(best, C, 2.6), to2 = toward(C, best, 3.4); ringTo = WS.linkFixed(from, to2);
      endUse.off = false;
      L.say && L.say('🌌 القلب رجع ينبض… وانفتح لك خيط ذهبي لـ«الغائب». روح له');
    }
  }

  /* ---------- النهاية ٢: تمدّ يدك ---------- */
  function startEnd() {
    if (G.end || G.fin !== 1.5) return;
    G.end = 1; G.endT = 0; endUse.off = true; L.cine = true; WS.lock = true;
    const p = P();
    L.camFn = (dt, camera) => { const t = G.endT, k = sm(clamp(t / 2, 0, 1)); camera.up.set(0, 1, 0); camera.position.set(C.x + 5.5 - 1.5 * k, 2.4 + 1.2 * k, C.z - 7.5 + 1.5 * k); camera.lookAt(C.x, 2.2 + 0.8 * k, C.z - 0.6); return true; };
    if (p) { p.yaw = 0; p.vel.set(0, 0, 0); }
    L.say && L.say('🤝 مدّيت يدك…');
  }
  function endStep(dt) {
    if (!G.end || G.end >= 3) return;
    G.endT += dt; const t = G.endT, p = P();
    if (p) p.vel.set(0, p.vel.y, 0);
    /* ينزل لطولك شوي، ويمدّ يده */
    const k = sm(clamp(t / 2, 0, 1));
    ghost.scale.setScalar(1 - 0.35 * k); ghost.position.y = 0.4 - 0.2 * k;
    ARMS.forEach((a) => { a.pv.rotation.x = a.j > 0 ? -1.2 * k : -0.2 * k; a.pv.rotation.z = a.j * 0.25; });
    if (t > 2.2 && G.end === 1) {
      G.end = 2; const hp = new V(); ARMS[1].hd.getWorldPosition(hp);
      if (p) WS.linkFixed(new V(p.pos.x, p.pos.y + 1.2, p.pos.z), hp);
      const s = snd(); if (s && s.ctx) { s.tone(392, 0, 1.4, 'sine', 0.05); s.tone(587, 0, 1.4, 'sine', 0.04, 0.2); }
    }
    if (G.end >= 2) {
      const f = clamp((t - 2.8) / 2.2, 0, 1);
      robeM.opacity = faceM.opacity = handM.opacity = 1 - f; star.material.opacity = 0.7 * (1 - f); aura.material.opacity = 0.35 + 0.4 * Math.sin(f * Math.PI);
      if (f > 0 && f < 1 && L.emit && Math.random() < dt * 30) L.emit(ghost.position.clone().add(new V((rnd() - 0.5) * 2, 1 + rnd() * 3, (rnd() - 0.5) * 2)), { color: rnd() < 0.5 ? 0xfde68a : 0xe9d5ff, count: 3, speed: 1.2, up: 3, life: 1.6, size: 0.22, grav: -1.2 });
      if (f >= 1 && G.end === 2) {
        G.end = 2.5; ghost.visible = false; L.say && L.say('✨ «الغائب» صار نور… ورجع للقلب');
        const s = snd(); if (s && s.ctx && s.sting) s.sting('win', 0.6);
      }
    }
    if (t > 6.2 && G.end === 2.5) {
      G.end = 3; L.cine = false; L.camFn = null; WS.lock = false;
      if (exitG) exitG.visible = true; exit.setActive(true); L.complete = true;
      L.say && L.say('🌌 العوالم رجعت تقرّب من بعض — شكراً يا «حامل الوصل»');
      setTimeout(() => { L.say && L.say('❓ بس… مين كان «الغائب»؟ الحكاية لسا ما خلصت'); }, 2600);
      if (WS.uses <= HEART.challenge && L.onStar) { L.onStar(2); L.say && L.say(`🔗 نجمة التحدّي! خلّصته بـ${WS.uses} خيط`); }
    }
  }

  /* ---------- المرئيات ---------- */
  const visual = (dt) => {
    const p = P();
    SHL.forEach((s, i) => { if (s.taken) { if (!s.hid) { s.hid = true; shI.setMatrixAt(i, m4.compose(pv.set(0, -999, 0), qq.identity(), sv.set(0, 0, 0))); s.gl.s = 0; } return; } const y = s.by + Math.sin(L.t * 2 + s.ph) * 0.12; s.g.position.y = y; qq.setFromAxisAngle(YA, L.t * 2.4 + s.ph); shI.setMatrixAt(i, m4.compose(pv.set(s.pos.x, y, s.pos.z), qq, sv.set(1, 1.5, 1))); s.gl.p.y = y; });
    shI.instanceMatrix.needsUpdate = true;
    GLOWS.forEach((g, i) => glowI.setMatrixAt(i, m4.compose(g.p, qq.identity(), sv.setScalar(g.s))));
    glowI.instanceMatrix.needsUpdate = true;
    gear.rotation.x += dt * 0.8;
    /* القلب: الكسر يتسكّر مع كل شظية */
    const want = G.fin > 0 ? 0 : 1 - G.sockets * 0.22, cur = shellK < 0 ? 1 : shellK;
    setShell(cur + (want - cur) * (1 - Math.exp(-dt * 2)));
    shell.rotation.y += dt * 0.05; core.scale.setScalar(1 + Math.sin(L.t * 1.6) * 0.03);
    heartGlow.s = 36 + Math.sin(L.t * 1.6) * 2 + (G.pulseFx || 0) * 12;
    /* حلقة النبضة بالسما */
    if (G.pulseFx > 0) { G.pulseFx = Math.max(0, G.pulseFx - dt / 1.4); const k = 1 - G.pulseFx; pulseRing.scale.setScalar(6 + k * 60); pulseRingM.opacity = 0.7 * G.pulseFx; pulseRing.visible = true; } else pulseRing.visible = false;
    if (p) pulseRing.lookAt(p.pos.x, p.pos.y + 1, p.pos.z);
    /* «الغائب»: يطفو، يلتفت لك، ويرفع يدينه قبل الموجة */
    if (ghost.visible && G.end < 1) {
      ghost.position.y = 0.4 + Math.sin(L.t * 1.2) * 0.12;
      if (p) { const a = Math.atan2(p.pos.x - C.x, p.pos.z - C.z); let d = a - ghost.rotation.y; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; ghost.rotation.y += d * (1 - Math.exp(-dt * 2.5)); }
      const want2 = G.phase === 'raise' ? 1 : 0; G.ghostK += (want2 - G.ghostK) * (1 - Math.exp(-dt * (want2 ? 3 : 1.6)));
      const k = G.ghostK;
      ARMS.forEach((a) => { a.pv.rotation.x = -2.3 * k + Math.sin(L.t * 1.1 + a.j) * 0.04; a.pv.rotation.z = a.j * (0.22 + 0.5 * k); });
      aura.material.opacity = 0.3 + 0.5 * k; aura.scale.setScalar(7.5 + 3 * k); robeM.emissiveIntensity = 0.4 + 0.9 * k; handM.color.setHex(k > 0.5 ? 0xf0abfc : 0xc4b5fd);
      if (L.emit && Math.random() < dt * 4) L.emit(ghost.position.clone().add(new V((rnd() - 0.5) * 2.4, 0.2, (rnd() - 0.5) * 2.4)), { color: 0x7c3aed, count: 1, speed: 0.4, up: 1.2, life: 1.4, size: 0.3, grav: -0.5 });
    }
    /* موجة البعد على الأرض */
    if (G.phase === 'wave') {
      G.waveR += dt * (G.assist ? HEART.assistSpeed : HEART.waveSpeed); wave.visible = true; wave.scale.setScalar(G.waveR); waveM.opacity = 0.75 * clamp(1 - G.waveR / 34, 0, 1);
      if (G.waveR > 34) { G.phase = 'idle'; wave.visible = false; }
    }
  };

  visual(0);
  /* 🌿 تأمّل: لا نبض ولا «الغائب». ولو خلّصت العالم تشوف القلب راجع سليم وذهبي */
  if (L.calm) {
    const won = !!(S.done && S.done.w22); ghost.visible = false; G.sockets = won ? 4 : 0; G.fin = won ? 3 : -1;
    if (won) { coreM.color.copy(cB); shellM.emissive.copy(eB); shellM.emissiveIntensity = 1.05; heartGlow.c.set(0xfde68a); glowI.setColorAt(GLOWS.indexOf(heartGlow), heartGlow.c); glowI.instanceColor.needsUpdate = true; L.calmSat = 1.15; }
  }
  return cfg;
}
