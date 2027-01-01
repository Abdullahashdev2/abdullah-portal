/* 🌙 روقان ٢: الواجهة والتشغيل
   ✦ الآن: اسأل بكلامك (عقل على الجوال + ذكاء سحابي اختياري) · لحظات بضغطة · اقتراحات حسب وقتك
   ✦ مشاهد: ١٠ مشاهد حيّة للشاشة (WebGL) · أجواء صوتية جاهزة
   ✦ أصوات: الخلّاط (٤١ صوت) · نوم: حاجب الإزعاج والتنفّس وسجل الليالي · أنا: روقان بلس والإعدادات */
import { SOUNDS, GROUPS, EVENTFUL, renderMix, cacheGet, cachePut, mixKey, clean, needsNet } from './engine.js';
import { LIVE, openLive, isLiveOn, hold, ambient, tvLink, isTV } from './live.js';
import { understand, recommend, listen, shieldPlan, cloud, MOMENTS } from './brain.js';
import { ic, LOGO } from './icons.js';
import { snd } from './ui-sound.js';

const $ = (s) => document.querySelector(s);
const AR = (n) => Number(n).toLocaleString('ar-EG');
const NAME = Object.fromEntries(SOUNDS.map(([id, l]) => [id, l]));
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- الأجواء الصوتية الجاهزة ---------- */
const SCENES = [
  { n: 'بيانو ومطر', e: '🎹', d: 'بيانو بعيد ومطر على الشبّاك', t: 'deep', g: 'linear-gradient(135deg,#312e81,#0f172a 60%,#1e3a8a)', mix: { r_piano: 60, window: 35 } },
  { n: 'مقام هادئ', e: '🌙', d: 'هارب على مقام البيات وليل الصحراء', t: 'deep', g: 'linear-gradient(135deg,#78350f,#1c1917 60%,#4c1d95)', mix: { r_maqam: 60, desert: 25 } },
  { n: 'وتريات الليل', e: '🎻', d: 'تشيلو وفيولا دافية ومطر خفيف', t: 'deep', g: 'linear-gradient(135deg,#7f1d1d,#1e1b4b 65%)', mix: { r_strings: 60, rain: 22 } },
  { n: 'هارب وبحر', e: '🪕', d: 'هارب حالم وأمواج هادية', t: 'deep', g: 'linear-gradient(135deg,#0e7490,#0f172a 60%,#312e81)', mix: { r_harp: 55, waves: 35 } },
  { n: 'نوم عميق', e: '🧠', d: 'ضوضاء وردية ومطر (مدعوم بدراسات)', t: 'deep light', g: 'linear-gradient(135deg,#be185d,#1e1b4b 60%)', mix: { pink: 60, rain: 25 } },
  { n: 'نومي خفيف', e: '🛡️', d: 'حاجب أصوات ثابت وهمهمة عميقة', t: 'light', g: 'linear-gradient(135deg,#334155,#020617 70%)', mix: { mask: 60, m_drone: 30 } },
  { n: 'مطر على الخيمة', e: '⛺', d: 'مطر يطقطق على القماش', t: 'deep', g: 'linear-gradient(135deg,#166534,#052e16 60%,#0f172a)', mix: { tent: 70, wind: 15 } },
  { n: 'كوخ دافئ', e: '🔥', d: 'مدفأة وعاصفة ثلج برّا', t: 'calm', g: 'linear-gradient(135deg,#c2410c,#1c1917 60%)', mix: { fire: 60, blizzard: 35 } },
  { n: 'أجراس بعيدة', e: '🔔', d: 'أجراس هادية ورياح خفيفة', t: 'calm', g: 'linear-gradient(135deg,#a16207,#1e1b4b 65%)', mix: { r_bells: 55, wind: 18 } },
  { n: 'سماء الليل', e: '🌌', d: 'موسيقى ممتدة بدون نغمات مفاجئة', t: 'deep light', g: 'linear-gradient(135deg,#4c1d95,#020617 65%)', mix: { m_night: 60, pink: 15 } },
  { n: 'بحر الليل', e: '🌊', d: 'أمواج ورياح على الشاطئ', t: 'deep', g: 'linear-gradient(135deg,#0369a1,#082f49 60%)', mix: { waves: 70, wind: 12 } },
  { n: 'قطار الليل', e: '🚂', d: 'إيقاع القطار ومطر على الشبّاك', t: 'deep', g: 'linear-gradient(135deg,#57534e,#0c0a09 65%)', mix: { train: 65, window: 30 } },
  { n: 'مكيّف ونوم', e: '🧊', d: 'مثل غرفتك بالصيف', t: 'light', g: 'linear-gradient(135deg,#0891b2,#0f172a 65%)', mix: { ac: 80 } },
  { n: 'مركبة فضاء', e: '🚀', d: 'همهمة عميقة وسماء ممتدة', t: 'deep light', g: 'linear-gradient(135deg,#1d4ed8,#020617 60%)', mix: { space: 65, m_night: 28 } },
  { n: 'تحت الماء', e: '🫧', d: 'هدوء الأعماق وفقاعات بعيدة', t: 'calm', g: 'linear-gradient(135deg,#0f766e,#042f2e 60%)', mix: { under: 70, m_ocean: 25 } },
  { n: 'روقان وتركيز', e: '☕', d: 'ضوضاء بنية وبيانو هادي', t: 'calm', g: 'linear-gradient(135deg,#92400e,#1c1917 65%)', mix: { brown: 55, r_piano: 35 } },
  { n: 'طبيعة الليل', e: '🏞️', d: 'نهر وصراصير وشجر', t: 'calm', g: 'linear-gradient(135deg,#15803d,#052e16 65%)', mix: { river: 55, night: 30, leaves: 18 } },
  { n: 'تهويدة', e: '🧸', d: 'تهويدة هادية وخرخرة قطة', t: 'kids', g: 'linear-gradient(135deg,#db2777,#3b0764 65%)', mix: { r_lullaby: 60, purr: 22 } },
  { n: 'للرضيع', e: '🤰', d: 'صوت الرحم و«ششش» يهدّي', t: 'kids', g: 'linear-gradient(135deg,#be123c,#450a0a 65%)', mix: { womb: 70, shh: 25 } },
  { n: 'قطة نايمة', e: '🐱', d: 'خرخرة دافية جنبك', t: 'kids calm', g: 'linear-gradient(135deg,#a16207,#422006 65%)', mix: { purr: 65, fire: 18 } },
];
const TABS = [['all', 'الكل'], ['deep', '😴 نوم عميق'], ['calm', '🧘 روقان'], ['kids', '👶 أطفال'], ['light', '🛡️ نومي خفيف'], ['mine', '💾 مزيجاتي']];
const TIMERS = [[0, 'بدون'], [15, '١٥ د'], [30, '٣٠ د'], [45, '٤٥ د'], [60, 'ساعة'], [120, 'ساعتين'], [240, '٤ ساعات'], [480, 'طول الليل']];
const BREATHS = [
  { id: '478', n: '٤ - ٧ - ٨', d: 'للنوم السريع', ph: [['شهيق', 4, 1], ['احبس', 7, 1], ['زفير', 8, .45]] },
  { id: 'res', n: '٦ بالدقيقة', d: 'يهدّي القلب', ph: [['شهيق', 5, 1], ['زفير', 5, .45]] },
  { id: 'box', n: 'الصندوق', d: '٤ - ٤ - ٤ - ٤', ph: [['شهيق', 4, 1], ['احبس', 4, 1], ['زفير', 4, .45], ['احبس', 4, .45]] },
];
const VIEWS = [['now', 'now', 'الآن'], ['scenes', 'scenes', 'مشاهد'], ['sounds', 'sounds', 'أصوات'], ['sleep', 'sleep', 'نوم'], ['me', 'me', 'أنا']];
const SUGS = ['الجيران مزعجين وأبي أنام', 'قهوة مع صوت مطر', 'منظر نار للتلفزيون', 'متوتر شوي أبي أهدأ', 'أذاكر بدون موسيقى', 'زوجي يشخر وما أقدر أنام', 'نومي خفيف أي صوت يصحيني', 'بحر نص ساعة وأنام', 'كوخ في الثلج'];
const byHour = (h) => (h >= 5 && h < 11 ? 'coffee' : h < 16 ? 'forest' : h < 20 ? 'camp' : 'aurora');

/* ---------- الحالة (تنحفظ بالجوال) ---------- */
const KEY = 'rawqan_v1';
const st = (() => {
  const d = { mix: { r_piano: 60, window: 35 }, scene: 'بيانو ومطر', title: '', titleKey: '', timer: 60, ease: true, void: true, auto: true, vib: true, light: false, vol: 100, favs: [], log: [], usage: {}, tab: 'all', grp: 'music', amb: true, ambScene: '', cloud: true, uis: true, ritB: true, wake: { on: false, t: '06:30' }, bed: '', q: {}, askedQ: '' };
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) Object.assign(d, s); else { const o = JSON.parse(localStorage.getItem('sb_sleep') || 'null'); if (o) { d.timer = o.timer ?? d.timer; d.light = !!o.light; } } } catch (e) { /* */ }
  d.mix = clean(d.mix); if (!Object.keys(d.mix).length) d.mix = { r_piano: 60, window: 35 };
  if (!d.usage || typeof d.usage !== 'object') d.usage = {};
  if (!d.q || typeof d.q !== 'object') d.q = {}; if (!d.wake || typeof d.wake !== 'object') d.wake = { on: false, t: '06:30' };
  return d;
})();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* */ } };
snd.set(st.uis !== false);
addEventListener('pointerdown', () => snd.unlock(), { once: true, passive: true });
const vib = (p) => { if (st.vib && navigator.vibrate) try { navigator.vibrate(p); } catch (e) { /* */ } };

