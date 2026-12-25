// 📖 سطور القصة لكل عالم (من دوره بـ docs/ninja-worlds/STORY.md) + «كتاب القصة» بقائمة الاستراحة.
// أول مرة تدخل العالم: سطرين كاملين تحت اسمه. بعدها: جملة قصيرة بس. ما توقّف اللعب أبداً، وأي زر يتخطّاها.
// ⚠️ لا تكشف هوية «الغائب» هنا (الجواب بالنهاية الكبيرة بس).
import { icon } from './icons.js';

/* t = اسم الصفحة • l = السطرين أول مرة • s = الجملة القصيرة بالزيارات الجاية */
export const LORE = {
  hub: { t: 'ساحة البوابات', l: ['هنا آخر أرض ثابتة في المدار.', 'كل البوابات تطلع منها… وكل رحلة، مهما طالت، ترجع لها.'], s: 'رجعت للساحة… والبوابات تنتظرك.' },
  dojo: { t: 'ساحة التدريب', l: ['هنا كان المعلّمين القدامى يعلّمون «حامل الوصل» أول خطواته.', 'حركاتهم لسا محفورة بالمكان… تنتظر أحد يكمّلها.'], s: 'المعلّمين القدامى يسلّمون عليك.' },
  w1: { t: 'أطلال المكتبة البلورية', l: ['مكتبة كانت تحفظ تاريخ المدار كله.', 'رفوفها طاحت، بس بلّوراتها لسا تهمس بأول جواب عن الكسر.'], s: 'البلّورات لسا تهمس… اسمعها.' },
  w2: { t: 'الجزر السماوية', l: ['أول جزر طارت بعيد لما انكسر القلب.', 'الريح لسا تذكر وين كان مكانها… رجّع لها خيط النور.'], s: 'الجزر تنتظر خيطها من النور.' },
  w3: { t: 'حصن الرمال الذهبية', l: ['هنا صحرا شظية الشمس، ورملها صار ذهب من حرّها.', 'الرمل غطّى البوابات القديمة… والحصن يعرف وين مدفونة.'], s: 'شمس الشظية لسا تدفّي الرمل.' },
  w4: { t: 'الأعماق الزرقاء', l: ['شظايا طاحت بالبحر، وغاصت لين الأعماق.', 'المخلوقات تحرسها وتحسبها بيض… فخلّك لطيف معها.'], s: 'البحر يحرس أسراره… بهدوء.' },
  w5: { t: 'قلعة الظلال الليلية', l: ['أول مكان سكنته الظلال لما دخلت من شق المدار.', 'امشِ بخفّة… الظلام هنا صاحي، والقمر يفضح اللي يستعجل.'], s: 'الظلال صاحية… خلّك خفيف.' },
  w6: { t: 'قلب البركان', l: ['حرارة الشظية ذوّبت قلب الجبل.', 'النار هنا تبي ترجع لمكانها… والعملاق ما يخلّي أحد يقرّب.'], s: 'الجبل لسا يتنفّس نار.' },
  w7: { t: 'سفينة العاصفة', l: ['سفينة تلحق عالم يبعد كل ليلة شوي.', 'بوصلتها تعرف الطريق… بس العاصفة ما تبيها توصل.'], s: 'السفينة لسا تلحق العالم البعيد.' },
  w8: { t: 'مدينة النيون', l: ['مدينة نسيت إنها جزء من المدار.', 'تعيش على ضوء صناعي، وتشتاق لنور الشظايا… بدون ما تدري.'], s: 'أضواء كثيرة… ونور واحد ناقص.' },
  w9: { t: 'طريق الغروب', l: ['الطريق بين عالمين… وكل يوم يطول أكثر.', 'سوق قبل لا يغيب آخر ضوء، والواحة تنتظرك بآخره.'], s: 'الطريق طال… بس الواحة باقية.' },
  w10: { t: 'الشعاب العميقة', l: ['تحت الموج شعاب ملوّنة، وحطام قديم نامت فيه شظية.', 'خذ نفس عميق… الأعماق تحب اللي يمشي فيها بهدوء.'], s: 'خذ نفس… الشعاب ترحّب فيك.' },
  w11: { t: 'قمم الثلج', l: ['هنا تجمّد الوقت لحظة الكسر.', 'كل ندفة ثلج لحظة واقفة… اطلع للقمة وخلّ الوقت يمشي.'], s: 'الثلج لسا ماسك اللحظة.' },
  w12: { t: 'ميدان الألف سيف', l: ['معركة قديمة ما خلصت… لأن الوقت انكسر.', 'الجيش ينتظر أحد يخلّص الحكاية، ويرجّع للوادي هدوءه.'], s: 'الميدان لسا ينتظر نهاية الحكاية.' },
  w13: { t: 'وادي الأزهار', l: ['وادي لسا صاحي… حياته تتغيّر مع الوقت.', 'جميل ومليان أسرار، وما يبقى فيه إلا اللي يعرف يعيش معه.'], s: 'الوادي صاحي… ويبي يشوف شطارتك.' },
  vtrain: { t: 'تدريب البقاء', l: ['نفس الوادي الصاحي… هادي، ومحد فيه غيرك.', 'تعلّم لغته على راحتك، قبل لا يختبرك.'], s: 'الوادي يعلّمك بهدوء.' },
  vexplore: { t: 'استكشاف الوادي', l: ['الوادي الصاحي… بدون سباق ولا عجلة.', 'تمشّى، وارتاح، واسمع الشلال… المدار يرتاح معك.'], s: 'خذ راحتك… الوادي لك.' },
  w14: { t: 'الأنفاق المنسية', l: ['تحت المدار أنفاق محد يتذكّرها.', 'فيها آثار «الغائب»… ومحد يدري وين راح.'], s: 'الجذور تضوي… والآثار لسا هنا.', secret: true },
  w15: { t: 'وادي الفصول', l: ['وادي فقد ألوانه، بس قلبه لسا صاحي.', 'فانوسك يرجّع له فصوله: مطر، وشمس، وصقيع، وريح.'], s: 'الفانوس يعرف طريق الألوان.' },
  w16: { t: 'حارتي', l: ['أقرب عالم لعالمنا: البيت، والحارة، وريحة الخبز الصبح.', 'تذكير صغير إن المدار يوصل لنا… حتى بالأيام العادية.'], s: 'رجعت لحارتك… ويوم حلو ينتظرك.' },
  w17: { t: 'طعوس', l: ['طعوس ذهبية تحت شمس الشظية.', 'كل سباق يحرّك الرمل… ويكشف بوابة كانت مدفونة.'], s: 'الطعوس تناديك… حرّك الرمل.' },
  w22: { t: 'قلب المدار', l: ['البلّورة اللي بنص الساحة كانت قطعة من «قلب المدار» — القلب اللي يربط كل العوالم.', 'لما انكسر، العوالم بعدت عن بعض… و«الغائب» واقف بنصه، ساكت.'], s: 'الوصل يرجع… والحكاية لسا ما خلصت.' },
  w21: { t: 'غابة الظلال المضيئة', l: ['غابة ليل تضوي بنفسها… ولما طاحت فيها شظية، صارت ظلالها صلبة.', 'حرّاس الليل أكلوا نور «شجرة الصدى»، والشظية عالقة بقلبها المطفي.'], s: 'الغابة تنتظر نورك… ولمعة معك.' },
  w20: { t: 'سوق الأحلام المقلوب', l: ['سوق ليلي تنباع فيه أحلام الناس… لين طاحت فيه شظية وقسمته نصّين.', 'نصّه صار معلّق فوق بالمقلوب، والعالي هنا صار الواطي هناك.'], s: 'السوق المقلوب يحلم… وينتظرك تقلب.' },
  w19: { t: 'مدينة الساعات', l: ['مدينة أبراج ساعات وتروس نحاس طايرة وقت الغروب.', 'شظية علقت بالساعة الكبيرة، فصار الوقت هنا يلف ويرجع لورا.'], s: 'الساعات لسا تلف… وتنتظرك.' },
  w18: { t: 'عرش التنانين', l: ['جزر الجمر المعلّقة… وفوقها عرش «الحارس الأخير».', 'بلع أكبر شظية عشان يحميها، وما يعطيها إلا لقلب يثق فيه.'], s: 'الحارس الأخير يراقبك من فوق.' },
};
/* ترتيب صفحات الكتاب (ترتيب الرحلة تقريباً) */
export const LORE_ORDER = ['hub', 'dojo', 'w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7', 'w8', 'w9', 'w10', 'w11', 'w12', 'w13', 'vtrain', 'vexplore', 'w14', 'w15', 'w16', 'w17', 'w18', 'w19', 'w20', 'w21', 'w22'];
const PREMISE = 'العوالم كلها تدور حول قلب واحد اسمه «المدار». لما انكسر، تطايرت شظاياه وصارت العوالم تبعد عن بعض شوي شوي… وأنت «حامل الوصل» اللي يرجّعها لبعض.';

