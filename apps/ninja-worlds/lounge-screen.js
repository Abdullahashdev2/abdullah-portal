// شاشة منحنية فخمة للغرفة: سطح منحني (قوس ناعم)، إطار رفيع بحافة تلمع، قاعدة نحيفة،
// ضوء ينعكس على الأرض والكنبة من لون الصورة (نقرأ صورة صغيرة ٢٤×١٤ أربع مرات بالثانية بس)،
// تشغيل ناعم بتوهّج يطلع من النص، ونص الانتظار مرسوم على الانحناء.
// الرسمات: السطح (١) + الإطار والقاعدة مدموجة (١) + الوهج خلفها (١) = ٣.
import * as THREE from 'three';
import { mergeGeometries } from '../saeq-albatal/lib/utils/BufferGeometryUtils.js';

/* TV_W = طول القوس (عرض الصورة الحقيقي على السطح)، والانحناء نصف قطره CURVE_R */
export const TV_W = 4.7, TV_H = 2.64, TV_Y = 1.75, CURVE_R = 7.2;
const TH = TV_W / CURVE_R;
export const SAG = CURVE_R * (1 - Math.cos(TH / 2));
export const CHORD = 2 * CURVE_R * Math.sin(TH / 2);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (k, dt) => 1 - Math.exp(-k * dt);
/* نقطة على القوس: الوسط z=0 والأطراف تتقدّم للمشاهد (z موجب) */
const arcX = (a, r = CURVE_R) => r * Math.sin(a);
const arcZ = (a, r = CURVE_R) => CURVE_R - r * Math.cos(a);

/* السطح المنحني: شبكة ٤٨ عمود × ٦ صفوف (مثلثات مو طويلة ونحيفة — النحيفة تخرّب دقة العمق بكروت الجوال)، uv منتظمة على طول القوس */
export function screenGeo(segs = 48, rows = 6) {
  const pos = [], uv = [], nor = [], idx = [], W = rows + 1;
  for (let i = 0; i <= segs; i++) {
    const u = i / segs, a = (u - 0.5) * TH, x = arcX(a), z = arcZ(a), nx = -Math.sin(a), nz = Math.cos(a);
    for (let j = 0; j <= rows; j++) { const v = j / rows; pos.push(x, TV_Y + (v - 0.5) * TV_H, z); uv.push(u, v); nor.push(nx, 0, nz); }
  }
  for (let i = 0; i < segs; i++) for (let j = 0; j < rows; j++) { const a = i * W + j, b = a + 1, c = a + W, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx); g.computeBoundingSphere(); return g;
}

/* قطعة صندوق ملوّنة (ألوان بالرؤوس) — نفس فكرة P() في lounge.js */
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _c = new THREE.Color(), _v1 = new THREE.Vector3();
function piece(geo, col, x, y, z, ry = 0, sx = 1, sy = 1, sz = 1) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  _m.compose(new THREE.Vector3(x, y, z), _q.setFromEuler(_e.set(0, ry, 0)), new THREE.Vector3(sx, sy, sz)); g.applyMatrix4(_m);
  _c.set(col); const n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = _c.r; a[i * 3 + 1] = _c.g; a[i * 3 + 2] = _c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (g.attributes.uv) g.deleteAttribute('uv');
  return g;
}
/* شريط منحني قطعة وحدة متصلة (بدون أوجه داخلية: الأوجه النحيفة بين الصناديق كانت تبين خطوط غامقة فوق الصورة بالنظارة) */
function arcBand(parts, col, a0, a1, y, h, depth, back, segs) {
  const pos = [], idx = [], r0 = CURVE_R + back, r1 = CURVE_R + back + depth, y0 = y - h / 2, y1 = y + h / 2;
  for (let i = 0; i <= segs; i++) { const a = a0 + ((a1 - a0) * i) / segs, xf = arcX(a, r0), zf = arcZ(a, r0), xb = arcX(a, r1), zb = arcZ(a, r1); pos.push(xf, y0, zf, xf, y1, zf, xb, y1, zb, xb, y0, zb); }
  const quad = (a, b, c, d) => idx.push(a, b, c, a, c, d);
  for (let i = 0; i < segs; i++) { const o = i * 4, n = o + 4; for (let k = 0; k < 4; k++) { const k2 = (k + 1) % 4; quad(o + k, n + k, n + k2, o + k2); } }
  quad(0, 1, 2, 3); const e = segs * 4; quad(e + 3, e + 2, e + 1, e);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  parts.push(piece(g, col, 0, 0, 0));
}

