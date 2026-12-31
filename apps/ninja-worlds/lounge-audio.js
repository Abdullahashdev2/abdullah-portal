/* 🔊 وضع الصوت + «سجّل واسمع».
   الأندرويد يحوّل الجوال كله لوضع مكالمة إذا طلبنا المايك مع إلغاء الصدى أو التنقية (كود كروم: AudioManagerAndroid.MakeAudioInputStream،
   يبدّل بس لو effects ≠ NO_EFFECTS). بدونها يبقى الصوت بالسماعة العادية وبزر صوت الوسائط.
   - تلقائي: وأنت لحالك سماعة عادية، ولما يدخل شريكك وضع مكالمة (إلغاء الصدى ضروري بين اثنين).
   - سماعة دايم: ما ندخل وضع المكالمة أبداً.   - مكالمة دايم.
   وضع الجوال يتبع أول مايك ينفتح، فلازم القديم يتسكر كله قبل ما نفتح الجديد. */
import { icon } from './icons.js';

export const AMODES = [
  { k: 'auto', ic: '✨', nm: 'تلقائي', d: 'سماعة عادية وأنت لحالك، ومكالمة لما يدخل شريكك.' },
  { k: 'spk', ic: '🔊', nm: 'سماعة دايم', d: 'ما يدخل وضع المكالمة أبداً. ومع شريكك البس سماعة، وإلا يسمع صدى صوته.' },
  { k: 'call', ic: '📞', nm: 'مكالمة دايم', d: 'وضع المكالمة حتى وأنت لحالك.' },
];
const KEYS = AMODES.map((m) => m.k), AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]), mmss = (s) => AR(Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0'));
export const cleanMode = (k) => (KEYS.includes(k) ? k : 'auto');
export const micCons = (kind) => ({ audio: kind === 'call' ? { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1, sampleRate: 48000 } : { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1, sampleRate: 48000 }, video: false });
const MAX_S = 180, KEEP = 4, OUT_MS = 5400; /* كروم يحتفظ بمخرج الصوت القديم ٥ ثواني بعد ما يوقف */

/* ملف WAV (٢٤ ألف، قناة وحدة): يشتغل بأي تطبيق. نستخدمه لو المتصفح ما يسجّل m4a */
async function toWav(blob, ac) {
  const b = await ac.decodeAudioData(await blob.arrayBuffer()), sr = 24000, O = window.OfflineAudioContext || window.webkitOfflineAudioContext, oc = new O(1, Math.max(1, Math.ceil(b.duration * sr)), sr), s = oc.createBufferSource();
  s.buffer = b; s.connect(oc.destination); s.start(); const d = (await oc.startRendering()).getChannelData(0), v = new DataView(new ArrayBuffer(44 + d.length * 2)), w = (o, t) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
  w(0, 'RIFF'); v.setUint32(4, 36 + d.length * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, d.length * 2, true);
  for (let i = 0; i < d.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, d[i])) * 32767, true);
  return new Blob([v.buffer], { type: 'audio/wav' });
}

