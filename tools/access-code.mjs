#!/usr/bin/env node
/* 🔑 إنشاء أكواد التفعيل («عالمي+» أو عالم خاص بعميل)
   أمثلة:
     node tools/access-code.mjs --grant plus:30 --label "شهر عالمي+"
     node tools/access-code.mjs --grant item:ninja-worlds/c_ahmad --label "عالم أحمد" --uses 1
     node tools/access-code.mjs --grant plus:365 --n 5 --expires 2027-06-30
   - بدون FIREBASE_SERVICE_ACCOUNT: «تجربة» — يطبع الأكواد والوثيقة اللي تنحط بـ codes/{بصمة} (ما يكتب شي)
   - مع FIREBASE_SERVICE_ACCOUNT: يكتبها في Firestore مباشرة
   - الكود نفسه ما ينحفظ بأي مكان: انسخه وعطه للعميل (لو ضاع، اعمل واحد جديد)
*/
import { serviceAccount, firestore, sha256, normCode, newCode } from '../netlify/lib/gcp.mjs';

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const grants = args.flatMap((a, i) => (a === '--grant' ? [args[i + 1]] : []));
if (!grants.length || grants.some((g) => !/^(plus:\d{1,4}|item:[a-z0-9][a-z0-9_\-/]{1,80})$/.test(g))) {
  console.error('لازم --grant plus:<أيام> أو --grant item:<معرّف> (مثل item:ninja-worlds/c_ahmad)'); process.exit(1);
}
const n = Math.min(100, Number(opt('n', 1))), uses = Math.max(1, Number(opt('uses', 1))), exp = opt('expires', null), uid = opt('uid', null);
const doc = { grants, label: opt('label', ''), maxUses: uses, uses: 0, active: true, createdAt: Date.now(), ...(exp ? { expires: Date.parse(exp + 'T23:59:59+03:00') } : {}), ...(uid ? { uid } : {}) };
const sa = serviceAccount(), db = sa && firestore(sa);
console.log(sa ? `✍️  يكتب في مشروع ${sa.project_id}` : '🧪 تجربة (ما فيه FIREBASE_SERVICE_ACCOUNT) — ما ينكتب شي');
for (let i = 0; i < n; i++) {
  const code = newCode(opt('prefix', 'NW')), hash = sha256(normCode(code));
  if (db) { const ok = await db.set('codes/' + hash, doc, { ifMissing: true }); console.log(ok ? '✅' : '⚠️ موجود', code); }
  else console.log(code, '→ codes/' + hash, JSON.stringify(doc));
}
