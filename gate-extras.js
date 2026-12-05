/* 📝🎖️ بوابة عبدالله — ملاحظاتي + الأوسمة والمستوى
   - الملاحظات: فكرة / مهمة / خلل لكل لعبة أو فكرة منتج جديد. تنحفظ بالجهاز، وبالحساب لو مسجّل (دمج ذكي بين الأجهزة).
   - الأوسمة: تنفتح من استخدامك للبوابة (تشغيل، أيام، ملاحظات…) وتعطيك خبرة ومستوى.
   app.js يناديه: window.GateX.init(api) */
(function () {
  const TYPES = { idea: ["💡", "فكرة"], task: ["✅", "مهمة"], bug: ["🐞", "خلل"] };
  const GENERAL = { id: "", name: "💡 أفكار منتجات جديدة", short: "فكرة جديدة" };
  const GATE = { id: "_gate", name: "🏠 البوابة نفسها", short: "البوابة" };

  const BADGES = [
    { id: "first", ico: "🎮", name: "أول خطوة", desc: "شغّلت أول لعبة", xp: 100, ok: (c) => c.launches >= 1 },
    { id: "explorer", ico: "🧭", name: "المستكشف", desc: "جرّبت كل الألعاب", xp: 250, ok: (c) => c.apps.every((a) => c.played[a.id]) },
    { id: "marathon", ico: "🏃", name: "النَّفَس الطويل", desc: "شغّلت ٢٥ مرة", xp: 200, ok: (c) => c.launches >= 25 },
    { id: "regular", ico: "📅", name: "المواظب", desc: "دخلت البوابة ٣ أيام", xp: 150, ok: (c) => c.days >= 3 },
    { id: "loyal", ico: "🔥", name: "الوفي", desc: "دخلت البوابة ٧ أيام", xp: 300, ok: (c) => c.days >= 7 },
    { id: "owl", ico: "🦉", name: "ساهر الليل", desc: "دخلت بين ١٢ و٤ الفجر", xp: 100, ok: (c) => c.hour < 4 },
    { id: "dawn", ico: "🌅", name: "مع الفجر", desc: "دخلت بين ٤ و٧ الصبح", xp: 100, ok: (c) => c.hour >= 4 && c.hour < 7 },
    { id: "reader", ico: "📰", name: "المتابع", desc: "قريت كل التحديثات", xp: 100, ok: (c) => c.newsTotal > 0 && c.unseen === 0 },
    { id: "fan", ico: "⭐", name: "المعجب", desc: "أضفت لعبة للمفضلة", xp: 50, ok: (c) => c.favs > 0 },
    { id: "stylist", ico: "🎨", name: "صاحب الذوق", desc: "غيّرت ثيم البوابة", xp: 50, ok: (c) => c.theme !== "aurora" },
    { id: "idea", ico: "💡", name: "صاحب الفكرة", desc: "كتبت أول ملاحظة", xp: 100, ok: (c) => c.notes >= 1 },
    { id: "planner", ico: "🗂️", name: "المخطّط", desc: "كتبت ١٠ ملاحظات", xp: 200, ok: (c) => c.notes >= 10 },
    { id: "doer", ico: "🏁", name: "المنجز", desc: "أنجزت ٥ ملاحظات", xp: 200, ok: (c) => c.done >= 5 },
    { id: "hunter", ico: "🐞", name: "صائد الأخطاء", desc: "سجّلت ٣ أخطاء", xp: 150, ok: (c) => c.bugs >= 3 },
  ];

  let api, $, AR, notes, gate, pushT = {};
  const today = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const live = () => notes.list.filter((n) => !n.del);

  // ---------- دمج بين الأجهزة ----------
  function mergeNotes(a, b) {
    const m = new Map();
    [...((a && a.list) || []), ...((b && b.list) || [])].forEach((n) => { const o = m.get(n.id); if (!o || (n.u || 0) > (o.u || 0)) m.set(n.id, n); });
    const cut = Date.now() - 60 * 864e5; // نمسح آثار المحذوف بعد شهرين
    return { list: [...m.values()].filter((n) => !n.del || n.u > cut).sort((x, y) => y.t - x.t), updatedAt: Math.max((a && a.updatedAt) || 0, (b && b.updatedAt) || 0) };
  }
  function mergeGate(a, b) {
    a = a || {}; b = b || {};
    const badges = { ...(b.badges || {}) }; Object.entries(a.badges || {}).forEach(([k, t]) => { badges[k] = badges[k] ? Math.min(badges[k], t) : t; });
    const played = { ...(b.played || {}) }; Object.entries(a.played || {}).forEach(([k, v]) => { played[k] = Math.max(played[k] || 0, v); });
    const days = [...new Set([...(a.days || []), ...(b.days || [])])].sort().slice(-120);
    return { badges, played, days, launches: Math.max(a.launches || 0, b.launches || 0), since: Math.min(a.since || Infinity, b.since || Infinity, Date.now()), updatedAt: Math.max(a.updatedAt || 0, b.updatedAt || 0) };
  }
  const sig = (id, d) => (id === "_notes" ? JSON.stringify((d && d.list || []).map((n) => n.id + n.u)) : JSON.stringify([d && d.badges, d && d.played, d && d.days, d && d.launches]));

  function persist(id) {
    const d = id === "_notes" ? notes : gate; d.updatedAt = Date.now();
    api.store.set("save:" + id, d);
    const cloud = window.PortalSave && window.PortalSave.cloud; if (!cloud) return;
    clearTimeout(pushT[id]); pushT[id] = setTimeout(() => cloud.set(id, d).catch((e) => console.warn("notes sync", e)), 1200);
  }
  async function onCloud(cloud) {
    if (!cloud) return;
    for (const id of ["_notes", "_gate"]) {
      try {
        const c = await cloud.get(id), l = id === "_notes" ? notes : gate;
        const m = id === "_notes" ? mergeNotes(l, c) : mergeGate(l, c);
        if (id === "_notes") notes = m; else gate = m;
        api.store.set("save:" + id, m);
        if (sig(id, m) !== sig(id, c)) await cloud.set(id, m);
      } catch (e) { console.warn("gate sync", e); }
    }
    refresh(); check();
  }

  // ---------- الأوسمة ----------
  function ctx() {
    const L = live();
    return {
      apps: api.APPS, played: gate.played || {}, launches: gate.launches || 0, days: (gate.days || []).length, hour: new Date().getHours(),
      newsTotal: api.NEWS.length, unseen: api.unseenCount(), favs: api.favCount(), theme: api.theme(),
      notes: L.length, done: L.filter((n) => n.done).length, bugs: L.filter((n) => n.type === "bug").length,
    };
  }
  let queue = [], showing = false;
  function check() {
    const c = ctx(); let got = [];
    BADGES.forEach((b) => { if (!gate.badges[b.id] && b.ok(c)) { gate.badges[b.id] = Date.now(); got.push(b); } });
    if (got.length) { persist("_gate"); queue.push(...got); nextToast(); renderMe(); }
  }
  function nextToast() {
    if (showing || !queue.length || document.body.classList.contains("booting")) return;
    const b = queue.shift(); showing = true;
    $("#btIcon").textContent = b.ico; $("#btTitle").textContent = "وسام جديد: " + b.name; $("#btSub").textContent = b.desc + " · +" + AR(b.xp) + " خبرة";
    const t = $("#badgeToast"); t.hidden = false; api.Sfx.badge();
    clearTimeout(t._h); t._h = setTimeout(closeToast, 4200);
  }
  function closeToast() { $("#badgeToast").hidden = true; showing = false; setTimeout(nextToast, 350); }

  function xpInfo() {
    const L = live();
    const xp = BADGES.reduce((s, b) => s + (gate.badges[b.id] ? b.xp : 0), 0) + (gate.launches || 0) * 10 + (gate.days || []).length * 25 + Math.min(60, L.length) * 5 + L.filter((n) => n.done).length * 10;
    let lv = 1; while (xp >= 60 * lv * lv) lv++;
    const lo = 60 * (lv - 1) * (lv - 1), hi = 60 * lv * lv;
    return { xp, lv, k: (xp - lo) / (hi - lo), need: hi - xp };
  }
  function renderMe() {
    const x = xpInfo();
    const lvl = $("#meBtn .lvl") || $("#meBtn").appendChild(Object.assign(document.createElement("span"), { className: "lvl" }));
    lvl.textContent = AR(x.lv);
    if (!$("#meSheet").classList.contains("open")) return;
    $("#meLevel").textContent = AR(x.lv); $("#meRing").style.setProperty("--k", x.k.toFixed(3));
    $("#meName").textContent = api.userName() || "ضيف البوابة";
    $("#meSub").textContent = AR(x.xp) + " خبرة · باقي " + AR(x.need) + " للمستوى " + AR(x.lv + 1);
    $("#meXp").style.width = (x.k * 100).toFixed(1) + "%";
    const c = ctx(), st = $("#meStats"); st.innerHTML = "";
    [["📅", "أيام", AR(c.days)], ["🚀", "تشغيل", AR(c.launches)], ["🧭", "الألعاب", AR(c.apps.filter((a) => c.played[a.id]).length) + "/" + AR(c.apps.length)], ["📝", "ملاحظات", AR(c.notes)]].forEach(([i, k, v]) => {
      const d = document.createElement("div"); d.className = "stat"; d.innerHTML = "<small></small><b></b>"; d.firstChild.textContent = i + " " + k; d.lastChild.textContent = v; st.appendChild(d);
    });
    const n = BADGES.filter((b) => gate.badges[b.id]).length; $("#meCount").textContent = AR(n) + " من " + AR(BADGES.length);
    const g = $("#badgeGrid"); g.innerHTML = "";
    BADGES.forEach((b) => {
      const has = gate.badges[b.id], d = document.createElement("div"); d.className = "bdg" + (has ? " on" : "");
      d.innerHTML = '<span class="bi"></span><b></b><small></small>';
      d.querySelector(".bi").textContent = has ? b.ico : "🔒"; d.querySelector("b").textContent = b.name;
      d.querySelector("small").textContent = has ? api.fmtDay(has) : b.desc; d.title = b.desc;
      g.appendChild(d);
    });
  }

  // ---------- 📝 الملاحظات ----------
  const appName = (id) => (id === "" ? GENERAL.name : id === "_gate" ? GATE.name : (api.APPS.find((a) => a.id === id) || { name: id }).name);
  function addNote(app, type, text) {
    text = text.trim(); if (!text) return false;
    notes.list.unshift({ id: uid(), app, type, text: text.slice(0, 600), done: false, t: Date.now(), u: Date.now() });
    persist("_notes"); api.Sfx.select(); refresh(); check(); return true;
  }
  function patch(n, ch) { Object.assign(n, ch, { u: Date.now() }); persist("_notes"); refresh(); check(); }

  function composer(box, fixedApp) {
    box.innerHTML = ""; box.className = "composer";
    let type = "idea";
    if (fixedApp === undefined) {
      const sel = document.createElement("select"); sel.className = "text-input"; sel.setAttribute("aria-label", "لأي لعبة؟");
      [GENERAL, ...api.APPS, GATE].forEach((a) => { const o = document.createElement("option"); o.value = a.id; o.textContent = a.id === "" || a.id === "_gate" ? a.name : "🎮 " + a.name; sel.appendChild(o); });
      sel.value = api.store.get("noteApp", ""); if (sel.selectedIndex < 0) sel.value = "";
      sel.onchange = () => api.store.set("noteApp", sel.value);
      box.appendChild(sel); box._sel = sel;
    }
    const seg = document.createElement("div"); seg.className = "seg";
    Object.entries(TYPES).forEach(([k, [i, l]]) => {
      const b = document.createElement("button"); b.type = "button"; b.textContent = i + " " + l; b.className = k === type ? "active" : "";
      b.onclick = () => { type = k; seg.querySelectorAll("button").forEach((x) => x.classList.toggle("active", x === b)); api.Sfx.move(); ta.focus(); };
      seg.appendChild(b);
    });
    const ta = document.createElement("textarea"); ta.className = "text-input"; ta.rows = 3; ta.maxLength = 600;
    ta.placeholder = fixedApp !== undefined ? "اكتب فكرة أو مهمة أو خلل لاحظته في " + appName(fixedApp) + "…" : "اكتب فكرتك… مثلاً: «لعبة سباق بالجمال» أو «أضيف خريطة للوادي»";
    const add = document.createElement("button"); add.type = "button"; add.className = "primary small"; add.textContent = "＋ أضف الملاحظة";
    const go = () => { if (addNote(fixedApp !== undefined ? fixedApp : box._sel.value, type, ta.value)) { ta.value = ""; add.textContent = "✓ انحفظت"; setTimeout(() => (add.textContent = "＋ أضف الملاحظة"), 1200); } else ta.focus(); };
    add.onclick = go; ta.onkeydown = (e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); go(); } e.stopPropagation(); };
    box.append(seg, ta, add);
  }

  const FILTERS = { all: "كل الملاحظات", open: "اللي ما خلصت", idea: "💡 الأفكار", task: "✅ المهام", bug: "🐞 الأخطاء", done: "🏁 المنجزة" };
  const pass = (n, f) => f === "all" || (f === "open" ? !n.done : f === "done" ? n.done : n.type === f);

  function noteRow(n) {
    const r = document.createElement("div"); r.className = "note" + (n.done ? " done" : "") + " t-" + n.type;
    const ck = document.createElement("button"); ck.type = "button"; ck.className = "n-ck"; ck.setAttribute("aria-label", n.done ? "رجّعها" : "خلصت"); ck.textContent = n.done ? "✓" : "";
    ck.onclick = () => { patch(n, { done: !n.done }); if (!n.done) api.Sfx.back(); else api.Sfx.select(); };
    const body = document.createElement("div"); body.className = "n-txt";
    const p = document.createElement("p"); p.textContent = TYPES[n.type][0] + " " + n.text;
    const m = document.createElement("small"); m.textContent = TYPES[n.type][1] + " · " + api.fmtDay(n.t) + (n.u - n.t > 60000 ? " · عُدّلت" : "");
    body.append(p, m);
    const ed = document.createElement("button"); ed.type = "button"; ed.className = "n-act"; ed.textContent = "✏️"; ed.setAttribute("aria-label", "عدّل");
    ed.onclick = () => {
      const t = document.createElement("textarea"); t.className = "text-input"; t.value = n.text; t.rows = 3; t.maxLength = 600;
      const sv = document.createElement("button"); sv.type = "button"; sv.className = "primary small"; sv.textContent = "حفظ";
      const save = () => { const v = t.value.trim(); if (v && v !== n.text) patch(n, { text: v }); else refresh(); };
      sv.onclick = save; t.onkeydown = (e) => { e.stopPropagation(); if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) save(); if (e.key === "Escape") refresh(); };
      body.replaceChildren(t, sv); t.focus();
    };
    const del = document.createElement("button"); del.type = "button"; del.className = "n-act"; del.textContent = "🗑️"; del.setAttribute("aria-label", "احذف");
    del.onclick = () => {
      if (!del.classList.contains("sure")) { del.classList.add("sure"); del.textContent = "متأكد؟"; setTimeout(() => { del.classList.remove("sure"); del.textContent = "🗑️"; }, 2600); return; }
      patch(n, { del: true }); api.Sfx.back();
    };
    r.append(ck, body, ed, del); return r;
  }
  function renderList(box, f, onlyApp) {
    box.innerHTML = "";
    const L = live().filter((n) => (onlyApp === undefined || n.app === onlyApp) && pass(n, f));
    if (!L.length) { box.innerHTML = '<p class="muted center notes-empty">' + (live().length || onlyApp !== undefined ? "ما فيه ملاحظات هنا للحين ✍️" : "دفترك فاضي… أول فكرة تكتبها تفتح لك وسام 💡") + "</p>"; return; }
    if (onlyApp !== undefined) { L.forEach((n) => box.appendChild(noteRow(n))); return; }
    const order = [GENERAL.id, ...api.APPS.map((a) => a.id), GATE.id];
    const groups = [...new Set(L.map((n) => n.app))].sort((a, b) => order.indexOf(a) - order.indexOf(b));
    groups.forEach((g) => {
      const items = L.filter((n) => n.app === g), h = document.createElement("div"); h.className = "n-group";
      const a = api.APPS.find((x) => x.id === g);
      if (a && api.smallOf(a)) { const im = document.createElement("img"); im.src = api.smallOf(a); im.alt = ""; h.appendChild(im); }
      const b = document.createElement("b"); b.textContent = a ? a.name : appName(g); const s = document.createElement("small"); s.textContent = AR(items.length);
      h.append(b, s); box.appendChild(h); items.forEach((n) => box.appendChild(noteRow(n)));
    });
  }
  function exportText() {
    const L = live(); if (!L.length) return "";
    const order = [GENERAL.id, ...api.APPS.map((a) => a.id), GATE.id];
    let out = "📝 ملاحظاتي — " + api.brand + "\n";
    [...new Set(L.map((n) => n.app))].sort((a, b) => order.indexOf(a) - order.indexOf(b)).forEach((g) => {
      out += "\n■ " + appName(g).replace(/^\S+\s/, (m) => (g === "" || g === "_gate" ? "" : m)) + "\n";
      L.filter((n) => n.app === g).forEach((n) => { out += (n.done ? "  [✓] " : "  [ ] ") + TYPES[n.type][0] + " " + n.text + "\n"; });
    });
    return out;
  }

  let detailApp = null;
  function refresh() {
    const open = live().filter((n) => !n.done && n.type !== "idea").length;
    const dot = $("#notesDot"); dot.hidden = !open; dot.textContent = open > 9 ? "+٩" : AR(open);
    if ($("#notesSheet").classList.contains("open")) renderList($("#notesList"), $("#notesFilter").value || "all");
    if (detailApp) {
      const n = live().filter((x) => x.app === detailApp.id).length; $("#dNotesN").textContent = n ? AR(n) : "";
      renderList($("#dNotes .n-list"), "all", detailApp.id);
    }
    renderMe();
  }

  window.GateX = {
    init(a) {
      api = a; $ = a.$; AR = a.AR;
      notes = mergeNotes(api.store.get("save:_notes", null), null);
      gate = mergeGate(api.store.get("save:_gate", null), null);
      const f = $("#notesFilter"); Object.entries(FILTERS).forEach(([k, v]) => { const o = document.createElement("option"); o.value = k; o.textContent = v; f.appendChild(o); });
      f.value = api.store.get("noteFilter", "all"); f.onchange = () => { api.store.set("noteFilter", f.value); refresh(); };
      $("#notesBtn").onclick = () => { composer($("#notesComposer")); api.openSheet("#notesSheet"); refresh(); };
      $("#meBtn").onclick = () => { api.openSheet("#meSheet"); renderMe(); };
      $("#btClose").onclick = (e) => { e.stopPropagation(); closeToast(); };
      $("#badgeToast").onclick = () => { closeToast(); api.openSheet("#meSheet"); renderMe(); };
      $("#notesCopy").onclick = async () => {
        const t = exportText(), b = $("#notesCopy"); if (!t) return;
        try { await navigator.clipboard.writeText(t); } catch { const x = document.createElement("textarea"); x.value = t; document.body.appendChild(x); x.select(); try { document.execCommand("copy"); } catch {} x.remove(); }
        b.textContent = "✓ انتسخت — الصقها وين ما تبي"; setTimeout(() => (b.textContent = "📋 نسخ الكل"), 2200);
      };
      refresh();
    },
    event(kind, app) {
      if (kind === "visit") { const d = today(); if (!gate.days.includes(d)) { gate.days.push(d); persist("_gate"); } }
      if (kind === "launch" && app) { gate.launches = (gate.launches || 0) + 1; gate.played[app.id] = (gate.played[app.id] || 0) + 1; persist("_gate"); }
      check(); if (kind === "entered") nextToast();
    },
    renderDetail(a) {
      detailApp = a; const box = $("#dNotes"); box.innerHTML = "";
      const c = document.createElement("div"); composer(c, a.id);
      const l = document.createElement("div"); l.className = "n-list";
      box.append(c, l); refresh();
    },
    closeDetail() { detailApp = null; },
    countFor: (id) => live().filter((n) => n.app === id && !n.done).length,
    onCloud,
    clear() { api.store.del("save:_notes"); api.store.del("save:_gate"); notes = mergeNotes(null, null); gate = mergeGate(null, null); refresh(); },
  };
})();
