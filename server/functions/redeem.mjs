/* =====================================================================
   🔑 تفعيل كود (اشتراك «عالمي+» أو عالم خاص بعميل)
   POST /api/redeem  { idToken, code }
   - نتحقق من الحساب (رمز Firebase) — لازم يكون مسجّل دخول
   - الكود ما ينحفظ نصّه بأي مكان: نحفظ بصمته (sha256) بس، بـ codes/{بصمة}
   - المتصفح ما يقدر يكتب صلاحياته بنفسه (قواعد Firestore)؛ الكتابة من هنا بحساب الخدمة
   - يحتاج متغيّر البيئة FIREBASE_SERVICE_ACCOUNT كـSecret في Cloudflare (انظر docs/ACCESS.md)
   ===================================================================== */
import { serviceAccount, firestore, sha256, normCode, applyGrants, codeProblem } from '../lib/gcp.mjs';

const FIREBASE_API_KEY = process.env.FIREBASE_API_KEY || 'AIzaSyDji29RllwH-IjsXMGRAIFlwekD-tJdRNU';
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

async function verifyUser(idToken) {
  if (!idToken) return null;
  const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${FIREBASE_API_KEY}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ idToken }) });
  if (!r.ok) return null;
  const d = await r.json(); const u = d.users && d.users[0];
  return u ? { uid: u.localId, email: (u.email || '').toLowerCase() } : null;
}

// محاولات كثيرة من نفس الحساب = نوقفه شوي (حماية من التخمين). بالذاكرة: تكفي لأن الأكواد عشوائية طويلة
const tries = new Map();
const tooMany = (uid) => { const now = Date.now(), t = (tries.get(uid) || []).filter((x) => now - x < 10 * 60000); t.push(now); tries.set(uid, t); return t.length > 8; };

export default async (req) => {
  if (req.method !== 'POST') return json(405, { error: 'POST only' });
  const sa = serviceAccount();
  if (!sa) return json(503, { error: 'تفعيل الأكواد مو مجهّز بعد (ناقص إعداد السيرفر)' });
  let body; try { body = await req.json(); } catch (e) { return json(400, { error: 'طلب غير صالح' }); }
  const user = await verifyUser(body.idToken);
  if (!user) return json(401, { error: 'سجّل دخول أول' });
  if (tooMany(user.uid)) return json(429, { error: 'محاولات كثيرة — انتظر ١٠ دقايق' });
  const norm = normCode(body.code);
  if (norm.length < 8 || norm.length > 40) return json(400, { error: 'الكود غلط — تأكد منه وجرّب مرة ثانية' });
  const hash = sha256(norm), db = firestore(sa);
  for (let attempt = 0; attempt < 3; attempt++) {
    const [c, e] = await Promise.all([db.get('codes/' + hash), db.get('entitlements/' + user.uid)]);
    const prob = codeProblem(c && c.data, user.uid, hash, e && e.data);
    if (prob) return json(c ? 409 : 404, { error: prob });
    // نزيد عدّاد الكود أول (بشرط ما تغيّر) — لو اثنين بنفس اللحظة واحد بس ينجح
    const used = await db.set('codes/' + hash, { ...c.data, uses: (c.data.uses || 0) + 1, lastUid: user.uid, lastAt: Date.now() }, { ifUpdateTime: c.updateTime });
    if (!used) continue;
    const ent = applyGrants(e && e.data, c.data.grants);
    ent.redeemed = [...(ent.redeemed || []), hash].slice(-50); ent.updatedAt = Date.now();
    await db.set('entitlements/' + user.uid, ent);
    return json(200, { ok: true, ent: { plusUntil: ent.plusUntil || 0, items: ent.items || [] }, label: c.data.label || '' });
  }
  return json(409, { error: 'الكود مشغول — جرّب بعد ثواني' });
};

export const config = { path: '/api/redeem' };
