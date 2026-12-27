// وجه خاص: ملف وجه (صورة الوجه مركّبة على قالب راس شخص من الأشخاص).
// - من ملف على جهاز صاحبه: يتخزّن على نفس الجهاز (IndexedDB) بس.
// - خزنة صاحب المساحة: الملف يتقفل على جهازه بكلمة سر (PBKDF2 ٦٠٠ ألف لفّة → AES-GCM)، والسيرفر يحفظ الصندوق المقفول بس
//   ويعطيه لحساب Google حق صاحب المساحة بس. كلمة السر والملف المفتوح ما يطلعون من الجهاز.
// - للشريك: وقت الجلسة بس عبر القناة المباشرة المشفّرة، وبموافقته، ويبقى عنده بالذاكرة بس.
import * as THREE from 'three';
import { PEOPLE } from './lounge-real.js';
import { ownerToken } from './cloud-screen.js';

const DB = 'nwLoungeFace', ST = 'kv', MAX = 900000, GMAX = 200000, HMAX = 360000, CH = 30000;
const idb = () => new Promise((res, rej) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(ST); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
async function op(mode, fn) { const db = await idb(); try { return await new Promise((res, rej) => { const tx = db.transaction(ST, mode), q = fn(tx.objectStore(ST)); tx.oncomplete = () => res(q && q.result); tx.onerror = () => rej(tx.error); }); } finally { db.close(); } }

/* الملف: { k: 'nw-face', v: 1 أو 2, base: اسم الشخص اللي انبنى عليه، tex: صورة WebP/JPEG/PNG مضمّنة،
   geo (v2 بس، اختياري): شكل الراس { n: عدد نقاط الراس، s: حجم الخطوة، d: إزاحة كل نقطة xyz أرقام Int16 بـ base64 }،
   sk (v2 بس، اختياري): لون جلد الجسم عشان يركب على الوجه 'rrggbb'،
   hd (v3 بس، اختياري): راس أدق { n: عدد النقاط، s، p: مكان كل نقطة Int16، i: المثلثات Uint16، nt: عدد مثلثات الراس الأصلي،
      t: لكل نقطة رقم مثلث بالراس الأصلي Uint16، b: مكانها داخل المثلث (رقمين Uint16) — منه تاخذ الخامة والعظام والحركات } — أي شي ثاني نرفضه */
const B64 = /^[A-Za-z0-9+/]+={0,2}$/;
function checkGeo(g) {
  if (!g || typeof g !== 'object' || !Number.isInteger(g.n) || g.n < 1 || g.n > 20000) return null;
  if (typeof g.s !== 'number' || !Number.isFinite(g.s) || !(g.s > 0) || g.s > 1e-3) return null;
  if (typeof g.d !== 'string' || g.d.length > GMAX || g.d.length !== Math.ceil(g.n * 6 / 3) * 4 || !B64.test(g.d)) return null;
  return { n: g.n, s: g.s, d: g.d };
}
const b64n = (n) => Math.ceil(n / 3) * 4;
function checkHd(h) {
  if (!h || typeof h !== 'object' || !Number.isInteger(h.n) || h.n < 3 || h.n > 20000 || !Number.isInteger(h.nt) || h.nt < 1 || h.nt > 20000) return null;
  if (typeof h.s !== 'number' || !Number.isFinite(h.s) || !(h.s > 0) || h.s > 4) return null;
  for (const k of ['p', 'i', 't', 'b']) if (typeof h[k] !== 'string' || h[k].length > HMAX || !B64.test(h[k])) return null;
  if (h.p.length !== b64n(h.n * 6) || h.t.length !== b64n(h.n * 2) || h.b.length !== b64n(h.n * 4)) return null;
  if (h.p.length + h.i.length + h.t.length + h.b.length > HMAX) return null;
  const o = { n: h.n, nt: h.nt, s: h.s, p: h.p, i: h.i, t: h.t, b: h.b };
  /* الرموش (اختياري): كم تتحرك كل نقطة بقطعة الرموش عشان تركب على الجفن الجديد */
  if (h.l !== undefined) { if (!Number.isInteger(h.ln) || h.ln < 1 || h.ln > 20000 || typeof h.ls !== 'number' || !Number.isFinite(h.ls) || !(h.ls > 0) || h.ls > 4 || typeof h.l !== 'string' || h.l.length !== b64n(h.ln * 6) || !B64.test(h.l)) return null; o.ln = h.ln; o.ls = h.ls; o.l = h.l; }
  return o;
}
export function checkFace(o) {
  if (!o || typeof o !== 'object' || o.k !== 'nw-face' || (o.v !== 1 && o.v !== 2 && o.v !== 3)) return null;
  if (typeof o.base !== 'string' || !Object.prototype.hasOwnProperty.call(PEOPLE, o.base)) return null;
  if (typeof o.tex !== 'string' || o.tex.length > MAX || !/^data:image\/(webp|jpeg|png);base64,/.test(o.tex) || !B64.test(o.tex.slice(o.tex.indexOf(',') + 1))) return null;
  if (o.v === 1) return { k: 'nw-face', v: 1, base: o.base, tex: o.tex };
  const geo = o.geo === undefined ? null : checkGeo(o.geo); if (o.geo !== undefined && !geo) return null;
  if (o.sk !== undefined && (typeof o.sk !== 'string' || !/^[0-9a-f]{6}$/.test(o.sk))) return null;
  const hd = o.v === 3 && o.hd !== undefined ? checkHd(o.hd) : null; if (o.v === 3 && o.hd !== undefined && !hd) return null; if (o.v === 2 && o.hd !== undefined) return null;
  const f = { k: 'nw-face', v: o.v, base: o.base, tex: o.tex }; if (geo) f.geo = geo; if (o.sk) f.sk = o.sk; if (hd) f.hd = hd; return f;
}
/* الراس الأدق: نفكه لأرقام، وكل رقم يتأكد إنه بحدوده (المثلثات على نقاطه، ورقم المثلث بالراس الأصلي أقل من عدده) */
const bin = (s) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
function hdOf(h) {
  if (!h) return null;
  const P = new Int16Array(bin(h.p).buffer), Ib = bin(h.i), T = new Uint16Array(bin(h.t).buffer), Bb = new Uint16Array(bin(h.b).buffer);
  if (P.length !== h.n * 3 || T.length !== h.n || Bb.length !== h.n * 2 || Ib.length % 6 !== 0 || Ib.length / 6 > 60000) return null;
  const I = new Uint16Array(Ib.buffer); for (let k = 0; k < I.length; k++) if (I[k] >= h.n) return null;
  for (let k = 0; k < T.length; k++) if (T[k] >= h.nt) return null;
  const p = new Float32Array(h.n * 3), b = new Float32Array(h.n * 3), q = h.s / 32767;
  for (let k = 0; k < p.length; k++) p[k] = P[k] * q;
  for (let k = 0; k < h.n; k++) { let u = Bb[k * 2] / 65535, v = Bb[k * 2 + 1] / 65535; if (u + v > 1) { const z = u + v; u /= z; v /= z; } b[k * 3] = u; b[k * 3 + 1] = v; b[k * 3 + 2] = 1 - u - v; }
  let l = null; if (h.l) { const D = new Int16Array(bin(h.l).buffer); if (D.length !== h.ln * 3) return null; l = new Float32Array(D.length); const lq = h.ls / 32767; for (let k = 0; k < D.length; k++) l[k] = D[k] * lq; }
  return { n: h.n, nt: h.nt, p, i: I, t: T, b, l };
}
/* شكل الراس: نفكه مرة وحدة لأرقام (Float32 لكل نقطة xyz) */
function geoOf(g) {
  if (!g) return null; const b = atob(g.d), n3 = g.n * 3; if (b.length !== n3 * 2) return null;
  const out = new Float32Array(n3); for (let i = 0; i < n3; i++) { let v = b.charCodeAt(2 * i) | (b.charCodeAt(2 * i + 1) << 8); if (v > 32767) v -= 65536; out[i] = v * g.s; }
  return { n: g.n, d: out };
}
const idOf = async (s) => { const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))); return [...h.slice(0, 6)].map((b) => b.toString(16).padStart(2, '0')).join(''); };

