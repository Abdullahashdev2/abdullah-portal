// 🎬 فحص «احكي قصتك» باللعب الحقيقي: قصة عبدالله نفسها تنكتب، والفيلم يمشي لآخره بالعوالم الصح
// + الإيقاف يوقف الوقت والصوت + ما يتغيّر تقدّمك ولا طقسك + «العب بهالعالم» يرجّع اللعب العادي
// الاستخدام: (python3 -m http.server 8080 &) ثم node tools/story-film-check.js
const { chromium } = require('playwright');
const USER = 'عندما ذهبت ذلك اليوم في المطر الغائم ونظرت الى السماء واذا هي به تمطر وذهبت بالشارع وركبت السياره وراح في مكان حديقه واذا بيني كاني احارب مجموعه من الاشخاص واذا بيني امر في جزيره وفي سفينه';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 915, height: 412 } }); const errs = []; let fail = 0;
  const ok = (n, c, i = '') => { console.log((c ? '✅ ' : '❌ ') + n + (i ? '  ' + i : '')); if (!c) fail++; };
  p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem('nw_q', '3'); localStorage.setItem('nw_wx', 'auto'); localStorage.removeItem('nw_story'); } catch (e) {} });
  await p.goto('http://localhost:8080/apps/ninja-worlds/?story');
  await p.waitForFunction(() => document.querySelector('#stText') && window.__G, null, { timeout: 60000 }); await p.waitForTimeout(2500);
  const save0 = await p.evaluate(() => localStorage.getItem('ninja_worlds_v1'));
  ok('شاشة البداية مخفية ومربع القصة ظاهر', await p.evaluate(() => getComputedStyle(document.querySelector('#title')).display === 'none' && document.querySelector('#stEdit').offsetHeight > 100));
  await p.fill('#stText', USER); await p.waitForTimeout(400);
  ok('المعاينة تطلع ٥ مشاهد', (await p.$eval('#stPrev', (e) => e.textContent)).split('←').length === 5, await p.$eval('#stPrev', (e) => e.textContent));
  /* 👀 البطل ما يرمش ولا يختفي وسط القصة (كان inv=1 يخليه يرمش: player.js يرمّش تحت ١٫١٥) — نعدّ كل فريم */
  await p.evaluate(() => { window.__hid = 0; window.__frames = 0; const tick = () => { const f = window.__story && __story.film, pl = __G.player; if (f && f.phase === 'beats' && pl && !pl.driving && pl.h && pl.h.root) { __frames++; if (!pl.h.root.visible) __hid++; } requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
  await p.click('#stPlay');
  const seen = [], wxs = new Set(); let drove = false, fought = false, looked = false, paused = null, end = false;
  for (let t = 0; t < 200 && !end; t++) {
    await p.waitForTimeout(700);
    const s = await p.evaluate(() => ({ w: __G.level.cfg.id, wx: __G.weather.wx, drv: !!__G.player.driving, st: __G.player.state, look: !!__G.player.lookUp, si: __story.film && __story.film.si, ph: __story.film && __story.film.phase, end: document.querySelector('#stEnd').classList.contains('on') }));
    if (s.ph === 'beats' && seen[seen.length - 1] !== s.w) seen.push(s.w);
    if (s.w === 'w9') wxs.add(s.wx); if (s.drv) drove = true; if (s.st === 'attack') fought = true; if (s.look) looked = true; end = s.end;
    if (!paused && s.si === 1 && s.ph === 'beats') { /* ⏸️ وسط المشهد الثاني */
      await p.click('#stPauseB'); await p.waitForTimeout(300);
      const a = await p.evaluate(() => ({ g: __G.clock.game, bt: __story.film.bt, au: __G.sfx.ctx && __G.sfx.ctx.state }));
      await p.waitForTimeout(2000);
      const c = await p.evaluate(() => ({ g: __G.clock.game, bt: __story.film.bt, au: __G.sfx.ctx && __G.sfx.ctx.state, hold: document.querySelector('#stHold').classList.contains('on') }));
      paused = { a, c }; await p.click('#stResume');
    }
  }
  ok('العوالم بالترتيب: الشارع ← الحديقة ← الميدان ← الجزيرة ← السفينة', seen.join(',') === 'w9,w15,w12,w2,w7', seen.join(','));
  ok('الشارع: غائم وبعدين مطر', wxs.has('cloudy') && wxs.has('rain'), [...wxs].join(','));
  ok('يطالع السما', looked); ok('ركب السيارة وساقها', drove); ok('قاتل بالميدان', fought);
  ok('⏸️ الإيقاف يوقف وقت اللعبة والقصة', paused && paused.c.hold && Math.abs(paused.c.g - paused.a.g) < 0.05 && Math.abs(paused.c.bt - paused.a.bt) < 0.05, JSON.stringify(paused));
  ok('⏸️ الإيقاف يوقف الصوت', paused && (!paused.c.au || paused.c.au === 'suspended'));
  ok('✨ النهاية تطلع', end);
  const hid = await p.evaluate(() => ({ hid: __hid, frames: __frames }));
  ok('👀 البطل ظاهر طول القصة (ما يرمش)', hid.frames > 50 && hid.hid === 0, JSON.stringify(hid));
  ok('القصة ما غيّرت تقدّمك المحفوظ', (await p.evaluate(() => localStorage.getItem('ninja_worlds_v1'))) === save0);
  ok('القصة ما غيّرت طقسك المحفوظ', (await p.evaluate(() => localStorage.getItem('nw_wx'))) === 'auto');
  await p.click('#stFree'); await p.waitForTimeout(1200);
  ok('🎮 «العب بهالعالم» يرجّع اللعب العادي', await p.evaluate(() => !document.body.classList.contains('st-film') && document.querySelector('#hudWrap').classList.contains('on') && !window.__storyOn && __G.weather.wx === 'auto'));
  ok('بدون أخطاء بالصفحة', !errs.length, errs.slice(0, 3).join(' | '));
  await b.close();
  console.log(fail ? `\n❌ ${fail} فشل` : '\n✅ «احكي قصتك» شغّال من أول جملة لآخر مشهد'); process.exit(fail ? 1 : 0);
})();
