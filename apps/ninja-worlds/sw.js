// تطبيق النينجا: الشبكة أولاً (التحديثات تنزل فوراً)، والنسخة المحفوظة احتياط لو ما فيه نت
const C = 'ninja-v1';
self.addEventListener('install', (e) => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const r = e.request; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  // 🧍 الشخصيات والأصوات ملفات ثقيلة وما تتغير: من الذاكرة أول (تنزل مرة وحدة بس) — أخف على النت والجهاز
  if (/\/(models|sfx)\//.test(new URL(r.url).pathname)) { e.respondWith(caches.open(C).then((c) => c.match(r).then((m) => m || fetch(r).then((res) => { if (res.ok) c.put(r, res.clone()); return res; })))); return; }
  e.respondWith(fetch(r).then((res) => { if (res.ok) { const cp = res.clone(); caches.open(C).then((c) => c.put(r, cp)).catch(() => {}); } return res; })
    .catch(() => caches.match(r, { ignoreSearch: true }).then((m) => m || caches.match('./index.html'))));
});
