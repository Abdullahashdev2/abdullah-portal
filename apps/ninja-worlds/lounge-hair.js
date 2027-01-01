/* الشعر: لمعة حقيقية تمشي بالعرض على الخصل مع اتجاه الضوء (خط أبيض رفيع وخط ثاني أعرض بلون الشعر)، وضوء يعدّي من أطراف الشعر إذا كان وراه.
   وشعر فوق الراس لمن ملفه ناقص من فوق (نواف). */
import * as THREE from 'three';

const _m = new THREE.Matrix4(), _a = new THREE.Vector3(), _b = new THREE.Vector3();
const GX = ['getX', 'getY', 'getZ', 'getW'], gc = (q, i, c) => q[GX[c]](i);
/* إطار الراس داخل إحداثيات القطعة: مركز الجمجمة ونصف قطرها واتجاه «فوق» */
function boneAt(sk, name, out) { const i = sk.bones.findIndex((b) => b.name === name); if (i < 0) return null; return out.setFromMatrixPosition(_m.copy(sk.boneInverses[i]).invert()); }
function axisUp(sk) {
  const h = boneAt(sk, 'Bip01_Head', _a), n = boneAt(sk, 'Bip01_Neck', _b); if (!h || !n) return null;
  const d = h.clone().sub(n), q = d.length(), A = [Math.abs(d.x), Math.abs(d.y), Math.abs(d.z)], k = A.indexOf(Math.max(...A)), up = new THREE.Vector3().setComponent(k, Math.sign(d.getComponent(k)) || 1); return { h: h.clone(), up, q };
}
/* نسبة ارتفاع أعلى الراس فوق عظمة الراس (من قطعة الراس نفسها)، ونستخدمها لقطعة الخصل اللي لها إحداثيات ثانية */
export function hairFrame(scene) {
  if (scene.userData.nwHF !== undefined) return scene.userData.nwHF; let r = null;
  scene.traverse((s) => { if (r || !s.isSkinnedMesh || !/_head$/.test(s.name)) return; const F = axisUp(s.skeleton); if (!F) return; const P = s.geometry.attributes.position; let t = 0; for (let i = 0; i < P.count; i++) t = Math.max(t, _a.fromBufferAttribute(P, i).sub(F.h).dot(F.up)); r = t / F.q; });
  return (scene.userData.nwHF = r);
}
export function hairUniforms(sk, ratio) {
  const U = { uHQ: { value: new THREE.Vector3() }, uHU: { value: new THREE.Vector3(0, 0, 1) }, uHA: { value: new THREE.Vector3(1, 0, 0) }, uHB: { value: new THREE.Vector3(0, 1, 0) }, uHR: { value: 1 } }, F = axisUp(sk);
  if (!F || !ratio) { U.uHR.value = 1e6; return U; } const T = F.q * ratio; U.uHU.value.copy(F.up); U.uHR.value = T * 0.56; U.uHQ.value.copy(F.h).addScaledVector(F.up, T * 0.44);
  U.uHA.value.set(F.up.y, F.up.z, F.up.x); U.uHB.value.crossVectors(F.up, U.uHA.value); return U;
}
const VP = 'uniform vec3 uHQ, uHU;\nuniform float uHR;\nvarying vec3 vNwT;\nvarying vec3 vNwQ;\n';
/* اتجاه الخصلة: من فوق الراس لبرّا وبعدها لتحت */
const VT = `
 { vec3 r = (position - uHQ) / uHR; float h = dot(r, uHU), tp = smoothstep(0.15, 1.0, h); vec3 la = r - uHU * h, d = la * (0.15 + 1.5 * tp) - uHU * (1.0 - 0.9 * tp), n0 = normalize(normal), t = d - n0 * dot(d, n0);
#ifdef USE_SKINNING
   t = vec4(skinMatrix * vec4(t, 0.0)).xyz;
#endif
   vNwT = normalize(normalMatrix * t + vec3(1e-6)); vNwQ = r; }`;
