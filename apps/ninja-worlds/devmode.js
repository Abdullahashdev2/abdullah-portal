/* 🛠️ وضع المطور (لصاحب اللعبة بس)
   - رمز المطور ما ينحفظ بأي مكان بالكود: اللي هنا مفتاح توقيع مشفّر بالرمز (PBKDF2 ٦٠٠ ألف مرة + AES-GCM)، ومفتاحه العام.
   - اللي يعرف الرمز يفتح المفتاح بجهازه، وبه يوقّع «تصاريح» لأجهزة ثانية. التصريح يتأكد منه أي جهاز بالمفتاح العام، ومحد يقدر يزوّره بدون الرمز.
   - كل شي بالجهاز نفسه (بدون سيرفر)، فهذا قفل على الواجهة: اللي يعدّل كود اللعبة بنفسه يقدر يتخطاه. */
const B = {"it":600000,"salt":"shbDlsfk210DyF_YvVohTg","iv":"OG8zVy4IIqLKmtPy","ct":"vsmKDhQz9b7N9pax6LXfBZJqqZdY5hKk9pjQD5F826Rrhi7w1DppyHqRC_8h8DJhrqbbGZPkI8ANuuHmF3BQ1M6586d-37ONl2-wF59QT_lcRgIeM0gSGb881yfG4NqQgrbJJKLzqz4y-CabKG82yhAdPpotzD6oourtRNjJ-_ogzD-s6r79ndA2OgdFjug0UG0Ob5RbEudmWg","pub":"BFxzcgy-6Fs0bdNJLDhb8Tn5084WqW9lAlxJ_i39KTDVYJ3LKPzq_Rl54UaHWsczjrHxqdei_rAl7KHGELf-PRk"};
const enc = new TextEncoder();
const ub = (s) => { s = String(s).replace(/-/g, '+').replace(/_/g, '/'); s += '='.repeat((4 - (s.length % 4)) % 4); return Uint8Array.from(atob(s), (c) => c.charCodeAt(0)); };
const b64 = (u) => { let s = ''; for (const x of u) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
export const b64u = b64, unb64u = ub;
const SB = () => (globalThis.crypto && crypto.subtle) || null;
const EC = { name: 'ECDSA', namedCurve: 'P-256' }, SIG = { name: 'ECDSA', hash: 'SHA-256' };
const LS = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} },
};
const K_OWN = 'nw_dk', K_FLAGS = 'nw_df', K_PASS = 'nw_dp', K_ID = 'nw_di', K_REV = 'nw_dr';
/* الميزات اللي ينفتح لها تصريح (بت لكل ميزة) */
export const VX = 1;
const TOK = /^[A-Za-z0-9_-]{122}$/, DID = /^[A-Za-z0-9_-]{22}$/;

/* الأرقام العربية والفارسية تصير إنجليزية، وأي شي غير رقم ينشال */
export const digits = (s) => String(s || '').replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x6f0)).replace(/\D/g, '');

let pubP = null;
const pub = () => pubP || (pubP = SB().importKey('raw', ub(B.pub), EC, false, ['verify']));
/* المفتاح الخاص يتأكد إنه يطابق المفتاح العام قبل ما نعتبر الجهاز جهاز صاحب اللعبة */
async function keyFrom(pk8) {
  const k = await SB().importKey('pkcs8', pk8, EC, false, ['sign']), m = enc.encode('nw-dev-check');
  const sg = await SB().sign(SIG, k, m);
  return (await SB().verify(SIG, await pub(), sg, m)) ? k : null;
}