export class SoundDesk {
  constructor(L) {
    this.L = L; this.L.S.am = cleanMode(L.S.am); this.busy = null; this.again = false; this.held = false; this.takes = []; this.rec = null; this.pl = null; this.n = 0;
    this.onVis = () => { clearTimeout(this._vT); this._vT = setTimeout(() => this.sync(), document.hidden ? 600 : 0); }; document.addEventListener('visibilitychange', this.onVis);
  }
  get mode() { return this.L.S.am; }
  /* فيلم شغّال وقت ما يطلع شريكك: نبقى على نفس الوضع لين يوقف، عشان ما ينقطع صوته */
  film() { const m = this.L.media; return !!(m && !m.paused); }
  want() { const L = this.L, k = this.mode; return k !== 'auto' ? k : L.on || (L.micK === 'call' && this.film()) ? 'call' : 'spk'; }
  /* نخلي المايك بالوضع المطلوب. نداءات ورا بعض تتجمع بوحدة */
  sync() { this.again = true; if (!this.busy) this.busy = (async () => { while (this.again && this.L.alive) { this.again = false; try { await this.step(); } catch (e) {} } this.busy = null; this.paint(); })(); return this.busy; }
  async step() {
    const L = this.L, w = this.want(); clearTimeout(this._fT); if (this.mode === 'auto' && !L.on && w === 'call') this._fT = setTimeout(() => this.sync(), 4000);
    if (!L._started) return;
    /* لحالك وطلعت من الصفحة، أو سكّتت المايك: نتركه كامل، عشان تطبيقاتك الثانية تقدر تسجّل */
    if ((document.hidden || L.muted) && !L.on && !this.rec) { if (L.mic && !this.held) { this.drop(); this.held = true; } return; }
    if (this.rec || !L.mic || (!this.held && L.micK === w)) return;
    const was = L.micK; this.drop(); this.held = false; const ok = await L.getMic(); if (!L.alive) { L.mic && L.mic.getTracks().forEach((t) => t.stop()); return; }
    if (ok && L.vfx && L.vfx.mic) await L.vfx.init(L.mic); if (ok) await L.voxEnsure(); L.voxSender();
    if (was === 'call' && L.micK === 'spk') this.reout(); else if (L.micK === 'call') this.outOk();
  }
  drop() { const L = this.L; try { L.mic.getTracks().forEach((t) => t.stop()); } catch (e) {} try { L._rawT && L._rawT.stop(); } catch (e) {} if (L.ear) L.ear.detach(); }
  /* مخرج الصوت اللي انفتح وقت المكالمة يبقى مكالمة: نوقفه لين كروم يتركه، وينفتح من جديد كسماعة عادية */
  reout() {
    this.outOk(); const V = this.L.venue, A = [this.L.ac, V && V.amb && V.amb.ac].filter((c) => c && c.state === 'running'); if (!A.length) return;
    this.outA = A; for (const c of A) c.suspend().catch(() => {}); this._oT = setTimeout(() => this.outOk(), OUT_MS);
  }
  outOk() { clearTimeout(this._oT); const A = this.outA; this.outA = null; if (A) for (const c of A) if (c.state !== 'closed') c.resume().catch(() => {}); this.paint(); }
  set(k) { this.L.S.am = cleanMode(k); this.L.persist(); this.paint(); return this.sync(); }
  next() { return this.set(KEYS[(KEYS.indexOf(this.mode) + 1) % KEYS.length]); }
  label() { return (AMODES.find((m) => m.k === this.mode) || AMODES[0]).nm; }

