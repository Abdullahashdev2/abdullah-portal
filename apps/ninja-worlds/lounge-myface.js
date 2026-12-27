// وجه خاص: ملف وجه (صورة الوجه مركّبة على قالب راس شخص من الأشخاص).
// - من ملف على جهاز صاحبه: يتخزّن على نفس الجهاز (IndexedDB) بس.
// - خزنة صاحب المساحة: الملف يتقفل على جهازه بكلمة سر (PBKDF2 ٦٠٠ ألف لفّة → AES-GCM)، والسيرفر يحفظ الصندوق المقفول بس
//   ويعطيه لحساب Google حق صاحب المساحة بس. كلمة السر والملف المفتوح ما يطلعون من الجهاز.
// - للشريك: وقت الجلسة بس عبر القناة المباشرة المشفّرة، وبموافقته، ويبقى عنده بالذاكرة بس.
import * as THREE from 'three';
import { PEOPLE } from './lounge-real.js';
import { ownerToken } from './cloud-screen.js';

const DB = 'nwLoungeFace', ST = 'kv', MAX = 900000, CH = 30000;
const idb = () => new Promise((res, rej) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(ST); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
async function op(mode, fn) { const db = await idb(); try { return await new Promise((res, rej) => { const tx = db.transaction(ST, mode), q = fn(tx.objectStore(ST)); tx.oncomplete = () => res(q && q.result); tx.onerror = () => rej(tx.error); }); } finally { db.close(); } }

/* الملف: { k: 'nw-face', v: 1, base: اسم الشخص اللي انبنى عليه، tex: صورة WebP/JPEG/PNG مضمّنة } — أي شي ثاني نرفضه */
export function checkFace(o) {
  if (!o || typeof o !== 'object' || o.k !== 'nw-face' || o.v !== 1) return null;
  if (typeof o.base !== 'string' || !Object.prototype.hasOwnProperty.call(PEOPLE, o.base)) return null;
  if (typeof o.tex !== 'string' || o.tex.length > MAX || !/^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$/.test(o.tex)) return null;
  return { k: 'nw-face', v: 1, base: o.base, tex: o.tex };
}
const idOf = async (s) => { const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))); return [...h.slice(0, 6)].map((b) => b.toString(16).padStart(2, '0')).join(''); };

/* الخامة: نفكّها مرة وحدة لكل ملف (نفس الخامة للمانيكان وللشخصية) */
const TEX = new Map();
export async function faceObj(f) {
  const id = await idOf(f.tex);
  if (!TEX.has(id)) {
    TEX.set(id, (async () => {
      const bm = await createImageBitmap(await (await fetch(f.tex)).blob());
      if (bm.width < 64 || bm.height < 64 || bm.width > 2048 || bm.height > 2048) { bm.close(); throw new Error('size'); }
      const t = new THREE.Texture(bm); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; return t;
    })().catch((e) => { TEX.delete(id); throw e; }));
  }
  return { id, base: f.base, tex: await TEX.get(id), raw: f };
}

/* وجهي أنا (من جهازي) */
export async function myFace() { try { const f = checkFace(await op('readonly', (s) => s.get('face'))); return f ? await faceObj(f) : null; } catch (e) { return null; } }
export async function saveFace(f) { await op('readwrite', (s) => s.put(f, 'face')); return faceObj(f); }
export async function clearFace() { try { await op('readwrite', (s) => s.delete('face')); } catch (e) {} }
/* من ملف يختاره صاحبه: نقرأه ونتأكد منه (والصورة تنفك فعلاً) */
export async function readFaceFile(file) {
  if (!file || file.size > MAX + 4096) return null;
  let o = null; try { o = JSON.parse(await file.text()); } catch (e) { return null; }
  const f = checkFace(o); if (!f) return null;
  try { return await faceObj(f); } catch (e) { return null; }
}
export async function faceFromFile(file) { const fo = await readFaceFile(file); return fo ? saveFace(fo.raw) : null; }

/* الإرسال للشريك: قطع صغيرة، وكل قطعة رسالة */
export function faceChunks(fo, extra) { const s = fo.raw.tex, n = Math.ceil(s.length / CH), out = []; for (let i = 0; i < n; i++) out.push({ t: 'fc', id: fo.id, b: fo.base, i, n, d: s.slice(i * CH, (i + 1) * CH), ...(extra || {}) }); return out; }
/* الاستقبال: نجمع القطع لملف واحد بس بنفس الوقت، بحد للحجم، والنتيجة تنفحص مثل الملف */
export class FaceRx {
  constructor() { this.id = ''; this.parts = null; this.got = 0; }
  take(d) {
    if (typeof d.id !== 'string' || !/^[0-9a-f]{12}$/.test(d.id) || typeof d.b !== 'string' || typeof d.d !== 'string' || d.d.length > CH) return null;
    const n = d.n, i = d.i; if (!Number.isInteger(n) || n < 1 || n > Math.ceil(MAX / CH) || !Number.isInteger(i) || i < 0 || i >= n) return null;
    if (d.id !== this.id || !this.parts || this.parts.length !== n) { this.id = d.id; this.parts = new Array(n).fill(null); this.got = 0; }
    if (this.parts[i] === null) { this.parts[i] = d.d; this.got++; }
    if (this.got < n) return null;
    const tex = this.parts.join(''); this.parts = null; this.got = 0;
    return checkFace({ k: 'nw-face', v: 1, base: d.b, tex });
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
