// 🌳 Turns a heavy Poly Haven tree (CC0, millions of triangles) into a light phone tree.
//
//   cd tools/nature && npm i
//   node build-tree.mjs <in.gltf> <out.glb> [--cards 5200] [--grow 1.7] [--bark 2600] [--twigs 3200] [--scale 0.42]
//        [--mesh 0] [--m-trunk trunk] [--m-branches branches] [--m-leaves leaves]          (material name parts)
//        [--t-trunk trunk_diff] [--t-branches branches_diff] [--t-leaves leaves_diff] [--t-alpha leaves_alpha]
//        [--leafumin 0]      skip leaf pieces whose mean U is below this (fir: the twig sticks live on the left)
//        [--bloom 0.7]       add flowers: outer cards get a 2nd UV (TEXCOORD_1) into a drawn blossom atlas
//
//   jacaranda: node build-tree.mjs …/jacaranda_tree_1k.gltf ../../apps/ninja-worlds/models/nature/jacaranda.glb --grow 2.5 --cards 5600 --bloom 0.7
//   fir:       node build-tree.mjs …/fir_tree_01_1k.gltf ../../apps/ninja-worlds/models/nature/fir.glb --mesh 0 --m-trunk trunk_a --m-branches bark --m-leaves twig
//                --t-trunk trunk_a_diff --t-branches bark_diff --t-leaves twig_diff --t-alpha twig_alpha --leafumin 0.21 --scale 0.48 --cards 3800 --grow 1.9 --cone 1.25 --bark 1400 --twigs 2600 --twigmin 0.5 --sprigs '[[0.656,0.047,0.934,0.367],[0.195,0.055,0.41,0.312],[0.312,0.406,0.637,0.777],[0.637,0.461,0.949,0.828]]'
//
// What it does:
//   • Trunk and branches: drop the tiniest twigs, then simplify with meshoptimizer.
//   • Leaves: the source has ~116k frond cards of ~20 triangles each. We keep an even spread of
//     a few thousand cards (one 3D grid cell → a few cards), grow each one a little to keep the
//     crown full, and rebuild every card as a gently bent strip of 4 triangles fitted to the
//     original shape (affine fit from UV → position), so the texture still lines up.
//   • Leaf normals are blended with "away from the crown centre" so the crown lights softly,
//     and a vertex colour holds crown depth (inner cards darker) + small per-card colour shifts.
//   • Textures: leaves colour+alpha → one RGBA webp; bark → webp. Everything goes into one GLB
//     with EXT_meshopt_compression + quantisation (three.js GLTFLoader + MeshoptDecoder reads it).
import { NodeIO, Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression, EXTTextureWebP } from '@gltf-transform/extensions';
import { quantize, reorder, dedup, prune } from '@gltf-transform/functions';
import { MeshoptSimplifier, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';
import path from 'node:path';
import fs from 'node:fs';

const args = process.argv.slice(2);
const inp = args[0], out = args[1];
const opt = (k, d) => { const i = args.indexOf('--' + k); return i > 0 ? +args[i + 1] : d; };
const optS = (k, d) => { const i = args.indexOf('--' + k); return i > 0 ? args[i + 1] : d; };
const MESH = opt('mesh', -1), MT_T = optS('m-trunk', 'trunk'), MT_B = optS('m-branches', 'branches'), MT_L = optS('m-leaves', 'leaves');
const LEAF_UMIN = opt('leafumin', 0), BLOOM = opt('bloom', 0);
const CARDS = opt('cards', 5200), GROW = opt('grow', 1.7), BARK = opt('bark', 2600), TWIGS = opt('twigs', 3200), SCALE = opt('scale', 0.42), TEX = opt('tex', 1024);
if (!inp || !out) { console.log('usage: node build-tree.mjs in.gltf out.glb'); process.exit(1); }

await MeshoptSimplifier.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const src = await io.read(inp);
const prims = {};
src.getRoot().listMeshes().forEach((m, mi) => { if (MESH >= 0 && mi !== MESH) return; for (const p of m.listPrimitives()) {
  const n = p.getMaterial().getName(); const key = n.includes(MT_L) ? 'leaves' : n.includes(MT_T) ? 'trunk' : n.includes(MT_B) ? 'branches' : null; if (!key || prims[key]) continue;
  prims[key] = { pos: p.getAttribute('POSITION').getArray(), nor: p.getAttribute('NORMAL').getArray(), uv: p.getAttribute('TEXCOORD_0').getArray(), idx: p.getIndices().getArray(), mat: p.getMaterial() };
} });
console.log('parts', Object.keys(prims).map((k) => k + ':' + prims[k].mat.getName()).join(' '));

/* ---------- helpers ---------- */
const comps = (idx, n) => { const par = new Int32Array(n); for (let i = 0; i < n; i++) par[i] = i;
  const f = (x) => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
  for (let t = 0; t < idx.length; t += 3) { const r = f(idx[t]); par[f(idx[t + 1])] = r; par[f(idx[t + 2])] = r; }
  const id = new Int32Array(n), map = new Map(); for (let i = 0; i < n; i++) { const r = f(i); if (!map.has(r)) map.set(r, map.size); id[i] = map.get(r); } return { id, count: map.size }; };
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/* weld positions (UV seams split vertices) so the simplifier can collapse across seams */
const weld = (pos, n, eps) => { const key = new Map(), remap = new Uint32Array(n);
  for (let i = 0; i < n; i++) { const k = Math.round(pos[i * 3] / eps) + ',' + Math.round(pos[i * 3 + 1] / eps) + ',' + Math.round(pos[i * 3 + 2] / eps); let r = key.get(k); if (r === undefined) { r = i; key.set(k, r); } remap[i] = r; } return remap; };

const simplifyPart = (P, target, dropDiag) => {
  const n = P.pos.length / 3; let idx = P.idx;
  if (dropDiag) { // drop the smallest twigs (their leaves hide them anyway)
    const { id, count } = comps(idx, n); const mn = new Float32Array(count * 3).fill(1e9), mx = new Float32Array(count * 3).fill(-1e9);
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const c = id[i] * 3 + k; mn[c] = Math.min(mn[c], P.pos[i * 3 + k]); mx[c] = Math.max(mx[c], P.pos[i * 3 + k]); }
    const keep = new Uint8Array(count); let kept = 0; for (let c = 0; c < count; c++) { const d = Math.hypot(mx[c * 3] - mn[c * 3], mx[c * 3 + 1] - mn[c * 3 + 1], mx[c * 3 + 2] - mn[c * 3 + 2]); if (d > dropDiag) { keep[c] = 1; kept++; } }
    const o = []; for (let t = 0; t < idx.length; t += 3) if (keep[id[idx[t]]]) o.push(idx[t], idx[t + 1], idx[t + 2]); idx = Uint32Array.from(o);
    console.log('  pieces', count, 'kept', kept, 'tris', idx.length / 3);
  }
  const rm = weld(P.pos, n, 0.002); let wi = new Uint32Array(idx.length); for (let i = 0; i < idx.length; i++) wi[i] = rm[idx[i]];
  { /* the source stores every triangle twice (front + back) → keep one copy so the simplifier sees a clean surface */
    const seen = new Set(), o = []; for (let t = 0; t < wi.length; t += 3) { const k = [wi[t], wi[t + 1], wi[t + 2]].sort((a, b) => a - b).join(','); if (seen.has(k)) continue; seen.add(k); o.push(wi[t], wi[t + 1], wi[t + 2]); }
    console.log('  unique tris', o.length / 3, 'of', wi.length / 3); wi = Uint32Array.from(o); }
  /* compact first: the simplifier gives up when the vertex list holds many unused duplicates */
  const back = [], cmap = new Map(), cp = []; const ci = new Uint32Array(wi.length);
  for (let i = 0; i < wi.length; i++) { let j = cmap.get(wi[i]); if (j === undefined) { j = back.length; cmap.set(wi[i], j); back.push(wi[i]); cp.push(P.pos[wi[i] * 3], P.pos[wi[i] * 3 + 1], P.pos[wi[i] * 3 + 2]); } ci[i] = j; }
  const posF = new Float32Array(cp);
  let res, err;
  for (const e of [0.004, 0.01, 0.02, 0.05, 0.1]) { [res, err] = MeshoptSimplifier.simplify(ci, posF, 3, target * 3, e, []); if (res.length <= target * 3 * 1.25) break; }
  res = res.map((v) => back[v]);
  console.log('  simplified tris', res.length / 3, 'err', err.toFixed ? err.toFixed(4) : err);
  // compact
  const map = new Map(), pos = [], nor = [], uv = [], ix = new Uint32Array(res.length);
  for (let i = 0; i < res.length; i++) { const v = res[i]; let j = map.get(v); if (j === undefined) { j = map.size; map.set(v, j); pos.push(P.pos[v * 3], P.pos[v * 3 + 1], P.pos[v * 3 + 2]); nor.push(P.nor[v * 3], P.nor[v * 3 + 1], P.nor[v * 3 + 2]); uv.push(P.uv[v * 2], P.uv[v * 2 + 1]); } ix[i] = j; }
  return { pos: new Float32Array(pos), nor: new Float32Array(nor), uv: new Float32Array(uv), idx: ix };
};