/* خصل الشعر (ورق مسطّح): اتجاه السطح يصير مثل كرة ناعمة، فما تبان كل ورقة لحالها بلون */
const VN = '#include <beginnormal_vertex>\n objectNormal = normalize(mix(objectNormal, normalize(position - uHQ + vec3(1e-5)), 0.82));';
export const hairVert = (vs, cards) => VP + (cards ? vs.replace('#include <beginnormal_vertex>', VN) : vs).replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>' + VT);
export const HAIR_FP = `uniform vec3 uHU, uHA, uHB;
varying vec3 vNwT;
varying vec3 vNwQ;
float nwHw = 0.0, nwHj = 0.5;
vec3 nwTv = vec3(0.0, 1.0, 0.0);
float nwH1(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float nwVn(vec2 p){ vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return mix(mix(nwH1(i), nwH1(i + vec2(1.0, 0.0)), f.x), mix(nwH1(i + vec2(0.0, 1.0)), nwH1(i + vec2(1.0, 1.0)), f.x), f.y); }
`;
/* قبل الإضاءة: كم هذي النقطة شعر (w)، وميلان كل خصلة شوي عن جارتها */
export const hairSet = (w) => `
 nwHw = ${w}; if (nwHw > 0.01) {
  float nwAn = atan(dot(vNwQ, uHB), dot(vNwQ, uHA)), nwHt = dot(vNwQ, uHU), nwLu = dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1)), nwFd = 1.0 - smoothstep(0.35, 1.1, length(fwidth(vNwQ)) * 46.0);
  float nwSt = nwVn(vec2(nwAn * 46.0 + 61.0, nwHt * 3.0 + 9.0)) * 0.6 + nwVn(vec2(nwAn * 17.0 + 31.0, nwHt * 1.7 + 4.0)) * 0.4;
  nwHj = clamp(mix(0.5, nwSt, 0.75 * nwFd) + clamp(nwLu * 5.0 - 0.15, -0.2, 0.35), 0.0, 1.0);
  nwTv = normalize(vNwT - normal * dot(vNwT, normal) + vec3(1e-5));
  material.specularColor *= 1.0 - 0.94 * nwHw; material.specularF90 *= 1.0 - 0.94 * nwHw; material.diffuseColor = material.diffuseColor * (1.0 + nwHw * (0.5 * nwHj - 0.1)) + nwHw * vec3(0.0062, 0.0043, 0.0034) * (0.5 + nwHj); }
`;
export const HAIR_LIT = `
 if (nwHw > 0.01) { vec3 nwLd = directLight.direction, nwHv = normalize(nwLd + geometryViewDir); float nwNl = dot(geometryNormal, nwLd), nwJ = (nwHj - 0.5) * 0.5;
  float d1 = dot(normalize(nwTv + geometryNormal * (0.12 + nwJ)), nwHv), d2 = dot(normalize(nwTv + geometryNormal * (nwJ - 0.14)), nwHv);
  float s1 = pow(max(1.0 - d1 * d1, 0.0), 70.0), s2 = pow(max(1.0 - d2 * d2, 0.0), 11.0), at = saturate(nwNl * 0.8 + 0.22);
  float tr = pow(saturate(-dot(nwLd, geometryViewDir)), 3.0) * pow(1.0 - saturate(dot(geometryNormal, geometryViewDir)), 2.0);
  reflectedLight.directDiffuse += nwHw * 0.8 * (saturate((nwNl + 0.4) / 1.4) - saturate(nwNl)) * directLight.color * BRDF_Lambert( material.diffuseColor );
  reflectedLight.directSpecular += nwHw * directLight.color * (at * (s1 * 0.05 * (0.25 + 1.5 * nwHj) + s2 * (material.diffuseColor * 0.62 + 0.005) * (0.4 + 1.2 * nwHj)) + tr * (material.diffuseColor * 2.0 + 0.01) * vec3(1.0, 0.7, 0.42)); }`;
