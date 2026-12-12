// 🌳 Turns a heavy Poly Haven tree (CC0, millions of triangles) into a light phone tree.
//
//   cd tools/nature && npm i
//   node build-tree.mjs <in.gltf> <out.glb> [--cards 5200] [--grow 1.7] [--bark 2600] [--twigs 3200] [--scale 0.42]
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
const CARDS = opt('cards', 5200), GROW = opt('grow', 1.7), BARK = opt('bark', 2600), TWIGS = opt('twigs', 3200), SCALE = opt('scale', 0.42), TEX = opt('tex', 1024);
if (!inp || !out) { console.log('usage: node build-tree.mjs in.gltf out.glb'); process.exit(1); }

await MeshoptSimplifier.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const src = await io.read(inp);
const prims = {};
for (const m of src.getRoot().listMeshes()) for (const p of m.listPrimitives()) {
  const n = p.getMaterial().getName(); const key = /leaves/.test(n) ? 'leaves' : /trunk/.test(n) ? 'trunk' : 'branches';
  prims[key] = { pos: p.getAttribute('POSITION').getArray(), nor: p.getAttribute('NORMAL').getArray(), uv: p.getAttribute('TEXCOORD_0').getArray(), idx: p.getIndices().getArray(), mat: p.getMaterial() };
}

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
  for (const c of cards) { let x = 0, y = 0, z = 0; for (const i of c.v) { x += P.pos[i * 3]; y += P.pos[i * 3 + 1]; z += P.pos[i * 3 + 2]; } c.c = [x / c.v.length, y / c.v.length, z / c.v.length]; for (let k = 0; k < 3; k++) { cmin[k] = Math.min(cmin[k], c.c[k]); cmax[k] = Math.max(cmax[k], c.c[k]); } }
  const ctr = [(cmin[0] + cmax[0]) / 2, (cmin[1] + cmax[1]) / 2 + (cmax[1] - cmin[1]) * 0.05, (cmin[2] + cmax[2]) / 2], rad = [(cmax[0] - cmin[0]) / 2, (cmax[1] - cmin[1]) / 2, (cmax[2] - cmin[2]) / 2];
  // even spread: 3D grid, a few cards per cell, prefer the crown's outside (that is what you see)
  const cell = Math.cbrt(rad[0] * rad[1] * rad[2] * 8 / CARDS) * 1.35; const grid = new Map();
  for (const c of cards) { const k = c.c.map((v) => Math.floor(v / cell)).join(','); (grid.get(k) || grid.set(k, []).get(k)).push(c); }
  const pick = []; const per = Math.max(1, Math.round(CARDS / grid.size));
  for (const list of grid.values()) { for (let i = 0; i < per && list.length; i++) pick.push(list.splice(Math.floor(rnd() * list.length), 1)[0]); }
  while (pick.length > CARDS) pick.splice(Math.floor(rnd() * pick.length), 1);
  console.log('  cards', count, 'cells', grid.size, 'picked', pick.length, 'cell', cell.toFixed(2) + 'm');
  const pos = [], nor = [], uv = [], col = [], ix = [];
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
    for (const q of pts) {
      const p = q.p.map((v, k) => m[k] + (v - m[k]) * g);
      const d = p.map((v, k) => (v - ctr[k]) / rad[k]); const dl = Math.hypot(...d) || 1;
      const nn = [0, 1, 2].map((k) => cn[k] * 0.35 + (d[k] / dl) * 0.65); const nl = Math.hypot(...nn) || 1;
      pos.push(...p); nor.push(...nn.map((v) => v / nl)); uv.push(...q.uv);
      const yk = Math.max(0, Math.min(1, (p[1] - (ctr[1] - rad[1])) / (2 * rad[1]))); const a2 = ao * (0.85 + 0.15 * yk) * tint;
      col.push(a2 * (1 + hueW), a2, a2 * (1 - hueW * 1.5));
    }
    for (let s = 0; s < SEG; s++) { const a = base + s * 2, b = a + 1, c2 = a + 2, d = a + 3; ix.push(a, c2, b, b, c2, d); }
  }
  console.log('  leaf tris', ix.length / 3, 'crown centre', ctr.map((v) => v.toFixed(1)), 'radius', rad.map((v) => v.toFixed(1)));
  return { pos: new Float32Array(pos), nor: new Float32Array(nor), uv: new Float32Array(uv), col: new Float32Array(col), idx: new Uint32Array(ix), ctr, rad };
};

console.log('trunk'); const trunk = simplifyPart(prims.trunk, BARK, 0);
console.log('branches'); const br = simplifyPart(prims.branches, TWIGS, opt('twigmin', 1.6));
console.log('leaves'); const lv = buildLeaves(prims.leaves, CARDS, GROW, 2);
/* LOD «far»: for trees 25 m+ away — fewer, bigger, flat cards and a rougher trunk (same textures) */
console.log('far trunk'); const trunkF = simplifyPart(prims.trunk, Math.round(BARK * 0.35), 0);
console.log('far branches'); const brF = simplifyPart(prims.branches, Math.round(TWIGS * 0.3), opt('twigmin', 1.6) * 1.6);
console.log('far leaves'); const lvF = buildLeaves(prims.leaves, Math.round(CARDS * 0.42), GROW * 1.45, 1);

