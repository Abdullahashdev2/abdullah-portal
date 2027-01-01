// 🙃 «اقلب» — قدرة عالم «سوق الأحلام المقلوب» (w20).
// السوق نسختين حقيقيتين وواقفتين: «سوق الأرض» (A، عند x≈0) و«سوق السما» (B، بعيد عند x≈XC). كل وحدة تبان للثانية مقلوبة فوقها
// (نسخة مرآة للرسم بس، بدون تصادم). القلبة = دوران ١٨٠° حول خط أفقي بين السوقين: M(x,y,z) = (XC − x, YH − y, z).
// M يرجّع نفسه (M(M(p)) = p)، فالصورة اللي تشوفها فوقك هي بالضبط المكان اللي بتوصله.
// القلبة: البطل «يطيح لفوق» والكاميرا تلف معه (والبطل يلف معها = يبقى ثابت بالشاشة والعالم هو اللي يلف)،
// وبنص الطريق بالضبط ننقله للجهة الثانية — الصورة نفسها بالضبط، فالنقلة ما تبان — ويكمّل لين يوقف على الأرض.
// فيزياء البطل ما تتغيّر: نوقفها (timeHold) أثناء القلبة بس، ونحرّكه على طريق محسوب، وبعدها كل شي عادي.
// قبل ما يقلب نتأكد: فيه أرض بالجهة الثانية، وجسمك مو داخل شي هناك، وما فوقك سقف هنا. وإلا الزر يهتز ويقول ليش.
// حلقة مضيئة فوقك (على الأرض المقلوبة) توريك وين بتوقف — تبان بس لما القلبة ممكنة.
// التحكم: نفس زر قدرة العالم (#rewBtn) · R أو T بالكيبورد · LT أو ↓ بيد التحكم · زر الترجيع بريموت التلفزيون · بيد الجوال.
import * as THREE from 'three';
import { icon } from './icons.js';
import { remote } from './tv.js';
import { H, R as PR } from './player.js';

/* أوقات القلبة (ثواني من وقت اللعبة): الطول حسب المسافة، وبعدها راحة قصيرة */
export const FLIP = { tMin: 0.75, tMax: 1.35, perM: 0.05, base: 0.62, cd: 0.45 };
const OK_ST = { ground: 1, air: 1, roll: 1, attack: 1, spin: 1, slam: 1, wallrun: 1, wallup: 1 };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2); /* بطيء بالبداية والنهاية، سريع بالنص */
const sm = (k) => k * k * (3 - 2 * k);

const CSS = '#flipFx{position:fixed;inset:0;z-index:8;pointer-events:none;opacity:0;transition:opacity .2s;' +
  'background:radial-gradient(ellipse at 50% 50%,transparent 45%,rgba(167,139,250,.34) 100%),radial-gradient(circle at 30% 20%,rgba(255,255,255,.08) 0 2px,transparent 3px),radial-gradient(circle at 70% 75%,rgba(255,255,255,.07) 0 2px,transparent 3px)}' +
  '#flipFx.on{opacity:1}' +
  '#flipHud{position:fixed;z-index:9;left:50%;bottom:calc(14px + env(safe-area-inset-bottom));transform:translateX(-50%);display:none;align-items:center;gap:8px;padding:6px 12px;border-radius:99px;' +
  'background:rgba(20,12,40,.55);border:1px solid rgba(196,181,253,.4);color:#f3e8ff;font:700 12px system-ui,sans-serif;pointer-events:none}' +
  '#flipHud.on{display:flex}#flipHud .ic{width:18px;height:18px;color:#c4b5fd}#flipHud kbd{font:800 11px system-ui;opacity:.8;border:1px solid rgba(255,255,255,.3);border-radius:5px;padding:0 5px}@media (pointer:coarse){#flipHud{display:none}}' +
  '#flipHud.no{opacity:.5}body.flipmode #rewBtn{--c:196,181,253}body.flipmode #rewBtn.no{opacity:.45}' +
  'body.flipmode #rewBtn.ready,#flipHud.ready{animation:flipGlow 1.4s ease-in-out infinite alternate}@keyframes flipGlow{to{box-shadow:0 0 0 4px rgba(196,181,253,.28),0 0 22px rgba(196,181,253,.7)}}' +
  'body.flipmode #rewBtn.nope,#flipHud.nope{animation:flipNo .3s}@keyframes flipNo{25%{translate:-4px 0}75%{translate:4px 0}}';

