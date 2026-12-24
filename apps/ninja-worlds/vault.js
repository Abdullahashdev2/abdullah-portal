// 🛡️ «حماية بياناتك»: نسخ تلقائية + فحص سلامة الحفظ + ملف نسخة احتياطية (.midar) + رمز استرجاع لجوال ثاني.
// - نسخ تلقائية: آخر ٥ نسخ سليمة (+ أحسن نسخة ما تنمسح أبداً) في IndexedDB «nw_vault»، كل ٣ دقايق لعب وعند إنهاء أي عالم، مع بصمة SHA-256.
// - أول ما تفتح اللعبة: لو الحفظ خربان أو تغيّر من برّا أو اختفى ← نسأل بلطف «رجّع آخر نسخة سليمة» (ما نمسح شي بصمت أبداً، والملف الخربان ينحفظ بمكان آمن).
// - الملف: JSON فيه الإصدار والتاريخ وكل المفاتيح والبصمة، واختياري مقفل بكلمة سر (AES-GCM + PBKDF2-SHA256 ٢١٠٠٠٠ دورة، ملح وiv عشوائية، وكلمة السر ما تنحفظ أبداً).
// - أي بيانات جاية من برّا (ملف/رمز) = غير موثوقة: حجم محدود، شكل كل مفتاح مفحوص، بصمة وإصدار، معاينة وتأكيد، ونسخة من وضعك الحالي قبل الاسترجاع عشان تقدر تتراجع.
//   وما نحطها بـ innerHTML أبداً (textContent بس).
import { icon } from './icons.js';

const SKEY = 'ninja_worlds_v1', PORTAL_KEY = 'portal:save:ninja-worlds', SEAL = 'nw_vault_seal', HOLD = 'nw_vault_hold';
/* إعدادات خاصة بالجهاز نفسه (جودة الرسم، وضع التلفزيون…) أو مؤقتة: ما تنتقل مع النسخة */
const SKIP = new Set(['nw_safe', 'nw_resume', 'nw_tv', 'nw_q', 'nw_qstart', 'nw_fullpbr', 'nw_mirror']);
const isGameKey = (k) => typeof k === 'string' && (k === SKEY || (/^nw_[A-Za-z0-9_-]{1,48}$/.test(k) && !SKIP.has(k) && !k.startsWith('nw_vault')));
const FMT = 1, KEEP = 5, EVERY = 180, MAX_FILE = 5 * 1024 * 1024, MAX_MAIN = 1024 * 1024, MAX_VAL = 1024 * 1024, MAX_KEYS = 300, MAX_QR = 1400, KDF_IT = 210000;
const JSONK = /^(ninja_worlds_v1|nw_vol|nw_guides|nw_joy|nw_layout|nw_btns|nw_vexplore|nw_dunes_ghost|nw_draft_world|nw_world_.+)$/;
const SHORTK = /^(nw_wx|nw_tod|nw_btheme|nw_bmine|nw_bstyle|nw_guides_off|nw_dojo|nw_vtrain|nw_secret_lesson)$/;
const $ = (s) => document.querySelector(s);
const LS = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { localStorage.setItem(k, v); },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} },
};
const isObj = (o) => o !== null && typeof o === 'object' && !Array.isArray(o);
const num = (n, max = 1e9) => (typeof n === 'number' && isFinite(n) ? Math.max(0, Math.min(max, Math.floor(n))) : 0);
const AR = (n) => Number(n).toLocaleString('ar-EG');

/* ---------- شكل الحفظ الأساسي ---------- */
function mainShape(o) {
  if (!isObj(o) || !isObj(o.done) || !Array.isArray(o.shards)) return false;
  if (o.shards.length > 5000 || o.shards.some((s) => typeof s !== 'string' || s.length > 64)) return false;
  const dk = Object.keys(o.done); if (dk.length > 1000 || dk.some((k) => k.length > 64)) return false;
  if ('coins' in o && (typeof o.coins !== 'number' || !isFinite(o.coins) || o.coins < 0)) return false;
  if ('best' in o && !isObj(o.best)) return false;
  if ('stars' in o && !isObj(o.stars)) return false;
  if ('upg' in o && !isObj(o.upg)) return false;
  return true;
}
function parseMain(raw) { if (typeof raw !== 'string' || raw.length > MAX_MAIN) return null; try { const o = JSON.parse(raw); return mainShape(o) ? o : null; } catch (e) { return null; } }
function infoOf(raw) { const o = parseMain(raw); if (!o) return { shards: 0, coins: 0, worlds: 0 }; return { shards: num(o.shards.length), coins: num(o.coins), worlds: Object.keys(o.done).filter((k) => o.done[k] === true).length }; }
const score = (i) => (i ? i.worlds * 1000 + i.shards * 10 + Math.min(9, i.coins / 1000) : 0);

/* كل مفاتيح اللعبة من localStorage */
function collect() { const out = {}; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (isGameKey(k)) out[k] = localStorage.getItem(k); } } catch (e) {} return out; }

