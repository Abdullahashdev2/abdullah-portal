// «وجهي الحقيقي» (مطفي دايماً إلا إذا شغّلته أنت): صورة الكاميرا الأمامية تروح مباشرة لشريكك بس (WebRTC بين الجهازين)،
// ما تنحفظ ولا تتسجل ولا تنرفع لأي مكان. عنده تطلع كصورة دافية ناعمة الحواف فوق راسك (مو مربع ملصوق)،
// وعندك مؤشر واضح «الكاميرا شغّالة» وزر إيقاف بضغطة وحدة.
import * as THREE from 'three';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (k, dt) => 1 - Math.exp(-k * dt);
const wrapA = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };

/* مسار فيديو فاضي نحجز فيه مكان الفيديو من أول المكالمة (بدون أي إطارات) — بعدين نبدّله بالكاميرا بدون إعادة تفاوض */
export function blankVideoTrack() {
  try { const c = document.createElement('canvas'); c.width = c.height = 16; c.getContext('2d').fillRect(0, 0, 16, 16); if (!c.captureStream) return null; return c.captureStream(0).getVideoTracks()[0] || null; } catch (e) { return null; }
}
/* إعدادات الإرسال: صغيرة وخفيفة (≤ ٣٢٠ بكسل، ≤ ١٥ إطار، ~٣٥٠ كيلوبت) */
export function tuneFaceSender(sender, track) {
  if (!sender || !sender.getParameters) return;
  try {
    const p = sender.getParameters(); if (!p.encodings || !p.encodings.length) p.encodings = [{}];
    const st = track && track.getSettings ? track.getSettings() : {}, big = Math.max(st.width || 320, st.height || 320);
    const e = p.encodings[0]; e.maxBitrate = 350000; e.maxFramerate = 15; e.scaleResolutionDownBy = Math.max(1, big / 320); p.degradationPreference = 'balanced';
    sender.setParameters(p).catch(() => {});
  } catch (e) {}
}

/* ---------- عندك: الكاميرا + المؤشر + معاينة صغيرة (معكوسة زي المراية) ---------- */
export class FaceCam {
  constructor(root, icons, onStop) {
    this.track = null; this.stream = null; this.onStop = onStop;
    const el = this.el = document.createElement('div'); el.className = 'lgCamOn lgGl'; el.hidden = true;
    el.innerHTML = '<video muted playsinline autoplay></video><i></i><span>الكاميرا شغّالة — شريكك يشوف وجهك</span><button type="button" aria-label="وقّف الكاميرا">' + icons + '</button>';
    root.appendChild(el); this.pv = el.querySelector('video'); el.querySelector('button').onclick = () => this.onStop();
  }
  get on() { return !!(this.track && this.track.readyState === 'live'); }
  async start() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return 'none';
    let s; try { s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 320 }, height: { ideal: 320 }, frameRate: { ideal: 15, max: 15 } }, audio: false }); }
    catch (e) { return e && (e.name === 'NotAllowedError' || e.name === 'SecurityError') ? 'denied' : 'none'; }
    const t = s.getVideoTracks()[0]; if (!t) { s.getTracks().forEach((x) => x.stop()); return 'none'; }
    try { t.contentHint = 'motion'; } catch (e) {}
    t.addEventListener('ended', () => { if (this.track === t) this.onStop(); });
    this.stream = s; this.track = t; this.pv.srcObject = s; this.pv.play().catch(() => {}); this.el.hidden = false; return 'ok';
  }
  stop() {
    if (this.stream) this.stream.getTracks().forEach((t) => t.stop());
    this.stream = null; this.track = null; this.pv.srcObject = null; this.el.hidden = true;
  }
}

