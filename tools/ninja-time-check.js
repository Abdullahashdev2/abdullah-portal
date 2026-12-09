// ⏱️ فحص «سرعة اللعبة الحقيقية»: نشغّل اللعبة بالوقت الحقيقي (مو خطوة خطوة) بعدّة سرعات شاشة
// (٢٠ و٦٠ و١٢٠ فريم/ث مثل الجوالات الضعيفة والعادية و١٢٠هرتز) ونقيس:
//   ١) ساعة اللعبة ÷ الساعة الحقيقية  → لازم ≈ ١٫٠ (لو ٢ أو ٦ = اللعبة مسرّعة)
//   ٢) سرعة جري البطل بالمتر/ثانية  → لازم ≈ ٥ م/ث (جري إنسان) وثابتة مهما كانت الفريمات
//   ٣) سرعة المتسابقين بالوادي        → مشي ١–٢ م/ث، جري ٣٫٥–٦ م/ث
// الاستخدام: (python3 -m http.server 8080 &) ثم node tools/ninja-time-check.js   — يرجع 1 لو فيه خلل
const { chromium } = require('playwright');
const FPS = (process.env.NW_FPS || '20,60,120').split(',').map(Number);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  let fail = 0; const rows = [];
  const check = (name, ok, info) => { console.log((ok ? '✅ ' : '❌ ') + name + '  ' + info); if (!ok) fail++; };
  for (const fps of FPS) {
    const p = await b.newPage({ viewport: { width: 640, height: 360 } }); const errs = [];
    // بطاقات الشرح توقّف اللعبة (مقصود) — نطفيها هنا عشان نقيس الوقت وهو يمشي
    await p.addInitScript(() => { try { localStorage.setItem('nw_guides_off', '1'); } catch (e) {} });
    p.on('pageerror', (e) => errs.push(e.message));
    // نجبر المتصفح يرسم بسرعة شاشة معيّنة (نفس اللي يصير بجوال ٢٠ أو ١٢٠ هرتز)
    await p.addInitScript((fps) => {
      const iv = 1000 / fps; let next = performance.now(); window.__frames = 0;
      window.requestAnimationFrame = (cb) => { next = Math.max(next + iv, performance.now() + 1); return setTimeout(() => { window.__frames++; cb(performance.now()); }, Math.max(0, next - performance.now())); };
      window.cancelAnimationFrame = (id) => clearTimeout(id);
    }, fps);
    await p.goto('http://localhost:8080/apps/ninja-worlds/'); await p.waitForTimeout(4000);
    // الرسم بالمحاكي (CPU) بطيء جداً — نطفّيه وقت القياس: الوقت والحركة ما لها علاقة بالرسم
    const noDraw = () => p.evaluate(() => { __G.renderer.render = () => {}; if (__G.setLite) __G.setLite(true); });
    await p.evaluate(() => __G.start()); await p.waitForTimeout(1500); await noDraw(); await p.waitForTimeout(1500);
    // ١) الساعة
    const clock = async (ms) => {
      const a = await p.evaluate(() => ({ ...__G.clock, now: performance.now(), f: __frames }));
      await p.waitForTimeout(ms);
      const z = await p.evaluate(() => ({ ...__G.clock, now: performance.now(), f: __frames }));
      const real = (z.now - a.now) / 1000; return { ratio: (z.game - a.game) / real, fps: (z.f - a.f) / real };
    };
    const c = await clock(4000);
    // ٢) سرعة الجري: نمشي قدّام ٣ث ونقيس آخر ٢ث
    const run = await p.evaluate(async () => {
      // الساحة فيها كريستالة بالنص: نركض على خط مفتوح داخل حلقة البوابات (z=6 من x=-9 لين +9).
      // my=-1 = عكس اتجاه الكاميرا، فالكاميرا تطالع ‎-x‎ عشان نركض لـ ‎+x‎ (ما نطيح من حافة الساحة)
      __G.tp(-9, 0, 6, -Math.PI / 2);
      const P = __G.player; __G.virt({ mx: 0, my: -1 }); await new Promise((r) => setTimeout(r, 1000)); // my=-1 = قدّام (العصا لفوق)
      const x0 = P.pos.x, z0 = P.pos.z, t0 = performance.now(); await new Promise((r) => setTimeout(r, 2000));
      const d = Math.hypot(P.pos.x - x0, P.pos.z - z0), s = (performance.now() - t0) / 1000; __G.virt(null); return d / s;
    });
    // ٣) الوادي: المتسابقين وساعة اليوم
    await p.evaluate(() => __G.load('w13'));
    for (let i = 0; i < 60; i++) { await p.waitForTimeout(1000); if (await p.evaluate(() => __G.level && __G.level.started && __G.level.contestApi)) break; }
    await noDraw(); await p.waitForTimeout(4000); // بعد «انطلق!» بشوي: الكل يركض للصناديق
    const v = await p.evaluate(async () => {
      const A = __G.level.contestApi, snap = () => A.C.filter((c) => !c.dead && c.st !== 'down').map((c) => [c.id, c.x, c.z, c.st]);
      const a = snap(), t0 = performance.now(), d0 = __G.level.dayClock || 0; await new Promise((r) => setTimeout(r, 2500));
      const s = (performance.now() - t0) / 1000, bm = new Map(snap().map((q) => [q[0], q]));
      const sp = a.map((q) => { const o = bm.get(q[0]); return o ? Math.hypot(o[1] - q[1], o[2] - q[2]) / s : 0; }).filter((x) => x > 0.3);
      return { max: sp.length ? Math.max(...sp) : 0, avg: sp.length ? sp.reduce((x, y) => x + y, 0) / sp.length : 0, n: sp.length, day: ((__G.level.dayClock || 0) - d0) / s, started: !!__G.level.started };
    });
    const vc = await clock(3000);
    rows.push({ fps, real: c.fps, ratio: c.ratio, run, cMax: v.max, cAvg: v.avg, vRatio: vc.ratio });
    console.log(`\n— شاشة ${fps} هرتز (الفعلي ${c.fps.toFixed(0)} فريم/ث بالمحاكي) —`);
    const lowFps = c.fps < 11; // تحت ١٠ فريم: اللعبة تبطّأ عمداً (أقصى خطوة ٠٫١ث) — هذا مقصود
    check('ساعة اللعبة = الوقت الحقيقي', lowFps ? c.ratio > 0.5 && c.ratio < 1.1 : Math.abs(c.ratio - 1) < 0.1, '×' + c.ratio.toFixed(2));
    check('ساعة الوادي = الوقت الحقيقي', vc.fps < 11 ? vc.ratio < 1.1 : Math.abs(vc.ratio - 1) < 0.12, '×' + vc.ratio.toFixed(2) + ' (' + vc.fps.toFixed(0) + ' فريم)');
    check('جري البطل طبيعي', run > 3.8 && run < 6.5, run.toFixed(2) + ' م/ث');
    check('المتسابقين بسرعة بشر', v.max < 7.5, 'أسرع ' + v.max.toFixed(2) + ' م/ث، المعدل ' + v.avg.toFixed(2) + ' (' + v.n + ' يتحركون)');
    check('بدون أخطاء', errs.length === 0, errs.slice(0, 2).join(' | '));
    await p.close();
  }
  // نفس النتائج مهما كانت سرعة الشاشة
  const ok = rows.filter((r) => r.real >= 11);
  if (ok.length > 1) { const rs = ok.map((r) => r.run); check('\nالجري ثابت بين سرعات الشاشة', Math.max(...rs) - Math.min(...rs) < 0.6, rs.map((x) => x.toFixed(2)).join(' / ') + ' م/ث'); }
  await b.close(); process.exit(fail ? 1 : 0);
})();
