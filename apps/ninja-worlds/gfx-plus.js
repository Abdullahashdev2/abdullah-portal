/* ✨ «نقلة الجرافيكس» (١٧٫٢): لمسات تخلي كل العوالم أجمل — وبدون ولا رسمة (draw call) زيادة.
   ١) غيوم ناعمة بالسما + سما أعمق فوق (تنرسم مرة بالصورة المكعّبة، مو كل فريم)
   ٢) تدريج سينمائي بعد الإضاءة: ظلال باردة خفيفة، نور دافي، تباين ناعم، وحبيبات فيلم خفيفة جداً (بالجودة العالية بس)
   ٣) الأرض والحجر ما يصيرون بلاط مكرّر: تفاوت لون خفيف بين البلاطات وبقع كبيرة حسب المكان
   ٤) حافة نور على البطل (rim) عشان يبين عن الخلفية — أقوى بالعوالم الغامقة
   ٥) بوابات الساحة: دوّامة لها عمق (طبقات تتحرك مع زاوية نظرك) ونور يتوهّج
   ٦) الجبال البعيدة: صخر بتعرّجات وثلج على القمم بدل أهرامات رمادية
   كل شي يتحكم فيه مستوى الجودة: الأجهزة الضعيفة (سريعة/أسرع/التلفزيون) تطفي الإضافات بمفتاح واحد (بدون إعادة بناء الشيدرات). */
import * as THREE from 'three';
import { Sky } from 'sky';
import { HQ, HQDBG, hqTick } from './gfx-hq.js'; /* ✨ ١٨٫٣: ظل التلامس + ماء وسما عالية الجودة */

/* مفاتيح مشتركة (uniforms) — تتغيّر بدون ما نعيد بناء أي شيدر */
export const GFX = {
  on: { value: 1 }, /* ١ = اللمسات شغّالة، ٠ = طافية (الأجهزة الضعيفة) */
  rim: { value: new THREE.Color(0, 0, 0) },
  vary: { value: 1 },
  fill: { value: new THREE.Color(0, 0, 0) }, /* ١٨٫٣ نور مرتد خفيف على الجهة المظلّلة من الشخصيات */
};

const NOISE = `
float nwH(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float nwN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(nwH(i),nwH(i+vec2(1.,0.)),f.x),mix(nwH(i+vec2(0.,1.)),nwH(i+vec2(1.,1.)),f.x),f.y);}
`;

