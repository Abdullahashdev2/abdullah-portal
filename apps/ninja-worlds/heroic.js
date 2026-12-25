// 👑 «وضع الأبطال» (اختياري، طافي افتراضياً): أعداء أذكى وأسرع ردّة فعل، قلوب أقل، ونجمة إضافية + تاج للعالم اللي تخلّصه فيه.
// كل أرقام الصعوبة هنا بمكان واحد. القاعدة الثابتة: أي هجوم ينبّه قبله ١٫٢ ثانية على الأقل (HEROIC.tele) — الوضع الصعب ما يقصّرها أبداً.
import { NO_STARS } from './stars.js';
import { icon } from './icons.js';

export const HEROIC = {
  hearts: 0.6, /* القلوب × ٠٫٦ (٣ ← ٢، ٥ ← ٣، ٨ ← ٥)، وما تقل عن قلب */
  speed: 1.22, /* مطاردة الظل ٣٫٩ ← ٤٫٧٦ م/ث (البطل يركض ٥٫٠٤ ويسبقه) */
  sight: 1.3, /* الظلال تلاحظك من ١٩٫٥ م بدل ١٥ */
  react: 1.6, /* الحارس يشك فيك أسرع (التسلّل أصعب) */
  cool: 0.6, /* الراحة بعد الضربة والانتظار قبل اللي بعدها أقصر */
  pack: 3, /* كم واحد يهجم بنفس الوقت (العادي ٢) */
  lead: 0.7, /* الرامي يصوّب قدّامك شوي (يتوقّع وين بتروح) */
  tele: 1.2, /* أقل تنبيه قبل أي ضربة (ثانية) */
};
const ON = { on: true, sight: HEROIC.sight, spd: HEROIC.speed, react: HEROIC.react, cool: HEROIC.cool, pack: HEROIC.pack, lead: HEROIC.lead };
const OFF = { on: false, sight: 1, spd: 1, react: 1, cool: 1, pack: 2, lead: 0 };
const isObj = (o) => o !== null && typeof o === 'object' && !Array.isArray(o);
let ctx = null, run = null, last = null;
const SV = () => (ctx && ctx.save && ctx.save()) || {};

const CSS = `
body.heroic #hearts::before{content:"";align-self:center;width:22px;height:22px;margin-inline-end:4px;background:#fbbf24;-webkit-mask:var(--hcrown) center/contain no-repeat;mask:var(--hcrown) center/contain no-repeat;filter:drop-shadow(0 0 6px rgba(251,191,36,.8))}
#dHero{position:relative;display:flex;align-items:center;justify-content:center;gap:10px;width:fit-content;max-width:100%;margin:6px auto 8px;padding:7px 16px 7px 18px;border-radius:999px;background:linear-gradient(180deg,rgba(120,72,8,.55),rgba(40,22,4,.7));border:1px solid rgba(253,224,138,.55);color:#fde68a;font-weight:900;font-size:15px;line-height:1.3}
#dHero i{flex:0 0 26px;height:26px;color:#fbbf24}#dHero svg{width:100%;height:100%}
#dHero small{display:block;font-size:12.5px;font-weight:800;color:#fff3c4;opacity:.92}
#dHero em{font-style:normal;font-size:12px;font-weight:900;padding:2px 8px;border-radius:99px;background:#fbbf24;color:#2a1600}
#done.on #dHero{animation:dHeroIn .6s .45s cubic-bezier(.3,1.4,.5,1) both}
@keyframes dHeroIn{from{opacity:0;transform:scale(.7)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){#done.on #dHero{animation:none}}
#doneStars span{font-size:12.5px}
@media (orientation:landscape) and (max-height:540px){#dHero{margin:0 auto 4px;padding:4px 14px;font-size:13.5px;gap:8px}#dHero small{display:none}#dHero i{flex-basis:20px;height:20px}}
`;

