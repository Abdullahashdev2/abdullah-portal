// شخصيات بشرية واقعية لمساحتنا: «شخص» (وجه وشعر) + «لبس» (جسم بملابسه) يتركّبون على نفس الهيكل وقت التشغيل.
// الحركة: لقطات حركة حقيقية مصوّرة من ناس (تنفّس، وقفة، كلام، إنصات، ضحكة، مشي، تلويح، تصفيق، جلوس) هي الأساس،
// وفوقها حركة الشخصية العادية المخفية للمس والنظرات (الضمة، مسك اليد، الجلسة على الكنب والأرض، اللفتة لشريكك، تعابير الكاميرا).
// الموديلات واللقطات من مكتبة Microsoft Rocketbox (رخصة MIT، الشكر بصفحة الشروط)، محوّلة ومضغوطة بـ models/people/v3.
import * as THREE from 'three';
import { BED_TOP } from './lounge-presence.js';
import { crown, stitch, hairFrame, hairUniforms, hairVert, hairMat, hairSet, HAIR_FP, HAIR_LIT } from './lounge-hair.js';
import { GLTFLoader } from 'gltf';
import { MeshoptDecoder } from '../saeq-albatal/lib/libs/meshopt_decoder.module.js';
import { clone as skClone } from '../saeq-albatal/lib/utils/SkeletonUtils.js';
import { applyPose, BASE } from './hero.js';
import { Vol, SEG_I } from './lounge-contact.js';
import { carPose, nestBody, nestHands, sunPose, sunArms } from './lounge-seat.js';
import { carPt, CAR_K, WHEEL, LIE_T } from '../shared/villa/villa.js';
import { PART, UP, LOW, WIDE, FUN, PUC, VO, VE, VA } from '../shared/lips/lips.js';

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
  lamar: { n: 'لمار', g: 'f', d: 'شعر بني طويل مموّج', t: 'c18c6e', hi: 1 },
  ghala: { n: 'غلا', g: 'f', d: 'شعر أسود وغرّة', t: 'bd8567', hi: 1 },
  noor: { n: 'نور', g: 'f', d: 'شعر غامق للكتف', t: 'c38c6d', hi: 1 },
  dana: { n: 'دانة', g: 'f', d: 'شعر بخصل عسلية', t: 'b78667', hi: 1 },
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
  f_cardigan: { n: 'كارديغان', g: 'f', c: 'casual', s: '#7a6a58', lo: 1, dc: [0.448, 0.329, 0.0784] },
  f_green: { n: 'بلوزة خضراء وجينز', b: 'بلوزة وجينز', g: 'f', c: 'casual', s: '#4fae7f', dc: [0.141, 0.583, 0.1681] },
  f_pjrose: { n: 'بجامة ساتان وردي', b: 'بجامة ساتان', g: 'f', c: 'home', lo: 2, s: '#c0848e', r: 0.42, dc: [0.513, 0.224, 0.3349] },
  f_pjnavy: { n: 'بجامة ساتان كحلي', b: 'بجامة ساتان', g: 'f', c: 'home', lo: 2, s: '#283258', r: 0.42, dc: [0.141, 0.211, 0.0347] },
  f_lounge: { n: 'لبس بيت ناعم', g: 'f', c: 'home', lo: 2, s: '#9c92a8', r: 0.9, dc: [0.329, 0.284, 0.3083] },
  /* فساتين السهرة: نفس جسم الفستان (m)، وخامة ساتان لكل قصّة (tx)، والرجول ناعمة بكعب (legs) */
  f_gown_off: { n: 'فستان أسود بكتوف مكشوفة', b: 'فستان بكتوف مكشوفة', g: 'f', c: 'eve', s: '#18171b', r: 0.36, m: 'o_f_dress', lg: 'o_f_party', tx: 'f_gown_off', legs: 1, dc: [0.312, 0.284, 0.0049] },
  f_gown_one: { n: 'فستان عنابي بكتف واحد', b: 'فستان بكتف واحد', g: 'f', c: 'eve', s: '#701626', r: 0.36, m: 'o_f_dress', lg: 'o_f_party', tx: 'f_gown_one', legs: 1, dc: [0.896, 0.024, 0.0489] },
  f_gown_halter: { n: 'فستان زمردي بربطة رقبة', b: 'فستان بربطة رقبة', g: 'f', c: 'eve', s: '#165c4a', r: 0.36, m: 'o_f_dress', lg: 'o_f_party', tx: 'f_gown_halter', legs: 1, dc: [0.026, 0.603, 0.0667] },
  f_gown_straps: { n: 'فستان شمبانيا بحمّالات', b: 'فستان بحمّالات', g: 'f', c: 'eve', s: '#d6be96', r: 0.36, m: 'o_f_dress', lg: 'o_f_party', tx: 'f_gown_straps', legs: 1, dc: [0.472, 0.33, 0.3571] },
  f_gown_boat: { n: 'فستان كحلي بأكمام', b: 'فستان بأكمام', g: 'f', c: 'eve', s: '#1c284e', r: 0.38, m: 'o_f_dress', lg: 'o_f_party', tx: 'f_gown_boat', legs: 1, dc: [0.079, 0.172, 0.0188] },
  /* لبس البحر (sw): جذع وورك من جسم ضيّق اللبس (o_f_green)، والرجول والأقدام الحقيقية من فوق الفخذ (lg)، ملتحمة على سطح واحد */
  f_bikini: { n: 'بكيني مرجاني', b: 'بكيني', g: 'f', c: 'sea', s: '#ba3a46', r: 0.5, m: 'o_f_green', lg: 'o_f_party', tx: 'f_bikini', cx: 'f_green_chest_sw', sw: 1, rf: 'o_f_dress', ov: 'f_beach', dc: [0.838, 0.065, 0.1786] },
  /* فستان بحر فوق البكيني: تلبسه أو تخلعه (un = اللي تحته) */
  f_beach: { n: 'فستان بحر أبيض', b: 'فستان بحر', g: 'f', c: 'sea', s: '#ece6d8', r: 0.82, m: 'o_f_dress', lg: 'o_f_party', tx: 'f_beach', legs: 1, un: 'f_bikini', dc: [0.362, 0.341, 0.4336] },
  f_swim: { n: 'مايوه كحلي قطعة وحدة', b: 'مايوه قطعة وحدة', g: 'f', c: 'sea', s: '#1e2c56', r: 0.5, m: 'o_f_green', lg: 'o_f_party', tx: 'f_swim', cx: 'f_green_chest_sw1', sw: 1, rf: 'o_f_dress', dc: [0.074, 0.172, 0.0254] },
};
export const CATS = { smart: 'أنيق', eve: 'سهرة', casual: 'كاجوال', home: 'البيت والبجايم', sea: 'البحر' };
/* الإكسسوار (للبنات): قلب ذهبي وردي على سلسال فضي، حجر ألماس، سلسال ذهب */
export const JEWEL = ['بدون', 'قلب وردي', 'ألماسة', 'سلسال ذهب'];
/* طول فستان السهرة: نقص الطرف من تحت (ارتفاع الحافة كنسبة بين الركبة والورك) */
export const LENS = ['فوق الركبة', 'قصير', 'أقصر'];
const LEN_T = [0, 0.33, 0.43];
export const PEOPLE_K = Object.keys(PEOPLE), OUTFITS_K = Object.keys(OUTFITS);
export const DEF_OUT = { m: 'm_jacket', f: 'f_dress' };
/* لون اللبس (القماش بس، البشرة والشعر ما يتغيرون) */
export const COLORS = {
  wine: { n: 'عنابي', h: '#7b1e2e' }, rose: { n: 'وردي ناعم', h: '#e3a2b4' }, champ: { n: 'شمبانيا', h: '#d8c29b' }, white: { n: 'أبيض', h: '#f1eee8' },
  black: { n: 'أسود', h: '#1c1c21' }, navy: { n: 'كحلي', h: '#1f2b4d' }, emerald: { n: 'زمردي', h: '#1f6250' }, lilac: { n: 'ليلكي', h: '#b7a1d8' },
  red: { n: 'أحمر', h: '#a3121f' }, gold: { n: 'ذهبي', h: '#c9a24a' }, silver: { n: 'فضي', h: '#b9bdc6' }, royal: { n: 'أزرق ملكي', h: '#1d3f9e' },
};
export const COLORS_K = Object.keys(COLORS);
/* اسم اللبس مع لونه (لو اللون متغيّر نشيل لونه الأصلي من الاسم) */
/* فستان فوق البكيني: اللبس البديل (يلبسه فوقه أو يخلعه) واسم الزر */
export const overSwap = (po) => { const O = OUTFITS[po]; return !O ? null : O.un && OUTFITS[O.un] ? { po: O.un, n: '👙 شيل فستان البحر — يبان البكيني' } : O.ov && OUTFITS[O.ov] ? { po: O.ov, n: '👗 البس فستان البحر فوقه' } : null; };
/* مكان الكف فوق عظم الركبة بالجلسة على الأرض (متر): لفوق، ولورا على الفخذ */
const LAP_Y = 0.09, LAP_B = 0.02, _lA = new THREE.Vector3(), _lB = new THREE.Vector3(), _lC = new THREE.Vector3(), _lD = new THREE.Vector3(), _lQ = new THREE.Quaternion(), _lP = new THREE.Quaternion(), _lR = new THREE.Quaternion(), _l0 = new THREE.Quaternion();
/* نلف عظمة بإحداثيات العالم */
export const turnW = (b, q) => { b.parent.getWorldQuaternion(_lP); b.getWorldQuaternion(_lR); b.quaternion.copy(_lP.invert().multiply(q).multiply(_lR)); b.updateMatrixWorld(true); };
export const outfitName = (po, oc) => (OUTFITS[po] ? (COLORS[oc] ? (OUTFITS[po].b || OUTFITS[po].n) + ' ' + COLORS[oc].n : OUTFITS[po].n) : '');
/* القوام: البنات (خصر أنحف وورك أعرض)، والرجال (أكتاف أعرض وخصر أنحف) */
export const FIGS = { f: ['طبيعي', 'ممشوق', 'أنثوي', 'منحني'], m: ['طبيعي', 'رياضي', 'عريض'] };
const FIG_K = { f: [0, 0.8, 1.5, 2.1], m: [0, 0.8, 1.5] };
/* الاختيارات القديمة (قبل غرفة اللبس) تتحول لأقرب شخص ولبس */
const OLD = { m07: ['sultan', 'm_jacket'], f12: ['reem', 'f_dress'], m21: ['faisal', 'm_thobe'], f10: ['leen', 'f_cardigan'] };
export function cleanReal(o) {
  let pp = o && typeof o.pp === 'string' ? o.pp : '', po = o && typeof o.po === 'string' ? o.po : '';
  if (!PEOPLE[pp] && o && OLD[o.rb]) [pp, po] = OLD[o.rb];
  if (!PEOPLE[pp]) return { pp: '', po: '', fg: 0, oc: '', cf: 0, jw: 0, ln: 0, fb: 0 };
  const g = PEOPLE[pp].g; if (!OUTFITS[po] || OUTFITS[po].g !== g) po = DEF_OUT[g];
  const fg = o && Number.isInteger(o.fg) && o.fg >= 0 && o.fg < FIGS[PEOPLE[pp].g].length ? o.fg : 0, oc = o && typeof o.oc === 'string' && COLORS[o.oc] ? o.oc : '';
  /* cf = يلبس وجهه الخاص (الخامة نفسها تجي من جهاز صاحبها بس، lounge-myface.js) */
  return { pp, po, fg, oc, cf: o && o.cf === 1 ? 1 : 0, jw: g === 'f' && o && Number.isInteger(o.jw) && o.jw >= 0 && o.jw < JEWEL.length ? o.jw : 0, ln: OUTFITS[po].legs && o && Number.isInteger(o.ln) && o.ln >= 0 && o.ln < LENS.length ? o.ln : 0, fb: (OUTFITS[po].sw || OUTFITS[po].un) && o && o.fb === 1 ? 1 : 0 };
}

const V = 5, DIR = 'models/people/v3/';
const GL = {}, VF = { o_m_jacket: 6, f_gown_one: 6 };
const glb = (f) => (GL[f] = GL[f] || new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(DIR + f + '.glb?v=' + (VF[f] || V)).catch((e) => { delete GL[f]; throw e; }));
/* خامة قصّة الفستان (مشتركة بين كل اللي يلبسونها، ما تنحذف) */
/* رقم نسخة الخامات لحالها (عامل الخدمة يحفظ ملفات models للأبد) */
const TX = {}, TXV = 5;
const txLoad = (f) => (TX[f] = TX[f] || new THREE.TextureLoader().loadAsync(DIR + 'tx/' + f + '.webp?v=' + (VF[f] || TXV)).then((t) => { t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }).catch((e) => { delete TX[f]; throw e; }));
export const preloadReal = (pp, po) => { const O = OUTFITS[po] || {}; return Promise.all([glb('p_' + pp), glb(O.m || 'o_' + po), O.tx ? txLoad(O.tx) : null, O.lg ? glb(O.lg) : null, O.lg ? txLoad('f_legs') : null, O.cx ? txLoad(O.cx) : null, O.rf ? glb(O.rf) : null]); };

/* البشرة بجسم اللبس: الخامة فيها قناع للبشرة (قناة الشفافية) ومضبوطة على لون مرجعي (200,145,108 = سطوع 0.356)، ونلوّنها بلون بشرة الشخص */
/* البشرة بلون الشخص نفسه: نأخذ من الخامة تفاصيل خفيفة بس (الخامة من شخص ثاني، وتفاوتها يطلع بقع وخطوط على الرقبة والصدر)
   all = 1 لقطعة الرقبة والصدر (كلها بشرة)، وإلا قناع البشرة بقناة الشفافية */
/* «القماش الواقعي» بلبس البحر (اختياري): ظل ناعم على الجلد تحت حافة القماش، وحافة أفتح شوي على القماش نفسه (سماكته)،
   ولمعة قماش السباحة على الأطراف. حافة القماش من قناع الجلد بالخامة، مقروء ناعم من الطبقة الأصغر للخامة */
/* حافة القماش بلبس البحر: قناع الجلد بالخامة عريض وناعم، والرسم يقصّه عند النص بدقة الشاشة، فالحافة ناعمة من قريب بدون درجات.
   الجلد اللي جنب الحافة ياخذ درجة لونه من الجلد اللي بعدها بشوي (باتجاه الجلد)، لأن لون الخامة عند الحافة نفسها لون القماش */
const NW_SDF = ` float nwA = sampledDiffuseColor.a; vec2 nwDx = dFdx(vMapUv), nwDy = dFdy(vMapUv), nwG = vec2(dFdx(nwA), dFdy(nwA));
   vec2 nwN = nwG / max(length(nwG), 1e-6), nwU = nwN.x * nwDx + nwN.y * nwDy; vec2 nwUv = vMapUv + nwU * (4.5 / 1024.0) / max(length(nwU), 1e-7);
   lk = mix(dot(texture2D(map, nwUv).rgb, vec3(0.299, 0.587, 0.114)), l, smoothstep(0.86, 0.985, nwA));`;
const FAB_GLSL = ` { float nwB1 = texture2D(map, vMapUv, 1.5).a, nwB2 = texture2D(map, vMapUv, 3.0).a, nwFa = 1.0 - nwSk;
   diffuseColor.rgb *= 1.0 - 0.3 * nwSk * (1.0 - smoothstep(0.6, 0.985, nwB2));
   diffuseColor.rgb *= 1.0 - 0.24 * nwFa * smoothstep(0.06, 0.4, nwB1);
   diffuseColor.rgb *= 1.0 + 0.08 * nwFa * (1.0 - smoothstep(0.0, 0.3, nwB2)); }`;
const FAB_SHEEN = '\n totalEmissiveRadiance += diffuseColor.rgb * (1.0 - nwSk) * 0.3 * pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0);';
/* إطار الصدر من العظام (بمكان القطعة نفسها): النص، فوق، قدّام، ومركز الصدر */
function bustFrame(mesh) {
  const sk = mesh && mesh.skeleton; if (!sk) return null; const B = sk.bones, inv = mesh.bindMatrix.clone().invert(), m4 = new THREE.Matrix4();
  const at = (n) => { const i = B.findIndex((b) => b.name === n); return i < 0 ? null : new THREE.Vector3().setFromMatrixPosition(m4.copy(sk.boneInverses[i]).invert()).applyMatrix4(inv); };
  const pel = at('Bip01_Pelvis'), sp2 = at('Bip01_Spine2'), nk = at('Bip01_Neck'), lt = at('Bip01_L_Thigh'), rt = at('Bip01_R_Thigh'); if (!pel || !sp2 || !nk || !lt || !rt) return null;
  const up = nk.clone().sub(pel), L = up.length(); if (L < 1e-6) return null; up.divideScalar(L);
  const side = lt.clone().sub(rt); side.addScaledVector(up, -side.dot(up)).normalize(); const fwd = new THREE.Vector3().crossVectors(up, side);
  const hB = sp2.clone().sub(pel).dot(up) - 0.07 * L, P = mesh.geometry.attributes.position, v = new THREE.Vector3(); let fz = 0;
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).sub(pel); if (Math.abs(v.dot(up) - hB) < 0.05 * L) fz += v.dot(fwd); } if (fz < 0) fwd.negate();
  /* جدار الصدر (تحت الصدر وفوقه، بالنص وعلى بعد ١٢٪): منه يطلع شكل الصدر الجديد. القيم بوحدة طول الجذع */
  const hc = hB + 0.012 * L, mx = [-1, -1, -1, -1];
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).sub(pel); const x = Math.abs(v.dot(side)) / L, h = (v.dot(up) - hc) / L, z = v.dot(fwd) / L; if (z <= 0) continue;
    const c = x < 0.025 ? 0 : Math.abs(x - 0.12) < 0.02 ? 1 : -1; if (c < 0) continue; if (h > 0.12 && h < 0.17) mx[c] = Math.max(mx[c], z); else if (h > -0.3 && h < -0.17) mx[2 + c] = Math.max(mx[2 + c], z); }
  const zu = mx[0] > 0 ? mx[0] : 0.165, zd = mx[2] > 0 ? mx[2] : 0.205, cl = (a, lo, hi) => Math.min(hi, Math.max(lo, a));
  const cal = { hu: 0.145, hd: -0.235, zu, zd, au: cl(mx[1] > 0 ? (zu - mx[1]) / 0.0144 : 0.3, -0.5, 1.5), ad: cl(mx[3] > 0 ? (zd - mx[3]) / 0.0144 : 1.3, 0, 2.5) };
  return { o: pel, x: side, u: up, f: fwd, h: hc, L, k: 1, a: new THREE.Vector4(0.15, 0, 0, 0), cal };
}
/* قمة كل صدر (أبرز نقطة، بعد شكل القوام): حدود الصدر تنحسب حولها */
function bustApex(bf, mesh) {
  const P = mesh.geometry.attributes.position, v = new THREE.Vector3(); let za = -1, xa = 0.15, ha = 0;
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).sub(bf.o); const x = Math.abs(v.dot(bf.x)) / bf.L, h = (v.dot(bf.u) - bf.h) / bf.L, z = v.dot(bf.f) / bf.L; if (x > 0.07 && x < 0.25 && h > -0.08 && h < 0.1 && z > za) { za = z; xa = x; ha = h; } }
  if (za > 0) bf.a.set(xa, ha, 0, 0);
}
function frameTo(bf, M) {
  const m3 = new THREE.Matrix3().setFromMatrix4(M), x = bf.x.clone().applyMatrix3(m3), sc = x.length();
  return { o: bf.o.clone().applyMatrix4(M), x: x.divideScalar(sc), u: bf.u.clone().applyMatrix3(m3).normalize(), f: bf.f.clone().applyMatrix3(m3).normalize(), h: bf.h * sc, L: bf.L * sc, k: bf.k, a: bf.a };
}
/* خط الصدر: بين الصدرين خط رفيع وظل ناعم حوله، وسطح الجلد ينزل له من الجهتين (على الجلد بس، مو على القماش) */
const CLV_V = 'uniform vec3 uBO;\nuniform vec3 uBX;\nuniform vec3 uBU;\nuniform vec3 uBF;\nuniform vec2 uBH;\nvarying vec4 vNwB;\nvarying vec3 vNwS;\nvarying vec3 vNwU;\n';
const CLV_F = ` { float ax = abs(vNwB.x), bh = vNwB.y; nwBx = vNwB.x;
   nwCl = uBk * nwSk * smoothstep(0.15, 0.45, vNwB.w) * step(0.0, vNwB.z) * smoothstep(-0.1, -0.045, bh) * (1.0 - smoothstep(-0.015, 0.075, bh));
   diffuseColor.rgb *= 1.0 - nwCl * (0.26 * exp(-ax * ax / 2.6e-5) + 0.1 * exp(-ax * ax / 6.0e-4)); }
 /* حدود الصدر: ظل ناعم على انثناءة تحت كل صدر، والنص التحتي يدوّر (السطح يميل لتحت بالتدريج). على الجلد وأخف على القماش */
 { float dx = abs(vNwB.x) - uBA.x, dy = vNwB.y - uBA.y, s = length(vec2(dx / (dx < 0.0 ? 0.12 : 0.15), dy / (dy > 0.0 ? 0.17 : 0.105)));
   float wl = smoothstep(0.1, 0.6, -dy / max(length(vec2(dx, dy)), 1e-4)), fm = uBk * smoothstep(0.15, 0.45, vNwB.w) * step(0.0, vNwB.z) * mix(0.6, 1.0, nwSk);
   float fold = exp(-(s - 1.0) * (s - 1.0) / 0.0045) * wl, occ = smoothstep(0.55, 1.0, s) * (1.0 - smoothstep(1.0, 1.1, s)) * wl;
   nwBl = fm * smoothstep(0.35, 1.0, s) * (1.0 - smoothstep(0.98, 1.08, s)) * wl;
   diffuseColor.rgb *= 1.0 - fm * (0.2 * fold + 0.1 * occ); }`;
/* جلد حقيقي: الضو يدخل الجلد شوي ويطلع دافي (أحمر خفيف) عند حد الظل. نفس الشي للوجه والجسم، فيبانون جلد واحد */
const NW_SSS = () => THREE.ShaderChunk.lights_physical_pars_fragment.replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',
  'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );\n { float nwNL = dot( geometryNormal, directLight.direction ), nwWr = saturate( ( nwNL + 0.45 ) / 1.45 ) - saturate( nwNL );\n  reflectedLight.directDiffuse += nwSss * nwWr * directLight.color * BRDF_Lambert( material.diffuseColor ) * uScat; }');
/* لون الضو اللي يطلع من داخل الجلد حسب درجة البشرة: الفاتحة يطلع منها أحمر واضح، والأسمر أهدى وأدفى (مو أحمر) */
function scatOf(skin) { const l = skin.x * 0.299 + skin.y * 0.587 + skin.z * 0.114, t = Math.min(1, Math.max(0, (l - 0.15) / 0.25)), m = 1 - t * t * (3 - 2 * t); return new THREE.Vector3(1.25 - 0.25 * m, 0.5 + 0.12 * m, 0.36 + 0.14 * m); }
/* ضوين من ورا (يمين ويسار) يرسمون حدود الجسم مثل إضاءة التصوير: لون وقوة لكل مكان (setPlace)، مشترك بين كل الشخصيات. على الشخصيات بس، فما يزيد حساب المكان */
export const RIM = { value: new THREE.Vector3() };
/* مسام وتفاصيل الجلد الدقيقة: خامة صغيرة تتكرر، تنرسم بالكود (ما فيه ملف). تبان من قريب وتختفي بالتدريج من بعيد */
let PORE = null;
function poreTex() {
  if (PORE) return PORE;
  const N = 256, h = new Float32Array(N * N); let sd = 20261230;
  const rnd = () => { sd = (sd + 0x6d2b79f5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const W = (i) => ((i % N) + N) % N;
  for (const [cells, amp] of [[16, 0.3], [48, 0.14]]) {
    const g = new Float32Array(cells * cells); for (let i = 0; i < g.length; i++) g[i] = rnd() * 2 - 1;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const fx = (x / N) * cells, fy = (y / N) * cells, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      const G = (a, b) => g[(b % cells) * cells + (a % cells)]; h[y * N + x] += amp * ((G(x0, y0) * (1 - sx) + G(x0 + 1, y0) * sx) * (1 - sy) + (G(x0, y0 + 1) * (1 - sx) + G(x0 + 1, y0 + 1) * sx) * sy); }
  }
  for (let i = 0; i < 1100; i++) { const cx = rnd() * N, cy = rnd() * N, r = 1.2 + rnd() * 1.6, d = 0.5 + rnd() * 0.5, e = Math.ceil(r * 3);
    for (let dy = -e; dy <= e; dy++) for (let dx = -e; dx <= e; dx++) { const x = W(Math.floor(cx) + dx), y = W(Math.floor(cy) + dy), q = (dx * dx + dy * dy) / (r * r); h[y * N + x] -= d * Math.exp(-q); } }
  const D = new Uint8Array(N * N * 4), k = 0.9;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, nx = -(h[y * N + W(x + 1)] - h[y * N + W(x - 1)]) * k, ny = -(h[W(y + 1) * N + x] - h[W(y - 1) * N + x]) * k, il = 1 / Math.hypot(nx, ny, 1);
    D[i * 4] = Math.round((nx * il * 0.5 + 0.5) * 255); D[i * 4 + 1] = Math.round((ny * il * 0.5 + 0.5) * 255); D[i * 4 + 2] = Math.round((il * 0.5 + 0.5) * 255); D[i * 4 + 3] = Math.round(Math.min(1, Math.max(0, 0.5 - h[i] * 0.4)) * 255); }
  const T = new THREE.DataTexture(D, N, N, THREE.RGBAFormat); T.wrapS = T.wrapT = THREE.RepeatWrapping; T.magFilter = THREE.LinearFilter; T.minFilter = THREE.LinearMipmapLinearFilter; T.generateMipmaps = true; T.anisotropy = 4; T.needsUpdate = true;
  return (PORE = T);
}
/* كم مرة تتكرر خامة المسام على الخامة (UV) عشان كل تكرار يغطي ٤ سم من الجلد الحقيقي: أطوال أضلاع المثلثات بمكانها الحقيقي بعد العظام (بالمتر) مقابل طولها بالخامة */
const _pA = new THREE.Vector3(), _pB = new THREE.Vector3();
function poreScale(s) {
  const g = s.geometry, P = g.attributes.position, T = g.attributes.uv; if (!P || !T || !s.skeleton) return 0;
  for (const b of s.skeleton.bones) b.updateWorldMatrix(true, false); s.updateWorldMatrix(true, false);
  const I = g.index, nt = Math.floor((I ? I.count : P.count) / 3), st = Math.max(1, Math.floor(nt / 400)), r = [];
  for (let t = 0; t < nt; t += st) { const a = I ? I.getX(t * 3) : t * 3, b = I ? I.getX(t * 3 + 1) : t * 3 + 1, l2 = Math.hypot(T.getX(a) - T.getX(b), T.getY(a) - T.getY(b));
    if (!(l2 > 1e-7)) continue; s.getVertexPosition(a, _pA).applyMatrix4(s.matrixWorld); s.getVertexPosition(b, _pB).applyMatrix4(s.matrixWorld); const l3 = _pA.distanceTo(_pB); if (l3 > 0 && l3 < 0.5) r.push(l3 / l2); }
  if (r.length < 20) return 0; r.sort((x, y) => x - y); const v = r[r.length >> 1] / 0.04; return v > 1 && v < 2000 ? v : 0;
}
/* القياس يصير أول ما تنرسم القطعة (بمكانها وحجمها النهائي)، مرة وحدة بس */
function poreLater(s, m) {
  const u = m.userData.uPS || (m.userData.uPS = { value: 0 }), f0 = s.onBeforeRender;
  s.onBeforeRender = function (...a) { s.onBeforeRender = f0; u.value = poreScale(s); return f0.apply(this, a); };
}
/* اتجاه الخامة على السطح من فرق النقاط (بدون tangent بالملف) */
const NW_TBN = `mat3 nwTBN(vec3 p, vec3 n, vec2 uv) { vec3 q0 = dFdx(p), q1 = dFdy(p); vec2 s0 = dFdx(uv), s1 = dFdy(uv); vec3 a = cross(q1, n), b = cross(n, q0);
 vec3 T = a * s0.x + b * s1.x, B = a * s0.y + b * s1.y; float d = max(dot(T, T), dot(B, B)); float sc = d == 0.0 ? 0.0 : inversesqrt(d); return mat3(T * sc, B * sc, n); }
`;
const NW_PORE_U = 'uniform vec3 uRim;\nuniform sampler2D uPore;\nuniform float uPoreS;\nuniform vec3 uScat;\n' + NW_TBN;
/* مسام: نورمال الجلد يتغير شوي، والخشونة أعلى شوي داخل المسام. ضو الحدود من ورا (يسار أقوى من يمين)، ملوّن بلون السطح */
const NW_PORE_N = `
#ifdef USE_MAP
 { mat3 nwT = nwTBN(-vViewPosition, normal, vMapUv * uPoreS); normal = normalize(mix(normal, nwT * vec3(nwPt.xy * 2.0 - 1.0, 1.0), nwPw)); }
#endif`;
const NW_RIM = (w) => `
 { vec3 nwV = normalize(vViewPosition); float nwFr = 1.0 - saturate(dot(normal, nwV)); nwFr *= nwFr * nwFr;
   float nwRm = nwFr * (saturate(dot(normal, vec3(-0.799, 0.449, -0.4))) + 0.65 * saturate(dot(normal, vec3(0.865, 0.204, -0.458))));
   totalEmissiveRadiance += uRim * nwRm * (diffuseColor.rgb * 0.9 + 0.03)${w}; }`;
const NW_PORE_R = (w) => `
#ifdef USE_MAP
 nwPw = (${w}) * step(0.001, uPoreS) * (1.0 - smoothstep(1.2, 3.0, length(vViewPosition))); nwPt = texture2D(uPore, vMapUv * uPoreS);
 roughnessFactor = clamp(roughnessFactor + (nwPt.a - 0.5) * 0.16 * nwPw, 0.0, 1.0);
#endif`;
/* لون جلد الجسم من الوجه الخاص نفسه: متوسط لون خامته (بالخطي) تحت الفك مباشرة، قبل ما يبدأ تدرّج الرقبة، ومعه شوي من الخدود.
   فالرقبة والصدر والذراعين يكملون نفس الجلد، بدل لون ثابت من الملف يختلف عن لون الوجه */
const SKC = new Map();
function skinOfFace(face, g) {
  if (SKC.has(face.id)) return SKC.get(face.id);
  let out = null;
  try {
    const img = face.tex && face.tex.image, uv = g.attributes.uv, Y = g.attributes.nwY; if (!img || !uv || !Y) return null;
    const W = 256, cv = document.createElement('canvas'); cv.width = W; cv.height = W; const x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, W, W);
    const D = x.getImageData(0, 0, W, W).data, lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
    const nk = [0, 0, 0, 0], ck = [0, 0, 0, 0];
    for (let i = 0; i < uv.count; i++) {
      const y = Y.getX(i), u = uv.getX(i), v = uv.getY(i), cheek = Math.min(Math.hypot((u - 0.405) / 0.05, (v - 0.372) / 0.04), Math.hypot((u - 0.591) / 0.05, (v - 0.372) / 0.04)) < 1.6;
      const A = y > -0.3 && y < 0.05 ? nk : cheek ? ck : null; if (!A) continue;
      const k = (Math.min(W - 1, (v * W) | 0) * W + Math.min(W - 1, (u * W) | 0)) * 4, r = lin(D[k]), gg = lin(D[k + 1]), b = lin(D[k + 2]);
      if (r * 0.299 + gg * 0.587 + b * 0.114 < 0.03 || r < b) continue;
      A[0] += r; A[1] += gg; A[2] += b; A[3]++;
    }
    if (nk[3] > 20) { out = new THREE.Vector3(nk[0], nk[1], nk[2]).divideScalar(nk[3]); if (ck[3] > 20) out.lerp(new THREE.Vector3(ck[0], ck[1], ck[2]).divideScalar(ck[3]), 0.25); }
  } catch (e) { out = null; }
  if (SKC.size > 8) SKC.clear(); SKC.set(face.id, out); return out;
}
/* سطوع جلد الجسم عند أسفل الرقبة (من خامته نفسها، بالخطي): طرف قطعة الراس ينتهي على نفس السطوع، فما يبان خط بينهم */
const NLC = new Map();
function neckLum(body, lo = -0.9, hi = 0.25, rm = 1.3, def = 0.356) {
  const map = body && body.material && body.material.map, img = map && map.image, g = body && body.geometry; if (!img || !g || !g.attributes.uv) return def;
  const key = g.uuid + '|' + map.uuid + '|' + lo + '|' + hi; if (NLC.has(key)) return NLC.get(key);
  let out = def;
  try {
    const sk = body.skeleton, B = sk.bones, i = B.findIndex((b) => b.name === 'Bip01_Neck'), j = B.findIndex((b) => b.name === 'Bip01_Head'); if (i < 0 || j < 0) throw 0;
    const inv = body.bindMatrix.clone().invert(), m4 = new THREE.Matrix4(), at = (k) => new THREE.Vector3().setFromMatrixPosition(m4.copy(sk.boneInverses[k]).invert()).applyMatrix4(inv);
    const nk = at(i), up = at(j).sub(nk), L = up.length(); up.divideScalar(L);
    const W = 256, cv = document.createElement('canvas'); cv.width = W; cv.height = W; const x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, W, W);
    const D = x.getImageData(0, 0, W, W).data, P = g.attributes.position, uv = g.attributes.uv, v = new THREE.Vector3(), fy = map.flipY, lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
    let sum = 0, n = 0;
    for (let k = 0; k < P.count; k++) {
      v.fromBufferAttribute(P, k).sub(nk); const h = v.dot(up) / L; if (h > hi || h < lo || v.length() > rm * L) continue;
      let u = uv.getX(k), w = uv.getY(k); u -= Math.floor(u); w -= Math.floor(w); if (fy) w = 1 - w;
      const q = (Math.min(W - 1, (w * W) | 0) * W + Math.min(W - 1, (u * W) | 0)) * 4; if (D[q + 3] < 200) continue;
      sum += lin(D[q]) * 0.299 + lin(D[q + 1]) * 0.587 + lin(D[q + 2]) * 0.114; n++;
    }
    if (n > 12) out = Math.max(0.12, Math.min(0.6, sum / n));
  } catch (e) { out = def; }
  NLC.set(key, out); return out;
}
function skinTint(m, skin, all, cloth, skR = 0.62, fab = 0, sdf = 0, flat = 0, bust = null, ref = null) {
  m.onBeforeCompile = (sh) => {
    if (bust) {
      sh.uniforms.uBO = { value: bust.o }; sh.uniforms.uBX = { value: bust.x }; sh.uniforms.uBU = { value: bust.u }; sh.uniforms.uBF = { value: bust.f }; sh.uniforms.uBH = { value: new THREE.Vector2(bust.h, bust.L) }; sh.uniforms.uBk = { value: bust.k }; sh.uniforms.uBA = { value: bust.a };
      sh.vertexShader = CLV_V + sh.vertexShader
        .replace('#include <skinnormal_vertex>', '#include <skinnormal_vertex>\n vec3 nwSx = uBX, nwUx = uBU;\n#ifdef USE_SKINNING\n nwSx = (skinMatrix * vec4(uBX, 0.0)).xyz; nwUx = (skinMatrix * vec4(uBU, 0.0)).xyz;\n#endif\n vNwS = normalize(normalMatrix * nwSx); vNwU = normalize(normalMatrix * nwUx);')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n { vec3 d = position - uBO; vNwB = vec4(dot(d, uBX) / uBH.y, (dot(d, uBU) - uBH.x) / uBH.y, dot(d, uBF) / uBH.y, dot(normal, uBF)); }');
    }
    if (ref) sh.uniforms.uRef = ref;
    sh.uniforms.uRim = RIM; sh.uniforms.uPore = { value: poreTex() }; sh.uniforms.uPoreS = m.userData.uPS || (m.userData.uPS = { value: 0 }); sh.uniforms.uScat = { value: scatOf(skin) };
    sh.uniforms.uSkin = { value: skin }; sh.uniforms.uSkR = { value: skR }; sh.uniforms.uCloth = { value: cloth ? cloth.c : new THREE.Vector4(1, 1, 1, 0) }; sh.uniforms.uDom = { value: cloth ? cloth.d : new THREE.Vector3(0.33, 0.33, 0.1) };
    sh.fragmentShader = 'uniform vec3 uSkin;\nuniform vec4 uCloth;\nuniform vec3 uDom;\nuniform float uSkR;\n' + NW_PORE_U + (ref ? 'uniform float uRef;\n' : '') + 'float nwSss = 0.0;\n' + (bust ? 'uniform float uBk;\nuniform vec4 uBA;\nvarying vec4 vNwB;\nvarying vec3 vNwS;\nvarying vec3 vNwU;\n' : '') + sh.fragmentShader.replace('void main() {', 'void main() {\n float nwSk = 0.0, nwCl = 0.0, nwBx = 0.0, nwBl = 0.0, nwPw = 0.0;\n vec4 nwPt = vec4(0.5, 0.5, 1.0, 0.5);').replace('#include <map_fragment>', `#include <map_fragment>
#ifdef USE_MAP
 { float l = dot(sampledDiffuseColor.rgb, vec3(0.299, 0.587, 0.114)), lk = l;${sdf ? NW_SDF : ''}${flat ? ' lk = ' + flat.toFixed(3) + ';' : ''}${ref ? ' lk = mix(lk, uRef, 0.85);' : ''} vec3 sk = uSkin * pow(clamp(lk / ${ref ? 'uRef' : '0.356'}, 0.55, 1.5), 0.35);
   nwSk = ${all ? '1.0' : sdf ? 'clamp(0.5 + (sampledDiffuseColor.a - 0.5) / clamp(fwidth(sampledDiffuseColor.a) * 1.2, 1e-3, 1.0), 0.0, 1.0)' : 'sampledDiffuseColor.a'};
   /* لون اللبس: بس النقاط القريبة من لون القماش الأساسي (اللون والسطوع)، ونحافظ على ظلاله وتفاصيله.
      الجينز تحت البلوزة والجوارب والأزرار تبقى على لونها. الغامق لونه أقل ثبات فنسمح له بفرق أكبر */
   if (uCloth.w > 0.0) { vec3 t = sampledDiffuseColor.rgb; vec2 ch = t.rg / max(t.r + t.g + t.b, 1e-4); float rl = l / uDom.z;
     float tol = mix(0.16, 0.09, smoothstep(0.004, 0.03, l)), dc = length(ch - uDom.xy);
     float w = (1.0 - smoothstep(tol, tol * 1.8, dc)) * smoothstep(0.12, 0.3, rl) * (1.0 - smoothstep(3.5, 6.0, rl));
     diffuseColor.rgb = mix(diffuseColor.rgb, min(uCloth.rgb * pow(rl, 0.85), vec3(1.0)) * diffuse, (1.0 - nwSk) * w); }
   diffuseColor.rgb = mix(diffuseColor.rgb, sk * diffuse, nwSk); nwSss = nwSk; }
${bust ? CLV_F : ''}
${fab ? FAB_GLSL : ''}
#endif`)
      .replace('#include <lights_physical_pars_fragment>', NW_SSS())
      /* الجلد ناعم: بدون تفاصيل خامة الإضاءة، وضوء خفيف من داخل الجلد يخفف حدود القطع */
      /* البشرة نعومتها نفسها مهما كان القماش (الساتان يلمع، الجلد لا) */
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, uSkR, nwSk);' + (fab ? '\n roughnessFactor = mix(roughnessFactor, 0.34, 1.0 - nwSk);' : '') + NW_PORE_R('nwSk'))
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n vec3 nwN0 = normal;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize(mix(normal, nwN0, nwSk));' + (bust ? '\n normal = normalize(normal - sign(nwBx) * vNwS * nwCl * 0.5 * (abs(nwBx) / 0.012) * exp(-nwBx * nwBx / 2.88e-4) - vNwU * nwBl * 0.45);' : '') + NW_PORE_N)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * 0.09 * nwSk;' + (fab ? FAB_SHEEN : '') + NW_RIM(''));
  };
  m.extensions = { ...(m.extensions || {}), derivatives: true };
  m.customProgramCacheKey = () => 'nwRealSkin7' + (all ? 'A' : 'M') + (fab ? 'F' : '') + (sdf ? 'S' : '') + (flat ? 'L' + flat.toFixed(3) : '') + (bust ? 'B' : '') + (ref ? 'R' : '');
}
/* لمسة الجمال على خامة الراس (كل الأشخاص بنفس ترتيب الخامة): الشعر مطفي بدل لمعة البلاستيك، والعيون تلمع،
   والبنات: بشرة أنعم ودافية، شفايف وردية بلمعة خفيفة، وحمرة خدود هادية */
