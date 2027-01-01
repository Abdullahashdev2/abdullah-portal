/* سماء المساحة: غروب وشروق بوقتهم الحقيقي، نجوم الليلة، ووضع «نتأمّل السماء» (أسماء النجوم والجولة). والاثنين يشوفون نفس السماء بنفس اللحظة */
import * as THREE from 'three';
import { CITIES, cityOf, cityNow } from '../shared/heavens/names.js';

export const SKY = { auto: ['🕰️', 'السماء الحين'], set: ['🌇', 'الغروب الحقيقي'], stars: ['✨', 'نجوم الليلة'], rise: ['🌄', 'الشروق الحقيقي'], day: ['☀️', 'العصر'] };
export const SKY_K = Object.keys(SKY); const OLD = { sunset: 'set', night: 'stars' }, BACK = { set: 'sunset', rise: 'sunset', stars: 'night' };
export const skyKey = (k) => (typeof k !== 'string' ? 'auto' : SKY[k] ? k : OLD[k] || 'auto'), skyOld = (k) => BACK[k] || k;
const V3 = THREE.Vector3, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), AR = (v) => String(v).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]), wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a)), _d = new V3(), _p = new V3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ');
/* مكان ووقت جايين من الطرف الثاني: أرقام بحدودها أو ولا شي */
export const cleanSky = (x) => { if (!x || typeof x !== 'object') return null; const c = x.c; if (!Array.isArray(c) || c.length !== 2 || !c.every(Number.isFinite) || Math.abs(c[0]) > 66 || Math.abs(c[1]) > 180) return null; return { c: [c[0], c[1]], o: Number.isFinite(x.o) && Math.abs(x.o) < 36 * 36e5 ? x.o : null }; };

