/* 🚗 مولّد السيارات المشترك (النقلة النوعية للسيارات، ديسمبر ٢٠٢٦)
   تصاميم أصلية (بدون أي علامة تجارية): جسم ناعم مبني من مقاطع على طول السيارة، فتحات عجلات حقيقية،
   زجاج بأعمدة، أنوار وشبك ولوحات، مرايات ومقابض وخطوط أبواب، وعجلات بجنوط وإطارات.
   يطلّع مثلثات لكل خامة (paint, glass, chrome, dark, under, seam, plate, rubber, alloy, head, tail, sirenB, sirenR)
   ويستخدمه «عالم العوالم» (three.js) و«رحّال» (WebGL خاص). المحور: x يمين، y فوق، z قدّام. بالمتر.
   ملف عادي (مو موديول) عشان يشتغل بالاثنين: يحط globalThis.CarGen */
(function () {
  'use strict';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const spow = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
  const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

  /* ---------- أنواع السيارات (مقاسات حقيقية تقريباً) ----------
     L/W: نص الطول/العرض، wr: نص قطر العجلة، ax: محاور العجلات (z)، cl: ارتفاع أسفل الجسم،
     top: خط أعلى الجسم (غطا المكينة ← خط الشبابيك ← الشنطة) نقاط [z, y]، roof: السقف،
     zA: أسفل الزجاج الأمامي، zB: بداية السقف، zC: نهاية السقف، zD: أسفل الزجاج الخلفي،
     sq: تربيع المقطع (أكبر = أكثر تربيع)، tum: ميلان الجوانب للداخل فوق، rc: تدوير الزوايا من فوق */
  const KINDS = {
    family: { L: 2.42, W: 0.93, wr: 0.335, ax: [1.44, -1.4], cl: 0.17, top: [[2.42, 0.72], [2.05, 0.81], [0.8, 0.92], [-1.42, 0.98], [-2.25, 0.97], [-2.42, 0.88]], roof: 1.45, zA: 0.8, zB: 0.04, zC: -0.8, zD: -1.42, sq: 4.2, tum: 0.1, rc: 0.28, tumC: 0.17, grille: 'chrome', lights: 'pair', doors: 4, spokes: 5, tw: 0.23, trim: true },
    luxsuv: { L: 2.55, W: 1.01, wr: 0.4, ax: [1.52, -1.46], cl: 0.25, top: [[2.55, 1.05], [2.3, 1.13], [1.05, 1.19], [-2.3, 1.22], [-2.55, 1.16]], roof: 1.98, zA: 1.05, zB: 0.55, zC: -2.12, zD: -2.36, sq: 6.5, tum: 0.06, rc: 0.2, tumC: 0.1, grille: 'big', lights: 'pair', doors: 4, spokes: 6, tw: 0.28, clad: true, rails: true, trim: true },
    pickup: { L: 2.65, W: 0.98, wr: 0.39, ax: [1.62, -1.56], cl: 0.26, top: [[2.65, 1.04], [2.4, 1.12], [1.05, 1.16], [-2.5, 1.2], [-2.65, 1.18]], roof: 1.86, zA: 1.05, zB: 0.55, zC: -0.22, zD: -0.34, sq: 6.5, tum: 0.06, rc: 0.18, tumC: 0.1, grille: 'big', lights: 'pair', doors: 4, spokes: 6, tw: 0.28, clad: true, bed: true },
    hatch: { L: 1.95, W: 0.86, wr: 0.31, ax: [1.2, -1.2], cl: 0.15, top: [[1.95, 0.68], [1.7, 0.77], [0.62, 0.88], [-1.85, 0.95], [-1.95, 0.9]], roof: 1.5, zA: 0.62, zB: -0.06, zC: -1.52, zD: -1.9, sq: 4, tum: 0.1, rc: 0.26, tumC: 0.15, grille: 'small', lights: 'pair', doors: 4, spokes: 5, tw: 0.2, roofSpoiler: true },
    ev: { L: 2.45, W: 0.95, wr: 0.345, ax: [1.45, -1.45], cl: 0.15, top: [[2.45, 0.64], [2.15, 0.74], [0.92, 0.87], [-1.75, 0.96], [-2.3, 0.95], [-2.45, 0.87]], roof: 1.44, zA: 0.92, zB: 0.0, zC: -0.85, zD: -1.78, sq: 3.6, tum: 0.11, rc: 0.32, tumC: 0.18, grille: 'none', lights: 'bar', doors: 4, spokes: 10, tw: 0.24, glassRoof: true },
    crossover: { L: 2.25, W: 0.94, wr: 0.36, ax: [1.36, -1.34], cl: 0.2, top: [[2.25, 0.86], [2.0, 0.96], [0.86, 1.02], [-1.95, 1.07], [-2.25, 1.0]], roof: 1.7, zA: 0.86, zB: 0.28, zC: -1.65, zD: -2.0, sq: 5, tum: 0.08, rc: 0.26, tumC: 0.14, grille: 'small', lights: 'pair', doors: 4, spokes: 5, tw: 0.25, clad: true, rails: true, roofSpoiler: true },
    sport: { L: 2.3, W: 0.98, wr: 0.34, ax: [1.36, -1.34], cl: 0.12, top: [[2.3, 0.5], [2.0, 0.6], [0.52, 0.76], [-1.5, 0.86], [-2.3, 0.82]], roof: 1.15, zA: 0.5, zB: -0.25, zC: -0.75, zD: -1.6, sq: 3.6, tum: 0.13, rc: 0.34, rs: 0.11, tumC: 0.2, grille: 'intake', lights: 'slim', doors: 2, spokes: 5, tw: 0.28, rimK: 0.74, spoiler: true, exhaust: true },
  };
  KINDS.police = Object.assign({}, KINDS.family, { police: true, grille: 'small' });
  const COL = {
    paint: [1, 1, 1], glass: [1, 1, 1], chrome: [0.92, 0.93, 0.95], dark: [0.07, 0.07, 0.08], under: [0.035, 0.035, 0.04], seam: [0.02, 0.02, 0.025],
    plate: [0.94, 0.94, 0.9], rubber: [0.06, 0.06, 0.065], alloy: [0.52, 0.54, 0.57], head: [1, 0.97, 0.88], tail: [1, 0.07, 0.05], sirenB: [0.15, 0.35, 1], sirenR: [1, 0.12, 0.1],
  };

  function Out() {
    const mats = {};
    const get = (m) => mats[m] || (mats[m] = { p: [], n: [], c: [] });
    return {
      mats,
      tri(m, a, b, c, na, nb, nc, col) {
        if (!m) return; const g = get(m), cl = col || COL[m];
        g.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
        g.n.push(na[0], na[1], na[2], nb[0], nb[1], nb[2], nc[0], nc[1], nc[2]);
        for (let i = 0; i < 3; i++) g.c.push(cl[0], cl[1], cl[2]);
      },
      /* مربع بنورمالات ناعمة: يختار ترتيب المثلثات حسب النورمال */
      quad(m, a, b, c, d, na, nb, nc, nd, col) {
        const f = cross(sub(b, a), sub(d, a)), avg = [na[0] + nb[0] + nc[0] + nd[0], na[1] + nb[1] + nc[1] + nd[1], na[2] + nb[2] + nc[2] + nd[2]];
        if (dot(f, avg) >= 0) { this.tri(m, a, b, c, na, nb, nc, col); this.tri(m, a, c, d, na, nc, nd, col); }
        else { this.tri(m, a, c, b, na, nc, nb, col); this.tri(m, a, d, c, na, nd, nc, col); }
      },
      flatQuad(m, a, b, c, d, nrm, col) { this.quad(m, a, b, c, d, nrm, nrm, nrm, nrm, col); },
      box(m, cx, cy, cz, sx, sy, sz, col, ry = 0) {
        const hx = sx / 2, hy = sy / 2, hz = sz / 2, cs = Math.cos(ry), sn = Math.sin(ry);
        const P = (x, y, z) => [cx + x * cs + z * sn, cy + y, cz - x * sn + z * cs], R = (x, y, z) => [x * cs + z * sn, y, -x * sn + z * cs];
        const F = [[[1, 0, 0], [hx, -hy, -hz], [hx, -hy, hz], [hx, hy, hz], [hx, hy, -hz]], [[-1, 0, 0], [-hx, -hy, hz], [-hx, -hy, -hz], [-hx, hy, -hz], [-hx, hy, hz]],
          [[0, 1, 0], [-hx, hy, -hz], [hx, hy, -hz], [hx, hy, hz], [-hx, hy, hz]], [[0, -1, 0], [-hx, -hy, hz], [hx, -hy, hz], [hx, -hy, -hz], [-hx, -hy, -hz]],
          [[0, 0, 1], [hx, -hy, hz], [-hx, -hy, hz], [-hx, hy, hz], [hx, hy, hz]], [[0, 0, -1], [-hx, -hy, -hz], [hx, -hy, -hz], [hx, hy, -hz], [-hx, hy, -hz]]];
        for (const [n, a, b, c, d] of F) this.flatQuad(m, P(...a), P(...b), P(...c), P(...d), R(...n), col);
      },
      /* شبكة سطح (صفوف × أعمدة) بنورمالات ناعمة. out(i,j) يعطي نقطة مرجع «داخل» عشان النورمال يطلع لبرّا */
      grid(rows, matOf, inside, closed, colOf) {
        const R = rows.length, C = rows[0].length, N = [];
        for (let i = 0; i < R; i++) {
          N.push([]);
          for (let j = 0; j < C; j++) {
            const jp = closed ? (j + 1) % C : Math.min(C - 1, j + 1), jm = closed ? (j - 1 + C) % C : Math.max(0, j - 1);
            const ip = Math.min(R - 1, i + 1), im = Math.max(0, i - 1);
            let t1 = sub(rows[i][jp], rows[i][jm]), t2 = sub(rows[ip][j], rows[im][j]);
            if (Math.hypot(...t1) < 1e-6) t1 = sub(rows[ip][jp], rows[im][jm]);
            if (Math.hypot(...t2) < 1e-6) t2 = [0, 0, 1];
            let n = norm(cross(t1, t2)); const o = sub(rows[i][j], inside(i, j)); if (dot(n, o) < 0) n = [-n[0], -n[1], -n[2]];
            N[i].push(n);
          }
        }
        for (let i = 0; i < R - 1; i++) for (let j = 0; j < (closed ? C : C - 1); j++) {
          const j2 = (j + 1) % C, a = rows[i][j], b = rows[i][j2], c = rows[i + 1][j2], d = rows[i + 1][j];
          const m = matOf(i, j, [(a[0] + b[0] + c[0] + d[0]) / 4, (a[1] + b[1] + c[1] + d[1]) / 4, (a[2] + b[2] + c[2] + d[2]) / 4]);
          if (!m) continue;
          this.quad(m, a, b, c, d, N[i][j], N[i][j2], N[i + 1][j2], N[i + 1][j], colOf && colOf(i, j, m));
        }
      },
    };
  }

  /* خط أعلى الجسم: نقاط ونعومة */
  function profile(pts) {
    const P = pts.slice().sort((a, b) => a[0] - b[0]);
    const lin = (z) => { if (z <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (z <= P[i][0]) { const t = (z - P[i - 1][0]) / (P[i][0] - P[i - 1][0]); return lerp(P[i - 1][1], P[i][1], t); } return P[P.length - 1][1]; };
    return (z) => (lin(z - 0.24) + lin(z - 0.12) * 2 + lin(z) * 3 + lin(z + 0.12) * 2 + lin(z + 0.24)) / 9;
  }

  /* يلقى السطح الخارجي على امتداد محور (عشان الأنوار والشبك والخطوط تلتصق بالجسم بالضبط) */
  function Hitter(mats, keys) {
    const T = [];
    for (const k of keys) { const g = mats[k]; if (!g) continue; for (let i = 0; i < g.p.length; i += 9) T.push([g.p.slice(i, i + 9), g.n.slice(i, i + 9)]); }
    const AX = { z: [0, 1, 2], x: [2, 1, 0], y: [0, 2, 1] }, CELL = 0.05, bins = {};
    const binFor = (ax) => {
      if (bins[ax]) return bins[ax];
      const [iu, iv] = AX[ax], B = new Map();
      T.forEach((t, ti) => {
        const p = t[0]; let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
        for (let k = 0; k < 3; k++) { const u = p[k * 3 + iu], v = p[k * 3 + iv]; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
        for (let a = Math.floor(u0 / CELL); a <= Math.floor(u1 / CELL); a++) for (let b = Math.floor(v0 / CELL); b <= Math.floor(v1 / CELL); b++) { const key = a * 100003 + b; let l = B.get(key); if (!l) B.set(key, (l = [])); l.push(ti); }
      });
      return (bins[ax] = B);
    };
    return (ax, sgn, u, v) => {
      const [iu, iv, iw] = AX[ax], l = binFor(ax).get(Math.floor(u / CELL) * 100003 + Math.floor(v / CELL));
      if (!l) return null;
      let best = null;
      for (const ti of l) {
        const [p, n] = T[ti], x1 = p[iu], y1 = p[iv], x2 = p[3 + iu], y2 = p[3 + iv], x3 = p[6 + iu], y3 = p[6 + iv];
        const d = (y2 - y3) * (x1 - x3) + (x3 - x2) * (y1 - y3); if (Math.abs(d) < 1e-12) continue;
        const a = ((y2 - y3) * (u - x3) + (x3 - x2) * (v - y3)) / d, b = ((y3 - y1) * (u - x3) + (x1 - x3) * (v - y3)) / d, c = 1 - a - b;
        if (a < -1e-6 || b < -1e-6 || c < -1e-6) continue;
        const w = a * p[iw] + b * p[3 + iw] + c * p[6 + iw];
        if (!best || (sgn > 0 ? w > best.w : w < best.w)) best = { w, n: norm([a * n[0] + b * n[3] + c * n[6], a * n[1] + b * n[4] + c * n[7], a * n[2] + b * n[5] + c * n[8]]) };
      }
      if (!best) return null;
      const P = [0, 0, 0]; P[iu] = u; P[iv] = v; P[iw] = best.w; return { p: P, n: best.n };
    };
  }

  function build(kind, opt = {}) {
    const K = KINDS[kind] || KINDS.family, lod = opt.lod || 0, O = Out();
    const { L, W, wr, cl } = K, yTop = profile(K.top), RS = K.rs || 0.085;
    const tw = K.tw, rimR = wr * (K.rimK || 0.66), ra = wr + 0.065;
    const DK = [0.1, 0.1, 0.11];
    /* المقطع عند كل z: العرض، أعلى، أسفل (مع فتحات العجلات) */
    const sec = (z) => {
      const az = Math.abs(z), u = clamp((az - (L - K.rc)) / K.rc, 0, 1), k = Math.sqrt(Math.max(0, 1 - u * u));
      const w = W - K.rc * (1 - k), yt = yTop(z) - 0.045 * (1 - k);
      let yb = cl + Math.max(0, az - (L - 0.45)) * 0.2 + 0.04 * (1 - k);
      let ytt = yt;
      for (const a of K.ax) { const d = z - a; if (Math.abs(d) < ra) yb = Math.max(yb, wr + Math.sqrt(ra * ra - d * d)); const need = wr + ra + 0.08, t = clamp((ra + 0.35 - Math.abs(d)) / 0.4, 0, 1), f = t * t * (3 - 2 * t); if (need > ytt) ytt = Math.max(ytt, yt + (need - yt) * f); }
      /* الرفرف يرتفع فوق العجلة لو الكبوت واطي (مثل السيارات الرياضية) */
      return { w, yt: Math.max(ytt, yb + 0.075), yb };
    };
    /* نص المقطع (يمين): قاع ← زاوية تحت ← جنب منفوخ شوي ← كتف ← سقف الجسم بانحناء بسيط */
    const halfF = (s) => {
      const h = s.yt - s.yb, rB = Math.min(0.06, h * 0.25, s.w * 0.3), rS = Math.min(RS, h * 0.42, s.w * 0.4), dx = K.tum * 0.45 * Math.min(1, h / 0.5);
      const P = [[0, s.yb, 'bot'], [(s.w - rB) * 0.5, s.yb, 'bot'], [s.w - rB, s.yb, 'bot']];
      for (const a of [30, 60, 90]) { const r = (a * Math.PI) / 180; P.push([s.w - rB + rB * Math.sin(r), s.yb + rB - rB * Math.cos(r), 'bc']); }
      const y0 = s.yb + rB, y1 = s.yt - rS, xs = s.w - dx;
      for (const t of [0.25, 0.5, 0.75, 1]) P.push([lerp(s.w, xs, t * t) + 0.016 * Math.sin(Math.PI * t) * Math.min(1, h / 0.5), lerp(y0, y1, t), 'side']);
      for (const a of [22.5, 45, 67.5, 90]) { const r = (a * Math.PI) / 180; P.push([xs - rS + rS * Math.cos(r), y1 + rS * Math.sin(r), 'sh']); }
      const xt = xs - rS, cr = Math.min(0.02, h * 0.06);
      for (const f of [0.66, 0.33, 0]) P.push([xt * f, s.yt + cr * (1 - f * f), 'top']);
      return P;
    };
    const KEEP2 = [0, 2, 5, 7, 9, 11, 13, 16], half = (s) => (lod === 2 ? halfF(s).filter((_, i) => KEEP2.includes(i)) : halfF(s));
    const ring = (s, z) => { const P = half(s); return P.map(([x, y]) => [x, y, z]).concat(P.slice(1, -1).reverse().map(([x, y]) => [-x, y, z])); };
    const PART = (() => { const P = half(sec(0)).map((p) => p[2]); return P.concat(P.slice(1, -1).reverse()); })();
    /* قاعدة الزجاج على الكتف */
    const base = (z) => { const s = sec(z), P = halfF(s), q = P[P.length - 6]; return { x: q[0] - 0.004, y: q[1] - 0.004, s }; };
    const belt = (z) => base(z).y;

    /* ---------- عينات z (أكثف عند الأطراف والفتحات) ---------- */
    const Z = new Set(), step = lod === 2 ? 0.45 : lod ? 0.2 : 0.1;
    for (let z = -L; z <= L + 1e-6; z += step) Z.add(+z.toFixed(4));
    for (const s of [-1, 1]) for (let u = 0; u <= 1.0001; u += lod === 2 ? 0.5 : lod ? 0.25 : 0.125) Z.add(+(s * (L - K.rc + K.rc * u)).toFixed(4));
    for (const a of K.ax) { for (const d of [-ra - 0.004, -ra + 0.002, ra - 0.002, ra + 0.004]) Z.add(+(a + d).toFixed(4)); for (let u = -1; u <= 1.001; u += lod === 2 ? 1 : lod ? 0.34 : 0.17) Z.add(+(a + u * ra * 0.97).toFixed(4)); }
    const zs = [...Z].filter((z) => z >= -L && z <= L).sort((a, b) => a - b).filter((z, i, A) => i === 0 || z - A[i - 1] > 0.006);
    const rows = zs.map((z) => ring(sec(z), z)), NRg = rows[0].length;
    const bedIn = (x, z) => K.bed && z < K.zD - 0.06 && z > -L + 0.12 && Math.abs(x) < W - 0.1;
    const tone = (x, y, z) => (K.police && z < K.zA + 0.05 && z > K.zC - 0.1 && y < belt(z) - 0.01 ? null : K.police ? DK : null);
    O.grid(rows, (i, j, c) => {
      const s = sec(c[2]), p1 = PART[j], p2 = PART[(j + 1) % NRg];
      if (p1 === 'bot' && p2 === 'bot') return 'under';
      if (bedIn(c[0], c[2]) && (p1 === 'top' || p2 === 'top' || (p1 === 'sh' && p2 === 'sh' && Math.abs(c[0]) < W - 0.1))) return null;
      if (K.clad && c[1] < s.yb + 0.15) return 'dark';
      return 'paint';
    }, (i) => [0, (sec(zs[i]).yt + sec(zs[i]).yb) / 2, zs[i]], true, (i, j, m) => (m === 'paint' ? tone(rows[i][j][0], rows[i][j][1], rows[i][j][2]) : null));

    /* ---------- الوجه الأمامي والخلفي ---------- */
    const capS = {};
    for (const sgn of [1, -1]) {
      const z0 = sgn * L, s = sec(z0), rg = rows[sgn > 0 ? rows.length - 1 : 0], mid = (s.yt + s.yb) / 2, bul = sgn > 0 ? 0.035 : 0.03, SC = lod === 2 ? [1, 0] : lod ? [1, 0.6, 0.25, 0] : [1, 0.85, 0.65, 0.42, 0.2, 0];
      const cap = SC.map((k) => rg.map((p) => [p[0] * k, mid + (p[1] - mid) * k, z0 + sgn * bul * (1 - k * k)]));
      O.grid(cap, () => 'paint', () => [0, mid, z0 - sgn], true, K.police ? () => DK : null);
      capS[sgn] = s;
    }
    if (K.bed) { /* أرضية الصندوق قبل البحث عن السطح */ }
    const hit = Hitter(O.mats, ['paint', 'dark', 'under']);
    /* رقعة تلتصق بالسطح (نور، شبك، لوحة، خط باب). ax: المحور اللي نرمي عليه، sgn: من أي جهة */
    const stick = (ax, sgn, m, u0, u1, v0, v1, off = 0.006, round = 0.3, col, nu, nv) => {
      nu = nu || (lod ? 3 : 6); nv = nv || (lod ? 2 : 3);
      const G = [];
      for (let i = 0; i <= nv; i++) {
        const r = [], v = (i / nv) * 2 - 1;
        for (let j = 0; j <= nu; j++) {
          const u = (j / nu) * 2 - 1, uu = u * lerp(1, Math.sqrt(1 - (v * v) / 2), round), vv = v * lerp(1, Math.sqrt(1 - (u * u) / 2), round), h = hit(ax, sgn, lerp(u0, u1, (uu + 1) / 2), lerp(v0, v1, (vv + 1) / 2));
          const ok = h && (ax === 'z' ? Math.abs(h.p[2]) > L - 0.32 && Math.abs(h.n[2]) > 0.3 : ax === 'x' ? Math.abs(h.p[0]) > W - 0.3 && Math.abs(h.n[0]) > 0.3 : true);
          r.push(ok ? { p: [h.p[0] + h.n[0] * off, h.p[1] + h.n[1] * off, h.p[2] + h.n[2] * off], n: h.n } : null);
        }
        G.push(r);
      }
      for (let i = 0; i < nv; i++) for (let j = 0; j < nu; j++) { const a = G[i][j], b = G[i][j + 1], c = G[i + 1][j + 1], d = G[i + 1][j]; if (a && b && c && d) O.quad(m, a.p, b.p, c.p, d.p, a.n, b.n, c.n, d.n, col); }
    };
    const F = capS[1], B = capS[-1], RED2 = [0.45, 0.02, 0.03];
    /* البعيدة (lod 2 مع lights): أنوار بس */
    if (lod === 2 && opt.lights) for (const sx of [-1, 1]) {
      const xa = Math.min(sx * F.w * 0.45, sx * F.w * 1.02), xb = Math.max(sx * F.w * 0.45, sx * F.w * 1.02), ya = Math.min(sx * B.w * 0.48, sx * B.w * 1.02), yb2 = Math.max(sx * B.w * 0.48, sx * B.w * 1.02);
      stick('z', 1, 'head', xa, xb, F.yt - 0.15, F.yt - 0.04, 0.01, 0, null, 2, 1); stick('z', -1, 'tail', ya, yb2, B.yt - 0.17, B.yt - 0.05, 0.01, 0, null, 2, 1);
    }
    if (lod !== 2) {
    /* ---------- الوجه الأمامي ---------- */
    {
      const wE = F.w, ly1 = F.yt - 0.035, lh = K.lights === 'slim' ? 0.075 : kind === 'luxsuv' || kind === 'pickup' ? 0.15 : 0.12, ly0 = ly1 - lh;
      if (K.lights === 'bar') {
        stick('z', 1, 'dark', -wE * 1.02, wE * 1.02, ly1 - 0.075, ly1, 0.005, 0.15);
        stick('z', 1, 'head', -wE * 0.98, wE * 0.98, ly1 - 0.045, ly1 - 0.028, 0.009, 0.05, null, lod ? 6 : 14, 1);
        for (const sx of [-1, 1]) stick('z', 1, 'chrome', sx * wE * 0.86 - 0.07, sx * wE * 0.86 + 0.07, ly1 - 0.07, ly1 - 0.05, 0.008, 0.5);
      } else for (const sx of [-1, 1]) {
        const xa = Math.min(sx * wE * 0.42, sx * wE * 1.04), xb = Math.max(sx * wE * 0.42, sx * wE * 1.04);
        stick('z', 1, 'dark', xa - 0.01, xb + 0.01, ly0 - 0.01, ly1 + 0.01, 0.004, 0.35);
        stick('z', 1, 'chrome', xa, xb, ly0, ly1, 0.007, 0.35);
        stick('z', 1, 'head', xa + 0.02, xb - 0.02, ly1 - 0.03, ly1 - 0.014, 0.011, 0.1, null, lod ? 4 : 8, 1);
        if (!lod) for (const t of [0.3, 0.62]) { const cx = lerp(sx > 0 ? xa : xb, sx > 0 ? xb : xa, t), r = Math.min(0.045, lh * 0.32); stick('z', 1, 'dark', cx - r - 0.012, cx + r + 0.012, ly0 + 0.012, ly0 + 0.024 + 2 * r, 0.009, 0.7); stick('z', 1, 'head', cx - r, cx + r, ly0 + 0.018, ly0 + 0.018 + 2 * r, 0.012, 0.75); }
      }
      const gy1 = ly1 - 0.015, gy0 = Math.max(F.yb + 0.14, ly0 - (K.grille === 'big' ? 0.2 : 0.08));
      if (K.grille === 'chrome' || K.grille === 'big' || K.grille === 'small') {
        const gw = wE * (K.grille === 'big' ? 0.5 : K.grille === 'small' ? 0.32 : 0.4);
        stick('z', 1, 'chrome', -gw - 0.02, gw + 0.02, gy0 - 0.02, gy1 + 0.01, 0.005, 0.25);
        stick('z', 1, 'dark', -gw, gw, gy0, gy1 - 0.01, 0.009, 0.25, [0.03, 0.03, 0.035]);
        if (!lod) { const n = K.grille === 'big' ? 4 : 2; for (let i = 1; i <= n; i++) { const y = lerp(gy0, gy1 - 0.01, i / (n + 1)); stick('z', 1, 'chrome', -gw + 0.015, gw - 0.015, y - 0.007, y + 0.007, 0.013, 0, null, 6, 1); } }
      }
      const iy1 = Math.min(F.yb + (K.grille === 'intake' ? 0.14 : 0.15), F.yt - 0.12);
      stick('z', 1, 'dark', -wE * 0.72, wE * 0.72, F.yb + 0.035, iy1, 0.006, 0.3, [0.03, 0.03, 0.035]);
      if (!lod && K.grille !== 'intake') for (const sx of [-1, 1]) stick('z', 1, 'chrome', sx * wE * 0.82 - 0.05, sx * wE * 0.82 + 0.05, F.yb + 0.06, F.yb + 0.1, 0.008, 0.6);
      stick('z', 1, 'plate', -0.22, 0.22, F.yb + 0.05, F.yb + 0.15, 0.012, 0.05);
    }
    /* ---------- الوجه الخلفي ---------- */
    {
      const wE = B.w, ly1 = B.yt - 0.04, ly0 = ly1 - (K.lights === 'slim' ? 0.08 : 0.13);
      if (K.lights === 'bar' || K.lights === 'slim') {
        stick('z', -1, 'tail', -wE * 1.0, wE * 1.0, ly1 - 0.065, ly1, 0.008, 0.1, RED2, lod ? 6 : 12, 1);
        stick('z', -1, 'tail', -wE * 0.98, wE * 0.98, ly1 - 0.042, ly1 - 0.024, 0.012, 0.05, null, lod ? 6 : 12, 1);
      } else for (const sx of [-1, 1]) {
        const xa = Math.min(sx * wE * 0.48, sx * wE * 1.04), xb = Math.max(sx * wE * 0.48, sx * wE * 1.04);
        stick('z', -1, 'tail', xa, xb, ly0, ly1, 0.008, 0.25, RED2);
        stick('z', -1, 'tail', xa + 0.02, xb - 0.02, ly1 - 0.035, ly1 - 0.015, 0.012, 0.1);
        stick('z', -1, 'tail', xa + 0.02, xb - 0.02, ly0 + 0.02, ly0 + 0.045, 0.012, 0.1);
        if (!lod) { const cx = sx * wE * 0.58; stick('z', -1, 'plate', cx - 0.035, cx + 0.035, ly0 + 0.05, ly1 - 0.045, 0.013, 0.3, [0.85, 0.85, 0.85]); }
      }
      const py = Math.max(B.yb + 0.2, ly0 - 0.14);
      stick('z', -1, 'plate', -0.22, 0.22, py, py + 0.1, 0.012, 0.05);
      stick('z', -1, 'dark', -wE * 0.85, wE * 0.85, B.yb + 0.03, B.yb + 0.12, 0.006, 0.3, [0.03, 0.03, 0.035]);
      if (K.exhaust) for (const sx of [-0.55, -0.4, 0.4, 0.55]) O.box('chrome', sx * wE, B.yb + 0.075, -L - 0.035, 0.07, 0.065, 0.1);
    }
    /* ---------- الجنب: خطوط الأبواب، المقابض، العتبة ---------- */
    {
      const zA = K.zA, zC = K.zC, bP = K.doors === 2 ? null : lerp(K.zB, zC, 0.42);
      const seams = K.doors === 2 ? [zA - 0.06, zC - 0.12] : [zA - 0.06, bP, zC + (K.bed ? -0.05 : 0.02)];
      for (const sx of [-1, 1]) {
        for (const zS of seams) { const s = sec(zS); stick('x', sx, 'seam', zS - 0.006, zS + 0.006, s.yb + 0.05, belt(zS) - 0.025, 0.003, 0, null, 1, lod ? 3 : 8); }
        const handles = K.doors === 2 ? [zA - 0.75] : [zA - 0.5, bP - 0.42];
        for (const zh of handles) { const y = belt(zh) - 0.12; stick('x', sx, 'dark', zh - 0.08, zh + 0.08, y - 0.022, y + 0.022, 0.004, 0.6); stick('x', sx, 'chrome', zh - 0.07, zh + 0.07, y - 0.014, y + 0.014, 0.012, 0.5); }
        if (!K.clad) { const z0 = K.ax[1] + ra + 0.03, z1 = K.ax[0] - ra - 0.03; stick('x', sx, 'dark', z0, z1, cl + 0.01, cl + 0.07, 0.004, 0, null, lod ? 3 : 8, 1); }
        if (K.trim) stick('x', sx, 'chrome', zC + 0.04, zA - 0.2, belt(0) - 0.02, belt(0) - 0.005, 0.005, 0, null, lod ? 4 : 10, 1);
      }
    }

    }
    /* ---------- المقصورة: زجاج وأعمدة وسقف ---------- */
    {
      const zA = K.zA, zB = K.zB, zC = K.zC, zD = K.zD, yR = K.roof;
      const Zc = new Set(), st = lod === 2 ? 0.6 : lod ? 0.22 : 0.1;
      for (let z = zD; z <= zA + 1e-6; z += st) Zc.add(+z.toFixed(4));
      const bP = K.doors === 2 ? null : lerp(zB, zC, 0.42);
      for (const z of [zA, zB, zC, zD, zA - 0.17, zA - 0.19, zC + 0.1, zC + 0.12, zD + 0.15, zD + 0.17]) Zc.add(+z.toFixed(4));
      if (bP != null) for (const d of [-0.05, 0.05]) Zc.add(+(bP + d).toFixed(4));
      const zc = [...Zc].filter((z) => z >= zD - 1e-6 && z <= zA + 1e-6).sort((a, b) => a - b).filter((z, i, A) => i === 0 || z - A[i - 1] > 0.006);
      const yc = (z) => {
        if (z >= zB) { const t = (zA - z) / (zA - zB); return lerp(belt(zA), yR, t) + 0.04 * Math.sin(Math.PI * t) * (1 - t); }
        if (z >= zC) return yR + 0.025 * Math.sin((Math.PI * (z - zC)) / Math.max(0.01, zB - zC));
        const t = (z - zD) / Math.max(0.01, zC - zD); return lerp(belt(zD), yR, t) + 0.05 * Math.sin(Math.PI * t) * t;
      };
      const cabRow = (z) => {
        const b = base(z), y0 = b.y, y1 = Math.max(y0 + 0.001, yc(z)), h = y1 - y0, wB = b.x, wRf = wB - K.tumC * clamp(h / 0.5, 0, 1), rr = Math.min(0.1, h * 0.45);
        const hf = [[wB, y0], [lerp(wB, wRf, 0.5) + 0.01 * clamp(h / 0.3, 0, 1), y0 + (h - rr) * 0.5], [wRf, y1 - rr]];
        for (let k = 1; k <= 3; k++) { const a = ((k / 3) * Math.PI) / 2; hf.push([wRf - rr + rr * Math.cos(a), y1 - rr + rr * Math.sin(a)]); }
        hf.push([(wRf - rr) * 0.5, y1 + 0.012]); hf.push([0, y1 + 0.016]);
        return hf.map(([x, y]) => [x, y, z]).concat(hf.slice(0, -1).reverse().map(([x, y]) => [-x, y, z]));
      };
      const crows = zc.map(cabRow), NC = crows[0].length, gl = K.rails || K.clad || kind === 'hatch' || kind === 'crossover';
      O.grid(crows, (i, j, c) => {
        const z = c[2], jj = Math.min(j, NC - 2 - j), top = jj >= 5, corner = jj >= 2 && jj <= 4;
        if (z > zB) { if (top) return 'glass'; if (corner) return 'paint'; return z < zA - 0.18 ? 'glass' : 'dark'; }
        if (z >= zC) {
          if (top) return K.glassRoof ? 'glass' : 'paint';
          if (corner) return K.glassRoof && jj === 4 ? 'dark' : 'paint';
          if (bP != null && Math.abs(z - bP) < 0.05) return 'dark';
          return z > zC + 0.11 || gl ? 'glass' : 'paint';
        }
        if (top) return 'glass'; if (corner) return 'paint';
        return gl && z > zD + 0.16 ? 'glass' : 'paint';
      }, (i) => [0, belt(zc[i]) - 0.4, zc[i]], false, K.police ? (i, j, m) => (m === 'paint' ? DK : null) : null);
      if (lod === 2) { const wx = W - 0.035 - tw / 2, axles = []; if (opt.lights) for (const a of K.ax) for (const sx of [-1, 1]) axles.push({ x: sx * wx, y: wr, z: a, side: sx }); return { kind, mats: O.mats, wheel: opt.lights ? wheelGeo(wr, tw, rimR, Math.min(K.spokes, 5), 2, false).mats : {}, axles, wr, Lh: L, W, roof: K.roof }; }
      /* مرايات: علبة بلون السيارة وزجاجها لورا، على ذراع صغير */
      for (const sx of [-1, 1]) {
        const z = zA - 0.12, b = base(z), y = b.y + 0.05, xb = sx * (b.x + 0.02), xm = sx * (b.x + 0.13);
        O.box('dark', (xb + xm) / 2 - sx * 0.02, b.y + 0.015, z + 0.01, 0.1, 0.03, 0.06);
        O.box('paint', xm, y, z, 0.16, 0.1, 0.07, K.police ? DK : null);
        O.box('paint', xm + sx * 0.02, y, z + 0.02, 0.12, 0.08, 0.06, K.police ? DK : null);
        O.flatQuad('glass', [xm - 0.07, y - 0.042, z - 0.037], [xm + 0.07, y - 0.042, z - 0.037], [xm + 0.07, y + 0.042, z - 0.037], [xm - 0.07, y + 0.042, z - 0.037], [0, 0, -1]);
      }
      if (K.rails) for (const sx of [-1, 1]) { const x = sx * (base(0).x - K.tumC - 0.07); O.box('dark', x, yR + 0.075, (zB + zC) / 2, 0.045, 0.035, (zB - zC) * 0.92, [0.55, 0.57, 0.6]); for (const z of [zB - 0.12, zC + 0.12]) O.box('dark', x, yR + 0.035, z, 0.06, 0.06, 0.1); }
      if (K.roofSpoiler) O.box('paint', 0, yR + 0.005, zC - 0.04, (base(zC).x - K.tumC) * 1.8, 0.03, 0.2, K.police ? DK : null);
      if (K.police) { const zm = (zB + zC) / 2; O.box('dark', 0, yR + 0.06, zm, 1.1, 0.07, 0.3); O.box('sirenB', -0.28, yR + 0.12, zm, 0.46, 0.08, 0.26); O.box('sirenR', 0.28, yR + 0.12, zm, 0.46, 0.08, 0.26); }
      /* إطار الزجاج الخلفي والأمامي (خط أسود رفيع) */
      if (K.trim) for (const sx of [-1, 1]) for (let i = 0; i < crows.length - 1; i++) {
        const z0 = zc[i], z1 = zc[i + 1]; if (z0 < zC + 0.1 || z1 > zA - 0.18) continue;
        const a = crows[i][0], b = crows[i + 1][0], P = (p, dy) => [sx * (p[0] + 0.008), p[1] + dy, p[2]];
        O.flatQuad('chrome', P(a, 0.004), P(b, 0.004), P(b, 0.022), P(a, 0.022), norm([sx, 0.3, 0]));
      }
    }

    /* ---------- صندوق الغمارة ---------- */
    if (K.bed) {
      const z0 = -L + 0.12, z1 = K.zD - 0.06, yt = yTop(-1), yf = yt - 0.42, xi = W - 0.1;
      O.flatQuad('dark', [-xi, yf, z0], [xi, yf, z0], [xi, yf, z1], [-xi, yf, z1], [0, 1, 0]);
      for (const sx of [-1, 1]) O.flatQuad('dark', [sx * xi, yf, z0], [sx * xi, yf, z1], [sx * xi, yt + 0.03, z1], [sx * xi, yt + 0.03, z0], [-sx, 0, 0]);
      O.flatQuad('dark', [-xi, yf, z1], [xi, yf, z1], [xi, yt + 0.03, z1], [-xi, yt + 0.03, z1], [0, 0, -1]);
      O.flatQuad('dark', [-xi, yf, z0], [-xi, yt + 0.03, z0], [xi, yt + 0.03, z0], [xi, yf, z0], [0, 0, 1]);
      for (const sx of [-1, 1]) O.box('paint', sx * (W - 0.07), yt + 0.03, (z0 + z1) / 2, 0.08, 0.04, z1 - z0 + 0.1);
      O.box('paint', 0, yt + 0.03, z0 - 0.02, 2 * W - 0.1, 0.04, 0.08);
      if (!lod) for (const z of [z0 + 0.4, (z0 + z1) / 2, z1 - 0.4]) O.box('dark', 0, yf + 0.012, z, 2 * xi - 0.04, 0.02, 0.05, [0.13, 0.13, 0.14]);
    }
    /* جناح السبورت */
    if (K.spoiler) { const z = -L + 0.2, y = yTop(z) + 0.16; O.box('dark', 0, y, z, W * 1.75, 0.03, 0.26); for (const sx of [-1, 1]) O.box('dark', sx * W * 0.55, y - 0.085, z + 0.03, 0.035, 0.15, 0.1); }

    /* ---------- العجلة (وحدة بالنص، وجهها لبرّا = +x) ---------- */
    const wheel = wheelGeo(wr, tw, rimR, K.spokes, lod, K.exhaust);
    const wx = W - 0.035 - tw / 2;
    const axles = []; for (const a of K.ax) for (const sx of [-1, 1]) axles.push({ x: sx * wx, y: wr, z: a, side: sx });
    return { kind, mats: O.mats, wheel: wheel.mats, axles, wr, Lh: L, W, roof: K.roof, police: !!K.police };
  }

  function wheelGeo(wr, tw, rimR, spokes, lod, sporty) {
    const O = Out(), S = lod === 2 ? 10 : lod ? 14 : 28, h = tw / 2;
    const lathe = (pr, m, inward, col) => {
      const rows = pr.map(([r, x]) => [...Array(S)].map((_, k) => { const a = (k / S) * Math.PI * 2; return [x, Math.cos(a) * r, Math.sin(a) * r]; }));
      O.grid(rows, () => m, (i, j) => { const p = rows[i][j]; return inward ? [p[0], p[1] * 2, p[2] * 2] : [p[0] - (pr[i][1] > 0 ? 1 : -1) * 0.001, p[1] * 0.5, p[2] * 0.5]; }, true, col ? () => col : null);
    };
    const disc = (m, x, r0, r1, col, nx) => { const n = lod ? 12 : 24; for (let k = 0; k < n; k++) { const a0 = (k / n) * Math.PI * 2, a1 = ((k + 1) / n) * Math.PI * 2, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1), N = [nx, 0, 0]; O.quad(m, [x, c0 * r0, s0 * r0], [x, c1 * r0, s1 * r0], [x, c1 * r1, s1 * r1], [x, c0 * r1, s0 * r1], N, N, N, N, col); } };
    /* الإطار: مقطع ملفوف حول المحور (جدار جانبي منفوخ شوي) */
    lathe([[rimR + 0.004, -h + 0.016], [wr * 0.8, -h - 0.004], [wr * 0.95, -h + 0.016], [wr, -h + 0.055], [wr, h - 0.055], [wr * 0.95, h - 0.016], [wr * 0.8, h + 0.004], [rimR + 0.004, h - 0.016]], 'rubber', false);
    /* الجنط: حافة لامعة، برميل غامق من جوّا، ديسك فرامل */
    const lip = rimR * 0.93, BAR = [0.2, 0.21, 0.23];
    disc('alloy', h - 0.012, lip, rimR + 0.006, null, 1);
    lathe([[lip, h - 0.012], [lip, h - 0.035]], 'alloy', true, BAR);
    lathe([[lip, h - 0.035], [lip * 0.97, -h + 0.03]], 'alloy', true, BAR);
    disc('rubber', -0.01, rimR * 0.18, rimR * 0.78, [0.34, 0.34, 0.36], 1);
    disc('rubber', 0.012, 0.0, rimR * 0.3, [0.22, 0.22, 0.24], 1);
    O.box('rubber', 0.0, rimR * 0.6, -rimR * 0.3, 0.06, 0.13, 0.17, sporty ? [0.8, 0.07, 0.05] : [0.16, 0.16, 0.17], 0);
    /* البرامق: وجه + جنبين */
    const n = spokes, thin = n >= 8, r0 = 0.07, r1 = lip + 0.004, xs0 = h - 0.006, xs1 = h - 0.014, dep = 0.05;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2, w0 = thin ? 0.02 : 0.042, w1 = thin ? 0.014 : 0.03, seg = lod ? 1 : 3;
      const P = (r, off, x) => { const ca = Math.cos(a), sa = Math.sin(a); return [x, ca * r - sa * off, sa * r + ca * off]; };
      for (let s = 0; s < seg; s++) {
        const ta = s / seg, tb = (s + 1) / seg, ra_ = lerp(r0, r1, ta), rb = lerp(r0, r1, tb), wa = lerp(w0, w1, ta), wb = lerp(w0, w1, tb), xa = lerp(xs0, xs1, ta), xb = lerp(xs0, xs1, tb);
        O.flatQuad('alloy', P(ra_, -wa, xa), P(rb, -wb, xb), P(rb, wb, xb), P(ra_, wa, xa), [1, 0, 0]);
        for (const sg of [-1, 1]) { const nn = norm([0.25, -Math.sin(a) * sg, Math.cos(a) * sg]); O.flatQuad('alloy', P(ra_, sg * wa, xa), P(rb, sg * wb, xb), P(rb, sg * wb * 0.8, xb - dep), P(ra_, sg * wa * 0.8, xa - dep), nn, [0.42, 0.43, 0.46]); }
      }
    }
    /* المحور: قرص + براغي + غطا كروم */
    disc('alloy', h - 0.006, 0.0, 0.085, null, 1);
    { const m = lod ? 8 : 14; for (let k = 0; k < m; k++) { const a0 = (k / m) * Math.PI * 2, a1 = ((k + 1) / m) * Math.PI * 2, r = 0.042, c = [h + 0.012, 0, 0]; O.tri('chrome', c, [h - 0.002, Math.cos(a0) * r, Math.sin(a0) * r], [h - 0.002, Math.cos(a1) * r, Math.sin(a1) * r], [1, 0, 0], norm([0.6, Math.cos(a0), Math.sin(a0)]), norm([0.6, Math.cos(a1), Math.sin(a1)])); } }
    if (!lod) for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2 + 0.3; O.box('chrome', h - 0.002, Math.cos(a) * 0.062, Math.sin(a) * 0.062, 0.012, 0.016, 0.016); }
    return O;
  }

  /* مرآة العجلة لجهة اليسار (x ← -x) مع قلب ترتيب المثلثات */
  function mirrorX(mats) {
    const out = {};
    for (const k in mats) {
      const g = mats[k], p = g.p.slice(), n = g.n.slice(), c = g.c.slice();
      for (let i = 0; i < p.length; i += 9) {
        for (let v = 0; v < 3; v++) { p[i + v * 3] *= -1; n[i + v * 3] *= -1; }
        for (const A of [p, n, c]) for (let q = 0; q < 3; q++) { const t = A[i + 3 + q]; A[i + 3 + q] = A[i + 6 + q]; A[i + 6 + q] = t; }
      }
      out[k] = { p, n, c };
    }
    return out;
  }
  const cache = {};
  globalThis.CarGen = {
    KINDS, COL,
    build(kind, opt = {}) { const key = kind + '|' + (opt.lod || 0) + (opt.lights ? 'L' : ''); return cache[key] || (cache[key] = build(kind, opt)); },
    mirrorX,
    tris(o) { let n = 0; for (const k in o.mats) n += o.mats[k].p.length / 9; let w = 0; for (const k in o.wheel) w += o.wheel[k].p.length / 9; return { body: n, wheel: w, total: n + w * o.axles.length }; },
  };
})();
