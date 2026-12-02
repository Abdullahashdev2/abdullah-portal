// 👺 القادة (المرحلة ٣ من الخطة / ٥ من خطة الساموراي): ٣ قادة أعداء بأساليب مختلفة + قائد حليف لازم تحميه.
// كلهم وحدات داخل نظام الحشد (رسم جماعي = خفيف)، بس لهم صحة كبيرة وحركات خاصة وبطاقة ظهور.
import * as THREE from 'three';
const V = THREE.Vector3;
export const OFFICERS = {
  kagero: { name: 'كاغيرو', icon: '🟣', title: 'حامل الرمح', line: 'رمحي ما يخطي… تعال!', hp: 34, sc: 1.25, col: [0x6d28d9, 0x2e1065, 0xa78bfa], tip: 'يصد الضربات الخفيفة — اكسر دفاعه بالضربة القوية' },
  oni: { name: 'أوني-ماسا', icon: '🔴', title: 'العملاق', line: 'من يجرؤ على مواجهتي؟!', hp: 60, sc: 1.95, col: [0x7f1d1d, 0x111827, 0xef4444], tip: 'ضرباته الأرضية تطيّرك — ابعد لما يرفع هراوته، واضربه بعدها' },
  sakura: { name: 'ساكورا-هي', icon: '🌸', title: 'الرامية', line: 'سهامي أسرع من رجولك!', hp: 24, sc: 1.1, col: [0xdb2777, 0x500724, 0xf9a8d4], tip: 'ترمي من بعيد وتهرب — اركض لها بسرعة وحاصرها' },
  shige: { name: 'شيغيتورا', icon: '🟦', title: 'قائد جيشنا', line: 'إذا سقطت… سقط الجيش. احمِني!', hp: 46, sc: 1.3, col: [0x1d4ed8, 0x0c1a4a, 0xffd166] },
};