/* الخامة: نفكّها مرة وحدة لكل ملف (نفس الخامة للمانيكان وللشخصية) */
const TEX = new Map();
export async function faceObj(f) {
  const id = await idOf(f.tex + (f.geo ? '|' + f.geo.s + '|' + f.geo.d : '') + (f.sk ? '|' + f.sk : '') + (f.hd ? '|' + f.hd.s + '|' + f.hd.p + f.hd.i + f.hd.t + f.hd.b + (f.hd.l || '') : ''));
  if (!TEX.has(id)) {
    TEX.set(id, (async () => {
      const bm = await createImageBitmap(await (await fetch(f.tex)).blob());
      if (bm.width < 64 || bm.height < 64 || bm.width > 2048 || bm.height > 2048) { bm.close(); throw new Error('size'); }
      const t = new THREE.Texture(bm); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; return t;
    })().catch((e) => { TEX.delete(id); throw e; }));
  }
  return { id, base: f.base, tex: await TEX.get(id), geo: geoOf(f.geo), hd: hdOf(f.hd), sk: f.sk || '', raw: f };
}

/* وجهي أنا (من جهازي) */
export async function myFace() { try { const f = checkFace(await op('readonly', (s) => s.get('face'))); return f ? await faceObj(f) : null; } catch (e) { return null; } }
export async function saveFace(f) { await op('readwrite', (s) => s.put(f, 'face')); return faceObj(f); }
export async function clearFace() { try { await op('readwrite', (s) => s.delete('face')); } catch (e) {} }
/* من ملف يختاره صاحبه: نقرأه ونتأكد منه (والصورة تنفك فعلاً) */
export async function readFaceFile(file) {
  if (!file || file.size > MAX + GMAX + HMAX + 4096) return null;
  let o = null; try { o = JSON.parse(await file.text()); } catch (e) { return null; }
  const f = checkFace(o); if (!f) return null;
  try { return await faceObj(f); } catch (e) { return null; }
}
export async function faceFromFile(file) { const fo = await readFaceFile(file); return fo ? saveFace(fo.raw) : null; }

