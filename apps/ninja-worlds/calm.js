/* 🌿 وضع «تأمّل»: أي عالم من عوالمنا للتمشية والراحة، بدون لعب.
   القاعدة (.claude/skills/game-views): نفس المكان، بس بدون أعداء ولا ضرر ولا عدّادات ولا أهداف ولا رسايل.
   - العالم ينبني بمفتاح واحد (L.calm = true): الأعداء والفخاخ والشظايا ما تنولد أصلاً (مو مخفية).
   - يعطي العالم نسخة من الحفظ: تقدّمك ما ينلمس أبداً.
   - اجلس، انسدح وطالع السما، غيّر الوقت والطقس، صوّر، ومؤقّت نوم. تتركه ٢٥ ثانية؟ الكاميرا تتمشّى بهدوء بين أماكن الراحة (مو بالنظارة).
   - التبديل بين اللعب والتأمّل من الاستراحة بنفس المكان: اللعب ينركن كامل (main.js parkPlay) ويرجع مثل ما هو.
   كل الأوقات dt بالثواني. */
import * as THREE from 'three';
import { mergeGeometries } from '../saeq-albatal/lib/utils/BufferGeometryUtils.js';
import { glowSprite } from './fx.js';
import { icon } from './icons.js';
import { SPOTS } from './calm-spots.js';
import { worldList } from './world-list.js';
import { addPhotoMode } from './photo.js';

const V = THREE.Vector3, UP = new V(0, 1, 0);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ss = (x) => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };
const dA = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
const IDLE = 25, SHOT = 14, HUD = 4, FADE = 0.45;
/* كلاسات اللعب على الصفحة: تنشال وقت التأمّل وترجع مع اللعب */
export const PLAY_CLS = /^(m-|rewmode$|flipmode$|lumimode$|waslmode$|battle$|shipmode$|valleymode$|otherside$|ropemode$|runok$|flymode$)/;

/* ---------- لقطة لحالة كائن (اللاعب، الأعداء، التخفّي…) ترجعها مثل ما كانت ---------- */
const isV = (v) => v && (v.isVector3 || v.isQuaternion || v.isEuler || v.isColor);
const plain = (v) => { if (!v || typeof v !== 'object' || Object.getPrototypeOf(v) !== Object.prototype) return false; for (const k of Object.keys(v)) if (Object.getOwnPropertyDescriptor(v, k).get) return false; return true; };
export function snap(o, skip = []) {
  const m = new Map();
  for (const k of Object.keys(o)) { if (skip.includes(k) || Object.getOwnPropertyDescriptor(o, k).get) continue; const v = o[k]; m.set(k, [v, isV(v) ? v.clone() : Array.isArray(v) ? v.slice() : plain(v) ? { ...v } : null]); }
  m.skip = skip; return m;
}
export function back(o, m) {
  for (const k of Object.keys(o)) if (!m.has(k) && !m.skip.includes(k) && !Object.getOwnPropertyDescriptor(o, k).get) o[k] = undefined;
  for (const [k, [v, c]] of m) {
    if (c) { if (isV(v)) v.copy(c); else if (Array.isArray(v)) { v.length = 0; for (const x of c) v.push(x); } else { for (const q of Object.keys(v)) if (!(q in c)) delete v[q]; Object.assign(v, c); } }
    o[k] = v;
  }
}

/* ---------- العدّة الهادية: نفس أدوات بناء العالم، بس اللي يضر أو يتعدّد ما ينبني ---------- */
function calmKit(K, L) {
  L.calm = true;
  const k0 = { ...K }, no = () => {}, NONE = { on: false, dead: true };
  const unmesh = (b) => { if (!b) return; b.active = false; if (b.mesh) { b.mesh.visible = false; b.mesh.userData.calmGone = true; const i = L.camMeshes.indexOf(b.mesh); if (i >= 0) L.camMeshes.splice(i, 1); } };
  for (const n of ['blade', 'spikes', 'keycard', 'ammo', 'shard']) if (k0[n]) K[n] = no;
  if (k0.laser) K.laser = () => ({ kind: 'laser', ...NONE, g: new THREE.Group() });
  if (k0.puzzleStar) K.puzzleStar = (o) => k0.puzzleStar({ ...o, got: true });
  if (k0.item) K.item = (o) => { const it = k0.item(o); it.placed = true; it.g.visible = false; it.g.scale.setScalar(1e-4); return it; };
  if (k0.gate) K.gate = (o) => { const g = k0.gate(o); unmesh(g.b); if (g.sign) g.sign.visible = false; g.open = true; return g; };
  if (k0.timedGate) K.timedGate = (o) => { const g = k0.timedGate(o); unmesh(g.b); g.open = true; return g; };
  if (k0.cage) K.cage = (o) => { const n = L.camMeshes.length, c = k0.cage(o); try { c.open(true); } catch (e) { /* يكفي المخفي */ } L.camMeshes.length = Math.min(L.camMeshes.length, n); return c; };
  if (k0.door) K.door = (o) => k0.door({ ...o, lock: null });
  if (k0.plat) K.plat = (o) => k0.plat(o && o.crumble ? { ...o, crumble: false } : o);
  /* الأشياء اللي تنضغط: بس الهادية (calm: true) تشتغل. الأجراس ترن بدون لغز */
  let bell = false;
  if (k0.usable) K.usable = (u) => { const r = k0.usable(u) || u; if (bell) r.calm = true; return r; };
  if (k0.bell) K.bell = (o) => { bell = true; try { return k0.bell({ ...o, onUse: null }); } finally { bell = false; } };
}
/* بعد ما يخلص البناء: نفرّغ كل قوايم اللعب قبل ما تنولد منها أي حاجة */
function empty(L) {
  for (const k of ['enemyDefs', 'triggers', 'hazards', 'gates', 'panels', 'keypads', 'cards', 'ammo', 'notes', 'pedestals', 'shards', 'items', 'puzzleStars', 'currents', 'fuseboxes', 'lasers', 'searchlights']) if (Array.isArray(L[k])) L[k].length = 0;
  L.onClear = {}; L.onPanels = {}; L.battle = null; L.npcDef = null; L.cine = false; L.restartOnDeath = false; L.complete = false;
  for (const P of L.portals || []) if (!P.locked && !P.active) P.setActive(true);
}

