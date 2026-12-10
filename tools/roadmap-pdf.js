// 📄 يطلع docs/roadmap-all-games.pdf من الصفحة (لازم السيرفر شغّال: python3 -m http.server 8080 من جذر المشروع)
//   node tools/roadmap-pdf.js
// الصور تتحوّل JPEG قبل الطباعة: Chrome يحط webp بدون ضغط، والملف وصل ٣٢ ميغا وكسر النشر (حد Cloudflare ٢٥ ميغا)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('http://localhost:8080/docs/roadmap-all-games.html', { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready);
  await p.evaluate(async () => {
    for (const im of [...document.images]) {
      if (!im.complete) await new Promise((r) => { im.onload = im.onerror = r; });
      if (!im.naturalWidth) continue;
      const k = Math.min(1, 900 / im.naturalWidth), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
      const u = c.toDataURL('image/jpeg', 0.82); await new Promise((r) => { im.onload = im.onerror = r; im.src = u; });
    }
  });
  await p.pdf({ path: 'docs/roadmap-all-games.pdf', format: 'A4', printBackground: true });
  await b.close();
  console.log('✅ docs/roadmap-all-games.pdf ' + (require('fs').statSync('docs/roadmap-all-games.pdf').size / 1048576).toFixed(1) + ' MB');
})();
