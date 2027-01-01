/* 🪐 «مدار بالنظارة»: تنتقل بين الأنظمة وأنت لابس النظارة، بدون ما تطلّع الجوال.
   الفكرة: صفحة وحدة تمسك الشاشة الكاملة وقفل العرض (المتصفح ما يعطيهم إلا من لمسة)، وكل نظام ينفتح داخل إطار يملأ الشاشة
   ويبدأ وضع النظارة لحاله (?vrgo=1). بين نظام ونظام شاشة هادية لكل عين. ما فيه أي شي ينرسل لبرّا. */
export const APPS = [
  { id: 'rahhal', ic: '🪂', nm: 'رحّال', sub: 'طر فوق سماء مدار', url: '/apps/saeq-albatal/sky.html' },
  { id: 'worlds', ic: '🌀', nm: 'عالم العوالم', sub: 'مغامرة بكل عالم', url: '/apps/ninja-worlds/' },
  { id: 'rawqan', ic: '🌙', nm: 'روقان', sub: 'تروق وتنام', url: '/rawqan/' },
  { id: 'villa', ic: '🏡', nm: 'الفيلا', sub: 'بيتك على البحر', url: '/rawqan/villa.html' },
];
/* أماكن روقان الثانية: تنفتح من قائمة الأماكن (مو باب بالساحة) */
export const PLACES = [
  { id: 'shore', ic: '🏖️', nm: 'شاطئ العريش', url: '/rawqan/villa.html?at=shore' },
  { id: 'drive', ic: '🚗', nm: 'مشوار البحر', url: '/rawqan/villa.html?at=drive' },
  { id: 'ship', ic: '⛵', nm: 'السفينة', url: '/rawqan/villa.html?at=ship' },
];
const HUB = { id: 'hub', ic: '🪐', nm: 'مدار', url: '/vr/' }, DKEY = 'midar_vr_doors';
/* أبواب زيادة محفوظة بجوالك (بعض الأنظمة تضيف بابها): روابط من نفس الموقع بس، والأسماء نص قصير */
export function extraDoors() {
  let a = null; try { a = JSON.parse(localStorage.getItem(DKEY) || 'null'); } catch (e) { a = null; } if (!Array.isArray(a)) return [];
  const out = []; for (const d of a.slice(0, 3)) { if (!d || typeof d.nm !== 'string' || typeof d.url !== 'string' || !/^\/(?!\/)[\w\-./?=&]{1,120}$/.test(d.url)) continue; let u = null; try { u = new URL(d.url, location.origin); } catch (e) { continue; } if (u.origin !== location.origin) continue; out.push({ id: 'x' + out.length, ic: String(d.ic || '🚪').slice(0, 4), nm: d.nm.slice(0, 22), url: u.pathname + u.search, art: typeof d.art === 'string' && /^\/(?!\/)[\w\-./]{1,120}\.(webp|png|jpg)$/.test(d.art) ? d.art : '' }); }
  return out;
}
export const allDoors = () => [...APPS, ...extraDoors()];
const find = (id) => (id === 'hub' ? HUB : [...allDoors(), ...PLACES].find((a) => a.id === id) || HUB);
/* أنا داخل الإطار؟ نرجّع الصفحة اللي ماسكتنا */
export const inShell = () => { try { const p = window.parent; return p !== window && p.__vrShell && p.__vrShell.on ? p.__vrShell : null; } catch (e) { return null; } };
/* الصفحة انفتحت عشان تدخل النظارة على طول؟ */
export const autoGo = () => /[?&]vrgo=1(&|$)/.test(location.search) && !!inShell();