/* الإطار الرفيع + الظهر + القاعدة: قطعة وحدة (رسمة وحدة) */
/* wall: معلّقة على الجدار (بدون قاعدة) */
export function bezelGeo(wall) {
  const p = [], m = 0.045, am = m / CURVE_R, a0 = -TH / 2 - am, a1 = TH / 2 + am, H = TV_H + m * 2;
  const shell = '#101116', rim = '#8b93a3', back = '#17181e', metal = '#24262e';
  /* الإطار: أربع حواف حول الصورة (بارزة ٤ ملم) وظهر بعيد ٣ سم — ما فيه سطح لاصق ورا الصورة (كان يسوي خطوط بدقة العمق الضعيفة بالجوالات) */
  arcBand(p, shell, a0, a1, TV_Y + TV_H / 2 + m / 2, m, 0.04, -0.004, 40);
  arcBand(p, shell, a0, a1, TV_Y - TV_H / 2 - m / 2, m, 0.04, -0.004, 40);
  for (const s of [-1, 1]) { const a = s * (TH / 2 + am / 2); arcBand(p, shell, a - am / 2, a + am / 2, TV_Y, H, 0.04, -0.004, 1); }
  arcBand(p, shell, a0, a1, TV_Y, H, 0.02, 0.085, 40);
  /* حافة تلمع: خيط فاتح فوق وتحت (تلقط الضوء) */
  arcBand(p, rim, a0, a1, TV_Y + H / 2 + 0.004, 0.008, 0.03, 0.01, 40);
  arcBand(p, rim, a0, a1, TV_Y - H / 2 - 0.004, 0.008, 0.03, 0.01, 40);
  for (const s of [-1, 1]) { const a = s * (TH / 2 + am), nx = -Math.sin(a), nz = Math.cos(a); p.push(piece(new THREE.BoxGeometry(0.008, H + 0.016, 0.03), rim, arcX(a) - nx * 0.025 + Math.cos(a) * s * 0.004, TV_Y, arcZ(a) - nz * 0.025 + Math.sin(a) * s * 0.004, -a)); }
  /* الظهر: بروز ناعم في النص (فيه «الإلكترونيات») */
  arcBand(p, back, -TH * 0.32, TH * 0.32, TV_Y - 0.08, TV_H * 0.62, 0.07, 0.1, 16);
  /* القاعدة: رقبة نحيفة + صحن بيضاوي */
  if (!wall) {
    p.push(piece(new THREE.BoxGeometry(0.14, TV_Y - TV_H * 0.31 - 0.02, 0.05), metal, 0, (TV_Y - TV_H * 0.31) / 2, -0.16));
    p.push(piece(new THREE.CylinderGeometry(0.62, 0.66, 0.035, 36), metal, 0, 0.018, 0.02, 0, 1, 1, 0.36));
    p.push(piece(new THREE.CylinderGeometry(0.5, 0.5, 0.006, 36), rim, 0, 0.037, 0.02, 0, 1, 1, 0.3));
  }
  const g = mergeGeometries(p); g.computeVertexNormals(); g.computeBoundingSphere(); return g;
}
export const BEZEL_MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.55 });

