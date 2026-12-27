// شخصيات بشرية واقعية لمساحتنا: «شخص» (وجه وشعر) + «لبس» (جسم بملابسه) يتركّبون على نفس الهيكل وقت التشغيل.
// الحركة: لقطات حركة حقيقية مصوّرة من ناس (تنفّس، وقفة، كلام، إنصات، ضحكة، مشي، تلويح، تصفيق، جلوس) هي الأساس،
// وفوقها حركة الشخصية العادية المخفية للمس والنظرات (الضمة، مسك اليد، الجلسة على الكنب والأرض، اللفتة لشريكك، تعابير الكاميرا).
// الموديلات واللقطات من مكتبة Microsoft Rocketbox (رخصة MIT، الشكر بصفحة الشروط)، محوّلة ومضغوطة بـ models/people/v3.
import * as THREE from 'three';
import { GLTFLoader } from 'gltf';
import { MeshoptDecoder } from '../saeq-albatal/lib/libs/meshopt_decoder.module.js';
import { clone as skClone } from '../saeq-albatal/lib/utils/SkeletonUtils.js';
import { applyPose, BASE } from './hero.js';

/* الأشخاص (أسماء من عندنا، وجوه شرقية، بدون غطاء راس) — t = لون البشرة عند الرقبة */
export const PEOPLE = {
  sultan: { n: 'سلطان', g: 'm', d: 'شعر قصير ولحية خفيفة', t: 'ba825d' },
  faisal: { n: 'فيصل', g: 'm', d: 'لحية كاملة', t: '996d47' },
  nawaf: { n: 'نواف', g: 'm', d: 'شعر مموّج ولحية', t: 'a3724b' },
  khalid: { n: 'خالد', g: 'm', d: 'سكسوكة', t: '936641' },
  reem: { n: 'ريم', g: 'f', d: 'شعر كيرلي غامق', t: 'cb8e5b' },
  leen: { n: 'لين', g: 'f', d: 'شعر طويل ناعم', t: 'b78259' },
  sara: { n: 'سارة', g: 'f', d: 'شعر مرفوع', t: 'c38a65' },
  jood: { n: 'جود', g: 'f', d: 'غرّة وشعر بني', t: 'c38f6c' },
};
/* اللبس: c = القسم، r = خشونة القماش (الساتان يلمع أكثر)، s = لون للزر، dc = لون القماش الأساسي (نسبة الأحمر والأخضر، والسطوع) عشان التلوين يغيّر القماش الأساسي بس ويحافظ على تفاصيله */
export const OUTFITS = {
  m_jacket: { n: 'جاكيت وجينز', g: 'm', c: 'smart', s: '#3b3f44', dc: [0.35, 0.35, 0.0465] },
  m_shirt: { n: 'قميص سماوي', b: 'قميص', g: 'm', c: 'smart', s: '#9cc4ea', dc: [0.235, 0.329, 0.3252] },
  m_sweater: { n: 'بلوفر بيج', b: 'بلوفر', g: 'm', c: 'casual', s: '#cdb894', dc: [0.431, 0.33, 0.3475] },
  m_tee: { n: 'تيشيرت بني', b: 'تيشيرت', g: 'm', c: 'casual', s: '#5a3d2c', dc: [0.542, 0.273, 0.0278] },
  m_plaid: { n: 'قميص كاروهات', g: 'm', c: 'casual', s: '#9b2a2a', dc: [0.842, 0.085, 0.0634] },
  m_thobe: { n: 'ثوب أبيض', b: 'ثوب', g: 'm', c: 'home', s: '#f1f1ee', r: 0.8, dc: [0.339, 0.335, 0.6237] },
  m_pjnavy: { n: 'بجامة كحلي', b: 'بجامة', g: 'm', c: 'home', s: '#222e52', r: 0.78, dc: [0.123, 0.212, 0.0318] },
  m_pjgrey: { n: 'بجامة رمادي', b: 'بجامة', g: 'm', c: 'home', s: '#84868c', r: 0.8, dc: [0.315, 0.326, 0.235] },
  m_lounge: { n: 'لبس بيت مريح', g: 'm', c: 'home', s: '#c4b8a4', r: 0.9, dc: [0.394, 0.342, 0.4887] },
  f_dress: { n: 'فستان بني', b: 'فستان', g: 'f', c: 'smart', s: '#6a4430', dc: [0.57, 0.263, 0.0194] },
  f_blouse: { n: 'بلوزة وتنورة', g: 'f', c: 'smart', s: '#efefea', dc: [0.346, 0.35, 0.4769] },
  f_cardigan: { n: 'كارديغان', g: 'f', c: 'casual', s: '#7a6a58', dc: [0.448, 0.329, 0.0784] },
  f_green: { n: 'بلوزة خضراء وجينز', b: 'بلوزة وجينز', g: 'f', c: 'casual', s: '#4fae7f', dc: [0.141, 0.583, 0.1681] },
  f_pjrose: { n: 'بجامة ساتان وردي', b: 'بجامة ساتان', g: 'f', c: 'home', s: '#c0848e', r: 0.42, dc: [0.513, 0.224, 0.3349] },
  f_pjnavy: { n: 'بجامة ساتان كحلي', b: 'بجامة ساتان', g: 'f', c: 'home', s: '#283258', r: 0.42, dc: [0.141, 0.211, 0.0347] },
  f_lounge: { n: 'لبس بيت ناعم', g: 'f', c: 'home', s: '#9c92a8', r: 0.9, dc: [0.329, 0.284, 0.3083] },
};
export const CATS = { smart: 'أنيق', casual: 'كاجوال', home: 'البيت والبجايم' };
export const PEOPLE_K = Object.keys(PEOPLE), OUTFITS_K = Object.keys(OUTFITS);
export const DEF_OUT = { m: 'm_jacket', f: 'f_dress' };
/* لون اللبس (القماش بس، البشرة والشعر ما يتغيرون) */
export const COLORS = {
  wine: { n: 'عنابي', h: '#7b1e2e' }, rose: { n: 'وردي ناعم', h: '#e3a2b4' }, champ: { n: 'شمبانيا', h: '#d8c29b' }, white: { n: 'أبيض', h: '#f1eee8' },
  black: { n: 'أسود', h: '#1c1c21' }, navy: { n: 'كحلي', h: '#1f2b4d' }, emerald: { n: 'زمردي', h: '#1f6250' }, lilac: { n: 'ليلكي', h: '#b7a1d8' },
};
export const COLORS_K = Object.keys(COLORS);
/* اسم اللبس مع لونه (لو اللون متغيّر نشيل لونه الأصلي من الاسم) */
export const outfitName = (po, oc) => (OUTFITS[po] ? (COLORS[oc] ? (OUTFITS[po].b || OUTFITS[po].n) + ' ' + COLORS[oc].n : OUTFITS[po].n) : '');
/* القوام: البنات (خصر أنحف وورك أعرض)، والرجال (أكتاف أعرض وخصر أنحف) */
export const FIGS = { f: ['طبيعي', 'ممشوق', 'أنثوي'], m: ['طبيعي', 'رياضي', 'عريض'] };
/* الاختيارات القديمة (قبل غرفة اللبس) تتحول لأقرب شخص ولبس */
const OLD = { m07: ['sultan', 'm_jacket'], f12: ['reem', 'f_dress'], m21: ['faisal', 'm_thobe'], f10: ['leen', 'f_cardigan'] };
export function cleanReal(o) {
  let pp = o && typeof o.pp === 'string' ? o.pp : '', po = o && typeof o.po === 'string' ? o.po : '';
  if (!PEOPLE[pp] && o && OLD[o.rb]) [pp, po] = OLD[o.rb];
  if (!PEOPLE[pp]) return { pp: '', po: '', fg: 0, oc: '', cf: 0 };
  const g = PEOPLE[pp].g; if (!OUTFITS[po] || OUTFITS[po].g !== g) po = DEF_OUT[g];
  const fg = o && Number.isInteger(o.fg) && o.fg >= 0 && o.fg <= 2 ? o.fg : 0, oc = o && typeof o.oc === 'string' && COLORS[o.oc] ? o.oc : '';
  /* cf = يلبس وجهه الخاص (الخامة نفسها تجي من جهاز صاحبها بس، lounge-myface.js) */
  return { pp, po, fg, oc, cf: o && o.cf === 1 ? 1 : 0 };
}

