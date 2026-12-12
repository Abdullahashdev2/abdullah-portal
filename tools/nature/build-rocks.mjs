// 🪨 Turns a Poly Haven rock set (CC0) into a light phone set: every rock simplified, centred,
// sized to ~2 m across, its bottom pushed a little into the ground; one shared colour + normal texture.
//
//   node build-rocks.mjs <in.gltf> <out.glb> [--tris 900] [--keep 0,1,2,3] [--tex 1024]
import { NodeIO, Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression, EXTTextureWebP } from '@gltf-transform/extensions';
import { quantize, reorder, prune } from '@gltf-transform/functions';
import { MeshoptSimplifier, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';
import path from 'node:path';
import fs from 'node:fs';

const args = process.argv.slice(2), inp = args[0], out = args[1];
const opt = (k, d) => { const i = args.indexOf('--' + k); return i > 0 ? args[i + 1] : d; };
const TRIS = +opt('tris', 900), TEX = +opt('tex', 1024), KEEP = opt('keep', '') ? opt('keep', '').split(',').map(Number) : null;
await MeshoptSimplifier.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const src = await io.read(inp);
const doc = new Document(); doc.createExtension(EXTTextureWebP).setRequired(true);
const buf = doc.createBuffer(), scene = doc.createScene();
const texDir = path.join(path.dirname(inp), 'textures'), find = (re) => path.join(texDir, fs.readdirSync(texDir).find((f) => re.test(f)));
const diff = await sharp(find(/_diff_/)).resize(TEX, TEX).webp({ quality: 80 }).toBuffer();
const nor = await sharp(find(/_nor_gl_/)).resize(TEX / 2, TEX / 2).webp({ quality: 86 }).toBuffer();
const mat = doc.createMaterial('rock').setBaseColorTexture(doc.createTexture('rock_diff').setImage(diff).setMimeType('image/webp'))
  .setNormalTexture(doc.createTexture('rock_nor').setImage(nor).setMimeType('image/webp')).setRoughnessFactor(1).setMetallicFactor(0);
let n = 0, total = 0;
src.getRoot().listNodes().forEach((node, ni) => {
  const mesh = node.getMesh(); if (!mesh || (KEEP && !KEEP.includes(ni))) return;
  const p = mesh.listPrimitives()[0], M = node.getWorldMatrix();
  const P0 = p.getAttribute('POSITION').getArray(), N0 = p.getAttribute('NORMAL').getArray(), U0 = p.getAttribute('TEXCOORD_0').getArray(), I0 = p.getIndices().getArray();
  const vc = P0.length / 3, pos = new Float32Array(vc * 3);
  for (let i = 0; i < vc; i++) { const x = P0[i * 3], y = P0[i * 3 + 1], z = P0[i * 3 + 2]; pos[i * 3] = M[0] * x + M[4] * y + M[8] * z + M[12]; pos[i * 3 + 1] = M[1] * x + M[5] * y + M[9] * z + M[13]; pos[i * 3 + 2] = M[2] * x + M[6] * y + M[10] * z + M[14]; }
  /* keep UV seams (LockBorder) so the texture stays glued on */
  const [res] = MeshoptSimplifier.simplify(Uint32Array.from(I0), pos, 3, TRIS * 3, 0.02, ['LockBorder']);
  const map = new Map(), P = [], Nn = [], U = [], I = new Uint32Array(res.length);
  for (let i = 0; i < res.length; i++) { const v = res[i]; let j = map.get(v); if (j === undefined) { j = map.size; map.set(v, j); P.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]);
    const nx = N0[v * 3], ny = N0[v * 3 + 1], nz = N0[v * 3 + 2]; const wx = M[0] * nx + M[4] * ny + M[8] * nz, wy = M[1] * nx + M[5] * ny + M[9] * nz, wz = M[2] * nx + M[6] * ny + M[10] * nz, l = Math.hypot(wx, wy, wz) || 1; Nn.push(wx / l, wy / l, wz / l); U.push(U0[v * 2], U0[v * 2 + 1]); } I[i] = j; }
  /* centre on x/z, ~2 m across, 15 % of the height under the ground */
  let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], P[i + k]); mx[k] = Math.max(mx[k], P[i + k]); }
  const s = 2 / Math.max(mx[0] - mn[0], mx[2] - mn[2]), cx = (mn[0] + mx[0]) / 2, cz = (mn[2] + mx[2]) / 2, y0 = mn[1] + (mx[1] - mn[1]) * 0.15;
  for (let i = 0; i < P.length; i += 3) { P[i] = (P[i] - cx) * s; P[i + 1] = (P[i + 1] - y0) * s; P[i + 2] = (P[i + 2] - cz) * s; }
  const prim = doc.createPrimitive().setMaterial(mat)
    .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(new Float32Array(P)).setBuffer(buf))
    .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(new Float32Array(Nn)).setBuffer(buf))
    .setAttribute('TEXCOORD_0', doc.createAccessor().setType('VEC2').setArray(new Float32Array(U)).setBuffer(buf))
    .setIndices(doc.createAccessor().setType('SCALAR').setArray(I).setBuffer(buf));
  scene.addChild(doc.createNode('rock' + n).setMesh(doc.createMesh('rock' + n).addPrimitive(prim)));
  console.log('rock' + n, node.getName(), I0.length / 3, '→', I.length / 3, 'tris, height', ((mx[1] - mn[1]) * s).toFixed(2) + 'm'); n++; total += I.length / 3;
});
doc.getRoot().setDefaultScene(scene);
await doc.transform(prune(), reorder({ encoder: MeshoptEncoder }), quantize());
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
await io.write(out, doc);
console.log('✅', out, (fs.statSync(out).size / 1024).toFixed(0) + ' KB', n, 'rocks', total, 'tris');
