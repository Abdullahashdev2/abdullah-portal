/* 🌳 أشجار حقيقية قريب منك (Poly Haven، CC0)، خففناها بـ tools/nature/build-tree.mjs:
   • جاكرندا (٣٫٨ مليون مثلث → ٢٧ ألف): خضراء، أو 🌸 مزهرة بعناقيد بنفسجية (رسمناها بالأداة).
   • صنوبر Fir (٦٫٧ مليون مثلث → ١٢ ألف).
   الشجر القريب من اللاعب يتحوّل لشجرة حقيقية، والبعيد يبقى الشجر الخفيف المرسوم بالكود.
   كل ٠٫٣٥ ثانية نختار أقرب الأشجار (من كل الأنواع مع بعض): أقرب NEAR بالنسخة «القريبة» والباقي «البعيدة»،
   ونخفي نسختها الخفيفة (التصادم ما يتغيّر). */
import * as THREE from 'three';
import { GLTFLoader } from 'gltf';
import { MeshoptDecoder } from '../saeq-albatal/lib/libs/meshopt_decoder.module.js';

const V = THREE.Vector3;
const own = (m) => { m.userData.own = true; return m; };
const GLB = {};
/* رقم نسخة الموديلات: لازم يتغيّر كل ما نعدّل ملف .glb (الجوال يحفظ الموديلات بذاكرته ولا يعيد تنزيلها) */
export const MODEL_V = 143;
const load = (name) => (GLB[name] = GLB[name] || new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('models/nature/' + name + '.glb?v=' + MODEL_V));

/* أنواع الشجر الخفيف (k في valley.js) ← الموديل الحقيقي */
const VARIANTS = {
  0: { model: 'fir', scale: 0.92, tint: (h) => [0.68 + h * 0.08, 0.88, 0.56] },
  1: { model: 'jacaranda', scale: 0.8, tint: (h) => [1.02 + h * 0.16, 1.38, 0.7 + h * 0.1] },
  2: { model: 'jacaranda', scale: 0.8, bloom: true, tint: (h) => [1.0 + h * 0.22, 0.9 + h * 0.08, 1.04] }, /* لون الزهر: بنفسجي ← وردي فاتح */
  /* 🌸 شجر العوالم الثانية (ساكورا وردية، صفراء، بنفسجية…): حتى الورق ياخذ لون الشجرة، مثل شجرة مزهرة كاملة */
  3: { model: 'jacaranda', scale: 0.8, bloom: true, petal: 0.72, tint: () => [1.4, 0.95, 1.1] }
};
const LEAF_GREEN = 'vec3(1.08,1.38,.74)';

