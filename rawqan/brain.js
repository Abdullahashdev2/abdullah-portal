/* 🧠 عقل «روقان»: يفهم وش تبي من كلامك (بلهجتنا)، ويسمع الإزعاج حولك، ويصمم لك الجو المناسب.
   كله يشتغل على جوالك (بدون نت وبدون ما يطلع أي شي منه). الذكاء السحابي (Gemini) اختياري فوقه.

   understand('الجيران مزعجين وأبي أنام') → { title, mix, live, timer, night, light, why[] }
   listen({ ms, onFrame }) → تحليل الإزعاج من المايك (على الجوال بس، ما يتسجّل ولا يطلع)
   shieldPlan(result) → الصوت اللي يغطي هذا الإزعاج بالذات */

/* ---------- تنظيف الكلام ---------- */
export function norm(t) {
  return String(t || '').toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
}
/* الكلمات القصيرة (حرفين) لازم تكون كلمة كاملة، عشان «بر» ما تطلع من «كبير» */
const PRE = /^(وال|بال|فال|لل|ال|و|ف|ب)/;
const has = (t, list) => { const toks = t.split(' '); return list.filter((x) => (x.length <= 2 ? toks.some((w) => w === x || w.replace(PRE, '') === x) : t.includes(x))).length; };

/* ---------- القواميس ---------- */
const ACT = {
  sleep: ['نوم', 'انام', 'نام', 'نعسان', 'نعس', 'ارق', 'سهران', 'ما نمت', 'مانمت', 'سرير', 'فراش', 'تصبح على خير', 'اغفي'],
  nap: ['قيلوله', 'غفوه', 'نومه قصيره', 'ساعه نوم'],
  coffee: ['قهوه', 'شاي', 'كوفي', 'كافي', 'فنجان', 'دله', 'كوب', 'لاتيه', 'كرك', 'سفره', 'فطور', 'صباح'],
  tv: ['تلفزيون', 'تلفاز', 'شاشه', 'تي في', 'tv', 'خلفيه', 'ديكور', 'الصاله', 'مجلس', 'ضيوف', 'بث', 'منظر', 'مناظر'],
  focus: ['ذاكر', 'مذاكره', 'اذاكر', 'دراسه', 'ادرس', 'اشتغل', 'شغلي', 'تركيز', 'اركز', 'دوام', 'قراءه', 'اقرا', 'اكتب', 'برمجه', 'مشروع'],
  calm: ['قلق', 'متوتر', 'توتر', 'ضايق', 'ضيقه', 'مضغوط', 'ضغط', 'خايف', 'خوف', 'اهدا', 'هدوء', 'ارتاح', 'استرخ', 'روقان', 'اروق', 'تامل', 'ريلاكس', 'relax', 'زعلان', 'حزين', 'تعبان', 'مرهق', 'متضايق'],
  baby: ['طفل', 'بيبي', 'رضيع', 'مولود', 'ولدي', 'بنتي', 'عيالي', 'الصغير', 'طفلي', 'يبكي', 'بكاء', 'ينام الولد', 'تنام البنت'],
};
const COMPLAIN = ['مزعج', 'ازعاج', 'يزعج', 'تزعج', 'ضجه', 'ضجيج', 'دوشه', 'صاخب', 'ما اقدر', 'مااقدر', 'يصحيني', 'تصحيني', 'اسمع', 'عالي', 'طاق', 'يطق', 'قاهرني', 'بسبب'];
const NOISE = {
  voices: ['جيران', 'الجار', 'صراخ', 'يصرخون', 'كلام', 'سوالف', 'يتكلمون', 'ضحك', 'حفله', 'زواج', 'عرس', 'عيال يلعبون', 'اطفال يلعبون', 'تلفزيونهم', 'اصوات'],
  traffic: ['شارع', 'سيارات', 'زحمه', 'مرور', 'دبابات', 'هرن', 'بواري', 'طيارات', 'مطار', 'خط سريع'],
  snore: ['شخير', 'يشخر', 'تشخر', 'شخر'],
  hum: ['مكيف', 'ثلاجه', 'موتور', 'مولد', 'طنين', 'زن'],
  work: ['حفر', 'بناء', 'عمال', 'دق', 'مطرقه', 'دريل', 'ترميم', 'تكسير'],
  animals: ['كلاب', 'نباح', 'قطط تتهاوش', 'ديك', 'حمام'],
};
/* [كلمات، الأصوات، المشهد الحي] */
const EL = {
  rain: [['مطر', 'امطار', 'مطره', 'غيم', 'رعد'], { window: 50 }, 'rain'],
  sea: [['بحر', 'موج', 'امواج', 'شاطي', 'شط'], { waves: 58 }, 'moon'],
  fire: [['نار', 'حطب', 'مدفاه', 'دفايه', 'شبه', 'جمر', 'دفا', 'دافي'], { fire: 52 }, 'fire'],
  snow: [['ثلج', 'شتا', 'برد', 'كوخ', 'جبال'], { blizzard: 32, fire: 30 }, 'snow'],
  forest: [['غابه', 'شجر', 'غابات', 'اشجار', 'طبيعه', 'خضره'], { leaves: 30, rain: 40 }, 'forest'],
  desert: [['صحرا', 'البر', 'بر', 'كشته', 'طعس', 'نفود', 'مخيم', 'خيمه'], { desert: 45, fire: 28 }, 'camp'],
  river: [['نهر', 'شلال', 'جدول', 'وادي'], { river: 50 }, 'forest'],
  sky: [['شفق', 'نجوم', 'سما', 'مجره', 'فضا'], { m_night: 45 }, 'aurora'],
  under: [['تحت الما', 'غوص', 'اعماق', 'محيط'], { under: 58 }, 'deep'],
  candle: [['شمع', 'شموع'], { r_piano: 40 }, 'candle'],
  coffee: [['قهوه', 'كوب', 'فنجان'], { r_piano: 40, window: 35 }, 'coffee'],
  wind: [['ريح', 'رياح', 'هوا'], { wind: 32 }, null],
  cat: [['قطه', 'خرخره', 'بسه'], { purr: 45 }, null],
  heart: [['نبض', 'دقات قلب'], { heart: 40 }, null],
};
const MUSIC = { r_piano: ['بيانو'], r_strings: ['كمان', 'وتريات', 'تشيلو', 'كمنجه'], r_harp: ['هارب', 'قيثاره'], r_maqam: ['مقام', 'عود', 'شرقي', 'بيات', 'عربي'], r_bells: ['اجراس', 'جرس'], r_lullaby: ['تهويده', 'نيني'] };
const NOISEC = { white: ['ضوضاء بيضاء', 'وايت نويز', 'white noise', 'ضوضاء بيضا'], pink: ['ورديه', 'pink'], brown: ['بنيه', 'brown'] };
const NOMUSIC = ['بدون موسيقى', 'بلا موسيقى', 'بس اصوات', 'بدون نغم', 'ما ابي موسيقى', 'ماابي موسيقى', 'بدون اغاني'];
const LIGHT = ['نومي خفيف', 'اصحى بسرعه', 'اصحى من اي صوت', 'نوم خفيف', 'اي صوت يصحيني'];
const LOUD = ['اعلى', 'قوي', 'عالي حيل', 'ارفع'], SOFT = ['واطي', 'خفيف شوي', 'هادي جدا', 'شوي'];

