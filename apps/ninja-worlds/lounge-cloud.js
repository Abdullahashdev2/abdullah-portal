// 🌐 المتصفح السحابي على الشاشة المنحنية: متصفح كامل يشتغل على سيرفر، وصورته تنرسم على الشاشة نفسها.
// تتحكم فيه بثلاث طرق: لمس/فأرة على الشاشة مباشرة، كيبورد (حتى كيبورد الجوال)، أو مؤشر بالريموت ويد التحكم.
// صاحب الحساب يفتحه (السيرفر يتأكد)، وشريكه ينضم لنفس المتصفح عبر الاتصال المباشر بينكم — تشوفون وتتحكمون بنفس الصفحة.
// الرسمات: صفر زيادة على الشاشة (نفس السطح)، + مؤشر صغير (١) لما تستخدم الريموت، + مؤشر الشريك (١) لما يحرك.
import * as THREE from 'three';
import { CloudScreen, embedOk, uvToPage, hostOf, searchOrUrl, HOME, FREE_MIN } from './cloud-screen.js';
import { TV_W, TV_H, TV_Y, CURVE_R } from './lounge-screen.js';
import { icon } from './icons.js';
import { wic } from './lounge-web.js';
import { CloudPage, PAGE_CSS } from './lounge-cloud-page.js';

const TH = TV_W / CURVE_R;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const CI = {
  kbd: '<rect x="8" y="18" width="48" height="30" rx="5"/><path d="M16 27h2M24 27h2M32 27h2M40 27h2M48 27h0M18 39h28"/>',
  link: '<path d="M27 37l10-10"/><path d="M30 20l4-4a9 9 0 0 1 13 13l-4 4"/><path d="M34 44l-4 4a9 9 0 0 1-13-13l4-4"/>',
};
const cic = (n) => (CI[n] ? '<svg class="ic" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + CI[n] + '</svg>' : wic(n));
const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);

export const CLOUD_CSS = `
.lgCb{position:absolute;z-index:3;bottom:calc(max(14px,env(safe-area-inset-bottom)) + 82px);left:50%;transform:translateX(-50%);display:flex;flex-direction:column;gap:4px;padding:6px;border-radius:20px;width:min(720px,calc(100vw - 16px));box-sizing:border-box}
.lgCb[hidden]{display:none}
.lgCbA{display:flex;align-items:center;gap:6px}
.lgCbA input{flex:1;min-width:0;height:44px;border-radius:14px;border:1px solid rgba(255,255,255,.14);background:rgba(2,6,16,.55);color:#f8fafc;font-size:16px;font-weight:700;padding:0 14px;direction:ltr;text-align:left;outline:none}
.lgCbA input:focus{border-color:#7dd3fc;box-shadow:0 0 0 3px rgba(125,211,252,.25)}
.lgCbT{flex:none;font-size:13px;font-weight:800;color:#94a3b8;padding:0 6px;white-space:nowrap}
.lgCbT.warm{color:#fcd34d}
.lgCbU{display:none!important}
.lgCbK{position:fixed;left:0;bottom:0;width:1px;height:1px;opacity:0;font-size:16px;border:0;padding:0;pointer-events:none}
.lgCbSt{border-radius:16px;padding:12px 14px;background:rgba(2,6,16,.45);border:1px solid rgba(255,255,255,.12);font-size:15px;line-height:1.75;overflow-wrap:anywhere}
.lgCbSt[hidden]{display:none}.lgCbSt.ok{border-color:rgba(74,222,128,.55)}.lgCbSt.no{border-color:rgba(252,211,77,.55)}
.lgCbWhy{font:600 14px/1.6 ui-monospace,monospace;color:#fde68a;margin:6px 0;user-select:text}.lgCbSt ol{margin:6px 0 0;padding-inline-start:22px}.lgCbSt li{margin:4px 0}.lgCbSt a{color:#7dd3fc;font-weight:800;display:inline-block;padding:4px 0}
.lgCbSt button{font:800 14px/1 ui-monospace,monospace;direction:ltr;color:#f8fafc;background:rgba(125,211,252,.16);border:1px solid rgba(125,211,252,.4);border-radius:10px;padding:10px 12px;min-height:44px;max-width:100%;overflow-wrap:anywhere;cursor:pointer}
.lgCb.wait .lgWRow button:not(.dng){opacity:.35;pointer-events:none}
.lgCb button[hidden]{display:none!important}.lgCb .lgWRow{flex-wrap:wrap}.lgCb .lgWRow button{flex:0 1 auto}.lgCbS{flex:1}
#lgCbTx{gap:1px;align-items:baseline;line-height:48px}#lgCbTx b{font-size:25px}#lgCbTx small{font-size:15px}
@media (max-width:640px){.lgCb .lgWRow button{flex:1 1 40px;min-width:40px;padding:0 4px}.lgCb .lgWRow button.wide{flex:2 1 96px}.lgCb .lgWRow button.wide span{display:inline}.lgCbS{flex-basis:100%;height:0}}
@media (max-width:360px){.lgCb .lgWRow button.wide{font-size:13px}}
@media (max-height:460px){.lgPg .lgCb{bottom:0}.lgCb{bottom:calc(max(10px,env(safe-area-inset-bottom)) + 72px)}.lgCb:not(.showA) .lgCbA{display:none}.lgCbU{display:flex!important}}
@media (min-width:1600px) and (min-height:900px){.lgCbA input{height:56px;font-size:19px}.lgCbT{font-size:16px}}
.lgCbQ{display:flex;gap:6px;margin:2px 0 6px}.lgCbQ button{flex:1;min-height:48px;border-radius:14px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);color:#e2e8f0;font-weight:800;font-size:14px;cursor:pointer;padding:6px}.lgCbQ button.on{background:rgba(125,211,252,.18);border-color:rgba(125,211,252,.6);color:#e0f2fe}
` + PAGE_CSS;

