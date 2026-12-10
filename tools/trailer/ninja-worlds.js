// 🌌 «عالم العوالم» — لقطات الفيديو التعريفي
const W = (id, extra) => async (p) => {
  await p.waitForFunction(() => window.__G, null, { timeout: 60000 }); await p.waitForTimeout(1200);
  await p.evaluate(() => __G.start()); await p.waitForTimeout(800);
  await p.evaluate((id) => __G.load(id), id); await p.waitForTimeout(3800);
  if (extra) await extra(p);
};
const hold = (...k) => async (p) => { for (const c of k) await p.keyboard.down(c); };
const tap = (code, every, from = 0) => async (p, t, i) => {
  const f = Math.round(every * 24), s = Math.round(from * 24);
  if (i >= s && (i - s) % f === 0) await p.keyboard.down(code);
  if (i >= s && (i - s) % f === 3) await p.keyboard.up(code);
};
const orbit = (speed) => async (p) => { await p.evaluate((s) => { __G.cam.yaw += s; }, speed); };

module.exports = {
  id: 'ninja-worlds', name: 'عالم العوالم', tag: 'عوالم كثيرة… ولعبة وحدة', ico: '🌌', acc: '#8b8cf6',
  bg: 'assets/covers/ninja-worlds.webp', url: 'apps/ninja-worlds/',
  initScript: () => { try { for (const k of ['nw_guides_off', 'nw_dojo', 'nw_vtrain']) localStorage.setItem(k, '1'); } catch (e) {} },
  // كل شي فوق اللعبة يختفي (الأزرار والأشرطة) — يبقى المنظر والجملة بس
  hide: 'body > :not(#gl):not(#__trcap):not(#__trvig){display:none!important}',
  shots: [
    { cap: '١٣ عالم… من بوابة وحدة', dur: 2.6, init: W('hub'), frame: orbit(0.014) },
    // 🕳️ العالم المخفي: الطيحة الكبيرة من فتحة الساحة (المشهد يبدأ مع أول فريم مصوّر عشان الوقت يكون بيدنا)
    { cap: 'وتحت الساحة… عالم مخفي 🕳️', dur: 3.9, init: W('hub'), frame: async (p, t, i) => { if (i === 0) await p.evaluate(() => __G.load('w14', 'hub')); } },
    { cap: 'اقفز فوق الحمم', dur: 2.5, init: W('w6'), frame: async (p, t, i) => { await orbit(-0.01)(p); await tap('Space', 0.8, 0.1)(p, t, i); } },
    // ⛈️ 54: السفينة وقت ذروة العاصفة (مطر أكثر، بحر أعلى، ضباب) — والموجة جاية
    { cap: 'تسلّل وسط العاصفة ⛈️', dur: 2.6, init: W('w7', async (p) => { await p.evaluate(() => { __G.level.storm2.t = 84; __G.tp(-8, 0.2, 58, 0); }); await p.waitForTimeout(1500); await hold('KeyW')(p); }), frame: orbit(0.004) },
    { cap: 'مدينة النيون بالليل', dur: 2.4, init: W('w8'), frame: orbit(-0.008) },
    { cap: '٤٩ متسابق… مين يبقى؟', dur: 2.8, init: W('w13'), frame: orbit(0.012) },
  ],
};