const V = 4, DIR = 'models/people/v3/';
const GL = {};
const glb = (f) => (GL[f] = GL[f] || new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(DIR + f + '.glb?v=' + V).catch((e) => { delete GL[f]; throw e; }));
export const preloadReal = (pp, po) => Promise.all([glb('p_' + pp), glb('o_' + po)]);

/* البشرة بجسم اللبس: الخامة فيها قناع للبشرة (قناة الشفافية) ومضبوطة على لون مرجعي (200,145,108 = سطوع 0.356)، ونلوّنها بلون بشرة الشخص */
/* البشرة بلون الشخص نفسه: نأخذ من الخامة تفاصيل خفيفة بس (الخامة من شخص ثاني، وتفاوتها يطلع بقع وخطوط على الرقبة والصدر)
   all = 1 لقطعة الرقبة والصدر (كلها بشرة)، وإلا قناع البشرة بقناة الشفافية */
function skinTint(m, skin, all, cloth) {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uSkin = { value: skin }; sh.uniforms.uCloth = { value: cloth ? cloth.c : new THREE.Vector4(1, 1, 1, 0) }; sh.uniforms.uDom = { value: cloth ? cloth.d : new THREE.Vector3(0.33, 0.33, 0.1) };
    sh.fragmentShader = 'uniform vec3 uSkin;\nuniform vec4 uCloth;\nuniform vec3 uDom;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\n float nwSk = 0.0;').replace('#include <map_fragment>', `#include <map_fragment>
#ifdef USE_MAP
 { float l = dot(sampledDiffuseColor.rgb, vec3(0.299, 0.587, 0.114)); vec3 sk = uSkin * pow(clamp(l / 0.356, 0.55, 1.5), 0.35);
   nwSk = ${all ? '1.0' : 'sampledDiffuseColor.a'};
   /* لون اللبس: بس النقاط القريبة من لون القماش الأساسي (اللون والسطوع)، ونحافظ على ظلاله وتفاصيله.
      الجينز تحت البلوزة والجوارب والأزرار تبقى على لونها. الغامق لونه أقل ثبات فنسمح له بفرق أكبر */
   if (uCloth.w > 0.0) { vec3 t = sampledDiffuseColor.rgb; vec2 ch = t.rg / max(t.r + t.g + t.b, 1e-4); float rl = l / uDom.z;
     float tol = mix(0.16, 0.09, smoothstep(0.004, 0.03, l)), dc = length(ch - uDom.xy);
     float w = (1.0 - smoothstep(tol, tol * 1.8, dc)) * smoothstep(0.12, 0.3, rl) * (1.0 - smoothstep(3.5, 6.0, rl));
     diffuseColor.rgb = mix(diffuseColor.rgb, min(uCloth.rgb * pow(rl, 0.85), vec3(1.0)) * diffuse, (1.0 - nwSk) * w); }
   diffuseColor.rgb = mix(diffuseColor.rgb, sk * diffuse, nwSk); }
#endif`)
      /* الجلد ناعم: بدون تفاصيل خامة الإضاءة، وضوء خفيف من داخل الجلد يخفف حدود القطع */
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n vec3 nwN0 = normal;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize(mix(normal, nwN0, nwSk));')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * 0.09 * nwSk;');
  };
  m.customProgramCacheKey = () => 'nwRealSkin4' + (all ? 'A' : 'M');
}
/* لمسة الجمال على خامة الراس (كل الأشخاص بنفس ترتيب الخامة): الشعر مطفي بدل لمعة البلاستيك، والعيون تلمع،
   والبنات: بشرة أنعم ودافية، شفايف وردية بلمعة خفيفة، وحمرة خدود هادية */