/* نطبّع القواميس بنفس طريقة الكلام (ى→ي، ة→ه …) */
const NL = (l) => l.map(norm);
for (const o of [ACT, NOISE, MUSIC, NOISEC]) for (const k in o) o[k] = NL(o[k]);
for (const k in EL) EL[k][0] = NL(EL[k][0]);
[COMPLAIN, NOMUSIC, LIGHT, LOUD, SOFT].forEach((l) => l.splice(0, l.length, ...NL(l)));

export const EVENTFUL = new Set(['storm', 'fire', 'bowls', 'night', 'drive', 'train', 'r_piano', 'r_harp', 'r_maqam', 'r_bells', 'r_lullaby', 'desert', 'under']);
const isMusic = (k) => /^(r_|m_)/.test(k);

/* ---------- المدة ---------- */
function duration(t) {
  if (/طول الليل|للصبح|لين الصبح|الين الصبح|لحد الصبح|كل الليل|طول الوقت|بدون مؤقت|لا يطفي|ما يطفي/.test(t)) return 0;
  const m = /(\d+)\s*(دقيقه|دقايق|دقايق|دقائق|د(?=\s|$)|min)/.exec(t); if (m) return Math.min(480, +m[1]);
  const h = /(\d+)\s*(ساعه|ساعات)/.exec(t); if (h) return Math.min(480, +h[1] * 60);
  if (/ربع ساعه/.test(t)) return 15; if (/نص ساعه|نصف ساعه/.test(t)) return 30; if (/ساعتين/.test(t)) return 120;
  if (/ثلاث ساعات|3 ساعات/.test(t)) return 180; if (/(^|\s)ساعه(\s|$)/.test(t)) return 60;
  return null;
}
const SNAP = [0, 15, 30, 45, 60, 120, 240, 480];
const snap = (v) => (v === 0 ? 0 : SNAP.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a), 60));