/* ---------- عند شريكك: «صورة حيّة» ناعمة الحواف تتبع راسك ---------- */
export class FaceHolo {
  constructor(scene) {
    this.scene = scene; this.op = 0; this.want = 0; this.t = 0; this.vid = null; this.tex = null; this.mesh = null; this.track = null;
  }
  make() {
    const u = this.u = { uCrop: { value: new THREE.Vector4(0, 0, 1, 1) }, uOp: { value: 0 }, uT: { value: 0 }, uTint: { value: new THREE.Color(0xffd7a8) } };
    const m = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide });
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u);
      sh.fragmentShader = 'uniform vec4 uCrop;\nuniform float uOp;\nuniform float uT;\nuniform vec3 uTint;\n' + sh.fragmentShader
        .replace('#include <map_fragment>', `#ifdef USE_MAP
  vec4 sampledDiffuseColor = texture2D(map, uCrop.xy + vMapUv * uCrop.zw);
  #ifdef DECODE_VIDEO_TEXTURE
    sampledDiffuseColor = vec4(mix(pow(sampledDiffuseColor.rgb * 0.9478672986 + vec3(0.0521327014), vec3(2.4)), sampledDiffuseColor.rgb * 0.0773993808, vec3(lessThanEqual(sampledDiffuseColor.rgb, vec3(0.04045)))), sampledDiffuseColor.w);
  #endif
  diffuseColor *= sampledDiffuseColor;
  vec2 fp = vMapUv * 2.0 - 1.0;
  float fr = pow(pow(abs(fp.x), 2.4) + pow(abs(fp.y), 2.4), 1.0 / 2.4);
  diffuseColor.a *= (1.0 - smoothstep(0.6, 1.0, fr)) * uOp;
#endif`)
        .replace('#include <opaque_fragment>', `#ifdef USE_MAP
{
  vec2 fp = vMapUv * 2.0 - 1.0;
  float fr = pow(pow(abs(fp.x), 2.4) + pow(abs(fp.y), 2.4), 1.0 / 2.4);
  float rim = smoothstep(0.5, 0.88, fr) * (1.0 - smoothstep(0.9, 1.0, fr));
  outgoingLight = outgoingLight * vec3(1.05, 0.99, 0.93) * (0.975 + 0.025 * sin(vMapUv.y * 170.0 + uT * 2.2)) + uTint * rim * 0.32;
}
#endif
#include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 'lgFaceHolo1';
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.36), m); this.mesh.visible = false; this.mesh.renderOrder = 5; this.scene.add(this.mesh);
  }
  /* نعرض مسار فيديو الطرف الثاني (ما نسجله ولا ننسخه — يروح للكرت مباشرة) */
  show(track) {
    if (!track || track.kind !== 'video') return;
    if (!this.mesh) this.make();
    if (this.track !== track) {
      this.hideNow();
      const v = this.vid = document.createElement('video'); v.muted = true; v.playsInline = true; v.autoplay = true; v.srcObject = new MediaStream([track]); v.play().catch(() => {});
      this.tex = new THREE.VideoTexture(v); this.tex.colorSpace = THREE.SRGBColorSpace; this.mesh.material.map = this.tex; this.mesh.material.needsUpdate = true; this.track = track;
    }
    this.want = 1;
  }
  hide() { this.want = 0; }
  hideNow() {
    this.want = 0; this.op = 0; if (this.mesh) { this.mesh.visible = false; this.mesh.material.map = null; this.mesh.material.needsUpdate = true; }
    if (this.vid) { try { this.vid.pause(); this.vid.srcObject = null; } catch (e) {} this.vid = null; }
    if (this.tex) { this.tex.dispose(); this.tex = null; } this.track = null;
  }
  get live() { return !!(this.vid && this.vid.readyState >= 2 && this.vid.videoWidth); }
  /* كل فريم: فوق الراس شوي ولقدّام، وجهه للي يشوف (مع ميلان بسيط مع راس الشخص)، ويختفي إذا شفته من ورا */
  update(dt, av, cam) {
    if (!this.mesh) return;
    this.t += dt;
    const can = this.want && this.live && av;
    let vis = 0;
    if (can) {
      const head = av.h.head, p = head.getWorldPosition(this.mesh.position), q = new THREE.Quaternion(); head.getWorldQuaternion(q);
      const hf = new THREE.Vector3(0, 0, 1).applyQuaternion(q); hf.y = 0; hf.normalize();
      const dx = cam.position.x - p.x, dz = cam.position.z - p.z, dl = Math.hypot(dx, dz) || 1, toCam = Math.atan2(dx, dz), hy = Math.atan2(hf.x, hf.z);
      const facing = hf.x * dx + hf.z * dz; vis = facing > -0.15 * dl ? 1 : 0;
      /* الصورة قدّام الوجه (بين الراس والكاميرا) عشان تغطيه من أي زاوية أمامية، وتلف شوي مع الراس */
      const yw = hy + wrapA(toCam - hy) * 0.85; p.x += Math.sin(yw) * 0.21; p.z += Math.cos(yw) * 0.21; p.y += 0.03;
      this.mesh.rotation.set(0, yw, 0);
      const v = this.vid, a = v.videoWidth / Math.max(1, v.videoHeight), A = 0.3 / 0.36, c = this.u.uCrop.value;
      if (a > A) { const w = A / a; c.set((1 - w) / 2, 0, w, 1); } else { const hh = a / A; c.set(0, (1 - hh) / 2, 1, hh); }
    }
    this.op += ((can ? vis : 0) - this.op) * ease(can && vis ? 5 : 8, dt);
    this.mesh.visible = this.op > 0.01; if (this.u) { this.u.uOp.value = this.op; this.u.uT.value = this.t; }
    if (!this.want && this.op < 0.01 && this.vid) this.hideNow();
  }
}
