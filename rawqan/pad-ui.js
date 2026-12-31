/* 🎮 يد التحكم بروقان: وش الشاشة المفتوحة، وكيف ترجع منها. التنقّل نفسه من apps/shared/pad.js (window.Pad) */
(function () {
  'use strict';
  var q = function (s) { return document.querySelector(s); }, on = function (s) { var e = q(s); return e && e.classList.contains('on') ? e : null; };
  /* الأعلى أول */
  function top() { return q('.cineF') || on('#live') || on('#breath') || on('#night') || on('#shield') || on('#sheet') || on('#player') || null; }
  function k(n) { var b = q('#live .lb [data-k="' + n + '"]'); if (b) b.click(); }
  function tabs(d) { var b = [].slice.call(document.querySelectorAll('#tabs button')), i = b.findIndex(function (x) { return x.classList.contains('on'); }); if (b.length) b[(i + d + b.length) % b.length].click(); settle(0); }
  /* الصفحة الجديدة تنرسم بعد لحظة: التركيز ينتظرها ويدخل فيها بدل ما يعلق بالشريط اللي فوق */
  function settle(n) { setTimeout(function () { var v = q('.view.on'), f = window.Pad.focused; if (top() || !v || (f && v.contains(f))) return; if (v.querySelector('button')) window.Pad.refocus(); if (n < 12) settle(n + 1); }, 60); }
  function live(n) {
    var L = q('#live'), ui = L.classList.contains('ui'), g = L.querySelector('.gate'); if (g && !g.hidden && g.getClientRects().length && getComputedStyle(g).opacity > 0.1 && n === 'a') { (g.querySelector('button') || g).click(); return true; }
    if (n === 'x') { k('snd'); return true; } if (n === 'y') { k('atmo'); return true; } if (n === 'lb') { k('prev'); return true; } if (n === 'rb') { k('next'); return true; }
    if (ui) return false;
    if (n === 'left') k('next'); else if (n === 'right') k('prev'); else if (n === 'a' || n === 'up' || n === 'down' || n === 'start') L.click(); else return false; return true;
  }
  window.PadUI = {
    title: 'أزرار يدك بروقان',
    scope: function () { return top() || document.body; },
    first: function (r) { return r === document.body ? q('.view.on #moments button') || q('.view.on #lives button, .view.on #lives [role=button]') || q('.view.on #tiles button, .view.on #tiles [role=button]') || q('.view.on #sleepGo') || q('.view.on button') : r.id === 'player' ? q('#orb') : r.id === 'live' ? q('#live .lb [data-k="snd"]') : r.id === 'night' ? q('#nPP') : null; },
    onMove: function () { var L = on('#live'); if (L) L.dispatchEvent(new PointerEvent('pointermove', { pointerType: 'mouse' })); },
    hot: function (n) {
      var t = top(); if (t && t.id === 'live') return live(n);
      /* شاشة النوم: أول ضغطة تطلّع الأزرار بس */
      if (t && t.id === 'night' && !t.classList.contains('peek') && n !== 'b' && n !== 'x') { t.click(); return true; }
      if (n === 'x' && !(t && t.classList.contains('cineF'))) { var p = q('#miniPP'); if (p) p.click(); return true; }
      if (t) return false;
      if (n === 'lb' || n === 'rb') { tabs(n === 'rb' ? 1 : -1); window.Pad.refocus(); return true; }
      if (n === 'start') { q('#gearB').click(); return true; }
      return false;
    },
    back: function () {
      var t = top(); if (!t) { var a = q('#tabs button.on'), f = q('#tabs button'); if (a && f && a !== f) { f.click(); window.Pad.refocus(); settle(0); return; } return false; }
      if (t.classList.contains('cineF')) { t.querySelector('.ib').click(); return; }
      if (t.id === 'live') { if (t.querySelector('.atmo.on')) k('atmo'); else k('x'); return; }
      var x = { breath: '#bStop', night: '#nBack', shield: '#shX', sheet: '#sheetBg', player: '#playerX' }[t.id]; if (x) q(x).click();
    },
    keys: function () {
      var t = top(); if (t && t.id === 'live') return [['LB RB', 'المشهد اللي قبل واللي بعد'], ['X', 'الصوت'], ['Y', 'جوّك: الدفا والإضاءة'], ['A', 'الأزرار'], ['B', 'خروج']];
      return [['L ✚', 'تنقّل'], ['A', 'اختيار'], ['X', 'شغّل أو وقّف الصوت'], ['LB RB', 'الصفحات'], ['R', 'تنزيل الصفحة'], ['☰', 'الإعدادات'], ['B', 'رجوع']];
    }
  };
})();
