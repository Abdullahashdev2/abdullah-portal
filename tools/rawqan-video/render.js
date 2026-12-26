// 🎬 يرسم مشهد روقان بدقة 4K صور JPEG: node render.js <id> <frames> <T0> <fps> <outdir> (السيرفر: python3 -m http.server 8080 من جذر الريبو)
const { chromium } = require('playwright'); const fs = require('fs');
const [id, N, T0, FPS, OUT] = [process.argv[2], +process.argv[3], +process.argv[4], +process.argv[5], process.argv[6] || 'frames'];
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 3840, height: 2160 }, deviceScaleFactor: 1 })).newPage();
  await p.goto('http://127.0.0.1:8080/rawqan/', { waitUntil: 'load' });
  await p.evaluate(async () => { window.__m = await import('/rawqan/live.js'); });
  const dir = `${OUT}/${id}`; fs.mkdirSync(dir, { recursive: true }); const t0 = Date.now();
  for (let i = 0; i < N; i++) {
    const f = `${dir}/f${String(i).padStart(4, '0')}.jpg`; if (fs.existsSync(f)) continue;
    const d = await p.evaluate(([id, t]) => window.__m.__frame(id, t, '4k').toDataURL('image/jpeg', 0.97), [id, T0 + i / FPS]);
    fs.writeFileSync(f + '.tmp', Buffer.from(d.split(',')[1], 'base64')); fs.renameSync(f + '.tmp', f);
    if (i % 90 === 0) console.log(id, i, Math.round((Date.now() - t0) / 1000) + 's');
  }
  console.log(id, 'frames done', Math.round((Date.now() - t0) / 1000) + 's'); await b.close();
})().catch((e) => { console.error('FAIL', id, e.message); process.exit(1); });
