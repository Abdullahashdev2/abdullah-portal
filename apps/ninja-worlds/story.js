/* 📖 «احكي قصتك» — المخرج (المرحلة ٥٨، نموذج أول)
   الطفل يكتب قصة ← القاموس (story-parse.js) يطلع مشاهد ← هنا نمثّلها بعوالمنا الحقيقية:
   - كل مشهد = عالم (الشارع، الحديقة، الميدان، السفينة…) + جو + وقت
   - كل «حركة» = البطل يتحرّك فعلاً (نفس التحكم حق الدروس G.demo) + لقطة كاميرا تناسبها
   - جملة الطفل نفسها تطلع تحت الشاشة، والكلمات اللي فهمناها تلمع
   - ⏸️ يوقف كل شي (الحركة والأصوات والراوي)، و✕ يرجعك لمربع الكتابة
   - ما يغيّر تقدّمك باللعبة (persist موقوف وقت القصة) ولا يحفظ الطقس اللي تختاره القصة */
import { parseStory, preview, EXAMPLES, PLACES, ACTIONS, WX, TOD, durOf } from './story-parse.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const ease = (dt, k) => 1 - Math.exp(-dt * k);

/* مكان البداية لبعض العوالم (الباقي: مكان البداية حق العالم) */
const SPOT = {
  w15: { p: [3.6, 11.9, 185.5], yaw: Math.atan2(-3.6, 6.5) }, /* 🌷 على طريق شجرة الفصول (0,192) بعد ما تزهر */
  w7: { p: [-13.5, 0.2, 100], yaw: Math.PI, r: 4.2, h: 1.9 }, /* 🚢 على حافة السطح والبحر جنبه (بين الحاويات كان مظلم ومغطّى) */
};

