// ⏪ «ارجع الوقت» — قدرة عالم «مدينة الساعات» (w19).
// تضغط مطوّل: البطل يرجع على نفس طريقه آخر ٤ ثواني (نحفظ مكانه بالوقت مو بالفريمات: عيّنة كل ١/٣٠ ثانية من وقت اللعبة)،
// ووقت العالم (wt) يرجع معه بنفس السرعة — البندولات والتروس ترجع لورا، وكل شي يبقى متّسق.
// العداد حول الزر ينقص وأنت ترجّع ويتعبّى لحاله بعد ما تتركه. وأثناء الرجوع وبعده بشوي «صدى الماضي» يشتغل (R.echo).
// التحكم: زر «ارجع» باللمس · R أو T بالكيبورد · LT أو ↓ بيد التحكم · زر الترجيع/الأحمر بريموت التلفزيون · زر «ارجع» بيد الجوال.
import * as THREE from 'three';
import { icon } from './icons.js';
import { remote } from './tv.js';

const HIST = 4; /* ثواني التاريخ */
const SR = 1 / 30; /* عيّنة كل ١/٣٠ ثانية من وقت اللعبة */
const RATE = 2; /* الرجوع أسرع مرتين: ٤ ثواني تاريخ = ثانيتين ضغط */
const REFILL = 5; /* العداد يتعبّى كامل بخمس ثواني */
const REFILL_DELAY = 0.6;
export const ECHO = 4; /* «صدى الماضي» يبقى ٤ ثواني بعد ما تترك */
export const ECHO_WARN = 1.2; /* آخر ١٫٢ ثانية: يرمش وينذر */
const OK_ST = { ground: 1, air: 1, roll: 1, attack: 1, spin: 1, slam: 1, wallrun: 1, hurt: 1 };
const CYAN = 0x67e8f9;

const CSS = '#rewFx{position:fixed;inset:0;z-index:8;pointer-events:none;opacity:0;transition:opacity .18s;' +
  'background:radial-gradient(ellipse at 50% 50%,transparent 52%,rgba(56,189,248,.26) 100%),repeating-linear-gradient(0deg,rgba(186,240,255,.05) 0 2px,transparent 2px 5px)}' +
  '#rewFx.on{opacity:1}#rewFx b{position:absolute;top:calc(14px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);display:flex;gap:6px;align-items:center;' +
  'padding:5px 14px;border-radius:99px;background:rgba(6,20,32,.55);border:1px solid rgba(125,211,252,.55);color:#e0f7ff;font:800 14px system-ui,sans-serif;letter-spacing:.02em;text-shadow:0 0 8px rgba(103,232,249,.8)}' +
  '#rewFx b .ic{width:18px;height:18px}' +
  '@media (max-width:640px){#rewFx b{top:calc(74px + env(safe-area-inset-top))}}' +
  '#rewHud{position:fixed;z-index:9;left:50%;bottom:calc(14px + env(safe-area-inset-bottom));transform:translateX(-50%);display:none;align-items:center;gap:8px;padding:6px 12px;border-radius:99px;' +
  'background:rgba(8,14,28,.55);border:1px solid rgba(125,211,252,.35);color:#e0f7ff;font:700 12px system-ui,sans-serif;pointer-events:none}' +
  '#rewHud.on{display:flex}#rewHud .ic{width:18px;height:18px;color:#7dd3fc}#rewHud i{display:block;width:84px;height:6px;border-radius:9px;background:rgba(255,255,255,.14);overflow:hidden}' +
  '#rewHud i u{display:block;height:100%;width:calc(var(--p,1)*100%);background:linear-gradient(90deg,#38bdf8,#a5f3fc);border-radius:9px}#rewHud kbd{font:800 11px system-ui;opacity:.8;border:1px solid rgba(255,255,255,.3);border-radius:5px;padding:0 5px}' +
  '#rewHud.low i u{background:#64748b}#rewHud.call,#rewBtn.call{animation:rewCall .5s infinite alternate}@keyframes rewCall{to{box-shadow:0 0 0 6px rgba(103,232,249,.35),0 0 24px rgba(103,232,249,.8)}}' +
  '#rewBtn.empty{animation:rewNo .3s}@keyframes rewNo{25%{translate:-4px 0}75%{translate:4px 0}}';