/* فحص مفاتيح جاية من برّا (ملف/رمز) — يرجع نسخة نظيفة أو يرمي رسالة بالعربي */
function cleanKeys(src) {
  if (!isObj(src)) throw new Error('الملف ما فيه بيانات لعبة');
  const ks = Object.keys(src); if (!ks.length || ks.length > MAX_KEYS) throw new Error('عدد البيانات بالملف غير منطقي');
  if (!(SKEY in src)) throw new Error('الملف ما فيه حفظ اللعبة الأساسي');
  const out = {}; let total = 0;
  for (const k of ks) {
    if (!isGameKey(k)) continue;
    let v = src[k]; if (typeof v !== 'string') throw new Error('بيانات بشكل غلط: ' + k.slice(0, 30));
    if (v.length > (k === SKEY ? MAX_MAIN : MAX_VAL)) throw new Error('بيانات كبيرة زيادة: ' + k.slice(0, 30));
    if (k === SKEY) { if (!parseMain(v)) throw new Error('حفظ اللعبة بالملف خربان'); }
    else if (JSONK.test(k)) { let o; try { o = JSON.parse(v); } catch (e) { throw new Error('بيانات خربانة: ' + k.slice(0, 30)); } if (o === null || typeof o !== 'object') throw new Error('بيانات بشكل غلط: ' + k.slice(0, 30)); }
    else if (k === 'nw_name') v = v.replace(/[<>&"'`\u0000-\u001f]/g, '').slice(0, 16);
    else if (SHORTK.test(k)) { if (v.length > 32 || !/^[\w#.-]*$/.test(v)) throw new Error('إعداد بشكل غلط: ' + k); }
    else if (k !== 'nw_story' && v.length > 256 * 1024) throw new Error('بيانات كبيرة زيادة: ' + k.slice(0, 30));
    total += v.length; out[k] = v;
  }
  if (total > MAX_FILE) throw new Error('الملف أكبر من المسموح');
  return out;
}

/* ---------- بصمة ---------- */
const canon = (keys) => JSON.stringify(Object.keys(keys).sort().map((k) => [k, keys[k]]));
const subtle = () => (window.crypto && crypto.subtle) || null;
const enc8 = (s) => new TextEncoder().encode(s);
async function sha256(s) { const b = new Uint8Array(await subtle().digest('SHA-256', enc8(s))); return [...b].map((x) => x.toString(16).padStart(2, '0')).join(''); }
/* بصمة سريعة (مو أمان — بس تكشف الخراب) لما المتصفح ما يدعم SHA-256 (صفحة بدون https) وللختم المتزامن */
function h53(s) { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); }
async function digest(keys) { const c = canon(keys); return subtle() ? 'sha256:' + (await sha256(c)) : 'h53:' + h53(c); }
async function verify(keys, sum) {
  if (typeof sum !== 'string' || sum.length > 100) return false; const c = canon(keys);
  if (sum.startsWith('sha256:')) { if (!subtle()) throw new Error('المتصفح هذا ما يقدر يتحقق من الملف — افتح اللعبة من رابط https'); return sum === 'sha256:' + (await sha256(c)); }
  if (sum.startsWith('h53:')) return sum === 'h53:' + h53(c);
  return false;
}
function seal() { try { const raw = localStorage.getItem(SKEY); if (raw != null) localStorage.setItem(SEAL, h53(raw)); } catch (e) {} }

/* ---------- base64 / ضغط ---------- */
function b64(u8) { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }
function unb64(s) { const t = atob(s); const u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u; }
const b64url = (u8) => b64(u8).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64url = (s) => unb64(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));
async function gzip(u8) { const st = new Blob([u8]).stream().pipeThrough(new CompressionStream('gzip')); return new Uint8Array(await new Response(st).arrayBuffer()); }
async function gunzip(u8, cap) { /* نقرا على دفعات ونوقف لو كبر زيادة (حماية من «قنبلة ضغط») */
  const rd = new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip')).getReader(); const parts = []; let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; n += value.length; if (n > cap) { try { rd.cancel(); } catch (e) {} throw new Error('الرمز كبير زيادة'); } parts.push(value); }
  const out = new Uint8Array(n); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out;
}

/* ---------- تشفير اختياري بكلمة سر ---------- */
async function keyFrom(pass, salt) { const base = await subtle().importKey('raw', enc8(pass), 'PBKDF2', false, ['deriveKey']); return subtle().deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: KDF_IT }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); }
const aad = (created) => enc8('ninja-worlds|midar-backup|' + FMT + '|' + created);
async function encrypt(text, pass, created) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await subtle().encrypt({ name: 'AES-GCM', iv, additionalData: aad(created) }, await keyFrom(pass, salt), enc8(text)));
  return { enc: { alg: 'AES-GCM', kdf: 'PBKDF2-SHA256', it: KDF_IT, salt: b64(salt), iv: b64(iv) }, data: b64(ct) };
}
async function decrypt(f, pass) {
  const e = f.enc; if (!isObj(e) || e.alg !== 'AES-GCM' || e.kdf !== 'PBKDF2-SHA256' || e.it !== KDF_IT || typeof e.salt !== 'string' || typeof e.iv !== 'string' || typeof f.data !== 'string') throw new Error('قفل الملف بشكل ما نعرفه');
  let salt, iv; try { salt = unb64(e.salt); iv = unb64(e.iv); } catch (er) { salt = iv = new Uint8Array(0); } if (salt.length !== 16 || iv.length !== 12) throw new Error('قفل الملف بشكل ما نعرفه');
  let pt; try { pt = await subtle().decrypt({ name: 'AES-GCM', iv, additionalData: aad(f.created) }, await keyFrom(pass, salt), unb64(f.data)); } catch (er) { throw new Error('كلمة السر غلط (أو الملف متغيّر)'); }
  return new TextDecoder().decode(pt);
}

/* ---------- مخزن النسخ (IndexedDB) ---------- */
let dbP = null, memSnaps = [];
function db() {
  if (!dbP) dbP = new Promise((res, rej) => {
    try { const r = indexedDB.open('nw_vault', 1); r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains('snaps')) d.createObjectStore('snaps', { keyPath: 'id' }); if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta'); }; r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); r.onblocked = () => rej(new Error('blocked')); } catch (e) { rej(e); }
  });
  return dbP;
}
function idbDo(store, mode, fn) { return db().then((d) => new Promise((res, rej) => { const t = d.transaction(store, mode), s = t.objectStore(store); let out; const r = fn(s); if (r) r.onsuccess = () => { out = r.result; }; t.oncomplete = () => res(out); t.onerror = t.onabort = () => rej(t.error); })); }
let meta = null; /* {n, t} بدون ما نقرا كل النسخ كل مرة */
async function listSnaps() { let a; try { a = ((await idbDo('snaps', 'readonly', (s) => s.getAll())) || []).filter((x) => isObj(x) && isObj(x.keys) && typeof x.t === 'number').sort((a, b) => b.t - a.t); } catch (e) { a = memSnaps.slice(); } meta = { n: a.length, t: a.length ? a[0].t : 0 }; return a; }
async function putSnap(rec) { try { await idbDo('snaps', 'readwrite', (s) => s.put(rec)); } catch (e) { memSnaps = [rec, ...memSnaps].slice(0, 3); } }
async function delSnap(id) { try { await idbDo('snaps', 'readwrite', (s) => s.delete(id)); } catch (e) { memSnaps = memSnaps.filter((x) => x.id !== id); } }
async function putMeta(k, v) { try { await idbDo('meta', 'readwrite', (s) => s.put(v, k)); } catch (e) {} }

