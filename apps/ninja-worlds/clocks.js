// 🕰️ عالم «مدينة الساعات» (w19).
// القصة: مدينة أبراج ساعات وتروس نحاس طايرة فوق بحر غيم ذهبي وقت الغروب. شظية علقت داخل «الساعة الكبيرة»
// فصار وقت المدينة يلف ويرجع (العقارب تمشي ثم ترجع، والجسور تطيح وترجع). البطل يتعلّم «ارجع الوقت» ⏪:
// يضغط مطوّل ويرجع آخر ٤ ثواني من حركته — والعالم (البندولات، التروس، المنصّات) يرجع معه.
// والأشياء الزرقا «آثار الماضي»: درج وأحجار كانت موجودة زمان، تصير حقيقية لثواني لما ترجّع الوقت.
// ٣ مناطق: «سوق التروس» ← «جسر البندول» ← «قمة البرج»، والنهاية: ترجّع الشظية لقلب الساعة فيمشي الوقت لقدّام.
// ٦٠ شظية (٢٠ بكل منطقة). بدون قتال ولا قتل.
// 🎵 لوحة الصوت: تكتكة ساعة خفيفة + ريح دافية + صندوق موسيقى (بدون طبول) · أجراس ناعمة من الأبراج ·
//    الرجوع: صفير ناعم نازل + تكات سريعة خفيفة · الصدى: نغمتين زجاج · النهاية: جرس + أربيجو + «win».
import * as THREE from 'three';
import { mat, glowTex } from './fx.js';
import { mergeGeometries } from '../saeq-albatal/lib/utils/BufferGeometryUtils.js';
import { makeRewind, ECHO_WARN } from './rewind.js';
const V = THREE.Vector3;
const own = (m) => { m.userData.own = true; return m; };
let seed = 1919;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const TAU = Math.PI * 2;

/* ---------- خامات مرسومة (مرة وحدة) ---------- */
let FACE = null, GEAR = null, NTEX = null; const STRIPE = {};
function faceTex() {
  if (FACE) return FACE;
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), C = S / 2;
  g.fillStyle = '#6e4a22'; g.fillRect(0, 0, S, S);
  const rg = g.createRadialGradient(C, C * 0.86, 30, C, C, C); rg.addColorStop(0, '#fffaf0'); rg.addColorStop(0.7, '#f7e6c2'); rg.addColorStop(1, '#dcb57a');
  g.beginPath(); g.arc(C, C, C - 4, 0, 7); g.fillStyle = rg; g.fill();
  g.lineWidth = 16; g.strokeStyle = '#c08f35'; g.beginPath(); g.arc(C, C, C - 12, 0, 7); g.stroke();
  g.lineWidth = 3; g.strokeStyle = '#6b4a22'; g.beginPath(); g.arc(C, C, C - 30, 0, 7); g.stroke(); g.beginPath(); g.arc(C, C, C * 0.5, 0, 7); g.stroke();
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * TAU, big = i % 5 === 0, r0 = C - 38, r1 = big ? C - 92 : C - 54;
    g.lineWidth = big ? 13 : 4; g.strokeStyle = big ? '#3b2a17' : '#7c5a32'; g.lineCap = 'round';
    g.beginPath(); g.moveTo(C + Math.sin(a) * r0, C - Math.cos(a) * r0); g.lineTo(C + Math.sin(a) * r1, C - Math.cos(a) * r1); g.stroke();
  }
  for (let i = 0; i < 8; i++) { g.save(); g.translate(C, C); g.rotate((i / 8) * TAU); g.beginPath(); g.ellipse(0, -C * 0.27, 15, 50, 0, 0, 7); g.fillStyle = 'rgba(192,143,53,.32)'; g.fill(); g.restore(); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, r = C * 0.43; g.beginPath(); g.arc(C + Math.sin(a) * r, C - Math.cos(a) * r, 7, 0, 7); g.fillStyle = '#c08f35'; g.fill(); }
  g.beginPath(); g.arc(C, C, 20, 0, 7); g.fillStyle = '#3b2a17'; g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return (FACE = t);
}
function stripeTex(col) {
  if (STRIPE[col]) return STRIPE[col];
  const c = document.createElement('canvas'); c.width = 128; c.height = 32; const g = c.getContext('2d');
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#fff4dc' : col; g.fillRect(i * 16, 0, 16, 32); }
  g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, 26, 128, 6);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (STRIPE[col] = t);
}
/* شباك مضيء بإطار وصليب (يتوهّج دافي وقت الغروب) */
let WINT = null;
function winTex() {
  if (WINT) return WINT;
  const c = document.createElement('canvas'); c.width = 64; c.height = 96; const g = c.getContext('2d');
  g.fillStyle = '#3a2412'; g.fillRect(0, 0, 64, 96);
  const gr = g.createLinearGradient(0, 8, 0, 90); gr.addColorStop(0, '#ffe7a8'); gr.addColorStop(1, '#ff9f45');
  g.fillStyle = gr; g.beginPath(); g.moveTo(8, 90); g.lineTo(8, 30); g.arc(32, 30, 24, Math.PI, 0); g.lineTo(56, 90); g.closePath(); g.fill();
  g.fillStyle = '#3a2412'; g.fillRect(30, 6, 4, 86); g.fillRect(8, 50, 48, 4);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (WINT = t);
}
/* ترس: أسنان + ٥ فتحات + فتحة النص (وجهه على محور z) */
function gearGeo() {
  if (GEAR) return GEAR;
  const T = 14, r0 = 0.84, r1 = 1.0, sh = new THREE.Shape();
  for (let i = 0; i < T; i++) {
    const a0 = (i / T) * TAU;
    [[r0, 0], [r0, 0.2], [r1, 0.33], [r1, 0.62], [r0, 0.76]].forEach(([r, k], j) => { const a = a0 + (k / T) * TAU, x = Math.cos(a) * r, y = Math.sin(a) * r; if (i === 0 && j === 0) sh.moveTo(x, y); else sh.lineTo(x, y); });
  }
  sh.closePath();
  const hc = new THREE.Path(); hc.absarc(0, 0, 0.15, 0, TAU, true); sh.holes.push(hc);
  for (let i = 0; i < 5; i++) { const a0 = (i / 5) * TAU + 0.22, a1 = a0 + TAU / 5 - 0.44, h = new THREE.Path(); h.absarc(0, 0, 0.66, a0, a1, false); h.absarc(0, 0, 0.32, a1, a0, true); h.closePath(); sh.holes.push(h); }
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.24, bevelEnabled: false, curveSegments: 5 }); g.translate(0, 0, -0.12); g.computeVertexNormals();
  return (GEAR = g);
}
function noiseTex() {
  if (NTEX) return NTEX;
  const S = 256, d = new Uint8Array(S * S * 4); let k = 7; const rr = () => { k = (k * 16807) % 2147483647; return k / 2147483647; };
  const oct = [[8, 0.5], [16, 0.28], [32, 0.15], [64, 0.07]].map(([n, a]) => ({ n, a, g: Float32Array.from({ length: n * n }, rr) })), sm = (t) => t * t * (3 - 2 * t);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let v = 0; for (const o of oct) { const fx = (x / S) * o.n, fy = (y / S) * o.n, xi = Math.floor(fx), yi = Math.floor(fy), u = sm(fx - xi), w = sm(fy - yi), G = (a, b) => o.g[(b % o.n) * o.n + (a % o.n)]; v += o.a * (G(xi, yi) * (1 - u) * (1 - w) + G(xi + 1, yi) * u * (1 - w) + G(xi, yi + 1) * (1 - u) * w + G(xi + 1, yi + 1) * u * w); }
    const i = (y * S + x) * 4; d[i] = d[i + 1] = d[i + 2] = Math.round(v * 255); d[i + 3] = 255;
  }
  NTEX = new THREE.DataTexture(d, S, S); NTEX.wrapS = NTEX.wrapT = THREE.RepeatWrapping; NTEX.magFilter = THREE.LinearFilter; NTEX.minFilter = THREE.LinearMipmapLinearFilter; NTEX.generateMipmaps = true; NTEX.needsUpdate = true;
  return NTEX;
}
/* بحر غيم ذهبي (ضجيج من خامة = رخيص على الجوال) */
function seaMat(sunDir, fogC) {
  return own(new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, sunD: { value: sunDir.clone() }, fogC: { value: new THREE.Color(fogC) }, camP: { value: new V() }, nt: { value: noiseTex() }, warm: { value: 0 },
      cA: { value: new THREE.Color(0xffe2b8) }, cB: { value: new THREE.Color(0x8a5d78) }, cC: { value: new THREE.Color(0xffa44a) } },
    vertexShader: 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: 'uniform float t,warm;uniform vec3 sunD,fogC,camP,cA,cB,cC;uniform sampler2D nt;varying vec3 vW;' +
      'void main(){vec2 p=vW.xz*.0045+vec2(t*.0015,t*.0006);vec2 sd=normalize(sunD.xz+1e-4);' +
      'float n=texture2D(nt,p).r*.62+texture2D(nt,p*2.6+vec2(.37,t*.002)).r*.38;float nl=texture2D(nt,p+sd*.012).r*.62+texture2D(nt,(p+sd*.012)*2.6+vec2(.37,t*.002)).r*.38;' +
      'float c=smoothstep(.34,.68,n);float lit=clamp((n-nl)*9.+.5,0.,1.);' +
      'vec3 toP=normalize(vec3(vW.x-camP.x,0.,vW.z-camP.z));float sf=pow(max(dot(normalize(vec3(sd.x,0.,sd.y)),toP),0.),4.);' +
      'vec3 col=mix(cB,cA,c*(.5+.5*lit));col=mix(col,cC,sf*c*(.6+warm*.3));col+=cC*(.1+warm*.08)*lit*c;' +
      'float d=length(vW.xz-camP.xz);col=mix(col,fogC*(1.+sf*.25),clamp(1.-exp(-d*.0017),0.,1.));gl_FragColor=vec4(col,1.);' +
      '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
    fog: false,
  }));
}
/* «آثار الماضي»: زجاج أزرق شفاف بحواف مضيئة — خافت وهو «ماضي»، ويصير شبه صلب لما ينفتح الصدى */
function ghostMat() {
  return own(new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, on: { value: 0 }, warn: { value: 0 } },
    vertexShader: 'varying vec2 vUv;varying vec3 vN,vW;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: 'uniform float t,on,warn;varying vec2 vUv;varying vec3 vN,vW;' +
      'void main(){vec2 e=abs(vUv*2.-1.);float ed=smoothstep(.78,.97,max(e.x,e.y));float sc=.5+.5*sin(vW.y*10.+vW.x*1.7-t*4.);' +
      'vec3 Vd=normalize(cameraPosition-vW);float fr=pow(1.-abs(dot(normalize(vN),Vd)),2.);float bl=mix(1.,.3+.7*step(.5,fract(t*5.)),warn);' +
      'float a=mix(.12+ed*.6+fr*.22+sc*.06,.45+ed*.45+fr*.25,on)*bl;vec3 c=mix(vec3(.3,.8,1.),vec3(.85,.98,1.),clamp(ed+on*.35,0.,1.))*(1.+on*.55);' +
      'gl_FragColor=vec4(c,clamp(a,0.,1.));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
  }));
}
/* توهّج: نسخ جماعية تواجه الكاميرا (رسمة وحدة لكل الأنوار والشظايا) */
function glowMat() {
  const m = own(new THREE.MeshBasicMaterial({ map: glowTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', 'float cS=length(instanceMatrix[0].xyz);vec4 mvPosition=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);mvPosition.xy+=position.xy*cS;gl_Position=projectionMatrix*mvPosition;'); };
  m.customProgramCacheKey = () => 'cloudBB';
  return m;
}
/* صندوق خامته تتكرر بالمتر (مثل منصّات العُدّة) */
function tbox(w, h, d, t = 2) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, (uv.getX(i) * dims[f][0]) / t, (uv.getY(i) * dims[f][1]) / t); }
  return g;
}

