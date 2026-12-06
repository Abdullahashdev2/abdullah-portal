// 🌋 «غضب الجبل» — البركان بنص المباراة (المرحلة ٤٩.٧)
// الإنذار (الأرض ترجف، الحيوانات تهرب، السما ترمد، عمود دخان يكبر) ← الثوران (رماد، حرارة، مطر نار، أنهار حمم)
// ← بعده: الحمم تبرد صخر أسود، والخريطة تتغيّر (طريق ينسد، منحدر جديد ينفتح، والفوهة تنفتح وفيها «قلب الجبل»).
// ينجو بس اللي بمخبأ (كهف أو سرداب) أو لابس «درع الرماد» كامل (٤ قطع مخفية).
// ⏱️ كل الأوقات بالثواني الحقيقية (انظر .claude/skills/game-speed-time).
import * as THREE from 'three';
import { mat, glowSprite } from './fx.js';

const V = THREE.Vector3, TAU = Math.PI * 2;
const own = (m) => { m.userData.own = true; return m; };
const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
// ⏱️ الجدول (ثواني من «انطلق!»): الإنذار بالدقيقة ٨، الثوران ١٠٠ ثانية بعده، يكمّل ٨٠ ثانية، والحمم تبرد بدقيقة
export const VOLC = { warnAt: 480, warn: 100, erupt: 80, cool: 60 };
const PIECES = [
  { k: 'helm', em: '🪖', name: 'خوذة الرماد' }, { k: 'cloak', em: '🧥', name: 'عباءة الرماد' },
  { k: 'gloves', em: '🧤', name: 'قفازات الرماد' }, { k: 'boots', em: '👢', name: 'جزمة الرماد' },
];