let snapBusy = false, locked = false;
async function snap(why, force) {
  if (snapBusy || locked) return null; snapBusy = true;
  try {
    const keys = collect(); if (!parseMain(keys[SKEY])) return null;
    if (LS.get(HOLD) && why !== 'pre' && why !== 'manual') return null; /* الحفظ كان فيه خلل وما قررت للحين: ما نزاحم النسخ السليمة */
    const sum = await digest(keys), list = await listSnaps();
    if (!force && list[0] && list[0].sum === sum) return list[0];
    const t = Date.now(), rec = { id: t, t, why, keys, sum, info: infoOf(keys[SKEY]) };
    await putSnap(rec);
    /* نخلي آخر ٥، وأحسن نسخة (أكثر تقدّم) ما تنمسح أبداً حتى لو صارت قديمة */
    const all = [rec, ...list], best = all.reduce((a, b) => (score(b.info) > score(a.info) ? b : a), all[0]);
    for (const x of all.slice(KEEP)) if (x !== best) await delSnap(x.id);
    await listSnaps();
    return rec;
  } catch (e) { console.warn('vault snap', e); return null; } finally { snapBusy = false; refresh(); }
}

/* ---------- كتابة النسخة المسترجعة ---------- */
async function apply(keys, full, note) {
  for (let i = 0; snapBusy && i < 50; i++) await new Promise((r) => setTimeout(r, 60));
  await snap('pre', true); locked = true; window.__nwVaultLock = true;
  const before = collect();
  try {
    if (full) for (const k of Object.keys(before)) if (!(k in keys) && !/^nw_(world_|draft_world)/.test(k)) LS.del(k); /* عوالمك اللي سوّيتها ما تنمسح */
    for (const k of Object.keys(keys)) LS.set(k, keys[k]);
  } catch (e) {
    try { for (const k of Object.keys(collect())) if (!(k in before)) LS.del(k); for (const k of Object.keys(before)) LS.set(k, before[k]); } catch (er) {}
    locked = false; window.__nwVaultLock = false;
    throw new Error('ما فيه مساحة كافية بالجهاز — رجّعنا وضعك مثل ما كان');
  }
  LS.del(PORTAL_KEY); LS.del(HOLD); seal();
  try { sessionStorage.setItem('nw_vault_note', note); } catch (e) {}
  location.reload();
}

