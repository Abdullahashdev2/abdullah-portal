// 🎁 فيديو البيع (70.2): «لعبة باسم طفلك» — للواتساب والانستقرام وصفحة gift.html
const NAME = 'سارة';
const ready = async (p) => { await p.waitForFunction(() => window.__G, null, { timeout: 60000 }); await p.waitForTimeout(1500); };
const W = (id, extra) => async (p) => {
  await ready(p); await p.evaluate(() => __G.start()); await p.waitForTimeout(800);
  await p.evaluate((id) => __G.load(id), id); await p.waitForTimeout(3800);
  if (extra) await extra(p);
};
/* عالم الهدية بالاسم: يفتح من الرابط نفسه اللي نرسله للأهل */
const gift = (extra) => async (p) => { await ready(p); await p.evaluate(() => __G.start()); await p.waitForTimeout(4200); if (extra) await extra(p); };
const orbit = (speed) => async (p) => { await p.evaluate((s) => { __G.cam.yaw += s; }, speed); };

module.exports = {
  id: 'gift', name: 'عالم طفلك 🎁', tag: 'لعبة فيها اسمه… وهو بطلها', ico: '🎁', acc: '#f59e0b',
  bg: 'assets/covers/ninja-worlds.webp', url: 'apps/ninja-worlds/?w=gift&name=' + encodeURIComponent(NAME),
  music: { style: 'epic' },
  initScript: () => { try { for (const k of ['nw_guides_off', 'nw_dojo', 'nw_vtrain']) localStorage.setItem(k, '1'); } catch (e) {} },
  hide: 'body > :not(#gl):not(#__trcap):not(#__trvig){display:none!important}',
  shots: [
    { cap: 'لعبة باسم طفلك 🎁', dur: 2.8, init: gift(async (p) => { await p.evaluate(() => { __G.cam.want = __G.cam.dist = 8.5; }); }), frame: orbit(0.012) },
    { cap: `«عالم ${NAME}»… وهي البطلة`, dur: 2.8, init: gift(async (p) => { await p.evaluate(() => { __G.tp(0, 2.2, 40, Math.PI); __G.cam.want = __G.cam.dist = 7; }); await p.waitForTimeout(800); }), frame: orbit(-0.01) },
    { cap: 'سفن وعواصف ومنارات ⛈️', dur: 2.8, init: W('w7', async (p) => { await p.evaluate(() => { const s3 = __G.level.ship3; for (const e of __G.enemies.list) { e.st = 'sleep'; e.sleepT = 1e9; } if (s3 && !s3.beacon) { s3.got = [true, true, true]; s3.pages = 3; __G.tp(0, 16.2, 498.4, 0); __G.sim(0.4); __G.press('act'); __G.sim(25); } __G.cam.want = __G.cam.dist = 9; }); await p.waitForTimeout(1200); }), frame: orbit(0.01) },
    { cap: 'سباقات بالطعوس 🏜️', dur: 2.6, init: W('w17'), frame: orbit(0.012) },
    { cap: 'وطبيعة تنبض بالحياة 🌸', dur: 2.6, init: W('w13'), frame: orbit(0.01) },
    { cap: 'صمّمه بدقيقة… والعبه على طول ✨', dur: 2.8, init: W('hub'), frame: orbit(0.014) },
  ],
};
