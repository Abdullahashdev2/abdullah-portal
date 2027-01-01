// 📱 «الصفحة كاملة»: المتصفح السحابي على شاشة الجوال كلها، مثل أي متصفح: تكتب وتبحث وتختار براحتك،
// وبعدها «على الشاشة» ترجعك للغرفة والفيلم يكمل على الشاشة الكبيرة.
// - لحالك: الصفحة تاخذ شكل جوالك (طولي أو عرضي) وكلامها حاد. مع شريكك: تبقى عريضة عشان شاشته ما تتغير، وتكبّر بإصبعين.
// - الغرفة ما تنرسم وأنت هنا، فالجوال يرتاح.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const PAGE_CSS = `
.lgCp{position:absolute;inset:0;z-index:2;background:#05070d;touch-action:none;overflow:hidden}
.lgCp[hidden]{display:none}
.lgCp canvas{position:absolute;left:0;top:0;display:block;touch-action:none;transition:transform .16s ease-out}
.lgCpC{position:absolute;left:0;top:0;width:30px;height:30px;pointer-events:none;z-index:1;filter:drop-shadow(0 1px 2px rgba(0,0,0,.7))}
.lgCpW{position:absolute;inset:0;display:grid;place-items:center;color:#94a3b8;font-weight:800;font-size:16px}
.lgPg .lgDock,.lgPg .lgTray,.lgPg .lgSel,.lgPg .lgTop,.lgPg .lgBar{display:none!important}
.lgPg .lgCb{bottom:0;width:100%;max-width:none;border-radius:18px 18px 0 0;padding-bottom:max(6px,env(safe-area-inset-bottom));background:rgba(10,13,22,.96)}
.lgPg .lgCb .noPg{display:none!important}
.lgCb .onlyPg{display:none}.lgPg .lgCb .onlyPg{display:flex}
`;

export class CloudPage {
  constructor(C) {
    this.C = C; this.L = C.L; this.on = false; this.v = { z: 1, x: 0, y: 0 }; this.P = new Map(); this.pin = null; this.fl = 0; this.box = { x: 0, y: 0, w: 1, h: 1 };
    const el = this.el = document.createElement('div'); el.className = 'lgCp'; el.hidden = true;
    el.innerHTML = '<div class="lgCpW">لحظة…</div><canvas></canvas><svg class="lgCpC" viewBox="0 0 64 64" aria-hidden="true"><path d="M12 5v45l11-10 8 18 9-4-8-17h15z" fill="#fff" stroke="#05070d" stroke-width="5" stroke-linejoin="round"/></svg>';
    this.cv = el.querySelector('canvas'); this.g = this.cv.getContext('2d', { alpha: false }); this.cur = el.querySelector('svg'); this.cur.style.display = 'none'; this.L.root.appendChild(el);
    const at = (e) => this.at(e.clientX, e.clientY);
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault(); this.fl = 0; this.P.set(e.pointerId, [e.clientX, e.clientY]); try { el.setPointerCapture(e.pointerId); } catch (x) { /* */ }
      if (this.P.size === 2) { const [a, b] = [...this.P.values()]; C.cs.down = null; this.id = null; this.pin = { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, z: this.v.z, c: this.at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, true) }; return; }
      if (this.P.size > 1) return; const p = at(e); if (!p) return;
      C.setFocus(true); C.cs.cur.on = false; this.id = e.pointerId; this.ty = e.clientY; this.ly = e.clientY; this.lx = e.clientX; this.vy = 0; this.lt = e.timeStamp; C.cs.pointer('down', p, e.button || 0, e.pointerType !== 'mouse');
    });
    el.addEventListener('pointermove', (e) => {
      if (this.P.has(e.pointerId)) this.P.set(e.pointerId, [e.clientX, e.clientY]);
      if (this.pin && this.P.size >= 2) { const [a, b] = [...this.P.values()], q = this.pin; this.zoom(q.z * (Math.hypot(a[0] - b[0], a[1] - b[1]) / q.d), q.c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); return; }
      const mouse = e.pointerType === 'mouse'; if (this.id !== e.pointerId && !(mouse && !e.buttons)) return;
      const p = at(e); if (!p) return; if (!mouse) { const k = Math.max(1, e.timeStamp - this.lt); this.vy += ((this.ly - e.clientY) / k - this.vy) * 0.5; this.ly = e.clientY; this.lt = e.timeStamp; if (this.v.z > 1) { this.v.x -= (e.clientX - this.lx) / (this.box.w * this.v.z); this.clampV(); this.draw(C.cs.latest); } this.lx = e.clientX; }
      C.cs.pointer('move', p, 0, !mouse);
    });
    const up = (e) => {
      this.P.delete(e.pointerId); if (this.pin) { if (this.P.size < 2) this.pin = null; return; }
      if (this.id !== e.pointerId) return; this.id = null; const p = at(e) || { x: 0, y: 0 }, d = C.cs.down, sc = d && d.touch && d.scrolled; C.cs.pointer('up', p, e.button || 0, e.pointerType !== 'mouse');
      /* رميت الصفحة بإصبعك؟ تكمل وتهدأ */
      if (sc && e.timeStamp - this.lt < 60 && Math.abs(this.vy) > 0.25) this.fl = this.vy * 1000 * (C.cs.h / this.box.h) * this.gain();
    };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', (e) => { e.preventDefault(); const p = at(e), k = e.deltaMode === 1 ? 40 : 1; if (p) { C.cs.pointer('move', p); C.cs.wheel(e.deltaY * k, e.deltaX * k); } }, { passive: false });
    this._rs = () => { if (this.on) { clearTimeout(this._rT); this._rT = setTimeout(() => this.fit(), 160); } }; addEventListener('resize', this._rs);
    this._vv = () => this.lift(); if (window.visualViewport) visualViewport.addEventListener('resize', this._vv);
  }
  gain() { return 1.15 / this.v.z; }
  get solo() { const o = this.L.other; return this.C.cs.admin && !(this.L.on && o && !o.bot); }
  open(quiet) {
    const C = this.C, L = this.L; if (this.on || !C.live || (L.vr && L.vr.on)) return; this.on = true; this.el.hidden = false; L.root.classList.add('lgPg'); L.closePanel(); L.select(null);
    this.v.z = 1; this.v.x = this.v.y = 0; this._want = ''; this.fit(); C.setFocus(true); C.pageUI(); this.draw(C.cs.latest); if (!quiet) { try { localStorage.setItem('nw_cb_pg', '1'); } catch (e) { /* */ } }
  }
  /* big = «على الشاشة»: نرجع للغرفة بوضع السينما. وإلا رجعة عادية */
  close(big) {
    if (!this.on) return; const C = this.C, L = this.L; this.on = false; this.el.hidden = true; this.P.clear(); this.pin = null; this.fl = 0; L.root.classList.remove('lgPg'); if (document.activeElement === C.inp) C.inp.blur();
    C.cs.cur.on = false; C.pageUI(); if (C.live) { C.relayout(); if (big && !L.cinT && L.venue.furn) L.setCinema(true); }
  }
  /* مكان الصفحة على شاشة الجوال، ومقاسها عند الخدمة */
  fit() {
    const C = this.C, cs = C.cs, W = this.L.root.clientWidth || innerWidth, H = Math.max(120, (this.L.root.clientHeight || innerHeight) - C.bar.offsetHeight), d = Math.min(devicePixelRatio || 1, 3);
    this.W = W; this.H = H;
    if (this.solo) { const key = W + 'x' + H; if (this._want !== key + C.txt) { this._want = key + C.txt; const q = this.size(W, H, d); cs.layout(q[0], q[1], q[2]); } }
    this.place();
  }
  /* عرض كلام الصفحة: الجوال الطولي مثل صفحات الجوال، والعرضي مثل الكمبيوتر */
  size(W, H, d) { const lw = clamp(W * 1.22, 440, 1366) / this.C.txt, w = Math.min(Math.max(W * d, 900), 1920); return [w, (w * H) / W, w / lw]; }
  relayout() { this._want = ''; this.fit(); }
  place() {
    const cs = this.C.cs, d = Math.min(devicePixelRatio || 1, 3), a = (cs.w || 16) / (cs.h || 9), B = this.box; let w = this.W, h = w / a; if (h > this.H) { h = this.H; w = h * a; }
    /* الشكلين مختلفين (مع شريك والجوال طولي): الصفحة بالنص، وتكبّرها بإصبعين */
    B.w = w; B.h = h; B.x = (this.W - w) / 2; B.y = Math.max(0, (this.H - h) / 2); this._a = a;
    const c = this.cv, cw = Math.round(this.W * d), ch = Math.round(this.H * d); if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; c.style.width = this.W + 'px'; c.style.height = this.H + 'px'; }
    this.dpr = d; this.draw(cs.latest);
  }
  zoom(z, c, px, py) { const v = this.v, B = this.box, r = this.el.getBoundingClientRect(); v.z = clamp(z, 1, 4); if (!c) return; v.x = c.x - (px - r.left - B.x) / (B.w * v.z); v.y = c.y - (py - r.top - B.y) / (B.h * v.z); this.clampV(); this.draw(this.C.cs.latest); }
  clampV() { const v = this.v, B = this.box, sx = this.W / (B.w * v.z), sy = this.H / (B.h * v.z), ox = B.x / (B.w * v.z), oy = B.y / (B.h * v.z); const q = (p, s, o) => (s >= 1 ? 0.5 - s / 2 + o : clamp(p, o, 1 - s + o)); v.x = q(v.x, sx, ox); v.y = q(v.y, sy, oy); }
  at(cx, cy, loose) { const r = this.el.getBoundingClientRect(), B = this.box, v = this.v, x = v.x + (cx - r.left - B.x) / (B.w * v.z), y = v.y + (cy - r.top + this.ly0() - B.y) / (B.h * v.z); return loose || (x >= 0 && x <= 1 && y >= 0 && y <= 1) ? { x: clamp(x, 0, 1), y: clamp(y, 0, 1) } : null; }
  ly0() { return this._up || 0; }
  /* الكيبورد غطّى الخانة؟ نرفع الصفحة شوي */
  lift() { const V = window.visualViewport, kb = this.on && V && document.activeElement === this.C.inp ? innerHeight - V.height : 0, r = this.el.getBoundingClientRect(); this._up = kb > 120 && this.ty ? clamp(this.ty - r.top - V.height * 0.55, 0, kb) : 0; this.cv.style.transform = this._up ? 'translateY(' + -this._up + 'px)' : ''; }
  draw(f) {
    if (!this.on || !f || !(f.width || f.videoWidth)) return; const g = this.g, B = this.box, v = this.v, d = this.dpr || 1, cs = this.C.cs;
    if (Math.abs((cs.w || 16) / (cs.h || 9) - this._a) > 0.01) { this.place(); return; }
    try { g.fillStyle = '#05070d'; g.fillRect(0, 0, this.cv.width, this.cv.height); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(f, (B.x - v.x * B.w * v.z) * d, (B.y - v.y * B.h * v.z) * d, B.w * v.z * d, B.h * v.z * d); } catch (e) { /* فريم انقفل بنفس اللحظة */ }
  }
  update(dt) {
    if (!this.on) return; const cs = this.C.cs, c = cs.cur, B = this.box, v = this.v;
    if (cs.vid) this.draw(cs.vid);
    if (this.fl) { const k = Math.exp(-3.2 * dt); this.acc = (this.acc || 0) + this.fl * dt; if (Math.abs(this.acc) > 6) { cs.wheel(Math.round(this.acc)); this.acc = 0; } this.fl *= k; if (Math.abs(this.fl) < 30) this.fl = 0; }
    const s = this.cur.style; if (c.on) { s.display = ''; s.transform = `translate(${(B.x + (c.x - v.x) * B.w * v.z - 6).toFixed(1)}px,${(B.y + (c.y - v.y) * B.h * v.z - 3).toFixed(1)}px)`; } else if (s.display !== 'none') s.display = 'none';
  }
  dispose() { removeEventListener('resize', this._rs); if (window.visualViewport) visualViewport.removeEventListener('resize', this._vv); clearTimeout(this._rT); this.el.remove(); }
}
