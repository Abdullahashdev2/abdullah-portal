// شخصيات بشرية واقعية لمساحتنا (تجربة): جسم ووجه حقيقي يلبس حركة الشخصية العادية.
// الشخصية العادية تبقى مخفية وتشتغل مثل ما هي (المشي والجلوس والضمة ومسك اليد والضحكة والنظرات)،
// وكل فريم ننقل دوران عظامها لعظام الشخص الحقيقي، ونحرّك وجهه (رمش، ابتسامة، فم، حواجب) من نفس حالتها.
// الموديلات من مكتبة Microsoft Rocketbox (رخصة MIT، الشكر بصفحة الشروط)، محوّلة ومضغوطة بـ models/people.
import * as THREE from 'three';
import { GLTFLoader } from 'gltf';
import { MeshoptDecoder } from '../saeq-albatal/lib/libs/meshopt_decoder.module.js';
import { clone as skClone } from '../saeq-albatal/lib/utils/SkeletonUtils.js';
import { applyPose, BASE } from './hero.js';

export const REAL = { m07: 'رجل أنيق', f12: 'امرأة أنيقة', m21: 'ثوب وشماغ', f10: 'عباية' };
export const REAL_K = Object.keys(REAL);
const REAL_V = 2;
const GLB = {};
export function loadReal(k) {
  if (!REAL[k]) return Promise.reject(new Error('real?'));
  return (GLB[k] = GLB[k] || new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('models/people/' + k + '.glb?v=' + REAL_V).then((g) => g.scene));
}

/* عظام الشخصية العادية ← عظام الشخص الحقيقي (الأب قبل الابن) */
const MAP = [['hips', 'Bip01_Pelvis'], ['spine', 'Bip01_Spine'], ['chest', 'Bip01_Spine2'], ['neck', 'Bip01_Neck'], ['head', 'Bip01_Head'],
  ['shL', 'Bip01_L_UpperArm'], ['elL', 'Bip01_L_Forearm'], ['handL', 'Bip01_L_Hand'], ['shR', 'Bip01_R_UpperArm'], ['elR', 'Bip01_R_Forearm'], ['handR', 'Bip01_R_Hand'],
  ['thL', 'Bip01_L_Thigh'], ['knL', 'Bip01_L_Calf'], ['ftL', 'Bip01_L_Foot'], ['thR', 'Bip01_R_Thigh'], ['knR', 'Bip01_R_Calf'], ['ftR', 'Bip01_R_Foot'],
  ['eyeL', 'Bip01_LEye'], ['eyeR', 'Bip01_REye']];
/* الأطراف نعدّلها بالبداية عشان تكون نازلة مستقيمة مثل وقفة الشخصية العادية (الموديل جاي بوقفة A) */
const ALIGN = [['Bip01_L_UpperArm', 'Bip01_L_Forearm', 'shL', 'elL'], ['Bip01_L_Forearm', 'Bip01_L_Hand', 'elL', 'handL'], ['Bip01_R_UpperArm', 'Bip01_R_Forearm', 'shR', 'elR'], ['Bip01_R_Forearm', 'Bip01_R_Hand', 'elR', 'handR'],
  ['Bip01_L_Thigh', 'Bip01_L_Calf', 'thL', 'knL'], ['Bip01_L_Calf', 'Bip01_L_Foot', 'knL', 'ftL'], ['Bip01_R_Thigh', 'Bip01_R_Calf', 'thR', 'knR'], ['Bip01_R_Calf', 'Bip01_R_Foot', 'knR', 'ftR']];
