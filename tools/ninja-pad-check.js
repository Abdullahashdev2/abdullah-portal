// 🎮 فحص يد التحكم (70.1): الجوال لما يصير يد تحكم لازم يعرض نفس أزرار اللعب بالضبط
// (كل زر ظاهر باللعبة، بنفس المكان والحجم)، وكل زر يوصل للعبة. ولد بعد ما طلع الجوال بـ٤ أزرار بس.
// الاستخدام: (python3 -m http.server 8080 &) ثم node tools/ninja-pad-check.js
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..');
let fail = 0;
const check = (name, ok, info = '') => { console.log((ok ? '✅ ' : '❌ ') + name + (info ? ' ' + info : '')); if (!ok) fail++; };

// 1) كل زر لمس باللعبة له مفتاح يوصل من يد التحكم (بدون متصفح)
{
  const html = fs.readFileSync(path.join(ROOT, 'apps/ninja-worlds/index.html'), 'utf8');
  const ids = [...html.matchAll(/data-btn="(\w+)"/g)].map((m) => m[1]);
  const tv = fs.readFileSync(path.join(ROOT, 'apps/ninja-worlds/tv.js'), 'utf8');
  const keys = (tv.match(/const PAD_KEYS = \[([^\]]*)\]/) || [])[1] || '';
  const miss = ids.filter((k) => !keys.includes(`'${k}'`));
  check('كل أزرار اللعبة توصل من يد التحكم', ids.length > 5 && !miss.length, `(${ids.length} زر${miss.length ? '، ناقص: ' + miss.join(',') : ''})`);
}

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true });
  await ctx.addInitScript(() => { localStorage.setItem('nw_dojo', '1'); localStorage.setItem('nw_guides_off', '1'); });
  const errs = [];
  // اللعبة داخل «بوابة» صغيرة (مثل البوابة الحقيقية: هي اللي تقرأ __castLayout وترسله للجوال)
  const top = await ctx.newPage(); top.on('pageerror', (e) => errs.push('game: ' + e.message));
  await top.goto('http://localhost:8080/docs/');
  await top.evaluate(() => { window.PortalCast = { send() {} }; document.body.innerHTML = '<iframe src="/apps/ninja-worlds/" style="position:fixed;inset:0;width:100%;height:100%;border:0"></iframe>'; });
  await top.waitForTimeout(1500);
  const g = top.frames().find((f) => f.url().includes('ninja-worlds'));
  await g.waitForFunction(() => window.__G, null, { timeout: 60000 }); await g.waitForTimeout(1500);
  await g.evaluate(() => __G.start()); await g.waitForTimeout(2000);
  const pad = await ctx.newPage(); pad.on('pageerror', (e) => errs.push('pad: ' + e.message));
  await pad.goto('http://localhost:8080/pad.html'); await pad.waitForTimeout(600);

  const gameBtns = () => g.evaluate(() => { const was = document.body.classList.contains('tvmode'); document.body.classList.remove('tvmode'); const t = document.getElementById('touch'), on = t.classList.contains('on'); t.classList.add('on');
    const o = {}; document.querySelectorAll('#touch .btns button[data-btn]').forEach((el) => { const R = el.getBoundingClientRect(); if (R.width > 4 && getComputedStyle(el).display !== 'none') o[el.dataset.btn] = [Math.round(R.right), Math.round(R.bottom), Math.round(R.width)]; });
    if (!on) t.classList.remove('on'); if (was) document.body.classList.add('tvmode'); return o; });
  const padBtns = async () => { const L = await g.evaluate(() => window.__castLayout);
    await pad.evaluate((L) => { document.querySelector('#join').style.display = 'none'; layout = L; menu = false; render(); }, L); await pad.waitForTimeout(150);
    return pad.evaluate(() => { const o = {}; document.querySelectorAll('#pad button').forEach((el, i) => { const R = el.getBoundingClientRect(); o[layout.buttons.filter((x) => x.pos)[i].id] = [Math.round(R.right), Math.round(R.bottom), Math.round(R.width)]; }); return { o, row: document.querySelectorAll('#row button').length }; }); };
  const same = async (name) => {
    const a = await gameBtns(), { o: p, row } = await padBtns(), ka = Object.keys(a).sort().join(','), kp = Object.keys(p).sort().join(',');
    const off = Object.keys(a).filter((k) => p[k] && a[k].some((v, i) => Math.abs(v - p[k][i]) > 2));
    check(name + ': نفس الأزرار', ka === kp, `(اللعبة ${ka} | الجوال ${kp})`);
    check(name + ': نفس الأماكن والأحجام', !off.length, off.length ? '(مختلف: ' + off.join(',') + ')' : `(${Object.keys(a).length} زر)`);
    return row;
  };
  // عند الاتصال اللعبة تدخل وضع التلفزيون (أزرارها تختفي من الشاشة) — والمقارنة تشتغل برضو
  await g.evaluate(() => window.__castInput({ x: 0, y: 0, c: {}, h: {}, dx: 0, dy: 0 }));
  for (const w of ['w7', 'hub', 'w1']) {
    await g.evaluate((w) => __G.load(w), w); await g.waitForFunction((w) => __G.level && __G.level.cfg && __G.level.cfg.id === w, w, { timeout: 90000 }).catch(() => {}); await g.waitForTimeout(2500);
    await g.evaluate(() => { for (const e of __G.enemies.list) { e.st = 'sleep'; e.sleepT = 1e9; } __G.sim(0.3); });
    await same('عالم ' + w);
    if (w === 'w7') {
      const p0 = await g.evaluate(() => !!__G.player.prone);
      await g.evaluate(() => { window.__castInput({ x: 0, y: 0, c: { prone: 1 }, h: {}, dx: 0, dy: 0 }); __G.sim(0.4); });
      const p1 = await g.evaluate(() => !!__G.player.prone);
      await g.evaluate(() => { window.__castInput({ x: 0, y: 0, c: { prone: 2 }, h: {}, dx: 0, dy: 0 }); __G.sim(0.6); });
      check('زر الانبطاح من الجوال يشتغل', !p0 && p1, `(${p0} → ${p1})`);
      await g.evaluate(() => { window.__castInput({ x: 0, y: 0, c: { prone: 2, aim: 1 }, h: {}, dx: 0, dy: 0 }); __G.sim(0.3); });
      const row = await same('التصويب');
      check('التصويب: تكبير وتصغير ونَفَس', row === 3, `(${row} أزرار بالنص)`);
      const br = await g.evaluate(() => { window.__castInput({ x: 0, y: 0, c: { prone: 2, aim: 1 }, h: { jump: true }, dx: 0, dy: 0 }); __G.sim(0.2); const v = __G.stealth ? __G.stealth.holdBreath : null; window.__castInput({ x: 0, y: 0, c: { prone: 2, aim: 2 }, h: {}, dx: 0, dy: 0 }); __G.sim(0.3); return v; });
      check('حبس النَّفَس (ضغط مطوّل) من الجوال', br === true || br === null, `(${br})`);
    }
  }
  // 3) الرابط القديم داخل اللعبة يحوّل ليد التحكم الموحّدة ويحافظ على الكود
  const old = await ctx.newPage(); old.on('pageerror', (e) => errs.push('old: ' + e.message));
  await old.goto('http://localhost:8080/apps/ninja-worlds/pad.html?c=1234'); await old.waitForTimeout(1200);
  const info = await old.evaluate(() => [location.pathname, typeof PREFIX !== 'undefined' ? PREFIX : '', document.querySelector('#code').value]);
  check('رابط يد التحكم القديم يحوّل صح', info[0] === '/pad.html' && info[1] === 'abdnw-' && info[2] === '1234', '(' + info.join(' ') + ')');
  check('بدون أخطاء بالصفحات', !errs.length, errs.length ? JSON.stringify(errs.slice(0, 3)) : '');
  await b.close();
  console.log(fail ? `❌ ${fail} فحص فشل` : '✅ يد التحكم = نفس أزرار اللعب');
  process.exit(fail ? 1 : 0);
})();
