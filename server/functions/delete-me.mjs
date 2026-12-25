/* =====================================================================
   🗑️ «احذف حسابي وبياناتي»
   POST /api/delete-me  { idToken, confirm: "احذف" }
   - المتصفح يحذف بنفسه تقدّمه ونتائجه بالمتصدرين (قواعد Firestore تسمح لصاحبها)
   - هنا نحذف اللي المتصفح ما يقدر عليه: طلبات «اطلب عالمك»، العوالم الخاصة، الصلاحيات، وحساب الدخول نفسه
   - ما نحذف إلا بيانات صاحب الرمز (uid من رمز Firebase المتحقق منه)
   - سجلات الدفع (عند مزوّد الدفع) ما تنحذف من هنا — النظام يلزمنا نحتفظ فيها (مذكور بسياسة الخصوصية)
   - S-013: لازم يكون داخل من قريب (آخر ١٠ دقايق) — لو أحد أخذ جهاز مفتوح من أيام ما يقدر يحذف الحساب
   ===================================================================== */
import { serviceAccount, firestore, verifyUser, deleteAuthUser } from '../lib/gcp.mjs';

export const RECENT_MS = 10 * 60000;
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

/* المنطق نفسه بدون شبكة — عشان نختبره بـ db وهمي */
export async function wipe(db, uid) {
  const out = { requests: 0, worlds: 0, entitlements: 0 };
  const reqs = await db.where('requests', 'uid', uid);
  for (const r of reqs) { await db.del(r.path); out.requests++; }
  const worlds = await db.where('worlds', 'uid', uid);
  for (const w of worlds) if (w.data && w.data.tier === 'private' && w.data.uid === uid) { await db.del(w.path); out.worlds++; }
  const ent = await db.get('entitlements/' + uid);
  if (ent) { await db.del('entitlements/' + uid); out.entitlements = 1; }
  return out;
}

export default async (req) => {
  if (req.method !== 'POST') return json(405, { error: 'POST only' });
  const sa = serviceAccount();
  if (!sa) return json(503, { error: 'الحذف الكامل مو مجهّز بالسيرفر بعد' });
  let body; try { body = await req.json(); } catch (e) { return json(400, { error: 'طلب غير صالح' }); }
  if (body.confirm !== 'احذف') return json(400, { error: 'لازم تأكيد الحذف' });
  const user = await verifyUser(body.idToken);
  if (!user) return json(401, { error: 'سجّل دخول من جديد' });
  if (!(user.authTime > 0) || Date.now() - user.authTime > RECENT_MS) return json(401, { error: 'عشان نتأكد إنه أنت: أكّد دخولك من جديد وبعدها احذف', recent: true });
  const done = await wipe(firestore(sa), user.uid);
  const auth = await deleteAuthUser(sa, user.uid);
  return json(200, { ok: true, ...done, auth });
};

export const config = { path: '/api/delete-me' };
