/* 🎮 يد التحكم داخل المساحة. المحرّك نفسه (ترتيب الأزرار، التركيز، الاهتزاز) من ../shared/pad.js.
   حالتين بس، وما يتداخلون:
   - الغرفة: العصا تمشي، والأزرار حركات (اجلس، لوّح، ضمّة…). PadUI نايم.
   - الواجهة: أي لوحة مفتوحة، أو ضغطت الأسهم الدائرية تروح لأزرار الشاشة. PadUI يحرّك التركيز، والغرفة ما تسمع شي.
   داخل النظارة: lounge-vr.js (padIn). */
const ROOM = [['L', 'امشِ'], ['R', 'لف الكاميرا'], ['LT RT', 'بعّد وقرّب'], ['A', 'اجلس / قوم'], ['B', 'رجوع'], ['X', 'لوّح'], ['Y', 'أرسل قلب'], ['LB', 'امسك يده'], ['RB', 'ضمّة'], ['✚', 'أزرار الشاشة'], ['☰', 'وش نشغّل بالشاشة']];
const PLACE = [['L', 'حرّك القطعة'], ['R', 'لف الكاميرا'], ['LB RB', 'دوّرها'], ['A', 'حطها هنا'], ['B', 'إلغاء']];
const PAGE = [['L', 'حرّك السهم'], ['R', 'انزل واطلع'], ['A', 'اضغط'], ['X', 'اكتب'], ['LB RB', 'السابقة والتالية'], ['B', 'رجوع للغرفة']];
const WEAR = [['✚', 'اختار'], ['A', 'جرّبه'], ['LB RB', 'الأقسام'], ['R', 'لفّه'], ['Y', 'قرّب على الوجه'], ['☰', 'البسه'], ['B', 'رجوع']];
/* شريط التلميحات فوق أزرار الغرفة، ما يغطيها */
export const PAD_CSS = '.lgPad #padBar{bottom:calc(max(14px,env(safe-area-inset-bottom)) + 86px)}@media (min-width:1600px) and (min-height:900px){.lgPad #padBar{bottom:calc(max(14px,env(safe-area-inset-bottom)) + 104px)}}';
const wrapA = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };

export class PadRoom {
  constructor(L) {
    this.L = L; this.bar = false; this.un = null; this.askT = 0; this.askK = null; this.beatT = 0; this.hi = false; const me = this;
    this.ui = {
      get title() { return me.mode() === 'place' ? 'تحريك القطعة' : me.mode() === 'page' ? 'داخل الصفحة' : me.mode() === 'wear' ? 'غرفة اللبس' : 'أزرار يدك بالمساحة'; },
      keys: () => ({ place: PLACE, page: PAGE, wear: WEAR })[this.mode()] || this.roomKeys(),
      hint: null, off: () => !this.scope(), scope: () => this.scope(), skip: (e) => (!/^(BUTTON|A|INPUT|SELECT|TEXTAREA|SUMMARY|VIDEO)$/.test(e.tagName) && !!e.querySelector('button')) || (!this.wd && !!e.closest('#lgWd')), first: (r) => this.first(r),
      back: () => { const b = this.bar && !this.panel(); if (b) this.bar = false; else L.back(); return true; },
      hot: (k) => this.hot(k),
    };
    this.add();
  }
  add() { const P = window.Pad; if (P && !this.un) { this.un = P.layer(this.ui); document.documentElement.classList.add('lgPad'); } }
  drop() { if (this.un) { this.un(); this.un = null; document.documentElement.classList.remove('lgPad'); } this.bar = false; const P = window.Pad; if (P && P.helpOn) P.help(false); }
  get wd() { const w = this.L.wd; return !!(w && w.on); }
  get page() { const c = this.L.cloud; return !!(c && c.live && c.focus); }
  roomKeys() { const L = this.L, l = ROOM.slice(); if (L.media) l.push(['L3', 'شغّل / وقّف الفيلم']); l.push(['R3', 'وضع السينما']); return l; }
  mode() { return this.wd ? 'wear' : this.page ? 'page' : this.L.place ? 'place' : 'room'; }
  /* اللوحة المفتوحة فوق الكل (أو null) */
  panel() {
    const L = this.L, $ = L.$, sh = (s) => { const e = $(s); return e && !e.hidden ? e : null; };
    if (this.wd) return L.wd.dlgOn ? $('#lgWdDl') : $('#lgWd'); if (L.sheetOn) return $('#lgCard'); if (L.place || this.page) return null;
    return sh('#lgAsk') || sh('#lgTray') || sh('#lgEmoT') || (L.panelOn ? $('#lgPanel') : null) || (L.sel ? sh('#lgSel') : null);
  }
  scope() { const L = this.L; if (!L.alive || L.walking || (L.vr && L.vr.on) || L.web.inPage) return null; return this.panel() || (this.bar && !L.place && !this.page ? L.root : null); }
  first(r) {
    const L = this.L, q = (s) => { const e = r.querySelector(s); return e && !e.hidden && e.offsetParent ? e : null; };
    if (r === L.root) return (L.cloud.live && q('#lgCbFo')) || (L.web.on && q('#lgWeb button')) || (L.media && q('#lgPlay')) || q('.lgDock button');
    return q('#lgHost') || q('#lgGo') || q('#lgDone') || q('.lgBtn.pri') || null;
  }
  hot(k) {
    const L = this.L;
    /* طلب شريكك توّه طلع: ضغطة كانت لشي ثاني ما تنحسب موافقة */
    if (k === 'a' && L._ask && performance.now() - this.askT < 800) return true;
    if (this.wd && !L.wd.dlgOn) {
      const $ = L.$, tb = [...$('#lgWdTb').querySelectorAll('button')].filter((b) => b.offsetParent);
      if ((k === 'lb' || k === 'rb') && tb.length) { const i = Math.max(0, tb.findIndex((b) => b.classList.contains('on'))), b = tb[(i + (k === 'rb' ? 1 : -1) + tb.length) % tb.length]; b.click(); window.Pad.focus(b); return true; }
      if (k === 'y') { $('#lgWdZ').click(); return true; } if (k === 'start') { $('#lgWdOk').click(); return true; }
    }
    if (k === 'start' && this.bar && !this.panel()) { this.bar = false; return true; }
    return false;
  }
  /* كل فريم من L.input: يرجع true إذا الواجهة ماخذة اليد (الغرفة ما تتحرك) */
  tick(pad, dt) {
    const L = this.L, P = window.Pad;
    if (L._ask !== this.askK) { this.askK = L._ask; this.askT = performance.now(); }
    this.pulse(dt); if (!pad) return true; { const n = this.panel(); if (n !== this.pn) { this.pn = n; if (n && P && P.using) P.bar(null); } }
    const go = Math.hypot(pad.mx, pad.my), scoped = !!this.scope();
    if (this.bar && !this.panel() && go > 0.5) { const g = P && P.live(); if (!g || !(g.buttons[12].pressed || g.buttons[13].pressed || g.buttons[14].pressed || g.buttons[15].pressed)) { this.bar = false; if (P) P.bar(null); return false; } }
    if (!scoped) return false;
    if (this.wd) { L.wd.yaw += pad.lx * 2.6 * dt; if (pad.lx) L.wd.auto = false; }
    return true;
  }
  /* الغرفة: الأزرار اللي توّها انضغطت */
  room(pad, dt) {
    const L = this.L, h = pad.hit, P = window.Pad;
    if (!this.hi && P && P.using) { this.hi = true; P.bar([['A', 'اجلس / قوم'], ['X', 'لوّح'], ['RB', 'ضمّة'], ['✚', 'أزرار الشاشة'], ['⧉', 'كل الأزرار']], 7); }
    if (L.place) {
      const G = L.place, y = L.orbit.yaw, v = 3 * dt; if (pad.mx || pad.my) L.aimGhost({ x: G.p.x + (-Math.sin(y) * -pad.my + Math.cos(y) * pad.mx) * v, y: 0, z: G.p.z + (-Math.cos(y) * -pad.my - Math.sin(y) * pad.mx) * v }); pad.mx = pad.my = 0;
      if (h[4] || h[5]) { G.man = true; G.r = wrapA(G.r + (h[5] ? -1 : 1) * Math.PI / 4); G.g.rotation.y = G.r; }
      if (h[0]) { L.commitPlace(G.p); if (P) P.rumble(0.3, 0.3, 60); } else if (h[1]) L.back(); return;
    }
    if (h[12] || h[13] || h[14] || h[15]) { this.bar = true; if (P) P.bar([['✚', 'تنقّل'], ['A', 'اختيار'], ['B', 'رجوع للغرفة']], 5); return; }
    if (h[0]) L.toggleSit(); if (h[1]) L.back(); if (h[2]) L.doGest('wave'); if (h[3]) L.doGest('heart'); if (h[4]) L.doGest('hold'); if (h[5]) L.doGest('hug');
    if (h[9]) L.screenSheet(); if (h[10] && L.media) L.mediaCtl('toggle'); if (h[11]) L.setCinema(!L.cinT);
  }
  /* نبض خفيف باليد وأنتم بحضن بعض، ولمسة وحدة لما تتماسك الأيدي (يشتغل بالشاشة وبالنظارة) */
  pulse(dt) {
    const m = this.L.me, P = window.Pad; if (!P || !P.using || !m) return; const w = Math.max(m.hugW || 0, m.kissW || 0), h = m.holdW || 0;
    if (h > 0.6 && !this.hd) { this.hd = true; P.rumble(0, 0.35, 90); } else if (h < 0.2) this.hd = false;
    if (w < 0.6) { this.beatT = 0; return; } const a = this.beatT; this.beatT = (a + dt) % 1.15; if (this.beatT < a || !a) P.rumble(0.22, 0, 70); else if (a < 0.24 && this.beatT >= 0.24) P.rumble(0.12, 0, 60);
  }
}
