/* 🌙 روقان: الواجهة والتشغيل */
import { SOUNDS, GROUPS, EVENTFUL, renderMix, cacheGet, cachePut, mixKey, clean, needsNet } from './engine.js';
import { LIVE, openLive, isLiveOn } from './live.js';

const $ = (s) => document.querySelector(s);
const AR = (n) => Number(n).toLocaleString('ar-EG');
const NAME = Object.fromEntries(SOUNDS.map(([id, l]) => [id, l]));

/* ---------- المشاهد الجاهزة ---------- */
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
  { id: '478', n: '٤ · ٧ · ٨', d: 'للنوم السريع', ph: [['شهيق', 4, 1], ['احبس', 7, 1], ['زفير', 8, .45]] },
  { id: 'res', n: '٦ بالدقيقة', d: 'يهدّي القلب', ph: [['شهيق', 5, 1], ['زفير', 5, .45]] },
  { id: 'box', n: 'الصندوق', d: '٤ · ٤ · ٤ · ٤', ph: [['شهيق', 4, 1], ['احبس', 4, 1], ['زفير', 4, .45], ['احبس', 4, .45]] },
];

/* ---------- الحالة (تنحفظ بالجوال) ---------- */
const KEY = 'rawqan_v1';
const st = (() => {
  const d = { mix: { r_piano: 60, window: 35 }, scene: 'بيانو ومطر', timer: 60, ease: true, void: true, auto: true, vib: true, light: false, vol: 100, favs: [], log: [], tab: 'all', grp: 'music' };
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) Object.assign(d, s); else { const o = JSON.parse(localStorage.getItem('sb_sleep') || 'null'); if (o) { d.timer = o.timer ?? d.timer; d.light = !!o.light; } } } catch (e) { /* */ }
  d.mix = clean(d.mix); if (!Object.keys(d.mix).length) d.mix = { r_piano: 60, window: 35 };
  return d;
})();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* */ } };

/* ---------- رسائل ---------- */
let toastT = 0;
function toast(t, ms = 4200) { $('#toastT').textContent = t; $('#toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('#toast').classList.remove('on'), ms); }
$('#toastX').onclick = () => $('#toast').classList.remove('on');

/* ---------- التشغيل ---------- */
let audio = null, url = '', loopInfo = { loop: 60, reps: 4 }, playing = false, wantPlay = false, job = null, readyKey = '', startedAt = 0, endAt = 0, tickIv = 0;
const mixName = () => { const sc = SCENES.find((s) => mixKey(s.mix) === mixKey(st.mix)) || st.favs.find((f) => mixKey(f.mix) === mixKey(st.mix)); return sc ? (sc.e ? sc.e + ' ' : '💾 ') + sc.n : Object.keys(st.mix).map((k) => NAME[k]).slice(0, 2).join(' + ') + (Object.keys(st.mix).length > 2 ? ' +' : ''); };
function status(t) { $('#status').textContent = t; }
function progress(p) { $('#prg').style.strokeDashoffset = String(540 * (1 - p)); }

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
      catch (e) { console.error(e); job = null; progress(0); wantPlay = false; status(navigator.onLine === false && needsNet(st.mix).length ? '📴 الموسيقى تحتاج نت أول مرة بس. جرّب مشهد بدون موسيقى' : 'ما قدرت أجهّز الصوت 😕 جرّب مرة ثانية'); updUI(); return; }
      if (!res) { job = null; progress(0); wantPlay = false; status('اختر صوت واحد على الأقل 🎧'); if (audio && playing) pause(); updUI(); return; }
      cachePut(k, res);
    }
    const u = URL.createObjectURL(res.blob), old = audio, oldUrl = url;
    /* مشغّلين يتبادلون عند نفس النقطة بالصوت: ما فيه أي قطع (apps/shared/seamless-audio.js) */
    const a = new window.SeamlessAudio(u, res.loop, res.reps); a.volume = 0;
    audio = a; url = u; readyKey = k; loopInfo = { loop: res.loop, reps: res.reps }; job = null; progress(0);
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
function tick() {
  if (!playing || !audio) return;
  if (endAt && Date.now() >= endAt) { pause('🌙 انتهى المؤقت. تصبح على خير'); closeNight(); return; }
  try { audio.volume = targetVol(); } catch (e) { /* */ }
  logTick(); updClock(); updLeft();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) { tick(); updClock(); if (nightOn) wake(!st.void); } });

