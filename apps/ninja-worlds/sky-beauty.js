/* 🌅 «جمال السما» (المرحلة 60.9): سما الساحة صارت حيّة — نهار، غروب ذهبي، ليل بنجوم وقمر وشهب، وفجر.
   وبالنهار أسراب طيور تلف بين الجزر. و«ساعة السما» بالساحة: ✋ تقدّم الوقت (للي يبي يشوف الليل على طول).
   كل شي يمشي بالثواني (dt)، واليوم كامل ٦ دقايق و٢٠ ثانية. */
import * as THREE from 'three';
import { cloudTex } from './fx.js';
const V = THREE.Vector3;
const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export const SKYDAY = { day: 200, dusk: 45, night: 100, dawn: 35 };
const CYCLE = SKYDAY.day + SKYDAY.dusk + SKYDAY.night + SKYDAY.dawn;
export const DIAL = { x: -15.5, z: 4 };

export function addSkyBeauty(K, L, S, lite) {
  const col = (h) => new THREE.Color(h);
  let D = null, Su = null, N = null; /* اللقطات تنبني أول إطار (نحتاج إعدادات العالم) */
  const build = (cfg) => {
    D = { elev: cfg.sky.elev, ray: cfg.sky.ray, mie: cfg.sky.mie, exp: cfg.exposure, sun: col(cfg.sun[0]), sunI: cfg.sun[1], hc: col(cfg.hemi[0]), hg: col(cfg.hemi[1]), hi: cfg.hemi[2], fc: col(cfg.fog[0]) };
    Su = { elev: 1.5, ray: 2.8, mie: 0.012, exp: cfg.exposure * 1.05, sun: col(0xffa060), sunI: 2.2, hc: col(0xffc9a0), hg: col(0x5a3a40), hi: 0.95, fc: col(0xe8a07a) };
    N = { elev: -7, ray: 0.5, mie: 0.004, exp: cfg.exposure * 1.15, sun: col(0x9fb6ff), sunI: 1.0, hc: col(0x5670b8), hg: col(0x2c3866), hi: 0.95, fc: col(0x1a2444) };
  };
  const cur = { sun: new THREE.Color(), hc: new THREE.Color(), hg: new THREE.Color(), fc: new THREE.Color() };
  const mix = (a, b, k) => { const o = {}; for (const key of ['elev', 'ray', 'mie', 'exp', 'sunI', 'hi']) o[key] = a[key] + (b[key] - a[key]) * k; cur.sun.copy(a.sun).lerp(b.sun, k); cur.hc.copy(a.hc).lerp(b.hc, k); cur.hg.copy(a.hg).lerp(b.hg, k); cur.fc.copy(a.fc).lerp(b.fc, k); return o; };

  const clock = { t: 0, phase: 'day', night: 0, at: { day: 80, sunset: SKYDAY.day + 17, night: SKYDAY.day + SKYDAY.dusk + 32 } }; L.calmClock = clock;
  L.skyClock = clock;
  L.fogBase = new THREE.Color(); /* الكوكب الأحمر يلوّن الضباب فوق هذا اللون */

  /* ✨ النجوم (رسمة وحدة) */
  const sp = []; for (let i = 0; i < (lite ? 400 : 900); i++) { const th = Math.random() * Math.PI * 2, ph = Math.acos(1 - (Math.random() * 0.92 + 0.06)); sp.push(Math.sin(ph) * Math.cos(th) * 1800, Math.cos(ph) * 1800, Math.sin(ph) * Math.sin(th) * 1800); }
  const starG = new THREE.BufferGeometry(); starG.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  const starM = new THREE.PointsMaterial({ color: 0xe6edff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }); starM.userData.own = true;
  const stars = new THREE.Points(starG, starM); stars.frustumCulled = false; stars.userData.nobatch = true; stars.userData.dyn = true; stars.userData.keepVis = true; stars.renderOrder = -1; stars.visible = false; L.add(stars);

  /* 🌙 القمر: قرص + هالة، عكس الشمس */
  const moonTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    const r = g.createRadialGradient(64, 64, 10, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,245,1)'); r.addColorStop(0.42, 'rgba(240,244,255,1)'); r.addColorStop(0.47, 'rgba(200,215,255,.35)'); r.addColorStop(1, 'rgba(160,180,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    g.fillStyle = 'rgba(190,200,225,.45)'; [[52, 50, 7], [74, 62, 5], [60, 76, 6], [80, 46, 3]].forEach(([x, y, s]) => { g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const moonM = new THREE.SpriteMaterial({ map: moonTex, transparent: true, depthWrite: false, fog: false, toneMapped: false, opacity: 0 }); moonM.userData.own = true;
  const moon = new THREE.Sprite(moonM); moon.scale.set(210, 210, 1); moon.userData.nobatch = true; moon.userData.dyn = true; moon.userData.keepVis = true; moon.visible = false; L.add(moon);

  /* 🌠 الشهب: شريط واحد نعيد استخدامه */
  const shM = new THREE.MeshBasicMaterial({ color: 0xfff7d6, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide, forceSinglePass: true }); shM.userData.own = true;
  /* شريطين متقاطعين (ما يختفي لو شفته من الجنب) */
  const shA = new THREE.PlaneGeometry(1, 1), shB = new THREE.PlaneGeometry(1, 1); shB.rotateX(Math.PI / 2);
  const shG = new THREE.BufferGeometry(); { const pa = [...shA.attributes.position.array, ...shB.attributes.position.array]; shG.setAttribute('position', new THREE.Float32BufferAttribute(pa, 3)); shG.setIndex([0, 2, 1, 2, 3, 1, 4, 6, 5, 6, 7, 5]); } shG.translate(0.5, 0, 0); shA.dispose(); shB.dispose();
  const shoot = new THREE.Mesh(shG, shM); shoot.userData.nobatch = true; shoot.userData.dyn = true; shoot.userData.keepVis = true; shoot.visible = false; shoot.frustumCulled = false; L.add(shoot);
  const sh = { t: 0, life: 0, wait: 6, a: new V(), d: new V(), seen: 0 };

  /* 🐦 أسراب الطيور (نسخ جماعية = رسمة وحدة): ٣ أسراب تلف بين الجزر */
  const birdG = new THREE.BufferGeometry();
  birdG.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.35, -1, 0.0, -0.25, 0, 0, -0.15, 0, 0, 0.35, 0, 0, -0.15, 1, 0.0, -0.25], 3)); birdG.computeVertexNormals();
  const birdM = new THREE.MeshBasicMaterial({ color: 0x2b2f3a, side: THREE.DoubleSide }); birdM.userData.own = true;
  /* رفرفة الأجنحة داخل الشيدر: طرف الجناح يطلع وينزل (كل طير بوقته) */
  const flapT = { value: 0 };
  birdM.onBeforeCompile = (sh0) => { sh0.uniforms.flapT = flapT; sh0.vertexShader = 'uniform float flapT;\n' + sh0.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y += abs(position.x) * sin(flapT * 9.0 + float(gl_InstanceID) * 1.7) * 0.55;'); };
  birdM.customProgramCacheKey = () => 'skyBirdFlap';
  const FL = lite ? 2 : 3, PER = 9, birds = new THREE.InstancedMesh(birdG, birdM, FL * PER);
  birds.userData.nobatch = true; birds.frustumCulled = false; L.add(birds);
  const flocks = [...Array(FL)].map((_, i) => ({ R: 70 + i * 45, y: 34 + i * 9, w: (i % 2 ? -1 : 1) * (0.07 - i * 0.012), a: i * 2.1, off: [...Array(PER)].map((__, j) => new V(((j % 2) * 2 - 1) * Math.ceil(j / 2) * 1.6, Math.sin(j) * 0.4, -Math.ceil(j / 2) * 1.5)) }));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new V(), p = new V();

  /* 🕰️ ساعة السما: عمود وقرص ذهبي. ✋ تقدّم الوقت للمرحلة الجاية */
  K.column({ x: DIAL.x, y: 0, z: DIAL.z, h: 1.2, r: 0.35, m: 'marble' });
  const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.1, 24), new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.7, roughness: 0.3, emissive: 0x7c4a03, emissiveIntensity: 0.3 }));
  dial.material.userData.own = true; dial.position.set(DIAL.x, 1.27, DIAL.z); dial.userData.nobatch = true; L.add(dial);
  const hand = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.62), new THREE.MeshStandardMaterial({ color: 0x1e293b })); hand.material.userData.own = true;
  hand.geometry.translate(0, 0, 0.28); hand.position.set(DIAL.x, 1.35, DIAL.z); hand.userData.nobatch = true; hand.userData.dyn = true; L.add(hand);
  const NEXT = () => { const t = clock.t, a = SKYDAY.day, b = a + SKYDAY.dusk, c = b + SKYDAY.night; return t < a - 25 ? [a - 25, '🌇 قدّمنا الوقت… الشمس بتغيب'] : t < b - 10 ? [b + 2, '🌙 قدّمنا الوقت… جا الليل'] : t < c ? [c, '🌄 قدّمنا الوقت… طلع الفجر'] : [0, '☀️ رجع النهار']; };
  const dialU = K.usable({ pos: new V(DIAL.x, 0, DIAL.z), r: 1.6, label: '🕰️ قدّم وقت السما', use: () => { const [t, msg] = NEXT(); clock.t = t; L.say(msg); L.tone && L.tone(523, 0.4, 0, 0.12); L.tone && L.tone(784, 0.5, 0.12, 0.1); } });

  /* ☁️ الغيم: أبيض بالنهار، ذهبي وردي بالغروب، رمادي أزرق بالليل (كان يضوي بالليل) */
  let clouds = null; const cNight = col(0x2c3654), cWarm = col(0xffb08a);
  const findClouds = () => { clouds = []; const ct = cloudTex(); L.group.traverse((o) => { const m = o.material; if (m && m.map === ct && m.color && !clouds.some((c) => c.m === m)) clouds.push({ m, c0: m.color.clone() }); }); };
  let saidDusk = false, saidNight = false, envOff = false, wasNight = false;
  const G = () => L.player && L.player.g;
  function apply(dt, tm) {
    const g = G(); if (!g || !g.atmo || !L.cfg) return;
    if (!D) build(L.cfg);
    const A = g.atmo, t = clock.t, a = SKYDAY.day, b = a + SKYDAY.dusk, c = b + SKYDAY.night;
    let o, night;
    if (t < a - 40) { o = mix(D, D, 0); night = 0; }
    else if (t < a) { o = mix(D, Su, ss(a - 40, a, t) * 0.55); night = 0; }
    else if (t < b) { const k = ss(a, b, t); o = k < 0.6 ? mix(D, Su, 0.55 + k / 0.6 * 0.45) : mix(Su, N, (k - 0.6) / 0.4); night = ss(0.6, 1, k); }
    else if (t < c) { o = mix(N, N, 0); night = 1; }
    else { const k = ss(c, CYCLE, t); o = k < 0.5 ? mix(N, Su, k * 2) : mix(Su, D, (k - 0.5) * 2); night = 1 - ss(0, 0.5, k); }
    clock.night = night; clock.phase = t < a ? 'day' : t < b ? 'dusk' : t < c ? 'night' : 'dawn'; L.night = night;
    const u = A.sky.material.uniforms, az = THREE.MathUtils.degToRad(L.cfg.sky.azim + (t / CYCLE) * 50);
    A.sunDir.setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - o.elev), az); u.sunPosition.value.copy(A.sunDir); u.rayleigh.value = o.ray; u.mieCoefficient.value = o.mie;
    const le = night > 0.5 ? 40 : Math.max(o.elev, 22); A.lightDir.setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - le), night > 0.5 ? az + Math.PI : az);
    A.sun.color.copy(cur.sun); A.sun.intensity = o.sunI; A.hemi.color.copy(cur.hc); A.hemi.groundColor.copy(cur.hg); A.hemi.intensity = o.hi;
    A.renderer.toneMappingExposure = o.exp;
    const sc0 = A.scene; L.fogBase.copy(cur.fc); if (sc0.fog) sc0.fog.color.copy(cur.fc);
    if (night > 0.6 && !envOff) { envOff = sc0.environment || true; sc0.environment = null; } else if (night < 0.4 && envOff) { if (envOff !== true) sc0.environment = envOff; envOff = false; }
    /* النجوم والقمر يتبعون الكاميرا (بعيدين جداً) */
    const P = L.player.pos;
    starM.opacity = Math.max(0, night - 0.15) * 1.15; stars.visible = starM.opacity > 0.01; stars.position.copy(P); stars.rotation.y = tm * 0.004;
    moonM.opacity = Math.max(0, night - 0.1); moon.visible = moonM.opacity > 0.01;
    if (moon.visible) { const mx = -A.sunDir.x, mz = -A.sunDir.z, l = Math.hypot(mx, mz) || 1; moon.position.set(P.x + mx / l * 1300, P.y + 900, P.z + mz / l * 1300); }
    hand.rotation.y = -(t / CYCLE) * Math.PI * 2;
    if (!clouds) findClouds();
    const warm = Math.max(0, 1 - Math.abs(t - (a + 12)) / 40, 1 - Math.abs(t - (c + 14)) / 26) * (1 - night * 0.6);
    for (const cl of clouds) cl.m.color.copy(cl.c0).lerp(cWarm, warm * 0.55).lerp(cNight, night * 0.85);
    if (clock.phase === 'dusk' && !saidDusk) { saidDusk = true; L.say('🌇 الشمس تغيب على سما العوالم… انتظر النجوم ✨'); }
    if (night > 0.95 && !wasNight) { wasNight = true; if (!saidNight) { saidNight = true; L.say('🌙 جا الليل! شوف القمر والشهب 🌠'); } if (!S.skyNight) { S.skyNight = true; L.coins && L.coins(20, P.clone().add(new V(0, 2, 0))); L.persist && L.persist(); } }
    if (night < 0.05) wasNight = false;
  }
  /* لازم يشتغل قبل الكوكب (هو يلوّن الضباب فوق لوننا) */
  L.anim.unshift((dt, tm) => {
    if (L.started !== false) { clock.t += dt; if (clock.t >= CYCLE) { clock.t -= CYCLE; saidDusk = false; } }
    apply(dt, tm);
    const night = clock.night, P = L.player && L.player.pos;
    /* 🐦 الطيور: بالنهار بس */
    const bv = night < 0.5; birds.visible = bv;
    if (bv) {
      flapT.value = tm; let n = 0;
      for (const f of flocks) {
        f.a += f.w * dt; const cx = Math.sin(f.a) * f.R, cz = Math.cos(f.a) * f.R, yaw = f.a + (f.w > 0 ? Math.PI / 2 : -Math.PI / 2);
        for (let j = 0; j < PER; j++) {
          const o = f.off[j], cy = Math.cos(yaw), sy = Math.sin(yaw);
          p.set(cx + o.x * cy + o.z * sy, f.y + o.y + Math.sin(tm * 0.7 + j) * 0.5, cz - o.x * sy + o.z * cy);
          e.set(0, yaw, 0); q.setFromEuler(e); sc.set(1.1, 1, 1.1); m4.compose(p, q, sc); birds.setMatrixAt(n++, m4);
        }
      }
      birds.instanceMatrix.needsUpdate = true;
    }
    /* 🌠 شهاب كل ٥–١١ ثانية بالليل */
    if (night > 0.7 && P) {
      if (sh.life <= 0) { if ((sh.wait -= dt) <= 0) { sh.wait = 5 + Math.random() * 6; sh.life = 1.1; sh.t = 0; const th = Math.random() * Math.PI * 2; sh.a.set(P.x + Math.sin(th) * 700, P.y + 420 + Math.random() * 200, P.z + Math.cos(th) * 700); sh.d.set(Math.cos(th) * 0.9, -0.35, -Math.sin(th) * 0.9).normalize(); sh.seen++; } }
      else { sh.t += dt; sh.life -= dt; const k = sh.t / 1.1; shoot.visible = true; shM.opacity = Math.sin(Math.min(1, k) * Math.PI) * 0.95;
        shoot.position.copy(sh.a).addScaledVector(sh.d, k * 520); shoot.scale.set(150 * (0.4 + k), 5, 1);
        shoot.quaternion.setFromUnitVectors(new V(1, 0, 0), sh.d.clone().negate()); if (sh.life <= 0) shoot.visible = false; }
    } else if (shoot.visible) shoot.visible = false;
  });
  L.onDispose = L.onDispose || []; L.onDispose.push(() => { const g = G(); if (envOff && envOff !== true && g && g.atmo) g.atmo.scene.environment = envOff; moonTex.dispose(); });
  L.skyBeauty = { clock, CYCLE, birds, stars, moon, dialU, sh };
}
