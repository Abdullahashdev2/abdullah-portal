// 🌍 «أرض تحت الغيم» (المرحلة 60.4): تحت بحر الغيم أرض كاملة: تلال وغابات ونهر، وجبال حولها، وحيوانات تعيش فيها.
// تنزل لها بالطيران (أو تطيح من الساحة)، وترجع فوق بـ«عمود الرجوع» (تيار هوا كبير يوصلك جنب الساحة).
// فيها ٥ «ألواح قديمة» 🗿 مخبّاة بأماكن مميّزة: الشجرة العملاقة، الدائرة الحجرية، ورا الشلال، القرية المهجورة، وقمة الإبرة.
import * as THREE from 'three';
import { addAnimals } from './animals.js';
const V = THREE.Vector3;
export const BASE = -150; /* مستوى الأرض */
const WY = BASE - 3.6, EXT = 540, CLOUD = -42;
const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/* أماكن الأشياء المميّزة */
const TREE = { x: -95, z: 70 }, RING = { x: 150, z: -115 }, VILLAGE = { x: 205, z: 150 };
const MESAS = [{ x: -210, z: -170, r: 34, h: 46 }, { x: 40, z: -360, r: 13, h: 104 }, { x: -300, z: 120, r: 26, h: 30 }, { x: 300, z: -40, r: 22, h: 38 }];
const FALL = MESAS[0], SPIRE = MESAS[1];
const riverZ = (x) => 70 * Math.sin(x * 0.0065 + 0.8) + 25 * Math.sin(x * 0.017);

export function heightAt(x, z) {
  let h = BASE + 6 * Math.sin(x * 0.013 + 1.3) * Math.cos(z * 0.011) + 3.5 * Math.sin(x * 0.031 + z * 0.024) + 1.6 * Math.sin(x * 0.07 - z * 0.05);
  const dr = z - riverZ(x); h -= 10 * Math.exp(-(dr * dr) / (2 * 13 * 13));
  const r = Math.hypot(x, z), a = Math.atan2(x, z); h += sstep(330, 480, r) * (75 + 25 * Math.sin(a * 7) + 14 * Math.sin(a * 13 + 1));
  for (const m of MESAS) { const d = Math.hypot(x - m.x, z - m.z); if (d < m.r + 4) h = Math.max(h, BASE + m.h * sstep(m.r + 4, m.r, d)); } /* هضبة بجرف حاد */
  /* حول الشجرة والقرية والدائرة: أرض مستوية */
  for (const p of [TREE, RING, VILLAGE]) { const d = Math.hypot(x - p.x, z - p.z); if (d < 30) h += (BASE + 1 - h) * sstep(30, 18, d); }
  return h;
}