/* ---------- شاشة القفل والتحكم من الإشعار ---------- */
let art = '';
function artwork() {
  if (art) return art; const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 512, 512); gr.addColorStop(0, '#312e81'); gr.addColorStop(1, '#070a1a'); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  g.fillStyle = '#fde68a'; g.beginPath(); g.arc(300, 220, 120, 0, 7); g.fill(); g.fillStyle = '#272a6b'; g.beginPath(); g.arc(355, 182, 108, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,255,255,.85)'; [[90, 90, 3], [150, 330, 2], [430, 390, 3], [400, 80, 2], [70, 430, 2], [220, 420, 2]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); });
  g.fillStyle = '#e0e7ff'; g.font = 'bold 60px system-ui'; g.textAlign = 'center'; g.fillText('روقان', 256, 470); art = c.toDataURL('image/png'); return art;
}
function setMedia() {
  if (!('mediaSession' in navigator)) return;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({ title: mixName(), artist: '🌙 روقان ونوم', album: 'روقان', artwork: [{ src: artwork(), sizes: '512x512', type: 'image/png' }] });
    navigator.mediaSession.setActionHandler('play', () => play()); navigator.mediaSession.setActionHandler('pause', () => pause()); navigator.mediaSession.setActionHandler('stop', () => pause());
  } catch (e) { /* */ }
}

/* ---------- إبقاء الشاشة شغّالة (بس لو تبي الساعة) ---------- */
let lock = null;
async function wake(on) {
  try { if (on && 'wakeLock' in navigator && !document.hidden) { if (!lock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } } else if (!on && lock) { await lock.release(); lock = null; } } catch (e) { lock = null; }
}

/* ---------- شاشة النوم ---------- */
let nightOn = false, autoT = 0, peekT = 0;
function openNight() { nightOn = true; const n = $('#night'); n.classList.add('on'); n.classList.toggle('void', !!st.void); n.classList.remove('peek'); document.body.classList.add('calm'); updClock(); wake(!st.void); updLeft(); }
function closeNight() { nightOn = false; $('#night').classList.remove('on', 'peek'); document.body.classList.remove('calm'); wake(false); }
function armAuto() { clearTimeout(autoT); if (st.auto && playing && !nightOn) autoT = setTimeout(() => { if (playing && !nightOn && !isLiveOn() && !document.hidden && !$('#sheet').classList.contains('on') && !brOn) openNight(); }, 30000); }
['pointerdown', 'keydown', 'scroll'].forEach((ev) => addEventListener(ev, () => { if (!nightOn) armAuto(); }, { passive: true }));
$('#night').addEventListener('click', (e) => {
  if (e.target.closest('#nBar')) return; const n = $('#night');
  n.classList.add('peek'); clearTimeout(peekT); peekT = setTimeout(() => n.classList.remove('peek'), 5000);
});
$('#nBack').onclick = () => closeNight();
$('#nPP').onclick = () => { if (playing) pause(); else play(); $('#nPP').textContent = playing ? '⏸ إيقاف' : '▶ تشغيل'; };
function updClock() { const n = new Date(); const h = n.getHours(), m = n.getMinutes(); $('#nTime').textContent = (h % 12 || 12) + ':' + String(m).padStart(2, '0'); }
function updLeft() {
  const t = endAt && playing ? '⏳ يطفي بعد ' + AR(Math.max(1, Math.round((endAt - Date.now()) / 60000))) + ' دقيقة' : playing ? '🎧 ' + mixName() : '';
  $('#nLeft').textContent = t; $('#leftT').textContent = endAt && playing ? t.replace('⏳ ', '') : ''; $('#miniSub').textContent = playing ? (endAt ? t.replace('⏳ ', '') : '🎧 شغّال') : (wantPlay || job ? '⏳ يجهّز…' : 'موقوف');
}

