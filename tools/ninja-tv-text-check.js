// 📺 فحص خطوط التلفزيون (U-09): على شاشة ١٩٢٠×١٠٨٠ كل نص ظاهر لازم يكون ٢٤ بكسل أو أكبر (من الكنبة ينقرا)
// يمشي على: شاشة البداية، قائمة الاستراحة (كل التبويبات + قائمة منسدلة + المتجر + طريقة اللعب)، شريط اللعب (HUD)،
// الرسائل (toast)، كل الصفحات (sheets)، بطاقة الشرح، وشاشة «خلصت العالم».
// الإعداد مثل التلفزيون الحقيقي: متصفح تلفزيون (User-Agent) = «وضع التلفزيون» (LITE) تلقائي، ومرة ثانية مع جوال متصل كيد تحكم (body.tvmode).
// الحجم المقاس = الحجم المرسوم فعلاً (font-size × zoom)، لأن الصفحة تكبّر اللوحات بـ zoom على الشاشات الكبيرة.
// الاستخدام: (python3 -m http.server 8080 &) ثم  node tools/ninja-tv-text-check.js [المنفذ] [--shots مجلد]
const { chromium } = require('playwright');
const PORT = +(process.argv.slice(2).find((a) => /^\d+$/.test(a)) || process.env.PORT || 8080);
const SHOTS = (() => { const i = process.argv.indexOf('--shots'); return i > 0 ? process.argv[i + 1] : null; })();
const URL = `http://localhost:${PORT}/apps/ninja-worlds/index.html`;
const MIN = 24;
const TV_UA = 'Mozilla/5.0 (SMART-TV; LINUX; Tizen 6.5) AppleWebKit/537.36 (KHTML, like Gecko) 85.0.4183.93/6.5 TV Safari/537.36';

