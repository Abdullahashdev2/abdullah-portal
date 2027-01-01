/* 🎮 فحص اليد لكل صفحة ولعبة (لازم قبل أي نشر، ولازم كل لعبة جديدة تنضاف هنا بـ PAGES).
   التشغيل: python3 -m http.server 8080 من جذر المشروع، وبعدها: node tools/pad-check.js [اسم الصفحة…]
   اليد الوهمية (tools/pad/fake.js) تتصرف مثل كروم الأندرويد مع يد ما يعرفها.
   لكل صفحة:
   ١) فيها pad.js  ٢) أول ضغطة تصحّي التركيز وما تختار  ٣) التركيز باين ويتنقل بين الأزرار  ٤) ⧉ يطلّع خريطة الأزرار، وB يسكّرها
   ٥) ⧉ مطوّل يرجّع لمدار (إلا مدار نفسه)  ٦) ما فيه خطأ ولا تمرير بالعرض
   وللألعاب: play(p, T) تبدأ اللعب باليد بس وتتأكد إن العصا تحرّك والأزرار تشتغل. */
const { execFileSync } = require('child_process'), path = require('path');
const { chromium } = require('playwright'); const { fakePad, tap, hold, stick, frames } = require('./pad/fake.js');
const ROOT = path.join(__dirname, '..'), BASE = process.env.BASE || 'http://127.0.0.1:8080';
const on = (p, q) => p.evaluate((q) => { const e = document.querySelector(q); return !!e && e.classList.contains('on'); }, q), go = async (p, q) => { await p.evaluate((q) => window.Pad.focus(document.querySelector(q)), q); await tap(p, 'A'); };
const till = (p, f, ms = 15000) => p.waitForFunction(f, null, { timeout: ms, polling: 60 }).then(() => true).catch(() => false);

