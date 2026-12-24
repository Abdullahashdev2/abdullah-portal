/* 🏘️ «حارتي» (المرحلة ٦١): حارة سعودية — بيوت بسطوح وستاير، بقالة، مدرسة، حديقة، وشارع فيه إشارة مشاة.
   يوم كامل من المشاوير: تقطع الشارع صح، تشتري خبز لجدتك، يجي المطر وتجيب الغسيل من السطح، تنزّل قطوة من الشجرة،
   وترجّع كورة العيال من فوق سطح المدرسة. بعدها يطلع قوس قزح وترجع البيت.
   الدخول: من بوابة القرية بالأرض اللي تحت الغيم (مو من حلقة الساحة). كل شي بالثواني (dt). */
import * as THREE from 'three';
import { mat, glowSprite, textSprite } from './fx.js';
import { buildCar } from './cars.js';
import { loadLook, guardClips } from './guards3d.js';
import { clone as skClone } from '../saeq-albatal/lib/utils/SkeletonUtils.js';

const V = THREE.Vector3;
const own = (m) => { m.userData.own = true; return m; };
/* أماكن الحارة (الشارع على محور x عند z=0) */
export const HOOD = {
  ROAD: 4.5, WALK: 7,
  home: { x: -30, z: 16 }, gran: { x: 30, z: 16 }, sara: { x: -56, z: 16 }, nb: { x: 56, z: 16 },
  shop: { x: -26, z: -15 }, school: { x: 34, z: -22 }, park: { x: -62, z: -24 },
  tree: { x: -68, z: -28 }, cross: { x: 0 },
};
export const LIGHT = { cars: 9, yellow: 2, walk: 8 };

