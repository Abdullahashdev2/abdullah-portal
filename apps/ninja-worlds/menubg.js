/* 🌌 U-08: خلفية حيّة للقوائم — شفق ناعم + شرايط نور تتموّج + ذرّات نور تطلع بهدوء، كلها بلون النظام (--a1 / --a2 من «تخصيص»).
   - لوحة 2D وحدة بدقة منخفضة (نص دقة الشاشة أو أقل) تنحط تحت اللوحة المفتوحة: شاشة البداية، الاستراحة، أي صفحة، وشاشة «خلصت».
     مو WebGL: ولا رسمة زيادة على اللعبة.
   - تشتغل بس والقائمة مفتوحة: أول ما ترجع للعب تتلاشى بربع ثانية وتوقف حلقتها كلها (وقت اللعب = صفر تكلفة).
   - «تقليل الحركة» بالجهاز = صورة ثابتة (ما تتحرك). التلفزيون (body.lite) = أخف: دقة ربع، ٢٠ إطار، ذرّات أقل.
   - كل الحركة بالثواني (dt) فما تسرع على الشاشات السريعة.
   الربط: سطر import واحد في main.js. للفحص: window.__menuBg (frames, running, host). */
const RM = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
/* الأعلى أول (نفس ترتيب activeMenu في main.js) */
const ORDER = ['#vaultSheet', '#modePick', '#looks', '#keypad', '#volSheet', '#codeSheet', '#ctlSheet', '#prog', '#coop', '#tv', '#done', '#pause'];
const MOOD = {
  title: { glow: 1, motes: 1, speed: 1, rib: 1 },
  pause: { glow: 0.85, motes: 0.75, speed: 0.75, rib: 0.85 },
  sheet: { glow: 0.7, motes: 0.6, speed: 0.7, rib: 0.7 },
  done: { glow: 1.15, motes: 1.35, speed: 1.35, rib: 1 },
};
const GOLD = [[253, 230, 138], [245, 158, 11]];
let cv = null, cx = null, host = null, mood = MOOD.title, raf = 0, last = 0, acc = 0, t = 0, fade = 0, leaving = false;
let W = 0, H = 0, S = 0.5, sizeDirty = true, lite = false, still = false, drawn = false;
let fT = 0, cT = 0, colKey = '', haloKey = '', halo = null, core = null;
const focus = { x: 0, y: 0, w: 0, h: 0, ok: false }, want = { x: 0, y: 0, w: 0, h: 0 };
const col = { a: GOLD[0].slice(), b: GOLD[1].slice(), ta: GOLD[0].slice(), tb: GOLD[1].slice() };
const motes = [];
export const menuBg = { frames: 0, get running() { return !!raf; }, get host() { return host ? host.id : null; } };
try { window.__menuBg = menuBg; } catch (e) {}

