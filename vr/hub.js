/* 🪐 ساحة «مدار»: تراس حجر فوق البحر، وكل قوس باب يوديك لعالم والنظارة على راسك.
   الباب نفسه شبّاك حقيقي: تشوف العالم وراه وتتغيّر الزاوية وأنت تتحرك. المكان والضوء من ../apps/shared/villa، والتحكم من ../apps/shared/place.js */
import * as THREE from 'three';
import { Place } from '../apps/shared/place.js';
import { ease, wrapA, clamp } from '../apps/shared/phone-vr.js';
import { allDoors, inShell, travel } from '../apps/shared/vr-shell.js';

const V3 = THREE.Vector3, PI = Math.PI, RD = 6.3, HS = 1.85, W2 = 0.82, FR = 0.2; /* نفس مقاسات الأقواس بـ tools/villa/hub.py */
const ANG = [-66, -33, 0, 33, 66], COL = [[0.45, 0.85, 0.95], [1, 0.66, 0.28], [0.3, 0.66, 1], [0.62, 0.46, 1], [1, 0.58, 0.46]];
/* الأربع أبواب المعروفة لها أماكنها، والقوس الخامس (أول اليسار) لأي باب زيادة محفوظ بجوالك. ولو فاضي يبقى مفتوح على البحر */
const D = allDoors(), SLOT = { rahhal: 1, worlds: 2, rawqan: 3, villa: 4 }, doors = []; D.forEach((a) => { const s = SLOT[a.id] != null ? SLOT[a.id] : 0; if (!doors[s]) doors[s] = a; });
const TL = new THREE.TextureLoader(), tex = (u) => new Promise((ok) => TL.load(u, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.anisotropy = 4; ok(t); }, undefined, () => ok(null)));

const DV = 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
/* شبّاك بعمق: نمدّ خط النظر لصورة العالم المعلّقة ورا القوس بمترات */
const DF = `uniform sampler2D uT; uniform vec3 uC, uX, uN, uCol; uniform float uH, uDz, uHas, uTime; varying vec3 vW;
void main(){ vec3 q = vW - uC; float u = dot(q, uX), y = vW.y; float e = y < ${HS.toFixed(2)} ? ${W2.toFixed(2)} - abs(u) : ${W2.toFixed(2)} - length(vec2(u, y - ${HS.toFixed(2)})); e = max(e, 0.);
  vec3 d = vW - cameraPosition; float f = dot(d, uN); vec3 p = vW + d * (uDz / max(f, .08)) - uC; vec2 s = vec2(dot(p, uX), p.y - 1.5); vec2 k = s / vec2(1.42 + uDz * .12, 1.89 + uDz * .16) * .5 + .5; k.y = clamp(k.y, .002, .998);
  vec3 c = mix(uCol * (.10 + .25 * k.y), texture2D(uT, k).rgb, uHas); float mist = .5 + .5 * sin(y * 2.1 - uTime * .7 + u * 1.7) * sin(u * 3.1 + uTime * .43);
  c *= .86 + .32 * uH; c += uCol * (exp(-e * 15.) * (.9 + 1.5 * uH) + exp(-e * 3.4) * .16 * (.6 + .4 * mist) + uH * .03);
  gl_FragColor = vec4(c, 1.); #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`.replace('1.); #include', '1.);\n  #include');
