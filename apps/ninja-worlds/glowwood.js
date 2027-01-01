// 🌙 عالم «غابة الظلال المضيئة» (w21).
// القصة: غابة ليل تضوي بنفسها (فطر يلمع، أشجار فضّية، فراشات نور). لما طاحت فيها شظية، صار نورها قوي لدرجة إن الظلال
// بهالغابة صارت صلبة — تقدر تمشي عليها! بس «حرّاس الليل الصغار» (من الظلال) أكلوا نور «شجرة الصدى» الكبيرة، والشظية عالقة بقلبها المطفي.
// البطل يلقى «لمعة»: روح نور صغيرة طلعت من نور الشظية، وتمشي معه. يحطّها بمكان، والظلال حواليها تصير جسور (lumi.js).
// القاعدة: الظلّ يروح بعكس لمعة لين حافة النور — كل ما قرّبت لمعة من الفطرة، طال الظلّ.
// ٣ مناطق: «مدخل الغابة» (تتعلّم) ← «بحيرة الفطر» (زهرة تنام + حرّاس الليل) ← «قلب الغابة» (جذور ومدرّجات لين قلب الشجرة).
// ٦٠ شظية (٢٠ بكل منطقة). بدون قتل: حارس الليل لما تلمسه يصير فراشات نور.
// 🎵 لوحة الصوت: لحن ليل غامض هادي (بدون طبول) + صراصير ونسمة · لمعة: جرس طالع لما توقف، ونازل لما ترجع · الحارس: همهمة واطية.
import * as THREE from 'three';
import { mat, glowTex } from './fx.js';
import { makeLumi } from './lumi.js';
const V = THREE.Vector3;
const own = (m) => { m.userData.own = true; return m; };
let seed = 2121;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const TAU = Math.PI * 2;