/* ---------- leaves → fitted bent strips ---------- */
const buildLeaves = (P, CARDS, GROW, SEG) => {
  const n = P.pos.length / 3; const { id, count } = comps(P.idx, n);
  const cards = Array.from({ length: count }, () => ({ v: [] }));
  for (let i = 0; i < n; i++) cards[id[i]].v.push(i);
  let cmin = [1e9, 1e9, 1e9], cmax = [-1e9, -1e9, -1e9];
  if (LEAF_UMIN) { const keep = cards.filter((c) => c.v.reduce((a, i) => a + P.uv[i * 2], 0) / c.v.length >= LEAF_UMIN); console.log('  leaf pieces', cards.length, '→ cards', keep.length); cards.length = 0; for (const c of keep) cards.push(c); }
  for (const c of cards) { let x = 0, y = 0, z = 0; for (const i of c.v) { x += P.pos[i * 3]; y += P.pos[i * 3 + 1]; z += P.pos[i * 3 + 2]; } c.c = [x / c.v.length, y / c.v.length, z / c.v.length]; for (let k = 0; k < 3; k++) { cmin[k] = Math.min(cmin[k], c.c[k]); cmax[k] = Math.max(cmax[k], c.c[k]); } }
  const ctr = [(cmin[0] + cmax[0]) / 2, (cmin[1] + cmax[1]) / 2 + (cmax[1] - cmin[1]) * 0.05, (cmin[2] + cmax[2]) / 2], rad = [(cmax[0] - cmin[0]) / 2, (cmax[1] - cmin[1]) / 2, (cmax[2] - cmin[2]) / 2];
  // even spread: 3D grid, a few cards per cell, prefer the crown's outside (that is what you see)
  const cell = Math.cbrt(rad[0] * rad[1] * rad[2] * 8 / CARDS) * 1.35; const grid = new Map();
  for (const c of cards) { const k = c.c.map((v) => Math.floor(v / cell)).join(','); (grid.get(k) || grid.set(k, []).get(k)).push(c); }
  const pick = []; const per = Math.max(1, Math.round(CARDS / grid.size));
  for (const list of grid.values()) { for (let i = 0; i < per && list.length; i++) pick.push(list.splice(Math.floor(rnd() * list.length), 1)[0]); }
  while (pick.length > CARDS) pick.splice(Math.floor(rnd() * pick.length), 1);
  console.log('  cards', count, 'cells', grid.size, 'picked', pick.length, 'cell', cell.toFixed(2) + 'm');
  const pos = [], nor = [], uv = [], uv1 = [], col = [], ix = []; let nb = 0;
  const solve3 = (A, b) => { // 3x3 least squares via normal equations already formed (A sym 3x3)
    const [a, b1, c, d, e, f, g, h, i] = A; const det = a * (e * i - f * h) - b1 * (d * i - f * g) + c * (d * h - e * g); if (Math.abs(det) < 1e-12) return null;
    const inv = [(e * i - f * h), -(b1 * i - c * h), (b1 * f - c * e), -(d * i - f * g), (a * i - c * g), -(a * f - c * d), (d * h - e * g), -(a * h - b1 * g), (a * e - b1 * d)].map((v) => v / det);
    return [inv[0] * b[0] + inv[1] * b[1] + inv[2] * b[2], inv[3] * b[0] + inv[4] * b[1] + inv[5] * b[2], inv[6] * b[0] + inv[7] * b[1] + inv[8] * b[2]]; };
  for (const c of pick) {
    let u0 = 9, u1 = -9, v0 = 9, v1 = -9; for (const i of c.v) { u0 = Math.min(u0, P.uv[i * 2]); u1 = Math.max(u1, P.uv[i * 2]); v0 = Math.min(v0, P.uv[i * 2 + 1]); v1 = Math.max(v1, P.uv[i * 2 + 1]); }
    const lenU = (u1 - u0) >= (v1 - v0); // the long side of the frond in UV
    const pts = []; const base = pos.length / 3;
    let ok = true; let cn = [0, 0, 0];
    for (let s = 0; s <= SEG; s++) {
      const t = s / SEG, tc = lenU ? u0 + (u1 - u0) * t : v0 + (v1 - v0) * t, h = (lenU ? u1 - u0 : v1 - v0) * (0.5 / SEG + 0.08);
      // fit pos = a*u + b*v + c over the vertices near this slice
      const near = c.v.filter((i) => Math.abs((lenU ? P.uv[i * 2] : P.uv[i * 2 + 1]) - tc) <= h); const use = near.length >= 3 ? near : c.v;
      const A = [0, 0, 0, 0, 0, 0, 0, 0, 0], B = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
      for (const i of use) { const r = [P.uv[i * 2], P.uv[i * 2 + 1], 1]; for (let a = 0; a < 3; a++) { for (let b = 0; b < 3; b++) A[a * 3 + b] += r[a] * r[b]; for (let k = 0; k < 3; k++) B[k][a] += r[a] * P.pos[i * 3 + k]; } }
      const co = [0, 1, 2].map((k) => solve3(A, B[k])); if (co.some((x) => !x)) { ok = false; break; }
      for (const side of [0, 1]) { const uu = lenU ? tc : (side ? u1 : u0), vv = lenU ? (side ? v1 : v0) : tc; const p = co.map((q) => q[0] * uu + q[1] * vv + q[2]); pts.push({ p, uv: [uu, vv] }); }
      for (const i of use) for (let k = 0; k < 3; k++) cn[k] += P.nor[i * 3 + k];
    }
    if (!ok) continue;
    const L = Math.hypot(...cn) || 1; cn = cn.map((v) => v / L);
    // grow around the card centre
    const m = [0, 0, 0]; for (const q of pts) for (let k = 0; k < 3; k++) m[k] += q.p[k] / pts.length;
    const out = [0, 1, 2].map((k) => (c.c[k] - ctr[k]) / rad[k]); const depth = Math.min(1, Math.hypot(...out));
    const g = GROW * (0.9 + rnd() * 0.25);
    const tint = 0.92 + rnd() * 0.16, ao = 0.55 + 0.5 * Math.pow(depth, 1.2), hueW = (rnd() - 0.5) * 0.08;
    /* 🌸 flowers sit on the outside of the crown (and more on top) */
    const yTop = (c.c[1] - (ctr[1] - rad[1])) / (2 * rad[1]);
    const bloom = BLOOM && depth > 0.45 && rnd() < BLOOM * (0.65 + 0.5 * yTop); const row = Math.floor(rnd() * 3), flip = rnd() < 0.5; if (bloom) nb++;
    let qi = 0;
    for (const q of pts) {
      const tq = Math.floor(qi / 2) / SEG, sd = qi % 2; qi++;
      if (BLOOM) uv1.push(...(bloom ? [flip ? 1 - tq : tq, (row + 0.04 + sd * 0.92) / 3] : [-1, -1]));
      const p = q.p.map((v, k) => m[k] + (v - m[k]) * g);
      const d = p.map((v, k) => (v - ctr[k]) / rad[k]); const dl = Math.hypot(...d) || 1;
      const nn = [0, 1, 2].map((k) => cn[k] * 0.35 + (d[k] / dl) * 0.65); const nl = Math.hypot(...nn) || 1;
      pos.push(...p); nor.push(...nn.map((v) => v / nl)); uv.push(...q.uv);
      const yk = Math.max(0, Math.min(1, (p[1] - (ctr[1] - rad[1])) / (2 * rad[1]))); const a2 = ao * (0.85 + 0.15 * yk) * tint;
      col.push(a2 * (1 + hueW), a2, a2 * (1 - hueW * 1.5));
    }
    for (let s = 0; s < SEG; s++) { const a = base + s * 2, b = a + 1, c2 = a + 2, d = a + 3; ix.push(a, c2, b, b, c2, d); }
  }
  if (BLOOM) console.log('  blossom cards', nb);
  console.log('  leaf tris', ix.length / 3, 'crown centre', ctr.map((v) => v.toFixed(1)), 'radius', rad.map((v) => v.toFixed(1)));
  return { pos: new Float32Array(pos), nor: new Float32Array(nor), uv: new Float32Array(uv), col: new Float32Array(col), uv1: BLOOM ? new Float32Array(uv1) : null, idx: new Uint32Array(ix), ctr, rad };
};


