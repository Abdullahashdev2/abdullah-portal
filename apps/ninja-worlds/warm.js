/* ⚡ ١٨٫٣ «تجهيز الرسم قبل ما تحتاجه» — عشان ما تعلّق اللعبة أول ما يطلع شي جديد (من شكوى «تنهيق وتعليق» بالتابلت).
   ليش كان يعلّق؟
   ١) بالجودة العالية المشهد ينرسم على صورة (التوهّج) = شيدر بدون tone mapping، وكنا نجهّز نسخة الشاشة (غلط):
      يعني نتعب مرة على الفاضي، والنسخة الصحيحة تتجهّز أول ما يطلع الشي وأنت تلعب (تعليقة).
   ٢) شيدرات الظل (كل شي يرمي ظل) والصور والأشكال كانت تنرفع لكرت الشاشة أول ما تشوفها.
   ٣) عدد الأنوار لو تغيّر (زهرة فيها نور انقطفت، نور ورا شي اختفى) = كل المواد تعيد بناء شيدراتها مرة وحدة.
   الحل: بشاشة التحميل نجهّز النسخة الصحيحة، ونرسم ٦ نظرات صغيرة مخفية حولك (فوق/تحت/الجهات الأربع) مع خريطة ظل تغطي العالم كله،
   ونرفع كل الصور. ووقت اللعب نثبّت عدد الأنوار (نور فاضي بداله) عشان ما يتغيّر أبداً. الشكل نفسه بالضبط. */
import * as THREE from 'three';

const SLOTS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'alphaMap', 'aoMap', 'bumpMap', 'lightMap', 'displacementMap', 'specularMap', 'gradientMap', 'matcap',
  'clearcoatMap', 'clearcoatNormalMap', 'clearcoatRoughnessMap', 'sheenColorMap', 'sheenRoughnessMap', 'transmissionMap', 'thicknessMap', 'iridescenceMap', 'iridescenceThicknessMap', 'specularColorMap', 'specularIntensityMap', 'anisotropyMap'];
function texOf(m, out) {
  for (let i = 0; i < SLOTS.length; i++) { const t = m[SLOTS[i]]; if (t && t.isTexture) out.add(t); }
  const u = m.uniforms; if (u) for (const k in u) { const v = u[k] && u[k].value; if (v && v.isTexture) out.add(v); }
}
/* نرفع الصور اللي جاهزة (مو صور تنتظر التحميل، ومو صور رسم) */
export function uploadTextures(R, root) {
  const set = new Set(); let n = 0;
  root.traverse((o) => { const m = o.material; if (!m) return; if (Array.isArray(m)) { for (const x of m) if (x) texOf(x, set); } else texOf(m, set); });
  for (const t of set) {
    if (t.isRenderTargetTexture || t.isVideoTexture || !(t.version > 0)) continue;
    const p = R.properties.get(t); if (p.__version === t.version) continue;
    try { R.initTexture(t); n++; } catch (e) {}
  }
  return n;
}
const _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _v4 = new THREE.Vector4(), _p = new THREE.Vector3();
const LOOKS = [[0, 0], [Math.PI / 2, 0], [Math.PI, 0], [-Math.PI / 2, 0], [0, -Math.PI / 2], [0, Math.PI / 2]];
/* تجهيز كامل (شاشة التحميل/الإقلاع): o = { renderer, scene, camera, target (post.rt أو null), sun, lightDir, center, waterFog, rim(), xr } */
export function warmFull(o) {
  const R = o.renderer, scene = o.scene, cam = o.camera, t0 = performance.now(), rt0 = R.getRenderTarget(), tg = o.target || null;
  let progs = R.info.programs ? R.info.programs.length : 0;
  try {
    if (o.rim) o.rim(); /* حافة نور البطل قبل التجهيز (لا تنضاف بعدين وتعيد البناء) */
    R.setRenderTarget(tg); R.compile(scene, cam);
    if (o.waterFog && scene.fog !== o.waterFog) { const f = scene.fog; scene.fog = o.waterFog; try { R.compile(scene, cam); } finally { scene.fog = f; } } /* 🌊 نسخة تحت الماء */
    const tex = uploadTextures(R, scene);
    if (!o.xr) six(o, tg);
    markSeen(scene); added.length = 0; over = false;
    R.setRenderTarget(rt0);
    return { ms: performance.now() - t0, tex, progs: (R.info.programs ? R.info.programs.length : 0) - progs };
  } catch (e) { try { R.setRenderTarget(rt0); } catch (er) {} return { ms: performance.now() - t0, err: String(e) }; }
}
/* ٦ نظرات صغيرة (١٦×١٦ بكسل) من مكانك: كل شي حولك يتجهّز ويترفع (أشكال، صور، شيدرات)،
   وأول نظرة خريطة الظل تغطي ±٣٢٠م = كل اللي يرمي ظل بالعالم يتجهّز شيدر ظله — حتى المخفي الحين (شجر/صخر حقيقي يطلع لما تقرب)
   نظهره لهالنظرة بس (إلا الأنوار وأي شي فيه نور: عدد الأنوار لازم يبقى نفسه) */