/* ---------- رسائل (فوق ومعها ✕) ---------- */
let toastT = 0;
function toast(t, ms = 4600) { $('#toastT').textContent = t; $('#toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('#toast').classList.remove('on'), ms); }
$('#toastX').innerHTML = ic('close'); $('#toastX').onclick = () => $('#toast').classList.remove('on');

/* ---------- ✦ روقان بلس ----------
   وقت الإطلاق: كل شي مجاني (PAYWALL = false). المالك (أنت) مفتوح له كل شي دائماً.
   الاشتراك يتفعّل بكود من البوابة (نفس نظام «عالمي+»: portal:access ← items: 'rawqan-plus' أو plusUntil) */
const PAYWALL = false;
let owner = false;
const entitled = () => { try { const a = JSON.parse(localStorage.getItem('portal:access') || '{}'); return (a.plusUntil || 0) > Date.now() || (a.items || []).includes('rawqan-plus'); } catch (e) { return false; } };
const hasPlus = () => owner || entitled() || !PAYWALL;
function plusOk(f) { if (hasPlus()) return true; if (!/silent/.test(f)) upsell(f); return false; }
fetch('/docs/__owner', { credentials: 'same-origin' }).then((r) => (r.ok ? r.json() : null)).then((d) => { owner = !!(d && d.owner); renderPlus(); }).catch(() => {});

/* ---------- ☁️ الحساب (نفس حساب البوابة) ---------- */
const FB = { apiKey: 'AIzaSyDji29RllwH-IjsXMGRAIFlwekD-tJdRNU', authDomain: 'abdullah-apps-dev2.firebaseapp.com', projectId: 'abdullah-apps-dev2', appId: '1:649786113734:web:a0ba215f0a71cf260c21c7' };
let fbAuth = null, fbP = null, fbFail = false;
function auth() {
  if (fbP) return fbP;
  fbP = (async () => {
    const base = 'https://www.gstatic.com/firebasejs/10.12.2/';
    const [{ initializeApp }, A] = await Promise.all([import(base + 'firebase-app.js'), import(base + 'firebase-auth.js')]);
    const a = A.getAuth(initializeApp(FB, 'rawqan'));
    await new Promise((r) => { const u = A.onAuthStateChanged(a, () => { u(); r(); }); setTimeout(r, 4000); });
    fbAuth = a; renderAcct(); return a;
  })().catch(() => { fbFail = true; renderAcct(); return null; });
  return fbP;
}
async function idToken() { const a = await auth(); try { return a && a.currentUser ? await a.currentUser.getIdToken() : null; } catch (e) { return null; } }

/* ---------- التشغيل ---------- */
let vrOn = false, cineMod = null; /* داخل نظارة الجوال، وصفحة السينما */
let audio = null, url = '', playing = false, wantPlay = false, job = null, readyKey = '', startedAt = 0, endAt = 0, tickIv = 0;
function mixName() {
  if (st.title && st.titleKey === mixKey(st.mix)) return st.title;
  const sc = SCENES.find((s) => mixKey(s.mix) === mixKey(st.mix)) || st.favs.find((f) => mixKey(f.mix) === mixKey(st.mix));
  return sc ? (sc.e ? sc.e + ' ' : '💾 ') + sc.n : Object.keys(st.mix).map((k) => NAME[k]).slice(0, 2).join(' + ') + (Object.keys(st.mix).length > 2 ? ' +' : '');
}
let statusT = '';
function status(t) { statusT = t; $('#status').textContent = t; }
function progress(p) { $('#prg').style.strokeDashoffset = String(691 * (1 - p)); }

function prepare() {
  const k = mixKey(st.mix);
  if (k === readyKey && audio) return Promise.resolve();
  if (job && job.k === k) return job.p;
  if (job) { job.again = true; return job.p; }
  const me = { k, again: false };
  me.p = (async () => {
    let res = await cacheGet(k); const fromCache = !!res;
    if (!res) {
      const net = needsNet(st.mix); const say = (p) => status('⏳ أجهّز ' + (net.length ? 'الموسيقى' : 'الأصوات') + '… ' + AR(Math.round(p * 100)) + '٪' + (wantPlay ? ' ويشتغل لحاله' : ''));
      say(0); progress(.02); updUI();
      try { res = await renderMix(st.mix, (p) => { if (job === me) { say(p); progress(p); } }); }
      catch (e) { console.error(e); job = null; progress(0); wantPlay = false; status(navigator.onLine === false && needsNet(st.mix).length ? '📴 الموسيقى تحتاج نت أول مرة بس. جرّب جو بدون موسيقى' : 'ما قدرت أجهّز الصوت 😕 جرّب مرة ثانية'); updUI(); return; }
      if (!res) { job = null; progress(0); wantPlay = false; status('اختر صوت واحد على الأقل 🎧'); if (audio && playing) pause(); updUI(); return; }
      cachePut(k, res);
    }
    const u = URL.createObjectURL(res.blob), old = audio, oldUrl = url;
    /* مشغّلين يتبادلون عند نفس النقطة بالصوت: ما فيه أي قطع، حتى والشاشة طافية (apps/shared/seamless-audio.js) */
    const a = new window.SeamlessAudio(u, res.loop, res.reps); a.volume = 0;
    audio = a; url = u; readyKey = k; job = null; progress(0);
    if (playing) { try { await a.play(); } catch (e) { /* */ } fadeTo(a, targetVol(), 1800); if (old) fadeTo(old, 0, 1800, () => { old.destroy(); if (oldUrl) URL.revokeObjectURL(oldUrl); }); }
    else if (old) { old.destroy(); if (oldUrl) URL.revokeObjectURL(oldUrl); }
    setMedia();
    if (me.again && mixKey(st.mix) !== k) return prepare();
    if (!playing && wantPlay) { wantPlay = false; await play(); return; }
    status(playing ? '🎧 شغّال' : fromCache ? '✅ جاهز (محفوظ بجوالك)' : '✅ جاهز');
    updUI();
  })();
  job = me; return me.p;
}
function fadeTo(a, v, ms, done) { const s = a.volume, t0 = performance.now(); const step = () => { const k = Math.min(1, (performance.now() - t0) / ms); try { a.volume = Math.max(0, Math.min(1, s + (v - s) * k)); } catch (e) { /* */ } if (k < 1) setTimeout(step, 60); else if (done) done(); }; step(); }
function targetVol() {
  let v = st.vol / 100;
  if (st.ease && startedAt) { const m = (Date.now() - startedAt) / 60000; v *= 1 - .4 * Math.min(1, m / 30); }
  if (endAt) { const left = (endAt - Date.now()) / 60000, fade = Math.min(10, (st.timer || 0) / 3); if (left < fade) v *= Math.max(0, left / fade); }
  return v;
}
async function play() {
  if (!audio || readyKey !== mixKey(st.mix)) { wantPlay = true; status('⏳ يجهّز… ويشتغل لحاله'); updUI(); prepare(); return; }
  wantPlay = false; playing = true;
  try { await audio.play(); } catch (e) { playing = false; status('اضغط تشغيل مرة ثانية ▶'); updUI(); return; }
  if (!startedAt) startedAt = Date.now();
  fadeTo(audio, targetVol(), st.light ? 30000 : 2500);
  if (st.timer > 0 && !endAt) endAt = Date.now() + st.timer * 60000;
  logStart(); clearInterval(tickIv); tickIv = setInterval(tick, 15000); tick();
  if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'playing';
  status('🎧 شغّال'); updUI(); armAuto();
}
function pause(msg) {
  playing = false; wantPlay = false;
  if (audio) { if (document.hidden) { try { audio.volume = 0; } catch (e) { /* */ } audio.pause(); } else { const a = audio; fadeTo(a, 0, 900, () => a.pause()); } }
  clearInterval(tickIv); logTick(); endAt = 0; startedAt = 0;
  if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused';
  status(msg || '⏸ موقوف'); updUI(); wake(false);
}
function toggle() { if (playing) snd.pause(); else if (!wantPlay) snd.play(); if (playing) pause(); else if (wantPlay) { wantPlay = false; status('⏸ لغيت التشغيل'); updUI(); } else play(); }
function tick() {
  if (!playing || !audio) return;
  if (endAt && Date.now() >= endAt) { pause('🌙 انتهى المؤقت. تصبح على خير'); closeNight(); return; }
  try { audio.volume = targetVol(); } catch (e) { /* */ }
  logTick(); updClock(); updLeft();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) { tick(); updClock(); if (nightOn) wake(!st.void); } ambSync(); });

/* ---------- شاشة القفل والتحكم من الإشعار ---------- */
let art = '';
function artwork() {
  if (art) return art; const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 512, 512); gr.addColorStop(0, '#2e1065'); gr.addColorStop(.6, '#0b1030'); gr.addColorStop(1, '#083344'); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  const mg = g.createLinearGradient(150, 100, 380, 360); mg.addColorStop(0, '#e9d5ff'); mg.addColorStop(.55, '#a78bfa'); mg.addColorStop(1, '#67e8f9');
  g.fillStyle = mg; g.beginPath(); g.arc(256, 220, 130, 0, 7); g.fill(); g.fillStyle = '#1a1250'; g.beginPath(); g.arc(318, 178, 116, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,255,255,.85)'; [[90, 90, 3], [150, 330, 2], [430, 390, 3], [400, 80, 2], [70, 430, 2], [220, 420, 2]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); });
  g.fillStyle = '#eef0ff'; g.font = 'bold 64px system-ui'; g.textAlign = 'center'; g.fillText('روقان', 256, 470); art = c.toDataURL('image/png'); return art;
}
function setMedia() {
  if (!('mediaSession' in navigator) || vrOn) return; /* داخل النظارة: أزرار السماعة للتحكم بالنظارة */
  try {
    navigator.mediaSession.metadata = new MediaMetadata({ title: mixName(), artist: '🌙 روقان', album: 'روقان', artwork: [{ src: artwork(), sizes: '512x512', type: 'image/png' }] });
    navigator.mediaSession.setActionHandler('play', () => play()); navigator.mediaSession.setActionHandler('pause', () => pause()); navigator.mediaSession.setActionHandler('stop', () => pause());
  } catch (e) { /* */ }
}

/* ---------- إبقاء الشاشة شغّالة (بس لو تبي الساعة) ---------- */
let lock = null;
async function wake(on) {
  try { if (on && 'wakeLock' in navigator && !document.hidden) { if (!lock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } } else if (!on && lock) { await lock.release(); lock = null; } } catch (e) { lock = null; }
}

/* ---------- 🌙 شاشة النوم ---------- */
let nightOn = false, autoT = 0, peekT = 0;
function openNight() { closePlayer(); nightOn = true; armWake(); const n = $('#night'); n.classList.add('on'); n.classList.toggle('void', !!st.void); n.classList.remove('peek'); document.body.classList.add('calm'); updClock(); wake(!st.void); updLeft(); ambSync(); }
function closeNight() { if (waking) stopWake(false); nightOn = false; $('#night').classList.remove('on', 'peek'); document.body.classList.remove('calm'); wake(false); ambSync(); }
function armAuto() { clearTimeout(autoT); if (st.auto && playing && !nightOn) autoT = setTimeout(() => { if (playing && !nightOn && !vrOn && !isLiveOn() && !document.hidden && !$('#sheet').classList.contains('on') && !$('#player').classList.contains('on') && !brOn && !shOn && document.activeElement !== $('#askIn')) openNight(); }, 30000); }
['pointerdown', 'keydown', 'scroll'].forEach((ev) => addEventListener(ev, () => { if (!nightOn) armAuto(); }, { passive: true }));
$('#night').addEventListener('click', (e) => {
  if (e.target.closest('#nBar')) return; const n = $('#night');
  n.classList.add('peek'); clearTimeout(peekT); peekT = setTimeout(() => n.classList.remove('peek'), 5000);
});
$('#nBack').innerHTML = ic('back') + 'رجوع'; $('#nBack').onclick = () => closeNight();
$('#nPP').onclick = () => toggle();
function updClock() { const n = new Date(); $('#nTime').textContent = (n.getHours() % 12 || 12) + ':' + String(n.getMinutes()).padStart(2, '0'); }
function leftText() { return endAt && playing ? 'يطفي بعد ' + AR(Math.max(1, Math.round((endAt - Date.now()) / 60000))) + ' دقيقة' : ''; }
function updLeft() {
  const t = leftText();
  $('#nLeft').textContent = t ? '⏳ ' + t : playing ? '🎧 ' + mixName() : '';
  $('#miniSub').textContent = playing ? (t || 'شغّال، بدون مؤقت') : (wantPlay || job ? 'يجهّز…' : 'موقوف، اضغط تشغيل');
}

