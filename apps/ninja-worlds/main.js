import * as THREE from 'three';
window.__nwErr = (m) => { try { let d = document.getElementById('nwErr'); if (!d) { d = document.createElement('div'); d.id = 'nwErr'; d.style.cssText = 'position:fixed;left:8px;right:8px;bottom:8px;z-index:99;background:#7f1d1d;color:#fff;font:600 13px system-ui;padding:10px;border-radius:10px;direction:ltr;white-space:pre-wrap'; document.body.appendChild(d); } d.textContent = '⚠️ ' + m + '\n(صوّر هالرسالة وأرسلها)'; } catch (e) {} };
import { Sky } from 'sky';
import { Particles, Sound } from './fx.js';
import { buildHero, blendPose, BASE, Scarf, Trail, setSpy, setDisguise, armIK } from './hero.js';
import { Player } from './player.js';
import { Enemies } from './enemies.js';
import { Level, makeKit } from './kit.js';
import { WORLDS, allowed } from './worlds.js';
import { buildWorld, THEME } from './worldfile.js';
import { dressDrawn, dressModel, wearOutfit, WORLD_OUTFIT, OUTFIT_NAME } from './outfits.js';
import { Stealth } from './stealth.js';
import { Cars } from './cars.js';
import { Crowd } from './battle/crowd.js';
import { BattleCombat } from './battle/combat.js';
import { Bases } from './battle/bases.js';
import { OtherSide } from './otherside.js';
import { CHARS, charOf, applyChar, GEAR } from './characters.js';
import { starDefs, starsOf, starTotal, starIcons, HERO_NEED, NO_STARS } from './stars.js';
import { Officers } from './battle/officers.js';
import { Net } from './net.js';
import { Weather, WEATHERS, TIMES } from './weather.js';
import { makeCalm, PLAY_CLS, snap as keepState, back as putState } from './calm.js'; /* 🌿 وضع «تأمّل» */
import { icon, NW_LOGO } from './icons.js';
import { ui, PACKS } from './uisnd.js';
import { lore } from './lore.js'; /* 📖 سطر القصة عند دخول العالم + كتاب القصة */
import { heroic } from './heroic.js'; /* 👑 وضع الأبطال (اختياري) */
import './menubg.js'; /* 🌌 U-08: خلفية حيّة للقوائم (تشتغل بس والقائمة مفتوحة) */
import { hap } from './haptics.js'; /* 📳 U-10: اهتزاز خفيف بالجوال */
import { vault } from './vault.js'; /* 🛡️ حماية بياناتك: نسخ تلقائية وفحص سلامة الحفظ (لازم ينحمّل قبل ما نقرا الحفظ) */
import { remote, openTV, closeTV, sendTV, sendLayout, attachPortal } from './tv.js';
import { joyDown, joyMove, joyUp, openEditor, initControlSheet, editing, G as VIS } from './controls.js';
import { Skin, saveSkinFile, loadSkinFile, clearSkinFile, loadRealHero, attachWorld, aimBone } from './skin.js';
import { gfxComp, gfxGrade, gfxAtmo, gfxTick, gfxRim } from './gfx-plus.js'; /* ✨ ١٧٫٢ نقلة الجرافيكس */
import { freeWorld, freeTree, trackEnemies } from './gpu-free.js'; /* 🧹 تنظيف ذاكرة كرت الشاشة بين العوالم */
import { skinRigid } from './rig-fuse.js'; /* ⚡ قطع الشخصية بنفس المادة = قطعة وحدة (نفس الشكل والحركة) */
import { warmFull, warmLight, newRoots, lockLights, holdLights, pollWarm, watchAdds, takeAdded } from './warm.js'; /* ⚡ ١٨٫٣ تجهيز الرسم قبل ما تحتاجه */
import { FM, initSmooth } from './smooth.js'; /* 📊 ١٨٫٣ قياس السلاسة (طافي = بدون أي كلفة) */
import { makeCtl, frameStats, makePacer } from './quality-ctl.js'; /* ⚡ ١٨٫٣ الدقة المتغيّرة بهدوء */
import { padOn, padRead, padWords, padPrompt, padTick, initPad } from './pad-play.js'; /* 🎮 يد التحكم (البلوتوث/السلك) */
import { makeRotate } from './orient.js'; /* 🔄 زر يلف اللعبة بالعرض أو يرجعها طولي */
const V = THREE.Vector3, $ = (s) => document.querySelector(s);
const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

/* ---------------- save ---------------- */
const SKEY = 'ninja_worlds_v1';
// 🔑 كلمات السر: للجلسة بس — ما تنحفظ أبداً، فأي دخول جديد يرجع اللعبة طبيعية
const CHEAT = { on: false, speed: 1, fly: false, used: [] };
let SAVE = { done: {}, shards: [], falls: 0, best: {}, stars: {} };
try { Object.assign(SAVE, JSON.parse(localStorage.getItem(SKEY)) || {}); } catch (e) {}
function persist() {
  if (window.__storyOn || window.__nwVaultLock) return; /* 🛡️ وقت الاسترجاع ما نكتب فوق النسخة • 📖 «احكي قصتك» ما يغيّر تقدّمك (عملات/نجوم من مشاهد القصة) */
  try { localStorage.setItem(SKEY, JSON.stringify(SAVE)); } catch (e) {}
  try { vault.saved(SAVE); } catch (e) {}
  const n = SAVE.shards.length, w = Object.keys(SAVE.done).filter((k) => SAVE.done[k]).length;
  try { window.Game && Game.save('ninja-worlds', { ...SAVE, score: n, scores: { 'ninja-worlds': n }, summary: `🌍 ${w} عوالم • 💎 ${n} • 🪙 ${SAVE.coins || 0}` }); } catch (e) {}
}
(async () => { try { const c = window.Game && (await Game.load('ninja-worlds')); if (c && c.shards && c.shards.length > SAVE.shards.length) { SAVE = { ...SAVE, ...c }; migrateStars(); hudUpdate(); if (hero) { wearOutfit(hero, null, null); applyChar(hero, SAVE.char); wearHero(charOf(SAVE.char)); wearWorldOutfit(false); computeUpg(); charLabel(); } } } catch (e) {} })();

/* ---------------- renderer / scene ---------------- */
const canvas = $('#gl');
var GRADE; const DEF_GRADE = { sat: 1.1, con: 1.05, tint: [1, 1, 1] };
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
const LOW = /Android|iPhone|iPad/i.test(navigator.userAgent) && Math.min(screen.width, screen.height) < 500;
renderer.setPixelRatio(Math.min(devicePixelRatio, LOW ? 1.3 : 1.6));
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
/* 🥽 الواقع الافتراضي (vr.js): وقت الجلسة حلقة النظارة تشغّل نفس frame() والـ rAF العادي يوقف (rafId) */
/* 💤 (٩١) فيه صفحة ثانية مفتوحة فوق اللعبة؟ اللعبة تنام كاملة: ما ترسم، وتترك صور الرسم الكبيرة، وعناصرها تختفي (كانت تبقى تشتغل تحتها وتثقّل الجوال).
   والصفحة اللي تنفتح من رابط: اللعبة ما تجهّز رسمها أصلاً لين تحتاجها. st: ٠ صاحية، ١ ننتظر الصفحة تنفتح، ٢ مغطاة */
const nap = { on: false, st: 0, cold: false, lost: false, small: false, els: [...document.body.children].filter((e) => !/^(SCRIPT|STYLE|TEMPLATE)$/.test(e.tagName)) };
if (/[?&]lounge(=|&|$)/.test(location.search)) { window.__cover = true; nap.on = nap.cold = true; nap.st = 1; }
const VR = { on: false, pre: null, post: null, draw: null, phone: null }; let rafId = 0; /* draw/phone: نظارة الجوال (phone-vr-game.js) */
/* لو الجوال طيّح الرسم (WebGL context lost) — كانت تطلع شاشة سوداء والصوت شغال: نعيد التحميل بجودة أخف ونرجّعه لنفس العالم */
canvas.addEventListener('webglcontextrestored', () => { if (nap.on) nap.lost = false; });
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault(); if (nap.on) { nap.lost = true; return; } /* اللعبة نايمة تحت صفحة ثانية: ما نقطع الصفحة اللي فوق، نرجّعها لما تصحى */
  try { localStorage.setItem('nw_safe', '1'); if (typeof worldId === 'string') localStorage.setItem('nw_resume', worldId); } catch (er) {}
  try { sfx && sfx.music && sfx.music(null); } catch (er) {}
  const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;z-index:99;display:grid;place-items:center;background:#0b0b16;color:#fff;font:700 20px system-ui;text-align:center;padding:20px';
  d.textContent = '⚙️ الجوال تعب من الرسم… نعيد التحميل بجودة أخف'; document.body.appendChild(d);
  setTimeout(() => location.reload(), 1200);
}, false);
const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 6000);
const sky = new Sky(); sky.scale.setScalar(4500); scene.add(sky);
const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 0.8); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = true; scene.add(sun); scene.add(sun.target); scene.add(camera);
sun.shadow.mapSize.set(LOW ? 1024 : 2048, LOW ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 140 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
const pmrem = new THREE.PMREMGenerator(renderer); let envRT = null;
const sunDir = new V(), lightDir = new V();
const BREATH = 12; const maxBreath = () => (cfg && cfg.breath) || BREATH; let breath = 12, normalFog = null; const waterFog = new THREE.FogExp2(0x0b5f7a, 0.06);
/* ---------- lightweight bloom (HDR glow) ---------- */
let post = null, HQ = !LOW, bloomSamples = 2;
/* ---------- 📺 TV mode: built for weak smart-TV browsers (render small + upscale, cheap materials, no sky/shadows/glow, 30 fps lock) ---------- */
const TVUA = /SMART-?TV|SmartTV|Tizen|Web0S|webOS|NetCast|BRAVIA|HbbTV|Android ?TV|AFT[A-Z]|CrKey|GoogleTV|VIDAA|Hisense|TV Safari|Opera TV|Viera|AQUOS|Philips|Roku/i.test(navigator.userAgent);
const STREAM_MODE = new URLSearchParams(location.search).has('stream');
const STORY_MODE = new URLSearchParams(location.search).has('story'); /* 📖 «احكي قصتك» */
let LITE = TVUA && !STREAM_MODE; try { const v = localStorage.getItem('nw_tv'); if (v != null && !STREAM_MODE) LITE = v === '1'; } catch (e) {}
/* 📺 جاي من قائمة التلفزيون (/tv/): الوضع الخفيف شغّال لهالتبويب (إلا لو طفّيته أنت من ⏸)، وزر الرجوع يرجّعك للقائمة */
const TV_LINK = !STREAM_MODE && window.parent === window && (new URLSearchParams(location.search).get('tv') === '1' || (() => { try { return sessionStorage.getItem('midar_tv') === '1'; } catch (e) { return false; } })());
if (TV_LINK) { try { LITE = localStorage.getItem('nw_tv') !== '0'; } catch (e) { LITE = true; } }
window.PortalTVNav = () => false;
const LITE_W = [960, 800, 680, 560, 440]; let liteLvl = 1, lock30 = false, skipFrame = false;
/* 📺 (٨٨) «الصغير البعيد» (تحت buildLiteCull): [أقل بكسل يبين، أبعد توهّج بالمتر] لكل درجة من LITE_W. لو التلفزيون تعب ونزلت الدقة، نخفّف التفاصيل بعد (المعالج يرتاح مو بس كرت الشاشة) */
const LCUT = [[7, 28], [7, 28], [10, 22], [14, 16], [18, 12]]; let liteList = [], liteT = 0, _lc = null;
const liteCache = new WeakMap(); /* 🧹 G-05: مواد العالم القديم ما تنحبس هنا بعد ما تطلع منه */
function liteMat(m) {
  if (!m || !m.isMeshStandardMaterial) return m; let l = liteCache.get(m); if (l) return l;
  l = new THREE.MeshLambertMaterial({ color: m.color, map: m.map, emissive: m.emissive, emissiveIntensity: m.emissiveIntensity, transparent: m.transparent, opacity: m.opacity, side: m.side, flatShading: m.flatShading, depthWrite: m.depthWrite, vertexColors: m.vertexColors });
  if (m.userData.own) l.userData.own = true; liteCache.set(m, l);
  /* 📺 (٨٨) النسخة الخفيفة مربوطة بالأصل: لو اللعبة غيّرت لون/لمعة/شفافية المادة الأصلية (وميض الضربة، لون الحارس لما يشك) تبين بالتلفزيون بعد */
  l.color = m.color; l.emissive = m.emissive;
  for (const k of ['opacity', 'emissiveIntensity', 'visible', 'transparent']) Object.defineProperty(l, k, { get: () => m[k], set: (v) => { m[k] = v; }, configurable: true });
  let lv = l.version - m.version; Object.defineProperty(l, 'version', { get: () => m.version + lv, set: (v) => { lv = v - m.version; }, configurable: true }); /* needsUpdate على الأصل = النسخة تتجدد بعد */
  return l;
}
/* 📺 (٨٨) الصور الكبيرة (موديلات وصور، مو اللوحات اللي اللعبة ترسمها وقت اللعب) تصغر لـ٥١٢ بالتلفزيون: ذاكرة كرته صغيرة */
const liteTexDone = new WeakSet();
function liteTex(t) {
  if (!t || liteTexDone.has(t) || !t.image || t.isVideoTexture || t.isDataTexture || t.isCompressedTexture || t.isRenderTargetTexture) return;
  const im = t.image, w = im.width || 0, h = im.height || 0; if (!w || !h) return; liteTexDone.add(t);
  const pic = (typeof ImageBitmap !== 'undefined' && im instanceof ImageBitmap) || (typeof HTMLImageElement !== 'undefined' && im instanceof HTMLImageElement);
  if (!pic || Math.max(w, h) <= 512) return;
  try { const k = 512 / Math.max(w, h), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); t.image = c; t.needsUpdate = true; } catch (e) {}
}
function liteify(root) {
  if (!LITE) return;
  root.traverse((o) => { if (o.userData && o.userData.far) o.visible = false; if (o.isMesh && o.material) { o.material = Array.isArray(o.material) ? o.material.map(liteMat) : liteMat(o.material); o.castShadow = o.receiveShadow = false; for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m) liteTex(m.map); } if (o.isPointLight) o.visible = false; });
}
/* ---------- adaptive quality: keeps ~60 fps at the sharpest settings the device can hold ---------- */
const QL = [
  { name: 'فائقة', dpr: 2.0, bloom: true, msaa: 4, shadow: 2048, soft: true, lights: true },
  { name: 'عالية', dpr: 1.6, bloom: true, msaa: 2, shadow: 2048, soft: true, lights: true },
  { name: 'متوسطة', dpr: 1.3, bloom: false, msaa: 0, shadow: 1024, soft: true, lights: true },
  { name: 'سريعة', dpr: 1.0, bloom: false, msaa: 0, shadow: 1024, soft: false, lights: false },
  { name: 'أسرع', dpr: 0.8, bloom: false, msaa: 0, shadow: 0, soft: false, lights: false },
];
let qMode = 'auto', qLevel = LOW ? 2 : 1, qChanged = 0, qBlock = {}, fpsAvg = 60, ftAcc = 0, ftN = 0;
let dynS = 1, dynUp = 0; // ⚡ الوضع الفائق: دقة متغيّرة (مثل ببجي وكول أوف ديوتي)
/* ⚡ ١٨٫٣ ميزانية بكسلات لكل مستوى (ميغابكسل): التابلت الكبير (٢٥٦٠×١٦٠٠) كان يرسم ٤ ميغا بـ«فائقة» + توهّج = تعليق.
   الجوال تحت الميزانية بكل المستويات (حدّته نفسها)، وما ننزل عن بكسل لكل نقطة شاشة بسبب الميزانية. درجات الدقة المتغيّرة ثابتة (أقل تغييرات) */
const MPB = [3.2, 2.4, 1.5, 1.0, 0.7], DYN = [1, 0.9, 0.8, 0.7, 0.6], qCtl = makeCtl(), pace = makePacer(), qBuf = new Float32Array(512);
let qN = 0, fpsTrim = 60, qPrev = 1, qUp = null, qHeavyDown = false, qHeavyLvl = -1; const qFS = { fps: 60, miss: 0 };
const dynIdx = () => { let b = 0; for (let i = 1; i < DYN.length; i++) if (Math.abs(DYN[i] - dynS) < Math.abs(DYN[b] - dynS)) b = i; return b; };
function basePR(i) { const q = QL[i], d = Math.min(devicePixelRatio, q.dpr); return qMode === 'ultra' || qMode === 'auto' ? Math.min(d, Math.max(1, Math.sqrt(MPB[i] * 1e6 / Math.max(1, innerWidth * innerHeight)))) : d; }
/* (٩١) نفس الدقة؟ لا نحجز صورة الرسم من جديد */
function setPR(v) { if (Math.abs(renderer.getPixelRatio() - v) > 1e-4) renderer.setPixelRatio(v); }
function qPR() { if (VR.phone) { setPR(Math.min(devicePixelRatio, 3)); return; } /* 🥽 المرور الأخير (العدسة) بدقة الشاشة نفسها */ if (LITE) return; const q = QL[qLevel]; setPR(STREAM_MODE ? (q.dpr >= 1.6 ? 1.5 : q.dpr >= 1.3 ? 1.2 : 1) : basePR(qLevel) * (qMode === 'ultra' ? dynS : 1)); }
try { const m = localStorage.getItem('nw_q'); if (m === 'ultra' || m == null) { qMode = 'ultra'; qLevel = LOW ? 2 : 1; const sv = +localStorage.getItem('nw_qstart'); if (sv >= 1 && sv <= 4) qLevel = sv; /* ⚡ (15.7) المستوى اللي ناسب جوالك آخر مرة */ } else if (m !== 'auto') { qMode = +m; qLevel = +m; } } catch (e) {}
/* ⚡ (15.7) الأسطح الخشنة (أرض، جدران، صخر، قماش) بالجوال: نشيل لمعة الانعكاس الضعيفة اللي ما تبين أصلاً على سطح خشن.
   قسناها: ~١٢٪ أسرع بالرسم، والشكل نفسه تقريباً (اللمعة على الخشن أقل من ٤٪). المعادن والأسطح الناعمة تبقى بلمعتها كاملة */
let FULLPBR = false; try { FULLPBR = localStorage.getItem('nw_fullpbr') === '1'; } catch (e) {}
if (qLevel >= 2 && !FULLPBR) { try { const C = THREE.ShaderChunk, A = 'reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );', B = 'radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );', D = 'vec3 singleScattering = vec3( 0.0 );';
  if (C.lights_physical_pars_fragment.includes(A) && C.lights_fragment_maps.includes(B) && C.lights_physical_pars_fragment.includes(D)) {
    C.lights_physical_pars_fragment = '#if defined( STANDARD ) && !defined( USE_ROUGHNESSMAP ) && !defined( USE_METALNESSMAP )\n#define NW_ROUGH ( roughness >= 0.62 && metalness < 0.25 )\n#else\n#define NW_ROUGH false\n#endif\n' + C.lights_physical_pars_fragment.replace(A, 'if ( ! NW_ROUGH ) ' + A).replace(D, 'if ( NW_ROUGH ) { reflectedLight.indirectDiffuse += material.diffuseColor * irradiance * RECIPROCAL_PI; return; }\n\t' + D);
    C.lights_fragment_maps = C.lights_fragment_maps.replace(B, 'if ( ! NW_ROUGH ) ' + B); } } catch (e) {} }
let RESUME = null; try { if (localStorage.getItem('nw_safe') === '1') { localStorage.removeItem('nw_safe'); if (qMode === 'auto') qLevel = Math.max(qLevel, 3); RESUME = localStorage.getItem('nw_resume'); localStorage.removeItem('nw_resume'); } } catch (e) {}
function applyLite() {
  document.body.classList.toggle('lite', LITE);
  if (!LITE) return;
  HQ = false; post = null; sun.castShadow = false; renderer.shadowMap.enabled = false; sky.visible = false; scene.environment = null;
  camera.far = 260; camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio, LITE_W[liteLvl] / Math.max(320, innerWidth)));
  if (level) liteify(level.group); if (hero) liteify(hero.root); if (scarf) liteify(scarf.mesh); if (npc) liteify(npc.root);
  for (const e of (enemies && enemies.list) || []) { liteify(e.m.g); if (e.m.bodyM) e.m.bodyM = liteMat(e.m.bodyM); }
  lockLights(scene, true); qLabel(); buildLiteCull();
}
/* ⚡ (15.6) التبديل التلقائي وقت اللعب ما يعيد بناء الشيدرات أبداً: كان يجمّد اللعبة ٤–٦ ثواني كل مرة (من شكوى عبدالله «تعليق»).
   وقت اللعب نغيّر بس الأشياء الخفيفة (الدقة، التوهّج، حجم خريطة الظل). وتشغيل/طفي الظلال ونوعها والأنوار ينتظر شاشة التحميل الجاية. */
let qHeavyPending = false;
/* ⚡ (15.6) نجهّز الشيدرات قبل ما تحتاجها: أي شي جديد ينضاف (موديل يوصل من النت، البطل) نجهّزه مرة وحدة بدل ما يعلّق أول ما يطلع بالشاشة */
let warmT = 0;
/* ⚡ (15.7) بالجوال: الأشياء الصغيرة (حصى، ورد، أعشاب، قطع زينة أصغر من ~٣٥سم) ما ترمي ظل — ظلّها ما يبين، بس كانت تنرسم مرة ثانية بخريطة الظل */
function trimCasters(roots) { if (qLevel < 2 || !level) return; const sc = new THREE.Vector3(); for (const R of roots || [level.group]) R.traverse((o) => { if (!o.isMesh || !o.castShadow || o.isSkinnedMesh || o.userData.bigShadow) return; const g = o.geometry; if (!g) return; if (!g.boundingSphere) g.computeBoundingSphere(); o.getWorldScale(sc); if (g.boundingSphere.radius * Math.max(sc.x, sc.y, sc.z) < 0.35) o.castShadow = false; }); }
watchAdds(THREE);
function warmNow(r) { if (nap.on) return; try { const roots = r || newRoots(scene); if (!roots.length) return; if (LITE) for (const o of roots) liteify(o); /* 📺 (٨٨) اللي يوصل متأخر (شخصيات، موديلات) خفيف بعد */ trimCasters(roots); if (hero) gfxRim(hero.root, renderer, 9); warmLight(renderer, scene, camera, post && !VR.on ? post.rt : null, roots, started && !loading); lockLights(scene, false); } catch (e) {} }
function warmSoon() { clearTimeout(warmT); warmT = setTimeout(() => { warmNow(); /* ⚠️ مو compileAsync: يفحص بمؤقّت مواد ممكن تنحذف لو تغيّر العالم ← غلط isReady • ⚡ ١٨٫٣ نجهّز النسخة اللي فعلاً تنرسم (مع التوهّج = على صورة) */ }, 80); }
/* ⚡ ١٨٫٣ تجهيز كامل ورا شاشة التحميل: الشيدرات الصحيحة + ٦ نظرات مخفية حولك + ظل العالم كله مرة + رفع الصور، ونثبّت عدد الأنوار */
function warmAll() { if (!level) return null; const sk = skyPrep(); try { const r = warmFull({ renderer, scene, camera, target: post && !VR.on ? post.rt : null, sun, lightDir, center: player && player.pos, waterFog: level.waters && level.waters.length ? waterFog : null, rim: () => { if (hero) gfxRim(hero.root, renderer, 9); }, xr: VR.on }); lockLights(scene, true); window.__nwWarm = r; return r; } finally { skyDone(sk); } }
function applyQuality(i, live = false) {
  if (LITE) { liteLvl = Math.max(0, Math.min(LITE_W.length - 1, i)); applyLite(); qChanged = performance.now(); resize(); return; }
  qLevel = Math.max(0, Math.min(QL.length - 1, i)); const q = QL[qLevel];
  qPR(); bloomSamples = q.msaa;
  const wantShadow = q.shadow > 0, wantType = q.soft ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
  /* ⚡ ١٨٫٣ التوهّج كمان «ثقيل»: تشغيله/طفيه يغيّر نسخة كل الشيدرات (رسم على صورة ↔ على الشاشة) = إعادة بناء الكل. وقت اللعب ينتظر التحميل الجاي */
  const heavy = HQ !== q.bloom || sun.castShadow !== wantShadow || renderer.shadowMap.type !== wantType || (level && level.useLights !== undefined && level.useLights !== q.lights);
  if (live && heavy) { qHeavyPending = true; qHeavyDown = qLevel > qHeavyLvl; /* المؤجَّل يخفّف؟ (يسمح بتطبيقه بدري لو ثقيل مرة) */ }
  else if (heavy) {
    HQ = q.bloom; qHeavyPending = false; sun.castShadow = wantShadow; if (wantShadow) sun.shadow.mapSize.set(q.shadow, q.shadow);
    if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
    renderer.shadowMap.type = wantType;
    scene.traverse((o) => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => (m.needsUpdate = true)); });
    if (level) { level.useLights = q.lights; level.group.traverse((o) => { if (o.isPointLight) o.visible = q.lights; }); }
    lockLights(scene, true);
  }
  if (!(live && heavy)) qHeavyLvl = qLevel;
  /* حجم خريطة الظل يتغيّر بدون إعادة بناء */
  if (sun.castShadow && q.shadow > 0 && sun.shadow.mapSize.x !== q.shadow) { sun.shadow.mapSize.set(q.shadow, q.shadow); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  if (level && level.useLights === undefined) { level.useLights = q.lights; level.group.traverse((o) => { if (o.isPointLight) o.visible = q.lights; }); lockLights(scene, true); }
  qChanged = performance.now(); resize(); qLabel();
  if (qMode === 'ultra' && !LITE && started) { try { localStorage.setItem('nw_qstart', String(qLevel)); } catch (e) {} }
}
function qLabel() { const t = document.getElementById('pTVmode'); if (t) t.textContent = LITE ? `📺 وضع التلفزيون: شغّال (${LITE_W[liteLvl]}p${lock30 ? ' · ٣٠ إطار' : ''}) ▾` : '📺 وضع التلفزيون (للشاشات الضعيفة): طافي ▾'; const b = document.getElementById('pHQ'); if (LITE && b) { b.textContent = `🎮 ${Math.round(fpsAvg)} إطار`; return; } if (b && qMode === 'ultra') { b.textContent = `⚡ الجودة: فائق · دقة ${Math.round(dynS * 100)}٪ · ${Math.round(fpsAvg)} إطار ▾`; return; } if (b) b.textContent = `🎮 الجودة: ${qMode === 'auto' ? 'تلقائي (' + QL[qLevel].name + ')' : QL[qLevel].name} · ${Math.round(fpsAvg)} إطار ▾`; }
/* ⚡ الوضع الفائق: نحافظ على ٦٠ إطار بأعلى دقة ممكنة — إذا الجوال تعب ننزّل الدقة شوي بدون ما تحس، وإذا ارتاح نرفعها */
/* ⚡ (15.7) اختبار سريع بشاشة البداية: نقيس الفريمات وأنت تشوف الساحة، وننزّل المستوى قبل ما تبدأ لو الجوال ما يلحق.
   هنا التبديل الثقيل (الظلال/الأنوار) مسموح لأنك لسا ما بديت — وبعدها نجهّز الشيدرات. ونحفظ المستوى للمرة الجاية */
const bench = { t: 0, n: 0, done: false };
function titleBench() {
  if (bench.done) return; bench.t += 0.6; if (bench.t < 2.4) return; /* نترك أول ثانيتين (تحميل وتجهيز) */
  bench.n++; const since = performance.now() - qChanged;
  if (since < 1800) return;
  bench.low = fpsTrim < 42 ? (bench.low || 0) + 1 : 0; /* لازم قراءتين ورا بعض (تحميل ملف لحظي ما ينزّل المستوى على الفاضي) • ١٨٫٣ قياس مقصوص */
  if (bench.low >= 2 && qLevel < 4) { applyQuality(fpsTrim < 22 ? Math.min(4, qLevel + 2) : qLevel + 1); warmSoon(); bench.low = 0; }
  else if (fpsTrim >= 50 || bench.n > 14) { bench.done = true; }
  try { localStorage.setItem('nw_qstart', String(qLevel)); } catch (e) {}
}
let lowT = 0, heavyNow = false;
function ultraTick(w) {
  /* ⚡ (15.7) لو اللعب ثقيل مرة (أقل من ٣٥ فريم) لمدة ٦ ثواني والتخفيف الثقيل ينتظر: نطبّقه الحين مرة وحدة (تعليقة قصيرة أهون من بطء مستمر) • ١٨٫٣ بس لو المؤجَّل يخفّف */
  if (qHeavyPending && qHeavyDown && fpsTrim < 35 && !heavyNow) { lowT += w; if (lowT > 6) { heavyNow = true; lowT = 0; applyQuality(qLevel); warmSoon(); qCtl.reset(performance.now()); try { localStorage.setItem('nw_qstart', String(qLevel)); } catch (e) {} say('⚡ خفّفنا الرسم شوي عشان اللعبة تصير أنعم'); return; } } else lowT = 0;
  /* ⚡ ١٨٫٣ القرار من quality-ctl.js (قياس مقصوص + تخلّف + تجربة «هل نفع؟») بدل تغيير كل ٠٫٦ث */
  const st = qSt(false); st.miss = qFS.miss; const a = qCtl.tick(fpsTrim, w, st); if (a) qAct(a);
}
function qSt(covered) { const i = dynIdx(), minS = Math.max(0.55, 0.6 / basePR(qLevel)); return { now: performance.now(), i, minS, canDown: i < DYN.length - 1 && DYN[i + 1] >= minS - 1e-3, canUp: i > 0, lvlDown: qLevel < QL.length - 1, lvlUp: qLevel > 0, covered }; }
function setDyn(v) { if (Math.abs(v - dynS) < 1e-3) return; dynS = v; qChanged = performance.now(); qPR(); resize(); qLabel(); }
function qAct(a) {
  const st = qSt(false), i = st.i;
  if (a === 'down' || a === 'down2') { qPrev = dynS; let j = Math.min(DYN.length - 1, i + (a === 'down2' ? 2 : 1)); while (j > i + 1 && DYN[j] < st.minS - 1e-3) j--; setDyn(DYN[j]); }
  else if (a === 'revert') setDyn(qPrev); /* نزّلنا وما تحسّن شي = نرجّع الحدّة (الجهاز مو تعبان من الرسم) */
  else if (a === 'up') { qUp = [qLevel, dynS]; setDyn(DYN[i - 1]); }
  else if (a === 'undoUp') { if (!qUp) return; if (qUp[0] !== qLevel) { dynS = qUp[1]; applyQuality(qUp[0], true); } else setDyn(qUp[1]); qUp = null; } /* رفعنا وثقل = نرجع فوراً */
  else if (a === 'lvlDown' || a === 'lvlUp') { /* مستوى جديد بنفس الحدّة تقريباً (الفرق بالتوهّج/الظل)، وبعدها الدرجات ترفع/تنزل بهدوء */
    if (a === 'lvlUp') qUp = [qLevel, dynS];
    const old = renderer.getPixelRatio(), n = qLevel + (a === 'lvlDown' ? 1 : -1), b = basePR(n); let j = 0; while (j < DYN.length - 1 && DYN[j] * b > old * 1.04) j++; dynS = DYN[j]; applyQuality(n, true); }
}
function qTick(dt) {
  ftAcc += dt; ftN++; if (qN < qBuf.length) qBuf[qN++] = dt;
  if (ftAcc < (qMode === 'ultra' ? 0.6 : 1.2)) return;
  const w = ftAcc; fpsAvg = ftN / ftAcc; frameStats(qBuf, qN, qFS); fpsTrim = qFS.fps; ftAcc = 0; ftN = 0; qN = 0;
  if (qMode === 'ultra' && !started && !LITE && !document.hidden) { titleBench(); return; }
  if (qMode === 'ultra') {
    if (!started || document.hidden || LITE) return;
    /* ⚡ ١٨٫٣ الشاشة مغطاة (استراحة/تحميل): نرفع الدقة اللي استاهلها الجهاز هنا بدل وسط اللعب، والتحميل يصفّر القياس */
    if (paused || loading) { const st = qSt(true); if (qCtl.earned(st)) { qCtl.took(st.now); if (st.canUp) qAct('up'); else qAct('lvlUp'); } if (loading) qCtl.reset(st.now); return; }
    ultraTick(w); return;
  }
  if (qMode !== 'auto' || !started || paused || document.hidden) return;
  const since = performance.now() - qChanged;
  if (LITE) {
    // prefer a steady 60 at a lower internal resolution; if even that fails, lock to a steady 30
    if (since < 2500) return;
    if (!lock30) { if (fpsAvg < 50) { if (liteLvl < 3) applyQuality(liteLvl + 1); else { lock30 = true; qLabel(); } } else if (fpsAvg > 59 && liteLvl > 0 && since > 9000) applyQuality(liteLvl - 1); }
    else if (fpsAvg < 55 && liteLvl < LITE_W.length - 1) applyQuality(liteLvl + 1);
    return;
  }
  if (fpsTrim < 50 && qLevel < QL.length - 1 && since > 2500) { qBlock[qLevel - 1] = performance.now(); applyQuality(qLevel + 1, true); }
  else if (fpsTrim > 58 && qLevel > 0 && since > 7000 && !(performance.now() - (qBlock[qLevel - 1] || -1e9) < 30000)) applyQuality(qLevel - 1, true);
}
function freezeStatic(root) { root.traverse((o) => { if (o.userData.dyn) return; o.updateMatrix(); o.matrixAutoUpdate = false; }); root.updateMatrixWorld(true); }
/* ⚡ ١٨٫٣ مواد التوهّج تنبني مرة وحدة وتنعاد (كانت تنبني جديدة مع كل تغيير دقة وما تنحذف)، ولو الحجم نفسه ما نعيد حجز الصور أبداً */
let postM = null;
function makePost() {
  const pr = renderer.getPixelRatio(), w = Math.max(2, Math.floor(innerWidth * pr)), h = Math.max(2, Math.floor(innerHeight * pr)), key = w + 'x' + h + ':' + bloomSamples;
  if (post && HQ && post.key === key) { postGrade(); applySat(); return; }
  if (post) { post.rt.dispose(); post.lv.forEach((l) => l.forEach((r) => r.dispose())); post = null; }
  if (!HQ) { applySat(); return; }
  try {
    const o = { type: THREE.HalfFloatType };
    const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: bloomSamples });
    const lv = [4, 8, 16, 32].map((d) => [new THREE.WebGLRenderTarget(Math.max(1, (w / d) | 0), Math.max(1, (h / d) | 0), o), new THREE.WebGLRenderTarget(Math.max(1, (w / d) | 0), Math.max(1, (h / d) | 0), o)]);
    if (postM) { const U = postM.comp.uniforms; U.tex.value = rt.texture; U.b0.value = lv[0][0].texture; U.b1.value = lv[1][0].texture; U.b2.value = lv[2][0].texture; U.b3.value = lv[3][0].texture; post = { rt, lv, ...postM, key }; postGrade(); applySat(); return; }
    const vs = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
    const mk = (fs, u) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: fs, depthTest: false, depthWrite: false });
    const bright = mk('uniform sampler2D tex;varying vec2 vUv;void main(){vec3 c=texture2D(tex,vUv).rgb;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(1.,2.2,l),1.);}', { tex: { value: null } });
    bright.toneMapped = false;
    const blur = mk('uniform sampler2D tex;uniform vec2 dir;varying vec2 vUv;void main(){vec3 c=texture2D(tex,vUv).rgb*.227;c+=texture2D(tex,vUv+dir*1.385).rgb*.316;c+=texture2D(tex,vUv-dir*1.385).rgb*.316;c+=texture2D(tex,vUv+dir*3.23).rgb*.07;c+=texture2D(tex,vUv-dir*3.23).rgb*.07;gl_FragColor=vec4(c,1.);}', { tex: { value: null }, dir: { value: new THREE.Vector2() } });
    blur.toneMapped = false;
    const comp = gfxComp(mk('uniform sampler2D tex,b0,b1,b2,b3;uniform float k,sat,con,rays;uniform vec2 sunUV;uniform vec3 tint;varying vec2 vUv;void main(){vec3 c=texture2D(tex,vUv).rgb+k*(texture2D(b0,vUv).rgb*.5+texture2D(b1,vUv).rgb*.4+texture2D(b2,vUv).rgb*.35+texture2D(b3,vUv).rgb*.3);if(rays>0.){vec2 dl=(vUv-sunUV)*.04;vec2 u=vUv;float w=1.;vec3 r=vec3(0.);for(int i=0;i<24;i++){u-=dl;r+=texture2D(b1,u).rgb*w;w*=.93;}c+=r*rays*.09;}float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,sat);c=(c-.18)*con+.18;c*=tint;gl_FragColor=vec4(max(c,0.),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
      { tex: { value: rt.texture }, b0: { value: lv[0][0].texture }, b1: { value: lv[1][0].texture }, b2: { value: lv[2][0].texture }, b3: { value: lv[3][0].texture }, k: { value: 0.9 }, rays: { value: 0 }, sunUV: { value: new THREE.Vector2(0.5, 0.8) }, sat: { value: (GRADE || DEF_GRADE).sat }, con: { value: (GRADE || DEF_GRADE).con }, tint: { value: new THREE.Color(...(GRADE || DEF_GRADE).tint) } }));
    const qs = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; qs.add(quad);
    postM = { bright, blur, comp, qs, quad, qc: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1) }; post = { rt, lv, ...postM, key };
  } catch (e) { post = null; }
  applySat();
}
function postGrade() { const g = GRADE || DEF_GRADE, U = post.comp.uniforms; U.sat.value = g.sat; U.con.value = g.con; U.tint.value.setRGB(...g.tint); }
/* 🎨 عالم يتحكم بتشبّع الألوان (وادي الفصول): بالتدريج لو موجود، وإلا فلتر خفيف على الشاشة — ويرجع يتطبّق لو تغيّرت الجودة */
var SAT_NOW = null;
function applySat() { const el = renderer.domElement, s = SAT_NOW; if (s == null) { el.style.filter = ''; return; } if (post && post.comp) { if (!otherCfg) post.comp.uniforms.sat.value = s; el.style.filter = ''; } else el.style.filter = Math.abs(s - 1) > 0.02 ? 'saturate(' + s.toFixed(2) + ')' : ''; }
const _sunP = new V();
function pass(m, target) { post.quad.material = m; renderer.setRenderTarget(target); renderer.render(post.qs, post.qc); }
/* ⚡ (15.7) السما: كانت تنحسب بمعادلات ثقيلة لكل بكسل كل فريم (~١٧٪ من الرسم) وهي ما تتغيّر تقريباً.
   الحين نرسمها مرة بصورة مكعّبة (٥١٢) ونعيدها بس لما الشمس/الجو يتغيّر — وجه واحد كل فريم عشان ما فيه ولا تقطيعة. نفس الشكل بالضبط */