/* ---------- واجهة ---------- */
const CSS = `
#vaultAsk{position:fixed;z-index:44;left:50%;top:calc(12px + env(safe-area-inset-top));transform:translate(-50%,-14px);width:min(94vw,600px);display:flex;gap:12px;align-items:flex-start;background:linear-gradient(135deg,rgba(15,23,42,.92),rgba(30,27,75,.9));border:1px solid rgba(125,211,252,.4);border-radius:18px;padding:12px 14px;box-shadow:0 10px 40px rgba(0,0,0,.5);opacity:0;pointer-events:none;transition:.35s;color:#fff;text-align:start;direction:rtl}
#vaultAsk.on{opacity:1;transform:translate(-50%,0);pointer-events:auto}
#vaultAsk .av{flex:0 0 42px;height:42px;border-radius:12px;display:grid;place-items:center;background:rgba(52,211,153,.16);color:#6ee7b7;padding:8px;box-sizing:border-box}
#vaultAsk .av svg,#vaultSheet .vHead svg,#vaultSheet .vSn svg{width:100%;height:100%}
#vaultAsk .vaTx{flex:1;min-width:0}#vaultAsk b{display:block;font-size:13px;color:#7dd3fc;margin-bottom:2px}
#vaultAskText{font-size:15px;line-height:1.6;font-weight:700}
#vaultAsk .vaBtns{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}
#vaultAsk .vaBtns button{border:0;border-radius:12px;padding:9px 14px;font:inherit;font-size:14px;font-weight:900;cursor:pointer;background:rgba(255,255,255,.1);color:#fff;border:1px solid rgba(255,255,255,.18)}
#vaultAsk .vaBtns button.main{background:linear-gradient(180deg,#6ee7b7,#10b981);color:#04261a;border:0}
#vaultAskX{flex:0 0 30px;height:30px;border-radius:9px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.08);color:#e5e7eb;font-size:14px;line-height:1;padding:0;cursor:pointer}
#vaultAsk button.navfocus,#vaultSheet button.navfocus{outline:3px solid #ffd166;outline-offset:2px}
@media (max-height:500px){#vaultAsk{padding:8px 12px;width:min(78vw,600px)}#vaultAskText{font-size:13.5px}#vaultAsk .av{flex-basis:32px;height:32px;padding:6px}}
#vaultSheet{z-index:46}
body.lite #vaultSheet .card,body.lite #vaultAsk{background:#10163a!important}
#vaultSheet .card{width:min(520px,100%);text-align:start;background:linear-gradient(160deg,rgba(30,41,82,.9),rgba(10,14,34,.95));backdrop-filter:blur(18px) saturate(1.3);-webkit-backdrop-filter:blur(18px) saturate(1.3);border:1px solid rgba(255,255,255,.14);direction:rtl}
#vaultSheet .vHead{display:flex;align-items:center;gap:12px;margin-bottom:6px}
#vaultSheet .vHead i{flex:0 0 46px;height:46px;border-radius:14px;padding:9px;box-sizing:border-box;background:rgba(52,211,153,.16);color:#6ee7b7}
#vaultSheet h2{margin:0;font-size:23px}#vaultSheet .vSub{font-size:14px;color:#cbd5e1;font-weight:700;line-height:1.6}
#vaultSheet h3{display:flex;align-items:center;gap:8px;font-size:16px;margin:16px 0 4px;color:#7dd3fc}#vaultSheet h3 i{flex:0 0 22px;height:22px}#vaultSheet h3 svg{width:100%;height:100%}
#vaultSheet .vNote{font-size:13.5px;color:#94a3b8;font-weight:600;line-height:1.6;margin:2px 0 6px}
#vaultSheet .vMsg{min-height:22px;font-size:14.5px;font-weight:800;margin:8px 0;line-height:1.6}
#vaultSheet .vMsg.err{color:#fca5a5}#vaultSheet .vMsg.ok{color:#6ee7b7}
#vaultSheet .card button{font-size:15.5px}
#vaultSheet button.vSn{display:grid;grid-template-columns:34px 1fr auto;align-items:center;gap:10px;text-align:start;padding:10px 12px;margin:6px 0}
#vaultSheet .vSn i{width:34px;height:34px;border-radius:10px;padding:7px;box-sizing:border-box;background:rgba(125,211,252,.14);color:#7dd3fc}
#vaultSheet .vSn b{display:block;font-size:15px}#vaultSheet .vSn small{display:block;font-size:13px;color:#cbd5e1;font-weight:700;margin-top:2px}
#vaultSheet .vSn em{font-style:normal;font-size:13px;font-weight:900;padding:3px 8px;border-radius:99px;background:rgba(255,209,102,.16);color:#ffd166;white-space:nowrap}
#vaultSheet input{width:100%;box-sizing:border-box;font:inherit;font-size:16px;padding:11px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.2);background:rgba(2,6,23,.6);color:#fff;margin:4px 0}
#vaultSheet textarea{width:100%;box-sizing:border-box;height:74px;font:600 12px ui-monospace,monospace;direction:ltr;border-radius:12px;border:1px solid rgba(255,255,255,.2);background:rgba(2,6,23,.6);color:#a5f3fc;padding:8px;resize:none;word-break:break-all}
#vaultSheet .vPrev{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:10px 0}
#vaultSheet .vPrev div{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);border-radius:14px;padding:10px;text-align:center}
#vaultSheet .vPrev b{display:block;font-size:22px}#vaultSheet .vPrev span{font-size:13px;opacity:.8;font-weight:700}
#vaultSheet canvas{display:block;margin:8px auto;background:#fff;border-radius:14px;padding:10px;width:min(240px,70vw);height:auto;image-rendering:pixelated}
#vaultSheet .vRow{display:flex;gap:8px}#vaultSheet .vRow button{margin:4px 0}
@media (min-width:1600px) and (min-height:850px){#vaultSheet .card{zoom:1.55;max-height:calc((100dvh - 60px) / 1.55)}#vaultAsk{zoom:1.5;width:min(60vw,640px)}}
@media (prefers-reduced-motion:reduce){#vaultAsk{transition:opacity .12s;transform:translate(-50%,0)}}
@media (orientation:landscape) and (max-height:540px){#vaultSheet{padding:10px}#vaultSheet .card{width:min(940px,100%);padding:14px 18px;max-height:calc(100dvh - 20px)}#vaultSheet .vCols{display:grid;grid-template-columns:1fr 1fr;gap:18px;align-items:start}#vaultSheet .vCols h3:first-child{margin-top:6px}#vaultSheet .vHead i{flex-basis:38px;height:38px;padding:7px}#vaultSheet h2{font-size:20px}#vaultSheet .card button{padding:10px;margin:6px 0}#vaultSheet button.vSn{padding:8px 10px}#vaultSheet .vCodeGrid{display:flex;gap:18px;align-items:flex-start}#vaultSheet .vCodeGrid>div{flex:1;min-width:0}#vaultSheet .vCodeGrid canvas{width:min(220px,52vh);margin:0;flex:none}}
#vaultSheet .vWarn{background:rgba(251,191,36,.12);border:1px solid rgba(251,191,36,.35);border-radius:14px;padding:10px 12px;font-weight:800;font-size:14.5px;line-height:1.6;margin:8px 0}
`;
const HTML = `<div class="card" role="dialog" aria-labelledby="vTitle">
 <div class="vHead"><i data-ic="shield"></i><div><h2 id="vTitle">حماية بياناتك</h2><div class="vSub" id="vSub"></div></div></div>
 <section data-p="main">
  <div class="vWarn" id="vWarn" hidden></div>
  <div class="vCols"><div>
  <h3><i data-ic="clock"></i>نسخ تلقائية بجهازك</h3>
  <div class="vNote">كل ٣ دقايق لعب وكل ما تخلص عالم، نحفظ نسخة سليمة. اضغط أي نسخة ترجع لها.</div>
  <div id="vList"></div>
  <button id="vSnapNow">📸 خذ نسخة الحين</button>
  </div><div>
  <h3><i data-ic="install"></i>نسخة احتياطية (ملف)</h3>
  <div class="vNote">احفظ الملف بمكان آمن (الإيميل، الدرايف). لو ضاع جوالك ترجع كل شي منه.</div>
  <input id="vPass" type="password" autocomplete="new-password" maxlength="128" placeholder="كلمة سر للملف (اختياري)">
  <div class="vNote">لو كتبت كلمة سر، الملف ينقفل فيها ولازم تتذكرها — ما نحفظها عندنا أبداً.</div>
  <button class="main" id="vDown">⬇️ نزّل نسخة احتياطية</button>
  <button id="vUp">📂 رجّع من نسخة (ملف)</button>
  <h3><i data-ic="users"></i>انقل لجوال ثاني</h3>
  <button id="vCode">🔗 رمز الاسترجاع (QR أو نسخ)</button>
  </div></div>
  <div class="vMsg" id="vMsg"></div>
  <button id="vClose">تمام ✓</button>
 </section>
 <section data-p="code" hidden>
  <h3>🔗 رمز الاسترجاع</h3>
  <div class="vNote" id="vCodeNote">صوّر الرمز بكاميرا الجوال الثاني، أو انسخ النص وأرسله لنفسك والصقه هناك.</div>
  <div class="vCodeGrid"><canvas id="vQr" width="10" height="10" hidden></canvas><div>
  <textarea id="vCodeTx" readonly></textarea>
  <button class="main" id="vCopy">📋 انسخ الرمز</button>
  <h3>📥 عندك رمز من جوال ثاني؟</h3>
  <input id="vCodeIn" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="200000" placeholder="الصق الرمز هنا">
  <button id="vCodeGo">↺ رجّع من الرمز</button>
  </div></div>
  <div class="vMsg" id="vMsg2"></div>
  <button id="vCodeBack">رجوع</button>
 </section>
 <section data-p="pass" hidden>
  <h3>🔒 الملف مقفل بكلمة سر</h3>
  <input id="vPassIn" type="password" autocomplete="off" maxlength="128" placeholder="اكتب كلمة السر">
  <div class="vMsg" id="vMsg3"></div>
  <button class="main" id="vPassGo">🔓 افتح الملف</button>
  <button id="vPassBack">إلغاء</button>
 </section>
 <section data-p="confirm" hidden>
  <h3 id="vCfT">↺ ترجع لهالنسخة؟</h3>
  <div class="vPrev"><div><b id="vCfS">0</b><span>💎 شظايا</span></div><div><b id="vCfC">0</b><span>🪙 عملات</span></div><div><b id="vCfW">0</b><span>🌍 عوالم</span></div></div>
  <div class="vNote" id="vCfD"></div>
  <div class="vNote">قبل ما نرجّعها نحفظ وضعك الحالي كنسخة «قبل الاسترجاع» — فتقدر تتراجع متى ما بغيت.</div>
  <div class="vMsg" id="vMsg4"></div>
  <button class="main" id="vCfGo">✅ إيه، رجّعها</button>
  <button id="vCfBack">إلغاء</button>
 </section>
 <input type="file" id="vFile" accept=".midar,application/json" hidden>
</div>`;