/* الأماكن (apps/shared/place.js): B يخفي القائمة وتمشي بالعصا */
async function placePlay(p, T) {
  /* ننتظر الحركة نفسها مو وقت ثابت: المحاكي يرسم الأماكن الواقعية ببطء */
  const at = () => p.evaluate(() => { const P = window.__place; return [P.pos.x, P.pos.z, P.yaw]; }), bar = () => p.evaluate(() => window.__place.bar);
  const moved = (a, turn) => p.waitForFunction(([a, t]) => { const P = window.__place; return t ? Math.abs(P.yaw - a[2]) > 0.05 : Math.hypot(P.pos.x - a[0], P.pos.z - a[1]) > 0.1; }, [a, turn], { timeout: 15000, polling: 80 }).then(() => true).catch(() => false);
  const is = (v) => p.waitForFunction((v) => window.__place.bar === v, v, { timeout: 9000, polling: 80 }).then(() => true).catch(() => false);
  if (await bar()) { await tap(p, 'B'); } T('B hides the bar', await is(false)); const a = await at(); await stick(p, 'L', 0, -1); T('left stick walks', await moved(a, false), a); await stick(p, 'L', 0, 0);
  const b = await at(); await stick(p, 'R', 1, 0); T('right stick looks', await moved(b, true), b); await stick(p, 'R', 0, 0); await frames(p, 3); await hold(p, 'MENU'); const up = await is(true); await hold(p, 'MENU', 0); T('☰ shows the bar', up);
}
/* المشوار: جالس بالسيارة. العصا الشمال تسرّع وتهدّي، واليمين تلتفت */
async function drivePlay(p, T) {
  const is = (f, v) => p.waitForFunction(f, v, { timeout: 15000, polling: 80 }).then(() => true).catch(() => false);
  await tap(p, 'B'); T('B hides the bar', await is(() => window.__place.bar === false)); const v0 = await p.evaluate(() => window.__place.v.v); await stick(p, 'L', 0, -1); T('left stick goes faster', await is((v) => window.__place.v.v > v + 0.4, v0), v0); await stick(p, 'L', 0, 0);
  const y = await p.evaluate(() => window.__place.yaw); await stick(p, 'R', 1, 0); T('right stick looks', await is((a) => Math.abs(window.__place.yaw - a) > 0.05, y), y); await stick(p, 'R', 0, 0); await frames(p, 3); await hold(p, 'MENU'); const up = await is(() => window.__place.bar === true); await hold(p, 'MENU', 0); T('☰ shows the bar', up);
}
/* سماء مدار: العصا الشمال توجّه الجناح، وA تبدأ الجولة وتوقفها */
async function skyPlay(p, T) {
  const is = (f, v) => p.waitForFunction(f, v, { timeout: 15000, polling: 80 }).then(() => true).catch(() => false);
  await tap(p, 'B'); T('B hides the bar', await is(() => window.__place.bar === false)); const h = await p.evaluate(() => window.__F.h); await stick(p, 'L', 1, 0); T('left stick turns the wing', await is((a) => Math.abs(window.__F.h - a) > 0.05, h), h); await stick(p, 'L', 0, 0); await frames(p, 3);
  await tap(p, 'A'); T('A starts the tour', await is(() => window.__F.tour || window.__F.near)); await hold(p, 'RT'); T('RT flies faster', await is(() => window.__F.boost > 0.2)); await hold(p, 'RT', 0); await frames(p, 3); await hold(p, 'MENU'); const up = await is(() => window.__place.bar === true); await hold(p, 'MENU', 0); T('☰ shows the bar', up);
}
/* 🌿 تأمّل بعالم العوالم: من شاشة البداية لين ترجع للعب، باليد بس. وولا شي يتغيّر بالحفظ */
async function calmPlay(p, T) {
  const is = (f, v, ms = 15000) => p.waitForFunction(f, v, { timeout: ms, polling: 60 }).then(() => true).catch(() => false), ld = () => !document.querySelector('#loader').classList.contains('on');
  await go(p, '#calmBtn'); T('«تأمّل» opens the places', await is(() => document.querySelector('#calmSheet').classList.contains('on'))); const s0 = await p.evaluate(() => JSON.stringify(window.__G.SAVE()));
  await go(p, '#calmSheet .cGrid button:not(.lock)'); T('A enters a place', (await is(() => window.__G.calm.on && !window.__G.calm.pre, null, 40000)) && (await is(ld, null, 40000))); await p.waitForTimeout(400);
  const at = () => p.evaluate(() => [window.__G.player.pos.x, window.__G.player.pos.z]), a = await at(); await stick(p, 'L', 0, -1); const mv = await is((a) => Math.hypot(window.__G.player.pos.x - a[0], window.__G.player.pos.z - a[1]) > 0.6, a); await stick(p, 'L', 0, 0); T('left stick walks', mv); await frames(p, 3);
  await tap(p, 'DOWN'); await p.waitForTimeout(1300); const rest = (k) => is((k) => { const r = window.__G.player.rest; return k ? r && r.kind === k : !r; }, k); if (await p.evaluate(() => !!window.__G.player.rest)) await tap(p, 'Y');
  T('the pad table is on the screen', await is(() => { const e = document.querySelector('#padHints'); return !!e && /مكان ثاني/.test(e.textContent); })); await tap(p, 'X'); T('X lies down', await rest('lie')); await p.waitForTimeout(1000); await tap(p, 'X'); T('X again sits', await rest('sit')); await tap(p, 'Y'); T('Y stands up', await rest('')); await tap(p, 'Y'); T('Y sits down', await rest('sit'));
  const st = (k) => p.evaluate((k) => window.__G.calm.label(k), k); for (const [b, k, n] of [['LB', 'tod', 'LB changes the time of day'], ['RB', 'wx', 'RB changes the weather'], ['LEFT', 'sleep', '◀ sets the sleep timer']]) { const v = await st(k); await tap(p, b); await frames(p, 3); T(n, (await st(k)) !== v, v); await p.waitForTimeout(900); } await p.evaluate(() => window.__G.calm.cycleSleep(0));
  await tap(p, 'RIGHT'); T('▶ opens the camera', await is(() => document.body.classList.contains('photoMode'))); await p.waitForTimeout(400); await tap(p, 'B'); T('B closes it', await is(() => !document.body.classList.contains('photoMode'))); await p.waitForTimeout(300);
  await tap(p, 'UP'); T('▲ flies', await is(() => window.__G.player.state === 'fly')); await p.waitForTimeout(500); await tap(p, 'UP'); await is(() => window.__G.player.state !== 'fly'); T('nothing was saved or won', s0 === await p.evaluate(() => JSON.stringify(window.__G.SAVE())));
  await tap(p, 'MENU'); T('☰ pauses', await is(() => document.querySelector('#pause').classList.contains('on'))); await p.waitForTimeout(300); await go(p, '#pCalm'); T('back to play from the pause menu', (await is(() => !window.__G.calm.on, null, 40000)) && (await is(ld, null, 40000))); await p.waitForTimeout(500);
}
/* lite = صفحة فحص تغطّي نفسها باختبارات ثقيلة: نتأكد من المحرّك والأخطاء بس.
   min = أقل عدد أزرار لازم اليد توصلها بالأسهم. cls = صنف التركيز لو الصفحة لها شكلها الخاص */
