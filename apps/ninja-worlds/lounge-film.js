/* 🎬 ليلة فيلم: فيلم من جهازك على شاشة الجلسة، وشريكك يشوفه معك بنفس اللحظة.
   - الملف يبقى بجهازك. الصورة والصوت يروحون لشريكك مباشرة (نفس طريق مشاركة الشاشة)، بدون أي سيرفر يحفظ شي.
   - الترجمة تنرسم على الشاشة عند كل واحد بجهازه، فتطلع حادة، وكل واحد يكبّرها أو يطفيها لحاله.
   - التحكم للاثنين: وقّف، كمّل، قدّم ورجّع. */
import * as THREE from 'three';
import { Film, pickFilm, pick, isVideo, isSub, films, again, hms, clamp, paintSub, ERR, MUTE } from '../shared/movie.js';
import { TV_W, TV_H, TV_Y, CURVE_R } from './lounge-screen.js';

const KEY = 'nw_lgf', SZ = [0.8, 1, 1.25, 1.5], SZ_NM = ['صغير', 'وسط', 'كبير', 'أكبر'];
const num = (v, a, b, d = 0) => { v = Number(v); return Number.isFinite(v) ? clamp(v, a, b) : d; };
const text = (s, n) => String(typeof s === 'string' ? s : '').replace(/[\u0000-\u0009\u000b-\u001f]/g, '').slice(0, n);
function prefs() { let o = null; try { o = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { o = null; } o = o && typeof o === 'object' ? o : {}; return { z: [0, 1, 2, 3].includes(o.z) ? o.z : 1, on: o.on !== false }; }

/* الفيلم عندي أنا */
class Own {
  constructor(N) { this.N = N; this.own = true; }
  get v() { return this.N.f ? this.N.f.v : null; }
  play() { const f = this.N.f; if (f) f.play().then((ok) => { if (!ok && !f.err) this.N.L.toast('اضغط تشغيل مرة ثانية عشان يبدأ الفيلم'); }); }
  pause() { if (this.N.f) this.N.f.pause(); }
  seek(t) { if (this.N.f) { this.N.f.seek(t); this.N.st = 0; } }
  get time() { const f = this.N.f; return f ? (f.v.seeking && f.to != null ? f.to : f.time) : 0; }
  get paused() { return this.N.f ? this.N.f.paused : true; }
  get dur() { return this.N.f ? this.N.f.dur : 0; }
  vol(v) { return this.N.f ? this.N.f.vol(v) : 1; }
  destroy() { this.N.close(); }
}
/* الفيلم عند شريكي: أشوف البث، وأوامري تروح له */
class Far {
  constructor(N) { this.N = N; this.own = this.far = true; this.p = 1; this.tm = 0; this.at = performance.now(); this.dur = 0; this.n = ''; this.vv = 1; this.hold = 0; }
  get time() { const t = this.tm + (this.p ? (performance.now() - this.at) / 1000 : 0); return this.dur ? Math.min(t, this.dur) : t; }
  get paused() { return !this.p; }
  set1(p, tm) { this.tm = tm; this.p = p; this.at = performance.now(); }
  play() { this.set1(1, this.time); this.hold = performance.now() + 900; this.N.L.send({ t: 'fm', e: 'do', a: 'pp', v: 1 }); }
  pause() { this.set1(0, this.time); this.hold = performance.now() + 900; this.N.L.send({ t: 'fm', e: 'do', a: 'pp', v: 0 }); }
  seek(t) { this.set1(this.p, t); this.hold = performance.now() + 900; this.N.L.send({ t: 'fm', e: 'do', a: 'sk', v: Math.round(t * 10) / 10 }); }
  vol(v) { if (v != null) this.vv = clamp(v, 0, 1); const s = this.N.L.shareIn; if (s && s.v) s.v.volume = this.vv; return this.vv; }
  destroy() { this.N.farEnd(); }
}

export class FilmNight {
  constructor(L, icon) { this.L = L; this.icon = icon; this.f = null; this.far = null; this.K = prefs(); this.cue = ''; this.st = 0; this.mesh = null; this.had = false; }
  get on() { return !!(this.f || this.far); }
  get name() { return this.f ? this.f.name : this.far ? this.far.n : ''; }
  has() { return this.f ? this.f.cues.length > 0 : !!this.far && this.had; }
  keep() { try { localStorage.setItem(KEY, JSON.stringify(this.K)); } catch (e) { /* */ } }

  /* ---------- نختار ونفتح ---------- */
  async choose() {
    let F = []; try { F = await pickFilm(); } catch (e) { F = []; } if (!F.length) return; const v = F.find(isVideo), s = F.find(isSub);
    if (v) this.open(v, s); else if (s && this.f) this.addSub(s); else this.L.toast(s ? 'هذا ملف ترجمة. اختر الفيلم معه' : 'هذا مو ملف فيديو');
  }
  last() { return films().find((f) => !f.u && f.t > 20); }
  async resume(r) { const f = await again(r.id); if (f) this.open(f); else { this.L.toast('اختر نفس الملف، ويكمّل من ' + hms(r.t)); this.choose(); } }
  open(file, sub) {
    const L = this.L; L.stopAll(true); L.closePanel(); const f = this.f = new Film((e) => { if (this.f === f) this.ev(e); }); L.toast('⏳ أجهّز الفيلم…', 4000); f.openFile(file); if (sub) this.addSub(sub, true);
  }
  async addSub(s, quiet) { const f = this.f; if (!f) return; const n = await f.subFile(s).catch(() => 0); if (this.f !== f) return; if (!n) this.L.toast('ما قدرت أقرا ملف الترجمة. لازم يكون srt أو vtt'); else if (!quiet) this.L.toast('💬 الترجمة جاهزة'); this.tell(); this.ui(); }
  async pickSub() { const s = (await pick('', false))[0]; if (s) this.addSub(s); }
  ev(e) {
    const L = this.L, f = this.f;
    if (e === 'ready') this.live(); else if (e === 'err') { const m = ERR[f.err] || ERR.type; L.stopAll(true); if (this.f === f) this.close(); L.toast('😕 ' + m, 7000); }
    else if (e === 'cue') { this.paint(f.cue); this.tell(); } else if (e === 'play' || e === 'pause') { L.setPP(); this.tell(); } else if (e === 'end') { L.setPP(); this.tell(); L.toast('🎬 خلص الفيلم', 4000); } else if (e === 'mute') L.toast(MUTE, 8000);
  }
  live() {
    const L = this.L, f = this.f; if (L.media) return; L.ensureTV(); L.media = new Own(this); L.showVideo(f.v); L.$('#lgBar').hidden = false; L.root.classList.add('bar'); L.media.play(); L.setPP(); this.share(); this.ui();
    L.toast((f.at0 ? '🎬 نكمّل من ' + hms(f.at0) : '🎬 ' + f.name) + (f.fmt.s ? ' — هالفيلم مجسم، هنا يطلع كصورتين' : L.on ? ' — شريكك يشوفه معك' : ''), 4500);
  }

  /* ---------- نرسله لشريكك ---------- */
  share() {
    const L = this.L, f = this.f; if (!f || !f.ready || !L.on || L.shareOut) return; const cap = f.v.captureStream || f.v.mozCaptureStream; if (!cap) { L.toast('متصفحك ما يقدر يرسل الفيلم لشريكك. جرّب كروم', 6000); return; }
    let st = null; try { st = cap.call(f.v); } catch (e) { st = null; } if (!st) return;
    const go = () => { if (this.f !== f || L.shareOut || !L.on) return; const v = st.getVideoTracks()[0]; if (v) try { v.contentHint = 'motion'; } catch (e) { /* */ } L.shareOut = { st, film: 1 }; L.send({ t: 'share', on: 1 }); this.tell(true); L.callShare(); };
    if (st.getVideoTracks().length) go(); else { let n = 0; const w = setInterval(() => { if (st.getVideoTracks().length || ++n > 40) { clearInterval(w); if (st.getVideoTracks().length) go(); } }, 150); }
  }
  /* شريكك دخل أو رجع بعد انقطاع */
  joined() { const L = this.L; if (!this.f) return; if (L.shareOut && L.shareOut.film) { L.send({ t: 'share', on: 1 }); this.tell(true); L.callShare(); } else this.share(); }
  /* جودة البث: ما نرسل أكبر من ١٠٨٠ (الجوال يسخن)، والحركة قبل الحدّة */
  tune(pc) {
    if (!this.f || !pc || !pc.getSenders) return; const k = Math.max(1, Math.min(this.f.w || 1, this.f.h || 1) / 1080);
    for (const s of pc.getSenders()) { if (!s.track || s.track.kind !== 'video' || !s.getParameters) continue; try { const p = s.getParameters(); if (!p.encodings || !p.encodings.length) p.encodings = [{}]; const e = p.encodings[0]; e.maxBitrate = 6500000; e.maxFramerate = 30; if (k > 1.01) e.scaleResolutionDownBy = k; p.degradationPreference = 'maintain-framerate'; s.setParameters(p).catch(() => {}); } catch (e) { /* */ } }
  }
  tell(all) { const L = this.L, f = this.f; if (!f || !f.ready || !L.on || !(L.shareOut && L.shareOut.film)) return; this.st = 2; L.send({ t: 'fm', e: 'st', n: f.name.slice(0, 60), d: Math.round(f.dur), tm: Math.round(L.media ? L.media.time * 10 : 0) / 10, p: f.paused ? 0 : 1, c: f.cue.slice(0, 300), h: f.cues.length ? 1 : 0, ...(all ? { a: 1 } : {}) }); }
  /* رسايل شريكك: نفحص كل شي قبل ما نستخدمه */
  net(d) {
    const L = this.L;
    if (d.e === 'do') {
      const m = L.media; if (!this.f || !m || m.far) return; const who = L.other ? L.other.name : 'شريكك';
      if (d.a === 'pp') { if (d.v) m.play(); else m.pause(); L.toast((d.v ? '▶ ' : '⏸ ') + who + (d.v ? ' كمّل الفيلم' : ' وقّف الفيلم'), 1800); } else if (d.a === 'sk' && Number.isFinite(d.v)) { m.seek(num(d.v, 0, m.dur || 864000)); this.tell(); }
      return;
    }
    if (d.e !== 'st' || this.f) return; let m = this.far;
    if (!m) { if (L.media) return; m = this.far = new Far(this); L.media = m; L.$('#lgBar').hidden = false; L.root.classList.add('bar'); L.toast('🎬 ' + (L.other ? L.other.name : 'شريكك') + ' شغّل فيلم: ' + (text(d.n, 60).replace(/\n/g, ' ') || 'بدون اسم'), 4500); }
    m.n = text(d.n, 60).replace(/\n/g, ' '); m.dur = num(d.d, 0, 864000); if (performance.now() > m.hold) m.set1(d.p ? 1 : 0, num(d.tm, 0, 864000)); const h = !!d.h; if (h !== this.had) { this.had = h; this.ui(); } this.paint(text(d.c, 300)); L.setPP();
  }
  farEnd() { if (!this.far) return; const L = this.L; if (L.media === this.far) { L.media = null; L.$('#lgBar').hidden = true; L.root.classList.remove('bar'); } this.far = null; this.had = false; this.paint(''); this.ui(); }
  close() { const f = this.f, L = this.L; if (!f) return; this.f = null; if (L.shareOut && L.shareOut.film) L.stopShare(false); f.on = () => {}; f.close(); this.paint(''); this.ui(); }

  /* ---------- الترجمة على الشاشة المنحنية ---------- */
  paint(t) {
    this.cue = t; if (!t && !this.mesh) return; if (!this.mesh) this.make(); const on = !!t && this.K.on; this.mesh.visible = on; if (!on) return;
    paintSub(this.g, 1536, 420, t, Math.round(66 * SZ[this.K.z]), 1440); this.tx.needsUpdate = true;
  }
  make() {
    const c = document.createElement('canvas'); c.width = 1536; c.height = 420; this.g = c.getContext('2d'); const tx = this.tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
    const W = TV_W * 0.94, H = W * 420 / 1536, r = CURVE_R - 0.05, th = W / r, P = [], U = [], I = [], N = 24, y0 = TV_Y - TV_H / 2 + 0.06; for (let i = 0; i <= N; i++) { const a = (i / N - 0.5) * th, x = r * Math.sin(a), z = CURVE_R - r * Math.cos(a); P.push(x, y0, z, x, y0 + H, z); U.push(i / N, 0, i / N, 1); if (i < N) { const q = i * 2; I.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeBoundingSphere();
    this.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, toneMapped: false, fog: false })); this.mesh.renderOrder = 6; this.mesh.visible = false; this.mesh.raycast = () => {};
  }
  tick(dt) {
    const L = this.L; if (this.f) { this.f.tick(dt); if ((this.st -= dt) <= 0) this.tell(); if (!this.st || this.st < 0) this.st = 2; }
    if (this.mesh && this.mesh.visible) { const tv = L.findK('tv'), g = tv && tv.ex && tv.ex.scr && tv.ex.scr.parent; if (g && this.mesh.parent !== g) g.add(this.mesh); if (!g) this.mesh.removeFromParent(); }
  }
  subOn() { this.K.on = !this.K.on; this.keep(); this.paint(this.cue); this.ui(); }
  subSize() { this.K.z = (this.K.z + 1) % 4; this.keep(); this.paint(this.cue); this.ui(); }
  subAt(d) { const f = this.f; if (!f) return; f.so = Math.round((f.so + d) * 10) / 10; f.sub(true); f.save(); this.ui(); }
  sizeName() { return SZ_NM[this.K.z]; }

  /* ---------- لوحة «الشاشة» ---------- */
  html(icon = this.icon) {
    const r = this.on ? null : this.last(), B = (id, t, c = '') => `<button class="lgBtn ${c}" id="${id}">${t}</button>`;
    if (!this.on) return B('lgFm', icon('play') + ' فيلم من جهازي', 'pri') + (r ? B('lgFmL', '') : '') + '<p class="lgNote">الملف يبقى بجهازك، وشريكك يشوفه معك بنفس اللحظة. عندك ترجمة (srt)؟ اخترها مع الفيلم بنفس المرة. ولو بتلبس النظارة اختر الفيلم قبل ما تلبسها.</p>';
    return '<div class="lgLab" id="lgFmN"></div>' + (this.has() ? '<div class="lgRow">' + B('lgFmS', this.K.on ? '💬 أخفي الترجمة' : '💬 أظهر الترجمة') + B('lgFmZ', 'الخط: ' + this.sizeName()) + '</div>' : '') + (this.f ? (this.has() ? '<div class="lgRow">' + B('lgFmA', 'الترجمة أبكر ½ ث') + B('lgFmB', 'الترجمة أبطى ½ ث') + '</div>' : '') + B('lgFmT', this.has() ? 'غيّر ملف الترجمة' : '💬 أضف ملف ترجمة') + B('lgFm', icon('play') + ' فيلم ثاني') : '<p class="lgNote">الفيلم من جهاز شريكك. توقّف وتكمّل وتقدّم أنت بعد.</p>');
  }
  bind() {
    const $ = (s) => this.L.$(s), on = (s, f) => { const b = $(s); if (b) b.onclick = f; }; on('#lgFm', () => this.choose()); on('#lgFmS', () => this.subOn()); on('#lgFmZ', () => this.subSize()); on('#lgFmA', () => this.subAt(-0.5)); on('#lgFmB', () => this.subAt(0.5)); on('#lgFmT', () => this.pickSub());
    const n = $('#lgFmN'); if (n) n.textContent = '🎬 ' + this.name; const l = $('#lgFmL'), r = l && this.last(); if (l && r) { l.textContent = '↺ كمّل «' + r.n + '» من ' + hms(r.t); l.onclick = () => this.resume(r); }
  }
  ui() { const L = this.L; if (L.panelOn && L._panel === 'screen') { const b = L.$('#lgFmBx'); if (b) { b.innerHTML = this.html(this.icon); this.bind(); } } }
  dispose() { this.close(); this.farEnd(); if (this.mesh) { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.tx.dispose(); this.mesh = null; } }
}