/* ---------- ١) السما: غيوم + عمق ---------- */
(function patchSky() {
  const S = Sky.SkyShader; if (S.nwPatched) return; S.nwPatched = true;
  S.uniforms.nwCloud = { value: 0.5 }; S.uniforms.nwDeep = { value: 0.6 }; S.uniforms.nwSeed = { value: new THREE.Vector2(0, 0) }; S.uniforms.nwHQ = { value: 0 };
  const CL = `
  {
    float dy = direction.y, sunH = vSunDirection.y;
    if (nwHQ > .5) {
      /* ١٨٫٣ (الجودة العالية): قرص شمس حقيقي يتوهّج + حزام دافي على الأفق وقت الغروب/الشروق، وسما أبرد فوق */
      float day2 = smoothstep(-.1, .04, sunH), low = (1. - smoothstep(.02, .34, sunH)) * day2;
      float lumS = dot(retColor, vec3(.2126, .7152, .0722));
      vec2 hd = normalize(direction.xz + vec2(1e-4)), sdir = normalize(vSunDirection.xz + vec2(1e-4));
      float az = dot(hd, sdir) * .5 + .5;
      float band = exp(-max(dy, 0.) * 8.) * smoothstep(-.08, .02, dy);
      retColor += vec3(1., .44, .17) * band * az * az * low * (lumS * .8 + .04);
      retColor *= mix(vec3(1.), vec3(.88, .9, 1.1), low * smoothstep(.12, .7, dy));
      float ct = max(cosTheta, 0.);
      vec3 sc = pow(Fex, vec3(.55));
      float disk = smoothstep(.99986, .99993, cosTheta);
      retColor += sc * (disk * 12. + pow(ct, 420.) * 1.4 + pow(ct, 48.) * (.18 + .3 * low)) * day2;
    }
    retColor *= mix(vec3(1.), vec3(.6,.78,1.1), smoothstep(-.02,.55,dy) * nwDeep * smoothstep(-.05,.2,sunH));
    if (nwCloud > 0.001 && dy > -.03) {
      vec2 cp = direction.xz / (max(dy, 0.) + .1) * 1.1 + nwSeed;
      float a = .5, s = 0.; vec2 q = cp;
      for (int i = 0; i < 5; i++) { s += a * nwN(q); q = q * 2.07 + vec2(13.1, 7.7); a *= .5; }
      s /= .97;
      float cov = mix(.74, .4, nwCloud);
      float m = smoothstep(cov, cov + .26, s);
      m *= smoothstep(-.03, .1, dy) * (1. - .55 * smoothstep(.45, .95, dy));
      float sh = smoothstep(cov - .1, cov + .5, nwN(cp * 2.3 + 5.3) * .5 + s * .5);
      float day = smoothstep(-.14, .28, sunH);
      float lum = dot(retColor, vec3(.2126, .7152, .0722));
      vec3 warm = mix(vec3(1., .56, .38), vec3(1., .97, .94), smoothstep(.03, .4, sunH));
      vec3 cc = warm * (lum * 1.9 + .02) * (1.1 - .45 * sh);
      cc += warm * pow(max(cosTheta, 0.), 7.) * lum * 1.4 * (1. - m * .5);
      vec3 nightC = vec3(.05, .06, .1) * (lum * 3. + .35);
      cc = mix(nightC, cc, day);
      retColor = mix(retColor, cc, m * .88);
    }
  }
  gl_FragColor = vec4( retColor, 1.0 );`;
  S.fragmentShader = S.fragmentShader.replace('uniform vec3 up;', 'uniform vec3 up;\nuniform float nwCloud;\nuniform float nwDeep;\nuniform vec2 nwSeed;\nuniform float nwHQ;\n' + NOISE).replace('gl_FragColor = vec4( retColor, 1.0 );', CL);
})();
/* كمية الغيوم لكل عالم (cfg.clouds يغلبها) */
const CLOUDS = { hub: 0.62, w1: 0.38, w2: 0.5, w3: 0.22, w4: 0.5, w5: 0.32, w6: 0.18, w7: 0.75, w9: 0.4, w10: 0.45, w11: 0.55, w12: 0.4, w13: 0.45, w15: 0.4, w16: 0.4, w17: 0.25 };
let skyRef = null, skyCRef = null;
export function gfxAtmo(cfg, sky, skyC) {
  if (sky) skyRef = sky; if (skyC) skyCRef = skyC;
  if (!cfg || !sky) return; const u = sky.material.uniforms; if (!u.nwCloud) return;
  const id = cfg.id || '', want = cfg.clouds != null ? cfg.clouds : CLOUDS[id] != null ? CLOUDS[id] : 0.4;
  u.nwCloud.value = want; let h = 0; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 997; u.nwSeed.value.set(h * 0.731, h * 0.377);
  if (skyC) skyC.key = null; /* الغيوم تغيّرت → نعيد رسم السما المكعّبة */
}