/* ---------- الطبقة اللي تغطي كل نوع إزعاج (وليش) ---------- */
const MASK = {
  voices: [{ pink: 52, brown: 30 }, 'الكلام والصراخ أغلبه بين ٢٥٠ و٤٠٠٠ هيرتز، والضوضاء الوردية مع البنية تغطي هالنطاق بنعومة'],
  traffic: [{ brown: 58, pink: 22 }, 'السيارات والمكائن صوتها ثقيل (ترددات منخفضة)، والضوضاء البنية أقوى شي يغطيها'],
  snore: [{ brown: 50, pink: 34 }, 'الشخير بين المنخفض والمتوسط، فحطيت بنية ووردية مع بعض'],
  hum: [{ pink: 40, brown: 26 }, 'الطنين الثابت يختفي لما يكون فيه صوت أعرض منه وأنعم'],
  work: [{ mask: 55, brown: 30 }, 'الدق والحفر أصوات مفاجئة، فحطيت «حاجب الأصوات» الكثيف عشان يخفف الصدمة'],
  animals: [{ mask: 48, pink: 30 }, 'النباح والأصوات الحادة يغطيها حاجب الأصوات مع ضوضاء وردية'],
};
const NAMES = { voices: 'كلام وجيران', traffic: 'سيارات وشارع', snore: 'شخير', hum: 'مكيف وطنين', work: 'دق وحفر', animals: 'حيوانات' };

