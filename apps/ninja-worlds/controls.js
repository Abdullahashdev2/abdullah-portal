// 🎮 التحكم والشاشة: محرّر أماكن (كل زر وعدّاد تحرّكه وتكبّره وتخبّيه) + عصا حركة قابلة للتخصيص بالكامل
// يحفظ بالجهاز (localStorage). التحريك يستخدم خاصيتي translate و scale المستقلتين، فما يخرّب تموضع الأزرار حسب الموقف.

import { hap } from './haptics.js'; /* 📳 مفتاح الاهتزاز العام (الإعدادات) يحكم اهتزاز العصا برضو */
const $ = (s) => document.querySelector(s);
const LS = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } };

// العناصر اللي تنرتّب
export const ITEMS = [
  ['#joy', '🕹️ عصا الحركة'], ['#jumpBtn', 'زر القفز'], ['#atkBtn', 'زر الضرب'], ['#rollBtn', 'زر التدحرج'], ['#actBtn', 'زر الشيل/التفاعل'],
  ['#aimBtn', 'زر التصويب'], ['#throwBtn', 'زر الرمي'], ['#proneBtn', 'زر الانبطاح'], ['#flyBtn', 'زر الطيران'], ['#ropeBtn', 'زر الخطّاف'], ['#rewBtn', 'زر قدرة العالم (⏪ ارجع · 🙃 اقلب · 🌙 لمعة · 🔗 اوصل)'], ['#spBtn', 'زر القوة الخاصة'], ['#zoomBtns', 'أزرار التكبير'],
  ['#pauseBtn', 'زر الإيقاف'], ['#hearts', 'القلوب'], ['#shards', 'الجواهر'], ['#coins', 'النجوم'], ['#wname', 'اسم العالم'],
  ['#radar', 'الرادار'], ['#noiseM', 'عدّاد الصوت'], ['#phase', 'حالة الإنذار'], ['#ammo', 'الذخيرة'], ['#timer', 'المؤقت'],
  ['#battleHud', 'عدّاد القتلى'], ['#moraleHud', 'شريط الفريقين'], ['#offHud', 'شريط القائد'], ['#rageBar', 'شريط الإعصار'],
  ['#bossbar', 'شريط الزعيم'], ['#breath', 'شريط النَّفَس'], ['#sanity', 'شريط الثبات'],
];

export const JDEF = { mode: 'float', size: 1, sens: 1, dead: 0.08, look: 'pro', alpha: 1, run: false, vib: true, area: 0.45, hx: 0.15, hy: 0.7 };
export const J = Object.assign({}, JDEF, LS('nw_joy') || {});
/* ١٨: العصا الجديدة «احترافي» صارت الأصل (اللي ما غيّرها يشوفها مرة وحدة) */
if (!J.v18) { if (J.look === 'sky') J.look = 'pro'; J.v18 = 1; }
let L = LS('nw_layout') || {}; // { '#id': {x, y, s, o, h} }
export const G = Object.assign({ bsz: 1, bop: 1, cam: 1, head: 1, body: 1, spd: 0.7 }, LS('nw_btns') || {});
// ↺ مرة وحدة: نرجّع الكاميرا والحجم للأصل (نسخ قديمة حفظت «قريبة» بدون ما يختارها اللاعب، فصارت الحركة تبان سريعة)
if (!G.v2) { G.cam = 1; G.head = 1; G.body = 1; G.v2 = 1; LS('nw_btns', G); }

const els = () => ITEMS.map(([s, n]) => [s, n, $(s)]).filter((x) => x[2]);
const inBtns = (el) => !!(el && el.closest && el.closest('.btns'));

