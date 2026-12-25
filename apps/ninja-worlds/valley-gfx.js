// 🎨 النقلة بالجرافيكس (المرحلة ٥٩): «وادي الأزهار» أول عالم
// - جبال حقيقية بعيدة: سلاسل فيها غابات وصخر وثلج على القمم، ويغطيها ضباب أزرق خفيف (مثل الطبيعة)
// - غيوم تتحرك بالسما وتتلوّن مع الشروق والغروب
// - بحيرة حقيقية: ضحلة فيروزية عند الشط وغامقة بالنص، رغوة على الحافة، وانعكاس السما ولمعة الشمس
// - قوس قزح بين رذاذ الشلال وقت النهار
// كل وحدة = رسمة وحدة (draw call)، وكلها تتبع لون الشمس والسما من نظام الليل والنهار.
import * as THREE from 'three';
import { HQ } from './gfx-hq.js';

const own = (m) => { m.userData.own = true; return m; };
const NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm4(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+vec2(17.1,9.2);a*=.5;}return s;}
`;

/* يرجع الشمس والسما من اللعبة (لما تكون جاهزة) */
const atmo = (L) => (L.P && L.P.g && L.P.g.atmo) || null;

export function addValleyGfx(K, L, ctx) {
  const { heightAt, M, lite } = ctx;
  const sunDir = new THREE.Vector3(0.3, 0.6, -0.5), sunCol = new THREE.Color(1, 0.95, 0.85), skyTop = new THREE.Color(0x3d7fd1), skyHor = new THREE.Color(0xc9dcef), amb = new THREE.Color(1, 1, 1);
  const U = { t: { value: 0 }, sunDir: { value: sunDir }, sunCol: { value: sunCol }, skyTop: { value: skyTop }, skyHor: { value: skyHor }, amb: { value: amb } };

  /* ---------- 🏔️ سلاسل جبال بعيدة (حلقة وحدة) ---------- */
  {
    const NA = lite ? 160 : 240, RAD = [];
    for (let i = 0; i <= (lite ? 18 : 26); i++) RAD.push(280 + Math.pow(i / (lite ? 18 : 26), 1.35) * 900);
    const NR = RAD.length, pos = new Float32Array(NA * NR * 3), col = new Float32Array(NA * NR * 3), idx = [];
    const hh = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };
    const vn = (x, z) => { const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf); const a = hh(xi, zi), b = hh(xi + 1, zi), c = hh(xi, zi + 1), d = hh(xi + 1, zi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
    const ridge = (x, z) => { let s = 0, a = 0.5, f = 1; for (let o = 0; o < 5; o++) { const n = 1 - Math.abs(vn(x * f, z * f) * 2 - 1); s += n * n * a; a *= 0.5; f *= 2.1; } return s; };
    const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    const forest = new THREE.Color(0x355e3b), meadow = new THREE.Color(0x6b8f4e), rock = new THREE.Color(0x6e6862), rock2 = new THREE.Color(0x8a837a), snow = new THREE.Color(0xf3f6fa), c = new THREE.Color();
    const H = new Float32Array(NA * NR);
    for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) {
      const a = (i / NA) * Math.PI * 2, r = RAD[j], x = Math.cos(a) * r, z = Math.sin(a) * r;
      // قريب من الوادي: تحت حدوده (مخفي)، بعدين يرتفع لسلسلة عالية، والأبعد أهدى
      const amp = sm(360, 640, r) * (1 - sm(900, 1180, r) * 0.45);
      const h = -18 + amp * (Math.pow(ridge(x / 300 + 3, z / 300 - 7), 1.4) * 260 + vn(x / 90, z / 90) * 22);
      H[j * NA + i] = h; pos.set([x, h, z], (j * NA + i) * 3);
    }
    for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) {
      const k = j * NA + i, h = H[k], x = pos[k * 3], z = pos[k * 3 + 2];
      const hn = H[j * NA + (i + 1) % NA], hr = j + 1 < NR ? H[(j + 1) * NA + i] : h, slope = Math.min(1, Math.abs(hn - h) / 40 + Math.abs(hr - h) / 60);
      const n = vn(x / 40, z / 40);
      c.copy(meadow).lerp(forest, sm(10, 60, h) * 0.9).lerp(rock, sm(70, 140, h + n * 30)).lerp(rock2, slope * 0.5 * sm(60, 120, h));
      const snowLine = 118 + n * 35 - slope * 40; c.lerp(snow, sm(snowLine, snowLine + 25, h) * (1 - slope * 0.6));
      col.set([c.r, c.g, c.b], k * 3);
    }
    for (let j = 0; j < NR - 1; j++) for (let i = 0; i < NA; i++) { const a = j * NA + i, b = j * NA + (i + 1) % NA, c2 = (j + 1) * NA + i, d = (j + 1) * NA + (i + 1) % NA; idx.push(a, c2, b, b, c2, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = own(new THREE.MeshLambertMaterial({ vertexColors: true }));
    // ضباب الجبال أخف من ضباب الوادي: تبين بعيدة وزرقاء، مو مختفية
    m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', '#ifdef USE_FOG\nfloat fF=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth*.16);gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,clamp(fF,0.,.92));\n#endif'); };
    const ring = new THREE.Mesh(g, m); ring.position.set(0, 0, 40); ring.userData.nobatch = true; ring.userData.far = true; L.add(ring);
  }

  /* ---------- ☁️ غيوم تتحرك (قبة حول الكاميرا) ---------- */
  {
    const g = new THREE.SphereGeometry(1, 48, 16, 0, Math.PI * 2, 0, Math.PI * 0.55);
    const m = own(new THREE.ShaderMaterial({
      uniforms: U, transparent: true, depthWrite: false, side: THREE.BackSide, fog: false,
      vertexShader: 'varying vec3 vD;void main(){vD=position;vec3 wp=position*2400.+cameraPosition;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}',
      fragmentShader: 'uniform float t;uniform vec3 sunDir,sunCol,amb;varying vec3 vD;' + NOISE + `