const WHY = { auto: 'تلقائية', world: 'خلّصت عالم', pre: 'قبل الاسترجاع', manual: 'نسخة يدوية', first: 'أول نسخة' };
function rel(t) {
  const s = Math.max(0, (Date.now() - t) / 1000);
  if (s < 50) return 'الحين'; if (s < 3600) return 'قبل ' + AR(Math.max(1, Math.round(s / 60))) + ' د';
  if (s < 86400) return 'قبل ' + AR(Math.round(s / 3600)) + ' ساعة'; return 'قبل ' + AR(Math.round(s / 86400)) + ' يوم';
}
function when(t) { if (!t) return 'غير معروف'; try { return new Date(t).toLocaleString('ar-EG', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }); } catch (e) { return rel(t); } }

let built = false, pending = null, sheetSnaps = [], askOn = false, askWhy = null;
function el(tag, cls, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
function build() {
  if (built) return; built = true;
  const st = el('style'); st.textContent = CSS; document.head.appendChild(st);
  const sh = el('div', 'sheet'); sh.id = 'vaultSheet'; sh.innerHTML = HTML; document.body.appendChild(sh);
  sh.querySelectorAll('[data-ic]').forEach((e) => { e.innerHTML = icon(e.dataset.ic); });
  sh.addEventListener('pointerdown', (e) => e.stopPropagation());
  sh.addEventListener('click', (e) => { if (e.target === sh) close(); });
  $('#vClose').onclick = close; $('#vCodeBack').onclick = () => panel('main', '#vCode'); $('#vPassBack').onclick = () => panel('main', '#vUp'); $('#vCfBack').onclick = () => { pending = null; panel('main'); };
  $('#vSnapNow').onclick = async () => { const r = await snap('manual', false); msg(r ? '✅ انحفظت نسخة ' + when(r.t) : '⚠️ ما قدرنا ناخذ نسخة (الحفظ فيه خلل؟)', !r); renderList(); };
  $('#vDown').onclick = () => doExport().catch((e) => msg('⚠️ ' + e.message, true));
  $('#vUp').onclick = () => { $('#vFile').value = ''; $('#vFile').click(); };
  $('#vFile').onchange = () => { const f = $('#vFile').files[0]; if (f) doImportFile(f).catch((e) => msg('⚠️ ' + e.message, true)); };
  $('#vCode').onclick = () => { panel('code'); showCode().catch((e) => msg2('⚠️ ' + e.message, true)); };
  $('#vCopy').onclick = copyCode;
  $('#vCodeGo').onclick = () => fromCode($('#vCodeIn').value).catch((e) => msg2('⚠️ ' + e.message, true));
  $('#vPassGo').onclick = () => unlockFile().catch((e) => setMsg('#vMsg3', '⚠️ ' + e.message, true));
  $('#vPassIn').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('#vPassGo').click(); e.stopPropagation(); });
  ['#vPass', '#vCodeIn', '#vCodeTx'].forEach((s) => $(s).addEventListener('keydown', (e) => e.stopPropagation()));
  $('#vCfGo').onclick = async () => { if (!pending) return; const p = pending; $('#vCfGo').disabled = true; try { await apply(p.keys, p.full, p.note); } catch (e) { setMsg('#vMsg4', '⚠️ ' + e.message, true); $('#vCfGo').disabled = false; } };
  /* لوحة المفاتيح: Esc يرجع خطوة بدل ما يقفل الاستراحة */
  addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; if (back()) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
}
/* يد التحكم/الريموت: نركّز على الزر الأساسي لما يفتح لوح أو تتغير خطوة (main.js يسمع الحدث) */
function focusBtn(sel, root) {
  const m = root || (askOn && !$('#vaultSheet').classList.contains('on') ? $('#vaultAsk') : $('#vaultSheet')); if (!m) return;
  const bs = [...m.querySelectorAll('button')].filter((b) => b.offsetParent !== null && !b.hidden && b.style.display !== 'none'); const i = bs.indexOf(m.querySelector(sel));
  if (i >= 0) dispatchEvent(new CustomEvent('nw-menufocus', { detail: i }));
}
function setMsg(s, t, err) { const m = $(s); if (!m) return; m.textContent = t || ''; m.className = 'vMsg' + (t ? (err ? ' err' : ' ok') : ''); }
const msg = (t, err) => setMsg('#vMsg', t, err), msg2 = (t, err) => setMsg('#vMsg2', t, err);
const PRIMARY = { main: '#vDown', code: '#vCopy', pass: '#vPassGo', confirm: '#vCfGo' };
function panel(p, focus) { $('#vaultSheet').querySelectorAll('section[data-p]').forEach((s) => { s.hidden = s.dataset.p !== p; }); ['#vMsg2', '#vMsg3', '#vMsg4'].forEach((s) => setMsg(s, '')); const c = $('#vaultSheet .card'); if (c) c.scrollTop = 0; if (p === 'pass' && !(navigator.getGamepads && [...navigator.getGamepads()].some((g) => g))) setTimeout(() => { try { $('#vPassIn').focus(); } catch (e) {} }, 60);
  focusBtn(focus || PRIMARY[p]);
}
async function open() { build(); hideAsk(); $('#vaultSheet').classList.add('on'); panel('main'); msg(''); await renderList(); if (!pending && !$('section[data-p="main"]').hidden) focusBtn('#vDown'); }
function close() {
  const s = $('#vaultSheet'); if (s) s.classList.remove('on'); pending = null; $('#vPass') && ($('#vPass').value = '');
  const P = $('#pause'); if (P && P.classList.contains('on')) focusBtn('#pVault', P); /* نرجع التركيز على مربّعنا بالاستراحة */
}
function back() {
  const s = $('#vaultSheet');
  if (s && s.classList.contains('on')) { const cur = [...s.querySelectorAll('section[data-p]')].find((x) => !x.hidden); if (cur && cur.dataset.p !== 'main') { pending = null; panel('main', cur.dataset.p === 'code' ? '#vCode' : null); } else close(); return true; }
  if (askOn) { dismissAsk(); return true; }
  return false;
}
async function renderList() {
  if (!built) return; const L = $('#vList'); sheetSnaps = await listSnaps(); L.textContent = '';
  const hold = LS.get(HOLD);
  const w = $('#vWarn'); w.hidden = !hold; if (hold) w.textContent = hold === 'bad' ? '⚠️ لقينا خلل بحفظك لما فتحت اللعبة. اختر نسخة سليمة من تحت ترجع لها.' : hold === 'changed' ? '⚠️ حفظك تغيّر من برّا اللعبة. لو ما كنت أنت، رجّع نسخة سليمة من تحت.' : '⚠️ ما لقينا حفظك لما فتحت اللعبة. رجّع نسخة سليمة من تحت.';
  $('#vSub').textContent = sheetSnaps.length ? 'آخر نسخة ' + rel(sheetSnaps[0].t) + ' • ' + AR(sheetSnaps.length) + ' نسخ محفوظة بجهازك' : 'ما فيه نسخ للحين — أول نسخة تنحفظ بعد شوي لعب';
  if (!sheetSnaps.length) { L.appendChild(el('div', 'vNote', 'لا تشيل هم: أول ما تلعب شوي تنحفظ أول نسخة تلقائياً.')); return; }
  const best = sheetSnaps.reduce((a, b) => (score(b.info) > score(a.info) ? b : a), sheetSnaps[0]);
  sheetSnaps.forEach((s, i) => {
    const i0 = s.info || {}, b = el('button', 'vSn'); const ic = el('i'); ic.innerHTML = icon(s.why === 'pre' ? 'undo' : s.why === 'world' ? 'flag' : 'clock');
    const tx = el('span'); tx.appendChild(el('b', null, when(s.t)));
    tx.appendChild(el('small', null, (WHY[s.why] || 'نسخة') + ' • 💎 ' + AR(num(i0.shards)) + '  🪙 ' + AR(num(i0.coins)) + '  🌍 ' + AR(num(i0.worlds))));
    b.append(ic, tx); if (i === 0) b.appendChild(el('em', null, 'الأحدث')); else if (s === best && score(best.info) > score(sheetSnaps[0].info)) b.appendChild(el('em', null, 'أكثر تقدّم'));
    b.onclick = () => askSnap(s, '↺ ترجع لنسخة ' + rel(s.t) + '؟');
    L.appendChild(b);
  });
}
async function askSnap(s, title) {
  let keys; try { keys = cleanKeys(s.keys); if (!(await verify(s.keys, s.sum))) throw new Error('x'); } catch (e) { msg('⚠️ النسخة هذي خربانة — اختر غيرها', true); return; }
  ask({ keys, full: true, note: 'snap', info: infoOf(keys[SKEY]), date: s.t, title });
}
function ask(p) {
  pending = p; panel('confirm'); $('#vCfT').textContent = p.title;
  $('#vCfS').textContent = AR(num(p.info.shards)); $('#vCfC').textContent = AR(num(p.info.coins)); $('#vCfW').textContent = AR(num(p.info.worlds));
  $('#vCfD').textContent = '📅 تاريخ النسخة: ' + when(p.date) + (p.full ? '' : ' • (رمز: يرجّع التقدّم والإعدادات المهمة بس)'); $('#vCfGo').disabled = false;
}

