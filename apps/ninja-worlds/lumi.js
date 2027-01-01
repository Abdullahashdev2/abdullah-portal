// 🌙 «لمعة» — قدرة عالم «غابة الظلال المضيئة» (w21).
// لمعة: روح نور صغيرة تمشي معك. تضغط «لمعة» فتطير قدّامك وتوقف على الأرض وتنوّر دائرة (نصف قطرها R).
// كل «حاجز» داخل الدائرة (فطرة، ورقة قمر، جذر) يرمي ظلّ بعكس جهة لمعة لين حافة النور — والظلّ بهالغابة صلب: تمشي عليه!
// القاعدة: الظلّ يروح بعكس لمعة، ويوقف عند حافة النور. يعني كل ما قرّبت لمعة من الحاجز، طال الظلّ.
// تضغط ثاني فترجع لك والظلال تنطفي (إلا لو أنت واقف على ظلّ: ترفض عشان ما تطيح).
// قبل ما تحطّها تشوف «ظلّ تجريبي» باهت: هذا اللي بيطلع لو حطّيتها الحين.
// التصادم: كل ظلّ = بلاطات صغيرة (صناديق محاذية للمحاور) على خط الظلّ، تكبر مع الظلّ وتمشي معه (لو الحاجز يتحرك، تشيلك معها).
// التحكم: نفس زر قدرة العالم (#rewBtn) · R أو T بالكيبورد · LT أو ↓ بيد التحكم · زر الترجيع بريموت التلفزيون · بيد الجوال.
import * as THREE from 'three';
import { icon } from './icons.js';
import { remote } from './tv.js';
import { glowTex } from './fx.js';

/* الأرقام (متر وثانية من وقت اللعبة) */
export const LUMI = { R: 10, fly: 0.4, grow: 0.5, shrink: 0.3, step: 0.5, maxLen: 16, hoverY: 1.05, follow: 7, tilePool: 150, preview: 0.15, far: 55 };
const V = THREE.Vector3;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const sm = (k) => k * k * (3 - 2 * k);

const CSS = '#lumiHud{position:fixed;z-index:9;left:50%;bottom:calc(14px + env(safe-area-inset-bottom));transform:translateX(-50%);display:flex;align-items:center;gap:8px;padding:6px 12px;border-radius:99px;' +
  'background:rgba(8,20,36,.55);border:1px solid rgba(165,243,252,.4);color:#ecfeff;font:700 12px system-ui,sans-serif;pointer-events:none}' +
  '#lumiHud .ic{width:18px;height:18px;color:#a5f3fc}#lumiHud kbd{font:800 11px system-ui;opacity:.8;border:1px solid rgba(255,255,255,.3);border-radius:5px;padding:0 5px}@media (pointer:coarse){#lumiHud{display:none}}' +
  'body.lumimode #rewBtn{--c:165,243,252}#lumiHud.out span:after,body.lumimode #rewBtn.out small:after{content:" ↩"}' +
  'body.lumimode #rewBtn.ready,#lumiHud.ready{animation:lumiGlow 1.4s ease-in-out infinite alternate}@keyframes lumiGlow{to{box-shadow:0 0 0 4px rgba(165,243,252,.28),0 0 22px rgba(165,243,252,.7)}}' +
  'body.lumimode #rewBtn.nope,#lumiHud.nope{animation:lumiNo .3s}@keyframes lumiNo{25%{translate:-4px 0}75%{translate:4px 0}}';

/* خامة الظلّ المضيء: نيلي غامق بالنص، وحواف فيروزية تلمع، ونجوم صغيرة تمشي */
let SH_TEX = null;
function shadowTex() {
  if (SH_TEX) return SH_TEX;
  const W = 128, Hh = 256, c = document.createElement('canvas'); c.width = W; c.height = Hh; const g = c.getContext('2d');
  const lg = g.createLinearGradient(0, 0, W, 0);
  lg.addColorStop(0, 'rgba(103,232,249,0)'); lg.addColorStop(0.06, 'rgba(103,232,249,.95)'); lg.addColorStop(0.16, 'rgba(49,46,129,.92)');
  lg.addColorStop(0.5, 'rgba(30,27,75,.94)'); lg.addColorStop(0.84, 'rgba(49,46,129,.92)'); lg.addColorStop(0.94, 'rgba(103,232,249,.95)'); lg.addColorStop(1, 'rgba(103,232,249,0)');
  g.fillStyle = lg; g.fillRect(0, 0, W, Hh);
  let s = 77; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 60; i++) { const x = 18 + r() * (W - 36), y = r() * Hh, rr = 0.6 + r() * 1.6; g.fillStyle = `rgba(${r() < 0.5 ? '165,243,252' : '233,213,255'},${0.5 + r() * 0.5})`; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping;
  return (SH_TEX = t);
}