/* ⏱️ التوقيت بالثواني (يمشي بس وقت اللعب: يوقف مع شاشة التحميل والشرح والإيقاف) */
const T = { full: 7.2, short: 4.2, plain: 3.6, in: 0.5, out: 0.7, loreAt: 0.55, skip: 0.25, seen: 3.0, guard: 0.35 };

const AR = (n) => Number(n).toLocaleString('ar-EG');
const isObj = (o) => o !== null && typeof o === 'object' && !Array.isArray(o);
const $ = (id) => document.getElementById(id);
const has = (id, c = 'on') => { const e = $(id); return !!(e && e.classList.contains(c)); };
let ctx = null, drv = null, book = null;
const SV = () => { const S = (ctx && ctx.save && ctx.save()) || {}; if (!isObj(S.lore)) S.lore = {}; return S; };
const saveNow = () => { try { ctx && ctx.persist && ctx.persist(); } catch (e) {} };
const reduced = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
const unlocked = (S, id) => id in LORE && ((S.lore[id] | 0) >= 1 || !!(isObj(S.done) && S.done[id] === true));

const CSS = `
#bLore{position:relative;display:none;width:fit-content;max-width:min(90vw,780px);margin:12px auto 0;padding:10px 26px 12px;border-radius:20px;background:linear-gradient(90deg,rgba(6,8,24,0),rgba(6,8,24,.78) 9%,rgba(6,8,24,.78) 91%,rgba(6,8,24,0));color:#fff6e0;font-size:clamp(16px,1.05vw + 11px,22px);font-weight:700;line-height:1.7;text-shadow:0 2px 10px rgba(0,0,0,.9);letter-spacing:0;will-change:opacity,transform}
#bLore.show{display:block}
#bLore p{margin:0;text-wrap:balance}#bLore p+p{color:#ffe2a0}
#bLore .lSkip{display:block;margin-top:4px;font-size:clamp(12px,.45vw + 9px,15px);font-weight:800;color:#cbd5e1;opacity:.8}
body.lite #bLore{background:rgba(6,8,24,.86)}
@media (orientation:landscape) and (max-height:540px){#bLore{max-width:min(58vw,600px);font-size:18px;margin-top:8px;padding:8px 22px 10px}}
body.tvmode #bLore{font-size:24px}
#pause .pt small{font-size:12px}
#storySheet{z-index:44}
#storySheet .card{width:min(600px,100%);text-align:start;direction:rtl;background:radial-gradient(120% 60% at 50% 0%,rgba(251,191,36,.16),transparent 60%),linear-gradient(170deg,#1b1430,#0d0f22 55%);border:1px solid rgba(253,224,138,.28)}
body.lite #storySheet .card{background:#14112a}
#storySheet .lHead{display:flex;align-items:center;gap:14px;margin-bottom:8px}
#storySheet .lHead i{flex:0 0 50px;height:50px;border-radius:16px;padding:9px;box-sizing:border-box;background:linear-gradient(160deg,#fde68a,#f59e0b);color:#2a1600}
#storySheet .lHead svg{width:100%;height:100%}
#storySheet h2{margin:0;font-size:23px;color:#fff3c4}
#storySheet .lSub{font-size:14px;font-weight:800;color:#cbd5e1;margin-top:2px}
#storySheet .lPrem{margin:10px 0 12px;padding:12px 14px;border-radius:16px;background:rgba(253,224,138,.08);border:1px solid rgba(253,224,138,.2);color:#fde68a;font-size:15px;font-weight:700;line-height:1.8}
#storySheet .lList{display:grid;gap:10px}
#storySheet .card button.lPg{display:grid;grid-template-columns:38px 1fr;gap:12px;align-items:start;margin:0;padding:12px 14px;text-align:start;border-radius:16px;border:0;background:linear-gradient(165deg,#f8eed6,#ead8ae);color:#3a2812;box-shadow:inset 0 0 0 1px rgba(120,80,20,.25),0 6px 16px rgba(0,0,0,.25);font-weight:700;cursor:default}
#storySheet button.lPg .lNo{display:grid;place-items:center;width:38px;height:38px;border-radius:50%;background:#7c4a12;color:#fde68a;font-size:16px;font-weight:900}
#storySheet button.lPg b{display:block;font-size:16px;color:#6b3a0a;margin-bottom:2px}
#storySheet button.lPg span.lLn{display:block;font-size:15px;line-height:1.75;color:#2f2110}
#storySheet button.lPg.now{box-shadow:inset 0 0 0 2px #d97706,0 6px 16px rgba(0,0,0,.25)}
#storySheet button.lPg.lock{background:rgba(255,255,255,.05);color:#94a3b8;box-shadow:inset 0 0 0 1px rgba(255,255,255,.12)}
#storySheet button.lPg.lock .lNo{background:rgba(255,255,255,.08);color:#94a3b8;padding:9px;box-sizing:border-box}
#storySheet button.lPg.lock .lNo svg{width:100%;height:100%}
#storySheet button.lPg.lock b{color:#cbd5e1}#storySheet button.lPg.lock span.lLn{color:#a3b1c6;font-size:14px}
#storySheet button.lPg:active{transform:scale(.985)}
#storySheet .lFoot{margin-top:12px}
@media (min-width:900px) and (min-height:600px){#storySheet .card{width:min(820px,100%)}#storySheet .lList{grid-template-columns:1fr 1fr}}
@media (orientation:landscape) and (max-height:540px){#storySheet{padding:10px}#storySheet .card{width:min(900px,100%);padding:14px 18px;max-height:calc(100dvh - 20px)}#storySheet .lList{grid-template-columns:1fr 1fr}#storySheet .lPrem{margin:6px 0 8px;padding:8px 12px;font-size:14px}#storySheet .lHead i{flex-basis:40px;height:40px;padding:7px}#storySheet h2{font-size:20px}}
@media (prefers-reduced-motion:reduce){#storySheet button.lPg:active{transform:none}}
`;