function showHidden(scene) {
  const lit = new Set(), tog = [];
  scene.traverse((o) => { if (o.isLight) for (let p = o; p; p = p.parent) lit.add(p); });
  scene.traverse((o) => { if (o.isLight || lit.has(o)) return; if (o.visible === false) { tog.push(o, 0); o.visible = true; } if (o.castShadow && o.frustumCulled && (o.isMesh || o.isPoints || o.isLine)) { tog.push(o, 1); o.frustumCulled = false; } });
  return () => { for (let i = 0; i < tog.length; i += 2) { if (tog[i + 1]) tog[i].frustumCulled = true; else tog[i].visible = false; } };
}
function six(o, tg) {
  const R = o.renderer, scene = o.scene, cam = o.camera, S = o.sun, sm = R.shadowMap;
  const sc = S && S.castShadow && sm.enabled ? S.shadow.camera : null;
  const keep = { pos: cam.position.clone(), q: cam.quaternion.clone(), fov: cam.fov, asp: cam.aspect, far: cam.far, au: sm.autoUpdate };
  const sk = sc && { l: sc.left, r: sc.right, t: sc.top, b: sc.bottom, n: sc.near, f: sc.far, p: S.position.clone(), tp: S.target.position.clone() };
  const vp = tg ? tg.viewport.clone() : R.getViewport(_v4).clone();
  try {
    if (o.center) cam.position.set(o.center.x, o.center.y + 1.6, o.center.z);
    cam.fov = 100; cam.aspect = 1; cam.far = Math.max(cam.far, 900); cam.updateProjectionMatrix();
    if (sc) { const B = 320; Object.assign(sc, { left: -B, right: B, top: B, bottom: -B, near: 1, far: B * 3.2 }); sc.updateProjectionMatrix(); _p.copy(o.center || cam.position); S.target.position.copy(_p); S.position.copy(_p).addScaledVector(o.lightDir || _p.set(0.4, 1, 0.3).normalize(), B * 1.5); S.updateMatrixWorld(); S.target.updateMatrixWorld(); }
    if (tg) { tg.viewport.set(0, 0, 16, 16); R.setRenderTarget(tg); } else { R.setRenderTarget(null); R.setViewport(0, 0, 16, 16); }
    for (let i = 0; i < LOOKS.length; i++) {
      _e.set(LOOKS[i][1], LOOKS[i][0], 0); cam.quaternion.setFromEuler(_e); cam.updateMatrixWorld(true);
      if (i === 1) sm.autoUpdate = false; /* الظل مرة وحدة بس */
      if (i === 0 && sc) { const back = showHidden(scene); try { R.render(scene, cam); } finally { back(); } } else R.render(scene, cam);
    }
  } finally {
    sm.autoUpdate = keep.au; sm.needsUpdate = true;
    if (sc) { Object.assign(sc, { left: sk.l, right: sk.r, top: sk.t, bottom: sk.b, near: sk.n, far: sk.f }); sc.updateProjectionMatrix(); S.position.copy(sk.p); S.target.position.copy(sk.tp); S.updateMatrixWorld(); S.target.updateMatrixWorld(); }
    if (tg) { tg.viewport.copy(vp); R.setRenderTarget(tg); } else R.setViewport(vp.x, vp.y, vp.z, vp.w);
    cam.position.copy(keep.pos); cam.quaternion.copy(keep.q); cam.fov = keep.fov; cam.aspect = keep.asp; cam.far = keep.far; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  }
}
/* اللي تجهّز قبل (نتخطّاه): تجهيز المشهد كله كان ياخذ ٥٥–٨٥ms بالساحة حتى لو ما فيه شي جديد (تعليقة كل ما وصل موديل) */
/* نحفظ لكل شي مادته اللي تجهّزت (لو انبدلت مادته = جديد) */
const seen = new WeakMap();
export function markSeen(root) { root.traverse((o) => { seen.set(o, o.material || null); }); }
/* الأشياء الجديدة بس (أعلى فرع ما شفناه، أو شي انبدلت مادته) */
export function newRoots(scene) {
  const out = []; const walk = (o) => { if (seen.get(o) !== (o.material || null)) { out.push(o); return; } const c = o.children; for (let i = 0; i < c.length; i++) walk(c[i]); };
  walk(scene); return out;
}
/* تجهيز خفيف وقت اللعب (موديل وصل من النت، أعداء طلعوا، البطل لبس شكل جديد): الأشياء الجديدة بس، بنفس النسخة اللي تنرسم + نرفع صورها.
   hide = وقت اللعب: لو الجهاز يجهّز الشيدرات بالخلفية (KHR_parallel_shader_compile) نخلي الشي الجديد ما ينرسم لين يجهز
   (جزء من ثانية) بدل ما توقف اللعبة تنتظره. الجهاز اللي ما يدعمها: نفس قبل (يتجهّز فوراً) */