export function w16(K, L, S) {
  const cfg = {
    id: 'w16', name: 'حارتي', sub: 'يوم بالحارة 🏘️', music: 'w16', killY: -20, motes: 0xfff3c4, shardTotal: 10, batch: true,
    sky: { elev: 32, azim: 210, turb: 2.2, ray: 1.4, mie: 0.003, mieG: 0.8 }, exposure: 0.52, env: 0.35, fog: [0xd8e4f0, 0.0022], sun: [0xfff1d6, 2.8], hemi: [0xdbeaff, 0x7a6a58, 0.95],
    spawn: { pos: new V(HOOD.home.x + 1, 0.3, 6.2), yaw: Math.PI * 0.82 },
  };
  const P = () => L.player, H = HOOD;
  const sh = (n, x, y, z) => K.shard('w16-' + n, x, y, z, S.shards.includes('w16-' + n));

  /* ---------- 🎨 المواد ---------- */
  const groundM = mat('earth'), walkM = mat('marble', { color: 0xd7d4cc }), curbM = mat('marble', { color: 0xbfbab0 });
  const asphalt = own(new THREE.MeshStandardMaterial({ color: 0x3a3d42, roughness: 0.92 }));
  const white = own(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.6 })), yellowLine = own(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.6 }));
  const grassM = own(new THREE.MeshStandardMaterial({ color: 0x6a9a4c, roughness: 0.95 }));
  const winM = own(new THREE.MeshStandardMaterial({ color: 0x2b4a6b, roughness: 0.15, metalness: 0.6, emissive: 0x0d1e33, emissiveIntensity: 0.5 }));
  const woodDoor = own(new THREE.MeshStandardMaterial({ color: 0x7a4a26, roughness: 0.7 }));
  const tankM = own(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 })), acM = own(new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.5, metalness: 0.3 }));
  const corniceM = own(new THREE.MeshStandardMaterial({ color: 0xc9b089, roughness: 0.8 }));
  const HOUSE_COL = [0xeadcc2, 0xf2e8d8, 0xe3cfb0, 0xefe2cc, 0xdcc7a6];
  const flat = (geo, m, x, y, z, ry = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.y = ry; o.receiveShadow = true; L.add(o); return o; };
  const box = (w, h, d, m, x, y, z, { shadow = true, ry = 0 } = {}) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.y = ry; if (shadow) o.castShadow = o.receiveShadow = true; L.add(o); return o; };
  const solid = (x, top, z, w, d, h, m) => K.plat({ x, y: top, z, w, d, h, m, rock: false, tile: 3 });
  const hidden = (x, top, z, w, d, h) => { const b = K.plat({ x, y: top, z, w, d, h, rock: false, hidden: true }); b.active = true; return b; };

  /* ---------- 🛣️ الأرض والشارع والرصيف ---------- */
  K.plat({ x: 0, y: 0, z: 0, w: 180, d: 130, h: 1.2, m: groundM, rock: false, tile: 4 });
  const roadG = new THREE.PlaneGeometry(180, H.ROAD * 2); roadG.rotateX(-Math.PI / 2); flat(roadG, asphalt, 0, 0.012, 0);
  for (const s of [-1, 1]) { solid(0, 0.16, s * (H.ROAD + 1.25), 180, 2.5, 0.6, walkM); solid(0, 0.18, s * (H.ROAD + 0.1), 180, 0.2, 0.6, curbM); }
  /* خط الوسط المتقطع (نسخ جماعية) + خطوط المشاة */
  const dashG = new THREE.PlaneGeometry(2.4, 0.16); dashG.rotateX(-Math.PI / 2);
  const dashes = new THREE.InstancedMesh(dashG, yellowLine, 30), m4 = new THREE.Matrix4(); let di = 0;
  for (let x = -86; x < 88 && di < 30; x += 6) { if (Math.abs(x) < 4) continue; dashes.setMatrixAt(di++, m4.makeTranslation(x, 0.02, 0)); }
  dashes.count = di; dashes.userData.nobatch = true; L.add(dashes);
  const zebG = new THREE.PlaneGeometry(4.2, 0.55); zebG.rotateX(-Math.PI / 2);
  const zebra = new THREE.InstancedMesh(zebG, white, 8);
  for (let i = 0; i < 8; i++) zebra.setMatrixAt(i, m4.makeTranslation(H.cross.x, 0.022, -3.85 + i * 1.1));
  zebra.userData.nobatch = true; L.add(zebra);
  /* 🧱 حدود الحارة: سور منخفض حوالين المكان */
  for (const [x, z, w, d] of [[0, 62, 180, 1], [0, -62, 180, 1], [89, 0, 1, 124], [-89, 0, 1, 124]]) solid(x, 2.4, z, w, d, 2.4, walkM);

  /* ---------- 🚦 الإشارة: سيارات خضرا ← صفرا ← المشاة خضرا ---------- */
  const lampM = (c) => own(new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.08, roughness: 0.3 }));
  const LR = lampM(0xef4444), LY = lampM(0xfacc15), LG = lampM(0x22c55e), PR = lampM(0xef4444), PG = lampM(0x22c55e);
  const poleM = mat('dark');
  for (const s of [-1, 1]) {
    const x = H.cross.x + s * 3.2, z = s * (H.ROAD + 0.6);
    box(0.14, 3.6, 0.14, poleM, x, 1.8, z);
    box(0.36, 1.0, 0.3, poleM, x, 3.4, z);
    [[LR, 3.72], [LY, 3.4], [LG, 3.08]].forEach(([m, y]) => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), m); b.position.set(x - s * 0.17, y, z); L.add(b); });
    box(0.3, 0.3, 0.06, PR, x, 2.55, z - s * 0.17); box(0.3, 0.3, 0.06, PG, x, 2.2, z - s * 0.17);
  }
  const light = { t: 0, st: 'cars' };
  const walkOK = () => light.st === 'walk';
  const setLamps = () => { LR.emissiveIntensity = light.st === 'walk' ? 2.2 : 0.08; LY.emissiveIntensity = light.st === 'yellow' ? 2.2 : 0.08; LG.emissiveIntensity = light.st === 'cars' ? 2.2 : 0.08; PG.emissiveIntensity = light.st === 'walk' ? 2.4 : 0.06; PR.emissiveIntensity = light.st === 'walk' ? 0.06 : 2.4; };
  setLamps();

  /* ---------- 🏠 البيوت: سطوح مسطّحة بستاير، خزان مويه ومكيّف، وسور حوش ---------- */
  const roofs = {};
  const house = (key, x, z, { w = 11, d = 9, h = 6.4, col = 0, stairs = false, name = '' } = {}) => {
    const hm = mat('plaster', { color: HOUSE_COL[col % HOUSE_COL.length] });
    solid(x, h, z, w, d, h, hm);
    /* حزام زخرفي تحت الستارة */
    box(w + 0.16, 0.24, d + 0.16, corniceM, x, h - 0.2, z, { shadow: false });
    /* ستارة السطح (جدار قصير حوالين السطح) */
    const pH = 0.9, t = 0.25;
    solid(x, h + pH, z - d / 2 + t / 2, w, t, pH, hm); solid(x, h + pH, z + d / 2 - t / 2, w, t, pH, hm);
    solid(x - w / 2 + t / 2, h + pH, z, t, d - t * 2, pH, hm); solid(x + w / 2 - t / 2, h + pH, z, t, d - t * 2, pH, hm);
    /* شبابيك + باب خشب بالواجهة (اللي تطالع الشارع) */
    const fz = z - Math.sign(z) * (d / 2 + 0.02), face = z > 0 ? Math.PI : 0;
    for (const sx of [-1, 1]) for (const fy of [1.9, 4.6]) { if (fy < 2 && Math.abs(sx) && false) continue; const wx = x + sx * w * 0.28; const wn = box(1.4, 1.1, 0.06, winM, wx, fy, fz, { shadow: false }); wn.rotation.y = face; }
    box(1.3, 2.3, 0.08, woodDoor, x, 1.15, fz, { shadow: false });
    /* خزان ومكيّف فوق السطح */
    const tk = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 1.5, 14), tankM); tk.position.set(x + w / 2 - 1.5, h + 0.75, z + Math.sign(z) * (d / 2 - 1.5)); tk.castShadow = true; L.add(tk);
    hidden(tk.position.x, h + 1.5, tk.position.z, 1.4, 1.4, 1.5);
    box(1.2, 0.8, 0.8, acM, x - w / 2 + 1.4, h + 0.4, z + Math.sign(z) * (d / 2 - 1.2));
    hidden(x - w / 2 + 1.4, h + 0.8, z + Math.sign(z) * (d / 2 - 1.2), 1.2, 0.8, 0.8);
    /* سور الحوش قدّام البيت مع فتحة البوابة */
    const yz = z - Math.sign(z) * (d / 2 + 3.2), wallH = 1.8;
    solid(x - w / 4 - 0.9, wallH, yz, w / 2 - 1.8, 0.3, wallH, hm); solid(x + w / 4 + 0.9, wallH, yz, w / 2 - 1.8, 0.3, wallH, hm);
    for (const sx of [-1, 1]) solid(x + sx * (w / 2 - 0.15), wallH, z - Math.sign(z) * (d / 2 + 1.6), 0.3, 3.2, wallH, hm);
    /* درج خارجي للسطح (مثل بيوتنا) */
    if (stairs) K.stairs({ x: x + w / 2 + 1.3, z: z - Math.sign(z) * (d / 2 - 0.2), w: 1.6, y0: 0, y1: h, dir: z > 0 ? '+z' : '-z', run: d / Math.ceil(h / 0.3) * 0.98 });
    if (name) { const t2 = textSprite(name, { scale: 0.9, glow: '#f59e0b' }); t2.position.set(x, h + 2.6, z - Math.sign(z) * d / 2); L.add(t2); }
    roofs[key] = { x, z, w, d, h, door: new V(x, 0, fz - Math.sign(z) * 0.9) };
  };
  house('home', H.home.x, H.home.z, { col: 0, name: '🏠 بيتنا' });
  house('gran', H.gran.x, H.gran.z, { col: 1, stairs: true, name: '👵 بيت جدتي' });
  house('sara', H.sara.x, H.sara.z, { col: 2, w: 10 });
  house('nb', H.nb.x, H.nb.z, { col: 3, w: 10 });
  house('n2', 0, 18, { col: 4, w: 12, d: 10, h: 7.2 });
  house('s1', -39, -17, { col: 2, w: 9, h: 5.6 });
  house('s2', 66, -16, { col: 0, w: 9, h: 5.6 });

  /* ---------- 🏪 البقالة ---------- */
  const SH = H.shop, shopH = 4.6, shopW = 12, shopD = 8;
  const shopM = mat('plaster', { color: 0xf1ead9 });
  solid(SH.x, shopH, SH.z - shopD / 2 + 0.2, shopW, 0.4, shopH, shopM);
  solid(SH.x - shopW / 2 + 0.2, shopH, SH.z, 0.4, shopD, shopH, shopM); solid(SH.x + shopW / 2 - 0.2, shopH, SH.z, 0.4, shopD, shopH, shopM);
  solid(SH.x, shopH + 0.3, SH.z, shopW, shopD, 0.3, shopM);
  /* المظلة المخطّطة (أحمر وأبيض) — تقدر توقف فوقها */
  const awnC = document.createElement('canvas'); awnC.width = 128; awnC.height = 8; const ag = awnC.getContext('2d'); for (let i = 0; i < 8; i++) { ag.fillStyle = i % 2 ? '#f8fafc' : '#dc2626'; ag.fillRect(i * 16, 0, 16, 8); }
  const awnT = new THREE.CanvasTexture(awnC); awnT.colorSpace = THREE.SRGBColorSpace;
  const awn = new THREE.Mesh(new THREE.BoxGeometry(shopW + 0.4, 0.12, 2.4), own(new THREE.MeshStandardMaterial({ map: awnT, roughness: 0.6 }))); awn.position.set(SH.x, 3.2, SH.z + shopD / 2 + 1.1); awn.rotation.x = -0.18; awn.castShadow = true; awn.userData.nobatch = true; L.add(awn);
  hidden(SH.x, 3.3, SH.z + shopD / 2 + 1.1, shopW, 2.2, 0.3);
  const st = textSprite('🏪 بقالة الحارة', { scale: 1.1, glow: '#dc2626' }); st.position.set(SH.x, shopH + 1.4, SH.z + shopD / 2); L.add(st);
  /* رفوف ملوّنة داخل البقالة + الكاونتر */
  const shelfM = mat('wood'), goodsCols = [0xef4444, 0x3b82f6, 0xfacc15, 0x22c55e, 0xf97316, 0xa855f7];
  const goods = new THREE.InstancedMesh(new THREE.BoxGeometry(0.34, 0.42, 0.3), own(new THREE.MeshStandardMaterial({ roughness: 0.5 })), 54); let gi = 0; const gc = new THREE.Color();
  for (const sx of [-1, 1]) { const x = SH.x + sx * 4.6; solid(x, 2.4, SH.z - 0.5, 1.0, 5.6, 2.4, shelfM);
    for (let r = 0; r < 3; r++) for (let k = 0; k < 9 && gi < 54; k++) { goods.setMatrixAt(gi, m4.makeTranslation(x - sx * 0.62, 0.55 + r * 0.75, SH.z - 3 + k * 0.62)); goods.setColorAt(gi, gc.setHex(goodsCols[(k + r * 2 + (sx > 0 ? 3 : 0)) % 6])); gi++; } }
  goods.count = gi; goods.userData.nobatch = true; L.add(goods);
  solid(SH.x, 1.05, SH.z - 2.4, 3.6, 0.9, 1.05, shelfM);
  const breadM = own(new THREE.MeshStandardMaterial({ color: 0xd69a4c, roughness: 0.8 }));
  for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.32, 4, 8), breadM); b.rotation.z = Math.PI / 2; b.position.set(SH.x - 1 + i * 0.55, 1.18, SH.z - 2.4); L.add(b); }

  /* ---------- 🏫 المدرسة ---------- */
  const SC = H.school, scW = 24, scD = 12, scH = 7.4;
  const schM = mat('plaster', { color: 0xf3e9d2 }), trimM = own(new THREE.MeshStandardMaterial({ color: 0x2f6f4f, roughness: 0.6 }));
  solid(SC.x, scH, SC.z - 4, scW, scD, scH, schM);
  box(scW + 0.1, 0.6, scD + 0.1, trimM, SC.x, scH - 0.3, SC.z - 4, { shadow: false });
  for (let i = 0; i < 6; i++) for (const fy of [2, 5]) box(1.6, 1.3, 0.06, winM, SC.x - scW / 2 + 2.4 + i * 3.9, fy, SC.z - 4 + scD / 2 + 0.03, { shadow: false });
  const scT = textSprite('🏫 مدرسة الحارة', { scale: 1.2, glow: '#2f6f4f' }); scT.position.set(SC.x, scH + 1.6, SC.z + 2); L.add(scT);
  /* السارية والعلم الأخضر (فوق السطح) */
  box(0.1, 4, 0.1, poleM, SC.x + 9, scH + 2, SC.z - 6);
  const flagM = own(new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.7, side: THREE.DoubleSide }));
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.0, 8, 1), flagM); flag.position.set(SC.x + 9.85, scH + 3.4, SC.z - 6); flag.userData.dyn = true; L.add(flag);
  const flagP = flag.geometry.attributes.position, flagX = Float32Array.from({ length: flagP.count }, (_, i) => flagP.getX(i));
  /* الطريق للسطح: حاوية زبالة ← مظلة الباص ← ملحق ← السطح */
  const binM = own(new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.6 }));
  solid(SC.x - 15.5, 1.4, SC.z + 4, 2.2, 1.4, 1.4, binM);
  solid(SC.x - 15.5, 2.9, SC.z + 0.4, 3.2, 2.2, 0.25, mat('metal'));
  for (const sx of [-1, 1]) box(0.08, 2.9, 0.08, poleM, SC.x - 15.5 + sx * 1.4, 1.45, SC.z + 1.3);
  solid(SC.x - 14.2, 4.4, SC.z - 3.2, 3.6, 4, 4.4, schM);
  solid(SC.x - 13.4, 5.9, SC.z - 7.4, 2.0, 2.0, 1.5, acM);
  /* سور الحوش + سلة كورة */
  for (const [x, z, w, d] of [[SC.x, SC.z + 9, scW, 0.25], [SC.x - scW / 2, SC.z + 5.5, 0.25, 7], [SC.x + scW / 2, SC.z + 5.5, 0.25, 7]]) solid(x, 1.2, z, w, d, 1.2, trimM);
  box(0.14, 3.2, 0.14, poleM, SC.x + 8, 1.6, SC.z + 7.4); box(1.2, 0.8, 0.06, white, SC.x + 8, 3.2, SC.z + 7.2);
  const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.025, 6, 18), own(new THREE.MeshStandardMaterial({ color: 0xf97316 }))); hoop.rotation.x = Math.PI / 2; hoop.position.set(SC.x + 8, 2.95, SC.z + 6.9); L.add(hoop);

  /* ---------- 🌳 الحديقة ---------- */
  const PK = H.park;
  const parkG = new THREE.PlaneGeometry(34, 30); parkG.rotateX(-Math.PI / 2); flat(parkG, grassM, PK.x, 0.03, PK.z);
  /* سياج شجيرات حوالين الحديقة مع فتحة من جهة الشارع */
  const hedgeM = own(new THREE.MeshStandardMaterial({ color: 0x4f7f3a, roughness: 0.95 }));
  for (const [dx, dz, w, d] of [[0, -15, 34, 0.8], [-17, 0, 0.8, 30], [17, 0, 0.8, 30], [-10.5, 15, 13, 0.8], [10.5, 15, 13, 0.8]]) solid(PK.x + dx, 0.9, PK.z + dz, w, d, 0.9, hedgeM);
  [[-12, -10, 1.3], [-4, -12, 1.1], [10, -11, 1.2], [12, 6, 1.0], [-13, 8, 1.15], [3, 9, 1.0]].forEach(([dx, dz, s]) => K.tree({ x: PK.x + dx, y: 0, z: PK.z + dz, s }));
  /* 🌳 شجرة القطوة الكبيرة: أغصان تقدر تطلع عليها */
  const TR = H.tree;
  K.tree({ x: TR.x, y: 0, z: TR.z, s: 1.9 });
  const branchM = mat('wood');
  [[1.2, 1.6, 0], [-1.0, 3.0, 0.6], [0.9, 4.4, -0.8], [-0.4, 5.8, 0.2]].forEach(([dx, y, dz]) => { solid(TR.x + dx, y, TR.z + dz, 1.4, 1.4, 0.3, branchM); });
  /* ألعاب: مرجيحة + زحليقة + نافورة + كراسي */
  const swingFrame = mat('metal', { color: 0xef4444 });
  for (const sx of [-1, 1]) box(0.1, 2.8, 0.1, swingFrame, PK.x + 4 + sx * 2, 1.4, PK.z - 2);
  box(4.2, 0.1, 0.1, swingFrame, PK.x + 4, 2.8, PK.z - 2);
  const seats = [-0.9, 0.9].map((o, i) => { const g = new THREE.Group(); g.position.set(PK.x + 4 + o, 2.8, PK.z - 2); g.userData.dyn = true; L.add(g);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.06, 0.3), own(new THREE.MeshStandardMaterial({ color: i ? 0x3b82f6 : 0xfacc15 }))); seat.position.y = -2.2; g.add(seat);
    for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 2.2), poleM); r.position.set(s * 0.27, -1.1, 0); g.add(r); } return g; });
  K.stairs({ x: PK.x - 4, z: PK.z + 1, w: 1.0, y0: 0, y1: 2.4, dir: '+z', run: 0.36 });
  solid(PK.x - 4, 2.4, PK.z + 4.6, 1.2, 1.2, 0.2, swingFrame);
  const slide = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.08, 4.0), own(new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.3 }))); slide.position.set(PK.x - 4, 1.25, PK.z + 6.6); slide.rotation.x = 0.62; slide.castShadow = true; L.add(slide);
  const fount = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.6, 24), walkM); fount.position.set(PK.x + 2, 0.3, PK.z + 6); fount.castShadow = true; L.add(fount);
  hidden(PK.x + 2, 0.6, PK.z + 6, 3.6, 3.6, 0.6);
  const water = new THREE.Mesh(new THREE.CircleGeometry(1.9, 24), own(new THREE.MeshStandardMaterial({ color: 0x5aa9d6, roughness: 0.05, metalness: 0.3, emissive: 0x0b3a5a, emissiveIntensity: 0.3 }))); water.rotation.x = -Math.PI / 2; water.position.set(PK.x + 2, 0.58, PK.z + 6); L.add(water);
  for (const [dx, dz] of [[-10, 0], [10, 0], [0, -6]]) { solid(PK.x + dx, 0.5, PK.z + dz, 2.2, 0.6, 0.5, shelfM); }

  /* ---------- 💡 أعمدة إنارة على الرصيف ---------- */
  for (let x = -80; x <= 80; x += 20) for (const s of [-1, 1]) { const z = s * (H.ROAD + 2.1); box(0.12, 5, 0.12, poleM, x + s * 5, 2.5, z); const g2 = glowSprite(0xfff1c1, 2.2, 0.35); g2.position.set(x + s * 5, 4.9, z); L.add(g2); }

  /* ---------- 🚗 سيارات الحارة (تمشي بهدوء وتوقف عند الإشارة ولك) ---------- */
  const CARS = [];
  [[-60, 1, 0xf8fafc, 'family'], [10, 1, 0x1e3a8a, 'luxsuv'], [40, -1, 0x9ca3af, 'pickup'], [-20, -1, 0xb91c1c, 'hatch']].forEach(([x, dir, col, kind]) => {
    const c = buildCar(col, kind); c.glow.visible = false; c.g.userData.dyn = true; c.g.traverse((o) => { o.userData.dyn = true; o.userData.nobatch = true; }); L.add(c.g);
    const lane = dir > 0 ? -2.2 : 2.2; c.g.position.set(x, 0.02, lane); c.g.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    CARS.push({ c, x, dir, lane, v: 7, honk: 0 });
  });
  const VMAX = 7;

  /* ---------- 🌧️ المطر (خاص بالحارة) + برك ---------- */
  const RN = S._lite ? 800 : 1400, rg = new THREE.BufferGeometry(), rp = new Float32Array(RN * 6);
  for (let i = 0; i < RN; i++) { const x = (Math.random() - 0.5) * 44, y = Math.random() * 24, z = (Math.random() - 0.5) * 44; rp.set([x, y, z, x + 0.1, y - 0.8, z + 0.06], i * 6); }
  rg.setAttribute('position', new THREE.BufferAttribute(rp, 3));
  const rainM = own(new THREE.LineBasicMaterial({ color: 0xd2e0ea, transparent: true, opacity: 0 }));
  const rain = new THREE.LineSegments(rg, rainM); rain.frustumCulled = false; rain.userData.dyn = true; rain.userData.nobatch = true; rain.visible = false; L.add(rain);
  const puddleM = own(new THREE.MeshStandardMaterial({ color: 0x5b6b7a, roughness: 0.02, metalness: 0.6, transparent: true, opacity: 0, depthWrite: false }));
  const puddles = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 18).rotateX(-Math.PI / 2), puddleM, 16);
  const PUD = [];
  for (let i = 0; i < 16; i++) { const x = -70 + (i * 37) % 140, z = (i % 2 ? 1 : -1) * (1 + (i % 3) * 1.2), s = 0.8 + (i % 4) * 0.35; PUD.push({ x, z, s }); puddles.setMatrixAt(i, m4.makeScale(s * 1.4, 1, s).setPosition(x, 0.025, z)); }
  puddles.userData.nobatch = true; L.add(puddles);
  const wet = { k: 0, on: false, base: null }, rainGrey = new THREE.Color(0x8a96a3);

  /* ---------- 🌈 قوس قزح (يطلع بالنهاية) ---------- */
  const rbC = document.createElement('canvas'); rbC.width = 4; rbC.height = 64; const rb = rbC.getContext('2d'); const grd = rb.createLinearGradient(0, 0, 0, 64);
  ['#ff0000', '#ff8800', '#ffee00', '#22cc44', '#2299ff', '#5533cc', '#9933cc'].forEach((c, i) => grd.addColorStop(i / 6, c)); rb.fillStyle = grd; rb.fillRect(0, 0, 4, 64);
  const rbT = new THREE.CanvasTexture(rbC); rbT.colorSpace = THREE.SRGBColorSpace;
  const rbM = own(new THREE.MeshBasicMaterial({ map: rbT, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false, forceSinglePass: true }));
  const rainbow = new THREE.Mesh(new THREE.RingGeometry(60, 68, 64, 1, 0, Math.PI), rbM);
  { const uv = rainbow.geometry.attributes.uv, pos = rainbow.geometry.attributes.position; for (let i = 0; i < uv.count; i++) { const r = Math.hypot(pos.getX(i), pos.getY(i)); uv.setXY(i, 0.5, (r - 60) / 8); } }
  rainbow.position.set(-40, -6, -70); rainbow.userData.nobatch = true; rainbow.userData.keepVis = true; rainbow.visible = false; L.add(rainbow);

  /* ---------- 🧍 ناس الحارة (نفس الناس الواقعيين، بحركات حقيقية) ---------- */
  const NPC = [];
  const person = (look, x, z, yaw, { s = 1, name = '', anim = 'Idle_Loop' } = {}) => {
    const g = new THREE.Group(); g.position.set(x, 0.16, z); g.rotation.y = yaw; g.userData.dyn = true; L.add(g);
    const n = { g, mixer: null, anim, name, s }; NPC.push(n);
    loadLook(look).then((kit) => {
      if (!g.parent) return;
      const model = skClone(kit.scene), inner = new THREE.Group(); inner.add(model); inner.scale.setScalar(kit.s * s); inner.position.copy(kit.off).multiplyScalar(s); g.add(inner); L.warm && L.warm();
      model.traverse((o) => { o.userData.dyn = true; if (o.isMesh) o.castShadow = true; });
      n.mixer = new THREE.AnimationMixer(model); n.play = (a) => { const C = guardClips(); const c = C && (C[a] || C.Idle_Loop); if (!c) return; if (n.act) n.act.fadeOut(0.3); n.act = n.mixer.clipAction(c); n.act.reset().fadeIn(0.3).play(); }; n.play(anim);
    }).catch((e) => console.warn('hood npc', e));
    if (name) { const t = textSprite(name, { scale: 0.55 }); t.position.set(x, 0.16 + 2.05 * s + 0.35, z); L.add(t); n.tag = t; }
    return n;
  };
  const gran = person('woman', roofs.gran.door.x - 1.2, roofs.gran.door.z, Math.PI, { name: '👵 جدتي' });
  const grocer = person('captain', H.shop.x, H.shop.z - 3.6, 0, { name: '🧔 أبو سعد' });
  const sara = person('woman', roofs.sara.door.x + 1.4, roofs.sara.door.z - 1.2, Math.PI, { s: 0.72, name: '👧 سارة' });
  const kids = [person('olive', SC.x + 4, SC.z + 6.5, Math.PI, { s: 0.74, name: '👦 فهد' }), person('navy', SC.x + 1.5, SC.z + 6, Math.PI * 0.8, { s: 0.7, name: '👦 بدر' })];

  /* ---------- 🎒 أشياء تشيلها (أيقونة فوق راسك) ---------- */
  const carryTag = textSprite('🍞', { scale: 0.7 }); carryTag.visible = false; carryTag.userData.dyn = true; L.add(carryTag);
  const setCarry = (e) => { carryTag.visible = !!e; if (e) { carryTag.material.map && carryTag.material.map.dispose(); const t2 = textSprite(e, { scale: 0.7 }); carryTag.material.map = t2.material.map; carryTag.material.needsUpdate = true; } };
  /* 👕 الغسيل فوق سطح الجدة (حبل + ٣ قطع) */
  const RG = roofs.gran, ropeY = RG.h + 1.5;
  for (const sx of [-1, 1]) box(0.06, 1.6, 0.06, poleM, RG.x + sx * 3.4, RG.h + 0.8, RG.z);
  box(6.8, 0.02, 0.02, poleM, RG.x, ropeY, RG.z, { shadow: false });
  const CLOTH = [0x60a5fa, 0xf472b6, 0xfacc15].map((c, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.8), own(new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, roughness: 0.8 }))); m.position.set(RG.x - 2.2 + i * 2.2, ropeY - 0.42, RG.z); m.userData.dyn = true; m.visible = false; L.add(m); return { m, got: false }; });
  /* 🐱 القطوة فوق الشجرة */
  const catG = new THREE.Group(); catG.position.set(TR.x - 0.4, 5.8, TR.z + 0.2); catG.userData.dyn = true; L.add(catG);
  { const cm = own(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.8 })), dk = own(new THREE.MeshStandardMaterial({ color: 0x1f2937 }));
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.34, 4, 10), cm); body.rotation.z = Math.PI / 2; body.position.y = 0.22; catG.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), cm); head.position.set(0.32, 0.38, 0); catG.add(head);
    for (const s of [-1, 1]) { const ear = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.12, 4), cm); ear.position.set(0.34, 0.54, s * 0.08); catG.add(ear); const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), dk); eye.position.set(0.45, 0.4, s * 0.06); catG.add(eye); }
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.02, 0.4), cm); tail.position.set(-0.36, 0.38, 0); tail.rotation.z = 0.7; catG.add(tail);
    for (const [lx, lz] of [[0.18, 0.08], [0.18, -0.08], [-0.18, 0.08], [-0.18, -0.08]]) { const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.18), cm); lg.position.set(lx, 0.09, lz); catG.add(lg); } }
  /* ⚽ الكورة فوق سطح المدرسة */
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), own(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 }))); ball.position.set(SC.x + 4, scH + 0.22, SC.z - 6); ball.castShadow = true; ball.userData.dyn = true; L.add(ball);
  const ballFly = { t: -1, a: new V(), b: new V() };

  /* ---------- 🎯 المهام بالترتيب ---------- */
  const M = [
    { id: 'cross', text: '🚦 اقطع الشارع من خطوط المشاة لما يصير الرجل الأخضر' },
    { id: 'buy', text: '🍞 روح البقالة واشتر خبز لجدتك' },
    { id: 'give', text: '👵 ودّ الخبز لبيت جدتي' },
    { id: 'cloth', text: '☔ المطر! جيب غسيل جدتي من فوق السطح', n: 3 },
    { id: 'cat', text: '🐱 قطوة خايفة فوق الشجرة الكبيرة بالحديقة — نزّلها' },
    { id: 'catHome', text: '👧 رجّع القطوة لسارة' },
    { id: 'ball', text: '⚽ كورة العيال فوق سطح المدرسة — جيبها' },
    { id: 'kick', text: '👦 ارمِ الكورة للعيال بحوش المدرسة' },
    { id: 'home', text: '🏠 ارجع البيت' },
  ];
  const Q = { i: 0, cloth: 0, carry: null };
  L.hood = { Q, M, light, CARS, wet, roofs, NPC, H, CLOTH, catG, ball, get exit() { return exit; } };
  const hud = document.createElement('div'); hud.id = 'hoodHud';
  hud.style.cssText = 'position:fixed;z-index:6;top:calc(54px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);max-width:92vw;overflow:hidden;text-overflow:ellipsis;font:800 12px system-ui,Tahoma,sans-serif;color:#fff;direction:rtl;background:#1c1917cc;border:1px solid #fbbf2455;border-radius:12px;padding:3px 10px;white-space:nowrap;text-shadow:0 1px 2px #000;pointer-events:none';
  /* بالجوال الطولي الرسائل تنزل تحت الأرقام، فنخلّي شريط المهمة تحتها */
  const hudCss = document.createElement('style'); hudCss.textContent = '@media (orientation: portrait) { #hoodHud { top: calc(112px + env(safe-area-inset-top)) !important; } }';
  document.head.appendChild(hudCss);
  document.body.appendChild(hud); (L.onDispose = L.onDispose || []).push(() => { hud.remove(); hudCss.remove(); });
  const drawHud = () => { const m = M[Q.i]; hud.textContent = m ? '🎯 ' + (Q.i + 1) + '/' + M.length + ' — ' + m.text + (m.n ? ' (' + Q.cloth + '/' + m.n + ')' : '') : '🌈 خلّصت يومك بالحارة!'; };
  drawHud();
  const ding = () => { L.tone && L.tone(660, 0.25, 0, 0.12); L.tone && L.tone(990, 0.35, 0.1, 0.1); };
  const next = (msg) => { Q.i++; drawHud(); ding(); if (msg) L.say(msg); onStep(); };
  const isNow = (id) => M[Q.i] && M[Q.i].id === id;

  /* 🏁 البوابة (عند باب بيتنا) تنفتح بالنهاية */
  const hd = roofs.home.door;
  const exit = K.portal({ x: hd.x + 3.2, y: 0.16, z: hd.z + 0.6, rot: Math.PI, to: 'hub', label: '🏠 رجوع للساحة', color: 0xfbbf24, active: false });

  /* ✋ الأشياء اللي تستخدمها */
  K.usable({ pos: new V(H.shop.x, 0.16, H.shop.z - 1.4), r: 1.8, label: '🍞 اشتر خبز', use: () => {
    if (isNow('buy')) { Q.carry = '🍞'; setCarry('🍞'); grocer.play && grocer.play('Yes'); next('🧔 أبو سعد: «تفضّل الخبز حار! سلّم على جدتك» 🍞'); }
    else L.say('🧔 أبو سعد: «هلا والله! ' + (Q.i < 1 ? 'اقطع الشارع صح أول وتعال' : 'كل شي عندنا') + '»');
  } });
  K.usable({ pos: roofs.gran.door.clone().setY(0.16), r: 2.0, label: '👵 دق باب جدتي', use: () => {
    if (isNow('give')) { Q.carry = null; setCarry(null); gran.play && gran.play('Yes'); next('👵 جدتي: «الله يحفظك يا بعد قلبي!»… وفجأة: ☔ جا المطر! الغسيل فوق السطح!'); wet.on = true; CLOTH.forEach((c) => (c.m.visible = true)); }
    else if (Q.i > 2) L.say('👵 جدتي: «تسلم يا حبيبي ❤️»'); else L.say('👵 جدتي: «يا هلا! جبت الخبز؟»');
  } });
  CLOTH.forEach((c, i) => K.usable({ pos: c.m.position.clone().setY(RG.h), r: 1.3, label: '👕 خذ الغسيل', use: () => {
    if (!isNow('cloth') || c.got) return; c.got = true; c.m.visible = false; Q.cloth++; ding(); drawHud();
    if (Q.cloth >= 3) { wet.on = false; next('👵 جدتي: «لحقت الغسيل قبل يتبلل! ما عليك زود» — وقف المطر 🌤️'); }
  } }));
  K.usable({ pos: new V(TR.x - 0.4, 5.8, TR.z + 0.2), r: 1.5, label: '🐱 شيل القطوة', use: () => {
    if (!isNow('cat')) { L.say('🐱 مياو…'); return; } catG.visible = false; Q.carry = '🐱'; setCarry('🐱'); next('🐱 مياو! القطوة صارت معك — نزل بشويش');
  } });
  K.usable({ pos: new V(sara.g.position.x, 0.16, sara.g.position.z), r: 2.0, label: '👧 كلّم سارة', use: () => {
    if (isNow('catHome')) { Q.carry = null; setCarry(null); catG.visible = true; catG.position.set(sara.g.position.x + 0.8, 0.16, sara.g.position.z + 0.6); catG.rotation.y = Math.PI; sara.play && sara.play('Yes'); next('👧 سارة: «قطوتي! شكراً شكراً!» 🐱❤️'); }
    else L.say(Q.i < 4 ? '👧 سارة: «هلا! شفت قطوتي؟»' : '👧 سارة: «قطوتي تحبك 🐱»');
  } });
  K.usable({ pos: ball.position.clone().setY(scH), r: 1.4, label: '⚽ خذ الكورة', use: () => {
    if (!isNow('ball')) return; ball.visible = false; Q.carry = '⚽'; setCarry('⚽'); next('⚽ أخذت الكورة! انزل للعيال بالحوش');
  } });
  K.usable({ pos: new V(SC.x + 2.8, 0.16, SC.z + 4.2), r: 3.0, label: '⚽ ارمِ الكورة', use: () => {
    if (!isNow('kick')) { L.say('👦 فهد: «كورتنا طاحت فوق السطح!»'); return; }
    Q.carry = null; setCarry(null); ball.visible = true; ballFly.t = 0; ballFly.a.copy(P().pos).setY(P().pos.y + 1.4); ballFly.b.set(kids[0].g.position.x, 1.2, kids[0].g.position.z);
    kids.forEach((k) => k.play && k.play('Yes')); next('👦 العيال: «ياااه! شكراً!» ⚽🎉 — يالله ارجع البيت');
  } });
  K.usable({ pos: hd.clone().setY(0.16), r: 2.0, label: '🏠 ادخل البيت', use: () => {
    if (isNow('home')) { next(); finish(); } else L.say('🏠 بيتنا… بس عندي مشاوير أول!');
  } });

  const onStep = () => {
    if (isNow('give')) L.guide && L.guide({ id: 'hood_cross2', ico: '🚦', title: 'ارجع وانتبه للسيارات', short: '🚦 اقطع من الخطوط والرجل أخضر', lines: ['بيت جدتي بالجهة الثانية من الشارع.', '🚦 اقطع من خطوط المشاة البيضا، ولما الرجل الأخضر يضوي.'] });
  };
  /* 🌈 قوس قزح فوق الجهة الثانية من الشارع (تشوفه أول ما تلتفت للشارع من باب البيت) */
  function placeRainbow() { const p = P() ? P().pos : new V(); rainbow.position.set(p.x + 10, -10, -105); rainbow.lookAt(p.x, -10, p.z); }
  function finish() {
    L.complete = true; exit.setActive(true); placeRainbow(); rainbow.visible = true; L.say('🌈 التفت للشارع… طلع قوس قزح! خلّصت يومك بالحارة — حارتك تحبك ❤️'); L.sfx && L.sfx('win');
    if (!S.hoodDone) { S.hoodDone = true; L.coins && L.coins(80, P().pos.clone().add(new V(0, 2, 0))); L.persist && L.persist(); }
  }

  /* ---------- 💎 ١٠ شظايا: فوق السطوح والمظلة والشجرة والمرجيحة ---------- */
  sh(0, roofs.home.x - 3, roofs.home.h + 0.9, roofs.home.z);
  sh(1, roofs.n2.x, roofs.n2.h + 0.9, roofs.n2.z + 2);
  sh(2, SH.x + 4, 3.9, SH.z + shopD / 2 + 1.1);
  sh(3, SC.x - 14.2, 5.0, SC.z - 3.2);
  sh(4, SC.x + 9, scH + 0.9, SC.z - 4);
  sh(5, TR.x + 0.9, 5.2, TR.z - 0.8);
  sh(6, PK.x - 4, 3.2, PK.z + 4.6);
  sh(7, roofs.nb.x + 2, roofs.nb.h + 0.9, roofs.nb.z);
  sh(8, roofs.s2.x, roofs.s2.h + 0.9, roofs.s2.z);
  sh(9, roofs.sara.x - 2, roofs.sara.h + 0.9, roofs.sara.z);

  /* أول شرح: الإشارة */
  setTimeout(() => L.guide && L.guide({ id: 'hood_intro', ico: '🏘️', title: 'هلا بحارتك!', short: '🚦 اقطع من الخطوط لما الرجل أخضر',
    lines: ['🏘️ اليوم عندك مشاوير بالحارة: شريط المهمة فوق يقول لك وش الجاي.', '🚦 الشارع فيه سيارات: اقطع من خطوط المشاة البيضا لما الرجل الأخضر يضوي.', '🚗 السيارات توقف لك، بس انتبه دايماً!', '💎 ١٠ شظايا مخبّاة فوق السطوح والأشجار.'] }), 1200);

  /* ---------- ⏱️ كل إطار ---------- */
  const cross = { on: false, from: 0, ok: true };
  let flagT = 0;
  /* 🔽 سهم ذهبي فوق الهدف الحالي (يبان من بعيد) */
  const mk = new THREE.Group(); mk.userData.dyn = true; mk.userData.nobatch = true; L.add(mk);
  const mkM = own(new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 0.9, roughness: 0.4 }));
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.9, 16), mkM); cone.rotation.x = Math.PI; cone.userData.keepVis = true; mk.add(cone);
  const mkGlow = glowSprite(0xffd166, 2.6, 0.5); mkGlow.userData.keepVis = true; mk.add(mkGlow);
  const goalAt = () => {
    const id = M[Q.i] && M[Q.i].id;
    if (id === 'cross') return new V(H.cross.x, 0.2, P() && P().pos.z < 0 ? -6 : 6);
    if (id === 'buy') return new V(H.shop.x, 0.2, H.shop.z - 1.4);
    if (id === 'give') return roofs.gran.door;
    if (id === 'cloth') { const c = CLOTH.find((c) => !c.got); return c ? c.m.position.clone().setY(RG.h + 0.2) : null; }
    if (id === 'cat') return catG.position;
    if (id === 'catHome') return sara.g.position;
    if (id === 'ball') return ball.position.clone().setY(scH);
    if (id === 'kick') return new V(SC.x + 2.8, 0.2, SC.z + 4.2);
    if (id === 'home') return hd;
    return null;
  };
  L.anim.push((dt, t) => {
    { const g = goalAt(); mk.visible = !!g; if (g) { mk.position.set(g.x, g.y + 3.1 + Math.sin(t * 3) * 0.25, g.z); cone.rotation.y += dt * 2; } }
    const p = P() && P().pos;
    /* الإشارة */
    light.t += dt; const dur = LIGHT[light.st];
    if (light.t >= dur) { light.t = 0; light.st = light.st === 'cars' ? 'yellow' : light.st === 'yellow' ? 'walk' : 'cars'; setLamps(); if (light.st === 'walk' && p && Math.abs(p.z) < 12 && Math.abs(p.x - H.cross.x) < 14) L.tone && L.tone(880, 0.12, 0, 0.08); }
    /* السيارات */
    for (const C of CARS) {
      const dir = C.dir, lane = C.lane, front = C.x + dir * 2.6;
      let want = VMAX;
      /* توقف عند خط المشاة لو مو دورها */
      const stopX = H.cross.x - dir * 5.2, toStop = (stopX - front) * dir;
      if (light.st !== 'cars' && toStop > -0.5 && toStop < 14) want = Math.min(want, Math.max(0, toStop - 0.3) * 1.2);
      /* توقف لو فيه أحد قدّامها بالشارع (أنت!) */
      if (p && Math.abs(p.z - lane) < 2.4 && p.y < 2) { const ahead = (p.x - front) * dir; if (ahead > -1 && ahead < 9) { want = Math.min(want, Math.max(0, ahead - 1.5) * 1.1); if (ahead < 5 && C.honk <= 0) { C.honk = 3; L.tone && L.tone(988, 0.45, 0, 0.06); L.tone && L.tone(1175, 0.45, 0.12, 0.06); /* 🔔 جرس ناعم بدل البوري */ } } }
      /* مسافة من السيارة اللي قدّامها */
      for (const O of CARS) { if (O === C || O.dir !== dir) continue; let gap = (O.x - C.x) * dir; if (gap < 0) gap += 170; if (gap < 14) want = Math.min(want, Math.max(0, gap - 7) * 1.2); }
      C.honk -= dt; C.v += (want - C.v) * (1 - Math.pow(0.02, dt));
      C.x += dir * C.v * dt; if (C.x > 85) C.x -= 170; if (C.x < -85) C.x += 170;
      C.c.g.position.x = C.x; C.c.wheels.forEach((w) => (w.children[0].rotation.x += C.v * dt / 0.35));
      /* ما تدخل جوّا السيارة */
      if (p && Math.abs(p.x - C.x) < 2.6 && Math.abs(p.z - lane) < 1.3 && p.y < 1.6) { p.z = lane + Math.sign(p.z - lane || 1) * 1.32; }
    }
    /* 🚦 عبور الشارع */
    if (p && p.y < 1.5) {
      const onRoad = Math.abs(p.z) < H.ROAD;
      if (onRoad && !cross.on) { cross.on = true; cross.from = Math.sign(p.z) || 1; cross.ok = walkOK() && Math.abs(p.x - H.cross.x) < 2.6; }
      if (onRoad && cross.on && Math.abs(p.x - H.cross.x) > 2.8) cross.ok = false;
      if (!onRoad && cross.on) {
        cross.on = false;
        if (Math.sign(p.z) !== cross.from) {
          if (cross.ok) { S.hoodSafe = (S.hoodSafe || 0) + 1; if (isNow('cross')) next('👏 قطعت الشارع صح! من خطوط المشاة والرجل أخضر'); }
          else L.say('🚗 انتبه! اقطع من خطوط المشاة البيضا لما يصير الرجل الأخضر');
        }
      }
    }
    /* 🌧️ المطر والبرك */
    wet.k += ((wet.on ? 1 : 0) - wet.k) * (1 - Math.pow(0.4, dt));
    /* ☁️ وقت المطر: الشمس تخفت والضباب يزيد ويصير رمادي */
    { const A = P() && P().g && P().g.atmo; if (A && A.sun) { if (!wet.base) { const sc = A.scene; wet.base = { s: A.sun.intensity, h: A.hemi.intensity, fd: sc && sc.fog ? sc.fog.density : 0, fc: sc && sc.fog ? sc.fog.color.clone() : null, sc }; }
      const B = wet.base, k = wet.k; A.sun.intensity = B.s * (1 - 0.6 * k); A.hemi.intensity = B.h * (1 - 0.25 * k);
      if (B.fc && B.sc.fog) { B.sc.fog.density = B.fd * (1 + 3 * k); B.sc.fog.color.copy(B.fc).lerp(rainGrey, 0.6 * k); } } }
    rain.visible = wet.k > 0.02; rainM.opacity = 0.7 * wet.k; puddleM.opacity = 0.75 * Math.min(1, wet.k * 1.4 + (rainbow.visible ? 0 : 0));
    if (rain.visible && p) { rain.position.set(p.x, p.y - 3, p.z); const a = rg.attributes.position.array; for (let i = 0; i < a.length; i += 6) { a[i + 1] -= 24 * dt; a[i + 4] -= 24 * dt; if (a[i + 4] < -2) { a[i + 1] += 24; a[i + 4] += 24; } } rg.attributes.position.needsUpdate = true; }
    if (wet.k > 0.3 && p && P().onGround && Math.hypot(P().vel.x, P().vel.z) > 3) for (const pd of PUD) if (Math.hypot(p.x - pd.x, (p.z - pd.z) * 1.4) < pd.s * 1.4 && Math.random() < dt * 10) L.emit && L.emit(p.clone().setY(0.1), { color: 0xcfe3f0, count: 6, speed: 2.5, life: 0.4, size: 0.08, grav: 6 });
    if (rainbow.visible) rbM.opacity = Math.min(0.82, rbM.opacity + dt * 0.2);
    /* العلم يرفرف */
    flagT += dt; for (let i = 0; i < flagP.count; i++) { const x0 = flagX[i] + 0.8; flagP.setZ(i, Math.sin(flagT * 4 + x0 * 3) * 0.12 * x0); } flagP.needsUpdate = true;
    /* المرجيحة تتمرجح لحالها شوي */
    seats.forEach((g, i) => { g.rotation.x = Math.sin(t * 1.6 + i * 1.3) * 0.25; });
    /* الناس */
    for (const n of NPC) if (n.mixer) n.mixer.update(dt);
    /* الشي اللي شايله فوق راسك */
    if (carryTag.visible && p) carryTag.position.set(p.x, p.y + 2.5, p.z);
    /* الكورة تطير للعيال */
    if (ballFly.t >= 0) { ballFly.t += dt / 0.9; const k = Math.min(1, ballFly.t); ball.position.lerpVectors(ballFly.a, ballFly.b, k); ball.position.y += Math.sin(k * Math.PI) * 3; if (k >= 1) ballFly.t = -1; }
    /* القطوة تهز ذيلها */
    if (catG.visible) catG.children[3] && (catG.children[3].rotation.y = Math.sin(t * 3) * 0.3);
  });
  return cfg;
}
