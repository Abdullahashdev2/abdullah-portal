// «مساحتنا» — مغيّر الصوت: نفس كلامك ونبرتك ونَفَسك، بس طبقة الصوت (pitch) وشكل الحنجرة (formants) يتغيّرون.
// المايك ← AudioWorklet (lounge-voice-worklet.js) ← مسار صوت جديد يروح لشريكك بدل المايك الخام.
// «صوتي» (العادي) يرسل المايك الخام مباشرة: بدون أي معالجة ولا تأخير.

/* p = نسبة الطبقة، f = نسبة شكل الحنجرة. الأرقام من مدى أصوات الناس الحقيقي (رجل ≈ ١٢٠ هرتز، أنثى ≈ ٢١٠، طفل ≈ ٢٨٠) */
export const VOX = [
  { k: 'off', ic: '🙂', nm: 'صوتي', p: 1, f: 1 },
  { k: 'soft', ic: '🌙', nm: 'أنعم', p: 1.16, f: 1.05 },
  { k: 'deep', ic: '🎚️', nm: 'أخشن', p: 0.84, f: 0.93 },
  { k: 'fem', ic: '🌸', nm: 'صوت أنثى', p: 1.68, f: 1.17 },
  { k: 'male', ic: '🧔', nm: 'صوت رجل', p: 0.6, f: 0.86 },
  { k: 'kid', ic: '🧸', nm: 'صغير', p: 1.9, f: 1.3 },
  { k: 'giant', ic: '🗿', nm: 'عملاق', p: 0.55, f: 0.76 },
  { k: 'my', ic: '🎛️', nm: 'على كيفي', p: 1, f: 1 },
];
export const VOX_K = VOX.map((v) => v.k);
export const voxName = (k) => (VOX.find((v) => v.k === k) || VOX[0]).nm;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
/* «على كيفي»: الطبقة بالنغمات (−١٢…+١٢) وشكل الحنجرة بالنسبة (−٢٥٪…+٢٥٪) */
export function myVox(semi, form) { return { p: Math.pow(2, clamp(Number(semi) || 0, -12, 12) / 12), f: 1 + clamp(Number(form) || 0, -25, 25) / 100 }; }

