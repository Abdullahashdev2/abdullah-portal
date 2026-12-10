#!/usr/bin/env node
/* 🧪 فحص نظام الأقفال كامل بدون إنترنت: /api/redeem + منطق الصلاحيات + كود مستخدم مرتين + سباق بين شخصين
   نزيّف Google (رمز الدخول + Firestore + التحقق من الحساب) بـ fetch وهمي — المفتاح RSA حقيقي والتوقيع حقيقي.
   تشغيل: node tools/access-test.mjs */
import { generateKeyPairSync, createVerify } from 'node:crypto';
import { sha256, normCode, applyGrants, codeProblem, toFs, fromFs } from '../netlify/lib/gcp.mjs';

let fail = 0; const ok = (name, cond, info = '') => { console.log((cond ? '✅ ' : '❌ ') + name + (info ? '  ' + info : '')); if (!cond) fail++; };

// 1) منطق صرف
{ const now = 1_000_000_000_000, e = applyGrants(null, ['plus:30', 'item:ninja-worlds/c_x'], now);
  ok('plus:30 = ٣٠ يوم', e.plusUntil === now + 30 * 86400000); ok('item ينضاف', e.items.includes('ninja-worlds/c_x'));
  const e2 = applyGrants(e, ['plus:30', 'item:ninja-worlds/c_x'], now); ok('plus يتمدّد فوق الباقي', e2.plusUntil === now + 60 * 86400000); ok('item ما يتكرر', e2.items.length === 1);
  ok('grant غلط يتجاهل', applyGrants(null, ['plus:abc', 'item:../x', 'admin'], now).items.length === 0);
  ok('كود ناقص', !!codeProblem(null, 'u', 'h')); ok('كود مستخدم', !!codeProblem({ uses: 1, maxUses: 1 }, 'u', 'h')); ok('كود لحساب ثاني', !!codeProblem({ uid: 'x' }, 'u', 'h'));
  ok('كود منتهي', !!codeProblem({ expires: 5 }, 'u', 'h', null, 10)); ok('كود سليم', codeProblem({ maxUses: 1 }, 'u', 'h') === null);
  ok('تطبيع الكود', normCode(' nw-ab12c-de34f ') === 'NWAB12CDE34F'); ok('toFs/fromFs', JSON.stringify(fromFs(toFs({ a: [1, 'x', true], b: { c: 2.5 } }))) === JSON.stringify({ a: [1, 'x', true], b: { c: 2.5 } })); }

// 2) Google وهمي
const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: { type: 'pkcs8', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } });
process.env.FIREBASE_SERVICE_ACCOUNT = JSON.stringify({ project_id: 'demo', client_email: 'svc@demo.iam', private_key: privateKey });
const store = new Map(); let clock = 1; const USERS = { tokA: 'uidA', tokB: 'uidB' }; let sigOk = false;
globalThis.fetch = async (url, o = {}) => {
  const J = (st, b) => new Response(JSON.stringify(b), { status: st });
  if (url.startsWith('https://oauth2.googleapis.com/token')) {
    const jwt = new URLSearchParams(o.body).get('assertion').split('.');
    sigOk = createVerify('RSA-SHA256').update(jwt[0] + '.' + jwt[1]).verify(publicKey, Buffer.from(jwt[2], 'base64url'));
    return sigOk ? J(200, { access_token: 'AT', expires_in: 3600 }) : J(401, {});
  }
  if (url.includes('identitytoolkit')) { const uid = USERS[JSON.parse(o.body).idToken]; return uid ? J(200, { users: [{ localId: uid, email: uid + '@x' }] }) : J(400, {}); }
  const m = /documents\/([^?]+)(\?(.*))?$/.exec(url); if (!m) return J(404, {});
  if (o.headers.authorization !== 'Bearer AT') return J(403, {});
  const path = m[1], q = new URLSearchParams(m[3] || ''), cur = store.get(path);
  if (!o.method || o.method === 'GET') return cur ? J(200, { fields: cur.fields, updateTime: cur.updateTime }) : J(404, {});
  if (q.get('currentDocument.updateTime') && (!cur || cur.updateTime !== q.get('currentDocument.updateTime'))) return J(400, { error: 'FAILED_PRECONDITION' });
  if (q.get('currentDocument.exists') === 'false' && cur) return J(409, {});
  store.set(path, { fields: JSON.parse(o.body).fields, updateTime: 't' + clock++ }); return J(200, {});
};
const { default: redeem } = await import('../netlify/functions/redeem.mjs');
const call = async (idToken, code) => { const r = await redeem(new Request('http://x/api/redeem', { method: 'POST', body: JSON.stringify({ idToken, code }) })); return { status: r.status, ...(await r.json()) }; };
const putCode = (code, doc) => store.set('codes/' + sha256(normCode(code)), { fields: toFs(doc).mapValue.fields, updateTime: 't0' });

putCode('NW-AAAAA-BBBBB', { grants: ['plus:30'], label: 'شهر', maxUses: 1, uses: 0, active: true });
putCode('NW-CCCCC-DDDDD', { grants: ['item:ninja-worlds/c_ahmad'], maxUses: 5, uses: 0, active: true });
putCode('NW-EEEEE-FFFFF', { grants: ['plus:7'], maxUses: 1, uses: 0, active: true });

let r = await call(null, 'NW-AAAAA-BBBBB'); ok('بدون دخول = 401', r.status === 401);
r = await call('tokA', 'NW-ZZZZZ-ZZZZZ'); ok('كود غلط = 404', r.status === 404, r.error);
r = await call('tokA', 'nw aaaaa bbbbb'); ok('كود صح (بحروف صغيرة ومسافات) يتفعّل', r.status === 200 && r.ent.plusUntil > Date.now(), JSON.stringify(r)); ok('توقيع حساب الخدمة صحيح', sigOk);
r = await call('tokB', 'NW-AAAAA-BBBBB'); ok('نفس الكود لشخص ثاني = مرفوض', r.status === 409, r.error);
r = await call('tokA', 'NW-CCCCC-DDDDD'); ok('كود عالم خاص', r.status === 200 && r.ent.items.includes('ninja-worlds/c_ahmad') && r.ent.plusUntil > 0);
r = await call('tokA', 'NW-CCCCC-DDDDD'); ok('نفس الشخص ما يعيد نفس الكود', r.status === 409, r.error);
const ent = fromFs({ mapValue: { fields: store.get('entitlements/uidA').fields } }); ok('الصلاحيات انكتبت بالسيرفر', ent.items.length === 1 && ent.redeemed.length === 2);
const [x, y] = await Promise.all([call('tokA', 'NW-EEEEE-FFFFF'), call('tokB', 'NW-EEEEE-FFFFF')]);
ok('سباق: شخصين بنفس اللحظة → واحد بس ينجح', [x, y].filter((q) => q.status === 200).length === 1, x.status + '/' + y.status);
delete process.env.FIREBASE_SERVICE_ACCOUNT; r = await call('tokA', 'NW-AAAAA-BBBBB'); ok('بدون إعداد السيرفر = 503 برسالة واضحة', r.status === 503, r.error);
console.log(fail ? `\n❌ ${fail} فشل` : '\n✅ كل فحوصات الأقفال نجحت'); process.exit(fail ? 1 : 0);
