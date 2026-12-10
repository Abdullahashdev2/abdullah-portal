// 🚦 فحص قبل الرفع: Cloudflare Workers يرفض النشر كله لو أي ملف أكبر من ٢٥ ميغا (أو الملفات أكثر من ٢٠٠٠٠)
// انكسر النشر من ٧ لـ١٠ ديسمبر بسبب ملف الخطة PDF (٣٢ ميغا) والتحديثات ما وصلت للموقع. شغّله قبل كل push:
//   node tools/deploy-size-check.mjs
import fs from 'fs';
import path from 'path';
const LIMIT = 25 * 1024 * 1024, WARN = 20 * 1024 * 1024, MAX_FILES = 20000;
const ign = fs.readFileSync('.assetsignore', 'utf8').split('\n').map((s) => s.trim().replace(/\/$/, '')).filter(Boolean);
const skip = (rel) => ign.some((g) => (g.startsWith('*.') ? rel.endsWith(g.slice(1)) : rel === g || rel.startsWith(g + '/')));
let n = 0; const big = [], warn = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name), rel = path.relative('.', p);
    if (skip(rel)) continue;
    if (e.isDirectory()) { walk(p); continue; }
    n++; const s = fs.statSync(p).size;
    if (s > LIMIT) big.push([rel, s]); else if (s > WARN) warn.push([rel, s]);
  }
})('.');
const mb = (s) => (s / 1048576).toFixed(1) + ' MB';
warn.forEach(([f, s]) => console.log('⚠️ قريب من الحد: ' + f + ' ' + mb(s)));
big.forEach(([f, s]) => console.log('❌ أكبر من ٢٥ ميغا — النشر بيفشل: ' + f + ' ' + mb(s)));
if (n > MAX_FILES) console.log('❌ الملفات ' + n + ' (الحد ' + MAX_FILES + ')');
const ok = !big.length && n <= MAX_FILES;
console.log(ok ? `✅ النشر مقبول: ${n} ملف، وكلها تحت ٢٥ ميغا` : '❌ صلّحه قبل الرفع');
process.exit(ok ? 0 : 1);