function beautyHead(m0, f, skin, skR = 0.62, cut = 0, pf = 0, nl = 0.356, HU = null) {
  /* وجه واحد بس: قطعة الراس كانت تنرسم من الجهتين، فوين ما ينقص طرفها قدّام يبان باطن طرفها اللي ورا (شكل مكسّر تحت الرقبة) */
  const m = m0.clone(); m.side = f ? THREE.DoubleSide : THREE.FrontSide; if (f) m.normalScale.set(0.55, 0.55);
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uF = { value: f ? 1 : 0 }; sh.uniforms.uSm = { value: pf ? 1 : 0 }; sh.uniforms.uNL = { value: nl }; sh.uniforms.uNR = { value: pf ? nl : 0.356 }; sh.uniforms.uSkin = { value: skin || new THREE.Vector3(0.8, 0.56, 0.36) }; sh.uniforms.uSkR = { value: skR }; sh.uniforms.uCut = { value: cut || 99 };
    sh.uniforms.uRim = RIM; sh.uniforms.uPore = { value: poreTex() }; sh.uniforms.uPoreS = m.userData.uPS || (m.userData.uPS = { value: 0 }); sh.uniforms.uScat = { value: scatOf(sh.uniforms.uSkin.value) }; sh.uniforms.uHC = m.userData.uHC || (m.userData.uHC = { value: new THREE.Vector3() });
    /* أسفل الرقبة (طرف قطعة الراس فوق الجسم) ياخذ لون جلد الجسم نفسه بالتدريج، فما يبان حد بين لونين */
    Object.assign(sh.uniforms, HU);
    sh.vertexShader = 'attribute float nwY;\nattribute float nwC;\nattribute float nwR;\nattribute float _hair;\nvarying float vNwH;\nvarying float vNwY;\nvarying float vNwC;\nvarying float vNwR;\nuniform vec3 uHC;\nvarying float vNwO;\n' + sh.vertexShader.replace('void main() {', 'void main() {\n vNwY = nwY; vNwC = nwC; vNwR = nwR; vNwH = _hair; vNwO = dot(normalize(normal), normalize(position - uHC + vec3(1e-5)));'); sh.vertexShader = hairVert(sh.vertexShader);
    /* جلد حقيقي: الضو يدخل الجلد شوي ويطلع دافي (أحمر خفيف) عند حد الظل، بدل ما يقطع فجأة مثل البلاستيك. على الجلد بس (مو الشعر ولا العين) */
    sh.fragmentShader = 'uniform float uF;\nuniform float uSm;\nuniform float uNL;\nuniform float uNR;\nuniform vec3 uSkin;\nuniform float uSkR;\nuniform float uCut;\nvarying float vNwH;\nvarying float vNwY;\nvarying float vNwC;\nvarying float vNwR;\nvarying float vNwO;\nfloat nwSss = 0.0;\n' + NW_PORE_U + HAIR_FP + sh.fragmentShader
      .replace('#include <lights_physical_pars_fragment>', NW_SSS().replace('* uScat; }', '* uScat; }' + HAIR_LIT))
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>' + hairSet('max(smoothstep(0.6, 0.95, vNwH), smoothstep(0.8, 1.0, nwHair) * max(1.0 - smoothstep(0.012, 0.04, dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1))), smoothstep(0.1, 0.4, dot(vNwQ, uHA)))) * (1.0 - nwEye) * (1.0 - nwLip)'))
      /* داخل الفم (الأسنان واللسان واللثة بزاوية الصورة): الشمس كانت توصلها من خلال الراس فتبان بقعة بيضاء. الضو جوّا الفم منتشر وخافت */
      .replace('#include <opaque_fragment>', `#ifdef USE_MAP
 if (vMapUv.y < 0.39 && (vMapUv.x < 0.145 || (vMapUv.x < 0.185 && vMapUv.y < 0.13))) { vec3 nwId = reflectedLight.indirectDiffuse; outgoingLight = nwId * 0.85 + min(reflectedLight.directDiffuse, nwId * 0.5); }
#endif
#include <opaque_fragment>`)
      .replace('void main() {', 'void main() {\n float nwHair = 0.0, nwLip = 0.0, nwEye = 0.0, nwPw = 0.0;\n vec4 nwPt = vec4(0.5, 0.5, 1.0, 0.5);\n float nwF = max(smoothstep(0.0, 1.0, vNwY), vNwR), nwLb = max(smoothstep(0.2, 0.9, vNwY), vNwR);\n if (vNwC > 0.5 && uCut < 50.0) { nwF = max(nwF, smoothstep(uCut - 0.3, uCut, vNwY)); nwLb = max(nwLb, smoothstep(uCut - 0.35, uCut - 0.05, vNwY)); }\n nwF = max(nwF, uSm * smoothstep(-0.85, -0.25, vNwY));\n float nwD = uSm > 0.5 ? mix(dot(uSkin, vec3(0.299, 0.587, 0.114)), uNR, nwLb) : 0.356;')
      .replace('#include <map_fragment>', `#include <map_fragment>
#ifdef USE_MAP
 {
  /* صورة الراس مقلوبة بالملف (أعلاها تحت): بدون هالقلب كان لون الشفايف ينزل بقعة حمرا على الرقبة، وحمرة الخدود ولمعة العيون بغير مكانها */
  vec2 q = vec2(vMapUv.x, 1.0 - vMapUv.y); float l = dot(sampledDiffuseColor.rgb, vec3(0.299, 0.587, 0.114));
  float box = step(q.x, 0.36) * step(0.6, q.y);
  nwHair = (1.0 - smoothstep(0.1, 0.2, l)) * (1.0 - box);
  /* قناع الشعر من ملف الشخصية: الشعر الطويل على الكتف والظهر شعر، ما ياخذ لون الجلد ولا لمعته ولا ينقص مع طرف الرقبة */
  float nwHm = smoothstep(0.45, 0.8, vNwH); nwHair = max(nwHair, nwHm); nwF *= 1.0 - nwHm; nwLb *= 1.0 - nwHm;
  /* الوجه الخاص: صورته ما فيها شعر على قفا الرقبة، فكانت تبان مربعات بلون الجلد وسط الشعر الطويل من ورا: تنزل لدرجة الشعر نفسها */
  if (uSm > 0.5) { float hk = nwHm * smoothstep(0.025, 0.06, l); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.03, 0.0195, 0.0145) * (0.75 + 0.5 * smoothstep(0.02, 0.3, l)), hk); l = mix(l, 0.022, hk); }
  nwEye = 1.0 - smoothstep(0.05, 0.08, length(q - vec2(0.262, 0.935)));
  nwLip = 1.0 - smoothstep(0.55, 1.0, length((q - vec2(0.498, 0.407)) / vec2(0.046, 0.019)));
  float blush = 1.0 - smoothstep(0.3, 1.0, min(length((q - vec2(0.405, 0.372)) / vec2(0.05, 0.04)), length((q - vec2(0.591, 0.372)) / vec2(0.05, 0.04))));
  diffuseColor.rgb *= mix(1.0, 1.22, nwHair);
  nwSss = (1.0 - nwHair) * (1.0 - nwEye);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.14, 0.8, 0.86), nwLip * 0.45 * uF * (1.0 - uSm));
  diffuseColor.rgb *= mix(vec3(1.0), vec3(1.05, 0.95, 0.96), blush * uF * (1.0 - uSm));
  /* الوجه الخاص: بشرة أنعم ولون أهدى — البقع والمسام الكبيرة تتنعم (الفرق الصغير عن اللون اللي حولها)، والحواجب والجفون والشفايف (فرق كبير) تبقى حادة */
  if (uSm > 0.5) { vec3 nwLo = texture2D(map, vMapUv, 2.6).rgb; float lo = dot(nwLo, vec3(0.299, 0.587, 0.114)), dv = abs(l - lo) / max(lo, 1e-3);
    float sm = nwSss * (1.0 - nwLip) * (1.0 - smoothstep(0.1, 0.26, dv));
    diffuseColor.rgb = mix(diffuseColor.rgb, nwLo * diffuse * mix(vec3(1.0), vec3(1.05, 0.95, 0.96), blush), sm * 0.72);
    /* بقع حمرا (مو الشفايف ولا الخدود): نرجعها للون الجلد اللي حولها من بعيد */
    vec3 nwWd = texture2D(map, vMapUv, 5.0).rgb; float rd = sampledDiffuseColor.r / max(sampledDiffuseColor.g, 1e-3) - nwWd.r / max(nwWd.g, 1e-3);
    diffuseColor.rgb = mix(diffuseColor.rgb, nwWd * (l / max(dot(nwWd, vec3(0.299, 0.587, 0.114)), 1e-3)) * diffuse, nwSss * (1.0 - nwLip) * (1.0 - blush) * smoothstep(0.05, 0.16, rd)); }
  /* الرقبة: السلسلة المرسومة بخامة بعضهن (خط رفيع أغمق أو ألمع من الجلد حوله) تنمسح بلون الجلد اللي حولها، لأن طرف قطعة الراس ينقص تحت اللبس فكانت تبقى منها قطع */
  { vec3 nwMp = texture2D(map, vMapUv, 3.5).rgb; float lm = dot(nwMp, vec3(0.299, 0.587, 0.114)), dv = (l - lm) / max(lm, 1e-3);
    float ch = (smoothstep(0.05, 0.14, -dv) + smoothstep(0.12, 0.25, dv)) * smoothstep(-0.45, 0.05, vNwY) * (1.0 - nwHair);
    diffuseColor.rgb = mix(diffuseColor.rgb, nwMp * diffuse, clamp(ch, 0.0, 1.0)); l = mix(l, lm, clamp(ch, 0.0, 1.0)); }
  /* أسفل الرقبة بالضبط نفس درجة جلد الجسم (جلد الجسم درجة ثابتة)، فطرف الجسم المكسّر فوقها ما يبان */
  /* بقع حمرا على الرقبة (أحمر من لون الجلد نفسه بوضوح): ترجع للون الجلد بنفس السطوع */
  { vec3 c0 = diffuseColor.rgb / max(dot(diffuseColor.rgb, vec3(1.0)), 1e-4), c1 = uSkin / max(dot(uSkin, vec3(1.0)), 1e-4);
    diffuseColor.rgb = mix(diffuseColor.rgb, uSkin * pow(clamp(l / nwD, 0.55, 1.5), 0.35) * diffuse, smoothstep(0.025, 0.07, length(c0 - c1)) * smoothstep(-0.85, -0.4, vNwY) * (1.0 - nwHair) * uSm); }
  l = mix(l, uNL, nwLb);
  diffuseColor.rgb = mix(diffuseColor.rgb, uSkin * pow(clamp(l / nwD, 0.55, 1.5), 0.35) * diffuse, nwF);
  if (vNwC > 0.5 && vNwY > uCut && vNwH < 0.5) discard;
#ifdef DOUBLE_SIDED
  /* البنات: باطن الراس غامق بدل ما يكون شفاف (كانت الغرفة تبان من زوايا الفم لما تضحك، ومن باطن الشعر الطويل)، إلا باطن طرف الرقبة يبقى مخفي */
  if (!gl_FrontFacing) { if (vNwH < 0.5) { if (vNwY > -0.3) discard; diffuseColor.rgb = vec3(0.022, 0.006, 0.006); nwEye = 0.0; nwLip = 0.0; nwSss = 0.0; } else diffuseColor.rgb *= 0.55; }
#endif
 }
#endif`)
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n vec3 nwN0 = normal;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize(mix(normal, nwN0, nwF));' + NW_PORE_N)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
 roughnessFactor = mix(roughnessFactor, 0.55, uF * (1.0 - nwHair));
 roughnessFactor = mix(roughnessFactor, 0.88, nwHair);
 roughnessFactor = mix(roughnessFactor, 0.3, nwLip * uF);
 roughnessFactor = mix(roughnessFactor, 0.05, nwEye);
 roughnessFactor = mix(roughnessFactor, uSkR, nwF);` + NW_PORE_R('max(nwF, nwSss * (1.0 - nwLip) * (1.0 - nwEye) * mix(0.55, 0.3, uSm))'))
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
 totalEmissiveRadiance += diffuseColor.rgb * mix(mix(0.05, 0.09, uSm) * uF * (1.0 - nwHair) * (1.0 - nwEye), 0.09, nwF);` + NW_RIM(' * (1.0 - nwEye) * smoothstep(1.0, 1.8, length((vec2(vMapUv.x, 1.0 - vMapUv.y) - vec2(0.498, 0.407)) / vec2(0.046, 0.019))) * smoothstep(-0.05, 0.35, vNwO)'));
  };
  m.extensions = { ...(m.extensions || {}), derivatives: true };
  m.customProgramCacheKey = () => 'nwHead21';
  return m;
}
/* الوجه الخاص بشكل راسه: نفس الراس، بس كل نقطة تتحرك شوي (الإزاحة من ملف الوجه). نسخة وحدة لكل وجه، والباقي مشترك.
   الحركات (morph) نسبية فتشتغل فوقه مثل ما هي، والرقبة ما تتحرك (الإزاحة صفر هناك) */
function faceShape(g0, face) {
  const P0 = g0.attributes.position, G = face.geo; if (!P0 || !G || G.n !== P0.count) return g0;
  const FF = g0.userData.nwF || (g0.userData.nwF = new Map()); if (FF.has(face.id)) return FF.get(face.id);
  const g = new THREE.BufferGeometry(); g.index = g0.index; for (const k in g0.attributes) g.setAttribute(k, g0.attributes[k]);
  g.morphAttributes = g0.morphAttributes; g.morphTargetsRelative = g0.morphTargetsRelative; for (const gr of g0.groups) g.addGroup(gr.start, gr.count, gr.materialIndex);
  const n = P0.count, a = new Float32Array(n * 3), D = G.d; for (let i = 0; i < n; i++) { a[i * 3] = P0.getX(i) + D[i * 3]; a[i * 3 + 1] = P0.getY(i) + D[i * 3 + 1]; a[i * 3 + 2] = P0.getZ(i) + D[i * 3 + 2]; }
  g.setAttribute('position', new THREE.BufferAttribute(a, 3));
  const out = smoothHead(g); out.computeBoundingBox(); out.computeBoundingSphere();
  if (FF.size > 4) FF.clear(); FF.set(face.id, out); return out;
}
/* الراس الأدق من ملف الوجه: نقاطه ومثلثاته من الملف، وكل شي ثاني (الخامة، العظام، الحركات، تدرّج الرقبة) ياخذه من مكانه
   على الراس الأصلي (رقم المثلث + مكانه داخله)، فيمشي مع نفس الهيكل والتعابير. نسخة وحدة لكل وجه ولكل لبس */
function hdShape(g0, face) {
  const H = face.hd, I0 = g0.index; if (!H || !I0 || H.nt * 3 !== I0.count) return null;
  const FF = g0.userData.nwH || (g0.userData.nwH = new Map()); if (FF.has(face.id)) return FF.get(face.id);
  const n = H.n, gc = (A, i, c) => (c === 0 ? A.getX(i) : c === 1 ? A.getY(i) : c === 2 ? A.getZ(i) : A.getW(i));
  const vi = new Uint32Array(n * 3); for (let k = 0; k < n; k++) for (let c = 0; c < 3; c++) vi[k * 3 + c] = I0.getX(H.t[k] * 3 + c);
  const lerp = (A) => { const s2 = A.itemSize, r = new Float32Array(n * s2);
    for (let k = 0; k < n; k++) for (let c = 0; c < s2; c++) r[k * s2 + c] = gc(A, vi[k * 3], c) * H.b[k * 3] + gc(A, vi[k * 3 + 1], c) * H.b[k * 3 + 1] + gc(A, vi[k * 3 + 2], c) * H.b[k * 3 + 2];
    return new THREE.BufferAttribute(r, s2); };
  const g = new THREE.BufferGeometry(); g.setIndex(new THREE.BufferAttribute(H.i, 1)); g.setAttribute('position', new THREE.BufferAttribute(H.p, 3));
  for (const k in g0.attributes) if (!['position', 'normal', 'skinIndex', 'skinWeight'].includes(k)) g.setAttribute(k, lerp(g0.attributes[k]));
  const SI = g0.attributes.skinIndex, SW = g0.attributes.skinWeight;
  if (SI && SW) { const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), acc = new Map();
    for (let k = 0; k < n; k++) { acc.clear();
      for (let c = 0; c < 3; c++) { const v = vi[k * 3 + c], bw = H.b[k * 3 + c]; if (bw <= 0) continue; for (let j = 0; j < 4; j++) { const w = gc(SW, v, j); if (w > 0) { const bo = gc(SI, v, j); acc.set(bo, (acc.get(bo) || 0) + w * bw); } } }
      const top = [...acc].sort((x, y) => y[1] - x[1]).slice(0, 4), tot = top.reduce((z, e) => z + e[1], 0) || 1;
      top.forEach((e, j) => { si[k * 4 + j] = e[0]; sw[k * 4 + j] = e[1] / tot; }); }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); }
  g.morphTargetsRelative = g0.morphTargetsRelative;
  for (const k in g0.morphAttributes) g.morphAttributes[k] = g0.morphAttributes[k].map((A) => { const r = lerp(A); r.name = A.name; return r; });
  g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere();
  /* copies of one point (split where the texture changes) share one normal, so no shading line shows there */
  { const Pn = g.attributes.position.array, Nn = g.attributes.normal.array, mp = new Map();
    for (let k = 0; k < n; k++) { const key = Math.round(Pn[k * 3] * 2e4) + ',' + Math.round(Pn[k * 3 + 1] * 2e4) + ',' + Math.round(Pn[k * 3 + 2] * 2e4); const l = mp.get(key); if (l) l.push(k); else mp.set(key, [k]); }
    for (const l of mp.values()) { if (l.length < 2) continue; let x = 0, y = 0, z = 0; for (const k of l) { x += Nn[k * 3]; y += Nn[k * 3 + 1]; z += Nn[k * 3 + 2]; } const m = Math.hypot(x, y, z) || 1; for (const k of l) { Nn[k * 3] = x / m; Nn[k * 3 + 1] = y / m; Nn[k * 3 + 2] = z / m; } } }
  if (FF.size > 4) FF.clear(); FF.set(face.id, g); return g;
}
/* الرموش مع الراس الأدق: نفس القطعة بس نقاط الرموش تتحرك للجفن الجديد (نسخة وحدة لكل وجه) */
function hdLash(g0, face) {
  const L = face.hd && face.hd.l, P0 = g0.attributes.position; if (!L || !P0 || L.length !== P0.count * 3) return g0;
  const FF = g0.userData.nwL || (g0.userData.nwL = new Map()); if (FF.has(face.id)) return FF.get(face.id);
  const g = new THREE.BufferGeometry(); g.index = g0.index; for (const k in g0.attributes) g.setAttribute(k, g0.attributes[k]); for (const gr of g0.groups) g.addGroup(gr.start, gr.count, gr.materialIndex);
  const a = new Float32Array(P0.count * 3); for (let i = 0; i < P0.count; i++) { a[i * 3] = P0.getX(i) + L[i * 3]; a[i * 3 + 1] = P0.getY(i) + L[i * 3 + 1]; a[i * 3 + 2] = P0.getZ(i) + L[i * 3 + 2]; }
  g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.computeBoundingBox(); g.computeBoundingSphere();
  if (FF.size > 4) FF.clear(); FF.set(face.id, g); return g;
}
/* راس أنعم: كل مثلث يصير ٤، والنقطة الجديدة على السطح المنحني (مو على الخط المستقيم بين النقطتين)، فتختفي الزوايا.
   النقاط الأصلية ما تتحرك (المقاسات نفسها). نفس المكان = نفس النقطة حتى لو الخامة مقسومة هناك، فما يصير شق.
   الحركات (morph) ووزن العظام والعلامات تنقسم بالنص */
function smoothHead(g) {
  const gc = (A, i, c) => (c === 0 ? A.getX(i) : c === 1 ? A.getY(i) : c === 2 ? A.getZ(i) : A.getW(i));
  const P = g.attributes.position, N = g.attributes.normal, I = g.index; if (!P || !N || !I) return g;
  const n = P.count, key = new Int32Array(n), km = new Map();
  for (let i = 0; i < n; i++) { const k = Math.round(P.getX(i) * 1e4) + ',' + Math.round(P.getY(i) * 1e4) + ',' + Math.round(P.getZ(i) * 1e4); let w = km.get(k); if (w === undefined) { w = km.size; km.set(k, w); } key[i] = w; }
  const wn = new Float32Array(km.size * 3); for (let i = 0; i < n; i++) { wn[key[i] * 3] += N.getX(i); wn[key[i] * 3 + 1] += N.getY(i); wn[key[i] * 3 + 2] += N.getZ(i); }
  for (let w = 0; w < km.size; w++) { const l = Math.hypot(wn[w * 3], wn[w * 3 + 1], wn[w * 3 + 2]) || 1; wn[w * 3] /= l; wn[w * 3 + 1] /= l; wn[w * 3 + 2] /= l; }
  const T = I.count, em = new Map(), mids = []; let m = n;
  const mid = (i, j) => { const k = i < j ? i * 65536 + j : j * 65536 + i; let v = em.get(k); if (v === undefined) { v = m++; em.set(k, v); mids.push(i, j); } return v; };
  const idx = new Uint32Array(T * 4);
  for (let t = 0, o = 0; t < T; t += 3) { const i = I.getX(t), j = I.getX(t + 1), k = I.getX(t + 2), a = mid(i, j), b = mid(j, k), c = mid(k, i);
    idx.set([i, a, c, a, j, b, c, b, k, a, b, c], o); o += 12; }
  const out = new THREE.BufferGeometry(); out.setIndex(new THREE.BufferAttribute(idx, 1));
  const pa = new Float32Array(m * 3), na = new Float32Array(m * 3);
  for (let i = 0; i < n; i++) { pa[i * 3] = P.getX(i); pa[i * 3 + 1] = P.getY(i); pa[i * 3 + 2] = P.getZ(i); const w = key[i] * 3; na[i * 3] = wn[w]; na[i * 3 + 1] = wn[w + 1]; na[i * 3 + 2] = wn[w + 2]; }
  for (let q = 0; q < mids.length; q += 2) { const i = mids[q], j = mids[q + 1], v = n + q / 2, wi = key[i] * 3, wj = key[j] * 3;
    const ex = P.getX(j) - P.getX(i), ey = P.getY(j) - P.getY(i), ez = P.getZ(j) - P.getZ(i);
    const di = ex * wn[wi] + ey * wn[wi + 1] + ez * wn[wi + 2], dj = -(ex * wn[wj] + ey * wn[wj + 1] + ez * wn[wj + 2]);
    for (let c = 0; c < 3; c++) { pa[v * 3 + c] = (pa[i * 3 + c] + pa[j * 3 + c]) / 2 - (di * wn[wi + c] + dj * wn[wj + c]) / 8; na[v * 3 + c] = wn[wi + c] + wn[wj + c]; }
    const l = Math.hypot(na[v * 3], na[v * 3 + 1], na[v * 3 + 2]) || 1; na[v * 3] /= l; na[v * 3 + 1] /= l; na[v * 3 + 2] /= l; }
  out.setAttribute('position', new THREE.BufferAttribute(pa, 3)); out.setAttribute('normal', new THREE.BufferAttribute(na, 3));
  const lerp = (A) => { const s2 = A.itemSize, r = new Float32Array(m * s2); for (let i = 0; i < n; i++) for (let c = 0; c < s2; c++) r[i * s2 + c] = gc(A, i, c);
    for (let q = 0; q < mids.length; q += 2) { const i = mids[q], j = mids[q + 1], v = n + q / 2; for (let c = 0; c < s2; c++) r[v * s2 + c] = (gc(A, i, c) + gc(A, j, c)) / 2; } return new THREE.BufferAttribute(r, s2); };
  for (const k in g.attributes) if (!['position', 'normal', 'skinIndex', 'skinWeight'].includes(k)) out.setAttribute(k, lerp(g.attributes[k]));
  const SI = g.attributes.skinIndex, SW = g.attributes.skinWeight;
  if (SI && SW) { const si = new Uint16Array(m * 4), sw = new Float32Array(m * 4);
    for (let i = 0; i < n; i++) for (let c = 0; c < 4; c++) { si[i * 4 + c] = gc(SI, i, c); sw[i * 4 + c] = gc(SW, i, c); }
    const acc = new Map();
    for (let q = 0; q < mids.length; q += 2) { const v = n + q / 2; acc.clear();
      for (const i of [mids[q], mids[q + 1]]) for (let c = 0; c < 4; c++) { const w = gc(SW, i, c); if (w > 0) { const b = gc(SI, i, c); acc.set(b, (acc.get(b) || 0) + w / 2); } }
      const top = [...acc].sort((x, y) => y[1] - x[1]).slice(0, 4), tot = top.reduce((z, e) => z + e[1], 0) || 1;
      top.forEach((e, c) => { si[v * 4 + c] = e[0]; sw[v * 4 + c] = e[1] / tot; }); }
    out.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); out.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); }
  out.morphTargetsRelative = g.morphTargetsRelative;
  for (const k in g.morphAttributes) out.morphAttributes[k] = g.morphAttributes[k].map((A) => { const r = lerp(A); r.name = A.name; return r; });
  for (const gr of g.groups) out.addGroup(gr.start * 4, gr.count * 4, gr.materialIndex);
  return out;
}
/* طرف قطعة الراس تحت: وزن لكل نقطة حسب بعدها عن حافة القطعة الحرة (يتحسب على شكل الراس النهائي، والراس الأدق حافته غير) */
function rimFade(g, s, sink) {
  if (!g || !g.attributes.position || g.userData.nwRim) return g;
  const P = g.attributes.position, n = P.count, sk = s.skeleton, B = sk.bones, inv = s.bindMatrix.clone().invert(), m4 = new THREE.Matrix4();
  const at = (nm) => { const i = B.findIndex((b) => b.name === nm); return i < 0 ? null : new THREE.Vector3().setFromMatrixPosition(m4.copy(sk.boneInverses[i]).invert()).applyMatrix4(inv); };
  const nk = at('Bip01_Neck'), hd = at('Bip01_Head'); if (!nk || !hd) return g; const up = hd.clone().sub(nk), L = up.length(); if (L < 1e-6) return g; up.divideScalar(L);
  const v = new THREE.Vector3(), H = new Float32Array(n); for (let i = 0; i < n; i++) H[i] = v.fromBufferAttribute(P, i).sub(nk).dot(up) / L;
  /* طرف قطعة الراس تحت (حافتها الحرة): نص نقاطها كان التدريج ما كمل عندها (يوقف عند النص)، فيبان طوق أفتح فوق الجسم — «جلد فوق جلد».
     نقيس بعد كل نقطة عن الحافة: آخر ٢-٣ سم قبل الحافة يصيرون بلون الجسم بالضبط، فالحافة تختفي */
  const rr = new Float32Array(n); g.setAttribute('nwR', new THREE.BufferAttribute(rr, 1)); g.userData.nwRim = 1;
  if (g.index) { const I = g.index.array, kx = (i) => Math.round(P.getX(i) * 1e5) + ',' + Math.round(P.getY(i) * 1e5) + ',' + Math.round(P.getZ(i) * 1e5), K = new Array(n), E = new Map();
    for (let i = 0; i < n; i++) K[i] = kx(i);
    for (let t = 0; t < I.length; t += 3) for (let k = 0; k < 3; k++) { const p0 = K[I[t + k]], p1 = K[I[t + (k + 1) % 3]], e = p0 < p1 ? p0 + '|' + p1 : p1 + '|' + p0; E.set(e, (E.get(e) || 0) + 1); }
    const bk = new Set(); for (const [e, c] of E) if (c === 1) { const j = e.indexOf('|'); bk.add(e.slice(0, j)); bk.add(e.slice(j + 1)); }
    const bp = []; for (let i = 0; i < n; i++) if (H[i] < 0.65 && bk.has(K[i])) { bk.delete(K[i]); bp.push(P.getX(i), P.getY(i), P.getZ(i)); }
    const D = 0.3 * L, D2 = D * D;
    if (bp.length) for (let i = 0; i < n; i++) { if (H[i] > 0.95) continue; const x = P.getX(i), y = P.getY(i), z = P.getZ(i); let m = D2;
      for (let j = 0; j < bp.length; j += 3) { const dx = x - bp[j], dy = y - bp[j + 1], dz = z - bp[j + 2], d = dx * dx + dy * dy + dz * dz; if (d < m) m = d; }
      if (m < D2) { const t = Math.min(1, Math.max(0, (Math.sqrt(m) - 0.25 * D) / (0.75 * D))); rr[i] = 1 - t * t * (3 - 2 * t); } } }
  /* الشخصيات الجديدة: طرف الرقبة مكمّل تحت اللبس، فمكان الحافة الأصلي محفوظ بملفها */
  const XR = g.attributes._rim; if (XR) for (let i = 0; i < n; i++) rr[i] = Math.max(rr[i], XR.getX(i));
  /* رقبة «لين» و«ريم» (والوجه الخاص): جانب الرقبة تحت كان أعرض من الياقة فيطلع فوقها قطع جلد. ينزل شوي تحت القماش (مع اللبس اللي له ياقة بس: الكتف المكشوف يحتاج الرقبة بمكانها) */
  else if (sink && g.attributes._hair && g.attributes.normal) { const HA = g.attributes._hair, NN = g.attributes.normal, np = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const sx = Math.min(1, Math.max(0, (Math.abs(P.getX(i) - nk.x) / L - 0.3) / 0.25)), w = HA.getX(i) > 0.5 || H[i] > 0.6 ? 0 : Math.max(rr[i], Math.min(1, Math.max(0, (0.35 - H[i]) / 0.35))) * sx * 0.13 * L;
      np[i * 3] = P.getX(i) - NN.getX(i) * w; np[i * 3 + 1] = P.getY(i) - NN.getY(i) * w; np[i * 3 + 2] = P.getZ(i) - NN.getZ(i) * w; }
    g.setAttribute('position', new THREE.BufferAttribute(np, 3)); }
  return g;
}
/* وزن أسفل الرقبة لكل نقطة براس الشخص: صفر فوق عظمة الرقبة بشوي، وواحد تحتها (مرة وحدة لكل راس) */
function neckFade(s, body, cover, key, ch, sink) {
  /* نسخة خفيفة لكل جسم ولبس (نفس بيانات الراس مشتركة، بس علامات الرقبة تختلف) */
  const g0 = s.geometry; if (!g0) return g0; const VV = g0.userData.nwV || (g0.userData.nwV = {}); if (VV[key]) return VV[key];
  const g = new THREE.BufferGeometry(); g.index = g0.index; for (const k in g0.attributes) g.setAttribute(k, g0.attributes[k]);
  g.morphAttributes = g0.morphAttributes; g.morphTargetsRelative = g0.morphTargetsRelative; for (const gr of g0.groups) g.addGroup(gr.start, gr.count, gr.materialIndex);
  if (g0.boundingBox) g.boundingBox = g0.boundingBox.clone(); if (g0.boundingSphere) g.boundingSphere = g0.boundingSphere.clone(); VV[key] = g;
  const P = g.attributes.position, n = P.count, a = new Float32Array(n), cc = new Float32Array(n); g.setAttribute('nwY', new THREE.BufferAttribute(a, 1)); g.setAttribute('nwC', new THREE.BufferAttribute(cc, 1));
  const sk = s.skeleton, B = sk.bones, inv = s.bindMatrix.clone().invert(), m4 = new THREE.Matrix4();
  const at = (nm) => { const i = B.findIndex((b) => b.name === nm); return i < 0 ? null : new THREE.Vector3().setFromMatrixPosition(m4.copy(sk.boneInverses[i]).invert()).applyMatrix4(inv); };
  const nk = at('Bip01_Neck'), hd = at('Bip01_Head'); if (!nk || !hd) return g; const up = hd.clone().sub(nk), L = up.length(); if (L < 1e-6) return g; up.divideScalar(L);
  const v = new THREE.Vector3(), H = new Float32Array(n); for (let i = 0; i < n; i++) H[i] = v.fromBufferAttribute(P, i).sub(nk).dot(up) / L;
  /* من فوق عظمة الرقبة بثلث طولها لين تحتها بربع: تدريج على ٥ سم من الرقبة */
  for (let i = 0; i < n; i++) a[i] = Math.max(-1, (0.35 - H[i]) / 0.6);
  rimFade(g, s, sink);
  /* اللي ينقص (بلبس يبيّن الصدر) بس الطرف اللي قدّام فوق الصدر، والجنب والورا يبقون */
  const fb = body && legFrame(body); if (!fb) return g; const M = meshTo(s, body), nB = nk.clone().applyMatrix4(M), Lb = hd.clone().applyMatrix4(M).distanceTo(nB), BP = body.geometry.attributes.position, hN = nB.dot(fb.up);
  let fz = 0; for (let i = 0; i < BP.count; i++) { v.fromBufferAttribute(BP, i); const h = v.dot(fb.up) - hN; if (h > -3 * Lb && h < -Lb) fz += v.sub(nB).dot(fb.fwd); }
  const sg = fz < 0 ? -1 : 1; for (let i = 0; i < n; i++) { v.fromBufferAttribute(P, i).applyMatrix4(M).sub(nB); cc[i] = sg * v.dot(fb.fwd) / Lb > 0 ? 1 : 0; }
  if (!cover) return g;
  /* باقي اللبس: طرف الراس ينقص بس إذا جلد الجسم (أو قماشه) موجود تحته على طول اتجاه السطح، فما يصير فتحة أبد */
  const BI = body.geometry.index.array, tri = [], a0 = new THREE.Vector3(), b0 = new THREE.Vector3(), c0 = new THREE.Vector3();
  for (let t = 0; t < BI.length; t += 3) {
    a0.fromBufferAttribute(BP, BI[t]); b0.fromBufferAttribute(BP, BI[t + 1]); c0.fromBufferAttribute(BP, BI[t + 2]);
    const h = (a0.dot(fb.up) + b0.dot(fb.up) + c0.dot(fb.up)) / 3 - hN; if (h > -4 * Lb && h < 0.6 * Lb) tri.push(a0.clone(), b0.clone(), c0.clone());
  }
  /* قطعة الصدر (لو فيه) جزء من الجلد بعد */
  if (ch && ch.geometry && ch.geometry.index) { const CM = meshTo(ch, body), CP = ch.geometry.attributes.position, CI = ch.geometry.index.array; for (let t = 0; t < CI.length; t += 3) tri.push(new THREE.Vector3().fromBufferAttribute(CP, CI[t]).applyMatrix4(CM), new THREE.Vector3().fromBufferAttribute(CP, CI[t + 1]).applyMatrix4(CM), new THREE.Vector3().fromBufferAttribute(CP, CI[t + 2]).applyMatrix4(CM)); }
  const NM = new THREE.Matrix3().getNormalMatrix(M), NA = g.attributes.normal, nv = new THREE.Vector3(), o = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), pv = new THREE.Vector3(), tv = new THREE.Vector3(), qv = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    if (!cc[i] || H[i] > 0.3 || !NA) { cc[i] = 0; continue; }
    nv.fromBufferAttribute(NA, i).applyMatrix3(NM).normalize(); o.fromBufferAttribute(P, i).applyMatrix4(M).addScaledVector(nv, 0.15 * Lb); nv.negate();
    let hit = false;
    for (let t = 0; t < tri.length && !hit; t += 3) {
      e1.subVectors(tri[t + 1], tri[t]); e2.subVectors(tri[t + 2], tri[t]); pv.crossVectors(nv, e2); const det = e1.dot(pv); if (Math.abs(det) < 1e-12) continue;
      tv.subVectors(o, tri[t]); const u = tv.dot(pv) / det; if (u < 0 || u > 1) continue; qv.crossVectors(tv, e1); const w = nv.dot(qv) / det; if (w < 0 || u + w > 1) continue;
      const d = e2.dot(qv) / det; if (d > 0 && d < 0.4 * Lb) hit = true;
    }
    cc[i] = hit ? 1 : 0;
  }
  return g;
}
/* الشعر: أنعم ومطفي شوي (لمعة البلاستيك تبيّن أنه كروت) */
/* القوام: نحرّك نقاط جسم اللبس بوضعه الأصلي، بقدر أوزانها على عظام الجذع والحوض (الذراعين ما تتأثر).
   البنات: خصر أنحف، ورك أعرض وأدور شوي. الرجال: صدر وأكتاف أعرض، خصر أنحف */