/* ---------------- 🎬 سطر القصة فوق اسم العالم ---------------- */
function ensureEls(b) {
  let el = $('bLore'); if (!el && b) { el = document.createElement('div'); el.id = 'bLore'; el.setAttribute('role', 'note'); b.appendChild(el); }
  return el;
}
function reset(b) {
  drv = null;
  if (b) { b.style.animation = ''; b.style.opacity = ''; b.style.transform = ''; b.style.filter = ''; b.classList.remove('lore'); }
  const el = $('bLore'); if (el) { el.classList.remove('show'); el.style.opacity = ''; el.style.transform = ''; el.textContent = ''; }
}
function blocked() {
  if (document.hidden) return true;
  const L = $('loader'); if (L && L.classList.contains('on') && !L.classList.contains('out')) return true;
  if (has('guide') || has('pause') || has('done') || has('modePick') || has('storySheet')) return true;
  const t = $('title'); return !!(t && !t.classList.contains('off'));
}
const ease = (x) => { x = Math.max(0, Math.min(1, x)); return 1 - Math.pow(1 - x, 3); };
function padDown() { try { const gp = navigator.getGamepads ? [...navigator.getGamepads()].find(Boolean) : null; return !!(gp && [0, 1, 2, 3].some((i) => gp.buttons[i] && gp.buttons[i].pressed)); } catch (e) { return false; } }
function skip() {
  const d = drv; if (!d || d.skipAt >= 0 || d.t < T.guard || blocked()) return;
  d.skipAt = d.t; d.skipA = d.a;
  if (d.full) markSeen(d);
}
function markSeen(d) { if (d.seen || !d.id) return; d.seen = true; const S = SV(); if ((S.lore[d.id] | 0) < 2) { S.lore[d.id] = 2; saveNow(); } }
/* ⏱️ يمشي مع فريم اللعبة نفسه (main.js frame → lore.tick(dt)): بدون حلقة رسم ثانية */
function tick(dt) {
  const d = drv; if (!d) return;
  dt = Math.min(0.1, Math.max(0, +dt || 0));
  if (!blocked()) {
    d.t += dt;
    const pd = padDown(); if (pd && !d.pad) skip(); d.pad = pd;
  }
  const t = d.t; let a, ain = ease(t / T.in), aout = 1;
  if (d.skipAt >= 0) { a = d.skipA * (1 - Math.min(1, (t - d.skipAt) / T.skip)); aout = a; }
  else { aout = 1 - ease((t - (d.dur - T.out)) / T.out); a = Math.min(ain, aout); }
  d.a = a;
  const b = d.b, still = d.still;
  b.style.opacity = a.toFixed(3);
  if (!still) {
    const y = t < T.in ? (1 - ain) * 14 : (1 - aout) * -10, s = t < T.in ? 0.97 + 0.03 * ain : 1;
    b.style.transform = 'translateY(' + y.toFixed(1) + 'px) scale(' + s.toFixed(3) + ')'; b.style.filter = a < 0.995 && !d.lite ? 'blur(' + ((1 - a) * 8).toFixed(1) + 'px)' : '';
  }
  if (d.el) {
    const la = Math.min(ease((t - T.loreAt) / 0.5), d.skipAt >= 0 ? 1 : aout);
    d.el.style.opacity = la.toFixed(3); if (!still) d.el.style.transform = 'translateY(' + ((1 - la) * 8).toFixed(1) + 'px)';
  }
  if (d.full && t >= T.seen) markSeen(d);
  if ((d.skipAt >= 0 && t - d.skipAt >= T.skip) || t >= d.dur) {
    /* خلصت: نخلّي اللافتة مخفية (animation:none عشان حركة CSS ما ترجع تشتغل) لين اللافتة الجاية */
    drv = null;
    b.style.opacity = '0'; b.style.transform = ''; b.style.filter = ''; b.classList.remove('lore');
    if (d.el) { d.el.classList.remove('show'); d.el.style.opacity = ''; d.el.style.transform = ''; }
  }
}
function drive(b, id, mode, lines) {
  const el = lines ? ensureEls(b) : null, lite = document.body.classList.contains('lite');
  if (el) {
    el.textContent = ''; for (const ln of lines) { const p = document.createElement('p'); p.textContent = ln; el.appendChild(p); }
    if (mode === 'full') { const h = document.createElement('span'); h.className = 'lSkip'; h.textContent = 'اضغط أي زر للتخطّي'; el.appendChild(h); }
    el.classList.add('show'); el.style.opacity = '0'; b.classList.add('lore');
  }
  b.style.animation = 'none'; b.style.opacity = '0';
  drv = { b, el, id, full: mode === 'full', dur: T[mode] || T.plain, t: 0, a: 0, skipAt: -1, skipA: 1, pad: padDown(), seen: false, lite, still: reduced() || lite };
}

