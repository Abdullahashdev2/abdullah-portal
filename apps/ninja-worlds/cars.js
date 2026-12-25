// 🚗 سيارات مدينة النيون: شكل + سواقة أركيد + زحمة تمشي في الشوارع + تصادم + قفزات المنحدرات
import * as THREE from 'three';
import '../shared/car-gen.js';
const V = THREE.Vector3;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const COLORS = [0xef4444, 0x3b82f6, 0xfacc15, 0x22c55e, 0xa855f7, 0xf97316, 0xe5e7eb, 0x0ea5e9, 0xec4899, 0x111827];

/* 🚗 النقلة النوعية للسيارات (٦٩.٠): الشكل من المولّد المشترك apps/shared/car-gen.js (نفس السيارات بـ«رحّال»)
   جسم ناعم بفتحات عجلات، زجاج وأعمدة، أنوار وشبك ولوحات، مرايات ومقابض، وعجلات بجنوط حقيقية. بدون أي علامة تجارية. */
const CG = globalThis.CarGen;
export const BODY_KINDS = ['family', 'luxsuv', 'pickup', 'hatch', 'ev', 'crossover', 'sport'];
const GROUP = { chrome: 'chrome', alloy: 'chrome', dark: 'matte', under: 'matte', seam: 'matte', plate: 'matte', rubber: 'rubber', head: 'lamp', tail: 'lamp', sirenB: 'sirenB', sirenR: 'sirenR', glass: 'glass', paint: 'paint' };
let SH = null;
const shared = () => SH || (SH = {
  glass: new THREE.MeshStandardMaterial({ color: 0x0b1220, roughness: 0.04, metalness: 0.9, envMapIntensity: 1.6, emissive: 0x060c1a, emissiveIntensity: 0.5 }),
  chrome: new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.16, metalness: 1, envMapIntensity: 1.4 }),
  matte: new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.62, metalness: 0.15 }),
  rubber: new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.92, metalness: 0 }),
  lamp: new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true }),
  sirenB: new THREE.MeshBasicMaterial({ color: 0x2563eb }), sirenR: new THREE.MeshBasicMaterial({ color: 0xef4444 }),
  /* نسخة خفيفة ما تنرسم (بس ترمي الظل) عشان الظل ما يكلّف */
  shadow: new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }),
});
const GEO = {};
/* يجمع خامات المولّد في مجموعات (عشان عدد الرسمات يبقى قليل) ويطلّع BufferGeometry لكل مجموعة */
function geos(key, mats) {
  if (GEO[key]) return GEO[key];
  const G = {};
  for (const m in mats) { const k = GROUP[m] || 'matte', g = G[k] || (G[k] = { p: [], n: [], c: [] }), s = mats[m]; for (const f of ['p', 'n', 'c']) for (let i = 0; i < s[f].length; i++) g[f].push(s[f][i]); }
  const out = {};
  for (const k in G) { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(G[k].p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(G[k].n, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(G[k].c, 3)); geo.computeBoundingSphere(); out[k] = geo; }
  return (GEO[key] = out);
}
const isLite = () => typeof document !== 'undefined' && document.body && document.body.classList.contains('lite');
export function buildCar(color, kind, opt = {}) {
  const police = kind === 'police', K = CG.KINDS[kind] ? kind : 'family', lite = isLite(), lod = opt.lod != null ? opt.lod : lite ? 1 : 0;
  const d = CG.build(K, { lod }), S = shared();
  const g = new THREE.Group(), bodyG = new THREE.Group(); g.add(bodyG);
  const pc = police ? 0xf8fafc : color;
  const paint = lite ? new THREE.MeshStandardMaterial({ color: pc, vertexColors: true, roughness: 0.3, metalness: 0.55 })
    : new THREE.MeshPhysicalMaterial({ color: pc, vertexColors: true, roughness: 0.38, metalness: 0.45, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.2 });
  paint.userData.own = true;
  const M = { ...S, paint }, bg = geos(K + '|' + lod, d.mats), siren = [];
  for (const k in bg) { const m = new THREE.Mesh(bg[k], M[k]); bodyG.add(m); if (k === 'sirenB' || k === 'sirenR') siren.push(m); }
  if (!lite) { const sg = GEO['sh|' + K] || (GEO['sh|' + K] = (() => { const d2 = CG.build(K, { lod: 2 }), P = []; for (const m in d2.mats) for (const v of d2.mats[m].p) P.push(v); const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g2.computeBoundingSphere(); return g2; })()); const sm = new THREE.Mesh(sg, S.shadow); sm.castShadow = true; sm.renderOrder = -1; sm.userData.shadowOnly = true; bodyG.add(sm); }
  if (siren.length === 2) g.userData.siren = siren;
  /* العجلات: نفس الترتيب القديم (قدّام يسار، قدّام يمين، ورا يسار، ورا يمين). w.children[0] هو اللي يدور */
  const wk = K + '|' + lod, wR = geos('wR|' + wk, d.wheel), wL = GEO['wL|' + wk] || geos('wL|' + wk, CG.mirrorX(d.wheel)), wheels = [];
  const az = [Math.max(...d.axles.map((a) => a.z)), Math.min(...d.axles.map((a) => a.z))];
  for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const ax = d.axles.find((a) => a.side === sx && a.z === az[sz > 0 ? 0 : 1]);
    const w = new THREE.Group(); w.position.set(ax.x, ax.y, ax.z); bodyG.add(w);
    const spin = new THREE.Group(); w.add(spin); const src = sx > 0 ? wR : wL;
    for (const k in src) spin.add(new THREE.Mesh(src[k], M[k]));
    wheels.push(w);
  }
  // إضاءة نيون تحت السيارة
  const glowC = document.createElement('canvas'); glowC.width = glowC.height = 64; const x = glowC.getContext('2d'), gr = x.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(d.W * 3.3, d.Lh * 2.3), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(glowC), color, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
  glow.rotation.x = -Math.PI / 2; glow.position.y = 0.03; g.add(glow);
  return { g, body: bodyG, wheels, paint, Lh: d.Lh, glow, roof: d.roof };
}