const rgba = (c, a) => 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + Math.max(0, Math.min(1, a)).toFixed(3) + ')';
const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
function parseCol(s, def) {
  s = (s || '').trim(); let m;
  if ((m = s.match(/^#([0-9a-f]{6})$/i))) return [0, 2, 4].map((i) => parseInt(m[1].substr(i, 2), 16));
  if ((m = s.match(/^#([0-9a-f]{3})$/i))) return [0, 1, 2].map((i) => parseInt(m[1][i] + m[1][i], 16));
  if ((m = s.match(/rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)/i))) return [+m[1], +m[2], +m[3]];
  return def.slice();
}
/* لون النظام من الصفحة نفسها (اللي يختاره اللاعب من «تخصيص») */
function readColors(snap) {
  const st = getComputedStyle(document.body);
  col.ta = parseCol(st.getPropertyValue('--a1'), GOLD[0]); col.tb = parseCol(st.getPropertyValue('--a2'), GOLD[1]);
  if (snap) { col.a = col.ta.slice(); col.b = col.tb.slice(); }
}
/* نقطة نور مرسومة مرة وحدة (وتنصبغ من جديد بس لما يتغير اللون) — أرخص بكثير من تدرّج لكل ذرّة */
function sprite(c, soft) {
  const s = document.createElement('canvas'); s.width = s.height = 32; const g = s.getContext('2d'), r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  if (soft) { r.addColorStop(0, rgba(c, 0.9)); r.addColorStop(0.3, rgba(c, 0.35)); r.addColorStop(1, rgba(c, 0)); }
  else { r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); }
  g.fillStyle = r; g.fillRect(0, 0, 32, 32); return s;
}

function ensureCanvas() {
  if (cv) return;
  cv = document.createElement('canvas'); cv.id = 'menuBg'; cv.setAttribute('aria-hidden', 'true');
  cx = cv.getContext('2d', { alpha: true });
  const st = document.createElement('style');
  /* داخل الصفحات: تحت البطاقة وفوق خلفيتها المعتمة (z-index:-1 داخل سياق الصفحة). شاشة البداية: بين الظل واللوحة */
  st.textContent = '#menuBg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:-1;display:block}#title>#menuBg{z-index:auto}';
  document.head.appendChild(st);
}
function pickHost() {
  const ld = document.getElementById('loader'); if (ld && ld.classList.contains('on')) return null;
  for (const s of ORDER) { const e = document.querySelector(s); if (e && e.classList.contains('on')) return e; }
  const any = document.querySelector('.sheet.on'); if (any) return any;
  const ti = document.getElementById('title'); if (ti && !ti.classList.contains('off')) return ti;
  return null;
}
function moodOf(h) { return h.id === 'title' ? MOOD.title : h.id === 'pause' ? MOOD.pause : h.id === 'done' ? MOOD.done : MOOD.sheet; }
function attach(h) {
  ensureCanvas();
  if (h.id === 'title') { const sh = h.querySelector('.tShade'); h.insertBefore(cv, sh ? sh.nextSibling : h.firstChild); }
  else h.insertBefore(cv, h.firstChild);
  host = h; mood = moodOf(h); sizeDirty = true; focus.ok = false; fT = 0;
}
function sync() {
  const h = pickHost();
  lite = document.body.classList.contains('lite'); still = !!RM.matches;
  if (h && h !== host) { const had = !!host && !leaving; attach(h); leaving = false; fade = still ? 1 : had ? Math.min(fade, 0.35) : 0; drawn = false; readColors(true); start(); }
  else if (h && leaving) { leaving = false; start(); }
  else if (!h && host && !leaving) { leaving = true; if (still) stop(true); }
}
function start() { if (!raf) { last = performance.now(); acc = 1; raf = requestAnimationFrame(loop); } }
function stop(detach) {
  if (raf) cancelAnimationFrame(raf); raf = 0; leaving = false;
  if (detach && cv && cv.parentNode) { cv.parentNode.removeChild(cv); host = null; }
}
function resize() {
  W = Math.max(1, host.clientWidth); H = Math.max(1, host.clientHeight);
  /* الضباب ناعم أصلاً: نص الدقة (أو ربعها على التلفزيون) يكفي، وأقصى عرض ٩٦٠ */
  S = Math.min(lite ? 0.25 : 0.5, (lite ? 480 : 960) / W);
  const cw = Math.max(2, Math.round(W * S)), ch = Math.max(2, Math.round(H * S));
  if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
  sizeDirty = false; measureFocus(); Object.assign(focus, want); seedMotes();
}
/* المكان اللي نركّز فيه النور: اللوحة المفتوحة (لوح البداية أو بطاقة الصفحة) */
function measureFocus() {
  const el = host.id === 'title' ? host.querySelector('.tPanel') : host.querySelector('.card,.card2');
  const hr = host.getBoundingClientRect(); let r = el && el.getBoundingClientRect();
  if (!r || r.width < 10) r = { left: hr.left + W * 0.2, top: hr.top + H * 0.2, width: W * 0.6, height: H * 0.6 };
  want.x = r.left - hr.left; want.y = r.top - hr.top; want.w = r.width; want.h = r.height;
  if (!focus.ok) { Object.assign(focus, want); focus.ok = true; }
}
function seedMotes() {
  const n = Math.round((lite ? 14 : W * H > 900000 ? 40 : 30) * mood.motes); motes.length = 0;
  for (let i = 0; i < n; i++) motes.push(newMote(true));
}
function newMote(any) {
  /* شاشة البداية: الذرّات حول اللوح بس (المنظر ثلاثي الأبعاد يبقى نظيف) */
  const title = host && host.id === 'title', x0 = title ? focus.x - focus.w * 0.25 : 0, xw = title ? focus.w * 1.5 : W;
  return { x: x0 + Math.random() * xw, y: any ? Math.random() * H : H + 10 + Math.random() * 40, vy: 7 + Math.random() * 16, r: 1.6 + Math.random() * 2.6,
    ph: Math.random() * 6.283, tw: 0.6 + Math.random() * 1.4, sw: 4 + Math.random() * 10, a: 0.35 + Math.random() * 0.5 };
}

function loop(now) {
  raf = requestAnimationFrame(loop);
  const dt = Math.max(0, Math.min(0.1, (now - last) / 1000)); last = now; acc += dt;
  if (window.__loungeOn || window.__cover) { acc = 0; return; } /* اللعبة نايمة تحت صفحة ثانية */
  const step = still ? 0.5 : lite ? 1 / 20 : 1 / 30;
  if (acc < step - 0.004) return;
  const d = Math.min(acc, 0.1); acc = 0;
  /* 🥽 النظارة شغّالة؟ الصفحة مو ظاهرة أصلاً — لا ترسم */
  try { const G = window.__G; if (G && G.renderer && G.renderer.xr && G.renderer.xr.isPresenting) return; } catch (e) {}
  if (!host) { stop(false); return; }
  if (sizeDirty || host.clientWidth !== W || host.clientHeight !== H) { resize(); drawn = false; }
  if ((fT -= d) <= 0) { fT = 1; measureFocus(); }
  if ((cT -= d) <= 0) { cT = 0.5; readColors(still); const k = col.ta.join() + col.tb.join(); if (k !== colKey) { colKey = k; drawn = false; }
    const l = document.body.classList.contains('lite'); if (l !== lite) { lite = l; sizeDirty = true; } }
  if (leaving) { fade -= d / 0.22; if (fade <= 0) { fade = 0; stop(true); return; } }
  else fade = Math.min(1, fade + d / 0.6);
  if (still) { if (drawn) return; Object.assign(focus, want); fade = 1; }
  else {
    t += d * mood.speed;
    const k = 1 - Math.pow(1 - 0.05, d * 60); col.a = mix(col.a, col.ta, k); col.b = mix(col.b, col.tb, k);
    const kf = 1 - Math.pow(1 - 0.08, d * 60); focus.x += (want.x - focus.x) * kf; focus.y += (want.y - focus.y) * kf; focus.w += (want.w - focus.w) * kf; focus.h += (want.h - focus.h) * kf;
    for (const m of motes) { m.y -= m.vy * d * mood.speed; if (m.y < -12) Object.assign(m, newMote(false)); }
  }
  draw(); drawn = true; menuBg.frames++;
}

function draw() {
  const c = cx, I = fade * mood.glow;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
  if (I <= 0.002) return;
  c.setTransform(S, 0, 0, S, 0, 0); c.globalCompositeOperation = 'lighter';
  const fx = focus.x + focus.w / 2, fy = focus.y + focus.h / 2, R = Math.max(focus.w, focus.h) * 0.45 + 50;
  /* ١) الشفق: بقع نور كبيرة تسبح ببطء حول اللوحة (دورة ٤٠–٧٠ ثانية) */
  const nb = lite ? 3 : 4;
  for (let i = 0; i < nb; i++) {
    const ph = i * 2.1, x = fx + Math.cos(t * (0.1 + i * 0.021) + ph) * focus.w * 0.55, y = fy + Math.sin(t * (0.083 + i * 0.017) + ph * 1.3) * focus.h * 0.5;
    const r = R * (0.72 + 0.2 * Math.sin(t * 0.13 + ph)), cc = mix(col.a, col.b, i / (nb - 1)), g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(cc, 0.085 * I)); g.addColorStop(0.5, rgba(cc, 0.03 * I)); g.addColorStop(1, rgba(cc, 0));
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  /* ٢) شرايط نور تتموّج (موجتين متداخلتين)، أطرافها تذوب */
  const nr = lite ? 1 : 2, x0 = Math.max(-40, focus.x - focus.w * 0.35), x1 = Math.min(W + 40, focus.x + focus.w * 1.35), span = x1 - x0;
  if (span > 40) for (let j = 0; j < nr; j++) {
    const by = focus.y + focus.h * (j ? 0.78 : 0.24), amp = Math.min(46, focus.h * 0.09) * (1 + j * 0.4), cc = j ? col.b : col.a;
    const gr = c.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, rgba(cc, 0)); gr.addColorStop(0.3, rgba(cc, 1)); gr.addColorStop(0.7, rgba(cc, 1)); gr.addColorStop(1, rgba(cc, 0));
    c.beginPath();
    for (let s = 0; s <= 28; s++) { const x = x0 + span * s / 28, y = by + Math.sin(x * 0.0065 + t * (0.42 + j * 0.13) + j * 2) * amp + Math.sin(x * 0.017 - t * 0.31 + j) * amp * 0.35; s ? c.lineTo(x, y) : c.moveTo(x, y); }
    c.strokeStyle = gr; c.lineCap = 'round'; c.lineJoin = 'round';
    for (const [lw, a] of lite ? [[70, 0.03], [22, 0.05]] : [[96, 0.02], [48, 0.03], [16, 0.05]]) { c.lineWidth = lw; c.globalAlpha = a * I * mood.rib; c.stroke(); }
    c.globalAlpha = 1;
  }
  /* ٣) ذرّات نور تطلع وتلمع */
  const hk = col.a.map((v) => v | 0).join();
  if (hk !== haloKey || !halo) { haloKey = hk; halo = sprite(mix(col.a, [255, 255, 255], 0.25), true); }
  if (!core) core = sprite(null, false);
  const card = host.id !== 'title';
  for (const m of motes) {
    const edge = Math.min(1, m.y / 60, (H - m.y) / 60); if (edge <= 0) continue;
    const x = m.x + Math.sin(t * 0.6 + m.ph) * m.sw, s = m.r * 7;
    /* خلف البطاقة الزجاجية تخفت (ما تبان مثل غبار على الأزرار)، وحولها تلمع */
    const behind = card && x > focus.x && x < focus.x + focus.w && m.y > focus.y && m.y < focus.y + focus.h;
    const a = m.a * edge * I * (behind ? 0.22 : 1) * (0.55 + 0.45 * Math.sin(t * m.tw * 2 + m.ph));
    c.globalAlpha = a * 0.7; c.drawImage(halo, x - s / 2, m.y - s / 2, s, s);
    c.globalAlpha = a; c.drawImage(core, x - m.r, m.y - m.r, m.r * 2, m.r * 2);
  }
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
}

/* نراقب فتح/إغلاق القوائم نفسها بس (مو الصفحة كلها): وقت اللعب ما فيه أي شغل */
function watch() {
  const mo = new MutationObserver(sync), seen = new WeakSet();
  const add = (el) => { if (el && el.nodeType === 1 && !seen.has(el)) { seen.add(el); mo.observe(el, { attributes: true, attributeFilter: ['class'] }); } };
  ['title', 'tv', 'loader'].forEach((id) => add(document.getElementById(id)));
  document.querySelectorAll('.sheet').forEach(add);
  /* صفحات تنضاف بعدين (مثل «حماية بياناتك») */
  new MutationObserver((ms) => { for (const m of ms) m.addedNodes.forEach((n) => { if (n.nodeType === 1 && n.classList.contains('sheet')) { add(n); sync(); } }); }).observe(document.body, { childList: true });
  addEventListener('resize', () => { sizeDirty = true; fT = 0; });
  const rm = () => { still = !!RM.matches; drawn = false; if (host) { fade = 1; start(); } };
  if (RM.addEventListener) RM.addEventListener('change', rm); else if (RM.addListener) RM.addListener(rm);
  sync();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch); else watch();
