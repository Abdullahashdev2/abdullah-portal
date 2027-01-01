/* =====================================================================
   🌐 «المتصفح السحابي»: متصفح حقيقي يشتغل على سيرفر وينرسم على أي شاشة ثلاثية الأبعاد
   - صاحب الحساب يفتحه (السيرفر /api/cloud-browser يتأكد منه ويخبي المفتاح)، والثاني ينضم بنفس الرابط
   - الصورة توصل فريمات → نحطها بخامة three.js على الشاشة (تنحني مع الشاشة وتنوّر الغرفة)
   - التحكم: لمس/فأرة على الشاشة نفسها (نقرة، سحب = تمرير)، كيبورد (حتى كيبورد الجوال)،
     ومؤشر وهمي للريموت ويد التحكم (أسهم تحرّك المؤشر، OK = نقرة)
   - يطفى لحاله لو ما أحد استخدمه (السيرفر يحدد المهلة)، ونطفيه إحنا لما تطلع من الصفحة
   ===================================================================== */
import * as THREE from 'three';

const API = '/api/cloud-browser';
const FB = { apiKey: 'AIzaSyDji29RllwH-IjsXMGRAIFlwekD-tJdRNU', authDomain: 'abdullah-apps-dev2.firebaseapp.com', projectId: 'abdullah-apps-dev2', appId: '1:649786113734:web:a0ba215f0a71cf260c21c7' };
const PROFILE_KEY = 'nw_cb_profile', USE_KEY = 'nw_cb_use';
/* الباقة المجانية عند الخدمة: ١٠ آلاف دقيقة كل شهر، والدقيقة تنحسب على كل شخص متصل. نعدّها هنا (تقريباً) ونوقف قبل ما تخلص */
export const FREE_MIN = 10000, KEEP_MIN = 200;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const _P0 = new THREE.Vector2(0, 0);
const monthOf = () => new Date().toISOString().slice(0, 7);
function used() { let o = null; try { o = JSON.parse(localStorage.getItem(USE_KEY) || 'null'); } catch (e) { o = null; } return o && o.m === monthOf() && Number.isFinite(o.n) && o.n > 0 ? o.n : 0; }
function addUse(n) { try { localStorage.setItem(USE_KEY, JSON.stringify({ m: monthOf(), n: Math.round((used() + n) * 10) / 10 })); } catch (e) { /* */ } }
/* الرقم الحقيقي من الخدمة (كل أجهزتك مع بعض): ناخذ الأعلى، عشان ما نتجاوز المجاني */
function seenUse(sec) { if (Number.isFinite(sec) && sec >= 0 && sec / 60 > used()) { try { localStorage.setItem(USE_KEY, JSON.stringify({ m: monthOf(), n: Math.round(sec / 6) / 10 })); } catch (e) { /* */ } } }
export const freeLeft = () => Math.max(0, FREE_MIN - KEEP_MIN - used());

/* رابط الانضمام لازم يكون https ومن نطاق الخدمة بس (نفس فحص السيرفر) — أي شي ثاني من الشريك نرفضه */
export function embedOk(e) {
  if (typeof e !== 'string' || e.length > 1024) return false;
  try { const u = new URL(e); return u.protocol === 'https:' && !u.username && !u.password && (u.hostname === 'hyperbeam.com' || u.hostname.endsWith('.hyperbeam.com')); } catch (x) { return false; }
}
/* عنوان تكتبه: نضيف https:// لو ناقص، ونمنع أي شي غير http/https */
export function webAddress(s) {
  s = String(s || '').trim(); if (!s || s.length > 2048 || /\s/.test(s)) return null;
  if (!/^[a-z][a-z0-9+.-]*:/i.test(s)) s = 'https://' + s;
  let u; try { u = new URL(s); } catch (e) { return null; }
  if (!/^https?:$/.test(u.protocol) || u.username || u.password || !u.hostname.includes('.')) return null;
  return u.href;
}
/* اللي تكتبه بشريط العنوان: عنوان → يفتحه، كلمات → بحث (المتصفح السحابي متصفح كامل، فالبحث يشتغل فيه) */
/* محركات البحث الكبيرة توقف المتصفحات السحابية بفحص «أنت روبوت؟»، فنستخدم محرك الخدمة نفسها.
   وصفحة البداية صفحتنا: أزرار كبيرة وخلفية غامقة (لو نجرّب من جهازنا، المتصفح السحابي ما يوصل لها فنفتح البحث) */
