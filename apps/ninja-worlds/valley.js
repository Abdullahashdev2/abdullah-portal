// 🌸 «وادي الأزهار» — عالم «الحياة أو الموت» (المرحلة ٤٩.١: الوادي نفسه)
// أرض تلال حقيقية (ارتفاع لكل نقطة)، بحيرة زرقاء، جرف وشلال وكهف، أطلال، مرج ذهبي، غابات، وجبل الرماد (البركان).
// الأداء: الأرض قطعة وحدة، والشجر والصخور رسم جماعي، والعشب والورد والفراشات «حولك بس» وتتحرك معك.
import * as THREE from 'three';
import { mat } from './fx.js';
import { addAnimals } from './animals.js';
import { addSurvival } from './survival.js';
import { addSecrets } from './secrets.js';
import { addContestants } from './contestants.js';
import { addDayNight } from './daynight.js';
import { addVolcano } from './volcano.js';
import { addValleyGfx } from './valley-gfx.js';
import { addRealTrees } from './real-trees.js';
import { addRealRocks } from './real-rocks.js';
import { addRealPlants } from './real-plants.js';
const V = THREE.Vector3;
const own = (m) => { m.userData.own = true; return m; };

/* ---------- ضجيج ثابت (نفس الوادي كل مرة) ---------- */
const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
const sm = (t) => t * t * (3 - 2 * t);
function vnoise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, u = sm(xf), v = sm(zf);
  const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, z) => vnoise(x, z) * 0.55 + vnoise(x * 2.1 + 5, z * 2.1 + 9) * 0.3 + vnoise(x * 4.3 + 13, z * 4.3 + 2) * 0.15;
