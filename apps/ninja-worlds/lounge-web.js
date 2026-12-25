// «متصفح الشاشة»: أي موقع يفتح على الشاشة الكبيرة كصفحة حقيقية (iframe) فوق الرسم، وتلمسها أو تحرك الماوس عليها مباشرة.
// نفس طبقة الفيديو المسقطة (lgOv + quadCSS)، بدون أي رسمة زيادة. الصفحة معزولة (sandbox) وما تقدر تحرك صفحتنا.
// المواقع اللي ترفض تنفتح داخل صفحة ثانية ما نقدر نعرفها أكيد، فنعرض تلميح «افتحه بتبويب / شاركه».
import { icon } from './icons.js';

const DEV = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const WI = {
  bk: '<path d="M14 32h34"/><path d="M36 18l14 14-14 14"/>',
  fw: '<path d="M50 32H16"/><path d="M28 18 14 32l14 14"/>',
  re: '<path d="M47 22a18 18 0 1 0 3.5 15"/><path d="M50 10v13H37"/>',
  full: '<path d="M12 25V12h13M39 12h13v13M52 39v13H39M25 52H12V39"/>',
  page: '<path d="M20 10l26 20-11.5 2.2 7 14.6-5.6 2.7-7-14.6L20 43z"/>',
  tab: '<path d="M37 12h15v15"/><path d="M52 12 31 33"/><path d="M45 38v12a2 2 0 0 1-2 2H14a2 2 0 0 1-2-2V21a2 2 0 0 1 2-2h12"/>',
};
export const wic = (n) => (WI[n] ? '<svg class="ic" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + WI[n] + '</svg>' : icon(n));

/* عناوين الشبكة الداخلية (الراوتر، أجهزة البيت): ما نفتحها لو جت من الطرف الثاني */
export function privateHost(h) {
  h = String(h || '').toLowerCase().replace(/^\[|\]$/g, '');
  if (h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.local') || h.endsWith('.internal') || h.endsWith('.lan') || h.endsWith('.home') || h === '0.0.0.0') return true;
  const m = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (m) { const a = +m[1], b = +m[2]; return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127); }
  if (h.includes(':')) return h === '::1' || h === '::' || /^f[cd]/.test(h) || /^fe[89ab]/.test(h) || h.startsWith('::ffff:');
  return !h.includes('.');
}

/* فحص أي عنوان قبل ما ينفتح: http/https بس، بدون اسم مستخدم/كلمة سر، بدون صفحتنا نفسها، وطوله محدود */
export function cleanWebUrl(s, peer) {
  if (typeof s !== 'string' || !s || s.length > 2048) return null;
  let u; try { u = new URL(s); } catch (e) { return null; }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
  if (u.username || u.password || !u.hostname) return null;
  if (u.origin === location.origin) return null;
  const loc = privateHost(u.hostname);
  if (peer && loc && !DEV) return null;
  if (location.protocol === 'https:' && u.protocol === 'http:' && !(DEV && loc)) u.protocol = 'https:';
  const out = u.href; return out.length <= 2048 ? out : null;
}

/* اللي يكتبه بالشريط: نضيف https:// إذا ناقص. كلمات عادية (مو عنوان) نرفضها ونطلب عنوان موقع */
export function fixAddress(raw) {
  let s = String(raw || '').trim();
  if (!s) return { err: 'empty' };
  if (s.length > 2048) return { err: 'bad' };
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) return { u: s };
  if (/^(javascript|data|blob|file|about|vbscript|mailto|tel|sms|intent|chrome|view-source|filesystem):/i.test(s)) return { err: 'bad' };
  if (/\s/.test(s)) return { err: 'word' };
  const host = s.split(/[/?#]/)[0].replace(/:\d+$/, '');
  const okHost = /^localhost$/i.test(host) || /^\d{1,3}(\.\d{1,3}){3}$/.test(host) || /^([a-z0-9\u00a1-\uffff-]+\.)+[a-z\u00a1-\uffff]{2,}$/i.test(host);
  if (!okHost) return { err: 'word' };
  return { u: (privateHost(host) ? 'http://' : 'https://') + s };
}

/* توجيه العنوان: فيديو معروف → مشغّل متزامن، ملف فيديو مباشر → على الشاشة، غيره → متصفح */
export function routeAddress(raw, parseMedia) {
  const a = fixAddress(raw); if (a.err) return a;
  let u; try { u = new URL(a.u); } catch (e) { return { err: 'bad' }; }
  const m = parseMedia(u.href); if (m && m.k === 'yt') return m;
  if (/\.(mp4|webm|m4v|mov|ogv)$/i.test(u.pathname) && /^https?:$/.test(u.protocol)) { const f = parseMedia(u.href); if (f && f.k === 'file') return f; }
  const w = cleanWebUrl(u.href); return w ? { k: 'web', u: w } : { err: 'bad' };
}

export function siteName(s) {
  try { const u = new URL(s); let n = u.hostname.replace(/^www\./, ''); if (u.port) n += ':' + u.port; const p = u.pathname === '/' ? '' : decodeURIComponent(u.pathname); return (n + p).slice(0, 60); } catch (e) { return ''; }
}
export function cleanSites(a, max) { const out = []; for (const x of Array.isArray(a) ? a : []) { const u = cleanWebUrl(typeof x === 'string' ? x : ''); if (u && !out.includes(u)) out.push(u); if (out.length >= max) break; } return out; }

export const WEB_CSS = `
.lgWeb{position:absolute;z-index:3;bottom:calc(max(14px,env(safe-area-inset-bottom)) + 82px);left:50%;transform:translateX(-50%);display:flex;flex-direction:column;gap:4px;padding:5px 6px;border-radius:20px;width:min(680px,calc(100vw - 16px));box-sizing:border-box}
.lgWeb[hidden],.lgWHint[hidden],.lgWX[hidden]{display:none}
.lgWRow{display:flex;align-items:center;gap:2px}
.lgWRow button{min-width:48px;height:48px;flex:none;display:flex;align-items:center;justify-content:center;gap:6px;border:0;border-radius:14px;background:transparent;color:#f1f5f9;cursor:pointer;padding:0 8px;font-weight:800;font-size:14px}
.lgWRow button:disabled{opacity:.28;cursor:default}
.lgWRow button.on{background:rgba(251,191,36,.18);color:#fde68a}
.lgWRow button.dng{color:#fca5a5}
.lgWDom{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13.5px;font-weight:700;color:#cbd5e1;text-align:center;direction:ltr;padding:0 4px}
.lgWHint{display:flex;align-items:center;gap:6px;flex-wrap:wrap;justify-content:center;font-size:13.5px;font-weight:800;color:#fde68a;padding:3px 4px 2px;text-align:center}
.lgWHint button{height:40px;display:flex;align-items:center;gap:6px;padding:0 12px;border-radius:12px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.07);color:#f1f5f9;font-weight:800;font-size:13.5px;cursor:pointer}
#lg .lgWHint .ic{width:20px;height:20px}
.lgOv.web,.lgOv.web iframe{background:#fff}
.lgOv.full{left:0;top:0;width:100%!important;height:100%!important;transform:none!important;display:block!important;z-index:8}
.lgWX{position:absolute;z-index:9;top:max(10px,env(safe-area-inset-top));left:max(10px,env(safe-area-inset-left));display:flex;align-items:center;gap:8px;height:54px;padding:0 18px;border-radius:18px;color:#fff;font-weight:900;font-size:16px;cursor:pointer}
#lg.wfull .lgToast{z-index:10}
.lgSites{display:flex;flex-direction:column;gap:4px;margin:2px 0 4px}
.lgSites .lgSite{display:flex;align-items:center;gap:4px}
.lgSites .lgSite>button:first-child{flex:1;min-width:0;height:44px;border-radius:12px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.04);color:#e2e8f0;font-weight:700;font-size:14px;text-align:left;direction:ltr;padding:0 12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;cursor:pointer}
.lgSites .lgSite>button+button{width:44px;height:44px;flex:none;border-radius:12px;border:0;background:transparent;color:#94a3b8;display:grid;place-items:center;cursor:pointer;padding:0}
.lgSites .lgEmpty{font-size:13px;color:#64748b;padding:2px 4px}
@media (max-width:520px){.lgWDom{display:none}.lgWRow{justify-content:space-between}.lgWRow button span{display:none}}
@media (max-height:460px){.lgWeb{bottom:calc(max(10px,env(safe-area-inset-bottom)) + 72px)}}
@media (min-width:1600px) and (min-height:900px){.lgWRow button{min-width:60px;height:60px;font-size:18px}.lgWDom{font-size:17px}.lgWHint{font-size:17px}.lgWHint button{height:50px;font-size:17px}.lgWX{height:66px;font-size:20px}#lg .lgWRow .ic{width:30px;height:30px}.lgSites .lgSite>button:first-child{height:56px;font-size:18px}}
`;

/* المتصفح نفسه: iframe واحد طول ما الموقع مفتوح (ملء الشاشة يكبّر نفس العنصر بدون ما يعيد التحميل) */
export class WebView {
  constructor(L) {
    this.L = L; this.el = null; this.url = ''; this.full = false;
    const bar = this.bar = document.createElement('div'); bar.className = 'lgWeb lgGl'; bar.id = 'lgWeb'; bar.hidden = true;
    bar.innerHTML = `<div class="lgWHint" id="lgWHint" hidden><span>ما ظهر شي؟ بعض المواقع ترفض تنفتح داخل الشاشة</span><button id="lgWTab">${wic('tab')}افتحه بتبويب</button><button id="lgWShr" hidden>${wic('screen')}شاركه على الشاشة</button><button id="lgWCb">${icon('globe')}افتحه بالمتصفح السحابي</button></div>
      <div class="lgWRow"><button id="lgWBk" aria-label="رجوع" title="رجوع">${wic('bk')}</button><button id="lgWFw" aria-label="تقدّم" title="تقدّم">${wic('fw')}</button><button id="lgWRe" aria-label="تحديث" title="تحديث">${wic('re')}</button><button id="lgWHm" aria-label="الصفحة الأولى" title="الصفحة الأولى">${wic('home')}</button>
      <div class="lgWDom" id="lgWDom"></div>
      <button id="lgWFoc"></button><button id="lgWFull" aria-label="ملء الشاشة" title="ملء الشاشة">${wic('full')}</button><button class="dng" id="lgWOff" aria-label="أطفيها" title="أطفيها">${icon('close')}</button></div>`;
    L.root.appendChild(bar);
    const x = this.x = document.createElement('button'); x.className = 'lgWX lgGl'; x.id = 'lgWX'; x.hidden = true; x.innerHTML = icon('close') + '<span>رجوع للغرفة</span>'; L.root.appendChild(x);
    const $ = (s) => bar.querySelector(s);
    $('#lgWBk').onclick = () => this.back(); $('#lgWFw').onclick = () => this.fwd(); $('#lgWRe').onclick = () => this.reload(); $('#lgWHm').onclick = () => this.home();
    $('#lgWFull').onclick = () => this.setFull(!this.full); x.onclick = () => this.setFull(false);
    $('#lgWFoc').onclick = () => { if (this.inPage) this.focusRoom(); else this.focusPage(); };
    $('#lgWOff').onclick = () => L.stopAll(true);
    $('#lgWCb').onclick = () => { const u = this.url; this.hint(false); if (L.cloud && u) L.cloud.start(u); };
    $('#lgWTab').onclick = () => { if (this.url) window.open(this.url, '_blank', 'noopener,noreferrer'); this.hint(false); };
    const canShare = !!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) && matchMedia('(pointer:fine)').matches;
    $('#lgWShr').hidden = !canShare; $('#lgWShr').onclick = () => { this.hint(false); L.toast('اختر التبويب اللي فيه الموقع، وفعّل صوت التبويب', 4200); L.startShare(); };
    /* علامة بسجل التصفح: لو رجع «رجوع» أكثر من صفحات الموقع، نوقف عندنا وما نطلع من الغرفة */
    this.onPop = (e) => {
      if (!this.el) return;
      if (!(e.state && e.state.lgw)) { try { history.pushState({ lgw: 1 }, '', location.href); } catch (er) {} this.depth = 0; this.fwdN = 0; this.nav = 0; if (this.full) this.setFull(false); else L.toast('هذي أول صفحة — للخروج من الموقع اضغط «أطفيها»', 2600); this.ui(); }
    };
    addEventListener('popstate', this.onPop);
  }
  get on() { return !!this.el; }
  get inPage() { return !!this.el && document.activeElement === this.el; }
  open(u) {
    this.close();
    if (!(history.state && history.state.lgw)) { try { history.pushState({ lgw: 1 }, '', location.href); } catch (e) {} }
    const f = this.el = document.createElement('iframe');
    f.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-popups allow-presentation allow-popups-to-escape-sandbox');
    f.setAttribute('allow', 'autoplay; fullscreen; picture-in-picture; encrypted-media');
    f.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    f.setAttribute('loading', 'eager'); f.title = 'الموقع على الشاشة';
    this.url = u; this.loads = 0; this.depth = 0; this.fwdN = 0; this.nav = 0; this.same = false;
    f.addEventListener('load', () => this.loaded(f));
    f.src = u;
    this.L.overlay(f); this.L.ov.classList.add('web'); this.L.fitScreen(16, 9);
    this.bar.hidden = false; this.L.root.classList.add('bar');
    this.bar.querySelector('#lgWDom').textContent = siteName(u);
    clearTimeout(this._h0); this._h0 = setTimeout(() => { if (this.el === f) this.hint(true); }, 2600);
    this.ui();
  }
  loaded(f) {
    if (f !== this.el) return;
    this.loads++;
    if (this.nav > 0) this.nav--; else if (this.same) this.same = false; else if (this.loads > 1) { this.depth++; this.fwdN = 0; }
    if (this.loads === 1) { clearTimeout(this._h0); this._h0 = setTimeout(() => { if (this.el === f) this.hint(true); }, 700); }
    this.ui();
  }
  hint(on) { const h = this.bar.querySelector('#lgWHint'); h.hidden = !on; clearTimeout(this._h1); if (on) this._h1 = setTimeout(() => { h.hidden = true; }, 6000); }
  navSoon() { this.nav++; clearTimeout(this._nt); this._nt = setTimeout(() => { this.nav = 0; }, 1600); }
  back() { if (!this.el || this.depth <= 0) return; this.depth--; this.fwdN++; this.navSoon(); history.back(); this.ui(); }
  fwd() { if (!this.el || this.fwdN <= 0) return; this.fwdN--; this.depth++; this.navSoon(); history.forward(); this.ui(); }
  /* صفحة ثانية (cross-origin) ما نقدر نقرأ عنوانها الحالي، فـ«تحديث» يعيد العنوان اللي فتحناه */
  reload() { if (!this.el) return; this.same = this.depth === 0; this.el.src = this.url; this.hint(false); }
  home() { if (!this.el) return; let h = this.url; try { h = new URL(this.url).origin + '/'; } catch (e) {} this.same = this.depth === 0 && h === this.url; this.el.src = h; }
  setFull(on) {
    if (!this.el) on = false; this.full = !!on;
    this.L.ov.classList.toggle('full', this.full); this.L.root.classList.toggle('wfull', this.full); this.x.hidden = !this.full;
    if (this.full) this.L.closePanel(); this.ui();
  }
  focusPage() { if (!this.el) return; try { this.el.focus(); this.el.contentWindow && this.el.contentWindow.focus(); } catch (e) {} this.L.keys = {}; this.ui(); }
  focusRoom() { try { if (this.el && document.activeElement === this.el) this.el.blur(); window.focus(); } catch (e) {} this.L.keys = {}; this.ui(); }
  ui() {
    const $ = (s) => this.bar.querySelector(s), inP = this.inPage;
    $('#lgWBk').disabled = !(this.depth > 0); $('#lgWFw').disabled = !(this.fwdN > 0); $('#lgWFull').classList.toggle('on', this.full);
    if (this._inP !== inP) { this._inP = inP; const b = $('#lgWFoc'); b.innerHTML = inP ? icon('sofa') + '<span>رجوع للغرفة</span>' : wic('page') + '<span>تحكّم بالصفحة</span>'; b.classList.toggle('on', inP); b.setAttribute('aria-label', inP ? 'رجوع للغرفة' : 'تحكّم بالصفحة'); }
  }
  close() {
    clearTimeout(this._h0); clearTimeout(this._h1); clearTimeout(this._nt);
    if (this.el) { if (document.activeElement === this.el) this.el.blur(); this.el.remove(); }
    this.el = null; this.url = ''; this.full = false; this._inP = undefined;
    const ov = this.L.ov; ov.classList.remove('web', 'full'); this.L.root.classList.remove('wfull'); this.x.hidden = true; this.bar.hidden = true; this.hint(false);
  }
  dispose() { this.close(); removeEventListener('popstate', this.onPop); }
}