/* ---------- سجل الليالي ---------- */
let cur = null;
const nightOf = (t) => { const d = new Date(t - 12 * 3600e3); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
function logStart() { if (cur) return; cur = { d: nightOf(Date.now()), s: Date.now(), m: 0, n: mixName() }; st.log.push(cur); if (st.log.length > 90) st.log.splice(0, st.log.length - 90); save(); }
function logTick() { if (!cur) return; cur.m = Math.round((Date.now() - cur.s) / 60000); if (!playing) { if (cur.m < 1) st.log.splice(st.log.indexOf(cur), 1); cur = null; } save(); renderLog(); }
function renderLog() {
  const days = []; const now = Date.now(); for (let i = 6; i >= 0; i--) { const t = now - i * 864e5; const k = nightOf(t); const m = st.log.filter((x) => x.d === k).reduce((a, x) => a + x.m, 0); days.push([new Date(t - 12 * 3600e3), m]); }
  const mx = Math.max(60, ...days.map((d) => d[1]));
  $('#bars').innerHTML = days.map(([d, m]) => '<div><em>' + (m ? (m >= 60 ? AR(Math.round(m / 6) / 10) + 'س' : AR(m) + 'د') : '') + '</em><i class="' + (m ? '' : 'z') + '" style="height:' + Math.max(4, 88 * m / mx) + 'px"></i><span>' + d.toLocaleDateString('ar-SA-u-nu-arab', { weekday: 'short' }) + '</span></div>').join('');
  let streak = 0; for (let i = 0; i < 60; i++) { const k = nightOf(now - i * 864e5); const m = st.log.filter((x) => x.d === k).reduce((a, x) => a + x.m, 0); if (m >= 10) streak++; else if (i > 0) break; }
  const tot = st.log.reduce((a, x) => a + x.m, 0); const fav = Object.entries(st.log.reduce((a, x) => { a[x.n] = (a[x.n] || 0) + x.m; return a; }, {})).sort((a, b) => b[1] - a[1])[0];
  $('#stats').innerHTML = '<div><b>' + AR(streak) + '</b><small>ليالي ورا بعض</small></div><div><b>' + AR(Math.round(tot / 60)) + '</b><small>ساعة كلها</small></div><div><b style="font-size:15px;line-height:1.9">' + (fav ? fav[0] : '—') + '</b><small>الأكثر عندك</small></div>';
}

/* ---------- الواجهة ---------- */
function updUI() {
  const busy = !playing && (wantPlay || !!job);
  $('#orbIc').textContent = playing ? '⏸' : busy ? '⏳' : '▶'; $('#orb').setAttribute('aria-label', playing ? 'إيقاف' : 'تشغيل');
  $('#miniPP').textContent = playing ? '⏸' : busy ? '⏳' : '▶';
  document.body.classList.toggle('playing', playing);
  $('#mixName').textContent = mixName(); $('#miniName').textContent = mixName();
  $('#layers').innerHTML = Object.entries(st.mix).map(([k, v]) => '<span>' + NAME[k] + ' · ' + AR(v) + '٪</span>').join('');
  $('#nPP').textContent = playing ? '⏸ إيقاف' : '▶ تشغيل';
  updLeft(); renderScenes();
}
function chips(box, items, isOn, on) { box.innerHTML = ''; items.forEach(([v, l]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = l; if (isOn(v)) b.className = 'on'; b.onclick = () => on(v); box.appendChild(b); }); }
function renderTimers() { chips($('#timers'), TIMERS, (v) => st.timer === v, (v) => { st.timer = v; save(); endAt = playing && v > 0 ? Date.now() + v * 60000 : 0; renderTimers(); tick(); updLeft(); if (st.light && v) toast('🛡️ للنوم الخفيف الأفضل «بدون» مؤقت: الصوت الثابت طول الليل يحميك من الأصوات المفاجئة'); }); }
function renderTabs() { chips($('#sceneTabs'), TABS, (v) => st.tab === v, (v) => { st.tab = v; save(); renderTabs(); renderScenes(); }); }
function renderScenes() {
  const box = $('#scenes'); box.innerHTML = '';
  const list = st.tab === 'mine' ? st.favs.map((f, i) => ({ ...f, e: '💾', d: Object.keys(f.mix).map((k) => NAME[k]).join(' · '), g: 'linear-gradient(135deg,#4338ca,#0f172a 70%)', fav: i })) : SCENES.filter((s) => st.tab === 'all' || s.t.split(' ').includes(st.tab));
  if (!list.length) { box.innerHTML = '<div class="card note" style="grid-column:1/-1">ما عندك مزيجات محفوظة للحين. سوّ مزيجك من «اصنع مزيجك» تحت، واضغط «💾 احفظ المزيج».</div>'; return; }
  for (const s of list) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'scene' + (mixKey(s.mix) === mixKey(st.mix) ? ' on' : ''); b.style.setProperty('--g', s.g);
    b.innerHTML = '<span class="e"></span><b></b><small></small>'; b.querySelector('.e').textContent = s.e; b.querySelector('b').textContent = s.n; b.querySelector('small').textContent = s.d;
    if (mixKey(s.mix) === mixKey(st.mix)) { const bd = document.createElement('span'); bd.className = 'bd'; bd.textContent = playing ? '🎧 شغّال' : '✓ مختار'; b.appendChild(bd); }
    b.onclick = () => pickScene(s);
    if (s.fav != null) { const x = document.createElement('span'); x.className = 'del'; x.setAttribute('role', 'button'); x.setAttribute('aria-label', 'حذف'); x.textContent = '🗑️'; x.onclick = (e) => { e.stopPropagation(); st.favs.splice(s.fav, 1); save(); renderScenes(); toast('انحذف المزيج'); }; b.appendChild(x); }
    box.appendChild(b);
  }
}
function pickScene(s) {
  const same = mixKey(s.mix) === mixKey(st.mix);
  if (same && playing) { pause(); renderScenes(); return; }
  st.mix = { ...s.mix }; st.scene = s.n; save(); changed(true);
  if (st.light && Object.keys(st.mix).some((k) => EVENTFUL.has(k))) toast('⚠️ هذا المشهد فيه نغمات. للنوم الخفيف جرّب «نومي خفيف» أو «نوم عميق»');
  if (!playing) play();
}
function renderGroups() { chips($('#groupTabs'), Object.entries(GROUPS), (v) => st.grp === v, (v) => { st.grp = v; save(); renderGroups(); renderTiles(); }); }
function renderTiles() {
  const box = $('#tiles'); box.innerHTML = '';
  for (const [id, l, g, kind] of SOUNDS) {
    if (g !== st.grp) continue;
    const v = +st.mix[id] || 0; const [e, ...rest] = l.split(' ');
    const t = document.createElement('div'); t.className = 'tile' + (v ? ' on' : '') + (st.light && EVENTFUL.has(id) ? ' dim' : ''); t.setAttribute('role', 'button'); t.tabIndex = 0;
    t.innerHTML = '<span class="e"></span><b></b>' + (kind === 'r' ? '<span class="net" title="عزف حقيقي">🎻</span>' : '') + (st.light && EVENTFUL.has(id) ? '<span class="w">⚠️</span>' : '');
    t.querySelector('.e').textContent = e; t.querySelector('b').textContent = rest.join(' ');
    if (v) { const r = document.createElement('input'); r.type = 'range'; r.min = 5; r.max = 100; r.step = 5; r.value = v; r.setAttribute('aria-label', 'مستوى ' + l); r.onclick = (ev) => ev.stopPropagation(); r.oninput = () => { st.mix[id] = +r.value; updUI(); }; r.onchange = () => changed(); t.appendChild(r); }
    const toggle = () => { if (st.mix[id]) delete st.mix[id]; else { if (Object.keys(st.mix).length >= 6) { toast('أقصى شي ٦ أصوات مع بعض، عشان يبقى هادي'); return; } st.mix[id] = kind === 's' ? 45 : 55; } st.scene = ''; changed(); renderTiles(); };
    t.onclick = toggle; t.onkeydown = (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); toggle(); } };
    box.appendChild(t);
  }
}
let reT = 0;
function changed(now) { save(); updUI(); clearTimeout(reT); if (!Object.keys(st.mix).length) { if (playing) pause('اختر صوت واحد على الأقل 🎧'); return; } reT = setTimeout(prepare, now ? 0 : 700); }