let _dot; const dotTex = () => { if (_dot) return _dot; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); _dot = new THREE.CanvasTexture(c); return _dot; };
const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* 🌱 ٥٩: نقشة عشب مرسومة بالكود (آلاف الخطوط الصغيرة)، تتكرر على الأرض قريب منك */
let _gTex; const grassTex = () => { if (_gTex) return _gTex; const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  g.fillStyle = 'rgb(128,128,128)'; g.fillRect(0, 0, S, S); let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 160; i++) { const x = R() * S, y = R() * S, r = 14 + R() * 50, v = 70 + R() * 116, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${v},${v},${v},.6)`); gr.addColorStop(1, 'rgba(128,128,128,0)'); g.fillStyle = gr; for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { g.save(); g.translate(ox, oy); g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); } }
  g.lineCap = 'round'; for (let i = 0; i < 14000; i++) { const x = R() * S, y = R() * S, l = 3 + R() * 9, a = -Math.PI / 2 + (R() - 0.5) * 0.9, v = 70 + R() * 130; g.strokeStyle = `rgb(${v},${v + 8},${v - 12})`; g.lineWidth = 0.7 + R() * 1.1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; _gTex = t; return t; };

/* ---------- خريطة الوادي ---------- */
export const VALLEY = {
  half: 300, waterY: -1.2,
  lake: { x: -95, z: 30, r: 72 },
  spring: { x: 0, z: 0, r: 16, y: 0.6 },
  ruins: { x: 140, z: -95, r: 26, y: 3 },
  meadow: { x: 150, z: 85, r: 55 },
  volcano: { x: 40, z: 255, r: 120, h: 92, crater: 15 },
  cliffX: -168,
  fall: { x: -166, z: 18 },
  secret: { x: -140, z: 165, r: 3.2 }, // 🌿 النبع السري (الماء النظيف الوحيد)
  ramp: -50, // طريق طبيعي يطلع فوق الجرف الغربي
  // 🌋 المرحلة ٤٩.٧: مخابئ البركان + تغيّر الخريطة بعد الثوران
  rockCave: { x: 62, z: 118, yaw: 0.35 }, // «كهف الصخرة» (مخبأ)
  vault: { x: 140, z: -71 },              // «سرداب الأطلال» (مخبأ تحت الأرض)
  ramp2: 120,                              // منحدر الانهيار الجديد (ينفتح بعد الثوران)
  post: 0,                                 // ٠ قبل الثوران، ١ بعده (الأرض تتغيّر)
};
const M = VALLEY;
function baseH(x, z) {
  // تلال ناعمة
  let h = (fbm(x / 70, z / 70) - 0.45) * 12 + (fbm(x / 22 + 40, z / 22) - 0.5) * 2.2;
  // البحيرة: حوض نازل
  const dl = Math.hypot(x - M.lake.x, z - M.lake.z), lk = 1 - ss(M.lake.r * 0.55, M.lake.r, dl);
  h = h * (1 - lk) + (-7 + dl / M.lake.r * 4) * lk;
  // الجرف الغربي (فوقه هضبة، ومنه الشلال)
  const rp = Math.max(1 - ss(8, 26, Math.abs(z - M.ramp)), M.post * (1 - ss(5, 14, Math.abs(z - M.ramp2)))), cl = ss(M.cliffX + 2.5 + rp * 42, M.cliffX - 4, x); h += cl * 17; // بعد الثوران: انهيار يصنع منحدر جديد
  // فتحة الكهف بالجرف + بركة تحت الشلال
  { const F = M.fall, dz = Math.abs(z - F.z); if (x > F.x - 13 && x < F.x + 2 && dz < 5.5) h = Math.min(h, 0.15 + ss(4, 5.5, dz) * 3);
    const dp = Math.hypot(x - (F.x + 8.5), z - F.z); if (dp < 10) h = Math.min(h, -2 + ss(5, 10, dp) * 1.9); }
  { const d = Math.hypot(x - M.secret.x, z - M.secret.z); if (d < 9) { const base = 3.2; h = h * ss(4, 9, d) + base * (1 - ss(4, 9, d)); h -= (1 - ss(M.secret.r - 0.8, M.secret.r + 0.6, d)) * 0.5; } }
  // النبع (نقطة البداية) والأطلال: أرض مستوية
  const ds = Math.hypot(x - M.spring.x, z - M.spring.z), fs = 1 - ss(M.spring.r, M.spring.r + 14, ds); h = h * (1 - fs) + M.spring.y * fs;
  const dr = Math.hypot(x - M.ruins.x, z - M.ruins.z), fr = 1 - ss(M.ruins.r, M.ruins.r + 16, dr); h = h * (1 - fr) + M.ruins.y * fr;
  // جبل الرماد
  const dv = Math.hypot(x - M.volcano.x, z - M.volcano.z);
  if (dv < M.volcano.r) { const k = 1 - dv / M.volcano.r; h += Math.pow(k, 1.6) * M.volcano.h; if (dv < M.volcano.crater) { const q = dv / M.volcano.crater; h -= (1 - q * q) * 30; } } // فوهة حقيقية (حوض فيه بحيرة حمم)
  // 🪨 «كهف الصخرة»: أرض مستوية تحته
  { const C = M.rockCave, d = Math.hypot(x - C.x, z - C.z), f = 1 - ss(9, 18, d); if (f > 0) h = h * (1 - f) + 1.4 * f; }
  // جبال تحيط بالوادي (حدود طبيعية)
  const e = Math.max(Math.abs(x), Math.abs(z)); h += ss(225, 300, e) * (38 + fbm(x / 30, z / 30) * 25);
  return h;
}
// 🌋 بعد الثوران: الحمم تكسر جدار الفوهة من الجنوب وتحفر مجرى ينزل للوادي
const BR = (() => { const dx = -40, dz = -255, d = Math.hypot(dx, dz); return { ux: dx / d, uz: dz / d }; })();
let craterFloor = null;
export function heightAt(x, z) {
  let h = baseH(x, z);
  if (M.post) { const Vc = M.volcano, rx = x - Vc.x, rz = z - Vc.z, a = rx * BR.ux + rz * BR.uz, l = Math.abs(rx * BR.uz - rz * BR.ux);
    if (a > -6 && a < 46 && l < 10) { if (craterFloor == null) { const p = M.post; M.post = 0; craterFloor = baseH(Vc.x, Vc.z); M.post = p; }
      const hf = craterFloor - Math.max(0, a - 4) * 0.95, w = (1 - ss(4.5, 10, l)) * (1 - ss(36, 46, a)); if (h > hf) h -= (h - hf) * w; } }
  return h;
}
const slopeAt = (x, z) => Math.hypot(heightAt(x + 1, z) - heightAt(x - 1, z), heightAt(x, z + 1) - heightAt(x, z - 1)) / 2;

/* ---------- العالم ---------- */
export function w13(K, L, S) {
  const lite = !!S._lite; M.post = 0; L.windT = { value: 0 }; /* 🌬️ الريح: العشب والورد والشجر */ // كل مباراة تبدأ والجبل هادي
  const cfg = {
    id: 'w13', name: 'وادي الأزهار', sub: 'الحياة أو الموت', music: 'w2', killY: -30, motes: 0xfff7c2, shardTotal: 0, batch: true, valley: true,
    sky: { elev: 27, azim: 150, turb: 2.4, ray: 1.25, mie: 0.0035, mieG: 0.86 }, exposure: 0.57, env: 0.45, fog: [0xb8d0e8, 0.0021], sun: [0xffeccc, 3.3], hemi: [0xcfe4ff, 0x5b6c3d, 1.15], rays: 0.55, /* 🎨 ٥٩: شمس أوطى ودافية، سما أصفى، وأشعة نور */
    spawn: { pos: new V(0, heightAt(0, -19) + 0.32, -19), yaw: 0 }, // على منصّتك بحلقة «النبع»
  };
  // 🧭 الأرض: الفيزياء تقرا الارتفاع مباشرة (بدون صناديق)
  L.terrain = { h: heightAt, box: { active: true, terrain: true, delta: new V(), min: new V(-1e5, -1e5, -1e5), max: new V(1e5, 1e5, 1e5), ledge: false, run: false } };

  /* أرض الوادي: قطعة وحدة، ألوانها من الارتفاع والميلان */
  { const N = lite ? 160 : 230, S2 = M.half * 2, g = new THREE.PlaneGeometry(S2, S2, N, N); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
    const grass = [new THREE.Color(0x4f7d33), new THREE.Color(0x6b9441), new THREE.Color(0x3c6629)], sand = new THREE.Color(0xd9c690), rock = new THREE.Color(0x7d776e), ash = new THREE.Color(0x3a3533), gold = new THREE.Color(0xb8b04a), dirt = new THREE.Color(0x8a7350);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), h = heightAt(x, z), sl = slopeAt(x, z), n = fbm(x / 9, z / 9);
      c.copy(grass[0]).lerp(grass[1], n).lerp(grass[2], Math.max(0, fbm(x / 40 + 7, z / 40) - 0.5) * 1.6);
      const dm = Math.hypot(x - M.meadow.x, z - M.meadow.z); if (dm < M.meadow.r + 15) c.lerp(gold, (1 - ss(M.meadow.r - 10, M.meadow.r + 15, dm)) * 0.55);
      if (Math.hypot(x - M.ruins.x, z - M.ruins.z) < M.ruins.r + 6) c.lerp(dirt, 0.35 * n + 0.2);
      const wet = Math.max(1 - ss(M.lake.r - 6, M.lake.r + 12, Math.hypot(x - M.lake.x, z - M.lake.z)), 1 - ss(8, 16, Math.hypot(x - M.fall.x - 8.5, z - M.fall.z)));
      if (h < M.waterY + 1.3) c.lerp(sand, ss(M.waterY + 1.3, M.waterY + 0.2, h) * wet); /* 🏖️ الرمل بس على شط البحيرة والبركة */
      else if (h < 1.2) c.lerp(grass[2], ss(1.2, -1.5, h) * 0.5 * (1 - wet)); /* الأرض الواطية: عشب أغمق وأخصب */
      if (h < M.waterY - 0.5) c.lerp(new THREE.Color(0x6b6a4f), 0.6);
      c.lerp(rock, ss(0.7, 1.3, sl) * 0.9);
      const dv = Math.hypot(x - M.volcano.x, z - M.volcano.z); if (dv < M.volcano.r) c.lerp(ash, ss(M.volcano.r, M.volcano.r * 0.45, dv));
      if (h > 30) c.lerp(rock, ss(30, 50, h) * 0.7);
      if (h > 52) c.lerp(new THREE.Color(0xf1f5f9), ss(52, 66, h + n * 8) * (1 - ss(0.9, 1.6, sl) * 0.6)); /* 🏔️ ثلج على قمم الحدود */
      p.setY(i, h); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
    const gm = own(new THREE.MeshLambertMaterial({ vertexColors: true }));
    // 🎨 تفاصيل الأرض: بقع عشب فاتحة وغامقة بثلاث أحجام، عشان ما تبين لون واحد مسطّح
    gm.onBeforeCompile = (sh) => { sh.uniforms.gTex = { value: grassTex() }; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <project_vertex>', '#include <project_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D gTex;varying vec3 vWp;float gh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y);}')
        .replace('#include <color_fragment>', '#include <color_fragment>\nfloat n1=gn(vWp.xz*.11),n2=gn(vWp.xz*.6),n3=gn(vWp.xz*3.1);diffuseColor.rgb*=.64+.46*n1+.2*n2+.12*n3;float fd=1.-smoothstep(25.,70.,distance(vWp,cameraPosition));float gt=texture2D(gTex,vWp.xz*.2).r*.6+texture2D(gTex,vWp.xz*.061+.37).r*.4;diffuseColor.rgb*=mix(1.,.3+gt*1.4,fd*.9);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.25,1.12,.62),smoothstep(.5,.85,gn(vWp.xz*.045+7.))*.6);'); };
    gm.customProgramCacheKey = () => 'valleyGround';
    const ground = new THREE.Mesh(g, gm); L.groundGeo = g; ground.receiveShadow = true; ground.userData.nobatch = true; L.add(ground);
    L.groundAO = (list) => { /* 🌳 ظل ناعم تحت الشجر والصخور (الأرض أغمق حولها) */ const st = S2 / N;
      for (const t of list) { const ci = Math.round((t.x + M.half) / st), cj = Math.round((t.z + M.half) / st), R0 = Math.max(1, Math.ceil(t.r / st));
        for (let j = cj - R0; j <= cj + R0; j++) for (let i = ci - R0; i <= ci + R0; i++) { if (i < 0 || j < 0 || i > N || j > N) continue; const k = j * (N + 1) + i, d = Math.hypot(p.getX(k) - t.x, p.getZ(k) - t.z) / t.r; if (d >= 1) continue; const f = 1 - (1 - d * d) * t.k; for (const a of [col, col0]) { a[k * 3] *= f; a[k * 3 + 1] *= f; a[k * 3 + 2] *= f; } } }
      g.attributes.color.needsUpdate = true; };
    const col0 = col.slice(), black = new THREE.Color(0x1d1a19), rubble = new THREE.Color(0x6e6358);
    // 🌋 بعد الثوران: نعيد ارتفاع الأرض بالمناطق اللي تغيّرت، ونلوّنها (صخر الانهيار، والحمم السودا)
    L.reshapeGround = (zones) => { const inZ = (x, z) => zones.some((r) => x > r[0] && x < r[1] && z > r[2] && z < r[3]);
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); if (!inZ(x, z)) continue; const h = heightAt(x, z), dh = Math.abs(h - p.getY(i)); p.setY(i, h);
        if (dh > 0.3) { c.setRGB(col0[i * 3], col0[i * 3 + 1], col0[i * 3 + 2]).lerp(rubble, Math.min(0.85, 0.35 + dh * 0.08)); col0[i * 3] = c.r; col0[i * 3 + 1] = c.g; col0[i * 3 + 2] = c.b; col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; } }
      p.needsUpdate = true; g.attributes.color.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere(); };
    // 🌫️ الرماد يغطي الوادي (أثقل قرب الجبل) — k من ٠ لـ١، وlava: نقاط الحمم اللي بردت (تصير صخر أسود)
    L.ashGround = (k, lava) => { for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), dv = Math.hypot(x - M.volcano.x, z - M.volcano.z);
        c.setRGB(col0[i * 3], col0[i * 3 + 1], col0[i * 3 + 2]).lerp(ash, k * (0.12 + 0.6 * (1 - ss(40, 330, dv))));
        if (lava && dv < 175) for (const q of lava) { const d = (x - q.x) * (x - q.x) + (z - q.z) * (z - q.z); if (d < q.r * q.r) { c.lerp(black, 0.85); break; } }
        col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
      g.attributes.color.needsUpdate = true; };
  }
  // حدود غير مرئية (الجبال المحيطة تكمّلها بالشكل)
  for (const s of [-1, 1]) { K.plat({ x: s * 290, y: 120, z: 0, w: 4, d: 600, h: 200, hidden: true, rock: false, ledge: false }).active = true; K.plat({ x: 0, y: 120, z: s * 290, w: 600, d: 4, h: 200, hidden: true, rock: false, ledge: false }).active = true; }
  /* 🏔️ الجبال البعيدة صارت سلاسل حقيقية (valley-gfx.js) */

  /* 💧 البحيرة الزرقاء (حلوة… ومسمومة لاحقاً بالمرحلة ٤٩.٣) */
  K.water({ x0: M.lake.x - M.lake.r - 4, x1: M.lake.x + M.lake.r + 4, z0: M.lake.z - M.lake.r - 4, z1: M.lake.z + M.lake.r + 4, y0: -8, y1: M.waterY, color: 0x1e9fd0, hidden: true }); /* 🌊 الشكل من valley-gfx.js، وهذا للسباحة بس */

  /* 🌲 الشجر: رسم جماعي (صنوبر، شجر مدوّر، شجر مزهر) + جذوع تصد */
  const R = (() => { let s = 1337; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const okSpot = (x, z, pad = 0) => { const h = heightAt(x, z); if (h < M.waterY + 0.8 || slopeAt(x, z) > 0.9 || h > 34) return false;
    if (Math.hypot(x - M.spring.x, z - M.spring.z) < M.spring.r + 8 + pad) return false; if (Math.hypot(x - M.ruins.x, z - M.ruins.z) < M.ruins.r - 4) return false;
    if (Math.hypot(x - M.volcano.x, z - M.volcano.z) < M.volcano.r * 0.55) return false; if (Math.hypot(x - M.fall.x - 4, z - M.fall.z) < 20) return false; if (Math.hypot(x - M.secret.x, z - M.secret.z) < 9) return false;
    if (Math.hypot(x - M.rockCave.x, z - M.rockCave.z) < 16 || Math.hypot(x - M.vault.x, z - M.vault.z) < 10) return false; if (x < -116 && x > -182 && Math.abs(z - M.ramp2) < 17) return false; if (Math.hypot(x - 104.8, z - 223.3) < 9 || Math.hypot(x + 201, z - 38) < 7) return false; return true; }; // أماكن المخابئ ومنحدر الانهيار الجاي
  const forest = (x, z) => fbm(x / 55 + 100, z / 55 - 30);
  const trees = [];
  for (let i = 0; i < (lite ? 2600 : 4200) && trees.length < (lite ? 420 : 720); i++) {
    const x = (R() - 0.5) * 540, z = (R() - 0.5) * 540; if (!okSpot(x, z)) continue;
    const f = forest(x, z), dm = Math.hypot(x - M.meadow.x, z - M.meadow.z); if (dm < M.meadow.r) continue;
    if (R() > (f > 0.55 ? 0.9 : f > 0.45 ? 0.25 : 0.05)) continue;
    trees.push({ x, z, y: heightAt(x, z), s: 0.8 + R() * 0.7, k: f > 0.6 ? 0 : R() < 0.22 ? 2 : (R() < 0.5 ? 0 : 1), r: R() * 6.28 });
  }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new V(), pos = new V(), up = new V(0, 1, 0);
  L.treeMats = [];
  const inst = (geo, mat, list, f, color) => { L.treeMats.push(mat); const im = new THREE.InstancedMesh(geo, own(mat), list.length); list.forEach((t, i) => { f(t, pos, sc); q.setFromAxisAngle(up, t.r); m4.compose(pos, q, sc); im.setMatrixAt(i, m4); if (color) im.setColorAt(i, color(t)); });
    im.castShadow = true; im.receiveShadow = true; im.computeBoundingSphere(); L.add(im); return im; };
  const trunkG = new THREE.CylinderGeometry(0.18, 0.32, 1, 6); trunkG.translate(0, 0.5, 0);
  /* 🌲 تيجان الشجر: طبقات أكثر، حوافها متكسّرة، والداخل والأسفل أغمق (ظل) والفوق أفتح (شمس) */
  const shadeY = (g, lo, hi, jit) => { const p = g.attributes.position, col = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = Math.max(0, Math.min(1, (y - lo) / (hi - lo))), r = Math.hypot(x, z), n = hash(Math.round(x * 5), Math.round(y * 5 + z * 3)); const v = 0.5 + k * 0.55 + Math.min(0.15, r * 0.05) + (n - 0.5) * jit; col[i * 3] = v * 0.96; col[i * 3 + 1] = v; col[i * 3 + 2] = v * 0.9; } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g; };
  const bumpy = (g, amt, seed) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = hash(Math.round(x * 4 + seed), Math.round(y * 4 + z * 4)) - 0.5; const r = Math.hypot(x, z) || 1; p.setXYZ(i, x + x / r * n * amt, y + n * amt * 0.5, z + z / r * n * amt); } return g; };
  const pineG = (() => { const parts = []; for (let k = 0; k < 4; k++) { const c = new THREE.ConeGeometry(2.0 - k * 0.42, 2.3, 9, 2); const p = c.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < -1.1) p.setY(i, p.getY(i) - 0.28 + hash(i, k) * 0.2); c.translate(0, 2.0 + k * 1.15, 0); parts.push(c.toNonIndexed()); } const g = mergeSimple(parts); bumpy(g, 0.22, 3); g.computeVertexNormals(); return shadeY(g, 0.8, 6.4, 0.18); })();
  const roundG = (() => { const parts = []; for (const [x, y, z, r] of [[0, 3.7, 0, 1.75], [0.95, 3.25, 0.35, 1.25], [-0.85, 3.35, -0.45, 1.3], [0.2, 4.55, -0.3, 1.2], [-0.3, 3.0, 0.9, 1.1]]) { const s = new THREE.IcosahedronGeometry(r, 1); s.translate(x, y, z); parts.push(s); } const g = mergeSimple(parts); bumpy(g, 0.3, 7); g.scale(1, 0.92, 1); g.computeVertexNormals(); return shadeY(g, 1.8, 5.6, 0.2); })();
  // الشجر القريب من الكاميرا يختفي بنقاط ناعمة (ما يسد الشوف)
  const nearFade = (m) => { m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <project_vertex>', '#include <project_vertex>\nvWp=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n{float fd=smoothstep(2.,5.5,distance(vWp,cameraPosition));float dth=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453);if(dth>fd)discard;}'); }; m.customProgramCacheKey = () => 'nearFade'; return m; };
  // 🌬️ الريح تحرّك أطراف التاج شوي (الجذع ثابت)
  const leafWind = (m) => { const prev = m.onBeforeCompile; m.vertexColors = true; m.onBeforeCompile = (sh, r) => { prev.call(m, sh, r); sh.uniforms.uT = L.windT; sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 lp=instanceMatrix*vec4(0.,0.,0.,1.);float lw=sin(uT*1.1+lp.x*.07+lp.z*.05)*.6+sin(uT*2.3+lp.x*.3)*.25;transformed.x+=max(0.,position.y-2.)*.045*lw;transformed.z+=max(0.,position.y-2.)*.03*lw;'); }; m.customProgramCacheKey = () => 'leafWind'; return m; };
  const byK = [0, 1, 2].map((k) => trees.filter((t) => t.k === k));
  const trunkI = inst(trunkG, new THREE.MeshLambertMaterial({ color: 0x5a3d26 }), trees, (t, p, s) => { p.set(t.x, t.y - 0.1, t.z); s.set(t.s, t.s * (t.k === 0 ? 3.2 : 3.4), t.s); });
  const leafI = [];
  leafI[0] = inst(pineG, leafWind(nearFade(new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }))), byK[0], (t, p, s) => { p.set(t.x, t.y, t.z); s.setScalar(t.s * 0.95); }, (t) => new THREE.Color().setHSL(0.33 + hash(t.x, 1) * 0.05, 0.45, 0.22 + hash(t.z, 2) * 0.08));
  leafI[1] = inst(roundG, leafWind(nearFade(new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }))), byK[1], (t, p, s) => { p.set(t.x, t.y, t.z); s.setScalar(t.s); }, (t) => new THREE.Color().setHSL(0.25 + hash(t.x, 3) * 0.08, 0.5, 0.3 + hash(t.z, 4) * 0.1));
  leafI[2] = inst(roundG, leafWind(nearFade(new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }))), byK[2], (t, p, s) => { p.set(t.x, t.y, t.z); s.setScalar(t.s * 0.95); }, (t) => new THREE.Color([0xb7a2ea, 0xa58fdc, 0xcdbdf3, 0xd3b2e8][Math.floor(hash(t.x, t.z) * 4)])); /* 🌸 لون زهر الجاكرندا (بنفسجي ← وردي) عشان يطابق الشجر الحقيقي القريب */
  // 🔥 الحمم تحرق الشجر: الورق يختفي، ويبقى جذع أسود قصير (test(x,z) = صح إذا المكان داخل الحمم)
  L.burnTrees = (test) => { const z0 = new THREE.Matrix4().makeScale(0, 0, 0); let n = 0;
    trees.forEach((t, i) => { if (!test(t.x, t.z)) return; n++; q.setFromAxisAngle(up, t.r); m4.compose(pos.set(t.x, t.y - 0.1, t.z), q, sc.set(t.s * 0.8, t.s * 1.1, t.s * 0.8)); trunkI.setMatrixAt(i, m4); t.burnt = true; });
    for (const k of [0, 1, 2]) byK[k].forEach((t, i) => { if (t.burnt) leafI[k].setMatrixAt(i, z0); });
    trunkI.instanceMatrix.needsUpdate = true; for (const im of leafI) im.instanceMatrix.needsUpdate = true; return n; };
  for (const t of trees) L.boxes.push(box(t.x, t.y, t.z, 0.35 * t.s, 4.5 * t.s));
  L.groundAO(trees.map((t) => ({ x: t.x, z: t.z, r: 4.2 * t.s, k: 0.3 })));
  /* 🌳 الشجر القريب منك = شجرة حقيقية (Poly Haven CC0): صنوبر، وجاكرندا خضراء ومزهرة. والبعيد يبقى الخفيف */
  /* 📱 الجوال (lite) ياخذ ميزانية أصغر، وتنقص لحالها لو ثقل */
  L.treeList = trees; addRealTrees(L, { trees, byK, trunkI, leafI, max: lite ? 10 : 18, near: lite ? 2 : 4, start: lite ? 8 : 18, min: lite ? 4 : 6, petals: lite ? 90 : 160 });

  /* 🪨 صخور (الكبيرة تصد) */
  const rocks = []; for (let i = 0; i < (lite ? 500 : 900) && rocks.length < (lite ? 160 : 280); i++) { const x = (R() - 0.5) * 540, z = (R() - 0.5) * 540; if (!okSpot(x, z, -8)) continue; rocks.push({ x, z, y: heightAt(x, z), s: 0.4 + Math.pow(R(), 3) * 3.2, r: R() * 6.28 }); }
  const rockG = new THREE.DodecahedronGeometry(1, 0); rockG.scale(1.2, 0.75, 1);
  const rockI = inst(rockG, new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), rocks, (t, p, s) => { p.set(t.x, t.y + t.s * 0.25, t.z); s.setScalar(t.s); }, (t) => new THREE.Color().setHSL(0.08, 0.06, 0.42 + hash(t.x, t.z) * 0.15));
  addRealRocks(L, { rocks, rockI, max: lite ? 24 : 50 }); /* 🪨 الصخور القريبة = صخور حقيقية بطحلب (Poly Haven CC0) */
  for (const t of rocks) if (t.s > 1.2) L.boxes.push(box(t.x, t.y, t.z, t.s * 0.9, t.s * 0.9));
  L.groundAO(rocks.filter((t) => t.s > 0.8).map((t) => ({ x: t.x, z: t.z, r: t.s * 2.2, k: 0.25 })));

  /* ⛲ «النبع»: ساحة البداية (حجر دائري ونافورة وصناديق المؤن) */
  { const st = mat('sand'), wd = mat('wood');
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(M.spring.r, M.spring.r + 0.6, 0.5, 48), st); disc.position.set(0, M.spring.y - 0.24, 0); disc.receiveShadow = true; L.add(disc);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.45, 8, 36), st); ring.rotation.x = Math.PI / 2; ring.position.set(0, M.spring.y + 0.4, 0); ring.castShadow = true; L.add(ring);
    K.plat({ x: 0, y: M.spring.y + 0.85, z: 0, w: 6.2, d: 6.2, h: 0.85, hidden: true, rock: false, ledge: false }).active = true;
    const wat = new THREE.Mesh(new THREE.CircleGeometry(3, 32), own(new THREE.MeshStandardMaterial({ color: 0x7dd3fc, roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.85 }))); wat.rotation.x = -Math.PI / 2; wat.position.set(0, M.spring.y + 0.55, 0); wat.userData.nobatch = true; L.add(wat);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 2.6, 10), st); col.position.set(0, M.spring.y + 1.3, 0); col.castShadow = true; L.add(col);
    const jet = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: dotTex(), color: 0xe0f7ff, size: 0.18, transparent: true, opacity: 0.85, depthWrite: false })); const JN = 160, jp = new Float32Array(JN * 3), jv = [];
    for (let i = 0; i < JN; i++) jv.push({ t: Math.random() * 1.2, a: Math.random() * 6.28 }); jet.geometry.setAttribute('position', new THREE.BufferAttribute(jp, 3)); jet.frustumCulled = false; jet.userData.dyn = true; L.add(jet);
    L.anim.push((dt) => { for (let i = 0; i < JN; i++) { const j = jv[i]; j.t = (j.t + dt) % 1.2; const r = j.t * 1.6; jp[i * 3] = Math.cos(j.a) * r; jp[i * 3 + 1] = M.spring.y + 2.6 + 3.2 * j.t - 5 * j.t * j.t; jp[i * 3 + 2] = Math.sin(j.a) * r; } jet.geometry.attributes.position.needsUpdate = true; });
    // صناديق المؤن صارت تنفتح (survival.js)
  }

  /* 🏛️ الأطلال القديمة */
  { const X = M.ruins.x, Z = M.ruins.z, Y = M.ruins.y; const R2 = (() => { let s = 99; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; K.column({ x: X + Math.cos(a) * 15, y: Y, z: Z + Math.sin(a) * 15, h: 2 + R2() * 5, broken: R2() < 0.6, m: 'sand' }); }
    K.plat({ x: X, y: Y + 0.4, z: Z, w: 12, d: 12, h: 0.4, m: 'sand', rock: false, tile: 3 });
    for (const [dx, dz, w, d, h] of [[-9, -4, 1, 9, 3.2], [8, 6, 10, 1, 2.4], [3, -10, 6, 1, 4]]) K.plat({ x: X + dx, y: Y + h, z: Z + dz, w, d, h, m: 'sand', rock: false });
  }

  /* 🏔️ الجرف والشلال وكهف خلفه */
  { const F = M.fall, top = heightAt(F.x - 16, F.z) + 0.4, fy = 0.15, frontX = F.x + 1.6;
    const rk = own(new THREE.MeshStandardMaterial({ color: 0x6b655d, roughness: 1, flatShading: true }));
    // صخرة بشكل طبيعي (صندوق مكسّر بالضجيج) + صاد مطابق لحجمها
    const rockBlock = (x0, x1, y0, y1, z0, z1, cam) => { const w = x1 - x0, h = y1 - y0, d = z1 - z0, g = new THREE.BoxGeometry(w, h, d, Math.ceil(w / 1.5), Math.ceil(h / 1.5), Math.ceil(d / 1.5)), pp = g.attributes.position;
      for (let i = 0; i < pp.count; i++) { const X = pp.getX(i), Y = pp.getY(i), Z = pp.getZ(i), n = hash(Math.round((X + x0) * 3), Math.round((Y + y0) * 3 + (Z + z0) * 7)) - 0.5; pp.setXYZ(i, X + n * 0.5, Y + n * 0.35, Z + n * 0.5); }
      g.computeVertexNormals(); const m = new THREE.Mesh(g, rk); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); m.castShadow = m.receiveShadow = true; L.add(m); if (cam) L.camMeshes.push(m);
      L.boxes.push({ ...box(m.position.x, y0, m.position.z, 0, 0), min: new V(x0, y0, z0), max: new V(x1, y1, z1) }); return m; };
    const zc = F.z, X0 = F.x - 13;
    rockBlock(X0, frontX, fy + 4.4, top, zc - 6, zc + 6, true);            // سقف الكهف وواجهة الجرف فوقه
    rockBlock(X0, frontX, fy - 1, fy + 4.4, zc - 6, zc - 4.2, true);       // جدار يمين
    rockBlock(X0, frontX, fy - 1, fy + 4.4, zc + 4.2, zc + 6, true);       // جدار يسار
    rockBlock(X0 - 1, X0 + 1.2, fy - 1, fy + 4.4, zc - 4.2, zc + 4.2, true); // آخر الكهف
    // الشلال: ينزل من فوق الجرف قدّام فتحة الكهف لين البركة
    const wy = M.waterY + 0.02, fh = top - wy;
    const fm = own(new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, lum: { value: 1 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      /* 🏞️ ٥٩: خيوط ماء حقيقية تنزل (ضجيج يتحرك)، ورغوة بيضا تحت */
      fragmentShader: 'uniform float t,lum;varying vec2 vU;float hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}void main(){vec2 p=vec2(vU.x*22.,vU.y*' + (fh * 0.7).toFixed(1) + '+t*3.2);float s=nn(p)*.6+nn(p*vec2(2.3,1.4)+5.)*.4;float st=smoothstep(.3,.85,s);vec3 c=mix(vec3(.42,.66,.8),vec3(1.),st*.8);float fo=1.-smoothstep(0.,.14,vU.y);c=mix(c,vec3(1.),fo*.85);float e=smoothstep(0.,.07+.05*nn(vec2(vU.y*9.,t)),vU.x)*(1.-smoothstep(.9-.05*nn(vec2(vU.y*7.,t+3.)),1.,vU.x));gl_FragColor=vec4(c*1.5*lum,(.5+.38*st+fo*.3)*e);}' }));
    const fall = new THREE.Mesh(new THREE.PlaneGeometry(8.4, fh, 1, 1), fm); fall.rotation.y = Math.PI / 2; fall.position.set(frontX + 0.35, wy + fh / 2, zc); fall.userData.dyn = true; L.add(fall);
    // حافة الماء فوق الجرف (منين يطيح)
    const lip = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 8.4, 10, 1, false, 0, Math.PI), fm); lip.rotation.x = Math.PI / 2; lip.rotation.z = Math.PI / 2; lip.position.set(frontX - 0.1, top, zc); lip.userData.dyn = true; L.add(lip);
    // رذاذ دائري
    const mist = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: dotTex(), color: 0xffffff, size: 1.1, transparent: true, opacity: 0.4, depthWrite: false })); const MN = lite ? 60 : 120, mp = new Float32Array(MN * 3), mv = [];
    for (let i = 0; i < MN; i++) mv.push({ t: Math.random() * 2, z: (Math.random() - 0.5) * 8, a: Math.random() * 6.28 }); mist.geometry.setAttribute('position', new THREE.BufferAttribute(mp, 3)); mist.frustumCulled = false; mist.userData.dyn = true; L.add(mist);
    L.anim.push((dt, t) => { fm.uniforms.t.value = t; fm.uniforms.lum.value = 1 - (L.night || 0) * 0.72; /* بالليل الشلال ما يضوي */ for (let i = 0; i < MN; i++) { const m = mv[i]; m.t = (m.t + dt) % 2; mp[i * 3] = frontX + 1 + m.t * 2.2 * (0.6 + 0.4 * Math.cos(m.a)); mp[i * 3 + 1] = wy + 0.2 + m.t * 1.4; mp[i * 3 + 2] = zc + m.z + m.t * Math.sin(m.a) * 1.2; } mist.geometry.attributes.position.needsUpdate = true; });
    const cx = F.x - 5, cy = fy;
    const glow = new THREE.PointLight(0x7dd3fc, 6, 10, 2); glow.position.set(cx, cy + 2, zc); L.add(glow);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.35), own(new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x38bdf8, emissiveIntensity: 1.5 }))); gem.position.set(cx - 3, cy + 0.8, zc); gem.userData.dyn = true; L.add(gem);
    L.anim.push((dt, t) => { gem.rotation.y = t; gem.position.y = cy + 0.8 + Math.sin(t * 2) * 0.1; });
    K.trigger({ x: cx, z: zc, r: 3.5, text: '💧 كهف ورا الشلال! هنا بيكون فيه أسرار ومخابي… (تنفتح بالخطوات الجاية)' });
  }

  /* 🌋 جبل الرماد: فوهة تتوهج ودخان */
  { const Vc = M.volcano, top = heightAt(Vc.x + Vc.crater + 1, Vc.z);
    // بحيرة الحمم بالفوهة صارت بملف البركان (volcano.js)
    const lg = new THREE.PointLight(0xff6a2a, 40, 120, 1.6); lg.position.set(Vc.x, top + 6, Vc.z); L.add(lg); L.volcLight = lg;
    const SN = lite ? 60 : 120, sp = new Float32Array(SN * 3), sv = []; const smoke = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: dotTex(), color: 0x6b6461, size: 9, transparent: true, opacity: 0.35, depthWrite: false, sizeAttenuation: true })); L.volcSmoke = smoke.material; L.volcRate = 1;
    for (let i = 0; i < SN; i++) sv.push({ t: Math.random() * 14, x: (Math.random() - 0.5) * 10, z: (Math.random() - 0.5) * 10 }); smoke.geometry.setAttribute('position', new THREE.BufferAttribute(sp, 3)); smoke.frustumCulled = false; smoke.userData.dyn = true; L.add(smoke);
    L.anim.push((dt) => { dt *= L.volcRate; for (let i = 0; i < SN; i++) { const s = sv[i]; s.t = (s.t + dt) % 14; sp[i * 3] = Vc.x + s.x * (1 + s.t * 0.4) + s.t * 2.5; sp[i * 3 + 1] = top + s.t * 5; sp[i * 3 + 2] = Vc.z + s.z * (1 + s.t * 0.4); } smoke.geometry.attributes.position.needsUpdate = true; });
  }

  /* 🌿 العشب والورد والفراشات: حولك بس (يتحركون معك بنفس الأماكن الثابتة) */
  const grassN = lite ? 4500 : 12000, flowerN = lite ? 1800 : 3600, bflyN = lite ? 30 : 60;
  const blade = (w, h, bend) => { const v = [[-w, 0], [w, 0], [-w * 0.6, h * 0.55], [w * 0.6, h * 0.55], [0, h]], P = []; for (const i of [0, 1, 2, 1, 3, 2, 2, 3, 4]) { const [x, y] = v[i]; P.push(x, y, (y / h) * (y / h) * bend); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); return g; };
  const tuft = (() => { const parts = [], NB = lite ? 3 : 7; for (let k = 0; k < NB; k++) { const g = blade(0.024, 0.5 * (0.65 + hash(k, 3) * 0.7), 0.22 + hash(k, 4) * 0.2); g.rotateY(k * Math.PI * 2 / NB + hash(k, 9)); g.rotateZ((hash(k, 5) - 0.5) * 0.45); g.translate((hash(k, 6) - 0.5) * 0.12, 0, (hash(k, 8) - 0.5) * 0.12); parts.push(g); } /* أوراق منحنية مثل العشب الحقيقي */
    const g = mergeSimple(parts); const p = g.attributes.position, col = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const y = Math.min(1, p.getY(i) / 0.62); col[i * 3] = 0.15 + y * y * 0.36; col[i * 3 + 1] = 0.27 + y * 0.4; col[i * 3 + 2] = 0.08 + y * 0.1; } /* جذر غامق (ظل) ← طرف فاتح (شمس) */ g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g; })();
  const sway = (m, amp) => { m.customProgramCacheKey = () => 'sway' + amp; m.onBeforeCompile = (sh) => { sh.uniforms.uT = L.windT; sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nvec4 ip=instanceMatrix*vec4(0.,0.,0.,1.);float wv=sin(uT*1.8+ip.x*.35+ip.z*.25)+.5*sin(uT*3.1+ip.x*.9);transformed.x+=position.y*${amp}*wv;transformed.z+=position.y*${amp * 0.6}*wv;`); }; return m; };
  const grassM = sway(own(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })), 0.16);
  const grassI = new THREE.InstancedMesh(tuft, grassM, grassN), gcol = new THREE.Color(); for (let i = 0; i < grassN; i++) grassI.setColorAt(i, gcol.setRGB(1, 1, 1)); grassI.frustumCulled = false; grassI.receiveShadow = true; L.add(grassI);
  /* 🌿 نباتات حقيقية قريب منك (عشب، سرخس تحت الشجر، ورد أصفر بالمرج) — نفس أماكن العشب المسموحة */
  addRealPlants(L, { lite, trees, meadow: M.meadow, grassM, ok: (x, z) => { const h = heightAt(x, z); if (h < M.waterY + 0.3 || h > 34 || slopeAt(x, z) > 0.85 || Math.hypot(x - M.spring.x, z - M.spring.z) < M.spring.r) return null;
    if (Math.hypot(x - M.volcano.x, z - M.volcano.z) < M.volcano.r * 0.6 || Math.hypot(x - M.rockCave.x, z - M.rockCave.z) < 7 || Math.hypot(x - M.vault.x, z - M.vault.z) < 5) return null; return h; } });
  const stemG = new THREE.CylinderGeometry(0.012, 0.016, 0.42, 3); stemG.translate(0, 0.21, 0);
  const headG = (() => { const parts = []; for (let k = 0; k < 5; k++) { const g = new THREE.SphereGeometry(0.06, 5, 3); g.scale(1, 0.35, 1); g.translate(0.07, 0, 0); g.rotateY(k / 5 * Math.PI * 2); parts.push(g); } const c = new THREE.SphereGeometry(0.035, 5, 3); parts.push(c); const g = mergeSimple(parts); g.translate(0, 0.43, 0); return g; })();
  const stemI = new THREE.InstancedMesh(stemG, sway(own(new THREE.MeshLambertMaterial({ color: 0x3f7d2a })), 0.2), flowerN), headI = new THREE.InstancedMesh(headG, sway(own(new THREE.MeshLambertMaterial({ color: 0xffffff })), 0.2), flowerN);
  stemI.frustumCulled = headI.frustumCulled = false; L.add(stemI); L.add(headI);
  const PAL = [0xef4444, 0xfacc15, 0xffffff, 0xa855f7, 0xf472b6, 0xfb923c, 0x60a5fa, 0xfde047, 0xc084fc].map((c) => new THREE.Color(c));
  for (let i = 0; i < flowerN; i++) headI.setColorAt(i, PAL[0]);
  const bflyG = (() => { const g = new THREE.BufferGeometry(); const v = new Float32Array([0, 0, 0, -0.16, 0.02, 0.1, -0.14, 0.02, -0.08, 0, 0, 0, 0.16, 0.02, 0.1, 0.14, 0.02, -0.08]); g.setAttribute('position', new THREE.BufferAttribute(v, 3)); g.setAttribute('wing', new THREE.BufferAttribute(new Float32Array([0, -1, -1, 0, 1, 1]), 1)); g.computeVertexNormals(); return g; })();
  const bflyM = own(new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }));
  bflyM.onBeforeCompile = (sh) => { sh.uniforms.uT = L.windT; sh.vertexShader = 'uniform float uT;attribute float wing;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 ip=instanceMatrix*vec4(0.,0.,0.,1.);float fl=sin(uT*18.+ip.x*3.+ip.z*2.);transformed.y+=abs(wing)*abs(transformed.x)*fl*3.;transformed.x*=.6+.4*cos(fl);'); };
  const bflyI = new THREE.InstancedMesh(bflyG, bflyM, bflyN); bflyI.frustumCulled = false; L.add(bflyI);
  const BPAL = [0xfde047, 0xf97316, 0x60a5fa, 0xf0abfc, 0xffffff, 0x34d399].map((c) => new THREE.Color(c)); const bfly = [];
  for (let i = 0; i < bflyN; i++) { bflyI.setColorAt(i, BPAL[i % BPAL.length]); bfly.push({ x: 0, z: 0, y: 1, a: Math.random() * 6.28, sp: 0.8 + Math.random() * 0.8, ph: Math.random() * 6.28, home: null }); }
  const flowerDens = (x, z) => { const dm = Math.hypot(x - M.meadow.x, z - M.meadow.z); return 0.12 + Math.max(0, fbm(x / 26 + 3, z / 26 - 8) - 0.5) * 1.6 + (dm < M.meadow.r ? 0.6 : 0); };
  let cx0 = 1e9, cz0 = 1e9;
  const refill = (px, pz) => {
    cx0 = px; cz0 = pz; let gi = 0, fi = 0; const RG = lite ? 34 : 46, RF = lite ? 48 : 64;
    // عشب: شبكة (١م بالجوال الضعيف، ٠٫٨م غيره)، وكل خلية فيها خصلة بمكان ثابت
    const GS = lite ? 1 : 0.8, x0 = Math.floor((px - RG) / GS), x1 = Math.ceil((px + RG) / GS), z0 = Math.floor((pz - RG) / GS), z1 = Math.ceil((pz + RG) / GS);
    for (let ix = x0; ix <= x1 && gi < grassN; ix++) for (let iz = z0; iz <= z1 && gi < grassN; iz++) {
      const x = ix * GS, z = iz * GS, dx = x - px, dz = z - pz; if (dx * dx + dz * dz > RG * RG) continue; const hr = hash(x, z); if (hr > 0.62) continue;
      const gx = x + hash(z, x) * GS, gz = z + hash(x + 7, z - 3) * GS, h = heightAt(gx, gz); if (h < M.waterY + 0.25 || h > 36 || Math.hypot(gx - M.spring.x, gz - M.spring.z) < M.spring.r || (L.calmRug && L.calmRug(gx, gz))) continue;
      if (Math.hypot(gx - M.volcano.x, gz - M.volcano.z) < M.volcano.r * 0.6 || Math.hypot(gx - M.rockCave.x, gz - M.rockCave.z) < 7 || Math.hypot(gx - M.vault.x, gz - M.vault.z) < 5) continue;
      const s = 0.7 + hr * 0.9; q.setFromAxisAngle(up, hr * 40); m4.compose(pos.set(gx, h - 0.03, gz), q, sc.set(s, s * (0.8 + hash(gz, gx) * 0.6), s)); grassI.setMatrixAt(gi, m4);
      /* 🎨 كل خصلة لونها: بقع أصفر خفيف وأخضر غامق مثل المرج الحقيقي */ const pn = fbm(gx / 18, gz / 18), dm = Math.hypot(gx - M.meadow.x, gz - M.meadow.z); gcol.setRGB(0.88 + pn * 0.3 + (dm < M.meadow.r ? 0.15 : 0), 0.9 + pn * 0.16, 0.8 + hash(gx, gz) * 0.2); grassI.setColorAt(gi++, gcol);
    }
    grassI.count = gi; grassI.instanceMatrix.needsUpdate = true; if (grassI.instanceColor) grassI.instanceColor.needsUpdate = true;
    const step = 1.5, fx0 = Math.floor((px - RF) / step), fx1 = Math.ceil((px + RF) / step), fz0 = Math.floor((pz - RF) / step), fz1 = Math.ceil((pz + RF) / step);
    for (let ix = fx0; ix <= fx1 && fi < flowerN; ix++) for (let iz = fz0; iz <= fz1 && fi < flowerN; iz++) {
      const x = ix * step + hash(ix + 31, iz) * step, z = iz * step + hash(ix, iz + 17) * step, dx = x - px, dz = z - pz; if (dx * dx + dz * dz > RF * RF) continue;
      const d = flowerDens(x, z); if (hash(ix * 3.1, iz * 1.7) > d || (L.calmRug && L.calmRug(x, z))) continue; const h = heightAt(x, z); if (h < M.waterY + 0.4 || h > 30 || slopeAt(x, z) > 0.8 || Math.hypot(x - M.spring.x, z - M.spring.z) < M.spring.r) continue;
      if (Math.hypot(x - M.volcano.x, z - M.volcano.z) < M.volcano.r * 0.6 || Math.hypot(x - M.rockCave.x, z - M.rockCave.z) < 7 || Math.hypot(x - M.vault.x, z - M.vault.z) < 5) continue;
      const s = 0.8 + hash(iz, ix) * 0.7; q.setFromAxisAngle(up, hash(ix, iz * 2) * 6.28); m4.compose(pos.set(x, h - 0.02, z), q, sc.set(s, s, s)); stemI.setMatrixAt(fi, m4); headI.setMatrixAt(fi, m4);
      // ألوان بقع: نفس المنطقة نفس الألوان تقريباً (مثل الطبيعة)
      const pc = Math.floor((fbm(x / 14, z / 14) * 2.3 + hash(ix, iz) * 0.6) * PAL.length) % PAL.length; const dm = Math.hypot(x - M.meadow.x, z - M.meadow.z);
      headI.setColorAt(fi, dm < M.meadow.r && hash(ix, iz + 5) < 0.75 ? PAL[hash(ix, iz + 9) < 0.5 ? 1 : 7] : PAL[pc]); fi++;
    }
    stemI.count = headI.count = fi; stemI.instanceMatrix.needsUpdate = headI.instanceMatrix.needsUpdate = true; if (headI.instanceColor) headI.instanceColor.needsUpdate = true;
  };
  L.anim.push((dt, t) => {
    L.windT.value = t; const P = L.P; if (!P) return; const px = P.pos.x, pz = P.pos.z;
    if (Math.hypot(px - cx0, pz - cz0) > 7) refill(px, pz);
    // الفراشات: تطير قريب منك، وتهرب إذا قرّبت حيل
    for (let i = 0; i < bflyN; i++) { const b = bfly[i];
      if (!b.home || Math.hypot(b.x - px, b.z - pz) > 32) { const a = Math.random() * 6.28, r = 8 + Math.random() * 20; b.x = px + Math.cos(a) * r; b.z = pz + Math.sin(a) * r; b.home = { x: b.x, z: b.z }; }
      const dp = Math.hypot(b.x - px, b.z - pz), flee = dp < 2.2 ? 3 : 1;
      b.a += (Math.sin(t * 0.9 + b.ph) * 1.6 + (Math.atan2(b.home.z - b.z, b.home.x - b.x) - b.a) * 0.15) * dt;
      b.x += Math.cos(b.a) * b.sp * flee * dt + (dp < 2.2 ? (b.x - px) / dp * 2 * dt : 0); b.z += Math.sin(b.a) * b.sp * flee * dt + (dp < 2.2 ? (b.z - pz) / dp * 2 * dt : 0);
      const gh = heightAt(b.x, b.z); b.y = Math.max(gh + 0.4, gh + 0.9 + Math.sin(t * 2.3 + b.ph) * 0.45 + (flee > 1 ? 1.2 : 0));
      q.setFromAxisAngle(up, -b.a + Math.PI / 2); m4.compose(pos.set(b.x, b.y, b.z), q, sc.setScalar(1.1)); bflyI.setMatrixAt(i, m4);
    }
    bflyI.instanceMatrix.needsUpdate = true; bflyI.visible = !(L.night > 0.5); /* 🦋 الفراشات تنام بالليل */
  });

  /* 🦌 الحيوانات (المرحلة ٤٩.٢) */
  addAnimals(L, { heightAt, slopeAt, M, trees, lite });
  /* 💧 البقاء (المرحلة ٤٩.٣) */
  addSurvival(K, L, { heightAt, M, trees });
  /* 🔎 الأشياء المخفية + الخريطة + هدايا البرج (المرحلة ٤٩.٤) */
  addSecrets(K, L, { heightAt, M, trees });
  /* 🌅 ليل ونهار + فوانيس (المرحلة ٤٩.٦) */
  addDayNight(K, L, { cfg });
  addContestants(K, L, { heightAt, M, trees, lite });
  /* 🌋 البركان «غضب الجبل» + درع الرماد + المخابئ + تغيّر الخريطة (المرحلة ٤٩.٧) */
  addVolcano(K, L, { heightAt, M, lite, dotTex, mats: { grassM, stemI, headI, treeMats: L.treeMats } });
  /* 🎨 النقلة بالجرافيكس (٥٩): جبال حقيقية، غيوم، بحيرة، قوس قزح */
  addValleyGfx(K, L, { heightAt, M, lite });

  /* 🧭 لوحة ترحيب + بوابة الرجوع */
  K.portal({ x: 0, y: heightAt(0, -26), z: -26, rot: 0, to: 'hub', label: 'رجوع لساحة البوابات 🌀', color: 0xffd166 });
  K.checkpoint(0, heightAt(0, -19) + 0.32, -19, 0);
  // 🌸 شرح الوادي صار ضمن بطاقة البداية (contestants.js → v_start) — بدل رسالة تطلع وأنت تلعب
  return cfg;
}

/* صندوق تصادم بسيط (جذع شجرة/صخرة/صندوق) */
function box(x, y, z, r, h) { return { min: new V(x - r, y - 0.5, z - r), max: new V(x + r, y + h, z + r), run: false, ledge: false, beam: false, active: true, base: new V(x, y, z), center: new V(x, y, z), delta: new V() }; }
/* دمج قطع بسيطة (نفس السمات) بدون مكتبة إضافية */
function mergeSimple(list) {
  const geos = list.map((g) => (g.index ? g.toNonIndexed() : g)); let n = 0; for (const g of geos) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0;
  for (const g of geos) { if (!g.attributes.normal) g.computeVertexNormals(); pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); return out;
}