const CSS = `
body.story-mode #title{display:none!important}
body.st-film>:not(#gl):not(#story):not(#uw):not(#fade):not(#loader){display:none!important}
#story{position:fixed;inset:0;pointer-events:none;z-index:60;font-family:inherit;color:#fff;direction:rtl}
#story button,#story a,#story textarea,#story input,#story details{pointer-events:auto}
.st-panel{position:absolute;inset-inline:0;margin:auto;top:50%;transform:translateY(-50%);width:min(580px,calc(100vw - 32px));max-height:calc(100vh - 24px);overflow:auto;box-sizing:border-box;padding:16px 18px;border-radius:22px;background:rgba(12,14,28,.78);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.14);box-shadow:0 20px 60px rgba(0,0,0,.5);pointer-events:auto}
.st-head{display:flex;align-items:center;justify-content:space-between;gap:10px}.st-head b{font-size:22px}
.st-x{color:#cbd5e1;text-decoration:none;font-size:14px;border:1px solid rgba(255,255,255,.2);border-radius:999px;padding:6px 12px}
.st-hint{margin:6px 0 10px;color:#cbd5e1;font-size:14px}
#stText{width:100%;box-sizing:border-box;min-height:96px;resize:vertical;border-radius:14px;border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.35);color:#fff;font:inherit;font-size:17px;line-height:1.7;padding:10px 12px;outline:none}
#stText:focus{border-color:#fcd34d}
.st-prev{min-height:24px;margin:8px 0;font-size:15px;color:#fde68a;line-height:1.6}
.st-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:8px 0}.st-row>span{color:#94a3b8;font-size:13px}
.st-chip{border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.07);color:#fff;border-radius:999px;padding:6px 12px;font:inherit;font-size:14px;cursor:pointer}
.st-dict summary{cursor:pointer;color:#93c5fd;font-size:14px;margin:4px 0}.st-dict div{font-size:13px;color:#cbd5e1;line-height:1.9}.st-dict i{font-style:normal;color:#fde68a}
.st-go{justify-content:space-between;margin-top:12px}.st-tts{font-size:14px;color:#cbd5e1;display:flex;align-items:center;gap:6px}
.st-btn{border:0;border-radius:999px;padding:12px 26px;font:inherit;font-size:18px;font-weight:900;color:#1a1200;background:linear-gradient(180deg,#ffe08a,#f59e0b);box-shadow:0 8px 30px rgba(245,158,11,.45);cursor:pointer}
.st-msg{margin:6px 0 0;color:#fca5a5;font-size:14px;min-height:1em}
#stCard{position:absolute;inset:0;background:#000;opacity:0;transition:opacity .3s;pointer-events:none}#stCard.on{opacity:1}
#stChap{position:absolute;top:66px;inset-inline:0;margin:auto;width:fit-content;max-width:86vw;display:flex;align-items:center;gap:8px;padding:5px 16px 5px 12px;border-radius:999px;background:rgba(0,0,0,.42);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);border:1px solid rgba(253,224,138,.35);font-size:15px;white-space:nowrap;opacity:0;transform:translateY(-8px);transition:opacity .5s,transform .5s;pointer-events:none}
#stChap.on{opacity:1;transform:none}#stChap .n{color:#fcd34d;font-weight:900}#stChap .ic{font-size:19px;line-height:1}#stChap .t{font-weight:800}#stChap i{width:1px;height:14px;background:rgba(255,255,255,.3)}
#stSub{position:absolute;inset-inline:0;bottom:22px;margin:auto;width:fit-content;max-width:min(860px,88vw);padding:10px 18px;border-radius:16px;background:rgba(0,0,0,.55);font-size:21px;line-height:1.7;text-align:center;text-shadow:0 2px 6px rgba(0,0,0,.6);opacity:0;transform:translateY(8px);transition:opacity .35s,transform .35s}
#stSub.on{opacity:1;transform:none}#stSub b{color:#fde68a}
#stTop{position:absolute;top:12px;inset-inline:12px;display:flex;align-items:center;gap:10px;opacity:0;transition:opacity .3s}#stTop.on{opacity:1}
.st-rb{width:42px;height:42px;border-radius:50%;border:1px solid rgba(255,255,255,.25);background:rgba(0,0,0,.45);color:#fff;font-size:18px;cursor:pointer;flex:none}
#stDots{display:flex;gap:6px;flex-wrap:wrap;margin-inline-start:auto;font-size:18px}#stDots span{opacity:.4;transition:opacity .3s,transform .3s}#stDots span.on{opacity:1;transform:scale(1.25)}#stDots span.done{opacity:.75}
#stHold,#stEnd{position:absolute;inset:0;display:none;align-items:center;justify-content:center;background:rgba(5,6,12,.55)}
#stHold.on,#stEnd.on{display:flex}
.st-box{text-align:center;padding:20px 24px;border-radius:22px;background:rgba(12,14,28,.82);border:1px solid rgba(255,255,255,.14);pointer-events:auto}
.st-box h2{margin:0 0 6px;font-size:28px}.st-box p{margin:0 0 14px;color:#cbd5e1}
.st-box .st-row{justify-content:center}
@media (max-height:520px){.st-panel{padding:10px 14px;top:12px;transform:none}.st-head b{font-size:18px}.st-hint{margin:2px 0 6px;font-size:13px}#stText{min-height:70px;font-size:15px;line-height:1.55}.st-prev{margin:4px 0;font-size:13px}.st-row{margin:5px 0}.st-btn{padding:9px 20px;font-size:16px}#stSub{font-size:16px;bottom:10px;padding:6px 14px}#stChap{top:58px;font-size:14px}.st-rb{width:36px;height:36px;font-size:15px}}
`;