export function applyLayout(lay = L) {
  for (const [s, n, el] of els()) {
    if (s === '#joy') continue; el.dataset.lyl = n; const v = lay[s] || {};
    el.style.translate = v.x || v.y ? `${v.x || 0}px ${v.y || 0}px` : '';
    el.style.scale = v.s && v.s !== 1 ? String(v.s) : '';
    if (v.o != null && v.o !== 1) el.style.setProperty('--lo', v.o); else el.style.removeProperty('--lo');
    el.classList.toggle('lyO', v.o != null && v.o !== 1); el.classList.toggle('lyHide', !!v.h); el.dataset.ly = '1';
  }
  const b = $('.btns'); if (b) { b.style.scale = G.bsz !== 1 ? String(G.bsz) : ''; b.style.opacity = G.bop !== 1 ? String(G.bop) : ''; }
  applyJoy();
}
export function applyJoy() {
  const j = $('#joy'); if (!j) return; const c = document.body.classList;
  ['pro', 'sky', 'gold', 'fire', 'glass', 'neon', 'min'].forEach((k) => c.toggle('joy-' + k, J.look === k));
  j.style.setProperty('--js', J.size); j.style.setProperty('--ja', J.alpha);
  c.toggle('joy-fixed', J.mode !== 'float');
  if (J.mode !== 'float' && !joyBusy) placeHome();
  const h = document.querySelector('.joyhint'); if (h) h.style.display = J.mode !== 'float' ? 'none' : '';
}
let joyBusy = false;
export function home() {
  /* 📱 بالطولي وبالمكان الأصلي: العصا على نفس دائرة «حرّك هنا» تحت يسار (مو بنص الشاشة) */
  if (innerWidth < innerHeight && J.hx === JDEF.hx && J.hy === JDEF.hy) return { x: 73, y: innerHeight - 85 };
  return { x: J.hx * innerWidth, y: J.hy * innerHeight };
}
function placeHome() { const j = $('#joy'), h = home(); j.style.left = h.x + 'px'; j.style.top = h.y + 'px'; const k = $('#knob'); if (k) k.style.transform = 'translate(-50%,-50%)'; }
addEventListener('resize', () => { if (J.mode !== 'float' && !joyBusy) placeHome(); });

/* ---------- 🕹️ منطق العصا (main.js يناديه) ---------- */
let jo = null, sprintOn = false;
export function joyDown(e) {
  if (e.clientX > innerWidth * J.area || jo) return false;
  const j = $('#joy'); joyBusy = true;
  if (J.mode === 'float') { jo = { id: e.pointerId, x: e.clientX, y: e.clientY }; j.style.left = e.clientX + 'px'; j.style.top = e.clientY + 'px'; }
  else { const h = home(); jo = { id: e.pointerId, x: h.x, y: h.y }; }
  j.classList.add('on'); joyMove(e); return true;
}
export function joyMove(e, out) {
  if (!jo || e.pointerId !== jo.id) return false;
  const R = 58 * J.size * J.sens; let dx = e.clientX - jo.x, dy = e.clientY - jo.y, l = Math.hypot(dx, dy);
  if (J.mode === 'follow' && l > R) { const k = (l - R) / l; jo.x += dx * k; jo.y += dy * k; const j = $('#joy'); j.style.left = jo.x + 'px'; j.style.top = jo.y + 'px'; dx = e.clientX - jo.x; dy = e.clientY - jo.y; l = R; }
  if (l > R) { dx = (dx / l) * R; dy = (dy / l) * R; l = R; }
  let m = l / R; const dz = J.dead; m = m <= dz ? 0 : (m - dz) / (1 - dz);
  if (J.run) { const sp = m > 0.92; if (sp && !sprintOn && J.vib) hap.raw(12); sprintOn = sp; $('#joy').classList.toggle('sprint', sp); m = sp ? 1 : Math.min(0.62, m * 0.68); } // دفعة للآخر = ركض كامل
  const a = Math.atan2(dy, dx), mx = l > 0 ? Math.cos(a) * m : 0, my = l > 0 ? -Math.sin(a) * m : 0;
  if (out) { out.mx = mx; out.my = my; }
  $('#knob').style.transform = `translate(calc(-50% + ${dx / J.size}px), calc(-50% + ${dy / J.size}px))`;
  return true;
}
export function joyUp(e, out) {
  if (!jo || e.pointerId !== jo.id) return false; jo = null; joyBusy = false; sprintOn = false; if (out) { out.mx = 0; out.my = 0; }
  const j = $('#joy'); j.classList.remove('sprint');
  if (J.mode === 'float') j.classList.remove('on'); else placeHome();
  return true;
}