/* ---------- 🧺 جلسة الراحة: بساط منسوج ومخدّة ومسند وفانوس ودلّة ---------- */
const RW = 1.9, RL = 2.3; let seatG = null, rugT = null;
/* نقشة البساط من رسمنا: خطوط ومثلثات ومعيّنات، وفوقها ملمس الخيوط */
function rugTex() {
  if (rugT) return rugT; const W = 512, H = 620, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const RED = '#6f1d1b', INK = '#1c2440', CRM = '#d9c9a3', OCH = '#a9772c', BRN = '#2a1813', f = (col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  f(BRN, 0, 0, W, H); f(CRM, 10, 10, W - 20, H - 20); f(RED, 16, 16, W - 32, H - 32); f(OCH, 34, 34, W - 68, H - 68); f(INK, 39, 39, W - 78, H - 78); f(CRM, 78, 78, W - 156, H - 156); f(RED, 82, 82, W - 164, H - 164);
  const tri = (col, x, y, s, up) => { g.fillStyle = col; g.beginPath(); g.moveTo(x, y); g.lineTo(x + s, y); g.lineTo(x + s / 2, y + (up ? -s : s) * 0.8); g.fill(); }, dia = (col, x, y, w, h) => { g.fillStyle = col; g.beginPath(); g.moveTo(x, y - h); g.lineTo(x + w, y); g.lineTo(x, y + h); g.lineTo(x - w, y); g.fill(); };
  /* إطار المعيّنات */
  for (let x = 58.500; x < W - 40; x += 39.500) for (const y of [58.500, H - 58.500]) { dia(CRM, x, y, 13, 13); dia(RED, x, y, 8, 8); dia(OCH, x, y, 3.5, 3.5); } for (let y = 98; y < H - 80; y += 38.600) for (const x of [58.500, W - 58.500]) { dia(CRM, x, y, 13, 13); dia(RED, x, y, 8, 8); dia(OCH, x, y, 3.5, 3.5); }
  /* أشرطة المثلثات فوق وتحت */
  for (const [y, k] of [[112, 0], [H - 112, 1]]) { f(INK, 82, y - 14, W - 164, 28); for (let x = 84; x < W - 90; x += 24.500) { tri(CRM, x, y + (k ? -11 : 11), 22, !k); tri(OCH, x + 5, y + (k ? -9 : 9), 12, !k); } f(OCH, 82, y - 17, W - 164, 3); f(OCH, 82, y + 14, W - 164, 3); }
  /* الوسط: ثلاث معيّنات كبيرة متداخلة وبينها نقش صغير */
  for (const y of [H / 2 - 104, H / 2, H / 2 + 104]) { dia(CRM, W / 2, y, 128, 52); dia(INK, W / 2, y, 120, 47); dia(OCH, W / 2, y, 86, 34); dia(RED, W / 2, y, 80, 30); dia(CRM, W / 2, y, 42, 17); dia(INK, W / 2, y, 34, 12.500); dia(OCH, W / 2, y, 12, 5); for (const s of [-1, 1]) { dia(CRM, W / 2 + s * 148, y, 13, 13); dia(INK, W / 2 + s * 148, y, 7, 7); } }
  for (const y of [H / 2 - 52, H / 2 + 52]) for (const s of [-1, 1]) { dia(OCH, W / 2 + s * 112, y, 22, 20); dia(INK, W / 2 + s * 112, y, 15, 13); dia(CRM, W / 2 + s * 112, y, 6, 5); }
  /* الخيوط */
  const im = g.getImageData(0, 0, W, H), d = im.data; let sd = 7; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  for (let y = 0; y < H; y++) { const r = 0.9 + 0.14 * rnd(); for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, k = r * (((x + (y >> 1)) % 3 ? 1 : 0.84) + (rnd() - 0.5) * 0.14); d[i] *= k; d[i + 1] *= k; d[i + 2] *= k; } } g.putImageData(im, 0, 0);
  rugT = new THREE.CanvasTexture(c); rugT.colorSpace = THREE.SRGBColorSpace; rugT.anisotropy = 4; rugT.userData.keep = true; return rugT;
}
function seatGeo() {
  if (seatG) return seatG;
  const C0 = new THREE.Color(), col = (g, fn) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), p = g.attributes.position; for (let i = 0; i < n; i++) { C0.set(typeof fn === 'function' ? fn(p.getX(i), p.getY(i), p.getZ(i)) : fn); a[i * 3] = C0.r; a[i * 3 + 1] = C0.g; a[i * 3 + 2] = C0.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
  const flat = (g) => { const o = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(o.attributes)) if (!['position', 'normal', 'color'].includes(k)) o.deleteAttribute(k); return o; }, parts = [], add = (g, c, x = 0, y = 0, z = 0) => parts.push(flat(col(g, c).translate(x, y, z)));
  const rug = new THREE.PlaneGeometry(RW, RL, 1, 1); rug.rotateX(-Math.PI / 2); rug.translate(0, 0.031, 0);
  /* سماكة البساط وهدبه */
  add(new THREE.BoxGeometry(RW, 0.028, RL), 0x3a211a, 0, 0.016, 0);
  for (let i = 0; i < 46; i++) for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(0.014, 0.006, 0.085); g.rotateY((((i * 37) % 11) - 5) * 0.035); add(g, 0xcdbb93, -RW / 2 + (i + 0.5) * RW / 46, 0.012, s * (RL / 2 + 0.035)); }
  /* المسند */
  const bp = []; for (let i = 0; i <= 44; i++) { const y = -0.44 + i * 0.02, e = Math.max(0, Math.abs(y) - 0.36) / 0.08; bp.push(new THREE.Vector2(0.11 * Math.sqrt(Math.max(0, 1 - e * e)) + (Math.abs(Math.abs(y) - 0.3) < 0.011 ? 0.004 : 0), y)); } const bol = new THREE.LatheGeometry(bp, 18); bol.rotateZ(Math.PI / 2); add(bol, (x) => { const a = Math.abs(x); return a > 0.33 ? 0x1c2440 : a > 0.3 ? 0xa9772c : a > 0.24 ? 0xd9c9a3 : a > 0.21 ? 0xa9772c : 0x6f1d1b; }, 0, 0.13, -0.99);
  /* صينية ودلّة وفنجالين */
  const tx = 0.69, tz = 0.34, br = 0x8f6a2c; add(new THREE.CylinderGeometry(0.17, 0.155, 0.014, 26), 0x7d5b25, tx, 0.045, tz); const rim = new THREE.TorusGeometry(0.168, 0.006, 6, 26); rim.rotateX(Math.PI / 2); add(rim, 0xa88038, tx, 0.053, tz);
  const prof = [[0, 0], [0.05, 0], [0.054, 0.012], [0.062, 0.035], [0.058, 0.06], [0.038, 0.09], [0.026, 0.108], [0.03, 0.126], [0.043, 0.145], [0.045, 0.152], [0.034, 0.16], [0.02, 0.178], [0.009, 0.196], [0.012, 0.206], [0.005, 0.218], [0, 0.222]].map(([r, y]) => new THREE.Vector2(r, y)); add(new THREE.LatheGeometry(prof, 20), (x, y) => (y > 0.15 ? 0xa88038 : br), tx - 0.035, 0.052, tz - 0.035);
  const spout = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new V(0.03, 0.14, 0), new V(0.075, 0.135, 0), new V(0.098, 0.168, 0)), 7, 0.009, 7); add(spout, br, tx - 0.035, 0.052, tz - 0.035);
  const hnd = new THREE.TubeGeometry(new THREE.CubicBezierCurve3(new V(-0.036, 0.142, 0), new V(-0.1, 0.16, 0), new V(-0.1, 0.06, 0), new V(-0.056, 0.05, 0)), 9, 0.0065, 6); add(hnd, 0x5f4318, tx - 0.035, 0.052, tz - 0.035);
  for (const [x, z] of [[0.075, 0.06], [-0.01, 0.1]]) { add(new THREE.CylinderGeometry(0.024, 0.015, 0.036, 14, 1, true), 0xe9e0cc, tx + x, 0.07, tz + z); add(new THREE.CircleGeometry(0.021, 14).rotateX(-Math.PI / 2), 0x6b3d17, tx + x, 0.082, tz + z); }
  /* الفانوس */
  const lx = -0.73, lz = 0.36, B = 0x2a1d14; add(new THREE.CylinderGeometry(0.07, 0.08, 0.026, 8), B, lx, 0.045, lz); add(new THREE.ConeGeometry(0.084, 0.07, 8), B, lx, 0.262, lz); add(new THREE.SphereGeometry(0.015, 8, 6), br, lx, 0.302, lz); add(new THREE.TorusGeometry(0.026, 0.005, 6, 14), B, lx, 0.332, lz);
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) * Math.PI / 4; add(new THREE.CylinderGeometry(0.0045, 0.0045, 0.17, 5), B, lx + Math.cos(a) * 0.062, 0.143, lz + Math.sin(a) * 0.062); }
  const glow = new THREE.CylinderGeometry(0.036, 0.042, 0.11, 10); glow.translate(lx, 0.12, lz);
  const cush = new THREE.BoxGeometry(0.56, 0.13, 0.54, 10, 5, 10); { const p = cush.attributes.position, v = new V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const ex = Math.abs(v.x) / 0.28, ez = Math.abs(v.z) / 0.27, k = 1 - 0.72 * Math.max(ex ** 4, ez ** 4); v.y *= k; v.x *= 1 - 0.07 * ez * ez; v.z *= 1 - 0.07 * ex * ex; p.setXYZ(i, v.x, v.y + 0.085, v.z); } cush.computeVertexNormals(); }
  return (seatG = { rug, g: mergeGeometries(parts, false), glow, cush: flat(col(cush, (x, y, z) => { const e = Math.max(Math.abs(x) / 0.28, Math.abs(z) / 0.27); return e > 0.93 ? 0xa9772c : e > 0.7 ? 0x1c2440 : e > 0.64 ? 0xd9c9a3 : 0x25345c; })), lx, lz });
}
const sm4 = new THREE.Matrix4(), sq = new THREE.Quaternion(), sp3 = new V(), ss3 = new V(1, 1, 1);
function addSeats(L, spots) {
  if (!spots.length) return null; const S = seatGeo(), n = spots.length, own = (m) => { m.userData.own = true; return m; };
  const M = own(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0 })), R = own(new THREE.MeshStandardMaterial({ map: rugTex(), roughness: 0.96, metalness: 0 })), GM = own(new THREE.MeshBasicMaterial({ color: 0xffc46b }));
  const a = new THREE.InstancedMesh(S.g, M, n), r = new THREE.InstancedMesh(S.rug, R, n), b = new THREE.InstancedMesh(S.glow, GM, n), c = new THREE.InstancedMesh(S.cush, M, n), g = new THREE.Group();
  const cushion = (i, z, y = 1) => { const s = spots[i]; sq.setFromAxisAngle(UP, s.yaw); sp3.set(0, 0, z).applyQuaternion(sq).add(s.pos); ss3.set(1, y, 1); c.setMatrixAt(i, sm4.compose(sp3, sq, ss3)); c.instanceMatrix.needsUpdate = true; };
  const glows = spots.map((s, i) => {
    sq.setFromAxisAngle(UP, s.yaw); ss3.set(1, 1, 1); sm4.compose(s.pos, sq, ss3); a.setMatrixAt(i, sm4); b.setMatrixAt(i, sm4); r.setMatrixAt(i, sm4); cushion(i, 0);
    const gl = glowSprite(0xffb45a, 1, 0.4); gl.position.set(S.lx, 0.16, S.lz).applyQuaternion(sq).add(s.pos); g.add(gl); return gl;
  });
  r.receiveShadow = c.receiveShadow = a.receiveShadow = true; a.castShadow = c.castShadow = true; for (const o of [a, r, b, c, g]) { o.userData.nobatch = true; o.userData.dyn = true; o.userData.keepVis = true; L.add(o); } for (const o of [a, r, b, c]) o.computeBoundingSphere();
  L.anim.push((dt, t) => { const k = 0.34 + 0.05 * Math.sin(t * 2.3) + 0.03 * Math.sin(t * 5.1); for (const s of glows) s.material.opacity = k; });
  return { cushion };
}
/* ما يطلع عشب ولا ورد من وسط البساط: المزروع الثابت ينشال، والمتحرّك يسأل L.calmRug */
function clearRugs(L, spots) {
  const inR = (s, x, z, a, b) => { const dx = x - s.pos.x, dz = z - s.pos.z, c = Math.cos(s.yaw), n = Math.sin(s.yaw); return Math.abs(dx * c - dz * n) < a && Math.abs(dx * n + dz * c) < b; };
  L.calmRug = (x, z) => spots.some((s) => inR(s, x, z, 1.2, 1.42)); let n = 0; L.group.updateMatrixWorld(true); const w = new THREE.Matrix4();
  L.group.traverse((o) => {
    if (!o.isInstancedMesh || !o.geometry) return; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const R = o.geometry.boundingSphere.radius; let hit = false;
    for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, sm4); w.multiplyMatrices(o.matrixWorld, sm4); sp3.setFromMatrixPosition(w); const r = R * w.getMaxScaleOnAxis(); if (r > 1.1 || r < 1e-4) continue; for (const s of spots) if (Math.abs(sp3.y - s.pos.y) < 1.2 && inR(s, sp3.x, sp3.z, 1.05, 1.25)) { sm4.scale(ss3.set(0, 0, 0)); o.setMatrixAt(i, sm4); hit = true; n++; break; } }
    if (hit) o.instanceMatrix.needsUpdate = true;
  });
  ss3.set(1, 1, 1); return n;
}
/* عالم بدون أماكن مختارة (مثل عوالم الملفات): نختار أوسع وأعلى أسطحه */
function autoSpots(L, spawn) {
  const out = [], bs = (L.boxes || []).filter((b) => b.active !== false && !b.move && !b.beam && b.max.x - b.min.x > 2.6 && b.max.z - b.min.z > 2.6).sort((p, q) => q.max.y - p.max.y || 0);
  const blocked = (x, y, z) => (L.boxes || []).some((b) => b.active !== false && x > b.min.x - 1 && x < b.max.x + 1 && z > b.min.z - 1 && z < b.max.z + 1 && b.max.y > y + 0.3 && b.min.y < y + 2.4);
  const c = new V(); for (const b of bs) c.add(b.center || b.min); if (bs.length) c.multiplyScalar(1 / bs.length);
  for (const b of bs) { const x = (b.min.x + b.max.x) / 2, z = (b.min.z + b.max.z) / 2, y = b.max.y; if (blocked(x, y, z) || out.some((s) => Math.hypot(s.pos.x - x, s.pos.z - z) < 14)) continue; out.push({ pos: new V(x, y, z), yaw: Math.atan2(c.x - x, c.z - z), name: 'مكان هادي', kind: 'sit' }); if (out.length > 4) break; }
  if (!out.length && spawn) out.push({ pos: spawn.pos.clone(), yaw: spawn.yaw, name: 'مكان هادي', kind: 'sit' });
  return out;
}

