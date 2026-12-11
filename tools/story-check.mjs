#!/usr/bin/env node
/* 🧪 «احكي قصتك»: فحص القاموس بدون متصفح — قصة عبدالله نفسها (بدون ترقيم) + الأمثلة + حالات صعبة
   تشغيل: node tools/story-check.mjs */
import { parseStory, preview, EXAMPLES, lookup } from '../apps/ninja-worlds/story-parse.js';
let fail = 0; const ok = (n, c, i = '') => { console.log((c ? '✅ ' : '❌ ') + n + (i ? '  ' + i : '')); if (!c) fail++; };
const places = (t) => parseStory(t).scenes.map((s) => s.place).join(',');
const user = 'عندما ذهبت ذلك اليوم في المطر الغائم ونظرت الى السماء واذا هي به تمطر وذهبت بالشارع وركبت السياره وراح في مكان حديقه واذا بيني كاني احارب مجموعه من الاشخاص واذا بيني امر في جزيره وفي سفينه';
const r = parseStory(user), s0 = r.scenes[0];
ok('قصة عبدالله (بدون ترقيم) = ٥ مشاهد بالترتيب', places(user) === 'street,garden,battle,island,ship', preview(r));
ok('تبدأ «غائم» والمطر ينزل عند «تمطر»', s0.wx === 'cloudy' && s0.beats.some((b) => b.type === 'wx' && b.wx === 'rain' && !b.quiet && /تمطر/.test(b.text)));
ok('«نظرت إلى السماء» = يطالع فوق', s0.beats.some((b) => b.type === 'sky'));
ok('«ركبت السيارة» = سواقة بنفس الشارع', s0.beats.some((b) => b.type === 'drive'));
ok('«أحارب» = قتال بالميدان', r.scenes[2].beats.some((b) => b.type === 'fight'));
ok('كل مشهد له نص من كلام الطفل', r.scenes.every((s) => s.beats.some((b) => b.text)));
const e0 = parseStory(EXAMPLES[0].text);
ok('مثال «يوم المطر» بالترقيم', places(EXAMPLES[0].text) === 'street,garden,battle,ship,island', preview(e0));
ok('«ركبت سفينة» = مكان (مو سيارة)', !e0.scenes[3].beats.some((b) => b.type === 'drive'));
ok('«وفرحت» = رقصة بالجزيرة', e0.scenes[4].beats.some((b) => b.type === 'dance'));
ok('مثال البحر', places(EXAMPLES[1].text) === 'sea,ship,island');
ok('مثال الثلج: ليل + ثلج', (() => { const x = parseStory(EXAMPLES[2].text).scenes[0]; return x.place === 'snow' && x.tod === 'night' && x.wx === 'snow'; })());
ok('الفاصلة العربية ما تلتصق بالكلمة', lookup('غائم') && parseStory('الجو غائم، ورحت للحديقة').scenes[0].wx === 'cloudy');
ok('تشكيل وهمزات: «السَّمَاء» و«إلى»', !!lookup('السَّمَاء'));
ok('بادئات: «وبالشارع» «للبحر» «بالسيارة»', lookup('وبالشارع').key === 'street' && lookup('للبحر').key === 'sea' && lookup('بالسيارة').key === 'drive');
ok('قصة بدون كلمات معروفة = بدون مشاهد', parseStory('كان فيه ولد اسمه علي').scenes.length === 0);
ok('حركة بدون مكان ← الحديقة', places('فرحت ورقصت') === 'garden');
ok('حد أقصى ٨ مشاهد', parseStory(Array(20).fill('رحت للبحر ثم رحت للجبل').join(' ')).scenes.length <= 8);
ok('نص طويل جداً ما يعلّق', parseStory('مطر '.repeat(2000)).scenes.length <= 8);
ok('كلمات غير مناسبة ما تنعرض', !JSON.stringify(parseStory('رحت للحديقة وشفت دم').scenes).includes('دم'));
console.log(fail ? `\n❌ ${fail} فشل` : '\n✅ قاموس «احكي قصتك» سليم'); process.exit(fail ? 1 : 0);