const PAGES = [
  { n: 'portal', u: '/', min: 6, portal: true, ready: async (p) => { await till(p, () => { const e = document.querySelector('#bootPress'); return (e && !e.hidden) || document.body.classList.contains('entered'); }, 20000); await p.waitForTimeout(400); await tap(p, 'A'); await tap(p, 'A'); await till(p, () => document.body.classList.contains('entered'), 9000); await p.waitForTimeout(1300); } },
  { n: 'mypad', u: '/mypad.html', min: 3, play: async (p, T) => { const t = () => p.evaluate(() => document.querySelector('[data-tab].on, [data-tab][aria-selected=true]').dataset.tab), a = await t(); await tap(p, 'RB'); await frames(p, 4); T('RB changes the tab', (await t()) !== a, a); } },
  { n: 'tv', u: '/tv/', w: 960, h: 540, min: 0, custom: true, portal: true },
  { n: 'rawqan', u: '/rawqan/', w: 412, h: 780, min: 6 },
  { n: 'villa', u: '/rawqan/villa.html', w: 740, h: 340, min: 4, gl: true, ready: (p) => till(p, () => window.__place && window.__place.on, 30000), play: placePlay },
  { n: 'shore', u: '/rawqan/villa.html?at=shore', w: 740, h: 340, min: 4, gl: true, ready: (p) => till(p, () => window.__place && window.__place.on, 30000), play: placePlay },
  { n: 'ship', u: '/rawqan/villa.html?at=ship', w: 740, h: 340, min: 4, gl: true, ready: (p) => till(p, () => window.__place && window.__place.on, 30000), play: placePlay },
  { n: 'drive', u: '/rawqan/villa.html?at=drive', w: 740, h: 340, min: 4, gl: true, ready: (p) => till(p, () => window.__place && window.__place.on, 30000), play: drivePlay },
  { n: 'vrhub', u: '/vr/', w: 740, h: 340, min: 4, gl: true, ready: (p) => till(p, () => window.__place && window.__place.on, 30000), play: placePlay },
  { n: 'rahhal', u: '/apps/saeq-albatal/', w: 740, h: 340, min: 4, ls: { sb2_settings: JSON.stringify({ gfx: 'classic', quality: 'eco' }) }, play: async (p, T) => {
    await go(p, '[data-go=play]'); await p.waitForTimeout(700); if (await on(p, '#howto')) { await tap(p, 'A'); await p.waitForTimeout(400); } T('starts with A', await on(p, '#game')); await p.waitForTimeout(3600);
    await hold(p, 'LT'); await frames(p, 5); T('LT brakes', await on(p, '#brake')); await hold(p, 'LT', 0); await tap(p, 'MENU'); await frames(p, 6); T('☰ pauses', await on(p, '#pause')); await tap(p, 'MENU'); await frames(p, 5); T('☰ goes on', !(await on(p, '#pause'))); } },
  { n: 'sky', u: '/apps/saeq-albatal/sky.html', w: 740, h: 340, min: 4, gl: true, ready: (p) => till(p, () => window.__place && window.__place.on, 40000), play: skyPlay },
  { n: 'flight', u: '/apps/saeq-albatal/flight.html', w: 640, h: 320, min: 4 },
  { n: 'ali', u: '/apps/ali-draws/', w: 420, h: 240, min: 4 },
  { n: 'memory', u: '/apps/memory-game/', w: 640, h: 360, min: 6, play: async (p, T) => { await p.evaluate(() => window.Pad.focus(document.querySelector('.c'))); await tap(p, 'A'); await frames(p, 4); T('A turns a card', await p.evaluate(() => !!document.querySelector('.c.flip'))); } },
  { n: 'worlds', u: '/apps/ninja-worlds/', min: 4, cls: 'navfocus', gl: true, ls: { nw_hidefps: '1' }, ready: (p) => p.waitForFunction(() => window.__G && window.__G.player, null, { timeout: 60000 }).then(() => p.waitForTimeout(2200)), play: async (p, T) => {
    await tap(p, 'MENU'); T('☰ starts the game', await till(p, () => document.querySelector('#hudWrap').classList.contains('on'), 20000)); await p.waitForTimeout(3000); const guide = () => p.evaluate(() => document.querySelector('#guide').classList.contains('on')); for (let i = 0; i < 6 && (await guide()); i++) { await p.waitForTimeout(700); await tap(p, 'A'); await p.waitForTimeout(300); } T('A closes the teaching card', !(await guide()));
    const at = () => p.evaluate(() => [window.__G.player.pos.x, window.__G.player.pos.z]), a = await at(); await stick(p, 'L', 0, -1); await p.waitForTimeout(1400); await stick(p, 'L', 0, 0); const b = await at(); T('left stick walks', Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.8, [a, b]);
    const y = () => p.evaluate(() => window.__G.cam.yaw), y0 = await y(); await stick(p, 'R', 1, 0); await p.waitForTimeout(600); await stick(p, 'R', 0, 0); T('right stick looks', Math.abs((await y()) - y0) > 0.15); T('buttons are shown on the screen', await p.evaluate(() => { const e = document.querySelector('#padHints'); return !!e && e.textContent.trim().length > 4; })); } },
  { n: 'calm', u: '/apps/ninja-worlds/', min: 4, cls: 'navfocus', gl: true, ls: { nw_hidefps: '1', nw_guides_off: '1' }, ready: (p) => p.waitForFunction(() => window.__G && window.__G.calm && window.__G.skin && window.__G.skin.active, null, { timeout: 60000 }).then(() => p.waitForTimeout(1200)), play: calmPlay },
  { n: 'request', u: '/request.html', min: 3 }, { n: 'gift', u: '/gift.html', min: 1 }, { n: 'terms', u: '/terms.html', min: 1 }, { n: 'privacy', u: '/privacy.html', min: 1 }, { n: 'refund', u: '/refund.html', min: 1 }, { n: 'tvcheck', u: '/tvcheck.html', min: 1, lite: true },
];
/* صفحات ما تحتاج يد: تحويل لصفحة ثانية، أو جوال يصير هو اليد */
const SKIP = ['worlds/index.html', 'apps/sleep/index.html', 'pad.html', 'apps/ninja-worlds/pad.html'];