/* ---------- conifers: new cards from the needle cloud ----------
   Fir needles come as ~800k tiny strips, too thin to keep a few of. Instead we drop the needle
   geometry into a 3D grid; in each filled cell we measure the main direction of the needles
   (PCA) and lay one sprig card from the texture along it, tip pointing away from the trunk. */
const SPRIGS = JSON.parse(optS('sprigs', 'null')), CONE = opt('cone', 0);
const eig3 = (C) => { /* Jacobi: symmetric 3x3 → eigenvectors (columns), sorted big → small */
  const a = [[C[0], C[1], C[2]], [C[1], C[3], C[4]], [C[2], C[4], C[5]]], v = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (let it = 0; it < 24; it++) { let p = 0, q = 1; for (const [i, j] of [[0, 1], [0, 2], [1, 2]]) if (Math.abs(a[i][j]) > Math.abs(a[p][q])) { p = i; q = j; }
    if (Math.abs(a[p][q]) < 1e-12) break; const th = 0.5 * Math.atan2(2 * a[p][q], a[q][q] - a[p][p]), c = Math.cos(th), s = Math.sin(th);
    for (let k = 0; k < 3; k++) { const x = a[k][p], y = a[k][q]; a[k][p] = c * x - s * y; a[k][q] = s * x + c * y; }
    for (let k = 0; k < 3; k++) { const x = a[p][k], y = a[q][k]; a[p][k] = c * x - s * y; a[q][k] = s * x + c * y; }
    for (let k = 0; k < 3; k++) { const x = v[k][p], y = v[k][q]; v[k][p] = c * x - s * y; v[k][q] = s * x + c * y; } }
  return [0, 1, 2].map((i) => ({ l: a[i][i], v: [v[0][i], v[1][i], v[2][i]] })).sort((x, y) => y.l - x.l); };
