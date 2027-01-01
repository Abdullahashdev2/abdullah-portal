/* 🌿 نباتات حقيقية حولك (Poly Haven، CC0): خصلات عشب، سرخس (فيرن) تحت الشجر، وورد أصفر بالمرج.
   كل نبتة ٢٤٠–٥٢٠ مثلث (tools/nature/build-plants.mjs). تطلع بس قريب منك وتختفي بنعومة على الأطراف،
   والعشب الخفيف (المرسوم بالكود) يكمل للبعيد. التصادم ما يتغيّر (النباتات ما تصدم). */
import * as THREE from 'three';
import { GLTFLoader } from 'gltf';
import { MeshoptDecoder } from '../saeq-albatal/lib/libs/meshopt_decoder.module.js';
import { MODEL_V } from './real-trees.js';

const own = (m) => { m.userData.own = true; return m; };
const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
let GLB = null;

/* o = { ok(x,z)→ارتفاع الأرض أو null، trees, meadow:{x,z,r}, lite, grassM } */
export function addRealPlants(L, o) {
  const qv = new URLSearchParams(location.search).get('realplants');
  if (qv === '0') return null;
  const lite = !!o.lite, K = qv != null ? Math.max(0.3, +qv) : 1;
  /* نصف القطر وكثافة الشبكة: الجوال أصغر وأخف */
  const R0 = (lite ? 7 : 11) * Math.sqrt(K), CELL = lite ? 0.62 : 0.5, FERN_R0 = lite ? 12 : 18, FLOWER_R0 = lite ? 10 : 15;
  const CAP = { grass: lite ? 260 : 900, fern: lite ? 60 : 160, flower: lite ? 50 : 140 };
  const api = { n: 0, ready: false, counts: {} }; L.realPlants = api;
  let dead = false; (L.onDispose = L.onDispose || []).push(() => { dead = true; });
  GLB = GLB || new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('models/nature/plants.glb?v=' + MODEL_V);
  GLB.then((g) => { if (!dead) { build(g); L.warm && L.warm(); } }).catch((e) => console.warn('🌿 real plants', e));

  const uC = { value: new THREE.Vector3(0, -999, 0) }, uF = { value: 1 }, wind = L.windT || { value: 0 };
  /* 📱 لو الجهاز ثقل (أقل من ٣٤ إطار ٤ ثواني) نصغّر دائرة النباتات، ولو رجع سلس نرجّعها */
  let slow = 0, fast = 0, tick = 0;
  const mats = [];
  /* خامة وحدة لكل نوع: شفافية مقصوصة، الوجهين، تتمايل مع الريح، وتصغر بنعومة لما تبعد عنك (ما تطلع فجأة) */
  const mk = (src, kind, fadeR) => { const m = own(new THREE.MeshLambertMaterial({ map: src.map, alphaTest: 0.42, side: THREE.DoubleSide }));
    m.onBeforeCompile = (sh) => { sh.uniforms.uT = wind; sh.uniforms.uC = uC; sh.uniforms.uF = uF;
      sh.vertexShader = 'uniform float uT;\nuniform float uF;\nuniform vec3 uC;\n' + sh.vertexShader
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal=normalize(mix(objectNormal,vec3(0.,1.,0.),.4));')
        .replace('#include <begin_vertex>', `#include <begin_vertex>\nvec4 ip=instanceMatrix*vec4(0.,0.,0.,1.);float fd=1.-smoothstep(${(fadeR * 0.72).toFixed(2)}*uF,${fadeR.toFixed(2)}*uF,distance(ip.xz,uC.xz));transformed*=fd;
float hy=max(0.,position.y);float wv=sin(uT*1.8+ip.x*.35+ip.z*.25)+.5*sin(uT*3.3+ip.x*.9+ip.z*.4);transformed.x+=hy*hy*${kind === 'fern' ? '0.9' : '2.4'}*wv*.18;transformed.z+=hy*hy*${kind === 'fern' ? '0.6' : '1.6'}*wv*.12;`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\nnormal *= faceDirection;\n#endif'); };
    m.customProgramCacheKey = () => 'realPlant' + kind + fadeR; mats.push(m); return m; };

  const sets = { grass: [], fern: [], flower: [] };
  function build(g) { g.scene.updateMatrixWorld(true);
    g.scene.traverse((c) => { if (!c.isMesh) return; const kind = /^fern/.test(c.name) ? 'fern' : /^flower/.test(c.name) ? 'flower' : 'grass';
      const src = c.geometry, geo = new THREE.BufferGeometry();
      for (const k of Object.keys(src.attributes)) { const a = src.attributes[k], n = a.itemSize, f = new Float32Array(a.count * n);
        for (let i = 0; i < a.count; i++) { f[i * n] = a.getX(i); if (n > 1) f[i * n + 1] = a.getY(i); if (n > 2) f[i * n + 2] = a.getZ(i); }
        geo.setAttribute(k, new THREE.BufferAttribute(f, n)); }
      geo.setIndex(src.index); geo.applyMatrix4(c.matrixWorld); geo.computeBoundingSphere();
      const fadeR = kind === 'grass' ? R0 : kind === 'fern' ? FERN_R0 : FLOWER_R0;
      const im = new THREE.InstancedMesh(geo, mk(c.material, kind, fadeR), CAP[kind]); im.count = 0; im.visible = false; im.frustumCulled = false; im.receiveShadow = true; im.userData.nobatch = true;
      im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(CAP[kind] * 3).fill(1), 3); L.add(im); sets[kind].push(im); });
    api.ready = true; cx0 = 1e9; }

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), sc = new THREE.Vector3(), pp = new THREE.Vector3(), col = new THREE.Color();
  let cx0 = 1e9, cz0 = 1e9; const ok = (x, z) => (L.calmRug && L.calmRug(x, z) ? null : o.ok(x, z)); /* ما ينبت شي وسط البساط */
  const put = (kind, vi, n, x, y, z, s, sy, r, c) => { const im = sets[kind][vi]; if (n[kind][vi] >= im.count0) return; q.setFromAxisAngle(up, r); m4.compose(pp.set(x, y, z), q, sc.set(s, sy, s)); im.setMatrixAt(n[kind][vi], m4); im.setColorAt(n[kind][vi], c); n[kind][vi]++; };
  function refill(px, pz) {
    cx0 = px; cz0 = pz; const f = uF.value, R = R0 * f, FERN_R = FERN_R0 * f, FLOWER_R = FLOWER_R0 * f; const n = { grass: sets.grass.map(() => 0), fern: sets.fern.map(() => 0), flower: sets.flower.map(() => 0) };
    for (const k in sets) for (const im of sets[k]) im.count0 = Math.floor(CAP[k] / sets[k].length * (k === 'grass' ? 1.6 : 1.3));
    /* 🌱 العشب: شبكة ثابتة بالعالم (نفس المكان كل مرة)، وكل خلية فيها خصلة أو لا */
    const G = sets.grass.length;
    /* أكثر شي الخصل الكثيفة الخضراء (D–G)، والطويلة اللي فيها سنابل (A–C) أقل */
    const GPICK = G >= 7 ? [0, 1, 2, 3, 3, 4, 4, 5, 5, 5, 6, 6, 6] : [...Array(G).keys()];
    if (G) { const x0 = Math.floor((px - R) / CELL), x1 = Math.ceil((px + R) / CELL), z0 = Math.floor((pz - R) / CELL), z1 = Math.ceil((pz + R) / CELL);
      for (let ix = x0; ix <= x1; ix++) for (let iz = z0; iz <= z1; iz++) {
        const hr = hash(ix * 1.3 + 0.5, iz * 0.7 - 2); if (hr > 0.58) continue;
        const x = (ix + hash(iz, ix)) * CELL, z = (iz + hash(ix + 3, iz - 5)) * CELL, dx = x - px, dz = z - pz; if (dx * dx + dz * dz > R * R) continue;
        const y = ok(x, z); if (y == null) continue; const vi = GPICK[Math.floor(hash(ix * 0.37, iz * 0.91) * GPICK.length) % GPICK.length];
        /* الخصل الحقيقية صغيرة (٢٠–٤٠ سم) → نكبّرها لحجم عشب الوادي، ونخضّرها (الصورة فيها عشب ناشف كثير) */
        const s = 2.4 + hr * 2.0, pn = hash(Math.floor(x / 6), Math.floor(z / 6)), tall = vi < 3 ? 0.8 : 1;
        put('grass', vi, n, x, y - 0.02, z, s, s * tall * (0.85 + hash(iz, ix * 2) * 0.4), hr * 40, col.setRGB(0.44 + pn * 0.16, 0.74 + pn * 0.12, 0.3 + pn * 0.08)); } }
    /* 🌿 السرخس: تحت الشجر وحوله (الظل)، ٢–٣ حول كل جذع */
    const F = sets.fern.length; if (F && o.trees) for (const t of o.trees) { if (t.burnt) continue; const d0 = Math.hypot(t.x - px, t.z - pz); if (d0 > FERN_R + 4) continue;
      const cnt = 3 + Math.floor(hash(t.x, t.z) * 3);
      for (let i = 0; i < cnt; i++) { const a = hash(t.x + i, t.z * 2) * 6.283, rr = 1.1 + hash(t.z + i, t.x) * 2.6 * Math.max(0.7, t.s), x = t.x + Math.cos(a) * rr, z = t.z + Math.sin(a) * rr;
        if (Math.hypot(x - px, z - pz) > FERN_R) continue; const y = ok(x, z); if (y == null) continue; const vi = Math.floor(hash(x, z) * F) % F, s = 1.6 + hash(z, x) * 0.9;
        put('fern', vi, n, x, y - 0.03, z, s, s, a * 3, col.setRGB(0.72, 0.9, 0.62)); } }
    /* 🌼 ورد أصفر: كثير بالمرج، وقليل متفرّق بالباقي */
    const W = sets.flower.length; if (W) { const st = 1.1, x0 = Math.floor((px - FLOWER_R) / st), x1 = Math.ceil((px + FLOWER_R) / st), z0 = Math.floor((pz - FLOWER_R) / st), z1 = Math.ceil((pz + FLOWER_R) / st), Mw = o.meadow;
      for (let ix = x0; ix <= x1; ix++) for (let iz = z0; iz <= z1; iz++) {
        const x = (ix + hash(ix + 9, iz)) * st, z = (iz + hash(ix, iz + 11)) * st; if (Math.hypot(x - px, z - pz) > FLOWER_R) continue;
        const inM = Mw && Math.hypot(x - Mw.x, z - Mw.z) < Mw.r; if (hash(ix * 2.3, iz * 1.9) > (inM ? 0.42 : 0.05)) continue;
        const y = ok(x, z); if (y == null) continue; const vi = Math.floor(hash(iz, ix * 3) * W) % W, s = 1.7 + hash(ix, iz * 5) * 0.8;
        put('flower', vi, n, x, y - 0.02, z, s, s, hash(ix, iz) * 6.28, col.setRGB(1, 1, 0.92)); } }
    let tot = 0; for (const k in sets) { api.counts[k] = 0; sets[k].forEach((im, i) => { im.count = n[k][i]; im.visible = im.count > 0; im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; api.counts[k] += im.count; tot += im.count; }); }
    api.n = tot;
  }
  L.anim.push((dt) => {
    const P = L.P; if (!P || !P.pos || !api.ready) return; const px = P.pos.x, pz = P.pos.z; uC.value.set(px, P.pos.y, pz);
    if ((tick -= dt) <= 0 && qv == null) { tick = 0.5; const G = window.__G, fps = G && G.lite && G.lite.fps;
      if (fps > 0) { if (fps < 34) { slow += 0.5; fast = 0; } else if (fps > 50) { fast += 0.5; slow = 0; } else { slow = Math.max(0, slow - 0.5); fast = 0; } }
      if (slow > 4 && uF.value > 0.6) { uF.value = 0.6; slow = 0; cx0 = 1e9; } else if (fast > 12 && uF.value < 1) { uF.value = 1; fast = 0; cx0 = 1e9; }
      api.f = uF.value; }
    if (Math.hypot(px - cx0, pz - cz0) > R0 * uF.value * 0.22) refill(px, pz);
    /* 🌋 بعد البركان العشب يصير رمادي: النباتات الحقيقية تاخذ نفس اللون */
    if (o.grassM) for (const m of mats) if (!m.color.equals(o.grassM.color)) m.color.copy(o.grassM.color);
  });
  return api;
}