$('#orb').onclick = () => { if (playing) pause(); else if (wantPlay) { wantPlay = false; status('⏸ لغيت التشغيل'); updUI(); } else play(); };
$('#miniPP').onclick = () => $('#orb').click();
$('#nightB').onclick = () => { if (!playing && !wantPlay) play(); openNight(); };
$('#miniNight').onclick = () => $('#nightB').click();
$('#saveB').onclick = () => { const b = $('#saveBox'); b.hidden = !b.hidden; if (!b.hidden) { $('#saveName').value = ''; $('#saveName').focus(); } };
$('#saveOk').onclick = () => {
  const n = $('#saveName').value.replace(/[<>]/g, '').trim().slice(0, 24) || 'مزيجي ' + AR(st.favs.length + 1);
  st.favs = st.favs.filter((f) => mixKey(f.mix) !== mixKey(st.mix)); st.favs.unshift({ n, mix: { ...st.mix } }); if (st.favs.length > 12) st.favs.length = 12;
  st.tab = 'mine'; save(); $('#saveBox').hidden = true; renderTabs(); renderScenes(); updUI(); toast('💾 انحفظ «' + n + '» بمزيجاتي');
};
$('#saveName').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('#saveOk').click(); });

/* الشريط الصغير يطلع لما تنزل تحت زر التشغيل */
new IntersectionObserver(([e]) => $('#mini').classList.toggle('on', !e.isIntersecting)).observe($('.orbWrap'));

