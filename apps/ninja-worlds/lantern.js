// 🏮 العالم ١٥ — «وادي الفصول» (المرحلة ٥٦): فانوس الطقس.
// الفكرة: الوادي فقد ألوانه والفصول وقفت. معك فانوس يسوي طقس في دائرة حولك بس (مو العالم كله):
//   🌧️ مطر: البذرة تكبر نبتة عملاقة ترفعك، والنار تنطفي
//   ☀️ شمس: الجليد يذوب، وزهور الشمس العملاقة تنفتح جسر (وتتسكّر إذا راحت عنها الشمس)
//   ❄️ صقيع: النهر يتجمّد وتمشي عليه (ويذوب بعد شوي) — والصقيع يذبّل النبتة
//   🌬️ ريح: الطاحونة تدور وترفع المصعد، فتحات الهوا ترفعك، وتنزل بهدوء مثل الريشة
// كل شي يتأثر عليه علامة (🌧️ ☀️ ❄️ 🌬️) — ما تحتاج تقرأ عشان تفهم: يناسب كل الأعمار وكل اللغات.
// وبالنهاية «شجرة الفصول»: تعطيها الفصول الأربعة وحدة وحدة → الألوان ترجع للوادي كله.
// الوحدات: متر وثانية. كل الحركة بـ dt.
import * as THREE from 'three';
import { glowSprite, mat, textSprite } from './fx.js';
import { mergeGeometries } from '../saeq-albatal/lib/utils/BufferGeometryUtils.js';
const V = THREE.Vector3;
const own = (m) => { m.userData.own = true; return m; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (k) => k * k * (3 - 2 * k);

export const WX = {
  rain: { ico: '🌧️', name: 'مطر', col: 0x60a5fa, css: '#60a5fa', key: '1' },
  sun: { ico: '☀️', name: 'شمس', col: 0xfbbf24, css: '#fbbf24', key: '2' },
  frost: { ico: '❄️', name: 'صقيع', col: 0xa5f3fc, css: '#a5f3fc', key: '3' },
  wind: { ico: '🌬️', name: 'ريح', col: 0x86efac, css: '#86efac', key: '4' },
};
const ORDER = ['rain', 'sun', 'frost', 'wind'];

/* علامة دائرية فيها الإيموجي (تنرسم مرة وحدة لكل نوع) */
const badgeTex = {};
function badge(kind) {
  if (badgeTex[kind]) return badgeTex[kind];
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), w = WX[kind];
  g.beginPath(); g.arc(64, 64, 56, 0, 7); g.fillStyle = 'rgba(8,14,28,.72)'; g.fill(); g.lineWidth = 7; g.strokeStyle = w.css; g.stroke();
  g.font = '64px system-ui, "Segoe UI Emoji", "Apple Color Emoji", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(w.ico, 64, 70);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (badgeTex[kind] = t);
}

