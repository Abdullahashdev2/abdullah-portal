/* =====================================================================
   🧮 حصة يومية لكل حساب (S-004) — عشان ما أحد يصرف مفتاح الذكاء الاصطناعي بطلبات كثيرة
   - العدّاد بـ Firestore: quota/{uid} = { day, <نوع>: عدد } — قواعد Firestore تقفله عن المتصفح (ما له match = ممنوع)
   - فيه حصة لكل الحسابات مع بعض (quota/_all) كسقف للميزانية
   - الكتابة بشرط (ifUpdateTime) عشان طلبين بنفس اللحظة ما يعدّون مرة وحدة
   - لو Firestore مو موجود أو وقف: عدّاد بالذاكرة (أضعف بس أحسن من لا شي)
   ===================================================================== */
import { serviceAccount, firestore } from './gcp.mjs';

/* اليوم بتوقيت الرياض (UTC+3): الحصة ترجع الساعة ١٢ الليل عندنا */
export const dayKey = (now = Date.now()) => new Date(now + 3 * 3600e3).toISOString().slice(0, 10);

const mem = new Map();
function memUse(key, kind, limit, day) {
  const k = key + '|' + kind + '|' + day, n = (mem.get(k) || 0) + 1;
  if (mem.size > 5000) mem.clear();
  mem.set(k, n); return { ok: n <= limit, used: n, limit, mem: true };
}

/* نحجز طلب واحد. يرجّع { ok, used, limit } */
export async function useQuota(key, kind, limit, { db, now = Date.now() } = {}) {
  const day = dayKey(now);
  if (!(limit > 0)) return { ok: false, used: 0, limit: 0 };
  if (db === undefined) { const sa = serviceAccount(); db = sa ? firestore(sa) : null; }
  if (!db) return memUse(key, kind, limit, day);
  try {
    for (let i = 0; i < 5; i++) {
      const cur = await db.get('quota/' + key);
      const d = cur && cur.data && cur.data.day === day ? cur.data : { day };
      const used = Number(d[kind]) || 0;
      if (used >= limit) return { ok: false, used, limit };
      const ok = await db.set('quota/' + key, { ...d, day, [kind]: used + 1, at: now }, cur ? { ifUpdateTime: cur.updateTime } : { ifMissing: true });
      if (ok) return { ok: true, used: used + 1, limit };
    }
    return { ok: false, used: limit, limit, busy: true };
  } catch (e) { console.error('quota', e && e.message); return memUse(key, kind, limit, day); }
}

const num = (v, d) => { const n = Number(v); return Number.isFinite(n) && n >= 0 ? Math.floor(n) : d; };
const owners = () => String(process.env.OWNER_EMAIL || '').toLowerCase().split(/[,\s]+/).filter(Boolean);

/* الحصة لنوع (images = رسمات علي، text = روقان). صاحب البوابة حصته ×٥.
   الأرقام تتغيّر بمتغيّرات بيئة (مو أسرار): AI_DAY_IMAGES، AI_DAY_TEXT، AI_DAY_ALL_IMAGES، AI_DAY_ALL_TEXT */
export const LIMITS = {
  images: () => ({ user: num(process.env.AI_DAY_IMAGES, 15), all: num(process.env.AI_DAY_ALL_IMAGES, 150) }),
  text: () => ({ user: num(process.env.AI_DAY_TEXT, 40), all: num(process.env.AI_DAY_ALL_TEXT, 1500) }),
};
export async function aiQuota(user, kind, opts = {}) {
  const L = LIMITS[kind](), mine = owners().includes(user.email) && user.verified ? L.user * 5 : L.user;
  const u = await useQuota(user.uid, kind, mine, opts);
  if (!u.ok) return { ok: false, who: 'user', ...u };
  const a = await useQuota('_all', kind, L.all, opts);
  if (!a.ok) return { ok: false, who: 'all', ...a };
  return { ok: true, used: u.used, limit: u.limit };
}
