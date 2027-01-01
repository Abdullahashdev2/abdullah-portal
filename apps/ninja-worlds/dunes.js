/* 🏜️ «طعوس» (المرحلة ٦٤): صحرا طعوس ذهبية ومسار سباق دائري بين الكثبان، فيه قفزات على رؤوس الطعوس.
   تركب سيارتك عند المخيّم وتتسابق مع ٤ سوّاقين (لفّتين)، تمر من البوابات بالترتيب، وتجمع الجواهر.
   أفضل وقت ينحفظ، ومعه «شبح» لفّتك الأحسن يتسابق معك المرة الجاية (٦٤.١).
   هذي النسخة لاعب واحد + سوّاقين بالكمبيوتر؛ اللعب الجماعي (٥ لاعبين) هو ٦٤.٢.
   كل شي بالثواني (dt) والمتر. */
import * as THREE from 'three';
import { mat, glowSprite, textSprite } from './fx.js';
import { buildCar } from './cars.js';

const V = THREE.Vector3;
const own = (m) => { m.userData.own = true; return m; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/* ---------- ضجيج ثابت ---------- */
const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
const sm = (t) => t * t * (3 - 2 * t);
function vnoise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, u = sm(xf), v = sm(zf);
  const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, z) => vnoise(x, z) * 0.55 + vnoise(x * 2.1 + 5, z * 2.1 + 9) * 0.3 + vnoise(x * 4.3 + 13, z * 4.3 + 2) * 0.15;

/* ---------- خريطة الطعوس ---------- */
export const DUNES = { half: 260, HW: 7.5, laps: 2, cell: 2 };
const D = DUNES;
const CA = Math.cos(0.5), SA = Math.sin(0.5);
/* كثيب: جهة الريح طويلة وناعمة، وجهة الظل قصيرة وحادة، والقمة خط واضح */
function duneH(x, z) {
  const w = (fbm(x / 90, z / 90) - 0.5) * 70;
  const u = x * CA + z * SA + w, v = -x * SA + z * CA;
  const f = u / 46 - Math.floor(u / 46), p = f < 0.72 ? f / 0.72 : (1 - f) / 0.28;
  const amp = 2.5 + 6 * fbm(v / 80 + 3, u / 140);
  let h = Math.pow(sm(p), 1.25) * amp + (fbm(x / 150, z / 150) - 0.5) * 14;
  /* حدود طبيعية: طعوس كبيرة حوالين المكان */
  const e = Math.max(Math.abs(x), Math.abs(z)); h += ss(215, 262, e) * (26 + fbm(x / 30, z / 30) * 14);
  return h;
}