export function addSkyBelow(K, L, S, lite) {
  S.landT = S.landT || {};
  /* ⛰️ الأرض: شبكة وحدة بألوان (عشب، رمل جنب النهر، صخر بالمنحدرات، ثلج فوق) = رسمة وحدة */
  const N = lite ? 120 : 170, g = new THREE.PlaneGeometry(EXT * 2, EXT * 2, N, N); g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color();
  const grass = [new THREE.Color(0x4f7a2e), new THREE.Color(0x6b8f3a), new THREE.Color(0x3f6b2a)], sand = new THREE.Color(0xc9b48a), rock = new THREE.Color(0x7c7066), snow = new THREE.Color(0xf1f5f9);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), h = heightAt(x, z); pos.setY(i, h);
    const sl = Math.hypot(heightAt(x + 2, z) - heightAt(x - 2, z), heightAt(x, z + 2) - heightAt(x, z - 2)) / 4, n = 0.5 + 0.5 * Math.sin(x * 0.05) * Math.sin(z * 0.043 + 1);
    c.copy(grass[0]).lerp(grass[1], n).lerp(grass[2], 0.5 + 0.5 * Math.sin(x * 0.11 + z * 0.09) > 0.8 ? 0.6 : 0);
    if (h < WY + 1.6) c.lerp(sand, sstep(WY + 1.6, WY + 0.3, h));
    if (sl > 0.55) c.lerp(rock, sstep(0.55, 1.1, sl));
    if (h > BASE + 60) c.lerp(rock, 0.6).lerp(snow, sstep(BASE + 95, BASE + 125, h));
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const gm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 }); gm.userData.own = true;
  const land = new THREE.Mesh(g, gm); land.receiveShadow = true; land.userData.nobatch = true; land.userData.keepVis = true; L.add(land);
  L.terrain = { h: heightAt, box: { active: true, terrain: true, delta: new V(), min: new V(-1e5, -1e5, -1e5), max: new V(1e5, 1e5, 1e5), ledge: false, run: false } };
  /* 🌊 النهر: سطح ماء واحد، والسباحة تشتغل بالنهر */
  const wm = new THREE.MeshStandardMaterial({ color: 0x2b6f8c, roughness: 0.12, metalness: 0.15, transparent: true, opacity: 0.88 }); wm.userData.own = true;
  const water = new THREE.Mesh(new THREE.PlaneGeometry(EXT * 2, EXT * 2), wm); water.rotation.x = -Math.PI / 2; water.position.y = WY; water.userData.nobatch = true; water.userData.keepVis = true; L.add(water);
  L.waters = (L.waters || []).concat([{ x0: -EXT, x1: EXT, z0: -EXT, z1: EXT, y0: BASE - 30, y1: WY }]);

  /* 🌳 الغابات: شجر حقيقي قريب منك (نفس نظام العوالم) */
  const R = (() => { let s = 777; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const trees = [], GREENS = [0x4ade80, 0x22c55e, 0x86efac, 0x65a30d, 0xf59e0b];
  const okTree = (x, z) => { const h = heightAt(x, z); if (h < WY + 1.2 || h > BASE + 40 || Math.hypot(x, z) > 330) return false; for (const p of [TREE, RING, VILLAGE]) if (Math.hypot(x - p.x, z - p.z) < 26) return false; return Math.abs(heightAt(x + 2, z) - h) < 1.6; };
  [[-40, -60], [60, 90], [-160, -40], [120, 10], [-30, 200], [-200, 230], [230, -200], [-120, -250], [90, 250]].forEach(([fx, fz]) => {
    for (let i = 0; i < (lite ? 12 : 18); i++) { const a = R() * 6.28, d = Math.sqrt(R()) * 38, x = fx + Math.cos(a) * d, z = fz + Math.sin(a) * d; if (!okTree(x, z)) continue; const s = 1.1 + R() * 0.9, y = heightAt(x, z); K.tree({ x, y, z, s, color: GREENS[Math.floor(R() * (R() < 0.15 ? 5 : 4))] }); trees.push({ k: 1, x, y, z, s }); }
  });

  /* 🌲 الشجرة العملاقة: جذع ٨٠ م يطلع لين قرب الغيم، وفوقها منصة تنزل عليها */
  const ty = BASE + 1, bark = new THREE.MeshStandardMaterial({ color: 0x5b4130, roughness: 0.95 }), leaf = new THREE.MeshStandardMaterial({ color: 0x3f7d32, roughness: 0.85 });
  bark.userData.own = leaf.userData.own = true;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 6.5, 80, 14), bark); trunk.position.set(TREE.x, ty + 40, TREE.z); trunk.castShadow = true; L.add(trunk);
  K.plat({ x: TREE.x, y: ty + 80, z: TREE.z, w: 7, d: 7, h: 80, rock: false, hidden: true }).active = true;
  [[0, 22, 1.2], [1.9, 34, 1], [3.6, 46, 0.9], [5.2, 58, 0.8]].forEach(([a, y, s]) => {
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.9 * s, 1.5 * s, 18 * s, 8), bark); br.position.set(TREE.x + Math.sin(a) * 8 * s, ty + y + 3, TREE.z + Math.cos(a) * 8 * s); br.rotation.set(Math.cos(a) * 1.1, 0, -Math.sin(a) * 1.1); L.add(br);
    const bl = new THREE.Mesh(new THREE.IcosahedronGeometry(7 * s, 1), leaf); bl.position.set(TREE.x + Math.sin(a) * 15 * s, ty + y + 7, TREE.z + Math.cos(a) * 15 * s); bl.castShadow = true; L.add(bl);
    K.plat({ x: TREE.x + Math.sin(a) * 15 * s, y: ty + y + 9.5, z: TREE.z + Math.cos(a) * 15 * s, w: 8 * s, d: 8 * s, h: 0.5, rock: false, hidden: true }).active = true;
  });
  [[0, 0, 16], [9, 4, 11], [-8, -6, 12], [3, -10, 10], [-6, 9, 10]].forEach(([dx, dz, r]) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), leaf); m.position.set(TREE.x + dx, ty + 84 + (r - 10) * 0.3, TREE.z + dz); m.scale.y = 0.6; m.castShadow = true; L.add(m); });
  K.plat({ x: TREE.x, y: ty + 92, z: TREE.z, w: 18, d: 18, h: 0.6, rock: false, hidden: true }).active = true; /* فوق الأوراق */

  /* 🗿 الدائرة الحجرية */
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.28; K.column({ x: RING.x + Math.sin(a) * 11, y: BASE + 1, z: RING.z + Math.cos(a) * 11, h: i % 3 === 1 ? 2.5 : 6, broken: i % 3 === 1 }); }
  K.plat({ x: RING.x, y: BASE + 1.6, z: RING.z, w: 3, d: 3, h: 0.6, m: 'dark', rock: false });

  /* 🏚️ القرية المهجورة: بيوت صغيرة */
  const roofM = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.9 }); roofM.userData.own = true;
  [[0, 0], [12, 4], [-11, 6], [4, -12], [-6, -11]].forEach(([dx, dz]) => {
    const x = VILLAGE.x + dx, z = VILLAGE.z + dz;
    K.wall({ x: x - 2.4, y: BASE + 4, z, w: 0.4, d: 5, h: 3, m: 'wood' }); K.wall({ x: x + 2.4, y: BASE + 4, z, w: 0.4, d: 5, h: 3, m: 'wood' });
    K.wall({ x, y: BASE + 4, z: z - 2.4, w: 5.2, d: 0.4, h: 3, m: 'wood' });
    const roof = new THREE.Mesh(new THREE.ConeGeometry(4.2, 2.6, 4), roofM); roof.position.set(x, BASE + 5.3, z); roof.rotation.y = Math.PI / 4; roof.castShadow = true; L.add(roof);
  });

  /* 💧 الشلال: من فوق الهضبة لين النهر */
  const ft = (() => { const cv = document.createElement('canvas'); cv.width = 64; cv.height = 128; const x = cv.getContext('2d'); x.fillStyle = 'rgba(200,230,255,0.55)'; x.fillRect(0, 0, 64, 128); for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(255,255,255,${0.3 + Math.random() * 0.6})`; x.fillRect(Math.random() * 64, Math.random() * 128, 2 + Math.random() * 3, 10 + Math.random() * 30); } const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 3); return t; })();
  const fm = new THREE.MeshBasicMaterial({ map: ft, transparent: true, depthWrite: false, side: THREE.DoubleSide }); fm.userData.own = true;
  const fallA = Math.atan2(-FALL.x, -FALL.z), fd = FALL.r + 6.5, fx = FALL.x + Math.sin(fallA) * fd, fz = FALL.z + Math.cos(fallA) * fd;
  const falls = new THREE.Mesh(new THREE.PlaneGeometry(9, FALL.h + 3), fm); falls.position.set(fx, BASE + FALL.h / 2, fz); falls.rotation.y = fallA; falls.rotation.x = -0.12; falls.userData.nobatch = true; L.add(falls);
  /* ورا الشلال (بين الماي والجرف) */
  const bd = FALL.r + 4.6, behindOut = new V(FALL.x + Math.sin(fallA) * bd, 0, FALL.z + Math.cos(fallA) * bd); behindOut.y = heightAt(behindOut.x, behindOut.z);

  /* 🗿 الألواح القديمة الخمسة */
  const tabs = [
    { id: 'tree', p: new V(TREE.x + 2, ty + 93.2, TREE.z), hint: '🌲 فوق الشجرة العملاقة' },
    { id: 'ring', p: new V(RING.x, BASE + 2.9, RING.z), hint: '🗿 وسط الدائرة الحجرية' },
    { id: 'fall', p: behindOut.clone().setY(behindOut.y + 1.3), hint: '💧 تحت الشلال' },
    { id: 'village', p: new V(VILLAGE.x + 4, BASE + 2.3, VILLAGE.z - 12), hint: '🏚️ داخل بيت بالقرية' },
    { id: 'spire', p: new V(SPIRE.x, BASE + SPIRE.h + 1.3, SPIRE.z), hint: '🗻 فوق الإبرة الصخرية' },
  ];
  const tg = new THREE.BoxGeometry(0.9, 1.3, 0.22), tm = new THREE.MeshStandardMaterial({ color: 0x94a3b8, emissive: 0x22d3ee, emissiveIntensity: 0.9, roughness: 0.6 }); tm.userData.own = true;
  const TI = new THREE.InstancedMesh(tg, tm, tabs.length); TI.userData.nobatch = true; TI.frustumCulled = false; L.add(TI);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new V(1, 1, 1), zero = new V();
  let got = tabs.filter((t) => S.landT[t.id]).length;

  /* ⬆️ عمود الرجوع: تيار كبير من الأرض لين جنب الساحة */
  const UP = { x: 34, z: -30, r: 6, y0: BASE - 5, y1: 6, s: 20 };
  const tex = (() => { const cv = document.createElement('canvas'); cv.width = 32; cv.height = 128; const x = cv.getContext('2d'); for (let i = 0; i < 10; i++) { const y = Math.random() * 128; const gr = x.createLinearGradient(0, y, 0, y + 24); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,250,220,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(Math.random() * 26, y, 4, 24); } const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(8, 10); return t; })();
  const um = new THREE.MeshBasicMaterial({ map: tex, color: 0xfde68a, transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, blending: THREE.AdditiveBlending, fog: false }); um.userData.own = true;
  const upM = new THREE.Mesh(new THREE.CylinderGeometry(UP.r, UP.r * 1.3, UP.y1 - UP.y0, 20, 1, true), um); upM.position.set(UP.x, (UP.y0 + UP.y1) / 2, UP.z); upM.userData.nobatch = true; upM.userData.keepVis = true; upM.renderOrder = 2; L.add(upM);
  const prevWind = L.wind, wv = new V();
  L.wind = (p) => { const w = prevWind && prevWind(p); if (w) return w; const y = p.y + 0.9; if (y > UP.y0 && y < UP.y1 && Math.hypot(p.x - UP.x, p.z - UP.z) < UP.r) return wv.set(0, UP.s * (y > UP.y1 - 8 ? (UP.y1 - y) / 8 + 0.15 : 1), 0); return null; };

  /* 🦌 حيوانات تعيش بالأرض (نفس حيوانات الوادي) */
  const slopeAt = (x, z) => Math.hypot(heightAt(x + 1, z) - heightAt(x - 1, z), heightAt(x, z + 1) - heightAt(x, z - 1)) / 2;
  try { addAnimals(L, { heightAt, slopeAt, M: { waterY: WY, volcano: { x: 9e4, z: 9e4, r: 1 }, spring: { x: 9e4, z: 9e4, r: 1 } }, trees, lite, tame: true }); if (L.animals) L.animals.flocks.forEach((f, i) => { f.y = BASE + 24 + i * 6; }); } catch (err) { console.warn('land animals', err); }

  /* ☁️ داخل الغيم: الضباب يكثف، وتحته يخف شوي عشان تشوف الأرض */
  let fogK = 1, below = false, guided = false;
  L.anim.push((dt, t) => {
    ft.offset.y += dt * 1.6; tex.offset.y -= dt * 1.2;
    const P = L.player && L.player.pos; if (!P) return;
    if (L.emit && Math.random() < dt * 14 && Math.abs(P.x - fx) + Math.abs(P.z - fz) < 140) L.emit(new V(fx + (Math.random() - 0.5) * 8, heightAt(fx, fz) + 0.5, fz + (Math.random() - 0.5) * 3), { color: 0xf0f9ff, count: 2, speed: 2.5, up: 2, life: 1.1, size: 0.6, grav: -0.4 }); /* 💨 رذاذ الشلال */
    const y = P.y + 1.6, inCloud = y < CLOUD + 12 && y > CLOUD - 14, want = inCloud ? 1 + 6 * Math.min(1, (12 - Math.abs(y - CLOUD)) / 10) : y < CLOUD ? 0.75 : 1;
    fogK += (want - fogK) * Math.min(1, dt * 3); L.fogK = fogK;
    const nowBelow = y < CLOUD - 14;
    if (nowBelow && !below && !guided) { guided = true; L.say(`🌍 أرض تحت الغيم! دوّر على ٥ ألواح قديمة 🗿 (${got}/5) — والعمود الذهبي يرجّعك فوق`); }
    below = nowBelow;
    tabs.forEach((T, i) => {
      const has = !!S.landT[T.id]; e.set(0, t * 0.8 + i, 0); q.setFromEuler(e);
      TI.setMatrixAt(i, m4.compose(T.p.clone().setY(T.p.y + Math.sin(t * 1.5 + i) * 0.12), q, has ? zero : one));
      if (has) return;
      const d2 = (P.x - T.p.x) ** 2 + (P.y + 0.9 - T.p.y) ** 2 + (P.z - T.p.z) ** 2;
      if (d2 < 50 * 50 && Math.random() < dt * 2 && L.emit) L.emit(T.p.clone(), { color: 0x67e8f9, count: 1, speed: 0.5, life: 1, size: 0.14, grav: -0.6 });
      if (d2 < 2 * 2) {
        S.landT[T.id] = true; got++;
        L.emit && L.emit(T.p.clone(), { color: 0x67e8f9, count: 50, speed: 5, life: 0.8, size: 0.22, grav: 0 }); L.tone && L.tone(392, 0.4, 0, 0.12); L.tone && L.tone(587, 0.5, 0.12, 0.1);
        L.coins && L.coins(15, T.p.clone().setY(T.p.y - 1));
        if (got === tabs.length) { S.landAll = true; L.coins && L.coins(80); L.sfx && L.sfx('win'); L.say('🗺️ جمعت كل الألواح! أنت «مستكشف الأرض» +٨٠ 🪙'); }
        else { const left = tabs.filter((x) => !S.landT[x.id]); L.say(`🗿 لوح قديم ${got}/5 +١٥ 🪙 — الباقي: ${left.map((x) => x.hint).join('، ')}`); }
        L.persist && L.persist();
      }
    });
    TI.instanceMatrix.needsUpdate = true;
  });
  /* 🏘️ 61: بوابة «حارتي» بطرف القرية */
  const hgX = VILLAGE.x - 6, hgZ = VILLAGE.z + 20, hgY = heightAt(hgX, hgZ);
  K.portal({ x: hgX, y: hgY, z: hgZ, rot: Math.PI, to: 'w16', label: '🏘️ حارتي', color: 0xfbbf24 });
  const hoodGate = { x: hgX, y: hgY, z: hgZ };
  L.skyBelow = { hoodGate, tabs, get got() { return got; }, UP, heightAt, WY, TREE, RING, VILLAGE, FALL, SPIRE };
}
