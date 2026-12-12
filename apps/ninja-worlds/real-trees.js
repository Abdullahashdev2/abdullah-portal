/* 🌳 أشجار حقيقية قريب منك (شجرة جاكرندا من Poly Haven، CC0)
   الأصل ٣٫٨ مليون مثلث → خففناها بـ tools/nature/build-tree.mjs إلى ~٢٧ ألف (٣ رسومات لكل الأشجار مع بعض).
   الشجر القريب من اللاعب يتحوّل لشجرة حقيقية، والبعيد يبقى الشجر الخفيف المرسوم بالكود.
   كل ٠٫٣٥ ثانية نختار أقرب الأشجار، ونخفي نسختها الخفيفة (والتصادم ما يتغيّر). */
import * as THREE from 'three';
import { GLTFLoader } from 'gltf';
import { MeshoptDecoder } from '../saeq-albatal/lib/libs/meshopt_decoder.module.js';

const V = THREE.Vector3;
const own = (m) => { m.userData.own = true; return m; };
let GLB = null;

/* o = { trees, byK, trunkI, leafI, max, kinds } — trees/byK/trunkI/leafI من valley.js */
export function addRealTrees(L, o) {
  const q0 = new URLSearchParams(location.search).get('realtrees');
  const MAX = q0 != null ? +q0 : o.max; if (!MAX) return null;
  const kinds = o.kinds || [1];
  const cand = o.trees.filter((t) => kinds.includes(t.k));
  const trunkOf = new Map(), leafOf = new Map();
  o.trees.forEach((t, i) => trunkOf.set(t, i)); for (const k of kinds) o.byK[k].forEach((t, i) => leafOf.set(t, i));
  const api = { n: 0, ready: false, list: [] }; L.realTrees = api;
  let dead = false; (L.onDispose = L.onDispose || []).push(() => { dead = true; });
  GLB = GLB || new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('models/nature/jacaranda.glb');
  GLB.then((g) => { if (!dead) build(g); }).catch((e) => console.warn('🌳 real trees', e));

  function build(g) {
    const wind = L.windT || { value: 0 };
    const leafMat = (map) => { const m = own(new THREE.MeshLambertMaterial({ map, alphaTest: 0.35, side: THREE.DoubleSide, vertexColors: true }));
      m.onBeforeCompile = (sh) => { sh.uniforms.uT = wind;
        /* 🌬️ الريح: الأطراف العالية تتمايل، وكل ورقة ترفرف شوي. والشجر الملاصق للكاميرا يخف بنقاط (ما يسد الشوف) */
        sh.vertexShader = 'uniform float uT;\nvarying vec3 vWp;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 lp=instanceMatrix*vec4(0.,0.,0.,1.);float hh=max(0.,position.y-2.2);float lw=sin(uT*1.1+lp.x*.07+lp.z*.05)*.6+sin(uT*2.3+lp.x*.3)*.25;transformed.x+=hh*.035*lw;transformed.z+=hh*.024*lw;transformed+=normal*sin(uT*4.3+position.x*2.7+position.z*3.1)*.022*hh;')
          .replace('#include <project_vertex>', '#include <project_vertex>\nvWp=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;');
        /* الورق من الوجهين ياخذ نفس اتجاه "برّا التاج" (بدل ما يعتّم الوجه الخلفي) */
        /* من بعيد الصورة المصغّرة تخفّف الشفافية فيصير التاج مخرّم → نقوّي الشفافية حسب درجة التصغير */
        sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n{vec2 mdx=dFdx(vMapUv*1024.),mdy=dFdy(vMapUv*1024.);float ml=max(0.,.5*log2(max(dot(mdx,mdx),dot(mdy,mdy))));diffuseColor.a*=1.+ml*.3;}');
        sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\nnormal *= faceDirection;\n#endif');
        sh.fragmentShader = 'varying vec3 vWp;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n{float fd=smoothstep(1.5,4.5,distance(vWp,cameraPosition));float dth=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453);if(dth>fd)discard;}'); };
      m.customProgramCacheKey = () => 'realLeaf'; return m; };
    /* الموديل مضغوط (أرقام صحيحة + تحويل بالعقدة) → نرجّعه أرقام عادية ونطبّق التحويل، عشان النسخ الجماعية تاخذه صح */
    g.scene.updateMatrixWorld(true);
    const flat = (c) => { const src = c.geometry, geo = new THREE.BufferGeometry();
      for (const k of Object.keys(src.attributes)) { const a = src.attributes[k], n = a.itemSize, f = new Float32Array(a.count * n);
        for (let i = 0; i < a.count; i++) { f[i * n] = a.getX(i); if (n > 1) f[i * n + 1] = a.getY(i); if (n > 2) f[i * n + 2] = a.getZ(i); if (n > 3) f[i * n + 3] = a.getW(i); }
        geo.setAttribute(k, new THREE.BufferAttribute(f, n)); }
      geo.setIndex(src.index); geo.applyMatrix4(c.matrixWorld); geo.computeBoundingSphere(); return geo; };
    /* نسختين: «قريبة» (~٢٧ ألف مثلث) لأقرب NEAR أشجار، و«بعيدة» (~٦٫٥ ألف) للباقي */
    const NEAR = Math.min(MAX, o.near != null ? o.near : 4);
    const parts = [];
    g.scene.traverse((c) => { if (!c.isMesh) return; const leaf = /leaves/.test(c.material.name || c.name), lod = /_far/.test(c.name) ? 1 : 0;
      const cap = lod ? MAX : NEAR; if (!cap) return;
      const mat = leaf ? leafMat(c.material.map) : own(new THREE.MeshLambertMaterial({ map: c.material.map }));
      const im = new THREE.InstancedMesh(flat(c), mat, cap); im.count = 0; im.castShadow = true; im.receiveShadow = true; im.userData.nobatch = true;
      im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3); L.add(im); parts.push({ im, leaf, lod }); });
    api.parts = parts; api.ready = true;
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new V(0, 1, 0), sc = new V(), pp = new V(), z0 = new THREE.Matrix4().makeScale(0, 0, 0), col = new THREE.Color(), white = new THREE.Color(1, 1, 1);
    const saved = new Map(); let cur = new Set(), key = '', tick = 0;
    const hide = (t) => { if (t.burnt) return; const i = trunkOf.get(t), j = leafOf.get(t); const a = new THREE.Matrix4(), b = new THREE.Matrix4(); o.trunkI.getMatrixAt(i, a); o.leafI[t.k].getMatrixAt(j, b); saved.set(t, [a, b]); o.trunkI.setMatrixAt(i, z0); o.leafI[t.k].setMatrixAt(j, z0); };
    const show = (t) => { const s = saved.get(t); saved.delete(t); if (!s || t.burnt) return; o.trunkI.setMatrixAt(trunkOf.get(t), s[0]); o.leafI[t.k].setMatrixAt(leafOf.get(t), s[1]); };
    const update = () => {
      const P = L.P; if (!P || !P.pos) return; const px = P.pos.x, pz = P.pos.z;
      /* أقرب الأشجار (مع هامش: الشجرة الموجودة تبقى إلا إذا جات وحدة أقرب منها بوضوح، عشان ما تتبدّل وأنت واقف) */
      const scored = []; for (const t of cand) { if (t.burnt) continue; const d = Math.hypot(t.x - px, t.z - pz); if (d < 110) scored.push([cur.has(t) ? d * 0.85 : d, t]); }
      scored.sort((a, b) => a[0] - b[0]); const pick = scored.slice(0, MAX).map((s) => s[1]); const next = new Set(pick);
      const k2 = pick.map((t) => trunkOf.get(t)).join(',') + '|' + NEAR; if (k2 === key) return; key = k2;
      for (const t of cur) if (!next.has(t)) show(t); for (const t of next) if (!cur.has(t)) hide(t); cur = next;
      const n = [0, 0];
      pick.forEach((t, r) => { const lod = r < NEAR ? 0 : 1; q.setFromAxisAngle(up, t.r); const s = t.s * 0.8; m4.compose(pp.set(t.x, t.y - 0.15, t.z), q, sc.set(s, s, s));
        const hv = ((t.x * 13.1 + t.z * 7.7) % 1 + 1) % 1; col.setRGB(1.02 + hv * 0.16, 1.38, 0.7 + hv * 0.1); /* كل شجرة لونها يختلف شوي */
        for (const p of parts) if (p.lod === lod) { p.im.setMatrixAt(n[lod], m4); p.im.setColorAt(n[lod], p.leaf ? col : white); } n[lod]++; });
      for (const p of parts) { p.im.count = n[p.lod]; p.im.instanceMatrix.needsUpdate = true; p.im.instanceColor.needsUpdate = true; p.im.computeBoundingSphere(); }
      o.trunkI.instanceMatrix.needsUpdate = true; for (const k of kinds) o.leafI[k].instanceMatrix.needsUpdate = true; api.n = pick.length; api.near = n[0]; api.list = pick;
    };
    update();
    L.anim.push((dt) => { if ((tick -= dt) > 0) return; tick = 0.35; update(); });
  }
  return api;
}
