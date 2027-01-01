/* 🪂 «سماء مدار»: طيران شراعي فوق جزر واقعية، وتنزل بأي مكان يعجبك (الساحة، الفيلا، الشاطئ، مشوار البحر).
   🥽 بالنظارة: تطير وين تطالع. نظرك لتحت ينزّلك ويسرّعك، ولفوق يرفعك. الدنيا ما تلف من نفسها أبداً.
   🎮 باليد: العصا توجّه، RT يسرّع، LT يهدّي. 🌿 تأمّل: الجناح يطير لحاله بجولة حول الجزر.
   الجزر من ../shared/isles، والشاشة والنظارة واليد من ../shared/place.js */
import * as THREE from 'three';
import { Place } from '../shared/place.js';
import { ease, wrapA, clamp, AR } from '../shared/phone-vr.js';
import { Isles } from '../shared/isles/isles.js';
import { Ride } from '../shared/villa/air.js';
import { inShell, travel } from '../shared/vr-shell.js';

const V3 = THREE.Vector3, PI = Math.PI, KEY = 'rahhal_sky';
/* go: باب المكان بالنظارة، url: نفس المكان بالشاشة العادية. الباقي أماكن حلوة تلف حولها */
const D = [
  { id: 'hub', ic: '🪐', nm: 'ساحة مدار', x: 0, z: 0, y: 2, up: 46, r: 120, go: 'hub', url: '/vr/' },
  { id: 'villa', ic: '🏡', nm: 'الفيلا', x: 1180, z: -1580, y: 11, up: 62, r: 130, go: 'villa', url: '/rawqan/villa.html' },
  { id: 'shore', ic: '🏖️', nm: 'شاطئ العريش', x: -420, z: 1365, y: 2, up: 52, r: 130, go: 'shore', url: '/rawqan/villa.html?at=shore' },
  { id: 'drive', ic: '🚗', nm: 'مشوار البحر', x: -1442, z: -240, y: 21, up: 62, r: 150, go: 'drive', url: '/rawqan/villa.html?at=drive' },
  { id: 'rocks', ic: '🗿', nm: 'أعمدة الصخر', x: 60, z: -1400, y: 90, up: 190, r: 300 },
  { id: 'peak', ic: '🏔️', nm: 'القمة', x: 2420, z: 1560, y: 560, up: 260, r: 420 },
  { id: 'cloud', ic: '☁️', nm: 'فوق الغيوم', x: -500, z: -700, y: 800, up: 60, r: 380 },
];
const SPEED = [{ v: 15, nm: 'على مهلك' }, { v: 25, nm: 'رايق' }, { v: 42, nm: 'سريع' }];
/* جولة التأمّل: تمر على أحلى الزوايا وترجع لأولها */
const TOUR = [[150, 55, 260], [60, 60, -260], [10, 62, -820], [73, 44, -1167], [165, 40, -1335, 30], [257, 52, -1503], [560, 90, -1900], [1180, 62, -1790], [1560, 110, -1560], [2150, 190, -820], [2080, 230, 120], [1750, 300, 900], [2000, 420, 1700], [1300, 260, 2050], [450, 120, 1650], [-420, 42, 1240], [-900, 60, 1180], [-1300, 70, 560], [-1390, 62, -200], [-1400, 130, -850], [-900, 330, -1350], [-500, 690, -900], [-200, 560, -100], [60, 220, 420]];

let C = null; try { C = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { C = null; } C = { s: C && SPEED[C.s] ? C.s : 1 };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(C)); } catch (e) { /* */ } };
const F = { h: PI, g: 0, v: 20, vy: 0, roll: 0, turn: 0, to: null, tour: false, ti: 0, orb: 0, near: null, user: 0, out: false, boost: 0, up: 0 }, _f = new V3(), _p = new V3(), _q = new THREE.Quaternion();
const wind = new Ride(0.6, true); let P = null, glider = null, labs = [], lights = null, lamps = null, gullT = 6, ui = 0;
const vr = () => (P.core && P.core.on ? P.core : null), say = (t, ms = 2000) => { const K = vr(); if (K) K.say(t, ms); else P.msg(t, ms); };
const dist = (d) => Math.hypot(d.x - P.pos.x, d.z - P.pos.z), km = (m) => (m < 950 ? AR(Math.max(50, Math.round(m / 50) * 50)) + ' متر' : AR((m / 1000).toFixed(1)).replace('.', '٫') + ' كم');

