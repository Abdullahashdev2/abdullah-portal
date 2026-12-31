/* 🎬 صفحة السينما بروقان: تختار الفيلم (وملف الترجمة لو تبي)، وتشوفه بالنظارة أو بشاشة الجوال.
   الفيلم يبقى بجوالك: نقراه مباشرة من مكانه، وما ينرفع لأي سيرفر. */
import { Film, films, forget, pickFilm, pick, again, canAgain, isVideo, isSub, cleanLink, cleanName, aspect, hms, ERR } from '../apps/shared/movie.js';

const AR = (n) => String(n).replace(/[0-9]/g, (c) => '٠١٢٣٤٥٦٧٨٩'[c]), T = (s) => AR(hms(s));
const KINDS = [['flat', 0, 'عادي'], ['flat', 1, 'مجسم: جنب بعض'], ['flat', 2, 'مجسم: فوق بعض'], ['180', 1, 'حولك ١٨٠°'], ['360', 0, 'حولك ٣٦٠°']];
let H = null, film = null, box = null, busy = false, tok = 0;
const $ = (s) => box.querySelector(s), mk = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };

export function open(h) { H = h; box = h.sheet(); if (film && !film.err) ready(); else home(); }
/* الصفحة انقفلت: نحرّر الفيلم (الذاكرة ومفكّك الفيديو) */
export function hide() { if (busy) return; tok++; if (film) { film.close(); film = null; } if (flat) flatOff(); }
export function back() { if (film && box) { mount(); ready(); } }

const top = (t) => { const d = mk('div', 'shTop'), b = mk('button', 'ib'); b.type = 'button'; b.setAttribute('aria-label', 'إغلاق'); b.innerHTML = H.ic('close'); b.onclick = () => H.close(); d.append(mk('h3', '', t), b); return d; };
const btn = (t, c, f, ico) => { const b = mk('button', 'btn ' + (c || '')); b.type = 'button'; if (ico) b.innerHTML = H.ic(ico); b.append(mk('span', '', t)); b.onclick = f; return b; };

function home(msg) {
  box.replaceChildren(top('🎬 السينما')); const w = mk('div', 'cine'); box.append(w);
  w.append(mk('p', 'cineP', 'اختر فيلم من جوالك، وينعرض على شاشة سينما ضخمة قدّامك داخل النظارة.')); if (msg) { const e = mk('p', 'cineErr', msg); e.setAttribute('role', 'alert'); w.append(e); }
  w.append(btn('اختر الفيلم', 'pri big', choose, 'film')); w.append(mk('p', 'note', 'عندك ملف ترجمة (srt)؟ اختره مع الفيلم بنفس المرة. والفيلم يبقى بجوالك وما ينرفع لأي مكان.'));
  const L = films().filter((f) => f.t > 20 || f.u).slice(0, 4);
  if (L.length) { w.append(mk('h4', 'cineH', 'كمّل من وين وقفت')); const l = mk('div', 'cineL'); w.append(l); for (const f of L) l.append(row(f)); }
  const d = mk('details', 'cineD'), f = mk('form', 'saveRow'), i = mk('input'), go = btn('افتح', '', null); go.type = 'submit'; d.append(mk('summary', '', 'عندي رابط فيديو مباشر')); i.dir = 'ltr'; i.placeholder = 'https://…/film.mp4'; i.inputMode = 'url'; i.autocomplete = 'off'; i.setAttribute('aria-label', 'رابط الفيديو');
  f.onsubmit = (e) => { e.preventDefault(); const r = cleanLink(i.value); if (r.err) { H.toast(r.err); i.focus(); return; } load(null, r.u, []); }; f.append(i, go); d.append(f, mk('p', 'note', 'لازم يكون رابط ملف (mp4 أو webm). مواقع المشاهدة مثل يوتيوب ونتفلكس ما تسمح بعرض أفلامها داخل النظارة، وهذي حماية منهم.')); w.append(d);
}
function row(f) {
  const r = mk('div', 'cineR'), b = mk('button', 'cineGo'), t = mk('span', 'cineT'), p = mk('i'), x = mk('button', 'ib'); b.type = x.type = 'button'; t.append(mk('b', '', f.n), mk('small', '', f.d ? T(f.t) + ' من ' + T(f.d) : 'رابط')); p.style.setProperty('--p', f.d ? Math.min(100, (f.t / f.d) * 100) + '%' : '0%'); b.append(t, p); x.innerHTML = H.ic('close'); x.setAttribute('aria-label', 'شيله من القائمة'); x.onclick = () => { forget(f.id); r.remove(); };
  b.onclick = async () => { if (f.u) return load(null, f.u, []); const q = await again(f.id); if (q) load(q, '', []); else { H.toast('اختر نفس الملف من جوالك، ويكمّل من ' + T(f.t)); choose(); } }; r.append(b, x); return r;
}
async function choose() { let F = []; try { F = await pickFilm(); } catch (e) { F = []; } if (!F.length) return; const v = F.find(isVideo), s = F.filter(isSub); if (!v) { if (s.length && film) return addSub(s[0]); H.toast(s.length ? 'هذا ملف ترجمة. اختر الفيلم معه' : 'هذا مو ملف فيديو'); return; } load(v, '', s); }
async function addSub(f) { if (!film) return; const n = await film.subFile(f).catch(() => 0); H.toast(n ? '💬 الترجمة جاهزة: ' + AR(n) + ' سطر' : 'ما قدرت أقرا ملف الترجمة. لازم يكون srt أو vtt'); if (film && film.ready) ready(); }