function beautyHead(m0, f) {
  const m = m0.clone(); if (f) m.normalScale.set(0.55, 0.55);
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uF = { value: f ? 1 : 0 };
    sh.fragmentShader = 'uniform float uF;\n' + sh.fragmentShader
      .replace('void main() {', 'void main() {\n float nwHair = 0.0, nwLip = 0.0, nwEye = 0.0;')
      .replace('#include <map_fragment>', `#include <map_fragment>
#ifdef USE_MAP
 {
  vec2 q = vMapUv; float l = dot(sampledDiffuseColor.rgb, vec3(0.299, 0.587, 0.114));
  float box = step(q.x, 0.36) * step(0.6, q.y);
  nwHair = (1.0 - smoothstep(0.1, 0.2, l)) * (1.0 - box);
  nwEye = 1.0 - smoothstep(0.05, 0.08, length(q - vec2(0.262, 0.935)));
  nwLip = 1.0 - smoothstep(0.55, 1.0, length((q - vec2(0.498, 0.407)) / vec2(0.046, 0.019)));
  float blush = 1.0 - smoothstep(0.3, 1.0, min(length((q - vec2(0.405, 0.372)) / vec2(0.05, 0.04)), length((q - vec2(0.591, 0.372)) / vec2(0.05, 0.04))));
  diffuseColor.rgb *= mix(1.0, 1.22, nwHair);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.14, 0.8, 0.86), nwLip * 0.8 * uF);
  diffuseColor.rgb *= mix(vec3(1.0), vec3(1.05, 0.95, 0.96), blush * uF);
 }
#endif`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
 roughnessFactor = mix(roughnessFactor, 0.55, uF * (1.0 - nwHair));
 roughnessFactor = mix(roughnessFactor, 0.88, nwHair);
 roughnessFactor = mix(roughnessFactor, 0.3, nwLip * uF);
 roughnessFactor = mix(roughnessFactor, 0.05, nwEye);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
 totalEmissiveRadiance += diffuseColor.rgb * 0.05 * uF * (1.0 - nwHair) * (1.0 - nwEye);`);
  };
  m.customProgramCacheKey = () => 'nwHead1';
  return m;
}
/* الشعر: أنعم ومطفي شوي (لمعة البلاستيك تبيّن أنه كروت) */
function hairMat(m0) { const m = m0.clone(); m.roughness = Math.max(m.roughness, 0.72); m.metalness = 0; return m; }
/* القوام: نحرّك نقاط جسم اللبس بوضعه الأصلي، بقدر أوزانها على عظام الجذع والحوض (الذراعين ما تتأثر).
   البنات: خصر أنحف، ورك أعرض وأدور شوي. الرجال: صدر وأكتاف أعرض، خصر أنحف */
const TORSO = ['Bip01_Pelvis', 'Bip01_Spine', 'Bip01_Spine1', 'Bip01_Spine2', 'Bip01_Spine3', 'Bip01_L_Thigh', 'Bip01_R_Thigh', 'Bip01_L_Clavicle', 'Bip01_R_Clavicle', 'Bip01_Neck'];
function shapeBody(mesh, g, k) {
  if (!k) return null;
  const geo = mesh.geometry.clone(); mesh.geometry = geo;
  const sk = mesh.skeleton, B = sk.bones, inv = mesh.bindMatrix.clone().invert(), _m4 = new THREE.Matrix4();
  const at = (n) => { const i = B.findIndex((b) => b.name === n); return i < 0 ? null : new THREE.Vector3().setFromMatrixPosition(_m4.copy(sk.boneInverses[i]).invert()).applyMatrix4(inv); };
  const pel = at('Bip01_Pelvis'), sp1 = at('Bip01_Spine1'), sp2 = at('Bip01_Spine2'), nk = at('Bip01_Neck'), lt = at('Bip01_L_Thigh'), rt = at('Bip01_R_Thigh');
  if (!pel || !sp1 || !sp2 || !nk || !lt || !rt) return geo;
  const up = nk.clone().sub(pel).normalize(), L = nk.distanceTo(pel), side = lt.clone().sub(rt); side.addScaledVector(up, -side.dot(up)).normalize(); const fwd = new THREE.Vector3().crossVectors(up, side);
  const P = geo.attributes.position, SI = geo.attributes.skinIndex, SW = geo.attributes.skinWeight, tb = new Set(TORSO.map((n) => B.findIndex((b) => b.name === n)).filter((i) => i >= 0));
  const sp = at('Bip01_Spine') || sp1, v = new THREE.Vector3(), d = new THREE.Vector3();
  /* الارتفاعات من العظام: الخصر فوق عظمة الظهر الأولى بشوي، الورك عند الحوض، الصدر تحت عظمة الظهر الثالثة */
  const hW = sp.clone().sub(pel).dot(up) + 0.06 * L, hH = lt.clone().sub(pel).dot(up) - 0.03 * L, hB = sp2.clone().sub(pel).dot(up) - 0.07 * L, hC = sp2.clone().sub(pel).dot(up) + 0.12 * L;
  /* الأمام: الجهة اللي فيها الصدر أبرز */
  let fz = 0; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).sub(pel); const h = v.dot(up); if (Math.abs(h - hB) < 0.05 * L) fz += v.dot(fwd); } if (fz < 0) fwd.negate();
  const bell = (h, c, w) => Math.exp(-((h - c) * (h - c)) / (2 * w * w));
  for (let i = 0; i < P.count; i++) {
    let t = 0; for (let q = 0; q < 4; q++) if (tb.has(SI.getComponent(i, q))) t += SW.getComponent(i, q); if (t < 0.02) continue;
    v.fromBufferAttribute(P, i); d.copy(v).sub(pel); const h = d.dot(up), x = d.dot(side), z = d.dot(fwd);
    const ax = Math.max(0, Math.min(1, h / Math.max(1e-6, sp2.clone().sub(pel).dot(up)))); const cx = 0, cz = (sp1.clone().sub(pel).dot(fwd)) * ax;
    let sx = 0, sz = 0;
    if (g === 'f') { const w = bell(h, hW, 0.085 * L), hp = bell(h, hH, 0.1 * L) * (h < hW ? 1 : 0.3), bb = bell(h, hB, 0.06 * L); sx = (-0.09 * w + 0.055 * hp) * k; sz = (-0.06 * w + (z - cz < 0 ? 0.05 * hp : 0.035 * bb)) * k; }
    else { const w = bell(h, hW, 0.1 * L), ch = bell(h, hC + 0.04 * L, 0.13 * L); sx = (-0.05 * w + 0.055 * ch) * k; sz = (-0.04 * w + 0.03 * ch) * k; }
    v.addScaledVector(side, (x - cx) * sx * t).addScaledVector(fwd, (z - cz) * sz * t); P.setXYZ(i, v.x, v.y, v.z);
  }
  P.needsUpdate = true; geo.computeBoundingSphere(); return geo;
}
/* نسخة خامة تحتفظ بتلوين البشرة (نظارة الواقع الافتراضي تنسخ الخامات) */
export function cloneMat(m) {
  const c = m.clone();
  if (Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile')) { c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; }
  return c;
}
/* نركّب الشخص على اللبس: نفس هيكل العظام (Bip01) لكل الرجال ولكل النساء، فالراس يركب على رقبة اللبس بالضبط */
export async function composeReal(pp, po, opt) {
  const fg = opt && opt.fg ? opt.fg : 0, oc = opt && COLORS[opt.oc] ? opt.oc : '', face = opt && opt.face && opt.face.base === pp && opt.face.tex ? opt.face : null;
  const [P, O] = await preloadReal(pp, po);
  const obj = skClone(O.scene); obj.name = 'real';
  const bones = {}; let body = null, chest = null;
  obj.traverse((o) => { if (o.isBone) bones[o.name] = o; if (o.isSkinnedMesh) { if (/_body$/.test(o.name)) body = o; else if (/_chest$/.test(o.name)) chest = o; } });
  const host = (body || chest).parent, sc = new THREE.Color('#' + PEOPLE[pp].t), skin = new THREE.Vector3(sc.r, sc.g, sc.b), mats = [], skels = [], geos = [];
  let cloth = null; if (oc && OUTFITS[po].dc) { const c = new THREE.Color(COLORS[oc].h), d = OUTFITS[po].dc; cloth = { c: new THREE.Vector4(c.r, c.g, c.b, 1), d: new THREE.Vector3(d[0], d[1], d[2]) }; }
  if (body) { const m = body.material.clone(); m.roughness = OUTFITS[po].r || 0.85; skinTint(m, skin, false, cloth); body.material = m; mats.push(m); skels.push(body.skeleton); const sg = shapeBody(body, PEOPLE[pp].g, [0, 0.8, 1.5][fg] || 0); if (sg) geos.push(sg); }
  if (chest) { const m = chest.material.clone(); m.color.setRGB(1, 1, 1); skinTint(m, skin, true); m.roughness = PEOPLE[pp].g === 'f' ? 0.6 : 0.7; m.polygonOffset = true; m.polygonOffsetFactor = 2; m.polygonOffsetUnits = 2; chest.material = m; mats.push(m); skels.push(chest.skeleton); }
  P.scene.traverse((s) => {
    if (!s.isSkinnedMesh) return;
    const mt = /_head$/.test(s.name) ? beautyHead(s.material, PEOPLE[pp].g === 'f') : /_lash$/.test(s.name) ? hairMat(s.material) : s.material; if (mt !== s.material) mats.push(mt);
    /* الوجه الخاص: نفس قالب الراس، بس خامة وجهه (الخامة مشتركة ومحفوظة، ما تنحذف مع الخامة) */
    if (face && /_head$/.test(s.name)) { mt.map = face.tex; mt.needsUpdate = true; }
    const sm = new THREE.SkinnedMesh(s.geometry, mt); sm.name = s.name; sm.position.copy(s.position); sm.quaternion.copy(s.quaternion); sm.scale.copy(s.scale);
    const sk = new THREE.Skeleton(s.skeleton.bones.map((b) => bones[b.name] || bones.Bip01_Head), s.skeleton.boneInverses.map((m) => m.clone()));
    host.add(sm); sm.bind(sk, s.bindMatrix.clone()); if (s.morphTargetDictionary) sm.updateMorphTargets(); skels.push(sk);
  });
  return { obj, mats, skels, geos, g: PEOPLE[pp].g };
}

/* لقطات الحركة الحقيقية (لكل جنس ملف واحد) */
const MO = {};
export const loadMotion = (g) => (MO[g] = MO[g] || glb('mo_' + g).then((x) => Object.fromEntries(x.animations.map((c) => [c.name, c]))).catch((e) => { delete MO[g]; throw e; }));
/* سرعة المشي الأصلية بكل لقطة (متر/ثانية) */
const SPD = { m: { walk: 1.012, slow: 0.821, stroll: 0.693 }, f: { walk: 1.214, slow: 0.887, stroll: 0.926 } };
const GROUP = { idle: ['idle1', 'idle2', 'idle3', 'idle4', 'idle5'], extra: ['look', 'hair', 'stretch'], talk: ['talk1', 'talk2', 'talk3', 'talk4'], listen: ['listen1', 'listen2'], sit: ['sit1', 'sit2', 'sit3'], laugh: ['laugh1', 'laugh2'], wave: ['wave'], walk: ['walk'] };
const pick = (a, not) => { const b = a.length > 1 ? a.filter((x) => x !== not) : a; return b[(Math.random() * b.length) | 0]; };

/* عظام الشخصية العادية ← عظام الشخص الحقيقي (الأب قبل الابن)، وكل عظمة بأي مجموعة (للخلط بين الحركة الحقيقية واللمس) */
const MAP = [['hips', 'Bip01_Pelvis', 'leg'], ['spine', 'Bip01_Spine', 'sp'], ['chest', 'Bip01_Spine2', 'sp'], ['neck', 'Bip01_Neck', 'hd'], ['head', 'Bip01_Head', 'hd'],
  ['shL', 'Bip01_L_UpperArm', 'aL'], ['elL', 'Bip01_L_Forearm', 'aL'], ['handL', 'Bip01_L_Hand', 'aL'], ['shR', 'Bip01_R_UpperArm', 'aR'], ['elR', 'Bip01_R_Forearm', 'aR'], ['handR', 'Bip01_R_Hand', 'aR'],
  ['thL', 'Bip01_L_Thigh', 'leg'], ['knL', 'Bip01_L_Calf', 'leg'], ['ftL', 'Bip01_L_Foot', 'leg'], ['thR', 'Bip01_R_Thigh', 'leg'], ['knR', 'Bip01_R_Calf', 'leg'], ['ftR', 'Bip01_R_Foot', 'leg'],
  ['eyeL', 'Bip01_LEye', 'eye'], ['eyeR', 'Bip01_REye', 'eye']];
/* الأطراف نعدّلها بالبداية عشان تكون نازلة مستقيمة مثل وقفة الشخصية العادية (الموديل جاي بوقفة A) */
const ALIGN = [['Bip01_L_UpperArm', 'Bip01_L_Forearm', 'shL', 'elL'], ['Bip01_L_Forearm', 'Bip01_L_Hand', 'elL', 'handL'], ['Bip01_R_UpperArm', 'Bip01_R_Forearm', 'shR', 'elR'], ['Bip01_R_Forearm', 'Bip01_R_Hand', 'elR', 'handR'],
  ['Bip01_L_Thigh', 'Bip01_L_Calf', 'thL', 'knL'], ['Bip01_L_Calf', 'Bip01_L_Foot', 'knL', 'ftL'], ['Bip01_R_Thigh', 'Bip01_R_Calf', 'thR', 'knR'], ['Bip01_R_Calf', 'Bip01_R_Foot', 'knR', 'ftR']];
const FINGERS = /^Bip01_[LR]_Finger([1-4])([12]?)$/;
/* انحناء الأصابع وهي مرتاحة (قبل ما توصل الحركة الحقيقية) */
const CURL = [0, 0.16, 0.22, 0.26, 0.32], SEG = { '': 0.8, 1: 1.1, 2: 0.9 };
const ZERO = Object.fromEntries(Object.keys(BASE).map((k) => [k, 0]));
const _ri = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _qi = new THREE.Quaternion(), _qc = new THREE.Quaternion(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _m = new THREE.Matrix4(), _s = new THREE.Vector3();
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x), ease = (k, dt) => 1 - Math.exp(-k * dt);
const _dl = new THREE.Vector3(), _bk = new THREE.Vector3(), _tg = new THREE.Vector3(), _nb = new THREE.Vector3(), _rA = new THREE.Quaternion(), _qn = new THREE.Quaternion(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _x0 = new THREE.Vector3(), _x1 = new THREE.Vector3(), _d1 = new THREE.Vector3(), _d2 = new THREE.Vector3();
const _r0 = new THREE.Quaternion(), _r1 = new THREE.Quaternion(), _r2 = new THREE.Quaternion(), _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _qp = new THREE.Quaternion(), _qo = new THREE.Quaternion(), _qo2 = new THREE.Quaternion();
const acs = (x) => Math.acos(x < -1 ? -1 : x > 1 ? 1 : x), wq = (o, out) => { o.updateWorldMatrix(true, false); return o.getWorldQuaternion(out); };
/* ذراع بعظمتين: الكف (نقطة ثابتة باليد) يوصل للهدف، والكوع ينثني بنفس اتجاهه الحالي (أو لورا لو الذراع مفرودة) */
function ik2(A, B, palm, t, back, w) {
  A.getWorldPosition(_a); B.getWorldPosition(_b); palm(_c);
  const lab = _a.distanceTo(_b), lcb = _b.distanceTo(_c); if (lab < 1e-4 || lcb < 1e-4) return;
  const lat = Math.min(Math.max(_a.distanceTo(t), 0.02), lab + lcb - 0.002);
  _d1.subVectors(_c, _a).normalize(); _d2.subVectors(_b, _a).normalize();
  const ac_ab0 = acs(_d1.dot(_d2)), ba_bc0 = acs(_nb.copy(_d2).negate().dot(_x0.subVectors(_c, _b).normalize())), ac_at0 = acs(_d1.dot(_x1.subVectors(t, _a).normalize()));
  const ac_ab1 = acs((lcb * lcb - lab * lab - lat * lat) / (-2 * lab * lat)), ba_bc1 = acs((lat * lat - lab * lab - lcb * lcb) / (-2 * lab * lcb));
  _x0.crossVectors(_d1, _d2); if (_x0.lengthSq() < 1e-8) _x0.crossVectors(_d1, _d2.addScaledVector(back, 0.2).normalize()); _x0.normalize();
  _x1.crossVectors(_d1, _x1.subVectors(t, _a)); const ok1 = _x1.lengthSq() > 1e-10; if (ok1) _x1.normalize();
  _r0.setFromAxisAngle(_x0, ac_ab1 - ac_ab0); _r1.setFromAxisAngle(_x0, ba_bc1 - ba_bc0); if (ok1) _r2.setFromAxisAngle(_x1, ac_at0); else _r2.identity();
  _qo.copy(A.quaternion); _qo2.copy(B.quaternion);
  wq(A, _qa); wq(B, _qb); wq(A.parent, _qp);
  const rA = _rA.copy(_r2).multiply(_r0); _qa.premultiply(rA); A.quaternion.copy(_qp.invert().multiply(_qa)); A.updateMatrixWorld(true);
  _qb.premultiply(_r1).premultiply(rA); wq(A, _qa); B.quaternion.copy(_qa.invert().multiply(_qb));
  if (w < 0.999) { _qn.copy(A.quaternion); A.quaternion.slerpQuaternions(_qo, _qn, w); A.updateMatrixWorld(true); _qn.copy(B.quaternion); B.quaternion.slerpQuaternions(_qo2, _qn, w); }
  A.updateMatrixWorld(true);
}

export class RealBody {
  /* c = نتيجة composeReal (لكل شخصية نسختها)، h = الشخصية العادية المخفية، F = وجهها */
  constructor(c, h, F) {
    this.h = h; this.F = F; this.obj = c.obj; this.mats = c.mats; this.skels = c.skels; this.geos = c.geos || []; this.g = c.g;
    this.bones = {}; this.obj.traverse((o) => { if (o.isBone) this.bones[o.name] = o; if (o.isMesh) { o.frustumCulled = false; o.castShadow = false; o.receiveShadow = false; if (o.morphTargetDictionary) this.head = o;
      /* الشعر: حواف أنعم مع التنعيم (MSAA) */
      if (/_lash$/.test(o.name) && o.material.alphaTest > 0) o.material.alphaToCoverage = true; } });
    this.src = { ...h, eyeL: F.eyes[0], eyeR: F.eyes[1] };
    this.map = MAP.filter(([a, b]) => this.src[a] && this.bones[b]).map(([a, b, grp]) => ({ s: this.src[a], b: this.bones[b], grp, qs: new THREE.Quaternion(), qt: new THREE.Quaternion() }));
    this.pel = this.bones.Bip01_Pelvis; this.root = this.obj.getObjectByName('Bip01') || null;
    const D = this.head ? this.head.morphTargetDictionary : {};
    this.M = Object.fromEntries(Object.keys(D).map((k) => [k, D[k]]));
    h.root.add(this.obj);
    this.rest();
    /* نخفي الشخصية العادية بالطبقات (مو visible لأن كودها يغيّر visible كل فريم) */
    this.hid = []; h.root.traverse((o) => { if (o.isMesh && !this.isMine(o)) { this.hid.push(o); o.layers.set(7); } });
    this.t = 0; this.W = { leg: 1, sp: 1, hd: 1, aL: 1, aR: 1, eye: 1 }; this.mix = null; this.gy = 0; this.talkT = 0; this.listenT = 0;
    loadMotion(this.g).then((C) => { if (!this.gone) this.motion(C); }).catch(() => {});
  }
  isMine(o) { for (let p = o; p; p = p.parent) if (p === this.obj) return true; return false; }
  /* الوقفة المرجعية للاثنين: العادية بكل الزوايا صفر، والحقيقية بعد ما نعدّل أطرافها */
  rest() {
    const h = this.h, save = { ...h.cur };
    const keep = ['neck', 'head', 'hips', 'spine', 'chest', 'body'].map((k) => [k, h[k].rotation.clone(), h[k].position.clone()]);
    const ey = this.src.eyeL.rotation.clone(), ey2 = this.src.eyeR.rotation.clone();
    applyPose(h, ZERO); h.neck.rotation.set(0, 0, 0); h.head.rotation.set(0, 0, 0); h.body.position.x = 0; this.src.eyeL.rotation.set(0, 0, 0); this.src.eyeR.rotation.set(0, 0, 0);
    h.root.updateMatrixWorld(true);
    const rq = (o, out) => { o.updateWorldMatrix(true, false); _m.copy(h.root.matrixWorld).invert().multiply(o.matrixWorld); _m.decompose(_v, out, _s); return _v; };
    const rp = (o) => { o.updateWorldMatrix(true, false); return _v2.setFromMatrixPosition(o.matrixWorld).applyMatrix4(_m.copy(h.root.matrixWorld).invert()).clone(); };
    for (const m of this.map) rq(m.s, m.qs);
    this.hip0 = rp(h.hips);
    this.obj.updateMatrixWorld(true);
    /* ارتفاع الكاحل وهو واقف (عشان نثبّت الرجلين على الأرض مع الحركة الحقيقية) */
    const fl = this.bones.Bip01_L_Foot, fr = this.bones.Bip01_R_Foot; this.ank0 = fl && fr ? Math.min(rp(fl).y, rp(fr).y) : 0.08;
    for (const [b, c, sa, sb] of ALIGN) {
      const B = this.bones[b], C = this.bones[c]; if (!B || !C) continue;
      const want = rp(this.src[sb]).sub(rp(this.src[sa])).normalize(), cur = rp(C).sub(rp(B)).normalize();
      _q.setFromUnitVectors(cur, want); rq(B, _q2); _q2.premultiply(_q);
      rq(B.parent, _qi); B.quaternion.copy(_qi.invert().multiply(_q2)); B.updateMatrixWorld(true);
    }
    for (const n in this.bones) { const f = FINGERS.exec(n); if (f) { const b = this.bones[n]; b.rotateZ(CURL[+f[1]] * SEG[f[2]]); b.updateMatrixWorld(true); } }
    for (const m of this.map) rq(m.b, m.qt);
    this.pel0 = this.pel.position.clone(); this.pelW0 = rp(this.pel); this.k = this.pelW0.y / Math.max(0.3, this.hip0.y);
    h.cur = save; applyPose(h, save);
    for (const [k, r, p] of keep) { h[k].rotation.copy(r); h[k].position.copy(p); }
    this.src.eyeL.rotation.copy(ey); this.src.eyeR.rotation.copy(ey2); h.root.updateMatrixWorld(true);
  }
  /* الحركة الحقيقية جاهزة: خلّاط لقطات، ونحفظ وضعية اللقطة كل فريم (الخلاط ما يكتب القيمة إذا ما تغيّرت، فنرجّعها قبل كل تحديث) */
  motion(C) {
    this.C = C; this.mix = new THREE.AnimationMixer(this.obj); this.acts = {}; this.cur = null; this.curK = ''; this.grp = ''; this.left = 0;
    const names = new Set(); for (const k in C) for (const t of C[k].tracks) names.add(t.name.split('.')[0]);
    this.anim = [...names].map((n) => this.bones[n]).filter(Boolean); this.svQ = this.anim.map((b) => b.quaternion.clone());
    this.svP = this.root ? this.root.position.clone() : null;
  }
  act(k) {
    let a = this.acts[k]; if (a) return a;
    if (!this.C[k]) return null;
    a = this.acts[k] = this.mix.clipAction(this.C[k]); return a;
  }
  /* نختار المجموعة (وقفة، كلام، إنصات، مشي، جلوس، ضحكة، تلويح) ونبدّل باللقطة بتلاشي ناعم */
  drive(dt, av) {
    const L = av.L, mate = L ? (L.me === av ? L.other : L.me) : null, g = av.gest;
    const talking = !av.muted && (av.level || 0) > 0.06, mt = mate && !mate.muted && (mate.level || 0) > 0.06;
    this.talkT = talking ? Math.min(2, this.talkT + dt) : Math.max(-1.5, Math.min(0, this.talkT) - dt);
    this.listenT = mt ? Math.min(2, this.listenT + dt) : Math.max(-2, Math.min(0, this.listenT) - dt);
    const sit = !!av.sit || !!av.floor, spd = av.spd || 0;
    let grp = sit ? 'sit' : spd > 0.22 ? 'walk' : (av.laughW || 0) > 0.35 ? 'laugh' : g && g.k === 'wave' ? 'wave' : this.talkT > 0.35 ? 'talk' : this.listenT > 0.6 ? 'listen' : 'idle';
    if (grp === 'idle' && this.grp === 'extra' && this.left > 0) grp = 'extra';
    const fade = grp === 'walk' || this.grp === 'walk' ? 0.28 : grp === 'sit' || this.grp === 'sit' ? 0.6 : 0.45;
    this.left -= dt;
    if (grp !== this.grp || (this.left <= 0 && grp !== 'walk' && grp !== 'wave')) {
      let k = pick(GROUP[grp] || GROUP.idle, this.curK);
      /* بين لقطات الوقفة: أحياناً يلتفت حوله أو يرتّب شعره أو يتمطّى */
      if (grp === 'idle' && this.grp === 'idle' && Math.random() < 0.22) { grp = 'extra'; k = pick(GROUP.extra.filter((x) => this.C[x])); }
      if (grp === 'laugh' && (av.laughW || 0) > 0.85 && this.C.laugh2) k = 'laugh2';
      const a = this.act(k);
      if (a) {
        a.reset(); a.enabled = true; a.setEffectiveWeight(1); a.setEffectiveTimeScale(1);
        if (grp === 'wave') { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; } else a.setLoop(THREE.LoopRepeat, Infinity);
        if (grp !== 'wave' && grp !== 'walk' && grp !== 'extra') a.time = Math.random() * Math.min(3, a.getClip().duration * 0.5);
        if (this.cur && this.cur !== a) a.crossFadeFrom(this.cur, fade, true); else a.fadeIn(fade);
        a.play(); this.cur = a; this.curK = k; this.left = grp === 'extra' ? a.getClip().duration - 0.6 : grp === 'idle' ? 5 + Math.random() * 7 : grp === 'talk' || grp === 'listen' || grp === 'sit' || grp === 'laugh' ? 8 + Math.random() * 6 : 99;
      }
      this.grp = grp;
    }
    /* المشي: نسرّع أو نبطّئ اللقطة على سرعته الحقيقية عشان الرجل ما تزحلق */
    if (this.grp === 'walk' && this.cur) this.cur.setEffectiveTimeScale(Math.min(2.4, Math.max(0.55, spd / SPD[this.g].walk)));
    /* كم ناخذ من حركة اللمس (الشخصية العادية) لكل مجموعة عظام */
    const hug = av.hugW || 0, hold = av.holdW || 0, fl = av.life ? av.life.floorW || 0 : 0, hk = g && g.k === 'heart' ? clamp01(g.t / 0.35) * clamp01((g.d - g.t) / 0.45) : 0;
    const vrMe = L && L.vr && L.vr.on && L.me === av;
    const sitW = av.sit ? 1 : 0, hs = L && L.me === av ? L.holdSideM : L && L.holdSideO;
    const T = { leg: Math.max(sitW, fl, hug * 0.35), sp: Math.max(sitW * 0.8, fl, hug), hd: vrMe ? 1 : this.grp === 'walk' ? 0.55 : 0.8, aL: Math.max(fl, hug, hk, hold * (hs === 'R' ? 0 : 1)), aR: Math.max(fl, hug, hk, hold * (hs === 'L' ? 0 : 1)), eye: 1 };
    for (const k in T) this.W[k] += (T[k] - this.W[k]) * ease(k === 'hd' ? 4 : 7, dt);
  }
  /* كل فريم بعد ما الشخصية العادية تخلص حركتها ولمسها */
  update(dt, av, ctx) {
    const h = this.h; this.t += dt;
    if (ctx && av.L) { if (av.L.me === av) av.L.holdSideM = ctx.holdSide; else av.L.holdSideO = ctx.holdSide; }
    const mix = this.mix;
    if (mix) {
      for (let i = 0; i < this.anim.length; i++) this.anim[i].quaternion.copy(this.svQ[i]);
      if (this.svP) this.root.position.copy(this.svP);
      this.drive(dt, av); mix.update(dt);
      for (let i = 0; i < this.anim.length; i++) this.svQ[i].copy(this.anim[i].quaternion);
      if (this.svP) this.svP.copy(this.root.position);
    }
    h.root.updateMatrixWorld(true);
    const ri = _ri.copy(h.root.matrixWorld).invert();
    const rq = (o, out) => { _m.multiplyMatrices(ri, o.matrixWorld); _m.decompose(_v, out, _s); return out; };
    /* الرجلين على الأرض: لقطات الحركة لهيكل قريب من هيكلنا بس مو نفسه، فنرفع أو ننزل الجسم كله لين الكاحل الأوطى يلمس مكانه */
    if (mix && this.root && this.W.leg < 0.99) {
      this.obj.updateMatrixWorld(true);
      const yl = _v3.setFromMatrixPosition(this.bones.Bip01_L_Foot.matrixWorld).applyMatrix4(ri).y, yr = _v3.setFromMatrixPosition(this.bones.Bip01_R_Foot.matrixWorld).applyMatrix4(ri).y;
      const want = this.ank0 - Math.min(yl, yr); this.gy += (Math.max(-0.12, Math.min(0.12, want)) - this.gy) * ease(8, dt);
      this.root.parent.getWorldScale(_s); const hs = h.root.getWorldScale(_v3).y;
      this.root.position.y += (this.gy * (1 - this.W.leg)) * hs / Math.max(1e-6, _s.y); this.root.updateMatrixWorld(true);
    }
    /* الورك: نفس إزاحة ورك العادية (مضبوطة على طول الحقيقي) */
    const hp = _v2.setFromMatrixPosition(h.hips.matrixWorld).applyMatrix4(ri);
    for (const m of this.map) {
      const B = m.b, w = mix ? this.W[m.grp] : 1; if (w < 0.002 && B !== this.pel) continue;
      if (mix) _qc.copy(B.quaternion);
      rq(m.s, _q); _q.multiply(_qi.copy(m.qs).invert());
      _q.multiply(m.qt);
      B.parent.updateWorldMatrix(true, false); rq(B.parent, _q2);
      B.quaternion.copy(_q2.invert().multiply(_q));
      if (mix && w < 0.999) B.quaternion.slerpQuaternions(_qc, _q2.copy(B.quaternion), w);
      if (B === this.pel) {
        const P = B.parent; P.updateWorldMatrix(true, false);
        _v.copy(this.pelW0).addScaledVector(hp.sub(this.hip0), this.k).applyMatrix4(h.root.matrixWorld); P.worldToLocal(_v);
        if (mix) B.position.lerpVectors(this.pel0, _v, w); else B.position.copy(_v);
      }
      B.updateMatrixWorld(true);
    }
    /* اللمس: كف الحقيقي يوصل لنفس مكان كف العادية (مسك اليد، الضمة، القلب، الجلسة على الأرض) — والضحكة بالحركة الحقيقية لو موجودة */
    const g = av.gest, hk = g && g.k === 'heart' ? clamp01(g.t / 0.35) * clamp01((g.d - g.t) / 0.45) : 0;
    const cw = clamp01(Math.max(av.holdW || 0, av.hugW || 0, hk, mix ? 0 : (av.laughW || 0) * 0.9, av.life.floorW || 0));
    if (cw > 0.01) {
      const selfK = clamp01(1 - Math.max(av.holdW || 0, av.hugW || 0) * 1.5);
      if (selfK > 0) { this.bones.Bip01_Spine2.getWorldPosition(_dl); _dl.sub(h.chest.getWorldPosition(_x0)); }
      for (const sd of ['L', 'R']) {
        const aw = mix ? this.W['a' + sd] : 1; if (aw < 0.02) continue;
        const hand = this.bones['Bip01_' + sd + '_Hand'], kn = this.bones['Bip01_' + sd + '_Finger2']; _bk.set(-Math.sin(av.yaw), 0, -Math.cos(av.yaw)); this.src['hand' + sd].getWorldPosition(_tg);
        if (selfK > 0) _tg.addScaledVector(_dl, selfK);
        if (hk > 0) _tg.y -= 0.06 * hk * selfK;
        ik2(this.bones['Bip01_' + sd + '_UpperArm'], this.bones['Bip01_' + sd + '_Forearm'], (o) => { hand.getWorldPosition(o); if (kn) o.lerp(kn.getWorldPosition(_x1), 0.6); return o; }, _tg, _bk, cw * aw);
      }
    }
    this.face(dt, av);
  }
  /* الوجه من حالة الشخصية العادية: رمش، ضحكة، ابتسامة، كلام، حواجب، وتعابيرك من الكاميرا */
  face(dt, av) {
    const H = this.head; if (!H) return;
    const L = av.life, I = H.morphTargetInfluences, M = this.M, E = L.ex, xw = L.exW || 0;
    const set = (n, v) => { const i = M[n]; if (i !== undefined) I[i] = clamp01(v); };
    const lw = av.laughW || 0, sm = L.smile || 0, jaw = L.jaw || 0, joy = L.joy || 0, bl = L.bl || 0, br = L.brow || 0;
    const talk = av.muted ? 0 : clamp01((av.level - 0.02) * 8);
    /* ابتسامة هادية (زوايا الفم والخدود) — والضحكة ابتسامة عريضة والسنون تبان */
    const soft = sm * (1 - lw);
    set('AK_09_EyeBlinkLeft', bl + lw * 0.12); set('AK_10_EyeBlinkRight', bl + lw * 0.12);
    set('AK_19_EyeSquintLeft', lw * 0.45 + sm * 0.3 + joy * 0.2 + E[11] * xw * 0.6); set('AK_20_EyeSquintRight', lw * 0.45 + sm * 0.3 + joy * 0.2 + E[11] * xw * 0.6);
    set('AU_12_LipCornerPuller', soft * 0.9 + lw * 0.45); set('AU_06_CheekRaiser', sm * 0.6 + lw * 0.6);
    set('HB_07_MouthSmile', lw * 0.8); set('AK_44_MouthSmileLeft', sm * 0.3); set('AK_45_MouthSmileRight', sm * 0.3);
    set('AK_07_CheekSquintLeft', lw * 0.5 + sm * 0.25); set('AK_08_CheekSquintRight', lw * 0.5 + sm * 0.25);
    set('AK_25_JawOpen', jaw * (0.55 - lw * 0.25)); set('AU_25_LipsPart', Math.min(1, jaw * 2) * 0.5);
    set('AK_34_MouthLowerDownLeft', jaw * 0.15 * (1 - lw)); set('AK_35_MouthLowerDownRight', jaw * 0.15 * (1 - lw));
    /* أشكال الفم وهو يتكلم (آ، إي، أو) تتبدل مع الصوت عشان ما يكون فتح وسكر بس */
    const t = this.t, vw = talk * (1 - lw);
    set('AA_VI_10_aa', vw * jaw * (0.5 + 0.5 * Math.sin(t * 8.7)) * 0.6); set('AA_VI_11_E', vw * (0.5 + 0.5 * Math.sin(t * 6.1 + 2)) * 0.35); set('AA_VI_13_O', vw * (0.5 + 0.5 * Math.sin(t * 4.3 + 4)) * 0.3);
    set('AK_03_BrowInnerUp', br * 0.45 + E[3] * xw * 0.9 + lw * 0.2); set('AK_04_BrowOuterUpLeft', br * 0.35 + E[3] * xw * 0.8 + lw * 0.25); set('AK_05_BrowOuterUpRight', br * 0.35 + E[3] * xw * 0.8 + lw * 0.25);
    set('AK_01_BrowDownLeft', E[4] * xw); set('AK_02_BrowDownRight', E[4] * xw);
    set('AK_38_MouthPucker', E[10] * xw); set('AK_32_MouthFunnel', E[10] * xw * 0.35);
  }
  dispose() {
    this.gone = true;
    for (const o of this.hid) o.layers.set(0);
    if (this.mix) { this.mix.stopAllAction(); this.mix.uncacheRoot(this.obj); this.mix = null; }
    this.obj.removeFromParent();
    /* الهندسة والخامات الأصلية مشتركة مع القالب؛ نمسح بس نسخنا */
    for (const m of this.mats) m.dispose();
    for (const s of this.skels) s.dispose();
    for (const g of this.geos) g.dispose();
  }
}
