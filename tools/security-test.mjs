#!/usr/bin/env node
/* 🛡️ فحص إصلاحات الأمان (موجة ٢٥ ديسمبر) بدون إنترنت:
   S-004 الحصة اليومية للذكاء الاصطناعي · S-010 رسائل الخطأ ما تكشف شي · S-017 التنظيف اليومي
   (S-009 سباق الأكواد وS-013 الدخول الحديث للحذف بـ tools/access-test.mjs)
   تشغيل: node tools/security-test.mjs */
import { useQuota, aiQuota, dayKey } from '../server/lib/quota.mjs';
import { cleanup, YEAR } from '../server/functions/cleanup.mjs';
import ownerVault, { checkBox } from '../server/functions/owner-vault.mjs';
import talkAi, { cleanIn, cleanOut } from '../server/functions/talk-ai.mjs';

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

// 4) خزنة صاحب الحساب: صاحبها بس، صندوق مقفول بس، والسيرفر ما يرجّع شي لغيره
{ delete process.env.OWNER_EMAIL; const db = fakeDb(), env = { OWNER_EMAIL: 'owner@example.com' };
  const users = { good: { uid: 'U1', email: 'owner@example.com', verified: true }, other: { uid: 'U2', email: 'x@example.com', verified: true }, unv: { uid: 'U3', email: 'owner@example.com', verified: false } };
  const verify = async (t) => users[t] || null;
  let ipN = 0; const call = (body, e = env, raw) => ownerVault(new Request('https://x/api/owner-vault', { method: 'POST', headers: { 'content-type': 'application/json', 'cf-connecting-ip': '10.0.0.' + (ipN++ % 200) }, body: raw !== undefined ? raw : JSON.stringify(body) }), e, fetch, { db, verify });
  const box = { v: 1, s: 'A'.repeat(22), iv: 'B'.repeat(16), it: 600000, c: 'C'.repeat(400) };
  ok('خزنة: بدون OWNER_EMAIL مقفولة', (await call({ idToken: 'good', op: 'get', k: 'f1' }, {})).status === 503);
  ok('خزنة: حساب ثاني مرفوض', (await call({ idToken: 'other', op: 'get', k: 'f1' })).status === 403);
  ok('خزنة: إيميل مو موثّق مرفوض', (await call({ idToken: 'unv', op: 'put', k: 'f1', box })).status === 403);
  ok('خزنة: بدون تذكرة مرفوض', (await call({ op: 'get', k: 'f1' })).status === 403);
  ok('خزنة: مفتاح مو معروف مرفوض', (await call({ idToken: 'good', op: 'get', k: '../users' })).status === 400);
  ok('خزنة: عملية مو معروفة مرفوضة', (await call({ idToken: 'good', op: 'list', k: 'f1' })).status === 400);
  ok('خزنة: فاضية → ٤٠٤', (await call({ idToken: 'good', op: 'get', k: 'f1' })).status === 404);
  ok('خزنة: صندوق فيه نص عادي مرفوض', (await call({ idToken: 'good', op: 'put', k: 'f1', box: { ...box, c: 'data:image/webp;base64,AAAA' } })).status === 400);
  ok('خزنة: لفّات قليلة مرفوضة', (await call({ idToken: 'good', op: 'put', k: 'f1', box: { ...box, it: 1000 } })).status === 400);
  ok('خزنة: حقول زيادة ما تنحفظ', !checkBox({ ...box, x: 1 }).x && checkBox({ ...box, v: 2 }) === null);
  ok('خزنة: طلب كبير مرفوض', (await call(null, env, '{"idToken":"good","op":"put","k":"f1","pad":"' + 'x'.repeat(1200000) + '"}')).status === 413);
  ok('خزنة: صاحبها يحفظ', (await call({ idToken: 'good', op: 'put', k: 'f1', box })).status === 200);
  const pth = [...db.m.keys()][0] || '';
  ok('خزنة: المسار بصمة، مو الإيميل ولا uid', /^vault\/[0-9a-f]{32}_f1$/.test(pth) && !pth.includes('U1') && !pth.includes('owner'));
  const g = await call({ idToken: 'good', op: 'get', k: 'f1' }), gj = await g.json();
  ok('خزنة: صاحبها يرجع ياخذه كما هو', g.status === 200 && gj.box && gj.box.c === box.c && gj.box.it === 600000);
  ok('خزنة: الحساب الثاني ما ياخذه', (await call({ idToken: 'other', op: 'get', k: 'f1' })).status === 403);
  ok('خزنة: صاحبها يحذفه', (await call({ idToken: 'good', op: 'del', k: 'f1' })).status === 200 && db.m.size === 0);
  ok('خزنة: GET مرفوض', (await ownerVault(new Request('https://x/api/owner-vault'), env, fetch, { db, verify })).status === 405); }

