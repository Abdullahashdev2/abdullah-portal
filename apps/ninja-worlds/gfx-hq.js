/* ✨ «نقلة الرسوم ٢» (١٨٫٣): الأجهزة القوية تشوف فرق واضح — والجوال الضعيف والتلفزيون ما يدفعون ولا رسمة زيادة.
   ١) ظل تلامس ناعم تحت أقدام البطل والأعداء والشخصيات: رسمة وحدة للكل (بدل ظل البطل القديم) — يبين حتى لو الظلال طافية
   ٢) حواف الظل أنعم بالجودة العالية: نفس عدد العيّنات بس أوسع (بدون أي تمريرة زيادة)
   ٣) الماء: موج هادي، انعكاس السما الحقيقية (نفس صورة السما المكعّبة)، لمعة الشمس، رغوة ناعمة عند الشط، ولون ضحل/عميق
      — بالجودة العالية بس. الجودة المتوسطة وأقل والتلفزيون: نفس الماء الرخيص القديم بالضبط.
   كل شي بمفاتيح مشتركة (uniforms): تغيير الجودة ما يعيد بناء أي شيدر. */
import * as THREE from 'three';

/* مفاتيح مشتركة لكل مواد الماء والسما */
export const HQ = {
  hq: { value: 0 }, /* ١ = جودة عالية/فائقة (جهاز قوي)، ٠ = الشكل الرخيص */
  sunDir: { value: new THREE.Vector3(0.3, 0.8, -0.4) },
  sunCol: { value: new THREE.Color(1, 0.95, 0.85) },
  skyTop: { value: new THREE.Color(0x3d7fd1) },
  skyHor: { value: new THREE.Color(0xc9dcef) },
  amb: { value: new THREE.Color(1, 1, 1) },
  skyCube: { value: null },
  skyOk: { value: 0 },
};

const NOISE = `
float nwH(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float nwN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(nwH(i),nwH(i+vec2(1.,0.)),f.x),mix(nwH(i+vec2(0.,1.)),nwH(i+vec2(1.,1.)),f.x),f.y);}
`;

/* ---------- ٢) حواف ظل أنعم: PCFSoft يقرأ shadowRadius (كان يتجاهله). نصف القطر ١ = نفس الشكل القديم بالضبط ---------- */
(function softShadowEdges() {
  try {
    const C = THREE.ShaderChunk, s = C.shadowmap_pars_fragment, re = /float dx = texelSize\.x;\s*float dy = texelSize\.y;/g;
    if (s.includes('NW_SOFT') || (s.match(re) || []).length !== 1) return;
    C.shadowmap_pars_fragment = s.replace(re, '/* NW_SOFT */ float dx = texelSize.x * shadowRadius;\n\t\t\tfloat dy = texelSize.y * shadowRadius;');
  } catch (e) {}
})();