/* ===== الجناح: قماش ملوّن فوقك وعمود تمسكه قدّامك. ثابت حولك، فعينك ترتاح ===== */
function build() {
  const p = [], c = [], tri = (a, b, d, k) => { p.push(...a, ...b, ...d); for (let i = 0; i < 3; i++) c.push(...k); }, quad = (a, b, d, e, k) => { tri(a, b, d, k); tri(a, d, e, k); };
  const AL = [0.62, 0.63, 0.66], BK = [0.03, 0.03, 0.035], WR = [0.2, 0.2, 0.22], tube = (a, b, r, k, n = 8) => { const A = new V3(...a), B = new V3(...b), z = B.clone().sub(A).normalize(), x = new V3(0, 1, 0).cross(z); if (x.lengthSq() < 0.01) x.set(1, 0, 0); x.normalize(); const y = z.clone().cross(x), q = (o, i) => { const t = (i / n) * 2 * PI; return o.clone().addScaledVector(x, Math.cos(t) * r).addScaledVector(y, Math.sin(t) * r).toArray(); }; for (let i = 0; i < n; i++) quad(q(A, i), q(A, i + 1), q(B, i + 1), q(B, i), k); };
  /* المحاور: قدّام = −z. العمود تحت مستوى النظر وما يغطي المنظر */
  const bar = [0, -0.62, -0.5], ap = [0, 1.25, 0.1]; tube([-0.8, bar[1], bar[2]], [0.8, bar[1], bar[2]], 0.016, AL, 10); for (const s of [-1, 1]) { tube([s * 0.8, bar[1], bar[2]], [0.06 * s, ap[1], ap[2]], 0.015, AL, 10); tube([s * 0.55, bar[1], bar[2]], [s * 0.3, bar[1], bar[2]], 0.021, BK, 10); tube([s * 0.8, bar[1], bar[2]], [s * 3.1, 1.42, 0.25], 0.0012, WR, 4); tube([s * 0.8, bar[1], bar[2]], [0, 1.3, 1.5], 0.0012, WR, 4); }
  tube([0, 1.3, -2.1], [0, 1.28, 1.7], 0.024, AL); for (const s of [-1, 1]) { tube([0, 1.34, -2.1], [s * 4.9, 1.66, 1.15], 0.028, AL); tube([0, 1.3, 0.1], [s * 3.1, 1.46, 0.25], 0.02, AL); }
  /* القماش: شرائح من الوسط للطرف، ألوان غروب */
  const COL = [[0.82, 0.8, 0.74], [0.95, 0.52, 0.1], [0.78, 0.16, 0.07], [0.3, 0.05, 0.12], [0.06, 0.07, 0.16]], N = 10, LE = (t) => [4.9 * t, 1.36 + 0.3 * t + 0.16 * Math.sin(t * PI), -2.1 + 3.25 * t], TE = (t) => [4.9 * t, 1.34 + 0.34 * t, 1.6 - 0.95 * Math.sin(t * PI * 0.62) + 0.45 * t * t], M = (t, k) => { const a = LE(t), b = TE(t); return [a[0], a[1] * (1 - k) + b[1] * k + 0.17 * Math.sin(k * PI) * (1 - t * 0.6), a[2] * (1 - k) + b[2] * k]; };
  for (const s of [-1, 1]) for (let i = 0; i < N; i++) for (let j = 0; j < 4; j++) { const a = M(i / N, j / 4), b = M((i + 1) / N, j / 4), d = M((i + 1) / N, (j + 1) / 4), e = M(i / N, (j + 1) / 4), m = (v) => [v[0] * s, v[1], v[2]]; quad(m(a), m(b), m(d), m(e), COL[Math.min(4, ((i + (j > 2 ? 1 : 0)) / 2) | 0)]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('col', new THREE.Float32BufferAttribute(c, 3)); const I = P.v.C;
  glider = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: I, side: THREE.DoubleSide, fog: false, vertexShader: 'attribute vec3 col; varying vec3 vC, vW; void main(){ vC = col; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'uniform vec3 uSun, uSunC, uTop, uBot; uniform float uExpo, uDim; varying vec3 vC, vW; void main(){ vec3 n = normalize(cross(dFdx(vW), dFdy(vW))), v = normalize(vW - cameraPosition); if (dot(n, v) > 0.) n = -n; float d = dot(n, uSun); float cl = step(.02, max(vC.r, max(vC.g, vC.b)) - .0); vec3 l = uSunC * (max(d, 0.) + max(-d, 0.) * .55) + mix(uBot, uTop, n.y * .5 + .5) * 1.15; vec3 h = normalize(uSun - v); float s = pow(max(dot(n, h), 0.), 60.) * .5; gl_FragColor = vec4((vC * l + uSunC * s * .35) * uExpo * uDim, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
  glider.frustumCulled = false; glider.renderOrder = 20; glider.rotation.order = 'YXZ'; P.S.add(glider);
  /* لوحات الأسماء فوق كل مكان: تطالعها وتروح لها */
  for (const d of D) {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 192; const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.375), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false, fog: false })); m.renderOrder = 64; m.frustumCulled = false; P.S.add(m); labs.push({ d, m, cv, t, txt: '', hov: 0 });
  }
  /* خط النور: كرات مضيئة تدلّك على وجهتك. وبالليل أنوار الأماكن وفوانيس تطفو */
  const pts = (n, sz) => { const g = new THREE.BufferGeometry(), a = new THREE.BufferAttribute(new Float32Array(n * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('ip', a); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { uS: { value: sz }, uC: { value: new V3(1, 0.8, 0.5) }, uA: { value: 0 }, uPx: { value: 800 } }, vertexShader: 'attribute vec4 ip; uniform float uS, uPx; varying float vA; void main(){ vec4 v = viewMatrix * vec4(ip.xyz, 1.); gl_Position = projectionMatrix * v; float s = uS * uPx / max(-v.z, 1.); vA = ip.w * min(1., s / 3.) * min(1., s / 3.); gl_PointSize = clamp(s, 3., 220.); }', fragmentShader: 'uniform vec3 uC; uniform float uA; varying float vA; void main(){ float r = length(gl_PointCoord - .5) * 2., a = exp(-r * r * 5.) * .55 + exp(-r * r * 60.) * 1.4; gl_FragColor = vec4(uC * a * uA * vA * (1. - smoothstep(.8, 1., r)), 1.); }', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })); m.frustumCulled = false; m.renderOrder = 63; P.S.add(m); return { m, a, U: m.material.uniforms }; };
  lights = pts(26, 5.5); lamps = pts(76, 7); lamps.U.uC.value.set(1, 0.62, 0.28); let s = 77; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; lamps.L = [[0, 9, 0, 3.2], [1180, 15, -1566, 3.6], [1172, 14, -1571, 2.2], [1190, 13, -1573, 1.6], [-417, 3, 1380, 2.2], [-427, 4, 1383, 1.5]]; for (let i = lamps.L.length; i < 76; i++) { const a = r() * 6.28, d = 60 + r() * 520; lamps.L.push([Math.cos(a) * d + (i % 2 ? -380 : 0), 20 + r() * 220, Math.sin(a) * d + (i % 2 ? 1150 : 0), 0.45 + r() * 0.5]); }
}
function label(L, k) {
  const near = dist(L.d) < L.d.r * 2.6, txt = k ? (L.d.go && near ? 'انزل هنا' : 'طر لها') : km(dist(L.d)), key = txt + k; if (key === L.txt) return; L.txt = key; const g = L.cv.getContext('2d'); g.clearRect(0, 0, 512, 192); g.fillStyle = k ? 'rgba(40,28,14,.9)' : 'rgba(8,12,22,.72)'; g.beginPath(); g.roundRect(6, 6, 500, 180, 44); g.fill(); g.lineWidth = k ? 7 : 3; g.strokeStyle = k ? '#ffd9a0' : 'rgba(255,255,255,.28)'; g.stroke(); g.textAlign = 'center'; g.direction = 'rtl'; g.fillStyle = '#fff'; g.font = '800 62px "IBM Plex Sans Arabic",system-ui,Tahoma,sans-serif'; g.fillText(L.d.ic + ' ' + L.d.nm, 256, 82, 470); g.fillStyle = k ? '#ffd9a0' : 'rgba(255,255,255,.82)'; g.font = '700 48px "IBM Plex Sans Arabic",system-ui,Tahoma,sans-serif'; g.fillText(txt, 256, 150, 470); L.t.needsUpdate = true;
}