const skyC = { rt: null, cam: null, sc: null, key: null, face: 6, t: -1e9 };
function skyVals() { const u = sky.material.uniforms, s = u.sunPosition.value; return [s.x, s.y, s.z, u.turbidity.value, u.rayleigh.value, u.mieCoefficient.value * 100, u.mieDirectionalG.value]; }
function skyPrep() {
  if (!sky.visible || scene.background || LITE || skyC.off) return false;
  try {
    if (!skyC.rt) { skyC.rt = new THREE.WebGLCubeRenderTarget(512, { type: THREE.HalfFloatType, generateMipmaps: false }); skyC.sc = new THREE.Scene(); const m = new THREE.Mesh(sky.geometry, sky.material); m.scale.setScalar(1500); m.frustumCulled = false; skyC.cam = new THREE.CubeCamera(1, 4000, skyC.rt); skyC.sc.add(m, skyC.cam); }
    const v = skyVals(), now = performance.now(); let d = skyC.key ? 0 : 9; if (skyC.key) for (let i = 0; i < v.length; i++) d = Math.max(d, Math.abs(v[i] - skyC.key[i]) / (i < 3 ? 1 : Math.max(0.05, Math.abs(skyC.key[i]))));
    if (d > 0.08) { skyC.key = v; skyC.cam.update(renderer, skyC.sc); skyC.face = 6; skyC.t = now; } /* تغيّر كبير (عالم جديد/طقس): كل الأوجه مرة وحدة */
    else if (d > 0.0005 && skyC.face >= 6 && now - skyC.t > 500) { skyC.key = v; skyC.face = 0; skyC.t = now; }
    if (skyC.face < 6) { const rt0 = renderer.getRenderTarget(), xe = renderer.xr.enabled; renderer.xr.enabled = false; renderer.setRenderTarget(skyC.rt, skyC.face); renderer.render(skyC.sc, skyC.cam.children[skyC.face]); renderer.xr.enabled = xe; renderer.setRenderTarget(rt0); skyC.face++; }
    sky.visible = false; scene.background = skyC.rt.texture; return true;
  } catch (e) { return false; }
}
function skyDone(on) { if (on) { sky.visible = true; scene.background = null; } }
function renderFrame() { const sk = skyPrep(); try { renderFrame0(); } finally { skyDone(sk); } }
function renderFrame0() {
  if (VR.draw) { VR.draw(); return; } /* 🥽 نظارة الجوال: صورة لكل عين */
  if (!post || VR.on) { if (!VR.on) renderer.setRenderTarget(null); renderer.render(scene, camera); return; } /* 🥽 بالنظارة: بدون توهّج (أسرع)، ونرسم على إطار النظارة نفسه */
  /* ☀️ أشعة النور (العوالم اللي فيها cfg.rays): وين الشمس على الشاشة، وتخف لما تطلع برا الصورة */
  if (post.comp.uniforms.rays) { let r = 0; const want = cfg && cfg.rays && !(effCfg && effCfg.night) ? cfg.rays : 0;
    if (want) { _sunP.copy(sky.material.uniforms.sunPosition.value).normalize(); const up = _sunP.y; _sunP.multiplyScalar(1000).add(camera.position).project(camera);
      if (_sunP.z < 1 && up > 0.02) { const off = Math.max(Math.abs(_sunP.x), Math.abs(_sunP.y)); r = want * Math.max(0, 1 - Math.max(0, off - 1) / 0.8) * Math.min(1, up * 6) * (1 - (level && level.night || 0)); post.comp.uniforms.sunUV.value.set(_sunP.x * 0.5 + 0.5, _sunP.y * 0.5 + 0.5); } }
    post.comp.uniforms.rays.value = r; }
  renderer.setRenderTarget(post.rt); renderer.render(scene, camera);
  post.bright.uniforms.tex.value = post.rt.texture; pass(post.bright, post.lv[0][0]);
  for (let i = 0; i < post.lv.length; i++) {
    const [a, b] = post.lv[i], src = i === 0 ? a.texture : post.lv[i - 1][0].texture;
    post.blur.uniforms.tex.value = src; post.blur.uniforms.dir.value.set(1 / a.width, 0); pass(post.blur, b);
    post.blur.uniforms.tex.value = b.texture; post.blur.uniforms.dir.value.set(0, 1 / a.height); pass(post.blur, a);
  }
  pass(post.comp, null);
}
var sprintFov = 0;
const _rz = new THREE.Vector2();
function resize() { const w = innerWidth, h = innerHeight; renderer.getSize(_rz); if (_rz.x !== w || _rz.y !== h) renderer.setSize(w, h, false); camera.aspect = VR.phone ? 1.2 : w / h; camera.fov = VR.phone ? 100 : w < h ? 72 : 62; sprintFov = 0; camera.updateProjectionMatrix(); makePost(); sparks.mat.uniforms.scale.value = dust.mat.uniforms.scale.value = motes.mat.uniforms.scale.value = h * 0.6 * renderer.getPixelRatio(); }

const sparks = new Particles(900, true), dust = new Particles(400, false), motes = new Particles(500, true);
scene.add(sparks.points, dust.points, motes.points);
const sfx = new Sound();
const weather = new Weather(scene); let effCfg = null;
const ambFor = () => {
  let k = weather.custom && weather.wx !== 'auto' ? weather.amb(AMB[cfg.id] || 'breeze') : (AMB[cfg.id] || 'breeze');
  if (k === 'breeze' && effCfg && effCfg.night) k = 'night'; /* 🌙 بالليل صراصير مو عصافير */
  if (k === 'rain' && cfg.id === 'w8') k = 'cityrain'; /* 🌃 مطر المدينة: سيارات ورا المطر */
  if (k === 'breeze' && cfg.ship) k = 'sea'; /* 🚢 السفينة والجو هادي: موج */
  return k;
};
const SURF = { w22: 'conc', w21: 'grass', w20: 'conc', w19: 'conc', hub: 'conc', w1: 'conc', w2: 'grass', w3: 'snow', w4: 'conc', w5: 'conc', w6: 'conc', w7: 'metal', w8: 'conc', w9: 'conc', w10: 'wood', w11: 'snow', w12: 'grass', w13: 'grass', w14: 'conc', w15: 'grass', w16: 'conc', w17: 'snow', w18: 'conc' };
const AMB = { w22: 'night', w21: 'night', w20: 'dream', w19: 'clock', hub: 'breeze', w1: 'breeze', w2: 'wind', w3: 'wind', w4: 'breeze', w5: 'night', w6: 'fire', w7: 'storm', w8: 'city', w9: 'wind', w10: 'sea', w11: 'wind', w12: 'wind', w13: 'breeze', w14: 'cave', w15: 'breeze', w16: 'city', w17: 'wind', w18: 'wind' };
const ROOM = { w5: 0.2, w7: 0.12, w1: 0.12, w14: 0.38 };
/* (٩١) شريط المتصفح يطلع ويختفي = أوامر تغيير حجم ورا بعض، وكل وحدة تحجز صور الرسم من جديد. ننتظر تهدأ، ونغيّر بنفس لحظة الرسم (ما تومض الشاشة) */
let rzAt = 0; addEventListener('resize', () => { rzAt = performance.now() + (VR.on || VR.phone ? 0 : 90); }); resize(); /* ⚡ ١٨٫٣ الميزانية تتبع حجم الشاشة (تقسيم الشاشة/تدوير) */

/* ---------------- game object shared with modules ---------------- */
let skin = null; let cars = null; let level = null, player, enemies, hero, scarf, trail, npc = null, worldId = 'hub';
let shakeAmt = 0, stopT = 0, fading = false, startTime = 0, worldFalls = 0;
var calm = null, PARK = null; /* 🌿 «تأمّل»: المفتاح calm.on، وPARK = لعبك المركون كامل لين ترجع له */
const G = {
  get sparks() { return sparks; }, // ✨ شرار للعوالم (انفجارات البركان)
  scene, sfx, atmo: { sun, hemi, get sky() { return sky; }, sunDir, lightDir, renderer, get scene() { return scene; } },
  get level() { return level; },
  get calm() { return !!(calm && calm.on); }, /* 🌿 «تأمّل»: بدون ضرر ولا أعداء ولا رسايل */
  get enemies() { return enemies; },
  get player() { return player; },
  fx: { emit: (p, o) => sparks.emit(p, o) },
  shake: (a) => { shakeAmt = Math.max(shakeAmt, a); if (a > 0.25) hap.hit(Math.min(1, 0.35 + a)); else if (a > 0.08) hap.soft(); },
  hitstop: (t) => { stopT = Math.max(stopT, t); },
  get sightMul() { return weather.sightMul * (G.mods.sight || 1) * (CHEAT.on ? 1.5 : 1) * ((level && level.sightK) || 1); },
  get cheat() { return CHEAT; },
  /* 🕊️ الطيران مسموح بالعوالم المفتوحة (cfg.fly) أو بكلمة السر «طير» */
  flyOK: () => !!((cfg && cfg.fly) || CHEAT.fly),
  wind: (p) => (level && level.wind ? level.wind(p) : null),
  glideOK: () => G.flyOK(), /* 🪂 60.7 */
  ropeTarget: () => (level && level.ropeTarget && player ? level.ropeTarget(player.pos, player.yaw, cam.yaw) : null),
  onGlide: (on) => { document.body.classList.toggle('m-glide', on); if (on) sfx.noise && sfx.noise(0.4, 900, 0.5, 0.08, 'bandpass'); },
  flyMul: () => (level && level.flyMul) || 1,
  gravK: () => (level && level.gravK && player ? level.gravK(player.pos) : 1), /* 🔴 60.5: ١ = عادي */ /* 🌬️ تيارات الهوا (60.3): ترجع متجه دفع م/ث أو null */
  flyGold: () => !!SAVE.skyGold, /* 🌟 جمعت كل ريش السما = أثر ذهبي وأنت طاير */
  onFly: (on) => { document.body.classList.toggle('m-fly', on); if (on) { sfx.noise && sfx.noise(0.5, 700, 0.6, 0.1, 'bandpass'); if (level && level.onFly) level.onFly(); } },
  get spdMul() { return (VIS.spd || 0.7) * ((level && level.survSpeed) || 1); },
  mods: {},
  dust: (p, n) => dust.emit(new V(p.x, p.y + 0.1, p.z), { color: 0xd9c8aa, count: n, speed: 2.2, life: 0.6, size: 0.55, grav: -0.8, drag: 3, spread: 0.5, up: 0.4 }),
  flashHurt: () => { if (level) level.hits = (level.hits || 0) + 1; if (cfg && cfg.battle) G.charge.addRage(6); sendTV({ vib: [70, 40, 70] }); const f = $('#hurt'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); },
  hud: () => hudUpdate(),
  onFall: () => (G.calm ? calm.fall() : respawn('fall')),
  onDeath: () => { if (level && level.onPlayerDown && level.onPlayerDown()) return; respawn('death'); }, // 🌸 بالوادي: تطيح على الأرض أول
  onCrowdHit: () => G.charge && G.charge.addRage(0.9),
  onBattleLost: () => { banner('💀 سقط القائد', 'نعيد المعركة…'); setTimeout(() => goWorld(cfg.id, null), 4500); },
  onCrowdKO: (n, x, z) => { if (x !== undefined && G.bases) G.bases.onKO(x, z); if (n % 10 === 0) addCoins(2, player.pos); if (n % 40 === 0 && player.hp < player.maxHp) { player.hp++; hudUpdate(); say('❤️ ' + n + ' قتيل! رجع لك قلب'); } if (n === 100 || n === 250 || n === 500 || n === 1000) { banner('⚔️ ' + n + ' قتيل!', n >= 1000 ? 'أسطورة الميدان' : 'الجيش يهابك'); sfx.win(); } },
  onEnemyKilled: (e) => { G.hitstop(0.08); addCoins(e.boss ? 150 : e.big ? 20 : e.archer ? 8 : e.guard ? 6 : 5, e.pos); if (Math.random() < (player.hp <= 1 ? 0.45 : 0.18)) enemies.dropHeart(e.pos); },
  dropItem: (forced) => dropItem(forced),
  liteify: (r) => liteify(r), liteMat: (m) => liteMat(m),
  upg: {},
  waterAt: (p) => { if (!level || !level.waters) return null; for (const W of level.waters) if (p.x > W.x0 && p.x < W.x1 && p.z > W.z0 && p.z < W.z1 && p.y > W.y0 - 1 && p.y < W.y1 + 0.5) return W; return null; },
  splash: (p) => { sfx.noise(0.35, 900, 0.6, 0.22, 'bandpass', 0, 300); sparks.emit(p, { color: 0xd8f6ff, count: 26, speed: 4, up: 1.5, life: 0.6, size: 0.25, grav: 9 }); },
  playerHidden: () => { if (player.inLocker) return 'locker'; if (!level.shadows) return false; const p = player.pos, hs = Math.hypot(player.vel.x, player.vel.z); return hs < 4.8 && level.shadows.some((z) => p.x > z.x0 && p.x < z.x1 && p.z > z.z0 && p.z < z.z1 && Math.abs(p.y - z.y) < 0.6); },
  onAlarm: () => { level.alarms = (level.alarms || 0) + 1; sfx.tone(880, 660, 0.25, 'square', 0.12); sfx.tone(880, 660, 0.25, 'square', 0.12, 0.3); if (level.alarms <= 3) say('🚨 انكشفت! الحارس شافك — حاربه أو اهرب للظل.'); },
  onRadio: (e) => { sfx.voice(Math.random() < 0.5 ? 'call_for_backup' : 'cover_me', e.pos); stealth.radioDone(e); },
  tryGrab: () => stealth.tryGrab(),
  onHeard: (e) => { if (Math.random() < 0.7) sfx.speak(['مين هناك؟', 'سمعت شي…', 'وش هالصوت؟', 'فيه أحد؟'][Math.floor(Math.random() * 4)], { pitch: 0.7, vol: Math.max(0.25, 1 - e.pos.distanceTo(player.pos) / 30) }); },
  onEdgeHang: () => { if (!level._edgeTip) { level._edgeTip = true; say('🧗 متعلّق برّا السفينة — الحراس ما يشوفونك! تحرّك يمين/يسار على طول الحافة، واقفز (أو ادفع للجدار) عشان تطلع.'); } },
  say: (t) => say(t), guide: (g) => guide(g), setPaused: (v) => { paused = !!v; },
  demo: null, get cam() { return cam; }, tp: (pos, yaw) => { player.spawn(pos.clone(), yaw); player.vel.set(0, 0, 0); cam.yaw = yaw; scarf.init = false; }, go: (id) => goWorld(id, worldId),
  persist: () => persist(), banner: (a, b) => banner(a, b), addCoins: (n, at) => addCoins(n, at), noiseLv: () => stealth.noiseLv || 0,
  flashScreen: (c) => { const f = $('#osFlash'); if (!f) return; f.style.background = c; f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); },
  setOther: (on) => { // 🌀 أجواء الجانب الآخر: ضباب أحمر غامق، بدون شمس، ألوان ميتة
    if (on) { const c = { ...effCfg, sky: { ...effCfg.sky, elev: -6, turb: 18 }, fog: [0x2a0c18, 0.032], sun: [0xa04050, 0.5], hemi: [0x6a2a44, 0x120408, 0.9], storm: true, night: true }; applyAtmo(c); otherCfg = c; GRADE = OTHER_GRADE; const v = $('#grade'); if (v) { v.style.setProperty('--mood', OTHER_GRADE.mood); v.style.setProperty('--vig', OTHER_GRADE.vig); } if (post && post.comp) { post.comp.uniforms.sat.value = OTHER_GRADE.sat; post.comp.uniforms.con.value = OTHER_GRADE.con; post.comp.uniforms.tint.value.setRGB(...OTHER_GRADE.tint); } if (level.rainMesh) level.rainMesh.visible = false; }
    else { otherCfg = null; applyAtmo(effCfg); applyGrade(cfg.id); nativeWx(); sfx.amb(ambFor()); }
    document.body.classList.toggle('otherside', on);
  },
  onCaptainDown: (e, how) => captainDown(e, how),
  disguised: () => stealth.disguisedInfo(),
  onSpotted: (e, search) => { sfx.tone(980, 980, 0.18, 'square', 0.08); if (Math.random() < 0.55) sfx.voice(['look_out', 'target_engaged', 'watch_my_back'][Math.floor(Math.random() * 3)], e.pos); else sfx.speak(['وقف! مين أنت؟!', 'هناك! شفته!', 'دخيل!'][Math.floor(Math.random() * 3)], { pitch: 0.7 }); stealth.spotted(e, search); },
  onBodyFound: (e) => { sfx.speak('في واحد طايح هنا!', { pitch: 0.7 }); sfx.voice('medic', e && e.pos); stealth.bodyFound(); },
  onGuardWoke: () => stealth.guardWoke(),
  onGuardSlept: (e) => { if (!e.sleptOnce) { e.sleptOnce = true; addCoins(4, e.pos); } },
  onTakedown: (e) => { level.takedowns = (level.takedowns || 0) + 1; sfx.tone(300, 120, 0.3, 'triangle', 0.15); sparks.emit(e.pos.clone().add(new V(0, 1.2, 0)), { color: 0xa78bfa, count: 30, speed: 4, life: 0.6 }); if (level.takedowns <= 2) say('🤫 ضربة صامتة! محد سمع شي.'); },
  onBossPhase: (ph) => { G.shake(0.5); say(ph === 2 ? '🔥 العملاق عصّب! صار يرمي كرات نار — ردّها عليه بالسيف!' : '🌋 المرحلة الأخيرة! يستدعي ظلال — ركّز وخلّصه!'); },
};
/* ---------- economy: coins are earned, upgrades are bought (nothing comes free) ---------- */
const SHOP = [
  { key: 'hearts', name: 'قلب إضافي ❤', desc: 'قلب زيادة بشريط حياتك', prices: [80, 160, 280, 450, 700] },
  { key: 'dmg', name: 'سيف أقوى 🔥', desc: '+١ ضرر لكل ضربة', prices: [220, 550] },
  { key: 'spin', name: 'الضربة الدوّامة ✴️', desc: 'زر ✴️ (أو L): لفّة سيف تضرب كل اللي حولك', prices: [250] },
  { key: 'dash', name: 'الاندفاع الجوي 💨', desc: 'وأنت في الهوا اضغط تدحرج = تندفع لقدّام', prices: [300] },
  { key: 'bolt', name: 'شحن البرق ⚡', desc: 'الدوّامة تشحن بنص الوقت', prices: [420], need: 'spin' },
  { key: 'darts', name: 'جعبة أسهم أكبر 🎯', desc: '+٤ أسهم مسدس و+٢ قنّاصة', prices: [120, 260] },
];
if (SAVE.coins == null) SAVE.coins = SAVE.shards.length * 15;
SAVE.upg = Object.assign({ hearts: 0, dmg: 0, spin: 0, dash: 0, bolt: 0, darts: 0 }, SAVE.upg || {});
const BASE_HP = 3;
function computeUpg() {
  const u = SAVE.upg;
  G.mods = charOf(SAVE.char).mods;
  Object.assign(G.upg, { spin: u.spin > 0, fire: u.dmg > 0, dash: u.dash > 0, fastSpin: u.bolt > 0, dmg: u.dmg + (G.mods.dmg || 0), hearts: u.hearts, darts: u.darts });
  if (player) { player.maxHp = Math.max(1, heroic.hearts(BASE_HP + u.hearts + (G.mods.hp || 0))); player.hp = Math.min(player.hp, player.maxHp); }
  if (trail) trail.c.setHex(G.upg.fastSpin ? 0x7df9ff : G.upg.fire ? 0xffa040 : 0x9be7ff);
  if (hero) hero.sword.traverse((o) => { if (o.material && o.material.color && o.geometry && o.geometry.parameters && o.geometry.parameters.depth > 0.8) { o.material.emissive && o.material.emissive.setHex(G.upg.fastSpin ? 0x0891b2 : G.upg.fire ? 0xc2410c : 0x000000); if (o.material.emissive) o.material.emissiveIntensity = 0.8; } });
  const sp = document.getElementById('spBtn'); if (sp) sp.dataset.v = ''; // يتحدّث كل فريم حسب الأداة/الدوّامة
}
function addCoins(n, at) {
  if (!n || G.calm) return; SAVE.coins = Math.max(0, (SAVE.coins || 0) + n); persist(); hudUpdate();
  if (n > 0) { sfx.coin(); if (at) sparks.emit(at.clone().add(new V(0, 1.2, 0)), { color: 0xffd23f, count: Math.min(30, 6 + n), speed: 3, up: 1.5, life: 0.6, size: 0.22, grav: 5 }); }
  const c = $('#coins'); c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop');
}
function renderShop() {
  const u = SAVE.upg;
  $('#upgList').innerHTML = `<div class="shopHead">🪙 عندك ${SAVE.coins} عملة — تجمعها من الأعداء والشظايا وإنهاء العوالم</div>` + SHOP.map((it) => {
    const lv = u[it.key] | 0, price = it.prices[lv], max = price == null, locked = it.need && !(u[it.need] > 0);
    const tag = it.prices.length > 1 ? ` (${lv}/${it.prices.length})` : lv ? ' ✅' : '';
    return `<div class="u ${lv ? 'on' : ''}"><b>${it.name}${tag}</b><span>${it.desc}</span>${max ? '<em>✅ مكتمل</em>' : locked ? '<em>🔒 يحتاج الدوّامة أول</em>' : `<button class="buy" data-k="${it.key}" ${SAVE.coins < price ? 'data-poor="1"' : ''}>اشترِ — ${price} 🪙</button>`}</div>`;
  }).join('');
  $('#upgList').querySelectorAll('.buy').forEach((b) => (b.onclick = () => buy(b.dataset.k)));
}
function buy(key) {
  const it = SHOP.find((x) => x.key === key), lv = SAVE.upg[key] | 0, price = it.prices[lv];
  if (price == null) return;
  if (SAVE.coins < price) { say(`🪙 تحتاج ${price - SAVE.coins} عملة زيادة — حارب واجمع الشظايا!`); sfx.tone(200, 150, 0.2, 'square', 0.08); return; }
  SAVE.coins -= price; SAVE.upg[key] = lv + 1; computeUpg(); if (key === 'hearts') player.hp = Math.min(player.maxHp, player.hp + 1);
  persist(); hudUpdate(); renderShop(); sfx.win(); say('🎁 اشتريت: ' + it.name);
}
hero = buildHero('ninja'); scene.add(hero.root); applyChar(hero, SAVE.char); dressDrawn(hero);
/* 🌑 ظل ناعم تحت القدمين: البطل «واقف» على الأرض مو طاير */
const blob = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(0,0,0,.55)'); r.addColorStop(0.55, 'rgba(0,0,0,.25)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.rotation.x = -Math.PI / 2; m.renderOrder = 2; m.userData.dyn = true; scene.add(m); return m; })();
let blobY = 0;
player = new Player(G, hero); enemies = new Enemies(G); cars = new Cars(G); G.crowd = new Crowd(G, scene); G.charge = new BattleCombat(G); G.bases = new Bases(G, scene); G.officers = new Officers(G, scene); G.other = new OtherSide(G, scene); trackEnemies(enemies);
skin = null; scarf = new Scarf(scene, 0xdc2626); trail = new Trail(scene, 0x9be7ff);

/* ---------------- worlds ---------------- */
function applyAtmo(c) {
  gfxAtmo(c, sky, skyC); /* ☁️ غيوم السما لكل عالم */
  const u = sky.material.uniforms; u.turbidity.value = c.sky.turb; u.rayleigh.value = c.sky.ray; u.mieCoefficient.value = c.sky.mie; u.mieDirectionalG.value = c.sky.mieG;
  sunDir.setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - c.sky.elev), THREE.MathUtils.degToRad(c.sky.azim)); u.sunPosition.value.copy(sunDir);
  lightDir.setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - Math.max(c.sky.elev, 38)), THREE.MathUtils.degToRad(c.sky.azim));
  renderer.toneMappingExposure = c.exposure; scene.fog = new THREE.FogExp2(c.fog[0], c.fog[1]);
  sun.color.set(c.sun[0]); sun.intensity = c.sun[1]; hemi.color.set(c.hemi[0]); hemi.groundColor.set(c.hemi[1]); hemi.intensity = c.hemi[2];
  const es = new THREE.Scene(), s2 = new Sky(); s2.scale.setScalar(1000); for (const k in u) if (s2.material.uniforms[k]) s2.material.uniforms[k].value = u[k].value.clone ? u[k].value.clone() : u[k].value;
  es.add(s2); if (envRT) envRT.dispose(); envRT = pmrem.fromScene(es, 0.02); scene.environment = LITE ? null : envRT.texture; if (LITE || c.cave) { sky.visible = false; scene.background = new THREE.Color(c.fog[0]); } else { sky.visible = true; scene.background = null; } /* 🕳️ الكهف: بدون سما */ s2.geometry.dispose(); s2.material.dispose();
}
/* 🎬 تدريج الألوان السينمائي لكل عالم: تشبّع، تباين، لون مزاج + ظل أطراف الشاشة */
const GRADES = {
  hub: { sat: 1.12, con: 1.06, tint: [1.03, 1.0, 0.95], mood: 'rgba(255,190,120,.10)', vig: .38 }, w1: { sat: 1.1, con: 1.08, tint: [1.05, 0.99, 0.9], mood: 'rgba(255,170,80,.12)', vig: .45 },
  w2: { sat: 1.15, con: 1.04, tint: [0.97, 1.0, 1.05], mood: 'rgba(140,200,255,.10)', vig: .3 }, w3: { sat: 1.12, con: 1.08, tint: [1.05, 1.0, 0.9], mood: 'rgba(255,160,60,.08)', vig: .4 },
  w4: { sat: 1.1, con: 1.05, tint: [0.9, 1.0, 1.06], mood: 'rgba(40,180,200,.14)', vig: .5 }, w5: { sat: 0.95, con: 1.1, tint: [0.9, 0.95, 1.1], mood: 'rgba(60,80,200,.14)', vig: .55 },
  w6: { sat: 1.18, con: 1.1, tint: [1.1, 0.95, 0.85], mood: 'rgba(255,80,20,.14)', vig: .5 }, w7: { sat: 0.88, con: 1.1, tint: [0.93, 1.0, 1.04], mood: 'rgba(60,120,140,.14)', vig: .5 },
  w8: { sat: 1.25, con: 1.08, tint: [1.04, 0.96, 1.06], mood: 'rgba(220,60,200,.06)', vig: .45 }, w9: { sat: 1.15, con: 1.06, tint: [1.08, 0.98, 0.9], mood: 'rgba(255,130,90,.14)', vig: .4 },
  w10: { sat: 1.18, con: 1.04, tint: [0.92, 1.02, 1.05], mood: 'rgba(40,200,190,.12)', vig: .45 }, w11: { sat: 0.92, con: 1.06, tint: [0.95, 1.0, 1.08], mood: 'rgba(170,210,255,.12)', vig: .35 },
  w13: { sat: 1.02, con: 1.07, tint: [1.03, 1.0, 0.95], mood: 'rgba(255,210,160,.05)', vig: .34 }, /* 🎨 ٥٩: دافي وسينمائي */
  w12: { sat: 1.1, con: 1.08, tint: [1.03, 0.99, 0.95], mood: 'rgba(200,90,50,.05)', vig: .45 },
  w14: { sat: 1.15, con: 1.12, tint: [0.92, 1.0, 1.08], mood: 'rgba(20,160,200,.10)', vig: .62 },
  w16: { sat: 1.06, con: 1.03, tint: [1.02, 1.0, 0.97], mood: 'rgba(255,230,190,.04)', vig: .22 },
  w17: { sat: 1.08, con: 1.05, tint: [1.04, 1.0, 0.94], mood: 'rgba(255,200,140,.05)', vig: .24 },
  w18: { sat: 1.12, con: 1.09, tint: [1.06, 0.98, 0.93], mood: 'rgba(255,110,60,.08)', vig: .44 },
  w19: { sat: 1.1, con: 1.06, tint: [1.05, 0.99, 0.93], mood: 'rgba(255,190,110,.07)', vig: .34 }, /* 🕰️ غروب ذهبي دافي */
  w20: { sat: 1.05, con: 1.04, tint: [1.02, 0.97, 1.06], mood: 'rgba(190,150,255,.07)', vig: .32 }, /* 🙃 ليل حلم بنفسجي وردي */
  w22: { sat: 1.1, con: 1.05, tint: [1.02, 0.98, 1.06], mood: 'rgba(196,181,253,.07)', vig: .34 }, /* 🌌 فراغ نجوم بنفسجي وذهبي */
  w21: { sat: 1.08, con: 1.06, tint: [0.95, 1.0, 1.07], mood: 'rgba(103,232,249,.06)', vig: .36 }, /* 🌙 ليل غابة أزرق فيروزي */
  w15: { sat: 0.3, con: 1.04, tint: [1.0, 1.0, 1.0], mood: 'rgba(210,225,255,.05)', vig: .3 },
};
var GRADE = GRADES.hub; const OTHER_GRADE = { sat: 0.55, con: 1.18, tint: [1.12, 0.86, 0.92], mood: 'rgba(120,10,40,.22)', vig: .75 }; let otherCfg = null;
function applyGrade(id) {
  GRADE = GRADES[id] || GRADES.hub; gfxGrade(id, post); const v = document.getElementById('grade');
  if (v) { v.style.setProperty('--mood', GRADE.mood); v.style.setProperty('--vig', GRADE.vig); }
  if (post && post.comp) { post.comp.uniforms.sat.value = GRADE.sat; post.comp.uniforms.con.value = GRADE.con; post.comp.uniforms.tint.value.setRGB(...GRADE.tint); }
}
let checkpoint = null, cfg = null, radioPaused = false;
function loadWorld(id, from) {
  if (!allowed(id)) { from = id; id = 'hub'; } /* 🔒 رجوع محفوظ لعالم صار مقفل → الساحة */
  const CM = G.calm, S = CM ? calm.save(SAVE) : SAVE; /* 🌿 بالتأمّل العالم يشوف نسخة من الحفظ: تقدّمك ما ينلمس */
  if (level) { freeWorld(level, CM ? { cars, npc } : { enemies, cars, npc, G, stealth }); level.dispose(); } enemies.clear(); G.crowd.clear(); $('#battleHud').classList.remove('on'); if (cars) cars.clear(); if (player) { player.driving = null; player.seat = null; } sparks.clear(); dust.clear(); motes.clear();
  if (npc) { npc.root.removeFromParent(); npc = null; }
  level = new Level(scene); worldId = id; if (camera.far !== (LITE ? 260 : 6000)) { camera.far = LITE ? 260 : 6000; camera.updateProjectionMatrix(); } /* مدى السفينة القصير ما ينتقل لغيرها */ S._from = from; S._lite = LITE || LOW; $('#timer').classList.remove('on');
  level.player = player; level.snap = (cb) => { const old = renderer.getPixelRatio(), pr = Math.max(old, Math.min(devicePixelRatio, 2, Math.sqrt(4.2e6 / (innerWidth * innerHeight)))); if (pr > old + 0.01) { renderer.setPixelRatio(pr); resize(); } try { renderFrame(); cb(renderer.domElement); } finally { if (pr > old + 0.01) { renderer.setPixelRatio(old); resize(); } } }; /* 📷 وضع التصوير: نرسم إطار بدقة أعلى ونلقطه فوراً، ونرجّع الدقة */ level.cam = cam; level.say = (t) => say(t); level.persist = () => persist(); level.coins = (n, at) => addCoins(n, at); level.guide = (g) => guide(g); level.sfx = (n) => sfx[n] && sfx[n](); level.tone = (f, d = 0.5, w = 0, v = 0.18) => sfx.tone(f, f * 0.995, d, 'sine', v, w); level.sweep = (f0, f1, d, v = 0.15) => sfx.tone(f0, f1, d, 'sine', v); level.go = (to) => { if (!loading) goWorld(to, worldId); }; level.shake = (a) => G.shake(a); level.spawnGroup = spawnGroup; level.spawned = {}; level.snd = sfx; level.setCP = (x, y, z, yaw = 0) => { checkpoint = { pos: new V(x, y, z), yaw }; }; level.setSat = (s) => { GRADE = { ...GRADE, sat: s }; SAT_NOW = s; applySat(); }; SAT_NOW = null; applySat();
  const K = makeKit(level); level.starsOf = (to) => starIcons(SAVE, to); level.hits = 0; level.onStar = (k) => giveStar(id, k); const dom0 = new Set(document.body.children); cfg = level.cfg = CM ? calm.build(K, level, id, S, WORLDS) : WORLDS[id](K, level, SAVE); if (!CM) level.dom = [...document.body.children].filter((n) => !dom0.has(n)); /* لوحات العالم على الصفحة: تنركن معه */ if (level.finishKit) { try { level.finishKit(S._lite); } catch (e) { console.warn('🌳 kit nature', e); } }
  // السفينة أثقل عالم: على الجوال نبدأ فيها بجودة «متوسطة» (بدون bloom وMSAA) والتلقائي يرفعها لو الجوال قدر
  sfx.ear = camera; sfx.surface = SURF[cfg.id] || 'conc'; sfx.room = ROOM[cfg.id] || 0; if (sfx.ctx) { sfx.amb(ambFor()); }
  setSpy(hero, !!(cfg.ship || cfg.city || cfg.outfit), cfg.outfit || (cfg.city ? 'street' : 'spy')); player.spy = !!cfg.ship && !CM; hero.sword.visible = !(CM || cfg.ship || cfg.city || cfg.outfit === 'diver');
  wearWorldOutfit(!CM);
  for (const d of level.carDefs || []) { const c = cars.spawn(d); if (d.onSpawn) d.onSpawn(c); } // في السفينة: بدلة تجسس وقتال بالأيدي
  if (cfg.ship && matchMedia('(pointer: coarse)').matches && qMode === 'auto' && !LITE && qLevel < 2) applyQuality(2);
  level.emit = (p, o) => sparks.emit(p, o); level.alarms = 0;
  level.onCrumble = (b) => { sfx.crumble(); dust.emit(b.center.clone(), { color: 0xc4b5fd, count: 20, speed: 3, life: 0.8, size: 0.5, grav: 3, spread: 1.5 }); };
  enemies.cullR = cfg.ship ? (matchMedia('(pointer: coarse)').matches ? 42 : 55) : 0; for (const d of level.enemyDefs) if (!d.group) enemies.spawn(d);
  G.bases.clear(); G.officers.clear(); if (level.battle) { G.crowd.setup({ ...level.battle, ui: $('#battleHud') }); $('#battleHud').classList.add('on'); G.charge.reset($('#rageBar')); if (level.battle.bases) G.bases.setup(level.battle.bases, G.crowd, $('#moraleHud')); G.officers.setup(G.crowd, $('#offHud')); }
  $('#moraleHud').classList.toggle('on', !!(level.battle && level.battle.bases));
  $('#rageBar').classList.toggle('on', !!level.battle); document.body.classList.toggle('battle', !!level.battle);
  for (const it of level.items) it.origin = it.home.clone();
  effCfg = weather.eff(cfg); applyAtmo(effCfg); applyGrade(cfg.id); nativeWx(); G.other.setup(CM ? {} : level, SAVE); document.body.classList.remove('otherside');
  if (level.npcDef) { const d = level.npcDef; npc = buildHero('calm'); skinRigid(npc.root); npc.root.position.set(d.x, d.y, d.z); npc.root.rotation.y = d.yaw; scene.add(npc.root); npc.line = 0; }
  checkpoint = level.checkpoints[0] ? { pos: level.checkpoints[0].pos, yaw: level.checkpoints[0].yaw } : null;
  document.body.classList.toggle('valleymode', !!cfg.valley && !CM); // 🌸 زر الانبطاح بالوادي (التخبّي)
  computeUpg(); if (cfg.battle) player.maxHp += 3; player.spawn(cfg.spawn.pos, cfg.spawn.yaw); player.hp = player.maxHp; breath = maxBreath(); normalFog = scene.fog; player.carry = null; player.riding = null;
  if (!checkpoint) checkpoint = { pos: cfg.spawn.pos.clone(), yaw: cfg.spawn.yaw };
  cam.yaw = cfg.spawn.yaw; cam.pitch = 0.32; cam.target.copy(player.pos).add(new V(0, 1.5, 0)); cam.dist = cam.want;
  scarf.init = false; startTime = performance.now(); worldFalls = 0;
  level.useLights = QL[qLevel].lights; level.group.traverse((o) => { if (o.isPointLight) o.visible = QL[qLevel].lights; });
  level.warm = () => warmNow(); heavyNow = false; /* ⚡ ١٨٫٣ موديل وصل = نجهّزه فوراً قبل أول فريم يرسمه (الجديد بس) */
  if (qHeavyPending && !LITE) applyQuality(qLevel); /* ⚡ تغيير الظلال المؤجَّل يصير هنا مع شاشة التحميل */
  level.buildGrid(); level.keys = {}; liteify(level.group); if (cfg.ship || cfg.batch) { try { level.batch(LITE ? Math.max(48, cfg.batchCell || 24) : (cfg.batchCell || 24)); /* 📺 (٨٨) بالتلفزيون مربّعات دمج أكبر = أوامر رسم أقل */ } catch (e) { console.warn('batch failed', e); } } freezeStatic(level.group); buildDrawDist(); buildLiteCull(); tuneEnv(); if (!CM) heroic.enter(cfg.id); banner(cfg.name, cfg.sub, id); hudUpdate(); stealth.setup(level, CM ? {} : cfg); stormT = 4;
  if (started) sfx.music(cfg.music);
  net.onWorldLoaded(id); lockLights(scene, true); if (CM) calm.loaded();
}
/* 👁️ مدى الرؤية (مثل ببجي): القطع الصغيرة والكتابات البعيدة ما تنرسم — تظهر لما تقرّب. الكبيرة (جدران/أرضيات) دايماً ظاهرة */
let drawList = [], drawT = 0; const _dv = new V();
function buildDrawDist() {
  drawList = []; if (!level || !(cfg.ship || cfg.battle || cfg.city || cfg.batch)) return;
  const dynUp = (o) => { for (let p = o; p && p !== level.group; p = p.parent) if (p.userData.dyn) return true; return false; };
  level.group.updateMatrixWorld(true);
  level.group.traverse((o) => {
    if (!(o.isMesh || o.isSprite) || o.userData.batched || o.userData.keepVis || !o.visible || (o.material && o.material.visible === false) || o.isInstancedMesh || dynUp(o)) return;
    let r = 0.5; if (o.geometry) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const s = new V(); o.getWorldScale(s); r = o.geometry.boundingSphere.radius * Math.max(s.x, s.y, s.z); }
    if (!o.isSprite && r > 2.5) return; // كبيرة = تبقى
    if (r < 0.3) o.castShadow = false; // القطع الصغيرة بدون ظل
    drawList.push({ o, p: o.getWorldPosition(new V()), R: o.isSprite ? 24 : r < 0.4 ? 28 : 45 });
  });
}
function updateDrawDist(dt) {
  if (!drawList.length || (drawT -= dt) > 0) return; drawT = 0.25; const c = camera.position;
  for (const it of drawList) { const v = it.p.distanceToSquared(c) < it.R * it.R; if (it.o.visible !== v) it.o.visible = v; }
}
/* 📺 (٨٨) تلفزيون ٢: بالوضع الخفيف نشيل من الرسم القطع الصغيرة اللي صارت نقطة (أقل من ٧ بكسل بدقة التلفزيون)
   والتوهّجات البعيدة (أبعد من ٢٨ م). كل أمر رسم على معالج التلفزيون الضعيف غالي، وهذي ما تبين أصلاً.
   نشتغل بطبقة الرسم (layers) مو .visible، عشان ما نخرب منطق اللعبة اللي يظهّر ويخفي الأشياء. كل خُمس ثانية، ومع هامش عشان ما ترمش */
