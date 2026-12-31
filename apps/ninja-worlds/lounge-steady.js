/* 🧘 ثبات الرسم للمساحة:
   ١) الدقة تتغيّر بهدوء لو الجوال تعب (نفس مخ الجودة اللي باللعبة)، وترجع لما يرتاح. التغيير يصير بنفس لحظة الرسم = ما فيه وميض.
   ٢) شاشة ١٢٠ والجوال ما يلحقها: نثبت على نصها (٦٠ ثابتة أنعم من ٧٠–١١٠ تتذبذب).
   ٣) لو الجوال سحب ذاكرة الرسم: المساحة تبقى مفتوحة والمكالمة شغّالة، والرسم يرجع لحاله.
   ٤) تغيّر حجم الشاشة (كيبورد، شريط المتصفح): ننتظر لين يهدأ. */
import { makeCtl, frameStats, makePacer } from './quality-ctl.js';

const STEPS = [1, 0.88, 0.76, 0.65, 0.55], KEY = 'nw_lg_q', TOP = 1.75;
const load = () => { try { const n = +localStorage.getItem(KEY); return Number.isInteger(n) && n > 0 && n < STEPS.length ? n : 0; } catch (e) { return 0; } };

export class Steady {
  constructor(L) {
    this.L = L; this.ctl = makeCtl(); this.pace = makePacer(); this.buf = new Float32Array(256); this.n = 0; this.acc = 0; this.fs = { fps: 60, miss: 0 }; this.st = { now: 0, miss: 0, canDown: false, canUp: false, lvlDown: false, lvlUp: false, covered: false };
    this.i = Math.max(0, load() - 1); this.prev = this.i; this.at = 0; this.lost = false; this.nLost = 0; this.wait = 3; this.asleep = false; this.szAt = 0; this.w = this.h = 0;
    /* مقاس الشاشة من المراقب، مو من القراءة كل فريم (القراءة تجبر المتصفح يعيد حساب الصفحة) */
    this.cw = L.root.clientWidth || innerWidth; this.ch = L.root.clientHeight || innerHeight; if (window.ResizeObserver) { this.ro = new ResizeObserver((a) => { const q = a[a.length - 1].contentRect; if (q.width > 0 && q.height > 0) { this.cw = Math.round(q.width); this.ch = Math.round(q.height); } }); this.ro.observe(L.root); }
    const cv = L.cv; this._l = (e) => this.onLost(e); this._r = () => this.onBack(); cv.addEventListener('webglcontextlost', this._l); cv.addEventListener('webglcontextrestored', this._r);
  }
  /* أقل حد ٠٫٨: تحته الصورة تصير مغبّشة */
  ratio(i = this.i) { const d = Math.min(window.devicePixelRatio || 1, TOP); return Math.max(Math.min(d, 0.8), d * STEPS[i]); }
  set(i) { i = Math.max(0, Math.min(STEPS.length - 1, i)); if (i === this.i) return; this.i = i; this.at = performance.now(); this.L.R.setPixelRatio(this.ratio()); try { localStorage.setItem(KEY, String(i)); } catch (e) {} }
  /* نرسم هالفريم؟ (بالنظارة دايم نرسم: حركة الراس لازم تكون فورية) */
  skip(now) { const v = this.L.vr; return this.pace.skip(now, !!(v && v.on) || this.lost); }
  /* فريم جديد: dt الوقت الحقيقي بينه وبين اللي قبله */
  frame(now, raw) {
    const L = this.L; this.size(now); if (this.lost || document.hidden || (L.vr && L.vr.on) || raw <= 0 || raw > 0.4) return;
    if (this.wait > 0) { this.wait -= raw; return; } /* أول ثواني تجهيز: ما تنحسب */
    if (this.n < 256) this.buf[this.n++] = raw; this.acc += raw; if (this.acc < 0.6 || this.n < 3) return;
    const w = this.acc, s = this.st; frameStats(this.buf, this.n, this.fs); this.n = 0; this.acc = 0; s.now = now; s.miss = this.fs.miss; s.canDown = this.i < STEPS.length - 1 && this.ratio(this.i + 1) < this.ratio() - 0.01; s.canUp = this.i > 0; s.covered = L.sheetOn;
    const a = this.ctl.tick(this.fs.fps, w, s); if (!a) return;
    if (a === 'down' || a === 'down2') { this.prev = this.i; this.set(this.i + (a === 'down2' ? 2 : 1)); } else if (a === 'revert') this.set(this.prev); else if (a === 'up') this.set(this.i - 1); else if (a === 'undoUp') this.set(this.i + 1);
  }
  size(now) {
    const L = this.L; if (!this.ro) { this.cw = L.root.clientWidth || innerWidth; this.ch = L.root.clientHeight || innerHeight; } const w = this.cw, h = this.ch; if (w === L._w && h === L._h) { this.szAt = 0; return; }
    if (w !== this.w || h !== this.h) { this.w = w; this.h = h; this.szAt = now; if (L._w) return; }
    if (L._w && now - this.szAt < 110) return; this.szAt = 0; L.resize();
  }
  /* اللعبة فوقنا (مشوار): نترك ذاكرة الرسم لها، ونرجّعها أول ما نرجع */
  sleep(on) { if (on === this.asleep) return; this.asleep = on; const L = this.L; if (on) { L.R.setPixelRatio(1); L.R.setSize(2, 2, false); } else { L.R.setPixelRatio(this.ratio()); L._w = L._h = 0; this.wait = 2; } }
  onLost(e) {
    if (!this.L.alive) return; e.preventDefault(); this.lost = true; this.nLost++; this.set(this.i + 1); clearTimeout(this._t);
    if (!this.asleep) this.L.toast('⚙️ الجوال فضّى ذاكرة الرسم… نرجّعها الحين', 4200);
    this._t = setTimeout(() => { if (this.lost && this.L.alive) this.ask(); }, 6000);
  }
  onBack() { const L = this.L; this.lost = false; clearTimeout(this._t); if (!L.alive) return; if (this._el) { this._el.remove(); this._el = null; } this.wait = 3; if (this.asleep) return; L.R.setPixelRatio(this.ratio()); L._w = L._h = 0; L.redraw(); }
  ask() {
    if (this._el || this.asleep) return; const d = this._el = document.createElement('div'); d.className = 'lgLost'; d.setAttribute('role', 'alertdialog');
    d.innerHTML = '<div><b>الصورة ما رجعت</b><p>الجوال مضغوط. قفل التطبيقات الثانية، وبعدها حدّث الصفحة. الصوت باقي شغّال لين تحدّث.</p><button type="button" class="lgBtn pri">حدّث الصفحة</button></div>';
    d.querySelector('button').onclick = () => location.reload(); this.L.root.appendChild(d);
  }
  dispose() { clearTimeout(this._t); if (this.ro) this.ro.disconnect(); const cv = this.L.cv; cv.removeEventListener('webglcontextlost', this._l); cv.removeEventListener('webglcontextrestored', this._r); if (this._el) this._el.remove(); }
}
export const STEADY_CSS = '.lgLost{position:absolute;z-index:8;inset:0;display:grid;place-items:center;background:rgba(3,4,10,.92);padding:16px;text-align:center}.lgLost>div{max-width:340px}.lgLost b{font-size:21px}.lgLost p{color:#a3b0c6;font-size:15.5px;line-height:1.7}';
