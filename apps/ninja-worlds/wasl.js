// 🔗 «اوصل» — قدرة عالم «قلب المدار» (w22)، آخر قدرة يتعلّمها «حامل الوصل».
// على القطع الطايرة فيه «مراسي نور» (دوائر مضيئة على الأرض وفوقها بلّورة). توقف عند مرساة وتضغط «اوصل»:
// يطلع خيط نور منها لأقرب مرساة قدّامك، والخيط يصير جسر تمشي عليه.
// الخيوط تنقطع بـ«موجات البعد» — بس قبل أي قطع، الخيط يرجف بنفسجي ١٫٢ ثانية على الأقل (تنبيه)، وتقدر تنزل منه.
// قبل ما تضغط تشوف «خيط تجريبي» باهت للمرساة اللي بتنوصل.
// التصادم: كل خيط = بلاطات صغيرة على خطّه (مثل ظلال «لمعة»)، تمشي مع المرساة لو قطعتها تتحرك.
// التحكم: نفس زر قدرة العالم (#rewBtn) · R أو T بالكيبورد · LT أو ↓ بيد التحكم · زر الترجيع بريموت التلفزيون · بيد الجوال.
import * as THREE from 'three';
import { icon } from './icons.js';
import { remote } from './tv.js';
import { glowTex } from './fx.js';

/* الأرقام (متر وثانية من وقت اللعبة) */
export const WASL = { reach: 2.4, maxLen: 26, shoot: 0.35, fade: 0.45, grace: 0.2, step: 0.5, hs: 0.62, width: 1.25, pool: 240, maxThreads: 4, minWarn: 1.2, preview: 0.12 };
const V = THREE.Vector3;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

const CSS = '#waslHud{position:fixed;z-index:9;left:50%;bottom:calc(14px + env(safe-area-inset-bottom));transform:translateX(-50%);display:flex;align-items:center;gap:8px;padding:6px 12px;border-radius:99px;' +
  'background:rgba(24,16,6,.55);border:1px solid rgba(253,230,138,.45);color:#fffbeb;font:700 12px system-ui,sans-serif;pointer-events:none}' +
  '#waslHud .ic{width:18px;height:18px;color:#fde68a}#waslHud kbd{font:800 11px system-ui;opacity:.8;border:1px solid rgba(255,255,255,.3);border-radius:5px;padding:0 5px}@media (pointer:coarse){#waslHud{display:none}}' +
  'body.waslmode #rewBtn{--c:253,230,138}' +
  'body.waslmode #rewBtn.ready,#waslHud.ready{animation:waslGlow 1.2s ease-in-out infinite alternate}@keyframes waslGlow{to{box-shadow:0 0 0 4px rgba(253,230,138,.3),0 0 22px rgba(253,230,138,.75)}}' +
  'body.waslmode #rewBtn.nope,#waslHud.nope{animation:waslNo .3s}@keyframes waslNo{25%{translate:-4px 0}75%{translate:4px 0}}';

/* خامة الخيط: قلب أبيض ذهبي، وتوهّج ذهبي على الجنبين، ولمعات صغيرة تمشي */
let TH_TEX = null;
function threadTex() {
  if (TH_TEX) return TH_TEX;
  const W = 64, Hh = 256, c = document.createElement('canvas'); c.width = W; c.height = Hh; const g = c.getContext('2d');
  const lg = g.createLinearGradient(0, 0, W, 0);
  lg.addColorStop(0, 'rgba(253,230,138,0)'); lg.addColorStop(0.18, 'rgba(251,191,36,.55)'); lg.addColorStop(0.36, 'rgba(254,243,199,.95)');
  lg.addColorStop(0.5, 'rgba(255,255,255,1)'); lg.addColorStop(0.64, 'rgba(254,243,199,.95)'); lg.addColorStop(0.82, 'rgba(251,191,36,.55)'); lg.addColorStop(1, 'rgba(253,230,138,0)');
  g.fillStyle = lg; g.fillRect(0, 0, W, Hh);
  let s = 31; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 40; i++) { const x = 10 + r() * (W - 20), y = r() * Hh, rr = 0.7 + r() * 1.5; g.fillStyle = `rgba(255,255,255,${0.5 + r() * 0.5})`; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping;
  return (TH_TEX = t);
}
/* دائرة المرساة: حلقتين و٦ نقاط */
let RUNE = null;
function runeTex() {
  if (RUNE) return RUNE;
  const S = 128, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), C = S / 2;
  const rg = g.createRadialGradient(C, C, 4, C, C, C); rg.addColorStop(0, 'rgba(255,248,220,.55)'); rg.addColorStop(0.6, 'rgba(253,230,138,.18)'); rg.addColorStop(1, 'rgba(253,230,138,0)');
  g.fillStyle = rg; g.fillRect(0, 0, S, S);
  g.strokeStyle = 'rgba(255,244,214,.95)'; g.lineWidth = 4; g.beginPath(); g.arc(C, C, C * 0.82, 0, 7); g.stroke();
  g.lineWidth = 2; g.beginPath(); g.arc(C, C, C * 0.6, 0, 7); g.stroke();
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; g.fillStyle = '#fff7d6'; g.beginPath(); g.arc(C + Math.cos(a) * C * 0.71, C + Math.sin(a) * C * 0.71, 4, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (RUNE = t);
}

