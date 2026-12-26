/* 📺 واجهة التلفزيون صارت صفحة خفيفة لحالها: /tv/ (ما تحمّل البوابة الثقيلة ولا التغبيش، وكل تطبيق ينفتح منها بوضع التلفزيون).
   هنا بس الجسر: زر «وضع التلفزيون» بالبوابة، والرابط القديم ?tv=1، يودّونك لها.
   ما تشتغل إلا لما الشخص يضغط زرها (أو يفتح رابطها)، وما تنحفظ: فتح البوابة العادي يرجع للواجهة العادية دايماً (طلب عبدالله). */
(function () {
  try { localStorage.removeItem('portal:tvhome'); } catch (e) {}
  var go = function () { location.href = '/tv/'; };
  if (/[?&]tv=1\b/.test(location.search)) { location.replace('/tv/'); return; }
  /* فتحت البوابة العادية: نشيل علامة «من التلفزيون» من التبويب، عشان روقان والألعاب ترجع لشكلها العادي */
  try { sessionStorage.removeItem('midar_tv'); } catch (e) {}
  window.PortalTVHome = { on: go, off: function () {} };
})();
