#!/usr/bin/env node
// 🎬 صانع الفيديو التعريفي (١٥ ثانية تقريباً) لكل لعبة — مصوّر من داخل اللعبة نفسها
// الاستعمال:  node tools/trailer/make.js ninja-worlds   (أو: all)
//   --only 2   يصوّر لقطة وحدة بس (للتجربة) ويحفظ صورها بدون فيديو
// يحتاج: Playwright + ffmpeg. يشغّل سيرفر صغير بنفسه، ويوقف وقت الصفحة (page.clock)
// ويقدّمه فريم فريم، عشان الفيديو يطلع بسرعة اللعبة الحقيقية حتى لو الجهاز بطيء.
// الناتج: assets/trailers/<id>.mp4 + assets/trailers/<id>.webp (صورة الغلاف)
const fs = require('fs'), path = require('path'), http = require('http'), os = require('os');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '../..');
const OUT = path.join(ROOT, 'assets/trailers');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.mp4': 'video/mp4', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };

function serve() {
  return new Promise((res) => {
    const s = http.createServer((q, r) => {
      let f = decodeURIComponent(q.url.split('?')[0]); if (f.endsWith('/')) f += 'index.html';
      const fp = path.join(ROOT, path.normalize(f));
      if (!fp.startsWith(ROOT) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) { r.writeHead(404); return r.end(); }
      r.writeHead(200, { 'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream' }); fs.createReadStream(fp).pipe(r);
    });
    s.listen(0, '127.0.0.1', () => res(s));
  });
}

// ✍️ الجملة اللي تطلع تحت (نص عربي يرسمه المتصفح نفسه عشان الحروف تتصل صح)
const CAP_CSS = `@import url('https://fonts.googleapis.com/css2?family=Changa:wght@700;800&display=block');
#__trcap{position:fixed;left:0;right:0;bottom:7%;z-index:2147483647;display:flex;justify-content:center;pointer-events:none;direction:rtl}
#__trcap b{font:800 40px/1.2 Changa,system-ui,sans-serif;color:#fff;padding:8px 26px 12px;border-radius:16px;background:linear-gradient(90deg,rgba(5,6,11,.15),rgba(5,6,11,.62),rgba(5,6,11,.15));text-shadow:0 4px 18px rgba(0,0,0,.8);box-shadow:inset 0 -4px 0 var(--tracc,#8b5cf6)}
#__trvig{position:fixed;inset:0;z-index:2147483646;pointer-events:none;background:radial-gradient(90% 90% at 50% 45%,transparent 55%,rgba(0,0,0,.45))}`;

async function capCaption(p, text, acc) {
  await p.addStyleTag({ content: CAP_CSS });
  await p.evaluate(([text, acc]) => {
    const d = document.createElement('div'); d.id = '__trcap'; d.innerHTML = '<b></b>'; d.firstChild.textContent = text; d.style.setProperty('--tracc', acc);
    const v = document.createElement('div'); v.id = '__trvig'; document.body.append(v, d);
    window.__trSet = (k) => { const b = d.firstChild; b.style.opacity = k; b.style.transform = `translateX(${(1 - k) * -40}px)`; b.style.filter = `blur(${(1 - k) * 6}px)`; };
    window.__trSet(0);
  }, [text, acc]);
}

const ease = (v) => 1 - Math.pow(1 - Math.max(0, Math.min(1, v)), 3);