/* ---------- الملف ---------- */
async function doExport() {
  const pass = $('#vPass').value; if (pass && !subtle()) throw new Error('القفل بكلمة سر يحتاج رابط https');
  if (pass && pass.length < 4) throw new Error('كلمة السر قصيرة — خلها ٤ أحرف أو أكثر');
  msg(pass ? '🔒 نقفل الملف…' : '⏳ نجهّز الملف…');
  const keys = collect(); if (!parseMain(keys[SKEY])) throw new Error('الحفظ الحالي فيه خلل — رجّع نسخة سليمة أول');
  const sum = await digest(keys), created = new Date().toISOString(), head = { app: 'ninja-worlds', kind: 'midar-backup', v: FMT, created };
  const obj = pass ? { ...head, ...(await encrypt(JSON.stringify({ keys, sum }), pass, created)) } : { ...head, keys, sum };
  const txt = JSON.stringify(obj); if (txt.length > MAX_FILE) throw new Error('بياناتك أكبر من ٥ ميغا — احذف عوالم قديمة من «عوالمي»');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'application/json' }));
  a.download = 'midar-ninja-worlds-' + created.slice(0, 10) + '.midar'; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  $('#vPass').value = ''; msg(pass ? '✅ نزل الملف مقفل بكلمة سرّك — لا تنساها' : '✅ نزل الملف — احفظه بمكان آمن');
}
let lockedFile = null;
async function doImportFile(f) {
  if (f.size > MAX_FILE) throw new Error('الملف أكبر من ٥ ميغا — مو ملف نسخة صحيح');
  const txt = await f.text(); let o; try { o = JSON.parse(txt); } catch (e) { throw new Error('هذا مو ملف نسخة احتياطية'); }
  if (!isObj(o) || o.app !== 'ninja-worlds' || o.kind !== 'midar-backup') throw new Error('هذا مو ملف نسخة من عالم العوالم');
  if (!Number.isInteger(o.v) || o.v < 1) throw new Error('إصدار الملف غير معروف'); if (o.v > FMT) throw new Error('الملف من إصدار أحدث للعبة — حدّث اللعبة وجرّب');
  if (typeof o.created !== 'string' || o.created.length > 40 || isNaN(Date.parse(o.created))) throw new Error('تاريخ الملف غلط');
  if (o.enc) { if (!subtle()) throw new Error('فتح الملف المقفل يحتاج رابط https'); lockedFile = o; $('#vPassIn').value = ''; panel('pass'); return; }
  await checkAndAsk(o.keys, o.sum, o.created);
}
async function unlockFile() {
  const o = lockedFile, pass = $('#vPassIn').value; if (!o) return panel('main'); if (!pass) throw new Error('اكتب كلمة السر');
  setMsg('#vMsg3', '🔓 نفتح الملف…'); const pt = await decrypt(o, pass); $('#vPassIn').value = '';
  let inner; try { inner = JSON.parse(pt); } catch (e) { throw new Error('محتوى الملف خربان'); }
  if (!isObj(inner)) throw new Error('محتوى الملف خربان'); lockedFile = null;
  await checkAndAsk(inner.keys, inner.sum, o.created, '#vMsg3');
}
async function checkAndAsk(rawKeys, sum, created, out) {
  const keys = cleanKeys(rawKeys);
  if (!(await verify(rawKeys, sum))) throw new Error('بصمة الملف ما تطابق — الملف متغيّر أو ناقص');
  ask({ keys, full: true, note: 'file', info: infoOf(keys[SKEY]), date: Date.parse(created), title: '📂 ترجع من هالملف؟' });
  void out;
}

