/* ============================================================
   🎮 أداة حفظ التقدم للألعاب
   أضفها في أي لعبة داخل مجلد apps:
     <script src="../portal-sdk.js"></script>
   ثم:
     const data = await Game.load("my-game");   // يرجع آخر حفظ أو null
     Game.save("my-game", { level: 3, summary: "المرحلة 3" });
   - summary: نص قصير يظهر على بطاقة اللعبة في البوابة
   - score: رقم يدخل لوحة المتصدرين (لازم leaderboard مفعّل للعبة في config.js)
   - يحفظ في الحساب إذا سجّل الشخص دخول، وإلا في الجهاز
   ============================================================ */
(function () {
  function portal() {
    try { return window.parent !== window && window.parent.PortalSave ? window.parent.PortalSave : null; }
    catch (e) { return null; }
  }
  const key = (id) => "portal:save:" + id;
  window.Game = {
    load(id) {
      const p = portal();
      if (p) return p.load(id);
      try { return Promise.resolve(JSON.parse(localStorage.getItem(key(id)))); }
      catch (e) { return Promise.resolve(null); }
    },
    // 🔒 الصلاحيات: { paywall, plus, items, has(item, tier) } — لو اللعبة برّا البوابة: كل شي مفتوح (إلا لو ?paywall=1 للتجربة)
    access() {
      let a = null; try { a = window.parent !== window && window.parent.PortalAccess ? window.parent.PortalAccess : null; } catch (e) {}
      const test = /[?&]paywall=1\b/.test(location.search);
      const info = a ? a.info() : { paywall: test, plus: false, plusUntil: 0, items: [], plan: { name: "عالمي+", ico: "⭐" } };
      if (test) info.paywall = true;
      info.has = (item, tier = "plus") => !info.paywall || !tier || tier === "free" || info.items.includes(item) || (tier === "plus" && info.plus);
      return info;
    },
    save(id, data) {
      const p = portal();
      if (p) return p.save(id, data);
      try { localStorage.setItem(key(id), JSON.stringify({ ...data, updatedAt: Date.now() })); } catch (e) {}
      return Promise.resolve();
    },
  };
})();

/* 📺 وضع التلفزيون للتطبيقات (لما تنفتح من صفحة /tv/ بدون البوابة):
   - الأسهم تنقّل بين الأزرار والبطاقات (الأقرب بالاتجاه)، وOK تضغط، وزر الرجوع يرجّع لقائمة التلفزيون.
   - اللعبة اللي عندها تنقّل خاص فيها تعرّف window.PortalTVNav = () => false (أو ترجع false بشاشة اللعب نفسها).
   - ما يشتغل داخل البوابة ولا على الجوال العادي: بس مع ?tv=1 أو علامة التبويب midar_tv. */
