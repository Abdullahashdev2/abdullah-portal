#!/usr/bin/env node
/* 🔗 70.2 رابط خاص لعالم عميل: يحوّل ملف العالم (JSON) لرابط فيه العالم كامل مضغوط.
   ما يحتاج Firebase ولا يرفع شي: العالم يعيش داخل الرابط بس، ومن عنده الرابط يلعبه.
   الاستخدام:  node tools/world-link.mjs private-worlds/req-abc.json [--base https://موقعك]
   ⚠️ عوالم العملاء مكانها private-worlds/ (مستثنى من git) — لا تحطها بالريبو أبداً. */
import fs from 'node:fs';
import zlib from 'node:zlib';
import { checkWorld } from '../apps/ninja-worlds/worldcheck.js';
const args = process.argv.slice(2), file = args.find((a) => !a.startsWith('--')), bi = args.indexOf('--base');
if (!file) { console.error('الاستخدام: node tools/world-link.mjs <ملف.json> [--base https://…]'); process.exit(1); }
const D = JSON.parse(fs.readFileSync(file, 'utf8')), errs = checkWorld(D);
if (errs.length) { console.error('❌ ملف العالم فيه أخطاء:\n- ' + errs.join('\n- ')); process.exit(1); }
const d = zlib.deflateRawSync(Buffer.from(JSON.stringify(D)), { level: 9 }).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const base = (bi >= 0 ? args[bi + 1] : '').replace(/\/$/, '');
const url = (base ? base + '/' : '') + 'apps/ninja-worlds/?w=link#d=' + d;
console.log('✅ «' + String(D.name).replace(/\{name\}/g, D.for || 'البطل') + '» · ' + d.length + ' حرف\n' + url);
