// 🌿 Turns small Poly Haven ground plants (CC0: grass clumps, ferns, flowers) into one light phone file.
// Every chosen clump is simplified, centred on x/z with its foot at y=0, kept at its real size (metres).
// One RGBA texture per source (colour + the separate alpha map, padded so the edges don't go dark).
//
//   node build-plants.mjs <out.glb> --tex 512 --src <dir>/<id>.gltf:<node>=<name>/<tris>,<node>=<name>/<tris> [--src …]
import { NodeIO, Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression, EXTTextureWebP } from '@gltf-transform/extensions';
import { quantize, reorder, prune } from '@gltf-transform/functions';
import { MeshoptSimplifier, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';
import path from 'node:path';
import fs from 'node:fs';

const args = process.argv.slice(2), out = args[0];
const opt = (k, d) => { const i = args.indexOf('--' + k); return i > 0 ? args[i + 1] : d; };
const TEX = +opt('tex', 512), SRCS = args.map((a, i) => (a === '--src' ? args[i + 1] : null)).filter(Boolean);
await MeshoptSimplifier.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const doc = new Document(); doc.createExtension(EXTTextureWebP).setRequired(true);
const buf = doc.createBuffer(), scene = doc.createScene();

/* colour × alpha, with the transparent area filled by a blur of the nearby colour (no dark halos when mip-mapped) */
const pad = async (rgb, al, W, H) => { const N = W * H, pre = Buffer.alloc(N * 3);
  for (let i = 0; i < N; i++) for (let k = 0; k < 3; k++) pre[i * 3 + k] = Math.round(rgb[i * 3 + k] * al[i] / 255);
  const blur = async (b, ch) => sharp(b, { raw: { width: W, height: H, channels: ch } }).blur(Math.max(W, H) / 64).raw().toBuffer();
  const bp = await blur(pre, 3), ba = await blur(al, 1), rgba = Buffer.alloc(N * 4);
  for (let i = 0; i < N; i++) { const a = al[i] / 255, w = Math.max(1, ba[i]); for (let k = 0; k < 3; k++) rgba[i * 4 + k] = Math.round(rgb[i * 3 + k] * a + Math.min(255, bp[i * 3 + k] * 255 / w) * (1 - a)); rgba[i * 4 + 3] = al[i]; }
  return rgba; };

let total = 0;
for (const spec of SRCS) {
  const [file, list] = spec.split(':'), src = await io.read(file), id = path.basename(file, '.gltf');
  const texDir = path.join(path.dirname(file), 'textures'), find = (re) => path.join(texDir, fs.readdirSync(texDir).find((f) => re.test(f)));
  const rgb = await sharp(find(/_diff_/)).resize(TEX, TEX).removeAlpha().raw().toBuffer();
  const al = await sharp(find(/_alpha_/)).resize(TEX, TEX).greyscale().raw().toBuffer();
  const tex = await sharp(await pad(rgb, al, TEX, TEX), { raw: { width: TEX, height: TEX, channels: 4 } }).webp({ quality: 82, alphaQuality: 90 }).toBuffer();
  const mat = doc.createMaterial(id).setBaseColorTexture(doc.createTexture(id).setImage(tex).setMimeType('image/webp')).setAlphaMode('MASK').setAlphaCutoff(0.4).setDoubleSided(true).setRoughnessFactor(1).setMetallicFactor(0);
  const nodes = src.getRoot().listNodes();
  for (const item of list.split(',')) {
    const [ni, rest] = item.split('='), [name, tgt] = rest.split('/'), node = nodes[+ni], target = +tgt;
    const p = node.getMesh().listPrimitives()[0];
    const P0 = p.getAttribute('POSITION').getArray(), N0 = p.getAttribute('NORMAL').getArray(), U0 = p.getAttribute('TEXCOORD_0').getArray(), I0 = Uint32Array.from(p.getIndices().getArray());
    /* some sources store every triangle twice (front + back) → keep one copy, the material is double-sided anyway */
    const seen = new Set(), o = []; for (let t = 0; t < I0.length; t += 3) { const k = [I0[t], I0[t + 1], I0[t + 2]].sort((a, b) => a - b).join(','); if (seen.has(k)) continue; seen.add(k); o.push(I0[t], I0[t + 1], I0[t + 2]); }
    const idx = Uint32Array.from(o), pos = new Float32Array(P0);
    let res = idx, err = 0;
    if (idx.length / 3 > target) for (const e of [0.01, 0.02, 0.05, 0.1, 0.2]) { [res, err] = MeshoptSimplifier.simplify(idx, pos, 3, target * 3, e, []); if (res.length <= target * 3 * 1.2) break; }
    const map = new Map(), P = [], Nn = [], U = [], I = new Uint32Array(res.length);
    for (let i = 0; i < res.length; i++) { const v = res[i]; let j = map.get(v); if (j === undefined) { j = map.size; map.set(v, j); P.push(P0[v * 3], P0[v * 3 + 1], P0[v * 3 + 2]); Nn.push(N0[v * 3], N0[v * 3 + 1], N0[v * 3 + 2]); U.push(U0[v * 2], U0[v * 2 + 1]); } I[i] = j; }
    let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], P[i + k]); mx[k] = Math.max(mx[k], P[i + k]); }
    const cx = (mn[0] + mx[0]) / 2, cz = (mn[2] + mx[2]) / 2; for (let i = 0; i < P.length; i += 3) { P[i] -= cx; P[i + 1] -= mn[1]; P[i + 2] -= cz; }
    const prim = doc.createPrimitive().setMaterial(mat)
      .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(new Float32Array(P)).setBuffer(buf))
      .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(new Float32Array(Nn)).setBuffer(buf))
      .setAttribute('TEXCOORD_0', doc.createAccessor().setType('VEC2').setArray(new Float32Array(U)).setBuffer(buf))
      .setIndices(doc.createAccessor().setType('SCALAR').setArray(I).setBuffer(buf));
    scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(prim)));
    console.log(name, node.getName(), I0.length / 3, '→', I.length / 3, 'tris', 'size', (mx[0] - mn[0]).toFixed(2), (mx[1] - mn[1]).toFixed(2), (mx[2] - mn[2]).toFixed(2), 'err', (+err).toFixed(3));
    total += I.length / 3;
  }
}
doc.getRoot().setDefaultScene(scene);
await doc.transform(prune(), reorder({ encoder: MeshoptEncoder }), quantize());
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
await io.write(out, doc);
console.log('✅', out, (fs.statSync(out).size / 1024).toFixed(0) + ' KB', total, 'tris');