/* ---------- سجل الليالي ---------- */
let cur = null;
const nightOf = (t) => { const d = new Date(t - 12 * 3600e3); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
function logStart() { if (cur) return; cur = { d: nightOf(Date.now()), s: Date.now(), m: 0, n: mixName(), k: mixKey(st.mix), u: 0 }; st.log.push(cur); if (st.log.length > 90) st.log.splice(0, st.log.length - 90); save(); }
function logTick() {
  if (!cur) return; const m = Math.round((Date.now() - cur.s) / 60000), add = m - cur.m; cur.m = m;
  if (add > 0) { const u = st.usage[cur.k] || (st.usage[cur.k] = { n: cur.n, mix: { ...st.mix }, m: 0 }); u.m += add; u.n = cur.n; const ks = Object.keys(st.usage); if (ks.length > 24) { ks.sort((a, b) => st.usage[a].m - st.usage[b].m); delete st.usage[ks[0]]; } }
  if (!playing) { if (cur.m < 1) st.log.splice(st.log.indexOf(cur), 1); cur = null; }
  save(); renderLog();
}
function renderLog() {
  const days = []; const now = Date.now(); for (let i = 6; i >= 0; i--) { const t = now - i * 864e5; const k = nightOf(t); const m = st.log.filter((x) => x.d === k).reduce((a, x) => a + x.m, 0); days.push([new Date(t - 12 * 3600e3), m]); }
  const mx = Math.max(60, ...days.map((d) => d[1]));
  $('#bars').innerHTML = days.map(([d, m], i) => '<div><em>' + (m ? (m >= 60 ? AR(Math.round(m / 6) / 10) + 'س' : AR(m) + 'د') : '') + '</em><i class="' + (m ? 'q' + (st.q[nightOf(d.getTime() + 12 * 3600e3)] || 0) : 'z') + '" style="height:' + Math.max(4, 84 * m / mx) + 'px;animation-delay:' + i * 60 + 'ms"></i><span>' + d.toLocaleDateString('ar-SA-u-nu-arab', { weekday: 'short' }) + '</span></div>').join('');
  let streak = 0; for (let i = 0; i < 60; i++) { const k = nightOf(now - i * 864e5); const m = st.log.filter((x) => x.d === k).reduce((a, x) => a + x.m, 0); if (m >= 10) streak++; else if (i > 0) break; }
  const tot = st.log.reduce((a, x) => a + x.m, 0); const fav = Object.entries(st.log.reduce((a, x) => { a[x.n] = (a[x.n] || 0) + x.m; return a; }, {})).sort((a, b) => b[1] - a[1])[0];
  const qs = []; for (let i = 0; i < 7; i++) { const v = st.q[nightOf(now - i * 864e5)]; if (v) qs.push(v); }
  $('#stats').innerHTML = '<div><b>' + AR(streak) + '</b><small>ليالي ورا بعض</small></div><div><b>' + (qs.length ? AR(Math.round(qs.reduce((a, b) => a + b, 0) / qs.length * 10) / 10) + '<span style="font-size:12px;opacity:.6"> /٥</span>' : AR(Math.round(tot / 60))) + '</b><small>' + (qs.length ? 'راحتك هالأسبوع' : 'ساعة كلها') + '</small></div><div><b style="font-size:14px;line-height:2">' + (fav ? esc(fav[0]) : '—') + '</b><small>الأكثر عندك</small></div>';
}

/* ---------- 🧭 التنقل بين الأقسام ---------- */
let view = '';
function renderTabs() {
  const nav = $('#tabs');
  VIEWS.forEach(([v, icon, label], i) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.v = v; b.setAttribute('aria-label', label); b.innerHTML = ic(icon) + '<span>' + label + '</span>'; b.onclick = () => { vib(6); if (v !== view) snd.tab(i); go(v); }; nav.appendChild(b); });
}
function go(v) { if (!VIEWS.some((x) => x[0] === v)) v = 'now'; if (location.hash.slice(1) !== v) location.hash = v; else show(v); }
const VT = !!document.startViewTransition && !REDUCED;
if (VT) document.documentElement.classList.add('vt');
function show(v) {
  if (!VIEWS.some((x) => x[0] === v)) v = 'now';
  if (VT && view && v !== view && !document.hidden) { const oi = VIEWS.findIndex((x) => x[0] === view), ni = VIEWS.findIndex((x) => x[0] === v); document.documentElement.dataset.dir = ni > oi ? 'f' : 'b'; try { document.startViewTransition(() => showNow(v)); return; } catch (e) { /* */ } }
  showNow(v);
}
function showNow(v) {
  const oi = VIEWS.findIndex((x) => x[0] === view), ni = VIEWS.findIndex((x) => x[0] === v);
  if (v === view) return; view = v;
  document.querySelectorAll('.view').forEach((s) => { const on = s.dataset.v === v; s.classList.toggle('on', on); s.classList.toggle('fromL', on && ni < oi); });
  document.querySelectorAll('#tabs button').forEach((b) => { const on = b.dataset.v === v; b.classList.toggle('on', on); b.setAttribute('aria-current', on ? 'page' : 'false'); });
  $('#tabInd').style.transform = 'translateX(' + (-100 * ni) + '%)';
  scrollTo({ top: 0, behavior: 'instant' in document.documentElement.style ? 'instant' : 'auto' });
  if (v === 'me') { renderPlus(); renderAcct(); auth(); }
  if (v === 'sleep') { renderLog(); renderNightly(); }
}
addEventListener('hashchange', () => show(location.hash.slice(1)));

/* ---------- ✦ الآن ---------- */
function greet() {
  const n = new Date(), h = n.getHours();
  $('#hiS').textContent = n.toLocaleDateString('ar-SA-u-nu-arab', { weekday: 'long' }) + '، الساعة ' + n.toLocaleTimeString('ar-SA-u-nu-arab', { hour: 'numeric', minute: '2-digit' });
  $('#hi').innerHTML = h < 5 ? 'تأخّر الوقت…<br><em>خلّنا نهدّيك</em>' : h < 11 ? 'صباح الخير،<br><em>وقت قهوتك</em>' : h < 16 ? 'نص اليوم،<br><em>خذ لك روقة</em>' : h < 20 ? 'مساء الخير،<br><em>روّق شوي</em>' : 'آخر اليوم،<br><em>جاهز تروق؟</em>';
}
function renderSugs() {
  const box = $('#sugs'); box.innerHTML = '';
  for (const s of SUGS) { const b = document.createElement('button'); b.type = 'button'; b.textContent = s; b.onclick = () => { $('#askIn').value = s; ask(s); }; box.appendChild(b); }
}
function renderMoments() {
  const box = $('#moments'); box.innerHTML = '';
  MOMENTS.forEach((m, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'mo rise'; b.style.setProperty('--g', m.grad); b.style.setProperty('--i', String(4 + i * .35));
    b.innerHTML = '<span class="mi">' + ic(m.ic) + '</span><b></b><small></small>'; b.querySelector('b').textContent = m.n; b.querySelector('small').textContent = m.d;
    b.onclick = () => moment(m, b); box.appendChild(b);
  });
}
function moment(m, el) {
  vib(10);
  if (m.id === 'noise') { openShield(); return; }
  snd.chime();
  const p = { ...m.plan, src: 'moment' };
  showPlan(p); applyPlan(p);
  if (m.id === 'tv' || m.id === 'coffee') zoomLive(null, p.live, p.mix, el);
  else if (p.breath) startBreath(BREATHS.find((b) => b.id === p.breath));
}
function renderRecs() {
  const box = $('#recs'); box.innerHTML = '';
  recommend({ hour: new Date().getHours(), usage: st.usage, timer: st.timer }).forEach((r, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'rec glass glow rise'; b.style.setProperty('--i', String(5.4 + i * .4));
    b.innerHTML = '<span class="rt"><b></b><small></small></span><span class="tag"></span><span class="go">' + ic('play') + '</span>';
    b.querySelector('b').textContent = r.title; b.querySelector('small').textContent = Object.keys(r.mix).map((k) => NAME[k]).join('، '); b.querySelector('.tag').textContent = r.tag;
    b.onclick = () => { showPlan({ ...r, src: 'rec' }); applyPlan(r); };
    box.appendChild(b);
  });
}
function renderFeat() {
  const id = st.ambScene || byHour(new Date().getHours()); const sc = LIVE.find((s) => s.id === id) || LIVE[0];
  const b = $('#featLive'); b.innerHTML = '<img alt="" src="live/' + sc.id + '.webp"><span class="k"><i>4K</i><i>LIVE</i></span><span class="fo"><small>📺 مشهد حي لشاشتك</small><b></b><span></span></span>';
  b.querySelector('b').textContent = sc.e + ' ' + sc.n; b.querySelector('.fo span').textContent = sc.d + ' · بدون تكرار ولا قطع';
  b.onclick = () => zoomLive(b, sc.id, null);
}

/* ---------- ✨ اسألني ---------- */
let asking = 0;
function showPlan(p) {
  const box = $('#planBox');
  if (!p) { box.innerHTML = ''; return; }
  if (p === 'think') { box.innerHTML = '<div class="plan"><div class="think"><i></i><i></i><i></i><span>أفكّر في جوّك…</span></div></div>'; return; }
  if (p.none) {
    box.innerHTML = '<div class="plan"><div class="ph"><h3>🙏 ما فهمت عليك تماماً</h3></div><ul><li>قول وش بتسوي (نوم، قهوة، تركيز، تلفزيون) أو وش يزعجك (جيران، شارع، شخير، مكيف)</li><li>أو اختر لحظة من تحت، أو جرّب وحدة من الأمثلة فوق</li>' + (p.cloudHint ? '<li>✨ سجّل دخول من البوابة، والذكاء السحابي يفهم أي طلب</li>' : '') + '</ul></div>';
    return;
  }
  const srcT = { local: '🧠 على جوالك', cloud: '✨ ذكاء سحابي', shield: '🛡️ من المايك', moment: '⚡ لحظة', rec: '💜 لك' }[p.src] || '';
  box.innerHTML = '<div class="plan" id="plan"><div class="ph"><h3></h3><span class="src' + (p.src === 'cloud' ? ' cl' : '') + '"></span></div><div class="layers"></div><ul></ul><div class="acts"></div></div>';
  const P = box.querySelector('.plan');
  P.querySelector('h3').textContent = p.title; P.querySelector('.src').textContent = srcT;
  P.querySelector('.layers').innerHTML = Object.entries(p.mix).map(([k, v]) => '<span>' + esc(NAME[k] || k) + ' ' + AR(v) + '٪</span>').join('') + (p.timer ? '<span>⏰ ' + AR(p.timer) + ' د</span>' : '<span>⏰ بدون مؤقت</span>');
  P.querySelector('ul').innerHTML = (p.why || []).map((w) => '<li>' + esc(w) + '</li>').join('');
  const acts = P.querySelector('.acts');
  const add = (cls, icon, t, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn ' + cls; b.innerHTML = ic(icon) + '<span></span>'; b.querySelector('span').textContent = t; b.onclick = fn; acts.appendChild(b); return b; };
  const pp = add('pri', 'pause', 'إيقاف', () => toggle()); pp.dataset.pp = '1';
  if (p.live) add('', 'tv', 'على الشاشة', (e) => zoomLive(null, p.live, p.mix, e.currentTarget.closest('.plan')));
  if (p.night) add('', 'sleep', 'شاشة النوم', () => { if (!playing && !wantPlay) play(); openNight(); });
  add('', 'gear', 'عدّل', () => openPlayer());
  updUI();
  if (P.getBoundingClientRect().top > innerHeight * .6) P.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'center' });
}
function applyPlan(p, autoplay = true) {
  const mix = clean({ ...p.mix }); if (!Object.keys(mix).length) return;
  st.mix = mix; st.title = p.title; st.titleKey = mixKey(mix); st.scene = '';
  if (p.timer != null) { st.timer = p.timer; endAt = playing && st.timer > 0 ? Date.now() + st.timer * 60000 : 0; }
  if (p.live) setAmb(p.live);
  save(); renderTimers(); changed(true);
  if (autoplay && !playing) play();
}
async function ask(text) {
  text = String(text || '').trim(); if (!text) { $('#askIn').focus(); return; }
  const me = ++asking; vib(8); showPlan('think'); snd.think(); $('#askIn').blur();
  const t0 = performance.now(), hour = new Date().getHours();
  const local = understand(text, { hour });
  let plan = null, signed = false;
  if (st.cloud && navigator.onLine !== false) {
    const tk = await Promise.race([idToken(), wait(3500).then(() => null)]);
    signed = !!tk;
    if (tk && plusOk('ai-silent')) plan = await cloud(text, tk, { hour });
  }
  if (me !== asking) return;
  if (!plan) plan = local ? { ...local, src: 'local' } : null;
  const dt = performance.now() - t0; if (dt < 700) await wait(700 - dt);
  if (me !== asking) return;
  if (!plan) { showPlan({ none: true, cloudHint: !signed }); return; }
  showPlan(plan); snd.chime(); applyPlan(plan);
  if (plan.breath && /متوتر|قلق|توتر|ضايق|خايف/.test(text)) toast('😮‍💨 تبي تتنفّس معي دقيقتين؟ من «نوم» ← تنفّس');
}
$('#ask').addEventListener('submit', (e) => { e.preventDefault(); ask($('#askIn').value); });