/* ---------- ٣) الماء ---------- */
const WATER_VS = `#include <fog_pars_vertex>
uniform float t;varying vec3 wp;
void main(){vec3 p=position;p.y+=sin(p.x*.6+t*1.6)*.08+cos(p.z*.5+t*1.3)*.08;vec4 w=modelMatrix*vec4(p,1.);wp=w.xyz;vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`;
const WATER_FS = `#include <fog_pars_fragment>
uniform float t,hq,skyOk,hasShore;uniform vec3 c,sunDir,sunCol,skyTop,skyHor,amb;uniform samplerCube skyCube;uniform sampler2D shore;uniform vec4 box;varying vec3 wp;
${NOISE}
void main(){
  if (hq < .5) {
    /* الشكل القديم (الجوال/التلفزيون) بالضبط */
    float a=sin(wp.x*1.3+t*2.)*sin(wp.z*1.1-t*1.7);float s=smoothstep(.6,1.,a);vec3 col=mix(c,vec3(.85,1.,1.),s*.6);gl_FragColor=vec4(col,.62+s*.2);
  } else {
    float sd = mix(1., texture2D(shore, (wp.xz - box.xy) / box.zw).r, hasShore); /* ٠ عند الشط ← ١ بعيد عنه */
    vec2 p = wp.xz;
    vec2 d1 = vec2(.8, .6), d2 = vec2(-.6, .8), d3 = vec2(.28, -.96), d4 = vec2(-.94, -.34);
    vec2 g = d1 * cos(dot(d1, p) * .9 + t * 1.2) * .08 + d2 * cos(dot(d2, p) * 1.7 + t * 1.7) * .06
           + d3 * cos(dot(d3, p) * 3.1 - t * 2.3) * .045 + d4 * cos(dot(d4, p) * 5.3 + t * 2.9) * .03;
    vec2 rp = p * 1.35 + vec2(t * .33, t * .21);
    float n0 = nwN(rp), nx = nwN(rp + vec2(.18, 0.)), nz = nwN(rp + vec2(0., .18));
    g += vec2(nx - n0, nz - n0) * .9;
    g *= .5 + .5 * smoothstep(0., .45, sd);
    vec3 N = normalize(vec3(-g.x, 1., -g.y));
    vec3 V = normalize(cameraPosition - wp);
    vec3 R = reflect(-V, N); R.y = abs(R.y) + .02;
    vec3 skyA = mix(skyHor, skyTop, clamp(R.y * 1.6, 0., 1.));
    vec3 sky = mix(skyA, textureCube(skyCube, R).rgb, skyOk);
    float lit = max(sunDir.y, 0.);
    if (gl_FrontFacing) {
      float ndv = clamp(dot(N, V), 0., 1.);
      float F = .02 + .98 * pow(1. - ndv, 5.);
      vec3 deepC = c * vec3(.14, .4, .62);
      vec3 shallowC = c * vec3(.5, 1.05, .92) + vec3(.01, .06, .05);
      vec3 body = mix(shallowC, deepC, smoothstep(0., .8, sd)) * (amb * .6 + sunCol * .35 * lit + .03);
      body += c * sunCol * .25 * clamp(dot(g, sunDir.xz) * 3. + .15, 0., 1.);
      vec3 col = mix(body, sky, clamp(F * .95, 0., 1.));
      float sp = max(dot(R, sunDir), 0.);
      col += sunCol * (pow(sp, 260.) * 5. + pow(sp, 24.) * .12);
      float fn = nwN(p * 1.7 + vec2(t * .3, -t * .25));
      float band = 1. - smoothstep(0., .14, sd);
      float lines = smoothstep(.6, 1., sin(sd * 44. - t * 1.5 + fn * 3.)) * (1. - smoothstep(.04, .26, sd));
      float fo = clamp(band * (.35 + .65 * fn) + lines * .55 * fn, 0., 1.) * hasShore;
      col = mix(col, amb * .95 + sunCol * .4 * lit + .04, fo * .8);
      gl_FragColor = vec4(col, clamp(mix(.34, .64, smoothstep(0., .6, sd)) + F * .55 + fo * .35, 0., 1.));
    } else {
      /* من تحت الماء: «نافذة» السما فوقك، والباقي انعكاس أزرق غامق */
      float up = clamp(-V.y, 0., 1.);
      float win = smoothstep(.6, .82, up + (g.x + g.y) * .25);
      vec3 deep = c * vec3(.25, .55, .7) * (amb * .7 + .06);
      gl_FragColor = vec4(mix(deep, sky * .9 + sunCol * .12, win), mix(.8, .5, win));
    }
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
  #include <fog_fragment>
}`;
const SHORE0 = (() => { const d = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1, THREE.RGBAFormat); d.needsUpdate = true; return d; })();
/* مادة الماء الموحّدة لـ K.water: نفس الشبكة، رسمة وحدة (كانت رسمتين: وجهين شفافين) */
export function waterMat(color, box) {
  const m = new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, c: { value: new THREE.Color(color) }, hq: HQ.hq, sunDir: HQ.sunDir, sunCol: HQ.sunCol, skyTop: HQ.skyTop, skyHor: HQ.skyHor, amb: HQ.amb, skyCube: HQ.skyCube, skyOk: HQ.skyOk,
      shore: { value: SHORE0 }, hasShore: { value: 0 }, box: { value: new THREE.Vector4(box.x0, box.z0, box.x1 - box.x0, box.z1 - box.z0) }, fogColor: { value: new THREE.Color() }, fogDensity: { value: 0 } },
    transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: true, vertexShader: WATER_VS, fragmentShader: WATER_FS,
  });
  m.forceSinglePass = true; m.userData.own = true; m.userData.nwWater = { ...box, baked: false };
  return m;
}
/* خريطة «المسافة عن الشط» (مرة وحدة لكل ماء، وبس لما الجودة عالية): أي صندوق/أرض يقطع سطح الماء = شط، وحواف الماء كمان */
function bakeShore(L, m) {
  const W = m.userData.nwWater; W.baked = true;
  const w = W.x1 - W.x0, d = W.z1 - W.z0, cs = Math.max(0.35, Math.max(w, d) / 128), nx = Math.max(4, Math.ceil(w / cs)), nz = Math.max(4, Math.ceil(d / cs));
  const D = new Float32Array(nx * nz).fill(1e9), y = W.y1, BIG = 1e9;
  for (let i = 0; i < nx; i++) { D[i] = 0; D[(nz - 1) * nx + i] = 0; }
  for (let j = 0; j < nz; j++) { D[j * nx] = 0; D[j * nx + nx - 1] = 0; }
  for (const b of L.boxes || []) {
    if (b.active === false || b.terrain || b.max.x - b.min.x > 2000 || b.max.y < y - 0.35 || b.min.y > y + 0.25 || b.max.x < W.x0 || b.min.x > W.x1 || b.max.z < W.z0 || b.min.z > W.z1) continue;
    const i0 = Math.max(0, Math.floor((b.min.x - W.x0) / cs)), i1 = Math.min(nx - 1, Math.floor((b.max.x - W.x0) / cs)), j0 = Math.max(0, Math.floor((b.min.z - W.z0) / cs)), j1 = Math.min(nz - 1, Math.floor((b.max.z - W.z0) / cs));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) D[j * nx + i] = 0;
  }
  const H = L.terrain && L.terrain.h;
  if (H) for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) if (H(W.x0 + (i + 0.5) * cs, W.z0 + (j + 0.5) * cs) > y - 0.15) D[j * nx + i] = 0;
  /* مسافة تقريبية بمرّتين (٣-٤ chamfer) */
  const A = 1, B = 1.4142;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; let v = D[k]; if (v === 0) continue;
    if (i > 0) v = Math.min(v, D[k - 1] + A); if (j > 0) { v = Math.min(v, D[k - nx] + A); if (i > 0) v = Math.min(v, D[k - nx - 1] + B); if (i < nx - 1) v = Math.min(v, D[k - nx + 1] + B); } D[k] = v; }
  for (let j = nz - 1; j >= 0; j--) for (let i = nx - 1; i >= 0; i--) { const k = j * nx + i; let v = D[k]; if (v === 0) continue;
    if (i < nx - 1) v = Math.min(v, D[k + 1] + A); if (j < nz - 1) { v = Math.min(v, D[k + nx] + A); if (i < nx - 1) v = Math.min(v, D[k + nx + 1] + B); if (i > 0) v = Math.min(v, D[k + nx - 1] + B); } D[k] = v; }
  const px = new Uint8Array(nx * nz * 4), RANGE = 7;
  for (let k = 0; k < nx * nz; k++) { const v = D[k] >= BIG ? 255 : Math.min(255, Math.round((D[k] * cs / RANGE) * 255)); px[k * 4] = px[k * 4 + 1] = px[k * 4 + 2] = v; px[k * 4 + 3] = 255; }
  const tex = new THREE.DataTexture(px, nx, nz, THREE.RGBAFormat); tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
  m.uniforms.shore.value = tex; m.uniforms.hasShore.value = 1;
  (L.onDispose = L.onDispose || []).push(() => tex.dispose());
}

