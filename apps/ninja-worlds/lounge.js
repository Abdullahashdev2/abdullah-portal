// «مساحتنا» — نسخة تجريبية مخفية (ما لها زر ولا خبر ولا ذكر في الواجهة).
// غرفة خاصة لشخصين بمكان يختارونه (ليل، غرفة معيشة، بحر، مشوار بالسيارة): يحطون فيها نور وكنبة وشاشة كبيرة ونباتات وقهوة، يتكلمون بصوت عالي الجودة
// (WebRTC / Opus)، ويشوفون فيديو مع بعض (رابط مباشر أو يوتيوب بمزامنة، أو مشاركة شاشة/تبويب).
// الدخول: ?lounge في الرابط، أو كلمة السر في «كلمة سر» (مخزّنة كبصمة، مو نص).
// الربط بنفس طريقة اللعب مع صديق (PeerJS) لكن برقم غرفة طويل عشوائي (~١٢٨ بت) ما ينخمّن، وصاحب المساحة يسمح أو يرفض.
import * as THREE from 'three';
import { mergeGeometries } from '../saeq-albatal/lib/utils/BufferGeometryUtils.js';
import { buildHero, blendPose, BASE } from './hero.js';
import { textSprite, glowSprite } from './fx.js';
import { icon } from './icons.js';
import { TV_W, TV_H, TV_Y, ScreenFx, bezelGeo, BEZEL_MAT, screenGeo } from './lounge-screen.js';
import { FLOOR_D, gapOf, steer, keepOut, trackV, follow } from './lounge-near.js';
import { dressAvatar, applyLook, cleanLook, HUG_AT, KISS_AT, HUG_PAIR, KISS_PAIR, HAND_N, Life, NetBuf, Hearts, Gyro, Pad, holdPoint, cleanGest, GEST, pic, STYLES, STYLE_N, HAIR, SKIN, BED_TOP, LIE1, LIE2 } from './lounge-presence.js';
import { PadRoom, PAD_CSS } from './lounge-pad.js';
import { FaceCam, FaceHolo, blankVideoTrack, tuneFaceSender } from './lounge-face.js';
import { WebView, WEB_CSS, routeAddress, cleanWebUrl, cleanSites, siteName, wic } from './lounge-web.js';
import { CloudLink, CLOUD_CSS } from './lounge-cloud.js';
import { VoiceFx, VOX, VOX_K, voxName, myVox } from './lounge-voice.js';
import { SoundDesk, AUDIO_CSS, micCons } from './lounge-audio.js';
import { Steady, STEADY_CSS } from './lounge-steady.js';
import * as DM from './devmode.js';
import { ExprCam, packExpr, cleanExpr } from './lounge-expr.js';
import { Venue, PLACES, PLACE_K, CAR_ID, SUN_ID, placeOf } from './lounge-places.js';
import { LoungeSky, SKY, SKY_K, skyKey } from './lounge-sky.js';
import { LaughEar } from './lounge-laugh.js';
import { RealBody, composeReal, cleanReal, PEOPLE, OUTFITS, outfitName, overSwap, RIM } from './lounge-real.js';
import { myFace, faceObj, faceChunks, FaceRx } from './lounge-myface.js';
import { Wardrobe } from './lounge-wardrobe.js';
import { PhoneVR, vrLoad } from './lounge-vr.js';
import { autoGo, inShell } from '../shared/vr-shell.js';
import { Talk, TALK_CSS, TALK_HTML } from './lounge-talk.js';
import { nestTick } from './lounge-seat.js';
import { VoiceLips } from '../shared/lips/lips.js';
import { ZONE_N, cleanTouch, startTouch, tickTouch, touchSide, pickZone } from './lounge-touch.js';
import { FilmNight } from './lounge-film.js';
import { Blanket } from './lounge-blanket.js';
import { ownerOk, pwMake, pwCheck, pwShape, pwWait, PW_MIN, newKey, invMake, invCheck, invFrom, INV_DAYS, gatePass, normPw as gNorm } from './lounge-lock.js';
/* الضمّة والبوسة بالثواني */
const HUG_LEN = 16, KISS_LEN = 9;

const V3 = THREE.Vector3, _hp = new THREE.Vector3();
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const num = (v, a, b, d = 0) => { v = Number(v); return Number.isFinite(v) ? clamp(v, a, b) : d; };
const r2 = (v) => Math.round(v * 100) / 100;
const ease = (k, dt) => 1 - Math.exp(-k * dt);
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const wrapA = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
const loadScript = (src, ready) => new Promise((res, rej) => { if (ready && ready()) return res(); const s = document.createElement('script'); s.src = src; s.onload = () => res(); s.onerror = rej; document.head.appendChild(s); });
const cleanName = (s) => String(s || '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);
const cleanCol = (c, d = '#7dd3fc') => (/^#[0-9a-f]{6}$/i.test(String(c)) ? String(c) : d);

/* ---------- كلمة السر: نقارن بصمة، مو نص ---------- */
const norm = (s) => String(s || '').normalize('NFKC').trim().toLowerCase().replace(/[\u064B-\u0652\u0640\s]/g, '').replace(/[٠-٩]/g, (d) => d.charCodeAt(0) - 0x660).replace(/[۰-۹]/g, (d) => d.charCodeAt(0) - 0x6f0);
const fnv = (s) => { let x = 0x811c9dc5; for (const c of norm(s)) { x ^= c.codePointAt(0); x = Math.imul(x, 0x01000193) >>> 0; } return x.toString(36); };
const KEYH = ['1jrvxu6', '1qfti3b'];
export function tryKey(v) { if (!KEYH.includes(fnv(v))) return false; openLounge(); return true; }

/* ---------- الغرفة ---------- */
const ABC = 'abcdefghjkmnpqrstuvwxyz23456789';
const newRoom = () => { const a = new Uint8Array(26); crypto.getRandomValues(a); return Array.from(a, (b) => ABC[b % 31]).join(''); };
const roomFrom = (s) => { s = String(s || '').trim(); const m = s.match(/[?&]lounge=([a-z2-9]{16,32})/i); const id = (m ? m[1] : s).toLowerCase(); return /^[a-z2-9]{16,32}$/.test(id) ? id : ''; };
const PRE = 'nwl-';
/* للاختبار المحلي فقط: خادم ربط على هذا الجهاز (localhost) — ما نقبل أي خادم خارجي من الرابط */
function peerOpts() {
  const m = (new URLSearchParams(location.search).get('ps') || '').match(/^(localhost|127\.0\.0\.1):(\d{2,5})$/);
  if (m) return { debug: 0, host: m[1], port: +m[2], path: '/', secure: false, config: { iceServers: [] } };
  return { debug: 0 };
}
const SKEY = 'nw_lounge';
/* كلمة سر تثبيت الصوت: الأرقام العربية والإنجليزية سوا، وتنحفظ بصمتها بس (PBKDF2) */
const normPw = (s) => String(s || '').normalize('NFC').replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x6f0));
const lkHash = async (pw, salt) => { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(normPw(pw)), 'PBKDF2', false, ['deriveBits']); return DM.b64u(new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 150000, hash: 'SHA-256' }, k, 256))); };
const lkOk = (l) => !!(l && typeof l === 'object' && VOX_K.includes(l.k) && l.k !== 'off' && typeof l.s === 'string' && typeof l.h === 'string' && l.s.length <= 64 && l.h.length <= 128);
const loadS = () => { try { return JSON.parse(localStorage.getItem(SKEY)) || {}; } catch (e) { return {}; } };
const AR = (n) => String(n).replace(/[0-9]/g, (c) => '٠١٢٣٤٥٦٧٨٩'[c]).replace('.', '٫');
const COLS = ['#fbbf24', '#7dd3fc', '#f472b6', '#a78bfa', '#34d399', '#fb7185'];

/* ---------- صوت Opus بجودة عالية: نعدّل الـSDP (معدل ٩٦ كيلوبت، تصحيح أخطاء، بدون قطع للصمت) ---------- */
export function opusHQ(sdp) {
  const m = sdp.match(/a=rtpmap:(\d+) opus\/48000/i); if (!m) return sdp;
  const pt = m[1], want = { maxaveragebitrate: '96000', useinbandfec: '1', usedtx: '0', stereo: '0', 'sprop-stereo': '0', maxplaybackrate: '48000', minptime: '10' };
  const re = new RegExp('a=fmtp:' + pt + ' ([^\\r\\n]*)');
  const mk = (cur) => { const o = {}; String(cur || '').split(';').forEach((kv) => { const [k, v] = kv.split('='); if (k && k.trim()) o[k.trim()] = (v || '').trim(); }); Object.assign(o, want); return Object.entries(o).map(([k, v]) => k + '=' + v).join(';'); };
  if (re.test(sdp)) return sdp.replace(re, (l, p) => 'a=fmtp:' + pt + ' ' + mk(p));
  return sdp.replace(new RegExp('(a=rtpmap:' + pt + ' opus/48000[^\\r\\n]*)(\\r?\\n)'), (l, a, nl) => a + nl + 'a=fmtp:' + pt + ' ' + mk('') + nl);
}
function tuneSenders(pc, audioOnly) {
  if (!pc || !pc.getSenders) return;
  for (const s of pc.getSenders()) {
    if (!s.track || !s.getParameters || (audioOnly && s.track.kind !== 'audio')) continue;
    try {
      const p = s.getParameters(); if (!p.encodings || !p.encodings.length) p.encodings = [{}];
      const e = p.encodings[0];
      if (s.track.kind === 'audio') { e.maxBitrate = 96000; e.priority = 'high'; e.networkPriority = 'high'; }
      else { e.maxBitrate = 4000000; e.maxFramerate = 30; p.degradationPreference = 'maintain-framerate'; }
      s.setParameters(p).catch(() => {});
    } catch (e) {}
  }
}

/* ---------- تحويل منظوري: نلصق عنصر صفحة (يوتيوب/فيديو) على شاشة التلفزيون ثلاثية الأبعاد ---------- */
function solve8(A, b) {
  const n = 8;
  for (let i = 0; i < n; i++) {
    let p = i; for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r;
    if (Math.abs(A[p][i]) < 1e-10) return null;
    [A[i], A[p]] = [A[p], A[i]]; [b[i], b[p]] = [b[p], b[i]];
    for (let r = i + 1; r < n; r++) { const f = A[r][i] / A[i][i]; for (let c = i; c < n; c++) A[r][c] -= f * A[i][c]; b[r] -= f * b[i]; }
  }
  const x = new Array(n);
  for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let c = i + 1; c < n; c++) s -= A[i][c] * x[c]; x[i] = s / A[i][i]; }
  return x;
}
export function quadCSS(w, h, q) {
  const src = [[0, 0], [w, 0], [w, h], [0, h]], A = [], b = [];
  for (let i = 0; i < 4; i++) { const [x, y] = src[i], [u, v] = q[i]; A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u); A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v); }
  const s = solve8(A, b); if (!s) return null;
  const [a, bb, c, d, e, f, g, hh] = s;
  return `matrix3d(${a},${d},0,${g},${bb},${e},0,${hh},0,0,1,0,${c},${f},0,1)`;
}

/* ---------- القطع: أشكال بسيطة مدموجة (رسمة واحدة لكل قطعة) ---------- */
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _c = new THREE.Color();
function P(geo, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  _m4.compose(new V3(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), new V3(sx, sy, sz)); g.applyMatrix4(_m4);
  _c.set(col); const n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = _c.r; a[i * 3 + 1] = _c.g; a[i * 3 + 2] = _c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (g.attributes.uv) g.deleteAttribute('uv');
  return g;
}
const merged = (parts) => { const g = mergeGeometries(parts); g.computeVertexNormals(); g.computeBoundingSphere(); return g; };
const Box = (w, h, d) => new THREE.BoxGeometry(w, h, d), Cyl = (a, b, h, s = 16, open) => new THREE.CylinderGeometry(a, b, h, s, 1, !!open);
const SEAT_Y = 0.46, _sv = new THREE.Vector3();
const BUILD = {
  lamp: () => merged([P(Cyl(0.2, 0.25, 0.05, 20), '#1b1b21', 0, 0.025), P(Cyl(0.018, 0.018, 1.5, 8), '#2b2b33', 0, 0.8), P(Cyl(0.17, 0.3, 0.34, 20, true), '#efe3cc', 0, 1.62), P(Cyl(0.03, 0.03, 0.06, 8), '#2b2b33', 0, 1.5)]),
  orb: () => merged([P(Cyl(0.36, 0.4, 0.04, 28), '#121218', 0, 0.02), P(new THREE.TorusGeometry(0.3, 0.018, 6, 40), '#cfd8ff', 0, 0.045, 0, Math.PI / 2)]),
  sofa: () => {
    const base = '#5a6476', cush = '#d3c4a6', leg = '#17171b', p = [];
    for (const [x, z] of [[-0.9, -0.34], [0.9, -0.34], [-0.9, 0.34], [0.9, 0.34]]) p.push(P(Cyl(0.03, 0.025, 0.08, 8), leg, x, 0.04, z));
    p.push(P(Box(2.0, 0.3, 0.86), base, 0, 0.23, 0));
    for (const x of [-0.48, 0.48]) { p.push(P(Box(0.94, 0.14, 0.66), cush, x, 0.45, 0.07)); p.push(P(Box(0.9, 0.46, 0.16), cush, x, 0.76, -0.24, -0.16)); }
    p.push(P(Box(2.0, 0.62, 0.2), base, 0, 0.66, -0.34));
    for (const x of [-1.0, 1.0]) p.push(P(Box(0.2, 0.56, 0.86), base, x, 0.4, 0));
    for (const x of [-1.0, 1.0]) p.push(P(Box(0.22, 0.06, 0.88), '#4a5263', x, 0.7, 0));
    return merged(p);
  },
  /* الشاشة المنحنية: الإطار والظهر والقاعدة (lounge-screen.js) */
  tv: (v) => bezelGeo(v),
  plant: (v) => {
    const pot = v === 1 ? '#e7e2d8' : '#a75d43', g1 = '#2f6b3f', g2 = '#3f8a4f', g3 = '#245a33', p = [P(Cyl(0.26, 0.19, 0.42, 14), pot, 0, 0.21), P(Cyl(0.24, 0.24, 0.02, 14), '#2a1d14', 0, 0.41)];
    if (v === 0) { const L = [[0, 0.75, 0, 0.34, g2], [0.18, 0.62, 0.08, 0.26, g1], [-0.16, 0.66, -0.06, 0.27, g3], [0.04, 0.98, -0.05, 0.24, g1], [-0.08, 0.6, 0.18, 0.2, g2]]; for (const [x, y, z, r, c] of L) p.push(P(new THREE.IcosahedronGeometry(r, 0), c, x, y, z, x * 3, z * 4, 0)); }
    else if (v === 1) { for (let i = 0; i < 7; i++) { const a = i * 2.4, rr = 0.05 + (i % 3) * 0.04, h = 0.7 + ((i * 37) % 5) * 0.12; p.push(P(Box(0.07, h, 0.015), i % 2 ? g1 : g2, Math.cos(a) * rr, 0.42 + h / 2, Math.sin(a) * rr, Math.sin(a) * 0.14, a, Math.cos(a) * 0.14)); } }
    else { p.push(P(Cyl(0.035, 0.05, 1.0, 6), '#5b3a26', 0, 0.9)); p.push(P(new THREE.DodecahedronGeometry(0.46, 0), g2, 0, 1.55, 0)); p.push(P(new THREE.DodecahedronGeometry(0.32, 0), g1, 0.24, 1.32, 0.12)); p.push(P(new THREE.DodecahedronGeometry(0.3, 0), g3, -0.22, 1.4, -0.1)); }
    return merged(p);
  },
  table: () => {
    const wood = '#7a5236', cup = '#f3efe8', p = [P(Cyl(0.56, 0.56, 0.05, 28), wood, 0, 0.42), P(Cyl(0.06, 0.08, 0.38, 10), '#3b2a1e', 0, 0.2), P(Cyl(0.3, 0.32, 0.03, 20), '#3b2a1e', 0, 0.015)];
    for (const [x, z] of [[-0.17, 0.08], [0.19, -0.06]]) {
      p.push(P(Cyl(0.075, 0.07, 0.012, 16), cup, x, 0.451, z)); p.push(P(Cyl(0.048, 0.04, 0.09, 14), cup, x, 0.5, z));
      p.push(P(Cyl(0.042, 0.042, 0.004, 14), '#3a2214', x, 0.54, z)); p.push(P(new THREE.TorusGeometry(0.026, 0.008, 5, 10), cup, x + 0.055, 0.5, z, 0, 0, Math.PI / 2));
    }
    return merged(p);
  },
  /* سرير مزدوج: قدّامه +z والمخدات عند -z، وعلى جنبيه كومدينة وأباجورة (رسمة وحدة) */
  bed: () => {
    const wood = '#6e4d38', dark = '#3a2a20', sheet = '#f6f2ea', duv = '#cdbfd9', duv2 = '#b8a8c8', pil = '#fbf8f1', p = [];
    for (const [x, z] of [[-0.82, -0.98], [0.82, -0.98], [-0.82, 1.0], [0.82, 1.0]]) p.push(P(Cyl(0.035, 0.03, 0.12, 8), dark, x, 0.06, z));
    p.push(P(Box(1.78, 0.2, 2.16), wood, 0, 0.22, 0));
    p.push(P(Box(1.68, 0.2, 2.06), sheet, 0, BED_TOP - 0.1, 0.01));
    p.push(P(Box(1.72, 0.075, 0.8), duv, 0, BED_TOP + 0.03, 0.64)); p.push(P(Cyl(0.05, 0.05, 1.72, 10), duv2, 0, BED_TOP + 0.03, 0.24, 0, 0, Math.PI / 2));
    for (const sd of [-1, 1]) p.push(P(Box(0.6, 0.13, 0.36), pil, sd * 0.42, BED_TOP + 0.07, -0.8, -0.18));
    p.push(P(Box(1.88, 1.02, 0.08), wood, 0, 0.62, -1.1)); p.push(P(Box(1.66, 0.58, 0.05), '#d9cbb8', 0, 0.86, -1.06));
    for (const sd of [-1, 1]) {
      p.push(P(Box(0.46, 0.5, 0.4), wood, sd * 1.2, 0.25, -0.88)); p.push(P(Box(0.4, 0.012, 0.01), dark, sd * 1.2, 0.36, -0.675));
      p.push(P(Cyl(0.06, 0.08, 0.26, 12), '#e9e2d6', sd * 1.2, 0.63, -0.92)); p.push(P(Cyl(0.11, 0.16, 0.18, 16, true), '#f3e6cf', sd * 1.2, 0.84, -0.92));
    }
    return merged(p);
  },
  rug: () => merged([P(Cyl(1.6, 1.6, 0.012, 48), '#262a38', 0, 0.006), P(Cyl(1.46, 1.46, 0.016, 48), '#8a7a62', 0, 0.008), P(Cyl(1.4, 1.4, 0.02, 48), '#2c3142', 0, 0.01), P(Cyl(0.5, 0.5, 0.022, 32), '#3a3550', 0, 0.011)]),
};
const KINDS = {
  orb: { n: 'كرة نور', ic: 'orb', max: 4, light: 1 },
  lamp: { n: 'مصباح', ic: 'lamp', max: 4, light: 1 },
  sofa: { n: 'كنبة', ic: 'sofa', max: 4 },
  tv: { n: 'شاشة', ic: 'tv', max: 1 },
  table: { n: 'قهوة', ic: 'cups', max: 4 },
  plant: { n: 'نبتة', ic: 'plant', max: 16 },
  rug: { n: 'سجادة', ic: 'rug', max: 4 },
  bed: { n: 'سرير', pic: 'bed', max: 1 },
};
const HITM = new THREE.MeshBasicMaterial();
const MAX_LIGHTS = 4, MAX_OBJS = 60, ROOM_R = 30;
const GEO = {};
const geoOf = (k, v) => GEO[k + (v | 0)] || (GEO[k + (v | 0)] = BUILD[k](v | 0));
const MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0.04, side: THREE.DoubleSide });
const GHOST = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.32, depthWrite: false });

function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const floorTex = () => { const t = canvasTex(128, 128, (g, w) => { g.fillStyle = '#0b0b10'; g.fillRect(0, 0, w, w); g.fillStyle = 'rgba(160,170,210,.22)'; g.beginPath(); g.arc(w / 2, w / 2, 2.2, 0, 7); g.fill(); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(60, 60); t.anisotropy = 4; return t; };
const idleTex = () => canvasTex(1024, 576, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#0b1026'); gr.addColorStop(1, '#1c1036'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(251,191,36,.9)'; g.lineWidth = 10; g.beginPath(); g.arc(w / 2, h * 0.38, 58, 0, 7); g.stroke();
  g.fillStyle = 'rgba(125,211,252,.85)'; g.beginPath(); g.arc(w / 2, h * 0.38, 30, 0, 7); g.fill();
  g.direction = 'rtl'; g.textAlign = 'center'; g.fillStyle = '#f8fafc'; g.font = '900 64px system-ui, Tahoma, sans-serif'; g.fillText('شاشتنا', w / 2, h * 0.66);
  g.fillStyle = 'rgba(203,213,225,.8)'; g.font = '700 30px system-ui, Tahoma, sans-serif'; g.fillText('افتح «الشاشة» وحط رابط فيديو أو شارك شاشتك', w / 2, h * 0.8);
});
const ringTex = () => canvasTex(128, 128, (g, w) => { g.strokeStyle = '#fff'; for (const [r, a] of [[30, 1], [44, 0.55], [58, 0.25]]) { g.globalAlpha = a; g.lineWidth = 7; g.beginPath(); g.arc(w / 2, w / 2, r, 0, 7); g.stroke(); } });
const muteTex = () => canvasTex(128, 128, (g, w) => { g.fillStyle = 'rgba(15,17,30,.85)'; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.fill(); g.strokeStyle = '#fca5a5'; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.roundRect(50, 26, 28, 50, 14); g.stroke(); g.beginPath(); g.arc(64, 64, 26, 0.2, Math.PI - 0.2); g.stroke(); g.beginPath(); g.moveTo(64, 90); g.lineTo(64, 102); g.stroke(); g.beginPath(); g.moveTo(30, 30); g.lineTo(98, 98); g.stroke(); });
const steamTex = () => canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 30); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });

/* ---------- الشخصيات ---------- */
class Avatar {
  constructor(L, name, col, look) {
    const h = this.h = buildHero('ninja'); this.root = h.root; this.L = L;
    if (h.sword) h.sword.visible = false; if (h.sheath) h.sheath.visible = false;
    /* وجه إنسان حي بدل العصابة، وتسريحة/غطاء راس على ذوقه (lounge-presence.js) */
    this.pos = new V3(); this.yaw = Math.PI; this.spd = 0; this.phase = 0; this.t = Math.random() * 9; this.sit = null; this.floor = false; this.level = 0; this.muted = false;
    this.face = dressAvatar(h); applyLook(this.face, look); this.life = new Life(this); this.real = null; this.realK = ''; this.setReal(look);
    this.look = null; this.gest = null; this.hugW = 0; this.kissW = 0; this.holdW = 0; this.lie = 0; this.lieK = 0; this.laughIn = 0; this.laughW = 0;
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.34, 0.42, 40), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.ring.rotation.x = -Math.PI / 2; this.ring.position.y = 0.012; L.scene.add(this.ring);
    /* ظل ناعم تحت الشخص (يبان بالأماكن المنوّرة) */
    this.shd = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95), new THREE.MeshBasicMaterial({ map: L.venue.tex.shadow, transparent: true, depthWrite: false, opacity: 0.4 })); this.shd.rotation.x = -Math.PI / 2; this.shd.renderOrder = -1; L.scene.add(this.shd);
    this.spk = new THREE.Sprite(new THREE.SpriteMaterial({ map: L.tex.ring, color: col, transparent: true, depthWrite: false, opacity: 0 })); this.spk.position.y = 2.55; this.spk.scale.setScalar(0.3); this.root.add(this.spk);
    this.mute = new THREE.Sprite(new THREE.SpriteMaterial({ map: L.tex.mute, transparent: true, depthWrite: false })); this.mute.position.y = 2.55; this.mute.scale.setScalar(0.26); this.mute.visible = false; this.root.add(this.mute);
    this.setLook(name, col); L.scene.add(this.root);
  }
  setLook(name, col) {
    this.name = name; this.col = col; const m = this.h.mats;
    if (m && m.trim) { m.trim.color.set(col); m.trim.emissive.set(col); m.trim.emissiveIntensity = 0.45; }
    this.ring.material.color.set(col); this.spk.material.color.set(col);
    if (this.tag) { this.tag.material.map.dispose(); this.tag.removeFromParent(); }
    this.tag = textSprite(name || '…', { size: 54, color: '#ffffff', glow: col, scale: 0.34 }); this.tag.position.y = 2.22; this.root.add(this.tag);
  }
  setStyle(look) { applyLook(this.face, look); if (this.real) this.real.hideOld(); this.setReal(look); }
  /* شخصية بشرية واقعية: شخص (وجه وشعر) + لبس، تلبس حركة حقيقية وحركة الشخصية العادية للمس (lounge-real.js).
     القديمة تبقى ظاهرة لين الجديدة تجهز، فما يختفي فجأة */
  setReal(look) {
    this.lastLook = look; this.handHug = (look && look.hug) || 'back'; this.handKiss = (look && look.kis) || 'back';
    const r = cleanReal(look), fo = r.cf && this.faceO && this.faceO.base === r.pp ? this.faceO : null, k = r.pp ? r.pp + '/' + r.po + '/' + r.fg + '/' + r.oc + '/' + (fo ? fo.id : '') + (r.jw ? '/j' + r.jw : '') + (r.ln ? '/n' + r.ln : '') + (r.fb ? '/b' : '') : ''; if (k === this.realK) return; this.realK = k;
    if (!k) { if (this.real) { this.real.dispose(); this.real = null; } return; }
    composeReal(r.pp, r.po, { ...r, face: fo }).then((c) => {
      if (this.realK !== k || this.gone) { for (const m of c.mats) m.dispose(); for (const x of c.skels) x.dispose(); for (const g of c.geos || []) g.dispose(); return; }
      if (this.real) this.real.dispose();
      this.real = new RealBody(c, this.h, this.face); this.real.po = r.po;
    }).catch(() => { if (this.realK === k) this.realK = ''; });
  }
  /* وجه خاص (لي من جهازي، أو لشريكي من رسالته) */
  setFace(fo) { this.faceO = fo; if (this.lastLook) this.setReal(this.lastLook); }
  gesture(k) { if (GEST[k]) this.gest = { k, t: 0, d: GEST[k] }; }
  animate(dt, ctx) {
    const p = { ...BASE }; this.t += dt;
    if (this.gest && (this.gest.t += dt) >= this.gest.d) this.gest = null;
    /* الضحكة: من صوته (أو إشارة شريكك إنه يضحك) أو من زر «ضحكة» */
    { const g = this.gest, gl = g && g.k === 'laugh' ? Math.min(1, g.t / 0.2) * Math.min(1, (g.d - g.t) / 0.5) : 0, lt = Math.max(this.laughIn || 0, gl); this.laughW += (lt - this.laughW) * ease(lt > this.laughW ? 10 : 3, dt); }
    const r = this.life.pose(p, dt, this);
    blendPose(this.h, p, dt, r.rate, r.fast);
    this.root.position.copy(this.pos); this.root.rotation.y = this.yaw;
    /* ارتفاع الأرض تحت الرجل (الشاطئ ينزل للبحر). الجالس والنايم: ارتفاع القطعة نفسها */
    { const g = this.sit || this.lieK > 0 ? 0 : this.L.venue.gy(this.pos.x, this.pos.z), d = g - (this.gy0 || 0); this.gy0 = Math.abs(d) > 0.4 ? g : (this.gy0 || 0) + d * ease(9, dt); this.root.position.y += this.gy0; }
    this.life.post(dt, this, ctx);
    this.ring.position.set(this.pos.x, 0.012, this.pos.z); this.ring.visible = !this.L.venue.real && !this.sit && !this.floor && !(this.lieK > 0);
    { const V = this.L.venue; this.shd.visible = V.shOp > 0 && V.furn && !this.sit && !(this.lieK > 0); this.shd.position.set(this.pos.x, 0.026 + (this.gy0 || 0), this.pos.z); this.shd.material.opacity = Math.min(0.6, V.shOp * 1.15); }
    const lv = this.muted ? 0 : this.level; this.spk.material.opacity += ((lv > 0.04 ? 0.95 : 0) - this.spk.material.opacity) * ease(12, dt);
    this.spk.scale.setScalar(0.26 + Math.min(0.3, lv * 1.6)); this.mute.visible = this.muted;
  }
  contact(dt, ctx) { this.life.contact(dt, this, ctx); if (this.real) this.real.update(dt, this, ctx); }
  dispose() { this.gone = true; if (this.real) { this.real.dispose(); this.real = null; } this.root.removeFromParent(); this.ring.removeFromParent(); this.shd.removeFromParent(); this.shd.geometry.dispose(); this.shd.material.dispose(); }
}

/* ---------- مصادر الفيديو ---------- */
class FileMedia {
  constructor(L, url) {
    this.L = L; this.url = url; const v = this.v = document.createElement('video');
    v.playsInline = true; v.preload = 'auto'; v.crossOrigin = 'anonymous'; v.src = url;
    v.addEventListener('loadedmetadata', () => { if (!this.over) L.showVideo(v); else L.fitScreen(v.videoWidth, v.videoHeight); });
    v.addEventListener('error', () => {
      if (!this.over) { this.over = true; v.removeAttribute('crossorigin'); v.src = url; L.overlay(v); if (this.want) this.play(); return; }
      L.toast('ما قدرنا نشغّل الرابط — لازم يكون رابط ملف فيديو مباشر (mp4 أو webm)');
    });
  }
  play() { this.want = true; this.v.play().catch((e) => { if (e && e.name === 'NotAllowedError') this.L.toast('اضغط تشغيل عشان يبدأ الفيديو عندك'); }); }
  pause() { this.want = false; this.v.pause(); }
  seek(t) { try { this.v.currentTime = Math.max(0, t); } catch (e) {} }
  get time() { return this.v.currentTime || 0; }
  get paused() { return this.v.paused; }
  get dur() { return Number.isFinite(this.v.duration) ? this.v.duration : 0; }
  vol(v) { if (v != null) this.v.volume = clamp(v, 0, 1); return this.v.volume; }
  destroy() { try { this.v.pause(); this.v.removeAttribute('src'); this.v.load(); } catch (e) {} }
}
class YTMedia {
  constructor(L, id, start) {
    this.L = L; this.ready = false; this.q = []; const d = document.createElement('div'); L.overlay(d); L.fitScreen(16, 9);
    const ok = () => window.YT && window.YT.Player;
    const to = setTimeout(() => { if (!this.ready) L.toast('الفيديو ما فتح هنا — جرّب رابط فيديو مباشر أو شارك الشاشة'); }, 12000);
    loadScript('https://www.youtube.com/iframe_api', ok).then(() => new Promise((res) => { const w = () => (ok() ? res() : setTimeout(w, 120)); w(); })).then(() => {
      if (this.dead) return;
      this.p = new window.YT.Player(d, { videoId: id, width: '100%', height: '100%', playerVars: { playsinline: 1, rel: 0, start: start | 0, origin: location.origin },
        events: { onReady: () => { clearTimeout(to); this.ready = true; for (const [f, a] of this.q) this[f](a); this.q = []; },
          onStateChange: (e) => L.mediaEvent(e.data === 1 ? 'play' : e.data === 2 ? 'pause' : null) } });
    }).catch(() => { clearTimeout(to); L.toast('الفيديو ما فتح هنا — جرّب رابط فيديو مباشر أو شارك الشاشة'); });
  }
  play() { if (!this.ready) return this.q.push(['play']); this.p.playVideo(); }
  pause() { if (!this.ready) return this.q.push(['pause']); this.p.pauseVideo(); }
  seek(t) { if (!this.ready) return this.q.push(['seek', t]); this.p.seekTo(Math.max(0, t), true); }
  get time() { try { return this.ready ? this.p.getCurrentTime() || 0 : 0; } catch (e) { return 0; } }
  get paused() { try { return !this.ready || this.p.getPlayerState() !== 1; } catch (e) { return true; } }
  get dur() { try { return this.ready ? this.p.getDuration() || 0 : 0; } catch (e) { return 0; } }
  destroy() { this.dead = true; try { this.p && this.p.destroy(); } catch (e) {} }
}
export function parseMedia(s) {
  s = String(s || '').trim(); if (!s || s.length > 2048) return null;
  let u; try { u = new URL(s); } catch (e) { return null; }
  if (!/^https?:$/.test(u.protocol)) return null;
  const host = u.hostname.replace(/^www\.|^m\./, ''), idOk = (x) => /^[A-Za-z0-9_-]{11}$/.test(x || '');
  let id = null;
  if (host === 'youtu.be') id = u.pathname.slice(1, 12);
  else if (host === 'youtube.com' || host === 'music.youtube.com' || host === 'youtube-nocookie.com') { id = u.searchParams.get('v') || ''; const m = u.pathname.match(/^\/(shorts|embed|live)\/([A-Za-z0-9_-]{11})/); if (m) id = m[2]; }
  if (id !== null) { if (!idOk(id)) return null; const t = u.searchParams.get('t') || u.searchParams.get('start') || '0'; return { k: 'yt', id, st: parseInt(t, 10) || 0 }; }
  return { k: 'file', u: u.href };
}