/* ---------- خطط جاهزة لكل لحظة ---------- */
export const MOMENTS = [
  { id: 'coffee', ic: 'cup', n: 'وقت القهوة', d: 'كوب دافي ومطر على الشبّاك', grad: 'linear-gradient(140deg,#78350f,#1c1917 70%)', plan: { title: '☕ قهوة والمطر', mix: { r_piano: 45, window: 40 }, live: 'coffee', timer: 0, why: ['بيانو هادي ومطر على الزجاج: جو قهوة بدون ضجة'] } },
  { id: 'tv', ic: 'tv', n: 'قدّام التلفزيون', d: 'مشهد حي بدقة شاشتك', grad: 'linear-gradient(140deg,#7c2d12,#0c0a09 70%)', plan: { title: '🔥 المدفأة على الشاشة', mix: { fire: 62, rain: 22 }, live: 'fire', timer: 0, why: ['مشهد يترسم بدقة الشاشة نفسها، بدون تكرار ولا قطع'] } },
  { id: 'sleep', ic: 'sleep', n: 'أبي أنام', d: 'بيانو ومطر، ويطفي لحاله', grad: 'linear-gradient(140deg,#312e81,#020617 70%)', plan: { title: '😴 نوم عميق', mix: { r_piano: 48, window: 32 }, live: null, timer: 60, night: true, why: ['بيانو بطيء بدون نغمات مفاجئة، ومطر يغطي الأصوات الصغيرة', 'يخف تدريجياً ويطفي بعد ساعة'] } },
  { id: 'noise', ic: 'shield', n: 'حولي إزعاج', d: 'يسمع الإزعاج ويغطيه', grad: 'linear-gradient(140deg,#0e7490,#020617 70%)', plan: null },
  { id: 'calm', ic: 'calm', n: 'أبي أهدأ', d: 'تنفّس ووتريات دافية', grad: 'linear-gradient(140deg,#065f46,#020617 70%)', plan: { title: '🧘 هدوء', mix: { r_strings: 48, waves: 30 }, live: 'aurora', timer: 30, breath: 'res', why: ['وتريات دافية وأمواج بطيئة', 'تنفّس ٦ مرات بالدقيقة يهدّي القلب خلال دقايق'] } },
  { id: 'focus', ic: 'focus', n: 'أبي أركّز', d: 'ضوضاء بنية وبيانو خفيف', grad: 'linear-gradient(140deg,#3730a3,#0f172a 70%)', plan: { title: '🎯 تركيز', mix: { brown: 50, r_piano: 28 }, live: null, timer: 0, why: ['الضوضاء البنية تخفي الأصوات اللي تشتتك بدون ما تلفت انتباهك'] } },
  { id: 'baby', ic: 'baby', n: 'نوّم طفلي', d: 'صوت الرحم و«ششش»', grad: 'linear-gradient(140deg,#9d174d,#1e1b4b 70%)', plan: { title: '👶 نوم الطفل', mix: { womb: 62, shh: 26 }, live: 'candle', timer: 45, why: ['صوت الرحم و«ششش» يذكّرون الطفل بالأمان قبل الولادة'] } },
  { id: 'nap', ic: 'timer', n: 'قيلولة', d: '٣٠ دقيقة وتصحى مرتاح', grad: 'linear-gradient(140deg,#b45309,#1e1b4b 70%)', plan: { title: '🌤️ قيلولة', mix: { pink: 45, rain: 30 }, live: null, timer: 30, night: true, why: ['٢٠–٣٠ دقيقة تكفي تنشّطك بدون ما تدخل بنوم عميق وتصحى ثقيل'] } },
];
const M = Object.fromEntries(MOMENTS.map((m) => [m.id, m]));
const clone = (p) => JSON.parse(JSON.stringify(p));