/* ---------- ٢) تدريج سينمائي (داخل تمريرة التوهّج — بالجودة العالية بس) ---------- */
const GRADE2 = { /* ظل (لون يضاف للغامق) · نور (للفاتح) · تباين ناعم · حبيبات */
  hub: { sh: [-0.02, 0.0, 0.05], hi: [0.04, 0.02, -0.02], s: 0.22, gr: 0.012 },
  w1: { sh: [0.0, -0.01, 0.04], hi: [0.05, 0.02, -0.03], s: 0.2, gr: 0.014 },
  w2: { sh: [0.01, -0.01, 0.06], hi: [0.04, 0.01, 0.0], s: 0.2, gr: 0.012 },
  w3: { sh: [-0.01, 0.0, 0.04], hi: [0.05, 0.03, -0.03], s: 0.2, gr: 0.014 },
  w4: { sh: [-0.02, 0.02, 0.05], hi: [0.02, 0.03, 0.01], s: 0.18, gr: 0.01 },
  w5: { sh: [0.0, 0.0, 0.06], hi: [0.02, 0.02, 0.04], s: 0.2, gr: 0.016 },
  w6: { sh: [0.03, -0.01, 0.02], hi: [0.05, 0.02, -0.03], s: 0.22, gr: 0.016 },
};
const DEF2 = { sh: [-0.01, 0.0, 0.04], hi: [0.03, 0.015, -0.015], s: 0.18, gr: 0.012 };
let gradeId = 'hub';
export function gfxComp(m) {
  if (!m || m.userData.nw) return m; m.userData.nw = true;
  Object.assign(m.uniforms, { nwSh: { value: new THREE.Vector3() }, nwHi: { value: new THREE.Vector3() }, nwS: { value: 0.2 }, nwGr: { value: 0.012 }, nwT: { value: 0 }, nwOn: GFX.on });
  m.fragmentShader = m.fragmentShader.replace('varying vec2 vUv;', 'varying vec2 vUv;uniform vec3 nwSh,nwHi;uniform float nwS,nwGr,nwT,nwOn;')
    .replace('#include <tonemapping_fragment>', `#include <tonemapping_fragment>
if (nwOn > .5) { vec3 g = sqrt(clamp(gl_FragColor.rgb, 0., 1.)); float L = dot(g, vec3(.2126,.7152,.0722));
  g += (nwSh * (1. - smoothstep(.05, .55, L)) * smoothstep(0., .12, L) + nwHi * smoothstep(.5, 1., L)) * .6;
  g = mix(g, g * g * (3. - 2. * g), nwS);
  float gn = fract(sin(dot(gl_FragCoord.xy + vec2(nwT * 61.7, nwT * 23.3), vec2(12.9898, 78.233))) * 43758.5453) - .5;
  g += gn * nwGr;
  g = max(g, 0.); g *= g;
  gl_FragColor.rgb = max(g, 0.); }`);
  setGrade(m, gradeId); return m;
}
function setGrade(m, id) {
  const g = GRADE2[id] || DEF2, u = m.uniforms; u.nwSh.value.set(...g.sh); u.nwHi.value.set(...g.hi); u.nwS.value = g.s; u.nwGr.value = g.gr;
}
export function gfxGrade(id, post) { gradeId = id; if (post && post.comp && post.comp.uniforms.nwSh) setGrade(post.comp, id); }

/* ---------- ٣) تفاوت الأرض والحجر ---------- */
const TILES = { marble: 2, metal: 2, deck: 4 };
export function gfxVary(m, kind) {
  if (!m || m.userData.nwVary) return m; m.userData.nwVary = true;
  const tiles = TILES[kind] || 0, prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    if (prev) prev.call(m, sh, r);
    sh.uniforms.nwOn = GFX.on; sh.uniforms.nwVaryK = GFX.vary; sh.uniforms.nwTiles = { value: tiles };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vNwW;').replace('#include <project_vertex>', `#include <project_vertex>
{ vec4 nwP = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
nwP = batchingMatrix * nwP;
#endif
#ifdef USE_INSTANCING
nwP = instanceMatrix * nwP;
#endif
vNwW = ( modelMatrix * nwP ).xyz; }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vNwW;\nuniform float nwOn;\nuniform float nwVaryK;\nuniform float nwTiles;\n' + NOISE).replace('#include <map_fragment>', `#include <map_fragment>
if (nwOn > .5) {
  vec2 wp = vNwW.xz + vec2(vNwW.y * .7, -vNwW.y * .5);
  float big = nwN(wp * .07) * .62 + nwN(wp * .29 + 7.3) * .38;
  vec3 tint = mix(vec3(1.05, 1.0, .94), vec3(.94, .98, 1.05), big);
  diffuseColor.rgb *= tint * (1. + (big - .5) * .26 * nwVaryK);
#ifdef USE_MAP
  if (nwTiles > 0.) { float th = nwH(floor(vMapUv * nwTiles) + .5); diffuseColor.rgb *= 1. + (th - .5) * .14 * nwVaryK; }
#endif
}`);
  };
  const ck = m.customProgramCacheKey ? m.customProgramCacheKey.bind(m) : null;
  m.customProgramCacheKey = () => (ck ? ck() : '') + 'nwVary';
  return m;
}

/* ---------- ٤) حافة نور على البطل ---------- */
function rimMat(m) {
  if (!m || !m.isMeshStandardMaterial || m.userData.nwRim) return false; m.userData.nwRim = true;
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    if (prev) prev.call(m, sh, r);
    sh.uniforms.nwRim = GFX.rim; sh.uniforms.nwFill = GFX.fill;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 nwRim;\nuniform vec3 nwFill;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{ float nwF = 1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.); totalEmissiveRadiance += nwRim * (nwF * nwF * nwF) * (.35 + .65 * diffuseColor.a); }`)
      /* ١٨٫٣: نور مرتد ناعم على الجهة اللي ما تشوف الشمس (مثل عاكس التصوير) — الوجه والذراع بالظل ما يصيرون أسود */
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
{ float nwB = clamp(.5 - .5 * dot(geometryNormal, directionalLights[0].direction), 0., 1.); reflectedLight.indirectDiffuse += material.diffuseColor * nwFill * (.25 + .75 * nwB * nwB); }
#endif`);
  };
  const ck = m.customProgramCacheKey ? m.customProgramCacheKey.bind(m) : null;
  m.customProgramCacheKey = () => (ck ? ck() : '') + 'nwRim2';
  return true;
}
/* الأعداء والشخصيات: نفس الحافة والنور المرتد — مرة وحدة لكل جسم جديد (قبل أول رسمة، فما فيه تعليق) */
function charRoot(root, renderer) {
  if (!root || root.userData.nwChar) return; root.userData.nwChar = true;
  root.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (rimMat(m) && renderer && renderer.properties.get(m).program) m.needsUpdate = true;
  });
}
let rimT = 0;
/* كل ثانية: أي قطعة جديدة على البطل (لبس، شخصية، موديل وصل من النت) تاخذ حافة النور */
export function gfxRim(root, renderer, dt) {
  if (!root || (rimT -= dt) > 0) return; rimT = 1;
  root.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (rimMat(m) && renderer && renderer.properties.get(m).program) m.needsUpdate = true;
  });
}

