// 🙃 عالم «سوق الأحلام المقلوب» (w20).
// القصة: سوق ليلي تنباع فيه أحلام الناس (برطمانات نور، مخدّات غيم، فوانيس ورق). شظية طاحت بقنديل «ميزان الأحلام»
// فانقسم السوق نصّين: «سوق الأرض» تحت، و«سوق السما» معلّق فوقه بالمقلوب. البطل يتعلّم «اقلب» 🙃: الجاذبية تنقلب
// ويطيح لفوق للسوق الثاني (flip.js). القاعدة الذهبية: العالي هنا = الواطي هناك.
// التقنية: السوقين حقيقيين وواقفين (A عند x≈0، و B عند x≈XC)، وكل واحد يبان للثاني مقلوب فوقه عن طريق نسخة مرآة للرسم بس
// (مجموعة وحدة بدوران ١٨٠°). كل اللي فوقك هو بالضبط المكان اللي بتوصله لو قلبت.
// ٣ مناطق: «باب السوق» ← «جسر الفوانيس» ← «ساحة الميزان»، والنهاية: ترجّع الشظية لقنديل الميزان فوق البرج.
// ٦٠ شظية (٢٠ بكل منطقة). بدون قتال ولا قتل.
// 🎵 لوحة الصوت: تهويدة هادية (بدون طبول) + نسمة ليل + أجراس زجاج بعيدة · القلبة: صفير طالع + جرسين بالنص + هبطة ناعمة.
import * as THREE from 'three';
import { mat, glowTex } from './fx.js';
import { makeFlip } from './flip.js';
const V = THREE.Vector3;
const own = (m) => { m.userData.own = true; return m; };
let seed = 2020;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const TAU = Math.PI * 2;
/* مكان «سوق السما» الحقيقي، وارتفاع خط القلب (المسافة بين الأرضين كما تشوفها) */
export const XC = 600, YH = 13;