export function initStory(A) {
  const { G, THREE, $ } = A; const V = THREE.Vector3;
  window.__storyOn = true; G.storyOn = true;
  const keepWx = { wx: A.weather.wx, tod: A.weather.tod };
  document.body.classList.add('story-mode', 'st-film');
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);

  /* ---------------- الواجهة ---------------- */
  const dict = (title, tbl, fmt) => '<p><i>' + title + '</i> ' + Object.values(tbl).map(fmt).join(' · ') + '</p>';
  const ui = document.createElement('div'); ui.id = 'story';
  ui.innerHTML = `
  <div id="stEdit" class="st-panel" role="dialog" aria-label="احكي قصتك">
    <div class="st-head"><b>📖 احكي قصتك</b><a class="st-x" href="./">↩️ اللعبة</a></div>
    <p class="st-hint">اكتب قصتك بأي كلام، وأنا أمثّلها لك بعوالمنا 🎬</p>
    <textarea id="stText" maxlength="900" rows="4" placeholder="مثلاً: رحت للبحر وغصت تحت الماء، وبعدين ركبت سفينة ووصلت جزيرة وفرحت…"></textarea>
    <div id="stPrev" class="st-prev" aria-live="polite"></div>
    <div class="st-row"><span>جرّب:</span>${EXAMPLES.map((e, i) => `<button class="st-chip" data-ex="${i}" type="button">${e.ico} ${esc(e.name)}</button>`).join('')}</div>
    <details class="st-dict"><summary>🔤 الكلمات اللي أفهمها</summary><div>
      ${dict('الأماكن:', PLACES, (p) => p.ico + ' ' + esc(p.words[0]))}
      ${dict('الحركات:', ACTIONS, (a) => a.ico + ' ' + esc(a.words[0]))}
      ${dict('الجو:', WX, (w) => w.ico + ' ' + esc(w.words[0]))}
      ${dict('الوقت:', TOD, (t) => t.ico + ' ' + esc(t.words[0]))}
    </div></details>
    <div class="st-row st-go"><label class="st-tts"><input type="checkbox" id="stTts"> 🗣️ <span id="stTtsL">اقرأها بصوت</span></label><button id="stPlay" class="st-btn" type="button">▶️ شغّل قصتي</button></div>
    <p id="stMsg" class="st-msg" role="status"></p>
  </div>
  <div id="stCard"></div>
  <div id="stChap" aria-live="polite"><span class="n"></span><i></i><span class="ic"></span><span class="t"></span></div>
  <div id="stTop"><button class="st-rb" id="stPauseB" type="button" aria-label="إيقاف">⏸️</button><button class="st-rb" id="stStop" type="button" aria-label="رجوع للكتابة">✕</button><div id="stDots"></div></div>
  <div id="stSub" aria-live="polite"></div>
  <div id="stHold"><div class="st-box"><h2>⏸️ موقّف</h2><div class="st-row"><button class="st-btn" id="stResume" type="button">▶️ كمّل</button><button class="st-chip" id="stStop2" type="button">✏️ رجوع للكتابة</button></div></div></div>
  <div id="stEnd"><div class="st-box"><h2>✨ النهاية</h2><p>قصتك صارت فيلم!</p><div class="st-row"><button class="st-btn" id="stAgain" type="button">🔁 شوفها مرة ثانية</button><button class="st-chip" id="stEditB" type="button">✏️ عدّل قصتك</button><button class="st-chip" id="stFree" type="button">🎮 العب بهالعالم</button></div></div></div>`;
  document.body.appendChild(ui);
  const q = (s) => ui.querySelector(s), txt = q('#stText');
  /* الكتابة ما تحرّك البطل (WASD/المسافة/Esc تبع اللعبة) */
  for (const ev of ['keydown', 'keyup', 'keypress']) txt.addEventListener(ev, (e) => e.stopPropagation());
  try { txt.value = localStorage.getItem('nw_story') || ''; } catch (e) {}
  const msg = (t) => { q('#stMsg').textContent = t || ''; };
  let pvT = 0; const showPrev = () => { const r = parseStory(txt.value); q('#stPrev').textContent = txt.value.trim() ? (r.scenes.length ? '🎬 ' + preview(r) : '🤔 ما لقيت كلمات أعرفها بعد — افتح «الكلمات اللي أفهمها» تحت') : ''; };
  txt.addEventListener('input', () => { clearTimeout(pvT); pvT = setTimeout(showPrev, 160); try { localStorage.setItem('nw_story', txt.value); } catch (e) {} msg(''); });
  ui.querySelectorAll('[data-ex]').forEach((b) => (b.onclick = () => { txt.value = EXAMPLES[+b.dataset.ex].text; txt.dispatchEvent(new Event('input')); showPrev(); }));
  showPrev();

  /* 🗣️ الراوي: صوت عربي من الجهاز (لو موجود) */
  const tts = q('#stTts'); let voice = null;
  const pickVoice = () => { try { voice = speechSynthesis.getVoices().find((v) => /^ar/i.test(v.lang)) || null; } catch (e) { voice = null; } tts.disabled = !voice; q('#stTtsL').textContent = voice ? 'اقرأها بصوت' : 'اقرأها بصوت (ما فيه صوت عربي بجهازك)'; if (!voice) tts.checked = false; };
  try { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; } catch (e) { tts.disabled = true; }
  let speaking = false;
  const speak = (t) => { if (!tts.checked || !voice || !t) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.voice = voice; u.lang = voice.lang; u.rate = 0.95; speaking = true; u.onend = u.onerror = () => { speaking = false; }; speechSynthesis.speak(u); } catch (e) { speaking = false; } };
  const hush = () => { try { speechSynthesis.cancel(); } catch (e) {} speaking = false; };

  /* ---------------- الفيلم ---------------- */
  let film = null; /* { scenes, si, bi, bt, phase: card|beats|end, ct, loaded } */
  const P = () => A.player;
  const sub = (text, words) => { const el = q('#stSub'); if (!text) return; let h = esc(text); for (const w of [...new Set(words || [])].sort((a, b) => b.length - a.length)) h = h.replace(new RegExp(reEsc(esc(w)), 'g'), '<b>$&</b>'); el.innerHTML = h; el.classList.add('on'); };
  const subOff = () => q('#stSub').classList.remove('on');
  const dots = () => { q('#stDots').innerHTML = film.scenes.map((s, i) => `<span class="${i === film.si ? 'on' : i < film.si ? 'done' : ''}" title="${esc(s.label)}">${s.ico}</span>`).join(''); };
  /* 🎬 بين المشاهد: غمضة سودا قصيرة (تغطي تحميل العالم) وبعدها اسم المشهد صغير فوق والفيلم شغّال — ما فيه صفحة توقف القصة */
  const card = () => q('#stCard').classList.add('on');
  const chap = (s, i) => { const c = q('#stChap'); c.querySelector('.n').textContent = (i + 1).toLocaleString('ar-EG'); c.querySelector('.ic').textContent = s.ico; c.querySelector('.t').textContent = s.label; c.classList.add('on'); film.chapT = 2.8; };
  const free = () => { const p = P(); if (!p) return; p.emote = null; p.lookUp = false; G.demo = null; };

  function play(text) {
    const r = parseStory(text);
    if (!r.scenes.length) { msg('🤔 ما لقيت كلمات أعرفها — جرّب كلمات مثل: مطر، شارع، سيارة، حديقة، سفينة، جزيرة، بحر، ثلج، ليل'); return; }
    q('#stEdit').style.display = 'none'; msg(''); hush();
    if (!A.started) A.start();
    film = { scenes: r.scenes, si: -1 }; q('#stTop').classList.add('on'); q('#stEnd').classList.remove('on');
    nextScene();
  }
  function nextScene() {
    free(); subOff(); hush();
    film.si++; if (film.si >= film.scenes.length) return theEnd();
    const s = film.scenes[film.si]; Object.assign(film, { phase: 'card', ct: 0, loaded: false, bi: -1, bt: 0 }); card(); dots(); if (film.si > 0 && A.sfx.whoosh) A.sfx.whoosh(0.55); /* 🎬 وووش مع القطع */
  }
  const STILL = { look: 1, sky: 1, dance: 1, cheer: 1, scared: 1 };
  const DIM = { w7: { tod: 'day', wx: 'cloudy' } }; /* 🚢 سفينة العاصفة ليلية ومظلمة: بالقصة نهار غائم إلا لو الطفل كتب «بالليل/مطر» */
  function loadScene(s) {
    let w = s.world; if (!A.allowed(w)) w = ['w2', 'w15', 'hub'].find((x) => A.allowed(x)) || 'hub'; /* 🔒 عالم مقفل ← عالم مفتوح */
    const dm = DIM[w] || {}; A.weather.wx = s.wx || dm.wx || 'auto'; A.weather.tod = s.tod || dm.tod || 'auto';
    A.load(w);
    const L = A.level, p = P();
    A.enemies.clear(); /* القصة: بدون حراس يكشفونك (الحرب من جيش الميدان نفسه) */
    if (A.cars) { for (const c of A.cars.list) c.g.removeFromParent(); A.cars.list = []; } /* السيارات (الواقفة والزحمة) تبعد عن طريقنا — «ركبت السيارة» تجيب سيارة خاصة بالقصة */
    if (w === 'w15' && L.w15) { /* 🌷 الحديقة = الوادي وهو مزهر */
      const X = L.w15; try { X.takeLantern(); for (const k of ['rain', 'sun', 'frost', 'wind']) { X.W.got[k] = true; const r = X.tree.buds[k]; r.k = 1; r.set(1, 0, 1); } } catch (e) {}
    }
    const sp = SPOT[w]; if (sp) p.spawn(new V(...sp.p), sp.yaw);
    p.hp = p.maxHp; p.inv = 2; A.cam.yaw = p.yaw; rig.cut = true; film.heading = p.yaw;
  }
  function theEnd() {
    film.phase = 'end'; subOff(); free(); q('#stChap').classList.remove('on'); if (A.sfx.sting) A.sfx.sting('win', 0.7); /* 🎻 موسيقى النهاية */ const p = P(); if (p) p.emote = 'dance'; rig.mode = 'orbit';
    q('#stEnd').classList.add('on'); q('#stDots').querySelectorAll('span').forEach((x) => (x.className = 'done'));
  }
  function stop() { /* ✕ رجوع للكتابة: العالم يبقى وراك والكاميرا تلف حول البطل */
    film = null; free(); subOff(); hush(); A.setPaused(false); q('#stHold').classList.remove('on'); q('#stEnd').classList.remove('on'); q('#stTop').classList.remove('on'); q('#stCard').classList.remove('on'); q('#stChap').classList.remove('on');
    q('#stEdit').style.display = ''; rig.mode = 'orbit'; showPrev();
  }
  function playHere() { /* 🎮 تكمل لعب عادي بنفس العالم */
    film = null; free(); subOff(); hush(); q('#stEnd').classList.remove('on'); q('#stTop').classList.remove('on');
    window.__storyOn = false; G.storyOn = false; G.storyCam = null; G.storyTick = null; G.storyPause = null;
    document.body.classList.remove('st-film', 'story-mode'); ui.remove();
    A.weather.wx = keepWx.wx; A.weather.tod = keepWx.tod; const id = A.worldId; A.load(id);
    $('#hudWrap').classList.add('on'); if (matchMedia('(pointer: coarse)').matches) $('#touch').classList.add('on');
    try { history.replaceState(null, '', location.pathname); } catch (e) {}
  }
  q('#stPlay').onclick = () => play(txt.value);
  q('#stStop').onclick = q('#stStop2').onclick = q('#stEditB').onclick = stop;
  q('#stAgain').onclick = () => play(txt.value);
  q('#stFree').onclick = playHere;
  q('#stPauseB').onclick = () => G.storyPause(true);
  q('#stResume').onclick = () => G.storyPause(false);
  G.storyPause = (v) => { if (!film || film.phase === 'end') return; const on = v ?? !A.paused; A.setPaused(on); q('#stHold').classList.toggle('on', on); if (!on && film.speakText) speak(film.speakText); };

  /* ---------------- الحركات (كل وحدة: بداية + كل فريم) ---------------- */
  const beatDur = (b) => { if ((b.type === 'wx' || b.type === 'tod') && b.quiet && !b.text) return 0; return Math.max(durOf(b), b.text ? 1.6 + b.text.length * 0.07 : 0); };
  /* ضغطة كل فترة (بالثواني الحقيقية): تنحسب هنا مرة، وتنقرا مرة وحدة من التحكم بالفريم الجاي */
  const every = (key, period, from = 0.2) => { if (film.bt < from) return false; if (film[key] == null || film.bt - film[key] >= period) { film[key] = film.bt; return true; } return false; };
  const once = (o) => () => { const r = { ...o, ...(film && film.fire) }; if (film) film.fire = null; return r; };
  function enter(b) {
    free(); const p = P(); film.heading = p.yaw; A.cam.yaw = p.yaw; film.car = null; film.speakText = b.text || ''; film._a = film._j = null; film.fire = null;
    if (b.text) { sub(b.text, b.words); speak(b.text); }
    if (p.driving && b.type !== 'drive') A.cars.exit(p);
    film.wet = p.state === 'swim' && !!STILL[b.type]; /* 🤿 بالماء: «شفت/طالعت» يكمل سباحة تحت الماء والكاميرا معه */
    if (film.wet) { rig.mode = 'swim'; if (b.type === 'dance' || b.type === 'cheer') p.emote = null; return; }
    switch (b.type) {
      case 'arrive': { const sp = SPOT[A.level.cfg.id] || {}; rig.mode = 'orbit'; rig.r = sp.r || 7.5; rig.h = sp.h || 2.8; rig.spd = 0.22; rig.ang = p.yaw + Math.PI * 0.8; break; }
      case 'walk': rig.mode = 'track'; break;
      case 'run': rig.mode = 'trackFar'; break;
      case 'look': rig.mode = 'face'; break;
      case 'sky': p.lookUp = true; rig.mode = 'sky'; break;
      case 'wx': if (!b.quiet) { A.weather.wx = b.wx; A.applyWeather(); if (b.wx === 'storm') G.shake(0.3); } p.lookUp = true; rig.mode = 'sky'; break;
      case 'tod': if (!b.quiet) { A.weather.tod = b.tod; A.applyWeather(); } rig.mode = 'orbit'; rig.r = 11; rig.h = 4.5; rig.spd = 0.15; rig.ang = p.yaw + Math.PI; break;
      case 'drive': rig.mode = 'chase'; if (!p.driving) { const y = p.yaw; film.car = A.cars.spawn({ x: p.pos.x + Math.sin(y) * 3.4, y: p.pos.y, z: p.pos.z + Math.cos(y) * 3.4, yaw: y, kind: 'sport', color: 0xdc2626, free: true }); film.car.story = true; rig.mode = 'track'; } break;
      case 'fight': rig.mode = 'orbit'; rig.r = 6.5; rig.h = 2.6; rig.spd = 0.35; rig.ang = p.yaw + Math.PI * 0.7; break;
      case 'jump': rig.mode = 'side'; break;
      case 'swim': rig.mode = 'swim'; break;
      case 'dance': p.emote = 'dance'; rig.mode = 'face'; break;
      case 'cheer': p.emote = 'cheer'; rig.mode = 'face'; if (!(A.sfx.sting && A.sfx.sting('lvl', 0.6))) A.sfx.win && A.sfx.win(); G.sparks && G.sparks.emit(p.pos.clone().add(new V(0, 2.2, 0)), { color: 0xfde68a, count: 40, speed: 5, up: 4, life: 1.2, size: 0.35, grav: 4 }); break;
      case 'scared': rig.mode = 'faceClose'; G.shake(0.35); break;
      default: rig.mode = 'orbit';
    }
  }
  function during(b, bt, dt) {
    const p = P();
    if (film.wet) { if (p.state === 'swim' && every('_j', 1.3, 0.3)) film.fire = { rollP: true }; G.demo = once({ iy: 0.45 }); return; }
    switch (b.type) {
      case 'walk': G.demo = () => ({ iy: 0.42 }); break;
      case 'run': G.demo = () => ({ iy: 1 }); break;
      case 'swim': if (p.state === 'swim' && every('_j', 1.3, 0.3)) film.fire = { rollP: true }; G.demo = once({ iy: 0.7 }); break; /* بالماء: تدحرج = يغطس */
      case 'jump': if (every('_j', 1.1, 0.25)) film.fire = { jumpP: true }; G.demo = once({ iy: 0.55 }); break;
      case 'fight': A.cam.yaw += dt * 0.55; if (every('_a', 0.42)) film.fire = { atkP: true }; G.demo = once({ iy: 0.35 }); break;
      case 'drive':
        if (film.car && !p.driving) { if (bt < 0.9) G.demo = () => ({ iy: 0.42 }); else { G.demo = null; A.cars.enter(film.car, p); rig.mode = 'chase'; } }
        else if (p.driving) G.demo = () => ({ iy: 0.7 });
        break;
    }
  }

  /* ---------------- الكاميرا ---------------- */
  const rig = { pos: new V(), look: new V(), mode: 'orbit', r: 7.5, h: 2.8, spd: 0.2, ang: 0, cut: true };
  const ray = new THREE.Raycaster(), _t = new V(), _w = new V(), _l = new V(), _d = new V();
  G.storyCam = (dt, camera, cam) => {
    if (!A.started || !A.level || !P()) return false;
    const p = P(), car = p.driving, base = car ? car.pos : p.pos, yaw = car ? car.yaw : p.yaw;
    const f = new V(Math.sin(yaw), 0, Math.cos(yaw)), left = new V(f.z, 0, -f.x), up = new V(0, 1, 0);
    const tgt = _t.copy(base).add(new V(0, 1.3, 0)); const want = _w, look = _l;
    switch (rig.mode) {
      case 'track': want.copy(tgt).addScaledVector(f, -4.2).addScaledVector(left, 1.7).addScaledVector(up, 0.8); look.copy(tgt).addScaledVector(f, 2.2); break; /* من ورا وجنب: نشوف وين رايح */
      case 'trackFar': want.copy(tgt).addScaledVector(f, -5.6).addScaledVector(left, 2.4).addScaledVector(up, 1.6); look.copy(tgt).addScaledVector(f, 3); break; /* من ورا وأبعد: الطريق اللي جاي منه فاضي (ما تدخل الكاميرا بجبل) */
      case 'swim': want.copy(base).addScaledVector(f, -3.6).addScaledVector(left, 1.2).addScaledVector(up, 0.9); look.copy(base).addScaledVector(f, 2).addScaledVector(up, 0.3); break;
      case 'face': rig.ang += dt * 0.12; want.copy(tgt).addScaledVector(f, 2.7 * Math.cos(rig.ang * 0.3)).addScaledVector(left, 0.9 + 0.6 * Math.sin(rig.ang * 0.3)).addScaledVector(up, 0.35); look.copy(base).add(new V(0, 1.45, 0)); break;
      case 'faceClose': want.copy(tgt).addScaledVector(f, 1.9).addScaledVector(left, 0.5).addScaledVector(up, 0.3); look.copy(base).add(new V(0, 1.5, 0)); break;
      case 'sky': want.copy(base).addScaledVector(f, -3.3).addScaledVector(left, 1.5).addScaledVector(up, 0.55); look.copy(base).addScaledVector(up, 3.2).addScaledVector(f, 6); break; /* من ورا وتحت: البطل يطالع والسما فوقه */
      case 'side': want.copy(tgt).addScaledVector(f, -4.5).addScaledVector(left, 3).addScaledVector(up, 1.2); look.copy(tgt).addScaledVector(f, 1.5); break;
      case 'chase': want.copy(base).addScaledVector(f, -7).addScaledVector(up, 2.5).addScaledVector(left, 1.2); look.copy(base).addScaledVector(f, 6).addScaledVector(up, 1); break;
      default: /* orbit */ rig.ang += dt * rig.spd; want.copy(tgt).add(new V(Math.sin(rig.ang) * rig.r, rig.h, Math.cos(rig.ang) * rig.r)); look.copy(tgt).add(new V(0, 0.2, 0));
    }
    /* ما تدخل الكاميرا بالجدران: شعاع من البطل للكاميرا */
    const L = A.level; if (L.camMeshes && L.camMeshes.length) { _d.copy(want).sub(tgt); const len = _d.length(); if (len > 0.01) { _d.divideScalar(len); ray.set(tgt, _d); ray.far = len; const h = ray.intersectObjects(L.camMeshes, false)[0]; if (h) want.copy(tgt).addScaledVector(_d, Math.max(1.1, h.distance - 0.35)); } }
    if (L.terrain) { const th = L.terrain.h(want.x, want.z) + 0.5; if (want.y < th) want.y = th; }
    if (rig.cut) { rig.pos.copy(want); rig.look.copy(look); rig.cut = false; }
    else { rig.pos.lerp(want, ease(dt, rig.mode === 'chase' ? 12 : 2.4)); rig.look.lerp(look, ease(dt, rig.mode === 'chase' ? 12 : 4)); }
    camera.position.copy(rig.pos); camera.lookAt(rig.look); cam.roof = false;
    return true;
  };

  window.__story = { rig, get film() { return film; } }; /* 🧪 للفحص */
  /* ---------------- كل فريم ---------------- */
  G.storyTick = (dt) => {
    const p = P(); if (p && film) { p.inv = Math.max(p.inv || 0, 2); p.hp = p.maxHp; /* ٢ مو ١: تحت ١٫١٥ البطل يرمش (player.js) */ }
    if (!film) return;
    if (film.phase === 'card') {
      film.ct += dt;
      if (!film.loaded && film.ct > 0.32) { film.loaded = true; loadScene(film.scenes[film.si]); return; } /* الشاشة سودا خلاص: نحمّل العالم */
      if (film.loaded && film.ct > 0.42) { q('#stCard').classList.remove('on'); film.phase = 'beats'; film.bi = -1; chap(film.scenes[film.si], film.si); nextBeat(); }
      return;
    }
    if (film.phase !== 'beats') return;
    if (film.chapT > 0) { film.chapT -= dt; if (film.chapT <= 0) q('#stChap').classList.remove('on'); }
    const s = film.scenes[film.si], b = s.beats[film.bi]; film.bt += dt;
    during(b, film.bt, dt);
    const d = film.dur; if (film.bt >= d && !(speaking && film.bt < d + 8)) nextBeat();
  };
  function nextBeat() {
    const s = film.scenes[film.si];
    do { film.bi++; } while (film.bi < s.beats.length && beatDur(s.beats[film.bi]) === 0); /* جو/وقت «هادي» بدون نص = انطبق من بداية المشهد */
    if (film.bi >= s.beats.length) return nextScene();
    const b = s.beats[film.bi]; film.bt = 0; film.dur = beatDur(b); enter(b);
  }
}
