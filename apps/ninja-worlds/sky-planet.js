// 🔴 «الكوكب الأحمر» (المرحلة 60.5): كوكب صغير أحمر معلّق فوق السما (يبان من الساحة).
// توصله بـ«جسر الريح الأحمر» (عمود هوا من الساحة لين حافته) أو بالطيران.
// فوقه: جاذبية خفيفة (تنط ٥ متر!)، حفر ونيازك وبركان قديم، وزوابع غبار ترفعك، و٦ «بلّورات حمرا» تشغّل فيها «المحطة المهجورة».
import * as THREE from 'three';
const V = THREE.Vector3;
export const MARS = { x: 40, z: 230, y: 190, R: 100 };
const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const LOWG = 0.38;
/* الحفر (نسبة لمركز الكوكب) */
const CRATERS = [{ x: -40, z: 30, r: 16, d: 6 }, { x: 30, z: 45, r: 11, d: 4.5 }, { x: -20, z: -50, r: 20, d: 7 }, { x: 55, z: -5, r: 8, d: 3 }, { x: -62, z: -18, r: 9, d: 3.5 }, { x: 5, z: 70, r: 7, d: 2.5 }];
const VOLC = { x: 25, z: -22, r: 30, h: 26, cr: 7 };
const STATION = { x: -30, z: 62 };

function marsLocal(x, z) {
  let h = 1.2 * Math.sin(x * 0.15 + z * 0.05) + 0.7 * Math.sin(x * 0.04 - z * 0.11 + 2);
  for (const c of CRATERS) { const d = Math.hypot(x - c.x, z - c.z); if (d < c.r) h -= c.d * (1 - (d / c.r) ** 2); h += c.d * 0.45 * Math.exp(-(((d - c.r) / (c.r * 0.22)) ** 2)); }
  const dv = Math.hypot(x - VOLC.x, z - VOLC.z); h += VOLC.h * sstep(VOLC.r, 0, dv) - (dv < VOLC.cr ? (VOLC.cr - dv) * 1.3 : 0);
  const ds = Math.hypot(x - STATION.x, z - STATION.z); if (ds < 14) h += (0 - h) * sstep(14, 9, ds);
  const r = Math.hypot(x, z); h -= sstep(MARS.R - 10, MARS.R, r) * 9; /* حافة مدوّرة */
  return h;
}
export const marsH = (x, z) => MARS.y + marsLocal(x - MARS.x, z - MARS.z);
const inDisk = (x, z) => Math.hypot(x - MARS.x, z - MARS.z) < MARS.R;