export class VoiceFx {
  constructor(ac) { this.ac = ac; this.node = null; this.dest = null; this.src = null; this.mic = null; this._ready = null; this.on = false; this.p = 1; this.f = 1; this.stats = null; }
  get ok() { return !!(this.ac && this.ac.audioWorklet && window.AudioWorkletNode && this.ac.createMediaStreamDestination); }
  async init(mic) {
    if (!this.ok) return false;
    if (!this._ready) {
      this._ready = this.ac.audioWorklet.addModule(new URL('./lounge-voice-worklet.js', import.meta.url).href).then(() => {
        this.node = new AudioWorkletNode(this.ac, 'lg-voice-fx', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1], channelCount: 1, channelCountMode: 'explicit', processorOptions: { on: this.on, p: this.p, f: this.f } });
        this.dest = this.ac.createMediaStreamDestination(); this.dest.channelCount = 1; this.node.connect(this.dest);
        this.node.port.onmessage = (e) => { const d = e.data; if (d && typeof d === 'object') this.stats = { lv: Number(d.lv) || 0, under: Number(d.under) || 0 }; };
        return true;
      }).catch(() => { this._ready = null; return false; });
    }
    if (!(await this._ready)) return false;
    if (mic && mic !== this.mic) {
      try { this.src && this.src.disconnect(); } catch (e) {}
      this.src = this.ac.createMediaStreamSource(mic); this.src.connect(this.node); this.mic = mic; if (this.mon) this.monitor(true);
    }
    const t = this.track(); if (t) { try { t.contentHint = 'speech'; } catch (e) {} }
    return true;
  }
  set(on, p, f) {
    this.on = !!on; this.p = clamp(p, 0.4, 2.5); this.f = clamp(f, 0.6, 1.6);
    if (this.node) this.node.port.postMessage({ on: this.on, p: this.p, f: this.f });
    if (this.mon) this.monitor(true);
  }
  track() { return this.dest ? this.dest.stream.getAudioTracks()[0] || null : null; }
  /* ---------- التجربة لحالك (بدون شريك) ----------
     «سجّل جملة»: نسجّل صوتك العادي مرة وحدة (يبقى بالذاكرة بجهازك بس، ما ينرفع ولا ينحفظ)،
     وبعدها أي صوت تضغطه نسمّعك نفس الجملة فيه — نعالجها بنفس المعالج بسرعة (OfflineAudioContext). */
  async recordClip(sec, onTick) {
    const t = this.mic && this.mic.getAudioTracks()[0]; if (!t || !window.MediaRecorder) return null;
    const types = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
    const type = types.find((x) => { try { return MediaRecorder.isTypeSupported(x); } catch (e) { return false; } });
    let rec; try { rec = new MediaRecorder(new MediaStream([t]), type ? { mimeType: type } : undefined); } catch (e) { return null; }
    const parts = []; rec.ondataavailable = (e) => { if (e.data && e.data.size) parts.push(e.data); };
    const done = new Promise((res) => { rec.onstop = () => res(); });
    rec.start(); const t0 = performance.now();
    await new Promise((res) => { const tick = () => { const left = sec - (performance.now() - t0) / 1000; if (onTick) onTick(Math.max(0, left)); if (left <= 0) res(); else setTimeout(tick, 100); }; tick(); });
    try { rec.stop(); } catch (e) {}
    await done; if (!parts.length) return null;
    try { const ab = await new Blob(parts, { type: rec.mimeType || type || 'audio/webm' }).arrayBuffer(); this.clip = await this.ac.decodeAudioData(ab); } catch (e) { this.clip = null; }
    this._rc = new Map(); return this.clip;
  }
  /* نفس الجملة بصوت ثاني. «صوتي» = التسجيل نفسه */
  async renderClip(on, p, f) {
    const c = this.clip; if (!c) return null; if (!on) return { buf: c, off: 0 };
    const key = p.toFixed(3) + '_' + f.toFixed(3), hit = this._rc && this._rc.get(key); if (hit) return hit;
    const sr = c.sampleRate, N = sr > 32000 ? 2048 : 1024, H = N / 4, lat = Math.max(0, 2 * H - 256) + N - H;
    const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!OAC) return null;
    const oc = new OAC(1, c.length + lat + 256, sr);
    try {
      await oc.audioWorklet.addModule(new URL('./lounge-voice-worklet.js', import.meta.url).href);
      const src = oc.createBufferSource(); src.buffer = c;
      const node = new AudioWorkletNode(oc, 'lg-voice-fx', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1], channelCount: 1, channelCountMode: 'explicit', processorOptions: { on: true, p, f } });
      src.connect(node).connect(oc.destination); src.start();
      const r = { buf: await oc.startRendering(), off: lat / sr }; if (this._rc) this._rc.set(key, r); return r;
    } catch (e) { return null; }
  }
  async play(r) {
    this.stopPlay(); if (!r || !r.buf) return;
    if (this.ac.state !== 'running') { try { await this.ac.resume(); } catch (e) {} }
    const s = this._pl = this.ac.createBufferSource(); s.buffer = r.buf; s.connect(this.ac.destination);
    await new Promise((res) => { s.onended = res; try { s.start(0, r.off); } catch (e) { res(); } setTimeout(res, (r.buf.duration + 1) * 1000); });
    if (this._pl === s) this._pl = null;
  }
  stopPlay() { const s = this._pl; this._pl = null; if (s) { try { s.onended = null; s.stop(); } catch (e) {} } }
  /* «🎧 مباشر»: تسمع صوتك المتغيّر وأنت تتكلم (بالسماعة بس، وإلا يصفّر) */
  monitor(on) {
    this.mon = !!on;
    if (!this.monG) { this.monG = this.ac.createGain(); this.monG.gain.value = 0.9; this.monG.connect(this.ac.destination); }
    try { this.node && this.node.disconnect(this.monG); } catch (e) {}
    try { this.src && this.src.disconnect(this.monG); } catch (e) {}
    if (this.mon) (this.on ? this.node : this.src).connect(this.monG);
  }
  dispose() {
    this.stopPlay(); this.clip = null; this._rc = null;
    try { this.monG && this.monG.disconnect(); } catch (e) {} this.monG = null; this.mon = false;
    try { this.src && this.src.disconnect(); } catch (e) {}
    try { this.node && this.node.disconnect(); } catch (e) {}
    const t = this.track(); if (t) t.stop();
    this.node = null; this.dest = null; this.src = null; this.mic = null; this._ready = null;
  }
}