/* خامة السطح: MeshBasicMaterial (تفك تشفير الفيديو صح) + حقن صغير: ملاءمة الأبعاد (أشرطة سودا بدل التمطيط)،
   توهّج التشغيل، ولمعة زجاج خفيفة لما الشاشة طافية أو غامقة */
export function screenMat(map) {
  const u = { uFit: { value: new THREE.Vector2(1, 1) }, uPow: { value: 1 }, uBright: { value: 1 }, uAsp: { value: TV_W / TV_H }, uGl: { value: 1 } };
  const m = new THREE.MeshBasicMaterial({ map, toneMapped: false, fog: false });
  m.userData.u = u;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.fragmentShader = 'uniform vec2 uFit;\nuniform float uPow;\nuniform float uBright;\nuniform float uAsp;\nuniform float uGl;\n' + sh.fragmentShader
      .replace('#include <map_fragment>', `#ifdef USE_MAP
  vec2 fuv = (vMapUv - 0.5) / uFit + 0.5;
  float inside = step(0.0, fuv.x) * step(fuv.x, 1.0) * step(0.0, fuv.y) * step(fuv.y, 1.0);
  vec4 sampledDiffuseColor = texture2D(map, clamp(fuv, 0.0, 1.0));
  #ifdef DECODE_VIDEO_TEXTURE
    sampledDiffuseColor = vec4(mix(pow(sampledDiffuseColor.rgb * 0.9478672986 + vec3(0.0521327014), vec3(2.4)), sampledDiffuseColor.rgb * 0.0773993808, vec3(lessThanEqual(sampledDiffuseColor.rgb, vec3(0.04045)))), sampledDiffuseColor.w);
  #endif
  diffuseColor *= vec4(sampledDiffuseColor.rgb * inside, 1.0);
#endif`)
      .replace('#include <opaque_fragment>', `{
  vec2 q = (vMapUv - 0.5) * vec2(uAsp, 1.0);
  float r = length(q);
  float front = uPow * 1.75 - 0.2;
  float reveal = 1.0 - smoothstep(front - 0.22, front, r);
  float ring = exp(-pow((r - front) * 7.0, 2.0)) * (1.0 - smoothstep(0.7, 1.0, uPow)) * step(0.001, uPow);
  float sheen = exp(-pow((vMapUv.x * 0.85 + vMapUv.y * 0.6 - 0.8) * 3.4, 2.0));
  vec3 glass = vec3(0.010, 0.011, 0.016) + vec3(0.045, 0.05, 0.065) * sheen + vec3(0.018, 0.02, 0.028) * vMapUv.y;
  vec3 pic = outgoingLight * reveal * uBright;
  outgoingLight = pic + glass * uGl * (1.0 - clamp(dot(pic, vec3(0.6)), 0.0, 1.0)) + vec3(0.72, 0.8, 1.0) * ring * 0.85;
}
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'lgCurvedScreen2';
  return m;
}

/* مساعد الشاشة: محتوى/انتظار/أسود، تشغيل ناعم، ضوء الغرفة من لون الصورة، وزوايا اليوتيوب */
export class ScreenFx {
  constructor() {
    const d = new Uint8Array([0, 0, 0, 255]); this.black = new THREE.DataTexture(d, 1, 1); this.black.needsUpdate = true; this.black.colorSpace = THREE.SRGBColorSpace;
    this.cv = document.createElement('canvas'); this.cv.width = 24; this.cv.height = 14;
    this.g2 = this.cv.getContext('2d', { willReadFrequently: true });
    this.col = new THREE.Color(0x9fb4ff); this.want = new THREE.Color(0x9fb4ff); this.lum = 0.35; this.wantLum = 0.35; this.sT = 0; this.powT = 1; this.powK = 1.2; this.taint = false;
  }
  surface(idle) { const m = new THREE.Mesh(screenGeo(), screenMat(idle)); m.userData.scr = true; return m; }
  /* محتوى حقيقي (فيديو مباشر أو مشاركة): نركّبه ونشغّل التوهّج */
  content(mesh, tex, w, h) { const m = mesh.material; if (m.map !== tex) { m.map = tex; m.needsUpdate = true; } this.fit(mesh, w, h); m.userData.u.uBright.value = 1; /* وقت العرض: انعكاس الزجاج يخف عشان الأسود يطلع أسود */ m.userData.u.uGl.value = 0.12; this.power(1.1); this.taint = false; }
  idle(mesh, tex) { const m = mesh.material; if (m.map !== tex) { m.map = tex; m.needsUpdate = true; } this.fit(mesh, 16, 9); m.userData.u.uBright.value = 0.82; m.userData.u.uGl.value = 1; this.power(1.6); this.want.set(0x8ea2ff); this.wantLum = 0.25; }
  blackOut(mesh) { const m = mesh.material; if (m.map !== this.black) { m.map = this.black; m.needsUpdate = true; } this.fit(mesh, 16, 9); m.userData.u.uPow.value = 1; this.powT = 1; }
  fit(mesh, w, h) { const a = w && h ? w / h : 16 / 9, A = TV_W / TV_H, f = mesh.material.userData.u.uFit.value; if (a >= A) f.set(1, A / a); else f.set(a / A, 1); }
  power(sec) { this.powT = 0; this.powK = 1 / Math.max(0.2, sec); }
  /* كل فريم: نكمل التوهّج، و٤ مرات بالثانية نقرأ لون الصورة من نسخة صغيرة جداً */
  update(dt, mesh, vid, overlay) {
    if (!mesh) return;
    if (this.powT < 1) { this.powT = Math.min(1, this.powT + dt * this.powK); const k = this.powT; mesh.material.userData.u.uPow.value = 1 - Math.pow(1 - k, 3); }
    if ((this.sT -= dt) <= 0) {
      this.sT = 0.25;
      if (vid && vid.readyState >= 2 && !this.taint) {
        try {
          this.g2.drawImage(vid, 0, 0, 24, 14); const px = this.g2.getImageData(0, 0, 24, 14).data; let r = 0, g = 0, b = 0, n = 0;
          for (let i = 0; i < px.length; i += 4) { r += px[i]; g += px[i + 1]; b += px[i + 2]; n++; }
          r /= n * 255; g /= n * 255; b /= n * 255; const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
          /* اللون يتشبّع شوي عشان الانعكاس يبان، والسطوع من إضاءة الصورة نفسها */
          const mx = Math.max(r, g, b, 0.02); this.want.setRGB(r / mx, g / mx, b / mx); this.wantLum = clamp(l * 1.6, 0.06, 1);
        } catch (e) { this.taint = true; }
      } else if (overlay) { this.want.setRGB(0.75, 0.82, 1); this.wantLum = 0.55; }
    }
    this.col.lerp(this.want, ease(4, dt)); this.lum += (this.wantLum - this.lum) * ease(4, dt);
  }
  /* زوايا اليوتيوب: الإطار المسطح (الوتر) يلمس أطراف القوس، ونصغّره رأسياً على قد بعد النص عن الكاميرا عشان ما يطلع برا الإطار */
  corners(mesh, camPos, out) {
    mesh.updateMatrixWorld();
    const mw = mesh.matrixWorld, dc = camPos.distanceTo(_v1.set(0, TV_Y, 0).applyMatrix4(mw)), de = camPos.distanceTo(_v1.set(0, TV_Y, SAG).applyMatrix4(mw));
    const k = clamp(de / Math.max(0.01, dc), 0.86, 1), hy = (TV_H / 2) * k, Q = [[-1, 1], [1, 1], [1, -1], [-1, -1]];
    for (let i = 0; i < 4; i++) { if (!out[i]) out[i] = new THREE.Vector3(); out[i].set((Q[i][0] * CHORD) / 2, TV_Y + Q[i][1] * hy, SAG + 0.01).applyMatrix4(mw); }
    return out;
  }
}
