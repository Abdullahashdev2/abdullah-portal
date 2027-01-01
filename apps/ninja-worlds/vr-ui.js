// 🥽 واجهة داخل النظارة (WebXR): لوحة عائمة منحنية قدّامك (١٫٦ م) فيها قائمة الاستراحة، بطاقات الشرح،
// نهاية المرحلة وأي قائمة ثانية باللعبة، ولوحة صغيرة لرسائل البطل، وشريط القلوب والجواهر.
// القوائم العادية (HTML) ما تبان داخل النظارة أبداً — فهنا نقرأ نفس الأزرار من الصفحة (نصوصها وحالتها)
// ونرسمها على «لوحة رسم» وحدة (رسمة وحدة)، والضغط عليها يضغط الزر الأصلي نفسه → كل شي يبقى متزامن.
// التأشير: شعاع من يدك + الزناد. احتياط: العصا تنقّل وA يختار. الزر اللي تأشّر عليه يتلوّن بالشيدر (بدون إعادة رسم).
// ⚠️ ما ينبني منها شي (ولا canvas ولا texture ولا mesh) إلا لما تبدأ جلسة النظارة أو تطلب المعاينة — بدونها تكلفتها صفر.
import { icon } from './icons.js';
import { ui as snd } from './uisnd.js';

const PW = 1600, PH = 960, TW = 1280, TH = 300, HW = 1024, HH = 200;
/* اللوحة: قطعة من دائرة حول راسك نصف قطرها ١٫٦ م (كل نقطة منها على نفس البعد من عينك = أريح للقراءة).
   عرضها ١٫٤٤ م ≈ ٥٢° — أصغر خط فيها (٣٢ بكسل) ≈ ١° من نظرك، والأزرار ≈ ١٫٤°، والعناوين ≈ ٢° */
const R = 1.6, PANEL_W = 1.44, PANEL_H = PANEL_W * PH / PW, PITCH = -0.08;
const TOAST_D = 1.6, TOAST_W = 1.1, TOAST_H = TOAST_W * TH / TW;
const FONT = 'system-ui, "Segoe UI", Tahoma, sans-serif';
const C = { txt: '#f8fafc', mute: '#a3b3cc', dim: '#7c8aa5' };
const ease = (k, dt) => 1 - Math.pow(1 - k, dt * 60);
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const EMO = /[\p{Extended_Pictographic}\uFE0F\u200D\u20E3]/gu;
const SYM = { '✖': 'إلغاء', '✕': 'إغلاق', '⌫': 'مسح', '↩️': 'رجوع' };

/* ---------- 🧮 دوال صافية (تنفحص بدون متصفح) ---------- */
export function clean(t) { const s = String(t == null ? '' : t); if (SYM[s.trim()]) return SYM[s.trim()]; const c = s.replace(EMO, '').replace(/[▾▶◀☆★]/g, '').replace(/\s+/g, ' ').trim(); return c || SYM[s.trim()] || s.trim(); }
/** أي زر تحت النقطة (بكسلات اللوحة)؛ -1 = ولا شي */
export function hitItem(items, x, y, pad = 6) { for (let i = 0; i < items.length; i++) { const it = items[i]; if (x >= it.x - pad && x <= it.x + it.w + pad && y >= it.y - pad && y <= it.y + it.h + pad) return i; } return -1; }
/** تنقّل بالاتجاهات مثل أجهزة الألعاب: أقرب زر فعلاً بالجهة (dx,dy بإحداثيات اللوحة: y لتحت) */
export function navPick(items, fi, dx, dy) {
  const c = items[fi]; if (!c) return items.length ? 0 : -1;
  const cx = c.x + c.w / 2, cy = c.y + c.h / 2; let best = -1, bs = 1e9;
  items.forEach((it, i) => {
    if (i === fi || it.dis) return; const x = it.x + it.w / 2 - cx, y = it.y + it.h / 2 - cy;
    const along = x * dx + y * dy, side = Math.abs(x * dy) + Math.abs(y * dx); if (along < 4) return;
    const sc = along + side * 2.2; if (sc < bs) { bs = sc; best = i; }
  });
  return best;
}
/** الخيار اللي بعده (دورة) */
export function cycle(list, v) { const i = list.indexOf(v); return list[(i + 1) % list.length]; }
export const TURN = ['30', '45', 'smooth'], VIG = ['light', 'strong', 'off'];
/* «درجة» بالكلمة: علامة ° مع النص العربي تنقلب لليسار (°30) */
export const turnName = (t) => (t === '45' ? 'لفّة 45 درجة' : t === 'smooth' ? 'لف ناعم' : 'لفّة 30 درجة');
export const vigName = (v) => (v === 'strong' ? 'قوية' : v === 'off' ? 'طافية' : 'خفيفة');
/** نقطة على اللوحة المنحنية (بكسل) → مكانها المحلي حول راسك */
export function panelLocal(px, py) { const x = (px / PW - 0.5) * PANEL_W, y = (0.5 - py / PH) * PANEL_H, th = x / R; return [Math.sin(th) * R, y, -Math.cos(th) * R]; }

/* ---------- 🎨 الرسم ---------- */
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function font(g, sz, wt) { g.font = (wt || 800) + ' ' + sz + 'px ' + FONT; }
function txt(g, t, x, y, sz, col, wt, al) { font(g, sz, wt); g.fillStyle = col; g.textAlign = al || 'right'; g.fillText(t, x, y); }
function tw(g, t, sz, wt) { font(g, sz, wt); return g.measureText(t).width; }
function fit(g, t, maxW, sz, wt) { font(g, sz, wt); t = String(t || ''); if (g.measureText(t).width <= maxW) return t; let s = t; while (s.length > 2 && g.measureText(s + '…').width > maxW) s = s.slice(0, -1); return s + '…'; }
function wrap(g, t, maxW, sz, wt) { font(g, sz, wt || 700); const out = []; let line = ''; for (const w of String(t || '').split(/\s+/)) { if (!w) continue; const n = line ? line + ' ' + w : w; if (g.measureText(n).width > maxW && line) { out.push(line); line = w; } else line = n; } if (line) out.push(line); return out; }
function ltr(g, fn) { g.direction = 'ltr'; fn(); g.direction = 'rtl'; }
function starPath(g, cx, cy, r) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.46 : r; g.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } g.closePath(); }
function heart(g, x, y, k, full) {
  g.beginPath(); g.moveTo(x, y + 0.3 * k); g.bezierCurveTo(x, y, x - 0.5 * k, y, x - 0.5 * k, y + 0.3 * k); g.bezierCurveTo(x - 0.5 * k, y + 0.6 * k, x, y + 0.75 * k, x, y + k);
  g.bezierCurveTo(x, y + 0.75 * k, x + 0.5 * k, y + 0.6 * k, x + 0.5 * k, y + 0.3 * k); g.bezierCurveTo(x + 0.5 * k, y, x, y, x, y + 0.3 * k); g.closePath();
  if (full) { g.fillStyle = '#f43f5e'; g.fill(); } g.lineWidth = 5; g.strokeStyle = full ? '#fecdd3' : 'rgba(255,255,255,.45)'; g.stroke();
}