const pend = [], peek = []; let tick = 0;
export const wstat = { calls: 0, roots: 0, ms: 0, hidden: 0 }; /* للفحص */
export function warmLight(R, scene, cam, target, roots, hide) {
  roots = roots || newRoots(scene); if (!roots.length) return 0;
  const rt0 = R.getRenderTarget(), t0 = performance.now(); wstat.calls++; wstat.roots += roots.length;
  try {
    R.setRenderTarget(target || null);
    /* compile يمشي على اللي نعطيه (traverse) وياخذ الأنوار والضباب من المشهد نفسه — فنعطيه الفروع الجديدة كأنها مشهد واحد */
    const part = { traverse: (cb) => { for (const r of roots) r.traverse(cb); }, traverseVisible: () => {} };
    let mats = null; try { mats = R.compile(part, cam, scene); } catch (e) { mats = R.compile(scene, cam); }
    for (const r of roots) { uploadTextures(R, r); markSeen(r); }
    /* النسخ الجماعية الفاضية المخفية (الشجر/الصخر الحقيقي قبل ما تقرب): نظهرها فريم واحد وهي فاضية (ما ينرسم منها شي)
       عشان شيدر ظلها يتجهّز الحين مع وصول الموديل، مو بعدين وسط اللعب لما تقرب منها */
    for (const r of roots) r.traverse((o) => { if (o.isInstancedMesh && o.count === 0 && o.visible === false && o.castShadow) { o.visible = true; peek.push([o, o.frustumCulled, tick]); o.frustumCulled = false; } });
    if (hide && mats && mats.size) {
      const wait = new Set(); for (const m of mats) { const pr = R.properties.get(m).currentProgram; if (pr && pr.isReady && !pr.isReady()) wait.add(m); }
      if (wait.size) {
        const hid = []; for (const r of roots) r.traverse((o) => { const m = o.material; if (!m || !o.layers || o.layers.mask === 0) return; if (Array.isArray(m) ? m.some((x) => wait.has(x)) : wait.has(m)) { hid.push(o, o.layers.mask); o.layers.mask = 0; } });
        if (hid.length) { pend.push({ hid, wait, t: performance.now() }); wstat.hidden += hid.length / 2; }
      }
    }
  } finally { R.setRenderTarget(rt0); wstat.ms += performance.now() - t0; }
  return roots.length;
}
/* كل فريم (رخيص لو ما فيه شي ينتظر): الشي اللي جهز شيدره يرجع ينرسم. أقصى انتظار ٣ ثواني */
export function pollWarm(R) {
  tick++; /* نرجّعها بعد ما ينرسم فريم كامل على الأقل */
  for (let i = peek.length - 1; i >= 0; i--) { const [o, fc, t] = peek[i]; if (t > tick - 2) continue; o.frustumCulled = fc; if (o.count === 0) o.visible = false; peek.splice(i, 1); }
  if (!pend.length) return 0; const now = performance.now();
  for (let i = pend.length - 1; i >= 0; i--) {
    const P = pend[i]; let ok = now - P.t > 3000;
    if (!ok) { ok = true; for (const m of P.wait) { const pr = R.properties.get(m).currentProgram; if (pr && pr.isReady && !pr.isReady()) { ok = false; break; } } }
    if (ok) { for (let k = 0; k < P.hid.length; k += 2) if (P.hid[k].layers.mask === 0) P.hid[k].layers.mask = P.hid[k + 1]; pend.splice(i, 1); }
  }
  return pend.length;
}
/* أي شي ينضاف للمشهد (مؤثر، عدو، موديل) نعرف عنه قبل ما ينرسم: نسجّل اللي انضاف بس (بدون ما نمشي على المشهد كله كل فريم) */
const added = []; let over = false;
export function watchAdds(T) {
  const P = T.Object3D.prototype; if (P.add.nwWatch) return; const A = P.add;
  const f = function () { if (added.length < 4000) for (let i = 0; i < arguments.length; i++) added.push(arguments[i]); else over = true; return A.apply(this, arguments); };
  f.nwWatch = true; P.add = f;
}
/* الجديد اللي صار بالمشهد من آخر فريم: [] = ما فيه شي، null = كثير (نفحص المشهد كله) */
export function takeAdded(scene) {
  if (over) { over = false; added.length = 0; return null; }
  if (!added.length) return added; const out = new Set();
  for (let i = added.length - 1; i >= 0; i--) {
    const o = added[i]; if (seen.get(o) === (o.material || null)) continue;
    let top = o, p = o.parent; for (; p && p !== scene; p = p.parent) if (seen.get(p) !== (p.material || null)) top = p; /* أعلى فرع جديد بس */
    if (p) out.add(top);
  }
  added.length = 0; return [...out];
}

