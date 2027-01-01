/* أماكن «مساحتنا»: كل مكان مشهد خفيف (رسمات قليلة مدموجة)، يتبدّل بنعومة، والاثنين يشوفون نفس المكان.
   الليل (الأصلي)، والفيلا والشاطئ ومشوار السيارة: أماكن واقعية ضوءها محسوب (../shared/villa). */
import * as THREE from 'three';
import { skyKey, skyOld } from './lounge-sky.js';
import { Villa, SITES, push, ground, timeNow, CAR_K, lieAt } from '../shared/villa/villa.js';
import { Way, near, camFit, cast } from '../shared/villa/room.js';
import { Air, Ride } from '../shared/villa/air.js';

const V3 = THREE.Vector3;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (k, dt) => 1 - Math.exp(-k * dt);

export const CAR_ID = '_car', SUN_ID = '_sun';
/* أي مكان هنا يشتغل بمحرّك الأماكن الواقعية (shared/villa) */
const SITE_OF = { home: 'villa', beach: 'beach', car: 'drive' };
export const PLACES = [
  { k: 'night', ic: '🌌', nm: 'الليل', d: 'سماء ونجوم وهدوء' },
  { k: 'home', ic: '🏡', nm: 'الفيلا', d: 'بيتكم على البحر' },
  { k: 'beach', ic: '🏖️', nm: 'البحر', d: 'رمل وموج ونار وعريش' },
  { k: 'car', ic: '🚗', nm: 'مشوار', d: 'سيارة مكشوفة على طريق البحر' },
];
export const PLACE_K = PLACES.map((p) => p.k);
export const placeOf = (k) => PLACES.find((p) => p.k === k) || PLACES[0];