/* ---------- الشكل ---------- */
const CSS = `
body.calm #topbar,body.calm #banner,body.calm #timer,body.calm #radar,body.calm #hurt,body.calm #breath,body.calm #bossbar,body.calm #guide,body.calm #noiseM,body.calm #sanity,body.calm #phase,body.calm #ammo,body.calm #cross,body.calm #scope,body.calm #zoomBtns,body.calm #aimHint,body.calm #battleHud,body.calm #moraleHud,body.calm #offHud,body.calm #offCard,body.calm #rageBar,body.calm #phBtn,body.calm #padHints,body.calm .calmOff,body.calm #touch .joyhint,
body.calm #atkBtn,body.calm #aimBtn,body.calm #throwBtn,body.calm #proneBtn,body.calm #ropeBtn,body.calm #rewBtn,body.calm #spBtn{display:none!important}
body.calm:not(.m-fly):not(.m-swim) #rollBtn{display:none!important}
body.calm #touch{transition:opacity .9s ease}body.calm.calmQuiet #touch{opacity:0}
body.calm #prompt{transition:opacity .6s ease}body.calm.calmQuiet #prompt{opacity:0}
body.calmDrift #touch,body.calmDrift #prompt,body.calmSleep #touch,body.calmSleep #prompt,body.calmSleep #calmBar{opacity:0!important;pointer-events:none}
#calmBar{position:fixed;z-index:9;left:50%;transform:translateX(-50%);bottom:calc(14px + env(safe-area-inset-bottom));display:none;gap:4px;padding:5px;border-radius:22px;background:rgba(9,16,22,.5);border:1px solid rgba(255,255,255,.14);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);transition:opacity .7s ease;direction:rtl}
body.calm #calmBar{display:flex}body.calm.calmQuiet #calmBar,body.calmDrift #calmBar{opacity:0;pointer-events:none}body.calm.photoMode #calmBar{display:none}
#calmBar button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;width:46px;height:50px;padding:0;border:0;border-radius:16px;background:transparent;color:#eef6f4;font:700 10.5px/1.15 system-ui,"Segoe UI",Tahoma,sans-serif;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
#calmBar button small{font:inherit;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:46px}
#calmBar .ic{width:23px;height:23px}#calmBar button:hover{background:rgba(255,255,255,.1)}#calmBar button:active{transform:scale(.94)}#calmBar button.on{background:rgba(134,239,172,.2);color:#d9fbe5}#calmBar button[hidden]{display:none}
@media (min-width:1700px){body #calmName{bottom:292px}body.calm #prompt{bottom:118px}}@media (pointer:coarse){body #calmName{bottom:calc(11vh + env(safe-area-inset-bottom))}#calmBar{bottom:auto;top:calc(8px + env(safe-area-inset-top))}html.pad-on #calmBar{top:auto;bottom:calc(14px + env(safe-area-inset-bottom))}body.calm #toast{top:calc(74px + env(safe-area-inset-top))}}
@media (min-width:760px){#calmBar button{width:64px;height:58px;font-size:12px}#calmBar button small{max-width:64px}#calmBar .ic{width:26px;height:26px}}
@media (min-width:1700px){#calmBar{padding:9px;gap:8px;border-radius:34px}#calmBar button{width:124px;height:108px;font-size:24px;gap:6px;border-radius:26px}#calmBar button small{max-width:124px}#calmBar .ic{width:46px;height:46px}}
body.lite #calmBar{backdrop-filter:none;-webkit-backdrop-filter:none;background:rgba(9,16,22,.86)}
#calmBar .padG{display:none}html.pad-on #calmBar .padG{display:inline-flex;transform:scale(.82);margin:-2px 0}html.pad-on #calmBar button{height:auto;min-height:50px;padding:5px 0}
#calmFade{position:fixed;inset:0;z-index:14;background:#05080b;opacity:0;pointer-events:none}
#calmName{position:fixed;z-index:9;right:0;left:0;bottom:calc(160px + env(safe-area-inset-bottom));text-align:center;color:#f3f7f5;font:700 clamp(17px,2.6vw,46px)/1.4 system-ui,"Segoe UI",Tahoma,sans-serif;text-shadow:0 2px 16px rgba(0,0,0,.75);opacity:0;pointer-events:none;transition:opacity 1.4s ease}#calmName.on{opacity:.92}
#calmNight{position:fixed;inset:0;z-index:28;display:none;place-items:center;background:#03060a;color:#9fb4bd;text-align:center;font:700 clamp(18px,2.4vw,40px)/1.7 system-ui,"Segoe UI",Tahoma,sans-serif;cursor:pointer}#calmNight.on{display:grid}#calmNight>div{transition:opacity 4s ease}#calmNight.deep>div{opacity:.1}#calmNight .ic{width:2.6em;height:2.6em;color:#6c8791;display:block;margin:0 auto .4em}#calmNight small{display:block;font-size:.66em;color:#5c717a}
#calmSheet{z-index:34;background:rgba(4,9,12,.78)}#calmSheet .card{width:min(1040px,100%);padding:18px;background:linear-gradient(170deg,rgba(17,35,38,.97),rgba(8,16,22,.98));border-color:rgba(255,255,255,.1)}
#calmSheet .cHead{display:flex;align-items:center;gap:12px;margin-bottom:12px}#calmSheet .cHead .ic{width:34px;height:34px;color:#a7e8c4;flex:none}#calmSheet h2{margin:0;font-size:22px}#calmSheet p{margin:2px 0 0;font-size:14px;line-height:1.55;color:#a9bcc2}
#calmSheet .cGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
#calmSheet .cGrid button{position:relative;display:block;margin:0;padding:0;aspect-ratio:16/10;border-radius:16px;overflow:hidden;border:1px solid rgba(255,255,255,.12);background:linear-gradient(160deg,var(--a,#29434a),var(--b,#101c24));text-align:start;transition:transform .16s ease}
#calmSheet .cGrid img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
#calmSheet .cGrid span{position:absolute;right:0;left:0;bottom:0;padding:22px 10px 8px;background:linear-gradient(0deg,rgba(3,8,11,.86),rgba(3,8,11,0));font-size:14px;font-weight:800;line-height:1.3;color:#fff}
#calmSheet .cGrid button.here{border-color:#86efac;box-shadow:0 0 0 2px #86efac66}#calmSheet .cGrid button.lock{cursor:default}#calmSheet .cGrid button.lock img{filter:grayscale(1) brightness(.42)}body.lite #calmSheet .cGrid button.lock{background:#10171b}body.lite #calmSheet .cGrid button.lock img{opacity:.16}#calmSheet .cGrid .lk{position:absolute;inset:0;display:grid;place-items:center;padding-bottom:26px}#calmSheet .cGrid .lk .ic{width:26px;height:26px;color:#cbd5e1}
#calmSheet .cGrid button:active:not(.lock){transform:scale(.97)}#calmSheet .cX{margin:12px 0 0}
@media (max-width:420px){#calmSheet{padding:10px}#calmSheet .card{padding:14px}#calmSheet .cGrid{grid-template-columns:repeat(2,1fr);gap:8px}}
@media (min-width:1700px){#calmSheet .card{width:min(1560px,100%);padding:30px}#calmSheet h2{font-size:38px}#calmSheet p{font-size:25px}#calmSheet .cGrid{grid-template-columns:repeat(5,1fr);gap:18px}#calmSheet .cGrid span{font-size:24px;padding:40px 16px 12px}#calmSheet .cX{font-size:26px;padding:18px}}
body.calm #pzStats,body.calm #pCheck,body.calm #pUpg,body.calm #upgList,body.calm #pProg,body.calm #pCoop,body.calm #pCode,body.calm #pStory,body.calm #pSecret,body.calm #pData,body.calm #pHero,body.calm #pGuides,body.calm #help,body.calm #pHelp{display:none!important}
body:not(.calm) #pPlaces,body:not(.calm) #pSleep{display:none!important}
@media (prefers-reduced-motion:reduce){#calmBar,#calmName{transition-duration:.2s}#calmSheet .cGrid button{transition:none}}
`;
const TOD = [['auto', 'وقت المكان', 'sun'], ['day', 'نهار', 'sun'], ['sunset', 'غروب', 'sunset'], ['night', 'ليل', 'moon']];
const WX = [['auto', 'جو المكان', 'cloud'], ['clear', 'صافي', 'sun'], ['drizzle', 'رذاذ', 'cloud'], ['rain', 'مطر', 'cloud'], ['snow', 'ثلج', 'snow'], ['fog', 'ضباب', 'fog']];
const SLEEP = [0, 15, 30, 60];
const TIPS = ['خذ نفس… المكان لك', 'لا أعداء ولا وقت ولا أهداف', 'دوّر على البساط واجلس', 'اترك يدك شوي والمكان يمشي لك لحاله'];