/* ---------- يفهم الكلام ---------- */
export function understand(text, ctx = {}) {
  const t = norm(text); const hour = ctx.hour ?? new Date().getHours();
  if (!t) return null;
  const score = Object.fromEntries(Object.entries(ACT).map(([k, l]) => [k, has(t, l)]));
  const complain = has(t, COMPLAIN) > 0;
  const noises = Object.entries(NOISE).filter(([k, l]) => has(t, l) && (k !== 'hum' && k !== 'traffic' ? true : complain)).map(([k]) => k);
  const light = has(t, LIGHT) > 0;
  if (!noises.length && complain && !light && /ازعاج|مزعج|ضجه|ضجيج|دوشه/.test(t)) noises.push('voices');
  const els = Object.entries(EL).filter(([k, [l]]) => has(t, l) && !(k === 'coffee' && score.coffee && false)).map(([k]) => k);
  const music = Object.entries(MUSIC).filter(([, l]) => has(t, l)).map(([k]) => k);
  const ncol = Object.entries(NOISEC).filter(([, l]) => has(t, l)).map(([k]) => k);
  const noMusic = has(t, NOMUSIC) > 0;
  const dur = duration(t);
  const matched = noises.length + els.length + music.length + ncol.length + Object.values(score).reduce((a, b) => a + b, 0) + (light ? 1 : 0);
  if (!matched && dur == null) return null;

  /* بالتعادل: الطفل والقيلولة والتلفزيون أوضح من «نوم» العامة */
  const PRI = ['baby', 'nap', 'tv', 'coffee', 'focus', 'calm', 'sleep'];
  let act = Object.entries(score).sort((a, b) => b[1] - a[1] || PRI.indexOf(a[0]) - PRI.indexOf(b[0]))[0]; act = act[1] ? act[0] : null;
  if (!act && noises.length) act = hour >= 20 || hour < 6 ? 'sleep' : 'focus';
  if (!act && light) act = 'sleep';
  if (!act) act = hour >= 21 || hour < 5 ? 'sleep' : hour < 11 ? 'coffee' : hour < 16 ? 'focus' : 'calm';
  if (act === 'sleep' && score.nap) act = 'nap';

  const base = clone(M[act === 'nap' ? 'nap' : act].plan || M.sleep.plan);
  const why = [];
  let mix = {}, live = base.live, title = base.title;
  /* العناصر اللي ذكرتها تغلب الافتراضي */
  if (els.length) {
    for (const e of els) Object.assign(mix, EL[e][1]);
    const sc = els.map((e) => EL[e][2]).find(Boolean); if (sc) live = sc;
    why.push('حطيت اللي طلبته: ' + els.map((e) => ({ rain: 'مطر', sea: 'بحر', fire: 'نار', snow: 'ثلج', forest: 'غابة', desert: 'بر وصحراء', river: 'نهر', sky: 'سماء الليل', under: 'تحت البحر', candle: 'شموع', coffee: 'قهوة', wind: 'رياح', cat: 'خرخرة قطة', heart: 'نبض' })[e]).join('، '));
  } else Object.assign(mix, base.mix);
  for (const k of music) mix[k] = 48;
  for (const k of ncol) mix[k] = 50;
  if (music.length && !els.length) for (const k of Object.keys(mix)) if (isMusic(k) && !music.includes(k)) delete mix[k];
  if (!els.length && !music.length && !noises.length && !light && base.why) why.push(...base.why);
  if (music.length) why.push('🎼 ' + music.map((k) => ({ r_piano: 'بيانو', r_strings: 'وتريات', r_harp: 'هارب', r_maqam: 'مقام شرقي', r_bells: 'أجراس', r_lullaby: 'تهويدة' })[k]).join(' و') + ' بعزف آلات حقيقية');
  if (act === 'coffee' && (!live || live === 'rain' || els.every((e) => e === 'rain' || e === 'coffee'))) live = 'coffee';
  /* الإزعاج: نحط طبقة تغطيه */
  let timer = base.timer, lightOut = light;
  if (noises.length) {
    for (const n of noises) { const [m, w] = MASK[n]; for (const k in m) mix[k] = Math.max(mix[k] || 0, m[k]); why.push('🔇 ' + w); }
    if (act === 'sleep' || act === 'nap') { lightOut = true; if (act === 'sleep') timer = 0; why.push('للنوم مع إزعاج: الصوت يبقى ثابت طول الليل (لو طفى، الإزعاج يرجع يصحّيك)'); }
    title = (act === 'sleep' ? '😴 نوم رغم ' : act === 'focus' ? '🎯 تركيز رغم ' : '🛡️ هدوء رغم ') + noises.map((n) => NAMES[n]).join(' و');
  } else if (els.length) {
    const first = els[0]; const nm = { rain: 'مطر', sea: 'بحر', fire: 'نار', snow: 'كوخ وثلج', forest: 'غابة', desert: 'بر', river: 'نهر', sky: 'نجوم', under: 'أعماق', candle: 'شموع', coffee: 'قهوة', wind: 'رياح', cat: 'قطة', heart: 'نبض' }[first];
    title = { sleep: '😴 نوم مع ', nap: '🌤️ قيلولة مع ', coffee: '☕ قهوة مع ', tv: '📺 ', focus: '🎯 تركيز مع ', calm: '🧘 روقان مع ', baby: '👶 ' }[act] + nm;
  }
  if (light) { lightOut = true; why.push('🛡️ نومك خفيف: شلت الأصوات اللي فيها نغمات أو طقطقة، وخليته ثابت'); }
  if (lightOut) for (const k of Object.keys(mix)) if (EVENTFUL.has(k)) delete mix[k];
  if (noMusic) { for (const k of Object.keys(mix)) if (isMusic(k)) delete mix[k]; why.push('بدون موسيقى مثل ما طلبت'); }
  if (light && !els.length && !noises.length && !music.length) { mix = { mask: 55, brown: 28, rain: 20 }; timer = 0; title = '🛡️ نوم خفيف محمي'; why.push('حاجب أصوات كثيف وثابت طول الليل: أي صوت برّا يذوب فيه'); }
  if (!Object.keys(mix).length) mix = lightOut ? { mask: 55, pink: 30 } : { pink: 50, rain: 30 };
  /* القوة */
  const k = has(t, LOUD) ? 1.25 : has(t, SOFT) ? .75 : 1;
  for (const x in mix) mix[x] = Math.max(10, Math.min(100, Math.round(mix[x] * k / 5) * 5));
  const ids = Object.entries(mix).sort((a, b) => b[1] - a[1]).slice(0, 5); mix = Object.fromEntries(ids);
  if (dur != null) { timer = snap(dur); why.push(timer ? '⏰ يطفي بعد ' + timer + ' دقيقة' : '⏰ بدون مؤقت: يبقى طول الليل'); }
  if (act === 'tv' && !live) live = 'fire';
  return { title, mix, live: act === 'sleep' || act === 'nap' || act === 'focus' ? (els.length && act !== 'sleep' && act !== 'nap' ? live : null) : live, timer: timer ?? 0, night: act === 'sleep' || act === 'nap', light: lightOut, breath: act === 'calm' ? 'res' : null, act, why, src: 'local' };
}