export function makeRewind(L, { killY = -40, baseSat = 1.1 } = {}) {
  const R = { wt: 0, on: false, meter: 1, echo: 0, echoBonus: 0, force: false, baseSat, uses: 0, total: 0, onTeleport: null, onStart: null, onEnd: null };
  const H = [], pool = [], P = () => L.player, snd = () => L.snd;
  let nx = null, idle = 9, latch = false, tickT = 0, visT = 0, trailA = 0, falling = 0, lastP = -1, wasFull = true, touchUI = null;
  const held = { touch: false, key: false, pad: false };

  /* ---------- الواجهة: الزر + العداد + تأثير الشاشة ---------- */
  if (!document.getElementById('rewCss')) { const st = document.createElement('style'); st.id = 'rewCss'; st.textContent = CSS; document.head.appendChild(st); }
  const fx = document.createElement('div'); fx.id = 'rewFx'; fx.innerHTML = '<b>' + icon('timeback') + '<span>الوقت يرجع…</span></b>'; document.body.appendChild(fx);
  const hud = document.createElement('div'); hud.id = 'rewHud'; hud.innerHTML = icon('timeback') + '<i><u></u></i><kbd>R</kbd>'; document.body.appendChild(hud);
  const btn = document.getElementById('rewBtn');
  if (btn) btn.innerHTML = icon('timeback') + '<small>ارجع</small><i class="rm"></i>';
  document.body.classList.add('rewmode');
  const setMeterUI = (p) => { const s = p.toFixed(2); if (btn) btn.style.setProperty('--p', s); hud.style.setProperty('--p', s); hud.classList.toggle('low', p < 0.08); };
  setMeterUI(1);

  /* ---------- الإدخال ---------- */
  const isRewKey = (e) => e.code === 'KeyR' || e.code === 'KeyT' || e.code === 'MediaRewind' || e.key === 'MediaRewind' || e.keyCode === 412 || e.keyCode === 403;
  const typing = (e) => { const t = e.target; return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable); };
  const kd = (e) => { if (!L.parked && isRewKey(e) && !typing(e)) { held.key = true; if (e.keyCode === 412 || e.keyCode === 403) e.preventDefault(); } };
  const ku = (e) => { if (isRewKey(e)) { held.key = false; latch = false; } };
  const blur = () => { held.key = held.touch = held.pad = false; latch = false; };
  const pd = (e) => { if (L.parked || L.calm) return; held.touch = true; e.preventDefault(); };
  const pu = () => { held.touch = false; latch = false; };
  addEventListener('keydown', kd); addEventListener('keyup', ku); addEventListener('blur', blur);
  if (btn) { btn.addEventListener('pointerdown', pd); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => btn.addEventListener(n, pu)); }
  let padT = 0;
  const pollPad = () => {
    if (L.calm) return;
    const gp = navigator.getGamepads ? [...navigator.getGamepads()].find(Boolean) : null;
    const B = (i) => !!(gp && gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.4));
    const was = held.pad; held.pad = B(6); if (was && !held.pad) latch = false;
  };
  let remWas = false;
  const wantHeld = () => { const r = !!(remote.on && remote.rewH); if (remWas && !r) latch = false; remWas = r; return held.touch || held.key || held.pad || r || R.force; };

  /* ---------- أثر الشبح: نقاط ضو على الطريق + ٥ أطياف للبطل ---------- */
  const ND = 44, NG = 5;
  const dotM = new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }); /* لون صافي يبان فوق الذهبي (الإضافي كان يبيّض) */ dotM.userData.own = true;
  const dots = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.12, 0), dotM, ND);
  const ghM = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }); ghM.userData.own = true;
  const ghosts = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.27, 1.05, 3, 10), ghM, NG);
  for (const m of [dots, ghosts]) { m.frustumCulled = false; m.visible = false; m.userData.dyn = true; m.userData.nobatch = true; m.renderOrder = 3; L.add(m); }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), pv = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), zero = new THREE.Vector3();

  /* ---------- التاريخ ---------- */
  const take = () => pool.pop() || { t: 0, x: 0, y: 0, z: 0, yaw: 0, g: false };
  const drop = (s) => { if (s) pool.push(s); };
  R.clear = () => { while (H.length) drop(H.pop()); drop(nx); nx = null; };
  const rec = (force) => {
    const p = P(); if (!p) return; let last = H[H.length - 1];
    if (last && Math.hypot(p.pos.x - last.x, p.pos.y - last.y, p.pos.z - last.z) > 4.5) { R.clear(); last = null; if (R.onTeleport) R.onTeleport(); }
    if (!force && last && R.wt - last.t < SR - 1e-6) return;
    const s = take(); s.t = R.wt; s.x = p.pos.x; s.y = p.pos.y; s.z = p.pos.z; s.yaw = p.yaw; s.g = !!(p.onGround || p.state === 'ground'); H.push(s);
    while (H.length && H[0].t < R.wt - HIST) drop(H.shift());
  };
  const canStart = () => {
    const p = P(); return !!(p && !L.cine && !L.dead && !p.inLocker && !p.driving && !p.riding && p.hp > 0 && OK_ST[p.state] && p.pos.y > killY + 1.5 && H.length > 2 && R.meter > 0.04 && !latch);
  };
  const lerpA = (a, b, k) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * k; };
  const begin = () => {
    const p = P(); rec(true); R.on = true; R.uses++; idle = 0; p.timeHold = true;
    fx.classList.add('on'); if (btn) btn.classList.add('down'); if (L.setSat) L.setSat(0.68);
    const s = snd(); if (s && s.ctx) { s.tone(880, 330, 0.45, 'sine', 0.06); s.noise(0.42, 2600, 0.6, 0.03, 'bandpass', 0, 700); }
    if (R.onStart) R.onStart();
  };
  const end = (why) => {
    const p = P(); R.on = false; idle = 0; if (why === 'empty' || why === 'end') latch = true;
    const a = H[H.length - 1];
    if (p) {
      p.timeHold = false; p.state = 'air'; p.onGround = false; p.ground = null;
      if (a && nx && nx.t > a.t) { const k = 1 / (nx.t - a.t); p.vel.set((nx.x - a.x) * k, (nx.y - a.y) * k, (nx.z - a.z) * k); if (p.vel.length() > 12) p.vel.setLength(12); if (a.g) p.vel.y = Math.min(p.vel.y, -0.5); } else p.vel.set(0, -0.5, 0);
    }
    drop(nx); nx = null; rec(true);
    fx.classList.remove('on'); if (btn) btn.classList.remove('down'); if (L.setSat) L.setSat(R.baseSat);
    const s = snd(); if (s && s.ctx) s.tone(330, 620, 0.25, 'sine', 0.045);
    if (R.onEnd) R.onEnd(why);
  };

  /* يتنادى كل خطوة فيزياء (dt ثابت من وقت اللعبة) قبل حركة البطل */
  R.update = (dt) => {
    const p = P(); if (!p) return 0;
    if ((padT -= dt) <= 0) { padT = 1 / 60; pollPad(); }
    const want = wantHeld(); if (!want) latch = false; /* تركت كل الأزرار: تقدر تبدأ من جديد */
    if (!R.on && want && !latch) {
      if (canStart()) begin();
      else if (R.meter <= 0.04 && H.length > 2) { latch = true; if (btn) { btn.classList.remove('empty'); void btn.offsetWidth; btn.classList.add('empty'); } const s = snd(); if (s && s.ctx) s.tone(240, 200, 0.14, 'triangle', 0.045); }
    }
    let dw = dt;
    if (R.on) {
      if (!want) { end('let'); return dt; }
      if (L.cine || p.hp <= 0) { end('stop'); return dt; }
      const d = dt * RATE; R.meter = Math.max(0, R.meter - d / HIST); R.total += d; R.wt -= d; dw = -d;
      R.echo = ECHO + R.echoBonus;
      while (H.length > 1 && H[H.length - 1].t > R.wt) { drop(nx); nx = H.pop(); }
      const a = H[H.length - 1];
      if (!a) { end('end'); return dw; }
      if (a.t > R.wt || !nx) { R.wt = a.t; p.pos.set(a.x, a.y, a.z); p.yaw = a.yaw; end('end'); return dw; }
      {
        const k = (R.wt - a.t) / (nx.t - a.t), ik = 1 / (nx.t - a.t);
        p.pos.set(a.x + (nx.x - a.x) * k, a.y + (nx.y - a.y) * k, a.z + (nx.z - a.z) * k); p.yaw = lerpA(a.yaw, nx.yaw, k);
        p.vel.set((nx.x - a.x) * ik, (nx.y - a.y) * ik, (nx.z - a.z) * ik);
        p.state = a.g && nx.g ? 'ground' : 'air'; p.onGround = a.g && nx.g; p.ground = null;
      }
      if ((tickT -= dt) <= 0) { tickT = 0.11; const s = snd(); if (s && s.ctx) { const hi = (R.uses + Math.round(R.wt * 9)) % 2; s.tone(hi ? 2500 : 2050, (hi ? 2500 : 2050) * 0.97, 0.045, 'sine', 0.03); } }
      if (R.meter <= 0) { end('empty'); return dw; }
    } else {
      R.wt += dt; rec(); idle += dt;
      if (idle > REFILL_DELAY) R.meter = Math.min(1, R.meter + dt / REFILL);
      R.echo = Math.max(0, R.echo - dt);
      if (R.meter >= 1 && !wasFull) { const s = snd(); if (s && s.ctx) s.tone(1568, 0, 0.2, 'sine', 0.025); }
    }
    wasFull = R.meter >= 1;
    falling = !R.on && p.state === 'air' && p.vel.y < -10 && R.meter > 0.15 && H.length > 10 ? falling + dt : 0;
    if ((visT += dt) >= 1 / 60) { R.visual(visT); visT = 0; }
    return dw;
  };

  /* المرئيات مرة كل فريم تقريباً */
  R.visual = (dt) => {
    const want = R.on ? 1 : falling > 0.25 ? 0.5 : 0;
    trailA += (want - trailA) * (1 - Math.pow(1 - (want > trailA ? 0.3 : 0.08), dt * 60));
    const vis = trailA > 0.02 && H.length > 2;
    dots.visible = ghosts.visible = vis;
    if (vis) {
      dotM.opacity = 0.9 * trailA; ghM.opacity = 0.34 * trailA; const n = H.length, now = R.wt;
      for (let i = 0; i < ND; i++) {
        const s = H[Math.min(n - 1, Math.floor((i / ND) * n))], age = now - s.t, k = Math.max(0, 1 - age / HIST);
        pv.set(s.x, s.y + 0.85 + Math.sin(i * 0.9 + now * 6) * 0.04, s.z); sc.setScalar(0.5 + 0.9 * k); q.identity(); dots.setMatrixAt(i, m4.compose(pv, q, sc));
      }
      for (let i = 0; i < NG; i++) {
        const target = now - (i + 1) * (HIST / (NG + 1)); let s = null; for (let j = n - 1; j >= 0; j--) if (H[j].t <= target) { s = H[j]; break; }
        if (!s) { m4.compose(pv.set(0, -999, 0), q.identity(), zero); ghosts.setMatrixAt(i, m4); continue; }
        pv.set(s.x, s.y + 0.82, s.z); q.setFromAxisAngle(up, s.yaw); sc.setScalar(1 - i * 0.07); ghosts.setMatrixAt(i, m4.compose(pv, q, sc));
      }
      dots.instanceMatrix.needsUpdate = true; ghosts.instanceMatrix.needsUpdate = true;
    }
    const pr = Math.round(R.meter * 100) / 100; if (pr !== lastP) { lastP = pr; setMeterUI(R.meter); }
    if (touchUI === null || Math.random() < 0.02) touchUI = !!document.querySelector('#touch.on');
    hud.classList.toggle('on', !touchUI && !L.cine);
    const call = falling > 0.25; if (btn) btn.classList.toggle('call', call); hud.classList.toggle('call', call);
  };

  R.dispose = () => {
    removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('blur', blur);
    if (btn) { btn.removeEventListener('pointerdown', pd); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => btn.removeEventListener(n, pu)); btn.classList.remove('down', 'call', 'empty'); }
    fx.remove(); hud.remove(); document.body.classList.remove('rewmode');
    const p = P(); if (p) p.timeHold = false; R.clear();
  };
  (L.onDispose = L.onDispose || []).push(R.dispose);
  return R;
}
