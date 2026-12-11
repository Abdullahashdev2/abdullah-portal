// 📄 فحص ملفات العوالم (المرحلة ٥٥): node tools/world-check.mjs [ملف…]
// بدون ملفات = يفحص كل apps/ninja-worlds/data/*.json
import fs from 'node:fs'; import path from 'node:path';
import { checkWorld } from '../apps/ninja-worlds/worldcheck.js';
const dir = 'apps/ninja-worlds/data';
const files = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => path.join(dir, f));
let bad = 0;
for (const f of files) {
  let D; try { D = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { console.log('❌', f, '— JSON غلط:', e.message); bad++; continue; }
  if (!/^[a-z0-9-]{1,40}\.json$/.test(path.basename(f))) { console.log('❌', f, '— اسم الملف لازم حروف إنجليزية صغيرة وأرقام و - بس'); bad++; continue; }
  const E = checkWorld(D);
  if (E.length) { bad++; console.log('❌', f); E.forEach((e) => console.log('   •', e)); }
  else console.log('✅', f, '—', D.name, '·', D.pieces.length, 'قطعة ·', (D.missions || []).length, 'مهام');
}
process.exit(bad ? 1 : 0);