/* يجمع كل نص ظاهر أصغر من الحد داخل الجذور المعطاة (يشتغل داخل الصفحة) */
function collect([roots, MIN]) {
  const path = (el) => { const p = []; for (let e = el; e && e.nodeType === 1 && p.length < 4; e = e.parentElement) { if (e.id) { p.unshift('#' + e.id); break; } p.unshift(e.tagName.toLowerCase() + (e.classList[0] ? '.' + e.classList[0] : '')); } return p.join(' > '); };
  const els = new Set(); roots.forEach((s) => document.querySelectorAll(s).forEach((r) => { els.add(r); r.querySelectorAll('*').forEach((e) => els.add(e)); }));
  const bad = []; let n = 0;
  for (const el of els) {
    let t = ''; for (const c of el.childNodes) if (c.nodeType === 3) t += c.textContent; t = t.replace(/\s+/g, ' ').trim();
    if (!t || !/[\p{L}\p{N}]/u.test(t)) continue; /* رموز بس (✕ ▾) = أيقونات، مو نص */
    const cs = getComputedStyle(el); if (cs.visibility !== 'visible' || !el.getClientRects().length) continue;
    const R = el.getBoundingClientRect(); if (R.width < 1 || R.height < 1) continue; /* اللي تحت (يبي تمرير) نفحصه برضو */
    let op = 1; for (let e = el; e && e.nodeType === 1; e = e.parentElement) op *= +getComputedStyle(e).opacity; if (op < 0.05) continue;
    const px = parseFloat(cs.fontSize) * (el.currentCSSZoom || 1); if (!px) continue; n++;
    if (px < MIN - 0.05) bad.push({ el: path(el), text: t.slice(0, 34), px: Math.round(px * 10) / 10 });
  }
  return { n, bad };
}

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  let total = 0, checked = 0; const errs = [];
  for (const pass of ['remote', 'phone']) {
    const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, userAgent: TV_UA });
    await ctx.addInitScript(() => { localStorage.setItem('nw_guides_off', '1'); localStorage.setItem('nw_dojo', '1'); });
    const page = await ctx.newPage(); page.on('pageerror', (e) => errs.push(pass + ': ' + e.message));
    await page.goto(URL);
    await page.waitForFunction(() => window.__G && !document.querySelector('#loader.on'), null, { timeout: 120000 });
    await page.waitForTimeout(1500);
    if (pass === 'phone') await page.evaluate(() => document.body.classList.add('tvmode'));
    const lite = await page.evaluate(() => document.body.classList.contains('lite'));
    if (!lite) console.log('⚠️ وضع التلفزيون (LITE) ما اشتغل — تأكد من كشف متصفح التلفزيون');
    const ev = (fn, arg) => page.evaluate(fn, arg);
    const check = async (name, roots) => {
      await page.waitForTimeout(450);
      const { n, bad } = await page.evaluate(collect, [roots, MIN]); checked += n; total += bad.length;
      console.log((bad.length ? '❌ ' : '✅ ') + `[${pass}] ${name}: ${n} نص` + (bad.length ? `، ${bad.length} أصغر من ${MIN}px` : ''));
      bad.forEach((b) => console.log(`     ${b.px}px  ${b.el}  «${b.text}»`));
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/tv-${pass}-${name}.png` });
    };
    const click = (sel) => ev((s) => { const b = document.querySelector(s); if (b) b.click(); }, sel);
    const off = (sel) => ev((s) => document.querySelectorAll(s).forEach((e) => e.classList.remove('on')), sel);

    /* ١) شاشة البداية (مع سطر التقدّم مثل لاعب راجع — نفس بناء titleStats) + قائمة الشخصية المنسدلة */
    await ev(() => { document.getElementById('tStats').innerHTML = '<span class="g">12 شظية</span><span class="w">3 عوالم</span><span class="c">450</span>'; });
    await check('title', ['#title']);
    await click('#titleChar'); await check('title-dropdown', ['.dd']);
    await ev(() => document.querySelectorAll('.dd').forEach((d) => d.remove()));

    /* ٢) اللعب: الشريط العلوي + رسالة + تلميح زر + بطاقة الشرح */
    await ev(() => __G.start()); await page.waitForTimeout(4000);
    await ev(() => { const t = document.getElementById('toast'); document.getElementById('toastText').textContent = 'البوابات حلقة وحدة بترتيب المغامرة. ابدأ بالذهبية قدّامك'; t.classList.add('on');
      const p = document.getElementById('prompt'); p.textContent = '[E] افتح الباب'; p.classList.add('on');
      document.getElementById('bossbar').classList.add('on'); const tm = document.getElementById('timer'); tm.textContent = '01:23'; tm.classList.add('on');
      if (document.body.classList.contains('tvmode')) document.getElementById('tvBadge').classList.add('on');
      document.getElementById('coopReqT').textContent = 'سارة تبي تدخل عالمك'; document.getElementById('coopReq').classList.add('on'); });
    const HUD = ['#coopReq', '#hudWrap', '#toast', '#prompt', '#banner', '#timer', '#tvBadge', '#bossbar', '#battleHud', '#moraleHud', '#offHud', '#rageBar', '#breath', '#sanity', '#ammo', '#phase', '#noiseM', '#coopPill', '#cheatBadge'];
    await check('hud', HUD);
    await ev(() => ['toast', 'prompt', 'bossbar', 'timer', 'coopReq'].forEach((id) => document.getElementById(id).classList.remove('on')));
    await ev(() => { document.getElementById('gTitle').textContent = 'التسلّق'; document.getElementById('gLines').innerHTML = '<li>اقفز وأنت لاصق بالحافة تتمسك</li><li>قدّام أو قفز = تطلع</li>'; document.getElementById('guide').classList.add('on'); });
    await check('guide', ['#guide']); await off('#guide');

    /* ٣) قائمة الاستراحة: التبويبات الثلاثة + قائمة منسدلة + المتجر + طريقة اللعب */
    await page.keyboard.press('Escape'); await page.waitForTimeout(600);
    for (const t of ['play', 'world', 'set']) { await click(`.pzTabs button[data-pt=${t}]`); await check('pause-' + t, ['#pause']); }
    await click('.pzTabs button[data-pt=play]'); await click('#pUpg'); await check('pause-shop', ['#upgList']); await click('#pUpg');
    await click('.pzTabs button[data-pt=world]'); await click('#pWx'); await check('pause-dropdown', ['.dd']);
    await ev(() => { document.querySelectorAll('.dd').forEach((d) => d.remove()); document.querySelectorAll('.ddOpen').forEach((b) => b.classList.remove('ddOpen')); });
    await click('.pzTabs button[data-pt=set]'); await click('#pHelp'); await check('pause-help', ['#help']); await click('#pHelp');

    /* ٤) الصفحات (فوق قائمة الاستراحة) */
    const SHEETS = [['looks', '#pLooks'], ['volSheet', '#pVol'], ['ctlSheet', '#pCtl'], ['prog', '#pProg'], ['codeSheet', '#pCode'], ['coop', '#pCoop'], ['vaultSheet', '#pVault']];
    for (const [id, btn] of SHEETS) {
      await ev((t) => { const tb = document.querySelector('.pzTabs button[data-pt=' + t + ']'); if (tb) tb.click(); }, ['pLooks', 'pVol', 'pCtl', 'pVault'].includes(btn.slice(1)) ? 'set' : 'play');
      await click(btn); await page.waitForTimeout(300); await check(id, ['#' + id]); await off('#' + id);
    }
    await ev(() => document.getElementById('keypad').classList.add('on')); await check('keypad', ['#keypad']); await off('#keypad');
    await ev(() => document.getElementById('radio').classList.add('on')); await check('radio', ['#radio']); await off('#radio');
    await ev(() => { document.getElementById('tvStatus').textContent = '📱 امسح الرمز بكاميرا الجوال، أو افتح الرابط واكتب الكود'; document.getElementById('tvCode').textContent = '4821'; document.getElementById('tvUrl').textContent = 'example.org/pad.html?p=nw&c=4821'; document.getElementById('tv').classList.add('on'); });
    await check('tv', ['#tv']); await off('#tv');
    /* اختيار الوضع (نفس بناء pickMode بالضبط) */
    await ev(() => { document.getElementById('mpTitle').textContent = 'وادي الأزهار'; const L = document.getElementById('mpList'); L.innerHTML = '';
      [['🗺️', 'المغامرة', 'العالم كامل بقصته'], ['🎯', 'تدريب', 'جرّب الحركات بدون خطر']].forEach(([i, t, s], k) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'mpOpt' + (k ? '' : ' main'); b.innerHTML = '<i></i><span><b></b><small></small></span>' + (k ? '' : '<em>⭐ ننصحك أول مرة</em>'); b.querySelector('i').textContent = i; b.querySelector('b').textContent = t; b.querySelector('small').textContent = s; L.appendChild(b); });
      document.getElementById('modePick').classList.add('on'); });
    await check('modePick', ['#modePick']); await off('#modePick');

    /* ٥) شاشة «خلصت العالم» */
    await page.keyboard.press('Escape'); await page.waitForTimeout(300); await off('#pause');
    await ev(() => __G.showDone()); await page.waitForTimeout(1200); await check('done', ['#done']);
    await ctx.close();
  }
  await browser.close();
  console.log(`\nفحصنا ${checked} نص ظاهر.`);
  if (errs.length) { console.log('❌ أخطاء بالصفحة:\n  ' + errs.join('\n  ')); process.exit(1); }
  if (total) { console.log(`❌ ${total} نص أصغر من ${MIN}px على التلفزيون`); process.exit(1); }
  console.log(`✅ كل النصوص على التلفزيون ${MIN}px أو أكبر`);
})().catch((e) => { console.error(e); process.exit(1); });