/* ---------- اقتراحات حسب الوقت وعاداتك ---------- */
export function forHour(h) { return h >= 21 || h < 5 ? 'sleep' : h < 11 ? 'coffee' : h < 14 ? 'focus' : h < 17 ? 'nap' : 'calm'; }
export function recommend(ctx = {}) {
  const h = ctx.hour ?? new Date().getHours(); const out = [];
  const m = M[forHour(h)]; if (m.plan) out.push({ ...clone(m.plan), tag: 'لوقتك الحين' });
  const u = Object.values(ctx.usage || {}).filter((x) => x.mix).sort((a, b) => b.m - a.m)[0];
  if (u) out.push({ title: '💜 ' + u.n, mix: u.mix, live: null, timer: ctx.timer ?? 60, why: ['أكثر شي تستعمله (' + Math.round(u.m) + ' دقيقة)'], tag: 'المفضّل عندك' });
  const alt = h >= 21 || h < 5 ? M.noise : h < 11 ? M.focus : M.tv; if (alt.plan) out.push({ ...clone(alt.plan), tag: 'جرّب' });
  return out;
}

/* ---------- 🎙️ يسمع الإزعاج حولك (على الجوال بس) ---------- */
export async function listen({ ms = 8000, onFrame = () => {} } = {}) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
  const ctx = new (window.AudioContext || window.webkitAudioContext)(); await ctx.resume();
  const src = ctx.createMediaStreamSource(stream), an = ctx.createAnalyser(); an.fftSize = 4096; an.smoothingTimeConstant = .5; src.connect(an);
  const fq = new Float32Array(an.frequencyBinCount), td = new Float32Array(an.fftSize), hz = ctx.sampleRate / an.fftSize;
  const B = [[60, 250], [250, 1000], [1000, 4000], [4000, 10000]], acc = [0, 0, 0, 0], lv = [];
  const t0 = performance.now();
  try {
    while (performance.now() - t0 < ms) {
      await new Promise((r) => setTimeout(r, 90));
      an.getFloatFrequencyData(fq); an.getFloatTimeDomainData(td);
      let q = 0; for (const x of td) q += x * x; const db = 10 * Math.log10(q / td.length + 1e-12); lv.push(db);
      const e = B.map(([a, b]) => { let s = 0; for (let i = Math.floor(a / hz); i <= Math.min(fq.length - 1, Math.ceil(b / hz)); i++) s += Math.pow(10, fq[i] / 10); return s; });
      e.forEach((v, i) => { acc[i] += v; });
      onFrame({ db, bands: e, spectrum: fq, p: (performance.now() - t0) / ms });
    }
  } finally { stream.getTracks().forEach((x) => x.stop()); ctx.close().catch(() => {}); }
  const tot = acc.reduce((a, b) => a + b, 0) || 1, share = acc.map((v) => v / tot);
  const avg = lv.reduce((a, b) => a + b, 0) / (lv.length || 1), sd = Math.sqrt(lv.reduce((a, b) => a + (b - avg) ** 2, 0) / (lv.length || 1));
  const peaks = lv.filter((x) => x > avg + 9).length / (lv.length || 1);
  return { share, db: avg, sd, peaks };
}
export function shieldPlan(r) {
  const [lo, lm, mid, hi] = r.share, why = [];
  const quiet = r.db < -58;
  let kind, mix;
  if (quiet) { kind = 'مكان هادي'; mix = { pink: 44, brown: 26 }; }
  else if (r.peaks > .06) { kind = 'دق وأصوات مفاجئة'; mix = { mask: 55, brown: 32 }; why.push('فيه أصوات مفاجئة (طق ودق)، فحطيت «حاجب الأصوات» الكثيف يخفف صدمتها'); }
  else if (lo > .55 && r.sd < 3) { kind = 'طنين ثابت (مكيف/ثلاجة/مكينة)'; mix = { brown: 48, pink: 26 }; why.push('الإزعاج ثابت وثقيل، يختفي تحت ضوضاء بنية أعرض منه'); }
  else if (lo > .5) { kind = 'أصوات ثقيلة (سيارات/شارع/بيس)'; mix = { brown: 60, pink: 20 }; why.push('أغلب الإزعاج ترددات منخفضة، والضوضاء البنية أقوى شي يغطيها'); }
  else if (lm + mid > .55) { kind = 'كلام وأصوات ناس'; mix = { pink: 54, brown: 30 }; why.push('أغلب الإزعاج بنطاق الكلام (٢٥٠–٤٠٠٠ هيرتز)، والوردية مع البنية تغطيه بنعومة'); }
  else if (hi > .3) { kind = 'أصوات حادة (صفير/طيور/حشرات)'; mix = { white: 36, pink: 36 }; why.push('الأصوات الحادة تغطيها ضوضاء بيضاء مخففة بوردية'); }
  else { kind = 'خليط'; mix = { pink: 50, brown: 28, rain: 20 }; why.push('الإزعاج متنوّع، فحطيت خليط ناعم يغطي كل النطاقات'); }
  const loud = Math.max(0, Math.min(1, (r.db + 60) / 35));
  const k = quiet ? 1 : .9 + loud * .35;
  for (const x in mix) mix[x] = Math.min(100, Math.round(mix[x] * k / 5) * 5);
  const vol = Math.round(Math.max(30, Math.min(85, 40 + loud * 45)) / 5) * 5;
  if (quiet) why.unshift('المكان هادي نسبياً 👌 حطيت طبقة ناعمة ثابتة تحميك لو جا صوت مفاجئ (باب، سيارة)');
  why.push('🔊 ارفع صوت الجوال لين ما تسمع الإزعاج بالكاد (تقريباً ' + vol + '٪). لا ترفعه أكثر من اللازم');
  return { title: '🛡️ حاجبك الخاص: ' + kind, mix, live: null, timer: 0, night: false, light: true, why, src: 'shield', kind, vol };
}

/* ---------- ☁️ الذكاء السحابي (اختياري: لما تكون مسجّل) ---------- */
export async function cloud(text, token, ctx) {
  const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 9000);
  try {
    const r = await fetch('/api/rawqan-ai', { method: 'POST', signal: ctl.signal, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ idToken: token, text, hour: ctx.hour }) });
    const d = await r.json().catch(() => null); if (!r.ok || !d || !d.plan) return null; return { ...d.plan, src: 'cloud' };
  } catch (e) { return null; } finally { clearTimeout(tm); }
}