const buildRecard = (P, CARDS, GROW) => {
  const n = P.pos.length / 3, keep = (i) => P.uv[i * 2] >= LEAF_UMIN;
  let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (let i = 0; i < n; i += 5) if (keep(i)) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], P.pos[i * 3 + k]); mx[k] = Math.max(mx[k], P.pos[i * 3 + k]); }
  const ctr = mn.map((v, k) => (v + mx[k]) / 2), rad = mn.map((v, k) => (mx[k] - v) / 2);
  const key = (i, cs) => Math.floor((P.pos[i * 3] - mn[0]) / cs) + 4096 * (Math.floor((P.pos[i * 3 + 1] - mn[1]) / cs) + 4096 * Math.floor((P.pos[i * 3 + 2] - mn[2]) / cs));
  let lo = 0.05, hi = 3; for (let it = 0; it < 18; it++) { const cs = (lo + hi) / 2, set = new Set(); for (let i = 0; i < n; i += 9) if (keep(i)) set.add(key(i, cs)); if (set.size > CARDS) lo = cs; else hi = cs; }
  const cs = hi, cells = new Map();
  for (let i = 0; i < n; i++) { if (!keep(i)) continue; const k = key(i, cs); let c = cells.get(k); if (!c) cells.set(k, (c = new Float64Array(10)));
    const x = P.pos[i * 3], y = P.pos[i * 3 + 1], z = P.pos[i * 3 + 2]; c[0]++; c[1] += x; c[2] += y; c[3] += z; c[4] += x * x; c[5] += x * y; c[6] += x * z; c[7] += y * y; c[8] += y * z; c[9] += z * z; }
  const pos = [], nor = [], uv = [], col = [], ix = [];
  for (const c of cells.values()) { if (c[0] < 6) continue; const m = [c[1] / c[0], c[2] / c[0], c[3] / c[0]];
    const C = [c[4] / c[0] - m[0] * m[0], c[5] / c[0] - m[0] * m[1], c[6] / c[0] - m[0] * m[2], c[7] / c[0] - m[1] * m[1], c[8] / c[0] - m[1] * m[2], c[9] / c[0] - m[2] * m[2]];
    const E = eig3(C); let a1 = E[0].v, a2 = E[1].v, nn = E[2].v;
    /* --cone: trim the crown to a fir's pointed shape (cards outside the cone move in, and get smaller near the top) */
    let cone = 1; if (CONE) { const yk0 = (m[1] - mn[1]) / (mx[1] - mn[1]); cone = Math.min(1, Math.max(0.06, (1 - yk0) * CONE)); const R0 = Math.max(rad[0], rad[2]) * cone, dx = m[0] - ctr[0], dz = m[2] - ctr[2], dh = Math.hypot(dx, dz); if (dh > R0) { m[0] = ctr[0] + dx * R0 / dh; m[2] = ctr[2] + dz * R0 / dh; } }
    const out = [m[0] - ctr[0], 0, m[2] - ctr[2]]; const ol = Math.hypot(out[0], out[2]) || 1;
    if (a1[0] * out[0] + a1[2] * out[2] < 0) a1 = a1.map((v) => -v); /* tip away from the trunk */
    a1 = [a1[0], a1[1] - 0.25, a1[2]]; const l1 = Math.hypot(...a1); a1 = a1.map((v) => v / l1); /* sprigs droop a little */
    a2 = [a1[1] * nn[2] - a1[2] * nn[1], a1[2] * nn[0] - a1[0] * nn[2], a1[0] * nn[1] - a1[1] * nn[0]]; const l2 = Math.hypot(...a2) || 1; a2 = a2.map((v) => v / l2);
    const R = SPRIGS[Math.floor(rnd() * SPRIGS.length)], len = cs * GROW * (0.85 + rnd() * 0.35) * (0.55 + 0.45 * cone), wid = len * ((R[2] - R[0]) / (R[3] - R[1])) * 0.9;
    const base = m.map((v, k) => v - a1[k] * len * 0.35);
    const dpt = Math.min(1, Math.hypot((m[0] - ctr[0]) / rad[0], (m[2] - ctr[2]) / rad[2]) * 1.15), yk = (m[1] - mn[1]) / (mx[1] - mn[1]);
    const ao = (0.5 + 0.55 * Math.pow(dpt, 1.1)) * (0.85 + 0.2 * yk) * (0.92 + rnd() * 0.16), hueW = (rnd() - 0.5) * 0.08;
    const b0 = pos.length / 3, fl = rnd() < 0.5 ? 1 : -1;
    for (const [t, sd] of [[0, -1], [0, 1], [1, -1], [1, 1]]) {
      const p = [0, 1, 2].map((k) => base[k] + a1[k] * len * t + a2[k] * wid * 0.5 * sd * fl - (t * t) * len * 0.12 * (k === 1 ? 1 : 0));
      const d = [(p[0] - ctr[0]) / rad[0], (p[1] - ctr[1]) / rad[1] * 0.5, (p[2] - ctr[2]) / rad[2]]; const dl = Math.hypot(...d) || 1;
      let nv = [0, 1, 2].map((k) => (nn[k] * (nn[1] < 0 ? -1 : 1)) * 0.3 + (d[k] / dl) * 0.7 + (k === 1 ? 0.25 : 0)); const nl = Math.hypot(...nv); nv = nv.map((v) => v / nl);
      pos.push(...p); nor.push(...nv); uv.push(sd < 0 ? R[0] : R[2], t ? R[1] : R[3]); col.push(ao * (1 + hueW), ao, ao * (1 - hueW * 1.5)); }
    ix.push(b0, b0 + 2, b0 + 1, b0 + 1, b0 + 2, b0 + 3); }
  console.log('  recard cell', cs.toFixed(2) + 'm', 'cards', ix.length / 6, 'leaf tris', ix.length / 3);
  return { pos: new Float32Array(pos), nor: new Float32Array(nor), uv: new Float32Array(uv), col: new Float32Array(col), uv1: null, idx: new Uint32Array(ix), ctr, rad };
};
console.log('trunk'); const trunk = simplifyPart(prims.trunk, BARK, 0);
console.log('branches'); const br = simplifyPart(prims.branches, TWIGS, opt('twigmin', 1.6));
console.log('leaves'); const lv = SPRIGS ? buildRecard(prims.leaves, CARDS, GROW) : buildLeaves(prims.leaves, CARDS, GROW, 2);
/* LOD «far»: for trees 25 m+ away — fewer, bigger, flat cards and a rougher trunk (same textures) */
console.log('far trunk'); const trunkF = simplifyPart(prims.trunk, Math.round(BARK * 0.35), 0);
console.log('far branches'); const brF = simplifyPart(prims.branches, Math.round(TWIGS * 0.3), opt('twigmin', 1.6) * 1.6);
console.log('far leaves'); const lvF = SPRIGS ? buildRecard(prims.leaves, Math.round(CARDS * 0.4), GROW * 1.1) : buildLeaves(prims.leaves, Math.round(CARDS * 0.42), GROW * 1.45, 1);

