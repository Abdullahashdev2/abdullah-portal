/* 🔭 «علّمني السماء»: تطالع نجمة أو كوكب أو برج ثانية وحدة، ويطلع لك اسمه ومعلومة عنه وتنرسم خطوط برجه.
   يشتغل بالشاشة العادية وبالنظارة (بنفس الطريقة: نص الشاشة هو نظرتك). والجولة تودّيك لأحلى الأشياء الموجودة الحين. */
import * as THREE from 'three';
import { heavenData } from './heavens.js';
import { STARS, PLANETS, DEEP, CONS } from './names.js';

const V3 = THREE.Vector3, RAD = Math.PI / 180, W = 1024, H = 470, AR = (v) => String(v).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]).replace('.', '٫'), _g = new V3(), _q = new V3(), _u = new V3(), _r = new V3(), _m = new THREE.Matrix4(), _i = new THREE.Matrix3();
const PHASES = [[8, 'محاق'], [82, 'هلال أول الشهر'], [98, 'تربيع أول'], [172, 'أحدب يكبر'], [188, 'بدر'], [262, 'أحدب يصغر'], [278, 'تربيع ثاني'], [352, 'هلال آخر الشهر'], [361, 'محاق']];
const LINE_V = 'attribute float ci; uniform mat3 uRot; uniform float uSel, uA; varying float vA; void main(){ vec3 d = uRot * position; float s = 1. - step(.5, abs(ci - uSel)); vA = (.05 + .8 * s) * uA * smoothstep(.0, .09, d.y); gl_Position = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(d * 100., 1.); gl_Position.z = gl_Position.w * .99998; }';
const LINE_F = 'varying float vA; void main(){ gl_FragColor = vec4(vec3(.50, .68, 1.) * vA, 1.);\n#include <colorspace_fragment>\n}';