/* ---------- المسار: حلقة مغلقة بين الطعوس ---------- */
const CTRL = [...Array(14)].map((_, i) => { const a = (i / 14) * Math.PI * 2, r = 150 + 42 * Math.sin(a * 3 + 1) + 18 * Math.cos(a * 5); return new V(Math.sin(a) * r, 0, Math.cos(a) * r); });
const CURVE = new THREE.CatmullRomCurve3(CTRL, true, 'centripetal');
const LEN = CURVE.getLength(), N = Math.round(LEN / 1.5);
const TP = [], TT = [];
for (let i = 0; i < N; i++) { const u = i / N; TP.push(CURVE.getPointAt(u)); TT.push(CURVE.getTangentAt(u).setY(0).normalize()); }
/* القفزات: طلعة تشتد (١٨م، آخرها ميلان ٠٫٣) ثم نزلة حادة (٧م) — رأس الطعس يطيّرك */
const JUMPS = [0.2, 0.47, 0.8].map((u) => Math.round(u * N));
const jumpH = (i) => { let h = 0; for (const j of JUMPS) { let d = i - j; if (d > N / 2) d -= N; if (d < -N / 2) d += N; const m = d * 1.5; if (m > -18 && m <= 0) { const u = (m + 18) / 18; h = Math.max(h, 2.8 * u * u); } else if (m > 0 && m < 7) h = Math.max(h, 2.8 * (1 - sm(m / 7))); } return h; };
/* ارتفاع المسار: معدّل الطعوس على طوله (ناعم) + القفزات */
const TH = new Float32Array(N);
{
  const raw = new Float32Array(N); for (let i = 0; i < N; i++) raw[i] = duneH(TP[i].x, TP[i].z);
  let a = raw;
  for (let it = 0; it < 4; it++) { const b = new Float32Array(N), W = 14; for (let i = 0; i < N; i++) { let s = 0; for (let k = -W; k <= W; k++) s += a[(i + k + N) % N]; b[i] = s / (W * 2 + 1); } a = b; }
  for (let i = 0; i < N; i++) TH[i] = a[i] + jumpH(i);
}
/* شبكة: لكل خلية بعدها عن المسار وارتفاع المسار عندها (تتحسب مرة وحدة) */
const GN = Math.round((D.half * 2) / D.cell) + 1, GD = new Float32Array(GN * GN).fill(99), GI = new Int32Array(GN * GN).fill(-1);
{
  const R = 26, rc = Math.ceil(R / D.cell);
  for (let i = 0; i < N; i++) {
    const p = TP[i], cx = Math.round((p.x + D.half) / D.cell), cz = Math.round((p.z + D.half) / D.cell);
    for (let gz = cz - rc; gz <= cz + rc; gz++) for (let gx = cx - rc; gx <= cx + rc; gx++) {
      if (gx < 0 || gz < 0 || gx >= GN || gz >= GN) continue;
      const x = gx * D.cell - D.half, z = gz * D.cell - D.half, d = Math.hypot(x - p.x, z - p.z), k = gz * GN + gx;
      if (d < GD[k]) { GD[k] = d; GI[k] = i; }
    }
  }
}
/* أقرب نقطة بالمسار: من الشبكة نعرف تقريباً وين، وبعدها نحسبها بالضبط (بعد جانبي + ارتفاع على طول المسار) */
function trackAt(x, z) {
  const gx = clamp(Math.round((x + D.half) / D.cell), 0, GN - 1), gz = clamp(Math.round((z + D.half) / D.cell), 0, GN - 1), i0 = GI[gz * GN + gx];
  if (i0 < 0) return { d: 99, h: 0, i: -1 };
  let bi = i0, bd = 1e9;
  for (let k = -4; k <= 4; k++) { const i = (i0 + k + N) % N, d = (TP[i].x - x) ** 2 + (TP[i].z - z) ** 2; if (d < bd) { bd = d; bi = i; } }
  const p = TP[bi], t = TT[bi], dx = x - p.x, dz = z - p.z, along = dx * t.x + dz * t.z, j = along >= 0 ? (bi + 1) % N : (bi - 1 + N) % N, u = Math.min(1, Math.abs(along) / 1.5);
  return { d: Math.abs(dx * t.z - dz * t.x), h: TH[bi] + (TH[j] - TH[bi]) * u, i: bi };
}
/* المخيّم (البداية): برّا المسار جنب خط البداية */
const S0 = TP[0], T0 = TT[0], NRM0 = new V(T0.z, 0, -T0.x);
const OUT = S0.clone().normalize();
const CAMP = S0.clone().addScaledVector(OUT, 26);
CAMP.y = TH[0];
export function heightAt(x, z) {
  let h = duneH(x, z);
  const t = trackAt(x, z);
  if (t.d < D.HW + 16) { const w = 1 - ss(D.HW, D.HW + 16, t.d); h = h * (1 - w) + t.h * w; }
  const dc = Math.hypot(x - CAMP.x, z - CAMP.z); if (dc < 30) { const w = 1 - ss(16, 30, dc); h = h * (1 - w) + CAMP.y * w; }
  return h;
}
const slopeAt = (x, z) => Math.hypot(heightAt(x + 1, z) - heightAt(x - 1, z), heightAt(x, z + 1) - heightAt(x, z - 1)) / 2;
/* أقرب نقطة بالمسار (تدوّر حوالين آخر نقطة) */
function nearIdx(p, prev, win = 40) {
  let best = prev, bd = 1e9;
  if (prev < 0) { for (let i = 0; i < N; i += 2) { const d = (TP[i].x - p.x) ** 2 + (TP[i].z - p.z) ** 2; if (d < bd) { bd = d; best = i; } } return best; }
  for (let k = -win; k <= win; k++) { const i = (prev + k + N) % N, d = (TP[i].x - p.x) ** 2 + (TP[i].z - p.z) ** 2; if (d < bd) { bd = d; best = i; } }
  return best;
}