/* 🌿🥽🎮 قاعدة المناظير الثلاثة (.claude/skills/game-views): كل تطبيق بـ config.js له سطر هنا.
   «باقي: …» مسموح بس للقديم (OLD). أي لعبة جديدة لازم الثلاثة جاهزة قبل النشر. */
const VIEWS = {
  'sleep': { calm: 'روقان كله تأمل', vr: 'عشر مشاهد وسينما وأربع أماكن حقيقية', pad: 'كله' },
  'ninja-worlds': { calm: 'كل العوالم: «تأمّل» من شاشة البداية والاستراحة', vr: 'كل العوالم', pad: 'كله' },
  'saeq-albatal': { calm: 'قيادة الروقان، وجولة سماء مدار', vr: 'سماء مدار كاملة. باقي القيادة الكرتونية', pad: 'كله' },
  'ali-draws': { calm: 'باقي: تتمشّى بدون خسارة، بس ما فيه وضع تأمل', vr: 'باقي', pad: 'كله' },
  'memory-game': { calm: 'باقي', vr: 'باقي', pad: 'كله' },
};
const OLD = ['sleep', 'ninja-worlds', 'saeq-albatal', 'ali-draws', 'memory-game'];
function views() {
  const src = require('fs').readFileSync(path.join(ROOT, 'config.js'), 'utf8'), w = {}; new Function('window', src + ';window.__c = typeof CONFIG !== "undefined" ? CONFIG : null;')(w);
  const c = Object.values(w).find((x) => x && Array.isArray(x.apps)); if (!c) { console.log('❌ ما قريت قائمة التطبيقات من config.js'); return 1; }
  let bad = 0; for (const a of c.apps) { const v = VIEWS[a.id]; if (!v || !v.calm || !v.vr || !v.pad) { bad++; console.log(`❌ ${a.id}: ما له سطر كامل بـ VIEWS (تأمل، واقع افتراضي، يد)`); continue; } const left = ['calm', 'vr', 'pad'].filter((k) => /^باقي/.test(v[k])); if (left.length && !OLD.includes(a.id)) { bad++; console.log(`❌ ${a.id}: لعبة جديدة وناقصها ${left.join('، ')}`); } else console.log(`${left.length ? '🟡' : '✅'} ${a.name}: 🌿 ${v.calm} | 🥽 ${v.vr} | 🎮 ${v.pad}`); }
  return bad;
}