// 5) رفيقة القصة: صاحب الحساب بس، المفتاح ما يطلع، والمدخلات والردود تتنظّف
{ delete process.env.OWNER_EMAIL; delete process.env.GEMINI_API_KEY; const env = { OWNER_EMAIL: 'owner@example.com', GEMINI_API_KEY: 'test-key-123' };
  const users = { good: { uid: 'T1', email: 'owner@example.com', verified: true }, other: { uid: 'T2', email: 'x@example.com', verified: true }, unv: { uid: 'T3', email: 'owner@example.com', verified: false } };
  let quotaN = 0, sent = null; const deps = { verify: async (t) => users[t] || null, quota: async () => ({ ok: ++quotaN < 1000 }) };
  const gem = (reply, st = 200) => async (url, o) => { sent = { url, o }; return new Response(JSON.stringify(reply), { status: st, headers: { 'content-type': 'application/json' } }); };
  const good = gem({ candidates: [{ content: { parts: [{ text: JSON.stringify({ say: 'هلا <b>حبيبي</b>', act: 'rm -rf', mood: 'happy', mem: 'notes' }) }] } }] });
  let ipN = 0; const call = (body, e = env, f = good, raw) => talkAi(new Request('https://x/api/talk-ai', { method: 'POST', headers: { 'content-type': 'application/json', 'cf-connecting-ip': '10.1.0.' + (ipN++ % 200) }, body: raw !== undefined ? raw : JSON.stringify(body) }), e, f, deps);
  ok('رفيقة: بدون OWNER_EMAIL مقفولة', (await call({ idToken: 'good', text: 'هلا' }, { GEMINI_API_KEY: 'k' })).status === 503);
  ok('رفيقة: بدون مفتاح مقفولة', (await call({ idToken: 'good', text: 'هلا' }, { OWNER_EMAIL: 'owner@example.com' })).status === 503);
  ok('رفيقة: حساب ثاني مرفوض', (await call({ idToken: 'other', text: 'هلا' })).status === 403);
  ok('رفيقة: إيميل مو موثّق مرفوض', (await call({ idToken: 'unv', text: 'هلا' })).status === 403);
  ok('رفيقة: بدون تذكرة مرفوض', (await call({ text: 'هلا' })).status === 403);
  ok('رفيقة: رسالة فاضية مرفوضة', (await call({ idToken: 'good', text: '   ' })).status === 400);
  ok('رفيقة: طلب كبير مرفوض', (await call(null, env, good, '{"idToken":"good","text":"' + 'x'.repeat(30000) + '"}')).status === 413);
  const r = await call({ idToken: 'good', text: 'هلا', nm: 'ريم', story: 's'.repeat(5000), hist: Array.from({ length: 40 }, (_, i) => ({ r: i % 2 ? 'a' : 'u', t: 'm' + i })) }), j = await r.json();
  ok('رفيقة: صاحب الحساب ياخذ رد', r.status === 200 && j.ok && j.say.length > 0);
  ok('رفيقة: الرد بدون وسوم', !/[<>]/.test(j.say));
  ok('رفيقة: حركة مو معروفة تصير none', j.act === 'none' && j.mood === 'happy');
  const sb = JSON.parse(sent.o.body);
  ok('رفيقة: المفتاح بالهيدر بس (مو بالرابط ولا الجسم)', sent.o.headers['x-goog-api-key'] === 'test-key-123' && !sent.url.includes('test-key') && !sent.o.body.includes('test-key'));
  ok('رفيقة: المحادثة مقصوصة (١٢ + الرسالة)', sb.contents.length === 13);
  ok('رفيقة: القصة مقصوصة', sb.systemInstruction.parts[0].text.length < 6000);
  ok('رفيقة: القواعد موجودة بالتعليمات', /Never sexual or explicit/.test(sb.systemInstruction.parts[0].text) && /Never claim to be a real human/.test(sb.systemInstruction.parts[0].text));
  ok('رفيقة: رد محظور يرجع رد لطيف', (await (await call({ idToken: 'good', text: 'x' }, env, gem({ candidates: [{ finishReason: 'SAFETY' }] }))).json()).act === 'none');
  ok('رفيقة: رد خربان → ٥٠٢', (await call({ idToken: 'good', text: 'x' }, env, gem({ candidates: [{ content: { parts: [{ text: 'not json' }] } }] }))).status === 502);
  ok('رفيقة: خطأ Google ما ينكشف', !(await (await call({ idToken: 'good', text: 'x' }, env, gem({ error: { message: 'API key test-key-123 invalid' } }, 400))).text()).includes('test-key'));
  ok('رفيقة: التنظيف', cleanIn({ text: 'a', nm: 'x'.repeat(50) }).nm.length === 16 && cleanIn({ text: '' }) === null && cleanOut({ say: '' }) === null && cleanOut([]) === null);
  ok('رفيقة: GET مرفوض', (await talkAi(new Request('https://x/api/talk-ai'), env, good, deps)).status === 405); }