/* ---------- رمز الاسترجاع ---------- */
const BIG = /^(nw_world_|nw_draft_world|nw_dunes_ghost|nw_story|nw_layout|nw_guides$)/;
async function makeCode() {
  const all = collect(); if (!parseMain(all[SKEY])) throw new Error('الحفظ الحالي فيه خلل');
  const pack = async (k) => { const s = JSON.stringify({ v: FMT, c: Date.now(), k, s: await digest(k) }); const u = enc8(s); return window.CompressionStream ? 'NW1g.' + b64url(await gzip(u)) : 'NW1r.' + b64url(u); };
  const small = {}; for (const k of Object.keys(all)) if (k === SKEY || (!BIG.test(k) && all[k].length < 600)) small[k] = all[k];
  let code = await pack(small); if (code.length > MAX_QR) code = await pack({ [SKEY]: all[SKEY] });
  return code;
}
let curCode = '';
async function showCode() {
  curCode = ''; $('#vCodeTx').value = '⏳'; msg2(''); const code = await makeCode(); curCode = code;
  const url = location.origin + location.pathname + '#nwr=' + code; $('#vCodeTx').value = url;
  const cv = $('#vQr'); cv.hidden = true;
  if (url.length <= MAX_QR + 200) {
    try {
      if (!window.qrcode) await new Promise((res, rej) => { const s = document.createElement('script'); s.src = '../../lib/qrcode.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
      const q = window.qrcode(0, url.length > 900 ? 'L' : 'M'); q.addData(url); q.make();
      const n = q.getModuleCount(), cell = Math.max(2, Math.floor(480 / n)); cv.width = cv.height = n * cell; const g = cv.getContext('2d');
      g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = '#000';
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) g.fillRect(c * cell, r * cell, cell, cell);
      cv.hidden = false; $('#vCodeNote').textContent = 'صوّر الرمز بكاميرا الجوال الثاني ويفتح اللعبة ويسألك ترجّع — أو انسخ النص وأرسله لنفسك.';
    } catch (e) { $('#vCodeNote').textContent = 'انسخ النص وأرسله لنفسك، وافتحه بالجوال الثاني.'; }
  } else $('#vCodeNote').textContent = 'بياناتك كبيرة على رمز QR — انسخ النص وأرسله لنفسك، أو استخدم ملف النسخة الاحتياطية.';
}
async function copyCode() {
  const t = $('#vCodeTx').value; if (!curCode) return;
  try { await navigator.clipboard.writeText(t); msg2('✅ انسخ الرمز — أرسله لنفسك وافتحه بالجوال الثاني'); }
  catch (e) { try { const x = $('#vCodeTx'); x.focus(); x.select(); document.execCommand('copy'); msg2('✅ انسخ الرمز'); } catch (er) { msg2('حدّد النص وانسخه بإيدك', true); } }
}
async function readCode(text) {
  let s = String(text || '').trim(); if (s.length > 200000) throw new Error('الرمز طويل زيادة');
  const i = s.indexOf('nwr='); if (i >= 0) s = s.slice(i + 4); s = s.split(/[&\s]/)[0];
  const m = s.match(/^NW1([gr])\.([A-Za-z0-9_-]{8,})$/); if (!m) throw new Error('الرمز مو صحيح — تأكد إنك نسخته كامل');
  let u; try { u = unb64url(m[2]); } catch (e) { throw new Error('الرمز ناقص أو خربان'); }
  if (m[1] === 'g') { if (!window.DecompressionStream) throw new Error('المتصفح هذا قديم على الرمز — استخدم ملف النسخة'); try { u = await gunzip(u, 2 * 1024 * 1024); } catch (e) { throw new Error(e.message === 'الرمز كبير زيادة' ? e.message : 'الرمز ناقص أو خربان'); } }
  let o; try { o = JSON.parse(new TextDecoder().decode(u)); } catch (e) { throw new Error('الرمز ناقص أو خربان'); }
  if (!isObj(o) || !Number.isInteger(o.v) || o.v < 1) throw new Error('الرمز مو صحيح'); if (o.v > FMT) throw new Error('الرمز من إصدار أحدث للعبة — حدّثها');
  const keys = cleanKeys(o.k); if (!(await verify(o.k, o.s))) throw new Error('بصمة الرمز ما تطابق — انسخه كامل مرة ثانية');
  return { keys, date: num(o.c, 8.64e15) };
}
async function fromCode(text) {
  const r = await readCode(text); $('#vCodeIn').value = '';
  ask({ keys: r.keys, full: false, note: 'code', info: infoOf(r.keys[SKEY]), date: r.date, title: '📥 ترجع من هالرمز؟' });
}

/* ---------- التنبيه اللطيف فوق ---------- */
function askEl() {
  let a = $('#vaultAsk'); if (a) return a; build();
  a = el('div'); a.id = 'vaultAsk'; a.setAttribute('role', 'alertdialog');
  a.innerHTML = '<div class="av">' + icon('shield') + '</div><div class="vaTx"><b>حماية بياناتك</b><div id="vaultAskText"></div><div class="vaBtns"><button class="main" id="vaultAskGo"></button><button id="vaultAskMore">كل النسخ</button></div></div><button id="vaultAskX" aria-label="إغلاق">✕</button>';
  document.body.appendChild(a); a.addEventListener('pointerdown', (e) => e.stopPropagation());
  $('#vaultAskX').onclick = dismissAsk; $('#vaultAskMore').onclick = () => open();
  return a;
}
let askIv = 0;
function showAsk(text, goLabel, go) {
  const a = askEl(); $('#vaultAskText').textContent = text; const b = $('#vaultAskGo'); b.textContent = goLabel; b.onclick = go; a.classList.add('on'); askOn = true; focusBtn('#vaultAskGo');
  /* لو بدأت تلعب وما رديت: نخفيه (ويبقى التنبيه بزر الاستراحة) عشان ما يغطي اللعب */
  clearInterval(askIv); askIv = setInterval(() => { const c = window.__G && window.__G.clock; if (!askOn) clearInterval(askIv); else if (askWhy && c && c.started && !c.paused) { hideAsk(); refresh(); } }, 800);
}
function hideAsk() { const a = $('#vaultAsk'); if (a) a.classList.remove('on'); askOn = false; }
/* ✕ = «كمّل كذا»: نشيل التعليق، والنسخ السليمة تبقى بالقائمة (وأحسن وحدة ما تنمسح) */
function dismissAsk() { hideAsk(); if (askWhy) { LS.del(HOLD); askWhy = null; seal(); refresh(); } }
function note(text) { showAsk(text, 'حماية بياناتك', () => open()); askWhy = null; setTimeout(() => { if (askOn && !askWhy) hideAsk(); }, 14000); }

async function bootAsk(why) {
  const list = await listSnaps(); const good = list.find((s) => parseMain(s.keys[SKEY]));
  if (why === 'missing' && !(good && score(good.info) > 0)) { LS.del(HOLD); return; }
  askWhy = why; try { LS.set(HOLD, why); } catch (e) {}
  if (!good) { showAsk('حفظ لعبتك فيه خلل وما عندنا نسخة قبله. حفظنا الملف الخربان بمكان آمن — وتقدر ترجع من ملف نسخة احتياطية لو عندك.', '📂 رجّع من ملف', () => { open(); setTimeout(() => $('#vUp').click(), 50); }); return; }
  const i = good.info || {}, tag = ' — 💎 ' + AR(num(i.shards)) + ' • 🌍 ' + AR(num(i.worlds));
  const txt = why === 'bad' ? 'حفظ لعبتك فيه خلل وما قدرنا نقراه. لا تشيل هم — عندنا نسخة سليمة انحفظت ' + rel(good.t) + tag + '.'
    : why === 'changed' ? 'حفظك تغيّر من برّا اللعبة. لو ما كنت أنت، رجّع آخر نسخة سليمة انحفظت ' + rel(good.t) + tag + '.'
      : 'ما لقينا حفظك، بس عندنا نسخة سليمة انحفظت ' + rel(good.t) + tag + '.';
  showAsk(txt, '↺ رجّع آخر نسخة سليمة', () => { open().then(() => askSnap(good, '↺ ترجع لآخر نسخة سليمة؟')); });
}
function bootCheck() {
  let raw; try { raw = localStorage.getItem(SKEY); } catch (e) { return null; }
  const s0 = LS.get(SEAL), hold = LS.get(HOLD);
  if (raw == null) return s0 || hold ? 'missing' : 'maybe';
  if (!parseMain(raw)) { putMeta('bad_' + Date.now(), raw.slice(0, MAX_MAIN)); return 'bad'; }
  if (s0 && s0 !== h53(raw)) return 'changed';
  if (hold === 'bad' || hold === 'changed' || hold === 'missing') return hold; /* ما قررت آخر مرة: نذكّرك بلطف */
  return null;
}

/* ---------- زر الاستراحة + المؤقّت ---------- */
let lastLabel = '';
async function refresh() {
  const b = document.getElementById('pVault'); if (!b) return;
  if (!meta) await listSnaps(); const hold = LS.get(HOLD), m = meta || { n: 0, t: 0 };
  const t = '🛡️ حماية بياناتك: ' + (hold ? '⚠️ رجّع نسخة سليمة' : m.n ? 'آخر نسخة ' + rel(m.t) : 'تنحفظ أول نسخة بعد شوي');
  if (t !== lastLabel) { lastLabel = t; b.textContent = t; }
  if (built && $('#vaultSheet').classList.contains('on') && m.n) $('#vSub').textContent = 'آخر نسخة ' + rel(m.t) + ' • ' + AR(m.n) + ' نسخ محفوظة بجهازك';
}
let playAcc = 0, lastTick = performance.now(), lastWorlds = 0;
function tick() {
  const now = performance.now(), dt = Math.min(20, (now - lastTick) / 1000); lastTick = now;
  const G = window.__G, c = G && G.clock;
  if (!document.hidden && c && c.started && !c.paused) playAcc += dt;
  if (playAcc >= EVERY) { playAcc = 0; snap('auto'); }
  refresh();
}
/* يناديها main.js بعد كل حفظ: نختم الحفظ (يكشف أي تغيير من برّا)، ولو خلّصت عالم جديد ناخذ نسخة */
let worldT = 0;
function saved(S) {
  if (locked) return; seal();
  const w = S && isObj(S.done) ? Object.keys(S.done).filter((k) => S.done[k] === true).length : 0;
  if (w > lastWorlds) { lastWorlds = w; clearTimeout(worldT); worldT = setTimeout(() => snap('world'), 1500); }
}

/* ---------- الإقلاع ---------- */
(function boot() {
  let why = null; try { why = bootCheck(); } catch (e) {}
  lastWorlds = infoOf(LS.get(SKEY)).worlds;
  const go = () => {
    build();
    const pv = document.getElementById('pVault'); if (pv) pv.addEventListener('click', () => open());
    let n = null; try { n = sessionStorage.getItem('nw_vault_note'); sessionStorage.removeItem('nw_vault_note'); } catch (e) {}
    let hashCode = null; const h = location.hash || '';
    if (h.startsWith('#nwr=')) { hashCode = h.slice(5); try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} }
    if (n) note(n === 'file' ? '✅ رجعت نسختك من الملف. تبي تتراجع؟ ⏸ ← الإعدادات ← حماية بياناتك' : n === 'code' ? '✅ رجع تقدّمك من الرمز. تبي تتراجع؟ ⏸ ← الإعدادات ← حماية بياناتك' : '✅ رجعت النسخة. تبي تتراجع؟ ⏸ ← الإعدادات ← حماية بياناتك');
    else if (hashCode) readCode(hashCode).then((r) => { open().then(() => ask({ keys: r.keys, full: false, note: 'code', info: infoOf(r.keys[SKEY]), date: r.date, title: '📥 ترجع تقدّمك من الرمز؟' })); }).catch((e) => { open().then(() => msg('⚠️ ' + e.message, true)); });
    else if (why && why !== 'maybe') bootAsk(why);
    else if (why === 'maybe') bootAsk('missing');
    else if (LS.get(SKEY)) seal();
    setInterval(tick, 15000); refresh();
    /* أول مرة: لو عندك تقدّم وما عندك ولا نسخة، ناخذ وحدة على طول */
    setTimeout(async () => { if (!LS.get(HOLD) && !(await listSnaps()).length && score(infoOf(LS.get(SKEY))) > 0) snap('first'); }, 4000);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();

export const vault = { saved, back, open, snap, get active() { return askOn || !!(built && $('#vaultSheet').classList.contains('on')); } };
window.__vault = { snap: (w) => snap(w || 'manual', true), list: listSnaps, open, readCode, collect, cleanKeys };