const LIT = () => THREE.ShaderChunk.lights_physical_pars_fragment.replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );', (x) => x + HAIR_LIT);
/* شق رفيع بالقماش عند ياقة الظهر (من الملف الأصلي): نخيط الحافتين ببعض بنفس لون الظهر */
export function stitch(g0, sk) {
  if (g0.userData.nwSt) return g0.userData.nwSt; const F = axisUp(sk), I = g0.index, P = g0.attributes.position, n = P.count; if (!F || !I) return g0; const nk = boneAt(sk, 'Bip01_Neck', new THREE.Vector3());
  const key = (i) => Math.round(P.getX(i) * 1e4) + '_' + Math.round(P.getY(i) * 1e4) + '_' + Math.round(P.getZ(i) * 1e4), id = new Map(), m = new Int32Array(n); for (let i = 0; i < n; i++) { const k = key(i); if (!id.has(k)) id.set(k, i); m[i] = id.get(k); }
  const E = new Map(); for (let t = 0; t < I.count; t += 3) for (const [x, y] of [[0, 1], [1, 2], [2, 0]]) { const p = I.getX(t + x), q = I.getX(t + y), a = m[p], b = m[q], k = a < b ? a + '_' + b : b + '_' + a; E.set(k, E.has(k) ? null : [p, q]); }
  const nx = new Map(); for (const e of E.values()) if (e) nx.set(m[e[1]], e[0]); const seen = new Set(), add = [], src = [], uvOf = [], off = [], CH = [], V = (i, o) => o.fromBufferAttribute(P, i), A = new THREE.Vector3(F.up.y, F.up.z, F.up.x), B = new THREE.Vector3().crossVectors(F.up, A);
  for (const s of nx.keys()) {
    if (seen.has(s)) continue; const L = []; let c = s; while (nx.has(c) && !seen.has(c)) { seen.add(c); L.push(nx.get(c)); c = m[nx.get(c)]; } if (L.length < 16 || L.length > 30) continue;
    const C = new THREE.Vector3(); for (const i of L) C.add(V(i, _a)); C.multiplyScalar(1 / L.length); if (C.distanceTo(nk) > 0.06 * (F.q / 0.1)) continue;
    /* الحافتين: من أبعد نقطة يمين لأبعد نقطة يسار */
    const wide = new THREE.Vector3(); let bw = 0; for (const ax of [A, B]) { let a = 1e9, b = -1e9; for (const i of L) { const d = V(i, _a).dot(ax); a = Math.min(a, d); b = Math.max(b, d); } if (b - a > bw) { bw = b - a; wide.copy(ax); } }
    let l = 0, r = 0; L.forEach((i, j) => { const d = V(i, _a).dot(wide); if (d < V(L[l], _b).dot(wide)) l = j; if (d > V(L[r], _b).dot(wide)) r = j; });
    const walk = (a, b, st) => { const o = [L[a]]; for (let j = a; j !== b;) { j = (j + st + L.length) % L.length; o.push(L[j]); } return o; }, up = (Q) => Q.reduce((t, i) => t + V(i, _a).dot(F.up), 0) / Q.length; let X = walk(l, r, 1), Y = walk(l, r, -1); const fwd = up(X) < up(Y); if (!fwd) { const t = X; X = Y; Y = t; }
    /* شق رفيع بس: فتحة الصدر العريضة ما نلمسها */
    let sw = 0; for (const i of Y) { let d = 1e9; for (const q of X) d = Math.min(d, V(i, _a).distanceTo(V(q, _b))); sw = Math.max(sw, d); } if (sw > 0.05) continue;
    CH.push({ h: C.dot(F.up), X, Y, wide });
    /* الحافة اللي فوق ننسخ نقاطها بلون أقرب نقطة تحتها، فما يتمدد لون الياقة */
    const Yn = Y.map((i) => { let b = X[0], bd = 1e9; for (const q of X) { const d = V(i, _a).distanceTo(V(q, _b)); if (d < bd) { bd = d; b = q; } } src.push(i); uvOf.push(b); return n + src.length - 1; });
    let i = 0, j = 0; while (i < X.length - 1 || j < Y.length - 1) { const di = i < X.length - 1 ? V(X[i + 1], _a).distanceTo(V(Y[j], _b)) : 1e9, dj = j < Y.length - 1 ? V(Y[j + 1], _a).distanceTo(V(X[i], _b)) : 1e9; const t = di <= dj ? [X[i], X[++i], Yn[j]] : [X[i], Yn[j + 1], Yn[j++]]; if (fwd) add.push(t[0], t[1], t[2]); else add.push(t[0], t[2], t[1]); }
  }
  /* وبين الياقة والظهر فراغ ثاني (حلقتين فوق بعض): نوصلهم من ورا بس، ومن الوجهين */
  if (CH.length === 2) { CH.sort((a, b) => a.h - b.h); const w = CH[0].wide, hw = F.q * 1.15, cut = (Q) => Q.filter((i) => Math.abs(V(i, _a).sub(nk).dot(w)) < hw), X = cut(CH[0].Y), Y = cut(CH[1].X); let i = 0, j = 0; const u1 = CH[0].X[CH[0].X.length >> 2], vn = new Map(), N1 = (q, h) => { const k = q + (h ? 'h' : ''); if (!vn.has(k)) { src.push(q); uvOf.push(u1); off[src.length - 1] = h; vn.set(k, n + src.length - 1); } return vn.get(k); }, T = (a, b, c) => { for (const h of [0, 0.003]) { const A1 = N1(a, h), B1 = N1(b, h), C1 = N1(c, h); add.push(A1, B1, C1, A1, C1, B1); } };
    if (X.length > 1 && Y.length > 1) while (i < X.length - 1 || j < Y.length - 1) { const di = i < X.length - 1 ? V(X[i + 1], _a).distanceTo(V(Y[j], _b)) : 1e9, dj = j < Y.length - 1 ? V(Y[j + 1], _a).distanceTo(V(X[i], _b)) : 1e9; if (di <= dj) T(X[i], X[++i], Y[j]); else T(X[i], Y[j + 1], Y[j++]); } }
  if (!add.length) return g0; const M = src.length, g = new THREE.BufferGeometry();
  for (const [k, q] of Object.entries(g0.attributes)) { const S = q.itemSize, o = k === 'skinIndex' ? new Uint16Array((n + M) * S) : new Float32Array((n + M) * S); for (let i = 0; i < n; i++) for (let c = 0; c < S; c++) o[i * S + c] = gc(q, i, c); for (let i = 0; i < M; i++) for (let c = 0; c < S; c++) o[(n + i) * S + c] = gc(q, k === 'uv' || k === 'normal' ? uvOf[i] : src[i], c); g.setAttribute(k, new THREE.BufferAttribute(o, S)); }
  /* طبقة ثانية أبعد ٣ ملم عن الرقبة عشان ما يطلع الجلد منها */
  { const Q = g.attributes.position; for (let i = 0; i < M; i++) { if (!off[i]) continue; V(src[i], _a); _b.copy(_a).sub(nk); _b.addScaledVector(F.up, -_b.dot(F.up)).normalize(); _a.addScaledVector(_b, off[i]); Q.setXYZ(n + i, _a.x, _a.y, _a.z); } }
  g.setIndex([...Array.from({ length: I.count }, (_, i) => I.getX(i)), ...add]); g.userData = { ...g0.userData }; return (g0.userData.nwSt = g);
}
/* راس ناقص من فوق (كان عليه غطا بالملف الأصلي وانشال): نشيل القطع الطايرة، ونبني فوق الفتحة شعر مموّج بنفس خامة شعره.
   الدوائر تطلع من حد الفتحة لفوق مثل شكل الجمجمة، وكل نقطة تاخذ وزن أقرب نقطة من الحد فتتحرك مع الراس */
