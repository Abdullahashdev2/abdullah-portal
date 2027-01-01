/* 🥽 روقان داخل نظارة الجوال: تجلس جوّا المشهد نفسه بدل ما تطالعه بالشاشة.
   المحرّك المشترك (العدسة، الراس، النظر، أزرار السماعة، الإعدادات) من ../apps/shared/phone-vr.js، والأماكن من vr-places.js.
   هنا الربط: التنقل بين الأماكن بغمضة، الصوت والمؤقت من خلّاط روقان نفسه، وهدوء العين (الأزرار تختفي وأنت مسترخي). */
import * as THREE from 'three';
import { PhoneVR, AR, ease, wrapA } from '../apps/shared/phone-vr.js';
import { Kit } from './vr-kit.js';
import { PLACES } from './vr-places.js';
import { LIVE } from './live.js';

const V3 = THREE.Vector3, _f = new V3(), _u = new V3(), KEY = 'rawqan_vr';
const NECK_UP = 0.1, NECK_FW = 0.09; /* العين قدّام الرقبة وفوقها (متر): تلف راسك فتحس بالمكان */
const WARM = [[1, 1, 1], [1.02, 0.95, 0.84], [1.04, 0.87, 0.66]], WARM_NM = ['عادي', 'دافي', 'دافي كثير'];
const TIMERS = [[0, 'بدون'], [15, '١٥ دقيقة'], [30, '٣٠ دقيقة'], [45, '٤٥ دقيقة'], [60, 'ساعة'], [120, 'ساعتين']];
const sc = (id) => LIVE.find((s) => s.id === id) || LIVE[0];
const load = () => { let o = null; try { o = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { o = null; } return { warm: o && [0, 1, 2].includes(o.warm) ? o.warm : 0, quiet: !(o && o.quiet === 0) }; };
export const canVr = () => PhoneVR.ok();

/* h = { playMix(mix, scene), pause(), playing(), vol(v?), timer(v?), left(), ac(), toast(t), closed(id) } */
let app = null;
export async function openVr(id, h) {
  return launch(() => new App(h), id, h);
}
/* أي شي ثاني داخل النظارة (مثل السينما) يبني على نفس App */
export async function launch(mk, id, h) {
  if (app) return false; if (!PhoneVR.ok()) { h.toast('🥽 هذي للجوال: افتح روقان بالجوال وحطه داخل النظارة'); return false; }
  app = mk(); const ok = await app.start(id); if (!ok) { app = null; return false; } return true;
}
export const vrApp = () => app;

export class App {
  constructor(h) {
    this.h = h; this.C = load(); this.on = false; this.t = 0; this.dm = 0; this.cur = null; this.id = ''; this.want = ''; this.busy = false; this.w = []; this.idle = 0; this.ay = 0; this.ap = 0; this.night = 0; this.turn = 0.13; this.had = false; this.sec = 0; this.eye = new V3(0, 1.2, 0); this.last = null; this.lastT = 0; this.tgt = { k: 'at', id: '', d: 2, dw: 1, o: null };
    const c = this.c = document.createElement('canvas'); c.className = 'pvrCv rqVr'; c.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:9999;background:#000;touch-action:none';
    const R = this.R = new THREE.WebGLRenderer({ canvas: c, antialias: false, alpha: false, powerPreference: 'high-performance' });
    R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.info.autoReset = false;
    /* نفقد كرت الشاشة (اتصال، تطبيق ثاني)؟ نطلع بهدوء بدل شاشة سودا */
    c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (this.on) { this.h.toast('الجوال احتاج كرت الشاشة. افتح النظارة مرة ثانية'); this.core.stop(); } });
    this.void = new THREE.Scene(); this.void.background = new THREE.Color(0x04050c);
    this.core = new PhoneVR(this.host()); this.loop = this.loop.bind(this);
  }
  host() {
    const h = this.h, me = this;
    return {
      renderer: this.R, canvas: this.c, scene: () => (me.cur ? me.cur.S : me.void), title: 'روقان', near: 0.05, far: 480, cap: 3.4e6, q0: 0.9,
      heading: () => (me.cur ? me.cur.yaw : 0), ac: () => h.ac(), toast: (t) => h.toast(t), quiet: () => me.idle > 7,
      look: (o, d) => me.look(o, d), hint: (g) => (g.k === 'at' && g.o ? '⏯ ' + g.o.t : ''), fire: (g) => me.touch(g.o),
      press: (k, g) => { if (me.night) { me.wake(); return; } if (k === 'sel') { if (g.k === 'at') me.touch(g.o); else me.sound(); } else if (k === 'next') me.next(1); else me.core.menu(); },
      /* 🎮 يدك برّا القوائم: كل زر له شي ثابت، تحفظه إيدك وما تحتاج تطالعه */
      padHit: (n) => {
        if (me.night) { me.wake(); return true; } me.idle = 0;
        if (n === 4 || n === 14) me.next(n === 4 ? -1 : 1); else if (n === 5 || n === 15) me.next(n === 5 ? 1 : -1); else if (n === 2) me.sound(); else if (n === 3) { me.C.warm = (me.C.warm + 1) % 3; me.save(); me.tint(); me.core.tick('sel'); me.core.say('🌡️ ' + WARM_NM[me.C.warm], 1500); }
        else if (n === 12 || n === 13) { h.vol(h.vol() + (n === 12 ? 10 : -10)); me.core.tick('nav'); me.core.say('🔊 ' + AR(Math.round(h.vol())) + '٪', 1200); } else if (n === 11) me.lie(); else return false; return true;
      },
      padKeys: () => [['A', 'المس اللي تطالعه (نار، شمعة…)'], ['LB RB', 'المكان اللي قبل واللي بعد'], ['X', 'شغّل أو وقّف الصوت'], ['▲ ▼', 'علّ ووطّ الصوت'], ['Y', 'دفء الألوان'], ['R3', 'أنا مستلقي أو جالس'], ['B', 'القائمة']],
      rows: () => { const A = [{ k: 'nx', t: '◀ مكان ثاني' }, { k: 'snd', t: h.playing() ? '🔇 سكّت' : '🔊 شغّل' }]; const o = me.last && me.t - me.lastT < 12 ? me.last : me.cur && me.cur.look[0]; if (o) A.push({ k: 'do', t: o.t }); return A; },
      act: (k) => {
        if (k === 'nx') { me.next(1); return true; } if (k === 'snd') { me.sound(); return true; } if (k === 'do') { me.touch(me.last && me.t - me.lastT < 12 ? me.last : me.cur && me.cur.look[0]); return true; }
        if (k === 'vo+' || k === 'vo-') { h.vol(h.vol() + (k === 'vo+' ? 10 : -10)); me.re(); return true; }
        if (k.startsWith('rl:')) { me.core.travel(k.slice(3)); return true; }
        if (k.startsWith('pl:')) { me.core.shut(); me.go(k.slice(3)); return true; }
        if (k.startsWith('tm:')) { h.timer(+k.slice(3)); me.had = false; me.re(); return true; }
        if (k === 'lie') { me.lie(); return true; }
        if (k === 'warm') { me.C.warm = (me.C.warm + 1) % 3; me.save(); me.tint(); me.re(); return true; }
        return false;
      },
      pages: {
        menu: () => ({ title: '🌙 روقان', sub: (me.id ? sc(me.id).e + ' ' + sc(me.id).n + '   ' : '') + me.core.clock(), rows: [[{ k: 'go:places', t: '🏞️ الأماكن' }, { k: 'snd', t: h.playing() ? '🔇 سكّت الصوت' : '🔊 شغّل الصوت' }], me.core.adj('vo', 'صوت الجو ' + AR(h.vol()) + '٪'), [{ k: 'go:timer', t: '⏱️ المؤقت: ' + me.tmNm() }, { k: 'go:set', t: '⚙️ الإعدادات' }], [{ k: 'hub', t: '🪐 مدار' }, { k: 'close', t: '✕ سكّر' }, { k: 'exit', t: '🚪 اطلع' }]], d: 1.3, down: 0.12 }),
        places: () => { const rows = []; for (let i = 0; i < LIVE.length; i += 2) rows.push(LIVE.slice(i, i + 2).map((s) => ({ k: 'pl:' + s.id, t: s.e + ' ' + s.n, on: s.id === me.id }))); return { title: '🏞️ وين نروح؟', rows: [...rows, [{ k: 'go:reals', t: '🏡 أماكن حقيقية' }, ...me.core.bk()]], d: 1.4, down: 0.12 }; },
        reals: () => ({ title: '🏡 أماكن حقيقية', sub: 'تتمشّى فيها كأنك هناك', rows: [[{ k: 'rl:villa', t: '🏡 الفيلا' }, { k: 'rl:shore', t: '🏖️ الشاطئ' }], [{ k: 'rl:drive', t: '🚗 المشوار' }, { k: 'rl:ship', t: '⛵ السفينة' }], me.core.bk()], d: 1.3, down: 0.12 }),
        timer: () => { const rows = []; for (let i = 0; i < TIMERS.length; i += 2) rows.push(TIMERS.slice(i, i + 2).map(([v, t]) => ({ k: 'tm:' + v, t, on: h.timer() === v }))); return { title: '⏱️ يطفي الصوت بعد', sub: 'بتنام؟ شيل النظارة عن وجهك أول', rows: [...rows, me.core.bk()], d: 1.3, down: 0.12 }; },
      },
      setRows: () => [[{ k: 'warm', t: '🌡️ دفء الألوان: ' + WARM_NM[me.C.warm] }, { k: 'lie', t: me.core.tl ? '🪑 رجّعني جالس' : '🛏️ أنا مستلقي' }]],
      applied: () => me.tint(), dim: () => Math.max(me.dm, me.night * 0.985), ready: () => me.ready(), stopped: () => me.off(),
    };
  }
  /* هذي يغيّرها اللي يبني على App: معلومات المكان، مين يبنيه، صوته، ووش نسوي قبل ما نفتح عليه */
  sc(id) { return sc(id); }
  maker(id) { return PLACES[id]; }
  amb(s) { this.h.playMix(s.mix, s); }
  prep() { /* */ }
  arrive(w) { try { localStorage.setItem('rawqan_live', w); } catch (e) { /* */ } }
  tock() { /* كل فريم */ }
  save() { try { localStorage.setItem(KEY, JSON.stringify({ warm: this.C.warm })); } catch (e) { /* */ } }
  tint() { const st = this.core.st; if (st) st.mat.uniforms.uTint.value.set(...WARM[this.C.warm]); }
  re() { if (this.core.cur && this.core.top()) this.core.page(this.core.cur); }
  tmNm() { const v = this.h.timer(), t = TIMERS.find((x) => x[0] === v); return t ? t[1] : AR(v) + ' د'; }
  sound() { const h = this.h; if (h.playing()) { this.had = false; /* أنت سكّته، مو المؤقت: ما نطفي المكان */ h.pause(); } else { const s = sc(this.id); h.playMix(s.mix, s); } setTimeout(() => this.on && this.re(), 350); }
  /* مستلقي: وين تطالع الحين يصير قدّامك */
  lie() { const on = !this.core.tl; this.core.shut(); this.core.lie(on); this.core.say(on ? '🛏️ كل شي صار قدّام نظرك. ارتاح' : '🪑 رجعنا جالسين', 2600); }
  wake() { if (!this.night) return; this.night = 0; this.idle = 0; }

  async start(id) {
    document.body.appendChild(this.c); const ok = await this.core.start(); if (!ok) { this.free(); return false; }
    this.on = true; this.lt = performance.now(); this.tint(); this.raf = requestAnimationFrame(this.loop); this.go(this.sc(id).id, true); return true;
  }
  ready() { if (!this.cur) this.core.say('🌙 أجهّز لك المكان…', 9000); else this.hello(); }
  hello() { this.core.say(sc(this.id).e + ' ' + sc(this.id).n, 2600); setTimeout(() => this.on && this.core.once('rqa', 'طالع النار أو السما ثانيتين وتتجاوب معك. و⏭ يوديك لمكان ثاني', 7000), 4200); }
  next(d) { const i = LIVE.findIndex((s) => s.id === (this.want || this.id)); this.go(LIVE[(i + d + LIVE.length) % LIVE.length].id); }
  /* ننتظر شرط داخل حلقة الرسم (بدون عدّادات وقت ثابتة: الجوالات تختلف) */
  until(f, max = 8) { return new Promise((r) => this.w.push({ f, r, t: max })); }
  frames(n) { let k = n; return this.until(() => --k < 0); }
  /* نروح لمكان: نغمّض، نبني المكان والشاشة هادية، ونفتح عليه وقدّامك أجمل زاوية */
  async go(id, first) {
    if (!this.maker(id) || (id === this.id && !this.want)) return; this.want = id; if (this.busy) return; this.busy = true;
    while (this.want && this.on) {
      const w = this.want, s = this.sc(w); this.want = '';
      if (this.cur) { this.dm = 1; await this.until(() => this.core.dk0 < 0.04); if (!this.on) break; this.drop(); this.dm = 0; this.core.say(s.e + ' ' + s.n + '…', 9000); }
      this.amb(s); await this.frames(3); if (!this.on) break;
      let k = null, pl = null; try { k = new Kit(this.R); pl = this.maker(w)(k); this.prep(pl, k, w); } catch (e) { console.error('rawqan vr', w, e); if (k) k.dispose(); this.core.say('هذا المكان ما اشتغل على جوالك، جرّب غيره', 5000); this.busy = false; return; }
      pl.kit = k; try { await Promise.race([this.R.compileAsync(pl.S, this.core.cam), new Promise((r) => setTimeout(r, 7000))]); } catch (e) { /* نكمّل، يترجم وقت الرسم */ }
      if (!this.on) { this.toss(pl); break; } if (this.want) { this.toss(pl); continue; }
      this.dm = 1; await this.until(() => this.core.dk0 < 0.04); if (!this.on) { this.toss(pl); break; }
      this.cur = pl; this.id = w; this.last = null; this.core.adopt(); this.core.yo = wrapA(this.core.yo + wrapA(pl.yaw - this.core.hy)); this.core.aim(); this.core._rp = true; this.ay = this.core.hy; this.idle = 0; this.core.hide('say');
      this.arrive(w); await this.frames(3); if (!this.on) break; this.dm = 0; if (this.core.cd <= 0) this.hello(); first = false;
    }
    this.busy = false;
  }
  drop() { const p = this.cur; this.cur = null; this.core.adopt(); this.toss(p); }
  toss(p) { if (!p) return; p.S.traverse((o) => { if ((o.isLight || o.isInstancedMesh) && o.dispose) o.dispose(); }); p.kit.dispose(); p.S.clear(); }

  /* وش تحت نظرك بالمكان؟ (نار، شمعة، قنديل، أو السما) */
  look(o, d) {
    const p = this.cur; if (!p || this.busy || this.night) return null; let b = null, bd = 1e9;
    for (const L of p.look) {
      if (L.sky) { if (!b && d.y > 0.5) b = L; continue; }
      _f.copy(L.p).sub(o); const t = _f.dot(d); if (t < 0.2) continue; const q = _f.addScaledVector(d, -t).length(); if (q < L.r + t * 0.03 && t < bd) { bd = t; b = L; }
    }
    if (!b) return null; const T = this.tgt; T.id = b.id; T.d = b.sky ? 8 : bd; T.dw = b.nd ? 0 : 1; T.o = b; this.last = b; this.lastT = this.t; return T;
  }
  touch(o) { if (!o || !this.cur) return; o.do(); this.idle = 0; }

  loop(now) {
    if (!this.on) return; this.raf = requestAnimationFrame(this.loop); const dt = Math.max(0, Math.min(0.1, (now - this.lt) / 1000)); this.lt = now; this.t += dt; const K = this.core, p = this.cur;
    this.fit(); K.pre(dt); if (!this.on) return;
    /* الهدوء: ما تحرّك راسك ٧ ثواني؟ نخفي النقطة والأزرار. وترجع أول ما تلتفت */
    if (Math.hypot(wrapA(K.hy - this.ay), K.hp - this.ap) > this.turn || K.sigN !== this.sg) { if (this.night && (K.sigN !== this.sg || Math.hypot(wrapA(K.hy - this.ay), K.hp - this.ap) > 0.4)) this.wake(); if (!this.night) { this.ay = K.hy; this.ap = K.hp; } this.sg = K.sigN; this.idle = 0; } else this.idle += dt;
    if ((this.sec += dt) > 1) { this.sec = 0; const l = this.h.left() > 0; if (this.had && !l && !this.h.playing()) { this.night = 1; } this.had = l; }
    if (p) { p.kit.tick(this.t + 20); p.tick(this.t + 20, dt); } this.tock(dt);
    /* عين فوق رقبة: لفّة الراس تحرّك العين شوي مثل الحقيقة، فيطلع العمق */
    _f.set(0, 0, -1).applyQuaternion(K.q); _u.set(0, 1, 0).applyQuaternion(K.q); const E = p ? p.eye : this.v0 || (this.v0 = new V3(0, 1.2, 0)), y = p ? p.yaw : 0;
    this.eye.set(E.x - Math.sin(y) * NECK_FW, E.y - NECK_UP, E.z - Math.cos(y) * NECK_FW).addScaledVector(_u, NECK_UP).addScaledVector(_f, NECK_FW);
    K.post(this.eye, dt); if (!this.on) return; this.R.info.reset(); K.render(dt);
    for (let i = this.w.length - 1; i >= 0; i--) { const w = this.w[i]; w.t -= dt; if (w.t < 0 || w.f()) { this.w.splice(i, 1); w.r(); } }
  }
  /* لوحة الرسم بدقة الشاشة الحقيقية (المرور الأخير: العدسة) */
  fit() { const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, 3); if (w === this.fw && h === this.fh && d === this.fd) return; this.fw = w; this.fh = h; this.fd = d; this.R.setPixelRatio(d); this.R.setSize(w, h, false); }
  free() { this.on = false; cancelAnimationFrame(this.raf); const W = this.w; this.w = []; for (const w of W) w.r(); const p = this.cur; this.cur = null; this.toss(p); this.R.dispose(); this.R.forceContextLoss(); this.c.remove(); }
  off() { const id = this.id; this.free(); app = null; this.h.closed(id); }
}