/* ---------- ✋ محرّر الأماكن ---------- */
let ed = null;
export function openEditor(onClose) {
  if (ed) return; const work = JSON.parse(JSON.stringify(L)), jw = { hx: J.hx, hy: J.hy, size: J.size, alpha: J.alpha };
  document.body.classList.add('lyEdit'); placeHome(); $('#joy').classList.add('on');
  const ov = document.createElement('div'); ov.id = 'lyEd';
  ov.innerHTML = `<div class="lyBar" id="lyBar"><b id="lyName">اسحب أي زر أو عدّاد لمكانه، أو اضغطه عشان تكبّره وتخبّيه</b>
    <div class="lyRow" id="lySel"><button data-a="s-">🔍－</button><button data-a="s+">🔍＋</button><button data-a="o-">👻－</button><button data-a="o+">👻＋</button><button data-a="h">🙈 إخفاء</button><button data-a="r1">↺ هذا</button></div>
    <div class="lyRow"><button data-a="grid" id="lyGrid">⊞ شبكة: شغّالة</button><button data-a="flip">⇅ الشريط</button><button data-a="all">↺ الكل للأصل</button><button data-a="x">✕ إلغاء</button><button data-a="ok" class="ok">✓ حفظ</button></div></div>`;
  document.body.appendChild(ov);
  let sel = null, grid = true, drag = null; const pts = new Map(); let pinch = null;
  const get = (s) => (work[s] = work[s] || {});
  const isJoy = (s) => s === '#joy';
  const apply = () => { applyLayout(work); if (sel) { const v = isJoy(sel) ? { s: J.size, o: J.alpha } : get(sel); $('#lyName').textContent = (ITEMS.find((i) => i[0] === sel) || [, ''])[1] + ` • الحجم ${Math.round((v.s || 1) * 100)}٪ • الوضوح ${Math.round((v.o ?? 1) * 100)}٪` + (v.h ? ' • مخفي' : ''); }
    document.querySelectorAll('.lySel').forEach((e) => e.classList.remove('lySel')); if (sel && $(sel)) $(sel).classList.add('lySel'); $('#lySel').style.display = sel ? '' : 'none'; };
  const pick = (x, y) => { let best = null, ba = 1e9; for (const [s, , el] of els()) { const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue; const p = 12; if (x > r.left - p && x < r.right + p && y > r.top - p && y < r.bottom + p) { const a = r.width * r.height; if (a < ba) { ba = a; best = s; } } } return best; };
  ov.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.lyBar')) return; e.preventDefault(); pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2 && sel) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), s: isJoy(sel) ? J.size : get(sel).s || 1 }; drag = null; return; }
    const s = pick(e.clientX, e.clientY); sel = s; if (s) { const v = isJoy(s) ? null : get(s); drag = { id: e.pointerId, x: e.clientX, y: e.clientY, ox: isJoy(s) ? J.hx * innerWidth : v.x || 0, oy: isJoy(s) ? J.hy * innerHeight : v.y || 0, k: inBtns($(s)) ? G.bsz : 1 }; }
    apply();
  });
  ov.addEventListener('pointermove', (e) => {
    if (pts.has(e.pointerId)) pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && pts.size === 2 && sel) { const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y), s = Math.max(0.5, Math.min(2.2, pinch.s * d / pinch.d)); if (isJoy(sel)) { J.size = s; applyJoy(); } else get(sel).s = s; apply(); return; }
    if (!drag || e.pointerId !== drag.id) return; const g = grid ? 8 : 1; let nx = drag.ox + (e.clientX - drag.x) / drag.k, ny = drag.oy + (e.clientY - drag.y) / drag.k; nx = Math.round(nx / g) * g; ny = Math.round(ny / g) * g;
    if (isJoy(sel)) { J.hx = Math.max(0.04, Math.min(0.96, nx / innerWidth)); J.hy = Math.max(0.08, Math.min(0.95, ny / innerHeight)); placeHome(); } else { const v = get(sel); v.x = nx; v.y = ny; } apply();
  });
  const up = (e) => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; if (drag && e.pointerId === drag.id) drag = null; };
  ov.addEventListener('pointerup', up); ov.addEventListener('pointercancel', up);
  const close = (save) => {
    if (save) { L = work; LS('nw_layout', L); LS('nw_joy', J); } else { Object.assign(J, jw); }
    document.body.classList.remove('lyEdit'); document.querySelectorAll('.lySel').forEach((e) => e.classList.remove('lySel')); ov.remove(); ed = null; if (J.mode === 'float') $('#joy').classList.remove('on'); applyLayout(); onClose && onClose(save);
  };
  ov.querySelector('.lyBar').addEventListener('click', (e) => {
    const a = e.target.closest('button') && e.target.closest('button').dataset.a; if (!a) return; const v = sel && !isJoy(sel) ? get(sel) : null;
    if (a === 's+' || a === 's-') { const d = a === 's+' ? 0.1 : -0.1; if (isJoy(sel)) { J.size = Math.max(0.6, Math.min(2, +(J.size + d).toFixed(2))); applyJoy(); } else if (v) v.s = Math.max(0.5, Math.min(2.2, +((v.s || 1) + d).toFixed(2))); }
    if (a === 'o+' || a === 'o-') { const d = a === 'o+' ? 0.15 : -0.15; if (isJoy(sel)) { J.alpha = Math.max(0.15, Math.min(1, +(J.alpha + d).toFixed(2))); applyJoy(); } else if (v) v.o = Math.max(0.15, Math.min(1, +((v.o ?? 1) + d).toFixed(2))); }
    if (a === 'h' && v) v.h = !v.h;
    if (a === 'r1' && sel) { if (isJoy(sel)) { J.hx = JDEF.hx; J.hy = JDEF.hy; J.size = 1; J.alpha = 1; applyJoy(); placeHome(); } else delete work[sel]; }
    if (a === 'grid') { grid = !grid; e.target.textContent = '⊞ شبكة: ' + (grid ? 'شغّالة' : 'طافية'); }
    if (a === 'flip') ov.classList.toggle('low');
    if (a === 'all') { for (const k in work) delete work[k]; Object.assign(J, { hx: JDEF.hx, hy: JDEF.hy, size: 1, alpha: 1 }); applyJoy(); placeHome(); }
    if (a === 'x') return close(false); if (a === 'ok') return close(true);
    apply();
  });
  ed = { close }; apply();
}
export const editing = () => !!ed;