/* 🎙️ تكلّم بدل الكتابة (التعرّف على الكلام من المتصفح نفسه) */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null;
if (!SR) $('#micB').hidden = true;
$('#micB').onclick = () => {
  if (rec) { rec.stop(); return; }
  try {
    rec = new SR(); rec.lang = 'ar-SA'; rec.interimResults = true; rec.maxAlternatives = 1;
    let fin = '';
    rec.onresult = (e) => { let t = ''; for (const r of e.results) { t += r[0].transcript; if (r.isFinal) fin = t; } $('#askIn').value = t; };
    rec.onend = () => { $('#micB').classList.remove('rec'); rec = null; const v = fin || $('#askIn').value; if (v.trim()) ask(v); };
    rec.onerror = (e) => { if (e.error === 'not-allowed') toast('🎙️ اسمح للمايك من إعدادات المتصفح، أو اكتب طلبك'); };
    rec.start(); $('#micB').classList.add('rec'); vib(12);
  } catch (e) { rec = null; toast('🎙️ التكلّم ما يشتغل بهذا المتصفح، اكتب طلبك'); }
};

/* ---------- 🖼️ المشاهد ---------- */
/* أماكن واقعية بإضاءة محسوبة شعاع شعاع: تتمشّى فيها، أو تتركها تتأمّل لحالها، أو تدخلها بالنظارة */
const REALS = [['villa', 'villa.html', '🏡 فيلا على البحر', 'صالة ومسبح ومدفأة وغرفة نوم'], ['shore', 'villa.html?at=shore', '🏖️ شاطئ العريش', 'بساط ونار وموج يوصل رجلك'], ['drive', 'villa.html?at=drive', '🚗 مشوار البحر', 'سيارة مكشوفة على طريق الساحل'], ['ship', 'villa.html?at=ship', '⛵ السفينة', 'أشرعة وبحر ونجوم حقيقية فوقك']];
function renderReals() {
  const box = $('#reals'); if (!box) return; box.innerHTML = '';
  REALS.forEach(([id, u, n, d], i) => { const a = document.createElement('a'); a.className = 'lv rise' + (i ? '' : ' big'); a.style.setProperty('--i', String(1 + i * .25)); a.href = u; a.innerHTML = '<img alt="" loading="lazy" src="live/r-' + id + '.webp"><span class="lo"><b></b><small></small></span><span class="nw">جديد</span>'; a.querySelector('b').textContent = n; a.querySelector('small').textContent = d; a.addEventListener('click', () => { vib(8); snd.open(); }); box.appendChild(a); });
}
function renderLives() {
  const box = $('#lives'); box.innerHTML = '';
  LIVE.forEach((sc, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'lv rise'; b.style.setProperty('--i', String(1 + i * .25));
    b.innerHTML = '<img alt="" loading="lazy" src="live/' + sc.id + '.webp"><span class="lo"><b></b><small></small></span>' + (sc.id === 'coffee' ? '<span class="nw">جديد</span>' : '');
    b.querySelector('b').textContent = sc.e + ' ' + sc.n; b.querySelector('small').textContent = sc.d;
    b.onclick = () => zoomLive(b, sc.id, null); box.appendChild(b);
  });
}
function chips(box, items, isOn, on) { box.innerHTML = ''; items.forEach(([v, l]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = l; if (isOn(v)) b.className = 'on'; b.onclick = () => { vib(5); snd.tick(); on(v); }; box.appendChild(b); }); }
function renderTimers() { chips($('#timers'), TIMERS, (v) => st.timer === v, (v) => { st.timer = v; save(); endAt = playing && v > 0 ? Date.now() + v * 60000 : 0; renderTimers(); tick(); updLeft(); if (st.light && v) toast('🛡️ للنوم الخفيف الأفضل «بدون» مؤقت: الصوت الثابت طول الليل يحميك من الأصوات المفاجئة'); }); }
function renderSceneTabs() { chips($('#sceneTabs'), TABS, (v) => st.tab === v, (v) => { st.tab = v; save(); renderSceneTabs(); renderScenes(); }); }
function renderScenes() {
  const box = $('#scenes'); box.innerHTML = '';
  const list = st.tab === 'mine' ? st.favs.map((f, i) => ({ ...f, e: '💾', d: Object.keys(f.mix).map((k) => NAME[k]).join('، '), g: 'linear-gradient(135deg,#4338ca,#0f172a 70%)', fav: i })) : SCENES.filter((s) => st.tab === 'all' || s.t.split(' ').includes(st.tab));
  if (!list.length) { box.innerHTML = '<div class="glass" style="grid-column:1/-1;padding:16px;font-size:13.5px;color:var(--ink2)">ما عندك مزيجات محفوظة للحين. سوّ جوّك من «أصوات» واضغط «احفظ».</div>'; return; }
  for (const s of list) {
    const on = mixKey(s.mix) === mixKey(st.mix);
    const b = document.createElement('button'); b.type = 'button'; b.className = 'scene' + (on ? ' on' : ''); b.style.setProperty('--g', s.g);
    b.innerHTML = '<span class="e"></span><b></b><small></small>'; b.querySelector('.e').textContent = s.e; b.querySelector('b').textContent = s.n; b.querySelector('small').textContent = s.d;
    if (on) { const bd = document.createElement('span'); bd.className = 'bd'; bd.textContent = playing ? '🎧 شغّال' : '✓ مختار'; b.appendChild(bd); }
    b.onclick = () => pickScene(s);
    if (s.fav != null) { const x = document.createElement('span'); x.className = 'del'; x.setAttribute('role', 'button'); x.setAttribute('aria-label', 'حذف'); x.innerHTML = ic('trash'); x.onclick = (e) => { e.stopPropagation(); st.favs.splice(s.fav, 1); save(); renderScenes(); toast('انحذف المزيج'); }; b.appendChild(x); }
    box.appendChild(b);
  }
}
function pickScene(s) {
  const same = mixKey(s.mix) === mixKey(st.mix);
  if (same && playing) { pause(); renderScenes(); return; }
  st.mix = { ...s.mix }; st.scene = s.n; st.title = (s.e ? s.e + ' ' : '') + s.n; st.titleKey = mixKey(st.mix); save(); changed(true);
  if (st.light && Object.keys(st.mix).some((k) => EVENTFUL.has(k))) toast('⚠️ هذا الجو فيه نغمات. للنوم الخفيف جرّب «نومي خفيف» أو «نوم عميق»');
  if (!playing) play();
}
$('#tvI').innerHTML = ic('tv');
$('#tvB').onclick = async () => {
  const u = location.origin + location.pathname + '?live=' + (st.ambScene || LIVE[0].id);
  try { if (navigator.share) { await navigator.share({ title: 'روقان 📺', url: u }); return; } } catch (e) { return; }
  try { await navigator.clipboard.writeText(u); toast('📋 نسخت الرابط. افتحه بمتصفح التلفزيون'); } catch (e) { toast(u, 9000); }
};

/* ---------- 🎚️ الخلّاط ---------- */
function renderGroups() { chips($('#groupTabs'), Object.entries(GROUPS), (v) => st.grp === v, (v) => { st.grp = v; save(); renderGroups(); renderTiles(); }); }
function renderTiles() {
  const box = $('#tiles'); box.innerHTML = '';
  for (const [id, l, g, kind] of SOUNDS) {
    if (g !== st.grp) continue;
    const v = +st.mix[id] || 0; const [e, ...rest] = l.split(' ');
    const t = document.createElement('div'); t.className = 'tile' + (v ? ' on' : '') + (st.light && EVENTFUL.has(id) ? ' dim' : ''); t.setAttribute('role', 'button'); t.tabIndex = 0; t.setAttribute('aria-pressed', String(!!v));
    t.innerHTML = '<span class="e"></span><b></b>' + (kind === 'r' ? '<span class="net" title="عزف حقيقي">🎻</span>' : '') + (st.light && EVENTFUL.has(id) ? '<span class="w">⚠️</span>' : '');
    t.querySelector('.e').textContent = e; t.querySelector('b').textContent = rest.join(' ');
    if (v) { const r = document.createElement('input'); r.type = 'range'; r.min = 5; r.max = 100; r.step = 5; r.value = v; r.setAttribute('aria-label', 'مستوى ' + l); r.onclick = (ev) => ev.stopPropagation(); r.oninput = () => { st.mix[id] = +r.value; updUI(); }; r.onchange = () => changed(); t.appendChild(r); }
    const tg = () => { vib(6); snd.tap(); if (st.mix[id]) delete st.mix[id]; else { if (Object.keys(st.mix).length >= 6) { toast('أقصى شي ٦ أصوات مع بعض، عشان يبقى هادي'); return; } st.mix[id] = kind === 's' ? 45 : 55; } st.scene = ''; changed(); renderTiles(); };
    t.onclick = tg; t.onkeydown = (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); tg(); } };
    box.appendChild(t);
  }
}
let reT = 0;
function changed(now) { save(); updUI(); clearTimeout(reT); if (!Object.keys(st.mix).length) { if (playing) pause('اختر صوت واحد على الأقل 🎧'); return; } reT = setTimeout(prepare, now ? 0 : 700); }
$('#saveB').innerHTML = ic('save') + 'احفظ'; $('#saveB').onclick = () => saveSheet();
$('#openP').innerHTML = ic('play') + 'شغّل'; $('#openP').onclick = () => { if (!playing) play(); openPlayer(); };

/* ---------- 🎛️ المشغّل ---------- */
function openPlayer() { renderLvls(); renderTimers(); $('#player').classList.add('on'); $('#playerBg').classList.add('on'); $('#mini').classList.add('hide'); }
function closePlayer() { $('#player').classList.remove('on'); $('#playerBg').classList.remove('on'); $('#mini').classList.remove('hide'); }
$('#playerX').innerHTML = ic('close'); $('#playerX').onclick = () => { snd.close(); closePlayer(); }; $('#playerBg').onclick = () => { snd.close(); closePlayer(); };
$('#miniT').onclick = () => { snd.open(); openPlayer(); }; $('#miniArt').onclick = () => { snd.open(); openPlayer(); }; $('#miniPP').onclick = () => { vib(8); toggle(); };
$('#orb').onclick = () => { vib(10); toggle(); };
function renderLvls() {
  const box = $('#lvls'); box.innerHTML = '';
  for (const [k, v] of Object.entries(st.mix)) {
    const d = document.createElement('div'); d.className = 'lvl';
    d.innerHTML = '<span></span><input type="range" min="5" max="100" step="5"><button class="x" type="button" aria-label="شيل">' + ic('close') + '</button>';
    d.querySelector('span').textContent = NAME[k]; const r = d.querySelector('input'); r.value = v; r.setAttribute('aria-label', 'مستوى ' + NAME[k]);
    r.oninput = () => { st.mix[k] = +r.value; }; r.onchange = () => { st.titleKey = mixKey(st.mix); changed(); };
    d.querySelector('.x').onclick = () => { delete st.mix[k]; changed(); renderLvls(); renderTiles(); };
    box.appendChild(d);
  }
}
const pBtn = (id, icon, t, fn) => { const b = $(id); b.innerHTML = ic(icon) + t; b.onclick = fn; };
pBtn('#pNight', 'sleep', 'شاشة النوم', () => { if (!playing && !wantPlay) play(); openNight(); });
pBtn('#pLive', 'tv', 'على الشاشة', () => { closePlayer(); zoomLive(null, st.ambScene || byHour(new Date().getHours()), st.mix); });
pBtn('#pSave', 'save', 'احفظ', () => { closePlayer(); saveSheet(); });
pBtn('#pEdit', 'sounds', 'عدّل', () => { closePlayer(); go('sounds'); });

