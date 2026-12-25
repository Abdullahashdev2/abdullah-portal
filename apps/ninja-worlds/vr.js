// 🥽 الواقع الافتراضي (WebXR): تلبس النظارة وتلعب وكأنك داخل العالم.
// وضعين: «طاولة العملاق» (منظر عالي من ورا البطل وفوقه، تشوفه والعالم حوله مثل مجسّم — الأساسي لأنه ما يدوّخ)
// و«من عيون البطل» (أول شخص). وقت الجلسة: حلقة النظارة تشغّل نفس frame() باللعبة، والـ rAF العادي يوقف،
// فالوقت يبقى = الوقت الحقيقي (dt بالثواني). الرسم العادي ما يتغيّر أبداً لين تدخل الجلسة.
// main.js يعطينا وصلات صغيرة (ctx) ويسوي VR.pre قبل المحاكاة وVR.post بعد الكاميرا.
// القوائم والرسائل داخل النظارة: vr-ui.js (لوحة عائمة + شعاع اليد). ما ينبني شي منها إلا وقت الجلسة.
import { createVrUi } from './vr-ui.js';

export const VR_CFG = {
  snap: Math.PI / 6, /* لفّة العصا اليمنى ٣٠° */
  /* ⚠️ ١ وحدة = ١ متر دايماً: تكبير «الحامل» يخرّب الإضاءة (الأضواء تصير أقرب وأقوى ×٢٥) والضباب والجزيئات — فالطاولة = منظر عالي من ورا */
  dist: 3.5, minDist: 2, maxDist: 9, /* كم متر وراك البطل (العصا اليمنى فوق/تحت تغيّره) */
  rise: 0.75, /* ارتفاع العين فوق أرض البطل = المسافة × ٠٫٧٥ (نظرة لتحت ~٣٧°) */
  eye: 1.6, /* طول العين لو النظارة ما تعرف الأرض (مرجع local) */
  dead: 0.18, /* نفس منطقة اليد الميتة في readInput */
  snapCool: 0.25, /* أقل وقت بين لفّتين */
  smoothRate: 1.3, /* اللف الناعم: ٧٥°/ث (أقل من ٩٠ عشان ما يدوّخ) */
};
/* إعدادات النظارة المحفوظة (الكاميرا، طريقة اللف، ستارة الراحة) — نتحقق من كل قيمة */
export function parseCfg(raw) {
  let c = {}; try { c = JSON.parse(raw || '{}') || {}; } catch (e) { c = {}; }
  return { turn: ['30', '45', 'smooth'].includes(c.turn) ? c.turn : '30', vig: ['light', 'strong', 'off'].includes(c.vig) ? c.vig : 'light', mode: c.mode === 'fp' ? 'fp' : 'tp' };
}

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
/** ستارة الراحة حسب الإعداد: بعيون البطل ما تنطفي أبداً (أقلها خفيفة)، واللف الناعم دايماً معه ستارة */
export function vignetteWant(mode, vig, speedH, speedV, rigV, turning) {
  let w;
  if (mode === 'fp') w = vig === 'strong' ? Math.max(0, Math.min(0.9, (speedH + Math.abs(speedV) * 0.5 - 1.2) / 3.5)) : vignetteFor(speedH, speedV);
  else w = vig === 'off' ? 0 : vig === 'strong' ? Math.min(0.6, Math.max(0, (rigV - 1.5) / 5)) : Math.min(0.4, Math.max(0, (rigV - 3) / 8));
  if (turning > 0) w = Math.max(w, Math.min(0.6, turning * (vig === 'strong' ? 0.75 : 0.5)));
  return w;
}
const ease = (k, dt) => 1 - Math.pow(1 - k, dt * 60);