export function addSkyPlanet(K, L, S, lite) {
  S.marsC = S.marsC || {};
  /* 🟠 السطح: شبكة دائرية (رسمة وحدة) بألوان الصدأ */
  const NR = lite ? 34 : 48, NS = lite ? 64 : 96, P = [], C = [], I = [], c = new THREE.Color();
  const rust = new THREE.Color(0xb5532c), dark = new THREE.Color(0x6e2a14), dust = new THREE.Color(0xd99a6c);
  for (let i = 0; i <= NR; i++) { const r = (i / NR) * MARS.R; for (let j = 0; j < (i ? NS : 1); j++) {
    const a = (j / NS) * Math.PI * 2, lx = Math.sin(a) * r, lz = Math.cos(a) * r, h = marsLocal(lx, lz); P.push(MARS.x + lx, MARS.y + h, MARS.z + lz);
    c.copy(rust).lerp(dust, 0.5 + 0.5 * Math.sin(lx * 0.09) * Math.cos(lz * 0.07)); if (h < -1.5) c.lerp(dark, sstep(-1.5, -5, h)); if (h > 8) c.lerp(dark, 0.35); C.push(c.r, c.g, c.b);
  } }
  const idx = (i, j) => (i === 0 ? 0 : 1 + (i - 1) * NS + (((j % NS) + NS) % NS));
  for (let j = 0; j < NS; j++) I.push(0, idx(1, j), idx(1, j + 1));
  for (let i = 1; i < NR; i++) for (let j = 0; j < NS; j++) { const a = idx(i, j), b = idx(i, j + 1), d = idx(i + 1, j), e = idx(i + 1, j + 1); I.push(a, d, b, b, d, e); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
  const sm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }); sm.userData.own = true;
  const surf = new THREE.Mesh(g, sm); surf.receiveShadow = true; surf.userData.nobatch = true; surf.userData.keepVis = true; L.add(surf);
  /* تحت السطح: نص كرة صخر (يبان من تحت مثل كوكب) */
  const bm = new THREE.MeshStandardMaterial({ color: 0x8a3b1e, roughness: 1, flatShading: true }); bm.userData.own = true;
  const belly = new THREE.Mesh(new THREE.SphereGeometry(MARS.R, 28, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), bm); belly.scale.y = 0.75; belly.position.set(MARS.x, MARS.y - 9, MARS.z); belly.userData.nobatch = true; belly.userData.keepVis = true; L.add(belly);
  /* الأرض تحت (الطبقة اللي تحت الغيم) + الكوكب: كل وحدة حسب ارتفاعك */
  const T0 = L.terrain, lowH = T0 ? T0.h : () => -1e9;
  const onMars = (p) => p.y > MARS.y - 35 && inDisk(p.x, p.z);
  L.terrain = { h: (x, z) => { const pl = L.player && L.player.pos; return pl && pl.y > MARS.y - 35 && inDisk(x, z) ? marsH(x, z) : lowH(x, z); }, box: T0 ? T0.box : { active: true, terrain: true, delta: new V(), min: new V(-1e5, -1e5, -1e5), max: new V(1e5, 1e5, 1e5), ledge: false, run: false } };
  L.gravK = (p) => (onMars(p) || (p.y > MARS.y - 60 && Math.hypot(p.x - MARS.x, p.z - MARS.z) < MARS.R + 30) ? LOWG : 1);

  /* 🪨 صخور (نسخ جماعية) */
  const R = (() => { let s = 4711; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const rockN = lite ? 70 : 130, rm = new THREE.MeshStandardMaterial({ color: 0x7c3218, roughness: 1, flatShading: true }); rm.userData.own = true;
  const RI = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), rm, rockN); RI.castShadow = true; RI.receiveShadow = true; RI.userData.nobatch = true; L.add(RI);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new V(), pp = new V();
  for (let i = 0; i < rockN; i++) { const a = R() * 6.283, r = Math.sqrt(R()) * (MARS.R - 8), x = MARS.x + Math.sin(a) * r, z = MARS.z + Math.cos(a) * r, s = 0.3 + R() ** 3 * 2.2; e.set(R() * 3, R() * 3, R() * 3); q.setFromEuler(e); sc.set(s, s * (0.6 + R() * 0.5), s * (0.8 + R() * 0.4)); RI.setMatrixAt(i, m4.compose(pp.set(x, marsH(x, z) + s * 0.3, z), q, sc)); }
  RI.instanceMatrix.needsUpdate = true;

  /* 🛰️ المحطة المهجورة (تصميمنا): قبة وغرف وصحن */
  const sx = MARS.x + STATION.x, sz = MARS.z + STATION.z, sy = MARS.y;
  const wall = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.5, metalness: 0.3 }), glass = new THREE.MeshStandardMaterial({ color: 0x93c5fd, roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.45 }), lamp = new THREE.MeshStandardMaterial({ color: 0x111827, emissive: 0xef4444, emissiveIntensity: 0.4 });
  wall.userData.own = glass.userData.own = lamp.userData.own = true;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(4.2, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), glass); dome.position.set(sx, sy, sz); dome.userData.nobatch = true; L.add(dome);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.6, 0.8, 20), wall); ring.position.set(sx, sy + 0.4, sz); L.add(ring);
  [[7.5, 0], [-7.5, 0], [0, -7.5]].forEach(([dx, dz]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(dx ? 5 : 3, 2.6, dx ? 3 : 5), wall); b.position.set(sx + dx, sy + 1.3, sz + dz); b.castShadow = true; L.add(b); K.plat({ x: sx + dx, y: sy + 2.6, z: sz + dz, w: dx ? 5 : 3, d: dx ? 3 : 5, h: 2.6, rock: false, hidden: true }).active = true; });
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 9, 8), wall); mast.position.set(sx + 7.5, sy + 7, sz); L.add(mast);
  const dish = new THREE.Mesh(new THREE.SphereGeometry(2, 16, 8, 0, Math.PI * 2, 0, 1.0), wall); dish.position.set(sx + 7.5, sy + 11, sz); dish.rotation.x = 2.4; dish.userData.dyn = true; L.add(dish);
  const light = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 8), lamp); light.position.set(sx, sy + 4.6, sz); light.userData.dyn = true; L.add(light);
  const beamM = new THREE.MeshBasicMaterial({ color: 0xf87171, transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending }); beamM.userData.own = true;
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.4, 300, 12, 1, true), beamM); beam.position.set(sx, sy + 150, sz); beam.visible = false; beam.userData.nobatch = true; beam.userData.keepVis = true; L.add(beam);

  /* 🔴 البلّورات الست */
  const CR = [
    { id: 'c1', l: [CRATERS[0].x, CRATERS[0].z], hint: 'بقاع حفرة كبيرة' },
    { id: 'c2', l: [CRATERS[2].x, CRATERS[2].z], hint: 'بأكبر حفرة' },
    { id: 'c3', l: [VOLC.x, VOLC.z], hint: 'داخل فوهة البركان' },
    { id: 'c4', l: [VOLC.x + 11, VOLC.z + 10], hint: 'على جنب البركان' },
    { id: 'c5', l: [-75, 40], hint: 'قرب الحافة' },
    { id: 'c6', l: [STATION.x + 7.5, STATION.z], hint: 'فوق المحطة', y: 2.6 },
  ].map((o) => { const x = MARS.x + o.l[0], z = MARS.z + o.l[1]; return { ...o, p: new V(x, (o.y != null ? MARS.y + o.y : marsH(x, z)) + 1.1, z) }; });
  const cm = new THREE.MeshStandardMaterial({ color: 0xfecaca, emissive: 0xef4444, emissiveIntensity: 1.8, roughness: 0.2 }); cm.userData.own = true;
  const CI = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.55, 0), cm, CR.length); CI.userData.nobatch = true; CI.frustumCulled = false; L.add(CI);
  let got = CR.filter((x) => S.marsC[x.id]).length;
  const powered = () => !!S.marsOn;
  const setPower = () => { lamp.emissive.setHex(0x22c55e); lamp.emissiveIntensity = 2.4; beam.visible = true; beamM.color.setHex(0x86efac); beamM.opacity = 0.35; };
  if (powered()) setPower();
  const U = K.usable({ pos: new V(sx, sy, sz), r: 3.2, label: '', use: () => {
    if (powered()) { L.say('🛰️ المحطة شغّالة — شعاعها يبان من كل مكان'); return; }
    if (got < CR.length) { L.say(`🔴 المحطة تبي ${CR.length} بلّورات — عندك ${got}. الباقي: ${CR.filter((x) => !S.marsC[x.id]).map((x) => x.hint).join('، ')}`); return; }
    S.marsOn = true; setPower(); L.coins && L.coins(100); L.sfx && L.sfx('win'); L.shake && L.shake(0.3);
    L.emit && L.emit(new V(sx, sy + 5, sz), { color: 0x86efac, count: 80, speed: 9, life: 1.2, size: 0.3, grav: 0 });
    L.say('🚀 شغّلت المحطة! أنت «رائد الكوكب الأحمر» +١٠٠ 🪙'); L.persist && L.persist(); U.label = '🛰️ المحطة شغّالة';
  } });
  const lab = () => { U.label = powered() ? '🛰️ المحطة شغّالة' : `🛰️ شغّل المحطة (${got}/${CR.length} 🔴)`; }; lab();

  /* 🌬️ جسر الريح الأحمر (من الساحة لين حافة الكوكب) + زوابع الغبار */
  const BR = { x: MARS.x, z: MARS.z - MARS.R - 8, y0: -20, y1: MARS.y + 12, r: 5, s: 24 };
  const tex = (() => { const cv = document.createElement('canvas'); cv.width = 32; cv.height = 128; const x = cv.getContext('2d'); for (let i = 0; i < 10; i++) { const y = Math.random() * 128; const gr = x.createLinearGradient(0, y, 0, y + 24); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,200,170,0.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(Math.random() * 26, y, 4, 24); } const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(8, 24); return t; })();
  const brM = new THREE.MeshBasicMaterial({ map: tex, color: 0xfb923c, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, blending: THREE.AdditiveBlending, fog: false }); brM.userData.own = true;
  const bridge = new THREE.Mesh(new THREE.CylinderGeometry(BR.r, BR.r, BR.y1 - BR.y0, 20, 1, true), brM); bridge.position.set(BR.x, (BR.y0 + BR.y1) / 2, BR.z); bridge.userData.nobatch = true; bridge.userData.keepVis = true; bridge.renderOrder = 2; L.add(bridge);
  /* قاعدة الجسر: منصة صغيرة بالهوا جنب الساحة (توصلها بنطّة طيران قصيرة) */
  K.plat({ x: BR.x, y: 1, z: BR.z - 9, w: 6, d: 6, h: 1, m: 'marble', tile: 3, rockDepth: 5 });
  const devils = [0, 1].map((i) => ({ a: i * 3, r: 30 + i * 25, x: 0, z: 0 }));
  const prevWind = L.wind, wv = new V();
  L.wind = (p) => {
    const w = prevWind && prevWind(p); if (w) return w; const y = p.y + 0.9;
    if (y > BR.y0 && y < BR.y1 && Math.hypot(p.x - BR.x, p.z - BR.z) < BR.r) return wv.set(0, BR.s * (y > BR.y1 - 10 ? (BR.y1 - y) / 10 + 0.2 : 1), (y > BR.y1 - 14 ? 5 : 0)); /* فوق يدزّك لداخل الكوكب */
    for (const d of devils) { const dx = p.x - d.x, dz = p.z - d.z, dd = Math.hypot(dx, dz); if (dd < 3.2 && y < marsH(d.x, d.z) + 18 && onMars(p)) return wv.set(-dz / (dd || 1) * 6, 9, dx / (dd || 1) * 6); }
    return null;
  };

  /* ☄️ النيازك: كل شوي نيزك ينزل على الكوكب ويخلّي «حجر نيزك» يلمع (٤٠ ثانية) */
  const mm = new THREE.MeshStandardMaterial({ color: 0x431407, emissive: 0xf97316, emissiveIntensity: 2.2 }); mm.userData.own = true;
  const met = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), mm); met.visible = false; met.userData.nobatch = true; met.userData.keepVis = true; L.add(met);
  const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.5, 0), mm); stone.visible = false; stone.userData.nobatch = true; stone.userData.keepVis = true; L.add(stone);
  let mT = 8, mFly = null, stoneT = 0;

  /* الجو: ضباب برتقالي فوق الكوكب */
  const fog = L.scene && L.scene.fog, fog0 = fog ? fog.color.clone() : null, fogMars = new THREE.Color(0xd8956a); let mk = 0, said = false;
  L.onDispose = L.onDispose || []; L.onDispose.push(() => { if (fog && fog0) fog.color.copy(fog0); tex.dispose(); });

  L.anim.push((dt, t) => {
    tex.offset.y -= dt * 1.5; dish.rotation.z = t * 0.4; if (!powered()) lamp.emissiveIntensity = 0.3 + 0.5 * (Math.sin(t * 4) > 0 ? 1 : 0);
    if (beam.visible) beamM.opacity = 0.28 + Math.sin(t * 2) * 0.07;
    const pl = L.player, p = pl && pl.pos; if (!p) return;
    const on = onMars(p);
    mk += ((on ? 1 : 0) - mk) * Math.min(1, dt * 1.5);
    if (fog && fog0) fog.color.copy(L.skyClock ? L.fogBase : fog0).lerp(fogMars, mk * 0.75); /* 🌅 60.9: فوق لون سما الساعة */
    if (on && !said) { said = true; L.guide && L.guide({ id: 'sky_mars', ico: '🔴', title: 'الكوكب الأحمر!', short: '🔴 الجاذبية خفيفة — نط وشوف! دوّر على ٦ بلّورات حمرا تشغّل المحطة',
      lines: ['🦘 الجاذبية هنا خفيفة: تنط ٥ متر!', '🔴 دوّر على ٦ بلّورات حمرا بالحفر والبركان.', '🛰️ رجّعها للمحطة المهجورة وشغّلها.', '🌪️ زوابع الغبار ترفعك، و☄️ النيازك تطيح وتخلّي حجر يلمع: الحقه قبل ما يطفي!'] }); }
    /* زوابع */
    for (const d of devils) { d.a += dt * 0.08; d.x = MARS.x + Math.sin(d.a) * d.r; d.z = MARS.z + Math.cos(d.a * 1.3) * d.r; if (Math.random() < dt * 25 && L.emit && Math.abs(p.x - d.x) + Math.abs(p.z - d.z) < 120) { const h = marsH(d.x, d.z), k = Math.random(); L.emit(new V(d.x + Math.sin(t * 9 + k * 20) * (1 + k * 2), h + k * 14, d.z + Math.cos(t * 9 + k * 20) * (1 + k * 2)), { color: 0xd99a6c, count: 1, speed: 1.5, life: 1, size: 0.5 + k, grav: -1 }); } }
    /* البلّورات */
    CR.forEach((o, i) => {
      const has = !!S.marsC[o.id]; e.set(0, t * 1.5 + i, 0.3); q.setFromEuler(e); pp.copy(o.p); pp.y += Math.sin(t * 2 + i) * 0.15;
      CI.setMatrixAt(i, m4.compose(pp, q, has ? sc.set(0, 0, 0) : sc.set(1, 1.6, 1)));
      if (has) return; const d2 = (p.x - o.p.x) ** 2 + (p.y + 0.9 - o.p.y) ** 2 + (p.z - o.p.z) ** 2;
      if (d2 < 2 * 2) { S.marsC[o.id] = true; got++; lab(); L.coins && L.coins(10, o.p.clone()); L.tone && L.tone(330 + got * 60, 0.3, 0, 0.12); L.emit && L.emit(o.p.clone(), { color: 0xef4444, count: 40, speed: 5, life: 0.8, size: 0.22, grav: 0 });
        L.say(got === CR.length ? '🔴 عندك البلّورات الست! رجّعها للمحطة 🛰️ وشغّلها' : `🔴 بلّورة حمرا ${got}/${CR.length} +١٠ 🪙`); L.persist && L.persist(); }
    });
    CI.instanceMatrix.needsUpdate = true;
    /* النيازك (بس وأنت قريب من الكوكب) */
    const near = Math.hypot(p.x - MARS.x, p.z - MARS.z) < 260 && p.y > MARS.y - 120;
    if (near && !mFly) { mT -= dt; if (mT <= 0) { mT = 22 + Math.random() * 18; const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * (MARS.R - 15), tx = MARS.x + Math.sin(a) * r, tz = MARS.z + Math.cos(a) * r; mFly = { to: new V(tx, marsH(tx, tz), tz), from: new V(tx + 90, MARS.y + 160, tz - 60), k: 0 }; met.visible = true; L.say('☄️ نيزك نازل!'); } }
    if (mFly) {
      mFly.k += dt / 2.2; met.position.lerpVectors(mFly.from, mFly.to, Math.min(1, mFly.k)); met.rotation.x += dt * 5;
      if (L.emit && Math.random() < dt * 40) L.emit(met.position.clone(), { color: 0xfb923c, count: 2, speed: 1, life: 0.6, size: 0.7, grav: 0 });
      if (mFly.k >= 1) { met.visible = false; L.emit && L.emit(mFly.to.clone().setY(mFly.to.y + 0.5), { color: 0xfdba74, count: 70, speed: 10, up: 4, life: 0.9, size: 0.4, grav: 6 }); if (p.distanceTo(mFly.to) < 80) { L.shake && L.shake(0.25); L.sfx && L.sfx('slam'); } stone.position.copy(mFly.to).setY(mFly.to.y + 0.6); stone.visible = true; stoneT = 40; mFly = null; }
    }
    if (stone.visible) { stoneT -= dt; stone.rotation.y += dt * 2; mm.emissiveIntensity = 1.6 + Math.sin(t * 8) * 0.6; if (p.distanceTo(stone.position) < 1.9) { stone.visible = false; L.coins && L.coins(8, stone.position.clone()); L.say('☄️ لقطت حجر نيزك! +٨ 🪙'); L.tone && L.tone(880, 0.2, 0, 0.12); } else if (stoneT <= 0) stone.visible = false; }
  });
  L.skyPlanet = { MARS, CR, get got() { return got; }, BR, marsH, devils, onMars, powered };
}