/* ---------- textures ---------- */
const texDir = path.join(path.dirname(inp), 'textures');
const find = (re) => path.join(texDir, fs.readdirSync(texDir).find((f) => re.test(f)));
/* leaves: colour + separate alpha → RGBA. The see-through part is filled with the nearby leaf colour
   (blurred, alpha-weighted) so mipmaps on a phone don't draw dark halos around every leaf. */
const raw = async (s, ch) => (await s.resize(TEX, TEX).removeAlpha().toColourspace(ch === 1 ? 'b-w' : 'srgb').raw().toBuffer());
const re = (s) => new RegExp(s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
const rgb = await raw(sharp(find(re(optS('t-leaves', 'leaves_diff')))), 3), al = await raw(sharp(find(re(optS('t-alpha', 'leaves_alpha')))).greyscale(), 1);
/* see-through pixels take the blurred colour of the nearby opaque ones */
const pad = async (rgb, al, W, H) => { const N = W * H, pre = Buffer.alloc(N * 3);
  for (let i = 0; i < N; i++) for (let k = 0; k < 3; k++) pre[i * 3 + k] = Math.round(rgb[i * 3 + k] * al[i] / 255);
  const blur = async (b, ch) => sharp(b, { raw: { width: W, height: H, channels: ch } }).blur(Math.max(W, H) / 64).raw().toBuffer();
  const bp = await blur(pre, 3), ba = await blur(al, 1), rgba = Buffer.alloc(N * 4);
  for (let i = 0; i < N; i++) { const a = al[i] / 255, w = Math.max(1, ba[i]); for (let k = 0; k < 3; k++) rgba[i * 4 + k] = Math.round(rgb[i * 3 + k] * a + Math.min(255, bp[i * 3 + k] * 255 / w) * (1 - a)); rgba[i * 4 + 3] = al[i]; }
  return rgba; };
const leafTex = await sharp(await pad(rgb, al, TEX, TEX), { raw: { width: TEX, height: TEX, channels: 4 } }).webp({ quality: 82, alphaQuality: 90 }).toBuffer();
const barkTex = await sharp(find(re(optS('t-trunk', 'trunk_diff')))).resize(TEX / 2, TEX / 2).webp({ quality: 78 }).toBuffer();
const brTex = await sharp(find(re(optS('t-branches', 'branches_diff')))).resize(TEX / 4, TEX / 4).webp({ quality: 78 }).toBuffer();
/* 🌸 blossom atlas, drawn here (our own art): 3 rows, each one long loose cluster of small trumpet flowers */
let bloomTex = null;
if (BLOOM) { const W = 768, RH = 192, H = RH * 3; let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">`;
  const pal = ['#9b86d6', '#8a74c9', '#a996e0', '#b9a8ea', '#7d68bd', '#c4b5ef', '#9480cf'];
  for (let r = 0; r < 3; r++) { const cy = r * RH + RH / 2, bend = (rnd() - 0.5) * RH * 0.25;
    const axis = (t) => [W * (0.03 + 0.94 * t), cy + Math.sin(t * Math.PI) * bend];
    let d = 'M'; for (let i = 0; i <= 20; i++) { const [x, y] = axis(i / 20); d += `${x.toFixed(1)},${y.toFixed(1)} `; }
    svg += `<path d="${d}" stroke="#5b6b3a" stroke-width="4" fill="none"/>`;
    for (let b = 0; b < 9; b++) { const t = 0.12 + b * 0.09, [x, y] = axis(t), dir = b % 2 ? 1 : -1, l = RH * (0.22 + rnd() * 0.18) * Math.sin(Math.PI * t);
      svg += `<path d="M${x.toFixed(1)},${y.toFixed(1)} Q${(x + l * 0.5).toFixed(1)},${(y + dir * l * 0.4).toFixed(1)} ${(x + l).toFixed(1)},${(y + dir * l).toFixed(1)}" stroke="#66763f" stroke-width="2.5" fill="none"/>`; }
    const fl = []; for (let i = 0; i < 420; i++) { const t = Math.pow(rnd(), 0.9); const env = Math.pow(Math.sin(Math.PI * t), 0.7) * RH * 0.42; const [x, y] = axis(t);
      const g = (rnd() + rnd() + rnd() - 1.5) / 1.5; fl.push([x + (rnd() - 0.5) * 14, y + g * env, rnd()]); }
    fl.sort((a, b) => a[2] - b[2]);
    for (const [x, y, z] of fl) { const c = pal[Math.floor(rnd() * pal.length)], rx = 7 + rnd() * 6, ry = 4.5 + rnd() * 3, a = (rnd() * 360) | 0;
      svg += `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${a})"><ellipse rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" fill="${c}"/>`;
      svg += `<ellipse cx="${(rx * 0.45).toFixed(1)}" rx="${(ry * 0.95).toFixed(1)}" ry="${(ry * 0.95).toFixed(1)}" fill="#d9cdf7" opacity="${(0.45 + z * 0.4).toFixed(2)}"/>`;
      if (z > 0.6) svg += `<circle cx="${(rx * 0.55).toFixed(1)}" r="1.6" fill="#f3e9ff"/>`; svg += '</g>'; } }
  svg += '</svg>';
  const img = await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const px = img.data, N = W * H, brgb = Buffer.alloc(N * 3), bal = Buffer.alloc(N);
  for (let i = 0; i < N; i++) { brgb[i * 3] = px[i * 4]; brgb[i * 3 + 1] = px[i * 4 + 1]; brgb[i * 3 + 2] = px[i * 4 + 2]; bal[i] = px[i * 4 + 3]; }
  bloomTex = await sharp(await pad(brgb, bal, W, H), { raw: { width: W, height: H, channels: 4 } }).webp({ quality: 84, alphaQuality: 90 }).toBuffer();
  console.log('blossom atlas KB', (bloomTex.length / 1024) | 0); }
console.log('textures KB', (leafTex.length / 1024) | 0, (barkTex.length / 1024) | 0, (brTex.length / 1024) | 0);

/* ---------- write ---------- */
const doc = new Document(); doc.createExtension(EXTTextureWebP).setRequired(true);
const buf = doc.createBuffer(); const scene = doc.createScene();
const mkMat = (name, tex, extra = {}) => { const t = doc.createTexture(name).setImage(tex).setMimeType('image/webp');
  const mat = doc.createMaterial(name).setBaseColorTexture(t).setRoughnessFactor(1).setMetallicFactor(0).setDoubleSided(!!extra.ds);
  if (extra.alpha) mat.setAlphaMode('MASK').setAlphaCutoff(0.35); return mat; };
const MT = { trunk: mkMat('trunk', barkTex), branches: mkMat('branches', brTex), leaves: mkMat('leaves', leafTex, { alpha: true, ds: true }) };
if (bloomTex) MT.leaves.setEmissiveTexture(doc.createTexture('blossom').setImage(bloomTex).setMimeType('image/webp')); /* carried as the emissive slot; the game reads it as the blossom map */
const mk = (name, part, mat) => {
  const P = { ...part, pos: part.pos.map((v) => v * SCALE) };
  const prim = doc.createPrimitive().setMaterial(mat)
    .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(P.pos).setBuffer(buf))
    .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(P.nor).setBuffer(buf))
    .setAttribute('TEXCOORD_0', doc.createAccessor().setType('VEC2').setArray(P.uv).setBuffer(buf))
    .setIndices(doc.createAccessor().setType('SCALAR').setArray(P.idx).setBuffer(buf));
  if (P.uv1) prim.setAttribute('TEXCOORD_1', doc.createAccessor().setType('VEC2').setArray(P.uv1).setBuffer(buf));
  if (P.col) prim.setAttribute('COLOR_0', doc.createAccessor().setType('VEC3').setArray(P.col).setBuffer(buf));
  const mesh = doc.createMesh(name).addPrimitive(prim); scene.addChild(doc.createNode(name).setMesh(mesh));
};
mk('trunk', trunk, MT.trunk); mk('branches', br, MT.branches); mk('leaves', lv, MT.leaves);
mk('trunk_far', trunkF, MT.trunk); mk('branches_far', brF, MT.branches); mk('leaves_far', lvF, MT.leaves);
doc.getRoot().setDefaultScene(scene);
scene.setExtras({ crown: { c: lv.ctr.map((v) => +(v * SCALE).toFixed(3)), r: lv.rad.map((v) => +(v * SCALE).toFixed(3)) }, source: 'Poly Haven (CC0) — reduced for phones by tools/nature/build-tree.mjs' });
await doc.transform(dedup(), prune({ keepAttributes: true }), reorder({ encoder: MeshoptEncoder }), quantize());
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
await io.write(out, doc);
const tris = (trunk.idx.length + br.idx.length + lv.idx.length) / 3;
console.log('far LOD tris', (trunkF.idx.length + brF.idx.length + lvF.idx.length) / 3);
console.log('✅', out, (fs.statSync(out).size / 1024).toFixed(0) + ' KB', 'tris', tris, '(trunk', trunk.idx.length / 3, 'branches', br.idx.length / 3, 'leaves', lv.idx.length / 3 + ')');