function buildLiteCull() {
  for (const it of liteList) it.o.layers.enable(0); starFit();
  liteList = []; if ((!LITE && !VR.phone) || !level) return;
  const s = new V(), keep = new Set(); level.group.updateMatrixWorld(true);
  /* الشظايا والأغراض ونقاط الحفظ والبوابات تبقى تبين من بعيد (اللاعب يدوّر عليها بعينه) */
  for (const arr of [level.shards, level.items, level.checkpoints, level.portals]) for (const x of arr || []) for (const k in x) { const v = x[k]; if (v && v.isObject3D) v.traverse((o) => keep.add(o)); }
  level.group.traverse((o) => {
    if (!(o.isMesh || o.isSprite) || o.isInstancedMesh || o.isSkinnedMesh || o.userData.batched || o.userData.keepVis || !o.geometry || keep.has(o)) return;
    const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); if (!g.boundingSphere) return;
    o.getWorldScale(s); const r = g.boundingSphere.radius * Math.max(s.x, s.y, s.z);
    const glow = !!(o.isSprite && o.material && o.material.blending === THREE.AdditiveBlending);
    if (!glow && (r > 3 || !isFinite(r))) return;
    liteList.push({ o, r, glow, c: g.boundingSphere.center.clone() });
  });
  liteT = 0;
}
function updateLiteCull(dt) {
  if (!liteList.length || (liteT -= dt) > 0) return; liteT = 0.2;
  if (!_lc) _lc = new V(); const ph = VR.phone, cut = ph ? HCUT[hcLvl] : LCUT[Math.max(0, Math.min(LCUT.length - 1, liteLvl))], W = renderer.domElement.width || 800, f = ph ? hcF : W / (2 * Math.tan(camera.fov * Math.PI / 360) * camera.aspect), c = camera.position;
  for (const it of liteList) {
    const o = it.o; _lc.copy(it.c).applyMatrix4(o.matrixWorld); const d = Math.max(0.1, _lc.distanceTo(c)), on = (o.layers.mask & 1) === 1, px = 2 * it.r / d * f;
    const show = it.glow ? d < (on ? cut[1] + 2 : cut[1]) : px > (on ? cut[0] : cut[0] + 2);
    if (show !== on) { if (show) o.layers.enable(0); else o.layers.disable(0); }
  }
}
/* 🥽 نظارة الجوال ترسم العالم مرتين (عين وعين): نخفي «الصغير البعيد» بنفس طريقة التلفزيون، والدرجة تتغيّر لحالها من عدد أوامر الرسم الفعلي (هدفنا تحت ٤٠٠ للعينين) */
const HCUT = [[5, 70], [8, 50], [11, 38], [15, 28], [20, 21], [27, 15]]; let hcLvl = 2, hcF = 500, hcN = 0, hcC = 0, hcMin = 0, hcW = '', hqSv = null;
/* نجوم السما حجمها بالبكسل: داخل النظارة البكسل أكبر بكثير، فتطلع مربعات. نخليها نقطة ناعمة (سُبع درجة) والعدد نفسه */
let starList = [], starH = 0;
function starFit() {
  for (const it of starList) it.m.size = it.s; starList = []; starH = 0; if (!VR.phone || !level) return;
  level.group.traverse((o) => { if (o.isPoints && o.material.isPointsMaterial && !o.material.sizeAttenuation) starList.push({ m: o.material, s: o.material.size }); });
}
function headCull(st) {
  if (st.rt && starH !== st.rt.height) { starH = st.rt.height; const z = Math.max(1.5, 0.0026 * starH / st.rng[1]) / renderer.getPixelRatio(); for (const it of starList) it.m.size = z; }
  if (hcW !== worldId) { hcW = worldId; hcMin = 0; hcLvl = Math.max(hcLvl, 2); } /* عالم جديد: نبدأ أشد شوي، وما نرخي عن الدرجة اللي احتاجها هذا العالم */
  if (st.rt) hcF = st.rt.height / st.rng[1]; hcC = Math.max(hcC, st.calls); hcN++;
  if (hcN > 1 && st.calls > 355 && hcLvl < HCUT.length - 1) { hcMin = ++hcLvl; hcN = hcC = 0; liteT = 0; return; } /* نشدّ بسرعة، ونرخي بهدوء */
  if (hcN < 240) return; if (hcC < 270 && hcLvl > hcMin) hcLvl--; hcN = 0; hcC = 0;
}
/* 🥽 دخلت نظارة الجوال أو طلعت: جودة تناسب رسمتين (بدون توهّج، ظل خفيف)، وبعدها يرجع كل شي مثل ما كان */
function headset(on) {
  const LS = (v) => { try { if (v === undefined) return localStorage.getItem('nw_qstart'); if (v === null) localStorage.removeItem('nw_qstart'); else localStorage.setItem('nw_qstart', v); } catch (e) {} return null; };
  if (on) { hqSv = { l: qLevel, d: dynS, p: qHeavyPending, k: LS() }; if (!LITE && qLevel < 3) applyQuality(3); else { qPR(); resize(); } LS(hqSv.k); hcLvl = 2; hcMin = 0; hcN = hcC = 0; buildLiteCull(); warmSoon(); return; }
  if (!hqSv) return; const v = hqSv; hqSv = null; dynS = v.d; buildLiteCull(); if (!LITE && v.l !== qLevel) applyQuality(v.l); else { qPR(); if (LITE) applyLite(); resize(); } qHeavyPending = v.p; LS(v.k); warmSoon();
}
const pointScale = (v) => { sparks.mat.uniforms.scale.value = dust.mat.uniforms.scale.value = motes.mat.uniforms.scale.value = v; };
/* 🌦️ نطبّق الطقس/الوقت على العالم الحالي (بدون إعادة تحميل) */
function nativeWx() { const off = weather.custom && weather.wx !== 'auto'; if (level.snowMesh) level.snowMesh.visible = !off; if (level.rainMesh && off) level.rainMesh.visible = false; }
function applyWeather() { effCfg = weather.eff(cfg); applyAtmo(effCfg); normalFog = scene.fog; tuneEnv(); nativeWx(); if (sfx.ctx) sfx.amb(ambFor()); wxLabel(); }
function wxLabel() { const a = $('#pWx'), b = $('#pTod'); if (a) a.textContent = '🌦️ الطقس: ' + WEATHERS.find((w) => w[0] === weather.wx)[1] + ' ▾'; if (b) b.textContent = '🕒 الوقت: ' + TIMES.find((w) => w[0] === weather.tod)[1] + ' ▾'; }
function spawnGroup(g) { if (G.calm || level.spawned[g]) return; level.spawned[g] = true; for (const d of level.enemyDefs) if (d.group === g) enemies.spawn(d, true); tuneEnv(); warmSoon(); /* ⚡ ١٨٫٣ شيدرات الأعداء الجدد قبل ما يوصلون */ }
function tuneEnv() { const k = (cfg && cfg.env) ?? 0.35; scene.traverse((o) => { if (o.material && o.material.isMeshStandardMaterial) o.material.envMapIntensity = k; }); }

/* ---------------- UI ---------------- */
let toastT = 0, bannerT = 0, started = false, paused = false;
/* ---------- 📡 stream mode: this device (the phone) renders, the TV only plays it as live video ---------- */
const STREAM = new URLSearchParams(location.search).has('stream');
let streamCv = null, streamG = null, bannerShowT = 0, streamFps = 30, streamLast = 0;
if (STREAM) {
  streamCv = document.createElement('canvas'); streamCv.width = 1280; streamCv.height = 720; streamG = streamCv.getContext('2d');
  window.__getStream = () => { const ms = streamCv.captureStream(); if (sfx.streamDest) sfx.streamDest.stream.getAudioTracks().forEach((t) => ms.addTrack(t)); return ms; };
  window.__setStream = (w, h, fps) => { if (streamCv.width !== w) { streamCv.width = w; streamCv.height = h; } streamFps = fps; };
}
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function wrap(g, text, maxW) { const words = String(text).split(' '), lines = []; let cur = ''; for (const w of words) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; } if (cur) lines.push(cur); return lines; }
function streamDraw() {
  const g = streamG, W = streamCv.width, H = streamCv.height, s = H / 720, F = (px, w = 800) => `${w} ${Math.round(px * s)}px system-ui, "Segoe UI", Tahoma, sans-serif`;
  g.drawImage(renderer.domElement, 0, 0, W, H);
  g.save(); g.direction = 'rtl'; g.textBaseline = 'middle';
  const pill = (x, y, w, h, txt, col = '#fff') => { g.fillStyle = 'rgba(10,12,28,.62)'; rr(g, x, y, w, h, h / 2); g.fill(); g.fillStyle = col; g.font = F(17); g.textAlign = 'center'; g.fillText(txt, x + w / 2, y + h / 2 + 1); };
  if (started) {
    // top bar (right side in RTL)
    g.font = F(30); g.textAlign = 'right'; let x = W - 24 * s;
    for (let i = 0; i < player.maxHp; i++) { g.fillStyle = i < player.hp ? '#ff4d6d' : 'rgba(255,255,255,.25)'; g.fillText('❤', x, 40 * s); x -= 34 * s; }
    x -= 10 * s; const pills = [[$('#shards').dataset.raw || $('#shards').textContent, '#fff'], [$('#coins').dataset.raw || $('#coins').textContent, '#ffd23f'], [$('#wname').textContent, '#e2e8f0']];
    for (const [t, c] of pills) { g.font = F(17); const w = g.measureText(t).width + 34 * s; pill(x - w, 22 * s, w, 36 * s, t, c); x -= w + 10 * s; }
    if (document.body.classList.contains('shipmode')) { const rc = $('#radar'); g.drawImage(rc, 20 * s, 70 * s, 132 * s, 132 * s); g.font = F(18, 900); g.textAlign = 'left'; g.fillStyle = '#fff'; g.direction = 'ltr'; g.fillText($('#ammo').textContent, 22 * s, 222 * s); g.direction = 'rtl'; }
    const ph = $('#phase'); if (ph.classList.contains('on')) { g.font = F(28, 900); g.textAlign = 'center'; g.fillStyle = ph.style.color || '#ff3b3b'; g.fillText(ph.textContent, W / 2, 92 * s); }
    const tm = $('#timer'); if (tm.classList.contains('on')) { g.font = F(34, 900); g.textAlign = 'center'; g.fillStyle = '#ffd166'; g.fillText(tm.textContent, W / 2, 92 * s); }
    if ($('#toast').classList.contains('on')) { g.font = F(19, 700); const lines = wrap(g, $('#toastText').textContent, 700 * s), bw = 780 * s, bh = (34 + lines.length * 28) * s, bx = (W - bw) / 2, by = 118 * s; g.fillStyle = 'rgba(20,24,60,.88)'; rr(g, bx, by, bw, bh, 18 * s); g.fill(); g.strokeStyle = 'rgba(125,211,252,.45)'; g.lineWidth = 2 * s; g.stroke(); g.fillStyle = '#7dd3fc'; g.font = F(14, 800); g.textAlign = 'right'; g.fillText('🧘 البطل الهادئ', bx + bw - 20 * s, by + 18 * s); g.fillStyle = '#fff'; g.font = F(19, 700); lines.forEach((l, i) => g.fillText(l, bx + bw - 20 * s, by + (44 + i * 28) * s)); }
    if ($('#prompt').classList.contains('on')) pill(W / 2 - 110 * s, H - 120 * s, 220 * s, 44 * s, $('#prompt').textContent.replace('[E] ', '✋ '), '#231600');
    if ($('#breath').classList.contains('on')) { const f = parseFloat($('#breathFill').style.width) / 100 || 0; g.fillStyle = 'rgba(0,0,0,.5)'; rr(g, W / 2 - 130 * s, 150 * s, 260 * s, 14 * s, 7 * s); g.fill(); g.fillStyle = f < 0.33 ? '#f87171' : '#7dd3fc'; rr(g, W / 2 - 130 * s, 150 * s, 260 * s * f, 14 * s, 7 * s); g.fill(); }
    if ($('#bossbar').classList.contains('on')) { const f = parseFloat($('#bossFill').style.width) / 100 || 0; g.fillStyle = 'rgba(0,0,0,.55)'; rr(g, W / 2 - 260 * s, H - 40 * s, 520 * s, 16 * s, 8 * s); g.fill(); g.fillStyle = '#ff6a00'; rr(g, W / 2 - 260 * s, H - 40 * s, 520 * s * f, 16 * s, 8 * s); g.fill(); g.font = F(15, 900); g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText('🌋 عملاق الحمم', W / 2, H - 56 * s); }
    if ($('#cross').classList.contains('on')) { g.strokeStyle = '#ff3030'; g.lineWidth = 3 * s; g.beginPath(); g.moveTo(W / 2 - 16 * s, H / 2); g.lineTo(W / 2 + 16 * s, H / 2); g.moveTo(W / 2, H / 2 - 16 * s); g.lineTo(W / 2, H / 2 + 16 * s); g.stroke(); }
    if ($('#scope').classList.contains('on')) { const R = H * 0.32; g.fillStyle = 'rgba(0,0,0,.96)'; g.beginPath(); g.rect(0, 0, W, H); g.arc(W / 2, H / 2, R, 0, Math.PI * 2, true); g.fill(); g.strokeStyle = 'rgba(0,0,0,.85)'; g.lineWidth = 2 * s; g.beginPath(); g.moveTo(W / 2 - R, H / 2); g.lineTo(W / 2 + R, H / 2); g.moveTo(W / 2, H / 2 - R); g.lineTo(W / 2, H / 2 + R); g.stroke(); }
    if (bannerShowT > 0) { bannerShowT -= 1 / streamFps; /* ⏱️ يُرسم مع البث (streamFps بالثانية) */ const a = Math.min(1, bannerShowT, 3.4 - bannerShowT); g.globalAlpha = Math.max(0, a); g.textAlign = 'center'; g.fillStyle = '#7dd3fc'; g.font = F(16, 800); g.fillText($('#bSub').textContent, W / 2, H * 0.24); g.fillStyle = '#fff'; g.font = F(52, 900); g.fillText($('#bName').textContent, W / 2, H * 0.3); g.globalAlpha = 1; }
    if ($('#fade').classList.contains('on')) { g.fillStyle = 'rgba(5,5,12,.85)'; g.fillRect(0, 0, W, H); }
  }
  // menus (title / pause / done) drawn as a panel with the focused button highlighted
  const menu = activeMenu();
  if (menu) {
    const title = menu.id === 'title', bs = menuButtons(menu), head = title ? 'عالم العوالم' : (menu.querySelector('h2') || {}).textContent || '';
    g.fillStyle = title ? 'rgba(5,5,15,.55)' : 'rgba(3,4,12,.66)'; g.fillRect(0, 0, W, H);
    const bw = 560 * s, bh = (140 + bs.length * 62) * s, bx = (W - bw) / 2, by = Math.max(20 * s, (H - bh) / 2);
    g.fillStyle = 'rgba(20,26,51,.95)'; rr(g, bx, by, bw, bh, 26 * s); g.fill();
    g.textAlign = 'center'; g.fillStyle = title ? '#ffd166' : '#fff'; g.font = F(title ? 46 : 30, 900); g.fillText(head, W / 2, by + 56 * s);
    bs.forEach((b, i) => { const y = by + (100 + i * 62) * s, foc = b.classList.contains('navfocus'); g.fillStyle = foc ? '#f59e0b' : 'rgba(255,255,255,.08)'; rr(g, bx + 30 * s, y, bw - 60 * s, 50 * s, 14 * s); g.fill(); if (foc) { g.strokeStyle = '#ffd166'; g.lineWidth = 3 * s; g.stroke(); } g.fillStyle = foc ? '#1a1200' : '#fff'; g.font = F(20, 800); g.fillText(b.textContent.trim().slice(0, 40), W / 2, y + 26 * s); });
  }
  g.restore();
}
$('#toastX').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); $('#toast').classList.remove('on'); toastT = 0; });
/* 💬 رسائل الأحداث السريعة: بالوقت الحقيقي، وبطابور — رسالة جديدة ما تمسح وحدة ما لحقت تقراها (أقل شي ٢٫٤ث لكل وحدة) */
let toastQ = [], toastAt = 0;
function showToast(text) { $('#toastText').textContent = text; $('#toast').classList.add('on'); toastT = Math.min(11, 3.5 + text.length * 0.055); toastAt = performance.now(); }
let sayLoud = false;
function say(text) {
  if (calm && (calm.on || calm.boot) && !paused && !sayLoud && !document.body.classList.contains('photoMode')) return; /* 🌿 التأمّل بدون رسايل (إلا رد على زر ضغطته بالقائمة) */
  text = padWords(text);
  if (toastT > 0 && $('#toast').classList.contains('on')) {
    if (toastQ.includes(text) || $('#toastText').textContent === text) return;
    toastQ.push(text); if (toastQ.length > 3) toastQ.shift(); // ما نكدّس — آخر ٣ بس
    toastT = Math.min(toastT, Math.max(0.4, 2.4 - (performance.now() - toastAt) / 1000)); return;
  }
  showToast(text);
}
function toastTick(dt) { if (toastT > 0) { toastT -= dt; if (toastT <= 0) { $('#toast').classList.remove('on'); if (toastQ.length) setTimeout(() => { if (toastT <= 0 && toastQ.length) showToast(toastQ.shift()); }, 380); } } }

/* 📖 بطاقة الشرح: التعليمات توقّف اللعبة كلها لين تقراها وتضغط «فهمت» — وتطلع مرّة وحدة بس لكل شرح.
   الاستخدام: G.guide({ id, ico, title, lines: [...], short }) — short = رسالة قصيرة للمرّات الجاية */