/* ---------- textures ---------- */
const texDir = path.join(path.dirname(inp), 'textures');
const find = (re) => path.join(texDir, fs.readdirSync(texDir).find((f) => re.test(f)));
/* leaves: colour + separate alpha → RGBA. The see-through part is filled with the nearby leaf colour
   (blurred, alpha-weighted) so mipmaps on a phone don't draw dark halos around every leaf. */
const raw = async (s, ch) => (await s.resize(TEX, TEX).removeAlpha().toColourspace(ch === 1 ? 'b-w' : 'srgb').raw().toBuffer());
const rgb = await raw(sharp(find(/leaves_diff/)), 3), al = await raw(sharp(find(/leaves_alpha/)).greyscale(), 1);
const N = TEX * TEX, pre = Buffer.alloc(N * 3);
for (let i = 0; i < N; i++) for (let k = 0; k < 3; k++) pre[i * 3 + k] = Math.round(rgb[i * 3 + k] * al[i] / 255);
const blur = async (b, ch) => sharp(b, { raw: { width: TEX, height: TEX, channels: ch } }).blur(TEX / 64).raw().toBuffer();
const bp = await blur(pre, 3), ba = await blur(al, 1), rgba = Buffer.alloc(N * 4);
for (let i = 0; i < N; i++) { const a = al[i] / 255, w = Math.max(1, ba[i]); for (let k = 0; k < 3; k++) rgba[i * 4 + k] = Math.round(rgb[i * 3 + k] * a + Math.min(255, bp[i * 3 + k] * 255 / w) * (1 - a)); rgba[i * 4 + 3] = al[i]; }
const leafTex = await sharp(rgba, { raw: { width: TEX, height: TEX, channels: 4 } }).webp({ quality: 82, alphaQuality: 90 }).toBuffer();
const barkTex = await sharp(find(/trunk_diff/)).resize(TEX / 2, TEX / 2).webp({ quality: 78 }).toBuffer();
const brTex = await sharp(find(/branches_diff/)).resize(TEX / 4, TEX / 4).webp({ quality: 78 }).toBuffer();
console.log('textures KB', (leafTex.length / 1024) | 0, (barkTex.length / 1024) | 0, (brTex.length / 1024) | 0);

/* ---------- write ---------- */
const doc = new Document(); doc.createExtension(EXTTextureWebP).setRequired(true);
const buf = doc.createBuffer(); const scene = doc.createScene();
const mkMat = (name, tex, extra = {}) => { const t = doc.createTexture(name).setImage(tex).setMimeType('image/webp');
  const mat = doc.createMaterial(name).setBaseColorTexture(t).setRoughnessFactor(1).setMetallicFactor(0).setDoubleSided(!!extra.ds);
  if (extra.alpha) mat.setAlphaMode('MASK').setAlphaCutoff(0.35); return mat; };
const MT = { trunk: mkMat('trunk', barkTex), branches: mkMat('branches', brTex), leaves: mkMat('leaves', leafTex, { alpha: true, ds: true }) };
const mk = (name, part, mat) => {
  const P = { ...part, pos: part.pos.map((v) => v * SCALE) };
  const prim = doc.createPrimitive().setMaterial(mat)
    .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(P.pos).setBuffer(buf))
    .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(P.nor).setBuffer(buf))
    .setAttribute('TEXCOORD_0', doc.createAccessor().setType('VEC2').setArray(P.uv).setBuffer(buf))
    .setIndices(doc.createAccessor().setType('SCALAR').setArray(P.idx).setBuffer(buf));
  if (P.col) prim.setAttribute('COLOR_0', doc.createAccessor().setType('VEC3').setArray(P.col).setBuffer(buf));
  const mesh = doc.createMesh(name).addPrimitive(prim); scene.addChild(doc.createNode(name).setMesh(mesh));
};
mk('trunk', trunk, MT.trunk); mk('branches', br, MT.branches); mk('leaves', lv, MT.leaves);
mk('trunk_far', trunkF, MT.trunk); mk('branches_far', brF, MT.branches); mk('leaves_far', lvF, MT.leaves);
doc.getRoot().setDefaultScene(scene);
scene.setExtras({ crown: { c: lv.ctr.map((v) => +(v * SCALE).toFixed(3)), r: lv.rad.map((v) => +(v * SCALE).toFixed(3)) }, source: 'Poly Haven (CC0) — reduced for phones by tools/nature/build-tree.mjs' });
await doc.transform(dedup(), prune(), reorder({ encoder: MeshoptEncoder }), quantize());
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
await io.write(out, doc);
const tris = (trunk.idx.length + br.idx.length + lv.idx.length) / 3;
console.log('far LOD tris', (trunkF.idx.length + brF.idx.length + lvF.idx.length) / 3);
console.log('✅', out, (fs.statSync(out).size / 1024).toFixed(0) + ' KB', 'tris', tris, '(trunk', trunk.idx.length / 3, 'branches', br.idx.length / 3, 'leaves', lv.idx.length / 3 + ')');