/* ---------- الواجهة ---------- */
const CSS = `
#lg{position:fixed;inset:0;z-index:9000;background:#020204;color:#f1f5f9;font-family:system-ui,"Segoe UI",Tahoma,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none;overflow:hidden;direction:rtl}
#lg canvas{position:absolute;inset:0;width:100%;height:100%;display:block;z-index:0}
#lg .ic{width:24px;height:24px;flex:none}
#lg button{font-family:inherit;-webkit-tap-highlight-color:transparent}
/* بدون تمويه (backdrop-filter): كان ينحسب من جديد مع كل فريم لكل زر ويومض على الجوال. لون شبه مصمت بداله */
.lgGl{background:linear-gradient(180deg,rgba(27,30,48,.84),rgba(14,16,28,.86));border:1px solid rgba(255,255,255,.13);box-shadow:0 6px 18px rgba(0,0,0,.3)}
.lgTop{position:absolute;z-index:3;top:0;left:0;right:0;display:flex;gap:8px;align-items:center;padding:max(10px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) 0 max(12px,env(safe-area-inset-left));pointer-events:none}
.lgTop>*{pointer-events:auto}
.lgB{width:48px;height:48px;flex:none;display:grid;place-items:center;border-radius:16px;color:#e2e8f0;cursor:pointer;padding:0;transition:background .2s,color .2s}
.lgB.on{color:#1a1205;background:linear-gradient(135deg,#fef3c7,#fbbf24);border-color:transparent}
.lgB.off{color:#fca5a5}.lgB[hidden]{display:none}
.lgChip{flex:1;min-width:0;display:flex;align-items:center;gap:10px;height:48px;padding:0 16px;border-radius:16px;font-weight:800;font-size:15.5px}
.lgChip span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lgChip i{width:10px;height:10px;border-radius:50%;background:#64748b;flex:none}
.lgChip.ok i{background:#34d399;box-shadow:0 0 0 4px rgba(52,211,153,.2)}.lgChip.wait i{background:#fbbf24;animation:lgP 1.4s ease-in-out infinite}.lgChip.err i{background:#f87171}
@keyframes lgP{50%{opacity:.35}}
.lgDock{position:absolute;z-index:3;bottom:max(14px,env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);display:flex;gap:4px;padding:6px;border-radius:24px}
.lgDock button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-width:78px;height:62px;border:0;border-radius:18px;background:transparent;color:#e2e8f0;font-weight:800;font-size:14px;cursor:pointer;transition:background .2s,color .2s}
.lgDock button.on{background:rgba(255,255,255,.12);color:#fde68a}
.lgTray{position:absolute;z-index:3;bottom:calc(max(14px,env(safe-area-inset-bottom)) + 82px);left:50%;transform:translateX(-50%);display:grid;grid-template-columns:repeat(4,1fr);gap:6px;padding:8px;border-radius:22px;width:min(400px,calc(100vw - 24px));box-sizing:border-box}
.lgTray[hidden],.lgBar[hidden],.lgSel[hidden]{display:none}
.lgTray button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;height:72px;border:1px solid transparent;border-radius:16px;background:rgba(255,255,255,.05);color:#f1f5f9;font-weight:800;font-size:14px;cursor:pointer}
#lg .lgTray button .ic{width:32px;height:32px;color:#fde68a}#lg .lgDock .ic{width:27px;height:27px}
.lgTray button:disabled{opacity:.35}
.lgSel{position:absolute;z-index:3;display:flex;gap:4px;padding:5px;border-radius:18px;transform:translate(-50%,-100%)}
.lgSel button{display:flex;flex-direction:column;align-items:center;gap:2px;min-width:58px;height:56px;justify-content:center;border:0;border-radius:14px;background:transparent;color:#e2e8f0;font-weight:800;font-size:13px;cursor:pointer}
.lgSel button.dng{color:#fca5a5}
.lgBar{position:absolute;z-index:3;bottom:calc(max(14px,env(safe-area-inset-bottom)) + 82px);left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:6px;padding:6px 10px;border-radius:20px;width:min(600px,calc(100vw - 24px));box-sizing:border-box;direction:ltr}
.lgBar button{width:42px;height:42px;flex:none;display:grid;place-items:center;border:0;border-radius:12px;background:transparent;color:#f1f5f9;cursor:pointer;padding:0}
.lgBar input{flex:1;min-width:40px;accent-color:#fbbf24;touch-action:pan-x}
.lgBar span{font-weight:800;font-size:14px;color:#cbd5e1;min-width:86px;text-align:center;font-variant-numeric:tabular-nums}
.lgToast{position:absolute;z-index:4;top:calc(max(10px,env(safe-area-inset-top)) + 60px);left:50%;width:max-content;transform:translate(-50%,-8px);max-width:min(520px,calc(100vw - 28px));padding:11px 18px;border-radius:16px;font-weight:800;font-size:15.5px;line-height:1.5;text-align:center;opacity:0;pointer-events:none;transition:opacity .3s,transform .3s}
.lgToast.on{opacity:1;transform:translate(-50%,0)}
.lgSheet{position:absolute;z-index:5;inset:0;display:none;place-items:center;background:rgba(2,3,8,.7);padding:16px}
.lgSheet.on{display:grid}
.lgCard{width:min(430px,100%);max-height:calc(100dvh - 32px);overflow:auto;box-sizing:border-box;background:linear-gradient(180deg,rgba(26,30,52,.94),rgba(12,14,26,.96));border:1px solid rgba(255,255,255,.14);border-radius:28px;padding:22px;box-shadow:0 30px 80px rgba(0,0,0,.6);text-align:center;touch-action:pan-y;user-select:text;-webkit-user-select:text}
.lgCard h2{margin:4px 0 6px;font-size:25px;font-weight:900}
.lgCard p{color:#a3b0c6;font-size:15.5px;line-height:1.7;margin:6px 0}
.lgCard .lgNote{font-size:13.5px;color:#8190aa;line-height:1.65}
.lgAge{display:flex;gap:10px;align-items:center;justify-content:center;font-size:16px;margin:12px 0;cursor:pointer}.lgCard .lgAge input{all:revert;width:24px;height:24px;margin:0;flex:none;accent-color:#fbbf24}.lgAge{white-space:nowrap}.lgPwF{display:grid;gap:10px}.lgPwF input{direction:ltr;text-align:center}
.lgLogo{width:64px;height:64px;margin:0 auto;display:grid;place-items:center;border-radius:22px;background:radial-gradient(circle at 50% 40%,rgba(255,255,255,.18),rgba(255,255,255,.02));color:#fef3c7;box-shadow:0 0 40px rgba(254,243,199,.25)}
.lgLogo .ic{width:38px;height:38px}
.lgCard input{width:100%;box-sizing:border-box;height:52px;border-radius:15px;border:1px solid rgba(255,255,255,.16);background:rgba(2,6,23,.6);color:#fff;font:inherit;font-size:17px;padding:0 14px;text-align:center;margin:6px 0;outline:none}
.lgCard input:focus{border-color:#fbbf24}
.lgBtn{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:54px;margin:8px 0;border-radius:16px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.06);color:#f8fafc;font-size:17px;font-weight:800;cursor:pointer}
.lgBtn.pri{background:linear-gradient(135deg,#fef3c7,#fbbf24 55%,#f59e0b);color:#1a1205;border:0}
.lgBtn.gh{background:none;border:0;color:#94a3b8;font-size:15px;min-height:44px}
.lgBtn[hidden]{display:none}
.lgRow{display:flex;gap:8px}.lgRow>.lgBtn{flex:1}
.lgOr{color:#64748b;font-size:14px;font-weight:700;margin:12px 0 2px}
.lgCols{display:flex;gap:12px;justify-content:center;margin:10px 0 6px}
.lgCols button{width:36px;height:36px;border-radius:50%;border:3px solid transparent;cursor:pointer;padding:0}
.lgCols button.on{border-color:#fff;box-shadow:0 0 0 4px rgba(255,255,255,.18)}
.lgQR{display:grid;place-items:center;margin:10px 0}.lgQR svg{width:184px;height:184px;background:#fff;border-radius:16px;padding:6px}
.lgLink{direction:ltr;font-size:13px;color:#cbd5e1;word-break:break-all;background:rgba(2,6,23,.6);border-radius:12px;padding:10px;margin:6px 0}
.lgOv{position:absolute;z-index:1;left:0;top:0;width:960px;height:540px;transform-origin:0 0;display:none;background:#000;overflow:hidden}
.lgOv>*,.lgOv iframe,.lgOv video{width:100%!important;height:100%!important;border:0;display:block;object-fit:contain}
#lg button:focus-visible,#lg input:focus-visible{outline:3px solid #fbbf24;outline-offset:2px}
.lgPanel{position:absolute;z-index:4;top:calc(max(10px,env(safe-area-inset-top)) + 62px);right:max(12px,env(safe-area-inset-right));width:min(380px,calc(100vw - 24px));max-height:calc(100% - 190px);overflow:auto;box-sizing:border-box;padding:12px 16px 12px;border-radius:24px;background:linear-gradient(180deg,rgba(26,30,52,.97),rgba(12,14,26,.98));border:1px solid rgba(255,255,255,.14);box-shadow:0 18px 50px rgba(0,0,0,.5);touch-action:pan-y;user-select:text;-webkit-user-select:text;opacity:0;transform:translateX(18px);visibility:hidden;pointer-events:none;transition:opacity .22s,transform .22s,visibility 0s .22s}
.lgPanel.on{opacity:1;transform:none;visibility:visible;pointer-events:auto;transition:opacity .22s,transform .22s}
.lgPHd{display:flex;align-items:center;gap:8px;margin-bottom:4px}
.lgPHd h3{margin:0;flex:1;display:flex;align-items:center;gap:8px;font-size:19px;font-weight:900}
.lgPHd h3 .ic{color:#fde68a}
.lgX{width:42px;height:42px;flex:none;border-radius:13px;border:0;background:rgba(255,255,255,.07);color:#e2e8f0;display:grid;place-items:center;cursor:pointer;padding:0}
.lgPanel p{color:#a3b0c6;font-size:14.5px;line-height:1.6;margin:4px 0 8px}
.lgPanel .lgNote{font-size:12.5px;color:#8190aa;line-height:1.6;margin-top:8px}
.lgPanel input{width:100%;box-sizing:border-box;height:48px;border-radius:14px;border:1px solid rgba(255,255,255,.16);background:rgba(2,6,23,.6);color:#fff;font:inherit;font-size:16px;padding:0 12px;outline:none;min-width:0}
.lgPanel input:focus{border-color:#fbbf24}
.lgPanel .lgBtn{min-height:48px;font-size:16px;margin:6px 0}
.lgIn{display:flex;gap:8px;align-items:center}.lgIn input{flex:1}.lgIn .lgBtn{width:auto;flex:none;padding:0 16px;margin:0}
.lgPanel input.lgRng{width:100%;accent-color:#fbbf24;height:30px;margin:2px 0 0;padding:0;border:0;background:none}
.lgRngL{display:flex;justify-content:space-between;font-size:12px;color:#8190aa;margin:-2px 2px 4px}
@media (max-height:460px){.lgVxP{display:none}.lgPanel .lgSt button{min-height:34px;font-size:13.5px;padding:0 10px}.lgPanel .lgVxR .lgBtn{min-height:42px;margin:4px 0}}
.lgVxR .lgBtn{padding:0 6px;font-size:15px;gap:6px}.lgVxR .lgBtn[disabled]{opacity:.45}.lgVxR .lgBtn.on{background:linear-gradient(135deg,#fef3c7,#fbbf24);color:#1a1205;border-color:transparent}
.lgWkG{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:4px 0 6px}
.lgWkG button{display:grid;grid-template-columns:auto 1fr;grid-template-rows:auto auto;column-gap:8px;align-items:center;min-height:64px;padding:8px 10px;border-radius:14px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.06);color:#fff;font:inherit;text-align:start;cursor:pointer}
.lgWkG button b{grid-row:1/3;font-size:24px;line-height:1}.lgWkG button span{font-size:15px;font-weight:800}.lgWkG button small{font-size:12px;color:#a5b4cf;line-height:1.35}
.lgWkG button:last-child:nth-child(odd){grid-column:1/-1}.lgWkG button[disabled]{opacity:.45;cursor:not-allowed}.lgWkG button:focus-visible{outline:3px solid #fbbf24;outline-offset:2px}
.lgWB{position:fixed;z-index:6;right:calc(10px + env(safe-area-inset-right));top:calc(94px + env(safe-area-inset-top));transform:translateX(160%);display:flex;flex-direction:column;align-items:center;gap:6px;padding:6px;border-radius:30px;background:rgba(8,12,28,.62);border:1px solid rgba(255,255,255,.14);color:#f1f5f9;font-family:system-ui,"Segoe UI",Tahoma,sans-serif;direction:rtl;transition:transform .3s ease}
.lgWB.on{transform:none}.lgWBn{position:relative;display:flex;align-items:center;justify-content:center;width:44px;height:16px}.lgWBn b{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.lgWBd{width:12px;height:12px;border-radius:50%;background:#64748b;flex:none;transition:background .15s,box-shadow .15s}.lgWBd.on{background:#4ade80;box-shadow:0 0 0 5px rgba(74,222,128,.25)}
.lgWB button{display:flex;align-items:center;justify-content:center;width:44px;height:44px;padding:0;border-radius:50%;border:0;background:rgba(255,255,255,.12);color:#fff;font:inherit;cursor:pointer}
.lgWB button svg{width:22px;height:22px}.lgWB .lgWBm.off{background:rgba(239,68,68,.34)}.lgWB button:focus-visible{outline:3px solid #fbbf24;outline-offset:2px}
@media (min-width:1600px) and (min-height:900px){.lgWB{top:calc(130px + env(safe-area-inset-top));right:24px;padding:8px;gap:10px;border-radius:40px}.lgWBn{width:64px;height:20px}.lgWBd{width:16px;height:16px}.lgWB button{width:64px;height:64px}.lgWB button svg{width:32px;height:32px}.lgWkG button span{font-size:21px}.lgWkG button small{font-size:17px}.lgWkG button b{font-size:32px}.lgWkG button{min-height:86px}}
.lgVxLk{margin:2px 0 8px;padding:10px 12px;border-radius:14px;background:rgba(251,191,36,.12);border:1px solid rgba(251,191,36,.38);color:#fde68a;font-size:14px;font-weight:700;line-height:1.55;text-align:right}
.lgVxLF{display:grid;gap:6px;margin:4px 0}.lgVxLF input{height:44px}.lgVxLF .lgBtn[disabled]{opacity:.45}.lgPanel .lgVxLN{margin-top:2px}
.lgSt button[disabled]{opacity:.38;cursor:not-allowed}.lgRng[disabled]{opacity:.4}
.lgVxQR{margin:6px 0 2px;text-align:center}#lg .lgVxQR canvas{position:static;inset:auto;z-index:auto;display:block;width:min(240px,64vw);height:auto;margin:4px auto 2px;border-radius:14px;image-rendering:pixelated;box-shadow:0 0 0 4px rgba(255,255,255,.12)}
.lgLab{font-size:13px;color:#94a3b8;font-weight:800;margin:10px 0 2px;text-align:right}
.lgSt{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin:4px 0}
.lgSt button{min-height:40px;padding:0 14px;border-radius:13px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);color:#e2e8f0;font-weight:800;font-size:14.5px;cursor:pointer}
.lgSt button.on{background:linear-gradient(135deg,#fef3c7,#fbbf24);color:#1a1205;border-color:transparent}
.lgAsk{position:absolute;z-index:4;bottom:calc(max(14px,env(safe-area-inset-bottom)) + 84px);left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:8px;padding:7px 8px 7px 14px;border-radius:20px;font-weight:800;font-size:15px;max-width:calc(100vw - 24px);box-sizing:border-box}
.lgAsk[hidden]{display:none}.lgAsk span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lgAsk button{display:flex;align-items:center;gap:6px;height:42px;padding:0 14px;border-radius:14px;border:0;font-weight:900;font-size:15px;cursor:pointer;background:rgba(255,255,255,.08);color:#e2e8f0;flex:none}
.lgAsk button.pri{background:linear-gradient(135deg,#fecdd3,#fb7185);color:#2a0710}
#lg .lgAsk .ic{width:22px;height:22px}
#lg.bar .lgAsk{bottom:calc(max(14px,env(safe-area-inset-bottom)) + 144px)}
.lgCamOn{position:absolute;z-index:4;top:calc(max(10px,env(safe-area-inset-top)) + 118px);left:max(12px,env(safe-area-inset-left));display:flex;align-items:center;gap:8px;padding:5px 6px 5px 12px;border-radius:20px;font-weight:800;font-size:13.5px;max-width:calc(100vw - 24px);box-sizing:border-box}
.lgCamOn[hidden]{display:none}
.lgFade{position:absolute;inset:0;z-index:2;background:#05060a;opacity:0;pointer-events:none;transition:opacity .36s ease}.lgFade.on{opacity:1}
.lgDock button.dim{opacity:.42}
.lgPlG{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:2px 0 12px}
.lgPlG button{position:relative;display:flex;flex-direction:column;align-items:flex-start;justify-content:flex-end;gap:1px;min-height:106px;padding:10px 12px;border-radius:16px;border:2px solid rgba(255,255,255,.14);color:#fff;text-align:start;cursor:pointer;overflow:hidden;font:inherit;transition:transform .2s,border-color .2s,box-shadow .2s}
.lgPlG button::before{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,0) 35%,rgba(0,0,0,.5))}
.lgPlG button>*{position:relative}
.lgPlG button b{position:absolute;top:8px;inset-inline-start:10px;font-size:26px;line-height:1;filter:drop-shadow(0 2px 4px rgba(0,0,0,.35))}
.lgPlG button span{font-weight:800;font-size:16px;text-shadow:0 1px 6px rgba(0,0,0,.6)}
.lgPlG button small{font-size:12.5px;line-height:1.35;opacity:.95;text-shadow:0 1px 5px rgba(0,0,0,.7)}
.lgPlG button.on{border-color:#fde68a;box-shadow:0 0 0 3px rgba(253,230,138,.28)}
.lgPlG button:active{transform:scale(.97)}
.lgPl-night{background:radial-gradient(1.5px 1.5px at 22% 30%,#fff,transparent),radial-gradient(1px 1px at 62% 18%,#fff,transparent),radial-gradient(1.5px 1.5px at 80% 44%,#e0e7ff,transparent),radial-gradient(1px 1px at 40% 52%,#fff,transparent),radial-gradient(circle at 72% 22%,#2a3366 0,#0b0d1d 55%,#04050a 100%)}
.lgPl-home{background:linear-gradient(180deg,#bcd9f2 0,#f3ead9 36%,#e2c49b 70%,#a77b52 100%)}
.lgPl-beach{background:radial-gradient(circle at 50% 50%,#fff1c9 0,#ffcf8f 5%,transparent 12%),linear-gradient(180deg,#2c3170 0,#c56f8c 34%,#ffb377 50%,#3f7f86 53%,#274a6a 68%,#e4cba0 72%,#d8b98a 100%)}
.lgPl-car{background:radial-gradient(3px 3px at 76% 20%,#eef2ff,transparent),linear-gradient(180deg,#0e1640 0,#3a3a78 44%,#d88a6a 55%,#2b2d32 57%,#1b1c20 100%)}
@media (max-height:460px){.lgPlG{grid-template-columns:repeat(4,1fr);gap:8px}.lgPlG button{min-height:84px;padding:8px 9px}.lgPlG button small{display:none}.lgPlG button b{font-size:22px}}
.lgCamOn.lgExOn{padding:5px 6px 5px 12px}.lgCamOn.lgExOn b{font-size:20px;line-height:1}.lgCamOn.lgEx2{top:calc(max(10px,env(safe-area-inset-top)) + 176px)}
.lgCamOn video{width:46px;height:46px;border-radius:50%;object-fit:cover;transform:scaleX(-1);background:#000;flex:none;box-shadow:0 0 0 2px rgba(248,113,113,.8)}
.lgCamOn i{width:9px;height:9px;border-radius:50%;background:#ef4444;flex:none;animation:lgRec 1.2s ease-in-out infinite}
@keyframes lgRec{50%{opacity:.35}}
.lgCamOn button{width:40px;height:40px;border-radius:12px;border:0;background:rgba(248,113,113,.18);color:#fecaca;display:grid;place-items:center;cursor:pointer;padding:0;flex:none}
.lgB.rec{color:#fecaca;background:rgba(239,68,68,.28);border-color:rgba(248,113,113,.5)}
#lg.bar .lgPanel{max-height:calc(100% - 250px)}
@media (orientation:portrait) and (max-width:760px){.lgPanel{top:auto;left:max(8px,env(safe-area-inset-left));right:max(8px,env(safe-area-inset-right));width:auto;bottom:calc(max(14px,env(safe-area-inset-bottom)) + 84px);max-height:46vh;transform:translateY(18px)}#lg.bar .lgPanel{bottom:calc(max(14px,env(safe-area-inset-bottom)) + 142px);max-height:40vh}.lgDock button{min-width:66px;font-size:13px}.lgCamOn span{display:none}}
@media (max-width:420px){.lgDock button{min-width:60px}.lgTop{gap:6px}.lgB{width:44px;height:44px}.lgChip{padding:0 10px;font-size:14px}}@media (max-width:380px){.lgDock{gap:2px;padding:4px}.lgDock button{min-width:52px;font-size:12px}.lgDock .ic{width:24px;height:24px}}@media (max-width:340px){.lgDock button{min-width:47px;font-size:11px}}
@media (max-height:460px){.lgPanel{top:calc(max(8px,env(safe-area-inset-top)) + 60px);bottom:calc(max(10px,env(safe-area-inset-bottom)) + 76px);max-height:none;width:min(340px,40vw)}#lg.bar .lgPanel{bottom:calc(max(10px,env(safe-area-inset-bottom)) + 134px)}.lgAsk{bottom:calc(max(10px,env(safe-area-inset-bottom)) + 72px)}.lgCamOn{top:calc(max(8px,env(safe-area-inset-top)) + 62px)}.lgCamOn span{display:none}}
@media (min-width:1600px) and (min-height:900px){.lgVxLk{font-size:19px}.lgPanel{width:480px;padding:18px 22px}.lgPHd h3{font-size:26px}.lgPanel p{font-size:20px}.lgPanel .lgNote{font-size:17px}.lgPanel input{height:62px;font-size:21px}.lgPanel .lgBtn{min-height:62px;font-size:21px}.lgSt button{font-size:19px;min-height:52px}.lgLab{font-size:17px}.lgAsk,.lgCamOn{font-size:20px}.lgAsk button{height:54px;font-size:19px}.lgX{width:54px;height:54px}}
@media (prefers-reduced-motion:reduce){#lg *{transition:opacity .12s!important;animation:none!important}}
@media (min-width:1600px) and (min-height:900px){.lgChip,.lgToast{font-size:22px}.lgDock button,.lgTray button,.lgSel button{font-size:20px;min-height:76px}.lgCard{width:min(620px,100%)}.lgCard p{font-size:22px}.lgCard .lgNote{font-size:19px}.lgCard h2{font-size:36px}.lgBtn{font-size:22px;min-height:72px}.lgCard input{font-size:22px;height:64px}#lg .ic{width:30px;height:30px}.lgB{width:60px;height:60px}.lgChip{height:60px}.lgBar span{font-size:20px}}
@media (max-height:460px){.lgDock button{height:54px;min-width:70px}.lgTray,.lgBar{bottom:calc(max(10px,env(safe-area-inset-bottom)) + 72px)}.lgTray button{height:60px}.lgCard{padding:16px}}
`;
const HTML = () => `
<canvas></canvas>
<div class="lgOv" id="lgOv"></div>
<div class="lgTop">
  <button class="lgB lgGl" id="lgExit" aria-label="رجوع للعبة">${icon('back')}</button>
  <div class="lgChip lgGl" id="lgStat"><i></i><span>مساحتنا</span></div>
  <button class="lgB lgGl" id="lgInv" aria-label="ادعُ شريكك" hidden>${icon('link')}</button>
  <button class="lgB lgGl" id="lgFace" aria-label="وجهي الحقيقي (الكاميرا)">${pic('cam')}</button>
  <button class="lgB lgGl" id="lgMic" aria-label="المايك">${icon('mic')}</button>
  <button class="lgB lgGl" id="lgVox" aria-label="مغيّر الصوت" hidden>${icon('vox')}</button>
  <button class="lgB lgGl" id="lgTalk" aria-label="رفيقة القصة" hidden><b style="font-size:22px;line-height:1">💬</b></button>
  <button class="lgB lgGl" id="lgSp" aria-label="الصوت والتسجيل">${icon('headset')}</button>
</div>
<div class="lgBar lgGl" id="lgBar" hidden>
  <button id="lgRew" aria-label="رجوع ١٠ ثواني">${icon('rew')}</button>
  <button id="lgPP" aria-label="تشغيل">${icon('play')}</button>
  <button id="lgFfw" aria-label="تقديم ١٠ ثواني">${icon('ffw')}</button>
  <input type="range" id="lgSeek" min="0" max="1000" value="0">
  <span id="lgTime">0:00</span>
  <button id="lgStop" aria-label="أطفي الشاشة">${icon('close')}</button>
</div>
<div class="lgTray lgGl" id="lgTray" hidden></div>
<div class="lgTray lgGl" id="lgEmoT" hidden></div>
<div class="lgAsk lgGl" id="lgAsk" hidden><span id="lgAskT"></span><button class="pri" id="lgAskY"></button><button id="lgAskN">مو الحين</button></div>
<div class="lgSel lgGl" id="lgSel" hidden></div>
${TALK_HTML}
<div class="lgFade" id="lgFade"></div>
<div class="lgDock lgGl">
  <button id="lgPlc">${icon('map')}<span>المكان</span></button>
  <button id="lgAdd">${icon('plus')}<span>أضف</span></button>
  <button id="lgScr">${icon('tv')}<span>الشاشة</span></button>
  <button id="lgSit">${pic('sit')}<span>اجلس</span></button>
  <button id="lgEmo">${pic('smile')}<span>تعبير</span></button>
  <button id="lgCin">${icon('cinema')}<span>سينما</span></button>
</div>
<div class="lgToast lgGl" id="lgToast"></div>
<div class="lgPanel" id="lgPanel" role="dialog" aria-modal="false"><div class="lgPHd"><h3 id="lgPT"></h3><button class="lgX" id="lgPX" aria-label="إغلاق">${icon('close')}</button></div><div id="lgPB"></div></div>
<div class="lgSheet" id="lgSheet"><div class="lgCard" id="lgCard"></div></div>`;
const PL_AT = { night: 'بالليل تحت النجوم', home: 'بالفيلا', beach: 'عند البحر', car: 'بمشوار بالسيارة' }, PL_TO = { night: 'لليل تحت النجوم', home: 'للفيلا', beach: 'للبحر', car: 'مشوار بالسيارة' };
/* 🚶 «نتمشى»: عوالم هادية من اللعبة تدخلونها مع بعض، والمكالمة نفسها تبقى شغّالة طول المشوار */
const WALKS = [
  { k: 'vexplore', ic: '🌿', nm: 'استكشاف الوادي', d: 'شلال وبحيرة ومرج ورد، بدون سباق' },
  { k: 'w17', ic: '🏜️', nm: 'طعوس', d: 'صحرا ذهبية، وسيارة تركبون فيها مع بعض' },
  { k: 'w16', ic: '🏘️', nm: 'حارتي', d: 'الحارة والبقالة والحديقة، وسيارات' },
  { k: 'w2', ic: '☁️', nm: 'الجزر السماوية', d: 'جزر فوق الغيوم (فيها حراس)' },
  { k: 'hub', ic: '🌀', nm: 'ساحة البوابات', d: 'ومن البوابات تروحون لأي عالم' },
];
const WALK_K = WALKS.map((w) => w.k), walkOf = (k) => WALKS.find((w) => w.k === k) || WALKS[0];
const fmt = (t) => { t = Math.max(0, t | 0); const h = (t / 3600) | 0, m = ((t % 3600) / 60) | 0, s = t % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0'); };
const ERR = { 'peer-unavailable': 'ما لقينا المساحة — يمكن صاحبها مو فاتحها الحين', network: 'فيه مشكلة بالنت — نحاول مرة ثانية', 'server-error': 'خادم الربط ما رد — جرّب بعد شوي', 'socket-error': 'خادم الربط ما رد — جرّب بعد شوي', 'socket-closed': 'انقطع خادم الربط', 'browser-incompatible': 'المتصفح هذا ما يدعم الاتصال المباشر', 'unavailable-id': 'المساحة مفتوحة من جهاز ثاني' };

let INST = null;
export function openLounge() {
  if (INST) return INST; INST = new Lounge(); window.__LG = INST;
  return INST;
}
/* 🪐 باب المكان بـ«مدار النظارة»: محفوظ بهذا الجوال بس، ولصاحب المساحة بس */
function vrDoor(on) { try { const K = 'midar_vr_doors', u = '/apps/ninja-worlds/?lounge', a = (JSON.parse(localStorage.getItem(K) || '[]') || []).filter((d) => d && d.url !== u).slice(0, 2); if (on) a.unshift({ ic: '🏡', nm: 'مساحتنا', url: u }); localStorage.setItem(K, JSON.stringify(a)); } catch (e) {} }

class Lounge {
  constructor() {
    this.alive = true; window.__loungeOn = true;
    try { const c = window.__G && window.__G.sfx && window.__G.sfx.ctx; if (c && c.state === 'running') { c.suspend(); this._gameAc = c; } } catch (e) {}
    this.S = loadS(); let nm = ''; try { nm = localStorage.getItem('nw_name') || ''; } catch (e) {}
    this.name = cleanName(this.S.name || nm) || 'أنا'; this.col = cleanCol(this.S.col, COLS[0]);
    /* objsG: قطعكم اللي تحطونها. objsV: الأثاث الثابت للمكان الواقعي (مرسوم معه). objs = اللي بالمكان الحالي */
    this.objsG = new Map(); this.objsV = null; this.fixO = {}; this.objs = this.objsG; this.role = null; this.peer = null; this.conn = null; this.pending = null; this.accepted = false;
    /* الفيلا هي بيتنا: أول مرة (ومرة وحدة للي كان على «الليل») نفتح فيها. والضيف يروح لمكان صاحب المساحة */
    const gst = !!roomFrom(new URLSearchParams(location.search).get('lounge') || ''); if (!gst && !this.S.vh) { this.S.vh = 1; if (!PLACE_K.includes(this.S.place) || this.S.place === 'night') this.S.place = 'home'; }
    this.venueK = !gst && PLACE_K.includes(this.S.place) ? this.S.place : 'night'; this.muted = false; this.voxK = 'off'; this.vfx = null; this.spatial = false; this.mateVol = 1; this.cinT = 0; this.cin = 0; this.place = null; this.sel = null; this.keys = {};
    this.media = null; this.src = null; this.shareOut = null; this.shareIn = null; this.rtt = 0.12; this.syncT = 0; this.pingT = 0; this.sendT = 0; this.suppress = 0; this.seekHold = 0; this.t = 0;
    this.orbit = { yaw: 0, pitch: 0.42, dist: 7.5 }; this.tgt = new V3(0, 1.1, 3);
    /* الحضور: نظرة، إيماءات، ضمّة/مسك يد (لازم الاثنين يوافقون)، يد تحكم، جيروسكوب، وكاميرا الوجه */
    this.sitTr = null; this.standHold = 0; this.myHug = 0; this.oHug = 0; this.hugT = 0; this.myKiss = 0; this.oKiss = 0; this.kissT = 0; this.myBed = 0; this.oBed = 0; this.bedId = ''; this.myHold = false; this.oHold = false; this.oFace = false; this.turnT = 0;
    this.pad = new Pad(); this.padR = new PadRoom(this); this.gyro = new Gyro(); this._smp = {};
    /* مغيّر الصوت مقفول: يفتحه رمز المطور، أو تصريح موقّع من صاحب اللعبة (devmode.js) */
    this.vxOK = false; this.isOwn = false; this.oDid = ''; this.oVp = false; this._vlkN = 0;
    if (this.S.vlk && !lkOk(this.S.vlk)) delete this.S.vlk;
    this.snd = new SoundDesk(this); this.micK = '';
    this.dom(); this.three(); this.bind();
    this.loadLayout(this.S.objs || []);
    this.venue.amb.on = this.S.amb !== false; this.venue.tm = skyKey(this.S.vt); this.sky = new LoungeSky(this);
    if (this.venue.isReal(this.venueK)) { const k = this.venueK; this.venueK = 'night'; this.venue.set('night'); this.placeUI(); this.setPlace(k, false, true); } else { this.venue.set(this.venueK); this.placeUI(); }
    /* أصوات المكان تحتاج أول لمسة (قانون المتصفحات) */
    this.root.addEventListener('pointerdown', () => this.venue.wake(), { once: true, capture: true });
    /* الدعوة الموقّعة تجي بعد # (ما تروح لأي سيرفر)، ونشيلها من شريط العنوان */
    this.inv = invFrom(location.hash);
    if (this.inv) { const h = location.hash.replace(/(^#|&)inv=[^&]*/, '$1').replace(/^#&/, '#'); try { history.replaceState(null, '', location.pathname + location.search + (h === '#' ? '' : h)); } catch (e) {} }
    this.gate(roomFrom(new URLSearchParams(location.search).get('lounge') || ''));
    this.vxReady = this.vxInit();
    this.last = performance.now(); this.raf = requestAnimationFrame(this.loop);
  }
  get on() { return !!(this.conn && this.conn.open && this.accepted); }
  send(d) { try { if (this.conn && this.conn.open && this.accepted) this.conn.send(d); } catch (e) {} }

  /* ================= DOM ================= */
  dom() {
    if (!document.getElementById('lgCSS')) { const st = document.createElement('style'); st.id = 'lgCSS'; st.textContent = CSS + WEB_CSS + CLOUD_CSS + TALK_CSS + AUDIO_CSS + STEADY_CSS + PAD_CSS; document.head.appendChild(st); }
    const r = this.root = document.createElement('div'); r.id = 'lg'; r.innerHTML = HTML(); document.body.appendChild(r);
    this.$ = (s) => r.querySelector(s); this.cv = r.querySelector('canvas'); this.ov = this.$('#lgOv');
    for (const ev of ['pointerdown', 'pointermove', 'pointerup', 'touchstart', 'touchmove', 'touchend', 'click', 'dblclick', 'wheel', 'contextmenu', 'mousedown', 'mouseup']) r.addEventListener(ev, (e) => { e.stopPropagation(); if (ev === 'contextmenu') e.preventDefault(); }, { passive: ev !== 'contextmenu' && ev !== 'wheel' });
    const tray = this.$('#lgTray');
    tray.innerHTML = Object.entries(KINDS).map(([k, d]) => `<button data-k="${k}">${d.pic ? pic(d.pic) : icon(d.ic)}<span>${d.n}</span></button>`).join('') + `<button data-k="x">${icon('close')}<span>إغلاق</span></button>`;
    tray.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; this.tray(false); if (b.dataset.k !== 'x') this.startPlace(b.dataset.k); };
    this.$('#lgAdd').onclick = () => { if (!this.venue.furn) { this.toast('القطع تبان بالأماكن الثانية، مو بالسيارة 🙂', 2800); return; } if (this.venue.real) { this.furnished(); return; } this.cancelPlace(); this.tray(this.$('#lgTray').hidden); };
    this.$('#lgPlc').onclick = () => { if (this.panelOn && this._panel === 'place') this.closePanel(); else this.placePanel(); };
    this.$('#lgSit').onclick = () => this.toggleSit();
    this.$('#lgEmo').onclick = () => { this.cancelPlace(); this.emoTray(this.$('#lgEmoT').hidden); };
    this.$('#lgFace').onclick = () => this.toggleFace();
    this.$('#lgPX').onclick = () => this.closePanel();
    this.$('#lgAskN').onclick = () => { if (this._ask === 'walk') this.send({ t: 'wkN' }); if (this._ask === 'face') this.faceAccept(false); this.askOff(); };
    this.$('#lgAskY').onclick = () => { const k = this._ask, w = this._askW; this.askOff(); if (k === 'face') this.faceAccept(true); else if (k === 'hug') this.setHug(true); else if (k === 'kiss') this.setKiss(true); else if (k === 'bed') this.setBed(true, this.bedId); else if (k === 'hold') this.setHold(true); else if (k === 'walk' && WALK_K.includes(w) && this.on) { this.send({ t: 'wkY', w }); this.walkStart('guest', w); } };
    const emo = this.$('#lgEmoT');
    emo.innerHTML = `<button data-g="wave">${icon('hand')}<span>لوّح</span></button><button data-g="heart">${pic('heart')}<span>قلب</span></button><button data-g="laugh">${pic('laugh')}<span>ضحكة</span></button><button data-g="hug">${pic('hug')}<span>ضمّة</span></button><button data-g="kiss">${pic('kiss')}<span>بوسة</span></button><button data-g="bed">${pic('bed')}<span>السرير</span></button><button data-g="hold">${pic('hold')}<span>امسك يدي</span></button>`
      + `<button data-g="look">${pic('face')}<span>شكلي</span></button><button data-g="expr">${pic('smile')}<span>تعابيري</span></button>` + (Gyro.ok() ? `<button data-g="gyro">${pic('gyro')}<span>راسي بالجوال</span></button>` : '') + (PhoneVR.ok() ? `<button data-g="vr">${pic('vr')}<span>النظارة</span></button>` : '') + `<button data-g="x">${icon('close')}<span>إغلاق</span></button>`;
    emo.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const g = b.dataset.g; if (g !== 'hug' && g !== 'kiss' && g !== 'bed' && g !== 'hold' && g !== 'gyro' && g !== 'expr') this.emoTray(false); if (g === 'look') this.lookPanel(); else if (g === 'vr') this.vrSheet(); else if (g === 'gyro') this.toggleGyro(); else if (g === 'expr') this.toggleExpr(); else if (g !== 'x') this.doGest(g); };
    this.face = new FaceCam(r, icon('close'), () => this.faceOff());
    /* «تعابيري»: علامة حمرا طول ما الكاميرا تقرا ملامحك، وتطفيها بضغطة */
    this.expr = new ExprCam(() => this.exprOff(true));
    const xe = this.exEl = document.createElement('div'); xe.className = 'lgCamOn lgGl lgExOn'; xe.hidden = true;
    xe.innerHTML = '<b aria-hidden="true">🎭</b><i></i><span>الكاميرا تقرا تعابيرك — بجهازك بس</span><button type="button" aria-label="وقّف التعابير">' + icon('close') + '</button>';
    r.appendChild(xe); xe.querySelector('button').onclick = () => this.exprOff(false);
    this.web = new WebView(this); this.film = new FilmNight(this, icon);
    this.$('#lgScr').onclick = () => this.screenSheet();
    this.$('#lgCin').onclick = () => this.setCinema(!this.cinT);
    this.$('#lgExit').onclick = () => this.close();
    this.$('#lgInv').onclick = () => this.inviteSheet();
    this.$('#lgMic').onclick = () => this.toggleMic();
    this.$('#lgVox').onclick = () => { if (this.vxOK || this.S.vlk) this.voxPanel(); };
    this.$('#lgTalk').onclick = () => { if (this.isOwn && this.talk) this.talk.toggle(); };
    this.$('#lgSp').onclick = () => { if (this._panel === 'snd') this.closePanel(); else this.snd.open(); };
    this.$('#lgPP').onclick = () => this.mediaCtl('toggle');
    this.$('#lgRew').onclick = () => this.media && this.mediaCtl('seek', this.media.time - 10);
    this.$('#lgFfw').onclick = () => this.media && this.mediaCtl('seek', this.media.time + 10);
    this.$('#lgStop').onclick = () => this.stopAll(true);
    const sk = this.$('#lgSeek');
    sk.oninput = () => { this.seeking = true; if (this.media) this.$('#lgTime').textContent = fmt((sk.value / 1000) * this.media.dur) + ' / ' + fmt(this.media.dur); };
    sk.onchange = () => { this.seeking = false; if (this.media && this.media.dur) this.mediaCtl('seek', (sk.value / 1000) * this.media.dur); };
  }
  toast(t, ms = 3600) { if (this.vr && this.vr.on) this.vr.say(t, ms); const N = this.walking && window.__G && window.__G.net; if (N && N.c && N.c.say) { N.c.say(t); return; } const el = this.$('#lgToast'); el.textContent = t; el.classList.add('on'); clearTimeout(this._tt); this._tt = setTimeout(() => el.classList.remove('on'), ms); }
  stat(kind, text) { const el = this.$('#lgStat'); el.className = 'lgChip lgGl ' + kind; el.querySelector('span').textContent = text; }
  sheet(html) { this.$('#lgCard').innerHTML = html; this.$('#lgSheet').classList.add('on'); this.tray(false); this.select(null); }
  closeSheet() { this.$('#lgSheet').classList.remove('on'); }
  get sheetOn() { return this.$('#lgSheet').classList.contains('on'); }
  tray(on) { this.$('#lgTray').hidden = !on; this.$('#lgAdd').classList.toggle('on', !!on); if (on) { this.refreshTray(); this.emoTray(false); } }
  /* صندوق كلام الرفيقة بنفس مكان الأزرار: نرفع الأزرار فوقه، ولو ما فيه مكان نخفي الصندوق لين تتسكر */
  emoTray(on) {
    const t = this.$('#lgEmoT'), tk = this.$('#lgTk'); if (!t) return; t.hidden = !on; this.$('#lgEmo').classList.toggle('on', !!on); t.style.bottom = ''; if (tk) tk.classList.remove('lgUnder');
    if (on) { this.$('#lgTray').hidden = true; this.$('#lgAdd').classList.remove('on'); this.emoUI(); if (tk && !tk.hidden) { const r = tk.getBoundingClientRect(); if (r.top - t.offsetHeight - 8 > 64) t.style.bottom = (innerHeight - r.top + 8) + 'px'; else tk.classList.add('lgUnder'); } }
  }
  emoUI() { const t = this.$('#lgEmoT'); if (!t) return; const on = { hug: this.myHug > performance.now(), kiss: this.myKiss > performance.now(), bed: this.myBed > performance.now(), hold: this.myHold, gyro: this.gyro.on, expr: this.expr && this.expr.on }; t.querySelectorAll('button[data-g]').forEach((b) => b.classList.toggle('on', !!on[b.dataset.g])); }
  /* لوحة جانبية ما تقفل الحركة: تقدر تمشي وتلف وتجلس وهي مفتوحة (وبالجوال الطولي تطلع من تحت) */
  panel(kind, title, html, esc) { this.$('#lgPT').innerHTML = title; this.$('#lgPB').innerHTML = html; this.$('#lgPanel').classList.add('on'); this._panel = kind; this._panelEsc = esc || null; this.tray(false); this.emoTray(false); this.select(null); }
  closePanel() { const P = this.$('#lgPanel'); if (!P) return; const a = document.activeElement; if (a && P.contains(a)) a.blur(); P.classList.remove('on'); const f = this._panelEsc; this._panel = null; this._panelEsc = null; if (f) f(); }
  get panelOn() { return this.$('#lgPanel').classList.contains('on'); }
  refreshTray() {
    const nl = this.lightCount();
    this.$('#lgTray').querySelectorAll('button[data-k]').forEach((b) => { const d = KINDS[b.dataset.k]; if (!d) return; b.disabled = b.dataset.k !== 'tv' && ((d.light && nl >= MAX_LIGHTS) || this.count(b.dataset.k) >= d.max || this.objs.size >= MAX_OBJS); });
  }

  /* ضو الحدود من ورا على الشخصيات (لون وقوة المكان). يطفى وغرفة اللبس مفتوحة (فيها ضو حافة حقيقي)، ويرجع لضو المكان الحالي لما تتسكر */
  rimSet(r) { if (r !== undefined) this.rimC = r; const q = this.rimC, on = q && !(this.wd && this.wd.on), c = new THREE.Color(on ? q[0] : 0); RIM.value.set(c.r, c.g, c.b).multiplyScalar(on ? q[1] : 0); }
  /* ================= المشهد ================= */
  three() {
    const R = this.R = new THREE.WebGLRenderer({ canvas: this.cv, antialias: true, powerPreference: 'high-performance' });
    this.steady = new Steady(this); R.setPixelRatio(this.steady.ratio()); R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.1;
    const S = this.scene = new THREE.Scene(); S.background = new THREE.Color(0x030305); S.fog = new THREE.FogExp2(0x030305, 0.05);
    this.cam = new THREE.PerspectiveCamera(55, 1, 0.1, 200);
    this.hemi = new THREE.HemisphereLight(0x8a98c0, 0x060608, 0.85); S.add(this.hemi);
    this.tex = { ring: ringTex(), mute: muteTex(), steam: steamTex(), idle: idleTex() }; this.scrFx = new ScreenFx();
    const floor = this.floor = new THREE.Mesh(new THREE.CircleGeometry(60, 64), new THREE.MeshStandardMaterial({ color: 0x0c0c12, roughness: 0.48, metalness: 0.3, map: floorTex() }));
    floor.rotation.x = -Math.PI / 2; S.add(floor);
    this.lights = []; for (let i = 0; i < MAX_LIGHTS; i++) { const l = new THREE.PointLight(0xfff1dc, 0, 22, 2); l.userData.free = true; S.add(l); this.lights.push(l); }
    this.scrLight = new THREE.PointLight(0x9fb4ff, 0, 16, 2); S.add(this.scrLight);
    const n = 260, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = Math.random() * 7, r = 2 + Math.random() * 20; pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = 0.3 + Math.random() * 6; pos[i * 3 + 2] = Math.sin(a) * r; }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.motes = new THREE.Points(pg, new THREE.PointsMaterial({ map: this.tex.steam, color: 0xc7d2fe, size: 0.09, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); S.add(this.motes);
    this.venue = new Venue(this);
    this.ray = new THREE.Raycaster(); this.plane = new THREE.Plane(new V3(0, 1, 0), 0);
    /* 🌐 المتصفح السحابي على نفس الشاشة (يحتاج الرسّام والشعاع، فيجي بعدهم) */
    this.cloud = new CloudLink(this);
    /* 👗 غرفة اللبس (مانيكان على منصة عرض) */
    this.wd = new Wardrobe(this); this.talk = new Talk(this); this.talk.bind();
    this.me = new Avatar(this, this.name, this.col, this.lookObj()); this.me.pos.set(-0.8, 0, 3);
    /* وجهي الخاص إذا محفوظ على هذا الجهاز */
    this.faceRx = new FaceRx(); myFace().then((fo) => { if (!fo || !this.alive) return; this.myFaceO = fo; this.me.setFace(fo); this.myFaceSend(); });
    this.other = null; this.hearts = new Hearts(S); this.holo = new FaceHolo(S);
  }
  resize() {
    const w = this.root.clientWidth || innerWidth, h = this.root.clientHeight || innerHeight;
    if (w === this._w && h === this._h) return; this._w = w; this._h = h;
    this.R.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
  }

  /* ================= القطع ================= */
  count(k) { let n = 0; for (const r of this.objs.values()) if (r.o.k === k) n++; return n; }
  lightCount() { let n = 0; for (const r of this.objs.values()) if (KINDS[r.o.k].light) n++; return n; }
  findK(k) { for (const r of this.objs.values()) if (r.o.k === k) return r; return null; }
  cleanObj(o) {
    if (!o || typeof o !== 'object' || !KINDS[o.k] || typeof o.id !== 'string' || !/^[a-z0-9]{1,16}$/i.test(o.id)) return null;
    return { id: o.id, k: o.k, x: r2(num(o.x, -ROOM_R, ROOM_R)), z: r2(num(o.z, -ROOM_R, ROOM_R)), r: r2(num(o.r, -7, 7)), v: num(o.v, 0, 2) | 0 };
  }
  makeGroup(o, ghost) {
    const g = new THREE.Group(), body = new THREE.Mesh(geoOf(o.k, o.v), ghost ? GHOST : o.k === 'tv' ? BEZEL_MAT : MAT); g.add(body); const ex = {};
    if (o.k === 'lamp') { ex.bulb = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 10), new THREE.MeshBasicMaterial({ color: 0xfff4dd, toneMapped: false, fog: false })); ex.bulb.position.y = 1.55; g.add(ex.bulb); if (!ghost) { ex.halo = glowSprite(0xffe2b0, 1.5, 0.5); ex.halo.position.y = 1.58; g.add(ex.halo); } }
    if (o.k === 'orb') { ex.orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26, 2), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, fog: false })); ex.orb.position.y = 1.9; g.add(ex.orb); if (!ghost) { ex.halo = glowSprite(0xe8eeff, 2.6, 0.55); ex.orb.add(ex.halo); } }
    if (o.k === 'tv') {
      ex.scr = ghost ? new THREE.Mesh(screenGeo(16, 1), GHOST) : this.scrFx.surface(this.tex.idle); g.add(ex.scr);
      if (!ghost) { ex.bias = glowSprite(0x6d7cff, 1, 0.28); ex.bias.scale.set(TV_W * 1.7, TV_H * 1.9, 1); ex.bias.position.set(0, TV_Y, -0.12); ex.bias.material.fog = false; g.add(ex.bias); }
    }
    if (o.k === 'table' && !ghost) { ex.steam = []; for (const [x, z] of [[-0.17, 0.08], [0.19, -0.06]]) for (let i = 0; i < 2; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex.steam, transparent: true, depthWrite: false, opacity: 0 })); s.userData = { x, z, ph: i * 0.5 + Math.random() * 0.2 }; s.scale.setScalar(0.12); g.add(s); ex.steam.push(s); } }
    if (ghost) g.traverse((m) => { if (m.material && m.material !== GHOST && !m.isSprite) m.material = GHOST; });
    g.userData.ex = ex; return g;
  }
  addObj(raw, fromNet) {
    const o = this.cleanObj(raw); if (!o) return false;
    const have = this.objs.get(o.id);
    if (have && have.fix) return false;
    if (have) { have.o = o; have.g.position.set(o.x, 0, o.z); have.g.rotation.y = o.r; this.venue.shdDirty = true; if (!fromNet) this.send({ t: 'obj', o }); this.saveSoon(); return true; }
    const d = KINDS[o.k];
    if (this.objs === this.objsV) return false;
    if (this.objs.size >= MAX_OBJS || this.count(o.k) >= d.max || (d.light && this.lightCount() >= MAX_LIGHTS)) { if (!fromNet) this.toast(d.light ? 'وصلت لأقصى عدد أنوار (' + MAX_LIGHTS + ')' : 'وصلت للحد من هذي القطعة'); return false; }
    const g = this.makeGroup(o); g.position.set(o.x, 0, o.z); g.rotation.y = o.r; g.userData.lid = o.id; this.scene.add(g);
    const rec = { o, g, ex: g.userData.ex, light: null, seed: Math.random() * 9 };
    if (d.light) { const l = this.lights.find((x) => x.userData.free); if (l) { l.userData.free = false; rec.light = l; l.color.set(o.k === 'orb' ? 0xf2f5ff : 0xffe6c4); } }
    this.objs.set(o.id, rec); g.visible = this.venue.furn && !this.venue.real; this.venue.shdDirty = true;
    if (o.k === 'tv' && this.vEl) this.attachTex();
    if (!fromNet) this.send({ t: 'obj', o }); this.saveSoon(); return true;
  }
  delObj(id, fromNet) {
    const r = this.objs.get(id); if (!r || r.fix) return;
    if (r.light) { r.light.intensity = 0; r.light.userData.free = true; }
    r.g.removeFromParent(); r.g.traverse((m) => { if (m.isSprite && m.material) m.material.dispose(); }); this.objs.delete(id); this.venue.shdDirty = true;
    if (this.sel === id) this.select(null);
    if (this.me.sit && this.me.sit[0] === id) this.stand();
    if (!fromNet) this.send({ t: 'del', id }); this.saveSoon();
  }
  newId() { const a = new Uint8Array(5); crypto.getRandomValues(a); return (this.role === 'guest' ? 'g' : 'h') + Array.from(a, (b) => ABC[b % 31]).join(''); }
  loadLayout(list) { this.inG(() => { for (const id of [...this.objs.keys()]) this.delObj(id, true); for (const o of (Array.isArray(list) ? list : []).slice(0, MAX_OBJS)) this.addObj(o, true); }); }
  /* قطعكم تتغيّر من الشبكة وأنتم بالفيلا؟ نطبّقها على قطعكم، مو على أثاث الفيلا */
  inG(f) { const o = this.objs; this.objs = this.objsG; try { f(); } finally { this.objs = o; } }
  /* أثاث المكان الواقعي: الكنبات والسرير مرسومة معه، فقطعتها هنا صندوق مخفي للّمس بس. والشاشة هي نفسها */
  swapObjs(k) {
    const Q = k ? this.venue.siteOf(k) : null, S = Q && Q.spots; let to = this.objsG; this.objsV = null;
    if (S) {
      if (!this.fixO[k]) {
        const M = (this.fixO[k] = new Map()), add = (o, w, h, d) => { const g = o.k === 'tv' ? this.makeGroup(o) : new THREE.Group(); if (w) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), HITM); b.position.y = h / 2; b.visible = false; g.add(b); } g.position.set(o.x, 0, o.z); g.rotation.y = o.r; g.userData.lid = o.id; g.visible = false; this.scene.add(g); M.set(o.id, { o, g, ex: g.userData.ex || {}, light: null, seed: 0, fix: 1 }); };
        if (S.tv) add({ k: 'tv', v: 1, ...S.tv }); for (const q of S.sofas) add({ k: 'sofa', v: 0, ...q }, 2.3, 0.95, 1); if (S.bed) add({ k: 'bed', v: 0, ...S.bed }, 1.9, 0.75, 2.3);
      }
      to = this.objsV = this.fixO[k];
    }
    if (this.objs !== to) { for (const r of this.objs.values()) { r.g.visible = false; if (r.light) r.light.intensity = 0; } this.objs = to; this.bedId = ''; }
    for (const r of to.values()) r.g.visible = this.venue.furn; this.venue.shdDirty = true;
    const tv = this.findK('tv'); if (tv) { if (this.cloud && this.cloud.live) this.cloud.attach(); else if (this.vEl) { this.attachTex(); this.fitScreen(this.vEl.videoWidth, this.vEl.videoHeight); } else if (this.ovOn) this.scrFx.blackOut(tv.ex.scr); else this.scrFx.idle(tv.ex.scr, this.tex.idle); }
  }
  saveSoon() {
    if (this.role === 'guest') return; clearTimeout(this._svT);
    this._svT = setTimeout(() => { this.S.objs = [...this.objsG.values()].map((r) => r.o); this.persist(); }, 500);
  }
  persist() { try { localStorage.setItem(SKEY, JSON.stringify(this.S)); } catch (e) {} }

  /* ================= وضع القطع ================= */
  furnished() { const p = placeOf(this.venueK); this.toast(p.ic + ' المكان هنا مفروش وجاهز. قطعكم تحطونها بمكان «الليل»', 3200); }
  startPlace(k, moveId) {
    this.cancelPlace(); this.select(null); this.tray(false);
    const d = KINDS[k]; if (!d) return;
    if (this.venue.real) { this.furnished(); return; }
    if (!moveId && k === 'tv' && this.findK('tv')) moveId = this.findK('tv').o.id;
    if (!moveId && (this.count(k) >= d.max || (d.light && this.lightCount() >= MAX_LIGHTS))) { this.toast(d.light ? 'وصلت لأقصى عدد أنوار (' + MAX_LIGHTS + ')' : 'وصلت للحد من هذي القطعة'); return; }
    const rec = moveId && this.objs.get(moveId), v = rec ? rec.o.v : (k === 'plant' ? (Math.random() * 3) | 0 : 0);
    const ghost = this.makeGroup({ k, v }, true); this.scene.add(ghost);
    const f = this.camFwd(), p = this.me.pos.clone().addScaledVector(f, k === 'tv' ? 6 : 2.4);
    this.place = { k, v, id: moveId || null, g: ghost, p, r: rec ? rec.o.r : 0 }; this.aimGhost(p);
    if (rec) rec.g.visible = false;
    if (window.Pad && window.Pad.using) this.toast('حرّكها بالعصا، LB وRB تدوّرها، وA تحطها — B إلغاء', 5000);
    else this.toast((rec ? 'اضغط المكان الجديد على الأرض' : 'اضغط على الأرض عشان تحط ال' + d.n.replace(/^ال/, '')) + ' — أو «أضف» للإلغاء', 5000);
  }
  aimGhost(p) {
    const P = this.place; if (!P) return; P.p.copy(p); this.venue.clampPos(P.p);
    if (!P.id && !P.man) { const dx = this.me.pos.x - P.p.x, dz = this.me.pos.z - P.p.z; if (dx * dx + dz * dz > 0.5) P.r = Math.round(Math.atan2(dx, dz) / (Math.PI / 4)) * (Math.PI / 4); }
    P.g.position.set(P.p.x, 0, P.p.z); P.g.rotation.y = P.r;
  }
  commitPlace(p) {
    const P = this.place; if (!P) return; this.aimGhost(p);
    const o = P.id ? { ...this.objs.get(P.id).o, x: P.p.x, z: P.p.z } : { id: this.newId(), k: P.k, x: P.p.x, z: P.p.z, r: P.r, v: P.v };
    this.cancelPlace(); this.addObj(o);
    if (o.k === 'orb' || o.k === 'lamp') { if (!this._lit) { this._lit = true; this.toast('نوّرت المكان ✨'); } }
  }
  cancelPlace() { const P = this.place; if (!P) return; P.g.removeFromParent(); if (P.id && this.objs.get(P.id)) this.objs.get(P.id).g.visible = true; this.place = null; }
  select(id) {
    this.sel = id; const el = this.$('#lgSel'); if (!el) return;
    if (!id || !this.objs.get(id)) { el.hidden = true; this.sel = null; return; }
    const k = this.objs.get(id).o.k, fix = this.objs.get(id).fix;
    el.innerHTML = (k === 'sofa' ? `<button data-a="sit">${icon('sofa')}<span>اجلس</span></button>` : '') + (k === 'bed' ? `<button data-a="bed">${pic('bed')}<span>حضن السرير</span></button>` : '') + (fix ? (k === 'tv' ? `<button data-a="scr">${icon('tv')}<span>وش نشوف؟</span></button><button data-a="cin">${icon('cinema')}<span>سينما</span></button>` : '') : `<button data-a="rot">${icon('rotate')}<span>دوّر</span></button><button data-a="mov">${icon('move')}<span>انقل</span></button><button data-a="del" class="dng">${icon('trash')}<span>شيل</span></button>`);
    el.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const r = this.objs.get(id); if (!r) return this.select(null);
      if (b.dataset.a === 'scr') { this.select(null); this.$('#lgScr').click(); return; }
      if (b.dataset.a === 'cin') { this.select(null); this.setCinema(true); return; }
      if (b.dataset.a === 'rot') this.addObj({ ...r.o, r: wrapA(r.o.r + Math.PI / 4) });
      if (b.dataset.a === 'mov') this.startPlace(r.o.k, id);
      if (b.dataset.a === 'del') this.delObj(id);
      if (b.dataset.a === 'sit') { this.goSit(id); this.select(null); }
      if (b.dataset.a === 'bed') { this.select(null); this.setBed(!(this.myBed > performance.now()), id); } };
    el.hidden = false;
  }

  /* ================= الحركة والجلوس ================= */
  camFwd() { return new V3(-Math.sin(this.orbit.yaw), 0, -Math.cos(this.orbit.yaw)); }
  seatOk(id) { return id === CAR_ID ? this.venue.k === 'car' : id === SUN_ID ? !!this.venue.bedAt(0) : !!this.objs.get(id); }
  /* كل أماكن الجلوس: الكنب وكراسي الشمس */
  seats() { const A = this._seats || (this._seats = []); A.length = 0; for (const r of this.objs.values()) if (r.o.k === 'sofa') A.push([r.o.id, 0], [r.o.id, 1]); for (let i = 0; i < 2; i++) if (this.venue.bedAt(i)) A.push([SUN_ID, i]); return A; }
  seatRot(id) { if (id === CAR_ID || id === SUN_ID) return Math.PI; const r = this.objs.get(id); return r ? r.o.r : 0; }
  seatOf(id, i) { if (id === CAR_ID) return this.venue.seat(i); if (id === SUN_ID) return this.venue.bedAt(i); const r = this.objs.get(id); if (!r) return null; const o = r.o, sx = i ? 0.48 : -0.48, sz = 0.06, c = Math.cos(o.r), s = Math.sin(o.r); return { x: o.x + sx * c + sz * s, z: o.z - sx * s + sz * c, yaw: o.r, fx: o.x + sx * c + 0.95 * s, fz: o.z - sx * s + 0.95 * c }; }
  goSit(id, idx) {
    if (this.me.lie || this.myBed > performance.now()) this.setBed(false);
    const oth = this.other && this.other.sit;
    if (idx == null) { const a = this.seatOf(id, 0), b = this.seatOf(id, 1); idx = oth && oth[0] === id ? 1 - oth[1] : (Math.hypot(a.x - this.me.pos.x, a.z - this.me.pos.z) <= Math.hypot(b.x - this.me.pos.x, b.z - this.me.pos.z) ? 0 : 1); }
    if (oth && oth[0] === id && oth[1] === idx) idx = 1 - idx;
    const s = this.seatOf(id, idx); if (!s) return;
    this.stand(true); this.walk = { x: s.fx, z: s.fz, sit: [id, idx] };
  }
  /* القيام: من الكنبة يتقدم خطوة لقدّام بنعومة (مو قفزة)، ومن الأرض يقوم بمكانه */
  stand(quick) {
    const m = this.me; if (m.floor) { m.floor = false; this.standHold = quick ? 0 : 0.35; }
    if (!m.sit) return; const s = this.seatOf(m.sit[0], m.sit[1]); m.sit = null;
    if (s) { if (quick) m.pos.set(s.fx, 0, s.fz); else this.sitTr = { ax: m.pos.x, az: m.pos.z, bx: s.fx, bz: s.fz, t: 0, d: 0.55, yaw: null }; }
  }
  /* الجلوس: يلف ويرجع لورا على الكنبة بنعومة (٠٫٧ ث)، أو مباشرة إذا كان بعيد (السينما) */
  sitNow(id, idx, snap) {
    const s = this.seatOf(id, idx), m = this.me; if (!s) return;
    m.sit = [id, idx]; m.floor = false; m.spd = 0; this.walk = null;
    if (snap || Math.hypot(m.pos.x - s.x, m.pos.z - s.z) > 2.5) { m.pos.set(s.x, 0, s.z); m.yaw = s.yaw; this.sitTr = null; }
    else this.sitTr = { ax: m.pos.x, az: m.pos.z, bx: s.x, bz: s.z, t: 0, d: id === SUN_ID ? 1.1 : 0.7, yaw: s.yaw };
    if (id === SUN_ID && !(this.vr && this.vr.on) && !this.cinT) { this.orbit.yaw = s.yaw - Math.PI + 0.55; this.orbit.pitch = 0.3; this.orbit.dist = Math.min(this.orbit.dist, 3.6); }
  }
  freeSeat(maxD) {
    let best = null, bd = maxD; const oth = this.other && this.other.sit, m = this.me;
    for (const [id, i] of this.seats()) { if (oth && oth[0] === id && oth[1] === i) continue; const s = this.seatOf(id, i), d = Math.hypot(s.fx - m.pos.x, s.fz - m.pos.z); if (d < bd) { bd = d; best = [id, i]; } }
    return best;
  }
  /* زر «اجلس / قوم»: أقرب مكان فاضي بالكنبة (لين ٣٫٥ متر)، وإذا ما فيه كنبة قريبة يجلس على الأرض بمكانه */
  toggleSit() {
    /* بالسرير: «قوم» يقومك من السرير */
    if (this.me.lie || this.myBed > performance.now()) { this.setBed(false); return; }
    if (!this.venue.walk) { this.toast('إنتو بالسيارة 🚗 — تنزلون لما تختارون مكان ثاني من «المكان»', 3200); return; }
    const m = this.me; this.select(null);
    if (m.sit || m.floor || (this.walk && this.walk.sit)) { if (this.walk && this.walk.sit) this.walk = null; this.stand(); return; }
    if (this.myHug) this.setHug(false);
    const seat = this.freeSeat(3.5);
    if (seat) this.goSit(seat[0], seat[1]); else { this.walk = null; m.floor = true; m.spd = 0; this.floorRoom(); }
  }
  sitUI() {
    const b = this.$('#lgSit'), up = !!(this.me.sit || this.me.floor || this.me.lie || (this.walk && this.walk.sit)), ns = up || !this.venue.bedAt(0) ? null : this.freeSeat(3.5), st = up ? 1 : ns && ns[0] === SUN_ID ? 2 : 0;
    if (st === this._sitUp) return; this._sitUp = st;
    b.innerHTML = pic(up ? 'stand' : 'sit') + '<span>' + (up ? 'قوم' : st ? 'انسدح' : 'اجلس') + '</span>'; b.classList.toggle('on', up);
  }
  moveMe(dt) {
    const m = this.me, K = this.keys, o = this.other, pad = this.padS; let dx = 0, dz = 0;
    let kx = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0), kz = (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0), mag = kx || kz ? 1 : 0, run = K.ShiftLeft || K.ShiftRight;
    if (pad && Math.hypot(pad.mx, pad.my) > 0.05) { kx = pad.mx; kz = -pad.my; mag = Math.min(1, Math.hypot(kx, kz)); run = mag > 0.92; }
    let want = 0, face = null, lead = false, fol = false; const px = m.pos.x, pz = m.pos.z, near = o && !o.sit && !o.floor && !(o.lieK > 0.05);
    this.standHold = Math.max(0, this.standHold - dt);
    /* بالسيارة: كل واحد بمقعده (صاحب المساحة يسوق)، وما فيه مشي */
    if (!this.venue.walk) {
      if (!m.sit) this.sitNow(CAR_ID, this.role === 'guest' ? 1 : 0, true);
      if (mag && !this._carHi) { this._carHi = true; this.toast('إنتو بالسيارة 🚗 — اختار مكان ثاني من «المكان» عشان تنزلون', 3800); }
      m.spd = 0; this.walk = null; return;
    }
    if (this.bedTick(m, dt)) { if (mag && this.myBed) this.setBed(false); return; }
    if (this.sitTr) {
      const T = this.sitTr; T.t = Math.min(1, T.t + dt / T.d); const k = T.t * T.t * (3 - 2 * T.t);
      m.pos.x = T.ax + (T.bx - T.ax) * k; m.pos.z = T.az + (T.bz - T.az) * k; if (T.yaw != null) m.yaw += wrapA(T.yaw - m.yaw) * ease(10, dt);
      m.spd = 0; if (T.t >= 1) this.sitTr = null; return;
    }
    const hugOn = this.hugOn;
    if (mag && !this.cinT) {
      if (m.sit || m.floor) { this.stand(); return; }
      if (this.standHold > 0) return;
      this.walk = null; if (this.myHug) this.setHug(false); if (this.myKiss) this.setKiss(false);
      const y = this.orbit.yaw; dx = -Math.sin(y) * kz + Math.cos(y) * kx; dz = -Math.cos(y) * kz - Math.sin(y) * kx;
      const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; want = run ? 3.4 : 0.4 + 1.1 * mag; lead = true;
    } else if ((hugOn || this.kissOn) && o && !m.sit && !m.floor) {
      /* الضمّة والبوسة: كل واحد يمشي لنص المسافة ويوقف مقابل الثاني */
      const ux = m.pos.x - o.pos.x, uz = m.pos.z - o.pos.z, ul = Math.hypot(ux, uz) || 1, gp = this.kissOn ? 0.34 : 0.36, tx = o.pos.x + (ux / ul) * gp, tz = o.pos.z + (uz / ul) * gp, ex = tx - m.pos.x, ez = tz - m.pos.z, d = Math.hypot(ex, ez);
      if (d > 0.03) { dx = ex / d; dz = ez / d; want = Math.min(1.3, d * 2.5); }
      face = Math.atan2(o.pos.x - m.pos.x, o.pos.z - m.pos.z);
    } else if (this.walk && !m.sit) {
      const gx = this.walk.x - m.pos.x, gz = this.walk.z - m.pos.z, d = Math.hypot(gx, gz), wp = this.venue.way(m, this.walk.x, this.walk.z), ex = wp.x - m.pos.x, ez = wp.z - m.pos.z, el = Math.hypot(ex, ez) || 1; lead = this.walk.face == null;
      /* المكان اللي اخترته واقف فيه شريكي: أوقف عنده، ما أدور حواليه */
      const at = near && !this.walk.sit && !this.touchQ && lead ? Math.hypot(this.walk.x - o.pos.x, this.walk.z - o.pos.z) < 0.6 && Math.hypot(o.pos.x - m.pos.x, o.pos.z - m.pos.z) < gapOf(m, o) + 0.05 : false;
      if (at) this.walk = null;
      else if (d < 0.06) { const w = this.walk; this.walk = null; if (w.sit) this.sitNow(w.sit[0], w.sit[1]); }
      else { dx = ex / el; dz = ez / el; want = this.walk.face != null ? Math.min(0.45, d * 2 + 0.1) : Math.min(d > 5 ? 3.2 : 1.5, d * 3 + 0.2); if (this.walk.face != null) face = this.walk.face; }
    } else if (this.holdOn && near && !m.sit && !m.floor && !o.bot && !(o.hfAt > performance.now() - 450)) {
      /* ماسكين يد: إذا مشى الثاني من نفسه نمشي جنبه بدون ما تضغط شي. ولو هو اللي يلحقني ما ألحقه (كانوا يدورون حول بعض بنفس المكان) */
      const F = this._fo || (this._fo = {}); fol = follow(m, o, this._fs || (this._fs = {}), dt, F); if (fol) { dx = F.x; dz = F.z; want = F.want; face = F.yaw; }
    } else if (this._fs) { this._fs.side = 0; this._fs.t = 0; }
    this.folOn = fol;
    if (lead && near && want > 0) {
      const hold = this.holdOn, q = this._sd || (this._sd = { x: 0, z: 0, sd: 0 }), d = Math.hypot(o.pos.x - m.pos.x, o.pos.z - m.pos.z);
      /* ماسك يدها وهي واقفة بطريقي: أمشي بهدوء لين تصير جنبي. ومن غير مسك يد: ألف حواليها */
      if (hold) { if (d < 0.8 && (dx * (o.pos.x - m.pos.x) + dz * (o.pos.z - m.pos.z)) / (d || 1) > 0.35) want = Math.min(want, 0.5); }
      else if (this.walk && !this.touchQ) { q.x = dx; q.z = dz; steer(m, o, q, gapOf(m, o), q); dx = q.x; dz = q.z; }
    }
    m.spd += (want - m.spd) * ease(want > m.spd ? 6 : 10, dt);
    if (m.spd > 0.02 && (dx || dz)) { m.pos.x += dx * m.spd * dt; m.pos.z += dz * m.spd * dt; this.venue.clampPos(m.pos); m.yaw += wrapA((face != null && (fol || m.spd < 0.5) ? face : Math.atan2(dx, dz)) - m.yaw) * ease(10, dt); this.turnT = 0; }
    else {
      if (!want) m.spd = m.spd < 0.03 ? 0 : m.spd;
      if (face != null) m.yaw += wrapA(face - m.yaw) * ease(6, dt);
      else if (!m.sit && !m.floor && m.look) {
        /* واقف ويطالع بعيد لجنب: بعد لحظة يلف جسمه بخطوات صغيرة */
        const rel = wrapA(m.look.y - m.yaw);
        if (Math.abs(rel) > 1.0) this.turnT += dt; else if (Math.abs(rel) < 0.35) this.turnT = 0;
        if (this.turnT > 0.6) m.yaw += wrapA(m.look.y - Math.sign(rel) * 0.3 - m.yaw) * ease(3.2, dt);
      }
    }
    /* المساحة الشخصية: وأنا أمشي ما أدخل بجسمه أبداً (الضمّة والبوسة واللمس لهم مسافاتهم) */
    if (o && (m.spd > 0.02 || fol) && !m.sit && !m.floor && !hugOn && !this.kissOn && !this.touchQ && !m.touch && !(o.lieK > 0.05) && !(this.walk && (this.walk.sit || this.walk.face != null))) keepOut(m, o, o.floor ? 0.6 : Math.max(gapOf(m, o), this.holdOn ? 0.52 : 0), px, pz, dt);
  }
  /* جلست بالأرض وشريكي جالس قريب مرة قدامي: أرجع شوي وأنا أجلس، عشان السيقان ما تتداخل */
  floorRoom() {
    const m = this.me, o = this.other; if (!o || o.bot || !o.floor) return; const ux = m.pos.x - o.pos.x, uz = m.pos.z - o.pos.z, l = Math.hypot(ux, uz); if (l >= FLOOR_D - 0.04 || l < 0.05) return;
    const q = this.venue.clampPos({ x: o.pos.x + (ux / l) * FLOOR_D, z: o.pos.z + (uz / l) * FLOOR_D }); this.sitTr = { ax: m.pos.x, az: m.pos.z, bx: q.x, bz: q.z, t: 0, d: 0.5, yaw: null };
  }
  /* ================= الحضور ================= */
  lookObj() { return cleanLook(this.S.look); }
  setMyLook(o) { const was = this.S.look && this.S.look.cf; this.S.look = cleanLook({ ...this.S.look, ...o }); this.persist(); this.me.setStyle(this.S.look); this.send({ t: 'lk', ...this.S.look, col: this.col, nm: this.name }); if (this.S.look.cf && !was) this.myFaceSend(); }
  /* وجهي الخاص للشريك: بس إذا لابسه، عبر القناة المباشرة (مشفّرة)، قطع صغيرة */
  myFaceSend() { const fo = this.myFaceO; if (!fo || fo.peer || !this.lookObj().cf || !(this.conn && this.conn.open && this.accepted)) return; for (const m of faceChunks(fo)) this.send(m); }
  setMyFace(fo) { this.myFaceO = fo; this.me.setFace(fo); if (fo) this.myFaceSend(); }
  /* صاحب المساحة يعرض على شريكته وجهها الخاص (من الخزنة) مع لبس يختاره — ما يصير شي إلا إذا وافقت هي */
  offerFace(look) {
    const fo = this.vaultFO, nm = this.other ? this.other.name : 'شريكك';
    if (!fo) return false;
    if (!(this.other && this.conn && this.conn.open && this.accepted)) { this.toast('شريكك مو موجود الحين — أول ما يدخل تقدر ترسل له', 3600); return false; }
    if (this._offT > performance.now()) { this.toast('⏳ أرسلنا قبل شوي — ننتظر رده', 2600); return false; }
    const r = cleanReal({ pp: fo.base, ...look }); this._offT = performance.now() + 15000; this._offerOut = 1;
    for (const m of faceChunks(fo, { o: 1, po: r.po, fg: r.fg, oc: r.oc, jw: r.jw, ln: r.ln, fb: r.fb })) this.send(m);
    this.toast('⏳ أرسلنا لـ' + nm + ' — يلبسه إذا وافق', 3600); return true;
  }
  faceOffered(f, d) {
    if (this._faceNoT > performance.now() || this._ask) { this.send({ t: 'fa', ok: 0 }); return; }
    const r = cleanReal({ pp: f.base, po: d.po, fg: d.fg, oc: d.oc, jw: d.jw, ln: d.ln, fb: d.fb }); this._offer = { f, look: { pp: r.pp, po: r.po, fg: r.fg, oc: r.oc, jw: r.jw, ln: r.ln, fb: r.fb } };
    this._ask = 'face'; this.$('#lgAskT').textContent = (this.other ? this.other.name : 'شريكك') + ' يبي يلبّسك وجهك الخاص · ' + outfitName(r.po, r.oc);
    this.$('#lgAskY').innerHTML = '<span>✨ موافق</span>'; this.$('#lgAsk').hidden = false;
  }
  faceAccept(yes) {
    const o = this._offer; this._offer = null; if (!o) return;
    if (!yes) { this._faceNoT = performance.now() + 20000; this.send({ t: 'fa', ok: 0 }); return; }
    faceObj(o.f).then((fo) => {
      if (!this.alive) return; fo.peer = true; this.myFaceO = fo; this.me.setFace(fo);
      this.send({ t: 'fa', ok: 1 }); this.setMyLook({ ...o.look, cf: 1 });
      this.toast('✨ لبست وجهك الخاص — يبقى بالذاكرة بس ويروح أول ما تطلع', 4200);
    }).catch(() => this.send({ t: 'fa', ok: 0 }));
  }
  lookHTML(pre) {
    const sw = (id, list, lab) => `<div class="lgLab">${lab}</div><div class="lgCols" id="${pre}${id}">${list.map((c) => `<button data-c="${c}" style="background:${c}" aria-label="${lab}"></button>`).join('')}</div>`;
    return `<div class="lgLab">الشخصية</div><button class="lgBtn pri" id="${pre}Wd">👗 <span>غرفة اللبس</span></button><button class="lgBtn" id="${pre}Ov" hidden></button><div class="lgNote" id="${pre}WdN"></div><div class="lgLab">الشكل البسيط</div><div class="lgSt" id="${pre}St">${STYLES.map((x) => `<button data-s="${x}">${STYLE_N[x]}</button>`).join('')}</div>` + sw('Hc', HAIR, 'لون الشعر أو الغطاء') + sw('Sk', SKIN, 'لون البشرة');
  }
  lookWire(pre) {
    const $ = (s) => this.$('#' + pre + s);
    const paint = () => { const L = this.lookObj(); $('WdN').textContent = L.pp ? 'لابس الحين: ' + (L.cf ? 'وجهي الخاص' : PEOPLE[L.pp].n) + ' · ' + outfitName(L.po, L.oc) : 'الحين بالشكل البسيط (الأشكال تحت).'; $('St').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.s === L.st)); $('Hc').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.c === L.hc)); $('Sk').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.c === L.sk)); const ov = L.pp ? overSwap(L.po) : null; $('Ov').hidden = !ov; if (ov) $('Ov').textContent = ov.n; };
    const on = (id, key, attr) => { $(id).onclick = (e) => { const b = e.target.closest('button'); if (!b) return; this.setMyLook({ [key]: b.dataset[attr] }); paint(); }; };
    on('St', 'st', 's'); on('Hc', 'hc', 'c'); on('Sk', 'sk', 'c'); paint();
    /* فستان البحر: يلبسه فوق البكيني أو يشيله، وشريكه يشوف التبديل على طول */
    $('Ov').onclick = () => { const L = this.lookObj(), ov = L.pp ? overSwap(L.po) : null; if (!ov) return; this.setMyLook({ po: ov.po }); this.toast(OUTFITS[ov.po].un ? '👗 لبست فستان البحر' : '👙 شلت فستان البحر', 2200); paint(); };
    $('Wd').onclick = () => { if (this.vr && this.vr.on) { this.toast('اطلع من النظارة أول، وبعدين افتح غرفة اللبس'); return; } this.onWardrobeClose = paint; this.wd.open(); };
  }
  lookPanel() {
    this.panel('look', pic('face') + '<span>شكلي</span>', `<input id="lgPNm" maxlength="16" placeholder="اسمك" autocomplete="off"><div class="lgLab">لونك</div><div class="lgCols" id="lgPCol">${COLS.map((c) => `<button data-c="${c}" style="background:${c}" aria-label="لون"></button>`).join('')}</div>${this.lookHTML('lgP')}<div class="lgLab">يديني بالضمّة</div><div class="lgSt" id="lgPHg">${HUG_AT.map((x) => `<button data-h="${x}">${HAND_N[x]}</button>`).join('')}</div><div class="lgLab">يديني بالبوسة</div><div class="lgSt" id="lgPKs">${KISS_AT.map((x) => `<button data-h="${x}">${HAND_N[x]}</button>`).join('')}</div><button class="lgBtn" id="lgPLf"></button><button class="lgBtn" id="lgPBk"></button><p class="lgNote">شريكك يشوف التغيير على طول. الضحكة يعرفها جهازك من إيقاع صوتك، ويوصل لشريكك بس إنك تضحك (بدون صوت).</p>`);
    const bk = this.$('#lgPBk'), bkP = () => { bk.innerHTML = pic('bed') + ' اللحاف بالسرير: ' + (this.S.blk !== 0 ? 'شغّال' : 'طافي'); bk.classList.toggle('pri', this.S.blk !== 0); }; bkP(); bk.onclick = () => { this.S.blk = this.S.blk !== 0 ? 0 : 1; this.persist(); bkP(); };
    const lf = this.$('#lgPLf'), lfP = () => { lf.innerHTML = pic('laugh') + ' وجهي يضحك لما أضحك: ' + (this.S.laughAuto !== 0 ? 'شغّال' : 'طافي'); lf.classList.toggle('pri', this.S.laughAuto !== 0); }; lfP();
    lf.onclick = () => { this.S.laughAuto = this.S.laughAuto !== 0 ? 0 : 1; this.persist(); lfP(); };
    const nm = this.$('#lgPNm'); nm.value = this.name === 'أنا' ? '' : this.name;
    const paint = () => this.$('#lgPCol').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.c === this.col)); paint();
    const keep = () => { this.name = cleanName(nm.value) || 'أنا'; this.S.name = this.name; this.S.col = this.col; this.persist(); this.me.setLook(this.name, this.col); this.send({ t: 'lk', ...this.lookObj(), col: this.col, nm: this.name }); };
    nm.onchange = keep; this.$('#lgPCol').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; this.col = cleanCol(b.dataset.c); paint(); keep(); };
    this.lookWire('lgP');
    /* وين تنحط يديني: كل واحد يختار ليديه، وشريكه يشوفها على طول. «على الظهر» = الأصلي */
    const hg = this.$('#lgPHg'), ks = this.$('#lgPKs'), hp = () => { const L = this.lookObj(); hg.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.h === L.hug)); ks.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.h === L.kis)); };
    hg.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; this.setMyLook({ hug: b.dataset.h }); hp(); };
    ks.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; this.setMyLook({ kis: b.dataset.h }); hp(); }; hp();
  }
  /* إيماءة: تلويح/قلب فوري، والضمّة ومسك اليد طلب لازم الثاني يوافق عليه */
  doGest(k) {
    if (k === 'wave' || k === 'heart' || k === 'laugh') { if (this.me.gest) return; this.me.gesture(k); this.send({ t: 'g', k }); return; }
    if (k === 'hug') this.setHug(!(this.myHug > performance.now()));
    if (k === 'kiss') this.setKiss(!(this.myKiss > performance.now()));
    if (k === 'bed') this.setBed(!(this.myBed > performance.now()));
    if (k === 'hold') this.setHold(!this.myHold);
  }
  get hugOn() { const n = performance.now(), o = this.other; return !!(o && this.myHug > n && this.oHug > n && Math.hypot(o.pos.x - this.me.pos.x, o.pos.z - this.me.pos.z) < 3.4); }
  /* البوسة: نفس فكرة الضمّة — الاثنين لازم يوافقون (مع شريكك، أو مع الرفيقة الذكية) */
  get kissOn() { const n = performance.now(), o = this.other; return !!(o && this.myKiss > n && this.oKiss > n && Math.hypot(o.pos.x - this.me.pos.x, o.pos.z - this.me.pos.z) < 3.4); }
  get holdOn() {
    const o = this.other, m = this.me; if (!o || !this.myHold || !this.oHold) return false;
    if (m.sit && o.sit) return m.sit[0] === o.sit[0];
    return !m.sit && !o.sit && !m.floor && !o.floor && Math.hypot(o.pos.x - m.pos.x, o.pos.z - m.pos.z) < 1.25;
  }
  setHug(on) {
    if (on && this.me.lie) { this.toast('إنتو بحضن بعض بالسرير 🤍', 2600); return; }
    if (on && !this.venue.walk) { this.toast('الضمّة برّا السيارة 🙂 — بس تقدرون تمسكون يد بعض', 3200); return; }
    if (on && !this.on && !this.botOn) { this.toast('الضمّة تحتاج شريكك يكون معك'); return; }
    const was = this.myHug > performance.now(); this.myHug = on ? performance.now() + 12000 : 0; this.hugT = 0; this.askOff('hug'); if (this.botOn) { if (on && this.other) this.other.handHug = HUG_PAIR[this.me.handHug] || 'back'; this.talk.accept('hug', on); }
    if (on) { if (this.me.sit || this.me.floor) this.stand(true); this.walk = null; if (!(this.oHug > performance.now())) this.toast('طلبت ضمّة — ننتظر ' + (this.other ? this.other.name : 'شريكك') + ' يوافق'); }
    if (on || was) this.send({ t: 'g', k: 'hug', on: on ? 1 : 0 }); this.emoUI();
  }
  setKiss(on) {
    if (on && !this.venue.walk) { this.toast('البوسة برّا السيارة 🙂', 3000); return; }
    if (on && !this.on && !this.botOn) { this.toast('البوسة تحتاج شريكك يكون معك 💗', 3200); return; }
    if (on && this.botOn && this.talk.faceT) { this.toast('وجهها الخاص على الرفيقة للتجربة بس 💗 البوسة بوجهها تكون معها هي لما توافق — جرّب البوسة بشخصية ثانية', 4600); return; }
    const now = performance.now(), was = this.myKiss > now, kissed = was && this.kissT > 0.5; this.myKiss = on ? now + 15000 : 0; this.kissT = 0; this.askOff('kiss'); if (this.botOn) { if (on && this.other) this.other.handKiss = KISS_PAIR[this.me.handKiss] || 'back'; this.talk.accept('kiss', on); }
    /* بعد البوسة: خطوة صغيرة لورا وهو لسا يطالع فيها (ما يلف ظهره) */
    if (!on && kissed && this.other && !this.me.sit && !this.me.floor && !this.me.lie) { const m = this.me, o = this.other, ux = m.pos.x - o.pos.x, uz = m.pos.z - o.pos.z, ul = Math.hypot(ux, uz); if (ul > 0.05 && ul < 0.5) { const q = this.venue.clampPos({ x: o.pos.x + (ux / ul) * 0.46, z: o.pos.z + (uz / ul) * 0.46 }); this.walk = { x: q.x, z: q.z, face: Math.atan2(-ux, -uz) }; } }
    if (on) { if ((this.me.sit || this.me.floor) && !this.me.lie) this.stand(true); this.walk = null; if (!(this.oKiss > now)) this.toast('طلبت بوسة 💋 — ننتظر ' + (this.other ? this.other.name : 'شريكك') + ' يوافق'); }
    if (on || was) this.send({ t: 'g', k: 'kiss', on: on ? 1 : 0 }); this.emoUI();
  }
  setHold(on) {
    if (on && this.me.lie) { this.toast('إنتو بحضن بعض بالسرير 🤍', 2600); return; }
    if (on && !this.on && !this.botOn) { this.toast('مسك اليد يحتاج شريكك يكون معك'); return; }
    const was = this.myHold; this.myHold = !!on; this.askOff('hold'); if (this.botOn) this.talk.accept('hold', on);
    if (on && !this.oHold) this.toast('طلبت تمسك يده — ننتظر ' + (this.other ? this.other.name : 'شريكك') + ' يوافق');
    if (on !== was) this.send({ t: 'g', k: 'hold', on: on ? 1 : 0 }); this.emoUI();
  }
  /* حضن السرير: نفس الموافقة (الاثنين لازم يوافقون، وأي واحد يقدر يقوم). لو ما فيه سرير نحط واحد قدّامك */
  get bedOn() { const n = performance.now(), o = this.other, b = this.bedId && this.objs.get(this.bedId); return !!(o && b && b.o.k === 'bed' && this.venue.walk && this.myBed > n && this.oBed > n); }
  /* اللحاف ينسحب عليهم لما يستلقون سوا (يتقفل من «شكلي») */
  blanketTick(dt, o) {
    const m = this.me, B = this.blk; if (!B && !(m.lie && m.lieK > 0.9 && o && o.lie)) return; const r = this.bedId && this.objs.get(this.bedId);
    if (!B) this.blk = new Blanket(this.scene, new URL('../shared/villa/', import.meta.url).href);
    const A = this._bav || (this._bav = []); A[0] = m; A[1] = o; this.blk.update(dt, r && r.o.k === 'bed' ? r.o : null, A, this.S.blk !== 0);
  }
  setBed(on, id) {
    if (on && !this.venue.walk) { this.toast('السرير برّا السيارة 🙂', 3000); return; }
    if (on && !this.on && !this.botOn) { this.toast('حضن السرير يحتاج شريكك يكون معك 💗', 3200); return; }
    if (on && this.botOn && this.talk.faceT) { this.toast('وجهها الخاص على الرفيقة للتجربة بس 💗 حضن السرير بوجهها يكون معها هي لما توافق — جرّب بشخصية ثانية', 4600); return; }
    const now = performance.now(), was = this.myBed > now;
    if (on) {
      let b = id && this.objs.get(id); if (!b || b.o.k !== 'bed') b = (this.bedId && this.objs.get(this.bedId)) || this.findK('bed');
      if (!b || b.o.k !== 'bed') {
        const m = this.me, f = this.camFwd(), q = this.venue.clampPos({ x: m.pos.x + f.x * 2.8, z: m.pos.z + f.z * 2.8 });
        if (this.objs.size >= MAX_OBJS) { this.toast('الغرفة مليانة قطع — شيل قطعة وحط سرير', 3200); return; }
        this.addObj({ id: this.newId(), k: 'bed', x: q.x, z: q.z, r: wrapA(Math.atan2(m.pos.x - q.x, m.pos.z - q.z)) }); b = this.findK('bed'); if (!b) return;
      }
      this.bedId = b.o.id;
    }
    this.myBed = on ? now + 15000 : 0; this.askOff('bed'); if (this.botOn) this.talk.accept('bed', on);
    /* لو قمت: موافقته القديمة ما تنحسب (المرة الجاية لازم يوافق من جديد) */
    if (!on) this.oBed = 0;
    if (on) { if (this.me.sit || this.me.floor) this.stand(true); this.walk = null; if (this.myHug) this.setHug(false); if (!(this.oBed > now)) this.toast('طلبت حضن بالسرير 🛏️ — ننتظر ' + (this.other ? this.other.name : 'شريكك') + ' يوافق'); }
    else if (was && this.myKiss) this.setKiss(false);
    if (on || was) this.send({ t: 'g', k: 'bed', on: on ? 1 : 0, id: this.bedId || '' }); this.emoUI();
  }
  /* مين على ظهره (١) ومين على جنبه وراسه على صدره (٢): الرجّال على ظهره؛ لو نفس النوع صاحب المساحة (الاثنين يحسبونها نفس الشي) */
  bedRoles() {
    const o = this.other, gm = (PEOPLE[this.lookObj().pp] || {}).g, go = o && o.lastLook ? (PEOPLE[o.lastLook.pp] || {}).g : '';
    if (gm === 'm' && go !== 'm') return [1, 2]; if (go === 'm' && gm !== 'm') return [2, 1];
    return this.role === 'guest' ? [2, 1] : [1, 2];
  }
  /* مكان كل واحد: جنب السرير (يوقف فيه قبل ما يستلقي)، ومكان حوضه وهو مستلقي، واتجاهه */
  bedPt(role) {
    const r = this.bedId && this.objs.get(this.bedId); if (!r || r.o.k !== 'bed') return null;
    const o = r.o, c = Math.cos(o.r), s = Math.sin(o.r), W = (lx, lz) => ({ x: o.x + lx * c + lz * s, z: o.z - lx * s + lz * c });
    if (role === 1) { const a = W(-1.16, -0.12), b = W(-0.3, -0.18); return { sx: a.x, sz: a.z, x: b.x, z: b.z, yaw: o.r }; }
    const a = W(1.16, -0.1), b = W(0.07, -0.19), h = W(-0.22, -0.64), k = W(0.17, -0.4);
    /* kx/kz: وقت البوسة تطلع لفوق شوي لين وجهها يصير مقابل وجهه */
    return { sx: a.x, sz: a.z, x: b.x, z: b.z, kx: k.x - b.x, kz: k.z - b.z, yaw: Math.atan2(h.z - b.z, -(h.x - b.x)) };
  }
  /* الحوض يبعد عن نقطة دوران الجسم: لما يميل (ميلة p للخلف، r للجنب) يتحرك الحوض بهالمقدار، فنحسب مكان الجسم من مكان الحوض */
  lieShift(av, w, out) {
    const B = av.lie === 1 ? LIE1 : LIE2, p = B.rootPitch * w, r = B.rootRoll * w, bs = (av.h && av.h.bs) || 1, off = av.real && av.real.hipOff ? av.real.hipOff(bs) : 0.4 * bs;
    const lx = -off * Math.sin(r), lz = off * Math.cos(r) * Math.sin(p), c = Math.cos(av.yaw), s = Math.sin(av.yaw);
    out.x = lx * c + lz * s; out.z = -lx * s + lz * c; return out;
  }
  /* يمشي لجنب السرير، بعدها يستلقي بنعومة (ثانية ونص)، ولما ينتهي يقوم لنفس الجنب. يرجع true لو السرير ماسك الحركة */
  bedTick(av, dt) {
    const on = this.bedOn, R = this.bedRoles(), role = av === this.me ? R[0] : R[1], P = (on || av.lieK > 0) && this.bedPt(av.lie || role);
    if (!P) { if (av.lieK > 0 || av.lie) { av.lieK = 0; av.lie = 0; } return false; }
    if (on && !(av.lieK > 0)) {
      av.lie = role; const d = Math.hypot(P.sx - av.pos.x, P.sz - av.pos.z);
      if (d > 0.08) { const wp = this.venue.way(av, P.sx, P.sz), ex = wp.x - av.pos.x, ez = wp.z - av.pos.z, el = Math.hypot(ex, ez) || 1; const want = Math.min(d > 5 ? 2.8 : 1.4, d * 2.6 + 0.2); av.spd += (want - av.spd) * ease(want > av.spd ? 6 : 10, dt); av.pos.x += (ex / el) * Math.min(el, av.spd * dt); av.pos.z += (ez / el) * Math.min(el, av.spd * dt); av.yaw = wrapA(av.yaw + wrapA(Math.atan2(ex, ez) - av.yaw) * ease(10, dt)); return true; }
      av.lieK = 0.001;
    }
    if (!(av.lieK > 0)) return false;
    av.lieK = Math.max(0, Math.min(1, av.lieK + (on ? dt / 1.6 : -dt / 1.3))); av.spd = 0;
    /* الحوض يمشي من جنب السرير لمكانه، والجسم يميل بنفس المنحنى (نفس اللي بوضعية Life) */
    const kk = av.lieK * av.lieK * (3 - 2 * av.lieK), S = this.lieShift(av, kk, this._ls || (this._ls = { x: 0, z: 0 }));
    av.yaw = wrapA(av.yaw + wrapA(P.yaw - av.yaw) * ease(on ? 6 : 4, dt));
    /* البوسة بالسرير: هي تطلع لفوق لين فمها يوصل فمه (نقيس الفرق بين الفمين قبل ما ينحنون ونقرّبها شوي شوي) */
    const kq = P.kx != null ? sstep(0, 1, av.kissW || 0) : 0, ko = av._ko || (av._ko = { x: 0, z: 0, r: 0 }), mt = av === this.me ? this.other : this.me, A = av.real, B = mt && mt.real;
    if (kq > 0.3 && A && A.m0k && B && B.m0k) { const e = ease(4, dt); ko.x = clamp(ko.x + (B.m0.x - A.m0.x) * e, -0.3, 0.3); ko.z = clamp(ko.z + (B.m0.z - A.m0.z) * e, -0.3, 0.3); ko.r = clamp(ko.r - (B.m0.y - A.m0.y) * e * 2.2, -0.6, 0.3); }
    else if (!(av.kissW > 0.01)) { const e = 1 - ease(3, dt); ko.x *= e; ko.z *= e; ko.r *= e; }
    av.pos.x = P.sx + (P.x + (kq ? P.kx * kq : 0) + ko.x - P.sx) * kk - S.x; av.pos.z = P.sz + (P.z + (kq ? P.kz * kq : 0) + ko.z - P.sz) * kk - S.z;
    if (av.lieK <= 0) av.lie = 0;
    return true;
  }
  ask(kind) { this._ask = kind; const f = this.other && this.other.bot, A = { hug: [' تبي تضمّك', ' يبي يضمّك', 'ضمّة'], kiss: [' تبي تبوسك', ' يبي يبوسك 💋', 'بوسة'], bed: [' تبي تنام بحضنك 🛏️', ' يبيكم تنامون بحضن بعض 🛏️', 'إيه 🛏️'], hold: [' تبي تمسك يدك', ' يبي يمسك يدك', 'امسك'] }[kind] || ['', '', '']; this.$('#lgAskT').textContent = (this.other ? this.other.name : 'شريكك') + (f ? A[0] : A[1]); this.$('#lgAskY').innerHTML = pic(kind) + '<span>' + A[2] + '</span>'; this.$('#lgAsk').hidden = false; if (this.vr && this.vr.on) this.vr.ask(kind); }
  askOff(kind) { if (!kind || this._ask === kind) { this.$('#lgAsk').hidden = true; this._ask = null; if (this.vr && this.vr.on) this.vr.askOff(); } }
  /* «تعابيري»: الكاميرا تقرا ملامحك وتحرّك وجه شخصيتك. ما تروح أي صورة — بس ١٢ رقم لحركة الوجه */
  async toggleExpr() {
    if (this.expr.on || this._exBusy) { this.exprOff(false); return; }
    if (!this.S.exprOk) {
      this.emoTray(false);
      this.panel('expr', pic('smile') + '<span>تعابيري</span>', `<p>الكاميرا الأمامية تقرا ملامح وجهك — رمشتك، ابتسامتك، فمك، حواجبك، نظرتك، وحركة راسك — وشخصيتك تسويها معك على طول.</p><p class="lgNote">الصورة ما تطلع من جهازك أبداً: لا تنرسل ولا تنحفظ. اللي يروح لشريكك أرقام صغيرة لحركة الوجه بس. تطلع علامة حمرا طول ما الكاميرا شغّالة، وتطفيها بضغطة.</p><button class="lgBtn pri" id="lgExGo">${pic('smile')} شغّل تعابيري</button>`);
      this.$('#lgExGo').onclick = () => { this.S.exprOk = 1; this.persist(); this.closePanel(); this.toggleExpr(); };
      return;
    }
    this._exBusy = true; this._exWant = true; this.toast('⏳ نجهّز قارئ التعابير…', 2400);
    let r; try { r = await this.expr.start(this.face.on ? this.face.track : null); } finally { this._exBusy = false; }
    if (r !== 'ok') { this._exWant = false; this.toast(r === 'denied' ? 'ما سمحت بالكاميرا — تقدر تسمح لها من إعدادات المتصفح' : r === 'lib' ? 'ما قدرنا نشغّل قارئ التعابير على هذا المتصفح' : 'ما لقينا كاميرا تشتغل بهالجهاز'); this.exprUI(); return; }
    if (!this.alive || !this._exWant) { this.expr.stop(); this.exprUI(); return; }
    this.exprUI(); this.toast('🎭 شخصيتك تسوي تعابيرك الحين — طالع الكاميرا', 3200);
    clearTimeout(this._exNo); this._exNo = setTimeout(() => { if (this.expr.on && !this.expr.runs) return; if (this.expr.on && !this.expr.face) this.toast('ما شفنا وجهك — خلّ الكاميرا تطالعك والإضاءة على وجهك', 3600); }, 4500);
  }
  /* auto: الكاميرا وقفت لحالها (مثلاً «وجهي» أخذها) — نرجع نشغّلها من نفس الكاميرا */
  exprOff(auto) {
    const was = this.expr.on; this.expr.stop(); clearTimeout(this._exNo);
    if (auto && this._exWant && this.face.on && this.alive) { this.expr.start(this.face.track).then((r) => { if (r !== 'ok') { this._exWant = false; this.toast('وقفت التعابير'); } this.exprUI(); }); return; }
    this._exWant = false; this.exprUI(); if (was && !auto) this.toast('وقفت التعابير', 1600);
  }
  exprUI() { const on = this.expr.on; this.exEl.hidden = !on; this.exEl.classList.toggle('lgEx2', !!(on && this.face.on)); this.emoUI(); }
  /* 🥽 قبل النظارة: مقاس الجوال وقوة العدسة، وبعدين «ابدأ» (لازم من ضغطة عشان الأذونات) */
  vrSheet() {
    const P = vrLoad(), ios = /iPhone|iPad|iPod/.test(navigator.userAgent), sizes = [5.4, 5.8, 6.1, 6.3, 6.5, 6.67, 6.9];
    if (!sizes.some((x) => Math.abs(x - P.inch) < 0.005)) { sizes.push(P.inch); sizes.sort((a, b) => a - b); }
    const ar = (n) => String(n).replace(/[0-9]/g, (c) => '٠١٢٣٤٥٦٧٨٩'[c]).replace('.', '٫');
    this._sheetEsc = () => this.closeSheet();
    this.sheet(`<div class="lgLogo">${pic('vr')}</div><h2>النظارة</h2><p>حط الجوال بالعرض داخل النظارة: تشوف بعيون شخصيتك، وتلفّت براسك، وشريكك قدامك بحجمه الحقيقي.</p>
<p class="lgNote">بالنظر: ثبّت نظرك على الزر ثانيتين (الدائرة تمتلي). بأزرار النظارة: ⏯ يفتح القائمة ويختار · ⏭ التالي بالقائمة، أو امشِ لمكان نظرتك · ⏮ رجوع. وكل الإعدادات من داخل النظارة: ⏯ ثم ⚙️. وللخروج المس الشاشة. معك يد تحكم؟ زر ⧉ يطلّع لك قدّام عينك وش يسوي كل زر.</p>
<div class="lgLab">مقاس شاشة جوالك (إنش)</div><div class="lgSt" id="lgVRin">${sizes.map((x) => `<button data-v="${x}">${ar(String(+x.toFixed(2)))}</button>`).join('')}</div>
<div class="lgLab">قوة عدسة النظارة</div><div class="lgSt" id="lgVRln"><button data-v="0">خفيف</button><button data-v="1">وسط</button><button data-v="2">قوي</button></div>
${ios ? '<p class="lgNote">بالآيفون: أفضل تضيف الصفحة للشاشة الرئيسية، عشان تختفي أشرطة المتصفح وتصير الصورة بالنص.</p>' : ''}
<div class="lgRow"><button class="lgBtn pri" id="lgVRgo">ابدأ</button><button class="lgBtn" id="lgVRno">بعدين</button></div>`);
    const paint = () => { this.$('#lgVRin').querySelectorAll('button').forEach((b) => b.classList.toggle('on', Math.abs(+b.dataset.v - P.inch) < 0.005)); this.$('#lgVRln').querySelectorAll('button').forEach((b) => b.classList.toggle('on', +b.dataset.v === P.lens)); };
    const save = () => { try { localStorage.setItem('lg_vr', JSON.stringify(P)); } catch (e) {} };
    this.$('#lgVRin').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; P.inch = +b.dataset.v; save(); paint(); };
    this.$('#lgVRln').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; P.lens = +b.dataset.v; save(); paint(); };
    this.$('#lgVRno').onclick = () => this.closeSheet();
    this.$('#lgVRgo').onclick = async () => { this.closeSheet(); this.unlockAudio(); const v = this._vrC || (this._vrC = new PhoneVR(this)); v.P = vrLoad(); await v.start(); };
    paint();
  }
  async toggleGyro() {
    if (this.gyro.on) { this.gyro.stop(); this.toast('رجعت الحركة باللمس', 1800); }
    else if (await this.gyro.start()) this.toast('حرّك جوالك عشان تطالع حولك — راسك يتحرك معك', 3200); else this.toast('الجهاز ما سمح بحساس الحركة');
    this.emoUI();
  }
  /* «وجهي الحقيقي»: مطفي دايماً، تشغّله أنت بس، ويروح لشريكك مباشرة (ما ينحفظ ولا يتسجل) */
  async toggleFace() {
    if (this.face.on) { this.faceOff(); return; }
    if (!this.on) { this.toast('شغّل «وجهي» لما يكون شريكك معك'); return; }
    if (!this.S.faceOk) {
      this.panel('face', pic('cam') + '<span>وجهي الحقيقي</span>', `<p>شريكك يشوف وجهك الحقيقي من الكاميرا الأمامية، كصورة دافية تتحرك مع راسك.</p><p class="lgNote">الصورة تروح مباشرة من جهازك لجهازه بس — ما تنحفظ، ما تتسجل، وما تنرفع لأي مكان. تطلع علامة حمرا طول ما الكاميرا شغّالة، وتطفيها بضغطة.</p><button class="lgBtn pri" id="lgFaceGo">${pic('cam')} شغّل الكاميرا</button>`);
      this.$('#lgFaceGo').onclick = () => { this.S.faceOk = 1; this.persist(); this.closePanel(); this.toggleFace(); };
      return;
    }
    const r = await this.face.start();
    if (r !== 'ok') { this.toast(r === 'denied' ? 'ما سمحت بالكاميرا — تقدر تسمح لها من إعدادات المتصفح' : 'ما لقينا كاميرا تشتغل بهالجهاز'); return; }
    if (!this.on) { this.face.stop(); return; }
    this.faceSend(this.face.track); this.send({ t: 'fv', on: 1 }); this.faceUI(); this.toast('شريكك يشوف وجهك الحين — ما ينحفظ ولا يتسجل', 3000);
  }
  faceOff() { const was = this.face.on || this.faceCall; this.face.stop(); this.faceSend(null); if (was) this.send({ t: 'fv', on: 0 }); this.faceUI(); }
  faceUI() { if (this.exEl) this.exEl.classList.toggle('lgEx2', !!(this.expr.on && this.face.on)); const b = this.$('#lgFace'); const on = this.face.on; b.innerHTML = pic(on ? 'camoff' : 'cam'); b.classList.toggle('rec', on); b.setAttribute('aria-label', on ? 'وقّف الكاميرا' : 'وجهي الحقيقي (الكاميرا)'); }
  /* مكان الفيديو محجوز بالمكالمة من أولها (مسار فاضي)، فنبدّله بالكاميرا بدون إعادة تفاوض؛ ولو ما انحجز (جهاز قديم) نفتح مكالمة صغيرة للوجه بس */
  videoTx() { const pc = this.vcall && this.vcall.peerConnection; if (!pc || !pc.getTransceivers) return null; return pc.getTransceivers().find((t) => t.mid != null && t.receiver && t.receiver.track && t.receiver.track.kind === 'video' && /send/.test(t.currentDirection || '')) || null; }
  faceSend(track) {
    const tx = this.videoTx();
    if (tx) { tx.sender.replaceTrack(track || null).catch(() => {}); if (track) tuneFaceSender(tx.sender, track); }
    if (this.faceCall) { try { this.faceCall.close(); } catch (e) {} this.faceCall = null; }
    if (!tx && track && this.on && this.peer) {
      const c = this.faceCall = this.peer.call(this.conn.peer, new MediaStream([track]), { metadata: { k: 'face' } });
      if (c) setTimeout(() => { const pc = c.peerConnection; if (this.faceCall === c && pc) tuneFaceSender(pc.getSenders().find((x) => x.track && x.track.kind === 'video'), track); }, 1500);
    }
  }
  callStream() {
    /* الصوت اللي يروح لشريكك: لو فيه صوت متغيّر أو تثبيت، إما المتغيّر أو سكوت — المايك الخام ما يطلع أبداً */
    const t = this.sendAudio() || this.micStream().getAudioTracks()[0], a = t ? [t] : []; if (this._blankV === undefined) this._blankV = blankVideoTrack();
    const v = (this.face.on && this.face.track) || this._blankV; return new MediaStream(v ? [...a, v] : a);
  }
  remoteFace() {
    if (!this.oFace) { this.holo.hide(); return; }
    const t = this.rStream && this.rStream.getVideoTracks()[0]; if (t && !this.faceIn) this.holo.show(t);
  }
  /* نظرتي: وين تطالع الكاميرا (أو الجوال/النظارة)، مع ميل ناعم لعيون شريكك إذا كان قريب أو يتكلم */
  myLook(dt = 1 / 60) {
    if (this.vr && this.vr.on) { this.vr.look(dt); return; }
    const m = this.me, o = this.other, hy = (a) => (a.sit ? 1.22 : a.floor ? 0.86 : 1.66);
    let y = this.orbit.yaw + Math.PI, p = clamp(-(this.orbit.pitch - 0.38) * 0.55, -0.4, 0.3);
    const tv = this.cin > 0.5 && this.findK('tv'); if (tv) { y = Math.atan2(tv.o.x - m.pos.x, tv.o.z - m.pos.z); p = 0.06; }
    if (Math.abs(wrapA(y - m.yaw)) > 1.95) { y = m.yaw; p = 0; }
    if (o) {
      const dx = o.pos.x - m.pos.x, dz = o.pos.z - m.pos.z, d = Math.hypot(dx, dz), dl = wrapA(Math.atan2(dx, dz) - y);
      const near = clamp((3.2 - d) / 1.8, 0, 1) * 0.55 * Math.max(0, 1 - Math.abs(dl) / 1.3), talk = o.level > 0.035 && !o.muted && d < 9 ? 0.6 * Math.max(0, 1 - Math.abs(dl) / 1.95) : 0;
      /* (اللمسة الإنسانية) يضحك أو يلوّح لك أو يرسل قلب: تلتفت له أكثر (إلا لو كان وراك بعيد) */
      const og = o.gest, cue = (o.laughW || 0) > 0.3 || (og && (og.k === 'wave' || og.k === 'heart' || og.k === 'laugh') && og.t < og.d - 0.3);
      if (cue) this._cueT = 1.4; else this._cueT = Math.max(0, (this._cueT || 0) - dt);
      const react = this._cueT > 0 && d < 9 ? 0.85 * Math.min(1, this._cueT / 0.4) * Math.max(0, 1 - Math.abs(dl) / 2.3) : 0, w = Math.max(near, talk, react);
      if (w > 0) { y += dl * w; p += (Math.atan2(hy(o) - hy(m), Math.max(0.5, d)) - p) * w; }
    }
    if (!m.look) m.look = { y, p }; m.look.y = wrapA(y); m.look.p = p;
  }
  /* ضمّة ومسك يد: الوزن يزيد بنعومة لما يتحقق الشرط عند الاثنين */
  presence(dt) {
    const m = this.me, o = this.other, now = performance.now();
    if (this.myHug && this.myHug < now) this.setHug(false);
    if (this.myKiss && this.myKiss < now) this.setKiss(false);
    if (this.myBed && (this.myBed < now || !this.other || !this.venue.walk || !(this.bedId && this.objs.get(this.bedId)))) this.setBed(false);
    /* الاثنين وافقوا على السرير: يبقون لين واحد منهم يقوم */
    if (this.bedOn && this.myBed - now < 3e6) { this.myBed = now + 3.6e6; this.oBed = now + 3.6e6; }
    let hugW = 0, kissW = 0, holdW = 0, ctxM = { mate: o, mateTalk: !!(o && o.level > 0.035 && !o.muted) }, ctxO = { mate: m, mateTalk: m.level > 0.035 && !m.muted };
    if (o) {
      const d = Math.hypot(o.pos.x - m.pos.x, o.pos.z - m.pos.z);
      if (this.hugOn && d < 0.6) {
        hugW = 1; this.hugT += dt;
        /* الضمّة تبقى ١٦ ثانية أو لين واحد منهم يترك (كانت تفك بعد ٤ ثواني) */
        if (this.hugT > HUG_LEN) this.setHug(false); else { this.myHug = Math.max(this.myHug, now + 1500); this.oHug = Math.max(this.oHug, now + 1500); }
      }
      /* البوسة: يقربون بهدوء (ثانية ونص)، العيون تتسكر، الشفايف تلتقي، وبعد ٥ ثواني يبتعدون بنعومة */
      if (this.kissOn && (d < 0.6 || (m.lieK > 0.9 && o.lieK > 0.9))) { kissW = 1; this.kissT += dt; if (this.kissT > KISS_LEN) this.setKiss(false); }
      if (this.holdOn) {
        holdW = 1;
        let sofa = null; if (m.sit && o.sit) { const a = this.seatOf(m.sit[0], 0), b = this.seatOf(m.sit[0], 1), sr = this.seatRot(m.sit[0]); if (a && b) sofa = new V3((a.x + b.x) / 2 + Math.sin(sr) * 0.16, SEAT_Y + 0.2, (a.z + b.z) / 2 + Math.cos(sr) * 0.16); }
        /* أي يد: تثبت. لو تغيّرت الجهة فعلاً نترك اليد بنعومة ونمسك بالثانية (ما تنط من يد ليد) */
        const H = holdPoint(m, o, sofa, this._hk); if (!this._hk) this._hk = H.sa + H.sb; else if (H.sw) { holdW = 0; if (m.holdW < 0.06) this._hk = H.sw; }
        const dir = new V3(o.pos.x - m.pos.x, 0, o.pos.z - m.pos.z).normalize().multiplyScalar(0.026);
        this._hold = [H.p.clone().sub(dir), H.sa, H.p.clone().add(dir), H.sb];
      } else if (m.holdW < 0.02) this._hk = '';
      /* بعد ما يتركون: نفس النقطة لين ترجع اليد بنعومة */
      if (this._hold && (holdW || m.holdW > 0.01)) { const Hd = this._hold; ctxM.holdPt = Hd[0]; ctxM.holdSide = Hd[1]; ctxO.holdPt = Hd[2]; ctxO.holdSide = Hd[3]; }
    }
    m.hugW += (hugW - m.hugW) * ease(hugW ? 5 : 7, dt); m.kissW += (kissW - m.kissW) * ease(kissW ? 1.9 : 2.6, dt); m.holdW += (holdW - m.holdW) * ease(holdW ? 6 : 8, dt);
    if (o) { o.kissW += (kissW - o.kissW) * ease(kissW ? 1.9 : 2.6, dt); o.hugW += (hugW - o.hugW) * ease(hugW ? 5 : 7, dt); o.holdW += (holdW - o.holdW) * ease(holdW ? 6 : 8, dt); }
    nestTick(this, dt, CAR_ID, SUN_ID);
    return [ctxM, ctxO];
  }
  /* ================= الإدخال ================= */
  bind() {
    const cv = this.cv, pts = new Map(); let down = null, pinch = 0;
    cv.addEventListener('pointerdown', (e) => { if (this.vr && this.vr.on) { this.vr.tapScreen(); return; } if (this.cloud.pointer('down', e)) { try { cv.setPointerCapture(e.pointerId); } catch (er) {} this.unlockAudio(); return; } cv.setPointerCapture && cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size === 1) down = { x: e.clientX, y: e.clientY, t: performance.now(), moved: false }; else { down && (down.moved = true); const [a, b] = [...pts.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); } this.unlockAudio(); });
    cv.addEventListener('pointermove', (e) => {
      if (this.cloud.pointer('move', e)) return;
      const p = pts.get(e.pointerId);
      if (!p) { if (this.place && e.pointerType === 'mouse') { const h = this.floorAt(e.clientX, e.clientY); if (h) this.aimGhost(h); } return; }
      const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) this.orbit.dist = clamp(this.orbit.dist * (pinch / d), 2.5, 16); pinch = d; return; }
      if (down && !down.moved && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 9) down.moved = true;
      if (down && down.moved && this.sky.on) this.sky.look(dx * 0.0032, dy * 0.0032); else if (down && down.moved && !this.cinT) { this.orbit.yaw -= dx * 0.006; this.orbit.pitch = clamp(this.orbit.pitch + dy * 0.004, 0.08, 1.25); }
      if (this.place && e.pointerType === 'mouse') { const h = this.floorAt(e.clientX, e.clientY); if (h) this.aimGhost(h); }
    });
    const up = (e) => { const was = pts.has(e.pointerId); pts.delete(e.pointerId); if (pts.size < 2) pinch = 0; if (!was || pts.size) return; if (down && !down.moved && performance.now() - down.t < 600 && !this.sky.tap(e.clientX, e.clientY)) this.tap(e.clientX, e.clientY); down = null; };
    cv.addEventListener('pointerup', (e) => { if (!this.cloud.pointer('up', e)) up(e); }); cv.addEventListener('pointercancel', (e) => { this.cloud.pointer('up', e); pts.delete(e.pointerId); down = null; });
    cv.addEventListener('wheel', (e) => { e.preventDefault(); if (this.cloud.wheel(e)) return; this.orbit.dist = clamp(this.orbit.dist * (1 + Math.sign(e.deltaY) * 0.1), 2.5, 16); }, { passive: false });
    this.onKey = (e) => {
      if (!this.alive || this.walking) return; e.stopImmediatePropagation();
      if (this.vr && this.vr.on) { this.vr.key(e); return; }
      if (this.wd && this.wd.on) { this.wd.key(e); return; }
      if (this.cloud.key(e)) return;
      const typing = e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName);
      if (e.type === 'keyup') { this.keys[e.code] = false; return; }
      if (typing) {
        const inPanel = this.$('#lgPanel').contains(e.target);
        if (e.key === 'Enter' && e.target.id === 'lgTkIn') { e.preventDefault(); if (!e.isComposing) this.talk.submit(); return; }
        if (e.key === 'Escape' && e.target.id === 'lgTkIn') { e.target.blur(); return; }
        if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA') { const b = inPanel ? this.$('#lgPB .lgBtn.pri') : this.$('#lgCard .lgBtn.pri'); if (b && (inPanel || this.sheetOn)) b.click(); }
        if (e.key === 'Escape' && inPanel) e.target.blur();
        return;
      }
      /* ريموت التلفزيون على شريط المتصفح: يمين/يسار بين الأزرار (Enter يضغط) */
      if (this.web.on && this.web.bar.contains(e.target) && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
        e.preventDefault(); const bs = [...this.web.bar.querySelectorAll('button')].filter((x) => !x.disabled && x.offsetParent), i = bs.indexOf(e.target);
        if (bs.length) bs[(i + (e.key === 'ArrowLeft' ? 1 : -1) + bs.length) % bs.length].focus(); return;
      }
      this.keys[e.code] = true;
      if (e.key === 'Escape') this.back();
      if (e.key === 'Backspace' && this.web.full) { e.preventDefault(); this.web.setFull(false); }
      if (!e.repeat && !this.sheetOn) { if (e.code === 'KeyC') this.toggleSit(); if (e.code === 'Digit1') this.doGest('wave'); if (e.code === 'Digit2') this.doGest('heart'); if (e.code === 'Digit3') this.doGest('hug'); if (e.code === 'Digit4') this.doGest('hold'); if (e.code === 'Digit5') this.doGest('laugh'); if (e.code === 'Digit6') this.doGest('kiss'); }
      if (e.code === 'KeyQ') this.orbit.yaw += 0.3; if (e.code === 'KeyE') this.orbit.yaw -= 0.3;
      if (e.code === 'KeyM') this.toggleMic();
    };
    addEventListener('keydown', this.onKey, true); addEventListener('keyup', this.onKey, true);
    this.onBlur = () => { this.keys = {}; }; addEventListener('blur', this.onBlur);
  }
  back() {
    if (this.wd && this.wd.on) { this.wd.close(); return; }
    if (this.web.full && !this.sheetOn) { this.web.setFull(false); return; }
    if (this.web.inPage) { this.web.focusRoom(); return; }
    if (this.web.on && this.web.bar.contains(document.activeElement)) { document.activeElement.blur(); return; }
    if (this.sheetOn) { if (this._sheetEsc) this._sheetEsc(); }
    else if (this.place) this.cancelPlace(); else if (!this.$('#lgTray').hidden) this.tray(false); else if (!this.$('#lgEmoT').hidden) this.emoTray(false);
    else if (this.panelOn) this.closePanel(); else if (!this.$('#lgAsk').hidden) this.askOff(); else if (this.sel) this.select(null); else if (this.sky.on) this.sky.stop(); else if (this.cinT) this.setCinema(false);
  }
  floorAt(x, y) { const r = this.cv.getBoundingClientRect(); this.ray.setFromCamera({ x: ((x - r.left) / r.width) * 2 - 1, y: -((y - r.top) / r.height) * 2 + 1 }, this.cam); const p = new V3(); return this.ray.ray.intersectPlane(this.plane, p) ? this.venue.floorHit(this.ray.ray.origin, p) : null; }
  pickObj(x, y) {
    const r = this.cv.getBoundingClientRect(); this.ray.setFromCamera({ x: ((x - r.left) / r.width) * 2 - 1, y: -((y - r.top) / r.height) * 2 + 1 }, this.cam);
    const hits = this.ray.intersectObjects([...this.objs.values()].map((o) => o.g), true);
    for (const h of hits) { let o = h.object; while (o && !o.userData.lid) o = o.parent; if (o && !h.object.isSprite) return this.venue.sees(this.cam.position, h.point) ? o.userData.lid : null; }
    return null;
  }
  tap(x, y) {
    this.tray(false); this.emoTray(false);
    if (!this.venue.walk) return;
    const p = this.floorAt(x, y);
    if (this.place) { if (p) this.commitPlace(p); return; }
    if (this.cinT) return;
    /* لمسة: ضغطت على شعرها أو خدها أو كتفها أو ظهرها أو يدها */
    const zt = this.other && this.other.real ? pickZone(this.cam, this.cv.getBoundingClientRect(), x, y, this.other, this.me) : null;
    if (zt) { this.select(null); this.touchAt(zt); return; }
    const id = this.pickObj(x, y);
    if (id) { this.select(this.sel === id ? null : id); return; }
    this.select(null);
    /* لمست كرسي الشمس: تروح تنسدح عليه */
    { const s = this.sunAt(); if (s >= 0) { if (this.myHug) this.setHug(false); this.goSit(SUN_ID, s); return; } }
    if (p) { if (this.me.sit || this.me.floor) this.stand(true); if (this.myHug) this.setHug(false); this.sitTr = null; const q = this.venue.clampPos({ x: p.x, z: p.z }); this.walk = { x: q.x, z: q.z }; this.tapFx(p); }
  }
  /* الشعاع الأخير يمر فوق كرسي شمس؟ (على ارتفاع الفرشة) */
  sunAt() { const r = this.ray.ray; for (let i = 0; i < 2; i++) { const s = this.venue.bedAt(i); if (!s || r.direction.y > -0.02) continue; const t = (s.pad - r.origin.y) / r.direction.y; if (!(t > 0) || t > 14) continue; const x = r.origin.x + r.direction.x * t - s.cx, z = r.origin.z + r.direction.z * t - s.cz, c = Math.cos(s.yaw), n = Math.sin(s.yaw); if (Math.abs(x * c - z * n) < 0.5 && Math.abs(x * n + z * c) < 1.15) { _sv.set(s.cx, 0.8, s.cz); if (this.venue.sees(r.origin, _sv)) return i; } } return -1; }
  touchAt(zt) {
    const m = this.me, o = this.other; if (!o) return;
    if (zt.k === 'hand') { this.setHold(!this.myHold); return; }
    if (m.touch || this.hugOn) return;
    if (!this.on && !this.botOn) return;
    const d = Math.hypot(o.pos.x - m.pos.x, o.pos.z - m.pos.z), same = m.sit && o.sit && m.sit[0] === o.sit[0] && m.sit[0] !== SUN_ID;
    if (d > 1.05 && !same && this.venue.walk) {
      /* بعيد: نمشي لها أول (قدّامها لو جالسة، أو جنبها لو واقفة) وبعدين نلمس */
      if (m.sit || m.floor) this.stand(true); this.sitTr = null;
      const f = (o.sit || o.floor) ? { x: Math.sin(o.yaw), z: Math.cos(o.yaw) } : { x: (m.pos.x - o.pos.x) / d, z: (m.pos.z - o.pos.z) / d }, r0 = zt.k === 'hair' || zt.k === 'cheek' ? 0.42 : 0.48, q = this.venue.clampPos({ x: o.pos.x + f.x * r0, z: o.pos.z + f.z * r0 });
      this.walk = { x: q.x, z: q.z }; this.touchQ = { z: zt.k, g: zt.s || 0, at: performance.now() }; return;
    }
    this.doTouch(zt.k, zt.s || 0);
  }
  doTouch(z, g) {
    const m = this.me, o = this.other; if (!o || m.touch) return;
    const s = touchSide(m, o); startTouch(m, z, s); m.touch.g = g; this.send({ t: 'tc', z, s });
    if (this.botOn) this.talk.touched(z);
  }
  tapFx(p) {
    if (!this.mark) { this.mark = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.22, 32), new THREE.MeshBasicMaterial({ color: 0xfef3c7, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); this.mark.rotation.x = -Math.PI / 2; this.scene.add(this.mark); }
    this.mark.position.set(p.x, 0.02, p.z); this.mark.userData.t = 0; this.mark.visible = true;
  }

  /* ================= البداية ================= */
  /* ===== 🔒 القفل: للكبار، وصاحب المساحة بس (السيرفر يتأكد)، وبكلمة سره. الشريك يدخل بدعوة موقّعة ===== */
  async gate(rid) {
    const S = this.S, sh = (this.vgo = !rid && autoGo() ? inShell() : null); if (S.gate && !pwShape(S.gate)) delete S.gate;
    if (!S.adult) { this.need('وافق على الشرط مرة وحدة'); if (!(await this.gateAdult())) return this.close(); }
    if (rid) return this.startSheet(rid);
    if (!S.gate) { if (!(await this.gateOwner())) return; this.need('اختار كلمة سر'); if (!(await this.gateSet())) return this.close(); }
    /* 🥽 فتحتها بكلمة السر وأنت بنفس جلسة النظارة: ما نعيد السؤال. والسيرفر يتأكد من الحساب كل مرة */
    else if (sh && sh.mem.pw === S.gate.h) { if (!(await this.gateOwner())) return; }
    else {
      this.need('اكتب كلمة السر مرة وحدة');
      const r = await this.gatePw(); if (!r) return this.close();
      if (!(await this.gateOwner())) return;
      if (r === 'reset' && !(await this.gateSet())) return this.close();
    }
    if (sh) sh.mem.pw = S.gate.h; vrDoor(true);
    /* وصلنا هنا = صاحب المساحة (السيرفر تأكد). خزنة الوجه له بس، والسيرفر يتأكد مرة ثانية مع كل طلب */
    this.vaultOK = true;
    if (!this.alive) return; this.startSheet(''); if (sh) this.goVr(sh);
  }
  /* جاي من «مدار» والنظارة على راسك، وفيه شي لازم ينكتب: نقولها قدّام عيونك */
  need(s) { if (this.vgo) this.vgo.hold('🔒 الباب مقفول', 'شيل الجوال و' + s + ' · المس الشاشة'); }
  /* نفتح المكان وندخل النظارة لحالنا، بدون أي ضغطة */
  async goVr(sh) {
    let q = ''; try { q = (await navigator.permissions.query({ name: 'microphone' })).state; } catch (e) {} if (!this.alive) return;
    if (q === 'prompt') sh.hold('🎙️ نحتاج إذن المايك', 'شيل الجوال واسمح له مرة وحدة · المس الشاشة');
    this._invShown = true; await this.$('#lgHost').onclick(); if (!this.alive) return; sh.resume(); this.unlockAudio();
    const v = this._vrC || (this._vrC = new PhoneVR(this)); v.P = vrLoad(); if (!(await v.start())) sh.bad();
  }
  gateAdult() {
    return new Promise((res) => {
      this._sheetEsc = () => res(false);
      this.sheet(`<div class="lgLogo">${pic('lock')}</div><h2>مساحة خاصة للكبار</h2><p>هذا المكان خاص فيك وبالشخص اللي تعزمه بس، وللي أعمارهم ٢٠ سنة وفوق.</p>
        <label class="lgAge"><input type="checkbox" id="lgAgeC"> عمري ٢٠ سنة أو أكثر</label>
        <div class="lgRow"><button class="lgBtn pri" id="lgAgeY" disabled>ادخل</button><button class="lgBtn gh" id="lgAgeN">رجوع</button></div>`);
      const c = this.$('#lgAgeC'), y = this.$('#lgAgeY');
      c.onchange = () => { y.disabled = !c.checked; };
      y.onclick = () => { if (!c.checked) return; this.S.adult = 1; this.persist(); res(true); };
      this.$('#lgAgeN').onclick = () => res(false);
    });
  }
  async gateOwner() {
    for (;;) {
      this._sheetEsc = () => this.close();
      this.sheet(`<div class="lgLogo">${pic('lock')}</div><h2>نتأكد إنك صاحب المساحة…</h2><p class="lgNote">لحظة</p>`);
      const r = await ownerOk(); if (!this.alive) return false;
      if (r === 'ok') return true; if (r === 'no') vrDoor(false); this.need('شوف الرسالة');
      const m = r === 'login' ? ['ادخل بحسابك', 'المساحة تنفتح لصاحبها بس. ادخل بحساب Google حقك بالبوابة، وبعدين ارجع هنا.'] : r === 'no' ? ['هذا مو حساب صاحب المساحة', 'المساحة تنفتح لصاحبها بس. لو وصلتك دعوة، افتح الرابط اللي وصلك.'] : r === 'setup' ? ['باقي خطوة بلوحة Cloudflare', 'السيرفر ما يعرف إيميل صاحب المساحة. بلوحة Cloudflare: Workers ← abdullah-portal ← Settings ← Variables and Secrets ← Add: النوع Secret، الاسم OWNER_EMAIL، والقيمة إيميلك. بعدها اضغط «جرّب مرة ثانية».'] : r === 'slow' ? ['محاولات كثيرة', 'استنى عشر دقايق وجرّب مرة ثانية.'] : ['ما قدرنا نتأكد', 'تأكد من النت وجرّب مرة ثانية.'];
      const again = await new Promise((res) => {
        this._sheetEsc = () => res(false);
        this.sheet(`<div class="lgLogo">${pic('lock')}</div><h2 id="lgGT"></h2><p id="lgGP"></p><div class="lgRow">${r === 'login' ? '<button class="lgBtn pri" id="lgGL">ادخل بحسابي</button>' : ''}${r === 'net' || r === 'setup' || r === 'slow' ? '<button class="lgBtn pri" id="lgGA">جرّب مرة ثانية</button>' : ''}<button class="lgBtn gh" id="lgGB">رجوع</button></div>`);
        this.$('#lgGT').textContent = m[0]; this.$('#lgGP').textContent = m[1];
        const gl = this.$('#lgGL'), ga = this.$('#lgGA'); if (gl) gl.onclick = () => { location.href = '/#login'; }; if (ga) ga.onclick = () => res(true);
        this.$('#lgGB').onclick = () => res(false);
      });
      if (!again) { this.close(); return false; }
    }
  }
  gateSet() {
    return new Promise((res) => {
      this._sheetEsc = () => res(false);
      this.sheet(`<div class="lgLogo">${pic('lock')}</div><h2>كلمة سر المساحة</h2><p>اختار كلمة سر تطلبها المساحة كل ما تفتحها، ${AR(PW_MIN)} أحرف أو أكثر.</p>
        <form id="lgPwF" class="lgPwF"><input type="password" id="lgPw1" autocomplete="new-password" placeholder="كلمة السر" maxlength="64"><input type="password" id="lgPw2" autocomplete="new-password" placeholder="اكتبها مرة ثانية" maxlength="64">
        <div class="lgRow"><button class="lgBtn pri" type="submit" id="lgPwY">احفظ</button><button class="lgBtn gh" type="button" id="lgPwN">رجوع</button></div></form>
        <p class="lgNote">تنحفظ على هذا الجهاز كبصمة مشفّرة، مو كنص. ولو نسيتها تغيّرها بعد ما تدخل بحسابك.</p>`);
      const a = this.$('#lgPw1'), b = this.$('#lgPw2'); setTimeout(() => a && a.focus(), 60);
      this.$('#lgPwN').onclick = () => res(false);
      this.$('#lgPwF').onsubmit = async (e) => {
        e.preventDefault(); if (this._gBusy) return;
        if ([...gNorm(a.value)].length < PW_MIN) { this.toast('كلمة السر لازم ' + AR(PW_MIN) + ' أحرف أو أكثر'); return; }
        if (gNorm(a.value) !== gNorm(b.value)) { b.value = ''; this.toast('الكلمتين مو نفس بعض — اكتبها مرة ثانية'); return; }
        this._gBusy = true; let g = null; try { g = await pwMake(a.value); } catch (x) { g = null; } this._gBusy = false; a.value = ''; b.value = '';
        if (!g) { this.toast('ما قدرنا نحفظها على هذا المتصفح'); return; }
        this.S.gate = g; this.S.gn = 0; this.S.gw = 0; this.persist(); this.toast('🔒 قفلنا المساحة بكلمة سرك', 3000); res(true);
      };
    });
  }
  gatePw() {
    return new Promise((res) => {
      this._sheetEsc = () => res(false);
      this.sheet(`<div class="lgLogo">${pic('lock')}</div><h2>المساحة مقفولة</h2><p>اكتب كلمة سر المساحة.</p>
        <form id="lgPwF" class="lgPwF"><input type="password" id="lgPw1" autocomplete="current-password" placeholder="كلمة السر" maxlength="64">
        <div class="lgRow"><button class="lgBtn pri" type="submit" id="lgPwY">افتح</button><button class="lgBtn gh" type="button" id="lgPwN">رجوع</button></div></form>
        <p class="lgNote" id="lgPwW" aria-live="polite"></p><button class="lgBtn gh" id="lgPwR">نسيت كلمة السر؟</button>`);
      const a = this.$('#lgPw1'), w = this.$('#lgPwW'); setTimeout(() => a && a.focus(), 60);
      this.$('#lgPwN').onclick = () => res(false); this.$('#lgPwR').onclick = () => res('reset');
      this.$('#lgPwF').onsubmit = async (e) => {
        e.preventDefault(); if (this._gBusy) return;
        const left = (this.S.gw || 0) - Date.now(); if (left > 0) { w.textContent = '⏳ محاولات كثير — جرّب بعد ' + AR(Math.ceil(left / 1000)) + ' ثانية'; return; }
        this._gBusy = true; const ok = await pwCheck(this.S.gate, a.value); this._gBusy = false; a.value = '';
        if (ok) { this.S.gn = 0; this.S.gw = 0; this.persist(); res(true); return; }
        this.S.gn = Math.min(50, (this.S.gn || 0) + 1); const wt = pwWait(this.S.gn); this.S.gw = Date.now() + wt; this.persist();
        w.textContent = '❌ كلمة السر غلط' + (wt ? ' — جرّب بعد ' + AR(wt / 1000) + ' ثانية' : '');
      };
    });
  }
  startSheet(rid) {
    this._sheetEsc = () => this.close();
    this.sheet(`<div class="lgLogo">${icon('orb')}</div><h2>مساحتنا</h2>
      <p>مكان خاص لك وللي تحب: تتكلمون بصوت واضح، تزيّنون المكان على ذوقكم، وتشوفون فيلم مع بعض — مهما كانت المسافة بينكم.</p>
      <input id="lgName" maxlength="16" placeholder="اسمك" autocomplete="off">
      <div class="lgCols" id="lgCols">${COLS.map((c) => `<button data-c="${c}" style="background:${c}" aria-label="لون"></button>`).join('')}</div>
      ${this.lookHTML('lgS')}
      ${rid ? `<button class="lgBtn pri" id="lgGo">${icon('users')} ادخل المساحة</button>` : `<button class="lgBtn pri" id="lgHost">${icon('home')} افتح مساحتي</button>
      <div class="lgOr">أو عندك دعوة من أحد؟</div><input id="lgJoinIn" placeholder="الصق رابط الدعوة هنا" dir="ltr" autocomplete="off"><button class="lgBtn" id="lgJoin">${icon('link')} ادخل عنده</button>`}
      <p class="lgNote">بنطلب المايك عشان تسمعون بعض (تقدر تسكّته متى ما بغيت). الصوت والصورة يروحون مباشرة بين جهازينكم ومشفّرين، وخادم الربط بس يعرّف الجهازين على بعض. رابط المساحة طويل وسرّي، وصاحب المساحة يسمح أو يرفض.</p>
      <button class="lgBtn gh" id="lgBack">رجوع للعبة</button>`);
    const $ = (s) => this.$(s), nm = $('#lgName'); nm.value = this.name === 'أنا' ? '' : this.name;
    const paint = () => $('#lgCols').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.c === this.col)); paint(); this.lookWire('lgS');
    $('#lgCols').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; this.col = cleanCol(b.dataset.c); paint(); this.me.setLook(this.name, this.col); };
    const keep = () => { this.name = cleanName(nm.value) || 'أنا'; this.S.name = this.name; this.S.col = this.col; this.persist(); this.me.setLook(this.name, this.col); };
    $('#lgBack').onclick = () => this.close();
    if (rid) $('#lgGo').onclick = async () => { keep(); this.closeSheet(); await this.prep(); this.join(rid); };
    else {
      $('#lgHost').onclick = async () => { keep(); this.closeSheet(); await this.prep(); this.host(); };
      $('#lgJoin').onclick = async () => { const jv = $('#lgJoinIn').value, r = roomFrom(jv); this.inv = invFrom(jv) || this.inv; if (!r) { $('#lgJoinIn').style.borderColor = '#f87171'; return; } keep(); this.closeSheet(); await this.prep(); this.join(r); };
    }
  }
  async prep() {
    this._sheetEsc = null;
    try { this.ac = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); this.ac.resume(); } catch (e) { this.ac = null; }
    if (this.ac) { this.spG = this.ac.createGain(); this.spG.gain.value = 0; this.spG.connect(this.ac.destination); }
    await this.getMic();
    if (this.ac) { this.vfx = new VoiceFx(this.ac); this.ac.onstatechange = () => this.voxWatch(); }
    /* مغيّر الصوت: نرجّع آخر اختيار قبل الاتصال، عشان ما يطلع صوتك العادي ولا لحظة */
    await this.vxReady;
    const L = this.S.vlk, want = L ? L.k : this.S.vox;
    if (this.vxOK && VOX_K.includes(want) && want !== 'off' && (await this.setVox(want, true, true))) this.toast(L ? '🔒 صوتك مثبّت على «' + voxName(want) + '»' : '🎙️ مغيّر الصوت شغّال: ' + voxName(this.voxK) + ' — تغيّره أو تطفيه من زر 🎙️ فوق', 4200);
    else if (this.vxOK && want !== 'off' && VOX_K.includes(want)) {
      /* الصوت المتغيّر ما اشتغل: نخلي المايك ساكت بدل ما يطلع صوتك الأصلي وأنت تحسبه متغيّر */
      if (!L) this._voxWant = want; this.voxSender();
      if (this.mic) this.toast(L ? '🔒 صوتك مثبّت، بس مغيّر الصوت ما اشتغل — المايك ساكت عشان صوتك الأصلي ما يطلع' : '🎙️ مغيّر الصوت ما اشتغل — المايك ساكت عشان صوتك الأصلي ما يطلع. من زر 🎙️ تختار «صوتي» لو تبي', 6500);
    }
    this._started = true;
    try { await loadScript('lib/peerjs.min.js', () => window.Peer); } catch (e) { this.stat('err', 'ما قدرنا نحمّل الاتصال — تأكد من النت'); }
  }
  async getMic() {
    try {
      const k = this.snd.want(), s = await navigator.mediaDevices.getUserMedia(micCons(k));
      this.mic = s; this.micK = k; const t = s.getAudioTracks()[0]; if (t) { t.enabled = !this.muted; try { t.contentHint = 'speech'; } catch (e) {} }
      if (this.ac) { try { this._lSrc && this._lSrc.disconnect(); } catch (e) {} this.lAn = this.ac.createAnalyser(); this.lAn.fftSize = 512; this._lSrc = this.ac.createMediaStreamSource(s); this._lSrc.connect(this.lAn); if (this.myLips) this.myLips.stop(); this.myLips = new VoiceLips(this.ac, this._lSrc); (this.ear || (this.ear = new LaughEar())).attach(this.ac, s); }
      this.micUI(); return true;
    } catch (e) { this.mic = null; this.micUI(); this.toast('ما سمحت بالمايك — تسمع شريكك بس هو ما يسمعك. اضغط زر المايك عشان تسمح', 5200); return false; }
  }
  micUI() { const b = this.$('#lgMic'); const off = !this.mic || this.muted; b.innerHTML = icon(off ? 'micoff' : 'mic'); b.classList.toggle('off', off); this.me.muted = off; const w = this._wbM; if (w) { w.innerHTML = icon(off ? 'micoff' : 'mic'); w.classList.toggle('off', off); w.setAttribute('aria-label', off ? 'المايك مسكّت' : 'المايك شغّال'); } }
  micStream() {
    if (this.mic) return this.mic;
    if (!this._silent) { if (this.ac) this._silent = this.ac.createMediaStreamDestination().stream; else { const c = document.createElement('canvas'); this._silent = c.captureStream(1); } }
    return this._silent;
  }
  async toggleMic() {
    if (this.snd.busy) await this.snd.busy;
    if (!this.mic) {
      if (!this.ac) return;
      if (await this.getMic()) { if (this.voxK !== 'off' && this.vfx) await this.vfx.init(this.mic); await this.voxEnsure(); this.voxSender(); this.toast('المايك شغّال — شريكك يسمعك الحين'); }
      this.send({ t: 'mu', on: this.mic ? (this.muted ? 1 : 0) : 1 }); return;
    }
    this.muted = !this.muted; this.mic.getAudioTracks().forEach((t) => (t.enabled = !this.muted)); this.rawT(); this.micUI();
    this.send({ t: 'mu', on: this.muted ? 1 : 0 }); this.toast(this.muted ? 'سكّتت المايك' : 'المايك شغّال', 1600); await this.snd.sync();
  }
  /* ================= مغيّر الصوت ================= */
  audioTx() { const pc = this.vcall && this.vcall.peerConnection; if (!pc || !pc.getTransceivers) return null; return pc.getTransceivers().find((q) => q.sender && q.receiver && q.receiver.track && q.receiver.track.kind === 'audio') || null; }
  /* حماية الصوت: لو فيه صوت متغيّر أو تثبيت أو صوت ينتظر يشتغل، صوتك الأصلي ما يطلع أبداً */
  voxGuard() { return this.voxK !== 'off' || !!this.S.vlk || !!this._voxPend || !!this._voxWant; }
  /* صوتك العادي يروح لشريكك من نسخة من المايك، مو المايك نفسه. النسخة تنطفي (سكوت) أول ما تشتغل الحماية،
     فحتى لو تبديل المسار تأخّر أو فشل، اللي يوصل سكوت مو صوتك الأصلي. المغيّر ياخذ من المايك نفسه */
  rawT() {
    const m = this.mic && this.mic.getAudioTracks()[0]; if (!m) return null;
    if (!this._rawT || this._rawSrc !== m || this._rawT.readyState === 'ended') { try { this._rawT && this._rawT.stop(); } catch (e) {} this._rawT = m.clone(); this._rawSrc = m; try { this._rawT.contentHint = 'speech'; } catch (e) {} }
    this._rawT.enabled = !this.muted && !this._hearing && !this.voxGuard(); return this._rawT;
  }
  sendAudio() {
    const raw = this.rawT();
    if (!this.voxGuard()) return raw;
    const t = this.voxK !== 'off' && this.vfx && this.vfx.on && this.vfx.track(); return t && t.readyState === 'live' ? t : raw;
  }
  voxSender() { const t = this.sendAudio(), tx = this.audioTx(); if (tx && t && tx.sender.track !== t) tx.sender.replaceTrack(t).catch(() => {}); }
  /* لو المتصفح وقّف الصوت (خلفية/مكالمة)، المسار المتغيّر يسكت — ما نرجع للصوت العادي من وراك، ونطلب ضغطة */
  voxWatch() { if (this.voxK !== 'off' && this.ac && this.ac.state !== 'running' && this.alive) this.toast('مغيّر الصوت وقف مؤقتاً (شريكك ما يسمعك) — اضغط على الشاشة يرجع', 4200); }
  async setVox(k, quiet, sys) {
    if (!VOX_K.includes(k)) k = 'off';
    const L = this.S.vlk;
    if (L && !sys && k !== L.k) { if (!quiet) this.toast('🔒 صوتك مثبّت على «' + voxName(L.k) + '» — فك التثبيت بكلمة السر أول'); return false; }
    if (k !== 'off' && !this.vxOK) return false;
    if (k !== 'off') { this._voxPend = k; this.rawT(); }
    try { return await this.setVox2(k, quiet, L); } finally { this._voxPend = null; this.voxSender(); }
  }
  async setVox2(k, quiet, L) {
    const v = k === 'my' ? (L && L.k === 'my' ? myVox(L.vs, L.vf) : myVox(this.S.voxS, this.S.voxF)) : VOX.find((x) => x.k === k);
    if (k !== 'off') {
      if (!this.mic) { if (!quiet) this.toast('شغّل المايك أول، بعدين اختار الصوت'); return false; }
      if (!this.vfx || !this.vfx.ok) { if (!quiet) this.toast('متصفحك ما يدعم مغيّر الصوت — جرّب نسخة أحدث من كروم أو سفاري'); return false; }
      if (!(await this.vfx.init(this.mic))) { if (!quiet) this.toast('ما قدرنا نشغّل مغيّر الصوت — جرّب مرة ثانية'); return false; }
    }
    if (this.vfx) this.vfx.set(k !== 'off', v.p, v.f);
    this.voxK = k; this.S.vox = k; this._voxWant = null; this.persist();
    /* مغيّر الصوت ما ينرسل للشريك أبداً: لا علامة جنب الاسم ولا رسالة */
    this.voxSender(); this.$('#lgVox').classList.toggle('on', k !== 'off');
    return true;
  }
  /* ================= قفل مغيّر الصوت =================
     يبان بس لصاحب اللعبة (رمز المطور) أو للجهاز اللي عنده تصريح موقّع منه. التصريح يوصل بضغطة وهو معك، أو برابط/باركود (#vp=، ما يوصل للسيرفر) */
  async vxInit() {
    const h = location.hash || '', m = /(?:^#|&)vp=([A-Za-z0-9_-]{122})(?:&|$)/.exec(h); let msg = '';
    if (/(?:^#|&)vp=/.test(h)) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} }
    if (m) { let f = 0; try { f = await DM.takePass(m[1]); } catch (e) {} msg = f > 0 ? '🎁 انفتحت لك ميزة جديدة: مغيّر الصوت 🎙️ — زرّها فوق' : f < 0 ? 'الباركود خلص وقته — اطلب واحد جديد' : 'الباركود مو صحيح'; }
    await this.vxCheck();
    if (msg && this.alive) this.toast(msg, 5600);
  }
  /* يرجع true لو انفتح الحين بعد ما كان مقفول */
  async vxCheck() {
    let own = false, pass = false; try { own = await DM.isOwner(); pass = await DM.hasPass(); } catch (e) {}
    const was = this.vxOK; this.isOwn = own; if (this.alive) { this.$('#lgTalk').hidden = !own; if (!own && this.talk && this.talk.on) this.talk.stop(true); } this.vxOK = (own && DM.getFlag('vx') !== false) || pass;
    if (!this.alive) return false;
    /* لو الصوت مثبّت، الزر يبقى عشان تقدر تفك التثبيت حتى لو الميزة انقفلت */
    this.$('#lgVox').hidden = !this.vxOK && !this.S.vlk;
    if (!this.vxOK) {
      if (this.voxK !== 'off') await this.setVox('off', true, true);
      if (this.S.vlk && this._started) this.toast('🔒 مغيّر الصوت انقفل وصوتك مثبّت — المايك ساكت عشان صوتك الأصلي ما يطلع', 6500);
      if (this.vfx && this.vfx.mon) this.vfx.monitor(false);
      if (this._panel === 'vox') { if (this.S.vlk) this.voxPanel(); else this.closePanel(); }
    }
    else { await this.voxEnsure(); if (this._panel === 'vox' && !was) this.voxPanel(); }
    return this.vxOK && !was;
  }
  /* لو الصوت مثبّت ومو شغّال (مثلاً المايك جا متأخر)، نشغّله */
  async voxEnsure() { const w = (this.S.vlk && this.S.vlk.k) || this._voxWant; if (!w || !this.vxOK || !this.mic || this.voxK === w) return; await this.setVox(w, true, true); }
  async idSend() { let vp = 0; try { vp = (await DM.hasPass()) ? 1 : 0; } catch (e) {} this.send({ t: 'id', d: DM.deviceId(), vp }); }
  vxPartUI() {
    const g = this.$('#lgVxG'), n = this.$('#lgVxGN'); if (!g || !n || this._panel !== 'vox') return;
    const here = this.on && !!this.oDid, nm = (this.other && this.other.name) || 'شريكك';
    g.disabled = !here || !!this._vxBusy; g.classList.toggle('on', !!(here && this.oVp));
    g.textContent = here && this.oVp ? '🔒 أوقفه عند ' + nm : '🎁 فعّله عند ' + (here ? nm : 'شريكي');
    n.textContent = !here ? 'لما يدخل شريكك معك تفعّله عنده بضغطة. أو أرسل له باركود (يشتغل ٤٨ ساعة).' : this.oVp ? '✅ مغيّر الصوت مفعّل عند «' + nm + '».' : 'مقفول عند «' + nm + '» — ما يشوف زرّه أصلاً.';
  }
  async vxGrant() {
    if (!this.on || !this.oDid || this._vxBusy) return;
    const stop = this.oVp, nm = (this.other && this.other.name) || 'شريكك'; this._vxBusy = true; this.vxPartUI();
    let tok = null; try { tok = await (stop ? DM.revokeFor(this.oDid) : DM.passFor(this.oDid)); } catch (e) {}
    this._vxBusy = false;
    if (!tok) { this.vxPartUI(); this.toast('لازم وضع المطور يكون مفتوح بجهازك'); return; }
    this.send({ t: stop ? 'vr' : 'vp', k: tok }); this.toast(stop ? '🔒 أوقفته عند ' + nm : '🎁 فعّلته عند ' + nm, 3000); this.vxPartUI();
  }
  async vxQR() {
    const box = this.$('#lgVxQR'); if (!box) return; if (!box.hidden) { box.hidden = true; return; }
    let tok = null; try { tok = await DM.linkPass(48); } catch (e) {}
    if (!tok) { this.toast('لازم وضع المطور يكون مفتوح بجهازك'); return; }
    const vb = this.room ? this.link() : location.origin + location.pathname + '?lounge', url = this._vxUrl = vb + (vb.includes('#') ? '&' : '#') + 'vp=' + tok, cv = this.$('#lgVxQC');
    try {
      await loadScript('lib/qrcode.js', () => window.qrcode);
      const q = window.qrcode(0, 'M'); q.addData(url); q.make();
      const n = q.getModuleCount(), cell = Math.max(3, Math.floor(480 / (n + 8))); cv.width = cv.height = (n + 8) * cell; const g = cv.getContext('2d');
      g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = '#000';
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) g.fillRect((c + 4) * cell, (r + 4) * cell, cell, cell);
      cv.hidden = false;
    } catch (e) { cv.hidden = true; this.toast('ما قدرنا نرسم الباركود — انسخ الرابط بداله'); }
    box.hidden = false;
  }
  vxCopy() {
    const u = this._vxUrl; if (!u) return;
    const ok = () => this.toast('انتسخ الرابط — أرسله لشريكك بس', 3000);
    const old = () => { try { const t = document.createElement('textarea'); t.value = u; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;opacity:0;top:0'; this.root.appendChild(t); t.select(); const r = document.execCommand('copy'); t.remove(); if (r) ok(); else this.toast('ما قدرنا ننسخ — صوّر الباركود بداله'); } catch (e) {} };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(u).then(ok, old); else old();
  }
  vxShare() { const u = this._vxUrl; if (!u || !navigator.share) return; navigator.share({ url: u }).catch(() => {}); }
  voxPanel() {
    const S = this.S, lk = S.vlk || null, mine = lk && lk.k === 'my', semi = Math.round(Math.max(-12, Math.min(12, Number(mine ? lk.vs : S.voxS) || 0))), form = Math.round(Math.max(-25, Math.min(25, Number(mine ? lk.vf : S.voxF) || 0))), dis = lk ? ' disabled' : '';
    const pin = lk
      ? `<div class="lgLab">تثبيت الصوت</div><form class="lgVxLF" id="lgVlF"><input type="password" id="lgVlU" placeholder="كلمة السر" autocomplete="off" maxlength="64" aria-label="كلمة سر التثبيت"><button class="lgBtn" id="lgVlOff">🔓 <span>فك التثبيت</span></button></form><p class="lgNote">${this.isOwn ? 'نسيتها؟ رمز المطور يفكّها بعد.' : 'لو نسيتها ما ينفك إلا بمسح بيانات الموقع من المتصفح.'}</p>`
      : `<div class="lgLab">ثبّت الصوت</div><p class="lgNote lgVxLN">تختار كلمة سر بنفسك، وبعدها هالصوت ما يتغيّر ولا ينشال (حتى بالغلط) إلا بها.</p><form class="lgVxLF" id="lgVlF"><input type="password" id="lgVlP1" placeholder="كلمة سر جديدة (٤ أحرف أو أكثر)" autocomplete="new-password" maxlength="64" aria-label="كلمة سر جديدة"><input type="password" id="lgVlP2" placeholder="اكتبها مرة ثانية" autocomplete="new-password" maxlength="64" aria-label="تأكيد كلمة السر"><button class="lgBtn" id="lgVlGo">🔒 <span id="lgVlGoT"></span></button></form>`;
    if (!this.vxOK) {
      /* الميزة انقفلت والصوت مثبّت: المايك ساكت. هنا بس تقدر تفك التثبيت وترجع لصوتك الأصلي */
      this.panel('vox', icon('vox') + '<span>مغيّر الصوت</span>', `<div class="lgVxLk">🔒 صوتك مثبّت على «${voxName(lk ? lk.k : 'off')}»، بس مغيّر الصوت انقفل عندك. عشان كذا المايك ساكت وصوتك الأصلي ما يطلع.</div><p class="lgNote">لو تبي تتكلم بصوتك الأصلي، فك التثبيت بكلمة السر.</p>${pin}`);
      this.$('#lgVlF').onsubmit = (e) => { e.preventDefault(); this.vlkOff(); }; return;
    }
    const has = !!(this.vfx && this.vfx.clip), mon = !!(this.vfx && this.vfx.mon);
    this.panel('vox', icon('vox') + '<span>مغيّر الصوت</span>', `<p class="lgVxP">نفس كلامك ونبرتك ونَفَسك، بس بطبقة وشكل صوت ثاني. شريكك يسمعه على طول.</p>${lk ? `<div class="lgVxLk" id="lgVxLk">🔒 صوتك مثبّت على «${voxName(lk.k)}». ما يتغيّر ولا ينشال إلا بكلمة السر.</div>` : ''}<div class="lgSt" id="lgVxL">${VOX.map((v) => `<button data-k="${v.k}"${dis}>${v.ic} ${v.nm}</button>`).join('')}</div><div class="lgLab">جرّب لحالك</div><div class="lgRow lgVxR"><button class="lgBtn" id="lgVxRec">🔴 <span>${has ? 'سجّل ثانية' : 'سجّل جملة'}</span></button><button class="lgBtn" id="lgVxPl"${has ? '' : ' disabled'}>${icon('play')} <span>اسمعها</span></button><button class="lgBtn${mon ? ' on' : ''}" id="lgVxMo">🎧 <span>مباشر</span></button></div><p class="lgNote" id="lgVxH">${has ? 'اضغط أي صوت فوق وتسمع جملتك فيه.' : 'سجّل جملة وحدة (٤ ثواني)، وبعدها اضغط أي صوت وتسمعها فيه — بدون شريكك.'} «مباشر» تسمع نفسك وأنت تتكلم، بالسماعة بس.</p><div id="lgVxMy" hidden><div class="lgLab">طبقة الصوت <b id="lgVxSv"></b></div><input class="lgRng" type="range" id="lgVxS" min="-12" max="12" step="1" value="${semi}"${dis}><div class="lgRngL"><span>أوطى</span><span>أعلى</span></div><div class="lgLab">شكل الحنجرة <b id="lgVxFv"></b></div><input class="lgRng" type="range" id="lgVxF" min="-25" max="25" step="1" value="${form}"${dis}><div class="lgRngL"><span>أكبر</span><span>أصغر</span></div></div><p class="lgNote">التسجيل يبقى بجهازك بس وينمسح لما تطلع. مع شريكك يزيد تأخير بسيط (تقريباً ٥٠ ملي ثانية).</p>${pin}${this.isOwn ? `<div class="lgLab">شريكك</div><div class="lgRow lgVxR"><button class="lgBtn" id="lgVxG">🎁 فعّله عند شريكي</button><button class="lgBtn" id="lgVxQ">📷 <span>باركود</span></button></div><p class="lgNote" id="lgVxGN"></p><div class="lgVxQR" id="lgVxQR" hidden><canvas id="lgVxQC" width="8" height="8" aria-label="باركود التفعيل"></canvas><div class="lgRow lgVxR"><button class="lgBtn" id="lgVxQL">${icon('link')} <span>انسخ الرابط</span></button>${navigator.share ? `<button class="lgBtn" id="lgVxQS">↗ <span>شارك</span></button>` : ''}</div><p class="lgNote">اللي يصوّره بكاميرا جواله يفتح مساحتك وينفتح عنده مغيّر الصوت. يشتغل ٤٨ ساعة — أرسله لشريكك بس.</p></div>` : ''}`);
    const paint = () => {
      this.$('#lgVxL').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.k === this.voxK)); this.$('#lgVxMy').hidden = this.voxK !== 'my';
      const g = this.$('#lgVlGo'), gt = this.$('#lgVlGoT'); if (g && gt) { g.disabled = this.voxK === 'off'; gt.textContent = this.voxK === 'off' ? 'اختار صوت فوق أول' : 'ثبّت «' + voxName(this.voxK) + '»'; }
    };
    const lab = () => { const a = +this.$('#lgVxS').value, b = +this.$('#lgVxF').value; this.$('#lgVxSv').textContent = (a > 0 ? '+' : '') + a; this.$('#lgVxFv').textContent = (b > 0 ? '+' : '') + b + '٪'; };
    paint(); lab();
    this.$('#lgVxL').onclick = async (e) => { const b = e.target.closest('button'); if (!b) return; if (await this.setVox(b.dataset.k)) { paint(); if (this.vfx && this.vfx.clip) this.voxHear(); } };
    let slT = 0;
    const slide = () => { if (this.S.vlk) return; lab(); S.voxS = +this.$('#lgVxS').value; S.voxF = +this.$('#lgVxF').value; this.persist(); if (this.voxK === 'my' && this.vfx) { const v = myVox(S.voxS, S.voxF); this.vfx.set(true, v.p, v.f); } };
    this.$('#lgVxS').oninput = slide; this.$('#lgVxF').oninput = slide;
    /* لما توقف تحريك المؤشر نسمّعك الجملة بالإعداد الجديد */
    const after = () => { clearTimeout(slT); slT = setTimeout(() => { if (this.vfx && this.vfx.clip && this._panel === 'vox') this.voxHear(); }, 350); };
    this.$('#lgVxS').onchange = after; this.$('#lgVxF').onchange = after;
    this.$('#lgVxRec').onclick = () => this.voxRec();
    this.$('#lgVxPl').onclick = () => this.voxHear();
    this.$('#lgVxMo').onclick = () => this.voxMon();
    /* Enter داخل الخانة يرسل الفورم (زر المساحة يمسك الكيبورد قبل الخانة) */
    this.$('#lgVlF').onsubmit = (e) => { e.preventDefault(); if (this.S.vlk) this.vlkOff(); else this.vlkOn(); };
    if (this.isOwn) { this.$('#lgVxG').onclick = () => this.vxGrant(); this.$('#lgVxQ').onclick = () => this.vxQR(); this.$('#lgVxQL').onclick = () => this.vxCopy(); const sh = this.$('#lgVxQS'); if (sh) sh.onclick = () => this.vxShare(); this.vxPartUI(); }
  }
  /* ===== تثبيت الصوت بكلمة سر يختارها صاحب الجهاز ===== */
  async vlkOn() {
    const a = this.$('#lgVlP1'), b = this.$('#lgVlP2'); if (!a || !b || this.S.vlk || this._vlkBusy) return;
    const k = this.voxK; if (k === 'off') { this.toast('اختار الصوت اللي تبيه فوق أول'); return; }
    const semi = Number(this.S.voxS) || 0, form = Number(this.S.voxF) || 0;
    if (k === 'my' && Math.abs(semi) < 1 && Math.abs(form) < 4) { this.toast('«على كيفي» الحين قريب من صوتك الأصلي — حرّك المؤشرات أكثر قبل ما تثبّت', 4200); return; }
    const p1 = a.value, p2 = b.value;
    if ([...normPw(p1)].length < 4) { this.toast('كلمة السر لازم ٤ أحرف أو أكثر'); return; }
    if (normPw(p1) !== normPw(p2)) { b.value = ''; this.toast('الكلمتين مو نفس بعض — اكتبها مرة ثانية'); return; }
    this._vlkBusy = true; let h = null; const salt = crypto.getRandomValues(new Uint8Array(16)); try { h = await lkHash(p1, salt); } catch (e) {} this._vlkBusy = false;
    if (!h) { this.toast('ما قدرنا نثبّت على هذا المتصفح'); return; }
    this.S.vlk = { k, vs: semi, vf: form, s: DM.b64u(salt), h }; this.S.vox = k; this.persist(); this.voxSender();
    this.toast('🔒 ثبّتنا صوتك على «' + voxName(k) + '» — ما يتغيّر ولا ينشال إلا بكلمة السر', 4600); this.voxPanel();
  }
  async vlkOff() {
    const L = this.S.vlk, i = this.$('#lgVlU'); if (!L || !i || this._vlkBusy) return;
    if (Date.now() < (this._vlkWait || 0)) { this.toast('⏳ محاولات كثير — انتظر شوي وجرّب'); return; }
    const pw = i.value; if (!pw) { this.toast('اكتب كلمة السر'); return; }
    this._vlkBusy = true; let ok = false;
    try { ok = (await lkHash(pw, DM.unb64u(L.s))) === L.h; } catch (e) {}
    if (!ok && this.isOwn) { try { ok = await DM.unlock(pw); } catch (e) {} }
    this._vlkBusy = false; i.value = '';
    if (!ok) { if (++this._vlkN >= 5) { this._vlkN = 0; this._vlkWait = Date.now() + 30000; } this.toast('❌ كلمة السر غلط'); return; }
    this._vlkN = 0; delete this.S.vlk; this.persist(); this.voxSender();
    if (!this.vxOK) { this.$('#lgVox').hidden = true; this.closePanel(); this.toast('🔓 فكّينا التثبيت — صوتك الحين الأصلي', 4600); return; }
    this.toast(this.voxK === 'off' ? '🔓 فكّينا التثبيت — صوتك الحين الأصلي' : '🔓 فكّينا التثبيت — صوتك باقي «' + voxName(this.voxK) + '» لين تغيّره', 4600); this.voxPanel();
  }
  /* نسجّل جملة بصوتك العادي (٤ ثواني) */
  async voxRec() {
    const btn = this.$('#lgVxRec'); if (!btn || this._vxBusy) return;
    if (!this.mic || this.muted) { this.toast(this.mic ? 'المايك مسكّت — شغّله عشان تسجّل' : 'شغّل المايك أول'); return; }
    if (!this.vfx || !this.vfx.ok || !(await this.vfx.init(this.mic))) { this.toast('متصفحك ما يدعم مغيّر الصوت — جرّب نسخة أحدث من كروم أو سفاري'); return; }
    this._vxBusy = true; this.vfx.stopPlay(); const sp = btn.querySelector('span'); btn.classList.add('on');
    try {
      const c = await this.vfx.recordClip(4, (l) => { if (sp) sp.textContent = 'تكلّم… ' + Math.ceil(l); });
      if (!c) { this.toast('ما قدرنا نسجّل على هذا المتصفح'); return; }
      const pl = this.$('#lgVxPl'), h = this.$('#lgVxH'); if (pl) pl.disabled = false; if (h) h.textContent = 'اضغط أي صوت فوق وتسمع جملتك فيه. «مباشر» تسمع نفسك وأنت تتكلم، بالسماعة بس.';
    } finally { this._vxBusy = false; btn.classList.remove('on'); if (sp) sp.textContent = 'سجّل ثانية'; }
    if (this.vfx.clip) this.voxHear();
  }
  /* نسمّعك الجملة بالصوت المختار. وقت ما تسمعها نسكّت المايك عشان صوت السماعة ما يروح لشريكك */
  async voxHear() {
    const fx = this.vfx; if (!fx || !fx.clip) return;
    const k = this.voxK, v = k === 'my' ? myVox(this.S.voxS, this.S.voxF) : VOX.find((x) => x.k === k) || VOX[0], pl = this.$('#lgVxPl'), sp = pl && pl.querySelector('span');
    const n = (this._vxN = (this._vxN || 0) + 1); if (sp) sp.textContent = '⏳';
    const r = await fx.renderClip(k !== 'off', v.p, v.f); if (n !== this._vxN) return;
    if (!r) { if (sp) sp.textContent = 'اسمعها'; this.toast('ما قدرنا نجهّز التجربة على هذا المتصفح'); return; }
    if (sp) sp.textContent = '🔊 ' + voxName(k);
    const tr = this.mic ? this.mic.getAudioTracks() : []; tr.forEach((t) => (t.enabled = false)); this._hearing = true; this.rawT();
    try { await fx.play(r); } finally { if (n === this._vxN) { tr.forEach((t) => (t.enabled = !this.muted)); this._hearing = false; this.rawT(); if (sp) sp.textContent = 'اسمعها'; } }
  }
  async voxMon() {
    const fx = this.vfx, b = this.$('#lgVxMo'); if (!fx) return;
    if (!fx.mon) {
      if (!this.mic) { this.toast('شغّل المايك أول'); return; }
      if (!fx.ok || !(await fx.init(this.mic))) { this.toast('متصفحك ما يدعم مغيّر الصوت'); return; }
      fx.monitor(true); this.toast('🎧 تسمع صوتك الحين — البس سماعة، وإلا يصفّر', 3600);
    } else fx.monitor(false);
    if (b) b.classList.toggle('on', !!fx.mon);
  }
  /* مستوى صوت شريكك (أو رفيقة القصة): ٠ إلى ١ — من إعدادات النظارة */
  setMateVol(v) { this.mateVol = Math.max(0, Math.min(1, Number.isFinite(v) ? v : 1)); if (this.rAud) this.rAud.volume = this.mateVol; if (this.spG && this.spatial) this.spG.gain.value = this.mateVol; }
  setSpatial(on) {
    this.spatial = on; this.$('#lgSp').classList.toggle('on', on);
    if (this.rAud) this.rAud.muted = on; if (this.spG) this.spG.gain.value = on ? this.mateVol : 0;
    this.toast(on ? 'صوت مجسّم: تسمع شريكك من مكانه وعلى قد قربه — أحلى بالسماعة' : 'صوت عادي: تسمعه واضح من أي مكان', 3000);
  }
  unlockAudio() { if (this.ac && this.ac.state !== 'running') this.ac.resume().catch(() => {}); if (this.rAud && this.rAud.paused && this.rAud.srcObject) this.rAud.play().catch(() => {}); }

  /* ================= الاتصال ================= */
  link() { return location.origin + location.pathname + '?lounge=' + this.room + (this._inv ? '#inv=' + this._inv + (this._gp ? '&gp=' + this._gp : '') : ''); }
  /* دعوة موقّعة لهالغرفة، تنتهي بعد يوم أو أسبوع أو شهر */
  async invNew() { const d = INV_DAYS.includes(this.S.invD) ? this.S.invD : 7; try { this._inv = await invMake(this.S.ik, this.room, d); } catch (e) { this._inv = ''; }
    /* ومعها تصريح من السيرفر عشان جهاز شريكك ينزّل ملفات المساحة (لو ما قدرنا نجيبه، الرابط يشتغل بس لصاحب المساحة) */
    const g = this._inv ? await gatePass(d) : ''; this._gp = g || '';
    if (g === null && !this._gpW) { this._gpW = 1; this.toast('تنبيه: رابط الدعوة ما راح يفتح لشريكك للحين (باقي خطوة بإعدادات السيرفر)'); }
    return this._inv; }
  host(fresh) {
    if (!window.Peer) return;
    this.role = 'host'; this.$('#lgInv').hidden = false;
    if (!this.S.room || fresh) { this.S.room = newRoom(); this.persist(); }
    /* مفتاح الدعوات: جديد = كل الروابط القديمة تنلغي */
    if (typeof this.S.ik !== 'string' || this.S.ik.length < 40 || fresh) { this.S.ik = newKey(); this.persist(); }
    this.room = this.S.room; this.invP = this.invNew(); this.stat('wait', 'نجهّز مساحتك…'); this.openHost(0);
  }
  openHost(tries) {
    if (!this.alive) return;
    const p = this.peer = new window.Peer(PRE + this.room, peerOpts());
    p.on('open', () => { if (p !== this.peer) return; this.stat('wait', 'بانتظار شريكك — أرسل له الرابط'); if (!this._invShown) { this._invShown = true; this.inviteSheet(); } });
    p.on('error', (e) => {
      if (p !== this.peer) return;
      if (e.type === 'unavailable-id' && tries < 8) { try { p.destroy(); } catch (x) {} this.stat('wait', 'نرجّع مساحتك… لحظة'); setTimeout(() => this.openHost(tries + 1), 2500); return; }
      if (e.type === 'peer-unavailable') return;
      this.stat('err', ERR[e.type] || 'صار خطأ بالاتصال');
      if (/network|server-error|socket/.test(e.type)) setTimeout(() => { if (this.peer === p && this.alive && !this.on) { try { p.destroy(); } catch (x) {} this.openHost(0); } }, 5000);
    });
    p.on('disconnected', () => { if (p === this.peer && !p.destroyed) setTimeout(() => { try { if (!p.destroyed) p.reconnect(); } catch (x) {} }, 1500); });
    p.on('connection', (cn) => {
      cn.on('data', (d) => this.onData(d, cn));
      cn.on('close', () => { if (cn === this.conn) this.lost(); else if (this.pending && this.pending.cn === cn) { this.pending = null; this.closeSheet(); } });
    });
    p.on('call', (c) => this.onCall(c));
  }
  join(rid) {
    if (!window.Peer) return;
    this.role = 'guest'; this.room = rid; this.$('#lgInv').hidden = true; this.loadLayout([]);
    this.stat('wait', 'ندق الباب…');
    const p = this.peer = new window.Peer(peerOpts()); this.tries = 0;
    p.on('open', () => this.knock());
    p.on('error', (e) => {
      if (p !== this.peer) return;
      if (e.type === 'peer-unavailable') { this.stat('wait', ERR['peer-unavailable']); this.retry(5000); return; }
      this.stat('err', ERR[e.type] || 'صار خطأ بالاتصال');
    });
    p.on('disconnected', () => { if (p === this.peer && !p.destroyed) setTimeout(() => { try { if (!p.destroyed) p.reconnect(); } catch (x) {} }, 1500); });
    p.on('call', (c) => this.onCall(c));
  }
  retry(ms) { clearTimeout(this._rt); if (!this.alive || this.role !== 'guest' || this.tries++ > 40) return; this._rt = setTimeout(() => { if (this.alive && !this.on && this.peer && !this.peer.destroyed) this.knock(); }, ms); }
  knock() {
    if (!this.peer || this.peer.disconnected) return this.retry(3000);
    const cn = this.peer.connect(PRE + this.room, { reliable: true }); this._knock = cn;
    cn.on('open', () => { cn.send({ t: 'hi', name: this.name, col: this.col, lk: this.lookObj(), inv: this.inv || '' }); this.stat('wait', 'ننتظر صاحب المساحة يسمح لك…'); });
    cn.on('data', (d) => this.onData(d, cn));
    cn.on('close', () => { if (cn === this.conn) this.lost(); });
  }
  accept() {
    const p = this.pending; if (!p) return; this.pending = null; this.conn = p.cn; this.accepted = true; this.snd.sync(); this.closeSheet();
    this.spawnOther(p.name, p.col, p.lk);
    p.cn.send({ t: 'ok', name: this.name, col: this.col, lk: this.lookObj(), objs: [...this.objsG.values()].map((r) => r.o), pt: this.venue.tm, ps: this.sky.state(), src: this.src, web: this.web.on ? this.web.url : 0, cb: this.cloud.hello(), vs: this.vState(), cin: this.cinT, pl: this.venueK, mu: this.me.muted ? 1 : 0, share: this.shareOut ? 1 : 0 });
    this.stat('ok', 'معك: ' + p.name); this.toast(p.name + ' دخل مساحتك'); this.idSend(); this.myFaceSend();
    if (this.shareOut && !this.shareOut.film) setTimeout(() => this.callShare(), 600); else if (this.film.f) setTimeout(() => this.film.joined(), 900);
  }
  deny() { const p = this.pending; if (!p) return; this.pending = null; try { p.cn.send({ t: 'no' }); } catch (e) {} setTimeout(() => { try { p.cn.close(); } catch (e) {} }, 400); this.closeSheet(); }
  /* رفيقة القصة (lounge-talk.js): نفس مكان شريكك، بس يحرّكها الجهاز مو الشبكة */
  spawnBot(name, col, look) { if (this.other) this.other.dispose(); const o = this.other = new Avatar(this, name, col, look); o.bot = true; o.buf = null; o.netS = null; o.netF = false; this.oHug = 0; this.oHold = false; this.oFace = false; return o; }
  get botOn() { return !!(this.other && this.other.bot && this.talk && this.talk.on); }
  spawnOther(name, col, look) { if (this.other) this.other.dispose(); this.other = new Avatar(this, name, col, look); this.other.pos.set(0.8, 0, 3); this.other.buf = new NetBuf(120); this.other.netS = null; this.other.netF = false; this.oHug = 0; this.oHold = false; this.oFace = false; }
  lost() {
    if (this.walking) this.walkBack(false); this._wkOut = null;
    const was = this.accepted; this.conn = null; this.accepted = false; this.snd.sync(); this.endRemote(); this.oDid = ''; this.oVp = false; this.vxPartUI();
    /* الكاميرا ما تبقى شغّالة إذا طلع شريكك، والإيماءات ترجع لأولها */
    this.faceOff(); this.holo.hideNow(); this.rStream = null; this.myHug = 0; this.oHug = 0; this.myHold = false; this.oHold = false; this.oFace = false; this.askOff(); this.emoUI();
    if (this.faceIn) { try { this.faceIn.close(); } catch (e) {} this.faceIn = null; }
    if (this.vcall) { try { this.vcall.close(); } catch (e) {} this.vcall = null; }
    if (this.shareCall) { try { this.shareCall.close(); } catch (e) {} this.shareCall = null; }
    if (this.other) { this.other.dispose(); this.other = null; }
    if (this.role === 'host') { this.stat('wait', was ? 'شريكك طلع — الرابط لسا شغّال' : 'بانتظار شريكك — أرسل له الرابط'); }
    else if (this.role === 'guest') { this.stat('wait', this._bye ? 'صاحب المساحة طلع — ننتظره يرجع…' : 'انقطع الاتصال — نحاول نرجع…'); this.tries = 0; this.retry(this._bye ? 6000 : 2500); this._bye = false; }
  }
  onCall(call) {
    if (!this.on || call.peer !== this.conn.peer) { try { call.close(); } catch (e) {} return; }
    const k = call.metadata && call.metadata.k;
    if (k === 'screen') {
      if (this.shareCall) { try { this.shareCall.close(); } catch (e) {} }
      this.shareCall = call; call.answer(undefined, { sdpTransform: opusHQ });
      call.on('stream', (s) => { if (this.shareCall === call) this.showShare(s, false); });
      call.on('close', () => { if (this.shareCall === call) { this.shareCall = null; if (this.shareIn) this.endRemote(); } });
      return;
    }
    if (k === 'face') {
      if (this.faceIn) { try { this.faceIn.close(); } catch (e) {} }
      this.faceIn = call; call.answer(undefined);
      call.on('stream', (s) => { if (this.faceIn === call && s && this.oFace) this.holo.show(s.getVideoTracks()[0]); });
      call.on('close', () => { if (this.faceIn === call) { this.faceIn = null; this.holo.hide(); } });
      return;
    }
    if (this.vcall) { try { this.vcall.close(); } catch (e) {} }
    this.vcall = call; call.answer(this.callStream(), { sdpTransform: opusHQ }); this.voiceUp(call);
  }
  callVoice() {
    if (!this.on) return; if (this.vcall) { try { this.vcall.close(); } catch (e) {} }
    const call = this.peer.call(this.conn.peer, this.callStream(), { metadata: { k: 'voice' }, sdpTransform: opusHQ }); if (!call) return;
    this.vcall = call; this.voiceUp(call);
  }
  voiceUp(call) {
    call.on('stream', (s) => { if (this.vcall !== call || !s) return; this.remoteAudio(s); this.voxSender(); tuneSenders(call.peerConnection, true); this.rStream = s; this.faceSend(this.face.on ? this.face.track : null); this.remoteFace(); });
    call.on('close', () => { if (this.vcall === call) this.vcall = null; });
  }
  remoteAudio(s) {
    if (this.rAud && this.rAud.srcObject === s && this.rSrc) return;
    if (!this.rAud) { const a = this.rAud = document.createElement('audio'); a.autoplay = true; a.playsInline = true; a.style.display = 'none'; this.root.appendChild(a); }
    this.rAud.volume = this.mateVol; this.rAud.srcObject = s; this.rAud.muted = this.spatial; this.rAud.play().catch(() => this.toast('اضغط على الشاشة عشان تسمع صوت شريكك'));
    if (!this.ac) return;
    try {
      if (this.rSrc) this.rSrc.disconnect();
      this.rSrc = this.ac.createMediaStreamSource(s); this.rAn = this.ac.createAnalyser(); this.rAn.fftSize = 512; this.rSrc.connect(this.rAn);
      if (this.hisLips) this.hisLips.stop(); this.hisLips = new VoiceLips(this.ac, this.rSrc);
      if (!this.pan) { const p = this.pan = this.ac.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 2; p.rolloffFactor = 0.8; p.maxDistance = 40; p.connect(this.spG); }
      this.rSrc.connect(this.pan);
    } catch (e) {}
  }

  /* ================= الرسائل ================= */
  onData(d, cn) {
    if (!d || typeof d !== 'object' || typeof d.t !== 'string') return;
    /* حد للرسائل: أكثر من ٦٠ بالثانية نتجاهلها، وأكثر من ٢٠٠ نقطع الاتصال */
    const nowS = performance.now() / 1000 | 0, rl = cn._lgRate || (cn._lgRate = { s: nowS, n: 0 }); if (rl.s !== nowS) { rl.s = nowS; rl.n = 0; }
    if (++rl.n > 200) { try { cn.close(); } catch (e) {} return; } if (rl.n > 60) return;
    const fromPeer = cn === this.conn && this.accepted;
    switch (d.t) {
      case 'hi': {
        if (this.role !== 'host') return;
        /* الدعوة لازم تكون موقّعة من جهازي وما انتهت — غير كذا نرفض بدون ما يطلع «يدق الباب» */
        if (cn._lgInv !== 'ok') {
          if (cn._lgInv) return; cn._lgInv = 'wait';
          invCheck(this.S.ik, this.room, d.inv).then((v) => {
            cn._lgInv = v; if (!this.alive) return;
            if (v === 'ok') { this.onData(d, cn); return; }
            try { cn.send({ t: 'no', why: v }); } catch (e) {} setTimeout(() => { try { cn.close(); } catch (e) {} }, 400);
            this.toast(v === 'old' ? '🔒 أحد حاول يدخل برابط منتهي — رفضناه' : '🔒 أحد حاول يدخل برابط مو صحيح — رفضناه', 4200);
          });
          return;
        }
        if (this.on || (this.pending && this.pending.cn !== cn)) { try { cn.send({ t: 'busy' }); } catch (e) {} setTimeout(() => { try { cn.close(); } catch (e) {} }, 400); return; }
        const name = cleanName(d.name) || 'ضيف'; this.pending = { cn, name, col: cleanCol(d.col), lk: cleanLook(d.lk) };
        this._sheetEsc = () => this.deny();
        this.sheet(`<div class="lgLogo">${icon('users')}</div><h2 id="lgReqN"></h2><p>يبي يدخل مساحتك الحين. إذا تعرفه اسمح له.</p><div class="lgRow"><button class="lgBtn pri" id="lgYes">اسمح</button><button class="lgBtn" id="lgNo">لا</button></div>`);
        this.$('#lgReqN').textContent = '«' + name + '» يدق الباب'; this.$('#lgYes').onclick = () => this.accept(); this.$('#lgNo').onclick = () => this.deny();
        return;
      }
      case 'ok': {
        if (this.role !== 'guest' || cn !== this._knock) return;
        this.conn = cn; this.accepted = true; this.snd.sync(); this.tries = 0; clearTimeout(this._rt);
        this.spawnOther(cleanName(d.name) || 'صاحب المساحة', cleanCol(d.col), cleanLook(d.lk)); this.other.muted = !!d.mu;
        /* الضيف يطلع جنب صاحب المساحة مو فوقه، ووجهه له */
        if (!this.me.sit && Math.hypot(this.me.pos.x + 0.8, this.me.pos.z - 3) < 0.05) { this.me.pos.set(0.8, 0, 3); this.me.yaw = -Math.PI + 0.5; }
        this.loadLayout(d.objs); this.sky.take(d.ps, true); this.setTime(skyKey(d.pt), true, true, true); if (PLACE_K.includes(d.pl) && d.pl !== this.venueK) this.setPlace(d.pl, true, true); this.stat('ok', 'أنت في مساحة ' + this.other.name); this.toast('دخلت مساحة ' + this.other.name);
        if (this.film.f && !d.src && typeof d.web !== 'string' && !d.cb && !d.share) setTimeout(() => this.film.joined(), 900); else this.stopAll(false);
        if (d.src) this.setSource(d.src, true); else if (typeof d.web === 'string') this.openWeb(d.web, true); else if (d.cb) this.cloud.net({ e: d.cb }); if (d.vs) this.onVS(d.vs);
        this.setCinema(!!d.cin, true); this.callVoice(); this.send({ t: 'mu', on: this.me.muted ? 1 : 0 }); this.idSend(); this.myFaceSend();
        return;
      }
      case 'no': if (cn === this._knock) { this.stat('err', d.why === 'old' || d.why === 'bad' ? 'الرابط انتهى أو انلغى — اطلب رابط جديد' : 'صاحب المساحة ما سمح'); try { this.peer.destroy(); } catch (e) {} } return;
      case 'busy': if (cn === this._knock) { this.stat('err', 'المساحة فيها شخصين الحين'); this.retry(15000); } return;
      case 'pi': if (fromPeer) this.send({ t: 'po', a: d.a }); return;
      /* شريكك يضحك (جهازه عرف من إيقاع صوته): بس ١ أو ٠، وما يجي صوت */
      case 'lf': { if (!fromPeer || !this.other) return; this._lfIn = performance.now(); this.other.laughIn = d.v === 1 ? 1 : 0; return; } /* ٠ أو ١ بس، فحتى لو جت كثير ما تضر (أقصى شي ابتسامة) */
      /* رقم جهاز الشريك (عشان التصريح يكون له هو بس)، وهل عنده تصريح */
      case 'id': if (fromPeer && typeof d.d === 'string' && /^[A-Za-z0-9_-]{22}$/.test(d.d)) { this.oDid = d.d; this.oVp = d.vp === 1; this.vxPartUI(); } return;
      /* تصريح أو إيقاف موقّع: الجهاز يتأكد من التوقيع بنفسه، فما يفرق مين أرسله */
      case 'vp': if (fromPeer && typeof d.k === 'string') DM.takePass(d.k).then(async (f) => { if (!(f > 0) || !this.alive) return; if (await this.vxCheck()) this.toast('🎁 ' + ((this.other && this.other.name) || 'شريكك') + ' فتح لك ميزة جديدة: مغيّر الصوت 🎙️ — زرّها فوق', 5600); this.idSend(); }); return;
      case 'vr': if (fromPeer && typeof d.k === 'string') DM.takeRevoke(d.k).then(async (ok) => { if (!ok || !this.alive) return; const was = this.vxOK; await this.vxCheck(); if (was && !this.vxOK) this.toast('🔒 مغيّر الصوت انقفل عندك', 3600); this.idSend(); }); return;
    }
    if (!fromPeer) return;
    switch (d.t) {
      case 'po': { const r = (performance.now() - num(d.a, 0, 1e12)) / 1000; if (r > 0 && r < 5) this.rtt = this.rtt * 0.7 + r * 0.3; break; }
      case 'p': {
        const o = this.other; if (!o) break;
        /* كل رقم نتأكد منه ونحدّه (مكان، اتجاه، راس، وقت المرسل)، والوقت يدخل مخزن التنعيم */
        const q = Number(d.q), ts = Number.isFinite(q) && q >= 0 && q < 1e13 ? q : NaN;
        o.buf.push(ts, { x: num(d.x, -ROOM_R, ROOM_R), z: num(d.z, -ROOM_R, ROOM_R), y: num(d.y, -7, 7), v: num(d.v, 0, 5), ha: d.ha == null ? null : num(d.ha, -7, 7), hp: d.hp == null ? null : num(d.hp, -1.6, 1.6) }, performance.now());
        if (d.hf === 1) o.hfAt = performance.now();
        if (d.e != null) { const e = cleanExpr(d.e); if (e) { o.netE = e; o.netEAt = performance.now(); } }
        o.netS = Array.isArray(d.s) && typeof d.s[0] === 'string' && this.seatOk(d.s[0]) ? [d.s[0], d.s[1] ? 1 : 0] : null; o.netF = !!d.f;
        o.netB = d.lb === 1 || d.lb === 2 ? d.lb : 0; o.netK = o.netB ? num(d.lk, 0, 1) : 0; o.netR = o.netB ? num(d.kr, -0.6, 0.3) : 0;
        break;
      }
      case 'lk': if (this.other) { const o = this.other, nm = cleanName(d.nm) || o.name, col = cleanCol(d.col, o.col); o.setStyle(cleanLook(d)); if (nm !== o.name || col !== o.col) { o.setLook(nm, col); this.stat('ok', (this.role === 'host' ? 'معك: ' : 'أنت في مساحة ') + nm); } } break;
      /* وجه شريكي الخاص: قطع، نجمعها ونفحصها، ويبقى بالذاكرة بس */
      case 'fc': { if (!this.other) break; const f = this.faceRx.take(d); if (!f) break; if (d.o === 1) { this.faceOffered(f, d); break; } faceObj(f).then((fo) => { if (this.other && this.alive) this.other.setFace(fo); }).catch(() => {}); break; }
      case 'fa': if (this.other && this._offerOut) { this._offerOut = 0; this._offT = 0; if (d.ok === 1 && this.vaultFO) { this.other.setFace(this.vaultFO); this.toast('✨ ' + this.other.name + ' وافق — لابس الحين الوجه الخاص', 3600); } else this.toast(this.other.name + ': مو الحين', 2600); } break;
      case 'wd': if (this.other && d.on === 1 && !(this._wdT > performance.now())) { this._wdT = performance.now() + 30000; this.toast('👗 ' + this.other.name + ' يختار لبسه بغرفة اللبس…', 2600); } break;
      case 'g': {
        const g = cleanGest(d), o = this.other; if (!g || !o) break;
        const now = performance.now(), rk = '_g_' + g.k; if (this[rk] && now - this[rk] < 400) break; this[rk] = now;
        if (g.k === 'wave' || g.k === 'heart' || g.k === 'laugh') o.gesture(g.k);
        else if (g.k === 'hug') { this.oHug = g.on ? now + 12000 : 0; if (g.on && !(this.myHug > now)) this.ask('hug'); if (!g.on) { this.askOff('hug'); if (this.myHug > now && this.hugT > 0.5) this.setHug(false); } }
        else if (g.k === 'kiss') { this.oKiss = g.on && !o.bot ? now + 15000 : 0; if (this.oKiss && !(this.myKiss > now)) this.ask('kiss'); if (!g.on) { this.askOff('kiss'); if (this.myKiss > now && this.kissT > 0.5) this.setKiss(false); } }
        else if (g.k === 'bed') { if (g.on && g.id && this.objs.get(g.id) && this.objs.get(g.id).o.k === 'bed') this.bedId = g.id; this.oBed = g.on && this.bedId ? now + 15000 : 0; if (this.oBed && !(this.myBed > now)) this.ask('bed'); if (!g.on) { this.askOff('bed'); if (this.myBed > now) this.setBed(false); } }
        else if (g.k === 'hold') { this.oHold = !!g.on; if (g.on && !this.myHold) this.ask('hold'); if (!g.on) this.askOff('hold'); }
        break;
      }
      case 'tc': {
        /* لمسة من شريكك: المكان والجهة بس (من قائمة ثابتة)، مرة كل ثانية بالأكثر */
        const c = cleanTouch(d), o = this.other, now = performance.now(); if (!c || !o || o.touch || (this._tcAt && now - this._tcAt < 1000)) break; this._tcAt = now;
        startTouch(o, c.z, c.s); this.toast('🤍 ' + o.name + ' لمس ' + ZONE_N[c.z], 2200); break;
      }
      case 'fv': this.oFace = !!d.on; this.remoteFace(); break;
      case 'cb': this.cloud.net(d); break;
      case 'web': {
        /* عنوان من شريكك: نفحصه كأنه غريب (http/https بس، بدون صفحات الشبكة الداخلية) وما يدخل الصفحة كنص HTML أبد */
        const now = performance.now(); if (this._webT && now - this._webT < 800) break; this._webT = now;
        const u = cleanWebUrl(typeof d.u === 'string' ? d.u : '', true); if (!u) break;
        this.stopAll(false); this.openWeb(u, true); this.toast((this.other ? this.other.name : 'شريكك') + ' فتح: ' + siteName(u), 3600);
        break;
      }
      case 'obj': this.inG(() => this.addObj(d.o, true)); break;
      case 'del': if (typeof d.id === 'string') this.inG(() => this.delObj(d.id, true)); break;
      case 'mu': if (this.other) this.other.muted = !!d.on; break;
      case 'src': this.stopAll(false); if (d.s) this.setSource(d.s, true); break;
      case 'stop': this.stopAll(false); break;
      case 'vs': if (this.role === 'guest') this.onVS(d); break;
      case 'vc': if (this.role === 'host') { this.onVS(d); this.syncT = 0; } break;
      case 'share': if (!d.on && this.shareIn) this.endRemote(); else if (d.on) { this.stopMedia(); this.ensureTV(); } break;
      case 'fm': if (fromPeer) this.film.net(d); break;
      case 'cin': this.setCinema(!!d.on, true); break;
      case 'vr': if (fromPeer && this.other) { const v = !!d.on; if (v !== !!this.other.vr) { this.other.vr = v; if (v) this.toast('🥽 ' + this.other.name + ' لبس النظارة — يشوفك بحجمك الحقيقي', 3200); } } break;
      case 'pl': this.setPlace(d.k, true); break;
      case 'pt': { const n = performance.now(); if (n - (this._ptN || 0) < 400) break; this._ptN = n; this.sky.take(d.ps); this.setTime(skyKey(d.k), true); break; }
      case 'wk': if (!fromPeer || this.walking || !WALK_K.includes(d.w)) break; this.walkInvite(d.w); break;
      case 'wkY': if (!fromPeer || this.walking || this._wkOut !== d.w) break; this._wkOut = null; this.walkStart('host', d.w); break;
      case 'wkN': if (!fromPeer || !this._wkOut) break; this._wkOut = null; this.toast((this.other ? this.other.name : 'شريكك') + ' قال: مو الحين'); break;
      case 'wkE': if (fromPeer && this.walking) this.walkBack(false); break;
      case 'gw': if (fromPeer && this.walking && d.d && typeof d.d === 'object') { const N = window.__G && window.__G.net; if (N && this._br && N.conn === this._br) N.onData(d.d, this._br); } break;
      case 'bye': this._bye = true; this.toast(this.role === 'host' ? (this.other ? this.other.name : 'شريكك') + ' طلع' : 'صاحب المساحة طلع'); break;
    }
  }

  /* ================= الشاشة: فيديو / يوتيوب / مشاركة ================= */
  /* الشاشة: لوحة جانبية ما تقفل الحركة — تكتب العنوان وأنت تمشي أو جالس.
     عنوان واحد لكل شي: رابط فيديو معروف يشتغل متزامن، ملف فيديو مباشر على الشاشة، وأي موقع ثاني ينفتح كمتصفح */
  screenSheet() {
    if (this.panelOn && this._panel === 'screen') { this.closePanel(); return; }
    const canShare = !!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia), on = !!(this.media || this.shareIn || this.shareOut || this.web.on);
    const cbOn = this.cloud.on;
    const gst = this.role === 'guest', rdy = !gst && this.cloud.ready;
    this.panel('screen', icon('tv') + '<span>الشاشة</span>', `<div class="lgIn"><input id="lgUrl" dir="ltr" placeholder="ابحث أو اكتب عنوان" autocomplete="off" autocapitalize="off" spellcheck="false" inputmode="url" enterkeyhint="go" aria-label="ابحث أو اكتب عنوان"><button class="lgBtn pri" id="lgPlay">${icon('play')} افتح</button></div>
      <button class="lgBtn" id="lgCbGo">${icon('globe')} ${cbOn ? 'أطفي المتصفح' : 'افتح المتصفح'}</button>
      <p class="lgNote">${gst ? 'المتصفح يفتحه صاحب الحساب، وبعدها تتحكمون فيه أنتم الاثنين بنفس الصفحة.' : 'متصفح كامل: تختار من جوالك، وبعدها «على الشاشة» ينعرض بالغرفة. روابط الفيديو المعروفة تشتغل عندكم الاثنين بنفس اللحظة.'}</p>
      <div id="lgFmBx">${this.film.html()}</div>
      <button class="lgBtn" id="lgFavT" hidden></button>
      <div class="lgLab">المفضلة</div><div class="lgSites" id="lgFav"></div>
      <div class="lgLab">آخر المواقع</div><div class="lgSites" id="lgRec"></div>
      ${gst ? '' : `<div class="lgLab">صورة المتصفح</div><div class="lgCbQ" id="lgCbQ"></div><button class="lgBtn" id="lgCbCk">${icon('shield')} افحص المتصفح والدقايق المجانية</button><div id="lgCbSt" class="lgCbSt" role="status" hidden></div>`}
      <button class="lgBtn" id="lgShr" ${canShare ? '' : 'disabled'}>${icon('screen')} ${this.shareOut ? 'وقّف مشاركة شاشتي' : 'شارك شاشتي أو تبويب'}</button>
      <div class="lgRow"><button class="lgBtn" id="lgMvTv">${icon('move')} انقل الشاشة</button><button class="lgBtn" id="lgOff" ${on || cbOn ? '' : 'disabled'}>${icon('close')} أطفيها</button></div>
      <p class="lgNote">بصراحة: بعض المواقع تمنع المتصفحات السحابية أو تطلع سودا بالمشاركة. هذي حماية منهم مو خلل عندنا، وقتها جرّب موقع ثاني أو شغّل فيلم من جوالك. وحقوق المحتوى مسؤوليتكم.</p>`);
    this.cloud.qualUI(this.$('#lgCbQ'));
    this.film.bind(); const url = this.$('#lgUrl'); url.oninput = () => { url.style.borderColor = ''; };
    if (this.web.on) url.value = this.web.url;
    this.$('#lgCbGo').onclick = () => { if (this.cloud.on) { this.closePanel(); this.stopAll(true); } else this.cloud.start(url.value.trim() || undefined); }; this.$('#lgCbGo').disabled = gst && !cbOn;
    if (cbOn && this.cloud.cs.url) url.value = this.cloud.cs.url;
    { const c = this.$('#lgCbCk'); if (c) c.onclick = () => this.cloud.status(this.$('#lgCbSt'), c); }
    this.$('#lgPlay').onclick = () => {
      if (this.cloud.on) { if (url.value.trim()) { this.cloud.cs.open(url.value); url.blur(); this.closePanel(); this.cloud.setFocus(true); } return; }
      const r = routeAddress(url.value, parseMedia);
      /* موقع أو كلمات بحث: بالمتصفح الكامل إذا جاهز (المواقع ما ترفضه مثل الإطار العادي) */
      if (rdy && (r.k === 'web' || r.err === 'word')) { url.blur(); this.cloud.start(url.value.trim()); return; }
      if (r.err) { url.style.borderColor = '#f87171'; this.toast(r.err === 'word' ? 'اكتب عنوان موقع، مثل example.com — البحث ما ينفتح داخل الشاشة' : r.err === 'empty' ? 'اكتب عنوان الموقع أو رابط الفيديو' : 'هذا العنوان ما يصلح — لازم يبدأ بـ https://'); return; }
      url.blur(); this.closePanel(); this.stopAll(true);
      if (r.k === 'web') this.openWeb(r.u); else this.setSource(r);
    };
    this.$('#lgShr').onclick = () => { this.closePanel(); if (this.shareOut) this.stopShare(); else this.startShare(); };
    this.$('#lgMvTv').onclick = () => { this.closePanel(); const tv = this.ensureTV(); if (tv) this.startPlace('tv', tv.o.id); };
    this.$('#lgOff').onclick = () => { this.closePanel(); this.stopAll(true); };
    this.sitesUI();
    if (matchMedia('(pointer:fine)').matches) setTimeout(() => { if (this._panel === 'screen') url.focus(); }, 60);
  }
  /* المفضلة (٢٤) وآخر المواقع (١٢): محفوظة بهالجهاز بس، والعناوين تنفحص من جديد قبل ما تنفتح */
  sitesUI() {
    const S = this.S; S.fav = cleanSites(S.fav, 24); S.recent = cleanSites(S.recent, 12);
    const fill = (box, list, rm) => {
      if (!box) return; box.textContent = '';
      if (!list.length) { const e = document.createElement('div'); e.className = 'lgEmpty'; e.textContent = rm ? 'احفظ موقع وهو مفتوح عشان يطلع هنا' : 'ما فتحت مواقع للحين'; box.appendChild(e); return; }
      for (const u of list) {
        const row = document.createElement('div'), b = document.createElement('button'), x = document.createElement('button');
        row.className = 'lgSite'; b.textContent = siteName(u); b.title = u;
        b.onclick = () => { const w = cleanWebUrl(u); if (!w) return; this.closePanel(); if (this.cloud.on) { this.cloud.cs.open(w); this.cloud.setFocus(true); return; } if (this.role !== 'guest' && this.cloud.ready) { this.cloud.start(w); return; } this.stopAll(true); this.openWeb(w); };
        x.innerHTML = icon('close'); x.setAttribute('aria-label', 'شيله'); x.onclick = () => { const k = rm ? 'fav' : 'recent'; S[k] = S[k].filter((v) => v !== u); this.persist(); this.sitesUI(); };
        row.append(b, x); box.appendChild(row);
      }
    };
    fill(this.$('#lgFav'), S.fav, true); fill(this.$('#lgRec'), S.recent, false);
    const t = this.$('#lgFavT');
    if (t) {
      const cur = (this.web.on && this.web.url) || (this.cloud.live && cleanWebUrl(this.cloud.cs.url)) || '', saved = cur && S.fav.includes(cur); t.hidden = !cur;
      t.innerHTML = icon('star') + ' ' + (saved ? 'شيله من المفضلة' : 'احفظ الموقع بالمفضلة'); t.classList.toggle('pri', !saved && !!cur);
      t.onclick = () => { if (!cur) return; S.fav = saved ? S.fav.filter((v) => v !== cur) : [cur, ...S.fav].slice(0, 24); this.persist(); this.sitesUI(); this.toast(saved ? 'شلناه من المفضلة' : 'انحفظ بالمفضلة', 1800); };
    }
  }
  /* يفتح الموقع على الشاشة، ويرسل العنوان لشريكك (عنده ينفحص من جديد قبل ما ينفتح) */
  openWeb(u, fromNet) {
    u = cleanWebUrl(u, !!fromNet); if (!u) return;
    this.stopMedia(); this.ensureTV(); this.web.open(u);
    this.S.recent = [u, ...cleanSites(this.S.recent, 12).filter((v) => v !== u)].slice(0, 12); this.persist();
    if (!fromNet) { this.send({ t: 'web', u }); this.toast('المس الشاشة عشان تتحكم بالصفحة — والسحب برا الشاشة يحرك الكاميرا', 3600); }
    if (this.panelOn && this._panel === 'screen') this.sitesUI();
  }
  ensureTV() {
    let tv = this.findK('tv'); if (tv) return tv;
    const f = this.camFwd(), x = this.me.pos.x + f.x * 6.5, z = this.me.pos.z + f.z * 6.5, r = Math.atan2(this.me.pos.x - x, this.me.pos.z - z);
    this.addObj({ id: this.newId(), k: 'tv', x, z, r }); return this.findK('tv');
  }
  setSource(raw, fromNet) {
    let s = null;
    if (raw && raw.k === 'yt' && /^[A-Za-z0-9_-]{11}$/.test(raw.id || '')) s = { k: 'yt', id: raw.id, st: num(raw.st, 0, 864000) | 0 };
    else if (raw && raw.k === 'file') { const p = parseMedia(raw.u); if (p && p.k === 'file') s = p; }
    if (!s) return;
    this.ensureTV(); this.src = s;
    this.media = s.k === 'yt' ? new YTMedia(this, s.id, s.st) : new FileMedia(this, s.u);
    this.$('#lgBar').hidden = false; this.root.classList.add('bar'); this.setPP();
    if (!fromNet) { this.send({ t: 'src', s }); this.media.play(); this.suppress = performance.now() + 1200; this.syncT = 0.5; }
  }
  stopMedia() { if (this.media) { this.media.destroy(); this.media = null; } if (this.web) this.web.close(); if (this.cloud) this.cloud.stop(); this.src = null; this.clearScreen(); this.$('#lgBar').hidden = true; this.root.classList.remove('bar'); }
  stopAll(tell) { const had = this.media || this.shareOut || this.shareIn || (this.web && this.web.on) || (this.cloud && this.cloud.on); this.stopMedia(); if (this.shareOut) this.stopShare(true); if (this.shareIn) this.endRemote(); if (tell && had) this.send({ t: 'stop' }); }
  showVideo(v) { this.vEl = v; this.attachTex(); this.fitScreen(v.videoWidth, v.videoHeight); }
  attachTex() {
    const tv = this.findK('tv'); if (!tv || !this.vEl) return;
    if (!this.vTex || this.vTex.image !== this.vEl) { if (this.vTex) this.vTex.dispose(); this.vTex = new THREE.VideoTexture(this.vEl); this.vTex.colorSpace = THREE.SRGBColorSpace; }
    this.scrFx.content(tv.ex.scr, this.vTex, this.vEl.videoWidth, this.vEl.videoHeight);
  }
  fitScreen(w, h) { const tv = this.findK('tv'); if (tv) this.scrFx.fit(tv.ex.scr, w, h); }
  overlay(el) { this.ov.innerHTML = ''; this.ov.appendChild(el); this.ovOn = true; const tv = this.findK('tv'); if (tv) this.scrFx.blackOut(tv.ex.scr); }
  clearScreen() {
    this.ov.innerHTML = ''; this.ov.style.display = 'none'; this.ovOn = false; this.vEl = null; if (this.vTex) { this.vTex.dispose(); this.vTex = null; }
    const tv = this.findK('tv'); if (tv) this.scrFx.idle(tv.ex.scr, this.tex.idle);
  }
  setPP() { const m = this.media; this.$('#lgPP').innerHTML = icon(m && !m.paused ? 'pause' : 'play'); }
  vState() { const m = this.media; return m ? { p: m.paused ? 0 : 1, tm: r2(m.time) } : null; }
  mediaCtl(act, val) {
    const m = this.media; if (!m) return;
    if (act === 'toggle') act = m.paused ? 'play' : 'pause';
    if (act === 'play') m.play(); else if (act === 'pause') m.pause(); else if (act === 'seek') { val = clamp(val, 0, m.dur || 1e6); m.seek(val); this.seekHold = 1.2; }
    this.suppress = performance.now() + 900;
    const st = { p: act === 'play' ? 1 : act === 'pause' ? 0 : m.paused ? 0 : 1, tm: r2(act === 'seek' ? val : m.time) };
    if (!m.own) this.send({ t: this.role === 'guest' ? 'vc' : 'vs', ...st }); setTimeout(() => this.setPP(), 120);
  }
  mediaEvent(kind) { if (!kind || performance.now() < this.suppress) return; this.mediaCtl(kind === 'play' ? 'play' : 'pause'); }
  onVS(d) {
    const m = this.media; if (!m || m.own) return;
    const p = !!d.p, tm = num(d.tm, 0, 864000), exp = tm + (p ? this.rtt / 2 : 0);
    this.suppress = performance.now() + 900;
    if (p && m.paused) m.play(); if (!p && !m.paused) m.pause();
    if (this.seekHold <= 0 && Math.abs(m.time - exp) > (this.role === 'host' ? 0.35 : 0.6)) { m.seek(exp); this.seekHold = 1.5; }
    setTimeout(() => this.setPP(), 120);
  }
  async startShare() {
    if (!this.on) { this.toast('أول خل شريكك يدخل مساحتك، بعدين شارك'); return; }
    let st; try { st = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: { ideal: 30, max: 30 }, width: { max: 1920 }, height: { max: 1080 } }, audio: true }); } catch (e) { this.toast('ما تمت المشاركة'); return; }
    const vt = st.getVideoTracks()[0]; if (vt) { try { vt.contentHint = 'motion'; } catch (e) {} vt.addEventListener('ended', () => { if (this.shareOut && this.shareOut.st === st) this.stopShare(); }); }
    this.stopMedia(); if (this.shareIn) this.endRemote();
    this.shareOut = { st }; this.send({ t: 'share', on: 1 }); this.ensureTV(); this.showShare(st, true); this.callShare();
    this.toast(st.getAudioTracks().length ? 'شريكك يشوف شاشتك ويسمع صوتها' : 'شريكك يشوف شاشتك (بدون صوت التبويب)');
  }
  callShare() {
    const so = this.shareOut; if (!so || !this.on) return;
    if (so.call) { try { so.call.close(); } catch (e) {} }
    so.call = this.peer.call(this.conn.peer, so.st, { metadata: { k: 'screen' }, sdpTransform: opusHQ });
    setTimeout(() => { if (!so.call) return; if (so.film) this.film.tune(so.call.peerConnection); else tuneSenders(so.call.peerConnection); }, 1500);
  }
  stopShare(quiet) {
    const so = this.shareOut; if (!so) return; this.shareOut = null;
    so.st.getTracks().forEach((t) => t.stop()); if (so.call) { try { so.call.close(); } catch (e) {} }
    if (!quiet) this.send({ t: 'share', on: 0 }); this.clearScreen();
  }
  showShare(s, local) {
    const v = document.createElement('video'); v.playsInline = true; v.autoplay = true; v.muted = true; v.srcObject = s;
    v.play().then(() => { if (!local) { v.muted = false; v.play().catch(() => { v.muted = true; v.play(); }); } }).catch(() => {});
    v.addEventListener('loadedmetadata', () => this.fitScreen(v.videoWidth, v.videoHeight)); v.addEventListener('resize', () => this.fitScreen(v.videoWidth, v.videoHeight));
    if (!local) { this.shareIn = { v }; if (this.film.far) this.film.far.vol(this.film.far.vv); }
    this.showVideo(v);
  }
  endRemote() { if (!this.shareIn) return; try { this.shareIn.v.srcObject = null; } catch (e) {} this.shareIn = null; this.clearScreen(); this.film.farEnd(); }

  /* ================= السينما ================= */
  /* ================= المكان: ليل، الفيلا، بحر، مشوار ================= */
  placePanel() {
    this.panel('place', icon('map') + '<span>وين نكون؟</span>', `<div class="lgPlG" id="lgPlG">${PLACES.map((p) => `<button data-p="${p.k}" class="lgPl-${p.k}"><b aria-hidden="true">${p.ic}</b><span>${p.nm}</span><small>${p.d}</small></button>`).join('')}</div><div id="lgVtW" hidden><div class="lgLab">وقت المكان</div><div class="lgSt" id="lgVt">${SKY_K.map((k) => `<button data-t="${k}">${SKY[k][0]} ${SKY[k][1]}</button>`).join('')}</div><div class="lgSt" id="lgSk"><button data-a="c-" aria-label="المدينة السابقة">▶</button><button data-a="c">📍</button><button data-a="c+" aria-label="المدينة التالية">◀</button></div><button class="lgBtn" id="lgSkG">🔭 نتأمّل السماء ونعرف أسماء النجوم</button></div><button class="lgBtn" id="lgPlS"></button><p class="lgNote">${this.on ? 'المكان يتغيّر عندكم الاثنين' : 'لما يدخل شريكك يكون معك بنفس المكان'}</p><div class="lgLab">🚶 نتمشى بعوالم اللعبة</div><div class="lgWkG" id="lgWkG">${WALKS.map((w) => `<button data-w="${w.k}"${this.on ? '' : ' disabled'}><b aria-hidden="true">${w.ic}</b><span>${w.nm}</span><small>${w.d}</small></button>`).join('')}</div><p class="lgNote">${this.on ? 'تختار العالم ويوصل شريكك طلب. المكالمة تبقى شغّالة طول المشوار، وصوته يجي من مكان شخصيته.' : 'يشتغل لما يدخل شريكك مساحتك'}</p>`);
    const paint = this._plPaint = () => {
      if (this._panel !== 'place') return;
      this.$('#lgPlG').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.p === this.venueK));
      this.$('#lgVtW').hidden = !this.venue.isReal(this.venueK); this.$('#lgVt').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.t === this.venue.tm)); this.$('#lgSk [data-a="c"]').textContent = '📍 سماء ' + this.sky.nm;
      this.$('#lgPlS').textContent = this.venue.amb.on ? '🔊 أصوات المكان: شغّالة' : '🔇 أصوات المكان: طافية';
    };
    paint();
    this.$('#lgPlG').onclick = (e) => { const b = e.target.closest('button[data-p]'); if (!b) return; this.venue.wake(); this.setPlace(b.dataset.p); paint(); };
    this.$('#lgVt').onclick = (e) => { const b = e.target.closest('button[data-t]'); if (b) this.setTime(b.dataset.t); };
    this.$('#lgSk').onclick = (e) => { const b = e.target.closest('button'); if (b && b.dataset.a !== 'c') this.sky.next(b.dataset.a === 'c+' ? 1 : -1); }; this.$('#lgSkG').onclick = () => this.sky.toggle();
    this.$('#lgWkG').onclick = (e) => { const b = e.target.closest('button[data-w]'); if (b && !b.disabled) this.walkAsk(b.dataset.w); };
    this.$('#lgPlS').onclick = () => { const on = !this.venue.amb.on; this.S.amb = on; this.persist(); this.venue.setSound(on); paint(); };
  }
  /* التبديل: الشاشة تتلاشى، يتغير المكان وهي مغطاة، وترجع — والثاني يتبدّل معك */
  setPlace(k, fromNet, quiet) {
    if (!PLACE_K.includes(k) || (k === this.venueK && !this._plT)) return;
    if (fromNet) { const n = performance.now(); if (n - (this._plNet || 0) < 700) return; this._plNet = n; }
    this.venueK = k; if (this.role !== 'guest') { this.S.place = k; this.persist(); }
    if (!fromNet) this.send({ t: 'pl', k });
    const f = this.$('#lgFade'), tok = (this._plTok = (this._plTok || 0) + 1); clearTimeout(this._plT); this._plT = 0; f.classList.remove('on');
    const go = () => { if (tok !== this._plTok || !this.alive) return; f.classList.add('on'); this._plT = setTimeout(() => { if (tok !== this._plTok || !this.alive) return; this._plT = 0; this.applyPlace(k); requestAnimationFrame(() => requestAnimationFrame(() => f.classList.remove('on'))); }, 380); };
    const real = this.venue.isReal(k); if (real) this.villaGo(k, tok, go, fromNet, quiet); else go();
    if (real) { if (this._plPaint) this._plPaint(); return; }
    if (!quiet) { const p = placeOf(k), who = fromNet && this.other ? this.other.name + ' أخذكم ' + PL_TO[k] : (this.on ? 'صرتوا ' : 'صرت ') + PL_AT[k]; this.toast(p.ic + ' ' + who, 2600); }
    if (this._plPaint) this._plPaint();
  }
  /* الفيلا تنزل وأنتم بمكانكم (أول مرة بس)، وبعدها الانتقال */
  async villaGo(k, tok, go, fromNet, quiet) {
    const V = this.venue, ready = V.vs[k] && V.vs[k].ready, P = placeOf(k), nm = { home: 'الفيلا تجهز… ', car: 'السيارة تجهز… ' }[k] || 'الشاطئ يجهز… '; let last = 0, t0 = performance.now();
    if (!ready) this.toast(P.ic + ' ' + nm, 4000);
    const ok = await V.prepare(k, (p) => { const n = Math.floor(p * 10), t = performance.now(); if (tok === this._plTok && n > last && p < 1 && t - t0 > 900) { last = n; t0 = t; this.toast(P.ic + ' ' + nm + AR(n * 10) + '٪', 4000); } });
    if (tok !== this._plTok || !this.alive) return;
    if (!ok) { this.venueK = V.k; if (this.role !== 'guest') { this.S.place = V.k; this.persist(); } this.toast('النت ضعيف، ما قدرت أفتح المكان. جرّب بعد شوي', 4200); this.placeUI(); if (this._plPaint) this._plPaint(); return; }
    go(); const who = fromNet && this.other ? this.other.name + ' أخذكم ' + PL_TO[k] : (this.on ? 'حيّاكم ' : 'حيّاك ') + PL_AT[k]; if (!quiet || !ready) this.toast(P.ic + ' ' + who, 2600);
  }
  /* وقت الفيلا: نهار، غروب، ليل، أو حسب ساعتكم. والاثنين نفس الوقت */
  setTime(v, fromNet, quiet, keep) {
    if (!SKY[v]) return; const V = this.venue; V.tm = v; if (!fromNet) V.off = null; if (this.role !== 'guest' && !fromNet) { this.S.vt = v; this.persist(); } if (!fromNet) this.send({ t: 'pt', k: v, ps: { c: V.loc } }); if (this._plPaint) this._plPaint();
    if (this.venueK !== V.k || !V.real) return; const f = this.$('#lgFade'), tok = (this._vtTok = (this._vtTok || 0) + 1); f.classList.add('on');
    setTimeout(async () => { let ok = true; if (!keep && tok === this._vtTok) V.off = null; if (tok === this._vtTok && V.villa) { try { await V.tune(V.villa); } catch (e) { ok = false; } } if (tok !== this._vtTok || !this.alive) return; V._lp0 = false; f.classList.remove('on'); const q = SKY[v]; if (!ok) this.toast('النت ضعيف، ما قدرت أغيّر الوقت', 3000); else if (!quiet) this.toast(q[0] + ' ' + (fromNet && this.other ? this.other.name + ' اختار ' : '') + q[1] + (this.sky.H ? ' · ' + this.sky.line() : ''), 3200); }, 380);
  }
  applyPlace(k) {
    const m = this.me, was = this.venue.k, V = this.venue, villa = was !== k && (V.isReal(was) || V.isReal(k));
    /* المكان الواقعي له أثاثه: نقوم من أي قطعة، ونوقف بمكان الدخول والبحر قدامنا */
    if (villa) { if (this.cinT) this.setCinema(false, true); if (this.place) this.cancelPlace(); this.select(null); this.tray(false); if (this.myBed) this.setBed(false); m.lie = 0; m.lieK = 0; m.sit = null; m.floor = false; this.sitTr = null; this.walk = null; this.touchQ = null; }
    if (k === 'car' && this.cinT) this.setCinema(false, true);
    if (k === 'car') { if (this.place) this.cancelPlace(); this.select(null); this.tray(false); }
    this.venue.set(k);
    this.swapObjs(V.real ? k : null);
    if (villa) { const g = this.role === 'guest' ? 1 : 0; if (V.real) { const q = V.siteOf().spots.start; m.pos.set(q.x + (g ? 0.9 : 0), 0, q.z); m.yaw = q.yaw; this.orbit.yaw = 0.12; this.orbit.pitch = 0.2; this.orbit.dist = 4.6; } else { m.pos.set(g ? 0.8 : -0.8, 0, 3); this.orbit.dist = 7.5; } this._camInit = false; if (this.botOn) { const o = this.other; o.sit = null; o.floor = false; o.lie = 0; o.lieK = 0; this.talk.goal = null; this.talk.tw = null; o.pos.set(m.pos.x + 0.95, 0, m.pos.z + 0.1); o.yaw = m.yaw; } if (this.vr && this.vr.on) this.vr.center(); }
    if (k === 'car') { this.walk = null; this.sitTr = null; if (this.myHug) this.setHug(false); m.floor = false; m.sit = null; this.sitNow(CAR_ID, this.role === 'guest' ? 1 : 0, true); this.orbit.yaw = 0.42; this.orbit.pitch = 0.34; this.orbit.dist = 6.2; }
    else { if (m.sit && m.sit[0] === CAR_ID) { m.sit = null; this.sitTr = null; } if (was === 'car') { m.pos.x += this.role === 'guest' ? 0.5 : -0.5; this.orbit.dist = 7.5; } this.venue.clampPos(m.pos); }
    this.placeUI();
  }
  placeUI() { const car = !this.venue.walk; for (const id of ['#lgAdd', '#lgSit', '#lgCin']) this.$(id).classList.toggle('dim', car); this.$('#lgPlc').classList.toggle('on', this.venueK !== 'night'); }
  setCinema(on, fromNet) {
    if (on && !this.venue.furn) { if (!fromNet) this.toast('السينما بالأماكن الثانية — بالسيارة الفيديو يكمل صوت بس مثل الراديو 📻', 3600); return; }
    this.cinT = on ? 1 : 0; this.$('#lgCin').classList.toggle('on', on); this.$('#lgCin').querySelector('span').textContent = on ? 'اطلع' : 'سينما';
    this.select(null); this.cancelPlace(); this.tray(false);
    if (on) {
      const tv = this.ensureTV(); let best = null, bd = 1e9;
      for (const r of this.objs.values()) if (r.o.k === 'sofa') { const ux = tv.o.x - r.o.x, uz = tv.o.z - r.o.z, l = Math.hypot(ux, uz) || 1, d = l + 8 * (1 - (Math.sin(r.o.r) * ux + Math.cos(r.o.r) * uz) / l); if (d < bd) { bd = d; best = r; } }
      if (!best && !fromNet) { const c = Math.cos(tv.o.r), s = Math.sin(tv.o.r), x = tv.o.x + s * 6, z = tv.o.z + c * 6; this.addObj({ id: this.newId(), k: 'sofa', x, z, r: wrapA(tv.o.r + Math.PI) }); best = this.findK('sofa'); }
      if (best) { const i = this.role === 'guest' ? 1 : 0; const oth = this.other && this.other.sit; const ms = this.me.sit, idx = oth && oth[0] === best.o.id && oth[1] === i ? 1 - i : i; if (!(ms && ms[0] === best.o.id)) { this.stand(true); this.sitNow(best.o.id, idx); } }
    } else if (this.me.sit) this.stand();
    if (!fromNet) this.send({ t: 'cin', on: on ? 1 : 0 });
  }

  /* ================= كل فريم ================= */
  loop = (now) => {
    if (!this.alive) return; this.raf = requestAnimationFrame(this.loop); const Y = this.steady; if (Y.skip(now)) return;
    const raw = (now - this.last) / 1000, dt = Math.max(0, Math.min(0.1, raw)); this.last = now; this.t += dt;
    Y.frame(now, raw); this.tick(dt); if (this.wd && this.wd.on) this.wd.render(dt); else if (this.vr && this.vr.on) this.vr.render(dt); else if (!this.cloud.pg.on) { this.R.render(this.scene, this.cam); this.post(); }
  };
  /* الرسم رجع بعد ما الجوال سحب ذاكرته: نعيد الصور اللي نرسمها مرة وحدة (انعكاس السيارة، إضاءة غرفة اللبس، الظلال) */
  redraw() { this.venue.relit(); this.wd.relit(); }
  /* يد التحكم + «راسي بالجوال» */
  input(dt) {
    const pad = this.padS = this.pad.read(), vr = this.vr && this.vr.on, zero = () => { pad.mx = pad.my = pad.lx = pad.ly = pad.zoom = 0; pad.hit = {}; };
    /* الواجهة مفتوحة (lounge-pad.js): اليد لها، والغرفة ما تتحرك */
    const ui = this.padR.tick(pad, dt); if (!pad) return this.gyroIn(dt);
    if (vr) this.vr.padIn(pad, dt);
    else if (ui) zero();
    /* داخل صفحة المتصفح السحابي: السهم والتمرير لها */
    else if (this.cloud.pad(pad, dt)) zero();
    else if (this.web.inPage) { if (pad.hit[1]) this.web.focusRoom(); zero(); }
    else {
      if (this.sky.on) { if (pad.lx || pad.ly) this.sky.look(-pad.lx * 1.6 * dt, -pad.ly * 1.2 * dt); }
      else if (!this.cinT) { this.orbit.yaw -= pad.lx * 2.4 * dt; this.orbit.pitch = clamp(this.orbit.pitch + pad.ly * 1.3 * dt, 0.08, 1.25); }
      if (pad.zoom) this.orbit.dist = clamp(this.orbit.dist * (1 + pad.zoom * dt * 1.4), 2.5, 16);
      this.padR.room(pad, dt);
    }
    this.gyroIn(dt);
  }
  gyroIn(dt) {
    if (this.gyro.on) { const d = this.gyro.take(dt); if (this.sky.on) { if (this.sky.w > 0.9 && !(this.sky.lr && this.sky.lr.tr)) this.sky.look(d.y, d.p); } else if (!this.cinT) { this.orbit.yaw += d.y; this.orbit.pitch = clamp(this.orbit.pitch - d.p * 0.8, 0.08, 1.25); } }
  }
  tick(dt) {
    this.input(dt); this.myLook(dt); this.moveMe(dt); this.me.yaw = wrapA(this.me.yaw);
    const o = this.other;
    if (o && o.buf) {
      /* الشخص الثاني من مخزن التنعيم (متأخر ١٢٠ ملي ثانية) + تنعيم بسيط فوقه — ما يرجف ولا ينط */
      const sm = o.buf.sample(performance.now(), this._smp);
      if (sm) {
        if (!o._init) { o._init = true; o.pos.set(sm.x, 0, sm.z); o.yaw = sm.y; }
        const k = ease(22, dt); o.pos.x += (sm.x - o.pos.x) * k; o.pos.z += (sm.z - o.pos.z) * k; o.yaw = wrapA(o.yaw + wrapA(sm.y - o.yaw) * ease(18, dt));
        o.spd += (Math.min(5, Number.isFinite(sm.v) ? sm.v : Math.hypot(sm.vx, sm.vz)) - o.spd) * ease(8, dt);
        if (sm.ha == null) o.look = null; else { o.look = o.look || {}; o.look.y = sm.ha; o.look.p = sm.hp || 0; }
      }
      o.sit = o.netS && this.seatOk(o.netS[0]) ? o.netS : null; o.floor = !o.sit && !!o.netF;
      /* شريكك بالسرير: وضعيته من رسالته (أي جنب وكم نزل)، ونمشّيها بنعومة */
      if (o.netB) o.lie = o.netB; o.lieK += ((o.netK || 0) - o.lieK) * ease(10, dt); { const ko = o._ko || (o._ko = { x: 0, z: 0, r: 0 }); ko.r += ((o.netR || 0) - ko.r) * ease(10, dt); } if (!o.netB && o.lieK < 0.01) { o.lie = 0; o.lieK = 0; }
    }
    if (this.talk) this.talk.update(dt);
    trackV(this.me, dt); if (o) trackV(o, dt);
    if (this.touchQ) { const q = this.touchQ, n = performance.now(); if (!o || n - q.at > 9000 || (this.walk && this.walk.sit)) this.touchQ = null; else if (!this.walk && Math.hypot(o.pos.x - this.me.pos.x, o.pos.z - this.me.pos.z) < 0.7) {
      /* خطوة أخيرة صغيرة لو وقف أبعد من اللازم (اليد تحتاج توصل للشعر فوق) */
      const m = this.me, dd = Math.hypot(o.pos.x - m.pos.x, o.pos.z - m.pos.z), r0 = q.z === 'hair' || q.z === 'cheek' ? 0.42 : 0.48;
      if (!q.step && dd > r0 + 0.035 && !m.sit && !m.floor && !o.sit && !o.floor) { q.step = 1; const k = (dd - r0) / dd; this.walk = { x: m.pos.x + (o.pos.x - m.pos.x) * k, z: m.pos.z + (o.pos.z - m.pos.z) * k }; }
      else { this.touchQ = null; this.me.yaw = Math.atan2(o.pos.x - this.me.pos.x, o.pos.z - this.me.pos.z); this.doTouch(q.z, q.g); } } }
    tickTouch(this.me, dt); if (o) tickTouch(o, dt);
    /* على نفس الكنبة: يقرّب لها شوي وهو يلمسها (ويرجع مكانه بعدين) */
    { const m = this.me, T = m.touch; if (m.sit && o && o.sit && o.sit[0] === m.sit[0] && m.sit[0] !== SUN_ID && !this.sitTr) { const st = this.seatOf(m.sit[0], m.sit[1]), so = this.seatOf(o.sit[0], o.sit[1]); if (st && so) { this._scoot = (this._scoot || 0) + (((T ? T.w : 0) > 0.05 ? 1 : 0) - (this._scoot || 0)) * ease(T && T.w > 0.05 ? 5 : 3, dt); const dx = so.x - st.x, dz = so.z - st.z, dl = Math.hypot(dx, dz) || 1, k = 0.3 * this._scoot; m.pos.x = st.x + (dx / dl) * k; m.pos.z = st.z + (dz / dl) * k; } } else this._scoot = 0; }
    const [cm, co] = this.presence(dt);
    const nowE = performance.now(); this.me.expr = this.expr.fresh() ? this.expr.v : null; if (o) o.expr = o.netE && nowE - o.netEAt < 700 ? o.netE : null;
    this.me.animate(dt, cm); if (o) o.animate(dt, co);
    this.me.contact(dt, cm); if (o) o.contact(dt, co);
    for (const av of [this.me, o]) if (av && av.gest && av.gest.k === 'heart' && !av.gest.fx && av.gest.t > 0.75) { av.gest.fx = true; av.h.chest.getWorldPosition(_hp); _hp.x += Math.sin(av.yaw) * 0.3; _hp.z += Math.cos(av.yaw) * 0.3; _hp.y += 0.2; this.hearts.burst(_hp); }
    this.blanketTick(dt, o);
    this.hearts.update(dt); this.sitUI(); if (this.web.on && (this._wuT = (this._wuT || 0) - dt) <= 0) { this._wuT = 0.25; this.web.ui(); }
    { const tagOn = this.cin < 0.5; for (const av of [this.me, o]) if (av) { av.tag.visible = tagOn && !(av.lieK > 0.3); if (!tagOn) av.spk.material.opacity = Math.min(av.spk.material.opacity, 0.35); } }
    if (this.mark && this.mark.visible) { const t = (this.mark.userData.t += dt); this.mark.scale.setScalar(1 + t * 2.5); this.mark.material.opacity = Math.max(0, 1 - t * 1.6); if (t > 0.7 || !this.walk) this.mark.visible = false; }
    /* السينما: نطفي الأنوار شوي شوي، والشاشة تكبر */
    this.cin += (this.cinT - this.cin) * ease(2.6, dt); const ci = this.cin, dim = 1 - 0.88 * ci;
    const fu = this.venue.lightK;
    this.cloud.update(dt); this.film.tick(dt);
    const tv = this.findK('tv'), playing = !!(this.vEl || this.ovOn || this.cloud.live);
    for (const r of this.objs.values()) {
      const ex = r.ex;
      if (r.o.k === 'orb') { const y = 1.9 + Math.sin(this.t * 1.1 + r.seed) * 0.12; ex.orb.position.y = y; if (r.light) { r.light.position.set(r.o.x, y, r.o.z); r.light.intensity = 60 * dim * fu; } }
      else if (r.o.k === 'lamp' && r.light) { r.light.position.set(r.o.x, 1.5, r.o.z); r.light.intensity = 38 * dim * fu; ex.bulb.material.color.setScalar(0.35 + 0.65 * dim); }
      else if (r.o.k === 'table' && ex.steam) for (const s of ex.steam) { const u = s.userData; u.ph = (u.ph + dt * 0.45) % 1; s.position.set(u.x + Math.sin(u.ph * 6 + u.x * 9) * 0.02, 0.56 + u.ph * 0.32, u.z); s.material.opacity = Math.sin(u.ph * Math.PI) * 0.28; s.scale.setScalar(0.08 + u.ph * 0.12); }
      else if (r.o.k === 'tv') { const sc = 1 + this.venue.grow * ci; r.g.scale.setScalar(sc); this.scrFx.update(dt, ex.scr, this.vEl, this.ovOn); if (ex.bias) { ex.bias.material.color.copy(this.scrFx.col); ex.bias.material.opacity = (playing ? 0.18 + 0.3 * this.scrFx.lum : 0.16) * (0.6 + 0.4 * ci); } }
    }
    if (tv && this.venue.furn) { const c = Math.cos(tv.o.r), s = Math.sin(tv.o.r), sc = 1 + this.venue.grow * ci; this.scrLight.position.set(tv.o.x + s * 2.2 * sc, TV_Y * (1 + 0.1 * ci), tv.o.z + c * 2.2 * sc); /* ما نرفعه مع الشاشة: كان يلصق بالسقف ويبيّضه */ this.scrLight.color.copy(this.scrFx.col); this.scrLight.intensity = (playing ? 5 - 3.4 * ci + (20 - 7 * ci) * this.scrFx.lum : 4) * (0.5 + 0.5 * ci) * sc; } else this.scrLight.intensity = 0;
    this.motes.rotation.y += dt * 0.012;
    /* الكاميرا */
    const cam = this.cam, m = this.me, tg = this.tgt; tg.x += (m.pos.x - tg.x) * ease(6, dt); tg.y += ((m.sit && m.sit[0] === SUN_ID ? 0.62 : m.sit ? 0.95 : m.floor ? 0.72 : 1.15) - tg.y) * ease(6, dt); tg.z += (m.pos.z - tg.z) * ease(6, dt);
    const O = this.orbit, cp = Math.cos(O.pitch), want = new V3(tg.x + Math.sin(O.yaw) * cp * O.dist, tg.y + Math.sin(O.pitch) * O.dist, tg.z + Math.cos(O.yaw) * cp * O.dist), look = tg.clone();
    if (ci > 0.002 && tv) {
      const sc = 1 + this.venue.grow * ci, C = new V3(tv.o.x, TV_Y * sc, tv.o.z), ux = Math.sin(tv.o.r), uz = Math.cos(tv.o.r);
      const vf = THREE.MathUtils.degToRad(cam.fov) / 2, hf = Math.atan(Math.tan(vf) * cam.aspect);
      let d = Math.max((TV_W * sc * 0.56) / Math.tan(hf), (TV_H * sc * 0.62) / Math.tan(vf));
      if (m.sit) { const s = this.objs.get(m.sit[0]); if (s) d = Math.max(d, Math.hypot(s.o.x - tv.o.x, s.o.z - tv.o.z) + 2.4); }
      d = Math.min(d, 40);
      const cpos = new V3(C.x + ux * d, 2.3 + (C.y - 2.3) * 0.3, C.z + uz * d);
      want.lerp(cpos, ci); look.lerp(C, ci);
    }
    this.venue.camFit(tg, want);
    if (!this._camInit) { this._camInit = true; cam.position.copy(want); } else cam.position.lerp(want, ease(8, dt));
    cam.lookAt(look); cam.updateMatrixWorld(); this.sky.pose(dt, cam); if (this.vr && this.vr.on) this.vr.pose(dt); this.holo.update(dt, this.oFace ? this.other : null, cam); this.venue.update(dt, cam, ci); this.sky.update(dt, cam);
    /* الشبكة: مواعيد الإرسال بالوقت الحقيقي (ساعة الجهاز)، مو بوقت اللعبة المحدود بـ٠٫١ث للفريم */
    const wall = performance.now() / 1000, wdt = Math.max(0, Math.min(1, wall - (this._wall || wall))); this._wall = wall;
    if (this.on) {
      /* ١٥ مرة بالثانية: مكاني واتجاهي ونظرة راسي + وقتي (عشان التنعيم عند الثاني) */
      if ((this.sendT -= wdt) <= 0) { this.sendT = 1 / 15; const lk = m.look; this.send({ t: 'p', x: r2(m.pos.x), z: r2(m.pos.z), y: r2(wrapA(m.yaw)), v: r2(m.spd), s: m.sit || 0, f: m.floor ? 1 : 0, lb: m.lie || 0, lk: m.lie ? r2(m.lieK) : 0, kr: m.lie && m._ko ? r2(m._ko.r) : 0, ha: lk ? r2(lk.y) : null, hp: lk ? r2(lk.p) : null, hf: this.folOn ? 1 : 0, q: Math.round(performance.now()), ...(this.expr.fresh() ? { e: packExpr(this.expr.v) } : {}) }); }
      if ((this.pingT -= wdt) <= 0) { this.pingT = 3; this.send({ t: 'pi', a: performance.now() }); }
      if (this.role === 'host' && this.media && !this.media.own && (this.syncT -= wdt) <= 0) { this.syncT = 2; const st = this.vState(); if (st) this.send({ t: 'vs', ...st }); }
    }
    this.seekHold = Math.max(0, this.seekHold - wdt);
    /* مستوى الصوت (مؤشر الكلام) */
    this.lipTick(wdt);
    this.laughTick(wdt);
    if (this.ac && this.pan && this.spatial && o) this.place3D(o);
    if (this.media && !this.seeking) { const md = this.media, du = md.dur; this.$('#lgSeek').value = du ? Math.round((md.time / du) * 1000) : 0; const tl = fmt(md.time) + ' / ' + fmt(du); if (tl !== this._tl) { this._tl = tl; this.$('#lgTime').textContent = tl; } if (md.paused !== this._pp) { this._pp = md.paused; this.setPP(); } }
  }
  /* الشفايف من الصوت: تفتح بالكلام بس (مو بالهوا والموج والفلم)، وبشكل كل حرف */
  lipTick(dt) {
    const m = this.me, o = this.other, a = this.myLips, b = this.hisLips, film = this.media && !this.media.paused && this.micK !== 'call';
    if (a) { a.mute = m.muted || !this.mic || (this.botOn && this.talk && this.talk.say > 0); a.min = film ? 0.5 : 0; m.vis = a.update(dt); m.level = a.level; }
    if (o && !this.botOn) { if (b) { b.mute = !!o.muted; o.vis = b.update(dt); o.level = b.level; } else { o.vis = null; o.level = 0; } }
  }
  /* ضحكتي: أذن الضحكة على مايكي (قبل مغيّر الصوت، بس الحساب بالجهاز)، ونرسل لشريكك يضحك/ما يضحك + تذكير كل ثانية ونص */
  laughTick(dt) {
    const m = this.me, o = this.other, ok = this.S.laughAuto !== 0 && this.ear && this.mic && !m.muted;
    const w = ok ? this.ear.tick() : 0; m.laughIn = w;
    const on = this._lfOn ? w > 0.3 : w > 0.5; this._lfK = (this._lfK || 0) - dt;
    if (on !== !!this._lfOn || (on && this._lfK <= 0)) { this._lfOn = on; this._lfK = 1.5; this.send({ t: 'lf', v: on ? 1 : 0 }); }
    /* لو ضاعت رسالة «وقف»: ضحكته تخلص لحالها بعد ٤ ثواني بدون تذكير */
    if (o && o.laughIn && performance.now() - (this._lfIn || 0) > 4000) o.laughIn = 0;
  }
  levelOf(an) { if (!an) return 0; const b = this._buf || (this._buf = new Float32Array(512)); an.getFloatTimeDomainData(b); let s = 0; for (let i = 0; i < b.length; i++) s += b[i] * b[i]; return Math.sqrt(s / b.length); }
  place3D(o) {
    const L = this.ac.listener, h = this.me.pos, f = this.cam.getWorldDirection(new V3()), t = this.ac.currentTime;
    const set = (prm, v, fb) => { if (prm) prm.setTargetAtTime(v, t, 0.05); else if (fb) fb(); };
    set(L.positionX, h.x); set(L.positionY, 1.6); set(L.positionZ, h.z, () => L.setPosition(h.x, 1.6, h.z));
    set(L.forwardX, f.x); set(L.forwardY, f.y); set(L.forwardZ, f.z); set(L.upX, 0); set(L.upY, 1); set(L.upZ, 0, () => L.setOrientation(f.x, f.y, f.z, 0, 1, 0));
    const p = this.pan; set(p.positionX, o.pos.x); set(p.positionY, 1.6); set(p.positionZ, o.pos.z, () => p.setPosition(o.pos.x, 1.6, o.pos.z));
  }
  post() {
    const w = this._w, h = this._h, cam = this.cam, v = new V3();
    const proj = (p) => { v.copy(p).applyMatrix4(cam.matrixWorldInverse); if (v.z > -0.15) return null; v.copy(p).project(cam); return [((v.x + 1) / 2) * w, ((1 - v.y) / 2) * h]; };
    const tv = this.findK('tv');
    if (this.ovOn && tv && this.venue.furn) {
      const cs = this.scrFx.corners(tv.ex.scr, cam.position, this._cq || (this._cq = [])), q = [];
      for (const c of cs) { const p = proj(c); if (!p) { q.length = 0; break; } q.push(p); }
      const css = q.length === 4 ? quadCSS(960, 540, q) : null;
      if (this.web.full) { /* ملء الشاشة: CSS يتكفل */ } else if (css) { this.ov.style.transform = css; this.ov.style.display = 'block'; } else this.ov.style.display = 'none';
    } else if (this.ov.style.display !== 'none') this.ov.style.display = 'none';
    const sel = this.$('#lgSel');
    if (this.sel && !sel.hidden) { const r = this.objs.get(this.sel); const p = r && proj(new V3(r.o.x, r.o.k === 'tv' ? 3.3 : r.o.k === 'rug' ? 0.3 : 1.4, r.o.z)); if (p) { sel.style.left = clamp(p[0], 120, w - 120) + 'px'; sel.style.top = clamp(p[1] - 10, 140, h - 20) + 'px'; sel.style.visibility = 'visible'; } else sel.style.visibility = 'hidden'; }
  }

  /* ================= الدعوة ================= */
  async inviteSheet() {
    if (this.role !== 'host' || !this.room) return;
    if (this.invP) await this.invP; if (!this.alive || this.role !== 'host') return;
    const url = this.link(), days = INV_DAYS.includes(this.S.invD) ? this.S.invD : 7, dn = { 1: 'يوم', 7: 'أسبوع', 30: 'شهر' };
    this.panel('invite', icon('link') + '<span>ادعُ شريكك</span>', `<p>أرسل له هذا الرابط، يفتحه من جواله أو كمبيوتره ويدخل عندك. صوّر الرمز إذا كان جنبك.</p>
      <div class="lgQR" id="lgQR"></div><div class="lgLink" id="lgLinkT"></div>
      <div class="lgRow"><button class="lgBtn pri" id="lgCopy">${icon('link')} انسخ الرابط</button>${navigator.share ? '<button class="lgBtn" id="lgShare">أرسل</button>' : ''}</div>
      <div class="lgLab">الرابط يشتغل لمدة</div><div class="lgSt" id="lgInvD">${INV_DAYS.map((d) => `<button data-d="${d}" class="${d === days ? 'on' : ''}">${dn[d]}</button>`).join('')}</div>
      <p class="lgNote">الرابط موقّع من جهازك وينتهي بعد المدة اللي تختارها. اللي يفتحه يدق الباب، وأنت تسمح أو ترفض. «رابط جديد» يلغي كل الروابط القديمة.</p>
      <div class="lgRow"><button class="lgBtn gh" id="lgNew" ${this.on ? 'hidden' : ''}>رابط جديد</button><button class="lgBtn gh" id="lgDone">تم</button></div>`);
    this.$('#lgLinkT').textContent = url;
    loadScript('lib/qrcode.js', () => window.qrcode).then(() => { try { const qr = window.qrcode(0, 'M'); qr.addData(url); qr.make(); const el = this.$('#lgQR'); if (el) el.innerHTML = qr.createSvgTag({ cellSize: 5, margin: 2, scalable: true }); } catch (e) {} }).catch(() => {});
    this.$('#lgCopy').onclick = async () => { try { await navigator.clipboard.writeText(url); this.toast('انسخ الرابط — أرسله لشريكك'); } catch (e) { const r = document.createRange(); r.selectNodeContents(this.$('#lgLinkT')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); this.toast('حدّدنا الرابط — انسخه'); } };
    const sh = this.$('#lgShare'); if (sh) sh.onclick = () => navigator.share({ title: 'مساحتنا', url }).catch(() => {});
    this.$('#lgNew').onclick = () => { try { this.peer && this.peer.destroy(); } catch (e) {} this.peer = null; this._invShown = false; this.closePanel(); this.host(true); };
    this.$('#lgDone').onclick = () => this.closePanel();
    this.$('#lgInvD').onclick = async (e) => { const b = e.target.closest('button'); if (!b) return; this.S.invD = +b.dataset.d; this.persist(); this.invP = this.invNew(); await this.invP; this.inviteSheet(); };
  }

  /* ================= 🚶 نتمشى بعوالم اللعبة =================
     نفس الاتصال ونفس المكالمة (والصوت المتغيّر بحمايته)، بس المساحة تختفي واللعبة تشتغل تحتها.
     اللي اختار العالم هو «صاحب العالم» باللعب الجماعي، ورسائل اللعب تمشي داخل اتصال المساحة (gw) */
  walkAsk(k) {
    if (!WALK_K.includes(k) || this.walking) return;
    if (!this.on) { this.toast('أول خل شريكك يدخل مساحتك، بعدين تتمشون'); return; }
    if (!(window.__G && window.__G.walkTo && window.__G.net)) { this.toast('هالشي يشتغل من داخل اللعبة بس'); return; }
    if (this._wkOut && performance.now() - (this._wkAt || 0) < 4000) return;
    this._wkOut = k; this._wkAt = performance.now(); this.send({ t: 'wk', w: k }); this.closePanel();
    const w = walkOf(k); this.toast('⏳ أرسلنا لـ' + (this.other ? this.other.name : 'شريكك') + ' — ' + w.ic + ' ' + w.nm, 4000);
  }
  walkInvite(k) {
    const w = walkOf(k); this._ask = 'walk'; this._askW = k;
    this.$('#lgAskT').textContent = (this.other ? this.other.name : 'شريكك') + ' يبيكم تتمشون في «' + w.ic + ' ' + w.nm + '»';
    this.$('#lgAskY').innerHTML = icon('run') + '<span>يلا</span>'; this.$('#lgAsk').hidden = false;
  }
  async walkStart(role, k) {
    if (this.vr && this.vr.on) this.vr.stop();
    const G = window.__G; if (!G || !G.walkTo || !G.net || this.walking || !this.on) return;
    const w = walkOf(k); this.walking = { role, k };
    this.cancelPlace(); this.closePanel(); this.askOff(); this.tray(false); this.emoTray(false);
    /* اللي ما له داعي وانتوا برا المساحة: فيديو الشاشة يوقف عندكم الاثنين، والكاميرا تنطفي (ما أحد يشوفها باللعبة) */
    if (this.media && !this.media.paused) this.mediaCtl('pause');
    if (this.face.on) this.faceOff(); if (this.expr.on) this.exprOff(false);
    cancelAnimationFrame(this.raf); this.root.style.display = 'none'; window.__loungeOn = false; this.padR.drop(); this.keys = {}; this.steady.sleep(true);
    if (this.pan) { this.pan.refDistance = 3; this.pan.rolloffFactor = 0.5; this.pan.maxDistance = 30; }
    const N = G.net; N.leave(true);
    const br = (this._br = { open: true, peer: 'lounge', send: (m) => { if (this.walking && br.open) this.send({ t: 'gw', d: m }); }, close: () => { if (!br.open) return; br.open = false; if (this.walking && this._br === br) this.walkBack(true); } });
    N.role = role; N.code = ''; N.conn = br;
    this.walkBar(true); this._wkRaf = requestAnimationFrame(this.walkLoop);
    const ok = await G.walkTo(role === 'host' ? k : null);
    if (!this.walking || this._br !== br) return;
    const ac = G.sfx && G.sfx.ctx; try { if (ac && ac.state !== 'running') ac.resume(); } catch (e) {} if (this._gameAc === ac) this._gameAc = null;
    if (role !== 'host') { if (ok) N.c.say('🏠 الزر اللي على اليمين (أو قائمة الاستراحة) يرجعكم للمساحة'); return; }
    if (!ok) { this.toast('ما قدرنا نفتح «' + w.nm + '» — جرّبوا عالم ثاني'); this.walkBack(true); return; }
    const nm = this.other ? this.other.name : 'شريكك';
    N.send({ t: 'welcome', world: G.worldId, name: this.name }); N.spawnOther(nm); N.c.enemies.pl2 = N.stub; N.stub.active = true; N.ui('connected');
    N.c.say('👥 ' + nm + ' معك — تمشّوا براحتكم، وصوته يجي من مكانه'); N.c.say('🏠 الزر اللي على اليمين (أو قائمة الاستراحة) يرجعكم للمساحة');
  }
  walkLoop = () => {
    if (!this.alive || !this.walking) return; this._wkRaf = requestAnimationFrame(this.walkLoop);
    const G = window.__G, N = G && G.net, o = N && N.other, cam = G && G.camera, now = performance.now();
    if (this.ac && this.pan && this.spatial && o && cam) {
      const t = this.ac.currentTime, L = this.ac.listener, f = cam.getWorldDirection(this._wkF || (this._wkF = new V3())), c = cam.position, q = o.h.root.position;
      const set = (prm, v, fb) => { if (prm) prm.setTargetAtTime(v, t, 0.05); else if (fb) fb(); };
      set(L.positionX, c.x); set(L.positionY, c.y); set(L.positionZ, c.z, () => L.setPosition(c.x, c.y, c.z));
      set(L.forwardX, f.x); set(L.forwardY, f.y); set(L.forwardZ, f.z); set(L.upX, 0); set(L.upY, 1); set(L.upZ, 0, () => L.setOrientation(f.x, f.y, f.z, 0, 1, 0));
      const p = this.pan; set(p.positionX, q.x); set(p.positionY, q.y + 1.6); set(p.positionZ, q.z, () => p.setPosition(q.x, q.y + 1.6, q.z));
    }
    if (now - (this._wkLv || 0) > 80) { this._wkLv = now; const d = this._wbD; if (d) d.classList.toggle('on', !!(this.rAn && this.levelOf(this.rAn) > 0.035 && !(this.other && this.other.muted))); }
  };
  walkBar(on) {
    if (on && !this._wb) {
      const b = (this._wb = document.createElement('div')); b.className = 'lgWB'; b.setAttribute('role', 'toolbar'); b.setAttribute('aria-label', 'مشوار مع شريكك');
      b.innerHTML = `<span class="lgWBn"><i class="lgWBd"></i><b></b></span><button class="lgWBm"></button><button class="lgWBh" aria-label="رجوع للمساحة" title="رجوع للمساحة">${icon('home')}</button>`;
      document.body.appendChild(b); this._wbD = b.querySelector('.lgWBd'); this._wbM = b.querySelector('.lgWBm');
      this._wbM.onclick = () => this.toggleMic(); b.querySelector('.lgWBh').onclick = () => this.walkBack(true);
      for (const x of b.querySelectorAll('button')) x.addEventListener('keydown', (e) => e.stopPropagation());
    }
    /* زر بقائمة الاستراحة كمان (عشان الريموت ويد التحكم)، يختفي لما ترجعون */
    let pb = document.getElementById('pLgBack');
    if (on && !pb) { const side = document.querySelector('#pause .pzSide'), hub = document.getElementById('pHub'); if (side) { pb = document.createElement('button'); pb.id = 'pLgBack'; pb.type = 'button'; pb.textContent = '🏠 رجوع للمساحة'; pb.onclick = () => { const r = document.getElementById('pResume'); if (r) r.click(); this.walkBack(true); }; side.insertBefore(pb, hub ? hub.nextSibling : null); } }
    else if (!on && pb) pb.remove();
    if (!this._wb) return;
    this._wb.querySelector('.lgWBn b').textContent = this.other ? this.other.name : 'شريكك'; this._wb.classList.toggle('on', !!on); this.micUI();
  }
  walkBack(send) {
    if (!this.walking) return; this.walking = null; cancelAnimationFrame(this._wkRaf);
    if (send) this.send({ t: 'wkE' });
    const br = this._br; this._br = null; if (br) br.open = false;
    const G = window.__G, N = G && G.net;
    if (N && br && N.conn === br) { N.leave(true); N.ui('closed'); }
    /* اللعبة توقف تحت المساحة مرة ثانية، وصوتها يسكت */
    const ac = G && G.sfx && G.sfx.ctx; try { if (ac && ac.state === 'running') { ac.suspend(); this._gameAc = ac; } } catch (e) {}
    if (this.pan) { this.pan.refDistance = 2; this.pan.rolloffFactor = 0.8; this.pan.maxDistance = 40; }
    this.walkBar(false); window.__loungeOn = true; this.padR.add(); this.root.style.display = ''; this.steady.sleep(false);
    if (this.alive) { this.last = performance.now(); cancelAnimationFrame(this.raf); this.raf = requestAnimationFrame(this.loop); this.toast('🏠 رجعتوا للمساحة', 2600); }
  }
  /* ================= الخروج ================= */
  close() {
    if (!this.alive) return;
    if (this.vr && this.vr.on) this.vr.stop();
    if (this.walking) this.walkBack(false); this.padR.drop(); if (this._wb) { this._wb.remove(); this._wb = null; this._wbM = null; }
    if (this.talk) this.talk.stop(true);
    this.send({ t: 'bye' }); this.snd.dispose(); this.alive = false; cancelAnimationFrame(this.raf); clearTimeout(this._rt); clearTimeout(this._svT);
    if (this.role === 'host') { this.S.objs = [...this.objsG.values()].map((r) => r.o); this.persist(); }
    const st = (s) => s && s.getTracks().forEach((t) => t.stop());
    st(this.mic); try { this._rawT && this._rawT.stop(); } catch (e) {} this._rawT = null; if (this.shareOut) st(this.shareOut.st); this.face.stop(); this.expr.stop(); this.gyro.stop(); this.holo.hideNow(); clearTimeout(this._plT); this.sky.dispose(); this.venue.dispose();
    for (const c of [this.faceCall, this.faceIn]) { try { c && c.close(); } catch (e) {} }
    for (const c of [this.vcall, this.shareCall, this.shareOut && this.shareOut.call]) { try { c && c.close(); } catch (e) {} }
    setTimeout(() => { try { this.conn && this.conn.close(); } catch (e) {} try { this.peer && this.peer.destroy(); } catch (e) {} }, 150);
    if (this.media) this.media.destroy(); this.film.dispose(); this.web.dispose(); this.cloud.dispose(); this.wd.dispose(); if (this.vfx) this.vfx.dispose(); if (this._vxA) { try { this._vxA.pause(); } catch (e) {} }
    for (const k of ['myLips', 'hisLips']) if (this[k]) { this[k].stop(); this[k] = null; } try { this.ac && this.ac.close(); } catch (e) {}
    removeEventListener('keydown', this.onKey, true); removeEventListener('keyup', this.onKey, true); removeEventListener('blur', this.onBlur);
    this.steady.dispose(); try { this.R.dispose(); this.R.forceContextLoss(); } catch (e) {}
    this.root.remove(); window.__loungeOn = false; INST = null; if (window.__LG === this) window.__LG = null; if (this.vgo && this.vgo.on) { const sh = this.vgo; this.vgo = null; sh.go('hub'); }
    try { if (this._gameAc) this._gameAc.resume(); } catch (e) {}
    if (/[?&]lounge/.test(location.search)) { const u = new URL(location.href); u.searchParams.delete('lounge'); u.searchParams.delete('ps'); history.replaceState(null, '', u.pathname + (u.search || '') + u.hash); }
  }
}
