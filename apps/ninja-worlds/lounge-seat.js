/* الجلسة مع بعض: جلسة السيارة (الرجول داخلها)، وقربهم من بعض على الكنبة (ذراعه وراها، وراسها على كتفه، ويدهم بيد بعض).
   كل شي هنا ينحسب فوق لقطة الجلوس كل فريم، فما يتراكم. الأطوال بالمتر، والزوايا بالراديان */
import * as THREE from 'three';
import { turnW } from './lounge-real.js';
import { SEG_I } from './lounge-contact.js';
import { CAR_K } from '../shared/villa/villa.js';

const V3 = THREE.Vector3, Q4 = THREE.Quaternion;
const _p = new V3(), _h = new V3(), _a = new V3(), _b = new V3(), _t = new V3(), _f = new V3(), _r = new V3(), _up = new V3(0, 1, 0), _back = new V3(), _q = new Q4(), _qf = new Q4(), _e = new V3();
const clamp01 = (v) => Math.max(0, Math.min(1, v));

const legSet = (R) => ['L', 'R'].map((sd) => { const b = (n) => R.bones['Bip01_' + sd + '_' + n]; return { sg: sd === 'L' ? 1 : -1, th: b('Thigh'), ca: b('Calf'), ft: b('Foot'), q: new Q4() }; });

/* ---------- السيارة ---------- */
/* ارتفاع مفصل الورك فوق الجلدة، وأرضية السيارة، وآخر مساحة الرجول قدّام (بالعالم، بعد التكبير) */
const HIP_Y = 0.462 * CAR_K + 0.085, FLOOR = 0.361 * CAR_K, FIRE_Z = 2.6 - 0.7 * CAR_K, LEAN = 0.1;
export function carPose(R, av, w) {
  const B = R.bones, P = R.pel, st = av.sit, drv = !!(st && st[1] === 0); if (!P || w < 0.01) return;
  const legs = R.legS || (R.legS = legSet(R));
  _f.set(Math.sin(av.yaw), 0, Math.cos(av.yaw)); _r.set(_f.z, 0, -_f.x); /* _r = يساره */
  for (const g of legs) g.ft.getWorldQuaternion(g.q);
  /* الورك على الجلدة، والظهر يرتاح لورا شوي، والراس يبقى مستوي */
  P.getWorldPosition(_p); _p.y += (HIP_Y - _p.y) * w; P.parent.worldToLocal(_p); P.position.copy(_p); P.updateMatrixWorld(true);
  turnW(P, _q.setFromAxisAngle(_r, -LEAN * w)); const N = B.Bip01_Neck; if (N) turnW(N, _q.setFromAxisAngle(_r, LEAN * 0.8 * w));
  for (const g of legs) {
    g.th.getWorldPosition(_h); g.ca.getWorldPosition(_a); g.ft.getWorldPosition(_b);
    const len = _h.distanceTo(_a) + _a.distanceTo(_b), y = FLOOR + R.ank0 * 0.95, dy = _h.y - y;
    /* السايق رجله اليمين على الدواسة (أبعد شوي)، والراكب رجوله مرتاحة وقريبة من بعض */
    const d = len * (drv ? (g.sg < 0 ? 0.9 : 0.86) : 0.84), side = drv ? 0.115 : 0.085;
    _t.copy(_h).addScaledVector(_f, Math.sqrt(Math.max(0.04, d * d - dy * dy))); _t.y = y; const cx = av.pos.x + _r.x * side * g.sg; _t.x = cx; if (_t.z < FIRE_Z + 0.21) _t.z = FIRE_Z + 0.21;
    _back.set(_r.x * g.sg * 0.16, 1, 0.1).normalize();
    /* الركبة لفوق: نلف الفخذ لفوق أول عشان الحل يطلع من الجهة الصح */
    knee(g, _t, _back, w);
    /* القدم: الكعب على الأرضية ومشطها مرفوع على ميلة الأرضية قدّام */
    _qf.setFromAxisAngle(_r, -(drv ? 0.5 : 0.3)).multiply(g.q); g.ca.getWorldQuaternion(_q); g.ft.quaternion.slerp(_q.invert().multiply(_qf), w); g.ft.updateMatrixWorld(true);
  }
}
/* حل الرجل من مفصلين، والركبة باتجاه pole بالضبط */
const _o = new Q4(), _o2 = new Q4(), _u = new V3(), _v = new V3(), _w = new V3(), _pq = new Q4();
function aim(J, E, to) { J.getWorldPosition(_u); E.getWorldPosition(_v).sub(_u).normalize(); _w.copy(to).sub(_u).normalize(); turnW(J, _pq.setFromUnitVectors(_v, _w)); }
export function knee(g, T, pole, w) {
  const a = g.th.getWorldPosition(_h).distanceTo(g.ca.getWorldPosition(_a)), b = _a.distanceTo(g.ft.getWorldPosition(_b)); _e.copy(T).sub(_h); let d = _e.length(); const m = a + b - 0.004; if (d > m) { _e.multiplyScalar(m / d); d = m; }
  _e.divideScalar(d); const x = (a * a + d * d - b * b) / (2 * d), h = Math.sqrt(Math.max(0, a * a - x * x)); _b.copy(pole).addScaledVector(_e, -pole.dot(_e)).normalize();
  _o.copy(g.th.quaternion); _o2.copy(g.ca.quaternion); const K = _a.copy(_h).addScaledVector(_e, x).addScaledVector(_b, h), F = _b.copy(_h).addScaledVector(_e, d);
  aim(g.th, g.ca, K); aim(g.ca, g.ft, F);
  if (w < 0.999) { _pq.copy(g.th.quaternion); g.th.quaternion.slerpQuaternions(_o, _pq, w); _pq.copy(g.ca.quaternion); g.ca.quaternion.slerpQuaternions(_o2, _pq, w); g.th.updateMatrixWorld(true); }
}