export function crown(g0, sk) {
  if (g0.userData.nwCrown) return g0.userData.nwCrown; const F = axisUp(sk), I = g0.index, P = g0.attributes.position, n = P.count; if (!F || !I) return g0;
  const V = (i, o) => o.fromBufferAttribute(P, i), key = (i) => Math.round(P.getX(i) * 2e4) + '_' + Math.round(P.getY(i) * 2e4) + '_' + Math.round(P.getZ(i) * 2e4), id = new Map(), m = new Int32Array(n);
  for (let i = 0; i < n; i++) { const k = key(i); if (!id.has(k)) id.set(k, i); m[i] = id.get(k); }
  /* القطع المتصلة: نخلي اللي يوصل لتحت، ونشيل اللي كله فوق (الطوق) */
  const fa = new Int32Array(n).map((_, i) => i), rt = (x) => { while (fa[x] !== x) x = fa[x] = fa[fa[x]]; return x; }; for (let t = 0; t < I.count; t += 3) { const a = rt(m[I.getX(t)]), b = rt(m[I.getX(t + 1)]), c = rt(m[I.getX(t + 2)]); fa[b] = a; fa[rt(c)] = a; }
  const hg = (i) => V(i, _a).sub(F.h).dot(F.up) / F.q, lo = new Map(); let top = 0; for (let i = 0; i < n; i++) { const r = rt(m[i]), h = hg(i); lo.set(r, Math.min(lo.get(r) ?? 1e9, h)); top = Math.max(top, h); }
  const idx = [], E = new Map(); for (let t = 0; t < I.count; t += 3) { const q = [I.getX(t), I.getX(t + 1), I.getX(t + 2)]; if (lo.get(rt(m[q[0]])) > top * 0.55) continue; idx.push(...q); for (const [x, y] of [[0, 1], [1, 2], [2, 0]]) { const a = m[q[x]], b = m[q[y]], k = a < b ? a + '_' + b : b + '_' + a; E.set(k, E.has(k) ? null : [q[x], q[y]]); } }
  /* حد الفتحة: أطول حلقة مفتوحة فوق */
  const nx = new Map(); for (const e of E.values()) if (e && hg(e[0]) > top * 0.35 && hg(e[1]) > top * 0.35) nx.set(m[e[1]], e[0]); let ring = []; const seen = new Set();
  for (const s of nx.keys()) { if (seen.has(s)) continue; const L = []; let c = s; while (nx.has(c) && !seen.has(c)) { seen.add(c); L.push(nx.get(c)); c = m[nx.get(c)]; } if (L.length > ring.length) ring = L; }
  if (ring.length < 8) return g0;
  const A = new THREE.Vector3(F.up.y, F.up.z, F.up.x), B = new THREE.Vector3().crossVectors(F.up, A), C = new THREE.Vector3(); for (const i of ring) C.add(V(i, _a)); C.multiplyScalar(1 / ring.length);
  const N = ring.length, K = 9, H = Math.max((top - hg(ring[0])) * F.q, 0), at = g0.attributes, out = {}, src = [], pos = [], uv = [], pk = new THREE.Vector3().copy(F.h).addScaledVector(F.up, top * 0.985 * F.q); pk.addScaledVector(A, _b.copy(C).sub(pk).dot(A)).addScaledVector(B, _b.copy(C).sub(pk).dot(B));
  /* أغمق مكان بخلفية شعره: منه ناخذ اللون */
  let bk = ring[0]; for (const i of ring) if (hg(i) < hg(bk)) bk = i; const u0 = at.uv.getX(bk), v0 = at.uv.getY(bk), b0 = V(bk, new THREE.Vector3()); let du = 0, dv = 0; { let best = 1e9; for (let i = 0; i < n; i++) { if (rt(m[i]) !== rt(m[bk])) continue; const d = V(i, _a).sub(b0), dn = -d.dot(F.up) / F.q, l = Math.abs(d.length() / F.q - 0.45); if (dn > 0.3 && l < best) { best = l; du = at.uv.getX(i) - u0; dv = at.uv.getY(i) - v0; } } }
  for (let k = 0; k <= K; k++) for (let j = 0; j < (k === K ? 1 : N); j++) {
    const i = ring[j], p = V(i, _a), t = k / K, a = (t * Math.PI) / 2; _b.copy(p).sub(C); const x = _b.dot(A), y = _b.dot(B), z = _b.dot(F.up), zk = _a.copy(pk).sub(C).dot(F.up), c = k === K ? 0 : Math.cos(a) ** 0.82, s = Math.sin(a) ** 0.92, an = Math.atan2(y, x), wv = k ? Math.sin(t * Math.PI) * 0.03 * F.q * (Math.sin(an * 7 + t * 9) + 0.6 * Math.sin(an * 13 - t * 14 + 1)) : 0;
    _b.copy(C).addScaledVector(A, x * c * (1 + 0.03 * Math.sin(t * Math.PI))).addScaledVector(B, y * c * (1 + 0.03 * Math.sin(t * Math.PI))).addScaledVector(F.up, z + (zk - z) * s + wv); pos.push(_b.x, _b.y, _b.z); src.push(i); const w = 0.05 + 0.07 * Math.abs(Math.sin(an * 1.5 + t * 2)); uv.push(u0 + du * w, v0 + dv * w);
  }
  const M = pos.length / 3; for (let k = 0; k < K; k++) for (let j = 0; j < N; j++) { const a = n + k * N + j, b = n + k * N + ((j + 1) % N), c = k + 1 === K ? n + K * N : n + (k + 1) * N + j, d = k + 1 === K ? c : n + (k + 1) * N + ((j + 1) % N); idx.push(a, b, d); if (c !== d) idx.push(a, d, c); }
  const g = new THREE.BufferGeometry(), wide = (q, f) => { const S = q.itemSize, o = new Float32Array((n + M) * S); for (let i = 0; i < n; i++) for (let c = 0; c < S; c++) o[i * S + c] = gc(q, i, c); for (let i = 0; i < M; i++) for (let c = 0; c < S; c++) o[(n + i) * S + c] = f(i, c, q); return new THREE.BufferAttribute(o, S); };
  for (const [k, q] of Object.entries(at)) out[k] = k === 'position' ? wide(q, (i, c) => pos[i * 3 + c]) : k === 'uv' ? wide(q, (i, c) => uv[i * 2 + c]) : k === 'skinIndex' ? new THREE.Uint16BufferAttribute(wide(q, (i, c, a) => gc(a, src[i], c)).array, 4) : wide(q, (i, c, a) => (k === 'nwY' || k === 'nwC' || k === 'nwR' ? 0 : gc(a, src[i], c)));
  if (!out._hair) out._hair = new THREE.BufferAttribute(new Float32Array(n + M), 1); out._hair.array.fill(1, n); for (const k in out) g.setAttribute(k, out[k]);
  /* اتجاه الأسطح للقطعة الجديدة بس، ومتأكدين إنها لبرّا */
  const T = [], Nn = new Float32Array(M * 3), P2 = out.position, O = C.clone().addScaledVector(F.up, -0.5 * F.q), i0 = idx.length; for (let t = idx.length - 1; t >= 0 && idx[t - 2] >= n && idx[t] >= n && idx[t - 1] >= n; t -= 3) T.push(t - 2);
  const q0 = new THREE.Vector3(), q1 = new THREE.Vector3(), q2 = new THREE.Vector3(); let fl = 0; for (const t of T) { q0.fromBufferAttribute(P2, idx[t]); q1.fromBufferAttribute(P2, idx[t + 1]).sub(q0); q2.fromBufferAttribute(P2, idx[t + 2]).sub(q0); q1.cross(q2); fl += q1.dot(q2.copy(q0).sub(O)) > 0 ? 1 : -1; for (const c of [0, 1, 2]) { const e = (idx[t + c] - n) * 3; Nn[e] += q1.x; Nn[e + 1] += q1.y; Nn[e + 2] += q1.z; } }
  if (fl < 0) for (const t of T) { const a = idx[t]; idx[t] = idx[t + 1]; idx[t + 1] = a; } for (let i = 0; i < M; i++) { const s = (fl < 0 ? -1 : 1) / (Math.hypot(Nn[i * 3], Nn[i * 3 + 1], Nn[i * 3 + 2]) || 1); if (i >= N) for (let c = 0; c < 3; c++) out.normal.array[(n + i) * 3 + c] = Nn[i * 3 + c] * s; }
  g.setIndex(idx); g.morphTargetsRelative = g0.morphTargetsRelative; for (const [k, L] of Object.entries(g0.morphAttributes)) g.morphAttributes[k] = L.map((q) => { const o = wide(q, (i, c, a) => (g0.morphTargetsRelative ? 0 : k === 'position' ? pos[i * 3 + c] : gc(a, src[i], c))); o.name = q.name; return o; });
  g.userData = { ...g0.userData }; return (g0.userData.nwCrown = g);
}
/* خامة الخصل (والرموش بنفس القطعة) */
export function hairMat(m0, sk, ratio) {
  const m = m0.clone(); m.roughness = Math.max(m.roughness, 0.72); m.metalness = 0; const U = hairUniforms(sk, ratio);
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U); sh.vertexShader = hairVert(sh.vertexShader, true);
    sh.fragmentShader = HAIR_FP + sh.fragmentShader.replace('#include <lights_physical_pars_fragment>', LIT())
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n#ifdef DOUBLE_SIDED\n normal *= faceDirection;\n#endif')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>' + hairSet('1.0'));
  };
  m.customProgramCacheKey = () => 'nwHair1'; return m;
}
