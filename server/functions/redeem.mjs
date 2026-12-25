/* =====================================================================
   🔑 تفعيل كود (اشتراك «عالمي+» أو عالم خاص بعميل)
   POST /api/redeem  { idToken, code }
   - نتحقق من الحساب (رمز Firebase) — لازم يكون مسجّل دخول
   - الكود ما ينحفظ نصّه بأي مكان: نحفظ بصمته (sha256) بس، بـ codes/{بصمة}
   - المتصفح ما يقدر يكتب صلاحياته بنفسه (قواعد Firestore)؛ الكتابة من هنا بحساب الخدمة
   - يحتاج متغيّر البيئة FIREBASE_SERVICE_ACCOUNT كـSecret في Cloudflare (انظر docs/ACCESS.md)
   ===================================================================== */
import { serviceAccount, firestore, sha256, normCode, applyGrants, codeProblem, verifyUser } from '../lib/gcp.mjs';

const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });


// محاولات كثيرة من نفس الحساب = نوقفه شوي (حماية من التخمين). بالذاكرة: تكفي لأن الأكواد عشوائية طويلة
const tries = new Map();
const tooMany = (uid) => { const now = Date.now(), t = (tries.get(uid) || []).filter((x) => now - x < 10 * 60000); t.push(now); tries.set(uid, t); return t.length > 8; };

/* نرجّع استخدام الكود لو ما قدرنا نكمل (عشان ما يضيع على صاحبه) */
async function giveBack(db, hash) {
  for (let i = 0; i < 3; i++) {
    const c = await db.get('codes/' + hash); if (!c || !(c.data.uses > 0)) return;
    if (await db.set('codes/' + hash, { ...c.data, uses: c.data.uses - 1 }, { ifUpdateTime: c.updateTime })) return;
  }
}

/* المنطق نفسه بدون شبكة — عشان نختبره بـ db وهمي (tools/security-test.mjs) */
export async function redeemWith(db, uid, hash, now = Date.now()) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const [c, e] = await Promise.all([db.get('codes/' + hash), db.get('entitlements/' + uid)]);
    const prob = codeProblem(c && c.data, uid, hash, e && e.data, now);
    if (prob) return { status: c ? 409 : 404, body: { error: prob } };
    // نزيد عدّاد الكود أول (بشرط ما تغيّر) — لو اثنين بنفس اللحظة واحد بس ينجح
    const used = await db.set('codes/' + hash, { ...c.data, uses: (c.data.uses || 0) + 1, lastUid: uid, lastAt: now }, { ifUpdateTime: c.updateTime });
    if (!used) continue;
    // S-009: الصلاحيات بعد تنكتب بشرط (ما تغيّرت من قرأناها) — لو كودين بنفس اللحظة لنفس الحساب ما يمسح واحد الثاني
    let cur = e;
    for (let j = 0; j < 5; j++) {
      if (j) cur = await db.get('entitlements/' + uid);
      if (cur && (cur.data.redeemed || []).includes(hash)) { await giveBack(db, hash); return { status: 409, body: { error: 'استخدمت هذا الكود من قبل ✓' } }; }
      const ent = applyGrants(cur && cur.data, c.data.grants, now);
      ent.redeemed = [...(ent.redeemed || []), hash].slice(-50); ent.updatedAt = now;
      const ok = await db.set('entitlements/' + uid, ent, cur ? { ifUpdateTime: cur.updateTime } : { ifMissing: true });
      if (ok) return { status: 200, body: { ok: true, ent: { plusUntil: ent.plusUntil || 0, items: ent.items || [] }, label: c.data.label || '' } };
    }
    await giveBack(db, hash);
    break;
  }
  return { status: 409, body: { error: 'الكود مشغول — جرّب بعد ثواني' } };
}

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
  const r = await redeemWith(firestore(sa), user.uid, sha256(norm));
  return json(r.status, r.body);
};

export const config = { path: '/api/redeem' };