/* أرقام الحضن على الكنبة (مقيوسة: أقل تداخل بين الجسمين). her: اللي راسها على الكتف، him: اللي ذراعه وراها. d = فراغ بين الخصور، fw = هي أقدم منه شوي عشان ذراعه تمر وراها */
const TN = { yaw: 0.1, pit: 0.1, d: 0.055, pu: 0.1, pl: 0, off: 0.022, nf: 0.35, roll: 0.1, my: 0.3, mp: 0, t: 0.15, fw: 0.07, hu: 0.115, ho: 0.1, hr: 0.38 };
/* ---------- جالسين على نفس المكان وماسكين يد بعض ---------- */
const sm = (x) => x * x * (3 - 2 * x), T_IN = 1.7, T_OUT = 0.7;
/* نصف عرض الجسم وهو جالس (الورك والفخذ بلبسه)، نقيسه مرة وحدة */
function halfW(av) {
  const R = av.real; if (!R || !R.V) return 0.19; if (R.hwS) return R.hwS; R.V.frame(); _f.set(Math.sin(av.yaw), 0, Math.cos(av.yaw)); _r.set(_f.z, 0, -_f.x); R.pel.getWorldPosition(_p); let m = 0;
  for (const sg of [1, -1]) { _t.copy(_r).multiplyScalar(sg); for (const [n, t] of [['Bip01_Pelvis', 0.3], ['Bip01_Pelvis', 0.7], ['Bip01_' + (sg > 0 ? 'L' : 'R') + '_Thigh', 0.25], ['Bip01_' + (sg > 0 ? 'L' : 'R') + '_Thigh', 0.5]]) if (R.V.surf(SEG_I[n], t, _t, 0, _a)) m += _a.sub(_p).dot(_t) / 8; }
  return (R.hwS = Math.max(0.15, Math.min(0.24, m)));
}
/* مين ذراعه وراها (أ) ومين راسها على كتفه: الرجل مع المرأة، وإلا الأطول. الجهازين يحسبون نفس الجواب */
function armSide(a, b) { const A = a.real, B = b.real; if (!A || !B) return true; if (A.g !== B.g) return A.g === 'm'; const d = A.pelW0.y - B.pelW0.y; return Math.abs(d) > 0.004 ? d > 0 : String(a.realK) > String(b.realK); }
/* كل فريم: الوزن، ومكان اللي يقرب (رفيقة القصة تقرب لك، أو الضيف يقرب لصاحب المساحة). car: كل واحد يبقى بمقعده */
export function nestTick(L, dt, carId) {
  const m = L.me, o = L.other, S = L.nesS || (L.nesS = { p: 0, t: 0, w: 0 }), bot = !!L.botOn;
  const same = !!(o && m.sit && o.sit && m.sit[0] === o.sit[0] && m.sit[1] !== o.sit[1] && !L.sitTr && !(bot && L.talk.tw));
  S.t = same && L.holdOn ? S.t + dt : 0; S.p = clamp01(S.p + (S.t > 0.7 ? dt / T_IN : -dt / (same ? T_IN : T_OUT))); S.w = sm(S.p); if (same) S.car = m.sit[0] === carId;
  if (!o || S.p <= 0) { m.nes = null; if (o) o.nes = null; S.was = false; if (!o) S.p = 0; if (same && S.mv) { const a = L.seatOf(S.mv.sit[0], S.mv.sit[1]); if (a) { S.mv.pos.x = a.x; S.mv.pos.z = a.z; } } S.mv = null; return S; }
  if (!S.was) { S.was = true; S.a = armSide(m, o); }
  const mv = bot ? o : L.role === 'guest' ? m : null;
  if (same && mv && !S.car) { const a = L.seatOf(mv.sit[0], mv.sit[1]), b = L.seatOf(mv.sit[0], 1 - mv.sit[1]); if (a && b) { const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1, k = Math.max(0, d - halfW(m) - halfW(o) - TN.d) * S.w; const her = mv === (S.a ? o : m) ? TN.fw * S.w : 0; mv.pos.x = a.x + (dx / d) * k + Math.sin(mv.yaw) * her; mv.pos.z = a.z + (dz / d) * k + Math.cos(mv.yaw) * her; S.mv = mv; } }
  const side = (a, b) => ((b.pos.x - a.pos.x) * Math.cos(a.yaw) - (b.pos.z - a.pos.z) * Math.sin(a.yaw) >= 0 ? 1 : -1);
  for (const [a, b, arm] of [[m, o, S.a], [o, m, !S.a]]) { const N = a.nes || (a.nes = {}); N.w = S.w; N.car = S.car; N.arm = arm; if (!N.s || S.p < 0.3) N.s = side(a, b); }
  return S;
}
/* نلف الكف: أصابعه باتجاه fd وباطنه باتجاه nd */
const _m1 = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _x = new V3(), _y = new V3(), _z = new V3(), _hq = new Q4(), _hq2 = new Q4();
function orient(R, sd, fd, nd, w) {
  const H = R.bones['Bip01_' + sd + '_Hand'], K = R.bones['Bip01_' + sd + '_Finger2'], n = R.pn && R.pn[sd]; if (!H || !K || !n) return;
  H.getWorldQuaternion(_hq); K.getWorldPosition(_x).sub(H.getWorldPosition(_y)).normalize(); _y.copy(n).applyQuaternion(_hq); _y.addScaledVector(_x, -_y.dot(_x)).normalize(); _m1.makeBasis(_x, _y, _z.crossVectors(_x, _y));
  _x.copy(fd).normalize(); _y.copy(nd).addScaledVector(_x, -nd.dot(_x)).normalize(); _m2.makeBasis(_x, _y, _z.crossVectors(_x, _y)); _hq2.setFromRotationMatrix(_m2.multiply(_m1.transpose())); if (w < 0.999) _hq2.slerp(_q.identity(), 1 - w); turnW(H, _hq2);
}
/* الأصابع تنثني على اليد الثانية */
function fist(R, sd, amt, w) {
  const H = R.bones['Bip01_' + sd + '_Hand'], K = R.bones['Bip01_' + sd + '_Finger2'], n = R.pn && R.pn[sd]; if (!H || !K || !n || !R.fgB) return; if (!R.fqE) { R.fqE = 1; for (let i = 0; i < R.fgB.length; i++) R.fqS[i].copy(R.fgB[i].quaternion); }
  const pre = 'Bip01_' + sd + '_Finger'; for (let i = 0; i < R.fgB.length; i++) { const B = R.fgB[i]; if (B.name.indexOf(pre) === 0 && B.name.charAt(pre.length) !== '0') B.quaternion.slerp(R.fq0[i], w); } H.updateMatrixWorld(true);
  H.getWorldQuaternion(_hq); _y.copy(n).applyQuaternion(_hq); K.getWorldPosition(_x).sub(H.getWorldPosition(_z)).normalize(); _z.crossVectors(_x, _y).normalize();
  for (let f = 1; f <= 4; f++) for (let j = 0; j < 3; j++) { const B = R.bones[pre + f + (j || '')]; if (B) turnW(B, _q.setFromAxisAngle(_z, amt[j] * w)); }
}
const _lat = new V3(), _fw = new V3(), _pole = new V3(), _pt = new V3(), _fd = new V3(), _nd = new V3(), _ax = new V3(), GRIP = [0.55, 0.75, 0.45], GRIP2 = [0.4, 0.6, 0.4];
/* الاتجاهات المشتركة: _fw قدّام، _lat لجهة الثاني، _ax محور الميلة لجهته */
function axes(av, s) { _fw.set(Math.sin(av.yaw), 0, Math.cos(av.yaw)); _lat.set(_fw.z * s, 0, -_fw.x * s); _ax.crossVectors(_up, _lat); }
/* الجسم أول (قبل اليدين، عشان اليد توصل صح بعد ما يميل الظهر) */
export function nestBody(R, av, C) {
  const N = av.nes, w = N ? N.w : 0; if (!(w > 0.005) || !C || !R.pn) return; const B = R.bones, MB = C.MR.bones, L = av.L, s = N.s, A = N.arm, mine = !!(L.vr && L.vr.on && L.me === av); axes(av, s);
  if (N.car) { if (!mine) { turnW(B.Bip01_Spine1, _q.setFromAxisAngle(_ax, (A ? 0.03 : 0.1) * w)); turnW(B.Bip01_Head, _q.setFromAxisAngle(_ax, (A ? 0.05 : 0.16) * w)); R.clav(w); } return; }
  nestLegs(R, av, s, w);
  if (mine) return;
  turnW(B.Bip01_Spine1, _q.setFromAxisAngle(_up, (A ? TN.my : TN.yaw) * s * w)); turnW(B.Bip01_Spine1, _q.setFromAxisAngle(_ax, (A ? 0.02 : TN.roll) * w)); _r.set(_fw.z, 0, -_fw.x); turnW(B.Bip01_Spine1, _q.setFromAxisAngle(_r, (A ? TN.mp : TN.pit) * w)); turnW(B.Bip01_Neck, _q.setFromAxisAngle(_r, -(A ? TN.mp : TN.pit) * w));
  if (!A) {
    /* راسها على كتفه: مفصل الراس عند كتفه القريب، فوقه بسماكة الكتف ونصف الراس، ثم الراس يميل على الكتف */
    MB['Bip01_' + (s > 0 ? 'R' : 'L') + '_UpperArm'].getWorldPosition(_pt); /* هو داخل النظارة: نبعد شعرها عن عيونه شوي */ const V = L.vr && L.vr.on && L.me === C.mate ? 0.055 : 0; _pt.y += TN.hu - V * 0.6; _pt.addScaledVector(_lat, -TN.ho - V).addScaledVector(_fw, 0.035);
    R.ccdHead(_pt, w, 0.5); turnW(B.Bip01_Head, _q.setFromAxisAngle(_ax, TN.hr * w));
  } else turnW(B.Bip01_Head, _q.setFromAxisAngle(_ax, 0.12 * w));
  R.clav(w);
}
/* الرجلين: القريبة ما تطلع فوق رجل الثاني (كل واحد بنصه)، والركب قريبة من بعض */
function nestLegs(R, av, s, w) {
  const B = R.bones, legs = R.legS || (R.legS = legSet(R)); R.pel.getWorldPosition(_p);
  for (const g of legs) {
    const near = g.sg === s; g.ft.getWorldQuaternion(g.q); g.ft.getWorldPosition(_t); const d = _t.clone().sub(_p).dot(_lat), to = near ? 0.055 : -0.125; _t.addScaledVector(_lat, to - d);
    _pole.copy(_up).addScaledVector(_fw, 0.8).addScaledVector(_lat, near ? 0 : -0.1).normalize(); knee(g, _t, _pole, w); g.ca.getWorldQuaternion(_q); g.ft.quaternion.slerp(_q.invert().multiply(g.q), w); g.ft.updateMatrixWorld(true);
  }
}
export function nestHands(R, av, C) {
  const N = av.nes, w = N ? N.w : 0; if (!(w > 0.005) || !C || !R.pn) return; const B = R.bones, L = av.L, mate = C.mate, s = N.s, A = N.arm, nr = s > 0 ? 'L' : 'R', ot = s > 0 ? 'R' : 'L'; axes(av, s);
  if (N.car) { _pt.set((av.pos.x + mate.pos.x) / 2, 0.665, av.pos.z - 0.2); holdHand(R, nr, A, w, _pole.copy(_lat).multiplyScalar(-0.7).addScaledVector(_up, -1).addScaledVector(_fw, -0.5).normalize()); return; }
  /* يدهم بيد بعض: فوق فخذه القريب (يده اليدّام ما تقطع بطنه) */
  const hp = L.nesS.hp || (L.nesS.hp = new V3());
  if (A) { B['Bip01_' + nr + '_Thigh'].getWorldPosition(_pt).lerp(B['Bip01_' + nr + '_Calf'].getWorldPosition(_b), 0.56); _pt.y += R.V.thick('Bip01_' + nr + '_Thigh') + 0.04; hp.copy(_pt); } else _pt.copy(hp);
  holdHand(R, ot, A, w, _pole.copy(_lat).multiplyScalar(-1).addScaledVector(_up, -0.7).addScaledVector(_fw, -0.35).normalize());
  if (A) {
    /* ذراعه وراها: الكف على عضدها البعيد */
    const sg = SEG_I['Bip01_' + nr + '_UpperArm']; _nd.copy(_lat).addScaledVector(_fw, -TN.nf).normalize(); if (!C.MV.surf(sg, TN.t, _nd, TN.off, _pt)) return;
    _pole.copy(_fw).multiplyScalar(-1).addScaledVector(_up, TN.pu).addScaledVector(_lat, TN.pl).normalize(); R.reach(nr, _pt, _pole, w); R.palm(nr, C, w, true); R.reach(nr, _pt, _pole, w); R.open(nr, C, w); R.curl(nr, C, w, 0.13);
  } else {
    /* يدها القريبة بحضنها */
    B['Bip01_' + nr + '_Thigh'].getWorldPosition(_pt).lerp(B['Bip01_' + nr + '_Calf'].getWorldPosition(_b), 0.38); _pt.y += R.V.thick('Bip01_' + nr + '_Thigh') + 0.02; _pt.addScaledVector(_lat, -0.06);
    _pole.copy(_fw).multiplyScalar(-1).addScaledVector(_up, -0.6).addScaledVector(_lat, -0.15).normalize(); R.reach(nr, _pt, _pole, w); R.lapPalm(nr, w, av.yaw); R.reach(nr, _pt, _pole, w);
  }
}
/* الكفين فوق بعض: كفه تحت وباطنه لفوق، وكفها عليه، والأصابع ملفوفة */
function holdHand(R, sd, A, w, pole) {
  _t.copy(_pt); _t.y += A ? -0.014 : 0.014; _fd.copy(_fw).multiplyScalar(0.75).addScaledVector(_lat, sd === (_lat.dot(_r.set(_fw.z, 0, -_fw.x)) > 0 ? 'L' : 'R') ? 0.3 : 0.75); _fd.y = A ? 0.05 : -0.08; _nd.set(0, A ? 1 : -1, 0);
  for (let i = 0; i < 2; i++) { R.reach(sd, _t, pole, w); orient(R, sd, _fd, _nd, w); } R.reach(sd, _t, pole, w); fist(R, sd, A ? GRIP : GRIP2, w);
}
