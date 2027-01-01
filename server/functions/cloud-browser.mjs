/* =====================================================================
   🌐 «المتصفح السحابي»: متصفح حقيقي يشتغل على سيرفر خارجي وينعرض على الشاشة
   POST /api/cloud-browser
     { idToken, action: 'start', region?, url?, profile? }  →  { id, embed, admin, profile }  (لو رفضت الخدمة: { error, code, why } وفيها السبب الأصلي)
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

/* إضافات تحسّن التصفح: بدون نوافذ إعلانات تقفز لك، عربي أول، وصورة ٣٠ فريم. «حادّ» للكلام الصغير (ياخذ نت أكثر) */
export const extrasOf = (b) => ({ adblock: true, fps: 30, locale: { language: 'ar,en' }, quality: { mode: b && b.sharp === true ? 'sharp' : 'smooth' } });

/* طرق الفتح بالترتيب: طلبنا الكامل، ثم نشيل منه شي شي لين تقبل الخدمة. كلها لها مهلات إطفاء عشان ما تبقى جلسة منسية.
   tag واحد لكل المحاولات: لو محاولة فتحت جلسة وما وصلنا ردها، اللي بعدها ترجع نفس الجلسة بدل ما تفتح ثانية */
export function startPlans(b, extras) {
  const out = extras ? [{ ...b, ...extras }, b] : [b], add = (x) => { if (!out.some((y) => JSON.stringify(y) === JSON.stringify(x))) out.push(x); };
  if (typeof b.profile === 'string') add({ ...b, profile: true });
  const { profile, ...np } = b; add(np);
  add({ ...np, region: b.region === 'NA' ? 'EU' : 'NA' });
  const last = { timeout: { inactive: 1200, offline: 600, absolute: 3600 } }; if (b.start_url) last.start_url = b.start_url; if (b.tag) last.tag = b.tag; add(last);
  return out;
}

/* سبب الرفض مثل ما كتبته الخدمة (رقم + رمز + جملة)، بدون المفتاح ولا أي نص طويل يشبه تذكرة */
export async function whyOf(r, key) {
  let c = '', m = '';
  try { const d = JSON.parse((await r.text()).slice(0, 4000)); const e = d && typeof d.error === 'object' && d.error ? d.error : d; c = e.code; m = e.message || (typeof d.error === 'string' ? d.error : ''); } catch (x) { /* مو JSON: نكتفي بالرقم */ }
  const cl = (v, n) => { let t = typeof v === 'string' || typeof v === 'number' ? String(v) : ''; if (key) t = t.split(key).join('…'); return t.replace(/https?:\/\/\S+/gi, '…').replace(/[A-Za-z0-9_-]{36,}/g, '…').replace(/[^\x20-\x7e\u0600-\u06ff…]+/g, ' ').trim().slice(0, n); };
  return [String(r.status), cl(c, 60), cl(m, 160)].filter(Boolean).join(' · ');
}
/* نفس السبب بكلام مفهوم. لو ما عرفناه نقول إننا ما عرفناه، ونعرض النص الأصلي */
export function hintOf(why) {
  const w = String(why || '').toLowerCase().replace(/_/g, ' ');
  if (/\b(card|billing|payment|subscri\w*|upgrade|paid)\b/.test(w)) return { code: 'billing', error: 'الخدمة تطلب بطاقة أو ترقية للحساب قبل ما تفتح المتصفح' };
  if (/\bverif\w*/.test(w)) return { code: 'verify', error: 'الخدمة تبيك تأكد حسابك أو إيميلك عندها أول' };
  if (/\b(limit|exceed\w*|too many|concurrent|maximum)\b/.test(w)) return { code: 'limit', error: 'وصلت حد الجلسات المفتوحة عند الخدمة. انتظر ١٠ دقايق وجرّب' };
  if (/\b(capacity|unavailable|no more|not available|overloaded)\b/.test(w) || /^503\b/.test(w)) return { code: 'full', error: 'ما فيه أجهزة فاضية عند الخدمة الحين. جرّب بعد دقايق' };
  return { code: 'service', error: 'الخدمة ما رضت تفتح المتصفح' };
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

  const plans = startPlans({ ...startBody(body), tag: 'cb-' + crypto.randomUUID() }, body.lite === true ? null : extrasOf(body)), t0 = Date.now();
  let r = null, want = null; const whys = [];
  for (const p of plans) {
    /* ما ننتظر للأبد: لو طالت المحاولات نوقف ونقول السبب */
    if (want && Date.now() - t0 > 30000) break;
    want = p; let why = '';
    try { r = await fetchFn(ENGINE, { method: 'POST', headers: { ...auth, 'content-type': 'application/json' }, body: JSON.stringify(p), signal: AbortSignal.timeout(20000) }); }
    catch (e) { r = null; why = 'no reply'; }
    if (r && r.ok) break;
    if (r) why = await whyOf(r, key);
    if (!whys.includes(why)) whys.push(why);
    /* مفتاح مرفوض أو رصيد خالص: تغيير الطلب ما يفيد */
    if (r && [401, 402, 403, 429].includes(r.status)) break;
  }
  if (!r || !r.ok) {
    /* آخر رد هو الأهم (الطلب المختصر)، وبعده اللي قبله */
    const st = r ? r.status : 0, why = whys.slice(-3).join(' ← '), h = whys.slice().reverse().map(hintOf).find((x) => x.code !== 'service');
    if (st === 401 || (st === 403 && !h)) return json(502, { error: 'مفتاح الخدمة مرفوض — تأكد منه بإعدادات السيرفر', code: 'bad-key', why });
    if (st === 402 || (st === 429 && !h)) return json(502, { error: 'خلص الرصيد أو الحد عند خدمة المتصفح السحابي', code: 'quota', why });
    if (h) return json(502, { ...h, why });
    if (whys.every((w) => w === 'no reply')) return json(502, { error: 'خدمة المتصفح السحابي ما ردّت — جرّب بعد شوي', code: 'no-reply', why });
    return json(502, { ...hintOf(''), why });
  }
  const d = await r.json().catch(() => ({}));
  if (!UUID.test(String(d.session_id || '')) || !embedOk(d.embed_url)) return json(502, { error: 'رد غريب من خدمة المتصفح السحابي' });
  return json(200, { id: d.session_id, embed: d.embed_url, admin: String(d.admin_token || '').slice(0, 200), profile: typeof want.profile === 'string' ? want.profile : want.profile ? d.session_id : '', timeout: want.timeout, lite: !want.quality && want.profile === plans[0].profile });
};