async function main() {
  const args = process.argv.slice(2), only = args.includes('--only') ? +args[args.indexOf('--only') + 1] : -1;
  let ids = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--only');
  if (!ids.length || ids[0] === 'all') ids = fs.readdirSync(__dirname).filter((f) => f.endsWith('.js') && !['make.js', 'sound.js'].includes(f)).map((f) => f.slice(0, -3));
  const srv = await serve(), base = `http://127.0.0.1:${srv.address().port}/`;
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  fs.mkdirSync(OUT, { recursive: true });
  for (const id of ids) {
    const S = require(path.join(__dirname, id + '.js')), fps = S.fps || 24, vp = S.viewport || { width: 960, height: 540 };
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'trailer-' + id + '-')), segs = [];
    console.log(`🎬 ${id}: ${S.shots.length} لقطات → ${tmp}`);
    const card = async (mode, dur) => {
      const ctx = await browser.newContext({ viewport: vp }), p = await ctx.newPage();
      const q = new URLSearchParams({ mode, name: S.name, tag: S.tag, ico: S.ico || '', acc: S.acc || '#8b5cf6', bg: S.bg ? base + S.bg : '' });
      await p.goto(base + 'tools/trailer/card.html?' + q); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
      const dir = path.join(tmp, mode); fs.mkdirSync(dir);
      const n = Math.round(dur * fps); for (let i = 0; i < n; i++) { await p.evaluate((t) => setT(t), i / fps); await p.screenshot({ path: path.join(dir, String(i).padStart(4, '0') + '.jpg'), quality: 92 }); }
      await ctx.close(); return { dir, n };
    };
    if (only < 0) segs.push(await card('intro', S.introDur || 1.8));
    for (let k = 0; k < S.shots.length; k++) {
      if (only >= 0 && k !== only) continue;
      const sh = S.shots[k], t0 = Date.now();
      const ctx = await browser.newContext({ viewport: vp, ...(S.context || {}) });
      if (S.initScript) await ctx.addInitScript(S.initScript);
      if (sh.initScript) await ctx.addInitScript(sh.initScript, sh.initArg);
      const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
      // clockFirst: الوقت مزيّف من أول ما تفتح الصفحة (لألعاب تحسب الخطوة من وقت قديم وتطلع سالبة)
      // ⏸️ install وحده يخلّي الوقت يمشي طبيعي فوق runFor (الفيديو يطلع أسرع من الحقيقة) — لازم نوقفه: الوقت يمشي بـ runFor بس
      // الجهاز البطيء ممكن يتأخر أكثر من الهامش فيطلع «Cannot fast-forward to the past» — نعيد بهامش أكبر
      const freeze = async () => {
        await p.clock.install();
        for (const m of [400, 1500, 4000]) { try { await p.clock.pauseAt((await p.evaluate(() => Date.now())) + m); return; } catch (e) { if (m === 4000) throw e; } }
      };
      if (sh.clockFirst) await freeze();
      const wait = sh.clockFirst ? (ms) => p.clock.runFor(ms) : (ms) => p.waitForTimeout(ms);
      await p.goto(base + (sh.url || S.url), { waitUntil: 'load' });
      if (sh.init) await sh.init(p, wait);
      const hide = [S.hide, sh.hide].filter(Boolean).join('\n'); if (hide) await p.addStyleTag({ content: hide });
      await capCaption(p, sh.cap || '', S.acc || '#8b5cf6');
      await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(200);
      if (!sh.clockFirst) await freeze(); // ⏱️ من هنا الوقت بيدنا
      if (sh.warm) await p.clock.runFor(sh.warm * 1000);
      const dir = path.join(tmp, 'shot' + k); fs.mkdirSync(dir);
      const n = Math.round(sh.dur * fps);
      for (let i = 0; i < n; i++) {
        const t = i / fps;
        if (sh.frame) await sh.frame(p, t, i);
        const k2 = Math.min(ease((t - 0.25) / 0.45), ease((sh.dur - 0.2 - t) / 0.35));
        await p.evaluate((k) => window.__trSet && window.__trSet(k), k2);
        await p.clock.runFor(1000 / fps);
        // حركات CSS تمشي على الوقت الحقيقي مو وقتنا — نوقفها ونحطها على وقتنا بالضبط
        await p.evaluate(() => { const now = performance.now(); for (const a of document.getAnimations()) { if (a.__t0 == null) { a.__t0 = now - (a.currentTime || 0); a.pause(); } a.currentTime = now - a.__t0; } }).catch(() => {});
        await p.screenshot({ path: path.join(dir, String(i).padStart(4, '0') + '.jpg'), quality: 90 });
      }
      console.log(`   لقطة ${k} «${sh.cap}» ${n} فريم في ${Math.round((Date.now() - t0) / 1000)} ث${errs.length ? ' ⚠️ ' + errs.slice(0, 2).join(' | ') : ''}`);
      await ctx.close(); segs.push({ dir, n });
    }
    if (only >= 0) { console.log('   (تجربة لقطة وحدة) الصور في', segs[0].dir); continue; }
    segs.push(await card('outro', S.outroDur || 2.2));

    // 🎞️ نجمع اللقطات بانتقال ناعم (xfade) — الصوت يتألّف بعدين (sound.js) على نفس القصّات
    const X = 0.35, inputs = [], parts = [];
    segs.forEach((s) => inputs.push('-framerate', String(fps), '-i', path.join(s.dir, '%04d.jpg')));
    let last = '[0:v]', off = segs[0].n / fps - X;
    for (let i = 1; i < segs.length; i++) {
      const o = i === segs.length - 1 ? '[v]' : `[x${i}]`;
      parts.push(`${last}[${i}:v]xfade=transition=${i === 1 || i === segs.length - 1 ? 'fade' : (S.wipe || 'smoothleft')}:duration=${X}:offset=${off.toFixed(3)}${o}`);
      last = o; off += segs[i].n / fps - X;
    }
    const mp4 = path.join(OUT, id + '.mp4');
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', parts.join(';') + ';[v]format=yuv420p[o]', '-map', '[o]', '-c:v', 'libx264', '-preset', 'slow', '-crf', String(S.crf || 27), '-profile:v', 'high', '-movflags', '+faststart', '-an', mp4]);
    const pf = S.posterShot != null ? S.posterShot + 1 : 1, ps = segs[pf]; // أول لقطة بعد البطاقة
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(ps.dir, String(Math.floor(ps.n / 2)).padStart(4, '0') + '.jpg'), '-quality', '80', path.join(OUT, id + '.webp')]);
    const dur = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', mp4]).toString().trim();
    console.log(`✅ ${mp4}  ${(+dur).toFixed(1)} ث  ${(fs.statSync(mp4).size / 1048576).toFixed(2)} MB`);
    if (!args.includes('--mute')) await require('./sound.js').soundFor(id, browser); /* 🔊 موسيقى مضبوطة على القصّات */
    if (!args.includes('--keep')) fs.rmSync(tmp, { recursive: true, force: true });
  }
  await browser.close(); srv.close();
}
main().catch((e) => { console.error(e); process.exit(1); });