function crownMask() {
  const svg = icon('crown').replace('stroke="currentColor"', 'stroke="#000"');
  return 'url("data:image/svg+xml,' + encodeURIComponent(svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')) + '")';
}
function label() {
  const b = document.getElementById('pHero'); if (!b) return;
  b.textContent = '👑 وضع الأبطال: ' + (heroic.on ? 'شغّال — أصعب ونجمة إضافية' : 'طافي');
  b.setAttribute('aria-pressed', heroic.on ? 'true' : 'false');
  document.body.classList.toggle('heroic', heroic.on);
}
function toggle() {
  const S = SV(), v = !S.heroMode; S.heroMode = v;
  const midWorld = ctx && ctx.world && ctx.world() && ctx.world() !== 'hub';
  run = v && !midWorld ? (ctx && ctx.world && ctx.world()) : null; /* التاج يحتاج تبدأ العالم والوضع شغّال */
  try { ctx.persist && ctx.persist(); } catch (e) {}
  label(); try { ctx.changed && ctx.changed(); } catch (e) {}
  const say = ctx && ctx.say;
  if (say) say(v ? (midWorld ? '👑 وضع الأبطال شغّال! التاج والنجمة الإضافية تنحسب للعالم اللي تبدأه وهو شغّال' : '👑 وضع الأبطال شغّال: الأعداء أذكى، قلوبك أقل… وكل عالم تخلّصه ياخذ تاج ونجمة إضافية') : '🛡️ رجعت للوضع العادي');
}

export const heroic = {
  get on() { return SV().heroMode === true; },
  /* المضاعفات الحالية (كائن ثابت: ما ينشئ شي كل فريم) */
  get k() { return this.on ? ON : OFF; },
  /* مدة التنبيه قبل الضربة: بالوضع الصعب ما تقل عن ١٫٢ ث (pre = وقت محسوب من قبل، مثل رشقة العملاق تبدأ من ٠٫٣) */
  tele(base, pre = 0) { return this.on ? Math.max(base, HEROIC.tele + pre) : base; },
  hearts(n) { return this.on ? Math.max(1, Math.min(n, Math.round(n * HEROIC.hearts))) : n; },
  bind(c) {
    ctx = c;
    try {
      if (!document.getElementById('heroicCss')) { const st = document.createElement('style'); st.id = 'heroicCss'; st.textContent = CSS; document.head.appendChild(st); }
      document.body.style.setProperty('--hcrown', crownMask());
      const b = document.getElementById('pHero'); if (b && !b.dataset.hw) { b.dataset.hw = '1'; b.addEventListener('click', toggle); }
      label();
    } catch (e) {}
  },
  /* دخول عالم: نبدأ «جولة أبطال» لو الوضع شغّال من أول العالم */
  enter(id) { run = this.on ? id : null; last = null; },
  /* خلّصت العالم: تاج + نجمة إضافية (مرة وحدة لكل عالم). يرجّع true لو هذي أول مرة */
  finish(S, id, cheat) {
    last = null;
    if (cheat || !this.on || run !== id || !id || NO_STARS.includes(id)) return false;
    if (!isObj(S.heroic)) S.heroic = {};
    const first = S.heroic[id] !== true; S.heroic[id] = true; last = { id, first };
    return first;
  },
  /* شارة التاج بشاشة «خلّصت العالم» */
  done(card, S, id) {
    if (!card) return; let el = card.querySelector('#dHero');
    const got = !!(S && isObj(S.heroic) && S.heroic[id] === true);
    if (!got) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('div'); el.id = 'dHero'; const h2 = card.querySelector('h2'); if (h2 && h2.nextSibling) card.insertBefore(el, h2.nextSibling); else card.appendChild(el); }
    const fresh = last && last.id === id && last.first;
    el.innerHTML = '<i>' + icon('crown') + '</i><span><b></b><small></small></span>' + (fresh ? '<em>جديد</em>' : '');
    el.querySelector('b').textContent = 'خلّصته بوضع الأبطال';
    el.querySelector('small').textContent = fresh ? 'تاج + نجمة إضافية ⭐' : 'التاج محفوظ لهالعالم';
  },
};