/* ---------- ورقة عامة (حفظ / بلس) ---------- */
function sheet(html) { $('#sheetC').innerHTML = html; $('#sheet').classList.add('on'); $('#sheetBg').classList.add('on'); }
function closeSheet() { $('#sheet').classList.remove('on'); $('#sheetBg').classList.remove('on'); if (cineMod) cineMod.hide(); }
$('#sheetBg').onclick = () => { snd.close(); closeSheet(); };
function saveSheet() {
  sheet('<div class="shTop"><h3>💾 احفظ جوّك</h3><button class="ib" type="button" data-x aria-label="إغلاق">' + ic('close') + '</button></div><div class="layers">' + Object.entries(st.mix).map(([k, v]) => '<span>' + esc(NAME[k]) + ' ' + AR(v) + '٪</span>').join('') + '</div><div class="saveRow"><input id="saveName" maxlength="24" placeholder="سمّه (مثلاً: نوم الخميس)" enterkeyhint="done"><button class="btn pri" type="button" id="saveOk">احفظ</button></div>');
  $('#sheetC [data-x]').onclick = closeSheet;
  const ok = () => {
    const n = $('#saveName').value.replace(/[<>]/g, '').trim().slice(0, 24) || 'مزيجي ' + AR(st.favs.length + 1);
    st.favs = st.favs.filter((f) => mixKey(f.mix) !== mixKey(st.mix)); st.favs.unshift({ n, mix: { ...st.mix } }); if (st.favs.length > 12) st.favs.length = 12;
    st.tab = 'mine'; st.title = '💾 ' + n; st.titleKey = mixKey(st.mix); save(); closeSheet(); renderSceneTabs(); renderScenes(); updUI(); toast('💾 انحفظ «' + n + '» بمزيجاتي (مشاهد ← مزيجاتي)');
  };
  $('#saveOk').onclick = ok; $('#saveName').addEventListener('keydown', (e) => { if (e.key === 'Enter') ok(); });
  setTimeout(() => $('#saveName').focus(), 350);
}
const FEATS = [['hd', 'المشاهد الحيّة بدقة 8K Ultra', 'f'], ['palette', 'جوّك الخاص: الدفء والإضاءة وسرعة الحركة', 'f'], ['sparkle', 'ذكاء سحابي يفهم أي طلب بكلامك', 'f'], ['vr', 'المناظر بنظارات الواقع الافتراضي (VR)', 's'], ['sun', 'مشاهد حصرية جديدة كل شهر', 's']];
function upsell() {
  if (isLiveOn()) { toast('✦ هذي من مزايا «روقان بلس». تقدر تفعّلها بكود من البوابة: حسابي ← 🔑', 6000); return; }
  sheet('<div class="shTop"><h3>✦ روقان بلس</h3><button class="ib" type="button" data-x aria-label="إغلاق">' + ic('close') + '</button></div><p class="note" style="margin:0">هذي الميزة من «روقان بلس». الاشتراك ينفتح قريباً، وعندك كود؟ فعّله من البوابة: حسابي ← 🔑 عندك كود؟</p><ul class="feats">' + FEATS.map(([i, t, s]) => '<li>' + ic(i) + '<span>' + t + '</span>' + (s === 's' ? '<em class="soon">قريباً</em>' : '') + '</li>').join('') + '</ul><div class="acts"><a class="btn gold" href="/">افتح مدار</a></div>');
  $('#sheetC [data-x]').onclick = closeSheet;
}

/* ---------- 👤 أنا ---------- */
function renderPlus() {
  const pill = $('#plusPill');
  pill.innerHTML = owner ? ic('crown') + 'المالك' : entitled() ? ic('sparkle') + 'بلس' : ic('sparkle') + 'بلس مجاني';
  pill.onclick = () => go('me');
  const s = owner ? '👑 أنت المالك: كل شي مفتوح لك دائماً' : entitled() ? '✦ اشتراكك فعّال' : !PAYWALL ? '🎁 مجاني بالكامل بفترة الإطلاق' : 'مو مشترك';
  $('#plusCard').innerHTML = '<span class="cr">' + ic('crown') + '</span><h2>روقان بلس</h2><span class="st">' + s + '</span><ul class="feats">' + FEATS.map(([i, t, k]) => '<li>' + ic(i) + '<span>' + t + '</span><em class="' + (k === 's' ? 'soon' : '') + '">' + (k === 's' ? 'قريباً' : hasPlus() ? 'مفتوح' : 'بلس') + '</em></li>').join('') + '</ul>';
}
function renderAcct() {
  const u = fbAuth && fbAuth.currentUser; const box = $('#acct');
  box.innerHTML = '<div class="tx"><b></b><small></small></div>';
  box.querySelector('b').textContent = u ? '✅ مسجّل' + (u.displayName ? ' باسم ' + u.displayName : '') : fbAuth ? 'مو مسجّل' : fbFail ? 'الحساب ما يفتح الحين (النت؟)' : '…';
  box.querySelector('small').textContent = u ? 'الذكاء السحابي شغّال، ومزاياك محفوظة بحسابك' : 'سجّل دخول من البوابة (نفس الحساب)، عشان الذكاء السحابي يفهم أي طلب';
  if (!u && fbAuth) { const a = document.createElement('a'); a.className = 'btn'; a.href = '/'; a.textContent = 'دخول'; box.appendChild(a); }
}
const OPTS = [
  ['light', 'shield', 'نومي خفيف وأصحى من أي شي', 'صوت ثابت يغطّي الباب والسيارات، بدون مؤقت، وظلام تام، ويبدأ بالتدريج خلال ٣٠ ثانية'],
  ['ease', 'chart', 'يخفّ تدريجياً', 'الصوت يوطى بهدوء لـ٦٠٪ خلال أول ٣٠ دقيقة، وقت ما تغفى'],
  ['void', 'sleep', 'ظلام تام بشاشة النوم', 'بدون ساعة ولا ضوء، والجوال يطفي شاشته لحاله والصوت يكمّل'],
  ['auto', 'timer', 'شاشة النوم لحالها', 'بعد ٣٠ ثانية من التشغيل بدون لمس'],
  ['vib', 'heart', 'اهتزاز خفيف', 'باللمس وبالتنفّس: تعرف المرحلة وعيونك مسكّرة'],
  ['amb', 'scenes', 'خلفية حيّة', 'المشهد يتحرك ورا التطبيق بهدوء (طفّها لو تبي توفّر بطارية)'],
  ['uis', 'bell', 'أصوات الواجهة', 'نغمات ناعمة وهادية وأنت تتنقّل وتختار (ما تطلع بشاشة النوم)'],
  ['cloud', 'sparkle', 'الذكاء السحابي', 'لما تكون مسجّل: طلبك المكتوب يروح للذكاء السحابي عشان يفهم أي صياغة. لو طفيته، يفهم على جوالك بس'],
];
function renderOpts() {
  const box = $('#opts'); box.innerHTML = '';
  for (const [k, i, t, d] of OPTS) {
    const o = document.createElement('div'); o.className = 'opt glass';
    o.innerHTML = '<span class="ib">' + ic(i) + '</span><div class="tx"><b></b><small></small></div><button class="sw" type="button"></button>';
    o.querySelector('b').textContent = t; o.querySelector('small').textContent = d;
    const sw = o.querySelector('.sw'); sw.setAttribute('aria-label', t); sw.classList.toggle('on', !!st[k]); sw.setAttribute('aria-pressed', String(!!st[k]));
    sw.onclick = () => { vib(6); snd.tick(); st[k] = !st[k]; save(); flipped(k); renderOpts(); };
    box.appendChild(o);
  }
  const v = document.createElement('div'); v.className = 'opt glass';
  v.innerHTML = '<span class="ib">' + ic('volume') + '</span><div class="tx"><b>الصوت</b><small id="volT"></small></div><input type="range" id="vol" min="10" max="100" step="5" aria-label="الصوت">';
  box.appendChild(v); $('#vol').value = st.vol; $('#volT').textContent = AR(st.vol) + '٪ من صوت الجوال';
  $('#vol').oninput = (e) => { st.vol = +e.target.value; $('#volT').textContent = AR(st.vol) + '٪ من صوت الجوال'; if (audio && playing) try { audio.volume = targetVol(); } catch (er) { /* */ } };
  $('#vol').onchange = save;
  const inst = document.createElement('div'); inst.className = 'opt glass'; inst.id = 'instOpt'; inst.hidden = !instEv && !iosHint;
  inst.innerHTML = '<span class="ib">' + ic('install') + '</span><div class="tx"><b>ثبّت روقان كتطبيق</b><small></small></div>';
  inst.querySelector('small').textContent = iosHint ? 'من سفاري: زر المشاركة ⬆️ ثم «إضافة إلى الشاشة الرئيسية»' : 'يفتح بضغطة من الشاشة الرئيسية، وبدون نت';
  if (instEv) { const b = document.createElement('button'); b.className = 'btn pri'; b.type = 'button'; b.textContent = 'ثبّت'; b.onclick = async () => { instEv.prompt(); try { await instEv.userChoice; } catch (e) { /* */ } instEv = null; renderOpts(); }; inst.appendChild(b); }
  box.appendChild(inst);
}
function flipped(k) {
  if (k === 'light') {
    if (st.light) { st.void = true; st.timer = 0; endAt = 0; if (Object.keys(st.mix).some((x) => EVENTFUL.has(x))) { st.mix = { mask: 60, m_drone: 30 }; st.title = '🛡️ نوم خفيف محمي'; st.titleKey = mixKey(st.mix); changed(true); } toast('🛡️ صار: صوت ثابت طول الليل، بدون مؤقت، وظلام تام'); }
    save(); renderTimers(); renderTiles(); renderLight(); updUI();
  }
  if (k === 'ease') tick(); if (k === 'auto') armAuto(); if (k === 'amb') ambSync(); if (k === 'uis') { snd.set(st.uis); if (st.uis) snd.chime(); }
}
let instEv = null;
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const iosHint = !standalone && /iphone|ipad/i.test(navigator.userAgent);
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); instEv = e; renderOpts(); });
$('#gearB').innerHTML = ic('gear'); $('#gearB').onclick = () => go('me');

/* ---------- 🌙 قسم النوم ---------- */
function renderLight() { $('#lightC').classList.toggle('on', !!st.light); $('#lightT').textContent = st.light ? '✅ شغّال: صوت ثابت طول الليل بدون نغمات مفاجئة' : 'أي صوت يصحّيك؟ أخلّي الصوت ثابت طول الليل وبدون نغمات'; }
$('#lightC').onclick = () => { vib(8); st.light = !st.light; save(); flipped('light'); renderOpts(); };
$('#shI').innerHTML = ic('shield'); $('#ltI').innerHTML = ic('calm');
$('#shieldB').onclick = () => openShield();
$('#sleepGo').innerHTML = ic('sleep') + 'ابدأ طقس الليلة'; $('#sleepGo').onclick = () => ritual();
$('#nightB').innerHTML = ic('sleep') + 'شاشة النوم'; $('#nightB').onclick = () => { if (!playing && !wantPlay) play(); openNight(); };

