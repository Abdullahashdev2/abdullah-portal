/* 🎮 صفحة «يدي»: توصيل، فحص، ضبط، وأزرار كل لعبة. المحرّك نفسه بـ apps/shared/pad.js (window.Pad) */
(function () {
  'use strict';
  var P = window.Pad, $ = function (s) { return document.querySelector(s); }, AR = function (n) { return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; }); };
  if (!P) { $('#stT').textContent = 'حدّث الصفحة'; return; }
  document.querySelectorAll('[data-g]').forEach(function (e) { e.innerHTML = P.glyph(e.dataset.g); });
  var tv = false; try { tv = sessionStorage.getItem('midar_tv') === '1'; } catch (e) { /* */ } if (tv) $('#back').href = '/tv/';

  /* ---------- التبويبات ---------- */
  function tab(t) { document.querySelectorAll('nav [data-tab]').forEach(function (b) { b.classList.toggle('on', b.dataset.tab === t); b.setAttribute('aria-selected', b.dataset.tab === t); }); document.querySelectorAll('[data-s]').forEach(function (s) { s.hidden = s.dataset.s !== t; }); }
  document.querySelectorAll('nav [data-tab]').forEach(function (b) { b.onclick = function () { tab(b.dataset.tab); }; });

  /* ---------- الرسمة الحيّة ---------- */
  var cv = $('#cv'), c = cv.getContext('2d'), on = [], was = null, seen = {}, busy = null, sig = '';
  function loop() {
    requestAnimationFrame(loop); if (document.hidden) return; var g = P.live(), i;
    if (!!g !== was) { was = !!g; $('#st').classList.toggle('on', was); $('#stT').textContent = was ? 'واصلة وتشتغل' : 'مو واصلة'; if (was && !$('nav .on').dataset.auto) { $('nav .on').dataset.auto = 1; if ($('nav .on').dataset.tab === 'con') tab('try'); } if (!was) $('#picT').textContent = 'اضغط أي زر بيدك ويضوي هنا'; }
    var s = ''; for (i = 0; i < 17; i++) { on[i] = !!(g && g.buttons[i].pressed); s += on[i] ? 1 : 0; } if (g) s += g.axes.map(function (v) { return v.toFixed(2); }).join() + g.buttons[6].value.toFixed(2) + g.buttons[7].value.toFixed(2);
    if (busy && g) busy(g); if (s === sig) return; sig = s;
    c.clearRect(0, 0, 1086, 840); P.draw(c, 0, 0, 1086, { on: on, ax: g ? g.axes : null, lt: g ? g.buttons[6].value : 0, rt: g ? g.buttons[7].value : 0 });
    if (g) { var n = []; for (i = 0; i < 17; i++) if (on[i]) n.push(P.names[i]); if (n.length) $('#picT').textContent = n.join(' + '); }
  }

  /* ---------- الفحص: كل زر مرة ---------- */
  var NEED = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], un = null, endT = 0, holdB = 0;
  function miss() { var m = NEED.filter(function (i) { return !seen[i]; }).map(function (i) { return P.names[i]; }); if (!seen.l) m.push('العصا اليسار'); if (!seen.r) m.push('العصا اليمين'); return m; }
  function stop(done) { if (un) { un(); un = null; } busy = null; $('#tst').textContent = 'أعد الفحص'; var m = miss(), M = $('#tstM'); M.classList.toggle('ok', !m.length); M.textContent = !m.length ? '✅ كل الأزرار تشتغل' : done ? 'ما وصلنا: ' + m.join('، ') : ''; if (!m.length) P.rumble(0.4, 0.8, 200); }
  $('#tst').onclick = function () {
    if (un) { stop(true); return; } if (!P.on) { $('#tstM').textContent = 'وصّل اليد أول'; return; } seen = {}; un = P.layer({ off: function () { return true; }, help: false, home: false }); $('#tst').textContent = 'خلّصت'; endT = performance.now(); holdB = 0;
    busy = function (g) { var i, t = performance.now(), any = false; for (i = 0; i < 16; i++) if (g.buttons[i].pressed && t - endT > 400) { if (!seen[i]) any = true; seen[i] = 1; } if (Math.abs(g.axes[0]) + Math.abs(g.axes[1]) > 0.8) { any = any || !seen.l; seen.l = 1; } if (Math.abs(g.axes[2]) + Math.abs(g.axes[3]) > 0.8) { any = any || !seen.r; seen.r = 1; }
      if (any) { P.rumble(0.05, 0.3, 30); endT = Math.min(endT, t - 401); } var m = miss(); $('#tstM').textContent = 'باقي ' + AR(m.length) + ': ' + m.slice(0, 5).join('، ') + (m.length > 5 ? '…' : ''); if (!m.length) { stop(true); return; }
      holdB = g.buttons[1].pressed ? holdB || t : 0; if (holdB && t - holdB > 1200) stop(true); };
    $('#tstP').textContent = 'اضغط كل زر مرة وحرّك العصاتين. تبي توقف؟ اضغط B مطوّل.';
  };

  /* ---------- الاهتزاز ---------- */
  $('#rum').onclick = function () { var g = P.live(), a = g && (g.vibrationActuator || (g.hapticActuators && g.hapticActuators[0])), M = $('#rumM'); M.classList.remove('ok'); if (!g) { M.textContent = 'وصّل اليد أول'; return; } if (!P.cfg.rum) { M.textContent = 'القوة على صفر. ارفعها'; return; } if (!a) { M.textContent = 'متصفح هالجهاز ما يهز اليد. اللعب ما يتأثر'; return; } var u = P.using; P.using = true; P.rumble(1, 1, 450); P.using = u; M.classList.add('ok'); M.textContent = 'أرسلنا الاهتزاز. حسّيت فيه؟'; };

  /* ---------- الضبط ---------- */
  function paint() {
    var k = P.cfg; $('#iR').value = k.rum; $('#oR').textContent = AR(Math.round(k.rum * 100)) + '٪'; $('#iS').value = k.sens; $('#oS').textContent = AR(Math.round(k.sens * 100)) + '٪'; $('#iD').value = k.dead; $('#oD').textContent = AR(Math.round(k.dead * 100)) + '٪';
    $('#inv').textContent = 'فوق وتحت معكوس: ' + (k.invY ? 'إيه' : 'لا'); $('#swap').textContent = 'بدّل A مع B: ' + (k.swap ? 'إيه' : 'لا');
  }
  $('#iR').oninput = function () { P.setCfg({ rum: +this.value }); paint(); }; $('#iR').onchange = function () { P.rumble(1, 1, 200); }; $('#iS').oninput = function () { P.setCfg({ sens: +this.value }); paint(); }; $('#iD').oninput = function () { P.setCfg({ dead: +this.value }); paint(); };
  $('#inv').onclick = function () { P.setCfg({ invY: !P.cfg.invY }); paint(); }; $('#swap').onclick = function () { P.setCfg({ swap: !P.cfg.swap }); paint(); };
  var note = function (id, t, ok) { var M = $(id); M.textContent = t; M.classList.toggle('ok', !!ok); };
  /* المنطقة الميتة: نقيس العصا وهي مرتاحة ونزيد شوي */
  $('#auto').onclick = function () { if (!P.on) { note('#setM', 'وصّل اليد أول'); return; } note('#setM', 'اترك العصاتين ٣ ثواني…'); var mx = 0, t0 = performance.now(); setTimeout(function f() { var g = P.raw(), t = performance.now() - t0; if (g && t > 900) mx = Math.max(mx, Math.hypot(g.axes[0] || 0, g.axes[1] || 0), Math.hypot(g.axes[2] || 0, g.axes[3] || 0)); if (t < 3000) { setTimeout(f, 30); return; } if (mx > 0.25) { note('#setM', 'العصا كانت تتحرك. أعدها بدون لمس'); return; } P.setCfg({ dead: Math.max(0.06, Math.round((mx + 0.04) * 50) / 50) }); paint(); note('#setM', 'تمام: ' + AR(Math.round(P.cfg.dead * 100)) + '٪', 1); }, 30); };
  $('#trg').onclick = function () { var g0 = P.raw(); if (!g0) { note('#trgM', 'وصّل اليد أول'); return; } note('#trgM', 'اضغط الزنادين للآخر واتركهم…'); var mx = [0, 0], t0 = performance.now(), o = JSON.parse(JSON.stringify(P.cfg.tmax || {})); delete o[g0.id]; P.setCfg({ tmax: o }); setTimeout(function f() { var g = P.live(); if (g) { mx[0] = Math.max(mx[0], g.buttons[6].value); mx[1] = Math.max(mx[1], g.buttons[7].value); } if (performance.now() - t0 < 4500) { setTimeout(f, 16); return; } if (mx[0] < 0.15 || mx[1] < 0.15) { note('#trgM', 'ما وصلنا ضغط من ' + (mx[0] < 0.15 ? 'LT' : 'RT') + '. أعدها'); return; } o[g0.id] = [Math.min(1, mx[0] * 0.97), Math.min(1, mx[1] * 0.97)]; P.setCfg({ tmax: o }); note('#trgM', 'تمام، الزناد يوصل للآخر', 1); }, 16); };
  $('#reset').onclick = function () { P.setCfg({ dead: 0.1, sens: 1, invY: false, swap: false, rum: 1, maps: {}, tmax: {} }); paint(); note('#setM', 'رجعت مثل أول', 1); };

  /* ---------- «علّمنا أزرار يدك»: نقرا القيم الخام ونحفظ من وين يجي كل زر ---------- */
  var STEP = [[0, 'اضغط A'], [1, 'اضغط B'], [2, 'اضغط X'], [3, 'اضغط Y'], [4, 'اضغط LB (فوق يسار)'], [5, 'اضغط RB (فوق يمين)'], [6, 'اضغط الزناد LT للآخر'], [7, 'اضغط الزناد RT للآخر'], [8, 'اضغط ⧉ (المربعين يسار الشعار)'], [9, 'اضغط ☰ (الخطوط يمين الشعار)'], [10, 'اكبس العصا اليسار لداخل'], [11, 'اكبس العصا اليمين لداخل'], [12, 'السهم فوق'], [13, 'السهم تحت'], [14, 'السهم يسار'], [15, 'السهم يمين'], ['a0', 'ادفع العصا اليسار يمين'], ['a1', 'ادفع العصا اليسار تحت'], ['a2', 'ادفع العصا اليمين يمين'], ['a3', 'ادفع العصا اليمين تحت']];
  var W = null, wc = $('#wcv').getContext('2d');
  function wDraw() { var s = STEP[W.i], o = [], ax = [0, 0, 0, 0]; if (typeof s[0] === 'number') o[s[0]] = 1; else ax[+s[0][1]] = 1; wc.clearRect(0, 0, 724, 560); P.draw(wc, 0, 0, 724, { on: o, ax: ax, lt: o[6] ? 1 : 0, rt: o[7] ? 1 : 0 }); $('#wizT').textContent = s[1]; $('#wizS').textContent = AR(W.i + 1) + ' من ' + AR(STEP.length); }
  function wNext() { W.i++; W.wait = true; if (W.i >= STEP.length) { var m = JSON.parse(JSON.stringify(P.cfg.maps || {})); m[W.id] = { b: W.b, a: W.a }; P.setCfg({ maps: m }); wEnd(); note('#setM', '✅ حفظنا ترتيب يدك', 1); P.rumble(0.4, 0.8, 200); return; } wDraw(); }
  function wEnd() { $('#wiz').classList.remove('on'); if (W && W.un) W.un(); W = null; }
  function wTick() {
    if (!W) return; requestAnimationFrame(wTick); var g = P.raw(); if (!g) return; var i, best = '', bv = 0.55, any = false;
    for (i = 0; i < g.buttons.length && i < 40; i++) { var q = g.buttons[i], v = typeof q === 'object' ? q.value || (q.pressed ? 1 : 0) : q; if (Math.abs(v - (W.rb[i] || 0)) > 0.25) any = true; if (v - (W.rb[i] || 0) > bv && W.used.indexOf('b' + i) < 0) { bv = v; best = 'b' + i; } }
    for (i = 0; i < g.axes.length && i < 20; i++) { var d = g.axes[i] - (W.ra[i] || 0); if (Math.abs(d) > 0.25) any = true; if (Math.abs(d) > bv) { bv = Math.abs(d); best = 'a' + i + (d > 0 ? '+' : '-'); } }
    if (W.wait) { if (!any) W.wait = false; return; } if (!best) return;
    var s = STEP[W.i][0]; if (typeof s === 'string') { if (best.charAt(0) !== 'a') return; best = best.slice(0, -1); W.a[+s[1]] = best; } else { if (W.used.indexOf(best) >= 0) { $('#wizS').textContent = 'هذا الزر أخذناه قبل. اضغط الثاني'; W.wait = true; return; } W.b[s] = best; }
    W.used.push(best); wNext();
  }
  $('#learn').onclick = function () { var g = P.raw(), i; if (!g) { note('#setM', 'وصّل اليد أول'); return; } W = { i: 0, id: g.id, b: [], a: ['a0', 'a1', 'a2', 'a3'], used: [], wait: true, ra: Array.prototype.slice.call(g.axes), rb: Array.prototype.map.call(g.buttons, function () { return 0; }) }; for (i = 0; i < 17; i++) W.b.push(i === 16 ? 'b16' : ''); W.un = P.layer({ off: function () { return true; }, help: false, home: false }); $('#wiz').classList.add('on'); wDraw(); requestAnimationFrame(wTick); };
  $('#wizK').onclick = wNext; $('#wizX').onclick = wEnd;

  /* ---------- أزرار كل لعبة ---------- */
  var GAMES = [
    ['مدار والقوائم', [['L ✚', 'تتنقّل'], ['A', 'اختيار'], ['B', 'رجوع'], ['Y', 'صفحة اللعبة'], ['X', 'المفضلة'], ['R', 'تنزّل الصفحة'], ['LB RB', 'التبويبات'], ['⧉', 'ضغطة: خريطة الأزرار'], ['⧉', 'مطوّل: رجوع لمدار']], 'نفس الأزرار بكل القوائم داخل كل الألعاب.'],
    ['عالم العوالم', [['L', 'امشِ'], ['R', 'الكاميرا'], ['A', 'قفز وطيران شراعي'], ['X RB', 'ضرب'], ['B', 'تدحرج'], ['Y', 'تفاعل وشيل وكلّم'], ['RT', 'حركة خاصة أو إطلاق'], ['LT', 'تصويب أو قدرة العالم'], ['LB', 'خطّاف'], ['L3', 'سرعة'], ['R3', 'ارمِ'], ['▲', 'طيران'], ['▼', 'انبطاح'], ['☰', 'إيقاف']], 'بالسيارة: RT بنزين، LT فرامل، A فرملة يد، B نيترو، X بوري، Y تنزل.'],
    ['رحّال', [['L ✚', 'غيّر المسار'], ['RT', 'بنزين (بالروقان)'], ['LT', 'فرامل'], ['A', 'قفزة'], ['X', 'بوري'], ['Y', 'تسوق أنت أو لحالها'], ['LB RB', 'الكاميرا'], ['☰', 'إيقاف']], 'الزناد قد ما تضغطه يسرّع أو يوقف. وبالطيران: L تلف وترفع، RT وLT المحرك، A إقلاع.'],
    ['سماء مدار', [['L', 'توجّه الجناح'], ['R', 'تلتفت (وبالنظارة لفّة ٣٠ درجة)'], ['RT', 'أسرع'], ['LT', 'أهدى'], ['A', 'انزل بالمكان القريب، أو الجولة'], ['LB RB', 'المكان اللي بعده'], ['Y', 'نهار، غروب، ليل'], ['X', 'صوت المكان'], ['☰', 'القائمة']], 'بالنظارة تطير وين تطالع. لتحت تنزل وتسرع، ولفوق ترتفع.'],
    ['رسمات علي', [['L ✚', 'امشِ'], ['A', 'اختيار ونط'], ['X', 'رقصة'], ['Y', 'العوالم'], ['LB', 'الأصدقاء'], ['RB', 'عدّل الشخصية'], ['B', 'رجوع']], ''],
    ['لعبة الذاكرة', [['L ✚', 'تختار البطاقة'], ['A', 'تقلبها'], ['☰', 'لعبة جديدة']], ''],
    ['روقان', [['L ✚', 'تتنقّل'], ['A', 'اختيار'], ['B', 'رجوع'], ['X', 'شغّل أو وقّف الصوت'], ['LB RB', 'الصفحات، والمشهد التالي'], ['☰', 'الإعدادات']], 'داخل المشهد: LB وRB تبدّل المشهد، وY تضبط الدفا والإضاءة.'],
    ['داخل النظارة', [['L', 'امشِ'], ['R', 'لف يمين ويسار'], ['A', 'اختيار أو قفز'], ['B', 'رجوع أو تدحرج'], ['Y', 'تفاعل'], ['X', 'ضرب'], ['☰', 'القائمة'], ['⧉', 'خريطة الأزرار قدّام عينك'], ['⧉', 'مطوّل: وسّط النظر']], 'ما تحتاج تشوف يدك: الخريطة تطلع قدّامك، واللي تضغطه يضوي. وبالسواقة: RT بنزين وLT فرامل.']
  ];
  GAMES.forEach(function (g, i) { var b = document.createElement('button'); b.type = 'button'; b.className = 'b'; b.textContent = g[0]; b.onclick = function () { show(i); }; $('#gm').appendChild(b); });
  function show(i) { var g = GAMES[i], L = $('#kL'); [].forEach.call($('#gm').children, function (b, k) { b.classList.toggle('on', k === i); }); $('#kT').textContent = g[0]; L.textContent = ''; g[1].forEach(function (x) { var d = document.createElement('div'), s = document.createElement('span'); d.innerHTML = x[0].split(' ').map(P.glyph).join(''); s.textContent = x[1]; d.appendChild(s); L.appendChild(d); }); $('#kN').textContent = g[2]; $('#kN').hidden = !g[2]; }

  window.PadUI = { hint: false, title: 'أزرار يدك هنا', first: function () { var s = document.querySelector('[data-s]:not([hidden]) .b'); return s; }, back: function () { $('#back').click(); }, keys: function () { return [['L ✚', 'تنقّل'], ['A', 'اختيار'], ['LB RB', 'التبويبات'], ['R', 'تنزيل الصفحة'], ['B', 'رجوع لمدار']]; } };
  var h = (location.hash || '').slice(1); tab(/^(con|try|set|keys)$/.test(h) ? h : 'con'); show(0); paint(); loop();
})();