/* ---------- خامات مرسومة (مرة وحدة) ---------- */
const STRIPE = {};
function stripeTex(a, b) {
  const k = a + b; if (STRIPE[k]) return STRIPE[k];
  const c = document.createElement('canvas'); c.width = 128; c.height = 32; const g = c.getContext('2d');
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect(i * 16, 0, 16, 32); }
  g.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(i * 16 + 8, 29, 6, Math.PI, 0); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (STRIPE[k] = t);
}
let MOON = null;
function moonTex() {
  if (MOON) return MOON;
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), C = S / 2;
  const rg = g.createRadialGradient(C * 0.8, C * 0.8, 10, C, C, C); rg.addColorStop(0, '#fffdf5'); rg.addColorStop(0.75, '#fde9c8'); rg.addColorStop(0.97, '#f5c9a8'); rg.addColorStop(1, 'rgba(245,201,168,0)');
  g.fillStyle = rg; g.beginPath(); g.arc(C, C, C - 2, 0, 7); g.fill();
  [[0.62, 0.42, 0.1], [0.38, 0.6, 0.07], [0.55, 0.7, 0.05], [0.34, 0.36, 0.045]].forEach(([x, y, r]) => { g.beginPath(); g.arc(S * x, S * y, S * r, 0, 7); g.fillStyle = 'rgba(214,170,150,.35)'; g.fill(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (MOON = t);
}
/* توهّج: نسخ جماعية تواجه الكاميرا (رسمة وحدة لكل الأنوار والشظايا) */
function glowMat() {
  const m = own(new THREE.MeshBasicMaterial({ map: glowTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', 'float cS=length(instanceMatrix[0].xyz);vec4 mvPosition=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);float nF=smoothstep(0.5,2.4,-mvPosition.z);mvPosition.xy+=position.xy*cS*nF;gl_Position=projectionMatrix*mvPosition;'); };
  /* nF: التوهّج يصغر لما الكاميرا تقرب منه (لا يغطي الشاشة لو مرّت الكاميرا جنب فانوس) */
  m.customProgramCacheKey = () => 'dreamBB';
  return m;
}

export function w20(K, L, S) {
  const cfg = {
    id: 'w20', name: 'سوق الأحلام المقلوب', sub: 'فوق صار تحت 🙃', music: 'w20', killY: -30, motes: 0xe9d5ff, shardTotal: 60, batch: true, batchCell: 60, clouds: 0.22,
    sky: { elev: 6, azim: 300, turb: 5, ray: 2.8, mie: 0.006, mieG: 0.9 }, exposure: 0.5, env: 0.5,
    fog: [0x8b7bd8, 0.0062], sun: [0xffc8e8, 2.3], hemi: [0xc4b5fd, 0xffb6dd, 1.15],
    spawn: { pos: new V(0, 0, -5), yaw: 0 },
  };
  const P = () => L.player, snd = () => L.snd, LITE = !!S._lite;
  const FL = makeFlip(L, { xc: XC, yh: YH, killY: cfg.killY }); L.flip = FL;
  const W = { restored: false, fin: 0, finT: -1, startT: 0, taught: false, falls: 0, fallFlag: false, assist: false, side: 'A', refT: 0, hints: {} };
  L.w20 = W;

  /* ---------- المواد ---------- */
  const floorA = mat('marble', { color: 0xeadcff }), floorB = mat('marble', { color: 0xffd9ee });
  const plasterA = mat('plaster', { color: 0xe4d4ff }), plasterB = mat('plaster', { color: 0xffd4e8 }), plasterC = mat('plaster', { color: 0xcfe8ff });
  const woodM = mat('wood'), stoneM = mat('sand', { color: 0xf3e3ff });
  const goldM = own(new THREE.MeshStandardMaterial({ color: 0xf2c66d, metalness: 0.8, roughness: 0.32 }));
  const lampM = own(new THREE.MeshStandardMaterial({ color: 0xfff1ff, emissive: 0xffc6f0, emissiveIntensity: 2.0 }));
  const jarM = [0xa5f3fc, 0xfbcfe8, 0xfde68a, 0xc4b5fd].map((c) => own(new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.9, roughness: 0.15, metalness: 0.1 })));
  const pillowM = own(new THREE.MeshStandardMaterial({ color: 0xf8f4ff, roughness: 0.95 }));
  const winM = own(new THREE.MeshBasicMaterial({ color: 0xffd9a8 }));
  const awnM = [['#a78bfa', '#f5f3ff'], ['#f472b6', '#fff1f8'], ['#38bdf8', '#f0f9ff'], ['#fbbf24', '#fffbeb']].map(([a, b]) => own(new THREE.MeshStandardMaterial({ map: stripeTex(a, b), roughness: 0.85, side: THREE.DoubleSide })));
  const padM = own(new THREE.MeshBasicMaterial({ color: 0xe9d5ff, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));

  /* ---------- أدوات (s = 'A' سوق الأرض، 'B' سوق السما — x دايماً بإحداثيات سوق الأرض) ---------- */
  const X = { A: (x) => x, B: (x) => XC - x };
  const FLOOR = { A: floorA, B: floorB }, PLAS = { A: [plasterA, plasterC], B: [plasterB, plasterA] };
  const add = (geo, m, s, x, y, z, { rx = 0, ry = 0, rz = 0, shadow = true } = {}) => { const o = new THREE.Mesh(geo, m); o.position.set(X[s](x), y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = shadow; L.add(o); return o; };
  const plat = (s, x, y, z, w, d, o = {}) => K.plat({ x: X[s](x), y, z, w, d, h: o.h || 1.2, m: o.m || FLOOR[s], tile: o.tile || 3, rock: o.rock !== false, rockDepth: o.rockDepth, move: o.move, hidden: o.hidden });
  const wall = (s, x, y, z, w, d, h, m) => K.wall({ x: X[s](x), y, z, w, d, h, m: m || PLAS[s][0], tile: 2 });
  const noMir = (fn) => { const n0 = L.group.children.length, r = fn(); for (let i = n0; i < L.group.children.length; i++) L.group.children[i].userData.noMirror = true; return r; };
  const cp = (s, x, y, z, yaw = 0) => noMir(() => K.checkpoint(X[s](x), y, z, yaw));
  const SH = [], GLOWS = [], LANT = [], WINS = [], BUB = [];
  const shard = (s, x, y, z) => SH.push([X[s](x), y, z]);
  const glow = (s, x, y, z, sz, col = 0xffc6f0) => { const g = { p: new V(X[s](x), y, z), s: sz, c: new THREE.Color(col) }; GLOWS.push(g); return g; };
  const pad = (s, x, y, z, r = 0.9) => add(new THREE.RingGeometry(r * 0.55, r, 32).rotateX(-Math.PI / 2), padM, s, x, y + 0.03, z, { shadow: false });
  /* كشك: طاولة (تقدر تطلع عليها) + ٤ أعمدة + مظلة مخطّطة + بضاعة + فانوس — الوجه للشارع */
  const stall = (s, x, z, k = 0, cx = 0) => {
    const face = Math.sign(X[s](cx) - X[s](x)) || 1, rx = X[s](x);
    K.plat({ x: rx, y: 1.0, z, w: 1.3, d: 2.4, h: 1.0, m: woodM, rock: false, tile: 1 });
    add(new THREE.BoxGeometry(1.45, 0.1, 2.55), goldM, s, x, 1.02, z, { shadow: false });
    [-1, 1].forEach((j) => { const o = add(new THREE.CylinderGeometry(0.05, 0.05, 2.7, 5), goldM, s, x, 1.35, z + j * 1.15); o.position.x = rx - face * 0.6; });
    const aw = add(new THREE.PlaneGeometry(2.8, 1.8), awnM[k % 4], s, x, 2.85, z, { shadow: true }); aw.position.x = rx + face * 0.1; aw.rotation.set(-0.5, face > 0 ? Math.PI / 2 : -Math.PI / 2, 0, 'YXZ');
    for (let i = 0; i < 3; i++) { const j = add(new THREE.CylinderGeometry(0.14, 0.16, 0.34, 10), jarM[(k + i) % 4], s, x, 1.25, z - 0.7 + i * 0.7, { shadow: false }); j.position.x = rx + face * 0.15; }
    const pl = add(new THREE.BoxGeometry(0.5, 0.22, 0.42), pillowM, s, x, 1.15, z + 1.0); pl.position.x = rx - face * 0.25; pl.rotation.y = 0.3;
    const lx = rx + face * 0.55; add(new THREE.SphereGeometry(0.2, 12, 8), lampM, 'A', lx, 2.25, z - 1.0, { shadow: false }); GLOWS.push({ p: new V(lx, 2.25, z - 1.0), s: 1.6, c: new THREE.Color(0xffc6f0) });
  };
  /* بناية جنب الشارع: جدار صلب + شبابيك مضيئة (الوجه للشارع) */
  const building = (s, x, z, w, d, h, cx = 0, m) => {
    wall(s, x, h, z, w, d, h, m);
    const rx = X[s](x), face = Math.sign(X[s](cx) - rx) || 1, fx = rx + face * (w / 2 + 0.03);
    for (let y = 1.8; y < h - 0.8; y += 1.9) for (let zz = z - d / 2 + 0.9; zz < z + d / 2 - 0.6; zz += 1.6) if (rnd() < 0.7) WINS.push([fx, y, zz]);
    const r = add(new THREE.ConeGeometry(Math.SQRT1_2, 1, 4), s === 'A' ? plasterB : plasterA, s, x, h + 0.9, z, { ry: Math.PI / 4 }); r.scale.set(w * 1.05, 1.8, d * 1.05);
  };
  /* خيط فوانيس ورق بين جهتين الشارع */
  const string = (s, z, x0, x1, y = 4.2, n = 7) => { for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, x = x0 + (x1 - x0) * u, yy = y + 0.8 - Math.sin(u * Math.PI) * 0.5; LANT.push([X[s](x), yy, z, (i + Math.round(z)) % 4]); } };
  const bubbles = (s, x, z, n, r = 4) => { if (LITE) n = Math.ceil(n / 3); for (let i = 0; i < n; i++) BUB.push({ x: X[s](x) + (rnd() - 0.5) * r * 2, z: z + (rnd() - 0.5) * r * 2, y: rnd() * 9, v: 0.35 + rnd() * 0.45, s: 0.12 + rnd() * 0.22, ph: rnd() * TAU }); };

  /* ================= أ) باب السوق (z −10 … 57) ================= */
  /* سوق الأرض: الساحة + نافورة الفقاعات */
  plat('A', 0, 0, 0, 18, 18, { rockDepth: 9 });
  cp('A', -4, 0, -4, 0).on = true;
  wall('A', 0, 0.55, 3, 3.6, 3.6, 0.55, stoneM);
  add(new THREE.CylinderGeometry(1.9, 2.0, 0.56, 24), stoneM, 'A', 0, 0.28, 3);
  add(new THREE.CircleGeometry(1.75, 24), own(new THREE.MeshStandardMaterial({ color: 0xc4b5fd, emissive: 0x8b5cf6, emissiveIntensity: 0.45, roughness: 0.1 })), 'A', 0, 0.5, 3, { rx: -Math.PI / 2, shadow: false });
  add(new THREE.TorusGeometry(1.9, 0.09, 6, 32), goldM, 'A', 0, 0.58, 3, { rx: Math.PI / 2, shadow: false });
  add(new THREE.CylinderGeometry(0.25, 0.35, 2.4, 10), goldM, 'A', 0, 1.7, 3); add(new THREE.SphereGeometry(0.55, 16, 12), lampM, 'A', 0, 3.2, 3, { shadow: false }); glow('A', 0, 3.2, 3, 4.5);
  bubbles('A', 0, 3, 14, 2.2);
  [[-7, -7], [7, -7], [-7, 7], [7, 7]].forEach(([x, z]) => { add(new THREE.CylinderGeometry(0.07, 0.1, 3.2, 6), goldM, 'A', x, 1.6, z); add(new THREE.SphereGeometry(0.28, 12, 8), lampM, 'A', x, 3.35, z, { shadow: false }); glow('A', x, 3.35, z, 2.2); });
  shard('A', -6, 1.1, 0); shard('A', 6, 1.1, 0); shard('A', 0, 1.7, 0.7);
  /* شارع الأرض وأكشاكه (ينقطع عند الهوّة z 27) */
  plat('A', 0, 0, 18, 10, 18, { rockDepth: 7 });
  [[11.5, 0], [16.5, 1], [21.5, 2]].forEach(([z, k]) => { stall('A', -3.6, z, k); stall('A', 3.6, z + 1.2, k + 1); });
  [11, 16, 21, 26].forEach((z) => string('A', z, -4.4, 4.4, 4.0, 6));
  building('A', 7.6, 12, 4.2, 5, 6.0, 0, plasterA); building('A', 7.6, 22.5, 4.2, 6, 5.2, 0, plasterC);
  /* برج الأرض العالي (بدون درج): توصل سطحه لو قلبت من البلكونة فوقه بسوق السما */
  wall('A', -7.5, 7.5, 18, 3.4, 3.4, 7.5, plasterC);
  add(new THREE.BoxGeometry(3.7, 0.2, 3.7), goldM, 'A', -7.5, 7.52, 18, { shadow: false });
  shard('A', -7.5, 8.6, 17.4); shard('A', -7.5, 8.6, 18.8);
  pad('A', 0, 0, 20.5, 1.1);
  shard('A', -1.5, 1.1, 14); shard('A', 1.5, 1.1, 24); shard('A', -3.6, 2.1, 16.5);
  /* جزيرة الأرض بعد الهوّة */
  plat('A', 0, 0, 48, 12, 18, { rockDepth: 8 });
  cp('A', 0, 0, 41.5, 0);
  stall('A', -4.2, 46, 3); stall('A', 4.2, 51, 0); string('A', 49, -5.2, 5.2, 4.2, 7);
  shard('A', -2, 1.1, 44.5); shard('A', 2, 1.1, 50); shard('A', 0, 1.1, 55.5);

  /* سوق السما: الشارع + الجسر فوق الهوّة + بوابة الحلم المقفلة */
  plat('B', 0, 0, 21, 8, 12, { rockDepth: 6 });
  cp('B', 0, 0, 17.6, 0);
  [[18.5, 1], [24, 3]].forEach(([z, k]) => { stall('B', 2.9, z, k); });
  shard('B', 2.9, 2.1, 24);
  string('B', 20, -3.8, 3.8, 4.0, 5); string('B', 25.5, -3.8, 3.8, 4.0, 5);
  building('B', -6.2 - 2.6, 25, 4, 5, 5.0, 0, plasterB);
  /* بلكونة سوق السما (فوق برج الأرض بالضبط) */
  plat('B', -6.6, 0, 18, 5.2, 3.4, { rockDepth: 3 });
  K.wall({ x: X.B(-9.1), y: 0.9, z: 18, w: 0.3, d: 3.4, h: 0.9, m: goldM, tile: 1 });
  pad('B', -7.5, 0, 18, 1.0);
  shard('B', -6, 1.1, 17.2); shard('B', -4.8, 1.1, 18.8);
  plat('B', 0, 0, 33, 3.2, 12, { rockDepth: 3 });
  [-1, 1].forEach((j) => { K.wall({ x: X.B(j * 1.45), y: 0.85, z: 33, w: 0.18, d: 12, h: 0.85, m: goldM, tile: 1 }); for (let z = 28; z <= 38; z += 2.5) add(new THREE.SphereGeometry(0.16, 8, 6), lampM, 'B', j * 1.45, 1.05, z, { shadow: false }); });
  shard('B', 0, 1.1, 29); shard('B', 0, 1.1, 32); shard('B', 0, 1.1, 35); shard('B', 0, 1.1, 38);
  plat('B', 0, 0, 42, 8, 6, { rockDepth: 5 });
  wall('B', 0, 6, 45.6, 8.4, 1.2, 6, plasterB);
  add(new THREE.CircleGeometry(2.1, 36), own(new THREE.MeshStandardMaterial({ map: moonTex(), emissive: 0xffffff, emissiveMap: moonTex(), emissiveIntensity: 0.6, transparent: true })), 'B', 0, 3.2, 44.98, { ry: Math.PI, shadow: false });
  pad('B', 0, 0, 41.5, 1.1);
  shard('B', -2.6, 1.1, 41); shard('B', 2.6, 1.1, 43);

  /* ================= ب) جسر الفوانيس (z 57 … 128) — الطريق مقسوم بين السوقين ================= */
  plat('B', 0, 0, 62, 5, 12, { rockDepth: 4 });
  string('B', 60, -2.4, 2.4, 3.6, 4); shard('B', 0, 1.1, 59); shard('B', 0, 1.1, 64.5); shard('B', -1.6, 1.1, 62); shard('B', 1.6, 1.1, 62);
  plat('A', 0, 0, 73, 4, 8, { rockDepth: 4 });
  cp('A', 0, 0, 71, 0); shard('A', 0, 1.1, 75); shard('A', -1.3, 1.1, 72.5); shard('A', 1.3, 1.1, 72.5);
  /* قارب الفوانيس الطاير (سوق السما): يروح ويجي فوق الهوّة — استنى الحلقة وبعدين اقلب */
  const raft = plat('B', 0, 0, 84.5, 3.2, 3.2, { h: 0.5, rock: false, m: woodM, move: { axis: 'z', amp: 7, speed: 0.5, phase: Math.PI / 2 } });
  { const m = raft.mesh; const lan = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 8), lampM); lan.position.set(0, 1.8, 0); m.add(lan);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 5), goldM); post.position.set(0, 1.05, 0); m.add(post);
    [-1, 1].forEach((j) => { const r = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.12, 0.12), goldM); r.position.set(0, 0.32, j * 1.6); m.add(r); }); }
  shard('B', 0, 1.3, 84.5); /* فوق طريق القارب: تاخذها وأنت راكب */
  plat('A', 0, 0, 96.5, 6, 9, { rockDepth: 5 });
  cp('A', 0, 0, 95, 0); shard('A', -1.8, 1.1, 98); shard('A', 1.8, 1.1, 99.5); shard('A', 0, 1.1, 93.5);
  pad('A', 0, 0, 100.2, 0.8);
  plat('B', 0, 0, 108, 6, 14, { rockDepth: 5 });
  stall('B', -1.9, 106, 2, 0.6); stall('B', 1.9, 110.5, 0, -0.6); string('B', 108.5, -3, 3, 4.0, 5);
  shard('B', 0, 1.1, 103); shard('B', 0, 3.2, 106); shard('B', 0, 1.1, 113.5); shard('B', -2.2, 1.1, 108.5); shard('B', 2.2, 1.1, 108.5);
  /* حجارة متبادلة: أرض ← سما ← أرض ← سما (قلبة ورا قلبة) */
  plat('A', 0, 0, 116.5, 3, 3, { rockDepth: 3 }); plat('B', 0, 0, 119.5, 3, 3, { rockDepth: 3 });
  plat('A', 0, 0, 122.5, 3, 3, { rockDepth: 3 }); plat('B', 0, 0, 125.5, 3, 3, { rockDepth: 3 });
  shard('A', 0, 1.1, 116.5); shard('B', 0, 1.1, 119.5); shard('A', 0, 1.1, 122.5); shard('B', 0, 1.1, 125.5);
  for (const [s, z] of [['A', 116.5], ['B', 119.5], ['A', 122.5], ['B', 125.5]]) { add(new THREE.SphereGeometry(0.2, 10, 8), lampM, s, 1.3, 1.6, z, { shadow: false }); glow(s, 1.3, 1.6, z, 1.6); }
  /* المساعدة: بعد ٣ طيحات بالجسر تطلع «سجّادات حلم» تسد الفراغات */
  const CARPET = [plat('A', 0, 0, 67.6, 2.6, 2.4, { h: 0.3, rock: false, hidden: true }), plat('A', 0, 0, 84.5, 2.6, 17, { h: 0.3, rock: false, hidden: true })];
  CARPET.forEach((b) => { b.mesh.material = own(new THREE.MeshStandardMaterial({ color: 0xf0abfc, emissive: 0xc026d3, emissiveIntensity: 0.35, roughness: 0.7 })); });

  /* ================= ج) ساحة الميزان (z 128 … 165) ================= */
  plat('A', 0, 0, 144.5, 22, 35, { rockDepth: 10 });
  cp('A', 0, 0, 131, 0);
  /* البرج العالي بالنص (٩م، بدون درج) وفوقه قنديل الميزان والشظية العالقة */
  /* (مجموع الارتفاعين بنفس المكان لازم أقل من YH بـ٣م: البرج ٧٫٥ والقنديل لين ~١٠ = يبقى فوق راسك بسوق السما ٣م) */
  const TC = new V(0, 7.5, 148), CY = TC.y + 1.6;
  wall('A', 0, TC.y, TC.z, 2.6, 2.6, TC.y, plasterC);
  K.plat({ x: 0, y: TC.y, z: TC.z, w: 4.2, d: 4.2, h: 0.6, m: stoneM, rock: false, tile: 2 });
  add(new THREE.TorusGeometry(2.1, 0.1, 6, 32), goldM, 'A', 0, TC.y + 0.02, TC.z, { rx: Math.PI / 2, shadow: false });
  for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + Math.PI / 4; add(new THREE.CylinderGeometry(0.06, 0.06, 1.6, 5), goldM, 'A', Math.cos(a) * 1.6, TC.y + 0.8, TC.z + Math.sin(a) * 1.6); }
  /* كفّتين الميزان: اليسار تطلعها بالتعلّق، واليمين العالية بس بالقلب من تحتها بسوق السما */
  [[-1, 2.4], [1, 3.6]].forEach(([j, top]) => { add(new THREE.CylinderGeometry(2.0, 1.6, 0.35, 24), goldM, 'A', j * 7, top - 0.17, TC.z); add(new THREE.CylinderGeometry(0.08, 0.08, 5.6 - top, 5), goldM, 'A', j * 7, (5.6 + top) / 2, TC.z); const b = plat('A', j * 7, top, TC.z, 3.2, 3.2, { h: 0.35, rock: false, hidden: true }); b.active = true; });
  add(new THREE.BoxGeometry(14.4, 0.25, 0.25), goldM, 'A', 0, 5.7, TC.z, { rz: -0.085 });
  pad('B', 7, 0, TC.z, 1.0);
  stall('A', -8, 136, 1); stall('A', 8, 138, 2); stall('A', -8, 156, 3); string('A', 137, -9, 9, 4.6, 9);
  building('A', -9.5, 160, 3, 5, 6.5, 0, plasterA); building('A', 9.5, 160, 3, 5, 5.5, 0, plasterC);
  shard('A', -5, 1.1, 133); shard('A', 5, 1.1, 133); shard('A', -4, 1.1, 151); shard('A', 6, 1.1, 140); shard('A', -8, 2.1, 156); shard('A', -3, 1.1, 142); shard('A', 3, 1.1, 154); shard('A', -7, 3.5, TC.z); shard('A', 7, 4.7, TC.z); shard('A', 0, TC.y + 1.2, TC.z - 1.5);
  /* رف سوق السما العالي فوق الساحة: توصله لو قلبت من أرض الساحة تحته */
  plat('B', 0, 0, 145, 20, 30, { rockDepth: 8 });
  cp('B', 0, 0, 133, 0);
  wall('B', 8, 6, 136, 3.2, 3.2, 6, plasterB); add(new THREE.BoxGeometry(3.5, 0.2, 3.5), goldM, 'B', 8, 6.02, 136, { shadow: false });
  shard('B', 8, 7.1, 135.5); shard('B', 8, 7.1, 136.8);
  pad('A', 8, 0, 136, 1.0); pad('B', 0, 0, TC.z, 1.2);
  stall('B', -7, 140, 0); stall('B', 7, 152, 3); stall('B', -7, 155, 1); string('B', 147, -8.5, 8.5, 4.4, 8); string('B', 156, -8.5, 8.5, 4.4, 8);
  /* جرس القمر (زينة) */
  add(new THREE.SphereGeometry(1.4, 20, 14, 0, TAU, 0, Math.PI * 0.6), goldM, 'B', 0, 5.2, 136);
  add(new THREE.CylinderGeometry(0.06, 0.06, 1.6, 5), goldM, 'B', 0, 6.3, 136);
  shard('B', -4, 1.1, 134); shard('B', 4, 1.1, 141); shard('B', 6, 1.1, 147); shard('B', -6, 1.1, 158); shard('B', 0, 1.1, 145); shard('B', -3, 1.1, 150); shard('B', 3, 1.1, 157); shard('B', 0, 1.1, 159);
  bubbles('A', 0, 146, 18, 9); bubbles('B', 0, 146, 14, 8);
  const exit = noMir(() => K.portal({ x: 0, y: 0, z: 160.5, rot: Math.PI, to: 'hub', label: 'البوابة بين العوالم', color: 0xe9d5ff, active: false }));
  L.exitPortal = exit;
  const useCore = K.usable({ pos: new V(0, TC.y, TC.z), r: 2.4, label: 'رجّع الشظية', use: () => startFinale() });

  /* ================= المنظر البعيد (لكل سوق حاله — نخفي اللي مو جهتك) ================= */
  const FAR = { A: [], B: [] };
  const lastChild = () => L.group.children[L.group.children.length - 1];
  K.stars(LITE ? 700 : 1500); lastChild().userData.far = true;
  for (const s of ['A', 'B']) {
    K.clouds({ y: -24, n: LITE ? 26 : 44, color: s === 'A' ? 0xe9d5ff : 0xffd6ee, opacity: 0.6, spread: 420 }); const cl = lastChild(); cl.position.x = X[s](0); FAR[s].push(cl);
    if (LITE) continue;
    /* جزر بعيدة طايرة فيها خيام ملوّنة */
    const IS = []; for (let i = 0; i < 10; i++) { const sd = i % 2 ? 1 : -1; IS.push([X[s](sd * (30 + rnd() * 30)), -6 + rnd() * 16, -20 + i * 20 + rnd() * 10, 4 + rnd() * 4]); }
    const isl = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 7), mat('rock', { flatShading: true }), IS.length), tent = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 6), awnM[s === 'A' ? 1 : 0], IS.length * 2);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), qf = new THREE.Quaternion().setFromAxisAngle(new V(1, 0, 0), Math.PI), sv = new V(), pv = new V();
    IS.forEach(([x, y, z, r], i) => { isl.setMatrixAt(i, m4.compose(pv.set(x, y - r * 1.3, z), qf, sv.set(r, r * 2.6, r))); for (let k = 0; k < 2; k++) tent.setMatrixAt(i * 2 + k, m4.compose(pv.set(x + (k - 0.5) * r * 0.8, y + 1.2, z + (rnd() - 0.5) * r * 0.6), q, sv.set(1.2, 2.4, 1.2))); });
    for (const im of [isl, tent]) { im.userData.far = true; im.userData.nobatch = true; im.castShadow = false; im.frustumCulled = false; L.add(im); FAR[s].push(im); }
  }
  /* القمر يمشي مع الكاميرا (يبان بنفس المكان من السوقين) */
  const moon = new THREE.Mesh(new THREE.CircleGeometry(46, 40), own(new THREE.MeshBasicMaterial({ map: moonTex(), transparent: true, fog: false, depthWrite: false })));
  moon.userData.far = true; moon.userData.dyn = true; moon.userData.nobatch = true; moon.renderOrder = -1; moon.frustumCulled = false; L.add(moon);
  const MOFF = new V(-380, 330, 820);
  const sideVis = (s) => { for (const o of FAR.A) o.visible = s === 'A'; for (const o of FAR.B) o.visible = s === 'B'; };
  sideVis('A');

  /* ================= بناء النسخ الجماعية ================= */
  const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), pv = new V(), sv = new V(), YA = new V(0, 1, 0);
  /* فوانيس ورق (لون لكل وحدة) + شبابيك */
  const LCOL = [0xf9a8d4, 0xc4b5fd, 0xfde68a, 0x99f6e4].map((c) => new THREE.Color(c));
  const lanM = own(new THREE.MeshBasicMaterial({ color: 0xffffff }));
  /* الفانوس يصغر لما الكاميرا تقرب منه (ما يسد الشاشة ويغطي البطل) */
  lanM.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', 'vec4 cMv=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);float nF=smoothstep(0.6,2.2,-cMv.z);vec4 mvPosition=modelViewMatrix*instanceMatrix*vec4(transformed*nF,1.);gl_Position=projectionMatrix*mvPosition;'); };
  lanM.customProgramCacheKey = () => 'dreamLan';
  const lanI = new THREE.InstancedMesh(new THREE.SphereGeometry(0.18, 12, 8).scale(1, 1.3, 1), lanM, Math.max(1, LANT.length));
  LANT.forEach(([x, y, z, c], i) => { lanI.setMatrixAt(i, m4.compose(pv.set(x, y, z), qq.identity(), sv.set(1, 1, 1))); lanI.setColorAt(i, LCOL[c]); if (i % 2 === 0) GLOWS.push({ p: new V(x, y, z), s: 0.95, c: LCOL[c].clone() }); });
  lanI.userData.nobatch = true; L.add(lanI);
  const winI = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.7, 1.1), winM, Math.max(1, WINS.length));
  WINS.forEach(([x, y, z], i) => winI.setMatrixAt(i, m4.compose(pv.set(x, y, z), qq.setFromAxisAngle(YA, Math.PI / 2), sv.set(1, 1, 1))));
  winI.userData.nobatch = true; winI.material.side = THREE.DoubleSide; L.add(winI);

  /* ---------- نسخة المرآة: كل سوق يبان للثاني مقلوب فوقه (رسم بس) ---------- */
  const PX = new THREE.Group(); PX.rotation.z = Math.PI; PX.position.set(XC, YH, 0); PX.userData.batchable = true; PX.userData.noMirror = true;
  const strip = (o) => { const kill = []; o.traverse((c) => { if (c.isLight) kill.push(c); if (c.isMesh) { c.castShadow = false; c.receiveShadow = false; } }); kill.forEach((c) => c.removeFromParent()); return o; };
  const TW = [];
  for (const o of [...L.group.children]) {
    if (o.userData.far || o.userData.noMirror || o.isLight || o.isPoints) continue;
    if (o.userData.dyn) { if (o.visible || o === raft.mesh || CARPET.some((b) => b.mesh === o)) { const c = strip(o.clone(true)); c.userData.dyn = true; c.traverse((k) => { k.userData.dyn = true; }); PX.add(c); TW.push([o, c]); } continue; }
    if (!o.visible) continue;
    PX.add(strip(o.clone(true)));
  }
  L.add(PX);
  /* الشظايا: نسخ جماعية + توهّج (رسمتين بس لكل الـ٦٠) — ولها نسخة مرآة */
  const shM = own(new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0xffb020, emissiveIntensity: 1.2, metalness: 0.6, roughness: 0.2, flatShading: true }));
  const SHL = [];
  SH.forEach(([x, y, z], i) => { const id = 'w20-' + (i + 1); if (L.calm || S.shards.includes(id)) return; const g = new THREE.Object3D(); g.position.set(x, y, z); const s = { id, g, pos: new V(x, y, z), taken: false, by: y, ph: rnd() * TAU, gl: { p: new V(x, y, z), s: 1.5, c: new THREE.Color(0xffc94d) } }; GLOWS.push(s.gl); L.shards.push(s); SHL.push(s); });
  const shI = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.24, 0), shM, Math.max(1, SHL.length)); shI.count = SHL.length;
  const coreGlow = { p: new V(0, CY, TC.z), s: 4.4, c: new THREE.Color(0xd8b4fe) }; GLOWS.push(coreGlow);
  const glowI = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), glowMat(), Math.max(1, GLOWS.length)); glowI.count = GLOWS.length;
  GLOWS.forEach((g, i) => { glowI.setMatrixAt(i, m4.compose(g.p, qq.identity(), sv.setScalar(g.s))); glowI.setColorAt(i, g.c); });
  glowI.renderOrder = 4;
  const bubM = own(new THREE.MeshStandardMaterial({ color: 0xf5f3ff, emissive: 0xc4b5fd, emissiveIntensity: 0.25, transparent: true, opacity: 0.32, roughness: 0.05, metalness: 0.2, depthWrite: false }));
  const bubI = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), bubM, Math.max(1, BUB.length)); bubI.count = BUB.length;
  const coreM = own(new THREE.MeshStandardMaterial({ color: 0xe9d5ff, emissive: 0xa855f7, emissiveIntensity: 1.6, metalness: 0.5, roughness: 0.2, flatShading: true }));
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), coreM); core.position.set(0, CY, TC.z); core.scale.y = 1.55;
  const cage = new THREE.Mesh(new THREE.IcosahedronGeometry(0.85, 1), own(new THREE.MeshStandardMaterial({ color: 0xf2c66d, metalness: 0.8, roughness: 0.3, wireframe: true }))); cage.position.copy(core.position);
  for (const im of [shI, glowI, bubI, core, cage]) { im.userData.dyn = true; im.userData.nobatch = true; im.frustumCulled = false; L.add(im); const tw = im.isInstancedMesh ? new THREE.InstancedMesh(im.geometry, im.material, im.instanceMatrix.count) : im.clone(); if (tw.isInstancedMesh) tw.count = im.count; tw.userData.dyn = true; tw.frustumCulled = false; tw.renderOrder = im.renderOrder; if (im.isInstancedMesh && im.instanceColor) tw.instanceColor = im.instanceColor; PX.add(tw); TW.push([im, tw]); }
  W.counts = { lant: LANT.length, wins: WINS.length, glows: GLOWS.length, shards: SH.length, bubbles: BUB.length, mirror: PX.children.length };

  /* ================= منطق العالم ================= */
  const teach = () => {
    if (W.taught) return; W.taught = true;
    L.guide && L.guide({ id: 'w20flip', ico: '🙃', title: 'اقلب', short: '🙃 اضغط زر «اقلب» وتطيح لفوق — للسوق اللي فوقك!',
      lines: ['اضغط زر «اقلب» 🙃 (أو R بالكيبورد، أو LT بيد التحكم) — الجاذبية تنقلب وتطيح لفوق للسوق المعلّق', 'الحلقة المضيئة فوقك = فيه أرض هناك وتقدر تقلب. لو ما فيه حلقة، تحرّك لين تطلع', 'العالي هنا = الواطي هناك! تبي توصل مكان عالي؟ اقلب من تحته بالجهة الثانية'] });
  };
  FL.onSide = (s) => { W.side = s; sideVis(s); if (L.setSat) L.setSat(s === 'B' ? 1.16 : 1.05); };
  FL.onRefuse = (err, msg) => { if (msg && L.t - W.refT > 2.5) { W.refT = L.t; L.say && L.say('🙃 ' + msg); } };
  FL.onFlip = (s) => { if (!W.hints.first) { W.hints.first = true; L.say && L.say(s === 'B' ? '✨ وصلت «سوق السما»! كل شي هنا كان فوق راسك — اقلب مرة ثانية ترجع' : '✨ رجعت لـ«سوق الأرض»'); } };
  const hint = (k, cond, msg) => { if (!W.hints[k] && cond) { W.hints[k] = true; L.say && L.say(msg); } };
  let visAcc = 0, chimeT = 7;
  const step = (dt) => {
    const p = P(); if (!p) return;
    FL.update(dt);
    if (FL.side !== W.side) FL.onSide(FL.side); /* رجوع لنقطة بالجهة الثانية = نفس التبديل */
    if (!W.startT) W.startT = L.t || 0.001;
    const z = p.pos.z, onA = FL.side === 'A';
    /* تلميحات */
    hint('intro', L.t > 1.6, '🙃 سوق الأحلام المقلوب: نص السوق معلّق فوق راسك بالمقلوب! والشظية عالقة بقنديل الميزان');
    if (!W.taught && onA && z > 12.5 && z < 27 && !FL.on) teach();
    hint('tower', !onA && z > 15 && z < 21 && p.pos.x > XC + 4.5, '🗼 تحتك برج «سوق الأرض» العالي… اقلب من هنا وتنزل على سطحه!');
    hint('gate', !onA && z > 39 && z < 45, '🌙 بوابة الحلم مقفلة… بس فوقك جزيرة الأرض — اقلب!');
    hint('bridge', z > 55 && z < 60, '🏮 جسر الفوانيس: الطريق مقسوم بين السوقين — اقلب من حافة لحافة');
    hint('raft', z > 72 && z < 77, '🛶 قارب الفوانيس يروح ويجي فوقك — استنى الحلقة المضيئة وبعدين اقلب');
    hint('stones', z > 114 && z < 117, '🪨 حجارة متبادلة: قلبة ورا قلبة!');
    hint('plaza', z > 130 && z < 134, '⚖️ ساحة الميزان: الشظية فوق البرج العالي… والبرج ما له درج! العالي هنا = الواطي هناك');
    /* الطيحات بالجسر ← المساعدة */
    if (p.pos.y < -6 && !W.fallFlag) { W.fallFlag = true; if (z > 56 && z < 128) W.falls++; }
    if (p.onGround) W.fallFlag = false;
    if (!W.assist && W.falls >= 3) { W.assist = true; CARPET.forEach((b) => { b.active = true; b.mesh.visible = true; }); L.say && L.say('🫶 طلعت «سجّادات حلم» تسد الفراغات — عدّي على راحتك'); }
    /* أجراس زجاج بعيدة */
    if ((chimeT -= dt) <= 0) { chimeT = W.restored ? 8 : 11; const s = snd(); if (s && s.ctx && !FL.on) { const b = W.restored ? 880 : 784; s.tone(b, 0, 1.5, 'sine', 0.02); s.tone(b * 1.25, 0, 1.2, 'sine', 0.012, 0.3); s.tone(b * 1.5, 0, 1.0, 'sine', 0.01, 0.6); } }
    finaleStep(dt);
    if ((visAcc += dt) >= 1 / 60) { visual(visAcc); visAcc = 0; }
  };
  L.anim.push(step);

  /* ---------- المرئيات (تقريباً مرة كل فريم) ---------- */
  const visual = (dt) => {
    SHL.forEach((s, i) => { if (s.taken) { if (!s.hid) { s.hid = true; m4.compose(pv.set(0, -999, 0), qq.identity(), sv.set(0, 0, 0)); shI.setMatrixAt(i, m4); s.gl.s = 0; } return; } const y = s.by + Math.sin(L.t * 2 + s.ph) * 0.12; s.g.position.y = y; qq.setFromAxisAngle(YA, L.t * 2.4 + s.ph); shI.setMatrixAt(i, m4.compose(pv.set(s.pos.x, y, s.pos.z), qq, sv.set(1, 1.5, 1))); s.gl.p.y = y; });
    shI.instanceMatrix.needsUpdate = true;
    GLOWS.forEach((g, i) => glowI.setMatrixAt(i, m4.compose(g.p, qq.identity(), sv.setScalar(g.s))));
    glowI.instanceMatrix.needsUpdate = true;
    BUB.forEach((b, i) => { b.y += b.v * dt; if (b.y > 9.5) b.y = 0; const k = Math.min(1, b.y / 1.2, (9.5 - b.y) / 1.5); qq.identity(); bubI.setMatrixAt(i, m4.compose(pv.set(b.x + Math.sin(L.t * 0.9 + b.ph) * 0.35, b.y + 0.4, b.z + Math.cos(L.t * 0.7 + b.ph) * 0.35), qq, sv.setScalar(b.s * Math.max(0.01, k)))); });
    bubI.instanceMatrix.needsUpdate = true;
    if (!W.restored) { if (W.fin === 0) core.position.set(Math.sin(L.t * 29) * 0.05, CY + Math.sin(L.t * 1.6) * 0.08, TC.z + Math.cos(L.t * 21) * 0.05); core.rotation.y += dt * (W.fin > 0 ? 6 : 1.1); coreGlow.p.copy(core.position); coreGlow.s = 4 + Math.sin(L.t * 8) * 0.5; } else core.rotation.y += dt * 0.9;
    cage.rotation.y -= dt * 0.4; cage.rotation.x += dt * 0.15;
    for (const [o, t] of TW) {
      if (o.isInstancedMesh) { t.count = o.count; t.instanceMatrix.array.set(o.instanceMatrix.array); t.instanceMatrix.needsUpdate = true; if (o.instanceColor && t.instanceColor !== o.instanceColor) t.instanceColor = o.instanceColor; }
      else { t.position.copy(o.position); t.quaternion.copy(o.quaternion); t.scale.copy(o.scale); }
      t.visible = o.visible;
    }
    const c = L.cam && L.cam.target; if (c) { moon.position.copy(c).add(MOFF); moon.lookAt(c); }
  };

  /* ---------- النهاية: ترجّع الشظية لقنديل الميزان ---------- */
  const orbit = { a: 0 };
  function startFinale() {
    if (W.fin > 0 || W.restored || FL.on) return; W.fin = 0.0001; W.finT = 0; L.cine = true; FL.lock = true; useCore.off = true; orbit.a = Math.atan2(P().pos.x - 0, P().pos.z - TC.z);
    const s = snd(); if (s && s.ctx) { s.tone(523, 0, 0.6, 'sine', 0.06); s.tone(784, 0, 0.6, 'sine', 0.05, 0.12); }
    L.camFn = (dt, camera) => { orbit.a += dt * 0.3; const r = 10 + Math.min(4, W.finT * 0.8), h = 3 + Math.min(3, W.finT * 0.5); camera.up.set(0, 1, 0); camera.position.set(Math.sin(orbit.a) * r, TC.y + h, TC.z + Math.cos(orbit.a) * r); camera.lookAt(0, CY, TC.z); return true; };
  }
  function finaleStep(dt) {
    if (W.fin <= 0 || W.fin >= 2) return;
    W.finT += dt; const t = W.finT, p = P();
    if (p) p.vel.set(0, p.vel.y, 0);
    if (t < 1.4) { const k = t / 1.4; core.position.set(0, CY + k * 1.2, TC.z); coreM.emissive.lerpColors(new THREE.Color(0xa855f7), new THREE.Color(0xffb020), k); coreM.color.lerpColors(new THREE.Color(0xe9d5ff), new THREE.Color(0xffd166), k); cage.scale.setScalar(1 + k * 0.6); }
    if (t >= 1.4 && W.fin < 1) {
      W.fin = 1; W.restored = true; coreGlow.c.set(0xffd98a); coreGlow.s = 6; glowI.setColorAt(GLOWS.indexOf(coreGlow), coreGlow.c); glowI.instanceColor.needsUpdate = true;
      const s = snd(); if (s && s.ctx) { s.place && s.place(); s.chime && s.chime(); [0, 0.14, 0.28, 0.42, 0.56, 0.7].forEach((d, i) => s.tone([523, 659, 784, 988, 1175, 1568][i], 0, 0.9, 'sine', 0.05, d + 0.2)); }
      L.shake && L.shake(0.25); L.emit && L.emit(new V(0, CY + 1.2, TC.z), { color: 0xffd98a, count: 90, speed: 9, life: 1.5, size: 0.4 });
      lampM.emissiveIntensity = 3.2; jarM.forEach((m) => { m.emissiveIntensity = 1.6; }); if (L.setSat) L.setSat(1.2);
    }
    if (W.fin >= 1) {
      cage.visible = false;
      if (t > 3.6 && !exit.active) { exit.setActive(true); L.complete = true; const s = snd(); if (s && s.ctx) s.sting('win', 0.6); L.say && L.say('⚖️✨ رجعت الشظية لقنديل الميزان… والسوقين صاروا يحلمون بهدوء! البوابة انفتحت بساحة الأرض'); }
      if (t > 5.4) {
        W.fin = 2; L.cine = false; L.camFn = null; FL.lock = false;
        if (FL.uses <= 20 && L.onStar) { L.onStar(2); L.say && L.say('🙃 نجمة التحدّي! خلّصته بـ' + FL.uses + ' قلبة بس'); }
      }
    }
  }

  visual(0);
  /* 🌿 تأمّل: لو خلّصت هالعالم تشوف السوق صاحي وملوّن */
  if (L.calm && S.done && S.done.w20) { W.fin = 2; W.restored = true; core.position.set(0, CY + 1.2, TC.z); coreM.emissive.setHex(0xffb020); coreM.color.setHex(0xffd166); coreGlow.p.copy(core.position); coreGlow.c.set(0xffd98a); coreGlow.s = 6; glowI.setColorAt(GLOWS.indexOf(coreGlow), coreGlow.c); glowI.instanceColor.needsUpdate = true; lampM.emissiveIntensity = 3.2; jarM.forEach((m) => { m.emissiveIntensity = 1.6; }); cage.visible = false; L.calmSat = 1.2; }
  return cfg;
}
