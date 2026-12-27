/* =====================================================================
   🤍 «اللمسة»: تضغط على مكان بجسم شريكك (أو رفيقة القصة) ويدك توصل له فعلاً
   - الأماكن: الشعر، الخد، الكتف، الظهر (من ورا)، واليد (تطلب مسكة يد)
   - كلها لمسات حنونة بس (ما فيه أماكن ثانية)
   - اليد توصل لنفس النقطة على الجسم الحقيقي (الهيكل المخفي يمد يده، والجسم الحقيقي يلحق كفّه)
   - الثاني يشوفها بنفس اللحظة (رسالة صغيرة: المكان والجهة بس)، ويبتسم ويميل راسه
   ===================================================================== */
import * as THREE from 'three';

export const ZONES = ['hair', 'cheek', 'shoulder', 'back'];
export const ZONE_N = { hair: 'شعرك', cheek: 'خدّك', shoulder: 'كتفك', back: 'ظهرك' };
const DUR = { hair: 3.0, cheek: 2.6, shoulder: 2.2, back: 2.6, tuck: 2.6 };
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _f = new THREE.Vector3(), _l = new THREE.Vector3(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function cleanTouch(d) {
  if (!d || typeof d !== 'object' || !ZONES.includes(d.z)) return null;
  return { z: d.z, s: d.s === 'L' ? 'L' : 'R' };
}
export function startTouch(av, z, s) { av.touch = { z, s, t: 0, d: DUR[z] || 2.4, w: 0 }; }
export function tickTouch(av, dt) {
  const T = av.touch; if (!T) return;
  T.t += dt; T.w = sst(0, 0.45, T.t) * (1 - sst(T.d - 0.55, T.d, T.t));
  if (T.t >= T.d) av.touch = null;
}
const bw = (av, n, out) => { const R = av.real && av.real.bones; const b = R && R['Bip01_' + n]; if (!b) return null; return b.getWorldPosition(out); };
/* نقطة المكان على جسمها (عالمي). side = جهة اللي يلمس بالنسبة لها */
export function zonePoint(mate, z, toward, t, out) {
  const y = mate.yaw; _f.set(Math.sin(y), 0, Math.cos(y)); _l.set(Math.cos(y), 0, -Math.sin(y));
  const sg = toward >= 0 ? 1 : -1;
  if (!bw(mate, 'Head', _a)) { mate.h.head.getWorldPosition(_a); _a.y -= 0.06; }
  /* تسوية الشعر ورا الأذن (لنفسها): الجهة sg = يدها */
  if (z === 'tuck') { const u = sst(0.2, 1.3, t); return out.copy(_a).addScaledVector(_f, 0.07 - 0.085 * u).addScaledVector(_l, sg * (0.085 + 0.015 * u)).setY(_a.y + 0.03 + 0.02 * u); }
  if (z === 'hair') return out.copy(_a).addScaledVector(_f, -0.04 + 0.028 * Math.sin(t * 2.6)).addScaledVector(_l, sg * 0.075).setY(_a.y + 0.125 + 0.02 * Math.sin(t * 5.2));
  if (z === 'cheek') return out.copy(_a).addScaledVector(_f, 0.055).addScaledVector(_l, sg * 0.07).setY(_a.y + 0.045);
  if (z === 'shoulder') { if (!bw(mate, (sg > 0 ? 'L' : 'R') + '_UpperArm', out)) { mate.h.chest.getWorldPosition(out); out.addScaledVector(_l, sg * 0.17); } out.y += 0.06; return out.addScaledVector(_f, -0.01); }
  if (z === 'back') { if (!bw(mate, 'Spine2', out)) mate.h.chest.getWorldPosition(out); return out.addScaledVector(_f, -0.13 - 0.01 * Math.sin(t * 3)).addScaledVector(_l, sg * 0.03 * Math.sin(t * 2.2)); }
  return null;
}
/* أي يد: اللي بجهتها */
export function touchSide(me, mate) { const y = me.yaw, lx = Math.cos(y), lz = -Math.sin(y); return (mate.pos.x - me.pos.x) * lx + (mate.pos.z - me.pos.z) * lz >= 0 ? 'L' : 'R'; }
/* جهة اللي يلمس بالنسبة لها (+ يسارها) */
export function towardOf(mate, me) { const y = mate.yaw; return (me.pos.x - mate.pos.x) * Math.cos(y) - (me.pos.z - mate.pos.z) * Math.sin(y); }

/* وين ضغطت؟ نقرب نقطة على الشاشة (لين ٤٨ بكسل) */
export function pickZone(cam, rect, x, y, mate, me) {
  if (!mate || !mate.real) return null;
  const tw = towardOf(mate, me), out = [];
  const cf = cam.getWorldDirection(_c), fy = mate.yaw, back = cf.x * Math.sin(fy) + cf.z * Math.cos(fy) > 0.25;
  const add = (k, P, s) => { if (!P) return; _p.copy(P).project(cam); if (_p.z > 1) return; const sx = rect.left + (_p.x + 1) / 2 * rect.width, sy = rect.top + (1 - _p.y) / 2 * rect.height; out.push({ k, s, d: Math.hypot(sx - x, sy - y) }); };
  add('hair', zonePoint(mate, 'hair', tw, 0, new THREE.Vector3()));
  for (const sg of [1, -1]) {
    if (!back) add('cheek', zonePoint(mate, 'cheek', sg, 0, new THREE.Vector3()), sg);
    add('shoulder', zonePoint(mate, 'shoulder', sg, 0, new THREE.Vector3()), sg);
    const hb = mate.real.bones['Bip01_' + (sg > 0 ? 'L' : 'R') + '_Hand']; if (hb) add('hand', hb.getWorldPosition(new THREE.Vector3()), sg);
  }
  if (back) add('back', zonePoint(mate, 'back', tw, 0, new THREE.Vector3()));
  out.sort((a, b) => a.d - b.d);
  return out[0] && out[0].d < 48 ? out[0] : null;
}
