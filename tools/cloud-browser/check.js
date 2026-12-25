/* 🌐 فحص «المتصفح السحابي» كامل بدون الخدمة الحقيقية
   node tools/cloud-browser/check.js   (والسيرفر شغال: python3 -m http.server 8080 من جذر المستودع)
   ١) السيرفر: صاحب الحساب بس، المفتاح ما يطلع، الروابط الغريبة مرفوضة
   ٢) المتصفح: مكتبة وهمية ترسل فريمات، ونتأكد إن اللمس والكيبورد والريموت يوصلون صح */
const { execFileSync } = require('child_process');
const path = require('path');
const { chromium } = require('playwright');
const PORT = process.env.PORT || 8080;
let bad = 0;
const srv = execFileSync(process.execPath, [path.join(__dirname, 'server-test.mjs')], { encoding: 'utf8' });
process.stdout.write('— السيرفر —\n' + srv); bad += (srv.match(/❌/g) || []).length;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(`http://localhost:${PORT}/tools/cloud-browser/client-test.html`);
  await p.waitForFunction(() => window.__T, null, { timeout: 30000 }).catch((e) => { console.log('❌ الصفحة ما خلصت:', errs.join(' | ') || e.message); process.exit(1); });
  const T = await p.evaluate(() => window.__T);
  console.log('— المتصفح —'); for (const [c, m] of T) { console.log((c ? '✅ ' : '❌ ') + m); if (!c) bad++; }
  if (errs.length) { console.log('❌ أخطاء بالصفحة:', errs); bad++; }
  await b.close();
  console.log(bad ? `❌ ${bad} مشكلة` : '✅ المتصفح السحابي سليم');
  process.exit(bad ? 1 : 0);
})();
