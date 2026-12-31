/* =====================================================================
   🌐 «المتصفح السحابي»: متصفح حقيقي يشتغل على سيرفر خارجي وينعرض على الشاشة
   POST /api/cloud-browser
     { idToken, action: 'start', region?, url?, profile? }  →  { id, embed, admin, profile }
     { idToken, action: 'stop', id }                         →  { ok: true }
     { idToken, action: 'check' }                            →  { ok: true, sec }  (المفتاح شغّال؟ وكم ثانية انصرفت هالشهر. ما يفتح جلسة وما يصرف شي)
   - صاحب الحساب بس (OWNER_EMAIL) — الخدمة مدفوعة بالدقيقة، فما نخلي أحد غيره يفتح جلسات
   - المفتاح HYPERBEAM_API_KEY سر بلوحة Cloudflare (ما يطلع للمتصفح أبداً)
   - يطفى لحاله: بعد ٢٠ دقيقة بدون استخدام، أو ١٠ دقايق بدون أحد متصل، أو ٤ ساعات بأي حال
   - «الملف» (profile): يحفظ تسجيلات الدخول والكوكيز بين الجلسات، مربوط برقم أول جلسة
   ===================================================================== */
import { verifyUser } from '../lib/gcp.mjs';

const ENGINE = 'https://engine.hyperbeam.com/v0/vm';
const REGIONS = new Set(['NA', 'EU', 'AS']);
export const TIMEOUT = { inactive: 1200, offline: 600, absolute: 14400, warning: 60 };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

/* رابط البداية: http/https بس، بدون اسم مستخدم/كلمة سر داخل الرابط، وطول معقول */
export function cleanUrl(s) {
  s = String(s || '').trim(); if (!s || s.length > 2048) return null;
  if (!/^[a-z][a-z0-9+.-]*:/i.test(s)) s = 'https://' + s;
  let u; try { u = new URL(s); } catch (e) { return null; }
  if (!/^https?:$/.test(u.protocol) || u.username || u.password || !u.hostname.includes('.')) return null;
  return u.href;
}

export function startBody({ region, url, profile } = {}) {
  const b = { kiosk: true, timeout: { ...TIMEOUT }, region: REGIONS.has(region) ? region : 'EU' };
  const su = cleanUrl(url); if (su) b.start_url = su;
  b.profile = UUID.test(String(profile || '')) ? String(profile) : true;
  return b;
}

/* الرابط اللي يرجع من الخدمة لازم يكون من نطاقها وبـhttps — ما نمرر أي شي ثاني للمتصفح */
export const embedOk = (e) => { try { const u = new URL(e); return u.protocol === 'https:' && (u.hostname === 'hyperbeam.com' || u.hostname.endsWith('.hyperbeam.com')); } catch (x) { return false; } };

/* استهلاك هالشهر بالثواني من رد الخدمة (أشهر، كل شهر له تاريخ ورقم). ما نثق بشكل الرد: لو ما فهمناه نرجع null */
export function monthSeconds(d, now = new Date()) {
  const L = Array.isArray(d) ? d : d && typeof d === 'object' ? Object.values(d).find(Array.isArray) || [] : [], m = now.toISOString().slice(0, 7);
  for (const x of L.slice(0, 60)) {
    if (!x || typeof x !== 'object') continue; const v = Object.values(x);
    if (!v.some((s) => typeof s === 'string' && s.startsWith(m))) continue;
    const n = v.filter((s) => typeof s === 'number' && Number.isFinite(s) && s >= 0); if (n.length) return Math.round(Math.max(...n));
  }
  return null;
}

const tries = new Map();
const tooMany = (uid) => { const now = Date.now(), t = (tries.get(uid) || []).filter((x) => now - x < 3600e3); t.push(now); tries.set(uid, t); return t.length > 30; };

export default async (req, env, fetchFn = fetch) => {
  if (req.method !== 'POST') return json(405, { error: 'POST only' });
  const E = (k) => String((env && env[k]) || (typeof process !== 'undefined' && process.env && process.env[k]) || '');
  const key = E('HYPERBEAM_API_KEY').replace(/^\s*HYPERBEAM_API_KEY\s*=\s*/i, '').replace(/["'`\s]/g, '');
  if (!key) return json(503, { error: 'المتصفح السحابي مو مفعّل للحين: لازم مفتاح الخدمة بإعدادات السيرفر', code: 'no-key' });
  let body; try { body = await req.json(); } catch (e) { return json(400, { error: 'طلب غير صحيح' }); }
  const user = await verifyUser(body && body.idToken, fetchFn).catch(() => null);
  const owners = E('OWNER_EMAIL').toLowerCase().split(/[,\s]+/).filter(Boolean);
  if (!user || !user.verified || !owners.includes(user.email)) return json(403, { error: 'المتصفح السحابي لصاحب الحساب بس — سجّل دخولك بحسابك', code: 'not-owner' });
  if (tooMany(user.uid)) return json(429, { error: 'طلبات كثير — جرّب بعد شوي' });
  const auth = { authorization: 'Bearer ' + key };

  if (body.action === 'stop') {
    const id = String(body.id || ''); if (!UUID.test(id)) return json(400, { error: 'رقم الجلسة غلط' });
    const r = await fetchFn(ENGINE + '/' + id, { method: 'DELETE', headers: auth });
    return json(r.ok || r.status === 404 ? 200 : 502, { ok: r.ok || r.status === 404 });
  }
  if (body.action === 'check') {
    const r = await fetchFn(ENGINE + '/usage', { method: 'GET', headers: auth });
    if (r.status === 401 || r.status === 403) return json(502, { error: 'مفتاح الخدمة مرفوض — تأكد منه بإعدادات السيرفر', code: 'bad-key' });
    if (!r.ok) return json(502, { error: 'خدمة المتصفح السحابي ما ردّت — جرّب بعد شوي' });
    return json(200, { ok: true, sec: monthSeconds(await r.json().catch(() => null)) });
  }
  if (body.action !== 'start') return json(400, { error: 'action?' });

  const want = startBody(body);
  let r = await fetchFn(ENGINE, { method: 'POST', headers: { ...auth, 'content-type': 'application/json' }, body: JSON.stringify(want) });
  /* لو الملف المحفوظ ما انقبل (انحذف أو انتهى)، نفتح جلسة بملف جديد بدل ما نفشل */
  if (!r.ok && r.status >= 400 && r.status < 500 && typeof want.profile === 'string') { want.profile = true; r = await fetchFn(ENGINE, { method: 'POST', headers: { ...auth, 'content-type': 'application/json' }, body: JSON.stringify(want) }); }
  if (r.status === 401 || r.status === 403) return json(502, { error: 'مفتاح الخدمة مرفوض — تأكد منه بإعدادات السيرفر', code: 'bad-key' });
  if (r.status === 402 || r.status === 429) return json(502, { error: 'خلص الرصيد أو الحد عند خدمة المتصفح السحابي', code: 'quota' });
  if (!r.ok) return json(502, { error: 'خدمة المتصفح السحابي ما ردّت — جرّب بعد شوي' });
  const d = await r.json().catch(() => ({}));
  if (!UUID.test(String(d.session_id || '')) || !embedOk(d.embed_url)) return json(502, { error: 'رد غريب من خدمة المتصفح السحابي' });
  return json(200, { id: d.session_id, embed: d.embed_url, admin: String(d.admin_token || '').slice(0, 200), profile: typeof want.profile === 'string' ? want.profile : d.session_id, timeout: TIMEOUT });
};