/* 💡 تثبيت عدد الأنوار: three.js يبني شيدر لكل عدد أنوار. لو نور انطفى بإخفاء (أو شي فوقه اختفى) كل المواد تتعاد مرة وحدة.
   نحسب الأنوار الظاهرة وقت التحميل، وكل فريم: لو نقص واحد نشغّل «نور فاضي» (شدته صفر، بعيد) بداله — العدد ما يتغيّر، والشكل نفسه */
const lock = { list: [], n: 0, pool: [], kind: 'isPointLight', scene: null };
function shown(o, top) { for (let p = o; p; p = p.parent) { if (!p.visible) return false; if (p === top) return true; } return false; }
/* fresh = عالم جديد (شاشة تحميل: نعدّ من جديد). غيره (موديل/أعداء وصلوا): نحافظ على نفس العدد اللي ينرسم الحين */
export function lockLights(scene, fresh) {
  lock.scene = scene; const old = fresh ? 0 : lock.pool.reduce((a, d) => a + (d.visible ? 1 : 0), 0); lock.list = [];
  scene.traverse((o) => { if (o.isPointLight && !o.userData.nwDummy) lock.list.push(o); });
  let n = 0; for (const l of lock.list) if (shown(l, scene)) n++;
  lock.n = n + old; holdLights(); return lock.n;
}
export function holdLights() {
  const L = lock.list; let v = 0;
  for (let i = 0; i < L.length; i++) if (shown(L[i], lock.scene)) v++;
  const need = Math.max(0, lock.n - v);
  while (lock.pool.length < need) { const d = new THREE.PointLight(0x000000, 0, 0.01, 2); d.position.set(0, -9000, 0); d.castShadow = false; d.userData.nwDummy = true; d.matrixAutoUpdate = false; d.updateMatrix(); lock.scene.add(d); lock.pool.push(d); }
  for (let i = 0; i < lock.pool.length; i++) { const on = i < need; if (lock.pool[i].visible !== on) lock.pool[i].visible = on; }
  return need;
}
export const lightLock = lock;