const TORSO = ['Bip01_Pelvis', 'Bip01_Spine', 'Bip01_Spine1', 'Bip01_Spine2', 'Bip01_Spine3', 'Bip01_L_Thigh', 'Bip01_R_Thigh', 'Bip01_L_Clavicle', 'Bip01_R_Clavicle', 'Bip01_Neck'];
const sst0 = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/* اتجاه السطح لكل نقطة من المثلثات اللي حولها (النقاط اللي بنفس المكان تنحسب وحدة، فما يبان خط عند حدود الخامة) */
const I_Q = new THREE.Quaternion();
/* حافة قطعة الصدر اللي جنب الجسم تمتد ٣–٤ ملم تحته (ورا سطحه شوي): النقاط على الحدين ما تتطابق، فكانت تبان شقوق صغيرة غامقة (خط منقّط)، والحين يبان من الشق جلد */
function chestSkirt(ch, body, L) {
  const G = ch.geometry, P = G.attributes.position, N = G.attributes.normal; if (!G.index || !N) return; const ix = G.index.array, n = P.count;
  /* النقاط بنفس المكان (حدود الخامة داخل القطعة) نقطة وحدة، عشان ما ينحسب خط الخامة حافة */
  const q = 1e-4 * L, wid = new Int32Array(n), wm = new Map(), v = new THREE.Vector3(); let nw = 0;
  for (let i = 0; i < n; i++) { v.fromBufferAttribute(P, i); const k = Math.round(v.x / q) + ',' + Math.round(v.y / q) + ',' + Math.round(v.z / q); let w = wm.get(k); if (w === undefined) { w = nw++; wm.set(k, w); } wid[i] = w; }
  const rep = new Int32Array(nw).fill(-1); for (let i = 0; i < n; i++) if (rep[wid[i]] < 0) rep[wid[i]] = i;
  /* كل ضلع على الحافة: مثلثه الوحيد والنقطة الثالثة فيه (الاتجاه للبرّا عكسها) */
  const ec = new Map(), third = new Map();
  for (let t = 0; t < ix.length; t += 3) for (let k = 0; k < 3; k++) { const a = wid[ix[t + k]], b = wid[ix[t + (k + 1) % 3]]; if (a === b) continue; const kk = a < b ? a * nw + b : b * nw + a; ec.set(kk, (ec.get(kk) || 0) + 1); third.set(kk, ix[t + (k + 2) % 3]); }
  const out = Array.from({ length: nw }, () => new THREE.Vector3()), bd = new Uint8Array(nw), ea = new THREE.Vector3(), eb = new THREE.Vector3(), e3 = new THREE.Vector3();
  for (const [kk, c] of ec) { if (c !== 1) continue; const a = Math.floor(kk / nw), b = kk % nw; bd[a] = 1; bd[b] = 1; ea.fromBufferAttribute(P, rep[a]); eb.fromBufferAttribute(P, rep[b]); e3.fromBufferAttribute(P, third.get(kk));
    const e = eb.clone().sub(ea), o = ea.clone().add(eb).multiplyScalar(0.5).sub(e3); o.addScaledVector(e, -o.dot(e) / Math.max(1e-14, e.lengthSq())); if (o.lengthSq() < 1e-14) continue; o.normalize(); out[a].add(o); out[b].add(o); }
  const M = meshTo(body, ch), BP = body.geometry.attributes.position, r = 0.02 * L, mp = new Map(), nn = new THREE.Vector3(), key = (x, y, z) => x + ',' + y + ',' + z;
  for (let i = 0; i < BP.count; i++) { v.fromBufferAttribute(BP, i).applyMatrix4(M); const k = key(Math.floor(v.x / r), Math.floor(v.y / r), Math.floor(v.z / r)); const l = mp.get(k); if (l) l.push(v.clone()); else mp.set(k, [v.clone()]); }
  const near = (p) => { const cx = Math.floor(p.x / r), cy = Math.floor(p.y / r), cz = Math.floor(p.z / r); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) { const l = mp.get(key(cx + a, cy + b, cz + c)); if (l) for (const o of l) if (o.distanceTo(p) < r) return true; } return false; };
  const mv = new Map(); for (let w = 0; w < nw; w++) { if (!bd[w]) continue; v.fromBufferAttribute(P, rep[w]); if (!near(v)) continue; nn.fromBufferAttribute(N, rep[w]).normalize();
    const d = out[w].clone(); d.addScaledVector(nn, -d.dot(nn)); if (d.lengthSq() < 0.25) continue; d.normalize();
    /* الخامة المضغوطة (القيم بين -١ و١): النقطة على طرف المدى ما تقدر تطلع برّا، فما نحركها */
    if (P.normalized && Math.max(Math.abs(v.x), Math.abs(v.y), Math.abs(v.z)) > 0.985) continue; mv.set(w, v.clone().addScaledVector(d, 0.0055 * L).addScaledVector(nn, -0.0015 * L)); }
  /* أمان: النقطة ما تتحرك لو أي مثلث حولها يصغر أو ينقلب (زاوية حادة بالحافة) */
  const tri = new Map(); for (let t = 0; t < ix.length; t += 3) for (let k = 0; k < 3; k++) { const w = wid[ix[t + k]]; if (!mv.has(w)) continue; const l = tri.get(w); if (l) l.push(t); else tri.set(w, [t]); }
  const A = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], cr = (a, b, c) => b.clone().sub(a).cross(c.clone().sub(a));
  /* مع حركة كل النقاط مع بعض (نقطتين بنفس المثلث ممكن يطوونه): نلغي حركة نقاط أي مثلث يخرب، ونعيد لين ما يبقى شي */
  for (let it = 0; it < 6; it++) { let bad = 0;
    for (const [w] of [...mv]) for (const t of tri.get(w) || []) { for (let k = 0; k < 3; k++) A[k].fromBufferAttribute(P, ix[t + k]); const n0 = cr(A[0], A[1], A[2]); for (let k = 0; k < 3; k++) { const q2 = mv.get(wid[ix[t + k]]); if (q2) A[k].copy(q2); } const n1 = cr(A[0], A[1], A[2]);
      if (n1.dot(n0) < 0.8 * n0.lengthSq()) { for (let k = 0; k < 3; k++) if (mv.delete(wid[ix[t + k]])) bad++; } }
    if (!bad) break; }
  for (let i = 0; i < n; i++) { const p = mv.get(wid[i]); if (p) P.setXYZ(i, p.x, p.y, p.z); } P.needsUpdate = true;
}
/* نقاط قطعتين بنفس المكان (حد قطعة الصدر مع الجسم): اتجاه سطح واحد، فما يبان خط */
function jointN(a, b, r) {
  const M = meshTo(b, a), NM = new THREE.Matrix3().getNormalMatrix(M), NI = NM.clone().invert(), PA = a.geometry.attributes.position, NA = a.geometry.attributes.normal, PB = b.geometry.attributes.position, NB = b.geometry.attributes.normal; if (!NA || !NB) return;
  const mp = new Map(), v = new THREE.Vector3(), u = new THREE.Vector3(), n = new THREE.Vector3(), key = (x, y, z) => x + ',' + y + ',' + z;
  for (let i = 0; i < PA.count; i++) { v.fromBufferAttribute(PA, i); const k = key(Math.floor(v.x / r), Math.floor(v.y / r), Math.floor(v.z / r)); const l = mp.get(k); if (l) l.push(i); else mp.set(k, [i]); }
  for (let j = 0; j < PB.count; j++) {
    v.fromBufferAttribute(PB, j).applyMatrix4(M); const cx = Math.floor(v.x / r), cy = Math.floor(v.y / r), cz = Math.floor(v.z / r), hit = [];
    for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) { const l = mp.get(key(cx + x, cy + y, cz + z)); if (l) for (const i of l) if (u.fromBufferAttribute(PA, i).distanceTo(v) < r) hit.push(i); }
    if (!hit.length) continue; n.fromBufferAttribute(NB, j).applyMatrix3(NM).normalize(); for (const i of hit) n.add(u.fromBufferAttribute(NA, i).normalize()); n.normalize();
    for (const i of hit) NA.setXYZ(i, n.x, n.y, n.z); u.copy(n).applyMatrix3(NI).normalize(); NB.setXYZ(j, u.x, u.y, u.z);
  }
  NA.needsUpdate = true; NB.needsUpdate = true;
}
function weldN(P, ix, q) {
  const n = P.count, kk = new Int32Array(n), mp = new Map(), v = new THREE.Vector3(); let id = 0;
  for (let i = 0; i < n; i++) { v.fromBufferAttribute(P, i); const k = Math.round(v.x / q) + ',' + Math.round(v.y / q) + ',' + Math.round(v.z / q); let j = mp.get(k); if (j === undefined) { j = id++; mp.set(k, j); } kk[i] = j; }
  const acc = new Float32Array(id * 3), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let t = 0; t < ix.length; t += 3) {
    a.fromBufferAttribute(P, ix[t]); b.fromBufferAttribute(P, ix[t + 1]); c.fromBufferAttribute(P, ix[t + 2]); c.sub(b); b.sub(a); b.cross(c);
    for (let k = 0; k < 3; k++) { const j = kk[ix[t + k]] * 3; acc[j] += b.x; acc[j + 1] += b.y; acc[j + 2] += b.z; }
  }
  const out = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const j = kk[i] * 3; v.set(acc[j], acc[j + 1], acc[j + 2]).normalize(); out[i * 3] = v.x; out[i * 3 + 1] = v.y; out[i * 3 + 2] = v.z; }
  return out;
}
/* بعد تغيير الشكل: اتجاه السطح الأصلي يلف بنفس مقدار ما تغيّر الشكل، فالضوء والظل يتبعون الشكل الجديد (استدارة الصدر وحدوده) */
function reNormal(geo, P0, amt = 0.7, AM = null) {
  const P = geo.attributes.position, N = geo.attributes.normal; if (!N || !geo.index) return;
  geo.computeBoundingBox(); const bb = geo.boundingBox, q = Math.max(1e-6, (bb.max.y - bb.min.y) * 2e-4), ix = geo.index.array;
  const n0 = weldN(P0, ix, q), n1 = weldN(P, ix, q), a = new THREE.Vector3(), b = new THREE.Vector3(), w = new THREE.Vector3(), qt = new THREE.Quaternion();
  for (let i = 0; i < P.count; i++) {
    a.set(n0[i * 3], n0[i * 3 + 1], n0[i * 3 + 2]); b.set(n1[i * 3], n1[i * 3 + 1], n1[i * 3 + 2]); if (a.lengthSq() < 0.5 || b.lengthSq() < 0.5 || a.dot(b) > 0.99999) continue;
    /* مو كامل (٧٠٪): الوادي بين الصدرين كان يصير بقعة غامقة */
    const am = AM ? AM[i] : amt; if (am <= 0) continue; qt.setFromUnitVectors(a, b); qt.slerp(I_Q, 1 - am); w.fromBufferAttribute(N, i).applyQuaternion(qt).normalize(); N.setXYZ(i, w.x, w.y, w.z);
  }
  N.needsUpdate = true;
}
/* المواقع بدقة كاملة: الملف مضغوط (القيم بين -١ و١ لكل قطعة)، فأي نقطة تطلع برّا المدى تنقص (تتسطح). نحولها قبل أي تعديل */
function ownPos(geo) {
  const P = geo.attributes.position; if (!P || (!P.normalized && P.array instanceof Float32Array)) return;
  const a = new Float32Array(P.count * 3), v = new THREE.Vector3(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); a[i * 3] = v.x; a[i * 3 + 1] = v.y; a[i * 3 + 2] = v.z; }
  geo.setAttribute('position', new THREE.BufferAttribute(a, 3));
}
/* تنعيم الشبكة بمنطقة: كل ضلع أطول من الحد (ونصه داخل المنطقة) ينقسم بالنص، والمثلثات اللي حوله تنقسم معه (ما فيه شقوق).
   النقطة الجديدة تاخذ معدل طرفي الضلع: المكان، الاتجاه، الخامة، والعظام (أقوى ٤) */
function refine(geo, inR, maxE, iters) {
  if (!geo.index) return;
  const G4 = ['getX', 'getY', 'getZ', 'getW'], A = {};
  for (const [k, a] of Object.entries(geo.attributes)) { const arr = []; for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) arr.push(a[G4[c]](i)); A[k] = { s: a.itemSize, d: arr }; }
  let ix = Array.from(geo.index.array), n = geo.attributes.position.count, done = false; const p = new THREE.Vector3(), q = new THREE.Vector3(), mid = new THREE.Vector3(), PA = A.position.d;
  for (let it = 0; it < iters && !done; it++) {
    const wm = new Map(), wid = new Int32Array(n), qq = 1e-5; let nw = 0;
    for (let i = 0; i < n; i++) { const kk = Math.round(PA[i * 3] / qq) + ',' + Math.round(PA[i * 3 + 1] / qq) + ',' + Math.round(PA[i * 3 + 2] / qq); let w = wm.get(kk); if (w === undefined) { w = nw++; wm.set(kk, w); } wid[i] = w; }
    const mark = new Set(), ek = (a, b) => (wid[a] < wid[b] ? wid[a] * nw + wid[b] : wid[b] * nw + wid[a]);
    for (let t = 0; t < ix.length; t += 3) for (let e = 0; e < 3; e++) { const a = ix[t + e], b = ix[t + (e + 1) % 3]; p.fromArray(PA, a * 3); q.fromArray(PA, b * 3); if (p.distanceTo(q) <= maxE) continue; mid.addVectors(p, q).multiplyScalar(0.5); if (inR(mid)) mark.add(ek(a, b)); }
    if (!mark.size) { done = true; break; }
    const mids = new Map(), mv = (a, b) => { const key = a < b ? a * n + b : b * n + a; let m = mids.get(key); if (m !== undefined) return m; m = n + mids.size; mids.set(key, m);
      for (const [k, o] of Object.entries(A)) { if (k === 'skinIndex' || k === 'skinWeight') continue; for (let c = 0; c < o.s; c++) o.d.push((o.d[a * o.s + c] + o.d[b * o.s + c]) / 2); if (k === 'normal') { const j = m * 3; p.fromArray(o.d, j).normalize(); o.d[j] = p.x; o.d[j + 1] = p.y; o.d[j + 2] = p.z; } }
      if (A.skinIndex && A.skinWeight) { const bw = new Map(); for (const u of [a, b]) for (let c = 0; c < 4; c++) { const bi = A.skinIndex.d[u * 4 + c], w = A.skinWeight.d[u * 4 + c] / 2; if (w > 0) bw.set(bi, (bw.get(bi) || 0) + w); }
        const top = [...bw].sort((x, y) => y[1] - x[1]).slice(0, 4), sum = top.reduce((s0, e) => s0 + e[1], 0) || 1; for (let c = 0; c < 4; c++) { A.skinIndex.d.push(top[c] ? top[c][0] : 0); A.skinWeight.d.push(top[c] ? top[c][1] / sum : 0); } }
      return m; };
    const out = [];
    for (let t = 0; t < ix.length; t += 3) {
      let v0 = ix[t], v1 = ix[t + 1], v2 = ix[t + 2], m0 = mark.has(ek(v0, v1)), m1 = mark.has(ek(v1, v2)), m2 = mark.has(ek(v2, v0)); const c = m0 + m1 + m2;
      if (!c) { out.push(v0, v1, v2); continue; }
      if (c === 3) { const a = mv(v0, v1), b = mv(v1, v2), e = mv(v2, v0); out.push(v0, a, e, a, v1, b, e, b, v2, a, b, e); continue; }
      /* نلف المثلث: ضلع واحد مقسوم يصير الأول، ولو ضلعين فاللي ما ينقسم يصير الأخير */
      if (c === 1) { if (m1) [v0, v1, v2] = [v1, v2, v0]; else if (m2) [v0, v1, v2] = [v2, v0, v1]; const a = mv(v0, v1); out.push(v0, a, v2, a, v1, v2); continue; }
      if (!m0) [v0, v1, v2] = [v1, v2, v0]; else if (!m1) [v0, v1, v2] = [v2, v0, v1];
      const a = mv(v0, v1), b = mv(v1, v2); out.push(a, v1, b, v0, a, b, v0, b, v2);
    }
    ix = out; n += mids.size;
  }
  for (const [k, o] of Object.entries(A)) geo.setAttribute(k, new THREE.BufferAttribute(k === 'skinIndex' ? new Uint16Array(o.d) : new Float32Array(o.d), o.s));
  geo.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(ix) : new Uint16Array(ix), 1));
}
/* في جسم المايوه قطعة جلد ثانية تحت الجلد الأساسي عند أعلى الصدر (مخفية). التشكيل يحط الثنتين على نفس السطح فيتداخلون:
   نشيل مثلثات القطعة المخفية اللي الجلد الأساسي مغطيها (ما كانت تبين أصلاً) */
function dropHidden(geo, pr, zTol) {
  const P = geo.attributes.position, ix = geo.index.array, n = P.count, par = new Int32Array(n), X = new Float32Array(n), H = new Float32Array(n), Z = new Float32Array(n), q = [0, 0, 0];
  for (let i = 0; i < n; i++) { par[i] = i; pr(i, q); X[i] = q[0]; H[i] = q[1]; Z[i] = q[2]; }
  const fd = (x) => { while (par[x] !== x) x = par[x] = par[par[x]]; return x; };
  for (let k = 0; k < ix.length; k += 3) { const a = fd(ix[k]); par[fd(ix[k + 1])] = a; par[fd(ix[k + 2])] = a; }
  const reg = [], cnt = new Map();
  for (let k = 0; k < ix.length; k += 3) { const a = ix[k], b = ix[k + 1], c = ix[k + 2], cx = (X[a] + X[b] + X[c]) / 3, ch = (H[a] + H[b] + H[c]) / 3; if (Z[a] > 0.05 && Z[b] > 0.05 && Z[c] > 0.05 && Math.abs(cx) < 0.2 && ch > -0.1 && ch < 0.3) { reg.push(k); const r = fd(a); cnt.set(r, (cnt.get(r) || 0) + 1); } }
  let main = -1, best = 0; for (const [r, c] of cnt) if (c > best) { best = c; main = r; } if (cnt.size < 2) return 0;
  const G = new Map(), cs = 0.01, ck = (i, j) => i * 4096 + j;
  for (const k of reg) { if (fd(ix[k]) !== main) continue; const a = ix[k], b = ix[k + 1], c = ix[k + 2];
    for (let i = Math.floor(Math.min(X[a], X[b], X[c]) / cs); i <= Math.floor(Math.max(X[a], X[b], X[c]) / cs); i++) for (let j = Math.floor(Math.min(H[a], H[b], H[c]) / cs); j <= Math.floor(Math.max(H[a], H[b], H[c]) / cs); j++) { const key = ck(i, j); let l = G.get(key); if (!l) G.set(key, (l = [])); l.push(k); } }
  /* نقطة مغطاة = تحتها مثلث من الجلد الأساسي على نفس العمق تقريباً */
  const cov = (cx, ch, cz) => { const l = G.get(ck(Math.floor(cx / cs), Math.floor(ch / cs))); if (!l) return false;
    for (const m of l) { const p0 = ix[m], p1 = ix[m + 1], p2 = ix[m + 2], den = (H[p1] - H[p2]) * (X[p0] - X[p2]) + (X[p2] - X[p1]) * (H[p0] - H[p2]); if (Math.abs(den) < 1e-12) continue;
      const u = ((H[p1] - H[p2]) * (cx - X[p2]) + (X[p2] - X[p1]) * (ch - H[p2])) / den, w = ((H[p2] - H[p0]) * (cx - X[p2]) + (X[p0] - X[p2]) * (ch - H[p2])) / den, t = 1 - u - w;
      if (u < -1e-3 || w < -1e-3 || t < -1e-3) continue; if (Math.abs(u * Z[p0] + w * Z[p1] + t * Z[p2] - cz) < zTol) return true; }
    return false; };
  const VC = new Int8Array(n), vc = (i) => { if (!VC[i]) VC[i] = cov(X[i], H[i], Z[i]) ? 1 : 2; return VC[i] === 1; }, drop = new Set();
  /* نشيل المثلث بس إذا هو كله مغطى (رؤوسه الثلاثة ونصه)، عشان ما تنفتح فتحات على الحافة */
  for (const k of reg) { if (fd(ix[k]) === main) continue; const a = ix[k], b = ix[k + 1], c = ix[k + 2];
    if (vc(a) && vc(b) && vc(c) && cov((X[a] + X[b] + X[c]) / 3, (H[a] + H[b] + H[c]) / 3, (Z[a] + Z[b] + Z[c]) / 3)) drop.add(k); }
  if (!drop.size) return 0;
  const out = []; for (let k = 0; k < ix.length; k += 3) if (!drop.has(k)) out.push(ix[k], ix[k + 1], ix[k + 2]);
  geo.setIndex(n > 65535 ? new THREE.Uint32BufferAttribute(out, 1) : new THREE.Uint16BufferAttribute(out, 1)); return drop.size;
}
const smax = (a, b, r) => { const q = Math.max(r - Math.abs(a - b), 0) / r; return Math.max(a, b) + q * q * r * 0.25; };
/* lo = لبس واسع (كارديغان): ما يلتصق على الورك ولا يطلع ورا مثل الجسم */
/* شكل جسم البنات، مقاس على المرجع (صور بلبس البحر من قدّام وجنب وورا): نسب الخصر للورك، ارتفاع الخصر، انحناء أسفل الظهر، بروز الورك من ورا،
   امتلاء الصدر فوق، الركبة وبطة الساق والكاحل. القيم بوحدة طول الجذع (L) أو نسبة من القوام k.
   wu ارتفاع الخصر، wx/wz نحف الخصر عرض/عمق، hx عرض الورك، gz/gu/gp استدارة الورك من ورا (مقدار/ارتفاع/دفع)، lu أسفل الظهر،
   wdu ارتفاع أنحف عمق، ue/ru انحدار الصدر فوق ونصف قطره، tf/tt امتلاء الفخذ فوق واستدقاقه، kn الركبة، cf بطة الساق، an فوق الكاحل، cd عمق الساق تحت */
const BODY_Q = { wu: 0.0375, wx: 0.085, wz: 0.08, hx: 0.0325, gz: 0.05, gu: -0.02, gp: 0.04, lu: 0.02, wdu: 0.0, ue: 1.55, ru: 0.03, tf: 0.02, tt: 0.02, kn: 0.145, cf: 0.08, an: 0.04, cd: 0.04 };
function shapeBody(mesh, g, k, skirtUV, hem, sw, cal, bm, lo) {
  const Q = BODY_Q;
  const lf = lo & 1 ? 0.35 : 1, lb = lo & 2 ? 0.3 : 1;
  if (!k && !(sw && g === 'f')) return null;
  const geo = mesh.geometry.clone(); mesh.geometry = geo; ownPos(geo);
  const sk = mesh.skeleton, B = sk.bones, inv = mesh.bindMatrix.clone().invert(), _m4 = new THREE.Matrix4();
  const at = (n) => { const i = B.findIndex((b) => b.name === n); return i < 0 ? null : new THREE.Vector3().setFromMatrixPosition(_m4.copy(sk.boneInverses[i]).invert()).applyMatrix4(inv); };
  const pel = at('Bip01_Pelvis'), sp1 = at('Bip01_Spine1'), sp2 = at('Bip01_Spine2'), nk = at('Bip01_Neck'), lt = at('Bip01_L_Thigh'), rt = at('Bip01_R_Thigh');
  if (!pel || !sp1 || !sp2 || !nk || !lt || !rt) return geo;
  const up = nk.clone().sub(pel).normalize(), L = nk.distanceTo(pel), side = lt.clone().sub(rt); side.addScaledVector(up, -side.dot(up)).normalize(); const fwd = new THREE.Vector3().crossVectors(up, side);
  const sp = at('Bip01_Spine') || sp1, v = new THREE.Vector3(), d = new THREE.Vector3();
  /* الارتفاعات من العظام: الخصر فوق عظمة الظهر الأولى بشوي، الورك عند الحوض، الصدر تحت عظمة الظهر الثالثة */
  const hW = sp.clone().sub(pel).dot(up) + 0.06 * L, hWf = hW + Q.wu * L, hH = lt.clone().sub(pel).dot(up) - 0.03 * L, hG = hH + Q.gu * L, hB = sp2.clone().sub(pel).dot(up) - 0.07 * L, hC = sp2.clone().sub(pel).dot(up) + 0.12 * L;
  /* الأمام: الجهة اللي فيها الصدر أبرز */
  { const P1 = geo.attributes.position; let fz = 0; for (let i = 0; i < P1.count; i++) { v.fromBufferAttribute(P1, i).sub(pel); const h = v.dot(up); if (Math.abs(h - hB) < 0.05 * L) fz += v.dot(fwd); } if (fz < 0) fwd.negate(); }
  /* شبكة أنعم بمنطقة الصدر قبل الشكل، عشان الاستدارة تطلع ناعمة بدون زوايا */
  if (g === 'f' && cal) { const hc0 = hB + 0.012 * L; dropHidden(geo, (i, q) => { d.fromBufferAttribute(geo.attributes.position, i).sub(pel); q[0] = d.dot(side) / L; q[1] = (d.dot(up) - hc0) / L; q[2] = d.dot(fwd) / L; }, 0.02); refine(geo, (p) => { d.copy(p).sub(pel); const h = (d.dot(up) - hc0) / L, x = Math.abs(d.dot(side)) / L, z = d.dot(fwd) / L; return z > 0.05 && x < 0.33 && h > -0.1 && h < 0.27; }, 0.016 * L, 3);
    /* ورا الورك: مثلثات أنعم، عشان الاستدارة تطلع منحنى مو زوايا */
    refine(geo, (p) => { d.copy(p).sub(pel); const h = (d.dot(up) - hc0) / L, x = Math.abs(d.dot(side)) / L, z = d.dot(fwd) / L; return z < -0.03 && x < 0.3 && h > -1.0 && h < -0.3; }, 0.022 * L, 2); }
  const P0 = g === 'f' ? new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 3), 3) : null;
  if (P0) { const v0 = new THREE.Vector3(), PP = geo.attributes.position; for (let i = 0; i < PP.count; i++) { v0.fromBufferAttribute(PP, i); P0.setXYZ(i, v0.x, v0.y, v0.z); } }
  const P = geo.attributes.position, SI = geo.attributes.skinIndex, SW = geo.attributes.skinWeight, tb = new Set(TORSO.map((n) => B.findIndex((b) => b.name === n)).filter((i) => i >= 0));
  const bell = (h, c, w) => Math.exp(-((h - c) * (h - c)) / (2 * w * w)); let AM = null;
  for (let i = 0; i < P.count; i++) {
    let t = 0; for (let q = 0; q < 4; q++) if (tb.has(SI.getComponent(i, q))) t += SW.getComponent(i, q); if (t < 0.02) continue;
    v.fromBufferAttribute(P, i); d.copy(v).sub(pel); const h = d.dot(up), x = d.dot(side), z = d.dot(fwd);
    const ax = Math.max(0, Math.min(1, h / Math.max(1e-6, sp2.clone().sub(pel).dot(up)))); const cx = 0, cz = (sp1.clone().sub(pel).dot(fwd)) * ax;
    let sx = 0, sz = 0;
    let fw = 0, bo = 0;
    if (g === 'f') {
      /* الخصر يضيق والورك يتسع بانتقال ناعم (بدون عتبة عند الخصر) */
      const up2 = 1 - sst0(hWf - 0.05 * L, hWf + 0.05 * L, h), w = bell(h, hWf, 0.085 * L), hp = bell(h, hH, 0.1 * L) * (0.3 + 0.7 * up2), bb = bell(h, hB, 0.06 * L), gb = bell(h, hG, 0.1 * L) * (0.3 + 0.7 * up2), wd = bell(h, hWf + Q.wdu * L, 0.085 * L); sx = (-Q.wx * w * (lo & 1 ? 0.45 : 1) + Q.hx * hp * lf) * k; sz = (-Q.wz * wd * (lo & 1 ? 0.45 : 1) + (z - cz < 0 ? Q.gz * gb * lf : 0.02 * bb)) * k;
      const zf = z - cz;
      /* الصدر: شكلين طبيعيين على الجنبين (مو تكبير للقفص كله)، تحت القماش.
         مثل الحقيقة: أملى تحت ومنحدر هادي فوق لين عظمة الترقوة، ويميلون شوي للبرّا.
         بلبس البحر: بينهم وادي خفيف، وتحت خط الحزام انثناءة ناعمة */
      if (zf > 0 && !(cal)) {
        const hc = hB + 0.012 * L, dh = h - hc, sg2 = dh < 0 ? 0.052 * L : 0.095 * L, vt = Math.exp(-(dh * dh) / (2 * sg2 * sg2)) * (1 - sst0(hc + 0.09 * L, hc + 0.135 * L, h)), ax2 = Math.abs(x - cx);
        const kb = sw ? 0.55 + k : k, zr = Math.min(1, zf / (0.08 * L)), amp = (sw ? 0.034 : 0.03) * L * kb * vt * bell(ax2, 0.165 * L, 0.08 * L) * zr;
        fw = amp; if (sw) { fw -= 0.012 * L * (0.6 + 0.4 * kb) * vt * bell(ax2, 0, 0.04 * L) * zr; fw -= 0.006 * L * (0.5 + 0.5 * kb) * bell(h, hc - 0.105 * L, 0.018 * L) * bell(ax2, 0.165 * L, 0.1 * L) * zr; }
        bo = amp;
      }
    }
    else { const w = bell(h, hW, 0.1 * L), ch = bell(h, hC + 0.04 * L, 0.13 * L); sx = (-0.05 * w + 0.055 * ch) * k; sz = (-0.04 * w + 0.03 * ch) * k; }
    /* bo: الصدر يميل شوي للبرّا مثل الطبيعي */
    v.addScaledVector(side, ((x - cx) * sx + Math.sign(x - cx) * 0.2 * bo) * t).addScaledVector(fwd, ((z - cz) * sz + fw) * t); P.setXYZ(i, v.x, v.y, v.z);
  }
  /* الصدر مثل الحقيقة (مرجع بلبس البحر): كرتين ناعمتين قريبتين من بعض فوق جدار الصدر، بدل الانتفاخ العريض الأصلي.
     تحت: استدارة كاملة لين طية واضحة عند الحزام. فوق: انحدار هادي لين الترقوة. بينهم خط عميق (لبس البحر)، أو قماش يجسّر بينهم (الفساتين والقمصان).
     القيم بوحدة طول الجذع، والارتفاع من مركز الصدر */
  if (g === 'f' && cal) {
    const N = geo.attributes.normal, hc = hB + 0.012 * L, nn = new THREE.Vector3(), kk = Math.max(0, k); AM = new Float32Array(P.count).fill(0.7);
    const D = (sw ? 0.085 : 0.05) + (sw ? 0.022 : 0.024) * kk, xc = 0.116 + 0.004 * kk, rx = 0.122 + 0.008 * kk, rd = 0.083, ru = 0.2 + Q.ru + 0.01 * kk, hg = -0.006;
    const kc = sw ? 0.006 : bm === 'open' ? 0.02 : 0.045, push = (sw ? 0.02 : bm === 'open' ? 0.012 : 0.006) * (0.6 + 0.2 * kk);
    const zw = (x, h) => { const q = Math.min(1, Math.max(0, (h - cal.hd) / (cal.hu - cal.hd))); return cal.zd + (cal.zu - cal.zd) * q - (cal.ad + (cal.au - cal.ad) * q) * x * x; };
    /* med = الجهة اللي صوب النص: أكمل وأقرب للثاني. فوق ينحدر بهدوء (أس أكبر)، وتحت دائري لين الطية (أس نص) */
    /* صوب النص الكرة أعرض شوي (يتلاقون لين تحت)، وتنزل بهدوء بدل حافة حادة */
    const globe = (dx, med, dh) => { const a = dx / (med ? rx * 1.12 : rx), b = dh / (dh > 0 ? ru : rd), r2 = a * a + b * b; if (r2 >= 1) return 0; const s2 = (b * b) / Math.max(1e-9, r2), es = med ? 0.55 : 1.0, e = es + ((dh > 0 ? Q.ue : med ? 0.8 : 0.5) - es) * s2; return D * Math.pow(1 - r2, e); };
    /* النقاط اللي بنفس المكان (حدود قطع الجسم) تتحرك نفس الحركة بالضبط، وإلا تنفتح فتحة أو تتداخل القطع */
    const WK = new Map(), wq = (i) => Math.round(P.getX(i) * 1e5) + ',' + Math.round(P.getY(i) * 1e5) + ',' + Math.round(P.getZ(i) * 1e5), TW = new Float32Array(P.count), FW = new Float32Array(P.count);
    for (let i = 0; i < P.count; i++) {
      let t = 0; for (let q = 0; q < 4; q++) if (tb.has(SI.getX ? [SI.getX(i), SI.getY(i), SI.getZ(i), SI.getW(i)][q] : 0)) t += [SW.getX(i), SW.getY(i), SW.getZ(i), SW.getW(i)][q];
      let fm = 1; if (N) { nn.fromBufferAttribute(N, i); fm = sst0(0.05, 0.35, nn.dot(fwd)); }
      const k0 = wq(i); let e = WK.get(k0); if (!e) WK.set(k0, (e = [0, 0, 0])); e[0] += t; e[1] += fm; e[2]++;
    }
    for (let i = 0; i < P.count; i++) { const e = WK.get(wq(i)); TW[i] = e[0] / e[2]; FW[i] = e[1] / e[2]; }
    for (let i = 0; i < P.count; i++) {
      const t = TW[i]; if (t < 0.02) continue;
      v.fromBufferAttribute(P, i); d.copy(v).sub(pel); const h = (d.dot(up) - hc) / L, x0 = d.dot(side) / L, z = d.dot(fwd) / L; if (h < -0.32 || h > 0.3 || z < 0.05) continue;
      const fm = FW[i]; if (fm <= 0) continue;
      const ax0 = Math.abs(x0), u = ax0 / 0.09, vb = Math.exp(-((h - hg) * (h - hg)) / (2 * 0.09 * 0.09)), ax = ax0 - push * u * Math.exp((1 - u * u) / 2) * vb;
      /* تحت بالنص: الصدرين ينزلون بهدوء لين نص الحزام (مثل الحقيقة)، بدل حفرة بينهم */
      const cen = Math.exp(-(ax * ax) / (2 * 0.045 * 0.045)) * sst0(-0.015, -0.075, h);
      const core = (1 - sst0(0.2, 0.3, ax)) * sst0(-0.125, -0.088, h) * (1 - sst0(0.15, 0.23, h)) * (1 - 0.7 * cen * sst0(-0.075, -0.058, h)), fl = z - core * Math.max(0, z - zw(ax, h)), dh = h - hg;
      /* فوق الخط بين الصدرين وادي ناعم، ويصير حاد بس تحت (لما يلتقون) */
      /* كل كرة تطلع من سطح الجسم نفسه (فأطرافها تلتقي فيه بدون درج)، والثنتين يلتقون بالنص بخط */
      const g1 = globe(ax - xc, ax < xc, dh), g2 = globe(ax + xc, true, dh), gm = (g1 > 0 && g2 > 0 ? smax(g1, g2, kc + 0.022 * sst0(0.0, 0.075, h)) : Math.max(g1, g2)) * (1 - 0.65 * cen), T = fl + gm;
      const lat = gm > 0 ? 0.22 * gm * sst0(0, 0.8, (ax - xc) / rx) : 0, sx = Math.sign(x0) * (ax - ax0 + lat), w = t * fm;
      v.addScaledVector(side, sx * L * w).addScaledVector(fwd, (T - z) * L * w); P.setXYZ(i, v.x, v.y, v.z);
      /* تحت الطية (البطن): اتجاه السطح الأصلي، وإلا المثلثات الكبيرة هناك تاخذ ظل الطية وتطلع خطوط غامقة (إلا نص الحزام: شكله تغيّر) */
      if (AM && h < -0.03 && gm < 0.002 && !(ax < 0.05 && h > -0.097)) AM[i] = 0;
    }
  }
  /* من الجنب مثل الإنسان (للنساء): أسفل الظهر يدخل شوي، وتحته استدارة الورك من ورا، وتنزل ناعمة على الفخذ.
     العظام هنا: الحوض والظهر والفخذين (أغلب نقاط الورك معلّقة بالفخذ) */
  if (g === 'f') {
    const hb = new Set(['Bip01_Pelvis', 'Bip01_Spine', 'Bip01_Spine1', 'Bip01_L_Thigh', 'Bip01_R_Thigh'].map((n) => B.findIndex((b) => b.name === n)).filter((i) => i >= 0)), czH = sp1.clone().sub(pel).dot(fwd);
    for (let i = 0; i < P.count; i++) {
      let t = 0; for (let q = 0; q < 4; q++) if (hb.has(SI.getComponent(i, q))) t += SW.getComponent(i, q); if (t < 0.05) continue;
      v.fromBufferAttribute(P, i); d.copy(v).sub(pel); const h = d.dot(up), x = d.dot(side), cz = czH * Math.max(0, Math.min(1, h / Math.max(1e-6, sp2.clone().sub(pel).dot(up)))), zf = d.dot(fwd) - cz; if (zf >= 0) continue;
      const bk = Math.min(1, -zf / (0.07 * L)), cxw = bell(x, 0, 0.13 * L);
      /* fwd لقدّام: أسفل الظهر يتحرك لقدّام (يدخل)، والورك لورا (يطلع) */ const f = (0.022 * bell(h, hWf + Q.lu * L, 0.085 * L) - Q.gp * bell(h, hG - 0.03 * L, 0.1 * L)) * L * k * bk * cxw * Math.min(1, t) * lf;
      if (Math.abs(f) > 1e-6) { v.addScaledVector(fwd, f); P.setXYZ(i, v.x, v.y, v.z); }
    }
  }
  /* الفخذ: امتلاء طبيعي فوق (يزيد مع القوام)، وما يلمس التنورة (الشريط النص بالخامة) */
  const lc = at('Bip01_L_Calf'), rc = at('Bip01_R_Calf'), UV = geo.attributes.uv;
  if (g === 'f' && lc && rc) {
    const kq = Math.min(1, Math.max(0, k) / 1.5), lfo = at('Bip01_L_Foot'), rfo = at('Bip01_R_Foot'), ax = new THREE.Vector3(), sL = new THREE.Vector3(), fL = new THREE.Vector3(), bx = (n) => B.findIndex((b) => b.name === n);
    const legs = [[bx('Bip01_L_Thigh'), lt, lc, 0], [bx('Bip01_R_Thigh'), rt, rc, 0]];
    if (lfo && rfo) legs.push([bx('Bip01_L_Calf'), lc, lfo, 1], [bx('Bip01_R_Calf'), rc, rfo, 1]);
    for (const [bi, A, C, sh] of legs) {
      if (bi < 0) continue; ax.copy(C).sub(A); const len = ax.length(); ax.divideScalar(len);
      sL.copy(side).addScaledVector(ax, -side.dot(ax)).normalize(); fL.copy(fwd).addScaledVector(ax, -fwd.dot(ax)).normalize();
      for (let i = 0; i < P.count; i++) {
        let tw = 0; for (let q = 0; q < 4; q++) if (SI.getComponent(i, q) === bi) tw += SW.getComponent(i, q); if (tw < 0.05) continue;
        if (skirtUV && UV) { const u = UV.getX(i); if (u > 0.355 && u < 0.645) continue; }
        v.fromBufferAttribute(P, i); d.copy(v).sub(A); const s = d.dot(ax) / len; if (s < -0.15 || s > (sh ? 1.0 : 1.15)) continue;
        d.addScaledVector(ax, -d.dot(ax)); const sd = d.dot(sL), fd = d.dot(fL);
        let gain = 0, wg = 0, dg = 0;
        if (!sh) {
          /* الفخذ: فوق ممتلئ، ويستدق شوي لين الركبة (مثل الحقيقة، مو عمود). تحت التنورة ما يكبر (ما يطلع منها) */
          const hm = hem ? Math.min(1, Math.max(0, (hem - 0.02 - (1 - s)) / 0.06)) : 1;
          if (s <= 0.95) gain = (Q.tf * k * bell(s, 0.25, 0.22) - Q.tt * Math.max(0, k) * bell(s, 0.72, 0.14) * lb) * lf * hm;
          /* الركبة أنحف من الجنب (عرض بس) */
          wg = -Q.kn * bell(s, 1.0, 0.12) * lb * kq;
        } else {
          /* الساق: الركبة نحيفة، بعدها بطة الساق، وتستدق لين الكاحل (مثل المرجع) */
          wg = (-Q.kn * bell(s, 0.0, 0.12) + Q.cf * bell(s, 0.27, 0.12) * (hem ? 0 : 1) - Q.an * bell(s, 0.74, 0.14)) * lb * kq;
          dg = -Q.cd * bell(s, 0.55, 0.18) * lb * kq;
        }
        v.addScaledVector(d, gain * tw).addScaledVector(sL, sd * wg * tw).addScaledVector(fL, fd * dg * tw); P.setXYZ(i, v.x, v.y, v.z);
      }
    }
  }
  P.needsUpdate = true; if (P0) reNormal(geo, P0, 0.7, AM); geo.computeBoundingSphere(); return geo;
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
  const [P, O, TXM, LGO, TXL, CXT, RFO] = await preloadReal(pp, po); const OD = OUTFITS[po], jw = opt && opt.jw > 0 && PEOPLE[pp].g === 'f' ? opt.jw : 0, ln = OD.legs && opt && opt.ln > 0 ? opt.ln : 0;
  const obj = skClone(O.scene); obj.name = 'real';
  const bones = {}; let body = null, chest = null;
  obj.traverse((o) => { if (o.isBone) bones[o.name] = o; if (o.isSkinnedMesh) { if (/_body$/.test(o.name)) body = o; else if (/_chest$/.test(o.name)) chest = o; } });
  if (body && po === 'f_dress') body.geometry = stitch(body.geometry, body.skeleton);
  const host = (body || chest).parent, sc = new THREE.Color('#' + (face && face.sk ? face.sk : PEOPLE[pp].t)), skin = new THREE.Vector3(sc.r, sc.g, sc.b), mats = [], skels = [], geos = [];
  /* الوجه الخاص: الجسم كله على نفس درجة وجهها — مرجع السطوع هو جلد الجسم عند الرقبة، والتفاوت بين مناطق الخامة يخف، فيصير جلد واحد */
  const NR = face ? { value: 0.356 } : null;
  let cloth = null; if (oc && OUTFITS[po].dc) { const c = new THREE.Color(COLORS[oc].h), d = OUTFITS[po].dc; cloth = { c: new THREE.Vector4(c.r, c.g, c.b, 1), d: new THREE.Vector3(d[0], d[1], d[2]) }; }
  const skR = PEOPLE[pp].g === 'f' ? 0.54 : 0.6, fab = OD.sw && opt && opt.fb === 1 ? 1 : 0, open = !!chest && ((OD.m === 'o_f_dress' && !!OD.tx) || po === 'f_green' || po === 'f_dress'); let SWJ = null, BF = null;
  if (body) {
    const m = body.material.clone(); m.roughness = OD.r || 0.85;
    /* قصّة فستان: خامتها، وساتان ناعم بدون تفاصيل الصوف، والرجول بدون شكل الجزمة */
    if (TXM) { m.map = TXM; m.normalMap = null; }
    if (OD.legs) smoothLegs(body, OD.m, ln, !!LGO);
    if (OD.sw && LGO) { SWJ = swimJoin(body, LGO, OD.m + '/' + OD.lg + '/' + (OD.rf || ''), chest, RFO); body.geometry = SWJ.body; if (SWJ.chest && chest) chest.geometry = SWJ.chest; }
    BF = PEOPLE[pp].g === 'f' ? bustFrame(body) : null; if (BF) BF.k = OD.sw ? 1 : 0.85;
    skinTint(m, skin, false, cloth, skR, fab, OD.sw ? 1 : 0, 0, BF, NR); poreLater(body, m); body.material = m; mats.push(m); skels.push(body.skeleton); const bm = OD.sw ? 'sw' : open ? 'open' : 'closed', sg = shapeBody(body, PEOPLE[pp].g, FIG_K[PEOPLE[pp].g][fg] || 0, (OD.m || 'o_' + po) === 'o_f_dress', undefined, !!OD.sw, OD.sw && BF ? BF.cal : null, bm, OD.lo); if (sg) geos.push(sg);
    /* فتحات الصدر اللي تحتها جلد (فساتين السهرة والبحر، التيشيرت الأخضر، الفستان البني؛ مو قمصان البيجامة بياقتها): طرف الجسم عند قطعة الصدر (حافة الياقة الأصلية) يلتصق بها وياخذ اتجاه سطحها، فما يبان خط */
    /* قطعة الصدر تاخذ نفس شكل الجسم بالضبط (نفس الحساب من نفس العظام)، فما يصير درج ولا خط عند التقائهم */
    let chOwn = false; if (chest && PEOPLE[pp].g === 'f') { const cs = shapeBody(chest, 'f', FIG_K.f[fg] || 0, false, undefined, !!OD.sw, OD.sw && BF ? BF.cal : null, bm); if (cs) { geos.push(cs); chOwn = true; }
      if (OD.sw && sg && cs) jointN(body, chest, 0.006 * (BF ? BF.L : 0.7)); }
    if (BF) bustApex(BF, body);
    if (open && chest && BF) { if (!chOwn) { chest.geometry = chest.geometry.clone(); ownPos(chest.geometry); geos.push(chest.geometry); } chestSkirt(chest, body, BF.L); }
    if (open) { if (!sg) { body.geometry = body.geometry.clone(); ownPos(body.geometry); geos.push(body.geometry); } collarSnap(body.geometry, body, chest); seamNormals(body.geometry); chestSmooth(body.geometry, body, chest); }
  }
  /* رجول حقيقية (قدم بأصابع وصندل بكعب) من جسم ثاني بنفس الهيكل، تحت التنورة */
  if (LGO && body) {
    let s0 = null; LGO.scene.traverse((o) => { if (o.isSkinnedMesh && /_body$/.test(o.name)) s0 = o; });
    if (s0) {
      const m = s0.material.clone(); m.map = TXL; m.color.setRGB(1, 1, 1); m.roughness = skR; skinTint(m, skin, false, null, skR, 0, 0, 0, null, NR);
      const hem = OD.sw ? 0 : Math.max(0.24, LEN_T[ln]), sm = new THREE.SkinnedMesh(SWJ ? SWJ.legs : legsGeo(s0, OD.lg, hem), m); sm.name = 'legs'; sm.position.copy(s0.position); sm.quaternion.copy(s0.quaternion); sm.scale.copy(s0.scale);
      const sk = new THREE.Skeleton(s0.skeleton.bones.map((b) => bones[b.name] || bones.Bip01_Pelvis), s0.skeleton.boneInverses.map((q) => q.clone()));
      /* جسم البحر فوق القدم يغلب عند الالتحام */
      if (SWJ) { m.polygonOffset = true; m.polygonOffsetFactor = 1; m.polygonOffsetUnits = 2; }
      host.add(sm); sm.bind(sk, s0.bindMatrix.clone()); poreLater(sm, m); skels.push(sk); mats.push(m);
      const lg2 = shapeBody(sm, 'f', FIG_K.f[fg] || 0, false, hem || undefined); if (lg2) geos.push(lg2);
    }
  }
  /* قطعة الصدر بفساتين السهرة والبحر: نفس درجة جلد الجسم بالضبط (خامتها القديمة كانت أفتح وأغمق بأماكن، فيبان شكل V) */
  if (chest) { const m = chest.material.clone(); m.color.setRGB(1, 1, 1); if (CXT) m.map = CXT; skinTint(m, skin, !OD.sw, OD.sw ? cloth : null, skR, fab, OD.sw ? 1 : 0, /* لون جلد ثابت بنفس سطوع الجلد اللي حوله (جسم المايوه أغمق من جسم الفستان) */ OD.sw ? neckLum(body, -3.4, -0.5, 3.6, 0.274) : OD.m === 'o_f_dress' && OD.tx ? neckLum(body, -3.4, -0.5, 3.6, 0.356) : 0, BF && body ? frameTo(BF, meshTo(body, chest)) : null, NR); m.roughness = skR; m.polygonOffset = true; m.polygonOffsetFactor = 2; m.polygonOffsetUnits = 2; poreLater(chest, m); chest.material = m; mats.push(m); skels.push(chest.skeleton); }
  P.scene.traverse((s) => {
    if (!s.isSkinnedMesh) return; if (pp === 'nawaf' && /_head$/.test(s.name)) s.geometry = crown(s.geometry, s.skeleton);
    const cov = PEOPLE[pp].g === 'f' && !OD.sw;
    const sink = cov && OD.c !== 'eve' && OD.c !== 'sea';
    const hg0 = /_head$/.test(s.name) ? neckFade(s, body, cov, (OD.m || 'o_' + po) + '/' + fg + '/' + (cov ? 'c' : '') + (sink ? (face ? 'f' : 's') : ''), chest, sink && !face) : s.geometry;
    const hiP = !face && PEOPLE[pp].hi && /_head$/.test(s.name);
    const hg = hiP ? (hg0.userData.nwHi || (hg0.userData.nwHi = smoothHead(hg0))) : face && /_head$/.test(s.name) ? (face.hd && hdShape(hg0, face)) || (face.geo ? faceShape(hg0, face) : hg0) : face && face.hd && /_lash$/.test(s.name) ? hdLash(hg0, face) : hg0;
    if (hg !== hg0 && /_head$/.test(s.name)) rimFade(hg, s, sink);
    const fk = pp + '/' + fg + '/' + (OD.m || po) + (face ? '/' + face.id : '');
    /* الراس الأدق رقبته غير: قطعة الصدر (بالبيجاما وغيرها) كانت مثلثاتها تطلع من رقبته، فنرجعها تحت بكل لبس */
    if (/_head$/.test(s.name) && chest && PEOPLE[pp].g === 'f' && (OD.sw || open || (face && face.hd))) chest.geometry = chestUnder(chest, s, hg, OD.sw ? 0.6 : cov ? 0.58 : 99, fk, body);
    /* الراس الأدق (الوجه الخاص) رقبته غير: جلد الجسم عند الرقبة (بعض اللبس) كانت نقاطه تطلع من فوق رقبة الراس (مثلثات غامقة). نرجعها تحت سطح الرقبة نفسه */
    if (/_head$/.test(s.name) && body && face && face.hd) body.geometry = chestUnder(body, s, hg, OD.sw ? 0.6 : cov ? 0.58 : 99, fk + '/b', null);
    if (face && /_head$/.test(s.name)) { const ms = skinOfFace(face, hg); if (ms) skin.copy(ms); }
    const mt = /_head$/.test(s.name) ? beautyHead(s.material, PEOPLE[pp].g === 'f', skin, skR, OD.sw ? 0.6 : cov ? 0.58 : 0, face ? 1 : 0, NR ? (NR.value = neckLum(body)) : neckLum(body), hairUniforms(s.skeleton, hairFrame(P.scene))) : /_lash$/.test(s.name) ? hairMat(s.material, s.skeleton, hairFrame(P.scene)) : s.material; if (mt !== s.material) mats.push(mt);
    /* الوجه الخاص: نفس قالب الراس، بس خامة وجهه (الخامة مشتركة ومحفوظة، ما تنحذف مع الخامة).
       ومع شكل راسه: تجاعيد القالب المرسومة (خط الابتسامة) أخف، لأن الوجه الجديد ناعم */
    if (face && /_head$/.test(s.name)) { mt.map = face.tex; if (face.hd) mt.normalScale.set(0.12, 0.12); else if (face.geo) mt.normalScale.set(0.3, 0.3); mt.needsUpdate = true; }
    const sm = new THREE.SkinnedMesh(hg, mt); sm.name = s.name; sm.position.copy(s.position); sm.quaternion.copy(s.quaternion); sm.scale.copy(s.scale);
    const sk = new THREE.Skeleton(s.skeleton.bones.map((b) => bones[b.name] || bones.Bip01_Head), s.skeleton.boneInverses.map((m) => m.clone()));
    host.add(sm); sm.bind(sk, s.bindMatrix.clone()); if (/_head$/.test(s.name)) { poreLater(sm, mt); /* وسط الراس: داخل الفم وجهه لداخل الراس، فما يجيه ضو الحدود */ sm.geometry.computeBoundingSphere(); (mt.userData.uHC || (mt.userData.uHC = { value: new THREE.Vector3() })).value.copy(sm.geometry.boundingSphere.center); } if (s.morphTargetDictionary) { sm.updateMorphTargets(); /* أسماء التعابير (رمش، ابتسامة…) من القالب: updateMorphTargets يسميها أرقام بس */ if (hg.morphAttributes.position && hg.morphAttributes.position.length === Object.keys(s.morphTargetDictionary).length) sm.morphTargetDictionary = { ...s.morphTargetDictionary }; } skels.push(sk);
  });
  if (jw && body) { const j = jewel(obj, body, chest, bones, jw); if (j) { mats.push(...j.mats); geos.push(...j.geos); } }
  const lg = PEOPLE[pp].g === 'f' ? legLen(obj, geos) : null;
  return { obj, mats, skels, geos, g: PEOPLE[pp].g, ry: lg ? lg.ry : null, dp: lg ? lg.dp : 0, lq: lg ? lg.lq : null };
}

