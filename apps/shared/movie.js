/* 🎞️ محرّك الأفلام المشترك: فيلم من ملفات جوالك (ما ينرفع لأي مكان) أو رابط مباشر.
   - يتذكّر وين وقفت بكل فيلم، ويقرا ملفات الترجمة srt/vtt (وعربي ويندوز القديم بعد).
   - يعرف الأفلام المجسمة (صورتين جنب بعض أو فوق بعض) و١٨٠° و٣٦٠° من اسم الملف ومقاسه.
   - يقول لك بصراحة لو الملف صيغته ما يفهمها المتصفح.
   هنا ما فيه رسم: الصورة عنصر <video>، وكل مكان يعرضها بطريقته. */
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const KEY = 'nw_films', MAX = 14;
const VID = /\.(mp4|m4v|mov|webm|mkv|ogv|3gp|avi|ts|m2ts|mpg|mpeg|wmv|flv)$/i, SUB = /\.(srt|vtt|sub|txt|ass|ssa)$/i;
export const isVideo = (f) => !!f && (/^video\//.test(f.type || '') || VID.test(f.name || ''));
export const isSub = (f) => !!f && !isVideo(f) && SUB.test(f.name || '') && f.size < 6e6;
export const cleanName = (s) => String(s || '').replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[_.]+/g, ' ').replace(/[\u0000-\u001f\u200e\u200f\u202a-\u202e\u2066-\u2069<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 60) || 'فيلم';
export function hms(s) { s = Math.max(0, Math.floor(Number.isFinite(s) ? s : 0)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = s % 60, p = (n) => String(n).padStart(2, '0'); return (h ? h + ':' + p(m) : m) + ':' + p(x); }

/* ---------- وين وقفت (بهالجهاز بس) ---------- */
const hash = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h.toString(36); };
const n0 = (v, a, b, d) => (Number.isFinite(v) && v >= a && v <= b ? v : d);
const cleanRec = (r) => (r && typeof r === 'object' && /^[a-z0-9-]{1,30}$/.test(r.id || '') ? { id: r.id, n: cleanName(r.n), t: n0(r.t, 0, 4e5, 0), d: n0(r.d, 0, 4e5, 0), at: n0(r.at, 0, 1e14, 0), p: ['flat', '180', '360'].includes(r.p) ? r.p : '', s: [0, 1, 2].includes(r.s) ? r.s : -1, so: n0(r.so, -600, 600, 0), u: typeof r.u === 'string' && /^https:\/\//.test(r.u) && r.u.length < 2048 ? r.u : '' } : null);
export function films() { let a = null; try { a = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { a = null; } return (Array.isArray(a) ? a : []).map(cleanRec).filter(Boolean).sort((x, y) => y.at - x.at).slice(0, MAX); }
export function forget(id) { try { localStorage.setItem(KEY, JSON.stringify(films().filter((x) => x.id !== id))); } catch (e) { /* */ } }
function keep(r) { try { localStorage.setItem(KEY, JSON.stringify([r, ...films().filter((x) => x.id !== r.id)].slice(0, MAX))); } catch (e) { /* وضع خاص */ } }

/* ---------- نوع الصورة ---------- */
/* p: شاشة عادية أو ١٨٠ أو ٣٦٠. s: ٠ عادي، ١ صورتين جنب بعض، ٢ فوق بعض */
export function guess(name, w = 0, h = 0) {
  const n = ' ' + String(name || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ') + ' ', a = w && h ? w / h : 0, has = (r) => r.test(n);
  let p = 'flat', s = 0;
  if (has(/ (vr ?180|180x180|180 ?(vr|3d|sbs|lr)|fb180|mono180) /) || (has(/ 180 /) && has(/ vr /))) p = '180'; else if (has(/ (vr ?360|360x180|360 ?(vr|3d|tb|ou|video)|mono360|equirectangular) /) || (has(/ 360 /) && has(/ vr /))) p = '360';
  /* الاختصارات القصيرة (ou, tb, lr) نصدّقها بس لو الاسم فيه 3D أو VR، عشان ما نغلط بفيلم عادي */
  const d3 = p !== 'flat' || has(/ (3d|vr|stereo) /);
  if (has(/ (h ?sbs|f ?sbs|sbs|half sbs|full sbs|side by side) /) || (d3 && has(/ (3dh|lr) /))) s = 1; else if (has(/ (h ou|f ou|hou|h ?tab|over under|top bottom) /) || (d3 && has(/ (ou|tab|tb|3dv) /))) s = 2;
  else if (p === '180') s = 1; else if (p === '360' && a && a < 1.3) s = 2; else if (p === 'flat' && a > 3.3) s = 1;
  return { p, s };
}
/* نسبة الصورة اللي تشوفها كل عين (نص الصورة ممكن يكون مضغوط أو كامل) */
export function aspect(w, h, s) { const a = w && h ? w / h : 16 / 9; if (s === 1) return a > 2.7 ? a / 2 : a; if (s === 2) return a < 1.25 ? a * 2 : a; return a; }

/* ---------- الترجمة ---------- */
/* الترميز: UTF-8 أول، وإذا ما ركبت فهي غالباً عربي ويندوز القديم */
export function decode(buf) {
  const b = new Uint8Array(buf);
  if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b); if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder('utf-16be').decode(b);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch (e) { /* مو UTF-8 */ } try { return new TextDecoder('windows-1256').decode(b); } catch (e) { return new TextDecoder().decode(b); }
}
const TM = '(?:(\\d{1,3}):)?(\\d{1,2}):(\\d{1,2})[.,](\\d{1,3})', LINE = new RegExp(TM + '\\s*-+>\\s*' + TM), sec = (m, i) => (+(m[i] || 0)) * 3600 + (+m[i + 1]) * 60 + (+m[i + 2]) + (+(m[i + 3] + '00').slice(0, 3)) / 1000;
const strip = (s) => s.replace(/\{[^}]*\}/g, '').replace(/<[^>]{0,80}>/g, '').replace(/\\[Nn]/g, '\n').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '‹').replace(/&gt;/g, '›').replace(/&amp;/g, '&').replace(/[\u0000-\u0009\u000b-\u001f\u202a-\u202e\u2066-\u2069]/g, '');
export function parseSubs(txt) {
  const out = [], L = String(txt || '').replace(/^\ufeff/, '').replace(/\r\n?/g, '\n').split('\n'), add = (a, b, t) => { t = strip(t).split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 4).join('\n'); if (t && b > a && out.length < 9000) out.push({ a, b: Math.min(b, a + 20), t: t.slice(0, 260) }); };
  for (let i = 0; i < L.length; i++) {
    const m = LINE.exec(L[i]);
    if (m) { const T = []; while (++i < L.length && L[i].trim() && !LINE.test(L[i])) T.push(L[i]); if (i < L.length && LINE.test(L[i])) { if (/^\s*\d+\s*$/.test(T[T.length - 1] || '')) T.pop(); i--; } add(sec(m, 1), sec(m, 5), T.join('\n')); continue; }
    if (/^Dialogue:/i.test(L[i])) { const c = L[i].split(','), q = (s) => { const x = /(\d+):(\d+):(\d+)[.](\d+)/.exec(s || ''); return x ? sec(x, 1) : NaN; }, a = q(c[1]), b = q(c[2]); if (Number.isFinite(a) && Number.isFinite(b)) add(a, b, c.slice(9).join(',')); }
  }
  return out.sort((x, y) => x.a - y.a);
}

/* ---------- الفيلم ---------- */
/* آخر الفيلم (الأسماء): لو وصلت هنا نعتبره خلص وما نقول «كمّل» */
const tail = (d) => clamp(d * 0.04, 5, 240);

export class Film {
  /* on(ev): 'ready' عرفنا المقاس، 'play'، 'pause'، 'end'، 'err' (this.err فيه الكلام)، 'mute' الصوت صيغته مو مفهومة، 'cue' تغيّرت الترجمة، 'wait' */
  constructor(on) {
    this.on = on || (() => {}); this.cues = []; this.cue = ''; this.ci = 0; this.so = 0; this.subOn = true; this.err = ''; this.fmt = { p: 'flat', s: 0 }; this.name = ''; this.id = ''; this.st = 0; this.want = false; this.bad = 0;
    const v = this.v = document.createElement('video'); v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', ''); v.preload = 'auto'; v.disableRemotePlayback = true;
    const L = this.L = { loadedmetadata: () => this.meta(), play: () => this.on('play'), pause: () => { this.save(); this.on('pause'); }, ended: () => { this.want = false; this.save(); this.on('end'); }, waiting: () => this.on('wait'), playing: () => { this.chkT = 2.5; this.on('go'); }, error: () => this.fail() };
    for (const k in L) v.addEventListener(k, L[k]);
  }
  get dur() { const d = this.v.duration; return Number.isFinite(d) ? d : 0; }
  get time() { return this.v.currentTime || 0; }
  get paused() { return this.v.paused; }
  get w() { return this.v.videoWidth; }
  get h() { return this.v.videoHeight; }
  openFile(f) { this.file = f; this.src = ''; this.id = 'f' + hash(f.name + '|' + f.size); this.raw = f.name; this.name = cleanName(f.name); this.load(this.blob = URL.createObjectURL(f)); }
  openUrl(u) { this.file = null; this.src = u; this.id = 'u' + hash(u); let n = u; try { n = decodeURIComponent(new URL(u).pathname.split('/').pop()) || new URL(u).hostname; } catch (e) { /* */ } this.raw = n; this.name = cleanName(n); this.v.crossOrigin = 'anonymous'; this.load(u); }
  load(u) { this.err = ''; this.ready = false; const r = films().find((x) => x.id === this.id); this.rec = r || null; this.so = r ? r.so : 0; this.v.src = u; this.v.load(); }
  meta() {
    const g = guess(this.raw, this.w, this.h), r = this.rec; this.fmt = { p: (r && r.p) || g.p, s: r && r.s >= 0 ? r.s : g.s };
    /* ما فيه صورة؟ الملف انفتح بس صيغة صورته مو مفهومة */
    if (!this.w) { this.err = 'pic'; this.on('err'); return; }
    this.at0 = r && r.t > 20 && this.dur && r.t < this.dur - tail(this.dur) ? Math.max(0, r.t - 4) : 0; if (this.at0) this.seek(this.at0);
    this.ready = true; this.on('ready');
  }
  fail() { if (this.gone || !this.v.getAttribute('src')) return; const c = this.v.error ? this.v.error.code : 0; this.err = this.src ? (c === 2 ? 'net' : 'link') : c === 3 ? 'broken' : 'type'; this.on('err'); }
  play() { this.want = true; const p = this.v.play(); return p ? p.then(() => true).catch((e) => { if (e && e.name === 'NotAllowedError') this.on('tap'); return false; }) : Promise.resolve(true); }
  pause() { this.want = false; this.v.pause(); }
  toggle() { if (this.paused) { if (this.dur && this.time > this.dur - 0.4) this.seek(0); this.play(); } else this.pause(); }
  seek(t) { t = clamp(t, 0, this.dur ? this.dur - 0.05 : 4e5); this.to = t; try { this.v.currentTime = t; } catch (e) { /* */ } this.ci = 0; this.sub(true); }
  vol(v) { if (v != null) this.v.volume = clamp(Math.round(v * 10) / 10, 0, 1); return this.v.volume; }
  rate(r) { if (r != null) { this.v.playbackRate = r; try { this.v.preservesPitch = true; } catch (e) { /* */ } } return this.v.playbackRate; }
  async subFile(f) { const c = parseSubs(decode(await f.arrayBuffer())); if (!c.length) return 0; this.cues = c; this.ci = 0; this.subOn = true; this.subName = cleanName(f.name); this.cue = ''; this.sub(true); return c.length; }
  /* الترجمة اللي وقتها الحين (بحث ثنائي بعد القفز، وخطوة وحدة وهو ماشي) */
  sub(force) {
    let t = ''; const C = this.cues;
    if (this.subOn && C.length) {
      const x = this.time - this.so; if (force || !C[this.ci] || C[this.ci].a > x) { let a = 0, b = C.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (C[m].a <= x) a = m; else b = m - 1; } this.ci = a; }
      while (C[this.ci + 1] && C[this.ci + 1].a <= x) this.ci++; const c = C[this.ci], q = C[this.ci - 1]; if (c && c.a <= x && c.b > x) t = q && q.b > x && q.a <= x && q.t !== c.t ? q.t + '\n' + c.t : c.t;
    }
    if (t !== this.cue) { this.cue = t; this.on('cue'); }
  }
  /* كل فريم: الترجمة، ونحفظ مكانك كل ٥ ثواني، ونتأكد إن الصوت طالع فعلاً */
  tick(dt) {
    if (this.cues.length) this.sub(false);
    if (!this.paused && (this.st += dt) > 5) { this.st = 0; this.save(); }
    if (this.chkT > 0 && !this.paused && (this.chkT -= dt) <= 0) { const v = this.v; if (v.webkitAudioDecodedByteCount === 0 && !this.mt && (v.audioTracks ? v.audioTracks.length > 0 : v.webkitVideoDecodedByteCount > 0)) { this.mt = true; this.on('mute'); } }
  }
  save() { if (!this.id || !this.ready || this.noSave) return; const d = this.dur, t = this.time; keep({ id: this.id, n: this.name, t: d && t > d - tail(d) ? 0 : t, d, at: Date.now(), p: this.fmt.p, s: this.fmt.s, so: this.so, u: this.src || '' }); }
  close() { this.save(); this.gone = true; const v = this.v; for (const k in this.L) v.removeEventListener(k, this.L[k]); try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e) { /* */ } v.remove(); if (this.blob) { URL.revokeObjectURL(this.blob); this.blob = ''; } }
}
export const ERR = {
  type: 'صيغة هالملف ما يفهمها متصفح جوالك. الأضمن ملف MP4 صورته H.264 وصوته AAC', pic: 'انفتح الملف بس صورته بصيغة ما يفهمها المتصفح. الأضمن MP4 بصيغة H.264',
  broken: 'فيه جزء خربان بالملف وما قدرنا نكمّل', link: 'الرابط ما اشتغل. لازم يكون رابط ملف فيديو مباشر (mp4 أو webm) والموقع يسمح بعرضه برّا', net: 'النت انقطع وأنا أحمّل الفيلم',
};
export const MUTE = 'الصورة شغّالة بس صوت هالملف بصيغة ما يفهمها المتصفح (غالباً AC3 أو DTS). حوّل الصوت إلى AAC ويشتغل';

