#!/usr/bin/env node
/* 🛡️ فحص إصلاحات الأمان (موجة ٢٥ ديسمبر) بدون إنترنت:
   S-004 الحصة اليومية للذكاء الاصطناعي · S-010 رسائل الخطأ ما تكشف شي · S-017 التنظيف اليومي
   (S-009 سباق الأكواد وS-013 الدخول الحديث للحذف بـ tools/access-test.mjs)
   تشغيل: node tools/security-test.mjs */
import { useQuota, aiQuota, dayKey } from '../server/lib/quota.mjs';
import { cleanup, YEAR } from '../server/functions/cleanup.mjs';

let fail = 0; const ok = (name, cond, info = '') => { console.log((cond ? '✅ ' : '❌ ') + name + (info ? '  ' + info : '')); if (!cond) fail++; };

/* Firestore وهمي بنفس واجهة firestore() في gcp.mjs (مع شرط updateTime) */
function fakeDb() {
  const m = new Map(); let t = 1;
  const cmp = { LESS_THAN: (a, b) => a < b, EQUAL: (a, b) => a === b };
  return {
    m,
    async get(p) { await null; const d = m.get(p); return d ? { data: structuredClone(d.data), updateTime: d.ut } : null; },
    async set(p, data, { ifUpdateTime, ifMissing } = {}) {
      await null; const cur = m.get(p);
      if (ifUpdateTime && (!cur || cur.ut !== ifUpdateTime)) return false;
      if (ifMissing && cur) return false;
      m.set(p, { data: structuredClone(data), ut: 'u' + t++ }); return true;
    },
    async del(p) { m.delete(p); return true; },
    async where(col, field, value, limit, op = 'EQUAL', raw = null) {
      const want = raw ? (raw.timestampValue ? Date.parse(raw.timestampValue) : Number(raw.integerValue)) : value;
      return [...m.entries()].filter(([k, d]) => k.startsWith(col + '/') && d.data[field] !== undefined && cmp[op](d.data[field], want)).slice(0, limit).map(([k, d]) => ({ path: k, data: d.data }));
    },
  };
}

// 1) S-004: الحصة اليومية
{ const db = fakeDb(), now = Date.parse('2026-12-25T10:00:00Z');
  let last; for (let i = 0; i < 3; i++) last = await useQuota('u1', 'images', 3, { db, now });
  ok('الحصة: ٣ طلبات من ٣ تمشي', last.ok && last.used === 3);
  ok('الحصة: الرابع يُرفض', !(await useQuota('u1', 'images', 3, { db, now })).ok);
  ok('الحصة: حساب ثاني ما يتأثر', (await useQuota('u2', 'images', 3, { db, now })).ok);
  ok('الحصة: نوع ثاني (روقان) ما يتأثر', (await useQuota('u1', 'text', 3, { db, now })).ok);
  ok('الحصة: ترجع باليوم الجديد (بتوقيت الرياض)', (await useQuota('u1', 'images', 3, { db, now: now + 86400e3 })).ok && dayKey(Date.parse('2026-12-25T21:30:00Z')) === '2026-12-26');
  const db2 = fakeDb(), rs = await Promise.all(Array.from({ length: 6 }, () => useQuota('u9', 'images', 4, { db: db2, now })));
  ok('الحصة: ٦ طلبات بنفس اللحظة وحدها ٤ → ٤ بس تمشي', rs.filter((r) => r.ok).length === 4 && db2.m.get('quota/u9').data.images === 4, rs.map((r) => r.ok ? 1 : 0).join(''));
  ok('الحصة: بدون قاعدة بيانات تشتغل بالذاكرة', (await useQuota('m1', 'images', 1, { db: null, now })).ok && !(await useQuota('m1', 'images', 1, { db: null, now })).ok);
  process.env.AI_DAY_IMAGES = '2'; process.env.AI_DAY_ALL_IMAGES = '3'; process.env.OWNER_EMAIL = 'owner@x';
  const db3 = fakeDb(), A = { uid: 'a', email: 'a@x', verified: true }, B = { uid: 'b', email: 'b@x', verified: true };
  const a1 = await aiQuota(A, 'images', { db: db3, now }), a2 = await aiQuota(A, 'images', { db: db3, now }), a3 = await aiQuota(A, 'images', { db: db3, now });
  ok('الحصة: الحد لكل حساب من متغيّر البيئة (٢)', a1.ok && a2.ok && !a3.ok && a3.who === 'user');
  const b1 = await aiQuota(B, 'images', { db: db3, now }), b2 = await aiQuota(B, 'images', { db: db3, now });
  ok('الحصة: سقف الكل (٣) يوقف حتى لو الحساب عنده باقي', b1.ok && !b2.ok && b2.who === 'all');
  const O = { uid: 'o', email: 'owner@x', verified: true }, db4 = fakeDb(); let n = 0; for (let i = 0; i < 12; i++) if ((await aiQuota(O, 'images', { db: db4, now: now + 9e9 })).ok) n++;
  ok('الحصة: صاحب البوابة حصته ×٥ (بس يوقفه سقف الكل)', n === 3, 'n=' + n);
  const db5 = fakeDb(), Ou = { uid: 'o2', email: 'owner@x', verified: false }; let k = 0; process.env.AI_DAY_ALL_IMAGES = '100';
  for (let i = 0; i < 5; i++) if ((await aiQuota(Ou, 'images', { db: db5, now })).ok) k++;
  ok('الحصة: إيميل صاحب البوابة بدون تحقق = حساب عادي', k === 2, 'k=' + k);
  delete process.env.AI_DAY_IMAGES; delete process.env.AI_DAY_ALL_IMAGES; }