let ownP = null;
export async function unlock(code) {
  const c = digits(code); if (c.length < 6 || c.length > 12 || !SB()) return false;
  try {
    const base = await SB().importKey('raw', enc.encode(c), 'PBKDF2', false, ['deriveKey']);
    const aes = await SB().deriveKey({ name: 'PBKDF2', salt: ub(B.salt), iterations: B.it, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    const pk8 = new Uint8Array(await SB().decrypt({ name: 'AES-GCM', iv: ub(B.iv) }, aes, ub(B.ct)));
    const k = await keyFrom(pk8); if (!k) return false;
    LS.set(K_OWN, b64(pk8)); ownP = Promise.resolve(k);
    if (getFlag('vx') === null) setFlag('vx', true);
    return true;
  } catch (e) { return false; }
}
export function owner() {
  if (ownP) return ownP;
  const s = LS.get(K_OWN); if (!s || !SB()) return (ownP = Promise.resolve(null));
  return (ownP = Promise.resolve().then(() => keyFrom(ub(s))).catch(() => null));
}
export const isOwner = async () => !!(await owner());
export function lock() { LS.del(K_OWN); LS.del(K_FLAGS); ownP = Promise.resolve(null); }

function flags() { try { const f = JSON.parse(LS.get(K_FLAGS) || '{}'); return f && typeof f === 'object' ? f : {}; } catch (e) { return {}; } }
export function getFlag(k) { const f = flags(); return k in f ? !!f[k] : null; }
export function setFlag(k, on) { const f = flags(); f[k] = !!on; LS.set(K_FLAGS, JSON.stringify(f)); }

let did = '';
export function deviceId() {
  if (did) return did;
  const s = LS.get(K_ID); if (DID.test(s || '')) return (did = s);
  did = b64(crypto.getRandomValues(new Uint8Array(16))); LS.set(K_ID, did); return did;
}

/* شكل التصريح (٩١ بايت): نسخة، نوع (١ لجهاز، ٢ رابط/باركود، ٣ إيقاف)، الميزات، ينتهي (ثواني)، وقت التوقيع، لمين (١٦ بايت)، ثم التوقيع (٦٤) */
/* وقت التوقيع يزيد دايماً (حتى بنفس الثانية)، عشان الإيقاف يغلب أي تصريح أقدم منه */
let lastIat = 0;
async function sign(kind, feat, exp, to) {
  const k = await owner(); if (!k) return null;
  const p = new Uint8Array(27), dv = new DataView(p.buffer), iat = (lastIat = Math.max((Date.now() / 1000) >>> 0, lastIat + 1));
  p[0] = 1; p[1] = kind; p[2] = feat; dv.setUint32(3, exp >>> 0); dv.setUint32(7, iat); p.set(to, 11);
  const sg = new Uint8Array(await SB().sign(SIG, k, p)), t = new Uint8Array(91); t.set(p); t.set(sg, 27);
  return b64(t);
}
export const passFor = (d) => (DID.test(d || '') ? sign(1, VX, 0, ub(d)) : Promise.resolve(null));
export const linkPass = (hours = 48) => sign(2, VX, Date.now() / 1000 + hours * 3600, crypto.getRandomValues(new Uint8Array(16)));
export const revokeFor = (d) => (DID.test(d || '') ? sign(3, 0, 0, ub(d)) : Promise.resolve(null));

export async function read(tok) {
  if (typeof tok !== 'string' || !TOK.test(tok) || !SB()) return null;
  let t; try { t = ub(tok); } catch (e) { return null; }
  if (t.length !== 91 || t[0] !== 1 || t[1] < 1 || t[1] > 3) return null;
  let ok = false; try { ok = await SB().verify(SIG, await pub(), t.slice(27), t.slice(0, 27)); } catch (e) {}
  if (!ok) return null;
  const dv = new DataView(t.buffer, 0, 27);
  return { kind: t[1], feat: t[2], exp: dv.getUint32(3), iat: dv.getUint32(7), to: b64(t.slice(11, 27)) };
}
const revAt = () => Math.max(0, +LS.get(K_REV) || 0);

/* تصريح هالجهاز: يرجع الميزات المفتوحة (0 = ولا شي) */
export async function myPass() {
  let s; try { s = JSON.parse(LS.get(K_PASS) || 'null'); } catch (e) { s = null; }
  if (!s || typeof s.tok !== 'string') return 0;
  const r = await read(s.tok); if (!r || r.iat <= revAt()) return 0;
  if (r.kind === 1 && r.to === deviceId()) return r.feat;
  if (r.kind === 2 && (+s.at || 0) / 1000 <= r.exp) return r.feat;
  return 0;
}
export const hasPass = async () => !!((await myPass()) & VX);
/* نستلم تصريح: يرجع الميزات، أو 0 لو مو صحيح، أو -1 لو الباركود خلص وقته */
export async function takePass(tok) {
  const r = await read(tok); if (!r || r.iat <= revAt()) return 0;
  if (r.kind === 1) { if (r.to !== deviceId()) return 0; }
  else if (r.kind === 2) { if (Date.now() / 1000 > r.exp) return -1; }
  else return 0;
  LS.set(K_PASS, JSON.stringify({ tok, at: Date.now() })); return r.feat;
}
/* إيقاف موقّع لهالجهاز: يمسح التصريح، وأي تصريح أقدم منه ما ينقبل بعدين */
export async function takeRevoke(tok) {
  const r = await read(tok); if (!r || r.kind !== 3 || r.to !== deviceId()) return false;
  LS.set(K_REV, String(Math.max(revAt(), r.iat))); LS.del(K_PASS); return true;
}