void main(){vec3 d=normalize(vD);if(d.y<.005)discard;vec2 uv=d.xz/(d.y+.16)*1.6+vec2(t*.006,t*.0025);
float n=fbm4(uv*1.3);float n2=fbm4(uv*1.3+sunDir.xz*.08);float cov=.56;float a=smoothstep(cov,cov+.26,n);
float shade=clamp(.6+(n-n2)*5.,0.,1.);vec3 lit=sunCol*1.2+amb*.7;vec3 dark=amb*.85+sunCol*.25;vec3 c=mix(dark,lit,shade);
float fw=pow(max(dot(d,sunDir),0.),6.);c+=sunCol*fw*.9*(1.-a*.5);
a*=smoothstep(.01,.2,d.y)*.85;gl_FragColor=vec4(c*3.4,a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }));
    const dome = new THREE.Mesh(g, m); dome.frustumCulled = false; dome.renderOrder = -2; dome.userData.nobatch = true; dome.userData.dyn = true; L.add(dome); L.clouds = dome;
  }

  /* ---------- 🌊 البحيرة الحقيقية ---------- */
  {
    const Lk = M.lake, x0 = Lk.x - Lk.r - 4, x1 = Lk.x + Lk.r + 4, z0 = Lk.z - Lk.r - 4, z1 = Lk.z + Lk.r + 4, wy = M.waterY;
    // خريطة العمق (مرة وحدة): ٠ عند الشط ← ١ بالعمق
    const N = 128, dd = new Uint8Array(N * N * 4);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = x0 + (i + 0.5) / N * (x1 - x0), z = z0 + (j + 0.5) / N * (z1 - z0), d = Math.max(0, Math.min(1, (wy - heightAt(x, z)) / 5.5)); const o = (j * N + i) * 4; dd[o] = d * 255; dd[o + 1] = dd[o + 2] = 0; dd[o + 3] = 255; }
    const dt = new THREE.DataTexture(dd, N, N, THREE.RGBAFormat); dt.magFilter = dt.minFilter = THREE.LinearFilter; dt.needsUpdate = true;
    const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0, 1, 1); geo.rotateX(-Math.PI / 2);
    const m = own(new THREE.ShaderMaterial({
      uniforms: { ...U, dep: { value: dt }, box: { value: new THREE.Vector4(x0, z0, x1 - x0, z1 - z0) }, fogColor: { value: new THREE.Color() }, fogDensity: { value: 0 }, hq: HQ.hq, skyCube: HQ.skyCube, skyOk: HQ.skyOk },
      transparent: true, depthWrite: false, fog: true,
      vertexShader: '#include <fog_pars_vertex>\nvarying vec3 wp;void main(){vec4 w=modelMatrix*vec4(position,1.);wp=w.xyz;vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}',
      fragmentShader: '#include <fog_pars_fragment>\nuniform float t,hq,skyOk;uniform vec3 sunDir,sunCol,skyTop,skyHor,amb;uniform sampler2D dep;uniform samplerCube skyCube;uniform vec4 box;varying vec3 wp;' + NOISE + `
void main(){vec2 q=(wp.xz-box.xy)/box.zw;float d=texture2D(dep,q).r;if(d<.002)discard;
vec2 p=wp.xz*.35;vec3 N;
if(hq>.5){float e=.05;float h0=fbm4(p+vec2(t*.25,t*.18))+.5*fbm4(p*2.7-vec2(t*.35,-t*.2));
float hx=fbm4(p+vec2(e,0.)+vec2(t*.25,t*.18))+.5*fbm4((p+vec2(e,0.))*2.7-vec2(t*.35,-t*.2));
float hz=fbm4(p+vec2(0.,e)+vec2(t*.25,t*.18))+.5*fbm4((p+vec2(0.,e))*2.7-vec2(t*.35,-t*.2));
N=normalize(vec3((h0-hx)*1.6,1.,(h0-hz)*1.6));}
else{/* ⚡ ١٨٫٣: الجوال (جودة متوسطة وأقل): موج بمعادلتين بدل ٢٤ ضجيج لكل بكسل */
vec2 g=vec2(.8,.6)*cos(dot(vec2(.8,.6),p)*2.6+t*1.1)*.05+vec2(-.6,.8)*cos(dot(vec2(-.6,.8),p)*4.3+t*1.6)*.035;N=normalize(vec3(-g.x,1.,-g.y));}
vec3 V=normalize(cameraPosition-wp);float ndv=max(dot(N,V),0.);
float F=.02+.98*pow(1.-ndv,5.);vec3 R=reflect(-V,N);vec3 sky=mix(skyHor,skyTop,clamp(R.y*1.6,0.,1.));
R.y=abs(R.y)+.02;sky=mix(sky,textureCube(skyCube,R).rgb,skyOk*hq*.85); /* ✨ ١٨٫٣ (الجودة العالية): انعكاس السما الحقيقية بالغيوم */
vec3 shallow=vec3(.30,.72,.68)*amb,deep=vec3(.03,.22,.42)*amb;vec3 body=mix(shallow,deep,smoothstep(0.,.75,d));
vec3 c=mix(body,sky,F*.85);c+=sunCol*pow(max(dot(R,sunDir),0.),240.)*5.+sunCol*pow(max(dot(R,sunDir),0.),24.)*.25;
float fo=(1.-smoothstep(.0,.07,d))*(.55+.45*sin(t*1.6+(hq>.5?fbm4(wp.xz*.8):vn(wp.xz*.8)*.94)*9.));c=mix(c,amb*1.05,fo*.75);
float a=mix(.5,.93,smoothstep(0.,.35,d))+F*.2;gl_FragColor=vec4(c,clamp(a,0.,1.));
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}` }));
    const lake = new THREE.Mesh(geo, m); lake.position.set((x0 + x1) / 2, wy + 0.01, (z0 + z1) / 2); lake.userData.nobatch = true; lake.renderOrder = 1; L.add(lake);
  }

  /* ---------- 🌈 قوس قزح عند رذاذ الشلال ---------- */
  {
    const F = M.fall, g = new THREE.RingGeometry(6.2, 7.6, 64, 1, Math.PI * 0.12, Math.PI * 0.76);
    const m = own(new THREE.ShaderMaterial({
      uniforms: { ...U, k: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: 'varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform float k;varying vec2 vP;vec3 hue(float h){return clamp(abs(mod(h*6.+vec3(0,4,2),6.)-3.)-1.,0.,1.);}
void main(){float r=length(vP);float s=(r-6.2)/1.4;vec3 c=hue(.8*(1.-s));float e=smoothstep(0.,.15,s)*(1.-smoothstep(.85,1.,s));float side=smoothstep(.5,3.5,vP.y);gl_FragColor=vec4(c*e*side*k*.16,1.);}` }));
    const bow = new THREE.Mesh(g, m); bow.position.set(F.x + 11, M.waterY - 1.2, F.z); bow.rotation.y = Math.PI / 2; bow.userData.nobatch = true; bow.userData.dyn = true; L.add(bow);
    L.rainbow = m;
  }

  /* ---------- كل إطار: ألوان السما والشمس من نظام الليل والنهار ---------- */
  L.anim.push((dt, t) => {
    U.t.value = t; const A = atmo(L); if (!A) return;
    const s = A.sky && A.sky.material.uniforms.sunPosition.value; if (s) sunDir.copy(s).normalize();
    const up = Math.max(0, Math.min(1, sunDir.y * 3 + 0.15));
    sunCol.copy(A.sun.color).multiplyScalar(Math.min(1.4, A.sun.intensity / 2.4) * up + 0.02);
    amb.copy(A.hemi.color).multiplyScalar(A.hemi.intensity * 0.95);
    const sc = A.scene; if (sc.fog) skyHor.copy(sc.fog.color);
    skyTop.setRGB(0.16, 0.38, 0.78).multiplyScalar(0.25 + up * 0.85).lerp(skyHor, 0.15);
    if (L.rainbow) L.rainbow.uniforms.k.value = Math.max(0, Math.min(1, (sunDir.y - 0.12) * 4)) * (L.night ? 1 - L.night : 1);
  });
}