const guideSeen = (() => { try { return JSON.parse(localStorage.getItem('nw_guides') || '{}'); } catch (e) { return {}; } })();
let guideQ = [], guideOn = null, guideReady = 0, guideOff = (() => { try { return localStorage.getItem('nw_guides_off') === '1'; } catch (e) { return false; } })();
const guideSave = () => { try { localStorage.setItem('nw_guides', JSON.stringify(guideSeen)); localStorage.setItem('nw_guides_off', guideOff ? '1' : '0'); } catch (e) {} };
function guide(g) {
  if (!g || !g.id || G.storyOn || (calm && (calm.on || calm.boot))) return; /* 📖 القصة: بدون بطاقات شرح (ولا تنحسب مقروءة) */
  if (!g.force && (guideSeen[g.id] || guideOff)) { /* force: اللاعب طلبه بنفسه (مثل «لوح الجبل») */ if (g.short) say(g.short); else if (guideOff && !guideSeen[g.id]) say(g.ico + ' ' + g.title + ' — ' + (g.lines || [])[0]); guideSeen[g.id] = 1; guideSave(); return; }
  if ((guideOn && guideOn.id === g.id) || guideQ.some((q) => q.id === g.id)) return;
  guideQ.push(g); if (!guideOn && (started || G.storyOn)) nextGuide(); /* قبل «ابدأ»: الشرح ينتظر، ما يطلع فوق الواجهة الأمامية */
}
function nextGuide() {
  const g = guideQ.shift(); if (!g) return;
  guideOn = g; guideSeen[g.id] = 1; guideSave();
  $('#gIco').textContent = g.ico || '📖'; $('#gTitle').textContent = g.title;
  const ul = $('#gLines'); ul.innerHTML = ''; (g.lines || []).forEach((t) => { const li = document.createElement('li'); li.textContent = padWords(t); ul.appendChild(li); });
  $('#gCount').textContent = guideQ.length ? '+' + guideQ.length + ' بعدها' : '';
  const ga = $('#gAct'); if (ga) { ga.hidden = !g.act; ga.textContent = g.act ? g.act.label : ''; } /* زر فعل اختياري: «👀 وريني» */
  $('#toast').classList.remove('on'); toastT = 0;
  $('#guide').classList.add('on'); holdAudio(true); sfx.click && sfx.click();
  guideReady = performance.now() + 650; $('#gOk').classList.add('wait'); setTimeout(() => $('#gOk').classList.remove('wait'), 650); // ما تنقفل بالغلط من ضغطة كانت للعب
}
function closeGuide(off) {
  if (!guideOn || performance.now() < guideReady) return;
  if (off) { guideOff = true; guideQ = []; guideSave(); syncGuideBtn(); }
  guideOn = null; $('#guide').classList.remove('on');
  if (guideQ.length) { setTimeout(nextGuide, 220); return; }
  if (!paused) holdAudio(false);
}
function syncGuideBtn() { const b = $('#pGuides'); if (b) b.textContent = '📖 شروحات اللعبة: ' + (guideOff ? 'مطفية' : 'تظهر (وتوقّف اللعبة)'); }
$('#gOk').addEventListener('click', () => closeGuide());
if ($('#gAct')) $('#gAct').addEventListener('click', () => { const a = guideOn && guideOn.act; if (!a || performance.now() < guideReady) return; closeGuide(); a.fn(); });
$('#gOff').addEventListener('click', () => closeGuide(true));
addEventListener('keydown', (e) => { if (!guideOn) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape' || e.key === 'e' || e.key === 'E') closeGuide(); }, true);
let guidePad = true;
function guidePoll() { if (window.Pad) return; if (!guideOn) { guidePad = true; return; } const gp = navigator.getGamepads ? [...navigator.getGamepads()].find(Boolean) : null; const down = !!(gp && [0, 1, 9].some((i) => gp.buttons[i] && gp.buttons[i].pressed)); if (down && !guidePad) closeGuide(); guidePad = down; }
/* ⭐ نجوم الإتقان */
function migrateStars() { SAVE.stars = SAVE.stars || {}; for (const id in SAVE.done || {}) if (SAVE.done[id] && !NO_STARS.includes(id)) { const a = SAVE.stars[id] = starsOf(SAVE, id).slice(); a[0] = true; } }
function giveStar(id, k) {
  if (!id || NO_STARS.includes(id) || G.calm) return; if (CHEAT.on) { say('😈 النجوم ما تنحسب وأنت غاش — رجّع اللعبة طبيعية من «🔑 كلمة سر»'); return; } const a = SAVE.stars[id] = starsOf(SAVE, id).slice(); if (a[k]) return; a[k] = true; persist(); hudUpdate();
  const d = starDefs(id)[k], tot = starTotal(SAVE); banner('⭐ نجمة جديدة!', d[1] + ' — صار عندك ' + tot + ' ⭐'); sfx.win && sfx.win(); sendTV({ vib: [30, 40, 30, 40, 60] });
  sparks.emit(player.pos.clone().add(new V(0, 1.5, 0)), { color: 0xfde047, count: 70, speed: 6, up: 4, life: 1, size: 0.35, grav: 2 });
  const un = CHARS.filter((c) => HERO_NEED[c.id] && HERO_NEED[c.id] === tot); if (un.length) setTimeout(() => say('🔓 بطل جديد انفتح: ' + un.map((c) => c.em + ' ' + c.name).join('، ') + ' — اختاره من الإيقاف ⏸️'), 3600);
}
function checkShardStar() { if (cfg && cfg.shardTotal && starDefs(cfg.id)[1][0] === 'shards' && SAVE.shards.filter((x) => x.startsWith(cfg.id + '-')).length >= cfg.shardTotal) giveStar(cfg.id, 1); }
function finishStars() {
  giveStar(cfg.id, 0); checkShardStar(); const [kind] = starDefs(cfg.id)[2];
  if ((kind === 'nohit' && !level.hits) || (kind === 'noalarm' && !level.alarms) || (kind === 'ko' && G.crowd && G.crowd.ko >= 300)) giveStar(cfg.id, 2);
  if (heroic.finish(SAVE, cfg.id, CHEAT.on)) { persist(); hudUpdate(); } /* 👑 تاج + نجمة إضافية */
}
migrateStars();
lore.bind({ save: () => SAVE, persist: () => persist(), world: () => worldId }); heroic.bind({ save: () => SAVE, persist: () => persist(), world: () => worldId, say: (t) => say(t), changed: () => { computeUpg(); hudUpdate(); } });
function banner(name, sub, wid) { if (!started || (calm && (calm.on || calm.boot))) return; /* ما يطلع فوق شاشة البداية */ bannerShowT = 3.4; $('#bName').textContent = name; $('#bSub').textContent = sub || ''; const b = $('#banner'); b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); lore.caption(b, wid); /* 📖 wid = دخول عالم: سطر القصة */ }
function hudUpdate() {
  if (!player) return;
  $('#coins').textContent = '⭐ ' + starTotal(SAVE);
  $('#hearts').innerHTML = Array.from({ length: player.maxHp }, (_, i) => `<span class="${i < player.hp ? 'h on' : 'h'}">❤</span>`).join('');
  if (!cfg) return;
  if (cfg.shardTotal) { const n = SAVE.shards.filter((s) => s.startsWith(cfg.id + '-')).length; $('#shards').textContent = `💎 ${n}/${cfg.shardTotal}`; }
  else $('#shards').textContent = `💎 ${SAVE.shards.filter((s) => /^w[1-6]-/.test(s)).length}/60`;
  $('#wname').textContent = cfg.name;
}
const BONUS = { w5: { id: 'w5-10', hint: '🥷 الشظية العاشرة السرّية: خلّص القلعة بدون ولا إنذار (محد يشوفك)' }, w7: { id: 'w7-10', hint: '👻 الشظية العاشرة السرّية «شبح السفينة»: خلّص السفينة بدون ولا إنذار' } };
function openProgress() {
  const ids = ['w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7', 'w8', 'w9', 'w10', 'w11'], PER = { w7: 15 }; let got = 0, done = 0, total = 0;
  const rows = ids.map((id) => {
    const per = PER[id] || 10; total += per; const n = SAVE.shards.filter((s) => s.startsWith(id + '-')).length; got += n; if (SAVE.done[id] || n >= per) done++;
    const b = SAVE.best[id], t = b ? `⏱️ ${Math.floor(b / 60)}:${String(b % 60).padStart(2, '0')}` : '';
    const bonus = BONUS[id] && !SAVE.shards.includes(BONUS[id].id) ? `<div class="hint">${BONUS[id].hint}</div>` : '';
    return `<div class="prow2"><b>${SAVE.done[id] || n >= per ? '✅' : '⬜'} ${WORLD_NAMES[id]}</b><span>💎 ${n}/${per} ${t}</span><div class="bar2"><i style="width:${Math.round(n / per * 100)}%"></i></div>${bonus}</div>`;
  }).join('');
  const pct = Math.round(((got / total) * 0.7 + (done / ids.length) * 0.3) * 100);
  $('#progTotal').innerHTML = `<div><b>${pct}%</b><span>الإنجاز الكلّي</span></div><div><b>💎 ${got}/${total}</b><span>الشظايا</span></div><div><b>🏁 ${done}/${ids.length}</b><span>عوالم مختومة</span></div><div><b>🪙 ${SAVE.coins || 0}</b><span>كوينز</span></div>`;
  $('#progList').innerHTML = rows; $('#prog').classList.add('on');
}
function showDone() {
  const n = SAVE.shards.filter((s) => s.startsWith(cfg.id + '-')).length, sec = Math.round((performance.now() - startTime) / 1000);
  $('#doneTitle').textContent = `خلّصت «${cfg.name}»`;
  $('#doneStats').innerHTML = `<div><b>💎 ${n}/${cfg.shardTotal}</b><span>شظايا</span></div><div><b>⏱️ ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}</b><span>الوقت</span></div><div><b>🪂 ${worldFalls}</b><span>سقطات</span></div>`;
  $('#doneMsg').textContent = cfg.id === 'w6' ? '🏆 خلّصت العوالم الستة كلها — أنت بطل بوابات العوالم! ارجع جمّع اللي فاتك 💎' : n < cfg.shardTotal ? 'باقي شظايا مخبّية — تقدر ترجع لهالعالم وتدوّرها 👀' : 'جمعت كل الشظايا! أسطورة 🌟';
  if (BONUS[cfg.id] && !SAVE.shards.includes(BONUS[cfg.id].id)) $('#doneMsg').textContent = BONUS[cfg.id].hint + ' — ارجع وجرّب 💪';
  $('#doneStars').innerHTML = ''; if (!NO_STARS.includes(cfg.id)) { const a = starsOf(SAVE, cfg.id); $('#doneStars').innerHTML = starDefs(cfg.id).map((d, k) => `<div class="${a[k] ? 'on' : ''}"><b>${a[k] ? '⭐' : '☆'}</b><span>${d[1]}</span></div>`).join(''); const miss = starDefs(cfg.id).find((d, k) => !a[k]); if (miss) $('#doneMsg').textContent = '☆ باقي نجمة: ' + miss[1] + ' — ارجع وجرّب 💪'; else $('#doneMsg').textContent = '🌟 أخذت النجوم الثلاث! أتقنت هالعالم'; }
  heroic.done($('#done .card'), SAVE, cfg.id); $('#done').classList.add('on'); paused = true;
}
$('#doneBtn').onclick = () => { $('#done').classList.remove('on'); paused = false; goWorld('hub', cfg.id); };
/* ---------- شاشة التحميل: رسمة للعالم + اسم + جملة تشويقية + شريط — بدل الشاشة السوداء ---------- */
const WMETA = {
  vexplore: { sub: 'استكشاف وراحة', tease: 'شلال، بحيرة، مرج ورد، ونبع سري… بدون سباق. خذ راحتك', sky: ['#1e3a5f', '#86efac', '#fde68a'] },
  vtrain: { sub: 'تعلّم قبل «الحياة أو الموت»', tease: 'نفس الوادي… بدون متسابقين. تعلّم تعيش فيه', sky: ['#1e3a5f', '#f9a8d4', '#fde68a'] },
  dojo: { sub: 'تعلّم اللعب', tease: 'شوف البطل يسوّيها… وبعدين دورك', sky: ['#1e3a5f', '#60a5fa', '#fde68a'] },
  hub: { sub: 'مركز العوالم', tease: 'البوابات تنتظرك… أي عالم بتدخل اليوم؟', sky: ['#1e1b4b', '#7c3aed', '#f59e0b'] },
  w1: { sub: 'العالم الأول', tease: 'مكتبة قديمة… بلّوراتها تهمس بأسرار الظلال', sky: ['#1c1917', '#b45309', '#fde68a'] },
  w2: { sub: 'العالم الثاني', tease: 'جزر معلّقة فوق الغيوم… لا تطالع تحت', sky: ['#0c4a6e', '#38bdf8', '#e0f2fe'] },
  w3: { sub: 'العالم الثالث', tease: 'حصن رملي ذهبي… والفخاخ مدفونة تحت الرمل', sky: ['#451a03', '#d97706', '#fde68a'] },
  w4: { sub: 'العالم الرابع', tease: 'تحت الماء… نفسك محدود، والأعماق ما ترحم', sky: ['#082f49', '#0e7490', '#67e8f9'] },
  w5: { sub: 'العالم الخامس', tease: 'قلعة الظلال… الحراس ما ينامون، والقمر يفضحك', sky: ['#020617', '#1e3a8a', '#a5b4fc'] },
  w6: { sub: 'العالم الأخير', tease: 'قلب البركان… العملاق صاحي', sky: ['#1c0a04', '#9a3412', '#fb923c'] },
  w9: { sub: 'عالم السائق', tease: 'طريق طويل وقت الغروب… والواحة تنتظرك في آخره', sky: ['#3b1d2e', '#e8906a', '#ffd59e'] },
  w10: { sub: 'عالم الغوّاص', tease: 'شعاب ملوّنة، أسراب سمك، وحطام سفينة فيه كنوز… والقروش تحرسه', sky: ['#062a3a', '#0e7490', '#67e8f9'] },
  w11: { sub: 'عالم المتسلّق', tease: 'عاصفة ثلجية، جليد يزلّق، ووحوش ثلج… والقمة فوق الغيوم', sky: ['#64748b', '#cbd5e1', '#f8fafc'] },
  w8: { sub: 'عالم السيارات', tease: 'مدينة ما تنام… اسرق سيارة، طِر من المنحدرات، وسوق لأي عالم تبيه', sky: ['#0f0524', '#4c1d95', '#f472b6'] },
  w13: { sub: 'الحياة أو الموت', tease: 'وادي ورود وشجر وبحيرة زرقاء… جميل، بس مو كل شي فيه مثل ما يبان', sky: ['#1e3a5f', '#f9a8d4', '#fde68a'] },
  w12: { sub: 'عالم الساموراي', tease: 'وادي الضباب الأحمر… ألف سيف ينتظرونك، وجيشك يحتاجك', sky: ['#2a0a0a', '#9b1c1c', '#f59e0b'] },
  w22: { sub: 'آخر الرحلة', tease: 'القلب اللي يربط كل العوالم مكسور… وقطع العوالم طايرة حوله. اوصلها بخيوط نور 🔗، ورجّع الشظايا الكبيرة الأربع', sky: ['#120b2e', '#4c1d95', '#fde68a'] },
  w21: { sub: 'الظلّ صار جسر', tease: 'غابة ليل تضوي بنفسها… والظلال فيها صلبة! خذ «لمعة» 🌙 روح النور الصغيرة، وخلّ ظلال الفطر جسور لين قلب شجرة الصدى', sky: ['#0b1530', '#1e3a8a', '#67e8f9'] },
  w20: { sub: 'فوق صار تحت', tease: 'سوق ليلي تنباع فيه الأحلام… نصّه معلّق فوق راسك بالمقلوب! تعلّم «اقلب» 🙃 وطِح لفوق، ورجّع الشظية لقنديل الميزان', sky: ['#1e1b4b', '#7c3aed', '#f9a8d4'] },
  w19: { sub: 'الوقت يرجع لورا', tease: 'أبراج ساعات وتروس نحاس طايرة وقت الغروب… شظية علقت داخل الساعة الكبيرة، تعلّم «ارجع الوقت» ⏪ ورجّعها', sky: ['#3b1d2a', '#d97706', '#fde2a8'] },
  w18: { sub: 'جزر الجمر المعلّقة', tease: 'جزر بازلت وبلّور فوق بحر غيم وقت الغروب… التنين «الحارس الأخير» بلع الشظايا، واطلع له لعرشه', sky: ['#2a1020', '#c2410c', '#fdba74'] },
  w17: { sub: 'سباق الطعوس', tease: 'صحرا طعوس ذهبية… اركب سيارتك وتسابق مع ٤ سوّاقين لفّتين، وطِر من رؤوس الطعوس، واجمع الجواهر', sky: ['#c2410c', '#fcd9a0', '#e7bb7c'] },
  w16: { sub: 'يوم بالحارة', tease: 'بيتك وبيت جدتك والبقالة والمدرسة والحديقة… يوم كامل مشاوير: اقطع الشارع صح، وجيب الغسيل قبل المطر، ونزّل القطوة من الشجرة', sky: ['#7c5a3a', '#f3e9d2', '#7fb85a'] },
  w15: { sub: 'فانوس الطقس', tease: 'وادي فقد ألوانه… ومعك فانوس يسوي طقس حولك: مطر يكبّر البذور، شمس تفتح الزهور، صقيع يجمّد النهر، وريح تطيّرك', sky: ['#1e3a5f', '#86efac', '#fde68a'] },
  w14: { sub: 'العالم المخفي', tease: 'تحت الساحة… أنفاق ومناجم محد يعرف عنها، وجذور البلّورة تضوي بالظلام', sky: ['#020409', '#0c1a2e', '#155e75'] },
  w7: { sub: 'عالم التسلّل', tease: 'ليلة عاصفة… سفينة مليانة حراس، وبوصلة الظل مخبّاة فوق الجسر', sky: ['#020617', '#1e293b', '#64748b'] },
};
const WORLD_NAMES = { w22: '🌌 قلب المدار', w21: '🌙 غابة الظلال المضيئة', w20: '🙃 سوق الأحلام المقلوب', w19: '🕰️ مدينة الساعات', w18: '🐉 عرش التنانين', w17: '🏜️ طعوس', w16: '🏘️ حارتي', w15: '🏮 وادي الفصول', w14: '🕳️ الأنفاق المنسية', vtrain: '🌸 تدريب البقاء', vexplore: '🌿 استكشاف الوادي', dojo: '🎓 ساحة التدريب', w13: '🌸 وادي الأزهار', w12: '⚔️ ميدان الألف سيف', hub: '🌀 ساحة البوابات', w1: '📚 أطلال المكتبة البلورية', w2: '☁️ الجزر السماوية', w3: '🏜️ حصن الرمال الذهبية', w4: '🌊 الأعماق الزرقاء', w5: '🌙 قلعة الظلال الليلية', w6: '🌋 قلب البركان', w7: '🚢 سفينة العاصفة', w8: '🌃 مدينة النيون', w9: '🏜️ طريق الغروب', w10: '🤿 الشعاب العميقة', w11: '🏔️ قمم الثلج' };
const TIPS = ['💡 الجدار المضيء بالرونات تقدر تركض عليه.', '💡 اضغط قفز قدّام الجدار = تطلع عليه.', '💡 في السفينة: ادفع للجدار = تلتصق فيه وتطل من الزاوية.', '💡 السفينة: اقفز جنب الحاجز = تتعلّق برّا والحراس ما يشوفونك.', '💡 امسك الحارس من الخلف ⚔️ وارمه في البحر عند الحافة 🌊.', '💡 القنّاصة: احبس نفسك 🫁 عشان يثبت المنظار.', '💡 الموجة الكبيرة = الحراس يتمسكون وما يشوفون — استغلها!', '💡 اخنق حارس = تاخذ الراديو، وتقلّد صوت القائد 📻.', '💡 الكوينز تشتري فيها ترقيات من 🛒 المتجر.', '💡 لا تطوّل وأنت ماسك الحارس — بيفلت ويعلن الإنذار!'];
function drawLoaderArt(id) {
  const cv = $('#ldArt'), dpr = Math.min(2, devicePixelRatio || 1), W = cv.width = Math.round(innerWidth * dpr), H = cv.height = Math.round(innerHeight * dpr), g = cv.getContext('2d');
  const m = WMETA[id] || WMETA.hub, R = (a, b) => a + Math.random() * (b - a);
  const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, m.sky[0]); sky.addColorStop(0.65, m.sky[1]); sky.addColorStop(1, m.sky[2]); g.fillStyle = sky; g.fillRect(0, 0, W, H);
  const hz = H * 0.66, sil = 'rgba(2,4,10,.92)';
  if (id === 'w7') {
    g.fillStyle = 'rgba(148,163,184,.25)'; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(R(0, W), R(0, H * 0.35), R(W * 0.15, W * 0.35), R(H * 0.05, H * 0.12), 0, 0, 7); g.fill(); }
    // برق
    g.strokeStyle = 'rgba(224,242,254,.95)'; g.lineWidth = 3 * dpr; g.shadowColor = '#bae6fd'; g.shadowBlur = 25 * dpr; g.beginPath(); let x = W * 0.72, y = 0; g.moveTo(x, y); while (y < hz * 0.8) { x += R(-40, 40) * dpr; y += R(25, 55) * dpr; g.lineTo(x, y); } g.stroke(); g.shadowBlur = 0;
    // بحر
    g.fillStyle = '#020617'; g.fillRect(0, hz, W, H - hz); g.strokeStyle = 'rgba(148,163,184,.35)'; g.lineWidth = 2 * dpr; for (let i = 0; i < 14; i++) { const yy = hz + i * (H - hz) / 14; g.beginPath(); for (let xx = 0; xx <= W; xx += 20 * dpr) g.lineTo(xx, yy + Math.sin(xx * 0.01 + i) * 6 * dpr); g.stroke(); }
    // السفينة
    const sx = W * 0.12, sw = W * 0.72, sy = hz - H * 0.02; g.fillStyle = sil; g.beginPath(); g.moveTo(sx, sy - H * 0.08); g.lineTo(sx + sw, sy - H * 0.08); g.lineTo(sx + sw + W * 0.08, sy - H * 0.13); g.lineTo(sx + sw - W * 0.02, sy + H * 0.03); g.lineTo(sx + W * 0.02, sy + H * 0.03); g.closePath(); g.fill();
    for (let i = 0; i < 9; i++) { const cw = sw * 0.06, ch = H * (0.03 + (i % 3) * 0.025); g.fillRect(sx + sw * 0.08 + i * cw * 1.15, sy - H * 0.08 - ch, cw, ch); }
    g.fillRect(sx + sw * 0.62, sy - H * 0.26, sw * 0.13, H * 0.18); g.fillRect(sx + sw * 0.66, sy - H * 0.33, sw * 0.03, H * 0.08);
    g.fillStyle = '#fde68a'; for (let i = 0; i < 4; i++) g.fillRect(sx + sw * (0.635 + i * 0.03), sy - H * 0.22, sw * 0.018, H * 0.02);
    // كشّاف
    const lg = g.createLinearGradient(sx + sw * 0.7, sy - H * 0.3, W * 0.2, H * 0.05); lg.addColorStop(0, 'rgba(254,249,195,.45)'); lg.addColorStop(1, 'rgba(254,249,195,0)'); g.fillStyle = lg; g.beginPath(); g.moveTo(sx + sw * 0.7, sy - H * 0.3); g.lineTo(W * 0.05, H * 0.02); g.lineTo(W * 0.3, -H * 0.05); g.closePath(); g.fill();
    // مطر
    g.strokeStyle = 'rgba(203,213,225,.35)'; g.lineWidth = 1.2 * dpr; for (let i = 0; i < 260; i++) { const rx = R(0, W), ry = R(0, H); g.beginPath(); g.moveTo(rx, ry); g.lineTo(rx - 6 * dpr, ry + 22 * dpr); g.stroke(); }
  } else {
    g.fillStyle = 'rgba(255,255,255,.7)'; if (id === 'w5' || id === 'hub') for (let i = 0; i < 120; i++) g.fillRect(R(0, W), R(0, hz * 0.8), 1.5 * dpr, 1.5 * dpr);
    if (id === 'w5') { g.fillStyle = '#e0e7ff'; g.beginPath(); g.arc(W * 0.75, H * 0.22, H * 0.09, 0, 7); g.fill(); }
    if (id === 'w9') { g.fillStyle = '#fde68a'; g.shadowColor = '#fb923c'; g.shadowBlur = 60 * dpr; g.beginPath(); g.arc(W * 0.5, hz - H * 0.02, H * 0.12, Math.PI, 0); g.fill(); g.shadowBlur = 0; g.fillStyle = 'rgba(80,40,30,.85)'; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(W * (i / 5), hz + 4, W * 0.18, H * 0.06, 0, Math.PI, 0); g.fill(); } g.fillStyle = '#2a2328'; g.beginPath(); g.moveTo(W * 0.47, hz); g.lineTo(W * 0.53, hz); g.lineTo(W * 0.85, H); g.lineTo(W * 0.15, H); g.fill(); g.fillStyle = '#fde68a'; for (let k = 0; k < 6; k++) { const t = k / 6, y1 = hz + (H - hz) * t * t; g.fillRect(W * 0.5 - (1 + t * 6) * dpr, y1, (2 + t * 12) * dpr, (4 + t * 30) * dpr); } }
    if (id === 'w11') { g.fillStyle = '#f1f5f9'; for (let i = 0; i < 5; i++) { const cx = W * (0.1 + i * 0.2), h = H * R(0.3, 0.55); g.beginPath(); g.moveTo(cx - W * 0.16, hz); g.lineTo(cx, hz - h); g.lineTo(cx + W * 0.16, hz); g.fill(); } g.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 220; i++) g.fillRect(R(0, W), R(0, H), 2 * dpr, 2 * dpr); }
    if (id === 'w4' || id === 'w10') { g.fillStyle = 'rgba(224,242,254,.35)'; for (let i = 0; i < 60; i++) { g.beginPath(); g.arc(R(0, W), R(0, H), R(2, 9) * dpr, 0, 7); g.fill(); } }
    g.fillStyle = sil;
    if (id === 'w6') { g.beginPath(); g.moveTo(W * 0.15, hz); g.lineTo(W * 0.42, H * 0.25); g.lineTo(W * 0.58, H * 0.25); g.lineTo(W * 0.85, hz); g.fill(); g.fillStyle = '#f97316'; g.shadowColor = '#fb923c'; g.shadowBlur = 40 * dpr; g.fillRect(W * 0.44, H * 0.24, W * 0.12, H * 0.02); g.shadowBlur = 0; g.fillStyle = sil; }
    else if (id === 'w2') { for (let i = 0; i < 5; i++) { const cx = W * (0.12 + i * 0.19), cy = H * R(0.35, 0.6), r = W * R(0.05, 0.09); g.beginPath(); g.moveTo(cx - r, cy); g.lineTo(cx + r, cy); g.lineTo(cx, cy + r * 1.3); g.fill(); g.fillRect(cx - r, cy - H * 0.015, r * 2, H * 0.015); } }
    else if (id === 'w9' || id === 'w11' || id === 'w10') { /* مرسومة فوق */ }
    else { // أبراج/بوابات/أطلال
      for (let i = 0; i < 9; i++) { const w = W * R(0.05, 0.11), h = H * R(0.12, 0.34), x = (i / 9) * W + R(-10, 10); g.fillRect(x, hz - h, w, h + 2); if (id === 'hub' && i % 2) { g.fillStyle = m.sky[2]; g.globalAlpha = 0.5; g.beginPath(); g.ellipse(x + w / 2, hz - h * 0.55, w * 0.32, h * 0.32, 0, 0, 7); g.fill(); g.globalAlpha = 1; g.fillStyle = sil; } }
    }
    if (id !== 'w9') g.fillRect(0, hz, W, H - hz);
  }
}
let loading = false;
let mpPortal = null; // 🚪 البوابة اللي مفتوح اختيارها الحين
function goWorld(id, from, viaNet) {
  if (net.role === 'guest' && net.on && !viaNet) { say('👥 صاحب العالم هو اللي يختار العالم — انتظر لين يتنقّل'); return; }
  if (loading) return;
  if (!allowed(id)) { say('🔒 هذا العالم مقفل — افتحه من البوابة: حسابي ← 🔑 عندك كود؟'); return; } /* 🔒 الأقفال (لو شغّالة) */
  loading = true;
  if (mpPortal || $('#modePick').classList.contains('on')) { $('#modePick').classList.remove('on'); mpPortal = null; paused = false; holdAudio(false); }
  const L = $('#loader'), m = WMETA[id] || WMETA.hub, name = WORLD_NAMES[id] || '';
  L.classList.remove('boot', 'out'); drawLoaderArt(id);
  $('#ldSub').textContent = m.sub; $('#ldTitle').textContent = name; $('#ldTease').textContent = m.tease; $('#ldTip').textContent = calm && (calm.on || calm.pre) ? calm.tip() : TIPS[Math.floor(Math.random() * TIPS.length)]; if (calm && calm.pre) $('#ldTease').textContent = '';
  const bar = (p, t) => { $('#ldFill').style.width = p + '%'; $('#ldPct').textContent = t; };
  bar(8, 'تجهيز العالم…'); L.classList.add('on'); const t0 = performance.now();
  const raf2 = (fn) => (VR.on ? setTimeout(fn, 40) : requestAnimationFrame(() => requestAnimationFrame(fn))); /* 🥽 بالنظارة rAF الصفحة واقف: بدونه التحميل يعلّق */
  setTimeout(() => raf2(() => {
    bar(35, 'بناء المكان…');
    raf2(() => {
      try { const pre = calm && calm.take(); if (pre) pre(); else loadWorld(id, from); } catch (e) { console.error(e); } /* 🌿 pre = دخول التأمّل أو الرجوع للعب المركون */
      bar(75, 'تجهيز الإضاءة والظلال…');
      raf2(() => {
        try { warmAll(); } catch (e) {}
        bar(100, 'جاهز!');
        const wait = Math.max(0, 1100 - (performance.now() - t0));
        setTimeout(() => { L.classList.add('out'); setTimeout(() => { L.classList.remove('on', 'out'); loading = false; }, 460); }, wait);
      });
    });
  }), 60);
}
function fadeTo(fn) { const f = $('#fade'); f.classList.add('on'); setTimeout(() => { fn(); setTimeout(() => f.classList.remove('on'), 80); }, 380); }
// ⏸️ الإيقاف يوقف كل الأصوات (المطر، الموسيقى، الأجواء، كلام الحراس) — مو بس الحركة
function holdAudio(on) { try { if (sfx.ctx) on ? sfx.ctx.suspend() : sfx.ctx.resume(); if (on) speechSynthesis.cancel(); } catch (e) {} }
document.addEventListener('visibilitychange', () => { if (document.hidden) holdAudio(true); else if (!paused) holdAudio(false); });
function togglePause(v) { if (G.storyPause) { G.storyPause(v); return; } if ($('#modePick').classList.contains('on')) { mpClose(true); return; } if (!started || $('#done').classList.contains('on')) return; paused = v ?? !paused; $('#pause').classList.toggle('on', paused); holdAudio(paused); document.querySelectorAll('.dd').forEach((d) => d.remove()); document.querySelectorAll('.ddOpen').forEach((b) => b.classList.remove('ddOpen')); $('#pHub').hidden = worldId === 'hub'; navIdx = 0; if (paused) { pauseInfo(); setTimeout(() => menuNav(0), 30); } }
/* ---------- console-style menu navigation (phone controller / gamepad): stick moves, jump selects, roll goes back ---------- */
let navIdx = 0, navCool = 0;
function activeMenu() {
  for (const s of ['#calmSheet', '#vaultSheet', '#vaultAsk', '#storySheet', '#modePick', '#looks', '#keypad', '#volSheet', '#devSheet', '#codeSheet', '#ctlSheet', '#prog', '#radio', '#tv', '#done', '#pause']) { const e = $(s); if (e && e.classList.contains('on')) return e; }
  const t = document.getElementById('title'); if (t && !t.classList.contains('off')) return t;
  return null;
}
addEventListener('nw-menufocus', (e) => { navIdx = Math.max(0, e.detail | 0); menuNav(0); }); /* 🛡️ لوح يطلب يركّز على زرّه الأساسي (يد التحكم/الريموت) */
const menuButtons = (m) => [...m.querySelectorAll('button')].filter((b) => b.offsetParent !== null && !b.hidden && b.style.display !== 'none' && !b.classList.contains('pv'));
function menuNav(dir) {
  const m = activeMenu(); if (!m) return; const bs = menuButtons(m); if (!bs.length) return;
  navIdx = ((navIdx + dir) % bs.length + bs.length) % bs.length;
  document.querySelectorAll('.navfocus').forEach((b) => b.classList.remove('navfocus'));
  bs[navIdx].classList.add('navfocus'); try { bs[navIdx].scrollIntoView({ block: 'nearest' }); } catch (e) {}
  if (dir) ui.move(navIdx);
}
/* 🧭 ١٨: تنقّل بالاتجاهات الأربعة مثل أجهزة الألعاب: يروح لأقرب زر فعلاً بالجهة اللي ضغطتها (مو بس اللي بعده بالقائمة) */
function menuDir(dx, dy) {
  const m = activeMenu(); if (!m) return; const bs = menuButtons(m); if (!bs.length) return;
  const cur = bs[Math.min(navIdx, bs.length - 1)]; if (!cur || !cur.classList.contains('navfocus')) { menuNav(0); return; }
  const r0 = cur.getBoundingClientRect(), cx = r0.left + r0.width / 2, cy = r0.top + r0.height / 2; let best = -1, bs2 = 1e9;
  bs.forEach((b, i) => { if (b === cur) return; const r = b.getBoundingClientRect(); if (!r.width) return; const x = r.left + r.width / 2 - cx, y = r.top + r.height / 2 - cy;
    const along = x * dx + y * dy, side = Math.abs(x * dy) + Math.abs(y * dx); if (along < 4) return; const sc = along + side * 2.2; if (sc < bs2) { bs2 = sc; best = i; } });
  if (best < 0) { if (dy) menuNav(dy); return; }
  navIdx = best; menuNav(0); ui.move(best);
}
function menuSelect() { const m = activeMenu(); if (!m) return; const bs = menuButtons(m); const b = bs[Math.min(navIdx, bs.length - 1)]; if (b) { b.click(); setTimeout(() => { if (activeMenu()) menuNav(0); }, 60); } }
function menuBack() { if ((calm && calm.closeSheet()) || vault.back() || lore.back()) return; if ($('#looks').classList.contains('on')) { $('#looks').classList.remove('on'); return; } if ($('#modePick').classList.contains('on')) mpClose(true); else if ($('#keypad').classList.contains('on')) kpPress('x'); else if ($('#volSheet').classList.contains('on')) $('#volSheet').classList.remove('on'); else if ($('#devSheet').classList.contains('on')) $('#devSheet').classList.remove('on'); else if ($('#codeSheet').classList.contains('on')) $('#codeSheet').classList.remove('on'); else if ($('#ctlSheet').classList.contains('on')) $('#ctlSheet').classList.remove('on'); else if ($('#prog').classList.contains('on')) $('#prog').classList.remove('on'); else if ($('#radio').classList.contains('on')) stealth.closeRadio(); else if ($('#tv').classList.contains('on')) closeTV(); else if (paused && $('#pause').classList.contains('on')) togglePause(false); else if (TV_LINK && !started) goTV(); }
let gpPrev = {};
function menuPoll(dt) {
  if (VR.phone) return; /* 🥽 نظارة الجوال تقرأ اليد والأزرار بنفسها */
  navCool = Math.max(0, navCool - dt);
  if (padOn()) return; const m = activeMenu(); if (!m) { document.querySelectorAll('.navfocus').forEach((b) => b.classList.remove('navfocus')); return; }
  let y = remote.on ? remote.my : 0, x = remote.on ? remote.mx : 0;
  const gp = !window.Pad && navigator.getGamepads ? [...navigator.getGamepads()].find((g) => g) : null; /* 🎮 القوائم باليد: pad-play.js (المحرّك المشترك) */
  if (gp && !gpAwake) { gpAwake = true; window.KeepAwake && window.KeepAwake.on(); }
  if (gp) {
    const B = (i) => !!(gp.buttons[i] && gp.buttons[i].pressed), ed = (k, v) => { const p = gpPrev[k]; gpPrev[k] = v; return v && !p; };
    if (Math.abs(gp.axes[1]) > 0.5) y = -gp.axes[1]; if (B(12)) y = 1; if (B(13)) y = -1; if (Math.abs(gp.axes[0]) > 0.5) x = gp.axes[0]; if (B(14)) x = -1; if (B(15)) x = 1;
    if (ed('a', B(0))) menuSelect(); if (ed('b', B(1))) menuBack();
  }
  if (Math.abs(y) > 0.55 && Math.abs(y) >= Math.abs(x) && navCool <= 0) { menuDir(0, y > 0 ? -1 : 1); navCool = 0.26; }
  else if (Math.abs(x) > 0.55 && navCool <= 0) { menuDir(x > 0 ? 1 : -1, 0); navCool = 0.26; }
  if (Math.abs(y) < 0.3 && Math.abs(x) < 0.3) navCool = 0;
  if (!m.querySelector('.navfocus') && (remote.on || gp)) menuNav(0);
}
$('#pauseBtn').onclick = () => togglePause(true);
$('#pResume').onclick = () => togglePause(false);
/* 🕳️ «وريني الطريق»: درس «شوف ← سوّها» يوديك للشق السرّي بالساحة (لو أنت بعالم ثاني نرجّعك للساحة أول) */
if ($('#pSecret')) $('#pSecret').onclick = () => { togglePause(false); if (cfg && cfg.id === 'hub' && level.secretLesson) level.secretLesson(); else { SAVE._lesson = 'w14'; goWorld('hub', cfg && cfg.id); } };
if ($('#pData')) $('#pData').onclick = () => { togglePause(false); if (WORLDS['f-demo']) goWorld('f-demo', cfg && cfg.id); else loadDataWorld('demo'); }; /* 📄 55: عالم من ملف بيانات */
$('#pCheck').onclick = () => { togglePause(false); respawn('manual'); };
$('#pHub').onclick = () => { togglePause(false); goWorld('hub', null); };
/* 📺 رجوع لقائمة التلفزيون (يبان بس لما اللعبة منفتحة منها). التقدّم محفوظ أول بأول، فنطلع على طول */
function goTV() { try { persist(); } catch (e) {} location.href = '/tv/'; }
if (TV_LINK) {
  for (const id of ['#pTVhome', '#titleTVhome']) { const b = $(id); if (b) { b.hidden = false; b.onclick = goTV; } }
  /* زر الرجوع بالريموت غالباً يرجع صفحة بالمتصفح نفسه: وقت اللعب نخلّيه يوقّف اللعبة بدل ما يطلّعك منها */
  let backKeyAt = -9;
  addEventListener('keydown', (e) => { const kc = e.keyCode; if (e.code === 'Backspace' || kc === 10009 || kc === 461 || e.key === 'GoBack' || e.key === 'BrowserBack') backKeyAt = performance.now(); }, true);
  let guard = false;
  const arm = () => { if (guard) return; guard = true; try { history.pushState({ nwtv: 1 }, '', location.href); } catch (e) {} };
  addEventListener('nw-started', arm);
  addEventListener('popstate', (e) => {
    if (!guard || (e.state && (e.state.nwtv || e.state.lgw))) return;
    guard = false; arm();
    if (performance.now() - backKeyAt < 500) return;
    if (activeMenu()) menuBack(); else togglePause(true);
  });
}
$('#pSound').onclick = () => dropdown($('#pSound'), [[true, '🔊 شغّال'], [false, '🔇 مطفي']], sfx.on, (v) => { if (v !== sfx.on) sfx.toggle(); $('#pSound').textContent = sfx.on ? '🔊 الصوت: شغّال ▾' : '🔇 الصوت: مطفي ▾'; });
/* 👥 اللعب مع صديق */
const net = new Net({ get player() { return player; }, get hero() { return hero; }, get enemies() { return enemies; }, get stealth() { return stealth; }, get cars() { return cars; }, scene, sfx, say: (t) => say(t), level: () => level, cfg: () => cfg, worldId: () => worldId,
  loadNet: (id) => goWorld(id || 'hub', null, true), netUI: (st, x, n) => coopUI(st, x, n) });
try { $('#coopName').value = localStorage.getItem('nw_name') || ''; } catch (e) {}
$('#coopName').oninput = () => { try { localStorage.setItem('nw_name', $('#coopName').value.trim() || 'لاعب'); } catch (e) {} };
$('#pCoop').onclick = () => { coopUI(net.role ? (net.on ? 'connected' : net.role === 'host' ? 'host-ready' : 'joining') : 'idle', null, net); $('#coop').classList.add('on'); };
$('#coopClose').onclick = () => $('#coop').classList.remove('on');
$('#coopHost').onclick = () => { if (!$('#coopName').value.trim()) $('#coopName').value = 'لاعب'; $('#coopName').oninput(); net.host(); };
$('#coopJoin').onclick = () => { const c = $('#coopCode').value.replace(/\D/g, ''); if (c.length !== 4) { $('#coopBody').textContent = 'اكتب الكود ٤ أرقام اللي عند صديقك'; return; } $('#coopName').oninput(); net.join(c); };
$('#coopLeave').onclick = () => { if (net.role === 'host' && net.on) net.kick(); else net.drop(net.role === 'guest' ? 'host-left' : 'left'); $('#coop').classList.remove('on'); };
$('#coopYes').onclick = () => { $('#coopReq').classList.remove('on'); net.accept(); };
$('#coopNo').onclick = () => { $('#coopReq').classList.remove('on'); net.deny(); };
function coopUI(st, x, n) {
  const B = $('#coopBody'), pill = $('#coopPill'); $('#coopLeave').hidden = !n.role; $('#coopHost').hidden = !!n.role; $('#coopJoin').parentElement.style.display = n.role ? 'none' : 'flex';
  const T = { idle: 'تلعب مع أخوك أو صديقك عن بعد: واحد «يدعو» ويعطي الكود، والثاني يكتبه ويدخل.', 'host-wait': '⏳ يجهّز الغرفة…', 'host-ready': 'أرسل هالكود لصديقك:<div class="code">' + n.code + '</div>⏳ ننتظره يدخل — بيطلع لك تنبيه «اسمح / ارفض»', joining: '⏳ يدوّر على عالم صديقك…', waiting: '⏳ وصلنا! ننتظر صاحب العالم يسمح لك…', connected: '✅ متصلين! ' + (n.other ? '👥 ' + n.other.name : ''), denied: x === 'full' ? '❌ العالم فيه لاعب ثاني الحين' : '❌ صاحب العالم رفض الدخول', closed: 'انتهى اللعب الجماعي', err: '⚠️ ما قدرنا نتصل (' + (x || '') + ') — تأكد من الكود والإنترنت وجرّب مرة ثانية' };
  B.innerHTML = T[st] || '';
  if (st === 'request') { $('#coopReqT').textContent = '👥 «' + x + '» يبي يدخل عالمك'; $('#coopReq').classList.add('on'); }
  pill.classList.toggle('on', st === 'connected'); if (st === 'connected') pill.textContent = '👥 ' + (n.other ? n.other.name : '') + (n.role === 'host' ? ' في عالمك' : ' (صاحب العالم)');
  if (st === 'connected') setTimeout(() => $('#coop').classList.remove('on'), 900);
}
$('#pVol').onclick = () => { document.querySelectorAll('#volSheet input').forEach((r) => { r.value = sfx.vol[r.dataset.k]; }); $('#volSheet').classList.add('on'); };
document.querySelectorAll('#volSheet input').forEach((r) => { r.addEventListener('input', () => sfx.setVol(r.dataset.k, +r.value)); r.addEventListener('pointerdown', (e) => e.stopPropagation()); });
$('#volClose').onclick = () => $('#volSheet').classList.remove('on');
// 🎮 التحكم والشاشة: ثيمات + حجم الأزرار + العصا + محرّر الأماكن
$('#pCtl').onclick = () => $('#ctlSheet').classList.add('on');
{ // 🔑 كلمات السر
  const CODES = {
    'برق': ['⚡ وضع البرق: سرعة خيالية!', () => { CHEAT.speed = 1.7; }],
    'flash': ['⚡ وضع البرق: سرعة خيالية!', () => { CHEAT.speed = 1.7; }],
    'طير': ['🕊️ تطير! اضغط القفز مطوّل وأنت بالهوا، وإذا تركته تنزل بهدوء', () => { CHEAT.fly = true; }],
    'fly': ['🕊️ تطير! اضغط القفز مطوّل وأنت بالهوا، وإذا تركته تنزل بهدوء', () => { CHEAT.fly = true; }],
    'سيارة': ['🚗 نزلت لك سيارة قدامك — قرّب منها واضغط ✋ عشان تركب', () => spawnCheatCar()],
    'سياره': ['🚗 نزلت لك سيارة قدامك — قرّب منها واضغط ✋ عشان تركب', () => spawnCheatCar()],
    'car': ['🚗 نزلت لك سيارة قدامك — قرّب منها واضغط ✋ عشان تركب', () => spawnCheatCar()],
  };
  const dropCheatCar = () => { for (const c of cars.list.filter((c) => c.cheat)) { if (cars.driving === c) cars.exit(player); c.g.removeFromParent(); cars.list = cars.list.filter((o) => o !== c); } };
  const spawnCheatCar = () => { if (player.driving) return; dropCheatCar(); const y = player.yaw, c = cars.spawn({ x: player.pos.x + Math.sin(y) * 3.2, y: player.pos.y, z: player.pos.z + Math.cos(y) * 3.2, yaw: y, kind: 'sport', color: 0xdc2626, free: true }); c.cheat = true; };
  const msg = (t, c) => { const m = $('#codeMsg'); m.textContent = t; m.style.color = c; };
  const off = () => { dropCheatCar(); CHEAT.on = false; CHEAT.speed = 1; CHEAT.fly = false; CHEAT.used = []; document.body.classList.remove('cheat'); };
  const tryCode = () => { const v = $('#codeIn').value.trim().toLowerCase().replace(/[\u064B-\u0652]/g, ''); const c = CODES[v];
    if (!c) { const raw = $('#codeIn').value; import('./nw-door.js').then((m) => { if (!m.tryKey(raw)) return msg('❌ كلمة سر غلط', '#fca5a5'); $('#codeIn').value = ''; msg('', ''); $('#codeSheet').classList.remove('on'); }).catch(() => msg('❌ كلمة سر غلط', '#fca5a5')); return; }
    c[1](); CHEAT.on = true; if (!CHEAT.used.includes(v)) CHEAT.used.push(v); document.body.classList.add('cheat'); msg(c[0] + ' — والعالم صار أصعب 😈', '#fde68a'); $('#codeIn').value = ''; say(c[0] + ' 😈 صعوبة فائقة: الأعداء أسرع ويشوفون أبعد وضربتهم ضعف'); };
  $('#pCode').onclick = () => { msg(CHEAT.on ? '😈 مفعّل الحين: ' + CHEAT.used.join('، ') : '', '#fde68a'); $('#codeSheet').classList.add('on'); };
  $('#codeOk').onclick = tryCode; $('#codeClose').onclick = () => $('#codeSheet').classList.remove('on');
  $('#codeOff').onclick = () => { off(); msg('✅ رجعت اللعبة طبيعية', '#86efac'); say('✅ رجعت اللعبة طبيعية'); };
  const ci = $('#codeIn'); for (const ev of ['keydown', 'keyup', 'keypress']) ci.addEventListener(ev, (e) => { e.stopPropagation(); if (ev === 'keydown' && e.key === 'Enter') tryCode(); });
}
{ // 🛠️ إعدادات المطور: رمز صاحب اللعبة (التحقق كله في devmode.js، والرمز نفسه ما ينحفظ بالكود)
  const dm = () => import('./devmode.js');
  const dMsg = (t, c) => { const m = $('#devMsg'); m.textContent = t; m.style.color = c || ''; };
  let pv = 0;
  const paint = async () => {
    const my = ++pv; let own = false, d = null; try { d = await dm(); own = await d.isOwner(); } catch (e) {}
    if (my !== pv) return;
    /* أزرار البطاقة عليها display من الستايل، فنخفيها بـ display مو hidden */
    $('#devIn').hidden = own; $('#devOk').hidden = own; $('#devOk').style.display = own ? 'none' : ''; $('#devOpts').hidden = !own;
    $('#devP').textContent = own ? '✅ وضع المطور شغّال على هالجهاز.' : 'لصاحب اللعبة بس. اكتب رمز المطور، وينحفظ على هالجهاز.';
    if (own) { const v = d.getFlag('vx') !== false; $('#devVx').textContent = '🎙️ مغيّر الصوت بالمساحة: ' + (v ? 'ظاهر' : 'مخفي'); $('#devVx').setAttribute('aria-pressed', String(v)); }
  };
  let busy = false, fails = 0, waitT = 0;
  const tryDev = async () => {
    if (busy) return; if (Date.now() < waitT) return dMsg('⏳ محاولات كثير — انتظر شوي وجرّب', '#fde68a');
    const v = $('#devIn').value; if (!v.trim()) return dMsg('اكتب الرمز أول', '#fde68a');
    busy = true; dMsg('… نتأكد', '#cbd5e1'); let ok = false; try { ok = await (await dm()).unlock(v); } catch (e) {} busy = false; $('#devIn').value = '';
    if (!ok) { if (++fails >= 5) { fails = 0; waitT = Date.now() + 30000; } return dMsg('❌ الرمز غلط', '#fca5a5'); }
    fails = 0; dMsg('✅ انفتح وضع المطور على هالجهاز', '#86efac'); paint();
  };
  $('#pDev').onclick = () => { dMsg(''); $('#devSheet').classList.add('on'); paint(); };
  $('#devOk').onclick = tryDev; $('#devClose').onclick = () => $('#devSheet').classList.remove('on');
  $('#devVx').onclick = async () => { const d = await dm(); d.setFlag('vx', d.getFlag('vx') === false); paint(); };
  $('#devLock').onclick = async () => { (await dm()).lock(); dMsg('🔒 انقفل وضع المطور على هالجهاز', '#fde68a'); paint(); };
  const di = $('#devIn'); for (const ev of ['keydown', 'keyup', 'keypress']) di.addEventListener(ev, (e) => { e.stopPropagation(); if (ev === 'keydown' && e.key === 'Enter') tryDev(); });
}
$('#ctlClose').onclick = () => $('#ctlSheet').classList.remove('on');
$('#ctlEdit').onclick = () => { $('#ctlSheet').classList.remove('on'); $('#pause').classList.remove('on'); if (TOUCH && !remote.on) $('#touch').classList.add('on'); openEditor((saved) => { $('#pause').classList.add('on'); if (!TOUCH) $('#touch').classList.remove('on'); say(saved ? '✅ انحفظ ترتيبك — كل شي بمكانه اللي اخترته' : '↩️ ما تغيّر شي'); }); };
initControlSheet({ dropdown: (...a) => dropdown(...a), say: (t) => say(t) });
$('#volTest').onclick = () => { sfx.init(); sfx.S('punch_h', 0.8); sfx.S('nf_gem', 0.6, { delay: 0.35 }); sfx.voice('look_out', null, 1); sfx.speak('مين هناك؟', { pitch: 0.7 }); };
$('#pProg').onclick = () => openProgress(); $('#progClose').onclick = () => $('#prog').classList.remove('on');
$('#pHelp').onclick = () => $('#help').classList.toggle('on');
$('#pGuides').onclick = () => { guideOff = !guideOff; if (!guideOff) for (const k in guideSeen) delete guideSeen[k]; guideSave(); syncGuideBtn(); say(guideOff ? '📖 الشروحات مطفية — بتطلع رسائل قصيرة بس' : '📖 الشروحات رجعت — بتطلع كلها من جديد وتوقّف اللعبة لين تقراها'); };
syncGuideBtn();
/* ---------- big-screen mode: this device renders, a phone is the controller ---------- */
const tvHooks = {
  press: (k, n) => {
    if (k === 'pause') { if ($('#tv').classList.contains('on')) closeTV(); else if (started) togglePause(); return; }
    if (activeMenu()) { if (k === 'jump' || k === 'act' || k === 'atk' || k === '__ok') menuSelect(); else if (k === 'roll') menuBack(); return; }
    if (k === 'zin' || k === 'zout') { stealth.zoomStep(k === 'zin' ? 1 : -1); return; }
    if (!PAD_EMO[k]) return; /* زر غير معروف (مثل __ok برّا القوائم) */
    vin[k] = (vin[k] || 0) + n;
  },
  look: (dx, dy) => { cam.dx += dx; cam.dy += dy; },
  onConnect: () => { window.KeepAwake && window.KeepAwake.on(); autoTV(); document.body.classList.add('tvmode'); $('#touch').classList.remove('on'); $('#tvBadge').classList.add('on'); say('📱 الجوال صار يد التحكم! الشاشة هذي للعرض بس 📺'); sendTV({ hp: player.hp, max: player.maxHp, sh: $('#shards').textContent, sp: !!G.upg.spin }); },
  onDisconnect: () => { window.KeepAwake && window.KeepAwake.off(); $('#tvBadge').classList.remove('on'); document.body.classList.remove('tvmode'); if (TOUCH && started) $('#touch').classList.add('on'); say('⚠️ انقطع اتصال الجوال — افتح ⏸ ← 📺 عشان تربطه مرة ثانية.'); },
};
function autoTV() {
  let pref = null; try { pref = localStorage.getItem('nw_tv'); } catch (e) {}
  if (false && !LITE && pref !== '0') { LITE = true; applyQuality(1); setTimeout(() => say('📺 فعّلت «وضع التلفزيون» عشان تكون اللعبة سلسة على الشاشة — تقدر تطفيه من ⏸'), 1500); }
}
let MIRROR = false; try { MIRROR = localStorage.getItem('nw_mirror') === '1'; } catch (e) {}
function applyMirror() {
  document.body.classList.toggle('mirror', MIRROR);
  $('#pMirror').textContent = '🪞 وضع المرآة (لما تبث شاشة الجوال للتلفزيون): ' + (MIRROR ? 'شغّال ✅' : 'طافي') + ' ▾';
  if (MIRROR) { if (LITE) { LITE = false; try { localStorage.setItem('nw_tv', '0'); } catch (e) {} } try { screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {}); } catch (e) {} }
}
applyMirror();
$('#pMirror').onclick = () => dropdown($('#pMirror'), [[false, 'طافي'], [true, 'شغّال (أزرار شفافة للبث)']], MIRROR, (v) => { if (v === MIRROR) return; MIRROR = v; try { localStorage.setItem('nw_mirror', MIRROR ? '1' : '0'); } catch (e) {} applyMirror(); if (MIRROR) say('🪞 وضع المرآة: الأزرار صارت شفافة عشان الصورة تطلع نظيفة على التلفزيون — اللعبة بأعلى جودة الجوال'); });
$('#pTVmode').onclick = () => dropdown($('#pTVmode'), [[false, 'طافي (عادي)'], [true, 'شغّال (للشاشات الضعيفة)']], LITE, (v) => { if (v === LITE) return; LITE = v; try { localStorage.setItem('nw_tv', LITE ? '1' : '0'); } catch (e) {} if (LITE) applyQuality(1); else location.reload(); });
const openBig = () => { sfx.init(); try { if (window.parent !== window && window.parent.PortalCast) { window.parent.PortalCast.open(); return; } } catch (e) {} openTV(tvHooks); };
const ninjaLayout = () => ({ title: 'عالم العوالم', stick: true, look: true, pause: true, buttons: [{ id: 'jump', label: stealth.aiming ? '🫁 احبس نفسك (مطوّل)' : player && player.hullEdge && player.hullEdge() ? '🧗 تعلّق برّا' : '🦘 قفز' }, { id: 'atk', label: stealth.aiming ? '🎯 أطلق' : stealth.holding ? '😵 اخنق' : player && player.spy ? '👊 ضرب' : '⚔️ ضرب' }, { id: 'roll', label: '🌀 تدحرج' }, { id: 'act', label: stealth.aiming ? '🔁 سلاح' : stealth.holding ? '🌊 ارمِ' : player && player.state === 'hug' ? '🤜 طق' : '✋ شيل' }].concat(cfg && cfg.ship ? [{ id: 'aim', label: stealth.aiming ? '❌ إلغاء التصويب' : '🔫 مسدس' }] : []).concat(stealth.aiming ? [{ id: 'zin', label: '🔍＋' }, { id: 'zout', label: '🔍－' }] : []).concat(stealth.gadgetLabel() ? [{ id: 'sp', label: stealth.gadgetLabel() }] : G.upg.spin ? [{ id: 'sp', label: '✴️ دوّامة' }] : []) });
// 🎮 يد التحكم بالجوال تاخذ نفس أيقونات وألوان أزرار اللعبة بالضبط
const padLayout = () => { const L2 = ninjaLayout(); for (const b of L2.buttons) { const el = document.getElementById(b.id + 'Btn'), h = touchCache[b.id + 'Btn'];
  if (el && h) { const sv = h.match(/<svg[\s\S]*<\/svg>/), sm = h.match(/<small>([\s\S]*?)<\/small>/); if (sv) b.svg = sv[0]; if (sm) b.name = sm[1]; const cs = getComputedStyle(el); b.c = cs.getPropertyValue('--c').trim(); b.br = cs.borderRadius; b.off = el.classList.contains('off'); } }
  if (!started || activeMenu()) return L2;
  /* 🪞 70.1 يد التحكم = نفس أزرار اللعب بالضبط: كل زر ظاهر الحين (حسب الموقف) بمكانه وحجمه وشكله ولونه من CSS نفسه */
  const box = document.querySelector('#touch .btns'); if (!box) return L2;
  const px = (v) => (v === 'auto' || v == null ? 0 : Math.round(parseFloat(v) || 0)), bc = getComputedStyle(box), list = [];
  for (const el of box.querySelectorAll('button[data-btn]')) {
    const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    const id = el.dataset.btn, h = el.innerHTML, sv = h.match(/<svg[\s\S]*<\/svg>/), sm = h.match(/<small>([\s\S]*?)<\/small>/), name = sm ? sm[1].replace(/<[^>]*>/g, '') : '';
    const tr = cs.translate && cs.translate !== 'none' ? cs.translate.split(' ').map(px) : [0, 0];
    list.push({ id, label: (id === 'rew' && document.body.classList.contains('flipmode') ? '🙃' : id === 'rew' && document.body.classList.contains('lumimode') ? '🌙' : id === 'rew' && document.body.classList.contains('waslmode') ? '🔗' : PAD_EMO[id] || '🔘') + ' ' + name, name, svg: sv ? sv[0] : null, c: cs.getPropertyValue('--c').trim(), br: cs.borderRadius, off: el.classList.contains('off'), rot: document.body.classList.contains('bs-sym'),
      pos: { r: px(cs.right) - (tr[0] || 0), b: px(cs.bottom) - (tr[1] || 0), w: px(cs.width), h: px(cs.height), s: parseFloat(cs.scale) || 1 } });
  }
  if (stealth.aiming) { const sv = (q) => { const m = (document.querySelector(q) || {}).innerHTML; const x = m && m.match(/<svg[\s\S]*<\/svg>/); return x ? x[0] : null; }; /* نفس أزرار التكبير ونَفَس القنّاص اللي تطلع بالنص */
    list.push({ id: 'zin', label: '🔍 تكبير', name: 'تكبير', svg: sv('#zIn'), c: '74,222,128', row: true }, { id: 'zout', label: '🔎 تصغير', name: 'تصغير', svg: sv('#zOut'), c: '74,222,128', row: true });
    if (!list.some((x) => x.id === 'jump')) list.push({ id: 'jump', label: '🫁 احبس نفسك', name: 'نَفَس (مطوّل)', svg: sv('#zBreath'), c: '125,211,252', row: true }); }
  return { ...L2, buttons: list, mirror: true, box: { w: px(bc.width), h: px(bc.height), r: px(bc.right), b: px(bc.bottom), s: parseFloat(bc.scale) || 1 } }; };