/* الإرسال للشريك: قطع صغيرة، وكل قطعة رسالة */
/* v2/v3 بشكل راس: النص كله JSON (الخامة + الشكل + الراس الأدق)، وإلا الخامة بس مثل قبل */
export function faceChunks(fo, extra) { const s = fo.raw.v >= 2 ? JSON.stringify({ tex: fo.raw.tex, geo: fo.raw.geo, sk: fo.raw.sk, hd: fo.raw.hd }) : fo.raw.tex, n = Math.ceil(s.length / CH), out = []; for (let i = 0; i < n; i++) out.push({ t: 'fc', id: fo.id, b: fo.base, i, n, d: s.slice(i * CH, (i + 1) * CH), ...(extra || {}) }); return out; }
/* الاستقبال: نجمع القطع لملف واحد بس بنفس الوقت، بحد للحجم، والنتيجة تنفحص مثل الملف */
export class FaceRx {
  constructor() { this.id = ''; this.parts = null; this.got = 0; }
  take(d) {
    if (typeof d.id !== 'string' || !/^[0-9a-f]{12}$/.test(d.id) || typeof d.b !== 'string' || typeof d.d !== 'string' || d.d.length > CH) return null;
    const n = d.n, i = d.i; if (!Number.isInteger(n) || n < 1 || n > Math.ceil((MAX + GMAX + HMAX + 64) / CH) || !Number.isInteger(i) || i < 0 || i >= n) return null;
    if (d.id !== this.id || !this.parts || this.parts.length !== n) { this.id = d.id; this.parts = new Array(n).fill(null); this.got = 0; }
    if (this.parts[i] === null) { this.parts[i] = d.d; this.got++; }
    if (this.got < n) return null;
    const s = this.parts.join(''); this.parts = null; this.got = 0;
    if (s[0] !== '{') return checkFace({ k: 'nw-face', v: 1, base: d.b, tex: s });
    let o = null; try { o = JSON.parse(s); } catch (e) { return null; }
    return o && typeof o === 'object' ? checkFace({ k: 'nw-face', v: o.hd !== undefined ? 3 : 2, base: d.b, tex: o.tex, geo: o.geo, sk: o.sk, hd: o.hd }) : null;
  }
}

/* ===== 🔐 خزنة صاحب المساحة ===== */
export const VPW_MIN = 8;
const IT = 600000, AAD = new TextEncoder().encode('nw-vault-f1-v1');
const b64u = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64u = (s) => { const b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
async function keyFrom(pw, salt, it) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(String(pw).normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: it, hash: 'SHA-256' }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
/* 'ok' + البيانات، أو سبب: login (مو داخل) · no (حساب ثاني) · none (فاضية) · slow · setup · net */
async function vapi(body) {
  let t = null; try { t = await ownerToken(); } catch (e) { t = null; }
  if (!t) return { e: 'login' };
  let r; try { r = await fetch('/api/owner-vault', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...body, k: 'f1', idToken: t }), cache: 'no-store' }); } catch (e) { return { e: 'net' }; }
  let d = null; try { d = await r.json(); } catch (e) { d = null; }
  if (r.status === 403) return { e: 'no' }; if (r.status === 404) return { e: 'none' }; if (r.status === 429) return { e: 'slow' }; if (r.status === 503) return { e: 'setup' };
  return r.ok && d && d.ok ? { d } : { e: 'net' };
}
/* نقفل الملف بكلمة السر على الجهاز، ونرسل الصندوق بس */
export async function vaultSave(fo, pw) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), key = await keyFrom(pw, salt, IT);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: AAD }, key, new TextEncoder().encode(JSON.stringify(fo.raw))));
  const box = { v: 1, s: b64u(salt), iv: b64u(iv), it: IT, c: b64u(ct) };
  if (box.c.length > 1000000) return { e: 'big' };
  return vapi({ op: 'put', box });
}
/* ناخذ الصندوق ونفتحه بكلمة السر هنا. كلمة سر غلط → pw */
export async function vaultOpen(pw) {
  const r = await vapi({ op: 'get' }); if (r.e) return r;
  const b = r.d.box; let pt;
  try { const key = await keyFrom(pw, unb64u(b.s), b.it); pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64u(b.iv), additionalData: AAD }, key, unb64u(b.c)); } catch (e) { return { e: 'pw' }; }
  let f = null; try { f = checkFace(JSON.parse(new TextDecoder().decode(pt))); } catch (e) { f = null; }
  if (!f) return { e: 'bad' };
  try { return { fo: await faceObj(f) }; } catch (e) { return { e: 'bad' }; }
}
export const vaultDel = () => vapi({ op: 'del' });