/* طول الرجل مثل الصور المرجعية (مقاسة من الأمام والخلف والجنبين): الفخذ أطول بـ t والساق بـ c من طولها.
   العظام تنزل، والجلد واللبس ينمطّون على طول العظمة (العرض نفسه)، والجسم كله يصغر شوي عشان الرقبة تبقى بنفس الارتفاع (نفس الطول تقريباً).
   ry: كم نرفع جذر الهيكل (بإحداثيات أبوه) عشان القدم تبقى على الأرض مع كل لقطة حركة. dp: كم ارتفع الحوض */
const LEG_Q = { t: 0.265, c: 0.022 };
function legLen(obj, geos) {
  const Q = LEG_Q; if (!(Q.t > 0 || Q.c > 0)) return null;
  const bn = {}; obj.traverse((o) => { if (o.isBone) bn[o.name] = o; });
  const S = ['L', 'R'].map((s) => ({ th: bn['Bip01_' + s + '_Thigh'], ca: bn['Bip01_' + s + '_Calf'], ft: bn['Bip01_' + s + '_Foot'] }));
  const root = obj.getObjectByName('Bip01'), nk = bn.Bip01_Neck, pel = bn.Bip01_Pelvis;
  if (!root || !nk || !pel || S.some((x) => !x.th || !x.ca || !x.ft)) return null;
  for (const x of S) { x.chain = new Set(); x.th.traverse((o) => { if (o.isBone) x.chain.add(o.name); }); }
  obj.updateMatrixWorld(true);
  const wy = (b) => b.getWorldPosition(_lv).y, f0 = Math.min(wy(S[0].ft), wy(S[1].ft)), n0 = wy(nk), p0 = wy(pel);
  const m4 = new THREE.Matrix4(), tm = new THREE.Matrix4(), v = new THREE.Vector3(), n = new THREE.Vector3(), d = new THREE.Vector3(), done = new Map();
  /* إزاحة نقطة (بإحداثيات الربط) على رجل: الفخذ ينمط من مفصل الورك للركبة، والساق من الركبة للكاحل، وتحت الكاحل ينزل كله */
  const field = (L, p, out) => {
    const sT = clamp01(_lv.subVectors(p, L.H).dot(L.T) / L.T2), sC = clamp01(_lv.subVectors(p, L.K).dot(L.C) / L.C2);
    return out.copy(L.T).multiplyScalar(Q.t * sT).addScaledVector(L.C, Q.c * sC);
  };
  obj.traverse((m) => {
    if (!m.isSkinnedMesh) return;
    const sk = m.skeleton, B = sk.bones, bp = (i) => new THREE.Vector3().setFromMatrixPosition(m4.copy(sk.boneInverses[i]).invert());
    /* قياس الرجلين مرة وحدة لكل هيكل، قبل ما نحرّك عظامه (لو جسمين يتشاركون نفس الهيكل) */
    let legs = done.get(sk);
    if (!legs) {
      legs = S.map((x) => { const ih = B.indexOf(x.th), ik = B.indexOf(x.ca), ia = B.indexOf(x.ft); if (ih < 0 || ik < 0 || ia < 0) return null;
        const H = bp(ih), K = bp(ik), A = bp(ia), T = K.clone().sub(H), C = A.clone().sub(K);
        return { H, K, T, C, T2: T.lengthSq(), C2: C.lengthSq(), aT: T.clone().normalize(), aC: C.clone().normalize(), on: B.map((b) => x.chain.has(b.name)) }; });
      done.set(sk, legs); if (legs.some((l) => !l)) return;
      /* العظام: كل عظمة بالرجل تنزل بنفس إزاحة مكانها (نسخة من المصفوفات لأنها مشتركة مع القالب) */
      const P0 = B.map((b, i) => bp(i)); sk.boneInverses = sk.boneInverses.map((q) => q.clone());
      for (let i = 0; i < B.length; i++) for (const L of legs) if (L.on[i]) { field(L, P0[i], d); if (d.lengthSq() > 1e-12) sk.boneInverses[i].multiply(tm.makeTranslation(-d.x, -d.y, -d.z)); }
    }
    if (legs.some((l) => !l)) return;
    const g = m.geometry, P = g.attributes.position, N = g.attributes.normal, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight; if (!SI || !SW) return;
    const bmI = m.bindMatrix.clone().invert(), nb = new THREE.Matrix3().getNormalMatrix(m.bindMatrix), nbI = nb.clone().invert();
    const np = new Float32Array(P.count * 3), nn = N ? new Float32Array(N.count * 3) : null; let any = false;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(m.bindMatrix); if (nn) n.fromBufferAttribute(N, i).applyMatrix3(nb);
      for (const L of legs) {
        let w = 0; for (let j = 0; j < 4; j++) { const bi = SI.getComponent(i, j); if (L.on[bi]) w += SW.getComponent(i, j); }
        if (w < 1e-4) continue;
        const sT = _lv.subVectors(v, L.H).dot(L.T) / L.T2, sC = _lv.subVectors(v, L.K).dot(L.C) / L.C2;
        field(L, v, d); const dd = d.clone().multiplyScalar(w);
        /* الاتجاه العمودي على السطح: التمطيط على محور العظمة يميّل الاتجاه شوي */
        if (nn) { if (sT > 0 && sT < 1) { const l = Q.t * w; n.addScaledVector(L.aT, -(l / (1 + l)) * n.dot(L.aT)); } else if (sT >= 1 && sC > 0 && sC < 1) { const l = Q.c * w; n.addScaledVector(L.aC, -(l / (1 + l)) * n.dot(L.aC)); } }
        v.add(dd); any = true;
      }
      v.applyMatrix4(bmI); np[i * 3] = v.x; np[i * 3 + 1] = v.y; np[i * 3 + 2] = v.z;
      if (nn) { n.applyMatrix3(nbI).normalize(); nn[i * 3] = n.x; nn[i * 3 + 1] = n.y; nn[i * 3 + 2] = n.z; }
    }
    if (!any) return;
    const g2 = new THREE.BufferGeometry(); g2.index = g.index; for (const k in g.attributes) g2.setAttribute(k, g.attributes[k]);
    g2.setAttribute('position', new THREE.BufferAttribute(np, 3)); if (nn) g2.setAttribute('normal', new THREE.BufferAttribute(nn, 3));
    for (const gr of g.groups) g2.addGroup(gr.start, gr.count, gr.materialIndex);
    g2.computeBoundingBox(); g2.computeBoundingSphere(); m.geometry = g2; geos.push(g2);
  });
  /* العظام نفسها: الركبة تبعد عن الورك، والكاحل عن الركبة */
  for (const x of S) { x.ca.position.multiplyScalar(1 + Q.t); x.ft.position.multiplyScalar(1 + Q.c); }
  obj.updateMatrixWorld(true);
  const df = f0 - Math.min(wy(S[0].ft), wy(S[1].ft)), r0 = root.position.clone();
  root.getWorldPosition(_lv); _lv.y += df; root.position.copy(root.parent ? root.parent.worldToLocal(_lv) : _lv);
  const ry = root.position.clone().sub(r0);
  /* نفس ارتفاع الرقبة: الجسم كله يصغر بنفس النسبة */
  const sh = n0 / (n0 + df); obj.scale.multiplyScalar(sh); obj.updateMatrixWorld(true);
  return { ry, dp: wy(pel) - p0, lq: { t: Q.t, c: Q.c, sh } };
}
const _lv = new THREE.Vector3();

/* رجول ناعمة: نمسح شكل الجزمة (الحافة عند الركبة) بتنعيم النقاط بين الكاحل وفوق الركبة. مرة وحدة لكل جسم، ومشتركة */
const SMG = {};
/* قياسات الرجل بإحداثيات الجسم نفسه: ارتفاع نسبي (0 الركبة، 1 مفصل الفخذ) وبعد عن النص */
function legFrame(mesh) {
  const sk = mesh.skeleton, B = sk.bones, inv = mesh.bindMatrix.clone().invert(), _m4 = new THREE.Matrix4();
  const at = (n) => { const i = B.findIndex((b) => b.name === n); return i < 0 ? null : new THREE.Vector3().setFromMatrixPosition(_m4.copy(sk.boneInverses[i]).invert()).applyMatrix4(inv); };
  const pel = at('Bip01_Pelvis'), nk = at('Bip01_Neck'), lt = at('Bip01_L_Thigh'), rt = at('Bip01_R_Thigh'), cf = at('Bip01_L_Calf'); if (!pel || !nk || !lt || !rt || !cf) return null;
  const up = nk.clone().sub(pel).normalize(), side = lt.clone().sub(rt); side.addScaledVector(up, -side.dot(up)).normalize();
  const kH = cf.dot(up), tc = lt.dot(up) - kH, v = new THREE.Vector3(), w = new THREE.Vector3();
  const f = (P, i) => { v.fromBufferAttribute(P, i); return [(v.dot(up) - kH) / tc, Math.abs(w.copy(v).sub(pel).dot(side)) / tc]; };
  f.up = up; f.tc = tc; f.pel = pel; f.side = side; f.fwd = new THREE.Vector3().crossVectors(up, side); return f;
}
/* جزر الخامة (مثلثات متصلة بنفس النقاط): لكل نقطة أوطى ارتفاع بجزيرتها. الرجول تبدأ من القدم (تحت الصفر)، وتنورة جسم البحر تبدأ عند حافتها (0.47) */
function islandLow(g, fr) {
  const P = g.attributes.position, n = P.count, par = Int32Array.from({ length: n }, (_, i) => i), ix = g.index.array, lo = new Float32Array(n).fill(9), out = new Float32Array(n);
  const fd = (x) => { while (par[x] !== x) x = par[x] = par[par[x]]; return x; };
  for (let t = 0; t < ix.length; t += 3) { const a = fd(ix[t]), b = fd(ix[t + 1]); par[b] = a; par[fd(ix[t + 2])] = a; }
  for (let i = 0; i < n; i++) { const r = fd(i), [h] = fr(P, i); if (h < lo[r]) lo[r] = h; }
  for (let i = 0; i < n; i++) out[i] = lo[fd(i)];
  return out;
}
/* مثلثات الرجول بس (جزر الرجول بالخامة، تحت مفصل الفخذ) */
const LGG = {};
function legsGeo(src, key, hem) {
  const kk = key + '/' + hem; if (LGG[kk]) return LGG[kk];
  const g = src.geometry.clone(), fr = legFrame(src), P = g.attributes.position, UV = g.attributes.uv, n = P.count, ok = new Uint8Array(n);
  const lo = islandLow(g, fr);
  for (let i = 0; i < n; i++) { const [h, x] = fr(P, i), u = UV.getX(i); ok[i] = h < 0.83 && x < 0.6 && (u < 0.3 || u > 0.7) && lo[i] < 0 ? 1 : 0; }
  /* اللي تحت التنورة من الفخذ ينسحب شوي لداخل (حول محور الفخذ) عشان ما يطلع من القماش بأي وضعية */
  const sk = src.skeleton, B = sk.bones, inv = src.bindMatrix.clone().invert(), _m4 = new THREE.Matrix4();
  const at = (nm) => { const i = B.findIndex((b) => b.name === nm); return i < 0 ? null : new THREE.Vector3().setFromMatrixPosition(_m4.copy(sk.boneInverses[i]).invert()).applyMatrix4(inv); };
  const ax = [[at('Bip01_L_Thigh'), at('Bip01_L_Calf')], [at('Bip01_R_Thigh'), at('Bip01_R_Calf')]], v = new THREE.Vector3(), q = new THREE.Vector3(), d = new THREE.Vector3();
  const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  if (ax[0][0] && ax[1][0]) for (let i = 0; i < n; i++) {
    if (!ok[i]) continue; const [h] = fr(P, i), t = sst(hem - 0.03, hem + 0.08, h); if (t <= 0) continue;
    v.fromBufferAttribute(P, i); const [A, C] = v.distanceTo(ax[0][0]) < v.distanceTo(ax[1][0]) ? ax[0] : ax[1];
    d.copy(C).sub(A).normalize(); q.copy(v).sub(A); q.copy(A).addScaledVector(d, q.dot(d)); v.lerp(q, 0.3 * t); P.setXYZ(i, v.x, v.y, v.z);
  }
  P.needsUpdate = true;
  const ix = g.index.array, keep = []; for (let t = 0; t < ix.length; t += 3) if (ok[ix[t]] && ok[ix[t + 1]] && ok[ix[t + 2]]) keep.push(ix[t], ix[t + 1], ix[t + 2]);
  g.setIndex(keep); g.computeBoundingSphere(); return (LGG[kk] = g);
}
/* لبس البحر: جسم ضيّق اللبس (رجوله بشكل الرجل الحقيقي) + قدم حقيقية من الجسم الثاني تحت حزام الصندل.
   القطع عند الكاحل؛ أسفل الساق يتشكّل على نفس شكل الرجل الحقيقية (نفس البعد عن محور الساق بكل زاوية) فيلتحمون بدون خط،
   وطرف القدم اللي تحت الجسم ينضغط مليمتر لداخل. وحافة البلوزة القديمة عند الخصر تنسحب على سطح الورك (بدون عتبة) */
const SWG = {}, SW_CUT = -0.9;
function radialSnap(P, N, O, D, list, refs, eps, ds) {
  const e1 = new THREE.Vector3(1, 0, 0); if (Math.abs(e1.dot(D)) > 0.9) e1.set(0, 0, 1); e1.addScaledVector(D, -e1.dot(D)).normalize(); const e2 = new THREE.Vector3().crossVectors(D, e1);
  const q = new THREE.Vector3(), v = new THREE.Vector3(), nn = new THREE.Vector3();
  const pol = (p) => { q.copy(p).sub(O); const s = q.dot(D); q.addScaledVector(D, -s); return [s, Math.atan2(q.dot(e2), q.dot(e1)), q.length()]; };
  const R = refs.map((r) => { const [s, a, rr] = pol(r[0]); return [s, a, rr, r[1]]; });
  for (const [i, t] of list) {
    if (t <= 0) continue; v.fromBufferAttribute(P, i); const [s, a, r] = pol(v); let ws = 0, rs = 0; nn.set(0, 0, 0);
    for (const S of R) { let da = Math.abs(a - S[1]); if (da > Math.PI) da = 2 * Math.PI - da; const dh = (s - S[0]) / ds, dd = da / 0.32, w = Math.exp(-dd * dd - dh * dh); ws += w; rs += w * S[2]; nn.addScaledVector(S[3], w); }
    if (ws < 1e-5) continue; const k = 1 + ((rs / ws + eps) / Math.max(r, 1e-6) - 1) * t;
    q.copy(v).sub(O); const s2 = q.dot(D); q.addScaledVector(D, -s2); v.copy(O).addScaledVector(D, s2).addScaledVector(q, k); P.setXYZ(i, v.x, v.y, v.z);
    if (N) { q.fromBufferAttribute(N, i).lerp(nn.normalize(), t).normalize(); N.setXYZ(i, q.x, q.y, q.z); }
  }
  P.needsUpdate = true; if (N) N.needsUpdate = true;
}
function swimJoin(body, LGO, key, CH, RFO) {
  if (SWG[key]) return SWG[key];
  let s0 = null; LGO.scene.traverse((o) => { if (o.isSkinnedMesh && /_body$/.test(o.name)) s0 = o; });
  const g = body.geometry.clone(), fb = legFrame(body), P = g.attributes.position, N = g.attributes.normal, n = P.count, lo = islandLow(g, fb), H = new Float32Array(n);
  for (let i = 0; i < n; i++) H[i] = fb(P, i)[0];
  const sk = body.skeleton, B = sk.bones, inv = body.bindMatrix.clone().invert(), _m4 = new THREE.Matrix4();
  const at = (nm) => { const i = B.findIndex((b) => b.name === nm); return i < 0 ? null : new THREE.Vector3().setFromMatrixPosition(_m4.copy(sk.boneInverses[i]).invert()).applyMatrix4(inv); };
  const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const tc = fb.tc, v = new THREE.Vector3();
  /* (١) حافة البلوزة على سطح الورك: نقاط الجذع اللي تحت أعلى الورك (+٨٪) تنسحب لسطحه، أبعد منه بنص مليمتر */
  const hip = [], jTop = new Float32Array(12).fill(-9), sec = (x, z) => ((Math.round(Math.atan2(x, z) / (Math.PI / 6)) % 12) + 12) % 12;
  for (let i = 0; i < n; i++) { if (lo[i] >= 0 || H[i] < 0.9 || H[i] > 1.3) continue; v.fromBufferAttribute(P, i).sub(fb.pel); const x = v.dot(fb.side), z = v.dot(fb.fwd); if (Math.hypot(x, z) > 0.55 * tc) continue; const k = sec(x, z); jTop[k] = Math.max(jTop[k], H[i]); hip.push([new THREE.Vector3().fromBufferAttribute(P, i), new THREE.Vector3().fromBufferAttribute(N, i)]); }
  const tee = [];
  for (let i = 0; i < n; i++) { if (lo[i] < 0.8 || H[i] > 1.35) continue; v.fromBufferAttribute(P, i).sub(fb.pel); const x = v.dot(fb.side), z = v.dot(fb.fwd); if (Math.hypot(x, z) > 0.55 * tc) continue; const jt = jTop[sec(x, z)]; if (jt < 0) continue; tee.push([i, 1 - sst(jt, jt + 0.08, H[i])]); }
  radialSnap(P, N, fb.pel, fb.up, tee, hip, 0.0012 * tc, 0.06 * tc);
  /* (١ب) طرف الكم القديم على سطح الذراع (بدون خط عند الكتف) */
  const UV = g.attributes.uv;
  for (const [an, fn2] of [['Bip01_L_UpperArm', 'Bip01_L_Forearm'], ['Bip01_R_UpperArm', 'Bip01_R_Forearm']]) {
    const A0 = at(an), F0 = at(fn2); if (!A0 || !F0) continue; const D = F0.clone().sub(A0), len = D.length(); D.divideScalar(len);
    const near = (p) => { const q = p.clone().sub(A0), s2 = q.dot(D); q.addScaledVector(D, -s2); return [s2 / len, q.length() / tc]; };
    const refs = [], list = [];
    for (let i = 0; i < n; i++) { const u = UV.getX(i), vv = UV.getY(i); if (vv < 0.5 || vv > 0.72) continue; v.fromBufferAttribute(P, i); const [s2, r] = near(v); if (r > 0.3 || s2 < -0.05 || s2 > 0.75) continue;
      if (u < 0.28 || u > 0.72) refs.push([v.clone(), new THREE.Vector3().fromBufferAttribute(N, i)]); else if (u < 0.4 || u > 0.6) list.push([i, sst(0.02, 0.14, s2)]); }
    if (refs.length) radialSnap(P, N, A0, D, list, refs, 0.0008 * tc, 0.08 * len);
    /* (١ج) حلقة طرف الكم: نفس عرض الذراع تحتها، واتجاه السطح للبرّا (كان مايل فيبان شريط أغمق) */
    armHem(g, B.findIndex((b) => b.name === an), A0, D, len);
  }
  /* (١د) الصدر الحقيقي بدون طبقة البلوزة القديمة */
  /* (٢) أسفل الساق على شكل الرجل الحقيقية */
  const lg = s0.geometry.clone(), fl = legFrame(s0), LP = lg.attributes.position, LN = lg.attributes.normal, LU = lg.attributes.uv, lol = islandLow(lg, fl), nL = LP.count;
  const toB = body.bindMatrix.clone().invert().multiply(s0.bindMatrix), toBN = new THREE.Matrix3().getNormalMatrix(toB), toL = toB.clone().invert();
  const okL = new Uint8Array(nL); for (let i = 0; i < nL; i++) { const [h, x] = fl(LP, i), u = LU.getX(i); okL[i] = h < SW_CUT + 0.05 && x < 0.6 && (u < 0.3 || u > 0.7) && lol[i] < 0 ? 1 : 0; }
  for (const [cn, fn, sg] of [['Bip01_L_Calf', 'Bip01_L_Foot', 1], ['Bip01_R_Calf', 'Bip01_R_Foot', -1]]) {
    const C = at(cn), F = at(fn); if (!C || !F) continue; const D = F.clone().sub(C).normalize(), side = (p) => p.clone().sub(fb.pel).dot(fb.side) * sg > 0;
    const refs = []; for (let i = 0; i < nL; i++) { if (!(lol[i] < 0)) continue; const [h, x] = fl(LP, i); if (x > 0.6 || h < SW_CUT - 0.12 || h > SW_CUT + 0.45) continue; const p = new THREE.Vector3().fromBufferAttribute(LP, i).applyMatrix4(toB); if (!side(p)) continue; refs.push([p, new THREE.Vector3().fromBufferAttribute(LN, i).applyMatrix3(toBN).normalize()]); }
    const list = []; for (let i = 0; i < n; i++) { if (lo[i] >= 0 || H[i] > SW_CUT + 0.4 || H[i] < SW_CUT - 0.12) continue; v.fromBufferAttribute(P, i); if (!side(v)) continue; list.push([i, 1 - sst(SW_CUT + 0.1, SW_CUT + 0.4, H[i])]); }
    radialSnap(P, N, C, D, list, refs, 0, 0.05 * tc);
    /* أعلى القدم يدخل تحت طرف الجسم بمليمتر (الجسم ينزل تحت الخط بشوي) */
    const Cl = C.clone().applyMatrix4(toL), Fl = F.clone().applyMatrix4(toL), Dl = Fl.clone().sub(Cl).normalize(), q = new THREE.Vector3();
    for (let i = 0; i < nL; i++) { if (!okL[i]) continue; v.fromBufferAttribute(LP, i); if (!side(v.clone().applyMatrix4(toB))) continue; const t = sst(SW_CUT - 0.07, SW_CUT - 0.04, fl(LP, i)[0]); if (t <= 0) continue; q.copy(v).sub(Cl); const s = q.dot(Dl); q.addScaledVector(Dl, -s); const r = q.length(); v.copy(Cl).addScaledVector(Dl, s).addScaledVector(q, Math.max(0.5, 1 - (0.003 * fl.tc * t) / Math.max(r, 1e-6))); LP.setXYZ(i, v.x, v.y, v.z); }
  }
  LP.needsUpdate = true;
  /* القص: رجول الجسم (والجزمة) تحت الكاحل تنشال بقص دقيق على نفس الارتفاع (المثلث اللي يقطعه الخط ينقسم)، والقدم الحقيقية من الكاحل لتحت */
  const gc = clipGeo(g, (i) => (lo[i] < 0 ? H[i] - (SW_CUT - 0.035) : 1));
  const il = lg.index.array, kl = []; for (let t = 0; t < il.length; t += 3) if (okL[il[t]] && okL[il[t + 1]] && okL[il[t + 2]]) kl.push(il[t], il[t + 1], il[t + 2]);
  lg.setIndex(kl); const HL = new Float32Array(nL); for (let i = 0; i < nL; i++) HL[i] = fl(LP, i)[0];
  /* القدم تنقص على نفس الخط (مع تداخل نص مليمتر)، فما يطلع منها شي فوق الجسم */
  const lc2 = clipGeo(lg, (i) => SW_CUT + 0.004 - HL[i]);
  /* (٣) حافة الرقبة القديمة (ياقة البلوزة) على سطح قطعة الصدر */
  const tcs = trueChest(gc, at, body, CH, RFO);
  const chG = tcs && tcs.ch ? tcs.ch : null;
  if (CH && CH.geometry) collarSnap(gc, body, CH, chG);
  return (SWG[key] = { body: gc, legs: lc2, tcs, chest: chG });
}
/* الصدر الحقيقي: سطح البلوزة القديمة كان طبقة بارزة فوق الصدر (٢٫٥–٤ سم قدّام جلد فتحة الرقبة) بحافة ياقة مطوية، ويغطي الوادي بين الصدرين.
   نشيلها، وشكل أعلى الصدر ناخذه من جسم جلده مرسوم فعلاً (جسم فستان السهرة: ترقوة وعظمة قص ونزلة ناعمة على الصدر) بنفس المقاييس،
   ونصحح الفرق عند الحدود بتصحيح ناعم، فيلتقي بالصدر تحت وبالكتفين على الجنب وبقطعة الرقبة فوق (وهي تمشي معه) بدون خط ولا انثناءة.
   باطن الياقة المطوية ينشال */