const METAL = `uniform vec3 uBase; uniform float uGlow, uPl; uniform sampler2D uRf; uniform float uExpo; varying vec3 vW, vN, vO;
vec3 rf(vec3 d, float l){ vec2 u = vec2(atan(d.x, -d.z) * .15915494 + .5, asin(clamp(d.y, -1., 1.)) * .31830989 + .5); vec3 c = textureLod(uRf, u, l).rgb; return c * c * c * 12.; }
void main(){ vec3 N = normalize(vN), V = normalize(cameraPosition - vW), R = reflect(-V, N); R.y += 1e-4; float f = pow(1. - max(dot(N, V), 0.), 5.); vec3 c = rf(R, 2.2) * mix(uBase, vec3(1.), f) + uBase * rf(N, 6.) * .35;
  if (uPl > 0.) { float y = vO.y, w = sin(y * 21. + sin(vO.x * 5. + uPl) * .9 + uPl) * .5 + .5, k = sin(y * 47. + vO.z * 3.) * .5 + .5; vec3 b = mix(uBase, uBase * vec3(.55, .5, .62) + .08, w * .7 + k * .2); vec3 L = normalize(vec3(0., 6.4, -.6) - vW); c = b * (max(dot(N, L), 0.) * vec3(1.9, 1.45, 1.) + rf(N, 6.) * 1.3) + vec3(1., .8, .6) * f * .25; }
  c += uBase * uGlow; gl_FragColor = vec4(c * uExpo, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const dir = (i) => { const a = (ANG[i] * PI) / 180; return [Math.sin(a), -Math.cos(a), Math.cos(a), Math.sin(a)]; };
const U = []; let hov = -1, sel = -1, rings = null, glow = null, enter = null;

function doorMat(m) {
  const q = /^door(\d)$/.exec(m.n); if (!q) return null; const i = +q[1], a = doors[i], [sx, cz, rx, rz] = dir(i); if (!a) return new THREE.MeshBasicMaterial({ visible: false });
  const u = (U[i] = { uT: { value: null }, uC: { value: new V3(sx * RD, 0, cz * RD) }, uX: { value: new V3(rx, 0, rz) }, uN: { value: new V3(sx, 0, cz) }, uCol: { value: new THREE.Color(...COL[i]) }, uH: { value: 0 }, uDz: { value: 2.6 }, uHas: { value: 0 }, uTime: { value: 0 } });
  tex(a.art || '/vr/d-' + (/^x/.test(a.id) ? 'x' : a.id) + '.webp').then((t) => { if (!t) return; u.uT.value = t; u.uHas.value = 1; }); return new THREE.ShaderMaterial({ uniforms: u, vertexShader: DV, fragmentShader: DF, side: THREE.DoubleSide, fog: false });
}
/* لوحة الاسم فوق كل قوس */
function sign(a, i) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d'); g.textAlign = 'center'; g.direction = 'rtl'; const F1 = '800 104px "IBM Plex Sans Arabic",system-ui,Tahoma,sans-serif', F2 = '600 58px "IBM Plex Sans Arabic",system-ui,Tahoma,sans-serif'; g.font = F1; let w = g.measureText(a.nm).width; if (a.sub) { g.font = F2; w = Math.max(w, g.measureText(a.sub).width); } w = Math.min(1016, w + 96); /* لوحة غامقة ورا الاسم: ينقري على السما الفاتحة */ g.fillStyle = 'rgba(14,20,40,.72)'; g.beginPath(); if (g.roundRect) g.roundRect(512 - w / 2, 6, w, a.sub ? 240 : 158, 54); else g.rect(512 - w / 2, 6, w, a.sub ? 240 : 158); g.fill(); g.fillStyle = '#fff6e6'; g.font = F1; g.fillText(a.nm, 512, 118, 980); if (a.sub) { g.font = '600 58px "IBM Plex Sans Arabic",system-ui,Tahoma,sans-serif'; g.fillStyle = 'rgba(255,240,215,.86)'; g.fillText(a.sub, 512, 206, 980); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.575), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false })), [sx, cz] = dir(i); m.position.set(sx * (RD - 0.1), HS + W2 + FR + 0.4, cz * (RD - 0.1)); m.lookAt(0, 1.9, 0); m.renderOrder = 62; return m;
}
function built(P) {
  const S = P.S, V = P.v; doors.forEach((a, i) => { if (a) S.add(sign(a, i)); });
  /* حلقات نحاس وكواكب فوق الساحة: تدور على مهلها */
  const mt = (b, gl, pl) => new THREE.ShaderMaterial({ uniforms: { uBase: { value: new THREE.Color(...b) }, uGlow: { value: gl || 0 }, uPl: { value: pl || 0 }, uRf: V.Z.T.uRf, uExpo: V.C.uExpo }, vertexShader: 'varying vec3 vW, vN, vO; void main(){ vO = normalize(position); vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: METAL, fog: false });
  const br = mt([0.78, 0.55, 0.26]); rings = []; const G = new THREE.Group(); G.position.set(0, 6.4, -0.6);
  [[2.1, 0.022, 0.5, 0.2, 0.11, [0.95, 0.72, 0.5], 0.19], [3.3, 0.026, -0.36, 1.3, -0.07, [0.42, 0.62, 0.86], 0.27], [4.7, 0.03, 0.3, 2.5, 0.045, [0.72, 0.5, 0.62], 0.34]].forEach(([r, w, tx, tz, sp, col, pr]) => { const g = new THREE.Group(); g.rotation.set(tx, tz, 0, 'YXZ'); const a = new THREE.Mesh(new THREE.TorusGeometry(r, w, 10, 120), br); a.rotation.x = PI / 2; const s = new THREE.Group(), p = new THREE.Mesh(new THREE.SphereGeometry(pr, 32, 20), mt(col, 0.02, r)); p.position.x = r; s.add(p); g.add(a, s); G.add(g); rings.push([s, sp]); });
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 32, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 2.5, 1.5) })); G.add(orb); S.add(G);
  /* نور على الأرض قدّام الباب اللي تطالعه */
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,.75)'); gr.addColorStop(0.5, 'rgba(255,255,255,.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
  glow = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 })); glow.position.y = 0.16; glow.renderOrder = 41; S.add(glow);
}
const T = { k: 'dr', id: '', d: 5, dw: 1, o: null }, _p = new V3();
/* وين يقطع نظرك الأقواس؟ (القوس كله هدف، واسع وسهل) */
function look(o, d) {
  let b = -1, bt = 1e9; for (let i = 0; i < 5; i++) { if (!doors[i]) continue; const [sx, cz, rx, rz] = dir(i), n = d.x * sx + d.z * cz; if (Math.abs(n) < 0.05) continue; const t = ((sx * RD - o.x) * sx + (cz * RD - o.z) * cz) / n; if (t < 0.1 || t > bt) continue; _p.copy(o).addScaledVector(d, t); const u = (_p.x - sx * RD) * rx + (_p.z - cz * RD) * rz; if (Math.abs(u) < 1.15 && _p.y > -0.1 && _p.y < 3.6) { b = i; bt = t; } }
  hov = b; if (b < 0) return null; T.id = String(b); T.d = clamp(bt - 0.2, 0.8, 8); T.o = doors[b]; T.i = b; return T;
}
/* ندخل الباب: بالنظارة ينتقل الإطار كله، وبالشاشة العادية نمشي له وتفتح صفحته */
function go(i, P) {
  const a = doors[i]; if (!a || enter) return; const K = P.core && P.core.on ? P.core : null; enter = { i, t: 0 }; if (window.Pad) window.Pad.rumble(0.3, 0.5, 120);
  if (K) { K.say(a.ic + ' ' + a.nm, 2500); P.dm = 1; P.wait(() => K.dk0 < 0.05, 1.5).then(() => { if (K.on) K.travel(a.id); enter = null; P.dm = 0; }); return; }
  const [sx, cz] = dir(i); P.rest(true); P.mEl.classList.remove('on'); P.spot = null; P.go2 = null; const fx = P.pos.x, fz = P.pos.z, y0 = P.yaw, y1 = Math.atan2(-(sx * RD - fx), -(cz * RD - fz)), t0 = performance.now();
  const f = () => { const k = Math.min(1, (performance.now() - t0) / 950), e = k * k * (3 - 2 * k); P.yaw = y0 + wrapA(y1 - y0) * Math.min(1, e * 1.6); P.pit *= 0.9; P.pos.x = fx + (sx * (RD - 0.9) - fx) * e; P.pos.z = fz + (cz * (RD - 0.9) - fz) * e; if (k > 0.72) P.fEl.classList.add('on'); if (k < 1 && P.on) { requestAnimationFrame(f); return; } setTimeout(() => { location.href = a.url; }, 120); }; f(); setTimeout(() => { if (!document.hidden) location.href = a.url; }, 2600);
  addEventListener('pageshow', () => { enter = null; P.fEl.classList.remove('on'); P.rest(false); P.barSet(true); P.goSpot(SP[0], true); }, { once: true });
}
/* اليد: LB/RB تختار باب، وA تدخله. الباب المختار يضوي واسمه يطلع، وبدون ما نلف راسك */
function next(d, P) {
  const A = doors.map((a, i) => (a ? i : -1)).filter((i) => i >= 0); let n = A.indexOf(sel >= 0 ? sel : hov); n = n < 0 ? (d > 0 ? 0 : A.length - 1) : (n + d + A.length) % A.length; sel = A[n]; const a = doors[sel], K = P.core && P.core.on ? P.core : null; P.idle = 0;
  if (K) { K.tick('nav'); K.say(a.ic + ' ' + a.nm + (K.padOn() ? '   A تدخل' : '   ⏯ تدخل'), 2600); } else { const y = -(ANG[sel] * PI) / 180; P.aimY = y; P.msg(a.ic + ' ' + a.nm + '. A تدخل', 2200); } P.selT = 6;
}
const SP = [
  { nm: 'وسط الساحة', ic: '🪐', x: 0, z: 0.9, yaw: 0 }, { nm: 'المقعد', ic: '🛋️', x: -3.6, z: 3.95, yaw: -0.55, eye: 1.2, my: 0.56 }, { nm: 'طرف البحر', ic: '🌊', x: 1.9, z: -4.7, yaw: 0.1 }, { nm: 'تحت النخل', ic: '🌴', x: 3.9, z: 3.6, yaw: 0.75, eye: 1.2, my: 0.56 },
];
/* الأرض دائرة: ما تطيح، والمقاعد والأقواس ما تدخلها. توصل عند الباب = تدخل */
function push(p) {
  const r = Math.hypot(p.x, p.z), a = Math.atan2(p.x, -p.z), dg = (a * 180) / PI; let m = 7.2; if (Math.abs(dg) > 104) m = 4.65; if (r > m) { p.x *= m / r; p.z *= m / r; }
  for (let i = 0; i < 5; i++) { const [sx, cz, rx, rz] = dir(i); for (const s of [-1, 1]) { const x = sx * RD + rx * s * (W2 + 0.1), z = cz * RD + rz * s * (W2 + 0.1), q = Math.hypot(p.x - x, p.z - z); if (q < 0.42 && q > 1e-4) { p.x = x + ((p.x - x) / q) * 0.42; p.z = z + ((p.z - z) / q) * 0.42; } } } return p;
}
const cards = doors.map((a, i) => (a ? { id: a.id, ic: a.ic, nm: a.nm, sub: a.sub || '', i, go: (P) => go(i, P) } : null)).filter(Boolean).sort((a, b) => [3, 2, 1, 4, 0].indexOf(a.i) - [3, 2, 1, 4, 0].indexOf(b.i));
const place = (window.__place = new Place({
  site: 'hub', shellId: 'hub', title: '🪐 مدار', home: '/', start: SP[0], spots: SP, push, cards, special: doorMat, built, look, next,
  near: () => ({ sea: 0.9, in: 0, fire: 0, pan: 0 }), hint: (g) => '⏯ ادخل ' + g.o.nm, fire: (g, P) => go(g.i, P), sel: (P) => { if (sel >= 0 && P.selT > 0) go(sel, P); else P.core.menu(); }, padA: (P) => { if (sel >= 0 && P.selT > 0) go(sel, P); else { const g = look(P.cam.position, new V3(0, 0, -1).applyQuaternion(P.cam.quaternion)); if (g) go(g.i, P); } },
  padKeys: [['A', 'تدخل الباب اللي تطالعه']], padHit: (n, P) => { if (n === 0 && sel >= 0 && P.selT > 0) { go(sel, P); return true; } return false; },
  rows: () => cards.slice(0, 3).map((c) => ({ k: 'dr:' + c.i, t: c.ic + ' ' + c.nm })), act: (k, P) => { if (k.startsWith('dr:')) { P.core.shut(); go(+k.slice(3), P); return true; } return false; },
  menuRows: () => { const r = []; for (let i = 0; i < cards.length; i += 2) r.push(cards.slice(i, i + 2).map((c) => ({ k: 'dr:' + c.i, t: c.ic + ' ' + c.nm }))); return r; },
  ready: (P, K) => { K.say('🪐 أهلاً بمدار', 2400); setTimeout(() => K.on && K.once('hub', 'طالع أي باب ثانيتين وتدخله. أو امشِ له بيدك', 7000), 3200); },
  tick: (P, dt, cam) => {
    P.selT = Math.max(0, (P.selT || 0) - dt); if (!P.selT) sel = -1; if (P.aimY != null) { const d = wrapA(P.aimY - P.yaw); P.yaw += d * ease(4, dt); if (Math.abs(d) < 0.01 || P.idle < dt) P.aimY = Math.abs(d) < 0.01 ? null : P.aimY; } if (!(P.core && P.core.on)) { _q.set(0, 0, -1).applyQuaternion(cam.quaternion); look(cam.position, _q); }
    const h = enter ? enter.i : P.selT > 0 ? sel : hov; for (let i = 0; i < 5; i++) { const u = U[i]; if (!u) continue; u.uTime.value = P.t; u.uH.value += ((h === i ? 1 : 0) - u.uH.value) * ease(6, dt); u.uDz.value += ((h === i ? 1.7 : 2.6) - u.uDz.value) * ease(3, dt); }
    for (const [s, v] of rings) s.rotation.y = P.t * v; if (h >= 0) { const [sx, cz] = dir(h); glow.position.x = sx * (RD - 1.5); glow.position.z = cz * (RD - 1.5); glow.material.color.setRGB(...COL[h]); } glow.material.opacity += ((h >= 0 ? 0.42 : 0) - glow.material.opacity) * ease(6, dt);
    /* مشيت لين الباب؟ ادخل */
    if (!enter && P.spd > 0.15) for (let i = 0; i < 5; i++) { if (!doors[i]) continue; const [sx, cz, rx, rz] = dir(i), q = P.pos.x * sx + P.pos.z * cz, u = P.pos.x * rx + P.pos.z * rz; if (q > RD - 0.35 && q < RD + 0.4 && Math.abs(u) < 0.6) { go(i, P); break; } }
  },
}));
const _q = new V3();
if (!inShell() && /[?&]vrgo=1/.test(location.search)) history.replaceState(null, '', location.pathname);
place.start();