/* ===== الطيران ===== */
function course(d, quiet) { F.to = d; F.tour = false; F.orb = 0; F.user = 0; lights.t = 0; ui = 9; const K = vr(), y = Math.atan2(d.x - P.pos.x, d.z - P.pos.z); if (K && Math.abs(wrapA(y - K.hy)) > 0.9) K.face(y, () => { F.h = y; }); if (!quiet) say(d.ic + ' طايرين لـ' + d.nm, 2200); }
function free() { if (!F.to && !F.tour) return; F.to = null; F.tour = false; ui = 9; }
function land(d) { const K = vr(); if (F.gone) return; F.gone = true; if (K || inShell()) { if (K) K.travel(d.go); else travel(d.go); return; } P.fEl.classList.add('on'); setTimeout(() => { location.href = d.url; }, 380); setTimeout(() => { F.gone = false; P.fEl.classList.remove('on'); }, 6000); }
function pick(d) { if (d.go && dist(d) < d.r * 2.6) land(d); else course(d); }
const speed = (i) => { C.s = (i + SPEED.length) % SPEED.length; save(); ui = 9; say('💨 ' + SPEED[C.s].nm, 1500); };
function tour(on) { F.tour = on; F.to = null; if (on) { let b = 0, bd = 1e9; TOUR.forEach((w, i) => { const d = Math.hypot(w[0] - P.pos.x, w[2] - P.pos.z); if (d < bd) { bd = d; b = i; } }); F.ti = (b + 1) % TOUR.length; } ui = 9; }