export class Cars {
  constructor(game) { this.g = game; this.list = []; this.driving = null; this.runners = []; this.nid = 0; }
  clear() { this.stopEngine(); for (const c of this.list) c.g.removeFromParent(); for (const r of this.runners) r.m.removeFromParent(); this.list = []; this.runners = []; this.driving = null; this.nid = 0; }
  spawn(o) {
    const kind = o.kind || BODY_KINDS[(this.list.length * 3 + 1) % BODY_KINDS.length], color = o.color ?? COLORS[this.list.length % COLORS.length], m = buildCar(color, kind, o.path ? { lod: 1 } : {});
    m.g.position.set(o.x, o.y || 0, o.z); this.g.scene.add(m.g);
    const c = { ...m, free: !!o.free, mine: !!o.mine, dune: !!o.dune, pit: 0, rol: 0, kind: o.kind || 'car', pos: m.g.position, yaw: o.yaw || 0, speed: 0, vy: 0, air: false, steer: 0, path: o.path || null, pi: o.pi || 0, driver: !!o.path, color, nitro: 1, spin: 0, cool: 0, nid: this.nid++ };
    if (c.path) { const p = c.path[c.pi % c.path.length]; c.pos.set(p[0], 0, p[1]); }
    this.list.push(c); return c;
  }
  // 🚗 سيارة كلمة السر: تمشي على أي أرض (سطوح ومنصّات) وتطيح من الحافة
  groundUnder(c) { let g = this.g.level.cfg.city ? 0 : this.g.level.terrain ? this.g.level.terrain.h(c.pos.x, c.pos.z) : -1e9;
    for (const b of this.g.level.nearR(c.pos.x, c.pos.z, 3)) { if (!b.active || c.pos.x < b.min.x || c.pos.x > b.max.x || c.pos.z < b.min.z || c.pos.z > b.max.z) continue; if (b.max.y <= c.pos.y + 0.7 && b.max.y > g) g = b.max.y; }
    return g; }
  nearest(p, r = 3.2) { let best = null, bd = r; for (const c of this.list) { const d = Math.hypot(c.pos.x - p.x, c.pos.z - p.z); if (d < bd && Math.abs(c.pos.y - p.y) < 2) { bd = d; best = c; } } return best; }
  enter(c, player) {
    if (c.driver) { // سحب السائق
      c.driver = false; c.path = null; this.runner(c);
      this.g.say && this.g.say('🚗 سحبت السائق وركبت مكانه! 😅'); this.g.sfx.noise(0.25, 600, 1, 0.15, 'bandpass');
      this.g.onCarjack && this.g.onCarjack(c);
    }
    this.driving = c; c.speed = c.speed * 0.3; player.driving = c; player.vel.set(0, 0, 0);
    this.g.sfx.tone(90, 140, 0.5, 'sawtooth', 0.08); // تشغيل المكينة
  }
  /* 👥 تركب جنب صديقك: السيارة يسوقها هو (تتحرك من رسائله)، وأنت معه */
  ride(c, player) { player.driving = c; player.seat = c; player.vel.set(0, 0, 0); this.g.sfx.tone(120, 160, 0.25, 'triangle', 0.06); }
  exit(player) {
    const c = this.driving || (player.seat && player.driving); if (!c) return false;
    const side = new V(Math.cos(c.yaw), 0, -Math.sin(c.yaw)); // يمين السيارة
    for (const s of player.seat ? [1, -1] : [-1, 1]) { const p = c.pos.clone().addScaledVector(side, s * 2.0); p.y = c.pos.y; if (player.bodyFree ? player.bodyFree(p) : true) { player.spawn(p, c.yaw); break; } }
    if (this.driving === c) { this.driving = null; c.speed *= 0.5; this.stopEngine(); }
    player.driving = null; player.seat = null; return true;
  }
  runner(c) { // السائق يهرب يركض
    const m = new THREE.Group(); const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.25, 0.9, 4, 8), new THREE.MeshStandardMaterial({ color: 0x64748b })); b.position.y = 0.8; m.add(b);
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), new THREE.MeshStandardMaterial({ color: 0xf2c9a8 })); h.position.y = 1.55; m.add(h);
    const side = new V(Math.cos(c.yaw), 0, -Math.sin(c.yaw)); m.position.copy(c.pos).addScaledVector(side, -1.8); this.g.scene.add(m);
    const ang = Math.random() * Math.PI * 2; this.runners.push({ m, dir: new V(Math.sin(ang), 0, Math.cos(ang)), t: 0 });
  }
  /* -------- تصادم مع المباني (صناديق) -------- */
  collide(c) {
    const L = this.g.level, R = 1.7; let hit = 0;
    for (const b of L.nearR(c.pos.x, c.pos.z, 4)) {
      if (!b.active || b.max.y < c.pos.y + 0.5 || b.min.y > c.pos.y + 1.4) continue;
      const cx = clamp(c.pos.x, b.min.x, b.max.x), cz = clamp(c.pos.z, b.min.z, b.max.z), dx = c.pos.x - cx, dz = c.pos.z - cz, d = Math.hypot(dx, dz);
      if (d >= R) continue;
      if (d < 1e-4) { c.pos.x += Math.sin(c.yaw) * -0.5; c.pos.z += Math.cos(c.yaw) * -0.5; hit = Math.max(hit, 1); continue; }
      const push = R - d; c.pos.x += (dx / d) * push; c.pos.z += (dz / d) * push; hit = Math.max(hit, push);
      // مركبة السرعة الداخلة في الجدار تنعكس
      const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), into = -(fx * dx + fz * dz) / d;
      if (into > 0.3 && Math.abs(c.speed) > 3) { const s = Math.abs(c.speed); c.speed *= -0.25; this.crash(c, s); }
    }
    for (const o of this.list) {
      if (o === c) continue; const dx = c.pos.x - o.pos.x, dz = c.pos.z - o.pos.z, d = Math.hypot(dx, dz);
      if (d < 3.4 && d > 1e-4 && Math.abs(c.pos.y - o.pos.y) < 1.5) { const p = (3.4 - d) / 2; c.pos.x += (dx / d) * p; c.pos.z += (dz / d) * p; o.pos.x -= (dx / d) * p; o.pos.z -= (dz / d) * p; if (Math.abs(c.speed) > 6 && c === this.driving) { this.crash(c, Math.abs(c.speed)); o.speed += c.speed * 0.4; c.speed *= 0.5; o.bumped = 2; } }
    }
    return hit;
  }
  crash(c, s) { if (c.cool > 0) return; c.cool = 0.4; if (this.g.sfx.crash) this.g.sfx.crash(Math.min(1, s / 25), c.pos); else this.g.sfx.noise(0.3, 300, 0.7, Math.min(0.4, s / 60), 'lowpass'); if (c === this.driving) this.g.shake(Math.min(0.5, s / 40)); this.g.fx.emit(c.pos.clone().add(new V(0, 0.8, 0)), { color: 0xfde68a, count: Math.min(30, s | 0), speed: 4, life: 0.4, size: 0.18 }); }
  /* -------- سواقة اللاعب -------- */
  drive(c, dt, inp) {
    const thr = inp.iy || 0, st = inp.ix || 0, hand = inp.jumpH, nitro = inp.rollH && c.nitro > 0.02; c.thr = thr;
    const max = nitro ? 40 : 27, acc = nitro ? 26 : 15;
    if (!c.air) {
      if (thr > 0.1) c.speed += (c.speed < 0 ? acc * 2 : acc) * thr * dt;
      else if (thr < -0.1) c.speed += (c.speed > 0.5 ? -acc * 2.2 : -acc * 0.7) * -thr * dt;
      else c.speed *= Math.exp(-dt * 0.55);
      if (hand) c.speed *= Math.exp(-dt * 1.6);
      c.speed = clamp(c.speed, -9, max);
      const grip = clamp(Math.abs(c.speed) / 7, 0, 1), rate = (hand ? 2.9 : 1.9) * grip * Math.sign(c.speed || 1);
      c.steer += (-st - c.steer) * Math.min(1, dt * 8); c.yaw += c.steer * rate * dt;
      c.spin += (hand && Math.abs(c.speed) > 8 ? c.steer * 0.5 : 0 - c.spin) * Math.min(1, dt * 4); // ميلان التفحيط
    }
    if (nitro && !c.nitroOn && this.g.sfx.nitro) this.g.sfx.nitro(); c.nitroOn = nitro;
    if (nitro) { c.nitro = Math.max(0, c.nitro - dt / 3.5); if (Math.random() < 0.6) this.g.fx.emit(c.pos.clone().add(new V(-Math.sin(c.yaw) * 2.3, 0.5, -Math.cos(c.yaw) * 2.3)), { color: 0x7dd3fc, count: 3, speed: 2, life: 0.3, size: 0.35 }); }
    else c.nitro = Math.min(1, c.nitro + dt / 9);
    if (hand && Math.abs(c.speed) > 10 && Math.abs(c.steer) > 0.4 && Math.random() < 0.5) this.g.fx.emit(c.pos.clone().add(new V(0, 0.2, 0)), { color: 0x9ca3af, count: 2, speed: 1.5, life: 0.8, size: 0.6, grav: -0.5 });
    this.engine(c, dt);
  }
  engine(c, dt) { // صوت محرك متواصل: يرتفع مع السرعة، مع «تغيير قير» كل ٣٠ كم
    const sx = this.g.sfx; if (!sx || !sx.ctx) return;
    if (!this.eng) {
      const ctx = sx.ctx, o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(), syn = ctx.createGain(); o1.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 600; g.gain.value = 0; o1.connect(f); o2.connect(f); f.connect(syn); syn.connect(g); g.connect(sx.sfxBus || ctx.destination); o1.start(); o2.start();
      const e = this.eng = { o1, o2, f, g, syn, src: [] };
      /* 🔊 محرك سيارة حقيقي (Oculus Audio Pack — CC BY 4.0): لفّتين (هادي/عالي) تتمازج حسب السرعة، والمركّب يسكت لما توصل */
      if (sx.bedBuf) Promise.all([sx.bedBuf('car_lo'), sx.bedBuf('car_hi')]).then(([lo, hi]) => {
        if (this.eng !== e || !lo || !hi) return;
        for (const b of [lo, hi]) { const s = ctx.createBufferSource(), gg = ctx.createGain(); s.buffer = b; s.loop = true; gg.gain.value = 0; s.connect(gg); gg.connect(g); s.start(ctx.currentTime, Math.random() * b.duration); e.src.push({ s, gg }); }
        syn.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
      });
    }
    const s = Math.abs(c.speed), gearSpan = 8.5, inGear = (s % gearSpan) / gearSpan, base = 45 + inGear * 70 + Math.min(4, Math.floor(s / gearSpan)) * 8, t = sx.ctx.currentTime, e = this.eng;
    e.o1.frequency.setTargetAtTime(base, t, 0.05); e.o2.frequency.setTargetAtTime(base * 0.5, t, 0.05); e.f.frequency.setTargetAtTime(400 + s * 40, t, 0.08); e.g.gain.setTargetAtTime(0.05 + Math.min(0.05, s / 600), t, 0.08);
    if (e.src.length) { /* القير: يرتفع داخل كل قير وينزل شوي مع تغييره */
      const hiK = Math.min(1, Math.max(0, (s - 6) / 22)), rate = 0.8 + inGear * 0.45 + Math.min(4, Math.floor(s / gearSpan)) * 0.06;
      e.src[0].s.playbackRate.setTargetAtTime(rate * 1.05, t, 0.06); e.src[1].s.playbackRate.setTargetAtTime(rate * 0.85, t, 0.06);
      e.src[0].gg.gain.setTargetAtTime(8 * (1 - hiK) + 1, t, 0.1); e.src[1].gg.gain.setTargetAtTime(8 * hiK, t, 0.1); /* 🎚️ +٨dB: نفس علو المحرك المركّب القديم */
    }
  }
  stopEngine() { if (this.eng) { try { const t = this.g.sfx.ctx.currentTime; this.eng.g.gain.setTargetAtTime(0, t, 0.1); const e = this.eng; setTimeout(() => { try { e.o1.stop(); e.o2.stop(); for (const x of e.src) x.s.stop(); } catch (x) {} }, 400); } catch (x) {} this.eng = null; } }
  /* -------- زحمة: تمشي على المسار وتوقف لو قدّامها شي -------- */
  traffic(c, dt, player) {
    if (!c.path) { c.speed *= Math.exp(-dt * 2); return; }
    const p = c.path[c.pi % c.path.length], vx = p[0] - c.pos.x, vz = p[1] - c.pos.z, l = Math.hypot(vx, vz);
    if (l < 3) { c.pi++; return; }
    c.yaw += angDiff(c.yaw, Math.atan2(vx, vz)) * Math.min(1, dt * 2.5);
    let want = 9; const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
    const ahead = (q, r) => { const dx = q.x - c.pos.x, dz = q.z - c.pos.z, a = dx * fx + dz * fz, s = Math.abs(dx * fz - dz * fx); return a > 0 && a < r && s < 2.2; };
    for (const o of this.list) if (o !== c && ahead(o.pos, 9)) want = 0;
    if (player && !player.driving && ahead(player.pos, 7)) { want = 0; if ((c.honk = (c.honk || 0) - dt) <= 0) { c.honk = 2.5; this.g.sfx.chime ? this.g.sfx.chime() : 0; } }
    if (c.bumped > 0) { c.bumped -= dt; want = 0; }
    c.speed += (want - c.speed) * Math.min(1, dt * (want < c.speed ? 4 : 1.2));
  }
  /* -------- 🏜️ الطعوس (٦٤): السيارة تميل مع الأرض، تطير من رأس الطعس، الطلعة تبطّي والنزلة تسرّع، والرمل الناعم يبطّي -------- */
  slopeF(c, a = 1.2) { const H = this.g.level.terrain.h, fx = Math.sin(c.yaw), fz = Math.cos(c.yaw); return (H(c.pos.x + fx * a, c.pos.z + fz * a) - H(c.pos.x - fx * a, c.pos.z - fz * a)) / (2 * a); }
  duneDrive(c, dt) {
    const sl = clamp(this.slopeF(c), -1.2, 1.2), park = Math.abs(c.speed) < 1.5 && !(c === this.driving && Math.abs(c.thr || 0) > 0.1);
    /* واقف بدون بنزين = الفرامل ماسكة (ما تنزلق بالطعس) */
    if (!park) c.speed -= 11 * sl / Math.sqrt(1 + sl * sl) * dt;
    const cap = this.g.level.sandCap ? this.g.level.sandCap(c.pos.x, c.pos.z) : Infinity;
    if (c.speed > cap) c.speed -= (c.speed - cap) * (1 - Math.exp(-dt * 1.6));
  }
  duneGround(c, gy, dt) {
    if (c.air) return;
    const need = (gy - c.pos.y) / dt;
    /* الأرض تنزل أسرع من ما تقدر الجاذبية تلحقها = تطير (مثل رأس الطعس) */
    if (gy < c.pos.y - 0.02 && need < c.vy - 24 * dt - 0.5) { c.air = true; c.vy = Math.min(c.vy, 10); return; }
    c.vy = clamp(need, -30, 14); c.pos.y = gy;
  }
  duneLand(c, dt) {
    const gv = this.slopeF(c) * c.speed, hit = gv - c.vy;
    if (hit > 8) { this.crash(c, Math.min(30, hit * 1.2)); c.speed *= 0.85; }
    else if (hit > 3 && c === this.driving) this.g.sfx.noise(0.18, 260, 0.6, Math.min(0.2, hit / 40), 'lowpass');
    c.vy = gv;
  }
  duneTilt(c, dt) {
    const H = this.g.level.terrain.h, a = c.Lh * 0.64, fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), rx = Math.cos(c.yaw), rz = -Math.sin(c.yaw);
    let pt, rl;
    if (c.air) { pt = -Math.atan2(c.vy, Math.max(6, Math.abs(c.speed))) * 0.7; rl = c.rol * 0.98; }
    else { pt = -Math.atan2(H(c.pos.x + fx * a, c.pos.z + fz * a) - H(c.pos.x - fx * a, c.pos.z - fz * a), 2 * a); rl = Math.atan2(H(c.pos.x + rx, c.pos.z + rz) - H(c.pos.x - rx, c.pos.z - rz), 2); }
    const k = 1 - Math.exp(-dt * (c.air ? 3 : 12)); c.pit += (pt - c.pit) * k; c.rol += (rl - c.rol) * k;
    c.body.rotation.x = c.pit; c.body.rotation.z += c.rol;
  }
  update(dt, player, inp) {
    for (const c of this.list) {
      c.cool = Math.max(0, c.cool - dt);
      /* 👥 سيارة يسوقها صديقك: مكانها يجي من رسائله (net.js)، هنا بس العجلات تدور */
      if (c.puppet) { if (c.far) { c.far = false; for (const w of c.wheels) w.visible = true; if (c.glow) c.glow.visible = true; } c.g.rotation.y = c.yaw; for (const w of c.wheels) w.rotation.x += c.speed * dt / 0.38; continue; }
      if (c === this.driving) this.drive(c, dt, inp); else if (c.ai) c.ai(c, dt); else this.traffic(c, dt, player);
      if (c.hold) c.speed = 0;
      if (c.dune && !c.air) this.duneDrive(c, dt);
      const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
      c.pos.x += fx * c.speed * dt; c.pos.z += fz * c.speed * dt;
      // منحدرات القفز
      if (!c.air) for (const r of this.g.level.ramps || []) {
        if (c.pos.x > r.x0 && c.pos.x < r.x1 && c.pos.z > r.z0 && c.pos.z < r.z1 && (fx * r.dx + fz * r.dz) * c.speed > 14) { c.air = true; c.vy = Math.abs(c.speed) * 0.6; this.g.sfx.noise(0.3, 500, 0.8, 0.12, 'bandpass'); if (c === this.driving) this.g.say && !this.g.level._rampTip && (this.g.level._rampTip = true, this.g.say('🛫 طيران! دوّر الشظايا المعلّقة فوق المنحدرات')); }
      }
      let gy = 0; if (c.free) { gy = this.groundUnder(c); if (c.dune) this.duneGround(c, gy, dt); else if (!c.air) { if (gy < c.pos.y - 0.3) { c.air = true; c.vy = 0; } else c.pos.y = Math.max(c.pos.y, gy); } }
      if (c.free && c.pos.y < this.g.level.cfg.killY) { if (c === this.driving) this.exit(this.g.player); c.g.removeFromParent(); this.list = this.list.filter((o) => o !== c); continue; }
      if (c.air) { c.vy -= 24 * dt; c.pos.y += c.vy * dt; if (c.pos.y <= gy) { c.pos.y = gy; c.air = false; if (c.dune) this.duneLand(c, dt); else { this.crash(c, Math.min(30, -c.vy * 1.5)); c.vy = 0; } } }
      this.collide(c);
      // شكل: دوران العجلات + ميلان
      /* 🔭 السيارة البعيدة (أكثر من ٤٥ م): العجلات والضوء تحتها ما تنرسم — توفّر ٩ رسمات لكل سيارة */
      const far = c !== this.driving && (c.pos.x - player.pos.x) ** 2 + (c.pos.z - player.pos.z) ** 2 > 2025;
      if (c.far !== far) { c.far = far; for (const w of c.wheels) w.visible = !far; if (c.glow) c.glow.visible = !far; }
      c.g.rotation.y = c.yaw; const roll = c.wheels; for (const w of roll) w.rotation.x += c.speed * dt / 0.38;
      roll[0].rotation.y = roll[1].rotation.y = c === this.driving ? c.steer * 0.45 : 0;
      c.body.rotation.z = (c === this.driving ? -c.steer * clamp(c.speed / 25, -1, 1) * 0.06 : 0) + (c.spin || 0) * 0.1;
      c.body.rotation.x = c.air ? clamp(-c.vy * 0.02, -0.25, 0.25) : 0;
      if (c.dune) this.duneTilt(c, dt);
      if (c.g.userData.siren) { const on = Math.floor(performance.now() / 180) % 2; c.g.userData.siren[0].visible = !!on; c.g.userData.siren[1].visible = !on; }
      // دعس الأعداء
      if (c === this.driving && Math.abs(c.speed) > 7) for (const e of this.g.enemies.list) if (e.alive && Math.hypot(e.pos.x - c.pos.x, e.pos.z - c.pos.z) < 2.0 && Math.abs(e.pos.y - c.pos.y) < 2) this.g.enemies.hurt(e, 3, c.pos, 8);
    }
    for (const r of this.runners) { r.t += dt; r.m.position.addScaledVector(r.dir, 6 * dt); r.m.rotation.y = Math.atan2(r.dir.x, r.dir.z); r.m.position.y = Math.abs(Math.sin(r.t * 12)) * 0.15; if (r.t > 5) r.m.removeFromParent(); }
    this.runners = this.runners.filter((r) => r.t <= 5);
  }
}