export function makeLumi(L, { casters = [], R = LUMI.R } = {}) {
  const M = { placed: false, going: false, flyK: 1, pos: new V(), from: new V(), to: new V(), gy: 0, uses: 0, R, Rmul: 1, dim: 0, lock: false, casters, onPlace: null, onRecall: null, onRefuse: null, ready: false, strips: new Map(), onShadow: false };
  const P = () => L.player, snd = () => L.snd;
  const own = (m) => { m.userData.own = true; return m; };

  /* ---------- الواجهة ---------- */
  if (!document.getElementById('lumiCss')) { const st = document.createElement('style'); st.id = 'lumiCss'; st.textContent = CSS; document.head.appendChild(st); }
  const hud = document.createElement('div'); hud.id = 'lumiHud'; hud.innerHTML = icon('lumi') + '<span>لمعة</span><kbd>R</kbd>'; document.body.appendChild(hud);
  const btn = document.getElementById('rewBtn');
  const aria0 = btn && btn.getAttribute('aria-label');
  if (btn) { btn.innerHTML = icon('lumi') + '<small>لمعة</small>'; btn.setAttribute('aria-label', 'لمعة'); }
  document.body.classList.add('rewmode', 'lumimode');
  const nope = () => { for (const e of [btn, hud]) if (e) { e.classList.remove('nope'); void e.offsetWidth; e.classList.add('nope'); } };

  /* ---------- الإدخال (ضغطة وحدة = حطّ أو نداء) ---------- */
  let queued = false, padWas = false, remWas = false;
  const isKey = (e) => e.code === 'KeyR' || e.code === 'KeyT' || e.code === 'MediaRewind' || e.key === 'MediaRewind' || e.keyCode === 412 || e.keyCode === 403;
  const typing = (e) => { const t = e.target; return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable); };
  const kd = (e) => { if (!L.parked && isKey(e) && !typing(e)) { if (!e.repeat) queued = true; if (e.keyCode === 412 || e.keyCode === 403) e.preventDefault(); } };
  const pd = (e) => { if (L.parked || L.calm) return; queued = true; e.preventDefault(); };
  addEventListener('keydown', kd);
  if (btn) btn.addEventListener('pointerdown', pd);
  const poll = () => {
    if (L.calm) return;
    const gp = navigator.getGamepads ? [...navigator.getGamepads()].find(Boolean) : null;
    const B = (i) => !!(gp && gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.4));
    const pad = B(6); if (pad && !padWas) queued = true; padWas = pad;
    const r = !!(remote.on && remote.rewH); if (r && !remWas) queued = true; remWas = r;
  };

  /* ---------- لمعة نفسها: كرة نور + هالة + جناحين صغار ---------- */
  const orb = new THREE.Group(); orb.userData.dyn = true; orb.userData.nobatch = true; orb.userData.noMirror = true;
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), own(new THREE.MeshBasicMaterial({ color: 0xf0fdff })));
  const halo = new THREE.Sprite(own(new THREE.SpriteMaterial({ map: glowTex(), color: 0xa5f3fc, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
  halo.scale.setScalar(1.6);
  const wingM = own(new THREE.MeshBasicMaterial({ color: 0xcffafe, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
  const wingG = new THREE.CircleGeometry(0.17, 12).scale(1, 0.55, 1);
  const wings = [-1, 1].map((j) => { const w = new THREE.Mesh(wingG, wingM); w.position.set(j * 0.17, 0.04, -0.02); orb.add(w); return w; });
  orb.add(core, halo); L.add(orb);
  const light = new THREE.PointLight(0xbff6ff, 4, 7, 1.6); light.castShadow = false; orb.add(light); L.lights = (L.lights || 0) + 1;

  /* دائرة النور على الأرض */
  const ringM = own(new THREE.MeshBasicMaterial({ color: 0xa5f3fc, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.965, 1, 96).rotateX(-Math.PI / 2), ringM);
  const discM = own(new THREE.MeshBasicMaterial({ map: glowTex(), color: 0x67e8f9, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  const disc = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), discM);
  for (const o of [ring, disc]) { o.userData.dyn = true; o.userData.nobatch = true; o.renderOrder = 3; o.frustumCulled = false; L.add(o); }

  /* ---------- البلاطات (تصادم الظلّ) ---------- */
  const tiles = [];
  for (let i = 0; i < LUMI.tilePool; i++) {
    const b = { min: new V(0, -999, 0), max: new V(0, -998, 0), run: false, ledge: false, beam: false, active: false, mesh: null, base: new V(), center: new V(0, -998.5, 0), delta: new V(), meshBase: null, crumble: null, move: null, kind: 'shadow', sink: null, tgt: new V(0, -998.5, 0), hs: 0.5, free: true };
    b.path = () => b.tgt;
    tiles.push(b); L.boxes.push(b); L.dyn.push(b);
  }
  const takeTile = () => { const b = tiles.find((t) => t.free); if (b) b.free = false; return b; };
  const freeTile = (b) => { b.free = true; b.active = false; b.tgt.set(0, -998.5, 0); };
  /* نضبط حجم البلاطة حول مركزها الحالي (المركز نفسه يتحرّك بالفيزياء من tgt، عشان البطل ينشال معها) */
  const sizeTile = (b, gy) => { b.min.set(b.center.x - b.hs, gy - 0.3, b.center.z - b.hs); b.max.set(b.center.x + b.hs, gy, b.center.z + b.hs); };

  /* ---------- رسم الظلّ: شكل شبه منحرف (يتّسع مع البعد) ---------- */
  const shM = own(new THREE.MeshBasicMaterial({ map: shadowTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, side: THREE.DoubleSide }));
  const pvM = own(shM.clone()); pvM.opacity = 0.28; pvM.userData.own = true;
  const makeStripMesh = (m) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), 2));
    g.setIndex([0, 2, 1, 1, 2, 3]);
    const o = new THREE.Mesh(g, m); o.userData.dyn = true; o.userData.nobatch = true; o.frustumCulled = false; o.renderOrder = 2; o.visible = false; L.add(o); return o;
  };
  const setStrip = (o, sh, len) => {
    const a = o.geometry.attributes.position.array, s1 = sh.s0 + len, w0 = sh.w0 / 2, w1 = (sh.w0 + (sh.w1 - sh.w0) * (len / Math.max(0.01, sh.s1 - sh.s0))) / 2;
    const px = -sh.uz, pz = sh.ux, y = sh.gy + 0.035;
    const ax = sh.lx + sh.ux * sh.s0, az = sh.lz + sh.uz * sh.s0, bx = sh.lx + sh.ux * s1, bz = sh.lz + sh.uz * s1;
    a.set([ax - px * w0, y, az - pz * w0, ax + px * w0, y, az + pz * w0, bx - px * w1, y, bz - pz * w1, bx + px * w1, y, bz + pz * w1]);
    o.geometry.attributes.position.needsUpdate = true;
    const uv = o.geometry.attributes.uv.array; uv[5] = uv[7] = len / 4; o.geometry.attributes.uv.needsUpdate = true;
    o.geometry.computeBoundingSphere(); o.visible = len > 0.05;
  };
  const effR = () => M.R * M.Rmul * (1 - 0.55 * clamp(M.dim, 0, 1));
  /* ظلّ حاجز واحد من نور عند (lx, lz) على الأرض gy */
  const shadowOf = (c, lx, lz, gy, Re) => {
    if (c.off || Math.abs(c.y - gy) > 0.7) return null;
    const dx = c.p.x - lx, dz = c.p.z - lz, D = Math.hypot(dx, dz);
    if (D < 0.35 || D > Re - 0.8) return null;
    const ux = dx / D, uz = dz / D, s0 = D + c.r * 0.5, s1 = Math.min(Re, D + LUMI.maxLen);
    if (s1 - s0 < 0.8) return null;
    return { ux, uz, s0, s1, D, lx, lz, gy: c.y, w0: c.w, w1: Math.min(c.w * 1.8, (c.w * s1) / D) };
  };

  /* ---------- الظلال الحقيقية (لما لمعة موقفة) ---------- */
  const buildTiles = (st) => {
    const sh = st.sh; for (const b of st.tiles) freeTile(b); st.tiles = [];
    for (let s = sh.s0 + 0.25; s <= sh.s1 - 0.1; s += LUMI.step) {
      const b = takeTile(); if (!b) break;
      const w = sh.w0 + (sh.w1 - sh.w0) * ((s - sh.s0) / Math.max(0.01, sh.s1 - sh.s0));
      b.hs = clamp(w * 0.36, 0.45, 1.3); b.s = s;
      b.tgt.set(sh.lx + sh.ux * s, sh.gy - 0.15, sh.lz + sh.uz * s); b.center.copy(b.tgt); sizeTile(b, sh.gy); b.active = false;
      st.tiles.push(b);
    }
  };
  const moveTiles = (st) => { const sh = st.sh; for (const b of st.tiles) b.tgt.set(sh.lx + sh.ux * b.s, sh.gy - 0.15, sh.lz + sh.uz * b.s); };
  const refresh = (force) => {
    const Re = effR();
    for (const c of casters) {
      let st = M.strips.get(c);
      const sh = M.placed && !M.going && M.flyK >= 1 ? shadowOf(c, M.pos.x, M.pos.z, M.gy, Re) : null;
      if (!sh) { if (st) st.dead = true; continue; }
      if (!st) { st = { c, k: 0, tiles: [], mesh: makeStripMesh(shM), sh, dead: false }; M.strips.set(c, st); buildTiles(st); continue; }
      st.dead = false;
      const moved = Math.abs(sh.s1 - st.sh.s1) > 0.2 || Math.abs(sh.ux - st.sh.ux) > 0.002 || Math.abs(sh.uz - st.sh.uz) > 0.002 || Math.abs(sh.s0 - st.sh.s0) > 0.05;
      if (!moved && !force) continue;
      /* لو تغيّر الطول كثير نعيد البلاطات، ولو بس تحرّك الاتجاه (حاجز يتحرك) نحرّكها (وتشيل البطل معها) */
      const relen = Math.abs(sh.s1 - st.sh.s1) > 0.2 || Math.abs(sh.s0 - st.sh.s0) > 0.3;
      st.sh = sh; if (relen || force) buildTiles(st); else moveTiles(st);
    }
  };

  /* ---------- الظلّ التجريبي (قبل ما تحطّها) ---------- */
  const PV = []; for (let i = 0; i < 4; i++) PV.push(makeStripMesh(pvM));
  let pvT = 0;
  const groundAt = (x, z, yTop, yLow) => {
    let best = null;
    for (const b of L.nearR(x, z, 1)) { if (!b.active || b.kind === 'shadow' || b.hiddenRoof) continue; if (x > b.min.x - 0.05 && x < b.max.x + 0.05 && z > b.min.z - 0.05 && z < b.max.z + 0.05 && b.max.y <= yTop && b.max.y >= yLow && (!best || b.max.y > best.max.y)) best = b; }
    return best;
  };
  /* وين بتوقف لمعة لو ضغطت الحين؟ قدّامك متر، وإلا مكانك */
  M.plan = () => {
    const p = P(); if (!p) return { err: 'off' };
    const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw);
    for (const d of [1.1, 0.6, 0]) {
      const x = p.pos.x + fx * d, z = p.pos.z + fz * d, g = groundAt(x, z, p.pos.y + 0.5, p.pos.y - 2.2);
      if (g) return { x, z, gy: g.max.y };
    }
    return { err: p.ground && p.ground.kind === 'shadow' ? 'shadowGround' : 'air' };
  };
  const preview = () => {
    let n = 0; const p = P();
    if (p && !M.placed && !M.going && !L.cine) {
      const pl = M.plan();
      if (!pl.err) for (const c of casters) { if (n >= PV.length) break; const sh = shadowOf(c, pl.x, pl.z, pl.gy, effR()); if (sh) { setStrip(PV[n], sh, sh.s1 - sh.s0); n++; } }
    }
    for (let i = n; i < PV.length; i++) PV[i].visible = false;
    M.ready = n > 0;
  };

  /* ---------- حطّ / نداء ---------- */
  const say = (err) => {
    const msg = { air: 'لمعة تحتاج أرض تحتك — انزل وبعدين حطّها', shadowGround: 'لمعة ما توقف على ظلّ — حطّها على أرض حقيقية', onShadow: 'أنت واقف على ظلّ! انزل للأرض أول وبعدين نادِ لمعة' }[err];
    nope(); const s = snd(); if (s && s.ctx) s.tone(300, 240, 0.14, 'triangle', 0.04); if (M.onRefuse) M.onRefuse(err, msg);
  };
  const place = () => {
    const pl = M.plan(); if (pl.err) { say(pl.err); return; }
    M.placed = true; M.going = false; M.flyK = 0; M.from.copy(orb.position); M.to.set(pl.x, pl.gy + LUMI.hoverY, pl.z); M.gy = pl.gy; M.pos.set(pl.x, pl.gy, pl.z); M.uses++; /* M.pos فوراً: وإلا فحص «بعيد عنها» يناديها بنفس اللحظة */
    for (const o of PV) o.visible = false;
    const s = snd(); if (s && s.ctx) { s.tone(660, 990, 0.35, 'sine', 0.05); s.tone(990, 1320, 0.4, 'sine', 0.025, 0.12); }
  };
  const recall = (quiet) => {
    if (!M.placed) return;
    if (!quiet && M.onShadow) { say('onShadow'); return; }
    M.placed = false; M.going = true; M.flyK = 0; M.from.copy(orb.position);
    for (const st of M.strips.values()) st.dead = true;
    if (!quiet) { const s = snd(); if (s && s.ctx) s.tone(1100, 700, 0.3, 'sine', 0.04); if (M.onRecall) M.onRecall(); }
  };
  M.recall = recall;
  M.snapHome = () => { M.placed = false; M.going = false; M.flyK = 1; for (const st of M.strips.values()) { st.k = 0; st.dead = true; } };

  /* ---------- كل فريم ---------- */
  const last = new V(), hv = new V();
  let refT = 0, wasPlacedK = 0;
  M.update = (dt) => {
    const p = P(); if (!p) return;
    poll();
    /* رجوع لنقطة حفظ أو موت = ترجع لك فوراً */
    if (last.distanceToSquared(p.pos) > 64 || p.hp <= 0) { M.snapHome(); orb.position.set(p.pos.x, p.pos.y + 2, p.pos.z); }
    last.copy(p.pos);
    /* واقف على ظلّ فوق فراغ؟ (ظلّ فوق أرض حقيقية ما يحسب) */
    M.onShadow = !!(p.ground && p.ground.kind === 'shadow' && p.onGround && !groundAt(p.pos.x, p.pos.z, p.pos.y + 0.06, p.pos.y - 0.12));
    if (queued) { queued = false; if (!M.lock && !L.cine && p.hp > 0 && !p.driving) { if (M.placed) recall(false); else if (!M.going) place(); } }
    if (M.placed && Math.hypot(p.pos.x - M.pos.x, p.pos.z - M.pos.z) > LUMI.far) recall(true);
    /* الطيران */
    const bob = Math.sin(L.t * 3.1) * 0.08;
    hv.set(p.pos.x + Math.cos(p.yaw) * 0.55, p.pos.y + 2.05 + bob, p.pos.z - Math.sin(p.yaw) * 0.55);
    if (p.restK > 0) { const k = sm(p.restK), sd = 0.55 + 0.75 * k; hv.set(p.pos.x + Math.cos(p.yaw) * sd + Math.sin(p.yaw) * 0.7 * k, p.pos.y + 2.05 - 1.35 * k + bob, p.pos.z - Math.sin(p.yaw) * sd + Math.cos(p.yaw) * 0.7 * k); } /* 🌿 جالس أو منسدح: تنزل جنبك وما تغطّي السما */
    if (M.placed) {
      if (M.flyK < 1) { M.flyK = Math.min(1, M.flyK + dt / LUMI.fly); const e = sm(M.flyK); orb.position.lerpVectors(M.from, M.to, e); orb.position.y += Math.sin(M.flyK * Math.PI) * 0.8; if (M.flyK >= 1) { refresh(true); if (M.onPlace) M.onPlace(M.to); const s = snd(); if (s && s.ctx) s.noise(0.6, 3200, 0.6, 0.02, 'bandpass', 0, 6000); } }
      else orb.position.set(M.to.x, M.to.y + bob, M.to.z);
      M.pos.set(M.to.x, M.gy, M.to.z);
    } else if (M.going) {
      M.flyK = Math.min(1, M.flyK + dt / LUMI.fly); const e = sm(M.flyK); orb.position.lerpVectors(M.from, hv, e); orb.position.y += Math.sin(M.flyK * Math.PI) * 0.6;
      if (M.flyK >= 1) M.going = false;
    } else orb.position.lerp(hv, 1 - Math.exp(-dt * LUMI.follow));
    /* الظلال: تكبر وتصغر */
    if ((refT -= dt) <= 0) { refT = 0.05; if (M.placed && M.flyK >= 1) refresh(false); }
    for (const [c, st] of M.strips) {
      if (st.dead) st.k = Math.max(0, st.k - dt / LUMI.shrink); else st.k = Math.min(1, st.k + dt / LUMI.grow);
      const len = (st.sh.s1 - st.sh.s0) * sm(st.k);
      setStrip(st.mesh, st.sh, len);
      for (const b of st.tiles) { b.active = b.s - st.sh.s0 <= len + 0.2 && st.k > 0.02; sizeTile(b, st.sh.gy); }
      if (st.dead && st.k <= 0) { for (const b of st.tiles) freeTile(b); st.mesh.removeFromParent(); st.mesh.geometry.dispose(); M.strips.delete(c); }
    }
    /* الدائرة والنور */
    const want = M.placed && M.flyK >= 1 ? 1 : 0; wasPlacedK += (want - wasPlacedK) * (1 - Math.exp(-dt * 8));
    const Re = effR();
    ring.position.set(M.pos.x, M.gy + 0.05, M.pos.z); ring.scale.setScalar(Re); ringM.opacity = 0.55 * wasPlacedK * (0.85 + 0.15 * Math.sin(L.t * 3));
    disc.position.set(M.pos.x, M.gy + 0.04, M.pos.z); disc.scale.setScalar(Re * 1.05); discM.opacity = 0.16 * wasPlacedK;
    ring.visible = disc.visible = wasPlacedK > 0.01;
    light.intensity = 4 + 14 * wasPlacedK * (1 - 0.5 * M.dim); light.distance = 7 + (Re * 1.6 - 7) * wasPlacedK;
    const fl = M.dim > 0.05 ? 0.75 + 0.25 * Math.sin(L.t * 23) : 1;
    halo.scale.setScalar((1.5 + 0.5 * wasPlacedK) * fl); core.scale.setScalar(fl);
    wings.forEach((w, j) => { w.rotation.y = (j ? -1 : 1) * (0.5 + Math.sin(L.t * 18) * 0.45); });
    orb.lookAt(p.pos.x, orb.position.y, p.pos.z);
    shM.map.offset.y = (shM.map.offset.y + dt * 0.08) % 1;
    if ((pvT -= dt) <= 0) { pvT = LUMI.preview; preview(); }
    /* الزر: «جاهز» لما فيه ظلّ تجريبي، و«↩» لما هي موقفة (تقدر تناديها) */
    const rd = M.ready || (M.placed && !M.onShadow);
    for (const e of [btn, hud]) if (e) { e.classList.toggle('ready', rd); e.classList.toggle('out', M.placed); }
  };

  M.dispose = () => {
    removeEventListener('keydown', kd);
    if (btn) { btn.removeEventListener('pointerdown', pd); btn.classList.remove('down', 'ready', 'nope', 'out'); if (aria0) btn.setAttribute('aria-label', aria0); }
    hud.remove(); document.body.classList.remove('rewmode', 'lumimode');
  };
  (L.onDispose = L.onDispose || []).push(M.dispose);
  orb.position.set(0, -50, 0);
  return M;
}