/* مؤشر مرسوم: سهم أبيض بحد غامق (نفسه للشريك بلونه) */
function cursorTex(col) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  g.beginPath(); g.moveTo(14, 6); g.lineTo(14, 50); g.lineTo(25, 40); g.lineTo(33, 58); g.lineTo(41, 54); g.lineTo(33, 37); g.lineTo(48, 36); g.closePath();
  g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = 'rgba(4,8,20,.9)'; g.stroke(); g.fillStyle = col; g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export class CloudLink {
  constructor(L) {
    this.L = L; this.focus = false; this.held = {}; this.cap = null; this.lastP = null; this.padT = 0; this.sT = 0; this.mT = 0; this._kv = ''; this._netT = 0;
    /* تلفزيون (ما فيه فأرة ولا لمس): الأسهم تحرك مؤشر، وOK يضغط — مثل متصفحات التلفزيون */
    this.tvMode = !matchMedia('(pointer:fine)').matches && !('ontouchstart' in window) && !(navigator.maxTouchPoints > 0);
    this.cs = new CloudScreen({ renderer: L.R, people: () => (L.on && L.other && !L.other.bot ? 2 : 1), toast: (m, ms) => L.toast(m, ms), onState: (s, why) => this.onState(s, why), onTexture: () => this.attach(), onSize: () => { this.attach(); if (this.pg && this.pg.on) this.pg.place(); }, onFrame: (f) => { if (this.pg && this.pg.on) this.pg.draw(f); }, layout: () => this.roomLayout(), onWall: (h, k) => this.wall(h, k), gain: () => (this.pg && this.pg.on ? this.pg.gain() : 1.6), onUrl: (u) => this.urlUI(u), onTabs: (n) => this.tabsUI(n) });
    try { this.txt = [1, 1.25, 1.5].includes(+localStorage.getItem('nw_cb_tx')) ? +localStorage.getItem('nw_cb_tx') : 1; } catch (e) { this.txt = 1; }
    const bar = this.bar = document.createElement('div'); bar.className = 'lgCb lgGl'; bar.id = 'lgCb'; bar.hidden = true;
    bar.innerHTML = `<div class="lgCbA"><input id="lgCbAd" dir="ltr" placeholder="ابحث أو اكتب عنوان" autocomplete="off" autocapitalize="off" spellcheck="false" inputmode="url" enterkeyhint="go" aria-label="العنوان"><span class="lgCbT" id="lgCbT"></span></div>
      <div class="lgWRow"><button id="lgCbBk" aria-label="رجوع" title="رجوع">${wic('bk')}</button><button id="lgCbFw" aria-label="تقدّم" title="تقدّم">${wic('fw')}</button><button id="lgCbRe" aria-label="تحديث" title="تحديث">${wic('re')}</button><button id="lgCbHm" aria-label="الصفحة الأولى" title="الصفحة الأولى">${icon('home')}</button>
      <button class="lgCbU" id="lgCbU" aria-label="العنوان" title="العنوان">${cic('link')}</button>
      <button id="lgCbTb" hidden aria-label="اقفل التبويب" title="اقفل التبويب">${wic('tab')}<span id="lgCbTbN"></span></button>
      <span class="lgCbS"></span>
      <button id="lgCbTx" aria-label="حجم الكلام" title="حجم الكلام"><b>ع</b><small>ع</small></button><button id="lgCbKb" aria-label="كيبورد" title="كيبورد">${cic('kbd')}<span>كيبورد</span></button><button class="noPg" id="lgCbFo"></button><button class="wide noPg" id="lgCbPg" aria-label="الصفحة كاملة" title="الصفحة كاملة">${wic('full')}<span>الصفحة كاملة</span></button><button class="wide on onlyPg" id="lgCbSc" aria-label="اعرضها على شاشة الغرفة" title="اعرضها على شاشة الغرفة">${icon('tv')}<span>على الشاشة</span></button><button class="dng" id="lgCbX" aria-label="أطفيه" title="أطفيه">${icon('close')}</button></div>`;
    L.root.appendChild(bar);
    const $ = (s) => bar.querySelector(s); this.$ = $;
    $('#lgCbBk').onclick = () => this.cs.back(); $('#lgCbFw').onclick = () => this.cs.forward(); $('#lgCbRe').onclick = () => this.cs.reload(); $('#lgCbHm').onclick = () => this.cs.home();
    $('#lgCbU').onclick = () => { bar.classList.toggle('showA'); if (bar.classList.contains('showA')) $('#lgCbAd').focus(); };
    $('#lgCbKb').onclick = () => this.keyboard();
    $('#lgCbTb').onclick = () => this.cs.closeTab();
    $('#lgCbFo').onclick = () => this.setFocus(!this.focus);
    $('#lgCbPg').onclick = () => this.pg.open(); $('#lgCbSc').onclick = () => { this.pg.close(true); try { localStorage.setItem('nw_cb_pg', '1'); } catch (e) { /* */ } if (innerHeight > innerWidth) L.toast('لف الجوال بالعرض والشاشة تكبر', 3200); };
    $('#lgCbTx').onclick = () => { this.txt = this.txt >= 1.5 ? 1 : this.txt + 0.25; try { localStorage.setItem('nw_cb_tx', String(this.txt)); } catch (e) { /* */ } if (this.pg.on) this.pg.relayout(); else this.relayout(); L.toast(this.cs.admin ? 'حجم الكلام: ' + (this.txt === 1 ? 'عادي' : this.txt === 1.25 ? 'كبير' : 'أكبر') : 'حجم الكلام يغيّره اللي فتح المتصفح', 1500); };
    $('#lgCbX').onclick = () => L.stopAll(true);
    const ad = $('#lgCbAd');
    ad.addEventListener('focus', () => { ad.value = this.cs.url && this.cs.url !== HOME ? this.cs.url : ''; ad.select(); });
    ad.addEventListener('blur', () => { this.urlUI(this.cs.url); bar.classList.remove('showA'); });
    /* كيبورد الجوال: حقل مخفي، ونرسل الفرق بين اللي انكتب واللي قبله (يشتغل حتى مع الكتابة التنبؤية) */
    const k = this.inp = document.createElement('input'); k.className = 'lgCbK'; k.id = 'lgCbK'; k.setAttribute('autocomplete', 'off'); k.setAttribute('autocapitalize', 'off'); k.setAttribute('aria-label', 'اكتب بالصفحة'); k.spellcheck = false; L.root.appendChild(k);
    k.addEventListener('input', () => {
      const v = k.value, l = this._kv; let i = 0; while (i < v.length && i < l.length && v[i] === l[i]) i++;
      for (let n = 0; n < l.length - i; n++) this.cs.tap('Backspace');
      this.cs.typeText(v.slice(i)); this._kv = v;
      if (v.length > 80 && !this._comp) { k.value = ''; this._kv = ''; }
    });
    k.addEventListener('compositionstart', () => { this._comp = true; }); k.addEventListener('compositionend', () => { this._comp = false; });
    k.addEventListener('blur', () => { k.value = ''; this._kv = ''; this.focusUI(); });
    this.pg = new CloudPage(this); this._rs = () => { clearTimeout(this._rT); this._rT = setTimeout(() => { if (this.live && !this.pg.on) this.relayout(); }, 500); }; addEventListener('resize', this._rs);
    this.cur = this.mkCursor('#ffffff'); this.peerCur = this.mkCursor('#fbbf24');
    /* التلفزيون يتشاف من بعيد: المؤشر أكبر */
    if (this.tvMode) { this.cur.scale.setScalar(1.6); this.peerCur.scale.setScalar(1.4); }
    this.focusUI();
  }
  /* فحص المفتاح والباقة بدون ما نفتح جلسة. لو المفتاح ناقص: الخطوات كلها هنا */
  async status(box, btn) {
    if (!box || this._ck) return; this._ck = true; btn.disabled = true; box.hidden = false; box.className = 'lgCbSt'; box.textContent = 'أفحص…';
    const r = await this.cs.check().catch(() => ({ code: 'error' })); this._ck = false; btn.disabled = false; if (!box.isConnected) return; box.textContent = '';
    const p = (t) => { const e = document.createElement('div'); e.textContent = t; box.appendChild(e); return e; }, h = (n) => AR(Math.floor(n / 60)); box.classList.add(r.ok ? 'ok' : 'no');
    if (r.ok && r.fail) { box.classList.replace('ok', 'no'); p('✅ المفتاح شغّال، بس آخر محاولة فتح ما نجحت:'); p(r.fail.msg); const w = p(r.fail.why); w.dir = 'ltr'; w.className = 'lgCbWhy'; p('صوّر هالمربع، فيه السبب مثل ما كتبته الخدمة.'); box.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return; }
    if (r.ok) { p('✅ المفتاح شغّال، والمتصفح جاهز.'); p('باقي لك مجاناً هالشهر تقريباً ' + h(r.left) + ' ساعة لحالك، أو ' + h(r.left / 2) + ' مع شريكك.'); return; }
    if (r.code === 'not-owner') { p('المفتاح موجود ✅ بس لازم تسجّل دخولك بحسابك بالبوابة، وبعدها ارجع هنا.'); return; }
    if (r.code !== 'no-key' && r.code !== 'bad-key') { p('ما قدرت أفحص الحين. تأكد من النت وجرّب مرة ثانية.'); return; }
    p(r.code === 'bad-key' ? 'المفتاح موجود بس الخدمة رفضته. انسخه من جديد وبدّله:' : 'باقي المفتاح المجاني. الخطوات:');
    const ol = document.createElement('ol'), li = (t, u, l) => { const e = document.createElement('li'); e.append(t + ' '); if (u) { const a = document.createElement('a'); a.href = u; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = l; e.append(a); } ol.appendChild(e); return e; };
    li('سجّل حساب مجاني وانسخ الـ API key:', 'https://hyperbeam.com/', 'افتح موقع الخدمة ↗'); li('افتح إعدادات السيرفر واختر abdullah-portal ثم Settings ثم Variables and Secrets:', 'https://dash.cloudflare.com/', 'افتح لوحة السيرفر ↗');
    const n = li('أضف متغير نوعه Secret، وهذا اسمه (اضغط تنسخه):'), b = document.createElement('button'); b.type = 'button'; b.textContent = 'HYPERBEAM_API_KEY'; b.onclick = async () => { let ok = false; try { await navigator.clipboard.writeText('HYPERBEAM_API_KEY'); ok = true; } catch (e) { /* */ } this.L.toast(ok ? 'انتسخ الاسم' : 'ما انتسخ. اكتبه مثل ما هو', 1800); }; n.append(b);
    li('الصق المفتاح بخانة القيمة واحفظ، وارجع اضغط «افحص» هنا.'); box.appendChild(ol); p('المفتاح سرّي: حطه بلوحة السيرفر بس، ولا ترسله لأحد.'); box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  /* ---------- مقاس الصفحة وحجم كلامها ----------
     الشاشة بالغرفة ممكن تكون صغيرة عليك (جوال طولي): نكبّر كلام الصفحة بقدرها، والدقة ما تنزل */
  roomLayout() {
    if (this.L.vr && this.L.vr.on && this.L.vr.wb) return this.L.vr.wb.lay();
    const W = innerWidth, H = innerHeight, sw = Math.min(W * 0.95, H * 1.65), big = sw * (devicePixelRatio || 1) >= 1500 && !('ontouchstart' in window), t = this.txt || 1;
    const lw = clamp(this.tvMode ? 960 : sw * 2.1, 760, 1366) / t; return big ? { w: 1600, h: 900, z: 1600 / lw } : { w: 1280, h: 720, z: 1280 / lw };
  }
  relayout() { const q = this.roomLayout(); return this.cs.layout(q.w, q.h, q.z); }
  /* الموقع يفحصك أو رفضك: نقولها بوضوح (وما نتجاوز فحصه) */
  wall(h, k) {
    const L = this.L, n = h || 'هالموقع', m = k === 'deny' ? n + ' رافض يفتح هنا: هو يمنع المتصفحات السحابية، والخلل مو من عندك. جرّب موقع ثاني، أو شغّل فيلم من جوالك' : n + ' يتأكد إنك إنسان. انتظر ثواني، ولو طلع مربع اضغطه. إذا ظل معلّق فهو يمنع المتصفحات السحابية، وجرّب غيره';
    L.toast(m, 9000);
  }
  /* الصفحة كاملة ↔ الغرفة: أزرار الشريط */
  pageUI() { this.focusUI(); this.bar.classList.remove('showA'); }
  /* المفتاح اشتغل من قبل على هالجهاز؟ وقتها أي عنوان ينفتح هنا على طول */
  get ready() { try { return localStorage.getItem('nw_cb_ok') === '1'; } catch (e) { return false; } }
  get sharp() { try { return localStorage.getItem('nw_cb_q') === 'sharp'; } catch (e) { return false; } }
  qualUI(box) {
    if (!box) return; box.textContent = ''; const s = this.sharp;
    for (const [v, t] of [['', '🎬 أسلس (للأفلام)'], ['sharp', '📖 أحدّ (للقراءة)']]) { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.classList.toggle('on', (v === 'sharp') === s); b.onclick = () => { try { if (v) localStorage.setItem('nw_cb_q', v); else localStorage.removeItem('nw_cb_q'); } catch (e) { /* */ } this.qualUI(box); this.L.toast(v ? 'الكلام يصير أحدّ، وياخذ نت أكثر بثلاث مرات. يبدأ من المرة الجاية' : 'الحركة أسلس، والنت أقل. يبدأ من المرة الجاية', 3400); }; box.appendChild(b); }
  }
  get live() { return this.cs.state === 'live'; }
  get on() { return this.cs.on; }
  mkCursor(col) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.11), new THREE.MeshBasicMaterial({ map: cursorTex(col), transparent: true, depthWrite: false, toneMapped: false, fog: false })); m.renderOrder = 6; m.visible = false; m.userData.nobatch = true; return m; }
  tv() { return this.L.findK('tv'); }
  fitOf(tv) { return tv.ex.scr.material.userData.u.uFit.value; }

  /* ---------- تشغيل/إطفاء ---------- */
  async start(url) {
    const L = this.L; if (this.on) { if (url) this.cs.open(url); return; }
    L.closePanel(); L.stopAll(true); L.ensureTV();
    this.bar.hidden = false; this.bar.classList.add('wait'); L.root.classList.add('bar'); this.$('#lgCbT').textContent = 'يجهّز…';
    L.toast('نجهّز المتصفح السحابي… ثواني', 4000);
    const e = await this.cs.start({ url });
    if (!e) return;
    try { localStorage.setItem('nw_cb_ok', '1'); } catch (x) { /* */ }
    L.send({ t: 'cb', e });
    this.setFocus(true);
    /* بالجوال نبدأ بالصفحة كاملة (تكتب وتختار براحتك)، وبعدها «على الشاشة» */
    const phone = !this.tvMode && !(L.vr && L.vr.on) && matchMedia('(pointer:coarse)').matches; if (phone) { this.pg.open(true); if (this.pg.on) { L.toast(L.padS ? 'يدك: A يضغط · X كيبورد · B يرجع · Y على الشاشة' : 'اختر اللي تبيه من هنا، وبعدها اضغط «على الشاشة»', 4600); return; } }
    /* بالتلفزيون: الشاشة تكبر على طول (وضع السينما) عشان الصفحة تنقرا من الكنبة */
    if (this.tvMode && !L.cinT) L.setCinema(true);
    if (!(L.vr && L.vr.on)) L.toast(this.tvMode ? 'الأسهم تحرك المؤشر وOK يضغط — «رجوع» يرجعك للغرفة' : 'المس الشاشة أو حرّك الماوس عليها وتصفّح — اسحب لتحت وفوق عشان تمرّر', 4600);
  }
  /* من الشريك: رابط انضمام (نفحصه) أو إطفاء */
  net(d) {
    const L = this.L, now = performance.now(); if (now - this._netT < 600) return; this._netT = now;
    if (!d.e) { if (this.on && !this.cs.owner) { this.cs.stop(false); } return; }
    if (typeof d.e !== 'string' || !embedOk(d.e) || this.cs.embed === d.e) return;
    L.stopAll(false); L.ensureTV();
    this.bar.hidden = false; this.bar.classList.add('wait'); L.root.classList.add('bar');
    this.cs.join(d.e, null, false).then((ok) => { if (ok && this.tvMode && !L.cinT) L.setCinema(true, true); if (ok) L.toast((L.other ? L.other.name : 'شريكك') + ' فتح المتصفح السحابي — المس الشاشة وتصفّحوا مع بعض', 4200); });
  }
  /* لشريك يدخل متأخر: نرسل له الرابط مع رسالة الترحيب */
  hello() { return this.cs.owner && this.cs.embed && this.live ? this.cs.embed : 0; }
  stop() { if (!this.on && this.cs.state === 'off') return; const owner = this.cs.owner; this.cs.stop(true); if (owner) this.L.send({ t: 'cb', e: 0 }); }
  onState(s, why) {
    const L = this.L;
    if (s === 'live') { this.bar.hidden = false; this.bar.classList.remove('wait'); L.root.classList.add('bar'); this.attach(); this.urlUI(this.cs.url); }
    if (s === 'off') {
      this.pg.close(); this.bar.hidden = true; this.bar.classList.remove('wait', 'showA'); this.setFocus(false); this.tabsUI(1); this.cur.visible = this.peerCur.visible = false;
      const tv = this.tv(); if (tv && tv.ex.scr.material.map === this.cs.tex) L.clearScreen();
      if (!L.media && !(L.web && L.web.on)) L.root.classList.remove('bar');
      /* انطفى من السيرفر (مهلة) وأنا صاحبه → نقول لشريكي */
      if (why && why !== 'request' && this._wasOwner) L.send({ t: 'cb', e: 0 });
    }
    this._wasOwner = this.cs.owner;
  }
  /* الصورة على السطح المنحني (بدل طبقة الصفحة)، وتنوّر الغرفة من لونها */
  attach() {
    const tv = this.tv(); if (!tv || !this.cs.frames) return;
    const L = this.L; if (L.ovOn) { L.ov.innerHTML = ''; L.ov.style.display = 'none'; L.ovOn = false; }
    L.scrFx.content(tv.ex.scr, this.cs.tex, this.cs.w, this.cs.h);
    if (this.cur.parent !== tv.ex.scr) { tv.ex.scr.add(this.cur); tv.ex.scr.add(this.peerCur); }
  }
  tabsUI(n) { const b = this.$('#lgCbTb'); b.hidden = !(n > 1); this.$('#lgCbTbN').textContent = 'اقفل التبويب (' + AR(n) + ')'; }
  urlUI(u) { const ad = this.$('#lgCbAd'); if (document.activeElement !== ad) ad.value = u && u !== HOME ? hostOf(u) : ''; }

  /* ---------- وضع «تحكّم بالصفحة» ---------- */
  setFocus(on) {
    on = !!on && this.live; if (this.focus === on) { this.focusUI(); return; }
    this.focus = on; this.held = {}; this.L.keys = {};
    if (!on && document.activeElement === this.inp) this.inp.blur();
    if (on && (this.tvMode || this.L.padS)) this.cs.cur.on = true;
    this.focusUI();
  }
  focusUI() {
    const b = this.$('#lgCbFo'), on = this.focus; if (!b) return;
    b.innerHTML = on ? icon('sofa') + '<span>رجوع للغرفة</span>' : wic('page') + '<span>تحكّم بالصفحة</span>'; b.classList.toggle('on', on); b.setAttribute('aria-label', on ? 'رجوع للغرفة' : 'تحكّم بالصفحة');
    this.$('#lgCbKb').classList.toggle('on', document.activeElement === this.inp);
  }
  keyboard() { if (!this.live) return; this.setFocus(true); this.inp.value = ''; this._kv = ''; this.inp.focus({ preventScroll: true }); this.focusUI(); }

  /* ---------- اللمس والفأرة (من مستمعات الغرفة، قبل تحريك الكاميرا) ---------- */
  hit(x, y) {
    if (!this.live) return null; const tv = this.tv(); if (!tv) return null; const L = this.L, r = L.cv.getBoundingClientRect();
    L.ray.setFromCamera({ x: ((x - r.left) / r.width) * 2 - 1, y: -((y - r.top) / r.height) * 2 + 1 }, L.cam);
    const h = L.ray.intersectObject(tv.ex.scr, false)[0]; return h && h.uv ? this.cs.toPage(uvToPage(h.uv, this.fitOf(tv))) : null;
  }
  pointer(type, e) {
    if (!this.live) return false; const touch = e.pointerType !== 'mouse';
    if (type === 'down') {
      if (this.cap != null) return true;
      const p = this.hit(e.clientX, e.clientY);
      if (!p) { if (this.focus && !this.tvMode && !this.L.padS) this.setFocus(false); return false; }
      this.cap = e.pointerId; this.lastP = p; this.setFocus(true); this.cs.cur.on = false; this.cs.pointer('down', p, e.button || 0, touch); return true;
    }
    if (type === 'move') {
      if (this.cap === e.pointerId) { const p = this.hit(e.clientX, e.clientY) || this.lastP; this.lastP = p; this.cs.pointer('move', p, 0, touch); return true; }
      if (!touch && !e.buttons && this.cap == null) { const p = this.hit(e.clientX, e.clientY); if (p) { this.cs.cur.on = false; this.cs.pointer('move', p); } }
      return false;
    }
    if (this.cap !== e.pointerId) return false;
    this.cap = null; const p = this.hit(e.clientX, e.clientY) || this.lastP; this.cs.pointer('up', p, e.button || 0, touch); return true;
  }
  wheel(e) { if (!this.live) return false; const p = this.hit(e.clientX, e.clientY); if (!p) return false; const k = e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? 800 : 1; this.cs.pointer('move', p); this.cs.wheel(e.deltaY * k, e.deltaX * k); return true; }

  /* ---------- الكيبورد (قبل مفاتيح الغرفة) ---------- */
  key(e) {
    if (!this.live) return false;
    const dn = e.type === 'keydown', ad = this.$('#lgCbAd');
    if (e.target === ad) {
      if (dn && e.key === 'Enter') { const u = searchOrUrl(ad.value); if (u) { this.cs.open(u); ad.blur(); this.setFocus(true); } else ad.style.borderColor = '#f87171'; }
      else if (dn && e.key === 'Escape') ad.blur(); else ad.style.borderColor = '';
      return true;
    }
    if (e.target === this.inp) {
      if (e.isComposing || e.key === 'Unidentified' || e.key === 'Process') return true;
      if (e.key === 'Escape') { if (dn) { this.inp.blur(); } return true; }
      if (e.key === 'Enter' || e.key === 'Tab' || /^Arrow/.test(e.key) || (e.key === 'Backspace' && !this.inp.value)) { e.preventDefault(); if (dn) { this.cs.tap(e.key); if (e.key === 'Enter') { this.inp.value = ''; this._kv = ''; } } }
      return true;
    }
    if (!this.focus) return false;
    if (e.key === 'Escape' || e.key === 'GoBack' || e.key === 'BrowserBack' || (this.tvMode && e.key === 'Backspace')) { e.preventDefault(); if (dn) { if (this.pg.on) this.pg.close(); else this.setFocus(false); } return true; }
    if (this.tvMode && /^Arrow/.test(e.key)) { e.preventDefault(); this.held[e.key] = dn; this.cs.cur.on = true; return true; }
    if (this.tvMode && e.key === 'Enter') { e.preventDefault(); if (dn && !e.repeat) this.cs.cursorClick(); return true; }
    if (e.isComposing) return true;
    e.preventDefault(); this.cs.key(dn ? 'down' : 'up', e.key, e.ctrlKey, e.metaKey); return true;
  }

  /* ---------- يد التحكم ---------- */
  pad(p, dt) {
    if (!this.live || !p) return false; const h = p.hit;
    if (!this.focus) return false; /* برا الصفحة: أزرار الشريط بالأسهم الدائرية مثل باقي الشاشة (lounge-pad.js) */
    if (h[1]) { if (this.pg.on) this.pg.close(); else this.setFocus(false); return true; }
    /* Y: الصفحة كاملة ↔ على الشاشة */
    if (h[3]) { if (this.pg.on) this.pg.close(true); else this.pg.open(); return true; }
    const c = this.cs.cur; c.on = true;
    let ax = p.mx, ay = p.my; if (h[14]) c.x = clamp(c.x - 0.02, 0, 1); if (h[15]) c.x = clamp(c.x + 0.02, 0, 1); if (h[12]) c.y = clamp(c.y - 0.03, 0, 1); if (h[13]) c.y = clamp(c.y + 0.03, 0, 1);
    this.cs.cursorMove(ax, ay, dt); this.edge(ay, dt);
    if (Math.abs(p.ly) > 0.05) this.cs.wheel(p.ly * 1400 * dt);
    if (h[0]) this.cs.cursorClick(); if (h[2]) this.keyboard(); if (h[4]) this.cs.back(); if (h[5]) this.cs.forward();
    return true;
  }
  /* المؤشر على حافة الصفحة وتدفع أكثر → تمرير (مثل متصفحات التلفزيون) */
  edge(ay, dt) { const c = this.cs.cur; if ((c.y <= 0.002 && ay < -0.2) || (c.y >= 0.998 && ay > 0.2)) this.cs.wheel(ay * 1100 * dt); }

  /* ---------- كل فريم ---------- */
  update(dt) {
    this.pg.update(dt);
    if (!this.live) { if (this.cur.visible || this.peerCur.visible) this.cur.visible = this.peerCur.visible = false; return; }
    const tv = this.tv(); if (!tv) return;
    if (this.cs.frames && tv.ex.scr.material.map !== this.cs.tex) this.attach();
    if (this.tvMode && this.focus) { const H = this.held, ax = (H.ArrowRight ? 1 : 0) - (H.ArrowLeft ? 1 : 0), ay = (H.ArrowDown ? 1 : 0) - (H.ArrowUp ? 1 : 0); if (ax || ay) { this.cs.cursorMove(ax, ay, dt); this.edge(ay, dt); } else this.cs.cur.hold = 0; }
    /* لون الصورة ينعكس على الغرفة (٤ مرات بالثانية، صورة صغيرة ٢٤×١٤) */
    if ((this.sT -= dt) <= 0) {
      this.sT = 0.25; const fx = this.L.scrFx, img = this.cs.latest;
      /* فريم انقفل بنفس اللحظة؟ نتجاهله بس (ما نوقف قراءة اللون للأبد) */
      if (img) try {
        fx.g2.drawImage(img, 0, 0, 24, 14); const px = fx.g2.getImageData(0, 0, 24, 14).data; let r = 0, g = 0, b = 0;
        for (let i = 0; i < px.length; i += 4) { r += px[i]; g += px[i + 1]; b += px[i + 2]; } const n = px.length / 4; r /= n * 255; g /= n * 255; b /= n * 255;
        const mx = Math.max(r, g, b, 0.02); fx.want.setRGB(r / mx, g / mx, b / mx); /* صفحات المواقع بيضاء أغلبها: نحدّ نورها عشان ما يبيضّ السقف بوضع السينما */ fx.wantLum = clamp((0.2126 * r + 0.7152 * g + 0.0722 * b) * 1.6, 0.06, this.L.cinT ? 0.3 : 0.75);
      } catch (e) {}
    }
    /* مؤشري (ريموت/يد تحكم) ومؤشر شريكي، على الانحناء نفسه */
    const fit = this.fitOf(tv), place = (m, px, py) => { const { x, y } = this.cs.toScreen({ x: px, y: py }); if (x < 0 || x > 1 || y < 0 || y > 1) { m.visible = false; return; } const u = (x - 0.5) * fit.x + 0.5, v = (0.5 - y) * fit.y + 0.5, a = (u - 0.5) * TH; m.position.set(CURVE_R * Math.sin(a) - Math.sin(a) * 0.02, TV_Y + (v - 0.5) * TV_H, CURVE_R - CURVE_R * Math.cos(a) + Math.cos(a) * 0.02); m.rotation.set(0, -a, 0); m.translateX(0.031); m.translateY(-0.045); };
    const c = this.cs.cur; this.cur.visible = !!(this.focus && c.on); if (this.cur.visible) place(this.cur, c.x, c.y);
    const pc = this.cs.peer; this.peerCur.visible = !!(pc && performance.now() - pc.t < 4000); if (this.peerCur.visible) { place(this.peerCur, pc.x, pc.y); if (this.L.other && this._pcol !== this.L.other.col) { this._pcol = this.L.other.col; this.peerCur.material.map.dispose(); this.peerCur.material.map = cursorTex(this._pcol || '#fbbf24'); } }
    /* عدّاد الجلسة لصاحبها (الخدمة بالدقيقة) */
    if ((this.mT -= dt) <= 0) { this.mT = 1; const t = this.$('#lgCbT'); if (this.cs.owner) { const m = this.cs.minutes; t.textContent = '⏱ ' + AR(m) + ' د'; t.classList.toggle('warm', m >= 60); } else t.textContent = ''; }
  }
  dispose() { removeEventListener('resize', this._rs); clearTimeout(this._rT); this.cs.dispose(); this.pg.dispose(); this.bar.remove(); this.inp.remove(); for (const m of [this.cur, this.peerCur]) { m.removeFromParent(); m.geometry.dispose(); m.material.map.dispose(); m.material.dispose(); } }
}