const CSS = `#vrShell{position:fixed;inset:0;z-index:2147483600;background:#000;overflow:hidden}
#vrShell iframe{position:absolute;inset:0;width:100%;height:100%;border:0;background:#000}
#vrShell .ld{position:absolute;inset:0;background:#000;transition:opacity .35s;display:block}
#vrShell .ld.off{opacity:0;pointer-events:none}
#vrShell .e{position:absolute;top:50%;width:190px;margin-left:-95px;margin-top:-64px;text-align:center;color:#dfe6ff;font:600 15px/1.5 system-ui,"Segoe UI",Tahoma,sans-serif;direction:rtl}
#vrShell .e i{display:block;width:54px;height:54px;margin:0 auto 14px;border-radius:50%;border:2px solid rgba(160,180,255,.22);border-top-color:#b9c6ff;animation:vrsh 1.5s linear infinite}
#vrShell .e b{display:block;font-size:19px;font-weight:700}
#vrShell .e span{opacity:.7;font-size:13px}
@keyframes vrsh{to{transform:rotate(1turn)}}
#vrShell .x{position:absolute;left:50%;top:calc(10px + env(safe-area-inset-top));transform:translateX(-50%);min-height:46px;padding:0 18px;border-radius:999px;border:1px solid rgba(255,255,255,.3);background:rgba(15,23,42,.92);color:#fff;font:700 15px system-ui,Tahoma,sans-serif;display:none}
#vrShell.nofs .x{display:block}`;
class Shell {
  constructor() { this.on = false; this.cur = ''; this.hist = []; this.mem = {}; this.held = this.wear = false; } /* mem: ذاكرة صغيرة للأنظمة ما دامت النظارة مفتوحة، وتنمسح مع الإغلاق */
  /* لازم من لمسة أو زر أول مرة (الشاشة الكاملة). لو كنا أصلاً بالشاشة الكاملة ما نحتاج شي */
  async open(id = 'hub', mem = null) {
    if (this.on) { this.go(id); return true; } this.on = true; this.mem = { ...(mem || {}) }; this.held = this.wear = false; window.__vrShell = this; window.__cover = true;
    if (!document.getElementById('vrShellCss')) { const s = document.createElement('style'); s.id = 'vrShellCss'; s.textContent = CSS; document.head.appendChild(s); }
    const el = (this.el = document.createElement('div')); el.id = 'vrShell';
    el.innerHTML = '<iframe allow="fullscreen; autoplay; accelerometer; gyroscope; magnetometer; gamepad; screen-wake-lock; microphone; camera" title="النظارة"></iframe><div class="ld"><div class="e"><i></i><b></b><span></span></div><div class="e"><i></i><b></b><span></span></div></div><button type="button" class="x">✕ اطلع من النظارة</button>';
    document.body.appendChild(el); this.fr = el.querySelector('iframe'); this.ld = el.querySelector('.ld'); el.querySelector('.x').onclick = () => this.close();
    this.eyes(); this.onRs = () => this.eyes(); addEventListener('resize', this.onRs);
    this.onFs = () => { el.classList.toggle('nofs', !document.fullscreenElement); }; document.addEventListener('fullscreenchange', this.onFs);
    /* شاشة التحميل: B باليد يرجّعك لمدار لو نظام علّق */
    this.iv = setInterval(() => this.watch(), 250);
    this.go(id, true); await this.full(); return true;
  }
  async full() {
    const d = document.documentElement; try { if (!document.fullscreenElement && d.requestFullscreen) await d.requestFullscreen({ navigationUI: 'hide' }); } catch (e) { /* بعض الأجهزة ترفض */ }
    for (const w of [window, window.top]) { try { const o = w.screen && w.screen.orientation; if (o && o.lock) { await o.lock('landscape'); break; } } catch (e) { /* */ } if (window.top === window) break; }
    if (this.el) this.el.classList.toggle('nofs', !document.fullscreenElement);
  }
  refs() { if (!document.fullscreenElement) this.full(); }
  /* مكان الكتابة قدّام كل عين (نفس ضبط العدسة المحفوظ) */
  eyes() {
    let P = null; try { P = JSON.parse(localStorage.getItem('nw_pvr') || 'null'); } catch (e) { P = null; } const w = innerWidth, inch = P && P.inch > 4 && P.inch < 8 ? P.inch : 6.5, sep = P && P.sep > 50 && P.sep < 80 ? P.sep : 63, mm = Math.hypot(screen.width, screen.height) / (inch * 25.4), h = Math.min(w * 0.3, (sep * mm) / 2);
    this.ld.querySelectorAll('.e').forEach((e, i) => { e.style.left = Math.round(w / 2 + (i ? 1 : -1) * h) + 'px'; });
  }
  say(b, s) { this.ld.querySelectorAll('.e').forEach((e) => { e.querySelector('b').textContent = b; e.querySelector('span').textContent = s; }); }
  go(id, first) {
    const a = find(id); if (this.held) this.flat(false); this.held = this.wear = false; this.cur = a.id; this.t0 = performance.now(); this.rdy = false; this.say(a.ic + ' ' + a.nm, a.id === 'hub' ? 'لحظة وتوصل' : 'نفتح لك الباب…'); this.ld.classList.remove('off');
    const u = a.url + (a.url.includes('?') ? '&' : '?') + 'vrgo=1'; clearTimeout(this._g);
    this._g = setTimeout(() => { if (!this.on) return; try { this.fr.contentWindow.location.replace(new URL(u, location.origin).href); } catch (e) { this.fr.src = u; } }, first ? 0 : 380);
  }
  /* النظام يقول: أول صورة انرسمت */
  ready() { if (!this.on || this.rdy) return; this.rdy = true; this.wear = false; this.ld.classList.add('off'); try { this.fr.contentWindow.focus(); } catch (e) { /* */ } }
  /* النظام يحتاج كتابة أو إذن من الشاشة العادية: نقولها قدّام العينين، وأول لمسة تبيّن الصفحة بدون عيون (والجوال يلف براحته) */
  hold(b, s) { if (!this.on || this.held) return; this.held = true; this.say(b, s); this.ld.classList.remove('off'); this.ld.onclick = () => { if (this.held) { this.ld.classList.add('off'); this.flat(true); } }; }
  /* خلصنا من الشاشة العادية: البس، ونكمّل الفتح */
  resume() { if (!this.on || !this.held) return; this.held = false; this.wear = true; this.flat(false); this.rdy = false; this.t0 = performance.now(); this.say('🥽 البس النظارة', 'نفتح لك الباب…'); this.ld.classList.remove('off'); this.full(); }
  flat(on) { try { const o = screen.orientation; if (!o) return; if (on) o.unlock && o.unlock(); else if (o.lock) o.lock('landscape').catch(() => {}); } catch (e) { /* */ } if (!on && this.ld) this.ld.onclick = null; }
  /* النظام ما قدر ينفتح: نقول للاعب ونرجّعه لمدار (ولو مدار نفسه ما انفتح، نطلع) */
  bad() { if (!this.on) return; const h = this.cur === 'hub'; this.ld.classList.remove('off'); this.say('ما انفتح الباب', h ? 'تأكد من النت وجرّب مرة ثانية' : 'نرجّعك لمدار'); clearTimeout(this._g); this._g = setTimeout(() => { if (this.on) { if (h) this.close(); else this.go('hub'); } }, 2600); }
  watch() {
    if ((this.rdy && !this.held) || !this.on) return; const s = (performance.now() - this.t0) / 1000;
    const gp = navigator.getGamepads ? [...navigator.getGamepads()].find(Boolean) : null, b = !!(gp && gp.buttons[1] && gp.buttons[1].pressed); if (b && !this._b && s > 2 && this.cur !== 'hub') this.go('hub'); this._b = b; if (this.held) return;
    if (s > 14 && !this.slow) { this.slow = true; this.say('النت بطيء شوي…', 'نكمّل التحميل'); }
    if (s > 75) { if (this.cur === 'hub') this.close(); else { this.slow = false; this.go('hub'); } }
  }
  close() {
    if (!this.on) return; this.on = false; clearInterval(this.iv); clearTimeout(this._g); removeEventListener('resize', this.onRs); document.removeEventListener('fullscreenchange', this.onFs);
    try { this.fr.contentWindow.location.replace('about:blank'); } catch (e) { /* */ } this.el.remove(); this.el = null; this.slow = false; window.__cover = false;
    try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (e) { /* */ } try { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); } catch (e) { /* */ }
    this.mem = {}; this.held = this.wear = false; dispatchEvent(new Event('vrshellclose'));
  }
}
let S = null;
/* من أي صفحة: افتح «مدار بالنظارة» (أو نظام معيّن) فوق هذي الصفحة */
export function openShell(id, mem) { S = S || new Shell(); return S.open(id, mem); }
/* من داخل أي نظام: روح لمدار أو لنظام ثاني */
export function travel(id = 'hub', mem = null) { const p = inShell(); if (p) { p.go(id); return true; } openShell(id, mem); return true; }
export const vrPhone = () => window.isSecureContext !== false && 'DeviceOrientationEvent' in window && ((navigator.maxTouchPoints || 0) > 0 || /[?&]vrtest/.test(location.search)) && Math.min(screen.width, screen.height) < 620;