/* ---------- أدوات صغيرة ---------- */
const _s = new V3(), _p = new V3(), _up = new V3(0, 1, 0);
/* ظل ناعم تحت القطع (نرسمه بالكود) */
function shadowTex() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 31);
  r.addColorStop(0, 'rgba(0,0,0,.62)'); r.addColorStop(0.55, 'rgba(0,0,0,.3)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const CAR_Z = 2.6, SEAT_X = 0.4 * CAR_K, SEAT_Z = 0.17, CAR_V = 15; /* السرعة: ١٥ م/ث (٥٤ كم/س) */

/* ---------- أصوات المكان (تتولّد بالكود، خفيفة، وتنخفض وقت الكلام) ---------- */
class Amb {
  constructor() { this.ac = null; this.k = null; this.on = true; this.g = []; this.next = 0; this.duck = 1; this.vol = 1; }
  ensure() {
    if (this.ac) return this.ac;
    try { this.ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { this.ac = null; return null; }
    const ac = this.ac; this.out = ac.createGain(); this.out.gain.value = 0; this.out.connect(ac.destination);
    return ac;
  }
  resume() { if (this.ac && this.ac.state === 'suspended') this.ac.resume().catch(() => {}); }
  stopAll() { if (this.h && this.h.air) this.h.air.stop(); if (this.h && this.h.ride) this.h.ride.stop(); for (const n of this.g) { try { if (n.stop) n.stop(); n.disconnect(); } catch (e) {} } this.g = []; this.h = {}; }
  set(k) {
    this.k = k; if (!this.ac) return; this.stopAll(); const H = this.h = {};
    if (SITE_OF[k] && k !== 'car') { H.air = new Air(1); H.air.start(this.ac, this.out); H.t = 0; }
    else if (k === 'car') { H.ride = new Ride(1); H.ride.start(this.ac, this.out); }
    this.level();
  }
  level() { if (!this.ac) return; const v = this.on && this.k && this.k !== 'night' ? 0.55 * this.duck * this.vol : 0; this.out.gain.setTargetAtTime(v, this.ac.currentTime, 0.4); }
  tick(dt, st) {
    if (!this.ac || this.ac.state !== 'running' || !this.on || !this.h) return; const H = this.h, t = this.ac.currentTime;
    if (H.air && (H.t -= dt) <= 0) { H.t = 0.2; const c = st.cam; if (c) { c.getWorldDirection(_p); const n = near(c.position, Math.atan2(_p.x, _p.z), SITE_OF[this.k]); H.air.set(n.sea, n.in, n.fire * (st.fire || 0), n.pan); } }
    if (H.ride) { H.ride.set(CAR_V); if (st.lamp) H.ride.pass(); }
  }
  dispose() { this.stopAll(); if (this.ac) this.ac.close().catch(() => {}); this.ac = null; }
}

/* ================= المكان ================= */
export class Venue {
  constructor(L) {
    this.L = L; this.k = 'night'; this.t = 0; this.G = {}; this.built = {};
    const S = L.scene;
    /* ضوء الشمس/القمر وضوء المكان (نار، عمود الشارع) موجودين دايم بقوة صفر: عدد الأنوار ثابت فما تنعاد ترجمة الشادرات */
    this.sun = new THREE.DirectionalLight(0xffffff, 0); this.sun.position.set(0, 10, 0); S.add(this.sun); S.add(this.sun.target);
    this.pt = new THREE.PointLight(0xffa060, 0, 14, 2); S.add(this.pt);
    this.tex = { shadow: shadowTex() };
    this.mat0 = L.floor.material; this.bg0 = S.background.clone(); this.fog0 = S.fog.color.clone();
    this.mote0 = Float32Array.from(L.motes.geometry.attributes.position.array);
    /* ظلال ناعمة تحت القطع (رسمة وحدة لكلها) */
    this.shd = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: this.tex.shadow, transparent: true, depthWrite: false, opacity: 0.5 }), 64);
    this.shd.count = 0; this.shd.frustumCulled = false; this.shd.renderOrder = -1; S.add(this.shd); this.shdDirty = true;
    /* الفيلا: الشخصيات تاخذ ضوءها من نفس المكان (مسابير محسوبة مسبقاً). موجود دايم بقوة صفر عشان ما تنعاد الشادرات */
    this.lp = new THREE.LightProbe(); this.lp.intensity = 0; S.add(this.lp); this.lpT = new THREE.LightProbe(); this.tm = 'auto'; this.vs = {}; this._vp = {}; this._vt = {}; this._ways = new WeakMap();
    this.amb = new Amb(); this.cfg = this.conf();
  }
  get walk() { return this.k !== 'car'; }
  get furn() { return this.k !== 'car'; }
  /* الإعدادات: ألوان، إضاءة، ضباب، وحدود المشي لكل مكان */
  conf() {
    return {
      night: { hemi: [0x8a98c0, 0x060608, 0.85], sun: [0xffffff, 0], rim: [0x9fb4ff, 0.7], fog: 0.05, exp: 1.1, shadow: 0.45, lk: 1, b: [-30, 30, -30, 30] },
      home: { hemi: [0xffffff, 0x000000, 0], sun: [0xffffff, 0], rim: [0xfff0d8, 0.12], fog: 0, bg: 0x04060a, exp: 1, shadow: 0.42, lk: 0, b: [-30, 30, -30, 30] },
      beach: { hemi: [0xffffff, 0x000000, 0], sun: [0xffffff, 0], rim: [0xfff0d8, 0.16], fog: 0, bg: 0x04060a, exp: 1, shadow: 0.34, lk: 0, b: [-30, 30, -30, 30] },
      car: { hemi: [0xffffff, 0x000000, 0], sun: [0xffffff, 0], rim: [0xfff0d8, 0.14], fog: 0, bg: 0x04060a, exp: 1, shadow: 0, lk: 0, b: [-30, 30, -30, 30] },
    };
  }
  /* الفيلا والشاطئ: أماكن واقعية ضوءها محسوب، وفيها أثاث ثابت. والفيلا وحدها فيها جدران */
  get real() { return !!SITE_OF[this.k]; }
  get walls() { return this.k === 'home'; }
  /* تعريف المكان الواقعي (حدوده، قطعه الثابتة، مكان الدخول). المكان العادي: null */
  siteOf(k = this.k) { return SITE_OF[k] ? SITES[SITE_OF[k]] : null; }
  isReal(k) { return !!SITE_OF[k]; }
  get villa() { return this.vs[this.k] || null; }
  /* الوقت: تلقائي حسب ساعة الجهاز، أو اللي تختارونه */
  get tmk() { const k = skyOld(this.tm); return k === 'auto' ? timeNow() : k; }
  /* السماء الحية: نفس المكان والوقت للاثنين (off = كم وقت السماء يبعد عن الحين) */
  liveO() { const k = skyKey(this.tm), l = this.loc || [24.71, 46.68]; return { R: this.L.R, mode: k === 'auto' ? 'now' : k, lat: l[0], lon: l[1], T: k !== 'auto' && this.off != null ? Date.now() + this.off : 0 }; }
  async tune(v) { if (v.live || (v.H == null && !v.noLive)) { try { await v.goLive(this.L.R, this.liveO()); return; } catch (e) { v.noLive = true; } } if (!v.live && v.k !== this.tmk) await v.set(this.tmk); }
  /* المكان كبير: ننزّله وأنت بمكانك، وبعدها ننتقل. p = التقدّم ٠..١ */
  prepare(k, p) {
    if (!SITE_OF[k]) return Promise.resolve(true); const was = this.vs[k]; this._pv = p || null; this._pk = k; clearTimeout(this._vt[k]);
    if (was && was.ready) return this.tune(was).then(() => true, () => true);
    if (this._vp[k]) return this._vp[k]; const v = (this.vs[k] = new Villa({ site: SITE_OF[k], onProgress: (x) => { if (this._pv && this._pk === k) this._pv(x); } })), end = () => { if (this._vp[k] === job) delete this._vp[k]; };
    const job = (this._vp[k] = v.load(this.tmk, this.liveO()).then(() => { end(); return !v.dead; }, () => { end(); if (this.vs[k] === v) delete this.vs[k]; v.dispose(); return false; })); return job;
  }
  /* طلعنا من المكان: نفضّي ذاكرته بعد شوي (لو رجعت بسرعة تلقاه جاهز) */
  villaOff(k) { const v = this.vs[k]; if (!v || this._vp[k] || this.k === k) return; delete this.vs[k]; if (this.G[k]) { this.G[k].removeFromParent(); delete this.G[k]; this.built[k] = false; } v.dispose(); }
  /* النقطة الجاية بالطريق (من الأبواب وحوالين الأثاث). المكان العادي: المكان نفسه */
  way(av, x, z) { const Q = this.siteOf(); if (!Q) { const o = this._wo || (this._wo = { x: 0, z: 0, last: true }); o.x = x; o.z = z; return o; } let w = this._ways.get(av); if (!w || w.site !== Q) { w = new Way(this.walls ? null : Q); w.site = Q; this._ways.set(av, w); } return w.to(av.pos.x, av.pos.z, x, z); }
  get grow() { return this.real ? 0 : 0.9; }
  /* بينهم جدار؟ */
  sees(a, b) { return !this.walls || cast(a, b, 0.01) > 0.985; }
  /* الكاميرا ما تدخل جدار، وما تنزل تحت الرمل والماي */
  camFit(at, c) { if (this.walls) return camFit(at, c); if (this.real) c.y = Math.max(c.y, 0.35); return c; }
  /* لمست جدار؟ الأرض اللي وراه ما تنحسب: نوقف عند الجدار */
  floorHit(o, p) { if (!this.walls) return p; const t = cast(o, p, 0.02); if (t < 0.999) { p.x = o.x + (p.x - o.x) * t; p.z = o.z + (p.z - o.z) * t; } return p; }
  clampPos(p) { if (this.real) return push(p, 0.24, this.walls ? null : this.siteOf()); const b = this.cfg[this.k].b; p.x = clamp(p.x, b[0], b[1]); p.z = clamp(p.z, b[2], b[3]); return p; }
  /* ارتفاع الأرض تحت الرجل: الشاطئ ينزل للبحر، والعريش مرفوع شوي */
  gy(x, z) { return this.real && !this.walls ? ground(x, z, this.siteOf()) : 0; }
  seat(i) { if (this.k !== 'car') return null; const x = (i ? 1 : -1) * SEAT_X, z = CAR_Z + SEAT_Z; return { x, z, yaw: Math.PI, fx: x * 3.4, fz: z }; }
  /* كرسي الشمس رقم i بالمكان الحالي (أو null) */
  bedAt(i) { return lieAt(this.siteOf(), i); }
  get shOp() { return this.cfg[this.k].shadow; }
  get lightK() { return this.cfg[this.k].lk; }

  build(k) {
    if (this.built[k]) return this.G[k];
    const g = this.G[k] = new THREE.Group(); g.visible = false; this.L.scene.add(g); this.built[k] = true;
    if (SITE_OF[k] && this.vs[k]) g.add(this.vs[k].group);
    return g;
  }
  /* الجوال سحب ذاكرة الرسم ورجّعها: الصور تنرفع من نفسها، ونعيد الظل */
  relit() { this.shdDirty = true; }

  /* تبديل المكان (يصير وقت ما الشاشة مغطاة بالتلاشي) */
  set(k) {
    if (!PLACE_K.includes(k) || (SITE_OF[k] && !(this.vs[k] && this.vs[k].ready))) k = 'night';
    const L = this.L, S = L.scene, C = this.cfg[k];
    if (k !== 'night') this.build(k);
    for (const [kk, g] of Object.entries(this.G)) g.visible = kk === k;
    { const o = this.k; if (SITE_OF[o] && k !== o) { clearTimeout(this._vt[o]); this._vt[o] = setTimeout(() => this.villaOff(o), 25000); } }
    this.k = k; L.cam.far = SITE_OF[k] ? 6000 : 200; L.cam.updateProjectionMatrix(); this.lp.intensity = 0; this._lp0 = false;
    S.background.set(C.bg != null ? C.bg : this.bg0); S.fog.color.set(C.bg != null ? C.bg : this.fog0);
    L.hemi.color.setHex(C.hemi[0]); L.hemi.groundColor.setHex(C.hemi[1]);
    this.sun.color.setHex(C.sun[0]); this.sun.position.copy(C.sun[2] || _up).normalize().multiplyScalar(30); this.sun.target.position.set(0, 0, 0); this.sun.target.updateMatrixWorld();
    L.R.toneMappingExposure = C.exp; if (L.rimSet) L.rimSet(C.rim);
    L.floor.visible = k === 'night';
    L.motes.visible = k === 'night';
    this.pt.intensity = 0; this._pass = false; this.shdDirty = true; if (k === 'car') this.villa.v = CAR_V;
    this.amb.set(k);
  }
  shadows() {
    const L = this.L, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(); let n = 0;
    const SZ = { sofa: [2.5, 1.35], table: [1.45, 1.45], plant: [0.8, 0.8], lamp: [0.75, 0.75], tv: [2.6, 0.9], orb: [0.9, 0.9] };
    for (const r of L.objs.values()) { const s = r.fix ? null : SZ[r.o.k]; if (!s || n >= 64) continue; q.setFromAxisAngle(_up, r.o.r); m4.compose(_p.set(r.o.x, 0.024, r.o.z), q, _s.set(s[0], 1, s[1])); this.shd.setMatrixAt(n++, m4); }
    this.shd.count = n; this.shd.instanceMatrix.needsUpdate = true; this.shdDirty = false;
  }

  /* الفيلا كل فريم: البحر والنار، ضوء الشاشة على الغرفة، وضوء المكان على الشخصيات */
  villaTick(dt, cam, ci) {
    const L = this.L, v = this.villa, me = L.me; v.update(dt, cam, ci); if (v.live) this.off = v.H.T - Date.now(); if (v.mir) v.rear(L.R, L.scene, cam, dt); const tv = L.findK('tv'), F = L.scrFx, on = !!(L.vEl || L.ovOn || (L.cloud && L.cloud.live));
    if (tv) v.screen(_p.set(tv.o.x + 0.3 * Math.sin(tv.o.r), 1.75, tv.o.z + 0.3 * Math.cos(tv.o.r)), _s.set(Math.sin(tv.o.r), 0, Math.cos(tv.o.r)), F.col, (on ? 0.15 + 0.75 * F.lum : 0.05) * (0.6 + 0.4 * ci));
    if (!me) return; v.probe(me.pos, this.lpT); const A = this.lp.sh.coefficients, B = this.lpT.sh.coefficients, e = this._lp0 ? ease(5, dt) : 1; this._lp0 = true; for (let i = 0; i < 9; i++) A[i].lerp(B[i], e);
    /* الضوء الأساسي على الوجه: من جهة البحر بالنهار والغروب، ومن فوق بالليل داخل البيت. ناخذه من نفس المسبار فما يزيد الضوء */
    const d = (this._kd = this._kd || new V3()); if (v.k === 'night' && this.walls && me.pos.z > -6) d.set(0.35, 0.85, 0.4).normalize(); else d.copy(v.C.uKey.value).normalize();
    this.lp.sh.getIrradianceAt(d, _s); const l = Math.max(1e-4, (_s.x + _s.y + _s.z) / 3), ex = v.st.exp; this.sun.color.setRGB(_s.x / l, _s.y / l, _s.z / l); this.sun.intensity = 0.42 * l * ex; this.sun.position.copy(me.pos).addScaledVector(d, 20); this.sun.target.position.copy(me.pos); this.sun.target.updateMatrixWorld(); this.lp.intensity = 0.78 * ex;
  }
  /* كل فريم: الحركة، الأنوار، تعتيم السينما، والأصوات */
  update(dt, cam, ci) {
    this.t += dt; const L = this.L, C = this.cfg[this.k], dim = 1 - 0.7 * ci, k = this.k;
    L.hemi.intensity = C.hemi[2] * dim; L.scene.fog.density = C.fog * (1 - 0.55 * ci); this.sun.intensity = C.sun[1] * (1 - 0.8 * ci);
    if (this.shdDirty) this.shadows();
    this.shd.visible = this.furn && this.shOp > 0; this.shd.material.opacity = this.shOp;
    const st = { lamp: false };
    if (SITE_OF[k]) {
      this.villaTick(dt, cam, ci); st.cam = cam; st.fire = this.villa.st ? this.villa.st.fire : 0;
      if (k === 'car') { const v = this.villa, q = Math.max(0, 1 - v.lampD / 17); this.pt.position.set(-3.6, 5.8, v.lampZ); this.pt.color.setHex(0xffc98a); this.pt.distance = 18; this.pt.intensity = v.lampOn * 70 * q * q * (1 - 0.5 * ci); st.lamp = v.pass && !this._pass; this._pass = v.pass; }
    }
    const talk = (L.me && L.me.level > 0.035 && !L.me.muted) || (L.other && L.other.level > 0.035 && !L.other.muted), duck = talk ? 0.5 : 1;
    if (duck !== this.amb.duck) { this.amb.duck = duck; this.amb.level(); }
    this.amb.tick(dt, st);
  }
  /* أول لمسة: نشغّل الصوت (المتصفح ما يسمح قبلها) */
  wake() { if (!this.amb.on) return; const fresh = !this.amb.ac; if (!this.amb.ensure()) return; this.amb.resume(); if (fresh || !this.amb.h) this.amb.set(this.k); }
  setSound(on) { this.amb.on = !!on; if (on) { this.amb.ensure(); this.amb.resume(); this.amb.set(this.k); } this.amb.level(); }
  dispose() {
    this.amb.dispose(); for (const k of Object.keys(SITE_OF)) { clearTimeout(this._vt[k]); const v = this.vs[k]; delete this.vs[k]; if (this.G[k]) { this.G[k].removeFromParent(); delete this.G[k]; } if (v) v.dispose(); } this.lp.removeFromParent();
    for (const g of Object.values(this.G)) { g.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); g.removeFromParent(); }
    this.shd.geometry.dispose(); this.shd.material.dispose(); this.shd.removeFromParent(); this.sun.removeFromParent(); this.sun.target.removeFromParent(); this.pt.removeFromParent();
    for (const t of Object.values(this.tex)) t.dispose();
  }
}