let MOON = null;
function moonTex() {
  if (MOON) return MOON;
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), C = S / 2;
  const rg = g.createRadialGradient(C * 0.8, C * 0.8, 10, C, C, C); rg.addColorStop(0, '#f8fdff'); rg.addColorStop(0.75, '#d6ecff'); rg.addColorStop(0.97, '#a9c8ef'); rg.addColorStop(1, 'rgba(169,200,239,0)');
  g.fillStyle = rg; g.beginPath(); g.arc(C, C, C - 2, 0, 7); g.fill();
  [[0.6, 0.4, 0.1], [0.36, 0.58, 0.07], [0.56, 0.7, 0.05]].forEach(([x, y, r]) => { g.beginPath(); g.arc(S * x, S * y, S * r, 0, 7); g.fillStyle = 'rgba(140,170,210,.35)'; g.fill(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (MOON = t);
}
/* نقاط مضيئة على قبعة الفطر */
const CAPT = {};
function capTex(a, b) {
  const k = a + b; if (CAPT[k]) return CAPT[k];
  const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d');
  g.fillStyle = a; g.fillRect(0, 0, 128, 64);
  let s = 9; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 22; i++) { const x = r() * 128, y = r() * 50, rr = 2 + r() * 5; const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, b); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; return (CAPT[k] = t);
}
/* شق ظلّ: بيضاوي غامق بحافة بنفسجية */
let CRACK = null;
function crackTex() {
  if (CRACK) return CRACK;
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const rg = g.createRadialGradient(64, 64, 4, 64, 64, 62); rg.addColorStop(0, 'rgba(5,3,18,1)'); rg.addColorStop(0.55, 'rgba(12,8,36,.95)'); rg.addColorStop(0.8, 'rgba(126,34,206,.6)'); rg.addColorStop(1, 'rgba(126,34,206,0)');
  g.fillStyle = rg; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (CRACK = t);
}
/* توهّج جماعي يواجه الكاميرا، ويصغر لما الكاميرا تقرب منه */
function glowMat() {
  const m = own(new THREE.MeshBasicMaterial({ map: glowTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', 'float cS=length(instanceMatrix[0].xyz);vec4 mvPosition=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);float nF=smoothstep(0.5,2.4,-mvPosition.z);mvPosition.xy+=position.xy*cS*nF;gl_Position=projectionMatrix*mvPosition;'); };
  m.customProgramCacheKey = () => 'woodBB';
  return m;
}

export function w21(K, L, S) {
  const cfg = {
    id: 'w21', name: 'غابة الظلال المضيئة', sub: 'الظلّ صار جسر 🌙', music: 'w21', killY: -30, motes: 0xa5f3fc, shardTotal: 60, batch: true, batchCell: 60, clouds: 0.12, stars: true,
    sky: { elev: 2.5, azim: 120, turb: 2.5, ray: 1.4, mie: 0.004, mieG: 0.88 }, exposure: 0.58, env: 0.5,
    fog: [0x24365f, 0.0058], sun: [0xdbe7ff, 2.3], hemi: [0x9ad7ff, 0x4a3a8a, 1.35],
    spawn: { pos: new V(0, 0, -6), yaw: 0 },
  };
  const P = () => L.player, snd = () => L.snd, LITE = !!S._lite;
  const CAST = [];
  const W = { restored: false, fin: 0, finT: -1, falls: 0, fallFlag: false, assist: false, popped: 0, hints: {}, refT: 0, taughtWisp: false };
  L.w21 = W;

  /* ---------- المواد ---------- */
  const moss = mat('earth', { color: 0xa8c4e4 }), mossB = mat('earth', { color: 0x8ea3cf });
  const barkM = own(new THREE.MeshStandardMaterial({ color: 0xc9d6ee, roughness: 0.6, metalness: 0.15 }));
  const stemM = own(new THREE.MeshStandardMaterial({ color: 0xe8f0ff, roughness: 0.8, emissive: 0x1e3a5f, emissiveIntensity: 0.35 }));
  const capM = [['#5b21b6', 'rgba(165,243,252,1)'], ['#0e7490', 'rgba(244,214,255,1)'], ['#be185d', 'rgba(254,240,138,1)']].map(([a, b]) => own(new THREE.MeshStandardMaterial({ map: capTex(a, b), emissive: 0xffffff, emissiveMap: capTex(a, b), emissiveIntensity: 0.55, roughness: 0.5 })));
  const gillM = [0x67e8f9, 0xf0abfc, 0xfde68a].map((c) => own(new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })));
  const leafM = own(new THREE.MeshStandardMaterial({ color: 0x86efac, emissive: 0x14b8a6, emissiveIntensity: 0.55, roughness: 0.6, side: THREE.DoubleSide }));
  const rootM = own(new THREE.MeshStandardMaterial({ color: 0x9aa8d4, roughness: 0.75, emissive: 0x312e81, emissiveIntensity: 0.3 }));
  const logM = mat('wood', { color: 0xb9c3e0 });
  const crackM = own(new THREE.MeshBasicMaterial({ map: crackTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));

  /* ---------- أدوات ---------- */
  const add = (geo, m, x, y, z, { rx = 0, ry = 0, rz = 0, shadow = true } = {}) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = shadow; L.add(o); return o; };
  const isle = (x, y, z, w, d, o = {}) => K.plat({ x, y, z, w, d, h: o.h || 1.4, m: o.m || moss, tile: 3, rock: o.rock !== false, rockDepth: o.rockDepth || Math.min(9, Math.max(3, Math.min(w, d) * 0.6)) });
  const solid = (x, y, z, w, d, h) => { K.plat({ x, y: y + h, z, w, d, h, rock: false, hidden: true }).active = true; };
  const cp = (x, y, z, yaw = 0) => K.checkpoint(x, y, z, yaw);
  const SH = [], GLOWS = [], FLIES = [], DOTS = [];
  const shard = (x, y, z) => SH.push([x, y, z]);
  const glow = (x, y, z, s, col = 0xa5f3fc) => { const g = { p: new V(x, y, z), s, c: new THREE.Color(col) }; GLOWS.push(g); return g; };
  const flies = (x, y, z, n, r = 5) => { if (LITE) n = Math.ceil(n / 3); for (let i = 0; i < n; i++) FLIES.push({ c: new V(x + (rnd() - 0.5) * r * 2, y + 0.6 + rnd() * 3, z + (rnd() - 0.5) * r * 2), ph: rnd() * TAU, sp: 0.4 + rnd() * 0.6, a: 0.6 + rnd() * 1.4, g: null }); };
  /* فطرة: ساق + قبعة منقّطة تلمع + خياشيم مضيئة تحت. caster = ظلّها جسر */
  const mush = (x, z, { y = 0, cap = 1.5, h = 3, stem = 0.32, col = 0, caster = true, tilt = 0 } = {}) => {
    add(new THREE.CylinderGeometry(stem * 0.75, stem * 1.15, h, 10), stemM, x, y + h / 2, z, { rz: tilt });
    const c = add(new THREE.SphereGeometry(cap, 22, 10, 0, TAU, 0, Math.PI * 0.5), capM[col % 3], x + Math.sin(-tilt) * h * 0.5, y + h - 0.05, z); c.scale.y = 0.52;
    add(new THREE.CircleGeometry(cap * 0.96, 22), gillM[col % 3], c.position.x, y + h - 0.06, z, { rx: Math.PI / 2, shadow: false });
    glow(c.position.x, y + h - 0.35, z, cap * 1.6, [0x67e8f9, 0xf0abfc, 0xfde68a][col % 3]);
    solid(x, y, z, stem * 2, stem * 2, h);
    if (caster) { const k = { p: new V(x, y, z), y, w: cap * 1.8, r: stem, kind: 'mush' }; CAST.push(k); return k; }
    return null;
  };
  /* ورقة القمر: ساق نحيف وورقة دائرية كبيرة */
  const leaf = (x, z, { y = 0, h = 2.7, r = 1.25, ry = 0 } = {}) => {
    add(new THREE.CylinderGeometry(0.07, 0.1, h, 6), leafM, x, y + h / 2, z);
    const lf = add(new THREE.CircleGeometry(r, 20).scale(1, 0.85, 1), leafM, x, y + h + r * 0.4, z, { rx: -0.25, ry }); lf.castShadow = true;
    solid(x, y, z, 0.3, 0.3, h);
    const k = { p: new V(x, y, z), y, w: r * 1.9, r: 0.15, kind: 'leaf' }; CAST.push(k); return k;
  };
  /* جذر: قوس طالع من الأرض */
  const root = (x, z, { y = 0, r = 1.1, ry = 0 } = {}) => {
    add(new THREE.TorusGeometry(r, 0.28, 8, 16, Math.PI), rootM, x, y - 0.05, z, { ry });
    [-1, 1].forEach((j) => solid(x + Math.cos(ry) * r * j, y, z - Math.sin(ry) * r * j, 0.6, 0.6, 0.9));
    const k = { p: new V(x, y, z), y, w: r * 2.1, r: 0.3, kind: 'root' }; CAST.push(k); return k;
  };
  /* شجرة فضّية للزينة (جذع + تاج مضيء) */
  const TREES = [];
  const tree = (x, y, z, s = 1) => { TREES.push([x, y, z, s]); solid(x, y, z, 0.7 * s, 0.7 * s, 3); };
  const CRACKS = [];
  const crack = (x, y, z, zone) => { add(new THREE.PlaneGeometry(2.2, 1.5), crackM, x, y + 0.03, z, { rx: -Math.PI / 2, rz: rnd() * 3, shadow: false }); CRACKS.push({ p: new V(x, y, z), zone }); };

  /* ================= أ) مدخل الغابة (z −10 … 57) ================= */
  isle(0, 0, 0, 16, 20, { rockDepth: 9 });
  cp(-3, 0, -6, 0).on = true;
  tree(-6, 0, -7, 1.2); tree(6.2, 0, -8, 1.0); tree(-6.5, 0, 6, 0.9);
  mush(-4.5, -2, { cap: 0.7, h: 1.4, stem: 0.16, col: 1, caster: false }); mush(-5.3, -1, { cap: 0.45, h: 0.9, stem: 0.11, col: 2, caster: false }); mush(5, 3, { cap: 0.8, h: 1.6, stem: 0.18, col: 0, caster: false });
  flies(0, 0, -2, 14, 7);
  shard(-5, 1.1, -4); shard(5, 1.1, -3); shard(0, 1.1, 3); shard(-2.5, 1.1, 6.5);
  /* الفطرة الأولى على حافة الجزيرة: الدرس */
  mush(0, 8.2, { cap: 1.5, h: 3.1, col: 0 });
  shard(0, 1.1, 12.2);
  isle(0, 0, 24.5, 12, 19.5, { rockDepth: 8 });
  cp(0, 0, 17, 0);
  tree(-4.5, 0, 31, 1.1); mush(-4, 20, { cap: 0.6, h: 1.2, stem: 0.14, col: 2, caster: false });
  shard(-3, 1.1, 20); shard(3, 1.1, 22); shard(-2, 1.1, 30);
  /* ورقة القمر على الحافة اليمين: الظلّ لازم يروح يمين (لمعة يسارها) */
  leaf(4.6, 27, { ry: Math.PI / 2 });
  shard(8.5, 1.1, 27); shard(10.5, 1.1, 27.5);
  isle(17, 0, 28, 10, 16, { rockDepth: 7 });
  cp(16, 0, 23, 0);
  tree(20.5, 0, 22, 1.0); flies(17, 0, 28, 10, 4);
  shard(15, 1.1, 30); shard(19.5, 1.1, 33); shard(14, 1.1, 24);
  mush(17, 34.5, { cap: 1.6, h: 3.2, col: 1 });
  shard(17, 1.1, 38.5);
  isle(17, 0, 49, 14, 16, { rockDepth: 8 });
  cp(17, 0, 43.5, 0);
  /* سر: عمود عالي فيه شظيتين — توصله بظلّ فطرة جانبية لجزيرة صغيرة */
  mush(11.2, 50, { cap: 1.3, h: 2.8, col: 2 });
  isle(2.5, 0, 50, 5, 5, { rockDepth: 3 }); shard(2.5, 1.1, 49.2); shard(2.5, 1.1, 51);
  flies(2.5, 0, 50, 6, 2);
  shard(14, 1.1, 46); shard(20, 1.1, 52); shard(17, 1.1, 53); shard(22, 1.1, 44);

  /* ================= ب) بحيرة الفطر (z 57 … 118) ================= */
  /* فطرتين جنب بعض: وحدة لطريقك، ووحدة لجزيرة شظايا جانبية */
  mush(15, 55.8, { cap: 1.4, h: 3.0, col: 0 }); mush(23, 54, { cap: 1.2, h: 2.7, col: 1 });
  isle(17, 0, 70, 16, 17, { rockDepth: 8 });
  cp(17, 0, 64, 0);
  isle(32, 0, 57.5, 5, 6, { rockDepth: 3 }); shard(31.5, 1.1, 56.5); shard(32.5, 1.1, 58.8); shard(27.5, 1.1, 54); flies(32, 0, 57.5, 5, 2);
  shard(17, 1.1, 59.5); shard(12, 1.1, 66); shard(22, 1.1, 70); shard(13, 1.1, 73); shard(21, 1.1, 73.5); tree(10.5, 0, 74, 1.0); tree(24, 0, 64, 0.9);
  /* زهرة تنام: تفتح ٤ ثواني وتسكّر ثانية ونص — قبل ما تسكّر ترجف وتطلع صوت (١٫٢ ثانية) */
  const FLOWER = { p: new V(17, 0, 76.6), y: 0, w: 3.2, r: 0.25, kind: 'flower', off: false };
  CAST.push(FLOWER);
  const flG = new THREE.Group(); flG.position.set(17, 0, 76.6); flG.userData.dyn = true; flG.userData.nobatch = true; L.add(flG);
  { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 2.8, 8), leafM); st.position.y = 1.4; flG.add(st); }
  const petalM = own(new THREE.MeshStandardMaterial({ color: 0xf5d0fe, emissive: 0xc026d3, emissiveIntensity: 0.6, roughness: 0.5, side: THREE.DoubleSide }));
  const PETALS = [];
  for (let i = 0; i < 6; i++) { const pv = new THREE.Group(); pv.position.y = 2.8; pv.rotation.y = (i / 6) * TAU; const pm = new THREE.Mesh(new THREE.CircleGeometry(0.85, 14).scale(0.55, 1, 1).translate(0, 0.85, 0), petalM); pv.add(pm); flG.add(pv); PETALS.push(pv); }
  const flCore = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 10), own(new THREE.MeshBasicMaterial({ color: 0xfef9c3 }))); flCore.position.y = 2.85; flG.add(flCore);
  solid(17, 0, 76.6, 0.4, 0.4, 2.8);
  shard(17, 1.1, 80.5);
  isle(17, 0, 91.5, 16, 17, { rockDepth: 8 });
  cp(17, 0, 85.5, 0);
  crack(10.5, 0, 93, 2); crack(23.5, 0, 95, 2);
  shard(11, 1.1, 88); shard(23, 1.1, 88); shard(13, 1.1, 97); shard(21, 1.1, 97); shard(17, 1.1, 90);
  mush(17, 98.6, { cap: 1.5, h: 3.1, col: 2 });
  shard(17, 1.1, 102.5);
  isle(17, 0, 111.5, 16, 14, { rockDepth: 7 });
  cp(17, 0, 106.5, 0);
  /* ركن هادي: مرج فيه فراشات نور وزهور */
  for (let i = 0; i < 7; i++) mush(10.5 + rnd() * 2.5, 107 + rnd() * 8, { cap: 0.3 + rnd() * 0.35, h: 0.6 + rnd() * 0.7, stem: 0.08, col: i, caster: false });
  flies(12, 0, 111, 16, 4); tree(23.5, 0, 115, 1.15);
  shard(15, 1.1, 113); shard(20, 1.1, 109); shard(22, 1.1, 116); shard(14, 1.1, 117.5); shard(20, 1.1, 112.5);
  /* جسر جذع للراحة (بدون لغز) */
  K.plat({ x: 17, y: 0, z: 121, w: 2.2, d: 6.5, h: 0.6, m: logM, rock: false, tile: 1 });

  /* ================= ج) قلب الغابة (z 124 … 182) ================= */
  isle(17, 0, 134.5, 30, 22, { rockDepth: 10 });
  cp(17, 0, 127.5, 0);
  crack(5, 0, 138, 3); crack(29, 0, 140, 3);
  shard(8, 1.1, 128); shard(26, 1.1, 128); shard(12, 1.1, 141); shard(22, 1.1, 141); shard(17, 1.1, 133); shard(3.5, 1.1, 131); shard(30.5, 1.1, 131);
  /* درج للمدرّج الغربي (٣٫٥م) */
  const steps = (x, z, y0, y1, dir = 1) => { const n = Math.ceil((y1 - y0) / 0.3), rise = (y1 - y0) / n; for (let i = 0; i < n; i++) { const top = y0 + rise * (i + 1); K.plat({ x, y: top, z: z + dir * (i + 0.5) * 0.42, w: 2.6, d: 0.42, h: top - y0 + 0.05, m: mossB, rock: false, ledge: false, tile: 1 }); } return z + dir * n * 0.42; };
  steps(7, 140.5, 0, 3.5);
  isle(7, 3.5, 151, 10, 12, { rockDepth: 5, h: 3.5 + 1.4 });
  cp(7, 3.5, 147.5, 0);
  root(11.2, 151, { y: 3.5, ry: Math.PI / 2 });
  isle(18, 3.5, 151, 2.8, 4, { rockDepth: 3 });
  root(19, 151, { y: 3.5, ry: Math.PI / 2 });
  isle(29, 3.5, 151, 10, 12, { rockDepth: 5, h: 3.5 + 1.4 });
  crack(5, 3.5, 155, 3); crack(31, 3.5, 155.5, 3);
  shard(4, 4.6, 149); shard(14.2, 4.6, 151); shard(18, 4.6, 152.4); shard(21.8, 4.6, 151); shard(30, 4.6, 149); shard(9, 4.6, 155); shard(26, 4.6, 147); shard(32.5, 4.6, 153);
  /* درج للمدرّج الشرقي العالي (٧م) */
  steps(30.5, 156.8, 3.5, 7);
  isle(30, 7, 166, 8, 12, { rockDepth: 5, h: 7 + 1.4 });
  cp(30, 7, 162.5, 0);
  root(26.6, 170.5, { y: 7, ry: Math.PI / 2 });
  shard(31, 8.1, 165); shard(29, 8.1, 169);
  /* شرفة قلب الشجرة */
  isle(17, 7, 171, 8, 7, { rockDepth: 5, h: 7 + 1.4 });
  shard(20, 8.1, 170.5); shard(14, 8.1, 170.5); shard(23.5, 8.1, 170.5);
  /* شجرة الصدى: جذع عملاق وتاج يضوي (المَعلم: تبان من أول الغابة) */
  const TC = new V(17, 0, 180), HEART = new V(17, 8.9, 175.6);
  add(new THREE.CylinderGeometry(3.4, 4.6, 34, 18), barkM, TC.x, 17 - 8, TC.z);
  solid(TC.x, -8, TC.z, 7.6, 7.6, 34);
  for (let i = 0; i < 4; i++) { const a = 0.15 + (i / 3) * (Math.PI - 0.3); add(new THREE.TorusGeometry(2.0, 0.45, 8, 14, Math.PI * 0.75), rootM, TC.x + Math.cos(a) * 4.0, 6.0, TC.z + Math.sin(a) * 4.0, { ry: -a + Math.PI / 2, rx: 0.25 }); }
  const heartM = own(new THREE.MeshStandardMaterial({ color: 0x1e1b4b, emissive: 0x312e81, emissiveIntensity: 0.4, roughness: 0.4 }));
  const heart = add(new THREE.SphereGeometry(1.25, 20, 14), heartM, HEART.x, HEART.y, HEART.z + 0.5); heart.scale.z = 0.5;
  add(new THREE.TorusGeometry(1.45, 0.16, 8, 32), rootM, HEART.x, HEART.y, HEART.z + 0.35, { shadow: false });
  const heartGlow = glow(HEART.x, HEART.y, HEART.z - 0.2, 2.2, 0x6366f1);
  const CANOPY = [];
  for (let i = 0; i < (LITE ? 14 : 24); i++) { const a = rnd() * TAU, r = 3 + rnd() * 11, y = 26 + rnd() * 8 - r * 0.45; CANOPY.push([TC.x + Math.cos(a) * r, y, TC.z + 3 + Math.sin(a) * r, 4.5 + rnd() * 3.5]); }
  const exit = K.portal({ x: 17, y: 0, z: 125.5, rot: Math.PI, to: 'hub', label: 'البوابة بين العوالم', color: 0xa5f3fc, active: false });
  L.exitPortal = exit;
  const useHeart = K.usable({ pos: new V(HEART.x, 7, HEART.z - 2.4), r: 2.6, label: 'رجّع الشظية', use: () => startFinale() });

  /* ================= المنظر البعيد ================= */
  const lastChild = () => L.group.children[L.group.children.length - 1];
  K.stars(LITE ? 700 : 1600); lastChild().userData.far = true;
  K.clouds({ y: -22, n: LITE ? 24 : 42, color: 0x93a4d8, opacity: 0.5, spread: 420 });
  const moon = new THREE.Mesh(new THREE.CircleGeometry(52, 40), own(new THREE.MeshBasicMaterial({ map: moonTex(), transparent: true, fog: false, depthWrite: false })));
  moon.userData.far = true; moon.userData.dyn = true; moon.userData.nobatch = true; moon.renderOrder = -1; moon.frustumCulled = false; L.add(moon);
  const MOFF = new V(420, 300, 760);

  /* ================= بناء النسخ الجماعية ================= */
  const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), pv = new V(), sv = new V(), YA = new V(0, 1, 0);
  /* أشجار فضّية: جذوع + تيجان مضيئة (رسمتين لكل الأشجار) + غابة بعيدة */
  /* غابة بعيدة: حلقة حول الملعب كله (بعيدة عن الطريق) */
  const FAR = [];
  if (!LITE) for (let i = 0; i < 34; i++) { const a = (i / 34) * TAU + rnd() * 0.1; FAR.push([13 + Math.cos(a) * (62 + rnd() * 40), -20 - rnd() * 8, 85 + Math.sin(a) * (135 + rnd() * 40), 2.6 + rnd() * 1.6]); }
  const trunkI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.36, 1, 8).translate(0, 0.5, 0), barkM, TREES.length);
  const crownI = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), own(new THREE.MeshStandardMaterial({ color: 0x67d8e8, emissive: 0x0e7490, emissiveIntensity: 0.4, roughness: 0.75, flatShading: true })), Math.max(1, TREES.length * 2));
  let ci = 0;
  TREES.forEach(([x, y, z, s], i) => {
    const h = 5.5 * s; trunkI.setMatrixAt(i, m4.compose(pv.set(x, y, z), qq.identity(), sv.set(s, h, s)));
    crownI.setMatrixAt(ci++, m4.compose(pv.set(x, y + h + 0.5 * s, z), qq.setFromAxisAngle(YA, rnd() * 3), sv.setScalar(1.45 * s)));
    crownI.setMatrixAt(ci++, m4.compose(pv.set(x + 0.6 * s, y + h - 0.5 * s, z - 0.35 * s), qq.setFromAxisAngle(YA, rnd() * 3), sv.setScalar(0.95 * s)));
    if (i % 2 === 0) glow(x, y + h, z, 3.2 * s, 0x7dd3fc);
  });
  crownI.count = ci;
  /* تاج شجرة الصدى: بنفسجي (المَعلم) — يضوي أقوى بعد النهاية */
  const canM = own(new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x5b21b6, emissiveIntensity: 0.35, roughness: 0.7, flatShading: true }));
  const canI = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), canM, CANOPY.length);
  const cv = new THREE.Color();
  CANOPY.forEach(([x, y, z, s], i) => { canI.setMatrixAt(i, m4.compose(pv.set(x, y, z), qq.setFromAxisAngle(YA, rnd() * 3), sv.setScalar(s))); canI.setColorAt(i, cv.setHSL(0.72 + rnd() * 0.08, 0.55, 0.5 + rnd() * 0.3)); if (i % 3 === 0) glow(x, y, z, s * 1.6, 0xa78bfa); });
  /* الغابة البعيدة: رسمتين بلون أغمق (ظلال أشجار وسط الضباب) */
  const farM = own(new THREE.MeshStandardMaterial({ color: 0x2c4a7c, emissive: 0x0b2545, emissiveIntensity: 0.35, roughness: 0.9, flatShading: true }));
  const farT = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.36, 1, 6).translate(0, 0.5, 0), farM, Math.max(1, FAR.length)), farC = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), farM, Math.max(1, FAR.length));
  FAR.forEach(([x, y, z, s], i) => { const h = 6 * s; farT.setMatrixAt(i, m4.compose(pv.set(x, y, z), qq.identity(), sv.set(s, h, s))); farC.setMatrixAt(i, m4.compose(pv.set(x, y + h + s, z), qq.setFromAxisAngle(YA, rnd() * 3), sv.setScalar(2 * s))); });
  farT.count = farC.count = FAR.length;
  for (const im of [trunkI, crownI, canI, farT, farC]) { im.userData.nobatch = true; im.castShadow = im !== farT && im !== farC; im.frustumCulled = false; L.add(im); }
  /* الشظايا + التوهّج + فراشات النور */
  const shM = own(new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0xffb020, emissiveIntensity: 1.2, metalness: 0.6, roughness: 0.2, flatShading: true }));
  const SHL = [];
  SH.forEach(([x, y, z], i) => { const id = 'w21-' + (i + 1); if (L.calm || S.shards.includes(id)) return; const g = new THREE.Object3D(); g.position.set(x, y, z); const s = { id, g, pos: new V(x, y, z), taken: false, by: y, ph: rnd() * TAU, gl: { p: new V(x, y, z), s: 1.5, c: new THREE.Color(0xffc94d) } }; GLOWS.push(s.gl); L.shards.push(s); SHL.push(s); });
  const shI = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.24, 0), shM, Math.max(1, SHL.length)); shI.count = SHL.length;
  FLIES.forEach((f) => { f.g = { p: f.c.clone(), s: 0.32, c: new THREE.Color(rnd() < 0.7 ? 0xbef264 : 0xa5f3fc) }; GLOWS.push(f.g); });
  const glowI = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), glowMat(), Math.max(1, GLOWS.length)); glowI.count = GLOWS.length;
  GLOWS.forEach((g, i) => { glowI.setMatrixAt(i, m4.compose(g.p, qq.identity(), sv.setScalar(g.s))); glowI.setColorAt(i, g.c); });
  glowI.renderOrder = 4;
  for (const im of [shI, glowI]) { im.userData.dyn = true; im.userData.nobatch = true; im.frustumCulled = false; L.add(im); }
  W.counts = { casters: CAST.length, glows: GLOWS.length, shards: SH.length, flies: FLIES.length, trees: TREES.length };

  /* ================= لمعة ================= */
  const LM = makeLumi(L, { casters: CAST }); L.lumi = LM;
  LM.onRefuse = (err, msg) => { if (msg && L.t - W.refT > 2.5) { W.refT = L.t; L.say && L.say('🌙 ' + msg); } };
  LM.onPlace = () => { if (!W.hints.place) { W.hints.place = true; L.say && L.say('✨ شوف! ظلّ الفطرة صار جسر يلمع — امشِ عليه'); } };

  /* ================= حرّاس الليل الصغار ================= */
  const WISPS = [];
  const wDark = own(new THREE.MeshBasicMaterial({ color: 0x0b0a1f }));
  const wAura = own(new THREE.SpriteMaterial({ map: glowTex(), color: 0x7e22ce, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 }));
  const wEye = own(new THREE.MeshBasicMaterial({ color: 0xe0f2fe }));
  for (let i = 0; i < 3; i++) {
    const g = new THREE.Group(); g.userData.dyn = true; g.userData.nobatch = true; g.visible = false;
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 10), wDark); body.scale.y = 1.25; g.add(body);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.6, 10), wDark); tail.position.y = -0.48; tail.rotation.x = Math.PI; g.add(tail);
    const au = new THREE.Sprite(wAura); au.scale.setScalar(1.5); g.add(au);
    [-1, 1].forEach((j) => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), wEye); e.position.set(j * 0.12, 0.1, 0.3); e.scale.y = 1.5; g.add(e); });
    L.add(g); WISPS.push({ g, st: 'off', t: 0, p: new V(), sc: 0 });
  }
  let spawnT = 2.5;
  const zoneOf = (z) => (z < 57 ? 1 : z < 120 ? 2 : 3);
  const wispStep = (dt) => {
    const p = P(); let eating = 0;
    const zone = zoneOf(LM.pos.z), max = W.restored ? 0 : zone === 3 ? 3 : zone === 2 && LM.pos.z > 82 ? 2 : 0, spd = W.assist ? 0.9 : 1.4;
    if (LM.placed && LM.flyK >= 1 && max > 0) {
      if ((spawnT -= dt) <= 0) {
        spawnT = W.assist ? 8 : 5.5;
        const live = WISPS.filter((w) => w.st !== 'off').length;
        const cr = CRACKS.filter((c) => c.zone === zone && c.p.distanceTo(LM.pos) < 22).sort(() => rnd() - 0.5)[0];
        const w = WISPS.find((x) => x.st === 'off');
        if (w && cr && live < max) {
          w.st = 'rise'; w.t = 0; w.p.copy(cr.p); w.g.visible = true; w.g.position.copy(cr.p);
          const s = snd(); if (s && s.ctx) s.tone(110, 82, 1.2, 'sine', 0.05);
          if (!W.taughtWisp) { W.taughtWisp = true; L.guide && L.guide({ id: 'w21wisp', ico: '🌑', title: 'حرّاس الليل الصغار', short: '🌑 حارس ليل طالع! المسه ويصير فراشات نور', lines: ['يطلعون من شقوق الظل ويروحون للمعة ياكلون نورها', 'كل ما أكلوا، قصرت الظلال… وإذا أنت على جسر ظلّ، تطيح!', 'المسهم (أو اضربهم) ويصيرون فراشات نور ✨'] }); }
        }
      }
    } else spawnT = Math.max(spawnT, 1.5);
    for (const w of WISPS) {
      if (w.st === 'off') continue;
      w.t += dt;
      const tgt = LM.placed ? LM.to : null;
      if (w.st === 'rise') { w.sc = Math.min(1, w.t / 1.2); w.p.y = w.p.y + dt * 0.8; if (w.t >= 1.2) { w.st = 'go'; w.t = 0; } }
      else if (w.st === 'go' || w.st === 'eat') {
        if (!tgt) { w.st = 'fade'; w.t = 0; }
        else {
          const dx = tgt.x - w.p.x, dy = tgt.y - w.p.y, dz = tgt.z - w.p.z, d = Math.hypot(dx, dy, dz);
          if (d > 1.0) { const k = Math.min(d, spd * dt) / d; w.p.x += dx * k; w.p.y += dy * k; w.p.z += dz * k; w.st = 'go'; }
          else { w.st = 'eat'; const a = L.t * 2.2 + WISPS.indexOf(w) * 2.1; w.p.set(tgt.x + Math.cos(a) * 0.9, tgt.y + 0.1 + Math.sin(L.t * 3) * 0.1, tgt.z + Math.sin(a) * 0.9); eating++; }
        }
      } else if (w.st === 'fade' || w.st === 'pop') { w.sc = Math.max(0, w.sc - dt / 0.5); if (w.sc <= 0) { w.st = 'off'; w.g.visible = false; } }
      /* لمسة حامل الوصل (أو ضربة) = فراشات نور */
      if (p && (w.st === 'go' || w.st === 'eat' || w.st === 'rise')) {
        const hx = w.p.x - p.pos.x, hz = w.p.z - p.pos.z, hy = w.p.y - (p.pos.y + 1), d2 = hx * hx + hz * hz, att = p.state === 'attack' || p.state === 'spin' || p.state === 'slam';
        if ((d2 < 1.3 * 1.3 && Math.abs(hy) < 1.6) || (att && d2 < 2.4 * 2.4 && Math.abs(hy) < 2)) {
          w.st = 'pop'; w.t = 0; W.popped++; LM.dim = Math.max(0, LM.dim - 0.35);
          L.emit && L.emit(w.p.clone(), { color: 0xbef264, count: 22, speed: 3, life: 1.3, size: 0.16, grav: -0.6, drag: 0.6 });
          const s = snd(); if (s && s.ctx) { s.tone(880, 1320, 0.25, 'sine', 0.04); s.tone(1320, 1760, 0.3, 'sine', 0.02, 0.08); }
          if (!W.hints.pop) { W.hints.pop = true; L.say && L.say('✨ صار فراشات نور! حرّاس الليل مو أشرار… بس جوعانين نور'); }
        }
      }
      w.g.position.copy(w.p); const pulse = 1 + Math.sin(L.t * 9 + w.t) * 0.06; w.g.scale.setScalar(Math.max(0.01, w.sc) * pulse);
      if (p) w.g.lookAt(p.pos.x, w.p.y, p.pos.z);
    }
    LM.dim = eating ? Math.min(1, LM.dim + dt * 0.22 * eating) : Math.max(0, LM.dim - dt * 0.18);
    if (eating && !W.hints.eat) { W.hints.eat = true; L.say && L.say('🌑 حارس ليل ياكل نور لمعة — الظلال تقصر! ارجع والمسه'); }
  };

  /* ================= منطق العالم ================= */
  const hint = (k, cond, msg) => { if (!W.hints[k] && cond) { W.hints[k] = true; L.say && L.say(msg); } };
  let flT = 0, visAcc = 0;
  const step = (dt) => {
    const p = P(); if (!p) return;
    LM.update(dt);
    const z = p.pos.z;
    hint('intro', L.t > 1.6, '🌙 غابة الظلال المضيئة: الظلال هنا صلبة! والشظية عالقة بقلب «شجرة الصدى» البعيدة');
    if (!W.hints.teach && z > 1.5 && z < 10 && Math.abs(p.pos.x) < 8) { W.hints.teach = true; L.guide && L.guide({ id: 'w21lumi', ico: '🌙', title: 'لمعة', short: '🌙 اضغط زر «لمعة» قدّام الفطرة — ظلّها يصير جسر!', lines: ['هذي «لمعة»: روح نور صغيرة تمشي معك. اضغط زرها وتطير قدّامك وتنوّر', 'ظلّ أي فطرة أو ورقة بالنور يصير جسر صلب — يروح بعكس لمعة لين حافة النور', 'الظلّ الباهت قدّامك = اللي بيطلع لو حطّيتها الحين. قرّبها من الفطرة يطول الظلّ', 'اضغط الزر مرة ثانية وترجع لك (بس انزل من الظلّ أول!)'] }); }
    hint('leaf', z > 23 && z < 31 && p.pos.x > -1 && p.pos.x < 6, '🍃 ورقة القمر على الحافة: خلّ لمعة يسارها عشان ظلّها يروح يمين');
    hint('two', z > 50 && z < 56 && p.pos.x > 10, '🍄 فطرتين: كل وحدة ظلّها يروح لمكان — جرّب وشوف الظلّ الباهت');
    hint('flower', z > 70 && z < 76, '🌸 «زهرة تنام»: تفتح شوي وتسكّر — لما ترجف، بتسكّر! اعبر وهي مفتوحة');
    hint('roots', z > 145 && z < 149 && p.pos.y > 3, '🌿 الجذور ترمي ظلال بعد — من جزيرة لجزيرة: نادِ لمعة وحطّها من جديد');
    hint('top', z > 160 && p.pos.y > 6.5 && p.pos.x > 25, '🌳 قلب الشجرة قريب… جذر واحد بعد');
    /* الطيحات ← المساعدة */
    if (p.pos.y < -6 && !W.fallFlag) { W.fallFlag = true; W.falls++; if (W.falls === 1 && L.say) L.say('💫 طحت! رجعت لآخر نقطة — لمعة رجعت معك'); }
    if (p.onGround) W.fallFlag = false;
    if (!W.assist && W.falls >= 3) { W.assist = true; LM.Rmul = 1.2; L.say && L.say('🫶 لمعة صارت أقوى: نورها أوسع وظلالها أطول، وحرّاس الليل أبطأ'); }
    /* زهرة تنام: ٤ ثواني مفتوحة، ترجف ١٫٢ ثانية، تسكّر ١٫٥ */
    flT = (flT + dt) % 6.7;
    const open = flT < 5.2, shake = flT > 4.0 && flT < 5.2;
    FLOWER.off = !open;
    const ok = open ? (flT < 0.5 ? flT / 0.5 : 1) : Math.max(0, 1 - (flT - 5.2) / 0.3);
    PETALS.forEach((pv, i) => { pv.rotation.x = 0.2 - 1.25 * ok + (shake ? Math.sin(L.t * 40 + i) * 0.12 : 0); });
    flCore.scale.setScalar(0.6 + 0.4 * ok);
    if (shake && !W.flWarn) { W.flWarn = true; const s = snd(); if (s && s.ctx && Math.abs(P().pos.z - 76.6) < 26) s.tone(520, 300, 1.1, 'triangle', 0.03); }
    if (!shake) W.flWarn = false;
    wispStep(dt);
    finaleStep(dt);
    if ((visAcc += dt) >= 1 / 60) { visual(visAcc); visAcc = 0; }
  };
  L.anim.push(step);

  /* ---------- المرئيات ---------- */
  const visual = (dt) => {
    SHL.forEach((s, i) => { if (s.taken) { if (!s.hid) { s.hid = true; shI.setMatrixAt(i, m4.compose(pv.set(0, -999, 0), qq.identity(), sv.set(0, 0, 0))); s.gl.s = 0; } return; } const y = s.by + Math.sin(L.t * 2 + s.ph) * 0.12; s.g.position.y = y; qq.setFromAxisAngle(YA, L.t * 2.4 + s.ph); shI.setMatrixAt(i, m4.compose(pv.set(s.pos.x, y, s.pos.z), qq, sv.set(1, 1.5, 1))); s.gl.p.y = y; });
    shI.instanceMatrix.needsUpdate = true;
    FLIES.forEach((f) => { const t = L.t * f.sp + f.ph; f.g.p.set(f.c.x + Math.sin(t) * f.a, f.c.y + Math.sin(t * 1.7) * 0.5, f.c.z + Math.cos(t * 0.8) * f.a); f.g.s = 0.3 * (0.55 + 0.45 * Math.sin(L.t * 4 + f.ph)); });
    GLOWS.forEach((g, i) => glowI.setMatrixAt(i, m4.compose(g.p, qq.identity(), sv.setScalar(g.s))));
    glowI.instanceMatrix.needsUpdate = true;
    if (!W.restored) heartGlow.s = 2 + Math.sin(L.t * 1.3) * 0.3;
    const c = L.cam && L.cam.target; if (c) { moon.position.copy(c).add(MOFF); moon.lookAt(c); }
  };

  /* ---------- النهاية: الشظية ترجع لقلب شجرة الصدى ---------- */
  const orbit = { a: 0 };
  function startFinale() {
    if (W.fin > 0 || W.restored) return;
    if (LM.placed) LM.recall(true);
    W.fin = 0.0001; W.finT = 0; L.cine = true; LM.lock = true; useHeart.off = true; orbit.a = -0.6;
    for (const w of WISPS) if (w.st !== 'off') w.st = 'pop';
    const s = snd(); if (s && s.ctx) { s.tone(392, 0, 0.7, 'sine', 0.06); s.tone(587, 0, 0.7, 'sine', 0.05, 0.14); }
    L.camFn = (dt, camera) => { orbit.a += dt * 0.25; const r = 12 + Math.min(5, W.finT * 0.9), h = 3 + Math.min(4, W.finT * 0.6); camera.up.set(0, 1, 0); camera.position.set(HEART.x + Math.sin(orbit.a) * r, HEART.y + h, HEART.z - 2 - Math.cos(orbit.a) * r); camera.lookAt(HEART.x, HEART.y + 1.5, HEART.z); return true; };
  }
  const cA = new THREE.Color(0x312e81), cB = new THREE.Color(0x7dd3fc);
  function finaleStep(dt) {
    if (W.fin <= 0 || W.fin >= 2) return;
    W.finT += dt; const t = W.finT, p = P();
    if (p) p.vel.set(0, p.vel.y, 0);
    if (t < 1.6) { const k = t / 1.6; heartM.emissive.lerpColors(cA, cB, k); heartM.emissiveIntensity = 0.4 + 2.2 * k; heartGlow.s = 2 + k * 5; }
    if (t >= 1.6 && W.fin < 1) {
      W.fin = 1; W.restored = true; heartGlow.c.set(0xe0f2fe); glowI.setColorAt(GLOWS.indexOf(heartGlow), heartGlow.c); glowI.instanceColor.needsUpdate = true;
      const s = snd(); if (s && s.ctx) { s.place && s.place(); s.chime && s.chime(); [0, 0.15, 0.3, 0.45, 0.6].forEach((d, i) => s.tone([392, 494, 587, 784, 988][i], 0, 1.0, 'sine', 0.05, d + 0.2)); }
      L.shake && L.shake(0.2); L.emit && L.emit(HEART.clone(), { color: 0xa5f3fc, count: 110, speed: 9, life: 1.8, size: 0.4 });
      crownI.material.emissiveIntensity = 1.1; canM.emissiveIntensity = 0.62; canM.emissive.set(0x7c3aed); stemM.emissiveIntensity = 0.9; capM.forEach((m) => { m.emissiveIntensity = 1.1; }); if (L.setSat) L.setSat(1.15);
    }
    if (W.fin >= 1) {
      if (t > 3.8 && !exit.active) { exit.setActive(true); L.complete = true; const s = snd(); if (s && s.ctx) s.sting('win', 0.6); L.say && L.say('🌳✨ رجعت الشظية لقلب شجرة الصدى… والغابة كلها تضوي! البوابة انفتحت تحت عند الساحة'); }
      if (t > 5.6) {
        W.fin = 2; L.cine = false; L.camFn = null; LM.lock = false;
        if (W.falls === 0 && L.onStar) { L.onStar(2); L.say && L.say('🌙 نجمة التحدّي! خلّصته بدون ولا طيحة'); }
      }
    }
  }

  visual(0);
  /* 🌿 تأمّل: لو خلّصت هالعالم تشوف الغابة كلها تضوي */
  if (L.calm && S.done && S.done.w21) { W.fin = 2; W.restored = true; heartM.emissive.setHex(0x7dd3fc); heartM.emissiveIntensity = 2.6; heartGlow.s = 7; heartGlow.c.set(0xe0f2fe); glowI.setColorAt(GLOWS.indexOf(heartGlow), heartGlow.c); glowI.instanceColor.needsUpdate = true; crownI.material.emissiveIntensity = 1.1; canM.emissiveIntensity = 0.62; canM.emissive.set(0x7c3aed); stemM.emissiveIntensity = 0.9; capM.forEach((m) => { m.emissiveIntensity = 1.1; }); L.calmSat = 1.15; }
  return cfg;
}
