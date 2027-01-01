/* 🌐 المتصفح من داخل النظارة:
   - تطالع الصفحة فيتحرك المؤشر معك. ⏯ يضغط اللي تطالعه، ⏭ ينزّل الصفحة، ⏮ يفتح أزرار المتصفح.
   - بالنظر بس (بدون أزرار): سهمين ▲▼ جنب الشاشة تطالعهم فتتحرك الصفحة، وزر «👆 اضغط» ثم تثبّت نظرك على الرابط.
   - الكتابة: كيبورد عربي/إنجليزي/أرقام قدامك، أو بصوتك.
   - «وضع المشاهدة»: المؤشر يختفي، ⏯ يشغّل ويوقّف، ⏭ يقدّم. والعدسة تكبّر الجزء اللي تطالعه.
   - كلام الصفحة يكبر لحاله داخل النظارة (نكبّر الصفحة نفسها فيبقى حاد)، ويرجع عادي لما تطلع.
   اللي تكتبه أو تقوله ما ينحفظ. نحفظ بس أسماء آخر المواقع بجهازك، وتقدر تمسحها. */
import * as THREE from 'three';
import { uvToPage, hostOf, freeLeft, HOME } from './cloud-screen.js';
import { TV_Y, CHORD, SAG } from './lounge-screen.js';
import { cleanSites, cleanWebUrl, siteName } from './lounge-web.js';

