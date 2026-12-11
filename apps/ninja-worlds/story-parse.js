/* 📖 «احكي قصتك» — القاموس: يقرا قصة الطفل بالعربي ويطلع منها مشاهد (مكان + جو + وقت + حركات)
   - بدون ذكاء اصطناعي ولا إنترنت: كلمات معروفة بس، فالنتيجة دايماً من قطع عوالمنا (آمنة ومرتّبة)
   - نفس الملف يشتغل بالمتصفح وبـnode (للفحص): ما فيه أي شي يعتمد على الصفحة
   الناتج: { scenes: [{ place, world, ico, label, wx, tod, beats: [{ type, text, words }] }], words: [...] } */

/* ---------- تطبيع الحروف: «أ/إ/آ»=ا، «ى»=ي، «ة»=ه، بدون تشكيل ---------- */
export const norm = (s) => String(s || '').replace(/[ً-ْٰـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي');

/* ---------- الأماكن = عوالمنا ---------- */
export const PLACES = {
  street: { world: 'w9', ico: '🛣️', label: 'الشارع', words: ['شارع', 'شوارع', 'طريق', 'الطريق', 'حاره', 'رصيف', 'دوار'] },
  city: { world: 'w8', ico: '🌃', label: 'المدينة', words: ['مدينه', 'عمارات', 'عماره', 'سوق', 'مول', 'برج', 'ابراج'] },
  garden: { world: 'w15', ico: '🌷', label: 'الحديقة', words: ['حديقه', 'حدائق', 'ورد', 'ورود', 'وردة', 'زهور', 'زهره', 'زهرة', 'بستان', 'منتزه', 'وادي', 'شجر', 'اشجار', 'مزرعه'] },
  battle: { world: 'w12', ico: '⚔️', label: 'الميدان', words: ['ميدان', 'معركه', 'حرب', 'جيش', 'ساموراي'] },
  island: { world: 'w2', ico: '🏝️', label: 'الجزيرة', words: ['جزيره', 'جزر'] },
  ship: { world: 'w7', ico: '🚢', label: 'السفينة', words: ['سفينه', 'سفن', 'مركب', 'باخره', 'قارب', 'باخرة'] },
  sea: { world: 'w10', ico: '🐠', label: 'تحت البحر', words: ['بحر', 'شعاب', 'مرجان', 'سمك', 'اسماك', 'سمكه', 'محيط'] },
  snow: { world: 'w11', ico: '🏔️', label: 'الجبل', words: ['جبل', 'جبال', 'قمه', 'قمم'] },
  desert: { world: 'w3', ico: '🏜️', label: 'الصحراء', words: ['صحراء', 'صحرا', 'رمل', 'رمال', 'كثبان', 'البر'] },
  castle: { world: 'w5', ico: '🏰', label: 'القلعة', words: ['قلعه', 'قصر', 'قلاع'] },
  volcano: { world: 'w6', ico: '🌋', label: 'البركان', words: ['بركان', 'حمم', 'براكين'] },
  library: { world: 'w1', ico: '📚', label: 'المكتبة', words: ['مكتبه', 'مدرسه', 'كتب'] },
  cave: { world: 'w14', ico: '🕳️', label: 'النفق', words: ['نفق', 'انفاق', 'كهف', 'مغاره', 'سرداب'] },
  race: { world: 'w13', ico: '🏁', label: 'المسابقة', words: ['مسابقه', 'سباق', 'متسابقين', 'تحدي'] },
  plaza: { world: 'hub', ico: '🌌', label: 'ساحة البوابات', words: ['ساحه', 'بوابه', 'بوابات'] },
};

/* ---------- الحركات (place = تنقلنا لعالم يناسبها لو المكان الحالي ما يناسب) ---------- */
export const ACTIONS = {
  walk: { ico: '🚶', words: ['ذهبت', 'رحت', 'مشيت', 'امشي', 'اروح', 'ذهب', 'راح', 'خرجت', 'طلعت', 'وصلت', 'دخلت', 'مشي', 'رجعت', 'سرت', 'نروح', 'رحنا', 'ذهبنا', 'مشينا'] },
  run: { ico: '🏃', words: ['ركضت', 'اركض', 'ركض', 'جريت', 'اجري', 'ركضنا', 'هربت', 'اسرعت'] },
  look: { ico: '👀', words: ['نظرت', 'طالعت', 'شفت', 'شاهدت', 'رايت', 'لقيت', 'اكتشفت'] },
  sky: { ico: '☁️', words: ['سماء', 'السماء', 'سما', 'السما'] },
  ride: { ico: '🚗', words: ['ركبت', 'اركب', 'ركبنا'] }, /* يتحدد بعدها: سيارة ← سواقة، سفينة ← سفينة */
  drive: { ico: '🚗', place: ['street', 'city'], words: ['سياره', 'سيارتي', 'سيارات', 'سقت', 'اسوق', 'سواقه', 'قدت'] },
  fight: { ico: '⚔️', place: ['battle'], words: ['حاربت', 'احارب', 'حارب', 'قاتلت', 'اقاتل', 'قتال', 'هاجمت', 'اهاجم', 'ضربت', 'اضرب', 'سيف', 'سيوف', 'بالسيف', 'تقاتلنا', 'حاربنا', 'قتلت', 'اقتل', 'هزمت'] },
  jump: { ico: '🤸', words: ['قفزت', 'نطيت', 'اقفز', 'انط', 'قفز', 'نط'] },
  swim: { ico: '🏊', place: ['sea'], words: ['سبحت', 'اسبح', 'غصت', 'اغوص', 'غوص', 'سباحه'] },
  dance: { ico: '💃', words: ['فرحت', 'سعيد', 'سعيده', 'ضحكت', 'رقصت', 'فرح', 'مبسوط', 'انبسطت', 'استانست', 'فرحان'] },
  cheer: { ico: '🏆', words: ['فزت', 'انتصرت', 'نجحت', 'كسبت', 'فوز', 'انتصار'] },
  scared: { ico: '😨', words: ['خفت', 'خايف', 'خوف', 'فزعت', 'مرعب'] },
};
export const WX = {
  rain: { ico: '🌧️', words: ['مطر', 'المطر', 'تمطر', 'امطرت', 'مطرت', 'ممطر', 'امطار', 'يمطر'] },
  cloudy: { ico: '☁️', words: ['غائم', 'غايم', 'غيم', 'غيوم', 'سحاب', 'سحب', 'غيمه'] },
  storm: { ico: '⛈️', words: ['عاصفه', 'رعد', 'برق', 'عواصف'] },
  snow: { ico: '❄️', words: ['ثلج', 'ثلوج', 'يثلج', 'تثلج'] },
  fog: { ico: '🌫️', words: ['ضباب', 'ضبابي'] },
  clear: { ico: '☀️', words: ['شمس', 'مشمس', 'صافي', 'مشمسه'] },
};
export const TOD = {
  night: { ico: '🌙', words: ['ليل', 'الليل', 'ليله', 'بالليل', 'نجوم', 'قمر', 'القمر', 'منتصف'] },
  day: { ico: '🌞', words: ['صباح', 'الصبح', 'صبح', 'الفجر', 'نهار', 'ظهر'] },
  sunset: { ico: '🌇', words: ['غروب', 'المغرب', 'العصر', 'عصر'] },
};
/* كلمات ربط: تبدأ جملة جديدة بالترجمة تحت الشاشة */
const LINK = new Set(['واذا', 'اذا', 'ثم', 'بعدين', 'بعدها', 'وبعدها', 'وبعدين', 'فجاه', 'وفجاه', 'عندما', 'لما', 'ولما', 'وعندما', 'حتي', 'وبعد', 'بعد']);
/* كلمات ما تناسب قصة طفل: ما تنعرض (تنستبدل بنقاط) */
const BAD = ['دم', 'ذبح', 'ذبحت', 'انتحار', 'مخدرات', 'خمر'];

/* فهرس: الكلمة ← { kind, key } */
const IDX = new Map();
const add = (kind, table) => { for (const [key, v] of Object.entries(table)) for (const w of v.words) { const n = norm(w); if (!IDX.has(n)) IDX.set(n, { kind, key }); } };
add('place', PLACES); add('act', ACTIONS); add('wx', WX); add('tod', TOD);

/* نجرب الكلمة كما هي، وبعد شيل البادئات (و، ف، ب، ل، ك، ال، لل) والنهايات الشائعة (ه، ها، ي، نا، ات) */
export function lookup(tok) {
  const t = norm(tok); const cands = [t];
  const strip = (s) => { const out = []; for (const p of ['وال', 'فال', 'بال', 'كال', 'لل', 'ال', 'و', 'ف', 'ب', 'ل', 'ك']) if (s.startsWith(p) && s.length - p.length >= 2) out.push(s.slice(p.length)); return out; };
  for (const a of strip(t)) { cands.push(a); for (const b of strip(a)) cands.push(b); }
  for (const c of [...cands]) for (const suf of ['ها', 'نا', 'ات', 'ه', 'ي']) if (c.endsWith(suf) && c.length - suf.length >= 3) cands.push(c.slice(0, -suf.length));
  for (const c of cands) { const hit = IDX.get(c); if (hit) return hit; }
  return null;
}

/* ---------- القراءة ---------- */
const BEAT_DUR = { walk: 3.4, run: 3, look: 2.8, sky: 3.6, wx: 3, drive: 6, fight: 6, jump: 2.6, swim: 4.5, dance: 3.6, cheer: 2.8, scared: 2.6, arrive: 3.2 };
export const durOf = (b) => BEAT_DUR[b.type] || 3;

export function parseStory(text, { maxScenes = 8 } = {}) {
  let src = String(text || '').slice(0, 900);
  for (const b of BAD) src = src.replace(new RegExp('(^|[^\\u0600-\\u06FF])(' + b + ')(?=$|[^\\u0600-\\u06FF])', 'g'), (m, a, w) => a + '…');
  /* كلمات + مكانها بالنص (عشان الترجمة تطلع بنص الطفل نفسه) */
  const toks = []; const re = /[ء-ٰٟ-ۯa-zA-Z0-9]+|[.,،!؟?؛;:\n]+/g; let m;
  while ((m = re.exec(src))) toks.push({ s: m[0], i: m.index, j: m.index + m[0].length, punct: !/[ء-ٰٟ-ۯa-zA-Z0-9]/.test(m[0]) });
  /* أحداث بالترتيب */
  const ev = [];
  for (let k = 0; k < toks.length; k++) {
    const t = toks[k]; if (t.punct) continue; const h = lookup(t.s); if (!h) continue;
    let e = { ...h, tok: k, word: t.s };
    if (h.kind === 'act' && h.key === 'ride') { /* «ركبت» + وش بعدها (لين ٣ كلمات) */
      let to = null; for (let q = k + 1; q < Math.min(toks.length, k + 4); q++) { const x = !toks[q].punct && lookup(toks[q].s); if (x && (x.kind === 'place' || (x.kind === 'act' && x.key === 'drive'))) { to = x; break; } }
      if (to && to.kind === 'place') continue; /* «ركبت سفينة» ← المكان (السفينة) يكفي */
      e = { kind: 'act', key: 'drive', tok: k, word: t.s };
    }
    if (h.kind === 'act' && h.key === 'sky') { const pv = ev[ev.length - 1]; if (pv && pv.kind === 'act' && pv.key === 'look' && k - pv.tok <= 3) { pv.key = 'sky'; pv.word2 = t.s; continue; } }
    const pv = ev[ev.length - 1];
    if (pv && pv.kind === e.kind && pv.key === e.key && k - pv.tok <= 3) { pv.word2 = t.s; continue; } /* «ركبت السيارة» = حدث واحد */
    ev.push(e);
  }
  /* يغيّر المكان؟ (مكان، أو حركة لها عالم مثل الحرب والسباحة) */
  const moves = (e) => e.kind === 'place' || (e.kind === 'act' && ACTIONS[e.key].place);
  /* جمل للترجمة: نقطع عند الترقيم وكلمات الربط وقبل أي «و/ف + حدث» */
  const evTok = new Set(ev.map((e) => e.tok)); const cut = new Set([0]);
  for (let k = 0; k < toks.length; k++) {
    const t = toks[k], n = norm(t.s);
    if (t.punct) { cut.add(k + 1); continue; }
    if (LINK.has(n)) cut.add(k);
    else if (evTok.has(k) && /^[وف]/.test(n) && k > 0) cut.add(k);
  }
  /* الجملة ما يكون فيها أكثر من «نقلة» وحدة: نقطع قبل الثانية (عند أقرب «و…» قبلها) — للقصص اللي بدون ترقيم */
  { const cs = () => [...cut].sort((a, b) => a - b); let changed = true;
    while (changed) { changed = false; const C = cs();
      for (let x = 0; x < C.length && !changed; x++) { const a = C[x], b = (C[x + 1] ?? toks.length) - 1; const mv = ev.filter((e) => e.tok >= a && e.tok <= b && moves(e));
        if (mv.length < 2) continue; const k2 = mv[1].tok; let q = k2; for (let r = k2; r > Math.max(mv[0].tok, k2 - 5); r--) if (/^[وف]/.test(norm(toks[r].s))) { q = r; break; }
        if (q > a) { cut.add(q); changed = true; } } } }
  const cuts = [...cut].filter((k) => k < toks.length).sort((a, b) => a - b);
  const phrases = cuts.map((a, x) => { const b = (cuts[x + 1] ?? toks.length) - 1; let ti = a, tj = b; while (ti <= tj && toks[ti].punct) ti++; while (tj >= ti && toks[tj].punct) tj--; return ti > tj ? null : { a, b, text: src.slice(toks[ti].i, toks[tj].j).trim(), ev: ev.filter((e) => e.tok >= a && e.tok <= b) }; }).filter(Boolean);

  /* مشاهد: مكان جديد = مشهد جديد. اللي قبل أول مكان يروح لأول مشهد */
  const scenes = []; let cur = null, tod = null, pending = [], startTod = null;
  const pick = (p) => ({ world: PLACES[p].world, ico: PLACES[p].ico, label: PLACES[p].label });
  const newScene = (place, e) => { cur = { place, ...pick(place), wx: null, tod, beats: [{ type: 'arrive', text: '', words: e && e.kind === 'place' ? [e.word, e.word2].filter(Boolean) : [] }] }; scenes.push(cur); if (pending.length) { cur.beats.push(...pending); pending = []; } return cur; };
  const needs = (e) => { if (e.kind === 'place') return !cur || cur.place !== e.key ? e.key : null; const A = e.kind === 'act' && ACTIONS[e.key]; return A && A.place && (!cur || !A.place.includes(cur.place)) ? A.place[0] : null; };
  for (const ph of phrases) {
    if (scenes.length >= maxScenes) break;
    let text = ph.text;
    const take = () => { const t = text; text = ''; return t; };
    const push = (b) => { (cur ? cur.beats : pending).push(b); return b; };
    if (!ph.ev.length) { const tgt = cur ? cur.beats : pending; const last = tgt[tgt.length - 1]; if (last) last.text = (last.text ? last.text + ' ' : '') + ph.text; else pending.push({ type: 'arrive', text: ph.text, words: [] }); continue; }
    /* لو الجملة تنقلنا لمكان جديد: ننتقل أول، وكل حركاتها تصير هناك («ورحت إلى الحديقة» = تمشي بالحديقة) */
    const mv = ph.ev.find((e) => needs(e));
    if (mv && scenes.length < maxScenes) { const pending0 = pending.length; newScene(needs(mv), mv); const ar = cur.beats[0]; if (!pending0) ar.text = take(); }
    for (const e of ph.ev) {
      const w = [e.word, e.word2].filter(Boolean);
      if (e.kind === 'tod') { tod = e.key; if (cur) { if (!cur.beats.some((b) => !['arrive', 'tod', 'wx', 'walk'].includes(b.type))) cur.tod = e.key; } else startTod = e.key; push({ type: 'tod', tod: e.key, text: take(), words: w }); continue; }
      if (e.kind === 'wx') { push({ type: 'wx', wx: e.key, text: take(), words: w }); continue; }
      const to = needs(e);
      if (to && scenes.length < maxScenes) { newScene(to, e); cur.beats[0].text = take(); if (e.kind === 'place') continue; }
      if (e.kind === 'place') { if (cur && cur.beats[0].words.length === 0) cur.beats[0].words = w; else if (text) push({ type: 'arrive', text: take(), words: w }); continue; }
      push({ type: e.key, text: take(), words: w });
    }
    if (text) { const tgt = cur ? cur.beats : pending; const last = tgt[tgt.length - 1]; if (last) last.text = (last.text ? last.text + ' ' : '') + text; }
  }
  if (!scenes.length && pending.some((b) => b.type !== 'arrive' || b.words.length)) newScene('garden'); /* حركات بدون مكان ← الحديقة */
  /* الجو: أول ذكر للمطر يصير «غائم» لو المطر ينذكر مرة ثانية بعده (لحظة «وإذا هي تمطر») */
  for (const s of scenes) {
    if (startTod && !s.tod) s.tod = startTod;
    const w = s.beats.filter((b) => b.type === 'wx'); if (!w.length) continue;
    const rainy = (x) => x === 'rain' || x === 'storm';
    const lastRain = [...w].reverse().find((b) => rainy(b.wx));
    s.wx = w[0].wx; if (rainy(s.wx) && lastRain && lastRain !== w[0]) s.wx = 'cloudy';
    let now = s.wx; for (const b of w) { if (b === w[0]) { b.quiet = true; continue; } if (b.wx === 'cloudy' && rainy(now)) { b.quiet = true; continue; } b.quiet = b.wx === now; if (!b.quiet) now = b.wx; }
  }
  for (const s of scenes) {
    /* نفس الحركة ورا بعض = وحدة (النص ينضم) */
    s.beats = s.beats.reduce((o, b) => { const l = o[o.length - 1]; if (l && l.type === b.type && b.type !== 'wx' && b.type !== 'tod') { if (b.text) l.text = l.text ? l.text + ' ' + b.text : b.text; l.words.push(...b.words); } else o.push(b); return o; }, []);
    /* الوقت اللي بأول المشهد ينطبق من البداية (بدون تغيير بالنص) */
    for (const b of s.beats) if (b.type === 'tod') b.quiet = b.tod === s.tod;
    /* لقطة البداية تعرض أول جملة لو ما لها نص */
    const t = s.beats.find((b) => b.text); if (!s.beats[0].text && t && t !== s.beats[0] && s.beats.indexOf(t) <= 2) { s.beats[0].text = t.text; t.text = ''; }
    /* مشهد بدون حركة: نخلي البطل يتمشى شوي */
    if (!s.beats.some((b) => !['arrive', 'tod', 'wx'].includes(b.type) || (b.type === 'wx' && !b.quiet))) s.beats.push({ type: 'walk', text: '', words: [] });
  }
  const words = ev.map((e) => [e.word, e.word2]).flat().filter(Boolean);
  return { scenes: scenes.slice(0, maxScenes), words, phrases: phrases.length };
}

/* نص قصير يوصف المشاهد (للمعاينة تحت مربع الكتابة) */
export const preview = (r) => r.scenes.map((s) => s.ico + ' ' + s.label + (s.wx && s.wx !== 'clear' ? ' ' + WX[s.wx].ico : '') + (s.tod === 'night' ? ' 🌙' : '')).join('  ←  ');

/* أمثلة جاهزة */
export const EXAMPLES = [
  { ico: '🌧️', name: 'يوم المطر', text: 'ذهبت ذلك اليوم والجو غائم، ونظرت إلى السماء وإذا هي تمطر. مشيت في الشارع وركبت السيارة، ورحت إلى الحديقة. وفجأة صرت أحارب مجموعة من الأشخاص بالسيوف! بعدها ركبت سفينة ووصلت إلى جزيرة، وفرحت كثير.' },
  { ico: '🐠', name: 'مغامرة البحر', text: 'في الصباح رحت إلى البحر وغصت تحت الماء وشفت السمك والمرجان. بعدين طلعت وركبت قارب، وبالليل وصلت إلى جزيرة وفرحت.' },
  { ico: '❄️', name: 'ليلة الثلج', text: 'بالليل طلعت إلى الجبل والثلج ينزل. ركضت وقفزت فوق الصخور، وبعدها دخلت نفق مظلم وخفت شوي، بس طلعت ووصلت القلعة وفزت!' },
];
