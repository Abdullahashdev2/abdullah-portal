// 📷 وضع التصوير (المرحلة ٥٩٫٤): تخفي الأزرار، تلف الكاميرا بإصبعك وتقرّب، تختار وقت اليوم والفلتر، وتلتقط صورة تحفظها أو ترسلها.
// الوقت يوقف وأنت تصوّر (عشان الغروب ما يروح)، والريح والبتلات تكمل.
import { DAY } from './daynight.js';
import { padOn } from './pad-play.js';

const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
const CYCLE = DAY.day + DAY.dusk + DAY.dark + DAY.night + DAY.dawn;
/* أوقات اليوم (ثواني من بداية اليوم) */
const TIMES = [
  { id: 'now', name: '🕐 الوقت: مثل ما هو' },
  { id: 'dawn', name: '🌄 شروق', t: CYCLE - 14 },
  { id: 'morning', name: '🌤️ صباح', t: 45 },
  { id: 'noon', name: '☀️ ظهر', t: 160 },
  { id: 'gold', name: '🌅 الساعة الذهبية', t: DAY.day + 6 },
  { id: 'dusk', name: '🌇 غروب', t: DAY.day + 22 },
  { id: 'night', name: '🌙 ليل ونجوم', t: DAY.day + DAY.dusk + DAY.dark + 50 },
];
/* الفلاتر: نفس الشي يطلع بالمعاينة وبالصورة */
const FILTERS = [
  { id: 'none', name: '🎨 فلتر: طبيعي', css: '' },
  { id: 'warm', name: '🧡 دافي', css: 'sepia(.22) saturate(1.25) contrast(1.04)' },
  { id: 'dream', name: '🌸 حالم', css: 'saturate(1.3) brightness(1.07) contrast(.94)' },
  { id: 'cool', name: '💙 بارد', css: 'saturate(1.08) hue-rotate(10deg) brightness(1.03)' },
  { id: 'vivid', name: '🌈 ألوان قوية', css: 'saturate(1.55) contrast(1.1)' },
  { id: 'old', name: '📜 صورة قديمة', css: 'sepia(.75) contrast(1.08) brightness(.96)' },
  { id: 'bw', name: '🖤 أبيض وأسود', css: 'grayscale(1) contrast(1.18)' },
];

