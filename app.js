/* 🎮 مدار (بوابة الألعاب والتطبيقات) — محرّك الواجهة
   شاشة تشغيل، بطل سينمائي للعبة المختارة، رف ألعاب، تحديثات، صفحة لكل لعبة، تشغيل بانتقال،
   أصوات واجهة، ويد تحكم/كيبورد. ويحافظ على نفس الواجهات اللي يستخدمها auth.js و cast.js و tvhome.js */
(function () {
  const C = window.PORTAL;
  const $ = (s) => document.querySelector(s);
  const root = document.documentElement;
  const B = C.brand || { name: C.title, en: "", tagline: C.subtitle };

  // ---------- تخزين آمن ----------
  const store = {
    get(k, d) { try { const v = localStorage.getItem("portal:" + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem("portal:" + k, JSON.stringify(v)); } catch {} },
    del(k) { try { localStorage.removeItem("portal:" + k); } catch {} },
  };
  C.apps.forEach((a) => {
    if (!a.id) a.id = (a.url || a.name).replace(/^https?:\/\//, "").replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase() || a.name;
  });
  const APPS = C.apps.filter((a) => !a.hidden);

  // ---------- حفظ التقدم (الجهاز + الحساب) ----------
  let _cloud = null;
  const PortalSave = {
    get cloud() { return _cloud; },
    set cloud(c) { _cloud = c; if (c && window.GateX) window.GateX.onCloud(c); },
    async load(id) {
      const local = store.get("save:" + id, null);
      if (this.cloud) { try { const c = await this.cloud.get(id); if (c) { store.set("save:" + id, c); return c; } } catch {} }
      return local;
    },
    async save(id, data) {
      data = { ...data, updatedAt: Date.now() };
      store.set("save:" + id, data);
      renderGrid(); renderProgress(); paintHero(true);
      if (this.cloud) {
        try { await this.cloud.set(id, data); } catch (e) { console.warn("cloud save failed", e); }
        const scores = data.scores || (typeof data.score === "number" ? { [id]: data.score } : {});
        for (const [bid, v] of Object.entries(scores)) {
          if (typeof v === "number" && v > 0) { try { await this.cloud.submitScore(bid, v); } catch (e) { console.warn("score failed", e); } }
        }
      }
    },
  };
  window.PortalSave = PortalSave;

  // ---------- 🔒 الأقفال والصلاحيات (اشتراك «عالمي+» والعوالم الخاصة) ----------
  // المفتاح الرئيسي PORTAL.access.paywall: لو مطفّي كل شي مفتوح. الصلاحيات الحقيقية تنكتب من السيرفر بس (/api/redeem)،
  // وهنا نسخة للعرض. (القفل بالمتصفح يمنع العادي — المحتوى المدفوع الحقيقي ينحفظ بـ Firestore ويقراه صاحبه بس)
  const PortalAccess = {
    ent: store.get("access", { plusUntil: 0, items: [] }),
    get paywall() { return !!((window.PORTAL.access || {}).paywall) || /[?&]paywall=1\b/.test(location.search); },
    plus() { return (this.ent.plusUntil || 0) > Date.now(); },
    has(item, tier = "plus") {
      if (!this.paywall || !tier || tier === "free") return true;
      if ((this.ent.items || []).includes(item)) return true;
      return tier === "plus" && this.plus();
    },
    info() { return { paywall: this.paywall, plus: this.plus(), plusUntil: this.ent.plusUntil || 0, items: [...(this.ent.items || [])], plan: (window.PORTAL.access || {}).plus || {} }; },
    set(ent) { this.ent = { plusUntil: (ent && ent.plusUntil) || 0, items: (ent && ent.items) || [] }; store.set("access", this.ent); this.onChange.forEach((f) => { try { f(this.info()); } catch (e) {} }); },
    onChange: [],
    // يحتاج تسجيل دخول: يرسل الكود للسيرفر، والسيرفر يتحقق ويكتب الصلاحية
    async redeem(code) {
      const tk = window.PortalAuth && (await window.PortalAuth.getIdToken());
      if (!tk) return { error: "سجّل دخول أول عشان الكود ينحفظ بحسابك" };
      try {
        const r = await fetch("/api/redeem", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ idToken: tk, code }) });
        const d = await r.json().catch(() => ({ error: "السيرفر ما رد — جرّب بعدين" }));
        if (r.ok && d.ent) this.set(d.ent); return d;
      } catch (e) { return { error: "تأكد من الإنترنت" }; }
    },
  };
  window.PortalAccess = PortalAccess;

  // ---------- التفضيلات ----------
  const THEMES = { aurora: ["#7cf6ff", "#ff6bd6"], ember: ["#ffd27a", "#ff4d6d"], emerald: ["#b6ffcf", "#14b8a6"], royal: ["#c7d2fe", "#a855f7"], ice: ["#ffffff", "#60a5fa"] };
  let prefs = {
    theme: THEMES[store.get("theme2", "")] ? store.get("theme2", "aurora") : "aurora",
    sound: store.get("sound", "on"), intro: store.get("intro", "full"), motion: store.get("motion", matchMedia("(prefers-reduced-motion: reduce)").matches ? "low" : "full"),
    name: store.get("name", ""),
  };
  let accountName = null;
  let favs = new Set(store.get("favs2", []));
  let recent = store.get("recent", []); // [{id, t}]
  const NEWS = C.news || [];
  let seenNews = new Set(store.get("seenNews", []));
  const unseen = () => NEWS.filter((n) => !seenNews.has(n.id));
  const appUpdated = (a) => NEWS.some((n) => n.app === a.id && !seenNews.has(n.id));
  function markSeen(ids) { ids.forEach((i) => seenNews.add(i)); store.set("seenNews", [...seenNews]); GX("check"); }
  const GX = (k, ...a) => { try { const g = window.GateX; if (!g) return; if (k === "check") g.event("check"); else return g[k](...a); } catch (e) { console.warn("GateX", e); } };
  let filter = "all", query = "";

  function applyPrefs() {
    root.dataset.theme = prefs.theme; root.dataset.motion = prefs.motion;
    document.querySelectorAll(".swatch").forEach((b) => b.classList.toggle("active", b.dataset.theme === prefs.theme));
    [["#soundSeg", "sound"], ["#introSeg", "intro"], ["#motionSeg", "motion"]].forEach(([sel, key]) =>
      document.querySelectorAll(sel + " button").forEach((b) => b.classList.toggle("active", b.dataset.v === prefs[key])));
    greet();
  }
  function greet() {
    const h = new Date().getHours(), t = h < 5 ? "سهرانين؟" : h < 12 ? "صباح الخير" : h < 18 ? "مساء الخير" : "مساء النور";
    const n = accountName || prefs.name;
    $("#greeting").textContent = t;
    $("#profName").textContent = n || "ضيف";
  }

  // ---------- 🔊 أصوات الواجهة (مولّدة، بدون ملفات) ----------
  const Sfx = (() => {
    /* 🎼 تصميم الصوت: نغمات ناعمة (sine/triangle) + صدى قاعة + منقّي، بدون ضجيج خشن ولا sawtooth.
       كل الأصوات على سلّم واحد (D ماجور) عشان تحس إنها من نفس العائلة. */
    let ctx = null, master = null, verb = null, dry = null;
    const ok = () => prefs.sound === "on";
    /* 🔊 أصوات حقيقية (Oculus Audio Pack 01 — CC BY 4.0، assets/sfx/CREDITS.txt): ننزّلها أول ما تفتح الصفحة (بدون صوت)،
       ونفكّها أول ضغطة. لو ما وصلت لسا: يرجع للصوت المركّب القديم عشان ما يصير سكوت */
    const FILES = ["boot_hit", "boot_sting", "boot_bells", "whoosh", "launch_sting", "ui_ok", "ui_back", "ui_badge"], RAW = {}, BUF = {};
    if (prefs.sound === "on") FILES.forEach((n) => { RAW[n] = fetch("assets/sfx/" + n + ".ogg").then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null); });
    let decoding = null;
    function decodeAll() {
      if (decoding || !ctx) return decoding; decoding = Promise.all(FILES.map((n) => (RAW[n] || (RAW[n] = fetch("assets/sfx/" + n + ".ogg").then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null)))
        .then((ab) => ab && new Promise((res) => ctx.decodeAudioData(ab.slice(0), res, () => res(null)))).then((b) => { if (b) BUF[n] = b; })));
      return decoding;
    }
    /* عيّنة: صوت + صدى خفيف + فلتر اختياري (عشان نطري الضربة) */
    function smp(n, t0, { vol = 0.7, wet = 0.2, cut = 0, rate = 1 } = {}) {
      const b = BUF[n]; if (!b) return false; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol;
      let out = g; s.connect(g); if (cut) { const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = cut; g.connect(lp); out = lp; }
      out.connect(dry); if (wet) { const w = ctx.createGain(); w.gain.value = wet; out.connect(w); w.connect(verb); }
      s.start(Math.max(t0, ctx.currentTime)); return true;
    }
    function impulse(sec, decay) {
      const r = ctx.sampleRate, n = Math.floor(r * sec), b = ctx.createBuffer(2, n, r);
      for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay); }
      return b;
    }
    function init() {
      if (ctx) return;
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3; comp.connect(ctx.destination);
        master = ctx.createGain(); master.gain.value = 0.55; master.connect(comp);
        dry = ctx.createGain(); dry.gain.value = 1; dry.connect(master);
        const cv = ctx.createConvolver(); cv.buffer = impulse(2.6, 3.2);
        const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 5200;
        verb = ctx.createGain(); verb.gain.value = 0.5; verb.connect(cv); cv.connect(lp); lp.connect(master);
      } catch { ctx = null; }
      decodeAll();
    }
    /* نغمة: هجوم ناعم + ذيل طويل، وجزء منها يروح للصدى */
    function tone(f, t0, dur, { type = "sine", vol = 0.06, f2, att = 0.012, wet = 0.35, cut = 0, det = 0 } = {}) {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.detune.value = det;
      o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur * 0.8);
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + att); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      let out = g;
      if (cut) { const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.setValueAtTime(cut, t0); lp.frequency.exponentialRampToValueAtTime(cut * 4, t0 + Math.min(dur, 1.4)); g.connect(lp); out = lp; }
      o.connect(g); out.connect(dry); if (wet) { const w = ctx.createGain(); w.gain.value = wet; out.connect(w); w.connect(verb); }
      o.start(t0); o.stop(t0 + dur + 0.05);
    }
    /* «وووش» ناعم: ضجيج وردي يمر من منقّي lowpass يفتح ويقفل (مو bandpass خشن) */
    function whoosh(t0, dur, vol, lo, hi) {
      const n = ctx.createBufferSource(), len = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; b0 = 0.997 * b0 + w * 0.03; b1 = 0.985 * b1 + w * 0.032; b2 = 0.95 * b2 + w * 0.048; d[i] = (b0 + b1 + b2) * 1.6; }
      n.buffer = buf;
      const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.Q.value = 0.7;
      f.frequency.setValueAtTime(lo, t0); f.frequency.exponentialRampToValueAtTime(hi, t0 + dur * 0.62); f.frequency.exponentialRampToValueAtTime(lo, t0 + dur);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      n.connect(f); f.connect(g); g.connect(dry); const w = ctx.createGain(); w.gain.value = 0.4; g.connect(w); w.connect(verb); n.start(t0);
    }
    /* ضربة عميقة دافية (مثل طبل سينما بعيد) */
    function thump(t0, vol = 0.32) { tone(92, t0, 1.1, { vol, f2: 38, att: 0.018, wet: 0.25 }); tone(184, t0, 0.25, { type: "triangle", vol: vol * 0.22, f2: 70, att: 0.014, wet: 0.2 }); }
    const play = (fn) => { if (!ok()) return; init(); if (!ctx) return; if (ctx.state === "suspended") ctx.resume(); fn(ctx.currentTime + 0.02); };
    const D = [146.8, 220, 293.7, 370, 440, 554.4, 587.3, 659.3, 740, 880, 1108.7, 1174.7, 1480]; // نوتات D ماجور
    /* 🌙 مزاج هادي: تطبيقات الروقان (mood: "calm") ما يناسبها أصوات ألعاب. نغمات جيبية بطيئة وصدى واسع بس */
    let moodFn = () => false;
    const calm = {
      move: (t) => tone(587.3, t, 0.6, { vol: 0.016, att: 0.03, wet: 0.65 }),
      select: (t) => { tone(440, t, 1.5, { vol: 0.035, att: 0.06, wet: 0.7 }); tone(659.3, t + 0.13, 1.7, { vol: 0.026, att: 0.08, wet: 0.75 }); },
      back: (t) => { tone(659.3, t, 1.1, { vol: 0.026, att: 0.05, wet: 0.65 }); tone(440, t + 0.12, 1.3, { vol: 0.024, att: 0.06, wet: 0.65 }); },
    };
    return {
      init, ready: () => Object.keys(BUF), /* 🧪 للفحص */
      setMood(fn) { moodFn = fn; },
      move: () => play((t) => { if (moodFn()) return calm.move(t); tone(1174.7, t, 0.07, { type: "triangle", vol: 0.04, wet: 0.15 }); }),
      select: () => play((t) => { if (moodFn()) return calm.select(t); if (smp("ui_ok", t, { vol: 0.55, wet: 0.15 })) return; tone(740, t, 0.35, { type: "triangle", vol: 0.09 }); tone(1108.7, t + 0.06, 0.5, { vol: 0.07 }); }),
      back: () => play((t) => { if (moodFn()) return calm.back(t); if (smp("ui_back", t, { vol: 0.5, wet: 0.15 })) return; tone(880, t, 0.22, { vol: 0.07 }); tone(587.3, t + 0.07, 0.35, { vol: 0.07 }); }),
      /* 🎬 مقدمة البوابة (٣٫٥ ث): نفَس يكبر ← ضربة مع ظهور الشعار ← كورد دافي ← لمعات فوق */
      /* 🎬 المقدمة: نفَس يكبر ٠٫٩ث ← ضربة سينمائية ثقيلة (مع وميض الشعار) + جملة أوركسترا + لمعة أجراس */
      boot: () => play((t) => {
        whoosh(t, 1.0, 0.13, 180, 2600);
        tone(73.4, t, 1.2, { vol: 0.1, att: 0.9, wet: 0.1 });
        const hit = t + 0.9, old = () => {
          thump(hit);
          [D[0], D[1], D[3], D[5], D[7]].forEach((f, i) => { tone(f, hit, 3.4, { type: "triangle", vol: 0.05 - i * 0.006, att: 0.35, cut: 500, det: -6, wet: 0.5 }); tone(f, hit, 3.4, { vol: 0.03, att: 0.4, det: 7, wet: 0.5 }); });
        };
        let done = false; const real = () => { if (done) return; done = true; if (!BUF.boot_hit || !BUF.boot_sting) return old();
          smp("whoosh", hit - 0.2, { vol: 0.5, wet: 0.3 }); smp("boot_hit", hit, { vol: 0.95, wet: 0.15, cut: 3800 }); thump(hit, 0.2);
          smp("boot_sting", hit + 0.05, { vol: 0.62, wet: 0.3 }); smp("boot_bells", hit + 0.35, { vol: 0.22, wet: 0.5 }); };
        (decoding || Promise.resolve()).then(real);
        setTimeout(() => real(), 820); /* لو الفك تأخر: نشغّل اللي جاهز بوقته */
      }),
      badge: () => play((t) => { if (smp("ui_badge", t, { vol: 0.5, wet: 0.3 })) return; [D[6], D[8], D[9], D[11]].forEach((f, i) => tone(f, t + i * 0.07, 0.7, { type: "triangle", vol: 0.08, wet: 0.5 })); }),
      /* 🌙 دخول تطبيق روقان: نفَس هوا بطيء + كورد دافي يكبر + جرسين بعيدين (بدون ضربة ولا وووش ألعاب) */
      calmLaunch: () => play((t) => {
        whoosh(t, 2.6, 0.05, 140, 900);
        [D[0], D[1], D[3], D[4]].forEach((f, i) => tone(f, t + 0.2 + i * 0.08, 3.6, { vol: 0.03 - i * 0.004, att: 1.1, cut: 650, det: i % 2 ? 5 : -5, wet: 0.7 }));
        tone(D[9], t + 1.1, 2.4, { vol: 0.014, att: 0.04, wet: 0.85 }); tone(D[10], t + 1.32, 2.6, { vol: 0.011, att: 0.04, wet: 0.9 });
      }),
      /* 🚀 تشغيل لعبة: وووش ناعم يصعد ← ضربة لما يطلع الاسم ← نغمتين */
      launch: () => play((t) => {
        if (BUF.launch_sting) { whoosh(t, 0.6, 0.12, 220, 3200); smp("whoosh", t + 0.32, { vol: 0.6, wet: 0.3 }); smp("boot_hit", t + 0.5, { vol: 0.5, wet: 0.1, cut: 2400, rate: 1.15 }); smp("launch_sting", t + 0.5, { vol: 0.6, wet: 0.3 }); return; }
        whoosh(t, 0.75, 0.2, 220, 3200);
        thump(t + 0.5, 0.26);
        tone(D[2], t + 0.5, 1.6, { type: "triangle", vol: 0.05, att: 0.03, cut: 700 }); tone(D[4], t + 0.5, 1.6, { vol: 0.04, att: 0.03 });
        tone(D[9], t + 0.62, 1.1, { vol: 0.025, wet: 0.7 }); tone(D[11], t + 0.74, 1.1, { vol: 0.02, wet: 0.7 });
      }),
    };
  })();

  window.PortalSfx = Sfx; // للاختبار
  setTimeout(() => { if (!window.__calmLogo && APPS.some((x) => x.mood === "calm")) import("/rawqan/icons.js").then((m) => { window.__calmLogo = m.LOGO; }).catch(() => {}); }, 2500);
  /* المزاج الهادي: لما تكون بصفحة روقان، أو روقان هو المختار بالواجهة */
  Sfx.setMood(() => { try { return detailApp ? detailApp.mood === "calm" : $("#detail").hidden && !!(RAIL[sel] && RAIL[sel].mood === "calm"); } catch (e) { return false; } });

  // ---------- 🖼️ مساعدين ----------
  const isImg = (i) => /\.(png|jpe?g|svg|webp|gif)$/i.test(i || "") || /^https?:/.test(i || "");
  const coverOf = (a) => a.cover || null;
  const smallOf = (a) => (a.cover ? a.cover.replace(/\.webp$/, "-sm.webp") : null);
  const accOf = (a) => a.accent || ((a.color || "").match(/#[0-9a-f]{6}/i) || ["#a78bfa"])[0];
  const catName = (a) => (C.categories && C.categories[a.category]) || "";
  const AR = (s) => String(s).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]);
  function fmtDate(d) { try { return new Date(d + "T12:00:00").toLocaleDateString("ar-SA-u-ca-gregory", { day: "numeric", month: "long" }); } catch { return d; } }
  function icoEl(a, cls) {
    const el = document.createElement("span"); el.className = cls; el.style.background = a.color || "#222";
    if (isImg(a.icon)) { const im = document.createElement("img"); im.src = a.icon; im.alt = ""; im.style.cssText = "width:100%;height:100%;object-fit:cover;border-radius:inherit"; el.appendChild(im); } else el.textContent = a.icon || "🎮";
    return el;
  }
  // ترتيب الرف: آخر اللي لعبتها، بعدين المميّزة، بعدين الباقي
  function railApps() {
    const r = recent.map((x) => APPS.find((a) => a.id === x.id)).filter(Boolean);
    const rest = APPS.filter((a) => !r.includes(a)).sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));
    return [...r, ...rest];
  }
  let RAIL = railApps(), sel = 0;

  // ---------- 🌌 الخلفية ----------
  let bgFlip = false;
  function setBackdrop(a) {
    root.style.setProperty("--acc", accOf(a));
    const src = coverOf(a); const el = bgFlip ? $("#bgA") : $("#bgB"), other = bgFlip ? $("#bgB") : $("#bgA"); bgFlip = !bgFlip;
    if (src) el.style.backgroundImage = `url("${src}")`; else el.style.backgroundImage = `radial-gradient(circle at 70% 30%, ${accOf(a)}, transparent 60%)`;
    el.classList.add("on"); other.classList.remove("on");
  }
  // نجوم/غبار خفيف يتحرك
  (function stars() {
    const cv = $("#stars"), g = cv.getContext("2d"); let W, H, P = [];
    const size = () => { const d = Math.min(2, devicePixelRatio || 1); W = cv.width = innerWidth * d; H = cv.height = innerHeight * d; P = Array.from({ length: Math.round(Math.min(90, innerWidth / 14)) }, () => ({ x: Math.random() * W, y: Math.random() * H, r: (Math.random() * 1.4 + 0.3) * d, v: (Math.random() * 0.25 + 0.05) * d, a: Math.random() })); };
    size(); addEventListener("resize", size);
    function f() {
      requestAnimationFrame(f);
      if (document.hidden || window.__cover || prefs.motion === "low" || !$("#viewer").hidden) return;
      g.clearRect(0, 0, W, H);
      for (const p of P) { p.y -= p.v; p.a += 0.01; if (p.y < -5) { p.y = H + 5; p.x = Math.random() * W; } g.globalAlpha = 0.25 + Math.abs(Math.sin(p.a)) * 0.5; g.fillStyle = "#cfe3ff"; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 6.283); g.fill(); }
    }
    f();
  })();

  // ---------- 🌟 البطل ----------
  function paintHero(soft) {
    const a = RAIL[sel]; if (!a) return;
    const art = $("#heroArt"), img = $("#heroImg"), src = coverOf(a);
    const put = () => { if (src) { img.src = src; img.hidden = false; } else img.hidden = true; art.style.background = `linear-gradient(135deg, ${accOf(a)}, #111426)`; art.classList.remove("swap"); };
    if (soft || img.getAttribute("src") === src) put(); else { art.classList.add("swap"); setTimeout(put, 180); }
    $("#heroGenre").textContent = a.genre || catName(a).replace(/^\S+\s/, "");
    const b = $("#heroBadge"); b.hidden = !(appUpdated(a) || a.isNew); b.textContent = appUpdated(a) ? "تحديث جديد" : "جديد";
    $("#heroTitle").textContent = a.name;
    $("#playBtn span").textContent = a.cta || "العب الآن";
    $("#infoBtn span").textContent = a.mood === "calm" ? "عن " + a.name : "صفحة اللعبة";
    $("#heroTag").textContent = a.tagline || "";
    $("#heroDesc").textContent = a.description || "";
    const meta = $("#heroMeta"); meta.innerHTML = "";
    const chip = (k, v) => { const s = document.createElement("span"); s.className = "chip-i"; s.innerHTML = "<span></span><b></b>"; s.firstChild.textContent = k; s.lastChild.textContent = v; meta.appendChild(s); };
    if (a.version) chip("الإصدار", AR(a.version));
    const saved = store.get("save:" + a.id, null); if (saved && saved.summary) chip("🏆", saved.summary);
    const last = recent.find((x) => x.id === a.id); if (last) chip(a.lastLabel || "آخر لعب", ago(last.t));
    const n = NEWS.filter((x) => x.app === a.id).length; if (n) chip("التحديثات", AR(n));
    const nn = GX("countFor", a.id); if (nn) chip("📝", AR(nn) + " ملاحظة مفتوحة");
    $("#favBtn").classList.toggle("on", favs.has(a.id));
    setBackdrop(a);
    if (heroTrailer.cur !== a) { heroTrailer.cur = a; heroTrailer(a); }
  }
  function ago(t) { const m = Math.round((Date.now() - t) / 60000); return m < 2 ? "الحين" : m < 60 ? "قبل " + AR(m) + " د" : m < 1440 ? "قبل " + AR(Math.round(m / 60)) + " س" : "قبل " + AR(Math.round(m / 1440)) + " يوم"; }

  // ---------- 🎞️ الرف ----------
  function renderRail() {
    RAIL = railApps(); if (sel >= RAIL.length) sel = 0;
    const rail = $("#rail"); rail.innerHTML = "";
    $("#railTitle").textContent = recent.length ? "تابع اللعب" : "مكتبتك";
    $("#railCount").textContent = AR(APPS.length) + " منتجات";
    RAIL.forEach((a, i) => {
      const t = document.createElement("button"); t.className = "tile" + (i === sel ? " sel" : ""); t.type = "button"; t.setAttribute("role", "option");
      const s = smallOf(a);
      if (s) { const im = document.createElement("img"); im.src = s; im.alt = ""; im.loading = "lazy"; t.appendChild(im); } else t.style.background = `linear-gradient(135deg, ${accOf(a)}, #141830)`;
      t.appendChild(icoEl(a, "t-ico"));
      if (appUpdated(a)) { const bd = document.createElement("span"); bd.className = "t-badge"; bd.textContent = "محدّث"; t.appendChild(bd); }
      const nm = document.createElement("span"); nm.className = "t-name"; nm.textContent = a.name; const sm = document.createElement("small"); sm.textContent = a.genre || catName(a); nm.appendChild(sm); t.appendChild(nm);
      t.onclick = () => { if (sel === i) { launch(a); return; } focusTile(i, true); };
      t.ondblclick = () => launch(a);
      rail.appendChild(t);
    });
  }
  function focusTile(i, user) {
    i = Math.max(0, Math.min(RAIL.length - 1, i)); if (i === sel && !user) return;
    sel = i; store.set("sel", RAIL[sel].id);
    document.querySelectorAll("#rail .tile").forEach((t, k) => t.classList.toggle("sel", k === sel));
    const t = document.querySelectorAll("#rail .tile")[sel]; t && t.scrollIntoView({ behavior: prefs.motion === "low" ? "auto" : "smooth", inline: "center", block: "nearest" });
    Sfx.move(); paintHero();
  }

  // ---------- 📰 التحديثات ----------
  function renderNewsRail() {
    const box = $("#newsRail"); box.innerHTML = "";
    $("#newsShelf").hidden = !NEWS.length;
    NEWS.slice(0, 8).forEach((n) => {
      const a = n.app && APPS.find((x) => x.id === n.app);
      const c = document.createElement("button"); c.className = "ncard"; c.type = "button";
      const top = document.createElement("div"); top.className = "n-top"; if (a && smallOf(a)) top.style.backgroundImage = `url("${smallOf(a)}")`; else top.style.background = "linear-gradient(135deg,#2a2f5a,#141830)";
      const ap = document.createElement("span"); ap.className = "n-app"; ap.textContent = a ? a.name : B.name; top.appendChild(ap);
      if (!seenNews.has(n.id)) { const d = document.createElement("span"); d.className = "n-new"; top.appendChild(d); }
      const body = document.createElement("div"); body.className = "n-body";
      const t = document.createElement("b"); t.textContent = n.title; const d = document.createElement("small"); d.textContent = fmtDate(n.date);
      const p = document.createElement("p"); p.textContent = (n.items || []).slice(0, 2).join(" • ");
      body.append(t, d, p); c.append(top, body);
      c.onclick = () => { Sfx.select(); if (n.href && /^[a-z0-9-]+\.html$/.test(n.href)) location.href = n.href; else if (a) openDetail(a, "log"); else openNews(); };
      box.appendChild(c);
    });
  }

  // ---------- 📚 الشبكة ----------
  function renderChips() {
    const cats = { all: "الكل", fav: "★ المفضلة", ...C.categories };
    $("#chips").innerHTML = "";
    Object.entries(cats).forEach(([id, label]) => {
      if (id !== "all" && id !== "fav" && !APPS.some((a) => a.category === id)) return;
      const b = document.createElement("button"); b.className = "chip" + (filter === id ? " active" : ""); b.textContent = label;
      b.onclick = () => { filter = id; Sfx.move(); renderChips(); renderGrid(); };
      $("#chips").appendChild(b);
    });
  }
  function renderGrid() {
    const q = query.trim().toLowerCase();
    const list = APPS.filter((a) => {
      if (filter === "fav" && !favs.has(a.id)) return false;
      if (filter !== "all" && filter !== "fav" && a.category !== filter) return false;
      return !q || (a.name + " " + (a.description || "") + " " + (a.genre || "")).toLowerCase().includes(q);
    });
    const grid = $("#grid"); grid.innerHTML = "";
    list.forEach((a) => {
      const c = document.createElement("article"); c.className = "gcard"; c.style.setProperty("--gacc", accOf(a));
      const im = document.createElement("div"); im.className = "g-img";
      if (coverOf(a)) { const i = document.createElement("img"); i.src = smallOf(a); i.alt = ""; i.loading = "lazy"; im.appendChild(i); } else im.style.background = `linear-gradient(135deg, ${accOf(a)}, #141830)`;
      im.appendChild(icoEl(a, "g-ico")); c.appendChild(im);
      const body = document.createElement("div"); body.className = "g-body";
      body.innerHTML = '<span class="g-genre"></span><h3></h3><p></p><div class="g-foot"><span><span class="g-ver"></span> <span class="g-prog"></span></span></div>';
      body.querySelector(".g-genre").textContent = a.genre || catName(a);
      body.querySelector("h3").textContent = a.name; body.querySelector("p").textContent = a.description || "";
      body.querySelector(".g-ver").textContent = a.version ? "الإصدار " + AR(a.version) : "";
      const saved = store.get("save:" + a.id, null); if (saved && saved.summary) body.querySelector(".g-prog").textContent = "🏆 " + saved.summary;
      const pb = document.createElement("button"); pb.className = "g-play"; pb.innerHTML = '<svg><use href="#i-play"/></svg>العب'; pb.onclick = (e) => { e.stopPropagation(); launch(a); };
      body.querySelector(".g-foot").appendChild(pb); c.appendChild(body);
      const open = document.createElement("button"); open.className = "open"; open.setAttribute("aria-label", "صفحة " + a.name); open.onclick = () => { Sfx.select(); openDetail(a); }; c.appendChild(open);
      if (appUpdated(a)) { const s = document.createElement("span"); s.className = "badge"; s.textContent = "✨ محدّث"; c.appendChild(s); }
      else if (a.isNew) { const s = document.createElement("span"); s.className = "badge"; s.textContent = "جديد"; c.appendChild(s); }
      const fav = document.createElement("button"); fav.className = "fav" + (favs.has(a.id) ? " on" : ""); fav.innerHTML = '<svg><use href="#i-star"/></svg>'; fav.setAttribute("aria-label", "مفضلة");
      fav.onclick = (e) => { e.stopPropagation(); toggleFav(a); }; c.appendChild(fav);
      grid.appendChild(c);
    });
    $("#empty").hidden = list.length > 0;
  }
  function toggleFav(a) { favs.has(a.id) ? favs.delete(a.id) : favs.add(a.id); store.set("favs2", [...favs]); Sfx.select(); GX("check"); renderGrid(); paintHero(true); if (detailApp === a) $("#dFav").classList.toggle("on", favs.has(a.id)); }

  function renderProgress() {
    const box = $("#progressList"); if (!box) return; box.innerHTML = "";
    const items = APPS.map((a) => [a, store.get("save:" + a.id, null)]).filter(([, s]) => s && s.summary);
    if (!items.length) { box.innerHTML = '<p class="muted">لسا ما لعبت شي — ابدأ وبيتحفظ تقدمك هنا 🎮</p>'; return; }
    items.forEach(([a, s]) => {
      const row = document.createElement("div"); row.className = "prow"; row.innerHTML = "<span class='pi'></span><b></b><span class='ps'></span>";
      row.querySelector(".pi").textContent = /^[^./]{1,4}$/.test(a.icon) ? a.icon : "🎮"; row.querySelector("b").textContent = a.name; row.querySelector(".ps").textContent = s.summary;
      box.appendChild(row);
    });
  }

  // ---------- 🎬 الفيديو التعريفي (من داخل اللعبة + موسيقى مضبوطة على القصّات) ----------
  // 🔊 الصوت يشتغل لما الشخص يضغط «اضغط للدخول»، أو يفتح صفحة اللعبة، أو يلمس الشاشة أول مرة (المتصفحات تمنع الصوت قبل أي لمسة).
  // زر 🔊/🔇 جنب «العب الآن» يقفله ويتذكّر. بعد أول مرة يخلص، الفيديو يعيد نفسه بدون صوت.
  // 💓 الواجهة تنبض مع الإيقاع (من ملف .env.json اللي يطلّعه tools/trailer/sound.js).
  // ما يشتغل تلقائي لو الجهاز طالب «حركة أقل» أو «توفير البيانات».
  const trAuto = () => { try { return !matchMedia("(prefers-reduced-motion: reduce)").matches && !(navigator.connection && navigator.connection.saveData); } catch { return true; } };
  const TRS = { on: store.get("trsound", "on") === "on", gest: false, env: {} };
  const trSound = () => TRS.on && prefs.sound === "on";
  const hostVid = (host) => host && host.querySelector("video.trailer:not([data-old])");
  function trEnv(a) {
    if (a.trailer in TRS.env) return; TRS.env[a.trailer] = null;
    fetch(a.trailer.replace(/\.mp4(\?.*)?$/, ".env.json$1")).then((r) => (r.ok ? r.json() : null)).then((e) => { TRS.env[a.trailer] = Array.isArray(e) ? e : null; }).catch(() => {});
  }
  function paintSnd() {
    for (const [btn, host] of [["#heroSnd", "#heroArt"], ["#dSnd", ".detail-banner"]]) {
      const b = $(btn), v = hostVid($(host)); if (!b) continue;
      b.hidden = !v; if (!v) continue;
      const on = !v.muted; b.classList.toggle("on", on); b.textContent = on ? "🔊" : "🔇"; b.setAttribute("aria-label", on ? "اكتم صوت الفيديو" : "شغّل صوت الفيديو");
    }
  }
  function unmute(v) {
    if (!v || !v.isConnected) return;
    v.muted = false; v.removeAttribute("muted"); v.dataset.snd = "1";
    let k = 0; try { v.volume = 0; } catch {}
    const f = () => { k = Math.min(1, k + 0.06); try { v.volume = 0.9 * k; } catch {} if (k < 1 && !v.muted) requestAnimationFrame(f); }; requestAnimationFrame(f);
    if (v.paused && !document.hidden) { const pr = v.play(); if (pr && pr.catch) pr.catch(() => { v.muted = true; v.play().catch(() => {}); paintSnd(); }); }
    /* بعض المتصفحات توقف الفيديو لو انفتح الصوت بدون لمسة: نرجّعه بدون صوت، والزر 🔇 يبين */
    setTimeout(() => { if (v.isConnected && v.paused && !v.ended && !document.hidden && $("#viewer").hidden) { v.muted = true; v.play().catch(() => {}); } paintSnd(); }, 180);
    paintSnd();
  }
  function pulse(host, v, a) {
    if (prefs.motion === "low") return;
    let cur = 0; const tgt = host.closest("#hero, #detail") || host; /* على الأب: الفيديو وزر الصوت ينبضون مع بعض */
    const tick = () => {
      if (!v.isConnected || v.dataset.old) return;
      const e = TRS.env[a.trailer], b = e && !v.muted && !v.paused ? e[Math.floor(v.currentTime * 30)] || 0 : 0;
      cur = Math.max(b, cur * 0.86); tgt.style.setProperty("--beat", cur.toFixed(3)); requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  function trStop(host) { const v = hostVid(host); if (!v) return; v.classList.remove("on"); v.pause(); v.muted = true; v.dataset.old = "1"; setTimeout(() => v.remove(), 450); (host.closest("#hero, #detail") || host).style.removeProperty("--beat"); paintSnd(); }
  function trPlay(host, a, sound = false) {
    trStop(host); if (!a.trailer) return;
    const v = document.createElement("video"); v.className = "trailer";
    Object.assign(v, { muted: true, loop: false, playsInline: true, autoplay: true, preload: "auto", src: a.trailer });
    v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.setAttribute("aria-hidden", "true");
    v.addEventListener("playing", () => { if (!v.classList.contains("on")) { v.classList.add("on"); pulse(host, v, a); } paintSnd(); });
    v.addEventListener("ended", () => { v.muted = true; v.currentTime = 0; v.play().catch(() => {}); paintSnd(); }); /* بعد أول مرة: يعيد بدون صوت */
    v.addEventListener("error", () => { v.remove(); paintSnd(); }, { once: true });
    host.insertBefore(v, host.querySelector("img").nextSibling);
    trEnv(a);
    if (sound && trSound()) { v.muted = false; v.removeAttribute("muted"); v.dataset.snd = "1"; }
    const pr = v.play(); if (pr && pr.catch) pr.catch(() => { if (!v.muted) { v.muted = true; v.play().catch(() => {}); } paintSnd(); });
    paintSnd();
  }
  /* أول لمسة بالصفحة = نفتح صوت الفيديو اللي شغّال (لو ما انفتح قبل) */
  const firstGest = (e) => {
    if (TRS.gest) return; TRS.gest = true;
    if (!trSound() || (e.target && e.target.closest && e.target.closest(".snd-btn"))) return;
    const v = hostVid($("#detail").hidden ? $("#heroArt") : $(".detail-banner")); if (v && v.muted && !v.dataset.snd) unmute(v);
  };
  addEventListener("pointerdown", firstGest, true); addEventListener("keydown", firstGest, true);
  for (const [btn, host] of [["#heroSnd", "#heroArt"], ["#dSnd", ".detail-banner"]]) {
    const b = $(btn); if (!b) continue;
    b.onclick = (e) => { e.stopPropagation(); const v = hostVid($(host)); if (!v) return; if (v.muted) { TRS.on = true; store.set("trsound", "on"); unmute(v); } else { TRS.on = false; store.set("trsound", "off"); v.muted = true; paintSnd(); } };
  }
  let heroTrT = 0;
  function heroTrailer(a) {
    clearTimeout(heroTrT); trStop($("#heroArt"));
    if (!a || !a.trailer || !trAuto()) return;
    heroTrT = setTimeout(() => { if ($("#viewer").hidden && $("#detail").hidden && !document.hidden && RAIL[sel] === a) trPlay($("#heroArt"), a, TRS.gest); }, 2600);
  }
  /* 🎬 لحظة «اضغط للدخول»: الفيديو يبدأ بصوته داخل نفس الضغطة (عشان حتى الآيفون يسمح بالصوت) */
  function heroNow() { TRS.gest = true; const a = RAIL[sel]; if (!a || !a.trailer || !trAuto()) return; clearTimeout(heroTrT); heroTrailer.cur = a; trPlay($("#heroArt"), a, true); }
  function openTrailer(a) {
    if (!a || !a.trailer) return;
    const m = $("#trModal"), v = $("#trVid"); trStop($(".detail-banner"));
    v.src = a.trailer; v.poster = a.trailer.replace(/\.mp4(\?.*)?$/, ".webp"); m.hidden = false; Sfx.select();
    const pr = v.play(); if (pr && pr.catch) pr.catch(() => {});
    history.pushState({ trailer: true }, "");
  }
  function closeTrailer() { const m = $("#trModal"), v = $("#trVid"); if (m.hidden) return false; v.pause(); v.removeAttribute("src"); v.load(); m.hidden = true; if (detailApp && trAuto()) trPlay($(".detail-banner"), detailApp, true); return true; }
  $("#trX").onclick = () => history.back();
  $("#trModal").addEventListener("click", (e) => { if (e.target.id === "trModal") history.back(); });
  $("#dWatch").onclick = () => detailApp && openTrailer(detailApp);
  document.addEventListener("visibilitychange", () => document.querySelectorAll("video.trailer:not([data-old])").forEach((v) => (document.hidden ? v.pause() : $("#viewer").hidden && v.play().catch(() => {})))); /* ما يرجع يشتغل ورا اللعبة */

  // ---------- 📄 صفحة اللعبة ----------
  let detailApp = null;
  let isOwner = false; /* 🔐 يتحدد من auth.js بعد ما السيرفر يتأكد */
  function openDetail(a, tab) {
    detailApp = a; const d = $("#detail"); d.classList.toggle("calm", a.mood === "calm");
    root.style.setProperty("--acc", accOf(a));
    $("#dImg").src = coverOf(a) || ""; $("#dImg").hidden = !coverOf(a);
    $(".detail-banner").style.background = `linear-gradient(135deg, ${accOf(a)}, #111426)`;
    $("#dGenre").textContent = a.genre || catName(a);
    const b = $("#dBadge"); b.hidden = !appUpdated(a); b.textContent = "تحديث جديد";
    $("#dTitle").textContent = a.name; $("#dTag").textContent = a.tagline || "";
    $("#dFav").classList.toggle("on", favs.has(a.id));
    $("#dLb").hidden = !a.leaderboard || $("#lbBtn").hidden;
    $("#dMap").hidden = !(a.roadmap && isOwner); /* 🔐 خارطة الطريق لصاحب البوابة بس (worker.js يقفل /docs) */
    $("#dWatch").hidden = !a.trailer;
    clearTimeout(heroTrT); trStop($("#heroArt")); heroTrailer.cur = null;
    if (a.trailer && trAuto()) trPlay($(".detail-banner"), a, true); else trStop($(".detail-banner")); /* صفحة اللعبة تنفتح بضغطة = الصوت مسموح */
    // نظرة عامة
    const over = $("#dOver"); over.innerHTML = "";
    const p = document.createElement("p"); p.className = "hero-desc"; p.textContent = a.description || ""; over.appendChild(p);
    const g = document.createElement("div"); g.className = "over-grid"; over.appendChild(g);
    const stat = (k, v) => { const s = document.createElement("div"); s.className = "stat"; s.innerHTML = "<small></small><b></b>"; s.firstChild.textContent = k; s.lastChild.textContent = v; g.appendChild(s); };
    const last = recent.find((x) => x.id === a.id), logs = NEWS.filter((n) => n.app === a.id);
    $("#dPlay span").textContent = a.cta || "العب الآن";
    if (a.stats) { a.stats.forEach(([k, v]) => stat(k, v)); stat(a.lastLabel || "آخر لعب", last ? ago(last.t) : "—"); }
    else {
      stat("الإصدار", a.version ? AR(a.version) : "—"); stat("النوع", a.genre || catName(a) || "—");
      const saved = store.get("save:" + a.id, null); stat("تقدّمك", saved && saved.summary ? saved.summary : "ما بدأت للحين");
      stat("آخر لعب", last ? ago(last.t) : "—");
      stat("عدد التحديثات", AR(logs.length));
    }
    // سجل التحديثات (ملاحظاتك)
    const log = $("#dLog"); log.innerHTML = logs.length ? "" : '<p class="muted">ما فيه تحديثات مسجّلة للحين.</p>';
    logs.forEach((n) => {
      const it = document.createElement("div"); it.className = "log-item";
      const t = document.createElement("b"); t.textContent = n.title; const dt = document.createElement("small"); dt.textContent = fmtDate(n.date); it.append(t, dt);
      if (n.items && n.items.length) { const ul = document.createElement("ul"); n.items.forEach((x) => { const li = document.createElement("li"); li.textContent = x; ul.appendChild(li); }); it.appendChild(ul); }
      log.appendChild(it);
    });
    // الصور
    const sh = $("#dShots"); sh.innerHTML = ""; const shots = [coverOf(a), ...(a.shots || [])].filter(Boolean);
    const wrap = document.createElement("div"); wrap.className = "shots"; shots.forEach((s) => { const im = document.createElement("img"); im.src = s; im.alt = ""; im.loading = "lazy"; wrap.appendChild(im); });
    sh.appendChild(shots.length ? wrap : Object.assign(document.createElement("p"), { className: "muted", textContent: "ما فيه صور للحين." }));
    $("#dTabs").querySelector('[data-tab="shots"]').hidden = !shots.length;
    GX("renderDetail", a);
    setTab(tab || "over");
    if (d.hidden) { d.hidden = false; d.scrollTop = 0; history.pushState({ detail: true }, ""); } else d.scrollTop = 0;
    if (logs.some((n) => !seenNews.has(n.id)) && tab === "log") { markSeen(logs.map((n) => n.id)); renderNewsState(); }
  }
  function setTab(t) {
    document.querySelectorAll("#dTabs button").forEach((b) => b.classList.toggle("on", b.dataset.tab === t));
    document.querySelectorAll(".detail .tab").forEach((x) => (x.hidden = x.dataset.tab !== t));
  }
  document.querySelectorAll("#dTabs button").forEach((b) => (b.onclick = () => { Sfx.move(); setTab(b.dataset.tab); if (b.dataset.tab === "log" && detailApp) { markSeen(NEWS.filter((n) => n.app === detailApp.id).map((n) => n.id)); renderNewsState(); renderRail(); renderGrid(); } }));
  function closeDetail() { trStop($(".detail-banner")); $("#detail").hidden = true; detailApp = null; GX("closeDetail"); paintHero(true); }
  $("#dBack").onclick = () => { Sfx.back(); history.back(); };
  $("#dPlay").onclick = () => detailApp && launch(detailApp);
  $("#dFav").onclick = () => detailApp && toggleFav(detailApp);
  $("#dLb").onclick = () => { $("#lbBtn").click(); };
  $("#dMap").onclick = () => detailApp && launch({ ...detailApp, id: detailApp.id + "-roadmap", name: "خارطة الطريق — " + detailApp.name, url: detailApp.roadmap, cover: detailApp.cover }, true);

  // ---------- 🚀 التشغيل ----------
  function launch(a, quiet) {
    const ids = NEWS.filter((n) => n.app === a.id).map((n) => n.id);
    if (ids.some((i) => !seenNews.has(i))) { markSeen(ids); renderNewsState(); }
    if (!quiet && APPS.includes(a)) GX("event", "launch", a);
    if (!quiet && APPS.includes(a)) { recent = [{ id: a.id, t: Date.now() }, ...recent.filter((x) => x.id !== a.id)].slice(0, 8); store.set("recent", recent); }
    if (a.mood !== "calm") Sfx.launch(); $("#newsToast").hidden = true;
    clearTimeout(heroTrT); document.querySelectorAll("video.trailer").forEach((v) => v.pause());
    if (a.open === "tab") { window.open(a.url, "_blank", "noopener"); return; }
    /* «page»: تطبيق منفصل (مثل روقان): ينفتح بصفحته الخاصة مو داخل البوابة، عشان يقدر يثبت نفسه كتطبيق ويبقي الشاشة والصوت */
    if (a.open === "page" && a.mood === "calm") {
      /* 🌙 دخول روقان: ستارة هادية بلون روقان نفسه، والشعار يتنفّس، وبعدها ينفتح التطبيق (يكمّل من نفس اللون) */
      /* نفس شاشة دخول روقان بالضبط (الشعار والحلقات والاسم)، فلما ينفتح روقان يكمّل من نفس الصورة بدون قفزة */
      const C = $("#calmL"); $("#newsToast").hidden = true; document.body.classList.add("launching"); store.set("sel", a.id);
      C.querySelector(".cbg").style.backgroundImage = coverOf(a) ? "url(" + coverOf(a) + ")" : ""; C.querySelector("b").textContent = a.name; C.querySelector("small").textContent = a.launchLine || "";
      C.hidden = false; void C.offsetWidth; C.classList.add("on"); Sfx.calmLaunch();
      if (window.__calmLogo) C.querySelector(".sl").innerHTML = window.__calmLogo; else import("/rawqan/icons.js").then((m) => { window.__calmLogo = m.LOGO; C.querySelector(".sl").innerHTML = m.LOGO; }).catch(() => {});
      const u = new URL(a.url, location.href); u.searchParams.set("from", "midar");
      setTimeout(() => { location.href = u.href; }, 1650);
      setTimeout(() => { C.hidden = true; C.classList.remove("on"); document.body.classList.remove("launching"); }, 6000); return;
    }
    if (a.open === "page") { const L0 = $("#launch"); $("#lImg").src = coverOf(a) || ""; $("#lImg").hidden = !coverOf(a); $("#lTitle").textContent = a.name; $("#lSub").textContent = a.tagline || ""; L0.style.background = `radial-gradient(circle at 50% 40%, ${accOf(a)}, #000 70%)`; L0.classList.remove("out"); L0.hidden = false; setTimeout(() => { location.href = new URL(a.url, location.href).href; }, 900); setTimeout(() => { L0.hidden = true; }, 4000); return; }
    // شاشة التشغيل السينمائية
    const L = $("#launch"); $("#lImg").src = coverOf(a) || ""; $("#lImg").hidden = !coverOf(a); $("#lTitle").textContent = a.name; $("#lSub").textContent = a.tagline || "جاري التشغيل…";
    L.style.background = `radial-gradient(circle at 50% 40%, ${accOf(a)}, #000 70%)`;
    L.classList.remove("out"); L.hidden = false;
    const t0 = Date.now(); let done = false;
    const finish = () => { if (done) return; done = true; const wait = Math.max(0, 1700 - (Date.now() - t0)); setTimeout(() => { L.classList.add("out"); setTimeout(() => { L.hidden = true; }, 650); }, wait); };
    const fr = $("#frame"); const onl = () => { fr.removeEventListener("load", onl); finish(); }; fr.addEventListener("load", onl); setTimeout(finish, 5000);
    $("#viewerTitle").textContent = a.name;
    setTimeout(() => {
      try { fr.contentWindow.location.replace(new URL(a.url, location.href).href); } catch { fr.src = a.url; }
      $("#viewer").hidden = false; document.body.style.overflow = "hidden";
    }, 380);
    window.PortalCast && window.PortalCast.setApp(a);
    history.pushState({ viewer: true }, "");
    setTimeout(() => { renderRail(); renderGrid(); renderNewsRail(); }, 600);
  }
  function closeViewer() {
    $("#viewer").hidden = true; $("#launch").hidden = true;
    try { $("#frame").contentWindow.location.replace("about:blank"); } catch { $("#frame").src = "about:blank"; }
    window.PortalCast && window.PortalCast.clearApp();
    document.body.style.overflow = ""; Sfx.back();
    sel = 0; heroTrailer.cur = null; renderRail(); paintHero(true);
  }
  window.PortalLaunch = (a) => launch(a);
  window.PortalViewerOpen = () => !$("#viewer").hidden;
  $("#closeViewer").onclick = () => history.back();
  window.addEventListener("popstate", () => { if (closeTrailer()) return; if (!$("#viewer").hidden) closeViewer(); else if (!$("#detail").hidden) closeDetail(); });
  $("#fullViewer").onclick = () => $("#viewer").requestFullscreen?.();
  $("#playBtn").onclick = () => RAIL[sel] && launch(RAIL[sel]);
  $("#infoBtn").onclick = () => { Sfx.select(); RAIL[sel] && openDetail(RAIL[sel]); };
  $("#favBtn").onclick = () => RAIL[sel] && toggleFav(RAIL[sel]);
  $("#heroArt").onclick = () => RAIL[sel] && openDetail(RAIL[sel]);

  // ---------- 🗂️ اللوحات ----------
  function openSheet(id) { closeSheets(); const s = $(id); s.scrollTop = 0; s.classList.add("open"); s.setAttribute("aria-hidden", "false"); $("#sheetBackdrop").hidden = false; Sfx.select(); }
  function closeSheets() { document.querySelectorAll(".sheet").forEach((s) => { s.classList.remove("open"); s.setAttribute("aria-hidden", "true"); }); $("#sheetBackdrop").hidden = true; }
  $("#settingsBtn").onclick = () => openSheet("#sheet");
  $("#accountBtn").onclick = () => { renderProgress(); openSheet("#authSheet"); };
  $("#lbBtn").onclick = () => { openSheet("#lbSheet"); window.Portal.onLeaderboardOpen?.(); };
  $("#closeSheet").onclick = $("#sheetBackdrop").onclick = closeSheets;
  document.querySelectorAll("[data-close]").forEach((b) => (b.onclick = closeSheets));
  $("#searchBtn").onclick = () => { const s = $("#search"); s.scrollIntoView({ behavior: "smooth", block: "center" }); setTimeout(() => s.focus(), 350); };
  $("#padBtn").onclick = () => { location.href = "/mypad.html"; };
  /* 🥽 مدار بالنظارة: من الجوال ندخل على طول (الشاشة الكاملة تحتاج نفس اللمسة)، ومن الكمبيوتر نفتح المكان بالشاشة العادية.
     الوحدة تنحمّل بدري وبهدوء، عشان أول لمسة ما تضيع بالانتظار */
  let VS = null; const vrLoad = () => import("/apps/shared/vr-shell.js").then((m) => (VS = m)).catch(() => null);
  const vrGo = () => { Sfx.select(); closeSheets(); if (VS && VS.vrPhone()) VS.openShell("hub"); else location.href = "/vr/"; };
  $("#vrBtn").onclick = $("#vrWide").onclick = vrGo; setTimeout(() => vrLoad().then((m) => { $("#vrBtn").hidden = !(m && m.vrPhone()); }), 1800);
  $("#tvHomeBtn").onclick = () => { closeSheets(); window.PortalTVHome && window.PortalTVHome.on(); };

  Object.entries(THEMES).forEach(([id, [a, b]]) => {
    const s = document.createElement("button"); s.className = "swatch"; s.dataset.theme = id; s.setAttribute("aria-label", id);
    s.style.background = `linear-gradient(135deg, ${a}, ${b})`;
    s.onclick = () => { prefs.theme = id; store.set("theme2", id); applyPrefs(); Sfx.select(); GX("check"); };
    $("#themes").appendChild(s);
  });
  [["#soundSeg", "sound"], ["#introSeg", "intro"], ["#motionSeg", "motion"]].forEach(([sel2, key]) =>
    document.querySelectorAll(sel2 + " button").forEach((b) => (b.onclick = () => { prefs[key] = b.dataset.v; store.set(key, prefs[key]); applyPrefs(); Sfx.select(); })));
  $("#nameInput").value = prefs.name;
  $("#nameInput").oninput = (e) => { prefs.name = e.target.value.trim(); store.set("name", prefs.name); greet(); };
  $("#search").oninput = (e) => { query = e.target.value; renderGrid(); };

  // ---------- 🔔 الإشعارات ----------
  function renderNewsState() { const n = unseen().length; $("#newsDot").hidden = n === 0; $("#newsDot").textContent = n > 9 ? "+٩" : AR(n); $("#newsBtn").hidden = NEWS.length === 0; }
  function renderNews() {
    const box = $("#newsList"); box.innerHTML = "";
    if (!NEWS.length) { box.innerHTML = '<p class="muted center">ما فيه إشعارات حالياً 😊</p>'; return; }
    NEWS.forEach((n) => {
      const card = document.createElement("article"); card.className = "news-card" + (seenNews.has(n.id) ? "" : " unread");
      const h = document.createElement("div"); h.className = "news-head";
      const t = document.createElement("b"); t.textContent = n.title; const d = document.createElement("small"); d.textContent = fmtDate(n.date);
      h.append(t, d); card.appendChild(h);
      if (n.items && n.items.length) { const ul = document.createElement("ul"); n.items.forEach((it) => { const li = document.createElement("li"); li.textContent = it; ul.appendChild(li); }); card.appendChild(ul); }
      const app = n.app && APPS.find((a) => a.id === n.app);
      if (n.href && /^[a-z0-9-]+\.html$/.test(n.href)) { const b = document.createElement("a"); b.className = "primary small"; b.href = n.href; b.textContent = "✨ افتح"; b.style.cssText = "display:inline-block;text-decoration:none;margin-inline-end:8px"; card.appendChild(b); }
      if (app) { const b = document.createElement("button"); b.className = "primary small"; b.type = "button"; b.textContent = "▶ افتح " + app.name; b.onclick = () => { closeSheets(); launch(app); }; card.appendChild(b); }
      box.appendChild(card);
    });
  }
  function openNews() { $("#newsToast").hidden = true; renderNews(); openSheet("#newsSheet"); markSeen(NEWS.map((n) => n.id)); renderNewsState(); renderGrid(); renderRail(); renderNewsRail(); paintHero(true); }
  $("#newsBtn").onclick = openNews; $("#allNews").onclick = openNews;
  $("#newsToast").onclick = (e) => { if (e.target.id === "toastClose") { $("#newsToast").hidden = true; return; } openNews(); };
  function showToast() {
    const u = unseen(); if (!u.length) return;
    $("#toastTitle").textContent = u[0].title + (u.length > 1 ? ` (+${AR(u.length - 1)})` : "");
    setTimeout(() => { $("#newsToast").hidden = false; }, 900); setTimeout(() => { $("#newsToast").hidden = true; }, 9000);
  }

  // ---------- 🎮 يد التحكم والكيبورد ----------
  const busy = () => !!window.__cover || !$("#viewer").hidden || document.body.classList.contains("tvmode") || document.body.classList.contains("booting");
  const typing = () => { const t = document.activeElement; return t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA"); };
  function back() {
    if (!$("#trModal").hidden) { Sfx.back(); history.back(); return; }
    if (document.querySelector(".sheet.open")) { closeSheets(); Sfx.back(); return; }
    if (!$("#detail").hidden) { Sfx.back(); history.back(); }
  }
  addEventListener("keydown", (e) => {
    if (busy()) return;
    if (e.key === "Escape") { back(); return; }
    if (typing() || document.querySelector(".sheet.open")) return;
    if (!$("#trModal").hidden) return;
    if (!$("#detail").hidden) { if (e.key === "Enter" && detailApp) { e.preventDefault(); launch(detailApp); } return; }
    if (e.key === "ArrowLeft") { e.preventDefault(); focusTile(sel + 1); }
    else if (e.key === "ArrowRight") { e.preventDefault(); focusTile(sel - 1); }
    else if (e.key === "Enter" && (document.activeElement === document.body || document.activeElement.closest?.("#rail"))) { e.preventDefault(); launch(RAIL[sel]); }
    else if (e.key.toLowerCase() === "i") { openDetail(RAIL[sel]); }
  });
  /* 🎮 يد التحكم: التنقّل كله من المحرّك المشترك (apps/shared/pad.js). هنا بس وش الشاشة المفتوحة وكيف ترجع.
     الأغلفة: يمين/يسار يغيّر اللعبة، A يشغّل، Y صفحة اللعبة، X المفضلة، ☰ صفحة «يدي» */
  const scene = () => (!$("#trModal").hidden ? $("#trModal") : document.querySelector(".sheet.open") || (!$("#detail").hidden ? $("#detail") : document.body.classList.contains("booting") ? $("#boot") : document.body));
  window.PadUI = {
    off: () => !!window.__cover || !$("#viewer").hidden || !$("#launch").hidden || document.body.classList.contains("tvmode") || document.body.classList.contains("launching"),
    get help() { return $("#viewer").hidden; }, title: "أزرار يدك بمدار", hint: false, scope: scene,
    first: (r) => (r === document.body ? $("#rail .tile.sel") : r.id === "detail" ? $("#dPlay") : r.id === "boot" ? $("#bootPress") : r.id === "trModal" ? $("#trX") : null),
    move: (dx, dy, el) => { if (!dx || !el.closest("#rail")) return false; const i = Math.max(0, Math.min(RAIL.length - 1, sel - dx)); if (i !== sel) focusTile(i, true); const t = $("#rail").children[i]; if (t) window.Pad.focus(t); return true; },
    hot: (k) => { if (k !== "start" || scene() !== document.body) return false; location.href = "/mypad.html"; return true; },
    back: () => { if (scene() === document.body && !$("#newsToast").hidden) { $("#newsToast").hidden = true; return; } if (scene() === document.body || scene().id === "boot") return false; back(); },
    onMove: (el) => { const r = el.closest("#rail"); if (r) { const i = [...r.children].indexOf(el); if (i >= 0 && i !== sel) focusTile(i, true); } },
    keys: () => [["L ✚", "تنقّل"], ["A", "شغّل اللعبة"], ["Y", "صفحة اللعبة"], ["X", "المفضلة"], ["B", "رجوع"], ["R", "تنزيل الصفحة"], ["LB RB", "التبويبات"], ["☰", "صفحة «يدي»"]],
  };
  addEventListener("pad-using", (e) => document.body.classList.toggle("pad", !!e.detail));

  // ---------- 🕐 الساعة ----------
  const tick = () => { $("#clock").textContent = new Date().toLocaleTimeString("ar", { hour: "2-digit", minute: "2-digit" }); };
  tick(); setInterval(tick, 20000);

  // ---------- ⚡ شاشة التشغيل ----------
  /* رجعت من روقان (أو زر الرجوع): نشيل ستارة الدخول لو بقت، ونرجع بهدوء بدون مقدمة البوابة */
  addEventListener("pageshow", (e) => { if (e.persisted) { const C = $("#calmL"); if (C) { C.hidden = true; C.classList.remove("on"); } document.body.classList.remove("launching"); } });
  function boot() {
    $("#bootName").textContent = B.name; $("#bootEn").textContent = B.en || "";
    const fromApp = new URLSearchParams(location.search).get("from");
    if (fromApp) { try { history.replaceState(history.state, "", location.pathname + location.hash); } catch {} $("#boot").hidden = true; document.body.classList.remove("booting"); document.body.classList.add("entered", "back-calm"); setTimeout(() => document.body.classList.remove("back-calm"), 1400); GX("event", "entered"); return; }
    const booted = (() => { try { return sessionStorage.getItem("portal:booted"); } catch { return null; } })();
    const mode = prefs.intro === "off" || location.hash.startsWith("#login") ? "off" : booted || prefs.intro === "short" ? "short" : "full";
    let entering = false;
    const enter = (gesture) => {
      if (entering || document.body.classList.contains("entered")) return; entering = true;
      try { sessionStorage.setItem("portal:booted", "1"); } catch {}
      const bt = $("#boot"), out = () => {
        bt.classList.add("out"); document.body.classList.remove("booting"); document.body.classList.add("entered");
        setTimeout(() => { bt.hidden = true; $("#bootFlash").classList.remove("on"); showToast(); GX("event", "entered"); }, 800);
      };
      if (gesture) heroNow();
      if (mode !== "full" || !gesture) return out();
      /* 🎬 لحظة الدخول: ٠٫٩ث شحن (مع نفَس الصوت) ← وميض + موجة مع الضربة ← الواجهة */
      Sfx.init(); Sfx.boot(); bt.classList.add("charge");
      setTimeout(() => { bt.classList.add("hit"); $("#bootFlash").classList.add("on"); if (navigator.vibrate) try { navigator.vibrate(30); } catch {} }, 880);
      setTimeout(out, 1050);
    };
    if (mode === "off") { $("#boot").hidden = true; document.body.classList.remove("booting"); document.body.classList.add("entered"); showToast(); GX("event", "entered"); return; }
    // تحميل حقيقي: الخطوط + صور الأغلفة
    const urls = [...new Set(APPS.flatMap((a) => [coverOf(a), smallOf(a)]).filter(Boolean))];
    let done = 0; const total = urls.length + 1, lines = ["تهيئة النواة…", "تحميل المكتبة (" + AR(APPS.length) + " منتجات)…", "تجهيز الأغلفة…", "مزامنة التقدّم…", "جاهز"];
    const minT = mode === "short" ? 700 : 2600, t0 = Date.now(); let shown = 0;
    const step = () => {
      const real = done / total, timeK = Math.min(1, (Date.now() - t0) / minT), k = Math.min(real, timeK);
      shown += (k - shown) * 0.25; if (k >= 1 && shown > 0.985) shown = 1;
      $("#bootFill").style.width = (shown * 100).toFixed(1) + "%"; $("#bootPct").textContent = AR(Math.round(shown * 100)) + "%";
      $("#bootLine").textContent = lines[Math.min(lines.length - 1, Math.floor(shown * (lines.length - 1) + 0.02))];
      if (shown < 1) return requestAnimationFrame(step);
      if (mode === "short") return setTimeout(enter, 150);
      const pb = $("#bootPress"); pb.hidden = false; pb.focus();
      setTimeout(() => enter(false), 6000); // ما ضغط؟ ندخل لحالنا
    };
    urls.forEach((u) => { const im = new Image(); im.onload = im.onerror = () => done++; im.src = u; });
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => done++);
    setTimeout(() => { done = total; }, 6000); // ما نعلق لو النت بطيء
    requestAnimationFrame(step);
    $("#bootPress").onclick = () => enter(true);
    $("#boot").addEventListener("pointerdown", () => { if (!$("#bootPress").hidden) enter(true); });
    addEventListener("keydown", (e) => { if (!$("#bootPress").hidden && (e.key === "Enter" || e.key === " ")) enter(true); });
  }

  // ---------- واجهة لـ auth.js ----------
  window.Portal = {
    appIds: () => C.apps.map((a) => a.id),
    localSave: (id) => store.get("save:" + id, null),
    setLocalSave: (id, d) => store.set("save:" + id, d),
    clearLocalSaves: () => { C.apps.forEach((a) => store.del("save:" + a.id)); GX("clear"); },
    setUserName: (n) => { accountName = n; $("#nameField").hidden = !!n; greet(); },
    setOwner: (v) => { isOwner = !!v; if (detailApp) $("#dMap").hidden = !(detailApp.roadmap && isOwner); },
    renderGrid, renderProgress, closeSheets, openSheet,
  };

  // ---------- حماية من النسخ (ردع) ----------
  document.addEventListener("contextmenu", (e) => e.preventDefault());
  document.addEventListener("dragstart", (e) => e.preventDefault());
  document.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && ["s", "u", "p"].includes(k)) e.preventDefault();
    if (e.key === "F12" || ((e.ctrlKey || e.metaKey) && e.shiftKey && ["i", "j", "c"].includes(k))) e.preventDefault();
  });

  // ---------- يلا ----------
  document.title = B.name;
  $("#brandName").textContent = B.name; $("#brandEn").textContent = B.en || "";
  $("#footer").innerHTML = "<b></b> · صُنع بحب بواسطة <span></span> · " + AR(new Date().getFullYear()) + '<br><a href="terms.html">الشروط</a> · <a href="privacy.html">الخصوصية</a> · <a href="refund.html">الاسترجاع</a>';
  $("#footer b").textContent = B.name; $("#footer span").textContent = C.owner;
  { const keep = store.get("sel", null); RAIL = railApps(); const i = RAIL.findIndex((a) => a.id === keep); sel = i >= 0 ? i : 0; }
  renderRail(); renderChips(); renderGrid(); renderNewsRail(); applyPrefs(); renderNewsState(); paintHero(true);
  GX("init", {
    $, AR, store, APPS, NEWS, Sfx, smallOf, openSheet, brand: B.name,
    unseenCount: () => unseen().length, favCount: () => favs.size, theme: () => prefs.theme,
    userName: () => accountName || prefs.name,
    fmtDay: (t) => { try { return new Date(t).toLocaleDateString("ar-SA-u-ca-gregory", { day: "numeric", month: "long" }); } catch { return ""; } },
  });
  GX("event", "visit");
  paintHero(true);
  boot();
  /* 📴 البوابة والألعاب تفتح بدون نت (sw.js: الشبكة أولاً، والمحفوظ احتياط) */
  try { if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {}); } catch (e) {}
})();
