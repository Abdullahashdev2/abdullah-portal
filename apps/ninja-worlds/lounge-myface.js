// وجه خاص: ملف وجه (صورة الوجه مركّبة على قالب راس شخص من الأشخاص) يتحمّل من جهاز صاحبه بس.
// يتخزّن على نفس الجهاز (IndexedDB)، وينرسل للشريك وقت الجلسة بس عبر القناة المباشرة المشفّرة،
// وعند الشريك يبقى بالذاكرة بس ويروح أول ما تقفل الصفحة. ما يطلع على أي خادم، وما يدخل الريبو.
import * as THREE from 'three';
import { PEOPLE } from './lounge-real.js';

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
/* من ملف يختاره صاحبه: نقرأه ونتأكد منه قبل ما نحفظ */
export async function faceFromFile(file) {
  if (!file || file.size > MAX + 4096) return null;
  let o = null; try { o = JSON.parse(await file.text()); } catch (e) { return null; }
  const f = checkFace(o); if (!f) return null;
  try { await faceObj(f); } catch (e) { return null; }
  return saveFace(f);
}

/* الإرسال للشريك: قطع صغيرة، وكل قطعة رسالة */
export function faceChunks(fo) { const s = fo.raw.tex, n = Math.ceil(s.length / CH), out = []; for (let i = 0; i < n; i++) out.push({ t: 'fc', id: fo.id, b: fo.base, i, n, d: s.slice(i * CH, (i + 1) * CH) }); return out; }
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