export function makeWasl(L, { anchors = [] } = {}) {
  const W = { uses: 0, links: [], near: null, target: null, lock: false, ready: false, onThread: false, anchors, onLink: null, onRefuse: null, onCut: null };
  const P = () => L.player, snd = () => L.snd;
  const own = (m) => { m.userData.own = true; return m; };
  /* المراسي: الشركاء بالاتجاهين، والمراسي اللي على قطعة تتحرك تمشي معها */
  const byId = new Map(anchors.map((a) => [a.id, a]));
  for (const a of anchors) { a.to = a.to || []; a.p = a.p.clone(); if (a.box) a.rel = a.p.clone().sub(a.box.center); }
  for (const a of anchors) for (const id of a.to) { const b = byId.get(id); if (b && !b.to.includes(a.id)) b.to.push(a.id); }
  const syncAnchors = () => { for (const a of anchors) if (a.box) { a.p.copy(a.box.center).add(a.rel); a.p.y = a.box.max.y; } };

  /* ---------- الواجهة ---------- */
  if (!document.getElementById('waslCss')) { const st = document.createElement('style'); st.id = 'waslCss'; st.textContent = CSS; document.head.appendChild(st); }
  const hud = document.createElement('div'); hud.id = 'waslHud'; hud.innerHTML = icon('wasl') + '<span>اوصل</span><kbd>R</kbd>'; document.body.appendChild(hud);
  const btn = document.getElementById('rewBtn');
  const aria0 = btn && btn.getAttribute('aria-label');
  if (btn) { btn.innerHTML = icon('wasl') + '<small>اوصل</small>'; btn.setAttribute('aria-label', 'اوصل'); }
  document.body.classList.add('rewmode', 'waslmode');
  const nope = () => { for (const e of [btn, hud]) if (e) { e.classList.remove('nope'); void e.offsetWidth; e.classList.add('nope'); } };

  /* ---------- الإدخال: ضغطة وحدة = خيط ---------- */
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

  /* ---------- رسم المراسي (رسمتين لكلها) ---------- */
  const N = Math.max(1, anchors.length);
  const discM = own(new THREE.MeshBasicMaterial({ map: runeTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
  const discs = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.6, 2.6).rotateX(-Math.PI / 2), discM, N);
  const gemM = own(new THREE.MeshStandardMaterial({ color: 0xfff7d6, emissive: 0xfbbf24, emissiveIntensity: 1.1, roughness: 0.25, metalness: 0.2, flatShading: true }));
  const gems = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.24, 0), gemM, N);
  for (const m of [discs, gems]) { m.userData.dyn = true; m.userData.nobatch = true; m.frustumCulled = false; m.renderOrder = 2; L.add(m); }
  const cA = new THREE.Color(0xb7953f), cNear = new THREE.Color(0xffffff), cTgt = new THREE.Color(0xfde68a), cTmp = new THREE.Color();
  anchors.forEach((a, i) => { discs.setColorAt(i, cA); });

  /* ---------- البلاطات (تصادم الخيوط) ---------- */
  const tiles = [];
  for (let i = 0; i < WASL.pool; i++) {
    const b = { min: new V(0, -999, 0), max: new V(0, -998, 0), run: false, ledge: false, beam: false, active: false, mesh: null, base: new V(), center: new V(0, -998.5, 0), delta: new V(), meshBase: null, crumble: null, move: null, kind: 'thread', sink: null, tgt: new V(0, -998.5, 0), free: true, fresh: false, s: 0, ty: 0 };
    b.path = () => b.tgt;
    tiles.push(b); L.boxes.push(b); L.dyn.push(b);
  }
  const takeTile = () => { const b = tiles.find((t) => t.free); if (b) { b.free = false; b.fresh = true; } return b; };
  const freeTile = (b) => { b.free = true; b.active = false; b.tgt.set(0, -998.5, 0); };
  const sizeTile = (b) => { b.min.set(b.center.x - WASL.hs, b.ty - 0.3, b.center.z - WASL.hs); b.max.set(b.center.x + WASL.hs, b.ty, b.center.z + WASL.hs); };

  /* ---------- رسم الخيط: شريط ممدود بين مرساتين ---------- */
  const thM = own(new THREE.MeshBasicMaterial({ map: threadTex(), transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }));
  const pvM = own(thM.clone()); pvM.opacity = 0.26;
  const makeRibbon = (m) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), 2));
    g.setIndex([0, 2, 1, 1, 2, 3]);
    const o = new THREE.Mesh(g, m); o.userData.dyn = true; o.userData.nobatch = true; o.frustumCulled = false; o.renderOrder = 3; o.visible = false; L.add(o); return o;
  };
  const setRibbon = (o, A, B, k) => {
    const dx = B.x - A.x, dz = B.z - A.z, Lh = Math.max(0.01, Math.hypot(dx, dz)), ux = dx / Lh, uz = dz / Lh, px = -uz * WASL.width / 2, pz = ux * WASL.width / 2;
    const s0 = -0.6, s1 = -0.6 + (Lh + 1.2) * k, y0 = A.y + 0.04, y1 = A.y + (B.y - A.y) * clamp(s1 / Lh, 0, 1) + 0.04;
    const ax = A.x + ux * s0, az = A.z + uz * s0, bx = A.x + ux * s1, bz = A.z + uz * s1;
    o.geometry.attributes.position.array.set([ax - px, y0, az - pz, ax + px, y0, az + pz, bx - px, y1, bz - pz, bx + px, y1, bz + pz]);
    o.geometry.attributes.position.needsUpdate = true;
    const uv = o.geometry.attributes.uv.array; uv[5] = uv[7] = (s1 - s0) / 3; o.geometry.attributes.uv.needsUpdate = true;
    o.geometry.computeBoundingSphere(); o.visible = k > 0.01;
  };
  const head = new THREE.Sprite(own(new THREE.SpriteMaterial({ map: glowTex(), color: 0xfde68a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
  head.scale.setScalar(1.6); head.visible = false; head.userData.dyn = true; head.userData.nobatch = true; L.add(head);
  const pv = makeRibbon(pvM);

  /* ---------- الخيوط ---------- */
  const tileThread = (th) => {
    const A = th.a.p, B = th.b.p, dx = B.x - A.x, dz = B.z - A.z, Lh = Math.max(0.01, Math.hypot(dx, dz)), ux = dx / Lh, uz = dz / Lh;
    const need = Math.max(2, Math.ceil((Lh + 1.2) / WASL.step) + 1);
    while (th.tiles.length < need) { const b = takeTile(); if (!b) break; th.tiles.push(b); }
    while (th.tiles.length > need) freeTile(th.tiles.pop());
    const n = th.tiles.length, reach = -0.6 + (Lh + 1.2) * th.k, solid = !th.dead || th.deadT < WASL.grace;
    th.len = Lh;
    for (let i = 0; i < n; i++) {
      const b = th.tiles[i], s = -0.6 + (Lh + 1.2) * (i / (n - 1)), y = A.y + (B.y - A.y) * clamp(s / Lh, 0, 1);
      b.s = s; b.ty = y; b.tgt.set(A.x + ux * s, y - 0.15, A.z + uz * s);
      if (b.fresh) { b.fresh = false; b.center.copy(b.tgt); }
      sizeTile(b); b.active = solid && s <= reach + 0.3;
    }
  };
  const live = () => W.links.filter((t) => !t.dead);
  const linked = (a, b) => live().some((t) => (t.a === a && t.b === b) || (t.a === b && t.b === a));
  const onIt = (th) => { const p = P(); return !!(p && p.ground && th.tiles.includes(p.ground)); };
  const link = (a, b, { fixed = false, quiet = false } = {}) => {
    const th = { a, b, k: 0, dead: false, deadT: 0, warn: 0, warnMax: 0, tiles: [], mat: own(thM.clone()), mesh: null, fixed, born: L.t, len: 0 };
    th.mesh = makeRibbon(th.mat); W.links.push(th);
    if (!fixed) {
      W.uses++;
      const free = live().filter((t) => !t.fixed);
      if (free.length > WASL.maxThreads) { const old = free.find((t) => !onIt(t) && !t.warn) || free[0]; if (!old.warn) warn(old, WASL.minWarn); }
    }
    if (!quiet) { const s = snd(); if (s && s.ctx) { s.tone(523, 784, 0.3, 'sine', 0.05); s.tone(784, 1175, 0.35, 'sine', 0.03, 0.1); s.noise(0.5, 4200, 0.6, 0.015, 'bandpass', 0.05, 7000); } }
    if (W.onLink) W.onLink(th);
    return th;
  };
  const warn = (th, t) => { if (th.fixed || th.dead) return; const w = Math.max(WASL.minWarn, t); if (!th.warn || w < th.warn) { th.warn = w; th.warnMax = w; } };
  const cut = (th) => {
    if (th.dead) return; th.dead = true; th.deadT = 0;
    const s = snd(); if (s && s.ctx) { s.noise(0.25, 5200, 0.8, 0.03, 'highpass', 0, 3000); s.tone(660, 330, 0.3, 'triangle', 0.02); }
    if (W.onCut) W.onCut(th);
  };
  W.link = (a, b) => link(a, b);
  W.linkFixed = (pa, pb) => link({ p: pa.clone ? pa.clone() : new V(pa.x, pa.y, pa.z) }, { p: pb.clone ? pb.clone() : new V(pb.x, pb.y, pb.z) }, { fixed: true });
  /* تنبيه ثم قطع: كل الخيوط اللي يرضى عليها filter */
  W.warnAll = (t, filter) => { for (const th of live()) if (!filter || filter(th)) warn(th, t); };
  /* موجة من مركز: كل خيط ينقطع لما توصله الموجة (التنبيه يبدأ الحين) */
  W.warnWave = (c, speed, t, filter) => {
    for (const th of live()) {
      if (filter && !filter(th)) continue;
      const A = th.a.p, B = th.b.p, dx = B.x - A.x, dz = B.z - A.z, l2 = dx * dx + dz * dz || 1, u = clamp(((c.x - A.x) * dx + (c.z - A.z) * dz) / l2, 0, 1);
      const d = Math.hypot(A.x + dx * u - c.x, A.z + dz * u - c.z); warn(th, t + d / speed);
    }
  };
  W.clear = () => { for (const th of W.links) { th.dead = true; th.deadT = 9; } };
  W.live = live;

  /* ---------- وين أنا؟ أقرب مرساة، وأحسن شريك قدّامي ---------- */
  const pick = () => {
    const p = P(); W.near = null; W.target = null; if (!p) return;
    let best = null, bd = WASL.reach;
    for (const a of anchors) { if (a.off) continue; const d = Math.hypot(a.p.x - p.pos.x, a.p.z - p.pos.z); if (d < bd && Math.abs(a.p.y - p.pos.y) < 1.3) { bd = d; best = a; } }
    if (!best) return;
    W.near = best;
    const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw), cands = [];
    for (const id of best.to) {
      const b = byId.get(id); if (!b || b.off || linked(best, b)) continue;
      const dx = b.p.x - best.p.x, dz = b.p.z - best.p.z, d = Math.hypot(dx, dz); if (d > WASL.maxLen || d < 1) continue;
      cands.push({ b, dot: (dx * fx + dz * fz) / d });
    }
    if (!cands.length) return;
    cands.sort((x, y) => y.dot - x.dot);
    W.target = cands.length === 1 || cands[0].dot > -0.2 ? cands[0].b : null;
  };
  const refuse = (err) => {
    const msg = { far: 'قرّب من «مرساة نور» (الدائرة المضيئة على الأرض) ✨', none: 'ما فيه مرساة ثانية قدّامك — لف وجهك لجهة ثانية', done: 'الخيط موجود — امشِ عليه 🔗' }[err];
    nope(); const s = snd(); if (s && s.ctx) s.tone(300, 240, 0.14, 'triangle', 0.04); if (W.onRefuse) W.onRefuse(err, msg);
  };

  /* ---------- كل فريم ---------- */
  let pvT = 0;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sv = new V(), pv3 = new V(), YA = new V(0, 1, 0);
  W.update = (dt) => {
    const p = P(); if (!p) return;
    poll(); syncAnchors();
    if ((pvT -= dt) <= 0) { pvT = WASL.preview; pick(); }
    if (queued) {
      queued = false;
      if (!W.lock && !L.cine && p.hp > 0 && !p.driving) {
        pick();
        if (!W.near) refuse('far');
        else if (!W.target) refuse(W.near.to.some((id) => { const b = byId.get(id); return b && linked(W.near, b); }) ? 'done' : 'none');
        else { link(W.near, W.target); pick(); }
      }
    }
    /* الخيوط: تنطلق، ترجف قبل القطع، وتختفي */
    let shooting = null;
    for (let i = W.links.length - 1; i >= 0; i--) {
      const th = W.links[i];
      if (th.k < 1) { th.k = Math.min(1, th.k + dt / WASL.shoot); if (th.k < 1) shooting = th; }
      if (th.warn > 0 && !th.dead) { th.warn -= dt; if (th.warn <= 0) { th.warn = 0; cut(th); } }
      if (th.dead) th.deadT += dt;
      tileThread(th);
      const fadeK = th.dead ? 1 - clamp(th.deadT / WASL.fade, 0, 1) : 1;
      th.mat.opacity = fadeK;
      if (th.warn > 0) { const f = Math.sin(L.t * (th.warn < 0.6 ? 30 : 16)) > 0; th.mat.color.setHex(f ? 0xc084fc : 0xffffff); }
      else th.mat.color.setHex(th.fixed ? 0xfff1b8 : 0xffffff);
      setRibbon(th.mesh, th.a.p, th.b.p, th.k);
      if (th.dead && th.deadT >= WASL.fade) {
        for (const b of th.tiles) freeTile(b); th.tiles = [];
        th.mesh.removeFromParent(); th.mesh.geometry.dispose(); th.mat.dispose(); W.links.splice(i, 1);
      }
    }
    if (shooting) { const A = shooting.a.p, B = shooting.b.p; head.visible = true; head.position.set(A.x + (B.x - A.x) * shooting.k, A.y + (B.y - A.y) * shooting.k + 0.25, A.z + (B.z - A.z) * shooting.k); } else head.visible = false;
    W.onThread = !!(p.ground && p.ground.kind === 'thread' && p.onGround);
    /* الخيط التجريبي */
    W.ready = !!(W.near && W.target && !L.cine && !W.lock);
    if (W.ready) { setRibbon(pv, W.near.p, W.target.p, 1); pvM.opacity = 0.2 + 0.1 * Math.sin(L.t * 5); } else pv.visible = false;
    /* المراسي */
    anchors.forEach((a, i) => {
      const isN = a === W.near, isT = a === W.target, s = isN ? 1.15 : isT ? 1 + 0.12 * Math.sin(L.t * 6) : 0.9;
      discs.setMatrixAt(i, m4.compose(pv3.set(a.p.x, a.p.y + 0.03, a.p.z), q.setFromAxisAngle(YA, L.t * 0.3 + i), sv.setScalar(a.off ? 0.001 : s)));
      discs.setColorAt(i, isN ? cNear : isT ? cTmp.copy(cTgt) : cA);
      gems.setMatrixAt(i, m4.compose(pv3.set(a.p.x, a.p.y + 2.35 + Math.sin(L.t * 2 + i) * 0.1, a.p.z), q.setFromAxisAngle(YA, L.t * 1.4 + i), sv.setScalar(a.off ? 0.001 : isN || isT ? 1.25 : 1)));
    });
    discs.instanceMatrix.needsUpdate = true; gems.instanceMatrix.needsUpdate = true; if (discs.instanceColor) discs.instanceColor.needsUpdate = true;
    thM.map.offset.y = (thM.map.offset.y - dt * 0.35) % 1;
    for (const e of [btn, hud]) if (e) e.classList.toggle('ready', W.ready);
  };

  W.dispose = () => {
    removeEventListener('keydown', kd);
    if (btn) { btn.removeEventListener('pointerdown', pd); btn.classList.remove('down', 'ready', 'nope'); if (aria0) btn.setAttribute('aria-label', aria0); }
    hud.remove(); document.body.classList.remove('rewmode', 'waslmode');
  };
  (L.onDispose = L.onDispose || []).push(W.dispose);
  return W;
}