function tick(Pl, dt, cam) {
  const K = vr(), I = P.v, pd = window.Pad, r = P.pr, top = K && K.top(), p = P.pos; cam.getWorldDirection(_f); const gh = Math.atan2(_f.x, _f.z), gp = Math.asin(clamp(_f.y, -1, 1));
  /* الجناح حولك: يميل مع اللفّة، والأفق ثابت */
  glider.position.copy(cam.position); F.gy = K ? F.h + PI : P.yaw; glider.rotation.set(clamp(F.g, -0.5, 0.4) * 0.45, F.gy, F.roll); glider.visible = true;
  const auto = !!(F.to || F.tour), sx = top ? 0 : r.lx || 0, sy = top ? 0 : r.ly || 0, D2 = P.K, kx = K ? 0 : (D2.KeyD || D2.ArrowRight ? 1 : 0) - (D2.KeyA || D2.ArrowLeft ? 1 : 0); let want = F.h, pit = 0, lim = 0.6, tgtY = null, calm = false;
  const bst = (!top && pd && pd.using && !pd.helpOn && pd.down(7) ? 1 : 0) + (D2.ShiftLeft || D2.Space ? 1 : 0), brk = !top && pd && pd.using && !pd.helpOn && pd.down(6) ? 1 : 0; F.boost += ((bst ? 1 : brk ? -0.55 : 0) - F.boost) * ease(1.6, dt);
  if (auto && (Math.hypot(sx, sy) > 0.45 || kx)) { F.user += dt; if (F.user > 0.35) { free(); say('🎮 القيادة معك', 1400); } } else F.user = 0;
  if (F.to) {
    const d = F.to, dx = d.x - p.x, dz = d.z - p.z, l = Math.hypot(dx, dz), R = d.r; tgtY = d.y + d.up; if (l > R * 1.5) { want = Math.atan2(dx, dz); tgtY = Math.max(tgtY, Math.min(260, 40 + l * 0.12)); lights.on = 1; } else { /* وصلنا: نلف حول المكان على مهلنا */ if (!F.orb) { F.orb = Math.sign(Math.sin(F.h) * dz - Math.cos(F.h) * dx) || 1; say(d.go ? (K ? '⬇️ ' + d.nm + ' تحتك. طالع اسمه وتنزل' : '⬇️ وصلنا ' + d.nm + '. اضغط «انزل»') : d.ic + ' ' + d.nm, 4200); ui = 9; } want = Math.atan2(dx, dz) + F.orb * clamp(PI / 2 + (R - l) / R * 1.1, 0.4, 2.4); }
  } else if (F.tour) { const w = TOUR[F.ti], dx = w[0] - p.x, dz = w[2] - p.z; want = Math.atan2(dx, dz); tgtY = w[1]; if (Math.hypot(dx, dz) < (w[3] || 130)) F.ti = (F.ti + 1) % TOUR.length; lim = 0.28; calm = true; }
  else if (K) { /* بالنظارة: تطير وين تطالع، بلفّة هادية. نظرة ورا ما تغيّر طريقك */ const e = wrapA(gh - F.h), a = Math.abs(e); want = F.h + (a < 0.1 || a > 2 ? 0 : e - Math.sign(e) * 0.1) + sx * -0.9; pit = Math.abs(gp) < 0.1 ? 0 : gp - Math.sign(gp) * 0.1; if (Math.abs(sy) > 0.2) pit = clamp(pit - sy * 0.5, -0.9, 0.7); }
  else { if (Math.abs(sx) > 0.12 || kx) P.yaw -= (sx + kx) * 1.05 * dt; if (Math.abs(sy) > 0.12) P.pit = clamp(P.pit - sy * 0.8 * dt, -1.1, 0.9); want = gh; pit = Math.abs(gp + 0.06) < 0.05 ? 0 : gp + 0.06; lim = 1.5; }
  /* برّا الجزر؟ نلف لك على مهلنا ونرجّعك */
  const far = Math.hypot(p.x, p.z); if (far > 3900 && !auto) { want = Math.atan2(-p.x, -p.z); lim = 0.5; if (!F.out) { F.out = true; say('🧭 نرجع للجزر', 2200); } } else if (far < 3500) F.out = false;
  const e = wrapA(want - F.h), rt = clamp(e * (calm ? 0.55 : 1.3), -lim, lim); F.turn += (rt - F.turn) * ease(calm ? 1.2 : 3.2, dt); F.h = wrapA(F.h + F.turn * dt); F.roll += (clamp(F.turn * 0.85, -0.55, 0.55) - F.roll) * ease(3, dt);
  if (tgtY != null) pit = clamp((tgtY - p.y) / 190, -0.35, 0.3); F.g += (clamp(pit * 1.15, -0.95, 0.62) - F.g) * ease(calm ? 0.8 : 2.4, dt);
  const base = SPEED[C.s].v, dive = Math.max(0, -Math.sin(F.g)) * 34, vt = clamp((base + dive) * (1 - Math.max(0, Math.sin(F.g)) * 0.45) * (1 + F.boost * 1.5) * (F.to && !F.orb ? 1 + clamp((dist(F.to) - F.to.r * 2.2) / 900, 0, 1) * 1.1 : 1) * (1 - 0.5 * F.up), 7, 110); F.v += (vt - F.v) * ease(vt > F.v ? 0.9 : 0.6, dt);
  const fx = Math.sin(F.h), fz = Math.cos(F.h), ch = Math.cos(F.g); let vy = Math.sin(F.g) * F.v, need = -99; const cr = F.to || F.tour ? 24 : 11; /* جبل قدّام؟ نرتفع من بدري وبهدوء */ for (let i = 0; i < 7; i++) { const tt = 0.45 + i * 0.75, s = F.v * (tt - 0.45); need = Math.max(need, (I.ground(p.x + fx * s, p.z + fz * s, p.y) + cr - p.y) / tt); } if (need > vy) vy = Math.min(need, 34); F.up += (clamp((need - 14) / 16, 0, 1) - F.up) * ease(2.5, dt); if (p.y > 930) vy = Math.min(vy, (930 - p.y) * 0.5); F.vy += (vy - F.vy) * ease(3.5, dt);
  p.x += fx * ch * F.v * dt; p.z += fz * ch * F.v * dt; p.y += F.vy * dt; const gr = I.ground(p.x, p.z, p.y) + 5; if (p.y < gr) { p.y += (gr - p.y) * ease(8, dt); if (F.vy < 0) F.vy = 0; }
  const cl = Math.max(6, p.y - gr + 5); P.flow = clamp((F.v / cl - 0.35) / 1.3, 0, 0.75);
  /* بالشاشة العادية: وهو يطير لحاله، الكاميرا تتبع الجناح لو ما لمست */
  if (!K && auto && P.idle > 1.6) { const o = F.to && F.orb ? F.to : null, wy = o ? Math.atan2(o.x - p.x, o.z - p.z) : F.h, wp = o ? clamp(Math.atan2(o.y + o.up * 0.15 - p.y, Math.hypot(o.x - p.x, o.z - p.z)), -0.8, 0.5) * 0.8 : clamp(F.g * 0.5 - 0.1, -0.4, 0.2); P.yaw += wrapA(wy - PI - P.yaw) * ease(0.9, dt); P.pit += (wp - P.pit) * ease(0.7, dt); }
  I.flock(dt, cam.position, F.h, F.v); sky(dt, cam, K, gh);
  if (!P.ac) wind.ac = null; wind.v = 0.6 * (P.air.v / 0.7); wind.set(4 + F.v * 0.62); if ((gullT -= dt) < 0) { gullT = 9 + Math.random() * 16; if (p.y < 260) wind.gull(Math.random() * 1.4 - 0.7); }
  if (pd && pd.using && F.v > 52 && !F.rb) { F.rb = 1; pd.rumble(0.05, 0.22, 180); } else if (F.v < 44) F.rb = 0;
  if ((ui += dt) > 0.5) { ui = 0; cards(); }
}
/* اللوحات وخط النور والفوانيس */
function sky(dt, cam, K, gh) {
  const c = cam.position, n = P.v.k === 'night', t = P.v.t; F.near = null; let nd = 1e9;
  for (const L of labs) {
    const d = L.d, l = Math.hypot(d.x - c.x, d.z - c.z), y = Math.max(d.y + d.up * 0.75, c.y * 0.35 + d.y), D3 = Math.hypot(l, y - c.y), m = L.m, sel = L.hov > 0 || F.to === d; L.hov = Math.max(0, L.hov - dt * 4); if (d.go && l < d.r * 2.6 && l < nd) { nd = l; F.near = d; }
    L.y = y; L.D = D3; m.position.set(d.x, y, d.z); m.quaternion.copy(cam.quaternion); if (K) { _p.set(d.x - c.x, 0, d.z - c.z).normalize(); m.quaternion.setFromAxisAngle(_f.set(0, 1, 0), Math.atan2(-_p.x, -_p.z)); } const s = clamp(D3, 30, 2600) * (K ? 0.2 : innerWidth < innerHeight ? 0.26 : 0.205) * (sel ? 1.12 : 1) * (D3 > 1400 ? 1 - Math.min(0.35, (D3 - 1400) / 6000) : 1); m.scale.set(s, s, 1); const a = clamp((D3 - 55) / 50, 0, 1) * (P.calm ? 0 : 1) * (K && P.idle > 9 && !sel ? 0.25 : 1); m.material.opacity += (a - m.material.opacity) * ease(4, dt); m.visible = m.material.opacity > 0.02;
  }
  if ((lights.q = (lights.q || 0) + 1) % 12 === 0) for (const L of labs) label(L, L.hov > 0 ? 1 : 0);
  const on = F.to && Math.hypot(F.to.x - c.x, F.to.z - c.z) > F.to.r * 1.4, px = K ? 620 : innerHeight * 0.75 * P.R.getPixelRatio(), q = ease(2, dt); lights.U.uPx.value = lamps.U.uPx.value = px; lights.U.uA.value += ((on ? 1 : 0) - lights.U.uA.value) * q; lights.m.visible = lights.U.uA.value > 0.02;
  if (lights.m.visible && F.to) { const d = F.to, dx = d.x - c.x, dz = d.z - c.z, l = Math.hypot(dx, dz), st = 62, ph = (F.v * t) % st; for (let i = 0; i < 26; i++) { const s = 70 + i * st - ((lights.s = (lights.s || 0) + (i ? 0 : F.v * dt)) % st), k = s / l, y = c.y - 4 + (d.y + d.up - c.y) * Math.min(1, k) + Math.sin(t * 1.1 + i) * 1.2, x = c.x + dx * k, z = c.z + dz * k; lights.a.setXYZW(i, x, Math.max(y, P.v.ground(x, z) + 9), z, k > 1 ? 0 : Math.min(1, s / 120) * (1 - i / 30)); } lights.a.needsUpdate = true; }
  lamps.U.uA.value += ((n ? 1 : P.v.k === 'sunset' ? 0.35 : 0) - lamps.U.uA.value) * q; lamps.m.visible = lamps.U.uA.value > 0.02; if (lamps.m.visible) { lamps.L.forEach((b, i) => { const f = i > 5, y = f ? 16 + ((b[1] + t * (0.9 + (i % 5) * 0.2)) % 260) : b[1]; lamps.a.setXYZW(i, b[0] + (f ? Math.sin(t * 0.1 + i) * 9 : 0), y, b[2] + (f ? Math.cos(t * 0.08 + i * 2) * 9 : 0), b[3] * (f ? Math.min(1, (y - 16) / 20) * Math.min(1, (276 - y) / 60) * (0.8 + 0.2 * Math.sin(t * 5 + i * 3)) : 1)); }); lamps.a.needsUpdate = true; }
}
const T = { k: 'go', id: '', d: 12, dw: 1, o: null };
function look(o, d) { let b = null, bd = 0.085; for (const L of labs) { if (!L.m.visible || L.m.material.opacity < 0.2) continue; _p.set(L.d.x - o.x, L.y - o.y, L.d.z - o.z).normalize(); const a = Math.acos(clamp(_p.dot(d), -1, 1)); if (a < bd) { bd = a; b = L; } } if (!b) return null; b.hov = 1; if (b.txt.slice(-1) !== '1') label(b, 1); T.id = b.d.id; T.o = b.d; T.d = 8; return T; }
function cards() { if (!P || !P.cd) return; for (const d of D) { const b = P.cd[d.id]; if (!b) continue; const nr = d.go && dist(d) < d.r * 2.6, t = nr ? '⬇️ انزل هنا' : F.to === d ? 'طايرين لها…' : km(dist(d)); if (b.lastChild.textContent !== t) b.lastChild.textContent = t; b.classList.toggle('on', F.to === d || !!(nr && F.near === d)); } const s = P.cd.spd; if (s) s.lastChild.textContent = SPEED[C.s].nm; const q = P.cd.auto; if (q) { q.lastChild.textContent = F.tour ? 'شغّالة' : 'تطير لحالها'; q.classList.toggle('on', F.tour); } }