export function w17(K, L, S) {
  const lite = !!S._lite;
  S.dunes = S.dunes || { best: 0, wins: 0, races: 0, medal: 0 };
  const cfg = {
    id: 'w17', name: 'طعوس', sub: 'سباق الطعوس 🏜️', music: 'w17', killY: -60, motes: 0xffe2b0, shardTotal: 16, batch: true,
    sky: { elev: 21, azim: 235, turb: 4.5, ray: 1.1, mie: 0.006, mieG: 0.82 }, exposure: 0.5, env: 0.3, fog: [0xe9cfa6, 0.0026], sun: [0xffd9a8, 3.2], hemi: [0xf3dcc0, 0x9a6b3c, 0.8],
    spawn: { pos: new V(CAMP.x - OUT.x * 6 + NRM0.x * 4, CAMP.y + 0.3, CAMP.z - OUT.z * 6 + NRM0.z * 4), yaw: Math.atan2(-OUT.x, -OUT.z) },
  };
  L.terrain = { h: heightAt, box: { active: true, terrain: true, delta: new V(), min: new V(-1e5, -1e5, -1e5), max: new V(1e5, 1e5, 1e5), ledge: false, run: false } };

  /* ---------- 🏜️ الأرض: قطعة وحدة، ألوان رمل حسب الميلان والقمم، والمسار رمل مدكوك أغمق ---------- */
  {
    const Nn = lite ? 150 : 210, S2 = D.half * 2, g = new THREE.PlaneGeometry(S2, S2, Nn, Nn); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color(), lee = new THREE.Color(0xc98a4b), crest = new THREE.Color(0xf6d9a6), base = new THREE.Color(0xe7bb7c), packed = new THREE.Color(0xb9895a);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), h = heightAt(x, z); p.setY(i, h);
      const sl = slopeAt(x, z), n = fbm(x / 7, z / 7), t = trackAt(x, z);
      c.copy(base).lerp(crest, clamp((h - 2) / 10, 0, 0.6)).lerp(lee, clamp(sl * 0.9 - 0.15, 0, 0.55));
      c.multiplyScalar(0.94 + n * 0.12);
      if (t.d < D.HW + 2.5) { const k = (1 - ss(D.HW - 1.5, D.HW + 2.5, t.d)) * 0.75; c.lerp(packed, k); }
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
    /* تموّجات الريح على الرمل: نقشة صغيرة تتكرّر (خريطة نورمال مرسومة بالكود) */
    const R = 128, cv = document.createElement('canvas'); cv.width = cv.height = R; const cx = cv.getContext('2d'), img = cx.createImageData(R, R);
    const hh = (x, y) => Math.sin((x + Math.sin(y / R * Math.PI * 4) * 6) / R * Math.PI * 2 * 9);
    for (let y = 0; y < R; y++) for (let x = 0; x < R; x++) { const dx = hh(x + 1, y) - hh(x - 1, y), dy = hh(x, y + 1) - hh(x, y - 1), k = (y * R + x) * 4; img.data[k] = 128 - dx * 50; img.data[k + 1] = 128 - dy * 50; img.data[k + 2] = 255; img.data[k + 3] = 255; }
    cx.putImageData(img, 0, 0);
    const nt = new THREE.CanvasTexture(cv); nt.wrapS = nt.wrapT = THREE.RepeatWrapping; nt.repeat.set(S2 / 3.2, S2 / 3.2); nt.anisotropy = 4;
    const gm = own(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0, normalMap: nt, normalScale: new THREE.Vector2(0.35, 0.35) }));
    const ground = new THREE.Mesh(g, gm); ground.receiveShadow = true; ground.userData.nobatch = true; L.add(ground);
    L.onDispose = L.onDispose || []; L.onDispose.push(() => nt.dispose());
  }

  /* 🧱 حدود العالم: جدران ما تنشاف خلف الطعوس الكبيرة (ما تطلع برّا الخريطة) */
  for (const [x, z, w, d] of [[0, 252, 520, 4], [0, -252, 520, 4], [252, 0, 4, 520], [-252, 0, 4, 520]]) K.plat({ x, y: 90, z, w, d, h: 130, rock: false, hidden: true }).active = true;

  /* ---------- 🚩 علامات المسار: أعمدة أحمر/أبيض على الجنبين (رسمة وحدة) ---------- */
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new V(1, 1, 1), tmp = new V(), cc = new THREE.Color();
  {
    const step = 15, cnt = Math.floor(N * 1.5 / step) * 2;
    const posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.09, 1.6, 6), own(new THREE.MeshStandardMaterial({ roughness: 0.6 })), cnt);
    const flags = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.55, 0.32), own(new THREE.MeshStandardMaterial({ roughness: 0.7, side: THREE.DoubleSide })), cnt);
    let k = 0;
    for (let i = 0; i < N && k < cnt; i += step / 1.5) {
      const j = Math.round(i) % N, p = TP[j], t = TT[j];
      if (JUMPS.some((J) => Math.abs(j - J) < 14)) continue;
      for (const s of [-1, 1]) {
        if (k >= cnt) break;
        const x = p.x + t.z * s * (D.HW + 1.6), z = p.z - t.x * s * (D.HW + 1.6), y = heightAt(x, z);
        posts.setMatrixAt(k, m4.makeTranslation(x, y + 0.8, z)); posts.setColorAt(k, cc.setHex(k % 4 < 2 ? 0xdc2626 : 0xf8fafc));
        q.setFromAxisAngle(tmp.set(0, 1, 0), Math.atan2(t.x, t.z) + Math.PI / 2); m4.compose(tmp.set(x + t.x * 0.28, y + 1.42, z + t.z * 0.28), q, sc); flags.setMatrixAt(k, m4); flags.setColorAt(k, cc.setHex(k % 4 < 2 ? 0xf8fafc : 0x16a34a));
        k++;
      }
    }
    posts.count = flags.count = k; posts.userData.nobatch = flags.userData.nobatch = true; posts.castShadow = true; L.add(posts); L.add(flags);
  }

  /* ---------- 🏁 البوابات (٦ باللفّة، الأولى = خط البداية والنهاية) ---------- */
  const NG = 6, GATES = [...Array(NG)].map((_, k) => Math.round((k / NG) * N) % N);
  const gateM = own(new THREE.MeshStandardMaterial({ color: 0x3f3f46, roughness: 0.5, metalness: 0.4 }));
  const gPosts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.26, 6, 8), gateM, NG * 2);
  const bannerM = own(new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }));
  const gBars = new THREE.InstancedMesh(new THREE.BoxGeometry(D.HW * 2 + 2.6, 0.9, 0.2), bannerM, NG);
  const G = GATES.map((i, k) => {
    const p = TP[i], t = TT[i], y = TH[i], yaw = Math.atan2(t.x, t.z);
    for (const s of [-1, 1]) gPosts.setMatrixAt(k * 2 + (s > 0 ? 1 : 0), m4.makeTranslation(p.x + t.z * s * (D.HW + 1.3), y + 3, p.z - t.x * s * (D.HW + 1.3)));
    q.setFromAxisAngle(tmp.set(0, 1, 0), yaw); m4.compose(tmp.set(p.x, y + 5.6, p.z), q, sc); gBars.setMatrixAt(k, m4);
    gBars.setColorAt(k, cc.setHex(k === 0 ? 0xffffff : 0xf59e0b));
    return { i, pos: new V(p.x, y, p.z) };
  });
  gPosts.castShadow = true; gPosts.userData.nobatch = gBars.userData.nobatch = true; L.add(gPosts); L.add(gBars);
  /* خط البداية: مربعات أبيض وأسود على الأرض */
  {
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 16; const x = cv.getContext('2d');
    for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? '#111' : '#f8fafc'; x.fillRect(i * 8, j * 8, 8, 8); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
    const line = new THREE.Mesh(new THREE.PlaneGeometry(D.HW * 2, 1.6), own(new THREE.MeshStandardMaterial({ map: t, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 })));
    line.rotation.x = -Math.PI / 2; line.rotation.z = Math.atan2(T0.x, T0.z); line.position.set(S0.x, TH[0] + 0.06, S0.z); line.userData.nobatch = true; L.add(line);
    const st = textSprite('🏁 طعوس', { scale: 1.3, glow: '#f59e0b' }); st.position.set(S0.x, TH[0] + 7.2, S0.z); L.add(st);
  }

  /* ---------- ⛺ المخيّم: بيت شعر، زولية، نار، نخل ---------- */
  {
    const C = CAMP, yaw = Math.atan2(OUT.x, OUT.z), fwd = OUT, side = new V(OUT.z, 0, -OUT.x);
    const tentM = own(new THREE.MeshStandardMaterial({ color: 0x2a211b, roughness: 0.95, side: THREE.DoubleSide }));
    const stripe = own(new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.9 }));
    const tc = C.clone().addScaledVector(fwd, 7);
    /* السقف: قماش مايل على جهتين */
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 9, 3, 1, true, Math.PI / 2, Math.PI * 2), tentM); roof.rotation.set(0, yaw, Math.PI / 2); roof.scale.set(0.75, 1, 1); roof.position.set(tc.x, C.y + 1.7, tc.z); roof.castShadow = true; L.add(roof);
    const back = new THREE.Mesh(new THREE.BoxGeometry(9, 2.2, 0.1), tentM); back.rotation.y = yaw; back.position.copy(tc).addScaledVector(fwd, 2.1).setY(C.y + 1.1); L.add(back);
    const sb = new THREE.Mesh(new THREE.BoxGeometry(9.1, 0.18, 0.12), stripe); sb.rotation.y = yaw; sb.position.copy(tc).addScaledVector(fwd, -1.9).setY(C.y + 2.15); L.add(sb);
    K.plat({ x: tc.x + fwd.x * 2.1, y: C.y + 2.2, z: tc.z + fwd.z * 2.1, w: 1, d: 1, h: 2.2, rock: false, hidden: true }).active = true;
    /* زولية حمرا قدّام البيت */
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(6, 3.4), own(new THREE.MeshStandardMaterial({ color: 0x9f1239, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2 }))); rug.rotation.x = -Math.PI / 2; rug.rotation.z = yaw; rug.position.copy(tc).addScaledVector(fwd, -0.6).setY(C.y + 0.04); L.add(rug);
    /* النار ودلّة القهوة */
    const fire = C.clone().addScaledVector(fwd, 1.6).addScaledVector(side, 5);
    K.brazier({ x: fire.x, y: C.y, z: fire.z, color: 0xff9a3c });
    const dalla = new THREE.Group(); dalla.position.set(fire.x + 1.1, C.y, fire.z); L.add(dalla);
    const brass = own(new THREE.MeshStandardMaterial({ color: 0xd4a017, metalness: 0.9, roughness: 0.25 }));
    const db = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 0.32, 12), brass); db.position.y = 0.16; dalla.add(db);
    const dn = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.22, 12), brass); dn.position.y = 0.43; dalla.add(dn);
    const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.035, 0.28, 6), brass); sp.position.set(0.15, 0.36, 0); sp.rotation.z = -0.9; dalla.add(sp);
    for (const [a, b] of [[-6, 4], [-8, -3], [7, 9], [10, -6]]) { const p = C.clone().addScaledVector(fwd, a).addScaledVector(side, b); K.palm({ x: p.x, y: heightAt(p.x, p.z) - 0.1, z: p.z, s: 1.1 + hash(a, b) * 0.4 }); }
    K.portal({ x: C.x + fwd.x * 2 - side.x * 9, y: C.y, z: C.z + fwd.z * 2 - side.z * 9, rot: yaw + Math.PI, to: 'hub', label: 'رجوع لساحة البوابات 🌀', color: 0xffd166 });
    K.checkpoint(cfg.spawn.pos.x, cfg.spawn.pos.y, cfg.spawn.pos.z, cfg.spawn.yaw);
  }

  /* ---------- 🌵 شجيرات وصخور صحرا (رسمتين) ---------- */
  {
    const shrubs = [], rocks = [];
    let s = 11; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 1400 && shrubs.length < (lite ? 90 : 160); i++) { const x = (R() - 0.5) * 470, z = (R() - 0.5) * 470; if (trackAt(x, z).d < D.HW + 4 || Math.hypot(x - CAMP.x, z - CAMP.z) < 20 || slopeAt(x, z) > 0.45) continue; (R() < 0.75 ? shrubs : rocks).push([x, heightAt(x, z), z, 0.5 + R() * 0.9, R() * 6.28]); }
    const sh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.7, 0), own(new THREE.MeshStandardMaterial({ color: 0x7c7a3c, roughness: 1, flatShading: true })), shrubs.length);
    shrubs.forEach(([x, y, z, k, r], i) => { q.setFromAxisAngle(tmp.set(0, 1, 0), r); m4.compose(tmp.set(x, y + 0.25 * k, z), q, sc.set(k * 1.2, k * 0.6, k)); sh.setMatrixAt(i, m4); });
    const rk = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.6, 0), own(new THREE.MeshStandardMaterial({ color: 0x8a5a3a, roughness: 0.95, flatShading: true })), Math.max(1, rocks.length));
    rocks.forEach(([x, y, z, k, r], i) => { q.setFromAxisAngle(tmp.set(0.3, 1, 0.2).normalize(), r); m4.compose(tmp.set(x, y + 0.1, z), q, sc.set(k * 1.4, k * 0.8, k)); rk.setMatrixAt(i, m4); });
    rk.count = rocks.length; sc.set(1, 1, 1);
    sh.castShadow = rk.castShadow = true; sh.userData.nobatch = rk.userData.nobatch = true; L.add(sh); L.add(rk);
  }

  /* ---------- 💎 الجواهر: على المسار، وثلاث فوق القفزات (تاخذها وأنت طاير) ---------- */
  {
    const id = (n) => 'w17-' + n; let n = 0;
    for (let k = 0; k < 13; k++) { const i = Math.round(((k + 0.55) / 13) * N) % N; if (JUMPS.some((J) => Math.abs(i - J) < 16)) continue; const p = TP[i], t = TT[i], off = (hash(k, 3) - 0.5) * 8; K.shard(id(n), p.x + t.z * off, TH[i] + 1.3, p.z - t.x * off, S.shards.includes(id(n))); n++; }
    for (const J of JUMPS) { const i = (J + 9) % N, p = TP[i]; K.shard(id(n), p.x, TH[i] + 3.0, p.z, S.shards.includes(id(n))); n++; }
    while (n < cfg.shardTotal) { const a = n * 2.4, p = CAMP.clone().add(new V(Math.sin(a) * 12, 0, Math.cos(a) * 12)); K.shard(id(n), p.x, heightAt(p.x, p.z) + 1.2, p.z, S.shards.includes(id(n))); n++; }
  }

  /* ---------- 🚙 السيارات: سيارتك + ٤ سوّاقين ---------- */
  const grid = (row, col) => { const i = (N - 6 - row * 9) % N, p = TP[i], t = TT[i]; return { x: p.x + t.z * col * 3.4, z: p.z - t.x * col * 3.4, yaw: Math.atan2(t.x, t.z), i }; };
  const SLOTS = [grid(1, 0.6), grid(0, -1.6), grid(0, 1.6), grid(1, -2.2), grid(2, 0)];
  const RIV = [
    { nm: 'سلطان', kind: 'pickup', color: 0xf8fafc, skill: 24.5, lane: -2.5 },
    { nm: 'نوف', kind: 'crossover', color: 0xdc2626, skill: 23.5, lane: 2.5 },
    { nm: 'فيصل', kind: 'luxsuv', color: 0x1f2937, skill: 22.8, lane: -1 },
    { nm: 'غلا', kind: 'hatch', color: 0x0ea5e9, skill: 22, lane: 1.5 },
  ];
  const racers = []; let mine = null;
  const place = (c, sl) => { c.pos.set(sl.x, heightAt(sl.x, sl.z) + 0.05, sl.z); c.yaw = sl.yaw; c.speed = 0; c.vy = 0; c.air = false; c.si = sl.i; };
  L.carDefs = [
    { x: SLOTS[0].x, y: heightAt(SLOTS[0].x, SLOTS[0].z), z: SLOTS[0].z, yaw: SLOTS[0].yaw, kind: 'luxsuv', color: 0xd4a017, free: true, mine: true, dune: true,
      onSpawn: (c) => { mine = c; c.si = SLOTS[0].i; c.rc = { nm: 'أنت', me: true, gates: 0, done: 0 }; racers.push(c); } },
    ...RIV.map((r, k) => ({ x: SLOTS[k + 1].x, y: heightAt(SLOTS[k + 1].x, SLOTS[k + 1].z), z: SLOTS[k + 1].z, yaw: SLOTS[k + 1].yaw, kind: r.kind, color: r.color, free: true, dune: true,
      onSpawn: (c) => { c.si = SLOTS[k + 1].i; c.rc = { ...r, gates: 0, done: 0 }; c.ai = ai; c.noEnter = true; racers.push(c);
        const tag = textSprite(r.nm, { scale: 0.75, glow: '#f59e0b' }); tag.position.set(0, 3.1, 0); c.tag = tag; if (!L.calm) c.g.add(tag); } })),
  ];

  /* ---------- 🧠 السوّاق الكمبيوتر: يلحق المسار، يهدّي بالمنعطفات، ويلحقك لو تأخّر (وما يهرب لو سبقك بواجد) ---------- */
  const SEG = (N * 1.5) / NG;
  const prog = (c) => (c.rc.done ? 1e9 - c.rc.done : c.rc.gates * SEG - distToGate(c));
  const distToGate = (c) => { const g = G[(c.rc.gates + 1) % NG]; let d = (g.i - c.si + N) % N; if (d > N - 30) d = 0; return d * 1.5; };
  function ai(c, dt) {
    const R = race;
    /* قبل السباق وبعده: يوقفون (ما يلفّون لحالهم) */
    if (!R || R.st !== 'run') { c.speed *= Math.exp(-dt * 3); return; }
    c.si = nearIdx(c.pos, c.si);
    const look = Math.round(8 + Math.abs(c.speed) * 0.45), j = (c.si + look) % N, p = TP[j], t = TT[j], lane = c.rc.lane;
    const tx = p.x + t.z * lane, tz = p.z - t.x * lane;
    if (!c.air) { const want = Math.atan2(tx - c.pos.x, tz - c.pos.z), d = angDiff(c.yaw, want); c.yaw += clamp(d, -1.7 * dt, 1.7 * dt); c.steer = clamp(-d * 2, -1, 1); }
    const t2 = TT[(c.si + 22) % N], turn = Math.abs(angDiff(Math.atan2(TT[c.si].x, TT[c.si].z), Math.atan2(t2.x, t2.z)));
    let target = c.rc.skill * (1 - 0.45 * clamp(turn / 1.1, 0, 1));
    if (mine && mine.rc) { const gap = mine.rc.done ? -999 : prog(mine) - prog(c); target *= 1 + clamp(gap / 140, -0.38, 0.2); }
    if (c.rc.done) target = 7;
    if (!c.air) c.speed += clamp(target - c.speed, -16 * dt, 10 * dt);
  }

  /* ---------- 👻 شبح أفضل سباق (٦٤.١) ---------- */
  const GKEY = 'nw_dunes_ghost';
  let ghostRec = null, ghost = null, ghostData = null;
  try { ghostData = JSON.parse(localStorage.getItem(GKEY) || 'null'); } catch (e) { ghostData = null; }
  const ghostCar = buildCar(0x93c5fd, 'luxsuv');
  ghostCar.g.traverse((o) => { o.userData.dyn = true; o.userData.nobatch = true; if (o.material) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.32; o.material.depthWrite = false; o.material.userData.own = true; o.castShadow = false; } });
  ghostCar.glow.visible = false; ghostCar.wheels.forEach((w) => { w.visible = false; }); ghostCar.g.visible = false; L.add(ghostCar.g);

  /* ---------- 🏁 السباق ---------- */
  const tm = document.getElementById('timer');
  const MED = ['', '🥇', '🥈', '🥉'], PLACE = ['', 'الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس'];
  let race = { st: 'idle', t: 0, cnt: 0, beep: 4, hold: 0, fin: 0 };
  const arrowM = own(new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xfacc15, emissiveIntensity: 1.2 }));
  const ag = new THREE.ConeGeometry(0.3, 1.0, 10); ag.rotateX(Math.PI / 2);
  const arrow = new THREE.Mesh(ag, arrowM); arrow.userData.nobatch = arrow.userData.keepVis = arrow.userData.dyn = true; arrow.visible = false; L.add(arrow);
  const myPlace = () => { const me = prog(mine); return 1 + racers.filter((c) => c !== mine && prog(c) > me).length; };
  const hud = () => {
    if (!tm) return; const R = race;
    tm.textContent = R.st === 'count' ? `🏜️ ${Math.max(1, Math.ceil(R.cnt))}` : `⏱️ ${R.t.toFixed(1)} · 🔁 ${Math.min(D.laps, Math.floor(mine.rc.gates / NG) + 1)}/${D.laps} · 🏎️ ${myPlace()}/5`;
    tm.classList.add('on');
  };
  const paintGates = () => { const nx = mine && mine.rc ? (mine.rc.gates + 1) % NG : 1; for (let k = 0; k < NG; k++) gBars.setColorAt(k, cc.setHex(race.st === 'run' && k === nx ? 0x4ade80 : k === 0 ? 0xffffff : 0xf59e0b)); gBars.instanceColor.needsUpdate = true; };
  const startRace = () => {
    racers.forEach((c, k) => { place(c, SLOTS[k]); c.rc.gates = 0; c.rc.done = 0; c.hold = true; });
    race = { st: 'count', t: 0, cnt: 3, beep: 4, hold: 0, fin: 0 };
    ghostRec = []; ghost = ghostData && ghostData.f && ghostData.f.length > 10 ? ghostData : null;
    document.body.classList.add('m-race'); L.say(`🏜️ سباق الطعوس: لفّتين — مر من البوابات بالترتيب (الخضرا هي الجاية)` + (ghost ? ' · 👻 الشبح = أحسن سباق لك' : ''));
    paintGates(); hud();
  };
  const stopRace = () => { race.st = 'idle'; document.body.classList.remove('m-race'); if (tm) tm.classList.remove('on'); arrow.visible = false; ghostCar.g.visible = false; racers.forEach((c) => { c.hold = false; }); paintGates(); };
  const passGate = (c) => {
    c.rc.gates++;
    if (c.rc.gates >= NG * D.laps) { c.rc.done = ++race.fin; return true; }
    return false;
  };
  const finish = () => {
    const t = race.t, pl = mine.rc.done, D0 = S.dunes, old = D0.best, first = !D0.races;
    D0.races++; if (!old || t < old) D0.best = t; if (pl === 1) D0.wins++;
    const med = pl <= 3 ? 4 - pl : 0; if (med > (D0.medal || 0)) D0.medal = med;
    let coins = first ? 30 : 5; if (pl === 1 && D0.wins === 1) coins += 40;
    L.coins && L.coins(coins);
    L.onStar && L.onStar(0); if (pl === 1) L.onStar && L.onStar(2);
    if (!old || t < old) { try { localStorage.setItem(GKEY, JSON.stringify({ t, f: ghostRec })); ghostData = { t, f: ghostRec }; } catch (e) { } }
    L.sfx && L.sfx(pl === 1 ? 'win' : 'gate');
    L.emit && L.emit(mine.pos.clone().setY(mine.pos.y + 2), { color: 0xfacc15, count: 70, speed: 8, life: 1, size: 0.3, grav: 0 });
    L.persist && L.persist();
    race.st = 'done'; race.doneT = 0; arrow.visible = false; ghostCar.g.visible = false; if (tm) tm.classList.remove('on'); document.body.classList.remove('m-race');
    L.say(`🏁 خلّصت ${PLACE[pl]} ${MED[pl] || ''} — ${t.toFixed(1)} ثانية` + (old && t < old ? ' — رقم جديد! 👻 صار شبحك' : old ? ` (أفضل ${old.toFixed(1)})` : '') + `  +${coins} 🪙`);
    setTimeout(() => L.say('🔁 تبي سباق ثاني؟ ارجع لخط البداية ووقّف سيارتك عنده'), 3200);
  };

  let guided = false;
  L.onDispose.push(() => { document.body.classList.remove('m-race'); if (tm) tm.classList.remove('on'); });
  L.anim.push((dt, t) => {
    const pl = L.player, P = pl && pl.pos; if (!P || !mine) return;
    if (L.calm) return; /* 🌿 تأمّل: السيارات واقفة، وسيارتك لك تتمشّى فيها بدون سباق */
    if (!guided) { guided = true; L.guide && L.guide({ id: 'dunes', ico: '🏜️', title: 'سباق الطعوس!', short: '🚙 اركب السيارة الذهبية (✋) ووقّف عند خط البداية — السباق يبدأ لحاله',
      lines: ['🚙 سيارتك الذهبية جنب المخيّم: قرّب منها واضغط ✋ تركب.', '🏁 وقّف عند خط البداية (مربعات أبيض وأسود) والعد يبدأ لحاله: ٣ ٢ ١.', '🟢 مر من البوابات بالترتيب — الخضرا هي الجاية. لو ضيّعت، يطلع سهم أصفر يدلّك.', '⛰️ رؤوس الطعوس تطيّرك! والرمل برّا المسار يبطّيك.', '💎 فيه جواهر على المسار، وثلاث فوق القفزات.'] }); }
    const R = race, driving = pl.driving === mine && !pl.seat;
    /* بداية السباق: سيارتك واقفة قريب من خط البداية */
    if (R.st === 'idle' || R.st === 'done') {
      if (R.st === 'done') R.doneT = (R.doneT || 0) + dt;
      const near = Math.hypot(mine.pos.x - S0.x, mine.pos.z - S0.z) < 26;
      if (driving && near && Math.abs(mine.speed) < 2 && (R.st === 'idle' || R.doneT > 2.5)) { R.hold += dt; if (R.hold > 1) startRace(); } else R.hold = 0;
      return;
    }
    if (R.st === 'count') {
      R.cnt -= dt; const c = Math.ceil(R.cnt);
      if (c < R.beep) { R.beep = c; L.tone && L.tone(c > 0 ? 523 : 1046, c > 0 ? 0.15 : 0.4, 0, 0.13); }
      if (R.cnt <= 0) { R.st = 'run'; racers.forEach((x) => { x.hold = false; }); L.say('🚀 انطلق!'); paintGates(); }
      hud(); return;
    }
    /* أثناء السباق */
    R.t += dt;
    for (const c of racers) {
      if (c.rc.done) continue;
      c.si = nearIdx(c.pos, c.si);
      const g = G[(c.rc.gates + 1) % NG];
      if (Math.hypot(c.pos.x - g.pos.x, c.pos.z - g.pos.z) < D.HW + 3) {
        const fin = passGate(c);
        if (c === mine) {
          L.tone && L.tone(660 + (c.rc.gates % NG) * 60, 0.2, 0, 0.13); paintGates();
          if (c.rc.gates % NG === 0 && !fin) L.say('🔁 اللفّة الأخيرة!');
          if (fin) { finish(); return; }
        }
      }
    }
    if (ghostRec && ghostRec.length < 3000 && (ghostRec.lastT === undefined || R.t - ghostRec.lastT >= 0.1)) { ghostRec.lastT = R.t; ghostRec.push([+mine.pos.x.toFixed(2), +mine.pos.y.toFixed(2), +mine.pos.z.toFixed(2), +mine.yaw.toFixed(3)]); }
    if (ghost) { const f = ghost.f, k = R.t / 0.1, i = Math.floor(k), a = f[Math.min(i, f.length - 1)], b = f[Math.min(i + 1, f.length - 1)], u = k - i;
      ghostCar.g.visible = i < f.length; if (ghostCar.g.visible) { ghostCar.g.position.set(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u); ghostCar.g.rotation.y = a[3] + angDiff(a[3], b[3]) * u; } }
    const nx = G[(mine.rc.gates + 1) % NG].pos, ap = driving ? mine.pos : P;
    /* السهم يطلع بس لو ضيّعت الاتجاه (أو نزلت من السيارة) */
    const off = !driving || Math.abs(angDiff(mine.yaw, Math.atan2(nx.x - mine.pos.x, nx.z - mine.pos.z))) > 0.9 || mine.speed < -1;
    arrow.visible = off; if (off) { arrow.position.set(ap.x, ap.y + (driving ? 3.4 : 2.7), ap.z); arrow.lookAt(nx.x, nx.y + 2, nx.z); }
    if (R.t > 600) { stopRace(); L.say('⌛ طوّلت — السباق انلغى. ارجع لخط البداية وجرّب مرة ثانية'); return; }
    hud();
  });
  /* الرمل برّا المسار يبطّي (للكل) */
  L.sandCap = (x, z) => (trackAt(x, z).d > D.HW + 3 ? 17 : Infinity);
  L.dunes = { race: () => race, racers, ghostCar, startRace, stopRace, TP, TH, G, GATES, N, JUMPS, SLOTS, heightAt, trackAt, get mine() { return mine; }, CAMP, S0 };
  return cfg;
}