/* ---------- نفتح الملفات ---------- */
/* اختيار من الجوال: الفيلم ومعه ملف الترجمة لو تبي (تقدر تختار الاثنين مرة وحدة) */
export function pick(accept = 'video/*,.mkv,.srt,.vtt,.ass,application/x-subrip,text/plain', many = true) {
  return new Promise((res) => {
    const i = document.createElement('input'); i.type = 'file'; if (accept) i.accept = accept; i.multiple = many; i.style.cssText = 'position:fixed;left:-99px;top:0;width:1px;height:1px;opacity:0'; document.body.appendChild(i);
    let done = false; const end = (f) => { if (done) return; done = true; i.remove(); res(f); }; i.onchange = () => end([...(i.files || [])]); i.addEventListener('cancel', () => end([])); i.click();
  });
}
/* نتذكّر «مقبض» الملف (مو الفيلم نفسه) لو المتصفح يسمح، عشان «كمّل» بضغطة */
const canH = () => typeof window.showOpenFilePicker === 'function' && 'indexedDB' in window;
const idb = (mode, f) => new Promise((res) => { try { const q = indexedDB.open('nw_films', 1); q.onupgradeneeded = () => q.result.createObjectStore('h'); q.onerror = () => res(null); q.onsuccess = () => { const db = q.result; try { const t = db.transaction('h', mode), r = f(t.objectStore('h')); t.oncomplete = () => { res(r ? r.result : null); db.close(); }; t.onerror = t.onabort = () => { res(null); db.close(); }; } catch (e) { res(null); db.close(); } }; } catch (e) { res(null); } });
export async function pickFilm() {
  if (canH()) {
    try {
      const H = await window.showOpenFilePicker({ multiple: true, types: [{ description: 'فيلم وترجمة', accept: { 'video/*': ['.mp4', '.m4v', '.mov', '.webm', '.mkv', '.ogv', '.3gp', '.avi'], 'text/plain': ['.srt', '.vtt', '.ass', '.txt'] } }] }), F = [];
      for (const h of H) { const f = await h.getFile(); F.push(f); if (isVideo(f)) { const id = 'f' + hash(f.name + '|' + f.size), old = films().map((x) => x.id); idb('readwrite', (s) => { s.put(h, id); const k = s.getAllKeys(); k.onsuccess = () => { for (const x of k.result) if (x !== id && !old.includes(x)) s.delete(x); }; }); } }
      return F;
    } catch (e) { if (e && e.name === 'AbortError') return []; }
  }
  return pick();
}
/* نرجع نفتح نفس الملف: لازم من ضغطة، والمتصفح ممكن يسألك «تسمح؟» */
export async function again(id) { if (!canH()) return null; const h = await idb('readonly', (s) => s.get(id)); if (!h || !h.getFile) return null; try { if (h.queryPermission && (await h.queryPermission({ mode: 'read' })) !== 'granted' && (await h.requestPermission({ mode: 'read' })) !== 'granted') return null; return await h.getFile(); } catch (e) { return null; } }
export async function canAgain(id) { if (!canH()) return false; const h = await idb('readonly', (s) => s.get(id)); return !!(h && h.getFile); }
/* رابط مباشر: https بس، بدون اسم مستخدم داخل الرابط. ومواقع المشاهدة ما تشتغل كذا */
export function cleanLink(s) { let u = null; try { u = new URL(String(s || '').trim()); } catch (e) { return { err: 'هذا مو رابط' }; } if (u.protocol !== 'https:' || u.username || u.password || u.href.length > 2000) return { err: 'لازم الرابط يبدأ بـ https://' }; if (/(^|\.)(youtube\.com|youtu\.be|netflix\.com|shahid\.net|primevideo\.com|disneyplus\.com|tiktok\.com|instagram\.com|osnplus\.com|x\.com|facebook\.com)$/i.test(u.hostname)) return { err: 'مواقع المشاهدة ما تسمح بعرض أفلامها داخل النظارة. اختر ملف من جوالك أو رابط ملف مباشر' }; return { u: u.href }; }

