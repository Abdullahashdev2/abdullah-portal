// 🚩 القواعد والمعنويات (المرحلة ١ من الخطة / ٤ من خطة الساموراي)
// كل قاعدة دائرة لها راية بلون صاحبها. قاعدة العدو: اقتل عدد داخلها → يطلع حارس البوابة (ذهبي) → اهزمه → صارت لنا.
// القاعدة تولّد جنود لجيشها. والعدو يهجم على قواعدنا: إذا جنوده سيطروا عليها ١٥ ثانية بدون ما تدافع، تسقط.
import * as THREE from 'three';
const V = THREE.Vector3;
const COL = [0x2563eb, 0xdc2626];

export class Bases {
  constructor(G, scene) { this.g = G; this.scene = scene; this.list = []; this.group = null; this.el = null; }
  setup(defs, crowd, el) {
    this.clear(); this.crowd = crowd; this.el = el; this.group = new THREE.Group(); this.group.userData.dyn = true; this.scene.add(this.group);
    this.morale = crowd.morale = [50, 50]; this.t = 0; this.assaultT = 70;
    this.list = defs.map((d, i) => {
      const g = new THREE.Group(); g.position.set(d.x, 0, d.z); this.group.add(g);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 7, 6), new THREE.MeshStandardMaterial({ color: 0x5b3a22 })); pole.position.y = 3.5; g.add(pole);
      const clothM = new THREE.MeshStandardMaterial({ color: COL[d.team], side: THREE.DoubleSide, roughness: 0.8, emissive: COL[d.team], emissiveIntensity: 0.25 });
      const cloth = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.4, 6, 1), clothM); cloth.position.set(1.15, 6.2, 0); g.add(cloth);
      const ring = new THREE.Mesh(new THREE.RingGeometry(d.r - 0.35, d.r, 48), new THREE.MeshBasicMaterial({ color: COL[d.team], transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; g.add(ring);
      return { ...d, i, team: d.team, kills: 0, need: d.need || 8, keeper: -1, press: 0, g, cloth, clothM, ring, base: cloth.geometry.attributes.position.array.slice() };
    });
    crowd.bases = this.list; crowd.onKeeperDown = (b) => this.captured(b);
    this.syncCamps(); this.hud();
  }
  clear() { if (this.group) this.group.removeFromParent(); this.group = null; this.list = []; }
  name(b) { return b.name || 'القاعدة'; }
  syncCamps() { const C = this.crowd; C.camps = C.baseCamps.concat(this.list.map((b) => ({ x: b.x, z: b.z, r: 7, team: b.team }))); }
  setTeam(b, team) { b.team = team; b.kills = 0; b.press = 0; b.clothM.color.setHex(COL[team]); b.clothM.emissive.setHex(COL[team]); b.ring.material.color.setHex(COL[team]); this.syncCamps(); }
  addMorale(t, v) { this.morale[t] = Math.max(0, Math.min(100, this.morale[t] + v)); }
  /* ---------- أحداث ---------- */
  onKO(x, z) { // قتيل عدو: إذا داخل قاعدة عدو تعدّ للاستيلاء
    for (const b of this.list) if (b.team === 1 && b.keeper < 0 && Math.hypot(x - b.x, z - b.z) < b.r + 2) {
      b.kills++; if (b.kills >= b.need) { b.keeper = this.crowd.spawnKeeper(b.i, b.x, b.z); this.g.say('🛡️ حارس بوابة ' + this.name(b) + ' طلع! اهزمه وتصير القاعدة لنا'); this.g.sfx.S && this.g.sfx.S('dg_power_up_11', 0.5, { rate: 0.6 }); }
    }
    if (this.crowd.ko > 0 && this.crowd.ko % 50 === 0 && this._lastKo !== this.crowd.ko) { this._lastKo = this.crowd.ko; this.addMorale(0, 3); this.addMorale(1, -3); }
  }
  captured(i) {
    const b = this.list[i]; if (!b || b.team === 0) return; b.keeper = -1; this.setTeam(b, 0);
    this.addMorale(0, 12); this.addMorale(1, -14); this.g.shake(0.4); this.g.sfx.win && this.g.sfx.win();
    this.g.fx.emit(new V(b.x, 4, b.z), { color: 0x60a5fa, count: 80, speed: 8, up: 6, life: 1, size: 0.5, grav: 3 });
    const left = this.list.filter((x) => x.team === 1).length;
    this.g.say(left ? '🚩 احتللنا ' + this.name(b) + '! معنويات جيشنا ترتفع — باقي ' + left + ' قواعد للعدو' : '🏯 احتللنا كل قواعد العدو! جيشهم ينهار… الطريق للقلعة مفتوح');
    this.hud();
  }
  lost(b) { this.setTeam(b, 1); this.addMorale(0, -12); this.addMorale(1, 10); this.g.say('⚠️ سقطت ' + this.name(b) + ' بيد العدو! ارجع استعدها'); this.g.shake(0.3); this.hud(); }
  /* ---------- كل إطار ---------- */
  update(dt, pl) {
    if (!this.list.length) return; this.t += dt; const C = this.crowd;
    // رفرفة الرايات
    for (const b of this.list) { const a = b.cloth.geometry.attributes.position; for (let k = 0; k < a.count; k++) { const x = b.base[k * 3]; a.array[k * 3 + 2] = Math.sin(this.t * 4 + x * 2.2 + b.i) * 0.12 * ((x + 1.1) / 2.2); } a.needsUpdate = true; b.ring.material.opacity = 0.25 + (b.press > 0 ? 0.35 * Math.abs(Math.sin(this.t * 6)) : 0); }
    // 🔥 هجوم مضاد: كل فترة العدو يرسل جنود لأضعف قاعدة لنا
    if (this.attacked && this.assaultT < 15) { C.goals[1] = { x: 0, z: -125 }; this.attacked = null; } // انتهت الموجة
    if ((this.assaultT -= dt) <= 0) {
      this.assaultT = 55 + Math.random() * 30; const ours = this.list.filter((b) => b.team === 0);
      if (ours.length && this.morale[1] > 15) { const tgt = ours[Math.floor(Math.random() * ours.length)]; C.goals[1] = { x: tgt.x, z: tgt.z }; this.attacked = tgt; this.g.say('⚠️ العدو يهجم على ' + this.name(tgt) + '! دافع عنها'); }
    }
    // السيطرة: عدّ الجنود داخل كل قاعدة لنا
    if (Math.floor(this.t * 4) !== Math.floor((this.t - dt) * 4)) for (const b of this.list) {
      if (b.team !== 0) continue; let en = 0, al = 0;
      for (let i = 0; i < C.n; i++) { if (!C.alive(i)) continue; if (Math.hypot(C.x[i] - b.x, C.z[i] - b.z) < b.r) { if (C.team[i]) en++; else al++; } }
      const me = Math.hypot(pl.pos.x - b.x, pl.pos.z - b.z) < b.r;
      if (en >= 4 && en > al * 2 && !me) { b.press += 0.25; if (b.press >= 15) { b.press = 0; this.lost(b); C.goals[1] = { x: 0, z: -125 }; } }
      else b.press = Math.max(0, b.press - 0.5);
    }
    // المعنويات تتوازن ببطء + تأثيرها
    this.morale[0] += (50 + this.list.filter((b) => b.team === 0).length * 5 - 15 - this.morale[0]) * dt * 0.01;
    this.morale[1] += (50 + this.list.filter((b) => b.team === 1).length * 5 - 15 - this.morale[1]) * dt * 0.01;
    if ((this._hudT = (this._hudT || 0) - dt) <= 0) { this._hudT = 0.4; this.hud(); }
  }
  hud() {
    const el = this.el; if (!el) return; const m = this.morale, ours = this.list.filter((b) => b.team === 0).length, press = this.list.find((b) => b.team === 0 && b.press > 0);
    const h = `<div class="mrow"><span>🟦</span><i style="--w:${m[0] | 0}%;--c:#3b82f6"></i></div><div class="mrow"><span>🟥</span><i style="--w:${m[1] | 0}%;--c:#ef4444"></i></div><div class="mb">🚩 ${ours}/${this.list.length}${press ? ' • ⚠️ ' + this.name(press) + ' ' + Math.ceil(15 - press.press) + 'ث' : ''}${m[1] < 25 ? ' • 🏳️ العدو منهار' : ''}</div>`;
    if (h !== this._last) { this._last = h; el.innerHTML = h; }
  }
}