const step = (k) => { const i = D.indexOf(F.to); course(D[i < 0 ? (k > 0 ? 0 : D.length - 1) : (i + k + D.length) % D.length]); };
const o = {
  site: 'isles', title: '🪂 سماء مدار', world: (c) => new Isles(c), clip: [0.3, 9500], fixed: true, noMarks: true, shellId: 'rahhal', home: inShell() ? '/vr/' : /[?&]from=worlds(&|$)/.test(location.search) ? '../ninja-worlds/' : './', start: { x: 130, z: 560, yaw: 0.12, pit: -0.06, eye: 0.01 }, spots: [], push: (p) => p,
  cards: [...D.map((d) => ({ id: d.id, ic: d.ic, nm: d.nm, sub: '', go: () => pick(d) })), { id: 'auto', ic: '🧭', nm: 'الجولة', sub: 'تطير لحالها', go: () => { tour(!F.tour); say(F.tour ? '🧭 خذ راحتك، الجناح يعرف الطريق' : '🎮 القيادة معك', 2000); } }, { id: 'spd', ic: '💨', nm: 'السرعة', sub: SPEED[C.s].nm, go: () => speed(C.s + 1) }],
  built: (Pl) => { P = Pl; P.pos.y = 72; F.h = wrapA(0.12 + PI); build(); }, tick, look, fire: (g) => pick(g.o), next: step, sel: () => { if (F.near) land(F.near); else P.core.menu(); },
  near: (p) => ({ sea: clamp(1 - (p.y - 8) / 170, 0.05, 0.9), in: 0, fire: 0, pan: 0 }), sound: (ac) => { wind.start(ac); },
  tour: (Pl, on) => { if (on === F.auto) return; F.auto = on; if (on && !F.to && !F.tour) { F.byRest = true; tour(true); } else if (!on && F.byRest) { F.byRest = false; if (F.tour) free(); } },
  lName: 'توجّه الجناح', padKeys: [['RT', 'أسرع'], ['LT', 'أهدى'], ['A', 'انزل بالمكان القريب']], padA: () => { if (F.near) land(F.near); else if (F.to || F.tour) { free(); say('🎮 القيادة معك', 1400); } else tour(true); },
  padHit: (n) => { if (n === 0 && F.near && !P.core.top()) { land(F.near); return true; } return false; },
  hint: (g) => (g.k === 'go' ? (g.o.go && dist(g.o) < g.o.r * 2.6 ? '⬇️ انزل: ' : '🪂 طر لـ') + g.o.nm : ''),
  rows: () => [{ k: 'go:dest', t: '📍 وين نطير؟' }, { k: 'au', t: F.tour ? '🎮 أقود أنا' : '🧭 الجولة' }, { k: 'tm', t: '🌇 الوقت' }],
  menuRows: () => [[{ k: 'go:dest', t: '📍 وين نطير؟' }, { k: 'au', t: F.tour ? '🎮 أقود أنا' : '🧭 الجولة' }], [{ k: 'spd', t: '💨 ' + SPEED[C.s].nm }, ...(F.near ? [{ k: 'ld', t: '⬇️ انزل: ' + F.near.nm }] : [])]],
  pages: { dest: (K) => { const r = []; for (let i = 0; i < D.length; i += 2) r.push(D.slice(i, i + 2).map((d) => ({ k: 'to:' + d.id, t: d.ic + ' ' + d.nm, on: F.to === d }))); return { title: '📍 وين نطير؟', rows: [...r, K.bk()], d: 1.35, down: 0.12 }; } },
  act: (k) => { const K = P.core; if (k === 'au') { const on = !F.tour; K.shut(); if (on) { tour(true); const w = TOUR[F.ti], y = Math.atan2(w[0] - P.pos.x, w[2] - P.pos.z); if (Math.abs(wrapA(y - K.hy)) > 0.9) K.face(y, () => { F.h = y; }); } else free(); K.say(on ? '🧭 خذ راحتك، الجناح يعرف الطريق' : '🎮 تطير وين تطالع', 2200); return true; } if (k === 'spd') { speed(C.s + 1); return true; } if (k === 'ld') { if (F.near) land(F.near); return true; } if (k.startsWith('to:')) { const d = D.find((x) => x.id === k.slice(3)); K.shut(); if (d) course(d); return true; } return false; },
  ready: (Pl, K) => { F.h = K.hy; F.to = null; F.tour = false; K.say('🪂 سماء مدار', 2400); setTimeout(() => K.on && K.once('sky', 'تطير وين تطالع. لتحت تنزل وتسرع، ولفوق ترتفع', 7500), 3200); },
};
window.__place = new Place(o); window.__F = F;
window.__place.start();