/* ---------- ١) ظل التلامس: رسمة وحدة (InstancedMesh) لكل الأقدام ---------- */
const MAXC = 24;
let CS = null;
function contactMesh(scene) {
  const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2);
  const aO = new THREE.InstancedBufferAttribute(new Float32Array(MAXC), 1); aO.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aO', aO);
  const m = new THREE.ShaderMaterial({
    uniforms: { k: { value: 1 }, core: { value: 0.5 } }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    vertexShader: 'attribute float aO;varying vec2 vP;varying float vO;void main(){vP=position.xz*2.;vO=aO;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
    /* ظل عريض ناعم + قلب غامق صغير تحت القدم (إحساس «انسداد الضوء» عند التلامس) — بدون صور ولا حلقات */
    fragmentShader: 'uniform float k,core;varying vec2 vP;varying float vO;void main(){float r=length(vP);float s=1.-smoothstep(0.,1.,r);s*=s;float c=1.-smoothstep(0.,.62,r);gl_FragColor=vec4(0.,0.,0.,clamp((s*.62*k+c*c*core),0.,.9)*vO);}',
  });
  const mesh = new THREE.InstancedMesh(g, m, MAXC); mesh.count = 0; mesh.frustumCulled = false; mesh.renderOrder = 2; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.userData.dyn = true; scene.add(mesh);
  return { mesh, aO, m, mat: new THREE.Matrix4(), q: new THREE.Quaternion(), s: new THREE.Vector3(), p: new THREE.Vector3() };
}
const SKIP = { thrown: 1, held: 1, dragged: 1, rise: 1 };
function contactTick(o, shadowOn) {
  if (!o.scene) return; if (!CS) CS = contactMesh(o.scene);
  const C = CS, cam = o.camera; let n = 0;
  const put = (x, y, z, sc, op) => {
    if (n >= MAXC || op < 0.03) return;
    if (cam) { const dd = (x - cam.position.x) ** 2 + (z - cam.position.z) ** 2; if (dd > 1600) return; if (dd > 900) op *= (1600 - dd) / 700; }
    C.p.set(x, y, z); C.s.set(sc, 1, sc); C.mat.compose(C.p, C.q, C.s); C.mesh.setMatrixAt(n, C.mat); C.aO.array[n] = op; n++;
  };
  const b = o.blob;
  if (b) { if (b.visible) put(b.position.x, b.position.y, b.position.z, b.scale.x * 1.25, b.material.opacity); b.visible = false; } /* ظل البطل القديم ← صار جزء من هذي الرسمة */
  if (o.npc && o.npc.root && o.npc.root.visible && o.npc.root.parent) { const p = o.npc.root.position; put(p.x, p.y + 0.03, p.z, 1.3, 1); }
  const E = o.enemies && o.enemies.list;
  if (E) for (let i = 0; i < E.length && n < MAXC; i++) {
    const e = E[i], g = e.m && e.m.g; if (!g || e.gone || !g.visible || !g.parent || (e.def && e.def.build) || SKIP[e.st]) continue;
    put(e.pos.x, e.pos.y + 0.03, e.pos.z, e.boss ? 3.2 : e.big ? 1.9 : 1.3, e.alive ? 1 : 0.6);
  }
  C.mesh.count = n; C.mesh.visible = n > 0;
  if (n) { C.mesh.instanceMatrix.needsUpdate = true; C.aO.needsUpdate = true; }
  /* الظلال شغّالة: الظل الحقيقي موجود، فنخلي القلب (التلامس) والعريض أخف. طافية (الجوال الضعيف/التلفزيون): الظل كامل */
  C.m.uniforms.k.value = shadowOn ? 0.5 : 1; C.m.uniforms.core.value = shadowOn ? 0.5 : 0.35;
}