// 6) باب ملفات المساحة: تذاكر يوقّعها السيرفر بس، وبدون كوكي سليم الملفات «مو موجودة»
{ const { mint, check, GATED, COOKIE } = await import('../server/lib/gate.mjs');
  const loungeGate = (await import('../server/functions/lounge-gate.mjs')).default, loungeOwner = (await import('../server/functions/lounge-owner.mjs')).default;
  const worker = (await import('../worker.js')).default;
  const SA0 = process.env.FIREBASE_SERVICE_ACCOUNT;
  const fakeSA = JSON.stringify({ client_email: 'gate@test.invalid', ['private' + '_key']: 'TEST-' + 'k'.repeat(160) });
  process.env.FIREBASE_SERVICE_ACCOUNT = fakeSA;
  const env = { OWNER_EMAIL: 'boss@test.invalid' }, nowM = () => Math.floor(Date.now() / 60000);
  const users = (email, verified = true) => async () => ({ ok: true, json: async () => ({ users: [{ localId: 'u1', email, emailVerified: verified }] }) });
  const post = (fn, body, fetchFn, hdr = {}) => fn(new Request('https://x/api/x', { method: 'POST', headers: { 'content-type': 'application/json', 'cf-connecting-ip': '10.0.0.' + Math.floor(Math.random() * 250), ...hdr }, body: JSON.stringify(body) }), env, fetchFn);
  const ckOf = (r) => { const m = /nw_lg=([^;]+)/.exec(r.headers.get('set-cookie') || ''); return m ? m[1] : ''; };
  const assets = { fetch: async (req) => new Response('FILE ' + new URL(req.url).pathname, { headers: { 'content-type': 'text/javascript', 'cache-control': 'public, max-age=31536000' } }) };
  const get = (path, ck) => worker.fetch(new Request('https://x' + path, { headers: ck ? { cookie: COOKIE + '=' + ck } : {} }), { ...env, ASSETS: assets });

  const c = await mint(env, 'c', 'o', { mins: 60 }), p = await mint(env, 'p', 'g', { mins: 60 });
  ok('الباب: تذكرة سليمة تنقرا', (await check(env, c, 'c')).role === 'o' && (await check(env, p, 'p')).role === 'g');
  ok('الباب: تصريح الدعوة ما يشتغل ككوكي، ولا العكس', (await check(env, p, 'c')) === null && (await check(env, c, 'p')) === null);
  ok('الباب: تذكرة منتهية = old', (await check(env, await mint(env, 'c', 'o', { exp: nowM() - 1 }), 'c')) === 'old');
  const f = c.slice(0, -2) + (c.endsWith('AA') ? 'BB' : 'AA');
  ok('الباب: توقيع مزوّر مرفوض', (await check(env, f, 'c')) === null && (await check(env, c.replace('.o.', '.g.'), 'c')) === null);
  ok('الباب: تمديد الانتهاء بدون توقيع مرفوض', (await check(env, c.replace(/\.([0-9a-z]+)\.(?=[^.]+$)/, (m, e) => '.' + (parseInt(e, 36) + 9999).toString(36) + '.'), 'c')) === null);
  { /* مفتاح المتصفح السحابي تعرفه شركته: ما يصنع تذاكر أبداً، وإضافته ما تلغي التذاكر الموجودة */
    const { hasKey } = await import('../server/lib/gate.mjs'), hb = 'sk_' + 'h'.repeat(60), own = { LOUNGE_GATE_KEY: 'g'.repeat(40) };
    const keep = process.env.FIREBASE_SERVICE_ACCOUNT; delete process.env.FIREBASE_SERVICE_ACCOUNT; /* السر الوهمي حق الاختبارات الثانية */
    ok('الباب: مفتاح المتصفح لحاله ما يفتح شي', !(await hasKey({ HYPERBEAM_API_KEY: hb })) && (await mint({ HYPERBEAM_API_KEY: hb }, 'c', 'o', { mins: 60 })) === '');
    const old = await mint(own, 'p', 'g', { mins: 60 }), gem = { GEMINI_API_KEY: 'm'.repeat(39) }, old2 = await mint(gem, 'p', 'g', { mins: 60 });
    ok('الباب: إضافة مفتاح المتصفح ما تلمس الدعوات', !!(await check({ ...own, HYPERBEAM_API_KEY: hb }, old, 'p')) && !!(await check({ ...gem, HYPERBEAM_API_KEY: hb }, old2, 'p')));
    if (keep !== undefined) process.env.FIREBASE_SERVICE_ACCOUNT = keep;
  }
  ok('الباب: تغيير LOUNGE_GATE_EPOCH يلغي كل التذاكر', (await check({ ...env, LOUNGE_GATE_EPOCH: '2' }, c, 'c')) === null);
  ok('الباب: الملفات المقفولة', GATED.test('/apps/ninja-worlds/lounge.js') && GATED.test('/apps/ninja-worlds/lounge-real.js') && GATED.test('/apps/ninja-worlds/models/people/v3/p_leen.glb') && !GATED.test('/apps/ninja-worlds/main.js') && !GATED.test('/apps/ninja-worlds/nw-door.js') && !GATED.test('/apps/ninja-worlds/models/hero.glb'));

  ok('الباب: ملف خاص بدون كوكي = ٤٠٤', (await get('/apps/ninja-worlds/lounge.js')).status === 404 && (await get('/apps/ninja-worlds/models/people/v3/mo_f.glb')).status === 404);
  ok('الباب: بكوكي مزوّر أو منتهي = ٤٠٤', (await get('/apps/ninja-worlds/lounge.js', f)).status === 404 && (await get('/apps/ninja-worlds/lounge.js', await mint(env, 'c', 'o', { exp: nowM() - 1 }))).status === 404);
  ok('الباب: تصريح الدعوة نفسه ما يفتح الملفات', (await get('/apps/ninja-worlds/lounge.js', p)).status === 404);
  { const r = await get('/apps/ninja-worlds/lounge.js', c);
    ok('الباب: بكوكي سليم يعطي الملف، خاص وما ينحفظ عند غيرك', r.status === 200 && (await r.text()).includes('lounge.js') && /private/.test(r.headers.get('cache-control')) && r.headers.get('vary') === 'cookie'); }
  ok('الباب: الملفات العامة تمشي عادي', (await get('/apps/ninja-worlds/main.js')).status === 200 && (await get('/apps/ninja-worlds/nw-door.js')).status === 200);

  ok('الباب: حالة بدون كوكي = لا', (await (await loungeGate(new Request('https://x/api/lounge-gate'), env)).json()).ok === false);
  ok('الباب: حالة بكوكي = نعم', (await (await loungeGate(new Request('https://x/api/lounge-gate', { headers: { cookie: COOKIE + '=' + c } }), env)).json()).ok === true);
  { const r = await post(loungeGate, { pass: p }), sc = r.headers.get('set-cookie') || '', k = ckOf(r), got = await check(env, k, 'c');
    ok('الباب: تصريح سليم → كوكي HttpOnly وSecure وSameSite=Strict', r.status === 200 && /HttpOnly/.test(sc) && /Secure/.test(sc) && /SameSite=Strict/.test(sc) && got && got.role === 'g');
    ok('الباب: الكوكي ما يعيش أكثر من التصريح', got && got.exp <= (await check(env, p, 'p')).exp); }
  { const r = await post(loungeGate, { pass: await mint(env, 'p', 'g', { exp: nowM() - 1 }) }); ok('الباب: تصريح منتهي → old بدون كوكي', r.status === 403 && (await r.json()).code === 'old' && !r.headers.get('set-cookie')); }
  { const r = await post(loungeGate, { pass: c }); ok('الباب: كوكي ما يتحوّل تصريح', r.status === 403 && !r.headers.get('set-cookie')); }
  { const r = await post(loungeGate, { pass: 'x'.repeat(500) }); ok('الباب: تصريح طويل مرفوض', r.status === 400); }
  { const r = await post(loungeGate, { idToken: 't', days: 7 }, users('boss@test.invalid')), d = await r.json();
    ok('الباب: صاحب المساحة ياخذ تصريح دعوة', r.status === 200 && (await check(env, d.pass, 'p')).role === 'g'); }
  ok('الباب: حساب ثاني ما ياخذ تصريح', (await post(loungeGate, { idToken: 't', days: 7 }, users('other@test.invalid'))).status === 403);
  ok('الباب: إيميل مو موثّق ما ياخذ تصريح', (await post(loungeGate, { idToken: 't', days: 7 }, users('boss@test.invalid', false))).status === 403);
  ok('الباب: مدة غريبة مرفوضة', (await post(loungeGate, { idToken: 't', days: 365 }, users('boss@test.invalid'))).status === 400);
  { const r = await post(loungeOwner, { idToken: 't' }, users('boss@test.invalid')), k = ckOf(r), got = await check(env, k, 'c');
    ok('الباب: صاحب المساحة ياخذ كوكي ٢٤ ساعة بالأكثر', r.status === 200 && got && got.role === 'o' && got.exp <= nowM() + 1440); }
  ok('الباب: حساب ثاني ما ياخذ كوكي', !(await post(loungeOwner, { idToken: 't' }, users('other@test.invalid'))).headers.get('set-cookie'));
  { const ip = { 'cf-connecting-ip': '10.9.9.9' }; let last = 0; for (let i = 0; i < 32; i++) last = (await post(loungeGate, { pass: 'p1.g.1.AAAAAAAAAAAAAAAAAAAAAA' }, null, ip)).status; ok('الباب: محاولات كثيرة → ٤٢٩', last === 429); }
  process.env.FIREBASE_SERVICE_ACCOUNT = '';
  ok('الباب: بدون سر السيرفر كل شي مقفول', (await get('/apps/ninja-worlds/lounge.js', c)).status === 404 && (await post(loungeGate, { pass: p })).status === 503);
  /* صاحب المساحة بتذكرة Google نفسها (nw_lgo): تشتغل حتى بدون أي سر بالسيرفر. مفتاح Google هنا مزيّف للتجربة بس */
  { const { verify } = await import('../worker.js');
    const kp = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
    const jwk = { ...(await crypto.subtle.exportKey('jwk', kp.publicKey)), kid: 'gate-test' };
    const u8 = (s) => new TextEncoder().encode(s), b64 = (b) => Buffer.from(b).toString('base64url');
    const jwt = async (over = {}) => { const t = Math.floor(Date.now() / 1000), h = b64(u8(JSON.stringify({ alg: 'RS256', kid: 'gate-test' }))), pl = b64(u8(JSON.stringify({ iss: 'https://securetoken.google.com/abdullah-apps-dev2', aud: 'abdullah-apps-dev2', sub: 'u1', iat: t - 10, exp: t + 3000, email: 'boss@test.invalid', email_verified: true, ...over })));
      return h + '.' + pl + '.' + b64(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', kp.privateKey, u8(h + '.' + pl))); };
    await verify(await jwt(), { fetchImpl: async () => ({ ok: true, headers: new Headers({ 'cache-control': 'max-age=3600' }), json: async () => ({ keys: [jwk] }) }) });
    const own = (t) => worker.fetch(new Request('https://x/apps/ninja-worlds/lounge.js', { headers: { cookie: 'nw_lgo=' + encodeURIComponent(t) } }), { ...env, ASSETS: assets });
    ok('الباب: صاحب المساحة بتذكرة Google يفتح الملفات (بدون أي سر بالسيرفر)', (await own(await jwt())).status === 200);
    ok('الباب: تذكرة Google لحساب ثاني = ٤٠٤', (await own(await jwt({ email: 'other@test.invalid' }))).status === 404);
    ok('الباب: تذكرة Google بإيميل مو موثّق = ٤٠٤', (await own(await jwt({ email_verified: false }))).status === 404);
    ok('الباب: تذكرة Google منتهية = ٤٠٤', (await own(await jwt({ exp: Math.floor(Date.now() / 1000) - 5 }))).status === 404);
    ok('الباب: تذكرة Google لمشروع ثاني = ٤٠٤', (await own(await jwt({ aud: 'other-project' }))).status === 404);
    { const t = await jwt(), bad = t.slice(0, -3) + (t.endsWith('AAA') ? 'BBB' : 'AAA'); ok('الباب: تذكرة Google بتوقيع مزوّر = ٤٠٤', (await own(bad)).status === 404); }
    ok('الباب: حالة الباب تعرف صاحبه', (await (await worker.fetch(new Request('https://x/api/lounge-gate', { headers: { cookie: 'nw_lgo=' + encodeURIComponent(await jwt()) } }), { ...env, ASSETS: assets })).json()).role === 'o'); }
  if (SA0 === undefined) delete process.env.FIREBASE_SERVICE_ACCOUNT; else process.env.FIREBASE_SERVICE_ACCOUNT = SA0; }

console.log(fail ? `\n❌ ${fail} فشل` : '\n✅ كل فحوصات الأمان نجحت'); process.exit(fail ? 1 : 0);
