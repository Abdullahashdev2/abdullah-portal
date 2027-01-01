/* 🏝️ «مكان تدخله»: محرّك واحد لأي مكان واقعي بالموقع (ساحة مدار، الفيلا…) بثلاث مناظير:
   🌿 تأمّل بالشاشة العادية: اسحب تطالع، المس الأرض تمشي، واتركه ويتمشّى بك لحاله.
   🥽 نظارة الجوال: نفس المكان حولك (apps/shared/phone-vr.js).
   🎮 يد التحكم: العصا تمشي وتلتفت، وكل زر له شي ثابت.
   المكان نفسه (الضوء والبحر والسماء) من villa/villa.js. واللي يبني على هذا الملف يعطيه «o» (تحت بالأسفل). */
import * as THREE from 'three';
import { PhoneVR, AR, ease, wrapA, clamp } from './phone-vr.js';
import { Villa, TIMES, timeNow } from './villa/villa.js';
import { Air } from './villa/air.js';
import { CITIES, cityOf, cityNow } from './heavens/names.js';
import { autoGo, inShell, openShell, vrPhone } from './vr-shell.js';

const V3 = THREE.Vector3, PI = Math.PI, _f = new V3(), _u = new V3(), _a = new V3();
const NECK_UP = 0.1, NECK_FW = 0.09, EYE = 1.62, KEY = 'midar_place';
const TIM = Object.fromEntries(TIMES.map((t) => [t.k, t]));
/* السماء الحية (apps/shared/heavens): أوقات حقيقية تمشي بسرعتها */
const LIVE = { auto: ['🕰️', 'السماء الحين'], set: ['🌇', 'الغروب الحقيقي'], stars: ['✨', 'نجوم الليلة'], rise: ['🌄', 'الشروق الحقيقي'], day: ['☀️', 'العصر'] }, LK = Object.keys(LIVE), OLD = { set: 'sunset', rise: 'sunset', stars: 'night' }, NEW = { sunset: 'set', night: 'stars' };
const SPD = [1, 5, 20, 60], CLD = [[0, 'صافية'], [0.26, 'خفيفة'], [0.55, 'كثيرة']];
const load = () => { let o = null; try { o = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { o = null; } o = o || {}; const at = Array.isArray(o.at) && o.at.length === 2 && o.at.every(Number.isFinite) && Math.abs(o.at[0]) <= 66 && Math.abs(o.at[1]) <= 180 ? o.at : null; return { time: TIM[o.time] || LIVE[o.time] ? o.time : 'auto', vol: Number.isFinite(o.vol) ? clamp(o.vol, 0, 1) : 0.7, cl: CLD[o.cl] ? o.cl : 1, city: cityOf(o.city) ? o.city : '', at, rd: !!o.rd }; };

const CSS = `.plc{position:fixed;inset:0;width:100%;height:100%;display:block;background:#05070d;touch-action:none;outline:none}
.plU{position:fixed;inset:0;pointer-events:none;color:#fff;font:600 16px/1.45 "IBM Plex Sans Arabic",system-ui,"Segoe UI",Tahoma,sans-serif;direction:rtl;transition:opacity .45s;z-index:3}
.plU>*{pointer-events:auto}.plU.off{opacity:0}.plU.off>*{pointer-events:none}
.plU button,.plU a{font:inherit;color:inherit;text-decoration:none;cursor:pointer}
.plT{position:absolute;top:calc(12px + env(safe-area-inset-top));inset-inline:calc(14px + env(safe-area-inset-right)) calc(14px + env(safe-area-inset-left));display:flex;gap:8px;align-items:center;pointer-events:none!important}.plT>*{pointer-events:auto}
.plB{min-height:46px;min-width:46px;padding:0 15px;border-radius:15px;border:1px solid rgba(255,255,255,.2);background:rgba(10,13,22,.62);display:inline-flex;align-items:center;justify-content:center;gap:8px;white-space:nowrap}
.plB:active{transform:scale(.97)}.plB.pri{background:#f5efe2;color:#141821;border-color:#f5efe2;font-weight:800}.plS{flex:1}
.plN{font-size:20px;font-weight:800;text-shadow:0 1px 10px rgba(0,0,0,.6);padding-inline:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.plD{position:absolute;bottom:calc(12px + env(safe-area-inset-bottom));inset-inline:0;display:flex;gap:10px;overflow-x:auto;padding:6px calc(14px + env(safe-area-inset-right)) 6px calc(14px + env(safe-area-inset-left));scrollbar-width:none}.plD::-webkit-scrollbar{display:none}
.plD>*{flex:none}.plD>:first-child{margin-inline-start:auto}.plD>:last-child{margin-inline-end:auto}
.plC{min-width:132px;min-height:64px;text-align:start;padding:9px 15px;border-radius:18px;border:1px solid rgba(255,255,255,.2);background:rgba(10,13,22,.66);display:grid;align-content:center}
.plC b{font-size:17px;font-weight:800}.plC span{font-size:13px;opacity:.78}.plC.on{border-color:#ffd9a0;background:rgba(40,30,20,.78)}
.plL{position:fixed;inset:0;z-index:4;display:grid;place-content:center;justify-items:center;gap:14px;background:#05070d;color:#e9ecf5;font:700 19px "IBM Plex Sans Arabic",system-ui,Tahoma,sans-serif;direction:rtl;text-align:center;transition:opacity .7s;padding:24px}.plL.off{opacity:0;pointer-events:none}
.plL i{display:block;width:min(240px,60vw);height:3px;border-radius:3px;background:rgba(255,255,255,.14);overflow:hidden}.plL i::after{content:"";display:block;height:100%;width:100%;background:#f5d9a8;transform:scaleX(var(--p,0));transform-origin:right;transition:transform .3s}
.plP{box-sizing:border-box;position:absolute;top:calc(68px + env(safe-area-inset-top));inset-inline:0;margin:auto;width:min(560px,calc(100vw - 24px));max-height:calc(100dvh - 84px - env(safe-area-inset-top));overflow:auto;padding:14px;border-radius:24px;background:rgba(9,12,22,.93);border:1px solid rgba(255,255,255,.16);display:none;gap:12px;scrollbar-width:none}.plP.on{display:grid}.plP::-webkit-scrollbar{display:none}
.plP header{display:flex;align-items:center;gap:10px}.plP header div{flex:1;min-width:0}.plP header b{font-size:19px;font-weight:800;display:block}.plP header span{font-size:14px;color:#ffd9a0}.plP h3{margin:0 0 7px;font-size:14px;font-weight:700;opacity:.75}.plG{display:grid;grid-template-columns:repeat(var(--n,3),minmax(0,1fr));gap:8px}
.plG button{min-height:50px;padding:6px 8px;border-radius:15px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.06);font-size:15px;line-height:1.25}.plG button.on{border-color:#ffd9a0;background:rgba(255,217,160,.16);color:#ffe9c8}.plP .plB{flex:none}
.plF{position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:2;transition:opacity .35s}.plF.on{opacity:1}
.plM{position:fixed;top:calc(70px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:5;box-sizing:border-box;width:max-content;max-width:min(560px,92vw);padding:12px 18px;border-radius:16px;background:rgba(10,13,22,.94);color:#fff;font:600 16px/1.5 system-ui,Tahoma,sans-serif;direction:rtl;display:none}.plM.on{display:block}
.pad-on .plU .pad-f{outline:3px solid #ffd9a0;outline-offset:3px}
@media (min-width:1700px){.plU{font-size:26px}.plB{min-height:76px;padding:0 26px;border-radius:22px}.plC{min-width:230px;min-height:112px;padding:16px 26px}.plC b{font-size:30px}.plC span{font-size:24px}.plN{font-size:38px}.plP{top:calc(5vh + 92px);width:900px;padding:26px;gap:20px;max-height:calc(95vh - 110px)}.plP header b{font-size:34px}.plP header span,.plP h3{font-size:25px}.plG{gap:14px}.plG button{min-height:80px;font-size:27px;border-radius:22px}.plT{top:5vh;inset-inline:5vw}.plD{bottom:4vh;gap:18px}}
@media (max-width:560px){.plN{display:none}.plB{padding:0 12px}}@media (max-width:370px){.plT{gap:6px}.plB{padding:0 9px;gap:5px;font-size:14px}}
@media (max-height:420px){.plP{top:calc(8px + env(safe-area-inset-top));max-height:calc(100dvh - 16px);width:min(720px,calc(100vw - 24px))}.plP .plm{grid-template-columns:repeat(5,minmax(0,1fr))}.plC{min-height:56px;padding:6px 14px}}
@media (prefers-reduced-motion:reduce){.plU,.plL,.plF{transition-duration:.12s}}`;

/* o = { site:'villa'|'hub', title, start:{x,z,yaw}, push(p), spots:[{nm,ic,x,z,yaw,eye?,sit?}], cards:[{id,ic,nm,sub,go()}],
         world(cb) مكان غير الفيلا (نفس واجهتها)، clip [أقرب، أبعد]، tour(place,on) تركته لحاله، fixed (جالس: ما فيه مشي)، axis(r,dt,place) العصا وهو جالس، sound(ac,place)، tip، special(m), built(place), tick(place,dt), look(o,d) هدف تحت النظر, fire(g), lit(id) إبراز, pages, rows, act(k), menuRows, near(p)->{sea,in,fire,pan}, music,
         floor(x,z) ارتفاع الأرض لو فيها درج، hit(o,d) وين يلمس الشعاع الأرض. spot.lock: مكان تجلس فيه وتطالع بس (ما تمشي منه) } */
export class Place {
  constructor(o) {
    this.o = o; this.C = load(); this.t = 0; this.pos = new V3(o.start.x, 0, o.start.z); this.eyeH = this.ey = o.start.eye || EYE; this.yaw = o.start.yaw || 0; this.pit = o.start.pit || 0; this.vy = 0; this.vp = 0; this.spd = 0; this.spot = (o.spots || []).includes(o.start) ? o.start : null; this.go2 = null; this.idle = 0; this.calm = false; this.bar = true; this.pv = new V3(); this.air = new Air(); this.air.v = this.C.vol; this.pr = {}; this.q = 1; this.fp = []; this.K = {}; this.dm = 0; this.T = { k: 'sp', id: '', d: 2, dw: 1, o: null }; this.eye = new V3();
    if (!document.getElementById('plcCss')) { const s = document.createElement('style'); s.id = 'plcCss'; s.textContent = CSS; document.head.appendChild(s); }
    this.loop = this.loop.bind(this);
  }
  time() { const k = OLD[this.C.time] || this.C.time; return k === 'auto' ? timeNow() : k; }
  /* هل السماء حية الحين؟ وش وضعها؟ */
  get live() { return !!(this.v && this.v.live); }
  lk() { const k = NEW[this.C.time] || this.C.time; return LIVE[k] ? k : 'auto'; }
  spot0() { const c = cityOf(this.C.city || cityNow()); return this.C.at || [c[2], c[3]]; }
  tz() { return this.C.at || !this.C.city ? undefined : cityOf(this.C.city)[4]; }
  liveO() { const [lat, lon] = this.spot0(), k = this.lk(); return { R: this.R, mode: k === 'auto' ? 'now' : k, lat, lon, cov: CLD[this.C.cl][0] }; }
  async start() {
    const o = this.o, c = (this.c = document.createElement('canvas')); c.className = 'plc pvrCv'; c.tabIndex = -1; document.body.appendChild(c); this.ui(); this.auto = autoGo();
    try {
      const R = (this.R = new THREE.WebGLRenderer({ canvas: c, antialias: !this.auto, alpha: false, powerPreference: 'high-performance' })); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1; R.info.autoReset = false;
      c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (this.core && this.core.on) this.core.stop(); this.fail('الجوال احتاج كرت الشاشة لشي ثاني. حدّث الصفحة وترجع'); });
      this.S = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(70, 1, ...(o.clip || [0.05, 6000])); this.cam.rotation.order = 'YXZ'; this.S.add(this.cam);
      const pg = (p) => this.ld && this.ld.style.setProperty('--p', p); this.v = o.world ? o.world({ onProgress: pg }) : new Villa({ site: o.site, special: o.special, onProgress: pg }); this.S.add(this.v.group); this.mark();
      await this.v.load(this.time(), this.v.goLive && !this.v.site.still ? this.liveO() : null); this.v.cov && this.v.cov(CLD[this.C.cl][0]); if (o.built) await o.built(this); this.fit(); try { await Promise.race([R.compileAsync(this.S, this.cam), new Promise((r) => setTimeout(r, 6000))]); } catch (e) { /* */ }
    } catch (e) { console.error('place', e); this.fail('ما قدرت أفتح المكان ثلاثي الأبعاد. تأكد من النت وحدّث الصفحة'); const sh = this.auto && inShell(); if (sh && sh.bad) sh.bad(); return false; }
    this.on = true; this.lt = performance.now(); this.input(); requestAnimationFrame(this.loop); this.ldEl.classList.add('off'); setTimeout(() => this.ldEl.remove(), 800); this.tName(); this.lrB(); this.awake();
    if (this.auto) this.vr(); return true;
  }
  fail(t) { this.ldEl && this.ldEl.classList.add('off'); this.msg(t, 9000); }
  msg(t, ms = 3600) { const m = this.mEl; m.textContent = t; m.classList.add('on'); clearTimeout(this._m); this._m = setTimeout(() => m.classList.remove('on'), ms); }

  /* ===== الواجهة العادية: شريط فوق (رجوع، الوقت، تأمّل، النظارة) وبطاقات تحت ===== */
  ui() {
    const o = this.o, U = (this.U = document.createElement('div')); U.className = 'plU'; const E = (t, c, h, f) => { const e = document.createElement(t); e.className = c; if (h) e.textContent = h; if (f) e.onclick = f; if (t === 'button') e.type = 'button'; return e; };
    const T = E('div', 'plT'), h = E('a', 'plB', '↩︎'); h.href = o.home || '/'; h.setAttribute('aria-label', 'رجوع'); this.tB = E('button', 'plB', '', () => (this.live ? this.sheet(true) : this.nextTime())); this.tB.dataset.padkey = 'y'; const q = E('button', 'plB', '🌿 تأمّل', () => this.rest(true)); q.id = 'plCalm';
    T.append(h, E('div', 'plN', o.title), E('div', 'plS'), this.tB, q); if (vrPhone()) { const b = E('button', 'plB pri', '🥽 النظارة', () => this.shell()); b.id = 'plVr'; T.append(b); }
    const D = (this.D = E('div', 'plD')); this.cd = {}; this.E = E; for (const c of o.cards || []) { const b = E('button', 'plC', '', () => c.go(this)); const n = E('b', '', c.ic + ' ' + c.nm), s = E('span', '', c.sub || ''); b.append(n, s); b.dataset.id = c.id; this.cd[c.id] = b; D.append(b); }
    U.append(T, D); document.body.append(U); const L = (this.ldEl = E('div', 'plL')); L.append(E('div', '', o.title)); this.ld = L.appendChild(document.createElement('i')); this.fEl = E('div', 'plF'); this.mEl = E('div', 'plM'); this.mEl.setAttribute('role', 'status'); document.body.append(L, this.fEl, this.mEl); this.tName();
    window.PadUI = { title: 'أزرار يدك هنا', off: () => !this.bar || this.calm, scope: () => (this.sh ? this.P : this.U), first: () => (this.sh ? this.P.querySelector('.on') || this.P.querySelector('button') : D.querySelector('.plC.on') || D.firstElementChild || q), hot: (k) => (k === 'start' ? (this.barSet(false), true) : false), back: () => { if (this.sh) { this.sheet(false); return true; } this.barSet(false); return true; }, keys: () => [['L', o.lName || 'تمشي'], ['R', 'تلتفت'], ['LB RB', 'المكان اللي قبل واللي بعد'], ...(o.padKeys || []), ['Y', 'الوقت: الحين، غروب، نجوم، شروق'], ['X', 'تأمّل: تختفي الأزرار'], ['☰', 'تطلع الأزرار وتختفي'], ['⧉', 'مطوّل: مدار']] };
  }
  tName() { const k = this.C.time; if (this.live) { const l = LIVE[this.lk()]; this.tB.textContent = l[0] + ' ' + this.v.H.clock(this.tz()); this.tB.setAttribute('aria-label', 'السماء والوقت: ' + l[1]); return; } const o = OLD[k] || k, t = TIM[o]; this.tB.textContent = t ? t.ic + ' ' + t.nm : '🕰️ وقتك الحين'; }
  /* ===== لوحة السماء والوقت ===== */
  skyLine() {
    const H = this.v.H, e = H.sunEl, n = Math.round((H.evT - H.T) / 6e4), m = (q) => (q === 1 ? 'دقيقة' : q === 2 ? 'دقيقتين' : AR(q) + (q < 11 ? ' دقايق' : ' دقيقة')); let t = ''; if (H.type === 'set' && n > 0 && n < 90) t = 'الشمس تغيب بعد ' + m(n); else if (H.type === 'rise' && n > 0 && n < 90) t = 'الشمس تطلع بعد ' + m(n); else if (H.type === 'set' && n <= 0 && n > -75) t = 'الشفق الحين، والنجوم جايّة'; else if (e < -6) t = H.moonEl > 2 && H.moonF > 0.25 ? 'ليل وقمر' : 'ليل ونجوم'; return H.clock(this.tz()) + ' · ' + this.cName() + (t ? ' · ' + t : '');
  }
  cName() { return this.C.at ? 'موقعك' : cityOf(this.C.city || cityNow())[1]; }
  sheet(on, pg = '') {
    if (!this.P) { this.P = this.E('div', 'plP'); this.P.setAttribute('role', 'dialog'); this.P.setAttribute('aria-label', 'السماء والوقت'); this.U.append(this.P); } this.sh = on && this.live ? pg || 'm' : ''; this.P.classList.toggle('on', !!this.sh); this.idle = 0; if (!this.sh) { if (this.D) this.D.style.visibility = ''; return; } this.D.style.visibility = 'hidden';
    const E = this.E, P = this.P, C = this.C, H = this.v.H, grid = (t, n, A, c = '') => { const w = E('div', ''), g = E('div', 'plG ' + c); g.style.setProperty('--n', n); if (t) w.append(E('h3', '', t)); for (const [l, on2, f] of A) { const b = E('button', on2 ? 'on' : '', l, f); g.append(b); } w.append(g); return w; }, h = E('header', ''), d = E('div', ''); P.textContent = '';
    d.append(E('b', '', this.sh === 'c' ? '📍 سماء أي مدينة؟' : '🌌 السماء والوقت'), (this.shT = E('span', '', this.skyLine()))); h.append(d); const x = E('button', 'plB', this.sh === 'c' ? '↩︎' : '✕', () => (this.sh === 'c' ? this.sheet(true) : this.sheet(false))); x.setAttribute('aria-label', this.sh === 'c' ? 'رجوع' : 'سكّر'); h.append(x); P.append(h); const re = () => { const i = [...P.querySelectorAll('button')].indexOf(document.activeElement); this.sheet(true, this.sh); const b = P.querySelectorAll('button')[i]; if (b && i >= 0) b.focus({ preventScroll: true }); };
    if (this.sh === 'c') { P.append(grid('', 3, [['📍 موقعي', !!C.at, () => this.geo()], ...CITIES.map((c) => [c[1], !C.at && c[0] === (C.city || cityNow()), () => { this.setCity(c[0]); this.sheet(true); }])]), E('h3', '', 'موقعك يبقى بجهازك وما ينرسل لأحد')); return; }
    P.append(grid('', 3, LK.map((k) => [LIVE[k][0] + ' ' + LIVE[k][1], k === this.lk(), () => { this.sheet(false); this.setTime(k); }]), 'plm'), grid('سرعة الوقت', 4, SPD.map((v) => [v === 1 ? 'حقيقية' : '×' + AR(v), H.speed === v, () => { this.setSpeed(v); re(); }])), grid('الغيوم', 3, CLD.map((c, i) => [c[1], C.cl === i, () => { this.setCloud(i); re(); }])),
      grid('تعلّم وأنت تطالع', 3, [['🔭 علّمني', !!this.lr, () => { this.learn(!this.lr); this.sheet(false); }], ['🧭 جولة', !!(this.lr && this.lr.tr), () => { this.sheet(false); this.skyTour(); }], ['🔊 اقرأ لي', C.rd, () => { this.setRead(!C.rd); re(); }]]), grid('', 1, [['📍 سماء ' + this.cName() + ' · غيّر المدينة', false, () => this.sheet(true, 'c')]]));
  }
  setSpeed(v) { if (this.live) this.v.H.speed = v; }
  setCloud(i) { this.C.cl = i; this.save(); if (this.live) this.v.cov(CLD[i][0]); }
  setCity(k) { this.C.city = k; this.C.at = null; this.save(); this.setTime(this.lk()); }
  setRead(v) { this.C.rd = v; this.save(); if (this.lr) { this.lr.talk = v; if (!v) this.lr.hush(); } }
  geo() { if (!navigator.geolocation) { this.msg('المتصفح ما يعطي الموقع. اختر مدينتك من القائمة'); return; } navigator.geolocation.getCurrentPosition((p) => { this.C.at = [clamp(Math.round(p.coords.latitude * 10) / 10, -66, 66), Math.round(p.coords.longitude * 10) / 10]; this.save(); this.sheet(false); this.setTime(this.lk()); this.msg('📍 هذي سماء مكانك الحين'); }, () => this.msg('ما وصلني موقعك. اختر مدينتك من القائمة'), { timeout: 9000, maximumAge: 36e5 }); }
  /* 🔭 علّمني السماء */
  async learn(on) {
    if (!on) { if (this.lr) this.lr.dispose(); this.lr = null; this.lrB(); return; } if (this.lr || !this.live || this._lr) return; this._lr = true; try { const { Learn } = await import('./heavens/learn.js'), L = new Learn({ H: this.v.H, scene: this.S, ok: this.o.skyOk ? (d) => this.o.skyOk(this, d) : null, talk: this.C.rd, onEnd: () => this.tell('🧭 خلصت الجولة. كمّل طالع براحتك') }); await L.load(); if (this.on && this.live) { this.lr = L; this.lrB(); this.tell(this.v.H.sunEl > -4 ? 'النجوم تبان بالليل. اختر «نجوم الليلة»' : '🔭 طالع أي نجمة ثانية وحدة ويطلع اسمها'); } else L.dispose(); } catch (e) { this.tell('النت ضعيف، ما قدرت أفتح درس السماء'); } this._lr = false;
  }
  tell(t) { const K = this.core && this.core.on ? this.core : null; if (K) K.say(t, 3600); else this.msg(t, 4200); }
  async skyTour() { if (!this.lr) await this.learn(true); if (!this.lr) return; if (this.lr.tr) { this.lr.tour(false); return; } if (this.v.H.sunEl > -6) { await this.setTime('stars'); } const g = (this.core && this.core.on ? this.core.cam : this.cam).getWorldDirection(new V3()), n = this.lr.tour(true, g), sp = (this.o.spots || []).find((q) => q.sky); if (!n && sp && this.spot !== sp) { /* السماء مغطّاة هنا: نطلع برّا ونبدأ من هناك */ this.goSpot(sp); this.tell('🌌 نطلع برّا، السماء هناك مفتوحة'); await new Promise((r) => setTimeout(r, 1500)); if (!this.lr || this.lr.tr) return; return this.skyTour(); } if (!n) this.tell('من هنا السماء مغطّاة. اطلع برّا وجرّب'); else { this.tell('🧭 ' + AR(n) + ' أشياء تنشاف الحين. ' + (this.core && this.core.on ? 'اتبع السهم' : 'خلّك مرتاح، أنا أوديك لها')); if (!(this.core && this.core.on)) { this.bar = false; this.U.classList.add('off'); } } }
  lrB() { if (!this.D) return; let b = this.lB; if (!this.live) { if (b) b.remove(); this.lB = null; return; } if (!b) { b = this.lB = this.E('button', 'plC', '', () => this.learn(!this.lr)); b.dataset.id = 'learn'; b.append(this.E('b', '', '🔭 علّمني السماء'), this.E('span', '', '')); this.D.prepend(b); } b.lastChild.textContent = this.lr ? 'شغّال: طالع أي نجمة' : 'أسماء النجوم والكواكب'; b.classList.toggle('on', !!this.lr); }
  /* الشاشة ما تنام وأنت تطالع الغروب */
  async awake() { if (!this._wl0) { this._wl0 = true; document.addEventListener('visibilitychange', () => { if (!document.hidden) this.awake(); }); } try { if (navigator.wakeLock && this.on && !document.hidden) this.wl = await navigator.wakeLock.request('screen'); } catch (e) { /* */ } }
  barSet(v) { this.bar = v; this.calm = false; this.U.classList.toggle('off', !v); this.idle = 0; if (!v && !this._bt) { this._bt = true; this.msg(window.Pad && window.Pad.using ? (this.o.fixed ? 'العصا اليمين تلتفت. ☰ يرجّع الأزرار' : 'العصا تمشي وتلتفت. ☰ يرجّع الأزرار') : this.o.fixed ? 'اسحب تطالع حولك' : 'اسحب تطالع، والمس الأرض تمشي', 3800); } }
  rest(v) { this.calm = v; this.U.classList.toggle('off', v || !this.bar); this.idle = 0; this.dr = null; if (v) this.msg('🌿 خذ راحتك. أي لمسة ترجّع الأزرار', 2600); }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.C)); } catch (e) { /* */ } }
  async nextTime() { if (this.live) { await this.setTime(LK[(LK.indexOf(this.lk()) + 1) % LK.length], true); return; } const A = ['auto', 'day', 'sunset', 'night'], i = Math.max(0, A.indexOf(OLD[this.C.time] || this.C.time)); let n = A[(i + 1) % 4]; if (n !== 'auto' && n === this.time() && A[i] === 'auto') n = A[(A.indexOf(n) + 1) % 4]; await this.setTime(n); }
  /* تغيير الوقت وأنت داخل: نغمّض، نبدّل خرائط الضوء، ونفتح */
  async setTime(n) {
    this.C.time = n; this.save(); this.tName(); const L = this.live, k = this.time(); if (!this.v || !this.v.ready || (!L && k === this.v.k)) return; if (this._tm) { this._tn = true; return; } this._tm = true; let bad = false; const K = this.core && this.core.on; if (this.lr && this.lr.tr) this.lr.tour(false);
    if (K) { this.dm = 1; await this.wait(() => this.core.dk0 < 0.04, 2); } else { this.fEl.classList.add('on'); await new Promise((r) => setTimeout(r, 360)); }
    try { if (L) await this.v.goLive(this.R, this.liveO()); else await this.v.set(k); } catch (e) { bad = true; this.tell('النت ضعيف، ما قدرت أغيّر الوقت'); } this.dm = 0; this.fEl.classList.remove('on'); this._tm = false; this.tName(); if (L && !bad) { const q = LIVE[this.lk()]; this.tell(q[0] + ' ' + q[1] + ' · ' + this.skyLine()); } if (this._tn || (!L && !bad && this.time() !== k)) { this._tn = false; this.setTime(this.C.time); }
  }
  wait(f, max = 4) { return new Promise((r) => { (this.w = this.w || []).push({ f, r, t: max }); }); }

  /* ===== التحكم بالشاشة العادية ===== */
  input() {
    const c = this.c; let P = null; const wake = () => { this.idle = 0; this.dr = null; if (this.calm) { this.rest(false); this.bar = true; this.U.classList.remove('off'); return true; } return false; };
    c.addEventListener('pointerdown', (e) => { this.sound(); if (this.core && this.core.on) return; const w = wake(); P = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), w }; try { c.setPointerCapture(e.pointerId); } catch (x) { /* */ } });
    c.addEventListener('pointermove', (e) => { if (!P || e.pointerId !== P.id) return; const k = (this.cam.fov * PI) / 180 / innerHeight, dx = e.clientX - P.x, dy = e.clientY - P.y; P.x = e.clientX; P.y = e.clientY; this.yaw += dx * k; this.pit = clamp(this.pit + dy * k, -1.35, 1.35); this.vy = dx * k * 60; this.vp = dy * k * 60; this.idle = 0; });
    const up = (e) => { if (!P || e.pointerId !== P.id) return; const d = Math.hypot(e.clientX - P.x0, e.clientY - P.y0), q = P; P = null; if (d < 10 && performance.now() - q.t < 450 && !q.w && e.type === 'pointerup') this.tap(e.clientX, e.clientY); else if (performance.now() - q.t > 3e5) this.vy = 0; }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    addEventListener('keydown', (e) => { if (this.core && this.core.on) return; if (e.key === 'Escape') { if (this.calm) wake(); else this.barSet(!this.bar); return; } if (/^(Key[WASD]|Arrow.+)$/.test(e.code) && !(e.target && e.target.closest && e.target.closest('.plU') && /^Arrow/.test(e.code))) { this.K[e.code] = 1; wake(); this.sound(); } });
    addEventListener('keyup', (e) => { this.K[e.code] = 0; }); addEventListener('blur', () => { this.K = {}; }); addEventListener('pointerdown', () => { this.sound(); this.idle = 0; }, true); addEventListener('click', () => this.sound(), true);
    document.addEventListener('visibilitychange', () => { const a = this.ac; if (!a) return; if (document.hidden && !(this.core && this.core.on)) a.suspend().catch(() => {}); else a.resume().catch(() => {}); });
    addEventListener('vrshellclose', () => location.reload());
  }
  /* لمسة: على هدف (باب) يفتح، على الأرض تمشي لها */
  tap(x, y) {
    const r = (this._r = this._r || new THREE.Raycaster()); r.setFromCamera({ x: (x / innerWidth) * 2 - 1, y: 1 - (y / innerHeight) * 2 }, this.cam); const o = r.ray.origin, d = r.ray.direction, g = this.o.look ? this.o.look(o, d, this) : null; if (g) { this.o.fire(g, this); return; } if (this.lr && d.y > 0.04 && this.lr.tap(d)) return;
    if (this.o.hit) { const p = !(this.spot && this.spot.lock) && this.o.hit(o, d); if (p) this.go2 = { x: p.x, z: p.z, t: 0 }; return; }
    if (!this.o.fixed && d.y < -0.04) { const t = -o.y / d.y; if (t < 14) { this.spot = null; this.go2 = { x: o.x + d.x * t, z: o.z + d.z * t, t: 0 }; } }
  }
  sound() { if (!this.ac) { try { this.ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; } setTimeout(() => { if (!this.ac) return; this.air.start(this.ac); if (this.o.sound) this.o.sound(this.ac, this); }, 60); } if (this.ac.state !== 'running' && !document.hidden) this.ac.resume().catch(() => {}); }
  /* نروح لمكان جاهز: بالشاشة العادية غمضة ناعمة، وبالنظارة غمضة العين (ما نلف الدنيا أبداً) */
  goSpot(s, snap) {
    if (!s) return; this.go2 = null; this.idle = 0; const put = () => { this.spot = s; this.pos.set(s.x, s.y || 0, s.z); this.eyeH = this.ey = s.eye || EYE; this.yaw = s.yaw || 0; this.pit = s.pit || 0; this.vy = this.vp = 0; this.pv.set(0, 0, 0); this.gap = 0; }, K = this.core;
    if (K && K.on) { K.face(wrapA((s.yaw || 0) + PI), put); K.say(s.ic + ' ' + s.nm, 1600); return; } if (snap) { put(); return; } this.fEl.classList.add('on'); setTimeout(() => { put(); this.fEl.classList.remove('on'); }, 330);
  }
  step(d) { const A = this.o.spots || []; if (!A.length) return; const i = A.indexOf(this.spot); this.goSpot(A[i < 0 ? (d > 0 ? 0 : A.length - 1) : (i + d + A.length) % A.length]); }

  /* ===== النظارة ===== */
  shell() { this.sound(); if (inShell()) { this.vr(); return; } this.stop(); openShell(this.o.shellId || 'hub'); }
  /* الصفحة بتروح تحت النظارة: نفضّي كرت الشاشة للي فوق */
  stop() { this.on = false; if (this.lr) this.lr.dispose(); this.lr = null; if (this.wl) this.wl.release().catch(() => {});  this.air.stop(); if (this.ac) this.ac.close().catch(() => {}); this.ac = null; if (this.v) this.v.dispose(); if (this.R) { this.R.dispose(); this.R.forceContextLoss(); } this.U.classList.add('off'); }
  async vr() {
    if (!PhoneVR.ok()) { this.msg('🥽 هذي للجوال: افتحها بالجوال وحطه داخل النظارة', 6000); return false; } const me = this, o = this.o; this.sound();
    this.core = this.core || new PhoneVR({
      renderer: this.R, canvas: this.c, scene: this.S, title: o.title, near: (o.clip || [0.05])[0], far: (o.clip || [0, 6000])[1], cap: 3.4e6, q0: 0.9, heading: () => wrapA(me.yaw + PI), ac: () => me.ac, toast: (t) => me.msg(t, 6000), quiet: () => me.idle > 7, moving: () => me.spd,
      look: (a, d) => me.gaze(a, d), hint: (g) => (g.k === 'sp' ? '⏯ ' + g.o.nm : g.k && o.hint ? o.hint(g, me) : ''), fire: (g) => (g.k === 'sp' ? me.goSpot(g.o) : o.fire(g, me)),
      press: (k, g, K) => { if (k === 'sel') { if (g.k === 'sp') me.goSpot(g.o); else if (g.k) o.fire(g, me); else if (o.sel) o.sel(me); else K.menu(); } else if (k === 'next') (o.next || ((d) => me.step(d)))(1, me); else K.menu(); },
      padHit: (n, K) => { if (o.padHit && o.padHit(n, me)) return true; if (n === 4 || n === 5) (o.next || ((d) => me.step(d)))(n === 5 ? 1 : -1, me); else if (n === 3) me.nextTime(); else if (me.lr && me.lr.tr && n === 0) { me.lr.skip(1); } else if (n === 2) { me.vol(me.air.v > 0 ? 0 : 0.7); K.say(me.air.v ? '🔊 صوت المكان' : '🔇 هدوء', 1400); } else if (n === 11) { K.lie(!K.tl); } else return false; return true; },
      padKeys: () => [['L', o.lName || 'تمشي'], ['R', 'لفّة ٣٠ درجة'], ['LB RB', 'المكان اللي قبل واللي بعد'], ...(o.padKeys || []), ['X', 'صوت المكان'], ['Y', 'الوقت: الحين، غروب، نجوم، شروق'], ['R3', 'مستلقي أو جالس'], ['B', 'القائمة']],
      rows: () => (o.rows ? o.rows(me) : [{ k: 'sp+', t: '◀ مكان ثاني' }, { k: 'tm', t: '🌇 الوقت' }]),
      act: (k, K) => {
        if (o.act && o.act(k, me)) return true; if (k === 'sp+') { me.step(1); return true; } if (k === 'tm') { me.nextTime(); return true; } if (k.startsWith('sp:')) { K.shut(); me.goSpot(o.spots[+k.slice(3)]); return true; }
        if (k.startsWith('tm:')) { me.setTime(k.slice(3)); K.shut(); return true; } if (me.live && me.skyAct(k, K)) return true; if (k === 'vo+' || k === 'vo-') { me.vol(clamp(Math.round((me.air.v + (k === 'vo+' ? 0.1 : -0.1)) * 10) / 10, 0, 1)); K.page(K.cur); return true; } return false;
      },
      pages: {
        menu: (K) => ({ title: o.title, sub: K.clock(), rows: [...(o.menuRows ? o.menuRows(me) : []), [...((o.spots || []).length ? [{ k: 'go:spots', t: '📍 الأماكن' }] : []), { k: 'go:time', t: '🌇 الوقت' }], K.adj('vo', 'صوت المكان ' + AR(Math.round(me.air.v * 100)) + '٪'), [{ k: 'go:set', t: '⚙️ الإعدادات' }, ...(o.site === 'hub' ? [] : [{ k: 'hub', t: '🪐 مدار' }]), { k: 'close', t: '✕ سكّر' }, { k: 'exit', t: '🚪 اطلع' }]], d: 1.3, down: 0.12 }),
        spots: (K) => { const r = [], A = o.spots || []; for (let i = 0; i < A.length; i += 2) r.push(A.slice(i, i + 2).map((s, j) => ({ k: 'sp:' + (i + j), t: s.ic + ' ' + s.nm, on: s === me.spot }))); return { title: '📍 وين نروح؟', rows: [...r, K.bk()], d: 1.35, down: 0.12 }; },
        sky: (K) => ({ title: '🔭 علّمني السماء', sub: me.live ? me.skyLine() : '', rows: [[{ k: 'ln', t: me.lr ? '🔭 شغّال · طفّه' : '🔭 شغّله', on: !!me.lr }, { k: 'tr', t: me.lr && me.lr.tr ? '✕ وقف الجولة' : '🧭 جولة بالسماء' }], [{ k: 'rd', t: me.C.rd ? '🔊 يقرأ لك' : '🔇 بدون صوت', on: me.C.rd }], [{ k: 'ct-', t: '▶' }, { k: '', t: '📍 ' + me.cName(), w: 1.7 }, { k: 'ct+', t: '◀' }], K.bk()], d: 1.3, down: 0.12 }),
        time: (K) => (me.live ? { title: '🌌 السماء والوقت', sub: me.skyLine(), rows: [LK.slice(0, 3).map((k) => ({ k: 'tm:' + k, t: LIVE[k][0] + ' ' + LIVE[k][1].split(' ')[0], on: k === me.lk() })), [...LK.slice(3).map((k) => ({ k: 'tm:' + k, t: LIVE[k][0] + ' ' + LIVE[k][1].split(' ')[0], on: k === me.lk() })), { k: 'go:sky', t: '🔭 علّمني' }], K.adj('tv', 'السرعة ' + (me.v.H.speed === 1 ? 'حقيقية' : '×' + AR(me.v.H.speed))), K.adj('cl', 'الغيوم ' + CLD[me.C.cl][1]), K.bk()], d: 1.3, down: 0.12 } : { title: '🌇 أي وقت؟', rows: [[{ k: 'tm:auto', t: '🕰️ وقتك الحين', on: me.C.time === 'auto' }, { k: 'tm:day', t: '☀️ نهار', on: me.C.time === 'day' }], [{ k: 'tm:sunset', t: '🌇 غروب', on: OLD[me.C.time] === 'sunset' || me.C.time === 'sunset' }, { k: 'tm:night', t: '🌙 ليل', on: OLD[me.C.time] === 'night' || me.C.time === 'night' }], K.bk()], d: 1.3, down: 0.12 }), ...(o.pages || {}),
      },
      ready: (K) => { if (o.ready) o.ready(me, K); }, dim: () => me.dm, stopped: () => me.vrOff(),
    });
    this.go2 = null; this.calm = false; const ok = await this.core.start(); if (ok) { this.fw = 0; this.idle = 0; } return ok;
  }
  /* أزرار السماء داخل النظارة */
  skyAct(k, K) {
    const C = this.C, H = this.v.H; if (k === 'tv+' || k === 'tv-') { const i = Math.max(0, SPD.indexOf(H.speed)); this.setSpeed(SPD[clamp(i + (k === 'tv+' ? 1 : -1), 0, SPD.length - 1)]); K.page(K.cur); return true; } if (k === 'cl+' || k === 'cl-') { this.setCloud(clamp(C.cl + (k === 'cl+' ? 1 : -1), 0, 2)); K.page(K.cur); return true; }
    if (k === 'ct+' || k === 'ct-') { const i = CITIES.findIndex((c) => c[0] === (C.city || cityNow())); this.C.city = CITIES[(i + (k === 'ct+' ? 1 : -1) + CITIES.length) % CITIES.length][0]; this.C.at = null; this.save(); K.page(K.cur); clearTimeout(this._ct); this._ct = setTimeout(() => this.setTime(this.lk()), 1400); return true; }
    if (k === 'ln') { K.shut(); this.learn(!this.lr); return true; } if (k === 'tr') { K.shut(); this.skyTour(); return true; } if (k === 'rd') { this.setRead(!C.rd); K.page(K.cur); return true; } return false;
  }
  vrOff() { this.fw = 0; this.bar = true; this.U.classList.remove('off'); this.R.setRenderTarget(null); }
  vol(v) { this.air.v = this.C.vol = v; this.save(); }
  /* نقاط الوقوف: حلقة هادية على الأرض، تطالعها وتروح لها */
  mark() {
    const A = this.o.spots || []; if (!A.length) return; const g = new THREE.RingGeometry(0.2, 0.25, 40); g.rotateX(-PI / 2); this.mk = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0xffe2b8, transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false }), A.length); this.mk.renderOrder = 40; this.mk.frustumCulled = false; this.mk.visible = false; this.S.add(this.mk);
  }
  marks(hov) { const A = this.o.spots || [], m = this._mm || (this._mm = new THREE.Matrix4()); if (!this.mk) return; A.forEach((s, i) => { const d = Math.hypot(s.x - this.pos.x, s.z - this.pos.z), k = s === this.spot || d < 1 ? 0.0001 : (s === hov ? 1.5 : 1) * clamp(d * 0.2, 0.7, 1.7); m.makeScale(k, 1, k).setPosition(s.x, (s.y || 0) + (s.my || 0.02), s.z); this.mk.setMatrixAt(i, m); }); this.mk.instanceMatrix.needsUpdate = true; }
  gaze(o, d) {
    const g = this.o.look ? this.o.look(o, d, this) : null; if (g) { this.hv = null; return g; } let b = null, bd = 0.1; for (const s of (!this.o.noMarks && this.o.spots) || []) { if (s === this.spot) continue; _a.set(s.x - o.x, (s.my || 0.02) + (s.y || 0) - o.y, s.z - o.z); const l = _a.length(); if (l < 1.3) continue; const a = Math.acos(clamp(_a.dot(d) / l, -1, 1)), m = Math.max(0.06, 0.28 / l); if (a < m && a < bd + m * 0.2) { bd = a; b = s; } }
    this.hv = b; if (!b) return null; const T = this.T; T.id = b.nm; T.o = b; T.d = clamp(_a.set(b.x - o.x, (b.y || 0) - o.y, b.z - o.z).length(), 1, 8); return T;
  }

  /* ===== كل فريم ===== */
  walk(dt, mx, my, yaw) {
    if (this.o.fixed) { this.spd = this.flow || 0; this.ey += (this.eyeH - this.ey) * ease(5, dt); return; }
    const l = Math.hypot(mx, my); let want = 0; if (l > 0.05) { want = Math.min(1, l) * 1.7; this.go2 = null; } _f.set(-Math.sin(yaw), 0, -Math.cos(yaw)); _u.set(Math.cos(yaw), 0, -Math.sin(yaw)); _a.set(0, 0, 0); if (want) _a.addScaledVector(_u, mx / l).addScaledVector(_f, -my / l);
    if (!want && this.go2) { const G = this.go2; _a.set(G.x - this.pos.x, 0, G.z - this.pos.z); const d = _a.length(); G.t += dt; if (d < 0.08 || G.t > 9) { this.go2 = null; _a.set(0, 0, 0); } else { _a.multiplyScalar(1 / d); want = Math.min(1.7, 0.35 + d * 1.6); } }
    if (want && this.spot && this.spot.lock) { want = 0; this.go2 = null; this.lkT = (this.lkT || 0) - dt; if (this.lkT <= 0) { this.lkT = 6; this.tell('تبي تمشي؟ اختر مكان ثاني أول'); } _a.set(0, 0, 0); }
    if (want) { if (this.spot) { this.spot = null; if (!this.o.floor) this.pos.y = 0; } this.eyeH = EYE; } if (this.gap > 0.14) want *= 0.28; this.pv.lerp(_a.multiplyScalar(want), ease(this.gap > 0.14 ? 20 : 9, dt)); const v = this.pv.length(); this.spd = clamp(v / 1.5, 0, 1); if (v > 0.01) { const x = this.pos.x, z = this.pos.z; this.pos.addScaledVector(this.pv, dt); if (!this.spot) this.o.push(this.pos, x, z); if (this.go2 && Math.hypot(this.pos.x - x, this.pos.z - z) < 0.2 * dt) { this.go2.s = (this.go2.s || 0) + dt; if (this.go2.s > 0.5) this.go2 = null; } } if (this.o.floor && !this.spot) { const y = this.o.floor(this.pos.x, this.pos.z); if (y != null) { this.gap = Math.abs(y - this.pos.y); this.pos.y += clamp((y - this.pos.y) * ease(9, dt), -1.15 * dt, 1.15 * dt); } } /* الدرج: نطلع وننزل على مهل */ this.ey += (this.eyeH - this.ey) * ease(5, dt);
  }
  loop(now) {
    if (!this.on) return; requestAnimationFrame(this.loop); if (window.__cover && !(this.core && this.core.on)) { this.lt = now; return; } const raw = Math.max(0, (now - this.lt) / 1000), dt = Math.min(0.1, raw); this.lt = now; this.t += dt; const K = this.core && this.core.on ? this.core : null, P = window.Pad, r = this.pr;
    if (P) P.read(r); else r.lx = r.ly = r.rx = r.ry = 0; this.idle += dt;
    if (K) {
      this.fitVr(); K.pre(dt); if (!K.on) return; const T = K.top(), h = K.hy, yw = wrapA(h - PI); this.walk(dt, T ? 0 : r.lx || 0, T ? 0 : r.ly || 0, yw);
      const sx = T ? 0 : r.rx || 0; if (Math.abs(sx) > 0.6 && !this._sn) { this._sn = true; K.yo = wrapA(K.yo - Math.sign(sx) * 0.5236); K.aim(); K._rp = true; this.idle = 0; } else if (Math.abs(sx) < 0.3) this._sn = false;
      if (Math.hypot(wrapA(h - (this._hy || 0)), K.hp - (this._hp || 0)) > 0.13 || K.sigN !== this._sg || this.spd > 0.1) { this._hy = h; this._hp = K.hp; this._sg = K.sigN; this.idle = 0; }
      _f.set(0, 0, -1).applyQuaternion(K.q); _u.set(0, 1, 0).applyQuaternion(K.q); this.eye.set(this.pos.x - Math.sin(h) * NECK_FW, this.pos.y + this.ey - NECK_UP, this.pos.z - Math.cos(h) * NECK_FW).addScaledVector(_u, NECK_UP).addScaledVector(_f, NECK_FW);
      this.hv = null; K.post(this.eye, dt); if (!K.on) return; if (this.mk) { this.mk.visible = !this.o.noMarks && this.idle < 7; this.marks(this.hv); } this.step1(dt, K.cam, h); this.R.info.reset(); K.render(dt);
    } else {
      const g = P && P.using, D = this.K, pl = g && !this.bar && !P.helpOn; let mx = (D.KeyD || D.ArrowRight ? 1 : 0) - (D.KeyA || D.ArrowLeft ? 1 : 0), my = (D.KeyS || D.ArrowDown ? 1 : 0) - (D.KeyW || D.ArrowUp ? 1 : 0);
      if (g && !P.helpOn) {
        if (Math.abs(r.lx) + Math.abs(r.ly) + Math.abs(r.rx) + Math.abs(r.ry) > 0.1) { this.idle = 0; this.dr = null; } this.yaw -= r.rx * 1.9 * dt; this.pit = clamp(this.pit - r.ry * 1.4 * dt, -1.35, 1.35);
        if (pl || this.calm) { mx += r.lx; my += r.ly; for (const n of [9, 12, 13, 14, 15, 1]) if (P.take(n)) { this.calm = false; this.barSet(true); P.quiet(); break; } if (P.take(3)) this.nextTime(); if (P.take(2)) this.rest(!this.calm); if (P.take(4)) this.step(-1); if (P.take(5)) this.step(1); if (P.take(0) && this.o.padA) this.o.padA(this); }
      }
      this.walk(dt, mx, my, this.yaw); if (mx || my) this.idle = 0; this.yaw += this.vy * dt; this.pit = clamp(this.pit + this.vp * dt, -1.35, 1.35); const e = ease(6, dt); this.vy -= this.vy * e; this.vp -= this.vp * e; this.drift(dt);
      this.fit(); const c = this.cam; c.position.set(this.pos.x + (this.dx || 0), this.pos.y + this.ey, this.pos.z + (this.dz || 0)); c.rotation.set(this.pit, this.yaw, 0, 'YXZ'); c.updateMatrixWorld(); if (this.mk) this.mk.visible = false; this.step1(dt, c, wrapA(this.yaw + PI)); this.R.info.reset(); this.R.setRenderTarget(null); this.R.render(this.S, c); this.auto2(raw);
    }
    if (this.o.axis && !(K && K.top())) this.o.axis(K || this.calm || !this.bar ? r : null, dt, this);
    const W = this.w || []; for (let i = W.length - 1; i >= 0; i--) { const w = W[i]; w.t -= dt; if (w.t < 0 || w.f()) { W.splice(i, 1); w.r(); } }
  }
  step1(dt, cam, h) {
    this.v.update(dt, cam); const vr = !!(this.core && this.core.on); if (this.v.k !== this._tk) { this._tk = this.v.k; if (this.o.timed) this.o.timed(this, this.v.k); } if (this.live && (this._tt = (this._tt || 0) - dt) < 0) { this._tt = this.v.H.speed > 1 ? 0.5 : 4; if (!vr) { this.tName(); if (this.sh && this.shT) this.shT.textContent = this.skyLine(); } }
    if (this.lr) { if (!vr) this.panSky(dt); this.lr.update(dt, cam, vr); } if (this.o.tick) this.o.tick(this, dt, cam); if (this.v.mir) this.v.rear(this.R, this.S, cam, dt); if ((this._an = (this._an || 0) + dt) > 0.2) { this._an = 0; const n = this.o.near ? this.o.near(cam.position, h) : { sea: 1, in: 0, fire: 0, pan: 0 }; this.air.set(n.sea, n.in, n.fire, n.pan); }
  }
  /* جولة السماء بالشاشة العادية: الكاميرا تلف بهدوء للشي اللي دوره، وأي لمسة توقفها */
  panSky(dt) {
    const L = this.lr; if (!L.tr) { this._pk = 0; return; } if (this.idle < 0.05 && this._pk > 0.5) { L.tour(false); this.msg('وقفت الجولة. طالع براحتك'); return; } const d = L.aim(_a); this._pk = Math.min(1, (this._pk || 0) + dt * 0.5); const e = ease(1.15 * this._pk, dt), ty = Math.atan2(-d.x, -d.z), tp = clamp(Math.asin(clamp(d.y, -1, 1)) + (this.cam.aspect < 1 ? 0.1 : 0.06), -0.2, 1.3); let y = wrapA(ty - this.yaw) * e, p = (tp - this.pit) * e; const m = 0.75 * dt, n = Math.hypot(y, p); if (n > m) { y *= m / n; p *= m / n; } this.yaw += y; this.pit += p;
  }
  /* 🌿 تركته ٢٥ ثانية؟ يتمشّى بك بين أجمل الزوايا (بالشاشة العادية بس، بالنظارة أبداً) */
  drift(dt) {
    if (this.o.tour && !this.lr) { const on = (this.calm ? this.idle > 5 : this.idle > 30) && !document.hidden; if (on && !this.calm && this.bar && !this._df) { this._df = true; this.U.classList.add('off'); } this.o.tour(this, on); return; }
    /* يطالع السماء (غروب، نجوم، درس)؟ ما ننقله من مكانه: نخفي الأزرار بس */
    if (this.live && (this.lr || this.lk() !== 'day')) { if (this.idle > 14 && !this.calm && this.bar && !this.sh && !this._df) { this._df = true; this.U.classList.add('off'); } this.dr = null; if (this.dx || this.dz) { const e = ease(3, dt); this.dx -= this.dx * e; this.dz -= this.dz * e; } return; }
    const A = this.o.spots || [], on = (this.calm ? this.idle > 6 : this.idle > 25) && A.length && !document.hidden; if (!on) { if (this.dx || this.dz) { const e = ease(3, dt); this.dx -= this.dx * e; this.dz -= this.dz * e; if (Math.abs(this.dx) + Math.abs(this.dz) < 0.002) this.dx = this.dz = 0; } this.dr = null; return; }
    const D = this.dr || (this.dr = { t: 0, n: 0 }); if (!this.calm && this.bar) this.U.classList.add('off'), (this._df = true); D.t += dt; const k = Math.sin(Math.min(1, D.t / 14) * PI * 0.5); this.yaw += Math.sin(D.t * 0.16 + D.n) * 0.011 * dt; const mv = this.spot && this.spot.still ? 0 : 0.5 * k; this.dx = -Math.sin(this.yaw) * mv; this.dz = -Math.cos(this.yaw) * mv;
    if (D.t > 15) { D.t = 0; D.n++; const i = A.indexOf(this.spot), id = this.idle, s = A[(i + 1) % A.length]; this.fEl.classList.add('on'); setTimeout(() => { if (!this.on || this.idle < 1 || (this.core && this.core.on)) { this.fEl.classList.remove('on'); return; } this.goSpot(s, true); this.idle = id; this.dx = this.dz = 0; this.fEl.classList.remove('on'); }, 380); }
  }
  /* الشاشة العادية: الدقة تنزل وترتفع حسب قوة الجهاز */
  auto2(raw) { if (this._df && this.idle < 1) { this._df = false; if (this.bar && !this.calm) this.U.classList.remove('off'); } const F = this.fp; if (raw > 0.5) return; F.push(raw); if (F.length < 45) return; const a = F.slice().sort((x, y) => x - y)[22]; F.length = 0; const q = this.q; if (a > 0.03) this.q = Math.max(0.55, q - 0.12); else if (a < 0.0185 && q < 1 && !this._cl) this.q = Math.min(1, q + 0.06); if (a > 0.03 && q < 0.9) this._cl = true; if (this.q !== q) this.fw = 0; }
  fit() { const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, 2) * this.q; if (w === this.fw && h === this.fh) return; this.fw = w; this.fh = h; const m = Math.min(1, Math.sqrt(2.6e6 / (w * h * d * d))); this.R.setPixelRatio(d * m); this.R.setSize(w, h, false); this.cam.aspect = w / h; this.cam.fov = w > h ? 66 : 78; this.cam.updateProjectionMatrix(); }
  fitVr() { const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, 3); if (w === this.fw && h === this.fh && d === this.fd) return; this.fw = w; this.fh = h; this.fd = d; this.R.setPixelRatio(d); this.R.setSize(w, h, false); }
}