/* ---------- الإعدادات ---------- */
function sheet(on) { $('#sheet').classList.toggle('on', on); $('#sheetBg').classList.toggle('on', on); if (on) renderSheet(); }
function renderSheet() {
  [['#swLight', 'light'], ['#swEase', 'ease'], ['#swVoid', 'void'], ['#swAuto', 'auto'], ['#swVib', 'vib']].forEach(([s, k]) => { $(s).classList.toggle('on', !!st[k]); $(s).setAttribute('aria-pressed', String(!!st[k])); });
  $('#vol').value = st.vol; $('#volT').textContent = AR(st.vol) + '٪ من صوت الجوال';
}
$('#setB').onclick = () => sheet(true); $('#sheetX').onclick = () => sheet(false); $('#sheetBg').onclick = () => sheet(false);
const flip = (k, after) => () => { st[k] = !st[k]; save(); renderSheet(); if (after) after(); };
$('#swLight').onclick = flip('light', () => {
  if (st.light) { st.void = true; st.timer = 0; endAt = 0; if (Object.keys(st.mix).some((k) => EVENTFUL.has(k))) { st.mix = { mask: 60, m_drone: 30 }; changed(true); } toast('🛡️ صار: صوت ثابت طول الليل، بدون مؤقت، وظلام تام'); }
  save(); renderSheet(); renderTimers(); renderTiles(); updUI();
});
$('#swEase').onclick = flip('ease', tick); $('#swVoid').onclick = flip('void'); $('#swAuto').onclick = flip('auto', armAuto); $('#swVib').onclick = flip('vib');
$('#vol').oninput = (e) => { st.vol = +e.target.value; $('#volT').textContent = AR(st.vol) + '٪ من صوت الجوال'; if (audio && playing) try { audio.volume = targetVol(); } catch (er) { /* */ } };
$('#vol').onchange = save;

/* تثبيت كتطبيق */
let instEv = null;
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); instEv = e; $('#instOpt').hidden = false; });
if (!standalone && /iphone|ipad/i.test(navigator.userAgent)) { $('#instOpt').hidden = false; $('#instT').textContent = 'من سفاري: زر المشاركة ⬆️ ثم «إضافة إلى الشاشة الرئيسية»'; $('#instB').hidden = true; }
$('#instB').onclick = async () => { if (!instEv) return; instEv.prompt(); try { await instEv.userChoice; } catch (e) { /* */ } instEv = null; $('#instOpt').hidden = true; };