const FINGERS = /^Bip01_[LR]_Finger([1-4])([12]?)$/;
/* انحناء الأصابع وهي مرتاحة (الأصبع الأول أقل والخنصر أكثر، والمفصل الأول أقل من اللي بعده) */
const CURL = [0, 0.16, 0.22, 0.26, 0.32], SEG = { '': 0.8, 1: 1.1, 2: 0.9 };
const ZERO = Object.fromEntries(Object.keys(BASE).map((k) => [k, 0]));
const _ri = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _qi = new THREE.Quaternion(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _m = new THREE.Matrix4(), _s = new THREE.Vector3();
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const _dl = new THREE.Vector3(), _bk = new THREE.Vector3(), _tg = new THREE.Vector3(), _nb = new THREE.Vector3(), _rA = new THREE.Quaternion(), _qn = new THREE.Quaternion(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _t = new THREE.Vector3(), _x0 = new THREE.Vector3(), _x1 = new THREE.Vector3(), _d1 = new THREE.Vector3(), _d2 = new THREE.Vector3();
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
  constructor(tpl, h, F) {
    this.h = h; this.F = F; this.obj = skClone(tpl); this.obj.name = 'real';
    this.bones = {}; this.obj.traverse((o) => { if (o.isBone) this.bones[o.name] = o; if (o.isMesh) { o.frustumCulled = false; o.castShadow = false; o.receiveShadow = false; if (o.morphTargetDictionary) this.head = o;
      /* قطعة الصدر (لما الوجه من شخصية والجسم من ثانية): ورا الرقبة شوي عشان ما تتداخل معها */
      /* الشعر: حواف أنعم مع التنعيم (MSAA) */
      if (/_lash$/.test(o.name) && o.material.alphaTest > 0) o.material.alphaToCoverage = true;
      if (/_chest$/.test(o.name)) { o.material.polygonOffset = true; o.material.polygonOffsetFactor = 2; o.material.polygonOffsetUnits = 2; } } });
    this.src = { ...h, eyeL: F.eyes[0], eyeR: F.eyes[1] };
    this.map = MAP.filter(([a, b]) => this.src[a] && this.bones[b]).map(([a, b]) => ({ s: this.src[a], b: this.bones[b], qs: new THREE.Quaternion(), qt: new THREE.Quaternion() }));
    this.pel = this.bones.Bip01_Pelvis;
    const D = this.head ? this.head.morphTargetDictionary : {}; this.mi = (n) => (D[n] === undefined ? -1 : D[n]);
    this.M = Object.fromEntries(Object.keys(D).map((k) => [k, D[k]]));
    h.root.add(this.obj);
    this.rest();
    /* نخفي الشخصية العادية بالطبقات (مو visible لأن كودها يغيّر visible كل فريم) */
    this.hid = []; h.root.traverse((o) => { if (o.isMesh && !this.isMine(o)) { this.hid.push(o); o.layers.set(7); } });
    this.t = 0;
  }
  isMine(o) { for (let p = o; p; p = p.parent) if (p === this.obj) return true; return false; }
  /* الوقفة المرجعية للاثنين: العادية بكل الزوايا صفر، والحقيقية بعد ما نعدّل أطرافها */
  rest() {
    const h = this.h, save = { ...h.cur }, rot = {};
    const keep = ['neck', 'head', 'hips', 'spine', 'chest', 'body'].map((k) => [k, h[k].rotation.clone(), h[k].position.clone()]);
    const ey = this.src.eyeL.rotation.clone(), ey2 = this.src.eyeR.rotation.clone();
    applyPose(h, ZERO); h.neck.rotation.set(0, 0, 0); h.head.rotation.set(0, 0, 0); h.body.position.x = 0; this.src.eyeL.rotation.set(0, 0, 0); this.src.eyeR.rotation.set(0, 0, 0);
    h.root.updateMatrixWorld(true);
    const rq = (o, out) => { o.updateWorldMatrix(true, false); _m.copy(h.root.matrixWorld).invert().multiply(o.matrixWorld); _m.decompose(_v, out, _s); return _v; };
    const rp = (o) => { o.updateWorldMatrix(true, false); return _v2.setFromMatrixPosition(o.matrixWorld).applyMatrix4(_m.copy(h.root.matrixWorld).invert()).clone(); };
    for (const m of this.map) rq(m.s, m.qs);
    this.hip0 = rp(h.hips);
    this.obj.updateMatrixWorld(true);
    for (const [b, c, sa, sb] of ALIGN) {
      const B = this.bones[b], C = this.bones[c]; if (!B || !C) continue;
      const want = rp(this.src[sb]).sub(rp(this.src[sa])).normalize(), cur = rp(C).sub(rp(B)).normalize();
      _q.setFromUnitVectors(cur, want); rq(B, _q2); _q2.premultiply(_q);
      rq(B.parent, _qi); B.quaternion.copy(_qi.invert().multiply(_q2)); B.updateMatrixWorld(true);
    }
    /* أصابع مرتخية شوي (مو مفرودة) */
    for (const n in this.bones) { const f = FINGERS.exec(n); if (f) { const b = this.bones[n]; b.rotateZ(CURL[+f[1]] * SEG[f[2]]); b.updateMatrixWorld(true); } }
    for (const m of this.map) rq(m.b, m.qt);
    this.pel0 = this.pel.position.clone(); this.pelW0 = rp(this.pel); this.k = this.pelW0.y / Math.max(0.3, this.hip0.y);
    h.cur = save; applyPose(h, save);
    for (const [k, r, p] of keep) { h[k].rotation.copy(r); h[k].position.copy(p); }
    this.src.eyeL.rotation.copy(ey); this.src.eyeR.rotation.copy(ey2); h.root.updateMatrixWorld(true);
  }
  /* كل فريم بعد ما الشخصية العادية تخلص حركتها ولمسها */
  update(dt, av) {
    const h = this.h; this.t += dt;
    h.root.updateMatrixWorld(true);
    const ri = _ri.copy(h.root.matrixWorld).invert();
    const rq = (o, out) => { _m.multiplyMatrices(ri, o.matrixWorld); _m.decompose(_v, out, _s); return out; };
    /* الورك: نفس إزاحة ورك العادية (مضبوطة على طول الحقيقي) */
    const hp = _v2.setFromMatrixPosition(h.hips.matrixWorld).applyMatrix4(ri);
    for (const m of this.map) {
      const B = m.b; rq(m.s, _q); _q.multiply(_qi.copy(m.qs).invert());
      _q.multiply(m.qt);
      B.parent.updateWorldMatrix(true, false); rq(B.parent, _q2);
      B.quaternion.copy(_q2.invert().multiply(_q));
      if (B === this.pel) {
        const P = B.parent; P.updateWorldMatrix(true, false);
        _v.copy(this.pelW0).addScaledVector(hp.sub(this.hip0), this.k).applyMatrix4(h.root.matrixWorld); P.worldToLocal(_v); B.position.copy(_v);
      }
      B.updateMatrixWorld(true);
    }
    /* اللمس: كف الحقيقي يوصل لنفس مكان كف العادية (مسك اليد، الضمة، القلب، اليد على البطن، اليدين على الركب) */
    const g = av.gest, hk = g && g.k === 'heart' ? clamp01(g.t / 0.35) * clamp01((g.d - g.t) / 0.45) : 0;
    const cw = clamp01(Math.max(av.holdW || 0, av.hugW || 0, hk, (av.laughW || 0) * 0.9, av.life.floorW || 0));
    if (cw > 0.01) {
      /* حركات على جسمه هو (القلب، اليد على البطن، الجلسة على الأرض): نفس المكان بالنسبة لصدر الحقيقي، لأن صدر العادية أعلى */
      const selfK = clamp01(1 - Math.max(av.holdW || 0, av.hugW || 0) * 1.5);
      if (selfK > 0) { this.bones.Bip01_Spine2.getWorldPosition(_dl); _dl.sub(h.chest.getWorldPosition(_x0)); }
      for (const sd of ['L', 'R']) { const hand = this.bones['Bip01_' + sd + '_Hand'], kn = this.bones['Bip01_' + sd + '_Finger2']; _bk.set(-Math.sin(av.yaw), 0, -Math.cos(av.yaw)); this.src['hand' + sd].getWorldPosition(_tg);
        if (selfK > 0) _tg.addScaledVector(_dl, selfK);
        if (hk > 0) _tg.y -= 0.06 * hk * selfK;
        ik2(this.bones['Bip01_' + sd + '_UpperArm'], this.bones['Bip01_' + sd + '_Forearm'], (o) => { hand.getWorldPosition(o); if (kn) o.lerp(kn.getWorldPosition(_x1), 0.6); return o; }, _tg, _bk, cw); }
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
    for (const o of this.hid) o.layers.set(0);
    this.obj.removeFromParent();
    /* الهندسة والخامات مشتركة مع القالب (نستعملها مرة ثانية)، فما نمسحها */
  }
}