async function check(b, g, out) {
  const L = [], T = (n, ok, i) => { L.push((ok ? '   ✅ ' : '   ❌ ') + n + (ok || i === undefined ? '' : ' ' + JSON.stringify(i))); if (!ok) L.bad = true; }, cls = g.cls || 'pad-f';
  const c = await b.newContext({ viewport: { width: g.w || 915, height: g.h || 412 }, hasTouch: true, isMobile: (g.w || 915) < 950, serviceWorkers: 'block' }); await c.addInitScript(fakePad, { mode: 'android' }); await c.addInitScript((ls) => { for (const k in ls) if (localStorage.getItem(k) == null) localStorage.setItem(k, ls[k]); }, g.ls || {});
  const p = await c.newPage(), er = []; p.on('pageerror', (e) => er.push(e.message)); await p.route(/fonts\.g|gstatic|googleapis|firebase/, (r) => r.abort());
  const foc = () => p.evaluate((c) => { const e = document.querySelector('.' + c); if (!e) return ''; const W = (window.__fid = window.__fid || new Map()); if (!W.has(e)) W.set(e, W.size + 1); return W.get(e) + ' ' + (e.id || e.textContent.trim().slice(0, 18) || e.tagName); }, cls);
  try {
    await p.goto(BASE + g.u, { waitUntil: 'domcontentloaded' }); T('loads the pad engine', await till(p, () => !!window.Pad, 9000)); if (g.ready) await g.ready(p); else await p.waitForTimeout(1100);
    if (g.lite) { T('no errors', !er.length, er.slice(0, 3)); await c.close(); out.push([g.n, L]); console.log((L.bad ? '❌ ' : '✅ ') + g.n + ' (خفيف)'); if (L.bad) console.log(L.join('\n')); return !L.bad; }
    if (!g.custom) {
      const url0 = p.url(); await tap(p, 'DOWN'); await p.waitForFunction((c) => !!document.querySelector('.' + c), cls, { timeout: 2500, polling: 50 }).catch(() => {}); const f0 = await foc(); T('first press shows where you are', !!f0); T('…and opens nothing', p.url() === url0);
      const seen = new Set([f0]); for (const d of ['DOWN', 'LEFT', 'DOWN', 'RIGHT', 'DOWN', 'DOWN', 'LEFT', 'UP', 'LEFT', 'DOWN', 'DOWN', 'RIGHT', 'RIGHT', 'UP', 'UP', 'DOWN', 'DOWN', 'DOWN', 'LEFT', 'DOWN']) { if (seen.size >= Math.max(g.min, 2)) break; await tap(p, d, 0, 2); seen.add(await foc()); } seen.delete(''); T('the d-pad reaches the buttons', seen.size >= g.min, [...seen]);
      T('no sideways scroll', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    } else { await tap(p, 'LEFT'); }
    if (g.play) await g.play(p, T);
    await tap(p, 'VIEW', 0, 1); await frames(p, 5); const h = await p.evaluate(() => ({ on: window.Pad.helpOn, n: document.querySelectorAll('#padHelp .ls > div').length })); T('⧉ shows what each button does', h.on && h.n > 2, h); await tap(p, 'B'); await frames(p, 4); T('B closes it', !(await p.evaluate(() => window.Pad.helpOn)));
    T('no errors', !er.length, er.slice(0, 3));
    if (!g.portal) { await p.route('**/*', (r) => (r.request().isNavigationRequest() ? r.fulfill({ contentType: 'text/html', body: '<title>home</title>' }) : r.abort())); await hold(p, 'VIEW'); const back = await p.waitForURL((u) => /^\/(tv\/)?$/.test(new URL(u).pathname) && new URL(u).pathname !== g.u, { timeout: 9000 }).then(() => true).catch(() => false); T('⧉ held goes back to the portal', back, p.url()); }
  } catch (e) { T('crashed: ' + e.message.split('\n')[0].slice(0, 160), false); }
  await c.close(); out.push([g.n, L]); console.log((L.bad ? '❌ ' : '✅ ') + g.n); if (L.bad) console.log(L.join('\n'));
  return !L.bad;
}
(async () => {
  let bad = 0; const want = process.argv.slice(2), list = PAGES.filter((g) => !want.length || want.includes(g.n));
  const wrong = want.filter((n) => n !== 'views' && !PAGES.some((g) => g.n === n)); if (wrong.length) { console.log('❌ ما فيه صفحة بهالاسم: ' + wrong.join('، ') + '. الأسماء: ' + PAGES.map((g) => g.n).join(' ')); process.exit(1); }
  /* أي صفحة جديدة بالمشروع لازم تكون هنا وفيها المحرّك */
  if (!want.length || want[0] === 'views') { bad += views(); if (want[0] === 'views') process.exit(bad ? 1 : 0); }
  if (!want.length) {
    const fs = require('fs'), all = execFileSync('git', ['ls-files', '-co', '--exclude-standard', '*.html'], { cwd: ROOT }).toString().trim().split('\n').filter((f) => !/^(docs|tools|\.claude|private-worlds)\//.test(f) && !SKIP.includes(f));
    for (const f of all) { const u = '/' + f.replace(/index\.html$/, ''); if (!/shared\/pad\.js/.test(fs.readFileSync(path.join(ROOT, f), 'utf8'))) { bad++; console.log('❌ ' + f + ': ما فيها apps/shared/pad.js'); } if (!PAGES.some((g) => g.u === u)) { bad++; console.log('❌ ' + f + ': ما هي بقائمة PAGES (tools/pad-check.js)'); } }
  }
  /* متصفحين مع بعض: الثقيلة (ثلاثية الأبعاد) لحالها بواحد */
  const A = ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'], out = [], run = async (gs) => { if (!gs.length) return; const b = await chromium.launch({ args: A }); for (const g of gs) if (!(await check(b, g, out))) bad++; await b.close(); };
  const heavy = ['worlds', 'calm', 'rahhal', 'sky', 'flight', 'ali']; await Promise.all([run(list.filter((g) => heavy.includes(g.n))), run(list.filter((g) => !heavy.includes(g.n)))]);
  console.log(bad ? '❌ فيه ' + bad + ' مشكلة' : '✅ اليد تشتغل بكل الصفحات (' + out.length + ')'); process.exit(bad ? 1 : 0);
})();
