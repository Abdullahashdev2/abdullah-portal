/* =====================================================================
   🎮 محرّك يد التحكم: واحد لكل الموقع (البوابة، كل الألعاب، روقان، التلفزيون، والنظارة)
   ينحط أول سكربت بأي صفحة:  <script src="/apps/shared/pad.js"></script>   (أو ../shared/pad.js داخل apps)

   ١) يصلّح navigator.getGamepads: أي كود يقراها ياخذ يد مرتبة A=0 B=1 X=2 Y=3 LB=4 RB=5 LT=6 RT=7
      ⧉=8 ☰=9 ضغطة العصا=10/11 الأسهم=12..15، والعصي بمنطقة ميتة دائرية، واليد الحقيقية أول وحدة
      (بعض الجوالات تعرض حساس البصمة أو السماعة كأنها يد).
   ٢) تنقّل كامل بالأزرار لأي صفحة: الأسهم/العصا تتنقل، A تختار، B ترجع، العصا اليمين تنزّل الصفحة، LB/RB التبويبات.
      الصفحة تخصّصه بـ window.PadUI = { off, scope, back, first, move, hot, skip, cls, home, hint, keys, title } (كلها اختيارية)،
      وأي شاشة فوقها تحط طبقة: const done = Pad.layer({...}) ولما تسكّر done().
   ٣) ⧉ ضغطة = رسمة يدك وكل زر وش يسوي بهالمكان (keys). ⧉ مطوّل = رجوع لمدار.
   ٤) Pad.rumble(قوي, خفيف, مدة) اهتزاز باليد. Pad.take(زر) ضغطة وحدة ما تضيع. Pad.read() العصي والزناد.
   الإعدادات (midar_pad) تتغير من صفحة «يدي» /mypad.html

   مهم بالأندرويد: كروم يمرّر زر B للنظام (= رجوع يطلّعك من الصفحة) إلا لو الصفحة تقرا اليد. فلازم هذا الملف بكل صفحة.
   مكتوب بجافاسكربت قديم (var) عشان متصفحات التلفزيون.
   ===================================================================== */
