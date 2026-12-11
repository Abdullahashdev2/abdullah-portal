// 🌦️ طقس «عالم العوالم» (من فكرة رحّال): تختار الطقس والوقت لأي عالم — يتغيّر الضوء والضباب والسما والصوت، ويأثر على اللعب
import * as THREE from 'three';
export const WEATHERS = [['auto', 'حسب العالم'], ['clear', '☀️ صافي'], ['drizzle', '🌦️ رذاذ'], ['rain', '🌧️ مطر'], ['storm', '⛈️ عاصفة رعدية'], ['snow', '❄️ ثلج'], ['fog', '🌫️ ضباب'], ['ash', '🌋 رماد'], ['scary', '👻 مخيف']];
export const TIMES = [['auto', 'حسب العالم'], ['day', '🌞 نهار'], ['sunset', '🌇 غروب'], ['night', '🌙 ليل']];

export class Weather {
  constructor(scene) {
    this.scene = scene; this.wx = 'auto'; this.tod = 'auto'; this.flash = 0; this.boltT = 5;
    try { this.wx = localStorage.getItem('nw_wx') || 'auto'; this.tod = localStorage.getItem('nw_tod') || 'auto'; } catch (e) {}
    // جزيئات حول الكاميرا: مطر (خطوط)، ثلج، رماد
    const N = 1400, rg = new THREE.BufferGeometry(); this.rainPos = new Float32Array(N * 6); rg.setAttribute('position', new THREE.BufferAttribute(this.rainPos, 3));
    this.rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0xcfe3f5, transparent: true, opacity: 0.45, depthWrite: false })); this.rain.frustumCulled = false; this.rain.visible = false; scene.add(this.rain);
    const M = 1600, sg = new THREE.BufferGeometry(); this.dotPos = new Float32Array(M * 3); sg.setAttribute('position', new THREE.BufferAttribute(this.dotPos, 3));
    this.dots = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.14, transparent: true, opacity: 0.9, depthWrite: false })); this.dots.frustumCulled = false; this.dots.visible = false; scene.add(this.dots);
    this.seeded = false;
  }
  save() { try { localStorage.setItem('nw_wx', this.wx); localStorage.setItem('nw_tod', this.tod); } catch (e) {} }
  get custom() { return this.wx !== 'auto' || this.tod !== 'auto'; }
  /* نعدّل أجواء العالم (نسخة) حسب الطقس والوقت */
  eff(cfg) {
    if (!this.custom || cfg.cave) return cfg; // 🕳️ تحت الأرض ما فيه طقس
    const c = { ...cfg, sky: { ...cfg.sky }, fog: [...cfg.fog], sun: [...cfg.sun], hemi: [...cfg.hemi] }, mix = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), k).getHex();
    if (this.tod === 'day') { c.sky.elev = 42; c.exposure = Math.max(c.exposure, 0.55); c.sun = [0xfff4e0, 2.8]; c.hemi = [0xd9ecff, mix(c.hemi[1], 0x6b5a4a, 0.5), 1.1]; c.fog = [mix(c.fog[0], 0xbcd2e8, 0.6), c.fog[1]]; }
    if (this.tod === 'sunset') { c.sky.elev = 3; c.sky.ray = 2.4; c.sky.mie = 0.012; c.sun = [0xffa060, 2.4]; c.hemi = [0xffc7a0, 0x4a3524, 1.0]; c.fog = [mix(c.fog[0], 0xd08860, 0.6), c.fog[1] * 1.2]; }
    if (this.tod === 'night') { c.sky.elev = -4; c.exposure = c.exposure * 0.9; c.sun = [0x8fa8ff, 0.5]; c.hemi = [0x3a4a7a, 0x10131c, 0.55]; c.fog = [mix(c.fog[0], 0x0b1020, 0.8), c.fog[1] * 1.3]; c.night = true; }
    switch (this.wx) {
      case 'clear': c.fog[1] *= 0.6; c.storm = false; c.sky.turb = 3; break;
      case 'cloudy': c.fog = [mix(c.fog[0], 0x9aa3ad, 0.45), c.fog[1] * 1.25]; c.sun[1] *= 0.6; c.hemi[2] *= 0.92; c.storm = false; c.sky.turb = 10; break; /* ☁️ غائم (لـ«احكي قصتك»: بدون مطر) */
      case 'drizzle': c.fog = [mix(c.fog[0], 0x8796a5, 0.4), c.fog[1] * 1.3]; c.sun[1] *= 0.75; c.storm = false; break;
      case 'rain': c.fog = [mix(c.fog[0], 0x76828f, 0.55), c.fog[1] * 1.6]; c.sun[1] *= 0.55; c.hemi[2] *= 0.85; c.storm = false; break;
      case 'storm': c.fog = [mix(c.fog[0], 0x2a313b, 0.7), c.fog[1] * 2]; c.sun[1] *= 0.35; c.hemi[2] *= 0.7; c.storm = true; c.sky.turb = 14; break;
      case 'snow': c.fog = [mix(c.fog[0], 0xdde7f0, 0.7), c.fog[1] * 1.8]; c.hemi = [0xe8f1ff, 0x8a9bb0, c.hemi[2] * 1.1]; c.storm = false; break;
      case 'fog': c.fog = [mix(c.fog[0], c.night ? 0x1c1f2a : 0xaab3bd, 0.85), Math.max(0.03, c.fog[1] * 4)]; c.sun[1] *= 0.5; c.storm = false; break;
      case 'ash': c.fog = [mix(c.fog[0], 0x5a3a2a, 0.7), c.fog[1] * 2.2]; c.sun = [0xff8040, c.sun[1] * 0.6]; c.storm = false; break;
      case 'scary': c.sky.elev = -5; c.fog = [0x14101c, Math.max(0.025, c.fog[1] * 3)]; c.sun = [0x6060a0, 0.35]; c.hemi = [0x2a2040, 0x050308, 0.45]; c.storm = true; c.night = true; break;
    }
    return c;
  }
  // كم يغطي الطقس صوتك (المطر/العاصفة) وكم يقصّر نظر الحراس (الضباب/الثلج)
  get noiseMul() { return { rain: 0.6, storm: 0.45, drizzle: 0.85, snow: 0.8, scary: 0.7 }[this.wx] || 1; }
  get sightMul() { return { fog: 0.55, snow: 0.8, storm: 0.75, scary: 0.7, rain: 0.9, ash: 0.75 }[this.wx] || (this.tod === 'night' ? 0.8 : 1); }
  amb(def) { return { cloudy: 'breeze', rain: 'rain', drizzle: 'rain', storm: 'storm', snow: 'wind', fog: 'breeze', ash: 'fire', scary: 'scary', clear: 'breeze' }[this.wx] || def; }
  /* كل إطار: نحرّك الجزيئات حول الكاميرا + البرق */
  update(dt, cam, indoor) {
    const wx = this.wx, rainy = wx === 'rain' || wx === 'storm' || wx === 'drizzle', dotty = wx === 'snow' || wx === 'ash' || wx === 'scary';
    this.rain.visible = rainy && !indoor; this.dots.visible = dotty && !indoor;
    const c = cam.position, B = 22, H = 18;
    if (this.rain.visible) {
      const a = this.rainPos, n = wx === 'drizzle' ? 450 : wx === 'storm' ? 1400 : 1000, sp = wx === 'storm' ? 34 : 24, len = wx === 'storm' ? 0.9 : 0.6, wind = wx === 'storm' ? 6 : 1.5;
      for (let i = 0; i < 1400; i++) { const o = i * 6; if (i >= n) { a[o + 1] = a[o + 4] = -9999; continue; }
        if (!this.seeded || a[o + 1] < c.y - H / 2 || Math.abs(a[o] - c.x) > B || Math.abs(a[o + 2] - c.z) > B) { a[o] = c.x + (Math.random() - 0.5) * 2 * B; a[o + 1] = c.y + Math.random() * H - H / 3; a[o + 2] = c.z + (Math.random() - 0.5) * 2 * B; }
        a[o] += wind * dt; a[o + 1] -= sp * dt; a[o + 3] = a[o] - wind * 0.03; a[o + 4] = a[o + 1] + len; a[o + 5] = a[o + 2]; }
      this.rain.geometry.attributes.position.needsUpdate = true; this.rain.material.opacity = wx === 'storm' ? 0.55 : 0.4;
    }
    if (this.dots.visible) {
      const a = this.dotPos, ash = wx !== 'snow', vy = wx === 'snow' ? -1.6 : wx === 'ash' ? -0.5 : 0.35, t = performance.now() / 1000;
      this.dots.material.color.setHex(wx === 'snow' ? 0xffffff : wx === 'ash' ? 0xb7a89a : 0x9b7bff); this.dots.material.size = wx === 'snow' ? 0.13 : 0.09;
      for (let i = 0; i < 1600; i++) { const o = i * 3;
        if (!this.seeded || Math.abs(a[o + 1] - c.y) > H || Math.abs(a[o] - c.x) > B || Math.abs(a[o + 2] - c.z) > B) { a[o] = c.x + (Math.random() - 0.5) * 2 * B; a[o + 1] = c.y + (Math.random() - 0.5) * H; a[o + 2] = c.z + (Math.random() - 0.5) * 2 * B; }
        a[o] += Math.sin(t * 0.7 + i) * 0.5 * dt + (ash ? 0.3 : 0.2) * dt; a[o + 1] += vy * dt; a[o + 2] += Math.cos(t * 0.5 + i) * 0.4 * dt; }
      this.dots.geometry.attributes.position.needsUpdate = true;
    }
    this.seeded = true;
  }
}
