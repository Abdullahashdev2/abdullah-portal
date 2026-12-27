/* =====================================================================
   🔒 قفل المساحة
   - كلمة سر على الجهاز: تنحفظ بصمتها بس (PBKDF2-SHA256، ٢١٠ ألف لفّة + ملح عشوائي)، وكل غلط يبطّئ اللي بعده
   - صاحب المساحة: تذكرة دخول Google يتأكد منها السيرفر (/api/lounge-owner مع OWNER_EMAIL)
   - دعوة موقّعة: رابط الشريك فيه وقت انتهاء + توقيع HMAC-SHA256 بمفتاح ما يطلع من جهازك.
     جهازك يتأكد من التوقيع قبل ما يطلع لك «يدق الباب». «رابط جديد» = مفتاح جديد، فكل الروابط القديمة تنلغي
   ===================================================================== */
import { ownerToken } from './cloud-screen.js';

export const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const enc = new TextEncoder();
const b64u = (u8) => btoa(String.fromCharCode(...u8)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = (s) => Uint8Array.from(atob(String(s).replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((String(s).length + 3) % 4)), (c) => c.charCodeAt(0));
/* مقارنة بنفس الوقت مهما كان الفرق */
const same = (a, b) => { a = String(a); b = String(b); let d = a.length ^ b.length; for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0); return d === 0; };
export const normPw = (s) => String(s || '').normalize('NFC').replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x6f0));
export const PW_MIN = 6;
const ITER = 210000;

async function pbk(pw, salt, it) {
  const k = await crypto.subtle.importKey('raw', enc.encode(normPw(pw)), 'PBKDF2', false, ['deriveBits']);
  return b64u(new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: it, hash: 'SHA-256' }, k, 256)));
}
export async function pwMake(pw) { const salt = crypto.getRandomValues(new Uint8Array(16)); return { v: 1, it: ITER, s: b64u(salt), h: await pbk(pw, salt, ITER) }; }
export const pwShape = (g) => !!(g && typeof g === 'object' && typeof g.s === 'string' && typeof g.h === 'string' && g.s.length <= 32 && g.h.length <= 64 && Number.isInteger(g.it) && g.it >= 100000 && g.it <= 2000000);
export async function pwCheck(g, pw) { if (!pwShape(g)) return false; try { return same(await pbk(pw, unb64u(g.s), g.it), g.h); } catch (e) { return false; } }
/* بعد ٣ أغلاط: ٣٠ ثانية، وكل مرة بعدها الضعف، لين ١٥ دقيقة */
export const pwWait = (n) => (n < 3 ? 0 : Math.min(900, 30 * 2 ** (n - 3))) * 1000;

/* ===== الدعوة الموقّعة ===== */
export const newKey = () => b64u(crypto.getRandomValues(new Uint8Array(32)));
const INV_RE = /^[0-9a-z]{1,9}\.[A-Za-z0-9_-]{22}$/;
export const invFrom = (s) => { const m = /(?:^#|[#&])inv=([0-9a-z]{1,9}\.[A-Za-z0-9_-]{22})(?=&|$|\s)/.exec(String(s || '')); return m ? m[1] : ''; };
async function sig(key, msg) {
  const k = await crypto.subtle.importKey('raw', unb64u(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64u(new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(msg))).slice(0, 16));
}
export async function invMake(key, room, days) { const exp = (Math.floor(Date.now() / 60000) + Math.round(days * 1440)).toString(36); return exp + '.' + (await sig(key, 'nwl-inv|' + room + '|' + exp)); }
/* 'ok' | 'old' (انتهى) | 'bad' */
export async function invCheck(key, room, tok) {
  if (typeof key !== 'string' || key.length < 40 || typeof tok !== 'string' || !INV_RE.test(tok)) return 'bad';
  const [e, s] = tok.split('.'), exp = parseInt(e, 36);
  if (!Number.isFinite(exp)) return 'bad';
  let good = false; try { good = same(await sig(key, 'nwl-inv|' + room + '|' + e), s); } catch (x) { good = false; }
  if (!good) return 'bad';
  return exp < Date.now() / 60000 ? 'old' : 'ok';
}
export const INV_DAYS = [1, 7, 30];
/* تصريح الدعوة من السيرفر (صاحب المساحة بس): بدونه جهاز شريكك ما يقدر ينزّل ملفات المساحة. يعيش مثل الدعوة.
   '' على جهاز التجربة، وnull لو ما قدرنا نجيبه */
export async function gatePass(days) {
  if (LOCAL) return '';
  let t = null; try { t = await ownerToken(); } catch (e) { t = null; }
  if (!t) return null;
  try { const r = await fetch('/api/lounge-gate', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ idToken: t, days }), cache: 'no-store' }); if (!r.ok) return null; const d = await r.json(); return d && typeof d.pass === 'string' && /^p1\.g\.[0-9a-z]{1,9}\.[A-Za-z0-9_-]{22}$/.test(d.pass) ? d.pass : null; } catch (e) { return null; }
}

/* ===== صاحب المساحة: السيرفر يقرر ===== */
/* 'ok' | 'login' (مو داخل بحساب) | 'no' (حساب ثاني) | 'setup' (السيرفر ناقصه إيميل صاحب المساحة) | 'slow' (محاولات كثيرة) | 'net' (ما قدرنا نتأكد) */
export async function ownerOk() {
  if (LOCAL) return 'ok';
  let t = null; try { t = await ownerToken(); } catch (e) { t = null; }
  if (!t) return 'login';
  try {
    const r = await fetch('/api/lounge-owner', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ idToken: t }), cache: 'no-store' });
    if (r.status === 403) return 'no';
    /* السيرفر ما عنده إيميل صاحب المساحة (سر OWNER_EMAIL ناقص بلوحة Cloudflare) */
    if (r.status === 503) { let c = ''; try { c = (await r.json()).code; } catch (e) { c = ''; } if (c === 'no-owner') return 'setup'; }
    if (r.status === 429) return 'slow';
    if (!r.ok) return 'net';
    const d = await r.json(); return d && d.ok === true ? 'ok' : 'no';
  } catch (e) { return 'net'; }
}
