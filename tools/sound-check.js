/* 🔊 فحص الأصوات الاحترافية (Oculus Audio Pack — CC BY 4.0)
   - البوابة: ملفات المقدمة تنفك قبل الضربة (٠٫٩ث)
   - اللعبة: المطر الحقيقي بالشارع، المحرك الحقيقي بالسيارة، تحت الماء بالبحر، وبدون 404 ولا أخطاء
   التشغيل: python3 -m http.server 8080 (من جذر المشروع) ثم node tools/sound-check.js */
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'); let fail = 0;
const ok = (n, c, x = '') => { console.log((c ? '✅ ' : '❌ ') + n + (x ? '  ' + x : '')); if (!c) fail++; };
(async () => {
  /* ملفات موجودة + حقوقها */
  const fx = fs.readFileSync(path.join(ROOT, 'apps/ninja-worlds/fx.js'), 'utf8');
  const need = [...fx.matchAll(/"pro\/([a-z_0-9]+)"/g)].map((m) => m[1]).concat([...fx.matchAll(/\['(amb_[a-z]+)'/g)].map((m) => m[1]), 'car_lo', 'car_hi');
  const miss = need.filter((n) => !fs.existsSync(path.join(ROOT, 'apps/ninja-worlds/sfx/pro', n + '.ogg')));
  ok('كل ملفات pro موجودة (' + need.length + ')', !miss.length, miss.join(' '));
  ok('الحقوق مكتوبة (CREDITS + الشروط)', /CC BY 4\.0/.test(fs.readFileSync(path.join(ROOT, 'apps/ninja-worlds/sfx/pro/CREDITS.txt'), 'utf8')) && /CC BY 4\.0/.test(fs.readFileSync(path.join(ROOT, 'assets/sfx/CREDITS.txt'), 'utf8')) && /Oculus Audio Pack 01/.test(fs.readFileSync(path.join(ROOT, 'terms.html'), 'utf8')));

  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  /* البوابة */
  { const p = await b.newPage({ viewport: { width: 412, height: 915 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto('http://localhost:8080/', { waitUntil: 'domcontentloaded' });
    await p.waitForSelector('#bootPress:not([hidden])', { timeout: 20000 }); await p.click('#bootPress'); await p.waitForTimeout(600);
    const n = await p.evaluate(() => PortalSfx.ready().length);
    ok('🎬 البوابة: أصوات المقدمة جاهزة قبل الضربة', n >= 8, n + '/8'); ok('البوابة بدون أخطاء', !errs.length, errs.slice(0, 2).join(' | ')); await p.close(); }
  /* اللعبة */
  const p = await b.newPage({ viewport: { width: 915, height: 412 } }); const errs = [], bad = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('response', (r) => { if (r.url().includes('/sfx/') && !r.ok()) bad.push(r.status() + ' ' + r.url()); });
  await p.addInitScript(() => { try { localStorage.setItem('nw_q', '3'); localStorage.removeItem('nw_story'); } catch (e) {} });
  await p.goto('http://localhost:8080/apps/ninja-worlds/?story', { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => document.querySelector('#stText'), null, { timeout: 60000 }); await p.waitForTimeout(3000);
  await p.fill('#stText', 'رحت إلى الشارع وكانت تمطر وركبت السيارة وبعدها رحت إلى البحر وغصت تحت الماء'); await p.click('#stPlay');
  const got = {};
  for (let i = 0; i < 60 && !(got.rain && got.engine && got.dive); i++) {
    await p.waitForTimeout(800);
    const s = await p.evaluate(() => { const x = __G.sfx, e = __G.cars && __G.cars.eng; return { kind: x.ambKind, beds: (x.ambNodes || []).filter((n) => n.buffer && n.buffer.duration > 10).length, eng: e ? e.src.length : 0 }; });
    if (s.kind === 'rain' && s.beds) got.rain = 1; if (s.eng === 2) got.engine = 1; if (s.kind === 'dive' && s.beds) got.dive = 1;
  }
  ok('🌧️ مطر حقيقي بالشارع', got.rain); ok('🚗 محرك سيارة حقيقي', got.engine); ok('🤿 صوت تحت الماء حقيقي', got.dive);
  ok('بدون 404 بالأصوات', !bad.length, bad.slice(0, 3).join(' ')); ok('اللعبة بدون أخطاء', !errs.length, errs.slice(0, 2).join(' | '));
  await b.close();
  console.log(fail ? '\n❌ ' + fail + ' فحص فشل' : '\n✅ الأصوات الاحترافية شغّالة'); process.exit(fail ? 1 : 0);
})();