/* ---------- التنفّس ---------- */
let brOn = false, brT = 0, brEnd = 0;
function renderBreaths() {
  const box = $('#brs'); box.innerHTML = '';
  for (const b of BREATHS) { const el = document.createElement('button'); el.type = 'button'; el.innerHTML = '<span style="font-size:24px">😮‍💨</span><b></b><small></small>'; el.querySelector('b').textContent = b.n; el.querySelector('small').textContent = b.d; el.onclick = () => startBreath(b); box.appendChild(el); }
}
function startBreath(b) {
  brOn = true; clearTimeout(autoT); $('#breath').classList.add('on'); document.body.classList.add('calm'); wake(true);
  brEnd = Date.now() + 120000; let i = 0, cyc = 0; const C = $('#bCircle');
  const step = () => {
    if (!brOn) return;
    if (Date.now() >= brEnd && i === 0) { $('#bWord').textContent = 'تصبح على خير 🌙'; $('#bCount').textContent = ''; C.style.transitionDuration = '3s'; C.style.transform = 'scale(.45)'; brT = setTimeout(() => { stopBreath(); if (playing) openNight(); }, 3000); return; }
    const [w, sec, sc] = b.ph[i]; $('#bWord').textContent = w; C.style.transitionDuration = sec + 's'; C.style.transform = 'scale(' + sc + ')';
    if (st.vib && navigator.vibrate) try { navigator.vibrate(w === 'شهيق' ? 25 : w === 'زفير' ? [12, 60, 12] : 8); } catch (e) { /* */ }
    let left = sec; $('#bCount').textContent = AR(left);
    const cnt = setInterval(() => { left--; if (left > 0 && brOn) $('#bCount').textContent = AR(left); else clearInterval(cnt); }, 1000);
    $('#bLeft').textContent = 'الدورة ' + AR(cyc + 1) + ' · باقي ' + AR(Math.max(0, Math.ceil((brEnd - Date.now()) / 60000))) + ' د';
    i = (i + 1) % b.ph.length; if (i === 0) cyc++;
    brT = setTimeout(step, sec * 1000);
  };
  $('#bWord').textContent = 'استعد… خذ وضعية مريحة'; $('#bCount').textContent = ''; C.style.transitionDuration = '2s'; C.style.transform = 'scale(.45)';
  brT = setTimeout(step, 2200);
}
function stopBreath() { brOn = false; clearTimeout(brT); $('#breath').classList.remove('on'); if (!nightOn) document.body.classList.remove('calm'); if (!nightOn) wake(false); armAuto(); }
$('#bStop').onclick = stopBreath;

/* ---------- 🎬 مشاهد حيّة للشاشة ---------- */
const liveHooks = {
  playMix(mix) { const k = mixKey(mix); if (mixKey(st.mix) !== k) { st.mix = { ...mix }; st.scene = ''; changed(true); } if (!playing) play(); },
  pause() { pause(); }, playing: () => playing || wantPlay, closed() { updUI(); renderScenes(); armAuto(); },
};
function renderLive() {
  const box = $('#lives'); box.innerHTML = '';
  for (const sc of LIVE) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'live';
    b.innerHTML = '<img alt="" loading="lazy" src="live/' + sc.id + '.webp"><span class="e"></span><b></b><small></small>';
    b.querySelector('.e').textContent = sc.e; b.querySelector('b').textContent = sc.n; b.querySelector('small').textContent = sc.d;
    b.onclick = () => { if (nightOn) closeNight(); history.replaceState(null, '', '?live=' + sc.id); openLive(sc.id, liveHooks, false); };
    box.appendChild(b);
  }
}
$('#tvB').onclick = async () => {
  const u = location.origin + location.pathname + '?live=' + LIVE[0].id;
  try { if (navigator.share) { await navigator.share({ title: 'روقان 📺', url: u }); return; } } catch (e) { return; }
  try { await navigator.clipboard.writeText(u); toast('📋 نسخت الرابط. افتحه بمتصفح التلفزيون'); } catch (e) { toast(u); }
};
addEventListener('popstate', () => { if (isLiveOn() && !/live=/.test(location.search)) import('./live.js').then((m) => m.close()); });

/* ---------- البداية ---------- */
function greet() { const h = new Date().getHours(); $('#hi').textContent = h < 5 ? 'تأخّر الوقت… خلّنا نهدّيك 🌙' : h < 12 ? 'صباح الخير ☀️ وقت روقان' : h < 17 ? 'وقت قيلولة أو روقان 🌤️' : h < 20 ? 'مساء الخير 🌆' : 'تصبح على خير… جاهز للنوم؟ 🌙'; }
greet(); renderTimers(); renderTabs(); renderScenes(); renderGroups(); renderTiles(); renderBreaths(); renderLog(); updUI(); setMedia(); renderLive();
/* رابط مباشر للتلفزيون: ?live=fire يفتح المشهد على طول، وضغطة وحدة تشغّل الصوت (المتصفح يمنع الصوت بدون ضغطة) */
{ const q = new URLSearchParams(location.search).get('live'); if (q != null) openLive(q, liveHooks, true); }
/* نجهّز آخر مزيج من البداية بهدوء: لما تضغط تشغيل يشتغل على طول */
cacheGet(mixKey(st.mix)).then((r) => { if (r) prepare(); else setTimeout(() => { if (!audio && !job) prepare(); }, 900); });
try { if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {}); } catch (e) { /* */ }
window.__rq = { st, get playing() { return playing; }, get ready() { return readyKey === mixKey(st.mix) && !!audio; }, get audio() { return audio; }, prepare, play, pause, openNight, closeNight, SCENES, LIVE };
