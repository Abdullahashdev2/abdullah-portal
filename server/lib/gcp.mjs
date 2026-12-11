/* =====================================================================
   🔐 أدوات السيرفر للأقفال والصلاحيات (بدون مكتبات خارجية)
   - حساب خدمة Firebase (service account) → رمز دخول Google → قراءة/كتابة Firestore عن طريق REST
   - السر نفسه بمتغيّر البيئة FIREBASE_SERVICE_ACCOUNT (JSON كامل) كـSecret في Cloudflare — ما يطلع للمتصفح أبداً
   - كل الكتابة على «صلاحيات اللاعبين» تصير من هنا بس (قواعد Firestore تمنع المتصفح يكتبها)
   ===================================================================== */
import { createSign, createHash, randomBytes } from 'node:crypto';

export const sha256 = (s) => createHash('sha256').update(String(s)).digest('hex');
// الكود يتطبّع قبل التشفير: حروف كبيرة، بدون مسافات وشرطات (عشان «nw-ab12» = «NWAB12»)
export const normCode = (c) => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const ALPH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // بدون 0/O و1/I عشان ما تتلخبط
export function newCode(prefix = 'NW') {
  const b = randomBytes(10); let s = ''; for (let i = 0; i < 10; i++) s += ALPH[b[i] % ALPH.length];
  return `${prefix}-${s.slice(0, 5)}-${s.slice(5)}`;
}

export function serviceAccount() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT; if (!raw) return null;
  try { const sa = JSON.parse(raw.trim().startsWith('{') ? raw : Buffer.from(raw, 'base64').toString('utf8')); return sa.client_email && sa.private_key ? sa : null; } catch (e) { return null; }
}

let tok = null;
export async function accessToken(sa, fetchFn = fetch) {
  if (tok && tok.exp - 60 > Date.now() / 1000) return tok.value;
  const now = Math.floor(Date.now() / 1000), b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const unsigned = b64({ alg: 'RS256', typ: 'JWT' }) + '.' + b64({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/datastore', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 });
  const sig = createSign('RSA-SHA256').update(unsigned).sign(sa.private_key).toString('base64url');
  const r = await fetchFn('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=' + unsigned + '.' + sig });
  if (!r.ok) throw new Error('google token ' + r.status);
  const d = await r.json(); tok = { value: d.access_token, exp: now + (d.expires_in || 3600) }; return tok.value;
}

/* ---------- تحويل قيم Firestore REST ⇄ JS ---------- */
export function fromFs(v) {
  if (!v) return null;
  if ('stringValue' in v) return v.stringValue; if ('integerValue' in v) return Number(v.integerValue); if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue; if ('nullValue' in v) return null; if ('timestampValue' in v) return Date.parse(v.timestampValue);
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(fromFs);
  if ('mapValue' in v) { const o = {}; for (const [k, x] of Object.entries(v.mapValue.fields || {})) o[k] = fromFs(x); return o; }
  return null;
}
export function toFs(x) {
  if (x === null || x === undefined) return { nullValue: null };
  if (typeof x === 'string') return { stringValue: x }; if (typeof x === 'boolean') return { booleanValue: x };
  if (typeof x === 'number') return Number.isInteger(x) ? { integerValue: String(x) } : { doubleValue: x };
  if (Array.isArray(x)) return { arrayValue: { values: x.map(toFs) } };
  const f = {}; for (const [k, v] of Object.entries(x)) f[k] = toFs(v); return { mapValue: { fields: f } };
}
const docObj = (d) => { const o = {}; for (const [k, v] of Object.entries(d.fields || {})) o[k] = fromFs(v); return o; };

/* ---------- Firestore REST ---------- */
export function firestore(sa, fetchFn = fetch) {
  const base = `https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents/`;
  const H = async () => ({ authorization: 'Bearer ' + (await accessToken(sa, fetchFn)), 'content-type': 'application/json' });
  return {
    // يرجّع { data, updateTime } أو null لو ما موجود
    async get(path) {
      const r = await fetchFn(base + path, { headers: await H() });
      if (r.status === 404) return null; if (!r.ok) throw new Error('firestore get ' + r.status);
      const d = await r.json(); return { data: docObj(d), updateTime: d.updateTime };
    },
    // كتابة كاملة. ifUpdateTime = ما تنكتب إلا لو الوثيقة ما تغيّرت (حماية لو اثنين استخدموا نفس الكود بنفس اللحظة)
    // ifMissing = ما تنكتب إلا لو الوثيقة مو موجودة
    async set(path, data, { ifUpdateTime, ifMissing } = {}) {
      const q = ifUpdateTime ? '?currentDocument.updateTime=' + encodeURIComponent(ifUpdateTime) : ifMissing ? '?currentDocument.exists=false' : '';
      const r = await fetchFn(base + path + q, { method: 'PATCH', headers: await H(), body: JSON.stringify({ fields: toFs(data).mapValue.fields }) });
      if (r.status === 400 || r.status === 409 || r.status === 412) return false; // الشرط ما تحقق
      if (!r.ok) throw new Error('firestore set ' + r.status); return true;
    },
  };
}

/* ---------- منطق الصلاحيات (نفسه للسيرفر والاختبار) ---------- */
// الكود يعطي «منح» (grants): plus:<أيام> = اشتراك «عالمي+» لمدة، item:<معرّف> = عالم/شي معيّن للأبد
// الصلاحيات: { plusUntil: ms, items: [..], redeemed: [hash..] }
export function applyGrants(ent, grants, now = Date.now()) {
  const e = { plusUntil: 0, items: [], redeemed: [], ...(ent || {}) }; e.items = [...(e.items || [])];
  for (const g of grants || []) {
    const m = /^plus:(\d{1,4})$/.exec(g), it = /^item:([a-z0-9][a-z0-9_\-/]{1,80})$/.exec(g);
    if (m) e.plusUntil = Math.max(e.plusUntil || 0, now) + Number(m[1]) * 86400000;
    else if (it && !e.items.includes(it[1])) e.items.push(it[1]);
  }
  return e;
}
// هل الكود صالح لهذا الشخص؟ يرجّع نص الخطأ أو null
export function codeProblem(code, uid, hash, ent, now = Date.now()) {
  if (!code) return 'الكود غلط — تأكد منه وجرّب مرة ثانية';
  if (code.active === false) return 'هذا الكود موقوف';
  if (code.expires && now > code.expires) return 'هذا الكود انتهى';
  if (code.uid && code.uid !== uid) return 'هذا الكود مخصّص لحساب ثاني';
  if ((code.uses || 0) >= (code.maxUses || 1)) return 'هذا الكود انستخدم قبل';
  if (ent && (ent.redeemed || []).includes(hash)) return 'استخدمت هذا الكود من قبل ✓';
  return null;
}