/* ---------- 🌙 طقس الليلة: ضغطة وحدة كل ليلة ----------
   ١) يبدأ أحسن جو نمت معه (أو جو النوم) بهدوء  ٢) تنفّس دقيقتين  ٣) شاشة النوم والمنبّه يتجهّز لحاله */
const NIGHT_KEY = (t = Date.now()) => nightOf(t);
const hm = (s) => { const [h, m] = String(s || '').split(':').map(Number); return [h || 0, m || 0]; };
const fmtT = (s) => { const [h, m] = hm(s); return AR(h % 12 || 12) + ':' + String(m).padStart(2, '0').replace(/\d/g, (d) => AR(+d)) + (h < 12 ? ' ص' : ' م'); };
/* 🧠 يتعلّم منك: أي جو نمت معه أحسن (من جوابك الصبح «كيف نمت؟») */
function learned() {
  const by = {};
  for (const e of st.log) { const q = st.q[e.d]; if (!q || e.m < 20 || !e.k) continue; const b = by[e.k] || (by[e.k] = { n: e.n, k: e.k, s: 0, c: 0 }); b.s += q; b.c++; b.n = e.n; }
  const arr = Object.values(by).map((b) => ({ ...b, avg: b.s / b.c })).filter((b) => b.avg >= 3.5).sort((a, b) => b.avg - a.avg || b.c - a.c);
  const best = arr[0]; if (!best) return null; const u = Object.values(st.usage).find((x) => mixKey(x.mix) === best.k);
  return u ? { ...best, mix: { ...u.mix } } : null;
}
function ritualPlan() {
  if (st.light) return { title: '🛡️ نوم خفيف محمي', mix: { mask: 55, brown: 28, rain: 20 }, timer: 0 };
  const L = learned(); if (L) return { title: L.n, mix: L.mix, timer: st.timer || 60 };
  const keep = Object.keys(st.mix).length && !/^(☕|📺|🎯)/.test(mixName()); if (keep) return null;
  return { ...MOMENTS.find((m) => m.id === 'sleep').plan };
}
function ritual() {
  vib(10); snd.chime(); const p = ritualPlan();
  /* المنبّه شغّال: الصوت يكمّل طول الليل بهدوء، لأن الجوال ممكن يوقّف الصفحة لو سكتت، فما يقدر يصحّيك */
  if (st.wake.on) { const q = p || { title: mixName(), mix: { ...st.mix } }; applyPlan({ ...q, timer: 0, night: false, live: null, breath: null }); }
  else if (p) applyPlan({ ...p, night: false, live: null, breath: null }); else if (!playing) play();
  if (st.wake.on) toast('🌅 بصحّيك ' + fmtT(st.wake.t) + ' بهدوء (خلّ روقان مفتوح والجوال على الشاحن)', 5200);
  setTimeout(() => { if (st.ritB) startBreath(BREATHS[0]); else openNight(); }, 650);
}
function renderNightly() {
  const L = learned(), el = $('#learn');
  if (el) { el.hidden = !L; if (L) { el.innerHTML = ic('sparkle') + '<span>نمت أحسن مع <b></b> (' + AR(Math.round(L.avg * 10) / 10) + ' من ٥)، والطقس يبدأ فيه</span>'; el.querySelector('b').textContent = '«' + L.n.replace(/^\p{Extended_Pictographic}\uFE0F?\s*/u, '') + '»'; } }
  const w = $('#wakeC'); if (w) { w.classList.toggle('on', !!st.wake.on); $('#wakeT').value = st.wake.t; $('#wakeS').textContent = st.wake.on ? 'شغّال: شروق وأجراس تكبر شوي شوي. خلّ روقان مفتوح والجوال على الشاحن' : 'أجراس هادية تكبر شوي شوي، وشروق على الشاشة'; $('#wakeSw').setAttribute('aria-checked', String(!!st.wake.on)); $('#wakeSw').classList.toggle('on', !!st.wake.on); }
  const bd = $('#bedT'); if (bd) { bd.value = st.bed || ''; $('#bedS').textContent = st.bed ? 'نذكّرك بالطقس لما تفتح روقان قريب ' + fmtT(st.bed) : 'حدّد وقتك، ونجهّز لك الطقس كل ليلة'; }
  const rb = $('#ritB'); if (rb) { rb.setAttribute('aria-checked', String(!!st.ritB)); rb.classList.toggle('on', !!st.ritB); }
}
$('#wakeSw').onclick = () => { vib(6); snd.tick(); st.wake.on = !st.wake.on; save(); renderNightly(); if (st.wake.on) { snd.wake(.25); toast('🌅 المنبّه الهادي شغّال ' + fmtT(st.wake.t)); } };
$('#wakeT').onchange = () => { st.wake.t = $('#wakeT').value || '06:30'; st.wake.on = true; save(); renderNightly(); armWake(); toast('🌅 بصحّيك ' + fmtT(st.wake.t)); };
$('#bedT').onchange = () => { st.bed = $('#bedT').value || ''; save(); renderNightly(); renderTonight(); };
$('#ritB').onclick = () => { vib(6); snd.tick(); st.ritB = !st.ritB; save(); renderNightly(); };
$('#wkI').innerHTML = ic('sun'); $('#bdI').innerHTML = ic('clock');
/* كرت «الليلة» بالرئيسية: يطلع قرب وقت نومك (أو بعد ٩ بالليل) */
function renderTonight() {
  const box = $('#tonight'); if (!box) return; const n = new Date(), mins = n.getHours() * 60 + n.getMinutes();
  let near; if (st.bed) { const [h, m] = hm(st.bed); let d = mins - (h * 60 + m); if (d < -720) d += 1440; if (d > 720) d -= 1440; near = d >= -75 && d <= 240; } else near = n.getHours() >= 21 || n.getHours() < 3;
  box.hidden = !near; if (!near) return; const L = learned();
  box.innerHTML = '<span class="tnM"></span><div><small>' + (st.bed ? 'وقت نومك ' + fmtT(st.bed) : 'الليلة') + '</small><b>جاهز لطقس الليلة؟</b><p>' + (L ? 'بنبدأ بجوّك اللي ترتاح معه، وتنفّس دقيقتين، وبعدها شاشة النوم' : 'جو هادي، وتنفّس دقيقتين، وبعدها شاشة النوم') + (st.wake.on ? '، وأصحّيك ' + fmtT(st.wake.t) : '') + '</p></div><button class="btn pri" type="button">' + ic('sleep') + 'ابدأ</button>';
  box.querySelector('button').onclick = () => ritual();
}

/* ---------- 🌅 المنبّه الهادي: شروق على الشاشة وأجراس تكبر شوي شوي ---------- */
let wakeAt = 0, waking = false, wakeIv = 0, wakeT0 = 0, wakePaused = false;
function armWake() {
  if (!st.wake.on) { wakeAt = 0; return; }
  const [h, m] = hm(st.wake.t), d = new Date(); d.setHours(h, m, 0, 0); if (d.getTime() <= Date.now() + 60000) d.setDate(d.getDate() + 1);
  if (!wakeAt || wakeAt < Date.now()) wakeAt = d.getTime();
}
function wakeCheck() { if (!st.wake.on || waking || !wakeAt) return; if (!(nightOn || playing)) return; if (Date.now() >= wakeAt) startWake(); }
function startWake() {
  waking = true; wakeT0 = Date.now(); if (!nightOn) openNight(); const n = $('#night'); n.classList.remove('void'); n.classList.add('dawn'); wake(true);
  $('#dawnS').textContent = 'الساعة ' + fmtT(new Date().getHours() + ':' + new Date().getMinutes()); vib([30, 200, 30]);
  const ring = () => { const k = Math.min(1, (Date.now() - wakeT0) / 150000); snd.wake(k); if (Date.now() - wakeT0 > 60000 && playing && !wakePaused) { wakePaused = true; pause('🌅 صباح الخير'); } if (Date.now() - wakeT0 > 900000) stopWake(false); };
  clearInterval(wakeIv); wakeIv = setInterval(ring, 11000); wakePaused = false; ring();
}
function stopWake(snooze) {
  clearInterval(wakeIv); waking = false; $('#night').classList.remove('dawn');
  if (snooze) { wakeAt = Date.now() + 9 * 60000; toast('😴 ٩ دقايق وأرجع أصحّيك'); if (st.void) $('#night').classList.add('void'); return; }
  wakeAt = 0; st.askedQ = ''; save();
}
$('#dUp').onclick = (e) => { e.stopPropagation(); stopWake(false); if (playing) pause('☀️ صباح الخير'); closeNight(); setTimeout(() => morningAsk(true), 500); };
$('#dSn').onclick = (e) => { e.stopPropagation(); stopWake(true); };

/* ---------- ☀️ «كيف نمت؟»: سؤال واحد الصبح، وروقان يتعلّم منه ---------- */
const QS = [[1, 'تعبان'], [2, 'مو زين'], [3, 'عادي'], [4, 'زين'], [5, 'ممتاز']];
const FACE = (q) => '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="20" cy="20" r="16"/><circle cx="14" cy="17" r="1.6" fill="currentColor" stroke="none"/><circle cx="26" cy="17" r="1.6" fill="currentColor" stroke="none"/><path d="' + ['M13 28c4-4 10-4 14 0', 'M13 27c4-2 10-2 14 0', 'M13 26h14', 'M13 25c4 2 10 2 14 0', 'M12 24c4 5 12 5 16 0'][q - 1] + '"/></svg>';
function morningAsk(force) {
  if (nightOn || brOn || shOn || $('#sheet').classList.contains('on')) return;
  const h = new Date().getHours(), k = NIGHT_KEY(); if (!force && (h < 4 || h > 14)) return;
  if (st.q[k] || (!force && st.askedQ === k)) return;
  const es = st.log.filter((e) => e.d === k), m = es.reduce((a, e) => a + e.m, 0); if (m < 30) return;
  st.askedQ = k; save(); const top = es.sort((a, b) => b.m - a.m)[0];
  sheet('<div class="shTop"><h3>☀️ صباح الخير</h3><button class="ib" type="button" data-x aria-label="إغلاق">' + ic('close') + '</button></div><p class="mq">روّقت معنا <b>' + (m >= 60 ? AR(Math.round(m / 6) / 10) + ' ساعة' : AR(m) + ' دقيقة') + '</b> مع «' + esc(top.n) + '». كيف كان نومك؟</p><div class="qs">' + QS.map(([v, l]) => '<button type="button" data-q="' + v + '">' + FACE(v) + '<span>' + l + '</span></button>').join('') + '</div><p class="note" style="margin:10px 0 0">جوابك يخلّي روقان يعرف أي جو يريّحك أكثر، ويبدأ فيه طقس الليلة.</p>');
  snd.chime();
  $('#sheetC [data-x]').onclick = () => { snd.close(); closeSheet(); };
  $('#sheetC').querySelectorAll('[data-q]').forEach((b) => (b.onclick = () => {
    const q = +b.dataset.q; st.q[k] = q; const ks = Object.keys(st.q); if (ks.length > 120) delete st.q[ks[0]]; save(); vib(12); snd.done(); b.classList.add('on');
    setTimeout(() => { closeSheet(); renderLog(); renderNightly(); toast(q >= 4 ? '🌟 حلو! بنرجع لنفس الجو الليلة' : q <= 2 ? '🤍 الليلة نجرب جو أهدأ، وجرّب «حولي إزعاج» لو فيه صوت يصحّيك' : '👍 تمام، انحفظ'); }, 420);
  }));
}