const KEY = 'nw_lgw', SZ = [1, 1.33, 1.67], SZ_NM = ['عادي', 'كبير', 'أكبر'];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (k, dt) => 1 - Math.exp(-k * dt);
const AR = (n) => String(n).replace(/[0-9]/g, (c) => '٠١٢٣٤٥٦٧٨٩'[c]);
const HOST_OK = /^[^\s/<>"'\\]{3,80}$/;
/* الصفوف مثل كيبورد الجوال من اليسار لليمين (اللوحة ترسم من اليمين، فنقلبها) */
const KEYS = { ar: ['ضصثقفغعهخحج', 'شسيبلاتنمكط', 'ذئءؤرىةوزظدأ'], en: ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'], nm: ['1234567890', '.@-_/:?&=#', '!؟،+*%()"\''] };
const _a = new THREE.Vector3(), _s = new THREE.Vector3();

function load() {
  let o = null; try { o = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { o = null; } o = o && typeof o === 'object' ? o : {};
  return { z: [0, 1, 2].includes(o.z) ? o.z : 1, dw: o.dw ? 1 : 0, v: Number.isFinite(o.v) ? clamp(o.v, 0, 1) : 1, rec: Array.isArray(o.rec) ? o.rec.filter((h) => typeof h === 'string' && HOST_OK.test(h)).slice(0, 6) : [] };
}

export class VrWeb {
  constructor(V) {
    this.V = V; this.L = V.L; this.P = load(); this.g = { k: 'web', x: 0, y: 0, sx: 0.5, sy: 0.5, d: 1 }; this.vm = false; this.rg = { k: 'rail', dir: 1, d: 1 }; this.pt = { x: 0.5, y: 0.5 }; this.ptT = 0; this.seen = 0;
    this.arm = 0; this.fl = 0; this.sc = 0; this.scT = 0; this.mvT = 0; this.mx = -1; this.my = -1; this.rt = 0; this.an = { x: -9, y: -9, n: 0 }; this.size = -1; this.was = false; this.url = ''; this.rec = null; this.kb = { t: '', to: 'page', ly: 'ar' };
    const c = this.c = document.createElement('canvas'); c.width = 160; c.height = 400; this.tex = new THREE.CanvasTexture(c); this.tex.colorSpace = THREE.SRGBColorSpace;
    this.rail = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.7), new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthWrite: false, toneMapped: false, fog: false })); this.rail.renderOrder = 7; this.rail.visible = false; this.hov = 0; this.drawRail(); this.L.scene.add(this.rail);
  }
  get C() { return this.L.cloud; }
  get cs() { return this.L.cloud.cs; }
  get live() { return this.C.live && this.cs.frames > 0; }
  keep() { try { localStorage.setItem(KEY, JSON.stringify(this.P)); } catch (e) { /* */ } }
  drawRail() {
    const g = this.c.getContext('2d'); g.clearRect(0, 0, 160, 400); g.textAlign = 'center'; g.textBaseline = 'middle';
    [[1, 8], [-1, 208]].forEach(([d, y]) => { const h = this.hov === d; g.beginPath(); g.roundRect(8, y, 144, 184, 40); g.fillStyle = h ? 'rgba(30,64,96,.98)' : 'rgba(14,16,27,.86)'; g.fill(); g.lineWidth = h ? 8 : 4; g.strokeStyle = h ? '#bae6fd' : 'rgba(255,255,255,.4)'; g.stroke(); g.fillStyle = '#fff'; g.beginPath(); const m = y + 92, q = d * 30; g.moveTo(80, m - q); g.lineTo(80 + 40, m + q); g.lineTo(80 - 40, m + q); g.closePath(); g.fill(); });
    this.tex.needsUpdate = true;
  }

  /* ---------- وش تطالع؟ (من gaze) ---------- */
  gaze(R) {
    if (!this.live) return null;
    if (this.rail.visible) { const h = R.intersectObject(this.rail, false)[0]; if (h && h.uv) { this.rg.dir = h.uv.y > 0.5 ? -1 : 1; this.rg.d = h.distance; return this.rg; } }
    const tv = this.C.tv(); if (!tv) return null; const h = R.intersectObject(tv.ex.scr, false)[0], p = h && h.uv ? uvToPage(h.uv, this.C.fitOf(tv)) : null; if (!p) return null;
    const q = this.cs.toPage(p); this.g.sx = p.x; this.g.sy = p.y; this.g.x = q.x; this.g.y = q.y; this.g.d = h.distance; return this.g;
  }
  /* تثبيت النظر: نفس المكان ما دام نظرك ضمن دائرة صغيرة */
  key(g) { const A = this.an; if (Math.hypot((g.x - A.x) * 1.78, g.y - A.y) > 0.05 / this.cs.view.z) { A.x = g.x; A.y = g.y; A.n++; } return 'w:' + A.n; }
  need(g, base) { return g.k === 'web' ? (!this.vm && (this.arm > 0 || this.P.dw) ? base : 0) : g.k === 'btn' && g.key.startsWith('kb:c') ? Math.max(0.7, base * 0.5) : base; }

  /* ---------- كل فريم ---------- */
  tick(dt, g) {
    const V = this.V, C = this.C, cs = this.cs, live = this.live, now = performance.now();
    if (live !== this.was) { this.was = live; this.size = -1; this.sc = 0; this.vm = false; this.pend = 0; if (live) this.hello(); else if (['web', 'webx', 'webgo', 'webv', 'kb'].includes(V.cur) && V.top()) V.shut(); }
    this.fl = Math.max(0, this.fl - dt); if (this.arm > 0) this.arm -= dt; const hv = live && g.k === 'rail' ? -g.dir : 0; if (hv !== this.hov) { this.hov = hv; this.drawRail(); }
    if (!live) { this.rail.visible = false; return; }
    if (C.pg.on) C.pg.close(); if (C.focus) C.setFocus(false); if (this.pend) this.settle(dt);
    /* الصفحة البيضاء قريبة من عيونك بالظلام: ننزّل سطوعها شوي */
    { const tv = C.tv(), u = tv && tv.ex.scr.material.userData.u; if (u && u.uBright.value === 1) u.uBright.value = 0.84; }
    if (cs.admin && this.size !== this.P.z) { this.size = this.P.z; const q = this.lay(); cs.layout(q.w, q.h, q.z); }
    if (cs.url !== this.url) { this.url = cs.url; this.visit(hostOf(cs.url)); if (V.cur === 'web' && V.top() === 'set') V.page('web'); }
    /* السهمين جنب الشاشة (يمين)، بنفس كبرها */
    { const tv = C.tv(), r = this.rail; r.visible = !!tv && !this.vm && !V.top() && V.cd <= 0; if (r.visible) { const M = tv.ex.scr.matrixWorld; _s.setFromMatrixScale(M); r.position.copy(_a.set(CHORD / 2 + 0.26, TV_Y, SAG).applyMatrix4(M)); r.scale.setScalar(_s.x); r.lookAt(V.cam.position); r.updateMatrixWorld(); } }
    /* العدسة: تطالع طرف الشاشة فتمشي الصفحة لهالطرف بهدوء */
    if (g.k === 'web' && cs.view.z > 1 && !this.vm) { const e = 0.17, d = (s) => (s < e ? (s - e) / e : s > 1 - e ? (s - 1 + e) / e : 0), v = cs.view, x = d(g.sx), y = d(g.sy); if (x || y) cs.setView(v.z, v.x + (x * 0.6 * dt) / v.z, v.y + (y * 0.75 * dt) / v.z); }
    if (g.k === 'web' && !this.vm) {
      /* ضغطة الزر تهز الراس شوي: المؤشر ينعّم الحركة */
      const p = this.pt, k = now - this.seen > 250 ? 1 : ease(14, dt); this.seen = now; p.x += (g.x - p.x) * k; p.y += (g.y - p.y) * k;
      if ((this.mvT -= dt) <= 0 && Math.hypot(p.x - this.mx, p.y - this.my) > 0.003) { this.mvT = 0.09; this.mx = p.x; this.my = p.y; cs.pointer('move', p); }
    }
    if (g.k === 'rail') { this.rt += dt; if (this.rt > 0.35) this.sc = clamp(this.sc + g.dir * cs.h * 1.1 * dt, -cs.h, cs.h); } else this.rt = 0;
    /* التمرير على دفعات ناعمة بدل قفزة وحدة */
    if ((this.scT -= dt) <= 0 && Math.abs(this.sc) > 1) { this.scT = 0.04; const d = Math.sign(this.sc) * Math.min(Math.abs(this.sc), Math.max(24, Math.abs(this.sc) * 0.35)); this.sc -= d; cs.wheel(Math.round(d)); }
  }
  lay() { return { w: 1280, h: 720, z: SZ[this.P.z] || 1 }; }
  hello() {
    const L = this.L, V = this.V; this.cs.volume = this.P.v; V.shut(); if (!L.cinT) L.setCinema(true);
    V.sayLong('🌐 المتصفح جاهز', V.sigN ? 'طالع الرابط واضغط ⏯ · ⏭ ينزّل الصفحة · ⏮ أزرار المتصفح' : 'الأسهم جنب الشاشة تحرّك الصفحة، وزر 👆 يضغط اللي تطالعه', 7000);
    this.pend = 1; this.pT = 0;
  }
  /* بعد ما تستقر (وضع السينما يجلّسك): الشاشة قدامك، ولو عندك مواقع محفوظة تطلع لوحتها */
  settle(dt) {
    const V = this.V, L = this.L, m = L.me; if (V.top()) { this.pend = 0; return; }
    this.pT = L.sitTr || m.spd > 0.1 || V.bl.t >= 0 ? 0 : this.pT + dt; if (this.pT < 0.6) return;
    if (this.pend === 1) { this.pend = 2; this.pT = 0.3; V.face('t'); return; }
    this.pend = 0; if (cleanSites(L.S.fav, 24).length) { V.stk = []; V.page('webgo'); }
  }
  visit(h) { if (!h || !HOST_OK.test(h) || h === hostOf(HOME)) return; const r = this.P.rec, i = r.indexOf(h); if (i === 0) return; if (i > 0) r.splice(i, 1); r.unshift(h); r.length = Math.min(r.length, 6); this.keep(); }
  click() { const cs = this.cs, p = this.pt; if (!this.live) return; this.arm = 0; this.fl = 0.25; cs.lastMove = 0; cs.pointer('move', p); cs.pointer('down', p, 0, false); cs.pointer('up', p, 0, false); }
  scroll(d) { this.sc = clamp(this.sc + d * this.cs.h * 0.62, -this.cs.h * 3, this.cs.h * 3); }
  /* زر السماعة وأنت تطالع الصفحة أو السهم. يرجع true إذا الزر لنا */
  btn(k, g) {
    if (g.k !== 'web' && g.k !== 'rail') return false; const V = this.V;
    if (this.vm && k !== 'prev') { V.tick('sel'); this.cs.tap(k === 'sel' ? ' ' : 'ArrowRight'); return true; }
    if (k === 'sel') { V.tick('sel'); if (g.k === 'rail') this.scroll(g.dir); else this.click(); } else if (k === 'next') { V.tick('nav'); this.scroll(g.k === 'rail' ? g.dir : 1); } else { V.tick('sel'); V.stk = []; V.km = true; V.page('web'); V.km = false; }
    return true;
  }
  /* الأزرار السريعة بزاوية النظر */
  dock(rows) { if (!this.live) return; rows.push({ k: 'wb:bar', t: '🌐 المتصفح' }); if (this.vm) { if (!this.V.sigN) rows.push({ k: 'wb:sp', t: '⏯ شغّل/وقّف' }); } else if (!this.V.sigN || this.arm > 0) rows.push({ k: 'wb:arm', t: this.arm > 0 ? '👆 ثبّت…' : '👆 اضغط' }); while (rows.length > 4) rows.splice(1, 1); }

  /* ---------- اللوحات ---------- */
  left() { const n = this.L.on && this.L.other && !this.L.other.bot ? 2 : 1; return 'باقي لك مجاناً هالشهر: ' + AR(Math.floor(freeLeft() / 60 / n)) + ' ساعة تقريباً'; }
  page(n) {
    const V = this.V, cs = this.cs, P = this.P; if (!this.live) { V.shut(); return; }
    if (n === 'web') return V.show('set', { title: '🌐 ' + (hostOf(cs.url) || 'المتصفح').slice(0, 26), rh: 96, gp: 10, foot: V.foot(), rows: [
      [{ k: 'wb:up-', t: '🔼 فوق' }, { k: 'wb:dn+', t: '🔽 تحت' }, { k: 'wb:bk', t: 'السابقة ↩︎' }, { k: 'wb:go', t: '🔎 ابحث', w: 1.2 }],
      [{ k: 'wb:kb', t: '⌨️ اكتب' }, { k: 'wb:sp', t: '⏯ شغّل/وقّف', w: 1.2 }, { k: 'wb:vid', t: '🎬 الفيديو', w: 1.1 }, { k: 'wb:zm', t: cs.view.z > 1 ? '🔍 ×' + AR(cs.view.z) : '🔍 كبّر', on: cs.view.z > 1 }],
      V.adj('wb:v', 'صوت المتصفح ' + AR(Math.round(P.v * 100)) + '٪'),
      [{ k: 'wb:more', t: '⚙️ أكثر' }, { k: 'menu', t: '☰ القائمة' }, { k: 'close', t: '✕ سكّر' }]] }, 1.3, 0.47);
    if (n === 'webv') return V.show('set', { title: '🎬 الفيديو', rh: 96, gp: 10, foot: V.foot(), rows: [
      [{ k: 'wb:ff+', t: 'قدّم ⏩' }, { k: 'wb:sp', t: '⏯ شغّل/وقّف', w: 1.2 }, { k: 'wb:rw-', t: '⏪ رجّع' }],
      this.vm ? [{ k: 'wb:vx', t: '↙︎ اطلع من وضع المشاهدة', on: true }] : [{ k: 'wb:fs', t: '⛶ كبّر الفيديو وشاهد', w: 1.3 }, { k: 'wb:vm', t: '👁️ وضع المشاهدة', w: 1.1 }],
      [{ k: 'wb:mu', t: '🔇 كتم' }, { k: 'wb:cc', t: '💬 الترجمة' }],
      V.adj('wb:v', 'صوت المتصفح ' + AR(Math.round(P.v * 100)) + '٪'), [...V.bk(), { k: 'close', t: '✕ سكّر' }]] }, 1.3, 0.47);
    if (n === 'webx') return V.sset('⚙️ المتصفح', [
      cs.admin ? [{ k: 'wb:z', t: 'كلام الصفحة: ' + SZ_NM[P.z] }, V.tg('wb:dw', '👆 الضغط بالنظر', !!P.dw)] : [V.tg('wb:dw', '👆 الضغط بالنظر', !!P.dw)],
      [{ k: 'wb:hm', t: '🏠 البداية' }, { k: 'wb:re', t: '↻ حدّث' }, { k: 'wb:fw', t: '↪︎ التالية' }, ...(cs.tabs > 1 ? [{ k: 'wb:tb', t: 'اقفل التبويب' }] : [])],
      [{ k: 'wb:fv', t: this.isFav() ? '★ محفوظة' : '⭐ احفظ الصفحة', on: this.isFav() }, { k: 'cin', t: '🎬 سينما', on: !!this.L.cinT }, { k: 'wb:off', t: '⏻ أطفي المتصفح' }, ...V.bk()]], cs.owner ? this.left() : '');
    if (n === 'webgo') { const F = cleanSites(this.L.S.fav, 6), r = P.rec.slice(0, F.length > 2 ? 2 : 4), R = []; for (let i = 0; i < F.length; i += 2) R.push(F.slice(i, i + 2).map((u, j) => ({ k: 'wb:f' + (i + j), t: '⭐ ' + siteName(u).slice(0, 22) }))); for (let i = 0; i < r.length; i += 2) R.push(r.slice(i, i + 2).map((h, j) => ({ k: 'wb:r' + (i + j), t: h.slice(0, 24) }))); return V.sset('🔎 وش تبي تفتح؟', [[{ k: 'wb:mc', t: '🎙️ قلها بصوتك' }, { k: 'wb:kbg', t: '⌨️ اكتبها' }], ...R, [{ k: 'wb:hm', t: '🏠 البداية' }, ...(r.length ? [{ k: 'wb:clr', t: '🧹 امسح الأخيرة' }] : []), ...V.bk()]], F.length ? 'المحفوظة ⭐ وآخر المواقع' : r.length ? 'آخر المواقع اللي فتحتها' : ''); }
    /* الكيبورد */
    const K = this.kb, go = K.to === 'go', row = (s) => [...s].reverse().map((c) => ({ k: 'kb:c' + c.codePointAt(0), t: c }));
    V.show('set', { ph: K.t ? '' : go ? 'اكتب اللي تبي تبحث عنه' : 'اكتب، وينكتب بالخانة اللي ضغطتها', sub: !K.t ? ' ' : (K.t.length > 34 ? '…' + K.t.slice(-34) : K.t) + '▏', big: true, rh: 98, gp: 10, foot: V.foot(), rows: [...KEYS[K.ly].map(row),
      [{ k: 'kb:mc', t: '🎙️', w: 0.8 }, { k: 'kb:ly', t: K.ly === 'ar' ? 'ABC' : 'عربي' }, { k: 'kb:nm', t: K.ly === 'nm' ? 'حروف' : '١٢٣' }, { k: 'kb:c32', t: 'مسافة', w: 2 }, { k: 'kb:bs-', t: '⌫ امسح', w: 1.2 }],
      go ? [{ k: 'kb:ok', t: '🔎 افتح', on: true, w: 2 }, { k: 'back', t: '↩︎ رجوع' }] : [{ k: 'kb:en', t: '✓ اكتبه وأرسله', on: true, w: 1.5 }, { k: 'kb:ok', t: 'اكتبه بس' }, { k: 'back', t: '↩︎ رجوع' }]] }, 1.3, 0.2);
  }
  act(k) {
    const V = this.V, L = this.L, cs = this.cs, C = this.C, P = this.P, same = () => V.page(V.cur);
    if (k === 'wb:on') { V.shut(); V.say('🌐 أجهّز المتصفح… ثواني', 5000); C.start(); return; }
    if (!this.live) { V.shut(); return; }
    if (k.startsWith('kb:')) return this.type(k.slice(3));
    const q = k.slice(3), open = (u) => { V.shut(); V.say('⏳ أفتح…', 2000); cs.open(u); };
    if (q === 'bar') { V.stk = []; V.page('web'); } else if (q === 'more') V.go('webx'); else if (q === 'go') V.go('webgo'); else if (q === 'vid') V.go('webv');
    else if (q === 'up-') this.scroll(-1); else if (q === 'dn+') this.scroll(1);
    else if (q === 'bk') cs.back(); else if (q === 'fw') cs.forward(); else if (q === 're') cs.reload(); else if (q === 'tb') cs.closeTab().then(() => { if (V.on && V.cur === 'webx') same(); }); else if (q === 'hm') { V.shut(); cs.home(); }
    else if (q === 'sp') cs.tap(' '); else if (q === 'ff+') cs.tap('ArrowRight'); else if (q === 'rw-') cs.tap('ArrowLeft'); else if (q === 'mu') cs.tap('m'); else if (q === 'cc') cs.tap('c');
    else if (q === 'fs') { cs.tap('f'); this.watch(true); } else if (q === 'vm') this.watch(true); else if (q === 'vx') { cs.tap('Escape'); this.watch(false); }
    else if (q === 'zm') this.zoom(); else if (q === 'fv') { this.fav(); same(); }
    else if (q === 'v+' || q === 'v-') { P.v = clamp(Math.round((P.v + (q === 'v+' ? 0.1 : -0.1)) * 10) / 10, 0, 1); cs.volume = P.v; this.keep(); same(); }
    else if (q === 'z') { P.z = (P.z + 1) % 3; this.keep(); same(); } else if (q === 'dw') { P.dw = P.dw ? 0 : 1; this.keep(); same(); }
    else if (q === 'arm') { this.arm = 9; V.say('👆 طالع اللي تبي تضغطه وثبّت نظرك', 3000); }
    else if (q === 'off') V.sure('⏻ تطفي المتصفح؟', 'تقدر تفتحه من القائمة أي وقت', 'إيه، أطفه', () => { V.shut(); L.stopAll(true); });
    else if (q === 'kb' || q === 'kbg') { this.kb = { t: '', to: q === 'kbg' ? 'go' : 'page', ly: this.kb.ly === 'en' ? 'en' : 'ar' }; V.go('kb'); }
    else if (q === 'mc') this.mic('go'); else if (q === 'clr') { P.rec = []; this.keep(); same(); }
    else if (/^f[0-5]$/.test(q)) { const u = cleanSites(L.S.fav, 6)[+q[1]]; if (u) open(u); }
    else if (/^r[0-5]$/.test(q) && P.rec[+q[1]]) open('https://' + P.rec[+q[1]]);
  }
  /* وضع المشاهدة: ما فيه مؤشر ولا أسهم، والأزرار للفيديو */
  watch(on) {
    const V = this.V; this.vm = on; this.arm = 0; this.sc = 0; this.cs.setView(1); V.shut();
    if (on) { if (!this.L.cinT) this.L.setCinema(true); V.sayLong('🎬 وضع المشاهدة', V.sigN ? '⏯ يشغّل ويوقّف · ⏭ يقدّم · ⏮ الأزرار' : 'الأزرار السريعة تحت: ⏯ للفيديو، و🌐 للباقي', 4500); }
  }
  /* العدسة: ١ ← ١٫٥ ← ٢ ← ١، على المكان اللي كنت تطالعه */
  zoom() { const cs = this.cs, z = cs.view.z >= 2 ? 1 : cs.view.z >= 1.5 ? 2 : 1.5, p = this.pt; cs.setView(z, p.x - 0.5 / z, p.y - 0.5 / z); this.V.shut(); if (z > 1) this.V.say('🔍 طالع طرف الشاشة وتمشي الصفحة معك', 3000); }
  isFav() { const u = cleanWebUrl(this.cs.url || ''); return !!u && cleanSites(this.L.S.fav, 24).includes(u); }
  fav() { const L = this.L, u = cleanWebUrl(this.cs.url || ''); if (!u) return; const F = cleanSites(L.S.fav, 24); L.S.fav = F.includes(u) ? F.filter((x) => x !== u) : [u, ...F].slice(0, 24); L.persist(); }
  type(q) {
    const V = this.V, K = this.kb, cs = this.cs;
    if (/^c\d{1,6}$/.test(q)) { if (K.t.length < 300) K.t += String.fromCodePoint(Math.min(0xffff, +q.slice(1))); } else if (q === 'bs-') { if (K.t) K.t = K.t.slice(0, -1); else if (K.to === 'page') cs.tap('Backspace'); }
    else if (q === 'ly') K.ly = K.ly === 'ar' ? 'en' : 'ar'; else if (q === 'nm') K.ly = K.ly === 'nm' ? 'ar' : 'nm'; else if (q === 'mc') return this.mic('kb');
    else if (q === 'ok' || q === 'en') { const t = K.t.trim(); K.t = ''; V.shut(); if (K.to === 'go') { if (t) { V.say('⏳ أفتح…', 2000); cs.open(t); } } else { if (t) cs.typeText(t); if (q === 'en') cs.tap('Enter'); } return; }
    V.page('kb');
  }
  /* الكتابة بالصوت (خدمة المتصفح نفسها، مجانية) */
  mic(to) {
    const V = this.V, SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR) { V.say('متصفحك ما يدعم الكلام. استخدم الكيبورد', 3500); return; }
    if (this.rec) { try { this.rec.stop(); } catch (e) { /* */ } return; }
    const r = this.rec = new SR(); let txt = '', no = false; r.lang = this.kb.ly === 'en' && to === 'kb' ? 'en-US' : 'ar-SA'; r.interimResults = true; r.maxAlternatives = 1; V.say('🎙️ أسمعك… قل اللي تبيه', 7000); clearTimeout(this._rt); this._rt = setTimeout(() => { try { r.stop(); } catch (e) { /* */ } }, 9000);
    r.onresult = (e) => { txt = ''; for (const x of e.results) txt += x[0].transcript; txt = txt.slice(0, 200); if (V.on) V.say('🎙️ ' + txt, 5000); };
    r.onerror = (e) => { no = !!(e && e.error === 'not-allowed'); };
    r.onend = () => { clearTimeout(this._rt); if (this.rec !== r) return; this.rec = null; const t = txt.trim(); if (!V.on || !this.live) return; if (!t) { V.say(no ? 'المايك مو مسموح. استخدم الكيبورد' : 'ما سمعتك زين. جرّب مرة ثانية أو الكيبورد', 3500); return; } if (to === 'go') { V.shut(); V.say('🔎 ' + t, 2500); this.cs.open(t); } else { this.kb.t = (this.kb.t ? this.kb.t + ' ' : '') + t; if (V.cur === 'kb') V.page('kb'); } };
    try { r.start(); } catch (e) { this.rec = null; }
  }
  dispose() {
    const r = this.rec; this.rec = null; clearTimeout(this._rt); if (r) try { r.abort(); } catch (e) { /* */ }
    if (this.cs.view.z > 1) this.cs.setView(1);
    if (this.size >= 0 && this.live && this.cs.admin) setTimeout(() => { if (this.C && this.live && !(this.L.vr && this.L.vr.on)) this.C.relayout(); }, 60);
    { const tv = this.C.tv(), u = tv && tv.ex.scr.material.userData.u; if (u && this.live) u.uBright.value = 1; }
    this.rail.removeFromParent(); this.rail.geometry.dispose(); this.rail.material.dispose(); this.tex.dispose();
  }
}
