import fs from 'node:fs'; const B = (process.env.LIPS_DIR || 'lips-work') + '/'; import { LipsCore, CLS, IN } from '../../apps/shared/lips/lips-worklet.js';
export const wav = (k) => { const b = fs.readFileSync(B + 'corp/' + k + '.wav'); const s = new Float32Array((b.length - 44) >> 1); for (let i = 0; i < s.length; i++) s[i] = b.readInt16LE(44 + i * 2) / 32768; return { s, sr: b.readUInt32LE(24), al: JSON.parse(fs.readFileSync(B + 'corp/' + k + '.json')) }; };
/* حرف ← شكل فم (-1 = ما نتدرب عليه: ه ع ح تاخذ شكل الحركة اللي جنبها) */
export const cls = (c) => /[\s^$,.?!;:]/.test(c) ? 0 : 'aɑæʌɐɒ'.includes(c) ? 1 : 'iɪejɛ'.includes(c) ? 2 : 'uʊowɔ'.includes(c) ? 3 : 'mbp'.includes(c) ? 4 : 'sz'.includes(c) ? 5 : 'ʃʒ'.includes(c) ? 6 : 'fv'.includes(c) ? 7 : 'hʔʕħɹɚɝəɜ'.includes(c) ? -1 : 8;
export function spans(al) { const o = []; for (let i = 0; i < al.length; i++) { const [c, a, b] = al[i]; if (c === 'ˈ' || c === 'ˌ') { let j = i + 1; while (j < al.length && al[j][0] === '_') j++; if (al[j]) al[j] = [al[j][0], a, al[j][2]]; i = j - 1; continue; } if (c === '_' || c === 'ː' || c === 'ˤ' || c === '̪' || c === '̃') { if (o.length) o[o.length - 1][2] = b; continue; } o.push([cls(c), a, b, c]); } return o; }
let seed = 7; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
export function noise(kind, n, sr) { const o = new Float32Array(n); let a = 0, b = 0, c = 0; const f0 = 45 + rnd() * 60, ph = [0, 0, 0, 0, 0, 0], ch = [220, 277, 330, 440, 554, 659].map((f) => f * (0.8 + rnd() * 0.5)); let mod = 0;
  for (let i = 0; i < n; i++) { const w = rnd() * 2 - 1, t = i / sr; a += (w - a) * 0.02; b += (w - b) * 0.15;
    if (kind === 'wind') { mod += ((rnd() * 2 - 1) - mod) * 0.0003; o[i] = (a * 3 + b * 0.3) * (0.8 + mod * 20); }
    else if (kind === 'engine') { let s = 0; for (let k = 1; k <= 6; k++) s += Math.sin(2 * Math.PI * f0 * k * t + k) / k; o[i] = s * 0.25 + a * 2 + b * 0.2; }
    else if (kind === 'sea') o[i] = (b * 0.9 + w * 0.15) * (0.55 + 0.45 * Math.sin(t * 0.9 + 1) ** 2);
    else if (kind === 'music') { const q = Math.floor(t * 2) % 6; let s = 0; for (let k = 1; k <= 4; k++) s += Math.sin(2 * Math.PI * ch[q] * k * t) / k; o[i] = s * 0.3 * Math.exp(-((t * 2) % 1) * 2) + Math.sin(2 * Math.PI * ch[(q + 2) % 6] * 0.5 * t) * 0.15; }
    else o[i] = w * 0.3; }
  let e = 0; for (let i = 0; i < n; i++) e += o[i] * o[i]; e = Math.sqrt(e / n); for (let i = 0; i < n; i++) o[i] /= e; return o; }
export function aug(k, sp, o = {}) { const { s, sr, al } = wav(k), S = spans(al), n = Math.floor(s.length / sp), x = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i * sp, j = t | 0; x[i] = s[j] + ((s[j + 1] || 0) - s[j]) * (t - j); }
  if (o.eq) { const a = (rnd() - 0.5) * 1.2; let p = 0; for (let i = 0; i < n; i++) { const v = x[i]; x[i] = v - a * p; p = v; } let hp = 0, l = 0; const fc = 0.01 + rnd() * 0.06; for (let i = 0; i < n; i++) { l += (x[i] - l) * fc; x[i] -= l * 0.9; } }
  let e = 0; for (let i = 0; i < n; i++) e += x[i] * x[i]; e = Math.sqrt(e / n); const g = (o.gain || 0.06) / e; for (let i = 0; i < n; i++) x[i] *= g;
  if (o.nz) { const q = noise(o.nz, n, sr), a = (o.gain || 0.06) * 10 ** (-o.snr / 20); for (let i = 0; i < n; i++) x[i] += q[i] * a; } else for (let i = 0; i < n; i++) x[i] += (rnd() - 0.5) * 2e-4;
  const L = (sec) => { const p = sec * sr * sp; let lo = 0, hi = S.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (S[m][2] <= p) lo = m + 1; else hi = m; } return p >= S[lo][1] && p < S[lo][2] ? S[lo][0] : 0; };
  return { x, sr, L }; }
/* وسط الإطار رقم c بالثواني */
export const tOf = (c) => (c * 160 + 200) / 16000 + 0.0005;
if (process.argv[1].endsWith('feat.mjs')) {
  const out = fs.openSync(B + 'corp/train.bin', 'w'); let N = 0; const emit = (r) => { fs.writeSync(out, Buffer.from(r.buffer)); N++; };
  const go = (x, sr, L) => { const c = new LipsCore(sr), v = new Float32Array(IN + 1); let pv = -2; c.onfeat = () => { if (c.fi < 8) return; const q = c.ctx(v), y = L ? L(tOf(q)) : 0; if (y < 0) return; v[IN] = y; emit(v); }; c.push(x); };
  const NZ = ['wind', 'engine', 'sea', 'music', 'white'];
  for (const k of ['kristin', 'john', 'norman', 'ljspeech', 'bryce']) for (const sp of k === 'kristin' || k === 'ljspeech' ? [0.72, 0.85, 1, 1.12] : [0.78, 0.9, 1.05, 1.25, 1.4]) for (const m of [0, 1]) { const a = aug(k, sp, { eq: m > 0, gain: 0.02 + rnd() * 0.12, nz: m ? NZ[(rnd() * 5) | 0] : null, snr: 8 + rnd() * 18 }); go(a.x, a.sr, a.L); }
  for (const z of NZ) for (const g of [0.01, 0.05, 0.15]) { const q = noise(z, 22050 * 30, 22050); for (let i = 0; i < q.length; i++) q[i] *= g; go(q, 22050, null); }
  console.log(N, IN);
}