export function createVrUi(o) {
  const { THREE, ctx, S, api } = o;
  const PN = o.phone || null; /* 🥽 نظارة الجوال: نفس اللوحة، بس الاختيار بالنظر أو زر السماعة، ومعها صفحات العوالم وإعدادات النظارة */
  const $ = (s) => document.querySelector(s);
  const U = { built: false, kind: null, page: 'main', items: [], fi: 0, key: '', next: 0, A: 0, yaw: 0, anc: null, follow: false, press: 0, sel: null, selA: 0,
    navT: 0, navHeld: false, hand: 'right', rays: [], prevItem: {}, toastA: 0, toastKey: '', toastOn: false, toastYaw: 0, hudKey: '', hudA: 0, hudYaw: 0, iconGen: 0, bannerT: 0, banner: null, local: false, timer: 0, th: null };
  let cvP, gP, texP, matP, meshP, panel, dim, dimMat, cvT, gT, texT, matT, meshT, toastG, cvH, gH, texH, matH, meshH, hudG, obs = null;
  const lasers = [], cursors = [], ray = new THREE.Raycaster(), V0 = new THREE.Vector3(), FWD = new THREE.Vector3(0, 0, -1);
  const uni = { uSel: { value: new THREE.Vector4(-99, -99, -98, -98) }, uSelA: { value: 0 }, uSelC: { value: new THREE.Color(1, 1, 1) }, uPress: { value: 0 } };
  const sfx = () => ctx.sfx || (window.__G && window.__G.sfx) || null;

  /* ---- أيقونات اللعبة نفسها (icons.js) تترسم على اللوحة: SVG → صورة (مرة وحدة لكل لون) ---- */
  const icons = new Map();
  function ic(g, name, x, y, s, col) {
    const k = name + '|' + col; let im = icons.get(k);
    if (!im) {
      im = new Image(); im.onload = () => { im.ok = true; U.iconGen++; };
      im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(icon(name).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" ').replace(/currentColor/g, col));
      icons.set(k, im);
    }
    if (im.ok) g.drawImage(im, x - s / 2, y - s / 2, s, s);
  }
  function theme() {
    const cs = getComputedStyle(document.body), v = (k, d) => (cs.getPropertyValue(k) || '').trim() || d;
    return { a1: v('--a1', '#fde68a'), a2: v('--a2', '#f59e0b'), ar: v('--ar', '245,158,11').replace(/\s/g, ''), ink: v('--aInk', '#1a1200') };
  }

  /* ---------- 🧱 البناء (أول جلسة بس) ---------- */
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.direction = 'rtl'; g.textBaseline = 'middle'; return [c, g]; }
  function tex(c, mip) {
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    if (mip) { t.anisotropy = Math.min(4, (ctx.renderer && ctx.renderer.capabilities.getMaxAnisotropy()) || 1); } else { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }
    return t;
  }
  const uiMat = (map, extra) => new THREE.MeshBasicMaterial(Object.assign({ map, transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false, toneMapped: false }, extra || {}));
  function curved(w, h, r, seg) {
    const geo = new THREE.PlaneGeometry(w, h, seg, 1), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const th = p.getX(i) / r; p.setXYZ(i, Math.sin(th) * r, p.getY(i), -Math.cos(th) * r); }
    geo.computeVertexNormals(); geo.computeBoundingSphere(); return geo;
  }
  function build() {
    if (U.built) return; U.built = true;
    [cvP, gP] = canvas(PW, PH); texP = tex(cvP, true);
    matP = uiMat(texP);
    /* الزر المختار: يكبر شوي (٣٫٥٪) + إطار بلون النظام بفراغ صغير + توهّج + لمعة وقت الضغط — كله بالشيدر
       (ما نعيد رسم اللوحة ولا نرفعها لكرت الشاشة كل ما تحرّك يدك) */
    matP.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, uni);
      sh.fragmentShader = 'uniform vec4 uSel;\nuniform float uSelA;\nuniform vec3 uSelC;\nuniform float uPress;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      {
        vec2 sz = vec2(${PW}.0, ${PH}.0), px = vec2(vMapUv.x, 1.0 - vMapUv.y) * sz;
        vec2 cc = (uSel.xy + uSel.zw) * 0.5, hs = (uSel.zw - uSel.xy) * 0.5;
        float k = 1.0 + 0.035 * uSelA, rad = 28.0 * k;
        vec2 q = abs(px - cc) - hs * k + rad;
        float sd = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - rad;
        vec2 src = cc + (px - cc) / k;
        vec4 big = vec4(diffuse, opacity) * texture2D(map, vec2(src.x, sz.y - src.y) / sz);
        float ins = (1.0 - smoothstep(-1.5, 1.5, sd)) * step(0.001, uSelA);
        diffuseColor = mix(diffuseColor, big, ins);
        float ring = 1.0 - smoothstep(2.0, 4.5, abs(sd - 8.0));
        float glow = (1.0 - smoothstep(10.0, 40.0, sd)) * step(0.0, sd);
        diffuseColor.rgb = diffuseColor.rgb * (1.0 + ins * (0.10 + 0.35 * uPress) * uSelA) + uSelC * (ins * 0.04 + glow * 0.14) * uSelA;
        diffuseColor.rgb = mix(diffuseColor.rgb, uSelC, ring * uSelA);
      }`);
    };
    matP.customProgramCacheKey = () => 'vrPanel2';
    meshP = new THREE.Mesh(curved(PANEL_W, PANEL_H, R, 24), matP); meshP.renderOrder = 1e6; meshP.frustumCulled = false; meshP.name = 'vrPanel';
    panel = new THREE.Group(); panel.name = 'vrPanelRoot'; panel.add(meshP); panel.visible = false;
    /* ستارة خفيفة تعتّم العالم ورا القائمة (مثل خلفية قائمة الاستراحة بالجوال) — وتمنع تعارض العمق بالعين */
    dimMat = new THREE.MeshBasicMaterial({ color: 0x02030a, side: THREE.BackSide, transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false, toneMapped: false });
    dim = new THREE.Mesh(new THREE.SphereGeometry(1.1, 20, 12), dimMat); dim.renderOrder = 1e6 - 2; dim.frustumCulled = false; dim.visible = false; dim.name = 'vrDim';
    [cvT, gT] = canvas(TW, TH); texT = tex(cvT, !!PN); matT = uiMat(texT);
    meshT = new THREE.Mesh(new THREE.PlaneGeometry(TOAST_W, TOAST_H), matT); meshT.position.z = -TOAST_D; meshT.renderOrder = 1e6 + 1; meshT.frustumCulled = false;
    if (PN) meshT.scale.setScalar(0.9); toastG = new THREE.Group(); toastG.name = 'vrToast'; toastG.add(meshT); toastG.visible = false;
    [cvH, gH] = canvas(HW, HH); texH = tex(cvH, !!PN); matH = uiMat(texH);
    meshH = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62 * HH / HW), matH); meshH.renderOrder = 1e6; meshH.frustumCulled = false;
    hudG = new THREE.Group(); hudG.name = 'vrHud'; hudG.add(meshH); hudG.visible = false;
    /* شعاع اليد: أسطوانة رفيعة تتلاشى لآخرها + نقطة على اللوحة */
    const lg = new THREE.CylinderGeometry(0.0028, 0.0028, 1, 6, 1, true); lg.rotateX(-Math.PI / 2); lg.translate(0, 0, -0.5);
    const lc = []; for (let i = 0; i < lg.attributes.position.count; i++) { const z = -lg.attributes.position.getZ(i); lc.push(1, 1, 1, z > 0.5 ? 0.15 : 0.9); }
    lg.setAttribute('color', new THREE.Float32BufferAttribute(lc, 4));
    const cg = new THREE.CircleGeometry(0.014, 24), cc = []; for (let i = 0; i < cg.attributes.position.count; i++) cc.push(1, 1, 1, i === 0 ? 1 : 0.85);
    cg.setAttribute('color', new THREE.Float32BufferAttribute(cc, 4));
    for (let i = 0; i < 2; i++) {
      const lm = new THREE.Mesh(lg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85, depthTest: false, depthWrite: false, fog: false, toneMapped: false }));
      lm.renderOrder = 1e6 + 3; lm.frustumCulled = false; lm.visible = false; lasers.push(lm);
      const cm = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false }));
      cm.renderOrder = 1e6 + 4; cm.frustumCulled = false; cm.visible = false; cursors.push(cm);
    }
    applyTheme();
    /* أيقونات نحتاجها: نحمّلها من الحين عشان تكون جاهزة أول ما تفتح القائمة */
    const th = U.th; ['pause', 'play', 'flag', 'home', 'help', 'vr', 'eye', 'rotate', 'sliders', 'sound', 'book', 'trophy', 'gem', 'star', 'coin', 'clock', 'down', 'pad', 'dojo', 'back', 'close'].forEach((n) => { ic(gP, n, -99, -99, 1, th.ink); ic(gP, n, -99, -99, 1, C.txt); ic(gP, n, -99, -99, 1, th.a1); });
  }
  function applyTheme() {
    const th = theme(); U.th = th; uni.uSelC.value.set(th.a1);
    for (const l of lasers) l.material.color.set(th.a1);
    for (const c of cursors) c.material.color.set(th.a1).lerp(new THREE.Color(1, 1, 1), 0.4);
  }
  function watchBanner(on) {
    if (obs) { obs.disconnect(); obs = null; }
    const b = $('#banner'); if (!on || !b || typeof MutationObserver === 'undefined') return;
    obs = new MutationObserver(() => { if (b.classList.contains('on')) { U.banner = { t: clean(($('#bName') || {}).textContent), s: clean(($('#bSub') || {}).textContent) }; U.bannerT = 3.4; } });
    obs.observe(b, { attributes: true, attributeFilter: ['class'] });
  }
  function attach(parent, local) {
    build(); U.local = !!local; applyTheme();
    U.parent = parent; addAll();
    watchBanner(true); U.kind = null; U.key = ''; U.hudKey = ''; U.toastKey = ''; U.A = 0; U.toastA = 0; U.next = 0; U.anc = null;
  }
  function addAll() { const P = U.parent; if (!P) return; for (const ob of [panel, dim, toastG, hudG]) if (ob.parent !== P) P.add(ob); if (!U.local) for (const ob of [...lasers, ...cursors]) if (ob.parent !== P) P.add(ob); }
  function detach() {
    if (!U.built) return; watchBanner(false);
    for (const ob of [panel, dim, toastG, hudG, ...lasers, ...cursors]) { ob.removeFromParent(); ob.visible = false; }
    U.kind = null; U.page = 'main'; U.parent = null;
  }
  /* نهاية الجلسة: نرجّع ذاكرة كرت الشاشة (الصور والأشكال تنرفع من جديد لو رجعت تلبس النظارة) */
  function release() {
    detach(); if (!U.built) return;
    for (const t of [texP, texT, texH]) t.dispose();
    for (const m of [meshP, meshT, meshH, dim, ...lasers, ...cursors]) { m.material.dispose(); }
    for (const m of [meshP, meshT, meshH, dim, lasers[0], cursors[0]]) m.geometry.dispose();
  }

  /* ---------- 📋 وش نعرض الحين؟ (نقرأ الصفحة نفسها) ---------- */
  const vis = (el) => !!(el && !el.hidden && el.style.display !== 'none' && el.offsetParent !== null);
  function lab(el) { if (!el) return ''; const l = el.querySelector('.pt b'), v = el.querySelector('.pt small'); return l ? clean(l.textContent) + (v && clean(v.textContent) ? ' — ' + clean(v.textContent) : '') : clean(el.firstChild && el.firstChild.nodeType === 3 && el.children.length ? el.firstChild.textContent : el.textContent); }
  function btnInfo(b) {
    const l = b.querySelector('b'), s = b.querySelector('small');
    let t = l ? clean(l.textContent) : clean(b.textContent) || clean(b.getAttribute('aria-label')); if (!t) t = clean(b.textContent);
    return { t, s: s ? clean(s.textContent) : '', main: b.classList.contains('main'), dis: !!b.disabled, on: b.classList.contains('on') };
  }
  function volume() { const s = sfx(); return s && s.vol ? (s.vol.master ?? 0.85) : 0.85; }
  /* «خيارات أكثر» بنظارة الجوال: أزرار الاستراحة اللي تنفع وأنت لابسها. ولو زر فتح قائمة منسدلة نعرض خياراتها */
  const MORE = ['pWx', 'pTod', 'pChar', 'pOutfit', 'pProg', 'pUpg', 'pGuides', 'pSecret', 'pHero'];
  const MOREC = ['pWx', 'pTod', 'pSleep', 'pChar', 'pOutfit'];
  function moreEls() { const d = $('.dd'); if (d) return [...d.querySelectorAll('button')]; if ($('#upgList') && $('#upgList').classList.contains('on')) return [...document.querySelectorAll('#upgList .buy')]; return (ctx.game && ctx.game.calm ? MOREC : MORE).map((k) => document.getElementById(k)).filter((b) => b && !b.hidden && b.style.display !== 'none'); }
  function moreModel() {
    const d = $('.dd'), shop = !d && $('#upgList') && $('#upgList').classList.contains('on'), bs = moreEls(), row = d && d.previousElementSibling;
    return { kind: 'more', id: d ? 'dd' : shop ? 'shop' : 'more', title: d ? lab(row).split(' — ')[0].split(':')[0] || 'اختر' : shop ? 'المتجر' : 'خيارات أكثر', sub: shop ? clean(($('.shopHead') || {}).textContent) : '',
      items: bs.map((b) => { if (shop) { const r = b.closest('.u'), n = r && r.querySelector('b'); return { t: clean(n ? n.textContent : b.textContent), s: clean(b.textContent) }; } if (d) return { t: clean(b.textContent.replace('✓', '')), s: '', on: b.classList.contains('cur') }; const i = btnInfo(b); if (!i.s && !b.querySelector('.pt')) i.t = lab(b); const q = b.querySelector('.pt'); return q ? { t: clean(q.querySelector('b').textContent), s: clean(q.querySelector('small').textContent) } : i; }), foc: 0 };
  }
  function model() {
    /* شاشة التحميل (بين العوالم): بالنظارة ما تبان، فنعرض اسم العالم والتقدّم على اللوحة */
    const ld = $('#loader');
    if (ld && ld.classList.contains('on') && !ld.classList.contains('boot') && !ld.classList.contains('out')) {
      const f = $('#ldFill'); return { kind: 'loading', title: clean(($('#ldTitle') || {}).textContent) || 'عالم جديد', sub: clean(($('#ldSub') || {}).textContent), pct: Math.max(0, Math.min(100, parseFloat(f && f.style.width) || 0)), msg: clean(($('#ldPct') || {}).textContent) };
    }
    const gd = ctx.guideOn;
    if (gd) {
      const ok = $('#gOk'), act = $('#gAct'), off = $('#gOff');
      return { kind: 'guide', title: clean(gd.title || ($('#gTitle') || {}).textContent || 'شرح'), lines: (gd.lines || []).map(clean).filter(Boolean), note: clean(($('#guide .gtop small') || {}).textContent),
        count: clean(($('#gCount') || {}).textContent), ok: ok ? clean(ok.firstChild && ok.firstChild.nodeType === 3 ? ok.firstChild.textContent : ok.textContent) || 'فهمت' : 'فهمت',
        act: act && !act.hidden ? clean(act.textContent) : '', off: off ? clean(off.textContent) : '', wait: !!(ok && ok.classList.contains('wait')) };
    }
    const m = ctx.menu && ctx.menu.active();
    if (m && m.id === 'pause') {
      if (U.page === 'help') return { kind: 'help', pads: (S.pads || 0) > 0 };
      if (PN && U.page === 'more') return moreModel();
      const st = $('#pzStats'), sp = (c) => clean(((st && st.querySelector('.' + c)) || {}).textContent);
      const s = sfx();
      return { kind: 'pause', world: clean(($('#pzWorld') || {}).textContent), calm: !!(ctx.game && ctx.game.calm), swap: $('#pCalm') && !$('#pCalm').hidden, stats: ctx.game && ctx.game.calm ? [] : [sp('g'), sp('s'), sp('c')], resume: lab($('#pResume')) || 'كمّل اللعب',
        check: vis($('#pCheck')) ? lab($('#pCheck')) : '', hub: vis($('#pHub')) ? lab($('#pHub')) : '', mode: S.mode, vw: PN ? clean(PN.view()) : '', turn: S.cfg.turn, vig: S.cfg.vig, vol: Math.round(volume() * 100), mute: !!(s && s.on === false) };
    }
    if (m && m.id === 'done') {
      return { kind: 'done', title: clean(($('#doneTitle') || {}).textContent), msg: clean(($('#doneMsg') || {}).textContent), btn: clean(($('#doneBtn') || {}).textContent) || 'رجوع للساحة',
        stars: [...document.querySelectorAll('#doneStars > div')].map((d) => ({ on: d.classList.contains('on'), t: clean((d.querySelector('span') || {}).textContent) })),
        stats: [...document.querySelectorAll('#doneStats > div')].map((d) => ({ v: clean((d.querySelector('b') || {}).textContent), t: clean((d.querySelector('span') || {}).textContent) })) };
    }
    if (m) {
      const bs = ctx.menu.buttons(m), f = m.querySelector('.navfocus');
      const h = m.querySelector('#mpTitle') || m.querySelector('h2,h3'), sub = m.querySelector('#kpDisp') || m.querySelector('.mpQ') || m.querySelector('p');
      return { kind: 'menu', id: m.id || '', title: clean(h ? h.textContent : '') || 'قائمة', sub: clean(sub ? sub.textContent : ''), items: bs.map(btnInfo), foc: Math.max(0, bs.indexOf(f)) };
    }
    if (ctx.paused) return { kind: 'paused' };
    return null;
  }

  /* ---------- 🖌️ رسم كل شاشة + أماكن أزرارها (بكسلات اللوحة) ---------- */
  function bgPanel(g, th) {
    g.clearRect(0, 0, PW, PH); rr(g, 6, 6, PW - 12, PH - 12, 56);
    const gr = g.createLinearGradient(0, 0, 0, PH); gr.addColorStop(0, 'rgba(20,26,52,.97)'); gr.addColorStop(1, 'rgba(6,9,22,.97)'); g.fillStyle = gr; g.fill();
    g.lineWidth = 4; g.strokeStyle = 'rgba(' + th.ar + ',.5)'; g.stroke();
    const gl = g.createLinearGradient(320, 0, 1280, 0); gl.addColorStop(0, 'rgba(' + th.ar + ',0)'); gl.addColorStop(0.5, 'rgba(' + th.ar + ',.95)'); gl.addColorStop(1, 'rgba(' + th.ar + ',0)');
    g.fillStyle = gl; g.fillRect(320, 7, 960, 4);
  }
  function badge(g, th, name, x, y, r) {
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); const gr = g.createLinearGradient(0, y - r, 0, y + r); gr.addColorStop(0, th.a1); gr.addColorStop(1, th.a2); g.fillStyle = gr; g.fill();
    ic(g, name, x, y, r * 1.1, th.ink);
  }
  function header(g, th, iconName, title, small) {
    badge(g, th, iconName, PW - 108, 104, 54);
    if (small) { txt(g, fit(g, small, 900, 34, 700), PW - 190, 74, 34, C.mute, 700); txt(g, fit(g, title, 900, 64, 900), PW - 190, 128, 64, C.txt, 900); }
    else txt(g, fit(g, title, 900, 66, 900), PW - 190, 106, 66, C.txt, 900);
  }
  function footer(g, t) { if (PN && !t.startsWith('لحظة')) t = PN.foot; txt(g, fit(g, t, PW - 160, 32, 700), PW / 2, PH - 50, 32, C.mute, 700, 'center'); }
  function drawBtn(g, th, it) {
    const { x, y, w, h } = it; rr(g, x, y, w, h, 28);
    if (it.main) { const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, th.a1); gr.addColorStop(1, th.a2); g.fillStyle = gr; g.fill(); }
    else if (it.warn) { g.fillStyle = 'rgba(244,63,94,.10)'; g.fill(); g.lineWidth = 3; g.strokeStyle = 'rgba(251,113,133,.5)'; g.stroke(); }
    else if (it.ghost) { /* رابط نصي */ }
    else { g.fillStyle = it.on ? 'rgba(' + th.ar + ',.16)' : 'rgba(255,255,255,.065)'; g.fill(); g.lineWidth = 2; g.strokeStyle = it.on ? 'rgba(' + th.ar + ',.6)' : 'rgba(255,255,255,.10)'; g.stroke(); }
    const ink = it.main ? th.ink : it.warn ? '#fecdd3' : it.ghost ? C.mute : C.txt, big = it.main ? 50 : it.ghost ? 31 : 42, wt = it.main ? 900 : it.ghost ? 600 : 800;
    g.globalAlpha = it.dis ? 0.42 : 1;
    const icS = it.main ? 56 : 48, gap = it.ic ? icS + 22 : 0;
    if (it.center) {
      const t = fit(g, it.t, w - 80 - gap, big, wt), wT = tw(g, t, big, wt) + gap, r0 = x + w / 2 + wT / 2;
      if (it.ic) ic(g, it.ic, r0 - icS / 2, y + h / 2, icS, ink);
      txt(g, t, r0 - gap, y + h / 2 + 3, big, ink, wt);
      if (it.ghost) { g.fillStyle = C.mute; g.fillRect(r0 - wT, y + h / 2 + 22, wT, 2); }
    } else {
      let r0 = x + w - 30; if (it.ic) { ic(g, it.ic, r0 - icS / 2, y + h / 2, icS, ink); r0 -= gap; }
      const valW = it.val ? Math.min(330, tw(g, it.val, 38, 800) + 10) : 0;
      if (it.s) { txt(g, fit(g, it.t, r0 - x - 30 - valW, big, wt), r0, y + h / 2 - 17, big, ink, wt); txt(g, fit(g, it.s, r0 - x - 30 - valW, 29, 600), r0, y + h / 2 + 27, 29, it.main ? ink : C.mute, 600); }
      else txt(g, fit(g, it.t, r0 - x - 30 - valW, big, wt), r0, y + h / 2 + 3, big, ink, wt);
      if (it.val) {
        txt(g, it.val, x + 28, y + h / 2 + (it.note ? -14 : 3), 38, th.a1, 800, 'left');
        if (it.note) txt(g, fit(g, it.note, 330, 25, 600), x + 28, y + h / 2 + 28, 25, C.dim, 600, 'left');
      }
    }
    g.globalAlpha = 1;
  }
  const click = (sel) => () => { const b = $(sel); if (b && !b.disabled) b.click(); };
  function drawPause(g, th, m) {
    if (PN) return drawPhonePause(g, th, m);
    header(g, th, 'pause', m.calm ? 'تأمّل' : 'استراحة', m.world);
    /* الجواهر والنجوم والكوينز (يسار الرأس) */
    let x = 60; [['gem', m.stats[0]], ['star', m.stats[1]], ['coin', m.stats[2]]].forEach(([n, v]) => {
      if (!v) return; const w = 96 + tw(g, v, 38, 800); rr(g, x, 70, w, 72, 36); g.fillStyle = 'rgba(255,255,255,.06)'; g.fill();
      ic(g, n, x + 42, 106, 40, n === 'gem' ? '#7dd3fc' : n === 'star' ? th.a1 : '#fcd34d'); ltr(g, () => txt(g, v, x + 74, 108, 38, C.txt, 800, 'left')); x += w + 16;
    });
    g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(60, 186, PW - 120, 2);
    const it = [], R0 = 850, RW = 690, L0 = 60, LW = 730;
    let y = 216; const add = (o2) => { it.push(o2); return o2; };
    add({ id: 'resume', x: R0, y, w: RW, h: 124, t: m.resume, ic: 'play', main: true, act: click('#pResume') }); y += 142;
    if (m.check) { add({ id: 'check', x: R0, y, w: RW, h: 104, t: m.check, ic: 'flag', act: click('#pCheck') }); y += 122; }
    if (m.hub) { add({ id: 'hub', x: R0, y, w: RW, h: 104, t: m.hub, ic: 'home', act: click('#pHub') }); y += 122; }
    add({ id: 'help', x: R0, y, w: RW, h: 104, t: 'التحكم بالنظارة', ic: 'pad', act: () => { U.page = 'help'; snd.select(); } }); y += 122;
    add({ id: 'exit', x: R0, y, w: RW, h: 104, t: 'اطلع من الواقع الافتراضي', ic: 'close', warn: true, act: () => { snd.back(); api.exit(); } });
    /* إعدادات النظارة */
    txt(g, 'إعدادات النظارة', L0 + LW - 6, 234, 34, th.a1, 800);
    let ly = 270;
    add({ id: 'view', x: L0, y: ly, w: LW, h: 110, t: 'الكاميرا', ic: 'eye', val: m.mode === 'fp' ? 'من عيون البطل' : 'طاولة العملاق',
      act: () => { api.setMode(S.mode === 'tp' ? 'fp' : 'tp', true); snd.toggle(S.mode === 'fp'); } }); ly += 128;
    add({ id: 'turn', x: L0, y: ly, w: LW, h: 110, t: 'اللف بالعصا', ic: 'rotate', val: turnName(m.turn), note: m.turn === 'smooth' ? 'مع ستارة الراحة' : '',
      act: () => { S.cfg.turn = cycle(TURN, S.cfg.turn); api.saveCfg(); snd.select(); } }); ly += 128;
    add({ id: 'vig', x: L0, y: ly, w: LW, h: 110, t: 'ستارة الراحة', ic: 'sliders', val: vigName(m.vig), note: m.vig === 'off' && m.mode === 'fp' ? 'بعيون البطل تبقى خفيفة' : m.vig === 'off' ? '' : 'تعتّم الأطراف وقت الحركة',
      act: () => { S.cfg.vig = cycle(VIG, S.cfg.vig); api.saveCfg(); snd.select(); } }); ly += 128;
    /* الصوت: − النسبة + */
    rr(g, L0, ly, LW, 110, 28); g.fillStyle = 'rgba(255,255,255,.065)'; g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,.10)'; g.stroke();
    ic(g, 'sound', L0 + LW - 54, ly + 55, 48, C.txt); txt(g, 'الصوت', L0 + LW - 100, ly + 58, 42, C.txt, 800);
    const vb = (id, bx, sign) => {
      add({ id, x: bx, y: ly + 15, w: 80, h: 80, t: sign > 0 ? 'أعلى' : 'أوطى', nodraw: true, act: () => { const s = sfx(); if (!s || !s.setVol) return; const v = Math.max(0, Math.min(1.2, Math.round((volume() + sign * 0.1) * 20) / 20)); s.setVol('master', v); if (sign > 0 && s.on === false && s.toggle) { s.toggle(); const pb = $('#pSound'); if (pb) pb.textContent = '🔊 الصوت: شغّال ▾'; } snd.move(sign > 0 ? 6 : 2); } });
      rr(g, bx, ly + 15, 80, 80, 22); g.fillStyle = 'rgba(' + th.ar + ',.18)'; g.fill(); g.lineWidth = 3; g.strokeStyle = 'rgba(' + th.ar + ',.6)'; g.stroke();
      g.fillStyle = th.a1; g.fillRect(bx + 21, ly + 52, 38, 6); if (sign > 0) g.fillRect(bx + 37, ly + 36, 6, 38);
    };
    vb('volUp', L0 + 16, 1); vb('volDn', L0 + 316, -1);
    const pct = m.mute ? 'مطفي' : m.vol + '%'; ltr(g, () => txt(g, pct, L0 + 208, ly + 48, 38, th.a1, 800, 'center'));
    rr(g, L0 + 120, ly + 80, 176, 8, 4); g.fillStyle = 'rgba(255,255,255,.12)'; g.fill();
    const f = Math.max(0, Math.min(1, m.vol / 120)); if (f > 0 && !m.mute) { rr(g, L0 + 120 + 176 * (1 - f), ly + 80, 176 * f, 8, 4); g.fillStyle = th.a1; g.fill(); }
    for (const b of it) if (!b.nodraw) drawBtn(g, th, b);
    footer(g, 'وجّه يدك على الزر واضغط الزناد · العصا: تنقّل · A: اختيار · B أو Y: كمّل اللعب');
    return it;
  }
  function drawPhonePause(g, th, m) {
    header(g, th, 'pause', m.calm ? 'تأمّل' : 'استراحة', m.world);
    let x = 60; [['gem', m.stats[0]], ['star', m.stats[1]], ['coin', m.stats[2]]].forEach(([n, v]) => {
      if (!v) return; const w = 96 + tw(g, v, 38, 800); rr(g, x, 70, w, 72, 36); g.fillStyle = 'rgba(255,255,255,.06)'; g.fill();
      ic(g, n, x + 42, 106, 40, n === 'gem' ? '#7dd3fc' : n === 'star' ? th.a1 : '#fcd34d'); ltr(g, () => txt(g, v, x + 74, 108, 38, C.txt, 800, 'left')); x += w + 16;
    });
    g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(60, 186, PW - 120, 2);
    const it = [], R0 = 816, W1 = 724, L0 = 60, H1 = 118, G1 = 18; let y = 214, ly = 214;
    const R1 = (o2) => { it.push({ x: R0, y, w: W1, h: H1, ...o2 }); y += H1 + G1; }, L1 = (o2) => { it.push({ x: L0, y: ly, w: W1, h: H1, ...o2 }); ly += H1 + G1; };
    R1({ id: 'resume', t: m.resume, ic: 'play', main: true, act: click('#pResume') });
    /* 🌿 نبدّل بين اللعب والتأمّل من نفس المكان */
    if (m.swap && PN.swap) { const w2 = (W1 - 16) / 2; it.push({ id: 'worlds', x: R0 + w2 + 16, y, w: w2, h: H1, t: m.calm ? 'الأماكن' : 'العوالم', ic: 'globe', act: () => PN.worlds() }, { id: 'swap', x: R0, y, w: w2, h: H1, t: m.calm ? 'ارجع للعب' : 'تأمّل', ic: m.calm ? 'play' : 'leaf', act: () => PN.swap() }); y += H1 + G1; }
    else R1({ id: 'worlds', t: 'العوالم', s: 'روح لأي عالم من هنا', ic: 'globe', act: () => PN.worlds() });
    if (m.hub) R1({ id: 'hub', t: m.hub, ic: 'home', act: click('#pHub') });
    if (m.check) R1({ id: 'check', t: m.check, ic: 'flag', act: click('#pCheck') });
    if (y < 700 && m.calm) R1({ id: 'moves', t: 'المكان والجلسة', s: 'اجلس، الوقت، الطقس، مؤقّت النوم', ic: 'leaf', act: () => PN.moves() });
    else if (y < 700) R1({ id: 'moves', t: 'الحركات', s: 'تدحرج، جري، ضربة دوّارة', ic: 'dojo', act: () => PN.moves() });
    L1({ id: 'view', t: 'الكاميرا', s: m.vw, ic: 'eye', act: () => { api.setMode(S.mode === 'tp' ? 'fp' : 'tp', true); snd.toggle(S.mode === 'fp'); } });
    L1({ id: 'gset', t: 'إعدادات النظارة', s: 'الصوت، السطوع، التحكم، العدسة', ic: 'vr', act: () => PN.settings() });
    /* الصوت: − النسبة + (تبقى تطالع الزر ويكمّل) */
    const vy = ly; rr(g, L0, vy, W1, H1, 28); g.fillStyle = 'rgba(255,255,255,.065)'; g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,.10)'; g.stroke();
    ic(g, 'sound', L0 + W1 - 54, vy + H1 / 2, 48, C.txt); txt(g, 'الصوت', L0 + W1 - 100, vy + H1 / 2 + 3, 42, C.txt, 800);
    const vb = (id, bx, sign) => {
      it.push({ id, x: bx, y: vy + 11, w: 96, h: 96, t: sign > 0 ? 'أعلى' : 'أوطى', nodraw: true, rep: true, act: () => { const s = sfx(); if (!s || !s.setVol) return; const v = Math.max(0, Math.min(1.2, Math.round((volume() + sign * 0.1) * 20) / 20)); s.setVol('master', v); if (sign > 0 && s.on === false && s.toggle) s.toggle(); snd.move(Math.round(v * 10)); } });
      rr(g, bx, vy + 11, 96, 96, 24); g.fillStyle = 'rgba(' + th.ar + ',.18)'; g.fill(); g.lineWidth = 3; g.strokeStyle = 'rgba(' + th.ar + ',.6)'; g.stroke();
      g.fillStyle = th.a1; g.fillRect(bx + 27, vy + 56, 42, 7); if (sign > 0) g.fillRect(bx + 44, vy + 38, 7, 42);
    };
    vb('volUp', L0 + 366, 1); vb('volDn', L0 + 16, -1); ltr(g, () => txt(g, m.mute ? 'مطفي' : m.vol + '%', L0 + 240, vy + H1 / 2 + 3, 42, th.a1, 800, 'center')); ly += H1 + G1;
    L1({ id: 'more', t: 'خيارات أكثر', s: m.calm ? 'الطقس، الوقت، الشخصية' : 'الطقس، الوقت، الشخصية، المتجر', ic: 'sliders', act: () => { document.querySelectorAll('.dd').forEach((d) => d.remove()); if ($('#upgList')) $('#upgList').classList.remove('on'); U.page = 'more'; snd.select(); } });
    L1({ id: 'help', t: 'وش يسوي كل زر؟', ic: 'help', act: () => { U.page = 'help'; snd.select(); } });
    /* آخر صف: مدار (كل الأنظمة) جنب الخروج */
    if (y < 780) { const w2 = (W1 - 16) / 2; it.push({ id: 'midar', x: R0 + w2 + 16, y, w: w2, h: H1, t: 'مدار', ic: 'globe', act: () => PN.hub() }, { id: 'exit', x: R0, y, w: w2, h: H1, t: 'اطلع', ic: 'close', warn: true, act: () => { snd.back(); api.exit(); } }); y += H1 + G1; }
    for (const b of it) if (!b.nodraw) drawBtn(g, th, b);
    footer(g, ''); return it;
  }
  const HELPP = [['زر التشغيل (بالسماعة)', 'يقفز، يضرب، أو يستخدم'], ['زر التالي', 'تمشي وين تطالع، ومرة ثانية توقف'], ['زر السابق', 'يوقّفك، وبعدها يفتح القائمة'], ['ثبّت نظرك على الأرض', 'تروح لها لحالك'], ['ثبّت نظرك على بوابة أو غرض', 'تروح له وتستخدمه'], ['الأزرار اللي تحت نظرك', 'القائمة، امشِ، اقفز، وزر اللحظة']];
  const HELP = [['العصا اليسرى', 'تمشي (قدّام = وين تطالع)'], ['A أو الزناد اليمين', 'قفز'], ['B', 'ضرب'], ['X', 'تدحرج'], ['القبضة (الزر الجانبي)', 'تمسك وتشيل وتفتح'], ['الزناد اليسار', 'الضربة الدوّارة'],
    ['ضغطة العصا اليسرى', 'جري'], ['العصا اليمنى يمين/يسار', 'تلف حولك'], ['العصا اليمنى فوق/تحت', 'قرّب وبعّد المنظر'], ['ضغطة العصا اليمنى', 'تغيّر الكاميرا'], ['Y', 'قائمة الاستراحة'], ['بالقوائم', 'وجّه يدك واضغط الزناد']];
  const HELP0 = [['ضغطة على الشاشة', 'قفز'], ['ضغطة طويلة', 'مشي تلقائي باتجاه نظرك'], ['بالقوائم', 'طالع الزر واضغط الشاشة']];
  function drawHelp(g, th, m) {
    header(g, th, 'pad', PN ? 'وش يسوي كل زر؟' : 'التحكم بالنظارة', PN ? 'نظارة الجوال' : m.pads ? 'يد التحكم' : 'بدون يد تحكم');
    g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(60, 186, PW - 120, 2);
    const rows = PN ? HELPP : m.pads ? HELP : HELP0, half = Math.ceil(rows.length / 2);
    rows.forEach(([k, v], i) => {
      const col = i < half ? 0 : 1, r = i % half, x1 = col === 0 ? PW - 70 : PW / 2 - 40, y = 228 + r * 92;
      txt(g, fit(g, k, 660, 31, 800), x1, y, 31, th.a1, 800); txt(g, fit(g, v, 660, 40, 700), x1, y + 42, 40, C.txt, 700);
    });
    const it = [{ id: 'back', x: PW / 2 - 260, y: 812, w: 520, h: 100, t: 'رجوع', ic: 'back', main: true, center: true, act: () => { U.page = 'main'; snd.back(); } }];
    it.forEach((b) => drawBtn(g, th, b));
    return it;
  }
  function drawGuide(g, th, m) {
    header(g, th, 'book', m.title, m.note || 'اللعبة واقفة — خذ وقتك');
    if (m.count) { const w = tw(g, m.count, 32, 800) + 48; rr(g, 60, 76, w, 60, 30); g.fillStyle = 'rgba(' + th.ar + ',.16)'; g.fill(); txt(g, m.count, 60 + w / 2, 108, 32, th.a1, 800, 'center'); }
    let sz = 48, lh = 66, lines = [];
    for (;;) { lines = []; for (const l of m.lines) { const ws = wrap(g, l, 1340, sz, 700); ws.forEach((w, j) => lines.push([w, j === 0])); } if (lines.length * lh <= 520 || sz <= 32) break; sz -= 4; lh = Math.round(sz * 1.4); }
    let y = 210 + Math.max(0, (540 - lines.length * lh) * 0.3) + lh / 2;
    for (const [w, first] of lines) { if (y > 760) break; if (first) { g.beginPath(); g.arc(PW - 110, y, 8, 0, Math.PI * 2); g.fillStyle = th.a1; g.fill(); } txt(g, w, PW - 140, y + 2, sz, '#e8eef8', 700); y += lh; }
    const it = [];
    if (m.act) { it.push({ id: 'ok', x: 820, y: 770, w: 640, h: 108, t: m.ok, main: true, center: true, dis: m.wait, act: click('#gOk') }); it.push({ id: 'act', x: 140, y: 770, w: 640, h: 108, t: m.act, center: true, act: click('#gAct') }); }
    else it.push({ id: 'ok', x: 480, y: 770, w: 640, h: 108, t: m.ok, ic: 'play', main: true, center: true, dis: m.wait, act: click('#gOk') });
    if (m.off) it.push({ id: 'off', x: 360, y: 888, w: 880, h: 56, t: m.off, ghost: true, center: true, act: click('#gOff') });
    it.forEach((b) => drawBtn(g, th, b));
    return it;
  }
  function drawDone(g, th, m) {
    badge(g, th, 'trophy', PW / 2, 104, 60);
    txt(g, fit(g, m.title, 1400, 62, 900), PW / 2, 212, 62, C.txt, 900, 'center');
    const n = m.stars.length; let y = 262;
    if (n) {
      m.stars.forEach((s, i) => {
        const cx = PW / 2 + ((n - 1) / 2 - i) * 400;
        starPath(g, cx, y + 58, 54); if (s.on) { const gr = g.createLinearGradient(0, y, 0, y + 116); gr.addColorStop(0, th.a1); gr.addColorStop(1, th.a2); g.fillStyle = gr; g.fill(); } else { g.fillStyle = 'rgba(255,255,255,.05)'; g.fill(); }
        g.lineWidth = 4; g.strokeStyle = s.on ? th.a1 : 'rgba(255,255,255,.3)'; g.stroke();
        wrap(g, s.t, 360, 29, 700).slice(0, 2).forEach((l, j) => txt(g, l, cx, y + 146 + j * 36, 29, s.on ? C.txt : C.mute, 700, 'center'));
      });
      y += 230;
    }
    const k = m.stats.length, IC = ['gem', 'clock', 'down'];
    m.stats.forEach((s, i) => {
      const w = 420, x = PW / 2 + ((k - 1) / 2 - i) * 450 - w / 2; rr(g, x, y, w, 116, 26); g.fillStyle = 'rgba(255,255,255,.06)'; g.fill();
      ic(g, IC[i] || 'star', x + w - 58, y + 58, 48, th.a1); ltr(g, () => txt(g, s.v, x + w / 2 - 20, y + 44, 44, C.txt, 900, 'center'));
      txt(g, s.t, x + w / 2 - 20, y + 90, 28, C.mute, 700, 'center');
    });
    y += 150;
    wrap(g, m.msg, 1300, 36, 700).slice(0, 2).forEach((l, j) => txt(g, l, PW / 2, y + j * 48, 36, '#e2e8f0', 700, 'center'));
    const it = [{ id: 'done', x: PW / 2 - 360, y: 780, w: 720, h: 112, t: m.btn, ic: 'home', main: true, center: true, act: click('#doneBtn') }];
    it.forEach((b) => drawBtn(g, th, b));
    return it;
  }
  function drawMenu(g, th, m) {
    if (PN) return drawPhoneMenu(g, th, m);
    header(g, th, m.id === 'modePick' ? 'play' : 'pad', m.title, '');
    if (m.sub) txt(g, fit(g, m.sub, 1400, 38, 700), PW / 2, 214, 38, C.mute, 700, 'center');
    const bs = m.items, n = bs.length, it = [];
    const grid = n >= 6 && bs.every((b) => b.t.length <= 5 && !b.s);
    const top = m.sub ? 262 : 214, bottom = 866;
    if (grid) {
      const cols = n > 12 ? 4 : 3, cw = 230, ch = Math.min(118, Math.floor((bottom - top - 16 * (Math.ceil(n / cols) - 1)) / Math.ceil(n / cols))), gap = 18, totalW = cols * cw + (cols - 1) * gap, right = PW / 2 + totalW / 2;
      bs.forEach((b, i) => { const c = i % cols, r = Math.floor(i / cols); it.push({ id: 'm' + i, dom: i, x: right - (c + 1) * cw - c * gap, y: top + r * (ch + 16), w: cw, h: ch, t: b.t, main: b.main, dis: b.dis, on: b.on, center: true }); });
    } else {
      const rowH = bs.some((b) => b.s) ? 112 : 98, gap = 14, visN = Math.max(1, Math.floor((bottom - top + gap) / (rowH + gap))), start = Math.max(0, Math.min(m.foc - Math.floor(visN / 2), n - visN));
      for (let i = start; i < Math.min(n, start + visN); i++) { const b = bs[i]; it.push({ id: 'm' + i, dom: i, x: 220, y: top + (i - start) * (rowH + gap), w: PW - 440, h: rowH, t: b.t, s: b.s, main: b.main, dis: b.dis, on: b.on }); }
      const chev = (cy, up) => { g.beginPath(); g.moveTo(PW / 2 - 26, cy + (up ? 10 : -10)); g.lineTo(PW / 2, cy + (up ? -10 : 10)); g.lineTo(PW / 2 + 26, cy + (up ? 10 : -10)); g.lineWidth = 6; g.lineCap = 'round'; g.strokeStyle = th.a1; g.stroke(); };
      if (start > 0) chev(top - 22, true); if (start + visN < n) chev(Math.min(PH - 86, top + visN * (rowH + gap) + 8), false);
    }
    for (const b of it) { b.act = () => { const d = b.dom - m.foc; if (d) ctx.menu.nav(d); ctx.menu.select(); }; drawBtn(g, th, b); }
    footer(g, 'وجّه يدك على الزر واضغط الزناد · العصا: تنقّل · A: اختيار · B: رجوع');
    return it;
  }
  /* قائمة أزرار أي شاشة ثانية، على صفحات (زر «كمّل» بدل السحب بالإصبع)، ومعها «رجوع» دايم */
  function drawPhoneMenu(g, th, m) {
    header(g, th, m.id === 'modePick' ? 'play' : m.id === 'shop' ? 'cart' : 'pad', m.title, '');
    if (m.sub) txt(g, fit(g, m.sub, 1400, 38, 700), PW / 2, 206, 38, C.mute, 700, 'center');
    const bs = m.items, n = bs.length, it = [], long = bs.some((b) => b.s || b.t.length > 22), cols = n > 5 && !long ? 3 : n > 4 ? 2 : 1, top = m.sub ? 244 : 200, rh = long || cols === 1 ? 116 : 100, gap = 16, bot = 780;
    const rows = Math.floor((bot - top + gap) / (rh + gap)), per = rows * cols, pages = Math.max(1, Math.ceil(n / per)); if (U.mk !== m.kind + m.id) { U.mk = m.kind + m.id; U.pg = Math.floor(Math.max(0, m.foc) / per); } U.pg = Math.min(U.pg || 0, pages - 1);
    const cw = cols === 1 ? 1100 : (PW - 120 - gap * (cols - 1)) / cols, right = cols === 1 ? PW / 2 + 550 : PW - 60;
    for (let i = U.pg * per; i < Math.min(n, (U.pg + 1) * per); i++) { const b = bs[i], k = i - U.pg * per, c = k % cols, r = Math.floor(k / cols); it.push({ id: 'm' + i, dom: i, x: right - (c + 1) * cw - c * gap, y: top + r * (rh + gap), w: cw, h: rh, t: b.t, s: b.s, main: b.main, dis: b.dis, on: b.on }); }
    for (const b of it) { b.act = () => { if (m.kind === 'more') { const e = moreEls()[b.dom]; if (e) e.click(); snd.select(); return; } const bs2 = ctx.menu.buttons(ctx.menu.active()); if (bs2[b.dom]) bs2[b.dom].click(); }; }
    const fy = 806, two = pages > 1, bw = 460;
    if (two) it.push({ id: 'pg', x: PW / 2 + 12, y: fy, w: bw, h: 96, t: 'كمّل (' + (U.pg + 1) + ' من ' + pages + ')', ic: 'down', center: true, act: () => { U.pg = (U.pg + 1) % pages; U.key = ''; snd.tab(); } });
    it.push({ id: 'bk', x: two ? PW / 2 - bw - 12 : PW / 2 - bw / 2, y: fy, w: bw, h: 96, t: 'رجوع', ic: 'back', center: true, act: () => back() });
    it.forEach((b) => drawBtn(g, th, b)); return it;
  }
  function drawLoading(g, th, m) {
    badge(g, th, 'globe', PW / 2, 250, 76);
    txt(g, fit(g, m.title, 1400, 70, 900), PW / 2, 410, 70, C.txt, 900, 'center');
    if (m.sub) txt(g, fit(g, m.sub, 1400, 38, 700), PW / 2, 484, 38, C.mute, 700, 'center');
    rr(g, 300, 586, 1000, 22, 11); g.fillStyle = 'rgba(255,255,255,.10)'; g.fill();
    const w = 1000 * m.pct / 100; if (w > 4) { rr(g, 1300 - w, 586, w, 22, 11); const gr = g.createLinearGradient(1300, 0, 300, 0); gr.addColorStop(0, th.a1); gr.addColorStop(1, th.a2); g.fillStyle = gr; g.fill(); }
    if (m.msg) txt(g, fit(g, m.msg, 1000, 36, 700), PW / 2, 660, 36, th.a1, 700, 'center');
    footer(g, 'لحظة… نجهّز العالم (لا تتحرك كثير)');
    return [];
  }
  function drawPaused(g, th) {
    header(g, th, 'pause', 'اللعبة واقفة', '');
    const it = [{ id: 'resume', x: PW / 2 - 380, y: 380, w: 760, h: 118, t: 'كمّل اللعب', ic: 'play', main: true, center: true, act: () => ctx.togglePause(false) },
      { id: 'exit', x: PW / 2 - 380, y: 530, w: 760, h: 96, t: PN ? 'اطلع من النظارة' : 'اطلع من الواقع الافتراضي', ic: 'close', warn: true, center: true, act: () => api.exit() }];
    it.forEach((b) => drawBtn(g, th, b)); footer(g, 'وجّه يدك على الزر واضغط الزناد · Y: كمّل');
    return it;
  }
  function drawPanel(m) {
    const g = gP, th = U.th; g.direction = 'rtl'; g.textBaseline = 'middle'; bgPanel(g, th);
    const it = m.kind === 'pause' ? drawPause(g, th, m) : m.kind === 'help' ? drawHelp(g, th, m) : m.kind === 'guide' ? drawGuide(g, th, m) : m.kind === 'done' ? drawDone(g, th, m) : m.kind === 'menu' || m.kind === 'more' ? drawMenu(g, th, m) : m.kind === 'loading' ? drawLoading(g, th, m) : drawPaused(g, th);
    texP.needsUpdate = true; return it;
  }
  function defaultFocus(m, it) {
    if (m.kind === 'menu' && !PN) { const i = it.findIndex((b) => b.dom === m.foc); return i < 0 ? 0 : i; }
    const i = it.findIndex((b) => b.main); return i < 0 ? 0 : i;
  }

  /* ---- رسائل البطل (say) والإعلانات الكبيرة ---- */
  function toastModel() {
    if (U.bannerT > 0 && U.banner && U.banner.t) return { b: 1, t: U.banner.t, s: U.banner.s };
    const t = $('#toast'); if (!t || !t.classList.contains('on')) return null;
    return { b: 0, n: clean(((t.querySelector('b')) || {}).textContent) || 'البطل الهادئ', t: clean(($('#toastText') || {}).textContent) };
  }
  function drawToast(m) {
    const g = gT, th = U.th; g.direction = 'rtl'; g.textBaseline = 'middle'; g.clearRect(0, 0, TW, TH);
    let lines, sz = 40; if (!m.b) { for (;;) { lines = wrap(g, m.t, TW - 260, sz, 700); if (lines.length <= 3 || sz <= 30) break; sz -= 4; } lines = lines.slice(0, 3); }
    const h = m.b ? 200 : Math.max(150, 84 + lines.length * (sz + 14)), y0 = (TH - h) / 2;
    rr(g, 6, y0, TW - 12, h, 40); const gr = g.createLinearGradient(0, y0, 0, y0 + h); gr.addColorStop(0, 'rgba(22,26,58,.96)'); gr.addColorStop(1, 'rgba(10,12,32,.96)'); g.fillStyle = gr; g.fill();
    g.lineWidth = 3; g.strokeStyle = 'rgba(' + th.ar + ',.55)'; g.stroke();
    if (m.b) {
      starPath(g, TW - 100, TH / 2, 46); g.fillStyle = th.a1; g.fill();
      txt(g, fit(g, m.t, TW - 260, 58, 900), TW - 170, TH / 2 - (m.s ? 26 : 0), 58, th.a1, 900); if (m.s) txt(g, fit(g, m.s, TW - 260, 36, 700), TW - 170, TH / 2 + 36, 36, C.txt, 700);
    } else {
      badge(g, th, 'dojo', TW - 90, y0 + 74, 46);
      txt(g, m.n, TW - 170, y0 + 44, 29, th.a1, 800);
      lines.forEach((l, i) => txt(g, l, TW - 170, y0 + 96 + i * (sz + 14), sz, C.txt, 700));
    }
    texT.needsUpdate = true;
  }
  /* ---- شريط القلوب والجواهر (وقت اللعب) ---- */
  function hudModel() {
    const p = ctx.player, gems = clean(($('#shards') || {}).textContent).replace(/\s+/g, '');
    return { hp: p ? Math.max(0, Math.ceil(p.hp)) : 0, max: p ? Math.min(10, p.maxHp || 5) : 5, gems, fwd: !!S.autoFwd, mode: S.mode, pads: (S.pads || 0) > 0 };
  }
  function drawHud(m) {
    const g = gH; g.direction = 'rtl'; g.textBaseline = 'middle'; g.clearRect(0, 0, HW, HH);
    rr(g, 6, 6, HW - 12, PN && !m.fwd ? 104 : HH - 12, 36); g.fillStyle = 'rgba(8,12,32,.8)'; g.fill(); g.lineWidth = 3; g.strokeStyle = 'rgba(125,211,252,.45)'; g.stroke();
    for (let i = 0; i < m.max; i++) heart(g, 960 - i * 66, 26, 54, i < m.hp);
    ic(g, 'gem', 74, 54, 56, '#7dd3fc'); ltr(g, () => txt(g, m.gems || '0', 112, 56, 46, '#e0f2fe', 800, 'left'));
    const hint = PN ? '' : m.pads ? 'Y: القائمة · ضغطة العصا اليمنى: ' + (m.mode === 'tp' ? 'من عيون البطل' : 'الطاولة') : 'ضغطة: قفز · ضغطة طويلة: مشي تلقائي';
    if (hint || m.fwd) txt(g, fit(g, hint + (m.fwd ? (hint ? ' · ' : '') + 'مشي تلقائي' : ''), HW - 60, 32, 700), HW - 30, 146, 32, '#cbd5e1', 700);
    texH.needsUpdate = true;
  }

  /* ---------- 🔄 كل فريم ---------- */
  function refresh() {
    const m = model(), th = U.th, key = m ? JSON.stringify(m) + th.a1 + U.iconGen : '';
    const kind = m ? (m.kind === 'help' || m.kind === 'more' ? 'pause' : m.kind) : null;
    if (kind !== U.kind) {
      const was = U.kind; U.kind = kind; U.key = '';
      if (!kind) { U.page = 'main'; U.items = []; }
      else if (!was) U.recenter = true;
      if (kind) applyTheme();
    }
    if (m && key !== U.key) {
      const sub = m.kind + (m.kind === 'menu' || m.kind === 'more' ? m.id + (PN ? U.pg || 0 : '') : ''), first = U.sub !== sub; U.sub = sub;
      U.key = key; const old = U.items[U.fi]; U.items = drawPanel(m);
      if (first) U.fi = defaultFocus(m, U.items);
      else if (m.kind === 'menu' && !PN) U.fi = defaultFocus(m, U.items);
      else { const j = old ? U.items.findIndex((b) => b.id === old.id) : -1; U.fi = j >= 0 ? j : Math.min(U.fi, U.items.length - 1); }
      if (first && U.items[U.fi]) U.sel = null;
    }
    if (!m) U.sub = '';
    const tm = toastModel(), tk = tm ? JSON.stringify(tm) + th.a1 + U.iconGen : '';
    if (tk !== U.toastKey) { const was = U.toastOn; U.toastKey = tk; U.toastOn = !!tm; if (tm) { drawToast(tm); if (!was) U.toastSnap = true; } }
    const hm = hudModel(), hk = JSON.stringify(hm) + U.iconGen;
    if (hk !== U.hudKey) { U.hudKey = hk; drawHud(hm); }
  }
  function activate(i, hand) {
    const it = U.items[i]; if (!it) return;
    if (it.dis) { snd.nope && snd.nope(); return; }
    U.fi = i; U.press = 1; api.haptic && api.haptic(hand || U.hand, 0.35, 30);
    try { it.act && it.act(); } catch (e) { console.warn('vr-ui', e); }
    U.next = 0;
  }
  function back() {
    const m = U.kind;
    if (m === 'pause') {
      if (PN && U.page === 'more' && $('.dd')) { const d = $('.dd'), b = d.previousElementSibling; if (b) b.classList.remove('ddOpen'); d.remove(); snd.back(); }
      else if (PN && U.page === 'more' && $('#upgList') && $('#upgList').classList.contains('on')) { $('#upgList').classList.remove('on'); snd.back(); }
      else if (U.page !== 'main') { U.page = 'main'; snd.back(); } else ctx.togglePause(false);
    }
    else if (m === 'menu') ctx.menu.back();
    else if (m === 'done' && PN) click('#doneBtn')();
    else if (m === 'guide') click('#gOk')();
    else if (m === 'paused') ctx.togglePause(false);
    U.next = 0;
  }
  function move(dx, dy) {
    let j = navPick(U.items, U.fi, dx, dy);
    if (!PN && j < 0 && U.kind === 'menu' && dy) { ctx.menu.nav(dy); U.next = 0; snd.move(); return; }
    if (j < 0) return;
    const it = U.items[j];
    if (!PN && U.kind === 'menu' && it.dom != null) { const cur = U.items[U.fi]; const d = it.dom - (cur && cur.dom != null ? cur.dom : 0); if (d) ctx.menu.nav(d); }
    U.fi = j; snd.move(j); api.haptic && api.haptic(U.hand, 0.12, 12);
  }
  function input(dt, v) {
    const st = v.st, e = v.edges || {};
    U.navT = Math.max(0, U.navT - dt);
    if (st) {
      let y = -st.ly; const x = st.lx; if (Math.abs(st.ry) > Math.abs(y)) y = -st.ry;
      const mag = Math.max(Math.abs(x), Math.abs(y));
      if (mag < 0.3) { U.navHeld = false; U.navT = 0; }
      else if (mag > 0.55 && U.navT <= 0) { if (Math.abs(y) >= Math.abs(x)) move(0, y > 0 ? -1 : 1); else move(x > 0 ? 1 : -1, 0); U.navT = U.navHeld ? 0.12 : 0.35; U.navHeld = true; }
    }
    if (!PN && U.kind === 'menu' && ctx.menu && ctx.menu.active() && !ctx.menu.active().querySelector('.navfocus')) ctx.menu.nav(0);
    /* الأشعة: وين تأشّر كل يد — اليد اللي تحرّكت على زر جديد هي اللي تختار */
    for (const r of U.rays) { if (r.item !== U.prevItem[r.hand]) { U.prevItem[r.hand] = r.item; if (r.item >= 0) U.hand = r.hand; } }
    const pr = U.rays.find((r) => r.item >= 0 && r.hand === U.hand) || U.rays.find((r) => r.item >= 0);
    if (pr && pr.item !== U.fi) { U.fi = pr.item; snd.move(pr.item); api.haptic && api.haptic(pr.hand, 0.12, 12); }
    for (const r of U.rays) if (r.trigE) { U.hand = r.hand; if (r.item >= 0) activate(r.item, r.hand); }
    if (!U.rays.length && (e.Rt || e.Lt)) activate(U.fi, e.Rt ? 'right' : 'left');
    if (e.A) activate(U.fi, 'right');
    else if (e.B) back();
    else if (e.Y) { if (U.kind === 'pause' || U.kind === 'paused') ctx.togglePause(false); else if (U.kind === 'menu') ctx.menu.back(); }
    else if (e.Rs) { api.setMode(S.mode === 'tp' ? 'fp' : 'tp', true); snd.toggle(S.mode === 'fp'); U.next = 0; }
  }
  function pickRays(v) {
    U.rays = [];
    const live = U.kind && U.A > 0.6 && !U.local;
    for (let i = 0; i < (v.rays || []).length; i++) {
      const r = v.rays[i], o2 = { hand: r.hand, src: r.src, trigE: !!r.trigE, item: -1, hit: null, o: r.o, d: r.d };
      if (live) { ray.set(r.o, r.d); ray.far = 6; const h = ray.intersectObject(meshP, false)[0]; if (h && h.uv) { o2.hit = h; o2.item = hitItem(U.items, h.uv.x * PW, (1 - h.uv.y) * PH); } }
      U.rays.push(o2);
    }
  }
  function drawRays() {
    const live = U.kind && U.A > 0.3 && !U.local;
    for (let i = 0; i < 2; i++) {
      /* نظارة الكرتون: الشعاع من راسك (ما يبان) — بس النقطة على اللوحة */
      const r = live ? U.rays[i] : null, L = lasers[i], Cu = cursors[i];
      if (!r) { L.visible = false; Cu.visible = false; continue; }
      const len = r.hit ? r.hit.distance : 1.2;
      L.visible = r.hand !== 'none'; L.position.copy(r.o); L.quaternion.setFromUnitVectors(FWD, r.d); L.scale.set(1, 1, len); L.material.opacity = (r.hit ? 0.9 : 0.4) * U.A;
      Cu.visible = !!r.hit; if (r.hit) { Cu.position.copy(r.hit.point).addScaledVector(r.d, -0.006); Cu.lookAt(r.o); Cu.material.opacity = U.A; Cu.scale.setScalar(r.item >= 0 ? 1.25 : 1); }
    }
  }
  function frame(dt, v) {
    if (!U.built || !U.parent) return;
    if (panel.parent !== U.parent) addAll(); /* لو أحد شال اللوحة من المشهد (تحميل عالم) نرجّعها */
    U.next -= dt; U.bannerT = Math.max(0, U.bannerT - dt);
    if (U.next <= 0 || U.iconGen !== U.lastGen) { U.next = 0.12; U.lastGen = U.iconGen; refresh(); }
    /* ---- اللوحة: تظهر بنعومة وتطلع شوي لفوق، وتلحق اتجاه راسك بكسل (مو ملصوقة بعيونك) ---- */
    let on = !!U.kind && !v.hide; U.A += ((on ? 1 : 0) - U.A) * ease(on ? 0.2 : 0.3, dt); if (!on && U.A < 0.01) U.A = 0;
    panel.visible = U.A > 0.004; dim.visible = panel.visible; matP.opacity = U.A; dimMat.opacity = (U.kind === 'loading' && PN ? 1 : 0.5) * U.A;
    const hy = v.local ? 0 : v.headYaw;
    if (!v.local) {
      const hp = v.head;
      if (!U.anc || U.recenter) { U.anc = (U.anc || new THREE.Vector3()).copy(hp); U.yaw = hy; U.recenter = false; U.follow = false; }
      if (U.snapAnc) { U.anc.copy(hp); U.snapAnc = false; } else U.anc.lerp(hp, ease(0.1, dt));
      const dY = wrapA(hy - U.yaw); if (Math.abs(dY) > (PN ? 1.05 : 0.6)) U.follow = true; if (U.follow) { U.yaw += dY * ease(0.08, dt); if (Math.abs(dY) < 0.05) U.follow = false; }
      panel.position.copy(U.anc); dim.position.copy(hp);
      panel.rotation.set(PITCH - 0.035 * (1 - U.A), U.yaw + Math.PI, 0, 'YXZ');
    } else { panel.position.set(0, 0, 0); dim.position.set(0, 0, 0); panel.rotation.set(PITCH - 0.035 * (1 - U.A), 0, 0, 'YXZ'); }
    panel.updateMatrixWorld(true);
    /* ---- اليدين: وين تأشّر، والضغطات ---- */
    pickRays(v);
    if (U.kind && !U.local) input(dt, v);
    if (U.next <= 0) refresh();
    on = !!U.kind && !v.hide;
    /* الزر المختار: الإطار ينزلق له بنعومة */
    const it = on ? U.items[U.fi] : null;
    if (it) {
      if (!U.sel) U.sel = [it.x, it.y, it.x + it.w, it.y + it.h];
      const k = ease(0.35, dt), s2 = U.sel; s2[0] += (it.x - s2[0]) * k; s2[1] += (it.y - s2[1]) * k; s2[2] += (it.x + it.w - s2[2]) * k; s2[3] += (it.y + it.h - s2[3]) * k;
      uni.uSel.value.set(s2[0], s2[1], s2[2], s2[3]);
    }
    U.selA += ((it ? 1 : 0) - U.selA) * ease(0.3, dt); uni.uSelA.value = U.selA; U.press = Math.max(0, U.press - dt * 4); uni.uPress.value = U.press;
    /* ---- رسالة البطل: تحت نظرك وقت اللعب، وفوق اللوحة لو فيه قائمة ---- */
    const tOn = U.toastOn; U.toastA += ((tOn ? 1 : 0) - U.toastA) * ease(tOn ? 0.2 : 0.25, dt); if (!tOn && U.toastA < 0.01) U.toastA = 0;
    toastG.visible = U.toastA > 0.004; matT.opacity = U.toastA;
    if (U.toastSnap) { U.toastYaw = hy; U.toastSnap = false; }
    const tdY = wrapA(hy - U.toastYaw); if (Math.abs(tdY) > 0.35) U.toastYaw += tdY * ease(0.1, dt);
    const tYaw = on ? (v.local ? 0 : U.yaw) : U.toastYaw, tPitch = on ? 0.27 : PN ? -0.29 : -0.16;
    if (v.local) toastG.position.set(0, 0, 0); else toastG.position.copy(on ? U.anc : v.head);
    toastG.rotation.set(tPitch, v.local ? (on ? 0 : wrapA(tYaw - hy)) : tYaw + Math.PI, 0, 'YXZ');
    /* ---- القلوب والجواهر: تحت يمين، مايلة تواجه عينك ---- */
    const hOn = !on && !v.noHud && !v.hide, sd = PN ? PN.side() : 1; U.hudA += ((hOn ? 1 : 0) - U.hudA) * ease(0.15, dt);
    hudG.visible = U.hudA > 0.01; matH.opacity = U.hudA;
    const hdY = wrapA(hy - U.hudYaw); if (Math.abs(hdY) > 0.5) U.hudYaw += hdY * ease(0.06, dt); else U.hudYaw += hdY * ease(0.02, dt);
    if (v.local) { hudG.position.set(0, 0, 0); hudG.rotation.set(0, 0, 0); } else { hudG.position.copy(v.head); hudG.rotation.set(0, U.hudYaw + Math.PI, 0); }
    meshH.position.set(0.44 * sd, -0.44, -0.85); meshH.rotation.set(-0.38, -0.5 * sd, 0, 'YXZ');
    drawRays();
  }
  /* ---------- 🥽 نظارة الجوال: وش تحت النظر، والتنقل بزر واحد ---------- */
  const _pk = { i: -1, d: 1.6, id: '', rep: false };
  function pick(o2, d) { if (!U.kind || U.A < 0.5) return null; ray.set(o2, d); ray.far = 6; const h = ray.intersectObject(meshP, false)[0]; if (!h || !h.uv) return null; _pk.i = hitItem(U.items, h.uv.x * PW, (1 - h.uv.y) * PH, 12); const it = U.items[_pk.i]; _pk.d = h.distance; _pk.id = (U.sub || '') + (it ? it.id : ''); _pk.rep = !!(it && it.rep); return _pk; }
  function focus(i) { if (U.items[i] && U.fi !== i) { U.fi = i; snd.move(i); } }
  /* ترتيب «التالي»: من فوق لتحت باليمين وبعدها اليسار (نفس ترتيب الرسم). ولو كنا بأول زر و«السابق» = رجوع */
  function step(dir) { const n = U.items.length; if (!n) return false; let j = U.fi + dir; if (j < 0) return false; if (j >= n) j = 0; U.fi = j; snd.move(j); return true; }
  /* لفّة بالعصا: كل اللوحات تلف معك (تبقى بنفس مكانها قدّامك، والعالم هو اللي يلف) */
  function snap(d) { U.hudYaw += d; U.toastYaw += d; if (U.kind) { U.yaw += d; U.snapAnc = true; } }
  /* وقت ضغطة «اختيار» من مصدر بدون أزرار (نظارة كرتون: النظر = المؤشر) */
  function selectSrc(src) {
    const r = U.rays.find((q) => q.src === src && q.item >= 0);
    if (r) activate(r.item, r.hand); else if (U.kind) activate(U.fi, 'none');
  }

  /* ---------- 🔍 معاينة بدون نظارة (للفحص والصور): اللوحة قدّام كاميرا اللعبة العادية ---------- */
  function preview(on, opt) {
    opt = opt || {};
    if (on === false || on === 'off') { clearInterval(U.timer); U.timer = 0; detach(); return null; }
    if (!U.timer) { attach(ctx.camera, true); U.timer = setInterval(() => frame(0.1, { local: true, rays: [], noHud: opt.noHud }), 100); }
    if (on === 'help') U.page = 'help'; else if (on === 'main') U.page = 'main';
    U.next = 0; frame(0.1, { local: true, rays: [], noHud: opt.noHud });
    if (opt.focus != null && U.items[opt.focus]) { U.fi = opt.focus; U.sel = null; }
    if (opt.press) U.press = 1;
    return summary();
  }
  function summary() { return { kind: U.kind, page: U.page, fi: U.fi, items: U.items.map((b) => b.id + ':' + (b.t || '')), toast: U.toastOn, hud: U.hudKey, A: +U.A.toFixed(2) }; }
  function itemCenter(id) {
    const it = U.items.find((b) => b.id === id); if (!it || !meshP) return null;
    const [x, y, z] = panelLocal(it.x + it.w / 2, it.y + it.h / 2); meshP.updateMatrixWorld(true); return meshP.localToWorld(V0.set(x, y, z)).toArray();
  }
  const canvases = () => (U.built ? { panel: cvP, toast: cvT, hud: cvH } : null);
  return { build, attach, detach, release, frame, pick, focus, step, back, dir: move, press: () => activate(U.fi, 'none'), selectSrc, snap, preview, summary, itemCenter, canvases, get built() { return U.built; }, get kind() { return U.kind; }, get state() { return U; } };
}