/* ---------- ٥) بوابة لها عمق ---------- */
export const PORTAL_VS = 'varying vec2 vUv;varying vec3 vV;void main(){vUv=uv;vec3 w=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;vV=vec3(dot(w,modelMatrix[0].xyz),dot(w,modelMatrix[1].xyz),dot(w,modelMatrix[2].xyz));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
export const PORTAL_FS = `varying vec2 vUv;varying vec3 vV;uniform float t;uniform vec3 c;uniform float on;
${NOISE}
float layer(vec2 p, float d, float sp) {
  float r = length(p), a = atan(p.y, p.x);
  float tw = a + 2.6 / (r + .32) - t * sp;
  vec2 q = vec2(cos(tw), sin(tw)) * (1.6 + d * 2.) + vec2(r * 3. - t * .7, d * 9.);
  return nwN(q * 1.7) * .65 + nwN(q * 4.1 + 3.) * .35;
}
void main() {
  vec2 p = (vUv - .5) * 2.;
  vec3 v = normalize(vV); vec2 par = v.xy / max(abs(v.z), .25);
  float r = length(p);
  float l0 = layer(p, 0., .9), l1 = layer(p + par * .22, 1., 1.4), l2 = layer(p + par * .5, 2., 2.);
  vec3 cc = c;
  vec3 deep = cc * .18 + vec3(.01, .0, .03);
  vec3 col = deep;
  col = mix(col, cc * .7, smoothstep(.35, .8, l2) * .8);
  col = mix(col, cc * 1.25 + .05, smoothstep(.45, .85, l1) * .75);
  col += (cc * .9 + .25) * smoothstep(.55, .9, l0) * .9;
  float core = 1. - smoothstep(0., .55, length(p + par * .5));
  col += (cc + .6) * core * core * 1.6;
  float rim = smoothstep(.72, .97, r) * (1. - smoothstep(.97, 1., r));
  col += (cc * 1.6 + .3) * rim * (1.1 + .4 * sin(t * 2. + atan(p.y, p.x) * 3.));
  float al = (1. - smoothstep(.95, 1., r)) * (.82 + .18 * l0);
  float gl = dot(vec3(.3, .59, .11), col);
  vec3 off = vec3(.22, .24, .3) * (.5 + .7 * l1) + vec3(.1) * rim;
  gl_FragColor = vec4(mix(off, col, on), al * mix(.5, 1., on));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/* ---------- ٦) جبال بعيدة حقيقية ---------- */
export function gfxMountainGeo() {
  const g = new THREE.ConeGeometry(1, 1, 11, 6).toNonIndexed(), p = g.attributes.position, v = new THREE.Vector3();
  const hsh = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const h = v.y + 0.5; if (h > 0.98) continue;
    const a = Math.atan2(v.z, v.x), k = 1 + (hsh(Math.round(a * 40) / 40, Math.round(h * 12) / 12, 1) - 0.5) * 0.38 * (1 - h * 0.6) + Math.sin(a * 3 + h * 5) * 0.08;
    p.setXYZ(i, v.x * k, v.y + (hsh(a, h, 2) - 0.5) * 0.05 * (1 - h), v.z * k);
  }
  g.computeVertexNormals(); return g;
}
export function gfxMountainMat(m) {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.nwOn = GFX.on;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vNwH;\nvarying vec3 vNwN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvNwH = position.y + .5; vNwN = normalize(normal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vNwH;\nvarying vec3 vNwN;\nuniform float nwOn;\n' + NOISE).replace('#include <color_fragment>', `#include <color_fragment>
if (nwOn > .5) {
  float n = nwN(vec2(vNwH * 9., atan(vNwN.z, vNwN.x) * 3.));
  vec3 base = diffuseColor.rgb;
  vec3 low = base * vec3(.62, .72, .7);
  vec3 rock = base * vec3(.92, .9, .95);
  vec3 snow = vec3(.93, .95, 1.);
  vec3 col = mix(low, rock, smoothstep(.15, .5, vNwH + n * .1));
  float sn = smoothstep(.64, .74, vNwH + (n - .5) * .16 + max(vNwN.y, 0.) * .06);
  diffuseColor.rgb = mix(col, snow, sn);
}`);
  };
  m.customProgramCacheKey = () => 'nwMount';
  return m;
}

/* ---------- كل فريم ---------- */
const _c = new THREE.Color(), _c2 = new THREE.Color();
export function gfxTick(dt, o) {
  const on = o.lite || o.q >= 3 ? 0 : 1; GFX.on.value = on;
  if (o.post && o.post.comp && o.post.comp.uniforms.nwT) o.post.comp.uniforms.nwT.value = (o.post.comp.uniforms.nwT.value + dt) % 100;
  if (o.hemi && o.sun) {
    /* حافة النور: لون السما، أقوى لما الإضاءة ضعيفة (ليل/كهف/قلعة) — وخفيفة بالنهار */
    _c.copy(o.hemi.color).lerp(o.sun.color, 0.35); const mx = Math.max(_c.r, _c.g, _c.b, 0.05);
    const lum = (o.sun.intensity * 0.3 + o.hemi.intensity) * mx, k = on ? Math.min(0.9, Math.max(0.18, 1.05 - lum * 0.4)) : 0;
    _c.multiplyScalar(k / mx); GFX.rim.value.lerp(_c, 1 - Math.pow(0.05, dt));
  }
  gfxRim(o.hero, o.renderer, dt);
  if (on && o.sun && !HQDBG.noFill) {
    /* النور المرتد: جزء صغير من لون الشمس + لون الأرض — أقوى شوي لما الشمس واطية (غروب) */
    _c.copy(o.sun.color).multiplyScalar(o.sun.intensity * 0.065);
    if (o.hemi) _c.add(_c2.copy(o.hemi.groundColor).multiplyScalar(o.hemi.intensity * 0.12));
    GFX.fill.value.lerp(_c, 1 - Math.pow(0.05, dt));
  } else GFX.fill.value.setRGB(0, 0, 0);
  if (on) {
    if (o.npc) charRoot(o.npc.root, o.renderer);
    const E = o.enemies && o.enemies.list; if (E) for (let i = 0; i < E.length; i++) if (E[i].m && E[i].m.g) charRoot(E[i].m.g, o.renderer);
  }
  /* السما: قرص الشمس وحزام الغروب بالجودة العالية بس (السما تنرسم مرة بالصورة المكعّبة، فنعيد رسمها لما يتغيّر) */
  if (skyRef && skyRef.material.uniforms.nwHQ) { const u = skyRef.material.uniforms.nwHQ, v = HQ.hq.value; if (u.value !== v) { u.value = v; if (skyCRef) skyCRef.key = null; } }
  if (!o.sky) o.sky = skyRef; if (!o.skyC) o.skyC = skyCRef; hqTick(dt, o);
}