(function () {
  'use strict';
  if (window.Pad) return;
  var N = navigator, nat = N.getGamepads ? N.getGamepads.bind(N) : null, KEY = 'midar_pad';
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var num = function (v, d, a, b) { return typeof v === 'number' && isFinite(v) ? clamp(v, a, b) : d; };

  /* ---------- الإعدادات (نفحص كل قيمة: ملف تالف ما يكسر اليد) ---------- */
  var SRC = /^(b([0-9]|[1-3][0-9])|a([0-9]|1[0-9])[+-]?)$/;
  function cleanMap(m) {
    if (!m || !Array.isArray(m.b) || !Array.isArray(m.a) || m.b.length !== 17 || m.a.length !== 4) return null;
    var f = function (x) { return typeof x === 'string' && SRC.test(x) ? x : ''; }; return { b: m.b.map(f), a: m.a.map(f) };
  }
  function load() {
    var o = null; try { o = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { o = null; }
    o = o && typeof o === 'object' ? o : {}; var c = { dead: num(o.dead, 0.1, 0.02, 0.4), sens: num(o.sens, 1, 0.3, 2.5), invY: o.invY === true, swap: o.swap === true, rum: num(o.rum, 1, 0, 1), maps: {}, tmax: {} };
    var k, n = 0; if (o.maps && typeof o.maps === 'object') for (k in o.maps) { var m = cleanMap(o.maps[k]); if (m && n++ < 8 && k.length < 200) c.maps[k] = m; }
    n = 0; if (o.tmax && typeof o.tmax === 'object') for (k in o.tmax) { var q = o.tmax[k]; if (Array.isArray(q) && n++ < 8 && k.length < 200) c.tmax[k] = [num(q[0], 1, 0.15, 1), num(q[1], 1, 0.15, 1)]; }
    return c;
  }
  var cfg = load();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) { /* */ } }
  addEventListener('storage', function (e) { if (e.key === KEY) { cfg = load(); P.cfg = cfg; } });

  /* ---------- قراءة اليد ---------- */
  /* أجهزة تطلع «يد» وهي مو يد: نتجاهلها لين يجي منها ضغط فعلي */
  var GHOST = /uinput|fpc|goodix|finger|silead|sensor|headset|earphone|earbud|keyboard|mouse|touch|avrcp|virtual/i;
  /* يد بلوتوث/سلك تطلع بترتيب HID الخام على الكمبيوتر (فيه خانات C و Z فاضية): A0 B1 _ X3 Y4 _ LB6 RB7 LT8 RT9 ⧉10 ☰11 شعار12 ع13 ع14 */
  var HID = { b: ['b0', 'b1', 'b3', 'b4', 'b6', 'b7', 'b8', 'b9', 'b10', 'b11', 'b13', 'b14', '', '', '', '', 'b12'], a: ['a0', 'a1', 'a2', 'a5'] };
  var ANDROID = /Android/i.test(N.userAgent);
  var st = {}, list = [], cur = null, lastRead = -99, P;
  function mk(g) {
    var b = [], i; for (i = 0; i < 17; i++) b.push({ pressed: false, touched: false, value: 0 });
    return { id: g.id, act: 0, base: null, seen: false, rest: [0, 0], was: [], n: { id: g.id, index: g.index, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: b, timestamp: 0, vibrationActuator: null, hapticActuators: null, raw: null } };
  }
  function pick(g, s) {
    if (!s) return 0; var i = parseInt(s.slice(1), 10), l = s.charAt(s.length - 1);
    if (s.charAt(0) === 'b') { var q = g.buttons[i]; return q ? (typeof q === 'object' ? q.value || (q.pressed ? 1 : 0) : +q) : 0; }
    var v = g.axes[i] || 0; return l === '+' ? Math.max(0, v) : l === '-' ? Math.max(0, -v) : v;
  }
  /* سهم الاتجاهات لما يجي على محور واحد (hat): ٨ اتجاهات من -١ إلى ١، والوسط برّا المدى */
  function hat(g, k) { var v = g.axes[9]; if (g.axes.length < 10 || typeof v !== 'number' || v > 1.05 || v < -1.05) return 0; var d = Math.round((v + 1) * 3.5); return (k === 12 && (d === 0 || d === 1 || d === 7)) || (k === 15 && d >= 1 && d <= 3) || (k === 13 && d >= 3 && d <= 5) || (k === 14 && d >= 5 && d <= 7) ? 1 : 0; }
  function stick(o, i, x, y) {
    var m = Math.sqrt(x * x + y * y), d = cfg.dead; if (m <= d) { o[i] = o[i + 1] = 0; return; }
    /* ٠٫٩٦: كثير يدات ما توصل ١ كاملة بالزوايا */
    var k = Math.min(1, (m - d) / (0.96 - d)) / m; o[i] = x * k; o[i + 1] = y * k;
  }
  function fill(s, g, t) {
    var n = s.n, m = cfg.maps[g.id] || (g.mapping !== 'standard' && !ANDROID && g.buttons.length >= 15 && g.axes.length >= 6 ? HID : null), i, v, act = false;
    if (!s.base) s.base = Array.prototype.slice.call(g.axes);
    for (i = 0; i < Math.min(g.axes.length, 8); i++) if (Math.abs((g.axes[i] || 0) - (s.base[i] || 0)) > 0.45) act = true;
    var tm = cfg.tmax[g.id];
    for (i = 0; i < 17; i++) {
      var j = cfg.swap && i < 4 ? [1, 0, 3, 2][i] : i, q = n.buttons[i];
      v = m ? pick(g, m.b[j]) : pick(g, 'b' + j); if (!v && i >= 12 && i <= 15 && (!m || !m.b[j]) && g.mapping !== 'standard') v = hat(g, i);
      if (i === 6 || i === 7) {
        /* زناد يبدأ على نص القيمة وهو مرتاح (يصير لين تلمسه أول مرة): نعتبره صفر */
        var r = i - 6; if (!s.seen && v > 0.3 && v < 0.7) s.rest[r] = v; if (s.rest[r] && Math.abs(v - s.rest[r]) > 0.02) s.rest[r] = 0; if (s.rest[r]) v = 0;
        /* وضع الزناد القصير باليد ما يوصل ١: صفحة «يدي» تقيس أقصى قيمة وتكمّلها */
        if (tm) v = Math.min(1, v / tm[r]);
        q.pressed = q.pressed ? v > 0.12 : v > 0.2;
      } else q.pressed = v > 0.5;
      q.value = v; q.touched = v > 0.02; if (q.pressed && !s.was[i]) act = true; s.was[i] = q.pressed;
    }
    var A = m ? m.a : null; stick(n.axes, 0, A ? pick(g, A[0]) : g.axes[0] || 0, A ? pick(g, A[1]) : g.axes[1] || 0); stick(n.axes, 2, A ? pick(g, A[2]) : g.axes[2] || 0, A ? pick(g, A[3]) : g.axes[3] || 0);
    n.timestamp = g.timestamp || t; n.vibrationActuator = g.vibrationActuator || null; n.hapticActuators = g.hapticActuators || null; n.raw = g; s.seen = true; if (act) s.act = t;
  }
  function read() {
    var t = performance.now(); if (t - lastRead < 3) return list; lastRead = t;
    var L = null, i, k, live = {}, best = null; try { L = nat ? nat() : null; } catch (e) { L = null; }
    if (L) for (i = 0; i < L.length; i++) {
      var g = L[i]; if (!g || g.connected === false || !g.buttons || !g.axes) continue; k = g.index == null ? i : g.index;
      var s = st[k]; if (!s || s.id !== g.id) s = st[k] = mk(g); live[k] = 1; fill(s, g, t);
    }
    list.length = 0; for (k in st) { if (!live[k]) { if (cur === st[k]) cur = null; delete st[k]; continue; } s = st[k]; if (!s.act && GHOST.test(s.id)) continue; if (!best || s.act > best.act) best = s; }
    /* اللي ضغطت عليها آخر شي هي يدك */
    if (best && (!cur || best.act > cur.act)) cur = best;
    if (cur) { list.push(cur.n); for (k in st) if (st[k] !== cur && (st[k].act || !GHOST.test(st[k].id))) list.push(st[k].n); }
    return list;
  }
  /* 🤫 كتم: زر سكّر قائمة أو فتح المساعدة ما ينحسب باللعبة (تختار «كمّل» بزر A والبطل ما ينط)، لين ترفع أصبعك */
  var mute = true, QB = [], quiet; for (var qi = 0; qi < 17; qi++) QB.push({ pressed: false, touched: false, value: 0 });
  function out() {
    var l = read(); if (l.length && !run) go(); if (!mute || !l.length) return l; var n = l[0]; quiet = quiet || [{ connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: QB, hapticActuators: null }];
    quiet[0].id = n.id; quiet[0].index = n.index; quiet[0].timestamp = n.timestamp; quiet[0].vibrationActuator = n.vibrationActuator; quiet[0].axes[0] = quiet[0].axes[1] = quiet[0].axes[2] = quiet[0].axes[3] = 0;
    if (!P.helpOn) { quiet[0].axes[0] = n.axes[0]; quiet[0].axes[1] = n.axes[1]; quiet[0].axes[2] = n.axes[2]; quiet[0].axes[3] = n.axes[3]; } return quiet;
  }
  if (nat) { try { Object.defineProperty(N, 'getGamepads', { configurable: true, writable: true, value: out }); } catch (e) { try { N.getGamepads = out; } catch (e2) { /* */ } } }

  /* ---------- الاهتزاز ---------- */
  var rumT = 0;
  function rumble(strong, weak, ms) {
    if (!cfg.rum || !cur || !P.using || document.hidden) return false; var t = performance.now(), n = cur.n, p; if (t < rumT && strong < 0.5) return false; ms = clamp(ms || 60, 10, 1200); rumT = t + ms * 0.6;
    try {
      var a = n.vibrationActuator; if (a && a.playEffect) { p = a.playEffect('dual-rumble', { startDelay: 0, duration: ms, strongMagnitude: clamp(strong * cfg.rum, 0, 1), weakMagnitude: clamp(weak * cfg.rum, 0, 1) }); if (p && p.catch) p.catch(function () {}); return true; }
      a = n.hapticActuators && n.hapticActuators[0]; if (a && a.pulse) { a.pulse(clamp(Math.max(strong, weak) * cfg.rum, 0, 1), ms); return true; }
    } catch (e) { /* */ }
    return false;
  }

  /* ---------- الشكل: حلقة التركيز، شريط الأزرار، حلقة الرجوع ---------- */
  var css = '.pad-f{outline:3px solid #fff!important;outline-offset:2px!important;box-shadow:0 0 0 7px rgba(249,115,22,.95),0 10px 26px rgba(0,0,0,.35)!important}' +
    '.padG{display:inline-grid;place-items:center;min-width:1.7em;height:1.7em;padding:0 .38em;border-radius:999px;background:#23262b;color:#fb7a3c;border:1px solid rgba(255,255,255,.28);font:800 .86em/1 system-ui,sans-serif;direction:ltr;vertical-align:middle;box-sizing:border-box}.padG.sq{border-radius:.5em}.padG.st{border:.2em solid #e4572e;color:#fff}' +
    '#padBar{position:fixed;left:50%;bottom:calc(10px + env(safe-area-inset-bottom,0px));transform:translate(-50%,16px);z-index:2147483000;display:flex;flex-wrap:wrap;justify-content:center;gap:6px 14px;max-width:94vw;padding:8px 16px;border-radius:18px;background:rgba(8,11,20,.94);color:#f1f5f9;font:700 14px/1.4 system-ui,"Segoe UI",Tahoma,sans-serif;border:1px solid rgba(255,255,255,.16);opacity:0;pointer-events:none;transition:opacity .2s,transform .2s;direction:rtl;box-sizing:border-box}#padBar.on{opacity:1;transform:translate(-50%,0)}#padBar.up{bottom:auto;top:calc(10px + env(safe-area-inset-top,0px))}#padBar span.i{white-space:nowrap}' +
    '#padHelp{position:fixed;inset:0;z-index:2147482990;display:none;place-items:center;padding:10px;background:rgba(3,6,14,.82);direction:rtl;font:700 15px/1.45 system-ui,"Segoe UI",Tahoma,sans-serif;color:#f1f5f9;overflow:auto;box-sizing:border-box}#padHelp.on{display:grid}#padHelp .bx{width:min(880px,100%);display:grid;gap:12px;padding:16px;border-radius:24px;background:#10141f;border:1px solid rgba(255,255,255,.14);box-sizing:border-box}#padHelp h3{margin:0;font-size:19px;text-align:center}#padHelp canvas{width:100%;max-width:420px;height:auto;aspect-ratio:724/560;margin:0 auto;display:block}#padHelp .ls{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:7px 12px;align-content:center}#padHelp .ls div{display:flex;align-items:center;gap:9px;min-width:0}#padHelp .ls .padG{flex:none}#padHelp .ft{text-align:center;color:#b6c2d6;font-size:14px}@media (min-width:720px){#padHelp .bx{grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);align-items:center}#padHelp h3,#padHelp .ft{grid-column:1/-1}}@media (max-height:460px){#padHelp canvas{max-width:290px}#padHelp .bx{gap:6px;padding:10px 14px}#padHelp{font-size:13.5px}}@media (min-width:1700px){#padHelp{font-size:26px}#padHelp .bx{width:1500px;padding:36px}#padHelp h3{font-size:36px}#padHelp canvas{max-width:640px}#padHelp .ft{font-size:24px}#padHelp .ls{grid-template-columns:1fr 1fr;gap:16px 24px}}' +
    '#padHold{position:fixed;left:50%;top:50%;width:132px;height:132px;margin:-66px 0 0 -66px;z-index:2147483001;border-radius:50%;display:none;place-items:center;text-align:center;color:#fff;font:800 14px/1.4 system-ui,"Segoe UI",Tahoma,sans-serif;background:rgba(8,11,20,.94);direction:rtl;pointer-events:none}#padHold.on{display:grid}#padHold svg{position:absolute;inset:0}' +
    '@media (min-width:1700px){#padBar{font-size:24px;padding:14px 26px;border-radius:26px}}@media (prefers-reduced-motion:reduce){#padBar{transition:opacity .12s;transform:translate(-50%,0)}}';
  function style() { if (document.getElementById('padCss')) return; var s = document.createElement('style'); s.id = 'padCss'; s.textContent = css; (document.head || document.documentElement).appendChild(s); }
  function dom(id, html) { var e = document.getElementById(id); if (e) return e; if (!document.body) return null; style(); e = document.createElement('div'); e.id = id; e.innerHTML = html || ''; e.setAttribute('aria-hidden', 'true'); document.body.appendChild(e); return e; }
  var NAMES = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', '⧉', '☰', 'L3', 'R3', '▲', '▼', '◀', '▶', '⌂'];
  /* رمز الزر (نص ثابت من عندنا، ما فيه شي من برّا) */
  /* L وR = العصا اليسار واليمين (دائرة بحلقة برتقالية) */
  function glyph(k) { style(); var s = typeof k === 'number' ? NAMES[k] || '' : /^[A-Z0-9⧉☰▲▼◀▶⌂✚]{1,3}$/.test(String(k)) ? String(k) : ''; return '<span class="padG' + (/^(LB|RB|LT|RT|⧉|☰)$/.test(s) ? ' sq' : /^[LR]$/.test(s) ? ' st' : '') + '">' + s + '</span>'; }
  var barT = 0;
  /* الشريط ما يغطي الزر اللي أنت عليه: لو تحته، يطلع فوق */
  function dodge() { var e = document.getElementById('padBar'); if (!e || !e.classList.contains('on')) return; var h = e.offsetHeight, w = e.offsetWidth / 2, r = foc && P.using && foc.isConnected ? foc.getBoundingClientRect() : null; e.classList.toggle('up', !!r && r.height > 0 && r.bottom > innerHeight - h - 16 && r.top < innerHeight && r.right > innerWidth / 2 - w && r.left < innerWidth / 2 + w); }
  /* شريط الأزرار تحت: bar([['A','اختيار'],['B','رجوع']], ثواني) */
  function bar(items, sec) {
    var e = dom('padBar'); if (!e) return; if (!items) { e.classList.remove('on'); return; } e.textContent = '';
    items.forEach(function (x) { var s = document.createElement('span'); s.className = 'i'; s.innerHTML = (typeof x[0] === 'number' ? glyph(x[0]) : String(x[0]).split(' ').map(glyph).join(' ')) + ' '; s.appendChild(document.createTextNode(x[1])); e.appendChild(s); });
    e.classList.add('on'); dodge(); clearTimeout(barT); if (sec !== 0) barT = setTimeout(function () { e.classList.remove('on'); }, (sec || 5) * 1000);
  }

  /* ---------- التنقّل بالصفحة ---------- */
  var foc = null, mem = typeof WeakMap === 'function' ? new WeakMap() : null, scp = null, rep = 0, lastD = '', ax = 'x', prev = [], freshT = 0, cls = 'pad-f';
  var LAY = [], ui = function () { return LAY.length ? LAY[LAY.length - 1] : window.PadUI || {}; };
  function layer(u) { LAY.push(u); foc && foc.classList.remove(cls); foc = null; scp = null; return function () { var i = LAY.indexOf(u); if (i >= 0) { LAY.splice(i, 1); mute = true; if (foc) foc.classList.remove(cls); foc = null; scp = null; } }; }
  function visible(el) {
    if (!el.getClientRects().length) return false; var r = el.getBoundingClientRect(); if (r.width < 6 || r.height < 6) return false;
    var c = getComputedStyle(el); if (c.visibility === 'hidden' || c.pointerEvents === 'none') return false; if (+c.opacity === 0 && !(el.getAnimations && el.getAnimations().length)) return false; /* شفاف لأنه يدخل بحركة الحين = باين */
    if (r.right <= 0 || r.left >= innerWidth || r.bottom <= 0 || r.top >= innerHeight) return reach(el, r);
    /* نجرّب ٣ نقاط: الوسط ممكن يغطيه شريط ثابت والزر نفسه باين */
    var x = clamp(r.left + r.width / 2, 1, innerWidth - 2), ys = [r.top + r.height / 2, r.top + 4, r.bottom - 4]; for (var i = 0; i < 3; i++) { var y = clamp(ys[i], 1, innerHeight - 2), e = document.elementFromPoint(x, y); if (!e || e === el || el.contains(e) || (e.contains(el) && e !== document.documentElement && e !== document.body)) return true; }
    /* مغطى: لو داخل صندوق يتمرّر، التمرير يطلّعه */
    return scrolls(el.parentElement, r);
  }
  function scrolls(a, r) { for (; a && a !== document.body && a !== document.documentElement; a = a.parentElement) { var c = getComputedStyle(a), v = /auto|scroll/.test(c.overflowY) && a.scrollHeight > a.clientHeight + 4, h = /auto|scroll/.test(c.overflowX) && a.scrollWidth > a.clientWidth + 4; if (v || h) { var s = a.getBoundingClientRect(); if (!(s.bottom > 0 && s.top < innerHeight && s.right > 0 && s.left < innerWidth)) return false; return (v && (r.top < s.top + 2 || r.bottom > s.bottom - 2)) || (h && (r.left < s.left + 2 || r.right > s.right - 2)); } if (c.position === 'fixed') return false; } return false; }
  function reach(el, r) {
    for (var a = el; a && a !== document.body && a !== document.documentElement; a = a.parentElement) {
      var c = getComputedStyle(a); if (a !== el && ((/auto|scroll/.test(c.overflowY) && a.scrollHeight > a.clientHeight + 4) || (/auto|scroll/.test(c.overflowX) && a.scrollWidth > a.clientWidth + 4))) { var s = a.getBoundingClientRect(); return s.bottom > 0 && s.top < innerHeight && s.right > 0 && s.left < innerWidth; }
      if (c.position === 'fixed') return false; if (a !== el && /hidden|clip/.test(c.overflowY + c.overflowX)) { var q = a.getBoundingClientRect(); if (r.bottom <= q.top || r.top >= q.bottom || r.right <= q.left || r.left >= q.right) return false; }
    }
    return r.right > 0 && r.left < innerWidth && document.documentElement.scrollHeight > innerHeight + 4;
  }
  function cands(root) {
    var out = [], all = (root || document.body).getElementsByTagName('*'), i, skip = ui().skip;
    for (i = 0; i < all.length; i++) {
      var el = all[i], t = el.tagName; if (el.disabled || el.hidden || el.getAttribute('data-pad') === 'no' || (skip && skip(el))) continue;
      if ((t === 'BUTTON' || (t === 'A' && el.hasAttribute('href')) || t === 'SELECT' || t === 'TEXTAREA' || t === 'SUMMARY' || (t === 'INPUT' && el.type !== 'hidden' && el.type !== 'file') || t === 'VIDEO' && el.controls || el.getAttribute('role') === 'button' || (el.hasAttribute('tabindex') && el.tabIndex >= 0) || (typeof el.onclick === 'function' && el !== document.body)) && visible(el)) out.push(el);
    }
    /* عنصر جواه أزرار (بطاقة تنضغط وداخلها زر): الاثنين يبقون إلا لو الخارجي حاوية كبيرة */
    return out.filter(function (e) { if (/^(BUTTON|A|INPUT|SELECT|TEXTAREA)$/.test(e.tagName)) return true; if (typeof e.onclick === 'function' && e.getElementsByTagName('button').length > 2) return false; /* قائمة تسمع لأزرارها، مو زر */ var r = e.getBoundingClientRect(); return r.width * r.height < innerWidth * innerHeight * 0.7; });
  }
  function scope() { var u = ui(), s = null; try { s = u.scope ? u.scope() : null; } catch (e) { s = null; } return s || document.body; }
  function off() { var u = ui(); try { return !!(u.off && u.off()); } catch (e) { return false; } }
  function mark(el, quiet) {
    var c = ui().cls || 'pad-f'; if (foc && foc !== el) foc.classList.remove(cls); cls = c; foc = el; if (!el) return; if (P.using) el.classList.add(c); if (mem && scp) mem.set(scp, el);
    try { if (document.activeElement !== el && !/^(INPUT|TEXTAREA)$/.test(el.tagName)) { if (el.tabIndex < 0) el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); } } catch (e) { /* */ }
    try { el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); var r = el.getBoundingClientRect(); if (r.top < 60 || r.bottom > innerHeight - 60) el.scrollIntoView({ block: 'center', inline: 'nearest' }); } catch (e) { /* */ }
    dodge(); if (!quiet) { try { if (ui().onMove) ui().onMove(el); } catch (e) { /* */ } }
  }
  function first(root) {
    var u = ui(), e = null; try { e = u.first ? u.first(root) : null; } catch (x) { e = null; } if (e && !e.disabled && (visible(e) || shown(e))) return e; /* اللي اختارته الصفحة: حتى لو فوقه ستارة تروح الحين (الضغط ما يشتغل إلا لما يبان) */ if (mem && mem.get(root) && root.contains(mem.get(root)) && visible(mem.get(root))) return mem.get(root);
    var q = root.querySelectorAll('[data-pad-first],[autofocus]'), i; for (i = 0; i < q.length; i++) if (visible(q[i]) && !q[i].disabled) return q[i];
    /* أول عنصر مو زر تسكير */
    q = cands(root); for (i = 0; i < q.length; i++) if (!q[i].matches(CLOSE)) return q[i]; return q[0] || null;
  }
  function ok(el, root) { return el && root.contains(el) && !el.disabled && visible(el); }
  function ensure(root) { if (scp !== root || !ok(foc, root)) { scp = root; if (!ok(foc, root)) { var f = first(root); if (f !== foc || !f) mark(f, true); } } if (foc && P.using && !foc.classList.contains(ui().cls || 'pad-f')) foc.classList.add(cls = ui().cls || 'pad-f'); return foc; }
  function rtl(el) { return getComputedStyle(el).direction === 'rtl'; }
  function fire(el, k) { el.dispatchEvent(new Event(k, { bubbles: true })); }
  /* شريط يتحرك يمين/يسار (صوت، سطوع): كل ضغطة خطوة معقولة */
  function slide(el, d) { var a = +el.min || 0, b = el.max === '' ? 100 : +el.max, s = el.step === 'any' || !+el.step ? (b - a) / 100 : +el.step, k = Math.max(s, Math.round((b - a) / 20 / s) * s), v = clamp(+el.value + (rtl(el) ? -d : d) * k, a, b); if (v === +el.value) return; el.value = v; fire(el, 'input'); fire(el, 'change'); }
  function cycle(el, d) { var n = el.options.length, i = el.selectedIndex, c = 0; do { i = (i + d + n) % n; } while (el.options[i].disabled && ++c < n); if (i !== el.selectedIndex) { el.selectedIndex = i; fire(el, 'input'); fire(el, 'change'); } }
  function box(root) { var a, e = null; for (a = foc && root.contains(foc) ? foc.parentElement : null; a && a !== document.body; a = a.parentElement) if (/auto|scroll/.test(getComputedStyle(a).overflowY) && a.scrollHeight > a.clientHeight + 4) return a; if (root !== document.body && root.scrollHeight > root.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(root).overflowY)) return root; return e || document.scrollingElement || document.documentElement; }
  function move(dx, dy) { if (uh(dx > 0 ? 'right' : dx < 0 ? 'left' : dy > 0 ? 'down' : 'up')) return;
    var root = scope(), had = ok(foc, root) && scp === root, um = ui().move; if (had && um && um(dx, dy, foc)) return; ensure(root); if (!foc) { if (dy) box(root).scrollBy(0, dy * innerHeight * 0.4); return; } if (!had) return;
    if (dx && foc.tagName === 'INPUT' && foc.type === 'range') return slide(foc, dx); /* قائمة اختيار: لو جنبها زر بنفس الصف ننتقل له (وA يغيّرها)، ولو لحالها يمين/يسار يغيّرها */
    var sel = dx && foc.tagName === 'SELECT';
    var L = cands(root), a = foc.getBoundingClientRect(), cx = a.left + a.width / 2, cy = a.top + a.height / 2, best = null, bs = 1e9, i;
    for (i = 0; i < L.length; i++) {
      var el = L[i]; if (el === foc) continue; var b = el.getBoundingClientRect(), x = b.left + b.width / 2 - cx, y = b.top + b.height / 2 - cy, along = dx ? x * dx : y * dy; if (along <= 4) continue; if (sel && (b.top >= a.bottom || b.bottom <= a.top)) continue;
      /* الأقرب بالاتجاه، والعناصر المتداخلة بنفس الصف أو العمود لها الأولوية */
      var side = dx ? Math.max(0, Math.max(b.top - a.bottom, a.top - b.bottom)) * 2 + Math.abs(y) * 0.6 : Math.max(0, Math.max(b.left - a.right, a.left - b.right)) * 2 + Math.abs(x) * 0.35, gap = dx ? Math.max(0, dx > 0 ? b.left - a.right : a.left - b.right) : Math.max(0, dy > 0 ? b.top - a.bottom : a.top - b.bottom), s = gap + along * 0.3 + side; if (s < bs) { bs = s; best = el; }
    }
    if (sel && !best) return cycle(foc, (rtl(foc) ? -1 : 1) * dx);
    if (best) mark(best); else if (dy) box(root).scrollBy({ top: dy * innerHeight * 0.45, behavior: 'smooth' });
  }
  function press() {
    var root = scope(); if (!ok(foc, root) || scp !== root) { ensure(root); return; } var el = foc, t = el.tagName;
    if (t === 'SELECT') return cycle(el, 1); if (t === 'INPUT' && el.type === 'range') return; if (t === 'TEXTAREA' || (t === 'INPUT' && !/^(checkbox|radio|button|submit|color|reset)$/.test(el.type))) { el.focus(); return; }
    if (t === 'VIDEO') { if (el.paused) el.play().catch(function () {}); else el.pause(); return; }
    mute = true; P.clicking = true; try { el.click(); } finally { P.clicking = false; } setTimeout(function () { if (P.using && !off()) ensure(scope()); }, 90);
  }
  var CLOSE = '[data-close],[data-pad-back],.close,[aria-label="إغلاق"],[aria-label="رجوع"],[aria-label="رجوع للبوابة"]';
  function back() {
    mute = true;
    var a = document.activeElement; if (a && /^(INPUT|TEXTAREA)$/.test(a.tagName) && !/^(range|checkbox|radio|button|submit)$/.test(a.type)) { a.blur(); ensure(scope()); return; }
    var u = ui(); if (u.back) { try { if (u.back() !== false) { setTimeout(function () { if (P.using && !off()) ensure(scope()); }, 90); return; } } catch (e) { /* */ } }
    var q = scope().querySelectorAll(CLOSE), i; for (i = 0; i < q.length; i++) if (visible(q[i])) { q[i].click(); setTimeout(function () { ensure(scope()); }, 90); return; }
    bar([['⧉', 'اضغطه مطوّل ترجع لمدار']], 2.5);
  }
  /* زر سريع: data-padkey="y" على أي زر بالصفحة */
  function shown(e) { return e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden'; }
  /* الصفحة تاخذ أي زر قبلنا: hot('a'|'b'|'x'|'y'|'lb'|'rb'|'lt'|'rt'|'start'|'left'|'right'|'up'|'down') وترجع true */
  function uh(k) { var u = ui(); try { if (u.hot && u.hot(k)) { mute = true; return true; } } catch (e) { /* */ } return false; }
  function hot(k) { if (uh(k)) return true; var q = scope().querySelectorAll('[data-padkey~="' + k + '"]'), i; for (i = 0; i < q.length; i++) if (shown(q[i]) && !q[i].disabled) { mute = true; q[i].click(); return true; } return false; }
  function tabs(d) { var q = [].filter.call(scope().querySelectorAll('[role=tab],[data-tab],[data-pt]'), shown); if (q.length < 2) return false; var i = 0, j; for (j = 0; j < q.length; j++) if (q[j].classList.contains('on') || q[j].getAttribute('aria-selected') === 'true') i = j; i = (i + d + q.length) % q.length; q[i].click(); mark(q[i]); return true; }

  /* ---------- رسمة اليد (نفس أماكن أزرار يدك): تستخدمها المساعدة وصفحة «يدي» والنظارة ----------
     draw(ctx, x, y, عرض, { on: [أزرار مضغوطة], ax: [عصي], lt, rt, use: {رقم الزر: 1} }) ونسبة الرسمة 724×560 */
  function draw(c, X, Y, W, o) {
    o = o || {}; var k = W / 724, on = o.on || [], ax2 = o.ax || [0, 0, 0, 0], use2 = o.use, i;
    var lit = function (n) { return on[n] ? '#ffb37e' : null; }, dim = function (n) { return use2 && !use2[n] ? 0.42 : 1; };
    c.save(); c.translate(X, Y); c.scale(k, k); c.translate(0, 72); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; try { c.direction = 'ltr'; } catch (e) { /* */ }
    var rr = function (x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
    var btn2 = function (n, x, y, w, h, r, t, fs) { c.globalAlpha = dim(n); rr(x - w / 2, y - h / 2, w, h, r); c.fillStyle = lit(n) || '#1b1e23'; c.fill(); c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,.22)'; c.stroke(); if (t) { c.fillStyle = lit(n) ? '#1b1e23' : '#f3f4f6'; c.font = '800 ' + (fs || 20) + 'px system-ui,sans-serif'; c.fillText(t, x, y + 1); } c.globalAlpha = 1; };
    /* الزناد: يتعبّى قد ما تضغط */
    var trg = function (n, x, v) { btn2(n, x, -42, 104, 42, 14, '', 0); if (v > 0.02) { rr(x - 52, -21 - 42 * Math.min(1, v), 104, 42 * Math.min(1, v), Math.min(14, 21 * v)); c.fillStyle = '#f97316'; c.fill(); } c.globalAlpha = dim(n); c.fillStyle = '#fff'; c.font = '800 20px system-ui,sans-serif'; c.fillText(n === 6 ? 'LT' : 'RT', x, -41); c.globalAlpha = 1; };
    trg(6, 164, o.lt || 0); trg(7, 560, o.rt || 0); btn2(4, 172, -3, 130, 30, 12, 'LB', 18); btn2(5, 552, -3, 130, 30, 12, 'RB', 18);
    c.beginPath(); c.moveTo(196, 14); c.bezierCurveTo(300, 4, 424, 4, 528, 14); c.bezierCurveTo(612, 20, 640, 62, 660, 120); c.bezierCurveTo(690, 210, 716, 300, 724, 372); c.bezierCurveTo(730, 440, 690, 488, 645, 486); c.bezierCurveTo(585, 480, 562, 400, 520, 344); c.bezierCurveTo(505, 322, 490, 314, 460, 314); c.lineTo(264, 314); c.bezierCurveTo(234, 314, 219, 322, 204, 344); c.bezierCurveTo(162, 400, 139, 480, 79, 486); c.bezierCurveTo(34, 488, -6, 440, 0, 372); c.bezierCurveTo(8, 300, 34, 210, 64, 120); c.bezierCurveTo(84, 62, 112, 20, 196, 14); c.closePath();
    var g = c.createLinearGradient(0, 0, 0, 486); g.addColorStop(0, '#596060'); g.addColorStop(0.55, '#454a4b'); g.addColorStop(1, '#2c3032'); c.fillStyle = g; c.fill(); c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.2)'; c.stroke();
    var stk = function (n, x, y, a, b) { c.beginPath(); c.arc(x, y, 58, 0, 7); c.fillStyle = '#15171b'; c.fill(); c.lineWidth = 8; c.strokeStyle = Math.abs(a) + Math.abs(b) > 0.05 || on[n] ? '#ffb37e' : '#e4572e'; c.stroke(); c.globalAlpha = dim(n === 10 ? 'l' : 'r'); c.beginPath(); c.arc(x + a * 22, y + b * 22, 40, 0, 7); c.fillStyle = lit(n) || '#30343b'; c.fill(); c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,.3)'; c.stroke(); c.globalAlpha = 1; };
    stk(10, 174, 97, ax2[0], ax2[1]); stk(11, 456, 190, ax2[2], ax2[3]);
    c.beginPath(); c.arc(267, 196, 59, 0, 7); c.fillStyle = '#15171b'; c.fill();
    [[12, 0, -1, '▲'], [13, 0, 1, '▼'], [14, -1, 0, '◀'], [15, 1, 0, '▶']].forEach(function (d) { btn2(d[0], 267 + d[1] * 33, 196 + d[2] * 33, d[1] ? 40 : 36, d[1] ? 36 : 40, 6, d[3], 17); });
    [[3, 551, 74, 'Y'], [2, 503, 118, 'X'], [1, 599, 118, 'B'], [0, 551, 162, 'A']].forEach(function (d) { c.globalAlpha = dim(d[0]); c.beginPath(); c.arc(d[1], d[2], 25, 0, 7); c.fillStyle = lit(d[0]) || '#1b1e23'; c.fill(); c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,.25)'; c.stroke(); c.fillStyle = lit(d[0]) ? '#1b1e23' : '#fb7a3c'; c.font = '800 27px system-ui,sans-serif'; c.fillText(d[3], d[1], d[2] + 1); c.globalAlpha = 1; });
    btn2(8, 288, 62, 40, 26, 13, '⧉', 19); btn2(9, 434, 62, 40, 26, 13, '☰', 19); btn2(16, 361, 44, 46, 46, 23, '⌂', 22); btn2(17, 361, 96, 44, 18, 9, '', 0); btn2(18, 361, 264, 44, 20, 10, 'M', 14);
    c.restore();
  }
  /* ---------- ⧉ ضغطة: المساعدة (وش يسوي كل زر بهالمكان) ---------- */
  var DEFK = [['A', 'اختيار'], ['B', 'رجوع'], ['L', 'تنقّل'], ['R', 'تنزيل الصفحة'], ['LB', 'التبويب السابق'], ['RB', 'التبويب التالي'], ['⧉', 'مطوّل: مدار']], IDX = { L: 'l', R: 'r' };
  function keys() { var u = ui(), l = null; try { l = u.keys ? u.keys() : null; } catch (e) { l = null; } return l && l.length ? l : DEFK; }
  function keyUse(l) { var m = {}; l.forEach(function (x) { String(x[0]).split(' ').forEach(function (n) { if (IDX[n]) m[IDX[n]] = 1; else if (n === '✚') m[12] = m[13] = m[14] = m[15] = 1; else { var i = NAMES.indexOf(n); if (i >= 0) m[i] = 1; } }); }); return m; }
  var hp = null, hpU = null, onA = [];
  function help(v) {
    if (v === P.helpOn) return; P.helpOn = v; mute = true; if (!v) { if (hp) hp.classList.remove('on'); try { if (ui().onHelp) ui().onHelp(false); } catch (e) { /* */ } return; }
    hp = dom('padHelp'); if (!hp) { P.helpOn = false; return; } var l = keys(), b = document.createElement('div'), h = document.createElement('h3'), cv = document.createElement('canvas'), ls = document.createElement('div'), ft = document.createElement('div');
    b.className = 'bx'; h.textContent = ui().title || 'أزرار يدك هنا'; cv.width = 724; cv.height = 560; ls.className = 'ls'; ft.className = 'ft'; ft.innerHTML = glyph('B') + ' تسكير &nbsp; ' + (atHome() && window === window.top ? '' : glyph('⧉') + ' مطوّل: مدار'); hpU = keyUse(l);
    l.forEach(function (x) { var d = document.createElement('div'), sp = document.createElement('span'); String(x[0]).split(' ').forEach(function (n) { d.insertAdjacentHTML('beforeend', glyph(n)); }); sp.textContent = x[1]; d.appendChild(sp); ls.appendChild(d); });
    hp.textContent = ''; b.appendChild(h); b.appendChild(cv); b.appendChild(ls); b.appendChild(ft); hp.appendChild(b); hp.classList.add('on'); hp.onclick = function () { help(false); }; hp._c = cv.getContext('2d'); try { if (ui().onHelp) ui().onHelp(true); } catch (e) { /* */ }
  }
  function helpDraw(g) { if (!hp || !hp._c) return; for (var i = 0; i < 17; i++) onA[i] = g.buttons[i].pressed; hp._c.clearRect(0, 0, 724, 560); draw(hp._c, 0, 0, 724, { on: onA, ax: g.axes, lt: g.buttons[6].value, rt: g.buttons[7].value, use: hpU }); }

  /* ---------- ⧉ مطوّل = رجوع لمدار ---------- */
  var hold = 0, held = false, ring = null;
  function parentPortal() { try { return window.parent !== window && window.parent.PortalViewerOpen && window.parent.PortalViewerOpen() ? window.parent : null; } catch (e) { return null; } }
  function atHome() { return !!window.PortalViewerOpen; }
  function goHome() { var p = parentPortal(); rumble(0.4, 0.4, 90); try { if (ui().leaving) ui().leaving(); } catch (e) { /* */ } if (p) { p.history.back(); return; } var tv = false; try { tv = /[?&]tv=1\b/.test(location.search) || sessionStorage.getItem('midar_tv') === '1'; } catch (e) { /* */ } location.href = tv ? '/tv/' : '/'; }
  function homeTick(down, dt) {
    var can = !P.vr && ui().home !== false && !(atHome() && window === window.top);
    if (!down) { if (hold > 0 && hold < 0.3 && !P.vr && ui().help !== false) help(!P.helpOn); if (hold) { hold = 0; if (ring) ring.classList.remove('on'); } held = false; return; } if (held) return; if (!can && hold > 0.3) return; hold += dt; if (!can) return;
    if (hold > 0.3) { ring = ring || dom('padHold', '<svg viewBox="0 0 132 132"><circle cx="66" cy="66" r="60" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="7"/><circle class="p" cx="66" cy="66" r="60" fill="none" stroke="#f97316" stroke-width="7" stroke-linecap="round" stroke-dasharray="377" stroke-dashoffset="377" transform="rotate(-90 66 66)"/></svg><span>رجوع<br>لمدار</span>'); if (ring) { ring.classList.add('on'); ring.querySelector('.p').style.strokeDashoffset = 377 * (1 - Math.min(1, (hold - 0.3) / 0.8)); } }
    if (hold > 1.1) { held = true; hold = 0; if (ring) ring.classList.remove('on'); goHome(); }
  }

  /* ---------- الشاشة ما تطفي وأنت تلعب باليد (ما فيه لمس) ---------- */
  var wl = null, wlB = false;
  function awake(on) { if (!N.wakeLock) return; if (on && !wl && !wlB && !document.hidden) { wlB = true; N.wakeLock.request('screen').then(function (l) { wl = l; wlB = false; l.addEventListener('release', function () { wl = null; }); }).catch(function () { wlB = false; }); } else if (!on && wl) { wl.release().catch(function () {}); wl = null; } }

  /* ---------- كل فريم ---------- */
  var run = false, lastT = 0, qd = [], tk = [], hello = false, gone = 0, hx = 0, hy = 0, wasOff = false, wake = 0;
  function use(v) { if (P.using === v) return; P.using = v; if (!v && P.helpOn) help(false); document.documentElement.classList.toggle('pad-on', v); if (!v && foc) foc.classList.remove(cls); try { dispatchEvent(new CustomEvent('pad-using', { detail: v })); } catch (e) { /* */ } }
  function tick(t) {
    var g = read()[0]; if (!g) { if (!gone) gone = t; if (t - gone > 1500) { run = false; lastT = 0; use(false); awake(false); return; } requestAnimationFrame(tick); return; } gone = 0; requestAnimationFrame(tick);
    var dt = lastT ? Math.min(0.1, (t - lastT) / 1000) : 0.016, i, b = g.buttons, hit = [], any = false; lastT = t;
    for (i = 0; i < 17; i++) { var d = b[i].pressed; if (d) any = true; if (prev[i] === undefined) prev[i] = true; /* زر مضغوط من الصفحة اللي قبل ما ينحسب */ hit[i] = d && !prev[i]; prev[i] = d; if (hit[i]) qd[i] = t; }
    if (mute && !any && !P.helpOn) { mute = false; qd.length = 0; }
    if (any || Math.abs(g.axes[0]) + Math.abs(g.axes[1]) + Math.abs(g.axes[2]) + Math.abs(g.axes[3]) > 0.3) { P.last = t; if (!P.using) { use(true); if (!off()) wake = 1; } }
    if (wake) { if (any || Math.abs(g.axes[0]) + Math.abs(g.axes[1]) > 0.3) { if (wake === 1) { wake = 2; if (!P.vr) { if (!hello) { hello = true; greet(); } ensure(scope()); } } homeTick(b[8].pressed, dt); return; } wake = 0; } /* أول ضغطة تصحّي التركيز بس، ما تحرّكه ولا تختار */
    awake(P.using && t - P.last < 240000); homeTick(b[8].pressed, dt);
    if (P.helpOn) { if (hit[0] || hit[1]) help(false); else helpDraw(g); return; }
    var no = !P.using || P.vr || document.hidden || off(); if (no) wasOff = true; else if (wasOff) { wasOff = false; for (i = 0; i < 17; i++) hit[i] = false; } /* الزر اللي فتح القائمة ما يضغط فيها */
    if (no) { if (foc) { foc.classList.remove(cls); if (off()) { foc = null; scp = null; } } rep = 0; hx = hy = 0; return; }
    if (!hello) { hello = true; greet(); } if (t - freshT > 350) { freshT = t; ensure(scope()); }
    /* العصا: تبدأ من ٠٫٥٥ وتوقف تحت ٠٫٣٥. والأسهم الدائرية لو جت بزاوية نبقى على نفس المحور */
    var sx = g.axes[0], sy = g.axes[1], th = hx || hy ? 0.35 : 0.55, x = (b[15].pressed ? 1 : 0) - (b[14].pressed ? 1 : 0), y = (b[13].pressed ? 1 : 0) - (b[12].pressed ? 1 : 0);
    if (!x && !y) { if (Math.abs(sx) >= Math.abs(sy)) x = Math.abs(sx) > th ? (sx > 0 ? 1 : -1) : 0; else y = Math.abs(sy) > th ? (sy > 0 ? 1 : -1) : 0; } else if (x && y) { if (ax === 'x') y = 0; else x = 0; } else ax = x ? 'x' : 'y';
    hx = x; hy = y; var D = x + ',' + y; if (!x && !y) { rep = 0; lastD = ''; } else if (D !== lastD) { lastD = D; rep = 0.35; move(x, y); } else if ((rep -= dt) <= 0) { rep = 0.11; move(x, y); }
    var ry = g.axes[3]; if (Math.abs(ry) > 0.15) box(scope()).scrollBy(0, ry * Math.abs(ry) * 1700 * dt);
    if (hit[0] && !uh('a')) press(); if (hit[1] && !uh('b')) back(); if (hit[2]) hot('x'); if (hit[3]) hot('y'); if (hit[4] && !hot('lb')) tabs(-1); if (hit[5] && !hot('rb')) tabs(1); if (hit[6]) hot('lt'); if (hit[7]) hot('rt'); if (hit[9]) hot('start');
    qd.length = 0; /* القائمة أخذت الضغطة، ما توصل للعبة */
  }
  function greet() { var h = ui().hint; if (h === false) return; var k = 'pad_hi' + location.pathname, s = null; try { s = sessionStorage.getItem(k); sessionStorage.setItem(k, '1'); } catch (e) { /* */ } if (s) return; bar(h || [['A', 'اختيار'], ['B', 'رجوع'], ['⧉', 'كل الأزرار']], 6); }
  function go() { if (!run) { run = true; gone = 0; requestAnimationFrame(tick); } }

  P = window.Pad = {
    cfg: cfg, save: save, names: NAMES, glyph: glyph, bar: bar, rumble: rumble, goHome: goHome, layer: layer, draw: draw, help: help, helpOn: false, keys: keys, keyUse: keyUse, quiet: function () { mute = true; }, using: false, vr: false, last: 0, clicking: false,
    /* اليد الحالية بعد الترتيب (أو null) */
    get: function () { return out()[0] || null; }, get on() { return !!read()[0]; },
    /* بدون كتم وبدون ترتيب: لصفحة «يدي» بس */
    live: function () { return read()[0] || null; }, raw: function () { var g = read()[0]; return g ? g.raw : null; },
    /* العصي والزناد جاهزة للعبة: rx/ry فيها حساسية النظر وعكس المحور من إعداداتك */
    read: function (o) { o = o || {}; var g = out()[0]; if (!g) { o.on = false; o.lx = o.ly = o.rx = o.ry = o.lt = o.rt = 0; return o; } o.on = true; o.lx = g.axes[0]; o.ly = g.axes[1]; o.rx = P.curve(g.axes[2]) * cfg.sens; o.ry = P.curve(g.axes[3]) * cfg.sens * (cfg.invY ? -1 : 1); o.lt = g.buttons[6].value; o.rt = g.buttons[7].value; return o; },
    /* بداية ناعمة للتصويب، وسرعة كاملة بالنهاية */
    curve: function (v) { return v * (0.45 + 0.55 * Math.abs(v)); },
    down: function (i) { var g = out()[0]; return !!(g && g.buttons[i].pressed); },
    /* ضغطة وحدة: ترجع true مرة لكل ضغطة، وتنتظرك ٢٥٠ مللي ثانية لو اللعبة فوّتت فريم */
    /* الضغطة عمرها ربع ثانية. ولو الجهاز علّق لحظة والصورة تأخرت، تنتظر الصورة الجاية وما تضيع */
    take: function (i) { var n = performance.now(), g = n - (tk[i] || 0), t = qd[i]; tk[i] = n; if (!t || mute) return false; qd[i] = 0; return n - t < (g > 210 && g < 800 ? g + 40 : 250); },
    setCfg: function (o) { for (var k in o) cfg[k] = o[k]; save(); cfg = load(); P.cfg = cfg; }, cleanMap: cleanMap, focus: function (el) { mark(el, true); }, refocus: function () { if (foc) foc.classList.remove(cls); foc = null; scp = null; }, get focused() { return foc; }
  };
  /* ركّب المستمعين حتى قبل ما توصل اليد: هذا اللي يخلي كروم الأندرويد ياخذ أزرارها للصفحة بدل النظام */
  addEventListener('gamepadconnected', go); addEventListener('gamepaddisconnected', function () { read(); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden && read()[0]) go(); }); addEventListener('pageshow', function (e) { if (e.persisted) { prev = []; run = false; if (read()[0]) go(); } });
  ['pointerdown', 'mousedown', 'touchstart'].forEach(function (k) { addEventListener(k, function (e) { if (e.isTrusted && !P.clicking && !P.vr) use(false); }, { capture: true, passive: true }); });
  /* الأسهم وEnter من كيبورد حقيقي = رجعت للكيبورد (بس لو اليد ما انضغطت توها: بعض الأجهزة ترسل الاثنين) */
  addEventListener('keydown', function (e) { if (e.isTrusted && P.using && !P.vr && performance.now() - P.last > 400) use(false); }, true);
  if (nat && read()[0]) go(); else setTimeout(function () { if (nat && read()[0]) go(); }, 800);
})();
