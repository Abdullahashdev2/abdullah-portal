// «مساحتنا» — «تعابيري»: الكاميرا الأمامية تقرا ملامح وجهك (رمش، ابتسامة، فم، حواجب، نظرة، راس)
// وتحرّك وجه شخصيتك فيها. اللي يروح لشريكك ١٢ رقم بس (مو صورة ولا فيديو)، والصورة ما تطلع من جهازك.
// المكتبة: MediaPipe Tasks Vision (Apache-2.0) محفوظة عندنا في lib/mediapipe — ما نحمّل شي من برّا.

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
/* ترتيب الأرقام (هو نفسه بالشبكة) */
export const EX = { blink: 0, jaw: 1, smile: 2, browUp: 3, browDn: 4, lookY: 5, lookP: 6, yaw: 7, pitch: 8, roll: 9, pucker: 10, squint: 11 };
export const EX_N = 12;
const LIM = [[0, 1], [0, 1], [0, 1], [0, 1], [0, 1], [-1, 1], [-1, 1], [-0.9, 0.9], [-0.6, 0.6], [-0.6, 0.6], [0, 1], [0, 1]];
/* للشبكة: كل رقم عدد صحيح ×١٠٠ */
export function packExpr(v) { const o = new Array(EX_N); for (let i = 0; i < EX_N; i++) o[i] = Math.round(clamp(v[i], LIM[i][0], LIM[i][1]) * 100); return o; }
export function cleanExpr(a) {
  if (!Array.isArray(a) || a.length !== EX_N) return null;
  const o = new Float32Array(EX_N);
  for (let i = 0; i < EX_N; i++) { const n = Number(a[i]); if (!Number.isFinite(n)) return null; o[i] = clamp(n / 100, LIM[i][0], LIM[i][1]); }
  return o;
}
/* من الـ٥٢ ملمح لأرقامنا. الاتجاهات من منظور صاحب الوجه نفسه (يسار = يساره) */
export function fromBlend(cats, M, out) {
  const b = {}; for (const c of cats) b[c.categoryName] = c.score;
  const g = (k) => b[k] || 0;
  out[EX.blink] = clamp(((g('eyeBlinkLeft') + g('eyeBlinkRight')) / 2 - 0.08) / 0.62, 0, 1);
  out[EX.jaw] = clamp((g('jawOpen') - 0.03) / 0.6, 0, 1);
  out[EX.smile] = clamp(((g('mouthSmileLeft') + g('mouthSmileRight')) / 2) / 0.7, 0, 1);
  out[EX.browUp] = clamp(g('browInnerUp') * 0.6 + (g('browOuterUpLeft') + g('browOuterUpRight')) * 0.3, 0, 1);
  out[EX.browDn] = clamp(((g('browDownLeft') + g('browDownRight')) / 2 - 0.1) / 0.75, 0, 1);
  out[EX.lookY] = clamp((g('eyeLookOutLeft') - g('eyeLookInLeft') + g('eyeLookInRight') - g('eyeLookOutRight')) / 2, -1, 1);
  out[EX.lookP] = clamp((g('eyeLookUpLeft') + g('eyeLookUpRight') - g('eyeLookDownLeft') - g('eyeLookDownRight')) / 2, -1, 1);
  out[EX.pucker] = clamp(Math.max(g('mouthPucker'), g('mouthFunnel')) / 0.7, 0, 1);
  out[EX.squint] = clamp((g('eyeSquintLeft') + g('eyeSquintRight')) / 2 / 0.7, 0, 1);
  /* الراس: من مصفوفة الوجه (الكاميرا تطالع −z، والوجه يطالع +z). الأرقام بنفس اتجاهات راس الشخصية: لفّة لليسار +، رفعة لفوق +، ميلان لليمين + */
  if (M && M.length >= 16) {
    const fx = M[8], fy = M[9], fz = M[10], ux = M[4], uy = M[5];
    out[EX.yaw] = clamp(Math.atan2(fx, fz), -0.9, 0.9);
    out[EX.pitch] = clamp(Math.atan2(fy, Math.hypot(fx, fz)), -0.6, 0.6);
    out[EX.roll] = clamp(Math.atan2(-ux, uy), -0.6, 0.6);
  }
  return out;
}