function onKey(e) {
  if (!drv || e.repeat) return;
  const k = e.code || e.key;
  if (/^(Arrow|Shift|Control|Alt|Meta|Tab|Escape|CapsLock|F\d)/.test(k) || ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyP'].includes(k)) return;
  skip();
}
function onPointer(e) {
  if (!drv) return; const tg = e.target;
  if (tg && tg.closest && tg.closest('#touch button') && !tg.closest('#joy')) { skip(); return; }
  const r = drv.el ? drv.el.getBoundingClientRect() : null, n = $('bName'), r2 = n ? n.getBoundingClientRect() : null, x = e.clientX, y = e.clientY;
  const inR = (q) => q && q.width && x >= q.left && x <= q.right && y >= q.top && y <= q.bottom;
  if (inR(r) || inR(r2)) skip();
}

/* ---------------- 📖 كتاب القصة ---------------- */
function buildBook() {
  if (book) return book;
  const sh = document.createElement('div'); sh.className = 'sheet'; sh.id = 'storySheet'; sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-label', 'كتاب القصة');
  sh.innerHTML = '<div class="card"><div class="lHead"><i></i><div><h2>كتاب القصة</h2><div class="lSub" id="lSub"></div></div></div><div class="lPrem"></div><div class="lList" id="lList"></div><div class="lFoot"><button type="button" class="main" id="closeBook">رجوع</button></div></div>';
  document.body.appendChild(sh);
  sh.querySelector('.lHead i').innerHTML = icon('story'); sh.querySelector('.lPrem').textContent = PREMISE;
  $('closeBook').addEventListener('click', () => lore.back());
  book = sh; return sh;
}
function renderBook() {
  const S = SV(), list = $('lList'); list.textContent = ''; let n = 0, now = -1;
  const cur = ctx && ctx.world ? ctx.world() : '';
  LORE_ORDER.forEach((id, i) => {
    const L = LORE[id], open = unlocked(S, id) || id === cur, b = document.createElement('button'); b.type = 'button'; b.className = 'lPg' + (open ? '' : ' lock');
    const no = document.createElement('span'); no.className = 'lNo'; const tx = document.createElement('span'); tx.className = 'lTx'; const h = document.createElement('b');
    if (open) {
      n++; no.textContent = AR(i + 1); h.textContent = L.t; tx.appendChild(h);
      for (const ln of L.l) { const s = document.createElement('span'); s.className = 'lLn'; s.textContent = ln; tx.appendChild(s); }
      if (id === cur) { b.classList.add('now'); now = i; }
      b.setAttribute('aria-label', 'الصفحة ' + AR(i + 1) + ': ' + L.t + '. ' + L.l.join(' '));
    } else {
      no.innerHTML = icon('key'); h.textContent = 'صفحة ما انكتبت';
      const s = document.createElement('span'); s.className = 'lLn'; s.textContent = L.secret ? 'مكان مخفي… لسا ما لقيته' : 'ادخل «' + L.t + '» وتنكتب'; tx.appendChild(h); tx.appendChild(s);
    }
    b.appendChild(no); b.appendChild(tx); list.appendChild(b);
  });
  $('lSub').textContent = AR(n) + ' من ' + AR(LORE_ORDER.length) + ' صفحة — كل عالم تدخله يكتب صفحة';
  return now;
}
const navBtns = (m) => [...m.querySelectorAll('button')].filter((b) => b.offsetParent !== null && !b.hidden && b.style.display !== 'none' && !b.classList.contains('pv'));
function focusIn(m, el) { const i = navBtns(m).indexOf(el); if (i >= 0) dispatchEvent(new CustomEvent('nw-menufocus', { detail: i })); }
function openBook() {
  const sh = buildBook(), now = renderBook(); sh.classList.add('on');
  const c = sh.querySelector('.card'); if (c) c.scrollTop = 0;
  const pgs = sh.querySelectorAll('button.lPg'), first = now >= 0 ? pgs[now] : sh.querySelector('button.lPg:not(.lock)');
  setTimeout(() => { focusIn(sh, first || $('closeBook')); if (first && now >= 0) try { first.scrollIntoView({ block: 'nearest' }); } catch (e) {} }, 40);
}
function bookLabel() {
  const b = $('pStory'); if (!b) return; const S = SV(), cur = ctx && ctx.world ? ctx.world() : '';
  const n = LORE_ORDER.filter((id) => unlocked(S, id) || id === cur).length;
  b.textContent = '📖 القصة: ' + AR(n) + ' من ' + AR(LORE_ORDER.length) + ' صفحة';
}

export const lore = {
  LORE, LORE_ORDER, T,
  get active() { return !!drv; },
  bind(c) {
    ctx = c;
    try {
      if (!$('loreCss')) { const st = document.createElement('style'); st.id = 'loreCss'; st.textContent = CSS; document.head.appendChild(st); }
      addEventListener('keydown', onKey, true); addEventListener('pointerdown', onPointer, { capture: true, passive: true });
      const b = $('pStory'); if (b && !b.dataset.lw) { b.dataset.lw = '1'; b.addEventListener('click', openBook); }
      bookLabel();
    } catch (e) {}
  },
  /* من banner(): wid = عالم تدخله (سطر القصة)، بدون wid = لافتة عادية (نجمة…): نتركها لحركة CSS، إلا وضع التلفزيون (الحركات طافية فيه) */
  caption(b, wid) {
    try {
      reset(b); if (!b) return;
      const L = wid && LORE[wid], lite = document.body.classList.contains('lite');
      if (!L) { if (lite) drive(b, null, 'plain', null); return; }
      const S = SV(), full = (S.lore[wid] | 0) < 2;
      if ((S.lore[wid] | 0) < 1) { S.lore[wid] = 1; saveNow(); bookLabel(); }
      drive(b, wid, full ? 'full' : 'short', full ? L.l : [L.s]);
    } catch (e) {}
  },
  skip, tick,
  open: openBook,
  back() {
    if (!book || !book.classList.contains('on')) return false;
    book.classList.remove('on'); bookLabel();
    const p = $('pause'), sb = $('pStory'); if (p && sb && p.classList.contains('on')) setTimeout(() => focusIn(p, sb), 40);
    return true;
  },
  refresh: bookLabel,
};