/* ---------- ⚙️ قائمة التحكم (قوائم منسدلة) ---------- */
export function initControlSheet({ dropdown, say }) {
  const save = () => { LS('nw_joy', J); LS('nw_btns', G); applyLayout(); label(); };
  const OPT = {
    ctlBsz: ['📏 حجم الأزرار', () => G.bsz, (v) => (G.bsz = v), [[0.85, 'صغير'], [1, 'عادي'], [1.15, 'كبير'], [1.3, 'ضخم']]],
    ctlSpd: ['🏃 سرعة البطل', () => G.spd, (v) => (G.spd = v), [[0.55, 'هادية (مشي سريع)'], [0.7, 'طبيعية (الأساسي)'], [0.85, 'سريعة شوي'], [1, 'سريعة (القديمة)']]],
    ctlCam: ['🎥 قرب الكاميرا (حجم الشخصيات)', () => G.cam, (v) => (G.cam = v), [[0.6, 'قريبة جداً (الشخصيات كبار)'], [0.72, 'قريبة'], [0.85, 'متوسطة'], [1, 'عادية (الأصلية)'], [1.2, 'بعيدة']]],
    ctlBody: ['📏 حجم البطل', () => G.body, (v) => (G.body = v), [[0.85, 'أصغر'], [1, 'طبيعي'], [1.12, 'أكبر شوي'], [1.25, 'كبير'], [1.4, 'عملاق']]],
    ctlHead: ['🙂 حجم راس البطل', () => G.head, (v) => (G.head = v), [[1, 'طبيعي'], [1.1, 'أكبر شوي'], [1.2, 'كبير'], [1.32, 'كبير حيل']]],
    ctlBop: ['👻 وضوح الأزرار', () => G.bop, (v) => (G.bop = v), [[1, '١٠٠٪'], [0.8, '٨٠٪'], [0.6, '٦٠٪'], [0.4, '٤٠٪']]],
    ctlJmode: ['🕹️ نوع العصا', () => J.mode, (v) => (J.mode = v), [['float', 'عائمة: تطلع مكان إصبعك'], ['fixed', 'ثابتة بمكانها (تختاره بالترتيب)'], ['follow', 'ثابتة وتلحق إصبعك إذا طلع برّا']]],
    ctlJsize: ['📐 حجم العصا', () => J.size, (v) => (J.size = v), [[0.8, 'صغيرة'], [1, 'عادية'], [1.25, 'كبيرة'], [1.5, 'ضخمة']]],
    ctlJsens: ['⚡ الحساسية', () => J.sens, (v) => (J.sens = v), [[0.7, 'سريعة (حركة قصيرة = ركض)'], [1, 'عادية'], [1.3, 'هادية (تحكم دقيق)']]],
    ctlJdead: ['🎯 المنطقة الميتة بالنص', () => J.dead, (v) => (J.dead = v), [[0, 'بدون'], [0.08, 'خفيفة'], [0.16, 'وسط'], [0.25, 'كبيرة']]],
    ctlJrun: ['🏃 ركض بدفعة للآخر', () => J.run, (v) => (J.run = v), [[false, 'طافي: السرعة حسب المسافة'], [true, 'شغّال: النص مشي، والطرف ركض كامل']]],
    ctlJlook: ['🎨 شكل العصا', () => J.look, (v) => (J.look = v), [['pro', 'احترافي (جديد)'], ['sky', 'سماوي'], ['glass', 'زجاج فاخر'], ['gold', 'ذهبي'], ['fire', 'ناري'], ['neon', 'نيون'], ['min', 'بسيط']]],
    ctlJalpha: ['👁️ وضوح العصا', () => J.alpha, (v) => (J.alpha = v), [[1, '١٠٠٪'], [0.75, '٧٥٪'], [0.5, '٥٠٪'], [0.3, '٣٠٪']]],
    ctlJarea: ['↔️ منطقة لمس العصا', () => J.area, (v) => (J.area = v), [[0.35, 'ثلث الشاشة'], [0.45, 'قريب النص'], [0.55, 'أكثر من النص']]],
    ctlJvib: ['📳 اهتزاز', () => J.vib, (v) => (J.vib = v), [[true, 'شغّال'], [false, 'طافي']]],
  };
  const label = () => { for (const [id, [t, g, , o]] of Object.entries(OPT)) { const b = document.getElementById(id); if (!b) continue; const c = o.find((x) => x[0] === g()); b.textContent = t + ': ' + (c ? c[1] : '') + ' ▾'; } };
  for (const [id, [, g, s, o]] of Object.entries(OPT)) { const b = document.getElementById(id); if (b) b.onclick = () => dropdown(b, o, g(), (v) => { s(v); save(); }); }
  const r = $('#ctlReset'); if (r) r.onclick = () => { Object.assign(J, JDEF); Object.assign(G, { bsz: 1, bop: 1, cam: 1, head: 1, body: 1, spd: 0.7 }); L = {}; LS('nw_layout', L); save(); say && say('↺ رجعت الأزرار والعصا لوضعها الأصلي'); };
  label(); applyLayout();
}
