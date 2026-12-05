// 🔎 فحص «الكود المبلوع بتعليق»: لما ينحط تعليق // بنص السطر، كل اللي بعده يصير تعليق وما ينفّذ.
// هذا اللي سبّب خلل السرعة (last = now صارت داخل تعليق → كل فريم = ٠٫١ث → اللعبة أسرع ٢–٦ مرات).
// الاستخدام: node tools/ninja-swallow-check.js [مجلد]   (الافتراضي apps/ninja-worlds) — يرجع 1 لو لقى شي
const fs = require('fs'), path = require('path');
const dir = process.argv[2] || path.join(__dirname, '..', 'apps', 'ninja-worlds');
// بعد علامة التعليق: «; اسم = …» أو «; اسم(…)» أو كلمات جافاسكربت تبدأ جملة جديدة
const CODE = /;\s*(?:[A-Za-z_$][\w$.\[\]'"]*\s*(?:[-+*/|&]?=(?!=)|\+\+|--|\()|(?:const|let|var)\s+[A-Za-z_$]|(?:if|for|while)\s*\(|return\s+[A-Za-z_$(!\d])/;
const TAIL = /(?:^|\s)(?:[A-Za-z_$][\w$.]*\s*(?:[-+*/]?=(?!=)|\()[^؀-ۿ«»]*;\s*}?\s*)$/; // التعليق ينتهي بجملة كود كاملة
function commentStart(line) { // أول // برّا النصوص وبرّا الروابط (http://) والتعابير النمطية
  let q = null;
  for (let i = 0; i < line.length - 1; i++) {
    const c = line[i];
    if (q) { if (c === '\\') { i++; continue; } if (c === q) q = null; continue; }
    if (c === '"' || c === "'" || c === '`') { q = c; continue; }
    if (c === '/' && line[i + 1] === '*') { const e = line.indexOf('*/', i + 2); if (e < 0) return -1; i = e + 1; continue; }
    if (c === '/' && line[i + 1] === '/') return line[i - 1] === ':' ? -1 : i;
    if (c === '/' && /[=(,:!&|?{};]\s*$/.test(line.slice(0, i))) { const m = line.slice(i).match(/^\/(?:\\.|[^/\\\n])+\/[gimsuy]*/); if (m) { i += m[0].length - 1; continue; } } // regex
  }
  return -1;
}
let bad = 0, files = 0;
for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.js'))) {
  files++;
  fs.readFileSync(path.join(dir, f), 'utf8').split('\n').forEach((line, n) => {
    const i = commentStart(line); if (i < 0) return;
    const rest = line.slice(i + 2);
    // نتجاهل الأمثلة المقصودة داخل «» أو `` في الشرح
    const plain = rest.replace(/«[^»]*»/g, '').replace(/`[^`]*`/g, '');
    if (CODE.test(plain) || TAIL.test(plain)) { bad++; console.log(`❌ ${f}:${n + 1}  …//${rest.slice(0, 110)}`); }
  });
}
console.log(bad ? `\n${bad} سطر فيه كود داخل تعليق — حط التعليق بسطر لحاله أو استخدم /* … */` : `✅ ما فيه كود مبلوع بتعليق (${files} ملف)`);
process.exit(bad ? 1 : 0);