/* ---------- 🥽 الجلسة ---------- */
export function initVR(VR, ctx) {
  const { THREE, renderer, scene, camera, cam } = ctx;
  const $ = (s) => document.querySelector(s);
  const flag = /[?&]vr=1\b/.test(location.search);
  let cfg0 = null; try { cfg0 = localStorage.getItem('nw_vr'); } catch (e) {}
  const S = {
    supported: false, session: null, refType: 'local-floor', mode: 'tp', dist: VR_CFG.dist, distK: 1, yaw: 0,
    head: { x: 0, y: VR_CFG.eye, z: 0 }, hq: new THREE.Quaternion(), prev: {}, armed: true, autoFwd: false,
    anc: { x: 0, y: 0, z: 0, init: false }, eyeY: 0, rigP: { x: 0, y: 0, z: 0 }, vig: 0, saved: null, sel: 0,
    cfg: parseCfg(cfg0), ctl: [], uiIn: null, turning: 0, noLag: false, playT: 0, breakAt: 20 * 60, hitT: -99,
  };
  S.mode = S.cfg.mode;
  VR.state = S;
  const virt = { mx: 0, my: 0, jumpH: false, rollH: false };
  /* ⚠️ بدون نظارة ما ننشئ شي ثقيل: الحامل والكاميرا الوسيطة خفاف (بدون رسم)، والباقي يتبنى أول جلسة (build) */
  const rig = new THREE.Group(); rig.name = 'vrRig';
  /* كاميرا وسيطة داخل الحامل: three يحسب منها عيون النظارة، وكاميرا اللعبة تبقى بمكانها (بالعالم) ونحط فيها مكان راسك الحقيقي
     — فكل كود اللعبة (الصوت، الضباب، تحت الماء، المطر) يشوف مكان راسك بالضبط */
  const proxy = new THREE.PerspectiveCamera(); rig.add(proxy);
  const camW = new THREE.Vector3(), camQ = new THREE.Quaternion(), qYaw = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), tmp = new THREE.Vector3();
  const mtx = new THREE.Matrix4(), rays = [0, 1, 2, 3].map(() => ({ hand: 'right', src: null, trigE: false, o: new THREE.Vector3(), d: new THREE.Vector3() }));
  const saveCfg = () => { S.cfg.mode = S.mode; try { localStorage.setItem('nw_vr', JSON.stringify(S.cfg)); } catch (e) {} };
  /* اهتزاز خفيف بيد وحدة (أو الثنتين) */
  function haptic(hand, v, ms) {
    if (!S.session) return;
    for (const src of S.session.inputSources) { if (hand && hand !== 'both' && src.handedness !== hand) continue; try { const h = src.gamepad && src.gamepad.hapticActuators && src.gamepad.hapticActuators[0]; if (h && h.pulse) h.pulse(v, ms); } catch (e) {} }
  }
  /* 🪟 واجهة النظارة (لوحة القوائم، رسائل البطل، القلوب) */
  const ui = createVrUi({ THREE, ctx, S, api: { setMode: (m, quiet) => setMode(m, quiet), exit: () => exit(), saveCfg, haptic } });
  VR.ui = ui;
  /* ---- ستارة الراحة: حلقة سودا حول طرف النظر وقت الحركة — تتبنى أول جلسة ---- */
  let vig = null, vigMat = null, headG = null;
  function buildVig() {
    if (headG) return;
    const ringG = new THREE.RingGeometry(0.09, 0.6, 48, 2), cols = [];
    for (let i = 0; i < ringG.attributes.position.count; i++) { const r = Math.hypot(ringG.attributes.position.getX(i), ringG.attributes.position.getY(i)); cols.push(0, 0, 0, r < 0.1 ? 0 : 1); }
    ringG.setAttribute('color', new THREE.Float32BufferAttribute(cols, 4));
    vigMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false, toneMapped: false });
    vig = new THREE.Mesh(ringG, vigMat); vig.position.z = -0.2; vig.renderOrder = 1e6 + 10; vig.frustumCulled = false;
    headG = new THREE.Group(); headG.name = 'vrHead'; headG.add(vig); headG.visible = false;
  }
  const viewName = () => (S.mode === 'tp' ? 'طاولة العملاق' : 'من عيون البطل');
  /* أي قائمة أو بطاقة شرح أو إيقاف = اليدين للقائمة (مو للعب) */
  const isModal = () => !!(ctx.guideOn || (ctx.menu && ctx.menu.active()) || ctx.paused);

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
      /* noLag: وقت اللف الناعم ندور حول البطل مباشرة (بدون تأخير يخلي راسك يتأرجح) */
      if (snap || S.noLag) S.rigP = want; else { const k = ease(0.1, dt); S.rigP = { x: S.rigP.x + (want.x - S.rigP.x) * k, y: S.rigP.y + (want.y - S.rigP.y) * k, z: S.rigP.z + (want.z - S.rigP.z) * k }; }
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
  function setMode(m, quiet) {
    S.mode = m; hideHead(m === 'fp'); S.anc.init = false; if (vigMat) vigMat.opacity = 0; S.vig = 0; saveCfg();
    placeRig(true, 0);
    /* من لوحة القائمة: القيمة الجديدة تبان على اللوحة نفسها (بدون رسالة فوقها) */
    if (!quiet && ctx.say) ctx.say(m === 'tp' ? '🥽 الكاميرا: طاولة العملاق (تشوف البطل من فوق ووراه)' : '🥽 الكاميرا: من عيون البطل (لو دخت ارجع للطاولة)');
    label();
  }

  /* ---- كل فريم، قبل المحاكاة: نقرأ الراس واليدات ونحوّلها لإدخال اللعبة ---- */
  VR.pre = (dt, xrf) => {
    if (!VR.on || !S.session) return;
    const ref = renderer.xr.getReferenceSpace();
    try {
      const pose = xrf && xrf.getViewerPose ? xrf.getViewerPose(ref) : null;
      if (pose) { const t = pose.transform, P = t.position, O = t.orientation; S.head.x = P.x; S.head.y = P.y; S.head.z = P.z; S.hq.set(O.x, O.y, O.z, O.w); }
    } catch (e) { /* فقدان التتبع لحظة: نكمّل بآخر وضع */ }
    /* وين تأشّر كل يد (للوحة القوائم): مكانها واتجاهها بمرجع النظارة، ونحوّلها للعالم بعد ما نحط الحامل */
    S.ctl.length = 0;
    if (xrf && xrf.getPose && ref) for (const src of S.session.inputSources) {
      if (!src || !src.targetRaySpace || src.targetRayMode === 'screen' || S.ctl.length >= 4) continue;
      try { const p = xrf.getPose(src.targetRaySpace, ref); if (p) S.ctl.push({ hand: src.handedness === 'left' || src.handedness === 'right' ? src.handedness : 'none', m: p.transform.matrix, src }); } catch (e) {}
    }
    const st = readPads(S.session.inputSources), b = st.btn, E = {};
    for (const k in b) E[k] = b[k] && !S.prev[k];
    S.pads = st.pads;
    /* اهتزاز خفيف باليدين لما تنضرب */
    const hp = ctx.player ? ctx.player.hp : 0; if (S.hp != null && hp < S.hp) { haptic('both', 0.5, 60); S.hitT = S.playT; } S.hp = hp;
    let mv = { mx: 0, my: 0, jumpH: false, rollH: false };
    const modal = isModal();
    if (modal) S.uiIn = { st, E }; /* القائمة/الشرح/النهاية: الأزرار للوحة (vr-ui) */
    else {
      S.uiIn = null;
      if (E.Y) ctx.togglePause(true);
      if (E.Rs) setMode(S.mode === 'tp' ? 'fp' : 'tp');
      for (const k in PRESS) if (E[k]) ctx.vin[PRESS[k]] = (ctx.vin[PRESS[k]] || 0) + 1;
      mv = padsToVirt(st, S.autoFwd);
    }
    /* اللف بالعصا اليمنى (يشتغل حتى بالقائمة عشان تعدّل وقفتك): لفّة ٣٠° أو ٤٥°، أو ناعم مع ستارة الراحة */
    S.turning = 0; let turned = false;
    if (S.cfg.turn === 'smooth') {
      if (st.rx) { const d = -st.rx * VR_CFG.smoothRate * dt; S.yaw += d; ui.snap(d); S.turning = Math.abs(st.rx); S.noLag = true; turned = true; }
    } else {
      S.snapT = Math.max(0, (S.snapT || 0) - dt);
      const sn = S.snapT > 0 ? { turn: 0, armed: S.armed || Math.abs(st.rx) < 0.3 } : snapStep(st.rx, S.armed); S.armed = sn.armed;
      if (sn.turn) { const d = sn.turn * (S.cfg.turn === '45' ? Math.PI / 4 : VR_CFG.snap); S.yaw += d; ui.snap(d); S.snapT = VR_CFG.snapCool; if (S.mode === 'fp') S.vig = Math.max(S.vig, 0.6); placeRig(true, 0); turned = true; }
    }
    if (S.mode === 'tp' && !modal && Math.abs(st.ry) > 0.3 && !turned) { S.dist = Math.max(VR_CFG.minDist, Math.min(VR_CFG.maxDist, S.dist * Math.exp(st.ry * dt * 1.2))); }
    Object.assign(virt, mv); ctx.setVirt(virt);
    S.prev = { ...b };
    /* الحركة بالنسبة لاتجاه راسك: cam.yaw = وين تطالع */
    cam.yaw = S.yaw + yawOfQuat(S.hq.x, S.hq.y, S.hq.z, S.hq.w); cam.lastManual = 1e9; cam.dx = cam.dy = 0;
    syncCam();
  };
  /* ---- بعد كاميرا اللعبة: نحط الحامل، اللوحة، والستارة ---- */
  VR.post = (dt) => {
    if (!VR.on || !S.session) return;
    placeRig(false, dt); S.noLag = false;
    proxy.near = camera.near; proxy.far = camera.far; renderer.xr.updateCamera(proxy); /* cameraAutoUpdate طافي: نحدّث عيون النظارة هنا */
    syncCam();
    if (headG.parent !== scene) scene.add(headG);
    headG.position.copy(camW); headG.quaternion.copy(camQ); headG.updateMatrixWorld(true);
    if (S.mode === 'fp') hideHead(true);
    { /* ستارة الراحة حسب الإعداد: بأول شخص حسب سرعة البطل، وبالطاولة لما المنظر نفسه يتحرك بسرعة، ووقت اللف الناعم */
      const p = ctx.player, v = p ? p.vel : { x: 0, y: 0, z: 0 };
      const want = vignetteWant(S.mode, S.cfg.vig, Math.hypot(v.x, v.z), v.y, S.rigV || 0, S.turning);
      S.vig += (want - S.vig) * ease(0.15, dt); vigMat.opacity = S.vig; vig.visible = S.vig > 0.02; vig.scale.setScalar(1 + (1 - S.vig) * 1.6); }
    /* 🪟 اللوحة والأشعة */
    const n = S.ctl.length, list = [];
    for (let i = 0; i < n; i++) {
      const c = S.ctl[i], r = rays[i]; mtx.fromArray(c.m).premultiply(rig.matrixWorld);
      r.o.setFromMatrixPosition(mtx); r.d.set(-mtx.elements[8], -mtx.elements[9], -mtx.elements[10]).normalize();
      r.hand = c.hand; r.src = c.src; r.trigE = !!(S.uiIn && (c.hand === 'left' ? S.uiIn.E.Lt : c.hand === 'right' ? S.uiIn.E.Rt : false)); list.push(r);
    }
    ui.frame(dt, { head: camW, headYaw: yawOfQuat(camQ.x, camQ.y, camQ.z, camQ.w), rays: list, st: S.uiIn && S.uiIn.st, edges: S.uiIn && S.uiIn.E });
    S.uiIn = null;
    /* ⏳ بعد ٢٠ دقيقة لعب بالنظارة: نقترح استراحة بهدوء (مو وسط قتال: على الأرض وما انضربت آخر ٨ ثواني) */
    if (!isModal()) {
      S.playT += dt; const p = ctx.player;
      if (S.playT > S.breakAt && p && p.onGround && S.playT - S.hitT > 8) { S.breakAt = S.playT + 20 * 60; ctx.say && ctx.say('🥽 صار لك وقت طويل داخل النظارة — وقف شوي، ريّح عيونك واشرب موية، وبعدين كمّل 💧'); }
    }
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
    S.yaw = cam.yaw + Math.PI; S.anc.init = false; S.autoFwd = false; S.prev = {}; S.armed = true; S.hp = null; S.dist = VR_CFG.dist;
    S.head = { x: 0, y: type === 'local' ? 0 : VR_CFG.eye, z: 0 }; S.hq.identity(); S.playT = 0; S.breakAt = 20 * 60; S.hitT = -99; S.ctl.length = 0;
    /* أول جلسة: نبني الستارة واللوحات (قبلها ما فيه ولا صورة ولا شكل) */
    buildVig(); ui.preview(false); ui.attach(scene);
    renderer.xr.cameraAutoUpdate = false; scene.add(rig); scene.add(headG); headG.visible = true;
    perfOn(); VR.on = true; hideHead(S.mode === 'fp'); placeRig(true, 0);
    session.addEventListener('selectstart', onSelStart); session.addEventListener('selectend', onSelEnd); session.addEventListener('visibilitychange', onVis);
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
    /* بالقوائم: النظر = المؤشر، والضغطة تختار الزر اللي تطالعه */
    if (isModal()) { ui.selectSrc(e.inputSource); return; }
    if (held > 550) { S.autoFwd = !S.autoFwd; ctx.say && ctx.say(S.autoFwd ? '🚶 مشي تلقائي: شغّال (يمشي وين تطالع)' : '🚶 مشي تلقائي: طافي'); }
    else ctx.vin.jump = (ctx.vin.jump || 0) + 1;
  }
  /* قائمة النظام بالنظارة (أو شلتها عن راسك): نوقف اللعبة عشان ما تموت وأنت مو شايف */
  function onVis() { const s = S.session; if (s && s.visibilityState && s.visibilityState !== 'visible' && ctx.started && !ctx.paused && !ctx.guideOn) ctx.togglePause(true); }
  function cleanup() {
    if (!VR.on && !S.session) return;
    const s = S.session; S.session = null; VR.on = false;
    try { s && s.removeEventListener('selectstart', onSelStart); s && s.removeEventListener('selectend', onSelEnd); s && s.removeEventListener('visibilitychange', onVis); } catch (e) {}
    renderer.setAnimationLoop(null); renderer.xr.enabled = false;
    renderer.xr.cameraAutoUpdate = true; rig.removeFromParent(); ui.release(); if (headG) { headG.removeFromParent(); headG.visible = false; }
    S.uiIn = null; S.ctl.length = 0;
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
  /* 🔍 معاينة لوحة النظارة بدون نظارة (للفحص والصور): __G.vrUiPreview() / ('help') / (false) */
  try { if (window.__G) window.__G.vrUiPreview = (on = true, opt) => (VR.on ? ui.summary() : ui.preview(on, opt)); } catch (e) {}
  return VR;
}