function trueChest(g, at, body, CH, RFO) {
  const pel = at('Bip01_Pelvis'), nk = at('Bip01_Neck'), sp2 = at('Bip01_Spine2'), lt = at('Bip01_L_Thigh'), rt = at('Bip01_R_Thigh'); if (!pel || !nk || !sp2 || !lt || !rt) return null;
  const up = nk.clone().sub(pel), L = up.length(); up.divideScalar(L); const side = lt.clone().sub(rt); side.addScaledVector(up, -side.dot(up)).normalize(); const fwd = new THREE.Vector3().crossVectors(up, side);
  let P = g.attributes.position, N = g.attributes.normal, n = P.count, ix = g.index.array; const v = new THREE.Vector3();
  let X = new Float32Array(n), H = new Float32Array(n), Z = new Float32Array(n); const hB = sp2.clone().sub(pel).dot(up) / L - 0.07;
  for (let i = 0; i < n; i++) { v.fromBufferAttribute(P, i).sub(pel); X[i] = v.dot(side) / L; H[i] = v.dot(up) / L; Z[i] = v.dot(fwd) / L; }
  let fz = 0; for (let i = 0; i < n; i++) if (Math.abs(H[i] - hB) < 0.05) fz += Z[i];
  if (fz < 0) { fwd.negate(); for (let i = 0; i < n; i++) Z[i] = -Z[i]; }
  const zs = sp2.clone().sub(pel).dot(fwd) / L;
  /* الجزر: جلد فتحة الرقبة = أكبر جزيرة صغيرة كلها بمنطقة الرقبة قدّام، وباطن الياقة = جزيرة صغيرة جداً لاصقة فيها */
  const par = Int32Array.from({ length: n }, (_, i) => i), fd = (x) => { while (par[x] !== x) x = par[x] = par[par[x]]; return x; };
  for (let t = 0; t < ix.length; t += 3) { const a = fd(ix[t]), b = fd(ix[t + 1]); par[b] = a; par[fd(ix[t + 2])] = a; }
  const cnt = new Map(), bad = new Set();
  for (let i = 0; i < n; i++) { const r = fd(i); cnt.set(r, (cnt.get(r) || 0) + 1); if (!(H[i] > hB + 0.07 && H[i] < hB + 0.4 && Math.abs(X[i]) < 0.25 && Z[i] > zs)) bad.add(r); }
  let sr = -1, sc = 0; for (const [r, c] of cnt) if (!bad.has(r) && c >= 16 && c <= 160 && c > sc) { sr = r; sc = c; }
  if (sr < 0) return null;
  /* باطن الياقة: جزيرة صغيرة نقاطها على نقاط جلد الرقبة */
  const skV = []; for (let i = 0; i < n; i++) if (fd(i) === sr) skV.push(i);
  const trimR0 = new Set(); for (const [r, c] of cnt) if (!bad.has(r) && c < 16) { let hit = false; for (let i = 0; i < n && !hit; i++) if (fd(i) === r) for (const j of skV) if (Math.hypot(P.getX(i) - P.getX(j), P.getY(i) - P.getY(j), P.getZ(i) - P.getZ(j)) < 6e-4 * L) { hit = true; break; } if (hit) trimR0.add(r); }
  /* خط عظمة القص: من أوطى جلد الرقبة بالنص لين نص الجسم تحت الصدر (من النقاط الأصلية) */
  let hT = 9, zT = 0, zU = 0, cU = 0, hU = -9;
  for (const i of skV) if (Math.abs(X[i]) < 0.04 && H[i] < hT) { hT = H[i]; zT = Z[i]; }
  for (let i = 0; i < n; i++) if (fd(i) !== sr && Math.abs(X[i]) < 0.03 && H[i] > hB - 0.12 && H[i] < hB - 0.04 && Z[i] - zs > 0.05 && H[i] > hU) { hU = H[i]; zU = Z[i]; cU = 1; }
  let tagS = new Uint8Array(n), tagT = new Uint8Array(n); for (let i = 0; i < n; i++) { const r = fd(i); if (r === sr) tagS[i] = 1; if (trimR0.has(r)) tagT[i] = 1; }
  /* نقاط أكثر بأعلى الصدر: كل مثلث هناك يتقسم ٤، مرتين (المسافة بين النقاط كانت ٦ سم، فأي انحناءة تبان خط) */
  /* الحافة اللي تلتقي فيها بقطعة الرقبة ما تتقسم (لو تقسمت تصير نقاط زيادة على خط مستقيم بالقطعة الثانية، وتنفتح شعرة بينهم) */
  const cpB = []; if (CH && CH.geometry && body) { const M0 = meshTo(CH, body), CP0 = CH.geometry.attributes.position; for (let i = 0; i < CP0.count; i++) cpB.push(new THREE.Vector3().fromBufferAttribute(CP0, i).applyMatrix4(M0)); }
  for (let lv = 0; lv < 2; lv++) {
    const onP = new Uint8Array(n); if (cpB.length) for (let i = 0; i < n; i++) { v.fromBufferAttribute(P, i); for (const c of cpB) if (v.distanceToSquared(c) < 4e-6 * L * L) { onP[i] = 1; break; } }
    const sel = (a, b, c) => { const hm = (H[a] + H[b] + H[c]) / 3; return onP[a] + onP[b] + onP[c] < 2 && Z[a] - zs > 0.02 && Z[b] - zs > 0.02 && Z[c] - zs > 0.02 && Math.abs((X[a] + X[b] + X[c]) / 3) < 0.34 && hm > hB - 0.08 && hm < hB + 0.4; };
    const tg = subdivGeo(g, sel, [tagS, tagT], 6e-4 * L); tagS = tg[0]; tagT = tg[1];
    P = g.attributes.position; N = g.attributes.normal; n = P.count; ix = g.index.array; X = new Float32Array(n); H = new Float32Array(n); Z = new Float32Array(n);
    for (let i = 0; i < n; i++) { v.fromBufferAttribute(P, i).sub(pel); X[i] = v.dot(side) / L; H[i] = v.dot(up) / L; Z[i] = v.dot(fwd) / L; }
  }
  /* نقاط بنفس المكان (حدود الخامة) تصير نقطة وحدة بالحل */
  const W = new Int32Array(n), km = new Map(), e = 6e-4 * L; let nw = 0;
  for (let i = 0; i < n; i++) {
    const cx = Math.floor(P.getX(i) / e), cy = Math.floor(P.getY(i) / e), cz = Math.floor(P.getZ(i) / e); let w = -1;
    for (let a = -1; a <= 1 && w < 0; a++) for (let b = -1; b <= 1 && w < 0; b++) for (let c = -1; c <= 1 && w < 0; c++) { const l = km.get((cx + a) + ',' + (cy + b) + ',' + (cz + c)); if (l) for (const j of l) if (Math.hypot(P.getX(j) - P.getX(i), P.getY(j) - P.getY(i), P.getZ(j) - P.getZ(i)) < e) { w = W[j]; break; } }
    if (w < 0) w = nw++; W[i] = w; const k = cx + ',' + cy + ',' + cz; const l = km.get(k); if (l) l.push(i); else km.set(k, [i]);
  }
  const wx = new Float32Array(nw), wh = new Float32Array(nw), wz = new Float32Array(nw), skin = new Uint8Array(nw);
  for (let i = 0; i < n; i++) { const w = W[i]; wx[w] = X[i]; wh[w] = H[i]; wz[w] = Z[i]; if (tagS[i]) skin[w] = 1; }
  const ster = (h) => zT + (zU - zT) * Math.min(1, Math.max(0, (hT - h) / (hT - hU)));
  const cpL = []; if (CH && CH.geometry && body) { const M = meshTo(CH, body), CP = CH.geometry.attributes.position; for (let i = 0; i < CP.count; i++) { v.fromBufferAttribute(CP, i).applyMatrix4(M).sub(pel); cpL.push([v.dot(side) / L, v.dot(up) / L, v.dot(fwd) / L]); } }
  /* شبكة عمق لقدّام الجسم (خلية ≈ ٤ مم): كل خلية فيها أبرز سطح (البلوزة/الجلد/قطعة الرقبة) */
  const G = 0.008, gx0 = -0.44, gh0 = hB - 0.14, NX = Math.ceil(0.88 / G) + 1, NH = Math.ceil(0.64 / G) + 1, D = new Float32Array(NX * NH).fill(-9);
  const rast = (A, B2, C2) => {
    const x0 = Math.max(0, Math.floor((Math.min(A[0], B2[0], C2[0]) - gx0) / G)), x1 = Math.min(NX - 1, Math.ceil((Math.max(A[0], B2[0], C2[0]) - gx0) / G)), y0 = Math.max(0, Math.floor((Math.min(A[1], B2[1], C2[1]) - gh0) / G)), y1 = Math.min(NH - 1, Math.ceil((Math.max(A[1], B2[1], C2[1]) - gh0) / G));
    const dt = (B2[1] - C2[1]) * (A[0] - C2[0]) + (C2[0] - B2[0]) * (A[1] - C2[1]); if (Math.abs(dt) < 1e-12) return;
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const px = gx0 + i * G, ph = gh0 + j * G, l1 = ((B2[1] - C2[1]) * (px - C2[0]) + (C2[0] - B2[0]) * (ph - C2[1])) / dt, l2 = ((C2[1] - A[1]) * (px - C2[0]) + (A[0] - C2[0]) * (ph - C2[1])) / dt, l3 = 1 - l1 - l2;
      if (l1 < -1e-4 || l2 < -1e-4 || l3 < -1e-4) continue; const z = l1 * A[2] + l2 * B2[2] + l3 * C2[2], k = j * NX + i; if (z > D[k]) D[k] = z; }
  };
  for (let t = 0; t < ix.length; t += 3) { if (tagT[ix[t]]) continue; const q = [ix[t], ix[t + 1], ix[t + 2]]; if (q.some((k) => Z[k] - zs < 0.02 || H[k] < gh0 - 0.05 || Math.abs(X[k]) > 0.5)) continue; rast(...q.map((k) => [X[k], H[k], Z[k]])); }
  const Dpre = Float32Array.from(D);
  if (CH && CH.geometry && cpL.length) { const ci = CH.geometry.index ? CH.geometry.index.array : null; if (ci) for (let t = 0; t < ci.length; t += 3) rast(cpL[ci[t]], cpL[ci[t + 1]], cpL[ci[t + 2]]); }
  const D0 = Float32Array.from(D), PM = new Uint8Array(D.length); for (let k = 0; k < D.length; k++) if (D[k] !== Dpre[k]) PM[k] = 1;
  /* خلايا بدون سطح (برّا الجسم) تاخذ من جيرانها */
  for (let pass = 0; pass < 40; pass++) { let miss = 0; for (let j = 0; j < NH; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i; if (D[k] > -9) continue; let sm = 0, c = 0; for (const [a2, b2] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + a2, jj = j + b2; if (ii < 0 || jj < 0 || ii >= NX || jj >= NH) continue; const z = D[jj * NX + ii]; if (z > -9) { sm += z; c++; } } if (c) D[k] = sm / c - 1e-4; else miss++; } if (!miss) break; }
  for (let k = 0; k < D.length; k++) if (D[k] <= -9) D[k] = 0;
  /* المجهول: شريط أعلى الصدر + الوادي، بعيد عن قطعة الرقبة. الثابت: الباقي، وخط عظمة القص بالنص */
  const U = new Uint8Array(NX * NH), F = Float32Array.from(D), hTop = cpL.length ? Math.max(...cpL.map((c) => c[1])) : 9;
  for (let j = 2; j < NH - 2; j++) for (let i = 2; i < NX - 2; i++) {
    const k = j * NX + i, px = gx0 + i * G, h = gh0 + j * G, ax = Math.abs(px); if (D0[k] <= -9) continue;
    const inR = ((h >= hB + 0.075 && h <= hB + 0.36 && ax < 0.3) || (h >= hB - 0.055 && h < hB + 0.075 && ax < 0.1) || PM[k]) && h < hTop - 0.05; if (!inR) continue;
    if (cU && ax < 0.03 && h < Math.min(hT, hB + 0.02) && h > hU + 0.01) { F[k] = Math.min(D0[k], ster(h)); continue; }
    U[k] = 1;
  }
  /* الشكل الحقيقي: أعلى صدر جسم جلده مرسوم فعلاً (جسم الفستان: ترقوة وعظمة قص ونزلة ناعمة على الصدر)، بنفس المقاييس.
     ناخذ شكله، ونصحح الفرق بينه وبين جسمنا عند الحدود بتصحيح ناعم، فيلتقي بصدرها وقطعة رقبتها وكتوفها بدون خط */
  const Dr = new Float32Array(NX * NH); let rfN = 0;
  if (RFO) {
    let rb = null; const rm = []; RFO.scene.traverse((o) => { if (o.isSkinnedMesh && /_body$/.test(o.name)) rb = o; if (o.isSkinnedMesh && /_(body|chest)$/.test(o.name)) rm.push(o); });
    if (rb) {
      const sk3 = rb.skeleton, B3 = sk3.bones, inv3 = rb.bindMatrix.clone().invert(), m4 = new THREE.Matrix4();
      const at3 = (nm) => { const i = B3.findIndex((b) => b.name === nm); return i < 0 ? null : new THREE.Vector3().setFromMatrixPosition(m4.copy(sk3.boneInverses[i]).invert()).applyMatrix4(inv3); };
      const p3 = at3('Bip01_Pelvis'), n3 = at3('Bip01_Neck'), s3 = at3('Bip01_Spine2'), l3 = at3('Bip01_L_Thigh'), r3 = at3('Bip01_R_Thigh');
      if (p3 && n3 && s3 && l3 && r3) {
        const u3 = n3.clone().sub(p3), L3 = u3.length(); u3.divideScalar(L3); const sd3 = l3.clone().sub(r3); sd3.addScaledVector(u3, -sd3.dot(u3)).normalize(); const f3 = new THREE.Vector3().crossVectors(u3, sd3), hB3 = s3.clone().sub(p3).dot(u3) / L3 - 0.07;
        const pts = rm.map((m) => { const M = meshTo(m, rb), PP = m.geometry.attributes.position, o = []; for (let i = 0; i < PP.count; i++) { v.fromBufferAttribute(PP, i).applyMatrix4(M).sub(p3); o.push([v.dot(sd3) / L3, v.dot(u3) / L3, v.dot(f3) / L3]); } return o; });
        let fz3 = 0; for (const o of pts) for (const q of o) if (Math.abs(q[1] - hB3) < 0.05) fz3 += q[2]; const sg3 = fz3 < 0 ? -1 : 1, zs3 = sg3 * s3.clone().sub(p3).dot(f3) / L3;
        const Dsave = Float32Array.from(D); D.fill(-9);
        rm.forEach((m, mi) => { const o = pts[mi], ii = m.geometry.index ? m.geometry.index.array : null; if (!ii) return; for (let t = 0; t < ii.length; t += 3) { const q = [o[ii[t]], o[ii[t + 1]], o[ii[t + 2]]].map((c) => [c[0], c[1] - hB3 + hB, sg3 * c[2] - zs3 + zs]); if (q.some((c) => c[2] - zs < 0.02)) continue; rast(q[0], q[1], q[2]); } });
        for (let k = 0; k < D.length; k++) if (D[k] > -9) { Dr[k] = D[k]; rfN++; } else Dr[k] = -9;
        D.set(Dsave);
        for (let pass = 0; pass < 40; pass++) { let miss = 0; for (let j = 0; j < NH; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i; if (Dr[k] > -9) continue; let sm = 0, c = 0; for (const [a2, b2] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const i2 = i + a2, j2 = j + b2; if (i2 < 0 || j2 < 0 || i2 >= NX || j2 >= NH) continue; const z = Dr[j2 * NX + i2]; if (z > -9) { sm += z; c++; } } if (c) Dr[k] = sm / c; else miss++; } if (!miss) break; }
        for (let k = 0; k < Dr.length; k++) if (Dr[k] <= -9) Dr[k] = 0;
        /* خط فتحة الفستان الرفيع يروح بتنعيم خفيف */
        for (let pass = 0; pass < 3; pass++) { const t2 = Float32Array.from(Dr); for (let j = 1; j < NH - 1; j++) for (let i = 1; i < NX - 1; i++) { const k = j * NX + i; t2[k] = 0.5 * Dr[k] + 0.125 * (Dr[k - 1] + Dr[k + 1] + Dr[k - NX] + Dr[k + NX]); } Dr.set(t2); }
      }
    }
  }
  /* التصحيح (الفرق بين جسمنا والمرجع) يتحدد عند الحدود ويتوزع ناعم جوّا: أول شي مشدود، بعدين نعومة بالميل */
  const ul = []; for (let k = 0; k < U.length; k++) if (U[k]) ul.push(k);
  const Cc = new Float32Array(NX * NH); for (let k = 0; k < Cc.length; k++) Cc[k] = F[k] - Dr[k];
  for (let it = 0; it < 400; it++) for (const k of ul) Cc[k] = 0.25 * (Cc[k - 1] + Cc[k + 1] + Cc[k - NX] + Cc[k + NX]);
  for (let it = 0; it < 500; it++) for (const k of ul) {
    const n4 = Cc[k - 1] + Cc[k + 1] + Cc[k - NX] + Cc[k + NX], d4 = Cc[k - NX - 1] + Cc[k - NX + 1] + Cc[k + NX - 1] + Cc[k + NX + 1], t4 = Cc[k - 2] + Cc[k + 2] + Cc[k - 2 * NX] + Cc[k + 2 * NX];
    const zn = (8 * n4 - 2 * d4 - t4) / 20; Cc[k] += 1.5 * (zn - Cc[k]);
  }
  for (const k of ul) F[k] = Dr[k] + Cc[k];
  const smp = (A2, px, h) => { const fx = (px - gx0) / G, fy = (h - gh0) / G, i = Math.max(0, Math.min(NX - 2, Math.floor(fx))), j = Math.max(0, Math.min(NH - 2, Math.floor(fy))), u = Math.min(1, Math.max(0, fx - i)), w2 = Math.min(1, Math.max(0, fy - j)), k = j * NX + i; return (A2[k] * (1 - u) + A2[k + 1] * u) * (1 - w2) + (A2[k + NX] * (1 - u) + A2[k + NX + 1] * u) * w2; };
  const inU = (px, h) => { const i = Math.round((px - gx0) / G), j = Math.round((h - gh0) / G); for (let b2 = -1; b2 <= 1; b2++) for (let a2 = -1; a2 <= 1; a2++) { const ii = i + a2, jj = j + b2; if (ii >= 0 && jj >= 0 && ii < NX && jj < NH && (U[jj * NX + ii] || F[jj * NX + ii] !== D[jj * NX + ii])) return true; } return false; };
  /* كل نقطة بالمنطقة تاخذ عمقها من السطح الجديد. الطبقة اللي كانت تحت غيرها (جلد تحت حافة البلوزة) ترجع ورا بأقل من مليمتر */
  const dz = new Float32Array(nw), lay = 0.0015; let nf = 0;
  for (let w = 0; w < nw; w++) {
    if (wz[w] - zs < 0.02 || !inU(wx[w], wh[w])) continue; const fr = smp(D0, wx[w], wh[w]), under = wz[w] < fr - 0.003;
    const t = smp(F, wx[w], wh[w]) - (under ? lay : 0); dz[w] = Math.max(-0.07, Math.min(0.03, t - wz[w])); if (dz[w]) nf++;
  }
  const nb = Array.from({ length: nw }, () => []), ad = (a, b) => { if (a !== b && !nb[a].includes(b)) nb[a].push(b); };
  for (let t = 0; t < ix.length; t += 3) { if (tagT[ix[t]]) continue; const a = W[ix[t]], b = W[ix[t + 1]], c = W[ix[t + 2]]; ad(a, b); ad(b, a); ad(b, c); ad(c, b); ad(a, c); ad(c, a); }
  for (let i = 0; i < n; i++) { const w = W[i]; if (dz[w]) { v.fromBufferAttribute(P, i).addScaledVector(fwd, dz[w] * L); P.setXYZ(i, v.x, v.y, v.z); } }
  /* باطن الياقة المطوية ينشال، ومثلثات لفّتها اللي انقلبت (صارت تطالع لورا بعد ما انفردت) تنشال: كانت مخفية أصلاً وتخرب الإضاءة */
  { const k = [], a3 = new THREE.Vector3(), b3 = new THREE.Vector3(), c3 = new THREE.Vector3(); let nd = 0;
    for (let t = 0; t < ix.length; t += 3) { const q = [ix[t], ix[t + 1], ix[t + 2]]; if (tagT[q[0]]) continue;
      if (q.every((i) => dz[W[i]])) { a3.fromBufferAttribute(P, q[0]); b3.fromBufferAttribute(P, q[1]).sub(a3); c3.fromBufferAttribute(P, q[2]).sub(a3); if (b3.cross(c3).dot(fwd) <= 0) { nd++; continue; } }
      k.push(q[0], q[1], q[2]); }
    g.setIndex(k); var flipN = nd; }
  /* اتجاه السطح من جديد للمنطقة كلها، وحولها نص بنص */
  const aff = new Uint8Array(nw); for (let w = 0; w < nw; w++) if (dz[w] || skin[w]) aff[w] = 1;
  for (let w = 0; w < nw; w++) if (aff[w] === 1) for (const o of nb[w]) if (!aff[o]) aff[o] = 2;
  const on = new Float32Array(nw * 3); for (let i = 0; i < n; i++) { const w = W[i]; if (aff[w] !== 2) continue; on[w * 3] += N.getX(i); on[w * 3 + 1] += N.getY(i); on[w * 3 + 2] += N.getZ(i); }
  const ix2 = g.index.array, fn = new Float32Array(nw * 3), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let t = 0; t < ix2.length; t += 3) { const i0 = ix2[t], i1 = ix2[t + 1], i2 = ix2[t + 2]; if (!aff[W[i0]] && !aff[W[i1]] && !aff[W[i2]]) continue; a.fromBufferAttribute(P, i0); b.fromBufferAttribute(P, i1).sub(a); c.fromBufferAttribute(P, i2).sub(a); b.cross(c); for (const k of [i0, i1, i2]) { const w = W[k] * 3; fn[w] += b.x; fn[w + 1] += b.y; fn[w + 2] += b.z; } }
  for (let i = 0; i < n; i++) { const w = W[i]; if (!aff[w]) continue; a.set(fn[w * 3], fn[w * 3 + 1], fn[w * 3 + 2]); if (a.lengthSq() < 1e-20) continue; a.normalize(); if (aff[w] === 2) a.lerp(b.set(on[w * 3], on[w * 3 + 1], on[w * 3 + 2]).normalize(), 0.5).normalize(); N.setXYZ(i, a.x, a.y, a.z); }
  P.needsUpdate = true; N.needsUpdate = true; g.computeBoundingSphere();
  /* قطعة الرقبة نفسها (الجلد اللي يعبي فتحة البلوزة) كانت غاطسة بشكل الفتحة القديمة: تاخذ نفس السطح الجديد، وطرفها فوق عند الرقبة ثابت.
     واتجاه السطح عند الوصلة بينها وبين الجسم واحد */
  let chG = null;
  if (CH && CH.geometry && cpL.length && body) {
    chG = CH.geometry.clone(); for (const k of ['position', 'normal']) { const A2 = chG.attributes[k], f = []; for (let i = 0; i < A2.count; i++) f.push(A2.getX(i), A2.getY(i), A2.getZ(i)); chG.setAttribute(k, new THREE.Float32BufferAttribute(f, 3)); }
    const CPp = chG.attributes.position, CN = chG.attributes.normal, M = meshTo(CH, body), Mi = M.clone().invert(), NMc = new THREE.Matrix3().getNormalMatrix(M), NMi = new THREE.Matrix3().getNormalMatrix(Mi);
    for (let i = 0; i < CPp.count; i++) { const q = cpL[i]; if (q[1] > hTop - 0.05 || !inU(q[0], q[1])) continue; const under = q[2] < smp(D0, q[0], q[1]) - 0.003, t = smp(F, q[0], q[1]) - (under ? lay : 0), d = Math.max(-0.07, Math.min(0.03, t - q[2])); if (!d) continue; v.fromBufferAttribute(CPp, i).applyMatrix4(M).addScaledVector(fwd, d * L).applyMatrix4(Mi); CPp.setXYZ(i, v.x, v.y, v.z); }
    const cix = chG.index.array, cw = new Int32Array(CPp.count).fill(-1), cps = []; for (let i = 0; i < CPp.count; i++) cps.push(new THREE.Vector3().fromBufferAttribute(CPp, i));
    for (let i = 0; i < CPp.count; i++) if (cw[i] < 0) { cw[i] = i; for (let j = i + 1; j < CPp.count; j++) if (cw[j] < 0 && cps[i].distanceTo(cps[j]) < 6e-4 * L) cw[j] = i; }
    /* حواف الجسم اللي على حافة القطعة (فيها نقاط زيادة على خط القطعة المستقيم) تنلصق على الخط نفسه، عشان ما تنفتح شعرة */
    const ce = new Map(), bc = new Map(), ixb = g.index.array, ek = (p0, p1) => (p0 < p1 ? p0 + '_' + p1 : p1 + '_' + p0);
    for (let t = 0; t < cix.length; t += 3) for (let k = 0; k < 3; k++) { const key = ek(cw[cix[t + k]], cw[cix[t + (k + 1) % 3]]); ce.set(key, (ce.get(key) || 0) + 1); }
    for (let t = 0; t < ixb.length; t += 3) for (let k = 0; k < 3; k++) { const key = ek(W[ixb[t + k]], W[ixb[t + (k + 1) % 3]]); bc.set(key, (bc.get(key) || 0) + 1); }
    const seg = []; for (const [key, c2] of ce) if (c2 === 1) { const [p0, p1] = key.split('_').map(Number); seg.push([cps[p0].clone().applyMatrix4(M), cps[p1].clone().applyMatrix4(M)]); }
    const bv = new Set(); for (const [key, c2] of bc) if (c2 === 1) for (const q of key.split('_')) bv.add(+q);
    const sA = new THREE.Vector3(), sP = new THREE.Vector3(); let nsn = 0;
    for (let i = 0; i < n; i++) { if (!bv.has(W[i])) continue; v.fromBufferAttribute(P, i); let bd = 0.016 * L; sP.set(0, 0, 0); let hit = false;
      for (const [A2, B2] of seg) { sA.copy(B2).sub(A2); const l2 = sA.lengthSq(); if (l2 < 1e-14) continue; const t = Math.max(0, Math.min(1, v.clone().sub(A2).dot(sA) / l2)); const q = A2.clone().addScaledVector(sA, t), d = q.distanceTo(v); if (d < bd) { bd = d; sP.copy(q); hit = true; } }
      if (hit && bd > 1e-7) { P.setXYZ(i, sP.x, sP.y, sP.z); nsn++; } }
    P.needsUpdate = true;
    const cf = cps.map(() => new THREE.Vector3());
    for (let t = 0; t < cix.length; t += 3) { a.copy(cps[cix[t + 1]]).sub(cps[cix[t]]); b.copy(cps[cix[t + 2]]).sub(cps[cix[t]]); a.cross(b); for (let k = 0; k < 3; k++) cf[cw[cix[t + k]]].add(a); }
    const top = (i) => cpL[i][1] > hTop - 0.03;
    for (let i = 0; i < CPp.count; i++) if (!top(i)) { a.copy(cf[cw[i]]); if (a.lengthSq() > 1e-20) { a.normalize(); CN.setXYZ(i, a.x, a.y, a.z); } }
    /* الوصلة: نقاط الجسم اللي على حافة القطعة ياخذون نفس الاتجاه (متوسط الاثنين) */
    for (let i = 0; i < CPp.count; i++) { if (top(i)) continue; c.copy(cps[i]).applyMatrix4(M); const near = []; for (let j = 0; j < n; j++) { if (Math.abs(P.getY(j) - c.y) > 0.01 * L) continue; v.fromBufferAttribute(P, j); if (v.distanceTo(c) < 0.008 * L) near.push(j); } if (!near.length) continue;
      a.fromBufferAttribute(CN, i).applyMatrix3(NMc).normalize(); for (const j of near) a.add(b.fromBufferAttribute(N, j).multiplyScalar(1 / near.length)); a.normalize(); for (const j of near) N.setXYZ(j, a.x, a.y, a.z); b.copy(a).applyMatrix3(NMi).normalize(); CN.setXYZ(i, b.x, b.y, b.z); }
    CPp.needsUpdate = true; CN.needsUpdate = true; chG.computeBoundingSphere(); N.needsUpdate = true;
  }
  const out = { skin: sc, moved: nf, flip: flipN, ref: rfN };
  Object.defineProperty(out, 'ch', { value: chG });
  return out;
}
function armHem(g, bi, A0, D, len) {
  if (bi < 0) return; const P = g.attributes.position, N = g.attributes.normal, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, q = new THREE.Vector3(), v = new THREE.Vector3(), nn = new THREE.Vector3();
  const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const W = (i) => { let w = 0; for (let k = 0; k < 4; k++) if (SI.getComponent(i, k) === bi) w += SW.getComponent(i, k); return w; };
  let rs = 0, rc = 0; const L = [];
  for (let i = 0; i < P.count; i++) { const w = W(i); if (w < 0.3) continue; v.fromBufferAttribute(P, i); q.copy(v).sub(A0); const s = q.dot(D) / len; q.addScaledVector(D, -s * len); const r = q.length();
    if (s > 0.52 && s < 0.78) { rs += r; rc++; } else if (s > 0.22 && s <= 0.52) L.push([i, s, w]); }
  if (!rc) return; const rr = rs / rc;
  for (const [i, s, w] of L) {
    v.fromBufferAttribute(P, i); q.copy(v).sub(A0); const s2 = q.dot(D); q.addScaledVector(D, -s2); const r = q.length(); if (r < 1e-6) continue;
    /* الكتف فوق يبقى (العضلة)، وكل ما نزلنا للطرف نقرب من عرض الذراع */
    const u = sst(0.26, 0.46, s) * Math.min(1, w * 1.4), tr = rr * (1.0 + 0.1 * (1 - sst(0.3, 0.5, s)));
    if (r > tr) { const k = 1 + (tr / r - 1) * u; v.copy(A0).addScaledVector(D, s2).addScaledVector(q, k); P.setXYZ(i, v.x, v.y, v.z); }
    q.normalize(); nn.fromBufferAttribute(N, i).lerp(q, 0.8 * u).normalize(); N.setXYZ(i, nn.x, nn.y, nn.z);
  }
  P.needsUpdate = true; N.needsUpdate = true;
}
/* من فضاء قطعة لفضاء قطعة ثانية بنفس العظام. كل قطعة مضغوطة بمقاييسها، والفرق محفوظ بمصفوفات العظام، فنربط بعظمة مشتركة */
function meshTo(from, to, nm = 'Bip01_Spine2') {
  const f = from.skeleton, t = to.skeleton; if (!f || !t) return to.bindMatrix.clone().invert().multiply(from.bindMatrix);
  let i = f.bones.findIndex((b) => b.name === nm), j = t.bones.findIndex((b) => b.name === nm);
  if (i < 0 || j < 0) { i = 0; j = t.bones.findIndex((b) => b.name === f.bones[0].name); } if (j < 0) return to.bindMatrix.clone().invert().multiply(from.bindMatrix);
  return to.bindMatrix.clone().invert().multiply(t.boneInverses[j].clone().invert()).multiply(f.boneInverses[i]).multiply(from.bindMatrix);
}
/* النقاط اللي بنفس المكان بين قطعتين من نفس الجسم (مثل أسفل فتحة الصدر): اتجاه سطح واحد، فما يبان خط الالتحام.
   الزوايا الحادة الحقيقية (أكثر من ٥٠ درجة) تبقى */
/* طرف قطعة الصدر فوق الرقبة كان بارز قدّام أسفل قطعة الراس (مثلثات مكسّرة تحت الرقبة).
   نرجّع نقاطه شوي ورا سطح الرقبة اللي فوقه، فالرقبة تغطيه. نسخة خفيفة لكل راس (المواقع بس جديدة) */
const CH_U = new WeakMap();
function chestUnder(ch, s, hg, cut, key, body) {
  /* الذاكرة لكل نسخة من القطعة نفسها (نسخ الشكل تتشارك userData، فكانت ترجع نسخة قديمة) */
  const g0 = ch.geometry; let VV = CH_U.get(g0); if (!VV) CH_U.set(g0, (VV = {})); if (VV[key]) return VV[key];
  const HG = hg && hg.attributes.position && hg.attributes.normal ? hg : s.geometry, HP = HG.attributes.position, HN = HG.attributes.normal, CP = g0.attributes.position; if (!HN || !CP) return g0;
  const sk = s.skeleton, B = sk.bones, inv = s.bindMatrix.clone().invert(), m4 = new THREE.Matrix4();
  const at = (nm) => { const i = B.findIndex((b) => b.name === nm); return i < 0 ? null : new THREE.Vector3().setFromMatrixPosition(m4.copy(sk.boneInverses[i]).invert()).applyMatrix4(inv); };
  const nk = at('Bip01_Neck'), hd = at('Bip01_Head'); if (!nk || !hd) return g0;
  const M = meshTo(s, ch), NM = new THREE.Matrix3().getNormalMatrix(M), nB = nk.clone().applyMatrix4(M), dB = hd.clone().applyMatrix4(M).sub(nB), Lb = dB.length(); if (Lb < 1e-6) return g0; dB.divideScalar(Lb);
  const C = hg && hg.attributes.nwC, Y = hg && hg.attributes.nwY, R = 0.3 * Lb, e = 0.05 * Lb, mp = new Map(), hp = [], hn = [], v = new THREE.Vector3(), key3 = (x, y, z) => x + ',' + y + ',' + z;
  for (let i = 0; i < HP.count; i++) {
    if (C && Y && C.getX(i) > 0.5 && Y.getX(i) > cut) continue;
    v.fromBufferAttribute(HP, i).applyMatrix4(M); const h = v.clone().sub(nB).dot(dB) / Lb; if (h > 0.6 || h < -3) continue;
    const j = hp.length; hp.push(v.clone()); hn.push(new THREE.Vector3().fromBufferAttribute(HN, i).applyMatrix3(NM).normalize());
    const k = key3(Math.floor(v.x / R), Math.floor(v.y / R), Math.floor(v.z / R)); const l = mp.get(k); if (l) l.push(j); else mp.set(k, [j]);
  }
  /* نقاط حافة قطعة الصدر اللي لاصقة بالجسم (الخياطة بينهم) ما تتحرك، عشان ما ينفتح شق */
  const n = CP.count, np = new Float32Array(n * 3), pin = new Uint8Array(n); let moved = 0;
  if (body && body.geometry && g0.index) {
    const ix = g0.index.array, ec = new Map(); for (let t = 0; t < ix.length; t += 3) for (let k = 0; k < 3; k++) { const a = ix[t + k], b = ix[t + (k + 1) % 3], kk = a < b ? a + '_' + b : b + '_' + a; ec.set(kk, (ec.get(kk) || 0) + 1); }
    const bd0 = new Uint8Array(n); for (const [kk, c] of ec) if (c === 1) { const [a, b] = kk.split('_'); bd0[+a] = 1; bd0[+b] = 1; }
    const BP = body.geometry.attributes.position, MB = meshTo(body, ch), rr = 0.04 * Lb, bm = new Map(), u = new THREE.Vector3();
    for (let i = 0; i < BP.count; i++) { u.fromBufferAttribute(BP, i).applyMatrix4(MB); const k = key3(Math.floor(u.x / rr), Math.floor(u.y / rr), Math.floor(u.z / rr)); const l = bm.get(k); if (l) l.push(u.clone()); else bm.set(k, [u.clone()]); }
    for (let i = 0; i < n; i++) { if (!bd0[i]) continue; v.fromBufferAttribute(CP, i); const cx = Math.floor(v.x / rr), cy = Math.floor(v.y / rr), cz = Math.floor(v.z / rr);
      out: for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) { const l = bm.get(key3(cx + a, cy + b, cz + c)); if (!l) continue; for (const q of l) if (q.distanceTo(v) < rr) { pin[i] = 1; break out; } } }
  }
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(CP, i); const cx = Math.floor(v.x / R), cy = Math.floor(v.y / R), cz = Math.floor(v.z / R); let bj = -1, bd = R;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) { const l = mp.get(key3(cx + a, cy + b, cz + c)); if (!l) continue; for (const j of l) { const d = v.distanceTo(hp[j]); if (d < bd) { bd = d; bj = j; } } }
    /* بس النقاط اللي تحت سطح الرقبة فعلاً (قريبة من اتجاهه، مو بعد طرفه) */
    if (bj >= 0 && !pin[i]) { const dv = v.clone().sub(hp[bj]), sd = dv.dot(hn[bj]), lat = dv.addScaledVector(hn[bj], -sd).length(), w = Math.min(1, (1 - bd / R) * 2) * (1 - sst0(0.08 * Lb, 0.16 * Lb, lat)); if (sd > -e && w > 0) { v.addScaledVector(hn[bj], -(sd + e) * w); moved++; } }
    np[i * 3] = v.x; np[i * 3 + 1] = v.y; np[i * 3 + 2] = v.z;
  }
  if (!moved) return (VV[key] = g0);
  const g = new THREE.BufferGeometry(); g.index = g0.index; for (const k in g0.attributes) g.setAttribute(k, g0.attributes[k]); g.setAttribute('position', new THREE.BufferAttribute(np, 3));
  g.morphAttributes = g0.morphAttributes; g.morphTargetsRelative = g0.morphTargetsRelative; for (const gr of g0.groups) g.addGroup(gr.start, gr.count, gr.materialIndex);
  g.computeBoundingBox(); g.computeBoundingSphere(); return (VV[key] = g);
}
function seamNormals(g) {
  const P = g.attributes.position, N = g.attributes.normal, n = P.count; if (!N) return;
  let x0 = Infinity, x1 = -Infinity; for (let i = 0; i < n; i++) { const x = P.getY(i); if (x < x0) x0 = x; if (x > x1) x1 = x; }
  const q = (x1 - x0) * 2e-4, mp = new Map(), v = new THREE.Vector3(), w = new THREE.Vector3();
  for (let i = 0; i < n; i++) { const k = Math.round(P.getX(i) / q) + ',' + Math.round(P.getY(i) / q) + ',' + Math.round(P.getZ(i) / q); const l = mp.get(k); if (l) l.push(i); else mp.set(k, [i]); }
  for (const l of mp.values()) {
    if (l.length < 2) continue; v.set(0, 0, 0); for (const i of l) v.add(w.fromBufferAttribute(N, i)); v.normalize();
    for (const i of l) { w.fromBufferAttribute(N, i); if (w.dot(v) > 0.8) N.setXYZ(i, v.x, v.y, v.z); }
  }
  N.needsUpdate = true;
}
/* أعلى الصدر بفساتين الصدر المفتوح: بقايا حافة الياقة الأصلية شريط ضيق اتجاه سطحه غير، فيبان خط.
   ننعّم اتجاه السطح بس (على ١٫٥ سم تقريباً) من تحت قطعة الصدر لين الرقبة، قدّام، والشكل نفسه ما يتغيّر */