const PAD_EMO = { jump: '🦘', atk: '⚔️', roll: '🌀', act: '✋', aim: '🔫', throw: '🥫', prone: '⬇️', fly: '🕊️', rope: '🪝', run: '🏃', sp: '✴️', rew: '⏪' };
attachPortal(tvHooks, padLayout);
if (STREAM) attachPortal(tvHooks, padLayout, true);
$('#pTV').onclick = () => { togglePause(false); openBig(); };
$('#titleTV').onclick = (e) => { e.stopPropagation(); openBig(); };
$('#tvClose').onclick = () => closeTV();
/* ---------- custom 3D character (.glb) ---------- */
skin = new Skin(hero);
async function applySkin(buf, announce) {
  try {
    const clips = await skin.load(buf); $('#pSkinOff').hidden = false;
    if (announce) say(skin.mode === 'life' ? (skin.autoRigged ? '✨ شخصيتك صارت حيّة! ما كان فيها هيكل — حلّلنا شكلها وبنينا لها عظام، وتتحرك الحين بحركات النينجا كلها 🎉' : '✨ شخصيتك صارت حيّة! لقينا عظامها وتتحرك بحركات النينجا كلها 🎉') : '🧍 شخصيتك جاهزة بحركاتها: ' + clips.join('، ') + ' 🎉');
    return true;
  } catch (e) { console.error(e); if (announce) say('⚠️ ما قدرت أقرأ الملف — تأكد إنه ملف GLB سليم.'); return false; }
}
$('#pSkin').onclick = () => $('#skinFile').click();
$('#skinFile').onchange = async (e) => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  if (f.size > 60 * 1024 * 1024) return say('⚠️ الملف كبير مرة (أكثر من ٦٠ ميقا).');
  const buf = await f.arrayBuffer(); togglePause(false);
  heroTok++; customSkin = true; if (await applySkin(buf, true)) saveSkinFile(buf).catch(() => {});
};
$('#pSkinOff').onclick = () => { skin.clear(); clearSkinFile(); customSkin = false; wearHero(charOf(SAVE.char)); $('#pSkinOff').hidden = true; togglePause(false); say('↩️ رجع النينجا المعصوب الأصلي.'); };
loadSkinFile().then((buf) => { if (buf) { customSkin = true; applySkin(buf, false); } else wearHero(charOf(SAVE.char)); });
/* ▾ قائمة منسدلة: تضغط الإعداد تنفتح كل الخيارات تحته وتختار مباشرة (بدل الضغط المتكرر) */
function dropdown(btn, opts, cur, pick) {
  const open = btn.nextElementSibling && btn.nextElementSibling.classList.contains('dd');
  document.querySelectorAll('.dd').forEach((d) => d.remove()); document.querySelectorAll('.ddOpen').forEach((b) => b.classList.remove('ddOpen'));
  if (open) return;
  const d = document.createElement('div'); d.className = 'dd'; btn.classList.add('ddOpen');
  opts.forEach(([v, label]) => { const o = document.createElement('button'); o.textContent = (v === cur ? '✓ ' : '') + label; if (v === cur) o.className = 'cur'; o.onclick = (ev) => { ev.stopPropagation(); d.remove(); btn.classList.remove('ddOpen'); pick(v); }; d.appendChild(o); });
  btn.after(d); const m = activeMenu(); if (m) { const bs = menuButtons(m); navIdx = Math.max(0, bs.indexOf(d.querySelector('.cur') || d.firstChild)); menuNav(0); }
}
const THEMES = [['pro', '🕹️ احترافي (جديد)'], ['glass', '✨ زجاج لامع'], ['gold', '👑 أسود وذهبي'], ['sakura', '🌸 ساكورا'], ['auto', 'تلقائي (حسب العالم)'], ['royal', 'ذهبي ملكي'], ['crimson', 'ساموراي أحمر'], ['neon', 'نيون'], ['ice', 'جليدي'], ['mono', 'أبيض وأسود'], ['custom', '🎨 لوني الخاص…']];
let BTHEME = 'pro', BMINE = '#ffd166'; try { BTHEME = localStorage.getItem('nw_btheme') || 'pro'; BMINE = localStorage.getItem('nw_bmine') || BMINE; } catch (e) {}
function applyBTheme() { const c = document.body.classList; THEMES.forEach(([k]) => c.toggle('th-' + k, k === BTHEME && k !== 'auto')); const h = BMINE.replace('#', ''); document.body.style.setProperty('--mine', [0, 2, 4].map((i) => parseInt(h.substr(i, 2), 16)).join(',')); const b = $('#pBtnTheme'); if (b) b.textContent = '🎨 ثيم الأزرار: ' + (THEMES.find((t) => t[0] === BTHEME) || THEMES[0])[1].replace('…', '') + ' ▾'; }
applyBTheme();
$('#pBtnTheme').onclick = () => dropdown($('#pBtnTheme'), THEMES, BTHEME, (v) => {
  const save = () => { try { localStorage.setItem('nw_btheme', BTHEME); localStorage.setItem('nw_bmine', BMINE); } catch (e) {} applyBTheme(); };
  if (v === 'custom') { const inp = document.createElement('input'); inp.type = 'color'; inp.value = BMINE; inp.style.cssText = 'position:fixed;opacity:0;pointer-events:none'; document.body.appendChild(inp); inp.oninput = inp.onchange = () => { BMINE = inp.value; BTHEME = 'custom'; save(); }; inp.click(); setTimeout(() => inp.remove(), 60000); BTHEME = 'custom'; save(); return; }
  BTHEME = v; save();
});
$('#pBtnStyle').onclick = () => dropdown($('#pBtnStyle'), [['classic', 'كلاسيكي (أيقونة + وصف)'], ['sym', 'رموز ✕ ○ □ △ (تصميمنا)'], ['symlab', 'رموز + وصف صغير']], BSTYLE, (v) => { BSTYLE = v; try { localStorage.setItem('nw_bstyle', v); } catch (e) {} applyBStyle(); say(v === 'classic' ? '🎮 رجعت الأزرار الكلاسيكية' : '🎮 ✕ قفز • □ ضرب • ○ تدحرج • △ تفاعل — والأزرار تتغير حسب الموقف بنفس الرمز'); });
$('#pChar').onclick = () => dropdown($('#pChar'), CHAR_OPTS(), charOf(SAVE.char).id, pickChar);
if ($('#pOutfit')) $('#pOutfit').onclick = () => dropdown($('#pOutfit'), OUTFIT_OPTS(), SAVE.outfit || 'auto', pickOutfit);
if ($('#titleChar')) $('#titleChar').onclick = (ev) => { ev.stopPropagation(); dropdown($('#titleChar'), CHAR_OPTS(), charOf(SAVE.char).id, pickChar); };
charLabel(); outfitLabel();
$('#pWx').onclick = () => G.calm ? dropdown($('#pWx'), calm.WX, weather.wx, (v) => calm.pickWx(v)) : dropdown($('#pWx'), WEATHERS, weather.wx, (v) => { weather.wx = v; weather.save(); applyWeather(); say('🌦️ ' + WEATHERS.find((w) => w[0] === v)[1] + (v === 'rain' || v === 'storm' ? ' — المطر يغطي صوت خطواتك' : v === 'fog' ? ' — الضباب يقصّر نظر الحراس' : '')); });
$('#pTod').onclick = () => G.calm ? dropdown($('#pTod'), calm.TOD, calm.todNow(), (v) => calm.pickTod(v)) : dropdown($('#pTod'), TIMES, weather.tod, (v) => { weather.tod = v; weather.save(); applyWeather(); });
wxLabel();
$('#pHQ').onclick = () => dropdown($('#pHQ'), [['ultra', '⚡ فائق: أعلى دقة بدون تعليق (مُوصى)'], ['auto', 'تلقائي (حسب جوالك)'], ...QL.map((q, i) => [i, q.name])], qMode, (v) => { qMode = v; dynS = 1; qCtl.reset(performance.now()); if (v === 'ultra') { try { document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => {}); screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {}); } catch (e) {} } try { localStorage.setItem('nw_q', String(qMode)); } catch (e) {} applyQuality(qMode === 'auto' || qMode === 'ultra' ? (LOW ? 2 : 1) : qMode); });
$('#pUpg').onclick = () => { renderShop(); $('#upgList').classList.toggle('on'); };
/* ⏸ ١٧.١: قائمة الاستراحة بتبويبات ومربعات بأيقوناتنا. الأزرار نفسها (ونصوصها تتغير من الكود)، ونزيّنها:
   الإيموجي يصير أيقونة، و«الاسم: القيمة» يصير عنوان وتحته القيمة */
const PZ_IC = { pLooks: 'palette', pResume: 'play', pCalm: 'leaf', pPlaces: 'map', pSleep: 'moon', pCheck: 'flag', pHub: 'home', pUpg: 'cart', pProg: 'chart', pChar: 'person', pOutfit: 'shirt', pCoop: 'users', pSkin: 'cube', pSkinOff: 'undo', pCode: 'key', pWx: 'cloud', pTod: 'clock', pSecret: 'eye', pData: 'map', pTV: 'tv', pTVmode: 'tv', pMirror: 'mirror', pSound: 'sound', pVol: 'sliders', pHQ: 'hq', pCtl: 'pad', pGuides: 'book', pHelp: 'help', pVault: 'shield', pVR: 'vr', pPhoneVR: 'vr', pStory: 'story', pHero: 'crown', pHap: 'vibrate', pSmooth: 'pulse', pDev: 'wrench' };
const EMO = /^[\p{Extended_Pictographic}\p{Emoji_Presentation}\uFE0F\u200D\s]+/u;
function pzDeco(b) {
  if (!b || !PZ_IC[b.id] || b.querySelector(':scope > .pi')) return;
  const t = b.textContent.replace(/[▾▶]/g, '').trim().replace(EMO, ''); let lab = t, val = '';
  const c = t.indexOf(':'); if (c > 0) { lab = t.slice(0, c); val = t.slice(c + 1); }
  const m = lab.match(/^(.*?)\s*\((.*)\)\s*$/); if (m) { lab = m[1]; if (!val) val = m[2]; }
  b.innerHTML = '<span class="pi">' + icon(PZ_IC[b.id]) + '</span><span class="pt"><b></b><small></small></span>';
  b.querySelector('b').textContent = lab.trim(); b.querySelector('small').textContent = val.replace(/✅/g, '').trim();
}
function pillDeco(el, ic) { if (!el || el.querySelector('.pi')) return; const raw = el.textContent; el.dataset.raw = raw; el.innerHTML = '<span class="pi">' + icon(ic) + '</span><span></span>'; el.lastChild.textContent = raw.replace(EMO, ''); }
try {
  Object.keys(PZ_IC).forEach((id) => pzDeco($('#' + id)));
  new MutationObserver((ms) => { for (const mu of ms) { const b = mu.target.nodeType === 1 ? mu.target.closest('button') : mu.target.parentElement && mu.target.parentElement.closest('button'); if (b) pzDeco(b); } }).observe($('#pause'), { childList: true, subtree: true, characterData: true });
  const pills = () => { pillDeco($('#shards'), 'gem'); pillDeco($('#coins'), 'star'); };
  pills(); new MutationObserver(pills).observe($('#topbar'), { childList: true, subtree: true, characterData: true });
  $('#pauseBtn').innerHTML = icon('pause'); $('#dTro').innerHTML = icon('trophy');
  /* 🔄 للجوال والتابلت بس (مو التلفزيون ولا الكمبيوتر) */
  if ($('#rotBtn') && (matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window) && !STREAM) { $('#rotBtn').hidden = false; document.body.classList.add('hasRot'); makeRotate({ btn: $('#rotBtn'), say: (t) => say(t), icon }); }
  document.querySelectorAll('.pzI[data-i]').forEach((e) => { e.innerHTML = icon(e.dataset.i); });
  const tabs = [...document.querySelectorAll('.pzTabs button')];
  tabs.forEach((tb, i) => tb.onclick = (ev) => {
    ev.stopPropagation(); if (tb.classList.contains('on')) return;
    tabs.forEach((x) => x.classList.toggle('on', x === tb)); document.querySelector('.pzInd').style.transform = 'translateX(' + (-100 * i) + '%)';
    document.querySelectorAll('.dd').forEach((d) => d.remove()); document.querySelectorAll('.ddOpen').forEach((x) => x.classList.remove('ddOpen'));
    document.querySelectorAll('.pzGrid').forEach((g) => { const on = g.dataset.pg === tb.dataset.pt; g.hidden = !on; g.classList.toggle('in', on); });
    try { sfx.ui && sfx.ui(); } catch (e) {}
  });
} catch (e) {}
/* 🎨 ١٨: لون النظام + صفحة التخصيص + أصوات القوائم + خروج الصفحات بنعومة */
const SYSC = [['gold', 'ذهبي', '#fde68a', '#f59e0b'], ['sky', 'سماوي', '#a5f3fc', '#06b6d4'], ['ocean', 'أزرق ليلي', '#bfdbfe', '#3b82f6'], ['violet', 'بنفسجي', '#ddd6fe', '#8b5cf6'], ['rose', 'وردي', '#fbcfe8', '#ec4899'], ['crimson', 'قرمزي', '#fecaca', '#ef4444'], ['emerald', 'زمردي', '#a7f3d0', '#10b981'], ['silver', 'فضي', '#f8fafc', '#94a3b8']];
const MONTH = ['silver', 'gold', 'emerald', 'rose', 'sky', 'violet', 'crimson', 'gold', 'ocean', 'crimson', 'emerald', 'sky'];
let SYSK = 'gold', SYSMINE = '#38bdf8'; try { SYSK = localStorage.getItem('nw_sys') || 'gold'; SYSMINE = localStorage.getItem('nw_sysmine') || SYSMINE; } catch (e) {}
function applySys() {
  const c = document.body.classList, k = SYSK === 'month' ? MONTH[new Date().getMonth()] : SYSK;
  SYSC.forEach(([n]) => c.toggle('sys-' + n, n === k && n !== 'gold')); c.toggle('sys-custom', k === 'custom');
  if (k === 'custom') { const h = SYSMINE.replace('#', ''), rgb = [0, 2, 4].map((i) => parseInt(h.substr(i, 2), 16)); const lt = rgb.map((v) => Math.round(v + (255 - v) * 0.6)); const st = document.body.style; st.setProperty('--cA2', SYSMINE); st.setProperty('--cA1', 'rgb(' + lt.join(',') + ')'); st.setProperty('--cAr', rgb.join(',')); }
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = '#05060f';
}
applySys();
const BT_PICK = [['pro', 'احترافي', 'زجاج داكن نظيف (جديد)'], ['glass', 'زجاج لامع', 'الشكل القديم'], ['gold', 'أسود وذهبي', 'فخم'], ['neon', 'نيون', 'مضيء'], ['mono', 'أبيض وأسود', 'بسيط'], ['sakura', 'ساكورا', 'وردي ناعم']];
function looksRender() {
  const sw = $('#lkSys'); sw.innerHTML = '';
  [...SYSC, ['month', 'لون الشهر'], ['custom', 'لونك الخاص']].forEach(([k, n, a1, a2]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.v = k; b.setAttribute('aria-label', n); if (a1) { b.style.setProperty('--s1', a1); b.style.setProperty('--s2', a2); } if (k === 'month') b.textContent = String(new Date().getMonth() + 1); b.classList.toggle('on', SYSK === k);
    b.onclick = () => { if (k === 'custom') { const inp = document.createElement('input'); inp.type = 'color'; inp.value = SYSMINE; inp.style.cssText = 'position:fixed;opacity:0;pointer-events:none'; document.body.appendChild(inp); inp.oninput = inp.onchange = () => { SYSMINE = inp.value; try { localStorage.setItem('nw_sysmine', SYSMINE); } catch (e) {} applySys(); }; inp.click(); setTimeout(() => inp.remove(), 60000); }
      SYSK = k; try { localStorage.setItem('nw_sys', k); } catch (e) {} applySys(); looksRender(); };
    sw.appendChild(b); });
  const cur = SYSC.find((x) => x[0] === (SYSK === 'month' ? MONTH[new Date().getMonth()] : SYSK)); $('#lkSysN').textContent = SYSK === 'month' ? 'لون الشهر: يتغيّر كل شهر لحاله (' + (cur ? cur[1] : '') + ')' : SYSK === 'custom' ? 'لونك الخاص' : cur ? cur[1] : '';
  const pv = $('#lkBtnPrev'); pv.innerHTML = [['jump', 'var(--ar)', 'big'], ['sword', '251,113,133', ''], ['roll', '167,139,250', ''], ['hand', '251,191,36', '']].map(([ic, c, cl]) => '<button type="button" disabled class="pv ' + cl + '" style="--c:' + c + '">' + icon(ic) + '</button>').join('');
  const row = $('#lkBtn'); row.innerHTML = ''; BT_PICK.forEach(([k, n, d]) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = '<b></b><small></small>'; b.firstChild.textContent = n; b.lastChild.textContent = d; b.classList.toggle('on', BTHEME === k); b.onclick = () => { BTHEME = k; try { localStorage.setItem('nw_btheme', k); } catch (e) {} applyBTheme(); looksRender(); }; row.appendChild(b); });
  const sn = $('#lkSnd'); sn.innerHTML = ''; PACKS.forEach(([k, n, d]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.snd = k; b.innerHTML = '<b></b><small></small>'; b.firstChild.textContent = n; b.lastChild.textContent = d; b.classList.toggle('on', ui.pack === k); b.onclick = () => { ui.setPack(k); looksRender(); }; sn.appendChild(b); });
  if (activeMenu() === $('#looks')) setTimeout(() => menuNav(0), 0);
}
function openLooks() { looksRender(); ui.setSystem('looks'); $('#looks').classList.add('on'); navIdx = 0; setTimeout(() => menuNav(0), 30); }
try {
  $('#lkIco').innerHTML = icon('palette'); $('#tPal').innerHTML = icon('palette');
  $('#tPal').onclick = (e) => { e.stopPropagation(); openLooks(); };
  $('#pLooks').onclick = () => openLooks();
  $('#lkOk').onclick = () => { $('#looks').classList.remove('on'); ui.setSystem(paused ? 'pause' : 'title'); setTimeout(() => { if (activeMenu()) menuNav(0); }, 60); };
  ui.setVolume(() => (sfx.on ? Math.min(1.4, (sfx.vol.master ?? 0.85) * (sfx.vol.sfx ?? 0.9) / 0.76) : 0));
  /* كل ضغطة زر بقائمة لها صوت ناعم (أزرار اللمس داخل اللعب لها أصواتها) */
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('button'); if (!b || b.closest('#touch') || b.disabled) return;
    if (b.closest('.pzTabs')) ui.tab(); else if (b.id === 'startBtn') ui.start(); else if (b.id === 'pResume' || b.id === 'lkOk' || /^(x|close)/i.test(b.id)) ui.back(); else if (b.dataset.snd) return; else ui.select(); }, true);
  /* الصفحات: صوت فتح/إغلاق، وتختفي بنعومة */
  const shT = new WeakMap();
  new MutationObserver((ms) => { for (const mu of ms) { const el = mu.target, was = (mu.oldValue || '').split(' ').includes('on'), now = el.classList.contains('on'); if (was === now) continue;
    if (now) { el.classList.remove('closing'); clearTimeout(shT.get(el)); if (el.id === 'pause') ui.setSystem('pause'); else if (el.id === 'done') ui.setSystem('done'); else if (el.id === 'prog' || el.id === 'shop') ui.setSystem('shop'); ui.open(); }
    else { if (el.id === 'done' || !started && el.id !== 'looks') { continue; } el.classList.add('closing'); shT.set(el, setTimeout(() => el.classList.remove('closing'), 230)); ui.close(); if (el.id === 'pause') ui.setSystem('game'); } } })
    .observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'], attributeOldValue: true });
} catch (e) {}
function pauseInfo() {
  try {
    const on = G.calm, dojo = worldId === 'dojo' || worldId === 'vtrain' || !!(level && level.data); $('#pCalm').hidden = !on && (dojo || net.on || !!G.storyOn || !!level.cine); $('#pCalm').textContent = on ? calm.playLabel() + ': ' + (calm.parked() ? 'مثل ما تركته' : 'من بدايته') : 'تأمّل: تمشّى هنا بدون لعب'; $('#pResume').textContent = on ? 'كمّل التأمّل' : 'كمّل اللعب'; $('#pause h2').textContent = on ? 'تأمّل' : 'استراحة'; calm.paint(); PZ_IC.pCalm = on ? 'play' : 'leaf'; pzDeco($('#pCalm')); pzDeco($('#pResume')); if (on) wxLabel();
    $('#pzWorld').textContent = cfg.name || ''; const n = cfg.shardTotal ? SAVE.shards.filter((s) => s.startsWith(cfg.id + '-')).length : SAVE.shards.filter((s) => /^w[1-6]-/.test(s)).length;
    const el = $('#pzStats'); el.innerHTML = '<span class="g"><span class="pi">' + icon('gem') + '</span>' + n + '/' + (cfg.shardTotal || 60) + '</span><span class="s"><span class="pi">' + icon('star') + '</span>' + starTotal(SAVE) + '</span><span class="c"><span class="pi">' + icon('coin') + '</span>' + (SAVE.coins || 0) + '</span>';
  } catch (e) {}
}
try { $('#tLogo').innerHTML = NW_LOGO; document.querySelectorAll('#title .ti[data-i]').forEach((e) => { e.innerHTML = icon(e.dataset.i); }); } catch (e) {}
if ($('#storyBtn')) $('#storyBtn').onclick = (ev) => { ev.stopPropagation(); location.href = '?story'; };
import('./dojo.js').then((m) => { const b = $('#dojoBtn'); if (b && !m.dojoDone()) b.classList.add('new'); });
if ($('#dojoBtn')) $('#dojoBtn').onclick = (ev) => { ev.stopPropagation(); $('#startBtn').click(); RESUME = null; setTimeout(() => goWorld('dojo', worldId), 320); };
if ($('#calmBtn')) $('#calmBtn').onclick = (ev) => { ev.stopPropagation(); calm.openSheet(); };
$('#startBtn').onclick = () => {
  if (STREAM) { let pc = null; try { pc = window.parent.__padAudio; } catch (e) {} sfx.init(pc || undefined, true); } else sfx.init(); started = true; $('#title').classList.add('off'); dispatchEvent(new Event('nw-started')); setTimeout(() => $('#title').remove(), 900);
  sfx.music(cfg.music); sfx.ear = camera; sfx.amb(ambFor()); $('#hudWrap').classList.add('on'); if (TOUCH && !remote.on) $('#touch').classList.add('on');
  try { if (TOUCH && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {}); } catch (e) {}
  if (RESUME && RESUME !== worldId) { const r = RESUME; RESUME = null; setTimeout(() => goWorld(r, null), 300); }
  else if (!(calm && calm.boot)) setTimeout(() => banner(cfg.name, cfg.sub, worldId), 400);
  if (calm && calm.boot) return; /* 🌿 «تأمّل» من شاشة البداية: يدخل مكانه على طول */
  setTimeout(() => { if (!guideOn && guideQ.length) nextGuide(); }, 1300);
  setTimeout(() => { const t = level.triggers.find((t) => !t.fired && Math.hypot(t.pos.x - player.pos.x, t.pos.z - player.pos.z) < t.r); if (t) { t.fired = true; say(t.text); } }, 900);
};