  /* ---------- سجّل واسمع ---------- */
  async start() {
    const L = this.L; if (this.rec) return this.stop(); if (this._st) return; this._st = true;
    try {
      this.halt(); if (this.busy) await this.busy; this.outOk();
      if (!L.mic && !(await L.getMic())) return; if (L.muted) await L.toggleMic(); if (!window.MediaRecorder || !L.ac) { L.toast('متصفحك ما يدعم التسجيل'); return; } if (L.ac.state !== 'running') await L.ac.resume().catch(() => {});
      const ac = L.ac, fx = L.vfx && L.voxK !== 'off' && L.vfx.on && L.vfx.node; if (L.voxGuard() && !fx) { L.toast('مغيّر الصوت مو جاهز. ما سجّلنا عشان صوتك الأصلي ما يطلع', 4200); return; }
      /* بوضع السماعة ما فيه رفع صوت تلقائي من الجوال: نرفعه ونوازنه هنا */
      const src = fx || ac.createMediaStreamSource(L.mic), hp = ac.createBiquadFilter(), cp = ac.createDynamicsCompressor(), g = ac.createGain(), out = ac.createMediaStreamDestination(); out.channelCount = 1;
      hp.type = 'highpass'; hp.frequency.value = 80; cp.threshold.value = -34; cp.knee.value = 18; cp.ratio.value = 5; cp.attack.value = 0.005; cp.release.value = 0.2; g.gain.value = L.micK === 'spk' ? 1.5 : 1; src.connect(hp); hp.connect(cp); cp.connect(g); g.connect(out);
      const type = ['audio/mp4;codecs=mp4a.40.2', 'audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/mp4'].find((t) => MediaRecorder.isTypeSupported(t)), R = new MediaRecorder(out.stream, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 96000 }), parts = [];
      const cut = () => { try { src.disconnect(hp); } catch (e) {} for (const x of [hp, cp, g]) x.disconnect(); out.stream.getTracks().forEach((t) => t.stop()); };
      const r = (this.rec = { R, t0: performance.now(), iv: 0 }); R.ondataavailable = (e) => { if (e.data && e.data.size) parts.push(e.data); };
      R.onstop = () => { clearInterval(r.iv); cut(); if (this.rec === r) this.rec = null; const sec = (performance.now() - r.t0) / 1000; if (L.alive && parts.length && sec > 0.4) this.add(new Blob(parts, { type: (R.mimeType || type || 'audio/webm').split(';')[0] }), sec, L.voxK); this.sync(); this.paint(); };
      R.start(1000); r.iv = setInterval(() => { if ((performance.now() - r.t0) / 1000 >= MAX_S) this.stop(); else this.tick(); }, 250); this.paint();
    } catch (e) { this.rec = null; L.toast('ما قدرنا نسجّل. جرّب مرة ثانية'); } finally { this._st = false; }
  }
  stop() { const r = this.rec; if (r && r.R.state !== 'inactive') r.R.stop(); }
  add(b, sec, vk) {
    const t = { id: ++this.n, b, sec, u: URL.createObjectURL(b), f: null, vk }; this.takes.unshift(t); while (this.takes.length > KEEP) this.del(this.takes[this.takes.length - 1].id);
    /* ملف المشاركة نجهّزه من الحين: المشاركة لازم تطلع مع ضغطتك على طول */
    t.p = (/mp4/.test(b.type) ? Promise.resolve(b) : toWav(b, this.L.ac).catch(() => b)).then((x) => { const e = /mp4/.test(x.type) ? 'm4a' : /wav/.test(x.type) ? 'wav' : /ogg/.test(x.type) ? 'ogg' : 'weba'; t.f = new File([x], 'voice-' + t.id + '.' + e, { type: x.type }); });
  }
  del(id) { const i = this.takes.findIndex((t) => t.id === id); if (i < 0) return; if (this.pl && this.pl.id === id) this.halt(); URL.revokeObjectURL(this.takes[i].u); this.takes.splice(i, 1); this.paint(); }
  halt() { const p = this.pl; if (!p) return; this.pl = null; p.a.onended = p.a.ontimeupdate = null; p.a.pause(); p.a.src = ''; if (p.hush) this.hush(false); this.paint(); }
  /* وقت السماع نسكّت اللي يروح لشريكك، عشان ما يسمع التسجيل من السماعة */
  hush(on) { const L = this.L; L._hearing = on; if (L.mic) L.mic.getAudioTracks().forEach((t) => (t.enabled = !on && !L.muted)); L.rawT(); }
  play(id) {
    if (this.pl && this.pl.id === id) return this.halt(); this.halt(); const t = this.takes.find((x) => x.id === id); if (!t || this.rec) return;
    const a = new Audio(t.u), p = (this.pl = { id, a, hush: this.L.on }); if (p.hush) this.hush(true); a.ontimeupdate = () => this.tick(); a.onended = () => this.halt(); a.play().catch(() => { this.halt(); this.L.toast('ما قدرنا نشغّل التسجيل'); }); this.paint();
  }
  async share(id, save) {
    const t = this.takes.find((x) => x.id === id); if (!t) return; if (!t.f) await t.p; const f = t.f;
    if (!save && navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    const a = document.createElement('a'), u = URL.createObjectURL(f); a.href = u; a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 20000); this.L.toast('انحفظ بالتنزيلات: ' + f.name, 2600);
  }

  /* ---------- اللوحة ---------- */
  open() {
    const L = this.L; L.panel('snd', icon('headset') + '<span>الصوت</span>', `<div class="lgAmN" id="lgAmN" role="status"></div>
<button class="lgBtn lgRecB" id="lgRcB"></button><div id="lgRcL"></div>
<div class="lgLab">وين يطلع الصوت؟</div><div class="lgSt" id="lgAm" role="group">${AMODES.map((m) => `<button data-k="${m.k}">${m.ic} ${m.nm}</button>`).join('')}</div><p class="lgNote" id="lgAmD"></p>
<button class="lgBtn" id="lgSpB"></button><p class="lgNote">التسجيل تسمعه من سماعة الجوال، وترسله لأي تطبيق. يبقى بجهازك بس، وينمسح لما تطلع من هنا.</p>`);
    L.$('#lgAm').onclick = (e) => { const b = e.target.closest('button'); if (b) this.set(b.dataset.k); }; L.$('#lgRcB').onclick = () => this.start(); L.$('#lgSpB').onclick = () => { L.setSpatial(!L.spatial); this.paint(); };
    L.$('#lgRcL').onclick = (e) => { const b = e.target.closest('button'), r = b && b.closest('[data-id]'); if (!r) return; const id = +r.dataset.id, a = b.dataset.a; if (a === 'p') this.play(id); else if (a === 'x') this.del(id); else this.share(id, a === 's'); };
    this.paint();
  }
  paint() {
    const L = this.L; if (!L.alive || L._panel !== 'snd') return; const $ = (s) => L.$(s), m = AMODES.find((x) => x.k === this.mode);
    $('#lgAm').querySelectorAll('button').forEach((b) => { const on = b.dataset.k === this.mode; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); $('#lgAmD').textContent = m.d;
    $('#lgAmN').textContent = this.busy || this.outA ? '⏳ نبدّل…' : !L.mic ? '🎙️ المايك مو مفعّل: الصوت من السماعة العادية' : L.micK === 'call' ? '📞 الحين: وضع مكالمة' : '🔊 الحين: سماعة عادية';
    $('#lgSpB').textContent = '🎧 صوت مجسّم مع شريكك: ' + (L.spatial ? 'شغّال' : 'طافي'); $('#lgSpB').classList.toggle('on', L.spatial);
    const B = $('#lgRcB'); B.classList.toggle('rec', !!this.rec); B.innerHTML = this.rec ? '<i></i> وقّف التسجيل <b id="lgRcT"></b>' : '<i></i> ' + (this.takes.length ? 'سجّل ثاني' : 'سجّل صوتك');
    const box = $('#lgRcL'); box.textContent = '';
    for (const t of this.takes) { const d = document.createElement('div'); d.className = 'lgTk1'; d.dataset.id = t.id; const on = this.pl && this.pl.id === t.id; d.innerHTML = `<button data-a="p" aria-label="${on ? 'وقّف' : 'اسمع'}">${icon(on ? 'pause' : 'play')}</button><span><b>تسجيل ${AR(t.id)}</b><small>${mmss(t.sec)}</small></span><button data-a="h" class="w">أرسله</button><button data-a="s" aria-label="احفظه">⬇</button><button data-a="x" aria-label="امسحه">${icon('trash')}</button>`; box.appendChild(d); }
    this.tick();
  }
  tick() {
    const L = this.L; if (L._panel !== 'snd') return; const t = L.$('#lgRcT'); if (this.rec && t) t.textContent = mmss((performance.now() - this.rec.t0) / 1000);
    const p = this.pl; if (p) { const e = L.$('#lgRcL').querySelector(`[data-id="${p.id}"] small`), k = this.takes.find((x) => x.id === p.id); if (e && k) e.textContent = mmss(p.a.currentTime) + ' من ' + mmss(k.sec); }
  }
  dispose() { document.removeEventListener('visibilitychange', this.onVis); clearTimeout(this._vT); clearTimeout(this._fT); clearTimeout(this._oT); this.stop(); this.halt(); for (const t of this.takes) URL.revokeObjectURL(t.u); this.takes = []; }
}
export const AUDIO_CSS = `
.lgAmN{padding:10px 12px;border-radius:14px;background:rgba(125,211,252,.1);border:1px solid rgba(125,211,252,.3);color:#e0f2fe;font-size:14.5px;font-weight:800;line-height:1.5;margin:2px 0 6px}
.lgRecB i{width:14px;height:14px;border-radius:50%;background:#f87171;flex:none}.lgRecB.rec{background:rgba(248,113,113,.2);border-color:rgba(248,113,113,.6)}.lgRecB.rec i{border-radius:3px}.lgRecB b{font-variant-numeric:tabular-nums}
#lgSpB.on{border-color:rgba(251,191,36,.6)}
@media (max-height:460px){.lgPanel #lgAm button{min-height:40px}}
.lgTk1{display:flex;align-items:center;gap:6px;margin:6px 0;padding:6px;border-radius:14px;background:rgba(255,255,255,.05)}.lgTk1 span{flex:1;min-width:0;display:grid;line-height:1.4}.lgTk1 b{font-size:14.5px}.lgTk1 small{font-size:13px;color:#a3b0c6;font-variant-numeric:tabular-nums}
.lgTk1 button{min-width:44px;height:44px;flex:none;display:grid;place-items:center;border:0;border-radius:12px;background:rgba(255,255,255,.09);color:#f1f5f9;font-size:15px;font-weight:800;padding:0;cursor:pointer}.lgTk1 button.w{padding:0 12px;background:rgba(251,191,36,.2);color:#fde68a}.lgTk1 .ic{width:20px;height:20px}
`;
