import { saSecret } from './gcp.mjs';
/* =====================================================================
   🚪 باب الملفات الخاصة: تذاكر يوقّعها السيرفر بس
   - المفتاح مشتق من سر بلوحة Cloudflare (أول واحد موجود: LOUNGE_GATE_KEY، FIREBASE_SERVICE_ACCOUNT، HYPERBEAM_API_KEY، GEMINI_API_KEY)،
     فما يطلع للمتصفح ولا يدخل المستودع.
     تغيير LOUNGE_GATE_EPOCH (متغيّر عادي بلوحة Cloudflare) يلغي كل التذاكر القديمة مرة وحدة.
   - نوعين: p = تصريح دعوة (يطلبه صاحب المساحة لشريكه، يعيش مثل الدعوة)، c = كوكي الملفات (يعيش ٢٤ ساعة بالأكثر)
   - الصيغة: <نوع>1.<دور o|g>.<انتهاء بالدقايق base36>.<توقيع HMAC-SHA256 أول ١٦ بايت base64url>
   - لو السر ناقص: كل شي مقفول (نفشل بأمان)
   ===================================================================== */
const enc = new TextEncoder();
const b64u = (u8) => btoa(String.fromCharCode(...u8)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const TOK_RE = /^([pc])1\.([og])\.([0-9a-z]{1,9})\.([A-Za-z0-9_-]{22})$/;
export const COOKIE = 'nw_lg';
export const DAY = 1440;

const E = (env, k) => String((env && env[k]) || (typeof process !== 'undefined' && process.env && process.env[k]) || '');
/* أسرار قوية بس (طويلة وعشوائية). الإيميل وغيره ما ينفع مفتاح */
function material(env) {
  const own = E(env, 'LOUNGE_GATE_KEY'); if (own.length >= 32) return 'k|' + own;
  const sa = saSecret(E(env, 'FIREBASE_SERVICE_ACCOUNT')); if (sa.length >= 100) return 's|' + sa;
  for (const k of ['HYPERBEAM_API_KEY', 'GEMINI_API_KEY']) { const v = E(env, k); if (v.length >= 24) return k[0] + '|' + v; }
  return '';
}
const KEYS = new Map();
async function key(env) {
  const pk = material(env); if (!pk) return null;
  const id = E(env, 'LOUNGE_GATE_EPOCH') || '1', ck = id + '|' + pk.length + '|' + pk.slice(-48);
  if (!KEYS.has(ck)) {
    KEYS.clear();
    KEYS.set(ck, (async () => {
      const root = await crypto.subtle.importKey('raw', enc.encode(pk), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
      const sub = new Uint8Array(await crypto.subtle.sign('HMAC', root, enc.encode('nw-lounge-gate|' + id)));
      return crypto.subtle.importKey('raw', sub, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    })());
  }
  return KEYS.get(ck);
}
const sig = async (k, msg) => b64u(new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(msg))).slice(0, 16));
const same = (a, b) => { a = String(a); b = String(b); let d = a.length ^ b.length; for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0); return d === 0; };
const nowMin = (now) => Math.floor((now === undefined ? Date.now() : now) / 60000);

/* تذكرة جديدة: kind 'p' | 'c'، role 'o' | 'g'، تنتهي بعد mins دقيقة (أو exp بالدقايق بالضبط) */
export async function mint(env, kind, role, { mins = 0, exp = 0, now } = {}) {
  if (!/^[pc]$/.test(kind) || !/^[og]$/.test(role)) return '';
  const k = await key(env); if (!k) return '';
  const e = (exp > 0 ? Math.floor(exp) : nowMin(now) + Math.max(1, Math.round(mins))).toString(36);
  return kind + '1.' + role + '.' + e + '.' + (await sig(k, 'nwg|' + kind + '|' + role + '|' + e));
}
/* → { role, exp (دقايق) } أو null. 'old' لو التوقيع سليم بس انتهت */
export async function check(env, tok, kind, { now } = {}) {
  const m = TOK_RE.exec(String(tok || '')); if (!m || m[1] !== kind) return null;
  const k = await key(env); if (!k) return null;
  let good = false; try { good = same(await sig(k, 'nwg|' + m[1] + '|' + m[2] + '|' + m[3]), m[4]); } catch (e) { good = false; }
  if (!good) return null;
  const exp = parseInt(m[3], 36); if (!Number.isFinite(exp)) return null;
  return exp > nowMin(now) ? { role: m[2], exp } : 'old';
}
export const hasKey = async (env) => !!(await key(env));
export const readCookie = (req) => { const m = new RegExp('(?:^|;\\s*)' + COOKIE + '=([^;]+)').exec((req.headers && req.headers.get && req.headers.get('cookie')) || ''); return m ? m[1] : ''; };
/* كوكي ما يقراه سكربت الصفحة (HttpOnly)، على https بس، وما ينرسل من مواقع ثانية */
export const setCookie = (tok, maxAgeS) => COOKIE + '=' + tok + '; Path=/; Max-Age=' + Math.max(0, Math.floor(maxAgeS)) + '; HttpOnly; Secure; SameSite=Strict';
/* كوكي للملفات من صلاحية: يعيش ٢٤ ساعة بالأكثر، ولا يتعدى نهاية التصريح */
export async function cookieFor(env, role, untilMin, now) {
  const n = nowMin(now), exp = Math.min(n + DAY, untilMin || n + DAY);
  const tok = await mint(env, 'c', role, { exp, now }); return tok ? setCookie(tok, (exp - n) * 60) : '';
}
/* الملفات اللي ما تنعطى إلا بكوكي سليم */
export const GATED = /^\/apps\/ninja-worlds\/(lounge[^/]*|models\/people\/.*)$/;