export const SEARCH = 'https://duckduckgo.com/?q=';
export const HOME = location.protocol === 'https:' ? location.origin + '/apps/ninja-worlds/web-home.html' : 'https://duckduckgo.com/';
/* صفحة «لحظة… نتأكد إنك إنسان» أو «ممنوع»: نعرفها من عنوان التبويب عشان نشرحها لك (ما نتجاوزها) */
export const wallOf = (t) => { t = String(t || '').trim().slice(0, 200); return /^(just a moment|one moment,? please|performing security|security verification|checking (your browser|if the site)|verify(ing)? (you|that you)|are you (a )?(human|robot)|robot check|captcha)/i.test(t) || /^لحظة(…|\.\.\.)/.test(t) ? 'check' : /^(access denied|attention required|403\b|forbidden|sorry, you have been blocked|unusual traffic)/i.test(t) ? 'deny' : ''; };
export function searchOrUrl(s) {
  s = String(s || '').trim().slice(0, 400); if (!s) return null;
  /* «https://www.اسم/» ناقصها .com أو غيره: ما فيه موقع بهالعنوان، فنبحث عن الاسم */
  const bare = s.match(/^(?:https?:\/\/)?www\.([^\s./:?#]+)\/?$/i); if (bare) return SEARCH + encodeURIComponent(bare[1]);
  if (!/\s/.test(s) && (/^[a-z][a-z0-9+.-]*:\/\//i.test(s) || /^[^\s/]+\.[a-z\u0600-\u06ff]{2,}(:\d+)?(\/|$)/i.test(s))) return webAddress(s);
  return SEARCH + encodeURIComponent(s);
}
export function hostOf(u) { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } }
/* نقطة على الشاشة (uv من الـraycast) → مكانها داخل الصفحة 0..1، مع حساب الأشرطة السودا (uFit) */
export function uvToPage(uv, fit) {
  const fx = (uv.x - 0.5) / (fit ? fit.x : 1) + 0.5, fy = (uv.y - 0.5) / (fit ? fit.y : 1) + 0.5;
  if (fx < 0 || fx > 1 || fy < 0 || fy > 1) return null;
  return { x: fx, y: 1 - fy };
}

/* تذكرة الدخول: من البوابة لو اللعبة داخلها، وإلا نفتح Firebase بنفس إعدادات البوابة (نفس الجلسة المحفوظة) */
let fbP = null;
export async function ownerToken() {
  for (const w of [window, window.parent]) { try { if (w && w.PortalAuth && w.PortalAuth.getIdToken) { const t = await w.PortalAuth.getIdToken(); if (t) return t; } } catch (e) {} }
  if (!fbP) fbP = (async () => {
    const base = 'https://www.gstatic.com/firebasejs/10.12.2/';
    const [{ initializeApp, getApps }, A] = await Promise.all([import(base + 'firebase-app.js'), import(base + 'firebase-auth.js')]);
    let cfg = FB; try { if (window.parent && window.parent.PORTAL && window.parent.PORTAL.firebase && window.parent.PORTAL.firebase.apiKey) cfg = window.parent.PORTAL.firebase; } catch (e) {}
    const a = A.getAuth(getApps().length ? getApps()[0] : initializeApp(cfg));
    await new Promise((r) => { const u = A.onAuthStateChanged(a, () => { u(); r(); }); setTimeout(r, 4000); });
    return a;
  })().catch(() => null);
  const a = await fbP; try { return a && a.currentUser ? await a.currentUser.getIdToken() : null; } catch (e) { return null; }
}

export class CloudScreen {
  /* opts: renderer, toast(msg), onState(state), sdk (للاختبار: بديل عن مكتبة الخدمة), fetch (للاختبار) */
  constructor(opts = {}) {
    this.o = opts; this.hb = null; this.state = 'off'; this.owner = false; this.id = null; this.embed = null; this.admin = null; this.t0 = 0; this.tok = null;
    this.tex = new THREE.Texture(); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.generateMipmaps = false; this.tex.minFilter = THREE.LinearFilter; this.tex.magFilter = THREE.LinearFilter;
    /* الشاشة من بعيد: نسخ مصغّرة من الصورة عشان الكلام ما يرجف ولا ينقطع (كروت WebGL2 بس) */
    { const C = opts.renderer && opts.renderer.capabilities; if (C && C.isWebGL2) { this.tex.generateMipmaps = true; this.tex.minFilter = THREE.LinearMipmapNearestFilter; this.tex.anisotropy = Math.min(4, C.getMaxAnisotropy()); } }
    this.view = { z: 1, x: 0, y: 0 }; this.want = { w: 1280, h: 720, z: 1 }; this._sz = ''; this._zOk = 0; this._zBad = 0; this.title = ''; this.w = 16; this.h = 9; this.frames = 0; this._prevBmp = null; this.vid = null;
    this.cur = { x: 0.5, y: 0.5, on: false, vx: 0, vy: 0 }; this.down = null; this.lastMove = 0;
    this.box = document.createElement('div'); this.box.style.cssText = 'position:fixed;left:-10000px;top:0;width:1280px;height:720px;overflow:hidden;pointer-events:none;opacity:0';
    this.url = ''; this.peer = null; this.fail = null; /* آخر رفض من الخدمة: { msg, why } */
    /* طلعت من الصفحة فعلاً (مو مجرد تبديل تطبيق) → نطفي الجلسة المدفوعة */
    this._bye = (e) => { if (!e || !e.persisted) this.stop(true, true); }; addEventListener('pagehide', this._bye);
  }
  get on() { return this.state === 'live' || this.state === 'connecting'; }
  /* آخر فريم وصل (لقراءة لون الصورة) */
  get latest() { return this.vid || this._prevBmp || this.tex.image || null; }
  get minutes() { return this.t0 ? Math.floor((performance.now() - this.t0) / 60000) : 0; }
  set(s, why) { this.state = s; if (this.o.onState) this.o.onState(s, why); }
  toast(m, ms) { if (this.o.toast) this.o.toast(m, ms); }

  async api(body) {
    const f = this.o.fetch || fetch;
    const r = await f(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const d = await r.json().catch(() => ({})); if (!r.ok) { const e = new Error(d.error || 'خطأ ' + r.status); e.code = d.code; e.why = typeof d.why === 'string' ? d.why.slice(0, 400) : ''; throw e; } return d;
  }
  /* صاحب الحساب: يفتح جلسة جديدة (ويرجع رابط الانضمام عشان نرسله للشريك) */
  async start({ url } = {}) {
    if (this.on) return this.embed;
    if (freeLeft() <= 0) { this.toast('خلصت دقايقك المجانية لهالشهر. ترجع أول الشهر الجاي', 5000); return null; }
    this.set('connecting'); this.owner = true;
    try {
      this.tok = await (this.o.token || ownerToken)();
      if (!this.tok) throw Object.assign(new Error('سجّل دخولك بحسابك بالبوابة أول، بعدها افتح المتصفح السحابي'), { code: 'login' });
      let region = 'EU'; try { const g = await this.region(); if (g) region = g; } catch (e) {}
      let profile = ''; try { profile = localStorage.getItem(PROFILE_KEY) || ''; } catch (e) {}
      let sharp = false, lite = false; try { sharp = localStorage.getItem('nw_cb_q') === 'sharp'; lite = localStorage.getItem('nw_cb_lite') === '1'; } catch (e) {}
      const d = await this.api({ idToken: this.tok, action: 'start', region, url: (url && searchOrUrl(url)) || HOME, profile, sharp, lite });
      /* الخدمة ما قبلت الإضافات (وضوح، لغة)؟ نتذكر عشان المرة الجاية تفتح أسرع */
      if (d && d.lite) try { localStorage.setItem('nw_cb_lite', '1'); } catch (e) {}
      /* طفّيته وهو يجهّز؟ نقفل الجلسة اللي انفتحت للتو عشان ما تنحسب */
      if (this.state !== 'connecting') { if (d && d.id) this.api({ idToken: this.tok, action: 'stop', id: d.id }).catch(() => {}); return null; }
      if (!embedOk(d.embed)) throw new Error('رد غريب من السيرفر');
      this.id = d.id; this.admin = d.admin || null; try { if (d.profile) localStorage.setItem(PROFILE_KEY, d.profile); } catch (e) {} this.fail = null;
      await this.join(d.embed, this.admin, true); return d.embed;
    } catch (e) { this.fail = e.why ? { msg: e.message, why: e.why } : null; this.set('off', e.code || 'error'); this.toast(e.code === 'no-key' ? 'المتصفح ناقصه المفتاح المجاني بإعدادات السيرفر' : e.code === 'quota' ? 'خلصت الدقايق المجانية عند الخدمة. ترجع أول الشهر الجاي' : (e.message || 'ما قدرنا نفتح المتصفح السحابي') + (e.why ? '. رد الخدمة: ' + e.why.slice(0, 90) : ''), e.why ? 9000 : 4800); this.owner = false; return null; }
  }
  /* المفتاح شغّال؟ وكم صرفنا هالشهر (بدون ما نفتح جلسة) */
  async check() {
    try { const tok = this.tok || (await (this.o.token || ownerToken)()) || ''; const d = await this.api({ idToken: tok, action: 'check' }); seenUse(d.sec); return { ok: true, left: freeLeft(), fail: this.fail }; }
    catch (e) { return { ok: false, code: e.code || 'error', left: freeLeft() }; }
  }
  /* العدسة: نكبّر جزء من الصفحة عندي أنا بس (الشريك ما يتأثر). x,y = زاوية الجزء الظاهر من الصفحة 0..1 */
  setView(z, x = 0, y = 0) { const v = this.view, m = 1 - 1 / (v.z = clamp(z, 1, 4)); v.x = clamp(x, 0, m); v.y = clamp(y, 0, m); this.applyView(); }
  applyView() { const { z, x, y } = this.view, t = this.tex; if (this.vid) { t.repeat.set(1 / z, 1 / z); t.offset.set(x, 1 - y - 1 / z); } else { t.repeat.set(1 / z, -1 / z); t.offset.set(x, y + 1 / z); } }
  /* نقطة على الشاشة → مكانها بالصفحة، والعكس */
  toPage(p) { const v = this.view; return p && v.z > 1 ? { x: v.x + p.x / v.z, y: v.y + p.y / v.z } : p; }
  toScreen(p) { const v = this.view; return { x: (p.x - v.x) * v.z, y: (p.y - v.y) * v.z }; }
  async region() { const m = await this.sdkMod(); return m.getRegionInfo ? (await m.getRegionInfo()).region : null; }
  async sdkMod() { if (this.o.sdk) return this.o.sdk; return import('./vendor/hb-web.js'); }
  /* أي واحد معه الرابط (صاحب الحساب أو شريكه): يتصل ويبدأ يستقبل الصورة والصوت */
  async join(embed, admin, mine) {
    if (!embedOk(embed)) return false;
    if (this.hb && this.embed === embed) return true;
    this.destroyClient(); this.embed = embed; if (!mine) this.owner = false; this.set('connecting');
    document.body.appendChild(this.box);
    try {
      const m = await this.sdkMod(), H = m.default || m.Hyperbeam;
      const opts = { delegateKeyboard: false, timeout: 25000, frameCb: (f) => this.frame(f), audioTrackCb: (t) => this.audio(t),
        onCloseWarning: (e) => this.toast(e && e.type === 'absolute' ? 'المتصفح السحابي بيطفى بعد دقيقة (وصل أقصى وقت للجلسة)' : 'المتصفح السحابي بيطفى بعد دقيقة لأن ما أحد يستخدمه — المسه عشان يكمّل', 5000),
        onDisconnect: (e) => { const t = e && e.type; this.destroyClient(); this.set('off', t); this.toast(t === 'inactive' ? 'طفّينا المتصفح السحابي لأن ما أحد استخدمه' : t === 'absolute' ? 'خلص وقت جلسة المتصفح السحابي' : t === 'kicked' || t === 'request' ? 'انطفى المتصفح السحابي' : 'انقطع المتصفح السحابي', 3800); },
        onConnectionStateChange: (e) => { if (e && e.state === 'reconnecting') this.toast('المتصفح السحابي يعيد الاتصال…', 2000); },
        /* مؤشر شريكك: نرسمه بلونه على الشاشة (أرقام بس، ونفحصها) */
        onCursor: (e) => { if (e && Number.isFinite(e.x) && Number.isFinite(e.y)) this.peer = { x: clamp(e.x, 0, 1), y: clamp(e.y, 0, 1), t: performance.now() }; } };
      if (admin) opts.adminToken = admin;
      this.hb = await H(this.box, embed, opts);
      if (admin) this.admin = admin; this._sz = ''; this._zOk = this._zBad = 0;
      if (this.o.layout) { const q = this.o.layout(); if (q) this.want = q; } await this.layout();
      this.t0 = performance.now(); this.set('live'); if (this.owner) { this.meter(); this.check(); }
      /* العنوان الحالي (للشريط): من أحداث التبويبات، ونفحصه قبل ما نعرضه */
      try { const up = (id, info, tab) => { const t = (info && info.title) || (tab && tab.title); if (typeof t === 'string' && t && !(tab && tab.active === false)) this.titled(t); const u = (tab && tab.url) || (info && info.url); if (typeof u === 'string' && /^https?:/i.test(u)) { if (u.slice(0, 2048) !== this.url && this.view.z > 1) this.setView(1); if (u.slice(0, 2048) !== this.url) { this.url = u.slice(0, 2048); this.zoomTab(); } if (this.o.onUrl) this.o.onUrl(this.url); } }; this.hb.tabs.onUpdated.addListener(up); this.hb.tabs.onActivated.addListener(async () => { const u = await this.currentUrl(); if (u) up(0, { url: u }); this.zoomTab(); }); } catch (e) {}
      /* تبويبات جديدة (روابط تفتح بتبويب ثاني): نعدّها عشان يطلع زر «اقفل التبويب» — المتصفح بدون شريط تبويبات */
      try { const cnt = () => this.countTabs(); this.hb.tabs.onCreated.addListener(cnt); this.hb.tabs.onRemoved.addListener(cnt); } catch (e) {}
      this.currentUrl().then((u) => { if (u && /^https?:/i.test(u)) { this.url = u; if (this.o.onUrl) this.o.onUrl(u); } });
      /* تذكرة الدخول تنتهي كل ساعة: نجددها عشان «أطفيها» يوصل السيرفر حتى بعد ساعات */
      clearInterval(this._tokIv); if (this.owner) this._tokIv = setInterval(async () => { try { this.tok = (await (this.o.token || ownerToken)()) || this.tok; } catch (e) {} }, 40 * 60e3);
      return true;
    } catch (e) { this.destroyClient(); this.set('off', 'error'); this.toast('ما قدرنا نتصل بالمتصفح السحابي — جرّب مرة ثانية', 3600); return false; }
  }
  /* عدّاد الباقة المجانية: كل نص دقيقة، على عدد المتصلين */
  meter() {
    const n = () => clamp(Math.round((this.o.people && this.o.people()) || 1), 1, 8); addUse(0.5 * n()); let told = freeLeft() < 600; clearInterval(this._useIv);
    this._useIv = setInterval(() => { addUse(0.5 * n()); const l = freeLeft(); if (l <= 0) { this.toast('خلصت دقايقك المجانية لهالشهر، فطفّينا المتصفح. ترجع أول الشهر الجاي', 6000); this.stop(true); } else if (l < 600 && !told) { told = true; this.toast('باقي أقل من ١٠ ساعات من الباقة المجانية هالشهر', 4500); } }, 30000);
  }
  /* مقاس الصفحة وتكبير كلامها (صاحب الجلسة بس). w×h = دقة الصورة، z = تكبير الصفحة نفسها:
     الكلام يكبر وهو مرسوم من جديد بالدقة الكاملة، فيطلع حاد. لو الخدمة ما دعمت التكبير نصغّر المقاس بداله */
  async layout(w, h, z) {
    if (w) this.want = { w, h, z: z || 1 }; if (!this.hb || !this.admin) return false;
    let q = this.want, W = q.w, H = q.h, Z = q.z; const A = this.hb.maxArea > 65536 ? this.hb.maxArea : 1280 * 720;
    if (this._zBad) { W /= Z; H /= Z; Z = 1; }
    const k = Math.min(1, Math.sqrt(A / (W * H)), 1920 / W, 1920 / H); W = Math.max(256, Math.floor((W * k) / 2) * 2); H = Math.max(256, Math.floor((H * k) / 2) * 2); this._z = clamp(Z * k, 0.5, 4);
    if (this._sz !== W + 'x' + H) { this._sz = W + 'x' + H; try { await this.hb.resize(W, H); } catch (e) { this._sz = ''; } }
    await this.zoomTab(); return true;
  }
  /* التكبير محفوظ عند المتصفح لكل موقع لحاله، فنعيده مع كل موقع جديد */
  async zoomTab() {
    const T = this.hb && this.hb.tabs; if (!this.admin || !T || this._zBad) return;
    try { await T.setZoom(this._z || 1); this._zOk++; } catch (e) { if (!this._zOk && ++this._zBad && this.want.z !== 1) { this._sz = ''; await this.layout(); } }
  }
  /* عنوان الصفحة: لو بقت على صفحة الفحص ٤ ثواني نقول لك (كثير منها يعدّي لحاله قبلها) */
  titled(t) {
    this.title = t.slice(0, 200); const k = wallOf(t), h = hostOf(this.url); clearTimeout(this._wT); if (!k) return;
    this._wT = setTimeout(() => { if (this.state !== 'live' || !wallOf(this.title)) return; const n = performance.now(), g = hostOf(this.url) || h; if (this._wH === g && n - this._wN < 90000) return; this._wH = g; this._wN = n; if (this.o.onWall) this.o.onWall(g, k); }, k === 'deny' ? 1200 : 4000);
  }
  /* فريم جديد: فيديو → خامة فيديو مرة وحدة، أو صورة (ImageBitmap) → نرفعها ونقفل اللي قبلها عشان الذاكرة */
  frame(f) {
    this.frames++; if (this.o.onFrame) this.o.onFrame(f);
    if (typeof HTMLVideoElement !== 'undefined' && f instanceof HTMLVideoElement) {
      if (this.vid !== f) { this.vid = f; if (this.tex && !(this.tex instanceof THREE.VideoTexture)) this.tex.dispose(); this.tex = new THREE.VideoTexture(f); this.tex.colorSpace = THREE.SRGBColorSpace; this.w = f.videoWidth || 16; this.h = f.videoHeight || 9; this.applyView(); if (this.o.onTexture) this.o.onTexture(this.tex); }
      return;
    }
    /* ImageBitmap يتجاهل flipY بكروت الشاشة، فنقلب الصورة بإحداثيات الخامة (مثل مثال الخدمة الرسمي) */
    const old = this._prevBmp, R = this.o.renderer, sized = f && f.width && (f.width !== this.w || f.height !== this.h);
    if (sized) { this.w = f.width; this.h = f.height; if (this.o.onSize) this.o.onSize(this.w, this.h); }
    /* نفس المقاس ومرفوعة من قبل → ننسخ فوقها (texSubImage2D) بدل ما نحجز خامة جديدة كل فريم */
    if (R && this._up && !sized && this.tex.image) { try { if (!this._src) this._src = new THREE.Texture(); this._src.image = f; R.copyTextureToTexture(_P0, this._src, this.tex); } catch (e) { this._up = false; } }
    /* مقاس جديد: نحرر الخامة القديمة من كرت الشاشة (المساحة المحجوزة ثابتة المقاس) وتنحجز من جديد */
    if (sized && this.frames > 1) { this.tex.dispose(); this._up = false; }
    if (!(R && this._up && !sized)) { this.tex.image = f; this.tex.flipY = false; this.applyView(); this.tex.needsUpdate = true; this._up = !!R && this.frames > 1; }
    /* نقفل الفريم اللي قبله بعد ما يكون انرفع (يحرر الذاكرة فوراً بدل ما ننتظر المنظّف) */
    this._prevBmp = f; if (old && old !== f && old !== this.tex.image && old.close) requestAnimationFrame(() => { try { old.close(); } catch (e) {} });
    if (this.frames === 1 && this.o.onTexture) this.o.onTexture(this.tex);
  }
  audio(track) {
    if (!this.au) { this.au = new Audio(); this.au.autoplay = true; this.au.playsInline = true; }
    this.au.srcObject = new MediaStream([track]); this.au.play().catch(() => this.toast('اضغط على الشاشة عشان يطلع صوت المتصفح', 2600));
  }
  set volume(v) { v = clamp(v, 0, 1); if (this.hb) try { this.hb.volume = v; } catch (e) {} if (this.au) this.au.volume = v; }

  /* ---------- التحكم ---------- */
  send(e) { if (this.hb && this.state === 'live') try { this.hb.sendEvent(e); } catch (x) {} }
  /* لمس/فأرة على نقطة من الصفحة (0..1). السحب باللمس يصير تمرير مثل الجوال */
  pointer(type, p, button = 0, touch = false) {
    if (!p) return; const now = performance.now();
    if (type === 'down') { this.wakeAudio(); this.down = { x: p.x, y: p.y, t: now, touch, scrolled: false, lx: p.x, ly: p.y }; if (!touch) this.send({ type: 'mousedown', x: p.x, y: p.y, button }); else this.send({ type: 'mousemove', x: p.x, y: p.y }); return; }
    if (type === 'move') {
      const d = this.down;
      if (d && d.touch) { const k = this.o.gain ? this.o.gain() : 1.6, dy = (d.ly - p.y) * this.h * k, dx = (d.lx - p.x) * this.w * k; if (d.scrolled || Math.hypot(p.x - d.x, p.y - d.y) > 0.012) { d.scrolled = true; if (Math.abs(dy) + Math.abs(dx) > 1) this.send({ type: 'wheel', deltaX: dx, deltaY: dy }); } d.lx = p.x; d.ly = p.y; return; }
      if (now - this.lastMove < 16) return; this.lastMove = now; this.send({ type: 'mousemove', x: p.x, y: p.y }); return;
    }
    if (type === 'up') {
      const d = this.down; this.down = null;
      if (d && d.touch) { if (!d.scrolled) { this.send({ type: 'mousedown', x: d.x, y: d.y, button: 0 }); this.send({ type: 'mouseup', x: d.x, y: d.y, button: 0 }); } return; }
      this.send({ type: 'mouseup', x: p.x, y: p.y, button });
    }
  }
  wheel(dy, dx = 0) { this.send({ type: 'wheel', deltaX: dx, deltaY: dy }); }
  key(type, key, ctrl = false, meta = false) { if (typeof key !== 'string' || !key || key.length > 24) return; this.send({ type: type === 'up' ? 'keyup' : 'keydown', key, ctrlKey: !!ctrl, metaKey: !!meta }); }
  tap(key) { this.key('down', key); this.key('up', key); }
  typeText(s) { for (const ch of String(s || '').slice(0, 500)) this.tap(ch); }
  /* مؤشر الريموت/يد التحكم: يتحرك بسرعة ثابتة بالثانية (dt) ويتسارع لو ضغطت طويل */
  cursorMove(ax, ay, dt) {
    const c = this.cur; c.on = true; const sp = 0.32 + Math.min(0.9, (c.hold = (ax || ay) ? (c.hold || 0) + dt : 0) * 0.6);
    c.x = clamp(c.x + ax * sp * dt, 0, 1); c.y = clamp(c.y + ay * sp * dt * (this.w / this.h), 0, 1);
    if (ax || ay) this.pointer('move', { x: c.x, y: c.y });
  }
  cursorClick() { const c = this.cur; c.on = true; this.send({ type: 'mousedown', x: c.x, y: c.y, button: 0 }); this.send({ type: 'mouseup', x: c.x, y: c.y, button: 0 }); }
  /* ---------- التنقّل ---------- */
  async open(s) { const u = searchOrUrl(s); if (!u || !this.hb) return false; try { await this.hb.tabs.update({ url: u }); return true; } catch (e) { return false; } }
  back() { if (this.hb) this.hb.tabs.goBack().catch(() => {}); }
  forward() { if (this.hb) this.hb.tabs.goForward().catch(() => {}); }
  reload() { if (this.hb) this.hb.tabs.reload().catch(() => {}); }
  async currentUrl() { try { const t = await this.hb.tabs.query({ active: true }); return (t && t[0] && t[0].url) || ''; } catch (e) { return ''; } }

  home() { return this.open(HOME); }
  async countTabs() { let n = 1; try { const t = await this.hb.tabs.query({}); n = Array.isArray(t) ? t.length : 1; } catch (e) {} this.tabs = n; if (this.o.onTabs) this.o.onTabs(n); return n; }
  async closeTab() { if (!this.hb) return; try { const t = await this.hb.tabs.query({ active: true }); const all = await this.hb.tabs.query({}); if (t && t[0] && all && all.length > 1) await this.hb.tabs.remove(t[0].id); } catch (e) {} this.countTabs(); }
  /* صوت المتصفح ينحجب أحياناً لين تلمس الصفحة (حماية المتصفحات من الصوت التلقائي) */
  wakeAudio() { if (this.au && this.au.paused && this.au.srcObject) this.au.play().catch(() => {}); }
  destroyClient() {
    clearInterval(this._tokIv); clearInterval(this._useIv); clearTimeout(this._wT); this.title = ''; this._wH = ''; this.peer = null; this.url = ''; this.view.z = 1; this.view.x = this.view.y = 0;
    if (this.hb) try { this.hb.destroy(); } catch (e) {}
    this.hb = null; if (this.box.parentNode) this.box.remove(); if (this.au) { try { this.au.pause(); this.au.srcObject = null; } catch (e) {} }
    if (this._prevBmp && this._prevBmp.close) try { this._prevBmp.close(); } catch (e) {} this._prevBmp = null; this.vid = null; this.frames = 0; this.t0 = 0;
  }
  /* نطفيه: الشريك يقطع عنده بس، وصاحب الحساب يطفي الجلسة بالسيرفر عشان يوقف العدّاد */
  stop(tellServer = true, leaving = false) {
    const id = this.id, owner = this.owner, tok = this.tok; this.destroyClient(); this.id = null; this.embed = null; this.admin = null; this.owner = false; if (this.state !== 'off') this.set('off', 'request');
    if (!tellServer || !owner || !id || !tok) return;
    const body = JSON.stringify({ idToken: tok, action: 'stop', id });
    if (leaving && navigator.sendBeacon) { try { navigator.sendBeacon(API, new Blob([body], { type: 'application/json' })); return; } catch (e) {} }
    (async () => { try { await this.api({ idToken: (await (this.o.token || ownerToken)()) || tok, action: 'stop', id }); } catch (e) {} })();
  }
  dispose() { this.stop(true); removeEventListener('pagehide', this._bye); this.tex.dispose(); }
}