export function w19(K, L, S) {
  const cfg = {
    id: 'w19', name: 'مدينة الساعات', sub: 'الوقت هنا يرجع لورا ⏪', music: 'w19', killY: -40, motes: 0xffe2a8, shardTotal: 60, batch: true, batchCell: 60, clouds: 0.28,
    sky: { elev: 5, azim: 25, turb: 4.5, ray: 3.2, mie: 0.005, mieG: 0.93 }, exposure: 0.47, env: 0.38,
    fog: [0xe9a983, 0.0023], sun: [0xffb470, 2.7], hemi: [0xffd2b0, 0x4a3040, 0.95],
    spawn: { pos: new V(0, 0, -6), yaw: 0 },
  };
  const P = () => L.player, snd = () => L.snd, LITE = !!S._lite;
  const R = makeRewind(L, { killY: cfg.killY, baseSat: 1.1 }); L.rewind = R;
  const W = { restored: false, fin: 0, finT: -1, startT: 0, taught: false, fails: 0, bridgeFalls: 0, hintStones: false };
  L.w19 = W;

  /* ---------- المواد ---------- */
  const paveM = mat('marble', { color: 0xf4e4c8 }), stoneM = mat('sand', { color: 0xf7dcb2 }), plasterM = mat('plaster', { color: 0xf6dfbd }), plaster2M = mat('plaster', { color: 0xe7c49a });
  const woodM = mat('wood'), rockM = mat('rock', { flatShading: true });
  const brassM = own(new THREE.MeshStandardMaterial({ color: 0xdcaa4c, metalness: 0.85, roughness: 0.32 }));
  const bronzeM = own(new THREE.MeshStandardMaterial({ color: 0x8c5a2e, metalness: 0.7, roughness: 0.45 }));
  const verdM = own(new THREE.MeshStandardMaterial({ color: 0x5aa898, metalness: 0.3, roughness: 0.55 }));
  const winM = own(new THREE.MeshStandardMaterial({ color: 0xffffff, map: winTex(), emissive: 0xffffff, emissiveMap: winTex(), emissiveIntensity: 0.95, roughness: 0.5 }));
  const lampM = own(new THREE.MeshStandardMaterial({ color: 0xfff1c9, emissive: 0xffc46b, emissiveIntensity: 2.4 }));
  const faceM = own(new THREE.MeshStandardMaterial({ map: faceTex(), emissive: 0xffffff, emissiveMap: faceTex(), emissiveIntensity: 0.3, roughness: 0.55 }));
  const awnM = ['#c2412d', '#2f8f83', '#d99a2b'].map((c) => own(new THREE.MeshStandardMaterial({ map: stripeTex(c), roughness: 0.85, side: THREE.DoubleSide })));
  const ghM = ghostMat();

  /* ---------- أدوات ---------- */
  const add = (geo, m, x, y, z, { rx = 0, ry = 0, rz = 0, shadow = true, cam = false, far = false } = {}) => {
    const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = shadow; if (far) o.userData.far = true; L.add(o); if (cam) L.camMeshes.push(o); return o;
  };
  const offCam = () => L.camMeshes.pop();
  const box = (x, yTop, z, w, d, h, { moving = false, on = true } = {}) => { const b = K.plat({ x, y: yTop, z, w, d, h, rock: false, hidden: true }); offCam(); b.active = on; if (moving) L.dyn.push(b); return b; };
  const moveBox = (b, x, yTop, z) => {
    const dx = x - (b.min.x + b.max.x) / 2, dy = yTop - b.max.y, dz = z - (b.min.z + b.max.z) / 2;
    b.delta.set(dx, dy, dz); b.min.add(b.delta); b.max.add(b.delta); b.center.add(b.delta); if (b.mesh) b.mesh.position.add(b.delta);
  };
  const plat = (x, y, z, w, d, m = paveM, o = {}) => K.plat({ x, y, z, w, d, h: o.h || 1.4, m, tile: o.tile || 3, rock: o.rock !== false, rockDepth: o.rockDepth });
  const onBox = (b) => { const p = P(); return p && p.ground === b && p.onGround; };
  const cp = (x, y, z, yaw = 0) => K.checkpoint(x, y, z, yaw);

  /* ---------- قوائم النسخ الجماعية ---------- */
  const GEARS = [], WINS = [], GLOWS = [], FLAGS = [], FACES = [], PAST = [], SH = [];
  const gear = (x, y, z, r, { ax = 'z', w = 0, m = 0, th = 1, ph = rnd() * TAU } = {}) => {
    const q = new THREE.Quaternion(); if (ax === 'y') q.setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)); else if (ax === 'x') q.setFromEuler(new THREE.Euler(0, Math.PI / 2, 0));
    const G = { p: new V(x, y, z), q, s: new V(r, r, r * th), w, a: ph, m }; GEARS.push(G); return G;
  };
  const glow = (x, y, z, s, col = 0xffc46b) => { const g = { p: new V(x, y, z), s, c: new THREE.Color(col) }; GLOWS.push(g); return g; };
  const win = (x, y, z, ry = 0) => WINS.push([x, y, z, ry]);
  /* وجه ساعة: n = اتجاه الوجه */
  const face = (x, y, z, r, n, { loop = true, big = false } = {}) => {
    const q = new THREE.Quaternion().setFromUnitVectors(new V(0, 0, 1), n.clone().normalize());
    const m = add(new THREE.CircleGeometry(r, 32), faceM, x, y, z, { shadow: false }); m.quaternion.copy(q);
    const rim = add(new THREE.TorusGeometry(r, Math.max(0.06, r * 0.07), 6, 32), brassM, x, y, z, { shadow: false }); rim.quaternion.copy(q);
    FACES.push({ p: new V(x, y, z).addScaledVector(n, 0.03), q, r, loop, big, am: 0, ph: rnd() * 12 });
  };
  const lamp = (x, y, z, h = 3.2) => {
    add(new THREE.CylinderGeometry(0.07, 0.11, h, 6), bronzeM, x, y + h / 2, z);
    add(new THREE.BoxGeometry(0.34, 0.44, 0.34), lampM, x, y + h + 0.2, z, { shadow: false });
    add(new THREE.ConeGeometry(0.3, 0.26, 4), verdM, x, y + h + 0.55, z, { ry: Math.PI / 4, shadow: false });
    glow(x, y + h + 0.22, z, 2.2);
  };
  const roof = (x, y, z, w, d, hr = 2.6, m = verdM) => {
    const r = Math.SQRT1_2, o = add(new THREE.ConeGeometry(r, 1, 4), m, x, y + hr / 2, z, { ry: Math.PI / 4 }); o.scale.set(w * 1.08, hr, d * 1.08);
    add(new THREE.BoxGeometry(w + 0.5, 0.22, d + 0.5), bronzeM, x, y + 0.05, z);
  };
  /* بناية: جدار صلب + شبابيك مضيئة على الوجه الداخلي (side = جهة الشارع) */
  const building = (x, z, w, d, h, side, m = plasterM, flat = 0) => {
    K.wall({ x, y: h, z, w, d, h, m, tile: 3 });
    if (flat) { add(new THREE.BoxGeometry(w + 0.3, 0.2, d + 0.3), bronzeM, x, h + 0.02, z); [[0, d / 2], [0, -d / 2]].forEach(([ox, oz]) => add(new THREE.BoxGeometry(w + 0.2, 0.08, 0.08), brassM, x + ox, h + 0.62, z + oz, { shadow: false })); add(new THREE.SphereGeometry(0.75, 12, 8, 0, TAU, 0, Math.PI / 2), verdM, x - side * 1.2, h, z + d * 0.25); }
    else roof(x, h, z, w, d, 2.6, rnd() < 0.3 ? bronzeM : verdM);
    const fx = x - side * (w / 2 + 0.02);
    for (let y = 2.4; y < h - 1; y += 2.3) for (let zz = z - d / 2 + 1.2; zz < z + d / 2 - 0.8; zz += 2.1) if (rnd() < 0.82) win(fx, y, zz, Math.PI / 2);
  };
  /* برج ساعة صغير: ٤ وجوه + سقف */
  const tower = (x, z, w, h, m = stoneM) => {
    K.wall({ x, y: h, z, w, d: w, h, m, tile: 3 });
    add(new THREE.BoxGeometry(w + 0.4, 0.3, w + 0.4), bronzeM, x, h - 3.6, z);
    const fy = h - 1.9, r = w * 0.36;
    [[0, 1], [0, -1], [1, 0], [-1, 0]].forEach(([nx, nz]) => face(x + nx * (w / 2 + 0.03), fy, z + nz * (w / 2 + 0.03), r, new V(nx, 0, nz)));
    roof(x, h, z, w, w, w * 1.3);
    glow(x, h + w * 1.3 + 0.3, z, 1.6, 0xffe2a8);
  };
  const shard = (x, y, z) => SH.push([x, y, z]);
  const pastBox = (x, yTop, z, w, d, h = 0.5) => { const b = box(x, yTop, z, w, d, h, { on: false }); PAST.push({ b, x, y: yTop - h / 2, z, w, d, h }); return b; };

  /* ---------- القطع اللي تتحرك مع وقت العالم ---------- */
  const CZ = 13.7, TC = new V(0, 26, CZ + 187), TR = 9;
  const PEND = [], ROT = [], PIT = {};
  const BR = { z0: 34, n: 8, len: 1.5, loose: 2, t: null, revealed: false, wasOn: false, fixed: false, falls: 0, planks: [] };
  const LOOP = { c: new V(-14.4, 0, 58), r: 3.0, w: 0.7 };
  const LOOP2 = { c: new V(-7.9, 18.4, CZ + 176.7), rx: 1.4, ry: 3.3, w: 0.55 };
  const ELEV = { x: 0, z: CZ + 147.9, lo: 3, hi: 9.5, w: 0.9, ph: Math.PI };
  const HAND = { a: -0.6, w: 0.35, segs: [] };
  /* ترس أفقي يلف وتمشي عليه (يشيلك معه) */
  const rotGear = (x, y, z, r, w) => { const th = 0.5 / (0.24 * r), G = gear(x, y - 0.25, z, r, { ax: 'y', w, m: 0, th }); gear(x, y - 0.62, z, r * 0.45, { ax: 'y', w: -w * 2, m: 1, th: th * 1.6 }); const b = box(x, y, z, r * 1.45, r * 1.45, 0.5); ROT.push({ G, b, x, z, w }); return b; };
  const L_P = 12, A_P = 0.55, H_P = L_P * Math.cos(A_P);
  const fuse = (parts) => mergeGeometries(parts.map(([geo, x, y, z, rx = 0, rz = 0]) => geo.applyMatrix4(new THREE.Matrix4().compose(new V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, rz)), new V(1, 1, 1))).toNonIndexed()));
  /* ألواح الجسر: نسخ جماعية + «اللوح المشقوق» لحاله (يلمع بعد ما تكتشفه) */
  const plankG = new THREE.BoxGeometry(2.8, 0.26, 1.42); plankG.translate(0, -0.13, 0);
  const plankI = new THREE.InstancedMesh(plankG, woodM, BR.n); plankI.castShadow = plankI.receiveShadow = true; plankI.userData.dyn = true; plankI.userData.nobatch = true; plankI.frustumCulled = false; L.add(plankI);
  const looseM = own(woodM.clone()); looseM.color = new THREE.Color(0xa07c58); looseM.emissive = new THREE.Color(0xff5a1f); looseM.emissiveIntensity = 0;
  const looseMesh = new THREE.Mesh(plankG, looseM); looseMesh.castShadow = looseMesh.receiveShadow = true; looseMesh.userData.dyn = true; looseMesh.userData.nobatch = true; L.add(looseMesh);
  [[0.35, 0.5], [-0.5, -0.4]].forEach(([x, r]) => { const c = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, 1.0), own(new THREE.MeshBasicMaterial({ color: 0x2a160a }))); c.position.set(x, 0.012, 0); c.rotation.y = r; looseMesh.add(c); });
  /* بندول تركب عليه: يتأرجح قدّام/ورا، والكرسي يبقى مستوي (مثل المرجيحة) */
  const ridePend = (zc, ledgeY, w, ph) => {
    const py = ledgeY - 0.1 + H_P, g = new THREE.Group(); g.position.set(0, py, zc); g.userData.dyn = true; L.add(g);
    const arm = new THREE.Mesh(fuse([[new THREE.CylinderGeometry(0.07, 0.07, L_P - 0.1, 6), -1.5, -L_P / 2, 0], [new THREE.CylinderGeometry(0.07, 0.07, L_P - 0.1, 6), 1.5, -L_P / 2, 0], [new THREE.CylinderGeometry(0.17, 0.17, 3.4, 8), 0, 0, 0, 0, Math.PI / 2]]), brassM); arm.castShadow = true; g.add(arm);
    const seat = new THREE.Group(); seat.userData.dyn = true; L.add(seat);
    const sb = new THREE.Mesh(fuse([[new THREE.TorusGeometry(1.58, 0.1, 6, 28), 0, -0.02, 0, Math.PI / 2], [new THREE.SphereGeometry(1, 18, 10).scale(1.3, 1.3, 0.42), 0, -1.2, 0], [new THREE.SphereGeometry(0.16, 8, 6), -1.5, 0.05, 0], [new THREE.SphereGeometry(0.16, 8, 6), 1.5, 0.05, 0]]), brassM); sb.castShadow = true; seat.add(sb);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(1.58, 1.5, 0.42, 24), stoneM); top.position.y = -0.21; top.castShadow = top.receiveShadow = true; seat.add(top);
    const b = box(0, ledgeY - 0.1, zc, 2.7, 2.7, 0.42, { moving: true });
    [-1, 1].forEach((s) => { add(tbox(1.1, py + 9, 1.1, 2), stoneM, s * 4.2, (py - 9) / 2, zc); add(new THREE.BoxGeometry(1.4, 0.4, 1.4), brassM, s * 4.2, py + 0.4, zc); });
    add(new THREE.BoxGeometry(9.6, 0.55, 0.8), bronzeM, 0, py + 0.75, zc); gear(0, py + 0.05, zc + 0.45, 0.9, { ax: 'z', w: 0, m: 0 });
    const pd = { g, seat, b, zc, py, w, ph, A: A_P, L: L_P, ax: 'z' }; PEND.push(pd); return pd;
  };
  /* بندول يدفّك لورا (ما يضرّك): يتأرجح يمين/يسار فوق الممشى */
  const bumpPend = (zc, baseY, w, ph) => {
    const Lh = 8, py = baseY + 9, g = new THREE.Group(); g.position.set(0, py, zc); g.userData.dyn = true; L.add(g);
    const arm = new THREE.Mesh(fuse([[new THREE.CylinderGeometry(0.09, 0.09, Lh, 6), 0, -Lh / 2, 0], [new THREE.CylinderGeometry(1.0, 1.0, 0.42, 26), 0, -Lh, 0, Math.PI / 2], [new THREE.CylinderGeometry(0.18, 0.18, 1.2, 8), 0, 0, 0, Math.PI / 2]]), brassM); arm.castShadow = true; g.add(arm);
    [-1, 1].forEach((s) => add(tbox(0.9, py + 7, 0.9, 2), stoneM, s * 7.6, (py - 7) / 2, zc));
    add(new THREE.BoxGeometry(16.2, 0.6, 0.9), bronzeM, 0, py + 0.4, zc); face(0, py + 0.4, zc - 0.47, 0.42, new V(0, 0, -1));
    const pd = { g, zc, py, w, ph, A: 0.9, L: Lh, ax: 'x', cd: 0 }; PEND.push(pd); return pd;
  };

  /* ================= أ) سوق التروس (z −10 … 70) ================= */
  plat(0, 0, 0, 20, 20, paveM, { rockDepth: 9 });
  const rail = (x, z, w, d) => { K.wall({ x, y: 0.85, z, w, d, h: 0.85, m: stoneM, tile: 2 }); add(new THREE.BoxGeometry(w + 0.12, 0.12, d + 0.12), brassM, x, 0.9, z, { shadow: false }); };
  rail(-9.8, 0, 0.4, 20); rail(9.8, 0, 0.4, 20); rail(0, -9.8, 20, 0.4);
  /* نافورة الساعة */
  K.wall({ x: 0, y: 0.6, z: 3, w: 4.2, d: 4.2, h: 0.6, m: stoneM, tile: 2 });
  add(new THREE.CylinderGeometry(2.3, 2.4, 0.62, 24), stoneM, 0, 0.31, 3);
  add(new THREE.TorusGeometry(2.3, 0.1, 6, 32), brassM, 0, 0.64, 3, { rx: Math.PI / 2, shadow: false });
  add(new THREE.CircleGeometry(2.15, 24), own(new THREE.MeshStandardMaterial({ color: 0x7fd1d8, emissive: 0x2a8fa0, emissiveIntensity: 0.35, roughness: 0.1, metalness: 0.2 })), 0, 0.5, 3, { rx: -Math.PI / 2, shadow: false });
  K.wall({ x: 0, y: 3.2, z: 3, w: 0.9, d: 0.9, h: 2.6, m: brassM });
  add(new THREE.CylinderGeometry(0.42, 0.5, 2.6, 10), brassM, 0, 1.9, 3);
  add(new THREE.BoxGeometry(1.5, 1.5, 1.5), stoneM, 0, 3.9, 3);
  [[0, 1], [0, -1], [1, 0], [-1, 0]].forEach(([nx, nz]) => face(nx * 0.77, 3.9, 3 + nz * 0.77, 0.6, new V(nx, 0, nz)));
  add(new THREE.ConeGeometry(1.15, 1.1, 4), verdM, 0, 5.2, 3, { ry: Math.PI / 4 });
  gear(0, 0.72, 3, 1.4, { ax: 'y', w: 0.35, m: 1, th: 0.6 });
  [[-7.5, -7.5], [7.5, -7.5], [-7.5, 7], [7.5, 7]].forEach(([x, z]) => lamp(x, 0, z));
  /* بوابة السوق: برجين وساعة معلّقة بينهم */
  tower(-7.6, 10.2, 3.2, 14); tower(7.6, 10.2, 3.2, 14);
  add(new THREE.BoxGeometry(12.2, 0.7, 0.9), bronzeM, 0, 9.6, 10.2); add(new THREE.BoxGeometry(12.6, 0.18, 1.1), brassM, 0, 10.0, 10.2, { shadow: false });
  add(new THREE.CylinderGeometry(1.7, 1.7, 0.4, 28), brassM, 0, 8.2, 10.2, { rx: Math.PI / 2 }); face(0, 8.2, 9.98, 1.45, new V(0, 0, -1)); face(0, 8.2, 10.42, 1.45, new V(0, 0, 1));
  /* الشارع وأكشاكه */
  plat(0, 0, 22, 22, 24, stoneM, { tile: 2, rockDepth: 7 });
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
    const z = 13.5 + i * 5.6 + (s > 0 ? 1.4 : 0), x = s * 4.3, roofOnly = i === 0 && s < 0;
    K.plat({ x, y: 1.0, z, w: 1.3, d: 2.5, h: 1.0, m: woodM, rock: false, tile: 1 });
    add(new THREE.BoxGeometry(1.45, 0.1, 2.65), bronzeM, x, 1.02, z, { shadow: false });
    [-1, 1].forEach((k) => add(new THREE.CylinderGeometry(0.05, 0.05, roofOnly ? 1.5 : 2.7, 5), brassM, x - s * 0.7, roofOnly ? 1.75 : 1.35, z + k * 1.2));
    gear(x + s * 0.1, 1.32, z - 0.5, 0.3, { ax: 'x', w: 0, m: 0 }); gear(x, 1.2, z + 0.6, 0.2, { ax: 'y', w: 0, m: 1 });
    add(new THREE.BoxGeometry(0.4, 0.3, 0.4), faceM, x, 1.17, z + 0.1, { shadow: false });
    if (roofOnly) { K.plat({ x: x - 0.1, y: 2.55, z, w: 1.7, d: 2.7, h: 0.2, m: woodM, rock: false, tile: 1 }); continue; }
    const o = add(new THREE.PlaneGeometry(2.9, 1.9), awnM[(i + (s > 0 ? 1 : 0)) % 3], x - s * 0.15, 2.85, z); o.rotation.set(-0.5, s > 0 ? -Math.PI / 2 : Math.PI / 2, 0, 'YXZ');
  }
  /* بنايات السوق: يسار (سطوح تمشي عليها) ويمين */
  [[15.0, 6.4, 5.4, 1], [20.8, 8.3, 5.4, 1], [26.6, 7.2, 5.4, 1], [32.0, 10.4, 4.4, 0]].forEach(([z, h, d, flat], i) => building(-8.4, z, 4.8, d, h, -1, i % 2 ? plaster2M : plasterM, flat));
  [[15.4, 9.2], [21.0, 7.0], [26.4, 11.2], [31.8, 8.0]].forEach(([z, h], i) => building(8.4, z, 4.8, 5.2, h, 1, i % 2 ? plasterM : plaster2M, 0));
  /* درب السر (يسار): صندوقين ← سقف الكشك ← شرفة ← سطوح */
  K.plat({ x: -3.0, y: 0.6, z: 15.6, w: 0.9, d: 0.9, h: 0.6, m: woodM, rock: false, tile: 1 });
  K.plat({ x: -3.4, y: 1.5, z: 14.6, w: 0.9, d: 0.9, h: 1.5, m: woodM, rock: false, tile: 1 });
  K.plat({ x: -5.55, y: 4.3, z: 18.4, w: 1.3, d: 4, h: 0.3, m: stoneM, rock: false, tile: 1 });
  add(new THREE.BoxGeometry(0.08, 0.6, 4), brassM, -4.95, 4.6, 18.4, { shadow: false });
  shard(-5.5, 5.3, 17.6); shard(-5.5, 5.3, 19.4); shard(-8.4, 7.5, 14.4); shard(-8.4, 9.4, 20.8); shard(-8.4, 8.3, 26.6);
  /* أعلام بين البنايات + فوانيس معلّقة */
  for (let i = 0; i < 4; i++) {
    const z = 15.5 + i * 5.2, y0 = 6.9, sag = 0.6, pts = [];
    for (let k = 0; k < 11; k++) { const u = k / 10, x = -5.6 + u * 11.2, y = y0 - Math.sin(u * Math.PI) * sag; FLAGS.push([x, y, z, (i * 3 + k) % 5]); }
    for (let k = 0; k <= 8; k++) { const u = k / 8; pts.push(new THREE.Vector3(-6 + u * 12, y0 + 0.02 - Math.sin(u * Math.PI) * sag, z)); }
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.018, 3, false), bronzeM, 0, 0, 0, { shadow: false });
    /* فانوس نحاسي صغير (غطا + زجاج مضيء + قاعدة) بدل المكعّب */
    const ly = y0 - 1.25, lz = z + 2.6;
    add(new THREE.CylinderGeometry(0.012, 0.012, 1.0, 3), bronzeM, 0, ly + 0.75, lz, { shadow: false });
    add(new THREE.ConeGeometry(0.2, 0.18, 6), brassM, 0, ly + 0.27, lz, { shadow: false });
    add(new THREE.CylinderGeometry(0.13, 0.11, 0.34, 6), lampM, 0, ly + 0.02, lz, { shadow: false });
    add(new THREE.CylinderGeometry(0.15, 0.15, 0.05, 6), brassM, 0, ly - 0.17, lz, { shadow: false }); glow(0, ly, lz, 1.6);
  }
  [[-1, 8.4, 21.0], [1, 7.4, 20.8], [1, 9.2, 31.8]].forEach(([s, y, z]) => gear(s * 5.95, y, z, 1.1, { ax: 'x', w: 0.4 * s, m: 0 }));
  [[-2, 13], [2, 17.5], [-2, 22], [2, 26.5], [-1.6, 31.5]].forEach(([x, z]) => shard(x, 1.1, z));
  /* القناة والجسر اللي يطيح */
  [[34, -1], [46, 1]].forEach(([z, s]) => { add(tbox(12, 9, 1.2, 2), stoneM, 0, -4.5, z + s * 0.6); [-1, 1].forEach((k) => { add(new THREE.CylinderGeometry(0.16, 0.2, 1.6, 6), bronzeM, k * 1.55, 0.8, z + s * 0.25); add(new THREE.SphereGeometry(0.22, 8, 6), brassM, k * 1.55, 1.7, z + s * 0.25); }); });
  [-1, 1].forEach((k) => add(new THREE.CylinderGeometry(0.035, 0.035, 12.3, 4), bronzeM, k * 1.55, 1.15, 40, { rx: Math.PI / 2, shadow: false }));
  for (let i = 0; i < BR.n; i++) { const z = BR.z0 + BR.len * (i + 0.5); BR.planks.push({ b: box(0, 0, z, 2.8, BR.len, 0.3), z, fall: 0, shake: 0, rs: (rnd() - 0.5) * 2 }); }
  shard(0, 1.1, 40.5); shard(0, 1.1, 44);
  /* ساحة التروس */
  plat(0, 0, 58, 18, 24, paveM, { rockDepth: 9 });
  rail(-9.0, 50.5, 0.4, 9); rail(-9.0, 66, 0.4, 8); rail(9.0, 48.5, 0.4, 5); rail(9.0, 64, 0.4, 12);
  cp(0, 0, 49.5);
  add(new THREE.CircleGeometry(4.2, 40), faceM, 0, 0.025, 58, { rx: -Math.PI / 2, shadow: false });
  FACES.push({ p: new V(0, 0.05, 58), q: new THREE.Quaternion().setFromUnitVectors(new V(0, 0, 1), new V(0, 1, 0)), r: 4.2, loop: true, big: true, am: 0, ph: 3 });
  add(new THREE.TorusGeometry(4.2, 0.14, 6, 48), brassM, 0, 0.04, 58, { rx: Math.PI / 2, shadow: false });
  [[-1, 64.5], [1, 66.6]].forEach(([s, z]) => { const x = s * 7.4; K.wall({ x, y: 7.2, z, w: 1.4, d: 3, h: 7.2, m: stoneM }); gear(x - s * 0.95, 4.6, z, 3.4, { ax: 'x', w: s * 0.22, m: 0, th: 0.7 }); gear(x - s * 0.95, 1.7, z + 2.4 * -s, 1.5, { ax: 'x', w: -s * 0.5, m: 1, th: 0.8 }); });
  [[-6.5, 48], [6.5, 48], [-5.0, 69], [3.6, 69]].forEach(([x, z]) => lamp(x, 0, z));
  shard(-3, 1.1, 56); shard(3, 1.1, 60);
  /* درب جانبي يمين: ترسين يلفّون ← رف عليه شظايا */
  rotGear(12.5, 1.0, 54, 2.3, 0.55); rotGear(16.8, 2.0, 57.6, 2.3, -0.6);
  K.plat({ x: 20.9, y: 3.0, z: 61.6, w: 3.6, d: 3.6, h: 1.0, m: stoneM, tile: 2 });
  shard(20.4, 4.0, 61.0); shard(21.4, 4.0, 62.2);
  add(new THREE.CylinderGeometry(0.4, 0.5, 3, 8), bronzeM, 12.5, -1.1, 54); add(new THREE.CylinderGeometry(0.4, 0.5, 3, 8), bronzeM, 16.8, -0.1, 57.6);
  /* درب جانبي يسار: منصّة تدور بدايرة ← جزيرة */
  LOOP.b = box(-11.4, 0, 58, 2.6, 2.6, 0.5, { moving: true });
  LOOP.m = add(tbox(2.6, 0.5, 2.6, 1.3), stoneM, -11.4, -0.25, 58); LOOP.m.userData.dyn = true;
  { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.2, 1.6, 8), bronzeM); c.position.y = -1.0; LOOP.m.add(c); }
  add(new THREE.TorusGeometry(3.0, 0.08, 6, 48), brassM, -14.4, -0.9, 58, { rx: Math.PI / 2, shadow: false });
  plat(-22.2, 0, 58, 5, 5, stoneM, { tile: 2 }); shard(-22.2, 1.1, 58); lamp(-23.8, 0, 59.6, 2.6);
  shard(-4, 1.1, 0); shard(4, 1.1, 0); shard(0, 1.2, 7.4);

  /* ================= ب) جسر البندول (z 70 … 148) ================= */
  const P1 = ridePend(78.0, 0, 0.85, 0.4);
  plat(0, 0, 90.5, 10, 9, stoneM, { tile: 2 });
  cp(0, 0, 88);
  for (let i = 0; i < 8; i++) K.plat({ x: 0, y: 0.375 * (i + 1), z: 95.25 + i * 0.5, w: 4, d: 0.5, h: 0.375 * (i + 1) + 0.2, m: stoneM, rock: false, tile: 1 });
  plat(0, 3, 101.5, 4.4, 5, stoneM, { tile: 2 });
  lamp(-1.8, 3, 100.2, 2.6); lamp(1.8, 3, 100.2, 2.6);
  /* جزيرة جانبية صغيرة (يمين) */
  plat(10.6, 1.0, 90.5, 4.6, 5.4, stoneM, { tile: 2 }); shard(10.0, 2.1, 89.2); shard(11.2, 2.1, 91.0); shard(10.6, 2.1, 92.6);
  K.plat({ x: 6.6, y: 0.5, z: 90.6, w: 1.8, d: 1.8, h: 0.5, m: woodM, rock: false, tile: 1 });
  /* أحجار الماضي فوق الفجوة */
  [106.1, 108.9, 111.7].forEach((z, i) => { const x = i === 1 ? 0.5 : -0.3; pastBox(x, 3, z, 2.1, 2.1, 0.5); shard(x, 4.1, z); });
  [[-1.4, 2.6, 104.4, 0.4], [1.3, 2.4, 104.6, -0.3], [0.2, 2.7, 113.6, 0.2]].forEach(([x, y, z, r]) => add(new THREE.DodecahedronGeometry(0.45, 0), rockM, x, y, z, { rx: r, ry: r * 2 }));
  /* الممشى الضيّق والبندولات اللي تدفّ */
  plat(0, 3, 123, 2.8, 18, stoneM, { tile: 2, rockDepth: 4 });
  [-1, 1].forEach((s) => add(new THREE.BoxGeometry(0.14, 0.14, 18), brassM, s * 1.47, 3.02, 123, { shadow: false }));
  cp(0, 3, 115.4);
  bumpPend(119.2, 3, 1.25, 0); bumpPend(126.6, 3, 1.25, 1.9);
  shard(0, 4.1, 117); shard(0, 4.1, 122.9); shard(0, 4.1, 129.6); shard(0, 4.1, 131.2);
  const P2 = ridePend(139.95, 3, 0.9, 2.2);
  for (const pd of [P1, P2]) [-0.24, 0, 0.24].forEach((th) => shard(0, pd.py - pd.L * Math.cos(th) + 1.05, pd.zc + pd.L * Math.sin(th)));
  shard(-2.6, 1.1, 88.4); shard(2.6, 1.1, 88.4); shard(0, 2.9, 97.2); shard(0, 4.1, 102.5);

  /* ================= ج) قمة البرج (z 148 … 210) ================= */
  plat(0, 3, CZ + 140.1, 12, 11.8, paveM, { rockDepth: 8 });
  cp(0, 3, CZ + 137.2);
  [[-5.2, 135.5], [5.2, 135.5], [-5.2, 144.6], [5.2, 144.6]].forEach(([x, z]) => lamp(x, 3, CZ + z, 2.8));
  shard(-3, 4.1, CZ + 141); shard(3, 4.1, CZ + 141);
  /* المصعد: مكبس يطلع وينزل */
  ELEV.b = box(0, 3, ELEV.z, 3, 3, 0.5, { moving: true });
  ELEV.m = add(tbox(3, 0.5, 3, 1.5), stoneM, 0, 2.75, ELEV.z); ELEV.m.userData.dyn = true;
  { const rim = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.14, 3.15), brassM); rim.position.y = 0.2; ELEV.m.add(rim); const col = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 12, 10), bronzeM); col.position.y = -6.2; ELEV.m.add(col); }
  add(new THREE.CylinderGeometry(0.85, 0.95, 8, 12), bronzeM, 0, -4.2, ELEV.z);
  shard(0, 6.2, ELEV.z); shard(0, 8.2, ELEV.z);
  plat(0, 9.5, CZ + 152.9, 10, 6.2, stoneM, { tile: 2 });
  shard(-2.6, 10.6, CZ + 152.4); shard(2.6, 10.6, CZ + 152.4);
  /* ترس كبير يلف تمشي عليه */
  rotGear(0, 9.5, CZ + 159.4, 3.0, 0.5);
  add(new THREE.CylinderGeometry(0.6, 0.8, 9, 10), bronzeM, 0, 4.5, CZ + 159.4);
  shard(-1.4, 10.6, CZ + 159.4); shard(1.4, 10.6, CZ + 159.4);
  plat(0, 11, CZ + 165, 5, 4, stoneM, { tile: 2 });
  shard(0, 12.1, CZ + 165.4);
  /* درج الماضي: ١١ درجة ما تصير حقيقية إلا لما ترجّع الوقت */
  for (let i = 0; i < 11; i++) pastBox(0, 11 + 0.35 * (i + 1), CZ + 167 + 0.76 * (i + 0.5), 3, 0.76, 0.35);
  [1, 5, 9].forEach((i) => shard(0, 11 + 0.35 * (i + 1) + 1.05, CZ + 167 + 0.76 * (i + 0.5)));
  /* البرج الكبير */
  {
    const H = 64, cg = new THREE.CylinderGeometry(TR, TR + 0.6, H, 40, 1, true), uv = cg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * (TAU * TR)) / 3, (uv.getY(i) * H) / 3);
    add(cg, stoneM, TC.x, TC.y - H / 2, TC.z, { cam: true });
    [10, 17, 25.75].forEach((y) => add(new THREE.TorusGeometry(TR + 0.08, 0.22, 6, 48), brassM, TC.x, y, TC.z, { rx: Math.PI / 2, shadow: false }));
    for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU + 0.17, x = TC.x + Math.sin(a) * (TR + 0.02), z = TC.z - Math.cos(a) * (TR + 0.02); win(x, 6.2, z, Math.PI - a); win(x, 12.8, z, Math.PI - a); }
    add(new THREE.CylinderGeometry(4.25, 4.25, 1.6, 36), bronzeM, 0, 21.4, TC.z - TR + 0.6, { rx: Math.PI / 2 });
    face(0, 21.4, TC.z - TR - 0.21, 3.95, new V(0, 0, -1), { big: true });
    gear(-5.4, 23.6, TC.z - TR + 1.1, 1.3, { ax: 'z', w: 0.35, m: 0 }); gear(5.6, 19.4, TC.z - TR + 1.2, 1.0, { ax: 'z', w: -0.45, m: 0 });
    [[12.7, 12.7], [17, 8], [8, 17]].forEach(([w, d]) => box(TC.x, 21, TC.z, w, d, 60));
  }
  /* الشرفة تحت وجه الساعة */
  K.plat({ x: 0, y: 15.2, z: CZ + 176.7, w: 12, d: 2.6, h: 0.8, m: stoneM, tile: 2, rock: false });
  add(new THREE.BoxGeometry(12.2, 0.16, 0.18), brassM, 0, 15.25, CZ + 175.42, { shadow: false });
  cp(1.2, 15.2, CZ + 176.6);
  shard(-3.5, 16.3, CZ + 176.6); shard(3.5, 16.3, CZ + 176.6);
  /* منصّة تمشي على حلقة (فوق-تحت) قدّام البرج */
  LOOP2.b = box(LOOP2.c.x, 15.1, LOOP2.c.z, 2.6, 2.4, 0.5, { moving: true });
  LOOP2.m = add(tbox(2.6, 0.5, 2.4, 1.3), stoneM, LOOP2.c.x, 14.85, LOOP2.c.z); LOOP2.m.userData.dyn = true;
  { const rim = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.14, 2.55), brassM); rim.position.y = 0.2; LOOP2.m.add(rim); }
  { const tr = add(new THREE.TorusGeometry(1, 0.09, 6, 48), brassM, LOOP2.c.x, LOOP2.c.y - 0.25, LOOP2.c.z + 1.6, { shadow: false }); tr.scale.set(LOOP2.rx, LOOP2.ry, 1); add(new THREE.BoxGeometry(0.4, 0.4, 4.8), bronzeM, LOOP2.c.x, LOOP2.c.y - 0.25, LOOP2.c.z + 4.0); }
  shard(-9.3, 19.4, LOOP2.c.z); shard(-6.5, 19.4, LOOP2.c.z);
  plat(-12.3, 21.7, CZ + 178, 5.4, 12, stoneM, { tile: 2, rockDepth: 5 });
  cp(-12.3, 21.7, CZ + 175.2);
  for (let i = 0; i < 12; i++) K.plat({ x: -12.3, y: 21.7 + 0.36 * (i + 1), z: CZ + 184 + i * 0.5 + 0.25, w: 3.2, d: 0.5, h: 0.36 * (i + 1) + 0.4, m: stoneM, rock: false, tile: 1 });
  K.plat({ x: -10.85, y: 26, z: CZ + 191.5, w: 6.5, d: 3, h: 1, m: stoneM, tile: 2, rock: false });
  shard(-12.3, 22.8, CZ + 180.5); shard(-12.3, 25.0, CZ + 187.2);
  /* الحلقة فوق البرج + الحفرة + المحور */
  for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; box(TC.x + Math.sin(a) * 7.55, 26, TC.z + Math.cos(a) * 7.55, 2.3, 2.3, 5); }
  { const rg = new THREE.RingGeometry(5.9, TR + 0.3, 64, 1); rg.rotateX(-Math.PI / 2); add(rg, paveM, TC.x, 26.01, TC.z, { shadow: false }); }
  add(new THREE.CylinderGeometry(5.9, 5.9, 5, 40, 1, true), bronzeM, TC.x, 23.5, TC.z, { shadow: false });
  add(new THREE.TorusGeometry(5.92, 0.16, 6, 48), brassM, TC.x, 26.02, TC.z, { rx: Math.PI / 2, shadow: false });
  add(new THREE.TorusGeometry(TR + 0.3, 0.2, 6, 56), brassM, TC.x, 26.1, TC.z, { rx: Math.PI / 2, shadow: false });
  box(TC.x, 26, TC.z, 4.2, 4.2, 5);
  add(new THREE.CylinderGeometry(3, 3.1, 5, 32), stoneM, TC.x, 23.5, TC.z);
  add(new THREE.CylinderGeometry(3.05, 3.05, 0.12, 32), brassM, TC.x, 26.0, TC.z, { shadow: false });
  add(new THREE.CircleGeometry(2.95, 32), faceM, TC.x, 26.07, TC.z, { rx: -Math.PI / 2, shadow: false });
  PIT.b = box(TC.x, 21, TC.z, 12, 12, 1);
  add(new THREE.CircleGeometry(5.9, 32), own(new THREE.MeshStandardMaterial({ color: 0x3a2412, emissive: 0x67e8f9, emissiveIntensity: 0.12, roughness: 0.7 })), TC.x, 21.02, TC.z, { rx: -Math.PI / 2, shadow: false });
  for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU, r = 4.45; gear(TC.x + Math.sin(a) * r, 22.2 + (i % 3) * 1.1, TC.z + Math.cos(a) * r, 1.15 - (i % 2) * 0.3, { ax: i % 2 ? 'y' : 'x', w: i % 2 ? 0.9 : -0.7, m: i % 2 }); }
  /* عقرب الدقايق (تركب عليه) + عقرب الساعات القديم (ماضي) */
  HAND.g = new THREE.Group(); HAND.g.position.set(TC.x, 26.0, TC.z); HAND.g.userData.dyn = true; L.add(HAND.g);
  { const hm = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.22, 8.9), brassM); hm.position.set(0, 0.11, 4.25); hm.castShadow = true; HAND.g.add(hm);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.3, 4), brassM); tip.rotation.set(Math.PI / 2, Math.PI / 4, 0); tip.scale.set(1, 1, 0.2); tip.position.set(0, 0.11, 9.3); HAND.g.add(tip);
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.3, 20), bronzeM); tail.position.set(0, 0.15, -1.2); HAND.g.add(tail);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.5, 16), brassM); hub.position.y = 0.25; HAND.g.add(hub); }
  [3.6, 4.75, 5.9].forEach((r) => HAND.segs.push({ r, b: box(TC.x, 26.18, TC.z + r, 1.36, 1.36, 0.4, { moving: true }) }));
  [3.65, 4.8, 5.95].forEach((r) => pastBox(TC.x - r, 26.12, TC.z, 1.25, 1.6, 0.36));
  shard(TC.x + 7.5, 27.1, TC.z); shard(TC.x, 27.1, TC.z - 7.5);
  cp(-8.0, 26, CZ + 191.2);
  /* القاعدة اللي ترجع فيها الشظية + الشظية العالقة */
  add(new THREE.CylinderGeometry(0.75, 0.95, 0.7, 16), bronzeM, TC.x, 26.42, TC.z); add(new THREE.TorusGeometry(0.62, 0.09, 6, 20), brassM, TC.x, 26.8, TC.z, { rx: Math.PI / 2, shadow: false });
  const coreM = own(new THREE.MeshStandardMaterial({ color: 0x9be9ff, emissive: 0x38bdf8, emissiveIntensity: 1.6, metalness: 0.5, roughness: 0.2, flatShading: true }));
  const core = add(new THREE.OctahedronGeometry(0.42, 0), coreM, TC.x, 27.6, TC.z, { shadow: false }); core.scale.y = 1.55; core.userData.dyn = true;
  const coreGlow = glow(TC.x, 27.6, TC.z, 4.2, 0x67e8f9);
  const wave = add(new THREE.RingGeometry(0.92, 1, 64).rotateX(-Math.PI / 2), own(new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })), TC.x, 26.3, TC.z, { shadow: false });
  wave.visible = false; wave.userData.dyn = true; wave.userData.nobatch = true; wave.frustumCulled = false;
  const exit = K.portal({ x: TC.x, y: 26, z: TC.z + 7.55, rot: Math.PI, to: 'hub', label: 'البوابة بين العوالم', color: 0xffc46b, active: false });
  L.exitPortal = exit;
  const useCore = K.usable({ pos: new V(TC.x, 26, TC.z), r: 2.6, label: 'رجّع الشظية', use: () => startFinale() });

  /* ================= المنظر البعيد ================= */
  {
    const sunDir = new V().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - cfg.sky.elev), THREE.MathUtils.degToRad(cfg.sky.azim));
    const sm = seaMat(sunDir, cfg.fog[0]), sea = new THREE.Mesh(new THREE.CircleGeometry(2400, 48).rotateX(-Math.PI / 2), sm);
    sea.position.set(0, -26, 90); sea.frustumCulled = false; sea.userData.far = true; sea.userData.dyn = true; sea.userData.nobatch = true; sea.renderOrder = -1; L.add(sea); W.sea = sm;
    L.anim.push((dt, t) => { sm.uniforms.t.value = t; const c = L.cam && L.cam.target; if (c) sm.uniforms.camP.value.set(c.x, 0, c.z); });
    K.clouds({ y: -22, n: 46, color: 0xffd2a8, opacity: 0.62, spread: 460 });
    /* أبراج ساعات طايرة بعيدة */
    const FT = [];
    for (let i = 0; i < 26; i++) { const a = rnd() * TAU, r = 95 + rnd() * 260, x = Math.sin(a) * r, z = 90 + Math.cos(a) * r * 1.15; if (Math.abs(x) < 38 && z > -30 && z < 220) continue; FT.push([x, -6 + rnd() * 34, z, 3 + rnd() * 4, 14 + rnd() * 26]); }
    const n = FT.length, bodyI = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1.06, 1, 8), plasterM, n), roofI = new THREE.InstancedMesh(new THREE.ConeGeometry(1.25, 1, 8), verdM, n);
    const rockI = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 7), rockM, n), faceI = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 20), faceM, n * 2);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), qf = new THREE.Quaternion(), sv = new V(), pv = new V();
    FT.forEach(([x, y, z, r, h], i) => {
      bodyI.setMatrixAt(i, m4.compose(pv.set(x, y + h / 2, z), q.identity(), sv.set(r, h, r)));
      roofI.setMatrixAt(i, m4.compose(pv.set(x, y + h + r * 0.9, z), q.identity(), sv.set(r, r * 1.8, r)));
      rockI.setMatrixAt(i, m4.compose(pv.set(x, y - r * 1.6, z), qf.setFromEuler(new THREE.Euler(Math.PI, rnd(), 0)), sv.set(r * 1.6, r * 3.2, r * 1.6)));
      const toC = Math.atan2(0 - x, 90 - z);
      [0, 1].forEach((k) => { const yaw = toC + (k ? 0.9 : -0.9), d = r * 1.07; faceI.setMatrixAt(i * 2 + k, m4.compose(pv.set(x + Math.sin(yaw) * d, y + h - r * 0.9, z + Math.cos(yaw) * d), qf.setFromEuler(new THREE.Euler(0, yaw, 0)), sv.setScalar(r * 0.72))); });
    });
    for (const im of [bodyI, roofI, rockI, faceI]) { im.userData.far = true; im.userData.nobatch = true; im.frustumCulled = false; L.add(im); }
    /* جزر قريبة فيها بيوت (توسّع المدينة) */
    const IS = [];
    for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1, z = -10 + i * 24 + rnd() * 10, x = s * (34 + rnd() * 22); IS.push([x, -4 + rnd() * 10, z, 5 + rnd() * 4]); }
    const isl = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 0.2, 1, 7), rockM, IS.length), hb = new THREE.InstancedMesh(tbox(1, 1, 1, 0.5), plaster2M, IS.length * 3), hr = new THREE.InstancedMesh(new THREE.ConeGeometry(Math.SQRT1_2, 1, 4), verdM, IS.length * 3);
    IS.forEach(([x, y, z, r], i) => {
      isl.setMatrixAt(i, m4.compose(pv.set(x, y - r * 0.9, z), q.identity(), sv.set(r, r * 1.8, r)));
      for (let k = 0; k < 3; k++) { const ox = (k - 1) * r * 0.55, oz = (rnd() - 0.5) * r * 0.7, w = 2 + rnd() * 1.6, h = 3 + rnd() * 6; hb.setMatrixAt(i * 3 + k, m4.compose(pv.set(x + ox, y + h / 2, z + oz), q.identity(), sv.set(w, h, w))); hr.setMatrixAt(i * 3 + k, m4.compose(pv.set(x + ox, y + h + w * 0.45, z + oz), qf.setFromEuler(new THREE.Euler(0, Math.PI / 4, 0)), sv.set(w * 1.1, w * 0.9, w * 1.1))); }
    });
    for (const im of [isl, hb, hr]) { im.userData.far = true; im.userData.nobatch = true; im.castShadow = false; L.add(im); im.frustumCulled = false; }
  }

  /* ================= بناء النسخ الجماعية ================= */
  const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), qz = new THREE.Quaternion(), pv = new V(), sv = new V(), tv = new V(), ZA = new V(0, 0, 1), YA = new V(0, 1, 0), EU = new THREE.Euler();
  /* شبابيك */
  const winI = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 1.25, 0.8), winM, WINS.length);
  WINS.forEach(([x, y, z, ry], i) => winI.setMatrixAt(i, m4.compose(pv.set(x, y, z), qq.setFromAxisAngle(YA, ry - Math.PI / 2), sv.set(1, 1, 1))));
  winI.userData.nobatch = true; L.add(winI);
  /* أعلام */
  const FCOL = [0xe0523a, 0xf2c14e, 0x2f9e8f, 0xf6efe0, 0x8b5cf6].map((c) => new THREE.Color(c));
  const flagG = new THREE.BufferGeometry(); flagG.setAttribute('position', new THREE.Float32BufferAttribute([-0.27, 0, 0, 0.27, 0, 0, 0, -0.5, 0], 3)); flagG.computeVertexNormals();
  const flagMat = own(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.8 }));
  /* الأعلام تختفي بنعومة (تنقيط) لو الكاميرا قرّبت منها — ما تغطّي الشاشة */
  flagMat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vVZ;').replace('#include <project_vertex>', '#include <project_vertex>\nvVZ = -mvPosition.z;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vVZ;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (smoothstep(1.6, 4.2, vVZ) < fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453)) discard;');
  };
  flagMat.customProgramCacheKey = () => 'w19flag';
  const flagI = new THREE.InstancedMesh(flagG, flagMat, FLAGS.length);
  FLAGS.forEach(([x, y, z, c], i) => { flagI.setMatrixAt(i, m4.compose(pv.set(x, y, z), qq.identity(), sv.set(1, 1, 1))); flagI.setColorAt(i, FCOL[c]); });
  flagI.userData.nobatch = true; L.add(flagI);
  /* تروس (نحاس + برونز) — تلف مع وقت العالم */
  const gearI = [0, 1].map((k) => { const list = GEARS.filter((g) => g.m === k); const im = new THREE.InstancedMesh(gearGeo(), k ? bronzeM : brassM, Math.max(1, list.length)); im.count = list.length; im.castShadow = true; im.receiveShadow = true; im.userData.dyn = true; im.userData.nobatch = true; im.frustumCulled = false; L.add(im); return { im, list }; });
  /* عقارب الساعات */
  const handG = new THREE.BoxGeometry(1, 1, 1); handG.translate(0, 0.5, 0.5);
  const handI = new THREE.InstancedMesh(handG, own(new THREE.MeshStandardMaterial({ color: 0x2b1d10, metalness: 0.6, roughness: 0.4 })), FACES.length * 2);
  handI.userData.dyn = true; handI.userData.nobatch = true; handI.frustumCulled = false; L.add(handI);
  /* «آثار الماضي» كلها برسمة وحدة */
  let pastMesh = null;
  if (PAST.length) { const geos = PAST.map((o) => new THREE.BoxGeometry(o.w, o.h, o.d).translate(o.x, o.y, o.z)); pastMesh = new THREE.Mesh(mergeGeometries(geos), ghM); pastMesh.userData.dyn = true; pastMesh.userData.nobatch = true; pastMesh.renderOrder = 2; L.add(pastMesh); }
  /* الشظايا: نسخ جماعية + توهّج (رسمتين بس لكل الـ٦٠) */
  const shM = own(new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0xffb020, emissiveIntensity: 1.2, metalness: 0.6, roughness: 0.2, flatShading: true }));
  const SHL = [];
  SH.forEach(([x, y, z], i) => { const id = 'w19-' + (i + 1); if (L.calm || S.shards.includes(id)) return; const g = new THREE.Object3D(); g.position.set(x, y, z); const s = { id, g, pos: new V(x, y, z), taken: false, by: y, ph: rnd() * TAU, gl: glow(x, y, z, 1.5, 0xffc94d) }; L.shards.push(s); SHL.push(s); });
  const shI = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.24, 0), shM, Math.max(1, SHL.length)); shI.count = SHL.length; shI.userData.dyn = true; shI.userData.nobatch = true; shI.frustumCulled = false; L.add(shI);
  const glowI = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), glowMat(), Math.max(1, GLOWS.length)); glowI.count = GLOWS.length;
  GLOWS.forEach((g, i) => { glowI.setMatrixAt(i, m4.compose(g.p, qq.identity(), sv.setScalar(g.s))); glowI.setColorAt(i, g.c); });
  glowI.userData.dyn = true; glowI.userData.nobatch = true; glowI.frustumCulled = false; glowI.renderOrder = 4; L.add(glowI);
  W.counts = { gears: GEARS.length, wins: WINS.length, glows: GLOWS.length, faces: FACES.length, past: PAST.length, shards: SH.length };

  /* ================= منطق الوقت ================= */
  const teach = () => {
    if (W.taught) return; W.taught = true;
    L.guide && L.guide({ id: 'w19rewind', ico: '⏪', title: 'ارجع الوقت', short: '⏪ اضغط «ارجع» مطوّل (R) وترجع ٤ ثواني لورا — والأزرق يصير حقيقي!',
      lines: ['اضغط زر «ارجع» ⏪ مطوّل (أو R بالكيبورد، أو LT بيد التحكم) — ترجع على نفس طريقك آخر ٤ ثواني', 'تقدر ترجع حتى وأنت طايح! والبندولات والتروس ترجع معك', 'الأشياء الزرقا من الماضي: لما ترجّع الوقت تصير حقيقية لثواني — امشِ عليها بسرعة', 'الدايرة حول الزر = كم باقي لك. تتعبّى لحالها بعد شوي'] });
  };
  R.onTeleport = () => {
    if (BR.t != null) { BR.t = null; BR.revealed = true; BR.bridgeFalls = (BR.bridgeFalls || 0) + 1; if (BR.bridgeFalls >= 3 && !BR.fixed) { BR.fixed = true; L.say && L.say('🔧 ثبّتنا اللوح المشقوق — الجسر صار آمن، عدّي!'); } else L.say && L.say('💡 شفت اللوح المشقوق؟ هو اللي يطيّح الجسر — نط فوقه!'); }
    W.fails++; if (W.fails >= 3 && !R.echoBonus) { R.echoBonus = 3; L.say && L.say('🫶 صدى الماضي صار يطوّل أكثر — خذ راحتك'); }
  };
  let wasEcho = false, warnT = 0, visAcc = 0, pitT = 0, chimeT = 6;
  const bridgeUpdate = (wt, dt) => {
    const p = P();
    if (BR.t == null && !BR.fixed && !L.calm && !R.on && p && p.onGround && p.ground === BR.planks[BR.loose].b) { BR.t = wt + 0.22; snd() && snd().ctx && snd().noise(0.35, 300, 0.8, 0.12, 'lowpass'); L.shake && L.shake(0.12); }
    if (BR.t != null && R.on && wt < BR.t - 0.24) { BR.t = null; BR.revealed = true; }
    if (BR.t != null && !R.on && wt > BR.t + 9 && !(p && p.pos.z > BR.z0 - 0.5 && p.pos.z < BR.z0 + BR.n * BR.len + 0.5 && p.pos.y < -0.5)) { BR.t = null; BR.revealed = true; if (snd() && snd().ctx) snd().tone(660, 990, 0.3, 'sine', 0.04); }
    const on = BR.t != null && wt >= BR.t;
    if (on && !BR.wasOn && !R.on) { snd() && snd().ctx && snd().crumble(); L.shake && L.shake(0.25); if (!W.taught) teach(); }
    BR.wasOn = on;
    BR.planks.forEach((pk, i) => { const tf = BR.t == null ? Infinity : BR.t + 0.07 * Math.abs(i - BR.loose); pk.fall = wt > tf ? wt - tf : 0; pk.b.active = pk.fall <= 0; pk.shake = BR.t != null && wt > BR.t - 0.24 && wt < tf ? 1 : 0; });
  };
  const pendPos = (pd, wt) => pd.A * Math.sin(pd.w * wt + pd.ph);
  const step = (dt) => {
    const p = P(); if (!p) return;
    const dw = R.update(dt), wt = R.wt, rev = R.on;
    /* البندولات */
    for (const pd of PEND) {
      const th = pendPos(pd, wt);
      if (pd.ax === 'z') { const ty = pd.py - pd.L * Math.cos(th), tz = pd.zc + pd.L * Math.sin(th); pd.g.rotation.x = -th; moveBox(pd.b, 0, ty, tz); pd.seat.position.set(0, ty, tz); }
      else {
        pd.g.rotation.z = th; pd.cd = Math.max(0, pd.cd - dt);
        if (!rev && !L.calm && pd.cd <= 0) { const bx = pd.L * Math.sin(th), by = pd.py - pd.L * Math.cos(th), dx = p.pos.x - bx, dy = p.pos.y + 0.9 - by, dz = p.pos.z - pd.zc;
          if (dx * dx + dy * dy * 0.7 + dz * dz < 1.45 * 1.45) { pd.cd = 0.9; const vx = pd.A * pd.w * Math.cos(pd.w * wt + pd.ph), back = p.vel.z >= 0 ? -1 : 1; p.vel.set(Math.sign(vx) * 1.3, 6.2, back * 5.2); p.state = 'air'; p.onGround = false; p.ground = null; L.shake && L.shake(0.15); const s = snd(); if (s && s.ctx) { s.tone(196, 0, 0.5, 'triangle', 0.09); s.tone(392, 0, 0.35, 'sine', 0.05, 0.02); } } }
      }
    }
    /* المصعد + المنصّات اللي تمشي + عقرب الدقايق */
    { const k = 0.5 - 0.5 * Math.cos(ELEV.w * wt + ELEV.ph), y = ELEV.lo + (ELEV.hi - ELEV.lo) * k; moveBox(ELEV.b, ELEV.x, y, ELEV.z); ELEV.m.position.y = y - 0.25; }
    { const a = LOOP.w * wt, x = LOOP.c.x + Math.cos(a) * LOOP.r, z = LOOP.c.z + Math.sin(a) * LOOP.r; moveBox(LOOP.b, x, 0, z); LOOP.m.position.set(x, -0.25, z); }
    { const a = LOOP2.w * wt - Math.PI / 2, x = LOOP2.c.x + Math.cos(a) * LOOP2.rx, y = LOOP2.c.y + Math.sin(a) * LOOP2.ry; moveBox(LOOP2.b, x, y, LOOP2.c.z); LOOP2.m.position.set(x, y - 0.25, LOOP2.c.z); }
    { HAND.a += HAND.w * dw; HAND.g.rotation.y = HAND.a; for (const sg of HAND.segs) moveBox(sg.b, TC.x + Math.sin(HAND.a) * sg.r, 26.18, TC.z + Math.cos(HAND.a) * sg.r); }
    /* التروس اللي تلف تشيلك معها */
    for (const G of GEARS) G.a += G.w * dw * (W.restored ? 1.25 : 1);
    if (!rev) for (const rg of ROT) if (onBox(rg.b)) { const da = rg.w * dt * (W.restored ? 1.25 : 1), dx = p.pos.x - rg.x, dz = p.pos.z - rg.z, c = Math.cos(da), s = Math.sin(da); p.pos.x = rg.x + dx * c + dz * s; p.pos.z = rg.z - dx * s + dz * c; p.yaw += da; }
    bridgeUpdate(wt, dt);
    /* صدى الماضي */
    const echo = rev || R.echo > 0;
    if (echo !== wasEcho) { for (const o of PAST) o.b.active = echo; const s = snd(); if (s && s.ctx) { if (echo) { s.tone(1319, 0, 0.5, 'sine', 0.04); s.tone(1760, 0, 0.6, 'sine', 0.03, 0.09); } else s.tone(1200, 520, 0.35, 'sine', 0.035); } wasEcho = echo; }
    const warn = !rev && R.echo > 0 && R.echo < ECHO_WARN;
    if (warn && (warnT -= dt) <= 0) { warnT = 0.08 + 0.17 * (R.echo / ECHO_WARN); const s = snd(); if (s && s.ctx) s.tone(1900, 1850, 0.04, 'sine', 0.025); }
    ghM.uniforms.on.value += ((echo ? 1 : 0) - ghM.uniforms.on.value) * (1 - Math.pow(1 - 0.25, dt * 60)); ghM.uniforms.warn.value = warn ? 1 : 0;
    /* الحفرة داخل الساعة: لو طحت فيها ترجع (بعد فرصة ترجّع الوقت) */
    if (!rev && onBox(PIT.b)) { pitT += dt; if (pitT > 0.9 && p.g && p.g.onFall) { pitT = 0; p.g.onFall(); } } else pitT = 0;
    /* تلميحات */
    if (!W.intro && L.t > 1.6) { W.intro = true; L.say && L.say('🕰️ مدينة الساعات: الوقت هنا يلف ويرجع… فيه شظية عالقة داخل الساعة الكبيرة فوق البرج!'); }
    if (!W.hintStones && p.pos.z > 99 && p.pos.z < 104.5 && p.pos.y > 2.5) { W.hintStones = true; if (!W.taught) teach(); else L.say && L.say('🔵 الأحجار الزرقا من الماضي — اضغط «ارجع» ⏪ شوي وتصير حقيقية لثواني!'); }
    if (!W.hintStairs && p.pos.z > CZ + 163 && p.pos.y > 10.5 && p.pos.y < 13) { W.hintStairs = true; L.say && L.say('🔵 درج من الماضي… رجّع الوقت واطلع بسرعة قبل ما يختفي!'); }
    if (!W.hintTop && p.pos.y > 25.5 && Math.hypot(p.pos.x - TC.x, p.pos.z - TC.z) < 10) { W.hintTop = true; L.say && L.say('🕰️ قلب الساعة بالنص! اركب عقرب الدقايق… أو رجّع الوقت ويبين لك عقرب الساعات القديم'); }
    /* أجراس بعيدة ناعمة */
    if ((chimeT -= dt) <= 0) { chimeT = W.restored ? 9 : 12; const s = snd(); if (s && s.ctx && !rev) { const base = W.restored ? 784 : 659; s.tone(base, 0, 1.6, 'sine', 0.022); s.tone(base * 1.5, 0, 1.2, 'sine', 0.012, 0.35); } }
    finaleStep(dt);
    if ((visAcc += dt) >= 1 / 60) { visual(visAcc, wt, dw); visAcc = 0; }
  };
  L.anim.push(step);

  /* ---------- المرئيات (تقريباً مرة كل فريم) ---------- */
  const visual = (dt, wt) => {
    for (const { im, list } of gearI) { list.forEach((G, i) => { qz.setFromAxisAngle(ZA, G.a); qq.copy(G.q).multiply(qz); im.setMatrixAt(i, m4.compose(G.p, qq, G.s)); }); im.instanceMatrix.needsUpdate = true; }
    FACES.forEach((F, i) => {
      if (!W.restored && F.loop) { const lt = ((wt + F.ph) % 12 + 12) % 12; F.am = lt < 11.3 ? (lt / 11.3) * TAU * 0.75 : TAU * 0.75 * (1 - (lt - 11.3) / 0.7); }
      else F.am += dt * (TAU / 40) * (W.fin === 1 ? 12 : 1);
      const ha = F.am / 12 + F.ph * 0.4, lift = F.big ? 0.06 : 0.02;
      [[F.am, F.r * 0.86, F.r * 0.06], [ha, F.r * 0.56, F.r * 0.09]].forEach(([a, len, wd], k) => {
        qz.setFromAxisAngle(ZA, -a); qq.copy(F.q).multiply(qz); pv.copy(F.p); sv.set(wd, len, Math.max(0.02, F.r * 0.03)); m4.compose(pv, qq, sv);
        tv.set(0, 0, lift * (k + 1)).applyQuaternion(F.q); m4.elements[12] += tv.x; m4.elements[13] += tv.y; m4.elements[14] += tv.z; handI.setMatrixAt(i * 2 + k, m4);
      });
    });
    handI.instanceMatrix.needsUpdate = true;
    SHL.forEach((s, i) => { if (s.taken) { if (!s.hid) { s.hid = true; m4.compose(pv.set(0, -999, 0), qq.identity(), sv.set(0, 0, 0)); shI.setMatrixAt(i, m4); s.gl.s = 0; } return; } const y = s.by + Math.sin(L.t * 2 + s.ph) * 0.12; s.g.position.y = y; qq.setFromAxisAngle(YA, L.t * 2.4 + s.ph); shI.setMatrixAt(i, m4.compose(pv.set(s.pos.x, y, s.pos.z), qq, sv.set(1, 1.5, 1))); s.gl.p.y = y; });
    shI.instanceMatrix.needsUpdate = true;
    GLOWS.forEach((g, i) => glowI.setMatrixAt(i, m4.compose(g.p, qq.identity(), sv.setScalar(g.s))));
    glowI.instanceMatrix.needsUpdate = true;
    BR.planks.forEach((pk, i) => { const f = pk.fall, j = pk.shake ? (Math.sin(L.t * 70 + i) * 0.03) : 0; pv.set(j, -0.5 * 22 * f * f, pk.z); qq.setFromEuler(EU.set(f * 1.6 * pk.rs, 0, f * 0.9 * pk.rs)); sv.set(f > 3 ? 0 : 1, 1, 1);
      if (i === BR.loose) { looseMesh.position.copy(pv); looseMesh.quaternion.copy(qq); looseMesh.visible = f < 3; m4.compose(pv.set(0, -999, 0), qq, sv.set(0, 0, 0)); } else m4.compose(pv, qq, sv); plankI.setMatrixAt(i, m4); });
    plankI.instanceMatrix.needsUpdate = true;
    looseM.emissiveIntensity = BR.fixed ? 0 : BR.revealed ? 0.55 + 0.45 * Math.sin(L.t * 5) : 0.06;
    ghM.uniforms.t.value = L.t;
    if (!W.restored) { if (W.fin === 0) { const j = 0.06; core.position.set(TC.x + Math.sin(L.t * 31) * j, 27.6 + Math.sin(L.t * 1.7) * 0.08, TC.z + Math.cos(L.t * 23) * j); } core.rotation.y += dt * (W.fin > 0 ? 6 : 1.2); coreGlow.p.copy(core.position); coreGlow.s = 3.6 + Math.sin(L.t * 9) * 0.5; } else core.rotation.y += dt * 0.9;
  };

  /* ---------- النهاية: ترجّع الشظية لقلب الساعة ---------- */
  const orbit = { a: 0 };
  function startFinale() {
    if (W.fin > 0 || W.restored) return; W.fin = 0.0001; W.finT = 0; L.cine = true; useCore.off = true; orbit.a = Math.atan2((P().pos.x - TC.x), (P().pos.z - TC.z));
    const s = snd(); if (s && s.ctx) { s.tone(523, 0, 0.6, 'sine', 0.06); s.tone(659, 0, 0.6, 'sine', 0.05, 0.12); }
    L.camFn = (dt, camera) => { orbit.a += dt * 0.32; const r = 9.5, h = 4.2 + Math.min(2, W.finT * 0.3); camera.position.set(TC.x + Math.sin(orbit.a) * r, 26 + h, TC.z + Math.cos(orbit.a) * r); camera.lookAt(TC.x, 27.2, TC.z); return true; };
  }
  function finaleStep(dt) {
    if (W.fin <= 0 || W.fin >= 2) return;
    W.finT += dt; const t = W.finT, p = P();
    if (p) p.vel.set(0, p.vel.y, 0);
    if (t < 1.2) { const k = t / 1.2; core.position.set(TC.x, 27.6 + k * 1.2, TC.z); coreM.emissive.lerpColors(new THREE.Color(0x38bdf8), new THREE.Color(0xffb020), k); coreM.color.lerpColors(new THREE.Color(0x9be9ff), new THREE.Color(0xffd166), k); }
    else if (t < 2.2) { const k = (t - 1.2) / 1.0; core.position.set(TC.x, 28.8 - k * k * 1.8, TC.z); }
    if (t >= 2.2 && W.fin < 1) {
      W.fin = 1; W.restored = true; core.position.set(TC.x, 27.0, TC.z); coreGlow.c.set(0xffc94d); coreGlow.s = 5; glowI.setColorAt(GLOWS.indexOf(coreGlow), coreGlow.c); glowI.instanceColor.needsUpdate = true;
      const s = snd(); if (s && s.ctx) { s.place(); s.chime(); [0, 0.14, 0.28, 0.42, 0.56].forEach((d, i) => s.tone([523, 659, 784, 1047, 1319][i], 0, 0.9, 'sine', 0.05, d + 0.3)); }
      L.shake && L.shake(0.3); L.emit && L.emit(new V(TC.x, 27.2, TC.z), { color: 0xffd166, count: 80, speed: 9, life: 1.4, size: 0.4 });
      wave.visible = true; R.baseSat = 1.2; if (L.setSat) L.setSat(1.2); W.sea.uniforms.warm.value = 1;
    }
    if (W.fin >= 1) {
      const k = Math.min(1, (t - 2.2) / 2.4); wave.scale.setScalar(1 + k * 70); wave.material.opacity = (1 - k) * 0.9;
      if (t > 4.0 && !exit.active) { exit.setActive(true); L.complete = true; const s = snd(); if (s && s.ctx) s.sting('win', 0.6); L.say && L.say('🕰️✨ رجعت الشظية لقلب الساعة… والوقت صار يمشي لقدّام! البوابة انفتحت'); }
      if (t > 5.6) {
        W.fin = 2; wave.visible = false; L.cine = false; L.camFn = null;
        const sec = L.t - W.startT; if (sec < 360 && L.onStar) { L.onStar(2); L.say && L.say('⏱️ نجمة السرعة! رجّعتها بأقل من ٦ دقايق'); }
      }
    }
  }

  visual(0, 0);
  /* 🌿 تأمّل: لو خلّصت هالعالم تشوفه مثل ما تركته (الشظية بقلب الساعة والوقت يمشي) */
  if (L.calm && S.done && S.done.w19) { W.fin = 2; W.restored = true; core.position.set(TC.x, 27.0, TC.z); coreM.emissive.setHex(0xffb020); coreM.color.setHex(0xffd166); coreGlow.p.copy(core.position); coreGlow.c.set(0xffc94d); coreGlow.s = 5; glowI.setColorAt(GLOWS.indexOf(coreGlow), coreGlow.c); glowI.instanceColor.needsUpdate = true; R.baseSat = 1.2; L.calmSat = 1.2; W.sea.uniforms.warm.value = 1; }
  return cfg;
}