/* ---------- 😮‍💨 التنفّس ---------- */
let brOn = false, brT = 0, brEnd = 0;
function renderBreaths() {
  const box = $('#brs'); box.innerHTML = '';
  for (const b of BREATHS) { const el = document.createElement('button'); el.type = 'button'; el.innerHTML = ic('breath') + '<b></b><small></small>'; el.querySelector('b').textContent = b.n; el.querySelector('small').textContent = b.d; el.onclick = () => startBreath(b); box.appendChild(el); }
}
function startBreath(b) {
  if (!b) return; brOn = true; clearTimeout(autoT); $('#breath').classList.add('on'); document.body.classList.add('calm'); wake(true); ambSync();
  brEnd = Date.now() + 120000; let i = 0, cyc = 0; const C = $('#bCircle');
  const step = () => {
    if (!brOn) return;
    if (Date.now() >= brEnd && i === 0) { $('#bWord').textContent = 'تصبح على خير 🌙'; $('#bCount').textContent = ''; C.style.transitionDuration = '3s'; C.style.transform = 'scale(.45)'; brT = setTimeout(() => { stopBreath(); if (playing) openNight(); }, 3000); return; }
    const [w, sec, sc] = b.ph[i]; $('#bWord').textContent = w; C.style.transitionDuration = sec + 's'; C.style.transform = 'scale(' + sc + ')';
    vib(w === 'شهيق' ? 25 : w === 'زفير' ? [12, 60, 12] : 8);
    let left = sec; $('#bCount').textContent = AR(left);
    const cnt = setInterval(() => { left--; if (left > 0 && brOn) $('#bCount').textContent = AR(left); else clearInterval(cnt); }, 1000);
    $('#bLeft').textContent = 'الدورة ' + AR(cyc + 1) + '، باقي ' + AR(Math.max(0, Math.ceil((brEnd - Date.now()) / 60000))) + ' د';
    i = (i + 1) % b.ph.length; if (i === 0) cyc++;
    brT = setTimeout(step, sec * 1000);
  };
  $('#bWord').textContent = 'استعد… خذ وضعية مريحة'; $('#bCount').textContent = ''; C.style.transitionDuration = '2s'; C.style.transform = 'scale(.45)';
  brT = setTimeout(step, 2200);
}
function stopBreath() { brOn = false; clearTimeout(brT); $('#breath').classList.remove('on'); if (!nightOn) document.body.classList.remove('calm'); if (!nightOn) wake(false); armAuto(); ambSync(); }
$('#bStop').onclick = stopBreath;

/* ---------- 🛡️ حاجب الإزعاج: يسمع ٨ ثواني ويختار اللي يغطيه ---------- */
let shOn = false, shRaf = 0, shSpec = null, shP = 0, shBusy = false;
const MANUAL = [['جيران وكلام', 'الجيران مزعجين وأبي أنام'], ['شارع وسيارات', 'صوت السيارات والشارع مزعج وأبي أنام'], ['شخير', 'فيه شخير وما أقدر أنام'], ['مكيف وطنين', 'صوت المكيف مزعج وأبي أنام'], ['دق وحفر', 'فيه دق وحفر مزعج']];
function shDraw(now) {
  if (!shOn) return; shRaf = requestAnimationFrame(shDraw);
  const c = $('#shC'), g = c.getContext('2d'), W = c.width, cx = W / 2, R = W * .26;
  g.clearRect(0, 0, W, W);
  const N = 72;
  for (let i = 0; i < N; i++) {
    const a = i / N * Math.PI * 2 - Math.PI / 2;
    let v;
    if (shSpec) { const b = Math.floor(Math.pow(i / N, 1.8) * shSpec.length * .45) + 2; v = Math.max(0, Math.min(1, (shSpec[b] + 100) / 70)); }
    else v = .12 + .08 * Math.sin(now / 600 + i * .5) * Math.sin(now / 900 + i * .2);
    const L = R * (.08 + v * .75);
    g.strokeStyle = 'hsla(' + (190 + v * 90) + ',90%,' + (60 + v * 20) + '%,' + (.35 + v * .65) + ')'; g.lineWidth = W * .012; g.lineCap = 'round';
    g.beginPath(); g.moveTo(cx + Math.cos(a) * R, cx + Math.sin(a) * R); g.lineTo(cx + Math.cos(a) * (R + L), cx + Math.sin(a) * (R + L)); g.stroke();
  }
  const gr = g.createRadialGradient(cx, cx, 0, cx, cx, R * .9); gr.addColorStop(0, 'rgba(103,232,249,.55)'); gr.addColorStop(1, 'rgba(76,29,149,.05)');
  g.fillStyle = gr; g.beginPath(); g.arc(cx, cx, R * .9, 0, 7); g.fill();
  if (shP > 0) { g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = W * .01; g.beginPath(); g.arc(cx, cx, R * .96, -Math.PI / 2, -Math.PI / 2 + shP * Math.PI * 2); g.stroke(); }
}
function shUI(h, p, btns) {
  $('#shH').textContent = h; $('#shP').textContent = p; const row = $('#shR'); row.innerHTML = '';
  for (const [t, cls, fn, icon] of btns) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn ' + (cls || ''); b.innerHTML = (icon ? ic(icon) : '') + '<span></span>'; b.querySelector('span').textContent = t; b.onclick = fn; row.appendChild(b); }
}
function shManual() { shUI('وش اللي يزعجك؟', 'اختر وأنا أجهّز الصوت اللي يغطيه', MANUAL.map(([t, q]) => [t, '', () => { const p = understand(q, { hour: new Date().getHours() }); closeShield(); showPlan({ ...p, src: 'local' }); applyPlan(p); go('now'); }])); }
function openShield() {
  snd.open(); shOn = true; shSpec = null; shP = 0; $('#shield').classList.add('on'); document.body.classList.add('calm'); ambSync(); closePlayer();
  $('#shX').innerHTML = ic('close');
  shUI('🛡️ حولك إزعاج؟', 'بسمع الإزعاج حولك ٨ ثواني، وأحلل نوعه (كلام، سيارات، شخير، طنين…) وأختار الصوت اللي يغطيه بالضبط. حط الجوال مكان ما تنام. ما يتسجّل شي ولا يطلع من جوالك.',
    [['ابدأ الاستماع', 'pri', shListen, 'mic'], ['أختار بنفسي', '', shManual]]);
  cancelAnimationFrame(shRaf); shRaf = requestAnimationFrame(shDraw);
}
async function shListen() {
  if (shBusy) return; shBusy = true;
  const was = playing; if (playing) pause('⏸ وقّفت الصوت عشان أسمع الإزعاج');
  shUI('أسمع…', 'خلّك هادي ثواني، وخلّ الإزعاج يوصل للمايك', []); snd.scan();
  try {
    await wait(was ? 1000 : 150);
    const r = await listen({ ms: 8000, onFrame: (f) => { shSpec = f.spectrum; shP = f.p; } });
    shSpec = null; shP = 0; if (!shOn) return;
    const p = shieldPlan(r); snd.done();
    shUI(p.title, p.why[0] + '. ' + p.why[p.why.length - 1], [['شغّل الحاجب', 'pri', () => { closeShield(); showPlan(p); applyPlan(p); go('now'); }, 'shield'], ['أعد', '', shListen]]);
  } catch (e) {
    shSpec = null; shP = 0;
    shUI('ما قدرت أسمع 🎙️', e && e.name === 'NotAllowedError' ? 'المايك مقفول. اسمح له من إعدادات المتصفح، أو اختر الإزعاج بنفسك' : 'هذا الجهاز ما سمح بالمايك. اختر الإزعاج بنفسك', [['أختار بنفسي', 'pri', shManual]]);
  } finally { shBusy = false; }
}
function closeShield() { shOn = false; cancelAnimationFrame(shRaf); $('#shield').classList.remove('on'); if (!nightOn && !brOn) document.body.classList.remove('calm'); ambSync(); }
$('#shX').onclick = () => { snd.close(); closeShield(); };

/* ---------- 🥽 نظارة الجوال: تجلس جوّا المشهد ---------- */
function vrCan() { return window.isSecureContext !== false && 'DeviceOrientationEvent' in window && ((navigator.maxTouchPoints || 0) > 0 || /[?&]vrtest/.test(location.search)) && Math.min(screen.width, screen.height) < 620; }
let vrMod = null, vrP = null, vrGo = false, shellGo = false;
const vrLoad = () => vrP || (vrP = import('./vr.js').then((m) => { vrMod = m; return m; }).catch((e) => { vrP = null; throw e; }));
const vrHooks = {
  playMix: (m, s) => liveHooks.playMix(m, s), pause: () => pause(), playing: () => playing || wantPlay, ac: () => snd.ac, toast: (t) => toast(t, 6000),
  vol(v) { if (v != null) { st.vol = Math.max(10, Math.min(100, Math.round(v / 10) * 10)); save(); if (audio && playing) try { audio.volume = targetVol(); } catch (e) { /* */ } } return st.vol; },
  timer(v) { if (v != null) { st.timer = v; save(); endAt = playing && v > 0 ? Date.now() + v * 60000 : 0; renderTimers(); tick(); updLeft(); } return st.timer; },
  left: () => (endAt && playing ? Math.max(0, (endAt - Date.now()) / 60000) : 0),
  closed(id) { vrOn = false; setMedia(); if (isLiveOn()) hold(false, id); if (id) setAmb(id); updUI(); renderScenes(); armAuto(); ambSync(); if (playing) try { audio.play().catch(() => {}); } catch (e) { /* */ } },
};
async function enterVr(id) {
  if (vrOn || vrGo) return; vrGo = true; snd.unlock();
  try {
    if (!vrMod) {
      toast('🥽 أجهّز النظارة…', 20000); await vrLoad();
      /* النت بطيء؟ المتصفح يطلب لمسة جديدة عشان يفتح الشاشة الكاملة والصوت */
      if (!shellGo && navigator.userActivation && !navigator.userActivation.isActive) { toast('🥽 جاهزة. اضغط زر النظارة مرة ثانية', 8000); return; }
      $('#toast').classList.remove('on');
    }
    if (nightOn) closeNight(); closePlayer(); clearTimeout(autoT); vrOn = true; if (isLiveOn()) hold(true); ambSync();
    const ok = await vrMod.openVr(id, vrHooks); if (!ok) { vrOn = false; if (isLiveOn()) hold(false, id); ambSync(); }
  } catch (e) { console.error(e); vrOn = false; if (isLiveOn()) hold(false, id); ambSync(); toast('ما قدرت أفتح النظارة. تأكد من النت وجرّب مرة ثانية', 7000); }
  finally { vrGo = false; }
}
if (vrCan()) {
  $('#vrI').innerHTML = ic('vr'); const b = $('#vrB'); b.hidden = false;
  b.onclick = () => { vib(12); let id = st.ambScene; try { id = localStorage.getItem('rawqan_live') || id; } catch (e) { /* */ } enterVr(id); };
  /* نحمّل ملفات النظارة بهدوء أول ما تفتح «مشاهد»، فتدخل بضغطة وحدة */
  const pre = () => { if (location.hash === '#scenes' || isLiveOn()) setTimeout(() => { vrLoad().catch(() => {}); }, 1200); }; addEventListener('hashchange', pre); setTimeout(pre, 1500); b.addEventListener('pointerdown', () => { vrLoad().catch(() => {}); });
  /* 🪐 جاي من «مدار» والنظارة على راسك: ندخل على طول آخر مكان كنت فيه */
  if (/[?&]vrgo=1(&|$)/.test(location.search)) import('../apps/shared/vr-shell.js').then((m) => { if (!m.autoGo()) return; shellGo = true; let id = st.ambScene; try { id = localStorage.getItem('rawqan_live') || id; } catch (e) { /* */ } enterVr(id); }).catch(() => {});
}