const _lm = {};
/* نحمّل المكتبة مرة وحدة بس (أول ما تشغّل). delegate: GPU أو CPU */
function loadLandmarker(delegate) {
  if (_lm[delegate]) return _lm[delegate];
  _lm[delegate] = (async () => {
    const base = new URL('./lib/mediapipe/', import.meta.url).href;
    const { FilesetResolver, FaceLandmarker } = await import('./lib/mediapipe/vision_bundle.mjs');
    const fs = await FilesetResolver.forVisionTasks(base + 'wasm');
    const opts = (d) => ({ baseOptions: { modelAssetPath: base + 'face_landmarker.task', delegate: d }, runningMode: 'VIDEO', numFaces: 1, outputFaceBlendshapes: true, outputFacialTransformationMatrixes: true, minFaceDetectionConfidence: 0.5, minFacePresenceConfidence: 0.5, minTrackingConfidence: 0.5 });
    if (delegate === 'CPU') return { lm: await FaceLandmarker.createFromOptions(fs, opts('CPU')), gpu: false };
    try { return { lm: await FaceLandmarker.createFromOptions(fs, opts('GPU')), gpu: true }; } catch (e) { return { lm: await FaceLandmarker.createFromOptions(fs, opts('CPU')), gpu: false }; }
  })().catch((e) => { _lm[delegate] = null; throw e; });
  return _lm[delegate];
}

export class ExprCam {
  constructor(onStop) {
    this.onStop = onStop; this.v = new Float32Array(EX_N); this.raw = new Float32Array(EX_N); this.at = 0; this.face = false;
    this.stream = null; this.own = false; this.vid = null; this.lm = null; this.gpu = false; this._tm = 0; this.ms = 0; this.hz = 15; this.runs = 0;
  }
  get on() { return !!this.stream; }
  /* src: مسار كاميرا شغّال أصلاً (من «وجهي») عشان ما نفتح الكاميرا مرتين — وإلا نفتحها حنا */
  async start(src) {
    if (this.stream) return 'ok';
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return 'none';
    let s;
    if (src && src.readyState === 'live') { s = new MediaStream([src.clone()]); this.own = false; }
    else {
      try { s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 320 }, height: { ideal: 240 }, frameRate: { ideal: 15, max: 30 } }, audio: false }); }
      catch (e) { return e && (e.name === 'NotAllowedError' || e.name === 'SecurityError') ? 'denied' : 'none'; }
      this.own = true;
    }
    const t = s.getVideoTracks()[0]; if (!t) { s.getTracks().forEach((x) => x.stop()); return 'none'; }
    t.addEventListener('ended', () => { if (this.stream === s) this.onStop(); });
    let L; try { L = await loadLandmarker('GPU'); } catch (e) { s.getTracks().forEach((x) => x.stop()); return 'lib'; }
    this.lm = L.lm; this.gpu = L.gpu; this.stream = s;
    const v = this.vid = document.createElement('video'); v.muted = true; v.playsInline = true; v.autoplay = true; v.srcObject = s;
    try { await v.play(); } catch (e) {}
    this.loop(); return 'ok';
  }
  loop() {
    clearTimeout(this._tm); if (!this.stream) return;
    const v = this.vid, t0 = performance.now();
    if (v && v.readyState >= 2 && v.videoWidth) {
      let r = null; try { r = this.lm.detectForVideo(v, t0); } catch (e) { r = null; }
      /* أول مرات تسخين (تجهيز الرسم) — ما نحسبها */
      const dt = performance.now() - t0; this.runs++; if (this.runs > 3) this.ms = this.ms ? this.ms * 0.9 + dt * 0.1 : dt;
      const cats = r && r.faceBlendshapes && r.faceBlendshapes[0] && r.faceBlendshapes[0].categories;
      if (cats) { const m = r.facialTransformationMatrixes && r.facialTransformationMatrixes[0]; fromBlend(cats, m && m.data, this.raw); this.v.set(this.raw); this.at = performance.now(); this.face = true; } else this.face = false;
    }
    /* كرت الشاشة بطيء بهالجهاز؟ نجرّب المعالج مرة وحدة، ونبقى على الأسرع */
    if (this.runs === 14 && this.gpu && this.ms > 24 && !this._cpuTry) { this._cpuTry = true; const gms = this.ms; loadLandmarker('CPU').then((L) => { if (!this.stream) return; const old = this.lm; this.lm = L.lm; this.gpu = false; this.runs = 0; this.ms = 0; this._gpuMs = gms; this._gpuLm = old; }).catch(() => {}); }
    if (this.runs === 14 && !this.gpu && this._gpuLm && this.ms > this._gpuMs) { this.lm = this._gpuLm; this.gpu = true; this._gpuLm = null; this.ms = this._gpuMs; }
    /* لو الجهاز بطيء نخفف (ما نبي نثقّل الرسم): ١٥ بالثانية، ولين ٨ */
    this.hz = this.ms > 28 ? 8 : this.ms > 16 ? 11 : 15;
    this._tm = setTimeout(() => this.loop(), Math.max(10, 1000 / this.hz - (performance.now() - t0)));
  }
  /* هل فيه قراءة حديثة؟ */
  fresh() { return this.on && this.face && performance.now() - this.at < 600; }
  stop() {
    clearTimeout(this._tm);
    if (this.stream) this.stream.getTracks().forEach((t) => t.stop());
    this.stream = null; this.face = false; if (this.vid) { this.vid.srcObject = null; this.vid = null; }
  }
}
