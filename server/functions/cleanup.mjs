/* =====================================================================
   🧹 تنظيف يومي (S-017) — اللي وعدنا فيه بسياسة الخصوصية (privacy.html ← «كم نحتفظ بالبيانات»)
   - طلبات «اطلب عالمك» اللي ما كملت (مو «جاهز») وصار لها سنة من آخر تعديل → تنحذف
   - عدّادات الحصة اليومية (quota) القديمة (أكثر من ٣٠ يوم) → تنحذف
   - يشتغل من Cloudflare Cron (wrangler.jsonc ← triggers) عن طريق scheduled() في worker.js
   - ما يلمس الطلبات الجاهزة (العالم انسلّم) — هذي تبقى لين صاحبها يحذف حسابه
   ===================================================================== */
import { serviceAccount, firestore } from '../lib/gcp.mjs';

export const YEAR = 365 * 86400000;
const ts = (ms) => ({ timestampValue: new Date(ms).toISOString() });
const lastEdit = (d) => Math.max(Number(d.updatedAt) || 0, Number(d.createdAt) || 0);

/* المنطق نفسه بدون شبكة — عشان نختبره بـ db وهمي (tools/security-test.mjs) */
export async function cleanup(db, now = Date.now()) {
  const out = { requests: 0, quota: 0 };
  const old = await db.where('requests', 'createdAt', null, 300, 'LESS_THAN', ts(now - YEAR));
  for (const r of old) {
    const d = r.data || {};
    if (d.status === 'ready') continue;
    if (!(lastEdit(d) > 0) || now - lastEdit(d) < YEAR) continue;
    await db.del(r.path); out.requests++;
  }
  const q = await db.where('quota', 'at', null, 300, 'LESS_THAN', { integerValue: String(now - 30 * 86400000) });
  for (const x of q) { await db.del(x.path); out.quota++; }
  return out;
}

export async function runCleanup() {
  const sa = serviceAccount(); if (!sa) return { skipped: 'no service account' };
  const out = await cleanup(firestore(sa));
  console.log('cleanup', JSON.stringify(out));
  return out;
}
