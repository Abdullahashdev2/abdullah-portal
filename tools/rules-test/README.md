# 🧪 فحص قواعد Firestore على محاكي Firebase الحقيقي

يفحص `firestore.rules` (المتصدرين، طلبات «اطلب عالمك»، الصلاحيات، الحصة، التقدّم) بـ ٢٦ حالة.

```bash
mkdir -p /tmp/rt && cd /tmp/rt && npm init -y >/dev/null
npm install firebase-tools@13 @firebase/rules-unit-testing firebase   # firebase-tools@13 يكفيه Java 21
cp <repo>/firestore.rules . && cp <repo>/tools/rules-test/rules-test.mjs t.mjs
echo '{"firestore":{"rules":"firestore.rules"},"emulators":{"firestore":{"port":8181,"host":"127.0.0.1"},"ui":{"enabled":false}}}' > firebase.json
npx firebase emulators:exec --only firestore --project demo-rules "node t.mjs"
```

آخر تشغيل: ٢٥ ديسمبر ٢٠٢٦ — ✅ ٢٦/٢٦. بعد أي تعديل على القواعد: انسخها للوحة Firebase ← Firestore ← Rules ← Publish.