export function makeFlip(L, { xc, yh, killY = -30 } = {}) {
  const F = { on: false, t: 0, T: 1, uses: 0, cdT: 0, ready: false, pl: null, swapped: false, side: 'A', onSide: null, onFlip: null, onRefuse: null, lock: false };
  const P = () => L.player, snd = () => L.snd;
  F.sideOf = (x) => (x > xc / 2 ? 'B' : 'A');
  /* M: نفس النقطة بالجهة الثانية (للرسم والحسابات) */
  F.map = (v, out = new THREE.Vector3()) => out.set(xc - v.x, yh - v.y, v.z);

  /* ---------- الواجهة ---------- */
  if (!document.getElementById('flipCss')) { const st = document.createElement('style'); st.id = 'flipCss'; st.textContent = CSS; document.head.appendChild(st); }
  const fx = document.createElement('div'); fx.id = 'flipFx'; document.body.appendChild(fx);
  const hud = document.createElement('div'); hud.id = 'flipHud'; hud.innerHTML = icon('flip') + '<span>اقلب</span><kbd>R</kbd>'; document.body.appendChild(hud);
  const btn = document.getElementById('rewBtn');
  const aria0 = btn && btn.getAttribute('aria-label');
  if (btn) { btn.innerHTML = icon('flip') + '<small>اقلب</small>'; btn.setAttribute('aria-label', 'اقلب'); }
  document.body.classList.add('rewmode', 'flipmode');
  const nope = () => { for (const e of [btn, hud]) if (e) { e.classList.remove('nope'); void e.offsetWidth; e.classList.add('nope'); } };

  /* ---------- الإدخال (ضغطة وحدة = قلبة وحدة) ---------- */
  let queued = false, padWas = false, remWas = false, touchUI = null;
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

  /* ---------- الحساب: وين توقف بالجهة الثانية؟ ---------- */
  const col = (x, z, r) => { const out = []; for (const b of L.nearR(x, z, r + 1)) if (b.active && x + r > b.min.x && x - r < b.max.x && z + r > b.min.z && z - r < b.max.z) out.push(b); return out; };
  F.plan = () => {
    const p = P(); if (!p) return { err: 'off' };
    const x = p.pos.x, y = p.pos.y, z = p.pos.z, x2 = xc - x, s2 = yh - y - H, r = PR * 0.9;
    let land = -1e9, gb = null;
    for (const b of col(x2, z, r)) {
      if (b.max.y > s2 + 0.08 && b.min.y < s2 + H - 0.05) return { err: 'inside' };
      if (b.max.y <= s2 + 0.08 && b.max.y > land) { land = b.max.y; gb = b; }
    }
    if (land < killY + 2) return { err: 'void' };
    const D = Math.max(0, s2 - land), top = y + H + D;
    for (const b of col(x, z, r)) if (b.min.y >= y + H - 0.3 && b.min.y < top) return { err: 'roof' };
    return { x, y, z, x2, s2, land, D, gb, c0: gb.center.clone() };
  };
  const canStart = () => { const p = P(); return !!(p && !L.cine && !L.dead && !F.lock && !p.inLocker && !p.driving && !p.riding && p.hp > 0 && OK_ST[p.state] && !p.timeHold && F.cdT <= 0); };

  /* ---------- الحلقة اللي توريك وين بتوقف (على الأرض المقلوبة فوقك) ---------- */
  const ringM = new THREE.MeshBasicMaterial({ color: 0xe9d5ff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, blending: THREE.AdditiveBlending }); ringM.userData.own = true;
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.62, 40).rotateX(Math.PI / 2), ringM);
  const dotM = ringM.clone(); dotM.userData.own = true;
  const dot = new THREE.Mesh(new THREE.CircleGeometry(0.2, 20).rotateX(Math.PI / 2), dotM); ring.add(dot);
  for (const m of [ring]) { m.frustumCulled = false; m.userData.dyn = true; m.userData.nobatch = true; m.userData.noMirror = true; m.renderOrder = 5; L.add(m); }
  let planT = 0, ringA = 0, ringY = 0;
  const preview = (dt) => {
    if ((planT -= dt) <= 0) {
      planT = 0.1; const ok = canStart(), pl = ok ? F.plan() : null; F.ready = !!(pl && !pl.err);
      if (F.ready) { ringY = yh - pl.land - 0.03; ring.position.set(pl.x, ringY, pl.z); }
      if (btn) { btn.classList.toggle('ready', F.ready); btn.classList.toggle('no', !F.ready && !F.on); }
      hud.classList.toggle('ready', F.ready); hud.classList.toggle('no', !F.ready && !F.on);
    }
    const p = P(); if (F.ready && p) ring.position.set(p.pos.x, ringY, p.pos.z);
    ringA += ((F.ready ? 1 : 0) - ringA) * (1 - Math.pow(0.001, dt));
    ringM.opacity = 0.75 * ringA; dotM.opacity = 0.4 * ringA * (0.6 + 0.4 * Math.sin(L.t * 5)); ring.visible = ringA > 0.02;
    ring.scale.setScalar(1 + 0.08 * Math.sin(L.t * 3));
  };

  /* ---------- الكاميرا والبطل وقت القلبة ---------- */
  const last = new THREE.Vector3(), cen = new THREE.Vector3(), dir = new THREE.Vector3(), cam0 = { yaw: 0, pitch: 0.3, dist: 6 };
  /* وضع الكاميرا عند k (٠…١): قبل النص بالجهة الأولى، وبعده بالثانية (الصورة نفسها عند النص بالضبط) */
  const pose = (k) => {
    const e = ease(k), roll = Math.PI * e;
    if (!F.swapped) return { yaw: cam0.yaw, pitch: cam0.pitch, roll };
    const u = sm(clamp((k - 0.5) / 0.5, 0, 1));
    return { yaw: -cam0.yaw, pitch: -cam0.pitch + 2 * cam0.pitch * u, roll: roll - Math.PI };
  };
  const setDir = (q) => dir.set(-Math.sin(q.yaw) * Math.cos(q.pitch), Math.sin(q.pitch), -Math.cos(q.yaw) * Math.cos(q.pitch));
  const camFn = (dt, camera) => {
    const p = P(); if (!p || !F.on) return false;
    const q = pose(clamp(F.t / F.T, 0, 1)); setDir(q);
    cen.set(p.pos.x, p.pos.y + H * 0.5, p.pos.z);
    camera.up.set(0, 1, 0); camera.position.copy(cen).addScaledVector(dir, cam0.dist); camera.lookAt(cen); camera.rotateZ(q.roll);
    return true;
  };
  const heroRoll = () => {
    const p = P(); if (!p) return;
    const q = pose(clamp(F.t / F.T, 0, 1)); setDir(q);
    const r = p.visRoll || (p.visRoll = { ax: new THREE.Vector3(), a: 0, c: new THREE.Vector3() });
    r.ax.copy(dir); r.a = q.roll; r.c.set(p.pos.x, p.pos.y + H * 0.5, p.pos.z);
  };

  const start = (pl) => {
    const p = P(), c = L.cam || {};
    F.on = true; F.t = 0; F.T = clamp(FLIP.base + pl.D * FLIP.perM, FLIP.tMin, FLIP.tMax); F.pl = pl; F.swapped = false; F.uses++;
    p.timeHold = true; p.state = 'air'; p.onGround = false; p.ground = null; p.vel.set(0, 0, 0); p.lastWall = null;
    cam0.yaw = Number.isFinite(c.yaw) ? c.yaw : p.yaw + Math.PI; cam0.pitch = clamp(Number.isFinite(c.pitch) ? c.pitch : 0.3, 0.05, 0.6); cam0.dist = clamp(c.dist || 6, 3.6, 7.2);
    L.camFn = camFn; fx.classList.add('on'); if (btn) btn.classList.add('down'); ring.visible = false; ringA = 0; F.ready = false;
    const s = snd(); if (s && s.ctx) { s.tone(392, 784, F.T * 0.5, 'sine', 0.06); s.tone(587, 1175, F.T * 0.5, 'triangle', 0.025, 0.05); s.noise(F.T * 0.9, 1800, 0.5, 0.025, 'bandpass', 0, 3200); }
    last.copy(p.pos); heroRoll();
  };
  const swap = () => {
    const p = P(), pl = F.pl; F.swapped = true;
    p.yaw = -p.yaw; F.side = F.sideOf(pl.x2);
    if (F.onSide) F.onSide(F.side);
    const s = snd(); if (s && s.ctx) { s.tone(1568, 1568, 0.5, 'sine', 0.03); s.tone(2093, 2093, 0.6, 'sine', 0.018, 0.08); }
  };
  const finish = () => {
    const p = P(), pl = F.pl, c = L.cam;
    F.on = false; F.cdT = FLIP.cd; p.timeHold = false; p.visRoll = null; p.state = 'air'; p.onGround = false; p.ground = null;
    p.pos.set(pl.x2 + pl.gb.center.x - pl.c0.x, pl.gb.max.y + 0.02, pl.z + pl.gb.center.z - pl.c0.z); p.vel.set(0, -1, 0);
    if (L.camFn === camFn) L.camFn = null;
    if (c) { c.yaw = -cam0.yaw; c.pitch = cam0.pitch; c.dist = cam0.dist; if (c.target) c.target.set(p.pos.x, p.pos.y + 1.5, p.pos.z); }
    fx.classList.remove('on'); if (btn) btn.classList.remove('down');
    const s = snd(); if (s && s.ctx) s.tone(523, 392, 0.22, 'sine', 0.05);
    if (L.emit) L.emit(new THREE.Vector3(p.pos.x, p.pos.y + 0.2, p.pos.z), { color: 0xe9d5ff, count: 18, speed: 3.5, flat: true, life: 0.5, size: 0.22, grav: 0 });
    if (F.onFlip) F.onFlip(F.side);
  };
  /* لو صار شي وقطع القلبة (رجوع للنقطة، مشهد…): نرجّع كل شي طبيعي */
  F.cancel = () => {
    if (!F.on) return; const p = P(); F.on = false; F.cdT = FLIP.cd;
    if (p) { p.timeHold = false; p.visRoll = null; }
    if (L.camFn === camFn) L.camFn = null; fx.classList.remove('on'); if (btn) btn.classList.remove('down');
    if (p) F.side = F.sideOf(p.pos.x);
  };
  const why = { inside: 'فوقك شي يسد بالجهة الثانية — تحرّك شوي', void: 'ما فيه أرض فوقك بالجهة الثانية — لما تشوف الحلقة المضيئة فوقك، اقلب', roof: 'فوقك سقف — اطلع من تحته وبعدين اقلب', off: '' };

  /* يتنادى مرة كل فريم (من L.anim) */
  F.update = (dt) => {
    const p = P(); if (!p) return;
    poll(); F.cdT = Math.max(0, F.cdT - dt);
    if (F.on) {
      if (L.cine || p.hp <= 0 || !p.timeHold || p.pos.distanceToSquared(last) > 0.25) { F.cancel(); return; } /* رجع لنقطة الحفظ أو مشهد = نوقف القلبة */
      F.t += dt; const k = clamp(F.t / F.T, 0, 1), e = ease(k), pl = F.pl;
      if (!F.swapped && k >= 0.5) swap();
      /* لو الأرض اللي بتوقف عليها تتحرك (قارب الفوانيس): نلحقها (وبالجهة الأولى نفس الحركة بالمرآة) */
      const dx = pl.gb.center.x - pl.c0.x, dz = pl.gb.center.z - pl.c0.z, dy = pl.gb.max.y - pl.land;
      if (!F.swapped) { p.pos.set(pl.x - dx, pl.y + (pl.D - dy) * e, pl.z + dz); p.vel.set(0, 6, 0); } else { p.pos.set(pl.x2 + dx, pl.s2 - (pl.D - dy) * e, pl.z + dz); p.vel.set(0, -6, 0); }
      last.copy(p.pos); heroRoll();
      if (k >= 1) finish();
      queued = false; return;
    }
    if (p.visRoll) p.visRoll = null;
    F.side = F.sideOf(p.pos.x);
    if (queued) {
      queued = false;
      if (canStart()) { const pl = F.plan(); if (!pl.err) start(pl); else { nope(); const s = snd(); if (s && s.ctx) s.tone(240, 200, 0.14, 'triangle', 0.045); if (F.onRefuse) F.onRefuse(pl.err, why[pl.err] || ''); } }
      else if (F.cdT <= 0 && !p.timeHold) nope();
    }
    preview(dt);
    if (touchUI === null || Math.random() < 0.02) touchUI = !!document.querySelector('#touch.on');
    hud.classList.toggle('on', !touchUI && !L.cine);
  };

  F.dispose = () => {
    removeEventListener('keydown', kd);
    if (btn) { btn.removeEventListener('pointerdown', pd); btn.classList.remove('down', 'ready', 'no', 'nope'); if (aria0) btn.setAttribute('aria-label', aria0); }
    fx.remove(); hud.remove(); document.body.classList.remove('rewmode', 'flipmode');
    const p = P(); if (p) { p.timeHold = false; p.visRoll = null; }
  };
  (L.onDispose = L.onDispose || []).push(F.dispose);
  return F;
}
