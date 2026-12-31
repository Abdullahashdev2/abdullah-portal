/* 📳 U-10: اهتزاز خفيف بالجوال على الضغطات المهمة — نقرة ١٠–١٨ مللي ثانية تحسها بإصبعك مثل يد التحكم:
   ابدأ / تأكيد (أزرار .main) / اختيار من قائمة منسدلة / زر الإيقاف، التقاط شظية (نبضتين صغار)، والضربة (٣٠).
   - شغّال تلقائياً على أجهزة اللمس بس (جوال/تابلت فيه اهتزاز). أبداً على التلفزيون أو الكمبيوتر،
     ولا لما الجوال يكون يد تحكم للشاشة الكبيرة (body.tvmode: الجهاز هذا شاشة عرض).
   - مفتاح بقائمة الاستراحة ← الإعدادات «📳 الاهتزاز» (يختفي بالأجهزة اللي ما تهتز)، ويتحفظ بالجهاز (nw_hap).
   - المفتاح هذا هو الأساس: لو طافي ما يهتز شي (حتى اهتزاز العصا بالتحكم). */
import { ui } from './uisnd.js';
import { padBuzz } from './pad-play.js';
const TVUA = /SMART-?TV|SmartTV|Tizen|Web0S|webOS|NetCast|BRAVIA|HbbTV|Android ?TV|AFT[A-Z]|CrKey|GoogleTV|VIDAA|Hisense|TV Safari|Opera TV|Viera|AQUOS|Philips|Roku/i.test(navigator.userAgent);
const CAN = typeof navigator.vibrate === 'function' && !TVUA && (navigator.maxTouchPoints || 0) > 0 && !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
let on = CAN; try { const v = localStorage.getItem('nw_hap'); if (v != null) on = v === '1'; } catch (e) {}
let lastT = 0;
const $ = (s) => document.querySelector(s);

function buzz(p, gap = 70) {
  if (!on || !CAN || document.hidden || document.body.classList.contains('tvmode')) return false;
  const now = performance.now(); if (now - lastT < gap) return false; lastT = now;
  try { return navigator.vibrate(p); } catch (e) { return false; }
}
function label() {
  const b = $('#pHap'); if (!b) return;
  b.hidden = !CAN; b.textContent = '📳 الاهتزاز: ' + (on ? 'شغّال' : 'طافي');
}
export const hap = {
  get can() { return CAN; }, get on() { return on && CAN; },
  set(v) { on = !!v; try { localStorage.setItem('nw_hap', on ? '1' : '0'); } catch (e) {} label(); },
  /* 🎮 تلعب بيد التحكم؟ الاهتزاز يروح لها (قوّته من صفحة «يدي») */
  tap: () => padBuzz('tap') || buzz(10), ok: () => padBuzz('ok') || buzz(14), start: () => padBuzz('start') || buzz(18),
  pick: () => padBuzz('pick') || buzz([12, 45, 16], 120),
  hit: (k) => padBuzz('hit', k) || buzz(30, 250), soft: () => padBuzz('soft'),
  raw: (p) => buzz(p),
};

/* زر الإعدادات: ضغطة = يبدّل (صوت تبديل بدل صوت الاختيار، ونقرة تجربة لما يشتغل) */
function init() {
  const b = $('#pHap'); if (!b) return;
  b.dataset.snd = 'hap'; label();
  b.onclick = () => { hap.set(!on); try { ui.toggle(on); } catch (e) {} if (on) { lastT = 0; buzz(16); } };
  /* الضغطات المهمة بالقوائم (أزرار اللعب نفسها لها اهتزازها من مكانها) */
  document.addEventListener('click', (e) => {
    const t = e.target.closest && e.target.closest('button'); if (!t || t.disabled || t.closest('#touch') || t.id === 'pHap') return;
    if (t.id === 'startBtn') hap.start(); else if (t.classList.contains('main') || t.id === 'pauseBtn') hap.ok(); else if (t.closest('.dd')) hap.tap();
  }, true);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