export function makeCalm(A) {
  const $ = A.$, el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h) e.innerHTML = h; return e; };
  const C = { on: false, boot: false, pre: null, spots: [], near: null, rest: null, sleep: null, asleep: false, drift: null, idle: 0, quiet: false, mixK: 1, last: -1 };
  let P0 = null, showT = HUD, bb = null, safe = [], safeT = 0, falls = 0, fallT = 0, fx = null, look = null, blend = null, fadeEl = null, nameEl = null, nightEl = null, sheet = null, bar = null, B = {}, pref = { tod: 'auto', wx: 'auto' }, play = null, gustT = 0, swallow = 0, cz = 0, ci = -1;
  try { const s = JSON.parse(localStorage.getItem('nw_calm') || '{}'); if (TOD.some((t) => t[0] === s.tod)) pref.tod = s.tod; if (WX.some((t) => t[0] === s.wx)) pref.wx = s.wx; } catch (e) { /* أول مرة */ }
  const keep = () => { try { localStorage.setItem('nw_calm', JSON.stringify(pref)); } catch (e) { /* بدون حفظ */ } };
  const vr = () => !!(A.VR.on || A.VR.phone), L = () => A.level, me = () => A.player;

  /* ---------- الواجهة ---------- */
  function ui() {
    if (bar) return; document.head.appendChild(el('style', '', CSS));
    fadeEl = el('div'); fadeEl.id = 'calmFade'; nameEl = el('div'); nameEl.id = 'calmName'; nightEl = el('div', '', '<div>' + icon('moon') + 'تصبح على خير<small>أي زر يرجّعك</small></div>'); nightEl.id = 'calmNight';
    bar = el('div'); bar.id = 'calmBar'; bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', 'تأمّل');
    const add = (k, ic, t, pad, fn) => { const b = el('button', '', `<i class="bi">${icon(ic)}</i><small></small>`); b.type = 'button'; b.dataset.k = k; b.querySelector('small').textContent = t; if (window.Pad && window.Pad.glyph && pad) b.insertAdjacentHTML('beforeend', window.Pad.glyph(pad)); for (const ev of ['pointerdown', 'touchstart']) b.addEventListener(ev, (e) => e.stopPropagation(), { passive: true }); b.onclick = (e) => { e.stopPropagation(); C.poke(); fn(); b.blur(); }; bar.appendChild(b); B[k] = b; };
    add('sit', 'sit', 'اجلس', 'Y', () => C.sitKey()); add('next', 'pin', 'مكان ثاني', '▼', () => C.next()); add('tod', 'sun', 'الوقت', 'LB', () => C.cycleTod()); add('wx', 'cloud', 'الطقس', 'RB', () => C.cycleWx()); add('shot', 'camera', 'صوّر', '▶', () => C.photo()); add('menu', 'pause', 'القائمة', '☰', () => A.togglePause(true));
    sheet = el('div', 'sheet', `<div class="card"><div class="cHead">${icon('leaf')}<div><h2>تأمّل</h2><p>اختر مكان تتمشّى فيه وترتاح: بدون أعداء ولا وقت ولا أهداف، وتقدّمك باللعبة ما يتغيّر.</p></div></div><div class="cGrid"></div><button type="button" class="cX">رجوع</button></div>`); sheet.id = 'calmSheet'; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-label', 'تأمّل: اختر المكان');
    sheet.querySelector('.cX').onclick = () => C.closeSheet(); nightEl.onclick = () => C.wake();
    document.body.append(fadeEl, nameEl, bar, nightEl, sheet);
    const poke = (e) => { if (!C.on) return; if (e.type === 'keydown' && e.repeat) { C.idle = 0; return; } C.poke(); };
    for (const t of ['pointerdown', 'keydown', 'wheel', 'touchstart']) addEventListener(t, poke, { capture: true, passive: true }); addEventListener('pointermove', (e) => { if (C.on && (e.buttons || (e.movementX || 0) ** 2 + (e.movementY || 0) ** 2 > 9)) C.poke(); }, { capture: true, passive: true });
    paint();
  }
  const set = (k, ic, t) => { const b = B[k]; if (!b || b.dataset.s === ic + t) return; b.dataset.s = ic + t; b.querySelector('.bi').innerHTML = icon(ic); b.querySelector('small').textContent = t; b.setAttribute('aria-label', t); };
  const clockOf = () => { const l = L(), c = l && (l.calmClock || l.dayClock); return c && c.at ? c : null; };
  const todNow = () => { const c = clockOf(); if (!c) return A.weather.tod; return c.calmTod || 'auto'; };
  const noSky = () => !!(A.cfg && A.cfg.cave); C.noSky = noSky; C.tell = (t) => { const H = A.VR.phone; if (H && H.on && H.cd <= 0) H.say(t, 2600); else A.say(t); }; /* بالنظارة: سطر هادي يروح لحاله، مو رسالة اللعبة */
  function paint() {
    if (!bar) return; const t = TOD.find((x) => x[0] === todNow()) || TOD[0], w = WX.find((x) => x[0] === A.weather.wx) || WX[0], p = me(), r = p && p.rest;
    set('tod', t[2], t[0] === 'auto' ? 'الوقت' : t[1]); set('wx', w[2], w[0] === 'auto' ? 'الطقس' : w[1]); B.tod.hidden = B.wx.hidden = noSky(); set('sit', r ? 'up' : 'sit', r ? 'قم' : 'اجلس'); B.sit.classList.toggle('on', !!r); B.next.hidden = C.spots.length < 2;
    const s = $('#pSleep'); if (s) { const m = C.sleep ? Math.ceil(C.sleep.left / 60) : 0; s.textContent = '🌙 مؤقّت النوم: ' + (m ? 'باقي ' + AR(m) + ' د' : 'طافي'); }
  }
  C.paint = paint;
  C.label = (k) => (k === 'tod' ? (TOD.find((x) => x[0] === todNow()) || TOD[0])[1] : k === 'wx' ? (WX.find((x) => x[0] === A.weather.wx) || WX[0])[1] : k === 'sleep' ? (C.sleep ? 'باقي ' + AR(Math.ceil(C.sleep.left / 60)) + ' د' : 'طافي') : '');

  /* ---------- 🗺️ صفحة الأماكن ---------- */
  C.places = () => worldList(A.SAVE, A.allowed).filter((w) => !['dojo', 'vtrain', 'vexplore'].includes(w.id) && A.NAMES[w.id]).map((w) => ({ ...w, name: A.NAMES[w.id].replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '').trim(), img: SPOTS[w.id] ? 'img/calm/' + w.id + '.webp' : '' }));
  C.openSheet = () => {
    ui(); const g = sheet.querySelector('.cGrid'); g.textContent = ''; const here = C.on ? A.worldId : '';
    for (const w of C.places()) {
      const b = el('button', (w.open ? '' : 'lock') + (w.id === here ? ' here' : '')), m = A.WMETA[w.id] || A.WMETA.hub; b.type = 'button'; b.style.setProperty('--a', m.sky[1]); b.style.setProperty('--b', m.sky[0]); b.dataset.w = w.id;
      if (w.img) { const i = new Image(); i.loading = 'lazy'; i.decoding = 'async'; i.alt = ''; i.onerror = () => i.remove(); i.src = w.img; b.appendChild(i); }
      if (!w.open) b.appendChild(el('div', 'lk', icon('key'))); const s = el('span'); s.textContent = w.name; b.appendChild(s);
      if (w.open) b.onclick = () => { C.closeSheet(true); C.go(w.id); }; else { b.setAttribute('aria-disabled', 'true'); b.title = 'ينفتح باللعب'; b.onclick = () => {}; }
      g.appendChild(b);
    }
    sheet.classList.add('on'); A.focusMenu();
  };
  C.closeSheet = (q) => { if (!sheet || !sheet.classList.contains('on')) return false; sheet.classList.remove('on'); if (!q) A.focusMenu(); return true; };

  /* ---------- الدخول والخروج ---------- */
  function begin() {
    if (!C.on) { play = { wx: A.weather.wx, tod: A.weather.tod }; C.on = true; }
    C.boot = false; A.weather.wx = pref.wx; A.weather.tod = pref.tod; document.body.classList.add('calm'); A.sfx.mix = { mus: 0.34, amb: 1.3, all: 1 }; A.sfx.applyVol(); C.idle = 0; C.poke(true); dropRest(true); C.drift = null; document.body.classList.remove('calmDrift');
  }
  function end() {
    dropRest(true); stopDrift(true); C.on = false; C.sleep = null; C.asleep = false; document.body.classList.remove('calm', 'calmQuiet', 'calmDrift', 'calmSleep'); if (nightEl) nightEl.classList.remove('on', 'deep'); if (fadeEl) fadeEl.style.opacity = 0; fx = null; look = null; blend = null; C.near = null;
    if (play) { A.weather.wx = play.wx; A.weather.tod = play.tod; play = null; } A.sfx.mix = null; A.sfx.applyVol(); C.spots = [];
  }
  /* ندخل عالم بوضع التأمّل. here = من الاستراحة وأنت تلعب: اللعب ينركن، وتكمل بنفس المكان */
  C.go = (id, here) => {
    ui(); if (A.loading) return; if (!A.started) { C.boot = true; C.fresh = true; A.start(); setTimeout(() => C.go(id), 340); return; }
    if (A.net.on) { A.say('التأمّل لك لحالك الحين: اطلع من اللعب المشترك أول'); return; }
    const from = A.worldId, was = C.on, p = me(); let at = null;
    if (here && p) at = { pos: (p.onGround || p.state === 'swim' ? p.pos : A.checkpoint ? A.checkpoint.pos : p.pos).clone(), yaw: p.yaw, cy: A.cam.yaw };
    A.pauseOff();
    C.pre = () => {
      if (!was && C.played()) A.park(); begin(); A.loadWorld(id, was ? from : null);
      if (at) { A.place(at.pos.add(new V(0, 0.05, 0)), at.yaw); A.cam.yaw = at.cy; safe = []; }
    };
    A.goWorld(id, from);
  };
  C.played = () => A.started && !C.fresh; /* من شاشة البداية مباشرة: ما فيه لعب نركنه */
  /* نرجع للعب: لو فيه لعب مركون نكمله بنفس الثانية، وإلا نبدأ العالم اللي أنت فيه */
  C.toPlay = () => {
    if (!C.on || A.loading) return; const id = A.worldId, parked = A.parked(); A.pauseOff();
    C.pre = () => { end(); C.held = true; if (parked) A.unpark(); else A.loadWorld(id, null); };
    A.goWorld(parked || id, id);
  };
  /* اللعب واقف من ضغطة الزر لين تنفتح الشاشة: ما يضربك أحد وأنت ما تشوف */
  C.hold = (ld) => { if (C.pre) return true; if (C.held && !ld) C.held = false; return !!C.held; };
  C.take = () => { const f = C.pre; C.pre = null; return f; };
  C.tip = () => TIPS[Math.floor(Math.random() * TIPS.length)];
  C.parked = () => A.parked();
  C.playLabel = () => { const k = A.parked(); return k && k !== A.worldId ? 'ارجع للعبك' : 'العب هنا'; };

  /* ---------- بناء العالم ---------- */
  C.save = (S) => { const c = JSON.parse(JSON.stringify(S)); c._calm = true; return c; };
  C.build = (K, l, id, S, W) => {
    calmKit(K, l); const body = document.body, before = new Set(body.children), cls = new Set(body.classList), add = window.addEventListener;
    /* مفاتيح العالم (كيبورد) ما تنربط بالتأمّل، ولوحاته ما تبان */
    window.addEventListener = function (t, ...r) { if (/^key/.test(t)) return undefined; return add.call(this, t, ...r); };
    l.starsOf = () => null; l.hits = 0;
    let cfg; try { cfg = (id === 'w13' ? W.vexplore : W[id])(K, l, S); } finally { delete window.addEventListener; if (window.addEventListener !== add) window.addEventListener = add; }
    for (const n of [...body.children]) if (!before.has(n)) n.classList.add('calmOff'); for (const k of [...body.classList]) if (!cls.has(k) && PLAY_CLS.test(k)) body.classList.remove(k);
    l.dom = [...body.children].filter((n) => !before.has(n)); empty(l); cfg.fly = true;
    if (!l.photo) addPhotoMode(l, { title: (A.NAMES[id] || cfg.name || '').replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '').trim(), calm: true }); for (const n of ['phUI', 'phPrev']) { const e = document.getElementById(n); if (e) e.classList.remove('calmOff'); }
    C.spots = (SPOTS[id] || []).map(([x, y, z, yaw, name, kind]) => ({ pos: new V(x, y, z), yaw, name, kind: kind || 'sit' })); if (!C.spots.length) C.spots = autoSpots(l, cfg.spawn);
    clearRugs(l, C.spots); l.calmSeats = addSeats(l, C.spots); C.last = -1; safe = []; falls = 0; bb = null; cz = 0; ci = -1;
    /* البداية: جنب أول مكان راحة، ووجهك على المنظر (الساحة من نصها) */
    if (id !== 'hub' && SPOTS[id]) { const s = C.spots[0], f = new V(Math.sin(s.yaw), 0, Math.cos(s.yaw)); cfg.spawn = { pos: s.pos.clone().addScaledVector(f, -1.5).add(new V(0, 0.06, 0)), yaw: s.yaw }; if (!ground(l, cfg.spawn.pos)) cfg.spawn.pos.copy(s.pos).y += 0.06; }
    return cfg;
  };
  const ground = (l, p) => (l.boxes || []).some((b) => b.active !== false && p.x > b.min.x && p.x < b.max.x && p.z > b.min.z && p.z < b.max.z && Math.abs(b.max.y - p.y) < 0.4) || !!(l.terrain && Math.abs(l.terrain.h(p.x, p.z) - p.y) < 0.6);
  C.loaded = () => { C.fresh = false; C.drift = null; fx = null; look = null; blend = null; C.dark = 0; fadeEl.style.opacity = 0; document.body.classList.remove('calmDrift'); /* عالم جديد: ما يبقى شي من أماكن العالم القديم */ if (L().calmSat && L().setSat) L().setSat(L().calmSat); clockTod(pref.tod); limits(); paint(); A.cam.pitch = 0.2; C.poke(true); nameFor(A.NAMES[A.worldId] || A.cfg.name); };

  /* ---------- الوقت والطقس ---------- */
  function clockTod(t) { const c = clockOf(); if (!c) return; A.weather.tod = 'auto'; c.calmTod = t; if (t !== 'auto') c.t = c.at[t]; }
  const todTo = (t) => { pref.tod = t; keep(); dip(() => { if (clockOf()) clockTod(t); else { A.weather.tod = t; A.applyWeather(); } paint(); }); if (!clockOf()) A.weather.tod = t; else clockOf().calmTod = t; paint(); };
  const wxTo = (w) => { pref.wx = w; keep(); A.weather.wx = w; paint(); dip(() => { A.applyWeather(); paint(); }); };
  const step = (arr, v) => arr[(arr.findIndex((x) => x[0] === v) + 1) % arr.length][0];
  C.cycleTod = () => { if (noSky()) return; click(); todTo(step(TOD, todNow())); }; C.cycleWx = () => { if (noSky()) return; click(); wxTo(step(WX, A.weather.wx)); };
  C.pickTod = (v) => { if (TOD.some((t) => t[0] === v)) todTo(v); }; C.pickWx = (v) => wxTo(v);
  C.photo = () => { const l = L(); if (l && l.photo && !l.photo.on && !vr()) { stand(); l.photo.enter(); } };
  const click = () => { try { A.sfx.tone(620, 590, 0.09, 'sine', 0.035); } catch (e) { /* الصوت ما بدأ */ } };

  /* ---------- سواد قصير ناعم بين مشهدين (بالنظارة: نغمض بالعدسة) ---------- */
  function dip(fn) { if (fx) { if (fx.fn) { const f = fx.fn; fx.fn = null; f(); } } fx = { t: 0, fn }; }
  function dipTick(dt) {
    if (!fx) return; fx.t += dt / FADE; if (fx.t >= 1 && fx.fn) { const f = fx.fn; fx.fn = null; f(); if (!fx) return; fx.t = 1; }
    const k = fx.t < 1 ? ss(fx.t) : 1 - ss(fx.t - 1.12); if (!C.asleep) fadeEl.style.opacity = k.toFixed(3); C.dark = k; if (fx.t >= 2.12) { fx = null; fadeEl.style.opacity = 0; C.dark = 0; }
  }

  /* ---------- 🧘 اجلس وانسدح ---------- */
  const inAir = (p) => p.state !== 'ground' || !p.onGround;
  C.sit = (spot, kind) => {
    const p = me(); if (!p || p.driving || p.riding || (!spot && inAir(p))) return false; const k = kind || 'sit', yaw = spot ? spot.yaw : p.rest ? p.yaw : A.cam.yaw;
    p.rest = { kind: k, spot: spot || null, t: 0, from: p.pos.clone(), to: (spot ? spot.pos : p.pos).clone(), y0: p.yaw, yaw, cy: A.cam.yaw, still: true }; if (spot) p.rest.to.y += 0.04; p.vel.set(0, 0, 0); p.prone = false; look = k === 'lie' ? { yaw, pitch: 0.95, t: 0 } : null; if (k === 'lie') blendIn(1.5); if (spot) { C.last = C.spots.indexOf(spot); if (A.VR.phone) A.cam.yaw = yaw; } /* بالنظارة: غمضة وتصير قدّام المنظر (ما ندوّر الدنيا) */
    try { A.sfx.S('cloth', 0.28, { rate: 0.8 }); } catch (e) { /* بدون صوت */ } C.rest = p.rest; paint(); return true;
  };
  function dropRest(q) { const p = me(); if (p && p.rest) { if (look && !q) blendIn(0.9); p.rest = null; } look = null; C.rest = null; if (!q) paint(); }
  const stand = () => dropRest();
  C.stand = stand;
  C.sitKey = () => { const p = me(); if (p.rest) { stand(); return; } const s = nearSpot(2.2); C.sit(s, s ? s.kind : 'sit'); };
  C.lieKey = () => { const p = me(); if (p.rest && p.rest.kind === 'lie') { const s = p.rest.spot; C.sit(s, 'sit'); p.rest.t = 0.5; blendIn(0.9); return; } C.sit((p.rest && p.rest.spot) || nearSpot(2.2), 'lie'); };
  const nearSpot = (r) => { const p = me(); let b = null, d0 = r; for (const s of C.spots) { const d = Math.hypot(s.pos.x - p.pos.x, s.pos.z - p.pos.z); if (d < d0 && Math.abs(s.pos.y - p.pos.y) < 1.6) { d0 = d; b = s; } } return b; };
  /* المكان الجاي: سواد خفيف، وتصير واقف عنده */
  C.next = (i) => {
    const n = C.spots.length; if (!n) return; let k = i; if (k == null) { if (C.last < 0) { const s = nearSpot(3); C.last = s ? C.spots.indexOf(s) : -1; } k = (C.last + 1) % n; } const s = C.spots[k], sitting = !!me().rest, kind = s.kind; C.last = k; click();
    dip(() => { dropRest(true); goTo(s); if (sitting) { C.sit(s, kind); me().rest.t = 9; blend = null; } nameFor(s.name); paint(); });
  };
  function goTo(s) { const f = new V(Math.sin(s.yaw), 0, Math.cos(s.yaw)), q = s.pos.clone().addScaledVector(f, -1.5); q.y += 0.06; A.place(ground(L(), q) ? q : s.pos.clone().add(new V(0, 0.06, 0)), s.yaw); A.cam.yaw = s.yaw; A.cam.pitch = 0.16; A.camSnap(); }
  function nameFor(t) { if (!nameEl) return; if (vr()) { C.tell(String(t || '').replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '').trim()); return; } nameEl.textContent = String(t || '').replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '').trim(); nameEl.classList.add('on'); clearTimeout(nameFor.t); nameFor.t = setTimeout(() => nameEl.classList.remove('on'), 3600); }

  /* ---------- ✋ وش جنبك ---------- */
  function scan() {
    const p = me(), l = L(), q = p.pos; if (p.rest) return { k: 'up', label: 'قم' }; if (p.driving) return { k: 'car', label: 'انزل' };
    for (const U of l.usables || []) if (U.calm && !U.off && Math.hypot(U.pos.x - q.x, U.pos.z - q.z) < U.r && Math.abs(U.pos.y - q.y) < 1.6) return { k: 'use', U, label: String(U.label).replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '').trim() };
    const s = nearSpot(1.9); if (s) return { k: 'spot', s, label: s.kind === 'lie' ? 'انسدح' : 'اجلس' };
    for (const P of l.portals || []) { const d = Math.hypot(P.pos.x - q.x, P.pos.z - q.z); if (d < 2.5 && Math.abs(P.pos.y - q.y) < 2.5 && A.NAMES[P.to] && !['dojo', 'vtrain'].includes(P.to)) return P.active ? { k: 'gate', P, label: P.to === 'hub' ? 'ارجع للساحة' : 'ادخل «' + A.NAMES[P.to].replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '').trim() + '»' } : { k: 'shut', label: 'ينفتح باللعب' }; }
    const c = A.cars.list.length ? A.cars.nearest(q, 3.3) : null; if (c && !c.noEnter && !c.driver && !c.puppet) return { k: 'car', c, label: 'اركب السيارة' };
    return null;
  }
  C.act = () => {
    const p = me(), n = scan(); if (!n) { if (!inAir(p)) C.sit(null, 'sit'); return; }
    if (n.k === 'up') stand(); else if (n.k === 'use') n.U.use(); else if (n.k === 'spot') C.sit(n.s, n.s.kind); else if (n.k === 'gate') { A.sfx.portal && A.sfx.portal(); C.go(n.P.to); }
    else if (n.k === 'car') { if (p.driving) A.cars.exit(p); else A.cars.enter(n.c, p); }
  };
  /* زر اللمس يقول وش يسوي */
  C.actLabel = () => (C.near ? C.near.label : 'اجلس');

  /* ---------- 🎮 اليد والكيبورد ---------- */
  C.pad = (b, R, edge, fly) => {
    if (b(0) || b(1) || b(2) || b(3) || b(4) || b(5) || b(8) || b(12) || b(13) || b(14) || b(15) || Math.hypot(R.lx, R.ly) > 0.15 || Math.hypot(R.rx, R.ry) > 0.15 || R.lt > 0.2 || R.rt > 0.2) C.poke();
    if (edge('cLie', b(2)) && !swallow) C.lieKey(); if (edge('cTod', b(4)) && !swallow) C.cycleTod(); if (edge('cWx', b(5)) && !swallow) C.cycleWx(); if (edge('cSlp', b(14)) && !swallow) C.cycleSleep(); if (edge('cNxt', b(13)) && !swallow) C.next(); if (edge('cDn', b(1)) && !swallow && me().rest) stand();
    return { gj: b(0) || (fly && R.rt > 0.3), gr: (fly && (b(1) || R.lt > 0.3)), gx: b(3), gfly: b(12), grun: b(10) };
  };
  C.keys = (k, edge) => {
    if (edge('kLie', !!(k.KeyX || k.KeyC)) && !swallow) C.lieKey(); if (edge('kTod', !!k.KeyT) && !swallow) C.cycleTod(); if (edge('kWx', !!k.KeyG) && !swallow) C.cycleWx(); if (edge('kNxt', !!k.KeyN) && !swallow) C.next(); if (edge('kPho', !!k.KeyO) && !swallow) C.photo(); if (edge('kSlp', !!k.KeyM) && !swallow) C.cycleSleep();
  };
  /* بعد ما ينقرا الإدخال: نشيل أزرار اللعب، والجالس يقوم أول ما يمشي أو ينط */
  C.input = (inp) => {
    inp.atkP = inp.spP = inp.aimP = inp.throwP = inp.proneP = inp.ropeP = inp.rollP = false; const p = me(), fly = p.state === 'fly' || p.state === 'swim' || p.state === 'glide'; if (!fly) inp.rollH = false;
    const m = Math.hypot(inp.ix, inp.iy); if (m > 0.12 || inp.jumpP || inp.actP || inp.flyP || inp.runP) C.poke();
    if (C.drift || swallow > 0 || C.asleep || C.dark > 0.5) { Object.assign(inp, { mx: 0, mz: 0, ix: 0, iy: 0, jumpP: false, jumpH: false, rollH: false, actP: false, flyP: false, runP: false }); return; }
    if (p.rest) { if ((m > 0.45 && p.rest.t > 0.5) || inp.jumpP || inp.flyP) { if (!(inp.flyP)) inp.jumpP = false; stand(); } else { inp.mx = inp.mz = inp.ix = inp.iy = 0; inp.runP = false; } inp.jumpH = false; }
  };
  /* أي لمسة أو زر: ترجع الأزرار، ولو الكاميرا تتمشّى يرجع لك التحكم فوراً */
  C.poke = (q) => { C.idle = 0; showT = HUD; if (C.quiet) { C.quiet = false; document.body.classList.remove('calmQuiet'); } if (q === true) return; if (C.asleep) { C.wake(); return; } if (C.drift) { stopDrift(); swallow = 0.25; } };

  /* ---------- كل خطوة لعب ---------- */
  function limits() {
    const l = L(), b = new THREE.Box3(); for (const o of l.boxes || []) if (o.active !== false && o.max.x - o.min.x < 2000) { b.expandByPoint(o.min); b.expandByPoint(o.max); } if (l.terrain) { const t = l.terrain, h = t.half || t.size / 2 || 190; b.expandByPoint(new V(-h, -20, -h)); b.expandByPoint(new V(h, 60, h)); }
    if (b.isEmpty()) b.setFromCenterAndSize(me().pos, new V(200, 60, 200)); bb = b;
  }
  /* فيه أرض قريبة تحتك؟ (٢٦ م. ولو كنت طاير ونزلت: أي أرض) */
  const under = (p) => { const l = L(), lo = p.y - (flew ? 1e9 : 26); if (l.terrain && l.terrain.h(p.x, p.z) > lo) return true; if (A.G.waterAt(new V(p.x, p.y, p.z))) return true; for (const b of l.boxes) if (b.active !== false && p.x > b.min.x && p.x < b.max.x && p.z > b.min.z && p.z < b.max.z && b.max.y < p.y + 0.5 && b.max.y > lo) return true; for (const w of l.waters || []) if (p.x > w.x0 && p.x < w.x1 && p.z > w.z0 && p.z < w.z1 && w.y0 < p.y && w.y1 > lo) return true; return false; };
  C.fall = () => {
    if (fx && fx.fn) return; falls++; const s = safe.length && falls < 4 ? safe[0] : null; if (falls >= 4) falls = 0;
    dip(() => { dropRest(true); if (s) { A.place(s.p.clone().add(new V(0, 0.05, 0)), s.yaw); A.camSnap(); } else { const p = me().pos; let b = null, d0 = 1e9; for (const q of C.spots) { const d = q.pos.distanceToSquared(p); if (d < d0) { d0 = d; b = q; } } if (b) goTo(b); else A.place(A.cfg.spawn.pos.clone(), A.cfg.spawn.yaw); } safe = []; fallT = 0; });
  };
  let chk = 0, flew = false;
  C.logic = (dt) => {
    const l = L(), p = me(), q = p.pos; if (!l) return; p.hp = p.maxHp; p.inv = 0;
    { const c = clockOf(); if (c && c.calmTod && c.calmTod !== 'auto') c.t = c.at[c.calmTod]; } /* اخترت وقت؟ يثبت عليه. «وقت المكان» يمشي لحاله */
    { const r = p.rest, i = r && r.spot ? C.spots.indexOf(r.spot) : -1, k = ss(p.restL || 0); if (i >= 0 && (k > 0 || cz)) { cz = k; ci = i; l.calmSeats.cushion(i, -0.72 * k, 1 - 0.35 * k); } else if (cz && ci >= 0 && !r) { cz = k; l.calmSeats.cushion(ci, -0.72 * k, 1 - 0.35 * k); } }
    if (p.rest) { const r = p.rest; r.t += dt; const k = ss(r.t / 0.9); q.lerpVectors(r.from, r.to, k); p.yaw = r.y0 + dA(r.y0, r.yaw) * k; p.vel.set(0, 0, 0); if (r.spot && r.t < 1.7 && !look && !C.drift && !vr()) A.cam.yaw = r.cy + dA(r.cy, r.yaw) * ss(r.t / 1.6); }
    /* حد العالم: نسمة تردّك بهدوء (بدون رسالة) */
    if (bb) { const m = 42, f = (a, lo, hi) => (a < lo - m ? lo - m - a : a > hi + m ? hi + m - a : 0), k = Math.min(1, dt * 1.6); q.x += f(q.x, bb.min.x, bb.max.x) * k; q.z += f(q.z, bb.min.z, bb.max.z) * k; const top = bb.max.y + 70; if (q.y > top) { q.y += (top - q.y) * k; if (p.vel.y > 0) p.vel.y *= 1 - k; } }
    /* آخر مكان آمن، والطيحة = سواد ناعم ورجوع */
    if ((safeT -= dt) <= 0) { safeT = 0.6; const g = p.ground; if (p.onGround && p.state === 'ground' && !p.driving && !p.rest && !(g && (g.move || g.kind === 'move' || g.sink || g.crumble))) { safe.push({ p: q.clone(), yaw: p.yaw }); if (safe.length > 5) safe.shift(); } }
    if (p.state === 'fly' || p.state === 'glide') flew = true; else if (p.onGround || p.state === 'swim') flew = false;
    if (p.state === 'air' && p.vel.y < -6) { if ((fallT += dt) > 0.5) { fallT = 0.2; if (!under(q)) C.fall(); } } else fallT = 0; if (p.onGround && p.state === 'ground' && (chk += dt) > 30) { chk = 0; falls = 0; }
    /* الأبواب تنفتح لك */
    for (const D of l.doors || []) { const near = Math.hypot(D.pos.x - q.x, D.pos.z - q.z) < 2.4 && Math.abs(D.pos.y - q.y) < 2, was = D.open; D.open += ((near ? 1 : 0) - D.open) * Math.min(1, dt * 5); if (was < 0.05 && D.open >= 0.05) A.sfx.door(true, D.pos); D.b.mesh.position.y = D.base + D.open * (D.h - 0.15); D.b.active = D.open < 0.55; }
    if (l.snowMesh) l.snowMesh.position.set(q.x, q.y - 4, q.z); if (l.rainMesh) { l.rainMesh.position.set(q.x, q.y - 4, q.z); l.rainMesh.visible = !A.weather.custom && !A.cam.roof && !A.underRoof(); }
    /* الرعد بعيد وناعم، وبدون ومضة بعينك */
    if (A.effCfg && A.effCfg.storm && (gustT -= dt) < 0) { gustT = 22 + Math.random() * 26; try { A.sfx.noise(3.2, 95, 0.5, 0.07, 'lowpass'); } catch (e) { /* بدون صوت */ } }
    const n = scan(), lb = n ? n.label : ''; C.near = n; A.prompt(C.drift || p.rest ? '' : lb);
  };

  /* ---------- كل إطار (حتى بالاستراحة) ---------- */
  C.tick = (dt, playing) => {
    if (!C.on) return; if (C.asleep) { padWake(); return; } dipTick(dt); swallow = Math.max(0, swallow - dt); const hide = playing && !vr() && showT <= 0 && !document.body.classList.contains('photoMode');
    if (playing) showT -= dt; if (hide !== C.quiet) { C.quiet = hide; document.body.classList.toggle('calmQuiet', hide); } document.body.classList.toggle('m-swim', !!me() && me().state === 'swim');
    if (playing && !A.loading) { C.idle += dt; const ph = document.body.classList.contains('photoMode'); if (ph || vr()) C.idle = 0; if (!C.drift && C.idle > IDLE && C.spots.length && !C.asleep && !me().driving && me().state !== 'fly') startDrift(); if (C.drift) driftTick(dt); }
    if (vr() && C.drift) stopDrift(); /* بالنظارة الكاميرا ما تتحرك لحالها أبداً */
    if (C.sleep) { C.sleep.left -= dt; const k = clamp(C.sleep.left / 60, 0, 1), m = Math.ceil(C.sleep.left / 60); if (m !== C.sleep.m) { C.sleep.m = m; paint(); } if (A.sfx.mix && k < 1) { A.sfx.mix.all = k * k; A.sfx.applyVol(); } if (k < 1 && !fx) fadeEl.style.opacity = ((1 - k) * 0.96).toFixed(3); C.dark = Math.max(fx ? C.dark || 0 : 0, k < 1 ? 1 - k : 0); if (C.sleep.left <= 0) night(); }
  };
  /* ---------- 🌙 مؤقّت النوم ---------- */
  C.cycleSleep = (v) => { const now = C.sleep ? C.sleep.n : 0, n = v != null ? v : SLEEP[(SLEEP.indexOf(now) + 1) % SLEEP.length]; C.sleep = n ? { n, left: n * 60, m: n } : null; if (A.sfx.mix) { A.sfx.mix.all = 1; A.sfx.applyVol(); } if (!fx && fadeEl) fadeEl.style.opacity = 0; click(); nameFor(n ? 'ينام المكان بعد ' + AR(n) + ' دقيقة' : 'مؤقّت النوم طافي'); paint(); };
  function night() { C.sleep = null; C.asleep = true; padHeld = true; C.dark = 1; stopDrift(true); nightEl.classList.add('on'); clearTimeout(night.t); night.t = setTimeout(() => nightEl.classList.add('deep'), 9000); /* الغرفة مظلمة: حتى الكلام يخفت */ document.body.classList.add('calmSleep'); A.holdAudio(true); try { window.KeepAwake && window.KeepAwake.off(); } catch (e) { /* ما كان شغّال */ } try { document.exitFullscreen && document.fullscreenElement && document.exitFullscreen().catch(() => {}); } catch (e) { /* ما كان ملء الشاشة */ } }
  /* أي زر باليد يصحّي المكان (اللعبة واقفة وقت النوم، فنقرا اليد هنا) */
  let padHeld = true; function padWake() { let d = false; const l = navigator.getGamepads ? navigator.getGamepads() : []; for (const q of l) if (q && q.connected !== false) for (const b of q.buttons) if (b.pressed || b.value > 0.5) { d = true; break; } if (d && !padHeld) C.wake(); padHeld = d; }
  C.wake = () => { if (!C.asleep) return; clearTimeout(night.t); C.asleep = false; C.dark = 0; swallow = 0.4; nightEl.classList.remove('on', 'deep'); document.body.classList.remove('calmSleep'); fadeEl.style.opacity = 0; if (A.sfx.mix) { A.sfx.mix.all = 1; A.sfx.applyVol(); } A.holdAudio(false); C.poke(true); paint(); };

  /* ---------- 🎥 الكاميرا لحالها بين الأماكن ---------- */
  function startDrift() {
    const p = me(), c = A.cam; C.drift = { t: 0, n: 0, home: { pos: p.pos.clone(), yaw: p.yaw, rest: p.rest ? { ...p.rest, from: p.rest.from.clone(), to: p.rest.to.clone() } : null, look, cy: c.yaw, cp: c.pitch }, s: { pos: p.pos.clone(), yaw: p.rest ? p.rest.yaw : c.yaw, name: '' }, side: 1, k: 1 };
    C.drift.order = C.spots.map((s, i) => i).sort((a, b) => C.spots[a].pos.distanceToSquared(p.pos) - C.spots[b].pos.distanceToSquared(p.pos)).filter((i) => C.spots[i].pos.distanceTo(p.pos) > 3); if (!C.drift.order.length) C.drift.order = [0];
    document.body.classList.add('calmDrift'); look = null; fit(C.drift); blendIn(2.4);
  }
  const shotPos = (D, k, out) => { const s = D.s, fx0 = Math.sin(s.yaw), fz = Math.cos(s.yaw), b = (3.1 + 1.3 * k) * D.k, r = D.side * (1.55 - 1.5 * k) * D.k; return out.set(s.pos.x - fx0 * b - fz * r, s.pos.y + 1.15 + 0.55 * k, s.pos.z - fz * b + fx0 * r); };
  const ray = new THREE.Raycaster(), t0 = new V(), t1 = new V(), qt = new THREE.Quaternion(), m4 = new THREE.Matrix4();
  const fitK = (D) => { D.k = 1; let k = 1; const from = t0.copy(D.s.pos); from.y += 1.1; for (const e of [0, 0.5, 1]) { shotPos(D, e, t1).sub(from); const len = t1.length(); ray.set(from, t1.normalize()); ray.far = len + 0.3; const h = ray.intersectObjects(L().camMeshes, false)[0]; if (h) k = Math.min(k, Math.max(0.35, (h.distance - 0.35) / len)); } return k; };
  /* جدار وراك؟ نجرّب الجهة الثانية ونأخذ الأوسع */
  function fit(D) { let k = fitK(D); if (k < 0.9) { D.side = -D.side; const q = fitK(D); if (q > k + 0.05) k = q; else D.side = -D.side; } D.k = k; }
  function driftTick(dt) {
    const D = C.drift; if (fx && fx.fn) return; D.t += dt; if (D.t < (D.n ? SHOT : SHOT * 1.3)) return;
    const i = D.order[D.n % D.order.length]; D.n++; dip(() => { if (!C.drift) return; const s = C.spots[i], p = me(); D.t = 0; D.s = s; D.side = -D.side; dropRest(true); A.place(s.pos.clone(), s.yaw); C.sit(s, 'sit'); p.rest.t = 9; p.restK = 1; blend = null; fit(D); });
  }
  function stopDrift(q) {
    const D = C.drift; if (!D) return; C.drift = null; document.body.classList.remove('calmDrift'); if (fx) { fx = null; fadeEl.style.opacity = 0; C.dark = 0; } const p = me(); if (!p) return;
    if (D.n || q) { dropRest(true); A.place(D.home.pos, D.home.yaw); } if (D.home.rest && !q) { p.rest = C.rest = D.home.rest; p.rest.t = 9; p.restK = 1; look = D.home.look; } A.cam.yaw = D.home.cy; A.cam.pitch = D.home.cp; A.camSnap(); blend = null; if (!q) { fx = { t: 1.12, fn: null }; paint(); }
  }
  function blendIn(sec) { const c = A.camera; blend = { t: 0, d: sec, p: c.position.clone(), q: c.quaternion.clone() }; }
  C.camera = (dt) => {
    if (vr()) return false; const c = A.camera, D = C.drift, p = me();
    if (D) { const k = ss(D.t / (D.n ? SHOT : SHOT * 1.3) * 0.96 + 0.02), s = D.s; shotPos(D, k, c.position); if (L().terrain) c.position.y = Math.max(c.position.y, L().terrain.h(c.position.x, c.position.z) + 0.5); t1.set(s.pos.x + Math.sin(s.yaw) * 6, s.pos.y + 1.25 + 0.25 * k, s.pos.z + Math.cos(s.yaw) * 6); m4.lookAt(c.position, t1, UP); c.quaternion.setFromRotationMatrix(m4); mixBlend(dt); return true; }
    if (look && p.rest) { /* منسدح: عينك جنب راسك وتطالع السما، واللف بإصبعك */
      const a = A.cam; look.t += dt; look.yaw -= a.dx * 0.004; look.pitch = clamp(look.pitch - a.dy * 0.003, -0.1, 1.45); if (a.dx || a.dy) a.dx = a.dy = 0; const y = p.rest.yaw, sw = Math.sin(look.t * 0.5) * 0.012; c.position.set(p.pos.x - Math.sin(y) * 1.15, p.pos.y + 0.62 + sw, p.pos.z - Math.cos(y) * 1.15); const cp = Math.cos(look.pitch); t1.set(c.position.x + Math.sin(look.yaw) * cp, c.position.y + Math.sin(look.pitch), c.position.z + Math.cos(look.yaw) * cp); m4.lookAt(c.position, t1, UP); c.quaternion.setFromRotationMatrix(m4); a.yaw = look.yaw; mixBlend(dt); return true; }
    return false;
  };
  function mixBlend(dt) { if (!blend) return; blend.t += dt / blend.d; if (blend.t >= 1) { blend = null; return; } const k = ss(blend.t), c = A.camera; c.position.lerpVectors(blend.p, c.position, k); c.quaternion.copy(qt.copy(blend.q).slerp(c.quaternion, k)); }
  C.after = (dt) => { if (blend && !vr()) mixBlend(dt); };
  C.dev = { addSeats, shotPos, fit }; C.WX = WX.map((w) => [w[0], w[1]]); C.TOD = TOD.map((t) => [t[0], t[1]]); C.todNow = todNow; C.wx = () => A.weather.wx; C.ui = ui; C.end = end; C.begin = begin; C.nearSpot = nearSpot; C.IDLE = IDLE; C.goTo = goTo; C.dip = dip;
  return C;
}
