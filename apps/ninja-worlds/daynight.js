// 🌅 ليل ونهار بالوادي + 🏮 فوانيس الغروب (المرحلة ٤٩.٦)
// اليوم ٩ دقايق: نهار طويل، غروب ترتفع فيه الفوانيس (فانوس عن كل متسابق طاح هاليوم)، ليل مظلم (الكل يشوف أقل)، وفجر.
import * as THREE from 'three';

const own = (m) => { m.userData.own = true; return m; };
const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// أطوال المراحل (ثواني)
export const DAY = { day: 300, dusk: 50, dark: 20, night: 130, dawn: 40 };
const CYCLE = DAY.day + DAY.dusk + DAY.dark + DAY.night + DAY.dawn;

export function addDayNight(K, L, ctx) {
  const { cfg } = ctx, P = () => L.P, G = () => L.P && L.P.g, say = (t) => L.survApi && L.survApi.say(t);
  // ثلاث «لقطات» للأجواء: النهار (من إعدادات العالم)، الغروب، والليل
  const col = (h) => new THREE.Color(h);
  const D = { elev: cfg.sky.elev, ray: cfg.sky.ray, mie: cfg.sky.mie, exp: cfg.exposure, sun: col(cfg.sun[0]), sunI: cfg.sun[1], hc: col(cfg.hemi[0]), hg: col(cfg.hemi[1]), hi: cfg.hemi[2], fc: col(cfg.fog[0]), fd: cfg.fog[1] };
  const S = { elev: 2, ray: 2.4, mie: 0.01, exp: cfg.exposure * 0.95, sun: col(0xffa66e), sunI: 1.7, hc: col(0xf2c6b0), hg: col(0x4a4034), hi: 0.95, fc: col(0xd8b0a0), fd: cfg.fog[1] * 1.1 };
  const N = { elev: -6, ray: 0.6, mie: 0.004, exp: cfg.exposure * 0.85, sun: col(0x7d95e8), sunI: 0.55, hc: col(0x3a4c7e), hg: col(0x10141f), hi: 0.55, fc: col(0x141c34), fd: cfg.fog[1] * 1.35 };
  /* 🌙 الاستكشاف: ليل قمري صافي تشوف فيه (مو ظلام المباراة) */
  if (L.explore) Object.assign(N, { sunI: 1.15, hi: 1.0, exp: cfg.exposure * 1.08, sun: col(0x9fb6ff), hc: col(0x5670b8), hg: col(0x1c2540), fc: col(0x1d2a4c) });
  const cur = { sun: new THREE.Color(), hc: new THREE.Color(), hg: new THREE.Color(), fc: new THREE.Color() };
  const lerp = (a, b, k) => { const o = {}; for (const key of ['elev', 'ray', 'mie', 'exp', 'sunI', 'hi', 'fd']) o[key] = a[key] + (b[key] - a[key]) * k; cur.sun.copy(a.sun).lerp(b.sun, k); cur.hc.copy(a.hc).lerp(b.hc, k); cur.hg.copy(a.hg).lerp(b.hg, k); cur.fc.copy(a.fc).lerp(b.fc, k); return o; };

  const clock = { t: 40, day: 1, phase: 'day', night: 0, lanternsDone: false, at: { day: 120, sunset: DAY.day + 14, night: DAY.day + DAY.dusk + DAY.dark + 60 } }; L.dayClock = clock;
  L.fallenToday = [];
  // ✨ نجوم الليل (رسمة وحدة)
  const starG = new THREE.BufferGeometry(), sp = []; for (let i = 0; i < 700; i++) { const u = Math.random(), v = Math.random() * 0.9 + 0.08, th = u * Math.PI * 2, ph = Math.acos(1 - v); sp.push(Math.sin(ph) * Math.cos(th) * 900, Math.cos(ph) * 900, Math.sin(ph) * Math.sin(th) * 900); }
  starG.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  const starM = own(new THREE.PointsMaterial({ color: 0xdfe8ff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }));
  const stars = new THREE.Points(starG, starM); stars.frustumCulled = false; stars.userData.nobatch = true; stars.renderOrder = -1; L.add(stars);

  // 🕐 ساعة صغيرة فوق الأشرطة
  const hud = document.getElementById('survHud'), tag = document.createElement('div');
  tag.style.cssText = 'font:800 11px system-ui,Tahoma,sans-serif;color:#fde68a;background:#0007;border-radius:9px;padding:2px 8px;width:max-content;text-shadow:0 1px 2px #000';
  if (hud) hud.insertBefore(tag, hud.firstChild);
  const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
  const drawTag = () => { const ph = clock.phase, left = Math.max(0, Math.ceil(DAY.day - clock.t)); tag.textContent = (ph === 'day' ? '☀️' : ph === 'dusk' ? '🌇' : ph === 'dawn' ? '🌄' : '🌙') + ' اليوم ' + AR(clock.day) + (ph === 'day' && left < 60 ? ' • الغروب بعد ' + AR(left) + ' ث' : ph === 'night' || ph === 'dark' ? ' • ليل' : ''); };

  /* ---------- 🏮 الفوانيس ---------- */
  const lanTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 96; const g = c.getContext('2d');
    const r = g.createRadialGradient(32, 52, 2, 32, 52, 34); r.addColorStop(0, 'rgba(255,240,190,1)'); r.addColorStop(0.35, 'rgba(255,170,60,.9)'); r.addColorStop(1, 'rgba(255,120,20,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 96);
    g.fillStyle = 'rgba(255,200,120,.95)'; g.beginPath(); g.moveTo(20, 30); g.quadraticCurveTo(32, 12, 44, 30); g.lineTo(42, 70); g.quadraticCurveTo(32, 76, 22, 70); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,230,1)'; g.beginPath(); g.arc(32, 64, 5, 0, 7); g.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const lanM = own(new THREE.SpriteMaterial({ map: lanTex, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
  const lanterns = [];
  function release(list) {
    const pl = P(); const names = list.map((f) => '«' + f.name + '»');
    if (!list.length) { say('🌇 غربت الشمس… وما طاح أحد اليوم. السما فاضية من الفوانيس'); return; }
    say('🏮 غربت الشمس… ارتفعت ' + AR(list.length) + ' فوانيس بالسما، عن اللي طاحوا اليوم: ' + names.slice(0, 8).join('، ') + (names.length > 8 ? '…' : ''));
    list.forEach((f, i) => {
      // يطلع من مكان ما طاح، والبعيد جداً نقرّبه شوي عشان تشوفه
      let x = f.x, z = f.z; if (pl) { const dx = x - pl.pos.x, dz = z - pl.pos.z, d = Math.hypot(dx, dz); const k = d > 150 ? 150 : d < 45 ? 45 + (i % 4) * 8 : d; const ux = d > 0.1 ? dx / d : Math.sin(i * 2.4), uz = d > 0.1 ? dz / d : Math.cos(i * 2.4); x = pl.pos.x + ux * k; z = pl.pos.z + uz * k; }
      const s = new THREE.Sprite(lanM); s.scale.set(1.6, 2.4, 1); s.userData.nobatch = true; const y0 = (L.terrain ? L.terrain.h(x, z) : 0) + 1.5; s.position.set(x, y0, z); s.visible = false; L.add(s);
      lanterns.push({ s, x, z, y0, delay: i * 1.3, t: 0, ph: Math.random() * 6, name: f.name });
    });
    const g = G(); if (g && g.sfx && g.sfx.tone) { [392, 494, 587, 523].forEach((f, i) => setTimeout(() => g.sfx.tone(f, f * 1.002, 0.9, 'sine', 0.05), i * 650)); }
  }
  L.releaseLanterns = release;

  /* ---------- ⏱️ كل إطار ---------- */
  let tagT = 0, envOff = false;
  L.anim.push((dt) => {
    if (!L.started || (L.train && !L.explore)) { applyAt(clock.t); return; } /* 🌿 الاستكشاف: الوقت يمشي (غروب ونجوم) */ // قبل الانطلاق الوقت واقف (صباح)
    clock.t += dt;
    if (clock.t >= CYCLE) { clock.t -= CYCLE; clock.day++; clock.lanternsDone = false; L.fallenToday = []; say('🌄 طلع الفجر… اليوم ' + AR(clock.day) + ' بدأ. الندى على الورد'); }
    const t = clock.t, d1 = DAY.day, d2 = d1 + DAY.dusk, d3 = d2 + DAY.dark, d4 = d3 + DAY.night;
    clock.phase = t < d1 ? 'day' : t < d2 ? 'dusk' : t < d3 ? 'dark' : t < d4 ? 'night' : 'dawn';
    if (clock.phase === 'dusk' && !clock.lanternsDone && t > d1 + 12) { clock.lanternsDone = true; release(L.fallenToday.slice()); }
    if (clock.phase === 'day' && t > d1 - 30 && !clock.warned && L.explore) { clock.warned = clock.day; say('🌇 الشمس بتغيب بعد شوي… جهّز نفسك لغروب حلو'); }
    if (clock.phase === 'day' && t > d1 - 30 && !clock.warned) { clock.warned = clock.day; (L.guide ? L.guide({ id: 'v_night', ico: '🌇', title: 'الشمس بتغيب', short: '🌇 الشمس بتغيب بعد شوي…', lines: ['بعد نص دقيقة تغيب الشمس، وبالليل الكل يشوف أقل.', 'التخبّي بالليل أسهل… بس انتبه، أنت بعد ما تشوف زين.', '🏮 بالغروب ترتفع فوانيس للي طاحوا اليوم.'] }) : say('🌇 الشمس بتغيب بعد شوي… بالليل الكل يشوف أقل، والتخبّي أسهل')); }
    if (clock.phase === 'dawn') clock.warned = 0;
    applyAt(t);
    // الفوانيس تطلع وتتمايل
    for (let i = lanterns.length - 1; i >= 0; i--) { const l = lanterns[i]; if (l.delay > 0) { l.delay -= dt; continue; } l.s.visible = true; l.t += dt;
      l.s.position.set(l.x + Math.sin(l.t * 0.4 + l.ph) * 2 + l.t * 0.25, l.y0 + l.t * 0.55 + Math.sin(l.t * 1.3 + l.ph) * 0.2, l.z + Math.cos(l.t * 0.3 + l.ph) * 2);
      const k = 0.85 + Math.sin(l.t * 7 + l.ph) * 0.15; l.s.material.opacity = 1; l.s.scale.set((1.6 * k + l.t * 0.02) * 2.3, (2.4 * k + l.t * 0.03) * 2.3, 1);
      if (l.t > 150) { l.s.removeFromParent(); lanterns.splice(i, 1); } }
    if ((tagT -= dt) <= 0) { tagT = 1; drawTag(); }
  });
  function applyAt(t) {
    const g = G(); if (!g || !g.atmo) return; const A = g.atmo, d1 = DAY.day, d2 = d1 + DAY.dusk, d3 = d2 + DAY.dark, d4 = d3 + DAY.night;
    let o, night;
    if (t < d1 - 40) { o = lerp(D, D, 0); night = 0; }
    else if (t < d1) { o = lerp(D, S, ss(d1 - 40, d1, t) * 0.5); night = 0; }
    else if (t < d2) { o = lerp(D, S, 0.5 + ss(d1, d2, t) * 0.5); night = 0; }
    else if (t < d3) { const k = ss(d2, d3, t); o = lerp(S, N, Math.min(1, k * 1.4)); night = k; }
    else if (t < d4) { o = lerp(N, N, 0); night = 1; }
    else { const k = ss(d4, CYCLE, t); o = k < 0.5 ? lerp(N, S, k * 2) : lerp(S, D, (k - 0.5) * 2); night = 1 - k; }
    clock.night = night; L.night = night;
    const u = A.sky.material.uniforms, az = THREE.MathUtils.degToRad(cfg.sky.azim + (t / CYCLE) * 60);
    A.sunDir.setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - o.elev), az); u.sunPosition.value.copy(A.sunDir); u.rayleigh.value = o.ray; u.mieCoefficient.value = o.mie;
    // الظل: الشمس بالنهار، والقمر (من الجهة الثانية) بالليل
    const le = night > 0.5 ? 42 : Math.max(o.elev, 24); A.lightDir.setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - le), night > 0.5 ? az + Math.PI : az);
    A.sun.color.copy(cur.sun); A.sun.intensity = o.sunI; A.hemi.color.copy(cur.hc); A.hemi.groundColor.copy(cur.hg); A.hemi.intensity = o.hi;
    A.renderer.toneMappingExposure = o.exp; const sc = A.scene; if (sc.fog) { sc.fog.color.copy(cur.fc); sc.fog.density = o.fd; } if (sc.background && sc.background.isColor) sc.background.copy(cur.fc);
    starM.opacity = Math.max(0, night - 0.2) * 1.2;
    // لمعة السما المنعكسة (نطفيها بالليل عشان الأشياء ما تلمع بنور النهار)
    if (night > 0.6 && !envOff) { envOff = sc.environment || true; sc.environment = null; } else if (night < 0.4 && envOff) { if (envOff !== true) sc.environment = envOff; envOff = false; }
  }
  L.onDispose = L.onDispose || []; L.onDispose.push(() => { const g = G(); if (envOff && envOff !== true && g && g.atmo) g.atmo.scene.environment = envOff; });
  drawTag();
}
