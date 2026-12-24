// 🥽 الواقع الافتراضي (WebXR): تلبس النظارة وتلعب وكأنك داخل العالم.
// وضعين: «طاولة العملاق» (منظر عالي من ورا البطل وفوقه، تشوفه والعالم حوله مثل مجسّم — الأساسي لأنه ما يدوّخ)
// و«من عيون البطل» (أول شخص). وقت الجلسة: حلقة النظارة تشغّل نفس frame() باللعبة، والـ rAF العادي يوقف،
// فالوقت يبقى = الوقت الحقيقي (dt بالثواني). الرسم العادي ما يتغيّر أبداً لين تدخل الجلسة.
// main.js يعطينا وصلات صغيرة (ctx) ويسوي VR.pre قبل المحاكاة وVR.post بعد الكاميرا.

export const VR_CFG = {
  snap: Math.PI / 6, /* لفّة العصا اليمنى ٣٠° */
  /* ⚠️ ١ وحدة = ١ متر دايماً: تكبير «الحامل» يخرّب الإضاءة (الأضواء تصير أقرب وأقوى ×٢٥) والضباب والجزيئات — فالطاولة = منظر عالي من ورا */
  dist: 3.5, minDist: 2, maxDist: 9, /* كم متر وراك البطل (العصا اليمنى فوق/تحت تغيّره) */
  rise: 0.75, /* ارتفاع العين فوق أرض البطل = المسافة × ٠٫٧٥ (نظرة لتحت ~٣٧°) */
  eye: 1.6, /* طول العين لو النظارة ما تعرف الأرض (مرجع local) */
  dead: 0.18, /* نفس منطقة اليد الميتة في readInput */
  snapCool: 0.25, /* أقل وقت بين لفّتين */
};

/* ---------- 🧮 دوال صافية (تنفحص لحالها بدون نظارة) ---------- */
export function dz(v, d = VR_CFG.dead) { const a = Math.abs(v || 0); return a < d ? 0 : Math.sign(v) * Math.min(1, (a - d) / (1 - d)); }

/** يقرأ يدات النظارة (xr-standard) إلى حالة وحدة: عصاتين وأزرار بأسماء */
export function readPads(sources) {
  const o = { lx: 0, ly: 0, rx: 0, ry: 0, pads: 0, btn: { A: false, B: false, X: false, Y: false, Lt: false, Rt: false, Lg: false, Rg: false, Ls: false, Rs: false } };
  for (const s of sources || []) {
    const g = s && s.gamepad; if (!g || !g.buttons || !g.buttons.length) continue; o.pads++;
    const left = s.handedness === 'left', ax = g.axes || [];
    /* xr-standard: ٠/١ لوحة اللمس، ٢/٣ العصا. لو ما فيه إلا محورين فهي العصا */
    const sx = ax.length >= 4 ? ax[2] : ax[0] || 0, sy = ax.length >= 4 ? ax[3] : ax[1] || 0;
    const B = (i) => !!(g.buttons[i] && (g.buttons[i].pressed || g.buttons[i].value > 0.6));
    if (left) { o.lx = dz(sx); o.ly = dz(sy); o.btn.Lt = B(0); o.btn.Lg = B(1); o.btn.Ls = B(3); o.btn.X = B(4); o.btn.Y = B(5); }
    else { o.rx = dz(sx); o.ry = dz(sy); o.btn.Rt = B(0); o.btn.Rg = B(1); o.btn.Rs = B(3); o.btn.A = B(4); o.btn.B = B(5); }
  }
  return o;
}

/** من حالة اليدات إلى إدخال اللعبة: حركة (بالنسبة لاتجاه راسك) + أزرار مستمرة */
export function padsToVirt(st, autoFwd) {
  let mx = st.lx, my = -st.ly; /* العصا لفوق = سالب في الجهاز */
  if (autoFwd && !mx && !my) my = 1;
  const l = Math.hypot(mx, my); if (l > 1) { mx /= l; my /= l; }
  return { mx, my, jumpH: st.btn.A || st.btn.Rt, rollH: st.btn.X };
}

/** الضغطات الجديدة (حافة) إلى أوامر اللعبة */
export const PRESS = { A: 'jump', Rt: 'jump', B: 'atk', X: 'roll', Lg: 'act', Rg: 'act', Lt: 'sp', Ls: 'run' };

/** اتجاه النظر (yaw) من كواترنيون الراس، بنفس معنى cam.yaw باللعبة (قدّام = (sin, cos)) */
export function yawOfQuat(x, y, z, w) { const fx = -2 * (x * z + w * y), fz = -(1 - 2 * (x * x + y * y)); return Math.atan2(fx, fz); }
/** دوران حول المحور الرأسي (نفس three.js) */
export function rotY(x, z, a) { const c = Math.cos(a), s = Math.sin(a); return [x * c + z * s, -x * s + z * c]; }
/** أول شخص: نحط «الحامل» بحيث عينك (مكان راسك الحقيقي) تطلع بالضبط مكان عين البطل */
export function rigFP(eye, head, yaw) { const [hx, hz] = rotY(head.x, head.z, yaw); return { x: eye.x - hx, y: eye.y - head.y, z: eye.z - hz }; }
/** طاولة العملاق: أنت واقف ورا البطل وفوقه (منصة مخفية)، تشوفه والعالم حوله من فوق مثل مجسّم على طاولة.
    eyeRef = طول عينك اللي تعطيه النظارة تقريباً (local-floor ≈ ١٫٦، local = ٠) */