export function addPhotoMode(L, o = {}) {
  const title = o.title || 'وادي الأزهار';
  const hud = document.getElementById('survHud');
  const st = document.createElement('style'); st.textContent = `
body.photoMode>*:not(#gl):not(#phUI):not(#phPrev):not(#guide):not(#pause):not(#fade):not(#padHelp):not(#padBar){visibility:hidden!important}
#phBtn{pointer-events:auto;width:40px;height:40px;border-radius:12px;border:1px solid #ffffff55;background:#0009;font-size:20px;color:#fff;padding:0;touch-action:manipulation}
#phUI{position:fixed;inset:0;z-index:40;display:none;touch-action:none;user-select:none;-webkit-user-select:none;font:700 13px system-ui,Tahoma,sans-serif;color:#fff}
#phUI.on{display:block}
#phUI .tip{position:absolute;top:calc(12px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);background:#0009;border-radius:999px;padding:6px 14px;white-space:nowrap;transition:opacity .6s;pointer-events:none}
#phUI .x{position:absolute;top:calc(10px + env(safe-area-inset-top));left:calc(10px + env(safe-area-inset-left));width:42px;height:42px;border-radius:50%;border:1px solid #fff6;background:#000a;color:#fff;font-size:18px}
#phUI .bar{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(12px + env(safe-area-inset-bottom));display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:8px;width:min(96vw,640px)}
#phUI select,#phUI .b{height:40px;border-radius:12px;border:1px solid #fff5;background:#000b;color:#fff;font:700 13px system-ui,Tahoma,sans-serif;padding:0 10px}
#phUI .b.on{background:#065f46;border-color:#6ee7b7}
#phUI .shot{width:68px;height:68px;border-radius:50%;border:4px solid #fff;background:radial-gradient(circle,#fff 55%,#e5e7eb 56%);box-shadow:0 0 0 3px #0006;order:-1;flex-basis:100%;max-width:68px;margin:0 auto 4px}
#phUI .flash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none;transition:opacity .35s}
#phPrev{position:fixed;inset:0;z-index:41;display:none;place-items:center;background:#000c;font:700 14px system-ui,Tahoma,sans-serif;color:#fff}
#phPrev.on{display:grid}
#phPrev .phc{display:flex;flex-direction:column;gap:10px;align-items:center;width:min(92vw,560px)}
#phPrev img{max-width:100%;max-height:62vh;border-radius:12px;border:3px solid #fff;box-shadow:0 10px 30px #000a;transform:rotate(-1.2deg)}
#phPrev .row{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
#phPrev button,#phPrev a{flex:0 0 auto;width:auto;margin:0;height:44px;border-radius:12px;border:1px solid #fff6;background:#0f766e;color:#fff;font:800 14px system-ui,Tahoma,sans-serif;padding:0 16px;display:inline-flex;align-items:center;text-decoration:none}
#phPrev .alt{background:#334155}`;
  document.head.appendChild(st);

  /* زر 📷 تحت زر الخريطة */
  const btn = document.createElement('button'); btn.id = 'phBtn'; btn.textContent = '📷'; btn.title = 'وضع التصوير'; btn.setAttribute('aria-label', 'وضع التصوير');
  if (hud) hud.insertBefore(btn, hud.querySelector('#survBag')); else { btn.style.cssText = 'position:fixed;z-index:6;left:10px;top:200px'; document.body.appendChild(btn); }

  const ui = document.createElement('div'); ui.id = 'phUI';
  ui.innerHTML = `<div class="flash"></div><div class="tip">👆 اسحب عشان تلف الكاميرا • 🤏 قرّب بإصبعين</div><button class="x" aria-label="رجوع">✕</button>
<div class="bar"><button class="shot" aria-label="التقط صورة"></button>
<select class="tm" aria-label="وقت اليوم">${TIMES.map((t) => `<option value="${t.id}">${t.name}</option>`).join('')}</select>
<select class="fl" aria-label="الفلتر">${FILTERS.map((f) => `<option value="${f.id}">${f.name}</option>`).join('')}</select>
<button class="b hero" aria-label="إخفاء البطل">👤 البطل</button><button class="b zi" aria-label="قرّب">🔍＋</button><button class="b zo" aria-label="بعّد">🔍－</button></div>`;
  document.body.appendChild(ui);
  const prev = document.createElement('div'); prev.id = 'phPrev';
  prev.innerHTML = `<div class="phc"><img alt="صورتك"><div class="cap"></div><div class="row"><a class="save" download>💾 حفظ الصورة</a><button class="share">📤 أرسلها</button><button class="alt back">📷 صورة ثانية</button><button class="alt done">✕ خلصت</button></div></div>`;
  document.body.appendChild(prev);
  const $ = (s, r = ui) => r.querySelector(s);
  const gl = () => document.getElementById('gl');

  const TIP = $('.tip').textContent;
  const S = { on: false, zoom: 1, filter: FILTERS[0], baseF: '', frozen: null, n: 0, url: null, blob: null };
  const cam = () => L.cam || {};
  const setZoom = (z) => { S.zoom = Math.max(0.35, Math.min(2.4, z)); cam().zoom = S.zoom; };
  const applyFilter = () => { const c = gl(); if (c) c.style.filter = [S.baseF, S.filter.css].filter(Boolean).join(' '); };
  let tipT = 0;
  function enter() {
    if (S.on || !L.cam) return; S.on = true; document.body.classList.add('photoMode'); ui.classList.add('on');
    S.baseF = (gl() && gl().style.filter) || ''; setZoom(1); applyFilter();
    S.frozen = L.dayClock ? L.dayClock.t : null; $('.tm').value = 'now';
    $('.tip').innerHTML = padOn() ? ['R', 'LT', 'RT', 'A', 'B'].map((k, i) => window.Pad.glyph(k) + [' لف', '', ' تقريب', ' صوّر', ' رجوع'][i]).join('  ') : TIP; $('.tip').style.opacity = '1'; tipT = 5; L.snd && L.snd.click && L.snd.click();
  }
  function exit() {
    if (!S.on) return; S.on = false; document.body.classList.remove('photoMode'); ui.classList.remove('on'); prev.classList.remove('on');
    const c = cam(); c.zoom = 0; c.noHero = false; $('.hero').classList.remove('on'); S.filter = FILTERS[0]; $('.fl').value = 'none';
    const g = gl(); if (g) g.style.filter = S.baseF; S.frozen = null;
  }
  btn.onclick = (e) => { e.stopPropagation(); enter(); };
  $('.x').onclick = (e) => { e.stopPropagation(); exit(); };
  $('.tm').onchange = (e) => { const t = TIMES.find((x) => x.id === e.target.value); if (t && t.t != null && L.dayClock) { const c = L.dayClock; c.t = t.t; c.warned = c.day; if (t.t > DAY.day) c.lanternsDone = true; S.frozen = t.t; } };
  $('.fl').onchange = (e) => { S.filter = FILTERS.find((f) => f.id === e.target.value) || FILTERS[0]; applyFilter(); };
  $('.hero').onclick = (e) => { e.stopPropagation(); const c = cam(); c.noHero = !c.noHero; e.currentTarget.classList.toggle('on', c.noHero); e.currentTarget.textContent = c.noHero ? '🙈 بدون البطل' : '👤 البطل'; };
  $('.zi').onclick = (e) => { e.stopPropagation(); setZoom(S.zoom / 1.25); };
  $('.zo').onclick = (e) => { e.stopPropagation(); setZoom(S.zoom * 1.25); };
  $('.shot').onclick = (e) => { e.stopPropagation(); shoot(); };

  /* 👆 سحب = لف الكاميرا، إصبعين = تقريب، عجلة الماوس = تقريب */
  const pts = new Map(); let pinch0 = 0, zoom0 = 1;
  ui.addEventListener('pointerdown', (e) => { if (e.target !== ui && !e.target.classList.contains('tip')) return; pts.set(e.pointerId, [e.clientX, e.clientY]); ui.setPointerCapture && ui.setPointerCapture(e.pointerId);
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch0 = Math.hypot(a[0] - b[0], a[1] - b[1]); zoom0 = S.zoom; } });
  ui.addEventListener('pointermove', (e) => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY;
    if (pts.size >= 2) { const [a, b] = [...pts.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch0 > 10) setZoom(zoom0 * pinch0 / Math.max(10, d)); return; }
    const c = cam(); c.dx = (c.dx || 0) + dx * 1.1; c.dy = (c.dy || 0) + dy * 1.1; });
  const up = (e) => { pts.delete(e.pointerId); if (pts.size < 2) pinch0 = 0; };
  ui.addEventListener('pointerup', up); ui.addEventListener('pointercancel', up);
  ui.addEventListener('wheel', (e) => { e.preventDefault(); setZoom(S.zoom * (e.deltaY > 0 ? 1.1 : 1 / 1.1)); }, { passive: false });
  const onKey = (e) => { if (!S.on || L.parked) return;
    if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); e.stopImmediatePropagation(); if (prev.classList.contains('on')) prev.classList.remove('on'); else exit(); }
    else if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); e.stopImmediatePropagation(); if (!prev.classList.contains('on')) shoot(); } };
  addEventListener('keydown', onKey, true);

  /* 📸 الالتقاط: نرسم إطار جديد ونلقطه بنفس اللحظة، ونحط عليه الفلتر وتوقيع صغير */
  function shoot() {
    if (!L.snap) return; const cv = document.createElement('canvas'); let x = null, W = 0, H = 0;
    const f = [S.baseF, S.filter.css].filter(Boolean).join(' ');
    L.snap((src) => { W = cv.width = src.width; H = cv.height = src.height; x = cv.getContext('2d'); if (f && 'filter' in x) x.filter = f; x.drawImage(src, 0, 0); x.filter = 'none'; });
    if (!x) return;
    /* إطار ناعم بالأطراف */
    const g = x.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.hypot(W, H) * 0.62); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.32)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    const fs = Math.round(Math.max(14, Math.min(W, H) * 0.032)), d = new Date();
    const sig = `🌿 ${title} · عالم العوالم · ${AR(d.getDate())}/${AR(d.getMonth() + 1)}/${AR(d.getFullYear())}`;
    let fz = fs; x.direction = 'rtl'; x.textAlign = 'right'; x.font = `800 ${fz}px system-ui,Tahoma,sans-serif`; const tw = x.measureText(sig).width; if (tw > W * 0.9) { fz = Math.floor(fz * W * 0.9 / tw); x.font = `800 ${fz}px system-ui,Tahoma,sans-serif`; } x.shadowColor = 'rgba(0,0,0,.7)'; x.shadowBlur = fz * 0.4; x.fillStyle = 'rgba(255,255,255,.92)';
    x.fillText(sig, W - fz * 0.9, H - fz * 0.9);
    S.n++;
    const fl = $('.flash'); fl.style.transition = 'none'; fl.style.opacity = '0.9'; void fl.offsetWidth; fl.style.transition = 'opacity .35s'; fl.style.opacity = '0';
    if (L.snd && L.snd.S) { L.snd.S('metal_click', 0.55); setTimeout(() => L.snd.S('metal_latch', 0.25), 90); }
    cv.toBlob((b) => { if (!b) return; if (S.url) URL.revokeObjectURL(S.url); S.blob = b; S.url = URL.createObjectURL(b);
      const p = (n) => String(n).padStart(2, '0'), name = `valley-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}.jpg`;
      $('img', prev).src = S.url; const a = $('.save', prev); a.href = S.url; a.download = name; S.name = name;
      $('.cap', prev).textContent = `📸 صورة رقم ${AR(S.n)} — ${S.filter.id === 'none' ? 'بدون فلتر' : S.filter.name.replace(/^\S+\s/, 'فلتر ')}`;
      const file = new File([b], name, { type: 'image/jpeg' }); const canShare = !!(navigator.canShare && navigator.canShare({ files: [file] }));
      const sh = $('.share', prev); sh.hidden = !canShare; sh.onclick = () => navigator.share({ files: [file], title: title }).catch(() => {});
      setTimeout(() => prev.classList.add('on'), 380); }, 'image/jpeg', 0.92);
  }
  $('.back', prev).onclick = () => prev.classList.remove('on');
  $('.done', prev).onclick = () => exit();
  $('.save', prev).addEventListener('click', () => setTimeout(() => { L.say && L.say('💾 انحفظت الصورة! تلقاها بمجلد التنزيلات'); }, 200));

  /* كل إطار: نوقف الوقت، ونخلّي الكاميرا ما ترجع لزاويتها لحالها */
  L.anim.push((dt) => {
    if (!S.on) return;
    if (S.frozen != null && L.dayClock) L.dayClock.t = S.frozen;
    const c = cam(); if (!c.dx) c.dx = 1e-6;
    if (tipT > 0 && (tipT -= dt) <= 0) $('.tip').style.opacity = '0';
  });
  (L.onDispose = L.onDispose || []).push(() => { exit(); removeEventListener('keydown', onKey, true); ui.remove(); prev.remove(); btn.remove(); st.remove(); if (S.url) URL.revokeObjectURL(S.url); });
  const api = { enter, exit, shoot, get on() { return S.on; }, get n() { return S.n; }, get blob() { return S.blob; }, setZoom }; L.photo = api; return api;
}