/* ---------------- items ---------------- */
function nearItem() { let best = null, bd = 1.7; for (const it of level.items) { if (it.carried || it.placed) continue; const d = Math.hypot(it.pos.x - player.pos.x, it.pos.z - player.pos.z); if (d < bd && Math.abs(it.pos.y - 0.6 - player.pos.y) < 1.6) { bd = d; best = it; } } return best; }
function nearPed() { if (!player.carry) return null; for (const p of level.pedestals) { if (p.filled >= p.need || p.accept !== player.carry.kind) continue; if (Math.hypot(p.pos.x - player.pos.x, p.pos.z - player.pos.z) < 2.6 && Math.abs(p.pos.y - player.pos.y) < 1.5) return p; } return null; }
function nearNpc() { return npc && player.pos.distanceTo(npc.root.position) < 3 ? npc : null; }
/* طَرق على الجدار: صوت معدني يجذب أقرب حارس يفتّش مكان الطرق — تكتيك تسلل */
let knockCd = 0;
/* أزرار اللمس تتغيّر حسب الوضع (ضرب/أطلق/اخنق…) */
const PISTOL_SVG = '<svg viewBox="0 0 64 40" width="34" height="22" aria-hidden="true"><path fill="#e5e7eb" d="M4 8h44l4-4h8v10h-6l-2 3H30l-3 4h-6l-4 15H7l5-17H4z"/><rect x="48" y="9" width="12" height="3" fill="#9ca3af"/><circle cx="24" cy="16" r="3" fill="#111827"/></svg>';
const touchCache = {};
function setOff(id, off) { const b = document.getElementById(id); if (b && b.classList.contains('off') !== off) b.classList.toggle('off', off); }
function setBtn(id, html) { if (touchCache[id] === html) return; touchCache[id] = html; const b = document.getElementById(id); if (!b) return; if (BSTYLE !== 'classic' && SYM[id]) { const sm = html.match(/<small>[\s\S]*<\/small>/); b.innerHTML = '<svg class="sym" viewBox="0 0 40 40" fill="none" stroke="currentColor">' + SYM[id] + '</svg>' + (sm ? sm[0] : ''); } else b.innerHTML = html; }
const lab = (ic, t) => icon(ic) + '<small>' + t + '</small>';
/* ✕ ○ □ △ برسمتنا الخاصة */
const SYM = {
  jumpBtn: '<path d="M11 11 29 29M29 11 11 29" stroke-width="5" stroke-linecap="round"/><rect x="17" y="17" width="6" height="6" transform="rotate(45 20 20)" fill="#0b1020" stroke-width="2"/>',
  rollBtn: '<path d="M22 7a13 13 0 1 1-13.3 19.5" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="10.5" cy="13" r="2.6" fill="currentColor" stroke="none"/>',
  atkBtn: '<path d="M14 8h12l6 6v12l-6 6H14l-6-6V14z" stroke-width="4.5" fill="none" stroke-linejoin="round"/><circle cx="20" cy="20" r="2.2" fill="currentColor" stroke="none"/>',
  actBtn: '<path d="M20 7 33 31H7z" stroke-width="4.5" fill="none" stroke-linejoin="round"/><path d="M20 19.5 24.3 27h-8.6z" fill="currentColor" opacity=".55" stroke="none"/>',
};
let BSTYLE = 'classic'; try { BSTYLE = localStorage.getItem('nw_bstyle') || 'classic'; } catch (e) {}
function applyBStyle() { const c = document.body.classList; c.toggle('bs-sym', BSTYLE !== 'classic'); c.toggle('bs-nolab', BSTYLE === 'sym'); for (const k in touchCache) delete touchCache[k]; const b = document.getElementById('pBtnStyle'); if (b) b.textContent = '🎮 شكل الأزرار: ' + { classic: 'كلاسيكي', sym: 'رموز ✕○□△', symlab: 'رموز + وصف' }[BSTYLE] + ' ▾'; }
applyBStyle();
function touchLabels() {
  const bc = document.body.classList; bc.toggle('m-aim', !!stealth.aiming); bc.toggle('m-hold', !!stealth.holding); bc.toggle('m-hang', player.state === 'hang' && !!player.edgeHang); bc.toggle('m-hug', player.state === 'hug'); bc.toggle('m-radio', !!stealth.radioOpen);
  const sh = cfg && cfg.ship, aim = stealth.aiming, hold = stealth.holding, hang = player.state === 'hang' && player.edgeHang, edge = sh && !aim && player.hullEdge && player.hullEdge();
  const pullE = hang && stealth.pullTarget && stealth.pullTarget(); document.body.classList.toggle('m-pull', !!pullE);
  setBtn('atkBtn', pullE ? lab('grab', 'اسحبه') : aim ? lab('fire', 'أطلق') : hold ? lab('choke', 'اخنق') : sh ? (canGrab() ? lab('grab', 'امسكه') : lab('fist', 'ضرب')) : cfg && (cfg.city || cfg.outfit === 'diver') ? lab('fist', 'ضرب') : lab('sword', 'ضرب'));
  setBtn('aimBtn', aim ? lab('cancel', 'إلغاء') : lab('pistol', 'مسدس'));
  setBtn('actBtn', aim ? lab(stealth.weapon === 'pistol' ? 'sniper' : 'pistol', stealth.weapon === 'pistol' ? 'قنّاصة' : 'مسدس') : hold ? lab('wave', 'ارمِ') : player.state === 'hug' ? lab('knock', 'طق') : hang ? lab('none', '—') : lab('hand', 'شيل'));
  document.body.classList.toggle('m-drive', !!player.driving);
  if (player.driving) { setBtn('jumpBtn', lab('brake', 'فرامل يد')); setBtn('rollBtn', lab('dash', 'نيترو')); setBtn('atkBtn', lab('horn', 'بوري')); setBtn('actBtn', lab('back', 'انزل')); return; }
  if (cfg && (cfg.city ? cars.nearest(player.pos, 3.3) : cars.list.some((c) => c.mine && Math.hypot(c.pos.x - player.pos.x, c.pos.z - player.pos.z) < 4))) setBtn('actBtn', lab('car', 'اركب'));
  const swim = player.state === 'swim', fly = player.state === 'fly';
  { const roping = player.state === 'rope', rt = level && level.hooks ? (roping ? null : G.ropeTarget()) : null; if (level) level.ropeNow = rt; document.body.classList.toggle('ropemode', !!(level && level.hooks)); document.body.classList.toggle('m-rope', roping); setBtn('ropeBtn', lab('rope', roping ? 'اترك' : 'خطّاف')); setOff('ropeBtn', !roping && !rt); } /* 🪝 60.7 */
  setBtn('runBtn', lab('run', sprint.on ? 'مسرّع' : 'سرعة'));
  document.body.classList.toggle('flymode', G.flyOK()); document.body.classList.toggle('m-fly', fly); setBtn('flyBtn', lab('fly', fly ? 'هبوط' : 'طيران')); setOff('flyBtn', !fly && !player.canFly());
  if (fly) { setBtn('jumpBtn', lab('up', 'اطلع')); setBtn('rollBtn', lab('down', 'انزل')); setOff('rollBtn', false); return; }
  if (swim) { setBtn('jumpBtn', lab('swimup', 'اطلع لفوق')); setBtn('rollBtn', lab('dive', 'غوص')); setBtn('atkBtn', lab(cfg && cfg.outfit === 'diver' ? 'fist' : 'sword', 'ضرب')); setBtn('actBtn', lab('hand', 'شيل')); }
  else setBtn('jumpBtn', aim ? lab('breath', 'احبس نفسك') : edge ? lab('climb', 'تعلّق برّا') : hang ? lab('up', 'اطلع') : lab('jump', 'قفز'));
  if (!swim) setBtn('rollBtn', aim ? lab('back', 'رجوع') : hold ? lab('shove', 'دفّه') : hang ? lab('none', '—') : player.state === 'hang' ? lab('back', 'نزول') : lab(G.upg.dash ? 'dash' : 'roll', 'تدحرج'));
  // 💡 الأزرار اللي تقدر تستخدمها الحين تضوي — واللي ما لها فايدة الحين تطفى
  const P = player.pos, near = (q, r) => q && Math.hypot(q.x - P.x, q.z - P.z) < r && Math.abs(q.y - P.y) < 1.4;
  const actOK = player.driving || (cars.list.length && cars.list.some((c) => (c.cheat || c.mine) && Math.hypot(c.pos.x - player.pos.x, c.pos.z - player.pos.z) < 4)) || aim || hold || player.state === 'hug' || !!player.carry || player.inLocker || !!stealth.dragging
    || (cfg && cfg.city && !!cars.nearest(P, 3.3)) || !!nearItem()
    || (level.panels || []).some((x) => !x.done && near(x.front, 1.5)) || (level.keypads || []).some((x) => !x.open && near(x.front, 1.4)) || (level.notes || []).some((x) => x.pos.distanceTo(P) < 1.8) || !!nearUsable()
    || (stealth.on && (enemies.list.some((x) => x.ship && x.alive && x.st === 'sleep' && !x.hidden && x.pos.distanceTo(P) < 1.8) || !!(stealth.nearLocker && stealth.nearLocker(1.4))));
  const ammoOK = !stealth.on || stealth.ammo.pistol > 0 || stealth.ammo.sniper > 0;
  setOff('actBtn', !actOK || (hang && !player.driving)); setOff('aimBtn', !aim && !ammoOK); setOff('rollBtn', hang && !player.driving && !swim);
  setOff('atkBtn', aim && stealth.ammo[stealth.weapon] <= 0);
  if (cfg && cfg.battle) { setBtn('spBtn', lab('spin', 'قوية')); setBtn('actBtn', lab('spin', 'إعصار')); setOff('actBtn', G.charge.rage < 100 && !G.charge.busy()); setOff('spBtn', false); return; }
  setBtn('throwBtn', lab('can', 'ارمِ ' + (stealth.cans || 0))); setOff('throwBtn', !(stealth.cans > 0) || aim || hold || hang);
  setBtn('proneBtn', player.prone ? lab('up', 'قوم') : lab('prone', 'انبطح')); setOff('proneBtn', !player.prone && !(player.onGround && (player.state === 'ground') && !player.carry && !stealth.holding && !stealth.dragging));
  const gl = stealth.gadgetLabel(); setBtn('spBtn', gl ? lab(gl.includes('📻') ? 'radio' : 'disguise', gl.replace(/^\S+\s/, '')) : lab('spin', 'دوّامة'));
}
let kpCur = null, kpVal = '';
function openKeypad(KP) { kpCur = KP; kpVal = ''; $('#kpTitle').textContent = '🔢 ' + KP.label; $('#kpDisp').textContent = '_ _ _ _'; $('#keypad').classList.add('on'); paused = true; sfx.click(); }
function kpPress(d) {
  if (!kpCur) return;
  if (d === 'c') kpVal = ''; else if (d === 'x') { $('#keypad').classList.remove('on'); paused = false; kpCur = null; return; } else if (kpVal.length < 4) kpVal += d;
  sfx.click(); $('#kpDisp').textContent = (kpVal + '____').slice(0, 4).split('').join(' ');
  if (kpVal.length === 4) {
    if (kpVal === kpCur.code) { kpCur.open = true; kpCur.scr.material.color.setHex(0x22c55e); sfx.S('dg_power_up_11', 0.6); $('#keypad').classList.remove('on'); paused = false; const k = kpCur; kpCur = null; k.onOpen && k.onOpen(); }
    else { sfx.S('dg_zap_two_tone', 0.6); $('#kpDisp').textContent = '✖ غلط'; kpVal = ''; }
  }
}
function canGrab() {
  for (const e of enemies.list) {
    if (!e.ship || !e.alive || e.alert || e.hidden || ['sleep', 'dragged', 'held', 'dying', 'radio', 'drowsy'].includes(e.st)) continue;
    const dx = player.pos.x - e.pos.x, dz = player.pos.z - e.pos.z, d = Math.hypot(dx, dz);
    if (d < 1.6 && Math.abs(player.pos.y - e.pos.y) < 1 && (dx * Math.sin(e.yaw) + dz * Math.cos(e.yaw)) / (d || 1) < -0.25) return true;
  }
  return false;
}
function knockWall() {
  if (knockCd > 0) return; knockCd = 0.6;
  const H = player.hug, at = player.pos.clone().addScaledVector(H.n, 0.4); at.y = player.pos.y;
  sfx.knock();
  enemies.noise(at, 10); sparks.emit(player.pos.clone().add(new V(0, 1.1, 0)).addScaledVector(H.n, -0.3), { color: 0xcbd5e1, count: 6, speed: 1.5, life: 0.3, size: 0.15 });
  if (!level._knockTip) { level._knockTip = true; say('🤜 طقّيت على الحديد — أقرب حارس بيجي يشوف وش الصوت. اختبئ واستغل اللحظة!'); }
}
/* «حاسة الأرض»: النينجا المعصوب ملزوق على الحديد يحس بخطوات الحراس — نبضات تبيّن من ورا الجدران */
const senseMarks = new Map();
function wallSense(dt) {
  knockCd = Math.max(0, knockCd - dt);
  const on = player.state === 'hug' && player.hug && player.hug.still > 0.35;
  for (const e of enemies.list) {
    let mk = senseMarks.get(e);
    const d = e.pos.distanceTo(player.pos), want = on && e.alive && !e.hidden && d < 16;
    if (!mk) { if (!want) continue; mk = makeSenseMark(); scene.add(mk); senseMarks.set(e, mk); }
    mk.userData.k = Math.max(0, Math.min(1, mk.userData.k + (want ? dt * 2.5 : -dt * 3)));
    mk.visible = mk.userData.k > 0.01; if (!mk.visible) continue;
    const walking = e.st !== 'sleep' && e.st !== 'idle' || e.wait <= 0, beat = 0.55 + 0.45 * Math.max(0, Math.sin(tNow * (walking ? 9 : 3) + e.pos.x));
    mk.position.set(e.pos.x, e.pos.y + 1.0, e.pos.z); mk.material.opacity = mk.userData.k * beat * (1 - d / 18);
    mk.material.color.setHex(e.alert ? 0xff4d4d : e.st === 'sleep' ? 0x60a5fa : e.st === 'inv' ? 0xfacc15 : 0xf8fafc);
  }
  for (const [e, mk] of senseMarks) if (!enemies.list.includes(e)) { mk.removeFromParent(); senseMarks.delete(e); }
  if (on && !level._senseTip) { level._senseTip = true; say('👂 وأنت ملزوق بالحديد تحس بخطوات الحراس: أبيض = يمشي عادي، أصفر = يفتّش، أحمر = منتبه، أزرق = نايم.'); }
}
let senseTex = null;
function makeSenseMark() {
  if (!senseTex) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 30); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 3; x.beginPath(); x.arc(32, 32, 20, 0, Math.PI * 2); x.stroke(); senseTex = new THREE.CanvasTexture(c); }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: senseTex, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
  s.scale.set(1.6, 2.6, 1); s.renderOrder = 999; s.userData.k = 0; s.visible = false; return s;
}
/* 👥 السيارة اللي يسوقها صديقك: تركب جنبه بدل ما تسوقها */
function rideWith() { const c = cars.nearest(player.pos, 4); if (!c || !c.puppet || player.carry) return false; cars.ride(c, player); say('🚗 ركبت مع ' + (net.other ? net.other.name : 'صديقك') + ' — ✋ = تنزل'); return true; }
function interact() {
  if (G.calm) { calm.act(); return; }
  if (G.other.tryRift(player)) return;
  { const RU = level.animals && level.animals.rideU; if (RU && !RU.off && Math.hypot(RU.pos.x - player.pos.x, RU.pos.z - player.pos.z) < RU.r) { RU.use(); return; } } /* 🦌 جنب غزال/أيل أو راكب: الركوب/النزول أول شي */
  if (!(cfg && cfg.city) && cars.list.length) { // 🚗 سيارة كلمة السر تشتغل بكل العوالم
    if (player.driving) { cars.exit(player); sfx.tone(140, 90, 0.2, 'triangle', 0.08); return; }
    if (rideWith()) return;
    const c = cars.nearest(player.pos, 4); if (c && (c.cheat || c.mine) && !player.carry) { cars.enter(c, player); say(c.mine ? '🚙 العصا: فوق = بنزين، تحت = فرامل/رجوع، يمين/يسار = دركسون • 🅿️ = فرامل يد • 💨 = نيترو • ✋ = انزل' : '🚗 العصا: فوق = بنزين، تحت = فرامل/رجوع • ✋ = تنزل'); return; }
  }
  if (cfg && cfg.battle) { G.charge.tryRage(player); return; }
  if (cfg && cfg.city) {
    if (player.driving) { cars.exit(player); sfx.tone(140, 90, 0.2, 'triangle', 0.08); return; }
    if (rideWith()) return;
    const c = cars.nearest(player.pos, 3.3); if (c && !player.carry) { cars.enter(c, player); if (!level._driveTip) { level._driveTip = true; say('🚗 العصا: فوق = بنزين، تحت = فرامل/رجوع، يمين/يسار = دركسون • 🅿️ = فرامل يد (تفحيط) • 💨 = نيترو • 📯 = بوري • ✋ = انزل'); } return; }
  }
  for (const P of level.panels || []) if (!P.done && Math.hypot(P.front.x - player.pos.x, P.front.z - player.pos.z) < 1.5 && Math.abs(P.pos.y - player.pos.y) < 1.2) {
    if (P.seq != null) { // صمّامات بالترتيب
      level.seqNext = level.seqNext || {}; const exp = level.seqNext[P.group] || 0;
      if (P.seq !== exp) {
        for (const Q of level.panels) if (Q.group === P.group) { Q.done = false; Q.scr.material.color.setHex(Q.baseColor); Q.gl.material.color.setHex(Q.baseColor); }
        level.seqNext[P.group] = 0; sfx.S('sf_thruster_fire_', 0.8); sparks.emit(P.pos.clone().add(new V(0, 1.6, 0)), { color: 0xffffff, count: 40, speed: 5, up: 4, life: 0.8, size: 0.6, grav: -1 });
        player.damage(1, P.front.clone().add(new V(0.01, 0, 0))); enemies.noise(P.pos, 14); say('💨 غلط بالترتيب! البخار طلع والحراس سمعوا — شوف الشاشة وأعد من الأول.'); return;
      }
      level.seqNext[P.group] = exp + 1; if (P.wheel) P.wheel.rotation.z += 2;
    }
    P.done = true; P.scr.material.color.setHex(0xef4444); P.gl.material.color.setHex(0xef4444); sfx.panel(); sparks.emit(P.pos.clone().add(new V(0, 1.1, 0)), { color: 0xfde68a, count: 30, speed: 4, life: 0.5 });
    const all = level.panels.filter((x) => x.group === P.group), left = all.filter((x) => !x.done).length;
    say(left ? `⚙️ ${P.label} — باقي ${left}` : `⚙️ ${P.label} — خلصت الكل!`); if (!left && level.onPanels && level.onPanels[P.group]) level.onPanels[P.group]();
    return;
  }
  for (const KP of level.keypads || []) if (!KP.open && Math.hypot(KP.front.x - player.pos.x, KP.front.z - player.pos.z) < 1.4 && Math.abs(KP.pos.y - player.pos.y) < 1.2) { openKeypad(KP); return; }
  for (const U of level.usables || []) if (!U.off && Math.hypot(U.pos.x - player.pos.x, U.pos.z - player.pos.z) < U.r && Math.abs(U.pos.y - player.pos.y) < 1.4) { U.use(); return; }
  for (const N of level.notes || []) if (N.pos.distanceTo(player.pos) < 1.8) { N.read = true; sfx.S('cloth', 0.4, { rate: 1.6 }); say('📄 ' + N.title + ': ' + N.text); return; }
  if (player.state === 'hug' && player.hug && !stealth.dragging) { knockWall(); return; }
  if (stealth.interact()) return;
  if (player.carry) { const p = nearPed(); if (p) placeItem(p); else dropItem(false); return; }
  const it = nearItem(); if (it && player.onGround) { it.carried = true; it.follow = null; player.carry = it; sfx.pickup(); sparks.emit(it.pos, { color: it.color, count: 20, speed: 3, life: 0.5 }); if (it.onPick) it.onPick(); return; }
  if (nearNpc()) talk();
}
function placeItem(p) {
  const it = player.carry; player.carry = null; it.carried = false; it.placed = true; const s = p.sockets[p.filled++];
  const from = it.pos.clone(); let k = 0; level.anim.push((dt) => { if (k >= 1) return; k = Math.min(1, k + dt / 0.5); it.pos.lerpVectors(from, s, 1 - Math.pow(1 - k, 3)); });
  sfx.place(); sparks.emit(s, { color: it.color, count: 40, speed: 5, life: 0.8, size: 0.35 });
  if (p.filled >= p.need) { let w = 0; level.anim.push((dt) => { if (w < 0) return; w += dt; if (w > 0.55) { w = -1; p.onFill && p.onFill(); } }); } else say(`باقي ${p.need - p.filled} — كمّل! ✨`);
}
function dropItem(forced) {
  const it = player.carry; if (!it) return; player.carry = null; it.carried = false;
  if (!forced && player.onGround) it.home.copy(player.pos).add(new V(0, 0.6, 0)); else { it.home.copy(it.origin); sparks.emit(it.origin, { color: it.color, count: 20, speed: 3 }); }
  it.pos.copy(it.home);
}
const NPC_LINES = () => SAVE.done.w6 ? ['هزمت عملاق الحمم؟! أنت أسطورة 🏆', 'جمّع كل الستين شظية عشان تفتح كل الترقيات 💎', 'سيف البرق ⚡ يحتاج ٤٠ شظية — قربت؟'] : SAVE.done.w3 ? ['البوابات الجديدة وراك فوق المنصة الثانية 👆', 'بالماء: تدحرج = تغطس، قفز = تطلع. وراقب الهوا 🫧', 'بالقلعة: الحارس ما يشوفك إذا كنت بالعشب وماشي بهدوء 🤫'] : SAVE.done.w3 ? ['ثلاث عوالم! ما بقى أحد يوقفك 🏆', 'العوالم الجاية بتكون أكبر… جهّز نفسك 😏', 'ارجع لأي عالم وجمّع الشظايا اللي فاتتك 💎'] : SAVE.done.w2 ? ['حصن الرمال فيه أعمدة تتأرجح عليها — اضغط قفز وأنت متأرجح عشان تنطلق 🤸', 'الرماة: اضرب كرتهم وهي قريبة منك ترجع عليهم ⚔️', 'الزر الذهبي يفتح البوابة ٧ ثواني بس!'] : SAVE.done.w2 ? ['ما توقعت تخلّص العالمين بهالسرعة! 🏆', 'العوالم الجاية بتكون أكبر… جهّز نفسك 😏', 'ارجع لأي عالم وجمّع الشظايا اللي فاتتك 💎'] :
  SAVE.done.w1 ? ['الجزر السماوية أصعب: صخور تتحرك وبلاط يتكسّر 🌌', 'تذكّر: وأنت على الجدار، اضغط قفز تنط للجدار اللي قدامك.', 'الكبار يضربون الأرض — ابعد ثم اضرب ⚔️'] :
  ['أنا البطل الهادئ 🧘 — بكون معك بصوتي في كل عالم.', 'الجدار المضيء بالرونات = تقدر تركض عليه أو تطلع عليه.', 'أي حافة تقدر تتمسك فيها — اقفز وأنت لاصق فيها.', 'لما تشيل شي، ما تقدر تضرب. نزّله أول (✋).', 'وأنت في الهوا اضغط ضرب = ضربة قوية للأرض ⬇️'];
function talk() { const L = NPC_LINES(); say('🧘 ' + L[npc.line % L.length]); npc.line++; }

/* ---------------- respawn ---------------- */
function respawn(why) {
  if (G.calm) { calm.fall(); return; }
  if (fading) return; fading = true;
  if (why === 'fall') { SAVE.falls++; worldFalls++; }
  if (player.carry) dropItem(true);
  const f = $('#fade'); f.classList.add('on'); if (why === 'death' && sfx.sting) sfx.sting('loss', 0.45); /* 🎻 جملة حزينة قصيرة */
  setTimeout(() => {
    if (why === 'death' && level && level.restartOnDeath) { const msg = level.deathMsg; loadWorld(cfg.id, null); setTimeout(() => say(msg), 1600); setTimeout(() => { f.classList.remove('on'); fading = false; }, 120); return; } // «الحياة أو الموت»: تبدأ من جديد
    player.spawn(checkpoint.pos.clone().add(new V(0, 0.05, 0)), checkpoint.yaw); player.inv = 1; breath = maxBreath();
    for (const e of enemies.list) if (e.boss && e.alive && e.hp < e.maxHp) { e.hp = e.maxHp; e.pos.set(e.def.x, e.def.y, e.def.z); e.st = 'idle'; setTimeout(() => say('🌋 العملاق رجع لقوته كاملة! هالمرة لا تطيح 😤'), 600); }
    if (why === 'death') { player.hp = player.maxHp; say('💀 طحت! رجعت لآخر نقطة' + (starDefs(cfg.id)[2][0] === 'nohit' && !starsOf(SAVE, cfg.id)[2] ? ' — نجمة «بدون ما تنضرب» تحتاج محاولة ثانية 💪' : '.')); }
    else if (why === 'fall' && worldFalls % 4 === 3) say('السقوط جزء من التدريب 🥷 — خذ نفس وجرّب مرة ثانية.');
    cam.yaw = checkpoint.yaw; scarf.init = false; hudUpdate();
    setTimeout(() => { f.classList.remove('on'); fading = false; }, 120);
  }, why === 'death' ? 700 : 380);
}

/* ---------------- input ---------------- */
const TOUCH = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
const keys = {}, prev = {};
const vin = { jump: 0, atk: 0, roll: 0, act: 0, sp: 0, aim: 0, fly: 0, run: 0 }, held = { jump: false, roll: false };
const virt = { mx: 0, my: 0 }; // joystick
const cam = { yaw: 0, pitch: 0.32, dist: 6.4, want: 6.4, target: new V(), lastManual: -9, dx: 0, dy: 0 };
const stealth = new Stealth({ onCaptainDown: (e, how) => captainDown(e, how), setDisguise: (on) => setDisguise(hero, on), pauseFor: (v) => { if (v) { if (!paused) { paused = true; radioPaused = true; } } else if (radioPaused) { paused = false; radioPaused = false; } }, camera, cam, scene, sfx, sparks, say: (t) => say(t), mods: () => G.mods, wxNoise: () => (weather.custom && weather.wx !== 'auto' ? weather.noiseMul : 0.75) * (level && level.noiseK != null ? level.noiseK : 1), shake: (a) => G.shake(a), onSpotted: (e) => G.onSpotted(e), addCoins: (n, at) => addCoins(n, at), level: () => level, upg: () => G.upg, get player() { return player; }, get enemies() { return enemies; }, get hero() { return hero; } });
let stormT = 4, flash = 0;
addEventListener('keydown', (e) => {
  /* TV remote / keyboard menu navigation: arrows move, OK/Enter selects, Back returns */
  const kc = e.keyCode, isBack = e.code === 'Backspace' || kc === 10009 || kc === 461 || e.key === 'GoBack' || e.key === 'BrowserBack';
  const m = activeMenu();
  if (m) {
    const k = e.code || e.key;
    if (k === 'ArrowUp') { menuDir(0, -1); e.preventDefault(); return; } if (k === 'ArrowDown') { menuDir(0, 1); e.preventDefault(); return; }
    if (k === 'ArrowLeft') { menuDir(-1, 0); e.preventDefault(); return; } if (k === 'ArrowRight') { menuDir(1, 0); e.preventDefault(); return; }
    if (k === 'Enter' || k === 'NumpadEnter' || kc === 13) { menuSelect(); e.preventDefault(); return; }
    if (isBack) { menuBack(); e.preventDefault(); return; }
  } else if (isBack && started) { togglePause(true); e.preventDefault(); return; }
  if (stealth.aiming) { if (['Equal', 'NumpadAdd', 'BracketRight', 'PageUp'].includes(e.code)) { stealth.zoomStep(1); e.preventDefault(); return; } if (['Minus', 'NumpadSubtract', 'BracketLeft', 'PageDown'].includes(e.code)) { stealth.zoomStep(-1); e.preventDefault(); return; } }
  keys[e.code] = true; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); if (e.code === 'Escape' || e.code === 'KeyP') togglePause(); if (e.code === 'Enter' && !started) $('#startBtn').click(); });
addEventListener('keyup', (e) => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
let mouse = null;
canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'mouse' && e.button === 2) { vin.aim++; return; }
  if (e.pointerType === 'mouse') { mouse = { x: e.clientX, y: e.clientY, t: performance.now(), moved: 0 }; canvas.setPointerCapture(e.pointerId); return; }
  touchDown(e);
});
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse') { if (!mouse) return; const dx = e.clientX - mouse.x, dy = e.clientY - mouse.y; mouse.moved += Math.abs(dx) + Math.abs(dy); mouse.x = e.clientX; mouse.y = e.clientY; cam.dx += dx; cam.dy += dy; return; }
  touchMove(e);
});
canvas.addEventListener('pointerup', (e) => { if (e.pointerType === 'mouse') { if (mouse && mouse.moved < 8 && performance.now() - mouse.t < 300 && e.button === 0) vin.atk++; mouse = null; return; } touchUp(e); });
canvas.addEventListener('pointercancel', touchUp);
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
try { $('#zIn').innerHTML = icon('zin'); $('#zOut').innerHTML = icon('zout'); $('#zBreath').innerHTML = icon('breath') + '<small>مطوّل</small>'; } catch (e) {}
/* ---------- 📲 تثبيت كتطبيق (ملء الشاشة، بالعرض، أيقونة) ---------- */
const IN_FRAME = window.parent !== window, IS_APP = matchMedia('(display-mode: fullscreen)').matches || matchMedia('(display-mode: standalone)').matches || navigator.standalone;
try { if ('serviceWorker' in navigator && !IN_FRAME) navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) {}
let installEvt = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; $('#installBtn').hidden = false; if (new URLSearchParams(location.search).get('install')) showInstall(); });
addEventListener('appinstalled', () => { $('#installBtn').hidden = true; say('📲 تم التثبيت! افتح «النينجا المعصوب» من الشاشة الرئيسية — بيفتح ملء الشاشة 🎮'); });
if (!IS_APP && !STREAM && /Android|iPhone|iPad/i.test(navigator.userAgent)) $('#installBtn').hidden = false;
function showInstall() {
  if (IN_FRAME) { try { window.top.location.href = new URL('./?install=1', location.href).href; } catch (e) { location.href = './?install=1'; } return; } // التثبيت لازم يكون من صفحة اللعبة نفسها
  if (installEvt) { $('#installSteps').innerHTML = '<div style="text-align:center">🥷 أيقونة على الشاشة الرئيسية • ملء الشاشة • بالعرض • التحديثات تنزل تلقائياً</div>'; $('#installGo').textContent = '📲 ثبّت الآن'; $('#installSheet').classList.add('on'); return; }
  const ios = /iPhone|iPad/i.test(navigator.userAgent);
  $('#installSteps').innerHTML = ios ? '<ol><li>اضغط زر المشاركة ⬆️ تحت في سفاري</li><li>اختر «إضافة إلى الشاشة الرئيسية»</li><li>افتح «النينجا المعصوب» من الأيقونة 🥷</li></ol>'
    : '<ol><li>اضغط ⋮ (الثلاث نقاط) فوق في كروم</li><li>اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية»</li><li>افتح «النينجا المعصوب» من الأيقونة 🥷 — تفتح ملء الشاشة وبالعرض</li></ol><div>💡 التحديثات توصلك تلقائياً، ما تحتاج تنزّل شي من جديد.</div>';
  $('#installSheet').classList.add('on');
}
$('#installBtn').onclick = (e) => { e.stopPropagation(); showInstall(); };
$('#installGo').onclick = () => { $('#installSheet').classList.remove('on'); if (installEvt) { installEvt.prompt(); installEvt.userChoice.finally(() => { installEvt = null; }); } $('#installGo').textContent = 'تمام 👍'; };
if (IS_APP) document.body.classList.add('isApp');
document.querySelectorAll('#keypad [data-d]').forEach((b) => (b.onclick = () => kpPress(b.dataset.d)));
document.querySelectorAll('#radio .rcmd').forEach((b) => (b.onclick = () => stealth.command(b.dataset.cmd))); $('#rClose').onclick = () => stealth.closeRadio();
// قرص بإصبعين على الشاشة وقت التصويب = تكبير/تصغير
{ let pd = 0; const dist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  addEventListener('touchstart', (e) => { if (stealth.aiming && e.touches.length === 2) pd = dist(e.touches); }, { passive: true });
  addEventListener('touchmove', (e) => { if (!stealth.aiming || e.touches.length !== 2 || !pd) return; const d = dist(e.touches); if (d / pd > 1.35) { stealth.zoomStep(1); pd = d; } else if (pd / d > 1.35) { stealth.zoomStep(-1); pd = d; } }, { passive: true });
  addEventListener('touchend', (e) => { if (e.touches.length < 2) pd = 0; }, { passive: true }); }
addEventListener('wheel', (e) => { if (!stealth.aiming) return; e.preventDefault(); stealth.zoomStep(e.deltaY < 0 ? 1 : -1); }, { passive: false });
{ const zi = $('#zIn'), zo = $('#zOut'), zb = $('#zBreath');
  const tap = (el, fn) => el && el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); fn(); });
  tap(zi, () => stealth.zoomStep(1)); tap(zo, () => stealth.zoomStep(-1));
  if (zb) { const on = (v) => (e) => { e.preventDefault(); e.stopPropagation(); stealth.touchBreath = v; zb.classList.toggle('held', v); }; zb.addEventListener('pointerdown', on(true)); ['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => zb.addEventListener(t, on(false))); } }
let look = null; // 🕹️ العصا نفسها بـ controls.js (عائمة/ثابتة/تلحق، حجم، حساسية…)
function touchDown(e) {
  if (!started || editing()) return;
  if (!joyDown(e) && !look) look = { id: e.pointerId, x: e.clientX, y: e.clientY };
}
function touchMove(e) {
  if (joyMove(e, virt)) return;
  if (look && e.pointerId === look.id) { cam.dx += (e.clientX - look.x) * 1.4; cam.dy += (e.clientY - look.y) * 1.4; look.x = e.clientX; look.y = e.clientY; }
}
function touchUp(e) { joyUp(e, virt); if (look && e.pointerId === look.id) look = null; }
document.querySelectorAll('[data-btn]').forEach((b) => {
  const k = b.dataset.btn;
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); try { b.setPointerCapture(e.pointerId); } catch (_) {} vin[k]++; held[k] = true; b.classList.add('down'); });
  const up = () => { held[k] = false; b.classList.remove('down'); };
  b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up);
});
const edge = (name, down) => { const p = prev[name]; prev[name] = down; return down && !p; };
function readInput() {
  let ix = 0, iy = 0;
  if (keys.KeyW || keys.ArrowUp) iy += 1; if (keys.KeyS || keys.ArrowDown) iy -= 1; if (keys.KeyD || keys.ArrowRight) ix += 1; if (keys.KeyA || keys.ArrowLeft) ix -= 1;
  const l = Math.hypot(ix, iy); if (l > 1) { ix /= l; iy /= l; }
  ix += virt.mx; iy += virt.my;
  let gj = false, ga = false, gr = false, gx = false, gs = false, gaim = false, gfly = false, grope = false, grun = false, gprone = false, aimOut = false;
  const gp = navigator.getGamepads && !(VR.phone && VR.phone.top()) ? [...navigator.getGamepads()].find((g) => g) : null; /* 🥽 لوحة مفتوحة بالنظارة: اليد لها */
  if (remote.on) { ix += remote.mx; iy += remote.my; }
  if (gp) {
    const R = padRead(gp), cf = ikDt * 60; /* لف الكاميرا بالوقت الحقيقي: نفس السرعة على شاشة ٦٠ و١٢٠ */
    const pho = document.body.classList.contains('photoMode'); /* 📷 التصوير: البطل واقف، والأزرار لصفحة التصوير */
    if (!pho) { ix += R.lx; iy -= R.ly; } if (!VR.phone) { cam.dx += R.rx * 14 * cf; cam.dy += R.ry * 10 * cf; }
    const B = (i) => gp.buttons[i] && gp.buttons[i].pressed, st = player.state, C = document.body.classList; gj = B(0); ga = B(2) || B(5); gr = B(1); gx = B(3); gs = B(7); gaim = B(6);
    if (player.driving) { iy += R.rt - R.lt; gs = gaim = false; gr = gr || B(4); } /* 🚗 الزناد = بنزين وفرامل بالتدريج */
    else if (st === 'fly' || st === 'swim') { gj = gj || gs; gr = gr || gaim; gs = gaim = false; }
    else { if (stealth.aiming) { ga = ga || gs; gs = false; } if (B(4)) { if (C.contains('ropemode')) grope = true; else gr = true; } }
    if (pho) { gj = ga = gr = gx = gs = gaim = false; if (level.photo && R.rt !== R.lt) level.photo.setZoom((cam.zoom || 1) * Math.pow(0.35, (R.rt - R.lt) * ikDt)); }
    else if (edge('gpho', B(15)) && !VR.phone && !VR.on && !player.driving && level.photo) { window.Pad && window.Pad.quiet && window.Pad.quiet(); document.getElementById('phBtn').click(); }
    /* LT: ضغطة سريعة = تصويب يثبت، ومطوّل = يصوّب وأنت ضاغط ويطلع لما تترك */
    if (gaim) aimHold += ikDt; else { if (aimHold > 0.35 && stealth.aiming) aimOut = true; aimHold = 0; }
    if (edge('gstart', B(9))) togglePause();
    if (!stealth.aiming && !pho) { gfly = !level.padUp && B(12); gprone = B(13); } grun = B(10) && !pho;
    if (stealth.aiming) { if (edge('gzi', B(12))) stealth.zoomStep(1); if (edge('gzo', B(13))) stealth.zoomStep(-1); }
    if (G.calm) { const q = pho ? { gj: false, gr: false, gx: false, gfly: false, grun: false } : calm.pad(B, R, edge, st === 'fly' || st === 'swim' || st === 'glide'); gj = q.gj; gr = q.gr; gx = q.gx; gfly = q.gfly; grun = q.grun; ga = gs = gaim = grope = gprone = aimOut = false; } /* 🌿 جدول أزرار التأمّل */
  }
  if (__virt) { ix += __virt.mx || 0; iy += __virt.my || 0; }
  const m = Math.min(1, Math.hypot(ix, iy)); if (m > 0 && Math.hypot(ix, iy) > 1) { const k = 1 / Math.hypot(ix, iy); ix *= k; iy *= k; }
  const f = new V(Math.sin(cam.yaw), 0, Math.cos(cam.yaw)), r = new V(-Math.cos(cam.yaw), 0, Math.sin(cam.yaw));
  const mv = f.multiplyScalar(iy).add(r.multiplyScalar(ix));
  const inp = {
    mx: mv.x, mz: mv.z, ix, iy,
    jumpP: edge('jump', !!keys.Space) || edge('gj', gj) || vin.jump > 0,
    atkP: edge('atk', !!(keys.KeyJ || keys.KeyX)) || edge('ga', ga) || vin.atk > 0,
    rollP: edge('roll', !!(keys.KeyK || keys.ShiftLeft || keys.ShiftRight || keys.KeyC)) || edge('gr', gr) || vin.roll > 0,
    actP: edge('act', !!(keys.KeyE || keys.KeyF)) || edge('gx', gx) || vin.act > 0,
    spP: edge('sp', !!(keys.KeyL || keys.KeyQ)) || edge('gs', gs) || vin.sp > 0,
    aimP: edge('aim', !!keys.KeyR) || edge('gaim', gaim) || vin.aim > 0 || aimOut,
    throwP: edge('throw', !!keys.KeyG) || edge('gthrow', !!(gp && !document.body.classList.contains('photoMode') && gp.buttons[11] && gp.buttons[11].pressed)) || vin.throw > 0,
    flyP: edge('fly', !!keys.KeyV) || edge('gfly', !!gfly) || vin.fly > 0,
    ropeP: edge('rope', !!keys.KeyH) || edge('grope', grope) || vin.rope > 0,
    runP: edge('run', !!keys.KeyB) || edge('grun', !!grun) || vin.run > 0,
    proneP: edge('prone', !!keys.KeyZ) || edge('gprone', !!gprone) || vin.prone > 0,
    jumpH: !!keys.Space || held.jump || gj || remote.jumpH || !!(__virt && __virt.jumpH),
    rollH: !!(keys.KeyK || keys.ShiftLeft || keys.ShiftRight || keys.KeyC) || held.roll || gr || remote.rollH || !!(__virt && __virt.rollH),
  };
  vin.jump = vin.atk = vin.roll = vin.act = vin.sp = vin.aim = vin.prone = vin.throw = vin.fly = vin.rope = vin.run = 0;
  if (G.calm) { calm.keys(keys, edge); calm.input(inp); }
  /* 🎬 مشهد سينمائي بالعالم (مثل الطيحة بالنفق): الأزرار ما تحرّك البطل لين يخلص */
  if (level && level.cine) { const any = inp.jumpP || inp.atkP || inp.rollP || inp.actP || inp.spP; Object.assign(inp, { mx: 0, mz: 0, ix: 0, iy: 0, jumpP: false, atkP: false, rollP: false, actP: false, spP: false, aimP: false, throwP: false, proneP: false, flyP: false, ropeP: false, jumpH: false, rollH: false }); const ci = level.cineIn && level.cineIn(any); if (ci) Object.assign(inp, ci); } /* level.cineIn: مشي البطل بالمشهد، وأي زر = تخطّي */
  if (G.demo) { /* 🎓 درس التدريب «شوف»: اللعبة تحرّك البطل بنفسها (مثل فيديو) وأزرار اللاعب ما تأثر */
    const d = G.demo() || {}, a = d.ix || 0, b = d.iy || 0, fw = new V(Math.sin(cam.yaw), 0, Math.cos(cam.yaw)), rt = new V(-Math.cos(cam.yaw), 0, Math.sin(cam.yaw)), m2 = fw.multiplyScalar(b).add(rt.multiplyScalar(a));
    Object.assign(inp, { mx: m2.x, mz: m2.z, ix: a, iy: b, jumpP: !!d.jumpP, jumpH: !!d.jumpH, atkP: !!d.atkP, actP: !!d.actP, rollP: !!d.rollP, rollH: false, spP: false, aimP: false, throwP: false, proneP: !!d.proneP });
  }
  return inp;
}
let __virt = null, gpAwake = false, aimHold = 0;
initPad({ calm: () => (calm && calm.on ? calm : null), get stealth() { return stealth; }, get player() { return player; }, menu: activeMenu, back: () => menuBack(), worldId: () => worldId, save: () => { try { persist(); } catch (e) {} }, changed: () => { promptKind = ''; },
  vr: () => VR.on || !!VR.phone, busy: () => !!window.__loungeOn || !!window.__cover || editing(), moved: (e) => { const m = activeMenu(), i = m ? menuButtons(m).indexOf(e) : -1; if (i >= 0) navIdx = i; ui.move(Math.max(0, i)); } });