export class Learn {
  /* o: { H: السماء الحية، scene، ok(dir) → السماء باينة بهذا الاتجاه؟، talk: يقرأ بصوت الجهاز، onPick(item) } */
  constructor(o) { this.o = o; this.H = o.H; this.talk = !!o.talk; this.cur = null; this.want = null; this.t = 0; this.fade = 0; this.hold = 0; this.grp = new THREE.Group(); this.grp.name = 'learn'; }
  async load() {
    const D = await heavenData(), K = D.K, dv = new DataView(D.star.buffer, D.star.byteOffset), at = (i) => new V3(dv.getInt16(i * 8, true), dv.getInt16(i * 8 + 2, true), dv.getInt16(i * 8 + 4, true)).divideScalar(32767), S = D.seg, sp = (i) => new V3(S[i * 3], S[i * 3 + 1], S[i * 3 + 2]).normalize(); if (this.dead) return this;
    const P = [], C = [], L = (this.list = []); this.con = K.con.map((c, ci) => { const pts = []; for (const [s, n] of c.s) for (let i = 0; i < n; i++) { const a = sp(s + i); pts.push(a); if (i) { const b = pts[pts.length - 2], ang = a.angleTo(b), k = ang > 0.03 ? 0.0095 / ang : 0; P.push(...b.clone().lerp(a, k).toArray(), ...a.clone().lerp(b, k).toArray()); C.push(ci, ci); } } return { t: 'con', ci, id: c.id, nm: c.nm, rk: c.r, d: new V3(...c.c).normalize(), pts, fact: CONS[c.id] || '', mag: 2 + c.r * 0.4, lim: 7 }; });
    for (let i = 0; i < K.n; i++) { const s = STARS[D.hip[i]]; if (!s) continue; const d = at(i), mag = D.star[i * 8 + 6] / 28 - 2; let c = null; for (const q of this.con) if (q.pts.some((p) => p.dot(d) > 0.99998)) { if (!c || q.rk < c.rk) c = q; } L.push({ t: 'star', nm: s[0], fact: s[1], d, mag, con: c, lim: mag < 1 ? 2.7 : 1.9 }); }
    for (const q of DEEP) { const a = q.ra * RAD, e = q.de * RAD; L.push({ t: 'deep', k: q.k, nm: q.nm, fact: q.t, d: new V3(Math.cos(a) * Math.cos(e), Math.sin(a) * Math.cos(e), Math.sin(e)), mag: q.k === 'M45' ? 1.6 : q.k === 'GC' ? 3 : 3.6, lim: q.r + 1.1 }); }
    this.sol = this.H.pl.map((p) => ({ t: 'plan', p, nm: PLANETS[p.k] ? PLANETS[p.k][0] : p.nm, fact: PLANETS[p.k] ? PLANETS[p.k][1] : '', d: p.d, mag: 0, lim: 3, sc: 1 })); this.moon = { t: 'moon', nm: 'القمر', fact: '', d: this.H.moon, mag: -10, lim: 3.4, sc: 1 }; this.sun = { t: 'sun', nm: PLANETS.Sun[0], fact: PLANETS.Sun[1], d: this.H.sun, mag: -26, lim: 4, sc: 1 }; this.sol.push(this.moon, this.sun);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('ci', new THREE.Float32BufferAttribute(C, 1)); this.lM = new THREE.ShaderMaterial({ uniforms: { uRot: { value: this.H.eqj }, uSel: { value: -1 }, uA: { value: 0 } }, vertexShader: LINE_V, fragmentShader: LINE_F, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false }); this.lines = new THREE.LineSegments(g, this.lM); this.lines.frustumCulled = false; this.lines.renderOrder = 42;
    this.cv = document.createElement('canvas'); this.cv.width = W; this.cv.height = H; this.x = this.cv.getContext('2d'); this.tx = new THREE.CanvasTexture(this.cv); this.tx.colorSpace = THREE.SRGBColorSpace; this.tx.generateMipmaps = true; this.tx.anisotropy = 4;
    const bm = (o2) => new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false, opacity: 0, ...o2 }); this.lab = new THREE.Mesh(new THREE.PlaneGeometry(1, H / W), bm({ map: this.tx })); this.ring = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 56), bm({ color: 0xffd9a0 }));
    const ar = new THREE.BufferGeometry(); ar.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.07, 0, -0.05, -0.04, 0, 0, -0.015, 0, 0, 0.07, 0, 0, -0.015, 0, 0.05, -0.04, 0], 3)); this.arr = new THREE.Mesh(ar, bm({ color: 0xffd9a0, side: THREE.DoubleSide })); for (const [m, r] of [[this.ring, 90], [this.lab, 91], [this.arr, 92]]) { m.frustumCulled = false; m.renderOrder = r; m.visible = false; this.grp.add(m); }
    this.grp.add(this.lines); this.o.scene.add(this.grp); this.ready = true; return this;
  }
  seen(q) { const H0 = this.H; if (q.t === 'sun') return H0.sunEl > -0.6; if (q.t === 'moon') return H0.moonEl > 1; if (q.t === 'plan') return q.p.el > 2 && q.p.mag < H0.lim; return q.mag < H0.lim - (q.t === 'con' ? 1 : 0); }
  /* اتجاه الشي بالمشهد */
  dirOf(q, o) { o.copy(q.d); return q.sc ? o : o.applyMatrix3(this.H.eqj); }
  /* أقرب شي لنظرتك (اتجاه بالمشهد) */
  find(g, tap) {
    if (this.o.ok && !this.o.ok(g)) return null; const k = tap ? 1.6 : 1; let b = null, bs = 1; for (const q of this.sol) { if (!this.seen(q)) continue; const a = Math.acos(Math.min(1, g.dot(q.d))) / RAD, s = a / (q.lim * k * (q === this.cur ? 1.5 : 1)); if (s < bs) { bs = s; b = q; } } if (g.y < 0.05) return b;
    _i.copy(this.H.eqj).transpose(); _g.copy(g).applyMatrix3(_i); for (const q of this.list) { if (!this.seen(q)) continue; const c = _g.dot(q.d); if (c < 0.99) continue; const a = Math.acos(Math.min(1, c)) / RAD, s = a / (q.lim * k * (q === this.cur ? 1.5 : 1)); if (s < bs) { bs = s; b = q; } }
    if (b) return b; bs = 1; for (const q of this.con) { if (q.rk > 2 || !this.seen(q)) continue; const c = _g.dot(q.d); if (c < 0.82) continue; let m = (Math.acos(Math.min(1, c)) / RAD) / 6; for (const p of q.pts) { const e = _g.dot(p); if (e > 0.9976) m = Math.min(m, Math.acos(Math.min(1, e)) / RAD / 4); } m *= q === this.cur ? 0.7 : 0.8 + q.rk * 0.2; if (m < bs) { bs = m; b = q; } } return b;
  }
  show(q) {
    if (q === this.cur) return; this.cur = q; this.t = 0; if (!q) { this.lM.uniforms.uSel.value = -1; this.hush(); return; } const c = q.t === 'con' ? q : q.con; this.lM.uniforms.uSel.value = c ? c.ci : -1; let sub = '', f = q.fact; const H0 = this.H;
    if (q.t === 'star') sub = c ? 'نجمة من ' + c.nm : 'نجمة'; else if (q.t === 'con') sub = 'مجموعة نجوم'; else if (q.t === 'deep') sub = q.k === 'M31' ? 'مجرة' : q.k === 'M42' ? 'سديم' : q.k === 'GC' ? 'بالرامي' : 'عنقود نجوم'; else if (q.t === 'plan') sub = 'كوكب · يبعد الحين ' + AR(Math.round(q.p.dist * 149.6)) + ' مليون كم';
    else if (q.t === 'moon') { const nm = PHASES.find((p) => H0.phase < p[0])[1]; sub = nm + ' · مضوي منه ' + AR(Math.round(H0.moonF * 100)) + '٪'; f = H0.phase > 165 && H0.phase < 195 ? 'البقع الغامقة سهول من حمم باردة قديمة، وسمّوها بحور. والليلة نوره يغطي على النجوم.' : 'النور اللي عليه نور الشمس. وكل يوم يتأخر طلوعه حول 50 دقيقة.'; } else sub = 'نجمتنا';
    this.draw(q.nm, sub, AR(f)); if (this.talk) this.say(q.nm + '. ' + sub.replace(/·/g, '،') + '. ' + f); if (this.o.onPick) this.o.onPick(q);
  }
  draw(a, b, c) {
    const x = this.x, F = '"IBM Plex Sans Arabic",system-ui,"Segoe UI",Tahoma,sans-serif'; x.clearRect(0, 0, W, H); x.direction = 'rtl'; x.textAlign = 'right'; const L = []; x.font = '500 46px ' + F; let ln = ''; for (const w of (c || '').split(' ')) { const t = ln ? ln + ' ' + w : w; if (x.measureText(t).width > W - 110 && ln) { L.push(ln); ln = w; } else ln = t; } if (ln) L.push(ln); const n = Math.min(4, L.length), h = 176 + n * 64 + (n ? 26 : 0), y = H - h;
    x.fillStyle = 'rgba(7,11,24,.86)'; x.strokeStyle = 'rgba(255,217,160,.5)'; x.lineWidth = 3; x.beginPath(); x.roundRect(4, y + 4, W - 8, h - 8, 40); x.fill(); x.stroke(); let s = 78; x.font = '800 ' + s + 'px ' + F; while (x.measureText(a).width > W - 110 && s > 40) x.font = '800 ' + (s -= 4) + 'px ' + F; x.fillStyle = '#fff'; x.fillText(a, W - 54, y + 92); x.font = '600 42px ' + F; x.fillStyle = '#ffd9a0'; x.fillText(b, W - 54, y + 152); x.font = '500 46px ' + F; x.fillStyle = '#dfe6f7'; for (let i = 0; i < n; i++) x.fillText(L[i], W - 54, y + 224 + i * 64); this.tx.needsUpdate = true;
  }
  say(t) { try { const S = window.speechSynthesis; if (!S) return; S.cancel(); const u = new SpeechSynthesisUtterance(t), v = S.getVoices().find((q) => /^ar/i.test(q.lang)); u.lang = v ? v.lang : 'ar-SA'; if (v) u.voice = v; u.rate = 0.92; S.speak(u); } catch (e) { /* */ } }
  hush() { try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) { /* */ } }
  /* ===== الجولة ===== */
  tour(on, g) {
    if (!on) { this.tr = null; return 0; } const A = []; for (const q of [...this.sol, ...this.list, ...this.con]) { if (q.t === 'sun' || !this.seen(q) || (q.t === 'star' && q.mag > 1.7) || (q.t === 'con' && (q.rk > 1 || !q.fact || this.list.some((s) => s.con === q && s.mag < 1.3 && this.dirOf(s, _q).y > 0.2)))) continue; this.dirOf(q, _q); if (_q.y < 0.17 || _q.y > 0.96 || (this.o.ok && !this.o.ok(_q))) continue; A.push({ q, d: _q.clone(), w: q.t === 'moon' ? -3 : q.t === 'plan' ? -2 : q.t === 'deep' ? 0.2 : q.mag }); }
    A.sort((a, b) => a.w - b.w); const B = A.slice(0, 14), O = []; let p = g ? g.clone() : new V3(0, 0.3, -1).normalize(); while (B.length) { let k = 0, m = -2; B.forEach((b, i) => { const c = b.d.dot(p); if (c > m) { m = c; k = i; } }); p = B[k].d; O.push(B.splice(k, 1)[0].q); } if (!O.length) return 0; this.tr = { O, i: 0, t: 0, in: 0 }; this.show(null); return O.length;
  }
  skip(d = 1) { const T = this.tr; if (!T) return false; T.i += d; T.t = T.in = 0; if (T.i < 0) T.i = 0; if (T.i >= T.O.length) { this.tr = null; if (this.o.onEnd) this.o.onEnd(); } return true; }
  /* وين الجولة تبغاك تطالع (اتجاه بالمشهد) */
  aim(o) { const T = this.tr; if (!T) return null; return this.dirOf(T.O[T.i], o); }
  /* كل فريم: cam كاميرا العين (أو كاميرا الرأس)، vr بالنظارة */
  update(dt, cam, vr) {
    if (!this.ready) return; const g = cam.getWorldDirection(_r), e = 1 - Math.exp(-dt * 5), A = this.lM.uniforms.uA; A.value += ((this.H.sunEl < -6 ? 1 : 0) * (this.H.lim > 2 ? 1 : 0.5) - A.value) * e; const T = this.tr; this.hold -= dt;
    if (T) { T.t += dt; const q = T.O[T.i]; this.dirOf(q, _q); const a = Math.acos(Math.min(1, g.dot(_q))) / RAD; if (a < 9) { this.show(q); T.in += dt; } else if (this.cur && this.cur !== q) this.show(null); if (T.in > 6.5 + (q.fact || '').length * 0.055 || (T.t > 45 && a > 9)) this.skip(1); }
    else if (this.hold <= 0) { const q = this.find(g); if (q !== this.want) { this.want = q; this.wt = 0; } this.wt += dt; if (q !== this.cur && this.wt > (q ? (q.t === 'con' ? 1.1 : 0.7) : 1.6)) this.show(q); }
    const L = this.lab, R = this.ring, q = this.cur || (this.want && this.wt > 0.15 ? this.want : null); this.t += dt; this.fade += ((this.cur ? 1 : 0) - this.fade) * (1 - Math.exp(-dt * 7)); L.visible = this.fade > 0.02; R.visible = !!q && q.t !== 'con';
    if (this.cur) this.last = this.cur; const c = cam.getWorldPosition(this._c || (this._c = new V3()));
    if (L.visible && this.last) { this.dirOf(this.last, _q); const asp = vr ? 1 : cam.aspect || 1, vf = (cam.fov || 80) * RAD, hf = 2 * Math.atan(Math.tan(vf / 2) * asp), wd = vr ? 0.7 : Math.min(hf * 0.86, Math.max(0.5, vf * 0.62)), D = vr ? 9 : 5, s = 2 * D * Math.tan(wd / 2); _u.crossVectors(_q, this._y || (this._y = new V3(0, 1, 0))); if (_u.lengthSq() < 1e-4) _u.set(1, 0, 0); _u.normalize(); const up = vr ? _u.cross(_q).normalize() : _u.set(0, 1, 0).applyQuaternion(cam.quaternion), hh = (s * H) / W; L.position.copy(c).addScaledVector(_q, D).addScaledVector(up, hh * 0.5 + D * (this.last.t === 'con' ? 0.05 : 0.055)); L.scale.set(s, s, 1); if (vr) { _m.lookAt(c, L.position, up); L.quaternion.setFromRotationMatrix(_m); } else L.quaternion.copy(cam.quaternion); L.material.opacity = this.fade; }
    if (R.visible) { this.dirOf(q, _q); const k = q === this.cur ? 1 : Math.min(1, this.wt / 0.7), r = (q.t === 'deep' ? q.lim : q.t === 'moon' || q.t === 'sun' ? 1.1 : 0.62) * (2.1 - 1.1 * k) * 20 * RAD; R.position.copy(c).addScaledVector(_q, 20); R.scale.set(r, r, 1); R.lookAt(c); R.material.opacity = 0.75 * k; }
    /* سهم الجولة بالنظارة: يأشّر وين تلف رأسك */
    const M = this.arr; M.visible = false; if (T && vr) { this.dirOf(T.O[T.i], _q); const dt2 = g.dot(_q); if (dt2 < 0.985) { _u.copy(_q).addScaledVector(g, -dt2); if (_u.lengthSq() < 1e-5) _u.set(1, 0, 0); _u.normalize(); M.visible = true; M.material.opacity = 0.95; M.position.copy(c).addScaledVector(g, 2.4).addScaledVector(_u, 0.42 + 0.03 * Math.sin(this.t * 4)); const z = _g.copy(g).negate(), xa = (this._xa || (this._xa = new V3())).crossVectors(_u, z).normalize(); _m.makeBasis(xa, _u, z); M.quaternion.setFromRotationMatrix(_m); M.scale.setScalar(2); } }
  }
  /* لمسة على السماء بالشاشة العادية */
  tap(d) { if (!this.ready) return false; const q = this.find(d, true); if (!q) return false; this.tr = null; this.show(q); this.hold = 5; return true; }
  dispose() { this.dead = true; this.hush(); this.grp.removeFromParent(); if (!this.ready) return; for (const m of [this.lines, this.lab, this.ring, this.arr]) { m.geometry.dispose(); m.material.dispose(); } this.tx.dispose(); }
}
