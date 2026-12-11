// 📏 فحص الجسد باللعب الحقيقي (مو خطوة خطوة): البطل والحراس يبقون منتصبين، والكفوف على الحافة
// الاستخدام: (python3 -m http.server 8080 &) ثم node tools/ninja-body-check.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 900, height: 450 } }); const errs = []; let fail = 0;
  p.on('pageerror', (e) => errs.push(e.message));
  if (process.env.NW_PREFS) await p.addInitScript((v) => localStorage.setItem('nw_btns', v), process.env.NW_PREFS); // مثال: NW_PREFS='{"body":1.4,"head":1.32}'
  await p.goto('http://localhost:8080/apps/ninja-worlds/'); await p.waitForTimeout(4000);
  await p.evaluate(() => { __G.start(); __G.pickChar('masoub'); });
  for (let i = 0; i < 40; i++) { if (await p.evaluate(() => __G.skin && __G.skin.active && !!__G.skin.bn)) break; await p.waitForTimeout(500); }
  const hero = () => p.evaluate(() => { const s = __G.skin, P = __G.player, V = P.pos.constructor; const h = s.bn.Head.getWorldPosition(new V()).y - P.pos.y, pl = s.bn.pelvis.getWorldPosition(new V()).y - P.pos.y; return { h, pl, st: P.state }; });
  const check = (name, ok, info) => { console.log((ok ? '✅ ' : '❌ ') + name + ' ' + info); if (!ok) fail++; };
  // 1) مشي ولف ووقوف لمدة طويلة: الراس لازم يبقى فوق ١٫٢م (الركض السريع نفسه ينزل لـ١٫٢٧) (ما ينطوي الجسم)
  let minH = 9; for (let k = 0; k < 16; k++) { await p.evaluate((k) => __G.virt({ mx: Math.sin(k * 1.1) * (k % 3 ? 0.5 : 1), my: Math.cos(k * 1.1) * (k % 3 ? 0.5 : 1) }), k); await p.waitForTimeout(400); const r = await hero(); if (r.st === 'ground') minH = Math.min(minH, r.h); }
  await p.evaluate(() => __G.virt(null));
  /* المشي العشوائي أحياناً يدخل أول بوابة ← تطلع «كيف تبي تدخل؟» وتوقف اللعبة والجسم متجمّد نص خطوة (كان يعطي ❌ وهمي) — نسكّرها ونبعد عن البوابة */
  if (await p.evaluate(() => document.querySelector('#modePick').classList.contains('on'))) { await p.evaluate(() => document.querySelector('#mpX').click()); await p.evaluate(() => __G.tp(-4, 0.1, 2, 0)); }
  await p.waitForTimeout(2500); const r0 = await hero();
  check('hero upright while moving', minH > 1.2, 'minHead=' + minH.toFixed(2)); check('hero upright idle', r0.h > 1.4, 'head=' + r0.h.toFixed(2));
  // 2) حراس السفينة منتصبين بعد دقائق لعب
  await p.evaluate(() => __G.load('w7')); await p.waitForTimeout(12000);
  const g = await p.evaluate(() => { const V = __G.player.pos.constructor; let bad = 0, n = 0, min = 9; for (const e of __G.enemies.list) { if (!e.m.real || !e.m.rb || !e.m.rb.head || !e.alive || ['sleep', 'dragged', 'dying', 'held', 'thrown'].includes(e.st) || e._far || !e.m.real.visible) continue; n++; const h = e.m.rb.head.getWorldPosition(new V()).y - e.pos.y; min = Math.min(min, h); if (h < 1.35) bad++; } return { n, bad, min }; });
  check('guards upright', g.bad === 0, 'checked=' + g.n + ' minHead=' + g.min.toFixed(2));
  // 3) التعلّق: الكف على الحافة
  const hg = await p.evaluate(() => { const P = __G.player, V = P.pos.constructor, b = __G.level.boxes.find((b) => b.hull && b.min.x > 0); __G.tp(b.max.x + 0.6, b.max.y - 2, 40, 0); P.startHang({ b, n: new V(1, 0, 0), top: b.max.y }); return b.max.y; });
  await p.waitForTimeout(2500);
  const hh = await p.evaluate(() => { const s = __G.skin, V = __G.player.pos.constructor; return [s.arm.L[2].getWorldPosition(new V()).y, s.arm.R[2].getWorldPosition(new V()).y, __G.player.state]; });
  check('hang hands on edge', hh[2] === 'hang' && Math.abs(hh[0] - hg) < 0.12 && Math.abs(hh[1] - hg) < 0.12, 'top=' + hg.toFixed(2) + ' hands=' + hh[0].toFixed(2) + '/' + hh[1].toFixed(2));
  check('no page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
  await b.close(); process.exit(fail ? 1 : 0);
})();