/* ---------- 🎬 السينما: فيلم من جوالك داخل النظارة ---------- */
let cineP = null, cineV = null;
const cineLoad = () => cineP || (cineP = import('./cine-ui.js').then((m) => { cineMod = m; return m; }).catch((e) => { cineP = null; throw e; })), cineVr = () => cineV || (cineV = import('./cinema.js').catch((e) => { cineV = null; throw e; }));
const cineHooks = {
  ic, toast: (t) => toast(t, 6000), vr: vrCan(), close: () => { snd.close(); closeSheet(); }, sheet() { sheet(''); return $('#sheetC'); }, pre() { if (vrCan()) cineVr().catch(() => {}); },
  quiet(on) { if (on && playing) pause(); vrOn = on; setMedia(); ambSync(); },
  async start(film) {
    if (vrOn || vrGo) return false; vrGo = true; snd.unlock();
    try {
      const w = $('#toast').classList.contains('on'); toast('🥽 أجهّز السينما…', 20000); const m = await cineVr(); if (!w) $('#toast').classList.remove('on');
      if (navigator.userActivation && !navigator.userActivation.isActive) { toast('🎬 جاهزة. اضغط «ابدأ بالنظارة» مرة ثانية', 8000); return false; }
      if (nightOn) closeNight(); closePlayer(); clearTimeout(autoT); vrOn = true; ambSync();
      const ok = await m.openFilm(film, { ...vrHooks, closed() { vrHooks.closed(''); if (cineMod) cineMod.back(); } }); if (!ok) { vrOn = false; ambSync(); } return ok;
    } catch (e) { console.error(e); vrOn = false; ambSync(); toast('ما قدرت أفتح السينما. تأكد من النت وجرّب مرة ثانية', 7000); return false; }
    finally { vrGo = false; }
  },
};
{ const b = $('#cinB'); $('#cinI').innerHTML = ic('film'); b.onclick = () => { vib(12); snd.open(); cineLoad().then((m) => m.open(cineHooks)).catch(() => toast('ما قدرت أفتح السينما. تأكد من النت', 6000)); }; if (isTV()) b.hidden = true; }

/* ---------- 🎬 المشاهد الحيّة ---------- */
const liveHooks = {
  playMix(mix, sc) { if (mixKey(st.mix) !== mixKey(mix)) { st.mix = clean({ ...mix }); st.title = sc ? sc.e + ' ' + sc.n : ''; st.titleKey = mixKey(st.mix); st.scene = ''; changed(true); } if (!playing) play(); },
  pause() { pause(); }, playing: () => playing || wantPlay, plus: (f) => plusOk(f),
  scene(id) { setAmb(id); }, vr: vrCan() ? (id) => enterVr(id) : null,
  closed() { updUI(); renderScenes(); armAuto(); ambSync(); },
};
/* تكبير سلس: الصورة تطلع من البطاقة وتكبر لين تملأ الشاشة، وبعدها يبدأ المشهد الحي */
function zoomLive(card, id, mix, fromEl) {
  if (nightOn) closeNight(); closePlayer(); snd.open();
  const go2 = () => { history.replaceState(null, '', '?live=' + id + location.hash); openLive(id, liveHooks, false, mix || undefined); ambSync(); };
  const src = card && card.querySelector('img');
  const r = (src || fromEl || document.body).getBoundingClientRect();
  if (REDUCED || !r.width) { go2(); return; }
  const z = $('#zoom');
  z.style.cssText = 'display:block;left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px;border-radius:24px;background-color:#05061a;background-image:url(live/' + id + '.webp)';
  const an = z.animate([{ left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', borderRadius: '24px', opacity: src ? 1 : .4 }, { left: '0px', top: '0px', width: innerWidth + 'px', height: innerHeight + 'px', borderRadius: '0px', opacity: 1 }], { duration: 560, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' });
  an.onfinish = () => { go2(); setTimeout(() => { const f = z.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 600, fill: 'forwards' }); f.onfinish = () => { z.style.display = 'none'; an.cancel(); f.cancel(); }; }, 250); };
}
addEventListener('popstate', () => { if (isLiveOn() && !/live=/.test(location.search)) import('./live.js').then((m) => m.close()); });

/* ---------- 🌌 الخلفية الحيّة ---------- */
const amb = ambient($('#amb'));
function setAmb(id) { if (!LIVE.some((s) => s.id === id)) return; st.ambScene = id; save(); amb.set(id); renderFeat(); }
function ambSync() {
  const vis = amb.ok && st.amb;
  document.body.classList.toggle('noamb', !vis); $('#amb').classList.toggle('on', vis);
  const run = vis && !REDUCED && !document.hidden && !vrOn && !isLiveOn() && !nightOn && !brOn && !shOn;
  if (run) amb.start(); else amb.stop();
}

/* ---------- لمسة تفاعلية: توهج يتبع الإصبع على البطاقات ---------- */
addEventListener('pointermove', (e) => { const g = e.target.closest && e.target.closest('.glow'); if (!g) return; const r = g.getBoundingClientRect(); g.style.setProperty('--mx', (e.clientX - r.left) + 'px'); g.style.setProperty('--my', (e.clientY - r.top) + 'px'); }, { passive: true });
addEventListener('pointerdown', (e) => { const g = e.target.closest && e.target.closest('.glow'); if (!g) return; const r = g.getBoundingClientRect(); g.style.setProperty('--mx', (e.clientX - r.left) + 'px'); g.style.setProperty('--my', (e.clientY - r.top) + 'px'); g.classList.add('hot'); setTimeout(() => g.classList.remove('hot'), 500); }, { passive: true });

/* ---------- تحديث الواجهة ---------- */
function updUI() {
  const busy = !playing && (wantPlay || !!job);
  const icon = playing ? 'pause' : 'play';
  $('#orb').innerHTML = busy ? '<span class="think" style="justify-content:center"><i></i><i></i><i></i></span>' : ic(icon); $('#orb').setAttribute('aria-label', playing ? 'إيقاف' : 'تشغيل');
  $('#miniPP').innerHTML = busy ? '<span class="think"><i></i><i></i><i></i></span>' : ic(icon); $('#miniPP').setAttribute('aria-label', playing ? 'إيقاف' : 'تشغيل');
  $('#nPP').innerHTML = ic(icon) + (playing ? 'إيقاف' : 'تشغيل');
  document.body.classList.toggle('playing', playing); snd.duck(playing);
  const n = mixName(); $('#pName').textContent = n; $('#miniName').textContent = n;
  const sc = SCENES.find((s) => mixKey(s.mix) === mixKey(st.mix)); const amS = LIVE.find((s) => s.id === st.ambScene);
  $('#miniArt').style.setProperty('--g', sc ? sc.g : 'linear-gradient(135deg,#4c1d95,#0e7490)');
  $('#miniArt').innerHTML = amS && /^(☕|📺|🔥|🌧️|🌌|🌙|🏕️|🏔️|🌲|🕯️|🐠)/.test(n) ? '<img alt="" src="live/' + amS.id + '.webp">' : (n.match(/^\p{Extended_Pictographic}/u) || ['🌙'])[0];
  const pp = document.querySelector('#plan [data-pp]'); if (pp) { pp.innerHTML = ic(icon) + '<span>' + (playing ? 'إيقاف' : busy ? 'يجهّز…' : 'تشغيل') + '</span>'; }
  if ($('#player').classList.contains('on')) renderLvls();
  updLeft(); renderScenes();
}

/* ---------- البداية ---------- */
$('#logo').innerHTML = LOGO; $('#sparkI').innerHTML = ic('sparkle'); $('#micB').innerHTML = ic('mic'); $('#askGo').innerHTML = ic('send');
[['#moI', 'sparkle'], ['#recI', 'heart'], ['#scI', 'wave'], ['#reI', 'globe'], ['#liI', 'sparkle'], ['#brI', 'breath'], ['#lgI', 'chart'], ['#acI', 'me'], ['#stI', 'gear']].forEach(([s, i]) => { $(s).innerHTML = ic(i); });
if (!st.ambScene) st.ambScene = byHour(new Date().getHours());
renderTabs(); greet(); renderSugs(); renderMoments(); renderRecs(); renderFeat(); renderLives(); renderReals(); renderSceneTabs(); renderScenes(); renderGroups(); renderTiles();
renderTimers(); renderBreaths(); renderLog(); renderLight(); renderNightly(); renderTonight(); renderPlus(); renderOpts(); updUI(); setMedia();
amb.set(st.ambScene); ambSync();
/* ✦ شاشة الدخول: الشعار يتنفّس ويطلع الاسم، وبعدها تنكشف الواجهة بهدوء */
{
  const qp = new URLSearchParams(location.search), sp = $('#splash'), direct = qp.get('live') != null, fromM = qp.get('from') === 'midar';
  if (fromM) { qp.delete('from'); try { history.replaceState(null, '', location.pathname + (qp.toString() ? '?' + qp : '') + location.hash); } catch (e) { /* */ } }
  const reveal = () => { show(location.hash.slice(1) || 'now'); $('#mini').classList.remove('hide'); setTimeout(morningAsk, 1400); };
  if (!sp || REDUCED || direct) { if (sp) sp.remove(); reveal(); }
  else {
    sp.querySelector('.sl').innerHTML = LOGO;
    /* جاي من «مدار»: الشاشة نفسها كانت معروضة هناك، فنكمّل منها (بدون ما تعيد الحركة) والكورد يستقر */
    if (fromM) { sp.classList.add('held'); snd.unlock(); snd.arrive(); }
    let gone = false; const end = () => { if (gone) return; gone = true; sp.classList.add('out'); reveal(); setTimeout(() => sp.remove(), 1000); };
    setTimeout(end, fromM ? 650 : 1500); sp.addEventListener('pointerdown', end);
  }
}
setInterval(() => { greet(); renderTonight(); }, 60000);
/* الرجوع لـ«مدار»: الشاشة تغمق بهدوء مع نفَس، والبوابة تطلع من نفس اللون */
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href="/"]'); if (!a || e.ctrlKey || e.metaKey) return; e.preventDefault();
  snd.leave(); document.body.classList.add('leaving'); setTimeout(() => { location.href = tvLink() ? '/tv/' : '/?from=rawqan'; }, 520);
});
addEventListener('pageshow', (e) => { if (e.persisted) document.body.classList.remove('leaving'); });
setInterval(wakeCheck, 15000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { wakeCheck(); setTimeout(morningAsk, 900); } });
/* رابط مباشر للتلفزيون: ?live=fire يفتح المشهد على طول، وضغطة وحدة تشغّل الصوت (المتصفح يمنع الصوت بدون ضغطة) */
{ const q = new URLSearchParams(location.search).get('live'); if (q != null) { openLive(q, liveHooks, true); ambSync(); } }
/* نجهّز آخر جو من البداية بهدوء: لما تضغط تشغيل يشتغل على طول */
cacheGet(mixKey(st.mix)).then((r) => { if (r) prepare(); else setTimeout(() => { if (!audio && !job) prepare(); }, 900); });
try { if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {}); } catch (e) { /* */ }
/* الحساب: نعرف لو مسجّل (بهدوء بعد ما تفتح الصفحة) */
setTimeout(() => { if (st.cloud) auth(); }, 2500);
window.__rq = { st, ritual, startWake, stopWake, morningAsk, learned, get wakeAt() { return wakeAt; }, get playing() { return playing; }, get ready() { return readyKey === mixKey(st.mix) && !!audio; }, get audio() { return audio; }, prepare, play, pause, openNight, closeNight, openShield, closeShield, ask, applyPlan, go, SCENES, LIVE };