export function w15(K, L, S) {
  const cfg = {
    id: 'w15', name: 'وادي الفصول', sub: 'فانوس الطقس 🏮', music: 'w15', killY: -16, motes: 0xfff3c4, shardTotal: 10, batch: true,
    sky: { elev: 22, azim: 150, turb: 4, ray: 1.3, mie: 0.004, mieG: 0.8 }, exposure: 0.52, env: 0.3, fog: [0xc4d2e2, 0.0055], sun: [0xfff1d6, 2.6], hemi: [0xd6e9ff, 0x6b6a5a, 0.95],
    spawn: { pos: new V(0, 0, -1.5), yaw: 0 },
  };
  const P = () => L.player, G = () => L.player && L.player.g, snd = () => L.snd;
  const TOUCH = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
  const sh = (n, x, y, z) => K.shard('w15-' + n, x, y, z, S.shards.includes('w15-' + n));
  const grassM = mat('rock', { color: 0xb9de98 }), cliffM = mat('rock', { color: 0xd8cfc4 });
  const W = { has: false, got: {}, mode: null, m: { rain: 0, sun: 0, frost: 0, wind: 0 }, BR: 7 };
  L.wx = W;

  /* ---------- أدوات صغيرة ---------- */
  const isl = (x, y, z, w, d) => K.plat({ x, y, z, w, d, h: 1.5, m: grassM, tile: 3 });
  /* هضبة مرتفعة: جرف صخري + عشب فوقه (الجرف ما ينمسك من تحت) */
  const cliff = (x, y0, y1, z, w, d) => { const c = K.wall({ x, y: y1 - 0.06, z, w, d, h: y1 - y0 - 0.06, m: cliffM, ledge: false, tile: 3 }); K.plat({ x, y: y1, z, w, d, h: 0.32, m: grassM, rock: false, tile: 3 }); return c; };
  const offCam = () => { L.camMeshes.pop(); };
  /* صندوق تصادم مخفي (نتحكم فيه بالكود) */
  const box = (x, y, z, w, d, h, { moving = false, on = true } = {}) => { const b = K.plat({ x, y, z, w, d, h, rock: false, hidden: true }); offCam(); b.active = on; if (moving) L.dyn.push(b); return b; };
  const moveBoxY = (b, top) => { const dy = top - b.max.y; if (!dy) return; b.delta.y += dy; b.min.y += dy; b.max.y += dy; b.center.y += dy; };
  const playerIn = (b, pad = 0.35) => { const p = P() && P().pos; return p && p.x > b.min.x - pad && p.x < b.max.x + pad && p.z > b.min.z - pad && p.z < b.max.z + pad && p.y < b.max.y + 0.2 && p.y + 1.8 > b.min.y; };
  /* نقطة حفظ تشتغل لما توصل المنطقة (مو لازم تلمس العمود) */
  const cp = (x, y, z, r = 8) => { const c = K.checkpoint(x, y, z, 0); K.trigger({ x, y, z, r, dy: 3, fn: () => { if (!c.on) { L.checkpoints.forEach((o) => (o.cur = false)); c.on = true; c.cur = true; L.setCP && L.setCP(x, y, z, 0); } } }); return c; };
  const icons = [];
  const icon = (kind, x, y, z, s = 1) => { const sp = new THREE.Sprite(own(new THREE.SpriteMaterial({ map: badge(kind), transparent: true, depthWrite: false }))); sp.position.set(x, y, z); sp.scale.setScalar(s); sp.userData.dyn = true; sp.userData.base = y; L.add(sp); icons.push(sp); return sp; };
  const mesh = (geo, m, x, y, z, { dyn = false, shadow = true } = {}) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); if (shadow) o.castShadow = o.receiveShadow = true; if (dyn) o.userData.dyn = true; L.add(o); return o; };
  const near = (x, z, y, pad = 0) => { const p = P(); if (!p) return false; return Math.hypot(p.pos.x - x, p.pos.z - z) < W.BR + pad && Math.abs(p.pos.y - y) < 10; };

  /* ---------- المواد المشتركة ---------- */
  const vineM = own(new THREE.MeshStandardMaterial({ color: 0x3f9b3a, roughness: 0.7, emissive: 0x14532d, emissiveIntensity: 0.25 }));
  const leafM = own(new THREE.MeshStandardMaterial({ color: 0x65c94b, roughness: 0.6, side: THREE.DoubleSide, emissive: 0x166534, emissiveIntensity: 0.2 }));
  const soilM = own(new THREE.MeshStandardMaterial({ color: 0x6b4a2f, roughness: 1 }));
  const iceM = own(new THREE.MeshStandardMaterial({ color: 0xcff3ff, roughness: 0.06, metalness: 0.15, transparent: true, opacity: 0.8, emissive: 0x58c7ff, emissiveIntensity: 0.28 }));
  const woodM = mat('wood'), stoneM = mat('sand', { color: 0xe7ddd0 });
  const petalM = own(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.55, emissive: 0xf59e0b, emissiveIntensity: 0.18, side: THREE.DoubleSide }));
  const stemM = own(new THREE.MeshStandardMaterial({ color: 0x4d9a3a, roughness: 0.8 }));
  const glowMap = glowSprite(0xffffff).material.map;

  /* ---------- ⚙️ نظام التفاعل: كل شي يتأثر بطقس له «تقدّم» k من ٠ لـ ١ ---------- */
  const RX = [];
  const reactor = (o) => { const r = { k: 0, rate: 0.5, back: 0.5, decay: 0, pad: 1, ...o }; RX.push(r); return r; };
  const tickRX = (dt) => {
    for (const r of RX) {
      if (r.off) continue;
      const inB = near(r.pos.x, r.pos.z, r.pos.y, r.pad); let d = 0;
      if (inB && W.m[r.want] > 0.3) d = r.rate * W.m[r.want];
      else if (inB && r.undo && W.m[r.undo] > 0.3) d = -r.back * W.m[r.undo];
      else if (r.decay) d = -r.decay;
      const k0 = r.k; r.k = clamp(r.k + d * dt, 0, 1); r.inB = inB;
      if (r.k !== k0 || r.always) r.set(r.k, dt, r.k - k0);
    }
  };

  /* ================= 🌱 بذرة ← نبتة عملاقة (مطر يكبّرها، صقيع يذبّلها) ================= */
  const vine = (x, y, z, H, { lean = 0 } = {}) => {
    mesh(new THREE.SphereGeometry(0.85, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), soilM, x, y, z).scale.y = 0.45;
    const seed = mesh(new THREE.SphereGeometry(0.24, 12, 8), own(new THREE.MeshStandardMaterial({ color: 0x9ae66e, emissive: 0x65d84a, emissiveIntensity: 1.2, roughness: 0.4 })), x, y + 0.36, z, { dyn: true });
    const pts = []; for (let i = 0; i <= 16; i++) { const t = i / 16; pts.push(new V(Math.sin(t * 7) * 0.32 + lean * t, t * H, Math.cos(t * 7) * 0.32)); }
    const curve = new THREE.CatmullRomCurve3(pts), stalk = mesh(new THREE.TubeGeometry(curve, 48, 0.2, 7), vineM, x, y, z, { dyn: true });
    for (let i = 1; i < 6; i++) { const t = i / 6, p = curve.getPoint(t), lf = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 5), leafM); lf.scale.set(1, 0.12, 0.55); lf.position.copy(p).add(new V(Math.sin(i * 2.3) * 0.45, 0, Math.cos(i * 2.3) * 0.45)); lf.rotation.y = i * 2.3; lf.rotation.z = 0.4; stalk.add(lf); }
    stalk.scale.y = 0.001; stalk.visible = false;
    const top = new THREE.Group(); top.userData.dyn = true; L.add(top);
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.05, 0.22, 12), leafM); pad.castShadow = pad.receiveShadow = true; top.add(pad);
    for (let i = 0; i < 5; i++) { const lf = new THREE.Mesh(new THREE.SphereGeometry(0.75, 9, 5), leafM); lf.scale.set(1, 0.1, 0.5); const a = i * 1.257; lf.position.set(Math.cos(a) * 1.3, -0.05, Math.sin(a) * 1.3); lf.rotation.y = -a; lf.rotation.z = -0.25; top.add(lf); }
    const bud = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), own(new THREE.MeshStandardMaterial({ color: 0xf9a8d4, emissive: 0xf472b6, emissiveIntensity: 0.6 }))); bud.position.set(0.6, 0.2, -0.5); top.add(bud);
    top.position.set(x + lean, y - 0.3, z); top.visible = false;
    const b = box(x + lean, y + 0.04, z, 2.6, 2.6, 0.24, { moving: true, on: false });
    const ic = icon('rain', x, y + 2.2, z, 1.1);
    let lastQ = 0;
    const r = reactor({ want: 'rain', undo: 'frost', rate: 1 / 2.6, back: 1 / 1.8, pos: new V(x, y, z), set: (k, dt, dk) => {
      const e = ease(k), tY = y + 0.04 + (H - 0.04) * e;
      moveBoxY(b, tY); top.position.y = tY - 0.11; top.visible = k > 0.01; top.scale.setScalar(0.35 + 0.65 * Math.min(1, k * 1.6));
      stalk.visible = k > 0.01; stalk.scale.y = Math.max(0.001, e); b.active = k > 0.03;
      seed.visible = k < 0.05; ic.visible = k < 0.97; ic.position.y = Math.max(y + 2.2, tY + 1.6);
      const q = Math.floor(k * 5); if (q !== lastQ && dk > 0) { const s = snd(); if (s) s.S('creak', 0.35, { rate: 0.8 + k * 0.5 }); L.emit && L.emit(new V(x + lean, tY + 0.2, z), { color: 0x86efac, count: 6, speed: 2, up: 1.5, life: 0.6, size: 0.25, grav: 3 }); }
      if (q !== lastQ && dk < 0) { const s = snd(); if (s) s.tone(520 - k * 200, 260, 0.25, 'sine', 0.04); }
      lastQ = q;
      if (k >= 1 && !r.done) { r.done = true; const s = snd(); if (s) s.tone(660, 990, 0.35, 'triangle', 0.06); }
    } });
    return r;
  };

  /* ================= 🔥 سياج شوك يحترق (المطر يطفيه — مرة وحدة) ================= */
  const fireHedge = (x, y, z, w) => {
    const n = Math.round(w * 5), thornG = new THREE.ConeGeometry(0.16, 1, 5); thornG.translate(0, 0.5, 0);
    const thM = own(new THREE.MeshStandardMaterial({ color: 0x3b2a22, roughness: 0.9, emissive: 0x7c2d12, emissiveIntensity: 0.5 }));
    const th = new THREE.InstancedMesh(thornG, thM, n); th.userData.dyn = true; th.castShadow = true; L.add(th);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e3 = new THREE.Euler(), base = [];
    for (let i = 0; i < n; i++) { const px = x - w / 2 + (i + Math.random()) * (w / n), pz = z + (Math.random() - 0.5) * 0.9, s = 1.4 + Math.random() * 1.6; base.push([px, pz, s, (Math.random() - 0.5) * 0.9, (Math.random() - 0.5) * 0.9]); }
    const place = (sy) => { base.forEach(([px, pz, s, rx, rz], i) => { e3.set(rx, i, rz); q.setFromEuler(e3); m4.compose(new V(px, y, pz), q, new V(1, s * sy, 1)); th.setMatrixAt(i, m4); }); th.instanceMatrix.needsUpdate = true; };
    place(1);
    const fn = Math.round(w * 5), fg = new THREE.BufferGeometry(), fp = new Float32Array(fn * 3), fs = [];
    for (let i = 0; i < fn; i++) { fs.push([x - w / 2 + Math.random() * w, z + (Math.random() - 0.5) * 0.8, Math.random() * 6, 0.6 + Math.random() * 1.6]); }
    fg.setAttribute('position', new THREE.BufferAttribute(fp, 3));
    const fm = own(new THREE.PointsMaterial({ map: glowMap, color: 0xff6a1a, size: 2.2, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }));
    const fl = new THREE.Points(fg, fm); fl.frustumCulled = false; fl.userData.dyn = true; L.add(fl);
    const b = box(x, y + 2.7, z, w, 1.2, 2.7); b.ledge = false;
    const ic = icon('rain', x, y + 3.9, z - 0.8, 1.2), icB = icon('rain', x + w * 0.3, y + 3.9, z - 0.8, 1.0), icC = icon('rain', x - w * 0.3, y + 3.9, z - 0.8, 1.0);
    let ash = 0, hiss = 0, hurtT = 0;
    const r = reactor({ want: 'rain', rate: 1 / 2.4, pos: new V(x, y, z), pad: 2, always: true, set: (k, dt, dk) => {
      if (r.k > 0 && r.k < 1 && dk > 0) { hiss -= dt; if (hiss <= 0) { hiss = 0.45; const s = snd(); if (s) s.noise(0.5, 3200, 0.6, 0.07, 'highpass'); } if (L.emit && Math.random() < dt * 22) L.emit(new V(x + (Math.random() - 0.5) * w, y + 1.5 + Math.random(), z), { color: 0xe5e7eb, count: 1, speed: 0.8, up: 2.2, life: 1.3, size: 0.9, grav: -1.2, drag: 1 }); }
      const t = L.t, a = fg.attributes.position.array, on = 1 - k;
      if (on > 0.01) { for (let i = 0; i < fn; i++) { const [fx, fz, ph, hh] = fs[i]; const u = ((t * 1.6 + ph) % 1); a[i * 3] = fx + Math.sin(t * 3 + ph) * 0.15; a[i * 3 + 1] = y + 0.4 + u * hh * 1.8 * (0.4 + 0.6 * on); a[i * 3 + 2] = fz; } fg.attributes.position.needsUpdate = true; }
      fm.opacity = 0.95 * on; fm.size = 1.0 + 1.4 * on; fl.visible = on > 0.01; thM.emissiveIntensity = 0.5 * on;
      ic.visible = icB.visible = icC.visible = k < 0.99;
      /* لمسة النار تحرق */
      hurtT -= dt;
      if (on > 0.35 && !L.calm && hurtT <= 0 && playerIn(b, 0.25) && P().hp > 0) { hurtT = 0.8; const p = P().pos; P().damage(1, new V(p.x, p.y, z + (p.z < z ? 1 : -1))); }
      if (k >= 1 && !r.done) { r.done = true; b.active = false; const s = snd(); if (s) s.tone(330, 660, 0.5, 'triangle', 0.06); }
      if (r.done && ash < 1) { ash = Math.min(1, ash + dt / 1.4); place(1 - ash * 0.86); thM.color.setHex(0x2b2b2b); }
    } });
    return r;
  };

  /* ================= 🧊 جدار جليد (الشمس تذوّبه، الصقيع يرجّعه) ================= */
  const iceWall = (x, y, z, w, h, d, { icons: nIc = 1 } = {}) => {
    const m = mesh(new THREE.BoxGeometry(w, h, d, Math.max(1, Math.round(w / 2)), 2, 1), iceM, x, y + h / 2, z, { dyn: true });
    const g = m.geometry, p = g.attributes.position; for (let i = 0; i < p.count; i++) { const s = Math.sin(i * 12.99) * 43758.5; const r = s - Math.floor(s); p.setX(i, p.getX(i) + (r - 0.5) * 0.18); p.setZ(i, p.getZ(i) + ((r * 7) % 1 - 0.5) * 0.18); } g.computeVertexNormals();
    const b = box(x, y + h, z, w, d, h); b.ledge = false;
    const ics = []; const icY = Math.min(h, 4.6) + 0.9; for (let i = 0; i < nIc; i++) ics.push(icon('sun', x + (nIc > 1 ? (i / (nIc - 1) - 0.5) * w * 0.6 : 0), y + icY, z + (h > 6 ? -d / 2 - 0.4 : 0), 1.1));
    let drip = 0;
    const r = reactor({ want: 'sun', undo: 'frost', rate: 1 / 2.4, back: 1 / 1.6, pos: new V(x, y, z), pad: Math.max(1, w / 2), set: (k, dt, dk) => {
      const s = 1 - 0.97 * k; m.scale.set(1 - 0.2 * k, s, 1 - 0.3 * k); m.position.y = y + (h * s) / 2; m.visible = k < 0.99;
      if (k > 0.7) b.active = false; else if (!b.active && !playerIn(b)) b.active = true;
      ics.forEach((c) => { c.visible = k < 0.99; c.position.y = y + Math.min(h * s, 4.6) + 0.9; });
      if (dk > 0 && k < 1) { drip -= dt; if (drip <= 0) { drip = 0.07; L.emit && L.emit(new V(x + (Math.random() - 0.5) * w, y + h * s, z + (Math.random() - 0.5) * d), { color: 0xbfe9ff, count: 1, speed: 0.4, life: 0.8, size: 0.18, grav: 9 }); } }
      if (k >= 1 && !r.done) { r.done = true; const so = snd(); if (so) so.noise(0.7, 900, 0.5, 0.12, 'bandpass', 0, 300); }
      if (k < 0.5) r.done = false;
    } });
    return r;
  };

  /* ================= 🌻 زهور الشمس العملاقة (تنفتح بالشمس وتصير منصّة — وتتسكّر بدونها) ================= */
  const FL = [], PET = 10;
  const flower = (x, y, z) => {
    const stemH = y + 22; const st = mesh(new THREE.CylinderGeometry(0.24, 0.36, stemH, 8), stemM, x, y - 0.25 - stemH / 2, z);
    st.castShadow = false;
    for (let i = 0; i < 2; i++) { const lf = mesh(new THREE.SphereGeometry(1.1, 9, 5), leafM, x + (i ? 0.9 : -0.9), y - 2.6 - i * 2.4, z); lf.scale.set(1, 0.08, 0.45); lf.rotation.z = i ? -0.35 : 0.35; }
    mesh(new THREE.CylinderGeometry(0.85, 0.55, 0.36, 16), own(new THREE.MeshStandardMaterial({ color: 0x7c4a1e, roughness: 0.9, emissive: 0x3b1d08, emissiveIntensity: 0.2 })), x, y - 0.2, z);
    const b = box(x, y, z, 2.7, 2.7, 0.4, { on: false });
    const ic = icon('sun', x, y + 1.7, z, 1.0);
    const F = { x, y, z, k: 0 };
    F.r = reactor({ want: 'sun', rate: 1 / 0.8, decay: 0.42, pos: new V(x, y, z), pad: 1.5, set: (k) => {
      F.k = k; b.active = k > 0.55 || (b.active && k > 0.4 && playerIn(b, 0)); ic.visible = k < 0.6; FL.dirty = true;
      if (k > 0.55 && !F.open) { F.open = true; const s = snd(); if (s) s.tone(880, 1320, 0.18, 'sine', 0.04); }
      if (k < 0.5 && F.open) { F.open = false; const s = snd(); if (s) s.tone(700, 420, 0.22, 'sine', 0.035); }
    } });
    FL.push(F); return F;
  };
  const buildPetals = () => {
    const pg = new THREE.SphereGeometry(0.5, 8, 5); pg.scale(0.62, 0.09, 1.25); pg.translate(0, 0, 1.25);
    const im = new THREE.InstancedMesh(pg, petalM, FL.length * PET); im.castShadow = true; im.userData.dyn = true; L.add(im);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e3 = new THREE.Euler(), one = new V(1, 1, 1), pv = new V();
    const upd = () => { FL.forEach((F, j) => { const open = ease(F.k); for (let i = 0; i < PET; i++) { e3.set(-1.35 * (1 - open) + 0.08, (i / PET) * Math.PI * 2, 0, 'YXZ'); q.setFromEuler(e3); pv.set(F.x, F.y - 0.12, F.z); m4.compose(pv, q, one); im.setMatrixAt(j * PET + i, m4); } }); im.instanceMatrix.needsUpdate = true; FL.dirty = false; };
    upd(); FL.upd = upd;
  };

  /* ================= 🌊 النهر (الصقيع يجمّده بلاطات، يذوب بعد شوي) ================= */
  const RIV = [];
  const river = ({ x0, x1, z0, z1, y, skip = () => false }) => {
    const R = { x0, x1, z0, z1, y, tiles: [] }, w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const um = own(new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, fogColor: { value: new THREE.Color() }, fogDensity: { value: 0 } }, transparent: true, depthWrite: false, fog: true,
      vertexShader: '#include <fog_pars_vertex>\nvarying vec3 wp;void main(){vec4 w=modelMatrix*vec4(position,1.);wp=w.xyz;vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}',
      fragmentShader: '#include <fog_pars_fragment>\nuniform float t;varying vec3 wp;void main(){float a=sin(wp.x*1.1-t*5.+sin(wp.z*.9)*1.4)*sin(wp.z*1.7+wp.x*.3-t*1.3);float s=smoothstep(.55,.95,a);vec3 c=mix(vec3(.16,.52,.72),vec3(.85,.97,1.),s*.75);gl_FragColor=vec4(c,.78+s*.15);\n#include <fog_fragment>\n}' }));
    const wg = new THREE.PlaneGeometry(w, d, 1, 1); wg.rotateX(-Math.PI / 2); const wm = new THREE.Mesh(wg, um); wm.position.set(cx, y, cz); wm.userData.dyn = true; L.add(wm);
    /* شلال عند الطرف (+x) يطيح للغيم */
    const fg = new THREE.PlaneGeometry(d, 26, 1, 1); fg.translate(0, -13, 0);
    const fu = own(new THREE.ShaderMaterial({ uniforms: { t: um.uniforms.t, fogColor: um.uniforms.fogColor, fogDensity: um.uniforms.fogDensity }, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true,
      vertexShader: '#include <fog_pars_vertex>\nvarying vec2 vUv;void main(){vUv=uv;vec4 mvPosition=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}',
      fragmentShader: '#include <fog_pars_fragment>\nuniform float t;varying vec2 vUv;void main(){float s=sin(vUv.x*40.+sin(vUv.x*9.)*3.)*.5+.5;float f=fract(vUv.y*3.+t*1.4+s*.3);vec3 c=mix(vec3(.55,.8,.95),vec3(1.),smoothstep(.6,1.,f)*.8);gl_FragColor=vec4(c,(.55+.3*s)*vUv.y);\n#include <fog_fragment>\n}' }));
    const fall = new THREE.Mesh(fg, fu); fall.position.set(x1, y, cz); fall.rotation.y = Math.PI / 2; fall.userData.dyn = true; L.add(fall);
    L.anim.push((dt, t) => { um.uniforms.t.value = t; });
    /* قاع النهر (شكل بس — ما يمسكك) + نبع عند الطرف الثاني */
    K.plat({ x: cx, y: y - 1.5, z: cz, w, d, h: 0.5, m: 'rock', rockDepth: 4 }).active = false; offCam();
    [-1, 1].forEach((s) => mesh(new THREE.DodecahedronGeometry(1.1, 0), mat('rock', { flatShading: true }), x0 - 0.3, y + 0.2, cz + s * d * 0.32));
    const sp = glowSprite(0xbfe9ff, 3.5, 0.45); sp.position.set(x0 + 0.5, y + 0.4, cz); L.add(sp);
    /* البلاطات (رسم: مجسّم واحد لكلها) */
    const cells = [];
    for (let x = x0 + 1; x < x1; x += 2) for (let z = z0 + 1; z < z1; z += 2) if (!skip(x, z)) cells.push([x, z]);
    const tg = new THREE.BoxGeometry(1.98, 0.34, 1.98, 2, 1, 2), tp = tg.attributes.position;
    for (let i = 0; i < tp.count; i++) if (tp.getY(i) > 0) tp.setY(i, tp.getY(i) + Math.sin(i * 3.7) * 0.03);
    tg.computeVertexNormals();
    const im = new THREE.InstancedMesh(tg, iceM, cells.length); im.castShadow = false; im.receiveShadow = true; im.userData.dyn = true; im.count = cells.length; L.add(im);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), pv = new V(), sv = new V();
    R.draw = () => { R.tiles.forEach((T, i) => { const k = T.r.k, s = k < 0.02 ? 0.001 : 0.35 + 0.65 * ease(k); pv.set(T.x, y + 0.08 - 0.25 * (1 - k), T.z); q.set(0, 0, 0, 1); sv.set(s, Math.max(0.001, k), s); m4.compose(pv, q, sv); im.setMatrixAt(i, m4); }); im.instanceMatrix.needsUpdate = true; R.dirty = false; };
    let crack = 0;
    cells.forEach(([x, z]) => {
      const b = box(x, y + 0.25, z, 2, 2, 0.5, { on: false });
      const T = { x, z, b };
      T.r = reactor({ want: 'frost', undo: 'sun', rate: 1 / 0.5, back: 1 / 0.7, decay: 1 / 6.5, pos: new V(x, y, z), pad: 0.2, set: (k, dt, dk) => {
        const was = b.active; b.active = k > 0.45 || (was && k > 0.2 && playerIn(b, 0)); R.dirty = true;
        if (dk < 0 && k < 0.75 && !T.warn && playerIn(b, 0.1)) { T.warn = true; const s = snd(); if (s) { s.noise(0.25, 2400, 2, 0.12, 'bandpass', 0, 900); s.noise(0.2, 3600, 3, 0.08, 'bandpass', 0.18); } L.emit && L.emit(new V(x, y + 0.45, z), { color: 0xffffff, count: 10, speed: 2, up: 1, life: 0.5, size: 0.18, grav: 5 }); }
        if (k > 0.9) T.warn = false;
        if (!was && b.active && crack <= 0) { crack = 0.09; const s = snd(); if (s) s.noise(0.12, 4200 + Math.random() * 1500, 3, 0.05, 'bandpass'); L.emit && L.emit(new V(x, y + 0.4, z), { color: 0xe0f7ff, count: 4, speed: 1.5, up: 1, life: 0.5, size: 0.2, grav: 2 }); }
      } });
      R.tiles.push(T);
    });
    L.anim.push((dt) => { crack -= dt; });
    R.draw(); RIV.push(R);
    return R;
  };

  /* ================= 🌬️ الطاحونة (الريح تدوّرها) ================= */
  const windmill = (x, y, z, rot, { h = 7.5 } = {}) => {
    const tw = mesh(new THREE.CylinderGeometry(0.85, 1.35, h, 8), stoneM, x, y + h / 2, z);
    mesh(new THREE.ConeGeometry(1.25, 1.6, 8), own(new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.8 })), x, y + h + 0.8, z);
    [0.3, 0.62].forEach((f) => { const wi = mesh(new THREE.BoxGeometry(0.5, 0.7, 0.1), own(new THREE.MeshStandardMaterial({ color: 0x1e293b, emissive: 0xfde68a, emissiveIntensity: 0.25 })), x + Math.sin(rot) * 1.0 * (1.1 - f * 0.3), y + h * f, z + Math.cos(rot) * 1.0 * (1.1 - f * 0.3)); wi.rotation.y = rot; });
    box(x, y + h, z, 1.9, 1.9, h); box(x, y + h + 0.25, z, 1.8, 1.8, 0.25);
    const hub = new THREE.Group(); hub.position.set(x + Math.sin(rot) * 1.05, y + h - 0.4, z + Math.cos(rot) * 1.05); hub.rotation.y = rot; hub.userData.dyn = true; L.add(hub);
    const parts = [];
    for (let i = 0; i < 4; i++) {
      const sp = new THREE.BoxGeometry(0.16, 3.6, 0.12); sp.translate(0, 1.95, 0); const sail = new THREE.BoxGeometry(0.85, 2.7, 0.04); sail.translate(0.5, 2.2, 0.06);
      [sp, sail].forEach((g) => { g.rotateZ(i * Math.PI / 2); }); parts.push(sp, sail);
    }
    const bl = new THREE.Mesh(mergeGeometries(parts.map((g) => { g.deleteAttribute('uv'); return g; })), own(new THREE.MeshStandardMaterial({ color: 0xf5efe6, roughness: 0.85, side: THREE.DoubleSide }))); bl.castShadow = true; hub.add(bl);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.4, 10), woodM); cap.rotation.x = Math.PI / 2; hub.add(cap);
    const ic = icon('wind', x, y + h + 2.4, z, 1.2);
    let ang = 0, whoosh = 0;
    const r = reactor({ want: 'wind', decay: 0.32, rate: 1 / 1.1, pos: new V(x, y, z), pad: 2.2, always: true, set: (k, dt) => {
      ang += dt * 5.5 * ease(k); bl.rotation.z = -ang; ic.visible = k < 0.6;
      if (k > 0.3) { whoosh -= dt * (1 + 4 * k); if (whoosh <= 0) { whoosh = 1; const s = snd(); if (s && r.inB) s.noise(0.35, 500, 0.8, 0.03 * k, 'bandpass', 0, 260); } }
      if (r.onK) r.onK(k, dt);
    } });
    return r;
  };

  /* ================= 🌀 فتحة هوا (الريح ترفعك لفوق) ================= */
  const VENTS = [];
  const vent = (x, y, z, top) => {
    mesh(new THREE.CylinderGeometry(1.35, 1.5, 0.2, 18), mat('dark', { metalness: 0.5, roughness: 0.5 }), x, y + 0.02, z);
    const gr = mesh(new THREE.TorusGeometry(1.05, 0.06, 6, 24), mat('gold'), x, y + 0.14, z); gr.rotation.x = Math.PI / 2;
    for (let i = -2; i <= 2; i++) { const bar = mesh(new THREE.BoxGeometry(2.0 * Math.cos(i * 0.3), 0.06, 0.08), mat('gold'), x, y + 0.14, z + i * 0.38); bar.castShadow = false; }
    const col = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.4, top - y, 16, 1, true), own(new THREE.MeshBasicMaterial({ color: 0x86efac, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })));
    col.position.set(x, (y + top) / 2, z); col.userData.dyn = true; L.add(col);
    { const g = col.geometry, pos = g.attributes.position, c = []; for (let i = 0; i < pos.count; i++) { const t = (pos.getY(i) + (top - y) / 2) / (top - y), v = (1 - t) * 0.9 + 0.1; c.push(v, v, v); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); col.material.vertexColors = true; }
    const ic = icon('wind', x, y + 1.6, z, 1.0);
    VENTS.push({ x, y, z, top, col, ic });
  };

  /* ================= 💧 قطرات الطقس (كل وحدة تعلّم الفانوس طقس) ================= */
  const ORBS = [];
  const orb = (kind, x, y, z, gd) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.userData.dyn = true; L.add(g);
    const c = WX[kind].col, core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.36, 2), own(new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.4, roughness: 0.15, transparent: true, opacity: 0.92 })));
    g.add(core); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.035, 8, 40), own(new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.8 }))); g.add(ring);
    const gl = glowSprite(c, 3.2, 0.75); g.add(gl);
    const ic = new THREE.Sprite(own(new THREE.SpriteMaterial({ map: badge(kind), transparent: true, depthWrite: false }))); ic.position.y = 1.15; ic.scale.setScalar(0.9); g.add(ic);
    const ped = mesh(new THREE.CylinderGeometry(0.55, 0.75, y - 0.35 - (y - 1.3), 10), stoneM, x, y - 0.83, z); ped.castShadow = false;
    const O = { kind, g, core, ring, pos: new V(x, y, z), gd, taken: false, warned: false }; ORBS.push(O);
    return O;
  };

  /* ================= 🏮 الفانوس نفسه (يطير جنب كتفك) ================= */
  const lan = new THREE.Group(); lan.userData.dyn = true; lan.visible = false; L.add(lan);
  const lanGlassM = own(new THREE.MeshStandardMaterial({ color: 0xfff4d6, emissive: 0xffe2a0, emissiveIntensity: 1.6, transparent: true, opacity: 0.88, roughness: 0.2 }));
  { const gm = mat('gold');
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.3, 8), lanGlassM); lan.add(glass);
    const capT = new THREE.Mesh(new THREE.ConeGeometry(0.21, 0.16, 8), gm); capT.position.y = 0.23; lan.add(capT);
    const capB = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.14, 0.07, 8), gm); capB.position.y = -0.18; lan.add(capB);
    const hd = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.016, 6, 14), gm); hd.position.y = 0.36; lan.add(hd);
    for (let i = 0; i < 4; i++) { const bar = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.32, 0.025), gm); const a = i * Math.PI / 2 + 0.4; bar.position.set(Math.cos(a) * 0.15, 0, Math.sin(a) * 0.15); lan.add(bar); } }
  const lanGlow = glowSprite(0xffe2a0, 1.6, 0.8); lan.add(lanGlow);
  const lanPos = new V();

  /* ================= 🫧 دائرة الطقس + جزيئاته ================= */
  const fx = new THREE.Group(); fx.userData.dyn = true; fx.visible = false; L.add(fx);
  const domeU = { c: { value: new THREE.Color(0xffffff) }, a: { value: 0 }, t: { value: 0 } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(W.BR, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2), own(new THREE.ShaderMaterial({ uniforms: domeU, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec3 n;varying vec3 vd;varying float h;void main(){vec4 w=modelMatrix*vec4(position,1.);n=normalize(mat3(modelMatrix)*normal);vd=normalize(cameraPosition-w.xyz);h=position.y;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: 'uniform vec3 c;uniform float a;uniform float t;varying vec3 n;varying vec3 vd;varying float h;void main(){float f=1.-abs(dot(n,vd));f=pow(f,2.5);float band=.5+.5*sin(h*3.-t*2.);float bot=1.-smoothstep(0.,1.2,h);gl_FragColor=vec4(c,a*(f*.55+bot*.35+band*f*.2));}' })));
  dome.frustumCulled = false; fx.add(dome);
  const ringM = own(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
  const ring = new THREE.Mesh(new THREE.RingGeometry(W.BR - 0.14, W.BR, 72), ringM); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06; fx.add(ring);
  const rnd = (n, f) => { const a = []; for (let i = 0; i < n; i++) a.push(f()); return a; };
  const inDisc = () => { const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * (W.BR - 0.4); return [Math.cos(a) * r, Math.sin(a) * r]; };
  /* 🌧️ مطر */
  const RN = 240, rg = new THREE.BufferGeometry(), ra = new Float32Array(RN * 6), rs = rnd(RN, () => { const [x, z] = inDisc(); return [x, z, Math.random() * 11 - 1]; });
  rg.setAttribute('position', new THREE.BufferAttribute(ra, 3));
  const rainM = own(new THREE.LineBasicMaterial({ color: 0xbfd9ff, transparent: true, opacity: 0 })), rainL = new THREE.LineSegments(rg, rainM); rainL.frustumCulled = false; fx.add(rainL);
  /* ❄️ ثلج + ☀️ ذرّات ذهبية + 🌬️ أوراق (نفس النوع: نقاط) */
  const mkPts = (n, color, size) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); const m = own(new THREE.PointsMaterial({ map: glowMap, color, size, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); const p = new THREE.Points(g, m); p.frustumCulled = false; fx.add(p); return { g, m, p, n }; };
  const snow = mkPts(220, 0xffffff, 0.28), snS = rnd(220, () => { const [x, z] = inDisc(); return [x, z, Math.random() * 9 - 1, Math.random() * 6]; });
  const motes = mkPts(90, 0xffd56b, 0.36), moS = rnd(90, () => { const [x, z] = inDisc(); return [x, z, Math.random() * 6, Math.random() * 6]; });
  const leaves = mkPts(70, 0xb7f7a0, 0.3), lvS = rnd(70, () => [Math.random() * Math.PI * 2, 1 + Math.random() * (W.BR - 1.5), Math.random() * 5 - 0.5, 0.7 + Math.random() * 1.2]);
  /* ☀️ أشعة */
  const rayM = own(new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  const rays = new THREE.Group(); fx.add(rays);
  { const rg2 = new THREE.CylinderGeometry(0.12, 0.75, 12, 8, 1, true); rg2.translate(0, 7, 0); const c = []; const pp = rg2.attributes.position; for (let i = 0; i < pp.count; i++) { const v = pp.getY(i) / 14; c.push(v, v, v); } rg2.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); rayM.vertexColors = true;
    for (let i = 0; i < 5; i++) { const r = new THREE.Mesh(rg2, rayM); const a = i * 1.26; r.position.set(Math.cos(a) * 5.6, -0.5, Math.sin(a) * 5.6); r.rotation.set(Math.sin(a) * 0.18, 0, -Math.cos(a) * 0.18); rays.add(r); } }
  /* 🌬️ خطوط ريح تلف */
  const WN = 46, wg = new THREE.BufferGeometry(), wa = new Float32Array(WN * 6 * 3), wS = rnd(WN, () => [Math.random() * Math.PI * 2, 1.2 + Math.random() * (W.BR - 1.6), Math.random() * 5, 1.4 + Math.random() * 1.4]);
  wg.setAttribute('position', new THREE.BufferAttribute(wa, 3));
  const windM = own(new THREE.LineBasicMaterial({ color: 0xd9ffe6, transparent: true, opacity: 0 })), windL = new THREE.LineSegments(wg, windM); windL.frustumCulled = false; fx.add(windL);

  const drawFx = (dt, t) => {
    const p = P(); if (!p) return; const m = W.m, any = m.rain + m.sun + m.frost + m.wind;
    fx.visible = W.has && any > 0.01; if (!fx.visible) return;
    fx.position.set(p.pos.x, p.pos.y, p.pos.z);
    const col = W.mode ? WX[W.mode].col : 0xffffff; domeU.c.value.setHex(col); ringM.color.setHex(col); domeU.a.value = 0.32 * Math.min(1, any); domeU.t.value = t; ringM.opacity = 0.5 * Math.min(1, any);
    /* مطر */
    rainL.visible = m.rain > 0.01; rainM.opacity = 0.55 * m.rain;
    if (rainL.visible) { for (let i = 0; i < RN; i++) { const s = rs[i]; s[2] -= dt * 15; if (s[2] < -1.2) { s[2] += 11; const [x, z] = inDisc(); s[0] = x; s[1] = z; if (Math.random() < 0.25 && L.emit) L.emit(new V(p.pos.x + x, p.pos.y + 0.05, p.pos.z + z), { color: 0xcfe3ff, count: 1, speed: 0.6, up: 0.6, life: 0.25, size: 0.12, grav: 4 }); } ra.set([s[0], s[2], s[1], s[0] + 0.05, s[2] + 0.75, s[1] + 0.03], i * 6); } rg.attributes.position.needsUpdate = true; }
    /* ثلج */
    snow.p.visible = m.frost > 0.01; snow.m.opacity = 0.9 * m.frost;
    if (snow.p.visible) { const a = snow.g.attributes.position.array; for (let i = 0; i < snow.n; i++) { const s = snS[i]; s[2] -= dt * 1.3; if (s[2] < -1) { s[2] += 9; const [x, z] = inDisc(); s[0] = x; s[1] = z; } a[i * 3] = s[0] + Math.sin(t * 1.3 + s[3]) * 0.35; a[i * 3 + 1] = s[2]; a[i * 3 + 2] = s[1] + Math.cos(t * 1.1 + s[3]) * 0.35; } snow.g.attributes.position.needsUpdate = true; }
    /* شمس */
    motes.p.visible = rays.visible = m.sun > 0.01; motes.m.opacity = 0.9 * m.sun; rayM.opacity = 0.07 * m.sun; rays.rotation.y = t * 0.12;
    if (motes.p.visible) { const a = motes.g.attributes.position.array; for (let i = 0; i < motes.n; i++) { const s = moS[i]; s[2] += dt * 0.55; if (s[2] > 6) { s[2] = 0; const [x, z] = inDisc(); s[0] = x; s[1] = z; } a[i * 3] = s[0] + Math.sin(t + s[3]) * 0.2; a[i * 3 + 1] = s[2]; a[i * 3 + 2] = s[1]; } motes.g.attributes.position.needsUpdate = true; }
    /* ريح */
    windL.visible = leaves.p.visible = m.wind > 0.01; windM.opacity = 0.6 * m.wind; leaves.m.opacity = m.wind;
    if (windL.visible) {
      for (let i = 0; i < WN; i++) { const s = wS[i]; s[0] += dt * (6 / s[1]) * s[3]; const a0 = s[0], r = s[1], h = s[2] + Math.sin(t * 2 + i) * 0.2; for (let j = 0; j < 3; j++) { const aa = a0 - j * 0.12, ab = a0 - (j + 1) * 0.12; wa.set([Math.cos(aa) * r, h, Math.sin(aa) * r, Math.cos(ab) * r, h, Math.sin(ab) * r], (i * 3 + j) * 6); } }
      wg.attributes.position.needsUpdate = true;
      const a = leaves.g.attributes.position.array; for (let i = 0; i < leaves.n; i++) { const s = lvS[i]; s[0] += dt * (7 / s[1]) * s[3] * 0.6; a[i * 3] = Math.cos(s[0]) * s[1]; a[i * 3 + 1] = s[2] + Math.sin(t * 3 + i) * 0.5; a[i * 3 + 2] = Math.sin(s[0]) * s[1]; } leaves.g.attributes.position.needsUpdate = true;
    }
  };

  /* ================= 🎛️ أزرار الطقس (تحت بالنص) ================= */
  const css = document.createElement('style'); css.textContent = `
#wxBar{position:fixed;z-index:9;left:50%;bottom:calc(12px + env(safe-area-inset-bottom));transform:translateX(-50%);display:none;gap:9px;direction:ltr;padding:6px 10px;border-radius:999px;background:#0b1624aa;border:1px solid #ffffff22;backdrop-filter:blur(6px)}
#wxBar.on{display:flex}
#wxBar button{position:relative;width:52px;height:52px;border-radius:50%;border:2px solid var(--c);background:#0b1624cc;font-size:25px;line-height:1;display:grid;place-items:center;cursor:pointer;transition:transform .15s,background .15s,box-shadow .15s;padding:0;touch-action:none;-webkit-tap-highlight-color:transparent}
#wxBar button[hidden]{display:none}
#wxBar button.on{background:var(--c);transform:scale(1.14);box-shadow:0 0 18px var(--c)}
#wxBar button small{position:absolute;top:-7px;right:-5px;font:800 10px system-ui;color:#fff;background:#0f172a;border:1px solid var(--c);border-radius:6px;padding:0 4px}
#wxBar button.new{animation:wxPulse 1s ease-in-out infinite}
@keyframes wxPulse{50%{transform:scale(1.22);box-shadow:0 0 26px var(--c)}}
body.touch #wxBar button small{display:none}
#wxBar .lbl{align-self:center;font:800 11px system-ui,Tahoma;color:#e2e8f0;padding:0 4px;direction:rtl;max-width:120px}
@media (pointer:coarse){#wxBar{bottom:calc(8px + env(safe-area-inset-bottom))}#wxBar button{width:48px;height:48px;font-size:23px}#wxBar .lbl{display:none}}`;
  document.head.appendChild(css);
  const bar = document.createElement('div'); bar.id = 'wxBar';
  const btn = {};
  ORDER.forEach((k) => { const b = document.createElement('button'); b.type = 'button'; b.style.setProperty('--c', WX[k].css); b.innerHTML = WX[k].ico + `<small>${WX[k].key}</small>`; b.hidden = true; b.title = WX[k].name; bar.appendChild(b); btn[k] = b;
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); setMode(k); }); b.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true }); });
  const lbl = document.createElement('span'); lbl.className = 'lbl'; bar.appendChild(lbl);
  document.body.appendChild(bar);
  const hud = () => { bar.classList.toggle('on', W.has); ORDER.forEach((k) => { btn[k].hidden = !W.got[k]; btn[k].classList.toggle('on', W.mode === k); }); lbl.textContent = W.mode ? WX[W.mode].ico + ' ' + WX[W.mode].name : (ORDER.some((k) => W.got[k]) ? 'اختر طقس' : ''); };
  const setMode = (k) => {
    if (!W.has || (k && !W.got[k])) return;
    W.mode = W.mode === k ? null : k; btn[k] && btn[k].classList.remove('new');
    const s = snd();
    if (s) {
      if (W.mode === 'rain') { s.tone(392, 330, 0.4, 'sine', 0.06); s.noise(0.5, 1700, 0.5, 0.08, 'bandpass'); }
      else if (W.mode === 'sun') { s.tone(523, 784, 0.35, 'triangle', 0.06); s.tone(659, 988, 0.35, 'sine', 0.04, 0.08); }
      else if (W.mode === 'frost') { [1568, 2093, 2637].forEach((f, i) => s.tone(f, f, 0.25, 'sine', 0.03, i * 0.06)); }
      else if (W.mode === 'wind') s.noise(0.8, 400, 0.6, 0.12, 'bandpass', 0, 1400);
      else s.tone(440, 300, 0.2, 'sine', 0.04);
      s.amb(W.mode === 'rain' ? 'rain' : W.mode === 'wind' ? 'wind' : 'breeze');
    }
    hud();
  };
  const onKey = (e) => {
    if (L.parked || e.repeat || /INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || '')) return;
    const i = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Numpad1', 'Numpad2', 'Numpad3', 'Numpad4'].indexOf(e.code); if (i < 0) return;
    setMode(ORDER[i % 4]);
  };
  addEventListener('keydown', onKey);
  let gpPrev = {}; L.padUp = !L.calm; /* ▲ باليد = زر الفانوس بهالعالم (مو الطيران) */
  const pollPad = () => {
    if (L.calm) return;
    const gp = navigator.getGamepads ? [...navigator.getGamepads()].find(Boolean) : null; if (!gp) return;
    const ed = (i) => { const v = !!(gp.buttons[i] && gp.buttons[i].pressed), was = gpPrev[i]; gpPrev[i] = v; return v && !was; };
    const have = ORDER.filter((k) => W.got[k]); if (!have.length) return;
    const cyc = (d) => { const i = W.mode ? have.indexOf(W.mode) : (d > 0 ? -1 : have.length); setMode(have[(i + d + have.length) % have.length]); };
    if (ed(15)) cyc(1); if (ed(14)) cyc(-1); if (ed(12) && W.mode) setMode(W.mode);
  };
  (L.onDispose = L.onDispose || []).push(() => { bar.remove(); css.remove(); removeEventListener('keydown', onKey); });

  /* ================= 🗺️ الوادي ================= */
  K.mountains({ color: 0x9fb2c9, y: -70, hmin: 90, hmax: 190 }); K.clouds({ y: -24, n: 46, spread: 420 }); K.floaters({ center: new V(0, -6, 100), r: 150, n: 12, color: 0x8f8aa3 });
  const DECO = [];
  L.plantRects = []; /* 🌿 أماكن العشب: يطلع فيها عشب وسرخس وورد حقيقي (kit-nature.js) */
  const meadow = (x0, x1, z0, z1, y, n) => { L.plantRects.push({ x0, x1, z0, z1, y }); for (let i = 0; i < n; i++) DECO.push([x0 + Math.random() * (x1 - x0), y, z0 + Math.random() * (z1 - z0)]); };

  /* --- أ) جزيرة البداية: الفانوس على قاعدته --- */
  isl(0, 0, 4, 18, 18);
  K.checkpoint(-5.5, 0, -2, 0).on = true;
  const ped = mesh(new THREE.CylinderGeometry(0.55, 0.8, 1.1, 10), stoneM, 0, 0.55, 5); box(0, 1.1, 5, 1.3, 1.3, 1.1);
  const pedLan = lan.clone(); pedLan.position.set(0, 1.55, 5); pedLan.visible = true; L.add(pedLan); pedLan.userData.dyn = true;
  const pedBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.9, 12, 16, 1, true), own(new THREE.MeshBasicMaterial({ color: 0xffe2a0, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }))); pedBeam.position.set(0, 7, 5); pedBeam.userData.dyn = true; L.add(pedBeam);
  const lanU = K.usable({ pos: new V(0, 0, 5), r: 1.9, label: 'خذ الفانوس 🏮', use: () => takeLantern() });
  [[-6, 9], [6.5, 10], [-6.5, -3.5], [6, -4]].forEach(([x, z], i) => K.tree({ x, y: 0, z, s: 1 + (i % 2) * 0.2, color: i % 2 ? 0xf9a8d4 : 0xfcd34d }));
  K.column({ x: -7.6, y: 0, z: 3, h: 3, broken: true, m: 'marble' }); K.column({ x: 7.6, y: 0, z: 2, h: 3.4, m: 'marble' });
  meadow(-8, 8, -4, 12, 0, 90);
  sh(1, 7.2, 1.0, 11.5);
  isl(0, 0, 16.5, 4.4, 7);

  /* --- ب) 🌧️ جزيرة المطر: بذرة تطلّعك للهضبة + سياج نار --- */
  isl(0, 0, 31.5, 20, 23);
  cliff(0, 0, 4.6, 37.5, 20, 11);
  const ORB_RAIN = orb('rain', 0, 1.35, 23.2, { id: 'w15_rain', ico: '🌧️', title: 'الفانوس تعلّم المطر!', short: '🌧️ المطر: البذرة تكبر وترفعك، والنار تنطفي',
    lines: ['🌧️ المطر يكبّر البذور: تصير نبتة عملاقة ترفعك لفوق.', '🔥 ويطفي النار.', (TOUCH ? 'اضغط زر 🌧️ تحت بالنص' : 'اضغط 1 (أو زر 🌧️ تحت)') + '، ووقف فوق البذرة أو جنبها واصبر شوي.', 'شوف العلامة 🌧️ فوق البذرة؟ هذي تقول لك وش تبي.'] });
  vine(0, 0, 29.4, 4.6);
  vine(-7, 0, 24.5, 7.2, { lean: 0.4 }); sh(2, -6.6, 8.3, 24.5);
  meadow(-9, 9, 20, 31, 0, 70); [[8, 22], [-8.5, 30]].forEach(([x, z]) => K.tree({ x, y: 0, z, s: 1.1 }));
  cp(-6.5, 4.6, 34.5);
  sh(3, 8.4, 5.6, 34);
  fireHedge(0, 4.6, 39.2, 20);
  meadow(-9, 9, 40, 42.5, 4.6, 16);
  isl(0, 4.6, 46.5, 4.4, 7);

  /* --- ج) ☀️ جزيرة الشمس: جدار جليد + زهور تعبر عليها الهاوية --- */
  isl(0, 4.6, 56, 20, 12);
  const ORB_SUN = orb('sun', 0, 5.95, 52.6, { id: 'w15_sun', ico: '☀️', title: 'الفانوس تعلّم الشمس!', short: '☀️ الشمس: تذوّب الجليد وتفتح زهور الشمس',
    lines: ['☀️ الشمس تذوّب الجليد.', '🌻 وتفتح زهور الشمس العملاقة — تصير جسر تمشي عليه.', '⚠️ الزهرة تتسكّر إذا راحت عنها الشمس… خلّ الشمس شغّالة وأنت تعبر!', TOUCH ? 'زر ☀️ تحت' : 'زر 2 (أو ☀️ تحت)'] });
  cp(-6.5, 4.6, 52);
  iceWall(0, 4.6, 58.6, 20, 4.8, 1.5, { icons: 3 });
  iceWall(-7.6, 4.6, 54.8, 1.8, 1.8, 1.8); sh(4, -7.6, 5.2, 54.8);
  [[-1.6, 65.6], [1.6, 70.1], [-1.0, 74.6], [1.0, 79.1]].forEach(([x, z]) => flower(x, 4.6, z));
  flower(6.4, 4.6, 71.5); sh(5, 6.4, 5.7, 71.5);
  meadow(-9, 9, 50.5, 57.5, 4.6, 40);

  /* --- د) ❄️ جزيرة الصقيع: نهر يتجمّد --- */
  isl(0, 4.6, 87, 20, 10);
  const ORB_FROST = orb('frost', 0, 5.95, 85, { id: 'w15_frost', ico: '❄️', title: 'الفانوس تعلّم الصقيع!', short: '❄️ الصقيع: النهر يتجمّد وتمشي عليه',
    lines: ['❄️ الصقيع يجمّد الماء: تمشي على النهر!', '⏳ الجليد يذوب بعد شوي إذا طفيت الصقيع — لا توقف بالنص 😄', '🌱 انتبه: الصقيع يذبّل النبتة، والشمس تذوّب الجليد.', TOUCH ? 'زر ❄️ تحت' : 'زر 3 (أو ❄️ تحت)'] });
  cp(-6.5, 4.6, 85.5);
  const R1 = river({ x0: -10, x1: 10, z0: 92, z1: 104, y: 4.15, skip: (x, z) => Math.abs(x - 7) < 1.6 && Math.abs(z - 98) < 1.6 });
  K.plat({ x: 7, y: 4.6, z: 98, w: 2.4, d: 2.4, h: 1.0, m: 'rock', rockDepth: 3 }); sh(6, 7, 5.7, 98);
  for (let x = -8; x <= 8; x += 4) icon('frost', x, 6.2, 92.8, 0.9);
  meadow(-9, 9, 82.5, 91, 4.6, 40);

  /* --- هـ) 🌬️ جزيرة الريح: طاحونة ترفع المصعد + فتحة هوا + طيران فوق الهاوية --- */
  isl(0, 4.6, 113, 20, 18);
  const ORB_WIND = orb('wind', 0, 5.95, 108, { id: 'w15_wind', ico: '🌬️', title: 'الفانوس تعلّم الريح!', short: '🌬️ الريح: تدوّر الطاحونة، وترفعك فتحات الهوا، وتطير مثل الريشة',
    lines: ['🌬️ الريح تدوّر الطاحونة — والطاحونة ترفع المصعد الخشبي.', '🌀 فتحات الهوا ترفعك لفوق لما تشغّل الريح عليها.', '🪶 وإذا طحت والريح شغّالة تنزل بهدوء مثل الريشة — تقدر تطير مسافات بعيدة!', TOUCH ? 'زر 🌬️ تحت' : 'زر 4 (أو 🌬️ تحت)'] });
  cp(6, 4.6, 107);
  iceWall(8, 4.6, 112, 1.8, 1.8, 1.8); sh(7, 8, 5.2, 112);
  const MILL1 = windmill(-8.6, 4.6, 116.5, Math.PI / 2);
  /* المصعد: منصّة خشب ترتفع ٦٫٤ متر لما الطاحونة تدور */
  const LX = -4.6, LZ = 120.3, LY0 = 4.6, LH = 6.42;
  const lift = new THREE.Group(); lift.userData.dyn = true; L.add(lift);
  { const pl = new THREE.Mesh(new THREE.BoxGeometry(3, 0.3, 3), woodM); pl.castShadow = pl.receiveShadow = true; pl.position.y = -0.15; lift.add(pl);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(3, 0.08, 0.08), woodM); rail.position.set(0, 0.7, -1.46); lift.add(rail);
    [-1.4, 1.4].forEach((x) => { const pst = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.7, 0.08), woodM); pst.position.set(x, 0.35, -1.46); lift.add(pst); }); }
  lift.position.set(LX, LY0, LZ);
  [-1.7, 1.7].forEach((dx) => { mesh(new THREE.BoxGeometry(0.3, LH + 3, 0.3), woodM, LX + dx, LY0 + (LH + 3) / 2, LZ); box(LX + dx, LY0 + LH + 3, LZ, 0.3, 0.3, LH + 3); });
  mesh(new THREE.BoxGeometry(3.8, 0.3, 0.4), woodM, LX, LY0 + LH + 3, LZ);
  const ropeM = own(new THREE.MeshStandardMaterial({ color: 0xd6c3a0, roughness: 1 }));
  const ropes = [-1.2, 1.2].map((dx) => { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 5), ropeM); r.userData.dyn = true; L.add(r); return { r, dx }; });
  const liftB = box(LX, LY0 + 0.02, LZ, 3, 3, 0.3, { moving: true });
  let liftK = 0, liftCreak = 0;
  MILL1.onK = (k, dt) => {
    const want = k > 0.55 ? 1 : 0, sp = want ? 1 / 3.4 : 1 / 6; const k0 = liftK; liftK = clamp(liftK + (want ? sp : -sp) * dt, 0, 1);
    const yy = LY0 + 0.02 + LH * ease(liftK); moveBoxY(liftB, yy); lift.position.y = yy;
    ropes.forEach(({ r, dx }) => { const top = LY0 + LH + 3, len = top - yy; r.scale.y = len; r.position.set(LX + dx, yy + len / 2, LZ); });
    if (liftK !== k0) { liftCreak -= dt; if (liftCreak <= 0) { liftCreak = 0.6; const s = snd(); if (s) s.S('creak', 0.25, { rate: 0.7 }); } }
  };
  MILL1.onK(0, 0);
  /* الهضبة العالية + فتحة الهوا */
  isl(0, 4.6, 126, 20, 8); cliff(0, 4.6, 11, 126, 20, 8);
  cp(-7, 11, 125, 8);
  vent(0, 11, 128.4, 21.5); sh(8, 0, 19.6, 128.4);
  /* غطاء الطاحونة (لو طرت لها) */
  sh(9, -8.6, 13.4, 116.5);
  meadow(-9, 9, 104.5, 119, 4.6, 60); meadow(-9, 9, 122.5, 127, 11, 20);
  [[7.5, 119], [-8, 106]].forEach(([x, z]) => K.tree({ x, y: 4.6, z, s: 1.1, color: 0xfcd34d }));

  /* --- و) 🌳 حديقة الفصول: نهر + بذرة على جزيرة + طاحونة بقفص جليد + بوابة + الشجرة --- */
  isl(0, 7, 159, 24, 10);
  cp(-7, 7, 158, 9);
  const R2 = river({ x0: -12, x1: 12, z0: 164, z1: 176, y: 6.55, skip: (x, z) => (Math.abs(x) < 1.8 && Math.abs(z - 173.5) < 1.8) || (Math.abs(x + 9) < 1.6 && Math.abs(z - 169) < 1.6) });
  K.plat({ x: 0, y: 7, z: 173.5, w: 3.2, d: 3.2, h: 1.0, m: 'rock', rockDepth: 3 });
  vine(0, 7, 173.5, 4.8);
  K.plat({ x: -9, y: 7, z: 169, w: 2.4, d: 2.4, h: 1.0, m: 'rock', rockDepth: 3 }); sh(10, -9, 8.1, 169);
  isl(0, 7, 188, 24, 24); cliff(0, 7, 11.8, 188, 24, 24);
  cp(-8, 11.8, 179, 9);
  /* بوابة خشب: الطاحونة اللي بقفص الجليد ترفعها */
  const GZ = 184;
  [[-7.5, 9], [7.5, 9]].forEach(([x, w]) => { L.camMeshes.push(mesh(new THREE.BoxGeometry(w, 4.6, 0.6), woodM, x, 11.8 + 2.3, GZ)); box(x, 11.8 + 4.6, GZ, w, 0.6, 4.6).ledge = false; });
  for (let x = -11.5; x <= 11.5; x += 1.15) if (Math.abs(x) > 3.2) mesh(new THREE.ConeGeometry(0.32, 0.7, 5), woodM, x, 11.8 + 4.95, GZ);
  const door = mesh(new THREE.BoxGeometry(6, 4.4, 0.4), woodM, 0, 11.8 + 2.2, GZ, { dyn: true });
  for (let i = -2; i <= 2; i++) { const pl = new THREE.Mesh(new THREE.BoxGeometry(0.1, 4.3, 0.46), mat('dark')); pl.position.x = i * 1.2; door.add(pl); }
  const doorB = box(0, 11.8 + 4.4, GZ, 6, 0.6, 4.4, { moving: true });
  const MILL2 = windmill(6.6, 11.8, 180.2, -Math.PI / 2, { h: 6.5 });
  iceWall(6.6, 11.8, 180.2, 7.2, 10.2, 7.2, { icons: 1 });
  let doorK = 0;
  MILL2.onK = (k, dt) => { const k0 = doorK; doorK = clamp(doorK + (k > 0.5 ? dt / 1.3 : -dt / 3.5), 0, 1); const yy = 11.8 + 4.4 + 3.9 * ease(doorK); moveBoxY(doorB, yy); door.position.y = yy - 2.2; if (doorK !== k0 && (doorK === 1 || doorK === 0)) { const s = snd(); if (s) s.S('door_o', 0.5); } };
  meadow(-11, 11, 155, 163, 7, 40); meadow(-11, 11, 177, 183, 11.8, 30); meadow(-11, 11, 186, 199, 11.8, 60);

  /* --- 🌳 شجرة الفصول --- */
  const TX = 0, TY = 11.8, TZ = 192;
  const tree = { done: false, buds: {} };
  { const tw = mat('wood');
    mesh(new THREE.CylinderGeometry(0.75, 1.2, 4.8, 10), tw, TX, TY + 2.4, TZ);
    [[1.6, 4.4, 0.6, 0.9], [-1.5, 4.5, -0.4, -0.9], [0.3, 4.8, -1.5, 0.2]].forEach(([dx, y, dz, rz]) => { const br = mesh(new THREE.CylinderGeometry(0.22, 0.42, 3.2, 7), tw, TX + dx * 0.5, TY + y - 0.6, TZ + dz * 0.5); br.rotation.set(dz * 0.5, 0, -rz); });
    for (let i = 0; i < 7; i++) { const a = i * 0.9, r = mesh(new THREE.TorusGeometry(1.4 + (i % 3) * 0.3, 0.22, 5, 10, 1.6), tw, TX + Math.cos(a) * 1.2, TY + 0.15, TZ + Math.sin(a) * 1.2); r.rotation.set(Math.PI / 2, 0, a); }
    box(TX, TY + 4.8, TZ, 2.0, 2.0, 4.8); }
  const canG = [], canB = [];
  [[0, 6.6, 0, 2.6], [2.4, 5.8, 0.8, 2.0], [-2.4, 5.9, -0.6, 2.1], [0.6, 5.6, -2.4, 1.9], [-0.8, 5.7, 2.4, 1.9], [1.4, 7.7, -0.8, 1.7], [-1.2, 7.6, 0.9, 1.6], [2.6, 6.8, -1.8, 1.3], [-2.5, 6.9, 1.8, 1.3]].forEach(([x, y, z, r], i) => {
    const g = new THREE.IcosahedronGeometry(r, 1); g.translate(TX + x, TY + y, TZ + z); (i % 2 ? canB : canG).push(g); });
  const canGM = own(new THREE.MeshStandardMaterial({ color: 0x8b8f87, roughness: 0.8, flatShading: true })), canBM = own(new THREE.MeshStandardMaterial({ color: 0x9a9a9a, roughness: 0.8, flatShading: true, emissive: 0x000000 }));
  const canopy1 = new THREE.Mesh(mergeGeometries(canG), canGM), canopy2 = new THREE.Mesh(mergeGeometries(canB), canBM);
  [canopy1, canopy2].forEach((m) => { m.castShadow = true; m.userData.dyn = true; L.add(m); });
  ORDER.forEach((k, i) => {
    const a = i * Math.PI / 2 + Math.PI / 4, x = TX + Math.cos(a) * 1.55, z = TZ + Math.sin(a) * 1.55;
    const bm = own(new THREE.MeshStandardMaterial({ color: 0x6b7280, emissive: WX[k].col, emissiveIntensity: 0, roughness: 0.3 }));
    const bud = mesh(new THREE.SphereGeometry(0.36, 14, 10), bm, x, TY + 2.6, z, { dyn: true });
    const gl = glowSprite(WX[k].col, 2.4, 0); gl.position.set(x, TY + 2.6, z); gl.userData.dyn = true; L.add(gl);
    const ic = icon(k, TX + Math.cos(a) * 2.1, TY + 3.7, TZ + Math.sin(a) * 2.1, 0.85);
    const r = reactor({ want: k, rate: 1 / 1.8, pos: new V(TX, TY, TZ), pad: 1, set: (kk) => {
      bm.emissiveIntensity = kk * 1.8; bm.color.setHex(kk > 0.99 ? WX[k].col : 0x6b7280); gl.material.opacity = kk * 0.85; ic.visible = kk < 0.99;
      if (kk >= 1 && !r.done) { r.done = true; r.off = true; const s = snd(); if (s) s.tone(523 * (1 + i * 0.25), 523 * (1 + i * 0.25), 0.6, 'triangle', 0.07); L.emit && L.emit(new V(x, TY + 2.6, z), { color: WX[k].col, count: 30, speed: 4, up: 2, life: 0.9, size: 0.3, grav: 1 }); checkTree(); }
    } });
    tree.buds[k] = r;
  });
  K.trigger({ x: TX, y: TY, z: TZ - 4, r: 7, dy: 3, fn: () => { L.guide({ id: 'w15_tree', ico: '🌳', title: 'شجرة الفصول', short: '🌳 عط الشجرة الفصول الأربعة: 🌧️ ☀️ ❄️ 🌬️',
    lines: ['هذي «شجرة الفصول» — قلب الوادي، ونامت من زمان.', 'عطها الفصول الأربعة وحدة وحدة: 🌧️ ☀️ ❄️ 🌬️', 'كل فصل يضوّي زهرة من الأربع حول جذعها 🔵🟡⚪🟢', 'لما تضوي الأربع… شوف وش يصير 🌈'] }); } });
  const exit = K.portal({ x: 0, y: TY, z: 198.5, rot: Math.PI, to: 'hub', label: '🏠 رجوع للساحة', color: 0x86efac, active: false });
  let bloomT = -1;
  const checkTree = () => {
    if (tree.done || !ORDER.every((k) => tree.buds[k].done)) return;
    tree.done = true; bloomT = 0; L.complete = true; exit.setActive(true);
    const s = snd(); if (s) { [0, 4, 7, 12, 16, 19, 24].forEach((d, i) => s.tone(392 * Math.pow(2, d / 12), 0, 1.2, 'triangle', 0.06, i * 0.12)); }
    L.shake && L.shake(0.35);
    setTimeout(() => { L.sfx('win'); const g = G(); if (g && g.banner) g.banner('🌈 رجعت الفصول للوادي!', 'الشجرة صحت والألوان رجعت'); }, 900);
    setTimeout(() => L.guide({ id: 'w15_bloom', ico: '🌈', title: 'رجّعت الفصول!', short: '🌈 الوادي رجع له لونه — البوابة ورا الشجرة ترجّعك للساحة',
      lines: ['الشجرة صحت… والفصول رجعت تمشي بالوادي 🌸', 'الفانوس كان يحتاج أحد يعرف متى يجيب المطر ومتى يجيب الشمس — وهذا أنت.', 'البوابة الخضرا ورا الشجرة ترجّعك للساحة 🏠'] }), 3200);
  };

  /* ---------- لوحات صغيرة (اختيارية للي يحب يقرأ) ---------- */
  K.note({ x: -3, y: 0, z: 9.5, title: 'حكاية الوادي', text: 'كان الوادي يتلوّن كل فصل: مطر الشتا يسقي البذور، شمس الصيف تفتح الزهور، صقيع الليل يجمّد النهر، وريح الخريف تدوّر الطواحين.\nبيوم من الأيام نامت «شجرة الفصول»… ووقف كل شي.\nاللي يقدر يحمل الفصول بفانوس — يقدر يصحّيها.' });

  /* ================= ✨ التحديث كل خطوة ================= */
  let visAcc = 0, satT = 0, satCur = -1, intro = false, lanT = 0;
  const satTarget = () => tree.done ? 1.22 : L.calm ? 0.72 : 0.3 + 0.18 * ORDER.filter((k) => W.got[k]).length;
  const takeLantern = () => {
    if (W.has) return; W.has = true; lanU.off = true; pedLan.visible = false; pedBeam.visible = false; lan.visible = true; lanPos.copy(pedLan.position);
    const s = snd(); if (s) { s.tone(659, 988, 0.5, 'triangle', 0.07); s.tone(988, 1319, 0.6, 'sine', 0.05, 0.15); }
    L.emit && L.emit(new V(0, 1.6, 5), { color: 0xffe2a0, count: 50, speed: 4, up: 2, life: 1, size: 0.3, grav: 1 });
    hud();
    L.guide({ id: 'w15_lantern', ico: '🏮', title: 'فانوس الطقس', short: '🏮 الفانوس يسوي طقس في دائرة حولك — دوّر «قطرات الطقس» ✨',
      lines: ['هذا «فانوس الطقس» 🏮 — يسوي طقس في دائرة حولك بس (مو الدنيا كلها).', 'شوف العلامات فوق الأشياء: 🌧️ ☀️ ❄️ 🌬️ — كل شي يبي طقس معيّن.', 'الفانوس فاضي الحين… كل «قطرة طقس» ✨ تلقاها تعلّمه طقس جديد.', 'أول وحدة قدّام: على الجزيرة الجاية 🌧️'] });
  };
  L.anim.push((dt, t) => {
    const p = P(); if (!p) return;
    if (!intro && L.player.g) { intro = true; setTimeout(() => L.guide({ id: 'w15_in', ico: '🌫️', title: 'الوادي فقد ألوانه', short: '🌫️ الوادي فقد ألوانه… خذ الفانوس 🏮 اللي قدّامك',
      lines: ['هذا «وادي الفصول» — كان أحلى مكان بالعوالم.', 'بس الفصول وقفت… وكل شي صار رمادي 🌫️', '🏮 قدّامك فانوس قديم. روح له واضغط ✋ عشان تاخذه.'] }), 900); }
    /* شدّة كل طقس تزيد/تخف بنعومة (٠٫٣ث) */
    for (const k of ORDER) W.m[k] = clamp(W.m[k] + (W.mode === k ? dt : -dt) / 0.3, 0, 1);
    tickRX(dt);
    /* قطرات الطقس */
    for (const O of ORBS) {
      if (O.taken) continue;
      O.core.rotation.y += dt * 1.6; O.ring.rotation.x = t * 1.2; O.ring.rotation.y = t * 0.8; O.g.position.y = O.pos.y + Math.sin(t * 2 + O.pos.z) * 0.12;
      if (Math.hypot(p.pos.x - O.pos.x, p.pos.z - O.pos.z) < 1.3 && Math.abs(p.pos.y + 1 - O.pos.y) < 1.8) {
        if (!W.has) { if (!O.warned) { O.warned = true; L.say('🏮 خذ الفانوس أول — هو اللي يتعلّم الطقس'); } continue; }
        O.taken = true; O.g.visible = false; W.got[O.kind] = true; L.setCP && L.setCP(O.pos.x, O.pos.y - 1.35, O.pos.z - 1.6, 0); btn[O.kind].classList.add('new'); hud(); setMode(O.kind);
        const s = snd(); if (s) { s.S('dg_power_up_7', 0.6); }
        L.emit && L.emit(O.pos.clone(), { color: WX[O.kind].col, count: 60, speed: 5, up: 3, life: 1, size: 0.35, grav: 1 });
        L.guide(O.gd);
      } else O.warned = O.warned && Math.hypot(p.pos.x - O.pos.x, p.pos.z - O.pos.z) < 4;
    }
    /* 🌀 فتحات الهوا + 🪶 النزول الهادي بالريح */
    const wm = W.m.wind;
    let lifted = false;
    for (const Vn of VENTS) {
      Vn.col.material.opacity = 0.22 * wm; Vn.ic.visible = wm < 0.5;
      if (wm > 0.3 && Math.hypot(p.pos.x - Vn.x, p.pos.z - Vn.z) < 1.55 && p.pos.y > Vn.y - 0.4 && p.pos.y < Vn.top && p.hp > 0) {
        lifted = true; const f = 1 - clamp((p.pos.y - (Vn.top - 3)) / 3, 0, 1);
        p.vel.y = Math.min(9.5 * f + 1, p.vel.y + 46 * dt * wm);
        if (p.onGround) { p.onGround = false; p.ground = null; p.pos.y += 0.03; if (p.state === 'ground') p.state = 'air'; }
        if (L.emit && Math.random() < dt * 30) L.emit(new V(Vn.x + (Math.random() - 0.5) * 2, p.pos.y - 0.5, Vn.z + (Math.random() - 0.5) * 2), { color: 0xd9ffe6, count: 1, speed: 0.5, up: 6, life: 0.6, size: 0.18, grav: -2 });
      }
    }
    if (wm > 0.5 && !lifted && p.state === 'air' && p.pos.y > -2 && p.vel.y < -2.4) { p.vel.y = Math.max(p.vel.y + 70 * dt * wm, -2.4); if (L.emit && Math.random() < dt * 8) L.emit(p.pos.clone().add(new V(0, 1.6, 0)), { color: 0xb7f7a0, count: 1, speed: 0.6, life: 0.8, size: 0.2, grav: -0.5 }); }
    /* 🌊 طحت بالنهر؟ الماء سريع — يرجّعك */
    for (const R of RIV) {
      if (R.dirty) R.draw();
      if (p.pos.x > R.x0 && p.pos.x < R.x1 && p.pos.z > R.z0 && p.pos.z < R.z1 && p.pos.y < R.y - 0.4 && p.hp > 0 && !R.fell) {
        R.fell = true; const g = G(); if (g) { g.splash && g.splash(new V(p.pos.x, R.y, p.pos.z)); setTimeout(() => { R.fell = false; }, 1500); L.say('🌊 الماء سريع! جمّد النهر ❄️ وامشِ عليه'); g.onFall && g.onFall(); }
      }
    }
    if (FL.dirty) FL.upd();
    /* 🏮 الفانوس يلحقك (جنب كتفك اليمين) */
    if (W.has) {
      const yaw = p.yaw, rx = -Math.cos(yaw), rz = Math.sin(yaw), bx = -Math.sin(yaw), bz = -Math.cos(yaw);
      lanT += dt; const want = new V(p.pos.x + rx * 0.62 + bx * 0.25, p.pos.y + 2.05 + Math.sin(lanT * 2.2) * 0.07, p.pos.z + rz * 0.62 + bz * 0.25);
      lanPos.lerp(want, 1 - Math.pow(1 - 0.18, dt * 60)); lan.position.copy(lanPos);
      lan.rotation.z = clamp(-p.vel.x * 0.04, -0.4, 0.4); lan.rotation.x = clamp(p.vel.z * 0.04, -0.4, 0.4);
      const c = W.mode ? WX[W.mode].col : 0xffe2a0; lanGlow.material.color.setHex(c); lanGlassM.emissive.setHex(c); lanGlow.scale.setScalar(1.4 + 0.25 * Math.sin(t * 5));
    }
    /* المرئيات: مرّة لكل فريم تقريباً (مو كل خطوة فيزياء) */
    visAcc += dt; if (visAcc < 1 / 60) return; const vd = visAcc; visAcc = 0;
    drawFx(vd, t); pollPad();
    for (const ic of icons) if (L.calm) ic.material.opacity = 0; else if (ic.visible !== false) { const d = Math.hypot(ic.position.x - p.pos.x, ic.position.z - p.pos.z); ic.material.opacity = clamp((26 - d) / 6, 0, 1); }
    pedLan.rotation.y = t * 0.6; pedLan.position.y = 1.55 + Math.sin(t * 1.8) * 0.08;
    /* 🎨 الألوان ترجع شوي شوي */
    const st = satTarget(); if (satCur < 0) satCur = st; satT -= vd; if (Math.abs(st - satCur) > 0.002) { satCur += (st - satCur) * Math.min(1, vd * 0.8); L.setSat && L.setSat(satCur); } else if (L.setSat && satT <= 0) { satT = 1; L.setSat(satCur); }
    /* 🌸 تفتّح الشجرة */
    if (bloomT >= 0 && bloomT < 1) {
      bloomT = Math.min(1, bloomT + vd / 2.6);
      canGM.color.setHex(0x8b8f87).lerp(new THREE.Color(0x5fbf4a), bloomT); canBM.color.setHex(0x9a9a9a).lerp(new THREE.Color(0xf9a8d4), bloomT); canBM.emissive.setHex(0xf472b6).multiplyScalar(0.25 * bloomT);
      const sc = 1 + 0.12 * Math.sin(bloomT * Math.PI); canopy1.scale.setScalar(sc); canopy2.scale.setScalar(sc);
      canopy1.position.set(TX * (1 - sc), TY * (1 - sc) + 0, TZ * (1 - sc)); canopy2.position.copy(canopy1.position);
      if (L.emit) for (let i = 0; i < 3; i++) L.emit(new V(TX + (Math.random() - 0.5) * 7, TY + 5.5 + Math.random() * 3, TZ + (Math.random() - 0.5) * 6), { color: i % 2 ? 0xf9a8d4 : 0xfde68a, count: 2, speed: 3, up: 1, life: 2.4, size: 0.3, grav: 0.8, drag: 0.8 });
    }
  });

  /* 🌼 زهور وعشب صغير (مجسّمين بس لكل الوادي) */
  { const n = DECO.length, fg = new THREE.IcosahedronGeometry(0.13, 0), sg = new THREE.ConeGeometry(0.07, 0.42, 4); sg.translate(0, 0.21, 0);
    const fm = own(new THREE.MeshStandardMaterial({ roughness: 0.6, emissive: 0x222222 })), gm = own(new THREE.MeshStandardMaterial({ color: 0x5fae45, roughness: 0.9 }));
    const fi = new THREE.InstancedMesh(fg, fm, n), gi = new THREE.InstancedMesh(sg, gm, n * 2); fi.userData.dyn = gi.userData.dyn = true; L.add(fi); L.add(gi);
    const cols = [0xf9a8d4, 0xfde047, 0xffffff, 0xc4b5fd, 0xfb923c, 0x93c5fd].map((c) => new THREE.Color(c)), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e3 = new THREE.Euler();
    DECO.forEach(([x, y, z], i) => {
      m4.compose(new V(x, y + 0.3, z), q.identity(), new V(1, 1, 1)); fi.setMatrixAt(i, m4); fi.setColorAt(i, cols[i % cols.length]);
      for (let j = 0; j < 2; j++) { e3.set((Math.random() - 0.5) * 0.4, Math.random() * 3, (Math.random() - 0.5) * 0.4); q.setFromEuler(e3); m4.compose(new V(x + (Math.random() - 0.5) * 0.5, y, z + (Math.random() - 0.5) * 0.5), q, new V(1, 0.7 + Math.random() * 0.8, 1)); gi.setMatrixAt(i * 2 + j, m4); }
    });
    fi.instanceMatrix.needsUpdate = gi.instanceMatrix.needsUpdate = true; if (fi.instanceColor) fi.instanceColor.needsUpdate = true; }
  buildPetals();

  /* 🧪 للاختبارات: نقدر نتحكم بالعالم من برّا */
  L.w15 = { W, setMode, takeLantern, RX, RIV, FL, tree, ORBS, MILL1, MILL2, get liftK() { return liftK; }, get doorK() { return doorK; } };
  return cfg;
}
