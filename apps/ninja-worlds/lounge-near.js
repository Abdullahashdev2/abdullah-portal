/* حركة شخصين جنب بعض: مساحة شخصية (ما أحد يعدّي من داخل الثاني)، ومسك يد بقائد وتابع (ما يدورون حول بعض) */
const wrapA = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
export const HOLD_D = 0.62; /* ماسكين يد: المسافة بين الجسمين وهم جنب بعض (كتف لكتف بدون تداخل) */
export const FLOOR_D = 1.34; /* جالسين بالأرض قدام بعض: السيقان ما تتداخل */

/* كم ياخذ الجسم من مكان بهالاتجاه: قدام وورا ١٧ سم، والجنب ٢٦ سم (الأكتاف واليدين) */
const half = (av, a) => 0.17 + 0.09 * Math.abs(Math.sin(a - av.yaw));
/* أقل مسافة بين مركزين الجسمين بوضعهم الحين (وهم يمشون أكبر شوي: الخطوة تتقدم الجسم) */
export function gapOf(a, b) { const d = Math.atan2(b.pos.x - a.pos.x, b.pos.z - a.pos.z); return half(a, d) + half(b, d) + 0.06 + 0.1 * Math.min(1, Math.max(a.spd || 0, b.spd || 0)); }

/* طريقي يعدّي من عندها: ألف حواليها من الجهة الأقرب (خط يلامس دائرتها)، مو من داخلها.
   d: اتجاه المشي (يتعدّل)، S.sd: الجهة اللي اخترتها (تثبت، فما نتردد يمين ويسار) */
export function steer(a, b, d, gap, S) {
  const rx = b.pos.x - a.pos.x, rz = b.pos.z - a.pos.z, l = Math.hypot(rx, rz); if (l > gap + 0.9 || l < 1e-3) { S.sd = 0; return; }
  const ux = rx / l, uz = rz / l; if (d.x * ux + d.z * uz <= 0) { S.sd = 0; return; }
  const cr = d.x * uz - d.z * ux; if (l * Math.abs(cr) >= gap) return;
  if (!S.sd || Math.abs(cr) > 0.5) S.sd = cr >= 0 ? 1 : -1;
  const sn = Math.min(1, (gap + 0.05) / l), cs = Math.sqrt(1 - sn * sn); d.x = ux * cs + uz * S.sd * sn; d.z = uz * cs - ux * S.sd * sn;
}
/* بعد الخطوة: لو قرّبت أكثر من المسموح نرجّعه للحد (ينزلق حواليها وما يدخل). لو كانوا أصلاً متلاصقين (بعد بوسة) يبتعدون بهدوء.
   px, pz: مكانه قبل الخطوة */
export function keepOut(a, b, gap, px, pz, dt) {
  let x = a.pos.x - b.pos.x, z = a.pos.z - b.pos.z, l = Math.hypot(x, z); if (l >= gap) return false;
  if (l < 1e-3) { x = Math.sin(b.yaw); z = Math.cos(b.yaw); l = 1; }
  const l0 = Math.hypot(px - b.pos.x, pz - b.pos.z), r = l0 >= gap ? gap : Math.min(gap, Math.max(l0, Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z)) + 0.5 * dt);
  a.pos.x = b.pos.x + (x / l) * r; a.pos.z = b.pos.z + (z / l) * r; return true;
}
/* سرعة كل واحد من حركته الفعلية */
export function trackV(av, dt) {
  const v = av._mv || (av._mv = { x: av.pos.x, z: av.pos.z, vx: 0, vz: 0 }); if (dt < 1e-4) return v;
  const vx = (av.pos.x - v.x) / dt, vz = (av.pos.z - v.z) / dt, k = 1 - Math.exp(-14 * dt); v.x = av.pos.x; v.z = av.pos.z;
  if (Math.hypot(vx, vz) > 6) { v.vx = 0; v.vz = 0; } else { v.vx += (vx - v.vx) * k; v.vz += (vz - v.vz) * k; } return v;
}
/* التابع f يلحق مكانه جنب القائد l. يرجع true إذا لازم يتحرك، والنتيجة في O: {x, z اتجاه، want سرعة، yaw وين يطالع جسمه}.
   بعد ما يوقف القائد نكمّل لين نوصل مكاننا (مو نوقف نص الطريق ورا ظهره) */
export function follow(f, l, S, dt, O) {
  /* اتجاه القائد منعّم: لفّة سريعة منه ما ترمي التابع يمين ويسار */
  if (!S.side) S.h = l.yaw; else S.h = wrapA(S.h + wrapA(l.yaw - S.h) * (1 - Math.exp(-4.5 * dt)));
  const lx = Math.cos(S.h), lz = -Math.sin(S.h), sd = (f.pos.x - l.pos.x) * lx + (f.pos.z - l.pos.z) * lz, mv = l.spd > 0.2;
  if (!S.side) S.side = sd >= 0 ? 1 : -1; else if (sd * S.side < -0.14) S.side = -S.side;
  const ex = l.pos.x + lx * S.side * HOLD_D - f.pos.x, ez = l.pos.z + lz * S.side * HOLD_D - f.pos.z, e = Math.hypot(ex, ez);
  /* القائد معطي ظهره للتابع وهم واقفين: بعد لحظة التابع يجي جنبه (اليد ما توصل من ورا الظهر) */
  const away = !mv && Math.abs(wrapA(Math.atan2(f.pos.x - l.pos.x, f.pos.z - l.pos.z) - l.yaw)) > 1.9; S.aw = away ? (S.aw || 0) + dt : 0; if (S.aw > 0.7) { S.aw = 0; S.t = 2.2; }
  if (mv) S.t = 1.8; else S.t = Math.max(0, (S.t || 0) - dt);
  if (!(S.t > 0) || (!mv && e < 0.05)) { S.t = 0; return false; }
  const v = l._mv, vx = (mv && v ? v.vx : 0) + ex * 3.2, vz = (mv && v ? v.vz : 0) + ez * 3.2, w = Math.hypot(vx, vz); if (w < 0.04) return false;
  O.x = vx / w; O.z = vz / w; O.want = Math.min(3.8, w);
  /* جسمه مع اتجاه القائد، وما يلف لوجهة مشيه إلا إذا كان بعيد فعلاً */
  const k = Math.max(0, Math.min(1, (e - 0.45) / 0.5)); O.yaw = S.h + wrapA(Math.atan2(vx, vz) - S.h) * k; return true;
}