export function rigTP(anchor, yaw, dist, eyeRef = VR_CFG.eye) {
  /* قدّام الحامل = (−sin, −cos) */
  return { x: anchor.x + Math.sin(yaw) * dist, y: anchor.y + dist * VR_CFG.rise - eyeRef, z: anchor.z + Math.cos(yaw) * dist };
}
/** مكان راسك بالعالم */
export function headWorld(rig, yaw, s, head) { const [hx, hz] = rotY(head.x * s, head.z * s, yaw); return { x: rig.x + hx, y: rig.y + head.y * s, z: rig.z + hz }; }
/** لفّة العصا اليمنى: مرة وحدة لكل دفعة (ترجع للنص عشان تلف مرة ثانية) */
export function snapStep(rx, armed) {
  if (armed && Math.abs(rx) > 0.6) return { turn: rx > 0 ? -1 : 1, armed: false }; /* يمين = yaw ينقص */
  if (!armed && Math.abs(rx) < 0.3) return { turn: 0, armed: true };
  return { turn: 0, armed };
}
/** قوة ستارة الراحة (أول شخص) حسب السرعة م/ث */
export function vignetteFor(speedH, speedV) { return Math.max(0, Math.min(0.85, (speedH + Math.abs(speedV) * 0.5 - 2.5) / 5)); }
const ease = (k, dt) => 1 - Math.pow(1 - k, dt * 60);