function load(file, url, subs) {
  const my = ++tok; if (film) film.close(); const F = film = new Film((e) => { if (my !== tok) return; if (e === 'ready') ready(); else if (e === 'err') { const m = ERR[F.err] || ERR.type; F.close(); film = null; home(m); } });
  box.replaceChildren(top('🎬 ' + (file ? cleanName(file.name) : 'رابط'))); box.append(mk('p', 'cineP', '⏳ أجهّز الفيلم…'));
  if (file) F.openFile(file); else F.openUrl(url); if (subs.length) F.subFile(subs[0]).then((n) => { if (my === tok) { if (!n) H.toast('ما قدرت أقرا ملف الترجمة'); else if (F.ready) ready(); } }).catch(() => {});
  setTimeout(() => { if (my === tok && film === F && !F.ready && !F.err) { box.append(mk('p', 'note', 'طوّل؟ الملف كبير أو صيغته غريبة. تقدر ترجع وتختار غيره.'), btn('فيلم ثاني', '', () => { F.close(); film = null; tok++; home(); })); } }, 9000);
}
function mount() { const p = $('.cineV'); if (p && film) { film.v.removeAttribute('style'); film.v.controls = false; p.prepend(film.v); } }
function ready() {
  const F = film; if (!F || !F.ready) return; box.replaceChildren(top('🎬 ' + F.name)); const w = mk('div', 'cine'); box.append(w); H.pre();
  const v = mk('div', 'cineV'); v.append(F.v, mk('span', '', T(F.dur))); w.append(v); F.v.removeAttribute('style');
  if (F.at0 > 0) { const r = mk('p', 'cineP'), b = btn('من البداية', 'sm', () => { F.at0 = 0; F.seek(0); ready(); }); r.append(mk('span', '', 'بنكمّل من ' + T(F.at0) + ' '), b); w.append(r); }
  if (H.vr) w.append(btn('ابدأ بالنظارة', 'pri big', () => start(), 'vr')); w.append(btn(H.vr ? 'شوفه بشاشة الجوال' : 'شوفه هنا', H.vr ? 'big' : 'pri big', () => flatOn(), 'play'));
  if (!H.vr) w.append(mk('p', 'note', 'السينما داخل النظارة تشتغل من الجوال: افتح روقان بجوالك واختر الفيلم من هناك.'));
  const s = mk('div', 'cineS'); s.append(mk('span', '', F.cues.length ? '💬 ' + (F.subName || 'الترجمة') : '💬 بدون ترجمة'), btn(F.cues.length ? 'غيّرها' : 'اختر ملف الترجمة', 'sm', async () => { const f = (await pick('', false))[0]; if (f) addSub(f); })); w.append(s);
  const c = mk('div', 'chips'); c.setAttribute('role', 'group'); c.setAttribute('aria-label', 'نوع الفيلم'); for (const [p, q, n] of KINDS) { const on = F.fmt.p === p && (p === 'flat' ? F.fmt.s === q : true), b = mk('button', 'chip' + (on ? ' on' : ''), n); b.type = 'button'; b.setAttribute('aria-pressed', on); b.onclick = () => { F.fmt = { p, s: q }; F.save(); ready(); }; c.append(b); } w.append(mk('h4', 'cineH', 'نوع الفيلم'), c, btn('فيلم ثاني', '', () => { F.close(); film = null; tok++; home(); }));
}
async function start() {
  if (busy || !film) return; busy = true;
  /* لازم الصوت ينفتح من نفس ضغطتك (المتصفح ما يسمح غير كذا)، وبعدها نوقّفه لين تنفتح الستارة */
  const F = film; F.v.play().then(() => { if (!F.want) F.v.pause(); }).catch(() => {}); let ok = false; try { ok = await H.start(F); } catch (e) { ok = false; } busy = false; if (!ok && film) { F.pause(); mount(); }
}

/* ---------- بشاشة الجوال ---------- */
let flat = null;
function flatOn() {
  const F = film; if (!F || flat) return; const d = flat = mk('div', 'cineF'), s = mk('div', 'cineC'), x = mk('button', 'ib'); x.type = 'button'; x.innerHTML = H.ic('close'); x.setAttribute('aria-label', 'إغلاق'); x.onclick = flatOff; d.append(F.v, s, x); document.body.append(d); F.v.controls = true; F.v.setAttribute('controlslist', 'nofullscreen noremoteplayback'); F.play(); H.quiet(true);
  const old = F.on; F.on = (e) => { if (e === 'cue') { s.replaceChildren(...F.cue.split('\n').filter(Boolean).map((l) => { const q = mk('span', '', l); q.dir = 'auto'; return q; })); } else if (e === 'mute') H.toast('الصورة شغّالة بس الصوت بصيغة ما يفهمها المتصفح (AC3 أو DTS)'); else old(e); }; d._old = old;
  let l = 0; const t = (n) => { if (!flat) return; F.tick(Math.min(0.2, (n - l) / 1000)); l = n; requestAnimationFrame(t); }; requestAnimationFrame((n) => { l = n; t(n); });
  if (d.requestFullscreen) d.requestFullscreen({ navigationUI: 'hide' }).then(() => { const a = aspect(F.w, F.h, 0); if (a > 1 && screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {}); d._fs = true; }).catch(() => {});
  d._k = (e) => { if (e.key === 'Escape') { e.stopPropagation(); flatOff(); } }; d._f = () => { if (d._fs && !document.fullscreenElement) flatOff(); }; document.addEventListener('keydown', d._k, true); document.addEventListener('fullscreenchange', d._f); x.focus();
}
function flatOff() { const d = flat; if (!d) return; flat = null; document.removeEventListener('keydown', d._k, true); document.removeEventListener('fullscreenchange', d._f); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); try { screen.orientation.unlock(); } catch (e) { /* */ } H.quiet(false); if (film) { film.on = d._old; film.pause(); film.at0 = film.time > 20 ? film.time : 0; film.v.controls = false; if (box) ready(); } d.remove(); }
