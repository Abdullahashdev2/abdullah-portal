/* 📴 البوابة بدون نت: الشبكة أولاً (التحديثات تنزل فوراً لما فيه نت)، ولو ما فيه نت نعرض آخر نسخة محفوظة.
   نحفظ بس ملفات الموقع الثابتة (صفحات، سكربتات، تنسيق، صور، خطوط). ما نحفظ: /api (بيانات حساب)، /docs (للمالك بس)،
   الفيديوهات الكبيرة، وعالم النينجا (له حافظته الخاصة). */
const C = 'portal-v1';
const SKIP = /^\/(api|docs)\/|^\/apps\/ninja-worlds\/|\.(mp4|webm|zip|mp3|ogg|wav)$/i;
const OK = /\/$|\.(html|js|mjs|css|json|webmanifest|webp|png|jpg|jpeg|svg|ico|woff2?|ttf|glb|gltf|hdr|bin)$/i;
/* أول تثبيت: نحفظ الصفحة الرئيسية وملفاتها (نقرأ أسماءها من الصفحة نفسها، فما تحتاج تحديث يدوي) */
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(C).then(async (c) => {
  const r = await fetch('/', { cache: 'reload' }); if (!r.ok) return; const html = await r.clone().text(); await c.put('/', r);
  const urls = [...html.matchAll(/(?:src|href)="([^"#:]+)"/g)].map((m) => new URL(m[1], location.origin).pathname + new URL(m[1], location.origin).search).filter((u) => OK.test(u.split('?')[0]) && !SKIP.test(u.split('?')[0]));
  await Promise.allSettled(urls.map((u) => fetch(u, { cache: 'reload' }).then((x) => x.ok && c.put(u, x))));
}).catch(() => {})); });
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const r = e.request; if (r.method !== 'GET' || r.headers.has('range')) return;
  const u = new URL(r.url); if (u.origin !== location.origin || SKIP.test(u.pathname) || !(OK.test(u.pathname) || r.mode === 'navigate')) return;
  e.respondWith(fetch(r).then((res) => { if (res.ok && res.type === 'basic') { const cp = res.clone(); caches.open(C).then((c) => c.put(r, cp)).catch(() => {}); } return res; })
    .catch(() => caches.match(r).then((m) => m || caches.match(r, { ignoreSearch: true })).then((m) => m || (r.mode === 'navigate' ? caches.match('/') : Response.error()))));
});
