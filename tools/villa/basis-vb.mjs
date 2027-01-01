// ضوء النقاط المفكوك: node basis-vb.mjs in <ملف.bin> <raw/> ← ثم basis_out.py vb ← ثم node basis-vb.mjs out <ملف.bin> <raw/> <ناتج.bin>
import { readFileSync, writeFileSync } from 'fs'; import { MeshoptDecoder as D } from '../../apps/saeq-albatal/lib/libs/meshopt_decoder.module.js';
await D.ready; const [, , cmd, bin, raw, dst] = process.argv, b = readFileSync(bin), n = b.readUInt32LE(4), J = JSON.parse(b.subarray(8, 8 + n)), base = 8 + n, V = J.meshes.filter((m) => m.st === 32);
if (cmd === 'in') {
  let o = 0; const L = [], T = V.reduce((a, m) => a + m.vc, 0), F = new Float32Array(T * 12);
  for (const m of V) { const v = new Uint8Array(m.vc * 32); D.decodeVertexBuffer(v, m.vc, 32, b.subarray(base + m.v[0], base + m.v[0] + m.v[1])); const u = new Uint16Array(v.buffer); for (let i = 0; i < m.vc; i++) { const q = (o + i) * 12; for (let k = 0; k < 3; k++) { F[q + k] = m.lo[k] + (u[i * 16 + k] / 65535) * m.ext; for (let c = 0; c < 3; c++) F[q + 3 + k * 3 + c] = v[i * 32 + 20 + k * 4 + c] / 255; } } L.push({ n: m.n, z: m.z, o, n: m.vc }); o += m.vc; }
  writeFileSync(raw + 'vb.in', Buffer.from(F.buffer)); writeFileSync(raw + 'vb.json', JSON.stringify(L)); console.log('meshes', L.length, 'verts', o);
} else {
  const { MeshoptEncoder: E } = await import(process.env.MO || '../mo/package/meshopt_encoder.module.js'); await E.ready; const a = new Uint8Array(readFileSync(raw + 'vb.out')), ch = [], L = []; let o = 0, p = 0;
  for (const m of V) { const e = E.encodeVertexBuffer(a.subarray(o, o + m.vc * 12), m.vc, 12); o += m.vc * 12; L.push([p, e.length, m.vc]); ch.push(Buffer.from(e)); p += e.length; const z = (4 - (p % 4)) % 4; if (z) { ch.push(Buffer.alloc(z)); p += z; } }
  let h = Buffer.from(JSON.stringify(L)); h = Buffer.concat([h, Buffer.alloc((4 - (h.length % 4)) % 4, 32)]); const hd = Buffer.alloc(8); hd.write('VLB1', 0); hd.writeUInt32LE(h.length, 4); writeFileSync(dst, Buffer.concat([hd, h, ...ch])); console.log('KB', (p + h.length) >> 10);
}