function chestSmooth(g, body, ch) {
  const fb = legFrame(body); if (!fb || !ch || !ch.geometry) return; const P = g.attributes.position, N = g.attributes.normal, n = P.count; if (!N) return;
  const M = meshTo(ch, body), CP = ch.geometry.attributes.position, v = new THREE.Vector3(), w = new THREE.Vector3(), s0 = new THREE.Vector3();
  let hMin = Infinity, fz = 0; for (let i = 0; i < CP.count; i++) { v.fromBufferAttribute(CP, i).applyMatrix4(M); hMin = Math.min(hMin, v.dot(fb.up)); fz += v.sub(fb.pel).dot(fb.fwd); }
  const fw = fb.fwd.clone().multiplyScalar(fz < 0 ? -1 : 1);
  const h0 = hMin - 0.3 * fb.tc, r = 0.035 * fb.tc, mp = new Map(), H = new Float32Array(n), key = (x, y, z) => x + ',' + y + ',' + z;
  for (let i = 0; i < n; i++) { v.fromBufferAttribute(P, i); H[i] = v.dot(fb.up); if (H[i] < h0 - r) continue; const k = key(Math.floor(v.x / r), Math.floor(v.y / r), Math.floor(v.z / r)); const l = mp.get(k); if (l) l.push(i); else mp.set(k, [i]); }
  const out = new Float32Array(n * 3), did = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    if (H[i] < h0) continue; v.fromBufferAttribute(P, i); w.fromBufferAttribute(N, i); if (v.clone().sub(fb.pel).dot(fw) < 0 || w.dot(fw) < -0.3) continue;
    const cx = Math.floor(v.x / r), cy = Math.floor(v.y / r), cz = Math.floor(v.z / r); s0.set(0, 0, 0);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) { const l = mp.get(key(cx + a, cy + b, cz + c)); if (!l) continue;
      for (const j of l) { const d = Math.hypot(P.getX(j) - v.x, P.getY(j) - v.y, P.getZ(j) - v.z); if (d > r) continue; const nj = new THREE.Vector3().fromBufferAttribute(N, j); if (nj.dot(fw) < -0.3) continue; s0.addScaledVector(nj, Math.exp(-((d / (0.5 * r)) ** 2))); } }
    if (s0.lengthSq() < 1e-12) continue; s0.normalize(); w.lerp(s0, sst0(h0, h0 + 0.08 * fb.tc, H[i])).normalize(); out[3 * i] = w.x; out[3 * i + 1] = w.y; out[3 * i + 2] = w.z; did[i] = 1;
  }
  for (let i = 0; i < n; i++) if (did[i]) N.setXYZ(i, out[3 * i], out[3 * i + 1], out[3 * i + 2]);
  N.needsUpdate = true;
}
function collarSnap(g, body, ch, cg) {
  cg = cg || ch.geometry; const P = g.attributes.position, N = g.attributes.normal, CP = cg.attributes.position, CN = cg.attributes.normal;
  const M = meshTo(ch, body), NM = new THREE.Matrix3().getNormalMatrix(M), fb = legFrame(body); if (!fb) return;
  const cp = [], cn = []; for (let i = 0; i < CP.count; i++) { cp.push(new THREE.Vector3().fromBufferAttribute(CP, i).applyMatrix4(M)); cn.push(new THREE.Vector3().fromBufferAttribute(CN, i).applyMatrix3(NM).normalize()); }
  const v = new THREE.Vector3(), d = new THREE.Vector3(), tc = fb.tc, R = 0.06 * tc;
  const hMin = Math.min(...cp.map((p) => (p.dot(fb.up) - (fb.up.dot(fb.pel)))));
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i); if (v.dot(fb.up) - fb.up.dot(fb.pel) < hMin - 0.02 * tc) continue;
    let bj = -1, bd = R; for (let j = 0; j < cp.length; j++) { const dd = v.distanceTo(cp[j]); if (dd < bd) { bd = dd; bj = j; } } if (bj < 0) continue;
    /* المسافة على اتجاه سطح الصدر عند أقرب نقطة: لو الجسم بارز عنه نرجعه */
    const nrm = cn[bj], off = d.copy(v).sub(cp[bj]).dot(nrm), t = Math.min(1, (1 - bd / R) * 1.6);
    if (off > 0.001 * tc) { v.addScaledVector(nrm, -(off - 0.001 * tc) * t); P.setXYZ(i, v.x, v.y, v.z); }
    /* الإضاءة نفسها: اتجاه السطح مثل قطعة الصدر */
    d.fromBufferAttribute(N, i).lerp(nrm, t).normalize(); N.setXYZ(i, d.x, d.y, d.z);
  }
  P.needsUpdate = true; N.needsUpdate = true;
}
/* تقسيم مثلثات مختارة ٤ (والجيران اللي يلمسونها ٢ أو ٣ عشان ما تنفتح شقوق). النقاط الجديدة بالنص، وأوزانها على العظام تنجمع وتتوزّع */
function subdivGeo(g, sel, tags, tol) {
  const A = g.attributes, names = Object.keys(A), n0 = A.position.count, ix = g.index.array, P = A.position, gt = ['getX', 'getY', 'getZ', 'getW'];
  const out = {}; for (const k of names) { const a = A[k], arr = []; for (let i = 0; i < n0; i++) for (let c = 0; c < a.itemSize; c++) arr.push(a[gt[c]](i)); out[k] = arr; }
  const W = new Int32Array(n0), km = new Map(); let nw = 0;
  for (let i = 0; i < n0; i++) { const cx = Math.floor(P.getX(i) / tol), cy = Math.floor(P.getY(i) / tol), cz = Math.floor(P.getZ(i) / tol); let w = -1;
    for (let a = -1; a <= 1 && w < 0; a++) for (let b = -1; b <= 1 && w < 0; b++) for (let c = -1; c <= 1 && w < 0; c++) { const l = km.get((cx + a) + ',' + (cy + b) + ',' + (cz + c)); if (l) for (const j of l) if (Math.hypot(P.getX(j) - P.getX(i), P.getY(j) - P.getY(i), P.getZ(j) - P.getZ(i)) < tol) { w = W[j]; break; } }
    if (w < 0) w = nw++; W[i] = w; const k = cx + ',' + cy + ',' + cz; const l = km.get(k); if (l) l.push(i); else km.set(k, [i]); }
  const T = tags.map((t) => Array.from(t)), ek = (a, b) => (W[a] < W[b] ? W[a] + '_' + W[b] : W[b] + '_' + W[a]), nt = ix.length / 3, isS = new Uint8Array(nt), split = new Set(), em = new Map(); let n = n0;
  for (let t = 0; t < nt; t++) { const a = ix[3 * t], b = ix[3 * t + 1], c = ix[3 * t + 2]; if (sel(a, b, c)) { isS[t] = 1; split.add(ek(a, b)); split.add(ek(b, c)); split.add(ek(c, a)); } }
  const mid = (i, j) => {
    const key = i < j ? i + '_' + j : j + '_' + i, m = em.get(key); if (m !== undefined) return m;
    for (const k of names) { if (k === 'skinIndex' || k === 'skinWeight') continue; const sz = A[k].itemSize, o = out[k]; for (let c = 0; c < sz; c++) o.push(0.5 * (o[i * sz + c] + o[j * sz + c])); if (k === 'normal') { const b0 = o.length - 3, l = Math.hypot(o[b0], o[b0 + 1], o[b0 + 2]) || 1; o[b0] /= l; o[b0 + 1] /= l; o[b0 + 2] /= l; } }
    if (out.skinIndex) { const w = new Map(); for (const vv of [i, j]) for (let c = 0; c < 4; c++) { const b = out.skinIndex[vv * 4 + c], x = out.skinWeight[vv * 4 + c] * 0.5; if (x > 0) w.set(b, (w.get(b) || 0) + x); }
      const top = [...w.entries()].sort((p, q) => q[1] - p[1]).slice(0, 4), sum = top.reduce((a2, e) => a2 + e[1], 0) || 1;
      for (let c = 0; c < 4; c++) { out.skinIndex.push(top[c] ? top[c][0] : 0); out.skinWeight.push(top[c] ? top[c][1] / sum : 0); } }
    for (const t of T) t.push(t[i]);
    em.set(key, n); return n++;
  };
  const tri = [];
  for (let t = 0; t < nt; t++) {
    const v = [ix[3 * t], ix[3 * t + 1], ix[3 * t + 2]], s = [0, 1, 2].map((e) => split.has(ek(v[e], v[(e + 1) % 3]))), k = s[0] + s[1] + s[2];
    if (isS[t] || k === 3) { const [a, b, c] = v, ab = mid(a, b), bc = mid(b, c), ca = mid(c, a); tri.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca); }
    else if (k === 0) tri.push(v[0], v[1], v[2]);
    else if (k === 1) { const e = s.indexOf(true), a = v[e], b = v[(e + 1) % 3], c = v[(e + 2) % 3], m = mid(a, b); tri.push(a, m, c, m, b, c); }
    else { const e = s.indexOf(false), c = v[e], a = v[(e + 1) % 3], b = v[(e + 2) % 3], ab = mid(a, b), bc = mid(b, c); tri.push(a, ab, bc, ab, b, bc, a, bc, c); }
  }
  for (const k of names) g.setAttribute(k, k === 'skinIndex' ? new THREE.Uint16BufferAttribute(out[k], 4) : new THREE.Float32BufferAttribute(out[k], A[k].itemSize));
  g.setIndex(tri); return T.map((t) => Uint8Array.from(t));
}
/* قص جسم بخط (f >= 0 يبقى): المثلث اللي يعبر الخط ينقسم، والنقاط الجديدة تاخذ كل خصائصها بالنسبة (والأوزان على العظام تنجمع وتتوزّع) */
function clipGeo(g, f) {
  const A = g.attributes, names = Object.keys(A), n0 = A.position.count, ix = g.index.array, F = new Float32Array(n0);
  for (let i = 0; i < n0; i++) F[i] = f(i);
  const out = {}; for (const k of names) { const a = A[k], arr = []; const gt = ['getX', 'getY', 'getZ', 'getW']; for (let i = 0; i < n0; i++) for (let c = 0; c < a.itemSize; c++) arr.push(a[gt[c]](i)); out[k] = arr; }
  let n = n0; const edge = new Map(), tri = [];
  const mid = (i, j) => {
    const key = i < j ? i + '_' + j : j + '_' + i; if (edge.has(key)) return edge.get(key);
    const t = F[i] / (F[i] - F[j]);
    for (const k of names) {
      const sz = A[k].itemSize, o = out[k];
      if (k === 'skinIndex' || k === 'skinWeight') continue;
      for (let c = 0; c < sz; c++) o.push(o[i * sz + c] * (1 - t) + o[j * sz + c] * t);
    }
    if (out.skinIndex) { const w = new Map(); for (const [v, s] of [[i, 1 - t], [j, t]]) for (let c = 0; c < 4; c++) { const b = out.skinIndex[v * 4 + c], x = out.skinWeight[v * 4 + c] * s; if (x > 0) w.set(b, (w.get(b) || 0) + x); }
      const top = [...w.entries()].sort((p, q) => q[1] - p[1]).slice(0, 4), sum = top.reduce((a2, e) => a2 + e[1], 0) || 1;
      for (let c = 0; c < 4; c++) { out.skinIndex.push(top[c] ? top[c][0] : 0); out.skinWeight.push(top[c] ? top[c][1] / sum : 0); } }
    edge.set(key, n); return n++;
  };
  for (let t = 0; t < ix.length; t += 3) {
    const v = [ix[t], ix[t + 1], ix[t + 2]], inn = v.map((i) => F[i] >= 0);
    if (inn[0] && inn[1] && inn[2]) { tri.push(...v); continue; } if (!inn[0] && !inn[1] && !inn[2]) continue;
    const poly = []; for (let e = 0; e < 3; e++) { const a = v[e], b = v[(e + 1) % 3]; if (F[a] >= 0) poly.push(a); if ((F[a] >= 0) !== (F[b] >= 0)) poly.push(mid(a, b)); }
    for (let e = 1; e + 1 < poly.length; e++) tri.push(poly[0], poly[e], poly[e + 1]);
  }
  const g2 = new THREE.BufferGeometry();
  for (const k of names) { const a = A[k]; g2.setAttribute(k, k === 'skinIndex' ? new THREE.Uint16BufferAttribute(out[k], 4) : new THREE.Float32BufferAttribute(out[k], a.itemSize)); }
  g2.setIndex(tri); g2.computeBoundingSphere(); return g2;
}
function smoothLegs(mesh, m0, ln, real) {
  const key = m0 + '/' + (ln || 0) + (real ? 'r' : ''); if (SMG[key]) { mesh.geometry = SMG[key]; return; }
  if (real) {
    /* الرجول الحقيقية تجي من جسم ثاني: نشيل رجول الفستان (تحت التنورة بشوي)، ونقصّر إذا لازم */
    const g = mesh.geometry.clone(), fr = legFrame(mesh), P = g.attributes.position, n = P.count, H = new Float32Array(n), Xs = new Float32Array(n);
    for (let i = 0; i < n; i++) { const [h, x] = fr(P, i); H[i] = h; Xs[i] = x; }
    /* الرجل = اللي متصل بالركبة (من تحت التنورة)، مو ألواح التنورة اللي جنبها بالخامة */
    const id = new Int32Array(n), map = new Map(); let m = 0;
    for (let i = 0; i < n; i++) { const k = Math.round(P.getX(i) * 1e4) + ',' + Math.round(P.getY(i) * 1e4) + ',' + Math.round(P.getZ(i) * 1e4); let j = map.get(k); if (j === undefined) { j = m++; map.set(k, j); } id[i] = j; }
    const ix = g.index.array, nb = Array.from({ length: m }, () => []), lim = new Uint8Array(m), seen = new Uint8Array(m), st = [];
    for (let i = 0; i < n; i++) if (H[i] < 0.79 && Xs[i] < 0.6) lim[id[i]] = 1;
    for (let t = 0; t < ix.length; t += 3) { const a = id[ix[t]], b = id[ix[t + 1]], c = id[ix[t + 2]]; nb[a].push(b, c); nb[b].push(a, c); nb[c].push(a, b); }
    for (let i = 0; i < n; i++) if (H[i] < 0.12 && Xs[i] < 0.6 && !seen[id[i]]) { seen[id[i]] = 1; st.push(id[i]); }
    while (st.length) { const j = st.pop(); for (const k of nb[j]) if (lim[k] && !seen[k]) { seen[k] = 1; st.push(k); } }
    const keep = []; for (let t = 0; t < ix.length; t += 3) if (!(seen[id[ix[t]]] && seen[id[ix[t + 1]]] && seen[id[ix[t + 2]]])) keep.push(ix[t], ix[t + 1], ix[t + 2]);
    g.setIndex(keep);
    /* الطول: كل التنورة (الباقي تحت الورك) اللي تحت الحافة تطلع لها */
    /* (كل نقطة تحت الحافة تاخذ مكان أقرب نقطة بزاويتها على حلقة التنورة عند الحافة، فيبقى عرض التنورة الحقيقي هناك) */
    if (LEN_T[ln]) {
      const hm = LEN_T[ln], v = new THREE.Vector3(), ang = new Float32Array(n), ring = [];
      for (let i = 0; i < n; i++) { if (seen[id[i]] || Xs[i] >= 0.6) continue; v.fromBufferAttribute(P, i).sub(fr.pel); ang[i] = Math.atan2(v.dot(fr.side), v.dot(fr.fwd)); if (H[i] >= hm && H[i] < hm + 0.2) ring.push(i); }
      const src = new Float32Array(P.count * 3); for (let i = 0; i < n; i++) { src[i * 3] = P.getX(i); src[i * 3 + 1] = P.getY(i); src[i * 3 + 2] = P.getZ(i); }
      if (ring.length) for (let i = 0; i < n; i++) {
        if (seen[id[i]] || Xs[i] >= 0.6 || H[i] >= hm) continue; let bj = ring[0], bd = 9;
        for (const j of ring) { let da = Math.abs(ang[i] - ang[j]); if (da > Math.PI) da = 2 * Math.PI - da; const dd = da + (H[j] - hm) * 0.6; if (dd < bd) { bd = dd; bj = j; } }
        P.setXYZ(i, src[bj * 3], src[bj * 3 + 1], src[bj * 3 + 2]);
      }
      P.needsUpdate = true;
    }
    g.computeBoundingSphere(); mesh.geometry = SMG[key] = g; return;
  }
  const geo = mesh.geometry.clone(), sk = mesh.skeleton, B = sk.bones, inv = mesh.bindMatrix.clone().invert(), _m4 = new THREE.Matrix4();
  const at = (n) => { const i = B.findIndex((b) => b.name === n); return i < 0 ? null : new THREE.Vector3().setFromMatrixPosition(_m4.copy(sk.boneInverses[i]).invert()).applyMatrix4(inv); };
  const pel = at('Bip01_Pelvis'), nk = at('Bip01_Neck'); if (!pel || !nk) { SMG[key] = mesh.geometry; return; }
  const up = nk.clone().sub(pel).normalize(), P = geo.attributes.position, N = geo.attributes.normal, SI = geo.attributes.skinIndex, SW = geo.attributes.skinWeight, n = P.count;
  const legB = new Set(['Bip01_L_Calf', 'Bip01_R_Calf', 'Bip01_L_Foot', 'Bip01_R_Foot', 'Bip01_L_Thigh', 'Bip01_R_Thigh'].map((x) => B.findIndex((b) => b.name === x)).filter((i) => i >= 0));
  const ft = at('Bip01_L_Foot'), cf = at('Bip01_L_Calf'), H = cf.clone().sub(ft).dot(up), h0 = ft.dot(up);
  const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  /* نقاط القطع (نفس المكان بأكثر من نسخة) تتعامل كنقطة وحدة */
  const id = new Int32Array(n), map = new Map(), v = new THREE.Vector3(); let m = 0;
  for (let i = 0; i < n; i++) { const k = Math.round(P.getX(i) * 1e5) + ',' + Math.round(P.getY(i) * 1e5) + ',' + Math.round(P.getZ(i) * 1e5); let j = map.get(k); if (j === undefined) { j = m++; map.set(k, j); } id[i] = j; }
  const pos = new Float32Array(m * 3), w = new Float32Array(m); for (let i = 0; i < n; i++) { v.fromBufferAttribute(P, i); pos.set([v.x, v.y, v.z], id[i] * 3);
    let lw = 0; for (let q = 0; q < 4; q++) if (legB.has(SI.getComponent(i, q))) lw += SW.getComponent(i, q);
    const h = (v.dot(up) - h0) / H; w[id[i]] = lw > 0.6 ? sst(0.12, 0.3, h) * (1 - sst(1.1, 1.32, h)) : 0; }
  const nb = Array.from({ length: m }, () => new Set()), ix = geo.index.array;
  for (let t = 0; t < ix.length; t += 3) { const a = id[ix[t]], b = id[ix[t + 1]], c = id[ix[t + 2]]; if (!(w[a] || w[b] || w[c])) continue; nb[a].add(b).add(c); nb[b].add(a).add(c); nb[c].add(a).add(b); }
  const tmp = new Float32Array(m * 3);
  for (let it = 0; it < 10; it++) {
    tmp.set(pos);
    for (let j = 0; j < m; j++) { if (!w[j] || !nb[j].size) continue; let x = 0, y = 0, z = 0; for (const k of nb[j]) { x += tmp[k * 3]; y += tmp[k * 3 + 1]; z += tmp[k * 3 + 2]; } const c = 1 / nb[j].size, l = 0.6 * w[j];
      pos[j * 3] += (x * c - tmp[j * 3]) * l; pos[j * 3 + 1] += (y * c - tmp[j * 3 + 1]) * l; pos[j * 3 + 2] += (z * c - tmp[j * 3 + 2]) * l; }
  }
  /* الاتجاهات (للإضاءة) من الشكل الجديد، نفس الشي لكل نسخ النقطة */
  const nm = new Float32Array(m * 3), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let t = 0; t < ix.length; t += 3) { const i0 = id[ix[t]], i1 = id[ix[t + 1]], i2 = id[ix[t + 2]]; if (!(w[i0] || w[i1] || w[i2])) continue;
    a.fromArray(pos, i0 * 3); b.fromArray(pos, i1 * 3).sub(a); c.fromArray(pos, i2 * 3).sub(a); b.cross(c); for (const q of [i0, i1, i2]) { nm[q * 3] += b.x; nm[q * 3 + 1] += b.y; nm[q * 3 + 2] += b.z; } }
  for (let i = 0; i < n; i++) { const j = id[i]; if (!w[j]) continue; P.setXYZ(i, pos[j * 3], pos[j * 3 + 1], pos[j * 3 + 2]);
    a.set(nm[j * 3], nm[j * 3 + 1], nm[j * 3 + 2]).normalize(); b.fromBufferAttribute(N, i); b.lerp(a, w[j]).normalize(); N.setXYZ(i, b.x, b.y, b.z); }
  /* الطول: نقاط التنورة (الشريط النص في الخامة) اللي تحت الحافة الجديدة تطلع لها، فتختفي والفخذ اللي تحتها يبان */
  if (LEN_T[ln]) {
    const UV = geo.attributes.uv, th = at('Bip01_L_Thigh'), kH = cf.dot(up), tH = th.dot(up) - kH, hem = kH + LEN_T[ln] * tH, hip = kH + 0.9 * tH;
    for (let i = 0; i < n; i++) { const u = UV.getX(i); if (u < 0.36 || u > 0.64) continue; v.fromBufferAttribute(P, i); const h = v.dot(up); if (h >= hem || h > hip) continue; v.addScaledVector(up, hem - h); P.setXYZ(i, v.x, v.y, v.z); }
  }
  P.needsUpdate = N.needsUpdate = true; geo.computeBoundingSphere(); SMG[key] = geo; mesh.geometry = geo;
}

/* قلادة: سلسال حول قاعدة الرقبة نازل للصدر، وعليه حجر. نحسب مكانه على الجلد نفسه (أشعة على الجسم)، ونثبّته بعظمة الصدر */
const JMAT = {};
const jmat = (k) => (JMAT[k] = JMAT[k] || (k === 'gem' ? new THREE.MeshStandardMaterial({ color: 0xf4f8ff, metalness: 0.1, roughness: 0.04, emissive: 0x1a2230, flatShading: true })
  : k === 'rose' ? new THREE.MeshStandardMaterial({ color: 0xeaa58c, metalness: 0.55, roughness: 0.3, emissive: 0x2c130b, flatShading: true })
  : new THREE.MeshStandardMaterial({ color: k === 'gold' ? 0xe0b458 : 0xe6e9ef, metalness: 0.45, roughness: 0.28, emissive: k === 'gold' ? 0x2a1a04 : 0x16181c })));
/* قلب منفوخ شوي بسطح مطروق (حبيبات صغيرة) */
function heartGeo(w) {
  const sh = new THREE.Shape(), s = w / 2;
  sh.moveTo(0, -s); sh.bezierCurveTo(s * 0.35, -s * 0.55, s, -s * 0.15, s, s * 0.38); sh.bezierCurveTo(s, s * 0.82, s * 0.58, s * 1.02, s * 0.28, s * 0.98); sh.bezierCurveTo(s * 0.1, s * 0.95, 0, s * 0.82, 0, s * 0.66);
  sh.bezierCurveTo(0, s * 0.82, -s * 0.1, s * 0.95, -s * 0.28, s * 0.98); sh.bezierCurveTo(-s * 0.58, s * 1.02, -s, s * 0.82, -s, s * 0.38); sh.bezierCurveTo(-s, -s * 0.15, -s * 0.35, -s * 0.55, 0, -s);
  const g = new THREE.ExtrudeGeometry(sh, { depth: w * 0.08, bevelEnabled: true, bevelThickness: w * 0.1, bevelSize: w * 0.07, bevelSegments: 3, curveSegments: 14 });
  const P = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const f = v.z > w * 0.08 ? 1 : 0; const n = Math.sin(v.x * 2300) * Math.sin(v.y * 2100 + v.x * 900); v.z += f * (w * 0.05 * (1 - (v.x * v.x + v.y * v.y) / (s * s)) + n * w * 0.012); P.setZ(i, v.z); }
  g.computeVertexNormals(); g.translate(0, -s * 0.98, 0); return g;
}
/* دمج شكلين بسيطين (بدون مكتبة): نفس الخصائص، بدون فهارس */
function mergeTwo(a, b) {
  const A = a.index ? a.toNonIndexed() : a, B = b.index ? b.toNonIndexed() : b, g = new THREE.BufferGeometry();
  for (const k of ['position', 'normal']) { const x = A.attributes[k].array, y = B.attributes[k].array, z = new Float32Array(x.length + y.length); z.set(x); z.set(y, x.length); g.setAttribute(k, new THREE.BufferAttribute(z, 3)); }
  for (const q of [a, b, A, B]) if (q !== g) q.dispose(); return g;
}
function jewel(obj, body, chest, bones, jw) {
  const sp = bones.Bip01_Spine2, nkB = bones.Bip01_Neck; if (!sp || !nkB) return null;
  obj.updateMatrixWorld(true); const targets = [body, chest].filter(Boolean), rc = new THREE.Raycaster(), o = new THREE.Vector3(), d = new THREE.Vector3();
  for (const t of targets) { t.skeleton.update(); t.boundingSphere = null; }
  const nk = nkB.getWorldPosition(new THREE.Vector3()), up = new THREE.Vector3(0, 1, 0);
  /* نقطة على الجلد: من برّا للداخل باتجاه محور الرقبة */
  const hit = (x, y, zc, ang) => { o.set(x + Math.sin(ang) * 0.4, y, zc + Math.cos(ang) * 0.4); d.set(-Math.sin(ang), 0, -Math.cos(ang)); rc.set(o, d); rc.far = 0.6; const h = rc.intersectObjects(targets, false)[0]; return h ? h.point.clone().addScaledVector(d, -0.0032) : null; };
  const yb = nk.y - 0.045, f0 = hit(0, yb, nk.z, 0), b0 = hit(0, yb, nk.z, Math.PI); if (!f0 || !b0) return null;
  const zc = (f0.z + b0.z) / 2, pts = [];
  /* حول الرقبة: ورا أعلى شوي، وقدّام ينزل لين الحجر */
  const drop = jw === 1 ? 0.062 : 0.085, N = 48;
  for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2, fr = Math.max(0, Math.cos(a)); const y = yb + 0.012 * (1 - fr) - drop * Math.pow(fr, 3.2);
    const p = hit(Math.sin(a) * 0.001, y, zc, a); if (p) pts.push(p); }
  if (pts.length < 30) return null;
  const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal');
  const cg = new THREE.TubeGeometry(curve, 160, jw === 3 ? 0.0011 : jw === 1 ? 0.0009 : 0.0007, 5, true);
  /* الحجر/القلب: تحت أوطى نقطة، طالع شوي عن الجلد، ووجهه لقدّام */
  let low = pts[0]; for (const p of pts) if (p.y < low.y) low = p;
  let gg;
  if (jw === 1) { gg = heartGeo(0.021); const bail = new THREE.TorusGeometry(0.0019, 0.0006, 5, 10); gg.translate(0, -0.0015, 0); gg = mergeTwo(gg, bail); gg.rotateX(-0.2); const hc = hit(0, low.y - 0.011, zc, 0); gg.translate(low.x, low.y, Math.max(low.z, hc ? hc.z : low.z) + 0.0045); }
  else { gg = jw === 2 ? new THREE.OctahedronGeometry(0.0065, 0) : new THREE.SphereGeometry(0.0045, 10, 8); gg.scale(jw === 2 ? 0.8 : 1, jw === 2 ? 1.35 : 1, jw === 2 ? 0.55 : 0.6); gg.translate(low.x, low.y - (jw === 2 ? 0.0095 : 0.006), low.z + 0.0035); }
  /* بإحداثيات عظمة الصدر */
  sp.updateWorldMatrix(true, false); const toB = sp.matrixWorld.clone().invert(); cg.applyMatrix4(toB); gg.applyMatrix4(toB);
  const chain = new THREE.Mesh(cg, jmat(jw === 3 ? 'gold' : 'silver')), gem = new THREE.Mesh(gg, jw === 1 ? jmat('rose') : jw === 3 ? jmat('gold') : jmat('gem'));
  chain.name = 'jewelChain'; gem.name = 'jewelGem'; sp.add(chain, gem);
  return { mats: [], geos: [cg, gg] };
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
const _qf = new THREE.Quaternion();
/* البوسة: نوجّه الصدر والرقبة والراس لين نقطة الفم توصل لنقطة الالتقاء (كل عظمة تاخذ جزء) */
const _km1 = new THREE.Vector3(), _km2 = new THREE.Vector3(), _kt = new THREE.Vector3(), _kd = new THREE.Vector3(), _kp = new THREE.Vector3(), _ka = new THREE.Vector3(), _kb = new THREE.Vector3();
const _kcl = [new THREE.Quaternion(), new THREE.Quaternion()], _kfw = new THREE.Vector3(), _kq = new THREE.Quaternion(), _kq2 = new THREE.Quaternion(), _kw0 = new THREE.Quaternion(), _kpq = new THREE.Quaternion(), _kf = new THREE.Vector3();
const KCH = ['Bip01_Spine1', 'Bip01_Spine2', 'Bip01_Neck', 'Bip01_Head'], KCW = [0.5, 0.55, 0.7, 0], _khq = new THREE.Quaternion(), _kq0 = KCH.map(() => new THREE.Quaternion()), _khL = new THREE.Vector3(), _khR = new THREE.Vector3(), _kmf = new THREE.Vector3(), _kml = new THREE.Vector3();
/* نقطة باطن الكف (بين الرسغ والأصابع): دالة وحدة مشتركة بدل دالة جديدة كل فريم */
let _pfH = null, _pfK = null;
/* مفاصل الرجل بالترتيب، وكم يرتفع كل مفصل عن الفراش */
const BLJ = ['_Thigh', '_Calf', '_Foot', '_Toe0'], BLR = [0.072, 0.056, 0.04];
const palmPt = (o) => { _pfH.getWorldPosition(o); if (_pfK) o.lerp(_pfK.getWorldPosition(_x1), 0.6); return o; };
const _bhL = new THREE.Vector3(), _bhR = new THREE.Vector3(), _bn = new THREE.Vector3(), _bf = new THREE.Vector3(), _bt = new THREE.Vector3(), _bq = new THREE.Quaternion(), _bkA = new THREE.Vector3();
/* السرير: مفصل راسها فوق صدره بهالمسافة (نص سماكة الصدر + جنب الراس) */
const BED_REST_N = 0.21;
/* اللمس الحقيقي (lounge-contact.js): زوايا الكوع اللي نجربها، ونقاط الجذع اللي نقيس منها التلامس */
/* لف الأصابع على جسمه (الضمة والبوسة واقفين) */
const FLIM = [0.8, 0.7, 0.4], _fac = [0, 0, 0], _fp = new THREE.Vector3(), _ft = new THREE.Vector3(), _fn = new THREE.Vector3(), _fj = new THREE.Vector3(), _fc = new THREE.Vector3(), _fa = new THREE.Vector3(), _fv = new THREE.Vector3(), _fw = new THREE.Vector3(), _fq = new THREE.Quaternion(), _fq2 = new THREE.Quaternion();
const SWV = [0, 0.3, -0.3, 0.6, -0.6, 0.95, -0.95, 1.35, -1.35], _cn = new THREE.Vector3(), _cp = new THREE.Vector3(), _cd = new THREE.Vector3(), _cf = new THREE.Vector3(), _cl = new THREE.Vector3(), _cs = new THREE.Vector3(), _ce = new THREE.Vector3(), _ca = new THREE.Vector3(), _cx = new THREE.Vector3(), _cy = new THREE.Vector3(), _cz = new THREE.Vector3(), _cq = new THREE.Quaternion(), _cq2 = new THREE.Quaternion(), _cq3 = new THREE.Quaternion();
const TOR = [['Bip01_Pelvis', 0.5], ['Bip01_Spine', 0.5], ['Bip01_Spine1', 0.5], ['Bip01_Spine2', 0.3], ['Bip01_Spine2', 0.7], ['Bip01_Neck', 0.4], ['Bip01_L_Clavicle', 0.75], ['Bip01_R_Clavicle', 0.75]].map(([n, t]) => [SEG_I[n], t]);
const ARMP = [0.55, 1, 0.3, 0.55, 0.8];
/* لفة الرسغ حول باطن الكف (انحراف الرسغ الطبيعي ±٢٥° تقريباً)، وأطراف الأصابع الأربع */
const TWV = [0, 0.15, -0.15, 0.3, -0.3, 0.45, -0.45], _twT = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], _twY = new THREE.Vector3(), _twQ = new THREE.Quaternion();
const WLT = [0.45, 0.8, 1.25, 2, 3.6, 12], LFP = ['Hand', 'Finger0', 'Finger01', 'Finger1', 'Finger2', 'Finger3', 'Finger4'], WTH = [0.3, 0, 0.6, -0.3, 0.9, -0.6, 1.2, 1.5, 1.8, 2.15, -1], WOV = [[0.55, 0.15], [0.8, 0.15], [0.8, 0.5], [0.95, 0.35]], _wS = new THREE.Vector3(), _wE = new THREE.Vector3(), _wP = new THREE.Vector3(), _wU = new THREE.Vector3(), _w1 = new THREE.Vector3(), _w2 = new THREE.Vector3(), _wQ = new THREE.Vector3(), SEG_UP = { Bip01_Spine: 'Bip01_Spine1', Bip01_Spine1: 'Bip01_Spine2' }, _hsW = new THREE.Vector3(), _hsB = new THREE.Vector3(), _hsN = new THREE.Vector3();
/* مسافة الحوض فوق المقعد وهو جالس (مقاسة من الجلسة على الأرض) */
const SEAT_G = 0.15;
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