(function () {
  var on = false;
  try { on = window.parent === window && (/[?&]tv=1\b/.test(location.search) || sessionStorage.getItem("midar_tv") === "1"); } catch (e) {}
  if (!on) return;
  window.PortalTV = true;
  var st = document.createElement("style");
  /* حلقتين (غامقة داخل بيضاء) عشان تبان على الخلفيات الفاتحة والغامقة */
  st.textContent = ".ptv-f{outline:4px solid #111827 !important;outline-offset:2px !important;box-shadow:0 0 0 9px #fff !important}";
  (document.head || document.documentElement).appendChild(st);
  var cur = null;
  var allowed = function () { try { return typeof window.PortalTVNav !== "function" || window.PortalTVNav() !== false; } catch (e) { return true; } };
  function visible(el) {
    if (!el.getClientRects().length) return false;
    var r = el.getBoundingClientRect(); if (r.width < 8 || r.height < 8 || r.right < 0 || r.left > innerWidth) return false;
    var cs = getComputedStyle(el); if (cs.visibility === "hidden" || +cs.opacity === 0 || cs.pointerEvents === "none") return false;
    /* تحت أو فوق الشاشة (الصفحة تنزل): نقبله، ولما يتركّز تنزل الصفحة له */
    if (r.bottom < 0 || r.top > innerHeight) return reachable(el, r);
    var x = Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), y = Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2)), top = document.elementFromPoint(x, y);
    return !top || top === el || el.contains(top) || top.contains(el);
  }
  /* عنصر برّا الشاشة: نقبله بس لو التمرير يوصله (مو داخل لوح مقفول بـ overflow:hidden، ولا ثابت برّا الشاشة) */
  function reachable(el, r) {
    for (var a = el; a && a !== document.body && a !== document.documentElement; a = a.parentElement) {
      var cs = getComputedStyle(a);
      /* وصلنا لصندوق يتمرّر (حتى لو هو نفسه ثابت): التمرير يجيب العنصر، بشرط الصندوق نفسه على الشاشة */
      if (a !== el && /auto|scroll/.test(cs.overflowY) && a.scrollHeight > a.clientHeight + 4) { var sr = a.getBoundingClientRect(); return sr.bottom > 0 && sr.top < innerHeight; }
      if (cs.position === "fixed") return false;
      if (a === el) continue;
      var hy = /hidden|clip/.test(cs.overflowY), hx = /hidden|clip/.test(cs.overflowX);
      if (hy || hx) { var pr = a.getBoundingClientRect(); if ((hy && (r.bottom <= pr.top || r.top >= pr.bottom)) || (hx && (r.right <= pr.left || r.left >= pr.right))) return false; }
    }
    return true;
  }
  function cands() {
    var out = [], all = document.body.getElementsByTagName("*");
    for (var i = 0; i < all.length; i++) {
      var el = all[i], tg = el.tagName;
      var ok = tg === "BUTTON" || (tg === "A" && el.hasAttribute("href")) || tg === "SELECT" || (tg === "INPUT" && el.type !== "hidden" && el.type !== "file") || el.getAttribute("role") === "button" || (el.hasAttribute("tabindex") && el.tabIndex >= 0) || typeof el.onclick === "function";
      if (ok && !el.disabled && visible(el)) out.push(el);
    }
    return out;
  }
  function mark(el) {
    if (cur && cur !== el) cur.classList.remove("ptv-f");
    cur = el; if (!el) return;
    el.classList.add("ptv-f");
    try { if (document.activeElement !== el) { if (el.tabIndex < 0 && !/^(BUTTON|A|INPUT|SELECT)$/.test(el.tagName)) el.tabIndex = 0; el.focus({ preventScroll: true }); } } catch (e) {}
    try { el.scrollIntoView({ block: "center", inline: "nearest" }); } catch (e) {}
  }
  function move(dx, dy) {
    var list = cands(); if (!list.length) return;
    var from = cur && document.body.contains(cur) && visible(cur) ? cur : null;
    if (!from) { mark(list[0]); return; }
    var a = from.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2, best = null, bs = 1e9;
    for (var i = 0; i < list.length; i++) {
      var el = list[i]; if (el === from || el.contains(from) || from.contains(el)) continue;
      var b = el.getBoundingClientRect(), bx = b.left + b.width / 2, by = b.top + b.height / 2, ddx = bx - ax, ddy = by - ay;
      var along = dx ? ddx * dx : ddy * dy; if (along <= 4) continue;
      var side = dx ? Math.abs(ddy) : Math.abs(ddx), s = along + side * 2.2;
      if (s < bs) { bs = s; best = el; }
    }
    if (best) mark(best);
  }
  function home() { try { if (document.referrer && new URL(document.referrer).pathname.indexOf("/tv") === 0 && history.length > 1) { history.back(); return; } } catch (e) {} location.href = "/tv/"; }
  /* نسمع على window بآخر مرحلة: لو التطبيق نفسه تعامل مع الزر (preventDefault) ما نتدخّل */
  window.addEventListener("keydown", function (e) {
    if (e.defaultPrevented || !allowed()) return;
    var k = e.key, kc = e.keyCode, t = e.target, typing = t && (t.tagName === "TEXTAREA" || (t.tagName === "INPUT" && !/^(range|checkbox|radio|button|submit|color)$/.test(t.type)) || t.isContentEditable);
    var back = k === "GoBack" || k === "BrowserBack" || kc === 10009 || kc === 461 || ((k === "Backspace" || k === "Escape") && !typing);
    if (back) { e.preventDefault(); home(); return; }
    if (typing && (k === "ArrowLeft" || k === "ArrowRight")) return;
    if (t && t.tagName === "INPUT" && t.type === "range" && (k === "ArrowLeft" || k === "ArrowRight")) return;
    if (k === "ArrowLeft") { move(-1, 0); e.preventDefault(); }
    else if (k === "ArrowRight") { move(1, 0); e.preventDefault(); }
    else if (k === "ArrowUp") { move(0, -1); e.preventDefault(); }
    else if (k === "ArrowDown") { move(0, 1); e.preventDefault(); }
    else if ((k === "Enter" || kc === 13 || kc === 23) && cur && document.body.contains(cur) && !/^(BUTTON|A|INPUT|SELECT|TEXTAREA)$/.test(cur.tagName)) { cur.click(); e.preventDefault(); }
  });
  /* التطبيق ركّز على شي بنفسه: نمشي معه */
  document.addEventListener("focusin", function (e) { var t = e.target; if (t && t !== cur && t.classList && t !== document.body && allowed()) mark(t); });
  /* أول ما تفتح: نركّز على أول زر عشان الريموت يعرف وين هو */
  addEventListener("load", function () { setTimeout(function () { if (!allowed() || (cur && document.body.contains(cur))) return; var l = cands(); if (l.length) mark(l[0]); }, 700); });
})();