/* ---------- 🥽 الجلسة ---------- */
export function initVR(VR, ctx) {
  const { THREE, renderer, scene, camera, cam } = ctx;
  const $ = (s) => document.querySelector(s);
  const flag = /[?&]vr=1\b/.test(location.search);
  const S = {
    supported: false, session: null, refType: 'local-floor', mode: 'tp', dist: VR_CFG.dist, distK: 1, yaw: 0,
    head: { x: 0, y: VR_CFG.eye, z: 0 }, hq: new THREE.Quaternion(), prev: {}, armed: true, autoFwd: false,
    anc: { x: 0, y: 0, z: 0, init: false }, eyeY: 0, rigP: { x: 0, y: 0, z: 0 }, vig: 0, saved: null, hudKey: '', hudT: 0, hudYaw: 0, sel: 0,
  };
  VR.state = S;
  const virt = { mx: 0, my: 0, jumpH: false, rollH: false };
  const rig = new THREE.Group(); rig.name = 'vrRig';
  /* كاميرا وسيطة داخل الحامل: three يحسب منها عيون النظارة، وكاميرا اللعبة تبقى بمكانها (بالعالم) ونحط فيها مكان راسك الحقيقي
     — فكل كود اللعبة (الصوت، الضباب، تحت الماء، المطر) يشوف مكان راسك بالضبط */
  const proxy = new THREE.PerspectiveCamera(); rig.add(proxy);
  const camW = new THREE.Vector3(), camQ = new THREE.Quaternion(), qYaw = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), tmp = new THREE.Vector3();

  /* ---- لوحة صغيرة داخل النظارة (القلوب والجواهر والتعليمات) ---- */
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const g2 = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const hudMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false });
  const hudMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.36), hudMat); hudMesh.renderOrder = 1e6; hudMesh.frustumCulled = false;
  const hud = new THREE.Group(); hud.name = 'vrHud'; hud.add(hudMesh); hud.visible = false;
  /* ---- ستارة الراحة: حلقة سودا حول طرف النظر وقت السرعة (أول شخص) ---- */
  const ringG = new THREE.RingGeometry(0.09, 0.6, 48, 2), cols = [];
  for (let i = 0; i < ringG.attributes.position.count; i++) { const r = Math.hypot(ringG.attributes.position.getX(i), ringG.attributes.position.getY(i)); cols.push(0, 0, 0, r < 0.1 ? 0 : 1); }
  ringG.setAttribute('color', new THREE.Float32BufferAttribute(cols, 4));
  const vigMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false, toneMapped: false });
  const vig = new THREE.Mesh(ringG, vigMat); vig.position.z = -0.2; vig.renderOrder = 1e6 + 1; vig.frustumCulled = false;
  const headG = new THREE.Group(); headG.name = 'vrHead'; headG.add(vig); headG.visible = false;

  function rr(x, y, w, h, r) { g2.beginPath(); g2.moveTo(x + r, y); g2.arcTo(x + w, y, x + w, y + h, r); g2.arcTo(x + w, y + h, x, y + h, r); g2.arcTo(x, y + h, x, y, r); g2.arcTo(x, y, x + w, y, r); g2.closePath(); }
  function heart(x, y, k, full) {
    g2.beginPath(); g2.moveTo(x, y + 0.3 * k); g2.bezierCurveTo(x, y, x - 0.5 * k, y, x - 0.5 * k, y + 0.3 * k); g2.bezierCurveTo(x - 0.5 * k, y + 0.6 * k, x, y + 0.75 * k, x, y + k);
    g2.bezierCurveTo(x, y + 0.75 * k, x + 0.5 * k, y + 0.6 * k, x + 0.5 * k, y + 0.3 * k); g2.bezierCurveTo(x + 0.5 * k, y, x, y, x, y + 0.3 * k); g2.closePath();
    if (full) { g2.fillStyle = '#f43f5e'; g2.fill(); } g2.lineWidth = 5; g2.strokeStyle = full ? '#fecdd3' : 'rgba(255,255,255,.45)'; g2.stroke();
  }
  function gem(x, y, k) { g2.beginPath(); g2.moveTo(x - 0.3 * k, y); g2.lineTo(x + 0.3 * k, y); g2.lineTo(x + 0.5 * k, y + 0.3 * k); g2.lineTo(x, y + k); g2.lineTo(x - 0.5 * k, y + 0.3 * k); g2.closePath(); g2.fillStyle = '#7dd3fc'; g2.fill(); g2.lineWidth = 4; g2.strokeStyle = '#e0f2fe'; g2.stroke(); }
  function text(t, x, y, size, color = '#f8fafc', w = 900) { g2.font = `${w} ${size}px system-ui, "Segoe UI", Tahoma, sans-serif`; g2.fillStyle = color; g2.fillText(t, x, y); }
  function wrap(t, maxW, size) { g2.font = `700 ${size}px system-ui, Tahoma, sans-serif`; const out = []; let line = ''; for (const w of String(t).split(/\s+/)) { const n = line ? line + ' ' + w : w; if (g2.measureText(n).width > maxW && line) { out.push(line); line = w; } else line = n; } if (line) out.push(line); return out; }
  const EMO = /[\p{Extended_Pictographic}\uFE0F\u200D]/gu;
  const clean = (t) => String(t || '').replace(EMO, '').replace(/[▾▶]/g, '').replace(/\s+/g, ' ').trim();
  const btnText = (b) => { const l = b.querySelector('.pt b'), v = b.querySelector('.pt small'); return l ? clean(l.textContent) + (v && clean(v.textContent) ? ' — ' + clean(v.textContent) : '') : clean(b.textContent) || clean(b.getAttribute('aria-label')); };
  function fit(t, maxW, size) { g2.font = `700 ${size}px system-ui, Tahoma, sans-serif`; if (g2.measureText(t).width <= maxW) return t; let s = t; while (s.length > 3 && g2.measureText(s + '…').width > maxW) s = s.slice(0, -1); return s + '…'; }
  const viewName = () => (S.mode === 'tp' ? 'طاولة العملاق' : 'من عيون البطل');

  function hudContent() {
    const p = ctx.player, toastOn = $('#toast') && $('#toast').classList.contains('on');
    if (ctx.guideOn) { const gd = ctx.guideOn; return { kind: 'card', title: (gd.title || 'شرح'), lines: (gd.lines || []).slice(0, 3), foot: 'A أو الزناد: فهمت' }; }
    const m = ctx.menu && ctx.menu.active();
    if (m) {
      const bs = ctx.menu.buttons(m), f = m.querySelector('.navfocus'), i = Math.max(0, bs.indexOf(f)), own = m.id === 'pause' || m.id === 'done';
      const title = m.id === 'pause' ? 'استراحة' : m.id === 'done' ? 'خلصت المرحلة!' : m.id === 'modePick' ? 'اختر طريقة اللعب' : clean((m.querySelector('h1,h2,h3,b') || {}).textContent || 'قائمة');
      return { kind: 'menu', title, items: [bs[i - 1], bs[i], bs[i + 1]].map((b) => (b ? btnText(b) : '')), n: (i + 1) + '/' + bs.length,
        foot: 'العصا اليسرى: تنقّل · A: اختيار · ' + (m.id === 'pause' ? 'Y: كمّل · ' : '') + 'B: ' + (own ? 'اطلع من النظارة' : 'رجوع'), foot2: 'ضغطة العصا اليمنى: الكاميرا (' + viewName() + ')' };
    }
    if (ctx.paused) return { kind: 'card', title: 'استراحة', lines: ['Y: كمّل اللعب', 'ضغطة العصا اليمنى: الكاميرا (' + viewName() + ')', 'B: اطلع من الواقع الافتراضي'], foot: 'العصا اليمنى: لفّ ٣٠° · فوق/تحت: قرّب وبعّد المنظر' };
    const gems = (($('#shards') && $('#shards').textContent) || '').replace(/\s+/g, ' ').trim();
    return { kind: 'bar', hp: p ? Math.max(0, Math.ceil(p.hp)) : 0, max: p ? Math.min(10, p.maxHp || 5) : 5, gems, toast: toastOn ? ($('#toastText') || {}).textContent || '' : '', fwd: S.autoFwd };
  }
  function drawHud(c) {
    g2.clearRect(0, 0, 1024, 512); g2.direction = 'rtl'; g2.textAlign = 'right'; g2.textBaseline = 'top';
    if (c.kind === 'menu') {
      rr(12, 12, 1000, 488, 40); g2.fillStyle = 'rgba(8,12,32,.92)'; g2.fill(); g2.lineWidth = 6; g2.strokeStyle = 'rgba(251,191,36,.85)'; g2.stroke();
      text(c.title, 960, 34, 56, '#fde68a'); g2.textAlign = 'left'; text(c.n, 60, 46, 30, '#94a3b8', 700); g2.textAlign = 'right';
      if (c.items[0]) text(fit(c.items[0], 860, 38), 930, 116, 38, 'rgba(203,213,225,.55)', 700);
      rr(50, 168, 924, 92, 24); g2.fillStyle = 'rgba(251,191,36,.16)'; g2.fill(); g2.lineWidth = 4; g2.strokeStyle = '#fbbf24'; g2.stroke();
      text(fit(c.items[1] || '', 880, 50), 950, 186, 50, '#fff7d6');
      if (c.items[2]) text(fit(c.items[2], 860, 38), 930, 280, 38, 'rgba(203,213,225,.55)', 700);
      text(fit(c.foot, 950, 33), 975, 370, 33, '#7dd3fc', 700); text(fit(c.foot2, 950, 31), 975, 424, 31, '#cbd5e1', 700); return;
    }
    if (c.kind === 'card') {
      rr(12, 12, 1000, 488, 40); g2.fillStyle = 'rgba(8,12,32,.9)'; g2.fill(); g2.lineWidth = 6; g2.strokeStyle = 'rgba(251,191,36,.85)'; g2.stroke();
      text(c.title, 960, 40, 64, '#fde68a'); let y = 136; for (const l of c.lines) for (const w of wrap(l, 900, 40)) { if (y > 380) break; text(w, 960, y, 40, '#f1f5f9', 700); y += 54; }
      text(c.foot, 960, 430, 30, '#7dd3fc', 700); return;
    }
    rr(12, 12, 1000, 250, 36); g2.fillStyle = 'rgba(8,12,32,.78)'; g2.fill(); g2.lineWidth = 4; g2.strokeStyle = 'rgba(125,211,252,.5)'; g2.stroke();
    for (let i = 0; i < c.max; i++) heart(950 - i * 74, 40, 60, i < c.hp);
    gem(110, 40, 60); g2.textAlign = 'left'; g2.direction = 'ltr'; text(c.gems || '0', 160, 44, 54, '#e0f2fe'); g2.textAlign = 'right'; g2.direction = 'rtl';
    text('Y: القائمة · ضغطة العصا اليمنى: ' + (S.mode === 'tp' ? 'من عيون البطل' : 'الطاولة') + (c.fwd ? ' · مشي تلقائي' : ''), 980, 130, 34, '#cbd5e1', 700);
    if (c.toast) { const ws = wrap(c.toast, 960, 36).slice(0, 2); rr(12, 290, 1000, 70 + 50 * ws.length, 30); g2.fillStyle = 'rgba(30,27,75,.85)'; g2.fill(); ws.forEach((w, i) => text(w, 980, 316 + i * 50, 36, '#fef9c3', 700)); }
  }
  function hudTick(dt) {
    if ((S.hudT -= dt) > 0) return; S.hudT = 0.2;
    const c = hudContent(), key = JSON.stringify(c); if (key === S.hudKey) return; S.hudKey = key; drawHud(c); tex.needsUpdate = true; S.hudCard = c.kind !== 'bar';
  }

  /* ---- أول شخص: نخبّي راس البطل (والوشاح) عشان ما يسد النظر، والكفوف والسيف يبانون ---- */
  function hideHead(on) {
    const h = ctx.hero, sk = ctx.skin;
    if (h && h.head) h.head.visible = !on;
    if (ctx.scarf && ctx.scarf.mesh && on) ctx.scarf.mesh.visible = false;
    if (sk && sk.active && sk.bn && sk.bn.Head && on) sk.bn.Head.scale.setScalar(1e-3);
  }
  function eyeTarget() {
    const h = ctx.hero, sk = ctx.skin, p = ctx.player;
    const hb = sk && sk.active && sk.bn && sk.bn.Head ? sk.bn.Head : h && h.head;
    if (hb) { hb.getWorldPosition(tmp); return tmp.y + 0.06; }
    return p.pos.y + 1.6;
  }
  function syncCam() { camera.position.copy(camW); camera.quaternion.copy(camQ); camera.updateMatrixWorld(true); }
  function placeRig(snap, dt) {
    const p = ctx.player; if (!p) return;
    const eyeRef = S.refType === 'local' ? 0 : VR_CFG.eye;
    let want;
    if (S.mode === 'fp') {
      const ey = eyeTarget(); if (snap || Math.abs(ey - S.eyeY) > 3) S.eyeY = ey; else S.eyeY += (ey - S.eyeY) * ease(0.35, dt);
      want = rigFP({ x: p.pos.x, y: S.eyeY, z: p.pos.z }, S.head, S.yaw);
      S.rigP = want;
    } else {
      const A = S.anc;
      if (snap || !A.init || Math.hypot(p.pos.x - A.x, p.pos.z - A.z) > 40 || Math.abs(p.pos.y - A.y) > 12) { A.x = p.pos.x; A.y = p.pos.y; A.z = p.pos.z; A.init = true; snap = true; }
      const dx = p.pos.x - A.x, dzz = p.pos.z - A.z, d = Math.hypot(dx, dzz), R = 0.6; /* منطقة هادية: البطل يتحرك شوي بدون ما يتحرك المنظر */
      if (d > R) { A.x += dx * (1 - R / d); A.z += dzz * (1 - R / d); }
      /* الارتفاع: يلحق بهدوء وهو على الأرض (القفزة ما تهز المنظر)، وأقصاه ٦ م/ث */
      if (p.onGround || Math.abs(p.pos.y - A.y) > 2.5) { const st = (p.pos.y - A.y) * ease(0.08, dt), mx = 6 * dt; A.y += Math.max(-mx, Math.min(mx, st)); }
      /* لو فيه جدار/صخرة بينك وبين البطل: نقرّب المنظر بهدوء (مثل كاميرا اللعبة العادية) */
      if (snap) S.distK = 1; else S.distK += (occK(A, eyeRef) - S.distK) * ease(S.occ < S.distK ? 0.2 : 0.03, dt);
      want = rigTP(A, S.yaw, S.dist * S.distK, eyeRef);
      const o = S.rigP;
      if (snap) S.rigP = want; else { const k = ease(0.1, dt); S.rigP = { x: S.rigP.x + (want.x - S.rigP.x) * k, y: S.rigP.y + (want.y - S.rigP.y) * k, z: S.rigP.z + (want.z - S.rigP.z) * k }; }
      S.rigV = snap || !(dt > 0) ? 0 : Math.hypot(S.rigP.x - o.x, S.rigP.z - o.z) / dt; /* سرعة المنظر (للستارة) */
    }
    if (rig.parent !== scene) scene.add(rig);
    rig.position.set(S.rigP.x, S.rigP.y, S.rigP.z); rig.quaternion.setFromAxisAngle(UP, S.yaw); rig.updateMatrixWorld(true);
    const hw = headWorld(S.rigP, S.yaw, 1, S.head);
    camW.set(hw.x, hw.y, hw.z); qYaw.setFromAxisAngle(UP, S.yaw); camQ.copy(qYaw).multiply(S.hq);
  }
  /* أشعة من صدر البطل لمكان عينك: كم نقدر نبعد بدون ما يسد شي (٠٫٣٥…١) */
  const ray = new THREE.Raycaster(), rFrom = new THREE.Vector3(), rDir = new THREE.Vector3();
  function occK(A, eyeRef) {
    S.occT = (S.occT || 0) - 1; if (S.occT > 0) return S.occ; S.occT = 3; /* كل ٣ فريمات */
    const lv = ctx.level, ms = lv && lv.camMeshes; S.occ = 1; if (!ms || !ms.length) return 1;
    const e = rigTP(A, S.yaw, S.dist, eyeRef), ey = e.y + (S.head.y || eyeRef || VR_CFG.eye);
    rFrom.set(A.x, A.y + 1.3, A.z); rDir.set(e.x - A.x, ey - rFrom.y, e.z - A.z); const L = rDir.length(); if (L < 0.01) return 1; rDir.multiplyScalar(1 / L);
    ray.set(rFrom, rDir); ray.far = L + 0.3; const h = ray.intersectObjects(ms, false)[0];
    if (h) S.occ = Math.max(0.35, Math.min(1, (h.distance - 0.5) / L));
    return S.occ;
  }
  function setMode(m) {
    S.mode = m; hideHead(m === 'fp'); S.anc.init = false; vigMat.opacity = 0; S.vig = 0;
    placeRig(true, 0); ctx.say && ctx.say(m === 'tp' ? '🥽 الكاميرا: طاولة العملاق (تشوف البطل من فوق ووراه)' : '🥽 الكاميرا: من عيون البطل (لو دخت ارجع للطاولة)');
    S.hudKey = ''; label();
  }

  /* ---- كل فريم، قبل المحاكاة: نقرأ الراس واليدات ونحوّلها لإدخال اللعبة ---- */
  VR.pre = (dt, xrf) => {
    if (!VR.on || !S.session) return;
    try {
      const pose = xrf && xrf.getViewerPose ? xrf.getViewerPose(renderer.xr.getReferenceSpace()) : null;
      if (pose) { const t = pose.transform, P = t.position, O = t.orientation; S.head.x = P.x; S.head.y = P.y; S.head.z = P.z; S.hq.set(O.x, O.y, O.z, O.w); }
    } catch (e) { /* فقدان التتبع لحظة: نكمّل بآخر وضع */ }
    const st = readPads(S.session.inputSources), b = st.btn, edge = (k) => b[k] && !S.prev[k];
    S.pads = st.pads;
    /* اهتزاز خفيف باليدين لما تنضرب */
    const hp = ctx.player ? ctx.player.hp : 0; if (S.hp != null && hp < S.hp) for (const src of S.session.inputSources) { try { const h = src.gamepad && src.gamepad.hapticActuators && src.gamepad.hapticActuators[0]; if (h && h.pulse) h.pulse(0.5, 60); } catch (e) {} } S.hp = hp;
    let mv = { mx: 0, my: 0, jumpH: false, rollH: false };
    const menu = ctx.menu && ctx.menu.active();
    if (ctx.guideOn) { if (edge('A') || edge('Rt')) ctx.closeGuide(); }
    else if (menu) {
      /* أي قائمة باللعبة (الاستراحة، اختيار الطور عند البوابة، نهاية المرحلة…) تشتغل من داخل النظارة: نفس تنقّل يد التحكم */
      const own = menu.id === 'pause' || menu.id === 'done', y = -st.ly;
      S.navT = Math.max(0, (S.navT || 0) - dt);
      if (Math.abs(y) > 0.55 && S.navT <= 0) { ctx.menu.nav(y > 0 ? -1 : 1); S.navT = 0.26; } else if (Math.abs(y) < 0.3) S.navT = 0;
      if (!menu.querySelector('.navfocus')) ctx.menu.nav(0);
      if (menu.id === 'pause' && edge('Y')) ctx.togglePause(false);
      else if (edge('A') || edge('Rt')) ctx.menu.select();
      else if (edge('Rs')) setMode(S.mode === 'tp' ? 'fp' : 'tp');
      else if (edge('B')) { if (own) exit(); else ctx.menu.back(); }
    } else if (ctx.paused) {
      if (edge('Y')) ctx.togglePause(false);
      else if (edge('Rs')) setMode(S.mode === 'tp' ? 'fp' : 'tp');
      else if (edge('B')) exit();
    } else {
      if (edge('Y')) ctx.togglePause(true);
      if (edge('Rs')) setMode(S.mode === 'tp' ? 'fp' : 'tp');
      for (const k in PRESS) if (edge(k)) ctx.vin[PRESS[k]] = (ctx.vin[PRESS[k]] || 0) + 1;
      mv = padsToVirt(st, S.autoFwd);
    }
    /* لفّة ٣٠° (تشتغل حتى وقت الاستراحة عشان تعدّل وقفتك) */
    S.snapT = Math.max(0, (S.snapT || 0) - dt);
    const sn = S.snapT > 0 ? { turn: 0, armed: S.armed || Math.abs(st.rx) < 0.3 } : snapStep(st.rx, S.armed); S.armed = sn.armed;
    if (sn.turn) { S.yaw += sn.turn * VR_CFG.snap; S.snapT = VR_CFG.snapCool; if (S.mode === 'fp') S.vig = Math.max(S.vig, 0.6); placeRig(true, 0); }
    if (S.mode === 'tp' && Math.abs(st.ry) > 0.3 && !sn.turn) { S.dist = Math.max(VR_CFG.minDist, Math.min(VR_CFG.maxDist, S.dist * Math.exp(st.ry * dt * 1.2))); }
    Object.assign(virt, mv); ctx.setVirt(virt);
    S.prev = { ...b };
    /* الحركة بالنسبة لاتجاه راسك: cam.yaw = وين تطالع */
    cam.yaw = S.yaw + yawOfQuat(S.hq.x, S.hq.y, S.hq.z, S.hq.w); cam.lastManual = 1e9; cam.dx = cam.dy = 0;
    syncCam();
  };
  /* ---- بعد كاميرا اللعبة: نحط الحامل، اللوحة، والستارة ---- */
  VR.post = (dt) => {
    if (!VR.on || !S.session) return;
    placeRig(false, dt);
    proxy.near = camera.near; proxy.far = camera.far; renderer.xr.updateCamera(proxy); /* cameraAutoUpdate طافي: نحدّث عيون النظارة هنا */
    syncCam();
    if (headG.parent !== scene) scene.add(headG);
    headG.position.copy(camW); headG.quaternion.copy(camQ); headG.updateMatrixWorld(true);
    if (S.mode === 'fp') hideHead(true);
    { /* ستارة الراحة: قوية بأول شخص حسب سرعة البطل، وخفيفة بالطاولة لما المنظر نفسه يتحرك بسرعة */
      const p = ctx.player, v = p ? p.vel : { x: 0, y: 0, z: 0 };
      const want = S.mode === 'fp' ? vignetteFor(Math.hypot(v.x, v.z), v.y) : Math.min(0.4, Math.max(0, ((S.rigV || 0) - 3) / 8));
      S.vig += (want - S.vig) * ease(0.15, dt); vigMat.opacity = S.vig; vig.visible = S.vig > 0.02; vig.scale.setScalar(1 + (1 - S.vig) * 1.6); }
    /* اللوحة: تلحق اتجاه راسك بهدوء (مو ملصوقة بعيونك) */
    hudTick(dt);
    const hy = yawOfQuat(camQ.x, camQ.y, camQ.z, camQ.w); let dY = hy - S.hudYaw; dY = Math.atan2(Math.sin(dY), Math.cos(dY));
    if (S.hudCard || Math.abs(dY) > 0.5) S.hudYaw += dY * ease(S.hudCard ? 0.3 : 0.06, dt); else S.hudYaw += dY * ease(0.02, dt);
    if (hud.parent !== scene) scene.add(hud);
    hud.position.copy(camW); hud.rotation.set(0, S.hudYaw + Math.PI, 0);
    if (S.hudCard) { hudMesh.position.set(0, -0.05, -0.95); hudMesh.rotation.set(0, 0, 0, 'XYZ'); hudMesh.scale.setScalar(1.25); }
    /* تحت يمين، بعيد عن البطل (اللي غالباً بنص النظر وتحت) — ومايلة تواجه عينك */
    else { hudMesh.position.set(0.5, -0.46, -0.85); hudMesh.rotation.set(-0.38, -0.53, 0, 'YXZ'); hudMesh.scale.setScalar(0.85); }
    hud.updateMatrixWorld(true);
  };

  /* ---- دخول وخروج ---- */
  function perfOn() {
    const sun = ctx.sun; S.saved = { shadow: sun && sun.shadow ? sun.shadow.mapSize.x : 0 };
    if (sun && sun.castShadow && sun.shadow.mapSize.x > 1024) { sun.shadow.mapSize.set(1024, 1024); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  }
  function perfOff() {
    const sun = ctx.sun, w = S.saved && S.saved.shadow;
    if (sun && w && sun.shadow.mapSize.x !== w) { sun.shadow.mapSize.set(w, w); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  }
  async function start(session) {
    let type = 'local-floor';
    try { await session.requestReferenceSpace('local-floor'); } catch (e) { type = 'local'; }
    S.refType = type; S.session = session;
    renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType(type);
    try { renderer.xr.setFramebufferScaleFactor(ctx.LOW ? 0.8 : 1); } catch (e) {}
    await renderer.xr.setSession(session);
    try { renderer.xr.setFoveation(1); } catch (e) {}
    S.yaw = cam.yaw + Math.PI; S.anc.init = false; S.hudYaw = cam.yaw; S.autoFwd = false; S.prev = {}; S.armed = true; S.hp = null; S.dist = VR_CFG.dist;
    S.head = { x: 0, y: type === 'local' ? 0 : VR_CFG.eye, z: 0 }; S.hq.identity();
    renderer.xr.cameraAutoUpdate = false; scene.add(rig); scene.add(hud); scene.add(headG); hud.visible = true; headG.visible = true;
    perfOn(); VR.on = true; hideHead(S.mode === 'fp'); placeRig(true, 0);
    session.addEventListener('selectstart', onSelStart); session.addEventListener('selectend', onSelEnd);
    ctx.stopRaf();
    /* ⚠️ three يشغّل نفس الدالة كمان من rAF الصفحة (بدون إطار نظارة) — نتجاهلها وإلا تصير حلقتين واللعبة تسرع */
    renderer.setAnimationLoop((t, f) => { if (f) ctx.frame(t, f); });
    if (ctx.paused) ctx.togglePause(false);
    label();
    ctx.say && ctx.say(S.pads === 0 && !hasPads() ? '🥽 أهلاً داخل العالم! اضغط الشاشة = قفز، وضغطة طويلة = مشي تلقائي باتجاه نظرك' : '🥽 أهلاً داخل العالم! العصا اليسرى تمشي، A قفز، B ضرب، Y القائمة');
  }
  const hasPads = () => !!(S.session && [...S.session.inputSources].some((s) => s.gamepad && s.gamepad.buttons && s.gamepad.buttons.length));
  /* نظارة الكرتون (بدون يدات): ضغطة = قفز، ضغطة طويلة = مشي تلقائي باتجاه نظرك */
  function onSelStart(e) { if (e.inputSource && e.inputSource.gamepad && e.inputSource.gamepad.buttons.length) return; S.sel = performance.now(); }
  function onSelEnd(e) {
    if (e.inputSource && e.inputSource.gamepad && e.inputSource.gamepad.buttons.length) return; if (!S.sel) return;
    const held = performance.now() - S.sel; S.sel = 0;
    if (ctx.guideOn) { ctx.closeGuide(); return; }
    if (ctx.paused) { ctx.togglePause(false); return; }
    if (held > 550) { S.autoFwd = !S.autoFwd; ctx.say && ctx.say(S.autoFwd ? '🚶 مشي تلقائي: شغّال (يمشي وين تطالع)' : '🚶 مشي تلقائي: طافي'); }
    else ctx.vin.jump = (ctx.vin.jump || 0) + 1;
  }
  function cleanup() {
    if (!VR.on && !S.session) return;
    const s = S.session; S.session = null; VR.on = false;
    try { s && s.removeEventListener('selectstart', onSelStart); s && s.removeEventListener('selectend', onSelEnd); } catch (e) {}
    renderer.setAnimationLoop(null); renderer.xr.enabled = false;
    renderer.xr.cameraAutoUpdate = true; rig.removeFromParent(); hud.removeFromParent(); headG.removeFromParent(); hud.visible = false; headG.visible = false;
    hideHead(false); if (ctx.skin && ctx.skin.bn && ctx.skin.bn.Head) ctx.skin.bn.Head.scale.setScalar(ctx.skin.headS || 1);
    perfOff(); ctx.setVirt(null); cam.lastManual = -9;
    try { ctx.resize(); } catch (e) {}
    ctx.startRaf(); label();
  }
  function exit() { const s = S.session; if (s) s.end().catch(() => cleanup()); else cleanup(); }
  renderer.xr.addEventListener('sessionend', cleanup);
  VR.exit = exit;

  /* ---- رسالة صريحة لو الجهاز ما يدعم ---- */
  function noVR(err) {
    const old = $('#vrNo'); if (old) old.remove();
    const d = document.createElement('div'); d.id = 'vrNo'; d.dir = 'rtl';
    d.style.cssText = 'position:fixed;inset:0;z-index:60;display:grid;place-items:center;background:rgba(3,6,18,.72);padding:16px;font-family:inherit';
    const why = [];
    if (!window.isSecureContext) why.push('الرابط الحالي مو آمن: لازم تفتح اللعبة من رابط يبدأ بـ https');
    if (!navigator.xr) why.push('هذا المتصفح ما فيه WebXR (تقنية الواقع الافتراضي بالمتصفح)');
    else if (!S.supported) why.push('المتصفح يعرف WebXR بس ما لقى نظارة واقع افتراضي متصلة');
    if (err) why.push('النظارة رفضت تبدأ: ' + (err.message || err.name || err));
    d.innerHTML = '<div style="max-width:min(92vw,560px);background:linear-gradient(135deg,#0f172a,#1e1b4b);border:1px solid rgba(251,191,36,.5);border-radius:22px;padding:20px 20px 16px;color:#f8fafc;box-shadow:0 20px 60px rgba(0,0,0,.5)">'
      + '<b style="display:block;font-size:22px;margin-bottom:8px;color:#fde68a">الواقع الافتراضي مو متاح على هذا الجهاز</b>'
      + '<div id="vrWhy" style="font-size:15px;line-height:1.7;color:#cbd5e1;margin-bottom:10px"></div>'
      + '<div style="font-size:15px;line-height:1.8">عشان تلعب وكأنك داخل العالم تحتاج:<ol style="margin:6px 0 0;padding-inline-start:22px">'
      + '<li>نظارة واقع افتراضي مستقلة فيها متصفح يدعم WebXR، وتفتح فيه رابط اللعبة.</li>'
      + '<li>أو جوال أندرويد بمتصفح كروم يدعم WebXR مع نظارة كرتون (حسب الجهاز، مو كل الجوالات).</li>'
      + '<li>رابط آمن https (رابط اللعبة الرسمي آمن).</li>'
      + '<li>لما يسألك المتصفح «تسمح بالواقع الافتراضي؟» اضغط سماح.</li></ol></div>'
      + '<button id="vrNoOk" style="margin-top:14px;width:100%;padding:12px;border:0;border-radius:14px;background:linear-gradient(135deg,#fde047,#fb923c);color:#1a1205;font-weight:900;font-size:17px;font-family:inherit">فهمت</button></div>';
    document.body.appendChild(d); d.querySelector('#vrWhy').textContent = why.join(' • ');
    d.querySelector('#vrNoOk').onclick = () => d.remove(); d.onclick = (e) => { if (e.target === d) d.remove(); };
  }

  /* ---- زر قائمة الاستراحة ---- */
  const btn = $('#pVR');
  function label() {
    if (!btn) return;
    const v = VR.on ? 'شغّال (' + viewName() + ')' : S.supported ? 'البس النظارة واضغط' : 'للتجربة (الجهاز ما يدعمه)';
    const t = '🥽 الواقع الافتراضي: ' + v; if (btn.dataset.t !== t) { btn.dataset.t = t; btn.textContent = t; }
  }
  if (btn) {
    btn.hidden = !flag; label();
    btn.onclick = () => {
      if (VR.on) { exit(); return; }
      if (!S.supported || !navigator.xr) { noVR(); return; }
      /* لازم requestSession ينادى مباشرة من الضغطة (بدون انتظار قبله) */
      let p; try { p = navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor'] }); } catch (e) { noVR(e); return; }
      p.then((s) => start(s).catch((e) => { try { s.end(); } catch (_) {} cleanup(); noVR(e); })).catch((e) => noVR(e));
    };
  }
  try {
    if (navigator.xr && navigator.xr.isSessionSupported) navigator.xr.isSessionSupported('immersive-vr').then((ok) => { S.supported = !!ok; if (btn) btn.hidden = !(ok || flag); label(); }).catch(() => {});
  } catch (e) { /* ما فيه WebXR */ }
  VR.enterForTest = (s) => start(s);
  return VR;
}
