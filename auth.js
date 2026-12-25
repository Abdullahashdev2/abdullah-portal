/* الحسابات وحفظ التقدم في السحابة (Firebase)
   يشتغل فقط إذا عبّيت إعدادات firebase في config.js */
const cfg = (window.PORTAL || {}).firebase || {};
if (cfg.apiKey) init().catch((e) => console.error("Firebase:", e));

async function init() {
  const base = "https://www.gstatic.com/firebasejs/10.12.2/";
  const [{ initializeApp }, A, F] = await Promise.all([
    import(base + "firebase-app.js"),
    import(base + "firebase-auth.js"),
    import(base + "firebase-firestore.js"),
  ]);
  const app = initializeApp(cfg);
  const auth = A.getAuth(app);
  // apps inside the portal (e.g. «رسمات علي») can ask for the signed-in user's token for protected features
  window.PortalAuth = { user: () => auth.currentUser, getIdToken: async () => (auth.currentUser ? auth.currentUser.getIdToken() : null) };
  const db = F.getFirestore(app);
  auth.languageCode = "ar";

  const P = window.Portal;
  const $ = (s) => document.querySelector(s);
  const msg = (t, ok) => { const m = $("#authMsg"); m.textContent = t || ""; m.className = "auth-msg" + (ok ? " ok" : ""); };

  const ERR = {
    "auth/invalid-email": "الإيميل غير صحيح",
    "auth/missing-password": "اكتب كلمة المرور",
    "auth/weak-password": "كلمة المرور لازم 6 أحرف أو أكثر",
    /* S-014: نفس الرسالة سواء الإيميل مسجّل أو لا — عشان محد يعرف مين عنده حساب */
    "auth/email-already-in-use": "ما قدرنا ننشئ الحساب بهذا الإيميل — لو عندك حساب اختر «دخول» أو «نسيت كلمة المرور»",
    "auth/invalid-credential": "الإيميل أو كلمة المرور غلط",
    "auth/wrong-password": "الإيميل أو كلمة المرور غلط",
    "auth/user-not-found": "الإيميل أو كلمة المرور غلط",
    "auth/too-many-requests": "محاولات كثيرة — انتظر شوي وجرّب",
    "auth/network-request-failed": "تأكد من الإنترنت",
    "auth/popup-closed-by-user": "",
    "auth/cancelled-popup-request": "",
  };
  const fail = (e) => msg(ERR[e.code] ?? "صار خطأ، جرّب مرة ثانية");

  // ---------- ربط الحفظ بالسحابة ----------
  const ref = (id) => F.doc(db, "users", auth.currentUser.uid, "progress", id);
  const cloud = {
    async get(id) { const s = await F.getDoc(ref(id)); return s.exists() ? s.data() : null; },
    set(id, data) { return F.setDoc(ref(id), data); },
    async submitScore(id, score) {
      const board = boardById(id);
      if (!board || !auth.currentUser) return;
      const u = auth.currentUser, r = F.doc(db, "leaderboards", id, "scores", u.uid);
      const cur = await F.getDoc(r);
      if (cur.exists() && !isBetter(board, score, cur.data().score)) return;
      /* S-005: الوقت من السيرفر، والصورة بس لو من Google (قواعد Firestore ترفض غيرها) */
      const photo = /^https:\/\/[a-z0-9-]+\.googleusercontent\.com\/\S*$/.test(u.photoURL || "") && u.photoURL.length <= 500 ? u.photoURL : "";
      if (!(Number.isFinite(score) && score >= 0 && score <= 1e8)) return;
      await F.setDoc(r, { name: firstName(u) || "لاعب", photo, score, updatedAt: F.serverTimestamp() });
    },
  };

  // ---------- المتصدرين ----------
  // كل لعبة لها لوحة وحدة، أو أكثر عن طريق boards
  const lbBoards = () => window.PORTAL.apps.filter((a) => a.leaderboard).flatMap((a) =>
    a.leaderboard.boards
      ? a.leaderboard.boards.map((b) => ({ ...b }))
      : [{ id: a.id, name: a.name, unit: a.leaderboard.unit, lowerIsBetter: a.leaderboard.lowerIsBetter }]);
  const boardById = (id) => lbBoards().find((b) => b.id === id);
  const isBetter = (b, x, y) => (b.lowerIsBetter ? x < y : x > y);
  const firstName = (u) => (u.displayName || u.email.split("@")[0]).trim().split(/\s+/)[0].slice(0, 20);
  let lbCurrent = null;

  function avatarEl(name, photo) {
    const d = document.createElement("span");
    d.className = "lb-av";
    if (photo) { const i = new Image(); i.src = photo; i.alt = ""; i.referrerPolicy = "no-referrer"; d.appendChild(i); }
    else d.textContent = (name || "؟")[0];
    return d;
  }

  async function renderLeaderboard(id) {
    lbCurrent = id;
    const lb = boardById(id), user = auth.currentUser;
    document.querySelectorAll("#lbTabs button").forEach((b) => b.classList.toggle("active", b.dataset.id === id));
    const list = $("#lbList"), mine = $("#lbMine");
    list.innerHTML = ""; mine.hidden = true;
    $("#lbLogin").hidden = !!user;
    if (!user) { $("#lbHint").textContent = "سجّل دخول عشان تشوف المتصدرين وتدخل المنافسة 💪"; return; }
    $("#lbHint").textContent = lb.lowerIsBetter ? "الأقل " + lb.unit + " هو الأفضل" : "الأعلى هو الأفضل";
    list.innerHTML = '<li class="lb-loading">⏳ جاري التحميل...</li>';
    try {
      const col = F.collection(db, "leaderboards", id, "scores");
      const snap = await F.getDocs(F.query(col, F.orderBy("score", lb.lowerIsBetter ? "asc" : "desc"), F.limit(10)));
      if (lbCurrent !== id) return;
      list.innerHTML = "";
      let meInTop = false;
      const medals = ["🥇", "🥈", "🥉"];
      snap.docs.forEach((d, i) => {
        const v = d.data(), me = d.id === user.uid;
        if (me) meInTop = true;
        const li = document.createElement("li");
        li.className = "lb-row" + (me ? " me" : "") + (i < 3 ? " top" : "");
        const rank = document.createElement("span"); rank.className = "lb-rank"; rank.textContent = medals[i] || i + 1;
        const nm = document.createElement("span"); nm.className = "lb-name"; nm.textContent = v.name + (me ? " (أنت)" : "");
        const sc = document.createElement("span"); sc.className = "lb-score"; sc.textContent = v.score + " " + (lb.unit || "");
        li.append(rank, avatarEl(v.name, v.photo), nm, sc);
        list.appendChild(li);
      });
      if (!snap.docs.length) list.innerHTML = '<li class="lb-empty">ما أحد لعب لسا — كن الأول! 🚀</li>';
      if (!meInTop) {
        const my = await F.getDoc(F.doc(db, "leaderboards", id, "scores", user.uid));
        if (lbCurrent !== id) return;
        if (my.exists()) {
          const ahead = await F.getCountFromServer(F.query(col, F.where("score", lb.lowerIsBetter ? "<" : ">", my.data().score)));
          mine.textContent = `ترتيبك: #${ahead.data().count + 1} · ${my.data().score} ${lb.unit || ""} — قرّبت! 💪`;
        } else mine.textContent = "العب عشان يطلع اسمك هنا 🎮";
        mine.hidden = false;
      }
    } catch (e) {
      console.error(e);
      list.innerHTML = '<li class="lb-empty">تعذّر التحميل — تأكد من الإنترنت</li>';
    }
  }

  if (lbBoards().length) {
    $("#lbBtn").hidden = false;
    lbBoards().forEach((a) => {
      const b = document.createElement("button");
      b.type = "button"; b.dataset.id = a.id; b.textContent = a.name;
      b.onclick = () => renderLeaderboard(a.id);
      $("#lbTabs").appendChild(b);
    });
    P.onLeaderboardOpen = () => renderLeaderboard(lbCurrent || lbBoards()[0].id);
    $("#lbLogin").onclick = () => { P.renderProgress(); P.openSheet("#authSheet"); };
  }

  async function sync() {
    // يرفع تقدم الجهاز إذا ما له نسخة بالحساب، أو ينزّل نسخة الحساب للجهاز
    await Promise.all(P.appIds().map(async (id) => {
      try {
        const c = await cloud.get(id), l = P.localSave(id);
        if (!c && l) await cloud.set(id, l);
        else if (c && (!l || (c.updatedAt || 0) >= (l.updatedAt || 0))) P.setLocalSave(id, c);
        else if (c && l) await cloud.set(id, l);
        const best = P.localSave(id);
        const sc = best && (best.scores || (typeof best.score === "number" ? { [id]: best.score } : {}));
        for (const [bid, v] of Object.entries(sc || {})) if (typeof v === "number" && v > 0) await cloud.submitScore(bid, v);
      } catch (e) {}
    }));
    P.renderGrid();
  }

  // ---------- الواجهة ----------
  $("#accountBtn").hidden = false;
  let mode = "login";
  function setMode(m) {
    mode = m;
    $("#authTitle").textContent = m === "login" ? "👋 تسجيل الدخول" : "✨ حساب جديد";
    $("#nameRow").hidden = m === "login";
    $("#authSubmit").textContent = m === "login" ? "دخول" : "إنشاء الحساب";
    $("#authSwitch").textContent = m === "login" ? "ما عندك حساب؟ سجّل الآن" : "عندك حساب؟ ادخل";
    $("#forgot").hidden = m !== "login";
    msg("");
  }
  $("#authSwitch").onclick = () => setMode(mode === "login" ? "signup" : "login");

  $("#googleBtn").onclick = async () => {
    msg("");
    const prov = new A.GoogleAuthProvider();
    prov.setCustomParameters({ prompt: "select_account" });
    try { await A.signInWithPopup(auth, prov); }
    catch (e) {
      if (e.code === "auth/popup-blocked" || e.code === "auth/operation-not-supported-in-this-environment")
        return A.signInWithRedirect(auth, prov);
      fail(e);
    }
  };

  $("#authForm").onsubmit = async (e) => {
    e.preventDefault();
    const email = $("#email").value.trim(), pass = $("#password").value;
    $("#authSubmit").disabled = true;
    try {
      if (mode === "login") await A.signInWithEmailAndPassword(auth, email, pass);
      else {
        const name = $("#signupName").value.trim();
        if (!name) { msg("اكتب اسمك"); return; }
        const { user } = await A.createUserWithEmailAndPassword(auth, email, pass);
        await A.updateProfile(user, { displayName: name });
        showAccount(user);
      }
    } catch (err) { fail(err); }
    finally { $("#authSubmit").disabled = false; }
  };

  $("#forgot").onclick = async () => {
    const email = $("#email").value.trim();
    if (!email) return msg("اكتب إيميلك أول، بعدين اضغط «نسيت كلمة المرور»");
    const sent = () => msg("لو الإيميل مسجّل عندنا، بيوصلك رابط خلال دقايق 📩 (شيّك على الرسائل المزعجة)", true);
    try { await A.sendPasswordResetEmail(auth, email); sent(); }
    catch (e) { if (e.code === "auth/user-not-found") sent(); else fail(e); }
  };

  $("#logoutBtn").onclick = async () => {
    await A.signOut(auth);
    P.clearLocalSaves(); // ما يشوف الشخص اللي بعده تقدمك على نفس الجهاز
    P.renderGrid();
    P.closeSheets();
  };

  // ---------- 🗑️ احذف حسابي وبياناتي (الشروط والخصوصية تعد فيه) ----------
  let byeMsg = null;
  const delIn = $("#delConfirm"), delBtn = $("#delBtn"), delMsg = (t, ok) => { const m = $("#delMsg"); m.textContent = t || ""; m.className = "auth-msg" + (ok ? " ok" : ""); };
  if (delIn) delIn.oninput = () => { delBtn.disabled = delIn.value.trim() !== "احذف"; };
  /* S-013: الحذف يحتاج دخول حديث — لو آخر دخول أقدم من ٥ دقايق نأكد إنه أنت (Google أو كلمة المرور) قبل ما نحذف أي شي */
  const delPass = $("#delPass"), hasPass = (u) => u.providerData.some((p) => p.providerId === "password");
  const delOpen = $("#delAcc"); if (delOpen) delOpen.addEventListener("toggle", () => { const u = auth.currentUser; if (delPass && u) delPass.hidden = !hasPass(u); });
  async function freshLogin(u) {
    const t = await u.getIdTokenResult();
    if (Date.now() - Date.parse(t.authTime) < 5 * 60000) return true;
    if (hasPass(u)) {
      const pw = delPass ? delPass.value : "";
      if (!pw) { if (delPass) { delPass.hidden = false; delPass.focus(); } delMsg("اكتب كلمة المرور عشان نتأكد إنه أنت"); return false; }
      await A.reauthenticateWithCredential(u, A.EmailAuthProvider.credential(u.email, pw));
    } else {
      const prov = new A.GoogleAuthProvider(); prov.setCustomParameters({ prompt: "select_account" });
      await A.reauthenticateWithPopup(u, prov);
    }
    await u.getIdToken(true); return true;
  }
  if (delBtn) delBtn.onclick = async () => {
    const u = auth.currentUser; if (!u || delIn.value.trim() !== "احذف") return;
    delBtn.disabled = true; delMsg("⏳ نتأكد إنه أنت…");
    try { if (!(await freshLogin(u))) { delBtn.disabled = false; return; } }
    catch (e) {
      const why = { "auth/wrong-password": "كلمة المرور غلط", "auth/invalid-credential": "كلمة المرور غلط", "auth/user-mismatch": "اخترت حساب ثاني — اختر نفس حسابك", "auth/popup-closed-by-user": "ما تأكد الدخول — جرّب مرة ثانية", "auth/too-many-requests": "محاولات كثيرة — انتظر شوي" }[e.code];
      delMsg(why || "ما قدرنا نتأكد إنه أنت — جرّب مرة ثانية"); delBtn.disabled = false; return;
    }
    if (delPass) delPass.value = "";
    delMsg("⏳ نحذف…");
    window.PortalSave.cloud = null; /* نوقف الحفظ بالسحابة عشان ما يرجع شي أثناء الحذف */
    let partial = false;
    try {
      // ١) التقدّم: كل وثيقة بـ users/{uid}/progress (حتى ألعاب انشالت من القائمة)
      const ps = await F.getDocs(F.collection(db, "users", u.uid, "progress"));
      await Promise.all(ps.docs.map((d) => F.deleteDoc(d.ref)));
      // ٢) نتائجي بالمتصدرين
      await Promise.all(lbBoards().map((b) => F.deleteDoc(F.doc(db, "leaderboards", b.id, "scores", u.uid))));
      // ٣) السيرفر: الطلبات + العوالم الخاصة + الصلاحيات + حساب الدخول
      let srv = null;
      try {
        const r = await fetch("api/delete-me", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ idToken: await u.getIdToken(), confirm: "احذف" }) });
        srv = r.ok ? await r.json() : null;
      } catch (e) { srv = null; }
      if (!srv || !srv.ok) {
        // السيرفر مو جاهز: نحذف حساب الدخول من هنا، والباقي (لو فيه طلبات/اشتراك) يحتاج نحذفه يدوياً
        partial = true;
        try { await A.deleteUser(u); }
        catch (e) {
          if (e.code === "auth/requires-recent-login") { P.clearLocalSaves(); delMsg("انحذف تقدّمك ✓ — عشان نحذف الحساب نفسه: سجّل خروج وادخل من جديد، وبعدها احذف مرة ثانية"); delBtn.disabled = false; return; }
          throw e;
        }
      }
    } catch (e) {
      console.error("delete account", e);
      delMsg("ما كمل الحذف — تأكد من الإنترنت وجرّب مرة ثانية، أو راسلنا"); delBtn.disabled = false; return;
    }
    byeMsg = partial ? "انحذف حسابك ✓ — لو كان عندك طلب «اطلب عالمك» أو اشتراك، راسلنا نحذفه" : "انحذف حسابك وكل بياناتك ✓";
    P.clearLocalSaves();
    delIn.value = ""; delMsg(""); $("#delAcc").open = false;
    await A.signOut(auth).catch(() => {});
    P.renderGrid();
  };

  function showAccount(user) {
    const name = user.displayName || user.email.split("@")[0];
    $("#accountName").textContent = name;
    $("#accountEmail").textContent = user.email;
    const av = $("#avatar"), btn = $("#accountBtn");
    av.textContent = ""; btn.textContent = "";
    if (user.photoURL) {
      const img = new Image(); img.src = user.photoURL; img.alt = ""; img.referrerPolicy = "no-referrer";
      av.appendChild(img); btn.appendChild(img.cloneNode());
    } else { av.textContent = name[0]; btn.textContent = name[0]; }
    btn.classList.add("signed");
    P.setUserName(name);
  }

  // ---------- 🔒 الصلاحيات: نقراها من Firestore (للقراءة بس — الكتابة من السيرفر) ----------
  const PA = window.PortalAccess;
  const accessText = () => {
    const i = PA.info(), plan = i.plan.name || "عالمي+", el = $("#accessInfo"); if (!el) return;
    const days = i.plus ? Math.ceil((i.plusUntil - Date.now()) / 86400000) : 0;
    el.textContent = (i.plus ? `${i.plan.ico || "⭐"} مشترك بـ«${plan}» — باقي ${days} يوم` : `ما عندك اشتراك «${plan}» حالياً`) + (i.items.length ? ` · ${i.items.length} عالم خاص` : "");
  };
  async function loadAccess(user) {
    try { const d = await F.getDoc(F.doc(db, "entitlements", user.uid)); PA.set(d.exists() ? d.data() : null); }
    catch (e) { console.warn("access load", e); }
    accessText();
  }
  PA.onChange.push(accessText);
  const rf = $("#redeemForm");
  if (rf) rf.addEventListener("submit", async (e) => {
    e.preventDefault(); const inp = $("#redeemCode"), m = $("#redeemMsg"), btn = rf.querySelector("button");
    const code = inp.value.trim(); if (!code) return;
    btn.disabled = true; m.className = "auth-msg"; m.textContent = "⏳ نتحقق…";
    const r = await PA.redeem(code); btn.disabled = false;
    if (r.ok) { m.className = "auth-msg ok"; m.textContent = "✅ تفعّل" + (r.label ? ": " + r.label : "") + " — افتح اللعبة من جديد"; inp.value = ""; }
    else m.textContent = r.error || "ما زبط، جرّب مرة ثانية";
  });

  // ---------- 🔐 تذكرة خارطة الطريق: كوكي على /docs بس، والسيرفر (worker.js) يقرر إذا أنت صاحب البوابة ----------
  const ownerCookie = (t) => { document.cookie = "nw_owner=" + (t ? encodeURIComponent(t) + "; Max-Age=3600" : "; Max-Age=0") + "; Path=/docs; SameSite=Strict" + (location.protocol === "https:" ? "; Secure" : ""); };
  A.onIdTokenChanged(auth, async (user) => {
    let owner = false;
    try {
      ownerCookie(user ? await user.getIdToken() : null);
      if (user) { const r = await fetch("docs/__owner", { cache: "no-store", credentials: "same-origin" }); owner = r.ok && (await r.json()).owner === true; }
    } catch (e) { owner = false; }
    P.setOwner && P.setOwner(owner);
  });

  A.getRedirectResult(auth).catch(fail);
  A.onAuthStateChanged(auth, async (user) => {
    $("#loginView").hidden = !!user;
    $("#accountView").hidden = !user;
    if (user) {
      if (location.hash === "#login-request") { location.replace("request.html"); return; } /* ✨ رجوع لصفحة «اطلب عالمك» */
      showAccount(user);
      P.closeSheets();
      window.PortalSave.cloud = cloud;
      loadAccess(user);
      await sync();
      P.renderProgress();
    } else {
      window.PortalSave.cloud = null;
      if (window.PortalAccess) window.PortalAccess.set(null);
      const btn = $("#accountBtn");
      btn.classList.remove("signed"); btn.textContent = "👤";
      P.setUserName(null);
      setMode("login");
      if (byeMsg) { msg(byeMsg, true); byeMsg = null; }
      if (location.hash.startsWith("#login")) setTimeout(() => P.openSheet("#authSheet"), 300);
    }
  });
}
