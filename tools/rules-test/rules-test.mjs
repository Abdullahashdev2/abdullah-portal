import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, setDoc, getDoc, addDoc, collection, serverTimestamp, deleteDoc } from 'firebase/firestore';
import { readFileSync } from 'node:fs';
let fail = 0; const t = async (name, p, want) => { try { await (want ? assertSucceeds(p) : assertFails(p)); console.log('✅ ' + name); } catch (e) { fail++; console.log('❌ ' + name + '  ' + String(e.message || e).slice(0, 160)); } };
const env = await initializeTestEnvironment({ projectId: 'demo-rules', firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8181 } });
const a = env.authenticatedContext('ua').firestore(), b = env.authenticatedContext('ub').firestore(), anon = env.unauthenticatedContext().firestore();
const S = (db, uid, d) => setDoc(doc(db, 'leaderboards', 'g1', 'scores', uid), d);
const good = (x = {}) => ({ name: 'علي', photo: '', score: 120, updatedAt: serverTimestamp(), ...x });
// leaderboard
await t('نتيجة سليمة تنكتب', S(a, 'ua', good()), true);
await t('كتابة ثانية بعد أقل من ٣ ثواني ترفض', S(a, 'ua', good({ score: 130 })), false);
await new Promise((r) => setTimeout(r, 3200));
await t('بعد ٣ ثواني تمشي', S(a, 'ua', good({ score: 140 })), true);
await t('نتيجة لحساب ثاني ترفض', S(a, 'ub', good()), false);
await t('رقم سالب يرفض', S(b, 'ub', good({ score: -5 })), false);
await t('رقم ضخم يرفض', S(b, 'ub', good({ score: 1e12 })), false);
await t('وقت من الجهاز (رقم) يرفض', S(b, 'ub', good({ updatedAt: Date.now() })), false);
await t('صورة من موقع غريب ترفض', S(b, 'ub', good({ photo: 'https://evil.example/t.gif' })), false);
await t('صورة من Google تمشي', S(b, 'ub', good({ photo: 'https://lh3.googleusercontent.com/a/ACg8ocK=s96-c' })), true);
await t('اسم فاضي يرفض', S(env.authenticatedContext('uc').firestore(), 'uc', good({ name: '' })), false);
await t('حقل زيادة يرفض', S(env.authenticatedContext('uc').firestore(), 'uc', good({ admin: true })), false);
await t('الكل يقرأ المتصدرين (مسجّل)', getDoc(doc(b, 'leaderboards', 'g1', 'scores', 'ua')), true);
await t('بدون دخول ما يقرأ', getDoc(doc(anon, 'leaderboards', 'g1', 'scores', 'ua')), false);
// old doc with numeric updatedAt can still be updated (migration)
await env.withSecurityRulesDisabled(async (c) => { await setDoc(doc(c.firestore(), 'leaderboards', 'g1', 'scores', 'ud'), { name: 'x', photo: '', score: 1, updatedAt: 1700000000000 }); });
await t('نتيجة قديمة (وقت رقم) تتحدّث عادي', S(env.authenticatedContext('ud').firestore(), 'ud', good({ score: 9 })), true);
await t('صاحبها يحذفها', deleteDoc(doc(a, 'leaderboards', 'g1', 'scores', 'ua')), true);
// requests
const R = (db, uid, x = {}) => addDoc(collection(db, 'requests'), { v: 1, uid, email: 'a@x', name: 'أب', forName: 'سارة', age: '7-9', worldName: 'عالم', look: 'sunset', goals: ['gems'], level: 'easy', story: 'قصة', endMsg: 'مبروك', plan: 'world', phone: '', guardian: true, original: true, status: 'new', createdAt: serverTimestamp(), draft: '{}', ...x });
await t('طلب سليم ينرسل (نفس شكل request.js)', R(a, 'ua'), true);
await t('طلب بعمر طويل يرفض', R(a, 'ua', { age: 'x'.repeat(40) }), false);
await t('طلب بـlook كائن يرفض', R(a, 'ua', { look: { a: 1 } }), false);
await t('طلب بـv نص يرفض', R(a, 'ua', { v: 'x' }), false);
await t('طلب باسم حساب ثاني يرفض', R(a, 'ub'), false);
await t('طلب بدون حقول اختيارية (age/plan) يمشي', (async () => { const d = { v: 1, uid: 'ua', email: 'a@x', name: 'أب', forName: 'سارة', worldName: 'عالم', goals: [], story: '', endMsg: '', phone: '', guardian: true, original: true, status: 'new', createdAt: serverTimestamp(), draft: '{}' }; return addDoc(collection(a, 'requests'), d); })(), true);
// unchanged areas
await t('الصلاحيات ما تنكتب من المتصفح', setDoc(doc(a, 'entitlements', 'ua'), { plusUntil: 9e15 }), false);
await t('الحصة (quota) مقفولة عن المتصفح', getDoc(doc(a, 'quota', 'ua')), false);
await t('الحصة ما تنكتب من المتصفح', setDoc(doc(a, 'quota', 'ua'), { day: 'x' }), false);
await t('التقدّم يكتبه صاحبه', setDoc(doc(a, 'users', 'ua', 'progress', 'ninja-worlds'), { shards: 3 }), true);
await env.cleanup();
console.log(fail ? `\n❌ ${fail}` : '\n✅ كل فحوصات القواعد نجحت'); process.exit(fail ? 1 : 0);
