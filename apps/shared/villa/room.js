/* هندسة الفيلا للحركة: الجدران بارتفاعها (الكاميرا ما تدخل جدار)، الطريق بين أي نقطتين من الأبواب، والصوت حسب مكانك */
import { SOLID, BOUNDS, SITES, zoneOf } from './villa.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* [x0,x1,z0,z1,y0,y1]: الأشياء الطويلة بس. الزجاج مو منها (تشوف من وراه) */
const WALL = [
  [8.98, 9.32, -6.3, -4.87, 0, 4.3], [8.98, 9.32, -3.43, 8.3, 0, 4.3], [8.98, 9.32, -4.9, -3.4, 2.5, 4.3], [-9.5, -9, -6.3, 8.3, 0, 4.3], [-9, 9, 8, 8.5, 0, 4.3], [8.35, 9, -0.95, 3.15, 0, 4.3], [-9, -8.62, -5.55, -2.15, 0, 3.3],
  [2.45, 9, 7.6, 8, 0, 2.35], [8.35, 9, 4.85, 8, 0, 2.35], [-9.3, 9.3, -7.5, 8.3, 4.3, 4.7], [16.28, 16.7, -6.3, 1.6, 0, 3.1], [9.3, 16.3, 1.55, 2, 0, 3.1], [9.3, 16.3, -7.5, 1.6, 3.1, 3.3],
];
/* من a إلى b: كم نقطع (٠..١) قبل أول جدار */
export function cast(a, b, r = 0.18) {
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z; let T = 1;
  for (const w of WALL) {
    const x0 = w[0] - r, x1 = w[1] + r, z0 = w[2] - r, z1 = w[3] + r, y0 = w[4] - r, y1 = w[5] + r; if (a.x > x0 && a.x < x1 && a.z > z0 && a.z < z1 && a.y > y0 && a.y < y1) continue;
    let lo = 0, hi = T, ok = true;
    for (const [o, d, p, q] of [[a.x, dx, x0, x1], [a.y, dy, y0, y1], [a.z, dz, z0, z1]]) { if (Math.abs(d) < 1e-7) { if (o < p || o > q) { ok = false; break; } continue; } let t0 = (p - o) / d, t1 = (q - o) / d; if (t0 > t1) { const t = t0; t0 = t1; t1 = t; } if (t0 > lo) lo = t0; if (t1 < hi) hi = t1; if (lo > hi) { ok = false; break; } }
    if (ok && lo > 0) T = Math.min(T, lo);
  }
  return T;
}
/* كاميرا من ورا الشخص: تنزلق مع الجدار وتبقى داخل نفس الغرفة، وبعدها ما تقطع أي جدار */
export function camFit(at, c) {
  const z = zoneOf(at.x, at.z);
  if (z === 'G') { c.x = clamp(c.x, -8.7, 8.7); c.z = Math.min(c.z, 7.7); if (c.z > -7.7) c.y = Math.min(c.y, 4.08); }
  else if (z === 'B') { c.x = clamp(c.x, 9.55, 16.02); c.z = Math.min(c.z, 1.3); if (c.z > -7.7) c.y = Math.min(c.y, 2.88); }
  else { c.x = clamp(c.x, -16, 21); c.z = Math.min(c.z, -6.4); if (c.z > -7.8) c.y = Math.min(c.y, c.x > 9.3 ? 2.9 : 4.08); }
  const t = cast(at, c); if (t < 1) { c.x = at.x + (c.x - at.x) * t; c.y = at.y + (c.y - at.y) * t; c.z = at.z + (c.z - at.z) * t; } return c;
}
/* ===== الطريق ===== */
const seg = (ax, az, bx, bz, r, SL = SOLID) => {
  const dx = bx - ax, dz = bz - az;
  for (const s of SL) {
    const x0 = s[0] - r, x1 = s[1] + r, z0 = s[2] - r, z1 = s[3] + r; let lo = 0, hi = 1;
    if (Math.abs(dx) < 1e-7) { if (ax <= x0 || ax >= x1) continue; } else { let a = (x0 - ax) / dx, b = (x1 - ax) / dx; if (a > b) { const t = a; a = b; b = t; } lo = Math.max(lo, a); hi = Math.min(hi, b); }
    if (Math.abs(dz) < 1e-7) { if (az <= z0 || az >= z1) continue; } else { let a = (z0 - az) / dz, b = (z1 - az) / dz; if (a > b) { const t = a; a = b; b = t; } lo = Math.max(lo, a); hi = Math.min(hi, b); }
    if (hi - lo > 1e-6) return false;
  }
  return true;
};
/* طريق مستقيم فاضي؟ */
export const clear = (ax, az, bx, bz, r = 0.22) => seg(ax, az, bx, bz, r);
/* شبكة المشي لكل مكان (تنبني مرة): الفيلا، الشاطئ */
const CS = 0.2, NAV = new Map();
function nav(Q) { const key = Q || 0, had = NAV.get(key); if (had) return had; const B = Q ? Q.bounds : BOUNDS, SL = Q ? Q.solid : SOLID, W = Math.ceil((B[1] - B[0]) / CS) + 1, H = Math.ceil((B[3] - B[2]) / CS) + 1, N = W * H, cx = (i) => B[0] + (i % W) * CS, cz = (i) => B[2] + ((i / W) | 0) * CS, G = new Uint8Array(N), r = 0.3; for (let i = 0; i < N; i++) { const x = cx(i), z = cz(i); for (const s of SL) if (x > s[0] - r && x < s[1] + r && z > s[2] - r && z < s[3] + r) { G[i] = 1; break; } } const o = { B, SL, W, H, N, cx, cz, G }; NAV.set(key, o); return o; }
function cell(x, z, M) {
  const { B, W, H, cx, cz, G: g } = M, i = clamp(Math.round((x - B[0]) / CS), 0, W - 1), j = clamp(Math.round((z - B[2]) / CS), 0, H - 1); let b = -1, bd = 1e9;
  for (let q = 0; q < 12; q++) { for (let v = -q; v <= q; v++) for (let u = -q; u <= q; u++) { if (Math.max(Math.abs(u), Math.abs(v)) !== q) continue; const a = i + u, c = j + v; if (a < 0 || c < 0 || a >= W || c >= H || g[c * W + a]) continue; const k = c * W + a, d = (cx(k) - x) ** 2 + (cz(k) - z) ** 2; if (d < bd) { bd = d; b = k; } } if (b >= 0) return b; }
  return -1;
}
/* نقاط المرور من a إلى b (آخرها b). فاضية = ما فيه طريق */
export function route(ax, az, bx, bz, Q = null) {
  const M = nav(Q), { SL, W, H, N, cx, cz, G: g } = M; if (seg(ax, az, bx, bz, 0.22, SL)) return [[bx, bz]]; const A = cell(ax, az, M), B = cell(bx, bz, M); if (A < 0 || B < 0) return [];
  const gs = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), done = new Uint8Array(N), hp = [], ex = B % W, ez = (B / W) | 0; gs[A] = 0;
  const hh = (i) => { const a = Math.abs((i % W) - ex), b = Math.abs(((i / W) | 0) - ez); return Math.max(a, b) + 0.414 * Math.min(a, b); };
  const put = (i, f) => { let k = hp.length; hp.push([f, i]); while (k) { const p = (k - 1) >> 1; if (hp[p][0] <= hp[k][0]) break; const t = hp[p]; hp[p] = hp[k]; hp[k] = t; k = p; } };
  const pop = () => { const r = hp[0], l = hp.pop(); if (hp.length) { hp[0] = l; let k = 0; for (;;) { const a = 2 * k + 1, b = a + 1; let m = k; if (a < hp.length && hp[a][0] < hp[m][0]) m = a; if (b < hp.length && hp[b][0] < hp[m][0]) m = b; if (m === k) break; const t = hp[m]; hp[m] = hp[k]; hp[k] = t; k = m; } } return r[1]; };
  put(A, hh(A)); let ok = false;
  while (hp.length) { const i = pop(); if (i === B) { ok = true; break; } if (done[i]) continue; done[i] = 1; const x = i % W, z = (i / W) | 0; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { if (!u && !v) continue; const a = x + u, c = z + v; if (a < 0 || c < 0 || a >= W || c >= H) continue; const k = c * W + a; if (g[k] || done[k] || (u && v && (g[z * W + a] || g[c * W + x]))) continue; const n = gs[i] + (u && v ? 1.414 : 1); if (n < gs[k]) { gs[k] = n; from[k] = i; put(k, n + hh(k)); } } }
  if (!ok) return []; const P = [[bx, bz]]; for (let i = B; i >= 0; i = from[i]) P.unshift([cx(i), cz(i)]);
  const out = []; let px = ax, pz = az, i = 0; while (i < P.length) { let j = P.length - 1; while (j > i && !seg(px, pz, P[j][0], P[j][1], 0.26, SL)) j--; out.push(P[j]); px = P[j][0]; pz = P[j][1]; i = j + 1; } return out;
}
/* لكل شخص: النقطة الجاية بطريقه لمكان بعيد (يحسب مرة، ويعيد إذا تغيّر المكان) */
export class Way {
  constructor(Q = null) { this.Q = Q; this.SL = Q ? Q.solid : SOLID; this.p = null; this.o = { x: 0, z: 0, last: true }; this.at = 0; this.tx = this.tz = 1e9; }
  to(x, z, tx, tz) {
    const o = this.o; if (seg(x, z, tx, tz, 0.22, this.SL)) { this.p = null; o.x = tx; o.z = tz; o.last = true; return o; }
    const now = performance.now(); if (!this.p || (Math.hypot(tx - this.tx, tz - this.tz) > 0.3 && now - this.at > 250) || now - this.at > 2500) { this.p = route(x, z, tx, tz, this.Q); this.tx = tx; this.tz = tz; this.at = now; }
    const P = this.p; while (P.length > 1 && (Math.hypot(P[0][0] - x, P[0][1] - z) < 0.16 || seg(x, z, P[1][0], P[1][1], 0.235, this.SL))) P.shift();
    o.last = P.length < 2; if (P.length) { o.x = P[0][0]; o.z = P[0][1]; } else { o.x = tx; o.z = tz; } return o;
  }
}
/* ===== الصوت حسب مكانك: برّا البحر قريب، وداخل مكتوم، والنار تسمعها من جهتها ===== */
const FIRE = [[8.66, 1.1], [8.5, -13]], S = { sea: 0, in: false, fire: 0, pan: 0 };
export function near(p, h, site) {
  const Q = SITES[site], sh = Q && Q.shore, out = sh || zoneOf(p.x, p.z) === 'T'; let f = 0, pan = 0; for (const q of sh ? Q.fl : FIRE) { const x = q[0], y = sh ? q[2] : q[1], d = Math.hypot(x - p.x, y - p.z), v = Math.max(0, 1 - d / 7); if (v > f) { f = v; pan = -Math.sin(Math.atan2(x - p.x, y - p.z) - h); } }
  S.sea = sh ? 0.62 + 0.38 * clamp((3 - p.z) / 9, 0, 1) : out ? 0.55 + 0.45 * clamp((-p.z - 6) / 9, 0, 1) : 0.5; S.in = !out; S.fire = f * f; S.pan = pan; return S;
}