export class Officers {
  constructor(G, scene) { this.g = G; this.scene = scene; this.list = []; this.arrows = []; this.group = null; }
  setup(crowd, ui) {
    this.clear(); this.crowd = crowd; this.ui = ui; this.t = 0; this.over = false; this.group = new THREE.Group(); this.group.userData.dyn = true; this.scene.add(this.group);
    crowd.onOfficerHit = (i, heavy) => this.onHit(i, heavy); crowd.onOfficerDown = (i) => this.down(i);
    this.plan = [{ k: 'shige', at: 0.1 }, { k: 'kagero', at: 35 }, { k: 'oni', at: -1, afterCaps: 1 }, { k: 'sakura', at: 170 }];
    this.hud();
  }
  clear() { if (this.group) this.group.removeFromParent(); this.group = null; this.list = []; this.arrows = []; this.over = false; if (this.ui) this.ui.classList.remove('on'); }
  spawn(k) {
    const C = this.crowd, D = OFFICERS[k], ally = k === 'shige', pos = ally ? [0, -95] : k === 'kagero' ? [0, 40] : k === 'oni' ? [0, 70] : [40, 30];
    let i = -1, far = -1; for (let j = 0; j < C.n; j++) { if (C.team[j] !== (ally ? 0 : 1) || C.role[j]) continue; const d = C.alive(j) ? Math.hypot(C.x[j] - pos[0], C.z[j] - pos[1]) : 1e6; if (d > far) { far = d; i = j; } }
    if (i < 0) return; C.st[i] = 0; C.t[i] = 0; C.x[i] = pos[0]; C.z[i] = pos[1]; C.y[i] = 0; C.hp[i] = D.hp; C.role[i] = ally ? 3 : 2; C.sc[i] = D.sc; C.tgt[i] = -1; C.cd[i] = 2;
    const c = C._c; c.setHex(D.col[0]); C.parts.torso.setColorAt(i, c); C.parts.armL.setColorAt(i, c); C.parts.armR.setColorAt(i, c); c.setHex(D.col[1]); C.parts.skirt.setColorAt(i, c); c.setHex(D.col[2]); C.parts.flag.setColorAt(i, c);
    for (const p of ['torso', 'skirt', 'armL', 'armR', 'flag']) C.parts[p].instanceColor.needsUpdate = true;
    const o = { k, i, D, ally, hp0: D.hp, sp: 0, act: 0, cd: 3, x0: pos[0], z0: pos[1] }; this.list.push(o);
    this.card(D, ally); this.g.fx.emit(new V(pos[0], 2, pos[1]), { color: D.col[2], count: 60, speed: 7, up: 5, life: 1, size: 0.45, grav: 2 }); this.g.sfx.S && this.g.sfx.S('dg_power_up_11', 0.6, { rate: 0.5 });
  }
  card(D, ally) {
    const el = document.getElementById('offCard'); if (!el) return;
    el.innerHTML = `<b>${D.icon}</b><div><i>${D.title}${ally ? ' (حليف)' : ''}</i><h4>${D.name}</h4><p>«${D.line}»</p>${D.tip ? '<small>💡 ' + D.tip + '</small>' : ''}</div>`;
    el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); clearTimeout(this._ct); this._ct = setTimeout(() => el.classList.remove('on'), 4200);
    this.g.sfx.speak && this.g.sfx.speak(D.line, { pitch: ally ? 0.9 : 0.7 });
  }
  of(i) { return this.list.find((o) => o.i === i); }
  onHit(i, heavy) { // صد كاغيرو للضربات الخفيفة
    const o = this.of(i); if (!o) return true;
    if (o.k === 'kagero' && !heavy && Math.random() < 0.55) { this.g.fx.emit(new V(this.crowd.x[i], 1.5, this.crowd.z[i]), { color: 0xffffff, count: 14, speed: 6, life: 0.2, size: 0.15 }); this.g.sfx.tone && this.g.sfx.tone(1400, 900, 0.06, 'square', 0.1); if (!this._blockTip) { this._blockTip = true; this.g.say('🛡️ كاغيرو صدّ ضربتك! استخدم الضربة القوية تكسر دفاعه'); } return false; }
    return true;
  }
  down(i) {
    const o = this.of(i); if (!o) return; this.list = this.list.filter((x) => x !== o); const B = this.g.bases;
    if (o.ally) { this.over = true; this.g.say('💀 سقط شيغيتورا قائد جيشنا… خسرنا المعركة. نعيدها؟'); this.g.onBattleLost && this.g.onBattleLost(); return; }
    if (B && B.list.length) { B.addMorale(0, 10); B.addMorale(1, -12); }
    this.g.charge && this.g.charge.addRage(30); this.g.shake(0.5);
    this.g.say('⚔️ هزمت ' + o.D.name + '! معنويات العدو تنكسر'); this.g.sfx.win && this.g.sfx.win();
  }
  /* ---------- كل إطار ---------- */
  update(dt, pl) {
    if (!this.crowd || !this.crowd.on || this.over) return; this.t += dt; const C = this.crowd, B = this.g.bases, caps = B ? B.list.filter((b) => b.team === 0 && b.i >= 3).length : 0;
    for (const p of this.plan) if (!p.done && ((p.at >= 0 && this.t >= p.at) || (p.afterCaps && caps >= p.afterCaps))) { p.done = true; this.spawn(p.k); }
    const px = pl.pos.x, pz = pl.pos.z;
    for (const o of this.list) {
      const i = o.i; if (!C.alive(i)) continue; o.cd -= dt; const dx = px - C.x[i], dz = pz - C.z[i], d = Math.hypot(dx, dz) || 1;
      if (o.ally) { // يمشي ورا خط جيشنا (ما يتقدّم لحاله)
        const gz = Math.min(-20, (B && B.list.filter((b) => b.team === 0).length > 3) ? 20 : -40); const tx = o.x0 * 0, tz = gz; const vx = tx - C.x[i], vz = tz - C.z[i], vl = Math.hypot(vx, vz);
        if (vl > 6 && C.st[i] !== 5) { C.x[i] += vx / vl * 1.6 * dt; C.z[i] += vz / vl * 1.6 * dt; }
        continue;
      }
      if (o.k === 'kagero') { // اندفاع بالرمح
        if (o.act > 0) { o.act -= dt; C.x[i] += o.vx * dt; C.z[i] += o.vz * dt; C.yaw[i] = Math.atan2(o.vx, o.vz); if (!o.hit && Math.hypot(px - C.x[i], pz - C.z[i]) < 1.6) { o.hit = true; pl.damage(1, new V(C.x[i], 0, C.z[i])); } }
        else if (o.cd <= 0 && d < 10 && d > 3) { o.cd = 4 + Math.random() * 2; o.act = 0.45; o.hit = false; o.vx = dx / d * 17; o.vz = dz / d * 17; this.g.fx.emit(new V(C.x[i], 1.2, C.z[i]), { color: 0xa78bfa, count: 20, speed: 4, life: 0.4, size: 0.3 }); }
      } else if (o.k === 'oni') { // ضربة أرضية
        if (o.act > 0) { o.act -= dt; if (o.act <= 0) { const r = 4.5; this.g.fx.emit(new V(C.x[i], 0.3, C.z[i]), { color: 0xff7b3d, count: 90, speed: 12, flat: true, life: 0.6, size: 0.5, grav: 0 }); this.g.shake(0.6); this.g.sfx.slam && this.g.sfx.slam(); if (d < r && pl.state !== 'roll') pl.damage(1, new V(C.x[i], 0, C.z[i])); C.launch = 7; for (let j = 0; j < C.n; j++) if (C.team[j] === 0 && C.alive(j) && Math.hypot(C.x[j] - C.x[i], C.z[j] - C.z[i]) < r) { C.st[j] = 3; C.t[j] = 0; C.vy[j] = 7; C.vx[j] = (C.x[j] - C.x[i]) * 1.5; C.vz[j] = (C.z[j] - C.z[i]) * 1.5; } C.launch = 0; } }
        else if (o.cd <= 0 && d < 6) { o.cd = 5; o.act = 0.9; this.g.say && !this._oniTip && (this._oniTip = true, this.g.say('🔴 أوني-ماسا رفع هراوته! ابعد أو تدحرج')); }
      } else if (o.k === 'sakura') { // ترمي من بعيد وتهرب لو قربت
        if (d < 8) { C.x[i] -= dx / d * 4.2 * dt; C.z[i] -= dz / d * 4.2 * dt; }
        if (o.cd <= 0 && d < 24) { o.cd = 2.7; this.fire(C.x[i], C.z[i], px + (Math.random() - 0.5) * 1.6, pz + (Math.random() - 0.5) * 1.6); }
        C.yaw[i] = Math.atan2(dx, dz);
      }
    }
    // السهام
    for (const a of this.arrows) { a.t += dt; a.m.position.addScaledVector(a.v, dt); if (!a.done && a.m.position.distanceTo(new V(px, pl.pos.y + 1.1, pz)) < 0.75 && pl.state !== 'roll') { a.done = true; pl.damage(1, a.m.position.clone()); } if (a.t > 2) a.done = true; if (a.done) a.m.removeFromParent(); }
    this.arrows = this.arrows.filter((a) => !a.done);
    if ((this._hT = (this._hT || 0) - dt) <= 0) { this._hT = 0.2; this.hud(pl); }
  }
  fire(x, z, px, pz) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.9, 4), new THREE.MeshBasicMaterial({ color: 0xfbcfe8 })); const from = new V(x, 1.5, z), to = new V(px, 1.1, pz), v = to.sub(from).normalize().multiplyScalar(24);
    m.position.copy(from); m.quaternion.setFromUnitVectors(new V(0, 1, 0), v.clone().normalize()); this.group.add(m); this.arrows.push({ m, v, t: 0 }); this.g.sfx.tone && this.g.sfx.tone(900, 500, 0.08, 'triangle', 0.06);
  }
  hud(pl) {
    const el = this.ui; if (!el) return; const C = this.crowd; let best = null, bd = 30;
    for (const o of this.list) { const i = o.i; if (!C.alive(i)) continue; const d = pl ? Math.hypot(pl.pos.x - C.x[i], pl.pos.z - C.z[i]) : 0; if (!o.ally && d < bd) { bd = d; best = o; } }
    const ally = this.list.find((o) => o.ally);
    const row = (o) => `<div class="ob${o.ally ? ' al' : ''}"><span>${o.D.icon} ${o.D.name}</span><i style="--w:${Math.max(0, C.hp[o.i] / o.hp0 * 100) | 0}%"></i></div>`;
    const h = (best ? row(best) : '') + (ally ? row(ally) : ''); el.classList.toggle('on', !!h); if (h !== this._last) { this._last = h; el.innerHTML = h; }
  }
}