/* ---------------- camera ---------------- */
const ray = new THREE.Raycaster(); let tNow = 0;
/* المطر ما ينزل داخل السرداب أو الغرف: نفحص فوق الكاميرا لين ٤٠م (كل ربع ثانية) */
let roofT = 0, roofV = false; const roofRay = new THREE.Raycaster();
function underRoof() {
  if (tNow - roofT < 0.25) return roofV; roofT = tNow;
  roofRay.set(camera.position, new V(0, 1, 0)); roofRay.far = 40; const a = roofRay.intersectObjects(level.camMeshes, false).length > 0;
  roofRay.set(player.pos.clone().add(new V(0, 1.6, 0)), new V(0, 1, 0)); const b = roofRay.intersectObjects(level.camMeshes, false).length > 0;
  return (roofV = a || b);
}
function updateCamera(dt) {
  if (G.storyCam && G.storyCam(dt, camera, cam)) return; /* 📖 كاميرا «احكي قصتك» */
  if (G.calm && calm.camera(dt)) return; /* 🌿 منسدح يطالع السما، أو الكاميرا تتمشّى لحالها */
  if (level && level.camFn && level.camFn(dt, camera, cam)) return; /* 🎬 كاميرا المشهد */
  if (stealth.camera(dt, cam)) { if (shakeAmt > 0) { camera.position.x += (Math.random() - 0.5) * shakeAmt * 0.3; shakeAmt = Math.max(0, shakeAmt - dt * 1.6); } return; }
  const p = player.pos, rk = player.restK || 0, tgt = new V(p.x, p.y + (1.5 - 0.5 * rk) * ((skin && skin.active ? skin.es : hero && hero.bs) || 1), p.z); if (rk > 0.01) { tgt.x += Math.cos(cam.yaw) * 0.75 * rk; tgt.z -= Math.sin(cam.yaw) * 0.75 * rk; } /* 🧘 جالس: البطل على جنب والمنظر ياخذ الصورة */
  if (player.state === 'hug' && player.hug) {
    // كاميرا الالتصاق: قدّام البطل تشوف الجدار ووجهه — ولما يطل، تنتقل فوق كتفه وتشوف ورا الزاوية
    const H = player.hug, n = H.n, pk = H.peek, e = H.edge || 0;
    const hugYaw = Math.atan2(-n.x, -n.z) + (e ? 0 : 0.35), look = e ? new V(H.t.x * e, 0, H.t.z * e) : null;
    const peekYaw = look ? Math.atan2(look.x, look.z) : hugYaw;
    let want = hugYaw + angDiff(hugYaw, peekYaw) * pk;
    if (tNow - cam.lastManual > 0.8) cam.yaw += angDiff(cam.yaw, want) * Math.min(1, dt * 5);
    tgt.addScaledVector(n, 0.35 + 0.5 * pk); if (look) tgt.addScaledVector(look, 0.55 * pk); tgt.y -= 0.15 * pk;
    cam.hugK = Math.min(1, (cam.hugK || 0) + dt * 3);
  } else cam.hugK = Math.max(0, (cam.hugK || 0) - dt * 3);
  // keep the camera off the wall while wall-running / climbing
  const wallOff = (player.state === 'wallrun' || player.state === 'wallup' || player.state === 'hang') && (player.wall || player.hang);
  cam.off = cam.off || new V();
  const wantOff = wallOff ? (player.state === 'wallrun' ? player.wall.n.clone().multiplyScalar(1.6) : (player.state === 'hang' ? player.hang.n : player.wall.n).clone().multiplyScalar(0.9)) : new V();
  cam.off.lerp(wantOff, 1 - Math.exp(-dt * 5)); tgt.add(cam.off);
  cam.target.x += (tgt.x - cam.target.x) * (1 - Math.exp(-dt * 12)); cam.target.z += (tgt.z - cam.target.z) * (1 - Math.exp(-dt * 12));
  cam.target.y += (tgt.y - cam.target.y) * (1 - Math.exp(-dt * (player.onGround || player.state === 'hang' ? 8 : 3.5)));
  if (Math.abs(tgt.y - cam.target.y) > 4) cam.target.y = tgt.y - Math.sign(tgt.y - cam.target.y) * 4;
  if (cam.dx || cam.dy) { cam.yaw -= cam.dx * 0.0055; cam.pitch = Math.max(-0.35, Math.min(1.15, cam.pitch + cam.dy * 0.004)); cam.lastManual = tNow; cam.dx = cam.dy = 0; }
  const hs = Math.hypot(player.vel.x, player.vel.z);
  if ((player.state === 'hang' || player.state === 'wallup' || player.state === 'climb') && tNow - cam.lastManual > 0.6) cam.yaw += angDiff(cam.yaw, player.yaw) * Math.min(1, dt * 2.5);
  else if (tNow - cam.lastManual > (player.driving ? 0.7 : 1.3) && hs > 1.5) {
    const d = angDiff(cam.yaw, player.yaw), k = player.state === 'wallrun' ? 3 : player.driving ? 3.5 : 1.4;
    if (Math.abs(d) < 2.3) cam.yaw += d * Math.min(1, dt * k * Math.min(1, hs / 5));
  }
  // indoors: drop to shoulder height under low ceilings so the view is not just the floor
  ray.set(cam.target, new V(0, 1, 0)); ray.far = 3.2; const roof = ray.intersectObjects(level.camMeshes, false).length > 0;
  const restP = roof ? 0.1 : rk > 0.5 ? 0.13 : G.calm ? 0.22 : 0.32; cam.roof = roof;
  if (tNow - cam.lastManual > 2 || roof) cam.pitch += (restP - cam.pitch) * Math.min(1, dt * (roof ? 2.5 : 0.8));
  cam.want = player.driving ? (innerWidth < innerHeight ? 11 : 9.5) : innerWidth < innerHeight ? 7.6 : 6.4; if (!player.driving) cam.want *= VIS.cam; if (rk > 0.01) cam.want *= 1 - 0.28 * rk; if (cam.zoom) cam.want *= cam.zoom; if (player.state === 'fly') cam.want *= 1.25 + 0.35 * (player.flyBoost || 0); if (cam.hugK) cam.want += (((player.hug && player.hug.peek > 0.3) ? 2.6 : 4.2) - cam.want) * cam.hugK;
  const dir = new V(-Math.sin(cam.yaw) * Math.cos(cam.pitch), Math.sin(cam.pitch), -Math.cos(cam.yaw) * Math.cos(cam.pitch));
  // 📷 ٣ أشعة (وسط + يمين + يسار) عشان الكاميرا ما تدخل في زوايا الجدران والصناديق
  let want = cam.want; const side = new V(Math.cos(cam.yaw), 0, -Math.sin(cam.yaw)).multiplyScalar(0.32);
  for (const o of [0, 1, -1]) { const from = o ? cam.target.clone().addScaledVector(side, o) : cam.target; ray.set(from, dir); ray.far = cam.want + 0.4; const hits = ray.intersectObjects(level.camMeshes, false); if (hits.length) want = Math.min(want, Math.max(1.3, hits[0].distance - (o ? 0.5 : 0.35))); }
  cam.dist += (want - cam.dist) * (1 - Math.exp(-dt * (want < cam.dist ? 25 : 4)));
  if (!(cam.dist >= 0.5 && cam.dist <= 30)) cam.dist = want; // 🛡️ أمان: الكاميرا ما تطير بعيد
  camera.position.copy(cam.target).addScaledVector(dir, cam.dist);
  if (level.terrain) { const th = level.terrain.h(camera.position.x, camera.position.z) + 0.6; if (camera.position.y < th) camera.position.y = th; }
  if (shakeAmt > 0) { camera.position.x += (Math.random() - 0.5) * shakeAmt; camera.position.y += (Math.random() - 0.5) * shakeAmt; shakeAmt = Math.max(0, shakeAmt - dt * 1.6); }
  camera.lookAt(cam.target);
}

/* ---------------- per-frame world logic ---------------- */
let promptKind = '';
/* ---------- 🌊 تمايل السفينة + الموجات الكبيرة ---------- */
let swellT = 0, waveNext = 40, waveWarn = 0, waveHit = 0;
function shipDeckOutdoor(p) { return p.y > -0.6 && p.y < 1.6 && !(p.z > 117 && p.z < 157 && Math.abs(p.x) < 9); }
function captainDown(e, how) {
  if (level.captainDown) return; level.captainDown = true; level.complete = true; if (level.exitPortal) level.exitPortal.setActive(true);
  addCoins(100, player.pos); sfx.stopMusic(); sfx.music(cfg.music); sfx.win && sfx.win(); G.shake(0.4);
  say(how === 'sea' ? '⚓🌊 رميت القائد «عاصفة» في البحر!! السفينة صارت لك — المروحية تنتظرك على المهبط 🚁' : '⚓😴 القائد «عاصفة» نام! السفينة صارت لك — المروحية تنتظرك على المهبط 🚁');
}
function captainLogic() {
  if (!cfg || !cfg.captain || !level.relicTaken || level.capSpawned) return;
  if (player.pos.z > (cfg.captain.trigZ || 200) && player.pos.y > -0.6 && player.pos.y < 2) {
    level.capSpawned = true; const c = cfg.captain;
    const e = enemies.spawn({ x: c.x, y: c.y, z: c.z, type: 'guard', alert: true, zone: c.zone, captain: true }); e.yaw = Math.PI;
    sfx.musicFile('mus_battle', 0.55); sfx.speak('توقّعتك تجي… محد يطلع من سفينتي.', { pitch: 0.55, rate: 0.9 });
    say('⚓ «عاصفة»: «توقّعتك تجي… محد يطلع من سفينتي.» — صوّب على راسه (٣ رؤوس تنيّمه)، ولما يعبّي سلاحه أو تضرب الموجة: امسكه من الخلف وارمه في البحر!');
    sfx.tone(110, 80, 1.2, 'sawtooth', 0.12); G.shake(0.3);
  }
}
function waveLogic(dt) {
  if (!cfg || !cfg.ship || !started) { level && (level.waveHit = 0); return; }
  swellT += dt;
  if (waveWarn > 0) { waveWarn -= dt; if (waveWarn <= 0) { waveHit = 1.8; G.shake(0.5); level.onWave && level.onWave(); sfx.voice(Math.random() < 0.5 ? 'hold' : 'get_down', player.pos, 0.6); sfx.S('soft_h', 1, { rate: 0.5 }); sfx.S('metal_h', 0.6, { rate: 0.5, delay: 0.1 }); sfx.noise(1.6, 180, 0.5, 0.35, 'lowpass'); sfx.noise(1.2, 900, 0.4, 0.12, 'bandpass', 0.2);
      for (let i = 0; i < 4; i++) sparks.emit(new V(Math.sign(Math.random() - 0.5) * 15.5, 1.5, player.pos.z + (Math.random() - 0.5) * 20), { color: 0xe0f2fe, count: 30, speed: 7, up: 7, life: 1, size: 0.4, grav: 8 }); } }
  else if (waveHit > 0) waveHit -= dt;
  else if ((waveNext -= dt) <= 0) { waveNext = level.waveGap ? level.waveGap() : 45 + Math.random() * 30; waveWarn = 2.4; level.waves = (level.waves || 0) + 1; say(level.waves <= 2 ? '🌊 موجة كبيرة جاية! تمسّك… أو استغلها: الحراس على السطح بيتمسكون وما بيشوفون شي' : '🌊 موجة!'); sfx.tone(90, 60, 2.2, 'sine', 0.12); }
  level.waveHit = waveHit;
  // تدفّك الموجة وأنت على السطح المكشوف
  if (waveHit > 0 && player.onGround && shipDeckOutdoor(player.pos) && !player.inLocker && player.state !== 'hug') {
    const side = Math.sin(swellT * 0.9) >= 0 ? 1 : -1, f = 5.5 * Math.min(1, waveHit / 0.5);
    player.vel.x += side * f * dt * 3; player.vel.z += Math.sin(swellT * 0.6) * f * dt;
  }
}
function applySwell(dt) {
  if (!cfg || !cfg.ship) return;
  const big = waveHit > 0 ? Math.min(1, waveHit / 0.5) : 0, warm = waveWarn > 0 ? 0.3 : 0;
  const roll = (0.022 + 0.07 * big + 0.02 * warm) * Math.sin(swellT * 0.9) + 0.012 * Math.sin(swellT * 0.37);
  const pitch = (0.012 + 0.03 * big) * Math.sin(swellT * 0.53 + 1);
  const k = stealth.aiming ? 0.35 : player.inLocker ? 0.5 : 1;
  camera.rotateZ(roll * k); camera.rotateX(pitch * k * 0.6);
}
let regenT = 0;
function charLabel() { const b = $('#pChar'), c = charOf(SAVE.char); if (b) b.textContent = '🧑‍🤝‍🧑 الشخصية: ' + c.em + ' ' + c.name + ' ▾'; const t = $('#titleChar .tl'); if (t) t.textContent = c.name; titleStats(); }
/* 🌌 الواجهة الأمامية: أيقوناتنا + تقدّمك (شظايا، عوالم، عملات) + «كمّل» لو بديت */
function titleStats() {
  const el = $('#tStats'); if (!el) return; const n = SAVE.shards.length, w = Object.keys(SAVE.done).filter((k) => SAVE.done[k] && /^w\d/.test(k)).length, c = SAVE.coins || 0;
  el.innerHTML = n || w || c ? '<span class="g">' + icon('gem') + n + ' شظية</span><span class="w">' + icon('globe') + w + ' عوالم</span><span class="c">' + icon('coin') + c + '</span>' : '';
  el.querySelectorAll('svg').forEach((s) => { const sp = document.createElement('span'); sp.className = 'ti'; s.replaceWith(sp); sp.appendChild(s); });
  const l = $('#startBtn .tl'); if (l) l.textContent = n || w ? 'كمّل المغامرة' : 'ابدأ المغامرة';
}
let customSkin = false, heroTok = 0;
async function wearHero(c) { // 🦸 نلبس البطل ثلاثي الأبعاد الجاهز، أو نرجع للنينجا المرسوم
  const tok = ++heroTok; if (customSkin) return;
  if (!c.real) { if (skin.active) skin.clear(); return; }
  try { const g = await loadRealHero(c.real); if (tok !== heroTok || customSkin) return;
    if (c.real.band) { const M = new THREE.MeshStandardMaterial({ color: c.real.band, roughness: 0.6, side: THREE.DoubleSide }), band = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.013, 6, 24), M); band.rotation.x = Math.PI / 2; band.scale.set(1, 1.15, 1);
      for (const k of [-1, 1]) { const t = new THREE.Mesh(new THREE.PlaneGeometry(0.035, 0.24), M); t.rotation.set(-0.45, 0, k * 0.22); attachWorld(g.scene, 'Head', t, new THREE.Vector3(k * 0.022, 0.03, -0.1)); } // ذيول العصابة ورا الراس
      attachWorld(g.scene, 'Head', band, new THREE.Vector3(0, 0.135, 0.012)); }
    skin.set(g.scene, g.anims, { cached: true, ownWeapon: false, clips: c.real.clips, attacks: c.real.attacks, h: c.real.h });
    dressModel(g.scene); wearWorldOutfit(false); /* 👕 لبس العالم على البطل ثلاثي الأبعاد (بعد ما ينضبط مقاسه) */
    warmNow(); /* ⚡ نجهّز شيدرات البطل من شاشة البداية بدل أول ثانية لعب • ١٨٫٣: فوراً (قبل أول فريم يرسمه) وبحافة النور = ما يتجهّز مرتين */
  } catch (e) { console.warn(e); say('⚠️ ما قدرت أحمّل شكل «' + c.name + '» — النت ضعيف؟ بنكمل بالشكل الكلاسيكي'); }
}
/* 👕 المرحلة ٥٣: لبس العالم (خوذة المنجم، نظارة الطيران…) — أول مرة بكل عالم يقول لك وش لبست */
/* 👕 53.5 الخزانة: «تلقائي» = لبس العالم، أو «بدون»، أو لبس معيّن بكل العوالم. اللبس ينفتح أول ما تدخل عالمه */
const outfitSeen = {};
const OUTFIT_WORLD = Object.fromEntries(Object.entries(WORLD_OUTFIT).map(([w, k]) => [k, w]));
function skinModel() { return skin && skin.active && skin.inner ? skin.inner.children[0] : null; }
function outfitFor() {
  if (!cfg || cfg.ship || cfg.city || cfg.outfit) return null; /* عوالم لها لبسها الخاص (تسلّل/غوص/شارع) */
  const ch = SAVE.outfit || 'auto';
  if (ch === 'none') return null;
  if (ch !== 'auto' && (SAVE.outfits || []).includes(ch)) return ch;
  return WORLD_OUTFIT[cfg.id] || null;
}
function wearWorldOutfit(announce) {
  const own = (cfg && WORLD_OUTFIT[cfg.id]) || null, k = outfitFor(); wearOutfit(hero, skinModel(), k);
  if (announce && own && !(SAVE.outfits || []).includes(own)) {
    SAVE.outfits = [...(SAVE.outfits || []), own]; persist();
    setTimeout(() => say('👕 ' + OUTFIT_NAME[own] + ' — صار عندك بالخزانة (⏸️ ← 👕 الخزانة)'), 2600);
  } else if (announce && k && !outfitSeen[cfg.id]) { outfitSeen[cfg.id] = true; setTimeout(() => say('👕 لابس ' + OUTFIT_NAME[k]), 2600); }
}
const OUTFIT_OPTS = () => [['auto', '🌍 تلقائي — لبس كل عالم'], ['none', '🚫 بدون لبس'], ...Object.keys(OUTFIT_NAME).map((k) => {
  const has = (SAVE.outfits || []).includes(k); return [k, has ? OUTFIT_NAME[k] + ' — بكل العوالم' : '🔒 ' + OUTFIT_NAME[k].replace(/^\S+\s/, '') + ' — ادخل «' + (WORLD_NAMES[OUTFIT_WORLD[k]] || '؟') + '»'];
})];
function outfitLabel() { const b = $('#pOutfit'); if (!b) return; const ch = SAVE.outfit || 'auto'; b.textContent = '👕 الخزانة: ' + (ch === 'auto' ? 'تلقائي' : ch === 'none' ? 'بدون' : OUTFIT_NAME[ch]) + ' ▾'; }
function pickOutfit(v) {
  if (v !== 'auto' && v !== 'none' && !(SAVE.outfits || []).includes(v)) { say('🔒 هذا اللبس تلقاه في «' + (WORLD_NAMES[OUTFIT_WORLD[v]] || '؟') + '» — ادخله مرة وينفتح لك'); return; }
  SAVE.outfit = v; persist(); outfitLabel(); wearWorldOutfit(false);
  if (v !== 'auto' && v !== 'none' && cfg && (cfg.ship || cfg.city || cfg.outfit)) say('👕 هذا العالم له لبسه الخاص — بتلبسه بالعوالم الثانية');
}
function pickChar(v) { const need = HERO_NEED[v] || 0; if (starTotal(SAVE) < need) { say('🔒 «' + charOf(v).name + '» يحتاج ' + need + ' ⭐ — عندك ' + starTotal(SAVE) + '. اجمع نجوم من العوالم: خلّصها، وحل ألغازها، ونجح بتحدّياتها'); return; } if (customSkin) { customSkin = false; clearSkinFile(); $('#pSkinOff').hidden = true; skin.clear(); } SAVE.char = v; persist(); wearOutfit(hero, null, null); const c = applyChar(hero, v); wearHero(c); wearWorldOutfit(false); computeUpg(); player.hp = Math.min(player.hp, player.maxHp); hudUpdate(); charLabel(); say(c.em + ' صرت «' + c.name + '» — ' + c.perk); sendTV && sendTV({ vib: [20, 30, 20] }); }
const CHAR_OPTS = () => CHARS.map((c) => { const need = HERO_NEED[c.id] || 0, lock = starTotal(SAVE) < need; return [c.id, (lock ? '🔒 ' : c.em + ' ') + c.name + (lock ? ' — يحتاج ' + need + ' ⭐ (عندك ' + starTotal(SAVE) + ')' : ' — ' + c.perk)]; });
function nearUsable() { const P = player.pos; return (level.usables || []).find((U) => !U.off && Math.hypot(U.pos.x - P.x, U.pos.z - P.z) < U.r && Math.abs(U.pos.y - P.y) < 1.4); }
function starPickups() { for (const S of level.puzzleStars || []) if (!S.got && S.pos.distanceTo(player.pos.clone().setY(player.pos.y + 1)) < 1.4) { S.got = true; S.m.visible = false; giveStar(cfg.id, 1); } }
function riftHint() { const r = G.other.nearRift && G.other.nearRift(player.pos); if (r && !level._riftTip) { level._riftTip = true; say('🌀 شق غريب يلمع… اضغط ✋ (E) عشان تدخله'); } }
function worldLogic(dt) {
  if (G.calm) { calm.logic(dt); touchLabels(); setBtn('actBtn', lab(player.rest ? 'up' : calm.near && calm.near.k === 'spot' || !calm.near ? 'sit' : 'hand', calm.near ? calm.near.label : 'اجلس')); setOff('actBtn', false); ambience(dt); return; } /* 🌿 بدون أعداء ولا مخاطر ولا أهداف */
  waveLogic(dt); captainLogic();
  const p = player.pos;
  stealth.update(dt); wallSense(dt); G.other.update(dt, player); riftHint(); starPickups();
  if (G.mods.regen && player.hp > 0 && player.hp < player.maxHp && (regenT += dt) >= G.mods.regen) { regenT = 0; player.hp++; hudUpdate(); sparks.emit(player.pos.clone().add(new V(0, 1.2, 0)), { color: 0xfde68a, count: 20, speed: 2, up: 2, life: 0.7, size: 0.3, grav: -1 }); say('🧘 الراهب تأمّل… رجع لك قلب ❤️'); }
  // automatic sliding doors (locked ones need the right keycard)
  for (const D of level.doors || []) {
    const dp = Math.hypot(D.pos.x - p.x, D.pos.z - p.z), near = dp < 2.4 && Math.abs(D.pos.y - p.y) < 2;
    const ok = !D.lock || level.keys[D.lock];
    let want = near && ok && !player.inLocker;
    if (!want) for (const e of enemies.list) if (e.alive && e.st !== 'sleep' && e.st !== 'dragged' && Math.abs(e.pos.y - D.pos.y) < 2 && Math.hypot(D.pos.x - e.pos.x, D.pos.z - e.pos.z) < 2.1) { want = true; break; }
    if (near && !ok && !D.warned) { D.warned = true; say('🔒 الباب مقفول — يحتاج «' + D.lock + '»'); sfx.tone(220, 180, 0.15, 'square', 0.08); }
    if (!near) D.warned = false;
    const was = D.open; D.open += ((want ? 1 : 0) - D.open) * Math.min(1, dt * 7);
    if ((was < 0.05 && D.open >= 0.05) || (was > 0.95 && D.open <= 0.95 && !want)) sfx.door(D.open > was, D.pos);
    D.b.mesh.position.y = D.base + D.open * (D.h - 0.15); D.b.active = D.open < 0.55;
    if (ok && D.lock) D.stripe.material.color.setHex(0x4ade80);
  }
  // keycards
  for (const C of level.cards || []) if (!C.taken && C.pos.distanceTo(new V(p.x, p.y + 0.8, p.z)) < 1.3) { C.taken = true; C.g.removeFromParent(); level.keys[C.name] = true; sfx.keycard(); say('🗝️ أخذت «' + C.name + '»'); }
  if (level.snowMesh) level.snowMesh.position.set(p.x, p.y - 4, p.z);
  const AC = otherCfg || effCfg; if (AC && AC.storm) { stormT -= dt; if (stormT < 0) { const L0 = level; stormT = L0.flashGap ? L0.flashGap() : 6 + Math.random() * 9; flash = 1; L0.onFlash && L0.onFlash(); setTimeout(() => { sfx.thunder(); if (level === L0 && L0.onThunder) L0.onThunder(); }, 400 + Math.random() * 900); }
    flash = Math.max(0, flash - dt * 5); hemi.intensity = AC.hemi[2] * (1 + 4 * flash * (flash > 0.6 || flash < 0.35 ? 1 : 0.3));
    if (level.fogK && scene.fog && scene.fog.density != null && !weather.custom && !otherCfg) scene.fog.density = AC.fog[1] * level.fogK; /* 🌧️ العاصفة الحيّة (54): الضباب يتغيّر مع قوتها */
    if (level.fogFar && !stealth.aiming && scene.fog && scene.fog.density) { const f = Math.min(260, Math.max(110, 2.0 / scene.fog.density)); if (Math.abs(camera.far - f) > 4) { camera.far = f; camera.updateProjectionMatrix(); } } /* ⚡ ما نرسم اللي ضاع بالضباب (أقل من ٥٪ يبين) — المنظار يرجّعه ٦٠٠ */
    if (level.rainMesh) { level.rainMesh.position.set(p.x, p.y - 4, p.z); level.rainMesh.visible = !weather.custom && !otherCfg && !cam.roof && !underRoof(); } }
  // checkpoints
  for (const c of level.checkpoints) if (!c.on && Math.hypot(c.pos.x - p.x, c.pos.z - p.z) < 1.8 && Math.abs(c.pos.y - p.y) < 2) {
    level.checkpoints.forEach((o) => (o.cur = false)); c.on = true; c.cur = true; checkpoint = { pos: c.pos.clone(), yaw: c.yaw };
    c.cap.material.emissive.setHex(0x38bdf8); c.cap.material.emissiveIntensity = 1.5; c.gl.material.opacity = 0.8; sfx.checkpoint();
    sparks.emit(c.pos.clone().add(new V(0, 1.85, 0)), { color: 0x7dd3fc, count: 30, speed: 4, life: 0.8 });
  }
  // shards
  for (const s of level.shards) if (!s.taken && Math.hypot(s.g.position.x - p.x, s.g.position.z - p.z) < (player.driving ? 2.6 : 1.1) && Math.abs(s.g.position.y - (p.y + 0.9)) < (player.driving ? 2.4 : 1.3)) {
    s.taken = true; s.g.removeFromParent(); const before = SAVE.shards.length; if (!SAVE.shards.includes(s.id)) SAVE.shards.push(s.id); persist(); sfx.shard(); hap.pick(); sendTV({ vib: [20, 30, 20] }); unlockCheck(before); checkShardStar();
    sparks.emit(s.g.position, { color: 0xffd166, count: 36, speed: 5, life: 0.7, size: 0.3 }); hudUpdate();
    const n = SAVE.shards.filter((x) => x.startsWith(cfg.id + '-')).length; if (n === cfg.shardTotal) say('جمعت كل شظايا هالعالم! 💎🌟');
  }
  // triggers
  for (const t of level.triggers) if (!t.fired && Math.hypot(t.pos.x - p.x, t.pos.z - p.z) < t.r && Math.abs(t.pos.y - p.y) < t.dy && started) { t.fired = true; if (t.text) say(t.text); if (t.group) spawnGroup(t.group); if (t.fn) t.fn(); }
  // breath & bubbles
  if (level.waters) {
    const W = G.waterAt(p), under = player.state === 'swim' && W && p.y + 1.62 < W.y1;
    breath = under ? breath - dt : Math.min(maxBreath(), breath + dt * 5);
    if (breath <= 0) { breath = 1.4; player.damage(1, new V(p.x, p.y + 3, p.z)); say('🫧 خلص الهوا! اطلع فوق أو دوّر فقاعة هوا.'); }
    for (const B of level.bubbles || []) { if (!B.g.visible) { B.t -= dt; if (B.t <= 0) B.g.visible = true; continue; } if (B.pos.distanceTo(new V(p.x, p.y + 1, p.z)) < 1.3) { breath = maxBreath(); B.g.visible = false; B.t = 6; sfx.tone(600, 1200, 0.2, 'sine', 0.1); sparks.emit(B.pos, { color: 0xe0ffff, count: 20, speed: 3, life: 0.5 }); } }
    const bb = $('#breath'); bb.classList.toggle('on', breath < maxBreath() - 0.05); $('#breathFill').style.width = Math.max(0, (breath / maxBreath()) * 100) + '%'; $('#breathFill').style.background = breath < 4 ? '#f87171' : '#7dd3fc';
  }
  // boss bar
  const boss = enemies.list.find((e) => (e.boss || e.captain) && e.alive && e.st !== 'sleep');
  const lvBoss = !boss && level.bossBar ? level.bossBar() : null; /* 🐉 زعيم خاص بالعالم (الحارس الأخير w18) */
  $('#bossbar').classList.toggle('on', (!!boss && boss.pos.distanceTo(p) < 35) || !!lvBoss);
  if (lvBoss) { $('#bossFill').style.width = lvBoss.k * 100 + '%'; const bb = $('#bossbar'); if (bb.firstChild.nodeValue !== lvBoss.name) bb.firstChild.nodeValue = lvBoss.name; }
  if (boss) { $('#bossFill').style.width = (boss.captain ? boss.capHp / boss.capMax : boss.hp / boss.maxHp) * 100 + '%'; const nm = boss.captain ? '⚓ القائد «عاصفة»' + (boss.reloadT > 0 ? ' — يعبّي!' : '') : '🌋 عملاق الحمم'; const bb = $('#bossbar'); if (bb.firstChild.nodeValue !== nm) bb.firstChild.nodeValue = nm; }
  // special cooldown
  const spb = document.getElementById('spBtn'); if (spb && G.upg.spin) spb.classList.toggle('cool', tNow < (player.spinReady || 0) - 0.01 && player.t < (player.spinReady || 0));
  // traps
  if (level.hazards && player.hp > 0) {
    const chest = new V(p.x, p.y + 1.1, p.z);
    for (const hz of level.hazards) {
      if (hz.kind === 'blade') { if (hz.tip.distanceTo(chest) < 0.95 || hz.mid.distanceTo(chest) < 0.8) { if (player.damage(1, new V(p.x + Math.sin(player.yaw) * 0.8, p.y, p.z + Math.cos(player.yaw) * 0.8))) sparks.emit(chest, { color: 0xffffff, count: 14, speed: 6, life: 0.3 }); } }
      else if (hz.kind === 'laser') { if (hz.on && p.x > hz.x0 - 0.3 && p.x < hz.x1 + 0.3 && p.z > hz.z0 - 0.3 && p.z < hz.z1 + 0.3 && p.y >= hz.y - 0.5 && p.y < hz.y + hz.h) { if (player.damage(1, new V(p.x - player.vel.x * 0.1, p.y, p.z - player.vel.z * 0.1 - 0.01))) { sfx.S('dg_zap_two_tone', 0.7); if (stealth.on && level.phase !== 'alert') { stealth.setPhase('alert'); level.lastSeen = player.pos.clone(); say('🔴 لمست الليزر — الإنذار انطلق!'); } } } }
      else if (hz.kind === 'orb') { if (hz.tip.distanceTo(chest) < hz.r) player.damage(1, hz.tip); }
      else if (hz.kind === 'geyser') { if (hz.on && Math.hypot(p.x - hz.x, p.z - hz.z) < 1.0 && p.y - hz.y < 5 && p.y - hz.y > -0.5) { if (player.damage(1, new V(hz.x, p.y, hz.z + 0.01)) && !hz.soft) player.vel.y = 13; } }
      else if (hz.kind === 'spikes' && hz.up && p.x > hz.x0 && p.x < hz.x1 && p.z > hz.z0 && p.z < hz.z1 && p.y - hz.y < 0.6) player.damage(1, new V(p.x - player.vel.x, p.y, p.z - player.vel.z - 0.01));
    }
  }
  // timed gates
  if (level.gates) for (const G of level.gates) {
    if (player.onGround && Math.hypot(G.plate.x - p.x, G.plate.z - p.z) < 1.0 && Math.abs(G.plate.y - p.y) < 0.4) {
      if (G.left <= 0) { sfx.gate(); say(`⏱️ البوابة انفتحت ${G.time} ثواني — اركض!!`); } G.left = G.time; G.b.active = false;
    }
    if (G.left > 0) {
      const before = Math.ceil(G.left); G.left -= dt; const after = Math.ceil(G.left);
      $('#timer').textContent = '⏱️ ' + Math.max(0, after); $('#timer').classList.add('on');
      if (after < before && after <= 3 && after > 0) sfx.tone(880, 0, 0.12, 'square', 0.06);
      if (G.left <= 0) {
        const b = G.b, inside = p.x + 0.32 > b.min.x && p.x - 0.32 < b.max.x && p.z + 0.32 > b.min.z && p.z - 0.32 < b.max.z;
        if (inside) G.left = 0.3; else { b.active = true; sfx.gate(); $('#timer').classList.remove('on'); }
      }
    }
  }
  // groups cleared
  for (const g in level.onClear) if (level.spawned[g] && !level.groupsDone[g] && enemies.alive(g) === 0) { level.groupsDone[g] = true; level.onClear[g](); }
  // portals
  for (const P of level.portals) {
    const d = Math.hypot(P.pos.x - p.x, P.pos.z - p.z);
    if (P.active && d < (player.driving ? 3.4 : 1.1) && p.y - P.pos.y > -0.5 && p.y - P.pos.y < 2.5 && !fading) { enterPortal(P); break; }
    if (!P.active && P.locked && d < 2.6) { if (!P.warned) { P.warned = true; say(P.locked); } } else if (d > 5) P.warned = false;
  }
  // items following moving platforms / carried
  for (const it of level.items) {
    if (it.follow && !it.carried && !it.placed) { it.home.add(it.follow.delta); it.pos.x = it.home.x; it.pos.z = it.home.z; }
    if (it.carried) { it.pos.set(p.x, p.y + 2.3 + Math.sin(tNow * 4) * 0.05, p.z); }
  }
  // prompt
  let label = '';
  { const spb = $('#spBtn'), want = !!(stealth.gadgetLabel() || G.upg.spin || (cfg && cfg.battle)); if (spb && spb.dataset.v !== String(want)) { spb.dataset.v = String(want); spb.style.display = want ? '' : 'none'; } }
  touchLabels();
  if ((cfg.city || cars.list.some((c) => c.mine)) && !stealth.on) {
    let cl = '';
    if (player.driving) { const c = player.driving; cl = `🚗 ${Math.round(Math.abs(c.speed) * 3.6)} كم/س  •  💨 ${'▮'.repeat(Math.round(c.nitro * 5))}${'▯'.repeat(5 - Math.round(c.nitro * 5))}`; }
    else { const c = cars.nearest(player.pos, 3.3); if (c && !c.noEnter) cl = c.puppet ? 'اركب مع صديقك 🚗 ✋' : c.driver ? 'اسحب السائق واركب 🚗 ✋' : 'اركب السيارة 🚗 ✋'; }
    if (cl) label = cl;
  }
  const edgeN = stealth.on && stealth.seaEdge();
  if (label) {}
  else if (stealth.holding) label = edgeN ? 'ارمه في البحر 🌊' : 'اخنقه ⚔️ • ارمه عند الحافة ✋';
  else if (stealth.dragging && edgeN) label = 'ارمه في البحر 🌊';
  else if (stealth.on && !stealth.dragging && canGrab()) label = 'امسكه من الخلف ⚔️';
  else if (stealth.on && !stealth.aiming && player.hullEdge && player.hullEdge()) label = 'اقفز 🦘 = تعلّق برّا السفينة وتختفي 🧗';
  else if (player.state === 'hang' && player.edgeHang) label = 'متعلّق برّا 🧗 — تحرّك يمين/يسار • اقفز = اطلع';
  else if ((level.keypads || []).some((KP) => !KP.open && Math.hypot(KP.front.x - p.x, KP.front.z - p.z) < 1.4 && Math.abs(KP.pos.y - p.y) < 1.2)) label = 'ادخل الرقم السري 🔢';
  else if (nearUsable()) label = nearUsable().label;
  else if ((level.notes || []).some((N) => N.pos.distanceTo(p) < 1.8)) label = 'اقرأ الورقة 📄';
  else if (player.state === 'hug' && !player.carry) label = player.hug && player.hug.peek > 0.5 ? 'طق 🤜 (أنت تطل 👀)' : 'طق على الجدار 🤜';
  else if (player.carry) label = nearPed() ? 'ضع ✨' : 'نزّل';
  else if (nearItem() && player.onGround) label = 'شيل';
  else if (nearNpc()) label = 'كلّمه';
  setPrompt(label);
  ambience(dt);
}
function ambience(dt) {
  const p = player.pos;
  if (Math.random() < dt * 18) { const a = Math.random() * Math.PI * 2, r = 3 + Math.random() * 14; motes.emit(new V(p.x + Math.cos(a) * r, p.y + Math.random() * 6, p.z + Math.sin(a) * r), { color: cfg.motes, count: 1, speed: 0.3, life: 4, size: 0.12, grav: -0.06, drag: 0.2 }); }
  if (level.petalTrees && Math.random() < dt * 4) { const t = level.petalTrees[Math.floor(Math.random() * level.petalTrees.length)]; dust.emit(t.pos.clone().add(new V((Math.random() - 0.5) * 2, 0, (Math.random() - 0.5) * 2)), { color: t.color, count: 1, speed: 0.6, life: 4.5, size: 0.14, grav: 0.35, drag: 0.6 }); }
}
function setPrompt(label) { if (label !== promptKind) { promptKind = label; if (!padPrompt($('#prompt'), label)) $('#prompt').textContent = label ? (/⚔️|🌊|🧗|🚗/.test(label) ? '' : TOUCH ? '✋ ' : '[E] ') + label : ''; $('#prompt').classList.toggle('on', !!label); $('#actBtn').classList.toggle('hot', !!label); } }
function unlockCheck() { addCoins(25, player.pos); }
function enterPortal(P) {
  if (level.onExit && P.to === 'hub') { if (!level.exited) { level.exited = true; sfx.portal(); level.onExit(); } return; } /* 📄 عالم من ملف بيانات: نهايته الخاصة (بدون نجوم) */
  if (typeof P.to === 'string' && P.to.startsWith('pw:')) { /* 🛠️ 60.8 جزيرة عالم اللاعب ← نفس طريقة ?w= */
    if (pwBusy || loading) return; pwBusy = true; setTimeout(() => { pwBusy = false; }, 3000); sfx.portal(); loadDataWorld(P.to.slice(3)); return; }
  sfx.portal(); sparks.emit(P.pos.clone().add(new V(0, 1.7, 0)), { color: P.color, count: 60, speed: 6, life: 0.9, size: 0.35 });
  if (P.to === 'hub') {
    if (cfg.ship && level.complete && !level.alarms) { addCoins(150); if (!SAVE.shards.includes('w7-10')) SAVE.shards.push('w7-10'); say('👻 شبح السفينة! ما انكشفت ولا مرة: +١٥٠ 🪙 وشظية الشبح 💎'); }
    if (cfg.id === 'w5' && !level.alarms && !SAVE.shards.includes('w5-10')) { const b = SAVE.shards.length; SAVE.shards.push('w5-10'); unlockCheck(b); say('🥷 تسلّلت بدون ولا إنذار! جايزة: شظية الظل 💎'); }
    const first = !SAVE.done[cfg.id]; if (level.complete) { addCoins(first ? 100 : 25); finishStars(); } SAVE.done[cfg.id] = true; const sec = Math.round((performance.now() - startTime) / 1000);
    if (!SAVE.best[cfg.id] || sec < SAVE.best[cfg.id]) SAVE.best[cfg.id] = sec; persist();
    if (level.complete) { fading = true; setTimeout(() => { fading = false; showDone(); }, 300); return; }
    goWorld('hub', cfg.id); return;
  }
  if (P.modes && !net.on) { if (!loading && !mpPortal) pickMode(P); return; } // 🚪 بوابة وحدة بخيارات: عادي أو تدريب
  goWorld(P.to, 'hub');
}
/* ---------- 🚪 اختيار الوضع لما تدخل بوابة فيها أكثر من خيار ---------- */
function pickMode(P) {
  mpPortal = P; paused = true; holdAudio(true);
  $('#mpTitle').textContent = P.name.replace(/^✓\s*/, '');
  const list = $('#mpList'); list.innerHTML = '';
  P.modes.forEach((m, k) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'mpOpt' + (k === 0 ? ' main' : '');
    b.innerHTML = '<i></i><span><b></b><small></small></span>' + (m.rec ? '<em>⭐ ننصحك أول مرة</em>' : '');
    b.querySelector('i').textContent = m.ico; b.querySelector('b').textContent = m.t; b.querySelector('small').textContent = m.s;
    b.onclick = () => { mpClose(!!m.url); if (m.url) goReal(m); else goWorld(m.to, 'hub'); };
    list.appendChild(b);
  });
  $('#modePick').classList.add('on'); navIdx = 0; menuNav(0);
}
/* 🌍 الوجه الحقيقي للعالم: صفحة ثانية من مدار. وأنت لابس النظارة ننتقل بدون ما تطلّعها */
function goReal(m) { persist(); holdAudio(true); let sh = null; try { const p = window.parent; sh = p !== window && p.__vrShell && p.__vrShell.on ? p.__vrShell : null; } catch (e) { sh = null; } const c = VR.phone && VR.phoneApp && VR.phoneApp.core; if (c && c.on) c.travel(m.vr); else if (sh) sh.go(m.vr); else location.href = m.url; }
addEventListener('pageshow', (e) => { if (e.persisted && !paused) holdAudio(false); }); addEventListener('vrshellclose', () => { if (!paused) holdAudio(false); });
function mpClose(cancel) {
  $('#modePick').classList.remove('on'); paused = false; holdAudio(false);
  const P = mpPortal; mpPortal = null;
  if (cancel && P) { // رجوع: نبعدك عن البوابة شوي عشان ما تدخلها مرة ثانية
    const d = new V(player.pos.x - P.pos.x, 0, player.pos.z - P.pos.z); if (d.lengthSq() < 0.01) d.set(-P.pos.x, 0, -P.pos.z); d.normalize();
    player.pos.set(P.pos.x + d.x * 3, player.pos.y, P.pos.z + d.z * 3); player.vel.set(0, 0, 0);
  }
}
$('#mpX').onclick = () => mpClose(true);

