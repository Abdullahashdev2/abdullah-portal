// تطبيق النينجا: الشبكة أولاً (التحديثات تنزل فوراً)، والنسخة المحفوظة احتياط لو ما فيه نت
const C = 'ninja-v1';
self.addEventListener('install', (e) => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(caches.open(C).then((c) => c.keys().then((ks) => Promise.all(ks.filter((q) => /\/apps\/ninja-worlds\/(lounge[^/]*|models\/people\/)/.test(new URL(q.url).pathname)).map((q) => c.delete(q))))).catch(() => {}).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const r = e.request; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  /* ملفات خاصة يعطيها السيرفر بصلاحية بس: ما نحفظها هنا، عشان تبقى الصلاحية تنفحص كل مرة */
  if (/\/apps\/ninja-worlds\/(lounge[^/]*|models\/people\/)/.test(new URL(r.url).pathname)) return;
  // 🧍 الشخصيات والأصوات ملفات ثقيلة وما تتغير: من الذاكرة أول (تنزل مرة وحدة بس) — أخف على النت والجهاز
  if (/\/(models|sfx)\//.test(new URL(r.url).pathname)) { e.respondWith(caches.open(C).then((c) => c.match(r).then((m) => m || fetch(r).then((res) => { if (res.ok) c.put(r, res.clone()); return res; })))); return; }
  e.respondWith(fetch(r).then((res) => { if (res.ok) { const cp = res.clone(); caches.open(C).then((c) => c.put(r, cp)).catch(() => {}); } return res; })
    .catch(() => caches.match(r, { ignoreSearch: true }).then((m) => m || caches.match('./index.html'))));
});