export function addVolcano(K, L, ctx) {
  const { heightAt, M, lite, dotTex, mats } = ctx, A = L.survApi, Vc = M.volcano, F = M.fall, wy = M.waterY;
  const say = (t) => A && A.say(t), P = () => L.P, G = () => L.P && L.P.g;
  const guide = (g) => (L.guide ? L.guide(g) : say(g.short || g.ico + ' ' + g.title));
  const R = (() => { let s = 4049; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const st = { phase: 'calm', t: 0, pt: 0, armour: {}, heat: 0, hurtT: 0, safe: false, front: 0, cool: 0, ash: 0, lakeY: 0, prot: 0 };
  L.volcano = st;

  /* ---------- 🪨 صخر طبيعي (صندوق مكسّر بالضجيج) + صاد بنفس الحجم ---------- */
  const rockM = own(new THREE.MeshStandardMaterial({ color: 0x5f5952, roughness: 1, flatShading: true }));
  const darkRock = own(new THREE.MeshStandardMaterial({ color: 0x3b3633, roughness: 1, flatShading: true }));
  const rock = (x0, x1, y0, y1, z0, z1, o = {}) => {
    const w = x1 - x0, h = y1 - y0, d = z1 - z0, n = o.noise == null ? 0.5 : o.noise, g = new THREE.BoxGeometry(w, h, d, Math.ceil(w / 1.5), Math.ceil(h / 1.5), Math.ceil(d / 1.5)), pp = g.attributes.position;
    for (let i = 0; i < pp.count; i++) { const X = pp.getX(i), Y = pp.getY(i), Z = pp.getZ(i), e = hash(Math.round((X + x0) * 3), Math.round((Y + y0) * 3 + (Z + z0) * 7)) - 0.5; pp.setXYZ(i, X + e * n, Y + e * n * 0.7, Z + e * n); }
    g.computeVertexNormals(); const m = new THREE.Mesh(g, o.m || rockM); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); m.castShadow = m.receiveShadow = true;
    if (o.hidden) { m.visible = false; m.userData.nobatch = true; } L.add(m); if (!o.hidden && o.cam !== false) L.camMeshes.push(m);
    const b = { min: new V(x0, y0, z0), max: new V(x1, y1, z1), active: !o.hidden, run: false, ledge: false, beam: false, base: new V(m.position.x, y0, m.position.z), center: m.position.clone(), delta: new V() };
    if (o.solid !== false) L.boxes.push(b); return { m, b };
  };

  /* ---------- 🕳️ المخابئ: الكهف ورا الشلال + «كهف الصخرة» + «سرداب الأطلال» ---------- */
  // in: داخل المخبأ (تحت السقف) • path: نقاط الدخول (برا ← الباب ← جوا) للمتسابقين
  const shelters = [];
  shelters.push({ name: 'الكهف ورا الشلال', x0: F.x - 12.5, x1: F.x + 1.4, z0: F.z - 4.1, z1: F.z + 4.1, cap: 12, top: 4.4, door: [{ x: F.x + 9, z: F.z + 28 }, { x: F.x + 4, z: F.z + 16 }, { x: F.x + 1, z: F.z + 7 }, { x: F.x - 0.5, z: F.z }], spotX: [F.x - 11.5, F.x - 2.5], mx: F.x - 5, mz: F.z }); /* يخوضون بالماء الضحل على طرف البحيرة للكهف */
  { // 🪨 «كهف الصخرة»: كتلة صخر كبيرة فيها غرفة وباب من الجنوب
    const C = M.rockCave, y = 1.4, cx = C.x, cz = C.z, H = 3.3;
    rock(cx - 6.5, cx + 6.5, y + H, y + H + 3.2, cz - 5, cz + 5);           // السقف
    rock(cx - 6.5, cx + 6.5, y - 1, y + H, cz + 2.6, cz + 5);              // الجدار الخلفي
    rock(cx - 6.5, cx - 4.1, y - 1, y + H, cz - 5, cz + 2.6);              // يسار
    rock(cx + 4.1, cx + 6.5, y - 1, y + H, cz - 5, cz + 2.6);              // يمين
    rock(cx - 4.1, cx - 1.2, y - 1, y + H, cz - 5, cz - 2.6);              // الواجهة (يسار الباب)
    rock(cx + 1.2, cx + 4.1, y - 1, y + H, cz - 5, cz - 2.6);              // الواجهة (يمين الباب)
    // صخور فوق وحوالين (شكل طبيعي) — شكل بس
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, r = 5 + R() * 2.5, s = 1.6 + R() * 1.8, b = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), rockM); b.position.set(cx + Math.cos(a) * r, y + H + 2.4 + R() * 1.5, cz + Math.sin(a) * r * 0.8); b.rotation.set(R() * 3, R() * 3, 0); b.castShadow = true; L.add(b); }
    for (const [bx, bz, bs] of [[-6.2, -3, 2.4], [6.4, -2.6, 2.6], [-6.8, 2.5, 2.8], [6.6, 3, 2.5], [-2.5, 5.2, 2.6], [2.8, 5.4, 2.9], [0, -4.6, 1.4]]) { const b = new THREE.Mesh(new THREE.DodecahedronGeometry(bs, 1), rockM); const pa = b.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { const e = 0.85 + hash(pa.getX(i) * 9 + bx, pa.getZ(i) * 7 + bz) * 0.3; pa.setXYZ(i, pa.getX(i) * e, pa.getY(i) * e * 0.8, pa.getZ(i) * e); } b.geometry.computeVertexNormals();
      b.position.set(cx + bx, y + (bz === -4.6 ? H + 0.9 : bs * 0.45), cz + bz); b.rotation.y = R() * 3; b.castShadow = b.receiveShadow = true; L.add(b); } // صخور حوالين الكتلة (شكل طبيعي، ومنها حجر فوق الباب)
    shelters.push({ name: 'كهف الصخرة', x0: cx - 4, x1: cx + 4, z0: cz - 2.5, z1: cz + 2.5, cap: 15, top: y + H, door: [{ x: cx, z: cz - 10 }, { x: cx, z: cz - 3.6 }], mx: cx, mz: cz });
  }
  { // 🏛️ «سرداب الأطلال»: غرفة حجر قديمة مدفونة تحت تل تراب، بابها من جهة الأطلال
    const C = M.vault, y = M.ruins.y, cx = C.x, cz = C.z, H = 2.7, sand = mat('sand'), T = 0.7, w = 3.6, d = 2.6;
    const wall = (x0, x1, z0, z1, y0 = y - 0.5, y1 = y + H) => { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), sand); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); m.castShadow = m.receiveShadow = true; L.add(m); L.camMeshes.push(m);
      L.boxes.push({ min: new V(x0, y0, z0), max: new V(x1, y1, z1), active: true, run: false, ledge: false, beam: false, base: new V(m.position.x, y0, m.position.z), center: m.position.clone(), delta: new V() }); };
    wall(cx - w - T, cx + w + T, cz + d, cz + d + T); wall(cx - w - T, cx - w, cz - d - T, cz + d); wall(cx + w, cx + w + T, cz - d - T, cz + d);
    wall(cx - w, cx - 0.95, cz - d - T, cz - d); wall(cx + 0.95, cx + w, cz - d - T, cz - d); wall(cx - 0.95, cx + 0.95, cz - d - T, cz - d, y + 2.05, y + H); // باب واطي
    wall(cx - w - T, cx + w + T, cz - d - T, cz + d + T, y + H, y + H + 0.45); // السقف
    const mound = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 8, 0, TAU, 0, Math.PI / 2), own(new THREE.MeshLambertMaterial({ color: 0x6f7a3c, flatShading: true }))); mound.scale.set(w + T, 1.9, d + T); mound.position.set(cx, y + H + 0.4, cz); mound.receiveShadow = true; L.add(mound);
    for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 2.6, 8), sand); c.position.set(cx + s * 1.2, y + 1.3, cz - d - T - 0.2); L.add(c); } // أعمدة الباب
    shelters.push({ name: 'سرداب الأطلال', x0: cx - w, x1: cx + w, z0: cz - d, z1: cz + d, cap: 14, top: y + H, door: [{ x: cx, z: cz - 9 }, { x: cx, z: cz - 3.6 }], mx: cx, mz: cz });
  }
  const shelterAt = (x, z, y) => shelters.find((s) => x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1 && (y == null || y < s.top - 0.4));
  L.shelters = shelters;

  /* ---------- 📜 «لوح الجبل» عند النبع: يشرح الخطر ووين الدرع والمخابئ ---------- */
  { const x = 7.5, z = -12.5, y = heightAt(x, z), c = document.createElement('canvas'); c.width = 256; c.height = 320; const g = c.getContext('2d');
    g.fillStyle = '#6b655c'; g.fillRect(0, 0, 256, 320); for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.12})`; g.fillRect(Math.random() * 256, Math.random() * 320, 3, 3); }
    g.strokeStyle = '#2b2520'; g.lineWidth = 6; g.beginPath(); g.moveTo(40, 230); g.lineTo(128, 70); g.lineTo(216, 230); g.closePath(); g.stroke(); // الجبل محفور
    g.fillStyle = '#c2410c'; g.beginPath(); g.moveTo(108, 110); g.lineTo(128, 70); g.lineTo(148, 110); g.fill(); g.font = '900 44px serif'; g.fillStyle = '#2b2520'; g.textAlign = 'center'; g.fillText('☗ ☗ ☗ ☗', 128, 290);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.9, 0.28), [rockM, rockM, rockM, rockM, own(new THREE.MeshStandardMaterial({ map: tex, roughness: 1 })), rockM]);
    slab.position.set(x, y + 0.95, z); slab.rotation.y = Math.atan2(-x, -z); slab.rotation.x = -0.06; slab.castShadow = true; slab.userData.nobatch = true; L.add(slab);
    L.boxes.push({ min: new V(x - 0.7, y, z - 0.7), max: new V(x + 0.7, y + 1.9, z + 0.7), active: true, run: false, ledge: false, beam: false, base: new V(x, y, z), center: new V(x, y + 1, z), delta: new V() });
    K.usable({ pos: new V(x, y, z), r: 2.2, label: '📜 اقرا «لوح الجبل»', use: () => tablet(true) });
  }
  function tablet(force) {
    guide({ force, id: 'v_tablet', ico: '📜', title: '«لوح الجبل» — كلام محفور من زمان', short: '📜 الجبل يثور بنص المباراة… المخابئ 🕳️ أو درع الرماد 🪖🧥🧤👢',
      lines: ['«إذا غضب جبل الرماد، ما ينجو إلا اللي بالكهوف وتحت الأرض… أو اللي لابس رماد الجبل نفسه.»',
        '🕳️ المخابئ: الكهف ورا الشلال • كهف الصخرة (شمال النبع) • سرداب الأطلال.',
        '🛡️ درع الرماد ٤ قطع: 🪖 بكهف الصخرة • 🧥 على صدر الجبل • 🧤 بسرداب الأطلال • 👢 فوق الجرف الغربي.',
        '⏳ الجبل يثور بنص المباراة… جهّز نفسك قبلها.'] });
  }

  /* ---------- 🛡️ «درع الرماد»: ٤ قطع مخفية ---------- */
  const obs = own(new THREE.MeshStandardMaterial({ color: 0x141012, roughness: 0.25, metalness: 0.35 }));
  const armM = own(new THREE.MeshStandardMaterial({ color: 0x2a2422, roughness: 0.55, metalness: 0.3, emissive: 0xff5a1f, emissiveIntensity: 0.45, flatShading: true }));
  const pieceMesh = (k) => { const g = new THREE.Group();
    if (k === 'helm') { const h = new THREE.Mesh(new THREE.SphereGeometry(0.27, 12, 8, 0, TAU, 0, Math.PI * 0.56), armM); h.scale.y = 1.1; g.add(h); const c = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.5), armM); c.position.y = 0.26; g.add(c); }
    if (k === 'cloak') { const c = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.95, 10, 1, true), armM); c.position.y = -0.1; g.add(c); const t = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.05, 6, 12), armM); t.rotation.x = Math.PI / 2; t.position.y = 0.36; g.add(t); }
    if (k === 'gloves') for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.09), armM); b.position.x = s * 0.13; b.rotation.z = s * 0.25; g.add(b); const f = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.1, 0.08), armM); f.position.set(s * 0.16, 0.15, 0); g.add(f); }
    if (k === 'boots') for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.3, 0.14), armM); b.position.x = s * 0.12; g.add(b); const t = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.1, 0.3), armM); t.position.set(s * 0.12, -0.1, 0.08); g.add(t); }
    return g; };
  const sites = {
    helm: { x: M.rockCave.x + 2.8, z: M.rockCave.z + 1.5, y: 1.4 },
    gloves: { x: M.vault.x - 2.6, z: M.vault.z + 1.5, y: M.ruins.y },
    cloak: (() => { const x = Vc.x + 0.9 * 72, z = Vc.z - 0.44 * 72; /* صدر الجبل الشرقي (بعيد عن مجاري الحمم) */ return { x, z, y: heightAt(x, z), shrine: true }; })(),
    boots: { x: -201, z: 38, y: heightAt(-201, 38), tree: true },
  };
  // 🖥️ شريط صغير بالنص فوق (تحت الرسائل): قطع الدرع + عدّاد البركان — بعيد عن العصا والأزرار بالجوال
  const bar = document.createElement('div'); bar.style.cssText = 'position:fixed;z-index:6;top:calc(54px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);display:flex;gap:6px;align-items:center;pointer-events:none;font:800 12px system-ui,Tahoma,sans-serif;color:#fff;direction:rtl';
  const row = document.createElement('div'); row.style.cssText = 'display:flex;gap:3px;align-items:center;font-size:15px;background:#0008;border-radius:10px;padding:2px 8px;pointer-events:auto;cursor:pointer;touch-action:manipulation';
  row.title = 'درع الرماد'; row.onclick = (e) => { e.stopPropagation(); tablet(true); };
  const drawRow = () => { const n = PIECES.filter((p) => st.armour[p.k]).length; st.prot = n / 4; row.innerHTML = '<i>🛡️</i>' + PIECES.map((p) => `<span style="opacity:${st.armour[p.k] ? 1 : 0.22};filter:${st.armour[p.k] ? 'drop-shadow(0 0 4px #f97316)' : 'grayscale(1)'}">${p.em}</span>`).join('') + (n === 4 ? '<b style="color:#fdba74;font-size:10px">كامل</b>' : ''); };
  const chip = document.createElement('div'); chip.style.cssText = 'display:none;font-size:13px;color:#fff;background:#9a3412e6;border:1px solid #fdba7488;border-radius:10px;padding:3px 10px;white-space:nowrap;text-shadow:0 1px 2px #000';
  bar.append(row, chip); document.body.appendChild(bar);
  { const st2 = document.createElement('style'); st2.textContent = '@keyframes vpulse{50%{background:#dc2626e6}}'; bar.appendChild(st2); }
  drawRow();
  const glows = [];
  for (const p of PIECES) { const s = sites[p.k], g = new THREE.Group(); g.position.set(s.x, s.y, s.z); g.userData.nobatch = true; L.add(g);
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.7, 7), obs); ped.position.y = 0.35; ped.castShadow = true; g.add(ped);
    const pc = pieceMesh(p.k); pc.position.y = 1.05; g.add(pc); const gl = glowSprite(0xff7a2a, 1.8, 0.55); gl.position.y = 1.05; g.add(gl); glows.push({ pc, gl, ph: R() * 6 });
    if (s.shrine) for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.5, o = new THREE.Mesh(new THREE.ConeGeometry(0.35, 2.6 + i * 0.4, 5), obs); o.position.set(Math.cos(a) * 1.6, 1.2, Math.sin(a) * 1.6); o.rotation.z = Math.cos(a) * 0.15; g.add(o); }
    if (s.tree) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.3, 4.2, 6), darkRock); t.position.set(1.4, 2.1, 0.6); t.rotation.z = 0.12; g.add(t); for (let i = 0; i < 3; i++) { const br = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 1.6, 4), darkRock); br.position.set(1.4 + (i - 1) * 0.5, 3 + i * 0.4, 0.6); br.rotation.z = (i - 1) * 0.9 + 0.2; g.add(br); } }
    const U = K.usable({ pos: new V(s.x, s.y, s.z), r: 1.7, label: '🔥 خذ «' + p.name + '» (قطعة من درع الرماد)', use: () => {
      U.off = true; pc.visible = false; gl.visible = false; st.armour[p.k] = 1; drawRow(); L.discover && L.discover(p.name, s.x, s.z, p.em, 12);
      const sx = G() && G().sfx; sx && sx.tone && (sx.tone(196, 392, 0.5, 'triangle', 0.07), sx.tone(392, 784, 0.6, 'sine', 0.05, 0.25));
      const n = PIECES.filter((q) => st.armour[q.k]).length;
      if (n === 1) guide({ id: 'v_armor', ico: '🛡️', title: 'لقيت قطعة من «درع الرماد»!', short: '🛡️ ' + p.name + '! (' + AR(n) + '/٤)',
        lines: ['كل قطعة تخفّف عليك حرارة البركان والرماد.', '٣ قطع: تتحمّل شوي برا. ٤ قطع (الدرع كامل): نار الرماد ما تأثر فيك أبداً.', '⚠️ بس الحمم نفسها تحرق… لا تدوس عليها حتى لو لابس الدرع!', 'القطع اللي باقية مكتوبة على «لوح الجبل» 📜 عند النبع (أو اضغط 🛡️).'] });
      else say(n === 4 ? '🛡️🔥 اكتمل «درع الرماد»! نار الجبل ورماده ما يأثرون فيك' : '🛡️ «' + p.name + '» (' + AR(n) + '/٤ من درع الرماد)');
    } });
  }

  /* ---------- 🌫️ السما والرماد: قبة رماد + ذرات رماد تنزل + جمر ---------- */
  const dome = new THREE.Mesh(new THREE.SphereGeometry(170, 24, 12), own(new THREE.MeshBasicMaterial({ color: 0x4a3f3a, side: THREE.BackSide, transparent: true, opacity: 0, depthWrite: false, fog: false })));
  dome.renderOrder = -5; dome.frustumCulled = false; dome.visible = false; dome.userData.nobatch = true; dome.userData.dyn = true; L.add(dome);
  const AN = lite ? 450 : 900, ashP = new Float32Array(AN * 3), ashV = []; for (let i = 0; i < AN; i++) { ashV.push({ x: (R() - 0.5) * 70, y: R() * 36, z: (R() - 0.5) * 70, s: 0.6 + R() * 0.9, ph: R() * 6 }); }
  const ashPts = new THREE.Points(new THREE.BufferGeometry(), own(new THREE.PointsMaterial({ map: dotTex(), color: 0x9a928c, size: 0.16, transparent: true, opacity: 0, depthWrite: false })));
  ashPts.geometry.setAttribute('position', new THREE.BufferAttribute(ashP, 3)); ashPts.frustumCulled = false; ashPts.userData.dyn = true; ashPts.userData.nobatch = true; ashPts.visible = false; L.add(ashPts);
  // ☁️ عمود الرماد فوق الجبل (يكبر بالإنذار، ويصير «مظلة» بالثوران)
  const PN = lite ? 60 : 110, plP = new Float32Array(PN * 3), plV = []; for (let i = 0; i < PN; i++) plV.push({ t: R(), a: R() * TAU, r: R() });
  const plume = new THREE.Points(new THREE.BufferGeometry(), own(new THREE.PointsMaterial({ map: dotTex(), color: 0x2f2826, size: 46, transparent: true, opacity: 0, depthWrite: false, fog: false })));
  plume.geometry.setAttribute('position', new THREE.BufferAttribute(plP, 3)); plume.frustumCulled = false; plume.userData.dyn = true; plume.userData.nobatch = true; plume.visible = false; plume.renderOrder = 2; L.add(plume);
  const top = heightAt(Vc.x + Vc.crater + 1, Vc.z);

  /* ---------- 🔥 بحيرة الحمم بالفوهة + أنهار الحمم (شيدر وحد لكل نوع) ---------- */
  const lavaFrag = `uniform float uT,uFront,uCool;varying float vS,vU;
    float h1(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
    void main(){ if(vS>uFront) discard;
      vec2 q=vec2(vS*0.55-uT*0.9,vU*2.2); float n=n2(q)*.6+n2(q*2.3+7.)*.4;           // ألواح قشرة تمشي مع الحمم
      float edge=abs(vU); float crust=smoothstep(.42,.62,n+edge*.35-.15*(1.-uCool)+uCool*.7);
      float crack=1.-smoothstep(.0,.08,abs(n-.5));                                         // شقوق تتوهج
      vec3 hot=mix(vec3(1.,.28,.03),vec3(1.,.78,.25),smoothstep(.3,.9,n2(q*1.7-uT*.6)));
      vec3 rockc=vec3(.09,.075,.07)+vec3(.05)*n;
      float glowCrack=crack*(1.-uCool*.85)*.9; float fr=(1.-smoothstep(0.,4.,uFront-vS))*(1.-uCool);
      vec3 c=mix(hot*(1.25+fr*.6),rockc+vec3(1.,.3,.05)*glowCrack,crust);
      float a=1.-smoothstep(.86,1.,edge); gl_FragColor=vec4(c,a); }`;
  const lavaVert = 'attribute float aS,aU;varying float vS,vU;void main(){vS=aS;vU=aU;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
  const lavaU = { uT: { value: 0 }, uFront: { value: 0 }, uCool: { value: 0 } };
  const lavaM = own(new THREE.ShaderMaterial({ uniforms: lavaU, vertexShader: lavaVert, fragmentShader: lavaFrag, transparent: true, depthWrite: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
  const lakeU = { uT: lavaU.uT, uFront: { value: 1e4 }, uCool: { value: 0 } };
  const lakeM = own(new THREE.ShaderMaterial({ uniforms: lakeU, vertexShader: lavaVert, fragmentShader: lavaFrag, transparent: true, depthWrite: true }));
  const LAKE_Y = 76.5, LAKE_LOW = 72.6;
  const lake = (() => { const g = new THREE.CircleGeometry(14.5, 40, 0, TAU); g.rotateX(-Math.PI / 2); const p = g.attributes.position, S2 = new Float32Array(p.count), U2 = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++) { S2[i] = p.getX(i) * 0.9 + p.getZ(i) * 0.4; U2[i] = Math.min(0.99, Math.hypot(p.getX(i), p.getZ(i)) / 14.5) * 0.6; } g.setAttribute('aS', new THREE.BufferAttribute(S2, 1)); g.setAttribute('aU', new THREE.BufferAttribute(U2, 1));
    const m = new THREE.Mesh(g, lakeM); m.position.set(Vc.x, LAKE_Y, Vc.z); m.userData.nobatch = true; m.userData.dyn = true; m.renderOrder = 1; L.add(m); return m; })();
  st.lakeY = LAKE_Y;
  const lakeLight = new THREE.PointLight(0xff5a1f, 0, 90, 1.5); lakeLight.position.set(Vc.x, LAKE_Y + 14, Vc.z); L.add(lakeLight);

  let rivers = [], riverMesh = null, lavaPts = []; // lavaPts: نقاط الحمم {x,z,s,hw} للفحص (مين داس عليها)
  function traceRiver(x, z, dir, maxLen, hw0, hw1, firstStraight) {
    const pts = []; let s = 0, dx = dir.x, dz = dir.z;
    for (let k = 0; k < 140 && s < maxLen; k++) {
      const h = heightAt(x, z); pts.push({ x, z, s, hw: hw0 + (hw1 - hw0) * (s / maxLen) });
      if (s > firstStraight) { const gx = heightAt(x + 1.5, z) - heightAt(x - 1.5, z), gz = heightAt(x, z + 1.5) - heightAt(x, z - 1.5), gl = Math.hypot(gx, gz);
        if (gl < 0.12 && s > firstStraight + 30) break; if (gl > 1e-4) { dx = dx * 0.55 - gx / gl * 0.45; dz = dz * 0.55 - gz / gl * 0.45; const l = Math.hypot(dx, dz); dx /= l; dz /= l; } }
      if (h < wy + 0.4) break; x += dx * 2.4; z += dz * 2.4; s += 2.4;
    }
    return pts;
  }
  function buildRivers() {
    const u = { x: -40 / Math.hypot(40, 255), z: -255 / Math.hypot(40, 255) }, rot = (a) => ({ x: u.x * Math.cos(a) - u.z * Math.sin(a), z: u.x * Math.sin(a) + u.z * Math.cos(a) });
    rivers = [traceRiver(Vc.x + u.x * 3, Vc.z + u.z * 3, u, 175, 2.6, 6.5, 44)];
    for (const a of [0.95, -0.95]) { const d = rot(a); rivers.push(traceRiver(Vc.x + d.x * 15, Vc.z + d.z * 15, d, 85, 1.5, 3.2, 4)); }
    const pos = [], aS = [], aU = [], idx = []; const COLS = 4;
    for (const pts of rivers) { const base = pos.length / 3;
      for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[Math.min(pts.length - 1, i + 1)], o = pts[Math.max(0, i - 1)], tx = q.x - o.x, tz = q.z - o.z, tl = Math.hypot(tx, tz) || 1, nx = -tz / tl, nz = tx / tl;
        const hw = p.hw * (i > pts.length - 4 ? 0.6 + 0.13 * (pts.length - 1 - i) : 1);
        for (let c = 0; c <= COLS; c++) { const u2 = c / COLS * 2 - 1, x = p.x + nx * hw * u2, z = p.z + nz * hw * u2; pos.push(x, heightAt(x, z) + 0.22, z); aS.push(p.s); aU.push(u2); }
        if (i > 0) for (let c = 0; c < COLS; c++) { const a = base + (i - 1) * (COLS + 1) + c, b = a + 1, d = a + COLS + 1, e = d + 1; idx.push(a, b, d, b, e, d); } /* الوجه لفوق (للسما) */ }
      for (const p of pts) lavaPts.push(p); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(aS, 1)); g.setAttribute('aU', new THREE.Float32BufferAttribute(aU, 1)); g.setIndex(idx); g.computeBoundingSphere();
    riverMesh = new THREE.Mesh(g, lavaM); riverMesh.userData.nobatch = true; riverMesh.renderOrder = 1; L.add(riverMesh);
    st.lavaLen = Math.max(...rivers.map((r) => r[r.length - 1].s));
  }
  const inLava = (x, z) => { for (const p of lavaPts) if (p.s <= st.front) { const dx = x - p.x, dz = z - p.z, r = p.hw + 0.25; if (dx * dx + dz * dz < r * r) return true; } return false; };

  /* ---------- ☄️ مطر النار: صخور مولّعة تطيح (تشوف مكانها قبلها بحلقة حمرا) ---------- */
  const BN = 14, bombs = [], bombI = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.42, 0), own(new THREE.MeshBasicMaterial({ color: 0xff7a2a })), BN);
  const ringI = new THREE.InstancedMesh(new THREE.RingGeometry(0.75, 1, 28).rotateX(-Math.PI / 2), own(new THREE.MeshBasicMaterial({ color: 0xff3b1f, transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide })), BN);
  const SCN = 40; let sci = 0; const scorchI = new THREE.InstancedMesh(new THREE.CircleGeometry(1.4, 12).rotateX(-Math.PI / 2), own(new THREE.MeshBasicMaterial({ color: 0x120c0a, transparent: true, opacity: 0.8, depthWrite: false })), SCN);
  for (const im of [bombI, ringI, scorchI]) { im.frustumCulled = false; im.userData.nobatch = true; im.userData.dyn = true; im.count = 0; L.add(im); }
  scorchI.count = SCN; { const z0 = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < SCN; i++) scorchI.setMatrixAt(i, z0); }
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new V(), _s = new V();
  function launchBomb(tx, tz) { if (bombs.length >= BN || shelterAt(tx, tz)) return; const ty = heightAt(tx, tz), ux = Vc.x - tx, uz = Vc.z - tz, ul = Math.hypot(ux, uz) || 1;
    bombs.push({ tx, tz, ty, sx: tx + ux / ul * 55, sz: tz + uz / ul * 55, sy: ty + 95, t: 0, T: 1.7, warn: 1.3 }); }
  function boom(b) { const g = G(), pl = P(); if (!g || !pl) return; const d = Math.hypot(pl.pos.x - b.tx, pl.pos.z - b.tz);
    g.sparks && g.sparks.emit(new V(b.tx, b.ty + 0.4, b.tz), { color: 0xff8a3a, count: 36, speed: 7, up: 5, life: 0.9, size: 0.32, grav: 9 });
    _m.compose(_p.set(b.tx, b.ty + 0.05, b.tz), _q.identity(), _s.setScalar(0.8 + R() * 0.6)); scorchI.setMatrixAt(sci, _m); sci = (sci + 1) % SCN; scorchI.instanceMatrix.needsUpdate = true;
    if (d < 45) { const v = Math.max(0.05, 1 - d / 45); g.sfx && g.sfx.noise && g.sfx.noise(0.7, 260, 0.8, 0.45 * v, 'lowpass'); g.shake && g.shake(0.08 + v * 0.35); }
    if (d < 2.6 && pl.pos.y < b.ty + 2.2 && !shelterAt(pl.pos.x, pl.pos.z, pl.pos.y)) { if (st.prot >= 1) say('🛡️ الصخرة المولّعة ضربت الدرع… وما صار لك شي!'); else burn('☄️ صخرة نار طاحت عليك! (-❤️)'); }
    const C = L.contestants; if (C) for (const c of C) if (!c.dead && Math.abs(c.x - b.tx) < 1.8 && Math.abs(c.z - b.tz) < 1.8 && !shelterAt(c.x, c.z)) L.contestApi.kill(c, 'صخرة نار من البركان'); }

  /* ---------- 💔 الضرر من الحرارة ---------- */
  function burn(msg) { const pl = P(); if (!pl || pl.hp <= 0) { if (L.contestApi && L.contestApi.pd.on) L.contestApi.killPlayer('احترقت بنار البركان وأنت طايح'); return; }
    const g = pl.g; pl.hp -= 1; g.sfx && g.sfx.hurt && g.sfx.hurt(); g.flashHurt && g.flashHurt(); g.hud && g.hud(); say(msg); if (pl.hp <= 0) g.onDeath && g.onDeath(); }
  const heatFx = document.createElement('div'); heatFx.style.cssText = 'position:fixed;inset:0;z-index:4;pointer-events:none;opacity:0;transition:opacity .6s;background:radial-gradient(ellipse at center,transparent 40%,rgba(234,88,12,.55) 100%)';
  const flash = document.createElement('div'); flash.style.cssText = 'position:fixed;inset:0;z-index:5;pointer-events:none;opacity:0;background:#ffb070;transition:opacity 1.4s';
  document.body.append(heatFx, flash);

  /* ---------- 🗺️ الانهيارات (تنخفي لين الثوران) ---------- */
  const slide = [];
  { // ⛔ الطريق القديم لفوق الجرف: صخور تسدّه بالكامل
    for (let z = M.ramp - 22; z < M.ramp + 22; z += 4) { const h = Math.min(heightAt(-152, z), heightAt(-147, z), heightAt(-152, z + 4), heightAt(-147, z + 4)), hm = Math.max(heightAt(-152, z), heightAt(-147, z + 4));
      slide.push(rock(-152.5, -146.5, h - 1, hm + 4.6 + R() * 1.4, z, z + 4.2, { hidden: true, m: rockM, noise: 0.9 })); }
    for (let i = 0; i < 14; i++) { const x = -146 + R() * 16, z = M.ramp + (R() - 0.5) * 30, s = 0.6 + R() * 1.4, b = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), rockM); b.position.set(x, heightAt(x, z) + s * 0.3, z); b.rotation.set(R() * 3, R() * 3, 0); b.visible = false; b.userData.nobatch = true; b.castShadow = true; L.add(b); slide.push({ m: b }); }
  }
  const rubble = []; // ⬆️ صخور على المنحدر الجديد (شكل) — تنحط بعد ما تتغيّر الأرض
  for (let i = 0; i < 16; i++) { const s = 0.5 + R() * 1.3, b = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), rockM); b.visible = false; b.userData.nobatch = true; b.castShadow = true; L.add(b); rubble.push({ b, s, x: -170 + R() * 46, z: M.ramp2 + (R() - 0.5) * 22 }); }
  let heart = null;
  function changeMap() {
    M.post = 1; L.reshapeGround && L.reshapeGround([[Vc.x - 30, Vc.x + 24, Vc.z - 56, Vc.z + 12], [-186, -108, M.ramp2 - 18, M.ramp2 + 18]]);
    for (const s of slide) { s.m.visible = true; if (s.b) { s.b.active = true; L.camMeshes.push(s.m); } }
    for (const r of rubble) { r.b.position.set(r.x, heightAt(r.x, r.z) + r.s * 0.25, r.z); r.b.rotation.set(R() * 3, R() * 3, 0); r.b.visible = true; }
    const pl = P(); if (pl) { const h = heightAt(pl.pos.x, pl.pos.z); if (pl.pos.y < h) pl.pos.y = h + 0.05; }
    buildRivers();
    L.mapExtra = (g, W) => { g.fillStyle = '#1a1412'; for (const p of lavaPts) { g.beginPath(); g.arc(W(p.x), W(p.z), Math.max(0.9, p.hw / 3), 0, 7); g.fill(); }
      g.fillStyle = '#5b524c'; g.fillRect(W(-153), W(M.ramp - 22), 2.4, 44 / 3); g.fillStyle = '#9a8a78'; g.fillRect(W(-170), W(M.ramp2 - 6), 46 / 3, 4); };
  }
  function spawnHeart() { // 💎 «قلب الجبل» بقاع الفوهة بعد ما تنزل الحمم
    const u = { x: -40 / Math.hypot(40, 255), z: -255 / Math.hypot(40, 255) }, x = Vc.x + u.x * 5, z = Vc.z + u.z * 5, y = Math.max(heightAt(x, z), LAKE_LOW + 0.1);
    const g = new THREE.Group(); g.position.set(x, y, z); g.userData.nobatch = true; L.add(g);
    const cr = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), own(new THREE.MeshStandardMaterial({ color: 0xff4d2e, emissive: 0xff2a00, emissiveIntensity: 1.6, roughness: 0.2, metalness: 0.3 }))); cr.scale.y = 1.5; cr.position.y = 1.1; g.add(cr);
    const gl = glowSprite(0xff5a2a, 4, 0.7); gl.position.y = 1.1; g.add(gl); heart = { g, cr };
    const U = K.usable({ pos: new V(x, y, z), r: 2, label: '💎 خذ «قلب الجبل»', use: () => { U.off = true; g.visible = false; for (const k of ['med', 'water', 'food']) A.give(k); L.discover && L.discover('قلب الجبل', x, z, '💎', 40); say('💎 «قلب الجبل»! حجر حار ينبض… البرج الزجاجي انبهر فيك. (💊🍶🍞)'); } });
    L.mapApi && L.mapApi.hints.push({ x, z, name: 'قلب الجبل', found: false });
  }

  /* ---------- 🧠 المتسابقين: يركضون للمخابئ (بعضهم يتأخر… وما يلحق) ---------- */
  const SMART = { hider: 0.9, protector: 0.85, coward: 0.85, trapper: 0.8, normal: 0.7, traitor: 0.7, hunter: 0.55 };
  function plan() { for (const c of L.contestants || []) { if (c.dead) continue; const smart = R() < (SMART[c.type] || 0.7); c.vDelay = smart ? 2 + R() * 22 : 55 + R() * 60; c.vHeatMax = 18 + R() * 22; c.vHeat = 0;
      let best = null, bd = 1e9; for (const s of shelters) { const d = Math.hypot(c.x - s.mx, c.z - s.mz) + (s.n >= s.cap ? 400 : 0); if (d < bd) { bd = d; best = s; } } best.n = (best.n || 0) + 1; /* كل مخبأ له حد، والزايدين يروحون للي بعده */
      c.vSh = best; c.vStep = 0; c.vSpot = { x: best.spotX ? best.spotX[0] + R() * (best.spotX[1] - best.spotX[0]) : best.x0 + 1 + R() * (best.x1 - best.x0 - 2), z: best.z0 + 0.8 + R() * (best.z1 - best.z0 - 1.6) }; } }
  const stepTo = (c, x, z, sp, dt) => { const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz); const want = Math.atan2(dx, dz); let df = want - c.yaw; while (df > Math.PI) df -= TAU; while (df < -Math.PI) df += TAU; c.yaw += Math.max(-6 * dt, Math.min(6 * dt, df));
    const k = Math.min(d, sp * dt); c.x += dx / (d || 1) * k; c.z += dz / (d || 1) * k; c.v = sp; return d < 0.7; };
  L.volcAI = (c, dt, moveToward) => {
    const ph = st.phase; if (ph === 'calm' || !c.vSh) return false;
    if (ph === 'after' && st.pt > (c.vOut || (c.vOut = 6 + R() * 30))) { // يطلعون بعد ما يهدأ (من الباب)
      if (c.inShelter) { const D = c.vSh.door; if (c.vStep > 0) { if (stepTo(c, D[c.vStep - 1].x, D[c.vStep - 1].z, 2.2, dt)) c.vStep--; return true; } c.inShelter = false; c.hiding = false; c.vSh = null; c.st = 'idle'; c.want = null; }
      return false; }
    if (ph === 'after') { if (c.inShelter) { c.v = 0; return true; } return false; }
    if (st.pt + (ph === 'erupt' ? VOLC.warn : 0) < c.vDelay) return false;
    if (c.st === 'down' || c.stuck > 0) return false;
    c.waving = false; c.offering = 0; const D = c.vSh.door;
    if (c.inShelter) { if (c.vStep < D.length) { if (stepTo(c, D[c.vStep].x, D[c.vStep].z, 2.4, dt)) c.vStep++; } else if (stepTo(c, c.vSpot.x, c.vSpot.z, 1.6, dt)) { c.v = 0; c.hiding = true; } return true; }
    const sp = ph === 'erupt' ? 5 : 4.4, d0 = Math.hypot(c.x - D[0].x, c.z - D[0].z);
    if (d0 > 2.5) { if (d0 > 30) moveToward(c, D[0].x, D[0].z, sp, dt); else stepTo(c, D[0].x, D[0].z, sp, dt); c.st = 'vrun'; return true; }
    c.inShelter = true; c.vStep = 1; c.st = 'vshelter'; return true;
  };

  /* ---------- ⏱️ كل إطار ---------- */
  let quakeT = 4, rumbleT = 0, bombT = 2, uiT = 0, cT = 0, emberT = 0;
  const ashCol = new THREE.Color(0x3d3431), ashHot = new THREE.Color(0x5c2a17), tmpC = new THREE.Color();
  function setPhase(ph) {
    st.phase = ph; st.pt = 0; const g = G();
    if (ph === 'warn') {
      plan(); L.animals && L.animals.scare && L.animals.scare(Vc.x, Vc.z); plume.visible = true; dome.visible = true; ashPts.visible = true;
      for (const s of shelters) L.mapApi && L.mapApi.marks.push({ x: s.mx, z: s.mz, em: '🕳️', name: s.name });
      g && g.shake && g.shake(0.35); g && g.sfx && g.sfx.noise && g.sfx.noise(3, 60, 0.6, 0.4, 'lowpass');
      guide({ id: 'v_volcano', ico: '🌋', title: 'الجبل بدأ يغضب!', short: '🌋 الجبل بيثور! روح لمخبأ 🕳️ بسرعة',
        lines: ['الأرض ترجف والحيوانات تهرب… جبل الرماد بيثور بعد دقيقة ونص.', 'إذا ثار: رماد وحرارة ومطر نار يقتل أي أحد برا — حتى أنت!', '🕳️ روح لمخبأ: الكهف ورا الشلال، أو كهف الصخرة، أو سرداب الأطلال (علّمتها لك على الخريطة 🗺️).', '🛡️ أو البس «درع الرماد» كامل (٤ قطع).'] });
    }
    if (ph === 'erupt') {
      changeMap(); flash.style.transition = 'none'; flash.style.opacity = '0.85'; requestAnimationFrame(() => { flash.style.transition = 'opacity 1.6s'; flash.style.opacity = '0'; });
      if (g) { g.shake && g.shake(1); const s = g.sfx; if (s) { s.S && s.S('sf_low_frequency_explosion_', 1, { rate: 0.42, verb: 0.6 }); s.noise && (s.noise(4, 50, 0.6, 0.6, 'lowpass'), s.noise(1.2, 700, 0.6, 0.25, 'bandpass', 0.15)); } }
      say(st.safe ? '🌋💥 ثار الجبل!! أنت بالمخبأ… خلك داخل لين يهدأ' : st.prot >= 1 ? '🌋💥 ثار الجبل!! درع الرماد يحميك… بس ابعد عن الحمم!' : '🌋💥 ثار الجبل!!! ادخل مخبأ 🕳️ الحين وإلا بتحترق!');
    }
    if (ph === 'after') {
      say('🌋 هدأ الجبل… الحمم بدت تبرد'); for (const b of bombs) b.t = 99;
      if (st.lavaLen) { st.front = st.lavaLen; lavaU.uFront.value = st.front; L.burnTrees && L.burnTrees((x, z) => lavaPts.some((p) => (x - p.x) ** 2 + (z - p.z) ** 2 < (p.hw + 1.6) ** 2)); }
      setTimeout(() => { guide({ id: 'v_after', ico: '🗺️', title: 'الخريطة تغيّرت!', short: '🗺️ الخريطة تغيّرت بعد البركان',
        lines: ['⛔ الطريق القديم لفوق الجرف الغربي انسد بالصخور.', '⬆️ وانفتح منحدر جديد من الانهيار — شمال الشلال.', '🌋 الحمم بردت وصارت صخر أسود، وجدار الفوهة انكسر من الجنوب… يقولون فيها شي يلمع 💎', '🌫️ الرماد غطّى الوادي.'] });
        L.mapApi && L.mapApi.repaint && L.mapApi.repaint(); }, 2500);
    }
  }
  st.force = (ph) => { if (ph === 'warn') st.t = VOLC.warnAt; setPhase(ph); if (ph === 'after' && !riverMesh) changeMap(); };

  L.anim.push((dt, t) => {
    const pl = P(); lavaU.uT.value = t;
    for (const o of glows) { o.pc.rotation.y += dt * 0.8; o.pc.position.y = 1.05 + Math.sin(t * 1.6 + o.ph) * 0.06; o.gl.material.opacity = 0.4 + Math.sin(t * 3 + o.ph) * 0.12; }
    if (heart) { heart.cr.rotation.y += dt; heart.cr.position.y = 1.1 + Math.sin(t * 2) * 0.1; }
    if (!L.started || !pl) return;
    if (L.train) { const sh = shelterAt(pl.pos.x, pl.pos.z, pl.pos.y); st.safe = !!sh; return; } /* 🎓 التدريب: الجبل هادي، بس نعرف إذا أنت بمخبأ */
    st.t += dt; st.pt += dt; const ph = st.phase, g = pl.g;
    if (ph === 'calm' && st.t >= VOLC.warnAt) setPhase('warn');
    else if (ph === 'warn' && st.pt >= VOLC.warn) setPhase('erupt');
    else if (ph === 'erupt' && st.pt >= VOLC.erupt) setPhase('after');
    const sh = shelterAt(pl.pos.x, pl.pos.z, pl.pos.y); st.safe = !!sh;
    if (sh && !sh.found) { sh.found = true; if (st.phase === 'calm') { L.discover && L.discover(sh.name, sh.mx, sh.mz, '🕳️', 8); say('🕳️ «' + sh.name + '»: مخبأ يحميك لو ثار الجبل'); } }
    // 🌋 الشدة (رماد/ظلام) تتغير بنعومة
    const ashT = ph === 'warn' ? 0.15 + 0.3 * (st.pt / VOLC.warn) : ph === 'erupt' ? 1 : ph === 'after' ? Math.max(0.12, 1 - st.pt / 45) : 0;
    st.ash += (ashT - st.ash) * (1 - Math.pow(0.3, dt));
    // 💥 هزّات + هدير
    if (ph === 'warn' || ph === 'erupt') {
      if ((quakeT -= dt) <= 0) { const k = ph === 'erupt' ? 1 : st.pt / VOLC.warn; quakeT = ph === 'erupt' ? 2 + R() * 3 : 11 - k * 6 + R() * 3; g.shake && g.shake(0.12 + k * 0.3); g.sfx && g.sfx.noise && g.sfx.noise(2.2, 55, 0.7, 0.18 + k * 0.25, 'lowpass');
        if (ph === 'warn' && st.pt > 8 && st.pt < 70 && R() < 0.5) say(['🌍 الأرض ترجف…', '🐦 الطيور كلها طارت بعيد عن الجبل!', '🦌 الغزلان تركض… تحس بشي جاي', '🌫️ السما بدت ترمد…'][Math.floor(R() * 4)]); }
    }
    // 🔥 الثوران: مطر نار + حرارة + حمم
    if (ph === 'erupt') {
      st.front = Math.min(st.lavaLen || 0, st.pt * 3.2); lavaU.uFront.value = st.front;
      if ((st.burnT = (st.burnT || 0) - dt) <= 0) { st.burnT = 1; L.burnTrees && L.burnTrees((x, z) => { for (const p of lavaPts) { if (p.s > st.front) continue; const dx = x - p.x, dz = z - p.z, r = p.hw + 1.6; if (dx * dx + dz * dz < r * r) return true; } return false; }); } /* 🔥 الشجر يحترق لما توصله الحمم */
      if ((bombT -= dt) <= 0) { bombT = 0.55 + R() * 0.6; const aim = R() < 0.22, a = R() * TAU, r = aim ? R() * 2 : 7 + R() * 34; launchBomb(pl.pos.x + (aim ? pl.vel.x * 1.5 : 0) + Math.cos(a) * r, pl.pos.z + (aim ? pl.vel.z * 1.5 : 0) + Math.sin(a) * r); }
      if (!st.safe && pl.hp > 0 && st.prot < 1) { const every = 9 / (1 - st.prot); if ((st.hurtT += dt) > every) { st.hurtT = 0; burn(['🔥 الرماد الحار يحرقك! (-❤️) — ادخل مخبأ 🕳️', '🌫️ ما تقدر تتنفس من الرماد! (-❤️)', '🔥 الحرارة ما تنطاق! (-❤️)'][Math.floor(R() * 3)]); } }
      else st.hurtT = Math.max(0, st.hurtT - dt);
      if (L.contestApi && L.contestApi.pd.on && !st.safe && st.prot < 1 && (st.downBurn = (st.downBurn || 0) + dt) > 6) L.contestApi.killPlayer('احترقت بنار البركان وأنت طايح');
      if ((rumbleT -= dt) <= 0) { rumbleT = 2.4; g.sfx && g.sfx.noise && g.sfx.noise(2.6, 45, 0.6, 0.28, 'lowpass'); }
      if (L.volcLight) L.volcLight.intensity = 90 + Math.sin(t * 9) * 25 + (R() < 0.02 ? 300 : 0); // برق بالرماد
      lakeLight.intensity = 60;
    } else if (ph === 'after') {
      st.cool = Math.min(1, st.pt / VOLC.cool); lavaU.uCool.value = st.cool; lakeU.uCool.value = Math.min(1, st.pt / (VOLC.cool * 1.4));
      st.lakeY = LAKE_Y + (LAKE_LOW - LAKE_Y) * ss(0, 25, st.pt); lake.position.y = st.lakeY; lakeLight.intensity = 40 * (1 - st.cool);
      if (L.volcLight) L.volcLight.intensity = 40 * (1 - st.cool * 0.8); L.volcRate = 1 - st.cool * 0.7;
      if (st.cool >= 1 && !heart) { spawnHeart(); L.ashGround && L.ashGround(0.9, lavaPts.map((p) => ({ x: p.x, z: p.z, r: p.hw + 0.8 }))); for (const m of mats.treeMats || []) m.color.setHex(0xc9c4bd); mats.grassM && mats.grassM.color.setHex(0xbab4aa); mats.headI && mats.headI.material.color.setHex(0xd6d0c8); }
    } else if (ph === 'warn') { if (L.volcLight) L.volcLight.intensity = 40 + st.pt * 0.5; L.volcRate = 1 + st.pt / VOLC.warn * 1.5; }
    // 🌋 الحمم: تحرق إذا دست عليها (حتى مع الدرع)، والمتسابقين بعد
    const hot = ph === 'erupt' || (ph === 'after' && st.cool < 0.8);
    if (hot && pl.hp > 0 && pl.pos.y < heightAt(pl.pos.x, pl.pos.z) + 0.8 && inLava(pl.pos.x, pl.pos.z)) { if ((st.lavaT = (st.lavaT || 0) + dt) > (st.prot >= 1 ? 1.4 : 0.45)) { st.lavaT = 0; burn('🌋 داست رجلك بالحمم!! (-❤️) اطلع منها!'); } } else st.lavaT = 0;
    const lakeHot = ph !== 'after' || st.pt < VOLC.cool; const dl = Math.hypot(pl.pos.x - Vc.x, pl.pos.z - Vc.z);
    if (lakeHot && dl < 14 && pl.pos.y < st.lakeY + 0.6) { if ((st.lakeT = (st.lakeT || 0) + dt) > 0.4) { st.lakeT = 0; burn('🌋 بحيرة الحمم!! (-❤️)'); } }
    // المتسابقين: الحرارة برا + الحمم (كل ٠٫٥ ثانية)
    if ((cT -= dt) <= 0 && L.contestants) { const k = 0.5 - cT; cT = 0.5;
      for (const c of L.contestants) { if (c.dead) continue; if (c.inShelter && !shelterAt(c.x, c.z)) { /* ماشي داخل الباب */ }
        if (ph === 'erupt') { const safe = c.inShelter && !!shelterAt(c.x, c.z); if (!safe) { c.vHeat = (c.vHeat || 0) + k * (c.st === 'down' ? 4 : 1); if (c.vHeat > (c.vHeatMax || 25)) L.contestApi.kill(c, 'نار البركان 🌋'); } }
        if (hot && inLava(c.x, c.z)) L.contestApi.kill(c, 'الحمم 🌋'); } }
    // ☄️ الصخور المولّعة
    if (bombs.length) { ringI.count = 0; bombI.count = 0;
      for (let i = bombs.length - 1; i >= 0; i--) { const b = bombs[i]; b.t += dt; const warnK = Math.min(1, b.t / b.warn), ri = ringI.count++;
        _m.compose(_p.set(b.tx, b.ty + 0.08, b.tz), _q.identity(), _s.setScalar(2.4 - warnK * 1.1 + Math.sin(t * 20) * 0.06)); ringI.setMatrixAt(ri, _m);
        if (b.t > b.T - 1.0) { const k = Math.min(1, (b.t - (b.T - 1.0)) / 1.0), x = b.sx + (b.tx - b.sx) * k, z = b.sz + (b.tz - b.sz) * k, y = b.sy + (b.ty - b.sy) * k * k; _m.compose(_p.set(x, y, z), _q.setFromEuler(new THREE.Euler(t * 5, t * 3, 0)), _s.setScalar(1)); bombI.setMatrixAt(bombI.count++, _m);
          if (g.sparks && R() < 0.7) g.sparks.emit(new V(x, y, z), { color: 0xff6a1a, count: 1, speed: 0.6, life: 0.45, size: 0.5, grav: -1 }); }
        if (b.t >= b.T) { bombs.splice(i, 1); if (b.t < 50) boom(b); } }
      ringI.instanceMatrix.needsUpdate = true; bombI.instanceMatrix.needsUpdate = true; } else { ringI.count = 0; bombI.count = 0; }
    // 🛡️ الدرع الكامل: جمر صغير يطلع حولك
    if (st.prot >= 1 && g.sparks && (emberT -= dt) <= 0) { emberT = ph === 'erupt' ? 0.05 : 0.35; g.sparks.emit(new V(pl.pos.x + (R() - 0.5) * 0.7, pl.pos.y + 0.3 + R() * 1.2, pl.pos.z + (R() - 0.5) * 0.7), { color: 0xff8a3a, count: 1, speed: 0.4, up: 1.2, life: 0.8, size: 0.14, grav: -0.6 }); }
    // 🌫️ رماد ينزل حولك + عمود الرماد
    if (st.ash > 0.01) { const cx = pl.pos.x, cy = pl.pos.y, cz = pl.pos.z, fall = 0.9 + st.ash * 0.8, wind = Math.sin(t * 0.2) * 0.6;
      for (let i = 0; i < AN; i++) { const a = ashV[i]; a.y -= fall * a.s * dt; a.x += (wind + Math.sin(t + a.ph) * 0.3) * dt; if (a.y < -4) { a.y = 32; a.x = (R() - 0.5) * 70; a.z = (R() - 0.5) * 70; }
        ashP[i * 3] = cx + a.x; ashP[i * 3 + 1] = cy + a.y; ashP[i * 3 + 2] = cz + a.z; }
      ashPts.geometry.attributes.position.needsUpdate = true; ashPts.material.opacity = Math.min(0.9, st.ash * 1.1); ashPts.material.size = 0.1 + st.ash * 0.1;
      const grow = ph === 'warn' ? 0.25 + 0.5 * st.pt / VOLC.warn : ph === 'erupt' ? 1 : Math.max(0.15, 1 - st.pt / 70);
      for (let i = 0; i < PN; i++) { const p = plV[i]; p.t = (p.t + dt * (0.03 + 0.04 * grow)) % 1; const h = p.t * (90 + 300 * grow), spread = 6 + p.t * p.t * 160 * grow * (0.4 + p.r);
        plP[i * 3] = Vc.x + Math.cos(p.a) * spread * p.r + p.t * 40; plP[i * 3 + 1] = top + h; plP[i * 3 + 2] = Vc.z + Math.sin(p.a) * spread * p.r; }
      plume.geometry.attributes.position.needsUpdate = true; plume.material.opacity = Math.min(0.85, 0.25 + grow * 0.6) * Math.min(1, st.ash * 3); plume.material.size = 30 + grow * 40;
    }
    // 🎨 السما والضباب والإضاءة (بعد الليل والنهار — نضيف فوقها)
    const at = g.atmo; if (at && st.ash > 0.01) { const a = st.ash, sc = at.scene; tmpC.copy(ashCol).lerp(ashHot, ph === 'erupt' ? 0.55 + Math.sin(t * 2) * 0.1 : 0);
      if (sc.fog) { sc.fog.color.lerp(tmpC, Math.min(1, a * 0.85)); sc.fog.density *= 1 + a * 9; /* رماد كثيف: تشوف ٤٠–٦٠م بس */ } if (sc.background && sc.background.isColor) sc.background.lerp(tmpC, a * 0.8);
      at.sun.intensity *= 1 - a * 0.7; at.hemi.intensity *= 1 - a * 0.35; at.renderer.toneMappingExposure *= 1 - a * 0.18;
      dome.position.copy(pl.pos); dome.material.color.copy(sc.fog ? sc.fog.color : tmpC); dome.material.opacity = Math.min(0.95, a * 1.05); dome.visible = true; }
    else dome.visible = false;
    // 🖥️ الشريط
    if ((uiT -= dt) <= 0) { uiT = 0.25;
      if (ph === 'warn') { chip.style.display = ''; chip.textContent = '🌋 الثوران بعد ' + AR(Math.ceil(VOLC.warn - st.pt)) + ' ث' + (st.safe ? ' • ✅ أنت بمخبأ' : ''); chip.style.animation = 'vpulse 1s infinite'; }
      else if (ph === 'erupt') { chip.style.display = ''; chip.textContent = st.safe ? '🌋 ثوران! ✅ أنت بأمان بالمخبأ' : st.prot >= 1 ? '🌋 ثوران! 🛡️ الدرع يحميك' : '🔥 ثوران! ادخل مخبأ 🕳️'; }
      else if (ph === 'after' && st.pt < 40) { chip.style.display = ''; chip.style.animation = ''; chip.textContent = st.cool < 1 ? '🌋 الحمم تبرد… ابعد عنها' : '🌋 هدأ الجبل'; }
      else chip.style.display = 'none';
      heatFx.style.opacity = ph === 'erupt' && !st.safe ? String(st.prot >= 1 ? 0.25 : 0.45 + Math.min(0.5, st.hurtT / 12)) : '0'; }
  });
  (L.onDispose = L.onDispose || []).push(() => { heatFx.remove(); flash.remove(); bar.remove(); });
}
