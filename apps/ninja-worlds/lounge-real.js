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
/* اللبس: c = القسم، r = خشونة القماش (الساتان يلمع أكثر)، s = لون للزر */
export const OUTFITS = {
  m_jacket: { n: 'جاكيت وجينز', g: 'm', c: 'smart', s: '#3b3f44' },
  m_shirt: { n: 'قميص سماوي', g: 'm', c: 'smart', s: '#9cc4ea' },
  m_sweater: { n: 'بلوفر بيج', g: 'm', c: 'casual', s: '#cdb894' },
  m_tee: { n: 'تيشيرت بني', g: 'm', c: 'casual', s: '#5a3d2c' },
  m_plaid: { n: 'قميص كاروهات', g: 'm', c: 'casual', s: '#9b2a2a' },
  m_thobe: { n: 'ثوب أبيض', g: 'm', c: 'home', s: '#f1f1ee', r: 0.8 },
  m_pjnavy: { n: 'بجامة كحلي', g: 'm', c: 'home', s: '#222e52', r: 0.78 },
  m_pjgrey: { n: 'بجامة رمادي', g: 'm', c: 'home', s: '#84868c', r: 0.8 },
  m_lounge: { n: 'لبس بيت مريح', g: 'm', c: 'home', s: '#c4b8a4', r: 0.9 },
  f_dress: { n: 'فستان بني', g: 'f', c: 'smart', s: '#6a4430' },
  f_blouse: { n: 'بلوزة وتنورة', g: 'f', c: 'smart', s: '#efefea' },
  f_cardigan: { n: 'كارديغان', g: 'f', c: 'casual', s: '#7a6a58' },
  f_green: { n: 'بلوزة خضراء وجينز', g: 'f', c: 'casual', s: '#4fae7f' },
  f_pjrose: { n: 'بجامة ساتان وردي', g: 'f', c: 'home', s: '#c0848e', r: 0.42 },
  f_pjnavy: { n: 'بجامة ساتان كحلي', g: 'f', c: 'home', s: '#283258', r: 0.42 },
  f_lounge: { n: 'لبس بيت ناعم', g: 'f', c: 'home', s: '#9c92a8', r: 0.9 },
};
export const CATS = { smart: 'أنيق', casual: 'كاجوال', home: 'البيت والبجايم' };
export const PEOPLE_K = Object.keys(PEOPLE), OUTFITS_K = Object.keys(OUTFITS);
export const DEF_OUT = { m: 'm_jacket', f: 'f_dress' };
/* الاختيارات القديمة (قبل غرفة اللبس) تتحول لأقرب شخص ولبس */
const OLD = { m07: ['sultan', 'm_jacket'], f12: ['reem', 'f_dress'], m21: ['faisal', 'm_thobe'], f10: ['leen', 'f_cardigan'] };
export function cleanReal(o) {
  let pp = o && typeof o.pp === 'string' ? o.pp : '', po = o && typeof o.po === 'string' ? o.po : '';
  if (!PEOPLE[pp] && o && OLD[o.rb]) [pp, po] = OLD[o.rb];
  if (!PEOPLE[pp]) return { pp: '', po: '' };
  const g = PEOPLE[pp].g; if (!OUTFITS[po] || OUTFITS[po].g !== g) po = DEF_OUT[g];
  return { pp, po };
}

const V = 3, DIR = 'models/people/v3/';
const GL = {};
const glb = (f) => (GL[f] = GL[f] || new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(DIR + f + '.glb?v=' + V).catch((e) => { delete GL[f]; throw e; }));
export const preloadReal = (pp, po) => Promise.all([glb('p_' + pp), glb('o_' + po)]);

/* البشرة بجسم اللبس: الخامة فيها قناع للبشرة (قناة الشفافية) ومضبوطة على لون مرجعي، ونلوّنها بلون بشرة الشخص */
const REF = [200, 145, 108];
const lin = (hex) => { const n = parseInt(hex, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c, i) => Math.pow(c / REF[i], 2.2)); };
function skinTint(m, tint) {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTint = { value: tint };
    sh.fragmentShader = 'uniform vec3 uTint;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n#ifdef USE_MAP\n diffuseColor.rgb *= mix(vec3(1.0), uTint, sampledDiffuseColor.a);\n#endif');
  };
  m.customProgramCacheKey = () => 'nwRealTint1';
}
/* نسخة خامة تحتفظ بتلوين البشرة (نظارة الواقع الافتراضي تنسخ الخامات) */
export function cloneMat(m) {
  const c = m.clone();
  if (Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile')) { c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; }
  return c;
}
/* نركّب الشخص على اللبس: نفس هيكل العظام (Bip01) لكل الرجال ولكل النساء، فالراس يركب على رقبة اللبس بالضبط */
export async function composeReal(pp, po) {
  const [P, O] = await preloadReal(pp, po);
  const obj = skClone(O.scene); obj.name = 'real';
  const bones = {}; let body = null, chest = null;
  obj.traverse((o) => { if (o.isBone) bones[o.name] = o; if (o.isSkinnedMesh) { if (/_body$/.test(o.name)) body = o; else if (/_chest$/.test(o.name)) chest = o; } });
  const host = (body || chest).parent, L = lin(PEOPLE[pp].t), tint = new THREE.Vector3(L[0], L[1], L[2]), mats = [], skels = [];
  if (body) { const m = body.material.clone(); m.roughness = OUTFITS[po].r || 0.85; skinTint(m, tint); body.material = m; mats.push(m); skels.push(body.skeleton); }
  if (chest) { const m = chest.material.clone(); m.color.setRGB(L[0], L[1], L[2]); m.polygonOffset = true; m.polygonOffsetFactor = 2; m.polygonOffsetUnits = 2; chest.material = m; mats.push(m); skels.push(chest.skeleton); }
  P.scene.traverse((s) => {
    if (!s.isSkinnedMesh) return;
    const sm = new THREE.SkinnedMesh(s.geometry, s.material); sm.name = s.name; sm.position.copy(s.position); sm.quaternion.copy(s.quaternion); sm.scale.copy(s.scale);
    const sk = new THREE.Skeleton(s.skeleton.bones.map((b) => bones[b.name] || bones.Bip01_Head), s.skeleton.boneInverses.map((m) => m.clone()));
    host.add(sm); sm.bind(sk, s.bindMatrix.clone()); if (s.morphTargetDictionary) sm.updateMorphTargets(); skels.push(sk);
  });
  return { obj, mats, skels, g: PEOPLE[pp].g };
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
    this.h = h; this.F = F; this.obj = c.obj; this.mats = c.mats; this.skels = c.skels; this.g = c.g;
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
  }
}
