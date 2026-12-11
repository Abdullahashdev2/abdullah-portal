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
/* 🏮 وادي الفصول: الفانوس جاهز وكل الفصول متعلّمة (المشهد نفسه يبدأ مع أول فريم مصوّر) */
const valley = (fn) => W('w15', async (p) => { await p.evaluate(() => { const X = __G.level.w15; X.takeLantern(); for (const k of ['rain', 'sun', 'frost', 'wind']) X.W.got[k] = true; }); if (fn) await fn(p); });
const orbit = (speed) => async (p) => { await p.evaluate((s) => { __G.cam.yaw += s; }, speed); };

module.exports = {
  id: 'ninja-worlds', name: 'عالم العوالم', tag: 'عوالم كثيرة… ولعبة وحدة', ico: '🌌', acc: '#8b8cf6',
  bg: 'assets/covers/ninja-worlds.webp', url: 'apps/ninja-worlds/',
  initScript: () => { try { for (const k of ['nw_guides_off', 'nw_dojo', 'nw_vtrain']) localStorage.setItem(k, '1'); } catch (e) {} },
  // كل شي فوق اللعبة يختفي (الأزرار والأشرطة) — يبقى المنظر والجملة بس
  hide: 'body > :not(#gl):not(#__trcap):not(#__trvig){display:none!important}',
  shots: [
    { cap: '١٥ عالم… من بوابة وحدة', dur: 2.6, init: W('hub'), frame: orbit(0.014) },
    // 🏮 56: المطر بيدك — النبتة تكبر وترفع البطل
    { cap: 'الطقس بيدك… 🌧️ والنبتة تكبر', dur: 2.9, init: valley(async (p) => { await p.evaluate(() => { __G.tp(0, 0.4, 29.4, Math.PI * 0.85); __G.cam.want = __G.cam.dist = 7.6; /* علامة 🌧️ فوق النبتة تغطي البطل باللقطة — نصغّرها */ __G.scene.traverse((o) => { if (o.isSprite && o.userData.base != null && Math.abs(o.position.x) < 0.5 && Math.abs(o.position.z - 29.4) < 0.5) o.scale.setScalar(0.001); }); }); await p.waitForTimeout(1500); }),
      frame: async (p, t, i) => { if (i === 0) await p.evaluate(() => __G.level.w15.W.mode = 'rain'); await orbit(0.012)(p); } },
    // 🌈 شجرة الفصول تصحى: ٣ زهور مضوية، والريح تكمّل الرابعة ← الألوان ترجع
    { cap: 'رجّع الألوان للوادي 🌈', dur: 3.3, init: valley(async (p) => { await p.evaluate(() => { const X = __G.level.w15; for (const k of ['rain', 'sun', 'frost']) { const r = X.tree.buds[k]; r.k = 1; r.set(1, 0, 1); } X.tree.buds.wind.k = 0.55; __G.tp(5.2, 11.9, 191, -Math.PI / 2); __G.cam.want = __G.cam.dist = 8.5; __G.cam.pitch = 0.16; X.W.got = { wind: true }; /* الوادي رمادي قبل ما تصحى الشجرة */ }); await p.waitForTimeout(1500); }),
      frame: async (p, t, i) => { if (i === 0) await p.evaluate(() => __G.level.w15.W.mode = 'wind'); await orbit(0.006)(p); } },
    // 🕳️ العالم المخفي: الطيحة الكبيرة من فتحة الساحة (المشهد يبدأ مع أول فريم مصوّر عشان الوقت يكون بيدنا)
    { cap: 'وتحت الساحة… عالم مخفي 🕳️', dur: 3.9, init: W('hub'), frame: async (p, t, i) => { if (i === 0) await p.evaluate(() => __G.load('w14', 'hub')); } },
    { cap: 'اقفز فوق الحمم', dur: 2.5, init: W('w6'), frame: async (p, t, i) => { await orbit(-0.01)(p); await tap('Space', 0.8, 0.1)(p, t, i); } },
    // ⛈️ 54: السفينة وقت ذروة العاصفة (مطر أكثر، بحر أعلى، ضباب) — والموجة جاية
    { cap: 'تسلّل وسط العاصفة ⛈️', dur: 2.6, init: W('w7', async (p) => { await p.evaluate(() => { __G.level.storm2.t = 84; __G.tp(-8, 0.2, 58, 0); }); await p.waitForTimeout(1500); await hold('KeyW')(p); }), frame: orbit(0.004) },
    { cap: '٤٩ متسابق… مين يبقى؟', dur: 2.8, init: W('w13'), frame: orbit(0.012) },
  ],
};