/* ---------------- animation helpers ---------------- */
const tmpA = new V(), tmpB = new V();
function animateNpc(dt) {
  if (!npc) return;
  const P = { ...BASE, shLx: 0.85, shLz: -0.25, elL: 1.95, shRx: 0.85, shRz: -0.25, elR: 1.95, chestX: Math.sin(tNow * 1.8) * 0.03, knL: 0.08, knR: 0.08, thLz: 0.1, thRz: 0.1 };
  const d = new V().subVectors(player.pos, npc.root.position); const want = Math.atan2(d.x, d.z);
  if (d.length() < 7) npc.root.rotation.y += angDiff(npc.root.rotation.y, want) * Math.min(1, dt * 2);
  d.y = 0; const dl = d.length(); if (dl < 0.62 && Math.abs(player.pos.y - npc.root.position.y) < 1.6) { if (dl < 1e-3) d.set(0, 0, 1); player.pos.addScaledVector(d.normalize(), 0.62 - dl); } // ما نمشي من خلاله
  blendPose(npc, P, dt, 6);
}

/* ---------------- main loop ---------------- */
let last = performance.now(), acc = 0, manual = false, tvSendT = 0; const STEP = LITE ? 1 / 60 : 1 / 120;
/* 🤲 الكفوف توصل فعلاً: المسكة على رقبة الحارس، واللكمة على وجهه */
const _hA = new V(), _hB = new V(), _hF = new V();
let ikDt = 1 / 60; // ⏱️ وقت الفريم الحقيقي للـ IK (يتحدّث كل فريم)
function handIK() {
  const sk = skin && skin.active ? skin : null, bone = (e, k) => (e.m.rb && e.m.rb[k]) || e.m.h[k]; // الحارس الواقعي: نمسك عظامه هو
  const IK = (side, T, w) => { armIK(hero, side, T, w); if (sk) sk.reach(side, T, w); };
  if (level && level.reach) { const r = level.reach(); if (r) { IK(r.side, r.p, r.w); return; } } /* 🎬 كف البطل على شي بالمشهد (مثل جبهة الحارس الأخير) */
  const e = stealth.holding;
  if (e && e.m && e.m.h) { e.m.g.updateMatrixWorld(true); const nk = bone(e, 'neck').getWorldPosition(_hA).clone(), f = _hF.set(Math.sin(player.yaw), 0, Math.cos(player.yaw)), r = _hB.set(f.z, 0, -f.x);
    IK('R', nk.clone().addScaledVector(f, 0.1).addScaledVector(r, -0.06).add(new V(0, 0.02, 0)), 1); // ذراع تلف الرقبة من قدّام
    IK('L', nk.clone().addScaledVector(f, -0.12).addScaledVector(r, 0.1).add(new V(0, 0.1, 0)), 1); return; } // والثانية تضغط على راسه من ورا
  const dg = stealth.dragging; // 🫳 السحب: صدر الحارس مرفوع لجهة البطل، وكفوف البطل تحت إبطيه — والمسافة تتعلّم من جسمه هو
  if (dg && dg.m && player.dragging) { dg.m.g.updateMatrixWorld(true); const rb = dg.m.rb, f = _hF.set(Math.sin(player.yaw), 0, Math.cos(player.yaw));
    const Hh = player.pos.clone().addScaledVector(f, 0.5), hd = new V(-Math.sin(dg.yaw), 0, -Math.cos(dg.yaw));
    if (rb && rb.sp && rb.neck && rb.uaL && rb.uaR) {
      const sp = rb.sp.getWorldPosition(new V()), nk = rb.neck.getWorldPosition(new V()), Ls = sp.distanceTo(nk), dh = new V(Hh.x - sp.x, 0, Hh.z - sp.z).normalize(), a = 0.85;
      aimBone(rb.sp, nk, sp.clone().add(dh.multiplyScalar(Math.cos(a) * Ls)).add(new V(0, Math.sin(a) * Ls, 0)), 1); // الصدر ينرفع ~٤٥° (الراس مرتخي)
      const nk2 = rb.neck.getWorldPosition(new V()), c = (nk2.x - dg.pos.x) * hd.x + (nk2.z - dg.pos.z) * hd.z; dg._nc = dg._nc == null ? c + 0.02 : dg._nc + (c + 0.02 - dg._nc) * 0.25; // الرقبة قبل الكفوف بشوي
      const r = new V(-f.z, 0, f.x), pa = rb.uaL.getWorldPosition(new V()).add(new V(0, -0.04, 0)), pb = rb.uaR.getWorldPosition(new V()).add(new V(0, -0.04, 0)), aL = pa.clone().sub(player.pos).dot(r) < pb.clone().sub(player.pos).dot(r);
      IK('L', aL ? pa : pb, 1); IK('R', aL ? pb : pa, 1);
    } else { const nk = bone(dg, 'neck').getWorldPosition(_hA).clone(); IK('L', nk, 1); IK('R', nk, 1); }
  }
  if (player.pullT > 0 && player.pullE && player.pullE.m) { // اليد تمسك رجل الحارس وتسحبه
    player.pullT -= ikDt; const pe = player.pullE; pe.m.g.updateMatrixWorld(true); IK('R', bone(pe, 'ftL').getWorldPosition(_hA).clone(), Math.min(1, player.pullT * 3)); }
  const T = player.st && player.st.tgt;
  if (player.state === 'attack' && player.spy && T && T.m && T.m.h && player.combo < 3) {
    const k = player.atkK || 0, w = k < 0.38 ? Math.max(0, (k - 0.08) / 0.3) : Math.max(0, 1 - (k - 0.5) / 0.4); // تمد القبضة وتوصل للوجه بلحظة الضربة
    T.m.g.updateMatrixWorld(true); const hd = bone(T, 'head').getWorldPosition(_hA).clone();
    IK(player.combo === 2 ? 'L' : 'R', hd, w); // القبضة تروح للوجه نفسه
  }
}
/* 🏃 (15.6) زر السرعة: يطلع وأنت تمشي، ضغطة تشغّله (٧٫٥ م/ث بدل ٥ — ركض بشري طبيعي)، ويطفي لحاله إذا وقفت */
const sprint = { on: false, idle: 0 };
function sprintTick(inp, dt) {
  const hs = Math.hypot(player.vel.x, player.vel.z), st = player.state, can = !player.driving && !player.carry && !player.prone && !player.aiming && (st === 'ground' || st === 'air' || st === 'attack');
  if (inp.runP && can) { sprint.on = !sprint.on; sprint.idle = 0; if (sprint.on) sfx.tone && sfx.tone(520, 780, 0.12, 'sine', 0.05); }
  if (sprint.on) { const moving = Math.hypot(inp.ix || 0, inp.iy || 0) > 0.15; sprint.idle = moving ? 0 : sprint.idle + dt; if (sprint.idle > 0.7 || !can) sprint.on = false; }
  G.sprint = sprint.on;
  document.body.classList.toggle('runok', sprint.on || (can && player.onGround && hs > 1.2));
  document.body.classList.toggle('m-run', sprint.on);
}
function simulate(dt) {
  if (stopT > 0) { stopT -= dt; dt *= 0.06; }
  tNow += dt;
  const inp = readInput();
  sprintTick(inp, dt);
  stealth.preInput(inp);
  if (inp.actP) interact();
  acc += dt; let n = 0;
  while (acc >= STEP && n < 14) {
    level.aNew = acc < 2 * STEP || n === 13; /* ⚡ ١٨٫٣ حركات العالم (kit.js) مرة بآخر خطوة بالفريم: تشوف مكانك الأحدث */
    level.update(STEP, player);
    if (player.driving) { const c = player.driving; if (inp.atkP) { sfx.chime(); enemies.noise && enemies.noise(c.pos, 14); } player.pos.copy(c.pos); player.vel.set(Math.sin(c.yaw) * c.speed, 0, Math.cos(c.yaw) * c.speed); player.yaw = c.speed < -0.5 ? player.yaw : c.yaw; player.state = 'drive'; player.onGround = true; }
    else player.update(STEP, inp);
    if (cars.list.length) cars.update(STEP, player, inp);
    enemies.update(STEP, player);
    if (G.crowd.on) { G.crowd.update(STEP, player); G.charge.update(STEP, player); G.bases.update(STEP, player); G.officers.update(STEP, player); }
    inp.jumpP = inp.atkP = inp.rollP = inp.actP = inp.spP = inp.proneP = inp.throwP = inp.flyP = inp.ropeP = false; acc -= STEP; n++;
  }
  if (n === 14) acc = 0;
  net.update(dt);
  worldLogic(dt);
  toastTick(dt);
}
/* ---------- 🌿 «تأمّل» واللعب المركون ---------- */
const HUD_IDS = ['#battleHud', '#moraleHud', '#offHud', '#offCard', '#rageBar', '#timer', '#radar', '#phase', '#bossbar', '#breath', '#sanity', '#noiseM', '#ammo'];
/* نركن اللعب كامل: العالم والأعداء والسيارات والتخفّي واللاعب والوقت، بدون ما نمسح شي. الشاشة تنظف من ذاكرته بس (ترجع لحالها) */
function parkPlay() {
  if (PARK || !level) return; G.hitstop(0); const C = G.crowd, pick = (o) => (o.dogs || []).map((d) => d.g);
  const P = PARK = { at: performance.now(), v: { level, cfg, effCfg, otherCfg, worldId, checkpoint, npc, GRADE, SAT_NOW, drawList, liteList, starList, breath, regenT, stormT, normalFog, tNow, swellT, waveNext, waveWarn, waveHit, startTime, worldFalls },
    fog: scene.fog, player: keepState(player, ['g', 'hero', 't']), enemies: keepState(enemies, ['g']), cars: keepState(cars, ['g']), stealth: keepState(stealth, ['c', 'gun']), cam: keepState(cam), crowd: [C.group, C.on, C.n], bases: keepState(G.bases, ['g']), officers: keepState(G.officers, ['g']), other: keepState(G.other, ['g']), dogs: pick(stealth), cls: [...document.body.classList].filter((c) => PLAY_CLS.test(c)), hud: HUD_IDS.map((q) => { const e = $(q); return e && [e, e.className, e.style.cssText]; }) };
  P.scene = [level.group, npc && npc.root, C.group, G.bases.group, G.officers.group, G.other.group, ...P.dogs, ...enemies.list.map((e) => e.m.g), ...enemies.pickups.map((x) => x.s), ...enemies.shots.map((b) => b.m), ...cars.list.map((c) => c.g), ...cars.runners.map((r) => r.m)].filter((o) => o && o.parent === scene);
  for (const o of P.scene) { o.removeFromParent(); } const seen = freeTree(level.group); for (const o of P.scene) if (o !== level.group) freeTree(o, seen);
  cars.stopEngine(); for (const n of level.dom || []) n.remove(); level.parked = true; for (const c of P.cls) document.body.classList.remove(c); for (const h of P.hud) if (h) h[0].classList.remove('on');
  enemies.list = []; enemies.pickups = []; enemies.shots = []; cars.list = []; cars.runners = []; cars.driving = null; cars.nid = 0; C.group = null; C.on = false; G.bases.group = null; G.officers.group = null; G.other.group = null; G.other.on = false;
  Object.assign(stealth, { holding: null, dragging: null, aiming: false, dogs: [], tracers: [], flying: [], cansFly: [], radioOpen: false }); Object.assign(player, { inLocker: null, holding: null, dragging: null, carry: null, riding: null, driving: null, seat: null, aiming: false, prone: false, hug: null, hang: null, st: {} }); otherCfg = null; npc = null; level = null; sparks.clear(); dust.clear(); motes.clear(); toastQ = []; $('#toast').classList.remove('on'); toastT = 0;
}
/* نمسح المركون لما اللاعب يبدأ عالم جديد */
function dropPark() { const P = PARK; if (!P) return; PARK = null; for (const o of P.scene) freeTree(o); try { P.v.level.dispose(); } catch (e) { console.warn('park', e); } for (const n of P.v.level.dom || []) n.remove(); }
/* نرجّعه بنفس الثانية */
function unparkPlay() {
  const P = PARK; if (!P) return false; PARK = null;
  if (level) { freeWorld(level, { cars, npc }); level.dispose(); } cars.clear(); if (npc) npc.root.removeFromParent(); sparks.clear(); dust.clear(); motes.clear();
  ({ level, cfg, effCfg, otherCfg, worldId, checkpoint, npc, drawList, liteList, starList, breath, regenT, stormT, swellT, waveNext, waveWarn, waveHit, worldFalls, tNow } = P.v); startTime = P.v.startTime + performance.now() - P.at; level.parked = false; level.player = player;
  for (const o of P.scene) scene.add(o); putState(enemies, P.enemies); putState(cars, P.cars); putState(G.bases, P.bases); putState(G.officers, P.officers); putState(G.other, P.other); putState(stealth, P.stealth); putState(player, P.player); putState(cam, P.cam); cam.dx = cam.dy = 0; [G.crowd.group, G.crowd.on, G.crowd.n] = P.crowd; player.rest = null; player.restK = 0;
  for (const n of level.dom || []) document.body.appendChild(n); for (const c of [...document.body.classList]) if (PLAY_CLS.test(c)) document.body.classList.remove(c); for (const c of P.cls) document.body.classList.add(c); for (const h of P.hud) if (h) { h[0].className = h[1]; h[0].style.cssText = h[2]; }
  sfx.ear = camera; sfx.surface = SURF[cfg.id] || 'conc'; sfx.room = ROOM[cfg.id] || 0; setSpy(hero, !!(cfg.ship || cfg.city || cfg.outfit), cfg.outfit || (cfg.city ? 'street' : 'spy')); hero.sword.visible = !(cfg.ship || cfg.city || cfg.outfit === 'diver'); wearWorldOutfit(false); camera.far = LITE ? 260 : 6000; camera.updateProjectionMatrix();
  effCfg = weather.eff(cfg); applyAtmo(otherCfg || effCfg); if (P.fog && scene.fog && P.fog !== scene.fog && P.fog.color && scene.fog.color) { P.fog.color.copy(scene.fog.color); P.fog.density = scene.fog.density; scene.fog = P.fog; } normalFog = scene.fog; applyGrade(cfg.id); nativeWx(); tuneEnv(); wxLabel(); if (otherCfg) G.setOther(true); else { GRADE = P.v.GRADE; SAT_NOW = P.v.SAT_NOW; applySat(); }
  computeUpg(); hudUpdate(); stealth.hud(true); promptKind = ''; setPrompt(''); scarf.init = false; if (sfx.ctx) sfx.amb(ambFor()); sfx.music(cfg.music); lockLights(scene, true); warmSoon(); return true;
}
calm = makeCalm({ $, G, VR, LITE, TOUCH, scene, camera, cam, sfx, weather, net, allowed, WMETA, NAMES: WORLD_NAMES, get level() { return level; }, get cfg() { return cfg; }, get effCfg() { return effCfg; }, get player() { return player; }, get cars() { return cars; }, get worldId() { return worldId; }, get started() { return started; }, get loading() { return loading; }, get SAVE() { return SAVE; }, get checkpoint() { return checkpoint; },
  say: (t) => { sayLoud = true; say(t); sayLoud = false; }, goWorld: (id, from) => goWorld(id, from), loadWorld: (id, from) => { if (!G.calm) dropPark(); loadWorld(id, from); }, park: parkPlay, unpark: unparkPlay, parked: () => (PARK ? PARK.v.worldId : ''), start: () => $('#startBtn').click(), togglePause: (v) => togglePause(v), holdAudio, underRoof, applyWeather: () => applyWeather(), prompt: (t) => setPrompt(t), focusMenu: () => { navIdx = 0; setTimeout(() => menuNav(0), 30); },
  pauseOff: () => { if (paused && $('#pause').classList.contains('on')) togglePause(false); }, place: (pos, yaw) => { player.spawn(pos.clone(), yaw); player.vel.set(0, 0, 0); player.hp = player.maxHp; player.inv = 0; scarf.init = false; }, camSnap: () => { cam.target.copy(player.pos).add(new V(0, 1.3, 0)); cam.dist = cam.want; } });
calm.ui();
/* التبديل من الاستراحة: نفس المكان بالاتجاهين */
$('#pCalm').onclick = () => { if (calm.on) calm.toPlay(); else calm.go(worldId, true); };
$('#pPlaces').onclick = () => calm.openSheet();
$('#pSleep').onclick = () => dropdown($('#pSleep'), [[0, 'طافي'], [15, 'بعد ١٥ دقيقة'], [30, 'بعد ٣٠ دقيقة'], [60, 'بعد ساعة']], calm.sleep ? calm.sleep.n : 0, (v) => calm.cycleSleep(+v));
loadWorld('hub', null);
setTimeout(warmSoon, 400); /* ⚡ (15.6) نجهّز كل شيدرات الساحة وأنت بشاشة البداية — قبل كانت تتجهّز أول مرة تشوف كل مكان (تعليق) */
applyQuality(qLevel);
/* 📖 «احكي قصتك» (?story): تكتب قصة واللعبة تمثّلها بعوالمنا — الملف يتحمّل بس بهالوضع */
if (STORY_MODE) { RESUME = null; import('./story.js').then((m) => m.initStory({ G, THREE, $, sfx, weather, camera, cam, allowed, holdAudio, say,
  applyWeather: () => applyWeather(), load: (id) => loadWorld(id, null), start: () => $('#startBtn').click(), setPaused: (v) => { paused = v; holdAudio(v); },
  get paused() { return paused; }, get started() { return started; }, get player() { return player; }, get level() { return level; }, get cars() { return cars; }, get enemies() { return enemies; }, get worldId() { return worldId; } })).catch((e) => console.error('story', e)); }
/* 📄 55: عالم من ملف بيانات — ?w=<اسم> يقرأ data/<اسم>.json (مصنع العوالم: رابط خاص لكل طلب) */
const WFILE = (new URLSearchParams(location.search).get('w') || '').toLowerCase();
async function loadDataWorld(name) {
  try {
    /* ✨ ?w=draft = مسودة من صفحة «اطلب عالمك» (محفوظة بنفس المتصفح) — نفس الفاحص يتأكد منها */
    let D;
    /* 🔗 70.2 رابط خاص للعميل: ?w=link#d=… = ملف العالم كامل مضغوط داخل الرابط (ما ينحط بأي مكان عام). نفس الفاحص يتأكد منه قبل البناء */
    if (name === 'link') {
      const m = location.hash.match(/[#&]d=([A-Za-z0-9_-]{20,60000})/); if (!m) throw new Error('الرابط ناقص — تأكد إنك نسخته كامل');
      const bin = Uint8Array.from(atob(m[1].replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
      const txt = await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
      if (txt.length > 200000) throw new Error('العالم كبير مرة'); D = JSON.parse(txt);
    } else if (name === 'draft') { let raw = null; try { raw = localStorage.getItem('nw_draft_world'); } catch (e) {} if (!raw) throw new Error('ما فيه مسودة — سوّها من صفحة «اطلب عالمك»'); D = JSON.parse(raw); }
    else {
      const r = await fetch('data/' + name + '.json', { cache: 'no-cache' });
      if (r.ok) D = await r.json();
      else { /* 🔒 عالم خاص بعميل: صفحة «اطلب عالمك» تجيبه من Firestore (القواعد تعطيه لصاحبه بس) وتحطه هنا */
        let raw = null; try { raw = localStorage.getItem('nw_world_' + name); } catch (e) {}
        if (!raw) throw new Error('ما لقيت ملف العالم «' + name + '»'); D = JSON.parse(raw); }
    }
    /* 🎁 رابط تجربة هدية: ?w=gift#name=سارة — اسم الطفل يطلع بالعالم (حروف ومسافات بس، ١٦ حرف كحد أعلى، ويطلع كنص عادي)
       S-015: الاسم بعد # (ما يوصل للسيرفر ولا سجلاته)، ونمسحه من شريط العنوان بعد ما نقراه. ?name= القديم يشتغل بعد */
    { const hs = new URLSearchParams(location.hash.replace(/^#/, '')), sq = new URLSearchParams(location.search);
      const qn = (hs.get('name') || sq.get('name') || '').replace(/[^\p{L}\p{M} ]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16); if (qn && !String(D.for || '').trim()) D.for = qn;
      if (hs.has('name') || sq.has('name')) { try { hs.delete('name'); sq.delete('name'); const s2 = sq.toString(), h2 = hs.toString(); history.replaceState(history.state, '', location.pathname + (s2 ? '?' + s2 : '') + (h2 ? '#' + h2 : '')); } catch (e) { } } }
    const id = 'f-' + name; WORLDS[id] = buildWorld(D, id);
    const th = THEME[typeof D.theme === 'string' ? D.theme : D.theme.preset];
    WORLD_NAMES[id] = String(D.name).replace(/\{name\}/g, D.for || 'البطل'); WMETA[id] = { sub: String(D.sub || 'عالم خاص').replace(/\{name\}/g, D.for || 'البطل'), tease: String(D.tease || '').replace(/\{name\}/g, D.for || 'البطل'), sky: th.art };
    SURF[id] = D.theme === 'snow' || D.theme === 'ice' ? 'snow' : 'conc'; DATA_WORLD = id;
    if (!started) loadWorld(id, null); else goWorld(id, worldId);
  } catch (e) { console.warn('data world', e); say('⚠️ ' + (e.message || e)); }
}
let DATA_WORLD = null, pwBusy = false;
if (/^[a-z0-9-]{1,40}$/.test(WFILE)) loadDataWorld(WFILE);
if (!nap.on) firstWarm();
function napCheck() {
  const st = window.__loungeOn ? 2 : window.__cover ? 1 : 0; if (st === nap.st) return st > 0; nap.st = st;
  const L = $('#loader'); for (const e of nap.els) e.classList.toggle('napped', st === 2 || (st === 1 && e !== L));
  if (st) {
    nap.on = true; rzAt = 0; if (nap.small) return true; nap.small = true;
    if (post) { post.rt.dispose(); post.lv.forEach((l) => l.forEach((r) => r.dispose())); post = null; } if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } renderer.setPixelRatio(1); renderer.setSize(2, 2, false); return true;
  }
  nap.on = nap.small = false; if (nap.lost) { try { localStorage.setItem('nw_resume', worldId); } catch (e) {} location.reload(); return true; }
  qPR(); resize(); skipFrame = true;
  if (nap.cold) { nap.cold = false; if (!loading) { L.classList.add('on'); firstWarm(); } }
  return false;
}
function firstWarm() { setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(() => { if (nap.on) { nap.cold = true; return; } try { warmAll(); } catch (e) {} /* ⚡ ١٨٫٣ الساحة كلها جاهزة قبل ما تشوفها */ if (loading) return; const L = $('#loader'); L.classList.add('out'); setTimeout(() => L.classList.remove('on', 'out', 'boot'), 460); })), 200); }
function frame(now, xrf) {
  if (!xrf) rafId = requestAnimationFrame(frame); /* 🥽 xrf = إطار النظارة (حلقتها تنادينا بدل rAF) */
  if (napCheck()) { last = now; return; }
  if (calm && calm.asleep) { last = now; calm.tick(0, false); return; } /* 🌙 مؤقّت النوم خلص: ما نرسم شي لين يضغط */
  if (!xrf && pace.skip(now, VR.on || !!VR.phone || LITE || manual)) return; /* ⏱️ (٩١) شاشة ١٢٠ وما يلحقها: ٦٠ ثابتة. الوقت محفوظ: last ما يتغيّر إلا مع فريم مرسوم */
  if (rzAt && now >= rzAt) { rzAt = 0; qPR(); resize(); skipFrame = true; }
  const fm = FM.on; if (fm) FM.begin(now, loading || !started);
  // ⏱️ الوقت الحقيقي بين فريمين (بالثواني). لازم «last = now» تنفّذ كل فريم وإلا صار كل فريم = ٠٫١ث واللعبة تسرع (فريمات÷١٠)
  // ما نسمح بوقت سالب (كان يطيّر الكاميرا بعيد)، وأقصى خطوة ٠٫١ث (لو التبويب تأخر ما تقفز الدنيا)
  let dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
  last = now; clockReal += dt; ikDt = dt; if (!VR.on) qTick(dt);
  if (!VR.phone) guidePoll();
  if (VR.on) VR.pre(dt, xrf);
  if (!paused && !guideOn && started && !manual && !(calm && calm.hold(loading)) && !(window.Pad && window.Pad.helpOn) && !(VR.phone && VR.phone.mapOn)) simulate(dt); // 📖 بطاقة الشرح توقّف كل شي
  if (G.storyTick && !paused && started) G.storyTick(dt); /* 📖 مخرج القصة */
  else if (!started) {
    // title: slow orbit around the plaza
    tNow += dt; cam.yaw += dt * 0.08; level.aNew = true; level.update(dt, player);
  }
  if (fm) FM.lap('sim');
  if (calm) calm.tick(dt, started && !paused && !guideOn && !loading);
  menuPoll(dt); padTick(dt, started && !paused && !guideOn && !VR.on && !loading); if (!G.calm) lore.tick(dt); player.animate(dt); animateNpc(dt);
  if (skin && skin.active) { skin.headS = VIS.head; skin.bodyS = VIS.body; skin.update(dt, player); }
  else if (hero && player) { // 📏 حجم البطل للشخصيات المرسومة — يرجع طبيعي وقت التعلّق والتسلّق والسحب
    const exact = player.state === 'hang' || player.state === 'climb' || player.state === 'wallup' || player.state === 'swing' || player.dragging;
    const w = exact ? 1 : VIS.body; hero.bs = hero.bs || 1; hero.bs += (w - hero.bs) * Math.min(1, dt * 8); if (Math.abs(hero.bs - w) < 1e-3) hero.bs = w;
    if (hero.body.scale.x !== hero.bs) hero.body.scale.setScalar(hero.bs); }
  if (level && level.heroFx) level.heroFx(hero.root); /* 🎬 تأثير على جسم البطل (انضغاط/لف) */
  handIK(); // بعد حركات الموديل: الكفوف توصل للرقبة/الوجه فعلاً
  scarf.mesh.visible = !(skin && skin.active) && !hero.spy;
  if (stealth.aiming || player.inLocker) { hero.root.visible = false; scarf.mesh.visible = false; trail.mesh.visible = false; }
  if (player.driving) { hero.root.visible = false; scarf.mesh.visible = false; trail.mesh.visible = false; }
  if (cam.noHero) { hero.root.visible = false; scarf.mesh.visible = false; trail.mesh.visible = false; } /* 📷 صورة بدون البطل */
  hero.root.updateMatrixWorld(true);
  const r = new V(-Math.cos(player.yaw), 0, Math.sin(player.yaw));
  scarf.update(Math.min(dt, 1 / 30), hero.scarfAnchor.getWorldPosition(tmpA), r, player.vel, tNow);
  if (hero.sword.visible) { const b = hero.sword.localToWorld(tmpA.set(0, 0, 0.2)), t = hero.sword.localToWorld(tmpB.set(0, 0, 1.05)); trail.update(b, t, player.state === 'attack' || player.state === 'slam' || player.state === 'charge', dt); } else trail.update(tmpA, tmpA, false, dt);
  sparks.update(dt); dust.update(dt); motes.update(dt);
  updateCamera(dt); if (calm && calm.on) calm.after(dt); applySwell(dt);
  { /* 🏃 وأنت مسرّع الكاميرا توسع شوي (إحساس بالسرعة) */ const want = sprint.on && Math.hypot(player.vel.x, player.vel.z) > 5.5 ? 5 : 0, nx = sprintFov + (want - sprintFov) * (1 - Math.pow(0.03, dt)); if (!VR.on && !stealth.aiming && Math.abs(nx - sprintFov) > 0.01) { camera.fov += nx - sprintFov; camera.updateProjectionMatrix(); sprintFov = nx; } }
  if (remote.on && (tvSendT -= dt) <= 0) { tvSendT = 0.35; sendTV({ hp: player.hp, max: player.maxHp, sh: $('#shards').textContent, sp: !!G.upg.spin }); sendLayout(padLayout()); }
  { if (player.onGround) blobY = player.pos.y; const hgt = Math.max(0, player.pos.y - blobY), k = Math.max(0, 1 - hgt / 4); blob.visible = k > 0.05 && !player.driving && player.state !== 'swim' && !player.inLocker && !cam.noHero; blob.position.set(player.pos.x, blobY + 0.03, player.pos.z); blob.scale.setScalar((player.prone ? 1.6 : 1) * (0.7 + 0.3 * k)); blob.material.opacity = k; }
  if (VR.on) VR.post(dt);
  sun.position.copy(player.pos).addScaledVector(lightDir, 60); sun.target.position.copy(player.pos);
  sky.position.copy(camera.position);
  if (fm) FM.lap('anim');
  if (LITE && lock30 && !xrf && !VR.on) { skipFrame = !skipFrame; if (skipFrame) return; }
  // underwater look
  const cw = G.waterAt(camera.position), uw = !!(cw && camera.position.y < cw.y1);
  scene.fog = uw ? waterFog : normalFog; $('#uw').classList.toggle('on', uw); if (sfx.ctx && uw !== sfx._uw) { sfx._uw = uw; sfx.amb(uw ? 'dive' : ambFor()); }
  if (G.crowd.on) G.crowd.render(tNow, camera);
  weather.update(dt, camera, cam.roof);
  if (fm) FM.lap('weather');
  updateDrawDist(dt); if (LITE || VR.phone) updateLiteCull(dt);
  gfxTick(dt, { lite: LITE, q: qLevel, post, hemi, sun, hero: hero && hero.root, renderer, scene, camera, sky, skyC, blob, enemies, npc, level }); /* ✨ تدريج + حافة نور البطل + (١٨٫٣) ظل التلامس والماء والسما */
  { const ad = takeAdded(scene); if (!ad || ad.length) warmNow(ad); } /* ⚡ ١٨٫٣ شي جديد انضاف (مؤثر/عدو/موديل): نجهّزه قبل ما ينرسم */
  pollWarm(renderer); holdLights(); /* 💡 عدد الأنوار ثابت = ما فيه إعادة بناء شيدرات لو نور اختفى */
  if (fm) FM.lap('gfx');
  renderFrame();
  if (fm) FM.lap('render');
  if (STREAM && now - streamLast >= 1000 / streamFps - 4) { streamLast = now; streamDraw(); }
  if (fm) FM.end();
}
rafId = requestAnimationFrame(frame);
if (/[?&]lounge(=|&|$)/.test(location.search)) import('./nw-door.js').then((m) => m.enter()).catch(() => { window.__cover = false; });

/* ---------------- debug / test hooks ---------------- */
let clockReal = 0;
window.__G = { camera, get calm() { return calm; }, get parked() { return PARK; }, get post() { return post; }, showDone: () => showDone(), skyC, renderFrame: () => renderFrame(), get clock() { return { game: tNow, real: clockReal, paused, started }; }, scene, renderer, sfx, cam, get cars() { return cars; }, get save() { return SAVE; }, get other() { return G.other; }, pickChar: (v) => pickChar(v), get mods() { return G.mods; }, wave: () => { waveNext = 0; }, get crowd() { return G.crowd; }, get net() { return net; }, get worldId() { return worldId; },
  /* 👥 تشغيل اللعبة والذهاب لعالم مع صديق (من غير القائمة). يرجع لما يخلص التحميل */
  walkTo: (id) => { if (nap.lost) return Promise.resolve(false); if (id && !WORLDS[id]) id = 'hub'; if (id && worldId !== id) nap.cold = false; /* العالم الجديد له تجهيزه ورا شاشة تحميله */ napCheck(); if (!started) { RESUME = null; $('#startBtn').click(); } else if (paused) togglePause(false); if (id && worldId !== id) setTimeout(() => goWorld(id, worldId), 60);
    return new Promise((res) => { const t0 = performance.now(), chk = () => { if (started && !loading && (!id || worldId === id)) res(true); else if (performance.now() - t0 > (loading || !started ? 80000 : 25000)) res(false); /* جوال بطيء ولسه يحمّل: ننتظره، ما نرجّعهم */ else setTimeout(chk, 150); }; setTimeout(chk, 120); }); }, get charge() { return G.charge; }, get bases() { return G.bases; }, get officers() { return G.officers; }, get weather() { return weather; }, applyWeather: () => applyWeather(), get camera() { return camera; },
  get player() { return player; }, setLite: (v) => { LITE = v; applyLite(); }, liteCull: (lvl) => { if (lvl != null) liteLvl = lvl; liteT = 0; updateLiteCull(1); return liteList.length; }, get lite() { return { on: LITE, lvl: liteLvl, lock30, fps: fpsAvg, q: qLevel, dyn: dynS, mode: qMode }; }, get skin() { return skin; }, get heroObj() { return hero; }, get skinObj() { return skin; }, handIK: () => handIK(), THREE, get stealth() { return stealth; }, updateCam: () => { player.animate(1 / 60); updateCamera(1 / 60); camera.updateMatrixWorld(true); }, get level() { return level; }, get enemies() { return enemies; }, get cam() { return cam; }, SAVE: () => SAVE,
  load: (id, from = null) => loadWorld(id, from), tp: (x, y, z, yaw = 0) => { player.spawn(new V(x, y, z), yaw); cam.yaw = yaw; scarf.init = false; },
  virt: (v) => { __virt = v; },
  manual: (v) => { manual = v; },
  // run the simulation deterministically for `sec` seconds (or until fn() is true); returns true if fn fired
  sim: (sec, fn) => { for (let t = 0; t < sec; t += 1 / 60) { simulate(1 / 60); player.animate(1 / 60); if (skin && skin.active) skin.update(1 / 60, player); handIK(); if (fn && fn()) return true; } return !fn; }, press: (k) => { vin[k]++; }, start: () => $('#startBtn').click(), setCamYaw: (y) => { cam.yaw = y; cam.lastManual = tNow + 999; },
};
initSmooth({ renderer, scene, get post() { return post; }, skyScene: () => skyC.sc, get level() { return level; }, get player() { return player; }, get enemies() { return enemies; }, get cars() { return cars; }, get crowd() { return G.crowd; }, world: () => worldId,
  quality: () => ({ mode: String(qMode), name: LITE ? 'TV ' + LITE_W[liteLvl] + 'p' : QL[qLevel].name, dyn: qMode === 'ultra' ? dynS : null, lite: LITE, ctl: qCtl.S.n, trim: fpsTrim, pend: qHeavyPending }) });
/* 🥽 الواقع الافتراضي: الزر بالإعدادات يطلع لو الجهاز يدعم (أو ?vr=1 للتجربة) */
import('./vr.js').then((m) => { VR.ctx = { THREE, renderer, scene, camera, cam, sun, vin, get scarf() { return scarf; }, LOW, say: (t) => say(t), togglePause: (v) => togglePause(v), closeGuide: () => closeGuide(), resize: () => resize(), setVirt: (v) => { __virt = v; }, frame: (t, f) => frame(t, f), stopRaf: () => cancelAnimationFrame(rafId), startRaf: () => { cancelAnimationFrame(rafId); last = performance.now(); rafId = requestAnimationFrame(frame); }, get paused() { return paused; }, get started() { return started; }, get guideOn() { return guideOn; }, get player() { return player; }, get hero() { return hero; }, get skin() { return skin; }, get level() { return level; }, menu: { active: () => activeMenu(), buttons: (m) => menuButtons(m), nav: (d) => menuNav(d), select: () => menuSelect(), back: () => menuBack() } }; m.initVR(VR, VR.ctx); window.__G.vr = VR; phoneVR(); }).catch((e) => console.warn('vr', e));
/* 🥽 نظارة الجوال (الجوال داخل نظارة بلاستيك فيها عدستين): الملف ينزل بالجوال بس */
function phoneVR() {
  if (!(Math.min(screen.width, screen.height) < 620 && 'DeviceOrientationEvent' in window && (navigator.maxTouchPoints > 0 || /[?&]vrtest/.test(location.search)))) return;
  VR.ctx.pointScale = pointScale; VR.ctx.npcPos = () => (npc && npc.root ? npc.root.position : null);
  VR.ctx.game = { get calm() { return G.calm ? calm : null; }, get calmApp() { return calm; }, stealth, sfx, enemies, get cars() { return cars; }, get worldId() { return worldId; }, get loading() { return loading; }, get fading() { return fading; }, get prompt() { return promptKind; }, get flyOK() { return !!G.flyOK(); }, get city() { return cars.list.length > 0; }, get valley() { return !!(cfg && cfg.valley); },
    get demo() { return !!G.demo; }, get cine() { return !!(level && level.cine); }, get sprint() { return sprint.on; }, get save() { return SAVE; }, names: WORLD_NAMES, allowed: (id) => allowed(id), waterAt: (p) => G.waterAt(p), go: (id) => goWorld(id, worldId), start: () => $('#startBtn').click(), headset, headCull };
  import('./phone-vr-game.js').then((m) => { VR.phoneApp = m.initPhoneVR(VR, VR.ctx); }).catch((e) => console.warn('phone-vr', e));
}