// 2) S-010: رسائل «رسمات علي» ما تكشف شكل المفتاح ولا رد Google لغير صاحب البوابة
{ const { default: ali, keyHint } = await import('../server/functions/ali-ai.mjs');
  ok('keyHint ما يذكر أول حروف المفتاح ولا طوله', !/gen-|abcd|16/.test(keyHint('gen-abcdefgh1234')) && !/37/.test(keyHint('AIza' + 'x'.repeat(33))) && !keyHint('AIza' + 'x'.repeat(35)));
  const realFetch = globalThis.fetch; let gem = 0;
  globalThis.fetch = async (url, o = {}) => {
    const J = (st, b) => new Response(JSON.stringify(b), { status: st });
    if (url.includes('identitytoolkit')) { const t = JSON.parse(o.body).idToken; return t === 'own' ? J(200, { users: [{ localId: 'o', email: 'owner@x', emailVerified: true }] }) : t === 'kid' ? J(200, { users: [{ localId: 'k', email: 'kid@x', emailVerified: true }] }) : J(400, {}); }
    if (url.includes('generativelanguage')) { gem++; return J(403, { error: { message: 'API key not valid. Please pass a valid API key. project 123456789' } }); }
    return J(404, {});
  };
  const IMG = 'data:image/png;base64,' + 'A'.repeat(100);
  const call = async (idToken, key) => { if (key === undefined) delete process.env.GEMINI_API_KEY; else process.env.GEMINI_API_KEY = key; const r = await ali(new Request('http://x/api/ali-ai', { method: 'POST', body: JSON.stringify({ idToken, image: IMG }) })); return { status: r.status, ...(await r.json()) }; };
  delete process.env.FIREBASE_SERVICE_ACCOUNT;
  let r = await call('nobody', 'gen-lang-client-0123'); ok('بدون دخول = 401 قبل أي كلام عن المفتاح', r.status === 401 && !/GEMINI|Cloudflare|gen-/.test(r.error), r.error);
  r = await call('kid', undefined); ok('مفتاح ناقص: الطفل يشوف رسالة عامة', r.status === 503 && !/GEMINI|Cloudflare/.test(r.error), r.error);
  r = await call('own', undefined); ok('مفتاح ناقص: صاحب البوابة يشوف وين يضيفه', r.status === 503 && /GEMINI_API_KEY/.test(r.error));
  r = await call('kid', 'gen-lang-client-0123'); ok('مفتاح غلط: الطفل ما يشوف أول حروفه ولا رد Google', r.status === 503 && !/gen-|API key|123456789|طول/.test(r.error), r.error);
  r = await call('own', 'gen-lang-client-0123'); ok('مفتاح غلط: صاحب البوابة يعرف إنه مرفوض بدون ما ينكشف أوله', /مرفوض/.test(r.error) && !/gen-l|0123/.test(r.error), r.error);
  globalThis.fetch = realFetch; }

// 3) S-017: التنظيف اليومي
{ const db = fakeDb(), now = Date.parse('2026-12-25T00:17:00Z'), old = now - YEAR - 86400e3;
  const put = (p, d) => db.m.set(p, { data: d, ut: 'x' });
  put('requests/old_new', { uid: 'a', status: 'new', createdAt: old });
  put('requests/old_building', { uid: 'a', status: 'building', createdAt: old });
  put('requests/old_ready', { uid: 'a', status: 'ready', createdAt: old });
  put('requests/old_touched', { uid: 'a', status: 'review', createdAt: old, updatedAt: now - 30 * 86400e3 });
  put('requests/fresh', { uid: 'b', status: 'new', createdAt: now - 10 * 86400e3 });
  put('quota/a', { day: '2026-10-01', images: 3, at: now - 60 * 86400e3 }); put('quota/b', { day: '2026-12-25', images: 1, at: now - 3600e3 });
  const out = await cleanup(db, now);
  ok('تنظيف: الطلبات اللي ما كملت بعد سنة انحذفت', !db.m.has('requests/old_new') && !db.m.has('requests/old_building'));
  ok('تنظيف: الطلب الجاهز (العالم انسلّم) باقي', db.m.has('requests/old_ready'));
  ok('تنظيف: الطلب اللي انعدّل من شهر باقي', db.m.has('requests/old_touched'));
  ok('تنظيف: الطلب الجديد باقي', db.m.has('requests/fresh'));
  ok('تنظيف: عدّاد حصة قديم انحذف والجديد باقي', !db.m.has('quota/a') && db.m.has('quota/b'));
  ok('تنظيف: العدد صحيح', out.requests === 2 && out.quota === 1, JSON.stringify(out)); }

console.log(fail ? `\n❌ ${fail} فشل` : '\n✅ كل فحوصات الأمان نجحت'); process.exit(fail ? 1 : 0);
