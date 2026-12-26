# أدوات لعبة «رحّال» (apps/saeq-albatal)

ملف اللعبة الأصلي يجي من عبدالله، وعليه تعديلات من عندنا. إذا وصلت نسخة جديدة من اللعبة:

1. خذ كل شي من سطر `<script src="../portal-sdk.js"></script>` لين `</body>` من الملف الحالي
   (ربط البوابة + وضع النوم + الإصدارات + زر ✈️) وحطّه قبل `</body>` في النسخة الجديدة،
   وأضف سطر `window.__onGameResult` داخل `showResult` بعد `if(isBest)store.set(o.bestKey,lastScore);`.
2. `python3 tools/saeq_gfx_patch.py apps/saeq-albatal/index.html` — السماء والبحر وأشعة الشمس والجودة الفائقة.
3. `python3 tools/rahhal_cars_patch.py apps/saeq-albatal/index.html` — السيارات الجديدة والزحمة.
4. تعديلات يدوية (إذا ما كانت موجودة في النسخة الجديدة): القيادة الناعمة (`autopilot`)، طبقة سماء
   الخيال الناعمة في `render3D`، واسم «رحّال».

عالم السماء ملف مستقل: `apps/saeq-albatal/flight.html` (three.js في `lib/`).

# 🎬 مقاطع روقان للتلفزيون (`tools/rawqan-video/`)

كل مشهد حي في روقان له نسخة فيديو 4K جاهزة، لأن كرت الشاشة بالتلفزيون ضعيف وقطعة الفيديو فيه قوية.
لو غيّرت رسم مشهد في `rawqan/live.js`، ارسمه من جديد:

1. `python3 -m http.server 8080` من جذر الريبو.
2. `bash tools/rawqan-video/build.sh moon` (أو بدون اسم = كل المشاهد). يكمّل من وين وقف.
3. زِد `VID_V` في `rawqan/live.js` عشان المتصفحات تحمّل النسخة الجديدة.

`seam.py` يتأكد إن الحلقة ما فيها قفزة (الفرق بين آخر صورة وأول صورة لازم يكون مثل أي صورتين ورا بعض).