/* نرسم سطور الترجمة بأسفل لوحة: خط أبيض بحدّ أسود، ونلفّ السطر الطويل، وكل سطر باتجاه لغته. ترجع ارتفاع الكتابة */
const FONT = '"IBM Plex Sans Arabic", system-ui, "Segoe UI", Tahoma, sans-serif', RTL = /[\u0590-\u08ff]/;
export function paintSub(g, W, H, text, fs, mw) {
  const lh = fs * 1.34, L = []; g.clearRect(0, 0, W, H); g.font = `700 ${fs}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  for (const p of String(text).split('\n')) { let c = ''; for (const w of p.split(' ')) { const q = c ? c + ' ' + w : w; if (c && g.measureText(q).width > mw) { L.push(c); c = w; } else c = q; } if (c) L.push(c); }
  const A = L.slice(0, Math.max(2, Math.floor((H - 20) / lh)));
  A.forEach((x, i) => { g.direction = RTL.test(x) ? 'rtl' : 'ltr'; const y = H - 14 - (A.length - i - 0.5) * lh; g.strokeStyle = 'rgba(0,0,0,.92)'; g.lineWidth = fs * 0.17; g.strokeText(x, W / 2, y, W - 20); g.fillStyle = '#fbf7ee'; g.fillText(x, W / 2, y, W - 20); });
  return A.length * lh;
}