/* ---------- كل فريم ---------- */
/* للفحص فقط: __nwGfx.force = 0/1 يجبر الشكل (مقارنة قبل/بعد بنفس اللقطة) */
export const HQDBG = { force: -1, noFill: false, noContact: false };
try { window.__nwGfx = HQDBG; } catch (e) {}
export function hqTick(dt, o) {
  const hq = HQDBG.force >= 0 ? HQDBG.force : !o.lite && o.q <= 1 ? 1 : 0; HQ.hq.value = hq;
  const shadowOn = !!(o.sun && o.sun.castShadow && o.renderer && o.renderer.shadowMap.enabled);
  /* حواف الظل: أنعم بالجودة العالية (خريطة ٢٠٤٨)، والباقي نفس القديم */
  if (o.sun) o.sun.shadow.radius = hq ? 2 : 1;
  try { if (!HQDBG.noContact) contactTick(o, shadowOn); else if (CS) CS.mesh.visible = false; } catch (e) {}
  if (o.sky && o.sun && o.hemi) {
    const s = o.sky.material.uniforms.sunPosition.value; HQ.sunDir.value.copy(s).normalize();
    const up = Math.max(0, Math.min(1, HQ.sunDir.value.y * 3 + 0.15));
    HQ.sunCol.value.copy(o.sun.color).multiplyScalar(Math.min(1.4, o.sun.intensity / 2.4) * up + 0.02);
    HQ.amb.value.copy(o.hemi.color).multiplyScalar(o.hemi.intensity * 0.95);
    if (o.scene && o.scene.fog) HQ.skyHor.value.copy(o.scene.fog.color);
    HQ.skyTop.value.copy(o.hemi.color).multiplyScalar(0.55).lerp(HQ.skyHor.value, 0.25);
    const sc = o.skyC, ok = !!(sc && sc.rt && sc.key && o.sky.visible && !o.lite);
    HQ.skyOk.value = ok ? 1 : 0; HQ.skyCube.value = ok ? sc.rt.texture : null;
  }
  const L = o.level;
  if (hq && L && L.hqWaters) for (const m of L.hqWaters) if (!m.userData.nwWater.baked) { try { bakeShore(L, m); } catch (e) { m.userData.nwWater.baked = true; } }
}