/* الدركسون بالسيارة: مركزه، محوره لجهة السايق، فوقه، ويمينه. وثنية مفاصل الأصابع عليه */
const _sA = new THREE.Vector3(...WHEEL.a).normalize(), _sC = carPt(...WHEEL.c, new THREE.Vector3()).addScaledVector(_sA, WHEEL.d * CAR_K), _sX = new THREE.Vector3(1, 0, 0), _sU = new THREE.Vector3().crossVectors(_sA, _sX).normalize(), STC = [0.75, 1.15, 0.7];
const _sr = new THREE.Vector3(), _sf = new THREE.Vector3(), _sp = new THREE.Vector3(), _st = new THREE.Vector3(), _sa = new THREE.Vector3(), _sb = new THREE.Vector3(), _sc = new THREE.Vector3(), _sm = new THREE.Matrix4(), _sn = new THREE.Matrix4(), _sq = new THREE.Quaternion(), _sq2 = new THREE.Quaternion(), _sq3 = new THREE.Quaternion();
let MIN_G = null, MIN_M = null;
export class RealBody {
  /* c = نتيجة composeReal (لكل شخصية نسختها)، h = الشخصية العادية المخفية، F = وجهها */
  constructor(c, h, F) {
    this.h = h; this.F = F; this.obj = c.obj; this.mats = c.mats; this.skels = c.skels; this.geos = c.geos || []; this.g = c.g; this.ry = c.ry || null; this.dp = c.dp || 0; this.lq = c.lq || null; this.u = 1; this.pelOldY = 0;
    this.bones = {}; this.fqB = {}; this.obj.traverse((o) => { if (o.isBone) { this.bones[o.name] = o; if (/_Finger[0-4]\d?$/.test(o.name)) this.fqB[o.name] = o.quaternion.clone(); } if (o.isMesh) { o.frustumCulled = false; o.castShadow = false; o.receiveShadow = false; if (o.morphTargetDictionary) this.head = o;
      /* الشعر: حواف أنعم مع التنعيم (MSAA) */
      if (/_lash$/.test(o.name) && o.material.alphaTest > 0) o.material.alphaToCoverage = true; } });
    this.src = { ...h, eyeL: F.eyes[0], eyeR: F.eyes[1] };
    this.map = MAP.filter(([a, b]) => this.src[a] && this.bones[b]).map(([a, b, grp]) => ({ s: this.src[a], b: this.bones[b], grp, qs: new THREE.Quaternion(), qt: new THREE.Quaternion() }));
    this.pel = this.bones.Bip01_Pelvis; this.root = this.obj.getObjectByName('Bip01') || null;
    const D = this.head ? this.head.morphTargetDictionary : {};
    this.M = Object.fromEntries(Object.keys(D).map((k) => [k, D[k]]));
    h.root.add(this.obj);
    this.rest(); this.mouthIn();
    /* نخفي الشخصية العادية بالطبقات (مو visible لأن كودها يغيّر visible كل فريم) */
    this.hid = []; this.hideOld();
    this.t = 0; this.W = { leg: 1, sp: 1, hd: 1, aL: 1, aR: 1, eye: 1 }; this.mix = null; this.gy = 0; this.talkT = 0; this.listenT = 0;
    loadMotion(this.g).then((C) => { if (!this.gone) this.motion(C); }).catch(() => {});
  }
  isMine(o) { for (let p = o; p; p = p.parent) if (p === this.obj) return true; return false; }
  /* نخفي قطع الشخصية العادية. نعيدها بعد كل تغيير شكل: الشعر القديم ينبني من جديد (قطعة جديدة)، وكان يطلع كتلة سودا فوق الراس */
  hideOld() { this.hid = this.hid.filter((o) => o.parent); this.h.root.traverse((o) => { if (o.isMesh && !this.isMine(o) && !this.hid.includes(o)) { this.hid.push(o); o.layers.set(7); } }); }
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
    /* الترقوة نسبة للصدر بالوقفة العادية (معلّقة بالرقبة بهالهيكل) */
    const s2 = this.bones.Bip01_Spine2; this.clR = s2 ? ['L', 'R'].map((sd) => this.bones['Bip01_' + sd + '_Clavicle']).filter(Boolean).map((b) => ({ b, p0: b.position.clone(), p: s2.worldToLocal(b.getWorldPosition(new THREE.Vector3())), q: s2.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(b.getWorldQuaternion(_q)).clone() })) : [];
    for (const n in this.bones) { const f = FINGERS.exec(n); if (f) { const b = this.bones[n]; b.rotateZ(CURL[+f[1]] * SEG[f[2]]); b.updateMatrixWorld(true); } }
    for (const m of this.map) rq(m.b, m.qt);
    this.pel0 = this.pel.position.clone(); this.pelW0 = rp(this.pel); this.k = this.pelW0.y / Math.max(0.3, this.hip0.y);
    /* الرجل الأطول رفعت الحوض وهو واقف بس؛ وهو جالس الحوض يبقى على المقعد مثل قبل */
    this.k0 = (this.pelW0.y - this.dp) / Math.max(0.3, this.hip0.y);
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
    /* جسمي وأنا لابس النظارة: بدون تمدد ولا التفات لحاله (التمدد يحرّك عيوني ٤ سم وهي حركة ما سويتها أنا = دوخة) */
    const own = !!(L && L.vr && L.vr.on && L.me === av);
    /* ولا حركات الكلام والضحك: تميّل الرقبة لين ١٨ سم. هذا بنظري أنا بس، شريكي يشوفني أأشّر وأضحك عادي بجهازه */
    if (own && (grp === 'talk' || grp === 'listen' || grp === 'laugh')) grp = 'idle';
    if (grp === 'idle' && this.grp === 'extra' && this.left > 0 && !own) grp = 'extra';
    const fade = grp === 'walk' || this.grp === 'walk' ? 0.28 : grp === 'sit' || this.grp === 'sit' ? 0.6 : 0.45;
    this.left -= dt;
    if (grp !== this.grp || (this.left <= 0 && grp !== 'walk' && grp !== 'wave')) {
      let k = pick(GROUP[grp] || GROUP.idle, this.curK);
      /* بين لقطات الوقفة: أحياناً يلتفت حوله أو يرتّب شعره أو يتمطّى */
      if (grp === 'idle' && this.grp === 'idle' && !own && Math.random() < 0.22) { grp = 'extra'; k = pick(GROUP.extra.filter((x) => this.C[x])); }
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
    const tw = av.touch ? av.touch.w : 0, ts = av.touch ? av.touch.s : '';
    const hug = Math.max(av.hugW || 0, (av.kissW || 0) * 0.85), hold = av.holdW || 0, fl = av.life ? av.life.floorW || 0 : 0, hk = g && g.k === 'heart' ? clamp01(g.t / 0.35) * clamp01((g.d - g.t) / 0.45) : 0;
    const vrMe = own;
    const sitW = av.sit ? 1 : 0, hs = L && L.me === av ? L.holdSideM : L && L.holdSideO;
    const lw = av.lie ? av.lieK || 0 : 0;
    const T = { leg: Math.max(sitW, fl, hug * 0.35, lw), sp: Math.max(sitW * 0.8, fl, hug, lw), hd: vrMe || (av.kissW || 0) > 0.05 || lw > 0.02 ? 1 : this.grp === 'walk' ? 0.55 : 0.8, aL: Math.max(fl, hug, hk, hold * (hs === 'R' ? 0 : 1), ts === 'L' ? tw : 0, lw), aR: Math.max(fl, hug, hk, hold * (hs === 'L' ? 0 : 1), ts === 'R' ? tw : 0, lw), eye: 1 };
    for (const k in T) this.W[k] += (T[k] - this.W[k]) * ease(k === 'hd' ? 4 : 7, dt);
  }
  /* كل فريم بعد ما الشخصية العادية تخلص حركتها ولمسها */
  update(dt, av, ctx) {
    const h = this.h; this.t += dt; this.dtN = dt; if (this.clvM) { this.clvM = 0; for (const c of this.clR) c.b.position.copy(c.p0); }
    /* الأصابع اللي فرديناها على جسمه الفريم اللي فات ترجع لوضعها (ما تتراكم) */
    if (this.fqE) { this.fqE = 0; for (let i = 0; i < this.fgB.length; i++) this.fgB[i].quaternion.copy(this.fqS[i]); }
    const C = this.mateV(av);
    if (ctx && av.L) { if (av.L.me === av) av.L.holdSideM = ctx.holdSide; else av.L.holdSideO = ctx.holdSide; }
    const mix = this.mix;
    if (mix) {
      for (let i = 0; i < this.anim.length; i++) this.anim[i].quaternion.copy(this.svQ[i]);
      if (this.svP) this.root.position.copy(this.svP);
      this.drive(dt, av); mix.update(dt);
      for (let i = 0; i < this.anim.length; i++) this.svQ[i].copy(this.anim[i].quaternion);
      if (this.svP) this.svP.copy(this.root.position);
      /* الرجل أطول من رجل اللقطة: نرفع الجذر بنفس الفرق */
      if (this.ry && this.root) this.root.position.add(this.ry);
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
        const hy = hp.y; _v.copy(this.pelW0).addScaledVector(hp.sub(this.hip0), this.k);
        /* u: واقف 1، جالس 0. وهو جالس: نفس ارتفاع الحوض القديم، ناقص اللي صغر من سماكة الجسم تحته (الجسم أصغر شوي) */
        if (this.lq && av.lie && av.lieK > 0.001) this.u = 1;
        else if (this.lq) { const u = this.u = clamp01((hy / Math.max(0.3, this.hip0.y) - 0.62) / 0.3); this.pelOldY = this.k0 * hy; _v.y = this.k0 * hy + (this.pelW0.y - this.k0 * this.hip0.y) * u - (1 - this.lq.sh) * SEAT_G * (1 - u); }
        _v.applyMatrix4(h.root.matrixWorld); P.worldToLocal(_v);
        if (mix) B.position.lerpVectors(this.pel0, _v, w); else B.position.copy(_v);
        if (this.cpo && this.cpo.lengthSq() > 1e-8) { P.getWorldQuaternion(_cq).invert(); P.getWorldScale(_cy); B.position.add(_cx.copy(this.cpo).applyQuaternion(_cq).divide(_cy)); }
      }
      B.updateMatrixWorld(true);
    }
    /* الجلسة: الفخذ أطول من قبل، فالركبة تنثني على قدها عشان القدم تبقى على أرضها مثل قبل */
    if (this.lq && this.W.leg > 0.05 && this.u < 0.98) {
      const Q = this.lq, wk = this.W.leg * (1 - this.u), rT = 1 / ((1 + Q.t) * Q.sh), rC = 1 / ((1 + Q.c) * Q.sh);
      _bk.set(Math.sin(av.yaw), 0, Math.cos(av.yaw)); const pl = _x0.setFromMatrixPosition(this.pel.matrixWorld).applyMatrix4(ri), py = pl.y;
      const LG = this.legIK || (this.legIK = ['L', 'R'].map((sd) => { const b = (n) => this.bones['Bip01_' + sd + '_' + n], ft = b('Foot'); return { th: b('Thigh'), ca: b('Calf'), ft, palm: (o) => ft.getWorldPosition(o) }; }).filter((x) => x.th && x.ca && x.ft));
      for (let li = 0; li < LG.length; li++) {
        const { th, ca, ft, palm } = LG[li];
        /* وين كان الكاحل بالرجل القديمة (نفس الزوايا من نفس الحوض)، ناقص اللي صغر من القدم؛ ومكانه الأفقي من الرجل الجديدة (القدم قدّام شوي مع الفخذ الأطول) */
        const hy0 = _v3.setFromMatrixPosition(th.matrixWorld).applyMatrix4(ri).y, ky = _x1.setFromMatrixPosition(ca.matrixWorld).applyMatrix4(ri).y;
        _tg.setFromMatrixPosition(ft.matrixWorld).applyMatrix4(ri);
        _tg.y = this.pelOldY + (hy0 - py) / Q.sh + (ky - hy0) * rT + (_tg.y - ky) * rC - this.ank0 * (1 / Q.sh - 1); _tg.applyMatrix4(h.root.matrixWorld);
        ft.getWorldQuaternion(_qf);
        ik2(th, ca, palm, _tg, _bk, wk);
        ca.updateWorldMatrix(true, false); ca.getWorldQuaternion(_q2); ft.quaternion.copy(_q2.invert().multiply(_qf)); ft.updateMatrixWorld(true);
      }
    }
    /* السيارة: الرجول قدّام على أرضيتها (كانت نازلة على الشارع)، والورك على الجلدة */
    { const on = !!(av.sit && av.sit[0] === '_car' && av.L && av.L.venue && av.L.venue.k === 'car'); this.carW = on ? Math.min(1, (this.carW || 0) + dt * 4) : 0; if (this.carW > 0) carPose(this, av, this.carW); }
    /* كرسي الشمس: منسدح عليه */
    { const S = av.sit && av.sit[0] === '_sun' && av.L && av.L.venue ? av.L.venue.bedAt(av.sit[1]) : null, tr = S && av.L.me === av && av.L.sitTr; if (S) this.sunS = S; this.sunP = Math.max(0, Math.min(1, (this.sunP || 0) + (S ? (tr && tr.t < 0.35 ? 0 : dt / 1.1) : -dt / 0.5))); const x = this.sunP; av.sunW = x * x * (3 - 2 * x); if (x > 0 && this.sunS) sunPose(this, av, av.sunW, this.sunS, LIE_T); }
    /* الجسمين يتلامسون بدون ما يدخلون ببعض (الضمة، البوسة، السرير) */
    const tch = C ? Math.max(av.hugW || 0, av.kissW || 0, av.lie ? av.lieK || 0 : 0) : 0;
    /* الراس يميل بالضمّة والبوسة والترقوة معلّقة بالرقبة، فكان كتف يرتفع ١٣ سم فوق الثاني: الترقوة تتبع الصدر */
    const cq = Math.max(av.hugW || 0, av.kissW || 0) * (1 - (av.lie ? av.lieK || 0 : 0));
    if (cq > 0.01) this.clav(cq);
    this.torsoPush(dt, C, tch, !!(av.lie && av.lieK > 0.05));
    /* اللمس: كف الحقيقي يوصل لنفس مكان كف العادية (مسك اليد، الضمة، القلب، الجلسة على الأرض) — والضحكة بالحركة الحقيقية لو موجودة */
    const g = av.gest, hk = g && g.k === 'heart' ? clamp01(g.t / 0.35) * clamp01((g.d - g.t) / 0.45) : 0;
    const tw = av.touch ? av.touch.w : 0;
    const kw = av.kissW || 0;
    /* اختيار مكان اليدين يثبت بأول إطار من الضمّة أو البوسة (لو تغيّر بالنص ما تنط اليد) */
    if (!(this.hwP > 0.01)) this.hugAt = av.handHug; if (!(this.kwP > 0.01)) this.kisAt = av.handKiss; this.hwP = av.hugW || 0; this.kwP = kw;
    /* البوسة أول (الصدر والراس يميلون)، بعدها الكفوف توصل لمكانها */
    const lw = av.lie ? av.lieK || 0 : 0;
    /* السرير: راسها يرتاح على صدره قبل أي شي */
    if (lw > 0.3 && av.lie === 2 && kw < 0.98) { const x = clamp01((lw - 0.3) / 0.7); this.restHead(av, x * x * (3 - 2 * x) * (1 - kw)); }
    if (kw > 0.01 && !(av.L && av.L.vr && av.L.vr.on && av.L.me === av)) { this.kissAim(av, kw); if (cq > 0.01) this.clav(cq); } else this.m0k = 0;
    const cw = clamp01(Math.max(av.holdW || 0, av.hugW || 0, kw * 0.85, hk, mix ? 0 : (av.laughW || 0) * 0.9, av.life.floorW || 0, tw, lw));
    if (cw > 0.01) {
      const selfK = clamp01(1 - Math.max(av.holdW || 0, av.hugW || 0, kw, tw, lw) * 1.5);
      if (selfK > 0) { this.bones.Bip01_Spine2.getWorldPosition(_dl); _dl.sub(h.chest.getWorldPosition(_x0)); }
      const kh = kw > 0.01 && this.kissHands(av), bh = lw > 0.01 && this.bedHands(av);
      if (C) C.MV.full = lw < 0.01 && (((av.hugW || 0) > 0.01 && (this.hugAt || 'back') !== 'back') || (kw > 0.01 && (this.kisAt || 'back') !== 'back'));
      for (const sd of ['L', 'R']) {
        const aw = mix ? this.W['a' + sd] : 1; if (aw < 0.02) continue;
        const hand = this.bones['Bip01_' + sd + '_Hand'], kn = this.bones['Bip01_' + sd + '_Finger2']; _bk.set(-Math.sin(av.yaw), 0, -Math.cos(av.yaw)); if (lw > 0.01) { this.h.body.getWorldQuaternion(_bq); _bn.set(0, 0, -1).applyQuaternion(_bq); _bk.lerp(_bn, lw).normalize(); } this.src['hand' + sd].getWorldPosition(_tg);
        if (selfK > 0) _tg.addScaledVector(_dl, selfK);
        /* الجلسة على الأرض: الكف فوق قماش الركبة (كان على عظمها، فتغوص الأصابع بالثوب وتطلع بقع جلد) */
        const fw = selfK > 0 ? (av.life.floorW || 0) * selfK : 0; if (fw > 0.01) { const cf = this.bones['Bip01_' + sd + '_Calf']; if (cf) { cf.getWorldPosition(_cz); _cz.y += LAP_Y; _cz.addScaledVector(_bk, LAP_B); _tg.lerp(_cz, fw); } }
        if (hk > 0) _tg.y -= 0.06 * hk * selfK;
        if (kh) _tg.lerp(sd === 'L' ? _khL : _khR, kw);
        if (bh) _tg.lerp(sd === 'L' ? _bhL : _bhR, lw);
        /* الكف على سطح جسمه بالضبط: بالضمة والبوسة نقطة على ظهره/رقبته، وبالسرير واللمسة نفس النقطة بس على جلده (مو بالهوا ولا داخله) */
        let sw = 0;
        if (C) {
          const hw = (av.hugW || 0) * (1 - kw), stand = 1 - lw;
          if (hw > 0.01 && stand > 0.01 && this.handSpot(av, C, sd, 'hug', _cz)) { _tg.lerp(_cz, hw * stand); sw = hw * stand; }
          if (kw > 0.01 && stand > 0.01 && this.handSpot(av, C, sd, 'kiss', _cz)) { _tg.lerp(_cz, kw * stand); sw = Math.max(sw, kw * stand); }
          const sn = Math.max(lw, tw && av.touch && !av.touch.self && av.touch.s === sd ? tw : 0);
          /* بالسرير واللمسة: الكف يوصل للجلد بس، ويبقى بشكله الطبيعي (لف الكوع وفرد الأصابع للضمة والبوسة واقفين بس — بالسرير كان يرفع الكف بأصابع مفرودة) */
          /* (لما تقوم للبوسة جسمها يبعد عن النقطة الثابتة: كنا نلزقها لو أقرب من ٧ سم بس، فتبقى اليد بالهوا) */
          if (sn > 0.01) { const d = C.MV.depth(_tg, 0, _cn, 'tnchca'); if (d > -0.16) { _tg.addScaledVector(_cn, d + 0.013); } }
        }
        _pfH = hand; _pfK = kn; ik2(this.bones['Bip01_' + sd + '_UpperArm'], this.bones['Bip01_' + sd + '_Forearm'], palmPt, _tg, _bk, cw * aw);
          if (sw > 0.01) {
          /* الأصابع على ثنيتها الطبيعية (المفرودة كانت مثل النجمة)، والرسغ يلف شوي لين تنطبق الأطراف عليه */
          { const W = this.wr && this.wr[(kw > 0.5 ? 'kiss' : 'hug') + sd]; if (W && W.on) this.elbow(sd, W, sw * aw); else this.swivel(sd, C, sw * aw, dt); } this.palm(sd, C, sw * aw, true); this.twist(sd, C, sw * aw, dt);
          this.lift(sd, C, _tg, sw * aw);
          /* بعد ما يلف الكف: نرجّع نقطة الكف لمكانها على سطحه (اللف يحركها شوي)، ونعدّل الكف مرة ثانية، والأصابع تلتف من أبعد (كانت تطلع ١٠ سم بالهوا فوق كتفه) */
          ik2(this.bones['Bip01_' + sd + '_UpperArm'], this.bones['Bip01_' + sd + '_Forearm'], palmPt, _tg, _bk, cw * aw); this.palm(sd, C, sw * aw * 0.6, true); this.open(sd, C, sw * aw); this.curl(sd, C, sw * aw, 0.13);
        } else { if (this.swA) this.swA[sd] = 0; if (this.twA) this.twA[sd] = 0;
          if (fw > 0.01 && this.lapPalm(sd, fw * aw, av.yaw)) { _pfH = hand; _pfK = kn; ik2(this.bones['Bip01_' + sd + '_UpperArm'], this.bones['Bip01_' + sd + '_Forearm'], palmPt, _tg, _bk, cw * aw); }
        }
        /* بوسة السرير: باطن الكف ينطبق على جسمه (كانت الكفوف واقفة وأصابعها مفرودة لفوق)، بعدين نرجّع الكف لمكانه على سطحه.
           يده هو (تحت) تبقى أصابعها على ثنيتها الطبيعية. يده اليسار تحت ظهرها: نلف الكف بس وما نحرّك الذراع (تحريكه يدخّله بجسمها) */
        if (sw <= 0.01 && C && lw > 0.01 && kw > 0.01) { const bw = lw * kw * aw, nf = av.lie === 1;
          this.palm(sd, C, bw, nf); if (!nf || sd !== 'L') { _pfH = hand; _pfK = kn; ik2(this.bones['Bip01_' + sd + '_UpperArm'], this.bones['Bip01_' + sd + '_Forearm'], palmPt, _tg, _bk, cw * aw); this.palm(sd, C, bw * 0.6, nf); } }
        /* بالسرير واللمسة: الأصابع تلتف على جلده بس (بدون لف الكوع) — كانت مفرودة بالهوا جنب ظهره */
        if (sw <= 0.01 && C && tch > 0.01) { const sn = Math.max(lw, tw && av.touch && !av.touch.self && av.touch.s === sd ? tw : 0); if (sn > 0.01) this.curl(sd, C, sn * aw); }
      }
      if (C) C.MV.full = false;
    }
    if (lw > 0.55) this.bedLegs(clamp01((lw - 0.55) / 0.35));
    if (av.nes) nestBody(this, av, C);
    this.steer(dt, av, ctx, kw, lw);
    if (av.nes) nestHands(this, av, C);
    if (av.sunW > 0.01) { const fr = this.sunF || (this.sunF = { L: 0, R: 0 }), gw = g ? clamp01(g.t / 0.3) * clamp01((g.d - g.t) / 0.4) : 0; for (const sd of ['L', 'R']) fr[sd] = Math.max(ctx && ctx.holdSide === sd ? av.holdW || 0 : 0, av.touch && av.touch.s === sd ? av.touch.w : 0, g && (sd === 'R' || g.k === 'heart' || g.k === 'laugh') ? gw : 0); sunArms(this, av, av.sunW, this.sunS, fr); }
    this.face(dt, av);
  }
  /* الكف يوصل لنقطة (والكوع باتجاه pole) */
  reach(sd, tg, pole, w) { const b = (n) => this.bones['Bip01_' + sd + '_' + n]; _pfH = b('Hand'); _pfK = b('Finger2'); ik2(b('UpperArm'), b('Forearm'), palmPt, tg, pole, w); }
  /* السرير: الركبة والكعب وطرف القدم ما ينزلون تحت الفراش (وقت البوسة هي ترفع صدرها فكانت ساقها تغوص بالفراش) */
  bedLegs(w) {
    for (const sd of ['L', 'R']) for (let i = 0; i < 3; i++) {
      const J = this.bones['Bip01_' + sd + BLJ[i]], E = this.bones['Bip01_' + sd + BLJ[i + 1]]; if (!J || !E || !J.parent) continue;
      const lo = BED_TOP + BLR[i]; J.getWorldPosition(_st); E.getWorldPosition(_sa).sub(_st); if (_sa.y + _st.y >= lo) continue; const l = _sa.length(); if (l < 0.02) continue;
      const sn = Math.max(-0.99, Math.min(0.96, (lo - _st.y) / l)), hz = Math.hypot(_sa.x, _sa.z) || 1e-4, hl = Math.sqrt(1 - sn * sn) / hz; _sb.set(_sa.x * hl, sn, _sa.z * hl); _sa.divideScalar(l);
      _kq.setFromUnitVectors(_sa, _sb); _kq2.identity().slerp(_kq, w); J.getWorldQuaternion(_kw0).premultiply(_kq2); J.parent.getWorldQuaternion(_kpq); J.quaternion.copy(_kpq.invert().multiply(_kw0)); J.updateMatrixWorld(true);
    }
  }
  /* السايق: الكفين ماسكين الدركسون عند ١٠ ودقيقتين، والأصابع ملفوفة عليه. لو مسك يد شريكه أو أشّر، يده هذي تترك الدركسون بنعومة */
  steer(dt, av, ctx, kw, lw) {
    const L = av.L, st = av.sit, on = !!(L && L.venue && L.venue.k === 'car' && st && st[0] === '_car' && !(L.sitTr && L.me === av)), drv = !!(st && st[1] === 0); this.whW = this.whW || 0;
    this.whW += ((on ? 1 : 0) - this.whW) * ease(on ? 3 : 9, dt); if (this.whW < 0.02 || !this.volume() || !this.pn) return; const g = av.gest, rel = g ? clamp01(g.t / 0.3) * clamp01((g.d - g.t) / 0.4) : 0;
    for (const sd of ['L', 'R']) {
      const H = this.bones['Bip01_' + sd + '_Hand'], K = this.bones['Bip01_' + sd + '_Finger2'], N = this.pn[sd]; if (!H || !K || !N) continue; const sg = sd === 'L' ? -1 : 1;
      let w = this.whW * (1 - kw) * (1 - lw) * (1 - Math.max(ctx && ctx.holdSide === sd ? av.holdW || 0 : 0, av.touch && av.touch.s === sd ? av.touch.w : 0, sd === 'R' || (g && (g.k === 'heart' || g.k === 'laugh')) ? rel : 0)); w = clamp01(w); w = w * w * (3 - 2 * w); if (w < 0.01) continue;
      /* الراكب: كفّه مرتاح على فخذه (مو بالهوا فوقه) */
      if (!drv) {
        const th = this.bones['Bip01_' + sd + '_Thigh'], ca = this.bones['Bip01_' + sd + '_Calf']; if (!th || !ca) continue; th.getWorldPosition(_st).lerp(ca.getWorldPosition(_sa), 0.7); _st.y += this.V.thick('Bip01_' + sd + '_Thigh') * 0.92 + 0.016; _st.x -= sg * 0.01;
        const A = this.bones['Bip01_' + sd + '_UpperArm'], F = this.bones['Bip01_' + sd + '_Forearm']; _bk.set(sg * 0.55, -0.6, 1).normalize(); for (let it = 0; it < 2; it++) { _pfH = H; _pfK = K; ik2(A, F, palmPt, _st, _bk, w); this.lapPalm(sd, w, av.yaw); } _pfH = H; _pfK = K; ik2(A, F, palmPt, _st, _bk, w); continue;
      }
      /* نصف القطر والمماس بمستوى الدركسون (نفس أرقام الموديل) */
      const a = 0.05, c = Math.cos(a) * sg, q = Math.sin(a); _sr.copy(_sX).multiplyScalar(c).addScaledVector(_sU, q);
      _sf.copy(_sA).multiplyScalar(-1).addScaledVector(_sU, 0.42).addScaledVector(_sr, -0.28).normalize(); _sp.copy(_sr).multiplyScalar(-1); _sp.addScaledVector(_sf, -_sp.dot(_sf)).normalize();
      _st.copy(_sC).addScaledVector(_sr, WHEEL.r * CAR_K + 0.03).addScaledVector(_sf, -0.018); _bk.set(sg * 0.5, -1, 0.2).normalize();
      const A = this.bones['Bip01_' + sd + '_UpperArm'], F = this.bones['Bip01_' + sd + '_Forearm'];
      for (let it = 0; it < 2; it++) {
        _pfH = H; _pfK = K; ik2(A, F, palmPt, _st, _bk, w);
        /* نلف الكف: أصابعه لقدّام وباطنه لنص الدركسون */
        K.getWorldPosition(_sa).sub(H.getWorldPosition(_sb)).normalize(); H.getWorldQuaternion(_sq); _sb.copy(N).applyQuaternion(_sq); _sb.addScaledVector(_sa, -_sb.dot(_sa)).normalize();
        _sm.makeBasis(_sa, _sb, _sc.crossVectors(_sa, _sb)); _sn.makeBasis(_sf, _sp, _sc.crossVectors(_sf, _sp)); _sq2.setFromRotationMatrix(_sn.multiply(_sm.transpose())); if (w < 0.999) _sq2.slerp(_l0, 1 - w);
        H.parent.getWorldQuaternion(_sq3); _sq.premultiply(_sq2); H.quaternion.copy(_sq3.invert().multiply(_sq)); H.updateMatrixWorld(true);
      }
      if (!this.fqE) { this.fqE = 1; for (let i = 0; i < this.fgB.length; i++) this.fqS[i].copy(this.fgB[i].quaternion); }
      const pre = 'Bip01_' + sd + '_Finger', ax = _sc.crossVectors(_sf, _sp);
      for (let i = 0; i < this.fgB.length; i++) { const B = this.fgB[i]; if (B.name.indexOf(pre) === 0 && B.name.charAt(pre.length) !== '0') B.quaternion.slerp(this.fq0[i], w); } H.updateMatrixWorld(true);
      for (let f = 1; f <= 4; f++) for (let j = 0; j < 3; j++) { const B = this.bones[pre + f + (j ? j : '')]; if (!B) continue; _sq.setFromAxisAngle(ax, STC[j] * w); B.getWorldQuaternion(_sq2).premultiply(_sq); B.parent.getWorldQuaternion(_sq3); B.quaternion.copy(_sq3.invert().multiply(_sq2)); B.updateMatrixWorld(true); }
    }
  }
  /* الجلسة على الأرض: باطن الكف لتحت على الركبة. نص اللفة من الساعد ونصها من الرسغ (الرسغ لحاله يلتوي) */
  lapPalm(sd, w, yaw) {
    if (!this.volume() || !this.pn || !this.pn[sd]) return false;
    const F = this.bones['Bip01_' + sd + '_Forearm'], H = this.bones['Bip01_' + sd + '_Hand'], N = this.pn[sd], want = _lB.set(Math.sin(yaw) * -0.25, -1, Math.cos(yaw) * -0.25).normalize();
    H.getWorldPosition(_lA); F.getWorldPosition(_lC); const ax = _lA.sub(_lC).normalize(), cur = _lC.copy(N).applyQuaternion(H.getWorldQuaternion(_cq));
    const a = _lD.copy(cur).addScaledVector(ax, -cur.dot(ax)).normalize(), bx = want.x - ax.x * want.dot(ax), by = want.y - ax.y * want.dot(ax), bz = want.z - ax.z * want.dot(ax), c = a.x * bx + a.y * by + a.z * bz, sx = a.y * bz - a.z * by, sy = a.z * bx - a.x * bz, sz = a.x * by - a.y * bx;
    turnW(F, _lQ.setFromAxisAngle(ax, Math.atan2(sx * ax.x + sy * ax.y + sz * ax.z, c) * 0.5 * w));
    cur.copy(N).applyQuaternion(H.getWorldQuaternion(_cq)); _lQ.setFromUnitVectors(cur, want); if (w < 1) _lQ.slerp(_l0, 1 - w); turnW(H, _lQ); return true;
  }
  /* حجم الجسم للمس: نبنيه مرة وحدة بعد ما تبدأ الحركة (من جلده ولبسه بدون الشعر)، ومعه اتجاه باطن الكف وأصابعه */
  volume() {
    if (this.V === undefined && this.mix && this.t > 0.8) {
      try { this.V = new Vol(this); if (!this.V.ok) this.V = null; } catch (e) { this.V = null; }
      if (this.V) {
        /* باطن الكف: عمودي على الأصابع والعرض (السبابة للخنصر)، وجهته من ترتيب الأصابع نفسه (يمين/يسار)، فتصح بأي وضعية حتى لو بدأ جالس */
        this.pn = {}; this.bones.Bip01_Spine.getWorldPosition(_cd);
        for (const sd of ['L', 'R']) {
          const H = this.bones['Bip01_' + sd + '_Hand'], f2 = this.bones['Bip01_' + sd + '_Finger2'], f1 = this.bones['Bip01_' + sd + '_Finger1'], f4 = this.bones['Bip01_' + sd + '_Finger4']; if (!H || !f2 || !f1 || !f4) continue;
          H.getWorldPosition(_cp); f2.getWorldPosition(_cx).sub(_cp); f1.getWorldPosition(_cy); f4.getWorldPosition(_cz); _cy.sub(_cz);
          _cn.crossVectors(_cx, _cy).normalize(); if (sd === 'R') _cn.negate();
          this.pn[sd] = _cn.clone().applyQuaternion(H.getWorldQuaternion(_cq).invert());
        }
        this.armL = {}; for (const sd of ['L', 'R']) { const b = (n) => this.bones['Bip01_' + sd + '_' + n]; if (!b('UpperArm') || !b('Forearm') || !b('Hand') || !b('Finger2')) continue;
          const a = b('UpperArm').getWorldPosition(new THREE.Vector3()), e = b('Forearm').getWorldPosition(new THREE.Vector3()), pp = b('Hand').getWorldPosition(new THREE.Vector3()).lerp(b('Finger2').getWorldPosition(new THREE.Vector3()), 0.6); this.armL[sd] = a.distanceTo(e) + e.distanceTo(pp); (this.armAB || (this.armAB = {}))[sd] = { a: a.distanceTo(e), b: e.distanceTo(pp) }; }
        this.fgB = Object.keys(this.fqB).map((k) => this.bones[k]); this.fq0 = Object.values(this.fqB); this.fqS = this.fq0.map((q) => q.clone());
      }
    }
    return this.V || null;
  }
  mateV(av) {
    const V = this.volume(), L = av.L; if (!V || !L || globalThis.__nwNoCt) return null; const mate = L.me === av ? L.other : L.me, MR = mate && mate.real, MV = MR && MR.volume ? MR.volume() : null; if (!MV) return null;
    V.frame(); MV.frame(); return { mate, MR, MV };
  }
  /* الجسمين يتلامسون: نقيس كم سطح جسمي (الجهة اللي تقابله) داخل جسمه، ونبعد نص المسافة (هو يبعد النص الثاني)؛ وإذا فيه فراغ نقرّب شوي لين يلمسون */
  torsoPush(dt, C, w, bed) {
    const cpo = this.cpo || (this.cpo = new THREE.Vector3());
    if (!C || w < 0.01) { cpo.multiplyScalar(1 - ease(4, dt)); return; }
    const V = this.V; C.MR.bones.Bip01_Spine2.getWorldPosition(_ca); let best = -1;
    for (let i = 0; i < TOR.length; i++) {
      const [si, t] = TOR[i], s = V.S[si]; if (!s) continue;
      _cp.copy(s.u).multiplyScalar(t * s.L).applyQuaternion(s.q).add(s.o); _cd.subVectors(_ca, _cp); if (!bed) _cd.y = 0; if (_cd.lengthSq() < 1e-6) continue; _cd.normalize();
      V.surf(si, t, _cd, 0, _cs); const d = C.MV.depth(_cs, 0, _cn, 'tnc'); if (d > best) { best = d; _cx.copy(_cn); }
    }
    if (best > (bed ? -0.04 : -0.25)) { if (!bed) { _cx.y = 0; _cx.normalize(); } cpo.addScaledVector(_cx, (best - 0.004) * 0.5 * ease(10, dt) * w); const al = cpo.dot(_cx), pl = bed ? 0.03 : 0.2; if (al < -pl) cpo.addScaledVector(_cx, -pl - al); }
    else cpo.multiplyScalar(1 - ease(3, dt));
    if (!bed) cpo.y = 0; else cpo.y = Math.max(-0.01, Math.min(0.06, cpo.y));
    if (cpo.lengthSq() > 0.04) cpo.setLength(0.2);
  }
  /* وين ينحط الكف بالضمة والبوسة: نقطة على سطح ظهره أو رقبته (الأقصر فوق، الأطول تحت عند الخصر) */
  handSpot(av, C, sd, mode, out) {
    const MB = C.MR.bones, mate = C.mate; if (!MB.Bip01_Head || !this.bones.Bip01_Head) return null;
    const my = this.bones.Bip01_Head.getWorldPosition(_ce).y, oy = MB.Bip01_Head.getWorldPosition(_cd).y, low = my < oy - 0.01 || (Math.abs(my - oy) <= 0.01 && av.realK < mate.realK);
    _cf.set(Math.sin(mate.yaw), 0, Math.cos(mate.yaw)); _cl.set(Math.cos(av.yaw), 0, -Math.sin(av.yaw)); const sg = sd === 'L' ? 1 : -1;
    let seg, t, lat, bk = -1;
    /* اختيار اليدين من «شكلي» (الأصلي على الظهر). حول الرقبة: كف ورا الرقبة وكف تحتها على أعلى الظهر (الثنتين على الرقبة كانوا فوق بعض). على الخصر: على جنبين الخصر. على الوجه: الكف على خده من جنب */
    const at = mode === 'hug' ? this.hugAt : this.kisAt;
    if (at === 'shoulder') { seg = 'Bip01_Spine2'; t = sd === 'L' ? 0.95 : 0.4; lat = sd === 'L' ? 0.4 : 0.7; } /* راسه مايل قدّام بالبوسة، فالكفوف على أعلى الظهر والأكتاف */
    else if (at === 'neck') { seg = sd === 'L' ? 'Bip01_Neck' : 'Bip01_Spine2'; t = sd === 'L' ? 0.4 : 0.45; lat = 0.6; }
    else if (at === 'waist') { seg = 'Bip01_Spine'; t = 0.9; lat = 2.2; }
    else if (at === 'face') { seg = 'Bip01_Head'; t = 0.24; lat = 1; bk = 0.45; }
    else if (mode === 'hug') { if (low) { seg = sd === 'L' ? 'Bip01_Spine2' : 'Bip01_Spine1'; t = sd === 'L' ? 0.35 : 0.75; lat = 0.6; } else { seg = sd === 'L' ? 'Bip01_Spine1' : 'Bip01_Spine'; t = 0.5; lat = 0.62; } }
    else if (low) { seg = sd === 'L' ? 'Bip01_Spine2' : 'Bip01_Spine1'; t = sd === 'L' ? 0.5 : 0.7; lat = 0.62; }
    else { seg = sd === 'L' ? 'Bip01_Spine1' : 'Bip01_Spine'; t = 0.45; lat = 0.85; }
    /* ضمّة حيّة: بعد ثانيتين يد وحدة تمسح على ظهره بهدوء (٥ سم رايح جاي كل ٤ ثواني)، والثانية ماسكة قوي */
    if (mode === 'hug' && sd === (low ? 'R' : 'L') && at !== 'waist') { const h = this.hgT = (av.hugW || 0) > 0.95 ? (this.hgT || 0) + (this.dtN || 0) : 0; t += Math.sin(Math.max(0, h - 2) * 1.55) * 0.3 * clamp01((h - 2) / 1.5); }
    /* الذراع تلف حول جسمه (كانت تعدّي من داخله وتطلع الكف من ظهره): wrap يختار مكان الكف وزاوية الكوع اللي ما تدخل فيها */
    const W = this.wrap(av, C, sd, mode, seg, t, lat, bk, sg); if (!W) return null;
    _cd.copy(_cf).multiplyScalar(bk).addScaledVector(_cl, W.lt * sg).normalize(); if (!C.MV.surf(SEG_I[W.seg], W.tt < 0 ? t : W.tt, _cd, 0.013, out)) return null;
    /* النقطة على سطح قطعة وحدة ممكن تكون داخل قطعة ثانية (أسفل الظهر داخل الورك): نطلعها برا جسمه كله */
    let dp = C.MV.depth(out, 0, _hsN, 'tnchca'); if (dp > -0.013) out.addScaledVector(_hsN, dp + 0.013);
    /* لو تغيّر الاختيار تتحرك اليد لمكانها الجديد بنعومة (بإحداثيات جسمه) */
    const c = Math.cos(mate.yaw), z = Math.sin(mate.yaw), dx = out.x - mate.pos.x, dz = out.z - mate.pos.z, lx = dx * c - dz * z, lz = dx * z + dz * c, k = W.on ? ease(7, this.dtN || 0.016) : 1; W.on = true;
    W.px += (lx - W.px) * k; W.py += (out.y - W.py) * k; W.pz += (lz - W.pz) * k; out.set(mate.pos.x + W.px * c + W.pz * z, W.py, mate.pos.z - W.px * z + W.pz * c);
    dp = C.MV.depth(out, 0, _hsN, 'tnchca'); if (dp > -0.012) out.addScaledVector(_hsN, dp + 0.012);
    return out;
  }
  /* نجرّب أماكن للكف (من نص الظهر لجنبه) وزوايا للكوع، ونختار الأقل دخول بجسمه وبجسمي. الحساب موزّع: مكان واحد كل فريم (والبداية ٣)، والزاوية تتغيّر بنعومة */
  wrap(av, C, sd, mode, seg, t, lat, bk, sg) {
    const A = this.bones['Bip01_' + sd + '_UpperArm'], E = this.bones['Bip01_' + sd + '_Forearm'], ab = this.armAB && this.armAB[sd]; if (!A || !E || !ab) return null;
    const S = this.wr || (this.wr = {}), id = mode + sd, W = S[id] || (S[id] = { key: '', at: -9, k: 0, c: Infinity, cj: -1, ca: 0, cm: 0, ct: 0, j: -1, seg: '', tt: -1, lt: 0, a: 0, ta: 0, on: false, px: 0, py: 0, pz: 0, n: 0, bc: Infinity }), key = seg + lat.toFixed(2) + bk + C.mate.realK;
    if (W.key !== key || this.t - W.at > 0.4) { W.key = key; W.k = 0; W.c = Infinity; W.cj = -1; W.n = 0; W.j = -1; W.seg = seg; W.tt = -1; W.lt = lat; W.a = W.ta = 0; W.on = false; W.bc = Infinity; } W.at = this.t;
    /* الأماكن: نفس القطعة بكل الاتجاهات، القطعة اللي فوقها، ومن فوق الكتف (ذراع فوق وذراع تحت مثل الضمّة الحقيقية) */
    const free = bk < 0 && lat < 2, nl = WLT.length, ovr = free && (seg === 'Bip01_Spine2' || seg === 'Bip01_Neck'), N = free ? nl * 2 + (ovr ? WOV.length : 0) : 1; A.getWorldPosition(_wS);
    const ru = this.V.thick('Bip01_' + sd + '_UpperArm') * 0.8, rf = this.V.thick('Bip01_' + sd + '_Forearm') * 0.85;
    /* جولة كاملة كل ٠٫٣ ثانية مهما كان عدد الإطارات (مكان أو مكانين بالإطار على ٦٠) */
    const b0 = W.n; for (let q = Math.min(b0 ? 5 : 6, Math.max(1, Math.ceil(N * (this.dtN || 0.016) / 0.3))) + (b0 ? 0 : 2); q > 0; q--) {
      const j = W.k, ov = j >= nl * 2, up = !ov && j >= nl, sgm = ov ? 'Bip01_Spine2' : up ? SEG_UP[seg] || '' : seg, lt = free ? (ov ? WOV[j - nl * 2][1] : WLT[j % nl]) : lat, tt = ov ? WOV[j - nl * 2][0] : up ? Math.min(t, 0.6) : -1;
      if (sgm) {
        _cd.copy(_cf).multiplyScalar(bk).addScaledVector(_cl, lt * sg).normalize();
        if (C.MV.surf(SEG_I[sgm], tt < 0 ? t : tt, _cd, 0.013, _wP)) {
          const d0 = C.MV.depth(_wP, 0, _hsN, 'tnchca'); if (d0 > -0.013) _wP.addScaledVector(_hsN, d0 + 0.013);
          _wU.subVectors(_wP, _wS); const far = _wU.length(), d = Math.min(Math.max(far, 0.06), ab.a + ab.b - 0.006); _wU.normalize();
          const x = (ab.a * ab.a - ab.b * ab.b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, ab.a * ab.a - x * x));
          this.armRef(sg); _wP.copy(_wS).addScaledVector(_wU, d);
          for (let i = 0; i < WTH.length; i++) {
            const th = WTH[i], ch = Math.cos(th) * h, sh = Math.sin(th) * h; _wE.copy(_wS).addScaledVector(_wU, x).addScaledVector(_w1, ch).addScaledVector(_w2, sh);
            /* الكوع لبرا طبيعي، ولداخل الجسم مو طبيعي. وفوق الكتف مسموح بس للذراع اللي تعدّي من فوق */
            let c = (ov ? -0.035 : 0) + Math.max(0, far - d) * 4 + Math.max(0, 0.24 - d) * 0.5 + Math.atan(lt) * (free ? 0.012 : 0) + (up ? 0.008 : 0) + (sgm === 'Bip01_Spine2' && lt > 1.9 ? 0.09 : 0) + Math.abs(th - 0.3) * 0.003 + Math.max(0, _wE.y - _wS.y + 0.03) * (ov ? 0.12 : 0.8), mx = 0;
            for (let k = 0; k < 6; k++) {
              if (k < 2) _wQ.lerpVectors(_wS, _wE, k ? 0.85 : 0.6); else _wQ.lerpVectors(_wE, _wP, (k - 2) * 0.24);
              const dp = C.MV.depth(_wQ, k < 2 ? ru : rf * (1 - 0.18 * (k - 2)), _cn, 'tnchca'); if (dp > 0) { c += dp; if (dp > mx) mx = dp; }
              const ow = this.V.depth(_wQ, 0.02, _cn, 't'); if (k > 1 && ow > 0.01) c += (ow - 0.01) * 0.8;
              if (c > W.c) break;
            }
            c += mx * 2; if (W.j === j) c += Math.min(0.02, Math.abs(th - W.ta) * 0.012) - (W.n < 3 ? 0.008 : 0.045); /* بعد ما تستقر اليد تبقى مكانها، إلا لو صار فيه دخول واضح */
            if (c < W.c) { W.c = c; W.cj = j; W.cs = sgm; W.ct = tt; W.cl = lt; W.ca = th; W.cm = mx; }
          }
        }
      }
      if (++W.k >= N) { W.k = 0; W.n++; if (W.cj >= 0) { W.j = W.cj; W.seg = W.cs; W.tt = W.ct; W.lt = W.cl; W.ta = W.ca; W.bc = W.cm; if (W.n === 1) W.a = W.ta; } W.c = Infinity; W.cj = -1; }
      if (N === 1 || (!b0 && W.n)) break;
    }
    W.a += (W.ta - W.a) * ease(6, this.dtN || 0.016); return W;
  }
  /* زاوية الكوع: صفر = لتحت، والموجب = لبرا جهة اليد نفسها (مرجع ثابت: كان الظهر، ويضيع لما الذراع تمتد لقدّام) */
  armRef(sg) { _w1.set(0, -1, 0).addScaledVector(_wU, _wU.y); if (_w1.lengthSq() < 1e-4) _w1.copy(_cl).multiplyScalar(sg); _w1.normalize(); _w2.crossVectors(_wU, _w1); if (_w2.dot(_cl) * sg < 0) _w2.negate(); }
  /* الكوع بالزاوية اللي اختارها wrap (نلف الذراع كلها حول خط الكتف والكف، فالكف يبقى مكانه) */
  elbow(sd, W, w) {
    const A = this.bones['Bip01_' + sd + '_UpperArm'], E = this.bones['Bip01_' + sd + '_Forearm']; A.getWorldPosition(_wS); E.getWorldPosition(_wE); palmPt(_wP); _wU.subVectors(_wP, _wS); if (_wU.lengthSq() < 0.0025) return; _wU.normalize();
    this.armRef(sd === 'L' ? 1 : -1); _wQ.subVectors(_wE, _wS);
    const now = Math.atan2(_wQ.dot(_w2), _wQ.dot(_w1)); let a = W.a - now; a = Math.atan2(Math.sin(a), Math.cos(a)) * w; if (Math.abs(a) < 1e-4) return;
    /* نلف حول خط الذراع: الاتجاه حسب ترتيب المحورين */
    _wE.crossVectors(_w1, _w2); if (_wE.dot(_wU) < 0) a = -a;
    _cq.setFromAxisAngle(_wU, a); A.getWorldQuaternion(_cq2).premultiply(_cq); A.parent.getWorldQuaternion(_cq3); A.quaternion.copy(_cq3.invert().multiply(_cq2)); A.updateMatrixWorld(true);
  }
  /* الكوع: ندوّر الذراع حول خط الكتف-الكف (الكف ما يتحرك) ونختار الزاوية اللي ما تدخل فيها الذراع بجسمه ولا بجسمي */
  swivel(sd, C, w, dt) {
    const A = this.bones['Bip01_' + sd + '_UpperArm'], E = this.bones['Bip01_' + sd + '_Forearm'], H = this.bones['Bip01_' + sd + '_Hand']; if (!A || !E || !H) return;
    const sw = this.swA || (this.swA = { L: 0, R: 0 });
    A.getWorldPosition(_cs); E.getWorldPosition(_ce); H.getWorldPosition(_cp); _ca.subVectors(_cp, _cs); const la = _ca.length(); if (la < 0.05) return; _ca.divideScalar(la);
    const ru = this.V.thick('Bip01_' + sd + '_UpperArm') * 0.8, rf = this.V.thick('Bip01_' + sd + '_Forearm') * 0.8;
    let bA = 0, bC = Infinity;
    for (let j = 0; j < SWV.length; j++) {
      const a = SWV[j]; _cq.setFromAxisAngle(_ca, a); _cx.subVectors(_ce, _cs).applyQuaternion(_cq).add(_cs);
      let c = Math.abs(a) * 0.004 + Math.abs(a - sw[sd]) * 0.004 + Math.max(0, _cx.y - _cs.y + 0.04) * 1.2;
      for (let k = 0; k < ARMP.length; k++) {
        if (k < 2) _cy.lerpVectors(_cs, _cx, ARMP[k]); else _cy.lerpVectors(_cx, _cp, ARMP[k]);
        const r = k < 2 ? ru : rf, d = C.MV.depth(_cy, r, _cn, 'tnchcal'); if (d > 0) c += d;
        if (k > 0) { const o = this.V.depth(_cy, r * 0.5, _cn, 't'); if (o > 0.015) c += (o - 0.015) * 0.6; }
      }
      if (c < bC) { bC = c; bA = a; }
    }
    sw[sd] += (bA - sw[sd]) * ease(9, dt);
    const ang = sw[sd] * w; if (Math.abs(ang) < 1e-4) return;
    _cq.setFromAxisAngle(_ca, ang); A.getWorldQuaternion(_cq2).premultiply(_cq); A.parent.getWorldQuaternion(_cq3); A.quaternion.copy(_cq3.invert().multiply(_cq2)); A.updateMatrixWorld(true);
  }
  /* الرسغ يلف حول باطن الكف: نجرب زوايا صغيرة ونختار اللي تخلي أطراف الأصابع على جسمه (مو بالهوا ولا داخله) */
  twist(sd, C, w, dt) {
    const H = this.bones['Bip01_' + sd + '_Hand'], pn = this.pn && this.pn[sd]; if (!H || !pn || w < 0.02) return;
    const pre = 'Bip01_' + sd + '_Finger'; let n = 0;
    for (let f = 1; f <= 4 && n < 4; f++) { const B1 = this.bones[pre + f + '1'], B2 = this.bones[pre + f + '2']; if (!B1 || !B2) continue; B2.getWorldPosition(_twT[n]); B1.getWorldPosition(_twY); _twY.subVectors(_twT[n], _twY); _twT[n].addScaledVector(_twY, 0.85); n++; }
    if (!n) return; H.getWorldPosition(_cp); H.getWorldQuaternion(_cq); _cx.copy(pn).applyQuaternion(_cq).normalize();
    const tw = this.twA || (this.twA = { L: 0, R: 0 }); let bA = 0, bC = Infinity;
    for (let j = 0; j < TWV.length; j++) {
      const a = TWV[j]; _twQ.setFromAxisAngle(_cx, a); let c = Math.abs(a) * 0.02 + Math.abs(a - tw[sd]) * 0.01;
      for (let k = 0; k < n; k++) { _twY.subVectors(_twT[k], _cp).applyQuaternion(_twQ).add(_cp); const d = C.MV.depth(_twY, 0, _cn, 'tnchca'); c += Math.max(0, -d - 0.008) + Math.max(0, d - 0.004) * 2; }
      if (c < bC) { bC = c; bA = a; }
    }
    tw[sd] += (bA - tw[sd]) * ease(9, dt); const ang = tw[sd] * w; if (Math.abs(ang) < 1e-4) return;
    _twQ.setFromAxisAngle(_cx, ang); _cq.premultiply(_twQ); H.parent.getWorldQuaternion(_cq2); H.quaternion.copy(_cq2.invert().multiply(_cq)); H.updateMatrixWorld(true);
  }
  /* باطن الكف يطالع سطح جسمه (مو أطراف الأصابع داخلة)، والأصابع تنفرد شوي عليه */
  palm(sd, C, w, nf) {
    const H = this.bones['Bip01_' + sd + '_Hand'], pn = this.pn && this.pn[sd]; if (!H || !pn) return;
    H.getWorldPosition(_cp); const d = C.MV.depth(_cp, 0, _cn, 'tnchca'); if (d < -0.07) return;
    const k = w * clamp01((d + 0.07) / 0.05); if (k < 0.01) return;
    H.getWorldQuaternion(_cq); _cx.copy(pn).applyQuaternion(_cq); _cy.copy(_cn).negate();
    _cq2.setFromUnitVectors(_cx, _cy); const ang = 2 * Math.acos(Math.min(1, Math.abs(_cq2.w))); const lim = ang > 1.2 ? 1.2 / ang : 1;
    _cq3.identity().slerp(_cq2, lim * k * 0.9); _cq.premultiply(_cq3); H.parent.getWorldQuaternion(_cq2); H.quaternion.copy(_cq2.invert().multiply(_cq)); H.updateMatrixWorld(true);
    /* الأصابع: نخليها أقرب لوضعها المفرود، بعدين نرجعها الفريم الجاي */
    const pre = 'Bip01_' + sd + '_Finger';
    /* nf: يد ماسكة ذراع، نخلي الأصابع على ثنيتها الطبيعية (المفرودة تطلع بالهوا بعد الذراع) */
    if (nf) return;
    if (!this.fqE) { this.fqE = 1; for (let i = 0; i < this.fgB.length; i++) this.fqS[i].copy(this.fgB[i].quaternion); }
    for (let i = 0; i < this.fgB.length; i++) { const B = this.fgB[i]; if (B.name.indexOf(pre) === 0) B.quaternion.slerp(this.fq0[i], k * 0.55); }
    H.updateMatrixWorld(true);
  }
  /* الأصابع تلتف على ظهره: كل إصبع (غير الإبهام) ينثني لجهة باطن الكف لين يلمس طرفه جلده.
     كانت مفرودة والظهر مدوّر، فأطرافها تطلع بالهوا ٥ سم ورا ظهره. نرجعها الفريم الجاي مثل palm */
  /* الكف وعقد الأصابع برا القماش: أعمق نقطة منهم تحدد كم نبعّد الكف */
  lift(sd, C, tg, w) {
    const f = this.lf || (this.lf = { L: 0, R: 0 }), pre = 'Bip01_' + sd + '_'; let m = 0;
    for (let i = 0; i < LFP.length; i++) { const b = this.bones[pre + LFP[i]]; if (!b) continue; b.getWorldPosition(_wQ); const d = C.MV.depth(_wQ, 0.008, _cn, 'tnchca'); if (d > m) m = d; }
    f[sd] += (Math.min(m, 0.022) - f[sd]) * ease(9, this.dtN || 0.016);
    if (f[sd] > 1e-4 && C.MV.depth(tg, 0, _cn, 'tnchca') > -0.12) tg.addScaledVector(_cn, f[sd] * w);
  }
  /* الأصابع اللي أطرافها داخل القماش تنفتح شوي شوي لين تطلع لسطحه */
  open(sd, C, w) {
    if (!this.fgB) return; if (!this.fqE) { this.fqE = 1; for (let i = 0; i < this.fgB.length; i++) this.fqS[i].copy(this.fgB[i].quaternion); }
    const G = this.fgG || (this.fgG = {}); if (!G[sd]) { G[sd] = []; for (let f = 0; f <= 4; f++) { const n = 'Bip01_' + sd + '_Finger' + f, ix = ['', '1', '2'].map((k) => this.fgB.indexOf(this.bones[n + k])).filter((i) => i >= 0); if (ix.length === 3) G[sd].push({ ix, k: 0 }); } }
    for (const g of G[sd]) {
      const T = this.fgB[g.ix[2]], M = this.fgB[g.ix[1]]; let k = 0;
      for (let it = 0; it <= 4; it++) {
        k = it * 0.25; for (const i of g.ix) this.fgB[i].quaternion.slerpQuaternions(this.fqS[i], this.fq0[i], k); this.fgB[g.ix[0]].updateMatrixWorld(true);
        T.getWorldPosition(_ft); M.getWorldPosition(_fc); _fc.subVectors(_ft, _fc).multiplyScalar(0.8).add(_ft);
        if (C.MV.depth(_fc, 0.006, _fn, 'tnchca') < 0.002 && C.MV.depth(_ft, 0.006, _fn, 'tnchca') < 0.002) break;
      }
      g.k += (k * w - g.k) * ease(10, this.dtN || 0.016); for (const i of g.ix) this.fgB[i].quaternion.slerpQuaternions(this.fqS[i], this.fq0[i], g.k); this.fgB[g.ix[0]].updateMatrixWorld(true);
    }
  }
  curl(sd, C, w, far = 0.09) {
    const H = this.bones['Bip01_' + sd + '_Hand'], pn = this.pn && this.pn[sd]; if (!H || !pn || w < 0.02 || !this.fgB) return;
    if (!this.fqE) { this.fqE = 1; for (let i = 0; i < this.fgB.length; i++) this.fqS[i].copy(this.fgB[i].quaternion); }
    H.getWorldQuaternion(_fq); _fp.copy(pn).applyQuaternion(_fq);
    const pre = 'Bip01_' + sd + '_Finger';
    for (let f = 1; f <= 4; f++) {
      const B0 = this.bones[pre + f], B1 = this.bones[pre + f + '1'], B2 = this.bones[pre + f + '2']; if (!B0 || !B1 || !B2) continue;
      /* من المفصل الأول للطرف، وكل مفصل له حد (مثل اليد الحقيقية: الأطراف تنثني أقل) عشان ما تصير مثل المخلب */
      const ch = [B0, B1, B2], ac = _fac; ac[0] = ac[1] = ac[2] = 0;
      for (let it = 0; it < 2; it++) for (let j = 0; j < 3; j++) {
        B2.getWorldPosition(_ft); B1.getWorldPosition(_fc); _ft.sub(_fc).multiplyScalar(0.85).add(B2.getWorldPosition(_fj));
        const d = C.MV.depth(_ft, 0, _fn, 'tnchca'); if (d > -0.004 || d < -far) break;
        const J = ch[j]; J.getWorldPosition(_fj); (j === 2 ? _fc.copy(_ft) : ch[j + 1].getWorldPosition(_fc)).sub(_fj);
        _fa.crossVectors(_fc, _fp); const al = _fa.length(); if (al < 1e-6) continue; _fa.divideScalar(al);
        _fv.subVectors(_ft, _fj); _fw.copy(_ft).addScaledVector(_fn, d + 0.004).sub(_fj);
        _fv.addScaledVector(_fa, -_fv.dot(_fa)); _fw.addScaledVector(_fa, -_fw.dot(_fa));
        let an = Math.atan2(_fa.dot(_fc.crossVectors(_fv, _fw)), _fv.dot(_fw)); if (!(an > 0)) continue; an = Math.min(an * w, FLIM[j] - ac[j]); if (an < 1e-3) continue; ac[j] += an;
        _fq2.setFromAxisAngle(_fa, an); J.getWorldQuaternion(_fq).premultiply(_fq2); J.parent.getWorldQuaternion(_fq2); J.quaternion.copy(_fq2.invert().multiply(_fq)); J.updateMatrixWorld(true);
      }
    }
  }
  /* داخل الفم: تجويف غامق ورا الأسنان (كان فاضي، فالسما والأرض تبان من خلال الفم المفتوح) */
  mouthIn() {
    if (this.mouthL === undefined) this.mouthL = this.findMouth(); const hb = this.bones.Bip01_Head; if (!this.mouthL || !this.mouthF || !hb) return;
    const k = 1 / Math.max(1e-4, hb.getWorldScale(new THREE.Vector3()).x), m = new THREE.Mesh(MIN_G || (MIN_G = new THREE.SphereGeometry(1, 20, 14)), MIN_M || (MIN_M = new THREE.MeshBasicMaterial({ color: 0x1c0806, side: THREE.BackSide })));
    m.name = 'mouth_in'; m.frustumCulled = false; m.scale.set(0.033 * k, 0.033 * k, 0.03 * k); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), this.mouthF); m.position.copy(this.mouthL).addScaledVector(this.mouthF, -0.038 * k); hb.add(m);
  }
  /* نقطة الفم بعظمة الراس: وسط أكثر نقاط تتحرك مع «تبويز الشفايف» (هي الشفايف نفسها)، محسوبة مرة وحدة */
  findMouth() {
    let hm = null; this.obj.traverse((o) => { if (o.isSkinnedMesh && /_head$/.test(o.name)) hm = o; });
    const hb = this.bones.Bip01_Head; if (!hm || !hb) return null;
    const g = hm.geometry, D = hm.morphTargetDictionary || {}, mi = D.AK_38_MouthPucker !== undefined ? D.AK_38_MouthPucker : D.AA_VI_13_O, MA = g.morphAttributes.position;
    if (mi === undefined || !MA || !MA[mi]) return null;
    const A = MA[mi], P = g.attributes.position, n = Math.min(A.count, P.count), rel = g.morphTargetsRelative; let mx = 0;
    const dOf = (i) => (rel ? Math.hypot(A.getX(i), A.getY(i), A.getZ(i)) : Math.hypot(A.getX(i) - P.getX(i), A.getY(i) - P.getY(i), A.getZ(i) - P.getZ(i)));
    for (let i = 0; i < n; i++) mx = Math.max(mx, dOf(i));
    if (!(mx > 0)) return null;
    const c = new THREE.Vector3(), dir = new THREE.Vector3(); let k = 0;
    for (let i = 0; i < n; i++) { const d = dOf(i); if (d < mx * 0.6) continue; c.x += P.getX(i); c.y += P.getY(i); c.z += P.getZ(i); if (rel) { dir.x += A.getX(i); dir.y += A.getY(i); dir.z += A.getZ(i); } k++; }
    c.multiplyScalar(1 / k); if (dir.lengthSq() > 0) c.addScaledVector(dir.normalize(), 0.003);
    /* من الجلد نفسه: مكان النقطة بالعالم من العظام اللي تحرك الشفايف فعلاً، ثم نسبة لعظمة الراس.
       (بعض الرؤوس فيها عظمة ناقصة تنربط بالراس، فكان فيه خانتين للراس وناخذ الغلط: فم سارة طلع ٦٣ سم فوق راسها وراسها دخل بالصدر بالبوسة) */
    const sk = hm.skeleton, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight; if (!sk || !SI || !SW) return null;
    let bi = -1, bw = 0; const wt = {};
    for (let i = 0; i < n; i++) { if (dOf(i) < mx * 0.6) continue; for (let j = 0; j < 4; j++) { const w = SW.getComponent(i, j); if (w > 0) { const x = SI.getComponent(i, j); wt[x] = (wt[x] || 0) + w; if (wt[x] > bw) { bw = wt[x]; bi = x; } } } }
    if (bi < 0 || !sk.bones[bi]) return null;
    hm.updateWorldMatrix(true, false); for (const b of sk.bones) b.updateWorldMatrix(true, false);
    const m4 = new THREE.Matrix4(), out = new THREE.Vector3(), t = new THREE.Vector3();
    for (const [x, w] of Object.entries(wt)) { const B = sk.bones[x]; if (!B) continue; m4.multiplyMatrices(B.matrixWorld, sk.boneInverses[x]).multiply(hm.bindMatrix); out.addScaledVector(t.copy(c).applyMatrix4(m4), w); }
    let tw = 0; for (const x in wt) if (sk.bones[x]) tw += wt[x]; if (!(tw > 0)) return null; out.multiplyScalar(1 / tw);
    /* اتجاه الفم (قدام) بعظمة الراس: اتجاه تبويز الشفايف */
    if (dir.lengthSq() > 0) { const B = sk.bones[bi]; m4.multiplyMatrices(B.matrixWorld, sk.boneInverses[bi]).multiply(hm.bindMatrix); this.mouthF = dir.clone().transformDirection(m4).transformDirection(new THREE.Matrix4().copy(hb.matrixWorld).invert()); }
    return out.applyMatrix4(m4.copy(hb.matrixWorld).invert());
  }
  /* السرير: كم ننزّل حوض الشخصية العادية عشان حوض الحقيقي يصير على ارتفاع y (الحقيقي = pelW0 + k × فرق العادية) */
  hipYFor(y, bs, cp) { bs = bs || 1; return (this.hip0.y + (y - this.pelW0.y) / Math.max(0.3, this.k) - (this.hip0.y - 0.55 * bs) * cp) / bs - 0.55; }
  /* بُعد الحوض عن نقطة دوران الجسم (لما يميل الجسم الحوض يتحرك بهالمقدار) */
  hipOff(bs) { return this.k * (this.hip0.y - 0.55 * (bs || 1)); }
  /* الكفوف بالسرير: هو يده اليسار حولها على ظهرها واليمين على خدها؛ هي يدها اللي فوق على صدره، والثانية قريب من وجهها */
  bedHands(av) {
    const L = av.L; if (!L) return false; const mate = L.me === av ? L.other : L.me; if (!mate || !mate.lie || !(mate.lieK > 0.3) || !mate.h) return false;
    const MB = mate.real ? mate.real.bones : null, mc = MB && MB.Bip01_Spine2 ? MB.Bip01_Spine2 : mate.h.chest, mh = MB && MB.Bip01_Head ? MB.Bip01_Head : mate.h.head;
    if (av.lie === 1) {
      _bf.set(Math.sin(mate.yaw), 0, Math.cos(mate.yaw));
      mc.getWorldPosition(_bhL); _bhL.addScaledVector(_bf, -0.11); _bhL.y += 0.04;
      mh.getWorldPosition(_bhR); _bhR.addScaledVector(_bf, 0.05); _bhR.y += 0.07;
      /* وقت البوسة يده تنزل على ذراعها اللي فوق صدره (كانت على ساعدها، فيبقى كفه على صدره هو وأصابعه لفوق).
         تحت منتصف العضد: لو أعلى، أصابعه تطلع فوق كتفها بالهوا */
      const kw = av.kissW || 0, ua = MB && MB.Bip01_L_UpperArm, fa = MB && MB.Bip01_L_Forearm;
      if (kw > 0.01) { if (ua && fa) { ua.getWorldPosition(_bt).lerp(fa.getWorldPosition(_bkA), 0.68); _bt.y += 0.01; } else { mc.getWorldPosition(_bt); _bt.y += 0.12; } _bhR.lerp(_bt, kw); }
    } else {
      mate.h.body.getWorldQuaternion(_bq); _bn.set(0, 0, 1).applyQuaternion(_bq); _bt.set(0, 1, 0).applyQuaternion(_bq); _bf.set(Math.cos(mate.yaw), 0, -Math.sin(mate.yaw));
      mc.getWorldPosition(_bhL); _bhL.addScaledVector(_bf, -0.13).addScaledVector(_bn, 0.12);
      mc.getWorldPosition(_bhR); _bhR.addScaledVector(_bf, 0.03).addScaledVector(_bn, 0.13).addScaledVector(_bt, 0.14);
      /* وقت البوسة هي ترتفع لوجهه: اليد اللي فوق صدره تنزل على صدره من الجهة الثانية (كانت تمتد لبعد جسمه بالهوا)،
         واليد الثانية تروح لكتفه من جهتها (كانت قدّام فمه بين الوجهين). مفصل الكتف مو الترقوة: بداية الترقوة جنب الرقبة فالكف يوقف قدّام ذقنه */
      const kw = av.kissW || 0;
      if (kw > 0.01) {
        mc.getWorldPosition(_bkA).addScaledVector(_bf, -0.07).addScaledVector(_bn, 0.12).addScaledVector(_bt, 0.04); _bhL.lerp(_bkA, kw);
        const sh = MB && (MB.Bip01_L_UpperArm || MB.Bip01_L_Clavicle); if (sh) { sh.getWorldPosition(_bkA).addScaledVector(_bf, 0.02).addScaledVector(_bn, 0.07).addScaledVector(_bt, -0.08); _bhR.lerp(_bkA, kw); }
      }
    }
    return true;
  }
  /* راسها على صدره: مفصل راسها يوصل لنقطة فوق صدره (الصدر والرقبة ينثنون، والراس يبقى مايل مثل ما هو) */
  restHead(av, w) {
    const L = av.L; if (!L) return; const mate = L.me === av ? L.other : L.me; if (!mate || mate.lie !== 1 || !(mate.lieK > 0.3) || !mate.h) return;
    const MB = mate.real ? mate.real.bones : null, mc = MB && MB.Bip01_Spine2 ? MB.Bip01_Spine2 : mate.h.chest;
    mate.h.body.getWorldQuaternion(_bq); _bn.set(0, 0, 1).applyQuaternion(_bq); _bt.set(0, 1, 0).applyQuaternion(_bq); _bf.set(Math.cos(mate.yaw), 0, -Math.sin(mate.yaw));
    mc.getWorldPosition(_kt); _kt.addScaledVector(_bn, BED_REST_N).addScaledVector(_bf, 0.07).addScaledVector(_bt, 0.04);
    this.ccdHead(_kt, w, 0.35);
  }
  /* يحرك مفصل الراس لنقطة T بثني الصدر والرقبة (CCD)، والراس يبقى بنفس ميلته بالعالم؛ kb = كم ناخذ من الحل */
  clav(w) {
    const S2 = this.bones.Bip01_Spine2; if (!S2 || !this.clR) return; S2.getWorldQuaternion(_cq2);
    for (const c of this.clR) {
      const b = c.b, P = b.parent; P.getWorldQuaternion(_cq3).invert(); _cq3.multiply(_cq2).multiply(c.q); b.quaternion.slerp(_cq3, w);
      /* أصل الترقوة بعيد ٩ سم عن الرقبة، فميلة الرقبة ترفع الكتف ١١ سم حتى لو الزاوية صح */
      P.worldToLocal(S2.localToWorld(_cx.copy(c.p))); b.position.lerpVectors(c.p0, _cx, w); b.updateMatrixWorld(true);
    }
    this.clvM = 1;
  }
  ccdHead(T, kb, maxD, fw) {
    const HB = this.bones.Bip01_Head; if (!HB || !HB.parent) return;
    if (maxD && HB.getWorldPosition(_kp).distanceTo(T) > maxD) return;
    for (let i = 0; i < KCH.length; i++) { const B = this.bones[KCH[i]]; if (B) _kq0[i].copy(B.quaternion); }
    HB.getWorldQuaternion(_khq);
    /* الكتوف بهالهيكل معلقة بالرقبة: نحفظها نسبة للصدر، وبعد ما تنثني الرقبة نرجعها مع الصدر (الرقبة تميل لحالها، والكتف ما يرتفع) */
    const S2 = this.bones.Bip01_Spine2, CL = this.clv || (this.clv = ['L', 'R'].map((sd) => this.bones['Bip01_' + sd + '_Clavicle']).filter(Boolean));
    if (S2) { S2.getWorldQuaternion(_kpq).invert(); for (let i = 0; i < CL.length; i++) CL[i].getWorldQuaternion(_kcl[i]).premultiply(_kpq); }
    for (let it = 0, e = 1; it < 10 && e > 0.001; it++) for (let i = 0; i < KCH.length; i++) {
      const B = this.bones[KCH[i]]; if (!B || !B.parent || B === HB) continue;
      HB.getWorldPosition(_km1); B.getWorldPosition(_kp); _ka.subVectors(_km1, _kp); _kb.subVectors(T, _kp);
      if (_ka.lengthSq() < 1e-8 || _kb.lengthSq() < 1e-8) continue;
      _kq.setFromUnitVectors(_ka.normalize(), _kb.normalize());
      /* الصدر ينحني لقدّام ويلف بس — ما يميل للجنب (كان كتف يرتفع فوق الراس)، والرقبة تكمل الباقي */
      if (fw && i < 2) { const sa = Math.sqrt(Math.max(0, 1 - _kq.w * _kq.w)); if (sa > 1e-5) { _kf.set(_kq.x / sa, _kq.y / sa, _kq.z / sa); const an = 2 * Math.acos(Math.min(1, Math.abs(_kq.w))) * Math.sign(_kq.w || 1); _kf.addScaledVector(fw, -_kf.dot(fw)); const al = _kf.length(); if (al > 1e-4) _kq.setFromAxisAngle(_kf.divideScalar(al), an * al); else _kq.identity(); } }
      _kq2.identity().slerp(_kq, KCW[i]);
      B.getWorldQuaternion(_kw0); _kw0.premultiply(_kq2); B.parent.getWorldQuaternion(_kpq); B.quaternion.copy(_kpq.invert().multiply(_kw0)); B.updateMatrixWorld(true);
      HB.parent.getWorldQuaternion(_kpq); HB.quaternion.copy(_kpq.invert().multiply(_khq)); HB.updateMatrixWorld(true);
      e = HB.getWorldPosition(_km1).distanceTo(T);
    }
    if (kb < 0.999) for (let i = 0; i < KCH.length; i++) { const B = this.bones[KCH[i]]; if (!B) continue; _kq.copy(B.quaternion); B.quaternion.slerpQuaternions(_kq0[i], _kq, kb); B.updateMatrixWorld(true); }
    if (S2) for (let i = 0; i < CL.length; i++) { const C = CL[i]; S2.getWorldQuaternion(_kw0).multiply(_kcl[i]); C.parent.getWorldQuaternion(_kpq); C.quaternion.copy(_kpq.invert().multiply(_kw0)); C.updateMatrixWorld(true); }
  }
  mouthW(out) { if (this.mouthL === undefined) this.mouthL = this.findMouth(); if (!this.mouthL) return null; return out.copy(this.mouthL).applyMatrix4(this.bones.Bip01_Head.matrixWorld); }
  /* الكفوف بالبوسة: الأقصر يحط يدينه ورا رقبة الثاني، والأطول على ظهره عند الخصر */
  kissHands(av) {
    const L = av.L; if (!L) return false; const mate = L.me === av ? L.other : L.me; if (!mate || !mate.real || !mate.real.bones.Bip01_Neck) return false;
    const MB = mate.real.bones, my = this.bones.Bip01_Head.getWorldPosition(_ka).y, oy = MB.Bip01_Head.getWorldPosition(_kb).y;
    const low = my < oy - 0.01 || (Math.abs(my - oy) <= 0.01 && av.realK < mate.realK);
    _kmf.set(Math.sin(mate.yaw), 0, Math.cos(mate.yaw)); _kml.set(Math.cos(mate.yaw), 0, -Math.sin(mate.yaw));
    if (low) { MB.Bip01_Neck.getWorldPosition(_kp); _kp.addScaledVector(_kmf, -0.07); _kp.y -= 0.01; _khL.copy(_kp).addScaledVector(_kml, -0.05); _khR.copy(_kp).addScaledVector(_kml, 0.05); }
    else { (MB.Bip01_Spine1 || MB.Bip01_Spine2).getWorldPosition(_kp); _kp.addScaledVector(_kmf, -0.11); _khL.copy(_kp).addScaledVector(_kml, -0.08); _khR.copy(_kp).addScaledVector(_kml, 0.08); _khR.y += 0.05; }
    return true;
  }
  /* البوسة: الفمين يلتقون بنص المسافة بين مكانهم قبل الميلان (الاثنين يحسبون نفس النقطة، فيلتقون فعلاً).
     الراس والرقبة والصدر يتشاركون الميلان، والحل كامل ثم نمزجه مع الوضع الأصلي حسب قوة اللحظة */
  kissAim(av, kw) {
    const L = av.L; if (!L) return; const mate = L.me === av ? L.other : L.me; if (!mate) return;
    if (!this.mouthW(_km1)) return; if (!this.m0) this.m0 = new THREE.Vector3(); this.m0.copy(_km1); this.m0k = 1;
    const mr = mate.real;
    if (mr && mr.m0k) _km2.copy(mr.m0); else if (!(mr && mr.mouthW(_km2))) { const mh = mate.h && mate.h.head; if (!mh) return; mh.getWorldPosition(_km2); _km2.x += Math.sin(mate.yaw) * 0.1; _km2.z += Math.cos(mate.yaw) * 0.1; _km2.y -= 0.05; }
    _kd.subVectors(_km1, _km2); const dl = _kd.length(); if (dl > 0.7) return;
    /* نقطة الفم ٣ ملم قدّام الشفايف، فلما النقطتين يلتقون بالنص الشفايف تلمس بعض بدون ما تدخل.
       الارتفاع: عند فم الأقصر وأوطى شوي (الميلان لقدّام ينزّل الراس، وما أحد يقدر يرتفع بالانحناء) */
    _kt.addVectors(_km1, _km2).multiplyScalar(0.5); _kt.y = Math.min(_km1.y, _km2.y) - 0.012;
    /* بالسرير: هي ترتفع له (هو راسه على المخدة)، فالنقطة قريبة من فمه */
    if (av.lie && mate.lie && av.lieK > 0.9 && mate.lieK > 0.9) { if (av.lie === 1) _kt.copy(_km1).lerp(_km2, 0.06); else _kt.copy(_km2).lerp(_km1, 0.06); }
    /* ميلة الراس (للجنب وللدوران) تبقى مثل ما هي بالعالم: الصدر والرقبة يوصلون الفم، فالوجهين يتقاطعون مثل X وما يدخلون ببعض.
       الفم بعيد عن مفصل الراس بمسافة ثابتة (الراس ما يلف)، فنحرك مفصل الراس لمكانه: الهدف ناقص هالمسافة */
    const HB = this.bones.Bip01_Head; HB.getWorldPosition(_kp); _kf.subVectors(this.mouthW(_km1), _kp); _kt.sub(_kf);
    /* الشفايف تلتقي لما اللحظة توصل ٨٠٪ (حوالي ثانية)، وتبقى ملتصقة لين يبدون يبتعدون */
    const kx = clamp01(kw / 0.8);
    this.ccdHead(_kt, kx * kx * (3 - 2 * kx), 0, av.lie ? null : _kfw.set(Math.sin(av.yaw), 0, Math.cos(av.yaw)));
  }
  /* الوجه من حالة الشخصية العادية: رمش، ضحكة، ابتسامة، كلام، حواجب، وتعابيرك من الكاميرا */
  face(dt, av) {
    const H = this.head; if (!H) return;
    const L = av.life, I = H.morphTargetInfluences, M = this.M, E = L.ex, xw = L.exW || 0;
    const set = (n, v) => { const i = M[n]; if (i !== undefined) I[i] = clamp01(v); };
    const lw = av.laughW || 0, sm = L.smile || 0, jaw = L.jaw || 0, joy = L.joy || 0, bl = L.bl || 0, br = L.brow || 0;
    const talk = av.muted ? 0 : clamp01((av.level - 0.02) * 8);
    /* ابتسامة هادية (زوايا الفم والخدود) — والضحكة ابتسامة عريضة والسنون تبان */
    const soft = sm * (1 - lw), kw = av.kissW || 0, kc = clamp01((kw - 0.55) / 0.3);
    const rx = av.lie === 2 ? (av.lieK || 0) * 0.38 : 0;
    set('AK_09_EyeBlinkLeft', Math.max(bl + lw * 0.12, kc, rx)); set('AK_10_EyeBlinkRight', Math.max(bl + lw * 0.12, kc, rx));
    set('AK_19_EyeSquintLeft', lw * 0.45 + sm * 0.3 + joy * 0.2 + E[11] * xw * 0.6); set('AK_20_EyeSquintRight', lw * 0.45 + sm * 0.3 + joy * 0.2 + E[11] * xw * 0.6);
    set('AU_12_LipCornerPuller', soft * 0.9 + lw * 0.45); set('AU_06_CheekRaiser', sm * 0.6 + lw * 0.6);
    set('HB_07_MouthSmile', lw * 0.8); set('AK_44_MouthSmileLeft', sm * 0.3); set('AK_45_MouthSmileRight', sm * 0.3);
    set('AK_07_CheekSquintLeft', lw * 0.5 + sm * 0.25); set('AK_08_CheekSquintRight', lw * 0.5 + sm * 0.25);
    set('AK_25_JawOpen', jaw * (0.55 - lw * 0.25) * (1 - kw));
    /* شكل الفم من الكلام نفسه (صوتك، صوت شريكك، أو كلام الرفيق المكتوب): كل حرف له شكله */
    const V = av.vis, vk = V && !av.muted ? (1 - lw) * (1 - kw) : 0, q = (i) => (V ? V[i] * vk : 0);
    set('AU_25_LipsPart', Math.max(q(PART), Math.min(1, jaw * 2) * 0.5 * (V ? Math.max(lw, xw) : 1)));
    const lo = Math.max(q(LOW), V ? 0 : jaw * 0.15 * (1 - lw)); set('AK_34_MouthLowerDownLeft', lo); set('AK_35_MouthLowerDownRight', lo);
    set('AK_48_MouthUpperUpLeft', q(UP)); set('AK_49_MouthUpperUpRight', q(UP)); set('AK_46_MouthStretchLeft', q(WIDE)); set('AK_47_MouthStretchRight', q(WIDE));
    if (V) { set('AA_VI_10_aa', q(VA)); set('AA_VI_11_E', q(VE)); set('AA_VI_13_O', q(VO)); }
    else { const t = this.t, vw = talk * (1 - lw); set('AA_VI_10_aa', vw * jaw * (0.5 + 0.5 * Math.sin(t * 8.7)) * 0.6); set('AA_VI_11_E', vw * (0.5 + 0.5 * Math.sin(t * 6.1 + 2)) * 0.35); set('AA_VI_13_O', vw * (0.5 + 0.5 * Math.sin(t * 4.3 + 4)) * 0.3); }
    set('AK_03_BrowInnerUp', br * 0.45 + E[3] * xw * 0.9 + lw * 0.2); set('AK_04_BrowOuterUpLeft', br * 0.35 + E[3] * xw * 0.8 + lw * 0.25); set('AK_05_BrowOuterUpRight', br * 0.35 + E[3] * xw * 0.8 + lw * 0.25);
    set('AK_01_BrowDownLeft', E[4] * xw); set('AK_02_BrowDownRight', E[4] * xw);
    set('AK_38_MouthPucker', Math.max(q(PUC), E[10] * xw + kw * 0.28)); set('AK_32_MouthFunnel', Math.max(q(FUN), E[10] * xw * 0.35));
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
