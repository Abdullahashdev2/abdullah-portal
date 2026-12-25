/* =====================================================================
   🔄 لف اللعبة بضغطة (طلب عبدالله ٢٥ ديسمبر): «خل وضعية العمودي يلعب وهو عامودي… وفي خيار اضغطه ويلف اللعبة اذا بغيت»
   - اللعبة تشتغل طولي عادي (الواجهة مضبوطة للطولي بـ index.html ← «📱 الطولي»)
   - الزر 🔄 جنب زر الإيقاف (للجوال والتابلت بس): طولي ← يلفها بالعرض، وبالعرض ← يرجعها طولي
   - يشتغل حتى لو «التدوير التلقائي» طافي بإعدادات الجوال: ملء الشاشة + قفل الاتجاه (screen.orientation.lock)
   - داخل البوابة (iframe من نفس الموقع) نطلب ملء الشاشة والقفل من الصفحة الأم، لأن القفل ما يشتغل إلا للصفحة الأعلى
   - آيفون (سفاري) ما يسمح لأي موقع يقفل الاتجاه: نقول له بوضوح يلف الجوال بنفسه
   ===================================================================== */
const topWin = () => { try { const w = window.top; void w.document.body; return w; } catch (e) { return window; } };
const isPortrait = (w) => w.innerWidth < w.innerHeight;

export function makeRotate({ btn, say, icon }) {
  let locked = null; /* 'landscape' | 'portrait' | null (حر) */
  const W = topWin();
  const so = () => W.screen && W.screen.orientation;
  const canLock = () => !!(so() && typeof so().lock === 'function');
  const paint = () => {
    if (!btn) return;
    const port = isPortrait(W);
    if (!btn.firstChild) btn.innerHTML = icon('rot');
    const t = port ? 'لف اللعبة بالعرض' : 'رجّع اللعبة طولي';
    btn.setAttribute('aria-label', t); btn.title = t;
    btn.classList.toggle('lk', !!locked);
  };
  async function rotate() {
    const want = isPortrait(W) ? 'landscape' : 'portrait';
    if (!canLock()) { say(want === 'landscape' ? '📱 لف جوالك بالعرض — ولو ما لفّت: طفّ «قفل التدوير» من مركز التحكم' : '📱 رجّع جوالك طولي'); return; }
    const d = W.document;
    /* ملء الشاشة لازم ينطلب فوراً من الضغطة نفسها (قبل أي انتظار) */
    let fs = null;
    try { if (!d.fullscreenElement && d.documentElement.requestFullscreen) fs = d.documentElement.requestFullscreen({ navigationUI: 'hide' }); } catch (e) { fs = null; }
    try { if (fs) await fs; } catch (e) { /* بعض الأجهزة ترفض ملء الشاشة — نجرّب القفل على أي حال */ }
    try {
      await so().lock(want); locked = want;
      say(want === 'landscape' ? '🔄 اللعبة بالعرض — اضغط 🔄 مرة ثانية ترجع طولي' : '🔄 رجعت طولي');
    } catch (e) {
      locked = null;
      say(want === 'landscape' ? '📱 جهازك ما سمح للعبة تلف نفسها — لف الجوال بالعرض' : '📱 رجّع جوالك طولي');
    }
    paint();
  }
  if (btn) {
    btn.addEventListener('click', (e) => { e.stopPropagation(); rotate(); });
    btn.addEventListener('pointerdown', (e) => e.stopPropagation());
  }
  /* لما يطلع من ملء الشاشة، المتصفح يفك القفل بنفسه */
  try { W.document.addEventListener('fullscreenchange', () => { if (!W.document.fullscreenElement) locked = null; paint(); }); } catch (e) { }
  try { W.addEventListener('resize', paint); } catch (e) { }
  addEventListener('resize', paint);
  paint();
  return { rotate, get locked() { return locked; }, paint };
}