/* o = { trees, byK, trunkI, leafI, max, near, kinds } — trees/byK/trunkI/leafI من valley.js */
export function addRealTrees(L, o) {
  const q0 = new URLSearchParams(location.search).get('realtrees');
  const MAX = q0 != null ? +q0 : o.max; if (!MAX) return null;
  const NEAR0 = Math.min(MAX, o.near != null ? o.near : 4), NEAR = NEAR0;
  /* 📱 ميزانية ذكية: لو الجهاز ثقل (أقل من ٣٨ إطار ٣ ثواني) نقلّل الشجر الحقيقي، ولو رجع سلس نرجّعه. (?realtrees=رقم يثبّته) */
  const fixed = q0 != null; let budget = fixed ? MAX : Math.min(MAX, o.start || MAX), slow = 0, fast = 0, ema = 1 / 60;
  const kinds = (o.kinds || [0, 1, 2]).filter((k) => VARIANTS[k]);
  const trunkOf = new Map(), leafOf = new Map();
  o.trees.forEach((t, i) => trunkOf.set(t, i)); for (const k of kinds) o.byK[k].forEach((t, i) => leafOf.set(t, i));
  const api = { n: 0, near: 0, ready: false, list: [], kinds: {} }; L.realTrees = api;
  let dead = false; (L.onDispose = L.onDispose || []).push(() => { dead = true; });
  const sets = {}; /* k → { parts:[{im,leaf,lod}] } */
  const wind = L.windT || { value: 0 };

  const leafMat = (src, bloom, petal) => { const map = src.map, bmap = bloom ? src.emissiveMap : null;
    const m = own(new THREE.MeshLambertMaterial({ map, alphaTest: 0.35, side: THREE.DoubleSide, vertexColors: true }));
    m.onBeforeCompile = (sh) => { sh.uniforms.uT = wind; if (bmap) sh.uniforms.bMap = { value: bmap };
      /* 🌬️ الريح: الأطراف العالية تتمايل، وكل ورقة ترفرف شوي. والشجر الملاصق للكاميرا يخف بنقاط (ما يسد الشوف) */
      sh.vertexShader = 'uniform float uT;\nvarying vec3 vWp;\n' + (bmap ? '#ifndef USE_UV1\nattribute vec2 uv1;\n#endif\nvarying vec2 vB;\nvarying vec3 vIc;\n' : '') + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 lp=instanceMatrix*vec4(0.,0.,0.,1.);float hh=max(0.,position.y-2.2);float lw=sin(uT*1.1+lp.x*.07+lp.z*.05)*.6+sin(uT*2.3+lp.x*.3)*.25;transformed.x+=hh*.035*lw;transformed.z+=hh*.024*lw;transformed+=normal*sin(uT*4.3+position.x*2.7+position.z*3.1)*.022*hh;' + (bmap ? 'vB=uv1;vIc=instanceColor;' : ''))
        .replace('#include <project_vertex>', '#include <project_vertex>\nvWp=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;');
      /* 🌸 الأوراق المختارة (برّا التاج) ترسم عنقود زهر بدل الورق، ولون الزهر من لون النسخة */
      if (bmap) sh.fragmentShader = 'uniform sampler2D bMap;\nvarying vec2 vB;\nvarying vec3 vIc;\n' + sh.fragmentShader
        .replace('#include <map_fragment>', '#include <map_fragment>\nfloat isB=step(0.,vB.x)*step(.005,vB.y);if(isB>.5){vec4 bc=texture2D(bMap,vB);diffuseColor=vec4(diffuse*bc.rgb,opacity*bc.a);}')
        .replace('#include <color_fragment>', petal
          ? `#include <color_fragment>\nif(isB<.5){vec3 bs=diffuseColor.rgb/max(vIc,vec3(.05));float lu=dot(bs,vec3(.3,.59,.11));diffuseColor.rgb=mix(bs*${LEAF_GREEN},vec3(lu)*vIc*2.3,${petal.toFixed(2)});}`
          : `#include <color_fragment>\ndiffuseColor.rgb*=mix(${LEAF_GREEN}/max(vIc,vec3(.05)),vec3(1.),isB);`);
      /* من بعيد الصورة المصغّرة تخفّف الشفافية فيصير التاج مخرّم → نقوّي الشفافية حسب درجة التصغير */
      sh.fragmentShader = sh.fragmentShader.replace('#include <alphatest_fragment>', '{vec2 mdx=dFdx(vMapUv*1024.),mdy=dFdy(vMapUv*1024.);float ml=max(0.,.5*log2(max(dot(mdx,mdx),dot(mdy,mdy))));diffuseColor.a*=1.+ml*.3;}\n#include <alphatest_fragment>');
      /* الورق من الوجهين ياخذ نفس اتجاه "برّا التاج" (بدل ما يعتّم الوجه الخلفي) */
      sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\nnormal *= faceDirection;\n#endif');
      sh.fragmentShader = 'varying vec3 vWp;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n{float fd=smoothstep(1.5,4.5,distance(vWp,cameraPosition));float dth=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453);if(dth>fd)discard;}'); };
    m.customProgramCacheKey = () => (petal ? 'realLeafP' : bmap ? 'realLeafB' : 'realLeaf'); return m; };

  /* الموديل مضغوط (أرقام صحيحة + تحويل بالعقدة) → نرجّعه أرقام عادية ونطبّق التحويل، عشان النسخ الجماعية تاخذه صح */
  const flatCache = new WeakMap();
  const flat = (c) => { if (flatCache.has(c)) return flatCache.get(c); const src = c.geometry, geo = new THREE.BufferGeometry();
    for (const k of Object.keys(src.attributes)) { const a = src.attributes[k], n = a.itemSize, f = new Float32Array(a.count * n);
      for (let i = 0; i < a.count; i++) { f[i * n] = a.getX(i); if (n > 1) f[i * n + 1] = a.getY(i); if (n > 2) f[i * n + 2] = a.getZ(i); if (n > 3) f[i * n + 3] = a.getW(i); }
      geo.setAttribute(k, new THREE.BufferAttribute(f, n)); }
    geo.setIndex(src.index); geo.applyMatrix4(c.matrixWorld); geo.computeBoundingSphere(); flatCache.set(c, geo); return geo; };

  const build = (k, g) => { const vr = VARIANTS[k]; g.scene.updateMatrixWorld(true); const parts = [];
    g.scene.traverse((c) => { if (!c.isMesh) return; const leaf = /leaves/.test(c.material.name || c.name), lod = /_far/.test(c.name) ? 1 : 0;
      const cap = lod ? MAX : NEAR; if (!cap) return;
      const mat = leaf ? leafMat(c.material, vr.bloom && !!c.material.emissiveMap, vr.petal) : own(new THREE.MeshLambertMaterial({ map: c.material.map }));
      const im = new THREE.InstancedMesh(flat(c), mat, cap); im.count = 0; im.visible = false; im.castShadow = true; im.receiveShadow = true; im.userData.nobatch = true;
      im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3); L.add(im); parts.push({ im, leaf, lod }); });
    sets[k] = { parts }; api.kinds[k] = true; api.ready = true; key = ''; update(); };
  for (const k of kinds) load(VARIANTS[k].model).then((g) => { if (!dead) { build(k, g); L.warm && L.warm(); } }).catch((e) => console.warn('🌳 real trees', VARIANTS[k].model, e));

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new V(0, 1, 0), sc = new V(), pp = new V(), z0 = new THREE.Matrix4().makeScale(0, 0, 0), col = new THREE.Color(), white = new THREE.Color(1, 1, 1);
  const saved = new Map(); let cur = new Set(), key = '', tick = 0;
  const hide = (t) => { if (t.burnt) return; const i = trunkOf.get(t), j = leafOf.get(t); const a = new THREE.Matrix4(), b = new THREE.Matrix4(); o.trunkI.getMatrixAt(i, a); o.leafI[t.k].getMatrixAt(j, b); saved.set(t, [a, b]); o.trunkI.setMatrixAt(i, z0); o.leafI[t.k].setMatrixAt(j, z0); };
  const show = (t) => { const s = saved.get(t); saved.delete(t); if (!s || t.burnt) return; o.trunkI.setMatrixAt(trunkOf.get(t), s[0]); o.leafI[t.k].setMatrixAt(leafOf.get(t), s[1]); };
  function update() {
    const P = L.P; if (!P || !P.pos || !api.ready) return; const px = P.pos.x, pz = P.pos.z;
    /* أقرب الأشجار (مع هامش: الشجرة الموجودة تبقى إلا إذا جات وحدة أقرب منها بوضوح، عشان ما تتبدّل وأنت واقف) */
    const scored = []; for (const t of o.trees) { if (t.burnt || !sets[t.k]) continue; const d = Math.hypot(t.x - px, t.z - pz); if (d < 110) scored.push([cur.has(t) ? d * 0.85 : d, t]); }
    scored.sort((a, b) => a[0] - b[0]); const pick = scored.slice(0, budget).map((s) => s[1]); const next = new Set(pick);
    const k2 = pick.map((t) => trunkOf.get(t)).join(','); if (k2 === key) return; key = k2;
    for (const t of cur) if (!next.has(t)) show(t); for (const t of next) if (!cur.has(t)) hide(t); cur = next;
    const n = {}; for (const k in sets) n[k] = [0, 0];
    pick.forEach((t, r) => { const lod = r < (budget >= 8 || o.trees.length <= NEAR ? NEAR : Math.min(NEAR, 1)) ? 0 : 1, vr = VARIANTS[t.k], s = t.s * vr.scale; q.setFromAxisAngle(up, t.r); m4.compose(pp.set(t.x, t.y - 0.15, t.z), q, sc.set(s, s, s));
      const hv = ((t.x * 13.1 + t.z * 7.7) % 1 + 1) % 1; col.setRGB(...(t.tint ? t.tint.map((v) => v * (0.92 + hv * 0.16)) : vr.tint(hv))); /* كل شجرة لونها يختلف شوي (وشجر العوالم الثانية ياخذ لونه) */
      const c = n[t.k]; for (const p of sets[t.k].parts) if (p.lod === lod) { p.im.setMatrixAt(c[lod], m4); p.im.setColorAt(c[lod], p.leaf ? col : white); } c[lod]++; });
    let near = 0; for (const k in sets) { near += n[k][0]; for (const p of sets[k].parts) { const c = n[k][p.lod]; p.im.count = c; p.im.visible = c > 0; p.im.instanceMatrix.needsUpdate = true; p.im.instanceColor.needsUpdate = true; if (c) p.im.computeBoundingSphere(); } }
    o.trunkI.instanceMatrix.needsUpdate = true; for (const k of kinds) o.leafI[k].instanceMatrix.needsUpdate = true; api.n = pick.length; api.near = near; api.list = pick;
  }
  /* الإطارات من عدّاد اللعبة نفسه (اللعبة تمشي بخطوات ثابتة، فـdt هنا ما يقيس سرعة الجهاز) */
  L.anim.push((dt, t) => { petals && petals(dt, t);
    if ((tick -= dt) > 0) return; tick = 0.35;
    { const G = window.__G, f = G && G.lite && G.lite.fps; if (f > 0) ema = 1 / f; }
    if (!fixed) { if (ema > 1 / 38) { slow += 0.35; fast = 0; } else if (ema < 1 / 55) { fast += 0.35; slow = 0; } else { slow = Math.max(0, slow - 0.35); fast = 0; }
      if (slow > 3 && budget > (o.min || 6)) { budget -= 2; slow = 0; key = ''; } else if (fast > 10 && budget < MAX) { budget += 2; fast = 0; key = ''; } }
    api.budget = budget; api.fps = Math.round(1 / ema); update(); });

  /* 🌸 بتلات تتساقط من الشجر المزهر القريب، وتطيّرها الريح (رسمة وحدة) */
  let petals = null;
  if (kinds.includes(2) && o.petals !== 0) {
    const PN = o.petals || 160, cv = document.createElement('canvas'); cv.width = cv.height = 32; const x = cv.getContext('2d');
    x.fillStyle = '#fff'; x.beginPath(); x.ellipse(16, 16, 13, 8, 0.5, 0, Math.PI * 2); x.fill();
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const pos = new Float32Array(PN * 3), colA = new Float32Array(PN * 3), st = [], pal = [[0.72, 0.62, 0.95], [0.66, 0.55, 0.9], [0.82, 0.7, 0.96], [0.86, 0.68, 0.88]];
    for (let i = 0; i < PN; i++) { const c = pal[i % 4]; colA.set(c, i * 3); pos[i * 3 + 1] = -999; st.push({ t: null, vy: 0, ph: Math.random() * 6.28, age: Math.random() * 6 }); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(colA, 3));
    const pm = own(new THREE.PointsMaterial({ map: tex, size: 0.11, vertexColors: true, alphaTest: 0.4, transparent: false, depthWrite: true }));
    const pts = new THREE.Points(geo, pm); pts.frustumCulled = false; pts.userData.nobatch = true; L.add(pts);
    petals = (dt) => { const P = L.P; if (!P || !P.pos) return; const src = api.list.filter((t) => t.k === 2 && Math.hypot(t.x - P.pos.x, t.z - P.pos.z) < 38);
      pts.visible = src.length > 0 && !(L.night > 0.6); if (!pts.visible) return; const wv = wind.value;
      for (let i = 0; i < PN; i++) { const s = st[i]; s.age -= dt; let y = pos[i * 3 + 1];
        if (s.age <= 0 || y < (s.gy ?? -999) || !s.t) { const t = src[(Math.random() * src.length) | 0], vs = VARIANTS[2].scale * t.s, a = Math.random() * 6.28, r = Math.random() * 4.2 * vs;
          s.t = t; s.gy = t.y; s.age = 5 + Math.random() * 5; s.vy = -(0.35 + Math.random() * 0.35); pos[i * 3] = t.x + Math.cos(a) * r; pos[i * 3 + 2] = t.z + Math.sin(a) * r; pos[i * 3 + 1] = t.y + (3.5 + Math.random() * 3.5) * vs; continue; }
        /* تنزل بهدوء وتتمايل يمين ويسار، والريح تسحبها */
        pos[i * 3] += (Math.sin(wv * 2.1 + s.ph) * 0.35 + 0.25 + Math.sin(wv * 0.5) * 0.2) * dt; pos[i * 3 + 2] += (Math.cos(wv * 1.7 + s.ph * 1.3) * 0.3 + 0.1) * dt; pos[i * 3 + 1] = y + s.vy * dt; }
      geo.attributes.position.needsUpdate = true; };
  }
  return api;
}