export class LoungeSky {
  constructor(L) { this.L = L; this.on = false; this.lr = null; this.w = 0; this.yaw = 0; this.pit = 0.5; this.idle = 9; const k = L.S.cty; this.city = cityOf(k) ? k : cityNow(); this.home(); }
  home() { const c = cityOf(this.city); this.L.venue.loc = [c[2], c[3]]; }
  get H() { const v = this.L.venue.villa; return v && v.live ? v.H : null; }
  /* اسم المدينة: لو السماء سماء شريكك، نلقى أقرب مدينة */
  get nm() { const l = this.L.venue.loc, c = CITIES.find((q) => Math.abs(q[2] - l[0]) < 0.3 && Math.abs(q[3] - l[1]) < 0.3); return c ? c[1] : 'شريكك'; }
  state() { const V = this.L.venue; return { c: V.loc, o: V.off }; }
  take(x, old) { const s = cleanSky(x), V = this.L.venue; if (s) { V.loc = s.c; V.off = old ? s.o : null; } }
  next(d) { const i = Math.max(0, CITIES.findIndex((c) => c[0] === this.city)); this.city = CITIES[(i + d + CITIES.length) % CITIES.length][0]; this.home(); this.L.S.cty = this.city; this.L.persist(); if (this.L._plPaint) this.L._plPaint(); clearTimeout(this._cT); this._cT = setTimeout(() => this.L.alive && this.L.setTime(this.L.venue.tm), 1200); }
  line() { const H = this.H; if (!H) return ''; const n = Math.round((H.evT - H.T) / 6e4); return H.clock() + ' · سماء ' + this.nm + (n > 0 && n < 60 && H.sunEl > -2 ? (H.type === 'set' ? ' · تغيب الشمس بعد ' : ' · تطلع الشمس بعد ') + AR(n) + ' د' : ''); }
  /* ===== نتأمّل السماء: الكاميرا بمكان عيونك وتطالع فوق، واللي تطالعه يطلع اسمه ===== */
  async toggle(tour) {
    const L = this.L; if (this.on && !tour) { this.stop(); return; } if (!this.H) { L.toast(L.venue.real ? 'السماء الحية ما تشتغل على هذا الجهاز' : 'اختر الفيلا أو البحر أو المشوار أول، وبعدها نتأمّل السماء', 3600); return; } if (this._b) return; this._b = true;
    try { if (!this.lr) { const { Learn } = await import('../shared/heavens/learn.js'), v = L.venue.villa, K = new Learn({ H: this.H, scene: L.scene, ok: (d) => this.open(d), onEnd: () => L.toast('🧭 خلصت الجولة. كمّلوا طالعوا براحتكم', 3200) }); await K.load(); if (!L.alive || L.venue.villa !== v || !v.live) { K.dispose(); this._b = false; return; } this.lr = K; this.v = v; } } catch (e) { L.toast('النت ضعيف، جرّب بعد شوي', 3000); this._b = false; return; }
    if (L.cinT) L.setCinema(false); const vr = L.vr && L.vr.on; if (!this.on) { this.on = true; this.w = 0; this.yaw = L.me.yaw; this.pit = this.H.sunEl > -4 ? 0.12 : 0.62; } this.idle = 9; if (!vr) { if (L.panelOn) L.closePanel(); this.bar(true); }
    if (tour) { if (this.H.sunEl > -6) { L.setTime('stars'); L.toast('✨ نطلع نجوم الليلة…', 2000); await new Promise((r) => setTimeout(r, 1600)); } if (this.lr) { _d.set(0, 0, -1).applyEuler(_e.set(this.pit, this.yaw, 0)); const n = this.lr.tour(true, _d); L.toast(n ? '🧭 ' + AR(n) + ' أشياء تنشاف الحين. ' + (vr ? 'اتبع السهم' : 'خلّك مرتاح، أنا أوديك لها') : 'من هنا السماء مغطّاة. اطلعوا برّا وجرّبوا', 4200); } }
    else L.toast(this.H.sunEl > -4 ? 'النجوم تبان بالليل. اختر «نجوم الليلة»' : '🔭 طالع أي نجمة ثانية وحدة ويطلع اسمها', 3800); this._b = false;
  }
  stop() { this.on = false; if (this.lr) { this.lr.dispose(); this.lr = null; } this.v = null; this.bar(false); }
  bar(on) { let b = this.el; this.L.root.classList.toggle('lgSkyOn', !!on); if (!on) { if (b) b.hidden = true; return; } if (!b) { b = this.el = document.createElement('div'); b.id = 'lgSkyB'; b.innerHTML = '<button type="button" data-a="t">🧭 جولة</button><button type="button" data-a="x">✕ خلّصنا</button>'; b.onclick = (e) => { const q = e.target.closest('button'); if (!q) return; if (q.dataset.a === 'x') this.stop(); else if (this.lr && this.lr.tr) this.lr.skip(1); else this.toggle(true); }; this.L.root.appendChild(b); const s = document.createElement('style'); s.textContent = '#lgSkyB{position:fixed;z-index:12;top:calc(64px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);display:flex;gap:10px}#lgSkyB[hidden]{display:none}#lg.lgSkyOn .lgDock{opacity:0;pointer-events:none}#lgSkyB button{min-height:46px;padding:0 18px;border-radius:999px;border:1px solid rgba(255,255,255,.22);background:rgba(9,12,22,.72);color:#fff;font:600 16px/1 inherit;font-family:inherit;white-space:nowrap}'; this.L.root.appendChild(s); } b.hidden = false; }
  /* السماء باينة بهذا الاتجاه؟ داخل البيت: من جهة البحر وتحت السقف بس */
  open(d) { const L = this.L, v = L.venue.villa, p = L.me.pos; if (!v || !L.venue.walls || v.site.zone(p.x, p.z) === 'T') return true; return d.z < -0.55 && d.y < 0.42; }
  /* سحبت الشاشة أو حرّكت العصا؟ */
  look(y, p) { if (!this.on || (this.L.vr && this.L.vr.on)) return false; this.yaw += y; this.pit = clamp(this.pit + p, -0.3, 1.45); this.idle = 0; if (this.lr && this.lr.tr && this.w > 0.98) { this.lr.tour(false); this.L.toast('وقفت الجولة. طالع براحتك', 2200); } return true; }
  tap(x, y) { if (!this.on || !this.lr || (this.L.vr && this.L.vr.on)) return false; const r = this.L.cv.getBoundingClientRect(); this.L.ray.setFromCamera({ x: ((x - r.left) / r.width) * 2 - 1, y: -((y - r.top) / r.height) * 2 + 1 }, this.L.cam); const d = this.L.ray.ray.direction; if (d.y > 0.04) this.lr.tap(d); return true; }
  /* بعد ما تنحسب كاميرا المساحة: ناخذها بنعومة لمكان عيونك */
  pose(dt, cam) {
    const L = this.L, vr = L.vr && L.vr.on; if (this.on && (L.venue.villa !== this.v || !this.H)) this.stop(); if (!this.on && this.w < 0.002) return; if (vr) { this.w = 0; return; } this.w = clamp(this.w + (this.on ? dt : -dt * 1.6) * 0.9, 0, 1); const m = L.me, k = this.w * this.w * (3 - 2 * this.w), e = 1 - Math.exp(-dt * 1.2); this.idle += dt;
    if (this.on && this.lr && this.lr.tr) { const d = this.lr.aim(_d); let y = wrapA(Math.atan2(-d.x, -d.z) - this.yaw) * e, p = (clamp(Math.asin(clamp(d.y, -1, 1)) + (cam.aspect < 1 ? 0.1 : 0.06), -0.2, 1.3) - this.pit) * e; const q = 0.75 * dt, n = Math.hypot(y, p); if (n > q) { y *= q / n; p *= q / n; } this.yaw += y; this.pit += p; }
    _p.set(m.pos.x, (m.pos.y || 0) + (m.lie || (m.sit && m.sit[0] && m.floor) ? 1.15 : m.sit ? 1.62 : m.floor ? 1.3 : 1.98), m.pos.z); _q.setFromEuler(_e.set(this.pit, this.yaw, 0)); if (this.on) cam.position.lerp(_p, k); cam.quaternion.slerp(_q, k); cam.updateMatrixWorld();
  }
  update(dt, cam) { if (this.on && this.lr && this.H) { const vr = !!(this.L.vr && this.L.vr.on); this.lr.update(dt, vr ? this.L.vr.cam : cam, vr); } }
  dispose() { clearTimeout(this._cT); this.stop(); }
}
