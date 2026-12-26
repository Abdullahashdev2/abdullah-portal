/* 📺 «مدار» على التلفزيون: صفوف كبيرة بالريموت، وكل شي ينفتح بوضع التلفزيون (خفيف) وزر الرجوع يرجعك هنا.
   ما تتفعّل لحالها: تفتحها من رابطها /tv/ (أو زر التلفزيون بالبوابة). وعلامة «من التلفزيون» تعيش بهالتبويب بس (sessionStorage)،
   وتنمسح لما تروح للواجهة العادية. مكتوبة بأسلوب قديم شوي عشان تشتغل على متصفحات التلفزيون القديمة. */
(function () {
  'use strict';
  var C = window.PORTAL || { apps: [], news: [] };
  var $ = function (id) { return document.getElementById(id); };
  try { sessionStorage.setItem('midar_tv', '1'); } catch (e) {}

  /* ---------- المحتوى ---------- */
  var ORDER = ['ninja-worlds', 'sleep', 'saeq-albatal', 'memory-game', 'ali-draws'];
  var SM = { sleep: '/tv/img/sleep-sm.webp' };
  var now = Date.now();
  function fresh(id) { for (var i = 0; i < (C.news || []).length; i++) { var n = C.news[i]; if (n.app === id && now - Date.parse(n.date) < 4 * 864e5) return true; } return false; }
  function saved(id) { try { var s = JSON.parse(localStorage.getItem('portal:save:' + id) || 'null'); return s && s.summary ? String(s.summary).slice(0, 60) : ''; } catch (e) { return ''; } }
  function abs(u) { return !u ? '' : /^(https?:)?\//.test(u) ? u : '/' + u; }
  function withTV(u) { return u + (u.indexOf('?') >= 0 ? '&' : '?') + 'tv=1&from=tv'; }
  var apps = (C.apps || []).filter(function (a) { return !a.hidden; }).sort(function (a, b) { var x = ORDER.indexOf(a.id), y = ORDER.indexOf(b.id); return (x < 0 ? 99 : x) - (y < 0 ? 99 : y); });
  var SCENES = [
    ['fire', 'المدفأة', '🔥', 'حطب يحترق وجمر يتوهّج، ومطر برّا'], ['rain', 'مطر على شبّاك الكوخ', '🌧️', 'قطرات على الزجاج وأضواء بعيدة، ودفا النار جوّا'],
    ['aurora', 'الشفق فوق البحيرة', '🌌', 'أنوار الشمال تتمايل فوق الجبال والماء'], ['moon', 'بحر القمر', '🌊', 'أمواج هادية وطريق القمر على الماء'],
    ['camp', 'نار المخيم بالصحراء', '🏜️', 'نار صغيرة تحت درب التبّانة بين الطعوس'], ['snow', 'كوخ في الثلج', '❄️', 'ثلج يتساقط وشبابيك دافئة ودخان المدخنة'],
    ['forest', 'غابة المطر', '🌲', 'مطر بين الأشجار والضباب، ودوائر على البركة'], ['candle', 'شموع هادية', '🕯️', 'ثلاث شموع تتراقص بالظلام'],
    ['deep', 'تحت البحر', '🫧', 'أشعة وفقاعات وأعشاب تتمايل'], ['coffee', 'قهوة والمطر', '☕', 'كوب دافي وبخار، ومطر على الشبّاك']
  ];
  var ROWS = [
    { t: '🎮 العب وروّق', items: apps.map(function (a) {
      var m = []; if (a.version) m.push('الإصدار ' + a.version); var s = saved(a.id); if (s) m.push('🏆 ' + s); if (a.id === 'ninja-worlds') m.push('📺 وضع التلفزيون الخفيف');
      if (a.id === 'sleep') m.push('🎬 المشاهد فيديو 4K');
      return { kind: a.genre || '', name: a.name, desc: a.description || a.tagline || '', meta: m, img: SM[a.id] || (a.cover ? abs(a.cover.replace(/\.webp(\?.*)?$/, '-sm.webp')) : ''), hero: abs(a.cover || ''), url: withTV('/' + a.url.replace(/^\//, '')), isNew: fresh(a.id), app: a.id };
    }) },
    { t: '🌙 روقان: مشاهد 4K', items: SCENES.map(function (s) {
      return { kind: '🌙 روقان', name: s[2] + ' ' + s[1], desc: s[3] + '.', meta: ['🎬 فيديو 4K بحلقة ما تنقطع', '🔊 صوت هادي معه'], img: '/tv/img/' + s[0] + '.webp', hero: '/rawqan/live/vid/' + s[0] + '.webp?v=1', url: withTV('/rawqan/?live=' + s[0]) };
    }) },
    { t: '🧰 أدوات', items: [
      { kind: '🧰 أدوات', name: '🔧 فحص التلفزيون', desc: 'يقيس تلفزيونك: كرت الشاشة، وأنواع الفيديو اللي يشغّلها، وسرعة روقان واللعبة. صوّر النتيجة وأرسلها.', meta: ['دقيقتين تقريباً'], ico: '🔧', url: '/tvcheck.html' },
      { kind: '🧰 أدوات', name: '🏡 الواجهة العادية', desc: 'البوابة الكاملة بكل تفاصيلها. أثقل على التلفزيون، والأفضل للجوال والكمبيوتر.', meta: [], ico: '🏡', url: '/', plain: true },
      { kind: '🧰 أدوات', name: '↻ حدّث الصفحة', desc: 'لو شي ما طلع صح، أو نزل تحديث جديد.', meta: [], ico: '↻', reload: true }
    ] }
  ];
  /* الصور الصغيرة لو ما لقيناها: نرجع للصورة الكبيرة */
  var KNOWN_SM = { 'ali-draws': 1, 'memory-game': 1, 'ninja-worlds': 1, 'saeq-albatal': 1 };
  ROWS[0].items.forEach(function (it) { if (!SM[it.app] && !KNOWN_SM[it.app]) it.img = it.hero; });

  /* ---------- الرسم ---------- */
  var rowsIn = $('rowsIn'), rowEls = [], tiles = [], tracks = [];
  ROWS.forEach(function (R, r) {
    var row = document.createElement('section'); row.className = 'row';
    var h = document.createElement('h2'); h.textContent = R.t; row.appendChild(h);
    var tr = document.createElement('div'); tr.className = 'track'; row.appendChild(tr);
    tiles[r] = R.items.map(function (it, i) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'tile' + (it.ico ? ' tool' : ''); b.tabIndex = -1;
      if (it.img) { var im = document.createElement('img'); im.alt = ''; im.decoding = 'async'; im.loading = r > 1 ? 'lazy' : 'eager'; im.src = it.img; im.onerror = function () { if (it.hero && im.src.indexOf(it.hero) < 0) im.src = it.hero; }; b.appendChild(im); }
      else { var ic = document.createElement('div'); ic.className = 'ico'; ic.textContent = it.ico || '•'; b.appendChild(ic); }
      var nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = it.name; b.appendChild(nm);
      if (it.isNew) { var nw = document.createElement('span'); nw.className = 'new'; nw.textContent = 'جديد'; b.appendChild(nw); }
      b.addEventListener('click', function () { pos.r = r; pos.c[r] = i; paint(); go(); });
      tr.appendChild(b); return b;
    });
    rowsIn.appendChild(row); rowEls.push(row); tracks.push(tr);
  });

  /* ---------- المكان (يتذكّر وين كنت لما ترجع) ---------- */
  var pos = { r: 0, c: [0, 0, 0] };
  try { var sv = JSON.parse(sessionStorage.getItem('tv:pos') || 'null'); if (sv && sv.c && sv.c.length === 3) pos = sv; } catch (e) {}
  pos.r = Math.max(0, Math.min(ROWS.length - 1, pos.r | 0)); for (var k = 0; k < 3; k++) pos.c[k] = Math.max(0, Math.min(ROWS[k].items.length - 1, pos.c[k] | 0));

  var heroT = 0, heroCur = '', heroA = $('hA'), heroB = $('hB'), heroTok = 0;
  function hero(src) {
    if (src === heroCur) return; heroCur = src; clearTimeout(heroT); var tok = ++heroTok;
    if (!src) { heroA.className = ''; heroB.className = ''; return; }
    /* ننتظر شوي: لو تتنقّل بسرعة ما نحمّل كل صورة بالطريق */
    heroT = setTimeout(function () {
      var next = heroA.className === 'on' ? heroB : heroA, prev = next === heroA ? heroB : heroA;
      next.onload = function () { if (tok !== heroTok) return; next.className = 'on'; prev.className = ''; setTimeout(function () { if (tok === heroTok && prev.className !== 'on') prev.removeAttribute('src'); }, 600); };
      next.onerror = function () { if (tok === heroTok) { next.className = ''; prev.className = ''; } };
      next.src = src;
    }, 140);
  }
  function stepOf(r) { var t = tiles[r][0]; if (!t) return 0; var cs = getComputedStyle(t); return t.offsetWidth + (parseFloat(cs.marginLeft) || 0); }
  function paint() {
    for (var r = 0; r < tiles.length; r++) for (var i = 0; i < tiles[r].length; i++) { var on = r === pos.r && i === pos.c[r]; tiles[r][i].className = tiles[r][i].className.replace(/ ?\bf\b/g, '') + (on ? ' f' : ''); }
    for (var r2 = 0; r2 < tracks.length; r2++) {
      var step = stepOf(r2), vis = Math.max(1, Math.floor((tracks[r2].clientWidth * 0.9) / Math.max(1, step))), shift = Math.max(0, Math.min(pos.c[r2] - (vis - 2), tiles[r2].length - vis)) * step;
      tracks[r2].style.transform = 'translateX(' + Math.max(0, shift) + 'px)';
    }
    rowsIn.style.transform = 'translateY(' + (-rowEls[pos.r].offsetTop) + 'px)';
    var it = ROWS[pos.r].items[pos.c[pos.r]];
    $('iKind').textContent = it.kind || ''; $('iName').textContent = it.name; $('iDesc').textContent = it.desc || '';
    var meta = $('iMeta'); meta.textContent = ''; (it.meta || []).forEach(function (m) { var s = document.createElement('span'); s.textContent = m; meta.appendChild(s); });
    $('iGo').textContent = it.reload ? 'OK · حدّث' : 'OK · افتح';
    hero(it.hero || '');
    try { sessionStorage.setItem('tv:pos', JSON.stringify(pos)); } catch (e) {}
    try { tiles[pos.r][pos.c[pos.r]].focus({ preventScroll: true }); } catch (e) {}
  }

  function go() {
    var it = ROWS[pos.r].items[pos.c[pos.r]]; if (!it) return;
    if (it.reload) { location.reload(); return; }
    if (it.plain) { try { sessionStorage.removeItem('midar_tv'); } catch (e) {} location.href = it.url; return; }
    $('oImg').src = it.img || ''; $('oImg').style.display = it.img ? '' : 'none'; $('oName').textContent = it.name; $('open').className = 'on';
    /* نفرّغ الصورة الكبيرة قبل ما ننتقل: الذاكرة للتطبيق اللي بيفتح */
    setTimeout(function () { heroA.removeAttribute('src'); heroB.removeAttribute('src'); location.href = it.url; }, 220);
  }

  function move(dr, dc) {
    if (dr) { pos.r = Math.max(0, Math.min(ROWS.length - 1, pos.r + dr)); }
    if (dc) { pos.c[pos.r] = Math.max(0, Math.min(ROWS[pos.r].items.length - 1, pos.c[pos.r] + dc)); }
    paint();
  }
  addEventListener('keydown', function (e) {
    var k = e.key, kc = e.keyCode;
    /* يمين/يسار: الصف من اليمين لليسار (عربي)، فاليسار = اللي بعده */
    if (k === 'ArrowLeft' || kc === 37) move(0, 1);
    else if (k === 'ArrowRight' || kc === 39) move(0, -1);
    else if (k === 'ArrowUp' || kc === 38) move(-1, 0);
    else if (k === 'ArrowDown' || kc === 40) move(1, 0);
    else if (k === 'Enter' || k === 'NumpadEnter' || k === ' ' || kc === 13 || kc === 23) go();
    else return;
    e.preventDefault();
  });

  /* 🎮 يد التحكم (لو فيه وحدة موصولة): العصا والأسهم تتنقّل، A تفتح */
  var padOn = false, padPrev = {}, padCool = 0, padLast = 0;
  addEventListener('gamepadconnected', function () { if (!padOn) { padOn = true; requestAnimationFrame(pad); } });
  function pad(t) {
    var gp = null; try { var l = navigator.getGamepads ? navigator.getGamepads() : []; for (var i = 0; i < l.length; i++) if (l[i]) { gp = l[i]; break; } } catch (e) {}
    if (!gp) { padOn = false; return; }
    var dt = padLast ? t - padLast : 16; padLast = t; padCool = Math.max(0, padCool - dt);
    var b = function (i) { return !!(gp.buttons[i] && gp.buttons[i].pressed); }, ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
    var L = b(14) || ax < -0.6, R = b(15) || ax > 0.6, U = b(12) || ay < -0.6, D = b(13) || ay > 0.6;
    if (padCool <= 0) { if (L) { move(0, 1); padCool = 220; } else if (R) { move(0, -1); padCool = 220; } else if (U) { move(-1, 0); padCool = 260; } else if (D) { move(1, 0); padCool = 260; } }
    if (!(L || R || U || D)) padCool = 0;
    if (b(0) && !padPrev.a) go(); padPrev.a = b(0);
    requestAnimationFrame(pad);
  }

  function tick() { try { $('clock').textContent = new Date().toLocaleTimeString('ar-SA', { hour: 'numeric', minute: '2-digit' }); } catch (e) { $('clock').textContent = ''; } }
  tick(); setInterval(tick, 15000);
  /* لما ترجع بزر الرجوع (الصفحة محفوظة بالذاكرة): نشيل شاشة «يفتح» ونرجّع الخلفية */
  addEventListener('pageshow', function (e) { $('open').className = ''; if (e.persisted) { heroCur = ''; paint(); } });
  addEventListener('resize', function () { paint(); });
  paint();
})();
