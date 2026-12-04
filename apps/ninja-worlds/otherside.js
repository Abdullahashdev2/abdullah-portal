// 🌀 «الجانب الآخر» لسفينة العاصفة (المرحلة ٣٦): شقوق تنقلك لنسخة غارقة مظلمة من السفينة — فيها «الهائمون» وشظايا ذاكرة تحكي لغز الساعة ٣:١٧
import * as THREE from 'three';
import { mergeGeometries } from '../saeq-albatal/lib/utils/BufferGeometryUtils.js';
import { loadLook, ghostModel } from './guards3d.js';
const V = THREE.Vector3;
const LORE = [
  '٢٠ مارس ١٩٩٦… البوصلة صارت تدور على نفسها، وكل ساعات السفينة وقفت على ٣:١٧.',
  'البحّار يوسف حلف إنه شاف نفسه واقف على السطح… وهو كان نايم بالكابينة.',
  'الشق ظهر بعد الصاعقة. اللي يدخله يرجع بعد دقيقة، بس يقول إنه غاب ساعات.',
  'في الجانب الثاني السفينة غرقانة… ونفس الوجوه تمشي فيها، بس بدون عيون.',
  'القبطان قرر يقفل الشق بالقوة. هذي آخر صفحة كتبها بدفتره.',
  'إذا تقرا هذا: الساعة ٣:١٧ ترجع كل ٣٠ سنة… والسفينة رجعت.',
];
export class OtherSide {
  constructor(G, scene) { this.g = G; this.scene = scene; this.on = false; this.group = null; this.dark = null; }
  setup(level, save) {
    this.clear(); if (!level.cfg || level.cfg.id !== 'w7') return; this.L = level; this.save = save; save.memories = save.memories || [];
    const g = this.group = new THREE.Group(); g.userData.dyn = true; this.scene.add(g);
    this.dark = new THREE.Group(); this.dark.visible = false; g.add(this.dark);
    // 🌀 الشقوق (تبان بالعالمين)
    this.rifts = [[-4, 0, 30], [6, 0, 175], [-6, -6, 70], [0, 0, 330]].map(([x, y, z], i) => {
      const r = new THREE.Group(); r.position.set(x, y, z); g.add(r);
      const tear = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 2.6, 1, 8), new THREE.MeshBasicMaterial({ color: 0xb388ff, transparent: true, opacity: 0.85, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
      tear.position.y = 1.4; r.add(tear); const core = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 2.2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })); core.position.y = 1.4; r.add(core);
      const light = new THREE.PointLight(0x9b6bff, 2.2, 7); light.position.y = 1.4; r.add(light);
      return { pos: new V(x, y, z), r, tear, core, base: tear.geometry.attributes.position.array.slice(), i };
    });
    // 🧩 شظايا الذاكرة (بالجانب الآخر بس)
    this.mems = [[-8, 0, 45], [5, 0, 58], [10, 0, 190], [-10, 0, 206], [-8, -6, 92], [4, 0, 342]].map(([x, y, z], i) => {
      const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.28), new THREE.MeshBasicMaterial({ color: 0xff3355 })); m.position.set(x, y + 1.1, z); this.dark.add(m);
      const halo = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.6, 24), new THREE.MeshBasicMaterial({ color: 0xff6688, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false })); m.add(halo);
      return { m, i, got: save.memories.includes(i) };
    }); this.mems.forEach((x) => (x.m.visible = !x.got));
    // 🌿 جذور سوداء ملتفة على السطح حول الشقوق والشظايا (قطعة وحدة مدموجة)
    const geos = [], R = (() => { let s = 11; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    for (const c of [...this.rifts.map((r) => r.pos), ...this.mems.map((m) => m.m.position.clone().setY(m.m.position.y - 1.1))]) for (let k = 0; k < 6; k++) {
      const a = R() * Math.PI * 2, L2 = 2 + R() * 4, p0 = new V(c.x + Math.cos(a) * 0.6, c.y + 0.05, c.z + Math.sin(a) * 0.6), pts = [p0];
      for (let j = 1; j < 5; j++) pts.push(p0.clone().add(new V(Math.cos(a + j * 0.4) * L2 * j / 4, j === 2 || j === 3 ? 0.35 * R() : 0, Math.sin(a + j * 0.3) * L2 * j / 4)));
      geos.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.09 * (1 - k * 0.08), 5, false));
    }
    const roots = new THREE.Mesh(mergeGeometries(geos), new THREE.MeshStandardMaterial({ color: 0x120a0e, roughness: 0.6, emissive: 0x2a0010, emissiveIntensity: 0.6 })); this.dark.add(roots); geos.forEach((x) => x.dispose());
    // 🎈 رماد يطلع لفوق
    const N = 500, pg = new THREE.BufferGeometry(); this.ash = new Float32Array(N * 3); pg.setAttribute('position', new THREE.BufferAttribute(this.ash, 3));
    this.ashPts = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xff8aa0, size: 0.09, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending })); this.ashPts.frustumCulled = false; this.dark.add(this.ashPts); this.ashSeed = false;
    // 👻 الهائمون
    this.ghosts = []; for (let i = 0; i < 6; i++) this.ghosts.push(this.makeGhost(i));
    this.sanity = 100; this.cool = 0;
  }
  makeGhost(i) {
    const g = new THREE.Group(), M = new THREE.MeshBasicMaterial({ color: 0x8fb4ff, transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 1.5, 4, 10), M); body.position.y = 1.15; g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), M); head.position.y = 2.1; g.add(head);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.9, 10, 1, true), M); tail.position.y = 0.3; tail.rotation.x = Math.PI; g.add(tail);
    for (const s of [-1, 1]) { const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.8, 3, 6), M); arm.position.set(s * 0.34, 1.35, 0.1); arm.rotation.z = s * 0.25; arm.rotation.x = -0.4; g.add(arm); }
    const hole = new THREE.MeshBasicMaterial({ color: 0x000000 }); for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 5), hole); e.position.set(s * 0.07, 2.12, 0.17); g.add(e); } // بدون عيون — بس فراغ
    this.dark.add(g); return { g, M, pos: new V(), tgt: new V(), st: 'wander', t: Math.random() * 10, i, place: true };
  }
  // 🧍 الهائمون الواقعيين: ينحمّلون أول مرة تدخل الجانب الآخر بس (عشان ما يثقلون السفينة)
  dressGhosts() {
    if (this._dressing) return; this._dressing = true; const ghosts = this.ghosts;
    ghosts.forEach((gh, i) => loadLook(['navy', 'woman', 'olive'][i % 3]).then((kit) => {
      if (this.ghosts !== ghosts || gh.real) return; const R = ghostModel(kit, [0x6d9bff, 0x8f88ff, 0x5cc8ff][i % 3]);
      gh.g.children.forEach((c) => (c.visible = false)); gh.g.add(R.wrap); gh.real = R; }).catch((err) => console.warn('ghost', err)));
  }
  clear() { if (this.on) this.exit(true); if (this.group) this.group.removeFromParent(); this.group = null; this._dressing = false; this.rifts = []; this.mems = []; this.ghosts = []; this.on = false; }
  nearRift(p) { return (this.rifts || []).find((r) => Math.hypot(r.pos.x - p.x, r.pos.z - p.z) < 1.8 && Math.abs(r.pos.y - p.y) < 1.5); }
  tryRift(P) { const r = this.nearRift(P.pos); if (!r || this.cool > 0) return false; this.on ? this.exit() : this.enter(); this.cool = 1.2; return true; }
  /* ---------- الانتقال ---------- */
  enter() {
    this.dressGhosts();
    const G = this.g; this.on = true; this.sanity = 100; this.dark.visible = true; G.enemies.frozen = true; for (const e of G.enemies.list) e.m.g.visible = false;
    for (const gh of this.ghosts) gh.place = true;
    G.setOther(true); G.flashScreen && G.flashScreen('#3b0a5a'); G.sfx.amb && G.sfx.amb('scary', 0.5); G.sfx.tone && (G.sfx.tone(80, 40, 1.2, 'sine', 0.3), G.sfx.tone(160, 60, 0.8, 'sawtooth', 0.08));
    if (!this.L._osTip) { this.L._osTip = true; G.say('🌀 دخلت «الجانب الآخر»… نفس السفينة، بس غرقانة. «الهائمون» يسمعون الركض — امشِ ببطء أو انبطح. دوّر شظايا الذاكرة 🔴 قبل ما يخلص ثباتك 🧠'); }
    else G.say('🌀 الجانب الآخر… الثبات ' + Math.round(this.sanity) + '٪');
  }
  exit(silent) {
    const G = this.g; this.on = false; if (this.dark) this.dark.visible = false; G.enemies.frozen = false; for (const e of G.enemies.list) if (!e.hidden) e.m.g.visible = true;
    G.setOther(false); if (!silent) { G.flashScreen && G.flashScreen('#e9d5ff'); G.say('🌀 رجعت للسفينة… الساعة ٣:١٧ بالضبط'); }
    const el = document.getElementById('sanity'); if (el) el.classList.remove('on');
  }
  /* ---------- كل إطار ---------- */
  update(dt, P) {
    if (!this.group) return; const t = performance.now() / 1000; this.cool = Math.max(0, this.cool - dt);
    for (const r of this.rifts) { const a = r.tear.geometry.attributes.position; for (let k = 0; k < a.count; k++) { const y = r.base[k * 3 + 1]; a.array[k * 3] = r.base[k * 3] * (0.7 + 0.35 * Math.sin(t * 3 + y * 3 + r.i)) ; } a.needsUpdate = true; r.core.scale.x = 0.7 + 0.4 * Math.sin(t * 7 + r.i); r.r.rotation.y = t * 0.3; }
    if (!this.on) return;
    const el = document.getElementById('sanity');
    // 🧠 الثبات
    this.sanity -= dt * 1.4 * ((this.g.mods && this.g.mods.sanity) || 1); if (el) { el.classList.add('on'); el.innerHTML = `🧠 الثبات <i style="--w:${Math.max(0, this.sanity) | 0}%"></i>`; }
    if (this.sanity <= 0) { this.g.say('😵 ثباتك خلص… السفينة سحبتك لعالمك غصب'); P.damage && P.damage(1, P.pos.clone().add(new V(0.1, 0, 0))); return this.exit(true); }
    // 🧩 الشظايا
    for (const m of this.mems) { if (m.got) continue; m.m.rotation.y += dt * 2; m.m.position.y += Math.sin(t * 2 + m.i) * 0.004;
      if (m.m.position.distanceTo(P.pos.clone().add(new V(0, 1, 0))) < 1.3) { m.got = true; m.m.visible = false; this.save.memories.push(m.i); this.g.persist && this.g.persist(); this.sanity = Math.min(100, this.sanity + 25);
        const n = this.save.memories.length; this.g.sfx.S && this.g.sfx.S('dg_power_up_11', 0.5, { rate: 1.3 }); this.g.say(`🧩 شظية ذاكرة (${n}/6): «${LORE[m.i]}»`);
        if (n === 6) setTimeout(() => { this.g.say('🕒 جمعت كل الذكريات! الحقيقة: الشق ما ينقفل… لأنه هو السفينة نفسها. (+٢٠٠ 🪙)'); this.g.addCoins && this.g.addCoins(200, P.pos); }, 3500); } }
    // 🎈 الرماد
    const a = this.ash, c = P.pos; for (let i = 0; i < a.length; i += 3) { if (!this.ashSeed || a[i + 1] > c.y + 10 || Math.abs(a[i] - c.x) > 18 || Math.abs(a[i + 2] - c.z) > 18) { a[i] = c.x + (Math.random() - 0.5) * 36; a[i + 1] = c.y - 1 + Math.random() * 3; a[i + 2] = c.z + (Math.random() - 0.5) * 36; } a[i + 1] += (0.4 + (i % 7) * 0.05) * dt; a[i] += Math.sin(t + i) * 0.2 * dt; }
    this.ashSeed = true; this.ashPts.geometry.attributes.position.needsUpdate = true;
    // 👻 الهائمون: يتجولون حولك، الركض/الضجيج يجذبهم، والانبطاح والسكون يخفيك
    const noise = this.g.noiseLv ? this.g.noiseLv() : 0, still = Math.hypot(P.vel.x, P.vel.z) < 0.4; let nearest = 99;
    for (const gh of this.ghosts) {
      if (gh.place) { gh.place = false; const a2 = Math.random() * Math.PI * 2, r = 14 + Math.random() * 12; gh.pos.set(c.x + Math.cos(a2) * r, c.y, c.z + Math.sin(a2) * r); gh.st = 'wander'; gh.tgt.copy(gh.pos); }
      gh.t += dt; const d = Math.hypot(c.x - gh.pos.x, c.z - gh.pos.z); nearest = Math.min(nearest, d);
      const hears = noise > 1.5 && d < 6 + noise * 1.6, sees = d < 4 && !(P.prone && still);
      if ((hears || sees) && gh.st !== 'chase') { gh.st = 'chase'; this.g.sfx.tone && this.g.sfx.tone(220, 110, 0.6, 'sine', 0.12); }
      if (gh.st === 'chase' && d > 18) gh.st = 'wander';
      if (gh.st === 'wander' && (gh.pos.distanceTo(gh.tgt) < 1 || gh.t > 6)) { gh.t = 0; const a2 = Math.random() * Math.PI * 2, r = 6 + Math.random() * 14; gh.tgt.set(c.x + Math.cos(a2) * r, c.y, c.z + Math.sin(a2) * r); }
      const to = gh.st === 'chase' ? c : gh.tgt, vx = to.x - gh.pos.x, vz = to.z - gh.pos.z, vl = Math.hypot(vx, vz) || 1, sp = gh.st === 'chase' ? 3.3 : 1.3;
      gh.pos.x += vx / vl * sp * dt; gh.pos.z += vz / vl * sp * dt; gh.pos.y += (c.y - gh.pos.y) * dt * 2;
      gh.g.position.set(gh.pos.x, gh.pos.y + Math.sin(t * 2 + gh.i) * 0.15, gh.pos.z); gh.g.rotation.y = Math.atan2(vx, vz); gh.M.opacity = 0.22 + 0.15 * Math.sin(t * 5 + gh.i) + (gh.st === 'chase' ? 0.15 : 0);
      if (gh.real) { const R = gh.real; gh.g.position.y = gh.pos.y + 0.12 + Math.sin(t * 1.3 + gh.i) * 0.06; R.play(gh.st === 'chase' ? 'Push_Loop' : 'Walk_Loop', gh.st === 'chase' ? 1.15 : 0.75);
        const op = 0.34 + 0.12 * Math.sin(t * 4 + gh.i * 2) + (gh.st === 'chase' ? 0.14 : 0); for (const m of R.mats) m.opacity = op; R.mixer.update(dt); }
      if (d < 1.1) { this.sanity -= 32 * ((this.g.mods && this.g.mods.sanity) || 1); gh.place = true; this.g.shake(0.5); this.g.flashScreen && this.g.flashScreen('#000000'); this.g.sfx.tone && this.g.sfx.tone(90, 30, 0.8, 'sawtooth', 0.2); this.g.say('👻 هائم لمسك! ثباتك ينهار'); }
    }
    // ❤️ نبض القلب لما يقربون
    if (nearest < 9 && (this._beat = (this._beat || 0) - dt) <= 0) { this._beat = 0.35 + nearest / 12; this.g.sfx.tone && this.g.sfx.tone(60, 40, 0.12, 'sine', 0.25); }
  }
}
